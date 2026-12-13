import type {
  BrandLogoPreset,
  EcommerceMenuPresetId,
  FrontPageCardStyleMode,
  FrontPageCategoryNavMode,
  FrontPageDesignConfig,
  FrontPageHeroLayoutMode,
  FrontPageLayoutArchitecture,
  FrontPageShowcaseBandMode,
  ThemeTypographyAndColorConfig,
} from './storeTypes.ts';
import {ensureContrastText} from './themeAndBuilder.ts';

export type FrontPageIndustry25Key =
  | 'jordan_streetwear'
  | 'famita_fashion'
  | 'tshirt_drops'
  | 'luxury_watches_jewelry'
  | 'mechanical_auto'
  | 'doctor_clinic'
  | 'dental_care'
  | 'pharmacy_diagnostics'
  | 'cnc_hardware'
  | 'sacred_heritage'
  | 'gym_nutrition'
  | 'electronics_hifi'
  | 'gaming_esports'
  | 'furniture_interiors'
  | 'coffee_kitchen'
  | 'artisan_bakery'
  | 'organic_grocery'
  | 'pet_care'
  | 'clean_beauty'
  | 'books_stationery'
  | 'ayurveda_apothecary'
  | 'bridal_couture'
  | 'kids_toys'
  | 'camera_optics'
  | 'solar_ev_tech';

export type PlatformInspirationFamilyKey =
  | 'all'
  | 'amazon_electro'
  | 'flipkart_jiomart'
  | 'myntra_famita_zara'
  | 'jordan_nike'
  | 'meesho_value'
  | 'apple_bento'
  | 'woodmart_flatsome'
  | 'ebay_etsy'
  | 'luxury_tanishq';

export interface FrontPageDemoSlide {
  id: string;
  screenNumber: number; // 1..9
  screenType:
    | 'hero'
    | 'catalog'
    | 'lookbook'
    | 'cards'
    | 'pdp'
    | 'cart'
    | 'checkout'
    | 'mobile'
    | 'footer';
  title: string;
  subtitle: string;
  imageUrl: string;
}

export interface FrontPageTheme500Preset {
  id: number; // 1..500
  code: string; // FP-001 .. FP-500
  industry: FrontPageIndustry25Key;
  industryLabel: string;
  platformFamily: Exclude<PlatformInspirationFamilyKey, 'all'>;
  platformLabel: string;
  inspirationNote: string;
  variantName: string;
  name: string;
  isDark: boolean;
  sampleStoreName: string;
  sampleTagline: string;
  sampleAnnouncement: string;
  headerPreset: EcommerceMenuPresetId;
  menuStyleId: number;
  sideMenuStyleId: number;
  footerStyleId: number;
  buttonStyleId: number;
  productPageStyleId: number;
  categoryPageStyleId: number;
  productReviewStyleId: number;
  productDescriptionStyleId: number;
  googleReviewStyleId: number;
  testimonialStyleId: number;
  brandLogoPreset: BrandLogoPreset;
  heroImageUrl: string;
  imagePool: string[];
  frontPageDesign: FrontPageDesignConfig;
  theme: ThemeTypographyAndColorConfig;
}

const IMG_JORDAN = '/src/assets/images/theme_jordan_streetwear_1797092152838.jpg';
const IMG_FAMITA = '/src/assets/images/theme_famita_fashion_1797092152939.jpg';
const IMG_ELECTRONICS = '/src/assets/images/theme_electronics_audio_1797092152531.jpg';
const IMG_FURNITURE = '/src/assets/images/theme_furniture_interiors_1797092152732.jpg';
const IMG_MEDICAL = '/src/assets/images/theme_medical_wellness_1797092154030.jpg';
const IMG_SACRED_HERO = '/src/assets/images/hero_rudraksha_sanctum_1796471959526.jpg';
const IMG_HERITAGE_STORY = '/src/assets/images/banner_heritage_story_1796473100165.jpg';
const IMG_JAPA_BANNER = '/src/assets/images/banner_rudraksha_japa_1796473734777.jpg';
const IMG_SPHATIK_BANNER = '/src/assets/images/banner_sphatik_puja_1796473734080.jpg';
const IMG_SUMMER_SANCTUM = '/src/assets/images/banner_summer_sanctum_1796473100604.jpg';
const IMG_TEMPLE_BRASS = '/src/assets/images/banner_temple_brass_1796473734125.jpg';
const IMG_GANESHA = '/src/assets/images/product_brass_ganesha_1796471961255.jpg';
const IMG_5MUKHI = '/src/assets/images/product_five_mukhi_rudraksha_1796471960860.jpg';
const IMG_KARUNGALI = '/src/assets/images/product_karungali_mala_1796471962038.jpg';
const IMG_NIRAKAR = '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg';
const IMG_SHIVLING = '/src/assets/images/product_sphatik_shivling_1796471963545.jpg';

interface Industry25Blueprint {
  key: FrontPageIndustry25Key;
  label: string;
  inspirationNote: string;
  sampleStoreName: string;
  sampleTagline: string;
  sampleAnnouncement: string;
  h1Font: string;
  h2Font: string;
  bodyFont: string;
  brandLogoPreset: BrandLogoPreset;
  primaryTint: string;
  secondaryTint: string;
  warmTint: string;
  coolTint: string;
  lightCanvas: string;
  lightSurface: string;
  darkCanvas: string;
  darkSurface: string;
  heroImageUrl: string;
  imagePool: string[];
  preferredArchRotationOffset: number;
}

