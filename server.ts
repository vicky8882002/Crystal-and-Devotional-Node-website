import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, {type NextFunction, type Request, type Response} from 'express';
import JSZip from 'jszip';
import nodemailer from 'nodemailer';
import QRCode from 'qrcode';
import {createServer as createViteServer} from 'vite';
import {
  DEFAULT_CURRENCY_CONFIG,
  type ActiveFestivalTheme,
  type AuthSecurityConfig,
  type BannerBlock,
  type CategoryHighlight,
  type ContactInquiry,
  type CourierEstimate,
  type CurrencyCode,
  type CustomerProfile,
  type EmailDispatchLog,
  type FestivalRuntimeInfo,
  type FestivalThemeKey,
  type GatewaySetting,
  type GoogleReviewsConfig,
  type HomepageContent,
  type IndianGatewayId,
  type MenuIconKey,
  type MenuItemConfig,
  type MenuLinkType,
  type MenuSubItemConfig,
  type Order,
  type OrderLineItem,
  type OrderStatus,
  type OtpEmailTemplate,
  type PageCountdownConfig,
  type PaymentMethod,
  type Product,
  type ProductNotificationSubscriber,
  type ProductStatus,
  type ProductVariant,
  type StoreSettings,
} from './src/lib/storeTypes.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'uploads');
const ASSETS_IMAGES_DIR = path.resolve(ROOT_DIR, 'src/assets/images');
const PHP_EXPORT_DIR = path.resolve(ROOT_DIR, 'php-website');
const STORE_FILE = path.resolve(DATA_DIR, 'store.json');

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');
function getSessionSecret(): string {
  return process.env.SESSION_SECRET || EPHEMERAL_SESSION_SECRET;
}

interface AdminCredential {
  email?: string;
  salt: string;
  hash: string;
  totpSecret?: string;
  pendingTotpSecret?: string;
  totpEnabled?: boolean;
  createdAt: string;
}

interface CustomerRecord extends CustomerProfile {
  salt: string;
  hash: string;
  totpSecret?: string;
  pendingTotpSecret?: string;
}

interface ResetCodeRecord {
  email: string;
  role: 'admin' | 'customer';
  purpose?: 'password_reset' | 'totp_recovery';
  otpHash: string;
  attempts?: number;
  expiresAt: number;
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  salt: string;
  hash: string;
  role: 'Super Admin' | 'Catalog Manager' | 'Order Fulfillment' | 'Support';
  isActive: boolean;
  totpSecret?: string | null;
  totpEnabled?: boolean;
  createdAt: string;
}

export interface ProductReviewRecord {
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

interface StoreDatabase {
  products: Product[];
  orders: Order[];
  nextOrderSeq: number;
  adminCredential: AdminCredential | null;
  adminUsers?: AdminUserRecord[];
  customers: CustomerRecord[];
  reviews?: ProductReviewRecord[];
  resetCodes: ResetCodeRecord[];
  inquiries: ContactInquiry[];
  settings: StoreSettings;
  subscribers: ProductNotificationSubscriber[];
  emailLogs: EmailDispatchLog[];
}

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
        'Exceptional solid brass Chola Ganesha idol from Kumbakonam. Heavy heirloom feel, quick Shiprocket delivery to Bengaluru, and courteous support.',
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
        'Checked the 5 Mukhi Nepal Rudraksha under magnifying glass—sharp natural clefts and unbleached sheen. Shiprocket parcel reached Pune in 48 hours.',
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
        'The chisel work and solid weight of the 7-inch Ganesha idol look straight out of a centuries-old sanctum. Arrived via Shiprocket in double-cushioned wooden packaging.',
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
  allowAdminSso: true,
  allowedAdminEmails: [],
  authenticatorAppEnabled: true,
  requireAuthenticatorForAdmin: false,
  otpTemplate: DEFAULT_OTP_TEMPLATE,
};

const DEFAULT_REVIEWS: ProductReviewRecord[] = [
  {
    id: 'rev-1',
    productId: 'prod-nirakar-zero-mukhi',
    customerName: 'Raghavendra Kulkarni',
    customerEmail: 'raghavendra.k@gmail.com',
    rating: 5,
    title: 'Authentic Himalayan Nirakar with X-Ray Certification',
    comment: 'The texture and natural clefts match ancient scriptures. The Gotra Sankalp certificate and complimentary 5 Mukhi bead on prepaid booking made this deeply sacred.',
    verifiedDevotee: true,
    createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
  },
  {
    id: 'rev-2',
    productId: 'prod-nirakar-zero-mukhi',
    customerName: 'Suresh Narayanan',
    customerEmail: 'snarayanan@yahoo.co.in',
    rating: 5,
    title: 'Calming Energy for Daily Japa & Meditation',
    comment: 'Holding this formless bead brings instant stillness during Sandhyavandanam. Packed safely in a traditional brass casket.',
    verifiedDevotee: true,
    createdAt: new Date(Date.now() - 25 * 86400000).toISOString(),
  },
  {
    id: 'rev-3',
    productId: 'prod-chola-brass-ganesha',
    customerName: 'Meenakshi Iyer',
    customerEmail: 'meenakshi.iyer@gmail.com',
    rating: 5,
    title: 'Lost-Wax Chola Murti of Museum Quality',
    comment: 'The detailing of Ganesha\'s modak and serene facial expression is breathtaking. Natural antique temple brass patina.',
    verifiedDevotee: true,
    createdAt: new Date(Date.now() - 18 * 86400000).toISOString(),
  },
  {
    id: 'rev-4',
    productId: 'prod-karungali-mala-108',
    customerName: 'Devika Rajagopal',
    customerEmail: 'devika.yoga@outlook.com',
    rating: 5,
    title: 'Genuine Unbleached Ebony Karungali 108',
    comment: 'Zero dye bleeding in water, dense natural black heartwood. Perfect weight and smooth knotting between every bead.',
    verifiedDevotee: true,
    createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
  },
  {
    id: 'rev-5',
    productId: 'prod-sphatik-shivling-pure',
    customerName: 'Dr. Siddharth Verma',
    customerEmail: 'siddharth.kashi@gmail.com',
    rating: 5,
    title: 'Ice-Cool Natural Quartz Crystal with Zero Bubbles',
    comment: 'Tested under polarized light—genuine rock crystal quartz. Perfect for daily Jalabhishek on the home mandir altar.',
    verifiedDevotee: true,
    createdAt: new Date(Date.now() - 8 * 86400000).toISOString(),
  },
];

