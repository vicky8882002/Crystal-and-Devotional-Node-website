export type ProductStatus = 'published' | 'draft';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export interface CurrencyConfig {
  defaultCurrency: CurrencyCode;
  enabledCurrencies?: CurrencyCode[];
  rates: Record<CurrencyCode, number>;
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

export interface StoreSettings {
  storeName?: string;
  brandLogoUrl?: string;
  reviewsEnabled?: boolean;
  currency: CurrencyConfig;
  gateways: GatewaySetting[];
  shiprocket: ShiprocketConfig;
  email: EmailConfig;
  auth: AuthSecurityConfig;
  homepage: HomepageContent;
  menu: MenuItemConfig[];
}

export type AdminRole = 'Super Admin' | 'Catalog Manager' | 'Order Fulfillment' | 'Support';

export interface AdminUserAccount {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  totpEnabled?: boolean;
  createdAt: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  customerName: string;
  customerEmail?: string;
  rating: number;
  title: string;
  comment: string;
  verifiedDevotee?: boolean;
  createdAt: string;
}

export interface ManualOrderInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  paymentMethod: PaymentMethod;
  paymentGatewayId: IndianGatewayId;
  paymentStatus: 'paid' | 'pending' | 'cod_confirmed';
  notes?: string;
  displayCurrency: CurrencyCode;
  items: Array<{productId: string; variantId?: string; quantity: number}>;
}

export interface ProductVariant {
  id: string;
  label: string;
  priceDelta: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  category: string;
  regularPrice: number;
  salePrice: number;
  stock: number;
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
  rating?: number;
  reviewCount?: number;
  reviews?: ProductReview[];
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export type PaymentMethod = 'prepaid' | 'cod';
export type OrderStatus = 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface OrderLineItem {
  productId: string;
  productName: string;
  sku: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  imageUrl: string;
  isFreeGift?: boolean;
}

export interface ShipmentInfo {
  provider: 'Shiprocket';
  shipmentId: string;
  awbCode: string;
  courierName: string;
  estimatedDays: string;
  trackingUrl: string;
  status: 'scheduled' | 'in_transit' | 'delivered';
  syncedWithLiveApi: boolean;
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
  shippingFee: number;
  totalAmount: number;
  shipment?: ShipmentInfo;
  status: OrderStatus;
  createdAt: string;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  authProvider?: 'email' | 'google' | 'microsoft';
  totpEnabled?: boolean;
  disabled?: boolean;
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
  type: 'order_confirmation' | 'shipping_update' | 'product_alert' | 'contact' | 'password_reset' | 'test';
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
): string {
  const rate = rates[currency] ?? 1;
  const converted = amountInINR * rate;
  const meta = CURRENCY_META[currency] || CURRENCY_META.INR;
  return new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: currency === 'INR' ? 0 : 2,
    maximumFractionDigits: currency === 'INR' ? 0 : 2,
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
