import type {SmsConfig} from './smsProviders.ts';
import type {ProductFloatingIconsConfig} from './floatingIcons.ts';
import type {ImageMotionConfig} from './imageMotion.ts';
import type {LoginPanelsConfig} from './loginPanelDesigns.ts';
import type {CartPageConfig, CheckoutPageConfig} from './cartCheckoutThemes.ts';

export type ProductStatus = 'published' | 'draft';
export type ProductType = 'simple' | 'grouped' | 'variable' | 'external' | 'virtual' | 'downloadable';
export type BackorderMode = 'deny' | 'notify' | 'allow';
export type TaxMode =
  | 'inclusive'
  | 'exclusive'
  | 'inclusive_after_coupon'
  | 'exclusive_after_coupon'
  | 'inclusive_after_shipping'
  | 'exclusive_after_shipping'
  | 'inclusive_product_excl_shipping'
  | 'inclusive_discount_after_tax'
  | 'exclusive_discount_after_tax'
  | 'inclusive_shipping_discount_after_tax'
  | 'exclusive_shipping_discount_after_tax'
  | 'zero_rated_export';

export interface TaxModeOption {
  value: TaxMode;
  group: 'Standard' | 'India & Global Discount Before Tax' | 'Post-Tax Discount & Rebates' | 'Mixed & Export';
  label: string;
  shortLabel: string;
  countries: string;
  description: string;
  formulaExample: string;
}

export const TAX_MODE_OPTIONS: TaxModeOption[] = [
  {
    value: 'inclusive',
    group: 'Standard',
    label: 'Inclusive of Tax (India MRP / EU / UK / AU / NZ / SG / UAE / JP)',
    shortLabel: 'Inclusive of Tax',
    countries: 'India MRP, EU, UK, Australia, New Zealand, Singapore, UAE, Japan',
    description:
      'Displayed product price already includes tax. Tax is extracted from the full product price; shipping is separate.',
    formulaExample: '₹1,000 incl. 18% → Tax ₹152.54 extracted · Net ₹847.46 · Ship ₹100 (untaxed)',
  },
  {
    value: 'exclusive',
    group: 'Standard',
    label: 'Exclusive of Tax (USA / Canada B2C / India B2B Pre-Discount)',
    shortLabel: 'Exclusive of Tax',
    countries: 'USA, Canada B2C, India B2B (pre-discount)',
    description:
      'Tax is added on top of the full product price before any coupon or rebate. Shipping is separate and untaxed.',
    formulaExample: '₹1,000 + 18% → Tax ₹180.00 added · Less ₹200 disc. + ₹100 ship = ₹1,080',
  },
  {
    value: 'inclusive_after_coupon',
    group: 'India & Global Discount Before Tax',
    label: 'Inclusive of Tax — Discount Before Tax (India / EU / UK / AU / NZ / SG)',
    shortLabel: 'Incl. · Discount Before Tax',
    countries: 'India, EU, UK, Australia, New Zealand, Singapore',
    description:
      'Discount is deducted from the product price first, then tax is extracted from the discounted product amount. Shipping is untaxed.',
    formulaExample: '₹1,000 − ₹200 = ₹800 incl. 18% → Tax ₹122.03 extracted · + ₹100 ship = ₹900',
  },
  {
    value: 'exclusive_after_coupon',
    group: 'India & Global Discount Before Tax',
    label:
      'Exclusive of Tax — Discount Before Tax, Shipping Not Taxed (USA Exempt-Shipping States / India Pure-Agent Freight)',
    shortLabel: 'Excl. · Discount Before Tax',
    countries: 'USA (exempt-shipping states), India (pure-agent courier), Canada (exempt freight)',
    description:
      'Discount is applied before tax on the product only, then tax is added on the discounted product price. Shipping is added untaxed.',
    formulaExample: '₹1,000 − ₹200 = ₹800 + 18% (₹144.00) + ₹100 ship = ₹1,044',
  },
  {
    value: 'inclusive_after_shipping',
    group: 'India & Global Discount Before Tax',
    label:
      'Inclusive of Tax & Shipping — Discount Before Tax (India GST Sec 15(3)(a) & 15(2)(c) MRP / EU / UK / AU / NZ)',
    shortLabel: 'Incl. + Ship · Discount Before Tax',
    countries: 'India GST Sec 15(3)(a) & 15(2)(c) MRP, EU, UK, Australia, New Zealand',
    description:
      'Product tax included; discount is applied to the product first, shipping is added after the product discount, and tax is extracted from (discounted product + shipping) per India composite-supply GST rule.',
    formulaExample: '₹1,000 − ₹200 = ₹800 + ₹100 ship = ₹900 incl. 18% → Tax ₹137.29 (Prod ₹122.03 + Ship ₹15.25) · Total ₹900',
  },
  {
    value: 'exclusive_after_shipping',
    group: 'India & Global Discount Before Tax',
    label:
      'Exclusive of Tax & Shipping — Discount Before Tax (India GST Sec 15(3)(a) & 15(2)(c) B2B / EU / UK / CA HST / AU)',
    shortLabel: 'Excl. + Ship · Discount Before Tax',
    countries: 'India GST B2B Sec 15(3)(a) & 15(2)(c), EU, UK, Canada HST, Australia',
    description:
      'Discount is applied to the product first, shipping is calculated and added after the product discount, and tax is added on (discounted product + shipping) per India composite-supply GST rule.',
    formulaExample: '₹1,000 − ₹200 = ₹800 + ₹100 ship = ₹900 + 18% (₹162.00 = Prod ₹144 + Ship ₹18) · Total ₹1,062',
  },
  {
    value: 'inclusive_product_excl_shipping',
    group: 'Mixed & Export',
    label:
      'Inclusive Product Tax + Exclusive Shipping Tax — Discount Before Tax (India MRP Product + GST-Extra Courier / UK & AU Retail)',
    shortLabel: 'Incl. Prod + Excl. Ship',
    countries: 'India (MRP product + GST-extra courier), UK & Australia retail express fees',
    description:
      'Product discount is applied first; product tax is extracted from the discounted MRP, while shipping tax is added on top of the shipping charge.',
    formulaExample: '₹800 incl. 18% (Tax ₹122.03) + ₹100 ship + 18% ship tax (₹18.00) · Total ₹918',
  },
  {
    value: 'inclusive_discount_after_tax',
    group: 'Post-Tax Discount & Rebates',
    label:
      'Inclusive of Tax — Discount After Tax (India Sec 15(3)(b) Cashback / Post-Sale Rebate / Platform Coupon)',
    shortLabel: 'Incl. · Discount After Tax',
    countries: 'India Sec 15(3)(b) post-sale cashback / platform coupon, EU commercial rebate',
    description:
      'Tax is extracted from the original full product price before discount. Discount is deducted after tax so the original tax liability is preserved.',
    formulaExample: '₹1,000 incl. 18% → Tax ₹152.54 preserved · − ₹200 rebate + ₹100 ship = ₹900',
  },
  {
    value: 'exclusive_discount_after_tax',
    group: 'Post-Tax Discount & Rebates',
    label:
      'Exclusive of Tax — Discount After Tax (USA Manufacturer Rebate / 3rd-Party Voucher / India Cashback)',
    shortLabel: 'Excl. · Discount After Tax',
    countries: 'USA (manufacturer rebates / 3rd-party coupons), India platform cashback',
    description:
      'Tax is added on the full pre-discount product price, then the coupon/rebate is subtracted after tax. Shipping is untaxed.',
    formulaExample: '₹1,000 + 18% (₹180.00) − ₹200 rebate + ₹100 ship = ₹1,080',
  },
  {
    value: 'inclusive_shipping_discount_after_tax',
    group: 'Post-Tax Discount & Rebates',
    label:
      'Inclusive of Tax & Shipping — Discount After Tax (India Commercial Credit Note / EU Multi-Purpose Voucher)',
    shortLabel: 'Incl. + Ship · Discount After Tax',
    countries: 'India (financial/commercial credit note), EU multi-purpose voucher',
    description:
      'Tax is extracted from (full product + shipping) before discount; discount is applied after tax so the tax base stays at full value.',
    formulaExample: '₹1,000 + ₹100 = ₹1,100 incl. 18% → Tax ₹167.80 preserved · − ₹200 = ₹900',
  },
  {
    value: 'exclusive_shipping_discount_after_tax',
    group: 'Post-Tax Discount & Rebates',
    label:
      'Exclusive of Tax & Shipping — Discount After Tax (USA Rebate + Taxable Shipping States / CA B2B)',
    shortLabel: 'Excl. + Ship · Discount After Tax',
    countries: 'USA (taxable-shipping states with rebates), Canada B2B vouchers',
    description:
      'Tax is calculated on (full product + shipping) before discount, then the rebate/voucher is subtracted afterward.',
    formulaExample: '₹1,000 + ₹100 = ₹1,100 + 18% (₹198.00) − ₹200 rebate = ₹1,098',
  },
  {
    value: 'zero_rated_export',
    group: 'Mixed & Export',
    label:
      'Zero-Rated / Tax Exempt Export (India GST LUT / EU Cross-Border B2B / US Resale Cert / Duty-Free)',
    shortLabel: 'Zero-Rated Export (0%)',
    countries: 'India GST LUT export, EU intra-community B2B, US resale certificate, duty-free',
    description:
      'Applies 0% tax to both product and shipping regardless of the assigned tax class rate.',
    formulaExample: '₹1,000 − ₹200 + ₹100 ship + 0% tax = ₹900 (Tax Exempt)',
  },
];

const TAX_MODE_SET = new Set<string>(TAX_MODE_OPTIONS.map((o) => o.value));

export function isValidTaxMode(value: unknown): value is TaxMode {
  return typeof value === 'string' && TAX_MODE_SET.has(value);
}

export function getTaxModeMeta(mode?: string): TaxModeOption {
  return TAX_MODE_OPTIONS.find((o) => o.value === mode) || TAX_MODE_OPTIONS[0];
}

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export interface CurrencyConfig {
  defaultCurrency: CurrencyCode;
  enabledCurrencies: CurrencyCode[];
  rates: Record<CurrencyCode, number>;
  decimalPlaces?: number;
  weightUnit?: 'kg' | 'lbs';
  dimensionUnit?: 'cm' | 'in';
  defaultLanguage?: string;
}

export const CURRENCY_META: Record<CurrencyCode, {symbol: string; label: string; locale: string}> = {
  INR: {symbol: '₹', label: 'INR (₹)', locale: 'en-IN'},
  USD: {symbol: '$', label: 'USD ($)', locale: 'en-US'},
  EUR: {symbol: '€', label: 'EUR (€)', locale: 'en-IE'},
  GBP: {symbol: '£', label: 'GBP (£)', locale: 'en-GB'},
};

