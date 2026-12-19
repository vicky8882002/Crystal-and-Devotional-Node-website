import {
  Award,
  CheckCircle2,
  CircleDot,
  Cloud,
  Compass,
  Crown,
  Diamond,
  Feather,
  Flame,
  Flower2,
  Gem,
  Heart,
  Hexagon,
  Infinity as InfinityIcon,
  Leaf,
  Moon,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Waves,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export type FloatingIconSize = 'sm' | 'md' | 'lg';

export interface ProductFloatingIconsConfig {
  enabled: boolean;
  iconIds: string[];
  color: string;
  bgColor?: string;
  opacity?: number; // 0.08..0.85
  size?: FloatingIconSize;
}

export const DEFAULT_FLOATING_ICONS_CONFIG: ProductFloatingIconsConfig = {
  enabled: false,
  iconIds: ['sparkles', 'star', 'flower2'],
  color: '#B58938',
  bgColor: '',
  opacity: 0.38,
  size: 'sm',
};

export interface FloatingIconOption {
  id: string;
  label: string;
  category: 'sacred' | 'nature' | 'luxury' | 'geometric';
  Icon: LucideIcon;
}

export const FLOATING_ICON_CATALOG: FloatingIconOption[] = [
  {id: 'sparkles', label: 'Sparkles', category: 'sacred', Icon: Sparkles},
  {id: 'star', label: 'Star', category: 'sacred', Icon: Star},
  {id: 'flower2', label: 'Lotus', category: 'sacred', Icon: Flower2},
  {id: 'sun', label: 'Sun', category: 'sacred', Icon: Sun},
  {id: 'moon', label: 'Moon', category: 'sacred', Icon: Moon},
  {id: 'flame', label: 'Diya Flame', category: 'sacred', Icon: Flame},
  {id: 'infinity', label: 'Infinity', category: 'sacred', Icon: InfinityIcon},
  {id: 'circledot', label: 'Bindu', category: 'sacred', Icon: CircleDot},
  {id: 'leaf', label: 'Leaf', category: 'nature', Icon: Leaf},
  {id: 'feather', label: 'Feather', category: 'nature', Icon: Feather},
  {id: 'waves', label: 'Waves', category: 'nature', Icon: Waves},
  {id: 'wind', label: 'Wind', category: 'nature', Icon: Wind},
  {id: 'cloud', label: 'Cloud', category: 'nature', Icon: Cloud},
  {id: 'snowflake', label: 'Mandala', category: 'nature', Icon: Snowflake},
  {id: 'heart', label: 'Heart', category: 'luxury', Icon: Heart},
  {id: 'gem', label: 'Gem', category: 'luxury', Icon: Gem},
  {id: 'diamond', label: 'Diamond', category: 'luxury', Icon: Diamond},
  {id: 'crown', label: 'Crown', category: 'luxury', Icon: Crown},
  {id: 'award', label: 'Award', category: 'luxury', Icon: Award},
  {id: 'shieldcheck', label: 'Shield', category: 'luxury', Icon: ShieldCheck},
  {id: 'checkcircle2', label: 'Verified', category: 'geometric', Icon: CheckCircle2},
  {id: 'hexagon', label: 'Hexagon', category: 'geometric', Icon: Hexagon},
  {id: 'compass', label: 'Compass', category: 'geometric', Icon: Compass},
  {id: 'zap', label: 'Energy', category: 'geometric', Icon: Zap},
];

export const FLOATING_ICON_MAP: Record<string, LucideIcon> = Object.fromEntries(
  FLOATING_ICON_CATALOG.map((item) => [item.id, item.Icon]),
);

export const VALID_FLOATING_ICON_IDS = new Set(FLOATING_ICON_CATALOG.map((i) => i.id));

export const FLOATING_ICON_COLOR_SWATCHES = [
  {label: 'Antique Gold', hex: '#B58938'},
  {label: 'Saffron', hex: '#D97706'},
  {label: 'Temple Maroon', hex: '#7A241D'},
  {label: 'Emerald', hex: '#1D5E2A'},
  {label: 'Royal Blue', hex: '#1E40AF'},
  {label: 'Rose Gold', hex: '#BE4D6E'},
  {label: 'Plum', hex: '#6D28D9'},
  {label: 'Warm Bronze', hex: '#8C6239'},
  {label: 'Teal', hex: '#0F766E'},
  {label: 'Soft Slate', hex: '#64748B'},
] as const;

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seedStr: string) {
  let state = hashSeed(seedStr) || 123456789;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

export type MarginFillMode = 'sides' | 'top_bottom' | 'all';

export interface FloatingIconSpot {
  key: string;
  iconId: string;
  leftPct: number;
  topPct: number;
  scale: number;
  rotateDeg: number;
  dxPx: number;
  dyPx: number;
  durationSec: number;
  delaySec: number;
  opacityFactor: number;
}

/**
 * Generates deterministic scattered positions concentrated inside the empty
 * unmatched margins (left/right for tall images, top/bottom for wide images).
 */
export function buildFloatingIconSpots(
  seed: string,
  iconIds: string[],
  mode: MarginFillMode,
  marginFraction = 0.2,
): FloatingIconSpot[] {
  const validIds = iconIds.filter((id) => Boolean(FLOATING_ICON_MAP[id]));
  if (validIds.length === 0) return [];

  const rand = createRng(`${seed}:${validIds.join(',')}:${mode}`);
  const spots: FloatingIconSpot[] = [];

  // Keep icons comfortably inside the visible margin band
  const band = Math.max(0.09, Math.min(0.32, marginFraction));
  const totalCount = mode === 'all' ? 14 : band >= 0.18 ? 16 : 12;

  for (let i = 0; i < totalCount; i++) {
    const iconId = validIds[i % validIds.length];
    let leftPct = 50;
    let topPct = 50;

    if (mode === 'sides') {
      const isLeft = i % 2 === 0;
      const depth = rand() * Math.max(0.05, band - 0.025) + 0.015;
      leftPct = isLeft ? depth * 100 : (1 - depth) * 100;
      topPct = 8 + ((Math.floor(i / 2) + rand() * 0.7) / Math.ceil(totalCount / 2)) * 84;
    } else if (mode === 'top_bottom') {
      const isTop = i % 2 === 0;
      const depth = rand() * Math.max(0.05, band - 0.025) + 0.015;
      topPct = isTop ? depth * 100 : (1 - depth) * 100;
      leftPct = 7 + ((Math.floor(i / 2) + rand() * 0.7) / Math.ceil(totalCount / 2)) * 86;
    } else {
      // Edge-ring scatter for preview
      const side = i % 4;
      if (side === 0) {
        leftPct = 4 + rand() * 14;
        topPct = 10 + rand() * 80;
      } else if (side === 1) {
        leftPct = 82 + rand() * 14;
        topPct = 10 + rand() * 80;
      } else if (side === 2) {
        leftPct = 18 + rand() * 64;
        topPct = 4 + rand() * 12;
      } else {
        leftPct = 18 + rand() * 64;
        topPct = 84 + rand() * 12;
      }
    }

    spots.push({
      key: `${iconId}-${i}`,
      iconId,
      leftPct: Math.max(2, Math.min(96, leftPct)),
      topPct: Math.max(2, Math.min(95, topPct)),
      scale: 0.75 + rand() * 0.55,
      rotateDeg: Math.round((rand() - 0.5) * 44),
      dxPx: Math.round((rand() - 0.5) * 10),
      dyPx: Math.round(-4 - rand() * 8),
      durationSec: 4.8 + rand() * 3.8,
      delaySec: -(rand() * 4.5),
      opacityFactor: 0.68 + rand() * 0.32,
    });
  }

  return spots;
}

export function sanitizeFloatingIconsClient(
  raw?: Partial<ProductFloatingIconsConfig>,
): ProductFloatingIconsConfig {
  const iconIds = Array.isArray(raw?.iconIds)
    ? Array.from(
        new Set(
          raw.iconIds
            .map((id) => String(id || '').trim().toLowerCase())
            .filter((id) => VALID_FLOATING_ICON_IDS.has(id)),
        ),
      ).slice(0, 12)
    : [];
  const color =
    typeof raw?.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.color.trim())
      ? raw.color.trim()
      : DEFAULT_FLOATING_ICONS_CONFIG.color;
  const bgColor =
    typeof raw?.bgColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.bgColor.trim())
      ? raw.bgColor.trim()
      : '';
  const opacityNum = Number(raw?.opacity);
  const opacity = Number.isFinite(opacityNum)
    ? Math.max(0.08, Math.min(0.85, opacityNum))
    : DEFAULT_FLOATING_ICONS_CONFIG.opacity;
  const size: FloatingIconSize =
    raw?.size === 'md' || raw?.size === 'lg' ? raw.size : 'sm';

  return {
    enabled: Boolean(raw?.enabled),
    iconIds,
    color,
    bgColor,
    opacity,
    size,
  };
}