const INDUSTRY_BLUEPRINTS_25: Industry25Blueprint[] = [
  {
    key: 'jordan_streetwear',
    label: 'Jordan Architectural Streetwear & Sneakers',
    inspirationNote: 'Streetwear Drops, Footwear & Kinetic Court Culture',
    sampleStoreName: 'FLIGHT LAB 23',
    sampleTagline: 'Architectural Sneakers & Limited Court Drops',
    sampleAnnouncement: 'Fast & Secure Insured Express — National & Worldwide Dispatch',
    h1Font: 'Oswald',
    h2Font: 'Barlow Condensed',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'tarot',
    primaryTint: '#DC2626',
    secondaryTint: '#111111',
    warmTint: '#EA580C',
    coolTint: '#2563EB',
    lightCanvas: '#F8F8F8',
    lightSurface: '#FFFFFF',
    darkCanvas: '#0B0C10',
    darkSurface: '#151821',
    heroImageUrl: IMG_JORDAN,
    imagePool: [IMG_JORDAN, IMG_FAMITA, IMG_ELECTRONICS, IMG_FURNITURE, IMG_SUMMER_SANCTUM],
    preferredArchRotationOffset: 4,
  },
  {
    key: 'famita_fashion',
    label: 'Famita Minimal Editorial Fashion Lookbook',
    inspirationNote: 'Editorial Clothing, Tailoring & Studio Silhouettes',
    sampleStoreName: 'FAMITA ATELIER',
    sampleTagline: 'Clean Tailoring, Trench Silhouettes & Minimal Leather',
    sampleAnnouncement: 'Seasonal Lookbook · Free Fast & Secure Shipping Above Threshold',
    h1Font: 'Cormorant Garamond',
    h2Font: 'Plus Jakarta Sans',
    bodyFont: 'DM Sans',
    brandLogoPreset: 'lotus',
    primaryTint: '#18181B',
    secondaryTint: '#854D0E',
    warmTint: '#9A3412',
    coolTint: '#334155',
    lightCanvas: '#FFFFFF',
    lightSurface: '#FAF9F7',
    darkCanvas: '#111113',
    darkSurface: '#1B1B1F',
    heroImageUrl: IMG_FAMITA,
    imagePool: [IMG_FAMITA, IMG_FURNITURE, IMG_JORDAN, IMG_MEDICAL, IMG_HERITAGE_STORY],
    preferredArchRotationOffset: 3,
  },
  {
    key: 'tshirt_drops',
    label: 'T-Shirt & Heavyweight Apparel Store',
    inspirationNote: 'Multi-Brand Youth Apparel & Drop Culture',
    sampleStoreName: 'THREADCRAFT 240GSM',
    sampleTagline: 'Boxy Heavyweight Cotton Tees & Capsule Prints',
    sampleAnnouncement: 'New Oversized Capsule Live · National & International Courier',
    h1Font: 'Outfit',
    h2Font: 'Oswald',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'tarot',
    primaryTint: '#E11D48',
    secondaryTint: '#111827',
    warmTint: '#D97706',
    coolTint: '#1D4ED8',
    lightCanvas: '#FAFAFC',
    lightSurface: '#FFFFFF',
    darkCanvas: '#0F1117',
    darkSurface: '#181B24',
    heroImageUrl: IMG_JORDAN,
    imagePool: [IMG_JORDAN, IMG_FAMITA, IMG_FURNITURE, IMG_ELECTRONICS, IMG_TEMPLE_BRASS],
    preferredArchRotationOffset: 2,
  },
  {
    key: 'luxury_watches_jewelry',
    label: 'Fine Jewelry, Watches & Couture Vault',
    inspirationNote: 'Fine Horology, Hallmarked Gold & Couture Flagship',
    sampleStoreName: 'AURELIA HOROLOGY',
    sampleTagline: '22K Hallmarked Gold, Solitaires & Mechanical Calibers',
    sampleAnnouncement: 'Insured Tamper-Sealed Vault Delivery Worldwide',
    h1Font: 'Playfair Display',
    h2Font: 'Cormorant Garamond',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'lotus',
    primaryTint: '#9A6F26',
    secondaryTint: '#7A241D',
    warmTint: '#B45309',
    coolTint: '#1E293B',
    lightCanvas: '#FCFBF8',
    lightSurface: '#FFFFFF',
    darkCanvas: '#100E0C',
    darkSurface: '#1B1714',
    heroImageUrl: IMG_TEMPLE_BRASS,
    imagePool: [IMG_TEMPLE_BRASS, IMG_GANESHA, IMG_SHIVLING, IMG_FAMITA, IMG_SPHATIK_BANNER],
    preferredArchRotationOffset: 11,
  },
  {
    key: 'mechanical_auto',
    label: 'Mechanical, Motorsport & OEM Auto Spares',
    inspirationNote: 'High-Density Auto Catalog & Marketplace Parts Matrix',
    sampleStoreName: 'APEX TORQUE OEM',
    sampleTagline: 'Forged Pistons, Ceramic Brakes & Workshop Systems',
    sampleAnnouncement: 'Same-Day Heavy Cargo Dispatch · Tracked National & Global',
    h1Font: 'Barlow Condensed',
    h2Font: 'Archivo',
    bodyFont: 'IBM Plex Sans',
    brandLogoPreset: 'tarot',
    primaryTint: '#D97706',
    secondaryTint: '#B91C1C',
    warmTint: '#EA580C',
    coolTint: '#0284C7',
    lightCanvas: '#F4F5F7',
    lightSurface: '#FFFFFF',
    darkCanvas: '#0D1016',
    darkSurface: '#161B24',
    heroImageUrl: IMG_ELECTRONICS,
    imagePool: [IMG_ELECTRONICS, IMG_JORDAN, IMG_FURNITURE, IMG_MEDICAL, IMG_SUMMER_SANCTUM],
    preferredArchRotationOffset: 0,
  },
  {
    key: 'doctor_clinic',
    label: 'Doctor Clinic, Diagnostics & Clinical Care',
    inspirationNote: 'Precision Medical Store & Clinical Catalog',
    sampleStoreName: 'MEDCORE CLINICAL',
    sampleTagline: 'Physician-Grade Diagnostic Devices & Home Recovery',
    sampleAnnouncement: 'ISO-Certified Medical Gear · Fast & Secure Cold/Safe Dispatch',
    h1Font: 'Plus Jakarta Sans',
    h2Font: 'Outfit',
    bodyFont: 'DM Sans',
    brandLogoPreset: 'cross',
    primaryTint: '#0369A1',
    secondaryTint: '#0D9488',
    warmTint: '#1D4ED8',
    coolTint: '#0F766E',
    lightCanvas: '#F3F8FB',
    lightSurface: '#FFFFFF',
    darkCanvas: '#091521',
    darkSurface: '#112233',
    heroImageUrl: IMG_MEDICAL,
    imagePool: [IMG_MEDICAL, IMG_FURNITURE, IMG_ELECTRONICS, IMG_SPHATIK_BANNER, IMG_FAMITA],
    preferredArchRotationOffset: 7,
  },
  {
    key: 'dental_care',
    label: 'Dental Studio & Precision Oral Care',
    inspirationNote: 'Clean Mint/Porcelain Clinical Atelier',
    sampleStoreName: 'AURADENT LAB',
    sampleTagline: 'Sonic Irrigators, Nano-Hydroxyapatite & Align Care',
    sampleAnnouncement: 'Dentist-Formulated Kits Shipped Nationwide & Worldwide',
    h1Font: 'Manrope',
    h2Font: 'DM Sans',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'cross',
    primaryTint: '#0284C7',
    secondaryTint: '#0891B2',
    warmTint: '#0F766E',
    coolTint: '#2563EB',
    lightCanvas: '#F2FAFC',
    lightSurface: '#FFFFFF',
    darkCanvas: '#0A171C',
    darkSurface: '#13242B',
    heroImageUrl: IMG_MEDICAL,
    imagePool: [IMG_MEDICAL, IMG_SPHATIK_BANNER, IMG_FAMITA, IMG_FURNITURE, IMG_ELECTRONICS],
    preferredArchRotationOffset: 10,
  },
  {
    key: 'pharmacy_diagnostics',
    label: 'Pharmacy, Supplements & Health Mega-Mart',
    inspirationNote: 'Quick-Commerce Health Store & Value Bundles',
    sampleStoreName: 'VITALRX APOTHECARY',
    sampleTagline: 'Bioavailable Nutraceuticals & Home Health Monitoring',
    sampleAnnouncement: 'Temperature-Controlled Fast & Secure Courier Network',
    h1Font: 'Outfit',
    h2Font: 'IBM Plex Sans',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'cross',
    primaryTint: '#059669',
    secondaryTint: '#0369A1',
    warmTint: '#10B981',
    coolTint: '#0284C7',
    lightCanvas: '#F4FBF8',
    lightSurface: '#FFFFFF',
    darkCanvas: '#081814',
    darkSurface: '#102620',
    heroImageUrl: IMG_MEDICAL,
    imagePool: [IMG_MEDICAL, IMG_FURNITURE, IMG_SPHATIK_BANNER, IMG_HERITAGE_STORY, IMG_FAMITA],
    preferredArchRotationOffset: 1,
  },
  {
    key: 'cnc_hardware',
    label: 'CNC Tooling & Architectural Hardware',
    inspirationNote: 'Industrial Showroom & Department Tree Catalog',
    sampleStoreName: 'FORGELINE WORKSHOP',
    sampleTagline: 'Brushless Drills, Carbide Bits & Modular Cabinetry',
    sampleAnnouncement: 'Heavy Crate & Parcel Courier · Pan-India & Export',
    h1Font: 'Archivo',
    h2Font: 'Barlow Condensed',
    bodyFont: 'IBM Plex Sans',
    brandLogoPreset: 'tarot',
    primaryTint: '#B45309',
    secondaryTint: '#DC2626',
    warmTint: '#CA8A04',
    coolTint: '#1E293B',
    lightCanvas: '#F5F4F0',
    lightSurface: '#FFFFFF',
    darkCanvas: '#111214',
    darkSurface: '#1B1D21',
    heroImageUrl: IMG_FURNITURE,
    imagePool: [IMG_FURNITURE, IMG_ELECTRONICS, IMG_JORDAN, IMG_TEMPLE_BRASS, IMG_MEDICAL],
    preferredArchRotationOffset: 8,
  },
  {
    key: 'sacred_heritage',
    label: 'Sacred Relics, Rudraksha & Heritage Brass',
    inspirationNote: 'Heirloom Artisanal Sanctum & Temple Craft Storefront',
    sampleStoreName: 'Advitya Sanatani Store',
    sampleTagline: 'Sacred Relics & Brass',
    sampleAnnouncement: 'Certified Himalayan Rudraksha & Kumbakonam Chola Brass',
    h1Font: 'Cormorant Garamond',
    h2Font: 'Cormorant Garamond',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'lotus',
    primaryTint: '#7A241D',
    secondaryTint: '#9A6F26',
    warmTint: '#B45309',
    coolTint: '#1F4E2C',
    lightCanvas: '#FAF7F2',
    lightSurface: '#FFFFFF',
    darkCanvas: '#16110E',
    darkSurface: '#221A15',
    heroImageUrl: IMG_SACRED_HERO,
    imagePool: [
      IMG_SACRED_HERO,
      IMG_HERITAGE_STORY,
      IMG_JAPA_BANNER,
      IMG_SPHATIK_BANNER,
      IMG_TEMPLE_BRASS,
      IMG_GANESHA,
      IMG_NIRAKAR,
      IMG_SHIVLING,
    ],
    preferredArchRotationOffset: 0,
  },
  {
    key: 'gym_nutrition',
    label: 'Gym Performance, Sportswear & Nutrition',
    inspirationNote: 'Athletic Drops & Value Supplement Store',
    sampleStoreName: 'IRONPULSE ATHLETICS',
    sampleTagline: 'Competition Gear, Whey Isolate & Training Wear',
    sampleAnnouncement: 'Express Gym & Hydration Dispatch Nationwide',
    h1Font: 'Oswald',
    h2Font: 'Montserrat',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'tarot',
    primaryTint: '#EF4444',
    secondaryTint: '#16A34A',
    warmTint: '#F97316',
    coolTint: '#0284C7',
    lightCanvas: '#F6F7F9',
    lightSurface: '#FFFFFF',
    darkCanvas: '#090B0E',
    darkSurface: '#14171D',
    heroImageUrl: IMG_JORDAN,
    imagePool: [IMG_JORDAN, IMG_ELECTRONICS, IMG_MEDICAL, IMG_FAMITA, IMG_SUMMER_SANCTUM],
    preferredArchRotationOffset: 4,
  },
  {
    key: 'electronics_hifi',
    label: 'Electronics, Hi-Fi Audio & Apple-Style Tech',
    inspirationNote: 'Bento Tech Showcase & Marketplace Comparison Store',
    sampleStoreName: 'VOLTAIRE AUDIO LABS',
    sampleTagline: 'Planar Headphones, R2R DACs & Smart Desk Instruments',
    sampleAnnouncement: 'Insured Priority Air Courier · 2-Year Warranty Direct',
    h1Font: 'Outfit',
    h2Font: 'Plus Jakarta Sans',
    bodyFont: 'DM Sans',
    brandLogoPreset: 'tarot',
    primaryTint: '#2563EB',
    secondaryTint: '#0EA5E9',
    warmTint: '#F59E0B',
    coolTint: '#4F46E5',
    lightCanvas: '#F5F6F8',
    lightSurface: '#FFFFFF',
    darkCanvas: '#0B0D12',
    darkSurface: '#141821',
    heroImageUrl: IMG_ELECTRONICS,
    imagePool: [IMG_ELECTRONICS, IMG_FURNITURE, IMG_JORDAN, IMG_MEDICAL, IMG_SPHATIK_BANNER],
    preferredArchRotationOffset: 7,
  },
  {
    key: 'gaming_esports',
    label: 'Gaming Rigs, Keyboards & Esports Studio',
    inspirationNote: 'Dark Bento Hardware Hub & Flash Drop Cards',
    sampleStoreName: 'NEXUS RIGS PRO',
    sampleTagline: 'Hall-Effect Keyboards, 8K Mice & Studio Acoustic Desk',
    sampleAnnouncement: 'Custom Build & Express Insured Courier Across India & EU',
    h1Font: 'Outfit',
    h2Font: 'Barlow Condensed',
    bodyFont: 'IBM Plex Sans',
    brandLogoPreset: 'tarot',
    primaryTint: '#7C3AED',
    secondaryTint: '#EC4899',
    warmTint: '#F59E0B',
    coolTint: '#06B6D4',
    lightCanvas: '#F5F4FB',
    lightSurface: '#FFFFFF',
    darkCanvas: '#090910',
    darkSurface: '#131321',
    heroImageUrl: IMG_ELECTRONICS,
    imagePool: [IMG_ELECTRONICS, IMG_JORDAN, IMG_FURNITURE, IMG_SUMMER_SANCTUM, IMG_FAMITA],
    preferredArchRotationOffset: 7,
  },
  {
    key: 'furniture_interiors',
    label: 'Furniture, Lighting & IKEA/Nordic Interiors',
    inspirationNote: 'Catalog Grid, Lookbook Room Sets & Bento Spotlight',
    sampleStoreName: 'KYOTO OAK INTERIORS',
    sampleTagline: 'Solid White Oak Lounge Pieces & Brushed Brass Luminaires',
    sampleAnnouncement: 'White-Glove Furniture & Insured Parcel Delivery',
    h1Font: 'Cormorant Garamond',
    h2Font: 'DM Sans',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'lotus',
    primaryTint: '#854D0E',
    secondaryTint: '#3F6212',
    warmTint: '#B45309',
    coolTint: '#334155',
    lightCanvas: '#F9F8F5',
    lightSurface: '#FFFFFF',
    darkCanvas: '#141311',
    darkSurface: '#1E1C19',
    heroImageUrl: IMG_FURNITURE,
    imagePool: [IMG_FURNITURE, IMG_FAMITA, IMG_TEMPLE_BRASS, IMG_HERITAGE_STORY, IMG_MEDICAL],
    preferredArchRotationOffset: 10,
  },
  {
    key: 'coffee_kitchen',
    label: 'Specialty Coffee, Espresso & Copper Kitchen',
    inspirationNote: 'Roastery Editorial & Subscription Marketplace',
    sampleStoreName: 'ROASTERY & COPPER',
    sampleTagline: 'Single-Estate Microlots, Pour-Over Drippers & Grinders',
    sampleAnnouncement: 'Freshly Roasted Weekly · Tracked Express Dispatch',
    h1Font: 'Playfair Display',
    h2Font: 'Outfit',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'lotus',
    primaryTint: '#78350F',
    secondaryTint: '#9A3412',
    warmTint: '#D97706',
    coolTint: '#14532D',
    lightCanvas: '#FAF7F3',
    lightSurface: '#FFFFFF',
    darkCanvas: '#15100D',
    darkSurface: '#211914',
    heroImageUrl: IMG_FURNITURE,
    imagePool: [IMG_FURNITURE, IMG_HERITAGE_STORY, IMG_TEMPLE_BRASS, IMG_FAMITA, IMG_SUMMER_SANCTUM],
    preferredArchRotationOffset: 9,
  },
  {
    key: 'artisan_bakery',
    label: 'Artisan Patisserie, Chocolate & Gift Boxes',
    inspirationNote: 'Boutique Gift Bento & Visual Category Rail',
    sampleStoreName: 'MAISON LEVAIN',
    sampleTagline: 'Couverture Pralines, Sourdough & Luxury Hampers',
    sampleAnnouncement: 'Same-Day Metro & Temperature-Safe Air Express',
    h1Font: 'Cormorant Garamond',
    h2Font: 'Lora',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'lotus',
    primaryTint: '#9D174D',
    secondaryTint: '#854D0E',
    warmTint: '#EA580C',
    coolTint: '#4C1D95',
    lightCanvas: '#FDF8F9',
    lightSurface: '#FFFFFF',
    darkCanvas: '#170E12',
    darkSurface: '#24171D',
    heroImageUrl: IMG_FAMITA,
    imagePool: [IMG_FAMITA, IMG_FURNITURE, IMG_SUMMER_SANCTUM, IMG_TEMPLE_BRASS, IMG_HERITAGE_STORY],
    preferredArchRotationOffset: 3,
  },
  {
    key: 'organic_grocery',
    label: 'Organic Pantry, JioMart & Fresh Harvest',
    inspirationNote: 'Quick-Commerce Category Stories & Daily Essentials',
    sampleStoreName: 'PRANA HARVEST CO.',
    sampleTagline: 'Stone-Ground Spices, A2 Bilona Ghee & Forest Honey',
    sampleAnnouncement: 'Direct Farm-to-Kitchen Fast & Secure Shipping',
    h1Font: 'Lora',
    h2Font: 'Outfit',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'lotus',
    primaryTint: '#15803D',
    secondaryTint: '#854D0E',
    warmTint: '#CA8A04',
    coolTint: '#0F766E',
    lightCanvas: '#F5FAF5',
    lightSurface: '#FFFFFF',
    darkCanvas: '#0D1710',
    darkSurface: '#16241B',
    heroImageUrl: IMG_HERITAGE_STORY,
    imagePool: [IMG_HERITAGE_STORY, IMG_FURNITURE, IMG_MEDICAL, IMG_SUMMER_SANCTUM, IMG_5MUKHI],
    preferredArchRotationOffset: 1,
  },
  {
    key: 'pet_care',
    label: 'Pet Nutrition, Grooming & Vet Accessories',
    inspirationNote: 'Clean Pet Store Tabs & Value Bundles',
    sampleStoreName: 'PAWWELL COLLECTIVE',
    sampleTagline: 'Freeze-Dried Meals, Orthopedic Beds & Gentle Grooming',
    sampleAnnouncement: 'Vet-Formulated Essentials · Fast Pan-India Delivery',
    h1Font: 'Outfit',
    h2Font: 'Manrope',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'angel',
    primaryTint: '#EA580C',
    secondaryTint: '#0D9488',
    warmTint: '#D97706',
    coolTint: '#2563EB',
    lightCanvas: '#FCF8F4',
    lightSurface: '#FFFFFF',
    darkCanvas: '#17110C',
    darkSurface: '#231A13',
    heroImageUrl: IMG_FURNITURE,
    imagePool: [IMG_FURNITURE, IMG_MEDICAL, IMG_FAMITA, IMG_JORDAN, IMG_SUMMER_SANCTUM],
    preferredArchRotationOffset: 5,
  },
  {
    key: 'clean_beauty',
    label: 'Clean Beauty, Nykaa & Sephora Storefront',
    inspirationNote: 'Beauty Swatches, Story Bubbles & Lookbook Pair',
    sampleStoreName: 'VERDANT BOTANICA',
    sampleTagline: 'Clinical Barrier Serums, Cold-Pressed Oils & Spf',
    sampleAnnouncement: 'Dermatologist Tested · Sealed Priority Courier Worldwide',
    h1Font: 'Cormorant Garamond',
    h2Font: 'DM Sans',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'lotus',
    primaryTint: '#BE185D',
    secondaryTint: '#065F46',
    warmTint: '#B45309',
    coolTint: '#4338CA',
    lightCanvas: '#FDF8FA',
    lightSurface: '#FFFFFF',
    darkCanvas: '#160D12',
    darkSurface: '#22151C',
    heroImageUrl: IMG_MEDICAL,
    imagePool: [IMG_MEDICAL, IMG_FAMITA, IMG_SPHATIK_BANNER, IMG_FURNITURE, IMG_SUMMER_SANCTUM],
    preferredArchRotationOffset: 2,
  },
  {
    key: 'books_stationery',
    label: 'Independent Bookstore, Paper & Fountain Pens',
    inspirationNote: 'Broadsheet Literary Archive & Collection Filter',
    sampleStoreName: 'FOLIO & INK ARCHIVE',
    sampleTagline: 'First Editions, Cotton Sketchbooks & Japanese Nibs',
    sampleAnnouncement: 'Corner-Protected Archival Packaging · Worldwide Post & Air',
    h1Font: 'Playfair Display',
    h2Font: 'Lora',
    bodyFont: 'IBM Plex Sans',
    brandLogoPreset: 'om',
    primaryTint: '#1E3A8A',
    secondaryTint: '#7A241D',
    warmTint: '#9A6F26',
    coolTint: '#0F766E',
    lightCanvas: '#F8F7F4',
    lightSurface: '#FFFFFF',
    darkCanvas: '#101219',
    darkSurface: '#181C26',
    heroImageUrl: IMG_HERITAGE_STORY,
    imagePool: [IMG_HERITAGE_STORY, IMG_FURNITURE, IMG_FAMITA, IMG_SPHATIK_BANNER, IMG_TEMPLE_BRASS],
    preferredArchRotationOffset: 9,
  },
  {
    key: 'ayurveda_apothecary',
    label: 'Ayurveda, Rasayana & Classical Apothecary',
    inspirationNote: 'Off-White Emerald & Gold Classical Storefront',
    sampleStoreName: 'VEDIC RASAYANA LABS',
    sampleTagline: 'Classical Kashayam, Chyawanprash & Copper Vessels',
    sampleAnnouncement: 'AYUSH Compliant · Pan-India & Global Tracked Shipping',
    h1Font: 'Cormorant Garamond',
    h2Font: 'Plus Jakarta Sans',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'om',
    primaryTint: '#065F46',
    secondaryTint: '#9A6F26',
    warmTint: '#B45309',
    coolTint: '#0F766E',
    lightCanvas: '#F7FAF7',
    lightSurface: '#FFFFFF',
    darkCanvas: '#091712',
    darkSurface: '#11251E',
    heroImageUrl: IMG_HERITAGE_STORY,
    imagePool: [IMG_HERITAGE_STORY, IMG_MEDICAL, IMG_JAPA_BANNER, IMG_TEMPLE_BRASS, IMG_KARUNGALI],
    preferredArchRotationOffset: 10,
  },
  {
    key: 'bridal_couture',
    label: 'Bridal Silk Couture & Zara-Style Editorial',
    inspirationNote: 'Zara Full-Bleed Silk Campaign & Bridal Triptych',
    sampleStoreName: 'BANARAS ZARI MAISON',
    sampleTagline: 'Pure Katan Silk Lehengas, Zardozi & Bridal Sarees',
    sampleAnnouncement: 'Custom Tailoring & Insured Worldwide Express Courier',
    h1Font: 'Playfair Display',
    h2Font: 'Cormorant Garamond',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'lotus',
    primaryTint: '#881337',
    secondaryTint: '#9A6F26',
    warmTint: '#B45309',
    coolTint: '#065F46',
    lightCanvas: '#FCF8F9',
    lightSurface: '#FFFFFF',
    darkCanvas: '#170B0F',
    darkSurface: '#241319',
    heroImageUrl: IMG_FAMITA,
    imagePool: [IMG_FAMITA, IMG_TEMPLE_BRASS, IMG_SACRED_HERO, IMG_GANESHA, IMG_SPHATIK_BANNER],
    preferredArchRotationOffset: 6,
  },
  {
    key: 'kids_toys',
    label: 'Kids Apparel & Heirloom Wooden Toys',
    inspirationNote: 'Clean Family Store & Category Filter Strip',
    sampleStoreName: 'LITTLE BIRCH STUDIO',
    sampleTagline: 'Organic Muslin Layers & Beechwood Montessori Toys',
    sampleAnnouncement: 'Non-Toxic Water-Based Finishes · Fast Family Delivery',
    h1Font: 'Outfit',
    h2Font: 'Manrope',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'angel',
    primaryTint: '#D97706',
    secondaryTint: '#059669',
    warmTint: '#E11D48',
    coolTint: '#0284C7',
    lightCanvas: '#FAF9F5',
    lightSurface: '#FFFFFF',
    darkCanvas: '#15130E',
    darkSurface: '#201D16',
    heroImageUrl: IMG_FURNITURE,
    imagePool: [IMG_FURNITURE, IMG_FAMITA, IMG_SUMMER_SANCTUM, IMG_MEDICAL, IMG_HERITAGE_STORY],
    preferredArchRotationOffset: 5,
  },
  {
    key: 'camera_optics',
    label: 'Cinema Cameras, Lenses & Creator Studio',
    inspirationNote: 'Apple Bento Optics & Dark Technical Storefront',
    sampleStoreName: 'OPTIKA CINE GEAR',
    sampleTagline: 'Prime Lenses, Carbon Tripods & True-Color Keylights',
    sampleAnnouncement: 'Shock-Proof Pelican Transit · Express Insured Shipping',
    h1Font: 'Outfit',
    h2Font: 'Barlow Condensed',
    bodyFont: 'IBM Plex Sans',
    brandLogoPreset: 'tarot',
    primaryTint: '#E11D48',
    secondaryTint: '#0EA5E9',
    warmTint: '#F59E0B',
    coolTint: '#6366F1',
    lightCanvas: '#F6F7F9',
    lightSurface: '#FFFFFF',
    darkCanvas: '#0A0B0E',
    darkSurface: '#15171E',
    heroImageUrl: IMG_ELECTRONICS,
    imagePool: [IMG_ELECTRONICS, IMG_JORDAN, IMG_FURNITURE, IMG_FAMITA, IMG_SPHATIK_BANNER],
    preferredArchRotationOffset: 7,
  },
  {
    key: 'solar_ev_tech',
    label: 'Solar Power Stations, EV & Clean Energy',
    inspirationNote: 'Hardware Utility Marketplace & Bento Spec Cards',
    sampleStoreName: 'HELIOGRID ENERGY',
    sampleTagline: 'LiFePO4 Portable Power, Monocrystalline Panels & EV',
    sampleAnnouncement: 'Heavy Hazmat-Certified Fast Logistics Pan-India',
    h1Font: 'Outfit',
    h2Font: 'Plus Jakarta Sans',
    bodyFont: 'DM Sans',
    brandLogoPreset: 'cross',
    primaryTint: '#0D9488',
    secondaryTint: '#1D4ED8',
    warmTint: '#D97706',
    coolTint: '#16A34A',
    lightCanvas: '#F3F9F8',
    lightSurface: '#FFFFFF',
    darkCanvas: '#091516',
    darkSurface: '#112224',
    heroImageUrl: IMG_ELECTRONICS,
    imagePool: [IMG_ELECTRONICS, IMG_MEDICAL, IMG_FURNITURE, IMG_JORDAN, IMG_SUMMER_SANCTUM],
    preferredArchRotationOffset: 0,
  },
];