export const DEFAULT_CURRENCY_CONFIG: CurrencyConfig = {
  defaultCurrency: 'INR',
  enabledCurrencies: ['INR', 'USD', 'EUR', 'GBP'],
  rates: {
    INR: 1,
    USD: 0.0118,
    EUR: 0.0111,
    GBP: 0.0093,
  },
  decimalPlaces: 2,
  weightUnit: 'kg',
  dimensionUnit: 'cm',
  defaultLanguage: 'en',
};

export type IndianGatewayId =
  | 'razorpay'
  | 'cashfree'
  | 'phonepe'
  | 'paytm'
  | 'payu'
  | 'instamojo'
  | 'upi_direct'
  | 'cod';

export interface GatewaySetting {
  id: IndianGatewayId;
  name: string;
  subtitle: string;
  enabled: boolean;
  publicKeyOrMerchantId: string;
  mode: 'test' | 'live';
  isCod?: boolean;
}

export interface UpiDirectConfig {
  upiId: string;
  payeeName: string;
  mode: 'auto_qr' | 'custom_qr';
  customQrImageUrl?: string;
  instructions?: string;
}

export const DEFAULT_UPI_DIRECT_CONFIG: UpiDirectConfig = {
  upiId: '',
  payeeName: '',
  mode: 'auto_qr',
  customQrImageUrl: '',
  instructions: 'Scan & pay exact order total via Paytm, GPay, PhonePe, BHIM or any UPI app, then click Next to enter your Transaction ID / UTR.',
};

export interface ShiprocketConfig {
  enabled: boolean;
  pickupLocation: string;
  originPinCode: string;
  defaultWeightKg: number;
  defaultLengthCm?: number;
  defaultBreadthCm?: number;
  defaultHeightCm?: number;
  liveRatesEnabled?: boolean;
  autoSyncProducts?: boolean;
  autoShippingRateSync?: boolean;
  localPickupEnabled?: boolean;
  localPickupAddress?: string;
}

export interface ShippingMethodOption {
  id: string;
  name: string;
  type: 'local_pickup' | 'flat_rate' | 'live_carrier';
  carrierId?: string;
  region: 'india' | 'global' | 'all';
  price: number;
  freeOverAmount?: number;
  estimatedDays: string;
  addressOrNote?: string;
  enabled: boolean;
}

export type CourierRegion = 'india' | 'global';

export interface CourierPartnerConfig {
  id: string;
  name: string;
  region: CourierRegion;
  enabled: boolean;
  autoSyncProducts?: boolean;
  autoSyncOrders?: boolean;
  accountKeyOrId: string;
  apiEndpoint?: string;
  trackingUrlTemplate: string;
  mode: 'test' | 'live';
  secretConfigured?: boolean;
  notes?: string;
}

export const DEFAULT_SHIPPING_METHODS: ShippingMethodOption[] = [
  {
    id: 'ship-india-standard',
    name: 'Fast & Secure Standard (National)',
    type: 'live_carrier',
    carrierId: 'delhivery',
    region: 'india',
    price: 79,
    freeOverAmount: 999,
    estimatedDays: '3–5 business days',
    addressOrNote: 'Fast & secure tracked surface delivery across all Indian PIN codes',
    enabled: true,
  },
  {
    id: 'ship-india-express',
    name: 'Fast & Secure Express Air (National Priority)',
    type: 'live_carrier',
    carrierId: 'bluedart',
    region: 'india',
    price: 149,
    freeOverAmount: 2499,
    estimatedDays: '1–3 business days',
    addressOrNote: 'Priority air dispatch for metros & tier-1 cities',
    enabled: true,
  },
  {
    id: 'ship-global-dhl',
    name: 'Fast & Secure International Express (Worldwide)',
    type: 'live_carrier',
    carrierId: 'dhl',
    region: 'global',
    price: 1450,
    freeOverAmount: 15000,
    estimatedDays: '5–9 business days',
    addressOrNote: 'International door-to-door customs cleared air freight',
    enabled: true,
  },
  {
    id: 'pickup-kashi-sanctum',
    name: 'Local Pickup — Varanasi Sanctum Counter',
    type: 'local_pickup',
    carrierId: 'local_pickup',
    region: 'india',
    price: 0,
    freeOverAmount: 0,
    estimatedDays: 'Ready in 2 hours',
    addressOrNote: 'Dashashwamedh Road Sanctum Desk, Varanasi, UP - 221001',
    enabled: true,
  },
];

export const DEFAULT_COURIER_PARTNERS: CourierPartnerConfig[] = [
  {
    id: 'shiprocket',
    name: 'Shiprocket Aggregator (India + International)',
    region: 'india',
    enabled: true,
    autoSyncProducts: true,
    autoSyncOrders: true,
    accountKeyOrId: '',
    apiEndpoint: 'https://apiv2.shiprocket.in/v1/external',
    trackingUrlTemplate: 'https://shiprocket.co/tracking/{{awb}}',
    mode: 'live',
    notes: 'Auto-syncs catalog SKU, weight, HSN, and live PIN serviceability rates.',
  },
  {
    id: 'delhivery',
    name: 'Delhivery Direct',
    region: 'india',
    enabled: true,
    autoSyncProducts: false,
    autoSyncOrders: false,
    accountKeyOrId: '',
    apiEndpoint: 'https://track.delhivery.com/api',
    trackingUrlTemplate: 'https://www.delhivery.com/track/package/{{awb}}',
    mode: 'live',
  },
  {
    id: 'bluedart',
    name: 'Blue Dart Express',
    region: 'india',
    enabled: true,
    autoSyncProducts: false,
    autoSyncOrders: false,
    accountKeyOrId: '',
    apiEndpoint: 'https://apigateway.bluedart.com/in/transportation',
    trackingUrlTemplate: 'https://www.bluedart.com/tracking?trackFor=0&trackNo={{awb}}',
    mode: 'live',
  },
  {
    id: 'dtdc',
    name: 'DTDC Courier & Cargo',
    region: 'india',
    enabled: true,
    autoSyncProducts: false,
    autoSyncOrders: false,
    accountKeyOrId: '',
    apiEndpoint: 'https://dtdcapi.shipsy.io/api/customer/integration',
    trackingUrlTemplate: 'https://www.dtdc.in/tracking/shipment-tracking.asp?strCnno={{awb}}',
    mode: 'live',
  },
  {
    id: 'xpressbees',
    name: 'Xpressbees Logistics',
    region: 'india',
    enabled: true,
    autoSyncProducts: false,
    autoSyncOrders: false,
    accountKeyOrId: '',
    apiEndpoint: 'https://shipment.xpressbees.com/api',
    trackingUrlTemplate: 'https://www.xpressbees.com/track?isawb=Yes&trackid={{awb}}',
    mode: 'live',
  },
  {
    id: 'ecom_express',
    name: 'Ecom Express',
    region: 'india',
    enabled: true,
    autoSyncProducts: false,
    autoSyncOrders: false,
    accountKeyOrId: '',
    apiEndpoint: 'https://api.ecomexpress.in/apiv2',
    trackingUrlTemplate: 'https://ecomexpress.in/tracking/?awb_field={{awb}}',
    mode: 'live',
  },
  {
    id: 'shadowfax',
    name: 'Shadowfax Surface & Hyperlocal',
    region: 'india',
    enabled: false,
    autoSyncProducts: false,
    autoSyncOrders: false,
    accountKeyOrId: '',
    apiEndpoint: 'https://dale.shadowfax.in/api/v3',
    trackingUrlTemplate: 'https://tracker.shadowfax.in/#/track/{{awb}}',
    mode: 'test',
  },
  {
    id: 'india_post',
    name: 'India Post / Speed Post Business Parcel',
    region: 'india',
    enabled: true,
    autoSyncProducts: false,
    autoSyncOrders: false,
    accountKeyOrId: '',
    apiEndpoint: 'https://www.indiapost.gov.in',
    trackingUrlTemplate: 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx',
    mode: 'live',
  },
  {
    id: 'ekart',
    name: 'Ekart Logistics',
    region: 'india',
    enabled: false,
    autoSyncProducts: false,
    autoSyncOrders: false,
    accountKeyOrId: '',
    apiEndpoint: 'https://api.ekartlogistics.com',
    trackingUrlTemplate: 'https://ekartlogistics.com/shipmenttrack/{{awb}}',
    mode: 'test',
  },
  {
    id: 'dhl',
    name: 'DHL Express Worldwide',
    region: 'global',
    enabled: true,
    autoSyncProducts: false,
    autoSyncOrders: false,
    accountKeyOrId: '',
    apiEndpoint: 'https://express.api.dhl.com/mydhlapi',
    trackingUrlTemplate: 'https://www.dhl.com/global-en/home/tracking.html?tracking-id={{awb}}',
    mode: 'live',
  },
  {
    id: 'fedex',
    name: 'FedEx International Priority',
    region: 'global',
    enabled: true,
    autoSyncProducts: false,
    autoSyncOrders: false,
    accountKeyOrId: '',
    apiEndpoint: 'https://apis.fedex.com',
    trackingUrlTemplate: 'https://www.fedex.com/fedextrack/?trknbr={{awb}}',
    mode: 'live',
  },
  {
    id: 'ups',
    name: 'UPS Worldwide Express',
    region: 'global',
    enabled: true,
    autoSyncProducts: false,
    autoSyncOrders: false,
    accountKeyOrId: '',
    apiEndpoint: 'https://onlinetools.ups.com/api',
    trackingUrlTemplate: 'https://www.ups.com/track?tracknum={{awb}}',
    mode: 'live',
  },
  {
    id: 'aramex',
    name: 'Aramex Global Logistics',
    region: 'global',
    enabled: true,
    autoSyncProducts: false,
    autoSyncOrders: false,
    accountKeyOrId: '',
    apiEndpoint: 'https://ws.aramex.net/ShippingAPI.V2',
    trackingUrlTemplate: 'https://www.aramex.com/track/results?ShipmentNumber={{awb}}',
    mode: 'live',
  },
  {
    id: 'usps',
    name: 'USPS Global Partner',
    region: 'global',
    enabled: false,
    autoSyncProducts: false,
    autoSyncOrders: false,
    accountKeyOrId: '',
    apiEndpoint: 'https://apis.usps.com',
    trackingUrlTemplate: 'https://tools.usps.com/go/TrackConfirmAction?tLabels={{awb}}',
    mode: 'test',
  },
  {
    id: 'royal_mail',
    name: 'Royal Mail International',
    region: 'global',
    enabled: false,
    autoSyncProducts: false,
    autoSyncOrders: false,
    accountKeyOrId: '',
    apiEndpoint: 'https://api.royalmail.net',
    trackingUrlTemplate: 'https://www.royalmail.com/track-your-item#/tracking-results/{{awb}}',
    mode: 'test',
  },
];

