import {useEffect, useMemo, useState, type CSSProperties, type SyntheticEvent} from 'react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  loading?: 'lazy' | 'eager';
  /** Optional desired pixel width hint so the server delivers a compressed variant sized for this slot. */
  targetWidth?: number;
  /** Optional desired pixel height hint (e.g. 896 for 1200x896 product frames, never cropped). */
  targetHeight?: number;
  /** Allow server-side Lanczos3 upscaling when the uploaded photo is smaller than the slot. */
  autoUpscale?: boolean;
  /** Apply adaptive sharpening/clarity enhancement when resizing or upscaling. */
  autoEnhance?: boolean;
  /** Optional compression quality (50..95, default 88). */
  quality?: number;
  /** Optional responsive `sizes` attribute for srcset selection. */
  sizes?: string;
  /** Mark above-the-fold hero/primary product images for immediate eager loading. */
  priority?: boolean;
  /** Always serve the untouched original full-resolution image (e.g. full zoom lightbox). */
  original?: boolean;
  /** Callback when image finishes loading (useful to measure naturalWidth/naturalHeight). */
  onLoad?: (e: SyntheticEvent<HTMLImageElement>) => void;
}

const BUCKETS = [96, 160, 240, 320, 480, 640, 800, 1024, 1200, 1280, 1600] as const;

function snapBucket(px: number): number {
  for (const b of BUCKETS) {
    if (px <= b) return b;
  }
  return BUCKETS[BUCKETS.length - 1];
}

function isOptimizableLocalUrl(url: string): boolean {
  if (!url) return false;
  const clean = url.split('?')[0].split('#')[0].toLowerCase();
  if (!clean.startsWith('/uploads/') && !clean.startsWith('/src/assets/images/')) return false;
  // Keep SVGs and animated GIFs untouched
  if (clean.endsWith('.svg') || clean.endsWith('.gif') || clean.endsWith('.ico')) return false;
  return true;
}

function inferWidthFromClass(className: string): number {
  const c = ` ${className} `;
  // Fixed small thumbnails / avatars / table icons
  if (/\bw-(?:6|7|8|9|10|11|12|14|16)\b/.test(c) && !/\bw-full\b/.test(c)) {
    return 160;
  }
  if (/\bw-(?:20|24|28|32)\b/.test(c) && !/\bw-full\b/.test(c)) {
    return 320;
  }
  if (/\bw-(?:40|44|48|52|56|64)\b/.test(c) && !/\bw-full\b/.test(c)) {
    return 480;
  }
  return 0; // Responsive full-width slot -> use srcSet
}

function buildOptimizedUrl(
  src: string,
  width: number,
  quality: number,
  opts?: {targetHeight?: number; autoUpscale?: boolean; autoEnhance?: boolean},
): string {
  const params = new URLSearchParams({
    src,
    w: String(snapBucket(width)),
    q: String(Math.max(50, Math.min(95, Math.round(quality)))),
    f: 'auto',
  });
  if (opts?.targetHeight && opts.targetHeight > 0) {
    params.set('h', String(Math.round(opts.targetHeight)));
    params.set('fit', 'inside');
  }
  if (opts?.autoUpscale) {
    params.set('upscale', '1');
  }
  if (opts?.autoEnhance) {
    params.set('enhance', '1');
  }
  return `/api/img?${params.toString()}`;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  style,
  loading,
  targetWidth,
  targetHeight,
  autoUpscale = false,
  autoEnhance = false,
  quality = 88,
  sizes,
  priority = false,
  original = false,
  onLoad,
}: ResilientImageProps) {
  const [fallbackToOriginal, setFallbackToOriginal] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    setFallbackToOriginal(false);
  }, [src]);

  const canOptimize = useMemo(
    () => !original && !fallbackToOriginal && isOptimizableLocalUrl(src),
    [original, fallbackToOriginal, src],
  );

  const {resolvedSrc, resolvedSrcSet, resolvedSizes} = useMemo(() => {
    if (!canOptimize) {
      return {resolvedSrc: src, resolvedSrcSet: undefined, resolvedSizes: undefined};
    }

    const explicitOrInferred = targetWidth || inferWidthFromClass(className);
    if (explicitOrInferred > 0) {
      const w1 = snapBucket(explicitOrInferred);
      const src1 = buildOptimizedUrl(src, w1, quality, {targetHeight, autoUpscale, autoEnhance});
      if (targetHeight && autoUpscale) {
        // Fixed aspect auto-fit product image (e.g. 1200x896) — single crisp upscaled URL
        return {resolvedSrc: src1, resolvedSrcSet: undefined, resolvedSizes: undefined};
      }
      const w2 = snapBucket(explicitOrInferred * 2);
      const srcSet =
        w2 > w1
          ? `${src1} 1x, ${buildOptimizedUrl(src, w2, quality, {targetHeight, autoUpscale, autoEnhance})} 2x`
          : undefined;
      return {resolvedSrc: src1, resolvedSrcSet: srcSet, resolvedSizes: undefined};
    }

    // Responsive full-width containers (product cards, banners, hero, galleries)
    const defaultWidth = priority ? 1280 : 1024;
    const widths = priority ? [800, 1024, 1280, 1600] : [480, 800, 1024, 1280, 1600];
    const srcSet = widths
      .map((w) => `${buildOptimizedUrl(src, w, quality, {autoUpscale, autoEnhance})} ${w}w`)
      .join(', ');
    const effectiveSizes =
      sizes ||
      (priority
        ? '(max-width: 640px) 100vw, (max-width: 1200px) 95vw, 1440px'
        : '(max-width: 640px) 100vw, (max-width: 1024px) 60vw, 1024px');

    return {
      resolvedSrc: buildOptimizedUrl(src, defaultWidth, quality, {autoUpscale, autoEnhance}),
      resolvedSrcSet: srcSet,
      resolvedSizes: effectiveSizes,
    };
  }, [canOptimize, src, targetWidth, targetHeight, autoUpscale, autoEnhance, className, quality, priority, sizes]);

  if (failed || !src) {
    return (
      <div
        style={style}
        className={`flex flex-col items-center justify-center bg-[#F3ECE1] text-[#6B5E52] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          className="w-8 h-8 mb-1.5 text-[#B58938]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v10M7 12h10" />
        </svg>
        <span className="text-[11px] font-medium text-[#6B5E52] max-w-[160px] truncate">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      srcSet={resolvedSrcSet}
      sizes={resolvedSizes}
      alt={alt}
      loading={loading ?? (priority ? 'eager' : 'lazy')}
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : undefined}
      style={style}
      referrerPolicy="no-referrer"
      onLoad={onLoad as ((e: SyntheticEvent<HTMLImageElement>) => void) | undefined}
      onError={() => {
        if (canOptimize) {
          setFallbackToOriginal(true);
        } else {
          setFailed(true);
        }
      }}
      className={className}
    />
  );
}