interface PlatformLayoutTemplate20 {
  variantName: string;
  platformFamily: Exclude<PlatformInspirationFamilyKey, 'all'>;
  platformLabel: string;
  isDark?: boolean;
  architecture: FrontPageLayoutArchitecture;
  heroLayoutMode: FrontPageHeroLayoutMode;
  cardStyle: FrontPageCardStyleMode;
  categoryNavMode: FrontPageCategoryNavMode;
  showcaseBandMode: FrontPageShowcaseBandMode;
  cardAspect: FrontPageDesignConfig['cardAspect'];
  cardRadiusPx: number;
  gridColumnsDesktop: 2 | 3 | 4 | 5;
  surfaceElevation: FrontPageDesignConfig['surfaceElevation'];
  sectionRhythm: FrontPageDesignConfig['sectionRhythm'];
  headerPreset: EcommerceMenuPresetId;
  colorFormula:
    | 'marketplace_white_navy'
    | 'flipkart_crisp_blue_amber'
    | 'myntra_clean_rose'
    | 'famita_pure_gallery'
    | 'jordan_obsidian_red'
    | 'meesho_plum_clean'
    | 'zara_editorial_monochrome'
    | 'apple_frost_silver'
    | 'jiomart_emerald_clean'
    | 'ebay_clean_grid'
    | 'woodmart_warm_linen'
    | 'flatsome_studio_slate'
    | 'porto_dark_header_light_grid'
    | 'etsy_artisan_cream'
    | 'tanishq_sandstone_gold'
    | 'ikea_scandi_clean'
    | 'nykaa_ivory_berry'
    | 'decathlon_cool_slate'
    | 'savoy_minimal_stone'
    | 'xstore_midnight_pro';
  accentSlot: 'primary' | 'secondary' | 'warm' | 'cool';
  menuStyleOffset: number;
  sideMenuOffset: number;
  footerStyleOffset: number;
  buttonStyleOffset: number;
  pdpStyleOffset: number;
  h1SizePx: number;
  h2SizePx: number;
  bodySizePx: number;
}

