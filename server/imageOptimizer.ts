import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {Request, Response} from 'express';
import sharp from 'sharp';
import {getUploadedFileFromSqlite} from './sqliteStore.ts';

export const ALLOWED_IMAGE_WIDTHS = [96, 160, 240, 320, 480, 640, 800, 1024, 1280, 1600] as const;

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
    const quality = clampImageQuality(req.query.q);
    const requestedFormat = typeof req.query.f === 'string' ? req.query.f.toLowerCase() : 'auto';
    const acceptHeader = String(req.headers.accept || '').toLowerCase();

    // Never re-encode animated GIFs, SVGs, or favicons — serve originals with long cache headers
    if (PASSTHROUGH_EXTS.has(hit.ext)) {
      const etag = `"orig-${crypto.createHash('sha1').update(`${hit.sourceKey}:${hit.sizeBytes}:${hit.mtimeMs}`).digest('hex').slice(0, 16)}"`;
      res.setHeader('ETag', etag);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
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

    const cacheKey = crypto
      .createHash('sha256')
      .update(`${hit.sourceKey}|${hit.sizeBytes}|${hit.mtimeMs}|w=${width}|q=${quality}|f=${outFormat}`)
      .digest('hex')
      .slice(0, 32);

    const etag = `"img-${cacheKey}"`;
    res.setHeader('Vary', 'Accept');
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');

    if (req.headers['if-none-match'] === etag) {
      res.status(304).end();
      return;
    }

    const cachedFile = path.resolve(cacheDir, `${cacheKey}.${outFormat}`);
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
      const shouldResize = origW > width;
      if (shouldResize) {
        pipeline = pipeline.resize({
          width,
          withoutEnlargement: true,
          fit: 'inside',
          kernel: sharp.kernel.lanczos3,
        });
      }

      if (outFormat === 'webp') {
        pipeline = pipeline.webp({
          quality,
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
          quality,
          mozjpeg: true,
          progressive: true,
          chromaSubsampling: quality >= 86 ? '4:4:4' : '4:2:0',
        });
      }

      const optimized = await pipeline.toBuffer();

      // Never return an inflated file if we didn't resize down
      const finalBuffer =
        !shouldResize && optimized.length >= sourceBuffer.length && outMime === hit.mimeType
          ? sourceBuffer
          : optimized;
      const finalMime = finalBuffer === sourceBuffer ? hit.mimeType : outMime;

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