const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'Advitya Sanatani Store',
  brandLogoUrl: '',
  reviewsEnabled: true,
  currency: DEFAULT_CURRENCY_CONFIG,
  gateways: DEFAULT_GATEWAYS,
  shiprocket: {
    enabled: true,
    pickupLocation: 'Primary',
    originPinCode: '221001',
    defaultWeightKg: 0.35,
  },
  email: {
    enabled: true,
    fromName: 'Advitya Sanatani Store',
    fromEmail: process.env.SMTP_FROM || 'orders@advityasanatani.in',
    smtpHost: process.env.SMTP_HOST || '',
    smtpPort: Number(process.env.SMTP_PORT || 587),
    smtpUser: process.env.SMTP_USER || '',
    sendOrderConfirmation: true,
    sendDispatchAlert: true,
  },
  auth: DEFAULT_AUTH_CONFIG,
  homepage: DEFAULT_HOMEPAGE_CONTENT,
  menu: DEFAULT_MENU_ITEMS,
};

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
    prepaidBonusEligible: true,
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
    prepaidBonusEligible: true,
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
    prepaidBonusEligible: true,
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
    prepaidBonusEligible: true,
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
    };
  });

  return {
    storeName: saved?.storeName || DEFAULT_SETTINGS.storeName || 'Advitya Sanatani Store',
    brandLogoUrl: saved?.brandLogoUrl ?? savedHomepage?.brandLogoUrl ?? '',
    reviewsEnabled: saved?.reviewsEnabled !== undefined ? saved.reviewsEnabled : true,
    currency: {
      defaultCurrency: savedCurrency?.defaultCurrency || DEFAULT_SETTINGS.currency.defaultCurrency,
      enabledCurrencies: Array.isArray(savedCurrency?.enabledCurrencies) && savedCurrency.enabledCurrencies.length > 0
        ? savedCurrency.enabledCurrencies
        : ['INR', 'USD', 'EUR', 'GBP'],
      rates: {
        ...DEFAULT_SETTINGS.currency.rates,
        ...(savedCurrency?.rates || {}),
        INR: 1,
      },
    },
    gateways: mergedGateways,
    shiprocket: {
      ...DEFAULT_SETTINGS.shiprocket,
      ...(saved?.shiprocket || {}),
    },
    email: {
      ...DEFAULT_SETTINGS.email,
      ...(saved?.email || {}),
    },
    auth: {
      ...DEFAULT_AUTH_CONFIG,
      ...(saved?.auth || {}),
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
      },
      allSplitLeftBanner: {
        ...DEFAULT_HOMEPAGE_CONTENT.allSplitLeftBanner,
        ...(savedHomepage?.allSplitLeftBanner || {}),
      },
      allSplitRightBanner: {
        ...DEFAULT_HOMEPAGE_CONTENT.allSplitRightBanner,
        ...(savedHomepage?.allSplitRightBanner || {}),
      },
      categories: mergedCategories,
      storyBanner: {
        ...DEFAULT_HOMEPAGE_CONTENT.storyBanner,
        ...(savedHomepage?.storyBanner || {}),
      },
      testimonials:
        Array.isArray(savedHomepage?.testimonials) && savedHomepage.testimonials.length > 0
          ? savedHomepage.testimonials
          : DEFAULT_HOMEPAGE_CONTENT.testimonials,
      googleReviews: {
        ...DEFAULT_GOOGLE_REVIEWS,
        ...(savedHomepage?.googleReviews || {}),
        reviews:
          Array.isArray(savedHomepage?.googleReviews?.reviews) &&
          savedHomepage.googleReviews.reviews.length > 0
            ? savedHomepage.googleReviews.reviews
            : DEFAULT_GOOGLE_REVIEWS.reviews,
      },
    },
    menu:
      Array.isArray(saved?.menu) && saved.menu.length > 0
        ? saved.menu
        : DEFAULT_MENU_ITEMS,
  };
}

function hydrateProducts(savedProducts?: Product[]): Product[] {
  if (!Array.isArray(savedProducts)) return DEFAULT_PRODUCTS;
  return savedProducts.map((p) => {
    if (typeof p.countdownEnabled === 'boolean') return p;
    const def = DEFAULT_PRODUCTS.find((d) => d.id === p.id || d.slug === p.slug);
    if (!def || !def.countdownEnabled) return p;
    return {
      ...p,
      countdownEnabled: def.countdownEnabled,
      countdownLabel: p.countdownLabel || def.countdownLabel,
      countdownEndsAt: p.countdownEndsAt || def.countdownEndsAt,
    };
  });
}

