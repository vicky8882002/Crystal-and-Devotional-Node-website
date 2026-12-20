import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {Request, Response} from 'express';
import sharp from 'sharp';
import {getUploadedFileFromSqlite} from './sqliteStore.ts';

export const ALLOWED_IMAGE_WIDTHS = [96, 160, 240, 320, 480, 640, 800, 1024, 1200, 1280, 1600] as const;

const PASSTHROUGH_EXTS = new Set(['.svg', '.gif', '.ico']);
const OPTIMIZABLE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tiff', '.tif']);

const MAX_CONCURRENT_JOBS = 4;
let activeJobs = 0;
const waitQueue: Array<() => void> = [];

function acquireSlot(): Promise<void> {
  if (activeJobs < MAX_CONCURRENT_JOBS) {
    activeJobs += 1;
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    waitQueue.push(() => {
      activeJobs += 1;
      resolve();
    });
  });
}

function releaseSlot() {
  activeJobs = Math.max(0, activeJobs - 1);
  const next = waitQueue.shift();
  if (next) next();
}

export function snapImageWidth(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 640;
  for (const w of ALLOWED_IMAGE_WIDTHS) {
    if (n <= w) return w;
  }
  return ALLOWED_IMAGE_WIDTHS[ALLOWED_IMAGE_WIDTHS.length - 1];
}

export function clampImageQuality(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 88;
  return Math.max(50, Math.min(95, Math.round(n)));
}

function mimeFromExt(ext: string): string {
  switch (ext) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.png':
      return 'image/png';
    case '.webp':
      return 'image/webp';
    case '.avif':
      return 'image/avif';
    case '.gif':
      return 'image/gif';
    case '.svg':
      return 'image/svg+xml';
    case '.ico':
      return 'image/x-icon';
    default:
      return 'application/octet-stream';
  }
}

function isSafeRelativeAssetPath(rel: string): boolean {
  if (!rel || rel.length > 260) return false;
  if (rel.includes('\0') || rel.includes('\\') || rel.includes('..')) return false;
  if (rel.startsWith('/')) return false;
  // Allow only clean filenames and nested folders with standard characters
  const segments = rel.split('/');
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..') return false;
    if (!/^[a-zA-Z0-9._\-\s()]+$/.test(seg)) return false;
  }
  return true;
}

function resolveInsideBase(baseDir: string, relPath: string): string | null {
  const normalizedBase = path.resolve(baseDir);
  const candidate = path.resolve(normalizedBase, relPath);
  if (!candidate.startsWith(normalizedBase + path.sep)) {
    return null;
  }
  return candidate;
}

export interface ImageOptimizerDirs {
  dataDir: string;
  uploadsDir: string;
  mediaVaultDir: string;
  legacyUploadsDir: string;
  assetsImagesDir: string;
}

interface SourceImageHit {
  sourceKey: string;
  ext: string;
  sizeBytes: number;
  mtimeMs: number;
  filePath?: string;
  buffer?: Buffer;
  mimeType: string;
}

function locateSourceImage(rawSrc: string, dirs: ImageOptimizerDirs): SourceImageHit | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(rawSrc.trim());
  } catch {
    return null;
  }
  // Strip any accidental query/hash suffix
  const cleanSrc = decoded.split('?')[0].split('#')[0];
  if (!cleanSrc || cleanSrc.includes('\0') || cleanSrc.includes('\\') || cleanSrc.includes('..')) {
    return null;
  }

  let baseDirs: string[] = [];
  let relPath = '';
  let isUploads = false;

  if (cleanSrc.startsWith('/src/assets/images/')) {
    relPath = cleanSrc.slice('/src/assets/images/'.length);
    baseDirs = [dirs.assetsImagesDir];
  } else if (cleanSrc.startsWith('/uploads/')) {
    relPath = cleanSrc.slice('/uploads/'.length);
    baseDirs = [dirs.uploadsDir, dirs.mediaVaultDir, dirs.legacyUploadsDir];
    isUploads = true;
  } else {
    return null;
  }

  if (!isSafeRelativeAssetPath(relPath)) return null;
  const ext = path.extname(relPath).toLowerCase();
  if (!OPTIMIZABLE_EXTS.has(ext) && !PASSTHROUGH_EXTS.has(ext)) return null;

  for (const dir of baseDirs) {
    const resolved = resolveInsideBase(dir, relPath);
    if (!resolved) continue;
    try {
      const stat = fs.statSync(resolved);
      if (stat.isFile() && stat.size > 0) {
        return {
          sourceKey: cleanSrc,
          ext,
          sizeBytes: stat.size,
          mtimeMs: Math.round(stat.mtimeMs),
          filePath: resolved,
          mimeType: mimeFromExt(ext),
        };
      }
    } catch {
      // check next directory or DB vault
    }
  }

  // Fallback for uploaded images stored inside SQLite blob vault
  if (isUploads && !relPath.includes('/')) {
    const rec = getUploadedFileFromSqlite(dirs.dataDir, relPath);
    if (rec && rec.buffer && rec.buffer.length > 0) {
      return {
        sourceKey: cleanSrc,
        ext,
        sizeBytes: rec.buffer.length,
        mtimeMs: rec.createdAt ? Date.parse(rec.createdAt) || 0 : 0,
        buffer: rec.buffer,
        mimeType: rec.mimeType || mimeFromExt(ext),
      };
    }
  }

  return null;
}

