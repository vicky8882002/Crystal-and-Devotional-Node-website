import {
  ChevronRight,
  Phone,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
  User,
} from 'lucide-react';
import {
  CURRENCY_META,
  type CurrencyCode,
  type MenuIconKey,
} from '../lib/storeTypes.ts';
import {getRuntimeCustomShortcodes} from '../lib/shortcodesCatalog.ts';
import type {ActiveRoute} from './Navbar.tsx';
import {MenuIconGraphic} from './SacredArt.tsx';

export interface MenuShortcodeContext {
  cartCount: number;
  currency: CurrencyCode;
  enabledCurrencies: CurrencyCode[];
  supportPhone?: string;
  accentColor?: string;
  textColor?: string;
  onChangeCurrency?: (c: CurrencyCode) => void;
  onOpenCart: () => void;
  onOpenSearch?: () => void;
  onNavigate: (route: ActiveRoute) => void;
}

export const MENU_SHORTCODE_TEMPLATES: Array<{label: string; code: string; desc: string}> = [
  {
    label: 'Live Cart Button',
    code: '[cart_count label="Bag"]',
    desc: 'Interactive cart counter pill opening drawer',
  },
  {
    label: 'Book / Consult Button',
    code: '[button label="Book Consultation" href="/contact" bg="#0369A1" text="#FFFFFF"]',
    desc: 'Custom clickable CTA button in menu',
  },
  {
    label: 'Promo Tag / Offer',
    code: '[promo text="NEW DROP 20% OFF"]',
    desc: 'Highlight tag inside navigation bar',
  },
  {
    label: 'Track Parcel Shortcut',
    code: '[track_order label="Track Order"]',
    desc: 'Direct Order Tracking button with truck icon',
  },
  {
    label: 'Quick Search Trigger',
    code: '[search label="Search Catalog"]',
    desc: 'Opens live storefront product search',
  },
  {
    label: 'Support Phone Call',
    code: '[phone number="+91 98765 43210"]',
    desc: 'One-tap telephone helpline button',
  },
  {
    label: 'Currency Switcher Pill',
    code: '[currency]',
    desc: 'Tap to cycle enabled store currencies',
  },
  {
    label: 'Account / Portal',
    code: '[account label="Member Login"]',
    desc: 'Opens customer or vendor portal',
  },
];

function parseShortcodeAttrs(raw: string): {tag: string; attrs: Record<string, string>} {
  const trimmed = raw.trim();
  const match = trimmed.match(/^\[([a-zA-Z0-9_-]+)([^\]]*)\]$/);
  if (!match) {
    return {tag: 'text', attrs: {text: trimmed}};
  }
  const tag = match[1].toLowerCase();
  const attrStr = match[2] || '';
  const attrs: Record<string, string> = {};
  const re = /([a-zA-Z0-9_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+))/g;
  let m: RegExpExecArray | null = re.exec(attrStr);
  while (m) {
    attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
    m = re.exec(attrStr);
  }
  return {tag, attrs};
}

function safeShortcodeAction(
  href: string | undefined,
  onNavigate: (route: ActiveRoute) => void,
) {
  const target = (href || '').trim();
  if (!target) return;
  if (target === '/' || target === '/home') onNavigate({page: 'home'});
  else if (target === '/contact') onNavigate({page: 'contact'});
  else if (target === '/about') onNavigate({page: 'about'});
  else if (target === '/track') onNavigate({page: 'track'});
  else if (target === '/policies') onNavigate({page: 'policies'});
  else if (target === '/account') onNavigate({page: 'account'});
  else if (target === '/cart') onNavigate({page: 'cart'});
  else if (target.startsWith('/category/')) {
    onNavigate({page: 'category', slug: target.replace('/category/', '') || 'all'});
  } else if (target.startsWith('/page/')) {
    onNavigate({page: 'page', slug: target.replace('/page/', '')});
  } else if (/^https?:\/\//i.test(target)) {
    window.open(target, '_blank', 'noopener,noreferrer');
  } else {
    onNavigate({page: 'category', slug: 'all'});
  }
}