const PLATFORM_LAYOUT_TEMPLATES_20: PlatformLayoutTemplate20[] = [
  {
    variantName: '01 Amazon & Electro Department Hub',
    platformFamily: 'amazon_electro',
    platformLabel: 'Amazon / Electro WooCommerce',
    architecture: 'amazon_marketplace_hub',
    heroLayoutMode: 'marketplace_sidebar_hero',
    cardStyle: 'marketplace_dense',
    categoryNavMode: 'department_sidebar',
    showcaseBandMode: 'deals_carousel_strip',
    cardAspect: '1/1',
    cardRadiusPx: 6,
    gridColumnsDesktop: 5,
    surfaceElevation: 'flat_hairline',
    sectionRhythm: 'dense_grid',
    headerPreset: 'amazon_mega_bar',
    colorFormula: 'marketplace_white_navy',
    accentSlot: 'warm',
    menuStyleOffset: 8,
    sideMenuOffset: 10,
    footerStyleOffset: 14,
    buttonStyleOffset: 12,
    pdpStyleOffset: 5,
    h1SizePx: 40,
    h2SizePx: 24,
    bodySizePx: 14,
  },
  {
    variantName: '02 Flipkart Category Story & Deal Matrix',
    platformFamily: 'flipkart_jiomart',
    platformLabel: 'Flipkart Big-Deals Grid',
    architecture: 'flipkart_deals_grid',
    heroLayoutMode: 'split_showcase',
    cardStyle: 'marketplace_dense',
    categoryNavMode: 'circular_rail',
    showcaseBandMode: 'deals_carousel_strip',
    cardAspect: '4/3',
    cardRadiusPx: 8,
    gridColumnsDesktop: 4,
    surfaceElevation: 'soft_shadow',
    sectionRhythm: 'dense_grid',
    headerPreset: 'flipkart_utility',
    colorFormula: 'flipkart_crisp_blue_amber',
    accentSlot: 'cool',
    menuStyleOffset: 16,
    sideMenuOffset: 22,
    footerStyleOffset: 20,
    buttonStyleOffset: 28,
    pdpStyleOffset: 14,
    h1SizePx: 42,
    h2SizePx: 26,
    bodySizePx: 14,
  },
  {
    variantName: '03 Myntra Fashion Swatch & Portrait Grid',
    platformFamily: 'myntra_famita_zara',
    platformLabel: 'Myntra Fashion Lookbook',
    architecture: 'myntra_fashion_studio',
    heroLayoutMode: 'lookbook_mosaic',
    cardStyle: 'fashion_lookbook',
    categoryNavMode: 'collection_tabs',
    showcaseBandMode: 'shop_the_look_pair',
    cardAspect: '3/4',
    cardRadiusPx: 4,
    gridColumnsDesktop: 4,
    surfaceElevation: 'flat_hairline',
    sectionRhythm: 'airy_lookbook',
    headerPreset: 'myntra_fashion',
    colorFormula: 'myntra_clean_rose',
    accentSlot: 'primary',
    menuStyleOffset: 21,
    sideMenuOffset: 31,
    footerStyleOffset: 11,
    buttonStyleOffset: 41,
    pdpStyleOffset: 18,
    h1SizePx: 44,
    h2SizePx: 27,
    bodySizePx: 14,
  },
  {
    variantName: '04 Famita Home-3 Minimal Atelier',
    platformFamily: 'myntra_famita_zara',
    platformLabel: 'Famita Home-3 WordPress',
    architecture: 'famita_editorial_lookbook',
    heroLayoutMode: 'lookbook_mosaic',
    cardStyle: 'fashion_lookbook',
    categoryNavMode: 'none',
    showcaseBandMode: 'shop_the_look_pair',
    cardAspect: '3/4',
    cardRadiusPx: 2,
    gridColumnsDesktop: 4,
    surfaceElevation: 'flat_hairline',
    sectionRhythm: 'airy_lookbook',
    headerPreset: 'minimal_single_row',
    colorFormula: 'famita_pure_gallery',
    accentSlot: 'secondary',
    menuStyleOffset: 4,
    sideMenuOffset: 14,
    footerStyleOffset: 8,
    buttonStyleOffset: 24,
    pdpStyleOffset: 22,
    h1SizePx: 46,
    h2SizePx: 28,
    bodySizePx: 14,
  },
  {
    variantName: '05 Jordan Kinetic Dark Split Drop',
    platformFamily: 'jordan_nike',
    platformLabel: 'Jordan / Nike Drop Flagship',
    isDark: true,
    architecture: 'jordan_athletic_split',
    heroLayoutMode: 'split_showcase',
    cardStyle: 'streetwear_drop',
    categoryNavMode: 'collection_tabs',
    showcaseBandMode: 'shop_the_look_pair',
    cardAspect: '4/3',
    cardRadiusPx: 6,
    gridColumnsDesktop: 4,
    surfaceElevation: 'bold_border',
    sectionRhythm: 'bold_editorial',
    headerPreset: 'nike_athletic',
    colorFormula: 'jordan_obsidian_red',
    accentSlot: 'primary',
    menuStyleOffset: 12,
    sideMenuOffset: 24,
    footerStyleOffset: 42,
    buttonStyleOffset: 15,
    pdpStyleOffset: 10,
    h1SizePx: 50,
    h2SizePx: 30,
    bodySizePx: 15,
  },
  {
    variantName: '06 Meesho Social Value & Price-Tier Grid',
    platformFamily: 'meesho_value',
    platformLabel: 'Meesho Value Commerce',
    architecture: 'meesho_value_bazaar',
    heroLayoutMode: 'minimal_framed',
    cardStyle: 'value_social_card',
    categoryNavMode: 'price_tiers',
    showcaseBandMode: 'deals_carousel_strip',
    cardAspect: '1/1',
    cardRadiusPx: 10,
    gridColumnsDesktop: 4,
    surfaceElevation: 'flat_hairline',
    sectionRhythm: 'dense_grid',
    headerPreset: 'flipkart_utility',
    colorFormula: 'meesho_plum_clean',
    accentSlot: 'primary',
    menuStyleOffset: 33,
    sideMenuOffset: 45,
    footerStyleOffset: 29,
    buttonStyleOffset: 63,
    pdpStyleOffset: 30,
    h1SizePx: 40,
    h2SizePx: 25,
    bodySizePx: 14,
  },
  {
    variantName: '07 Zara Oversized 2-Column Editorial',
    platformFamily: 'myntra_famita_zara',
    platformLabel: 'Zara Minimal Campaign',
    architecture: 'zara_avant_garde',
    heroLayoutMode: 'full_cinematic',
    cardStyle: 'fashion_lookbook',
    categoryNavMode: 'none',
    showcaseBandMode: 'editorial_3_pillar',
    cardAspect: '4/5',
    cardRadiusPx: 0,
    gridColumnsDesktop: 2,
    surfaceElevation: 'flat_hairline',
    sectionRhythm: 'airy_lookbook',
    headerPreset: 'zara_editorial',
    colorFormula: 'zara_editorial_monochrome',
    accentSlot: 'secondary',
    menuStyleOffset: 51,
    sideMenuOffset: 58,
    footerStyleOffset: 61,
    buttonStyleOffset: 77,
    pdpStyleOffset: 44,
    h1SizePx: 52,
    h2SizePx: 32,
    bodySizePx: 15,
  },
  {
    variantName: '08 Apple-Style 5-Tile Bento Flagship',
    platformFamily: 'apple_bento',
    platformLabel: 'Apple / Blocksy Bento Grid',
    architecture: 'apple_bento_flagship',
    heroLayoutMode: 'bento_hero_split',
    cardStyle: 'bento_minimal',
    categoryNavMode: 'none',
    showcaseBandMode: 'bento_5_tile',
    cardAspect: '4/3',
    cardRadiusPx: 18,
    gridColumnsDesktop: 3,
    surfaceElevation: 'soft_shadow',
    sectionRhythm: 'balanced',
    headerPreset: 'shopify_luxury',
    colorFormula: 'apple_frost_silver',
    accentSlot: 'cool',
    menuStyleOffset: 64,
    sideMenuOffset: 70,
    footerStyleOffset: 53,
    buttonStyleOffset: 92,
    pdpStyleOffset: 51,
    h1SizePx: 48,
    h2SizePx: 30,
    bodySizePx: 15,
  },
  {
    variantName: '09 JioMart Express Department Bubbles',
    platformFamily: 'flipkart_jiomart',
    platformLabel: 'JioMart Quick-Commerce',
    architecture: 'flipkart_deals_grid',
    heroLayoutMode: 'minimal_framed',
    cardStyle: 'value_social_card',
    categoryNavMode: 'circular_rail',
    showcaseBandMode: 'deals_carousel_strip',
    cardAspect: '1/1',
    cardRadiusPx: 12,
    gridColumnsDesktop: 5,
    surfaceElevation: 'flat_hairline',
    sectionRhythm: 'dense_grid',
    headerPreset: 'amazon_mega_bar',
    colorFormula: 'jiomart_emerald_clean',
    accentSlot: 'cool',
    menuStyleOffset: 28,
    sideMenuOffset: 37,
    footerStyleOffset: 17,
    buttonStyleOffset: 104,
    pdpStyleOffset: 27,
    h1SizePx: 38,
    h2SizePx: 24,
    bodySizePx: 14,
  },
  {
    variantName: '10 eBay Curated Marketplace Tabs',
    platformFamily: 'ebay_etsy',
    platformLabel: 'eBay Multi-Seller Hub',
    architecture: 'ebay_curated_marketplace',
    heroLayoutMode: 'editorial_asymmetric',
    cardStyle: 'marketplace_dense',
    categoryNavMode: 'collection_tabs',
    showcaseBandMode: 'deals_carousel_strip',
    cardAspect: '4/3',
    cardRadiusPx: 8,
    gridColumnsDesktop: 4,
    surfaceElevation: 'flat_hairline',
    sectionRhythm: 'balanced',
    headerPreset: 'flipkart_utility',
    colorFormula: 'ebay_clean_grid',
    accentSlot: 'cool',
    menuStyleOffset: 41,
    sideMenuOffset: 49,
    footerStyleOffset: 38,
    buttonStyleOffset: 118,
    pdpStyleOffset: 62,
    h1SizePx: 42,
    h2SizePx: 26,
    bodySizePx: 14,
  },
  {
    variantName: '11 WoodMart Tabbed WooCommerce Showroom',
    platformFamily: 'woodmart_flatsome',
    platformLabel: 'WoodMart Multi-Purpose Theme',
    architecture: 'woodmart_tabbed_showroom',
    heroLayoutMode: 'bento_hero_split',
    cardStyle: 'bento_minimal',
    categoryNavMode: 'collection_tabs',
    showcaseBandMode: 'bento_5_tile',
    cardAspect: '4/5',
    cardRadiusPx: 8,
    gridColumnsDesktop: 4,
    surfaceElevation: 'soft_shadow',
    sectionRhythm: 'balanced',
    headerPreset: 'ikea_catalog',
    colorFormula: 'woodmart_warm_linen',
    accentSlot: 'primary',
    menuStyleOffset: 5,
    sideMenuOffset: 19,
    footerStyleOffset: 23,
    buttonStyleOffset: 131,
    pdpStyleOffset: 33,
    h1SizePx: 44,
    h2SizePx: 28,
    bodySizePx: 15,
  },
  {
    variantName: '12 Flatsome UX Studio & Triptych Grid',
    platformFamily: 'woodmart_flatsome',
    platformLabel: 'Flatsome UX WordPress Theme',
    architecture: 'woodmart_tabbed_showroom',
    heroLayoutMode: 'split_showcase',
    cardStyle: 'fashion_lookbook',
    categoryNavMode: 'collection_tabs',
    showcaseBandMode: 'editorial_3_pillar',
    cardAspect: '3/4',
    cardRadiusPx: 6,
    gridColumnsDesktop: 3,
    surfaceElevation: 'soft_shadow',
    sectionRhythm: 'balanced',
    headerPreset: 'shopify_luxury',
    colorFormula: 'flatsome_studio_slate',
    accentSlot: 'secondary',
    menuStyleOffset: 72,
    sideMenuOffset: 62,
    footerStyleOffset: 47,
    buttonStyleOffset: 145,
    pdpStyleOffset: 56,
    h1SizePx: 44,
    h2SizePx: 27,
    bodySizePx: 15,
  },
  {
    variantName: '13 Porto Mega Marketplace Sidebar',
    platformFamily: 'amazon_electro',
    platformLabel: 'Porto WooCommerce Framework',
    architecture: 'amazon_marketplace_hub',
    heroLayoutMode: 'marketplace_sidebar_hero',
    cardStyle: 'marketplace_dense',
    categoryNavMode: 'department_sidebar',
    showcaseBandMode: 'editorial_3_pillar',
    cardAspect: '1/1',
    cardRadiusPx: 4,
    gridColumnsDesktop: 4,
    surfaceElevation: 'flat_hairline',
    sectionRhythm: 'dense_grid',
    headerPreset: 'amazon_mega_bar',
    colorFormula: 'porto_dark_header_light_grid',
    accentSlot: 'primary',
    menuStyleOffset: 19,
    sideMenuOffset: 27,
    footerStyleOffset: 68,
    buttonStyleOffset: 158,
    pdpStyleOffset: 71,
    h1SizePx: 40,
    h2SizePx: 25,
    bodySizePx: 14,
  },
  {
    variantName: '14 Etsy Artisan Crafts & Makers',
    platformFamily: 'ebay_etsy',
    platformLabel: 'Etsy Handcrafted Boutique',
    architecture: 'etsy_artisan_masonry',
    heroLayoutMode: 'editorial_asymmetric',
    cardStyle: 'artisan_editorial',
    categoryNavMode: 'circular_rail',
    showcaseBandMode: 'editorial_3_pillar',
    cardAspect: '4/3',
    cardRadiusPx: 14,
    gridColumnsDesktop: 3,
    surfaceElevation: 'soft_shadow',
    sectionRhythm: 'airy_lookbook',
    headerPreset: 'etsy_artisan',
    colorFormula: 'etsy_artisan_cream',
    accentSlot: 'warm',
    menuStyleOffset: 9,
    sideMenuOffset: 15,
    footerStyleOffset: 12,
    buttonStyleOffset: 164,
    pdpStyleOffset: 19,
    h1SizePx: 44,
    h2SizePx: 28,
    bodySizePx: 15,
  },
  {
    variantName: '15 Tanishq Heritage Vault Triptych',
    platformFamily: 'luxury_tanishq',
    platformLabel: 'Tanishq / Boutique Maison',
    architecture: 'tanishq_atelier_vault',
    heroLayoutMode: 'split_showcase',
    cardStyle: 'artisan_editorial',
    categoryNavMode: 'none',
    showcaseBandMode: 'editorial_3_pillar',
    cardAspect: '4/3',
    cardRadiusPx: 12,
    gridColumnsDesktop: 3,
    surfaceElevation: 'flat_hairline',
    sectionRhythm: 'balanced',
    headerPreset: 'sanctum_classic',
    colorFormula: 'tanishq_sandstone_gold',
    accentSlot: 'primary',
    menuStyleOffset: 1,
    sideMenuOffset: 1,
    footerStyleOffset: 1,
    buttonStyleOffset: 1,
    pdpStyleOffset: 1,
    h1SizePx: 46,
    h2SizePx: 30,
    bodySizePx: 15,
  },
  {
    variantName: '16 IKEA Nordic Modular Catalog',
    platformFamily: 'apple_bento',
    platformLabel: 'IKEA Clean Architectural Grid',
    architecture: 'apple_bento_flagship',
    heroLayoutMode: 'bento_hero_split',
    cardStyle: 'bento_minimal',
    categoryNavMode: 'collection_tabs',
    showcaseBandMode: 'bento_5_tile',
    cardAspect: '1/1',
    cardRadiusPx: 2,
    gridColumnsDesktop: 4,
    surfaceElevation: 'flat_hairline',
    sectionRhythm: 'dense_grid',
    headerPreset: 'ikea_catalog',
    colorFormula: 'ikea_scandi_clean',
    accentSlot: 'cool',
    menuStyleOffset: 44,
    sideMenuOffset: 52,
    footerStyleOffset: 35,
    buttonStyleOffset: 173,
    pdpStyleOffset: 66,
    h1SizePx: 42,
    h2SizePx: 26,
    bodySizePx: 15,
  },
  {
    variantName: '17 Nykaa & Sephora Swatch Lookbook',
    platformFamily: 'myntra_famita_zara',
    platformLabel: 'Nykaa / Sephora Storefront',
    architecture: 'myntra_fashion_studio',
    heroLayoutMode: 'bento_hero_split',
    cardStyle: 'fashion_lookbook',
    categoryNavMode: 'circular_rail',
    showcaseBandMode: 'shop_the_look_pair',
    cardAspect: '4/5',
    cardRadiusPx: 10,
    gridColumnsDesktop: 4,
    surfaceElevation: 'soft_shadow',
    sectionRhythm: 'balanced',
    headerPreset: 'nykaa_beauty',
    colorFormula: 'nykaa_ivory_berry',
    accentSlot: 'primary',
    menuStyleOffset: 61,
    sideMenuOffset: 74,
    footerStyleOffset: 59,
    buttonStyleOffset: 181,
    pdpStyleOffset: 82,
    h1SizePx: 44,
    h2SizePx: 28,
    bodySizePx: 15,
  },
  {
    variantName: '18 Decathlon Performance Value Tiers',
    platformFamily: 'jordan_nike',
    platformLabel: 'Decathlon Sporting Goods',
    architecture: 'meesho_value_bazaar',
    heroLayoutMode: 'split_showcase',
    cardStyle: 'value_social_card',
    categoryNavMode: 'price_tiers',
    showcaseBandMode: 'editorial_3_pillar',
    cardAspect: '4/3',
    cardRadiusPx: 6,
    gridColumnsDesktop: 4,
    surfaceElevation: 'flat_hairline',
    sectionRhythm: 'dense_grid',
    headerPreset: 'decathlon_sport',
    colorFormula: 'decathlon_cool_slate',
    accentSlot: 'cool',
    menuStyleOffset: 79,
    sideMenuOffset: 84,
    footerStyleOffset: 72,
    buttonStyleOffset: 188,
    pdpStyleOffset: 76,
    h1SizePx: 42,
    h2SizePx: 26,
    bodySizePx: 14,
  },
  {
    variantName: '19 Savoy Gallery Monochrome',
    platformFamily: 'luxury_tanishq',
    platformLabel: 'Savoy Minimalist AJAX Theme',
    architecture: 'famita_editorial_lookbook',
    heroLayoutMode: 'minimal_framed',
    cardStyle: 'bento_minimal',
    categoryNavMode: 'collection_tabs',
    showcaseBandMode: 'none',
    cardAspect: '3/4',
    cardRadiusPx: 0,
    gridColumnsDesktop: 4,
    surfaceElevation: 'flat_hairline',
    sectionRhythm: 'airy_lookbook',
    headerPreset: 'minimal_single_row',
    colorFormula: 'savoy_minimal_stone',
    accentSlot: 'secondary',
    menuStyleOffset: 86,
    sideMenuOffset: 91,
    footerStyleOffset: 81,
    buttonStyleOffset: 194,
    pdpStyleOffset: 89,
    h1SizePx: 46,
    h2SizePx: 28,
    bodySizePx: 14,
  },
  {
    variantName: '20 XStore Midnight Bento Flagship',
    platformFamily: 'jordan_nike',
    platformLabel: 'XStore Dark Flagship Suite',
    isDark: true,
    architecture: 'apple_bento_flagship',
    heroLayoutMode: 'full_cinematic',
    cardStyle: 'streetwear_drop',
    categoryNavMode: 'none',
    showcaseBandMode: 'bento_5_tile',
    cardAspect: '4/5',
    cardRadiusPx: 12,
    gridColumnsDesktop: 3,
    surfaceElevation: 'bold_border',
    sectionRhythm: 'bold_editorial',
    headerPreset: 'sticky_split_cta',
    colorFormula: 'xstore_midnight_pro',
    accentSlot: 'warm',
    menuStyleOffset: 93,
    sideMenuOffset: 96,
    footerStyleOffset: 88,
    buttonStyleOffset: 197,
    pdpStyleOffset: 95,
    h1SizePx: 50,
    h2SizePx: 32,
    bodySizePx: 15,
  },
];