export function getImageCacheDir(dataDir: string): string {
  return path.resolve(dataDir, 'img-cache');
}

function normalizeSourceKey(raw: string): string {
  let clean = raw.trim();
  try {
    clean = decodeURIComponent(clean);
  } catch {
    // keep raw
  }
  clean = clean.split('?')[0].split('#')[0];
  if (!clean.startsWith('/')) {
    clean = `/uploads/${path.basename(clean)}`;
  }
  return clean;
}

function computeSourceHash(sourceKey: string): string {
  return crypto.createHash('sha1').update(normalizeSourceKey(sourceKey)).digest('hex').slice(0, 12);
}

export function purgeCachedVariantsForSource(dataDir: string, urlOrFilename: string): number {
  const cacheDir = getImageCacheDir(dataDir);
  if (!fs.existsSync(cacheDir)) return 0;
  const normalizedKey = normalizeSourceKey(urlOrFilename);
  const srcHash = computeSourceHash(normalizedKey);
  const prefix = `${srcHash}_`;
  let removed = 0;
  try {
    for (const file of fs.readdirSync(cacheDir)) {
      if (!file.startsWith(prefix)) continue;
      const full = path.resolve(cacheDir, file);
      if (full.startsWith(cacheDir + path.sep)) {
        try {
          fs.unlinkSync(full);
          removed += 1;
        } catch {
          // ignore locked/already-deleted cache file
        }
      }
    }
  } catch {
    // ignore cache dir read errors
  }
  return removed;
}

export function purgeAllImageCache(dataDir: string): number {
  const cacheDir = getImageCacheDir(dataDir);
  if (!fs.existsSync(cacheDir)) return 0;
  let removed = 0;
  try {
    for (const file of fs.readdirSync(cacheDir)) {
      const full = path.resolve(cacheDir, file);
      if (!full.startsWith(cacheDir + path.sep)) continue;
      try {
        const stat = fs.lstatSync(full);
        if (stat.isFile() || stat.isSymbolicLink()) {
          fs.unlinkSync(full);
          removed += 1;
        }
      } catch {
        // ignore locked/already-deleted cache file
      }
    }
  } catch {
    // ignore cache dir read errors
  }
  return removed;
}