export interface EmailTemplateSet {
  newOrderSubject: string;
  newOrderBody: string;
  processingSubject: string;
  processingBody: string;
  completedSubject: string;
  completedBody: string;
  refundSubject: string;
  refundBody: string;
  manualEditSubject: string;
  manualEditBody: string;
  pendingSubject?: string;
  pendingBody?: string;
  onHoldSubject?: string;
  onHoldBody?: string;
  shippedSubject?: string;
  shippedBody?: string;
  cancelledSubject?: string;
  cancelledBody?: string;
  partialRefundSubject?: string;
  partialRefundBody?: string;
  failedSubject?: string;
  failedBody?: string;
}

export type EmailLayoutBlockType =
  | 'logo_badge'
  | 'brand_title'
  | 'accent_banner'
  | 'order_badge'
  | 'support_strip'
  | 'closing_note'
  | 'support_contact'
  | 'store_address'
  | 'order_help'
  | 'legal_notice'
  | 'custom_text';

export interface EmailLayoutBlock {
  id: string;
  type: EmailLayoutBlockType;
  label: string;
  text: string;
  subtext?: string;
  align?: 'left' | 'center' | 'right';
  bgColor?: string;
  textColor?: string;
  enabled: boolean;
}

export interface EmailTemplateLayoutConfig {
  presetId: string;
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
  showOrderItemsTable: boolean;
  showProductThumbnails: boolean;
  headerBlocks: EmailLayoutBlock[];
  footerBlocks: EmailLayoutBlock[];
}

export interface EmailConfig {
  enabled: boolean;
  providerId?: string;
  transportMode?: 'smtp' | 'api';
  securityMode?: 'auto' | 'ssl_tls' | 'starttls' | 'none';
  apiRegionDc?: 'in' | 'com' | 'eu' | 'com.au' | 'jp';
  apiEndpointUrl?: string;
  zohoAccountId?: string;
  fromName: string;
  fromEmail: string;
  replyToEmail?: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  sendOrderConfirmation: boolean;
  sendDispatchAlert: boolean;
  sendReviewRequestOnDelivery: boolean;
  adminAlertEmail: string;
  notifyAdminOnNewOrder: boolean;
  notifyAdminOnPaymentFailed: boolean;
  notifyAdminOnAbandonedCheckout: boolean;
  templates?: EmailTemplateSet;
  emailLayout?: EmailTemplateLayoutConfig;
}

export type BannerMediaType = 'image' | 'video';

export type BannerWidthMode = 'inherit' | 'full' | 'custom';

export interface BannerBlock {
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetCategory: string;
  mediaType?: BannerMediaType;
  imageUrl: string;
  videoUrl?: string;
  imageMotion?: ImageMotionConfig;
  widthMode?: BannerWidthMode;
  sidePaddingPx?: number;
}

export interface SummerBannerSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetCategory: string;
  mediaType?: BannerMediaType;
  imageUrl: string;
  videoUrl?: string;
  imageMotion?: ImageMotionConfig;
}

export interface SummerBannerConfig {
  enabled: boolean;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetCategory: string;
  mediaType?: BannerMediaType;
  imageUrl: string;
  videoUrl?: string;
  imageMotion?: ImageMotionConfig;
  sliderEnabled?: boolean;
  sliderAutoplaySeconds?: number;
  slides?: SummerBannerSlide[];
  widthMode?: BannerWidthMode;
  sidePaddingPx?: number;
}

export type CategoryBannerLayout = '1/1' | '1/2' | '1/3' | '1/4' | 'custom';

export interface CategoryBannerRow {
  id: string;
  layout: CategoryBannerLayout;
  fullScreen?: boolean;
  enabled?: boolean;
  banners: BannerBlock[];
}

export interface CategoryHighlight {
  id: string;
  name: string;
  slug: string;
  customPermalink?: string;
  subtitle: string;
  imageUrl: string;
  imageMotion?: ImageMotionConfig;
  showOnHome: boolean;
  showSideIcons?: boolean;
  leftIconKey?: MenuIconKey;
  rightIconKey?: MenuIconKey;
  leftIconUrl?: string;
  rightIconUrl?: string;
  countdownEnabled?: boolean;
  countdownLabel?: string;
  countdownEndsAt?: string;
  splitLeftBanner?: BannerBlock;
  splitRightBanner?: BannerBlock;
  fullBanner?: BannerBlock;
  bannerRows?: CategoryBannerRow[];
}

export type MenuLinkType =
  | 'home'
  | 'category'
  | 'track'
  | 'about'
  | 'contact'
  | 'policies'
  | 'account'
  | 'admin'
  | 'page'
  | 'external';

export type MenuIconKey =
  | 'none'
  | 'default_ornament'
  | 'home'
  | 'grid'
  | 'sparkles'
  | 'flame'
  | 'gem'
  | 'truck'
  | 'info'
  | 'phone'
  | 'shield'
  | 'user'
  | 'external'
  | 'lotus'
  | 'bell'
  | 'sun'
  | 'angel'
  | 'angel_wings'
  | 'om'
  | 'cross'
  | 'crescent_star'
  | 'khanda'
  | 'star_david'
  | 'dharmachakra'
  | 'trishul'
  | 'shankh'
  | 'tarot_card'
  | 'crystal_ball'
  | 'third_eye'
  | 'moon_phases'
  | 'pendulum'
  | 'palm_hand'
  | 'zodiac_wheel'
  | 'yoga_pose'
  | 'chakra_wheel'
  | 'namaste'
  | 'mandala'
  | 'diya'
  | 'christmas_tree'
  | 'snowflake'
  | 'holi_colors'
  | 'lantern'
  | 'kalash';

export type MenuItemKind = 'link' | 'button' | 'shortcode';

export interface MenuSubItemConfig {
  id: string;
  label: string;
  linkType: MenuLinkType;
  itemKind?: MenuItemKind;
  shortcode?: string;
  buttonBgColor?: string;
  buttonTextColor?: string;
  buttonVariant?: 'solid' | 'outline' | 'pill';
  categorySlug?: string;
  pageSlug?: string;
  externalUrl?: string;
  openInNewTab?: boolean;
  iconKey?: MenuIconKey;
  iconUrl?: string;
  enabled: boolean;
}

export interface MenuItemConfig {
  id: string;
  label: string;
  linkType: MenuLinkType;
  itemKind?: MenuItemKind;
  shortcode?: string;
  buttonBgColor?: string;
  buttonTextColor?: string;
  buttonVariant?: 'solid' | 'outline' | 'pill';
  categorySlug?: string;
  pageSlug?: string;
  externalUrl?: string;
  openInNewTab?: boolean;
  iconKey?: MenuIconKey;
  iconUrl?: string;
  children?: MenuSubItemConfig[];
  enabled: boolean;
}

export interface StoryBannerConfig {
  id?: string;
  eyebrow: string;
  title: string;
  body: string;
  secondaryBody: string;
  founderNote: string;
  mediaType?: BannerMediaType;
  imageUrl: string;
  videoUrl?: string;
  widthMode?: BannerWidthMode;
  sidePaddingPx?: number;
}

export interface StoryBannerItem extends StoryBannerConfig {
  id: string;
  blockName?: string;
  enabled?: boolean;
}

export interface TestimonialItem {
  id: string;
  customerName: string;
  locationRole: string;
  productPurchased: string;
  quote: string;
}

export interface TestimonialConfig {
  styleId?: number; // 1..100
  heading?: string;
  eyebrow?: string;
  subtitle?: string;
  bgColor?: string;
  cardBgColor?: string;
  textColor?: string;
  accentColor?: string;
}

export interface GoogleReviewItem {
  id: string;
  reviewerName: string;
  rating: number;
  relativeTime: string;
  reviewText: string;
  verifiedPurchase?: string;
}

export interface GoogleReviewsConfig {
  enabled: boolean;
  styleId?: number; // 1..100
  businessName: string;
  rating: number;
  totalReviews: number;
  googleProfileUrl: string;
  bgColor?: string;
  cardBgColor?: string;
  textColor?: string;
  accentColor?: string;
  reviews: GoogleReviewItem[];
}

export type FestivalThemeKey =
  | 'auto'
  | 'christmas'
  | 'diwali'
  | 'holi'
  | 'navratri'
  | 'shivaratri'
  | 'summer'
  | 'off';

export type ActiveFestivalTheme = Exclude<FestivalThemeKey, 'auto'>;

export interface FestivalBackdropConfig {
  mode: FestivalThemeKey;
  customMessage?: string;
}

export interface FestivalRuntimeInfo {
  serverMonth: number;
  serverMonthName: string;
  activeTheme: ActiveFestivalTheme;
  festivalTitle: string;
  festivalSubtitle: string;
}

export type CountdownPageKey =
  | 'home'
  | 'category'
  | 'product'
  | 'cart'
  | 'track'
  | 'about'
  | 'contact'
  | 'policies';

export interface PageCountdownConfig {
  enabled: boolean;
  label: string;
  endsAt: string;
  pages: CountdownPageKey[];
}

export interface StorefrontCustomizationConfig {
  fullWidthLayout: boolean;
  onePageCheckout: boolean;
  showTestimonials: boolean;
  showGoogleReviews: boolean;
  showHeritageStory: boolean;
  accentColor: string;
}

export type ElementorWidgetType =
  | 'heading'
  | 'text'
  | 'image'
  | 'video'
  | 'button'
  | 'product_grid'
  | 'spacer'
  | 'divider'
  | 'feature_list'
  | 'shortcode';

export interface ElementorWidget {
  id: string;
  type: ElementorWidgetType;
  blockName?: string;
  title?: string;
  text?: string;
  tag?: 'h1' | 'h2' | 'h3' | 'p';
  align?: 'left' | 'center' | 'right';
  textColor?: string;
  bgColor?: string;
  fontSizePx?: number;
  paddingPx?: number;
  borderRadiusPx?: number;
  imageUrl?: string;
  buttonLabel?: string;
  buttonHref?: string;
  buttonCategorySlug?: string;
  categorySlug?: string;
  maxProducts?: number;
  videoUrl?: string;
  videoAutoplay?: boolean;
  videoMuted?: boolean;
  videoLoop?: boolean;
  videoControls?: boolean;
  shortcodeText?: string;
  heightPx?: number;
  iconKey?: MenuIconKey;
  rightIconKey?: MenuIconKey;
  showSideIcons?: boolean;
}

export interface ElementorSection {
  id: string;
  title: string;
  columns: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  bgColor?: string;
  textColor?: string;
  paddingY?: number;
  fullWidth?: boolean;
  widgetColumns: ElementorWidget[][];
}