function pickIndustryTint(
  bp: Industry25Blueprint,
  slot: PlatformLayoutTemplate20['accentSlot'],
): string {
  if (slot === 'secondary') return bp.secondaryTint;
  if (slot === 'warm') return bp.warmTint;
  if (slot === 'cool') return bp.coolTint;
  return bp.primaryTint;
}

function buildFormulaPalette(
  bp: Industry25Blueprint,
  tpl: PlatformLayoutTemplate20,
  accent: string,
): Pick<
  ThemeTypographyAndColorConfig,
  | 'pageBgColor'
  | 'surfaceBgColor'
  | 'headerBgColor'
  | 'headerTextColor'
  | 'headerBorderColor'
  | 'announcementBgColor'
  | 'announcementTextColor'
  | 'footerBgColor'
  | 'footerTextColor'
  | 'footerLinkColor'
  | 'h1Color'
  | 'h2Color'
  | 'bodyColor'
> {
  switch (tpl.colorFormula) {
    case 'marketplace_white_navy':
      return {
        pageBgColor: '#F3F4F6',
        surfaceBgColor: '#FFFFFF',
        headerBgColor: '#131921',
        headerTextColor: '#FFFFFF',
        headerBorderColor: '#232F3E',
        announcementBgColor: '#232F3E',
        announcementTextColor: '#FDE68A',
        footerBgColor: '#131921',
        footerTextColor: '#F9FAFB',
        footerLinkColor: '#D1D5DB',
        h1Color: '#0F172A',
        h2Color: '#1E293B',
        bodyColor: '#334155',
      };
    case 'flipkart_crisp_blue_amber':
      return {
        pageBgColor: '#F1F3F6',
        surfaceBgColor: '#FFFFFF',
        headerBgColor: accent,
        headerTextColor: '#FFFFFF',
        headerBorderColor: '#E2E8F0',
        announcementBgColor: '#0F172A',
        announcementTextColor: '#F8FAFC',
        footerBgColor: '#172337',
        footerTextColor: '#FFFFFF',
        footerLinkColor: '#CBD5E1',
        h1Color: '#111827',
        h2Color: '#1F2937',
        bodyColor: '#374151',
      };
    case 'myntra_clean_rose':
      return {
        pageBgColor: '#FFFFFF',
        surfaceBgColor: bp.lightSurface,
        headerBgColor: '#FFFFFF',
        headerTextColor: '#282C3F',
        headerBorderColor: '#EAEAEA',
        announcementBgColor: '#282C3F',
        announcementTextColor: '#FFFFFF',
        footerBgColor: '#FAFBFC',
        footerTextColor: '#282C3F',
        footerLinkColor: '#535766',
        h1Color: '#282C3F',
        h2Color: '#3E4152',
        bodyColor: '#535766',
      };
    case 'famita_pure_gallery':
      return {
        pageBgColor: '#FFFFFF',
        surfaceBgColor: '#FAF9F8',
        headerBgColor: '#FFFFFF',
        headerTextColor: '#141414',
        headerBorderColor: '#E7E5E4',
        announcementBgColor: '#18181B',
        announcementTextColor: '#FFFFFF',
        footerBgColor: '#F4F4F5',
        footerTextColor: '#18181B',
        footerLinkColor: '#3F3F46',
        h1Color: '#111111',
        h2Color: '#1C1917',
        bodyColor: '#3F3F46',
      };
    case 'jordan_obsidian_red':
      return {
        pageBgColor: bp.darkCanvas,
        surfaceBgColor: bp.darkSurface,
        headerBgColor: '#08090C',
        headerTextColor: '#F8FAFC',
        headerBorderColor: '#272B35',
        announcementBgColor: accent,
        announcementTextColor: '#FFFFFF',
        footerBgColor: '#060709',
        footerTextColor: '#F1F5F9',
        footerLinkColor: '#CBD5E1',
        h1Color: '#FFFFFF',
        h2Color: '#F8FAFC',
        bodyColor: '#CBD5E1',
      };
    case 'meesho_plum_clean':
      return {
        pageBgColor: '#FBF9FC',
        surfaceBgColor: '#FFFFFF',
        headerBgColor: '#FFFFFF',
        headerTextColor: '#1E1B24',
        headerBorderColor: '#E9E2EE',
        announcementBgColor: accent,
        announcementTextColor: '#FFFFFF',
        footerBgColor: '#261D2E',
        footerTextColor: '#FAF7FC',
        footerLinkColor: '#DDD6FE',
        h1Color: '#1E1B24',
        h2Color: '#312A3C',
        bodyColor: '#4B4458',
      };
    case 'zara_editorial_monochrome':
      return {
        pageBgColor: '#FFFFFF',
        surfaceBgColor: '#FFFFFF',
        headerBgColor: '#FFFFFF',
        headerTextColor: '#000000',
        headerBorderColor: '#E5E5E5',
        announcementBgColor: '#000000',
        announcementTextColor: '#FFFFFF',
        footerBgColor: '#FFFFFF',
        footerTextColor: '#000000',
        footerLinkColor: '#525252',
        h1Color: '#000000',
        h2Color: '#171717',
        bodyColor: '#404040',
      };
    case 'apple_frost_silver':
      return {
        pageBgColor: '#F5F5F7',
        surfaceBgColor: '#FFFFFF',
        headerBgColor: '#FBFBFD',
        headerTextColor: '#1D1D1F',
        headerBorderColor: '#D2D2D7',
        announcementBgColor: '#1D1D1F',
        announcementTextColor: '#F5F5F7',
        footerBgColor: '#F5F5F7',
        footerTextColor: '#1D1D1F',
        footerLinkColor: '#424245',
        h1Color: '#1D1D1F',
        h2Color: '#2D2D30',
        bodyColor: '#424245',
      };
    case 'jiomart_emerald_clean':
      return {
        pageBgColor: bp.lightCanvas,
        surfaceBgColor: '#FFFFFF',
        headerBgColor: accent,
        headerTextColor: '#FFFFFF',
        headerBorderColor: '#DCE4EC',
        announcementBgColor: '#063B2B',
        announcementTextColor: '#F8FAFC',
        footerBgColor: '#0B2E26',
        footerTextColor: '#ECFDF5',
        footerLinkColor: '#A7F3D0',
        h1Color: '#0F172A',
        h2Color: '#1E293B',
        bodyColor: '#334155',
      };
    case 'ebay_clean_grid':
      return {
        pageBgColor: '#F7F7F7',
        surfaceBgColor: '#FFFFFF',
        headerBgColor: '#FFFFFF',
        headerTextColor: '#191919',
        headerBorderColor: '#E5E5E5',
        announcementBgColor: '#191919',
        announcementTextColor: '#FFFFFF',
        footerBgColor: '#F0F0F0',
        footerTextColor: '#191919',
        footerLinkColor: '#4B5563',
        h1Color: '#111827',
        h2Color: '#1F2937',
        bodyColor: '#374151',
      };
    case 'woodmart_warm_linen':
      return {
        pageBgColor: '#FBF9F5',
        surfaceBgColor: '#FFFFFF',
        headerBgColor: '#FFFFFF',
        headerTextColor: '#242424',
        headerBorderColor: '#E6E1D8',
        announcementBgColor: accent,
        announcementTextColor: '#FFFFFF',
        footerBgColor: '#1F1F1F',
        footerTextColor: '#F5F5F5',
        footerLinkColor: '#D4D4D4',
        h1Color: '#242424',
        h2Color: '#333333',
        bodyColor: '#525252',
      };
    case 'flatsome_studio_slate':
      return {
        pageBgColor: '#F8FAFC',
        surfaceBgColor: '#FFFFFF',
        headerBgColor: '#1E293B',
        headerTextColor: '#FFFFFF',
        headerBorderColor: '#CBD5E1',
        announcementBgColor: '#0F172A',
        announcementTextColor: '#E2E8F0',
        footerBgColor: '#0F172A',
        footerTextColor: '#F8FAFC',
        footerLinkColor: '#94A3B8',
        h1Color: '#0F172A',
        h2Color: '#1E293B',
        bodyColor: '#334155',
      };
    case 'porto_dark_header_light_grid':
      return {
        pageBgColor: '#F4F4F4',
        surfaceBgColor: '#FFFFFF',
        headerBgColor: '#222529',
        headerTextColor: '#FFFFFF',
        headerBorderColor: '#33373D',
        announcementBgColor: accent,
        announcementTextColor: '#FFFFFF',
        footerBgColor: '#222529',
        footerTextColor: '#F4F4F4',
        footerLinkColor: '#A8AEB5',
        h1Color: '#222529',
        h2Color: '#31363B',
        bodyColor: '#4A5056',
      };
    case 'etsy_artisan_cream':
      return {
        pageBgColor: '#FBF8F3',
        surfaceBgColor: '#FFFFFF',
        headerBgColor: '#FFFFFF',
        headerTextColor: '#222222',
        headerBorderColor: '#E5DDD0',
        announcementBgColor: '#2F4858',
        announcementTextColor: '#FFFFFF',
        footerBgColor: '#2F4858',
        footerTextColor: '#FAF7F2',
        footerLinkColor: '#CBD5E1',
        h1Color: '#222222',
        h2Color: '#333333',
        bodyColor: '#595959',
      };
    case 'tanishq_sandstone_gold':
      return {
        pageBgColor: bp.lightCanvas,
        surfaceBgColor: bp.lightSurface,
        headerBgColor: bp.lightCanvas,
        headerTextColor: '#1F1A16',
        headerBorderColor: '#E4D9C8',
        announcementBgColor: '#2B1D16',
        announcementTextColor: '#F2D89B',
        footerBgColor: '#1F1A16',
        footerTextColor: '#FAF7F2',
        footerLinkColor: '#DFC99B',
        h1Color: '#1F1A16',
        h2Color: '#2B1D16',
        bodyColor: '#4A3F35',
      };
    case 'ikea_scandi_clean':
      return {
        pageBgColor: '#FFFFFF',
        surfaceBgColor: '#F5F5F5',
        headerBgColor: '#FFFFFF',
        headerTextColor: '#111111',
        headerBorderColor: '#DFDFDF',
        announcementBgColor: '#0058A3',
        announcementTextColor: '#FFDB00',
        footerBgColor: '#F5F5F5',
        footerTextColor: '#111111',
        footerLinkColor: '#484848',
        h1Color: '#111111',
        h2Color: '#222222',
        bodyColor: '#484848',
      };
    case 'nykaa_ivory_berry':
      return {
        pageBgColor: '#FDF7F9',
        surfaceBgColor: '#FFFFFF',
        headerBgColor: '#FFFFFF',
        headerTextColor: '#001325',
        headerBorderColor: '#F1DCE4',
        announcementBgColor: accent,
        announcementTextColor: '#FFFFFF',
        footerBgColor: '#3F414D',
        footerTextColor: '#FFFFFF',
        footerLinkColor: '#E2E8F0',
        h1Color: '#001325',
        h2Color: '#1F2937',
        bodyColor: '#3F414D',
      };
    case 'decathlon_cool_slate':
      return {
        pageBgColor: '#F2F5F8',
        surfaceBgColor: '#FFFFFF',
        headerBgColor: '#0082C3',
        headerTextColor: '#FFFFFF',
        headerBorderColor: '#006EA6',
        announcementBgColor: '#0F172A',
        announcementTextColor: '#FFEA00',
        footerBgColor: '#1B252E',
        footerTextColor: '#F8FAFC',
        footerLinkColor: '#94A3B8',
        h1Color: '#101820',
        h2Color: '#1E293B',
        bodyColor: '#334155',
      };
    case 'savoy_minimal_stone':
      return {
        pageBgColor: '#F9F8F6',
        surfaceBgColor: '#FFFFFF',
        headerBgColor: '#F9F8F6',
        headerTextColor: '#282828',
        headerBorderColor: '#E6E4E0',
        announcementBgColor: '#282828',
        announcementTextColor: '#FFFFFF',
        footerBgColor: '#282828',
        footerTextColor: '#EEEEEE',
        footerLinkColor: '#B8B8B8',
        h1Color: '#282828',
        h2Color: '#3A3A3A',
        bodyColor: '#555555',
      };
    case 'xstore_midnight_pro':
    default:
      return {
        pageBgColor: '#09090B',
        surfaceBgColor: '#141418',
        headerBgColor: '#09090B',
        headerTextColor: '#FAFAFA',
        headerBorderColor: '#27272A',
        announcementBgColor: accent,
        announcementTextColor: '#FFFFFF',
        footerBgColor: '#050507',
        footerTextColor: '#FAFAFA',
        footerLinkColor: '#A1A1AA',
        h1Color: '#FFFFFF',
        h2Color: '#F4F4F5',
        bodyColor: '#D4D4D8',
      };
  }
}

