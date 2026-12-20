import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {Pause, Play, RotateCcw} from 'lucide-react';
import {
  getMotionAnimationClass,
  type ImageMotionConfig,
} from '../lib/imageMotion.ts';
import {ResilientImage} from './ResilientImage.tsx';

interface SmartMotionMediaProps {
  src: string;
  alt: string;
  mediaType?: 'image' | 'video' | 'gif' | 'image360';
  videoUrl?: string;
  posterUrl?: string;
  motion?: ImageMotionConfig;
  className?: string;
  imgClassName?: string;
  style?: CSSProperties;
  priority?: boolean;
  targetWidth?: number;
  targetHeight?: number;
  autoUpscale?: boolean;
  autoEnhance?: boolean;
  quality?: number;
  onLoad?: React.ReactEventHandler<HTMLImageElement>;
  show360Controls?: boolean;
  compactControls?: boolean;
  draggable?: boolean;
}

export function SmartMotionMedia({
  src,
  alt,
  mediaType = 'image',
  videoUrl,
  posterUrl,
  motion,
  className = '',
  imgClassName = '',
  style,
  priority = false,
  targetWidth,
  targetHeight,
  autoUpscale = false,
  autoEnhance = false,
  quality = 88,
  onLoad,
  show360Controls = true,
  compactControls = false,
}: SmartMotionMediaProps) {
  const isVideo =
    mediaType === 'video' && Boolean((videoUrl || src || '').trim());
  const is360 = Boolean(mediaType === 'image360' || motion?.is360);
  const autoDir = motion?.autoRotateDirection || 'none';
  const rotateSpeedSec = Math.max(4, Math.min(60, Number(motion?.autoRotateSpeedSec || 18)));
  const pauseOnHover = motion?.motionPauseOnHover !== false;

  // Interactive 360 drag & auto-pan state
  const [anglePct, setAnglePct] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [playing360, setPlaying360] = useState(autoDir !== 'none');
  const dragStartRef = useRef<{x: number; startPct: number} | null>(null);

  // Sync playing state when admin changes direction live
  useEffect(() => {
    setPlaying360(autoDir !== 'none');
  }, [autoDir]);

  // Smooth 60fps requestAnimationFrame loop for interactive 360 auto-rotation
  useEffect(() => {
    if (!is360 || !playing360 || autoDir === 'none' || isDragging) return;
    if (pauseOnHover && isHovered) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    let rafId = 0;
    let lastTs = performance.now();
    const directionSign = autoDir === 'right-to-left' ? -1 : 1;
    const step = (ts: number) => {
      const dt = Math.min(0.1, (ts - lastTs) / 1000);
      lastTs = ts;
      const pctPerSec = 100 / rotateSpeedSec;
      setAnglePct((prev) => {
        let next = prev + directionSign * pctPerSec * dt;
        if (next >= 100) next -= 100;
        if (next < 0) next += 100;
        return next;
      });
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [is360, playing360, autoDir, rotateSpeedSec, isDragging, pauseOnHover, isHovered]);

  // Interactive 3D cursor tilt state
  const [tilt, setTilt] = useState<{rx: number; ry: number}>({rx: 0, ry: 0});
  const isTilt3d = motion?.motionEffect === 'tilt-3d';

  const handleTiltMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!isTilt3d) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const py = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({rx: -py * 16, ry: px * 16});
  };

  const handleTiltLeave = () => {
    if (isTilt3d) setTilt({rx: 0, ry: 0});
    setIsHovered(false);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!is360) return;
    dragStartRef.current = {x: e.clientX, startPct: anglePct};
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!is360 || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const rect = e.currentTarget.getBoundingClientRect();
    const deltaPct = (dx / Math.max(120, rect.width)) * 100;
    let next = dragStartRef.current.startPct - deltaPct;
    while (next >= 100) next -= 100;
    while (next < 0) next += 100;
    setAnglePct(next);
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
    setIsDragging(false);
  };

  const motionClass = getMotionAnimationClass(motion);
  const motionDur = motion?.motionSpeedSec
    ? `${motion.motionSpeedSec}s`
    : motion?.motionEffect === 'jump'
      ? '2.2s'
      : motion?.motionEffect === 'bounce-soft'
        ? '2.8s'
        : motion?.motionEffect === 'float'
          ? '4.5s'
          : motion?.motionEffect === 'swing'
            ? '3.6s'
            : motion?.motionEffect === 'pulse-gentle'
              ? '3.2s'
              : '10s';

  const wrapperStyle: CSSProperties = {
    ...style,
    ['--motion-dur' as string]: motionDur,
    ...(isTilt3d
      ? {
          transform: `perspective(900px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
          transition: 'transform 0.16s ease-out',
        }
      : {}),
  };

  if (isVideo) {
    const resolvedVideo = (videoUrl || src).trim();
    return (
      <div
        className={`relative overflow-hidden ${motionClass} ${className}`}
        style={wrapperStyle}
        onMouseEnter={() => setIsHovered(true)}
        onMouseMove={handleTiltMove}
        onMouseLeave={handleTiltLeave}
      >
        <video
          src={resolvedVideo}
          poster={posterUrl || (mediaType === 'video' ? undefined : src) || undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={alt}
          className={`w-full h-full ${imgClassName || 'object-cover'}`}
        />
      </div>
    );
  }

  if (is360) {
    const effectiveSrc = (motion?.converted360Url || src || '').trim();
    const isTurntable = motion?.media360Mode === 'turntable';

    return (
      <div
        className={`relative overflow-hidden select-none touch-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'} ${className}`}
        style={wrapperStyle}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          handlePointerUp();
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="img"
        aria-label={`${alt} (Interactive 360 degree view — drag left or right)`}
      >
        {isTurntable ? (
          <div
            className="w-full h-full flex items-center justify-center"
            style={{
              transform: `perspective(1000px) rotateY(${(anglePct * 3.6).toFixed(2)}deg)`,
              transformStyle: 'preserve-3d',
            }}
          >
            <ResilientImage
              src={effectiveSrc}
              alt={alt}
              priority={priority}
              targetWidth={targetWidth}
              targetHeight={targetHeight}
              autoUpscale={autoUpscale}
              autoEnhance={autoEnhance}
              quality={quality}
              onLoad={onLoad}
              className={`w-full h-full pointer-events-none ${imgClassName || 'object-contain'}`}
            />
          </div>
        ) : (
          <div
            className={`w-full h-full ${motionClass}`}
            style={{
              backgroundImage: `url("${effectiveSrc.replace(/"/g, '%22')}")`,
              backgroundRepeat: 'repeat-x',
              backgroundSize: 'auto 100%',
              backgroundPosition: `${anglePct.toFixed(3)}% 50%`,
            }}
          />
        )}

        {/* Hidden preload image so onLoad dimensions still fire cleanly */}
        {onLoad && (
          <img
            src={effectiveSrc}
            alt=""
            aria-hidden="true"
            onLoad={onLoad}
            className="sr-only"
            referrerPolicy="no-referrer"
          />
        )}

        {show360Controls && (
          <div
            className={`absolute ${compactControls ? 'bottom-1.5 right-1.5 gap-1' : 'bottom-2.5 right-2.5 gap-1.5'} z-20 flex items-center bg-black/65 backdrop-blur-sm text-white rounded-md px-2 py-1 text-[10px] font-medium`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="tabular-nums tracking-wide">360°</span>
            <span className="opacity-60 tabular-nums">{Math.round(anglePct * 3.6)}°</span>
            {autoDir !== 'none' && (
              <button
                type="button"
                onClick={() => setPlaying360((v) => !v)}
                aria-label={playing360 ? 'Pause 360 rotation' : 'Play 360 rotation'}
                className="p-0.5 hover:bg-white/20 rounded cursor-pointer"
              >
                {playing360 ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => setAnglePct(0)}
              aria-label="Reset 360 view"
              className="p-0.5 hover:bg-white/20 rounded cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden ${motionClass} ${className}`}
      style={wrapperStyle}
      onMouseEnter={() => setIsHovered(true)}
      onMouseMove={handleTiltMove}
      onMouseLeave={handleTiltLeave}
    >
      <ResilientImage
        src={src}
        alt={alt}
        priority={priority}
        targetWidth={targetWidth}
        targetHeight={targetHeight}
        autoUpscale={autoUpscale}
        autoEnhance={autoEnhance}
        quality={quality}
        onLoad={onLoad}
        className={`w-full h-full ${imgClassName || 'object-cover'}`}
      />
    </div>
  );
}
