import {
  Bell,
  ExternalLink,
  Flame,
  Gem,
  Home,
  Info,
  LayoutGrid,
  Phone,
  Shield,
  Sparkles,
  Sun,
  Truck,
  User,
} from 'lucide-react';
import type {CSSProperties, ReactNode} from 'react';
import type {
  BrandLogoPreset,
  BrandLogoStyleConfig,
  LogoCustomColorsConfig,
  MenuIconKey,
} from '../lib/storeTypes.ts';
import {DEFAULT_BRAND_LOGO_STYLE, resolveFontStack} from '../lib/themeAndBuilder.ts';

export interface SacredIconMeta {
  key: MenuIconKey;
  label: string;
  group: 'Spiritual & Faith' | 'Angel & Mystic' | 'Tarot & Palmistry' | 'Yoga & Meditation' | 'Festivals & Rituals' | 'Store Utility';
}

export const SACRED_ICON_OPTIONS: SacredIconMeta[] = [
  {key: 'none', label: 'No Icon', group: 'Store Utility'},
  {key: 'default_ornament', label: 'Temple Wing Ornament', group: 'Spiritual & Faith'},
  {key: 'angel', label: 'Angel Logo (Halo & Wings)', group: 'Angel & Mystic'},
  {key: 'angel_wings', label: 'Guardian Angel Wings', group: 'Angel & Mystic'},
  {key: 'om', label: 'Om (ॐ Sacred Sound)', group: 'Spiritual & Faith'},
  {key: 'cross', label: 'Christian Cross', group: 'Spiritual & Faith'},
  {key: 'crescent_star', label: 'Crescent & Star', group: 'Spiritual & Faith'},
  {key: 'khanda', label: 'Khanda', group: 'Spiritual & Faith'},
  {key: 'star_david', label: 'Six-Pointed Star', group: 'Spiritual & Faith'},
  {key: 'dharmachakra', label: 'Dharma Wheel', group: 'Spiritual & Faith'},
  {key: 'trishul', label: 'Shiva Trishul', group: 'Spiritual & Faith'},
  {key: 'shankh', label: 'Sacred Conch (Shankh)', group: 'Spiritual & Faith'},
  {key: 'kalash', label: 'Purna Kalash', group: 'Spiritual & Faith'},
  {key: 'tarot_card', label: 'Tarot Arcana Card', group: 'Tarot & Palmistry'},
  {key: 'crystal_ball', label: 'Crystal Ball', group: 'Tarot & Palmistry'},
  {key: 'third_eye', label: 'Mystic Third Eye', group: 'Tarot & Palmistry'},
  {key: 'moon_phases', label: 'Lunar Moon Phases', group: 'Tarot & Palmistry'},
  {key: 'pendulum', label: 'Divination Pendulum', group: 'Tarot & Palmistry'},
  {key: 'palm_hand', label: 'Palm Reading Hand', group: 'Tarot & Palmistry'},
  {key: 'zodiac_wheel', label: 'Astrology Zodiac Wheel', group: 'Tarot & Palmistry'},
  {key: 'yoga_pose', label: 'Yoga Lotus Meditation', group: 'Yoga & Meditation'},
  {key: 'chakra_wheel', label: '7-Chakra Energy Lotus', group: 'Yoga & Meditation'},
  {key: 'lotus', label: 'Sacred Lotus Flower', group: 'Yoga & Meditation'},
  {key: 'namaste', label: 'Namaste Mudra Hands', group: 'Yoga & Meditation'},
  {key: 'mandala', label: 'Sacred Mandala', group: 'Yoga & Meditation'},
  {key: 'diya', label: 'Diwali Clay Diya Lamp', group: 'Festivals & Rituals'},
  {key: 'christmas_tree', label: 'Christmas Tree', group: 'Festivals & Rituals'},
  {key: 'snowflake', label: 'Winter Snow / Ice', group: 'Festivals & Rituals'},
  {key: 'holi_colors', label: 'Holi Celebration Bloom', group: 'Festivals & Rituals'},
  {key: 'lantern', label: 'Festival Lantern', group: 'Festivals & Rituals'},
  {key: 'sun', label: 'Radiant Sun / Surya', group: 'Festivals & Rituals'},
  {key: 'home', label: 'Home', group: 'Store Utility'},
  {key: 'grid', label: 'Catalog Grid', group: 'Store Utility'},
  {key: 'sparkles', label: 'Sparkles / Highlight', group: 'Store Utility'},
  {key: 'flame', label: 'Sacred Flame', group: 'Festivals & Rituals'},
  {key: 'gem', label: 'Crystal / Gem', group: 'Store Utility'},
  {key: 'truck', label: 'Shipping / Track', group: 'Store Utility'},
  {key: 'info', label: 'About / Info', group: 'Store Utility'},
  {key: 'phone', label: 'Phone / Contact', group: 'Store Utility'},
  {key: 'shield', label: 'Verified / Admin Shield', group: 'Store Utility'},
  {key: 'user', label: 'User / Account', group: 'Store Utility'},
  {key: 'bell', label: 'Temple Bell', group: 'Festivals & Rituals'},
  {key: 'external', label: 'External Link', group: 'Store Utility'},
];