function loadDatabase(): StoreDatabase {
  ensureDirs();
  if (!fs.existsSync(STORE_FILE)) {
    const initial: StoreDatabase = {
      products: DEFAULT_PRODUCTS,
      orders: [],
      nextOrderSeq: 1001,
      adminCredential: null,
      adminUsers: [],
      customers: [],
      reviews: DEFAULT_REVIEWS,
      resetCodes: [],
      inquiries: [],
      settings: DEFAULT_SETTINGS,
      subscribers: [],
      emailLogs: [],
    };
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  const raw = fs.readFileSync(STORE_FILE, 'utf8');
  const parsed = JSON.parse(raw) as Partial<StoreDatabase>;
  return {
    products: hydrateProducts(parsed.products),
    orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    nextOrderSeq: typeof parsed.nextOrderSeq === 'number' ? parsed.nextOrderSeq : 1001,
    adminCredential: parsed.adminCredential ?? null,
    adminUsers: Array.isArray(parsed.adminUsers) ? parsed.adminUsers : [],
    customers: Array.isArray(parsed.customers) ? parsed.customers : [],
    reviews: Array.isArray(parsed.reviews) ? parsed.reviews : DEFAULT_REVIEWS,
    resetCodes: Array.isArray(parsed.resetCodes) ? parsed.resetCodes : [],
    inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
    settings: mergeSettings(parsed.settings),
    subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
    emailLogs: Array.isArray(parsed.emailLogs) ? parsed.emailLogs : [],
  };
}

function saveDatabase(db: StoreDatabase): void {
  ensureDirs();
  const tmpFile = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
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

function signToken(role: 'admin' | 'customer', subjectId?: string, email?: string): string {
  const payload = {
    role,
    sub: subjectId || role,
    email: email || '',
    iat: Date.now(),
    exp: Date.now() + 12 * 60 * 60 * 1000,
    jti: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyTokenPayload(
  token: string,
  expectedRole: 'admin' | 'customer',
): {sub: string; email: string} | null {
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
      exp?: number;
    };
    if (
      payload.role === expectedRole &&
      typeof payload.exp === 'number' &&
      payload.exp > Date.now()
    ) {
      return {sub: String(payload.sub || ''), email: String(payload.email || '')};
    }
    return null;
  } catch {
    return null;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({error: 'Admin authentication required.'});
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifyTokenPayload(token, 'admin')) {
    res.status(401).json({error: 'Session expired or invalid. Please sign in again.'});
    return;
  }
  next();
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

function detectImageExtension(buf: Buffer): 'png' | 'jpg' | 'webp' | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    return 'webp';
  }
  return null;
}

function detectMediaExtension(buf: Buffer): {ext: 'png' | 'jpg' | 'webp' | 'mp4' | 'webm'; kind: 'image' | 'video'} | null {
  const imgExt = detectImageExtension(buf);
  if (imgExt) return {ext: imgExt, kind: 'image'};
  if (buf.length < 16) return null;
  // MP4 / MOV ISO BMFF box header ('ftyp' at bytes 4..8)
  if (buf.toString('ascii', 4, 8) === 'ftyp') {
    return {ext: 'mp4', kind: 'video'};
  }
  // WebM EBML header (1A 45 DF A3)
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
    return {ext: 'webm', kind: 'video'};
  }
  return null;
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

function parseVariants(raw: unknown): ProductVariant[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [{id: 'var-standard', label: 'Standard Edition', priceDelta: 0}];
  }
  const clean: ProductVariant[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i] as Partial<ProductVariant>;
    if (typeof item?.label === 'string' && item.label.trim()) {
      clean.push({
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `var-${i + 1}`,
        label: item.label.trim().slice(0, 80),
        priceDelta: Number.isFinite(Number(item.priceDelta)) ? Number(item.priceDelta) : 0,
      });
    }
  }
  return clean.length > 0
    ? clean
    : [{id: 'var-standard', label: 'Standard Edition', priceDelta: 0}];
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
): Promise<{secret: string; otpauthUrl: string; qrDataUrl: string}> {
  const issuer = 'Advitya Sanatani Store';
  const otpauthUrl = `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl, {width: 220, margin: 1});
  return {secret, otpauthUrl, qrDataUrl};
}

function signActionToken(
  kind: 'totp_challenge' | 'totp_recovery' | 'oauth_state',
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
  expectedKind: 'totp_challenge' | 'totp_recovery' | 'oauth_state',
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

async function dispatchEmail(
  db: StoreDatabase,
  params: {
    to: string;
    subject: string;
    text: string;
    html?: string;
    type: EmailDispatchLog['type'];
  },
): Promise<EmailDispatchLog> {
  const emailCfg = db.settings.email;
  const smtpHost = (process.env.SMTP_HOST || emailCfg.smtpHost || '').trim();
  const smtpUser = (process.env.SMTP_USER || emailCfg.smtpUser || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  const smtpPort = Number(process.env.SMTP_PORT || emailCfg.smtpPort || 587);
  const fromEmail = (process.env.SMTP_FROM || emailCfg.fromEmail || 'orders@advityasanatani.in').trim();
  const fromHeader = `"${emailCfg.fromName || 'Advitya Sanatani Store'}" <${fromEmail}>`;

  if (smtpHost && smtpUser && smtpPass && emailCfg.enabled) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {user: smtpUser, pass: smtpPass},
      });
      await transporter.sendMail({
        from: fromHeader,
        to: params.to,
        subject: params.subject,
        text: params.text,
        ...(params.html ? {html: params.html} : {}),
      });
      const entry: EmailDispatchLog = {
        id: crypto.randomUUID(),
        to: params.to,
        subject: params.subject,
        type: params.type,
        status: 'sent',
        detail: `Delivered via SMTP (${smtpHost})`,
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
    detail: 'SMTP_HOST / SMTP_USER / SMTP_PASS not configured yet — logged in Email Dispatch Log.',
    createdAt: new Date().toISOString(),
  };
  db.emailLogs.unshift(previewEntry);
  db.emailLogs = db.emailLogs.slice(0, 80);
  return previewEntry;
}

async function getShiprocketToken(): Promise<string | null> {
  const email = (process.env.SHIPROCKET_EMAIL || '').trim();
  const password = (process.env.SHIPROCKET_PASSWORD || '').trim();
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

function estimateZoneCouriers(originPin: string, destPin: string): CourierEstimate[] {
  const sameRegion = originPin[0] === destPin[0];
  const metroPrefixes = ['11', '40', '56', '60', '70', '50', '38', '41'];
  const isMetro = metroPrefixes.includes(destPin.slice(0, 2));
  const baseDays = sameRegion ? 2 : isMetro ? 3 : 5;
  const addDays = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toLocaleDateString('en-IN', {day: 'numeric', month: 'short'});
  };

  return [
    {
      courierName: 'Shiprocket Express · BlueDart Air',
      estimatedDays: `${baseDays}–${baseDays + 1} days`,
      etdDate: addDays(baseDays),
      rateInr: 0,
      codAvailable: true,
      liveShiprocket: false,
    },
    {
      courierName: 'Shiprocket Surface · Delhivery',
      estimatedDays: `${baseDays + 1}–${baseDays + 3} days`,
      etdDate: addDays(baseDays + 2),
      rateInr: 0,
      codAvailable: true,
      liveShiprocket: false,
    },
    {
      courierName: 'Shiprocket Standard · DTDC / Xpressbees',
      estimatedDays: `${baseDays + 2}–${baseDays + 4} days`,
      etdDate: addDays(baseDays + 3),
      rateInr: 0,
      codAvailable: true,
      liveShiprocket: false,
    },
  ];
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
  return lines.join('\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '30mb'}));

  ensureDirs();
  app.use('/uploads', express.static(UPLOADS_DIR));

  // Public Storefront Config (Currency, Gateways, Homepage CMS, Categories, Menu & Server Festival Theme)
  app.get('/api/storefront/config', (_req, res) => {
    const db = loadDatabase();
    const festival = resolveServerFestivalTheme(
      db.settings.homepage.festivalBackdrop?.mode,
      db.settings.homepage.festivalBackdrop?.customMessage,
    );
    res.json({
      storeName: db.settings.storeName || 'Advitya Sanatani Store',
      brandLogoUrl: db.settings.brandLogoUrl || db.settings.homepage.brandLogoUrl || '',
      reviewsEnabled: db.settings.reviewsEnabled !== undefined ? db.settings.reviewsEnabled : true,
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
      homepage: db.settings.homepage,
      categories: db.settings.homepage.categories,
      menu: db.settings.menu,
      supportEmail: db.settings.email.fromEmail,
      festival,
    });
  });

  // Public Categories List
  app.get('/api/categories', (_req, res) => {
    const db = loadDatabase();
    res.json({categories: db.settings.homepage.categories});
  });

  // Public Products with Category + Sort (newest, price_asc, price_desc, featured)
  app.get('/api/products', (req, res) => {
    const db = loadDatabase();
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'newest';

    let items = db.products.filter((p) => p.status === 'published');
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
          p.shortDescription.toLowerCase().includes(search),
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
    const hydrated = items.map((p) => {
      const prodReviews = (db.reviews || []).filter((r) => r.productId === p.id || r.productId === p.slug);
      const count = prodReviews.length;
      const avg = count > 0 ? Number((prodReviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1)) : 5.0;
      return {
        ...p,
        rating: count > 0 ? avg : 4.9,
        reviewCount: count > 0 ? count : 12,
        reviews: prodReviews,
      };
    });
    res.json({products: hydrated});
  });

  app.get('/api/products/:slugOrId', (req, res) => {
    const db = loadDatabase();
    const key = req.params.slugOrId;
    const product = db.products.find(
      (p) => p.status === 'published' && (p.slug === key || p.id === key),
    );
    if (!product) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }
    const prodReviews = (db.reviews || []).filter((r) => r.productId === product.id || r.productId === product.slug);
    const count = prodReviews.length;
    const avg = count > 0 ? Number((prodReviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1)) : 5.0;
    res.json({
      product: {
        ...product,
        rating: count > 0 ? avg : 4.9,
        reviewCount: count > 0 ? count : 12,
        reviews: prodReviews,
      },
    });
  });

  app.get('/api/products/:id/reviews', (req, res) => {
    const db = loadDatabase();
    const {id} = req.params;
    const reviews = (db.reviews || []).filter((r) => r.productId === id);
    res.json({reviews});
  });

  app.post('/api/products/:id/reviews', (req, res) => {
    const db = loadDatabase();
    const {id} = req.params;
    const {customerName, customerEmail, rating, title, comment} = req.body || {};
    if (!customerName || !rating || !comment) {
      res.status(400).json({error: 'Name, rating, and review text are required.'});
      return;
    }
    const cleanRating = Math.max(1, Math.min(5, Number(rating) || 5));
    const newReview: ProductReviewRecord = {
      id: `rev-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      productId: id,
      customerName: String(customerName).trim(),
      customerEmail: customerEmail ? String(customerEmail).trim().toLowerCase() : undefined,
      rating: cleanRating,
      title: title ? String(title).trim() : 'Sacred & Blessed Relic',
      comment: String(comment).trim(),
      verifiedDevotee: true,
      createdAt: new Date().toISOString(),
    };
    db.reviews = db.reviews || [];
    db.reviews.unshift(newReview);
    saveDatabase(db);
    res.json({success: true, review: newReview});
  });

  // Customer Account Auth (Email + Password + Google/Microsoft SSO + Authenticator 2FA + Recovery)
  app.get('/api/auth/oauth/providers', (_req, res) => {
    const db = loadDatabase();
    const baseUrl = getBaseAppUrl();
    const googleConfigured = Boolean(
      (process.env.GOOGLE_CLIENT_ID || '').trim() &&
        (process.env.GOOGLE_CLIENT_SECRET || '').trim(),
    );
    const microsoftConfigured = Boolean(
      (process.env.MICROSOFT_CLIENT_ID || '').trim() &&
        (process.env.MICROSOFT_CLIENT_SECRET || '').trim(),
    );
    res.json({
      googleEnabled: db.settings.auth.googleLoginEnabled,
      googleConfigured,
      microsoftEnabled: db.settings.auth.microsoftLoginEnabled,
      microsoftConfigured,
      allowAdminSso: db.settings.auth.allowAdminSso,
      authenticatorEnabled: db.settings.auth.authenticatorAppEnabled,
      callbacks: {
        google: `${baseUrl}/auth/google/callback`,
        microsoft: `${baseUrl}/auth/microsoft/callback`,
      },
    });
  });

  app.get('/api/auth/oauth/url', (req, res) => {
    const provider = req.query.provider === 'microsoft' ? 'microsoft' : 'google';
    const role = req.query.role === 'admin' ? 'admin' : 'customer';
    const db = loadDatabase();
    const authCfg = db.settings.auth;

    if (provider === 'google' && !authCfg.googleLoginEnabled) {
      res.status(403).json({error: 'Google login has been disabled in the store backend.'});
      return;
    }
    if (provider === 'microsoft' && !authCfg.microsoftLoginEnabled) {
      res.status(403).json({error: 'Microsoft login has been disabled in the store backend.'});
      return;
    }
    if (role === 'admin' && !authCfg.allowAdminSso) {
      res.status(403).json({error: 'SSO sign-in for Admin is disabled in backend settings.'});
      return;
    }

    const baseUrl = getBaseAppUrl();
    const state = signActionToken('oauth_state', {provider, role});

    if (provider === 'google') {
      const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
      const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
      if (!clientId || !clientSecret) {
        res.status(400).json({
          error: `Google OAuth credentials are not set. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in AI Studio Secrets with redirect URI: ${baseUrl}/auth/google/callback`,
        });
        return;
      }
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: `${baseUrl}/auth/google/callback`,
        response_type: 'code',
        scope: 'openid email profile',
        access_type: 'online',
        prompt: 'select_account',
        state,
      });
      res.json({url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`});
      return;
    }

    const clientId = (process.env.MICROSOFT_CLIENT_ID || '').trim();
    const clientSecret = (process.env.MICROSOFT_CLIENT_SECRET || '').trim();
    const tenant = (process.env.MICROSOFT_TENANT_ID || 'common').trim();
    if (!clientId || !clientSecret) {
      res.status(400).json({
        error: `Microsoft OAuth credentials are not set. Add MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET in AI Studio Secrets with redirect URI: ${baseUrl}/auth/microsoft/callback`,
      });
      return;
    }
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: `${baseUrl}/auth/microsoft/callback`,
      response_type: 'code',
      response_mode: 'query',
      scope: 'openid profile email User.Read',
      prompt: 'select_account',
      state,
    });
    res.json({
      url: `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/authorize?${params.toString()}`,
    });
  });

  const handleOAuthCallback = async (
    req: Request,
    res: Response,
    provider: 'google' | 'microsoft',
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

    const role = stateData.role === 'admin' ? 'admin' : 'customer';
    const db = loadDatabase();
    const baseUrl = getBaseAppUrl();

    if (provider === 'google' && !db.settings.auth.googleLoginEnabled) {
      renderPopupReply({
        type: 'OAUTH_AUTH_ERROR',
        provider,
        error: 'Google login is currently disabled.',
      });
      return;
    }
    if (provider === 'microsoft' && !db.settings.auth.microsoftLoginEnabled) {
      renderPopupReply({
        type: 'OAUTH_AUTH_ERROR',
        provider,
        error: 'Microsoft login is currently disabled.',
      });
      return;
    }

    try {
      let verifiedEmail = '';
      let verifiedName = '';

      if (provider === 'google') {
        const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
        const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: {'Content-Type': 'application/x-www-form-urlencoded'},
          body: new URLSearchParams({
            code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: `${baseUrl}/auth/google/callback`,
            grant_type: 'authorization_code',
          }),
        });
        if (!tokenRes.ok) {
          throw new Error('Could not exchange Google authorization code.');
        }
        const tokenJson = (await tokenRes.json()) as {access_token?: string};
        if (!tokenJson.access_token) {
          throw new Error('Google access token missing.');
        }
        const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
          headers: {Authorization: `Bearer ${tokenJson.access_token}`},
        });
        const profile = (await profileRes.json()) as {
          email?: string;
          email_verified?: boolean;
          name?: string;
        };
        if (!profile.email || profile.email_verified === false) {
          throw new Error('Google email address is not verified.');
        }
        verifiedEmail = profile.email.trim().toLowerCase();
        verifiedName = (profile.name || verifiedEmail.split('@')[0]).trim();
      } else {
        const clientId = (process.env.MICROSOFT_CLIENT_ID || '').trim();
        const clientSecret = (process.env.MICROSOFT_CLIENT_SECRET || '').trim();
        const tenant = (process.env.MICROSOFT_TENANT_ID || 'common').trim();
        const tokenRes = await fetch(
          `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/token`,
          {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: new URLSearchParams({
              client_id: clientId,
              client_secret: clientSecret,
              code,
              redirect_uri: `${baseUrl}/auth/microsoft/callback`,
              grant_type: 'authorization_code',
              scope: 'openid profile email User.Read',
            }),
          },
        );
        if (!tokenRes.ok) {
          throw new Error('Could not exchange Microsoft authorization code.');
        }
        const tokenJson = (await tokenRes.json()) as {access_token?: string};
        if (!tokenJson.access_token) {
          throw new Error('Microsoft access token missing.');
        }
        const graphRes = await fetch('https://graph.microsoft.com/v1.0/me', {
          headers: {Authorization: `Bearer ${tokenJson.access_token}`},
        });
        const profile = (await graphRes.json()) as {
          mail?: string;
          userPrincipalName?: string;
          displayName?: string;
        };
        const rawEmail = profile.mail || profile.userPrincipalName || '';
        if (!isValidEmail(rawEmail)) {
          throw new Error('Microsoft account did not return a valid email address.');
        }
        verifiedEmail = rawEmail.trim().toLowerCase();
        verifiedName = (profile.displayName || verifiedEmail.split('@')[0]).trim();
      }

      if (role === 'admin') {
        const primaryAdminEmail = (db.adminCredential?.email || '').trim().toLowerCase();
        const allowedList = db.settings.auth.allowedAdminEmails.map((e) => e.toLowerCase());
        const isAuthorizedAdmin =
          db.settings.auth.allowAdminSso &&
          ((primaryAdminEmail && primaryAdminEmail === verifiedEmail) ||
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

        if (db.settings.auth.authenticatorAppEnabled && db.adminCredential?.totpEnabled) {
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

        renderPopupReply({
          type: 'OAUTH_AUTH_SUCCESS',
          provider,
          role: 'admin',
          token: signToken('admin', 'admin', verifiedEmail),
          email: verifiedEmail,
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
        error: err instanceof Error ? err.message : 'OAuth sign-in failed.',
      });
    }
  };

  app.get(['/auth/google/callback', '/auth/google/callback/'], (req, res) => {
    void handleOAuthCallback(req, res, 'google');
  });

  app.get(['/auth/microsoft/callback', '/auth/microsoft/callback/'], (req, res) => {
    void handleOAuthCallback(req, res, 'microsoft');
  });

  app.post('/api/auth/register', (req, res) => {
    const body = req.body as {name?: unknown; email?: unknown; password?: unknown; phone?: unknown};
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
    if (db.customers.some((c) => c.email === email)) {
      res.status(409).json({error: 'An account with this email already exists. Please sign in.'});
      return;
    }

    const {salt, hash} = hashPassword(password);
    const now = new Date().toISOString();
    const customer: CustomerRecord = {
      id: `cust-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      phone,
      authProvider: 'email',
      totpEnabled: false,
      disabled: false,
      lastLoginAt: now,
      salt,
      hash,
      createdAt: now,
    };
    db.customers.unshift(customer);
    saveDatabase(db);

    const token = signToken('customer', customer.id, customer.email);
    res.status(201).json({
      token,
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        authProvider: customer.authProvider,
        totpEnabled: false,
        disabled: false,
        createdAt: customer.createdAt,
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const body = req.body as {email?: unknown; password?: unknown; totpCode?: unknown};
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

    const token = signToken('customer', customer.id, customer.email);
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
    const body = req.body as {challengeToken?: unknown; code?: unknown};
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

    res.json({
      token: signToken('customer', customer.id, customer.email),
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

  app.get('/api/auth/me', (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({error: 'Sign in required.'});
      return;
    }
    const payload = verifyTokenPayload(authHeader.slice(7).trim(), 'customer');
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
    res.json({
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
      orders: myOrders,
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
        storeName: db.settings.email.fromName || 'Advitya Sanatani Store',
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
        storeName: db.settings.email.fromName || 'Advitya Sanatani Store',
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

    await dispatchEmail(db, {
      to: email,
      subject: `We received your message — Advitya Sanatani Store`,
      text: `Namaste ${name},\n\nThank you for contacting Advitya Sanatani Store regarding "${subject}". Our sanctum support team will respond shortly.\n\nWarm regards,\nAdvitya Sanatani Store`,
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

  // Shiprocket PIN Code Serviceability & Courier Estimator
  app.post('/api/shipping/serviceability', async (req, res) => {
    const body = req.body as {pinCode?: unknown; weightKg?: unknown};
    const pinCode = String(body.pinCode || '').trim();
    if (!/^\d{6}$/.test(pinCode)) {
      res.status(400).json({error: 'Enter a valid 6-digit Indian PIN code.'});
      return;
    }
    const db = loadDatabase();
    const originPin = db.settings.shiprocket.originPinCode || '221001';
    const weight = Math.max(
      0.1,
      Number(body.weightKg || db.settings.shiprocket.defaultWeightKg || 0.35),
    );

    const srToken = await getShiprocketToken();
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
            const couriers: CourierEstimate[] = companies.slice(0, 3).map((c) => ({
              courierName: `Shiprocket · ${c.courier_name}`,
              estimatedDays: `${c.estimated_delivery_days} days`,
              etdDate: c.etd || '3–5 business days',
              rateInr: 0,
              codAvailable: c.cod === 1,
              liveShiprocket: true,
            }));
            res.json({pinCode, serviceable: true, couriers});
            return;
          }
        }
      } catch {
        // Fall through
      }
    }

    res.json({
      pinCode,
      serviceable: true,
      couriers: estimateZoneCouriers(originPin, pinCode),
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

  // Public Order Creation
  app.post('/api/orders', async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const customerName = String(body.customerName || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    const address = String(body.address || '').trim();
    const city = String(body.city || '').trim();
    const state = String(body.state || '').trim();
    const pinCode = String(body.pinCode || '').trim();
    const gotraNote = String(body.gotraNote || '')
      .trim()
      .slice(0, 200);
    const paymentMethod: PaymentMethod = body.paymentMethod === 'cod' ? 'cod' : 'prepaid';
    const requestedGateway = String(
      body.paymentGatewayId || (paymentMethod === 'cod' ? 'cod' : 'razorpay'),
    ) as IndianGatewayId;
    const requestedCurrency = String(body.displayCurrency || 'INR') as CurrencyCode;
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !phone || !address || !city || !pinCode) {
      res.status(400).json({error: 'Please fill in all required shipping details.'});
      return;
    }
    if (!/^\d{6}$/.test(pinCode)) {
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

    const lineItems: OrderLineItem[] = [];
    let subtotal = 0;
    let savings = 0;
    let qualifiesForPrepaidBonus = false;

    for (const rawItem of rawItems) {
      const itemObj = rawItem as {productId?: string; variantId?: string; quantity?: number};
      const qty = Math.max(1, Math.min(20, Math.floor(Number(itemObj.quantity || 1))));
      const product = db.products.find(
        (p) => p.id === itemObj.productId && p.status === 'published',
      );
      if (!product) {
        res.status(400).json({error: 'One or more products in your cart are unavailable.'});
        return;
      }
      if (product.stock < qty) {
        res.status(400).json({error: `Insufficient stock for ${product.name}.`});
        return;
      }
      const variant =
        product.variants.find((v) => v.id === itemObj.variantId) || product.variants[0];
      const baseRegular = product.regularPrice + (variant?.priceDelta || 0);
      const unitPrice = Math.max(1, product.salePrice + (variant?.priceDelta || 0));
      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;
      if (baseRegular > unitPrice) {
        savings += (baseRegular - unitPrice) * qty;
      }
      if (product.prepaidBonusEligible) {
        qualifiesForPrepaidBonus = true;
      }

      lineItems.push({
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        variantLabel: variant?.label || 'Standard',
        unitPrice,
        quantity: qty,
        lineTotal,
        imageUrl: product.imageUrl,
      });
    }

    if (paymentMethod === 'prepaid' && (qualifiesForPrepaidBonus || subtotal >= 999)) {
      lineItems.push({
        productId: 'bonus-5-mukhi',
        productName: 'FREE 5 Mukhi Nepali Rudraksha (Prepaid Gift)',
        sku: 'GIFT-RUD-005',
        variantLabel: 'Worth ₹841 · Included Free',
        unitPrice: 0,
        quantity: 1,
        lineTotal: 0,
        imageUrl: '/src/assets/images/product_five_mukhi_rudraksha_1796471960860.jpg',
        isFreeGift: true,
      });
      savings += 841;
    }

    for (const item of rawItems) {
      const itemObj = item as {productId?: string; quantity?: number};
      const qty = Math.max(1, Math.min(20, Math.floor(Number(itemObj.quantity || 1))));
      const target = db.products.find((p) => p.id === itemObj.productId);
      if (target) {
        target.stock = Math.max(0, target.stock - qty);
      }
    }

    const orderNumber = `ORD-${db.nextOrderSeq++}`;
    const paymentRef =
      paymentMethod === 'prepaid'
        ? `${gatewayObj.id.toUpperCase()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
        : 'COD-PAYABLE';

    const newOrder: Order = {
      id: crypto.randomUUID(),
      orderNumber,
      customerName,
      phone,
      email,
      address,
      city,
      state,
      pinCode,
      gotraNote,
      paymentMethod,
      paymentGatewayId: gatewayObj.id,
      paymentGatewayName: gatewayObj.name,
      paymentRef,
      displayCurrency: ['INR', 'USD', 'EUR', 'GBP'].includes(requestedCurrency)
        ? requestedCurrency
        : 'INR',
      items: lineItems,
      subtotal,
      savings,
      shippingFee: 0,
      totalAmount: subtotal,
      status: 'processing',
      createdAt: new Date().toISOString(),
    };

    db.orders.unshift(newOrder);

    if (email && isValidEmail(email) && db.settings.email.sendOrderConfirmation) {
      await dispatchEmail(db, {
        to: email,
        subject: `Order ${orderNumber} Confirmed — Advitya Sanatani Store`,
        text: `Namaste ${customerName},\n\nThank you for your sacred order ${orderNumber} via ${gatewayObj.name}.\nTotal: ₹${subtotal}\nDispatch Address: ${address}, ${city} - ${pinCode}\n\nTrack anytime on our Track Order page using ${orderNumber} and your email/phone.\n\nWarm regards,\nAdvitya Sanatani Store`,
        type: 'order_confirmation',
      });
    }

    saveDatabase(db);
    res.status(201).json({order: newOrder});
  });

  // Admin Auth Endpoints (Email ID + Password + Google/Microsoft SSO + Authenticator 2FA + Recovery)
  app.get('/api/admin/status', (_req, res) => {
    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    const db = loadDatabase();
    const commonFlags = {
      googleEnabled: db.settings.auth.googleLoginEnabled,
      googleConfigured: Boolean(
        (process.env.GOOGLE_CLIENT_ID || '').trim() &&
          (process.env.GOOGLE_CLIENT_SECRET || '').trim(),
      ),
      microsoftEnabled: db.settings.auth.microsoftLoginEnabled,
      microsoftConfigured: Boolean(
        (process.env.MICROSOFT_CLIENT_ID || '').trim() &&
          (process.env.MICROSOFT_CLIENT_SECRET || '').trim(),
      ),
      allowAdminSso: db.settings.auth.allowAdminSso,
      authenticatorEnabled: db.settings.auth.authenticatorAppEnabled,
      totpEnabled: Boolean(db.adminCredential?.totpEnabled),
    };
    if (envPass) {
      res.json({
        mode: 'env',
        initialized: true,
        hasEmail: Boolean(db.adminCredential?.email),
        ...commonFlags,
      });
      return;
    }
    if (db.adminCredential) {
      res.json({
        mode: 'configured',
        initialized: true,
        hasEmail: Boolean(db.adminCredential.email),
        ...commonFlags,
      });
      return;
    }
    res.json({mode: 'bootstrap', initialized: false, hasEmail: false, ...commonFlags});
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPass) {
      res.status(403).json({error: 'Admin passcode is managed by environment secrets.'});
      return;
    }
    const db = loadDatabase();
    if (db.adminCredential) {
      res.status(403).json({error: 'Admin account has already been claimed.'});
      return;
    }
    const body = req.body as {email?: unknown; password?: unknown; passcode?: unknown};
    const email = String(body.email || '')
      .trim()
      .toLowerCase();
    const password = String(body.password ?? body.passcode ?? '').trim();

    if (!isValidEmail(email)) {
      res.status(400).json({error: 'Please enter a valid Admin Email ID.'});
      return;
    }
    if (password.length < 6) {
      res.status(400).json({error: 'Choose an admin password of at least 6 characters.'});
      return;
    }
    const {salt, hash} = hashPassword(password);
    db.adminCredential = {
      email,
      salt,
      hash,
      totpEnabled: false,
      createdAt: new Date().toISOString(),
    };
    saveDatabase(db);
    res.json({token: signToken('admin', 'admin', email), email});
  });

  app.post('/api/admin/login', (req, res) => {
    const body = req.body as {
      email?: unknown;
      password?: unknown;
      passcode?: unknown;
      totpCode?: unknown;
    };
    const email = String(body.email || '')
      .trim()
      .toLowerCase();
    const password = String(body.password ?? body.passcode ?? '').trim();
    const totpCode = String(body.totpCode || '').trim();

    if (!password) {
      res.status(400).json({error: 'Password is required.'});
      return;
    }

    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    const db = loadDatabase();
    if (envPass) {
      if (!verifyEnvPasscode(password, envPass)) {
        res.status(401).json({error: 'Incorrect admin credentials.'});
        return;
      }
      res.json({token: signToken('admin', 'admin', email || db.adminCredential?.email || '')});
    const matchingAdminUser = (db.adminUsers || []).find((u) => u.email.toLowerCase() === email);
    if (matchingAdminUser) {
      if (!matchingAdminUser.isActive) {
        res.status(403).json({error: 'This admin account has been deactivated. Contact Super Admin.'});
        return;
      }
      if (!verifyPassword(password, {salt: matchingAdminUser.salt, hash: matchingAdminUser.hash})) {
        res.status(401).json({error: 'Incorrect admin email ID or password.'});
        return;
      }
      res.json({
        token: signToken('admin', matchingAdminUser.id, matchingAdminUser.email),
        email: matchingAdminUser.email,
        name: matchingAdminUser.name,
        role: matchingAdminUser.role,
      });
      return;
    }

    if (!db.adminCredential) {
      res.status(409).json({error: 'Admin account not initialized yet.'});
      return;
    }

    if (db.adminCredential.email && email && db.adminCredential.email !== email) {
      res.status(401).json({error: 'Incorrect admin email ID or password.'});
      return;
    }
    if (!verifyPassword(password, db.adminCredential)) {
      res.status(401).json({error: 'Incorrect admin email ID or password.'});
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

    res.json({
      token: signToken('admin', 'admin', db.adminCredential.email || email),
      email: db.adminCredential.email || email,
    });
  });

  app.post('/api/admin/totp/verify-login', (req, res) => {
    const body = req.body as {challengeToken?: unknown; code?: unknown};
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
    res.json({
      token: signToken('admin', 'admin', db.adminCredential.email || verified.email),
      email: db.adminCredential.email || verified.email,
    });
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
        storeName: db.settings.email.fromName || 'Advitya Sanatani Store',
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
    const body = req.body as {dataBase64?: unknown};
    if (typeof body.dataBase64 !== 'string' || !body.dataBase64) {
      res.status(400).json({error: 'No media data provided.'});
      return;
    }
    const cleaned = body.dataBase64.replace(/^data:(image|video)\/[a-zA-Z0-9+.-]+;base64,/, '');
    const buffer = Buffer.from(cleaned, 'base64');
    if (buffer.length === 0 || buffer.length > 20 * 1024 * 1024) {
      res.status(400).json({error: 'Uploaded media must be smaller than 20 MB.'});
      return;
    }
    const detected = detectMediaExtension(buffer);
    if (!detected) {
      res
        .status(400)
        .json({error: 'Only valid PNG, JPEG, WebP images or MP4 / WebM videos are supported.'});
      return;
    }
    if (detected.kind === 'image' && buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({error: 'Images must be smaller than 5 MB.'});
      return;
    }
    const filename = `${crypto.randomUUID()}.${detected.ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({error: 'Invalid upload path.'});
      return;
    }
    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({url: `/uploads/${filename}`, mediaType: detected.kind});
  });

  // Admin Products CRUD
  app.get('/api/admin/products', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({products: db.products});
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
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
    let slug = sanitizeSlug(String(body.slug || name));
    if (db.products.some((p) => p.slug === slug)) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const now = new Date().toISOString();
    const newProduct: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      name,
      slug,
      sku,
      category,
      regularPrice,
      salePrice,
      stock,
      origin: String(body.origin || 'Himalayan Nepal').trim(),
      weightOrSize: String(body.weightOrSize || 'Standard').trim(),
      badge: String(body.badge || 'Authentic').trim(),
      shortDescription: String(body.shortDescription || '').trim() || name,
      description: String(body.description || '').trim() || String(body.shortDescription || name),
      ritualNote:
        String(body.ritualNote || '').trim() ||
        'Cleanse gently with pure water before keeping on your altar.',
      imageUrl,
      galleryUrls: [imageUrl],
      variants: parseVariants(body.variants),
      prepaidBonusEligible: Boolean(body.prepaidBonusEligible),
      featured: Boolean(body.featured),
      countdownEnabled: Boolean(body.countdownEnabled),
      countdownLabel: String(body.countdownLabel || 'Sacred Offer Ends In').trim().slice(0, 80),
      countdownEndsAt: body.countdownEndsAt ? String(body.countdownEndsAt).trim() : '',
      status: (body.status === 'draft' ? 'draft' : 'published') as ProductStatus,
      createdAt: now,
      updatedAt: now,
    };

    db.products.unshift(newProduct);
    saveDatabase(db);
    res.status(201).json({product: newProduct});
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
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

    const updated: Product = {
      ...existing,
      name,
      slug: body.slug ? sanitizeSlug(String(body.slug)) : existing.slug,
      sku: String(body.sku ?? existing.sku).trim(),
      category: String(body.category ?? existing.category).trim(),
      regularPrice,
      salePrice,
      stock,
      origin: String(body.origin ?? existing.origin).trim(),
      weightOrSize: String(body.weightOrSize ?? existing.weightOrSize).trim(),
      badge: String(body.badge ?? existing.badge).trim(),
      shortDescription: String(body.shortDescription ?? existing.shortDescription).trim(),
      description: String(body.description ?? existing.description).trim(),
      ritualNote: String(body.ritualNote ?? existing.ritualNote).trim(),
      imageUrl,
      galleryUrls: [imageUrl, ...existing.galleryUrls.filter((u) => u !== imageUrl)].slice(0, 4),
      variants: body.variants ? parseVariants(body.variants) : existing.variants,
      prepaidBonusEligible:
        typeof body.prepaidBonusEligible === 'boolean'
          ? body.prepaidBonusEligible
          : existing.prepaidBonusEligible,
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
      status:
        body.status === 'draft' || body.status === 'published' ? body.status : existing.status,
      updatedAt: new Date().toISOString(),
    };

    db.products[index] = updated;
    saveDatabase(db);
    res.json({product: updated});
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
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

  // Admin Orders & Shiprocket Dispatch
  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({orders: db.orders});
  });

  app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({error: 'Order not found.'});
      return;
    }
    const status = String((req.body as {status?: unknown}).status || '');
    const allowed: OrderStatus[] = ['processing', 'shipped', 'delivered', 'cancelled'];
    if (!allowed.includes(status as OrderStatus)) {
      res.status(400).json({error: 'Invalid order status.'});
      return;
    }
    order.status = status as OrderStatus;
    saveDatabase(db);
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

    const srToken = await getShiprocketToken();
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
      shipmentId,
      awbCode,
      courierName,
      estimatedDays: '3–5 business days',
      trackingUrl: `https://shiprocket.co/tracking/${awbCode}`,
      status: 'scheduled',
      syncedWithLiveApi,
    };
    order.status = 'shipped';

    if (order.email && isValidEmail(order.email) && db.settings.email.sendDispatchAlert) {
      await dispatchEmail(db, {
        to: order.email,
        subject: `Order ${order.orderNumber} Shipped via ${courierName}`,
        text: `Namaste ${order.customerName},\n\nYour sacred parcel (${order.orderNumber}) has been scheduled with ${courierName}.\nAWB Tracking Code: ${awbCode}\nTrack here: https://shiprocket.co/tracking/${awbCode}\n\nWarm regards,\nAdvitya Sanatani Store`,
        type: 'shipping_update',
      });
    }

  // Admin Manual Order / Devotee Booking
  app.post('/api/admin/orders/manual', requireAdmin, async (req, res) => {
    const db = loadDatabase();
    const body = req.body as Partial<ManualOrderInput>;
    const customerName = String(body.customerName || '').trim();
    const phone = String(body.customerPhone || '').trim();
    const address = String(body.address || '').trim();
    const email = String(body.customerEmail || 'orders@advityasanatani.in').trim();
    const city = String(body.city || 'Varanasi').trim();
    const state = String(body.state || 'Uttar Pradesh').trim();
    const pinCode = String(body.pinCode || '221001').trim();
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !phone || !address || rawItems.length === 0) {
      res.status(400).json({error: 'Devotee name, phone, address, and at least 1 product are required.'});
      return;
    }

    const orderItems: OrderLineItem[] = [];
    let subtotal = 0;
    for (const it of rawItems) {
      const prod = db.products.find((p) => p.id === it.productId || p.slug === it.productId);
      if (!prod) continue;
      const qty = Math.max(1, Number(it.quantity) || 1);
      const unitPrice = prod.salePrice;
      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;
      orderItems.push({
        productId: prod.id,
        productName: prod.name,
        slug: prod.slug,
        sku: prod.sku,
        imageUrl: prod.imageUrl,
        variantId: it.variantId || 'var-standard',
        variantLabel: 'Devotee Selection',
        unitPrice,
        quantity: qty,
        lineTotal,
      });
    }

    if (orderItems.length === 0) {
      res.status(400).json({error: 'Valid products must be selected.'});
      return;
    }

    const orderNumber = `ORD-2026-${db.nextOrderSeq++}`;
    const awbCode = `SR-MANUAL-${crypto.randomInt(10000000, 99999999)}`;
    const gatewayId = (body.paymentGatewayId as IndianGatewayId) || 'upi_direct';
    const isCod = gatewayId === 'cod' || body.paymentMethod === 'cod';

    const newOrder: Order = {
      id: orderNumber,
      orderNumber,
      customerName,
      phone,
      email,
      address,
      city,
      state,
      pinCode,
      gotraNote: body.notes || 'Devotee Phone/WhatsApp Manual Booking',
      paymentMethod: isCod ? 'cod' : 'prepaid',
      paymentGatewayId: gatewayId,
      paymentGatewayName: isCod ? 'Cash on Delivery (COD)' : 'Direct Admin / Devotee Booking',
      paymentRef: `MANUAL-${Date.now()}`,
      displayCurrency: body.displayCurrency || 'INR',
      items: orderItems,
      subtotal,
      savings: 0,
      shippingFee: 0,
      totalAmount: subtotal,
      status: 'processing',
      shipment: {
        courierName: 'Shiprocket Air Express',
        awbCode,
        trackingUrl: `https://shiprocket.co/tracking/${awbCode}`,
        status: 'scheduled',
      },
      createdAt: new Date().toISOString(),
    };

    db.orders.unshift(newOrder);
    saveDatabase(db);
    res.status(201).json({order: newOrder});
  });

  // Multi-Role Admin Accounts Manager
  app.get('/api/admin/users', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    const users: AdminUserAccount[] = (db.adminUsers || []).map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      totpEnabled: !!u.totpEnabled,
      createdAt: u.createdAt,
    }));
    const primaryEmail = db.adminCredential?.email || 'admin@advityasanatani.in';
    if (!users.some((u) => u.email.toLowerCase() === primaryEmail.toLowerCase())) {
      users.unshift({
        id: 'adm-primary',
        name: 'Primary Administrator',
        email: primaryEmail,
        role: 'Super Admin',
        isActive: true,
        totpEnabled: !!db.adminCredential?.totpEnabled,
        createdAt: db.adminCredential?.createdAt || new Date().toISOString(),
      });
    }
    res.json({users});
  });

  app.post('/api/admin/users', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const {name, email, role, password} = req.body || {};
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '').trim();

    if (!cleanName || !cleanEmail || !cleanPassword) {
      res.status(400).json({error: 'Admin Name, Email ID, and Password are required.'});
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      res.status(400).json({error: 'Enter a valid Email ID.'});
      return;
    }
    if (cleanPassword.length < 6) {
      res.status(400).json({error: 'Admin password must be at least 6 characters.'});
      return;
    }

    db.adminUsers = db.adminUsers || [];
    if (
      db.adminUsers.some((u) => u.email.toLowerCase() === cleanEmail) ||
      db.adminCredential?.email?.toLowerCase() === cleanEmail
    ) {
      res.status(400).json({error: 'An admin account with this Email ID already exists.'});
      return;
    }

    const {salt, hash} = hashPassword(cleanPassword);
    const validRoles: AdminRole[] = ['Super Admin', 'Catalog Manager', 'Order Fulfillment', 'Support'];
    const chosenRole: AdminRole = validRoles.includes(role) ? role : 'Catalog Manager';

    const newUser: AdminUserRecord = {
      id: `adm-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      name: cleanName,
      email: cleanEmail,
      salt,
      hash,
      role: chosenRole,
      isActive: true,
      totpEnabled: false,
      createdAt: new Date().toISOString(),
    };
    db.adminUsers.push(newUser);
    saveDatabase(db);

    res.status(201).json({
      success: true,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        isActive: newUser.isActive,
        createdAt: newUser.createdAt,
      },
    });
  });

  app.put('/api/admin/users/:id/toggle', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const {id} = req.params;
    db.adminUsers = db.adminUsers || [];
    const user = db.adminUsers.find((u) => u.id === id);
    if (!user) {
      res.status(404).json({error: 'Admin account not found or cannot deactivate primary admin.'});
      return;
    }
    user.isActive = !user.isActive;
    saveDatabase(db);
    res.json({success: true, isActive: user.isActive});
  });

  app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const {id} = req.params;
    db.adminUsers = (db.adminUsers || []).filter((u) => u.id !== id);
    saveDatabase(db);
    res.json({success: true});
  });

  // Customer Accounts & Profiles Viewer for Admin
  app.get('/api/admin/customers', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    const customers = (db.customers || []).map((c) => {
      const orderCount = db.orders.filter((o) => o.email.toLowerCase() === c.email.toLowerCase()).length;
      return {
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone || '',
        authProvider: c.authProvider || 'email',
        totpEnabled: !!c.totpEnabled,
        disabled: !!c.disabled,
        lastLoginAt: c.lastLoginAt,
        createdAt: c.createdAt,
        orderCount,
      };
    });
    res.json({customers});
  });

  app.put('/api/admin/customers/:id/toggle', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const {id} = req.params;
    const customer = db.customers.find((c) => c.id === id);
    if (!customer) {
      res.status(404).json({error: 'Customer profile not found.'});
      return;
    }
    customer.disabled = !customer.disabled;
    saveDatabase(db);
    res.json({success: true, disabled: customer.disabled});
  });

  app.post('/api/admin/customers/:id/reset-totp', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const {id} = req.params;
    const customer = db.customers.find((c) => c.id === id);
    if (!customer) {
      res.status(404).json({error: 'Customer profile not found.'});
      return;
    }
    customer.totpEnabled = false;
    customer.totpSecret = undefined;
    saveDatabase(db);
    res.json({success: true, message: 'Customer 2FA authenticator reset successfully.'});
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
      subtitle: String(body.subtitle || `Handcrafted ${name} collection`).trim(),
      imageUrl,
      showOnHome: typeof body.showOnHome === 'boolean' ? body.showOnHome : true,
      countdownEnabled: Boolean(body.countdownEnabled),
      countdownLabel: String(body.countdownLabel || `${name} Offer Ends In`).trim().slice(0, 80),
      countdownEndsAt: body.countdownEndsAt ? String(body.countdownEndsAt).trim() : '',
      splitLeftBanner: body.splitLeftBanner || defaults.splitLeftBanner,
      splitRightBanner: body.splitRightBanner || defaults.splitRightBanner,
      fullBanner: body.fullBanner || defaults.fullBanner,
    };

    db.settings.homepage.categories.push(newCat);
    saveDatabase(db);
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
      subtitle: String(body.subtitle ?? existing.subtitle).trim(),
      imageUrl: nextImageUrl,
      showOnHome: typeof body.showOnHome === 'boolean' ? body.showOnHome : existing.showOnHome,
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
    res.json({
      auth: db.settings.auth,
      adminEmail: db.adminCredential?.email || '',
      adminTotpEnabled: Boolean(db.adminCredential?.totpEnabled),
      callbacks: {
        google: `${baseUrl}/auth/google/callback`,
        microsoft: `${baseUrl}/auth/microsoft/callback`,
      },
      oauthConfigured: {
        google: Boolean(
          (process.env.GOOGLE_CLIENT_ID || '').trim() &&
            (process.env.GOOGLE_CLIENT_SECRET || '').trim(),
        ),
        microsoft: Boolean(
          (process.env.MICROSOFT_CLIENT_ID || '').trim() &&
            (process.env.MICROSOFT_CLIENT_SECRET || '').trim(),
        ),
      },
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
      storeName: db.settings.email.fromName || 'Advitya Sanatani Store',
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
        smtp: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
        googleOAuth: Boolean(
          (process.env.GOOGLE_CLIENT_ID || '').trim() &&
            (process.env.GOOGLE_CLIENT_SECRET || '').trim(),
        ),
        microsoftOAuth: Boolean(
          (process.env.MICROSOFT_CLIENT_ID || '').trim() &&
            (process.env.MICROSOFT_CLIENT_SECRET || '').trim(),
        ),
      },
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
        'external',
      ];
      const allowedIcons: MenuIconKey[] = [
        'none',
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
      ];

      const sanitizeIconUrl = (url?: string): string => {
        if (!url || !url.trim()) return '';
        return isSafeImageUrl(url.trim()) ? url.trim() : '';
      };

      sanitizedMenu = [];
      for (const item of body.menu) {
        const label = String(item.label || '').trim();
        if (!label) continue;
        const linkType: MenuLinkType = allowedTypes.includes(item.linkType)
          ? item.linkType
          : 'home';
        const iconKey: MenuIconKey =
          item.iconKey && allowedIcons.includes(item.iconKey) ? item.iconKey : 'none';
        const iconUrl = sanitizeIconUrl(item.iconUrl);

        if (linkType === 'external') {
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
            const subLabel = String(sub.label || '').trim();
            if (!subLabel) continue;
            const subType: MenuLinkType = allowedTypes.includes(sub.linkType)
              ? sub.linkType
              : 'category';
            if (subType === 'external' && !isSafeExternalUrl(String(sub.externalUrl || ''))) {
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
              categorySlug: sub.categorySlug ? String(sub.categorySlug).trim() : undefined,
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
          label: label.slice(0, 40),
          linkType,
          categorySlug: item.categorySlug ? String(item.categorySlug).trim() : undefined,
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
      nextAuth = {
        googleLoginEnabled:
          typeof body.auth.googleLoginEnabled === 'boolean'
            ? body.auth.googleLoginEnabled
            : db.settings.auth.googleLoginEnabled,
        microsoftLoginEnabled:
          typeof body.auth.microsoftLoginEnabled === 'boolean'
            ? body.auth.microsoftLoginEnabled
            : db.settings.auth.microsoftLoginEnabled,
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

    db.settings = mergeSettings({
      storeName: typeof body.storeName === 'string' ? body.storeName.trim() : db.settings.storeName,
      brandLogoUrl: typeof body.brandLogoUrl === 'string' ? body.brandLogoUrl.trim() : db.settings.brandLogoUrl,
      reviewsEnabled: typeof body.reviewsEnabled === 'boolean' ? body.reviewsEnabled : db.settings.reviewsEnabled,
      currency: body.currency ?? db.settings.currency,
      gateways: body.gateways ?? db.settings.gateways,
      shiprocket: body.shiprocket ?? db.settings.shiprocket,
      email: body.email ?? db.settings.email,
      auth: nextAuth,
      homepage: body.homepage ?? db.settings.homepage,
      menu: sanitizedMenu ?? db.settings.menu,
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

  app.post('/api/admin/notifications/test', requireAdmin, async (req, res) => {
    const to = String((req.body as {to?: unknown}).to || '').trim();
    if (!isValidEmail(to)) {
      res.status(400).json({error: 'Enter a valid recipient email address.'});
      return;
    }
    const db = loadDatabase();
    const log = await dispatchEmail(db, {
      to,
      subject: 'Test Email — Advitya Sanatani Store Notification System',
      text: 'Namaste,\n\nYour Advitya Sanatani Store email dispatch system is active and ready for order confirmations, contact inquiries, password resets, and restock alerts.',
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

  // PHP Source & ZIP Bundle
  app.get('/api/admin/php-bundle', requireAdmin, (_req, res) => {
    if (!fs.existsSync(PHP_EXPORT_DIR)) {
      res.json({files: []});
      return;
    }
    const db = loadDatabase();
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
      filename: 'database-dump.sql',
      description: 'Live MySQL dump generated from your current products & orders',
      content: generateSqlDump(db),
    });

    res.json({files});
  });

  app.get('/api/admin/download-bundle', requireAdmin, async (_req, res) => {
    const db = loadDatabase();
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

    rootFolder.file('database-dump.sql', generateSqlDump(db));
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
    if (fs.existsSync(UPLOADS_DIR)) {
      for (const img of fs.readdirSync(UPLOADS_DIR)) {
        const imgPath = path.resolve(UPLOADS_DIR, img);
        if (imgPath.startsWith(UPLOADS_DIR + path.sep) && fs.statSync(imgPath).isFile()) {
          uploadsFolder.file(img, fs.readFileSync(imgPath));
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

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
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