export const FRONT_PAGE_THEMES_500: FrontPageTheme500Preset[] =
  INDUSTRY_BLUEPRINTS_25.flatMap((bp, bIdx) =>
    PLATFORM_LAYOUT_TEMPLATES_20.map((_, vIdx) => {
      const id = bIdx * 20 + vIdx + 1;
      const isHeritageDefault = id === 191;
      // Permute platform ordering uniquely per industry while preserving #191 as Tanishq Heritage Vault
      const templateIdx = isHeritageDefault
        ? 14
        : (vIdx + bp.preferredArchRotationOffset + bIdx) % PLATFORM_LAYOUT_TEMPLATES_20.length;
      const tpl = PLATFORM_LAYOUT_TEMPLATES_20[templateIdx];
      const accent = pickIndustryTint(bp, tpl.accentSlot);
      const rawPal = buildFormulaPalette(bp, tpl, accent);
      const pal = {
        ...rawPal,
        announcementTextColor: ensureContrastText(
          rawPal.announcementBgColor,
          rawPal.announcementTextColor,
        ),
        headerTextColor: ensureContrastText(rawPal.headerBgColor, rawPal.headerTextColor),
        footerTextColor: ensureContrastText(rawPal.footerBgColor, rawPal.footerTextColor),
        footerLinkColor: ensureContrastText(rawPal.footerBgColor, rawPal.footerLinkColor, 4.0),
        h1Color: ensureContrastText(rawPal.pageBgColor, rawPal.h1Color),
        h2Color: ensureContrastText(rawPal.pageBgColor, rawPal.h2Color),
        bodyColor: ensureContrastText(rawPal.pageBgColor, rawPal.bodyColor),
      };
      const displayVariantNum = String(vIdx + 1).padStart(2, '0');
      const cleanVariantTitle = tpl.variantName.replace(/^\d+\s+/, '');
      const darkCatPaletteIndices = [3, 6, 8];
      const lightCatPaletteIndices = [0, 1, 2, 4, 5, 7, 9];
      const catPaletteIdx = tpl.isDark
        ? darkCatPaletteIndices[(bIdx + vIdx) % darkCatPaletteIndices.length]
        : lightCatPaletteIndices[(bIdx + vIdx) % lightCatPaletteIndices.length];
      const categoryPageStyleId = isHeritageDefault
        ? 71
        : (templateIdx % 20) * 10 + catPaletteIdx + 1;

      return {
        id,
        code: `FP-${String(id).padStart(3, '0')}`,
        industry: bp.key,
        industryLabel: bp.label,
        platformFamily: tpl.platformFamily,
        platformLabel: tpl.platformLabel,
        inspirationNote: `${tpl.platformLabel} Architecture · ${bp.inspirationNote}`,
        variantName: `${displayVariantNum} ${cleanVariantTitle}`,
        name: `${String(id).padStart(3, '0')} · ${bp.label} — ${cleanVariantTitle}`,
        isDark: Boolean(tpl.isDark),
        sampleStoreName: bp.sampleStoreName,
        sampleTagline: bp.sampleTagline,
        sampleAnnouncement: bp.sampleAnnouncement,
        headerPreset: isHeritageDefault ? 'sanctum_classic' : tpl.headerPreset,
        menuStyleId: ((tpl.menuStyleOffset + bIdx - 1) % 100) + 1,
        sideMenuStyleId: ((tpl.sideMenuOffset + bIdx - 1) % 100) + 1,
        footerStyleId: ((tpl.footerStyleOffset + bIdx - 1) % 100) + 1,
        buttonStyleId: isHeritageDefault ? 1 : ((tpl.buttonStyleOffset + bIdx * 3) % 200) + 1,
        productPageStyleId: isHeritageDefault ? 1 : ((tpl.pdpStyleOffset + bIdx * 2) % 100) + 1,
        categoryPageStyleId,
        productReviewStyleId: ((id + 6) % 100) + 1,
        productDescriptionStyleId: ((id + 12) % 100) + 1,
        googleReviewStyleId: ((id - 1) % 100) + 1,
        testimonialStyleId: ((id + 14) % 100) + 1,
        brandLogoPreset: bp.brandLogoPreset,
        heroImageUrl: bp.heroImageUrl,
        imagePool: bp.imagePool,
        frontPageDesign: {
          presetId: id,
          architecture: tpl.architecture,
          heroLayoutMode: tpl.heroLayoutMode,
          cardStyle: tpl.cardStyle,
          categoryNavMode: tpl.categoryNavMode,
          showcaseBandMode: tpl.showcaseBandMode,
          cardAspect: tpl.cardAspect,
          cardRadiusPx: tpl.cardRadiusPx,
          gridColumnsDesktop: tpl.gridColumnsDesktop,
          mobileGridColumns:
            tpl.gridColumnsDesktop === 2 && tpl.cardStyle === 'fashion_lookbook' ? 1 : 2,
          surfaceElevation: tpl.surfaceElevation,
          sectionRhythm: tpl.sectionRhythm,
        },
        theme: {
          ...pal,
          headerAccentColor: accent,
          primaryAccentColor: accent,
          h1Font: bp.h1Font,
          h1SizePx: tpl.h1SizePx,
          h2Font: bp.h2Font,
          h2SizePx: tpl.h2SizePx,
          bodyFont: bp.bodyFont,
          bodySizePx: tpl.bodySizePx,
        },
      };
    }),
  );

