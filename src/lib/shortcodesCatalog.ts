import type {CustomShortcodeCategory, CustomShortcodeItem} from './storeTypes.ts';

export type BuiltinShortcodeGroup =
  | 'email_order'
  | 'email_auth'
  | 'shipping'
  | 'content'
  | 'menu';

export interface BuiltinShortcodeEntry {
  id: string;
  code: string;
  label: string;
  group: BuiltinShortcodeGroup;
  syntax: 'variable' | 'shortcode';
  whereUsed: string;
  description: string;
  exampleOutput: string;
}

export const BUILTIN_SHORTCODES_CATALOG: BuiltinShortcodeEntry[] = [
  // Order & Email Variables
  {
    id: 'var-order-number',
    code: '{{orderNumber}}',
    label: 'Order Number',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'Order emails, subject lines, email header & footer blocks',
    description: 'Unique human-readable order identifier assigned to the purchase.',
    exampleOutput: 'ORD-1048',
  },
  {
    id: 'var-status-label',
    code: '{{statusLabel}}',
    label: 'Status Badge Label',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'Order emails, subject lines, email header badges',
    description: 'Formatted badge label matching the current email scenario (e.g. Shipped, On Hold).',
    exampleOutput: 'Shipped & In Transit',
  },
  {
    id: 'var-status',
    code: '{{status}}',
    label: 'Order Status',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'Order emails, status updates, email headers',
    description: 'Current human-readable order workflow status.',
    exampleOutput: 'Processing',
  },
  {
    id: 'var-customer-name',
    code: '{{customerName}}',
    label: 'Customer Name',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'Order emails, custom order notifications, greetings',
    description: 'Full name provided by the customer on the order.',
    exampleOutput: 'Aarav Sharma',
  },
  {
    id: 'var-total-amount',
    code: '{{totalAmount}}',
    label: 'Order Total Amount',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'Order confirmation, refund & status emails',
    description: 'Rounded final payable amount for the order (numeric value in store currency).',
    exampleOutput: '2499',
  },
  {
    id: 'var-subtotal',
    code: '{{subtotal}}',
    label: 'Items Subtotal',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'Order confirmation & status emails',
    description: 'Formatted subtotal before shipping and discounts.',
    exampleOutput: '₹2,699',
  },
  {
    id: 'var-shipping-fee',
    code: '{{shippingFee}}',
    label: 'Shipping Fee',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'Order confirmation & status emails',
    description: 'Formatted shipping charge (or Free when 0).',
    exampleOutput: 'Free',
  },
  {
    id: 'var-discount-amount',
    code: '{{discountAmount}}',
    label: 'Discount Amount',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'Order confirmation & status emails',
    description: 'Formatted total coupon or offer savings applied to the order.',
    exampleOutput: '₹200',
  },
  {
    id: 'var-payment-method',
    code: '{{paymentMethod}}',
    label: 'Payment Method',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'Order confirmation, UPI & invoice emails',
    description: 'Payment mode chosen at checkout (e.g. BHIM UPI, COD, Card).',
    exampleOutput: 'UPI_DIRECT',
  },
  {
    id: 'var-order-date',
    code: '{{orderDate}}',
    label: 'Order Date',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'Order emails, headers & footers',
    description: 'Formatted date when the order was placed.',
    exampleOutput: '16 Dec 2026',
  },
  {
    id: 'var-upi-txn',
    code: '{{upiTransactionId}}',
    label: 'UPI Transaction / UTR ID',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'UPI pending, verified & rejected emails',
    description: 'Customer-submitted UTR / transaction reference ID for BHIM UPI orders.',
    exampleOutput: '435198204112',
  },
  {
    id: 'var-store-name',
    code: '{{storeName}}',
    label: 'Store Name',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'All emails, OTP templates, header & footer blocks',
    description: 'Your configured storefront brand name.',
    exampleOutput: 'Advitya Sanatani Store',
  },
  {
    id: 'var-website-name',
    code: '{{websiteName}}',
    label: 'Website Name',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'Order email subjects, bodies, header & footer blocks',
    description: 'Alias for your configured website name.',
    exampleOutput: 'Advitya Sanatani Store',
  },
  {
    id: 'var-support-email',
    code: '{{supportEmail}}',
    label: 'Support Email',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'Order emails & footer contact blocks',
    description: 'Reply-To or sender email configured under Email & Alerts.',
    exampleOutput: 'orders@store.in',
  },
  {
    id: 'var-support-phone',
    code: '{{supportPhone}}',
    label: 'Support Phone',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'Order emails & footer contact blocks',
    description: 'Store support phone number from Contact Page / Top Bar settings.',
    exampleOutput: '+91 98765 43210',
  },
  {
    id: 'var-courier-name',
    code: '{{courierName}}',
    label: 'Courier Partner Name',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'Shipped, delivered & courier-swap emails',
    description: 'Assigned shipping partner or courier label.',
    exampleOutput: 'Blue Dart Air',
  },
  {
    id: 'var-awb-code',
    code: '{{awbCode}}',
    label: 'AWB / Waybill Number',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'Shipped & tracking update emails',
    description: 'Shipment tracking AWB code (or Pending AWB if not yet booked).',
    exampleOutput: 'BD784512963IN',
  },
  {
    id: 'var-tracking-url',
    code: '{{trackingUrl}}',
    label: 'Live Tracking URL',
    group: 'email_order',
    syntax: 'variable',
    whereUsed: 'Shipped & delivered emails',
    description: 'Direct courier shipment tracking link.',
    exampleOutput: 'https://tracking.example.com/BD784512963IN',
  },

  // Auth & OTP Variables
  {
    id: 'var-otp',
    code: '{{otp}}',
    label: 'One-Time Passcode (OTP)',
    group: 'email_auth',
    syntax: 'variable',
    whereUsed: 'OTP / verification email template',
    description: '6-digit verification code sent for login, registration, or 2FA.',
    exampleOutput: '482916',
  },
  {
    id: 'var-name',
    code: '{{name}}',
    label: 'Recipient Name (OTP)',
    group: 'email_auth',
    syntax: 'variable',
    whereUsed: 'OTP / verification email template',
    description: 'Account holder name in authentication emails.',
    exampleOutput: 'Priya Verma',
  },
  {
    id: 'var-purpose',
    code: '{{purpose}}',
    label: 'OTP Purpose',
    group: 'email_auth',
    syntax: 'variable',
    whereUsed: 'OTP / verification email template',
    description: 'Reason for the verification code (e.g. Sign In, Password Reset).',
    exampleOutput: 'Account Verification',
  },
  {
    id: 'var-expiry-minutes',
    code: '{{expiryMinutes}}',
    label: 'OTP Expiry (Minutes)',
    group: 'email_auth',
    syntax: 'variable',
    whereUsed: 'OTP / verification email template',
    description: 'Number of minutes until the verification code expires.',
    exampleOutput: '10',
  },

  // Shipping URL placeholder
  {
    id: 'var-awb-template',
    code: '{awb}',
    label: 'Courier URL AWB Token',
    group: 'shipping',
    syntax: 'variable',
    whereUsed: 'Shipping & Tax → Courier Partner Tracking URL templates',
    description: 'Replaced automatically with the order AWB code when generating tracking links.',
    exampleOutput: 'DEL99887766',
  },

  // Page & Content Shortcodes
  {
    id: 'sc-video',
    code: '[video url="https://example.com/clip.mp4" controls="true"]',
    label: 'Video Player Embed',
    group: 'content',
    syntax: 'shortcode',
    whereUsed: 'CMS Pages/Posts, Product descriptions, Shortcode widgets',
    description: 'Embeds an MP4, WebM, YouTube, or Vimeo video. Supports autoplay, muted, loop, controls, title.',
    exampleOutput: 'Interactive video player block',
  },
  {
    id: 'sc-youtube',
    code: '[youtube id="dQw4w9WgXcQ" title="Product Video"]',
    label: 'YouTube Video Embed',
    group: 'content',
    syntax: 'shortcode',
    whereUsed: 'CMS Pages/Posts, Product descriptions, Shortcode widgets',
    description: 'Embeds a YouTube video by video ID or url="...".',
    exampleOutput: 'Responsive YouTube embed',
  },
  {
    id: 'sc-vimeo',
    code: '[vimeo id="123456789" title="Story Film"]',
    label: 'Vimeo Video Embed',
    group: 'content',
    syntax: 'shortcode',
    whereUsed: 'CMS Pages/Posts, Product descriptions, Shortcode widgets',
    description: 'Embeds a Vimeo video by video ID or url="...".',
    exampleOutput: 'Responsive Vimeo embed',
  },
  {
    id: 'sc-icon',
    code: '[icon key="sparkles"]',
    label: 'Inline Store Icon',
    group: 'content',
    syntax: 'shortcode',
    whereUsed: 'CMS Pages/Posts, Product descriptions, Shortcode widgets',
    description: 'Inserts a crisp inline heritage icon badge matching the configured icon set.',
    exampleOutput: 'Inline SVG icon badge',
  },
  {
    id: 'sc-cta',
    code: '[cta label="Explore Offerings" url="/category/all"]',
    label: 'Call-to-Action Button',
    group: 'content',
    syntax: 'shortcode',
    whereUsed: 'CMS Pages/Posts, Product descriptions, Shortcode widgets',
    description: 'Renders a styled button linking to a /category/... route or safe HTTPS URL.',
    exampleOutput: 'Explore Offerings →',
  },

  // Menu & Navigation Shortcodes
  {
    id: 'menu-cart-count',
    code: '[cart_count label="Bag"]',
    label: 'Live Cart Button',
    group: 'menu',
    syntax: 'shortcode',
    whereUsed: 'Menu Builder shortcode items & Footer shortcode widgets',
    description: 'Interactive cart counter button that opens the shopping cart drawer.',
    exampleOutput: 'Bag (2)',
  },
  {
    id: 'menu-button',
    code: '[button label="Book Consultation" href="/contact" bg="#7A241D" text="#FFFFFF"]',
    label: 'Custom CTA Button',
    group: 'menu',
    syntax: 'shortcode',
    whereUsed: 'Menu Builder shortcode items',
    description: 'Clickable button with custom label, destination link, and colors.',
    exampleOutput: 'Book Consultation',
  },
  {
    id: 'menu-promo',
    code: '[promo text="NEW DROP 20% OFF"]',
    label: 'Promo Offer Tag',
    group: 'menu',
    syntax: 'shortcode',
    whereUsed: 'Menu Builder shortcode items',
    description: 'Compact promotional highlight badge inside the navigation bar.',
    exampleOutput: 'NEW DROP 20% OFF',
  },
  {
    id: 'menu-track-order',
    code: '[track_order label="Track Order"]',
    label: 'Track Parcel Shortcut',
    group: 'menu',
    syntax: 'shortcode',
    whereUsed: 'Menu Builder shortcode items',
    description: 'Direct order tracking link with truck icon.',
    exampleOutput: 'Track Order',
  },
  {
    id: 'menu-search',
    code: '[search label="Search Catalog"]',
    label: 'Quick Search Trigger',
    group: 'menu',
    syntax: 'shortcode',
    whereUsed: 'Menu Builder shortcode items',
    description: 'Opens the live storefront product search overlay.',
    exampleOutput: 'Search Catalog',
  },
  {
    id: 'menu-phone',
    code: '[phone number="+91 98765 43210"]',
    label: 'Support Phone Link',
    group: 'menu',
    syntax: 'shortcode',
    whereUsed: 'Menu Builder shortcode items',
    description: 'One-tap telephone helpline button.',
    exampleOutput: '+91 98765 43210',
  },
  {
    id: 'menu-currency',
    code: '[currency]',
    label: 'Currency Switcher',
    group: 'menu',
    syntax: 'shortcode',
    whereUsed: 'Menu Builder shortcode items',
    description: 'Click to cycle through enabled store currencies.',
    exampleOutput: 'INR ₹',
  },
  {
    id: 'menu-account',
    code: '[account label="Member Login"]',
    label: 'Account / Portal Link',
    group: 'menu',
    syntax: 'shortcode',
    whereUsed: 'Menu Builder shortcode items',
    description: 'Opens the customer account login & order dashboard.',
    exampleOutput: 'Member Login',
  },
];