export type HomepageSectionType =
  | 'hero_banner'
  | 'trust_strip'
  | 'all_catalog'
  | 'category_shelf'
  | 'custom_banner'
  | 'heritage_story'
  | 'google_reviews'
  | 'testimonials'
  | 'elementor_section';

export interface HomepageSectionItem {
  id: string;
  type: HomepageSectionType;
  title: string;
  enabled: boolean;
  categoryId?: string;
  bannerLayout?: 'full' | 'split';
  banner?: BannerBlock;
  bannerRight?: BannerBlock;
  elementorSection?: ElementorSection;
}

export interface ThemeTypographyAndColorConfig {
  headerBgColor: string;
  headerTextColor: string;
  headerAccentColor: string;
  headerBorderColor: string;
  announcementBgColor: string;
  announcementTextColor: string;
  footerBgColor: string;
  footerTextColor: string;
  footerLinkColor: string;
  pageBgColor: string;
  surfaceBgColor: string;
  primaryAccentColor: string;
  h1Font: string;
  h1Color: string;
  h1SizePx: number;
  h1Bold?: boolean;
  h1Italic?: boolean;
  h2Font: string;
  h2Color: string;
  h2SizePx: number;
  h2Bold?: boolean;
  h2Italic?: boolean;
  bodyFont: string;
  bodyColor: string;
  bodySizePx: number;
  bodyBold?: boolean;
  bodyItalic?: boolean;
  // Override Controls
  overrideAllColors?: boolean;
  lockOverridesOnThemeShift?: boolean;
  overriddenFields?: string[];
  // Product Card & Product Detail Colors
  productTitleColor?: string;
  productTitleHoverColor?: string;
  productCategoryColor?: string;
  productExcerptColor?: string;
  productPriceColor?: string;
  productRegularPriceColor?: string;
  productDiscountColor?: string;
  productBadgeColor?: string;
  // Hyperlinks, Borders & Muted Text
  linkColor?: string;
  linkHoverColor?: string;
  mutedTextColor?: string;
  cardBorderColor?: string;
  // Category Showcase Banner Name & Left/Right Icons
  categoryIconColor?: string;
  categoryIconAccentColor?: string;
  categoryIconBgColor?: string;
  categoryIconBorderColor?: string;
  categoryIconLineColor?: string;
  categoryShowcaseEyebrowColor?: string;
  categoryShowcaseTitleColor?: string;
  categoryShowcaseSubtitleColor?: string;
  categoryCardBgColor?: string;
  categoryCardTitleColor?: string;
  categoryCardSubtitleColor?: string;
  // Banner Overlay ("Text Upon Banner") & Hero / Story Containers
  heroBgColor?: string;
  heroBorderColor?: string;
  heroEyebrowColor?: string;
  bannerEyebrowColor?: string;
  bannerTitleColor?: string;
  bannerSubtitleColor?: string;
  bannerCtaBgColor?: string;
  bannerCtaTextColor?: string;
  bannerSplitCtaColor?: string;
  bannerOverlayScrimColor?: string;
  storyBannerBgColor?: string;
  storyBannerEyebrowColor?: string;
  storyBannerBodyColor?: string;
  // Testimonials & Product Description Section Colors
  testimonialBgColor?: string;
  testimonialCardBgColor?: string;
  testimonialTextColor?: string;
  testimonialAccentColor?: string;
  productDescBgColor?: string;
  productDescTextColor?: string;
  productDescAccentColor?: string;
  productDescBorderColor?: string;
  // Buttons, Countdowns, Trust Strip & Form Inputs
  primaryBtnBgColor?: string;
  primaryBtnTextColor?: string;
  secondaryBtnBgColor?: string;
  secondaryBtnTextColor?: string;
  secondaryBtnBorderColor?: string;
  countdownBgColor?: string;
  countdownBorderColor?: string;
  countdownTextColor?: string;
  countdownTimerBoxBgColor?: string;
  countdownTimerNumColor?: string;
  countdownBannerBgColor?: string;
  countdownBannerTextColor?: string;
  trustIconColor?: string;
  trustTitleColor?: string;
  trustSubtitleColor?: string;
  inputBgColor?: string;
  inputBorderColor?: string;
  inputTextColor?: string;
}

export type EcommerceMenuPresetId =
  | 'sanctum_classic'
  | 'minimal_single_row'
  | 'amazon_mega_bar'
  | 'flipkart_utility'
  | 'shopify_luxury'
  | 'myntra_fashion'
  | 'nykaa_beauty'
  | 'etsy_artisan'
  | 'zara_editorial'
  | 'tanishq_jewellery'
  | 'nike_athletic'
  | 'ikea_catalog'
  | 'decathlon_sport'
  | 'sephora_bold'
  | 'sticky_split_cta';

export type BrandLogoPreset = 'lotus' | 'angel' | 'om' | 'cross' | 'tarot' | 'custom';

export interface TopHeaderCmsConfig {
  enabled: boolean;
  announcementText: string;
  announcementHighlight: string;
  announcementSuffix: string;
  showSparkleIcon: boolean;
  announcementIconKey?: MenuIconKey;
  showLanguageSelector: boolean;
  showCurrencySelector: boolean;
  showAccountLink: boolean;
  showSellerLink: boolean;
  showTrackOrderLink: boolean;
  customUtilityText?: string;
  bgColor?: string;
  textColor?: string;
  highlightColor?: string;
}

export type FooterWidgetType =
  | 'brand_about'
  | 'links'
  | 'contact'
  | 'social'
  | 'newsletter'
  | 'video'
  | 'image'
  | 'heading'
  | 'text'
  | 'button'
  | 'payment_badges'
  | 'shortcode';

export interface FooterLinkItem {
  id: string;
  label: string;
  linkType: MenuLinkType;
  categorySlug?: string;
  pageSlug?: string;
  externalUrl?: string;
}

export type SocialPlatform =
  | 'instagram'
  | 'facebook'
  | 'youtube'
  | 'whatsapp'
  | 'twitter'
  | 'linkedin'
  | 'pinterest'
  | 'telegram';

export interface FooterSocialItem {
  id: string;
  platform: SocialPlatform;
  label?: string;
  url: string;
}

export interface FooterWidget {
  id: string;
  type: FooterWidgetType;
  blockName?: string;
  title?: string;
  text?: string;
  align?: 'left' | 'center' | 'right';
  textColor?: string;
  bgColor?: string;
  accentColor?: string;
  borderRadiusPx?: number;
  paddingPx?: number;
  imageUrl?: string;
  videoUrl?: string;
  videoAutoplay?: boolean;
  videoMuted?: boolean;
  videoLoop?: boolean;
  videoControls?: boolean;
  buttonLabel?: string;
  buttonUrl?: string;
  buttonCategorySlug?: string;
  shortcodeText?: string;
  links?: FooterLinkItem[];
  socialLinks?: FooterSocialItem[];
  contactPhone?: string;
  contactEmail?: string;
  contactAddress?: string;
  contactHours?: string;
  newsletterPlaceholder?: string;
  newsletterButtonText?: string;
  paymentLabels?: string[];
  iconKey?: MenuIconKey;
}

export interface FooterRowConfig {
  id: string;
  title: string;
  columnsCount: 1 | 2 | 3 | 4 | 5 | 6;
  bgColor?: string;
  textColor?: string;
  linkColor?: string;
  borderTop?: boolean;
  paddingY?: number;
  gapPx?: number;
  columns: FooterWidget[][];
}

export interface FooterBuilderConfig {
  styleId: number; // 1..100
  useElementorRows: boolean;
  customColorsEnabled: boolean;
  bgColor?: string;
  textColor?: string;
  linkColor?: string;
  accentColor?: string;
  borderColor?: string;
  paddingY?: number;
  copyrightText?: string;
  rows: FooterRowConfig[];
}

export type CommissionCalculationMode = 'percentage' | 'flat' | 'both';
export type MarketplaceTaxResponsibility = 'platform' | 'seller' | 'split';
export type PayoutGatewayMethod = 'bank_transfer' | 'stripe_connect' | 'razorpay_route' | 'paypal' | 'upi';

export interface VendorMembershipPlan {
  id: string;
  name: string;
  maxProducts: number;
  maxStorageMb: number;
  monthlyFeeInr: number;
  commissionPercentOverride?: number;
  description: string;
}

export interface MultiSellerConfig {
  enabled: boolean;
  marketplaceTitle: string;
  defaultCommissionPercent: number;
  commissionMode?: CommissionCalculationMode;
  defaultFlatCommissionInr?: number;
  categoryCommissionRates?: Record<string, number>;
  allowVendorRegistration: boolean;
  autoApproveSellers: boolean;
  requireProductApproval: boolean;
  sharedCatalogEnabled?: boolean;
  payoutScheduleLabel: string;
  minWithdrawalAmountInr?: number;
  returnWindowHoldDays?: number;
  taxResponsibility?: MarketplaceTaxResponsibility;
  enabledPayoutGateways?: PayoutGatewayMethod[];
  membershipPlans?: VendorMembershipPlan[];
}

export interface VendorShippingSettings {
  zonesLabel: string;
  flatRateInr: number;
  perKgRateInr: number;
  freeShippingThresholdInr: number;
  estimatedDays: string;
}

export interface VendorSocialLinks {
  instagram?: string;
  facebook?: string;
  youtube?: string;
  website?: string;
}

export interface VendorProfile {
  id: string;
  storeName: string;
  slug: string;
  ownerName: string;
  email: string;
  phone: string;
  description: string;
  logoUrl?: string;
  bannerUrl?: string;
  returnPolicy?: string;
  responseTimeLabel?: string;
  socialLinks?: VendorSocialLinks;
  gstNumber?: string;
  panNumber?: string;
  bankAccountNumber?: string;
  bankIfscCode?: string;
  kycDocumentUrl?: string;
  kycStatus?: 'pending' | 'verified' | 'rejected';
  kycNotes?: string;
  payoutUpiOrBank?: string;
  commissionPercent?: number;
  commissionFlatFeeInr?: number;
  membershipPlanId?: string;
  vacationMode?: boolean;
  vacationMessage?: string;
  shippingSettings?: VendorShippingSettings;
  status: 'pending' | 'active' | 'suspended' | 'banned';
  totalSales: number;
  totalCommissionEarned: number;
  totalPaidOut: number;
  avgShippingRating?: number;
  avgServiceRating?: number;
  sellerReviewCount?: number;
  lastLoginAt?: string;
  createdAt: string;
}

export interface VendorPayoutRecord {
  id: string;
  vendorId: string;
  vendorName: string;
  amount: number;
  gatewayMethod?: PayoutGatewayMethod;
  reference: string;
  invoiceNumber?: string;
  note?: string;
  createdAt: string;
}

