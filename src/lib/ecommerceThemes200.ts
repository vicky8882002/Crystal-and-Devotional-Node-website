import type {
  BrandLogoPreset,
  EcommerceMenuPresetId,
  ThemeTypographyAndColorConfig,
} from './storeTypes.ts';

export type StoreIndustryKey =
  | 'tshirt'
  | 'mechanical'
  | 'doctor'
  | 'dental'
  | 'pharmacy'
  | 'hardware'
  | 'streetwear'
  | 'fitness'
  | 'electronics'
  | 'gaming'
  | 'jewelry'
  | 'furniture'
  | 'coffee'
  | 'bakery'
  | 'grocery'
  | 'petcare'
  | 'beauty'
  | 'books'
  | 'ayurveda'
  | 'heritage';

export interface EcommerceThemeShiftPreset {
  id: number; // 1..200
  code: string;
  industry: StoreIndustryKey;
  industryLabel: string;
  variantName: string;
  name: string;
  sampleStoreName: string;
  sampleTagline: string;
  sampleAnnouncement: string;
  headerPreset: EcommerceMenuPresetId;
  menuStyleId: number;
  sideMenuStyleId: number;
  footerStyleId: number;
  googleReviewStyleId: number;
  testimonialStyleId: number;
  brandLogoPreset: BrandLogoPreset;
  theme: ThemeTypographyAndColorConfig;
}

interface IndustryBlueprint {
  key: StoreIndustryKey;
  label: string;
  sampleStoreName: string;
  sampleTagline: string;
  sampleAnnouncement: string;
  h1Font: string;
  h2Font: string;
  bodyFont: string;
  brandLogoPreset: BrandLogoPreset;
  headerPreset: EcommerceMenuPresetId;
  baseAccent: string;
  altAccent: string;
  warmAccent: string;
  coolAccent: string;
}

