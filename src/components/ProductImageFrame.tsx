import {useEffect, useMemo, useState, type CSSProperties, type ReactNode, type SyntheticEvent} from 'react';
import {
  FLOATING_ICON_MAP,
  buildFloatingIconSpots,
  type MarginFillMode,
  type ProductFloatingIconsConfig,
} from '../lib/floatingIcons.ts';
import type {ImageMotionConfig} from '../lib/imageMotion.ts';
import {hasActiveMotion} from '../lib/imageMotion.ts';
import {ResilientImage} from './ResilientImage.tsx';
import {SmartMotionMedia} from './SmartMotionMedia.tsx';

export const PRODUCT_FRAME_WIDTH = 1200;
export const PRODUCT_FRAME_HEIGHT = 896;
export const PRODUCT_FRAME_RATIO = PRODUCT_FRAME_WIDTH / PRODUCT_FRAME_HEIGHT; // ~1.3393

interface ProductImageFrameProps {
  src: string;
  alt: string;
  floatingIcons?: ProductFloatingIconsConfig;
  imageMotion?: ImageMotionConfig;
  seed?: string;
  /** Target pixel width hint (defaults to 1200 for full 1200x896 PDP frames). */
  targetWidth?: number;
  /** Target pixel height hint (defaults to 896 for full 1200x896 PDP frames). */
  targetHeight?: number;
  /** CSS aspect class (defaults to exact 1200/896). */
  aspectClass?: string;
  /** Extra classes for the outer frame container. */
  className?: string;
  /** Extra classes for the inner <img>. */
  imgClassName?: string;
  /** Inline style override for the outer container (e.g. themed bg/border). */
  style?: CSSProperties;
  /** Mark primary hero product images for immediate eager load. */
  priority?: boolean;
  /** Compression quality (default 90 for crisp 1200x896 presentation). */
  quality?: number;
  /** Show icons even if ratio matches (used in Admin Live Preview). */
  forceShowIcons?: boolean;
  /** Optional click/keyboard handler props for lightbox trigger. */
  onClick?: () => void;
  role?: string;
  tabIndex?: number;
  onKeyDown?: (e: React.KeyboardEvent<HTMLDivElement>) => void;
  /** Optional overlay children (e.g. Full Image button, badges). */
  children?: ReactNode;
  /** Optional callback reporting natural image dimensions & whether margin icons are active. */
  onMeasure?: (info: {
    naturalWidth: number;
    naturalHeight: number;
    ratioMismatch: boolean;
    marginMode: 'none' | 'sides' | 'top_bottom';
  }) => void;
}

