import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import compression from 'compression';
import dotenv from 'dotenv';
import express, {type NextFunction, type Request, type Response} from 'express';
import JSZip from 'jszip';
import nodemailer from 'nodemailer';
import QRCode from 'qrcode';
import {createServer as createViteServer} from 'vite';
import {
  createImageOptimizerHandler,
  purgeAllImageCache,
  purgeCachedVariantsForSource,
} from './server/imageOptimizer.ts';
import {
  DEFAULT_CATEGORY_PAGE_CONFIG,
  DEFAULT_COURIER_PARTNERS,
  DEFAULT_CURRENCY_CONFIG,
  DEFAULT_FRONT_PAGE_DESIGN,
  DEFAULT_SHIPPING_METHODS,
  DEFAULT_STOREFRONT_FEATURES,
  DEFAULT_STOREFRONT_SHIPPING_DISPLAY,
  DEFAULT_UPI_DIRECT_CONFIG,
  ORDER_STATUS_LABELS,
  isValidTaxMode,
  type ActiveFestivalTheme,
  type AdminRole,
  type AuthSecurityConfig,
  type StorefrontFeaturesConfig,
  type BannerBlock,
  type ButtonCustomColorsConfig,
  type CartCustomColorsConfig,
  type CartItem,
  type CategoryBannerLayout,
  type CategoryBannerRow,
  type CategoryHighlight,
  type CategoryPageConfig,
  type CategoryPageMobileCtaLayout,
  type CategoryPageMobileDensity,
  type CategoryPageMobileFilterLayout,
  type CategoryShippingOverride,
  type CmsPostPage,
  type ContactFaqItem,
  type ContactInquiry,
  type ContactPageConfig,
  type Coupon,
  type CourierEstimate,
  type CourierPartnerConfig,
  type CurrencyCode,
  type CustomerProfile,
  type DigitalDownloadGrant,
  type EmailDispatchLog,
  type FestivalRuntimeInfo,
  type FestivalThemeKey,
  type FrontPageCardStyleMode,
  type FrontPageCategoryNavMode,
  type FrontPageDesignConfig,
  type FrontPageHeroLayoutMode,
  type FrontPageLayoutArchitecture,
  type FrontPageShowcaseBandMode,
  type GatewaySetting,
  type GoogleReviewsConfig,
  type HomepageContent,
  type IndianGatewayId,
  type LogoCustomColorsConfig,
  type MediaAssetItem,
  type MediaTrashItem,
  type MenuIconKey,
  type MenuItemConfig,
  type MenuItemKind,
  type MenuLinkType,
  type MenuSubItemConfig,
  type Order,
  type OrderLineItem,
  type OrderStatus,
  type OtpEmailTemplate,
  type PageCountdownConfig,
  type PaymentMethod,
  type PerButtonColorSpec,
  type Product,
  type ProductDescriptionColorsConfig,
  type ProductNotificationSubscriber,
  type ProductOfferConfig,
  type ProductPageColorOverrideConfig,
  type ProductQuestion,
  type ProductReview,
  type ProductStatus,
  type ProductVariant,
  type ProductCtaOverride,
  type ProductCustomSpecItem,
  type ProductCustomTabItem,
  type ProductSizeChart,
  type SavedProductSpecTemplate,
  type SavedSizeChartEntry,
  type SellerReview,
  type SeoSuiteConfig,
  type SizeChartPresetKey,
  type ShippingMethodOption,
  type StoreSettings,
  type StorefrontShippingDisplayConfig,
  type StoryBannerConfig,
  type StoryBannerItem,
  type ThemeTypographyAndColorConfig,
  type TypographySizesConfig,
  type UpiDirectConfig,
  type VendorProfile,
  type WebhookConfig,
  type WebhookDeliveryLog,
  type AjaxSearchPlacement,
  type CartWidgetPlacement,
} from './src/lib/storeTypes.ts';
import {DEFAULT_CONTACT_PAGE_CONFIG} from './src/lib/contactAndPagePresets100.ts';
import {sanitizeCustomShortcodes} from './src/lib/shortcodesCatalog.ts';
import {
  DEFAULT_SMS_CONFIG,
  renderSmsTemplate,
  sanitizeSmsConfig,
  type SmsDispatchLog,
  type SmsTriggerKey,
} from './src/lib/smsProviders.ts';
import {
  dispatchSms,
  getSmsEnvStatusMap,
  sendOrderSms,
} from './server/smsDispatcher.ts';
import {makeDefaultPromoTemplates} from './src/lib/promoCampaigns.ts';
import {registerPromoRoutes} from './server/promoRoutes.ts';
import {
  calculateCartTotals,
  validateAntiSpamPhone,
  validateEmailFormat,
} from './src/lib/validationAndPricing.ts';
import {
  DEFAULT_BRAND_LOGO_STYLE,
  DEFAULT_BUTTON_COLORS_CONFIG,
  DEFAULT_CART_COLORS_CONFIG,
  DEFAULT_FOOTER_BUILDER,
  DEFAULT_LAYOUT_SPACING,
  DEFAULT_LOGO_COLORS_CONFIG,
  DEFAULT_MULTI_SELLER_CONFIG,
  DEFAULT_PRODUCT_DESC_COLORS_CONFIG,
  DEFAULT_PRODUCT_PAGE_COLORS_CONFIG,
  DEFAULT_THEME_CONFIG,
  DEFAULT_TOP_HEADER_CMS,
  DEFAULT_TYPOGRAPHY_SIZES_CONFIG,
  THEME_COLOR_OVERRIDE_KEYS,
} from './src/lib/themeAndBuilder.ts';
import {
  DEFAULT_EMAIL_LAYOUT_CONFIG,
  DEFAULT_EMAIL_TEMPLATES,
  sanitizeEmailLayoutConfig,
  type EmailTestScenarioId,
} from './src/lib/emailLayoutPresets.ts';
import {
  appendOrderNote,
  renderBrandedOrderEmail,
  renderTestEmailForScenario,
  type EmailAttachmentPayload,
} from './server/emailAndOrderHelpers.ts';
import {
  generateConfigurationGuideHtml,
  generateConfigurationManualPdfBuffer,
} from './server/configGuide.ts';
import {
  buildSeoAuditReport,
  collectSitemapEntries,
  formatSeoReportCsv,
  formatSeoReportHtml,
  generateIndexNowKey,
  generateRobotsTxt,
  generateSitemapXml,
  readBrokenLinksState,
  readSeoSubmissionLogs,
  removeBrokenLinks,
  repairBrokenLinks,
  sanitizeSeoSuiteConfig,
  scanBrokenLinks,
  submitUrlsToSearchEngines,
  writeSeoStaticFiles,
} from './server/seoAndLinkManager.ts';
import {generateSeamless360ImageBuffer} from './server/media360.ts';
import {
  sanitizeImageMotion,
  type ImageMotionConfig,
  type Media360Mode,
} from './src/lib/imageMotion.ts';
import {
  sanitizeLoginPanelsConfig,
  type LoginPanelsConfig,
} from './src/lib/loginPanelDesigns.ts';
import {
  sanitizeCartPageConfig,
  sanitizeCheckoutPageConfig,
  type CartPageConfig,
  type CheckoutPageConfig,
} from './src/lib/cartCheckoutThemes.ts';
import {
  deleteUploadedFileFromSqlite,
  getSqliteMeta,
  getUploadedFileFromSqlite,
  ingestExistingDiskUploadsIntoSqlite,
  initSqliteDatabase,
  isSafeStoredFilename,
  listUploadedFilesMetaFromSqlite,
  recoverCoreStateFromSqlite,
  restoreAllUploadedFilesToDisk,
  saveUploadedFileToSqlite,
  setSqliteMeta,
  syncDatabaseToSqlite,
} from './server/sqliteStore.ts';
import {
  ALL_BACKUP_RESTORE_SECTIONS,
  APP_SCHEMA_VERSION,
  applySelectiveBackupRestore,
  applySmartBackupRestore,
  bootstrapLocalFromExternalDbIfMissing,
  compareBackupWithLiveDatabase,
  createTimestampedBackupSnapshot,
  deleteUploadedFileFromExternalDbs,
  fetchSingleUploadedFileFromExternalDb,
  generateReadableCsvBackup,
  generateReadableJsonBackup,
  getConfiguredDbClient,
  getDbStatusSummary,
  getExternalDbEnvSummary,
  getPublicReplicationView,
  loadDbReplicationConfig,
  parseReadableBackupPayload,
  pullUploadedFilesFromTargetEngine,
  pushSnapshotToTargetEngine,
  readSafeBackupFile,
  resolveStoreDataDir,
  resolveStoreUploadsDir,
  runSafeDatabaseUpgradeAndSync,
  saveDbReplicationConfig,
  syncBetweenEngines,
  syncSnapshotToExternalDb,
  testExternalDbConnection,
  writeLatestReadableBackups,
  type BackupRestoreSectionKey,
  type BackupRestoreStrategy,
  type ExternalDbTargetConfig,
  type SupportedDbClient,
  type SyncEngineId,
} from './server/dbSyncAndBackup.ts';
import {
  registerExtendedRoutes,
  validateCouponForOrder,
  type AdminUserRecord,
  type ExtendedCustomerRecord,
  type ExtendedStoreDatabase,
} from './server/extendedRoutes.ts';
import {
  ADMIN_COOKIE_NAME,
  applyOrderVendorMetrics,
  clearAuthSessionCookie,
  CUSTOMER_COOKIE_NAME,
  extractBearerOrCookieToken,
  getSessionDurationMs,
  isCookieAuthMutationAllowed,
  registerVendorAndNewsletterRoutes,
  setAuthSessionCookie,
  VENDOR_COOKIE_NAME,
} from './server/vendorAndAuthHelpers.ts';
import {
  buildProviderAuthorizeUrl,
  createPkcePair,
  exchangeOAuthCodeForProfile,
  getAllProviderFlags,
  isProviderEnabled,
  isValidOAuthProvider,
  resolvePortalPaths,
  sanitizePortalPathSlug,
} from './server/oauthProviders.ts';
import {OAUTH_PROVIDER_META} from './src/lib/oauthMeta.ts';
import {
  getEmailProviderPreset,
  WORLDWIDE_EMAIL_PROVIDERS,
} from './src/lib/emailProviders.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const ROOT_DIR = process.cwd();
const DATA_DIR = resolveStoreDataDir(ROOT_DIR).dataDir;
const UPLOADS_RESOLUTION = resolveStoreUploadsDir(ROOT_DIR, DATA_DIR);
const UPLOADS_DIR = UPLOADS_RESOLUTION.uploadsDir;
const MEDIA_VAULT_DIR = UPLOADS_RESOLUTION.mediaVaultDir;
const LEGACY_UPLOADS_DIR = UPLOADS_RESOLUTION.legacyUploadsDir;
const ASSETS_IMAGES_DIR = path.resolve(ROOT_DIR, 'src/assets/images');
const TRASH_DIR = path.resolve(DATA_DIR, 'trash');
const PHP_EXPORT_DIR = path.resolve(ROOT_DIR, 'php-website');
const STORE_FILE = path.resolve(DATA_DIR, 'store.json');

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');
function getSessionSecret(): string {
  return process.env.SESSION_SECRET || EPHEMERAL_SESSION_SECRET;
}

const DEFAULT_DEMO_ADMIN_EMAIL = 'demo@demo.com';

interface AdminCredential {
  email?: string;
  name?: string;
  salt: string;
  hash: string;
  isDemo?: boolean;
  totpSecret?: string;
  pendingTotpSecret?: string;
  totpEnabled?: boolean;
  createdAt: string;
  updatedAt?: string;
}

function createDemoAdminCredential(): AdminCredential {
  const {salt, hash} = hashPassword('demo');
  return {
    email: DEFAULT_DEMO_ADMIN_EMAIL,
    name: 'Demo Setup Admin',
    salt,
    hash,
    isDemo: true,
    totpEnabled: false,
    createdAt: new Date().toISOString(),
  };
}

type CustomerRecord = ExtendedCustomerRecord;

interface ResetCodeRecord {
  email: string;
  role: 'admin' | 'customer';
  purpose?: 'password_reset' | 'totp_recovery';
  otpHash: string;
  attempts?: number;
  expiresAt: number;
}

type StoreDatabase = ExtendedStoreDatabase;

function makeDefaultCategoryBanners(
  name: string,
  leftImg: string,
  rightImg: string,
  fullImg: string,
): {splitLeftBanner: BannerBlock; splitRightBanner: BannerBlock; fullBanner: BannerBlock} {
  return {
    splitLeftBanner: {
      eyebrow: `${name} Showcase`,
      title: `Handcrafted ${name} Series`,
      subtitle: `Lab-verified authenticity and traditional craft in every ${name} piece.`,
      ctaLabel: `Explore ${name}`,
      targetCategory: name,
      imageUrl: leftImg,
    },
    splitRightBanner: {
      eyebrow: 'Complimentary Prepaid Gift',
      title: 'Free 5 Mukhi Nepali Rudraksha',
      subtitle: 'Automatically added on prepaid orders across all sacred categories.',
      ctaLabel: `Shop ${name}`,
      targetCategory: name,
      imageUrl: rightImg,
    },
    fullBanner: {
      eyebrow: `${name} Sanctum Feature`,
      title: `Bring Home Authentic ${name} for Daily Sadhana`,
      subtitle:
        'Each artifact ships in protective heirloom packaging with optional Kashi Prana-Pratishtha in your family Gotra.',
      ctaLabel: `Browse All ${name}`,
      targetCategory: name,
      imageUrl: fullImg,
    },
  };
}

const DEFAULT_GOOGLE_REVIEWS: GoogleReviewsConfig = {
  enabled: true,
  businessName: 'Advitya Sanatani Store — Kashi & Kumbakonam Sanctum',
  rating: 4.9,
  totalReviews: 1284,
  googleProfileUrl: 'https://www.google.com/maps',
  reviews: [
    {
      id: 'gr-1',
      reviewerName: 'Ananya Deshmukh',
      rating: 5,
      relativeTime: '2 weeks ago',
      reviewText:
        'Ordered the Nirakar Zero Mukhi Rudraksha with Temple Prana-Pratishtha. Arrived with official lab X-ray certificate and the complimentary 5 Mukhi Nepali bead.',
      verifiedPurchase: 'Nirakar Rudraksha',
    },
    {
      id: 'gr-2',
      reviewerName: 'Karthik Subramanian',
      rating: 5,
      relativeTime: '1 month ago',
      reviewText:
        'Exceptional solid brass Chola Ganesha idol from Kumbakonam. Heavy heirloom feel, fast insured delivery to Bengaluru, and courteous support.',
      verifiedPurchase: 'Chola Brass Ganesha',
    },
    {
      id: 'gr-3',
      reviewerName: 'Priya Chatterjee',
      rating: 5,
      relativeTime: '1 month ago',
      reviewText:
        'Authentic Sphatik Shivling and Karungali Malai 108 beads. Packaging is respectful and protective for home puja altars.',
      verifiedPurchase: 'Sphatik Shivling Set',
    },
    {
      id: 'gr-4',
      reviewerName: 'Vikramaditya Joshi',
      rating: 5,
      relativeTime: '3 weeks ago',
      reviewText:
        'Checked the 5 Mukhi Nepal Rudraksha under magnifying glass—sharp natural clefts and unbleached sheen. Insured express parcel reached Pune in 48 hours.',
      verifiedPurchase: '5 Mukhi Nepali Rudraksha',
    },
    {
      id: 'gr-5',
      reviewerName: 'Dr. Kavita Nambiar',
      rating: 5,
      relativeTime: '2 months ago',
      reviewText:
        'Bought the Karungali 108 Mala for daily morning sadhana. Real dense ebony heartwood with zero chemical dye transfer even after milk wash.',
      verifiedPurchase: 'Karungali Malai 108',
    },
    {
      id: 'gr-6',
      reviewerName: 'Sureshwar Iyer',
      rating: 5,
      relativeTime: '5 days ago',
      reviewText:
        'Genuine Kashi Sankalp performed in our family Gotra before dispatch. Everything from brass casket to X-ray report felt deeply devotional.',
      verifiedPurchase: 'Nirakar Zero Mukhi',
    },
  ],
};

const DEFAULT_PAGE_COUNTDOWN: PageCountdownConfig = {
  enabled: true,
  label: 'Sacred Sanctum & Free 5 Mukhi Prepaid Gift Offer Ends In',
  endsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
  pages: ['home', 'category', 'product', 'cart', 'track', 'about', 'contact', 'policies'],
};

const DEFAULT_HOMEPAGE_CONTENT: HomepageContent = {
  brandLogoUrl: '',
  brandLogoPreset: 'lotus',
  brandLogoStyle: DEFAULT_BRAND_LOGO_STYLE,
  layoutSpacing: DEFAULT_LAYOUT_SPACING,
  festivalBackdrop: {
    mode: 'auto',
    customMessage: '',
  },
  pageCountdown: DEFAULT_PAGE_COUNTDOWN,
  summerBanner: {
    enabled: true,
    eyebrow: 'Summer Sanctum Collection 2026',
    title: 'Cool Crystal Sphatik & Morning Jasmine Offerings',
    subtitle:
      'Handpicked Himalayan quartz Shivlings, breathable Rudraksha beads, and antique brass idols curated for serene summer morning worship.',
    ctaLabel: 'Explore Summer Collection',
    targetCategory: 'All',
    mediaType: 'image',
    imageUrl: '/src/assets/images/banner_summer_sanctum_1796473100604.jpg',
    videoUrl: '',
    sliderEnabled: false,
    sliderAutoplaySeconds: 5,
    slides: [],
  },
  allSplitLeftBanner: {
    eyebrow: 'Himalayan & Chola Classics',
    title: 'Certified Nepali Rudraksha & Japa Malas',
    subtitle: 'X-ray tested beads strung on natural crimson silk and raw ebony wood.',
    ctaLabel: 'Shop Rudraksha',
    targetCategory: 'Rudraksha',
    mediaType: 'image',
    imageUrl: '/src/assets/images/banner_rudraksha_japa_1796473734777.jpg',
    videoUrl: '',
  },
  allSplitRightBanner: {
    eyebrow: 'Kumbakonam Sanctum Castings',
    title: 'Lost-Wax Solid Antique Brass Idols',
    subtitle: 'Hand-sculpted Chola bronzes & brass murtis with warm temple patina.',
    ctaLabel: 'Shop Brass Idols',
    targetCategory: 'Brass Idols',
    mediaType: 'image',
    imageUrl: '/src/assets/images/banner_temple_brass_1796473734125.jpg',
    videoUrl: '',
  },
  categories: [
    {
      id: 'cat-rudraksha',
      name: 'Rudraksha',
      slug: 'rudraksha',
      subtitle: 'X-Ray Certified Nepali Beads',
      imageUrl: '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg',
      showOnHome: true,
      countdownEnabled: true,
      countdownLabel: 'Sacred Kartik & Winter Sanctum Offer',
      countdownEndsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      ...makeDefaultCategoryBanners(
        'Rudraksha',
        '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg',
        '/src/assets/images/product_five_mukhi_rudraksha_1796471960860.jpg',
        '/src/assets/images/hero_rudraksha_sanctum_1796471959526.jpg',
      ),
    },
    {
      id: 'cat-brass',
      name: 'Brass Idols',
      slug: 'brass-idols',
      subtitle: 'Kumbakonam Lost-Wax Statues',
      imageUrl: '/src/assets/images/product_brass_ganesha_1796471961255.jpg',
      showOnHome: true,
      countdownEnabled: true,
      countdownLabel: 'Limited Kumbakonam Foundry Batch Ends In',
      countdownEndsAt: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
      ...makeDefaultCategoryBanners(
        'Brass Idols',
        '/src/assets/images/product_brass_ganesha_1796471961255.jpg',
        '/src/assets/images/banner_heritage_story_1796473100165.jpg',
        '/src/assets/images/banner_temple_brass_1796473734125.jpg',
      ),
    },
    {
      id: 'cat-malas',
      name: 'Sacred Malas',
      slug: 'sacred-malas',
      subtitle: 'Natural Karungali & Japa Strands',
      imageUrl: '/src/assets/images/product_karungali_mala_1796471962038.jpg',
      showOnHome: true,
      countdownEnabled: true,
      countdownLabel: 'Japa Batch Blessing Offer Ends In',
      countdownEndsAt: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString(),
      ...makeDefaultCategoryBanners(
        'Sacred Malas',
        '/src/assets/images/product_karungali_mala_1796471962038.jpg',
        '/src/assets/images/banner_rudraksha_japa_1796473734777.jpg',
        '/src/assets/images/banner_summer_sanctum_1796473100604.jpg',
      ),
    },
    {
      id: 'cat-shivling',
      name: 'Shivlings & Yantras',
      slug: 'shivlings-yantras',
      subtitle: 'Pure Himalayan Quartz & Brass',
      imageUrl: '/src/assets/images/product_sphatik_shivling_1796471963545.jpg',
      showOnHome: true,
      countdownEnabled: true,
      countdownLabel: 'Abhishekam Sanctum Offer Ends In',
      countdownEndsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      ...makeDefaultCategoryBanners(
        'Shivlings & Yantras',
        '/src/assets/images/product_sphatik_shivling_1796471963545.jpg',
        '/src/assets/images/banner_sphatik_puja_1796473734080.jpg',
        '/src/assets/images/banner_sphatik_puja_1796473734080.jpg',
      ),
    },
  ],
  storyBanner: {
    eyebrow: 'Our Roots & Artisan Lineage',
    title: 'Forty Years of Sacred Brass & Himalayan Craftsmanship',
    body: 'Born from four decades of collaboration with master sthapatis in Kumbakonam and ethical Rudraksha growers in Nepal, Advitya Sanatani Store brings temple-grade authenticity directly into modern homes.',
    secondaryBody:
      'Every idol is hand-finished over days with natural antique patina, and every Rudraksha bead undergoes individual laboratory verification before optional Prana-Pratishtha puja.',
    founderNote: 'Curated with devotion by traditional artisans & Vedic scholars',
    mediaType: 'image',
    imageUrl: '/src/assets/images/banner_heritage_story_1796473100165.jpg',
    videoUrl: '',
  },
  testimonials: [
    {
      id: 'test-1',
      customerName: 'Raghavendra Kulkarni',
      locationRole: 'Architect · Pune, Maharashtra',
      productPurchased: 'Chola Heritage Antique Brass Ganesha Idol',
      quote:
        'The chisel work and solid weight of the 7-inch Ganesha idol look straight out of a centuries-old sanctum. Arrived via fast courier in double-cushioned wooden packaging.',
    },
    {
      id: 'test-2',
      customerName: 'Meenakshi Iyer',
      locationRole: 'Classical Vocalist · Chennai',
      productPurchased: 'Nirakar (Zero) Mukhi Rudraksha — Nepal',
      quote:
        'Received the lab certificate inside the velvet box along with the complimentary 5 Mukhi Nepali Rudraksha on my prepaid order. Truly authentic energy and warm guidance.',
    },
    {
      id: 'test-3',
      customerName: 'Siddharth Malhotra',
      locationRole: 'Founder · New Delhi',
      productPurchased: 'Pure Crystal Sphatik Shivling on Brass Yoni',
      quote:
        'Genuinely cool natural quartz with subtle mineral veils—not glass. The engraved brass Jaladhari fits cleanly and elevates our daily morning abhishekam.',
    },
    {
      id: 'test-4',
      customerName: 'Devika Rajagopal',
      locationRole: 'Yoga Acharya · Rishikesh',
      productPurchased: 'Authentic Karungali Malai (108 Beads)',
      quote:
        'Each 8 mm Karungali bead glides smoothly during Sandhya japa. You immediately feel the weight and natural warmth of real unpolished ebony heartwood.',
    },
    {
      id: 'test-5',
      customerName: 'Harshvardhan Tiwari',
      locationRole: 'Chartered Accountant · Jaipur',
      productPurchased: '5 Mukhi Nepali Rudraksha — Siddha Bead',
      quote:
        'Ordered 5 Mukhi beads with silver clasp for my parents. Timely email dispatch updates, neat wooden box presentation, and verified Nepali origin.',
    },
    {
      id: 'test-6',
      customerName: 'Nandini Deshpande',
      locationRole: 'Interior Designer · Mumbai',
      productPurchased: 'Chola Heritage Antique Brass Ganesha Idol',
      quote:
        'Placed the Chola Ganesha in our entrance niche—everyone asks which heritage gallery crafted it. True temple proportions and serene facial expression.',
    },
  ],
  googleReviews: DEFAULT_GOOGLE_REVIEWS,
};

const DEFAULT_MENU_ITEMS: MenuItemConfig[] = [
  {id: 'menu-home', label: 'Home', linkType: 'home', iconKey: 'home', enabled: true, children: []},
  {
    id: 'menu-all-categories',
    label: 'Sacred Collections',
    linkType: 'category',
    categorySlug: 'all',
    iconKey: 'grid',
    enabled: true,
    children: [
      {
        id: 'sub-all',
        label: 'All Sacred Offerings',
        linkType: 'category',
        categorySlug: 'all',
        iconKey: 'sparkles',
        enabled: true,
      },
      {
        id: 'sub-rudraksha',
        label: 'Nepali Rudraksha Beads',
        linkType: 'category',
        categorySlug: 'rudraksha',
        iconKey: 'lotus',
        enabled: true,
      },
      {
        id: 'sub-brass',
        label: 'Chola Brass Idols',
        linkType: 'category',
        categorySlug: 'brass-idols',
        iconKey: 'flame',
        enabled: true,
      },
      {
        id: 'sub-malas',
        label: 'Karungali & Japa Malas',
        linkType: 'category',
        categorySlug: 'sacred-malas',
        iconKey: 'bell',
        enabled: true,
      },
      {
        id: 'sub-shivlings',
        label: 'Sphatik Shivlings & Yantras',
        linkType: 'category',
        categorySlug: 'shivlings-yantras',
        iconKey: 'gem',
        enabled: true,
      },
    ],
  },
  {
    id: 'menu-rudraksha',
    label: 'Rudraksha',
    linkType: 'category',
    categorySlug: 'rudraksha',
    iconKey: 'lotus',
    enabled: true,
    children: [],
  },
  {
    id: 'menu-brass',
    label: 'Brass Idols',
    linkType: 'category',
    categorySlug: 'brass-idols',
    iconKey: 'flame',
    enabled: true,
    children: [],
  },
  {
    id: 'menu-track',
    label: 'Track Order',
    linkType: 'track',
    iconKey: 'truck',
    enabled: true,
    children: [],
  },
  {
    id: 'menu-about',
    label: 'About & Support',
    linkType: 'about',
    iconKey: 'info',
    enabled: true,
    children: [
      {
        id: 'sub-about',
        label: 'Our Artisan Lineage',
        linkType: 'about',
        iconKey: 'info',
        enabled: true,
      },
      {
        id: 'sub-contact',
        label: 'Contact Sanctuary Desk',
        linkType: 'contact',
        iconKey: 'phone',
        enabled: true,
      },
      {
        id: 'sub-policies',
        label: 'Shipping, Returns & Terms',
        linkType: 'policies',
        iconKey: 'shield',
        enabled: true,
      },
    ],
  },
  {
    id: 'menu-admin',
    label: 'Admin',
    linkType: 'admin',
    iconKey: 'shield',
    enabled: true,
    children: [],
  },
];

const DEFAULT_GATEWAYS: GatewaySetting[] = [
  {
    id: 'razorpay',
    name: 'Razorpay',
    subtitle: 'UPI, Cards, NetBanking & Wallets (Recommended)',
    enabled: true,
    publicKeyOrMerchantId: process.env.RAZORPAY_KEY_ID || '',
    mode: 'test',
  },
  {
    id: 'cashfree',
    name: 'Cashfree Payments',
    subtitle: 'Instant UPI Intent, RuPay, Credit/Debit Cards',
    enabled: true,
    publicKeyOrMerchantId: process.env.CASHFREE_APP_ID || '',
    mode: 'test',
  },
  {
    id: 'phonepe',
    name: 'PhonePe PG',
    subtitle: 'PhonePe Wallet, UPI & Cards',
    enabled: true,
    publicKeyOrMerchantId: process.env.PHONEPE_MERCHANT_ID || '',
    mode: 'test',
  },
  {
    id: 'paytm',
    name: 'Paytm Payment Gateway',
    subtitle: 'Paytm UPI, Postpaid & Bank Transfer',
    enabled: true,
    publicKeyOrMerchantId: process.env.PAYTM_MID || '',
    mode: 'test',
  },
  {
    id: 'payu',
    name: 'PayU India',
    subtitle: 'Cards, EMI & 50+ Indian NetBanking Banks',
    enabled: true,
    publicKeyOrMerchantId: process.env.PAYU_MERCHANT_KEY || '',
    mode: 'test',
  },
  {
    id: 'instamojo',
    name: 'Instamojo',
    subtitle: 'UPI, Wallets & NEFT/IMPS Checkout',
    enabled: true,
    publicKeyOrMerchantId: process.env.INSTAMOJO_API_KEY || '',
    mode: 'test',
  },
  {
    id: 'upi_direct',
    name: 'Direct UPI (GPay / BHIM / QR)',
    subtitle: 'Zero-fee instant UPI transfer',
    enabled: true,
    publicKeyOrMerchantId: '',
    mode: 'live',
  },
  {
    id: 'cod',
    name: 'Cash on Delivery (COD)',
    subtitle: 'Pay cash or UPI at your doorstep',
    enabled: true,
    publicKeyOrMerchantId: '',
    mode: 'live',
    isCod: true,
  },
];

const DEFAULT_OTP_TEMPLATE: OtpEmailTemplate = {
  subject: 'Your Verification OTP ({{otp}}) — {{storeName}}',
  heading: 'Online Email Verification & Authenticator Recovery',
  introText:
    'Namaste {{name}}, use the one-time verification code below for {{purpose}}. Once verified, you can register a new Authenticator App immediately if your mobile device was lost.',
  footerText:
    'Never share this OTP with anyone. If you did not initiate this verification, please update your account password right away.',
  accentColor: '#7A241D',
  expiryMinutes: 10,
};

const DEFAULT_AUTH_CONFIG: AuthSecurityConfig = {
  googleLoginEnabled: true,
  microsoftLoginEnabled: true,
  facebookLoginEnabled: true,
  wordpressLoginEnabled: true,
  githubLoginEnabled: true,
  discordLoginEnabled: true,
  linkedinLoginEnabled: true,
  twitterLoginEnabled: true,
  allowAdminSso: true,
  allowedAdminEmails: [],
  authenticatorAppEnabled: true,
  requireAuthenticatorForAdmin: false,
  adminLoginPath: 'login-admin',
  vendorPortalPath: 'seller-portal',
  customerLoginPath: 'account',
  otpTemplate: DEFAULT_OTP_TEMPLATE,
};

const DEFAULT_SETTINGS: StoreSettings = {
  siteUrl: process.env.APP_URL || '',
  websiteName: 'Advitya Sanatani Store',
  websiteTagline: 'Sacred Relics & Brass',
  headerPreset: 'sanctum_classic',
  menuStyleId: 1,
  sideMenuStyleId: 1,
  desktopSideMenuEnabled: false,
  desktopSideMenuPosition: 'left',
  storeThemePresetId: 191,
  frontPageDesign: DEFAULT_FRONT_PAGE_DESIGN,
  categoryPageStyleId: 71,
  categoryPageConfig: DEFAULT_CATEGORY_PAGE_CONFIG,
  contactPageStyleId: 1,
  contactPageConfig: DEFAULT_CONTACT_PAGE_CONFIG,
  defaultPageStyleId: 1,
  defaultPostStyleId: 2,
  ajaxSearchStyleId: 1,
  ajaxSearchDesktopPlacement: 'header_inline',
  ajaxSearchMobilePlacement: 'below_header',
  cartWidgetStyleId: 1,
  cartDesktopPlacement: 'header_right',
  cartMobilePlacement: 'header_right',
  buttonStyleId: 1,
  buttonColors: DEFAULT_BUTTON_COLORS_CONFIG,
  productPageStyleId: 1,
  productReviewStyleId: 1,
  productDescriptionStyleId: 1,
  productPageColors: DEFAULT_PRODUCT_PAGE_COLORS_CONFIG,
  productDescriptionColors: DEFAULT_PRODUCT_DESC_COLORS_CONFIG,
  cartColors: DEFAULT_CART_COLORS_CONFIG,
  logoColors: DEFAULT_LOGO_COLORS_CONFIG,
  typographySizes: DEFAULT_TYPOGRAPHY_SIZES_CONFIG,
  upiDirectConfig: DEFAULT_UPI_DIRECT_CONFIG,
  mediaLibrary: [],
  mediaTrash: [],
  savedSizeCharts: [],
  savedProductSpecTemplates: [],
  customShortcodes: [],
  globalShowAddToCart: true,
  globalShowBuyNow: true,
  storefrontFeatures: DEFAULT_STOREFRONT_FEATURES,
  theme: DEFAULT_THEME_CONFIG,
  geolocationEnabled: true,
  hideOutOfStock: false,
  currency: DEFAULT_CURRENCY_CONFIG,
  gateways: DEFAULT_GATEWAYS,
  shiprocket: {
    enabled: true,
    pickupLocation: 'Primary',
    originPinCode: '221001',
    defaultWeightKg: 0.35,
    defaultLengthCm: 15,
    defaultBreadthCm: 12,
    defaultHeightCm: 8,
    liveRatesEnabled: true,
    autoSyncProducts: true,
    autoShippingRateSync: true,
    localPickupEnabled: true,
    localPickupAddress: 'Dashashwamedh Road Sanctum Desk, Varanasi, UP - 221001',
  },
  shippingMethods: DEFAULT_SHIPPING_METHODS,
  courierPartners: DEFAULT_COURIER_PARTNERS,
  storefrontShipping: DEFAULT_STOREFRONT_SHIPPING_DISPLAY,
  email: {
    enabled: true,
    providerId: process.env.EMAIL_PROVIDER || 'custom_smtp',
    transportMode: process.env.EMAIL_TRANSPORT === 'api' ? 'api' : 'smtp',
    securityMode: 'auto',
    fromName: 'Advitya Sanatani Store',
    fromEmail: process.env.SMTP_FROM || 'orders@advityasanatani.in',
    replyToEmail: process.env.SMTP_REPLY_TO || '',
    smtpHost: process.env.SMTP_HOST || '',
    smtpPort: Number(process.env.SMTP_PORT || 587),
    smtpUser: process.env.SMTP_USER || '',
    sendOrderConfirmation: true,
    sendDispatchAlert: true,
    sendReviewRequestOnDelivery: true,
    adminAlertEmail: process.env.ADMIN_ALERT_EMAIL || '',
    notifyAdminOnNewOrder: true,
    notifyAdminOnPaymentFailed: true,
    notifyAdminOnAbandonedCheckout: true,
    templates: {
      ...DEFAULT_EMAIL_TEMPLATES,
    },
    emailLayout: DEFAULT_EMAIL_LAYOUT_CONFIG,
  },
  sms: DEFAULT_SMS_CONFIG,
  auth: DEFAULT_AUTH_CONFIG,
  homepage: {
    ...DEFAULT_HOMEPAGE_CONTENT,
    brandLogoPreset: 'lotus',
    topHeader: DEFAULT_TOP_HEADER_CMS,
    testimonialConfig: {
      styleId: 1,
      eyebrow: 'Verified Devotee Stories',
      heading: 'Trusted by Homes & Sanctuaries Across India',
      subtitle: 'Auto-sliding devotee reflections · Hover or swipe to pause',
    },
    footer: DEFAULT_FOOTER_BUILDER,
    customization: {
      fullWidthLayout: true,
      onePageCheckout: true,
      showTestimonials: true,
      showGoogleReviews: true,
      showHeritageStory: true,
      accentColor: '#7A241D',
    },
  },
  menu: DEFAULT_MENU_ITEMS,
  reviews: {
    enabled: true,
    verifiedBuyersOnly: true,
    requireAdminApproval: true,
    questionsEnabled: true,
    autoPublishQuestions: false,
  },
  shippingZones: [
    {
      id: 'zone-india-metro',
      name: 'India Metro & North/Central (Fast & Secure Priority)',
      countries: ['India'],
      states: ['Delhi', 'Maharashtra', 'Karnataka', 'Tamil Nadu', 'Uttar Pradesh', 'Gujarat', 'West Bengal', 'Telangana'],
      pinPrefixes: ['11', '22', '40', '56', '60', '70', '38', '50'],
      flatRate: 0,
      freeShippingThreshold: 499,
      perKgRate: 0,
      carrierOptions: ['Fast & Secure Express Air', 'Fast & Secure Standard Surface', 'Local Pickup'],
      estimatedDays: '2–4 business days',
      enabled: true,
    },
    {
      id: 'zone-india-rest',
      name: 'Rest of India (Fast & Secure National)',
      countries: ['India'],
      states: [],
      pinPrefixes: [],
      flatRate: 79,
      freeShippingThreshold: 999,
      perKgRate: 40,
      carrierOptions: ['Fast & Secure Standard', 'India Post Speed Post', 'Local Pickup'],
      estimatedDays: '4–6 business days',
      enabled: true,
    },
    {
      id: 'zone-intl',
      name: 'International Worldwide (Fast & Secure Air Express)',
      countries: ['*'],
      states: [],
      pinPrefixes: [],
      flatRate: 1450,
      freeShippingThreshold: 12000,
      perKgRate: 650,
      carrierOptions: ['DHL Express Worldwide', 'FedEx International', 'UPS Worldwide'],
      estimatedDays: '6–10 business days',
      enabled: true,
    },
  ],
  shippingClasses: [
    {id: 'cls-std', slug: 'standard', name: 'Standard Sacred Parcel', surcharge: 0, description: 'Lightweight cushioned packaging'},
    {id: 'cls-heavy', slug: 'heavy_brass', name: 'Heavy Brass Idol Crate', surcharge: 120, description: 'Double-walled foam & timber protection'},
    {id: 'cls-fragile', slug: 'fragile_quartz', name: 'Fragile Sphatik Quartz', surcharge: 60, description: 'Shock-absorbent velvet casing'},
  ],
  tax: {
    automationEnabled: true,
    priceDisplayMode: 'inclusive',
    calculateBasedOn: 'shipping',
    defaultTaxMode: 'inclusive',
    shopState: 'Uttar Pradesh',
    shopCountry: 'India',
    classes: [
      {id: 'tax-std', slug: 'standard', name: 'Standard GST (12%)', ratePercent: 12, country: 'India'},
      {id: 'tax-red', slug: 'reduced', name: 'Reduced Sacred Handicraft GST (5%)', ratePercent: 5, country: 'India'},
      {id: 'tax-brass', slug: 'gst_18', name: 'Artisanal Metalware GST (18%)', ratePercent: 18, country: 'India'},
      {id: 'tax-zero', slug: 'zero', name: 'Zero Rated / Exempt (0%)', ratePercent: 0},
    ],
  },
  invoice: {
    invoicePrefix: 'INV-',
    invoiceSuffix: '',
    companyNameFont: 'Helvetica',
    companyNameMaxFontSize: 18,
    bodyFont: 'Helvetica',
    headerBgColor: '#1F1A16',
    headerTextColor: '#FAF7F2',
    accentColor: '#7A241D',
    highlightColor: '#E8C67A',
    bodyTextColor: '#1F1A16',
    promoBgColor: '#F8F2E6',
    storeLegalName: 'Advitya Sanatani Heritage Pvt. Ltd.',
    storeAddress: 'Plot 42, Dashashwamedh Sanctum Lane, Varanasi, Uttar Pradesh - 221001, India',
    gstNumber: '09AABCA1234F1Z5',
    panNumber: 'AABCA1234F',
    signatureImageUrl: '',
    signatureText: 'Advitya Sanctum',
    signatoryName: 'Authorized Signatory',
    invoiceComments: 'All Rudraksha beads are 100% natural and lab inspected. Thank you for preserving traditional Sanatani craft.',
    promotionalOfferTitle: 'Prepaid Sanctuary Privilege',
    promotionalOfferDetails: 'Use code FIRSTORDER10 on your next order or enjoy a complimentary 5 Mukhi Nepali Rudraksha on prepaid bookings.',
    supportEmail: process.env.SMTP_FROM || 'orders@advityasanatani.in',
    supportPhone: '+91 98765 43210',
    socialInstagram: '@advityasanatani',
    socialFacebook: 'fb.com/advityasanatani',
    socialYoutube: 'youtube.com/@advityasanatani',
    socialWhatsapp: '+91 98765 43210',
  },
  marketing: {
    googleShoppingEnabled: true,
    facebookCatalogEnabled: true,
    mailchimpListId: '',
    mailchimpApiKeyConfigured: Boolean(process.env.MAILCHIMP_API_KEY),
  },
  multiSeller: DEFAULT_MULTI_SELLER_CONFIG,
};

const DEFAULT_COUPONS: Coupon[] = [
  {
    id: 'cpn-first-1',
    code: 'WELCOME10',
    description: '10% off strictly on your very first order',
    discountType: 'percentage',
    amount: 10,
    eligibility: 'first_order',
    eligibilityOrderCount: 1,
    maxUses: 500,
    usedCount: 0,
    minSpend: 499,
    freeShipping: false,
    applicableProductIds: [],
    expiresAt: '',
    enabled: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cpn-first-3',
    code: 'TRIDEV150',
    description: 'Flat ₹150 off valid across your first 3 orders + Free Shipping',
    discountType: 'fixed_cart',
    amount: 150,
    eligibility: 'first_n_orders',
    eligibilityOrderCount: 3,
    maxUses: 500,
    usedCount: 0,
    minSpend: 999,
    freeShipping: true,
    applicableProductIds: [],
    expiresAt: '',
    enabled: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cpn-loyal',
    code: 'LOYAL15',
    description: '15% loyalty blessing exclusively for returning devotees (1+ past orders)',
    discountType: 'percentage',
    amount: 15,
    eligibility: 'old_customer',
    eligibilityOrderCount: 1,
    maxUses: 500,
    usedCount: 0,
    minSpend: 1200,
    freeShipping: true,
    applicableProductIds: [],
    expiresAt: '',
    enabled: true,
    createdAt: new Date().toISOString(),
  },
];

const DEFAULT_CMS_PAGES: CmsPostPage[] = [
  {
    id: 'pg-rudraksha-guide',
    title: 'How to Verify Authentic Nepali Rudraksha by X-Ray',
    slug: 'rudraksha-xray-guide',
    type: 'post',
    status: 'published',
    excerpt: 'Learn how natural botanical chambers distinguish Himalayan Elaeocarpus ganitrus beads from glued or carved imitations.',
    content: 'Every genuine Nepali Rudraksha grows naturally with internal seed compartments (locules) matching its external mukhi lines. Before any bead leaves our Kashi sanctum, it undergoes non-destructive X-ray imaging and density verification.',
    featuredImageUrl: '/src/assets/images/banner_rudraksha_japa_1796473734777.jpg',
    videoUrl: '',
    blocks: [
      {
        id: 'blk-1',
        type: 'text',
        heading: '1. Natural Cleft Geometry & Locule Count',
        text: 'Carved fakes show uniform machine grooves on the surface while lacking continuous internal partitions under X-ray inspection.',
      },
      {
        id: 'blk-2',
        type: 'image',
        mediaUrl: '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg',
        caption: 'Nirakar (Zero Mukhi) Himalayan bead inspected before silk-thread strapping.',
      },
    ],
    seoTitle: 'Rudraksha X-Ray Authentication Guide',
    seoDescription: 'Verify real Nepali Rudraksha beads using botanical locule X-rays and water density checks.',
    appSyncEnabled: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'prod-nirakar-zero-mukhi',
    name: 'Nirakar (Zero) Mukhi Rudraksha — Nepal',
    slug: 'nirakar-zero-mukhi-rudraksha',
    sku: 'ADV-RUD-000',
    category: 'Rudraksha',
    regularPrice: 2879,
    salePrice: 1151,
    stock: 24,
    origin: 'Himalayan Nepal',
    weightOrSize: '18–22 mm · Natural Bead',
    badge: 'Flagship Relic',
    shortDescription:
      'Rare formless Nirakar (Zero Mukhi) Nepali Rudraksha symbolizing Parabrahman—boundless stillness, clarity, and protection.',
    description:
      'Sourced ethically from mature Elaeocarpus ganitrus groves in the high Himalayan foothills of Nepal, the Nirakar (Zero Mukhi) Rudraksha carries an uninterrupted organic surface without deep mukhi clefts. Revered in Sanatani tradition as an emblem of Nirguna Shiva—the formless absolute—it is worn by seekers, meditators, and householders for mental equanimity, steady focus, and spiritual grounding. Every bead is individually X-ray inspected and accompanied by an independent laboratory certificate.',
    ritualNote:
      'Cleanse gently with Ganga Jal or pure water on a Monday morning, chant "Om Namah Shivaya" 108 times facing East, and wear on a red silk thread or silver/gold-capped chain.',
    imageUrl: '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg',
    galleryUrls: [
      '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg',
      '/src/assets/images/hero_rudraksha_sanctum_1796471959526.jpg',
    ],
    variants: [
      {id: 'var-unenergized', label: 'Natural Bead (Red Silk Thread)', priceDelta: 0},
      {id: 'var-energized', label: 'Temple Prana-Pratishtha (+Sankalp Puja)', priceDelta: 251},
      {id: 'var-gold-cap', label: 'Antique Gold-Capped Pendant', priceDelta: 650},
    ],
    prepaidBonusEligible: false,
    productOffers: [
      {
        id: 'offer-default-5m',
        offerProductId: 'prod-five-mukhi-rudraksha',
        isFree: true,
        offerPriceInr: 0,
        currencyPrices: {INR: 0, USD: 0, EUR: 0, GBP: 0},
        prepaidOnly: true,
        label: 'Complimentary Prepaid Offer',
      },
    ],
    featured: true,
    countdownEnabled: true,
    countdownLabel: '60% Off + Free 5 Mukhi Ends In',
    countdownEndsAt: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'published',
    createdAt: '2026-11-15T08:00:00.000Z',
    updatedAt: '2026-11-15T08:00:00.000Z',
  },
  {
    id: 'prod-five-mukhi-rudraksha',
    name: '5 Mukhi Nepali Rudraksha — Siddha Bead',
    slug: 'five-mukhi-nepali-rudraksha',
    sku: 'ADV-RUD-005',
    category: 'Rudraksha',
    regularPrice: 1499,
    salePrice: 841,
    stock: 68,
    origin: 'Nepal',
    weightOrSize: '16–19 mm · 5 Distinct Faces',
    badge: 'Lab Certified',
    shortDescription:
      'Classic Kalagni Rudra five-faced Nepali Rudraksha strung on hand-knotted crimson silk cord for daily japa and calm.',
    description:
      'Representing Lord Kalagni Rudra and the five elements (Pancha Mahabhuta), the 5 Mukhi Nepali Rudraksha is the foundational bead for daily meditation, balanced blood pressure, and peaceful household energy. Hand-selected for deep, well-defined mukhi lines and natural density.',
    ritualNote:
      'Suitable for men, women, and students. Wear daily or keep on your home altar; avoid wearing while sleeping or bathing with harsh soaps.',
    imageUrl: '/src/assets/images/product_five_mukhi_rudraksha_1796471960860.jpg',
    galleryUrls: ['/src/assets/images/product_five_mukhi_rudraksha_1796471960860.jpg'],
    variants: [
      {id: 'var-silk-cord', label: 'Knotted Crimson Silk Cord', priceDelta: 0},
      {id: 'var-silver-wire', label: 'Pure 925 Silver Clasp', priceDelta: 450},
    ],
    prepaidBonusEligible: false,
    featured: true,
    status: 'published',
    createdAt: '2026-11-16T08:00:00.000Z',
    updatedAt: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'prod-chola-brass-ganesha',
    name: 'Chola Heritage Antique Brass Ganesha Idol',
    slug: 'chola-heritage-brass-ganesha',
    sku: 'ADV-BRS-101',
    category: 'Brass Idols',
    regularPrice: 6400,
    salePrice: 4850,
    stock: 9,
    origin: 'Kumbakonam, Tamil Nadu',
    weightOrSize: '18 cm Height · 2.1 kg Solid Brass',
    badge: 'Handcrafted Lost-Wax',
    shortDescription:
      'Museum-grade solid brass Vighnaharta Ganesha cast using traditional Madhuchista Vidhana lost-wax craftsmanship.',
    description:
      'Hand-cast by fourth-generation sthapatis in Kumbakonam, this antique-finished Ganesha idol depicts Chaturbhuja Ganapati seated gracefully on a double-petal lotus pedestal. Finished with hand-burnished temple patina that deepens beautifully over decades of worship.',
    ritualNote:
      'Wipe dry with a soft cotton cloth after abhishekam. Apply a tiny trace of natural sesame oil twice a year to preserve the antique brass luster.',
    imageUrl: '/src/assets/images/product_brass_ganesha_1796471961255.jpg',
    galleryUrls: ['/src/assets/images/product_brass_ganesha_1796471961255.jpg'],
    variants: [
      {id: 'var-7inch', label: '7 Inch (2.1 kg) Altar Size', priceDelta: 0},
      {id: 'var-9inch', label: '9 Inch (3.4 kg) Sanctum Size', priceDelta: 2400},
    ],
    prepaidBonusEligible: false,
    featured: true,
    countdownEnabled: true,
    countdownLabel: 'Foundry Casting Batch Ends In',
    countdownEndsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'published',
    createdAt: '2026-11-17T08:00:00.000Z',
    updatedAt: '2026-11-17T08:00:00.000Z',
  },
  {
    id: 'prod-karungali-malai',
    name: 'Authentic Karungali Malai (108 Beads)',
    slug: 'authentic-karungali-malai-108',
    sku: 'ADV-MAL-108',
    category: 'Sacred Malas',
    regularPrice: 2199,
    salePrice: 1299,
    stock: 41,
    origin: 'Southern India',
    weightOrSize: '8 mm · 108 + 1 Guru Bead',
    badge: 'Unpolished Natural Wood',
    shortDescription:
      'Genuine black ebony Karungali 108-bead japa mala crafted from dense heartwood without artificial dye or polish.',
    description:
      'Carved from naturally aged heartwood of Diospyros ebenum (Karungali), this 108-bead mala is finished with an antique brass meru tassel. Celebrated across Siddha and Agamic traditions for shielding aura clarity, grounding scattered thoughts, and enhancing mantra japa.',
    ritualNote:
      'Wash briefly with rose water or raw milk before first use, dry thoroughly, and store in a cotton pouch when not worn.',
    imageUrl: '/src/assets/images/product_karungali_mala_1796471962038.jpg',
    galleryUrls: ['/src/assets/images/product_karungali_mala_1796471962038.jpg'],
    variants: [
      {id: 'var-6mm', label: '6 mm Beads (Lightweight)', priceDelta: -200},
      {id: 'var-8mm', label: '8 mm Beads (Standard)', priceDelta: 0},
    ],
    prepaidBonusEligible: false,
    featured: false,
    status: 'published',
    createdAt: '2026-11-18T08:00:00.000Z',
    updatedAt: '2026-11-18T08:00:00.000Z',
  },
  {
    id: 'prod-sphatik-shivling',
    name: 'Pure Crystal Sphatik Shivling on Brass Yoni',
    slug: 'pure-crystal-sphatik-shivling',
    sku: 'ADV-SHV-001',
    category: 'Shivlings & Yantras',
    regularPrice: 4500,
    salePrice: 3190,
    stock: 14,
    origin: 'Himalayan Quartz',
    weightOrSize: '3.5 Inch Total Height · 420 g',
    badge: 'Natural Quartz',
    shortDescription:
      'Hand-carved clear Himalayan quartz Sphatik Shivling paired with an engraved antique brass Jaladhari base.',
    description:
      'Unlike glass imitations, natural Sphatik (rock crystal) remains cool to the touch and exhibits subtle internal mineral veils under sunlight. Paired with a custom-fitted antique brass yoni base, this sacred centerpiece radiates quiet serenity in any home puja mandir.',
    ritualNote:
      'Perform daily jal-abhishekam with cool clean water and Bilva leaves. Face the Jaladhari spout toward the North direction.',
    imageUrl: '/src/assets/images/product_sphatik_shivling_1796471963545.jpg',
    galleryUrls: ['/src/assets/images/product_sphatik_shivling_1796471963545.jpg'],
    variants: [
      {id: 'var-3inch', label: '3.5 Inch + Engraved Brass Base', priceDelta: 0},
      {id: 'var-4inch', label: '4.5 Inch + Engraved Brass Base', priceDelta: 1100},
    ],
    prepaidBonusEligible: false,
    featured: false,
    countdownEnabled: true,
    countdownLabel: 'Sanctum Quartz Batch Ends In',
    countdownEndsAt: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'published',
    createdAt: '2026-11-19T08:00:00.000Z',
    updatedAt: '2026-11-19T08:00:00.000Z',
  },
];

function ensureDirs(): void {
  fs.mkdirSync(DATA_DIR, {recursive: true});
  fs.mkdirSync(UPLOADS_DIR, {recursive: true});
  fs.mkdirSync(MEDIA_VAULT_DIR, {recursive: true});
  fs.mkdirSync(TRASH_DIR, {recursive: true});
  if (LEGACY_UPLOADS_DIR !== UPLOADS_DIR) {
    fs.mkdirSync(LEGACY_UPLOADS_DIR, {recursive: true});
  }
}

function writeBufferToAllUploadDirs(filename: string, buffer: Buffer): void {
  ensureDirs();
  if (!isSafeStoredFilename(filename)) return;
  const targets = Array.from(new Set([UPLOADS_DIR, MEDIA_VAULT_DIR, LEGACY_UPLOADS_DIR]));
  for (const dir of targets) {
    const dest = path.resolve(dir, filename);
    if (!dest.startsWith(dir + path.sep)) continue;
    fs.writeFileSync(dest, buffer);
  }
}

function isSafeThemeColor(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const t = val.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(t);
}

function sanitizeThemeConfig(raw?: Partial<ThemeTypographyAndColorConfig>): ThemeTypographyAndColorConfig {
  const merged: ThemeTypographyAndColorConfig = {...DEFAULT_THEME_CONFIG};
  if (raw && typeof raw === 'object') {
    for (const key of THEME_COLOR_OVERRIDE_KEYS) {
      const candidate = raw[key];
      if (isSafeThemeColor(candidate)) {
        (merged as unknown as Record<string, unknown>)[key] = candidate.trim();
      }
    }
    if (typeof raw.h1Font === 'string' && raw.h1Font.trim()) {
      merged.h1Font = raw.h1Font.trim().slice(0, 80);
    }
    if (typeof raw.h2Font === 'string' && raw.h2Font.trim()) {
      merged.h2Font = raw.h2Font.trim().slice(0, 80);
    }
    if (typeof raw.bodyFont === 'string' && raw.bodyFont.trim()) {
      merged.bodyFont = raw.bodyFont.trim().slice(0, 80);
    }
    if (typeof raw.h1SizePx === 'number' && Number.isFinite(raw.h1SizePx)) {
      merged.h1SizePx = Math.max(18, Math.min(96, Math.round(raw.h1SizePx)));
    }
    if (typeof raw.h2SizePx === 'number' && Number.isFinite(raw.h2SizePx)) {
      merged.h2SizePx = Math.max(16, Math.min(72, Math.round(raw.h2SizePx)));
    }
    if (typeof raw.bodySizePx === 'number' && Number.isFinite(raw.bodySizePx)) {
      merged.bodySizePx = Math.max(11, Math.min(28, Math.round(raw.bodySizePx)));
    }
    if (typeof raw.h1Bold === 'boolean') merged.h1Bold = raw.h1Bold;
    if (typeof raw.h1Italic === 'boolean') merged.h1Italic = raw.h1Italic;
    if (typeof raw.h2Bold === 'boolean') merged.h2Bold = raw.h2Bold;
    if (typeof raw.h2Italic === 'boolean') merged.h2Italic = raw.h2Italic;
    if (typeof raw.bodyBold === 'boolean') merged.bodyBold = raw.bodyBold;
    if (typeof raw.bodyItalic === 'boolean') merged.bodyItalic = raw.bodyItalic;
    merged.overrideAllColors = Boolean(raw.overrideAllColors);
    merged.lockOverridesOnThemeShift =
      typeof raw.lockOverridesOnThemeShift === 'boolean' ? raw.lockOverridesOnThemeShift : true;
    const allowedKeySet = new Set<string>(THEME_COLOR_OVERRIDE_KEYS);
    merged.overriddenFields = Array.isArray(raw.overriddenFields)
      ? Array.from(
          new Set(
            raw.overriddenFields
              .map((k) => String(k).trim())
              .filter((k) => allowedKeySet.has(k)),
          ),
        )
      : [];
  }
  return merged;
}

function sanitizePerButtonSpec(
  raw: Partial<PerButtonColorSpec> | undefined,
  fallback: PerButtonColorSpec,
): PerButtonColorSpec {
  return {
    bgColor: isSafeThemeColor(raw?.bgColor) ? raw.bgColor.trim() : fallback.bgColor,
    textColor: isSafeThemeColor(raw?.textColor) ? raw.textColor.trim() : fallback.textColor,
    borderColor: isSafeThemeColor(raw?.borderColor) ? raw.borderColor.trim() : fallback.borderColor,
  };
}

function sanitizeButtonColorsConfig(
  raw?: Partial<ButtonCustomColorsConfig>,
): ButtonCustomColorsConfig {
  return {
    customColorsEnabled: Boolean(raw?.customColorsEnabled),
    addToCart: sanitizePerButtonSpec(raw?.addToCart, DEFAULT_BUTTON_COLORS_CONFIG.addToCart),
    buyNow: sanitizePerButtonSpec(raw?.buyNow, DEFAULT_BUTTON_COLORS_CONFIG.buyNow),
    checkout: sanitizePerButtonSpec(raw?.checkout, DEFAULT_BUTTON_COLORS_CONFIG.checkout),
    cart: sanitizePerButtonSpec(raw?.cart, DEFAULT_BUTTON_COLORS_CONFIG.cart),
    primaryCta: sanitizePerButtonSpec(raw?.primaryCta, DEFAULT_BUTTON_COLORS_CONFIG.primaryCta),
  };
}

function sanitizeProductPageColorsConfig(
  raw?: Partial<ProductPageColorOverrideConfig>,
): ProductPageColorOverrideConfig {
  return {
    customColorsEnabled: Boolean(raw?.customColorsEnabled),
    bgColor: isSafeThemeColor(raw?.bgColor)
      ? raw.bgColor.trim()
      : DEFAULT_PRODUCT_PAGE_COLORS_CONFIG.bgColor,
    surfaceBgColor: isSafeThemeColor(raw?.surfaceBgColor)
      ? raw.surfaceBgColor.trim()
      : DEFAULT_PRODUCT_PAGE_COLORS_CONFIG.surfaceBgColor,
    textColor: isSafeThemeColor(raw?.textColor)
      ? raw.textColor.trim()
      : DEFAULT_PRODUCT_PAGE_COLORS_CONFIG.textColor,
    mutedTextColor: isSafeThemeColor(raw?.mutedTextColor)
      ? raw.mutedTextColor.trim()
      : DEFAULT_PRODUCT_PAGE_COLORS_CONFIG.mutedTextColor,
    accentColor: isSafeThemeColor(raw?.accentColor)
      ? raw.accentColor.trim()
      : DEFAULT_PRODUCT_PAGE_COLORS_CONFIG.accentColor,
    borderColor: isSafeThemeColor(raw?.borderColor)
      ? raw.borderColor.trim()
      : DEFAULT_PRODUCT_PAGE_COLORS_CONFIG.borderColor,
  };
}

function sanitizeCustomPermalink(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/[^/]+/i, '')
    .replace(/^\/+|\/+$/g, '')
    .replace(/[^a-z0-9/_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/\/+/g, '/')
    .slice(0, 120);
  return cleaned || undefined;
}

function sanitizeCartColorsConfig(raw?: Partial<CartCustomColorsConfig>): CartCustomColorsConfig {
  return {
    customColorsEnabled: Boolean(raw?.customColorsEnabled),
    bgColor: isSafeThemeColor(raw?.bgColor) ? raw.bgColor.trim() : DEFAULT_CART_COLORS_CONFIG.bgColor,
    surfaceBgColor: isSafeThemeColor(raw?.surfaceBgColor)
      ? raw.surfaceBgColor.trim()
      : DEFAULT_CART_COLORS_CONFIG.surfaceBgColor,
    textColor: isSafeThemeColor(raw?.textColor) ? raw.textColor.trim() : DEFAULT_CART_COLORS_CONFIG.textColor,
    mutedTextColor: isSafeThemeColor(raw?.mutedTextColor)
      ? raw.mutedTextColor.trim()
      : DEFAULT_CART_COLORS_CONFIG.mutedTextColor,
    borderColor: isSafeThemeColor(raw?.borderColor)
      ? raw.borderColor.trim()
      : DEFAULT_CART_COLORS_CONFIG.borderColor,
    accentColor: isSafeThemeColor(raw?.accentColor)
      ? raw.accentColor.trim()
      : DEFAULT_CART_COLORS_CONFIG.accentColor,
    buttonBgColor: isSafeThemeColor(raw?.buttonBgColor)
      ? raw.buttonBgColor.trim()
      : DEFAULT_CART_COLORS_CONFIG.buttonBgColor,
    buttonTextColor: isSafeThemeColor(raw?.buttonTextColor)
      ? raw.buttonTextColor.trim()
      : DEFAULT_CART_COLORS_CONFIG.buttonTextColor,
    badgeBgColor: isSafeThemeColor(raw?.badgeBgColor)
      ? raw.badgeBgColor.trim()
      : DEFAULT_CART_COLORS_CONFIG.badgeBgColor,
    badgeTextColor: isSafeThemeColor(raw?.badgeTextColor)
      ? raw.badgeTextColor.trim()
      : DEFAULT_CART_COLORS_CONFIG.badgeTextColor,
  };
}

function sanitizeLogoColorsConfig(raw?: Partial<LogoCustomColorsConfig>): LogoCustomColorsConfig {
  const safeOrTransparent = (val: unknown, def: string) => {
    if (typeof val !== 'string') return def;
    const t = val.trim();
    if (t === '' || t === 'transparent') return t;
    return isSafeThemeColor(t) ? t : def;
  };
  return {
    customColorsEnabled: Boolean(raw?.customColorsEnabled),
    imageTintColor: safeOrTransparent(raw?.imageTintColor, ''),
    imageBgColor: safeOrTransparent(raw?.imageBgColor, DEFAULT_LOGO_COLORS_CONFIG.imageBgColor),
    imageBorderColor: safeOrTransparent(raw?.imageBorderColor, DEFAULT_LOGO_COLORS_CONFIG.imageBorderColor),
    imagePaddingPx:
      typeof raw?.imagePaddingPx === 'number' && Number.isFinite(raw.imagePaddingPx)
        ? Math.max(0, Math.min(32, Math.round(raw.imagePaddingPx)))
        : DEFAULT_LOGO_COLORS_CONFIG.imagePaddingPx,
    imageRoundedPx:
      typeof raw?.imageRoundedPx === 'number' && Number.isFinite(raw.imageRoundedPx)
        ? Math.max(0, Math.min(48, Math.round(raw.imageRoundedPx)))
        : DEFAULT_LOGO_COLORS_CONFIG.imageRoundedPx,
  };
}

function sanitizeTypographySizesConfig(raw?: Partial<TypographySizesConfig>): TypographySizesConfig {
  const clamp = (v: unknown, def: number, min: number, max: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : def;
  return {
    h1SizePx: clamp(raw?.h1SizePx, DEFAULT_TYPOGRAPHY_SIZES_CONFIG.h1SizePx, 20, 96),
    h2SizePx: clamp(raw?.h2SizePx, DEFAULT_TYPOGRAPHY_SIZES_CONFIG.h2SizePx, 16, 72),
    bodySizePx: clamp(raw?.bodySizePx, DEFAULT_TYPOGRAPHY_SIZES_CONFIG.bodySizePx, 11, 26),
    categoryTitleSizePx: clamp(raw?.categoryTitleSizePx, DEFAULT_TYPOGRAPHY_SIZES_CONFIG.categoryTitleSizePx, 14, 60),
    categorySubtitleSizePx: clamp(raw?.categorySubtitleSizePx, DEFAULT_TYPOGRAPHY_SIZES_CONFIG.categorySubtitleSizePx, 11, 28),
    productTitleSizePx: clamp(raw?.productTitleSizePx, DEFAULT_TYPOGRAPHY_SIZES_CONFIG.productTitleSizePx, 12, 36),
    productPriceSizePx: clamp(raw?.productPriceSizePx, DEFAULT_TYPOGRAPHY_SIZES_CONFIG.productPriceSizePx, 12, 36),
    productDescSizePx: clamp(raw?.productDescSizePx, DEFAULT_TYPOGRAPHY_SIZES_CONFIG.productDescSizePx, 12, 26),
  };
}

function sanitizeProductDescColorsConfig(
  raw?: Partial<ProductDescriptionColorsConfig>,
): ProductDescriptionColorsConfig {
  return {
    customColorsEnabled: Boolean(raw?.customColorsEnabled),
    bgColor: isSafeThemeColor(raw?.bgColor) ? raw.bgColor.trim() : DEFAULT_PRODUCT_DESC_COLORS_CONFIG.bgColor,
    surfaceBgColor: isSafeThemeColor(raw?.surfaceBgColor)
      ? raw.surfaceBgColor.trim()
      : DEFAULT_PRODUCT_DESC_COLORS_CONFIG.surfaceBgColor,
    textColor: isSafeThemeColor(raw?.textColor) ? raw.textColor.trim() : DEFAULT_PRODUCT_DESC_COLORS_CONFIG.textColor,
    mutedTextColor: isSafeThemeColor(raw?.mutedTextColor)
      ? raw.mutedTextColor.trim()
      : DEFAULT_PRODUCT_DESC_COLORS_CONFIG.mutedTextColor,
    accentColor: isSafeThemeColor(raw?.accentColor)
      ? raw.accentColor.trim()
      : DEFAULT_PRODUCT_DESC_COLORS_CONFIG.accentColor,
    borderColor: isSafeThemeColor(raw?.borderColor)
      ? raw.borderColor.trim()
      : DEFAULT_PRODUCT_DESC_COLORS_CONFIG.borderColor,
  };
}

function sanitizeUpiDirectConfig(raw?: Partial<UpiDirectConfig>): UpiDirectConfig {
  const customQr = String(raw?.customQrImageUrl || '').trim();
  return {
    upiId: String(raw?.upiId || DEFAULT_UPI_DIRECT_CONFIG.upiId).trim().slice(0, 120),
    payeeName: String(raw?.payeeName || DEFAULT_UPI_DIRECT_CONFIG.payeeName).trim().slice(0, 120),
    mode: raw?.mode === 'custom_qr' ? 'custom_qr' : 'auto_qr',
    customQrImageUrl: customQr && isSafeImageUrl(customQr) ? customQr : '',
    instructions: String(raw?.instructions || DEFAULT_UPI_DIRECT_CONFIG.instructions).trim().slice(0, 400),
  };
}

function sanitizeStorefrontFeatures(raw?: Partial<StorefrontFeaturesConfig>): StorefrontFeaturesConfig {
  const thresh = Number(raw?.freeShippingThresholdInr);
  return {
    freeShippingBarEnabled:
      typeof raw?.freeShippingBarEnabled === 'boolean'
        ? raw.freeShippingBarEnabled
        : DEFAULT_STOREFRONT_FEATURES.freeShippingBarEnabled,
    freeShippingThresholdInr:
      Number.isFinite(thresh) && thresh >= 1
        ? Math.min(1000000, Math.round(thresh))
        : DEFAULT_STOREFRONT_FEATURES.freeShippingThresholdInr,
    wishlistEnabled:
      typeof raw?.wishlistEnabled === 'boolean'
        ? raw.wishlistEnabled
        : DEFAULT_STOREFRONT_FEATURES.wishlistEnabled,
    recentlyViewedEnabled:
      typeof raw?.recentlyViewedEnabled === 'boolean'
        ? raw.recentlyViewedEnabled
        : DEFAULT_STOREFRONT_FEATURES.recentlyViewedEnabled,
    stickyAddToCartEnabled:
      typeof raw?.stickyAddToCartEnabled === 'boolean'
        ? raw.stickyAddToCartEnabled
        : DEFAULT_STOREFRONT_FEATURES.stickyAddToCartEnabled,
    shareButtonEnabled:
      typeof raw?.shareButtonEnabled === 'boolean'
        ? raw.shareButtonEnabled
        : DEFAULT_STOREFRONT_FEATURES.shareButtonEnabled,
  };
}

function sanitizeStoryBanners(
  raw: unknown,
  fallbackSingle: StoryBannerConfig | StoryBannerItem,
): StoryBannerItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [{...fallbackSingle, id: fallbackSingle.id || 'story-main', enabled: true}];
  }
  const out: StoryBannerItem[] = [];
  for (let i = 0; i < raw.length && out.length < 12; i++) {
    const item = raw[i] as Partial<StoryBannerItem>;
    if (!item || typeof item !== 'object') continue;
    const imgUrl = String(item.imageUrl || fallbackSingle.imageUrl).trim();
    const vidUrl = String(item.videoUrl || '').trim();
    out.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 64) : `story-${i + 1}`,
      blockName:
        typeof item.blockName === 'string' && item.blockName.trim()
          ? item.blockName.trim().slice(0, 100)
          : undefined,
      enabled: item.enabled !== false,
      eyebrow: String(item.eyebrow || fallbackSingle.eyebrow).trim().slice(0, 120),
      title: String(item.title || fallbackSingle.title).trim().slice(0, 200),
      body: String(item.body || fallbackSingle.body).trim().slice(0, 1500),
      secondaryBody: String(item.secondaryBody || fallbackSingle.secondaryBody || '').trim().slice(0, 1500),
      founderNote: String(item.founderNote || fallbackSingle.founderNote || '').trim().slice(0, 200),
      mediaType: item.mediaType === 'video' ? 'video' : 'image',
      imageUrl: isSafeImageUrl(imgUrl) ? imgUrl : fallbackSingle.imageUrl,
      videoUrl: vidUrl && isSafeImageUrl(vidUrl) ? vidUrl : '',
      widthMode: item.widthMode,
      sidePaddingPx: item.sidePaddingPx,
    });
  }
  return out.length > 0 ? out : [{...fallbackSingle, id: 'story-main', enabled: true}];
}

function sanitizeMediaLibrary(raw: unknown): MediaAssetItem[] {
  if (!Array.isArray(raw)) return [];
  const out: MediaAssetItem[] = [];
  for (let i = 0; i < raw.length && out.length < 1000; i++) {
    const m = raw[i] as Partial<MediaAssetItem>;
    if (!m || typeof m !== 'object' || typeof m.url !== 'string' || !m.url.trim()) continue;
    if (!isSafeImageUrl(m.url.trim()) && !isSafeExternalUrl(m.url.trim())) continue;
    const mediaType: MediaAssetItem['mediaType'] =
      m.mediaType === 'video' ? 'video' : m.mediaType === 'document' ? 'document' : 'image';
    out.push({
      id: typeof m.id === 'string' && m.id.trim() ? m.id.trim().slice(0, 80) : `media-${crypto.randomUUID().slice(0, 8)}`,
      title: String(m.title || 'Uploaded Media').trim().slice(0, 140),
      filename: String(m.filename || '').trim().slice(0, 160),
      url: m.url.trim(),
      mediaType,
      mimeType: typeof m.mimeType === 'string' && m.mimeType.trim() ? m.mimeType.trim().slice(0, 120) : undefined,
      fileExt: typeof m.fileExt === 'string' && m.fileExt.trim() ? m.fileExt.trim().slice(0, 16) : undefined,
      sha256: typeof m.sha256 === 'string' && m.sha256.trim() ? m.sha256.trim().slice(0, 64) : undefined,
      altText: String(m.altText || '').trim().slice(0, 220),
      folder: String(m.folder || 'uploads').trim().slice(0, 60),
      sizeBytes: typeof m.sizeBytes === 'number' && Number.isFinite(m.sizeBytes) ? Math.max(0, m.sizeBytes) : undefined,
      createdAt: typeof m.createdAt === 'string' && m.createdAt ? m.createdAt : new Date().toISOString(),
    });
  }
  return out;
}

function sanitizeMediaTrash(raw: unknown): MediaTrashItem[] {
  if (!Array.isArray(raw)) return [];
  const out: MediaTrashItem[] = [];
  for (let i = 0; i < raw.length && out.length < 1000; i++) {
    const t = raw[i] as Partial<MediaTrashItem>;
    if (!t || typeof t !== 'object') continue;
    const trashFilename = path.basename(String(t.trashFilename || '').trim());
    const originalFilename = path.basename(String(t.originalFilename || '').trim());
    const originalUrl = String(t.originalUrl || '').trim();
    if (!trashFilename || !originalFilename || !originalUrl || !isSafeStoredFilename(trashFilename)) continue;
    const mediaType: MediaTrashItem['mediaType'] =
      t.mediaType === 'video' ? 'video' : t.mediaType === 'document' ? 'document' : 'image';
    out.push({
      id:
        typeof t.id === 'string' && t.id.trim()
          ? t.id.trim().slice(0, 80)
          : `trash-${crypto.randomUUID().slice(0, 8)}`,
      originalId: typeof t.originalId === 'string' && t.originalId.trim() ? t.originalId.trim().slice(0, 80) : undefined,
      originalFilename: originalFilename.slice(0, 160),
      originalUrl: originalUrl.slice(0, 400),
      originalFolder: String(t.originalFolder || 'uploads').trim().slice(0, 60),
      trashFilename: trashFilename.slice(0, 180),
      title: String(t.title || originalFilename).trim().slice(0, 140),
      altText: typeof t.altText === 'string' ? t.altText.trim().slice(0, 220) : undefined,
      mediaType,
      mimeType: typeof t.mimeType === 'string' && t.mimeType.trim() ? t.mimeType.trim().slice(0, 120) : undefined,
      fileExt: typeof t.fileExt === 'string' && t.fileExt.trim() ? t.fileExt.trim().slice(0, 16) : undefined,
      sizeBytes: typeof t.sizeBytes === 'number' && Number.isFinite(t.sizeBytes) ? Math.max(0, t.sizeBytes) : undefined,
      sha256: typeof t.sha256 === 'string' && t.sha256.trim() ? t.sha256.trim().slice(0, 64) : undefined,
      deletedAt: typeof t.deletedAt === 'string' && t.deletedAt ? t.deletedAt : new Date().toISOString(),
      stillReferencedCount:
        typeof t.stillReferencedCount === 'number' && Number.isFinite(t.stillReferencedCount)
          ? Math.max(0, t.stillReferencedCount)
          : 0,
    });
  }
  return out;
}

function sanitizeSavedSizeCharts(raw: unknown): SavedSizeChartEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedSizeChartEntry[] = [];
  for (let i = 0; i < raw.length && out.length < 100; i++) {
    const item = raw[i] as Partial<SavedSizeChartEntry>;
    if (!item || typeof item !== 'object') continue;
    const parsedChart = parseSizeChart(item.chart);
    if (!parsedChart) continue;
    const legacyCategoryName = (item as {categoryName?: unknown}).categoryName;
    const hint = item.categoryHint || (typeof legacyCategoryName === 'string' ? legacyCategoryName : '');
    const nowIso = new Date().toISOString();
    out.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 80) : `sc-${crypto.randomUUID().slice(0, 8)}`,
      name: String(item.name || parsedChart.title || 'Size Chart').trim().slice(0, 120),
      categoryHint: hint ? String(hint).trim().slice(0, 80) : undefined,
      chart: parsedChart,
      createdAt: typeof item.createdAt === 'string' && item.createdAt ? item.createdAt : nowIso,
      updatedAt: typeof item.updatedAt === 'string' && item.updatedAt ? item.updatedAt : nowIso,
    });
  }
  return out;
}

function sanitizeSavedProductSpecTemplates(raw: unknown): SavedProductSpecTemplate[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedProductSpecTemplate[] = [];
  for (let i = 0; i < raw.length && out.length < 150; i++) {
    const item = raw[i] as Partial<SavedProductSpecTemplate>;
    if (!item || typeof item !== 'object') continue;
    const name = String(item.name || '').trim().slice(0, 120);
    if (!name) continue;
    const fields = Array.isArray(item.fields)
      ? item.fields
          .map((f, fIdx) => {
            const label = String((f as {label?: unknown})?.label || '').trim().slice(0, 80);
            if (!label) return null;
            const rawKey = String((f as {key?: unknown})?.key || '').trim();
            return {
              key: rawKey ? rawKey.slice(0, 60) : `spec_${fIdx + 1}`,
              label,
              placeholder: String((f as {placeholder?: unknown})?.placeholder || '').trim().slice(0, 120) || undefined,
              defaultValue: String((f as {defaultValue?: unknown})?.defaultValue || '').trim().slice(0, 300) || undefined,
            };
          })
          .filter((x): x is NonNullable<typeof x> => Boolean(x))
          .slice(0, 40)
      : [];
    const defaultTags = Array.isArray(item.defaultTags)
      ? item.defaultTags.map((t) => String(t || '').trim().slice(0, 50)).filter(Boolean).slice(0, 30)
      : undefined;
    const nowIso = new Date().toISOString();
    out.push({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim().slice(0, 80)
          : `spec-tpl-${crypto.randomUUID().slice(0, 8)}`,
      name,
      categoryHint: item.categoryHint ? String(item.categoryHint).trim().slice(0, 80) : undefined,
      tabTitle: item.tabTitle ? String(item.tabTitle).trim().slice(0, 80) : undefined,
      fields,
      defaultTags: defaultTags && defaultTags.length > 0 ? defaultTags : undefined,
      createdAt: typeof item.createdAt === 'string' && item.createdAt ? item.createdAt : nowIso,
      updatedAt: typeof item.updatedAt === 'string' && item.updatedAt ? item.updatedAt : nowIso,
    });
  }
  return out;
}

function sanitizeFrontPageDesign(raw?: Partial<FrontPageDesignConfig>): FrontPageDesignConfig {
  const archList: FrontPageLayoutArchitecture[] = [
    'amazon_marketplace_hub',
    'flipkart_deals_grid',
    'myntra_fashion_studio',
    'famita_editorial_lookbook',
    'jordan_athletic_split',
    'meesho_value_bazaar',
    'zara_avant_garde',
    'apple_bento_flagship',
    'ebay_curated_marketplace',
    'etsy_artisan_masonry',
    'woodmart_tabbed_showroom',
    'tanishq_atelier_vault',
  ];
  const heroModes: FrontPageHeroLayoutMode[] = [
    'split_showcase',
    'full_cinematic',
    'minimal_framed',
    'editorial_asymmetric',
    'lookbook_mosaic',
    'marketplace_sidebar_hero',
    'bento_hero_split',
  ];
  const cardStyles: FrontPageCardStyleMode[] = [
    'marketplace_dense',
    'fashion_lookbook',
    'bento_minimal',
    'streetwear_drop',
    'artisan_editorial',
    'value_social_card',
  ];
  const catNavModes: FrontPageCategoryNavMode[] = [
    'none',
    'circular_rail',
    'department_sidebar',
    'collection_tabs',
    'price_tiers',
  ];
  const bandModes: FrontPageShowcaseBandMode[] = [
    'none',
    'bento_5_tile',
    'deals_carousel_strip',
    'editorial_3_pillar',
    'shop_the_look_pair',
  ];
  const cardAspects: FrontPageDesignConfig['cardAspect'][] = ['4/3', '4/5', '1/1', '3/4'];
  const elevations: FrontPageDesignConfig['surfaceElevation'][] = [
    'flat_hairline',
    'soft_shadow',
    'bold_border',
  ];
  const rhythms: FrontPageDesignConfig['sectionRhythm'][] = [
    'balanced',
    'airy_lookbook',
    'dense_grid',
    'bold_editorial',
  ];
  const cols = raw?.gridColumnsDesktop;
  return {
    presetId:
      typeof raw?.presetId === 'number' && Number.isFinite(raw.presetId)
        ? Math.max(1, Math.min(500, Math.round(raw.presetId)))
        : DEFAULT_FRONT_PAGE_DESIGN.presetId,
    architecture: archList.includes(raw?.architecture as FrontPageLayoutArchitecture)
      ? (raw!.architecture as FrontPageLayoutArchitecture)
      : DEFAULT_FRONT_PAGE_DESIGN.architecture,
    heroLayoutMode: heroModes.includes(raw?.heroLayoutMode as FrontPageHeroLayoutMode)
      ? (raw!.heroLayoutMode as FrontPageHeroLayoutMode)
      : DEFAULT_FRONT_PAGE_DESIGN.heroLayoutMode,
    cardStyle: cardStyles.includes(raw?.cardStyle as FrontPageCardStyleMode)
      ? (raw!.cardStyle as FrontPageCardStyleMode)
      : DEFAULT_FRONT_PAGE_DESIGN.cardStyle,
    categoryNavMode: catNavModes.includes(raw?.categoryNavMode as FrontPageCategoryNavMode)
      ? (raw!.categoryNavMode as FrontPageCategoryNavMode)
      : DEFAULT_FRONT_PAGE_DESIGN.categoryNavMode,
    showcaseBandMode: bandModes.includes(raw?.showcaseBandMode as FrontPageShowcaseBandMode)
      ? (raw!.showcaseBandMode as FrontPageShowcaseBandMode)
      : DEFAULT_FRONT_PAGE_DESIGN.showcaseBandMode,
    cardAspect: cardAspects.includes(raw?.cardAspect as FrontPageDesignConfig['cardAspect'])
      ? (raw!.cardAspect as FrontPageDesignConfig['cardAspect'])
      : DEFAULT_FRONT_PAGE_DESIGN.cardAspect,
    cardRadiusPx:
      typeof raw?.cardRadiusPx === 'number' && Number.isFinite(raw.cardRadiusPx)
        ? Math.max(0, Math.min(28, Math.round(raw.cardRadiusPx)))
        : DEFAULT_FRONT_PAGE_DESIGN.cardRadiusPx,
    gridColumnsDesktop: cols === 2 ? 2 : cols === 5 ? 5 : cols === 4 ? 4 : 3,
    mobileGridColumns: raw?.mobileGridColumns === 1 ? 1 : 2,
    surfaceElevation: elevations.includes(raw?.surfaceElevation as FrontPageDesignConfig['surfaceElevation'])
      ? (raw!.surfaceElevation as FrontPageDesignConfig['surfaceElevation'])
      : DEFAULT_FRONT_PAGE_DESIGN.surfaceElevation,
    sectionRhythm: rhythms.includes(raw?.sectionRhythm as FrontPageDesignConfig['sectionRhythm'])
      ? (raw!.sectionRhythm as FrontPageDesignConfig['sectionRhythm'])
      : DEFAULT_FRONT_PAGE_DESIGN.sectionRhythm,
  };
}

function sanitizeCategoryPageConfig(raw?: Partial<CategoryPageConfig>): CategoryPageConfig {
  const densities: CategoryPageMobileDensity[] = ['comfortable', 'compact', 'ultra_compact'];
  const ctas: CategoryPageMobileCtaLayout[] = [
    'stacked_full',
    'side_by_side',
    'add_only',
    'compact_pills',
  ];
  const filters: CategoryPageMobileFilterLayout[] = [
    'horizontal_scroll',
    'collapsible_drawer',
    'stacked_pills',
  ];
  const mCols = raw?.mobileColumns;
  const tCols = raw?.tabletColumns;
  const dCols = raw?.desktopColumns;

  const rawDensity = String(raw?.mobileCardDensity || '');
  const mappedDensity =
    rawDensity === 'airy'
      ? 'comfortable'
      : rawDensity === 'balanced'
        ? 'compact'
        : rawDensity;
  const rawCta = String(raw?.mobileCtaLayout || '');
  const mappedCta =
    rawCta === 'stacked'
      ? 'stacked_full'
      : rawCta === 'icon_compact'
        ? 'compact_pills'
        : rawCta;
  const rawFilter = String(raw?.mobileFilterLayout || '');
  const mappedFilter =
    rawFilter === 'drawer_sheet'
      ? 'collapsible_drawer'
      : rawFilter === 'accordion_pills'
        ? 'stacked_pills'
        : rawFilter;

  return {
    mobileColumns: mCols === 1 ? 1 : 2,
    tabletColumns: tCols === 3 ? 3 : 2,
    desktopColumns:
      dCols === 'inherit' || dCols === 2 || dCols === 3 || dCols === 4 || dCols === 5
        ? dCols
        : DEFAULT_CATEGORY_PAGE_CONFIG.desktopColumns,
    mobileCardDensity: densities.includes(mappedDensity as CategoryPageMobileDensity)
      ? (mappedDensity as CategoryPageMobileDensity)
      : DEFAULT_CATEGORY_PAGE_CONFIG.mobileCardDensity,
    mobileCtaLayout: ctas.includes(mappedCta as CategoryPageMobileCtaLayout)
      ? (mappedCta as CategoryPageMobileCtaLayout)
      : DEFAULT_CATEGORY_PAGE_CONFIG.mobileCtaLayout,
    mobileFilterLayout: filters.includes(mappedFilter as CategoryPageMobileFilterLayout)
      ? (mappedFilter as CategoryPageMobileFilterLayout)
      : DEFAULT_CATEGORY_PAGE_CONFIG.mobileFilterLayout,
    mobileShowBanner:
      typeof raw?.mobileShowBanner === 'boolean'
        ? raw.mobileShowBanner
        : DEFAULT_CATEGORY_PAGE_CONFIG.mobileShowBanner,
    mobileShowExcerpt:
      typeof raw?.mobileShowExcerpt === 'boolean'
        ? raw.mobileShowExcerpt
        : DEFAULT_CATEGORY_PAGE_CONFIG.mobileShowExcerpt,
    mobileShowRatingAndOrigin:
      typeof raw?.mobileShowRatingAndOrigin === 'boolean'
        ? raw.mobileShowRatingAndOrigin
        : DEFAULT_CATEGORY_PAGE_CONFIG.mobileShowRatingAndOrigin,
    mobileStickySortBar:
      typeof raw?.mobileStickySortBar === 'boolean'
        ? raw.mobileStickySortBar
        : DEFAULT_CATEGORY_PAGE_CONFIG.mobileStickySortBar,
    showDesktopSidebarFilters:
      typeof raw?.showDesktopSidebarFilters === 'boolean'
        ? raw.showDesktopSidebarFilters
        : raw?.categoryMenuOrientation === 'horizontal'
          ? false
          : raw?.categoryMenuOrientation === 'vertical'
            ? true
            : DEFAULT_CATEGORY_PAGE_CONFIG.showDesktopSidebarFilters,
    categoryMenuOrientation:
      raw?.categoryMenuOrientation === 'horizontal' || raw?.categoryMenuOrientation === 'vertical'
        ? raw.categoryMenuOrientation
        : typeof raw?.showDesktopSidebarFilters === 'boolean'
          ? raw.showDesktopSidebarFilters
            ? 'vertical'
            : 'horizontal'
          : DEFAULT_CATEGORY_PAGE_CONFIG.categoryMenuOrientation,
    mobileCategoryMenuOrientation:
      raw?.mobileCategoryMenuOrientation === 'horizontal' ||
      raw?.mobileCategoryMenuOrientation === 'vertical'
        ? raw.mobileCategoryMenuOrientation
        : DEFAULT_CATEGORY_PAGE_CONFIG.mobileCategoryMenuOrientation,
    categorySidebarSide:
      raw?.categorySidebarSide === 'right' || raw?.categorySidebarSide === 'left'
        ? raw.categorySidebarSide
        : DEFAULT_CATEGORY_PAGE_CONFIG.categorySidebarSide,
    categoryMenuSwitchDesktop:
      typeof raw?.categoryMenuSwitchDesktop === 'boolean'
        ? raw.categoryMenuSwitchDesktop
        : DEFAULT_CATEGORY_PAGE_CONFIG.categoryMenuSwitchDesktop,
    categoryMenuSwitchMobile:
      typeof raw?.categoryMenuSwitchMobile === 'boolean'
        ? raw.categoryMenuSwitchMobile
        : DEFAULT_CATEGORY_PAGE_CONFIG.categoryMenuSwitchMobile,
    showCurrencySwitcher:
      typeof raw?.showCurrencySwitcher === 'boolean'
        ? raw.showCurrencySwitcher
        : DEFAULT_CATEGORY_PAGE_CONFIG.showCurrencySwitcher,
    customColorsEnabled: Boolean(raw?.customColorsEnabled),
    bgColor: isSafeThemeColor(raw?.bgColor)
      ? raw.bgColor.trim()
      : DEFAULT_CATEGORY_PAGE_CONFIG.bgColor,
    surfaceBgColor: isSafeThemeColor(raw?.surfaceBgColor)
      ? raw.surfaceBgColor.trim()
      : DEFAULT_CATEGORY_PAGE_CONFIG.surfaceBgColor,
    textColor: isSafeThemeColor(raw?.textColor)
      ? raw.textColor.trim()
      : DEFAULT_CATEGORY_PAGE_CONFIG.textColor,
    mutedTextColor: isSafeThemeColor(raw?.mutedTextColor)
      ? raw.mutedTextColor.trim()
      : DEFAULT_CATEGORY_PAGE_CONFIG.mutedTextColor,
    accentColor: isSafeThemeColor(raw?.accentColor)
      ? raw.accentColor.trim()
      : DEFAULT_CATEGORY_PAGE_CONFIG.accentColor,
    borderColor: isSafeThemeColor(raw?.borderColor)
      ? raw.borderColor.trim()
      : DEFAULT_CATEGORY_PAGE_CONFIG.borderColor,
  };
}

function sanitizeContactPageConfig(raw?: Partial<ContactPageConfig>): ContactPageConfig {
  const s = (v: unknown, def: string, max = 300) =>
    typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : def;
  const faqs: ContactFaqItem[] = Array.isArray(raw?.faqs)
    ? raw!.faqs
        .slice(0, 16)
        .map((f, idx) => ({
          id: typeof f?.id === 'string' && f.id.trim() ? f.id.trim().slice(0, 64) : `cfaq-${idx + 1}`,
          question: String(f?.question || '').trim().slice(0, 220),
          answer: String(f?.answer || '').trim().slice(0, 800),
        }))
        .filter((f) => f.question && f.answer)
    : DEFAULT_CONTACT_PAGE_CONFIG.faqs;
  const subjectOptions: string[] = Array.isArray(raw?.subjectOptions)
    ? raw!.subjectOptions.map((o) => String(o || '').trim().slice(0, 100)).filter(Boolean).slice(0, 12)
    : DEFAULT_CONTACT_PAGE_CONFIG.subjectOptions;
  return {
    eyebrow: s(raw?.eyebrow, DEFAULT_CONTACT_PAGE_CONFIG.eyebrow, 120),
    heading: s(raw?.heading, DEFAULT_CONTACT_PAGE_CONFIG.heading, 180),
    subtitle: s(raw?.subtitle, DEFAULT_CONTACT_PAGE_CONFIG.subtitle, 420),
    officeTitle: s(raw?.officeTitle, DEFAULT_CONTACT_PAGE_CONFIG.officeTitle || 'Sanctum Studio & Dispatch Desk', 140),
    officeAddress: s(raw?.officeAddress, DEFAULT_CONTACT_PAGE_CONFIG.officeAddress, 320),
    workingHours: s(raw?.workingHours, DEFAULT_CONTACT_PAGE_CONFIG.workingHours, 160),
    whatsappNumber: s(raw?.whatsappNumber, DEFAULT_CONTACT_PAGE_CONFIG.whatsappNumber || '', 40),
    mapEmbedNote: s(raw?.mapEmbedNote, DEFAULT_CONTACT_PAGE_CONFIG.mapEmbedNote || '', 240),
    showMapCard: typeof raw?.showMapCard === 'boolean' ? raw.showMapCard : DEFAULT_CONTACT_PAGE_CONFIG.showMapCard,
    showFaqSection: typeof raw?.showFaqSection === 'boolean' ? raw.showFaqSection : DEFAULT_CONTACT_PAGE_CONFIG.showFaqSection,
    showDirectChannels: typeof raw?.showDirectChannels === 'boolean' ? raw.showDirectChannels : DEFAULT_CONTACT_PAGE_CONFIG.showDirectChannels,
    formHeading: s(raw?.formHeading, DEFAULT_CONTACT_PAGE_CONFIG.formHeading, 120),
    submitButtonText: s(raw?.submitButtonText, DEFAULT_CONTACT_PAGE_CONFIG.submitButtonText, 60),
    subjectOptions: subjectOptions.length > 0 ? subjectOptions : DEFAULT_CONTACT_PAGE_CONFIG.subjectOptions,
    faqs,
    customColorsEnabled: Boolean(raw?.customColorsEnabled),
    bgColor: isSafeThemeColor(raw?.bgColor) ? raw!.bgColor!.trim() : DEFAULT_CONTACT_PAGE_CONFIG.bgColor,
    surfaceBgColor: isSafeThemeColor(raw?.surfaceBgColor) ? raw!.surfaceBgColor!.trim() : DEFAULT_CONTACT_PAGE_CONFIG.surfaceBgColor,
    accentColor: isSafeThemeColor(raw?.accentColor) ? raw!.accentColor!.trim() : DEFAULT_CONTACT_PAGE_CONFIG.accentColor,
    textColor: isSafeThemeColor(raw?.textColor) ? raw!.textColor!.trim() : DEFAULT_CONTACT_PAGE_CONFIG.textColor,
    mutedTextColor: isSafeThemeColor(raw?.mutedTextColor) ? raw!.mutedTextColor!.trim() : DEFAULT_CONTACT_PAGE_CONFIG.mutedTextColor,
    borderColor: isSafeThemeColor(raw?.borderColor) ? raw!.borderColor!.trim() : DEFAULT_CONTACT_PAGE_CONFIG.borderColor,
  };
}

function sanitizeStorefrontShipping(
  raw?: Partial<StorefrontShippingDisplayConfig>,
): StorefrontShippingDisplayConfig {
  const cleanStr = (v: unknown, def: string, max = 220) =>
    typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : def;
  const rawOverrides =
    raw?.categoryOverrides && typeof raw.categoryOverrides === 'object' ? raw.categoryOverrides : {};
  const categoryOverrides: Record<string, CategoryShippingOverride> = {};
  for (const [k, val] of Object.entries(rawOverrides)) {
    const cleanKey = String(k || '').trim().slice(0, 80);
    if (!cleanKey || !val || typeof val !== 'object') continue;
    categoryOverrides[cleanKey] = {
      enabled: val.enabled !== false,
      pinCheckerTitle:
        typeof val.pinCheckerTitle === 'string' ? val.pinCheckerTitle.trim().slice(0, 180) : undefined,
      pinCheckerSublabel:
        typeof val.pinCheckerSublabel === 'string'
          ? val.pinCheckerSublabel.trim().slice(0, 160)
          : undefined,
      pinCheckerPlaceholder:
        typeof val.pinCheckerPlaceholder === 'string'
          ? val.pinCheckerPlaceholder.trim().slice(0, 140)
          : undefined,
      trustPromise1:
        typeof val.trustPromise1 === 'string' ? val.trustPromise1.trim().slice(0, 180) : undefined,
      trustPromise2:
        typeof val.trustPromise2 === 'string' ? val.trustPromise2.trim().slice(0, 180) : undefined,
      trustPromise3:
        typeof val.trustPromise3 === 'string' ? val.trustPromise3.trim().slice(0, 180) : undefined,
      trustPromise4:
        typeof val.trustPromise4 === 'string' ? val.trustPromise4.trim().slice(0, 180) : undefined,
      preferredCourierIds: Array.isArray(val.preferredCourierIds)
        ? val.preferredCourierIds.map((id) => String(id).trim()).filter(Boolean).slice(0, 20)
        : undefined,
      customShippingFeeInr:
        typeof val.customShippingFeeInr === 'number' && Number.isFinite(val.customShippingFeeInr)
          ? Math.max(0, Math.round(val.customShippingFeeInr))
          : undefined,
      freeShippingAboveInr:
        typeof val.freeShippingAboveInr === 'number' && Number.isFinite(val.freeShippingAboveInr)
          ? Math.max(0, Math.round(val.freeShippingAboveInr))
          : undefined,
      estimatedDaysOverride:
        typeof val.estimatedDaysOverride === 'string'
          ? val.estimatedDaysOverride.trim().slice(0, 80)
          : undefined,
    };
  }
  return {
    pinCheckerEnabled:
      typeof raw?.pinCheckerEnabled === 'boolean'
        ? raw.pinCheckerEnabled
        : DEFAULT_STOREFRONT_SHIPPING_DISPLAY.pinCheckerEnabled,
    pinCheckerTitle: cleanStr(
      raw?.pinCheckerTitle,
      DEFAULT_STOREFRONT_SHIPPING_DISPLAY.pinCheckerTitle,
    ),
    pinCheckerSublabel: cleanStr(
      raw?.pinCheckerSublabel,
      DEFAULT_STOREFRONT_SHIPPING_DISPLAY.pinCheckerSublabel,
    ),
    pinCheckerPlaceholder: cleanStr(
      raw?.pinCheckerPlaceholder,
      DEFAULT_STOREFRONT_SHIPPING_DISPLAY.pinCheckerPlaceholder,
    ),
    pinCheckerButtonText: cleanStr(
      raw?.pinCheckerButtonText,
      DEFAULT_STOREFRONT_SHIPPING_DISPLAY.pinCheckerButtonText,
      40,
    ),
    autoSelectMostAffordable:
      typeof raw?.autoSelectMostAffordable === 'boolean'
        ? raw.autoSelectMostAffordable
        : DEFAULT_STOREFRONT_SHIPPING_DISPLAY.autoSelectMostAffordable,
    trustPromise1: cleanStr(raw?.trustPromise1, DEFAULT_STOREFRONT_SHIPPING_DISPLAY.trustPromise1),
    trustPromise2: cleanStr(raw?.trustPromise2, DEFAULT_STOREFRONT_SHIPPING_DISPLAY.trustPromise2),
    trustPromise3: cleanStr(raw?.trustPromise3, DEFAULT_STOREFRONT_SHIPPING_DISPLAY.trustPromise3),
    trustPromise4: cleanStr(raw?.trustPromise4, DEFAULT_STOREFRONT_SHIPPING_DISPLAY.trustPromise4),
    homeTrustShippingTitle: cleanStr(
      raw?.homeTrustShippingTitle,
      DEFAULT_STOREFRONT_SHIPPING_DISPLAY.homeTrustShippingTitle,
    ),
    homeTrustShippingSubtitle: cleanStr(
      raw?.homeTrustShippingSubtitle,
      DEFAULT_STOREFRONT_SHIPPING_DISPLAY.homeTrustShippingSubtitle,
    ),
    cartDeliveryBadgeText: cleanStr(
      raw?.cartDeliveryBadgeText,
      DEFAULT_STOREFRONT_SHIPPING_DISPLAY.cartDeliveryBadgeText,
    ),
    cartDrawerSubtotalLabel: cleanStr(
      raw?.cartDrawerSubtotalLabel,
      DEFAULT_STOREFRONT_SHIPPING_DISPLAY.cartDrawerSubtotalLabel,
    ),
    preferredCourierIds: Array.isArray(raw?.preferredCourierIds)
      ? raw!.preferredCourierIds.map((id) => String(id).trim()).filter(Boolean).slice(0, 20)
      : [],
    categoryOverrides,
  };
}

function parseCategoryBannerRows(
  raw: unknown,
  fallbackCat: Pick<CategoryHighlight, 'name' | 'subtitle' | 'imageUrl'>,
): CategoryBannerRow[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const allowedLayouts: CategoryBannerLayout[] = ['1/1', '1/2', '1/3', '1/4', 'custom'];
  const fallbackImg =
    isSafeImageUrl(fallbackCat.imageUrl)
      ? fallbackCat.imageUrl
      : '/src/assets/images/banner_temple_brass_1796473734125.jpg';
  const rows: CategoryBannerRow[] = [];
  for (let i = 0; i < raw.length && rows.length < 12; i++) {
    const row = raw[i] as Partial<CategoryBannerRow>;
    if (!row || typeof row !== 'object') continue;
    const layout: CategoryBannerLayout = allowedLayouts.includes(row.layout as CategoryBannerLayout)
      ? (row.layout as CategoryBannerLayout)
      : '1/2';
    const rawBanners = Array.isArray(row.banners) ? row.banners : [];
    const banners: BannerBlock[] = [];
    for (let j = 0; j < rawBanners.length && banners.length < 8; j++) {
      const b = rawBanners[j] as Partial<BannerBlock>;
      if (!b || typeof b !== 'object') continue;
      const imgUrl = String(b.imageUrl || '').trim();
      const vidUrl = String(b.videoUrl || '').trim();
      banners.push({
        eyebrow: String(b.eyebrow || fallbackCat.name || 'Collection').trim().slice(0, 80),
        title: String(b.title || `${fallbackCat.name || 'Store'} Banner`).trim().slice(0, 120),
        subtitle: String(b.subtitle || fallbackCat.subtitle || '').trim().slice(0, 320),
        ctaLabel: String(b.ctaLabel || 'Explore Collection').trim().slice(0, 60),
        targetCategory: String(b.targetCategory || fallbackCat.name || 'all').trim().slice(0, 80),
        mediaType: b.mediaType === 'video' ? 'video' : 'image',
        imageUrl: isSafeImageUrl(imgUrl) ? imgUrl : fallbackImg,
        videoUrl: vidUrl && isSafeImageUrl(vidUrl) ? vidUrl : undefined,
        widthMode:
          b.widthMode === 'full' || b.widthMode === 'custom' || b.widthMode === 'inherit'
            ? b.widthMode
            : undefined,
        sidePaddingPx:
          typeof b.sidePaddingPx === 'number' && Number.isFinite(b.sidePaddingPx)
            ? Math.max(0, Math.min(200, Math.round(b.sidePaddingPx)))
            : undefined,
      });
    }
    rows.push({
      id: typeof row.id === 'string' && row.id.trim() ? row.id.trim().slice(0, 80) : `cat-row-${i + 1}`,
      layout,
      fullScreen: Boolean(row.fullScreen),
      enabled: row.enabled !== false,
      banners,
    });
  }
  return rows;
}

function mergeSettings(saved?: Partial<StoreSettings>): StoreSettings {
  const savedCurrency = saved?.currency;
  const savedGateways = Array.isArray(saved?.gateways) ? saved.gateways : [];
  const mergedGateways = DEFAULT_GATEWAYS.map((def) => {
    const match = savedGateways.find((g) => g.id === def.id);
    return match ? {...def, ...match} : def;
  });
  const savedHomepage = saved?.homepage;
  const rawCats =
    Array.isArray(savedHomepage?.categories) && savedHomepage.categories.length > 0
      ? savedHomepage.categories
      : DEFAULT_HOMEPAGE_CONTENT.categories;

  const mergedCategories: CategoryHighlight[] = rawCats.map((cat) => {
    const defCat = DEFAULT_HOMEPAGE_CONTENT.categories.find(
      (d) => d.id === cat.id || d.name.toLowerCase() === cat.name.toLowerCase(),
    );
    const fallbackBanners = makeDefaultCategoryBanners(
      cat.name,
      cat.imageUrl || '/src/assets/images/banner_rudraksha_japa_1796473734777.jpg',
      '/src/assets/images/banner_temple_brass_1796473734125.jpg',
      '/src/assets/images/banner_sphatik_puja_1796473734080.jpg',
    );
    return {
      ...cat,
      slug: cat.slug || defCat?.slug || sanitizeSlug(cat.name),
      customPermalink: sanitizeCustomPermalink(cat.customPermalink),
      showOnHome: typeof cat.showOnHome === 'boolean' ? cat.showOnHome : true,
      countdownEnabled:
        typeof cat.countdownEnabled === 'boolean'
          ? cat.countdownEnabled
          : Boolean(defCat?.countdownEnabled),
      countdownLabel: cat.countdownLabel || defCat?.countdownLabel || `${cat.name} Offer Ends In`,
      countdownEndsAt: cat.countdownEndsAt || defCat?.countdownEndsAt || '',
      splitLeftBanner: {
        ...(defCat?.splitLeftBanner || fallbackBanners.splitLeftBanner),
        ...(cat.splitLeftBanner || {}),
      },
      splitRightBanner: {
        ...(defCat?.splitRightBanner || fallbackBanners.splitRightBanner),
        ...(cat.splitRightBanner || {}),
      },
      fullBanner: {
        ...(defCat?.fullBanner || fallbackBanners.fullBanner),
        ...(cat.fullBanner || {}),
      },
      imageMotion: cat.imageMotion ? sanitizeImageMotion(cat.imageMotion) : undefined,
      bannerRows: Array.isArray(cat.bannerRows)
        ? parseCategoryBannerRows(cat.bannerRows, cat)
        : undefined,
    };
  });

  return {
    siteUrl: typeof saved?.siteUrl === 'string' ? saved.siteUrl.trim().slice(0, 200) : DEFAULT_SETTINGS.siteUrl,
    seo: sanitizeSeoSuiteConfig(saved?.seo),
    loginPanels: sanitizeLoginPanelsConfig(saved?.loginPanels),
    cartPageConfig: sanitizeCartPageConfig(saved?.cartPageConfig),
    checkoutPageConfig: sanitizeCheckoutPageConfig(saved?.checkoutPageConfig),
    websiteName: (saved?.websiteName || DEFAULT_SETTINGS.websiteName).trim(),
    websiteTagline: (saved?.websiteTagline ?? DEFAULT_SETTINGS.websiteTagline).trim(),
    headerPreset: saved?.headerPreset || DEFAULT_SETTINGS.headerPreset,
    menuStyleId: Math.max(1, Math.min(100, Number(saved?.menuStyleId || 1))),
    sideMenuStyleId: Math.max(1, Math.min(100, Number(saved?.sideMenuStyleId || 1))),
    desktopSideMenuEnabled:
      typeof saved?.desktopSideMenuEnabled === 'boolean'
        ? saved.desktopSideMenuEnabled
        : Boolean(DEFAULT_SETTINGS.desktopSideMenuEnabled),
    desktopSideMenuPosition:
      saved?.desktopSideMenuPosition === 'right' ? 'right' : 'left',
    storeThemePresetId: Math.max(1, Math.min(500, Number(saved?.storeThemePresetId || 191))),
    frontPageDesign: sanitizeFrontPageDesign(saved?.frontPageDesign),
    categoryPageStyleId: Math.max(
      1,
      Math.min(200, Number(saved?.categoryPageStyleId || 71)),
    ),
    categoryPageConfig: sanitizeCategoryPageConfig(saved?.categoryPageConfig),
    contactPageStyleId: Math.max(1, Math.min(100, Number(saved?.contactPageStyleId || 1))),
    contactPageConfig: sanitizeContactPageConfig(saved?.contactPageConfig),
    defaultPageStyleId: Math.max(1, Math.min(100, Number(saved?.defaultPageStyleId || 1))),
    defaultPostStyleId: Math.max(1, Math.min(100, Number(saved?.defaultPostStyleId || 2))),
    ajaxSearchStyleId: Math.max(1, Math.min(100, Number(saved?.ajaxSearchStyleId || 1))),
    ajaxSearchDesktopPlacement:
      saved?.ajaxSearchDesktopPlacement === 'inside_menu' ||
      saved?.ajaxSearchDesktopPlacement === 'header_inline' ||
      saved?.ajaxSearchDesktopPlacement === 'below_header' ||
      saved?.ajaxSearchDesktopPlacement === 'bottom_floating_bar'
        ? saved.ajaxSearchDesktopPlacement
        : 'header_inline',
    ajaxSearchMobilePlacement:
      saved?.ajaxSearchMobilePlacement === 'inside_menu' ||
      saved?.ajaxSearchMobilePlacement === 'header_inline' ||
      saved?.ajaxSearchMobilePlacement === 'below_header' ||
      saved?.ajaxSearchMobilePlacement === 'bottom_floating_bar'
        ? saved.ajaxSearchMobilePlacement
        : 'below_header',
    cartWidgetStyleId: Math.max(1, Math.min(100, Number(saved?.cartWidgetStyleId || 1))),
    cartDesktopPlacement:
      saved?.cartDesktopPlacement === 'inside_menu' ||
      saved?.cartDesktopPlacement === 'header_right' ||
      saved?.cartDesktopPlacement === 'floating_corner' ||
      saved?.cartDesktopPlacement === 'bottom_floating_bar'
        ? saved.cartDesktopPlacement
        : 'header_right',
    cartMobilePlacement:
      saved?.cartMobilePlacement === 'inside_menu' ||
      saved?.cartMobilePlacement === 'header_right' ||
      saved?.cartMobilePlacement === 'floating_corner' ||
      saved?.cartMobilePlacement === 'bottom_floating_bar'
        ? saved.cartMobilePlacement
        : 'header_right',
    buttonStyleId: Math.max(1, Math.min(200, Number(saved?.buttonStyleId || 1))),
    buttonColors: sanitizeButtonColorsConfig(saved?.buttonColors),
    productPageStyleId: Math.max(1, Math.min(100, Number(saved?.productPageStyleId || 1))),
    productReviewStyleId: Math.max(1, Math.min(100, Number(saved?.productReviewStyleId || 1))),
    productDescriptionStyleId: Math.max(
      1,
      Math.min(100, Number(saved?.productDescriptionStyleId || 1)),
    ),
    productPageColors: sanitizeProductPageColorsConfig(saved?.productPageColors),
    productDescriptionColors: sanitizeProductDescColorsConfig(saved?.productDescriptionColors),
    cartColors: sanitizeCartColorsConfig(saved?.cartColors),
    logoColors: sanitizeLogoColorsConfig(saved?.logoColors),
    typographySizes: sanitizeTypographySizesConfig(saved?.typographySizes),
    upiDirectConfig: sanitizeUpiDirectConfig(saved?.upiDirectConfig),
    mediaLibrary: sanitizeMediaLibrary(saved?.mediaLibrary),
    mediaTrash: sanitizeMediaTrash(saved?.mediaTrash),
    savedSizeCharts: sanitizeSavedSizeCharts(saved?.savedSizeCharts),
    savedProductSpecTemplates: sanitizeSavedProductSpecTemplates(saved?.savedProductSpecTemplates),
    customShortcodes: sanitizeCustomShortcodes(saved?.customShortcodes),
    globalShowAddToCart:
      typeof saved?.globalShowAddToCart === 'boolean' ? saved.globalShowAddToCart : true,
    globalShowBuyNow:
      typeof saved?.globalShowBuyNow === 'boolean' ? saved.globalShowBuyNow : true,
    storefrontFeatures: sanitizeStorefrontFeatures(saved?.storefrontFeatures),
    theme: sanitizeThemeConfig(saved?.theme),
    geolocationEnabled:
      typeof saved?.geolocationEnabled === 'boolean'
        ? saved.geolocationEnabled
        : DEFAULT_SETTINGS.geolocationEnabled,
    hideOutOfStock:
      typeof saved?.hideOutOfStock === 'boolean'
        ? saved.hideOutOfStock
        : DEFAULT_SETTINGS.hideOutOfStock,
    currency: {
      defaultCurrency: savedCurrency?.defaultCurrency || DEFAULT_SETTINGS.currency.defaultCurrency,
      enabledCurrencies:
        Array.isArray(savedCurrency?.enabledCurrencies) && savedCurrency.enabledCurrencies.length > 0
          ? savedCurrency.enabledCurrencies
          : DEFAULT_SETTINGS.currency.enabledCurrencies,
      rates: {
        ...DEFAULT_SETTINGS.currency.rates,
        ...(savedCurrency?.rates || {}),
        INR: 1,
      },
      decimalPlaces: savedCurrency?.decimalPlaces ?? 2,
      weightUnit: savedCurrency?.weightUnit || 'kg',
      dimensionUnit: savedCurrency?.dimensionUnit || 'cm',
      defaultLanguage: savedCurrency?.defaultLanguage || 'en',
    },
    gateways: mergedGateways,
    shiprocket: {
      ...DEFAULT_SETTINGS.shiprocket,
      ...(saved?.shiprocket || {}),
    },
    shippingMethods:
      Array.isArray(saved?.shippingMethods)
        ? saved.shippingMethods
        : DEFAULT_SHIPPING_METHODS,
    courierPartners: DEFAULT_COURIER_PARTNERS.map((def) => {
      const match = saved?.courierPartners?.find((c) => c.id === def.id);
      return match ? {...def, ...match} : def;
    }).concat(
      (saved?.courierPartners || []).filter(
        (c) => !DEFAULT_COURIER_PARTNERS.some((def) => def.id === c.id),
      ),
    ),
    storefrontShipping: sanitizeStorefrontShipping(saved?.storefrontShipping),
    email: {
      ...DEFAULT_SETTINGS.email,
      ...(saved?.email || {}),
      providerId:
        typeof saved?.email?.providerId === 'string' &&
        WORLDWIDE_EMAIL_PROVIDERS.some((p) => p.id === saved.email?.providerId)
          ? saved.email.providerId
          : DEFAULT_SETTINGS.email.providerId,
      transportMode: saved?.email?.transportMode === 'api' ? 'api' : 'smtp',
      securityMode:
        saved?.email?.securityMode === 'ssl_tls' ||
        saved?.email?.securityMode === 'starttls' ||
        saved?.email?.securityMode === 'none'
          ? saved.email.securityMode
          : 'auto',
      apiRegionDc:
        saved?.email?.apiRegionDc === 'com' ||
        saved?.email?.apiRegionDc === 'eu' ||
        saved?.email?.apiRegionDc === 'com.au' ||
        saved?.email?.apiRegionDc === 'jp'
          ? saved.email.apiRegionDc
          : 'in',
      apiEndpointUrl:
        typeof saved?.email?.apiEndpointUrl === 'string' &&
        isSafeExternalUrl(saved.email.apiEndpointUrl)
          ? saved.email.apiEndpointUrl.trim().slice(0, 300)
          : '',
      zohoAccountId:
        typeof saved?.email?.zohoAccountId === 'string'
          ? saved.email.zohoAccountId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
          : '',
      templates: {
        ...DEFAULT_EMAIL_TEMPLATES,
        ...(saved?.email?.templates || {}),
      },
      emailLayout: sanitizeEmailLayoutConfig(
        saved?.email?.emailLayout || DEFAULT_SETTINGS.email.emailLayout,
      ),
    },
    sms: sanitizeSmsConfig(saved?.sms),
    auth: {
      ...DEFAULT_AUTH_CONFIG,
      ...(saved?.auth || {}),
      ...resolvePortalPaths(saved?.auth),
      allowedAdminEmails: Array.isArray(saved?.auth?.allowedAdminEmails)
        ? saved.auth.allowedAdminEmails.map((e) => String(e).trim().toLowerCase()).filter(Boolean)
        : DEFAULT_AUTH_CONFIG.allowedAdminEmails,
      otpTemplate: {
        ...DEFAULT_OTP_TEMPLATE,
        ...(saved?.auth?.otpTemplate || {}),
      },
    },
    homepage: {
      brandLogoUrl: savedHomepage?.brandLogoUrl ?? DEFAULT_HOMEPAGE_CONTENT.brandLogoUrl ?? '',
      brandLogoPreset: savedHomepage?.brandLogoPreset || 'lotus',
      brandLogoStyle: {
        ...DEFAULT_BRAND_LOGO_STYLE,
        ...(savedHomepage?.brandLogoStyle || {}),
      },
      layoutSpacing: {
        ...DEFAULT_LAYOUT_SPACING,
        ...(savedHomepage?.layoutSpacing || {}),
      },
      topHeader: {
        ...DEFAULT_TOP_HEADER_CMS,
        ...(savedHomepage?.topHeader || {}),
      },
      festivalBackdrop: {
        mode: savedHomepage?.festivalBackdrop?.mode || 'auto',
        customMessage: savedHomepage?.festivalBackdrop?.customMessage || '',
      },
      pageCountdown: {
        ...DEFAULT_PAGE_COUNTDOWN,
        ...(savedHomepage?.pageCountdown || {}),
        pages: Array.isArray(savedHomepage?.pageCountdown?.pages)
          ? savedHomepage.pageCountdown.pages
          : DEFAULT_PAGE_COUNTDOWN.pages,
      },
      summerBanner: {
        ...DEFAULT_HOMEPAGE_CONTENT.summerBanner,
        ...(savedHomepage?.summerBanner || {}),
        slides: Array.isArray(savedHomepage?.summerBanner?.slides)
          ? savedHomepage.summerBanner.slides
          : [],
      },
      allSplitLeftBanner: {
        ...DEFAULT_HOMEPAGE_CONTENT.allSplitLeftBanner,
        ...(savedHomepage?.allSplitLeftBanner || {}),
      },
      allSplitRightBanner: {
        ...DEFAULT_HOMEPAGE_CONTENT.allSplitRightBanner,
        ...(savedHomepage?.allSplitRightBanner || {}),
      },
      allSplitRows: Array.isArray(savedHomepage?.allSplitRows)
        ? parseCategoryBannerRows(savedHomepage.allSplitRows, {
            name: 'All Offerings',
            subtitle: 'Handcrafted Sacred Collection',
            imageUrl: DEFAULT_HOMEPAGE_CONTENT.allSplitLeftBanner.imageUrl,
          })
        : undefined,
      categories: mergedCategories,
      sectionOrder: Array.isArray(savedHomepage?.sectionOrder)
        ? savedHomepage.sectionOrder
        : undefined,
      storyBanner: {
        ...DEFAULT_HOMEPAGE_CONTENT.storyBanner,
        ...(savedHomepage?.storyBanner || {}),
      },
      storyBanners: sanitizeStoryBanners(savedHomepage?.storyBanners, {
        ...DEFAULT_HOMEPAGE_CONTENT.storyBanner,
        ...(savedHomepage?.storyBanner || {}),
      }),
      testimonials:
        Array.isArray(savedHomepage?.testimonials) && savedHomepage.testimonials.length > 0
          ? savedHomepage.testimonials
          : DEFAULT_HOMEPAGE_CONTENT.testimonials,
      testimonialConfig: {
        styleId: 1,
        eyebrow: 'Verified Devotee Stories',
        heading: 'Trusted by Homes & Sanctuaries Across India',
        subtitle: 'Auto-sliding devotee reflections · Hover or swipe to pause',
        ...(savedHomepage?.testimonialConfig || {}),
      },
      googleReviews: {
        ...DEFAULT_GOOGLE_REVIEWS,
        ...(savedHomepage?.googleReviews || {}),
        reviews:
          Array.isArray(savedHomepage?.googleReviews?.reviews) &&
          savedHomepage.googleReviews.reviews.length > 0
            ? savedHomepage.googleReviews.reviews
            : DEFAULT_GOOGLE_REVIEWS.reviews,
      },
      footer: {
        ...DEFAULT_FOOTER_BUILDER,
        ...(savedHomepage?.footer || {}),
        rows:
          Array.isArray(savedHomepage?.footer?.rows) && savedHomepage.footer.rows.length > 0
            ? savedHomepage.footer.rows
            : DEFAULT_FOOTER_BUILDER.rows,
      },
      customization: {
        fullWidthLayout: true,
        onePageCheckout: true,
        showTestimonials: true,
        showGoogleReviews: true,
        showHeritageStory: true,
        accentColor: '#7A241D',
        ...(savedHomepage?.customization || {}),
      },
    },
    menu:
      Array.isArray(saved?.menu) && saved.menu.length > 0
        ? saved.menu
        : DEFAULT_MENU_ITEMS,
    reviews: {
      ...DEFAULT_SETTINGS.reviews,
      ...(saved?.reviews || {}),
      questionsEnabled:
        typeof saved?.reviews?.questionsEnabled === 'boolean'
          ? saved.reviews.questionsEnabled
          : true,
      autoPublishQuestions: Boolean(saved?.reviews?.autoPublishQuestions),
    },
    shippingZones:
      Array.isArray(saved?.shippingZones) && saved.shippingZones.length > 0
        ? saved.shippingZones
        : DEFAULT_SETTINGS.shippingZones,
    shippingClasses:
      Array.isArray(saved?.shippingClasses) && saved.shippingClasses.length > 0
        ? saved.shippingClasses
        : DEFAULT_SETTINGS.shippingClasses,
    tax: {
      ...DEFAULT_SETTINGS.tax,
      ...(saved?.tax || {}),
      defaultTaxMode: isValidTaxMode(saved?.tax?.defaultTaxMode)
        ? saved.tax.defaultTaxMode
        : DEFAULT_SETTINGS.tax.defaultTaxMode,
      classes:
        Array.isArray(saved?.tax?.classes) && saved.tax.classes.length > 0
          ? saved.tax.classes
          : DEFAULT_SETTINGS.tax.classes,
    },
    invoice: {
      ...DEFAULT_SETTINGS.invoice,
      ...(saved?.invoice || {}),
    },
    marketing: {
      ...DEFAULT_SETTINGS.marketing,
      ...(saved?.marketing || {}),
    },
    multiSeller: {
      ...DEFAULT_MULTI_SELLER_CONFIG,
      ...(saved?.multiSeller || {}),
      categoryCommissionRates: {
        ...(DEFAULT_MULTI_SELLER_CONFIG.categoryCommissionRates || {}),
        ...(saved?.multiSeller?.categoryCommissionRates || {}),
      },
      membershipPlans:
        Array.isArray(saved?.multiSeller?.membershipPlans) &&
        saved!.multiSeller!.membershipPlans.length > 0
          ? saved!.multiSeller!.membershipPlans
          : DEFAULT_MULTI_SELLER_CONFIG.membershipPlans,
      enabledPayoutGateways:
        Array.isArray(saved?.multiSeller?.enabledPayoutGateways) &&
        saved!.multiSeller!.enabledPayoutGateways.length > 0
          ? saved!.multiSeller!.enabledPayoutGateways
          : DEFAULT_MULTI_SELLER_CONFIG.enabledPayoutGateways,
    },
  };
}

function hydrateProducts(savedProducts?: Product[]): Product[] {
  if (!Array.isArray(savedProducts)) return DEFAULT_PRODUCTS;
  return savedProducts.map((p) => {
    const def = DEFAULT_PRODUCTS.find((d) => d.id === p.id);
    return {
      ...p,
      productType: p.productType || 'simple',
      taxMode: p.taxMode || 'inclusive',
      taxClass: p.taxClass || 'standard',
      backorderMode: p.backorderMode || 'deny',
      lowStockThreshold: p.lowStockThreshold ?? 5,
      weightKg: p.weightKg ?? 0.35,
      tags: Array.isArray(p.tags) ? p.tags : [],
      attributes: Array.isArray(p.attributes) ? p.attributes : [],
      upsellProductIds: Array.isArray(p.upsellProductIds) ? p.upsellProductIds : [],
      crossSellProductIds: Array.isArray(p.crossSellProductIds) ? p.crossSellProductIds : [],
      prepaidBonusEligible: false,
      productOffers: Array.isArray(p.productOffers)
        ? p.productOffers
        : p.productOffers === undefined && def?.productOffers
          ? def.productOffers
          : [],
      countdownEnabled:
        typeof p.countdownEnabled === 'boolean'
          ? p.countdownEnabled
          : p.countdownEnabled === undefined
            ? Boolean(def?.countdownEnabled)
            : false,
      countdownLabel:
        typeof p.countdownLabel === 'string'
          ? p.countdownLabel
          : p.countdownLabel === undefined
            ? def?.countdownLabel
            : '',
      countdownEndsAt:
        typeof p.countdownEndsAt === 'string'
          ? p.countdownEndsAt
          : p.countdownEndsAt === undefined
            ? def?.countdownEndsAt
            : '',
    };
  });
}

let pendingExternalSyncTimer: ReturnType<typeof setTimeout> | null = null;
let latestDbForExternalSync: StoreDatabase | null = null;

function scheduleExternalDbSync(db: StoreDatabase): void {
  const rep = loadDbReplicationConfig(DATA_DIR);
  const env = getExternalDbEnvSummary(DATA_DIR);
  const shouldRun =
    rep.autoSyncMainToSqlite ||
    env.externalConfigured ||
    (rep.autoMirrorBetweenEngines && (rep.mysql.enabled || rep.postgres.enabled));
  if (!shouldRun) return;
  latestDbForExternalSync = db;
  if (pendingExternalSyncTimer) return;
  pendingExternalSyncTimer = setTimeout(() => {
    pendingExternalSyncTimer = null;
    if (latestDbForExternalSync) {
      void syncSnapshotToExternalDb(DATA_DIR, latestDbForExternalSync, 'auto-save');
    }
  }, 600);
}

function loadDatabase(): StoreDatabase {
  ensureDirs();
  initSqliteDatabase(DATA_DIR);
  if (!fs.existsSync(STORE_FILE)) {
    const recovered = recoverCoreStateFromSqlite(DATA_DIR);
    if (recovered && recovered.settings) {
      const recoveredDb: StoreDatabase = {
        products: hydrateProducts(recovered.products),
        orders: Array.isArray(recovered.orders) ? recovered.orders : [],
        nextOrderSeq:
          Array.isArray(recovered.orders) && recovered.orders.length > 0
            ? 1001 + recovered.orders.length
            : 1001,
        adminCredential:
          Array.isArray(recovered.adminUsers) && recovered.adminUsers.length > 0
            ? null
            : (process.env.ADMIN_PASSCODE || '').trim()
              ? null
              : createDemoAdminCredential(),
        adminUsers: Array.isArray(recovered.adminUsers)
          ? (recovered.adminUsers as AdminUserRecord[])
          : [],
        customers: Array.isArray(recovered.customers)
          ? (recovered.customers as CustomerRecord[])
          : [],
        vendors: [],
        vendorPayouts: [],
        vendorWithdrawals: [],
        disputes: [],
        sellerReviews: [],
        vendorInquiries: [],
        questions: [],
        newsletterEmails: [],
        resetCodes: [],
        inquiries: [],
        settings: mergeSettings(recovered.settings),
        subscribers: [],
        emailLogs: [],
        smsLogs: [],
        promoTemplates: makeDefaultPromoTemplates(),
        promoCampaignLogs: [],
        reviews: Array.isArray(recovered.reviews) ? recovered.reviews : [],
        coupons:
          Array.isArray(recovered.coupons) && recovered.coupons.length > 0
            ? recovered.coupons
            : DEFAULT_COUPONS,
        pages:
          Array.isArray(recovered.pages) && recovered.pages.length > 0
            ? recovered.pages
            : DEFAULT_CMS_PAGES,
        webhooks: Array.isArray(recovered.webhooks) ? recovered.webhooks : [],
        webhookLogs: [],
      };
      const tmpFile = `${STORE_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(recoveredDb, null, 2), 'utf8');
      fs.renameSync(tmpFile, STORE_FILE);
      return recoveredDb;
    }

    const initial: StoreDatabase = {
      products: DEFAULT_PRODUCTS,
      orders: [],
      nextOrderSeq: 1001,
      adminCredential: (process.env.ADMIN_PASSCODE || '').trim()
        ? null
        : createDemoAdminCredential(),
      adminUsers: [],
      customers: [],
      vendors: [],
      vendorPayouts: [],
      vendorWithdrawals: [],
      disputes: [],
      sellerReviews: [],
      vendorInquiries: [],
      questions: [],
      newsletterEmails: [],
      resetCodes: [],
      inquiries: [],
      settings: DEFAULT_SETTINGS,
      subscribers: [],
      emailLogs: [],
      smsLogs: [],
      promoTemplates: makeDefaultPromoTemplates(),
      promoCampaignLogs: [],
      reviews: [],
      coupons: DEFAULT_COUPONS,
      pages: DEFAULT_CMS_PAGES,
      webhooks: [],
      webhookLogs: [],
    };
    saveDatabase(initial);
    return initial;
  }
  const raw = fs.readFileSync(STORE_FILE, 'utf8');
  const parsed = JSON.parse(raw) as Partial<StoreDatabase>;
  const loadedAdminUsers = Array.isArray(parsed.adminUsers) ? parsed.adminUsers : [];
  let loadedAdminCred: AdminCredential | null = parsed.adminCredential ?? null;
  if (
    !loadedAdminCred &&
    loadedAdminUsers.length === 0 &&
    !(process.env.ADMIN_PASSCODE || '').trim()
  ) {
    loadedAdminCred = createDemoAdminCredential();
    try {
      const updatedRaw = {...parsed, adminCredential: loadedAdminCred};
      const tmpFile = `${STORE_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(updatedRaw, null, 2), 'utf8');
      fs.renameSync(tmpFile, STORE_FILE);
    } catch {
      // ignore if read-only
    }
  }
  return {
    products: hydrateProducts(parsed.products),
    orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    nextOrderSeq: typeof parsed.nextOrderSeq === 'number' ? parsed.nextOrderSeq : 1001,
    adminCredential: loadedAdminCred,
    adminUsers: loadedAdminUsers,
    customers: Array.isArray(parsed.customers) ? parsed.customers : [],
    vendors: Array.isArray(parsed.vendors) ? parsed.vendors : [],
    vendorPayouts: Array.isArray(parsed.vendorPayouts) ? parsed.vendorPayouts : [],
    vendorWithdrawals: Array.isArray(parsed.vendorWithdrawals) ? parsed.vendorWithdrawals : [],
    disputes: Array.isArray(parsed.disputes) ? parsed.disputes : [],
    sellerReviews: Array.isArray(parsed.sellerReviews) ? parsed.sellerReviews : [],
    vendorInquiries: Array.isArray(parsed.vendorInquiries) ? parsed.vendorInquiries : [],
    questions: Array.isArray(parsed.questions) ? parsed.questions : [],
    newsletterEmails: Array.isArray(parsed.newsletterEmails) ? parsed.newsletterEmails : [],
    resetCodes: Array.isArray(parsed.resetCodes) ? parsed.resetCodes : [],
    inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
    settings: mergeSettings(parsed.settings),
    subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
    emailLogs: Array.isArray(parsed.emailLogs) ? parsed.emailLogs : [],
    smsLogs: Array.isArray(parsed.smsLogs) ? parsed.smsLogs : [],
    promoTemplates: Array.isArray(parsed.promoTemplates)
      ? parsed.promoTemplates
      : makeDefaultPromoTemplates(),
    promoCampaignLogs: Array.isArray(parsed.promoCampaignLogs) ? parsed.promoCampaignLogs : [],
    reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
    coupons:
      Array.isArray(parsed.coupons) && parsed.coupons.length > 0
        ? parsed.coupons
        : DEFAULT_COUPONS,
    pages:
      Array.isArray(parsed.pages) && parsed.pages.length > 0 ? parsed.pages : DEFAULT_CMS_PAGES,
    webhooks: Array.isArray(parsed.webhooks) ? parsed.webhooks : [],
    webhookLogs: Array.isArray(parsed.webhookLogs) ? parsed.webhookLogs : [],
  };
}

let memoryCacheVersion = String(Date.now());

function getStoreCacheVersion(): string {
  try {
    return getSqliteMeta(DATA_DIR, 'cache_version') || memoryCacheVersion;
  } catch {
    return memoryCacheVersion;
  }
}

function bumpStoreCacheVersion(): string {
  const next = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  memoryCacheVersion = next;
  try {
    setSqliteMeta(DATA_DIR, 'cache_version', next);
  } catch {
    // ignore if sqlite temporarily unavailable
  }
  return next;
}

function saveDatabase(db: StoreDatabase): void {
  ensureDirs();
  const tmpFile = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
  syncDatabaseToSqlite(DATA_DIR, {
    products: db.products,
    orders: db.orders,
    reviews: db.reviews,
    coupons: db.coupons,
    pages: db.pages,
    adminUsers: db.adminUsers,
    customers: db.customers,
    webhooks: db.webhooks,
    shippingZones: db.settings.shippingZones,
    settings: db.settings,
  });
  try {
    setSqliteMeta(DATA_DIR, 'last_saved_at', new Date().toISOString());
  } catch {
    // ignore meta write error
  }
  bumpStoreCacheVersion();
  writeLatestReadableBackups(DATA_DIR, db);
  scheduleExternalDbSync(db);
}

function hashPassword(password: string, existingSalt?: string): {salt: string; hash: string} {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return {salt, hash: derived};
}

function verifyPassword(password: string, cred: {salt: string; hash: string}): boolean {
  const candidate = crypto.scryptSync(password, cred.salt, 64);
  const stored = Buffer.from(cred.hash, 'hex');
  if (candidate.length !== stored.length) return false;
  return crypto.timingSafeEqual(candidate, stored);
}

function verifyEnvPasscode(candidate: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

function hashOtp(otp: string): string {
  return crypto.createHmac('sha256', getSessionSecret()).update(otp).digest('hex');
}

function signToken(
  role: 'admin' | 'customer' | 'vendor',
  subjectId?: string,
  email?: string,
  adminRole?: AdminRole,
  rememberMe?: boolean,
  customTtlMs?: number,
): string {
  const ttlMs = typeof customTtlMs === 'number' && customTtlMs > 0 ? customTtlMs : getSessionDurationMs(rememberMe);
  const payload = {
    role,
    sub: subjectId || role,
    email: email || '',
    adminRole: adminRole || 'super_admin',
    iat: Date.now(),
    exp: Date.now() + ttlMs,
    jti: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyTokenPayload(
  token: string,
  expectedRole: 'admin' | 'customer' | 'vendor',
): {sub: string; email: string; adminRole: AdminRole} | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      role?: string;
      sub?: string;
      email?: string;
      adminRole?: AdminRole;
      exp?: number;
    };
    if (
      payload.role === expectedRole &&
      typeof payload.exp === 'number' &&
      payload.exp > Date.now()
    ) {
      return {
        sub: String(payload.sub || ''),
        email: String(payload.email || ''),
        adminRole: payload.adminRole || 'super_admin',
      };
    }
    return null;
  } catch {
    return null;
  }
}

interface AuthenticatedAdminRequest extends Request {
  adminSession?: {sub: string; email: string; adminRole: AdminRole};
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const {token, fromCookie} = extractBearerOrCookieToken(req, ADMIN_COOKIE_NAME);
  if (!token) {
    res.status(401).json({error: 'Admin authentication required.'});
    return;
  }
  if (fromCookie && !isCookieAuthMutationAllowed(req)) {
    res.status(403).json({error: 'Cross-origin cookie mutation blocked.'});
    return;
  }
  const payload = verifyTokenPayload(token, 'admin');
  if (!payload) {
    res.status(401).json({error: 'Session expired or invalid. Please sign in again.'});
    return;
  }
  if (payload.sub !== 'admin') {
    const db = loadDatabase();
    const adminUser = db.adminUsers.find((u) => u.id === payload.sub);
    if (!adminUser || !adminUser.active) {
      res.status(403).json({error: 'Your admin user account has been disabled.'});
      return;
    }
    payload.adminRole = adminUser.role;
  }
  (req as AuthenticatedAdminRequest).adminSession = payload;
  next();
}

function requireRoles(...roles: AdminRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    requireAdmin(req, res, () => {
      const sess = (req as AuthenticatedAdminRequest).adminSession;
      const role = sess?.adminRole || 'super_admin';
      if (role === 'super_admin' || roles.includes(role)) {
        next();
        return;
      }
      res.status(403).json({
        error: `Access denied for role "${role}". Required role: ${roles.join(' or ')}.`,
      });
    });
  };
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/images/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeExternalUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function detectImageExtension(buf: Buffer): 'png' | 'jpg' | 'webp' | 'gif' | 'svg' | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    return 'webp';
  }
  const head6 = buf.toString('ascii', 0, 6);
  if (head6 === 'GIF87a' || head6 === 'GIF89a') return 'gif';
  const headText = buf.slice(0, Math.min(buf.length, 512)).toString('utf8').trimStart();
  if (
    headText.startsWith('<svg') ||
    (headText.startsWith('<?xml') && headText.includes('<svg'))
  ) {
    return 'svg';
  }
  return null;
}

type DetectedMediaExt =
  | 'png'
  | 'jpg'
  | 'webp'
  | 'gif'
  | 'svg'
  | 'mp4'
  | 'webm'
  | 'pdf'
  | 'doc'
  | 'docx'
  | 'xls'
  | 'xlsx'
  | 'csv'
  | 'txt';

function detectMediaExtension(
  buf: Buffer,
  originalFilename?: string,
): {ext: DetectedMediaExt; kind: 'image' | 'video' | 'document'; mimeType: string} | null {
  const imgExt = detectImageExtension(buf);
  if (imgExt) {
    const mime =
      imgExt === 'png'
        ? 'image/png'
        : imgExt === 'webp'
          ? 'image/webp'
          : imgExt === 'gif'
            ? 'image/gif'
            : imgExt === 'svg'
              ? 'image/svg+xml'
              : 'image/jpeg';
    return {ext: imgExt, kind: 'image', mimeType: mime};
  }
  if (buf.length >= 16) {
    // MP4 / MOV ISO BMFF box header ('ftyp' at bytes 4..8)
    if (buf.toString('ascii', 4, 8) === 'ftyp') {
      return {ext: 'mp4', kind: 'video', mimeType: 'video/mp4'};
    }
    // WebM EBML header (1A 45 DF A3)
    if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
      return {ext: 'webm', kind: 'video', mimeType: 'video/webm'};
    }
  }
  // PDF (%PDF-)
  if (buf.length >= 5 && buf.toString('ascii', 0, 5) === '%PDF-') {
    return {ext: 'pdf', kind: 'document', mimeType: 'application/pdf'};
  }
  const origExt = path.extname(String(originalFilename || '')).toLowerCase();
  // ZIP-based Office docs (DOCX / XLSX)
  if (buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) {
    if (origExt === '.xlsx') {
      return {
        ext: 'xlsx',
        kind: 'document',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      };
    }
    if (origExt === '.docx') {
      return {
        ext: 'docx',
        kind: 'document',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      };
    }
  }
  // Legacy OLE2 Word/Excel (.doc / .xls)
  if (buf.length >= 8 && buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0) {
    if (origExt === '.xls') {
      return {ext: 'xls', kind: 'document', mimeType: 'application/vnd.ms-excel'};
    }
    return {ext: 'doc', kind: 'document', mimeType: 'application/msword'};
  }
  // Plain text / CSV documents when explicitly named .csv or .txt without binary NUL bytes
  if ((origExt === '.csv' || origExt === '.txt') && buf.length > 0 && !buf.includes(0x00)) {
    return {
      ext: origExt === '.csv' ? 'csv' : 'txt',
      kind: 'document',
      mimeType: origExt === '.csv' ? 'text/csv' : 'text/plain',
    };
  }
  return null;
}

function classifyUrlMediaType(urlOrFilename: string): {
  mediaType: 'image' | 'video' | 'document';
  fileExt: string;
  mimeType: string;
} {
  const clean = urlOrFilename.split('?')[0].split('#')[0].toLowerCase();
  const ext = path.extname(clean).replace(/^\./, '');
  if (ext === 'mp4' || ext === 'webm' || ext === 'mov') {
    return {mediaType: 'video', fileExt: ext, mimeType: ext === 'webm' ? 'video/webm' : 'video/mp4'};
  }
  if (['pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'txt'].includes(ext)) {
    const mime =
      ext === 'pdf'
        ? 'application/pdf'
        : ext === 'doc'
          ? 'application/msword'
          : ext === 'docx'
            ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            : ext === 'xls'
              ? 'application/vnd.ms-excel'
              : ext === 'xlsx'
                ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                : ext === 'csv'
                  ? 'text/csv'
                  : 'text/plain';
    return {mediaType: 'document', fileExt: ext, mimeType: mime};
  }
  const imgExt = ext || 'jpg';
  const imgMime =
    imgExt === 'png'
      ? 'image/png'
      : imgExt === 'webp'
        ? 'image/webp'
        : imgExt === 'gif'
          ? 'image/gif'
          : imgExt === 'svg'
            ? 'image/svg+xml'
            : 'image/jpeg';
  return {mediaType: 'image', fileExt: imgExt, mimeType: imgMime};
}

function syncStoreAssetsToMediaLibrary(
  db: StoreDatabase,
  options?: {includeStoreImages?: boolean},
): {addedCount: number; media: MediaAssetItem[]} {
  ingestExistingDiskUploadsIntoSqlite(DATA_DIR, [UPLOADS_DIR, MEDIA_VAULT_DIR, LEGACY_UPLOADS_DIR]);
  const vaultMeta = listUploadedFilesMetaFromSqlite(DATA_DIR);
  const vaultByUrl = new Map<string, (typeof vaultMeta)[number]>();
  for (const vf of vaultMeta) {
    vaultByUrl.set(`/uploads/${vf.filename}`, vf);
  }

  // Also hash bundled /src/assets/images files so duplicate detection works seamlessly
  const assetMetaByUrl = new Map<string, {sizeBytes: number; sha256: string; createdAt: string}>();
  if (fs.existsSync(ASSETS_IMAGES_DIR)) {
    for (const file of fs.readdirSync(ASSETS_IMAGES_DIR)) {
      const fullPath = path.resolve(ASSETS_IMAGES_DIR, file);
      if (!fullPath.startsWith(ASSETS_IMAGES_DIR + path.sep)) continue;
      try {
        const st = fs.statSync(fullPath);
        if (!st.isFile() || st.size === 0) continue;
        const buf = fs.readFileSync(fullPath);
        const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
        assetMetaByUrl.set(`/src/assets/images/${file}`, {
          sizeBytes: st.size,
          sha256,
          createdAt: st.mtime.toISOString(),
        });
      } catch {
        // skip
      }
    }
  }

  const list = [...(db.settings.mediaLibrary || [])];
  const existingUrls = new Set(list.map((m) => m.url));
  const trashedUrls = new Set(
    (db.settings.mediaTrash || [])
      .map((t) => normalizeStoredUploadPath(t.originalUrl))
      .filter(Boolean),
  );

  // Enrich existing entries with accurate sha256, fileExt, sizeBytes, and mimeType
  for (const item of list) {
    const info = classifyUrlMediaType(item.filename || item.url);
    if (!item.fileExt) item.fileExt = info.fileExt;
    if (!item.mimeType) item.mimeType = info.mimeType;
    const vf = vaultByUrl.get(item.url);
    if (vf) {
      item.sha256 = vf.sha256 || item.sha256;
      item.sizeBytes = vf.sizeBytes || item.sizeBytes;
      item.mimeType = vf.mimeType || item.mimeType;
    } else {
      const af = assetMetaByUrl.get(item.url);
      if (af) {
        item.sha256 = af.sha256;
        item.sizeBytes = af.sizeBytes;
      }
    }
  }

  let addedCount = 0;
  const pushUrl = (
    url: string,
    titleHint: string,
    folder: string,
    explicitMeta?: {sizeBytes?: number; sha256?: string; mimeType?: string; createdAt?: string},
  ) => {
    const cleanUrl = (url || '').trim();
    if (!cleanUrl || existingUrls.has(cleanUrl)) return;
    if (!isSafeImageUrl(cleanUrl) && !isSafeExternalUrl(cleanUrl)) return;
    const normalizedClean = normalizeStoredUploadPath(cleanUrl);
    if (
      trashedUrls.has(normalizedClean) &&
      !vaultByUrl.has(normalizedClean) &&
      !assetMetaByUrl.has(normalizedClean)
    ) {
      return;
    }
    const fname = path.basename(cleanUrl.split('?')[0]) || 'media';
    const cls = classifyUrlMediaType(fname);
    list.push({
      id: `media-${crypto.randomUUID().slice(0, 8)}`,
      title: (titleHint || fname.replace(/\.[^.]+$/, '')).trim().slice(0, 140),
      filename: fname.slice(0, 160),
      url: cleanUrl,
      mediaType: cls.mediaType,
      mimeType: explicitMeta?.mimeType || cls.mimeType,
      fileExt: cls.fileExt,
      sha256: explicitMeta?.sha256,
      folder,
      sizeBytes: explicitMeta?.sizeBytes,
      createdAt: explicitMeta?.createdAt || new Date().toISOString(),
    });
    existingUrls.add(cleanUrl);
    addedCount += 1;
  };

  // Always ensure uploaded vault files are visible in Media Library unless explicitly deleted in this pass
  if (options?.includeStoreImages) {
    for (const vf of vaultMeta) {
      pushUrl(`/uploads/${vf.filename}`, vf.filename.replace(/\.[^.]+$/, ''), 'uploads', {
        sizeBytes: vf.sizeBytes,
        sha256: vf.sha256,
        mimeType: vf.mimeType,
        createdAt: vf.createdAt,
      });
    }
    for (const [assetUrl, af] of assetMetaByUrl.entries()) {
      const rawName = path.basename(assetUrl).replace(/_\d+(?=\.[^.]+$)/, '').replace(/[_-]+/g, ' ').replace(/\.[^.]+$/, '');
      pushUrl(assetUrl, rawName, 'store-assets', {
        sizeBytes: af.sizeBytes,
        sha256: af.sha256,
        createdAt: af.createdAt,
      });
    }
    for (const prod of db.products || []) {
      if (prod.imageUrl) {
        const am = assetMetaByUrl.get(prod.imageUrl) || vaultByUrl.get(prod.imageUrl);
        pushUrl(prod.imageUrl, prod.name, 'products', am ? {sizeBytes: am.sizeBytes, sha256: am.sha256} : undefined);
      }
      for (const gUrl of prod.galleryUrls || []) {
        const am = assetMetaByUrl.get(gUrl) || vaultByUrl.get(gUrl);
        pushUrl(gUrl, `${prod.name} Gallery`, 'products', am ? {sizeBytes: am.sizeBytes, sha256: am.sha256} : undefined);
      }
    }
    if (db.settings.homepage?.brandLogoUrl) {
      pushUrl(db.settings.homepage.brandLogoUrl, 'Store Brand Logo', 'branding');
    }
    for (const slide of db.settings.homepage?.summerBanner?.slides || []) {
      if (slide.imageUrl) pushUrl(slide.imageUrl, slide.title || 'Hero Slide', 'banners');
      if (slide.videoUrl) pushUrl(slide.videoUrl, slide.title || 'Hero Video', 'videos');
    }
    for (const cat of db.settings.homepage?.categories || []) {
      if (cat.imageUrl) pushUrl(cat.imageUrl, cat.name || 'Category', 'categories');
    }
    for (const sb of db.settings.homepage?.storyBanners || []) {
      if (sb.imageUrl) pushUrl(sb.imageUrl, sb.title || 'Story Banner', 'banners');
      if (sb.videoUrl) pushUrl(sb.videoUrl, sb.title || 'Story Video', 'videos');
    }
  }

  db.settings.mediaLibrary = list.slice(0, 1000);
  return {addedCount, media: db.settings.mediaLibrary};
}

function collectReferencedMediaUrls(db: StoreDatabase): Set<string> {
  const used = new Set<string>();
  const add = (u?: string) => {
    if (u && typeof u === 'string' && u.trim()) {
      const trimmed = u.trim();
      used.add(trimmed);
      used.add(normalizeStoredUploadPath(trimmed));
    }
  };
  for (const p of db.products || []) {
    add(p.imageUrl);
    for (const g of p.galleryUrls || []) add(g);
    for (const v of p.variants || []) {
      add(v.imageUrl);
      for (const vg of v.galleryUrls || []) add(vg);
    }
    for (const attr of p.attributes || []) {
      for (const term of attr.terms || []) {
        add(term.imageUrl);
      }
    }
  }
  const hp = db.settings.homepage;
  if (hp) {
    add(hp.brandLogoUrl);
    add(hp.summerBanner?.imageUrl);
    add(hp.summerBanner?.videoUrl);
    for (const s of hp.summerBanner?.slides || []) {
      add(s.imageUrl);
      add(s.videoUrl);
    }
    add(hp.allSplitLeftBanner?.imageUrl);
    add(hp.allSplitRightBanner?.imageUrl);
    for (const r of hp.allSplitRows || []) {
      for (const b of r.banners || []) {
        add(b.imageUrl);
        add(b.videoUrl);
      }
    }
    for (const c of hp.categories || []) {
      add(c.imageUrl);
      add(c.splitLeftBanner?.imageUrl);
      add(c.splitRightBanner?.imageUrl);
      add(c.fullBanner?.imageUrl);
      for (const r of c.bannerRows || []) {
        for (const b of r.banners || []) {
          add(b.imageUrl);
          add(b.videoUrl);
        }
      }
    }
    add(hp.storyBanner?.imageUrl);
    for (const sb of hp.storyBanners || []) {
      add(sb.imageUrl);
      add(sb.videoUrl);
    }
  }
  add(db.settings.upiDirectConfig?.customQrImageUrl);
  return used;
}

function remapUrlAcrossStore(db: StoreDatabase, fromUrl: string, toUrl: string): void {
  if (!fromUrl || !toUrl || fromUrl === toUrl) return;
  const swap = (u?: string) => (u === fromUrl ? toUrl : u);
  for (const p of db.products || []) {
    p.imageUrl = swap(p.imageUrl) || p.imageUrl;
    if (Array.isArray(p.galleryUrls)) {
      p.galleryUrls = p.galleryUrls.map((g) => (g === fromUrl ? toUrl : g));
    }
    for (const v of p.variants || []) {
      v.imageUrl = swap(v.imageUrl);
      if (Array.isArray(v.galleryUrls)) {
        v.galleryUrls = v.galleryUrls.map((vg) => (vg === fromUrl ? toUrl : vg));
      }
    }
    for (const attr of p.attributes || []) {
      for (const term of attr.terms || []) {
        term.imageUrl = swap(term.imageUrl);
      }
    }
  }
  const hp = db.settings.homepage;
  if (hp) {
    hp.brandLogoUrl = swap(hp.brandLogoUrl);
    if (hp.summerBanner) {
      hp.summerBanner.imageUrl = swap(hp.summerBanner.imageUrl) || hp.summerBanner.imageUrl;
      hp.summerBanner.videoUrl = swap(hp.summerBanner.videoUrl);
      for (const s of hp.summerBanner.slides || []) {
        s.imageUrl = swap(s.imageUrl) || s.imageUrl;
        s.videoUrl = swap(s.videoUrl);
      }
    }
    if (hp.allSplitLeftBanner) hp.allSplitLeftBanner.imageUrl = swap(hp.allSplitLeftBanner.imageUrl) || hp.allSplitLeftBanner.imageUrl;
    if (hp.allSplitRightBanner) hp.allSplitRightBanner.imageUrl = swap(hp.allSplitRightBanner.imageUrl) || hp.allSplitRightBanner.imageUrl;
    for (const r of hp.allSplitRows || []) {
      for (const b of r.banners || []) {
        b.imageUrl = swap(b.imageUrl) || b.imageUrl;
        b.videoUrl = swap(b.videoUrl);
      }
    }
    for (const c of hp.categories || []) {
      c.imageUrl = swap(c.imageUrl) || c.imageUrl;
      if (c.splitLeftBanner) c.splitLeftBanner.imageUrl = swap(c.splitLeftBanner.imageUrl) || c.splitLeftBanner.imageUrl;
      if (c.splitRightBanner) c.splitRightBanner.imageUrl = swap(c.splitRightBanner.imageUrl) || c.splitRightBanner.imageUrl;
      if (c.fullBanner) c.fullBanner.imageUrl = swap(c.fullBanner.imageUrl) || c.fullBanner.imageUrl;
      for (const r of c.bannerRows || []) {
        for (const b of r.banners || []) {
          b.imageUrl = swap(b.imageUrl) || b.imageUrl;
          b.videoUrl = swap(b.videoUrl);
        }
      }
    }
    if (hp.storyBanner) {
      hp.storyBanner.imageUrl = swap(hp.storyBanner.imageUrl) || hp.storyBanner.imageUrl;
      hp.storyBanner.videoUrl = swap(hp.storyBanner.videoUrl);
    }
    for (const sb of hp.storyBanners || []) {
      sb.imageUrl = swap(sb.imageUrl) || sb.imageUrl;
      sb.videoUrl = swap(sb.videoUrl);
    }
  }
  if (db.settings.upiDirectConfig?.customQrImageUrl === fromUrl) {
    db.settings.upiDirectConfig.customQrImageUrl = toUrl;
  }
}

function normalizeStoredUploadPath(rawUrl: string): string {
  let clean = String(rawUrl || '').trim();
  try {
    clean = decodeURIComponent(clean);
  } catch {
    // keep raw string
  }
  return clean.split('?')[0].split('#')[0];
}

interface MediaPurgeResult {
  purged: boolean;
  diskFilesDeleted: number;
  sqliteDeleted: boolean;
  cacheFilesDeleted: number;
  externalDbDeleted: number;
  stillReferenced: boolean;
  errors: string[];
}

function countStoreReferencesForUrl(db: StoreDatabase, rawUrl: string): number {
  const target = normalizeStoredUploadPath(rawUrl);
  if (!target) return 0;
  let count = 0;
  const check = (u?: string) => {
    if (u && typeof u === 'string' && normalizeStoredUploadPath(u) === target) {
      count += 1;
    }
  };
  for (const p of db.products || []) {
    check(p.imageUrl);
    for (const g of p.galleryUrls || []) check(g);
    for (const v of p.variants || []) {
      check(v.imageUrl);
      for (const vg of v.galleryUrls || []) check(vg);
    }
    for (const attr of p.attributes || []) {
      for (const term of attr.terms || []) check(term.imageUrl);
    }
  }
  const hp = db.settings.homepage;
  if (hp) {
    check(hp.brandLogoUrl);
    check(hp.summerBanner?.imageUrl);
    check(hp.summerBanner?.videoUrl);
    for (const s of hp.summerBanner?.slides || []) {
      check(s.imageUrl);
      check(s.videoUrl);
    }
    check(hp.allSplitLeftBanner?.imageUrl);
    check(hp.allSplitRightBanner?.imageUrl);
    for (const r of hp.allSplitRows || []) {
      for (const b of r.banners || []) {
        check(b.imageUrl);
        check(b.videoUrl);
      }
    }
    for (const c of hp.categories || []) {
      check(c.imageUrl);
      check(c.splitLeftBanner?.imageUrl);
      check(c.splitRightBanner?.imageUrl);
      check(c.fullBanner?.imageUrl);
      for (const r of c.bannerRows || []) {
        for (const b of r.banners || []) {
          check(b.imageUrl);
          check(b.videoUrl);
        }
      }
    }
    check(hp.storyBanner?.imageUrl);
    for (const sb of hp.storyBanners || []) {
      check(sb.imageUrl);
      check(sb.videoUrl);
    }
  }
  check(db.settings.upiDirectConfig?.customQrImageUrl);
  return count;
}

async function purgeMediaFileFromServer(
  db: StoreDatabase,
  url: string,
  force = false,
): Promise<MediaPurgeResult> {
  const result: MediaPurgeResult = {
    purged: false,
    diskFilesDeleted: 0,
    sqliteDeleted: false,
    cacheFilesDeleted: 0,
    externalDbDeleted: 0,
    stillReferenced: false,
    errors: [],
  };
  const normalizedUrl = normalizeStoredUploadPath(url);
  if (!normalizedUrl) return result;

  const isUpload = normalizedUrl.startsWith('/uploads/');
  const isBundledAsset = normalizedUrl.startsWith('/src/assets/images/');
  if (!isUpload && !isBundledAsset) return result;

  result.stillReferenced = countStoreReferencesForUrl(db, normalizedUrl) > 0;
  if (!force) {
    const stillListed = (db.settings.mediaLibrary || []).some(
      (m) => normalizeStoredUploadPath(m.url) === normalizedUrl,
    );
    if (stillListed) return result;
  }

  const fname = path.basename(normalizedUrl);
  if (!fname || fname === '.' || fname === '..' || fname.includes('/') || fname.includes('\\')) {
    return result;
  }

  // Always purge cached resized/WebP variants for both raw and normalized URLs
  result.cacheFilesDeleted += purgeCachedVariantsForSource(DATA_DIR, normalizedUrl);
  if (url !== normalizedUrl) {
    result.cacheFilesDeleted += purgeCachedVariantsForSource(DATA_DIR, url);
  }

  const removeFromDir = (baseDir: string, targetFilename: string) => {
    const resolved = path.resolve(baseDir, targetFilename);
    if (!resolved.startsWith(baseDir + path.sep)) return;
    if (!fs.existsSync(resolved)) return;
    try {
      fs.unlinkSync(resolved);
      if (!fs.existsSync(resolved)) {
        result.diskFilesDeleted += 1;
      }
    } catch (err) {
      result.errors.push(
        `Could not delete ${targetFilename} from ${path.basename(baseDir)}: ${
          err instanceof Error ? err.message : 'permission denied'
        }`,
      );
    }
  };

  if (isUpload) {
    if (isSafeStoredFilename(fname)) {
      result.sqliteDeleted = deleteUploadedFileFromSqlite(DATA_DIR, fname);
      const extRes = await deleteUploadedFileFromExternalDbs(DATA_DIR, fname);
      result.externalDbDeleted = extRes.deletedCount;
      result.errors.push(...extRes.errors);
    }
    const uniqueDirs = Array.from(new Set([UPLOADS_DIR, MEDIA_VAULT_DIR, LEGACY_UPLOADS_DIR]));
    for (const dir of uniqueDirs) {
      removeFromDir(dir, fname);
    }
  } else if (isBundledAsset) {
    removeFromDir(ASSETS_IMAGES_DIR, fname);
  }

  result.purged =
    result.diskFilesDeleted > 0 ||
    result.sqliteDeleted ||
    result.cacheFilesDeleted > 0 ||
    result.externalDbDeleted > 0;
  return result;
}

function resolveUniqueTrashFilename(db: StoreDatabase, originalFilename: string): string {
  ensureDirs();
  const baseName = path.basename(String(originalFilename || 'file').trim());
  const dotIdx = baseName.lastIndexOf('.');
  const rawStem = dotIdx > 0 ? baseName.slice(0, dotIdx) : baseName;
  const rawExt = dotIdx > 0 ? baseName.slice(dotIdx + 1).toLowerCase() : '';
  const safeStem =
    rawStem
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^[-._]+|[-._]+$/g, '')
      .slice(0, 120) || 'file';
  const safeExt = rawExt.replace(/[^a-z0-9]/g, '').slice(0, 12);
  const extSuffix = safeExt ? `.${safeExt}` : '';

  const takenNames = new Set<string>(
    (db.settings.mediaTrash || []).map((t) => String(t.trashFilename || '').toLowerCase()),
  );
  if (fs.existsSync(TRASH_DIR)) {
    try {
      for (const f of fs.readdirSync(TRASH_DIR)) {
        takenNames.add(f.toLowerCase());
      }
    } catch {
      // ignore read errors
    }
  }

  let candidate = `${safeStem}-trash${extSuffix}`;
  let idx = 1;
  while (takenNames.has(candidate.toLowerCase()) || fs.existsSync(path.resolve(TRASH_DIR, candidate))) {
    candidate = `${safeStem}-trash-${idx}${extSuffix}`;
    idx += 1;
  }
  return candidate;
}

function readActiveMediaBinary(normalizedUrl: string): {buffer: Buffer; fname: string; source: 'upload' | 'asset'} | null {
  const isUpload = normalizedUrl.startsWith('/uploads/');
  const isBundledAsset = normalizedUrl.startsWith('/src/assets/images/');
  if (!isUpload && !isBundledAsset) return null;
  const fname = path.basename(normalizedUrl);
  if (!fname || fname === '.' || fname === '..' || fname.includes('/') || fname.includes('\\')) return null;

  if (isUpload) {
    const dirs = Array.from(new Set([UPLOADS_DIR, MEDIA_VAULT_DIR, LEGACY_UPLOADS_DIR]));
    for (const dir of dirs) {
      const resolved = path.resolve(dir, fname);
      if (!resolved.startsWith(dir + path.sep)) continue;
      if (fs.existsSync(resolved)) {
        try {
          if (fs.statSync(resolved).isFile()) {
            return {buffer: fs.readFileSync(resolved), fname, source: 'upload'};
          }
        } catch {
          // continue checking other dirs / SQLite
        }
      }
    }
    if (isSafeStoredFilename(fname)) {
      const rec = getUploadedFileFromSqlite(DATA_DIR, fname);
      if (rec && rec.buffer && rec.buffer.length > 0) {
        return {buffer: rec.buffer, fname, source: 'upload'};
      }
    }
    return null;
  }

  const resolvedAsset = path.resolve(ASSETS_IMAGES_DIR, fname);
  if (resolvedAsset.startsWith(ASSETS_IMAGES_DIR + path.sep) && fs.existsSync(resolvedAsset)) {
    try {
      if (fs.statSync(resolvedAsset).isFile()) {
        return {buffer: fs.readFileSync(resolvedAsset), fname, source: 'asset'};
      }
    } catch {
      return null;
    }
  }
  return null;
}

function activeMediaExists(normalizedUrl: string): boolean {
  return readActiveMediaBinary(normalizedUrl) !== null;
}

async function moveMediaFileToTrash(
  db: StoreDatabase,
  item: MediaAssetItem,
): Promise<{
  trashItem: MediaTrashItem | null;
  purgeResult: MediaPurgeResult;
  isExternalUrl: boolean;
  missingBinary: boolean;
}> {
  ensureDirs();
  const normalizedUrl = normalizeStoredUploadPath(item.url);
  const isUpload = normalizedUrl.startsWith('/uploads/');
  const isBundledAsset = normalizedUrl.startsWith('/src/assets/images/');
  const isExternalUrl = !isUpload && !isBundledAsset;

  if (isExternalUrl) {
    return {
      trashItem: null,
      purgeResult: {
        purged: false,
        diskFilesDeleted: 0,
        sqliteDeleted: false,
        cacheFilesDeleted: 0,
        externalDbDeleted: 0,
        stillReferenced: false,
        errors: [],
      },
      isExternalUrl: true,
      missingBinary: false,
    };
  }

  const originalFilename = path.basename(normalizedUrl);
  const found = readActiveMediaBinary(normalizedUrl);
  const stillReferencedCount = countStoreReferencesForUrl(db, normalizedUrl);

  if (!found) {
    // Still purge any lingering cache/DB rows so there is no trace left
    const purgeResult = await purgeMediaFileFromServer(db, item.url, true);
    return {
      trashItem: null,
      purgeResult,
      isExternalUrl: false,
      missingBinary: true,
    };
  }

  const trashFilename = resolveUniqueTrashFilename(db, originalFilename);
  const trashDest = path.resolve(TRASH_DIR, trashFilename);
  if (!trashDest.startsWith(TRASH_DIR + path.sep)) {
    throw new Error('Invalid trash destination path.');
  }

  fs.writeFileSync(trashDest, found.buffer);
  const sha256 = crypto.createHash('sha256').update(found.buffer).digest('hex');

  // Remove ALL active copies (uploads, media-vault, legacy uploads, src/assets/images, img-cache, SQLite, external DBs)
  const purgeResult = await purgeMediaFileFromServer(db, item.url, true);
  if (purgeResult.errors.length > 0 && activeMediaExists(normalizedUrl)) {
    // Do not claim file is safely trashed if active delete failed — keep trash copy only when purged
    try {
      if (fs.existsSync(trashDest)) fs.unlinkSync(trashDest);
    } catch {
      // ignore cleanup error
    }
    return {
      trashItem: null,
      purgeResult,
      isExternalUrl: false,
      missingBinary: false,
    };
  }

  const cls = classifyUrlMediaType(originalFilename);
  const trashItem: MediaTrashItem = {
    id: `trash-${crypto.randomUUID().slice(0, 8)}`,
    originalId: item.id,
    originalFilename,
    originalUrl: normalizedUrl,
    originalFolder: item.folder || (isBundledAsset ? 'store-assets' : 'uploads'),
    trashFilename,
    title: item.title || originalFilename,
    altText: item.altText || '',
    mediaType: item.mediaType || cls.mediaType,
    mimeType: item.mimeType || cls.mimeType,
    fileExt: item.fileExt || cls.fileExt,
    sizeBytes: found.buffer.length,
    sha256,
    deletedAt: new Date().toISOString(),
    stillReferencedCount,
  };

  db.settings.mediaTrash = [trashItem, ...(db.settings.mediaTrash || [])].slice(0, 1000);
  return {
    trashItem,
    purgeResult,
    isExternalUrl: false,
    missingBinary: false,
  };
}

async function permanentlyDeleteTrashItem(
  db: StoreDatabase,
  trashItem: MediaTrashItem,
): Promise<{
  trashFileDeleted: boolean;
  residualResult: MediaPurgeResult;
  errors: string[];
}> {
  ensureDirs();
  const errors: string[] = [];
  let trashFileDeleted = false;
  const safeTrashName = path.basename(trashItem.trashFilename);
  if (safeTrashName && isSafeStoredFilename(safeTrashName)) {
    const resolvedTrash = path.resolve(TRASH_DIR, safeTrashName);
    if (resolvedTrash.startsWith(TRASH_DIR + path.sep) && fs.existsSync(resolvedTrash)) {
      try {
        fs.unlinkSync(resolvedTrash);
        trashFileDeleted = !fs.existsSync(resolvedTrash);
      } catch (err) {
        errors.push(
          `Could not delete ${safeTrashName} from trash: ${
            err instanceof Error ? err.message : 'permission denied'
          }`,
        );
      }
    }
  }

  // Zero-trace sweep across all active storage dirs, img-cache, SQLite vault & external DBs
  const residualResult = await purgeMediaFileFromServer(db, trashItem.originalUrl, true);
  errors.push(...residualResult.errors);
  return {trashFileDeleted, residualResult, errors};
}

function restoreTrashItemToActiveStorage(
  db: StoreDatabase,
  trashItem: MediaTrashItem,
  overwrite = false,
):
  | {ok: true; restoredItem: MediaAssetItem; message: string}
  | {ok: false; status: number; conflict?: boolean; existingUrl?: string; error: string} {
  ensureDirs();
  const safeTrashName = path.basename(trashItem.trashFilename);
  if (!safeTrashName || !isSafeStoredFilename(safeTrashName)) {
    return {ok: false, status: 400, error: 'Invalid trash filename.'};
  }
  const trashPath = path.resolve(TRASH_DIR, safeTrashName);
  if (!trashPath.startsWith(TRASH_DIR + path.sep) || !fs.existsSync(trashPath)) {
    return {ok: false, status: 404, error: `Trashed file "${safeTrashName}" is missing from trash folder.`};
  }

  const normalizedOriginalUrl = normalizeStoredUploadPath(trashItem.originalUrl);
  const isUpload = normalizedOriginalUrl.startsWith('/uploads/');
  const isBundledAsset = normalizedOriginalUrl.startsWith('/src/assets/images/');
  const originalFilename = path.basename(trashItem.originalFilename || normalizedOriginalUrl);

  if (!originalFilename || originalFilename === '.' || originalFilename === '..' || originalFilename.includes('/') || originalFilename.includes('\\')) {
    return {ok: false, status: 400, error: 'Invalid original filename.'};
  }

  const targetUrl = isBundledAsset
    ? `/src/assets/images/${originalFilename}`
    : `/uploads/${originalFilename}`;

  if (!overwrite && activeMediaExists(targetUrl)) {
    return {
      ok: false,
      status: 409,
      conflict: true,
      existingUrl: targetUrl,
      error: `A file named "${originalFilename}" already exists in active storage. Confirm overwrite to replace it.`,
    };
  }

  const buffer = fs.readFileSync(trashPath);
  const nowIso = new Date().toISOString();
  const cls = classifyUrlMediaType(originalFilename);
  const mimeType = trashItem.mimeType || cls.mimeType;
  let sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

  if (isBundledAsset) {
    const dest = path.resolve(ASSETS_IMAGES_DIR, originalFilename);
    if (!dest.startsWith(ASSETS_IMAGES_DIR + path.sep)) {
      return {ok: false, status: 400, error: 'Invalid restore destination path.'};
    }
    fs.mkdirSync(ASSETS_IMAGES_DIR, {recursive: true});
    fs.writeFileSync(dest, buffer);
  } else {
    if (!isSafeStoredFilename(originalFilename)) {
      return {ok: false, status: 400, error: 'Original filename contains unsafe characters.'};
    }
    writeBufferToAllUploadDirs(originalFilename, buffer);
    const savedMeta = saveUploadedFileToSqlite(DATA_DIR, {
      filename: originalFilename,
      mimeType,
      buffer,
      createdAt: nowIso,
    });
    if (savedMeta?.sha256) sha256 = savedMeta.sha256;
  }

  purgeCachedVariantsForSource(DATA_DIR, targetUrl);

  // Remove trashed copy after active restore succeeds
  try {
    fs.unlinkSync(trashPath);
  } catch {
    // ignore if already gone
  }

  const restoredItem: MediaAssetItem = {
    id: trashItem.originalId || `media-${crypto.randomUUID().slice(0, 8)}`,
    title: trashItem.title || originalFilename.replace(/\.[^.]+$/, ''),
    filename: originalFilename,
    url: targetUrl,
    mediaType: trashItem.mediaType || cls.mediaType,
    mimeType,
    fileExt: trashItem.fileExt || cls.fileExt,
    sha256,
    altText: trashItem.altText || '',
    folder: trashItem.originalFolder || (isBundledAsset ? 'store-assets' : 'uploads'),
    sizeBytes: buffer.length,
    createdAt: nowIso,
  };

  // Deduplicate any existing entry with the exact same URL or ID
  db.settings.mediaLibrary = [
    restoredItem,
    ...(db.settings.mediaLibrary || []).filter(
      (m) => m.id !== restoredItem.id && normalizeStoredUploadPath(m.url) !== targetUrl,
    ),
  ].slice(0, 1000);
  db.settings.mediaTrash = (db.settings.mediaTrash || []).filter((t) => t.id !== trashItem.id);

  return {
    ok: true,
    restoredItem,
    message: `Restored "${originalFilename}" back to ${isBundledAsset ? 'store assets' : 'uploads'} with its original name.`,
  };
}

function computeMediaDuplicateGroups(db: StoreDatabase) {
  syncStoreAssetsToMediaLibrary(db, {includeStoreImages: false});
  const list = db.settings.mediaLibrary || [];
  const usedUrls = collectReferencedMediaUrls(db);
  const buckets = new Map<
    string,
    {reason: 'identical_content' | 'same_url' | 'same_filename_size'; items: MediaAssetItem[]}
  >();

  for (const item of list) {
    let key = '';
    let reason: 'identical_content' | 'same_url' | 'same_filename_size' = 'identical_content';
    if (item.sha256) {
      key = `sha256:${item.sha256}`;
      reason = 'identical_content';
    } else if (item.filename && typeof item.sizeBytes === 'number' && item.sizeBytes > 0) {
      key = `namesize:${item.filename.toLowerCase()}:${item.sizeBytes}`;
      reason = 'same_filename_size';
    } else {
      key = `url:${item.url.trim()}`;
      reason = 'same_url';
    }
    const existing = buckets.get(key);
    if (existing) {
      existing.items.push(item);
    } else {
      buckets.set(key, {reason, items: [item]});
    }
  }

  // Also detect exact same URL across items that might have fallen into different buckets
  const byUrl = new Map<string, MediaAssetItem[]>();
  for (const item of list) {
    const u = item.url.trim();
    const arr = byUrl.get(u) || [];
    arr.push(item);
    byUrl.set(u, arr);
  }
  for (const [u, arr] of byUrl.entries()) {
    if (arr.length > 1) {
      buckets.set(`url:${u}`, {reason: 'same_url', items: arr});
    }
  }

  const seenGroupSignatures = new Set<string>();
  const groups: Array<{
    groupKey: string;
    reason: 'identical_content' | 'same_url' | 'same_filename_size';
    primaryId: string;
    primaryUrl: string;
    duplicateIds: string[];
    reclaimableBytes: number;
    items: Array<MediaAssetItem & {inUse: boolean; isPrimary: boolean}>;
  }> = [];

  for (const [groupKey, bucket] of buckets.entries()) {
    if (bucket.items.length < 2) continue;
    const sorted = [...bucket.items].sort((a, b) => {
      const aUsed = usedUrls.has(a.url) ? 1 : 0;
      const bUsed = usedUrls.has(b.url) ? 1 : 0;
      if (aUsed !== bUsed) return bUsed - aUsed;
      return (a.createdAt || '').localeCompare(b.createdAt || '');
    });
    const sig = sorted
      .map((i) => i.id)
      .sort()
      .join(',');
    if (seenGroupSignatures.has(sig)) continue;
    seenGroupSignatures.add(sig);

    const primary = sorted[0];
    const duplicateIds = sorted.slice(1).map((i) => i.id);
    const reclaimableBytes = sorted.slice(1).reduce((acc, i) => acc + (i.sizeBytes || 0), 0);
    groups.push({
      groupKey,
      reason: bucket.reason,
      primaryId: primary.id,
      primaryUrl: primary.url,
      duplicateIds,
      reclaimableBytes,
      items: sorted.map((i, idx) => ({
        ...i,
        inUse: usedUrls.has(i.url),
        isPrimary: idx === 0,
      })),
    });
  }

  const totalDuplicateCount = groups.reduce((acc, g) => acc + g.duplicateIds.length, 0);
  const reclaimableBytes = groups.reduce((acc, g) => acc + g.reclaimableBytes, 0);
  return {groups, totalDuplicateCount, reclaimableBytes};
}

function resolveServerFestivalTheme(
  mode?: FestivalThemeKey,
  customMessage?: string,
): FestivalRuntimeInfo {
  const now = new Date();
  const serverMonth = now.getMonth() + 1;
  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const serverMonthName = monthNames[serverMonth - 1] || 'December';

  let activeTheme: ActiveFestivalTheme;
  if (mode && mode !== 'auto') {
    activeTheme = mode;
  } else {
    if (serverMonth === 12) {
      activeTheme = 'christmas';
    } else if (serverMonth === 10 || serverMonth === 11) {
      activeTheme = 'diwali';
    } else if (serverMonth === 3) {
      activeTheme = 'holi';
    } else if (serverMonth === 8 || serverMonth === 9) {
      activeTheme = 'navratri';
    } else if (serverMonth === 1 || serverMonth === 2) {
      activeTheme = 'shivaratri';
    } else {
      activeTheme = 'summer';
    }
  }

  const meta: Record<ActiveFestivalTheme, {title: string; subtitle: string}> = {
    christmas: {
      title: 'December Winter & Christmas Edition',
      subtitle: 'Gentle falling snow & serene winter sanctum ambiance',
    },
    diwali: {
      title: 'Diwali & Karthik Deepotsav',
      subtitle: 'Warm earthen clay diyas & illuminated festival toran',
    },
    holi: {
      title: 'Vasanta & Holi Celebrations',
      subtitle: 'Auspicious spring colors & fragrant temple blooms',
    },
    navratri: {
      title: 'Shravan, Ganesh & Navratri Sanctum',
      subtitle: 'Marigold blossoms & sacred Devi worship season',
    },
    shivaratri: {
      title: 'Makar Sankranti & Maha Shivaratri',
      subtitle: 'Sacred Bilva blessings & Himalayan devotion',
    },
    summer: {
      title: 'Grishma Summer Sanctum',
      subtitle: 'Cooling crystal Sphatik & sacred morning offerings',
    },
    off: {
      title: 'Classic Parchment Backdrop',
      subtitle: 'Ambient seasonal overlay disabled',
    },
  };

  return {
    serverMonth,
    serverMonthName,
    activeTheme,
    festivalTitle: customMessage?.trim() ? customMessage.trim() : meta[activeTheme].title,
    festivalSubtitle: meta[activeTheme].subtitle,
  };
}

function sanitizeSlug(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-') || `product-${Date.now()}`
  );
}

function resolveUniqueProductSlug(
  products: Product[],
  rawSlugOrName: string,
  excludeProductId?: string,
): string {
  const base =
    sanitizeSlug(rawSlugOrName).replace(/^-+|-+$/g, '') || `product-${Date.now()}`;
  const existingSlugs = new Set(
    products
      .filter((p) => !excludeProductId || p.id !== excludeProductId)
      .map((p) => String(p.slug || '').trim().toLowerCase())
      .filter(Boolean),
  );
  if (!existingSlugs.has(base.toLowerCase())) {
    return base;
  }
  let counter = 1;
  while (existingSlugs.has(`${base}-${counter}`.toLowerCase())) {
    counter++;
  }
  return `${base}-${counter}`;
}

function sanitizeHexColor(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : undefined;
}

function parseSizeChart(raw: unknown): ProductSizeChart | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const sc = raw as Record<string, unknown>;
  const columns = Array.isArray(sc.columns)
    ? sc.columns
        .map((c) => String(c || '').trim().slice(0, 60))
        .filter(Boolean)
        .slice(0, 12)
    : [];
  if (columns.length === 0) return undefined;
  const rows = Array.isArray(sc.rows)
    ? sc.rows
        .filter((r): r is unknown[] => Array.isArray(r))
        .slice(0, 40)
        .map((row) =>
          columns.map((_, colIdx) => String(row[colIdx] ?? '').trim().slice(0, 80)),
        )
    : [];
  const validPresets: SizeChartPresetKey[] = [
    'shoes',
    'shirt',
    'tshirt',
    'kurta_ethnic',
    'ring_mala',
    'custom',
  ];
  const presetKey = validPresets.includes(sc.presetKey as SizeChartPresetKey)
    ? (sc.presetKey as SizeChartPresetKey)
    : 'custom';
  return {
    enabled: sc.enabled !== false,
    title: String(sc.title || 'Size Guide').trim().slice(0, 140) || 'Size Guide',
    presetKey,
    unitNote: sc.unitNote ? String(sc.unitNote).trim().slice(0, 240) : '',
    columns,
    rows,
    linkedOptionName: sc.linkedOptionName
      ? String(sc.linkedOptionName).trim().slice(0, 60)
      : undefined,
  };
}

function parseCustomSpecs(raw: unknown): ProductCustomSpecItem[] {
  if (!Array.isArray(raw)) return [];
  const out: ProductCustomSpecItem[] = [];
  for (let i = 0; i < raw.length && out.length < 60; i++) {
    const item = raw[i] as Partial<ProductCustomSpecItem>;
    if (!item || typeof item !== 'object') continue;
    const label = String(item.label || '').trim().slice(0, 80);
    if (!label) continue;
    out.push({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim().slice(0, 80)
          : `cspec-${i + 1}-${crypto.randomUUID().slice(0, 6)}`,
      label,
      value: String(item.value || '').trim().slice(0, 600),
    });
  }
  return out;
}

function parseCustomTabs(raw: unknown): ProductCustomTabItem[] {
  if (!Array.isArray(raw)) return [];
  const out: ProductCustomTabItem[] = [];
  for (let i = 0; i < raw.length && out.length < 20; i++) {
    const item = raw[i] as Partial<ProductCustomTabItem>;
    if (!item || typeof item !== 'object') continue;
    const title = String(item.title || '').trim().slice(0, 80);
    if (!title) continue;
    const content = String(item.content || '').trim().slice(0, 8000);
    const specs = parseCustomSpecs(item.specs);
    out.push({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim().slice(0, 80)
          : `ctab-${i + 1}-${crypto.randomUUID().slice(0, 6)}`,
      title,
      content,
      enabled: item.enabled !== false,
      specs: specs.length > 0 ? specs : undefined,
    });
  }
  return out;
}

function parseProductTabsConfig(
  raw: unknown,
): Product['productTabsConfig'] | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const allowedLayouts = new Set(['default', 'horizontal', 'vertical', 'zigzag', 'circle']);
  const layout =
    typeof obj.layout === 'string' && allowedLayouts.has(obj.layout)
      ? (obj.layout as NonNullable<Product['productTabsConfig']>['layout'])
      : 'default';

  const cleanBuiltin = (val: unknown, fallbackTitle: string) => {
    if (!val || typeof val !== 'object') {
      return {title: fallbackTitle, enabled: true, deleted: false};
    }
    const entry = val as Record<string, unknown>;
    const rawTitle = typeof entry.title === 'string' ? entry.title.trim().slice(0, 80) : '';
    return {
      title: rawTitle || fallbackTitle,
      enabled: entry.enabled !== false,
      deleted: Boolean(entry.deleted),
    };
  };

  return {
    layout,
    significance: cleanBuiltin(obj.significance, 'Sacred Significance'),
    specs: cleanBuiltin(obj.specs, 'Specifications & Tags'),
    vidhi: cleanBuiltin(obj.vidhi, 'Wearing Vidhi'),
  };
}

const ALLOWED_FLOATING_ICON_IDS = new Set([
  'sparkles',
  'star',
  'flower2',
  'sun',
  'moon',
  'flame',
  'infinity',
  'circledot',
  'leaf',
  'feather',
  'waves',
  'wind',
  'cloud',
  'snowflake',
  'heart',
  'gem',
  'diamond',
  'crown',
  'award',
  'shieldcheck',
  'checkcircle2',
  'hexagon',
  'compass',
  'zap',
]);

function parseFloatingIcons(raw: unknown): Product['floatingIcons'] | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const iconIds = Array.isArray(obj.iconIds)
    ? Array.from(
        new Set(
          obj.iconIds
            .map((id) => String(id || '').trim().toLowerCase())
            .filter((id) => ALLOWED_FLOATING_ICON_IDS.has(id)),
        ),
      ).slice(0, 12)
    : [];
  const color =
    typeof obj.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(obj.color.trim())
      ? obj.color.trim()
      : '#B58938';
  const bgColor =
    typeof obj.bgColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(obj.bgColor.trim())
      ? obj.bgColor.trim()
      : '';
  const op = Number(obj.opacity);
  const opacity = Number.isFinite(op) ? Math.max(0.08, Math.min(0.85, op)) : 0.38;
  const size = obj.size === 'md' || obj.size === 'lg' ? obj.size : 'sm';
  return {
    enabled: Boolean(obj.enabled),
    iconIds,
    color,
    bgColor,
    opacity,
    size,
  };
}

function resolveUniqueUploadFilename(rawOriginalFilename: string, detectedExt: string): string {
  const cleanDetectedExt = detectedExt.replace(/^\./, '').toLowerCase() || 'bin';
  const baseRaw = path.basename(String(rawOriginalFilename || '').trim());
  const rawExt = path.extname(baseRaw).replace(/^\./, '').toLowerCase();
  const baseWithoutExt = rawExt ? baseRaw.slice(0, baseRaw.length - rawExt.length - 1) : baseRaw;

  let safeBase = baseWithoutExt
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[._-]+|[._-]+$/g, '')
    .slice(0, 90);
  if (!safeBase) {
    safeBase = `upload-${Date.now()}`;
  }

  // Keep .jpeg if original extension was .jpeg and detected is jpg, otherwise enforce safe detected ext
  const finalExt =
    cleanDetectedExt === 'jpg' && rawExt === 'jpeg' ? 'jpeg' : cleanDetectedExt;

  const uploadDirs = Array.from(new Set([UPLOADS_DIR, MEDIA_VAULT_DIR, LEGACY_UPLOADS_DIR]));
  const filenameExists = (candidate: string): boolean => {
    if (!isSafeStoredFilename(candidate)) return true;
    for (const dir of uploadDirs) {
      const target = path.resolve(dir, candidate);
      if (target.startsWith(dir + path.sep) && fs.existsSync(target)) {
        return true;
      }
    }
    if (getUploadedFileFromSqlite(DATA_DIR, candidate)) {
      return true;
    }
    return false;
  };

  let candidate = `${safeBase}.${finalExt}`;
  let counter = 1;
  while (filenameExists(candidate) && counter < 5000) {
    candidate = `${safeBase}-${counter}.${finalExt}`;
    counter += 1;
  }
  return isSafeStoredFilename(candidate)
    ? candidate
    : `${safeBase.slice(0, 40)}-${Date.now()}.${finalExt}`;
}

function parseAttributes(raw: unknown): NonNullable<Product['attributes']> {
  if (!Array.isArray(raw)) return [];
  const out: NonNullable<Product['attributes']> = [];
  for (const entry of raw) {
    const attr = entry as {
      name?: unknown;
      options?: unknown;
      terms?: unknown;
      usedForVariations?: unknown;
      visibleInSpecs?: unknown;
      displayStyle?: unknown;
      sizeChart?: unknown;
    };
    const name = String(attr?.name || '').trim().slice(0, 60);
    if (!name) continue;

    const terms: NonNullable<NonNullable<Product['attributes']>[number]['terms']> = [];
    if (Array.isArray(attr.terms)) {
      for (const t of attr.terms) {
        const termObj = t as {
          label?: unknown;
          colorCode?: unknown;
          imageUrl?: unknown;
          galleryUrls?: unknown;
          priceDelta?: unknown;
        };
        const label = String(termObj?.label || '').trim().slice(0, 60);
        if (!label) continue;
        const galleryUrls = Array.isArray(termObj.galleryUrls)
          ? termObj.galleryUrls.map((u) => String(u).trim()).filter((u) => isSafeImageUrl(u))
          : [];
        const imageUrl =
          typeof termObj.imageUrl === 'string' && isSafeImageUrl(termObj.imageUrl)
            ? termObj.imageUrl.trim()
            : galleryUrls[0] || undefined;
        terms.push({
          label,
          colorCode: sanitizeHexColor(termObj.colorCode),
          imageUrl,
          galleryUrls: galleryUrls.length > 0 ? galleryUrls : imageUrl ? [imageUrl] : undefined,
          priceDelta: Number.isFinite(Number(termObj.priceDelta)) ? Number(termObj.priceDelta) : 0,
        });
      }
    }

    const rawOptions = Array.isArray(attr.options)
      ? attr.options.map((o) => String(o).trim()).filter(Boolean)
      : [];
    const options =
      terms.length > 0
        ? Array.from(new Set(terms.map((t) => t.label)))
        : Array.from(new Set(rawOptions));
    const syncedTerms =
      terms.length > 0 ? terms : options.map((label) => ({label}));

    const displayStyle =
      attr.displayStyle === 'dropdown' ||
      attr.displayStyle === 'swatch_dropdown' ||
      attr.displayStyle === 'buttons'
        ? attr.displayStyle
        : 'swatch_dropdown';

    out.push({
      name,
      options,
      terms: syncedTerms,
      usedForVariations: attr.usedForVariations !== false,
      visibleInSpecs: attr.visibleInSpecs !== false,
      displayStyle,
      sizeChart: parseSizeChart(attr.sizeChart),
    });
  }
  return out;
}

function parseVariants(raw: unknown): ProductVariant[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [{id: 'var-standard', label: 'Standard Edition', priceDelta: 0, enabled: true}];
  }
  const clean: ProductVariant[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i] as Partial<ProductVariant>;
    if (typeof item?.label === 'string' && item.label.trim()) {
      const galleryUrls = Array.isArray(item.galleryUrls)
        ? item.galleryUrls.map((u) => String(u).trim()).filter((u) => isSafeImageUrl(u))
        : [];
      const primaryImg =
        typeof item.imageUrl === 'string' && isSafeImageUrl(item.imageUrl)
          ? item.imageUrl.trim()
          : galleryUrls[0] || undefined;
      const attrs: Record<string, string> = {};
      if (item.attributes && typeof item.attributes === 'object') {
        for (const [k, val] of Object.entries(item.attributes)) {
          const cleanK = String(k || '').trim();
          const cleanV = String(val || '').trim();
          if (cleanK && cleanV) attrs[cleanK] = cleanV;
        }
      }
      clean.push({
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `var-${i + 1}`,
        label: item.label.trim().slice(0, 80),
        priceDelta: Number.isFinite(Number(item.priceDelta)) ? Number(item.priceDelta) : 0,
        sku: typeof item.sku === 'string' ? item.sku.trim() : undefined,
        stock:
          item.stock !== undefined && Number.isFinite(Number(item.stock))
            ? Math.max(0, Math.floor(Number(item.stock)))
            : undefined,
        weightKg:
          item.weightKg !== undefined && Number.isFinite(Number(item.weightKg))
            ? Math.max(0.01, Number(item.weightKg))
            : undefined,
        colorCode: sanitizeHexColor(item.colorCode),
        imageUrl: primaryImg,
        galleryUrls: galleryUrls.length > 0 ? galleryUrls : primaryImg ? [primaryImg] : undefined,
        attributes: Object.keys(attrs).length > 0 ? attrs : undefined,
        enabled: item.enabled !== false,
      });
    }
  }
  return clean.length > 0
    ? clean
    : [{id: 'var-standard', label: 'Standard Edition', priceDelta: 0, enabled: true}];
}

function parseProductOffers(
  raw: unknown,
  allProducts: Product[],
  selfProductId?: string,
): ProductOfferConfig[] {
  if (!Array.isArray(raw)) return [];
  const out: ProductOfferConfig[] = [];
  const seenOfferProductIds = new Set<string>();
  const validCurr: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP'];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<ProductOfferConfig>;
    const offerProductId = String(obj.offerProductId || '').trim();
    if (!offerProductId || offerProductId === selfProductId || seenOfferProductIds.has(offerProductId)) {
      continue;
    }
    const targetProd = allProducts.find((p) => p.id === offerProductId);
    if (!targetProd) continue;
    seenOfferProductIds.add(offerProductId);
    const isFree = Boolean(obj.isFree);
    const currencyPrices: Partial<Record<CurrencyCode, number>> = {};
    if (obj.currencyPrices && typeof obj.currencyPrices === 'object') {
      for (const code of validCurr) {
        const val = (obj.currencyPrices as Record<string, unknown>)[code];
        if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
          currencyPrices[code] = Math.round(val * 100) / 100;
        }
      }
    }
    const offerPriceInr = isFree
      ? 0
      : typeof obj.offerPriceInr === 'number' && Number.isFinite(obj.offerPriceInr) && obj.offerPriceInr >= 0
        ? Math.round(obj.offerPriceInr * 100) / 100
        : typeof currencyPrices.INR === 'number'
          ? currencyPrices.INR
          : targetProd.salePrice;
    out.push({
      id:
        typeof obj.id === 'string' && obj.id.trim()
          ? obj.id.trim().slice(0, 80)
          : `offer-${out.length + 1}`,
      offerProductId,
      isFree,
      offerPriceInr,
      currencyPrices,
      prepaidOnly: Boolean(obj.prepaidOnly),
      label: typeof obj.label === 'string' ? obj.label.trim().slice(0, 80) : undefined,
    });
    if (out.length >= 10) break;
  }
  return out;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderOtpEmail(
  template: OtpEmailTemplate,
  vars: {name: string; otp: string; purpose: string; storeName: string},
): {subject: string; text: string; html: string} {
  const expiry = String(Math.max(3, Math.min(30, Number(template.expiryMinutes || 10))));
  const accent = /^#[0-9a-fA-F]{6}$/.test(template.accentColor || '')
    ? template.accentColor
    : '#7A241D';
  const applyPlain = (raw: string) =>
    raw
      .replace(/\{\{name\}\}/g, vars.name || 'Devotee')
      .replace(/\{\{otp\}\}/g, vars.otp)
      .replace(/\{\{purpose\}\}/g, vars.purpose)
      .replace(/\{\{expiryMinutes\}\}/g, expiry)
      .replace(/\{\{storeName\}\}/g, vars.storeName);

  const subject = applyPlain(template.subject);
  const heading = applyPlain(template.heading);
  const intro = applyPlain(template.introText);
  const footer = applyPlain(template.footerText);

  const text = `${heading}\n\n${intro}\n\nYour 6-digit OTP: ${vars.otp}\nExpires in: ${expiry} minutes\n\n${footer}\n\n— ${vars.storeName}`;
  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#FAF7F2;font-family:Arial,sans-serif;color:#1F1A16;">
    <table width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;margin:0 auto;background:#FFFFFF;border:1px solid #E4D9C8;border-radius:10px;overflow:hidden;">
      <tr>
        <td style="background:${accent};color:#FAF7F2;padding:20px 24px;">
          <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#F3ECE1;">${escapeHtml(vars.storeName)}</div>
          <h1 style="margin:6px 0 0;font-size:22px;font-weight:600;color:#FFFFFF;">${escapeHtml(heading)}</h1>
        </td>
      </tr>
      <tr>
        <td style="padding:24px;">
          <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#4A3F35;">${escapeHtml(intro)}</p>
          <div style="background:#FAF7F2;border:1px dashed ${accent};border-radius:8px;padding:18px;text-align:center;margin:18px 0;">
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#6B5E52;margin-bottom:6px;">One-Time Verification Code</div>
            <div style="font-size:32px;font-weight:700;letter-spacing:6px;color:${accent};font-family:monospace;">${escapeHtml(vars.otp)}</div>
            <div style="font-size:12px;color:#6B5E52;margin-top:8px;">Valid for ${escapeHtml(expiry)} minutes</div>
          </div>
          <p style="margin:18px 0 0;font-size:12px;line-height:1.5;color:#6B5E52;border-top:1px solid #F3ECE1;padding-top:14px;">${escapeHtml(footer)}</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return {subject, text, html};
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function generateBase32Secret(byteLength = 20): string {
  const bytes = crypto.randomBytes(byteLength);
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function decodeBase32(secret: string): Buffer {
  const cleaned = secret.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function computeHotp(keyBuf: Buffer, counter: number): string {
  const counterBuf = Buffer.alloc(8);
  let tmp = counter;
  for (let i = 7; i >= 0; i--) {
    counterBuf[i] = tmp & 0xff;
    tmp = Math.floor(tmp / 256);
  }
  const hmac = crypto.createHmac('sha1', keyBuf).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, '0');
}

function verifyTotpCode(secretBase32: string, candidateCode: string): boolean {
  const cleanCode = candidateCode.replace(/\s+/g, '').trim();
  if (!/^\d{6}$/.test(cleanCode) || !secretBase32) return false;
  const keyBuf = decodeBase32(secretBase32);
  if (keyBuf.length < 10) return false;
  const step = Math.floor(Date.now() / 30_000);
  const candBuf = Buffer.from(cleanCode, 'utf8');
  for (const offset of [-1, 0, 1]) {
    const expected = computeHotp(keyBuf, step + offset);
    const expBuf = Buffer.from(expected, 'utf8');
    if (candBuf.length === expBuf.length && crypto.timingSafeEqual(candBuf, expBuf)) {
      return true;
    }
  }
  return false;
}

async function buildTotpSetupPayload(
  email: string,
  secret: string,
  issuerName = 'Advitya Sanatani Store',
): Promise<{secret: string; otpauthUrl: string; qrDataUrl: string}> {
  const issuer = issuerName;
  const otpauthUrl = `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl, {width: 220, margin: 1});
  return {secret, otpauthUrl, qrDataUrl};
}

function signActionToken(
  kind: 'totp_challenge' | 'totp_recovery' | 'oauth_state' | 'admin_setup',
  data: Record<string, string>,
  ttlMs = 10 * 60 * 1000,
): string {
  const payload = {...data, kind, exp: Date.now() + ttlMs, nonce: crypto.randomBytes(8).toString('hex')};
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyActionToken(
  token: string,
  expectedKind: 'totp_challenge' | 'totp_recovery' | 'oauth_state' | 'admin_setup',
): Record<string, string> | null {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Record<
      string,
      unknown
    >;
    if (
      payload.kind !== expectedKind ||
      typeof payload.exp !== 'number' ||
      payload.exp <= Date.now()
    ) {
      return null;
    }
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(payload)) {
      if (typeof v === 'string') clean[k] = v;
    }
    return clean;
  } catch {
    return null;
  }
}

function getBaseAppUrl(): string {
  const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl;
  }
  return `http://localhost:${PORT}`;
}

function isSafePublicHttpsEndpoint(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host === '::1'
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function resolveZohoRegionDc(rawDc?: string, smtpHost?: string, envDc?: string): string {
  const allowed = ['in', 'com', 'eu', 'com.au', 'jp'];
  if (envDc && allowed.includes(envDc.toLowerCase())) return envDc.toLowerCase();
  if (rawDc && allowed.includes(rawDc.toLowerCase())) return rawDc.toLowerCase();
  const h = (smtpHost || '').toLowerCase();
  if (h.endsWith('.com.au')) return 'com.au';
  if (h.endsWith('.eu')) return 'eu';
  if (h.endsWith('.jp')) return 'jp';
  if (h.endsWith('.com')) return 'com';
  return 'in';
}

async function sendViaCloudEmailApi(params: {
  providerId: string;
  smtpHost: string;
  apiRegionDc?: string;
  apiEndpointUrl?: string;
  zohoAccountId?: string;
  fromName: string;
  fromEmail: string;
  replyToEmail?: string;
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<{ok: boolean; detail: string; attempted: boolean}> {
  const {
    providerId,
    smtpHost,
    apiRegionDc,
    apiEndpointUrl,
    zohoAccountId,
    fromName,
    fromEmail,
    replyToEmail,
    to,
    subject,
    text,
    html,
  } = params;
  const fromFormatted = fromName ? `"${fromName}" <${fromEmail}>` : fromEmail;

  if (providerId === 'resend') {
    const key = (process.env.RESEND_API_KEY || '').trim();
    if (!key) return {attempted: false, ok: false, detail: 'RESEND_API_KEY missing in Secrets/.env'};
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Authorization: `Bearer ${key}`},
      body: JSON.stringify({
        from: fromFormatted,
        to: [to],
        subject,
        text,
        ...(html ? {html} : {}),
        ...(replyToEmail ? {reply_to: replyToEmail} : {}),
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      return {attempted: true, ok: false, detail: `Resend API ${res.status}: ${errText.slice(0, 180)}`};
    }
    return {attempted: true, ok: true, detail: 'Delivered via Resend Cloud REST API (HTTPS)'};
  }

  if (providerId === 'sendgrid') {
    const key = (process.env.SENDGRID_API_KEY || '').trim();
    if (!key) return {attempted: false, ok: false, detail: 'SENDGRID_API_KEY missing in Secrets/.env'};
    const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Authorization: `Bearer ${key}`},
      body: JSON.stringify({
        personalizations: [{to: [{email: to}]}],
        from: {email: fromEmail, ...(fromName ? {name: fromName} : {})},
        ...(replyToEmail ? {reply_to: {email: replyToEmail}} : {}),
        subject,
        content: [
          {type: 'text/plain', value: text},
          ...(html ? [{type: 'text/html', value: html}] : []),
        ],
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      return {attempted: true, ok: false, detail: `SendGrid API ${res.status}: ${errText.slice(0, 180)}`};
    }
    return {attempted: true, ok: true, detail: 'Delivered via Twilio SendGrid REST API (HTTPS)'};
  }

  if (providerId === 'brevo') {
    const key = (process.env.BREVO_API_KEY || '').trim();
    if (!key) return {attempted: false, ok: false, detail: 'BREVO_API_KEY missing in Secrets/.env'};
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'api-key': key},
      body: JSON.stringify({
        sender: {email: fromEmail, ...(fromName ? {name: fromName} : {})},
        to: [{email: to}],
        ...(replyToEmail ? {replyTo: {email: replyToEmail}} : {}),
        subject,
        textContent: text,
        ...(html ? {htmlContent: html} : {}),
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      return {attempted: true, ok: false, detail: `Brevo API ${res.status}: ${errText.slice(0, 180)}`};
    }
    return {attempted: true, ok: true, detail: 'Delivered via Brevo Cloud REST API (HTTPS)'};
  }

  if (providerId === 'postmark') {
    const key = (process.env.POSTMARK_SERVER_TOKEN || '').trim();
    if (!key) {
      return {attempted: false, ok: false, detail: 'POSTMARK_SERVER_TOKEN missing in Secrets/.env'};
    }
    const res = await fetch('https://api.postmarkapp.com/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Postmark-Server-Token': key,
      },
      body: JSON.stringify({
        From: fromFormatted,
        To: to,
        ...(replyToEmail ? {ReplyTo: replyToEmail} : {}),
        Subject: subject,
        TextBody: text,
        ...(html ? {HtmlBody: html} : {}),
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      return {attempted: true, ok: false, detail: `Postmark API ${res.status}: ${errText.slice(0, 180)}`};
    }
    return {attempted: true, ok: true, detail: 'Delivered via Postmark Cloud REST API (HTTPS)'};
  }

  if (providerId === 'mailgun') {
    const key = (process.env.MAILGUN_API_KEY || '').trim();
    const domain = (process.env.MAILGUN_DOMAIN || '').trim();
    if (!key || !domain) {
      return {attempted: false, ok: false, detail: 'MAILGUN_API_KEY or MAILGUN_DOMAIN missing in Secrets/.env'};
    }
    const isEu = smtpHost.toLowerCase().includes('.eu.');
    const form = new URLSearchParams();
    form.set('from', fromFormatted);
    form.set('to', to);
    form.set('subject', subject);
    form.set('text', text);
    if (html) form.set('html', html);
    if (replyToEmail) form.set('h:Reply-To', replyToEmail);
    const basic = Buffer.from(`api:${key}`).toString('base64');
    const res = await fetch(
      `https://${isEu ? 'api.eu.mailgun.net' : 'api.mailgun.net'}/v3/${encodeURIComponent(domain)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basic}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      },
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      return {attempted: true, ok: false, detail: `Mailgun API ${res.status}: ${errText.slice(0, 180)}`};
    }
    return {
      attempted: true,
      ok: true,
      detail: `Delivered via Mailgun ${isEu ? 'EU' : 'US'} REST API (HTTPS)`,
    };
  }

  if (providerId === 'mailersend') {
    const key = (process.env.MAILERSEND_API_KEY || '').trim();
    if (!key) return {attempted: false, ok: false, detail: 'MAILERSEND_API_KEY missing in Secrets/.env'};
    const res = await fetch('https://api.mailersend.com/v1/email', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Authorization: `Bearer ${key}`},
      body: JSON.stringify({
        from: {email: fromEmail, ...(fromName ? {name: fromName} : {})},
        to: [{email: to}],
        ...(replyToEmail ? {reply_to: [{email: replyToEmail}]} : {}),
        subject,
        text,
        ...(html ? {html} : {}),
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      return {attempted: true, ok: false, detail: `MailerSend API ${res.status}: ${errText.slice(0, 180)}`};
    }
    return {attempted: true, ok: true, detail: 'Delivered via MailerSend REST API (HTTPS)'};
  }

  if (providerId === 'zepto_mail') {
    const key = (process.env.ZEPTOMAIL_API_KEY || '').trim();
    if (!key) {
      return {
        attempted: false,
        ok: false,
        detail: 'ZEPTOMAIL_API_KEY missing in Secrets/.env',
      };
    }
    const dc = resolveZohoRegionDc(apiRegionDc, smtpHost, process.env.ZEPTOMAIL_DC);
    const endpoint = `https://api.zeptomail.${dc}/v1.1/email`;
    const authHeader = key.toLowerCase().startsWith('zoho-enczapikey')
      ? key
      : `Zoho-enczapikey ${key}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify({
        from: {address: fromEmail, ...(fromName ? {name: fromName} : {})},
        to: [{email_address: {address: to}}],
        ...(replyToEmail ? {reply_to: [{address: replyToEmail}]} : {}),
        subject,
        ...(html ? {htmlbody: html} : {textbody: text}),
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      return {
        attempted: true,
        ok: false,
        detail: `ZeptoMail API (${dc}) ${res.status}: ${errText.slice(0, 180)}`,
      };
    }
    return {
      attempted: true,
      ok: true,
      detail: `Delivered via Zoho ZeptoMail Cloud REST API (.${dc})`,
    };
  }

  if (providerId === 'zoho_mail') {
    const clientId = (process.env.ZOHO_MAIL_CLIENT_ID || '').trim();
    const clientSecret = (process.env.ZOHO_MAIL_CLIENT_SECRET || '').trim();
    const refreshToken = (process.env.ZOHO_MAIL_REFRESH_TOKEN || '').trim();
    if (!clientId || !clientSecret || !refreshToken) {
      return {
        attempted: false,
        ok: false,
        detail:
          'ZOHO_MAIL_CLIENT_ID, ZOHO_MAIL_CLIENT_SECRET, or ZOHO_MAIL_REFRESH_TOKEN missing in Secrets/.env',
      };
    }
    const dc = resolveZohoRegionDc(apiRegionDc, smtpHost, process.env.ZOHO_MAIL_DC);
    const tokenForm = new URLSearchParams();
    tokenForm.set('refresh_token', refreshToken);
    tokenForm.set('client_id', clientId);
    tokenForm.set('client_secret', clientSecret);
    tokenForm.set('grant_type', 'refresh_token');
    const tokenRes = await fetch(`https://accounts.zoho.${dc}/oauth/v2/token`, {
      method: 'POST',
      headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: tokenForm.toString(),
    });
    if (!tokenRes.ok) {
      const errText = await tokenRes.text().catch(() => tokenRes.statusText);
      return {
        attempted: true,
        ok: false,
        detail: `Zoho OAuth (${dc}) ${tokenRes.status}: ${errText.slice(0, 160)}`,
      };
    }
    const tokenJson = (await tokenRes.json()) as {access_token?: string; error?: string};
    const accessToken = tokenJson.access_token || '';
    if (!accessToken) {
      return {
        attempted: true,
        ok: false,
        detail: `Zoho OAuth token error: ${tokenJson.error || 'No access_token returned'}`,
      };
    }
    let resolvedAccountId = (process.env.ZOHO_MAIL_ACCOUNT_ID || zohoAccountId || '').trim();
    if (!resolvedAccountId) {
      const acctRes = await fetch(`https://mail.zoho.${dc}/api/accounts`, {
        headers: {Authorization: `Zoho-oauthtoken ${accessToken}`, Accept: 'application/json'},
      });
      if (acctRes.ok) {
        const acctData = (await acctRes.json()) as {
          data?: Array<{accountId?: string; primaryEmailAddress?: string}>;
        };
        const matched =
          acctData.data?.find(
            (a) => a.primaryEmailAddress?.toLowerCase() === fromEmail.toLowerCase(),
          ) || acctData.data?.[0];
        resolvedAccountId = String(matched?.accountId || '').trim();
      }
    }
    if (!resolvedAccountId) {
      return {
        attempted: true,
        ok: false,
        detail:
          'Unable to detect Zoho Mail Account ID; set ZOHO_MAIL_ACCOUNT_ID in .env or Admin -> Email Settings.',
      };
    }
    const sendRes = await fetch(
      `https://mail.zoho.${dc}/api/accounts/${encodeURIComponent(resolvedAccountId)}/messages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Zoho-oauthtoken ${accessToken}`,
        },
        body: JSON.stringify({
          fromAddress: fromEmail,
          toAddress: to,
          subject,
          content: html || text,
          mailFormat: html ? 'html' : 'plaintext',
        }),
      },
    );
    if (!sendRes.ok) {
      const errText = await sendRes.text().catch(() => sendRes.statusText);
      return {
        attempted: true,
        ok: false,
        detail: `Zoho Mail REST API (${dc}) ${sendRes.status}: ${errText.slice(0, 180)}`,
      };
    }
    return {
      attempted: true,
      ok: true,
      detail: `Delivered via Zoho Mail Cloud REST API (.${dc}) — Free Plan Compatible`,
    };
  }

  if (providerId === 'custom_rest_api') {
    const endpoint = (process.env.CUSTOM_MAIL_API_URL || apiEndpointUrl || '').trim();
    const key = (process.env.CUSTOM_MAIL_API_KEY || '').trim();
    if (!endpoint || !key) {
      return {
        attempted: false,
        ok: false,
        detail: 'CUSTOM_MAIL_API_URL or CUSTOM_MAIL_API_KEY missing in Secrets/.env',
      };
    }
    if (!isSafePublicHttpsEndpoint(endpoint)) {
      return {
        attempted: true,
        ok: false,
        detail: 'Blocked unsafe Cloud Mail REST endpoint URL (must be public https:// URL).',
      };
    }
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        from: fromEmail,
        fromName,
        to,
        ...(replyToEmail ? {replyTo: replyToEmail} : {}),
        subject,
        text,
        ...(html ? {html} : {}),
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      return {
        attempted: true,
        ok: false,
        detail: `Cloud Mail REST API ${res.status}: ${errText.slice(0, 180)}`,
      };
    }
    return {attempted: true, ok: true, detail: 'Delivered via Custom Cloud REST Mail API (HTTPS)'};
  }

  return {attempted: false, ok: false, detail: 'Selected provider uses standard SMTP relay.'};
}

async function dispatchEmail(
  db: StoreDatabase,
  params: {
    to: string;
    subject: string;
    text: string;
    html?: string;
    attachments?: EmailAttachmentPayload[];
    type: EmailDispatchLog['type'];
  },
): Promise<EmailDispatchLog> {
  const emailCfg = db.settings.email;
  const providerId = (emailCfg.providerId || process.env.EMAIL_PROVIDER || 'custom_smtp').trim();
  const providerPreset = getEmailProviderPreset(providerId);
  const transportMode = emailCfg.transportMode === 'api' || process.env.EMAIL_TRANSPORT === 'api' ? 'api' : 'smtp';
  const smtpHost = (emailCfg.smtpHost || process.env.SMTP_HOST || providerPreset.smtpHost || '').trim();
  const smtpUser = (emailCfg.smtpUser || process.env.SMTP_USER || '').trim();
  const apiBackedSmtpSecret =
    providerId === 'sendgrid'
      ? process.env.SENDGRID_API_KEY || ''
      : providerId === 'resend'
        ? process.env.RESEND_API_KEY || ''
        : providerId === 'postmark'
          ? process.env.POSTMARK_SERVER_TOKEN || ''
          : providerId === 'mailersend'
            ? process.env.MAILERSEND_API_KEY || ''
            : providerId === 'zepto_mail'
              ? process.env.ZEPTOMAIL_API_KEY || ''
              : '';
  const smtpPass = (process.env.SMTP_PASS || apiBackedSmtpSecret || '').trim();
  const smtpPort = Number(emailCfg.smtpPort || process.env.SMTP_PORT || providerPreset.smtpPort || 587);
  const securityMode = emailCfg.securityMode || providerPreset.securityMode || 'auto';
  const fromName = (emailCfg.fromName || db.settings.websiteName || 'Advitya Sanatani Store').trim();
  const fromEmail = (emailCfg.fromEmail || process.env.SMTP_FROM || 'orders@advityasanatani.in').trim();
  const replyToEmail = (emailCfg.replyToEmail || process.env.SMTP_REPLY_TO || '').trim();
  const fromHeader = `"${fromName}" <${fromEmail}>`;

  if (!emailCfg.enabled) {
    const disabledEntry: EmailDispatchLog = {
      id: crypto.randomUUID(),
      to: params.to,
      subject: params.subject,
      type: params.type,
      status: 'queued_preview',
      detail: 'Email dispatch toggle is OFF in Admin -> Notifications & Email.',
      createdAt: new Date().toISOString(),
    };
    db.emailLogs.unshift(disabledEntry);
    db.emailLogs = db.emailLogs.slice(0, 80);
    return disabledEntry;
  }

  let htmlForApi = params.html;
  if (htmlForApi && params.attachments && params.attachments.length > 0) {
    for (const att of params.attachments) {
      const dataUri = `data:${att.contentType || 'image/jpeg'};base64,${att.content.toString('base64')}`;
      htmlForApi = htmlForApi.split(`cid:${att.cid}`).join(dataUri);
    }
  }

  if (transportMode === 'api' && providerPreset.supportsHttpApi) {
    try {
      const apiRes = await sendViaCloudEmailApi({
        providerId,
        smtpHost,
        apiRegionDc: emailCfg.apiRegionDc,
        apiEndpointUrl: emailCfg.apiEndpointUrl,
        zohoAccountId: emailCfg.zohoAccountId,
        fromName,
        fromEmail,
        replyToEmail: replyToEmail || undefined,
        to: params.to,
        subject: params.subject,
        text: params.text,
        html: htmlForApi,
      });
      if (apiRes.attempted) {
        const entry: EmailDispatchLog = {
          id: crypto.randomUUID(),
          to: params.to,
          subject: params.subject,
          type: params.type,
          status: apiRes.ok ? 'sent' : 'failed',
          detail: apiRes.detail,
          createdAt: new Date().toISOString(),
        };
        db.emailLogs.unshift(entry);
        db.emailLogs = db.emailLogs.slice(0, 80);
        return entry;
      }
      // If API key is not configured yet, fall back to SMTP if configured or log preview notice
      if (!smtpHost || !smtpUser || !smtpPass) {
        const previewEntry: EmailDispatchLog = {
          id: crypto.randomUUID(),
          to: params.to,
          subject: params.subject,
          type: params.type,
          status: 'queued_preview',
          detail: `${apiRes.detail} — logged in Preview Mode.`,
          createdAt: new Date().toISOString(),
        };
        db.emailLogs.unshift(previewEntry);
        db.emailLogs = db.emailLogs.slice(0, 80);
        return previewEntry;
      }
    } catch (err) {
      const entry: EmailDispatchLog = {
        id: crypto.randomUUID(),
        to: params.to,
        subject: params.subject,
        type: params.type,
        status: 'failed',
        detail: err instanceof Error ? err.message : 'Cloud Email REST API error',
        createdAt: new Date().toISOString(),
      };
      db.emailLogs.unshift(entry);
      db.emailLogs = db.emailLogs.slice(0, 80);
      return entry;
    }
  }

  if (smtpHost && smtpUser && smtpPass) {
    try {
      const useSsl =
        securityMode === 'ssl_tls'
          ? true
          : securityMode === 'starttls' || securityMode === 'none'
            ? false
            : smtpPort === 465;
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: useSsl,
        requireTLS: securityMode === 'starttls',
        ignoreTLS: securityMode === 'none',
        auth: {user: smtpUser, pass: smtpPass},
      });
      await transporter.sendMail({
        from: fromHeader,
        to: params.to,
        ...(replyToEmail ? {replyTo: replyToEmail} : {}),
        subject: params.subject,
        text: params.text,
        ...(params.html ? {html: params.html} : {}),
        ...(params.attachments && params.attachments.length > 0
          ? {attachments: params.attachments}
          : {}),
      });
      const entry: EmailDispatchLog = {
        id: crypto.randomUUID(),
        to: params.to,
        subject: params.subject,
        type: params.type,
        status: 'sent',
        detail: `Delivered via ${providerPreset.name} SMTP (${smtpHost}:${smtpPort})`,
        createdAt: new Date().toISOString(),
      };
      db.emailLogs.unshift(entry);
      db.emailLogs = db.emailLogs.slice(0, 80);
      return entry;
    } catch (err) {
      const entry: EmailDispatchLog = {
        id: crypto.randomUUID(),
        to: params.to,
        subject: params.subject,
        type: params.type,
        status: 'failed',
        detail: err instanceof Error ? err.message : 'SMTP delivery error',
        createdAt: new Date().toISOString(),
      };
      db.emailLogs.unshift(entry);
      db.emailLogs = db.emailLogs.slice(0, 80);
      return entry;
    }
  }

  const previewEntry: EmailDispatchLog = {
    id: crypto.randomUUID(),
    to: params.to,
    subject: params.subject,
    type: params.type,
    status: 'queued_preview',
    detail: `Preview Log Mode (${providerPreset.name}): configure SMTP_PASS${
      providerPreset.apiEnvKeys?.length ? ` or ${providerPreset.apiEnvKeys.join(' / ')}` : ''
    } in .env / Secrets for live delivery.`,
    createdAt: new Date().toISOString(),
  };
  db.emailLogs.unshift(previewEntry);
  db.emailLogs = db.emailLogs.slice(0, 80);
  return previewEntry;
}

async function getShiprocketToken(db?: StoreDatabase): Promise<string | null> {
  const srPartner = db?.settings?.courierPartners?.find((c) => c.id === 'shiprocket');
  let vaultSecret = '';
  try {
    const sf = path.resolve(DATA_DIR, 'courier-secrets.json');
    if (fs.existsSync(sf)) {
      const parsed = JSON.parse(fs.readFileSync(sf, 'utf8')) as Record<string, {secret?: string}>;
      vaultSecret = parsed.shiprocket?.secret || '';
    }
  } catch {
    // ignore
  }
  const email = (process.env.SHIPROCKET_EMAIL || srPartner?.accountKeyOrId || '').trim();
  const password = (process.env.SHIPROCKET_PASSWORD || vaultSecret || '').trim();
  if (!email || !password) return null;
  try {
    const res = await fetch('https://apiv2.shiprocket.in/v1/external/auth/login', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({email, password}),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {token?: string};
    return data.token || null;
  } catch {
    return null;
  }
}

function findCategoryShippingOverride(
  shippingCfg: StorefrontShippingDisplayConfig | undefined,
  category?: string,
): CategoryShippingOverride | undefined {
  if (!category || !shippingCfg?.categoryOverrides) return undefined;
  const target = category.trim().toLowerCase();
  for (const [k, val] of Object.entries(shippingCfg.categoryOverrides)) {
    if (k.trim().toLowerCase() === target && val?.enabled !== false) {
      return val;
    }
  }
  return undefined;
}

function estimateAffordableCouriers(params: {
  db: StoreDatabase;
  originPin: string;
  destPin: string;
  weightKg: number;
  category?: string;
  cartSubtotal?: number;
  isInternational?: boolean;
}): CourierEstimate[] {
  const {db, originPin, destPin, weightKg, category, cartSubtotal = 0, isInternational = false} = params;
  const isIndianPin = /^\d{6}$/.test(destPin) && !isInternational;
  const sameRegion = isIndianPin && originPin[0] === destPin[0];
  const metroPrefixes = ['11', '40', '56', '60', '70', '50', '38', '41'];
  const isMetro = isIndianPin && metroPrefixes.includes(destPin.slice(0, 2));
  const baseDays = !isIndianPin ? 6 : sameRegion ? 2 : isMetro ? 3 : 5;
  const extraHalfKg = Math.max(0, Math.ceil((weightKg - 0.5) / 0.5));

  const addDays = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toLocaleDateString('en-IN', {day: 'numeric', month: 'short'});
  };

  const catOverride = findCategoryShippingOverride(db.settings.storefrontShipping, category);
  const activePartners = (db.settings.courierPartners || DEFAULT_COURIER_PARTNERS).filter((c) => c.enabled);
  const preferredIds =
    catOverride?.preferredCourierIds && catOverride.preferredCourierIds.length > 0
      ? catOverride.preferredCourierIds
      : db.settings.storefrontShipping?.preferredCourierIds || [];

  const candidatePartners =
    preferredIds.length > 0
      ? activePartners.filter((p) => preferredIds.includes(p.id))
      : activePartners.filter((p) => (isIndianPin ? p.region === 'india' : p.region === 'global'));

  const pool =
    candidatePartners.length > 0
      ? candidatePartners
      : activePartners.length > 0
        ? activePartners
        : DEFAULT_COURIER_PARTNERS.filter((p) => p.enabled);

  const partnerBaseProfile: Record<
    string,
    {label: string; baseRateInr: number; perHalfKg: number; minDaysOffset: number; maxDaysOffset: number; cod: boolean}
  > = {
    india_post: {
      label: 'Fast & Secure Economy Parcel (India Post)',
      baseRateInr: 45,
      perHalfKg: 18,
      minDaysOffset: 2,
      maxDaysOffset: 4,
      cod: true,
    },
    shadowfax: {
      label: 'Fast & Secure Local & Surface (Shadowfax)',
      baseRateInr: 52,
      perHalfKg: 20,
      minDaysOffset: 1,
      maxDaysOffset: 3,
      cod: true,
    },
    delhivery: {
      label: 'Fast & Secure National Standard (Delhivery)',
      baseRateInr: 59,
      perHalfKg: 24,
      minDaysOffset: 1,
      maxDaysOffset: 2,
      cod: true,
    },
    xpressbees: {
      label: 'Fast & Secure National Value (Xpressbees)',
      baseRateInr: 62,
      perHalfKg: 22,
      minDaysOffset: 1,
      maxDaysOffset: 3,
      cod: true,
    },
    ecom_express: {
      label: 'Fast & Secure Surface Tracked (Ecom Express)',
      baseRateInr: 65,
      perHalfKg: 25,
      minDaysOffset: 1,
      maxDaysOffset: 3,
      cod: true,
    },
    dtdc: {
      label: 'Fast & Secure Express Parcel (DTDC)',
      baseRateInr: 74,
      perHalfKg: 28,
      minDaysOffset: 1,
      maxDaysOffset: 2,
      cod: true,
    },
    shiprocket: {
      label: 'Fast & Secure Multi-Carrier Aggregator',
      baseRateInr: 64,
      perHalfKg: 24,
      minDaysOffset: 0,
      maxDaysOffset: 2,
      cod: true,
    },
    bluedart: {
      label: 'Fast & Secure Priority Air (Blue Dart)',
      baseRateInr: 99,
      perHalfKg: 38,
      minDaysOffset: 0,
      maxDaysOffset: 1,
      cod: true,
    },
    aramex: {
      label: 'Fast & Secure Global Economy (Aramex)',
      baseRateInr: 1180,
      perHalfKg: 360,
      minDaysOffset: 1,
      maxDaysOffset: 4,
      cod: false,
    },
    fedex: {
      label: 'Fast & Secure International Priority (FedEx)',
      baseRateInr: 1290,
      perHalfKg: 420,
      minDaysOffset: 0,
      maxDaysOffset: 2,
      cod: false,
    },
    dhl: {
      label: 'Fast & Secure International Air Express (DHL)',
      baseRateInr: 1390,
      perHalfKg: 450,
      minDaysOffset: 0,
      maxDaysOffset: 2,
      cod: false,
    },
    ups: {
      label: 'Fast & Secure Worldwide Express (UPS)',
      baseRateInr: 1440,
      perHalfKg: 460,
      minDaysOffset: 0,
      maxDaysOffset: 3,
      cod: false,
    },
    usps_royal_mail: {
      label: 'Fast & Secure Postal Air Partner (USPS / Royal Mail)',
      baseRateInr: 1090,
      perHalfKg: 340,
      minDaysOffset: 2,
      maxDaysOffset: 5,
      cod: false,
    },
  };

  const matchedZone = (db.settings.shippingZones || []).find((z) => {
    if (!z.enabled) return false;
    if (isIndianPin && z.countries.some((c) => c.toLowerCase() === 'india')) {
      if (z.pinPrefixes.length > 0) {
        return z.pinPrefixes.some((p) => destPin.startsWith(p.trim()));
      }
      return true;
    }
    if (!isIndianPin && (z.countries.includes('*') || z.countries.some((c) => c.toLowerCase() !== 'india'))) {
      return true;
    }
    return false;
  });

  const shippingMethods = (db.settings.shippingMethods || DEFAULT_SHIPPING_METHODS).filter(
    (m) => m.enabled && m.type !== 'local_pickup',
  );

  const freeThreshold =
    typeof catOverride?.freeShippingAboveInr === 'number' && catOverride.freeShippingAboveInr > 0
      ? catOverride.freeShippingAboveInr
      : matchedZone?.freeShippingThreshold || 0;

  const isFreeByThreshold = freeThreshold > 0 && cartSubtotal >= freeThreshold;

  const estimates: Array<CourierEstimate & {sortDays: number}> = pool.slice(0, 6).map((partner) => {
    const prof = partnerBaseProfile[partner.id];
    const regionAdjustedBase =
      partner.region === 'global'
        ? prof?.baseRateInr ?? 1290
        : (prof?.baseRateInr ?? 68) + (sameRegion ? -8 : isMetro ? 0 : 12);

    const linkedMethod = shippingMethods.find((m) => m.carrierId === partner.id);
    const computedWeightRate = Math.max(
      0,
      Math.round(
        typeof catOverride?.customShippingFeeInr === 'number'
          ? catOverride.customShippingFeeInr
          : linkedMethod && linkedMethod.price > 0
            ? linkedMethod.price + extraHalfKg * 15
            : regionAdjustedBase + extraHalfKg * (prof?.perHalfKg ?? 24),
      ),
    );

    const finalRate =
      isFreeByThreshold ||
      (linkedMethod?.freeOverAmount && linkedMethod.freeOverAmount > 0 && cartSubtotal >= linkedMethod.freeOverAmount)
        ? 0
        : computedWeightRate;

    const minD = Math.max(1, baseDays + (prof?.minDaysOffset ?? 1));
    const maxD = Math.max(minD + 1, baseDays + (prof?.maxDaysOffset ?? 2));
    const estDaysText =
      catOverride?.estimatedDaysOverride?.trim() || `${minD}–${maxD} business days`;

    return {
      courierName: prof?.label || `Fast & Secure · ${partner.name}`,
      estimatedDays: estDaysText,
      etdDate: addDays(minD),
      rateInr: finalRate,
      codAvailable: isIndianPin ? (prof ? prof.cod : true) : false,
      liveShiprocket: false,
      region: partner.region,
      carrierId: partner.id,
      sortDays: minD,
    };
  });

  const autoAffordable = db.settings.storefrontShipping?.autoSelectMostAffordable !== false;
  if (autoAffordable) {
    estimates.sort((a, b) => a.rateInr - b.rateInr || a.sortDays - b.sortDays);
  }

  return estimates.map((item, idx) => ({
    courierName: item.courierName,
    estimatedDays: item.estimatedDays,
    etdDate: item.etdDate,
    rateInr: item.rateInr,
    codAvailable: item.codAvailable,
    liveShiprocket: item.liveShiprocket,
    recommended: idx === 0,
    region: item.region,
    carrierId: item.carrierId,
  }));
}

function sqlEscape(val: string): string {
  return `'${val.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

function generateSqlDump(db: StoreDatabase): string {
  const lines: string[] = [
    '-- Advitya Sanatani Store Database Export',
    `-- Exported at ${new Date().toISOString()}`,
    '',
  ];
  const schemaFile = path.resolve(PHP_EXPORT_DIR, 'schema.sql');
  if (fs.existsSync(schemaFile)) {
    lines.push(fs.readFileSync(schemaFile, 'utf8'));
    lines.push('');
  }
  lines.push('-- Live Catalog Snapshot');
  for (const p of db.products) {
    lines.push(
      `INSERT INTO products (name, slug, sku, category, regular_price, sale_price, stock, origin, short_description, description, ritual_note, image_path, prepaid_bonus_eligible, status) VALUES (${sqlEscape(p.name)}, ${sqlEscape(p.slug)}, ${sqlEscape(p.sku)}, ${sqlEscape(p.category)}, ${p.regularPrice.toFixed(2)}, ${p.salePrice.toFixed(2)}, ${p.stock}, ${sqlEscape(p.origin)}, ${sqlEscape(p.shortDescription)}, ${sqlEscape(p.description)}, ${sqlEscape(p.ritualNote)}, ${sqlEscape(p.imageUrl.replace(/^\/src\/assets\/images\//, 'uploads/').replace(/^\/uploads\//, 'uploads/'))}, ${p.prepaidBonusEligible ? 1 : 0}, ${sqlEscape(p.status)}) ON DUPLICATE KEY UPDATE sale_price=VALUES(sale_price), stock=VALUES(stock), regular_price=VALUES(regular_price);`,
    );
  }
  if (db.orders.length > 0) {
    lines.push('');
    lines.push('-- Live Orders Snapshot');
    for (const o of db.orders) {
      lines.push(
        `INSERT IGNORE INTO orders (order_number, customer_name, phone, email, address, city, pin_code, gotra_note, payment_method, payment_gateway, total_amount, status) VALUES (${sqlEscape(o.orderNumber)}, ${sqlEscape(o.customerName)}, ${sqlEscape(o.phone)}, ${sqlEscape(o.email)}, ${sqlEscape(o.address)}, ${sqlEscape(o.city)}, ${sqlEscape(o.pinCode)}, ${sqlEscape(o.gotraNote)}, ${sqlEscape(o.paymentMethod)}, ${sqlEscape(o.paymentGatewayId)}, ${o.totalAmount.toFixed(2)}, ${sqlEscape(o.status)});`,
      );
    }
  }
  const normalizeUpload = (u: string) =>
    u.replace(/^\/src\/assets\/images\//, 'uploads/').replace(/^\/uploads\//, 'uploads/');
  const normalizeBanner = (b: BannerBlock): BannerBlock => ({
    ...b,
    imageUrl: normalizeUpload(b.imageUrl),
    videoUrl: b.videoUrl ? normalizeUpload(b.videoUrl) : b.videoUrl,
  });
  const cmsSnapshot: HomepageContent & {menu: MenuItemConfig[]} = {
    ...db.settings.homepage,
    brandLogoUrl: db.settings.homepage.brandLogoUrl
      ? normalizeUpload(db.settings.homepage.brandLogoUrl)
      : db.settings.homepage.brandLogoUrl,
    summerBanner: {
      ...db.settings.homepage.summerBanner,
      imageUrl: normalizeUpload(db.settings.homepage.summerBanner.imageUrl),
      videoUrl: db.settings.homepage.summerBanner.videoUrl
        ? normalizeUpload(db.settings.homepage.summerBanner.videoUrl)
        : db.settings.homepage.summerBanner.videoUrl,
      slides: Array.isArray(db.settings.homepage.summerBanner.slides)
        ? db.settings.homepage.summerBanner.slides.map((sl) => ({
            ...sl,
            imageUrl: normalizeUpload(sl.imageUrl),
            videoUrl: sl.videoUrl ? normalizeUpload(sl.videoUrl) : sl.videoUrl,
          }))
        : [],
    },
    allSplitLeftBanner: normalizeBanner(db.settings.homepage.allSplitLeftBanner),
    allSplitRightBanner: normalizeBanner(db.settings.homepage.allSplitRightBanner),
    categories: db.settings.homepage.categories.map((c) => ({
      ...c,
      imageUrl: normalizeUpload(c.imageUrl),
      splitLeftBanner: c.splitLeftBanner ? normalizeBanner(c.splitLeftBanner) : undefined,
      splitRightBanner: c.splitRightBanner ? normalizeBanner(c.splitRightBanner) : undefined,
      fullBanner: c.fullBanner ? normalizeBanner(c.fullBanner) : undefined,
    })),
    storyBanner: {
      ...db.settings.homepage.storyBanner,
      imageUrl: normalizeUpload(db.settings.homepage.storyBanner.imageUrl),
      videoUrl: db.settings.homepage.storyBanner.videoUrl
        ? normalizeUpload(db.settings.homepage.storyBanner.videoUrl)
        : db.settings.homepage.storyBanner.videoUrl,
    },
    menu: db.settings.menu,
  };
  lines.push('');
  lines.push('-- Live Homepage CMS (Summer Banner, Categories, Split/Full Banners, Story, Testimonials, Menu)');
  lines.push(
    `INSERT INTO homepage_cms (id, content_json) VALUES (1, ${sqlEscape(JSON.stringify(cmsSnapshot))}) ON DUPLICATE KEY UPDATE content_json=VALUES(content_json);`,
  );

  lines.push('');
  lines.push('-- Live Shipping Methods, Local Pickup & Courier Partners (Sanitized)');
  const exportShippingMethods = db.settings.shippingMethods || DEFAULT_SHIPPING_METHODS;
  exportShippingMethods.forEach((sm, idx) => {
    const safeName = String(sm.name || 'Shipping Method').slice(0, 150);
    const safeMethodType =
      sm.type === 'local_pickup' || sm.type === 'live_carrier' ? sm.type : 'flat_rate';
    const safeRegion = sm.region === 'india' || sm.region === 'global' ? sm.region : 'all';
    const safeEstimatedDays = String(sm.estimatedDays || '').slice(0, 64);
    const safePickupAddress = String(sm.addressOrNote || '').slice(0, 255);
    lines.push(
      `INSERT INTO shipping_methods (id, name, method_type, region, price, free_over_amount, estimated_days, pickup_address, enabled) VALUES (${idx + 1}, ${sqlEscape(safeName)}, ${sqlEscape(safeMethodType)}, ${sqlEscape(safeRegion)}, ${Number(sm.price || 0).toFixed(2)}, ${Number(sm.freeOverAmount || 0).toFixed(2)}, ${sqlEscape(safeEstimatedDays)}, ${sqlEscape(safePickupAddress)}, ${sm.enabled ? 1 : 0}) ON DUPLICATE KEY UPDATE name=VALUES(name), method_type=VALUES(method_type), region=VALUES(region), price=VALUES(price), free_over_amount=VALUES(free_over_amount), estimated_days=VALUES(estimated_days), pickup_address=VALUES(pickup_address), enabled=VALUES(enabled);`,
    );
  });
  const safeCouriers = (db.settings.courierPartners || DEFAULT_COURIER_PARTNERS).map((cp) => ({
    ...cp,
    accountKeyOrId: cp.accountKeyOrId ? '***CONFIGURED***' : '',
    secretConfigured: Boolean(cp.secretConfigured),
  }));
  lines.push(
    `UPDATE admin_settings SET website_name=${sqlEscape(db.settings.websiteName || 'Advitya Sanatani Store')}, invoice_prefix=${sqlEscape(db.settings.invoice.invoicePrefix ?? 'INV-')}, invoice_suffix=${sqlEscape(db.settings.invoice.invoiceSuffix ?? '')}, courier_partners_json=${sqlEscape(JSON.stringify(safeCouriers))} WHERE id = 1;`,
  );
  return lines.join('\n');
}

async function triggerWebhooks(
  db: StoreDatabase,
  event: WebhookConfig['event'],
  payload: unknown,
): Promise<void> {
  const targets = db.webhooks.filter((w) => w.active && w.event === event);
  for (const wh of targets) {
    try {
      const bodyStr = JSON.stringify({event, timestamp: new Date().toISOString(), data: payload});
      const sig = crypto.createHmac('sha256', wh.secret || '').update(bodyStr).digest('hex');
      const r = await fetch(wh.targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Event': event,
          'X-Webhook-Signature': sig,
        },
        body: bodyStr,
      });
      db.webhookLogs.unshift({
        id: crypto.randomUUID(),
        webhookId: wh.id,
        event,
        targetUrl: wh.targetUrl,
        statusCode: r.status,
        success: r.ok,
        createdAt: new Date().toISOString(),
      });
    } catch {
      db.webhookLogs.unshift({
        id: crypto.randomUUID(),
        webhookId: wh.id,
        event,
        targetUrl: wh.targetUrl,
        statusCode: 0,
        success: false,
        createdAt: new Date().toISOString(),
      });
    }
  }
  db.webhookLogs = db.webhookLogs.slice(0, 60);
}

async function processDueReviewInvitations(db: StoreDatabase): Promise<number> {
  if (!db.settings.email.sendReviewRequestOnDelivery || !db.settings.reviews.enabled) {
    return 0;
  }
  const tenDaysMs = 10 * 24 * 60 * 60 * 1000;
  const nowMs = Date.now();
  let dispatched = 0;

  for (const order of db.orders) {
    if (order.status !== 'delivered') continue;
    if (order.reviewVerificationSentAt) continue;
    if (order.reviewTokenMeta?.reviewSubmitted) continue;
    if (!order.email || !isValidEmail(order.email)) continue;
    const deliveredRef = order.deliveredAt || order.updatedAt || order.createdAt;
    const deliveredMs = Date.parse(deliveredRef);
    if (Number.isNaN(deliveredMs) || nowMs - deliveredMs < tenDaysMs) continue;

    if (!order.reviewVerificationToken) {
      order.reviewVerificationToken = crypto.randomBytes(16).toString('hex');
    }
    order.reviewTokenMeta = order.reviewTokenMeta || {clickCount: 0, reviewSubmitted: false};
    order.reviewVerificationSentAt = new Date().toISOString();
    const verifyUrl = `${getBaseAppUrl()}/?reviewToken=${order.reviewVerificationToken}&order=${encodeURIComponent(order.orderNumber)}`;
    const rendered = renderBrandedOrderEmail({
      db,
      dirs: {dataDir: DATA_DIR, uploadsDir: UPLOADS_DIR, assetsImagesDir: ASSETS_IMAGES_DIR},
      order,
      scenario: 'review_verification',
      customBody: `Namaste ${order.customerName},\n\nIt has been 10 days since your order ${order.orderNumber} from ${db.settings.websiteName} was delivered.\nClick below to auto-login directly to your verified review page (valid for 30 minutes, up to 3 opens; expires after your first review submission):\n${verifyUrl}`,
      renderMode: 'cid',
    });
    await dispatchEmail(db, {
      to: order.email,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      attachments: rendered.attachments,
      type: 'review_verification',
    });
    appendOrderNote(order, {
      author: 'Review Scheduler',
      message: `Sent 10-day post-delivery review invitation email to ${order.email}.`,
      visibility: 'private',
      eventType: 'email_sent',
    });
    dispatched++;
  }
  if (dispatched > 0) {
    saveDatabase(db);
  }
  return dispatched;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(compression({threshold: 1024}));
  app.use(express.json({limit: '30mb'}));
  app.use('/api', (req, res, next) => {
    if (req.path === '/img' || req.path.startsWith('/img/')) {
      next();
      return;
    }
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
    res.setHeader('X-Store-Cache-Version', getStoreCacheVersion());
    next();
  });

  ensureDirs();
  await bootstrapLocalFromExternalDbIfMissing(STORE_FILE);
  const bootDb = loadDatabase();
  const savedVer = getSqliteMeta(DATA_DIR, 'schema_version');
  if (savedVer !== APP_SCHEMA_VERSION) {
    try {
      await runSafeDatabaseUpgradeAndSync({
        dataDir: DATA_DIR,
        db: bootDb,
        mergeSettingsFn: mergeSettings,
        hydrateProductsFn: hydrateProducts,
        saveDatabaseFn: saveDatabase,
        reason: 'pre-upgrade',
      });
    } catch (err) {
      console.warn('Boot schema sync notice:', err instanceof Error ? err.message : err);
    }
  } else {
    await pushSnapshotToTargetEngine(DATA_DIR, bootDb, 'sqlite', 'boot');
    writeLatestReadableBackups(DATA_DIR, bootDb);
  }
  // Protect and auto-heal uploaded images/files across GitHub pulls & updates:
  // 1) Ingest any disk uploads into SQLite uploaded_files BLOB vault
  // 2) Pull missing binary uploads from MySQL/PostgreSQL if configured
  // 3) Restore any missing files back into uploads/ and media-vault/
  try {
    ingestExistingDiskUploadsIntoSqlite(DATA_DIR, [UPLOADS_DIR, MEDIA_VAULT_DIR, LEGACY_UPLOADS_DIR]);
    const configuredClient = getConfiguredDbClient();
    if (configuredClient === 'mysql' || configuredClient === 'postgres') {
      await pullUploadedFilesFromTargetEngine(DATA_DIR, configuredClient, [
        UPLOADS_DIR,
        MEDIA_VAULT_DIR,
        LEGACY_UPLOADS_DIR,
      ]);
    } else {
      restoreAllUploadedFilesToDisk(DATA_DIR, [UPLOADS_DIR, MEDIA_VAULT_DIR, LEGACY_UPLOADS_DIR]);
    }
  } catch (err) {
    console.warn('Media vault boot sync notice:', err instanceof Error ? err.message : err);
  }
  const autoSyncTimer = setInterval(() => {
    try {
      const rep = loadDbReplicationConfig(DATA_DIR);
      const env = getExternalDbEnvSummary(DATA_DIR);
      if (
        rep.autoSyncMainToSqlite &&
        (env.externalConfigured || rep.mysql.enabled || rep.postgres.enabled)
      ) {
        const latestDb = loadDatabase();
        void syncSnapshotToExternalDb(DATA_DIR, latestDb, 'periodic-auto-sync');
      }
    } catch {
      // keep background sync resilient
    }
  }, 5 * 60 * 1000);
  autoSyncTimer.unref?.();

  const reviewInviteTimer = setInterval(() => {
    try {
      const latestDb = loadDatabase();
      void processDueReviewInvitations(latestDb);
    } catch {
      // ignore scheduler error
    }
  }, 60 * 60 * 1000);
  reviewInviteTimer.unref?.();

  // Ensure a stable persisted IndexNow key and generate fresh SEO sitemap.xml & robots.txt on startup
  try {
    const existingSeoKey = bootDb.settings.seo?.indexNowKey;
    const normalizedSeo = sanitizeSeoSuiteConfig(bootDb.settings.seo);
    if (!existingSeoKey || !/^[a-f0-9]{16,64}$/i.test(existingSeoKey)) {
      normalizedSeo.indexNowKey = generateIndexNowKey();
      bootDb.settings.seo = normalizedSeo;
      saveDatabase(bootDb);
    }
    const seoBase = (bootDb.settings.siteUrl || getBaseAppUrl()).replace(/\/+$/, '');
    writeSeoStaticFiles(DATA_DIR, bootDb, seoBase);
  } catch (err) {
    console.warn('SEO file boot notice:', err instanceof Error ? err.message : err);
  }

  // Automatic 24-hour Broken Link Scanner, Auto-Repair & Auto-Removal Scheduler
  const runScheduledSeoCleanup = async () => {
    try {
      const latestDb = loadDatabase();
      const seoCfg = sanitizeSeoSuiteConfig(latestDb.settings.seo);
      if (seoCfg.autoRemoveBrokenLinks24h === false && seoCfg.autoRepairBrokenLinks === false) {
        return;
      }
      const seoDirs = {
        dataDir: DATA_DIR,
        uploadsDir: UPLOADS_DIR,
        mediaVaultDir: MEDIA_VAULT_DIR,
        legacyUploadsDir: LEGACY_UPLOADS_DIR,
        assetsImagesDir: ASSETS_IMAGES_DIR,
      };
      const base = (latestDb.settings.siteUrl || getBaseAppUrl()).replace(/\/+$/, '');
      await scanBrokenLinks(latestDb, seoDirs, base);
      let mutated = false;
      if (seoCfg.autoRepairBrokenLinks !== false) {
        const rep = repairBrokenLinks(DATA_DIR, latestDb, seoDirs);
        if (rep.repairedCount > 0) mutated = true;
      }
      if (seoCfg.autoRemoveBrokenLinks24h !== false) {
        const rem = removeBrokenLinks(DATA_DIR, latestDb, undefined, true);
        if (rem.removedCount > 0) mutated = true;
      }
      if (mutated) {
        saveDatabase(latestDb);
      }
      writeSeoStaticFiles(DATA_DIR, latestDb, base);
    } catch (err) {
      console.warn('24h SEO cleanup notice:', err instanceof Error ? err.message : err);
    }
  };
  const seoAutoCleanTimer = setInterval(() => {
    void runScheduledSeoCleanup();
  }, 24 * 60 * 60 * 1000);
  seoAutoCleanTimer.unref?.();
  app.get(
    '/api/img',
    createImageOptimizerHandler({
      dataDir: DATA_DIR,
      uploadsDir: UPLOADS_DIR,
      mediaVaultDir: MEDIA_VAULT_DIR,
      legacyUploadsDir: LEGACY_UPLOADS_DIR,
      assetsImagesDir: ASSETS_IMAGES_DIR,
    }),
  );
  const setSmartUploadHeaders = (res: Response) => {
    const req = res.req;
    const hasVersion = Boolean(req?.query?.v || req?.query?.t);
    res.setHeader(
      'Cache-Control',
      hasVersion
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=3600, must-revalidate',
    );
  };
  app.use(
    '/src/assets/images',
    express.static(ASSETS_IMAGES_DIR, {etag: true, setHeaders: setSmartUploadHeaders}),
  );
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {etag: true, setHeaders: setSmartUploadHeaders}),
  );
  if (MEDIA_VAULT_DIR !== UPLOADS_DIR) {
    app.use(
      '/uploads',
      express.static(MEDIA_VAULT_DIR, {etag: true, setHeaders: setSmartUploadHeaders}),
    );
  }
  if (LEGACY_UPLOADS_DIR !== UPLOADS_DIR) {
    app.use(
      '/uploads',
      express.static(LEGACY_UPLOADS_DIR, {etag: true, setHeaders: setSmartUploadHeaders}),
    );
  }
  app.get('/uploads/:filename', async (req, res, next) => {
    const rawName = String(req.params.filename || '').trim();
    if (!isSafeStoredFilename(rawName)) {
      next();
      return;
    }
    let rec = getUploadedFileFromSqlite(DATA_DIR, rawName);
    if (!rec) {
      const extRec = await fetchSingleUploadedFileFromExternalDb(DATA_DIR, rawName).catch(
        () => null,
      );
      if (extRec) {
        rec = {
          ...extRec,
          sizeBytes: extRec.buffer.length,
          sha256: '',
          createdAt: new Date().toISOString(),
        };
      }
    }
    if (!rec || !rec.buffer.length) {
      next();
      return;
    }
    try {
      writeBufferToAllUploadDirs(rec.filename, rec.buffer);
    } catch {
      // still serve binary from DB even if directory is read-only
    }
    const hasVersion = Boolean(req.query.v || req.query.t);
    res.setHeader('Content-Type', rec.mimeType || 'application/octet-stream');
    res.setHeader(
      'Cache-Control',
      hasVersion
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=3600, must-revalidate',
    );
    res.send(rec.buffer);
  });

  // Dynamic XML Sitemap for Google, Bing, Yahoo & Yandex Search (includes images, hreflang, custom permalinks)
  app.get('/sitemap.xml', (_req, res) => {
    const db = loadDatabase();
    const baseUrl = (db.settings.siteUrl || getBaseAppUrl()).replace(/\/+$/, '');
    const {xml} = generateSitemapXml(db, baseUrl);
    try {
      writeSeoStaticFiles(DATA_DIR, db, baseUrl);
    } catch {
      // still serve generated XML dynamically
    }
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  });

  // Dynamic robots.txt tailored for Googlebot, Bingbot, Yahoo Slurp & Yandex
  app.get('/robots.txt', (_req, res) => {
    const db = loadDatabase();
    const baseUrl = (db.settings.siteUrl || getBaseAppUrl()).replace(/\/+$/, '');
    const robots = generateRobotsTxt(db, baseUrl);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(robots);
  });

  // IndexNow key verification endpoint (/:key.txt) for Bing, Yahoo & Yandex instant indexing
  app.get(/^\/([a-f0-9]{16,64})\.txt$/i, (req, res, next) => {
    const requestedKey = String(req.params[0] || '').toLowerCase();
    const db = loadDatabase();
    const activeKey = sanitizeSeoSuiteConfig(db.settings.seo).indexNowKey || '';
    if (activeKey && requestedKey === activeKey.toLowerCase()) {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.send(activeKey);
      return;
    }
    next();
  });

  // Public Storefront Config (Website Name, Currency, Gateways, Homepage CMS, Categories, Menu, Tax/Shipping/Reviews)
  app.get('/api/storefront/config', (_req, res) => {
    const db = loadDatabase();
    const festival = resolveServerFestivalTheme(
      db.settings.homepage.festivalBackdrop?.mode,
      db.settings.homepage.festivalBackdrop?.customMessage,
    );
    res.json({
      siteUrl: db.settings.siteUrl || '',
      seo: sanitizeSeoSuiteConfig(db.settings.seo),
      loginPanels: sanitizeLoginPanelsConfig(db.settings.loginPanels),
      cartPageConfig: sanitizeCartPageConfig(db.settings.cartPageConfig),
      checkoutPageConfig: sanitizeCheckoutPageConfig(db.settings.checkoutPageConfig),
      websiteName: db.settings.websiteName,
      websiteTagline: db.settings.websiteTagline,
      headerPreset: db.settings.headerPreset || 'sanctum_classic',
      menuStyleId: db.settings.menuStyleId || 1,
      sideMenuStyleId: db.settings.sideMenuStyleId || 1,
      desktopSideMenuEnabled: Boolean(db.settings.desktopSideMenuEnabled),
      desktopSideMenuPosition: db.settings.desktopSideMenuPosition || 'left',
      storeThemePresetId: db.settings.storeThemePresetId || 191,
      frontPageDesign: db.settings.frontPageDesign || DEFAULT_FRONT_PAGE_DESIGN,
      categoryPageStyleId: db.settings.categoryPageStyleId || 71,
      categoryPageConfig: db.settings.categoryPageConfig || DEFAULT_CATEGORY_PAGE_CONFIG,
      contactPageStyleId: db.settings.contactPageStyleId || 1,
      contactPageConfig: db.settings.contactPageConfig || DEFAULT_CONTACT_PAGE_CONFIG,
      defaultPageStyleId: db.settings.defaultPageStyleId || 1,
      defaultPostStyleId: db.settings.defaultPostStyleId || 2,
      storefrontShipping: db.settings.storefrontShipping || DEFAULT_STOREFRONT_SHIPPING_DISPLAY,
      ajaxSearchStyleId: db.settings.ajaxSearchStyleId || 1,
      ajaxSearchDesktopPlacement: db.settings.ajaxSearchDesktopPlacement || 'header_inline',
      ajaxSearchMobilePlacement: db.settings.ajaxSearchMobilePlacement || 'below_header',
      cartWidgetStyleId: db.settings.cartWidgetStyleId || 1,
      cartDesktopPlacement: db.settings.cartDesktopPlacement || 'header_right',
      cartMobilePlacement: db.settings.cartMobilePlacement || 'header_right',
      buttonStyleId: db.settings.buttonStyleId || 1,
      buttonColors: db.settings.buttonColors || DEFAULT_BUTTON_COLORS_CONFIG,
      productPageStyleId: db.settings.productPageStyleId || 1,
      productReviewStyleId: db.settings.productReviewStyleId || 1,
      productDescriptionStyleId: db.settings.productDescriptionStyleId || 1,
      productPageColors: db.settings.productPageColors || DEFAULT_PRODUCT_PAGE_COLORS_CONFIG,
      productDescriptionColors: db.settings.productDescriptionColors || DEFAULT_PRODUCT_DESC_COLORS_CONFIG,
      cartColors: db.settings.cartColors || DEFAULT_CART_COLORS_CONFIG,
      logoColors: db.settings.logoColors || DEFAULT_LOGO_COLORS_CONFIG,
      typographySizes: db.settings.typographySizes || DEFAULT_TYPOGRAPHY_SIZES_CONFIG,
      upiDirectConfig: db.settings.upiDirectConfig || DEFAULT_UPI_DIRECT_CONFIG,
      savedSizeCharts: db.settings.savedSizeCharts || [],
      savedProductSpecTemplates: db.settings.savedProductSpecTemplates || [],
      customShortcodes: sanitizeCustomShortcodes(db.settings.customShortcodes).filter(
        (c) => c.enabled !== false,
      ),
      globalShowAddToCart: db.settings.globalShowAddToCart !== false,
      globalShowBuyNow: db.settings.globalShowBuyNow !== false,
      storefrontFeatures: sanitizeStorefrontFeatures(db.settings.storefrontFeatures),
      theme: db.settings.theme || DEFAULT_THEME_CONFIG,
      geolocationEnabled: db.settings.geolocationEnabled,
      hideOutOfStock: db.settings.hideOutOfStock,
      currency: db.settings.currency,
      gateways: db.settings.gateways
        .filter((g) => g.enabled)
        .map((g) => ({
          id: g.id,
          name: g.name,
          subtitle: g.subtitle,
          isCod: Boolean(g.isCod),
          mode: g.mode,
          configured: Boolean(g.publicKeyOrMerchantId) || g.id === 'upi_direct' || Boolean(g.isCod),
        })),
      shiprocketOriginPin: db.settings.shiprocket.originPinCode,
      shiprocket: db.settings.shiprocket,
      shippingMethods: (db.settings.shippingMethods || DEFAULT_SHIPPING_METHODS).filter(
        (m) => m.enabled,
      ),
      courierPartners: (db.settings.courierPartners || DEFAULT_COURIER_PARTNERS)
        .filter((c) => c.enabled)
        .map((c) => ({
          id: c.id,
          name: c.name,
          region: c.region,
          trackingUrlTemplate: c.trackingUrlTemplate,
        })),
      homepage: db.settings.homepage,
      categories: db.settings.homepage.categories,
      menu: db.settings.menu,
      reviews: db.settings.reviews,
      shippingZones: db.settings.shippingZones.filter((z) => z.enabled),
      shippingClasses: db.settings.shippingClasses,
      tax: db.settings.tax,
      invoice: db.settings.invoice,
      marketing: db.settings.marketing,
      multiSeller: db.settings.multiSeller || DEFAULT_MULTI_SELLER_CONFIG,
      portalPaths: resolvePortalPaths(db.settings.auth),
      pages: db.pages
        .filter((p) => p.status === 'published')
        .map((p) => ({
          id: p.id,
          title: p.title,
          slug: p.slug,
          customPermalink: p.customPermalink,
          type: p.type,
          excerpt: p.excerpt,
          featuredImageUrl: p.featuredImageUrl,
          stylePresetId: p.stylePresetId,
        })),
      supportEmail: db.settings.invoice.supportEmail || db.settings.email.fromEmail,
      supportPhone: db.settings.invoice.supportPhone || '',
      festival,
      cacheVersion: getStoreCacheVersion(),
    });
  });

  // Public Categories List
  app.get('/api/categories', (_req, res) => {
    const db = loadDatabase();
    res.json({categories: db.settings.homepage.categories});
  });

  // Public Products with Category + Sort (respects hideOutOfStock setting)
  app.get('/api/products', (req, res) => {
    const db = loadDatabase();
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'newest';

    let items = db.products.filter(
      (p) =>
        p.status === 'published' &&
        p.vendorApprovalStatus !== 'pending' &&
        p.vendorApprovalStatus !== 'rejected',
    );
    if (db.settings.hideOutOfStock) {
      items = items.filter((p) => {
        const threshold = p.outOfStockThreshold ?? 0;
        return p.stock > threshold || p.backorderMode === 'allow';
      });
    }
    if (category && category.toLowerCase() !== 'all') {
      const catMatch = db.settings.homepage.categories.find(
        (c) =>
          c.name.toLowerCase() === category.toLowerCase() ||
          c.slug.toLowerCase() === category.toLowerCase(),
      );
      const targetName = (catMatch ? catMatch.name : category).toLowerCase();
      items = items.filter(
        (p) => p.category.toLowerCase() === targetName || sanitizeSlug(p.category) === category.toLowerCase(),
      );
    }
    if (search) {
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.category.toLowerCase().includes(search) ||
          p.sku.toLowerCase().includes(search) ||
          p.shortDescription.toLowerCase().includes(search) ||
          (p.tags || []).some((t) => t.toLowerCase().includes(search)),
      );
    }
    if (sort === 'price_asc') {
      items = [...items].sort((a, b) => a.salePrice - b.salePrice);
    } else if (sort === 'price_desc') {
      items = [...items].sort((a, b) => b.salePrice - a.salePrice);
    } else if (sort === 'featured') {
      items = [...items].sort((a, b) => Number(b.featured) - Number(a.featured));
    } else {
      items = [...items].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    }
    res.json({products: items});
  });

  app.get('/api/products/:slugOrId', (req, res) => {
    const db = loadDatabase();
    const key = decodeURIComponent(req.params.slugOrId).replace(/^\/+|\/+$/g, '');
    const product = db.products.find(
      (p) =>
        p.status === 'published' &&
        p.vendorApprovalStatus !== 'pending' &&
        p.vendorApprovalStatus !== 'rejected' &&
        (p.slug === key || p.id === key || p.customPermalink === key),
    );
    if (!product) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }
    const publishedReviews = db.settings.reviews.enabled
      ? db.reviews.filter((r) => r.productId === product.id && r.status === 'published')
      : [];
    const questionsEnabled = db.settings.reviews.questionsEnabled !== false;
    const publishedQuestions: ProductQuestion[] = questionsEnabled
      ? (db.questions || [])
          .filter((q) => q.productId === product.id && q.status === 'published')
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      : [];

    const vendors = db.vendors || [];
    const serializePublicVendor = (v?: typeof vendors[number]): Partial<VendorProfile> | null => {
      if (!v) return null;
      return {
        id: v.id,
        storeName: v.storeName,
        slug: v.slug,
        description: v.description,
        returnPolicy: v.returnPolicy,
        responseTimeLabel: v.responseTimeLabel || 'Replies within 2–4 hrs',
        logoUrl: v.logoUrl,
        bannerUrl: v.bannerUrl,
        status: v.status,
        vacationMode: v.vacationMode,
        vacationMessage: v.vacationMessage,
        kycStatus: v.kycStatus,
        avgServiceRating: v.avgServiceRating ?? 4.8,
        avgShippingRating: v.avgShippingRating ?? 4.9,
        sellerReviewCount: v.sellerReviewCount ?? 0,
        socialLinks: v.socialLinks,
        shippingSettings: v.shippingSettings,
      };
    };

    const vendor = product.vendorId
      ? serializePublicVendor(vendors.find((v) => v.id === product.vendorId))
      : null;

    const sellerReviews: SellerReview[] = product.vendorId
      ? (db.sellerReviews || [])
          .filter((r) => r.vendorId === product.vendorId && r.status === 'published')
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      : [];

    const sharedMasterKey = product.sharedMasterProductId || product.id;
    const sellerOffers =
      db.settings.multiSeller?.enabled && db.settings.multiSeller?.sharedCatalogEnabled !== false
        ? db.products
            .filter(
              (p) =>
                p.id !== product.id &&
                p.status === 'published' &&
                p.vendorApprovalStatus !== 'pending' &&
                p.vendorApprovalStatus !== 'rejected' &&
                (p.sharedMasterProductId === sharedMasterKey || p.id === sharedMasterKey),
            )
            .map((offerProd) => {
              const offerVendor = offerProd.vendorId
                ? vendors.find((v) => v.id === offerProd.vendorId)
                : undefined;
              if (offerVendor && offerVendor.status !== 'active') return null;
              return {
                product: offerProd,
                vendor: serializePublicVendor(offerVendor),
              };
            })
            .filter(Boolean)
        : [];

    res.json({
      product,
      reviews: publishedReviews,
      questions: publishedQuestions,
      vendor,
      sellerOffers,
      sellerReviews,
    });
  });

  // Customer / Vendor / Admin SSO Auth (Google, Microsoft, Facebook, WordPress, GitHub, Discord, LinkedIn, X)
  app.get('/api/auth/oauth/providers', (_req, res) => {
    const db = loadDatabase();
    const baseUrl = getBaseAppUrl();
    const flags = getAllProviderFlags(db.settings.auth, baseUrl);
    res.json({
      googleEnabled: flags.enabled.google,
      googleConfigured: flags.configured.google,
      microsoftEnabled: flags.enabled.microsoft,
      microsoftConfigured: flags.configured.microsoft,
      enabled: flags.enabled,
      configured: flags.configured,
      allowAdminSso: db.settings.auth.allowAdminSso,
      authenticatorEnabled: db.settings.auth.authenticatorAppEnabled,
      callbacks: flags.callbacks,
    });
  });

  app.get('/api/auth/oauth/url', (req, res) => {
    const rawProvider = String(req.query.provider || 'google').trim().toLowerCase();
    if (!isValidOAuthProvider(rawProvider)) {
      res.status(400).json({error: 'Unsupported SSO provider.'});
      return;
    }
    const role =
      req.query.role === 'admin' ? 'admin' : req.query.role === 'vendor' ? 'vendor' : 'customer';
    const db = loadDatabase();
    const authCfg = db.settings.auth;

    if (!isProviderEnabled(authCfg, rawProvider)) {
      const meta = OAUTH_PROVIDER_META.find((m) => m.id === rawProvider);
      res.status(403).json({
        error: `${meta?.label || rawProvider} login has been disabled in the store backend.`,
      });
      return;
    }
    if (role === 'admin' && !authCfg.allowAdminSso) {
      res.status(403).json({error: 'SSO sign-in for Admin is disabled in backend settings.'});
      return;
    }
    if (role === 'vendor' && !db.settings.multiSeller?.enabled) {
      res.status(403).json({error: 'Multi-seller portal is currently switched off.'});
      return;
    }

    const baseUrl = getBaseAppUrl();
    let codeChallenge = '';
    let codeVerifier = '';
    if (rawProvider === 'twitter') {
      const pair = createPkcePair();
      codeVerifier = pair.codeVerifier;
      codeChallenge = pair.codeChallenge;
    }

    const state = signActionToken('oauth_state', {
      provider: rawProvider,
      role,
      ...(codeVerifier ? {codeVerifier} : {}),
    });

    const built = buildProviderAuthorizeUrl({
      provider: rawProvider,
      baseUrl,
      state,
      codeChallenge,
    });
    if (built.error || !built.url) {
      res.status(400).json({error: built.error || 'Could not build OAuth URL.'});
      return;
    }
    res.json({url: built.url});
  });

  // Hydrate persistent 1-week HttpOnly browser cookie inside the parent origin after popup OAuth succeeds
  app.post('/api/auth/oauth/sync-cookie', (req, res) => {
    const body = req.body as {role?: unknown; token?: unknown; rememberMe?: unknown};
    const role = body.role === 'admin' ? 'admin' : body.role === 'vendor' ? 'vendor' : 'customer';
    const token = String(body.token || '').trim();
    if (!token) {
      res.status(400).json({error: 'Token required.'});
      return;
    }
    const verified = verifyTokenPayload(token, role);
    if (!verified) {
      res.status(401).json({error: 'Invalid or expired token.'});
      return;
    }
    const cookieName =
      role === 'admin'
        ? ADMIN_COOKIE_NAME
        : role === 'vendor'
          ? VENDOR_COOKIE_NAME
          : CUSTOMER_COOKIE_NAME;
    setAuthSessionCookie(res, req, cookieName, token, Boolean(body.rememberMe));
    res.json({ok: true});
  });

  const handleOAuthCallback = async (
    req: Request,
    res: Response,
    provider: string,
  ) => {
    const renderPopupReply = (payload: Record<string, unknown>) => {
      const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
      res.type('html').send(`<!doctype html>
<html>
  <body style="font-family:sans-serif;background:#FAF7F2;color:#1F1A16;padding:24px;text-align:center;">
    <script>
      (function() {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, '*');
          window.close();
        } else {
          window.location.href = '/';
        }
      })();
    </script>
    <p>Completing secure sign-in... You may close this window.</p>
  </body>
</html>`);
    };

    if (!isValidOAuthProvider(provider)) {
      renderPopupReply({
        type: 'OAUTH_AUTH_ERROR',
        provider,
        error: 'Unsupported SSO provider.',
      });
      return;
    }

    const errParam = typeof req.query.error === 'string' ? req.query.error : '';
    if (errParam) {
      renderPopupReply({
        type: 'OAUTH_AUTH_ERROR',
        provider,
        error: String(req.query.error_description || errParam),
      });
      return;
    }

    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const stateStr = typeof req.query.state === 'string' ? req.query.state : '';
    const stateData = verifyActionToken(stateStr, 'oauth_state');
    if (!code || !stateData || stateData.provider !== provider) {
      renderPopupReply({
        type: 'OAUTH_AUTH_ERROR',
        provider,
        error: 'OAuth verification state invalid or expired. Please try again.',
      });
      return;
    }

    const role =
      stateData.role === 'admin'
        ? 'admin'
        : stateData.role === 'vendor'
          ? 'vendor'
          : 'customer';
    const db = loadDatabase();
    const baseUrl = getBaseAppUrl();

    if (!isProviderEnabled(db.settings.auth, provider)) {
      renderPopupReply({
        type: 'OAUTH_AUTH_ERROR',
        provider,
        role,
        error: `${provider} login is currently disabled.`,
      });
      return;
    }

    try {
      const profile = await exchangeOAuthCodeForProfile({
        provider,
        code,
        baseUrl,
        codeVerifier: stateData.codeVerifier,
        isValidEmail,
      });
      const verifiedEmail = profile.email;
      const verifiedName = profile.name;

      if (role === 'admin') {
        if (db.adminCredential?.isDemo && !(process.env.ADMIN_PASSCODE || '').trim()) {
          renderPopupReply({
            type: 'OAUTH_AUTH_ERROR',
            provider,
            role: 'admin',
            error: 'Complete first-time admin setup using demo@demo.com before using Admin SSO.',
          });
          return;
        }
        const primaryAdminEmail = (db.adminCredential?.email || '').trim().toLowerCase();
        const allowedList = db.settings.auth.allowedAdminEmails.map((e) => e.toLowerCase());
        const matchedSubAdmin = (db.adminUsers || []).find(
          (u) => u.active && u.email.toLowerCase() === verifiedEmail,
        );
        const isAuthorizedAdmin =
          db.settings.auth.allowAdminSso &&
          (Boolean(matchedSubAdmin) ||
            (primaryAdminEmail && primaryAdminEmail === verifiedEmail) ||
            allowedList.includes(verifiedEmail));

        if (!isAuthorizedAdmin) {
          renderPopupReply({
            type: 'OAUTH_AUTH_ERROR',
            provider,
            role: 'admin',
            error: `${verifiedEmail} is not in the authorized Admin SSO email list.`,
          });
          return;
        }

        if (db.settings.auth.authenticatorAppEnabled && db.adminCredential?.totpEnabled && !matchedSubAdmin) {
          const challengeToken = signActionToken('totp_challenge', {
            role: 'admin',
            sub: 'admin',
            email: verifiedEmail,
          });
          renderPopupReply({
            type: 'OAUTH_AUTH_SUCCESS',
            provider,
            role: 'admin',
            requiresTotp: true,
            challengeToken,
            email: verifiedEmail,
          });
          return;
        }

        const adminSubject = matchedSubAdmin ? matchedSubAdmin.id : 'admin';
        const adminRole = matchedSubAdmin ? matchedSubAdmin.role : 'super_admin';
        const token = signToken('admin', adminSubject, verifiedEmail, adminRole);
        setAuthSessionCookie(res, req, ADMIN_COOKIE_NAME, token, false);
        renderPopupReply({
          type: 'OAUTH_AUTH_SUCCESS',
          provider,
          role: 'admin',
          adminRole,
          token,
          email: verifiedEmail,
        });
        return;
      }

      if (role === 'vendor') {
        const multiCfg = db.settings.multiSeller || DEFAULT_MULTI_SELLER_CONFIG;
        if (!multiCfg.enabled) {
          renderPopupReply({
            type: 'OAUTH_AUTH_ERROR',
            provider,
            role: 'vendor',
            error: 'Multi-seller marketplace is currently switched off.',
          });
          return;
        }
        db.vendors = db.vendors || [];
        let vendor = db.vendors.find((v) => v.email.toLowerCase() === verifiedEmail);
        if (vendor?.status === 'suspended') {
          renderPopupReply({
            type: 'OAUTH_AUTH_ERROR',
            provider,
            role: 'vendor',
            error: 'Your seller account has been suspended by administrator.',
          });
          return;
        }
        if (!vendor) {
          if (!multiCfg.allowVendorRegistration) {
            renderPopupReply({
              type: 'OAUTH_AUTH_ERROR',
              provider,
              role: 'vendor',
              error: 'New seller registration is currently disabled by store admin.',
            });
            return;
          }
          const randomPlaceholder = crypto.randomBytes(32).toString('hex');
          const {salt, hash} = hashPassword(randomPlaceholder);
          const now = new Date().toISOString();
          vendor = {
            id: `vnd-${crypto.randomUUID().slice(0, 8)}`,
            storeName: `${verifiedName} Studio`,
            slug: sanitizeSlug(verifiedName) || `seller-${Date.now().toString(36)}`,
            ownerName: verifiedName,
            email: verifiedEmail,
            phone: '',
            description: `Marketplace seller signed in via ${provider}`,
            status: multiCfg.autoApproveSellers ? 'active' : 'pending',
            totalSales: 0,
            totalCommissionEarned: 0,
            totalPaidOut: 0,
            lastLoginAt: now,
            createdAt: now,
            salt,
            hash,
          };
          db.vendors.unshift(vendor);
        } else {
          vendor.lastLoginAt = new Date().toISOString();
        }
        saveDatabase(db);
        const token = signToken('vendor', vendor.id, vendor.email, 'super_admin');
        setAuthSessionCookie(res, req, VENDOR_COOKIE_NAME, token, false);
        const {salt: _vs, hash: _vh, ...publicVendor} = vendor;
        renderPopupReply({
          type: 'OAUTH_AUTH_SUCCESS',
          provider,
          role: 'vendor',
          token,
          vendor: publicVendor,
        });
        return;
      }

      let customer = db.customers.find((c) => c.email === verifiedEmail);
      if (customer?.disabled) {
        renderPopupReply({
          type: 'OAUTH_AUTH_ERROR',
          provider,
          role: 'customer',
          error: 'This account has been disabled by the store administrator.',
        });
        return;
      }

      if (!customer) {
        const randomPlaceholder = crypto.randomBytes(32).toString('hex');
        const {salt, hash} = hashPassword(randomPlaceholder);
        customer = {
          id: `cust-${crypto.randomUUID().slice(0, 8)}`,
          name: verifiedName,
          email: verifiedEmail,
          phone: '',
          authProvider: provider,
          totpEnabled: false,
          disabled: false,
          lastLoginAt: new Date().toISOString(),
          salt,
          hash,
          createdAt: new Date().toISOString(),
        };
        db.customers.unshift(customer);
      } else {
        customer.lastLoginAt = new Date().toISOString();
        if (!customer.authProvider) customer.authProvider = provider;
      }
      saveDatabase(db);

      if (db.settings.auth.authenticatorAppEnabled && customer.totpEnabled) {
        const challengeToken = signActionToken('totp_challenge', {
          role: 'customer',
          sub: customer.id,
          email: customer.email,
        });
        renderPopupReply({
          type: 'OAUTH_AUTH_SUCCESS',
          provider,
          role: 'customer',
          requiresTotp: true,
          challengeToken,
          email: customer.email,
        });
        return;
      }

      const token = signToken('customer', customer.id, customer.email);
      setAuthSessionCookie(res, req, CUSTOMER_COOKIE_NAME, token, false);
      renderPopupReply({
        type: 'OAUTH_AUTH_SUCCESS',
        provider,
        role: 'customer',
        token,
        user: {
          id: customer.id,
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          authProvider: customer.authProvider,
          totpEnabled: Boolean(customer.totpEnabled),
          disabled: Boolean(customer.disabled),
          createdAt: customer.createdAt,
        },
      });
    } catch (err) {
      renderPopupReply({
        type: 'OAUTH_AUTH_ERROR',
        provider,
        role,
        error: err instanceof Error ? err.message : 'OAuth sign-in failed.',
      });
    }
  };

  app.get(['/auth/:provider/callback', '/auth/:provider/callback/'], (req, res) => {
    const provider = String(req.params.provider || '').trim().toLowerCase();
    void handleOAuthCallback(req, res, provider);
  });

  app.post('/api/auth/register', (req, res) => {
    const body = req.body as {
      name?: unknown;
      email?: unknown;
      password?: unknown;
      phone?: unknown;
      rememberMe?: unknown;
    };
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const phone = String(body.phone || '').trim();

    if (!name || !isValidEmail(email) || password.length < 6) {
      res.status(400).json({
        error: 'Provide your name, a valid email address, and a password of at least 6 characters.',
      });
      return;
    }

    const db = loadDatabase();
    const existing = db.customers.find((c) => c.email === email);
    if (existing && existing.authProvider !== 'guest_auto') {
      res.status(409).json({error: 'An account with this email already exists. Please sign in.'});
      return;
    }

    const {salt, hash} = hashPassword(password);
    const now = new Date().toISOString();
    let customer: CustomerRecord;
    if (existing && existing.authProvider === 'guest_auto') {
      existing.name = name || existing.name;
      existing.phone = phone || existing.phone;
      existing.authProvider = 'email';
      existing.salt = salt;
      existing.hash = hash;
      existing.lastLoginAt = now;
      customer = existing;
    } else {
      customer = {
        id: `cust-${crypto.randomUUID().slice(0, 8)}`,
        name,
        email,
        phone,
        authProvider: 'email',
        totpEnabled: false,
        disabled: false,
        savedAddresses: [],
        lastLoginAt: now,
        salt,
        hash,
        createdAt: now,
      };
      db.customers.unshift(customer);
    }
    saveDatabase(db);

    const token = signToken('customer', customer.id, customer.email, 'super_admin', Boolean(body.rememberMe));
    setAuthSessionCookie(res, req, CUSTOMER_COOKIE_NAME, token, body.rememberMe);
    res.status(201).json({
      token,
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        authProvider: customer.authProvider,
        totpEnabled: Boolean(customer.totpEnabled),
        disabled: Boolean(customer.disabled),
        savedAddresses: customer.savedAddresses || [],
        createdAt: customer.createdAt,
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const body = req.body as {
      email?: unknown;
      password?: unknown;
      totpCode?: unknown;
      rememberMe?: unknown;
    };
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const totpCode = String(body.totpCode || '').trim();

    if (!isValidEmail(email) || !password) {
      res.status(400).json({error: 'Email ID and password are required.'});
      return;
    }

    const db = loadDatabase();
    const customer = db.customers.find((c) => c.email === email);
    if (!customer || !verifyPassword(password, customer)) {
      res.status(401).json({error: 'Invalid email ID or password.'});
      return;
    }
    if (customer.disabled) {
      res.status(403).json({error: 'This account has been disabled by the store administrator.'});
      return;
    }

    if (db.settings.auth.authenticatorAppEnabled && customer.totpEnabled && customer.totpSecret) {
      if (!totpCode) {
        const challengeToken = signActionToken('totp_challenge', {
          role: 'customer',
          sub: customer.id,
          email: customer.email,
        });
        res.json({
          requiresTotp: true,
          challengeToken,
          email: customer.email,
          message: 'Enter the 6-digit code from your Authenticator App.',
        });
        return;
      }
      if (!verifyTotpCode(customer.totpSecret, totpCode)) {
        res.status(401).json({error: 'Invalid 6-digit Authenticator App code.'});
        return;
      }
    }

    customer.lastLoginAt = new Date().toISOString();
    saveDatabase(db);

    const token = signToken('customer', customer.id, customer.email, 'super_admin', Boolean(body.rememberMe));
    setAuthSessionCookie(res, req, CUSTOMER_COOKIE_NAME, token, body.rememberMe);
    res.json({
      token,
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        authProvider: customer.authProvider || 'email',
        totpEnabled: Boolean(customer.totpEnabled),
        disabled: Boolean(customer.disabled),
        createdAt: customer.createdAt,
      },
    });
  });

  app.post('/api/auth/totp/verify-login', (req, res) => {
    const body = req.body as {challengeToken?: unknown; code?: unknown; rememberMe?: unknown};
    const verified = verifyActionToken(String(body.challengeToken || ''), 'totp_challenge');
    const code = String(body.code || '').trim();
    if (!verified || verified.role !== 'customer') {
      res.status(401).json({error: 'Verification challenge expired. Please sign in again.'});
      return;
    }

    const db = loadDatabase();
    const customer = db.customers.find((c) => c.id === verified.sub);
    if (!customer || customer.disabled) {
      res.status(403).json({error: 'Account unavailable or disabled.'});
      return;
    }
    if (!customer.totpSecret || !verifyTotpCode(customer.totpSecret, code)) {
      res.status(401).json({error: 'Incorrect 6-digit Authenticator App code.'});
      return;
    }

    customer.lastLoginAt = new Date().toISOString();
    saveDatabase(db);

    const token = signToken('customer', customer.id, customer.email, 'super_admin', Boolean(body.rememberMe));
    setAuthSessionCookie(res, req, CUSTOMER_COOKIE_NAME, token, body.rememberMe);
    res.json({
      token,
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        authProvider: customer.authProvider || 'email',
        totpEnabled: Boolean(customer.totpEnabled),
        disabled: Boolean(customer.disabled),
        createdAt: customer.createdAt,
      },
    });
  });

  app.get('/api/auth/session', (req, res) => {
    const {token} = extractBearerOrCookieToken(req, CUSTOMER_COOKIE_NAME);
    if (!token) {
      res.status(401).json({authenticated: false});
      return;
    }
    const payload = verifyTokenPayload(token, 'customer');
    if (!payload) {
      res.status(401).json({authenticated: false});
      return;
    }
    const db = loadDatabase();
    const customer = db.customers.find((c) => c.id === payload.sub);
    if (!customer || customer.disabled) {
      res.status(401).json({authenticated: false});
      return;
    }
    res.json({
      authenticated: true,
      token,
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        authProvider: customer.authProvider || 'email',
        totpEnabled: Boolean(customer.totpEnabled),
        disabled: Boolean(customer.disabled),
        savedAddresses: customer.savedAddresses || [],
        createdAt: customer.createdAt,
      },
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    clearAuthSessionCookie(res, req, CUSTOMER_COOKIE_NAME);
    res.json({ok: true});
  });

  app.get('/api/auth/me', (req, res) => {
    const {token} = extractBearerOrCookieToken(req, CUSTOMER_COOKIE_NAME);
    if (!token) {
      res.status(401).json({error: 'Sign in required.'});
      return;
    }
    const payload = verifyTokenPayload(token, 'customer');
    if (!payload) {
      res.status(401).json({error: 'Session expired.'});
      return;
    }
    const db = loadDatabase();
    const customer = db.customers.find((c) => c.id === payload.sub);
    if (!customer) {
      res.status(404).json({error: 'Account not found.'});
      return;
    }
    if (customer.disabled) {
      res.status(403).json({error: 'Account disabled by administrator.'});
      return;
    }
    const myOrders = db.orders.filter(
      (o) => o.email && o.email.toLowerCase() === customer.email.toLowerCase(),
    );
    const myReviews = db.reviews.filter(
      (r) => r.customerEmail && r.customerEmail.toLowerCase() === customer.email.toLowerCase(),
    );
    res.json({
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        authProvider: customer.authProvider || 'email',
        totpEnabled: Boolean(customer.totpEnabled),
        disabled: Boolean(customer.disabled),
        savedAddresses: customer.savedAddresses || [],
        createdAt: customer.createdAt,
      },
      orders: myOrders,
      reviews: myReviews,
    });
  });

  // 10-Day Post-Delivery Magic Review Auto-Login (valid 30 mins, max 3 opens, expires after 1st review)
  app.post('/api/auth/review-magic-login', (req, res) => {
    const tokenInput = String((req.body as {token?: unknown}).token || '').trim();
    if (!tokenInput) {
      res.status(400).json({error: 'Review verification token is required.'});
      return;
    }
    const db = loadDatabase();
    const order = db.orders.find((o) => o.reviewVerificationToken === tokenInput);
    if (!order) {
      res.status(404).json({error: 'Invalid or unrecognized review invitation link.'});
      return;
    }
    if (!order.email || !isValidEmail(order.email)) {
      res.status(400).json({error: 'No valid customer email is associated with this order.'});
      return;
    }

    const meta = order.reviewTokenMeta || {clickCount: 0, reviewSubmitted: false};
    if (meta.reviewSubmitted) {
      res.status(410).json({
        error: 'Your review is already submitted. This single-review auto-login link has expired.',
      });
      return;
    }
    if (meta.clickCount >= 3) {
      res.status(410).json({
        error: 'Maximum 3 auto-login visits used for this review link. Please sign in with your account password or OTP.',
      });
      return;
    }
    const nowMs = Date.now();
    const thirtyMinsMs = 30 * 60 * 1000;
    if (meta.firstClickedAt) {
      const firstMs = Date.parse(meta.firstClickedAt);
      if (!Number.isNaN(firstMs) && nowMs - firstMs > thirtyMinsMs) {
        res.status(410).json({
          error: 'This 30-minute auto-login review window has expired. Please sign in normally to continue.',
        });
        return;
      }
    }

    const nextMeta = {
      ...meta,
      firstClickedAt: meta.firstClickedAt || new Date(nowMs).toISOString(),
      lastClickedAt: new Date(nowMs).toISOString(),
      clickCount: (meta.clickCount || 0) + 1,
    };
    order.reviewTokenMeta = nextMeta;

    let customer = db.customers.find(
      (c) => c.email.toLowerCase() === order.email.toLowerCase(),
    );
    if (!customer) {
      const tempPass = crypto.randomBytes(16).toString('hex');
      const {salt, hash} = hashPassword(tempPass);
      customer = {
        id: `cust-${crypto.randomUUID().slice(0, 8)}`,
        name: order.customerName,
        email: order.email.toLowerCase(),
        phone: order.phone,
        authProvider: 'guest_auto',
        totpEnabled: false,
        disabled: false,
        savedAddresses: [],
        lastLoginAt: new Date(nowMs).toISOString(),
        salt,
        hash,
        createdAt: new Date(nowMs).toISOString(),
      };
      db.customers.unshift(customer);
    } else {
      if (customer.disabled) {
        res.status(403).json({error: 'Customer account has been disabled.'});
        return;
      }
      customer.lastLoginAt = new Date(nowMs).toISOString();
    }

    saveDatabase(db);

    const firstMs = Date.parse(nextMeta.firstClickedAt!);
    const remainingMs = Math.max(60_000, thirtyMinsMs - (nowMs - firstMs));
    const jwt = signToken('customer', customer.id, customer.email, 'super_admin', false, remainingMs);
    res.cookie(CUSTOMER_COOKIE_NAME, jwt, {
      httpOnly: true,
      sameSite: 'lax',
      secure: req.secure,
      path: '/',
      maxAge: remainingMs,
    });

    res.json({
      token: jwt,
      orderNumber: order.orderNumber,
      productIds: order.items.map((it) => it.productId),
      expiresAtIso: new Date(firstMs + thirtyMinsMs).toISOString(),
      remainingMinutes: Math.max(1, Math.ceil(remainingMs / 60_000)),
      remainingChances: Math.max(0, 3 - nextMeta.clickCount),
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        authProvider: customer.authProvider || 'email',
        totpEnabled: Boolean(customer.totpEnabled),
        disabled: Boolean(customer.disabled),
        savedAddresses: customer.savedAddresses || [],
        createdAt: customer.createdAt,
      },
    });
  });

  // Generate Dynamic BHIM UPI QR Code with Exact Payable Amount (or Custom Uploaded QR)
  app.post('/api/upi/generate-qr', async (req, res) => {
    const body = (req.body || {}) as {amountInr?: unknown; orderRef?: unknown; note?: unknown};
    const db = loadDatabase();
    const cfg = db.settings.upiDirectConfig || DEFAULT_UPI_DIRECT_CONFIG;
    const amountInr = Math.max(0, Number(body.amountInr || 0));
    const orderRef = String(body.orderRef || db.settings.websiteName || 'Order Payment')
      .trim()
      .slice(0, 60);
    const upiId = (cfg.upiId || '').trim();
    const payeeName = (cfg.payeeName || db.settings.websiteName || 'Store Merchant').trim();

    if (cfg.mode === 'custom_qr' && cfg.customQrImageUrl) {
      res.json({
        mode: 'custom_qr',
        upiId,
        payeeName,
        amountInr,
        customQrImageUrl: cfg.customQrImageUrl,
        qrDataUrl: cfg.customQrImageUrl,
        upiUri: upiId
          ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}${amountInr > 0 ? `&am=${amountInr.toFixed(2)}` : ''}&cu=INR&tn=${encodeURIComponent(orderRef)}`
          : '',
        instructions: cfg.instructions || DEFAULT_UPI_DIRECT_CONFIG.instructions,
      });
      return;
    }

    if (!upiId) {
      if (cfg.customQrImageUrl) {
        res.json({
          mode: 'custom_qr',
          upiId: '',
          payeeName,
          amountInr,
          customQrImageUrl: cfg.customQrImageUrl,
          qrDataUrl: cfg.customQrImageUrl,
          upiUri: '',
          instructions: cfg.instructions || DEFAULT_UPI_DIRECT_CONFIG.instructions,
        });
        return;
      }
      res.status(400).json({error: 'Merchant UPI ID or Custom QR code has not been configured in Admin Payments yet.'});
      return;
    }

    const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}${amountInr > 0 ? `&am=${amountInr.toFixed(2)}` : ''}&cu=INR&tn=${encodeURIComponent(orderRef)}`;
    const qrDataUrl = await QRCode.toDataURL(upiUri, {width: 320, margin: 2});
    res.json({
      mode: 'auto_qr',
      upiId,
      payeeName,
      amountInr,
      customQrImageUrl: cfg.customQrImageUrl || '',
      qrDataUrl,
      upiUri,
      instructions: cfg.instructions || DEFAULT_UPI_DIRECT_CONFIG.instructions,
    });
  });

  // Customer Authenticator App Setup / Confirm / Disable
  app.post('/api/auth/totp/setup', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const payload = authHeader.startsWith('Bearer ')
      ? verifyTokenPayload(authHeader.slice(7).trim(), 'customer')
      : null;
    if (!payload) {
      res.status(401).json({error: 'Sign in required.'});
      return;
    }
    const db = loadDatabase();
    const customer = db.customers.find((c) => c.id === payload.sub);
    if (!customer || customer.disabled) {
      res.status(403).json({error: 'Account unavailable.'});
      return;
    }
    if (!db.settings.auth.authenticatorAppEnabled) {
      res.status(403).json({error: 'Authenticator App 2FA is disabled in backend settings.'});
      return;
    }
    const secret = generateBase32Secret();
    customer.pendingTotpSecret = secret;
    saveDatabase(db);
    const setup = await buildTotpSetupPayload(customer.email, secret);
    res.json(setup);
  });

  app.post('/api/auth/totp/confirm', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const payload = authHeader.startsWith('Bearer ')
      ? verifyTokenPayload(authHeader.slice(7).trim(), 'customer')
      : null;
    if (!payload) {
      res.status(401).json({error: 'Sign in required.'});
      return;
    }
    const code = String((req.body as {code?: unknown}).code || '').trim();
    const db = loadDatabase();
    const customer = db.customers.find((c) => c.id === payload.sub);
    if (!customer || !customer.pendingTotpSecret) {
      res.status(400).json({error: 'Start Authenticator App setup first.'});
      return;
    }
    if (!verifyTotpCode(customer.pendingTotpSecret, code)) {
      res.status(400).json({error: 'Code did not match. Check time sync on your Authenticator app.'});
      return;
    }
    customer.totpSecret = customer.pendingTotpSecret;
    customer.pendingTotpSecret = undefined;
    customer.totpEnabled = true;
    saveDatabase(db);
    res.json({totpEnabled: true});
  });

  app.post('/api/auth/totp/disable', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const payload = authHeader.startsWith('Bearer ')
      ? verifyTokenPayload(authHeader.slice(7).trim(), 'customer')
      : null;
    if (!payload) {
      res.status(401).json({error: 'Sign in required.'});
      return;
    }
    const db = loadDatabase();
    const customer = db.customers.find((c) => c.id === payload.sub);
    if (!customer) {
      res.status(404).json({error: 'Account not found.'});
      return;
    }
    customer.totpEnabled = false;
    customer.totpSecret = undefined;
    customer.pendingTotpSecret = undefined;
    saveDatabase(db);
    res.json({totpEnabled: false});
  });

  // Lost Mobile / Authenticator App Unavailable -> Online Email OTP Recovery -> Register New Authenticator
  app.post('/api/auth/totp/recovery/send-otp', async (req, res) => {
    const body = req.body as {email?: unknown; role?: unknown};
    const email = String(body.email || '').trim().toLowerCase();
    const role = body.role === 'admin' ? 'admin' : 'customer';

    if (!isValidEmail(email)) {
      res.status(400).json({error: 'Please enter a valid Email ID.'});
      return;
    }

    const db = loadDatabase();
    const expiryMinutes = Math.max(
      3,
      Math.min(30, Number(db.settings.auth.otpTemplate.expiryMinutes || 10)),
    );

    let recipientName = '';
    if (role === 'admin') {
      const primaryAdminEmail = (db.adminCredential?.email || '').trim().toLowerCase();
      const allowedList = db.settings.auth.allowedAdminEmails.map((e) => e.toLowerCase());
      if (primaryAdminEmail === email || allowedList.includes(email)) {
        recipientName = 'Store Administrator';
      }
    } else {
      const cust = db.customers.find((c) => c.email === email && !c.disabled);
      if (cust) recipientName = cust.name;
    }

    if (recipientName) {
      const otp = String(crypto.randomInt(100000, 999999));
      db.resetCodes = db.resetCodes.filter(
        (r) =>
          !(r.email === email && r.role === role && r.purpose === 'totp_recovery') &&
          r.expiresAt > Date.now(),
      );
      db.resetCodes.push({
        email,
        role,
        purpose: 'totp_recovery',
        otpHash: hashOtp(otp),
        attempts: 0,
        expiresAt: Date.now() + expiryMinutes * 60 * 1000,
      });

      const rendered = renderOtpEmail(db.settings.auth.otpTemplate, {
        name: recipientName,
        otp,
        purpose: 'Authenticator App Recovery (Mobile Lost / Device Replacement)',
        storeName: db.settings.websiteName || db.settings.email.fromName || 'Advitya Sanatani Store',
      });

      await dispatchEmail(db, {
        to: email,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
        type: 'password_reset',
      });
      saveDatabase(db);
    }

    res.json({
      sent: true,
      message: `If an active account exists for ${email}, a 6-digit recovery OTP has been sent using your OTP email template.`,
    });
  });

  app.post('/api/auth/totp/recovery/verify-otp', async (req, res) => {
    const body = req.body as {email?: unknown; role?: unknown; otp?: unknown};
    const email = String(body.email || '').trim().toLowerCase();
    const role = body.role === 'admin' ? 'admin' : 'customer';
    const otp = String(body.otp || '').trim();

    if (!isValidEmail(email) || !/^\d{6}$/.test(otp)) {
      res.status(400).json({error: 'Enter your Email ID and 6-digit OTP.'});
      return;
    }

    const db = loadDatabase();
    const record = db.resetCodes.find(
      (r) =>
        r.email === email &&
        r.role === role &&
        r.purpose === 'totp_recovery' &&
        r.expiresAt > Date.now(),
    );
    if (!record) {
      res.status(400).json({error: 'Email OTP is invalid or expired. Please request a new OTP.'});
      return;
    }
    if ((record.attempts || 0) >= 5) {
      res.status(429).json({error: 'Too many OTP attempts. Request a fresh OTP.'});
      return;
    }

    const candidateHash = Buffer.from(hashOtp(otp), 'hex');
    const storedHash = Buffer.from(record.otpHash, 'hex');
    if (
      candidateHash.length !== storedHash.length ||
      !crypto.timingSafeEqual(candidateHash, storedHash)
    ) {
      record.attempts = (record.attempts || 0) + 1;
      saveDatabase(db);
      res.status(400).json({error: 'Incorrect Email OTP.'});
      return;
    }

    // OTP verified! Revoke old lost authenticator and issue a brand-new setup secret + recovery token
    const newSecret = generateBase32Secret();
    if (role === 'admin') {
      if (!db.adminCredential) {
        res.status(404).json({error: 'Admin credential not initialized.'});
        return;
      }
      db.adminCredential.totpEnabled = false;
      db.adminCredential.totpSecret = undefined;
      db.adminCredential.pendingTotpSecret = newSecret;
    } else {
      const cust = db.customers.find((c) => c.email === email);
      if (!cust || cust.disabled) {
        res.status(403).json({error: 'Account unavailable or disabled.'});
        return;
      }
      cust.totpEnabled = false;
      cust.totpSecret = undefined;
      cust.pendingTotpSecret = newSecret;
    }

    db.resetCodes = db.resetCodes.filter(
      (r) => !(r.email === email && r.role === role && r.purpose === 'totp_recovery'),
    );
    saveDatabase(db);

    const setup = await buildTotpSetupPayload(email, newSecret);
    const recoveryToken = signActionToken('totp_recovery', {role, email});
    res.json({verified: true, recoveryToken, setup});
  });

  app.post('/api/auth/totp/recovery/complete', (req, res) => {
    const body = req.body as {recoveryToken?: unknown; code?: unknown; skipNewSetup?: unknown};
    const verified = verifyActionToken(String(body.recoveryToken || ''), 'totp_recovery');
    if (!verified) {
      res.status(401).json({error: 'Recovery session expired. Please verify Email OTP again.'});
      return;
    }
    const role = verified.role === 'admin' ? 'admin' : 'customer';
    const email = verified.email;
    const code = String(body.code || '').trim();
    const skipNewSetup = Boolean(body.skipNewSetup);

    const db = loadDatabase();
    if (role === 'admin') {
      if (!db.adminCredential) {
        res.status(404).json({error: 'Admin account not found.'});
        return;
      }
      if (!skipNewSetup) {
        if (!db.adminCredential.pendingTotpSecret || !verifyTotpCode(db.adminCredential.pendingTotpSecret, code)) {
          res.status(400).json({error: 'Enter the valid 6-digit code from your new Authenticator App.'});
          return;
        }
        db.adminCredential.totpSecret = db.adminCredential.pendingTotpSecret;
        db.adminCredential.totpEnabled = true;
      }
      db.adminCredential.pendingTotpSecret = undefined;
      saveDatabase(db);
      res.json({
        token: signToken('admin', 'admin', db.adminCredential.email || email),
        email: db.adminCredential.email || email,
        totpEnabled: Boolean(db.adminCredential.totpEnabled),
      });
      return;
    }

    const cust = db.customers.find((c) => c.email === email);
    if (!cust || cust.disabled) {
      res.status(403).json({error: 'Customer account unavailable.'});
      return;
    }
    if (!skipNewSetup) {
      if (!cust.pendingTotpSecret || !verifyTotpCode(cust.pendingTotpSecret, code)) {
        res.status(400).json({error: 'Enter the valid 6-digit code from your new Authenticator App.'});
        return;
      }
      cust.totpSecret = cust.pendingTotpSecret;
      cust.totpEnabled = true;
    }
    cust.pendingTotpSecret = undefined;
    cust.lastLoginAt = new Date().toISOString();
    saveDatabase(db);

    res.json({
      token: signToken('customer', cust.id, cust.email),
      user: {
        id: cust.id,
        name: cust.name,
        email: cust.email,
        phone: cust.phone,
        authProvider: cust.authProvider || 'email',
        totpEnabled: Boolean(cust.totpEnabled),
        disabled: Boolean(cust.disabled),
        createdAt: cust.createdAt,
      },
    });
  });

  app.post('/api/auth/forgot-password', async (req, res) => {
    const email = String((req.body as {email?: unknown}).email || '')
      .trim()
      .toLowerCase();
    if (!isValidEmail(email)) {
      res.status(400).json({error: 'Please enter a valid email ID.'});
      return;
    }

    const db = loadDatabase();
    const customer = db.customers.find((c) => c.email === email);
    if (customer && !customer.disabled) {
      const otp = String(crypto.randomInt(100000, 999999));
      db.resetCodes = db.resetCodes.filter(
        (r) =>
          !(r.email === email && r.role === 'customer' && (r.purpose || 'password_reset') === 'password_reset') &&
          r.expiresAt > Date.now(),
      );
      db.resetCodes.push({
        email,
        role: 'customer',
        purpose: 'password_reset',
        otpHash: hashOtp(otp),
        expiresAt: Date.now() + 15 * 60 * 1000,
      });

      const rendered = renderOtpEmail(db.settings.auth.otpTemplate, {
        name: customer.name,
        otp,
        purpose: 'Password Reset Verification',
        storeName: db.settings.websiteName || db.settings.email.fromName || 'Advitya Sanatani Store',
      });

      await dispatchEmail(db, {
        to: email,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
        type: 'password_reset',
      });
      saveDatabase(db);
    }

    res.json({
      sent: true,
      message:
        'If an account exists for that email ID, a 6-digit password reset code has been dispatched via email.',
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const body = req.body as {email?: unknown; otp?: unknown; newPassword?: unknown};
    const email = String(body.email || '')
      .trim()
      .toLowerCase();
    const otp = String(body.otp || '').trim();
    const newPassword = String(body.newPassword || '');

    if (!isValidEmail(email) || !otp || newPassword.length < 6) {
      res.status(400).json({
        error: 'Provide your email, the 6-digit reset code, and a new password (6+ characters).',
      });
      return;
    }

    const db = loadDatabase();
    const record = db.resetCodes.find(
      (r) =>
        r.email === email &&
        r.role === 'customer' &&
        (r.purpose || 'password_reset') === 'password_reset' &&
        r.expiresAt > Date.now(),
    );
    if (!record) {
      res.status(400).json({error: 'Reset code is invalid or expired.'});
      return;
    }
    const candidateHash = Buffer.from(hashOtp(otp), 'hex');
    const storedHash = Buffer.from(record.otpHash, 'hex');
    if (
      candidateHash.length !== storedHash.length ||
      !crypto.timingSafeEqual(candidateHash, storedHash)
    ) {
      res.status(400).json({error: 'Incorrect reset code.'});
      return;
    }

    const customer = db.customers.find((c) => c.email === email);
    if (!customer) {
      res.status(404).json({error: 'Customer account not found.'});
      return;
    }
    const {salt, hash} = hashPassword(newPassword);
    customer.salt = salt;
    customer.hash = hash;
    db.resetCodes = db.resetCodes.filter(
      (r) => !(r.email === email && r.role === 'customer' && (r.purpose || 'password_reset') === 'password_reset'),
    );
    saveDatabase(db);

    res.json({reset: true, message: 'Password updated. You can now sign in.'});
  });

  // Track Order Public Endpoint (verifies both Order Number + Phone or Email)
  app.post('/api/orders/track', (req, res) => {
    const body = req.body as {orderNumber?: unknown; contact?: unknown};
    const orderNumber = String(body.orderNumber || '')
      .trim()
      .toUpperCase();
    const contact = String(body.contact || '')
      .trim()
      .toLowerCase();

    if (!orderNumber || !contact) {
      res.status(400).json({error: 'Enter both your Order Number and Phone or Email.'});
      return;
    }

    const db = loadDatabase();
    const order = db.orders.find((o) => {
      if (o.orderNumber.toUpperCase() !== orderNumber) return false;
      const phoneMatch = o.phone.replace(/\s+/g, '') === contact.replace(/\s+/g, '');
      const emailMatch = Boolean(o.email) && o.email.toLowerCase() === contact;
      return phoneMatch || emailMatch;
    });

    if (!order) {
      res.status(404).json({
        error: 'No matching order found. Check your Order ID (e.g. ORD-1001) and registered phone/email.',
      });
      return;
    }

    res.json({order});
  });

  // Contact Us Integrated with Email
  app.post('/api/contact', async (req, res) => {
    const body = req.body as {
      name?: unknown;
      email?: unknown;
      phone?: unknown;
      subject?: unknown;
      message?: unknown;
    };
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const subject = String(body.subject || 'General Store Inquiry').trim().slice(0, 140);
    const message = String(body.message || '').trim().slice(0, 2000);

    if (!name || !isValidEmail(email) || !message) {
      res.status(400).json({error: 'Name, valid email address, and message are required.'});
      return;
    }

    const db = loadDatabase();
    const storeInbox = db.settings.email.fromEmail || 'orders@advityasanatani.in';

    const storeLog = await dispatchEmail(db, {
      to: storeInbox,
      subject: `[Contact Inquiry] ${subject} — ${name}`,
      text: `Customer Name: ${name}\nEmail: ${email}\nPhone: ${phone || 'Not provided'}\n\nMessage:\n${message}`,
      type: 'contact',
    });

    const storeBrand = db.settings.websiteName || 'Advitya Sanatani Store';
    await dispatchEmail(db, {
      to: email,
      subject: `We received your message — ${storeBrand}`,
      text: `Namaste ${name},\n\nThank you for contacting ${storeBrand} regarding "${subject}". Our support team will respond shortly.\n\nWarm regards,\n${storeBrand}`,
      type: 'contact',
    });

    const inquiry: ContactInquiry = {
      id: crypto.randomUUID(),
      name,
      email,
      phone,
      subject,
      message,
      emailStatus: storeLog.status,
      createdAt: new Date().toISOString(),
    };
    db.inquiries.unshift(inquiry);
    db.inquiries = db.inquiries.slice(0, 100);
    saveDatabase(db);

    res.status(201).json({
      submitted: true,
      message: 'Your inquiry has been received and an email confirmation has been sent.',
    });
  });

  // Fast & Secure PIN / Postal Code Serviceability & Most-Affordable Courier Estimator
  app.post('/api/shipping/serviceability', async (req, res) => {
    const body = req.body as {
      pinCode?: unknown;
      country?: unknown;
      weightKg?: unknown;
      category?: unknown;
      productId?: unknown;
      cartSubtotal?: unknown;
    };
    const pinCode = String(body.pinCode || '').trim();
    const country = String(body.country || '').trim();
    const isIndianPin = /^\d{6}$/.test(pinCode);
    const isIntlPostal = /^[A-Za-z0-9\s-]{4,10}$/.test(pinCode);
    if (!isIndianPin && !isIntlPostal) {
      res.status(400).json({error: 'Enter a valid 6-digit Indian PIN code or International postal code.'});
      return;
    }
    const db = loadDatabase();
    const originPin = db.settings.shiprocket.originPinCode || '221001';
    const matchedProd =
      typeof body.productId === 'string' && body.productId.trim()
        ? db.products.find((p) => p.id === body.productId || p.slug === body.productId)
        : undefined;
    const category =
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim()
        : matchedProd?.category || '';
    const weight = Math.max(
      0.1,
      Number(body.weightKg || matchedProd?.weightKg || db.settings.shiprocket.defaultWeightKg || 0.35),
    );
    const cartSubtotal = Math.max(0, Number(body.cartSubtotal || matchedProd?.salePrice || 0));
    const isInternational = Boolean(country && country.toLowerCase() !== 'india') || !isIndianPin;

    const catOverride = findCategoryShippingOverride(db.settings.storefrontShipping, category);
    const autoAffordable = db.settings.storefrontShipping?.autoSelectMostAffordable !== false;
    const srPartnerEnabled = (db.settings.courierPartners || DEFAULT_COURIER_PARTNERS).some(
      (c) => c.id === 'shiprocket' && c.enabled,
    );

    if (isIndianPin && srPartnerEnabled) {
      const srToken = await getShiprocketToken(db);
      if (srToken) {
        try {
          const url = new URL('https://apiv2.shiprocket.in/v1/external/courier/serviceability/');
          url.searchParams.set('pickup_postcode', originPin);
          url.searchParams.set('delivery_postcode', pinCode);
          url.searchParams.set('weight', String(weight));
          url.searchParams.set('cod', '1');

          const srRes = await fetch(url.toString(), {
            headers: {Authorization: `Bearer ${srToken}`},
          });
          if (srRes.ok) {
            const data = (await srRes.json()) as {
              data?: {
                available_courier_companies?: Array<{
                  courier_name: string;
                  estimated_delivery_days: string;
                  etd: string;
                  rate: number;
                  cod: number;
                }>;
              };
            };
            const companies = data?.data?.available_courier_companies || [];
            if (companies.length > 0) {
              const freeOver = catOverride?.freeShippingAboveInr || 0;
              const isFree = freeOver > 0 && cartSubtotal >= freeOver;
              const mapped: CourierEstimate[] = companies.map((c) => {
                const rawRate =
                  typeof catOverride?.customShippingFeeInr === 'number'
                    ? catOverride.customShippingFeeInr
                    : Math.max(0, Math.round(Number(c.rate || 0)));
                return {
                  courierName: `Fast & Secure · ${c.courier_name}`,
                  estimatedDays:
                    catOverride?.estimatedDaysOverride?.trim() ||
                    `${c.estimated_delivery_days} days`,
                  etdDate: c.etd || '3–5 business days',
                  rateInr: isFree ? 0 : rawRate,
                  codAvailable: c.cod === 1,
                  liveShiprocket: true,
                  region: 'india',
                };
              });
              if (autoAffordable) {
                mapped.sort((a, b) => a.rateInr - b.rateInr);
              }
              const topCouriers = mapped.slice(0, 4).map((c, idx) => ({
                ...c,
                recommended: idx === 0,
              }));
              res.json({pinCode, serviceable: true, autoAffordable, couriers: topCouriers});
              return;
            }
          }
        } catch {
          // Fall through to zone & enabled admin courier estimator
        }
      }
    }

    const couriers = estimateAffordableCouriers({
      db,
      originPin,
      destPin: pinCode,
      weightKg: weight,
      category,
      cartSubtotal,
      isInternational,
    });

    res.json({
      pinCode,
      serviceable: true,
      autoAffordable,
      couriers,
    });
  });

  // Public Product Notification Subscription
  app.post('/api/notifications/subscribe', (req, res) => {
    const body = req.body as {email?: unknown; productId?: unknown; type?: unknown};
    const email = String(body.email || '')
      .trim()
      .toLowerCase();
    const productId = String(body.productId || 'all').trim();
    const type = body.type === 'restock' ? 'restock' : 'new_arrival';

    if (!isValidEmail(email)) {
      res.status(400).json({error: 'Please enter a valid email address.'});
      return;
    }

    const db = loadDatabase();
    const product = db.products.find((p) => p.id === productId);
    const productName = product ? product.name : 'All Sacred Offerings & Releases';

    const already = db.subscribers.find(
      (s) => s.email === email && s.productId === productId && s.type === type,
    );
    if (!already) {
      db.subscribers.unshift({
        id: crypto.randomUUID(),
        email,
        productId,
        productName,
        type,
        createdAt: new Date().toISOString(),
      });
      saveDatabase(db);
    }

    res.status(201).json({
      subscribed: true,
      message: `Notification alert registered for ${email}.`,
    });
  });

  // Public Order Creation (Anti-spam phone validation, Coupons, Shipping Zones, 6 Tax Modes, Guest Auto-Account, Digital Grants & Admin Alert)
  app.post('/api/orders', async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const firstName = String(body.firstName || '').trim();
    const lastName = String(body.lastName || '').trim();
    const customerName =
      String(body.customerName || '').trim() || `${firstName} ${lastName}`.trim();
    const phoneRaw = String(body.phone || '').trim();
    const emailRaw = String(body.email || '').trim().toLowerCase();
    const streetAddress = String(body.streetAddress || body.address || '').trim();
    const landmark = String(body.landmark || '').trim();
    const address =
      landmark && !streetAddress.toLowerCase().includes(landmark.toLowerCase())
        ? `${streetAddress}, Landmark: ${landmark}`
        : streetAddress;
    const city = String(body.city || '').trim();
    const state = String(body.state || '').trim();
    const country = String(body.country || 'India').trim();
    const pinCode = String(body.pinCode || '').trim();
    const gotraNote = String(body.gotraNote || '')
      .trim()
      .slice(0, 200);
    const paymentMethod: PaymentMethod = body.paymentMethod === 'cod' ? 'cod' : 'prepaid';
    const requestedGateway = String(
      body.paymentGatewayId || (paymentMethod === 'cod' ? 'cod' : 'razorpay'),
    ) as IndianGatewayId;
    const requestedCurrency = String(body.displayCurrency || 'INR') as CurrencyCode;
    const couponCode = String(body.couponCode || '').trim();
    const selectedCarrier = String(body.selectedCarrier || '').trim();
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !phoneRaw || !address || !city || !pinCode) {
      res.status(400).json({error: 'Please fill in all required shipping details.'});
      return;
    }

    const emailCheck = validateEmailFormat(emailRaw, false);
    if (!emailCheck.valid) {
      res.status(400).json({
        error: emailCheck.error || "Please enter a valid email address containing '@'.",
      });
      return;
    }
    const email = emailCheck.normalized;

    const billingSameAsShipping =
      typeof body.billingSameAsShipping === 'boolean' ? body.billingSameAsShipping : true;
    const sanitizeRecord = (raw: unknown): Record<string, string> | undefined => {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(raw as Record<string, unknown>).slice(0, 40)) {
        const cleanKey = String(k || '').trim().replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 48);
        if (!cleanKey) continue;
        const cleanVal = String(v ?? '').trim().slice(0, 300);
        if (cleanVal) out[cleanKey] = cleanVal;
      }
      return Object.keys(out).length > 0 ? out : undefined;
    };
    const billingAddress = billingSameAsShipping ? undefined : sanitizeRecord(body.billingAddress);
    const customShippingFields = sanitizeRecord(body.customShippingFields);

    const phoneCheck = validateAntiSpamPhone(phoneRaw, country);
    if (!phoneCheck.valid) {
      res.status(400).json({error: phoneCheck.error || 'Enter a valid 10-digit mobile number.'});
      return;
    }

    if (country.toLowerCase() === 'india' && !/^\d{6}$/.test(pinCode)) {
      res.status(400).json({error: 'Please enter a valid 6-digit Indian PIN code.'});
      return;
    }
    if (rawItems.length === 0) {
      res.status(400).json({error: 'Your cart is empty.'});
      return;
    }

    const db = loadDatabase();
    const gatewayObj =
      db.settings.gateways.find((g) => g.id === requestedGateway && g.enabled) ||
      (paymentMethod === 'cod'
        ? db.settings.gateways.find((g) => g.id === 'cod')
        : db.settings.gateways.find((g) => g.enabled && !g.isCod)) ||
      db.settings.gateways[0];

    const cartItems: CartItem[] = [];
    const downloadGrants: DigitalDownloadGrant[] = [];
    const normalizedCurrency: CurrencyCode = ['INR', 'USD', 'EUR', 'GBP'].includes(requestedCurrency)
      ? requestedCurrency
      : 'INR';

    for (const rawItem of rawItems) {
      const itemObj = rawItem as {
        productId?: string;
        variantId?: string;
        quantity?: number;
        selectedOptions?: Record<string, string>;
        customVariantLabel?: string;
      };
      const qty = Math.max(1, Math.min(20, Math.floor(Number(itemObj.quantity || 1))));
      const product = db.products.find(
        (p) => p.id === itemObj.productId && p.status === 'published',
      );
      if (!product) {
        res.status(400).json({error: 'One or more products in your cart are unavailable.'});
        return;
      }
      const selOpts =
        itemObj.selectedOptions && typeof itemObj.selectedOptions === 'object'
          ? itemObj.selectedOptions
          : undefined;
      const optEntries = selOpts ? Object.entries(selOpts).filter(([, v]) => Boolean(v)) : [];
      const matchedByAttrs =
        optEntries.length > 0
          ? product.variants.find(
              (v) =>
                v.enabled !== false &&
                v.attributes &&
                optEntries.every(
                  ([k, val]) =>
                    String(v.attributes?.[k] || '').toLowerCase() === String(val).toLowerCase(),
                ),
            )
          : undefined;
      const variant =
        matchedByAttrs ||
        product.variants.find((v) => v.id === itemObj.variantId) ||
        product.variants[0];
      const effectiveStock =
        typeof variant?.stock === 'number' ? variant.stock : product.stock;
      const allowBackorder = product.backorderMode === 'allow' || product.backorderMode === 'notify';
      if (effectiveStock < qty && !allowBackorder) {
        res.status(400).json({
          error: `Insufficient stock for ${product.name} (${itemObj.customVariantLabel || variant?.label || 'Standard'}).`,
        });
        return;
      }
      cartItems.push({
        productId: product.id,
        variantId: variant?.id || 'var-standard',
        quantity: qty,
        selectedOptions: selOpts,
        customVariantLabel: itemObj.customVariantLabel
          ? String(itemObj.customVariantLabel).trim().slice(0, 120)
          : undefined,
      });

      if (product.productType === 'downloadable' && product.digitalFileUrl) {
        const expDays = Math.max(1, product.downloadExpiryDays ?? 30);
        const expiresAt = new Date(Date.now() + expDays * 24 * 60 * 60 * 1000).toISOString();
        downloadGrants.push({
          id: crypto.randomUUID(),
          token: crypto.randomBytes(16).toString('hex'),
          productId: product.id,
          productName: product.name,
          downloadsUsed: 0,
          downloadLimit: product.downloadLimit ?? 3,
          expiresAt,
        });
      }
    }

    const selectedShippingMethodId = String(body.selectedShippingMethodId || selectedCarrier || '').trim();
    const preTotals = calculateCartTotals({
      items: cartItems,
      products: db.products,
      shippingZones: db.settings.shippingZones,
      shippingClasses: db.settings.shippingClasses,
      shippingMethods: db.settings.shippingMethods || [],
      taxConfig: db.settings.tax,
      destinationCountry: country,
      destinationState: state,
      destinationPin: pinCode,
      selectedCarrier,
      selectedShippingMethodId,
      displayCurrency: normalizedCurrency,
      currencyRates: db.settings.currency.rates,
      paymentMethod,
    });

    let appliedCoupon: Coupon | null = null;
    if (couponCode) {
      const chk = validateCouponForOrder(
        db,
        couponCode,
        preTotals.subtotal,
        email,
        cartItems.map((i) => i.productId),
      );
      if (!chk.valid) {
        res.status(400).json({error: chk.error});
        return;
      }
      appliedCoupon = chk.coupon;
    }

    const calc = calculateCartTotals({
      items: cartItems,
      products: db.products,
      coupon: appliedCoupon,
      shippingZones: db.settings.shippingZones,
      shippingClasses: db.settings.shippingClasses,
      shippingMethods: db.settings.shippingMethods || [],
      taxConfig: db.settings.tax,
      destinationCountry: country,
      destinationState: state,
      destinationPin: pinCode,
      selectedCarrier,
      selectedShippingMethodId,
      displayCurrency: normalizedCurrency,
      currencyRates: db.settings.currency.rates,
      paymentMethod,
    });

    const lineItems: OrderLineItem[] = [...calc.lineItems];
    const finalSavings = calc.savings;

    // Deduct stock per product and per variation
    for (const ci of cartItems) {
      const target = db.products.find((p) => p.id === ci.productId);
      if (target) {
        target.stock = Math.max(0, target.stock - ci.quantity);
        const vTarget = target.variants.find((v) => v.id === ci.variantId);
        if (vTarget && typeof vTarget.stock === 'number') {
          vTarget.stock = Math.max(0, vTarget.stock - ci.quantity);
        }
      }
    }
    if (appliedCoupon) {
      appliedCoupon.usedCount += 1;
    }

    const upiAppUsed =
      gatewayObj.id === 'upi_direct' && typeof body.upiAppUsed === 'string'
        ? body.upiAppUsed.trim().slice(0, 60)
        : undefined;
    const upiTransactionId =
      gatewayObj.id === 'upi_direct' && typeof body.upiTransactionId === 'string'
        ? body.upiTransactionId.trim().slice(0, 80)
        : undefined;

    const orderNumber = `ORD-${db.nextOrderSeq++}`;
    const paymentRef =
      paymentMethod === 'prepaid'
        ? upiTransactionId
          ? `UPI-${upiTransactionId}`
          : `${gatewayObj.id.toUpperCase()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
        : 'COD-PAYABLE';

    const newOrder: Order = {
      id: crypto.randomUUID(),
      orderNumber,
      customerName,
      phone: phoneCheck.normalized,
      email,
      address,
      city,
      state,
      country,
      pinCode,
      gotraNote,
      billingSameAsShipping,
      ...(billingAddress ? {billingAddress} : {}),
      ...(customShippingFields ? {customShippingFields} : {}),
      paymentMethod,
      paymentGatewayId: gatewayObj.id,
      paymentGatewayName: gatewayObj.name,
      paymentRef,
      upiAppUsed,
      upiTransactionId,
      paymentVerificationStatus:
        gatewayObj.id === 'upi_direct' ? 'pending_verification' : undefined,
      displayCurrency: ['INR', 'USD', 'EUR', 'GBP'].includes(requestedCurrency)
        ? requestedCurrency
        : 'INR',
      items: lineItems,
      subtotal: calc.subtotal,
      savings: finalSavings,
      couponCode: appliedCoupon?.code,
      couponDiscount: calc.couponDiscount,
      shippingFee: calc.shippingFee,
      shippingZoneName: calc.shippingZoneName,
      shippingMethodId: calc.shippingMethodId,
      shippingMethodName: calc.shippingMethodName,
      taxAmount: calc.taxAmount,
      taxBreakdownLabel: calc.taxBreakdownLabel,
      totalAmount: calc.totalAmount,
      refundedAmount: 0,
      refunds: [],
      notes: [],
      downloadGrants,
      reviewVerificationToken: crypto.randomBytes(16).toString('hex'),
      reviewTokenMeta: {clickCount: 0, reviewSubmitted: false},
      source: 'storefront',
      status: 'processing',
      createdAt: new Date().toISOString(),
    };

    applyOrderVendorMetrics(db, newOrder);
    db.orders.unshift(newOrder);

    // Guest Auto-Account Creation on Purchase (creates account by email + saves shipping address)
    let autoCreatedAccount = false;
    if (email && isValidEmail(email)) {
      const existingCustomer = db.customers.find(
        (c) => c.email.toLowerCase() === email.toLowerCase(),
      );
      const newAddressEntry = {
        id: `addr-${crypto.randomUUID().slice(0, 8)}`,
        label: 'Primary Shipping',
        fullName: customerName,
        phone: phoneCheck.normalized,
        address,
        city,
        state,
        country,
        pinCode,
        isDefault: true,
      };
      if (!existingCustomer) {
        const tempPass = crypto.randomBytes(16).toString('hex');
        const {salt, hash} = hashPassword(tempPass);
        const now = new Date().toISOString();
        db.customers.unshift({
          id: `cust-${crypto.randomUUID().slice(0, 8)}`,
          name: customerName,
          email,
          phone: phoneCheck.normalized,
          authProvider: 'guest_auto',
          totpEnabled: false,
          disabled: false,
          savedAddresses: [newAddressEntry],
          lastLoginAt: now,
          salt,
          hash,
          createdAt: now,
        });
        autoCreatedAccount = true;
      } else {
        existingCustomer.savedAddresses = existingCustomer.savedAddresses || [];
        const dup = existingCustomer.savedAddresses.some(
          (a) => a.address === address && a.pinCode === pinCode,
        );
        if (!dup) {
          existingCustomer.savedAddresses.unshift(newAddressEntry);
        }
      }
    }

    appendOrderNote(newOrder, {
      author: 'Store Checkout',
      message: `Order placed via ${gatewayObj.name} (${paymentMethod.toUpperCase()}) for ₹${calc.totalAmount}.${upiTransactionId ? ` Submitted UPI Txn ID: ${upiTransactionId}` : ''}`,
      visibility: 'private',
      eventType: 'order_created',
      createdAt: newOrder.createdAt,
    });

    const storeName = db.settings.websiteName || 'Advitya Sanatani Store';
    const upiVerifyNote =
      gatewayObj.id === 'upi_direct'
        ? `UPI Payment Notice (${upiAppUsed || 'BHIM UPI'}${upiTransactionId ? ` — Txn ID: ${upiTransactionId}` : ''}): We will verify your payment within 24 hours and will proceed with your order.`
        : '';
    if (email && isValidEmail(email) && db.settings.email.sendOrderConfirmation) {
      const renderedConfirm = renderBrandedOrderEmail({
        db,
        dirs: {dataDir: DATA_DIR, uploadsDir: UPLOADS_DIR, assetsImagesDir: ASSETS_IMAGES_DIR},
        order: newOrder,
        scenario: 'order_confirmation',
        extraTextLines: [
          upiVerifyNote,
          autoCreatedAccount
            ? `A customer account has been automatically created for ${email}.`
            : '',
        ].filter(Boolean),
        renderMode: 'cid',
      });
      await dispatchEmail(db, {
        to: email,
        subject: renderedConfirm.subject,
        text: renderedConfirm.text,
        html: renderedConfirm.html,
        attachments: renderedConfirm.attachments,
        type: 'order_confirmation',
      });
    }

    // Notify Admin when new order is received
    const adminAlertTo = db.settings.email.adminAlertEmail || db.settings.email.fromEmail;
    if (db.settings.email.notifyAdminOnNewOrder && adminAlertTo && isValidEmail(adminAlertTo)) {
      await dispatchEmail(db, {
        to: adminAlertTo,
        subject: `[New Order ${orderNumber}] ₹${calc.totalAmount} from ${customerName} — ${storeName}`,
        text: `New Order Received at ${storeName}\nOrder #: ${orderNumber}\nCustomer: ${customerName} (${phoneCheck.normalized}${email ? `, ${email}` : ''})\nTotal: ₹${calc.totalAmount}\nGateway: ${gatewayObj.name}\nDestination: ${city}, ${state} ${pinCode}`,
        type: 'admin_alert',
      });
    }

    // Order confirmation SMS + optional Admin Alert SMS (respects Master & Single switches)
    if (newOrder.phone) {
      const orderSmsLog = await sendOrderSms(db, {
        order: newOrder,
        triggerKey: 'order_confirmation',
      });
      if (orderSmsLog) {
        appendOrderNote(newOrder, {
          author: 'Auto SMS',
          message: `Order confirmation SMS to ${orderSmsLog.to}: ${orderSmsLog.status}.`,
          visibility: 'private',
          eventType: 'sms_sent',
        });
      }
    }
    const smsCfg = sanitizeSmsConfig(db.settings.sms);
    if (smsCfg.enabled && smsCfg.notifyAdminOnNewOrder && smsCfg.adminAlertPhone) {
      await dispatchSms(db, {
        to: smsCfg.adminAlertPhone,
        message: `[New Order ${orderNumber}] Rs.${calc.totalAmount} from ${customerName} (${phoneCheck.normalized}) — ${storeName}`,
        triggerKey: 'admin_alert',
        orderNumber,
      });
    }

    saveDatabase(db);
    void triggerWebhooks(db, 'order.created', newOrder);
    res.status(201).json({order: newOrder, autoCreatedAccount});
  });

  // Admin Auth Endpoints (Email ID + Password + Google/Microsoft SSO + Authenticator 2FA + Recovery)
  app.get('/api/admin/status', (_req, res) => {
    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    const db = loadDatabase();
    const flags = getAllProviderFlags(db.settings.auth, getBaseAppUrl());
    const commonFlags = {
      googleEnabled: flags.enabled.google,
      googleConfigured: flags.configured.google,
      microsoftEnabled: flags.enabled.microsoft,
      microsoftConfigured: flags.configured.microsoft,
      enabledProviders: flags.enabled,
      configuredProviders: flags.configured,
      portalPaths: resolvePortalPaths(db.settings.auth),
      allowAdminSso: db.settings.auth.allowAdminSso,
      authenticatorEnabled: db.settings.auth.authenticatorAppEnabled,
      totpEnabled: Boolean(db.adminCredential?.totpEnabled),
    };
    if (envPass) {
      res.json({
        mode: 'env',
        initialized: true,
        demoActive: false,
        hasEmail: Boolean(db.adminCredential?.email),
        ...commonFlags,
      });
      return;
    }
    if (db.adminCredential?.isDemo) {
      res.json({
        mode: 'demo',
        initialized: true,
        demoActive: true,
        hasEmail: true,
        ...commonFlags,
        allowAdminSso: false,
      });
      return;
    }
    if (db.adminCredential) {
      res.json({
        mode: 'configured',
        initialized: true,
        demoActive: false,
        hasEmail: Boolean(db.adminCredential.email),
        ...commonFlags,
      });
      return;
    }
    res.json({mode: 'bootstrap', initialized: false, demoActive: false, hasEmail: false, ...commonFlags});
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPass) {
      res.status(403).json({error: 'Admin passcode is managed by environment secrets.'});
      return;
    }
    const db = loadDatabase();
    if (db.adminCredential?.isDemo) {
      res.status(403).json({
        error: 'Sign in with demo@demo.com and password demo first to create your permanent admin account.',
      });
      return;
    }
    if (db.adminCredential) {
      res.status(403).json({error: 'Admin account has already been claimed.'});
      return;
    }
    const body = req.body as {email?: unknown; password?: unknown; passcode?: unknown};
    const email = String(body.email || '')
      .trim()
      .toLowerCase();
    const password = String(body.password ?? body.passcode ?? '').trim();

    if (!isValidEmail(email) || email === DEFAULT_DEMO_ADMIN_EMAIL) {
      res.status(400).json({error: 'Please enter a valid Admin Email ID (cannot be demo@demo.com).'});
      return;
    }
    if (password.length < 8 || password.toLowerCase() === 'demo') {
      res.status(400).json({error: 'Choose a strong admin password of at least 8 characters.'});
      return;
    }
    const {salt, hash} = hashPassword(password);
    db.adminCredential = {
      email,
      name: 'Super Admin',
      salt,
      hash,
      isDemo: false,
      totpEnabled: false,
      createdAt: new Date().toISOString(),
    };
    saveDatabase(db);
    const adminToken = signToken('admin', 'admin', email, 'super_admin', Boolean((req.body as {rememberMe?: unknown}).rememberMe));
    setAuthSessionCookie(res, req, ADMIN_COOKIE_NAME, adminToken, (req.body as {rememberMe?: unknown}).rememberMe);
    res.json({token: adminToken, email});
  });

  app.post('/api/admin/complete-initial-setup', (req, res) => {
    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPass) {
      res.status(403).json({error: 'Admin passcode is managed by environment secrets.'});
      return;
    }
    const body = req.body as {
      setupToken?: unknown;
      name?: unknown;
      email?: unknown;
      password?: unknown;
      confirmPassword?: unknown;
      rememberMe?: unknown;
    };
    const verifiedSetup = verifyActionToken(String(body.setupToken || ''), 'admin_setup');
    if (!verifiedSetup || verifiedSetup.role !== 'admin') {
      res.status(401).json({error: 'Setup session expired. Please sign in with demo@demo.com again.'});
      return;
    }
    const db = loadDatabase();
    if (!db.adminCredential?.isDemo) {
      res.status(403).json({
        error: 'Initial admin setup is already complete and the demo account has been permanently deleted.',
      });
      return;
    }
    const email = String(body.email || '')
      .trim()
      .toLowerCase();
    const password = String(body.password || '');
    const confirmPassword =
      typeof body.confirmPassword === 'string' ? body.confirmPassword : password;
    const name = String(body.name || '').trim().slice(0, 80) || 'Super Admin';
    const rememberMe = Boolean(body.rememberMe);

    if (!isValidEmail(email)) {
      res.status(400).json({error: 'Please enter a valid Admin Email ID.'});
      return;
    }
    if (email === DEFAULT_DEMO_ADMIN_EMAIL) {
      res.status(400).json({
        error: 'You must replace demo@demo.com with your own real Admin Email ID.',
      });
      return;
    }
    if (password.trim().length < 8) {
      res.status(400).json({error: 'New admin password must be at least 8 characters long.'});
      return;
    }
    if (password.trim().toLowerCase() === 'demo') {
      res.status(400).json({error: 'You cannot reuse the default demo password.'});
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({error: 'Password and confirm password do not match.'});
      return;
    }

    const now = new Date().toISOString();
    const {salt, hash} = hashPassword(password);
    // Permanently replace & delete the demo account credentials
    db.adminCredential = {
      email,
      name,
      salt,
      hash,
      isDemo: false,
      totpEnabled: false,
      createdAt: now,
      updatedAt: now,
    };
    db.adminUsers = (db.adminUsers || []).filter(
      (u) => u.email.toLowerCase() !== DEFAULT_DEMO_ADMIN_EMAIL,
    );
    db.resetCodes = (db.resetCodes || []).filter(
      (r) => !(r.role === 'admin' && r.email.toLowerCase() === DEFAULT_DEMO_ADMIN_EMAIL),
    );
    saveDatabase(db);

    const adminToken = signToken('admin', 'admin', email, 'super_admin', rememberMe);
    setAuthSessionCookie(res, req, ADMIN_COOKIE_NAME, adminToken, rememberMe);
    res.json({
      token: adminToken,
      email,
      name,
      role: 'super_admin',
      demoDeleted: true,
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const body = req.body as {
      email?: unknown;
      password?: unknown;
      passcode?: unknown;
      totpCode?: unknown;
      rememberMe?: unknown;
    };
    const email = String(body.email || '')
      .trim()
      .toLowerCase();
    const password = String(body.password ?? body.passcode ?? '').trim();
    const totpCode = String(body.totpCode || '').trim();
    const rememberMe = Boolean(body.rememberMe);

    if (!password) {
      res.status(400).json({error: 'Password is required.'});
      return;
    }

    const db = loadDatabase();

    // First check multi-role admin users if email matches
    const subAdmin = email
      ? db.adminUsers.find((u) => u.email.toLowerCase() === email)
      : undefined;
    if (subAdmin) {
      if (!subAdmin.active) {
        res.status(403).json({error: 'This admin user profile has been disabled by Super Admin.'});
        return;
      }
      if (!verifyPassword(password, subAdmin)) {
        res.status(401).json({error: 'Incorrect admin email ID or password.'});
        return;
      }
      subAdmin.lastLoginAt = new Date().toISOString();
      saveDatabase(db);
      const token = signToken('admin', subAdmin.id, subAdmin.email, subAdmin.role, rememberMe);
      setAuthSessionCookie(res, req, ADMIN_COOKIE_NAME, token, rememberMe);
      res.json({
        token,
        email: subAdmin.email,
        role: subAdmin.role,
        name: subAdmin.name,
      });
      return;
    }

    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPass) {
      if (!verifyEnvPasscode(password, envPass)) {
        res.status(401).json({error: 'Incorrect admin credentials.'});
        return;
      }
      const token = signToken('admin', 'admin', email || db.adminCredential?.email || '', 'super_admin', rememberMe);
      setAuthSessionCookie(res, req, ADMIN_COOKIE_NAME, token, rememberMe);
      res.json({
        token,
        email: email || db.adminCredential?.email || '',
        role: 'super_admin',
        name: 'Super Admin',
      });
      return;
    }

    if (!db.adminCredential) {
      res.status(409).json({error: 'Admin account not initialized yet.'});
      return;
    }

    if (db.adminCredential.email && email && db.adminCredential.email.toLowerCase() !== email) {
      res.status(401).json({error: 'Incorrect admin email ID or password.'});
      return;
    }
    if (db.adminCredential.isDemo && !email) {
      res.status(400).json({error: 'Admin Email ID is required.'});
      return;
    }
    if (!verifyPassword(password, db.adminCredential)) {
      res.status(401).json({error: 'Incorrect admin email ID or password.'});
      return;
    }

    // Force permanent admin creation before granting Admin Panel access on first demo login
    if (db.adminCredential.isDemo) {
      const setupToken = signActionToken(
        'admin_setup',
        {
          role: 'admin',
          sub: 'demo-setup',
          email: DEFAULT_DEMO_ADMIN_EMAIL,
        },
        30 * 60 * 1000,
      );
      res.json({
        requiresSetup: true,
        setupToken,
        email: DEFAULT_DEMO_ADMIN_EMAIL,
        message:
          'First-time demo login verified. Create your permanent Admin account now — the demo login will be permanently deleted right after.',
      });
      return;
    }

    if (
      db.settings.auth.authenticatorAppEnabled &&
      db.adminCredential.totpEnabled &&
      db.adminCredential.totpSecret
    ) {
      if (!totpCode) {
        const challengeToken = signActionToken('totp_challenge', {
          role: 'admin',
          sub: 'admin',
          email: db.adminCredential.email || email,
        });
        res.json({
          requiresTotp: true,
          challengeToken,
          email: db.adminCredential.email || email,
          message: 'Enter the 6-digit code from your Admin Authenticator App.',
        });
        return;
      }
      if (!verifyTotpCode(db.adminCredential.totpSecret, totpCode)) {
        res.status(401).json({error: 'Invalid 6-digit Authenticator App code.'});
        return;
      }
    }

    const token = signToken('admin', 'admin', db.adminCredential.email || email, 'super_admin', rememberMe);
    setAuthSessionCookie(res, req, ADMIN_COOKIE_NAME, token, rememberMe);
    res.json({
      token,
      email: db.adminCredential.email || email,
      role: 'super_admin',
      name: db.adminCredential.name || 'Super Admin',
    });
  });

  app.post('/api/admin/totp/verify-login', (req, res) => {
    const body = req.body as {challengeToken?: unknown; code?: unknown; rememberMe?: unknown};
    const verified = verifyActionToken(String(body.challengeToken || ''), 'totp_challenge');
    const code = String(body.code || '').trim();
    if (!verified || verified.role !== 'admin') {
      res.status(401).json({error: 'Verification challenge expired. Sign in again.'});
      return;
    }
    const db = loadDatabase();
    if (
      !db.adminCredential?.totpSecret ||
      !verifyTotpCode(db.adminCredential.totpSecret, code)
    ) {
      res.status(401).json({error: 'Incorrect 6-digit Authenticator App code.'});
      return;
    }
    const token = signToken('admin', 'admin', db.adminCredential.email || verified.email, 'super_admin', Boolean(body.rememberMe));
    setAuthSessionCookie(res, req, ADMIN_COOKIE_NAME, token, body.rememberMe);
    res.json({
      token,
      email: db.adminCredential.email || verified.email,
    });
  });

  app.get('/api/admin/session', (req, res) => {
    const {token} = extractBearerOrCookieToken(req, ADMIN_COOKIE_NAME);
    if (!token) {
      res.status(401).json({authenticated: false});
      return;
    }
    const payload = verifyTokenPayload(token, 'admin');
    if (!payload) {
      res.status(401).json({authenticated: false});
      return;
    }
    const db = loadDatabase();
    if (payload.sub !== 'admin') {
      const subAdmin = db.adminUsers.find((u) => u.id === payload.sub);
      if (!subAdmin || !subAdmin.active) {
        res.status(401).json({authenticated: false});
        return;
      }
      res.json({
        authenticated: true,
        token,
        email: subAdmin.email,
        role: subAdmin.role,
        name: subAdmin.name,
      });
      return;
    }
    res.json({
      authenticated: true,
      token,
      email: payload.email || db.adminCredential?.email || '',
      role: 'super_admin',
      name: db.adminCredential?.name || 'Super Admin',
    });
  });

  app.post('/api/admin/logout', (req, res) => {
    clearAuthSessionCookie(res, req, ADMIN_COOKIE_NAME);
    res.json({ok: true});
  });

  app.post('/api/admin/totp/setup', requireAdmin, async (_req, res) => {
    const db = loadDatabase();
    if (!db.adminCredential) {
      res.status(400).json({error: 'Claim Admin email account before linking Authenticator App.'});
      return;
    }
    const secret = generateBase32Secret();
    db.adminCredential.pendingTotpSecret = secret;
    saveDatabase(db);
    const setup = await buildTotpSetupPayload(db.adminCredential.email || 'admin@store', secret);
    res.json(setup);
  });

  app.post('/api/admin/totp/confirm', requireAdmin, (req, res) => {
    const code = String((req.body as {code?: unknown}).code || '').trim();
    const db = loadDatabase();
    if (!db.adminCredential?.pendingTotpSecret) {
      res.status(400).json({error: 'Initiate Authenticator setup first.'});
      return;
    }
    if (!verifyTotpCode(db.adminCredential.pendingTotpSecret, code)) {
      res.status(400).json({error: 'Code did not match your Authenticator App.'});
      return;
    }
    db.adminCredential.totpSecret = db.adminCredential.pendingTotpSecret;
    db.adminCredential.pendingTotpSecret = undefined;
    db.adminCredential.totpEnabled = true;
    saveDatabase(db);
    res.json({totpEnabled: true});
  });

  app.post('/api/admin/totp/disable', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    if (db.adminCredential) {
      db.adminCredential.totpEnabled = false;
      db.adminCredential.totpSecret = undefined;
      db.adminCredential.pendingTotpSecret = undefined;
      saveDatabase(db);
    }
    res.json({totpEnabled: false});
  });

  app.post('/api/admin/forgot-password', async (req, res) => {
    const email = String((req.body as {email?: unknown}).email || '')
      .trim()
      .toLowerCase();
    if (!isValidEmail(email)) {
      res.status(400).json({error: 'Enter a valid Admin Email ID.'});
      return;
    }

    const db = loadDatabase();
    if (db.adminCredential?.isDemo) {
      res.status(403).json({
        error: 'Password reset is unavailable on the temporary demo login. Sign in with demo@demo.com and password demo to create your permanent admin account.',
      });
      return;
    }
    const storedEmail = db.adminCredential?.email?.toLowerCase();
    if (storedEmail && storedEmail === email) {
      const otp = String(crypto.randomInt(100000, 999999));
      db.resetCodes = db.resetCodes.filter(
        (r) =>
          !(r.email === email && r.role === 'admin' && (r.purpose || 'password_reset') === 'password_reset') &&
          r.expiresAt > Date.now(),
      );
      db.resetCodes.push({
        email,
        role: 'admin',
        purpose: 'password_reset',
        otpHash: hashOtp(otp),
        expiresAt: Date.now() + 15 * 60 * 1000,
      });

      const rendered = renderOtpEmail(db.settings.auth.otpTemplate, {
        name: 'Store Administrator',
        otp,
        purpose: 'Admin Password Reset',
        storeName: db.settings.websiteName || db.settings.email.fromName || 'Advitya Sanatani Store',
      });

      await dispatchEmail(db, {
        to: email,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
        type: 'password_reset',
      });
      saveDatabase(db);
    }

    res.json({
      sent: true,
      message:
        'If an admin account matches that email ID, a 6-digit reset code has been dispatched via email.',
    });
  });

  app.post('/api/admin/reset-password', (req, res) => {
    const body = req.body as {email?: unknown; otp?: unknown; newPassword?: unknown};
    const email = String(body.email || '')
      .trim()
      .toLowerCase();
    const otp = String(body.otp || '').trim();
    const newPassword = String(body.newPassword || '');

    if (!isValidEmail(email) || !otp || newPassword.length < 6) {
      res.status(400).json({
        error: 'Enter your Admin Email ID, 6-digit reset code, and new password (6+ chars).',
      });
      return;
    }

    const db = loadDatabase();
    const record = db.resetCodes.find(
      (r) =>
        r.email === email &&
        r.role === 'admin' &&
        (r.purpose || 'password_reset') === 'password_reset' &&
        r.expiresAt > Date.now(),
    );
    if (!record) {
      res.status(400).json({error: 'Reset code is invalid or expired.'});
      return;
    }
    const candidateHash = Buffer.from(hashOtp(otp), 'hex');
    const storedHash = Buffer.from(record.otpHash, 'hex');
    if (
      candidateHash.length !== storedHash.length ||
      !crypto.timingSafeEqual(candidateHash, storedHash)
    ) {
      res.status(400).json({error: 'Incorrect reset code.'});
      return;
    }

    const {salt, hash} = hashPassword(newPassword);
    db.adminCredential = {
      ...db.adminCredential,
      email,
      salt,
      hash,
      createdAt: db.adminCredential?.createdAt || new Date().toISOString(),
    };
    db.resetCodes = db.resetCodes.filter(
      (r) => !(r.email === email && r.role === 'admin' && (r.purpose || 'password_reset') === 'password_reset'),
    );
    saveDatabase(db);

    res.json({token: signToken('admin', 'admin', email), email});
  });

  // Admin Image & Video Upload (PNG, JPEG, WebP up to 5 MB; MP4 / WebM banner video up to 20 MB)
  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    const body = req.body as {
      dataBase64?: unknown;
      title?: unknown;
      altText?: unknown;
      folder?: unknown;
      filename?: unknown;
    };
    if (typeof body.dataBase64 !== 'string' || !body.dataBase64) {
      res.status(400).json({error: 'No media data provided.'});
      return;
    }
    const cleaned = body.dataBase64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleaned, 'base64');
    if (buffer.length === 0 || buffer.length > 20 * 1024 * 1024) {
      res.status(400).json({error: 'Uploaded media must be smaller than 20 MB.'});
      return;
    }
    const rawOriginalFilename = String(body.filename || '').trim();
    const detected = detectMediaExtension(buffer, rawOriginalFilename);
    if (!detected) {
      res.status(400).json({
        error:
          'Supported formats: PNG, JPEG, WebP, GIF, SVG images, MP4 / WebM videos, and PDF, DOC, DOCX, XLS, XLSX, CSV, TXT documents.',
      });
      return;
    }
    if (detected.kind === 'image' && buffer.length > 10 * 1024 * 1024) {
      res.status(400).json({error: 'Images / GIFs must be smaller than 10 MB.'});
      return;
    }
    const filename = resolveUniqueUploadFilename(rawOriginalFilename, detected.ext);
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({error: 'Invalid upload path.'});
      return;
    }
    writeBufferToAllUploadDirs(filename, buffer);
    const publicUrl = `/uploads/${filename}`;
    const mimeType = detected.mimeType;
    const savedMeta = saveUploadedFileToSqlite(DATA_DIR, {
      filename,
      mimeType,
      buffer,
      createdAt: new Date().toISOString(),
    });

    const db = loadDatabase();
    const mediaItem: MediaAssetItem = {
      id: `media-${crypto.randomUUID().slice(0, 8)}`,
      title:
        String(
          body.title ||
            filename ||
            `${detected.kind === 'video' ? 'Video' : detected.kind === 'document' ? 'Document' : 'Image'} ${new Date().toLocaleDateString()}`,
        )
          .trim()
          .slice(0, 140),
      filename: filename.slice(0, 160),
      url: publicUrl,
      mediaType: detected.kind,
      mimeType,
      fileExt: detected.ext,
      sha256: savedMeta?.sha256,
      altText: String(body.altText || '').trim().slice(0, 220),
      folder: String(
        body.folder || (detected.kind === 'video' ? 'videos' : detected.kind === 'document' ? 'documents' : 'uploads'),
      )
        .trim()
        .slice(0, 60),
      sizeBytes: buffer.length,
      createdAt: new Date().toISOString(),
    };
    db.settings.mediaLibrary = [mediaItem, ...(db.settings.mediaLibrary || [])].slice(0, 1000);
    saveDatabase(db);

    res.status(201).json({url: publicUrl, mediaType: detected.kind, mediaItem});
  });

  // WordPress-Style Media Library DB CRUD + GitHub-Safe Binary Vault (Images, GIF, Videos & Docs synced across SQLite / MySQL / PostgreSQL)
  app.get('/api/admin/media', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    const isInitialEmpty = !db.settings.mediaLibrary || db.settings.mediaLibrary.length === 0;
    const syncRes = syncStoreAssetsToMediaLibrary(db, {includeStoreImages: isInitialEmpty});
    if (isInitialEmpty && syncRes.addedCount > 0) {
      saveDatabase(db);
    }
    const vaultFiles = listUploadedFilesMetaFromSqlite(DATA_DIR);
    const trash = db.settings.mediaTrash || [];
    res.json({
      media: db.settings.mediaLibrary || [],
      trash,
      trashCount: trash.length,
      vaultCount: vaultFiles.length,
      uploadsDir: UPLOADS_DIR,
      uploadsIsInsideRepo: UPLOADS_RESOLUTION.isInsideRepo,
    });
  });

  app.post('/api/admin/media/sync-store', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    const syncRes = syncStoreAssetsToMediaLibrary(db, {includeStoreImages: true});
    saveDatabase(db);
    res.json({
      ok: true,
      addedCount: syncRes.addedCount,
      media: db.settings.mediaLibrary || [],
    });
  });

  app.get('/api/admin/media/duplicates', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    const report = computeMediaDuplicateGroups(db);
    res.json(report);
  });

  app.post('/api/admin/media/bulk-delete', requireAdmin, async (req, res) => {
    const body = req.body as {
      ids?: unknown;
      purgeFiles?: unknown;
      permanent?: unknown;
      remapToUrlById?: Record<string, string>;
    };
    const ids = Array.isArray(body.ids)
      ? body.ids.filter((id): id is string => typeof id === 'string' && Boolean(id.trim()))
      : [];
    if (ids.length === 0) {
      res.status(400).json({error: 'Select at least one media item to delete.'});
      return;
    }
    const db = loadDatabase();
    const idSet = new Set(ids);
    const list = db.settings.mediaLibrary || [];
    const deletedItems = list.filter((m) => idSet.has(m.id));
    if (deletedItems.length === 0) {
      res.status(404).json({error: 'No matching media items found to delete.'});
      return;
    }

    if (body.remapToUrlById && typeof body.remapToUrlById === 'object') {
      for (const item of deletedItems) {
        const replacementUrl = body.remapToUrlById[item.id];
        if (typeof replacementUrl === 'string' && replacementUrl.trim()) {
          remapUrlAcrossStore(db, item.url, replacementUrl.trim());
        }
      }
    }

    const permanent = body.permanent === true;
    const purgedPaths = new Set(
      deletedItems.map((item) => normalizeStoredUploadPath(item.url)).filter(Boolean),
    );
    const remainingIdsToDrop = new Set<string>(ids);
    let movedToTrashCount = 0;
    let purgedFilesCount = 0;
    let totalDiskDeleted = 0;
    let totalCacheDeleted = 0;
    const errors: string[] = [];
    const trashedItems: MediaTrashItem[] = [];

    if (body.purgeFiles !== false) {
      const seenPaths = new Set<string>();
      for (const item of deletedItems) {
        const norm = normalizeStoredUploadPath(item.url);
        if (!norm || seenPaths.has(norm)) continue;
        seenPaths.add(norm);
        if (permanent) {
          const purgeRes = await purgeMediaFileFromServer(db, item.url, true);
          if (purgeRes.purged) purgedFilesCount += 1;
          totalDiskDeleted += purgeRes.diskFilesDeleted;
          totalCacheDeleted += purgeRes.cacheFilesDeleted;
          errors.push(...purgeRes.errors);
        } else {
          try {
            const moveRes = await moveMediaFileToTrash(db, item);
            if (moveRes.trashItem) {
              movedToTrashCount += 1;
              trashedItems.push(moveRes.trashItem);
            } else if (moveRes.purgeResult.errors.length > 0) {
              purgedPaths.delete(norm);
              remainingIdsToDrop.delete(item.id);
            }
            if (moveRes.purgeResult.purged) purgedFilesCount += 1;
            totalDiskDeleted += moveRes.purgeResult.diskFilesDeleted;
            totalCacheDeleted += moveRes.purgeResult.cacheFilesDeleted;
            errors.push(...moveRes.purgeResult.errors);
          } catch (err) {
            purgedPaths.delete(norm);
            remainingIdsToDrop.delete(item.id);
            errors.push(
              `Could not move ${item.filename || item.title} to trash: ${
                err instanceof Error ? err.message : 'unknown error'
              }`,
            );
          }
        }
      }
    }

    db.settings.mediaLibrary = list.filter(
      (m) =>
        !remainingIdsToDrop.has(m.id) &&
        (body.purgeFiles === false || !purgedPaths.has(normalizeStoredUploadPath(m.url))),
    );
    saveDatabase(db);
    const vaultFiles = listUploadedFilesMetaFromSqlite(DATA_DIR);
    const trash = db.settings.mediaTrash || [];
    res.json({
      ok: true,
      deletedCount: deletedItems.length,
      movedToTrashCount,
      trashedItems,
      purgedFilesCount,
      diskFilesDeleted: totalDiskDeleted,
      cacheFilesDeleted: totalCacheDeleted,
      vaultCount: vaultFiles.length,
      trash,
      trashCount: trash.length,
      errors,
      media: db.settings.mediaLibrary,
    });
  });

  app.post('/api/admin/media/restore-from-vault', requireAdmin, async (_req, res) => {
    const ingested = ingestExistingDiskUploadsIntoSqlite(DATA_DIR, [
      UPLOADS_DIR,
      MEDIA_VAULT_DIR,
      LEGACY_UPLOADS_DIR,
    ]);
    const configuredClient = getConfiguredDbClient();
    const rep = loadDbReplicationConfig(DATA_DIR);
    let pulledCount = 0;
    if (configuredClient === 'mysql' || rep.mysql.enabled) {
      const pullRes = await pullUploadedFilesFromTargetEngine(DATA_DIR, 'mysql').catch(() => ({
        pulledCount: 0,
        restoredCount: 0,
      }));
      pulledCount += pullRes.pulledCount;
    }
    if (configuredClient === 'postgres' || rep.postgres.enabled) {
      const pullRes = await pullUploadedFilesFromTargetEngine(DATA_DIR, 'postgres').catch(() => ({
        pulledCount: 0,
        restoredCount: 0,
      }));
      pulledCount += pullRes.pulledCount;
    }
    const restored = restoreAllUploadedFilesToDisk(DATA_DIR, [
      UPLOADS_DIR,
      MEDIA_VAULT_DIR,
      LEGACY_UPLOADS_DIR,
    ]);
    const db = loadDatabase();
    const knownUrls = new Set((db.settings.mediaLibrary || []).map((m) => m.url));
    const vaultFiles = listUploadedFilesMetaFromSqlite(DATA_DIR);
    let addedLibraryEntries = 0;
    for (const vf of vaultFiles) {
      const url = `/uploads/${vf.filename}`;
      if (!knownUrls.has(url)) {
        db.settings.mediaLibrary = [
          {
            id: `media-${crypto.randomUUID().slice(0, 8)}`,
            title: vf.filename,
            filename: vf.filename,
            url,
            mediaType: (vf.mimeType.startsWith('video/') ? 'video' : 'image') as 'image' | 'video',
            mimeType: vf.mimeType,
            folder: 'uploads',
            sizeBytes: vf.sizeBytes,
            createdAt: vf.createdAt || new Date().toISOString(),
          },
          ...(db.settings.mediaLibrary || []),
        ].slice(0, 500);
        knownUrls.add(url);
        addedLibraryEntries += 1;
      }
    }
    if (addedLibraryEntries > 0) {
      saveDatabase(db);
    }
    res.json({
      ok: true,
      ingestedFromDisk: ingested.ingestedCount,
      pulledFromExternalDb: pulledCount,
      restoredToDisk: restored.restoredCount,
      totalVaultFiles: restored.totalCount,
      addedLibraryEntries,
      media: db.settings.mediaLibrary || [],
    });
  });

  app.get('/api/admin/media/export-zip', requireAdmin, async (_req, res) => {
    ingestExistingDiskUploadsIntoSqlite(DATA_DIR, [UPLOADS_DIR, MEDIA_VAULT_DIR, LEGACY_UPLOADS_DIR]);
    const db = loadDatabase();
    const zip = new JSZip();
    const uploadsFolder = zip.folder('uploads')!;
    const added = new Set<string>();

    for (const meta of listUploadedFilesMetaFromSqlite(DATA_DIR)) {
      const rec = getUploadedFileFromSqlite(DATA_DIR, meta.filename);
      if (rec && rec.buffer.length > 0) {
        uploadsFolder.file(rec.filename, rec.buffer);
        added.add(rec.filename);
      }
    }

    for (const dir of [UPLOADS_DIR, MEDIA_VAULT_DIR, LEGACY_UPLOADS_DIR]) {
      if (!fs.existsSync(dir)) continue;
      for (const file of fs.readdirSync(dir)) {
        if (!isSafeStoredFilename(file) || added.has(file)) continue;
        const fullPath = path.resolve(dir, file);
        if (fullPath.startsWith(dir + path.sep) && fs.statSync(fullPath).isFile()) {
          uploadsFolder.file(file, fs.readFileSync(fullPath));
          added.add(file);
        }
      }
    }

    zip.file(
      'media-manifest.json',
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          websiteName: db.settings.websiteName,
          fileCount: added.size,
          mediaLibrary: db.settings.mediaLibrary || [],
        },
        null,
        2,
      ),
    );

    const zipBuffer = await zip.generateAsync({type: 'nodebuffer', compression: 'DEFLATE'});
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="advitya-media-vault-${stamp}.zip"`,
    );
    res.send(zipBuffer);
  });

  app.post('/api/admin/media/import-zip', requireAdmin, async (req, res) => {
    const body = req.body as {dataBase64?: unknown};
    if (typeof body.dataBase64 !== 'string' || !body.dataBase64.trim()) {
      res.status(400).json({error: 'Upload a valid Media Vault .zip backup file.'});
      return;
    }
    try {
      const cleaned = body.dataBase64.replace(/^data:[^;]+;base64,/, '');
      const zipBuf = Buffer.from(cleaned, 'base64');
      if (zipBuf.length === 0 || zipBuf.length > 80 * 1024 * 1024) {
        res.status(400).json({error: 'Media ZIP archive must be between 1 byte and 80 MB.'});
        return;
      }
      const zip = await JSZip.loadAsync(zipBuf);
      const db = loadDatabase();
      let manifestItems: MediaAssetItem[] = [];
      const manifestEntry = zip.file('media-manifest.json');
      if (manifestEntry) {
        try {
          const parsedManifest = JSON.parse(await manifestEntry.async('string')) as {
            mediaLibrary?: MediaAssetItem[];
          };
          if (Array.isArray(parsedManifest.mediaLibrary)) {
            manifestItems = parsedManifest.mediaLibrary;
          }
        } catch {
          // ignore malformed optional manifest
        }
      }

      let importedFiles = 0;
      const importedUrls = new Set<string>();
      for (const [entryPath, zipObj] of Object.entries(zip.files)) {
        if (zipObj.dir) continue;
        const baseName = path.basename(entryPath);
        if (!isSafeStoredFilename(baseName)) continue;
        const fileBuf = await zipObj.async('nodebuffer');
        if (!fileBuf || fileBuf.length === 0 || fileBuf.length > 20 * 1024 * 1024) continue;
        const detected = detectMediaExtension(fileBuf);
        if (!detected) continue;

        writeBufferToAllUploadDirs(baseName, fileBuf);
        const mimeType =
          detected.kind === 'video'
            ? detected.ext === 'webm'
              ? 'video/webm'
              : 'video/mp4'
            : detected.ext === 'png'
              ? 'image/png'
              : detected.ext === 'webp'
                ? 'image/webp'
                : 'image/jpeg';
        saveUploadedFileToSqlite(DATA_DIR, {
          filename: baseName,
          mimeType,
          buffer: fileBuf,
          createdAt: new Date().toISOString(),
        });
        importedUrls.add(`/uploads/${baseName}`);
        importedFiles += 1;
      }

      const existingUrls = new Set((db.settings.mediaLibrary || []).map((m) => m.url));
      const mergedList = [...(db.settings.mediaLibrary || [])];
      for (const item of manifestItems) {
        if (item?.url && !existingUrls.has(item.url)) {
          mergedList.unshift(item);
          existingUrls.add(item.url);
        }
      }
      for (const url of importedUrls) {
        if (!existingUrls.has(url)) {
          const fname = path.basename(url);
          mergedList.unshift({
            id: `media-${crypto.randomUUID().slice(0, 8)}`,
            title: fname,
            filename: fname,
            url,
            mediaType: /\.(mp4|webm)$/i.test(fname) ? 'video' : 'image',
            folder: 'uploads',
            createdAt: new Date().toISOString(),
          });
          existingUrls.add(url);
        }
      }
      db.settings.mediaLibrary = mergedList.slice(0, 500);
      saveDatabase(db);
      res.json({
        ok: true,
        importedFiles,
        totalVaultFiles: listUploadedFilesMetaFromSqlite(DATA_DIR).length,
        media: db.settings.mediaLibrary,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not unpack Media Vault ZIP archive.',
      });
    }
  });

  app.post('/api/admin/media', requireAdmin, (req, res) => {
    const body = req.body as Partial<MediaAssetItem>;
    const url = String(body.url || '').trim();
    if (!url || (!isSafeImageUrl(url) && !isSafeExternalUrl(url))) {
      res.status(400).json({error: 'Enter a valid image or video URL.'});
      return;
    }
    const db = loadDatabase();
    const mediaType: MediaAssetItem['mediaType'] =
      body.mediaType === 'video' ? 'video' : body.mediaType === 'document' ? 'document' : 'image';
    const cls = classifyUrlMediaType(String(body.filename || url));
    const mediaItem: MediaAssetItem = {
      id: `media-${crypto.randomUUID().slice(0, 8)}`,
      title: String(body.title || 'Media Item').trim().slice(0, 140),
      filename: String(body.filename || path.basename(url.split('?')[0]) || '').trim().slice(0, 160),
      url,
      mediaType,
      mimeType: String(body.mimeType || cls.mimeType).slice(0, 120),
      fileExt: cls.fileExt,
      altText: String(body.altText || '').trim().slice(0, 220),
      folder: String(body.folder || 'external').trim().slice(0, 60),
      sizeBytes: typeof body.sizeBytes === 'number' ? body.sizeBytes : undefined,
      createdAt: new Date().toISOString(),
    };
    db.settings.mediaLibrary = [mediaItem, ...(db.settings.mediaLibrary || [])].slice(0, 1000);
    saveDatabase(db);
    res.status(201).json({mediaItem, media: db.settings.mediaLibrary});
  });

  app.patch('/api/admin/media/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const list = db.settings.mediaLibrary || [];
    const target = list.find((m) => m.id === req.params.id);
    if (!target) {
      res.status(404).json({error: 'Media item not found.'});
      return;
    }
    const body = req.body as Partial<MediaAssetItem>;
    if (typeof body.title === 'string' && body.title.trim()) target.title = body.title.trim().slice(0, 140);
    if (typeof body.altText === 'string') target.altText = body.altText.trim().slice(0, 220);
    if (typeof body.folder === 'string' && body.folder.trim()) target.folder = body.folder.trim().slice(0, 60);
    saveDatabase(db);
    res.json({mediaItem: target, media: db.settings.mediaLibrary});
  });

  app.post('/api/admin/media/:id/replace', requireAdmin, async (req, res) => {
    const body = req.body as {
      dataBase64?: unknown;
      filename?: unknown;
      title?: unknown;
      altText?: unknown;
    };
    if (typeof body.dataBase64 !== 'string' || !body.dataBase64) {
      res.status(400).json({error: 'No replacement media data provided.'});
      return;
    }
    const db = loadDatabase();
    const list = db.settings.mediaLibrary || [];
    const target = list.find((m) => m.id === req.params.id);
    if (!target) {
      res.status(404).json({error: 'Media item not found.'});
      return;
    }
    const cleaned = body.dataBase64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleaned, 'base64');
    if (buffer.length === 0 || buffer.length > 20 * 1024 * 1024) {
      res.status(400).json({error: 'Replacement media must be smaller than 20 MB.'});
      return;
    }
    const rawOriginalFilename = String(body.filename || target.filename || '').trim();
    const detected = detectMediaExtension(buffer, rawOriginalFilename);
    if (!detected) {
      res.status(400).json({
        error:
          'Supported formats: PNG, JPEG, WebP, GIF, SVG images, MP4 / WebM videos, and PDF, DOC, DOCX, XLS, XLSX, CSV, TXT documents.',
      });
      return;
    }
    if (detected.kind === 'image' && buffer.length > 10 * 1024 * 1024) {
      res.status(400).json({error: 'Images / GIFs must be smaller than 10 MB.'});
      return;
    }

    const oldUrl = target.url;
    const oldCleanPath = normalizeStoredUploadPath(oldUrl);
    // Physically purge the old file from disk, SQLite vault, img-cache & external DBs first
    await purgeMediaFileFromServer(db, oldUrl, true);

    const newFilename = resolveUniqueUploadFilename(rawOriginalFilename, detected.ext);
    const targetPath = path.resolve(UPLOADS_DIR, newFilename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({error: 'Invalid upload path.'});
      return;
    }
    writeBufferToAllUploadDirs(newFilename, buffer);
    const nowIso = new Date().toISOString();
    const savedMeta = saveUploadedFileToSqlite(DATA_DIR, {
      filename: newFilename,
      mimeType: detected.mimeType,
      buffer,
      createdAt: nowIso,
    });
    const versionTag = Date.now().toString(36);
    const newUrl = `/uploads/${newFilename}?v=${versionTag}`;
    purgeCachedVariantsForSource(DATA_DIR, `/uploads/${newFilename}`);

    // Remap every product, gallery, category, banner, and CMS entry pointing to the old URL
    if (oldCleanPath) {
      remapUrlAcrossStore(db, oldUrl, newUrl);
      if (oldCleanPath !== oldUrl) {
        remapUrlAcrossStore(db, oldCleanPath, newUrl);
      }
    }

    target.url = newUrl;
    target.filename = newFilename.slice(0, 160);
    target.mediaType = detected.kind;
    target.mimeType = detected.mimeType;
    target.fileExt = detected.ext;
    target.sha256 = savedMeta?.sha256;
    target.sizeBytes = buffer.length;
    target.createdAt = nowIso;
    if (typeof body.title === 'string' && body.title.trim()) {
      target.title = body.title.trim().slice(0, 140);
    }
    if (typeof body.altText === 'string') {
      target.altText = body.altText.trim().slice(0, 220);
    }
    saveDatabase(db);

    res.json({
      ok: true,
      oldUrl,
      newUrl,
      mediaItem: target,
      media: db.settings.mediaLibrary,
    });
  });

  // Convert standard uploaded image into a real seamless 360-degree wrapped panoramic WebP (keeping original untouched for restore)
  app.post('/api/admin/media/:id/convert-360', requireAdmin, async (req, res) => {
    const db = loadDatabase();
    const list = db.settings.mediaLibrary || [];
    const target = list.find((m) => m.id === req.params.id);
    if (!target) {
      res.status(404).json({error: 'Media item not found.'});
      return;
    }
    if (target.mediaType !== 'image') {
      res.status(400).json({error: 'Only standard images can be converted to 360° panoramas.'});
      return;
    }
    const body = (req.body || {}) as {mode?: Media360Mode; autoRotateDirection?: string};
    const mode: Media360Mode =
      body.mode === 'equirectangular' || body.mode === 'turntable' ? body.mode : 'cylindrical';

    const sourceUrl = target.originalImageUrl || target.url;
    const cleanRel = normalizeStoredUploadPath(sourceUrl);
    if (!cleanRel) {
      res.status(400).json({error: 'Cannot convert external URL — please upload the image to Media Library first.'});
      return;
    }
    const filenameOnly = path.basename(cleanRel);
    let sourceBuf: Buffer | null = null;
    for (const dir of [UPLOADS_DIR, MEDIA_VAULT_DIR, LEGACY_UPLOADS_DIR]) {
      const candidate = path.resolve(dir, filenameOnly);
      if (candidate.startsWith(dir + path.sep) && fs.existsSync(candidate)) {
        sourceBuf = fs.readFileSync(candidate);
        break;
      }
    }
    if (!sourceBuf) {
      const rec = getUploadedFileFromSqlite(DATA_DIR, filenameOnly);
      if (rec?.buffer) sourceBuf = rec.buffer;
    }
    if (!sourceBuf || sourceBuf.length === 0) {
      res.status(404).json({error: 'Original image file not found on server or SQLite vault.'});
      return;
    }

    try {
      const converted = await generateSeamless360ImageBuffer(sourceBuf, mode);
      const baseName = path.parse(target.originalFilename || target.filename).name;
      const newFilename = resolveUniqueUploadFilename(`${baseName}-360${converted.ext}`, converted.ext);
      writeBufferToAllUploadDirs(newFilename, converted.buffer);
      const nowIso = new Date().toISOString();
      const savedMeta = saveUploadedFileToSqlite(DATA_DIR, {
        filename: newFilename,
        mimeType: converted.mimeType,
        buffer: converted.buffer,
        createdAt: nowIso,
      });
      const prevUrl = target.url;
      if (!target.originalImageUrl) {
        target.originalImageUrl = prevUrl;
        target.originalFilename = target.filename;
      }
      const newUrl = `/uploads/${newFilename}?v=${Date.now().toString(36)}`;
      // Remap references cleanly so existing product/banner slots receive the new 360 asset
      if (prevUrl && prevUrl !== newUrl) {
        remapUrlAcrossStore(db, prevUrl, newUrl);
      }
      target.url = newUrl;
      target.filename = newFilename;
      target.mimeType = converted.mimeType;
      target.fileExt = converted.ext;
      target.sha256 = savedMeta?.sha256;
      target.sizeBytes = converted.buffer.length;
      target.is360 = true;
      target.imageMotion = sanitizeImageMotion({
        ...(target.imageMotion || {}),
        is360: true,
        media360Mode: mode,
        originalImageUrl: target.originalImageUrl,
        converted360Url: newUrl,
        autoRotateDirection:
          body.autoRotateDirection === 'right-to-left'
            ? 'right-to-left'
            : body.autoRotateDirection === 'none'
              ? 'none'
              : 'left-to-right',
      });
      saveDatabase(db);
      res.json({
        ok: true,
        mediaItem: target,
        media: db.settings.mediaLibrary,
        message: `Converted "${target.title}" into a seamless 360° panoramic image (${converted.width}×${converted.height}).`,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to convert image to 360°.',
      });
    }
  });

  // Restore a 360-converted media item back to its untouched original standard image
  app.post('/api/admin/media/:id/restore-normal', requireAdmin, async (req, res) => {
    const db = loadDatabase();
    const list = db.settings.mediaLibrary || [];
    const target = list.find((m) => m.id === req.params.id);
    if (!target) {
      res.status(404).json({error: 'Media item not found.'});
      return;
    }
    if (!target.originalImageUrl) {
      target.is360 = false;
      target.imageMotion = sanitizeImageMotion({
        ...(target.imageMotion || {}),
        is360: false,
        converted360Url: undefined,
        autoRotateDirection: 'none',
      });
      saveDatabase(db);
      res.json({ok: true, mediaItem: target, media: db.settings.mediaLibrary, message: 'Restored to standard display mode.'});
      return;
    }

    const generated360Url = target.url;
    const restoredUrl = target.originalImageUrl;
    const restoredFilename = target.originalFilename || path.basename(restoredUrl.split('?')[0]);

    if (generated360Url !== restoredUrl) {
      remapUrlAcrossStore(db, generated360Url, restoredUrl);
      await purgeMediaFileFromServer(db, generated360Url, true).catch(() => {});
    }
    target.url = restoredUrl;
    target.filename = restoredFilename;
    target.is360 = false;
    target.imageMotion = sanitizeImageMotion({
      ...(target.imageMotion || {}),
      is360: false,
      converted360Url: undefined,
      autoRotateDirection: 'none',
    });
    saveDatabase(db);
    res.json({
      ok: true,
      mediaItem: target,
      media: db.settings.mediaLibrary,
      message: `Restored "${target.title}" to its original standard image.`,
    });
  });

  // Update motion/rotation/hover settings on a media library item
  app.put('/api/admin/media/:id/motion', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const target = (db.settings.mediaLibrary || []).find((m) => m.id === req.params.id);
    if (!target) {
      res.status(404).json({error: 'Media item not found.'});
      return;
    }
    const nextMotion = sanitizeImageMotion((req.body || {}) as Partial<ImageMotionConfig>);
    target.imageMotion = nextMotion;
    target.is360 = Boolean(nextMotion.is360);
    saveDatabase(db);
    res.json({ok: true, mediaItem: target, media: db.settings.mediaLibrary});
  });

  app.delete('/api/admin/media/:id', requireAdmin, async (req, res) => {
    const db = loadDatabase();
    const target = (db.settings.mediaLibrary || []).find((m) => m.id === req.params.id);
    if (!target) {
      res.status(404).json({error: 'Media item not found.'});
      return;
    }
    const keepFile = String(req.query.keepFile || '').toLowerCase() === 'true';
    const permanent = String(req.query.permanent || '').toLowerCase() === 'true';
    const normalizedTargetUrl = normalizeStoredUploadPath(target.url);
    const stillReferencedCount = countStoreReferencesForUrl(db, target.url);
    const isExternalUrl =
      !normalizedTargetUrl.startsWith('/uploads/') &&
      !normalizedTargetUrl.startsWith('/src/assets/images/');

    let trashItem: MediaTrashItem | null = null;
    let movedToTrash = false;
    let purgeResult: MediaPurgeResult = {
      purged: false,
      diskFilesDeleted: 0,
      sqliteDeleted: false,
      cacheFilesDeleted: 0,
      externalDbDeleted: 0,
      stillReferenced: stillReferencedCount > 0,
      errors: [],
    };

    if (!keepFile && !isExternalUrl) {
      if (permanent) {
        purgeResult = await purgeMediaFileFromServer(db, target.url, true);
      } else {
        try {
          const moveRes = await moveMediaFileToTrash(db, target);
          trashItem = moveRes.trashItem;
          movedToTrash = Boolean(trashItem);
          purgeResult = moveRes.purgeResult;
        } catch (err) {
          res.status(500).json({
            error: `Could not move file to trash: ${
              err instanceof Error ? err.message : 'unknown error'
            }`,
          });
          return;
        }
      }
    }

    // Only drop library record if we didn't fail to purge an active copy while moving to trash
    if (keepFile || permanent || isExternalUrl || movedToTrash || purgeResult.errors.length === 0) {
      db.settings.mediaLibrary = (db.settings.mediaLibrary || []).filter(
        (m) =>
          m.id !== req.params.id &&
          (keepFile || !normalizedTargetUrl || normalizeStoredUploadPath(m.url) !== normalizedTargetUrl),
      );
    }

    saveDatabase(db);
    const vaultFiles = listUploadedFilesMetaFromSqlite(DATA_DIR);
    const trash = db.settings.mediaTrash || [];

    let message = '';
    if (keepFile) {
      message = `Removed "${target.title || target.filename}" from Media Library list (server file kept).`;
    } else if (isExternalUrl) {
      message = `Removed external URL "${target.title || target.filename}" from Media Library.`;
    } else if (purgeResult.errors.length > 0 && !movedToTrash) {
      message = `Could not fully remove "${target.title || target.filename}": ${purgeResult.errors.join('; ')}`;
    } else if (movedToTrash && trashItem) {
      const refNote =
        stillReferencedCount > 0
          ? ` Note: ${stillReferencedCount} product/banner slot(s) still point to this URL.`
          : '';
      message = `Moved "${target.filename || target.title}" to Trash as "${trashItem.trashFilename}". Active server copy removed (${purgeResult.diskFilesDeleted} disk copy, ${purgeResult.cacheFilesDeleted} cached variant(s)).${refNote}`;
    } else if (permanent && purgeResult.purged) {
      message = `Permanently deleted "${target.title || target.filename}" with zero trace (${purgeResult.diskFilesDeleted} disk file(s), ${purgeResult.cacheFilesDeleted} cached variant(s)).`;
    } else {
      message = `Removed "${target.title || target.filename}" from Media Library (no active file copy remained on server).`;
    }

    res.json({
      deleted: true,
      movedToTrash,
      trashItem,
      purgedFile: purgeResult.purged,
      diskFilesDeleted: purgeResult.diskFilesDeleted,
      sqliteDeleted: purgeResult.sqliteDeleted,
      cacheFilesDeleted: purgeResult.cacheFilesDeleted,
      externalDbDeleted: purgeResult.externalDbDeleted,
      stillReferencedCount,
      errors: purgeResult.errors,
      vaultCount: vaultFiles.length,
      trash,
      trashCount: trash.length,
      message,
      media: db.settings.mediaLibrary,
    });
  });

  // Media Trash Folder Management (Non-public data/trash/ — admin auth required)
  app.get('/api/admin/media/trash', requireAdmin, (_req, res) => {
    ensureDirs();
    const db = loadDatabase();
    const trash = db.settings.mediaTrash || [];
    const vaultFiles = listUploadedFilesMetaFromSqlite(DATA_DIR);
    res.json({
      trash,
      trashCount: trash.length,
      trashDir: TRASH_DIR,
      vaultCount: vaultFiles.length,
    });
  });

  app.get('/api/admin/media/trash/:id/preview', requireAdmin, (req, res) => {
    ensureDirs();
    const db = loadDatabase();
    const trashItem = (db.settings.mediaTrash || []).find((t) => t.id === req.params.id);
    if (!trashItem) {
      res.status(404).json({error: 'Trashed item not found.'});
      return;
    }
    const safeTrashName = path.basename(trashItem.trashFilename);
    if (!safeTrashName || !isSafeStoredFilename(safeTrashName)) {
      res.status(400).json({error: 'Invalid trash filename.'});
      return;
    }
    const resolved = path.resolve(TRASH_DIR, safeTrashName);
    if (!resolved.startsWith(TRASH_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({error: 'Trashed file is missing from server.'});
      return;
    }
    const cls = classifyUrlMediaType(trashItem.originalFilename || safeTrashName);
    res.setHeader('Content-Type', trashItem.mimeType || cls.mimeType || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolved);
  });

  app.post('/api/admin/media/trash/:id/restore', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const trashItem = (db.settings.mediaTrash || []).find((t) => t.id === req.params.id);
    if (!trashItem) {
      res.status(404).json({error: 'Trashed item not found.'});
      return;
    }
    const body = (req.body || {}) as {overwrite?: unknown};
    const overwrite = body.overwrite === true || String(req.query.overwrite || '').toLowerCase() === 'true';
    const restoreRes = restoreTrashItemToActiveStorage(db, trashItem, overwrite);
    if (!restoreRes.ok) {
      res.status(restoreRes.status).json({
        error: restoreRes.error,
        conflict: Boolean(restoreRes.conflict),
        existingUrl: restoreRes.existingUrl,
      });
      return;
    }
    saveDatabase(db);
    const vaultFiles = listUploadedFilesMetaFromSqlite(DATA_DIR);
    const trash = db.settings.mediaTrash || [];
    res.json({
      ok: true,
      restoredItem: restoreRes.restoredItem,
      media: db.settings.mediaLibrary || [],
      trash,
      trashCount: trash.length,
      vaultCount: vaultFiles.length,
      message: restoreRes.message,
    });
  });

  app.delete('/api/admin/media/trash/:id', requireAdmin, async (req, res) => {
    const db = loadDatabase();
    const trashItem = (db.settings.mediaTrash || []).find((t) => t.id === req.params.id);
    if (!trashItem) {
      res.status(404).json({error: 'Trashed item not found.'});
      return;
    }
    const delRes = await permanentlyDeleteTrashItem(db, trashItem);
    db.settings.mediaTrash = (db.settings.mediaTrash || []).filter((t) => t.id !== trashItem.id);
    saveDatabase(db);
    const vaultFiles = listUploadedFilesMetaFromSqlite(DATA_DIR);
    const trash = db.settings.mediaTrash || [];
    res.json({
      ok: true,
      permanentlyDeleted: true,
      trashFileDeleted: delRes.trashFileDeleted,
      diskFilesDeleted: delRes.residualResult.diskFilesDeleted,
      cacheFilesDeleted: delRes.residualResult.cacheFilesDeleted,
      sqliteDeleted: delRes.residualResult.sqliteDeleted,
      externalDbDeleted: delRes.residualResult.externalDbDeleted,
      errors: delRes.errors,
      trash,
      trashCount: trash.length,
      vaultCount: vaultFiles.length,
      message:
        delRes.errors.length > 0
          ? `Deleted "${trashItem.trashFilename}" with warnings: ${delRes.errors.join('; ')}`
          : `Permanently deleted "${trashItem.trashFilename}" — zero trace left on server or database.`,
    });
  });

  app.post('/api/admin/media/trash/empty', requireAdmin, async (_req, res) => {
    ensureDirs();
    const db = loadDatabase();
    const items = [...(db.settings.mediaTrash || [])];
    let deletedCount = 0;
    const errors: string[] = [];

    for (const item of items) {
      const delRes = await permanentlyDeleteTrashItem(db, item);
      if (delRes.trashFileDeleted || delRes.residualResult.purged || delRes.errors.length === 0) {
        deletedCount += 1;
      }
      errors.push(...delRes.errors);
    }

    // Also sweep any orphaned leftover files sitting directly inside data/trash/
    if (fs.existsSync(TRASH_DIR)) {
      try {
        for (const entry of fs.readdirSync(TRASH_DIR)) {
          const full = path.resolve(TRASH_DIR, entry);
          if (!full.startsWith(TRASH_DIR + path.sep)) continue;
          try {
            if (fs.statSync(full).isFile()) {
              fs.unlinkSync(full);
            }
          } catch (err) {
            errors.push(
              `Could not remove orphan ${entry}: ${err instanceof Error ? err.message : 'permission denied'}`,
            );
          }
        }
      } catch (err) {
        errors.push(`Could not scan trash folder: ${err instanceof Error ? err.message : 'error'}`);
      }
    }

    db.settings.mediaTrash = [];
    saveDatabase(db);
    const vaultFiles = listUploadedFilesMetaFromSqlite(DATA_DIR);
    res.json({
      ok: true,
      deletedCount,
      errors,
      trash: [],
      trashCount: 0,
      vaultCount: vaultFiles.length,
      message:
        errors.length > 0
          ? `Emptied Trash (${deletedCount} item(s)) with warnings: ${errors.join('; ')}`
          : `Trash emptied — permanently deleted ${deletedCount} file(s) with zero trace remaining.`,
    });
  });

  // Admin Products CRUD
  app.get('/api/admin/products', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({products: db.products});
  });

  app.post('/api/admin/products', requireRoles('super_admin', 'catalog_manager'), (req, res) => {
    const body = req.body as Record<string, unknown>;
    const name = String(body.name || '').trim();
    const category = String(body.category || 'Rudraksha').trim() || 'Rudraksha';
    const sku = String(body.sku || `ADV-${Date.now().toString().slice(-5)}`).trim();
    const regularPrice = Math.max(1, Number(body.regularPrice || 0));
    const salePrice = Math.max(1, Number(body.salePrice || regularPrice));
    const stock = Math.max(0, Math.floor(Number(body.stock ?? 10)));
    const imageUrl = String(body.imageUrl || '').trim();

    if (!name) {
      res.status(400).json({error: 'Product name is required.'});
      return;
    }
    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({error: 'Please upload a product picture or select a valid image.'});
      return;
    }

    const db = loadDatabase();
    const requestedSlugRaw = String(body.slug || '').trim() || name;
    const normalizedRequested = sanitizeSlug(requestedSlugRaw).replace(/^-+|-+$/g, '');
    const slug = resolveUniqueProductSlug(db.products, requestedSlugRaw);
    const duplicateNameCount = db.products.filter(
      (p) => p.name.trim().toLowerCase() === name.toLowerCase(),
    ).length;

    const galleryInput = Array.isArray(body.galleryUrls)
      ? body.galleryUrls.map((u) => String(u).trim()).filter((u) => isSafeImageUrl(u))
      : [];
    const galleryUrls = [imageUrl, ...galleryInput.filter((u) => u !== imageUrl)].slice(0, 8);

    const now = new Date().toISOString();
    const newProduct: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      name,
      slug,
      customPermalink: sanitizeCustomPermalink(body.customPermalink),
      sku,
      category,
      productType: (body.productType as Product['productType']) || 'simple',
      tags: Array.isArray(body.tags) ? body.tags.map((t) => String(t).trim()).filter(Boolean) : [],
      attributes: parseAttributes(body.attributes),
      groupedProductIds: Array.isArray(body.groupedProductIds)
        ? body.groupedProductIds.map(String)
        : [],
      externalUrl: body.externalUrl ? String(body.externalUrl).trim() : '',
      externalButtonText: body.externalButtonText ? String(body.externalButtonText).trim() : '',
      digitalFileUrl: body.digitalFileUrl ? String(body.digitalFileUrl).trim() : '',
      downloadLimit: body.downloadLimit !== undefined ? Number(body.downloadLimit) : 3,
      downloadExpiryDays: body.downloadExpiryDays !== undefined ? Number(body.downloadExpiryDays) : 30,
      regularPrice,
      salePrice,
      stock,
      lowStockThreshold: body.lowStockThreshold !== undefined ? Number(body.lowStockThreshold) : 5,
      outOfStockThreshold: body.outOfStockThreshold !== undefined ? Number(body.outOfStockThreshold) : 0,
      backorderMode: (body.backorderMode as Product['backorderMode']) || 'deny',
      weightKg: body.weightKg !== undefined ? Math.max(0.01, Number(body.weightKg)) : 0.35,
      shippingClass: body.shippingClass ? String(body.shippingClass).trim() : '',
      taxClass: body.taxClass ? String(body.taxClass).trim() : 'standard',
      taxMode: isValidTaxMode(body.taxMode) ? body.taxMode : 'inclusive',
      upsellProductIds: Array.isArray(body.upsellProductIds) ? body.upsellProductIds.map(String) : [],
      crossSellProductIds: Array.isArray(body.crossSellProductIds)
        ? body.crossSellProductIds.map(String)
        : [],
      seoMetaTitle: body.seoMetaTitle ? String(body.seoMetaTitle).trim() : '',
      seoMetaDescription: body.seoMetaDescription ? String(body.seoMetaDescription).trim() : '',
      seoFocusKeyword: body.seoFocusKeyword ? String(body.seoFocusKeyword).trim() : '',
      origin: String(body.origin || 'Himalayan Nepal').trim(),
      weightOrSize: String(body.weightOrSize || 'Standard').trim(),
      badge: String(body.badge || 'Authentic').trim(),
      shortDescription: String(body.shortDescription || '').trim() || name,
      description: String(body.description || '').trim() || String(body.shortDescription || name),
      ritualNote:
        String(body.ritualNote || '').trim() ||
        'Cleanse gently with pure water before keeping on your altar.',
      imageUrl,
      imageMotion: body.imageMotion ? sanitizeImageMotion(body.imageMotion as Partial<ImageMotionConfig>) : undefined,
      galleryUrls,
      floatingIcons: parseFloatingIcons(body.floatingIcons),
      variants: parseVariants(body.variants),
      prepaidBonusEligible: false,
      productOffers: parseProductOffers(body.productOffers, db.products),
      featured: Boolean(body.featured),
      countdownEnabled: Boolean(body.countdownEnabled),
      countdownLabel: String(body.countdownLabel || 'Sacred Offer Ends In').trim().slice(0, 80),
      countdownEndsAt: body.countdownEndsAt ? String(body.countdownEndsAt).trim() : '',
      shiprocketSync:
        body.shiprocketSync && typeof body.shiprocketSync === 'object'
          ? (body.shiprocketSync as Product['shiprocketSync'])
          : {
              enabled: true,
              hsnCode: '71179090',
              lengthCm: db.settings.shiprocket.defaultLengthCm ?? 15,
              breadthCm: db.settings.shiprocket.defaultBreadthCm ?? 12,
              heightCm: db.settings.shiprocket.defaultHeightCm ?? 8,
              syncStatus: 'not_synced',
            },
      sizeChart: parseSizeChart(body.sizeChart),
      sizeChartId: body.sizeChartId ? String(body.sizeChartId).trim().slice(0, 80) : undefined,
      specTemplateId: body.specTemplateId ? String(body.specTemplateId).trim().slice(0, 80) : undefined,
      customSpecs: parseCustomSpecs(body.customSpecs),
      customTabs: parseCustomTabs(body.customTabs),
      productTabsConfig: parseProductTabsConfig(body.productTabsConfig),
      showAddToCartOverride:
        body.showAddToCartOverride === 'show' || body.showAddToCartOverride === 'hide'
          ? (body.showAddToCartOverride as ProductCtaOverride)
          : 'inherit',
      showBuyNowOverride:
        body.showBuyNowOverride === 'show' || body.showBuyNowOverride === 'hide'
          ? (body.showBuyNowOverride as ProductCtaOverride)
          : 'inherit',
      productPageStyleId:
        Number(body.productPageStyleId) >= 1 && Number(body.productPageStyleId) <= 100
          ? Number(body.productPageStyleId)
          : undefined,
      productReviewStyleId:
        Number(body.productReviewStyleId) >= 1 && Number(body.productReviewStyleId) <= 100
          ? Number(body.productReviewStyleId)
          : undefined,
      productDescriptionStyleId:
        Number(body.productDescriptionStyleId) >= 1 && Number(body.productDescriptionStyleId) <= 100
          ? Number(body.productDescriptionStyleId)
          : undefined,
      sharedMasterProductId: body.sharedMasterProductId
        ? String(body.sharedMasterProductId).trim().slice(0, 80)
        : undefined,
      status: (body.status === 'draft' ? 'draft' : 'published') as ProductStatus,
      createdAt: now,
      updatedAt: now,
    };

    db.products.unshift(newProduct);
    saveDatabase(db);
    void triggerWebhooks(db, 'product.updated', newProduct);
    if (newProduct.status === 'published' && db.settings.seo?.autoSubmitNewLinks !== false) {
      const base = (db.settings.siteUrl || getBaseAppUrl()).replace(/\/+$/, '');
      const urlPath = newProduct.customPermalink
        ? `/${newProduct.customPermalink.replace(/^\/+/, '')}`
        : `/product/${newProduct.slug}`;
      void submitUrlsToSearchEngines(DATA_DIR, db, [urlPath], 'new', base).catch(() => {});
    }
    res.status(201).json({
      product: newProduct,
      slugAdjusted: slug !== normalizedRequested,
      duplicateNameCount,
    });
  });

  app.put('/api/admin/products/:id', requireRoles('super_admin', 'catalog_manager'), (req, res) => {
    const db = loadDatabase();
    const index = db.products.findIndex((p) => p.id === req.params.id);
    if (index === -1) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }
    const existing = db.products[index];
    const body = req.body as Record<string, unknown>;
    const name = String(body.name ?? existing.name).trim();
    const imageUrl = String(body.imageUrl ?? existing.imageUrl).trim();
    if (!name) {
      res.status(400).json({error: 'Product name is required.'});
      return;
    }
    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({error: 'Invalid product image URL.'});
      return;
    }

    const regularPrice = Math.max(1, Number(body.regularPrice ?? existing.regularPrice));
    const salePrice = Math.max(1, Number(body.salePrice ?? existing.salePrice));
    const stock = Math.max(0, Math.floor(Number(body.stock ?? existing.stock)));
    const galleryInput = Array.isArray(body.galleryUrls)
      ? body.galleryUrls.map((u) => String(u).trim()).filter((u) => isSafeImageUrl(u))
      : existing.galleryUrls;
    const galleryUrls = [imageUrl, ...galleryInput.filter((u) => u !== imageUrl)].slice(0, 8);

    const requestedSlugRaw =
      typeof body.slug === 'string' && body.slug.trim()
        ? body.slug.trim()
        : body.slug !== undefined
          ? name
          : existing.slug || name;
    const normalizedRequested = sanitizeSlug(requestedSlugRaw).replace(/^-+|-+$/g, '');
    const finalSlug = resolveUniqueProductSlug(db.products, requestedSlugRaw, existing.id);
    const duplicateNameCount = db.products.filter(
      (p) => p.id !== existing.id && p.name.trim().toLowerCase() === name.toLowerCase(),
    ).length;

    const updated: Product = {
      ...existing,
      name,
      slug: finalSlug,
      customPermalink:
        body.customPermalink !== undefined
          ? sanitizeCustomPermalink(body.customPermalink)
          : existing.customPermalink,
      sku: String(body.sku ?? existing.sku).trim(),
      category: String(body.category ?? existing.category).trim(),
      productType: (body.productType as Product['productType']) ?? existing.productType ?? 'simple',
      tags: Array.isArray(body.tags)
        ? body.tags.map((t) => String(t).trim()).filter(Boolean)
        : existing.tags || [],
      attributes: Array.isArray(body.attributes)
        ? parseAttributes(body.attributes)
        : existing.attributes || [],
      groupedProductIds: Array.isArray(body.groupedProductIds)
        ? body.groupedProductIds.map(String)
        : existing.groupedProductIds || [],
      externalUrl:
        body.externalUrl !== undefined ? String(body.externalUrl).trim() : existing.externalUrl || '',
      externalButtonText:
        body.externalButtonText !== undefined
          ? String(body.externalButtonText).trim()
          : existing.externalButtonText || '',
      digitalFileUrl:
        body.digitalFileUrl !== undefined
          ? String(body.digitalFileUrl).trim()
          : existing.digitalFileUrl || '',
      downloadLimit:
        body.downloadLimit !== undefined ? Number(body.downloadLimit) : existing.downloadLimit ?? 3,
      downloadExpiryDays:
        body.downloadExpiryDays !== undefined
          ? Number(body.downloadExpiryDays)
          : existing.downloadExpiryDays ?? 30,
      regularPrice,
      salePrice,
      stock,
      lowStockThreshold:
        body.lowStockThreshold !== undefined
          ? Number(body.lowStockThreshold)
          : existing.lowStockThreshold ?? 5,
      outOfStockThreshold:
        body.outOfStockThreshold !== undefined
          ? Number(body.outOfStockThreshold)
          : existing.outOfStockThreshold ?? 0,
      backorderMode:
        (body.backorderMode as Product['backorderMode']) ?? existing.backorderMode ?? 'deny',
      weightKg:
        body.weightKg !== undefined
          ? Math.max(0.01, Number(body.weightKg))
          : existing.weightKg ?? 0.35,
      shippingClass:
        body.shippingClass !== undefined
          ? String(body.shippingClass).trim()
          : existing.shippingClass || '',
      taxClass:
        body.taxClass !== undefined ? String(body.taxClass).trim() : existing.taxClass || 'standard',
      taxMode: isValidTaxMode(body.taxMode)
        ? body.taxMode
        : existing.taxMode || 'inclusive',
      upsellProductIds: Array.isArray(body.upsellProductIds)
        ? body.upsellProductIds.map(String)
        : existing.upsellProductIds || [],
      crossSellProductIds: Array.isArray(body.crossSellProductIds)
        ? body.crossSellProductIds.map(String)
        : existing.crossSellProductIds || [],
      seoMetaTitle:
        body.seoMetaTitle !== undefined
          ? String(body.seoMetaTitle).trim()
          : existing.seoMetaTitle || '',
      seoMetaDescription:
        body.seoMetaDescription !== undefined
          ? String(body.seoMetaDescription).trim()
          : existing.seoMetaDescription || '',
      seoFocusKeyword:
        body.seoFocusKeyword !== undefined
          ? String(body.seoFocusKeyword).trim()
          : existing.seoFocusKeyword || '',
      origin: String(body.origin ?? existing.origin).trim(),
      weightOrSize: String(body.weightOrSize ?? existing.weightOrSize).trim(),
      badge: String(body.badge ?? existing.badge).trim(),
      shortDescription: String(body.shortDescription ?? existing.shortDescription).trim(),
      description: String(body.description ?? existing.description).trim(),
      ritualNote: String(body.ritualNote ?? existing.ritualNote).trim(),
      imageUrl,
      galleryUrls,
      variants: body.variants ? parseVariants(body.variants) : existing.variants,
      prepaidBonusEligible: false,
      productOffers:
        body.productOffers !== undefined
          ? parseProductOffers(body.productOffers, db.products, existing.id)
          : existing.productOffers || [],
      featured: typeof body.featured === 'boolean' ? body.featured : existing.featured,
      countdownEnabled:
        typeof body.countdownEnabled === 'boolean'
          ? body.countdownEnabled
          : Boolean(existing.countdownEnabled),
      countdownLabel:
        typeof body.countdownLabel === 'string'
          ? body.countdownLabel.trim().slice(0, 80)
          : existing.countdownLabel || 'Sacred Offer Ends In',
      countdownEndsAt:
        typeof body.countdownEndsAt === 'string'
          ? body.countdownEndsAt.trim()
          : existing.countdownEndsAt || '',
      shiprocketSync:
        body.shiprocketSync && typeof body.shiprocketSync === 'object'
          ? (body.shiprocketSync as Product['shiprocketSync'])
          : existing.shiprocketSync,
      sizeChart:
        body.sizeChart !== undefined
          ? parseSizeChart(body.sizeChart)
          : existing.sizeChart,
      sizeChartId:
        body.sizeChartId !== undefined
          ? String(body.sizeChartId || '').trim().slice(0, 80) || undefined
          : existing.sizeChartId,
      specTemplateId:
        body.specTemplateId !== undefined
          ? String(body.specTemplateId || '').trim().slice(0, 80) || undefined
          : existing.specTemplateId,
      customSpecs:
        body.customSpecs !== undefined
          ? parseCustomSpecs(body.customSpecs)
          : existing.customSpecs || [],
      customTabs:
        body.customTabs !== undefined
          ? parseCustomTabs(body.customTabs)
          : existing.customTabs || [],
      productTabsConfig:
        body.productTabsConfig !== undefined
          ? parseProductTabsConfig(body.productTabsConfig)
          : existing.productTabsConfig,
      floatingIcons:
        body.floatingIcons !== undefined
          ? parseFloatingIcons(body.floatingIcons)
          : existing.floatingIcons,
      imageMotion:
        body.imageMotion !== undefined
          ? sanitizeImageMotion(body.imageMotion as Partial<ImageMotionConfig>)
          : existing.imageMotion,
      showAddToCartOverride:
        body.showAddToCartOverride === 'inherit' ||
        body.showAddToCartOverride === 'show' ||
        body.showAddToCartOverride === 'hide'
          ? (body.showAddToCartOverride as ProductCtaOverride)
          : existing.showAddToCartOverride || 'inherit',
      showBuyNowOverride:
        body.showBuyNowOverride === 'inherit' ||
        body.showBuyNowOverride === 'show' ||
        body.showBuyNowOverride === 'hide'
          ? (body.showBuyNowOverride as ProductCtaOverride)
          : existing.showBuyNowOverride || 'inherit',
      productPageStyleId:
        body.productPageStyleId !== undefined
          ? Number(body.productPageStyleId) >= 1 && Number(body.productPageStyleId) <= 100
            ? Number(body.productPageStyleId)
            : undefined
          : existing.productPageStyleId,
      productReviewStyleId:
        body.productReviewStyleId !== undefined
          ? Number(body.productReviewStyleId) >= 1 && Number(body.productReviewStyleId) <= 100
            ? Number(body.productReviewStyleId)
            : undefined
          : existing.productReviewStyleId,
      productDescriptionStyleId:
        body.productDescriptionStyleId !== undefined
          ? Number(body.productDescriptionStyleId) >= 1 &&
            Number(body.productDescriptionStyleId) <= 100
            ? Number(body.productDescriptionStyleId)
            : undefined
          : existing.productDescriptionStyleId,
      sharedMasterProductId:
        body.sharedMasterProductId !== undefined
          ? String(body.sharedMasterProductId || '').trim().slice(0, 80) || undefined
          : existing.sharedMasterProductId,
      status:
        body.status === 'draft' || body.status === 'published' ? body.status : existing.status,
      updatedAt: new Date().toISOString(),
    };

    const prevUrls = new Set<string>([existing.imageUrl, ...(existing.galleryUrls || [])].filter(Boolean));
    const nextUrls = new Set<string>([updated.imageUrl, ...(updated.galleryUrls || [])].filter(Boolean));
    for (const oldUrl of prevUrls) {
      if (!nextUrls.has(oldUrl)) {
        purgeCachedVariantsForSource(DATA_DIR, oldUrl);
      }
    }

    db.products[index] = updated;
    saveDatabase(db);
    void triggerWebhooks(db, 'product.updated', updated);
    if (updated.status === 'published' && db.settings.seo?.autoSubmitNewLinks !== false) {
      const base = (db.settings.siteUrl || getBaseAppUrl()).replace(/\/+$/, '');
      const urlPath = updated.customPermalink
        ? `/${updated.customPermalink.replace(/^\/+/, '')}`
        : `/product/${updated.slug}`;
      void submitUrlsToSearchEngines(DATA_DIR, db, [urlPath], 'update', base).catch(() => {});
    }
    res.json({
      product: updated,
      slugAdjusted: finalSlug !== normalizedRequested,
      duplicateNameCount,
    });
  });

  app.delete('/api/admin/products/:id', requireRoles('super_admin', 'catalog_manager'), (req, res) => {
    const db = loadDatabase();
    const next = db.products.filter((p) => p.id !== req.params.id);
    if (next.length === db.products.length) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }
    db.products = next;
    saveDatabase(db);
    res.json({deleted: true});
  });

  app.post('/api/admin/products/:id/duplicate', requireRoles('super_admin', 'catalog_manager'), (req, res) => {
    const db = loadDatabase();
    const src = db.products.find((p) => p.id === req.params.id);
    if (!src) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }
    const now = new Date().toISOString();
    const copySuffix = Date.now().toString().slice(-4);
    const dupSlug = resolveUniqueProductSlug(db.products, src.slug || src.name);
    let dupCustomPermalink = src.customPermalink;
    if (dupCustomPermalink) {
      const usedPermalinks = new Set(
        db.products.map((p) => String(p.customPermalink || '').trim().toLowerCase()).filter(Boolean),
      );
      if (usedPermalinks.has(dupCustomPermalink.toLowerCase())) {
        let pCounter = 1;
        while (usedPermalinks.has(`${dupCustomPermalink}-${pCounter}`.toLowerCase())) {
          pCounter++;
        }
        dupCustomPermalink = `${dupCustomPermalink}-${pCounter}`;
      }
    }
    const dup: Product = {
      ...JSON.parse(JSON.stringify(src)) as Product,
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      name: `${src.name} (Copy)`,
      slug: dupSlug,
      customPermalink: dupCustomPermalink,
      sku: `${src.sku}-COPY-${copySuffix}`,
      createdAt: now,
      updatedAt: now,
    };
    db.products.unshift(dup);
    saveDatabase(db);
    res.status(201).json({product: dup});
  });

  // Admin Orders & Shiprocket Dispatch
  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({orders: db.orders});
  });

  app.post('/api/admin/orders/:id/duplicate', requireRoles('super_admin', 'order_fulfillment', 'support'), (req, res) => {
    const db = loadDatabase();
    const src = db.orders.find((o) => o.id === req.params.id);
    if (!src) {
      res.status(404).json({error: 'Order not found.'});
      return;
    }
    const now = new Date().toISOString();
    const orderNumber = `ORD-${db.nextOrderSeq++}`;
    const dup: Order = {
      ...JSON.parse(JSON.stringify(src)) as Order,
      id: crypto.randomUUID(),
      orderNumber,
      status: 'processing',
      deliveredAt: undefined,
      reviewVerificationSentAt: undefined,
      reviewVerificationToken: crypto.randomBytes(16).toString('hex'),
      reviewTokenMeta: {clickCount: 0, reviewSubmitted: false},
      shipment: undefined,
      refundedAmount: 0,
      refunds: [],
      notes: [
        {
          id: `note-${crypto.randomUUID().slice(0, 8)}`,
          author: 'Admin',
          message: `Duplicated from ${src.orderNumber}`,
          visibility: 'private',
          createdAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    db.orders.unshift(dup);
    saveDatabase(db);
    res.status(201).json({order: dup});
  });

  app.patch('/api/admin/orders/:id/verify-upi', requireRoles('super_admin', 'order_fulfillment', 'support'), async (req, res) => {
    const db = loadDatabase();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({error: 'Order not found.'});
      return;
    }
    const body = req.body as {
      paymentVerificationStatus?: string;
      upiTransactionId?: string;
      upiAppUsed?: string;
      note?: string;
      sendEmail?: boolean;
    };
    const nowIso = new Date().toISOString();
    const changes: string[] = [];

    if (typeof body.upiTransactionId === 'string') {
      const nextTxn = body.upiTransactionId.trim().slice(0, 80);
      const prevTxn = order.upiTransactionId || '';
      if (nextTxn !== prevTxn) {
        order.upiTransactionId = nextTxn;
        changes.push(`UPI Transaction ID (UTR) changed from "${prevTxn || 'empty'}" to "${nextTxn || 'empty'}"`);
      }
    }
    if (typeof body.upiAppUsed === 'string' && body.upiAppUsed.trim()) {
      const nextApp = body.upiAppUsed.trim().slice(0, 60);
      if (nextApp !== (order.upiAppUsed || '')) {
        order.upiAppUsed = nextApp;
        changes.push(`UPI App updated to ${nextApp}`);
      }
    }

    if (
      body.paymentVerificationStatus === 'verified' ||
      body.paymentVerificationStatus === 'rejected' ||
      body.paymentVerificationStatus === 'pending_verification'
    ) {
      const prevVerify = order.paymentVerificationStatus || 'pending_verification';
      order.paymentVerificationStatus = body.paymentVerificationStatus;
      if (prevVerify !== body.paymentVerificationStatus || changes.length === 0) {
        const actionWord =
          body.paymentVerificationStatus === 'verified'
            ? 'VERIFIED'
            : body.paymentVerificationStatus === 'rejected'
              ? 'REJECTED'
              : prevVerify === 'verified'
                ? 'UNVERIFIED (reverted to Pending Verification)'
                : prevVerify === 'rejected'
                  ? 'UNREJECTED (reverted to Pending Verification)'
                  : 'PENDING VERIFICATION';
        changes.push(
          `UPI payment ${actionWord}${order.upiTransactionId ? ` (UTR: ${order.upiTransactionId})` : ''}`,
        );
      }
    }

    order.updatedAt = nowIso;
    const summaryNote =
      body.note?.trim() ||
      (changes.length > 0
        ? changes.join(' · ')
        : `UPI details reviewed for ${order.orderNumber}.`);
    appendOrderNote(order, {
      author: 'Admin Payment Desk',
      message: summaryNote,
      visibility: 'private',
      eventType: 'upi_update',
      createdAt: nowIso,
    });

    if (
      body.sendEmail &&
      order.email &&
      isValidEmail(order.email) &&
      (order.paymentVerificationStatus === 'verified' || order.paymentVerificationStatus === 'rejected')
    ) {
      const scenario = order.paymentVerificationStatus === 'verified' ? 'upi_verified' : 'upi_rejected';
      const rendered = renderBrandedOrderEmail({
        db,
        dirs: {dataDir: DATA_DIR, uploadsDir: UPLOADS_DIR, assetsImagesDir: ASSETS_IMAGES_DIR},
        order,
        scenario,
        renderMode: 'cid',
      });
      const log = await dispatchEmail(db, {
        to: order.email,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
        attachments: rendered.attachments,
        type: 'upi_update',
      });
      appendOrderNote(order, {
        author: 'Admin Payment Desk',
        message: `Sent UPI ${order.paymentVerificationStatus} email to ${order.email} (${log.status}).`,
        visibility: 'private',
        eventType: 'email_sent',
      });
    }

    if (
      order.phone &&
      (order.paymentVerificationStatus === 'verified' || order.paymentVerificationStatus === 'rejected')
    ) {
      const smsLog = await sendOrderSms(db, {
        order,
        triggerKey: order.paymentVerificationStatus === 'verified' ? 'upi_verified' : 'upi_rejected',
      });
      if (smsLog) {
        appendOrderNote(order, {
          author: 'Admin SMS',
          message: `UPI ${order.paymentVerificationStatus} SMS to ${smsLog.to}: ${smsLog.status}.`,
          visibility: 'private',
          eventType: 'sms_sent',
        });
      }
    }

    saveDatabase(db);
    void triggerWebhooks(db, 'order.updated', order);
    res.json({order});
  });

  app.post('/api/admin/reviews/send-due-invitations', requireRoles('super_admin', 'support', 'order_fulfillment'), async (_req, res) => {
    const db = loadDatabase();
    const dispatchedCount = await processDueReviewInvitations(db);
    res.json({dispatchedCount});
  });

  app.patch('/api/admin/orders/:id', requireRoles('super_admin', 'order_fulfillment', 'support'), async (req, res) => {
    const db = loadDatabase();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({error: 'Order not found.'});
      return;
    }
    const body = req.body as {status?: unknown; sendStatusEmail?: boolean; note?: string};
    const status = String(body.status || '');
    const allowed: OrderStatus[] = [
      'pending',
      'on_hold',
      'processing',
      'shipped',
      'delivered',
      'cancelled',
      'refunded',
      'partial_refund',
      'failed',
    ];
    if (!allowed.includes(status as OrderStatus)) {
      res.status(400).json({error: 'Invalid order status.'});
      return;
    }
    const prevStatus = order.status;
    order.status = status as OrderStatus;
    const nowIso = new Date().toISOString();
    order.updatedAt = nowIso;

    // Record exact delivery timestamp for the automated 10-day post-delivery review invitation
    if (status === 'delivered' && prevStatus !== 'delivered') {
      order.deliveredAt = order.deliveredAt || nowIso;
      if (!order.reviewVerificationToken) {
        order.reviewVerificationToken = crypto.randomBytes(16).toString('hex');
      }
      order.reviewTokenMeta = order.reviewTokenMeta || {clickCount: 0, reviewSubmitted: false};
    }

    if (prevStatus !== order.status) {
      appendOrderNote(order, {
        author: 'Admin',
        message:
          body.note?.trim() ||
          `Order status changed from "${ORDER_STATUS_LABELS[prevStatus] || prevStatus}" to "${ORDER_STATUS_LABELS[order.status] || order.status}".`,
        visibility: 'private',
        eventType: 'status_change',
        createdAt: nowIso,
      });
    }

    if (body.sendStatusEmail && order.email && isValidEmail(order.email)) {
      const rendered = renderBrandedOrderEmail({
        db,
        dirs: {dataDir: DATA_DIR, uploadsDir: UPLOADS_DIR, assetsImagesDir: ASSETS_IMAGES_DIR},
        order,
        scenario: order.status,
        renderMode: 'cid',
      });
      const log = await dispatchEmail(db, {
        to: order.email,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
        attachments: rendered.attachments,
        type: 'order_status_manual',
      });
      appendOrderNote(order, {
        author: 'Admin Emailer',
        message: `Sent "${ORDER_STATUS_LABELS[order.status] || order.status}" email to ${order.email} (${log.status}).`,
        visibility: 'private',
        eventType: 'email_sent',
      });
    }

    if (prevStatus !== order.status && order.phone) {
      const smsLog = await sendOrderSms(db, {
        order,
        triggerKey: order.status,
      });
      if (smsLog) {
        appendOrderNote(order, {
          author: 'Auto SMS',
          message: `Status "${ORDER_STATUS_LABELS[order.status] || order.status}" SMS to ${smsLog.to}: ${smsLog.status}.`,
          visibility: 'private',
          eventType: 'sms_sent',
        });
      }
    }

    saveDatabase(db);
    void triggerWebhooks(db, 'order.updated', order);
    res.json({order});
  });

  app.post('/api/admin/orders/:id/shiprocket', requireAdmin, async (req, res) => {
    const db = loadDatabase();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({error: 'Order not found.'});
      return;
    }

    let syncedWithLiveApi = false;
    let shipmentId = `SR-${Date.now().toString().slice(-7)}`;
    let awbCode = `AWB${crypto.randomInt(100000000, 999999999)}`;
    let courierName = 'Shiprocket · BlueDart Air';

    const srToken = await getShiprocketToken(db);
    if (srToken) {
      try {
        const srPayload = {
          order_id: order.orderNumber,
          order_date: order.createdAt.slice(0, 16).replace('T', ' '),
          pickup_location: db.settings.shiprocket.pickupLocation || 'Primary',
          billing_customer_name: order.customerName,
          billing_last_name: '',
          billing_address: order.address,
          billing_city: order.city,
          billing_pincode: order.pinCode,
          billing_state: order.state || 'Uttar Pradesh',
          billing_country: 'India',
          billing_email: order.email || 'orders@advityasanatani.in',
          billing_phone: order.phone,
          shipping_is_billing: true,
          order_items: order.items.map((it) => ({
            name: it.productName,
            sku: it.sku,
            units: it.quantity,
            selling_price: it.unitPrice,
          })),
          payment_method: order.paymentMethod === 'cod' ? 'COD' : 'Prepaid',
          sub_total: order.totalAmount,
          length: 15,
          breadth: 12,
          height: 8,
          weight: db.settings.shiprocket.defaultWeightKg || 0.35,
        };
        const srRes = await fetch(
          'https://apiv2.shiprocket.in/v1/external/orders/create/adhoc',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${srToken}`,
            },
            body: JSON.stringify(srPayload),
          },
        );
        if (srRes.ok) {
          const srData = (await srRes.json()) as {
            shipment_id?: number;
            awb_code?: string;
            courier_name?: string;
          };
          syncedWithLiveApi = true;
          if (srData.shipment_id) shipmentId = String(srData.shipment_id);
          if (srData.awb_code) awbCode = srData.awb_code;
          if (srData.courier_name) courierName = `Shiprocket · ${srData.courier_name}`;
        }
      } catch {
        // Fallback
      }
    }

    order.shipment = {
      provider: 'Shiprocket',
      carrierId: 'shiprocket',
      shipmentId,
      awbCode,
      courierName,
      estimatedDays: '3–5 business days',
      trackingUrl: `https://shiprocket.co/tracking/${awbCode}`,
      status: 'scheduled',
      syncedWithLiveApi,
      updatedAt: new Date().toISOString(),
    };
    order.status = 'shipped';
    order.updatedAt = new Date().toISOString();
    appendOrderNote(order, {
      author: 'Shiprocket Dispatch',
      message: `Dispatched via ${courierName} (AWB: ${awbCode}, live API: ${syncedWithLiveApi ? 'yes' : 'local/manual'}). Status updated to Shipped.`,
      visibility: 'private',
      eventType: 'shiprocket_dispatch',
    });

    if (order.email && isValidEmail(order.email) && db.settings.email.sendDispatchAlert) {
      const renderedShip = renderBrandedOrderEmail({
        db,
        dirs: {dataDir: DATA_DIR, uploadsDir: UPLOADS_DIR, assetsImagesDir: ASSETS_IMAGES_DIR},
        order,
        scenario: 'shipped',
        renderMode: 'cid',
      });
      const log = await dispatchEmail(db, {
        to: order.email,
        subject: renderedShip.subject,
        text: renderedShip.text,
        html: renderedShip.html,
        attachments: renderedShip.attachments,
        type: 'shipping_update',
      });
      appendOrderNote(order, {
        author: 'Auto Emailer',
        message: `Sent Shipped notification email to ${order.email} (${log.status}).`,
        visibility: 'private',
        eventType: 'email_sent',
      });
    }

    saveDatabase(db);
    res.json({order});
  });

  // Admin Categories CRUD
  app.get('/api/admin/categories', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({categories: db.settings.homepage.categories});
  });

  app.post('/api/admin/categories', requireAdmin, (req, res) => {
    const body = req.body as Partial<CategoryHighlight>;
    const name = String(body.name || '').trim();
    if (!name) {
      res.status(400).json({error: 'Category name is required.'});
      return;
    }
    const imageUrl = String(
      body.imageUrl || '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg',
    ).trim();
    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({error: 'Invalid category image URL.'});
      return;
    }

    const db = loadDatabase();
    const slug = sanitizeSlug(String(body.slug || name));
    if (
      db.settings.homepage.categories.some(
        (c) => c.name.toLowerCase() === name.toLowerCase() || c.slug === slug,
      )
    ) {
      res.status(409).json({error: 'A category with this name or slug already exists.'});
      return;
    }

    const defaults = makeDefaultCategoryBanners(
      name,
      imageUrl,
      '/src/assets/images/banner_temple_brass_1796473734125.jpg',
      '/src/assets/images/banner_sphatik_puja_1796473734080.jpg',
    );

    const newCat: CategoryHighlight = {
      id: `cat-${crypto.randomUUID().slice(0, 6)}`,
      name,
      slug,
      customPermalink: sanitizeCustomPermalink(body.customPermalink),
      subtitle: String(body.subtitle || `Handcrafted ${name} collection`).trim(),
      imageUrl,
      showOnHome: typeof body.showOnHome === 'boolean' ? body.showOnHome : true,
      countdownEnabled: Boolean(body.countdownEnabled),
      countdownLabel: String(body.countdownLabel || `${name} Offer Ends In`).trim().slice(0, 80),
      countdownEndsAt: body.countdownEndsAt ? String(body.countdownEndsAt).trim() : '',
      splitLeftBanner: body.splitLeftBanner || defaults.splitLeftBanner,
      splitRightBanner: body.splitRightBanner || defaults.splitRightBanner,
      fullBanner: body.fullBanner || defaults.fullBanner,
      bannerRows: Array.isArray(body.bannerRows)
        ? parseCategoryBannerRows(body.bannerRows, {name, subtitle: String(body.subtitle || ''), imageUrl})
        : undefined,
    };

    db.settings.homepage.categories.push(newCat);
    saveDatabase(db);
    if (db.settings.seo?.autoSubmitNewLinks !== false) {
      const base = (db.settings.siteUrl || getBaseAppUrl()).replace(/\/+$/, '');
      const urlPath = newCat.customPermalink
        ? `/${newCat.customPermalink.replace(/^\/+/, '')}`
        : `/category/${newCat.slug}`;
      void submitUrlsToSearchEngines(DATA_DIR, db, [urlPath], 'new', base).catch(() => {});
    }
    res.status(201).json({category: newCat, categories: db.settings.homepage.categories});
  });

  app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const idx = db.settings.homepage.categories.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({error: 'Category not found.'});
      return;
    }
    const existing = db.settings.homepage.categories[idx];
    const body = req.body as Partial<CategoryHighlight>;
    const nextName = String(body.name ?? existing.name).trim();
    if (!nextName) {
      res.status(400).json({error: 'Category name is required.'});
      return;
    }
    const nextImageUrl = String(body.imageUrl ?? existing.imageUrl).trim();
    if (!isSafeImageUrl(nextImageUrl)) {
      res.status(400).json({error: 'Invalid category image URL.'});
      return;
    }

    const updated: CategoryHighlight = {
      ...existing,
      name: nextName,
      slug: body.slug ? sanitizeSlug(String(body.slug)) : sanitizeSlug(nextName),
      customPermalink:
        body.customPermalink !== undefined
          ? sanitizeCustomPermalink(body.customPermalink)
          : existing.customPermalink,
      subtitle: String(body.subtitle ?? existing.subtitle).trim(),
      imageUrl: nextImageUrl,
      showOnHome: typeof body.showOnHome === 'boolean' ? body.showOnHome : existing.showOnHome,
      showSideIcons: typeof body.showSideIcons === 'boolean' ? body.showSideIcons : existing.showSideIcons,
      leftIconKey: body.leftIconKey ?? existing.leftIconKey,
      rightIconKey: body.rightIconKey ?? existing.rightIconKey,
      leftIconUrl: body.leftIconUrl !== undefined ? String(body.leftIconUrl).trim() : existing.leftIconUrl,
      rightIconUrl: body.rightIconUrl !== undefined ? String(body.rightIconUrl).trim() : existing.rightIconUrl,
      countdownEnabled:
        typeof body.countdownEnabled === 'boolean'
          ? body.countdownEnabled
          : Boolean(existing.countdownEnabled),
      countdownLabel:
        typeof body.countdownLabel === 'string'
          ? body.countdownLabel.trim().slice(0, 80)
          : existing.countdownLabel || `${nextName} Offer Ends In`,
      countdownEndsAt:
        typeof body.countdownEndsAt === 'string'
          ? body.countdownEndsAt.trim()
          : existing.countdownEndsAt || '',
      splitLeftBanner: body.splitLeftBanner ?? existing.splitLeftBanner,
      splitRightBanner: body.splitRightBanner ?? existing.splitRightBanner,
      fullBanner: body.fullBanner ?? existing.fullBanner,
      bannerRows:
        body.bannerRows !== undefined
          ? parseCategoryBannerRows(body.bannerRows, {
              name: nextName,
              subtitle: String(body.subtitle ?? existing.subtitle).trim(),
              imageUrl: nextImageUrl,
            })
          : existing.bannerRows,
    };

    // Propagate category rename to existing products
    if (existing.name !== nextName) {
      for (const p of db.products) {
        if (p.category.toLowerCase() === existing.name.toLowerCase()) {
          p.category = nextName;
        }
      }
    }

    db.settings.homepage.categories[idx] = updated;
    saveDatabase(db);
    if (db.settings.seo?.autoSubmitNewLinks !== false) {
      const base = (db.settings.siteUrl || getBaseAppUrl()).replace(/\/+$/, '');
      const urlPath = updated.customPermalink
        ? `/${updated.customPermalink.replace(/^\/+/, '')}`
        : `/category/${updated.slug}`;
      void submitUrlsToSearchEngines(DATA_DIR, db, [urlPath], 'update', base).catch(() => {});
    }
    res.json({category: updated, categories: db.settings.homepage.categories});
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    if (db.settings.homepage.categories.length <= 1) {
      res.status(400).json({error: 'At least one category must remain in the store.'});
      return;
    }
    const next = db.settings.homepage.categories.filter((c) => c.id !== req.params.id);
    if (next.length === db.settings.homepage.categories.length) {
      res.status(404).json({error: 'Category not found.'});
      return;
    }
    db.settings.homepage.categories = next;
    saveDatabase(db);
    res.json({deleted: true, categories: db.settings.homepage.categories});
  });

  // Admin Settings, Auth Security, User Management, Menu & Homepage CMS
  app.get('/api/admin/security', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    const baseUrl = getBaseAppUrl();
    const flags = getAllProviderFlags(db.settings.auth, baseUrl);
    res.json({
      auth: {
        ...db.settings.auth,
        ...resolvePortalPaths(db.settings.auth),
      },
      adminEmail: db.adminCredential?.email || '',
      adminTotpEnabled: Boolean(db.adminCredential?.totpEnabled),
      callbacks: flags.callbacks,
      oauthConfigured: flags.configured,
      portalPaths: resolvePortalPaths(db.settings.auth),
      users: db.customers.map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        authProvider: c.authProvider || 'email',
        totpEnabled: Boolean(c.totpEnabled),
        disabled: Boolean(c.disabled),
        lastLoginAt: c.lastLoginAt || c.createdAt,
        createdAt: c.createdAt,
      })),
    });
  });

  app.patch('/api/admin/users/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const user = db.customers.find((c) => c.id === req.params.id);
    if (!user) {
      res.status(404).json({error: 'User not found.'});
      return;
    }
    const body = req.body as {disabled?: unknown; resetTotp?: unknown};
    if (typeof body.disabled === 'boolean') {
      user.disabled = body.disabled;
    }
    if (body.resetTotp === true) {
      user.totpEnabled = false;
      user.totpSecret = undefined;
      user.pendingTotpSecret = undefined;
    }
    saveDatabase(db);
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        authProvider: user.authProvider || 'email',
        totpEnabled: Boolean(user.totpEnabled),
        disabled: Boolean(user.disabled),
        lastLoginAt: user.lastLoginAt || user.createdAt,
        createdAt: user.createdAt,
      },
    });
  });

  app.post('/api/admin/otp-template/test', requireAdmin, async (req, res) => {
    const to = String((req.body as {to?: unknown}).to || '').trim();
    if (!isValidEmail(to)) {
      res.status(400).json({error: 'Enter a valid recipient email address.'});
      return;
    }
    const db = loadDatabase();
    const demoOtp = String(crypto.randomInt(100000, 999999));
    const rendered = renderOtpEmail(db.settings.auth.otpTemplate, {
      name: 'Test Recipient',
      otp: demoOtp,
      purpose: 'Authenticator App Recovery (Template Preview)',
      storeName: db.settings.websiteName || db.settings.email.fromName || 'Advitya Sanatani Store',
    });
    const log = await dispatchEmail(db, {
      to,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      type: 'test',
    });
    saveDatabase(db);
    res.json({log, previewHtml: rendered.html, previewText: rendered.text});
  });

  app.get('/api/admin/readme', requireAdmin, (_req, res) => {
    const readmePath = path.resolve(ROOT_DIR, 'README.md');
    let markdown = '';
    try {
      if (fs.existsSync(readmePath)) {
        markdown = fs.readFileSync(readmePath, 'utf8');
      }
    } catch {
      markdown = '';
    }
    res.json({markdown});
  });

  app.get('/api/admin/settings', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({
      settings: db.settings,
      envSecretsConfigured: {
        razorpay: Boolean(process.env.RAZORPAY_KEY_SECRET),
        cashfree: Boolean(process.env.CASHFREE_SECRET_KEY),
        phonepe: Boolean(process.env.PHONEPE_SALT_KEY),
        paytm: Boolean(process.env.PAYTM_MERCHANT_KEY),
        payu: Boolean(process.env.PAYU_MERCHANT_SALT),
        instamojo: Boolean(process.env.INSTAMOJO_AUTH_TOKEN),
        shiprocket: Boolean(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD),
        smtp: Boolean(
          (process.env.SMTP_HOST || db.settings.email.smtpHost) &&
            (process.env.SMTP_USER || db.settings.email.smtpUser) &&
            (process.env.SMTP_PASS ||
              process.env.SENDGRID_API_KEY ||
              process.env.RESEND_API_KEY ||
              process.env.POSTMARK_SERVER_TOKEN ||
              process.env.MAILERSEND_API_KEY),
        ),
        email_pass: Boolean(process.env.SMTP_PASS),
        email_resend: Boolean(process.env.RESEND_API_KEY),
        email_sendgrid: Boolean(process.env.SENDGRID_API_KEY),
        email_brevo: Boolean(process.env.BREVO_API_KEY),
        email_postmark: Boolean(process.env.POSTMARK_SERVER_TOKEN),
        email_mailgun: Boolean(process.env.MAILGUN_API_KEY && process.env.MAILGUN_DOMAIN),
        email_mailersend: Boolean(process.env.MAILERSEND_API_KEY),
        email_zeptomail: Boolean(process.env.ZEPTOMAIL_API_KEY),
        email_zoho_api: Boolean(
          process.env.ZOHO_MAIL_CLIENT_ID &&
            process.env.ZOHO_MAIL_CLIENT_SECRET &&
            process.env.ZOHO_MAIL_REFRESH_TOKEN,
        ),
        email_custom_api: Boolean(
          (process.env.CUSTOM_MAIL_API_URL || db.settings.email.apiEndpointUrl) &&
            process.env.CUSTOM_MAIL_API_KEY,
        ),
        googleOAuth: Boolean(
          (process.env.GOOGLE_CLIENT_ID || '').trim() &&
            (process.env.GOOGLE_CLIENT_SECRET || '').trim(),
        ),
        microsoftOAuth: Boolean(
          (process.env.MICROSOFT_CLIENT_ID || '').trim() &&
            (process.env.MICROSOFT_CLIENT_SECRET || '').trim(),
        ),
      },
      smsEnvStatus: getSmsEnvStatusMap(sanitizeSmsConfig(db.settings.sms)),
    });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const body = req.body as Partial<StoreSettings>;
    if (
      body.homepage?.summerBanner?.imageUrl &&
      !isSafeImageUrl(body.homepage.summerBanner.imageUrl)
    ) {
      res.status(400).json({error: 'Invalid Summer Banner image URL.'});
      return;
    }
    if (
      body.homepage?.allSplitLeftBanner?.imageUrl &&
      !isSafeImageUrl(body.homepage.allSplitLeftBanner.imageUrl)
    ) {
      res.status(400).json({error: 'Invalid All Section Left Banner image URL.'});
      return;
    }
    if (
      body.homepage?.allSplitRightBanner?.imageUrl &&
      !isSafeImageUrl(body.homepage.allSplitRightBanner.imageUrl)
    ) {
      res.status(400).json({error: 'Invalid All Section Right Banner image URL.'});
      return;
    }
    if (
      body.homepage?.storyBanner?.imageUrl &&
      !isSafeImageUrl(body.homepage.storyBanner.imageUrl)
    ) {
      res.status(400).json({error: 'Invalid Story Banner image URL.'});
      return;
    }
    if (Array.isArray(body.homepage?.categories)) {
      for (const cat of body.homepage.categories) {
        if (cat.imageUrl && !isSafeImageUrl(cat.imageUrl)) {
          res.status(400).json({error: `Invalid image URL for category ${cat.name}.`});
          return;
        }
        if (cat.splitLeftBanner?.imageUrl && !isSafeImageUrl(cat.splitLeftBanner.imageUrl)) {
          res.status(400).json({error: `Invalid left banner image for ${cat.name}.`});
          return;
        }
        if (cat.splitLeftBanner?.videoUrl && !isSafeImageUrl(cat.splitLeftBanner.videoUrl)) {
          res.status(400).json({error: `Invalid left banner video for ${cat.name}.`});
          return;
        }
        if (cat.splitRightBanner?.imageUrl && !isSafeImageUrl(cat.splitRightBanner.imageUrl)) {
          res.status(400).json({error: `Invalid right banner image for ${cat.name}.`});
          return;
        }
        if (cat.splitRightBanner?.videoUrl && !isSafeImageUrl(cat.splitRightBanner.videoUrl)) {
          res.status(400).json({error: `Invalid right banner video for ${cat.name}.`});
          return;
        }
        if (cat.fullBanner?.imageUrl && !isSafeImageUrl(cat.fullBanner.imageUrl)) {
          res.status(400).json({error: `Invalid full banner image for ${cat.name}.`});
          return;
        }
        if (cat.fullBanner?.videoUrl && !isSafeImageUrl(cat.fullBanner.videoUrl)) {
          res.status(400).json({error: `Invalid full banner video for ${cat.name}.`});
          return;
        }
      }
    }

    if (body.homepage?.brandLogoUrl && !isSafeImageUrl(body.homepage.brandLogoUrl)) {
      res.status(400).json({error: 'Invalid Brand Logo URL.'});
      return;
    }
    if (
      body.homepage?.summerBanner?.videoUrl &&
      !isSafeImageUrl(body.homepage.summerBanner.videoUrl)
    ) {
      res.status(400).json({error: 'Invalid Summer Banner video URL.'});
      return;
    }
    if (Array.isArray(body.homepage?.summerBanner?.slides)) {
      for (const slide of body.homepage.summerBanner.slides) {
        if (slide.imageUrl && !isSafeImageUrl(slide.imageUrl)) {
          res.status(400).json({error: 'Invalid Hero Slider image URL.'});
          return;
        }
        if (slide.videoUrl && !isSafeImageUrl(slide.videoUrl)) {
          res.status(400).json({error: 'Invalid Hero Slider video URL.'});
          return;
        }
      }
    }
    if (
      body.homepage?.allSplitLeftBanner?.videoUrl &&
      !isSafeImageUrl(body.homepage.allSplitLeftBanner.videoUrl)
    ) {
      res.status(400).json({error: 'Invalid All Section Left Banner video URL.'});
      return;
    }
    if (
      body.homepage?.allSplitRightBanner?.videoUrl &&
      !isSafeImageUrl(body.homepage.allSplitRightBanner.videoUrl)
    ) {
      res.status(400).json({error: 'Invalid All Section Right Banner video URL.'});
      return;
    }
    if (
      body.homepage?.storyBanner?.videoUrl &&
      !isSafeImageUrl(body.homepage.storyBanner.videoUrl)
    ) {
      res.status(400).json({error: 'Invalid Story Banner video URL.'});
      return;
    }

    let sanitizedMenu: MenuItemConfig[] | undefined;
    if (Array.isArray(body.menu)) {
      const allowedTypes: MenuLinkType[] = [
        'home',
        'category',
        'track',
        'about',
        'contact',
        'policies',
        'account',
        'admin',
        'page',
        'external',
      ];
      const allowedIcons: MenuIconKey[] = [
        'none',
        'default_ornament',
        'home',
        'grid',
        'sparkles',
        'flame',
        'gem',
        'truck',
        'info',
        'phone',
        'shield',
        'user',
        'external',
        'lotus',
        'bell',
        'sun',
        'angel',
        'angel_wings',
        'om',
        'cross',
        'crescent_star',
        'khanda',
        'star_david',
        'dharmachakra',
        'trishul',
        'shankh',
        'tarot_card',
        'crystal_ball',
        'third_eye',
        'moon_phases',
        'pendulum',
        'palm_hand',
        'zodiac_wheel',
        'yoga_pose',
        'chakra_wheel',
        'namaste',
        'mandala',
        'diya',
        'christmas_tree',
        'snowflake',
        'holi_colors',
        'lantern',
        'kalash',
      ];

      const sanitizeIconUrl = (url?: string): string => {
        if (!url || !url.trim()) return '';
        return isSafeImageUrl(url.trim()) ? url.trim() : '';
      };

      const allowedKinds: MenuItemKind[] = ['link', 'button', 'shortcode'];
      const sanitizeHexOrEmpty = (val?: string): string | undefined => {
        const s = String(val || '').trim();
        return /^#[0-9a-fA-F]{6}$/.test(s) ? s : undefined;
      };

      sanitizedMenu = [];
      for (const item of body.menu) {
        const itemKind: MenuItemKind =
          item.itemKind && allowedKinds.includes(item.itemKind) ? item.itemKind : 'link';
        const rawShortcode = String(item.shortcode || '').trim().slice(0, 180);
        const label = String(item.label || (itemKind === 'shortcode' ? rawShortcode || 'Shortcode' : '')).trim();
        if (!label) continue;
        const linkType: MenuLinkType = allowedTypes.includes(item.linkType)
          ? item.linkType
          : 'home';
        const iconKey: MenuIconKey =
          item.iconKey && allowedIcons.includes(item.iconKey) ? item.iconKey : 'none';
        const iconUrl = sanitizeIconUrl(item.iconUrl);

        if (itemKind !== 'shortcode' && linkType === 'external') {
          const extUrl = String(item.externalUrl || '').trim();
          if (!isSafeExternalUrl(extUrl)) {
            res.status(400).json({
              error: `External menu link "${label}" must start with https:// or http://`,
            });
            return;
          }
        }

        const sanitizedChildren: MenuSubItemConfig[] = [];
        if (Array.isArray(item.children)) {
          for (const sub of item.children) {
            const subKind: MenuItemKind =
              sub.itemKind && allowedKinds.includes(sub.itemKind) ? sub.itemKind : 'link';
            const subShortcode = String(sub.shortcode || '').trim().slice(0, 180);
            const subLabel = String(
              sub.label || (subKind === 'shortcode' ? subShortcode || 'Shortcode' : ''),
            ).trim();
            if (!subLabel) continue;
            const subType: MenuLinkType = allowedTypes.includes(sub.linkType)
              ? sub.linkType
              : 'category';
            if (subKind !== 'shortcode' && subType === 'external' && !isSafeExternalUrl(String(sub.externalUrl || ''))) {
              res.status(400).json({
                error: `Sub-menu link "${subLabel}" must start with https:// or http://`,
              });
              return;
            }
            const subIconKey: MenuIconKey =
              sub.iconKey && allowedIcons.includes(sub.iconKey) ? sub.iconKey : 'none';
            sanitizedChildren.push({
              id: sub.id || `sub-${crypto.randomUUID().slice(0, 6)}`,
              label: subLabel.slice(0, 48),
              linkType: subType,
              itemKind: subKind,
              shortcode: subKind === 'shortcode' ? subShortcode : undefined,
              buttonBgColor: subKind === 'button' ? sanitizeHexOrEmpty(sub.buttonBgColor) : undefined,
              buttonTextColor: subKind === 'button' ? sanitizeHexOrEmpty(sub.buttonTextColor) : undefined,
              buttonVariant:
                subKind === 'button' &&
                (sub.buttonVariant === 'outline' || sub.buttonVariant === 'pill' || sub.buttonVariant === 'solid')
                  ? sub.buttonVariant
                  : undefined,
              categorySlug: sub.categorySlug ? String(sub.categorySlug).trim() : undefined,
              pageSlug: sub.pageSlug ? String(sub.pageSlug).trim() : undefined,
              externalUrl:
                subType === 'external' ? String(sub.externalUrl || '').trim() : undefined,
              openInNewTab: subType === 'external' ? sub.openInNewTab !== false : undefined,
              iconKey: subIconKey,
              iconUrl: sanitizeIconUrl(sub.iconUrl),
              enabled: sub.enabled !== false,
            });
          }
        }

        sanitizedMenu.push({
          id: item.id || `menu-${crypto.randomUUID().slice(0, 6)}`,
          label: label.slice(0, 48),
          linkType,
          itemKind,
          shortcode: itemKind === 'shortcode' ? rawShortcode : undefined,
          buttonBgColor: itemKind === 'button' ? sanitizeHexOrEmpty(item.buttonBgColor) : undefined,
          buttonTextColor: itemKind === 'button' ? sanitizeHexOrEmpty(item.buttonTextColor) : undefined,
          buttonVariant:
            itemKind === 'button' &&
            (item.buttonVariant === 'outline' || item.buttonVariant === 'pill' || item.buttonVariant === 'solid')
              ? item.buttonVariant
              : undefined,
          categorySlug: item.categorySlug ? String(item.categorySlug).trim() : undefined,
          pageSlug: item.pageSlug ? String(item.pageSlug).trim() : undefined,
          externalUrl: linkType === 'external' ? String(item.externalUrl || '').trim() : undefined,
          openInNewTab: linkType === 'external' ? item.openInNewTab !== false : undefined,
          iconKey,
          iconUrl,
          children: sanitizedChildren,
          enabled: item.enabled !== false,
        });
      }
    }

    let nextAuth = db.settings.auth;
    if (body.auth) {
      const tpl = body.auth.otpTemplate || db.settings.auth.otpTemplate;
      const incomingAdminPath = sanitizePortalPathSlug(
        body.auth.adminLoginPath,
        db.settings.auth.adminLoginPath || 'login-admin',
      );
      const incomingVendorPath = sanitizePortalPathSlug(
        body.auth.vendorPortalPath,
        db.settings.auth.vendorPortalPath || 'seller-portal',
      );
      const incomingCustomerPath = sanitizePortalPathSlug(
        body.auth.customerLoginPath,
        db.settings.auth.customerLoginPath || 'account',
      );
      if (
        incomingAdminPath === incomingVendorPath ||
        incomingAdminPath === incomingCustomerPath ||
        incomingVendorPath === incomingCustomerPath
      ) {
        res.status(400).json({
          error:
            'Admin Login URL, Vendor Portal URL, and Customer Login URL must each be unique URL slugs.',
        });
        return;
      }
      nextAuth = {
        googleLoginEnabled:
          typeof body.auth.googleLoginEnabled === 'boolean'
            ? body.auth.googleLoginEnabled
            : db.settings.auth.googleLoginEnabled,
        microsoftLoginEnabled:
          typeof body.auth.microsoftLoginEnabled === 'boolean'
            ? body.auth.microsoftLoginEnabled
            : db.settings.auth.microsoftLoginEnabled,
        facebookLoginEnabled:
          typeof body.auth.facebookLoginEnabled === 'boolean'
            ? body.auth.facebookLoginEnabled
            : db.settings.auth.facebookLoginEnabled ?? true,
        wordpressLoginEnabled:
          typeof body.auth.wordpressLoginEnabled === 'boolean'
            ? body.auth.wordpressLoginEnabled
            : db.settings.auth.wordpressLoginEnabled ?? true,
        githubLoginEnabled:
          typeof body.auth.githubLoginEnabled === 'boolean'
            ? body.auth.githubLoginEnabled
            : db.settings.auth.githubLoginEnabled ?? true,
        discordLoginEnabled:
          typeof body.auth.discordLoginEnabled === 'boolean'
            ? body.auth.discordLoginEnabled
            : db.settings.auth.discordLoginEnabled ?? true,
        linkedinLoginEnabled:
          typeof body.auth.linkedinLoginEnabled === 'boolean'
            ? body.auth.linkedinLoginEnabled
            : db.settings.auth.linkedinLoginEnabled ?? true,
        twitterLoginEnabled:
          typeof body.auth.twitterLoginEnabled === 'boolean'
            ? body.auth.twitterLoginEnabled
            : db.settings.auth.twitterLoginEnabled ?? true,
        allowAdminSso:
          typeof body.auth.allowAdminSso === 'boolean'
            ? body.auth.allowAdminSso
            : db.settings.auth.allowAdminSso,
        allowedAdminEmails: Array.isArray(body.auth.allowedAdminEmails)
          ? body.auth.allowedAdminEmails
              .map((e) => String(e).trim().toLowerCase())
              .filter((e) => isValidEmail(e))
          : db.settings.auth.allowedAdminEmails,
        authenticatorAppEnabled:
          typeof body.auth.authenticatorAppEnabled === 'boolean'
            ? body.auth.authenticatorAppEnabled
            : db.settings.auth.authenticatorAppEnabled,
        requireAuthenticatorForAdmin:
          typeof body.auth.requireAuthenticatorForAdmin === 'boolean'
            ? body.auth.requireAuthenticatorForAdmin
            : db.settings.auth.requireAuthenticatorForAdmin,
        adminLoginPath: incomingAdminPath,
        vendorPortalPath: incomingVendorPath,
        customerLoginPath: incomingCustomerPath,
        otpTemplate: {
          subject: String(tpl.subject || DEFAULT_OTP_TEMPLATE.subject).slice(0, 140),
          heading: String(tpl.heading || DEFAULT_OTP_TEMPLATE.heading).slice(0, 120),
          introText: String(tpl.introText || DEFAULT_OTP_TEMPLATE.introText).slice(0, 500),
          footerText: String(tpl.footerText || DEFAULT_OTP_TEMPLATE.footerText).slice(0, 400),
          accentColor: /^#[0-9a-fA-F]{6}$/.test(String(tpl.accentColor || ''))
            ? String(tpl.accentColor)
            : '#7A241D',
          expiryMinutes: Math.max(3, Math.min(30, Number(tpl.expiryMinutes || 10))),
        },
      };
    }

    if (
      body.upiDirectConfig?.customQrImageUrl &&
      !isSafeImageUrl(body.upiDirectConfig.customQrImageUrl)
    ) {
      res.status(400).json({error: 'Invalid UPI custom QR barcode image URL.'});
      return;
    }

    db.settings = mergeSettings({
      siteUrl: body.siteUrl !== undefined ? String(body.siteUrl).trim() : db.settings.siteUrl,
      seo:
        body.seo !== undefined
          ? sanitizeSeoSuiteConfig(body.seo as Partial<SeoSuiteConfig>, db.settings.seo)
          : db.settings.seo,
      loginPanels:
        body.loginPanels !== undefined
          ? sanitizeLoginPanelsConfig(body.loginPanels as Partial<LoginPanelsConfig>, db.settings.loginPanels)
          : db.settings.loginPanels,
      cartPageConfig:
        body.cartPageConfig !== undefined
          ? sanitizeCartPageConfig(body.cartPageConfig as Partial<CartPageConfig>, db.settings.cartPageConfig)
          : db.settings.cartPageConfig,
      checkoutPageConfig:
        body.checkoutPageConfig !== undefined
          ? sanitizeCheckoutPageConfig(
              body.checkoutPageConfig as Partial<CheckoutPageConfig>,
              db.settings.checkoutPageConfig,
            )
          : db.settings.checkoutPageConfig,
      websiteName: body.websiteName ?? db.settings.websiteName,
      websiteTagline: body.websiteTagline ?? db.settings.websiteTagline,
      headerPreset: body.headerPreset ?? db.settings.headerPreset,
      menuStyleId:
        typeof body.menuStyleId === 'number'
          ? Math.max(1, Math.min(100, body.menuStyleId))
          : db.settings.menuStyleId,
      sideMenuStyleId:
        typeof body.sideMenuStyleId === 'number'
          ? Math.max(1, Math.min(100, body.sideMenuStyleId))
          : db.settings.sideMenuStyleId,
      desktopSideMenuEnabled:
        typeof body.desktopSideMenuEnabled === 'boolean'
          ? body.desktopSideMenuEnabled
          : db.settings.desktopSideMenuEnabled,
      desktopSideMenuPosition:
        body.desktopSideMenuPosition === 'right' || body.desktopSideMenuPosition === 'left'
          ? body.desktopSideMenuPosition
          : db.settings.desktopSideMenuPosition,
      storeThemePresetId:
        typeof body.storeThemePresetId === 'number'
          ? Math.max(1, Math.min(500, body.storeThemePresetId))
          : db.settings.storeThemePresetId,
      frontPageDesign:
        body.frontPageDesign && typeof body.frontPageDesign === 'object'
          ? sanitizeFrontPageDesign(body.frontPageDesign as Partial<FrontPageDesignConfig>)
          : db.settings.frontPageDesign,
      categoryPageStyleId:
        typeof body.categoryPageStyleId === 'number'
          ? Math.max(1, Math.min(200, body.categoryPageStyleId))
          : db.settings.categoryPageStyleId,
      categoryPageConfig:
        body.categoryPageConfig && typeof body.categoryPageConfig === 'object'
          ? sanitizeCategoryPageConfig(body.categoryPageConfig as Partial<CategoryPageConfig>)
          : db.settings.categoryPageConfig,
      contactPageStyleId:
        typeof body.contactPageStyleId === 'number'
          ? Math.max(1, Math.min(100, body.contactPageStyleId))
          : db.settings.contactPageStyleId,
      contactPageConfig:
        body.contactPageConfig && typeof body.contactPageConfig === 'object'
          ? sanitizeContactPageConfig(body.contactPageConfig as Partial<ContactPageConfig>)
          : db.settings.contactPageConfig,
      defaultPageStyleId:
        typeof body.defaultPageStyleId === 'number'
          ? Math.max(1, Math.min(100, body.defaultPageStyleId))
          : db.settings.defaultPageStyleId,
      defaultPostStyleId:
        typeof body.defaultPostStyleId === 'number'
          ? Math.max(1, Math.min(100, body.defaultPostStyleId))
          : db.settings.defaultPostStyleId,
      ajaxSearchStyleId:
        typeof body.ajaxSearchStyleId === 'number'
          ? Math.max(1, Math.min(100, body.ajaxSearchStyleId))
          : db.settings.ajaxSearchStyleId,
      ajaxSearchDesktopPlacement:
        typeof body.ajaxSearchDesktopPlacement === 'string'
          ? (body.ajaxSearchDesktopPlacement as AjaxSearchPlacement)
          : db.settings.ajaxSearchDesktopPlacement,
      ajaxSearchMobilePlacement:
        typeof body.ajaxSearchMobilePlacement === 'string'
          ? (body.ajaxSearchMobilePlacement as AjaxSearchPlacement)
          : db.settings.ajaxSearchMobilePlacement,
      cartWidgetStyleId:
        typeof body.cartWidgetStyleId === 'number'
          ? Math.max(1, Math.min(100, body.cartWidgetStyleId))
          : db.settings.cartWidgetStyleId,
      cartDesktopPlacement:
        typeof body.cartDesktopPlacement === 'string'
          ? (body.cartDesktopPlacement as CartWidgetPlacement)
          : db.settings.cartDesktopPlacement,
      cartMobilePlacement:
        typeof body.cartMobilePlacement === 'string'
          ? (body.cartMobilePlacement as CartWidgetPlacement)
          : db.settings.cartMobilePlacement,
      buttonStyleId:
        typeof body.buttonStyleId === 'number'
          ? Math.max(1, Math.min(200, body.buttonStyleId))
          : db.settings.buttonStyleId,
      buttonColors:
        body.buttonColors && typeof body.buttonColors === 'object'
          ? sanitizeButtonColorsConfig(body.buttonColors as Partial<ButtonCustomColorsConfig>)
          : db.settings.buttonColors || DEFAULT_BUTTON_COLORS_CONFIG,
      productPageStyleId:
        typeof body.productPageStyleId === 'number'
          ? Math.max(1, Math.min(100, body.productPageStyleId))
          : db.settings.productPageStyleId,
      productReviewStyleId:
        typeof body.productReviewStyleId === 'number'
          ? Math.max(1, Math.min(100, body.productReviewStyleId))
          : db.settings.productReviewStyleId,
      productDescriptionStyleId:
        typeof body.productDescriptionStyleId === 'number'
          ? Math.max(1, Math.min(100, body.productDescriptionStyleId))
          : db.settings.productDescriptionStyleId,
      productPageColors:
        body.productPageColors && typeof body.productPageColors === 'object'
          ? sanitizeProductPageColorsConfig(
              body.productPageColors as Partial<ProductPageColorOverrideConfig>,
            )
          : db.settings.productPageColors || DEFAULT_PRODUCT_PAGE_COLORS_CONFIG,
      productDescriptionColors:
        body.productDescriptionColors && typeof body.productDescriptionColors === 'object'
          ? sanitizeProductDescColorsConfig(
              body.productDescriptionColors as Partial<ProductDescriptionColorsConfig>,
            )
          : db.settings.productDescriptionColors || DEFAULT_PRODUCT_DESC_COLORS_CONFIG,
      cartColors:
        body.cartColors && typeof body.cartColors === 'object'
          ? sanitizeCartColorsConfig(body.cartColors as Partial<CartCustomColorsConfig>)
          : db.settings.cartColors || DEFAULT_CART_COLORS_CONFIG,
      logoColors:
        body.logoColors && typeof body.logoColors === 'object'
          ? sanitizeLogoColorsConfig(body.logoColors as Partial<LogoCustomColorsConfig>)
          : db.settings.logoColors || DEFAULT_LOGO_COLORS_CONFIG,
      typographySizes:
        body.typographySizes && typeof body.typographySizes === 'object'
          ? sanitizeTypographySizesConfig(body.typographySizes as Partial<TypographySizesConfig>)
          : db.settings.typographySizes || DEFAULT_TYPOGRAPHY_SIZES_CONFIG,
      upiDirectConfig:
        body.upiDirectConfig && typeof body.upiDirectConfig === 'object'
          ? sanitizeUpiDirectConfig(body.upiDirectConfig as Partial<UpiDirectConfig>)
          : db.settings.upiDirectConfig || DEFAULT_UPI_DIRECT_CONFIG,
      mediaLibrary: Array.isArray(body.mediaLibrary)
        ? sanitizeMediaLibrary(body.mediaLibrary)
        : db.settings.mediaLibrary || [],
      mediaTrash: db.settings.mediaTrash || [],
      savedSizeCharts: Array.isArray(body.savedSizeCharts)
        ? sanitizeSavedSizeCharts(body.savedSizeCharts)
        : db.settings.savedSizeCharts || [],
      savedProductSpecTemplates: Array.isArray(body.savedProductSpecTemplates)
        ? sanitizeSavedProductSpecTemplates(body.savedProductSpecTemplates)
        : db.settings.savedProductSpecTemplates || [],
      customShortcodes: Array.isArray(body.customShortcodes)
        ? sanitizeCustomShortcodes(body.customShortcodes)
        : db.settings.customShortcodes || [],
      globalShowAddToCart:
        typeof body.globalShowAddToCart === 'boolean'
          ? body.globalShowAddToCart
          : db.settings.globalShowAddToCart,
      globalShowBuyNow:
        typeof body.globalShowBuyNow === 'boolean'
          ? body.globalShowBuyNow
          : db.settings.globalShowBuyNow,
      storefrontFeatures:
        body.storefrontFeatures && typeof body.storefrontFeatures === 'object'
          ? sanitizeStorefrontFeatures(body.storefrontFeatures as Partial<StorefrontFeaturesConfig>)
          : sanitizeStorefrontFeatures(db.settings.storefrontFeatures),
      theme:
        body.theme && typeof body.theme === 'object'
          ? sanitizeThemeConfig(body.theme as Partial<ThemeTypographyAndColorConfig>)
          : db.settings.theme,
      geolocationEnabled:
        typeof body.geolocationEnabled === 'boolean'
          ? body.geolocationEnabled
          : db.settings.geolocationEnabled,
      hideOutOfStock:
        typeof body.hideOutOfStock === 'boolean'
          ? body.hideOutOfStock
          : db.settings.hideOutOfStock,
      currency: body.currency ?? db.settings.currency,
      gateways: body.gateways ?? db.settings.gateways,
      shiprocket: body.shiprocket ?? db.settings.shiprocket,
      shippingMethods: Array.isArray(body.shippingMethods)
        ? (body.shippingMethods as ShippingMethodOption[])
        : db.settings.shippingMethods,
      courierPartners: Array.isArray(body.courierPartners)
        ? (body.courierPartners as CourierPartnerConfig[])
        : db.settings.courierPartners,
      storefrontShipping:
        body.storefrontShipping && typeof body.storefrontShipping === 'object'
          ? sanitizeStorefrontShipping(
              body.storefrontShipping as Partial<StorefrontShippingDisplayConfig>,
            )
          : db.settings.storefrontShipping,
      email:
        body.email && typeof body.email === 'object'
          ? {
              ...db.settings.email,
              ...(body.email as Partial<StoreSettings['email']>),
              templates: {
                ...DEFAULT_EMAIL_TEMPLATES,
                ...(db.settings.email.templates || {}),
                ...((body.email as Partial<StoreSettings['email']>)?.templates || {}),
              },
              emailLayout: sanitizeEmailLayoutConfig(
                (body.email as Partial<StoreSettings['email']>)?.emailLayout ||
                  db.settings.email.emailLayout,
              ),
            }
          : db.settings.email,
      sms:
        body.sms && typeof body.sms === 'object'
          ? sanitizeSmsConfig(body.sms)
          : sanitizeSmsConfig(db.settings.sms),
      auth: nextAuth,
      homepage: body.homepage ?? db.settings.homepage,
      menu: sanitizedMenu ?? db.settings.menu,
      reviews: body.reviews ?? db.settings.reviews,
      shippingZones: body.shippingZones ?? db.settings.shippingZones,
      shippingClasses: body.shippingClasses ?? db.settings.shippingClasses,
      tax: body.tax ?? db.settings.tax,
      invoice: body.invoice ?? db.settings.invoice,
      marketing: body.marketing ?? db.settings.marketing,
      multiSeller: body.multiSeller ?? db.settings.multiSeller,
    });
    saveDatabase(db);
    res.json({settings: db.settings});
  });

  // Admin Inquiries & Email Logs
  app.get('/api/admin/notifications', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({
      subscribers: db.subscribers,
      emailLogs: db.emailLogs,
      inquiries: db.inquiries,
    });
  });

  app.post('/api/admin/email-preview', requireAdmin, (req, res) => {
    const body = (req.body || {}) as {
      scenario?: EmailTestScenarioId;
      testNote?: string;
      layoutOverride?: unknown;
      orderId?: string;
      customSubject?: string;
      customBody?: string;
    };
    const db = loadDatabase();
    const scenario: EmailTestScenarioId = body.scenario || 'order_confirmation';
    const layoutOverride = body.layoutOverride
      ? sanitizeEmailLayoutConfig(body.layoutOverride)
      : undefined;
    const matchedOrder = body.orderId ? db.orders.find((o) => o.id === body.orderId) : undefined;
    const rendered = matchedOrder
      ? renderBrandedOrderEmail({
          db,
          dirs: {dataDir: DATA_DIR, uploadsDir: UPLOADS_DIR, assetsImagesDir: ASSETS_IMAGES_DIR},
          order: matchedOrder,
          scenario,
          customSubject: body.customSubject,
          customBody: body.customBody,
          customTestNote: body.testNote,
          renderMode: 'inline_data',
          layoutOverride,
        })
      : renderTestEmailForScenario({
          db,
          dirs: {dataDir: DATA_DIR, uploadsDir: UPLOADS_DIR, assetsImagesDir: ASSETS_IMAGES_DIR},
          scenario,
          testNote: body.testNote,
          renderMode: 'inline_data',
          layoutOverride,
        });
    res.json({
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });
  });

  app.post('/api/admin/notifications/test', requireAdmin, async (req, res) => {
    const body = (req.body || {}) as {
      to?: unknown;
      scenario?: EmailTestScenarioId;
      testNote?: unknown;
      layoutOverride?: unknown;
    };
    const to = String(body.to || '').trim();
    if (!isValidEmail(to)) {
      res.status(400).json({error: 'Enter a valid recipient email address.'});
      return;
    }
    const db = loadDatabase();
    const scenario: EmailTestScenarioId = body.scenario || 'order_confirmation';
    const testNote = typeof body.testNote === 'string' ? body.testNote.trim().slice(0, 600) : '';
    const layoutOverride = body.layoutOverride
      ? sanitizeEmailLayoutConfig(body.layoutOverride)
      : undefined;
    const rendered = renderTestEmailForScenario({
      db,
      dirs: {dataDir: DATA_DIR, uploadsDir: UPLOADS_DIR, assetsImagesDir: ASSETS_IMAGES_DIR},
      scenario,
      testNote,
      renderMode: 'cid',
      layoutOverride,
    });
    const log = await dispatchEmail(db, {
      to,
      subject: `[TEST] ${rendered.subject}`,
      text: rendered.text,
      html: rendered.html,
      attachments: rendered.attachments,
      type: 'test',
    });
    saveDatabase(db);
    res.json({log});
  });

  app.post('/api/admin/notifications/broadcast', requireAdmin, async (req, res) => {
    const body = req.body as {subject?: unknown; message?: unknown; productId?: unknown};
    const subject = String(body.subject || '').trim();
    const message = String(body.message || '').trim();
    const productId = String(body.productId || 'all').trim();

    if (!subject || !message) {
      res.status(400).json({error: 'Subject and notification message are required.'});
      return;
    }

    const db = loadDatabase();
    const targets = db.subscribers.filter(
      (s) => productId === 'all' || s.productId === productId || s.productId === 'all',
    );
    const uniqueEmails = Array.from(new Set(targets.map((t) => t.email)));

    const logs: EmailDispatchLog[] = [];
    for (const recipient of uniqueEmails) {
      const log = await dispatchEmail(db, {
        to: recipient,
        subject,
        text: message,
        type: 'product_alert',
      });
      logs.push(log);
    }
    for (const sub of targets) {
      sub.notifiedAt = new Date().toISOString();
    }
    saveDatabase(db);

    res.json({sentCount: uniqueEmails.length, logs});
  });

  // Admin SMS Providers, Logs, Test & Custom/Bulk SMS Endpoints
  app.get('/api/admin/sms', requireRoles('super_admin', 'order_fulfillment', 'support'), (_req, res) => {
    const db = loadDatabase();
    res.json({
      smsLogs: Array.isArray(db.smsLogs) ? db.smsLogs : [],
      smsEnvStatus: getSmsEnvStatusMap(sanitizeSmsConfig(db.settings.sms)),
    });
  });

  app.post('/api/admin/sms/test', requireRoles('super_admin', 'order_fulfillment', 'support'), async (req, res) => {
    const body = (req.body || {}) as {
      to?: unknown;
      triggerKey?: SmsTriggerKey;
      message?: unknown;
    };
    const to = String(body.to || '').trim();
    if (!to) {
      res.status(400).json({error: 'Enter a valid recipient phone number.'});
      return;
    }
    const db = loadDatabase();
    const smsCfg = sanitizeSmsConfig(db.settings.sms);
    const triggerKey: SmsTriggerKey = body.triggerKey || 'order_confirmation';
    const rawTemplate =
      typeof body.message === 'string' && body.message.trim()
        ? body.message.trim().slice(0, 480)
        : smsCfg.templates[triggerKey]?.body || 'Test SMS from {{storeName}}';

    const message = renderSmsTemplate(
      rawTemplate,
      {
        storeName: db.settings.websiteName || 'Advitya Sanatani Store',
        orderNumber: 'TEST-1001',
        customerName: 'Valued Devotee',
        totalAmount: '1499',
        statusLabel: 'Shipped',
        courierName: 'BlueDart',
        awbCode: 'BD987654321',
        trackingUrl: db.settings.siteUrl ? `${db.settings.siteUrl}/track-order` : '',
        refundAmount: '499',
        upiTxnId: '412345678901',
        reviewUrl: db.settings.siteUrl || '',
        otpCode: '482910',
        customNote: 'This is a test SMS verifying your gateway setup.',
      },
      db.settings.customShortcodes,
    );

    const log = await dispatchSms(db, {
      to,
      message: `[TEST] ${message}`,
      triggerKey: 'test',
      dltTemplateId: smsCfg.templates[triggerKey]?.dltTemplateId,
      forceWhenMasterOff: true,
    });
    saveDatabase(db);
    res.json({log});
  });

  app.post('/api/admin/sms/send-custom', requireRoles('super_admin', 'support'), async (req, res) => {
    const body = (req.body || {}) as {
      recipients?: unknown;
      message?: unknown;
    };
    const message = String(body.message || '').trim().slice(0, 480);
    const rawRecipients = Array.isArray(body.recipients)
      ? body.recipients.map((r) => String(r || '').trim())
      : String(body.recipients || '')
          .split(/[\n,;]+/)
          .map((r) => r.trim());
    const recipients = Array.from(new Set(rawRecipients.filter(Boolean))).slice(0, 50);

    if (recipients.length === 0 || !message) {
      res.status(400).json({error: 'Enter at least one phone number and an SMS message.'});
      return;
    }

    const db = loadDatabase();
    const smsCfg = sanitizeSmsConfig(db.settings.sms);
    if (!smsCfg.enabled || !smsCfg.triggers.custom_broadcast) {
      res.status(400).json({
        error: 'Enable both Master SMS and "Custom / Broadcast SMS" toggle before sending.',
      });
      return;
    }

    const renderedMsg = renderSmsTemplate(
      message,
      {
        storeName: db.settings.websiteName || 'Advitya Sanatani Store',
        customNote: message,
      },
      db.settings.customShortcodes,
    );

    const logs: SmsDispatchLog[] = [];
    for (const phone of recipients) {
      const log = await dispatchSms(db, {
        to: phone,
        message: renderedMsg,
        triggerKey: 'custom_broadcast',
        dltTemplateId: smsCfg.templates.custom_broadcast?.dltTemplateId,
      });
      logs.push(log);
    }
    saveDatabase(db);
    res.json({sentCount: logs.length, logs});
  });

  // Database Status, Connection Test, Safe Auto-Backup & Upgrade Sync, Readable JSON/CSV Backups
  app.get('/api/admin/database/status', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json(getDbStatusSummary(DATA_DIR, UPLOADS_DIR, ROOT_DIR, db));
  });

  app.post('/api/admin/database/test-connection', requireAdmin, async (req, res) => {
    const body = (req.body || {}) as {
      engine?: SupportedDbClient;
      overrideTarget?: Partial<ExternalDbTargetConfig>;
    };
    const result = await testExternalDbConnection(DATA_DIR, {
      engine:
        body.engine === 'sqlite' || body.engine === 'mysql' || body.engine === 'postgres'
          ? body.engine
          : undefined,
      overrideTarget: body.overrideTarget,
    });
    res.json(result);
  });

  app.get('/api/admin/database/replication-config', requireAdmin, (_req, res) => {
    res.json({replication: getPublicReplicationView(DATA_DIR)});
  });

  app.put('/api/admin/database/replication-config', requireAdmin, (req, res) => {
    const body = (req.body || {}) as {
      autoSyncMainToSqlite?: boolean;
      autoMirrorBetweenEngines?: boolean;
      autoFailoverToSqlite?: boolean;
      mysql?: Partial<ExternalDbTargetConfig> & {clearPassword?: boolean};
      postgres?: Partial<ExternalDbTargetConfig> & {clearPassword?: boolean};
    };
    saveDbReplicationConfig(DATA_DIR, body);
    const db = loadDatabase();
    res.json({
      ok: true,
      replication: getPublicReplicationView(DATA_DIR),
      status: getDbStatusSummary(DATA_DIR, UPLOADS_DIR, ROOT_DIR, db),
    });
  });

  app.post('/api/admin/database/cross-sync', requireAdmin, async (req, res) => {
    const body = (req.body || {}) as {
      source?: SyncEngineId;
      targets?: Array<'sqlite' | 'mysql' | 'postgres' | 'local_json'>;
    };
    const allowedSources: SyncEngineId[] = ['active_node', 'sqlite', 'mysql', 'postgres', 'local_json'];
    const allowedTargets: Array<'sqlite' | 'mysql' | 'postgres' | 'local_json'> = [
      'sqlite',
      'mysql',
      'postgres',
      'local_json',
    ];
    const source: SyncEngineId = allowedSources.includes(body.source as SyncEngineId)
      ? (body.source as SyncEngineId)
      : 'active_node';
    const targets = Array.isArray(body.targets)
      ? body.targets.filter((t): t is 'sqlite' | 'mysql' | 'postgres' | 'local_json' =>
          allowedTargets.includes(t),
        )
      : (['sqlite'] as Array<'sqlite' | 'mysql' | 'postgres' | 'local_json'>);

    if (targets.length === 0) {
      res.status(400).json({error: 'Select at least one target database to sync or restore.'});
      return;
    }

    try {
      const currentDb = loadDatabase();
      const result = await syncBetweenEngines({
        dataDir: DATA_DIR,
        currentDb,
        source,
        targets,
        mergeSettingsFn: mergeSettings,
        hydrateProductsFn: hydrateProducts,
        applyToMemoryAndSaveFn: (nextDb) => {
          saveDatabase(nextDb);
        },
        reason: `cross-sync-${source}`,
      });
      if (source === 'mysql' || source === 'postgres') {
        await pullUploadedFilesFromTargetEngine(DATA_DIR, source, [
          UPLOADS_DIR,
          MEDIA_VAULT_DIR,
          LEGACY_UPLOADS_DIR,
        ]).catch(() => {});
      } else {
        restoreAllUploadedFilesToDisk(DATA_DIR, [UPLOADS_DIR, MEDIA_VAULT_DIR, LEGACY_UPLOADS_DIR]);
      }
      const updatedDb = loadDatabase();
      const status = getDbStatusSummary(DATA_DIR, UPLOADS_DIR, ROOT_DIR, updatedDb);
      res.json({...result, status});
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Cross-database sync/restore failed.',
      });
    }
  });

  app.post('/api/admin/database/sync-upgrade', requireAdmin, async (_req, res) => {
    const db = loadDatabase();
    const result = await runSafeDatabaseUpgradeAndSync({
      dataDir: DATA_DIR,
      db,
      mergeSettingsFn: mergeSettings,
      hydrateProductsFn: hydrateProducts,
      saveDatabaseFn: saveDatabase,
      reason: 'pre-upgrade',
    });
    const status = getDbStatusSummary(DATA_DIR, UPLOADS_DIR, ROOT_DIR, db);
    res.json({...result, status});
  });

  app.post('/api/admin/clear-cache', requireAdmin, (_req, res) => {
    try {
      const clearedImageFiles = purgeAllImageCache(DATA_DIR);
      const db = loadDatabase();
      saveDatabase(db);
      const cacheVersion = getStoreCacheVersion();
      res.setHeader('X-Store-Cache-Version', cacheVersion);
      res.json({
        ok: true,
        clearedImageFiles,
        cacheVersion,
        clearedAt: new Date().toISOString(),
        message: `Cache cleared (${clearedImageFiles} cached image variant${clearedImageFiles === 1 ? '' : 's'} removed). Storefront will now show the latest saved changes.`,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Could not clear cache.',
      });
    }
  });

  // === SEO, Search Engines (Google / Bing / Yahoo / Yandex), IndexNow, Broken Link Scanner & Reports ===
  const getSeoDirs = () => ({
    dataDir: DATA_DIR,
    uploadsDir: UPLOADS_DIR,
    mediaVaultDir: MEDIA_VAULT_DIR,
    legacyUploadsDir: LEGACY_UPLOADS_DIR,
    assetsImagesDir: ASSETS_IMAGES_DIR,
  });

  app.get('/api/admin/seo/overview', requireRoles('super_admin', 'catalog_manager'), (_req, res) => {
    const db = loadDatabase();
    const baseUrl = (db.settings.siteUrl || getBaseAppUrl()).replace(/\/+$/, '');
    const seo = sanitizeSeoSuiteConfig(db.settings.seo);
    const {xml: sitemapPreview} = generateSitemapXml(db, baseUrl);
    const robotsPreview = generateRobotsTxt(db, baseUrl);
    const report = buildSeoAuditReport(DATA_DIR, db, baseUrl);
    const broken = readBrokenLinksState(DATA_DIR);
    const submissions = readSeoSubmissionLogs(DATA_DIR);
    res.json({
      ok: true,
      siteUrl: db.settings.siteUrl || '',
      baseUrl,
      seo,
      report,
      brokenIssues: broken.issues,
      brokenHistory: broken.history,
      submissions,
      sitemapPreview,
      robotsPreview,
    });
  });

  app.put('/api/admin/seo/config', requireRoles('super_admin', 'catalog_manager'), (req, res) => {
    const db = loadDatabase();
    const body = req.body as {siteUrl?: string; seo?: Partial<SeoSuiteConfig>};
    if (body.siteUrl !== undefined) {
      db.settings.siteUrl = String(body.siteUrl).trim().slice(0, 200);
    }
    db.settings.seo = sanitizeSeoSuiteConfig(body.seo, db.settings.seo);
    if (!db.settings.seo.indexNowKey) {
      db.settings.seo.indexNowKey = generateIndexNowKey();
    }
    const baseUrl = (db.settings.siteUrl || getBaseAppUrl()).replace(/\/+$/, '');
    const gen = writeSeoStaticFiles(DATA_DIR, db, baseUrl);
    db.settings.seo.lastSitemapGeneratedAt = gen.generatedAt;
    db.settings.seo.lastRobotsGeneratedAt = gen.generatedAt;
    saveDatabase(db);
    const report = buildSeoAuditReport(DATA_DIR, db, baseUrl);
    res.json({
      ok: true,
      siteUrl: db.settings.siteUrl || '',
      seo: db.settings.seo,
      report,
      sitemapPreview: generateSitemapXml(db, baseUrl).xml,
      robotsPreview: generateRobotsTxt(db, baseUrl),
      message: 'SEO settings saved and sitemap.xml + robots.txt regenerated.',
    });
  });

  app.post('/api/admin/seo/generate-files', requireRoles('super_admin', 'catalog_manager'), (_req, res) => {
    const db = loadDatabase();
    const baseUrl = (db.settings.siteUrl || getBaseAppUrl()).replace(/\/+$/, '');
    const gen = writeSeoStaticFiles(DATA_DIR, db, baseUrl);
    const currentSeo = sanitizeSeoSuiteConfig(db.settings.seo);
    if (!currentSeo.indexNowKey) {
      currentSeo.indexNowKey = generateIndexNowKey();
    }
    db.settings.seo = {
      ...currentSeo,
      lastSitemapGeneratedAt: gen.generatedAt,
      lastRobotsGeneratedAt: gen.generatedAt,
    };
    saveDatabase(db);
    res.json({
      ok: true,
      sitemapUrlCount: gen.sitemapUrlCount,
      generatedAt: gen.generatedAt,
      sitemapPreview: generateSitemapXml(db, baseUrl).xml,
      robotsPreview: generateRobotsTxt(db, baseUrl),
      report: buildSeoAuditReport(DATA_DIR, db, baseUrl),
      message: `Generated sitemap.xml (${gen.sitemapUrlCount} URLs) and robots.txt for Google, Bing, Yahoo & Yandex.`,
    });
  });

  app.post('/api/admin/seo/submit-urls', requireRoles('super_admin', 'catalog_manager'), async (req, res) => {
    try {
      const db = loadDatabase();
      const baseUrl = (db.settings.siteUrl || getBaseAppUrl()).replace(/\/+$/, '');
      const requested = Array.isArray((req.body as {urls?: unknown[]})?.urls)
        ? (req.body as {urls: unknown[]}).urls.map(String).filter(Boolean)
        : [];
      const urlsToSubmit =
        requested.length > 0
          ? requested
          : collectSitemapEntries(db, baseUrl).map((e) => e.loc);
      const logEntry = await submitUrlsToSearchEngines(
        DATA_DIR,
        db,
        urlsToSubmit,
        requested.length === 1 ? 'update' : 'manual_batch',
        baseUrl,
      );
      res.json({
        ok: true,
        log: logEntry,
        submissions: readSeoSubmissionLogs(DATA_DIR),
        report: buildSeoAuditReport(DATA_DIR, db, baseUrl),
        message: `Processed ${logEntry.urlCount} URL(s) across Google sitemap, Bing, Yahoo & Yandex IndexNow.`,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to submit URLs to search engines.',
      });
    }
  });

  app.post('/api/admin/seo/scan-broken-links', requireRoles('super_admin', 'catalog_manager'), async (_req, res) => {
    try {
      const db = loadDatabase();
      const baseUrl = (db.settings.siteUrl || getBaseAppUrl()).replace(/\/+$/, '');
      const result = await scanBrokenLinks(db, getSeoDirs(), baseUrl);
      saveDatabase(db);
      res.json({
        ok: true,
        scannedCount: result.scannedCount,
        scannedAt: result.scannedAt,
        brokenIssues: result.issues,
        brokenHistory: readBrokenLinksState(DATA_DIR).history,
        report: buildSeoAuditReport(DATA_DIR, db, baseUrl),
        message:
          result.issues.length === 0
            ? `Scanned ${result.scannedCount} link(s) & images — no broken links found!`
            : `Scanned ${result.scannedCount} link(s) & images — found ${result.issues.length} broken link(s).`,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Broken link scan failed.',
      });
    }
  });

  app.post('/api/admin/seo/repair-broken-links', requireRoles('super_admin', 'catalog_manager'), (req, res) => {
    const db = loadDatabase();
    const baseUrl = (db.settings.siteUrl || getBaseAppUrl()).replace(/\/+$/, '');
    const selectedIds = Array.isArray((req.body as {ids?: unknown[]})?.ids)
      ? (req.body as {ids: unknown[]}).ids.map(String)
      : undefined;
    const result = repairBrokenLinks(DATA_DIR, db, getSeoDirs(), selectedIds);
    if (result.repairedCount > 0) {
      saveDatabase(db);
      writeSeoStaticFiles(DATA_DIR, db, baseUrl);
    }
    res.json({
      ok: true,
      repairedCount: result.repairedCount,
      brokenIssues: result.remainingIssues,
      brokenHistory: readBrokenLinksState(DATA_DIR).history,
      report: buildSeoAuditReport(DATA_DIR, db, baseUrl),
      message:
        result.repairedCount > 0
          ? `Auto-repaired ${result.repairedCount} broken link(s). ${result.remainingIssues.length} remain.`
          : 'No automatic repair match found for the remaining broken link(s). You can remove them safely.',
    });
  });

  app.post('/api/admin/seo/remove-broken-links', requireRoles('super_admin', 'catalog_manager'), (req, res) => {
    const db = loadDatabase();
    const baseUrl = (db.settings.siteUrl || getBaseAppUrl()).replace(/\/+$/, '');
    const selectedIds = Array.isArray((req.body as {ids?: unknown[]})?.ids)
      ? (req.body as {ids: unknown[]}).ids.map(String)
      : undefined;
    const result = removeBrokenLinks(DATA_DIR, db, selectedIds, false);
    if (result.removedCount > 0) {
      saveDatabase(db);
      writeSeoStaticFiles(DATA_DIR, db, baseUrl);
    }
    res.json({
      ok: true,
      removedCount: result.removedCount,
      brokenIssues: result.remainingIssues,
      brokenHistory: readBrokenLinksState(DATA_DIR).history,
      report: buildSeoAuditReport(DATA_DIR, db, baseUrl),
      message: `Removed ${result.removedCount} broken link(s) and updated sitemap.xml.`,
    });
  });

  app.get('/api/admin/seo/report/download', requireRoles('super_admin', 'catalog_manager'), (req, res) => {
    const db = loadDatabase();
    const baseUrl = (db.settings.siteUrl || getBaseAppUrl()).replace(/\/+$/, '');
    const report = buildSeoAuditReport(DATA_DIR, db, baseUrl);
    const brokenState = readBrokenLinksState(DATA_DIR);
    const allBroken = [...brokenState.issues, ...brokenState.history];
    const fmt = String(req.query.format || 'html').toLowerCase();
    const stamp = new Date().toISOString().slice(0, 10);

    if (fmt === 'json') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="seo-report-${stamp}.json"`);
      res.send(JSON.stringify({report, brokenIssues: allBroken, submissions: readSeoSubmissionLogs(DATA_DIR)}, null, 2));
      return;
    }
    if (fmt === 'csv') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="seo-report-${stamp}.csv"`);
      res.send(formatSeoReportCsv(report, allBroken));
      return;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="seo-report-${stamp}.html"`);
    res.send(formatSeoReportHtml(report, allBroken, db.settings.websiteName));
  });

  app.get('/api/admin/backup/download', requireAdmin, (req, res) => {
    const db = loadDatabase();
    writeLatestReadableBackups(DATA_DIR, db);
    const fmt = String(req.query.format || 'json').toLowerCase() === 'csv' ? 'csv' : 'json';
    const fileParam = typeof req.query.file === 'string' ? req.query.file : undefined;
    const fileData = readSafeBackupFile(DATA_DIR, fileParam, fmt);
    if (!fileData) {
      res.status(404).json({error: 'Backup file not found.'});
      return;
    }
    res.setHeader('Content-Type', fileData.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${fileData.filename}"`);
    res.send(fileData.content);
  });

  app.post('/api/admin/backup/inspect', requireAdmin, (req, res) => {
    const {format, content} = req.body as {
      format?: 'json' | 'csv';
      content?: string;
    };
    if (!content || typeof content !== 'string') {
      res.status(400).json({error: 'Backup file content is required.'});
      return;
    }
    const resolvedFormat: 'json' | 'csv' =
      format === 'csv' || (!format && content.trimStart().startsWith('record_type,'))
        ? 'csv'
        : 'json';

    try {
      const parsed = parseReadableBackupPayload(resolvedFormat, content);
      const db = loadDatabase();
      const diff = compareBackupWithLiveDatabase(db, parsed);
      res.json({
        ok: true,
        summary: parsed.summary,
        diff,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not inspect backup file.',
      });
    }
  });

  app.post('/api/admin/backup/restore', requireAdmin, async (req, res) => {
    const {
      format,
      content,
      mode,
      sections,
      restoreStrategy,
      selectedItemKeys,
      overwriteModified,
    } = req.body as {
      format?: 'json' | 'csv';
      content?: string;
      mode?: 'settings_only' | 'full';
      sections?: BackupRestoreSectionKey[];
      restoreStrategy?: BackupRestoreStrategy;
      selectedItemKeys?: string[];
      overwriteModified?: boolean;
    };
    if (!content || typeof content !== 'string') {
      res.status(400).json({error: 'Backup file content is required.'});
      return;
    }
    const resolvedFormat: 'json' | 'csv' =
      format === 'csv' || (!format && content.trimStart().startsWith('record_type,'))
        ? 'csv'
        : 'json';

    const allowedStrategies = new Set<BackupRestoreStrategy>([
      'restore_missing',
      'merge',
      'replace_full',
    ]);
    const strategy: BackupRestoreStrategy =
      restoreStrategy && allowedStrategies.has(restoreStrategy)
        ? restoreStrategy
        : 'replace_full';

    try {
      const parsed = parseReadableBackupPayload(resolvedFormat, content);
      const db = loadDatabase();

      // Determine validated target sections
      const allowSet = new Set<BackupRestoreSectionKey>(ALL_BACKUP_RESTORE_SECTIONS);
      let targetSections: BackupRestoreSectionKey[] = [];
      if (Array.isArray(sections) && sections.length > 0) {
        targetSections = sections.filter((s): s is BackupRestoreSectionKey => allowSet.has(s));
      } else if (strategy !== 'replace_full' || mode === 'full') {
        targetSections = [...ALL_BACKUP_RESTORE_SECTIONS];
      } else {
        targetSections = ['settings_core', 'theme_design', 'homepage_cms', 'navigation_menu'];
      }

      const validatedItemKeys = Array.isArray(selectedItemKeys)
        ? selectedItemKeys.filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
        : undefined;

      if (
        targetSections.length === 0 &&
        (!validatedItemKeys || validatedItemKeys.length === 0)
      ) {
        res.status(400).json({
          error: 'Select at least one backup section or item to restore.',
        });
        return;
      }

      // Always create an automatic safety snapshot BEFORE restoring or merging
      const safetyBackup = createTimestampedBackupSnapshot(DATA_DIR, db, 'pre-restore');

      const restoreStats = applySmartBackupRestore({
        db,
        parsed,
        strategy,
        selectedSections: targetSections,
        selectedItemKeys: validatedItemKeys,
        overwriteModified: overwriteModified === true,
        mergeSettingsFn: mergeSettings,
        hydrateProductsFn: hydrateProducts,
      });

      saveDatabase(db);
      const externalSync = await syncSnapshotToExternalDb(dataDirSafe(), db, 'backup-restore');
      const status = getDbStatusSummary(DATA_DIR, UPLOADS_DIR, ROOT_DIR, db);

      res.json({
        ok: true,
        format: resolvedFormat,
        strategy: restoreStats.strategy,
        appliedSections: restoreStats.appliedSections,
        restoredKeysCount: restoreStats.restoredSettingKeysCount,
        restoredMissingCount: restoreStats.restoredMissingCount,
        mergedModifiedCount: restoreStats.mergedModifiedCount,
        preservedLiveOnlyCount: restoreStats.preservedLiveOnlyCount,
        safetyBackup,
        externalSync,
        websiteName: db.settings.websiteName,
        status,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to parse or restore backup file.',
      });
    }
  });

  function dataDirSafe(): string {
    return DATA_DIR;
  }

  // PHP Source & ZIP Bundle
  app.get('/api/admin/php-bundle', requireAdmin, (_req, res) => {
    if (!fs.existsSync(PHP_EXPORT_DIR)) {
      res.json({files: []});
      return;
    }
    const db = loadDatabase();
    writeLatestReadableBackups(DATA_DIR, db);
    const descriptions: Record<string, string> = {
      'schema.sql': 'MySQL database schema & seeded catalog',
      'config.php': 'PDO MySQL connection, currency, Shiprocket & email helpers',
      'index.php': 'Storefront with alternating All -> 1/2+1/2 -> Category -> 1/2+1/2 -> 1 Full Banner rhythm',
      'category.php': 'Category showcase page with Low-to-High, High-to-Low & New-to-Latest sorting',
      'product.php': 'Nirakar Rudraksha PDP with Shiprocket PIN check & stock alerts',
      'cart.php': 'Cart & checkout with Indian gateways, Prepaid gift & COD',
      'track.php': 'Order tracking page using Order ID & Email/Phone',
      'about.php': 'Heritage Story & Craftsmanship page',
      'contact.php': 'Contact Us page integrated with store email',
      'policies.php': 'Privacy Policy, Terms & Conditions, Shipping & Returns',
      'account.php': 'Customer Email ID + Password & Forgot Password portal',
      'admin.php': 'WooCommerce-style PHP backend with Homepage CMS, Email+Pass & Forgot Password',
      'style.css': 'Complete theme stylesheet matching The Advitya & Sanatani Store',
      'README.md': 'Deployment guide for cPanel, Hostinger, XAMPP, and MySQL',
    };
    const files = fs
      .readdirSync(PHP_EXPORT_DIR)
      .filter((f) => !f.startsWith('.'))
      .sort()
      .map((filename) => {
        const resolved = path.resolve(PHP_EXPORT_DIR, filename);
        if (!resolved.startsWith(PHP_EXPORT_DIR + path.sep) || fs.statSync(resolved).isDirectory()) {
          return null;
        }
        return {
          filename,
          description: descriptions[filename] || 'PHP deployment file',
          content: fs.readFileSync(resolved, 'utf8'),
        };
      })
      .filter(Boolean);

    files.push({
      filename: 'CONFIGURATION_GUIDE.html',
      description: 'Illustrated SVG Guide: Products, Variations, Shiprocket, Global Couriers & PHP+MySQL',
      content: generateConfigurationGuideHtml(db.settings),
    });

    files.push({
      filename: 'database-dump.sql',
      description: 'Live MySQL dump generated from your current products & orders',
      content: generateSqlDump(db),
    });

    files.push({
      filename: 'backups/latest_settings_backup.json',
      description: 'Readable latest website settings, theme, CMS & catalog JSON backup (restore-ready)',
      content: generateReadableJsonBackup(db),
    });

    files.push({
      filename: 'backups/latest_settings_backup.csv',
      description: 'Readable spreadsheet CSV backup of all store settings, categories & products',
      content: generateReadableCsvBackup(db),
    });

    res.json({files});
  });

  app.get('/api/admin/download-bundle', requireAdmin, async (_req, res) => {
    const db = loadDatabase();
    writeLatestReadableBackups(DATA_DIR, db);
    const zip = new JSZip();
    const rootFolder = zip.folder('advitya-sanatani-php-website')!;

    if (fs.existsSync(PHP_EXPORT_DIR)) {
      for (const filename of fs.readdirSync(PHP_EXPORT_DIR)) {
        const resolved = path.resolve(PHP_EXPORT_DIR, filename);
        if (resolved.startsWith(PHP_EXPORT_DIR + path.sep) && fs.statSync(resolved).isFile()) {
          rootFolder.file(filename, fs.readFileSync(resolved));
        }
      }
    }

    rootFolder.file('CONFIGURATION_GUIDE.html', generateConfigurationGuideHtml(db.settings));
    rootFolder.file(
      'Configuration-Manual.pdf',
      await generateConfigurationManualPdfBuffer(db.settings),
    );
    rootFolder.file('database-dump.sql', generateSqlDump(db));
    rootFolder.file('backups/latest_settings_backup.json', generateReadableJsonBackup(db));
    rootFolder.file('backups/latest_settings_backup.csv', generateReadableCsvBackup(db));
    rootFolder.file(
      'data-backup.json',
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          products: db.products,
          orders: db.orders,
          settings: db.settings,
          subscribers: db.subscribers,
          inquiries: db.inquiries,
        },
        null,
        2,
      ),
    );

    const uploadsFolder = rootFolder.folder('uploads')!;
    restoreAllUploadedFilesToDisk(DATA_DIR, [UPLOADS_DIR, MEDIA_VAULT_DIR, LEGACY_UPLOADS_DIR]);
    const zippedNames = new Set<string>();
    for (const dir of [UPLOADS_DIR, MEDIA_VAULT_DIR, LEGACY_UPLOADS_DIR]) {
      if (!fs.existsSync(dir)) continue;
      for (const img of fs.readdirSync(dir)) {
        if (!isSafeStoredFilename(img) || zippedNames.has(img)) continue;
        const imgPath = path.resolve(dir, img);
        if (imgPath.startsWith(dir + path.sep) && fs.statSync(imgPath).isFile()) {
          uploadsFolder.file(img, fs.readFileSync(imgPath));
          zippedNames.add(img);
        }
      }
    }
    if (fs.existsSync(ASSETS_IMAGES_DIR)) {
      for (const img of fs.readdirSync(ASSETS_IMAGES_DIR)) {
        const imgPath = path.resolve(ASSETS_IMAGES_DIR, img);
        if (imgPath.startsWith(ASSETS_IMAGES_DIR + path.sep) && fs.statSync(imgPath).isFile()) {
          uploadsFolder.file(img, fs.readFileSync(imgPath));
        }
      }
    }

    const zipBuffer = await zip.generateAsync({type: 'nodebuffer', compression: 'DEFLATE'});
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="advitya-sanatani-php-website-with-db.zip"',
    );
    res.send(zipBuffer);
  });

  registerPromoRoutes({
    app,
    loadDatabase,
    saveDatabase,
    requireRoles,
    isValidEmail,
    dispatchEmail,
    getBaseAppUrl,
  });

  registerExtendedRoutes({
    app,
    dataDir: DATA_DIR,
    uploadsDir: UPLOADS_DIR,
    assetsImagesDir: ASSETS_IMAGES_DIR,
    loadDatabase,
    saveDatabase,
    requireAdmin,
    requireRoles,
    verifyCustomerToken: (req) => {
      const {token, fromCookie} = extractBearerOrCookieToken(req, CUSTOMER_COOKIE_NAME);
      if (!token) return null;
      if (fromCookie && !isCookieAuthMutationAllowed(req)) return null;
      const p = verifyTokenPayload(token, 'customer');
      return p ? {sub: p.sub, email: p.email} : null;
    },
    hashPassword,
    isValidEmail,
    isSafeImageUrl,
    sanitizeSlug,
    resolveUniqueProductSlug,
    escapeHtml,
    dispatchEmail,
    getShiprocketToken,
    triggerWebhooks,
    getBaseAppUrl,
  });

  registerVendorAndNewsletterRoutes({
    app,
    loadDatabase,
    saveDatabase,
    requireAdmin,
    hashPassword,
    verifyPassword,
    signToken,
    verifyTokenPayload,
    isValidEmail,
    isSafeImageUrl,
    sanitizeSlug,
    resolveUniqueProductSlug,
  });

  // Never expose private server data/trash/database directories via Vite dev server or static handlers
  app.use((req, res, next) => {
    let decodedPath = req.path || '';
    try {
      decodedPath = decodeURIComponent(decodedPath);
    } catch {
      // keep raw path
    }
    const lower = decodedPath.toLowerCase();
    if (
      lower === '/data' ||
      lower.startsWith('/data/') ||
      lower.includes('/data/trash/') ||
      lower.startsWith('/trash/') ||
      lower === '/trash'
    ) {
      res.status(404).end();
      return;
    }
    next();
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(
      '/assets',
      express.static(path.resolve(distDir, 'assets'), {
        maxAge: '365d',
        immutable: true,
        etag: true,
      }),
    );
    app.use(
      express.static(distDir, {
        maxAge: '1h',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Advitya Sanatani Store server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
