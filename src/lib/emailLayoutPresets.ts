import type {
  EmailLayoutBlock,
  EmailLayoutBlockType,
  EmailTemplateLayoutConfig,
  EmailTemplateSet,
} from './storeTypes.ts';

export interface EmailHeaderFooterPreset {
  id: string;
  name: string;
  description: string;
  accentColor: string;
  bodyBgColor: string;
  cardBgColor: string;
  textColor: string;
  tableHeaderBgColor: string;
  tableHeaderTextColor: string;
  headerBgColor: string;
  headerTextColor: string;
  footerBgColor: string;
  footerTextColor: string;
}

export const EMAIL_HEADER_FOOTER_PRESETS: EmailHeaderFooterPreset[] = [
  {
    id: 'classic_sanctum',
    name: 'Classic Sanctum Crimson & Ivory',
    description: 'Traditional warm ivory canvas with deep crimson header and heritage gold accents.',
    accentColor: '#7A241D',
    bodyBgColor: '#F6F1E9',
    cardBgColor: '#FFFFFF',
    textColor: '#1F1A16',
    tableHeaderBgColor: '#7A241D',
    tableHeaderTextColor: '#FAF7F2',
    headerBgColor: '#7A241D',
    headerTextColor: '#FAF7F2',
    footerBgColor: '#1F1A16',
    footerTextColor: '#EAE0D0',
  },
  {
    id: 'royal_gold_temple',
    name: 'Royal Temple Gold & Espresso',
    description: 'Rich espresso header paired with antique brass borders and clean cream cards.',
    accentColor: '#9A6F26',
    bodyBgColor: '#FBF7EE',
    cardBgColor: '#FFFFFF',
    textColor: '#231B12',
    tableHeaderBgColor: '#3B2818',
    tableHeaderTextColor: '#FBEBC8',
    headerBgColor: '#2B1D12',
    headerTextColor: '#F5DFB0',
    footerBgColor: '#2B1D12',
    footerTextColor: '#E5D3B3',
  },
  {
    id: 'minimal_receipt',
    name: 'Minimal Crisp Light Receipt',
    description: 'Ultra-clean editorial white layout with subtle charcoal typography and slate borders.',
    accentColor: '#1F1A16',
    bodyBgColor: '#F4F4F5',
    cardBgColor: '#FFFFFF',
    textColor: '#18181B',
    tableHeaderBgColor: '#F4F4F5',
    tableHeaderTextColor: '#18181B',
    headerBgColor: '#FFFFFF',
    headerTextColor: '#18181B',
    footerBgColor: '#FAFAFA',
    footerTextColor: '#52525B',
  },
  {
    id: 'festive_saffron',
    name: 'Festive Saffron & Vermilion',
    description: 'Bright auspicious saffron header ideal for festival offers and prasad dispatches.',
    accentColor: '#B45309',
    bodyBgColor: '#FFFBEB',
    cardBgColor: '#FFFFFF',
    textColor: '#291D0A',
    tableHeaderBgColor: '#92400E',
    tableHeaderTextColor: '#FFFBEB',
    headerBgColor: '#B45309',
    headerTextColor: '#FFFFFF',
    footerBgColor: '#451A03',
    footerTextColor: '#FDE68A',
  },
  {
    id: 'forest_ayurveda',
    name: 'Sacred Tulsi Emerald',
    description: 'Deep botanical emerald header with calming parchment body and crisp receipt grid.',
    accentColor: '#2E6F40',
    bodyBgColor: '#F2F7F3',
    cardBgColor: '#FFFFFF',
    textColor: '#16281C',
    tableHeaderBgColor: '#1E4D2B',
    tableHeaderTextColor: '#ECFDF5',
    headerBgColor: '#1E4D2B',
    headerTextColor: '#ECFDF5',
    footerBgColor: '#132A19',
    footerTextColor: '#D1FAE5',
  },
  {
    id: 'slate_corporate',
    name: 'Modern Indigo Navy',
    description: 'Executive navy header & footer for clean high-contrast B2B and courier notifications.',
    accentColor: '#1E3A8A',
    bodyBgColor: '#F1F5F9',
    cardBgColor: '#FFFFFF',
    textColor: '#0F172A',
    tableHeaderBgColor: '#1E293B',
    tableHeaderTextColor: '#F8FAFC',
    headerBgColor: '#0F172A',
    headerTextColor: '#F8FAFC',
    footerBgColor: '#0F172A',
    footerTextColor: '#CBD5E1',
  },
];