export function BrandLogoMark({
  logoUrl,
  logoPreset = 'lotus',
  alt = 'Advitya Sanatani Store',
  size = 'md',
  imageSizePx,
  imageWidthPx,
  iconSizePx,
  logoColors,
}: {
  logoUrl?: string;
  logoPreset?: BrandLogoPreset;
  alt?: string;
  size?: 'sm' | 'md';
  imageSizePx?: number;
  imageWidthPx?: number;
  iconSizePx?: number;
  logoColors?: LogoCustomColorsConfig;
}) {
  const dim = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';
  const useCustomLogoFrame = Boolean(logoColors?.customColorsEnabled);
  const borderCol =
    logoColors?.imageBorderColor && logoColors.imageBorderColor !== 'transparent'
      ? logoColors.imageBorderColor
      : '';
  const logoFrameStyle: CSSProperties | undefined = useCustomLogoFrame
    ? {
        backgroundColor: logoColors?.imageBgColor || 'transparent',
        borderColor: borderCol || 'transparent',
        borderWidth: borderCol ? '1px' : '0px',
        borderStyle: borderCol ? 'solid' : 'none',
        borderRadius: `${logoColors?.imageRoundedPx ?? 6}px`,
        padding: `${logoColors?.imagePaddingPx ?? 0}px`,
      }
    : undefined;
  if (logoUrl && logoUrl.trim()) {
    const hasCustomImgPx = typeof imageSizePx === 'number' && imageSizePx > 0;
    const hasCustomWidthPx = typeof imageWidthPx === 'number' && imageWidthPx > 0;
    return (
      <span
        style={logoFrameStyle}
        className="inline-flex items-center justify-center shrink-0 relative overflow-hidden"
      >
        <img
          src={logoUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          style={
            hasCustomImgPx || hasCustomWidthPx
              ? {
                  height: `${hasCustomImgPx ? imageSizePx : 40}px`,
                  width: hasCustomWidthPx ? `${imageWidthPx}px` : 'auto',
                  maxWidth: hasCustomWidthPx
                    ? `${imageWidthPx}px`
                    : `${Math.max(Math.round((imageSizePx || 40) * 4.5), 180)}px`,
                }
              : undefined
          }
          className={
            hasCustomImgPx || hasCustomWidthPx
              ? 'rounded-md object-contain shrink-0'
              : `${dim} rounded-md object-contain ${useCustomLogoFrame ? '' : 'border border-[#E4D9C8] bg-[#FAF7F2]'} shrink-0`
          }
        />
        {useCustomLogoFrame && logoColors?.imageTintColor ? (
          <span
            aria-hidden="true"
            style={{
              backgroundColor: logoColors.imageTintColor,
              mixBlendMode: 'multiply',
              opacity: 0.22,
            }}
            className="absolute inset-0 pointer-events-none"
          />
        ) : null}
      </span>
    );
  }

  const hasCustomIconPx = typeof iconSizePx === 'number' && iconSizePx > 0;
  const resolvedIconPx = hasCustomIconPx ? iconSizePx : size === 'sm' ? 20 : 24;
  const badgePx = Math.max(24, Math.round(resolvedIconPx + (size === 'sm' ? 8 : 12)));
  const badgeStyle: CSSProperties | undefined = hasCustomIconPx
    ? {width: `${badgePx}px`, height: `${badgePx}px`}
    : undefined;
  const innerStyle: CSSProperties | undefined = hasCustomIconPx
    ? {width: `${resolvedIconPx}px`, height: `${resolvedIconPx}px`}
    : undefined;

  if (logoPreset === 'angel' || logoPreset === 'om' || logoPreset === 'cross' || logoPreset === 'tarot') {
    const keyMap: Record<'angel' | 'om' | 'cross' | 'tarot', MenuIconKey> = {
      angel: 'angel',
      om: 'om',
      cross: 'cross',
      tarot: 'tarot_card',
    };
    return (
      <span
        style={badgeStyle}
        className={`${hasCustomIconPx ? '' : dim} rounded-md bg-[#F3ECE1] border border-[#DFD1B8] inline-flex items-center justify-center shrink-0 text-[#7A241D]`}
        aria-hidden="true"
      >
        <span
          style={innerStyle}
          className={
            hasCustomIconPx
              ? 'inline-flex items-center justify-center'
              : `inline-flex items-center justify-center ${size === 'sm' ? 'w-5 h-5' : 'w-6 h-6'}`
          }
        >
          <MenuIconGraphic iconKey={keyMap[logoPreset]} className="w-full h-full" />
        </span>
      </span>
    );
  }

  return (
    <span
      style={badgeStyle}
      className={`${hasCustomIconPx ? '' : dim} rounded-md bg-[#F3ECE1] border border-[#DFD1B8] inline-flex items-center justify-center shrink-0 text-[#7A241D]`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 36 36"
        style={innerStyle}
        className={hasCustomIconPx ? '' : size === 'sm' ? 'w-5 h-5' : 'w-6 h-6'}
        fill="none"
      >
        <circle cx="18" cy="18" r="15.5" stroke="#B58938" strokeWidth="1.2" strokeDasharray="2 2" />
        <path d="M18 7C16 11.5 15.5 14.5 18 19C20.5 14.5 20 11.5 18 7Z" fill="#7A241D" />
        <path d="M18 19C13.5 17 10.5 13 9.5 10C12 10 15.2 12.2 18 19Z" fill="#B58938" opacity="0.9" />
        <path d="M18 19C22.5 17 25.5 13 26.5 10C24 10 20.8 12.2 18 19Z" fill="#B58938" opacity="0.9" />
        <path
          d="M10.5 22.5C13.2 21 15.6 21 18 22.8C20.4 21 22.8 21 25.5 22.5C23.4 25.4 20.9 27 18 27C15.1 27 12.6 25.4 10.5 22.5Z"
          stroke="#7A241D"
          strokeWidth="1.4"
          fill="#FAF7F2"
        />
      </svg>
    </span>
  );
}

export function BrandLockup({
  websiteName,
  websiteTagline,
  brandLogoUrl,
  brandLogoPreset = 'lotus',
  logoStyle,
  logoColors,
  defaultTitleColor,
  defaultSubtextColor,
  compact = false,
  align = 'left',
}: {
  websiteName: string;
  websiteTagline?: string;
  brandLogoUrl?: string;
  brandLogoPreset?: BrandLogoPreset;
  logoStyle?: BrandLogoStyleConfig;
  logoColors?: LogoCustomColorsConfig;
  defaultTitleColor?: string;
  defaultSubtextColor?: string;
  compact?: boolean;
  align?: 'left' | 'center';
}) {
  const cfg: BrandLogoStyleConfig = {
    ...DEFAULT_BRAND_LOGO_STYLE,
    ...(logoStyle || {}),
  };

  const titleText = cfg.titleTextOverride?.trim() || websiteName;
  const subText = cfg.subtitleTextOverride?.trim() || (websiteTagline || '').trim();
  const showSub = cfg.showSubtext !== false && Boolean(subText);

  const imagePx = compact
    ? Math.min(cfg.logoImageSizePx || 40, 48)
    : Math.max(20, Math.min(220, cfg.logoImageSizePx || 40));
  const rawWidthPx = Math.max(0, Math.min(480, cfg.logoImageWidthPx || 0));
  const imageWidthPx = compact && rawWidthPx > 0 ? Math.min(rawWidthPx, 170) : rawWidthPx;
  const iconPx = compact
    ? Math.min(cfg.logoIconSizePx || 24, 28)
    : Math.max(14, Math.min(110, cfg.logoIconSizePx || 24));
  const titlePx = compact
    ? Math.min(cfg.titleSizePx || 22, 18)
    : Math.max(12, Math.min(60, cfg.titleSizePx || 24));
  const subPx = compact
    ? Math.min(cfg.subtextSizePx || 10, 10)
    : Math.max(8, Math.min(28, cfg.subtextSizePx || 10));

  const pt = compact ? Math.round((cfg.logoPaddingTopPx || 0) * 0.6) : Math.max(0, Math.min(80, cfg.logoPaddingTopPx || 0));
  const pr = compact ? Math.round((cfg.logoPaddingRightPx || 0) * 0.6) : Math.max(0, Math.min(80, cfg.logoPaddingRightPx || 0));
  const pb = compact ? Math.round((cfg.logoPaddingBottomPx || 0) * 0.6) : Math.max(0, Math.min(80, cfg.logoPaddingBottomPx || 0));
  const pl = compact ? Math.round((cfg.logoPaddingLeftPx || 0) * 0.6) : Math.max(0, Math.min(80, cfg.logoPaddingLeftPx || 0));
  const lockupPaddingStyle: CSSProperties | undefined =
    pt || pr || pb || pl
      ? {
          paddingTop: `${pt}px`,
          paddingRight: `${pr}px`,
          paddingBottom: `${pb}px`,
          paddingLeft: `${pl}px`,
        }
      : undefined;

  const titleInlineStyle: CSSProperties = {
    fontFamily: resolveFontStack(cfg.titleFont, "'Cormorant Garamond', Georgia, serif"),
    fontSize: `${titlePx}px`,
    color: cfg.titleColor || defaultTitleColor || '#1F1A16',
    fontWeight: cfg.titleBold === false ? 400 : 700,
    fontStyle: cfg.titleItalic ? 'italic' : 'normal',
    textDecoration: cfg.titleUnderline ? 'underline' : 'none',
    textTransform: cfg.titleUppercase ? 'uppercase' : 'none',
    lineHeight: 1.08,
  };

  const subInlineStyle: CSSProperties = {
    fontFamily: resolveFontStack(cfg.subtextFont, "'Plus Jakarta Sans', sans-serif"),
    fontSize: `${subPx}px`,
    color: cfg.subtextColor || defaultSubtextColor || '#7A241D',
    fontWeight: cfg.subtextBold === false ? 400 : 600,
    fontStyle: cfg.subtextItalic ? 'italic' : 'normal',
    textDecoration: cfg.subtextUnderline ? 'underline' : 'none',
    textTransform: cfg.subtextUppercase === false ? 'none' : 'uppercase',
    lineHeight: 1.25,
  };

  const markNode = (
    <BrandLogoMark
      logoUrl={brandLogoUrl}
      logoPreset={brandLogoPreset}
      alt={titleText}
      size={compact ? 'sm' : 'md'}
      imageSizePx={imagePx}
      imageWidthPx={imageWidthPx}
      iconSizePx={iconPx}
      logoColors={logoColors}
    />
  );

  if (cfg.displayMode === 'image_only') {
    return (
      <span
        style={lockupPaddingStyle}
        className="inline-flex items-center justify-center shrink-0"
      >
        {markNode}
        <span className="sr-only">{titleText}</span>
      </span>
    );
  }

  if (cfg.displayMode === 'split_vertical') {
    return (
      <span
        style={lockupPaddingStyle}
        className="inline-flex flex-col items-center text-center gap-1 min-w-0"
      >
        {markNode}
        <span className="flex flex-col items-center leading-none min-w-0">
          <span style={titleInlineStyle} className="tracking-tight truncate max-w-[260px] sm:max-w-none">
            {titleText}
          </span>
          {showSub && (
            <span style={subInlineStyle} className="tracking-[0.14em] truncate max-w-[260px] sm:max-w-none mt-0.5">
              {subText}
            </span>
          )}
        </span>
      </span>
    );
  }

  if (cfg.displayMode === 'split_horizontal') {
    return (
      <span
        style={lockupPaddingStyle}
        className={`inline-flex items-center gap-2.5 sm:gap-3 min-w-0 ${
          align === 'center' ? 'justify-center text-left' : 'text-left'
        }`}
      >
        {markNode}
        <span className="w-px self-stretch bg-[#CDBEAA]/80 my-0.5 shrink-0" aria-hidden="true" />
        <span className="flex flex-col leading-none min-w-0">
          <span style={titleInlineStyle} className="tracking-tight truncate max-w-[175px] sm:max-w-none">
            {titleText}
          </span>
          {showSub && (
            <span style={subInlineStyle} className="tracking-[0.14em] truncate max-w-[175px] sm:max-w-none mt-0.5">
              {subText}
            </span>
          )}
        </span>
      </span>
    );
  }

  return (
    <span
      style={lockupPaddingStyle}
      className={`inline-flex items-center gap-2 sm:gap-2.5 min-w-0 ${
        align === 'center' ? 'justify-center text-left' : 'text-left'
      }`}
    >
      {markNode}
      <span className="flex flex-col leading-none min-w-0">
        <span style={titleInlineStyle} className="tracking-tight truncate max-w-[165px] sm:max-w-none">
          {titleText}
        </span>
        {showSub && (
          <span style={subInlineStyle} className="tracking-[0.14em] truncate max-w-[165px] sm:max-w-none mt-0.5">
            {subText}
          </span>
        )}
      </span>
    </span>
  );
}

export function MenuIconGraphic({
  iconKey,
  iconUrl,
  className = 'w-3.5 h-3.5',
}: {
  iconKey?: MenuIconKey;
  iconUrl?: string;
  className?: string;
}) {
  if (iconUrl && iconUrl.trim()) {
    return (
      <img
        src={iconUrl}
        alt=""
        className={`${className} rounded-xs object-cover shrink-0`}
        aria-hidden="true"
      />
    );
  }
  switch (iconKey) {
    case 'home':
      return <Home className={`${className} shrink-0 text-[#9A6F26]`} aria-hidden="true" />;
    case 'grid':
      return <LayoutGrid className={`${className} shrink-0 text-[#9A6F26]`} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={`${className} shrink-0 text-[#9A6F26]`} aria-hidden="true" />;
    case 'flame':
      return <Flame className={`${className} shrink-0 text-[#7A241D]`} aria-hidden="true" />;
    case 'gem':
      return <Gem className={`${className} shrink-0 text-[#9A6F26]`} aria-hidden="true" />;
    case 'truck':
      return <Truck className={`${className} shrink-0 text-[#9A6F26]`} aria-hidden="true" />;
    case 'info':
      return <Info className={`${className} shrink-0 text-[#9A6F26]`} aria-hidden="true" />;
    case 'phone':
      return <Phone className={`${className} shrink-0 text-[#9A6F26]`} aria-hidden="true" />;
    case 'shield':
      return <Shield className={`${className} shrink-0 text-[#7A241D]`} aria-hidden="true" />;
    case 'user':
      return <User className={`${className} shrink-0 text-[#9A6F26]`} aria-hidden="true" />;
    case 'external':
      return <ExternalLink className={`${className} shrink-0 text-[#9A6F26]`} aria-hidden="true" />;
    case 'bell':
      return <Bell className={`${className} shrink-0 text-[#9A6F26]`} aria-hidden="true" />;
    case 'sun':
      return <Sun className={`${className} shrink-0 text-[#9A6F26]`} aria-hidden="true" />;
    case 'lotus':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#7A241D]`} fill="none" aria-hidden="true">
          <path d="M12 4C10.5 8 10.5 11.5 12 15C13.5 11.5 13.5 8 12 4Z" fill="currentColor" />
          <path d="M12 15C8.5 13.5 6.5 10 5.5 7.5C8 7.5 10.5 9.5 12 15Z" fill="#B58938" />
          <path d="M12 15C15.5 13.5 17.5 10 18.5 7.5C16 7.5 13.5 9.5 12 15Z" fill="#B58938" />
          <path d="M5 17C8 15.8 10 16 12 17.6C14 16 16 15.8 19 17C17 19.3 14.5 20.5 12 20.5C9.5 20.5 7 19.3 5 17Z" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case 'angel':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#7A241D]`} fill="none" aria-hidden="true">
          <ellipse cx="12" cy="4.2" rx="4.2" ry="1.3" stroke="#B58938" strokeWidth="1.4" />
          <circle cx="12" cy="8.5" r="2.1" fill="currentColor" />
          <path d="M10.2 11.5C7 10 4 7.5 2.5 5.5C2.5 9.5 4.8 12.8 9 14.2" stroke="#B58938" strokeWidth="1.5" strokeLinecap="round" fill="#B58938" fillOpacity="0.2" />
          <path d="M13.8 11.5C17 10 20 7.5 21.5 5.5C21.5 9.5 19.2 12.8 15 14.2" stroke="#B58938" strokeWidth="1.5" strokeLinecap="round" fill="#B58938" fillOpacity="0.2" />
          <path d="M9.5 12.5L12 11.5L14.5 12.5L15.8 20.5H8.2L9.5 12.5Z" fill="currentColor" fillOpacity="0.88" />
        </svg>
      );
    case 'angel_wings':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#B58938]`} fill="none" aria-hidden="true">
          <path d="M11 16C7.5 15 4 12.5 2.5 7C5 8 7.5 9.5 9.5 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M13 16C16.5 15 20 12.5 21.5 7C19 8 16.5 9.5 14.5 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M4 12.5C6.2 13.5 8 14.5 10 17M20 12.5C17.8 13.5 16 14.5 14 17" stroke="#7A241D" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="12" cy="6" r="2.2" stroke="#7A241D" strokeWidth="1.3" />
        </svg>
      );
    case 'om':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#7A241D]`} fill="none" aria-hidden="true">
          <text x="12" y="18" textAnchor="middle" fontSize="16" fontWeight="bold" fill="currentColor" fontFamily="serif">
            ॐ
          </text>
        </svg>
      );
    case 'cross':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#7A241D]`} fill="none" aria-hidden="true">
          <path d="M12 3V21M6.5 8.5H17.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="12" cy="8.5" r="1.4" fill="#B58938" />
        </svg>
      );
    case 'crescent_star':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#9A6F26]`} fill="none" aria-hidden="true">
          <path d="M14.5 4.5A7.5 7.5 0 1 0 19.5 16.8A6 6 0 1 1 14.5 4.5Z" fill="currentColor" />
          <path d="M17.5 7.5L18.2 9.2L20 9.4L18.6 10.6L19 12.4L17.5 11.4L16 12.4L16.4 10.6L15 9.4L16.8 9.2Z" fill="#7A241D" />
        </svg>
      );
    case 'khanda':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#9A6F26]`} fill="none" aria-hidden="true">
          <path d="M12 3V21" stroke="#7A241D" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="11.5" r="4" stroke="currentColor" strokeWidth="1.6" />
          <path d="M5 17C5 13 6.8 9.5 9.5 6.5M19 17C19 13 17.2 9.5 14.5 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'star_david':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#9A6F26]`} fill="none" aria-hidden="true">
          <polygon points="12,3 20,17 4,17" stroke="currentColor" strokeWidth="1.5" />
          <polygon points="12,21 20,7 4,7" stroke="#7A241D" strokeWidth="1.5" />
        </svg>
      );
    case 'dharmachakra':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#9A6F26]`} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="7.5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="2" fill="#7A241D" />
          <path d="M12 2.5V21.5M2.5 12H21.5M5.3 5.3L18.7 18.7M18.7 5.3L5.3 18.7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'trishul':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#7A241D]`} fill="none" aria-hidden="true">
          <path d="M12 3V21M7 5C7 9.5 9 11.5 12 11.5C15 11.5 17 9.5 17 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M9.5 15.5H14.5" stroke="#B58938" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'shankh':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#9A6F26]`} fill="none" aria-hidden="true">
          <path d="M5 14C5 9 9 5 14.5 5C17.5 5 19.5 7 19.5 10C19.5 15 14 19 8.5 19C6.5 19 5 17 5 14Z" stroke="currentColor" strokeWidth="1.6" fill="#FAF7F2" />
          <path d="M10 13C11.5 10.5 14 9 16 10.5C17 11.5 16 14 14 14.5" stroke="#7A241D" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'kalash':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#9A6F26]`} fill="none" aria-hidden="true">
          <path d="M8 11H16L17 15.5C17 18.5 15 20.5 12 20.5C9 20.5 7 18.5 7 15.5L8 11Z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="12" cy="8" r="2.8" fill="#7A241D" />
          <path d="M7 9.5L9.5 11M17 9.5L14.5 11" stroke="#2E6F40" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'tarot_card':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#7A241D]`} fill="none" aria-hidden="true">
          <rect x="6" y="3" width="12" height="18" rx="2" stroke="currentColor" strokeWidth="1.6" fill="#FAF7F2" />
          <path d="M12 7L13.5 10.5L17 12L13.5 13.5L12 17L10.5 13.5L7 12L10.5 10.5Z" fill="#B58938" />
        </svg>
      );
    case 'crystal_ball':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#7A241D]`} fill="none" aria-hidden="true">
          <circle cx="12" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.6" fill="#FAF7F2" />
          <path d="M9.5 8C10 7 11 6.5 12.2 6.5" stroke="#B58938" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M7 19.5H17L15.5 17H8.5L7 19.5Z" fill="#B58938" />
        </svg>
      );
    case 'third_eye':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#7A241D]`} fill="none" aria-hidden="true">
          <path d="M3 12C5.5 7.8 8.7 6 12 6C15.3 6 18.5 7.8 21 12C18.5 16.2 15.3 18 12 18C8.7 18 5.5 16.2 3 12Z" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="3" fill="#B58938" />
          <circle cx="12" cy="12" r="1.2" fill="#1F1A16" />
          <path d="M12 2.5V4.5" stroke="#B58938" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'moon_phases':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#9A6F26]`} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="4" fill="currentColor" />
          <path d="M6 7C4.2 8.5 4.2 15.5 6 17" stroke="#7A241D" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M18 7C19.8 8.5 19.8 15.5 18 17" stroke="#7A241D" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'pendulum':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#9A6F26]`} fill="none" aria-hidden="true">
          <line x1="12" y1="2.5" x2="12" y2="11" stroke="currentColor" strokeWidth="1.5" />
          <polygon points="12,11 16,15 12,21 8,15" fill="#7A241D" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      );
    case 'palm_hand':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#7A241D]`} fill="none" aria-hidden="true">
          <path
            d="M8 12V6.5A1 1 0 0 1 10 6.5V11M10 11V4.8A1 1 0 0 1 12 4.8V11M12 11V5.5A1 1 0 0 1 14 5.5V11M14 11V7.5A1 1 0 0 1 16 7.5V14.5C16 18 14 20.5 11.2 20.5C8.5 20.5 6.8 18.5 6 15.5L4.5 12.2C4.2 11.4 5.2 10.6 6 11.2L8 12.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M8.5 14.5C10.5 13.8 12.5 14 14 15.2" stroke="#B58938" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'zodiac_wheel':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#9A6F26]`} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="12" cy="12" r="4.5" stroke="#7A241D" strokeWidth="1.2" />
          <path d="M12 3.5V7.5M12 16.5V20.5M3.5 12H7.5M16.5 12H20.5" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      );
    case 'yoga_pose':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#7A241D]`} fill="none" aria-hidden="true">
          <circle cx="12" cy="5.5" r="2.2" fill="currentColor" />
          <path d="M12 8.5V14M12 10L7.5 13.5L5.5 12.5M12 10L16.5 13.5L18.5 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6 18.5C7.8 16.5 10 15.5 12 16.5C14 15.5 16.2 16.5 18 18.5C15.5 19.5 8.5 19.5 6 18.5Z" fill="#B58938" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      );
    case 'chakra_wheel':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#9A6F26]`} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="7.5" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 2" />
          <polygon points="12,6 17,15 7,15" stroke="#7A241D" strokeWidth="1.2" />
          <polygon points="12,18 17,9 7,9" stroke="#7A241D" strokeWidth="1.2" />
          <circle cx="12" cy="12" r="1.6" fill="#B58938" />
        </svg>
      );
    case 'namaste':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#7A241D]`} fill="none" aria-hidden="true">
          <path d="M12 4C10.5 7 9.5 11.5 9.5 16L6 18.5M12 4C13.5 7 14.5 11.5 14.5 16L18 18.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="12" y1="4.5" x2="12" y2="16" stroke="#B58938" strokeWidth="1.3" />
        </svg>
      );
    case 'mandala':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#B58938]`} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.3" />
          <circle cx="12" cy="12" r="3" stroke="#7A241D" strokeWidth="1.4" />
          <path d="M12 2L14 6L12 10L10 6Z M12 14L14 18L12 22L10 18Z M2 12L6 10L10 12L6 14Z M14 12L18 10L22 12L18 14Z" fill="currentColor" fillOpacity="0.65" />
        </svg>
      );
    case 'diya':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#7A241D]`} fill="none" aria-hidden="true">
          <path d="M12 4C10.5 6.8 10.5 9 12 11C13.5 9 13.5 6.8 12 4Z" fill="#F59E0B" />
          <path d="M4.5 13.5H19.5C18.5 17.5 15.5 19.5 12 19.5C8.5 19.5 5.5 17.5 4.5 13.5Z" fill="currentColor" />
        </svg>
      );
    case 'christmas_tree':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#2E6F40]`} fill="none" aria-hidden="true">
          <polygon points="12,3 17,10 14.5,10 18.5,16 5.5,16 9.5,10 7,10" fill="currentColor" />
          <rect x="10.5" y="16" width="3" height="4" fill="#7A241D" />
          <circle cx="12" cy="3" r="1.4" fill="#F59E0B" />
        </svg>
      );
    case 'snowflake':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#3B82F6]`} fill="none" aria-hidden="true">
          <path d="M12 3V21M4.2 7.5L19.8 16.5M19.8 7.5L4.2 16.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2.2" fill="#FAF7F2" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      );
    case 'holi_colors':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" aria-hidden="true">
          <circle cx="9" cy="10" r="4" fill="#EC4899" fillOpacity="0.8" />
          <circle cx="15" cy="10" r="4" fill="#F59E0B" fillOpacity="0.8" />
          <circle cx="12" cy="15" r="4" fill="#8B5CF6" fillOpacity="0.8" />
        </svg>
      );
    case 'lantern':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[#7A241D]`} fill="none" aria-hidden="true">
          <line x1="12" y1="2" x2="12" y2="5" stroke="#B58938" strokeWidth="1.5" />
          <rect x="7" y="5" width="10" height="12" rx="4" fill="#F59E0B" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.6" />
          <line x1="9" y1="19" x2="15" y2="19" stroke="#B58938" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    default:
      return null;
  }
}

