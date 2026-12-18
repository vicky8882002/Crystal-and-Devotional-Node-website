import type {CmsContentBlock, CmsPostPage, Product} from './storeTypes.ts';

export type PromoAudienceMode =
  | 'all'
  | 'category'
  | 'customer_age'
  | 'inactive_since'
  | 'five_star_review'
  | 'repeat_buyers'
  | 'high_value'
  | 'newsletter_subscribers';

export type PromoChannel = 'email' | 'sms' | 'both';

export interface PromoAudienceFilter {
  mode: PromoAudienceMode;
  categories?: string[];
  minAccountAgeDays?: number;
  inactiveDurationUnit?: 'months' | 'years';
  inactiveDurationValue?: number;
  minRating?: number;
  minOrders?: number;
  minTotalSpend?: number;
  combineFilters?: boolean;
}

export type PromoCanvasBlockType =
  | 'hero_banner'
  | 'headline'
  | 'paragraph'
  | 'image'
  | 'coupon_box'
  | 'cta_button'
  | 'product_grid'
  | 'divider'
  | 'spacer'
  | 'footer_note';

export interface PromoCanvasBlock {
  id: string;
  type: PromoCanvasBlockType;
  label?: string;
  eyebrow?: string;
  heading?: string;
  text?: string;
  imageUrl?: string;
  caption?: string;
  buttonLabel?: string;
  buttonUrl?: string;
  couponCode?: string;
  discountBadge?: string;
  validityNote?: string;
  productIds?: string[];
  align?: 'left' | 'center' | 'right';
  bgColor?: string;
  textColor?: string;
  accentColor?: string;
  overlayOpacity?: number;
  paddingY?: number;
  heightPx?: number;
  fontSize?: 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl';
  rounded?: boolean;
}