export const DEFAULT_HEADER_BLOCKS: EmailLayoutBlock[] = [
  {
    id: 'hdr-logo',
    type: 'logo_badge',
    label: 'Brand Emblem / Top Eyebrow',
    text: 'SACRED CRAFT & DEVOTIONAL OFFERINGS',
    subtext: 'Authenticated Dispatch',
    align: 'center',
    enabled: true,
  },
  {
    id: 'hdr-title',
    type: 'brand_title',
    label: 'Store Name Heading',
    text: '{{storeName}}',
    subtext: 'Handpicked Artisanal Heritage & Temple Essentials',
    align: 'center',
    enabled: true,
  },
  {
    id: 'hdr-order-badge',
    type: 'order_badge',
    label: 'Order Number & Status Strip',
    text: 'Order {{orderNumber}} · {{statusLabel}}',
    subtext: 'Recorded for {{customerName}}',
    align: 'center',
    enabled: true,
  },
  {
    id: 'hdr-support-strip',
    type: 'support_strip',
    label: 'Dispatch Guarantee Strip',
    text: 'Insured Sacred Packaging · Fast India & Worldwide Delivery',
    subtext: '',
    align: 'center',
    enabled: false,
  },
];

export const DEFAULT_FOOTER_BLOCKS: EmailLayoutBlock[] = [
  {
    id: 'ftr-closing',
    type: 'closing_note',
    label: 'Warm Closing Salutation',
    text: 'With gratitude & blessings, Team {{storeName}}',
    subtext: 'Thank you for preserving authentic artisan crafts with us.',
    align: 'center',
    enabled: true,
  },
  {
    id: 'ftr-support',
    type: 'support_contact',
    label: 'Support Email & Helpdesk',
    text: 'Questions about your order? Reply directly to {{supportEmail}} or quote {{orderNumber}}.',
    subtext: 'Dedicated Devotee Care · Mon–Sat 10 AM – 7 PM IST',
    align: 'center',
    enabled: true,
  },
  {
    id: 'ftr-address',
    type: 'store_address',
    label: 'Store Origin Address',
    text: '{{storeName}} · Sanctum Dispatch Desk, Varanasi, Uttar Pradesh, India',
    subtext: '',
    align: 'center',
    enabled: true,
  },
  {
    id: 'ftr-legal',
    type: 'legal_notice',
    label: 'Transactional Security Notice',
    text: 'This is a transactional service email regarding your order or inquiry.',
    subtext: '',
    align: 'center',
    enabled: true,
  },
];

export const DEFAULT_EMAIL_LAYOUT_CONFIG: EmailTemplateLayoutConfig = {
  presetId: 'classic_sanctum',
  accentColor: '#7A241D',
  bodyBgColor: '#F6F1E9',
  cardBgColor: '#FFFFFF',
  textColor: '#1F1A16',
  tableHeaderBgColor: '#7A241D',
  tableHeaderTextColor: '#FAF7F2',
  headerBgColor: '#7A241D',
  headerTextColor: '#FAF7F2',
  footerBgColor: '#1F1A16',
  footerTextColor: '#EAE0D0',
  showOrderItemsTable: true,
  showProductThumbnails: true,
  headerBlocks: DEFAULT_HEADER_BLOCKS,
  footerBlocks: DEFAULT_FOOTER_BLOCKS,
};