export interface VendorWithdrawalRequest {
  id: string;
  vendorId: string;
  vendorName: string;
  amount: number;
  gatewayMethod: PayoutGatewayMethod;
  accountDetails: string;
  status: 'pending' | 'paid' | 'rejected';
  reference?: string;
  adminNote?: string;
  createdAt: string;
  processedAt?: string;
}

export interface MarketplaceDispute {
  id: string;
  orderNumber: string;
  vendorId?: string;
  vendorName?: string;
  customerName: string;
  customerEmail: string;
  type: 'rma_return' | 'refund' | 'chargeback' | 'quality_complaint';
  reason: string;
  requestedAmount: number;
  status: 'open' | 'vendor_responded' | 'resolved_refund' | 'resolved_rejected';
  vendorResponse?: string;
  adminResolutionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SellerReview {
  id: string;
  vendorId: string;
  vendorName: string;
  orderNumber?: string;
  customerName: string;
  customerEmail: string;
  shippingRating: number;
  serviceRating: number;
  comment: string;
  verifiedBuyer: boolean;
  status: 'published' | 'pending';
  createdAt: string;
}

export interface VendorInquiryMessage {
  id: string;
  vendorId: string;
  vendorName: string;
  productId?: string;
  productName?: string;
  orderNumber?: string;
  customerName: string;
  customerEmail: string;
  subject: string;
  message: string;
  reply?: string;
  repliedAt?: string;
  status: 'open' | 'replied';
  createdAt: string;
}

export interface OrderVendorSplit {
  subOrderId?: string;
  vendorId: string;
  vendorName: string;
  grossAmount: number;
  commissionPercent: number;
  commissionAmount: number;
  netSellerEarnings: number;
  fulfillmentStatus?: 'pending' | 'packed' | 'shipped' | 'delivered';
  trackingNumber?: string;
  courierName?: string;
  heldUntilAt?: string;
  payoutStatus: 'pending' | 'paid';
}

export type BrandLogoDisplayMode =
  | 'icon_with_text'
  | 'image_only'
  | 'split_horizontal'
  | 'split_vertical';

export interface BrandLogoStyleConfig {
  displayMode: BrandLogoDisplayMode;
  logoImageSizePx: number;
  logoImageWidthPx?: number;
  logoIconSizePx: number;
  logoPaddingTopPx?: number;
  logoPaddingRightPx?: number;
  logoPaddingBottomPx?: number;
  logoPaddingLeftPx?: number;
  titleTextOverride?: string;
  subtitleTextOverride?: string;
  showSubtext?: boolean;
  titleFont?: string;
  titleSizePx?: number;
  titleColor?: string;
  titleBold?: boolean;
  titleItalic?: boolean;
  titleUnderline?: boolean;
  titleUppercase?: boolean;
  subtextFont?: string;
  subtextSizePx?: number;
  subtextColor?: string;
  subtextBold?: boolean;
  subtextItalic?: boolean;
  subtextUnderline?: boolean;
  subtextUppercase?: boolean;
}

export interface LayoutSpacingConfig {
  pageSidePaddingPx: number;
  heroBannerWidthMode: 'full' | 'custom';
  heroBannerSidePaddingPx: number;
  sectionBannersWidthMode: 'match_page' | 'full' | 'custom';
  sectionBannersSidePaddingPx: number;
}

export interface HomepageContent {
  brandLogoUrl?: string;
  brandLogoPreset?: BrandLogoPreset;
  brandLogoStyle?: BrandLogoStyleConfig;
  layoutSpacing?: LayoutSpacingConfig;
  topHeader?: TopHeaderCmsConfig;
  festivalBackdrop?: FestivalBackdropConfig;
  pageCountdown?: PageCountdownConfig;
  summerBanner: SummerBannerConfig;
  allSplitLeftBanner: BannerBlock;
  allSplitRightBanner: BannerBlock;
  allSplitRows?: CategoryBannerRow[];
  categories: CategoryHighlight[];
  sectionOrder?: HomepageSectionItem[];
  storyBanner: StoryBannerConfig;
  storyBanners?: StoryBannerItem[];
  testimonials: TestimonialItem[];
  testimonialConfig?: TestimonialConfig;
  googleReviews?: GoogleReviewsConfig;
  footer?: FooterBuilderConfig;
  customization?: StorefrontCustomizationConfig;
}

export interface OtpEmailTemplate {
  subject: string;
  heading: string;
  introText: string;
  footerText: string;
  accentColor: string;
  expiryMinutes: number;
}

export type OAuthProviderId =
  | 'google'
  | 'microsoft'
  | 'facebook'
  | 'wordpress'
  | 'github'
  | 'discord'
  | 'linkedin'
  | 'twitter';

export interface PortalPathsConfig {
  adminLoginPath: string;
  vendorPortalPath: string;
  customerLoginPath: string;
}

export interface AuthSecurityConfig {
  googleLoginEnabled: boolean;
  microsoftLoginEnabled: boolean;
  facebookLoginEnabled?: boolean;
  wordpressLoginEnabled?: boolean;
  githubLoginEnabled?: boolean;
  discordLoginEnabled?: boolean;
  linkedinLoginEnabled?: boolean;
  twitterLoginEnabled?: boolean;
  allowAdminSso: boolean;
  allowedAdminEmails: string[];
  authenticatorAppEnabled: boolean;
  requireAuthenticatorForAdmin: boolean;
  adminLoginPath?: string;
  vendorPortalPath?: string;
  customerLoginPath?: string;
  otpTemplate: OtpEmailTemplate;
}

export type AdminRole = 'super_admin' | 'catalog_manager' | 'order_fulfillment' | 'support';

export interface AdminUserProfile {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  active: boolean;
  totpEnabled?: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export interface ReviewsSettingsConfig {
  enabled: boolean;
  verifiedBuyersOnly: boolean;
  requireAdminApproval: boolean;
  questionsEnabled?: boolean;
  autoPublishQuestions?: boolean;
}

export interface ProductReview {
  id: string;
  productId: string;
  productName: string;
  orderNumber?: string;
  customerName: string;
  customerEmail: string;
  rating: number;
  title: string;
  comment: string;
  verifiedBuyer: boolean;
  status: 'pending' | 'published';
  createdAt: string;
}

export interface ProductQuestion {
  id: string;
  productId: string;
  productName: string;
  customerName: string;
  customerEmail: string;
  question: string;
  answer?: string;
  answeredBy?: string;
  answeredByRole?: 'admin' | 'vendor';
  answeredAt?: string;
  status: 'pending' | 'published';
  createdAt: string;
}

export type CouponDiscountType = 'percentage' | 'fixed_cart' | 'fixed_product';
export type CouponEligibility = 'all' | 'first_order' | 'first_n_orders' | 'old_customer';

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: CouponDiscountType;
  amount: number;
  eligibility: CouponEligibility;
  eligibilityOrderCount: number; // e.g., 2, 3, or 4 for first_n_orders; min orders for old_customer
  maxUses: number;
  usedCount: number;
  minSpend: number;
  freeShipping: boolean;
  applicableProductIds: string[];
  vendorId?: string;
  vendorName?: string;
  expiresAt: string;
  enabled: boolean;
  createdAt: string;
}

export interface ShippingZone {
  id: string;
  name: string;
  countries: string[];
  states: string[];
  pinPrefixes: string[];
  flatRate: number;
  freeShippingThreshold: number;
  perKgRate: number;
  carrierOptions: string[];
  estimatedDays: string;
  enabled: boolean;
}

export interface ShippingClassRule {
  id: string;
  slug: string;
  name: string;
  surcharge: number;
  description: string;
}

export interface TaxClassRule {
  id: string;
  slug: string;
  name: string;
  ratePercent: number;
  country?: string;
  state?: string;
}

export interface TaxSettingsConfig {
  automationEnabled: boolean;
  priceDisplayMode: 'inclusive' | 'exclusive';
  calculateBasedOn: 'shipping' | 'billing' | 'shop';
  defaultTaxMode: TaxMode;
  shopState: string;
  shopCountry: string;
  classes: TaxClassRule[];
}

export type InvoicePdfFontFamily = 'Helvetica' | 'Times-Roman' | 'Courier';

export interface InvoiceSettingsConfig {
  invoicePrefix?: string;
  invoiceSuffix?: string;
  companyNameFont?: InvoicePdfFontFamily;
  companyNameMaxFontSize?: number;
  bodyFont?: InvoicePdfFontFamily;
  headerBgColor?: string;
  headerTextColor?: string;
  accentColor?: string;
  highlightColor?: string;
  bodyTextColor?: string;
  promoBgColor?: string;
  storeLegalName: string;
  storeAddress: string;
  gstNumber: string;
  panNumber: string;
  signatureImageUrl: string;
  signatureText: string;
  signatoryName: string;
  invoiceComments: string;
  promotionalOfferTitle: string;
  promotionalOfferDetails: string;
  supportEmail: string;
  supportPhone: string;
  socialInstagram: string;
  socialFacebook: string;
  socialYoutube: string;
  socialWhatsapp: string;
}

export interface MarketingIntegrationsConfig {
  googleShoppingEnabled: boolean;
  facebookCatalogEnabled: boolean;
  mailchimpListId: string;
  mailchimpApiKeyConfigured?: boolean;
}

export interface WebhookConfig {
  id: string;
  name: string;
  event: 'order.created' | 'order.updated' | 'order.failed' | 'order.refunded' | 'product.updated' | 'review.created';
  targetUrl: string;
  secret: string;
  active: boolean;
  createdAt: string;
}

export interface WebhookDeliveryLog {
  id: string;
  webhookId: string;
  event: string;
  targetUrl: string;
  statusCode: number;
  success: boolean;
  createdAt: string;
}

export interface CmsContentBlock {
  id: string;
  type: 'text' | 'image' | 'video';
  blockName?: string;
  heading?: string;
  text?: string;
  mediaUrl?: string;
  caption?: string;
}

export type CustomShortcodeCategory =
  | 'email_variable'
  | 'content_shortcode'
  | 'menu_shortcode';

export interface CustomShortcodeItem {
  id: string;
  code: string;
  label: string;
  category: CustomShortcodeCategory;
  value: string;
  description?: string;
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ContactFaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface ContactPageConfig {
  eyebrow: string;
  heading: string;
  subtitle: string;
  officeTitle?: string;
  officeAddress: string;
  workingHours: string;
  whatsappNumber?: string;
  mapEmbedNote?: string;
  showMapCard?: boolean;
  showFaqSection?: boolean;
  showDirectChannels?: boolean;
  formHeading: string;
  submitButtonText: string;
  subjectOptions: string[];
  faqs: ContactFaqItem[];
  customColorsEnabled?: boolean;
  bgColor?: string;
  surfaceBgColor?: string;
  textColor?: string;
  mutedTextColor?: string;
  accentColor?: string;
  borderColor?: string;
}

export interface CmsPostPage {
  id: string;
  title: string;
  slug: string;
  customPermalink?: string;
  type: 'post' | 'page';
  status: 'published' | 'draft';
  stylePresetId?: number; // 1..100
  excerpt: string;
  content: string;
  featuredImageUrl: string;
  videoUrl: string;
  blocks: CmsContentBlock[];
  elementorSections?: ElementorSection[];
  showSideIcons?: boolean;
  leftIconKey?: MenuIconKey;
  rightIconKey?: MenuIconKey;
  leftIconUrl?: string;
  rightIconUrl?: string;
  seoTitle: string;
  seoDescription: string;
  appSyncEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AjaxSearchPlacement =
  | 'inside_menu'
  | 'header_inline'
  | 'below_header'
  | 'bottom_floating_bar';

export type CartWidgetPlacement =
  | 'inside_menu'
  | 'header_right'
  | 'floating_corner'
  | 'bottom_floating_bar';

export type ProductCtaOverride = 'inherit' | 'show' | 'hide';

export type SizeChartPresetKey =
  | 'shoes'
  | 'shirt'
  | 'tshirt'
  | 'kurta_ethnic'
  | 'ring_mala'
  | 'custom';

export interface ProductSizeChart {
  enabled: boolean;
  title: string;
  presetKey: SizeChartPresetKey;
  unitNote?: string;
  columns: string[];
  rows: string[][];
  linkedOptionName?: string;
}

export interface PerButtonColorSpec {
  bgColor?: string;
  textColor?: string;
  borderColor?: string;
}

export interface ButtonCustomColorsConfig {
  customColorsEnabled: boolean;
  addToCart: PerButtonColorSpec;
  buyNow: PerButtonColorSpec;
  checkout: PerButtonColorSpec;
  cart: PerButtonColorSpec;
  primaryCta: PerButtonColorSpec;
}

export interface ProductPageColorOverrideConfig {
  customColorsEnabled: boolean;
  bgColor: string;
  surfaceBgColor: string;
  textColor: string;
  mutedTextColor: string;
  accentColor: string;
  borderColor: string;
}

export interface ProductDescriptionColorsConfig {
  customColorsEnabled: boolean;
  bgColor: string;
  surfaceBgColor: string;
  textColor: string;
  mutedTextColor: string;
  accentColor: string;
  borderColor: string;
}

export interface CartCustomColorsConfig {
  customColorsEnabled: boolean;
  bgColor: string;
  surfaceBgColor: string;
  textColor: string;
  mutedTextColor: string;
  borderColor: string;
  accentColor: string;
  buttonBgColor: string;
  buttonTextColor: string;
  badgeBgColor: string;
  badgeTextColor: string;
}

export interface LogoCustomColorsConfig {
  customColorsEnabled: boolean;
  imageTintColor?: string;
  imageBgColor: string;
  imageBorderColor: string;
  imagePaddingPx: number;
  imageRoundedPx: number;
}

export interface TypographySizesConfig {
  h1SizePx: number;
  h2SizePx: number;
  bodySizePx: number;
  categoryTitleSizePx: number;
  categorySubtitleSizePx: number;
  productTitleSizePx: number;
  productPriceSizePx: number;
  productDescSizePx: number;
}

export interface MediaAssetItem {
  id: string;
  title: string;
  filename: string;
  url: string;
  mediaType: 'image' | 'video' | 'document';
  mimeType?: string;
  fileExt?: string;
  sha256?: string;
  altText?: string;
  folder?: string;
  sizeBytes?: number;
  is360?: boolean;
  originalImageUrl?: string;
  originalFilename?: string;
  imageMotion?: ImageMotionConfig;
  createdAt: string;
}

export interface MediaTrashItem {
  id: string;
  originalId?: string;
  originalFilename: string;
  originalUrl: string;
  originalFolder: string;
  trashFilename: string;
  title: string;
  altText?: string;
  mediaType: 'image' | 'video' | 'document';
  mimeType?: string;
  fileExt?: string;
  sizeBytes?: number;
  sha256?: string;
  deletedAt: string;
  stillReferencedCount?: number;
}

export interface SavedSizeChartEntry {
  id: string;
  name: string;
  categoryHint?: string;
  chart: ProductSizeChart;
  createdAt: string;
  updatedAt: string;
}

export interface ProductSpecFieldTemplate {
  key: string;
  label: string;
  placeholder?: string;
  defaultValue?: string;
}

export interface SavedProductSpecTemplate {
  id: string;
  name: string;
  categoryHint?: string;
  tabTitle?: string;
  fields: ProductSpecFieldTemplate[];
  defaultTags?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductCustomSpecItem {
  id: string;
  label: string;
  value: string;
}

export type ProductTabLayoutMode =
  | 'default'
  | 'horizontal'
  | 'vertical'
  | 'zigzag'
  | 'circle';

export interface ProductBuiltinTabConfig {
  title: string;
  enabled: boolean;
  deleted?: boolean;
}

export interface ProductTabsConfig {
  layout: ProductTabLayoutMode;
  significance?: ProductBuiltinTabConfig;
  specs?: ProductBuiltinTabConfig;
  vidhi?: ProductBuiltinTabConfig;
}

export interface ProductCustomTabItem {
  id: string;
  title: string;
  content: string;
  enabled?: boolean;
  specs?: ProductCustomSpecItem[];
}

export type FrontPageLayoutArchitecture =
  | 'amazon_marketplace_hub'
  | 'flipkart_deals_grid'
  | 'myntra_fashion_studio'
  | 'famita_editorial_lookbook'
  | 'jordan_athletic_split'
  | 'meesho_value_bazaar'
  | 'zara_avant_garde'
  | 'apple_bento_flagship'
  | 'ebay_curated_marketplace'
  | 'etsy_artisan_masonry'
  | 'woodmart_tabbed_showroom'
  | 'tanishq_atelier_vault';

export type FrontPageHeroLayoutMode =
  | 'split_showcase'
  | 'full_cinematic'
  | 'minimal_framed'
  | 'editorial_asymmetric'
  | 'lookbook_mosaic'
  | 'marketplace_sidebar_hero'
  | 'bento_hero_split';

export type FrontPageCardStyleMode =
  | 'marketplace_dense'
  | 'fashion_lookbook'
  | 'bento_minimal'
  | 'streetwear_drop'
  | 'artisan_editorial'
  | 'value_social_card';

export type FrontPageCategoryNavMode =
  | 'none'
  | 'circular_rail'
  | 'department_sidebar'
  | 'collection_tabs'
  | 'price_tiers';

export type FrontPageShowcaseBandMode =
  | 'none'
  | 'bento_5_tile'
  | 'deals_carousel_strip'
  | 'editorial_3_pillar'
  | 'shop_the_look_pair';

export interface FrontPageDesignConfig {
  presetId?: number; // 1..500
  architecture: FrontPageLayoutArchitecture;
  heroLayoutMode: FrontPageHeroLayoutMode;
  cardStyle?: FrontPageCardStyleMode;
  categoryNavMode?: FrontPageCategoryNavMode;
  showcaseBandMode?: FrontPageShowcaseBandMode;
  cardAspect: '4/3' | '4/5' | '1/1' | '3/4';
  cardRadiusPx: number;
  gridColumnsDesktop: 2 | 3 | 4 | 5;
  mobileGridColumns?: 1 | 2;
  surfaceElevation: 'flat_hairline' | 'soft_shadow' | 'bold_border';
  sectionRhythm: 'balanced' | 'airy_lookbook' | 'dense_grid' | 'bold_editorial';
}

export const DEFAULT_FRONT_PAGE_DESIGN: FrontPageDesignConfig = {
  presetId: 191,
  architecture: 'tanishq_atelier_vault',
  heroLayoutMode: 'split_showcase',
  cardStyle: 'artisan_editorial',
  categoryNavMode: 'none',
  showcaseBandMode: 'none',
  cardAspect: '4/3',
  cardRadiusPx: 12,
  gridColumnsDesktop: 3,
  mobileGridColumns: 1,
  surfaceElevation: 'flat_hairline',
  sectionRhythm: 'balanced',
};

export type CategoryPageMobileDensity = 'comfortable' | 'compact' | 'ultra_compact';
export type CategoryPageMobileCtaLayout =
  | 'stacked_full'
  | 'side_by_side'
  | 'add_only'
  | 'compact_pills';
export type CategoryPageMobileFilterLayout =
  | 'horizontal_scroll'
  | 'collapsible_drawer'
  | 'stacked_pills';
export type CategoryPageMenuOrientation = 'horizontal' | 'vertical';
export type CategoryPageSidebarSide = 'left' | 'right';

export interface CategoryPageConfig {
  mobileColumns: 1 | 2;
  tabletColumns: 2 | 3;
  desktopColumns: 'inherit' | 2 | 3 | 4 | 5;
  mobileCardDensity: CategoryPageMobileDensity;
  mobileCtaLayout: CategoryPageMobileCtaLayout;
  mobileFilterLayout: CategoryPageMobileFilterLayout;
  mobileShowBanner: boolean;
  mobileShowExcerpt: boolean;
  mobileShowRatingAndOrigin: boolean;
  mobileStickySortBar: boolean;
  showDesktopSidebarFilters: boolean;
  categoryMenuOrientation: CategoryPageMenuOrientation;
  mobileCategoryMenuOrientation: CategoryPageMenuOrientation;
  categorySidebarSide: CategoryPageSidebarSide;
  categoryMenuSwitchDesktop: boolean;
  categoryMenuSwitchMobile: boolean;
  showCurrencySwitcher: boolean;
  customColorsEnabled: boolean;
  bgColor: string;
  surfaceBgColor: string;
  textColor: string;
  mutedTextColor: string;
  accentColor: string;
  borderColor: string;
}

export const DEFAULT_CATEGORY_PAGE_CONFIG: CategoryPageConfig = {
  mobileColumns: 2,
  tabletColumns: 2,
  desktopColumns: 'inherit',
  mobileCardDensity: 'compact',
  mobileCtaLayout: 'stacked_full',
  mobileFilterLayout: 'horizontal_scroll',
  mobileShowBanner: true,
  mobileShowExcerpt: false,
  mobileShowRatingAndOrigin: true,
  mobileStickySortBar: false,
  showDesktopSidebarFilters: true,
  categoryMenuOrientation: 'vertical',
  mobileCategoryMenuOrientation: 'horizontal',
  categorySidebarSide: 'left',
  categoryMenuSwitchDesktop: true,
  categoryMenuSwitchMobile: true,
  showCurrencySwitcher: true,
  customColorsEnabled: false,
  bgColor: '#FAF7F2',
  surfaceBgColor: '#FFFFFF',
  textColor: '#1F1A16',
  mutedTextColor: '#6B5E52',
  accentColor: '#7A241D',
  borderColor: '#E4D9C8',
};

export interface CategoryShippingOverride {
  enabled: boolean;
  pinCheckerTitle?: string;
  pinCheckerSublabel?: string;
  pinCheckerPlaceholder?: string;
  trustPromise1?: string;
  trustPromise2?: string;
  trustPromise3?: string;
  trustPromise4?: string;
  preferredCourierIds?: string[];
  customShippingFeeInr?: number;
  freeShippingAboveInr?: number;
  estimatedDaysOverride?: string;
}

export interface StorefrontShippingDisplayConfig {
  pinCheckerEnabled: boolean;
  pinCheckerTitle: string;
  pinCheckerSublabel: string;
  pinCheckerPlaceholder: string;
  pinCheckerButtonText: string;
  autoSelectMostAffordable: boolean;
  trustPromise1: string;
  trustPromise2: string;
  trustPromise3: string;
  trustPromise4: string;
  homeTrustShippingTitle: string;
  homeTrustShippingSubtitle: string;
  cartDeliveryBadgeText: string;
  cartDrawerSubtotalLabel: string;
  preferredCourierIds?: string[];
  categoryOverrides?: Record<string, CategoryShippingOverride>;
}

export const DEFAULT_STOREFRONT_SHIPPING_DISPLAY: StorefrontShippingDisplayConfig = {
  pinCheckerEnabled: true,
  pinCheckerTitle: 'Fast & Secure Delivery (National & International) & COD Check',
  pinCheckerSublabel: 'Auto-sorted by Most Affordable Courier Rate',
  pinCheckerPlaceholder: 'Enter 6-digit PIN / Postal Code (e.g. 110001)',
  pinCheckerButtonText: 'Check',
  autoSelectMostAffordable: true,
  trustPromise1: 'Fast & Secure Shipping — National & International',
  trustPromise2: 'Multiple Secure Gateways & Cash on Delivery',
  trustPromise3: 'Quality Checked & Authenticity Verified',
  trustPromise4: 'Protected Cushion-Grade Archival Packaging',
  homeTrustShippingTitle: 'Fast & Secure Shipping',
  homeTrustShippingSubtitle: 'National & international tracked courier dispatch',
  cartDeliveryBadgeText: 'Fast & Secure National & International Delivery',
  cartDrawerSubtotalLabel: 'Subtotal (Fast & Secure Shipping — National & International)',
  preferredCourierIds: [],
  categoryOverrides: {},
};

export interface StorefrontFeaturesConfig {
  freeShippingBarEnabled: boolean;
  freeShippingThresholdInr: number;
  wishlistEnabled: boolean;
  recentlyViewedEnabled: boolean;
  stickyAddToCartEnabled: boolean;
  shareButtonEnabled: boolean;
}

export const DEFAULT_STOREFRONT_FEATURES: StorefrontFeaturesConfig = {
  freeShippingBarEnabled: true,
  freeShippingThresholdInr: 999,
  wishlistEnabled: true,
  recentlyViewedEnabled: true,
  stickyAddToCartEnabled: true,
  shareButtonEnabled: true,
};

export interface StoreSettings {
  websiteName: string;
  websiteTagline: string;
  siteUrl?: string;
  seo?: SeoSuiteConfig;
  loginPanels?: LoginPanelsConfig;
  cartPageConfig?: CartPageConfig;
  checkoutPageConfig?: CheckoutPageConfig;
  headerPreset?: EcommerceMenuPresetId;
  menuStyleId?: number; // 1..100
  sideMenuStyleId?: number; // 1..100
  desktopSideMenuEnabled?: boolean;
  desktopSideMenuPosition?: 'left' | 'right';
  storeThemePresetId?: number; // 1..500
  frontPageDesign?: FrontPageDesignConfig;
  ajaxSearchStyleId?: number; // 1..100
  ajaxSearchDesktopPlacement?: AjaxSearchPlacement;
  ajaxSearchMobilePlacement?: AjaxSearchPlacement;
  cartWidgetStyleId?: number; // 1..100
  cartDesktopPlacement?: CartWidgetPlacement;
  cartMobilePlacement?: CartWidgetPlacement;
  buttonStyleId?: number; // 1..200
  buttonColors?: ButtonCustomColorsConfig;
  categoryPageStyleId?: number; // 1..200
  categoryPageConfig?: CategoryPageConfig;
  productPageStyleId?: number; // 1..100
  productReviewStyleId?: number; // 1..100
  productDescriptionStyleId?: number; // 1..100
  productPageColors?: ProductPageColorOverrideConfig;
  productDescriptionColors?: ProductDescriptionColorsConfig;
  cartColors?: CartCustomColorsConfig;
  logoColors?: LogoCustomColorsConfig;
  typographySizes?: TypographySizesConfig;
  upiDirectConfig?: UpiDirectConfig;
  mediaLibrary?: MediaAssetItem[];
  mediaTrash?: MediaTrashItem[];
  savedSizeCharts?: SavedSizeChartEntry[];
  savedProductSpecTemplates?: SavedProductSpecTemplate[];
  customShortcodes?: CustomShortcodeItem[];
  contactPageStyleId?: number; // 1..100
  contactPageConfig?: ContactPageConfig;
  defaultPageStyleId?: number; // 1..100
  defaultPostStyleId?: number; // 1..100
  globalShowAddToCart?: boolean;
  globalShowBuyNow?: boolean;
  storefrontFeatures?: StorefrontFeaturesConfig;
  theme?: ThemeTypographyAndColorConfig;
  geolocationEnabled: boolean;
  hideOutOfStock: boolean;
  currency: CurrencyConfig;
  gateways: GatewaySetting[];
  shiprocket: ShiprocketConfig;
  shippingMethods?: ShippingMethodOption[];
  courierPartners?: CourierPartnerConfig[];
  storefrontShipping?: StorefrontShippingDisplayConfig;
  email: EmailConfig;
  sms?: SmsConfig;
  auth: AuthSecurityConfig;
  homepage: HomepageContent;
  menu: MenuItemConfig[];
  reviews: ReviewsSettingsConfig;
  shippingZones: ShippingZone[];
  shippingClasses: ShippingClassRule[];
  tax: TaxSettingsConfig;
  invoice: InvoiceSettingsConfig;
  marketing: MarketingIntegrationsConfig;
  multiSeller?: MultiSellerConfig;
}

export interface ProductVariant {
  id: string;
  label: string;
  priceDelta: number;
  sku?: string;
  stock?: number;
  weightKg?: number;
  colorCode?: string;
  imageUrl?: string;
  galleryUrls?: string[];
  attributes?: Record<string, string>;
  enabled?: boolean;
}

export interface AttributeOptionTerm {
  label: string;
  colorCode?: string;
  imageUrl?: string;
  galleryUrls?: string[];
  priceDelta?: number;
}

export interface ProductAttribute {
  name: string;
  options: string[];
  terms?: AttributeOptionTerm[];
  usedForVariations?: boolean;
  visibleInSpecs?: boolean;
  displayStyle?: 'dropdown' | 'swatch_dropdown' | 'buttons';
  sizeChart?: ProductSizeChart;
}

export interface ProductOfferConfig {
  id: string;
  offerProductId: string;
  isFree: boolean;
  offerPriceInr: number;
  currencyPrices?: Partial<Record<CurrencyCode, number>>;
  prepaidOnly?: boolean;
  label?: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  customPermalink?: string;
  sku: string;
  category: string;
  tags?: string[];
  attributes?: ProductAttribute[];
  productType?: ProductType;
  groupedProductIds?: string[];
  externalUrl?: string;
  externalButtonText?: string;
  digitalFileUrl?: string;
  downloadLimit?: number;
  downloadExpiryDays?: number;
  regularPrice: number;
  salePrice: number;
  stock: number;
  lowStockThreshold?: number;
  outOfStockThreshold?: number;
  backorderMode?: BackorderMode;
  weightKg?: number;
  shippingClass?: string;
  taxClass?: string;
  taxMode?: TaxMode;
  upsellProductIds?: string[];
  crossSellProductIds?: string[];
  seoMetaTitle?: string;
  seoMetaDescription?: string;
  seoFocusKeyword?: string;
  origin: string;
  weightOrSize: string;
  badge: string;
  shortDescription: string;
  description: string;
  ritualNote: string;
  imageUrl: string;
  imageMotion?: ImageMotionConfig;
  galleryUrls: string[];
  floatingIcons?: ProductFloatingIconsConfig;
  variants: ProductVariant[];
  prepaidBonusEligible?: boolean;
  productOffers?: ProductOfferConfig[];
  featured: boolean;
  countdownEnabled?: boolean;
  countdownLabel?: string;
  countdownEndsAt?: string;
  shiprocketSync?: {
    enabled: boolean;
    shiprocketProductId?: string;
    hsnCode?: string;
    lengthCm?: number;
    breadthCm?: number;
    heightCm?: number;
    lastSyncedAt?: string;
    syncStatus?: 'not_synced' | 'synced' | 'queued';
  };
  sizeChartId?: string;
  sizeChart?: ProductSizeChart;
  specTemplateId?: string;
  customSpecs?: ProductCustomSpecItem[];
  customTabs?: ProductCustomTabItem[];
  productTabsConfig?: ProductTabsConfig;
  showAddToCartOverride?: ProductCtaOverride;
  showBuyNowOverride?: ProductCtaOverride;
  productPageStyleId?: number;
  productReviewStyleId?: number;
  productDescriptionStyleId?: number;
  vendorId?: string;
  vendorName?: string;
  vendorApprovalStatus?: 'approved' | 'pending' | 'rejected';
  sharedMasterProductId?: string;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
  selectedOptions?: Record<string, string>;
  customVariantLabel?: string;
}

export type PaymentMethod = 'prepaid' | 'cod';
export type OrderStatus =
  | 'pending'
  | 'on_hold'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded'
  | 'partial_refund'
  | 'failed';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending Payment',
  on_hold: 'On Hold',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
  partial_refund: 'Partial Refund',
  failed: 'Failed',
};

export interface OrderLineItem {
  productId: string;
  productName: string;
  sku: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  taxAmount?: number;
  taxRatePercent?: number;
  taxMode?: TaxMode;
  imageUrl: string;
  isFreeGift?: boolean;
  digitalFileUrl?: string;
}

export interface DigitalDownloadGrant {
  id: string;
  token: string;
  productId: string;
  productName: string;
  downloadsUsed: number;
  downloadLimit: number;
  expiresAt: string;
}

export interface ShipmentInfo {
  provider: string;
  carrierId?: string;
  shipmentId: string;
  awbCode: string;
  courierName: string;
  estimatedDays: string;
  trackingUrl: string;
  status: 'scheduled' | 'in_transit' | 'delivered';
  syncedWithLiveApi: boolean;
  lastSyncedAt?: string;
  lastSyncSummary?: string;
  updatedAt?: string;
}

export interface OrderNote {
  id: string;
  author: string;
  message: string;
  visibility: 'private' | 'customer';
  eventType?: string;
  createdAt: string;
}

export interface OrderRefund {
  id: string;
  amount: number;
  reason: string;
  createdBy: string;
  createdAt: string;
}

export interface ReviewTokenMeta {
  firstClickedAt?: string;
  clickCount: number;
  reviewSubmitted: boolean;
  submittedAt?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  country?: string;
  pinCode: string;
  gotraNote: string;
  billingSameAsShipping?: boolean;
  billingAddress?: Record<string, string>;
  customShippingFields?: Record<string, string>;
  paymentMethod: PaymentMethod;
  paymentGatewayId: IndianGatewayId;
  paymentGatewayName: string;
  paymentRef?: string;
  upiAppUsed?: string;
  upiTransactionId?: string;
  paymentVerificationStatus?: 'pending_verification' | 'verified' | 'rejected';
  displayCurrency: CurrencyCode;
  items: OrderLineItem[];
  subtotal: number;
  savings: number;
  couponCode?: string;
  couponDiscount?: number;
  shippingFee: number;
  shippingZoneName?: string;
  shippingMethodId?: string;
  shippingMethodName?: string;
  taxAmount?: number;
  taxBreakdownLabel?: string;
  totalAmount: number;
  refundedAmount?: number;
  refunds?: OrderRefund[];
  notes?: OrderNote[];
  downloadGrants?: DigitalDownloadGrant[];
  deliveredAt?: string;
  reviewVerificationToken?: string;
  reviewVerificationSentAt?: string;
  reviewTokenMeta?: ReviewTokenMeta;
  vendorSplits?: OrderVendorSplit[];
  platformCommissionTotal?: number;
  source?: 'storefront' | 'manual' | 'csv_import';
  shipment?: ShipmentInfo;
  status: OrderStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface CustomerAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pinCode: string;
  isDefault?: boolean;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  authProvider?: 'email' | OAuthProviderId | 'guest_auto';
  totpEnabled?: boolean;
  disabled?: boolean;
  savedAddresses?: CustomerAddress[];
  lastLoginAt?: string;
  createdAt: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  emailStatus: string;
  createdAt: string;
}

export interface ProductNotificationSubscriber {
  id: string;
  email: string;
  productId: string;
  productName: string;
  type: 'restock' | 'new_arrival';
  createdAt: string;
  notifiedAt?: string;
}

export interface EmailDispatchLog {
  id: string;
  to: string;
  subject: string;
  type:
    | 'order_confirmation'
    | 'shipping_update'
    | 'order_status_manual'
    | 'custom_email'
    | 'upi_update'
    | 'product_alert'
    | 'contact'
    | 'password_reset'
    | 'review_verification'
    | 'refund'
    | 'admin_alert'
    | 'manual_order_edit'
    | 'seller_payout'
    | 'seller_alert'
    | 'test';
  status: 'sent' | 'queued_preview' | 'failed';
  detail: string;
  createdAt: string;
}

export interface CourierEstimate {
  courierName: string;
  estimatedDays: string;
  etdDate: string;
  rateInr: number;
  codAvailable: boolean;
  liveShiprocket: boolean;
  recommended?: boolean;
  region?: 'india' | 'global';
  carrierId?: string;
}

export interface AdminAuthStatus {
  mode: 'env' | 'bootstrap' | 'demo' | 'configured';
  initialized: boolean;
  hasEmail: boolean;
  demoActive?: boolean;
  googleEnabled?: boolean;
  googleConfigured?: boolean;
  microsoftEnabled?: boolean;
  microsoftConfigured?: boolean;
  enabledProviders?: Partial<Record<OAuthProviderId, boolean>>;
  configuredProviders?: Partial<Record<OAuthProviderId, boolean>>;
  portalPaths?: PortalPathsConfig;
  allowAdminSso?: boolean;
  authenticatorEnabled?: boolean;
  totpEnabled?: boolean;
}

export interface PhpFileEntry {
  filename: string;
  description: string;
  content: string;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDirectCurrency(
  amount: number,
  currency: CurrencyCode,
  decimals?: number,
): string {
  const meta = CURRENCY_META[currency] || CURRENCY_META.INR;
  const digits = typeof decimals === 'number' ? decimals : currency === 'INR' ? 0 : 2;
  return new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(amount);
}

export function formatCurrency(
  amountInINR: number,
  currency: CurrencyCode,
  rates: Record<CurrencyCode, number>,
  decimals?: number,
): string {
  const rate = rates[currency] ?? 1;
  const converted = amountInINR * rate;
  return formatDirectCurrency(converted, currency, decimals);
}

export function resolveProductOfferPriceInr(
  offer: ProductOfferConfig,
  offerProduct: Pick<Product, 'salePrice'> | undefined,
  currency: CurrencyCode,
  rates: Record<CurrencyCode, number>,
): number {
  if (offer.isFree) return 0;
  const exactInActiveCurrency = offer.currencyPrices?.[currency];
  if (typeof exactInActiveCurrency === 'number' && Number.isFinite(exactInActiveCurrency)) {
    const rate = rates[currency] ?? 1;
    if (currency === 'INR' || rate <= 0) return Math.max(0, exactInActiveCurrency);
    return Math.max(0, Math.round((exactInActiveCurrency / rate) * 100) / 100);
  }
  if (
    offer.currencyPrices &&
    typeof offer.currencyPrices.INR === 'number' &&
    Number.isFinite(offer.currencyPrices.INR)
  ) {
    return Math.max(0, offer.currencyPrices.INR);
  }
  if (typeof offer.offerPriceInr === 'number' && Number.isFinite(offer.offerPriceInr)) {
    return Math.max(0, offer.offerPriceInr);
  }
  return Math.max(0, offerProduct?.salePrice || 0);
}

export function resolveProductOfferDisplay(
  offer: ProductOfferConfig,
  offerProduct: Pick<Product, 'salePrice'> | undefined,
  currency: CurrencyCode,
  rates: Record<CurrencyCode, number>,
): {
  isFree: boolean;
  unitInr: number;
  formattedOfferPrice: string;
  formattedOriginalPrice: string;
} {
  const origInr = Math.max(0, offerProduct?.salePrice || 0);
  const formattedOriginalPrice = formatCurrency(origInr, currency, rates);
  if (offer.isFree) {
    return {
      isFree: true,
      unitInr: 0,
      formattedOfferPrice: 'FREE',
      formattedOriginalPrice,
    };
  }
  const exactVal = offer.currencyPrices?.[currency];
  if (typeof exactVal === 'number' && Number.isFinite(exactVal)) {
    return {
      isFree: false,
      unitInr: resolveProductOfferPriceInr(offer, offerProduct, currency, rates),
      formattedOfferPrice: formatDirectCurrency(Math.max(0, exactVal), currency),
      formattedOriginalPrice,
    };
  }
  const inrFallback = resolveProductOfferPriceInr(offer, offerProduct, 'INR', rates);
  return {
    isFree: false,
    unitInr: inrFallback,
    formattedOfferPrice: formatCurrency(inrFallback, currency, rates),
    formattedOriginalPrice,
  };
}

export function getDiscountPercent(regularPrice: number, salePrice: number): number {
  if (!regularPrice || salePrice >= regularPrice || salePrice <= 0) return 0;
  return Math.round(((regularPrice - salePrice) / regularPrice) * 100);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export interface SeoSuiteConfig {
  defaultMetaTitle?: string;
  defaultMetaDescription?: string;
  defaultKeywords?: string;
  ogImageUrl?: string;
  twitterHandle?: string;
  organizationName?: string;
  organizationLogoUrl?: string;
  googleVerification?: string;
  bingVerification?: string;
  yahooVerification?: string;
  yandexVerification?: string;
  autoSubmitNewLinks?: boolean;
  indexNowKey?: string;
  indexNowEndpoints?: {
    bing: boolean;
    yandex: boolean;
    indexNowOrg: boolean;
  };
  autoRepairBrokenLinks?: boolean;
  autoRemoveBrokenLinks24h?: boolean;
  robotsCustomRules?: string;
  robotsAllowAiCrawlers?: boolean;
  enableStructuredData?: boolean;
  enableHreflang?: boolean;
  lastSitemapGeneratedAt?: string;
  lastRobotsGeneratedAt?: string;
  lastBrokenLinkScanAt?: string;
  lastAutoCleanAt?: string;
}

export interface SeoSubmissionEngineResult {
  engine: string;
  status: number | null;
  ok: boolean;
  detail: string;
}

export interface SeoSubmissionLog {
  id: string;
  url: string;
  urlCount: number;
  action: 'new' | 'update' | 'delete' | 'manual_batch' | 'sitemap_ping';
  engines: SeoSubmissionEngineResult[];
  createdAt: string;
}

export interface BrokenLinkIssue {
  id: string;
  url: string;
  sourceType:
    | 'menu'
    | 'submenu'
    | 'category'
    | 'product_image'
    | 'product_gallery'
    | 'product_desc_link'
    | 'page_content_link'
    | 'product_external'
    | 'cms_image';
  sourceId: string;
  sourceLabel: string;
  reason: string;
  statusCode: number | null;
  severity: 'critical' | 'warning';
  suggestedRepair?: string | null;
  firstDetectedAt: string;
  lastCheckedAt: string;
  status: 'broken' | 'repaired' | 'removed';
}

export interface SeoAuditChecklistItem {
  id: string;
  label: string;
  passed: boolean;
  severity: 'high' | 'medium' | 'low';
  recommendation: string;
  engines: Array<'Google' | 'Bing' | 'Yahoo' | 'Yandex'>;
}

export interface SeoAuditReport {
  generatedAt: string;
  baseUrl: string;
  overallScore: number;
  engineScores: {
    google: number;
    bing: number;
    yahoo: number;
    yandex: number;
  };
  counts: {
    sitemapUrls: number;
    publishedProducts: number;
    publishedPages: number;
    activeBrokenLinks: number;
    repairedLinksTotal: number;
    removedLinksTotal: number;
    totalSubmissions: number;
  };
  checklist: SeoAuditChecklistItem[];
  productIssues: Array<{
    productId: string;
    name: string;
    slug: string;
    score: number;
    issues: string[];
  }>;
  lastSitemapGeneratedAt: string | null;
  lastRobotsGeneratedAt: string | null;
  lastBrokenLinkScanAt: string | null;
  lastAutoCleanAt: string | null;
}