export function SacredWingOrnament({side}: {side: 'left' | 'right'}) {
  return (
    <svg
      viewBox="0 0 180 44"
      style={{color: 'var(--theme-cat-icon-accent, #B58938)'}}
      className={`w-14 sm:w-32 md:w-44 h-7 sm:h-9 shrink-0 ${side === 'right' ? '-scale-x-100' : ''}`}
      fill="none"
      aria-hidden="true"
    >
      <line
        x1="4"
        y1="22"
        x2="122"
        y2="22"
        stroke="var(--theme-cat-icon-line, currentColor)"
        strokeWidth="1.1"
        strokeOpacity="0.65"
      />
      <line
        x1="28"
        y1="26"
        x2="112"
        y2="26"
        stroke="var(--theme-cat-icon-line, currentColor)"
        strokeWidth="0.65"
        strokeOpacity="0.4"
      />
      <path d="M12 22L16 18L20 22L16 26Z" fill="var(--theme-cat-icon-line, currentColor)" fillOpacity="0.55" />
      <circle cx="34" cy="22" r="2" fill="var(--theme-cat-icon-color, #7A241D)" fillOpacity="0.7" />
      <path
        d="M52 22C62 12 76 10 88 18C96 24 106 16 114 14"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M52 22C62 32 76 34 88 26C96 20 106 28 114 30"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M144 9C141 14 141 18.5 144 22C147 18.5 147 14 144 9Z"
        fill="var(--theme-cat-icon-color, #7A241D)"
        fillOpacity="0.88"
      />
      <path
        d="M144 22C139 20 134 16 132 12C136 12 140.5 15 144 22Z"
        fill="currentColor"
        fillOpacity="0.85"
      />
      <path
        d="M144 22C149 20 154 16 156 12C152 12 147.5 15 144 22Z"
        fill="currentColor"
        fillOpacity="0.85"
      />
      <path
        d="M130 26C135 23 139.5 23.5 144 26.2C148.5 23.5 153 23 158 26C154.5 31 149.5 34 144 34C138.5 34 133.5 31 130 26Z"
        stroke="var(--theme-cat-icon-color, #7A241D)"
        strokeWidth="1.25"
        fill="var(--theme-cat-icon-bg, #FAF7F2)"
      />
      <circle cx="170" cy="22" r="2.6" fill="var(--theme-cat-icon-color, #7A241D)" />
      <circle cx="170" cy="22" r="5" stroke="currentColor" strokeWidth="1" strokeOpacity="0.6" />
    </svg>
  );
}

