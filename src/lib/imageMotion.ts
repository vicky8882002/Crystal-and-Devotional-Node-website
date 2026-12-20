export type MediaMotionEffect =
  | 'none'
  | 'rotate-circle-ltr'
  | 'rotate-circle-rtl'
  | 'rotate-360-ltr'
  | 'rotate-360-rtl'
  | 'jump'
  | 'bounce-soft'
  | 'hover-zoom'
  | 'hover-lift'
  | 'hover-rotate'
  | 'hover-flip'
  | 'float'
  | 'tilt-3d'
  | 'swing'
  | 'pulse-gentle'
  | 'shimmer';

export type AutoRotateDirection = 'none' | 'left-to-right' | 'right-to-left';

export type Media360Mode = 'cylindrical' | 'equirectangular' | 'turntable';

export interface ImageMotionConfig {
  is360?: boolean;
  originalImageUrl?: string;
  converted360Url?: string;
  media360Mode?: Media360Mode;
  autoRotateDirection?: AutoRotateDirection;
  autoRotateSpeedSec?: number;
  motionEffect?: MediaMotionEffect;
  motionSpeedSec?: number;
  motionOnHoverOnly?: boolean;
  motionPauseOnHover?: boolean;
}

export interface MotionEffectOption {
  id: MediaMotionEffect;
  label: string;
  category: 'Rotation' | 'Bounce & Float' | 'Hover' | 'Ambient';
  description: string;
}

export const MOTION_EFFECT_OPTIONS: MotionEffectOption[] = [
  {id: 'none', label: 'None (Standard)', category: 'Ambient', description: 'Static standard display.'},
  {
    id: 'rotate-circle-ltr',
    label: 'Auto Rotate Circle (Left → Right)',
    category: 'Rotation',
    description: 'Smooth continuous clockwise circular spin.',
  },
  {
    id: 'rotate-circle-rtl',
    label: 'Auto Rotate Circle (Right → Left)',
    category: 'Rotation',
    description: 'Smooth continuous counter-clockwise circular spin.',
  },
  {
    id: 'rotate-360-ltr',
    label: '360° Turntable Spin (Left → Right)',
    category: 'Rotation',
    description: '3D horizontal Y-axis spin from left to right.',
  },
  {
    id: 'rotate-360-rtl',
    label: '360° Turntable Spin (Right → Left)',
    category: 'Rotation',
    description: '3D horizontal Y-axis spin from right to left.',
  },
  {
    id: 'jump',
    label: 'Jump',
    category: 'Bounce & Float',
    description: 'Crisp vertical jump loop to grab attention.',
  },
  {
    id: 'bounce-soft',
    label: 'Soft Bounce',
    category: 'Bounce & Float',
    description: 'Gentle elastic vertical bounce.',
  },
  {
    id: 'float',
    label: 'Floating Levitation',
    category: 'Bounce & Float',
    description: 'Calm drifting up-and-down float.',
  },
  {
    id: 'swing',
    label: 'Pendulum Swing',
    category: 'Bounce & Float',
    description: 'Soft left-right pendulum sway.',
  },
  {
    id: 'hover-zoom',
    label: 'Hover Zoom',
    category: 'Hover',
    description: 'Smooth zoom-in scale on pointer hover.',
  },
  {
    id: 'hover-lift',
    label: 'Hover Lift',
    category: 'Hover',
    description: 'Elevates upward slightly with soft depth on hover.',
  },
  {
    id: 'hover-rotate',
    label: 'Hover Rotate',
    category: 'Hover',
    description: 'Tilts and spins slightly when hovered.',
  },
  {
    id: 'hover-flip',
    label: 'Hover 3D Flip',
    category: 'Hover',
    description: 'Performs a crisp 3D horizontal flip on hover.',
  },
  {
    id: 'tilt-3d',
    label: 'Interactive 3D Tilt',
    category: 'Hover',
    description: 'Follows cursor angle with subtle 3D perspective tilt.',
  },
  {
    id: 'pulse-gentle',
    label: 'Gentle Pulse',
    category: 'Ambient',
    description: 'Subtle breathing scale pulse.',
  },
  {
    id: 'shimmer',
    label: 'Light Shimmer Sweep',
    category: 'Ambient',
    description: 'Soft diagonal sheen sweep across the image.',
  },
];

export const DEFAULT_IMAGE_MOTION: ImageMotionConfig = {
  is360: false,
  media360Mode: 'cylindrical',
  autoRotateDirection: 'none',
  autoRotateSpeedSec: 18,
  motionEffect: 'none',
  motionSpeedSec: 8,
  motionOnHoverOnly: false,
  motionPauseOnHover: true,
};

const VALID_EFFECTS = new Set<string>(MOTION_EFFECT_OPTIONS.map((o) => o.id));
const VALID_DIRS = new Set<string>(['none', 'left-to-right', 'right-to-left']);
const VALID_360_MODES = new Set<string>(['cylindrical', 'equirectangular', 'turntable']);

export function sanitizeImageMotion(raw: Partial<ImageMotionConfig> | undefined): ImageMotionConfig {
  if (!raw || typeof raw !== 'object') return {...DEFAULT_IMAGE_MOTION};
  const effect = typeof raw.motionEffect === 'string' && VALID_EFFECTS.has(raw.motionEffect)
    ? (raw.motionEffect as MediaMotionEffect)
    : 'none';
  const dir = typeof raw.autoRotateDirection === 'string' && VALID_DIRS.has(raw.autoRotateDirection)
    ? (raw.autoRotateDirection as AutoRotateDirection)
    : 'none';
  const mode = typeof raw.media360Mode === 'string' && VALID_360_MODES.has(raw.media360Mode)
    ? (raw.media360Mode as Media360Mode)
    : 'cylindrical';
  const rotSpeed = Number(raw.autoRotateSpeedSec);
  const motSpeed = Number(raw.motionSpeedSec);
  return {
    is360: Boolean(raw.is360),
    originalImageUrl: typeof raw.originalImageUrl === 'string' ? raw.originalImageUrl.trim().slice(0, 600) : undefined,
    converted360Url: typeof raw.converted360Url === 'string' ? raw.converted360Url.trim().slice(0, 600) : undefined,
    media360Mode: mode,
    autoRotateDirection: dir,
    autoRotateSpeedSec: Number.isFinite(rotSpeed) ? Math.max(4, Math.min(60, Math.round(rotSpeed))) : 18,
    motionEffect: effect,
    motionSpeedSec: Number.isFinite(motSpeed) ? Math.max(0.8, Math.min(45, Number(motSpeed.toFixed(1)))) : 8,
    motionOnHoverOnly: Boolean(raw.motionOnHoverOnly),
    motionPauseOnHover: raw.motionPauseOnHover !== false,
  };
}

export function getMotionAnimationClass(motion?: ImageMotionConfig): string {
  if (!motion || !motion.motionEffect || motion.motionEffect === 'none') return '';
  if (motion.motionEffect === 'tilt-3d') return 'motion-fx-tilt-3d';
  const hoverPrefix = motion.motionOnHoverOnly ? 'motion-hover-only ' : '';
  const pausePrefix = motion.motionPauseOnHover !== false ? 'motion-pause-hover ' : '';
  return `${hoverPrefix}${pausePrefix}motion-fx-${motion.motionEffect}`;
}

export function hasActiveMotion(motion?: ImageMotionConfig): boolean {
  if (!motion) return false;
  return Boolean(
    motion.is360 ||
      (motion.motionEffect && motion.motionEffect !== 'none') ||
      (motion.autoRotateDirection && motion.autoRotateDirection !== 'none'),
  );
}