export const DEFAULT_EMAIL_TEMPLATES: EmailTemplateSet = {
  newOrderSubject: 'Order {{orderNumber}} Confirmed — {{storeName}}',
  newOrderBody:
    'Namaste {{customerName}}, thank you for your sacred order {{orderNumber}} totaling ₹{{totalAmount}}. Below is your itemized summary.',
  pendingSubject: 'Order {{orderNumber}} Pending Payment — {{storeName}}',
  pendingBody:
    'Namaste {{customerName}}, your order {{orderNumber}} totaling ₹{{totalAmount}} is currently awaiting payment confirmation.',
  onHoldSubject: 'Order {{orderNumber}} is On Hold — {{storeName}}',
  onHoldBody:
    'Namaste {{customerName}}, your order {{orderNumber}} is temporarily on hold while our verification/craft desk reviews fulfillment or payment details.',
  processingSubject: 'Order {{orderNumber}} is Being Prepared — {{storeName}}',
  processingBody:
    'Namaste {{customerName}}, your sacred items for order {{orderNumber}} are undergoing quality inspection & careful sanctuary packing.',
  shippedSubject: 'Order {{orderNumber}} Shipped via {{courierName}} — {{storeName}}',
  shippedBody:
    'Namaste {{customerName}}, wonderful news! Your parcel for order {{orderNumber}} has been dispatched via {{courierName}} (AWB: {{awbCode}}).',
  completedSubject: 'Order {{orderNumber}} Delivered — {{storeName}}',
  completedBody:
    'Namaste {{customerName}}, your parcel {{orderNumber}} has been delivered safely. We would be honored by your verified buyer review.',
  cancelledSubject: 'Order {{orderNumber}} Cancelled — {{storeName}}',
  cancelledBody:
    'Namaste {{customerName}}, your order {{orderNumber}} has been cancelled as requested or due to verification closure.',
  refundSubject: 'Full Refund Processed for {{orderNumber}} — {{storeName}}',
  refundBody:
    'Namaste {{customerName}}, a refund has been processed for order {{orderNumber}}. Funds normally settle within 3–7 business days.',
  partialRefundSubject: 'Partial Refund Issued for {{orderNumber}} — {{storeName}}',
  partialRefundBody:
    'Namaste {{customerName}}, a partial refund has been processed for order {{orderNumber}}. Remaining items continue per schedule.',
  failedSubject: 'Payment / Order Failed for {{orderNumber}} — {{storeName}}',
  failedBody:
    'Namaste {{customerName}}, we could not complete payment for order {{orderNumber}}. No charges were finalized, or you may retry with another method.',
  manualEditSubject: 'Important Update on Order {{orderNumber}} — {{storeName}}',
  manualEditBody:
    'Namaste {{customerName}}, our team updated order {{orderNumber}} regarding item availability, payment verification, or shipping.',
};

export type EmailTestScenarioId =
  | 'order_confirmation'
  | 'pending'
  | 'on_hold'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded'
  | 'partial_refund'
  | 'failed'
  | 'upi_verified'
  | 'upi_rejected'
  | 'custom_order_email'
  | 'review_verification'
  | 'product_alert';

export const EMAIL_TEST_SCENARIOS: Array<{
  id: EmailTestScenarioId;
  label: string;
  description: string;
}> = [
  {id: 'order_confirmation', label: 'Order Confirmation (New Order)', description: 'Sent right after checkout with full product table.'},
  {id: 'pending', label: 'Pending Payment', description: 'Sent when order awaits UPI/gateway completion.'},
  {id: 'on_hold', label: 'Order On Hold', description: 'Sent when held for UPI check, stock, or address clarification.'},
  {id: 'processing', label: 'Processing / Preparing', description: 'Sent while artisan quality check & packing is underway.'},
  {id: 'shipped', label: 'Shipped / Dispatched (+ Courier AWB)', description: 'Sent when shipped or auto-synced from courier API.'},
  {id: 'delivered', label: 'Delivered Confirmation', description: 'Sent when courier confirms final delivery.'},
  {id: 'cancelled', label: 'Order Cancelled', description: 'Sent when an order is cancelled.'},
  {id: 'refunded', label: 'Full Refund Issued', description: 'Sent when a full refund is processed.'},
  {id: 'partial_refund', label: 'Partial Refund Issued', description: 'Sent when a partial refund is issued for specific items/fees.'},
  {id: 'failed', label: 'Failed Order / Payment Failed', description: 'Sent when payment fails or expires.'},
  {id: 'upi_verified', label: 'UPI Payment Verified', description: 'Sent when admin verifies customer UTR transaction.'},
  {id: 'upi_rejected', label: 'UPI Payment Rejected', description: 'Sent when submitted UPI UTR could not be matched.'},
  {id: 'custom_order_email', label: 'Custom Order Email', description: 'Custom admin message attached to product table.'},
  {id: 'review_verification', label: 'Post-Delivery Review Invitation', description: 'Sent 10 days post-delivery with 30-min magic link.'},
  {id: 'product_alert', label: 'Product Restock / New Arrival Alert', description: 'Sent to subscribers with featured product table.'},
];

