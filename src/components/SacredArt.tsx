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
import type {ReactNode} from 'react';
import type {MenuIconKey} from '../lib/storeTypes.ts';

export function BrandLogoMark({
  logoUrl,
  alt = 'Advitya Sanatani Store',
  size = 'md',
}: {
  logoUrl?: string;
  alt?: string;
  size?: 'sm' | 'md';
}) {
  const dim = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';
  if (logoUrl && logoUrl.trim()) {
    return (
      <img
        src={logoUrl}
        alt={alt}
        className={`${dim} rounded-md object-contain border border-[#E4D9C8] bg-[#FAF7F2] shrink-0`}
      />
    );
  }
  return (
    <span
      className={`${dim} rounded-md bg-[#F3ECE1] border border-[#DFD1B8] inline-flex items-center justify-center shrink-0 text-[#7A241D]`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 36 36" className="w-6 h-6" fill="none">
        <circle cx="18" cy="18" r="15.5" stroke="#B58938" strokeWidth="1.2" strokeDasharray="2 2" />
        <path
          d="M18 7C16 11.5 15.5 14.5 18 19C20.5 14.5 20 11.5 18 7Z"
          fill="#7A241D"
        />
        <path
          d="M18 19C13.5 17 10.5 13 9.5 10C12 10 15.2 12.2 18 19Z"
          fill="#B58938"
          opacity="0.9"
        />
        <path
          d="M18 19C22.5 17 25.5 13 26.5 10C24 10 20.8 12.2 18 19Z"
          fill="#B58938"
          opacity="0.9"
        />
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
    default:
      return null;
  }
}

export function SacredWingOrnament({side}: {side: 'left' | 'right'}) {
  return (
    <svg
      viewBox="0 0 180 44"
      className={`w-28 sm:w-44 h-9 text-[#B58938] shrink-0 ${side === 'right' ? '-scale-x-100' : ''}`}
      fill="none"
      aria-hidden="true"
    >
      {/* Extending golden temple arch hairline */}
      <line x1="4" y1="22" x2="122" y2="22" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.65" />
      <line x1="28" y1="26" x2="112" y2="26" stroke="currentColor" strokeWidth="0.65" strokeOpacity="0.4" />
      {/* Small diamond dots */}
      <path d="M12 22L16 18L20 22L16 26Z" fill="currentColor" fillOpacity="0.55" />
      <circle cx="34" cy="22" r="2" fill="#7A241D" fillOpacity="0.7" />
      {/* Temple scroll curves */}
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
      {/* Sacred Lotus & Kalash motif closest to center heading */}
      <path
        d="M144 9C141 14 141 18.5 144 22C147 18.5 147 14 144 9Z"
        fill="#7A241D"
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
        stroke="#7A241D"
        strokeWidth="1.25"
        fill="#FAF7F2"
      />
      <circle cx="170" cy="22" r="2.6" fill="#7A241D" />
      <circle cx="170" cy="22" r="5" stroke="currentColor" strokeWidth="1" strokeOpacity="0.6" />
    </svg>
  );
}

export function SacredShowcaseHeader({
  eyebrow = 'Category Showcase',
  title,
  subtitle,
  action,
  extra,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <div className="mb-8 space-y-3 text-center">
      <div className="flex items-center justify-center gap-3 sm:gap-5">
        <SacredWingOrnament side="left" />
        <div className="min-w-0 max-w-xl px-1">
          <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#9A6F26] mb-1">
            {eyebrow}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#1F1A16] leading-tight [text-wrap:balance]">
            {title}
          </h2>
        </div>
        <SacredWingOrnament side="right" />
      </div>

      {subtitle && (
        <p className="text-sm text-[#6B5E52] max-w-2xl mx-auto leading-relaxed">{subtitle}</p>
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