export function MenuShortcodeRenderer({
  shortcode,
  fallbackLabel,
  ctx,
  compact = false,
}: {
  shortcode?: string;
  fallbackLabel?: string;
  ctx: MenuShortcodeContext;
  compact?: boolean;
}) {
  const rawInput = (shortcode || fallbackLabel || '').trim();
  const matchedCustom = rawInput
    ? getRuntimeCustomShortcodes().find(
        (c) => c.enabled !== false && c.code.toLowerCase() === rawInput.toLowerCase(),
      )
    : undefined;
  const resolvedInput = matchedCustom ? String(matchedCustom.value || '').trim() : rawInput;
  const {tag, attrs} = parseShortcodeAttrs(resolvedInput);
  const accent = attrs.bg || ctx.accentColor || '#7A241D';
  const textCol = attrs.text || '#FFFFFF';

  if (tag === 'cart_count' || tag === 'bag' || tag === 'cart') {
    return (
      <button
        type="button"
        onClick={ctx.onOpenCart}
        style={{backgroundColor: accent, color: textCol}}
        className={`inline-flex items-center gap-1.5 rounded-full font-semibold shadow-xs hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer ${
          compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1 text-xs'
        }`}
      >
        <ShoppingBag className="w-3.5 h-3.5" />
        <span>{attrs.label || 'Bag'}</span>
        <span className="px-1.5 py-0.2 rounded-full bg-black/25 text-[10px] font-bold tabular-nums">
          {ctx.cartCount}
        </span>
      </button>
    );
  }

  if (tag === 'currency') {
    const list = ctx.enabledCurrencies.length > 0 ? ctx.enabledCurrencies : (['INR'] as CurrencyCode[]);
    const nextIdx = (list.indexOf(ctx.currency) + 1) % list.length;
    return (
      <button
        type="button"
        onClick={() => ctx.onChangeCurrency?.(list[nextIdx])}
        title="Click to switch currency"
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-current/25 bg-black/5 hover:bg-black/10 text-xs font-semibold tabular-nums cursor-pointer whitespace-nowrap"
      >
        <span>{ctx.currency}</span>
        <span>{CURRENCY_META[ctx.currency]?.symbol || ''}</span>
      </button>
    );
  }

  if (tag === 'track_order' || tag === 'track') {
    return (
      <button
        type="button"
        onClick={() => ctx.onNavigate({page: 'track'})}
        style={{borderColor: accent, color: ctx.textColor || accent}}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold hover:opacity-80 cursor-pointer whitespace-nowrap"
      >
        <Truck className="w-3.5 h-3.5" />
        <span>{attrs.label || 'Track Order'}</span>
      </button>
    );
  }

  if (tag === 'search') {
    return (
      <button
        type="button"
        onClick={() => ctx.onOpenSearch?.()}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-current/25 text-xs font-semibold hover:opacity-80 cursor-pointer whitespace-nowrap"
      >
        <Search className="w-3.5 h-3.5" />
        <span>{attrs.label || 'Search'}</span>
      </button>
    );
  }

  if (tag === 'account') {
    return (
      <button
        type="button"
        onClick={() => ctx.onNavigate({page: 'account'})}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-current/25 text-xs font-semibold hover:opacity-80 cursor-pointer whitespace-nowrap"
      >
        <User className="w-3.5 h-3.5" />
        <span>{attrs.label || 'Account'}</span>
      </button>
    );
  }

  if (tag === 'phone' || tag === 'support_phone') {
    const num = (attrs.number || attrs.phone || ctx.supportPhone || '+91 98765 43210').trim();
    return (
      <a
        href={`tel:${num.replace(/[^+\d]/g, '')}`}
        style={{color: ctx.textColor || accent}}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-current/20 text-xs font-semibold hover:underline whitespace-nowrap"
      >
        <Phone className="w-3.5 h-3.5" />
        <span>{attrs.label || num}</span>
      </a>
    );
  }

  if (tag === 'promo' || tag === 'badge' || tag === 'offer') {
    return (
      <span
        style={{backgroundColor: accent, color: textCol}}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase whitespace-nowrap"
      >
        <Sparkles className="w-3 h-3" />
        <span>{attrs.text || attrs.label || fallbackLabel || 'SPECIAL OFFER'}</span>
      </span>
    );
  }

  if (tag === 'button') {
    const label = attrs.label || fallbackLabel || 'Shop Now';
    return (
      <button
        type="button"
        onClick={() => safeShortcodeAction(attrs.href || '/category/all', ctx.onNavigate)}
        style={{backgroundColor: accent, color: textCol}}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold shadow-xs hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
      >
        <span>{label}</span>
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    );
  }

  if (tag === 'icon') {
    const iconKey = (attrs.key || 'sparkles') as MenuIconKey;
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap">
        <MenuIconGraphic iconKey={iconKey} className="w-4 h-4" />
        {attrs.label && <span>{attrs.label}</span>}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-black/5 text-xs font-semibold whitespace-nowrap">
      {attrs.text || shortcode || fallbackLabel}
    </span>
  );
}