const INDUSTRY_BLUEPRINTS_20: IndustryBlueprint[] = [
  {
    key: 'tshirt',
    label: 'T-Shirt & Graphic Apparel',
    sampleStoreName: 'ThreadCraft Tee Studio',
    sampleTagline: '240 GSM Combed Cotton & Drops',
    sampleAnnouncement: 'Free Express Shipping on 2+ Graphic Tees',
    h1Font: 'Oswald',
    h2Font: 'Outfit',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'lotus',
    headerPreset: 'myntra_fashion',
    baseAccent: '#E11D48',
    altAccent: '#18181B',
    warmAccent: '#EA580C',
    coolAccent: '#2563EB',
  },
  {
    key: 'mechanical',
    label: 'Mechanical & Auto Parts',
    sampleStoreName: 'Apex Torque & Spares',
    sampleTagline: 'OEM Precision Auto & Engine Parts',
    sampleAnnouncement: 'Same-Day Dispatch on Brake Kits & Bearings',
    h1Font: 'Barlow Condensed',
    h2Font: 'Archivo',
    bodyFont: 'IBM Plex Sans',
    brandLogoPreset: 'tarot',
    headerPreset: 'amazon_mega_bar',
    baseAccent: '#D97706',
    altAccent: '#B91C1C',
    warmAccent: '#EA580C',
    coolAccent: '#0284C7',
  },
  {
    key: 'doctor',
    label: 'Doctor & Medical Clinic',
    sampleStoreName: 'MedCore Care & Pharmacy',
    sampleTagline: 'Physician-Approved Care & Devices',
    sampleAnnouncement: 'Certified BP Monitors, Nebulizers & Home Care',
    h1Font: 'Plus Jakarta Sans',
    h2Font: 'Outfit',
    bodyFont: 'Inter',
    brandLogoPreset: 'cross',
    headerPreset: 'sticky_split_cta',
    baseAccent: '#0369A1',
    altAccent: '#0D9488',
    warmAccent: '#1D4ED8',
    coolAccent: '#0F766E',
  },
  {
    key: 'dental',
    label: 'Dental & Oral Care',
    sampleStoreName: 'AuraDent Studio',
    sampleTagline: 'Sonic Brushes & Clinical Whitening',
    sampleAnnouncement: 'Dentist-Recommended Oral Hygiene Kits',
    h1Font: 'Manrope',
    h2Font: 'DM Sans',
    bodyFont: 'Inter',
    brandLogoPreset: 'cross',
    headerPreset: 'minimal_single_row',
    baseAccent: '#0284C7',
    altAccent: '#0891B2',
    warmAccent: '#0F766E',
    coolAccent: '#2563EB',
  },
  {
    key: 'pharmacy',
    label: 'Pharmacy & Diagnostics',
    sampleStoreName: 'VitalRX Health Mart',
    sampleTagline: 'Wellness Kits, Vitamins & Lab Care',
    sampleAnnouncement: 'Cold-Chain Verified Supplements Nationwide',
    h1Font: 'Outfit',
    h2Font: 'IBM Plex Sans',
    bodyFont: 'Inter',
    brandLogoPreset: 'cross',
    headerPreset: 'flipkart_utility',
    baseAccent: '#059669',
    altAccent: '#0369A1',
    warmAccent: '#10B981',
    coolAccent: '#0284C7',
  },
  {
    key: 'hardware',
    label: 'CNC & Industrial Hardware',
    sampleStoreName: 'ForgeLine Toolworks',
    sampleTagline: 'Power Tools, Fasteners & Workshop',
    sampleAnnouncement: 'Heavy-Duty Cordless & Bench Equipment',
    h1Font: 'Archivo',
    h2Font: 'Barlow Condensed',
    bodyFont: 'IBM Plex Sans',
    brandLogoPreset: 'tarot',
    headerPreset: 'ikea_catalog',
    baseAccent: '#B45309',
    altAccent: '#DC2626',
    warmAccent: '#CA8A04',
    coolAccent: '#0369A1',
  },
  {
    key: 'streetwear',
    label: 'Streetwear & Sneakers',
    sampleStoreName: 'KINETIX URBAN',
    sampleTagline: 'Limited Hoodies, Cargos & Footwear',
    sampleAnnouncement: 'Season 04 Capsule Drop Now Live',
    h1Font: 'Oswald',
    h2Font: 'Space Grotesk',
    bodyFont: 'DM Sans',
    brandLogoPreset: 'angel',
    headerPreset: 'zara_editorial',
    baseAccent: '#18181B',
    altAccent: '#E11D48',
    warmAccent: '#D97706',
    coolAccent: '#4F46E5',
  },
  {
    key: 'fitness',
    label: 'Gym, Sports & Nutrition',
    sampleStoreName: 'IronPulse Athletics',
    sampleTagline: 'Strength Gear, Apparel & Whey',
    sampleAnnouncement: 'Lab-Tested Protein & Training Gear',
    h1Font: 'Barlow Condensed',
    h2Font: 'Oswald',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'angel',
    headerPreset: 'nike_athletic',
    baseAccent: '#DC2626',
    altAccent: '#16A34A',
    warmAccent: '#EA580C',
    coolAccent: '#2563EB',
  },
  {
    key: 'electronics',
    label: 'Electronics & Audio',
    sampleStoreName: 'VoltAcoustic Lab',
    sampleTagline: 'Hi-Fi Audio, Chargers & Smart Tech',
    sampleAnnouncement: '2-Year Replacement Warranty Included',
    h1Font: 'Space Grotesk',
    h2Font: 'Outfit',
    bodyFont: 'Inter',
    brandLogoPreset: 'tarot',
    headerPreset: 'minimal_single_row',
    baseAccent: '#2563EB',
    altAccent: '#4F46E5',
    warmAccent: '#0284C7',
    coolAccent: '#7C3AED',
  },
  {
    key: 'gaming',
    label: 'Gaming & Esports Gear',
    sampleStoreName: 'NEXUS RIGS',
    sampleTagline: 'Mechanical Keyboards, Mice & Monitors',
    sampleAnnouncement: 'Low-Latency Pro Peripherals In Stock',
    h1Font: 'Space Grotesk',
    h2Font: 'Archivo',
    bodyFont: 'DM Sans',
    brandLogoPreset: 'tarot',
    headerPreset: 'sephora_bold',
    baseAccent: '#7C3AED',
    altAccent: '#06B6D4',
    warmAccent: '#EC4899',
    coolAccent: '#22D3EE',
  },
  {
    key: 'jewelry',
    label: 'Fine Jewelry & Watches',
    sampleStoreName: 'Aurelia Chronos & Gems',
    sampleTagline: 'Hallmarked Gold & Swiss Craft',
    sampleAnnouncement: 'Insured Armored Express Delivery',
    h1Font: 'Bodoni Moda',
    h2Font: 'Cormorant Garamond',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'lotus',
    headerPreset: 'tanishq_jewellery',
    baseAccent: '#9A6F26',
    altAccent: '#7A241D',
    warmAccent: '#B58938',
    coolAccent: '#1F2937',
  },
  {
    key: 'furniture',
    label: 'Furniture & Interiors',
    sampleStoreName: 'NordicTeak Atelier',
    sampleTagline: 'Solid Wood Lounge & Lighting',
    sampleAnnouncement: 'White-Glove Home Assembly Available',
    h1Font: 'Fraunces',
    h2Font: 'Outfit',
    bodyFont: 'Manrope',
    brandLogoPreset: 'lotus',
    headerPreset: 'shopify_luxury',
    baseAccent: '#854D0E',
    altAccent: '#166534',
    warmAccent: '#9A3412',
    coolAccent: '#334155',
  },
  {
    key: 'coffee',
    label: 'Coffee Roastery & Kitchen',
    sampleStoreName: 'EmberBean Roasters',
    sampleTagline: 'Single-Origin Espresso & Brewers',
    sampleAnnouncement: 'Roasted Fresh Every Tuesday Morning',
    h1Font: 'Playfair Display',
    h2Font: 'Lora',
    bodyFont: 'DM Sans',
    brandLogoPreset: 'lotus',
    headerPreset: 'etsy_artisan',
    baseAccent: '#78350F',
    altAccent: '#B45309',
    warmAccent: '#9A3412',
    coolAccent: '#3F2E21',
  },
  {
    key: 'bakery',
    label: 'Artisan Bakery & Gourmet',
    sampleStoreName: 'Crumb & Butter Maison',
    sampleTagline: 'Sourdough, Chocolates & Gift Hampers',
    sampleAnnouncement: 'Hand-Tempered Artisanal Treat Boxes',
    h1Font: 'Fraunces',
    h2Font: 'Cormorant Garamond',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'lotus',
    headerPreset: 'sticky_split_cta',
    baseAccent: '#BE185D',
    altAccent: '#9A3412',
    warmAccent: '#D97706',
    coolAccent: '#831843',
  },
  {
    key: 'grocery',
    label: 'Organic Farm & Grocery',
    sampleStoreName: 'HarvestRoot Pantry',
    sampleTagline: 'Pesticide-Free Grains, Honey & Oils',
    sampleAnnouncement: 'Farm-Direct Wood-Pressed Pantry Goods',
    h1Font: 'Lora',
    h2Font: 'Manrope',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'lotus',
    headerPreset: 'etsy_artisan',
    baseAccent: '#15803D',
    altAccent: '#65A30D',
    warmAccent: '#B45309',
    coolAccent: '#0F766E',
  },
  {
    key: 'petcare',
    label: 'Pet Care & Vet Shop',
    sampleStoreName: 'PawSanctuary Store',
    sampleTagline: 'Vet Nutrition, Collars & Enrichment',
    sampleAnnouncement: 'Healthy Grain-Free Treats & Grooming',
    h1Font: 'Outfit',
    h2Font: 'Manrope',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'angel',
    headerPreset: 'sticky_split_cta',
    baseAccent: '#0D9488',
    altAccent: '#EA580C',
    warmAccent: '#D97706',
    coolAccent: '#2563EB',
  },
  {
    key: 'beauty',
    label: 'Beauty & Skincare',
    sampleStoreName: 'Botanica Dew Lab',
    sampleTagline: 'Clean Actives, Serums & Botanicals',
    sampleAnnouncement: 'Dermatologist Tested Vegan Formulations',
    h1Font: 'Playfair Display',
    h2Font: 'Cormorant Garamond',
    bodyFont: 'DM Sans',
    brandLogoPreset: 'lotus',
    headerPreset: 'nykaa_beauty',
    baseAccent: '#9D174D',
    altAccent: '#7E22CE',
    warmAccent: '#BE123C',
    coolAccent: '#4338CA',
  },
  {
    key: 'books',
    label: 'Bookstore & Stationery',
    sampleStoreName: 'Folio & Ink Press',
    sampleTagline: 'Rare Editions, Fountain Pens & Planners',
    sampleAnnouncement: 'Archival Japanese Paper & Hardcovers',
    h1Font: 'Source Serif 4',
    h2Font: 'Playfair Display',
    bodyFont: 'Lora',
    brandLogoPreset: 'lotus',
    headerPreset: 'shopify_luxury',
    baseAccent: '#1E3A8A',
    altAccent: '#7A241D',
    warmAccent: '#92400E',
    coolAccent: '#3730A3',
  },
  {
    key: 'ayurveda',
    label: 'Ayurveda & Herbal Care',
    sampleStoreName: 'PranaVeda Apothecary',
    sampleTagline: 'Classical Rasayanas & Essential Oils',
    sampleAnnouncement: 'Small-Batch Copper-Distilled Botanicals',
    h1Font: 'Cormorant Garamond',
    h2Font: 'Fraunces',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'om',
    headerPreset: 'sanctum_classic',
    baseAccent: '#166534',
    altAccent: '#B45309',
    warmAccent: '#9A3412',
    coolAccent: '#0F766E',
  },
  {
    key: 'heritage',
    label: 'Sacred Relics & Artisanal',
    sampleStoreName: 'Advitya Sanatani Store',
    sampleTagline: 'Sacred Relics & Brass',
    sampleAnnouncement: 'Complimentary 5 Mukhi Nepali Rudraksha on prepaid orders',
    h1Font: 'Cormorant Garamond',
    h2Font: 'Cinzel',
    bodyFont: 'Plus Jakarta Sans',
    brandLogoPreset: 'lotus',
    headerPreset: 'sanctum_classic',
    baseAccent: '#7A241D',
    altAccent: '#9A6F26',
    warmAccent: '#B45309',
    coolAccent: '#1E3A8A',
  },
];