function SideShowcaseOrnament({
  side,
  iconKey,
  iconUrl,
}: {
  side: 'left' | 'right';
  iconKey?: MenuIconKey;
  iconUrl?: string;
}) {
  if (iconUrl && iconUrl.trim()) {
    return (
      <img
        src={iconUrl}
        alt=""
        className="w-8 h-8 sm:w-11 sm:h-11 rounded-lg object-contain shrink-0"
        aria-hidden="true"
      />
    );
  }
  if (!iconKey || iconKey === 'default_ornament') {
    return <SacredWingOrnament side={side} />;
  }
  if (iconKey === 'none') {
    return null;
  }
  return (
    <span className="inline-flex items-center gap-2 shrink-0" aria-hidden="true">
      {side === 'left' && (
        <span
          className="hidden sm:inline-block w-12 h-px opacity-60"
          style={{backgroundColor: 'var(--theme-cat-icon-line, #B58938)'}}
        />
      )}
      <span
        style={{
          backgroundColor: 'var(--theme-cat-icon-bg, #FAF7F2)',
          borderColor: 'var(--theme-cat-icon-border, #DFC99B)',
          color: 'var(--theme-cat-icon-color, #7A241D)',
        }}
        className="store-showcase-icon w-8 h-8 sm:w-11 sm:h-11 rounded-full border inline-flex items-center justify-center shadow-2xs"
      >
        <MenuIconGraphic iconKey={iconKey} className="w-5 h-5 sm:w-7 sm:h-7" />
      </span>
      {side === 'right' && (
        <span
          className="hidden sm:inline-block w-12 h-px opacity-60"
          style={{backgroundColor: 'var(--theme-cat-icon-line, #B58938)'}}
        />
      )}
    </span>
  );
}