export function createImageOptimizerHandler(dirs: ImageOptimizerDirs) {
  const cacheDir = getImageCacheDir(dirs.dataDir);
  try {
    fs.mkdirSync(cacheDir, {recursive: true});
  } catch {
    // will retry on write
  }

  return async function handleOptimizedImage(req: Request, res: Response): Promise<void> {
    const rawSrc = typeof req.query.src === 'string' ? req.query.src : '';
    if (!rawSrc) {
      res.status(400).json({error: 'Missing src parameter.'});
      return;
    }

    const hit = locateSourceImage(rawSrc, dirs);
    if (!hit) {
      res.status(404).end();
      return;
    }

    const width = snapImageWidth(req.query.w);
    const rawH = Number(req.query.h);
    const height =
      Number.isFinite(rawH) && rawH >= 64 ? Math.min(2000, Math.round(rawH)) : 0;
    const fitParam = typeof req.query.fit === 'string' ? req.query.fit.toLowerCase() : 'inside';
    const fitMode: 'inside' | 'contain' = fitParam === 'contain' ? 'contain' : 'inside';
    const allowUpscale = req.query.upscale === '1' || req.query.upscale === 'true';
    const autoEnhance = req.query.enhance === '1' || req.query.enhance === 'true' || allowUpscale;
    const quality = clampImageQuality(req.query.q);
    const requestedFormat = typeof req.query.f === 'string' ? req.query.f.toLowerCase() : 'auto';
    const acceptHeader = String(req.headers.accept || '').toLowerCase();

    // Never re-encode animated GIFs, SVGs, or favicons — serve originals with smart cache headers
    if (PASSTHROUGH_EXTS.has(hit.ext)) {
      const etag = `"orig-${crypto.createHash('sha1').update(`${hit.sourceKey}:${hit.sizeBytes}:${hit.mtimeMs}`).digest('hex').slice(0, 16)}"`;
      const hasPassVersion = Boolean(req.query.v || req.query.t);
      res.setHeader('ETag', etag);
      res.setHeader(
        'Cache-Control',
        hasPassVersion
          ? 'public, max-age=31536000, immutable'
          : 'public, max-age=3600, must-revalidate',
      );
      res.setHeader('Content-Type', hit.mimeType);
      if (req.headers['if-none-match'] === etag) {
        res.status(304).end();
        return;
      }
      if (hit.filePath) {
        res.sendFile(hit.filePath);
      } else if (hit.buffer) {
        res.send(hit.buffer);
      } else {
        res.status(404).end();
      }
      return;
    }

    // Choose output format safely (preserve PNG transparency via WebP/PNG)
    let outFormat: 'webp' | 'jpeg' | 'png';
    if (requestedFormat === 'webp' || (requestedFormat === 'auto' && acceptHeader.includes('image/webp'))) {
      outFormat = 'webp';
    } else if (requestedFormat === 'png' || hit.ext === '.png') {
      outFormat = 'png';
    } else {
      outFormat = 'jpeg';
    }

    const outMime =
      outFormat === 'webp' ? 'image/webp' : outFormat === 'png' ? 'image/png' : 'image/jpeg';

    const sourceHash = computeSourceHash(hit.sourceKey);
    const cacheKey = crypto
      .createHash('sha256')
      .update(
        `${hit.sourceKey}|${hit.sizeBytes}|${hit.mtimeMs}|w=${width}|h=${height}|fit=${fitMode}|up=${allowUpscale ? 1 : 0}|enh=${autoEnhance ? 1 : 0}|q=${quality}|f=${outFormat}`,
      )
      .digest('hex')
      .slice(0, 24);

    const etag = `"img-${sourceHash}-${cacheKey}"`;
    const hasVersionParam = Boolean(req.query.v || req.query.t);
    res.setHeader('Vary', 'Accept');
    res.setHeader('ETag', etag);
    res.setHeader(
      'Cache-Control',
      hasVersionParam
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=3600, must-revalidate',
    );

    if (req.headers['if-none-match'] === etag) {
      res.status(304).end();
      return;
    }

    const cachedFile = path.resolve(cacheDir, `${sourceHash}_${cacheKey}.${outFormat}`);
    // Guard resolved cache path strictly inside cacheDir
    if (cachedFile.startsWith(cacheDir + path.sep) && fs.existsSync(cachedFile)) {
      res.setHeader('Content-Type', outMime);
      res.setHeader('X-Image-Cache', 'HIT');
      res.sendFile(cachedFile);
      return;
    }

    await acquireSlot();
    try {
      // Re-check cache after acquiring slot (coalesces duplicate concurrent requests)
      if (cachedFile.startsWith(cacheDir + path.sep) && fs.existsSync(cachedFile)) {
        res.setHeader('Content-Type', outMime);
        res.setHeader('X-Image-Cache', 'HIT');
        res.sendFile(cachedFile);
        return;
      }

      const sourceBuffer = hit.buffer || (hit.filePath ? await fs.promises.readFile(hit.filePath) : null);
      if (!sourceBuffer || sourceBuffer.length === 0) {
        res.status(404).end();
        return;
      }

      let pipeline = sharp(sourceBuffer, {failOn: 'none', limitInputPixels: 40_000_000}).rotate();
      const meta = await pipeline.metadata();
      const origW = meta.width || 0;
      const origH = meta.height || 0;
      const targetH = height > 0 ? height : undefined;

      // Determine whether the source image is smaller than the target box and needs crisp upscaling
      const widthScale = origW > 0 ? width / origW : 1;
      const heightScale = targetH && origH > 0 ? targetH / origH : widthScale;
      const effectiveScale = targetH ? Math.min(widthScale, heightScale) : widthScale;
      const isUpscaling = allowUpscale && origW > 0 && effectiveScale > 1.03;
      const isDownscaling =
        origW > 0 && (origW > width || (targetH ? origH > targetH : false));
      const shouldResize = isDownscaling || isUpscaling || (fitMode === 'contain' && Boolean(targetH));

      if (shouldResize) {
        // Cap extreme upscale to 4x so tiny icons never blow up server RAM
        const cappedW = isUpscaling ? Math.round(origW * Math.min(effectiveScale, 4)) : width;
        const cappedH =
          isUpscaling && targetH && origH > 0
            ? Math.round(origH * Math.min(effectiveScale, 4))
            : targetH;

        pipeline = pipeline.resize({
          width: fitMode === 'contain' ? width : cappedW,
          height: fitMode === 'contain' ? targetH : cappedH,
          withoutEnlargement: !allowUpscale,
          fit: fitMode,
          kernel: sharp.kernel.lanczos3,
          background:
            fitMode === 'contain'
              ? outFormat === 'jpeg'
                ? {r: 250, g: 247, b: 242, alpha: 1}
                : {r: 0, g: 0, b: 0, alpha: 0}
              : undefined,
        });

        // Adaptive quality enhancement when upscaling small photos so they look sharp, not blurry
        if (isUpscaling && autoEnhance) {
          const factor = Math.min(effectiveScale, 4);
          if (factor >= 2.2) {
            pipeline = pipeline
              .sharpen({sigma: 1.15, m1: 1.25, m2: 2.4})
              .linear(1.03, -3)
              .modulate({saturation: 1.04});
          } else if (factor >= 1.45) {
            pipeline = pipeline
              .sharpen({sigma: 0.95, m1: 1.0, m2: 2.0})
              .linear(1.02, -2)
              .modulate({saturation: 1.03});
          } else {
            pipeline = pipeline.sharpen({sigma: 0.75, m1: 0.75, m2: 1.6});
          }
        } else if (isDownscaling && autoEnhance) {
          pipeline = pipeline.sharpen({sigma: 0.5, m1: 0.4, m2: 1.2});
        }
      }

      const effectiveQuality = isUpscaling ? Math.min(95, Math.max(quality, 92)) : quality;

      if (outFormat === 'webp') {
        pipeline = pipeline.webp({
          quality: effectiveQuality,
          alphaQuality: 95,
          smartSubsample: true,
          effort: 4,
        });
      } else if (outFormat === 'png') {
        pipeline = pipeline.png({
          compressionLevel: 7,
          palette: false,
        });
      } else {
        pipeline = pipeline.jpeg({
          quality: effectiveQuality,
          mozjpeg: true,
          progressive: true,
          chromaSubsampling: effectiveQuality >= 86 ? '4:4:4' : '4:2:0',
        });
      }

      const optimized = await pipeline.toBuffer();

      // Never return an inflated file if we didn't resize/enhance
      const finalBuffer =
        !shouldResize && optimized.length >= sourceBuffer.length && outMime === hit.mimeType
          ? sourceBuffer
          : optimized;
      const finalMime = finalBuffer === sourceBuffer ? hit.mimeType : outMime;
      if (isUpscaling) {
        res.setHeader('X-Image-Upscaled', String(Math.round(effectiveScale * 100) / 100));
      }

      if (finalBuffer === optimized && cachedFile.startsWith(cacheDir + path.sep)) {
        try {
          await fs.promises.mkdir(cacheDir, {recursive: true});
          await fs.promises.writeFile(cachedFile, optimized);
        } catch {
          // cache write is best-effort
        }
      }

      res.setHeader('Content-Type', finalMime);
      res.setHeader('X-Image-Cache', 'MISS');
      res.setHeader('X-Original-Bytes', String(sourceBuffer.length));
      res.setHeader('X-Optimized-Bytes', String(finalBuffer.length));
      res.send(finalBuffer);
    } catch {
      // Safe fallback: serve original unmodified bytes if sharp cannot process the file
      try {
        res.setHeader('Content-Type', hit.mimeType);
        res.setHeader('X-Image-Cache', 'FALLBACK');
        if (hit.filePath) {
          res.sendFile(hit.filePath);
        } else if (hit.buffer) {
          res.send(hit.buffer);
        } else {
          res.status(404).end();
        }
      } catch {
        res.status(404).end();
      }
    } finally {
      releaseSlot();
    }
  };
}