export interface PromoOfferTemplate {
  id: string;
  name: string;
  description?: string;
  categoryTag?: string;
  emailSubject: string;
  smsBody: string;
  canvasBgColor: string;
  cardBgColor: string;
  accentColor: string;
  textColor: string;
  maxWidthPx: number;
  fontFamily: 'serif' | 'sans';
  blocks: PromoCanvasBlock[];
  publishedPageSlug?: string;
  publishedPageId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PromoCampaignLog {
  id: string;
  title: string;
  templateId?: string;
  templateName?: string;
  channel: PromoChannel;
  audienceSummary: string;
  matchedCount: number;
  emailSentCount: number;
  smsSentCount: number;
  status: 'completed' | 'partial' | 'preview';
  createdAt: string;
}

export interface MatchedPromoRecipient {
  key: string;
  name: string;
  email: string;
  phone: string;
  ordersCount: number;
  totalSpent: number;
  firstSeenAt: string;
  lastOrderAt: string;
  categories: string[];
  topRating: number;
  sources: string[];
}

export function isSafePromoUrl(raw?: string): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafePromoColor(raw?: string, fallback = '#1F1A16'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
  return fallback;
}

export function escapePromoHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeSlugSimple(input: string): string {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

export function makeDefaultPromoTemplates(): PromoOfferTemplate[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'tpl-festival-offer',
      name: 'Festive Sanctuary Offer',
      description: 'Bold banner + coupon box + product showcase for seasonal sales.',
      categoryTag: 'Festival',
      emailSubject: 'Special Festive Blessing: Flat 20% OFF at {{storeName}}',
      smsBody: 'Namaste {{name}}! Festive Offer at {{storeName}}: Use code {{couponCode}} for 20% OFF. Shop: {{offerUrl}}',
      canvasBgColor: '#F5EFE6',
      cardBgColor: '#FFFFFF',
      accentColor: '#7A241D',
      textColor: '#1F1A16',
      maxWidthPx: 640,
      fontFamily: 'serif',
      blocks: [
        {
          id: 'b-hero-1',
          type: 'hero_banner',
          label: 'Festive Hero Banner',
          eyebrow: 'LIMITED TIME FESTIVAL OFFER',
          heading: 'Sacred Savings for Your Home Temple',
          text: 'Enjoy authentic Rudraksha, brass murtis, and puja essentials blessed with timeless craftsmanship.',
          imageUrl: '/src/assets/images/banner_temple_brass_1796473734125.jpg',
          bgColor: '#2B1D14',
          textColor: '#FFFFFF',
          accentColor: '#D9B15F',
          overlayOpacity: 55,
          align: 'center',
          paddingY: 48,
        },
        {
          id: 'b-coupon-1',
          type: 'coupon_box',
          label: 'Offer Coupon Box',
          discountBadge: 'FLAT 20% OFF',
          heading: 'Festival Special Privilege',
          couponCode: 'FESTIVE20',
          validityNote: 'Valid on orders above ₹999 · Ends Sunday',
          bgColor: '#FFF8EB',
          accentColor: '#7A241D',
          textColor: '#1F1A16',
          align: 'center',
        },
        {
          id: 'b-text-1',
          type: 'paragraph',
          label: 'Offer Message',
          text: 'Namaste {{name}}, thank you for walking this sacred path with us. Use your exclusive coupon code at checkout and receive complimentary careful packaging.',
          align: 'center',
          textColor: '#4A3F35',
          fontSize: 'base',
        },
        {
          id: 'b-cta-1',
          type: 'cta_button',
          label: 'Shop Offer Button',
          buttonLabel: 'Explore Festive Offer',
          buttonUrl: '/',
          bgColor: '#7A241D',
          textColor: '#FFFFFF',
          align: 'center',
          rounded: true,
        },
        {
          id: 'b-footer-1',
          type: 'footer_note',
          label: 'Footer Disclaimer',
          text: 'You received this offer because you are a valued customer of {{storeName}}. Offer subject to stock availability.',
          textColor: '#6B5E52',
          align: 'center',
        },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tpl-winback-coupon',
      name: 'We Miss You Comeback Offer',
      description: 'Re-engage customers who have not purchased in 1–12+ months or years.',
      categoryTag: 'Win-Back',
      emailSubject: 'We Miss You, {{name}}! Here is ₹300 OFF Your Next Order',
      smsBody: 'Namaste {{name}}, we miss you at {{storeName}}! Come back & save with code {{couponCode}}. Shop: {{offerUrl}}',
      canvasBgColor: '#F3ECE1',
      cardBgColor: '#FFFFFF',
      accentColor: '#9A6F26',
      textColor: '#1F1A16',
      maxWidthPx: 620,
      fontFamily: 'sans',
      blocks: [
        {
          id: 'wb-head',
          type: 'headline',
          label: 'Welcome Back Headline',
          heading: 'It Has Been a While — Come Back to Sacred Crafts',
          align: 'center',
          textColor: '#1F1A16',
          fontSize: '2xl',
        },
        {
          id: 'wb-para',
          type: 'paragraph',
          label: 'Personal Note',
          text: 'Namaste {{name}}, we have added fresh lab-certified Rudraksha, pure brass idols, and curated spiritual gifts since your last visit.',
          align: 'center',
          textColor: '#4A3F35',
          fontSize: 'base',
        },
        {
          id: 'wb-coupon',
          type: 'coupon_box',
          label: 'Comeback Coupon',
          discountBadge: 'WELCOME BACK · 15% OFF',
          heading: 'Exclusive Return Gift',
          couponCode: 'MISSYOU15',
          validityNote: 'Valid for 14 days on all categories',
          bgColor: '#FAF7F2',
          accentColor: '#9A6F26',
          textColor: '#1F1A16',
          align: 'center',
        },
        {
          id: 'wb-cta',
          type: 'cta_button',
          label: 'Return & Shop Button',
          buttonLabel: 'Claim My 15% Discount',
          buttonUrl: '/',
          bgColor: '#1F1A16',
          textColor: '#FFFFFF',
          align: 'center',
          rounded: true,
        },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tpl-five-star-vip',
      name: '5-Star Reviewer VIP Thank You',
      description: 'Reward loyal customers who left a 5-star product review.',
      categoryTag: 'VIP Loyalty',
      emailSubject: 'Thank You for Your 5-Star Review — Exclusive VIP Reward Inside',
      smsBody: 'Thank you for your 5-star review at {{storeName}}, {{name}}! Enjoy a VIP thank-you code: {{couponCode}}.',
      canvasBgColor: '#FBF7F0',
      cardBgColor: '#FFFFFF',
      accentColor: '#1D5E2A',
      textColor: '#1F1A16',
      maxWidthPx: 620,
      fontFamily: 'serif',
      blocks: [
        {
          id: 'vip-hero',
          type: 'hero_banner',
          label: 'VIP Banner',
          eyebrow: '5-STAR DEVOTEE APPRECIATION',
          heading: 'Thank You for Sharing Your Blessing',
          text: 'Your 5-star review helps fellow seekers choose authentic sacred pieces with confidence.',
          imageUrl: '/src/assets/images/banner_rudraksha_japa_1796473734777.jpg',
          bgColor: '#1F3A26',
          textColor: '#FFFFFF',
          accentColor: '#E2C579',
          overlayOpacity: 58,
          align: 'center',
          paddingY: 44,
        },
        {
          id: 'vip-coupon',
          type: 'coupon_box',
          label: 'VIP Coupon',
          discountBadge: 'VIP THANK YOU · 10% OFF',
          heading: 'Stackable on Your Next Sacred Order',
          couponCode: 'VIP5STAR',
          validityNote: 'No minimum order value',
          bgColor: '#EDF7EE',
          accentColor: '#1D5E2A',
          textColor: '#1F1A16',
          align: 'center',
        },
        {
          id: 'vip-cta',
          type: 'cta_button',
          label: 'Redeem VIP Gift',
          buttonLabel: 'Browse New Arrivals',
          buttonUrl: '/',
          bgColor: '#1D5E2A',
          textColor: '#FFFFFF',
          align: 'center',
          rounded: true,
        },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tpl-category-flash',
      name: 'Category Spotlight Flash Sale',
      description: 'Promote a single category with curated product cards.',
      categoryTag: 'Category Promo',
      emailSubject: 'New Arrivals & Flash Offers in Your Favorite Category — {{storeName}}',
      smsBody: 'New arrivals & special prices at {{storeName}}! Use {{couponCode}} before midnight. Shop: {{offerUrl}}',
      canvasBgColor: '#F5EFE6',
      cardBgColor: '#FFFFFF',
      accentColor: '#7A241D',
      textColor: '#1F1A16',
      maxWidthPx: 640,
      fontFamily: 'sans',
      blocks: [
        {
          id: 'cf-head',
          type: 'headline',
          label: 'Flash Sale Title',
          heading: 'Handpicked Treasures Just for You',
          align: 'center',
          textColor: '#7A241D',
          fontSize: '2xl',
        },
        {
          id: 'cf-para',
          type: 'paragraph',
          label: 'Intro Copy',
          text: 'Because you loved our collection, enjoy early access to these specially curated sacred pieces.',
          align: 'center',
          textColor: '#4A3F35',
          fontSize: 'base',
        },
        {
          id: 'cf-grid',
          type: 'product_grid',
          label: 'Featured Products',
          heading: 'Featured Picks',
          productIds: [],
          accentColor: '#7A241D',
          textColor: '#1F1A16',
        },
        {
          id: 'cf-cta',
          type: 'cta_button',
          label: 'View Collection',
          buttonLabel: 'Shop the Collection',
          buttonUrl: '/',
          bgColor: '#7A241D',
          textColor: '#FFFFFF',
          align: 'center',
          rounded: true,
        },
      ],
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function sanitizePromoBlock(raw: unknown): PromoCanvasBlock | null {
  if (!raw || typeof raw !== 'object') return null;
  const b = raw as Partial<PromoCanvasBlock>;
  const allowedTypes: PromoCanvasBlockType[] = [
    'hero_banner',
    'headline',
    'paragraph',
    'image',
    'coupon_box',
    'cta_button',
    'product_grid',
    'divider',
    'spacer',
    'footer_note',
  ];
  const type: PromoCanvasBlockType = allowedTypes.includes(b.type as PromoCanvasBlockType)
    ? (b.type as PromoCanvasBlockType)
    : 'paragraph';

  return {
    id:
      typeof b.id === 'string' && b.id.trim()
        ? b.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48)
        : `blk-${Math.random().toString(36).slice(2, 10)}`,
    type,
    label: typeof b.label === 'string' ? b.label.trim().slice(0, 60) : undefined,
    eyebrow: typeof b.eyebrow === 'string' ? b.eyebrow.slice(0, 100) : undefined,
    heading: typeof b.heading === 'string' ? b.heading.slice(0, 220) : undefined,
    text: typeof b.text === 'string' ? b.text.slice(0, 2000) : undefined,
    imageUrl:
      typeof b.imageUrl === 'string' && isSafePromoUrl(b.imageUrl)
        ? b.imageUrl.trim().slice(0, 500)
        : undefined,
    caption: typeof b.caption === 'string' ? b.caption.slice(0, 200) : undefined,
    buttonLabel: typeof b.buttonLabel === 'string' ? b.buttonLabel.slice(0, 80) : undefined,
    buttonUrl:
      typeof b.buttonUrl === 'string' && isSafePromoUrl(b.buttonUrl)
        ? b.buttonUrl.trim().slice(0, 400)
        : '/',
    couponCode: typeof b.couponCode === 'string' ? b.couponCode.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) : undefined,
    discountBadge: typeof b.discountBadge === 'string' ? b.discountBadge.slice(0, 60) : undefined,
    validityNote: typeof b.validityNote === 'string' ? b.validityNote.slice(0, 140) : undefined,
    productIds: Array.isArray(b.productIds)
      ? b.productIds.map((id) => String(id).trim()).filter(Boolean).slice(0, 6)
      : undefined,
    align: b.align === 'left' || b.align === 'right' ? b.align : 'center',
    bgColor: b.bgColor ? isSafePromoColor(b.bgColor, '#FFFFFF') : undefined,
    textColor: b.textColor ? isSafePromoColor(b.textColor, '#1F1A16') : undefined,
    accentColor: b.accentColor ? isSafePromoColor(b.accentColor, '#7A241D') : undefined,
    overlayOpacity:
      typeof b.overlayOpacity === 'number'
        ? Math.max(0, Math.min(90, Math.round(b.overlayOpacity)))
        : 50,
    paddingY:
      typeof b.paddingY === 'number' ? Math.max(12, Math.min(100, Math.round(b.paddingY))) : 36,
    heightPx:
      typeof b.heightPx === 'number' ? Math.max(8, Math.min(80, Math.round(b.heightPx))) : 24,
    fontSize:
      b.fontSize === 'sm' ||
      b.fontSize === 'base' ||
      b.fontSize === 'lg' ||
      b.fontSize === 'xl' ||
      b.fontSize === '2xl' ||
      b.fontSize === '3xl'
        ? b.fontSize
        : 'base',
    rounded: typeof b.rounded === 'boolean' ? b.rounded : true,
  };
}

export function sanitizePromoTemplate(raw: unknown): PromoOfferTemplate | null {
  if (!raw || typeof raw !== 'object') return null;
  const t = raw as Partial<PromoOfferTemplate>;
  const name = String(t.name || '').trim().slice(0, 100);
  if (!name) return null;
  const now = new Date().toISOString();
  const blocks = Array.isArray(t.blocks)
    ? t.blocks.map(sanitizePromoBlock).filter((b): b is PromoCanvasBlock => Boolean(b)).slice(0, 40)
    : [];

  return {
    id:
      typeof t.id === 'string' && t.id.trim()
        ? t.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
        : `tpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    description: typeof t.description === 'string' ? t.description.trim().slice(0, 240) : '',
    categoryTag: typeof t.categoryTag === 'string' ? t.categoryTag.trim().slice(0, 40) : 'Offer',
    emailSubject:
      typeof t.emailSubject === 'string' && t.emailSubject.trim()
        ? t.emailSubject.trim().slice(0, 180)
        : `Special Offer from {{storeName}}`,
    smsBody:
      typeof t.smsBody === 'string' && t.smsBody.trim()
        ? t.smsBody.trim().slice(0, 480)
        : `Namaste {{name}}! Check out our special offer at {{storeName}}: {{offerUrl}}`,
    canvasBgColor: isSafePromoColor(t.canvasBgColor, '#F5EFE6'),
    cardBgColor: isSafePromoColor(t.cardBgColor, '#FFFFFF'),
    accentColor: isSafePromoColor(t.accentColor, '#7A241D'),
    textColor: isSafePromoColor(t.textColor, '#1F1A16'),
    maxWidthPx:
      typeof t.maxWidthPx === 'number'
        ? Math.max(480, Math.min(820, Math.round(t.maxWidthPx)))
        : 640,
    fontFamily: t.fontFamily === 'serif' ? 'serif' : 'sans',
    blocks,
    publishedPageSlug:
      typeof t.publishedPageSlug === 'string' ? sanitizeSlugSimple(t.publishedPageSlug) : undefined,
    publishedPageId: typeof t.publishedPageId === 'string' ? t.publishedPageId.slice(0, 64) : undefined,
    createdAt: typeof t.createdAt === 'string' && t.createdAt ? t.createdAt : now,
    updatedAt: now,
  };
}

export function extractTemplatePrimaryCoupon(template: PromoOfferTemplate): string {
  const found = template.blocks.find((b) => b.type === 'coupon_box' && b.couponCode?.trim());
  return found?.couponCode?.trim() || '';
}

export function replacePromoTokens(
  input: string,
  vars: Record<string, string | number | undefined>,
): string {
  return String(input || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, k: string) => {
    const v = vars[k];
    return v === undefined || v === null ? '' : String(v);
  });
}

function resolveAbsoluteMediaUrl(url: string, baseUrl: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/') && baseUrl) return `${baseUrl.replace(/\/+$/, '')}${url}`;
  return url;
}

export function buildPromoEmailHtml(params: {
  template: PromoOfferTemplate;
  products: Product[];
  storeName: string;
  baseUrl: string;
  recipientName: string;
  offerUrl: string;
}): {html: string; text: string} {
  const {template, products, storeName, baseUrl, recipientName, offerUrl} = params;
  const couponCode = extractTemplatePrimaryCoupon(template);
  const vars = {
    name: recipientName || 'Valued Devotee',
    storeName,
    couponCode,
    offerUrl,
  };

  const fontStack =
    template.fontFamily === 'serif'
      ? "Georgia, 'Times New Roman', serif"
      : "'Segoe UI', Arial, Helvetica, sans-serif";

  const textParts: string[] = [];
  const blockHtmls: string[] = [];

  for (const blk of template.blocks) {
    const align = blk.align || 'center';
    const textColor = isSafePromoColor(blk.textColor, template.textColor);
    const accentColor = isSafePromoColor(blk.accentColor, template.accentColor);
    const bgColor = isSafePromoColor(blk.bgColor, template.cardBgColor);

    if (blk.type === 'hero_banner') {
      const heading = replacePromoTokens(blk.heading || '', vars);
      const eyebrow = replacePromoTokens(blk.eyebrow || '', vars);
      const body = replacePromoTokens(blk.text || '', vars);
      textParts.push([eyebrow, heading, body].filter(Boolean).join('\n'));
      const absImg = blk.imageUrl ? resolveAbsoluteMediaUrl(blk.imageUrl, baseUrl) : '';
      const bgStyle = absImg
        ? `background-color:${bgColor};background-image:linear-gradient(rgba(20,14,10,${(blk.overlayOpacity ?? 50) / 100}),rgba(20,14,10,${(blk.overlayOpacity ?? 50) / 100})),url('${escapePromoHtml(absImg)}');background-size:cover;background-position:center;`
        : `background-color:${bgColor};`;
      blockHtmls.push(`
        <div style="${bgStyle}padding:${blk.paddingY ?? 44}px 28px;text-align:${align};color:${textColor};">
          ${eyebrow ? `<div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${accentColor};font-weight:700;margin-bottom:10px;">${escapePromoHtml(eyebrow)}</div>` : ''}
          ${heading ? `<h1 style="margin:0 0 12px;font-size:28px;line-height:1.25;font-family:${fontStack};color:${textColor};">${escapePromoHtml(heading)}</h1>` : ''}
          ${body ? `<p style="margin:0 auto;max-width:480px;font-size:15px;line-height:1.55;color:${textColor};">${escapePromoHtml(body)}</p>` : ''}
        </div>
      `);
    } else if (blk.type === 'headline') {
      const heading = replacePromoTokens(blk.heading || '', vars);
      textParts.push(heading);
      const sz = blk.fontSize === '3xl' ? 30 : blk.fontSize === '2xl' ? 24 : blk.fontSize === 'xl' ? 20 : 18;
      blockHtmls.push(
        `<div style="padding:20px 28px 6px;text-align:${align};"><h2 style="margin:0;font-size:${sz}px;font-family:${fontStack};color:${textColor};">${escapePromoHtml(heading)}</h2></div>`,
      );
    } else if (blk.type === 'paragraph') {
      const body = replacePromoTokens(blk.text || '', vars);
      textParts.push(body);
      const sz = blk.fontSize === 'lg' ? 17 : blk.fontSize === 'sm' ? 13 : 15;
      blockHtmls.push(
        `<div style="padding:10px 28px;text-align:${align};font-size:${sz}px;line-height:1.6;color:${textColor};">${escapePromoHtml(body).replace(/\n/g, '<br/>')}</div>`,
      );
    } else if (blk.type === 'image' && blk.imageUrl) {
      const absImg = resolveAbsoluteMediaUrl(blk.imageUrl, baseUrl);
      const cap = replacePromoTokens(blk.caption || '', vars);
      blockHtmls.push(
        `<div style="padding:14px 28px;text-align:${align};"><img src="${escapePromoHtml(absImg)}" alt="${escapePromoHtml(cap || storeName)}" style="max-width:100%;height:auto;border-radius:${blk.rounded ? '10px' : '0px'};display:inline-block;" />${cap ? `<div style="font-size:12px;color:#6B5E52;margin-top:6px;">${escapePromoHtml(cap)}</div>` : ''}</div>`,
      );
    } else if (blk.type === 'coupon_box') {
      const badge = replacePromoTokens(blk.discountBadge || '', vars);
      const heading = replacePromoTokens(blk.heading || '', vars);
      const code = blk.couponCode || '';
      const note = replacePromoTokens(blk.validityNote || '', vars);
      textParts.push([badge, heading, code ? `Coupon Code: ${code}` : '', note].filter(Boolean).join(' — '));
      blockHtmls.push(`
        <div style="padding:18px 28px;">
          <div style="background:${bgColor};border:2px dashed ${accentColor};border-radius:10px;padding:20px;text-align:${align};">
            ${badge ? `<div style="display:inline-block;background:${accentColor};color:#FFFFFF;font-size:11px;font-weight:700;letter-spacing:1px;padding:4px 12px;border-radius:999px;margin-bottom:8px;">${escapePromoHtml(badge)}</div>` : ''}
            ${heading ? `<div style="font-size:18px;font-weight:700;color:${textColor};font-family:${fontStack};margin-bottom:8px;">${escapePromoHtml(heading)}</div>` : ''}
            ${code ? `<div style="display:inline-block;background:#FFFFFF;border:1px solid ${accentColor};padding:8px 20px;font-family:monospace;font-size:18px;font-weight:700;letter-spacing:2px;color:${accentColor};border-radius:6px;margin:4px 0;">${escapePromoHtml(code)}</div>` : ''}
            ${note ? `<div style="font-size:12px;color:#6B5E52;margin-top:8px;">${escapePromoHtml(note)}</div>` : ''}
          </div>
        </div>
      `);
    } else if (blk.type === 'cta_button') {
      const label = replacePromoTokens(blk.buttonLabel || 'Shop Now', vars);
      const rawUrl = blk.buttonUrl || offerUrl || '/';
      const finalUrl = isSafePromoUrl(rawUrl)
        ? resolveAbsoluteMediaUrl(rawUrl, baseUrl)
        : resolveAbsoluteMediaUrl('/', baseUrl);
      textParts.push(`${label}: ${finalUrl}`);
      blockHtmls.push(
        `<div style="padding:18px 28px;text-align:${align};"><a href="${escapePromoHtml(finalUrl)}" style="display:inline-block;background:${bgColor};color:${textColor};text-decoration:none;font-size:14px;font-weight:700;padding:12px 28px;border-radius:${blk.rounded ? '8px' : '2px'};">${escapePromoHtml(label)}</a></div>`,
      );
    } else if (blk.type === 'product_grid') {
      const selected = (blk.productIds || [])
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p))
        .slice(0, 4);
      const heading = replacePromoTokens(blk.heading || '', vars);
      if (selected.length > 0) {
        const cards = selected
          .map((p) => {
            const pUrl = resolveAbsoluteMediaUrl(`/product/${p.slug}`, baseUrl);
            const pImg = resolveAbsoluteMediaUrl(p.imageUrl || p.galleryUrls?.[0] || '', baseUrl);
            const price = p.salePrice && p.salePrice > 0 ? p.salePrice : p.regularPrice;
            return `<td style="width:${Math.floor(100 / Math.min(2, selected.length))}%;padding:8px;vertical-align:top;text-align:center;">
              <a href="${escapePromoHtml(pUrl)}" style="text-decoration:none;color:${textColor};display:block;border:1px solid #E4D9C8;border-radius:8px;padding:10px;background:#FAF7F2;">
                ${pImg ? `<img src="${escapePromoHtml(pImg)}" alt="${escapePromoHtml(p.name)}" style="width:100%;max-height:140px;object-fit:contain;border-radius:6px;margin-bottom:8px;" />` : ''}
                <div style="font-size:13px;font-weight:600;color:${textColor};margin-bottom:4px;">${escapePromoHtml(p.name)}</div>
                <div style="font-size:13px;font-weight:700;color:${accentColor};">₹${price}</div>
              </a>
            </td>`;
          })
          .join('');
        blockHtmls.push(
          `<div style="padding:14px 20px;">${heading ? `<h3 style="margin:0 0 10px;text-align:center;font-size:18px;font-family:${fontStack};color:${textColor};">${escapePromoHtml(heading)}</h3>` : ''}<table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cards}</tr></table></div>`,
        );
      }
    } else if (blk.type === 'divider') {
      blockHtmls.push(
        `<div style="padding:10px 28px;"><hr style="border:none;border-top:1px solid ${isSafePromoColor(blk.accentColor, '#E4D9C8')};margin:0;" /></div>`,
      );
    } else if (blk.type === 'spacer') {
      blockHtmls.push(`<div style="height:${blk.heightPx ?? 24}px;"></div>`);
    } else if (blk.type === 'footer_note') {
      const note = replacePromoTokens(blk.text || '', vars);
      textParts.push(note);
      blockHtmls.push(
        `<div style="padding:18px 28px 24px;text-align:${align};font-size:11px;line-height:1.5;color:${textColor};background:#FAF7F2;border-top:1px solid #EDE4D8;">${escapePromoHtml(note)}</div>`,
      );
    }
  }

  const html = `<!doctype html>
<html>
<body style="margin:0;padding:24px 12px;background-color:${template.canvasBgColor};font-family:${fontStack};color:${template.textColor};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr>
      <td align="center">
        <div style="max-width:${template.maxWidthPx}px;width:100%;background:${template.cardBgColor};border:1px solid #E4D9C8;border-radius:12px;overflow:hidden;box-shadow:0 8px 28px rgba(31,26,22,0.06);">
          ${blockHtmls.join('\n')}
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return {html, text: textParts.filter(Boolean).join('\n\n')};
}

export function convertPromoTemplateToPagePayload(
  template: PromoOfferTemplate,
  products: Product[],
  storeName: string,
  uniqueSlug: string,
): Omit<CmsPostPage, 'id' | 'createdAt' | 'updatedAt'> {
  const hero = template.blocks.find((b) => b.type === 'hero_banner');
  const firstHead = template.blocks.find((b) => b.type === 'headline');
  const firstImg = template.blocks.find((b) => b.type === 'image' && b.imageUrl);
  const coupon = template.blocks.find((b) => b.type === 'coupon_box');
  const tokens = {
    name: 'Devotee',
    storeName,
    couponCode: coupon?.couponCode || '',
    offerUrl: `/page/${uniqueSlug}`,
  };

  const blocks: CmsContentBlock[] = [];
  const summaryLines: string[] = [];

  for (const blk of template.blocks) {
    if (blk.type === 'hero_banner') {
      if (blk.imageUrl) {
        blocks.push({
          id: `cms-${blk.id}-img`,
          type: 'image',
          heading: replacePromoTokens(blk.heading || '', tokens),
          mediaUrl: blk.imageUrl,
          caption: replacePromoTokens(blk.eyebrow || '', tokens),
        });
      }
      const txt = replacePromoTokens(blk.text || '', tokens);
      if (txt) {
        blocks.push({
          id: `cms-${blk.id}-txt`,
          type: 'text',
          heading: replacePromoTokens(blk.eyebrow || blk.heading || '', tokens),
          text: txt,
        });
        summaryLines.push(txt);
      }
    } else if (blk.type === 'headline') {
      const h = replacePromoTokens(blk.heading || '', tokens);
      if (h) {
        blocks.push({id: `cms-${blk.id}`, type: 'text', heading: h, text: ''});
        summaryLines.push(h);
      }
    } else if (blk.type === 'paragraph' || blk.type === 'footer_note') {
      const t = replacePromoTokens(blk.text || '', tokens);
      if (t) {
        blocks.push({id: `cms-${blk.id}`, type: 'text', text: t});
        summaryLines.push(t);
      }
    } else if (blk.type === 'image' && blk.imageUrl) {
      blocks.push({
        id: `cms-${blk.id}`,
        type: 'image',
        mediaUrl: blk.imageUrl,
        caption: replacePromoTokens(blk.caption || '', tokens),
      });
    } else if (blk.type === 'coupon_box') {
      const line = [
        blk.discountBadge,
        blk.couponCode ? `Use Coupon Code: ${blk.couponCode}` : '',
        blk.validityNote,
      ]
        .filter(Boolean)
        .join(' · ');
      blocks.push({
        id: `cms-${blk.id}`,
        type: 'text',
        heading: replacePromoTokens(blk.heading || 'Special Offer Coupon', tokens),
        text: replacePromoTokens(line, tokens),
      });
      summaryLines.push(line);
    } else if (blk.type === 'cta_button') {
      const lbl = replacePromoTokens(blk.buttonLabel || 'Shop Offer', tokens);
      const url = blk.buttonUrl || '/';
      blocks.push({
        id: `cms-${blk.id}`,
        type: 'text',
        heading: lbl,
        text: `Visit: ${url}`,
      });
    } else if (blk.type === 'product_grid') {
      const matched = (blk.productIds || [])
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p));
      for (const p of matched) {
        const price = p.salePrice && p.salePrice > 0 ? p.salePrice : p.regularPrice;
        blocks.push({
          id: `cms-${blk.id}-${p.id}`,
          type: 'image',
          heading: `${p.name} — ₹${price}`,
          mediaUrl: p.imageUrl || p.galleryUrls?.[0] || '',
          caption: p.shortDescription || p.category,
        });
      }
    }
  }

  return {
    title: replacePromoTokens(hero?.heading || firstHead?.heading || template.name, tokens),
    slug: uniqueSlug,
    customPermalink: `/page/${uniqueSlug}`,
    type: 'page',
    status: 'published',
    stylePresetId: 1,
    excerpt:
      replacePromoTokens(hero?.text || template.description || '', tokens).slice(0, 200) ||
      `${template.name} — exclusive offer at ${storeName}.`,
    content: summaryLines.join('\n\n'),
    featuredImageUrl: hero?.imageUrl || firstImg?.imageUrl || '',
    videoUrl: '',
    blocks,
    seoTitle: `${template.name} | ${storeName}`,
    seoDescription: (template.description || `${template.name} at ${storeName}`).slice(0, 155),
    appSyncEnabled: true,
  };
}