export function ProductImageFrame({
  src,
  alt,
  floatingIcons,
  imageMotion,
  seed = '',
  targetWidth = PRODUCT_FRAME_WIDTH,
  targetHeight = PRODUCT_FRAME_HEIGHT,
  aspectClass = 'aspect-[1200/896]',
  className = '',
  imgClassName = '',
  style,
  priority = false,
  quality = 90,
  forceShowIcons = false,
  onClick,
  role,
  tabIndex,
  onKeyDown,
  children,
  onMeasure,
}: ProductImageFrameProps) {
  const [dims, setDims] = useState<{w: number; h: number} | null>(null);

  useEffect(() => {
    setDims(null);
  }, [src]);

  const {marginMode, marginFraction, ratioMismatch} = useMemo(() => {
    if (!dims || dims.w <= 0 || dims.h <= 0) {
      return {marginMode: 'none' as const, marginFraction: 0.16, ratioMismatch: false};
    }
    const imgRatio = dims.w / dims.h;
    const relDiff = imgRatio / PRODUCT_FRAME_RATIO;
    if (relDiff < 0.96) {
      // Narrower/taller image than 1200x896 -> left & right empty space
      const occupiedFrac = imgRatio / PRODUCT_FRAME_RATIO;
      const eachSide = (1 - occupiedFrac) / 2;
      return {marginMode: 'sides' as const, marginFraction: eachSide, ratioMismatch: true};
    }
    if (relDiff > 1.04) {
      // Wider image than 1200x896 -> top & bottom empty space
      const occupiedFrac = PRODUCT_FRAME_RATIO / imgRatio;
      const eachBand = (1 - occupiedFrac) / 2;
      return {marginMode: 'top_bottom' as const, marginFraction: eachBand, ratioMismatch: true};
    }
    return {marginMode: 'none' as const, marginFraction: 0, ratioMismatch: false};
  }, [dims]);

  const showIcons =
    Boolean(floatingIcons?.enabled) &&
    Array.isArray(floatingIcons?.iconIds) &&
    floatingIcons.iconIds.length > 0 &&
    (ratioMismatch || forceShowIcons);

  const spots = useMemo(() => {
    if (!showIcons || !floatingIcons) return [];
    const scatterMode: MarginFillMode =
      marginMode === 'sides'
        ? 'sides'
        : marginMode === 'top_bottom'
          ? 'top_bottom'
          : 'all';
    return buildFloatingIconSpots(
      `${seed || src}`,
      floatingIcons.iconIds,
      scatterMode,
      marginFraction || 0.18,
    );
  }, [showIcons, floatingIcons, marginMode, marginFraction, seed, src]);

  const iconPxClass =
    floatingIcons?.size === 'lg'
      ? 'w-7 h-7 sm:w-8 sm:h-8'
      : floatingIcons?.size === 'md'
        ? 'w-5 h-5 sm:w-6 sm:h-6'
        : 'w-4 h-4 sm:w-[18px] sm:h-[18px]';

  const baseOpacity = Math.max(0.08, Math.min(0.85, Number(floatingIcons?.opacity ?? 0.38)));
  const iconColor = floatingIcons?.color || '#B58938';

  const containerStyle: CSSProperties = {
    ...style,
    ...(floatingIcons?.enabled && floatingIcons.bgColor
      ? {backgroundColor: floatingIcons.bgColor}
      : {}),
  };

  const handleImgLoad = (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    if (nw > 0 && nh > 0) {
      setDims({w: nw, h: nh});
      const r = nw / nh;
      const rel = r / PRODUCT_FRAME_RATIO;
      const mMode: 'none' | 'sides' | 'top_bottom' =
        rel < 0.96 ? 'sides' : rel > 1.04 ? 'top_bottom' : 'none';
      onMeasure?.({
        naturalWidth: nw,
        naturalHeight: nh,
        ratioMismatch: mMode !== 'none',
        marginMode: mMode,
      });
    }
  };

  return (
    <div
      role={role}
      tabIndex={tabIndex}
      onClick={onClick}
      onKeyDown={onKeyDown}
      style={containerStyle}
      className={`relative overflow-hidden flex items-center justify-center ${aspectClass} ${className}`}
    >
      {/* Floating Background Icons inside unmatched width/height margins */}
      {showIcons && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 overflow-hidden z-0"
        >
          {spots.map((spot) => {
            const Icon = FLOATING_ICON_MAP[spot.iconId];
            if (!Icon) return null;
            return (
              <span
                key={spot.key}
                className="absolute animate-floating-bg-icon"
                style={
                  {
                    left: `${spot.leftPct}%`,
                    top: `${spot.topPct}%`,
                    color: iconColor,
                    opacity: Number((baseOpacity * spot.opacityFactor).toFixed(3)),
                    '--fi-rot': `${spot.rotateDeg}deg`,
                    '--fi-dx': `${spot.dxPx}px`,
                    '--fi-dy': `${spot.dyPx}px`,
                    '--fi-dur': `${spot.durationSec.toFixed(2)}s`,
                    '--fi-delay': `${spot.delaySec.toFixed(2)}s`,
                  } as CSSProperties
                }
              >
                <Icon
                  className={iconPxClass}
                  style={{transform: `scale(${spot.scale.toFixed(2)})`}}
                  strokeWidth={1.6}
                />
              </span>
            );
          })}
        </div>
      )}

      {/* Auto-sized, never-cropped, auto-upscaled & sharpened product image (with optional 360° / motion effects) */}
      {hasActiveMotion(imageMotion) ? (
        <SmartMotionMedia
          src={src}
          alt={alt}
          motion={imageMotion}
          priority={priority}
          targetWidth={targetWidth}
          targetHeight={targetHeight}
          autoUpscale
          autoEnhance
          quality={quality}
          onLoad={handleImgLoad}
          className="relative z-10 w-full h-full"
          imgClassName={`w-full h-full object-contain ${imgClassName}`}
          compactControls={targetWidth < 600}
        />
      ) : (
        <ResilientImage
          src={src}
          alt={alt}
          priority={priority}
          targetWidth={targetWidth}
          targetHeight={targetHeight}
          autoUpscale
          autoEnhance
          quality={quality}
          onLoad={handleImgLoad}
          className={`relative z-10 w-full h-full object-contain ${imgClassName}`}
        />
      )}

      {children}
    </div>
  );
}
