export type ProductStatus = 'published' | 'draft';
export type ProductType = 'simple' | 'grouped' | 'variable' | 'external' | 'virtual' | 'downloadable';
export type BackorderMode = 'deny' | 'notify' | 'allow';
export type TaxMode =
  | 'exclusive'
  | 'inclusive'
  | 'exclusive_after_coupon'
  | 'exclusive_after_shipping'
  | 'inclusive_after_coupon'
  | 'inclusive_after_shipping';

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

export interface ShiprocketConfig {
  enabled: boolean;
  pickupLocation: string;
  originPinCode: string;
  defaultWeightKg: number;
  liveRatesEnabled?: boolean;
  localPickupEnabled?: boolean;
  localPickupAddress?: string;
}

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
}

export interface EmailConfig {
  enabled: boolean;
  fromName: string;
  fromEmail: string;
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
}

export type BannerMediaType = 'image' | 'video';

export interface BannerBlock {
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetCategory: string;
  mediaType?: BannerMediaType;
  imageUrl: string;
  videoUrl?: string;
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
}

export interface CategoryHighlight {
  id: string;
  name: string;
  slug: string;
  subtitle: string;
  imageUrl: string;
  showOnHome: boolean;
  countdownEnabled?: boolean;
  countdownLabel?: string;
  countdownEndsAt?: string;
  splitLeftBanner?: BannerBlock;
  splitRightBanner?: BannerBlock;
  fullBanner?: BannerBlock;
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
  | 'sun';

export interface MenuSubItemConfig {
  id: string;
  label: string;
  linkType: MenuLinkType;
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
  eyebrow: string;
  title: string;
  body: string;
  secondaryBody: string;
  founderNote: string;
  mediaType?: BannerMediaType;
  imageUrl: string;
  videoUrl?: string;
}

export interface TestimonialItem {
  id: string;
  customerName: string;
  locationRole: string;
  productPurchased: string;
  quote: string;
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
  businessName: string;
  rating: number;
  totalReviews: number;
  googleProfileUrl: string;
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

export interface HomepageContent {
  brandLogoUrl?: string;
  festivalBackdrop?: FestivalBackdropConfig;
  pageCountdown?: PageCountdownConfig;
  summerBanner: SummerBannerConfig;
  allSplitLeftBanner: BannerBlock;
  allSplitRightBanner: BannerBlock;
  categories: CategoryHighlight[];
  storyBanner: StoryBannerConfig;
  testimonials: TestimonialItem[];
  googleReviews?: GoogleReviewsConfig;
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

export interface AuthSecurityConfig {
  googleLoginEnabled: boolean;
  microsoftLoginEnabled: boolean;
  allowAdminSso: boolean;
  allowedAdminEmails: string[];
  authenticatorAppEnabled: boolean;
  requireAuthenticatorForAdmin: boolean;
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

export interface InvoiceSettingsConfig {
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
  heading?: string;
  text?: string;
  mediaUrl?: string;
  caption?: string;
}

export interface CmsPostPage {
  id: string;
  title: string;
  slug: string;
  type: 'post' | 'page';
  status: 'published' | 'draft';
  excerpt: string;
  content: string;
  featuredImageUrl: string;
  videoUrl: string;
  blocks: CmsContentBlock[];
  seoTitle: string;
  seoDescription: string;
  appSyncEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  websiteName: string;
  websiteTagline: string;
  geolocationEnabled: boolean;
  hideOutOfStock: boolean;
  currency: CurrencyConfig;
  gateways: GatewaySetting[];
  shiprocket: ShiprocketConfig;
  email: EmailConfig;
  auth: AuthSecurityConfig;
  homepage: HomepageContent;
  menu: MenuItemConfig[];
  reviews: ReviewsSettingsConfig;
  shippingZones: ShippingZone[];
  shippingClasses: ShippingClassRule[];
  tax: TaxSettingsConfig;
  invoice: InvoiceSettingsConfig;
  marketing: MarketingIntegrationsConfig;
}

export interface ProductVariant {
  id: string;
  label: string;
  priceDelta: number;
  sku?: string;
  stock?: number;
  weightKg?: number;
  imageUrl?: string;
  galleryUrls?: string[];
  attributes?: Record<string, string>;
}

export interface ProductAttribute {
  name: string;
  options: string[];
}

export interface Product {
  id: string;
  name: string;
  slug: string;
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
  galleryUrls: string[];
  variants: ProductVariant[];
  prepaidBonusEligible: boolean;
  featured: boolean;
  countdownEnabled?: boolean;
  countdownLabel?: string;
  countdownEndsAt?: string;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export type PaymentMethod = 'prepaid' | 'cod';
export type OrderStatus = 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded' | 'failed';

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
  shipmentId: string;
  awbCode: string;
  courierName: string;
  estimatedDays: string;
  trackingUrl: string;
  status: 'scheduled' | 'in_transit' | 'delivered';
  syncedWithLiveApi: boolean;
}

export interface OrderNote {
  id: string;
  author: string;
  message: string;
  visibility: 'private' | 'customer';
  createdAt: string;
}

export interface OrderRefund {
  id: string;
  amount: number;
  reason: string;
  createdBy: string;
  createdAt: string;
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
  paymentMethod: PaymentMethod;
  paymentGatewayId: IndianGatewayId;
  paymentGatewayName: string;
  paymentRef?: string;
  displayCurrency: CurrencyCode;
  items: OrderLineItem[];
  subtotal: number;
  savings: number;
  couponCode?: string;
  couponDiscount?: number;
  shippingFee: number;
  shippingZoneName?: string;
  taxAmount?: number;
  taxBreakdownLabel?: string;
  totalAmount: number;
  refundedAmount?: number;
  refunds?: OrderRefund[];
  notes?: OrderNote[];
  downloadGrants?: DigitalDownloadGrant[];
  reviewVerificationToken?: string;
  reviewVerificationSentAt?: string;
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
  authProvider?: 'email' | 'google' | 'microsoft' | 'guest_auto';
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
    | 'product_alert'
    | 'contact'
    | 'password_reset'
    | 'review_verification'
    | 'refund'
    | 'admin_alert'
    | 'manual_order_edit'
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
}

export interface AdminAuthStatus {
  mode: 'env' | 'bootstrap' | 'configured';
  initialized: boolean;
  hasEmail: boolean;
  googleEnabled?: boolean;
  googleConfigured?: boolean;
  microsoftEnabled?: boolean;
  microsoftConfigured?: boolean;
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

export function formatCurrency(
  amountInINR: number,
  currency: CurrencyCode,
  rates: Record<CurrencyCode, number>,
  decimals?: number,
): string {
  const rate = rates[currency] ?? 1;
  const converted = amountInINR * rate;
  const meta = CURRENCY_META[currency] || CURRENCY_META.INR;
  const digits = typeof decimals === 'number' ? decimals : currency === 'INR' ? 0 : 2;
  return new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(converted);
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