export const BUILTIN_GROUP_LABELS: Record<BuiltinShortcodeGroup, string> = {
  email_order: 'Email & Order',
  email_auth: 'Auth & OTP',
  shipping: 'Shipping',
  content: 'Content / Page',
  menu: 'Menu / Nav',
};

export const CUSTOM_CATEGORY_LABELS: Record<CustomShortcodeCategory, string> = {
  email_variable: 'Email & Order Variable',
  content_shortcode: 'Content / Page Shortcode',
  menu_shortcode: 'Menu / Navigation Shortcode',
};

/**
 * Strips unsafe characters and normalizes a user-entered code into either
 * `{{token}}` (for email_variable) or `[token]` (for content/menu shortcodes).
 * Preserves whichever wrapper the user explicitly typed if valid.
 */
export function normalizeCustomShortcodeCode(
  rawCode: string,
  category: CustomShortcodeCategory,
): string {
  const trimmed = String(rawCode || '').trim();
  if (!trimmed) return '';
  const isBrace = trimmed.startsWith('{{') && trimmed.endsWith('}}');
  const isBracket = trimmed.startsWith('[') && trimmed.endsWith(']');
  const innerRaw = isBrace
    ? trimmed.slice(2, -2)
    : isBracket
      ? trimmed.slice(1, -1)
      : trimmed;
  const inner = innerRaw
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 48);
  if (!inner) return '';
  if (isBrace) return `{{${inner}}}`;
  if (isBracket) return `[${inner}]`;
  return category === 'email_variable' ? `{{${inner}}}` : `[${inner}]`;
}