export const FRONT_PAGE_INDUSTRY_FILTERS_25: Array<{
  key: FrontPageIndustry25Key;
  label: string;
  inspirationNote: string;
}> = INDUSTRY_BLUEPRINTS_25.map((b) => ({
  key: b.key,
  label: b.label,
  inspirationNote: b.inspirationNote,
}));

export const PLATFORM_INSPIRATION_FILTERS: Array<{
  key: PlatformInspirationFamilyKey;
  label: string;
}> = [
  {key: 'all', label: 'All 500 Themes'},
  {key: 'amazon_electro', label: 'Amazon & Electro'},
  {key: 'flipkart_jiomart', label: 'Flipkart & JioMart'},
  {key: 'myntra_famita_zara', label: 'Myntra, Famita & Zara'},
  {key: 'jordan_nike', label: 'Jordan & Nike Drops'},
  {key: 'meesho_value', label: 'Meesho Value Bazaar'},
  {key: 'apple_bento', label: 'Apple & IKEA Bento'},
  {key: 'woodmart_flatsome', label: 'WoodMart & Flatsome'},
  {key: 'ebay_etsy', label: 'eBay & Etsy Marketplace'},
  {key: 'luxury_tanishq', label: 'Tanishq & Savoy Luxury'},
];

export const FRONT_PAGE_ARCHITECTURE_FILTERS: Array<{
  key: FrontPageHeroLayoutMode;
  label: string;
}> = [
  {key: 'marketplace_sidebar_hero', label: 'Amazon / Porto Dept Sidebar Hero'},
  {key: 'bento_hero_split', label: 'Apple / WoodMart 5-Tile Bento'},
  {key: 'lookbook_mosaic', label: 'Famita / Myntra Lookbook Mosaic'},
  {key: 'split_showcase', label: 'Jordan / Studio Split Flagship'},
  {key: 'full_cinematic', label: 'Zara / XStore Full-Bleed Campaign'},
  {key: 'editorial_asymmetric', label: 'eBay / Etsy Editorial Asymmetric'},
  {key: 'minimal_framed', label: 'Meesho / Savoy Minimal Framed'},
];