interface ThemeVariantSpec {
  variantName: string;
  pageBg: string;
  surfaceBg: string;
  headerBg: string;
  headerText: string;
  headerBorder: string;
  announcementBg: string;
  announcementText: string;
  footerBg: string;
  footerText: string;
  footerLink: string;
  h1Color: string;
  h2Color: string;
  bodyColor: string;
  accentSlot: 'base' | 'alt' | 'warm' | 'cool';
  menuStyleOffset: number;
  sideMenuOffset: number;
  footerStyleOffset: number;
  h1SizePx: number;
  h2SizePx: number;
  bodySizePx: number;
}

const THEME_VARIANTS_10: ThemeVariantSpec[] = [
  {
    variantName: '01 Classic Light Atelier',
    pageBg: '#FAF9F6',
    surfaceBg: '#FFFFFF',
    headerBg: '#FFFFFF',
    headerText: '#18181B',
    headerBorder: '#E4E4E7',
    announcementBg: '#18181B',
    announcementText: '#FAFAFA',
    footerBg: '#F4F4F5',
    footerText: '#18181B',
    footerLink: '#52525B',
    h1Color: '#111827',
    h2Color: '#18181B',
    bodyColor: '#27272A',
    accentSlot: 'base',
    menuStyleOffset: 1,
    sideMenuOffset: 1,
    footerStyleOffset: 1,
    h1SizePx: 44,
    h2SizePx: 30,
    bodySizePx: 15,
  },
  {
    variantName: '02 Pure White Clinical',
    pageBg: '#F8FAFC',
    surfaceBg: '#FFFFFF',
    headerBg: '#FFFFFF',
    headerText: '#0F172A',
    headerBorder: '#E2E8F0',
    announcementBg: '#0F172A',
    announcementText: '#F8FAFC',
    footerBg: '#F1F5F9',
    footerText: '#0F172A',
    footerLink: '#475569',
    h1Color: '#0F172A',
    h2Color: '#1E293B',
    bodyColor: '#334155',
    accentSlot: 'cool',
    menuStyleOffset: 17,
    sideMenuOffset: 57,
    footerStyleOffset: 47,
    h1SizePx: 42,
    h2SizePx: 28,
    bodySizePx: 15,
  },
  {
    variantName: '03 Obsidian Dark Pro',
    pageBg: '#111318',
    surfaceBg: '#1A1D24',
    headerBg: '#151820',
    headerText: '#F4F5F7',
    headerBorder: '#2A2F3A',
    announcementBg: '#090B0E',
    announcementText: '#F4F5F7',
    footerBg: '#0D0F14',
    footerText: '#F4F5F7',
    footerLink: '#D1D5DB',
    h1Color: '#FFFFFF',
    h2Color: '#F3F4F6',
    bodyColor: '#D1D5DB',
    accentSlot: 'warm',
    menuStyleOffset: 45,
    sideMenuOffset: 35,
    footerStyleOffset: 15,
    h1SizePx: 46,
    h2SizePx: 30,
    bodySizePx: 15,
  },
  {
    variantName: '04 Warm Heritage Parchment',
    pageBg: '#FAF7F2',
    surfaceBg: '#FFFFFF',
    headerBg: '#FAF7F2',
    headerText: '#1F1A16',
    headerBorder: '#E4D9C8',
    announcementBg: '#1F1A16',
    announcementText: '#FAF7F2',
    footerBg: '#F3ECE1',
    footerText: '#1F1A16',
    footerLink: '#4A3F35',
    h1Color: '#1F1A16',
    h2Color: '#1F1A16',
    bodyColor: '#2E251F',
    accentSlot: 'base',
    menuStyleOffset: 81,
    sideMenuOffset: 71,
    footerStyleOffset: 1,
    h1SizePx: 44,
    h2SizePx: 30,
    bodySizePx: 15,
  },
  {
    variantName: '05 Bold Espresso Executive',
    pageBg: '#1B1612',
    surfaceBg: '#26201B',
    headerBg: '#16110E',
    headerText: '#FAF7F2',
    headerBorder: '#3C322A',
    announcementBg: '#0D0A08',
    announcementText: '#F3ECE1',
    footerBg: '#14100D',
    footerText: '#FAF7F2',
    footerLink: '#D6CBB8',
    h1Color: '#FAF7F2',
    h2Color: '#F3ECE1',
    bodyColor: '#E4D9C8',
    accentSlot: 'warm',
    menuStyleOffset: 22,
    sideMenuOffset: 82,
    footerStyleOffset: 32,
    h1SizePx: 46,
    h2SizePx: 30,
    bodySizePx: 15,
  },
  {
    variantName: '06 High-Contrast Editorial',
    pageBg: '#FFFFFF',
    surfaceBg: '#F4F4F5',
    headerBg: '#FFFFFF',
    headerText: '#09090B',
    headerBorder: '#D4D4D8',
    announcementBg: '#09090B',
    announcementText: '#FFFFFF',
    footerBg: '#09090B',
    footerText: '#FAFAFA',
    footerLink: '#D4D4D8',
    h1Color: '#09090B',
    h2Color: '#18181B',
    bodyColor: '#27272A',
    accentSlot: 'alt',
    menuStyleOffset: 57,
    sideMenuOffset: 47,
    footerStyleOffset: 45,
    h1SizePx: 48,
    h2SizePx: 32,
    bodySizePx: 15,
  },
  {
    variantName: '07 Sandstone Craft Market',
    pageBg: '#F5EDE0',
    surfaceBg: '#FFFDF8',
    headerBg: '#FBF5EA',
    headerText: '#2A1D11',
    headerBorder: '#DFC59B',
    announcementBg: '#2A1D11',
    announcementText: '#FFFBF3',
    footerBg: '#EAD9BF',
    footerText: '#2A1D11',
    footerLink: '#56412D',
    h1Color: '#24180D',
    h2Color: '#2A1D11',
    bodyColor: '#3D2C1D',
    accentSlot: 'warm',
    menuStyleOffset: 40,
    sideMenuOffset: 40,
    footerStyleOffset: 60,
    h1SizePx: 44,
    h2SizePx: 30,
    bodySizePx: 15,
  },
  {
    variantName: '08 Midnight Navy Flagship',
    pageBg: '#0F172A',
    surfaceBg: '#1E293B',
    headerBg: '#0B1120',
    headerText: '#F8FAFC',
    headerBorder: '#334155',
    announcementBg: '#020617',
    announcementText: '#E2E8F0',
    footerBg: '#0B1120',
    footerText: '#F8FAFC',
    footerLink: '#CBD5E1',
    h1Color: '#FFFFFF',
    h2Color: '#F1F5F9',
    bodyColor: '#CBD5E1',
    accentSlot: 'cool',
    menuStyleOffset: 98,
    sideMenuOffset: 98,
    footerStyleOffset: 78,
    h1SizePx: 45,
    h2SizePx: 30,
    bodySizePx: 15,
  },
  {
    variantName: '09 Sage Botanical Daylight',
    pageBg: '#F3F7F4',
    surfaceBg: '#FFFFFF',
    headerBg: '#FFFFFF',
    headerText: '#14261C',
    headerBorder: '#D2E2D7',
    announcementBg: '#162820',
    announcementText: '#F2F7F4',
    footerBg: '#162820',
    footerText: '#F2F7F4',
    footerLink: '#D8EAE0',
    h1Color: '#13241B',
    h2Color: '#1B3427',
    bodyColor: '#2B4134',
    accentSlot: 'base',
    menuStyleOffset: 16,
    sideMenuOffset: 26,
    footerStyleOffset: 56,
    h1SizePx: 44,
    h2SizePx: 29,
    bodySizePx: 15,
  },
  {
    variantName: '10 Rose-Linen Boutique',
    pageBg: '#FAF2F0',
    surfaceBg: '#FFFFFF',
    headerBg: '#FFFDFC',
    headerText: '#2E1A18',
    headerBorder: '#E6CEC8',
    announcementBg: '#2E1A18',
    announcementText: '#FFF9F7',
    footerBg: '#F6ECE9',
    footerText: '#2E1A18',
    footerLink: '#5B3A36',
    h1Color: '#2E1A18',
    h2Color: '#3B2320',
    bodyColor: '#4A2F2C',
    accentSlot: 'alt',
    menuStyleOffset: 79,
    sideMenuOffset: 19,
    footerStyleOffset: 29,
    h1SizePx: 44,
    h2SizePx: 30,
    bodySizePx: 15,
  },
];