export function SacredShowcaseHeader({
  eyebrow = 'Category Showcase',
  title,
  subtitle,
  action,
  extra,
  showSideIcons = true,
  leftIconKey = 'default_ornament',
  rightIconKey = 'default_ornament',
  leftIconUrl,
  rightIconUrl,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  extra?: ReactNode;
  showSideIcons?: boolean;
  leftIconKey?: MenuIconKey;
  rightIconKey?: MenuIconKey;
  leftIconUrl?: string;
  rightIconUrl?: string;
}) {
  return (
    <div className="mb-8 space-y-3 text-center max-w-full overflow-hidden">
      <div className="flex items-center justify-center gap-2 sm:gap-5 px-1">
        {showSideIcons && (
          <SideShowcaseOrnament side="left" iconKey={leftIconKey} iconUrl={leftIconUrl} />
        )}
        <div className="min-w-0 max-w-xl px-1">
          <p
            style={{color: 'var(--theme-cat-eyebrow-color, #9A6F26)'}}
            className="text-[11px] font-semibold tracking-[0.18em] uppercase mb-1"
          >
            {eyebrow}
          </p>
          <h2
            style={{
              color: 'var(--theme-cat-title-color, var(--theme-h2-color, #1F1A16))',
              fontSize: 'var(--typo-category-title-size, 28px)',
            }}
            className="font-display text-2xl sm:text-4xl lg:text-[42px] font-semibold leading-tight [text-wrap:balance] break-words"
          >
            {title}
          </h2>
        </div>
        {showSideIcons && (
          <SideShowcaseOrnament side="right" iconKey={rightIconKey} iconUrl={rightIconUrl} />
        )}
      </div>

      {subtitle && (
        <p
          style={{
            color: 'var(--theme-cat-subtitle-color, var(--theme-muted-color, #6B5E52))',
            fontSize: 'var(--typo-category-subtitle-size, 14px)',
          }}
          className="text-sm max-w-2xl mx-auto leading-relaxed px-2"
        >
          {subtitle}
        </p>
      )}

      {(extra || action) && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          {extra}
          {action}
        </div>
      )}
    </div>
  );
}