export function extractShortcodeKey(code: string): string {
  const t = String(code || '').trim();
  if (t.startsWith('{{') && t.endsWith('}}')) return t.slice(2, -2).trim();
  if (t.startsWith('[') && t.endsWith(']')) return t.slice(1, -1).trim();
  return t.replace(/[^a-zA-Z0-9_-]/g, '').trim();
}

export function sanitizeCustomShortcodes(raw: unknown): CustomShortcodeItem[] {
  if (!Array.isArray(raw)) return [];
  const out: CustomShortcodeItem[] = [];
  const seenCodes = new Set<string>();
  const nowIso = new Date().toISOString();

  for (let i = 0; i < raw.length && out.length < 300; i++) {
    const item = raw[i] as Partial<CustomShortcodeItem>;
    if (!item || typeof item !== 'object') continue;
    const category: CustomShortcodeCategory =
      item.category === 'content_shortcode' || item.category === 'menu_shortcode'
        ? item.category
        : 'email_variable';
    const code = normalizeCustomShortcodeCode(String(item.code || ''), category);
    if (!code) continue;
    const lowerCode = code.toLowerCase();
    if (seenCodes.has(lowerCode)) continue;
    seenCodes.add(lowerCode);

    const id =
      typeof item.id === 'string' && item.id.trim()
        ? item.id.trim().slice(0, 64)
        : `sc-custom-${i + 1}-${extractShortcodeKey(code).toLowerCase().slice(0, 16)}`;

    out.push({
      id,
      code,
      label: String(item.label || extractShortcodeKey(code)).trim().slice(0, 80),
      category,
      value: String(item.value ?? '').slice(0, 2000),
      description: String(item.description || '').trim().slice(0, 240),
      enabled: item.enabled !== false,
      createdAt: typeof item.createdAt === 'string' && item.createdAt ? item.createdAt : nowIso,
      updatedAt: typeof item.updatedAt === 'string' && item.updatedAt ? item.updatedAt : nowIso,
    });
  }
  return out;
}

/**
 * Safely replaces all enabled custom shortcode tokens in a plain string using
 * literal `.split().join()` (never dynamic RegExp). Callers must still escape
 * or render output safely (e.g. React text nodes or `escapeHtml` in emails).
 */
export function applyCustomShortcodesToText(
  input: string,
  shortcodes: CustomShortcodeItem[],
): string {
  if (!input || !Array.isArray(shortcodes) || shortcodes.length === 0) return input;
  let out = input;
  for (const item of shortcodes) {
    if (!item || item.enabled === false || !item.code) continue;
    if (out.includes(item.code)) {
      out = out.split(item.code).join(item.value ?? '');
    }
  }
  return out;
}

// Lightweight client runtime registry updated when storefront config loads
let runtimeCustomShortcodes: CustomShortcodeItem[] = [];

export function setRuntimeCustomShortcodes(items: CustomShortcodeItem[] | undefined) {
  runtimeCustomShortcodes = sanitizeCustomShortcodes(items).filter((i) => i.enabled !== false);
}

export function getRuntimeCustomShortcodes(): CustomShortcodeItem[] {
  return runtimeCustomShortcodes;
}