function pickAccent(bp: IndustryBlueprint, slot: ThemeVariantSpec['accentSlot']): string {
  if (slot === 'alt') return bp.altAccent;
  if (slot === 'warm') return bp.warmAccent;
  if (slot === 'cool') return bp.coolAccent;
  return bp.baseAccent;
}

export const ECOMMERCE_THEME_SHIFTS_200: EcommerceThemeShiftPreset[] =
  INDUSTRY_BLUEPRINTS_20.flatMap((bp, bIdx) =>
    THEME_VARIANTS_10.map((vr, vIdx) => {
      const id = bIdx * 10 + vIdx + 1;
      const accent = pickAccent(bp, vr.accentSlot);
      return {
        id,
        code: `TH-${String(id).padStart(3, '0')}`,
        industry: bp.key,
        industryLabel: bp.label,
        variantName: vr.variantName,
        name: `${String(id).padStart(3, '0')} · ${bp.label} — ${vr.variantName}`,
        sampleStoreName: bp.sampleStoreName,
        sampleTagline: bp.sampleTagline,
        sampleAnnouncement: bp.sampleAnnouncement,
        headerPreset: bp.headerPreset,
        menuStyleId: ((vr.menuStyleOffset + bIdx - 1) % 100) + 1,
        sideMenuStyleId: ((vr.sideMenuOffset + bIdx - 1) % 100) + 1,
        footerStyleId: ((vr.footerStyleOffset + bIdx - 1) % 100) + 1,
        googleReviewStyleId: ((id - 1) % 100) + 1,
        testimonialStyleId: ((id + 14) % 100) + 1,
        brandLogoPreset: bp.brandLogoPreset,
        theme: {
          headerBgColor: vr.headerBg,
          headerTextColor: vr.headerText,
          headerAccentColor: accent,
          headerBorderColor: vr.headerBorder,
          announcementBgColor: vr.announcementBg,
          announcementTextColor: vr.announcementText,
          footerBgColor: vr.footerBg,
          footerTextColor: vr.footerText,
          footerLinkColor: vr.footerLink,
          pageBgColor: vr.pageBg,
          surfaceBgColor: vr.surfaceBg,
          primaryAccentColor: accent,
          h1Font: bp.h1Font,
          h1Color: vr.h1Color,
          h1SizePx: vr.h1SizePx,
          h2Font: bp.h2Font,
          h2Color: vr.h2Color,
          h2SizePx: vr.h2SizePx,
          bodyFont: bp.bodyFont,
          bodyColor: vr.bodyColor,
          bodySizePx: vr.bodySizePx,
        },
      };
    }),
  );

export const THEME_INDUSTRY_FILTERS: Array<{key: StoreIndustryKey; label: string}> =
  INDUSTRY_BLUEPRINTS_20.map((b) => ({key: b.key, label: b.label}));

export function getEcommerceThemeShift(presetId?: number): EcommerceThemeShiftPreset {
  const num = Number(presetId || 191);
  return (
    ECOMMERCE_THEME_SHIFTS_200.find((t) => t.id === num) ||
    ECOMMERCE_THEME_SHIFTS_200[190] ||
    ECOMMERCE_THEME_SHIFTS_200[0]
  );
}