function sanitizeHexColor(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

const VALID_BLOCK_TYPES = new Set<EmailLayoutBlockType>([
  'logo_badge',
  'brand_title',
  'accent_banner',
  'order_badge',
  'support_strip',
  'closing_note',
  'support_contact',
  'store_address',
  'order_help',
  'legal_notice',
  'custom_text',
]);

function sanitizeBlockList(raw: unknown, fallback: EmailLayoutBlock[]): EmailLayoutBlock[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return fallback.map((b) => ({...b}));
  }
  const cleaned: EmailLayoutBlock[] = [];
  for (const item of raw.slice(0, 20)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<EmailLayoutBlock>;
    const type: EmailLayoutBlockType =
      typeof obj.type === 'string' && VALID_BLOCK_TYPES.has(obj.type as EmailLayoutBlockType)
        ? (obj.type as EmailLayoutBlockType)
        : 'custom_text';
    cleaned.push({
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim().slice(0, 48) : `blk-${cleaned.length + 1}`,
      type,
      label: typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim().slice(0, 80) : 'Custom Block',
      text: typeof obj.text === 'string' ? obj.text.slice(0, 600) : '',
      subtext: typeof obj.subtext === 'string' ? obj.subtext.slice(0, 400) : '',
      align: obj.align === 'left' || obj.align === 'right' ? obj.align : 'center',
      bgColor: typeof obj.bgColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(obj.bgColor.trim()) ? obj.bgColor.trim() : undefined,
      textColor: typeof obj.textColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(obj.textColor.trim()) ? obj.textColor.trim() : undefined,
      enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
    });
  }
  return cleaned.length > 0 ? cleaned : fallback.map((b) => ({...b}));
}

export function sanitizeEmailLayoutConfig(raw: unknown): EmailTemplateLayoutConfig {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Partial<EmailTemplateLayoutConfig>;
  const presetMatch = EMAIL_HEADER_FOOTER_PRESETS.find((p) => p.id === input.presetId) || EMAIL_HEADER_FOOTER_PRESETS[0];
  return {
    presetId: presetMatch.id,
    accentColor: sanitizeHexColor(input.accentColor, presetMatch.accentColor),
    bodyBgColor: sanitizeHexColor(input.bodyBgColor, presetMatch.bodyBgColor),
    cardBgColor: sanitizeHexColor(input.cardBgColor, presetMatch.cardBgColor),
    textColor: sanitizeHexColor(input.textColor, presetMatch.textColor),
    tableHeaderBgColor: sanitizeHexColor(input.tableHeaderBgColor, presetMatch.tableHeaderBgColor),
    tableHeaderTextColor: sanitizeHexColor(input.tableHeaderTextColor, presetMatch.tableHeaderTextColor),
    headerBgColor: sanitizeHexColor(input.headerBgColor, presetMatch.headerBgColor),
    headerTextColor: sanitizeHexColor(input.headerTextColor, presetMatch.headerTextColor),
    footerBgColor: sanitizeHexColor(input.footerBgColor, presetMatch.footerBgColor),
    footerTextColor: sanitizeHexColor(input.footerTextColor, presetMatch.footerTextColor),
    showOrderItemsTable: typeof input.showOrderItemsTable === 'boolean' ? input.showOrderItemsTable : true,
    showProductThumbnails: typeof input.showProductThumbnails === 'boolean' ? input.showProductThumbnails : true,
    headerBlocks: sanitizeBlockList(input.headerBlocks, DEFAULT_HEADER_BLOCKS),
    footerBlocks: sanitizeBlockList(input.footerBlocks, DEFAULT_FOOTER_BLOCKS),
  };
}