export function getFrontPageTheme500(presetId?: number): FrontPageTheme500Preset {
  const num = Number(presetId || 191);
  return (
    FRONT_PAGE_THEMES_500.find((t) => t.id === num) ||
    FRONT_PAGE_THEMES_500[190] ||
    FRONT_PAGE_THEMES_500[0]
  );
}

/** Returns 9 distinct visual demo screens showing the actual platform architecture before applying. */
export function getThemeDemoGallery9(preset: FrontPageTheme500Preset): FrontPageDemoSlide[] {
  const pool = preset.imagePool.length > 0 ? preset.imagePool : [preset.heroImageUrl];
  const img = (idx: number) => pool[idx % pool.length] || preset.heroImageUrl;
  const d = preset.frontPageDesign;
  const navLabel =
    d.categoryNavMode === 'department_sidebar'
      ? 'Sticky Left Department Tree'
      : d.categoryNavMode === 'circular_rail'
        ? 'Circular Category Story Rail'
        : d.categoryNavMode === 'collection_tabs'
          ? 'Live Collection & Category Tabs'
          : d.categoryNavMode === 'price_tiers'
            ? 'Value Price-Tier Filter Bar'
            : 'Editorial Header Flow';

  return [
    {
      id: `${preset.code}-demo-1`,
      screenNumber: 1,
      screenType: 'hero',
      title: `1. ${preset.platformLabel} Hero & ${navLabel}`,
      subtitle: `${d.heroLayoutMode.replace(/_/g, ' ')} geometry · ${preset.headerPreset.replace(/_/g, ' ')} navigation · ${preset.theme.h1Font}`,
      imageUrl: img(0),
    },
    {
      id: `${preset.code}-demo-2`,
      screenNumber: 2,
      screenType: 'catalog',
      title: `2. ${d.gridColumnsDesktop}-Column ${preset.platformLabel} Catalog`,
      subtitle: `${(d.cardStyle || 'artisan_editorial').replace(/_/g, ' ')} card anatomy · ${d.cardAspect} ratio · ${d.cardRadiusPx}px corners`,
      imageUrl: img(1),
    },
    {
      id: `${preset.code}-demo-3`,
      screenNumber: 3,
      screenType: 'lookbook',
      title: `3. ${(d.showcaseBandMode || 'editorial_3_pillar').replace(/_/g, ' ')} Showcase Band`,
      subtitle: 'Multi-tile Bento mosaic, Shop-the-Look split, or horizontal Deals of the Day strip',
      imageUrl: img(2),
    },
    {
      id: `${preset.code}-demo-4`,
      screenNumber: 4,
      screenType: 'cards',
      title: '4. Product Card Micro-Structure & Variant Swatches',
      subtitle: `Button Studio #${preset.buttonStyleId} · Instant Add/Buy & multi-currency prices`,
      imageUrl: img(3),
    },
    {
      id: `${preset.code}-demo-5`,
      screenNumber: 5,
      screenType: 'pdp',
      title: `5. Product Single Page (#${preset.productPageStyleId}) & Rate Checker`,
      subtitle: 'Auto-sorted lowest courier fee · Fast & Secure National & International Shipping',
      imageUrl: img(4),
    },
    {
      id: `${preset.code}-demo-6`,
      screenNumber: 6,
      screenType: 'cart',
      title: '6. Slide-Out Cart Drawer & Upsell Rail',
      subtitle: 'Instant subtotal, cross-sell suggestions & shipping progress',
      imageUrl: img(0),
    },
    {
      id: `${preset.code}-demo-7`,
      screenNumber: 7,
      screenType: 'checkout',
      title: '7. Multi-Currency & Courier Zone Checkout',
      subtitle: 'INR/USD/EUR/GBP gateways, coupons & 6-mode GST tax automation',
      imageUrl: img(1),
    },
    {
      id: `${preset.code}-demo-8`,
      screenNumber: 8,
      screenType: 'mobile',
      title: '8. Mobile Storefront & Side Drawer Menu',
      subtitle: `Side Menu #${preset.sideMenuStyleId} & responsive touch product grid`,
      imageUrl: img(2),
    },
    {
      id: `${preset.code}-demo-9`,
      screenNumber: 9,
      screenType: 'footer',
      title: `9. Architectural Storefront Footer (#${preset.footerStyleId})`,
      subtitle: `${preset.theme.footerBgColor} footer palette with trust & payment badges`,
      imageUrl: img(3),
    },
  ];
}
