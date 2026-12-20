import type {
  BannerBlock,
  BrandLogoStyleConfig,
  ButtonCustomColorsConfig,
  CartCustomColorsConfig,
  CategoryBannerRow,
  CategoryHighlight,
  EcommerceMenuPresetId,
  ElementorSection,
  ElementorWidget,
  ElementorWidgetType,
  FooterBuilderConfig,
  FooterRowConfig,
  FooterWidget,
  FooterWidgetType,
  HomepageContent,
  HomepageSectionItem,
  LayoutSpacingConfig,
  LogoCustomColorsConfig,
  MenuItemConfig,
  MultiSellerConfig,
  ProductDescriptionColorsConfig,
  ProductPageColorOverrideConfig,
  SocialPlatform,
  ThemeTypographyAndColorConfig,
  TopHeaderCmsConfig,
  TypographySizesConfig,
} from './storeTypes.ts';

export { DEFAULT_UPI_DIRECT_CONFIG } from './storeTypes.ts';

export const DEFAULT_CART_COLORS_CONFIG: CartCustomColorsConfig = {
  customColorsEnabled: false,
  bgColor: '#FAF7F2',
  surfaceBgColor: '#FFFFFF',
  textColor: '#1F1A16',
  mutedTextColor: '#6B5E52',
  borderColor: '#E4D9C8',
  accentColor: '#7A241D',
  buttonBgColor: '#7A241D',
  buttonTextColor: '#FAF7F2',
  badgeBgColor: '#7A241D',
  badgeTextColor: '#FAF7F2',
};

export const DEFAULT_LOGO_COLORS_CONFIG: LogoCustomColorsConfig = {
  customColorsEnabled: false,
  imageTintColor: '',
  imageBgColor: 'transparent',
  imageBorderColor: 'transparent',
  imagePaddingPx: 0,
  imageRoundedPx: 6,
};

export const DEFAULT_TYPOGRAPHY_SIZES_CONFIG: TypographySizesConfig = {
  h1SizePx: 44,
  h2SizePx: 30,
  bodySizePx: 15,
  categoryTitleSizePx: 28,
  categorySubtitleSizePx: 14,
  productTitleSizePx: 17,
  productPriceSizePx: 16,
  productDescSizePx: 14,
};

export const DEFAULT_PRODUCT_DESC_COLORS_CONFIG: ProductDescriptionColorsConfig = {
  customColorsEnabled: false,
  bgColor: '#FAF7F2',
  surfaceBgColor: '#FFFFFF',
  textColor: '#1F1A16',
  mutedTextColor: '#6B5E52',
  accentColor: '#7A241D',
  borderColor: '#E4D9C8',
};

export const DEFAULT_BRAND_LOGO_STYLE: BrandLogoStyleConfig = {
  displayMode: 'icon_with_text',
  logoImageSizePx: 40,
  logoImageWidthPx: 0,
  logoIconSizePx: 24,
  logoPaddingTopPx: 0,
  logoPaddingRightPx: 0,
  logoPaddingBottomPx: 0,
  logoPaddingLeftPx: 0,
  titleTextOverride: '',
  subtitleTextOverride: '',
  showSubtext: true,
  titleFont: 'Cormorant Garamond',
  titleSizePx: 24,
  titleColor: '',
  titleBold: true,
  titleItalic: false,
  titleUnderline: false,
  titleUppercase: false,
  subtextFont: 'Plus Jakarta Sans',
  subtextSizePx: 10,
  subtextColor: '',
  subtextBold: true,
  subtextItalic: false,
  subtextUnderline: false,
  subtextUppercase: true,
};

export function createDefaultBannerCardForCategory(
  cat: Pick<CategoryHighlight, 'name' | 'subtitle' | 'imageUrl'>,
  index = 1,
): BannerBlock {
  return {
    eyebrow: cat.name || 'Collection',
    title: index > 1 ? `${cat.name} Highlight ${index}` : `${cat.name} Feature`,
    subtitle: cat.subtitle || `Explore authentic ${cat.name} offerings.`,
    ctaLabel: `Shop ${cat.name}`,
    targetCategory: cat.name || 'all',
    mediaType: 'image',
    imageUrl: cat.imageUrl || '/src/assets/images/banner_temple_brass_1796473734125.jpg',
  };
}

export function getEffectiveCategoryBannerRows(cat: CategoryHighlight): CategoryBannerRow[] {
  if (Array.isArray(cat.bannerRows)) {
    return cat.bannerRows;
  }
  const rows: CategoryBannerRow[] = [];
  const splitBanners = [cat.splitLeftBanner, cat.splitRightBanner].filter(
    (b): b is BannerBlock => Boolean(b),
  );
  if (splitBanners.length > 0) {
    rows.push({
      id: `${cat.id}-row-split`,
      layout: splitBanners.length >= 2 ? '1/2' : '1/1',
      fullScreen: false,
      enabled: true,
      banners: splitBanners,
    });
  }
  if (cat.fullBanner) {
    rows.push({
      id: `${cat.id}-row-full`,
      layout: '1/1',
      fullScreen: cat.fullBanner.widthMode === 'full',
      enabled: true,
      banners: [cat.fullBanner],
    });
  }
  return rows;
}

export function getEffectiveAllOfferingsRows(homepage: HomepageContent): CategoryBannerRow[] {
  if (Array.isArray(homepage.allSplitRows) && homepage.allSplitRows.length > 0) {
    return homepage.allSplitRows;
  }
  const pair = [homepage.allSplitLeftBanner, homepage.allSplitRightBanner].filter(
    (b): b is BannerBlock => Boolean(b),
  );
  if (pair.length === 0) return [];
  return [
    {
      id: 'all-offerings-row-default',
      layout: pair.length >= 2 ? '1/2' : '1/1',
      fullScreen: false,
      enabled: true,
      banners: pair,
    },
  ];
}

export const DEFAULT_LAYOUT_SPACING: LayoutSpacingConfig = {
  pageSidePaddingPx: 15,
  heroBannerWidthMode: 'custom',
  heroBannerSidePaddingPx: 15,
  sectionBannersWidthMode: 'match_page',
  sectionBannersSidePaddingPx: 15,
};

/** 8px on mobile (<640px), 10px on small screens, exact 15px default on md+ desktop */
export const STORE_PAGE_CONTAINER_CLASS =
  'w-full px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto';

export const DEFAULT_THEME_CONFIG: ThemeTypographyAndColorConfig = {
  headerBgColor: '#FAF7F2',
  headerTextColor: '#1F1A16',
  headerAccentColor: '#7A241D',
  headerBorderColor: '#E4D9C8',
  announcementBgColor: '#1F1A16',
  announcementTextColor: '#FAF7F2',
  footerBgColor: '#F3ECE1',
  footerTextColor: '#1F1A16',
  footerLinkColor: '#4A3F35',
  pageBgColor: '#FAF7F2',
  surfaceBgColor: '#FFFFFF',
  primaryAccentColor: '#7A241D',
  h1Font: 'Cormorant Garamond',
  h1Color: '#1F1A16',
  h1SizePx: 44,
  h2Font: 'Cormorant Garamond',
  h2Color: '#1F1A16',
  h2SizePx: 30,
  bodyFont: 'Plus Jakarta Sans',
  bodyColor: '#1F1A16',
  bodySizePx: 15,
  overrideAllColors: false,
  lockOverridesOnThemeShift: true,
  overriddenFields: [],
  productTitleColor: '#1F1A16',
  productTitleHoverColor: '#7A241D',
  productCategoryColor: '#6B5E52',
  productExcerptColor: '#6B5E52',
  productPriceColor: '#1F1A16',
  productRegularPriceColor: '#8C7E70',
  productDiscountColor: '#7A241D',
  productBadgeColor: '#9A6F26',
  linkColor: '#7A241D',
  linkHoverColor: '#5B1813',
  mutedTextColor: '#6B5E52',
  cardBorderColor: '#E4D9C8',
  categoryIconColor: '#7A241D',
  categoryIconAccentColor: '#B58938',
  categoryIconBgColor: '#FAF7F2',
  categoryIconBorderColor: '#DFC99B',
  categoryIconLineColor: '#B58938',
  categoryShowcaseEyebrowColor: '#9A6F26',
  categoryShowcaseTitleColor: '#1F1A16',
  categoryShowcaseSubtitleColor: '#6B5E52',
  categoryCardBgColor: '#FAF7F2',
  categoryCardTitleColor: '#1F1A16',
  categoryCardSubtitleColor: '#6B5E52',
  heroBgColor: '#F3ECE1',
  heroBorderColor: '#DFC99B',
  heroEyebrowColor: '#9A6F26',
  bannerEyebrowColor: '#E8C67A',
  bannerTitleColor: '#FAF7F2',
  bannerSubtitleColor: '#E4D9C8',
  bannerCtaBgColor: '#FAF7F2',
  bannerCtaTextColor: '#1F1A16',
  bannerSplitCtaColor: '#F2D89B',
  bannerOverlayScrimColor: '#1F1A16',
  storyBannerBgColor: '#FFFFFF',
  storyBannerEyebrowColor: '#9A6F26',
  storyBannerBodyColor: '#4A3F35',
  testimonialBgColor: '#F3ECE1',
  testimonialCardBgColor: '#FFFFFF',
  testimonialTextColor: '#1F1A16',
  testimonialAccentColor: '#7A241D',
  productDescBgColor: '#FAF7F2',
  productDescTextColor: '#1F1A16',
  productDescAccentColor: '#7A241D',
  productDescBorderColor: '#E4D9C8',
  primaryBtnBgColor: '#7A241D',
  primaryBtnTextColor: '#FAF7F2',
  secondaryBtnBgColor: '#FAF7F2',
  secondaryBtnTextColor: '#1F1A16',
  secondaryBtnBorderColor: '#CDBEAA',
  countdownBgColor: '#FFF8EC',
  countdownBorderColor: '#DFC48C',
  countdownTextColor: '#7A241D',
  countdownTimerBoxBgColor: '#FFFFFF',
  countdownTimerNumColor: '#1F1A16',
  countdownBannerBgColor: '#2B1D16',
  countdownBannerTextColor: '#F2D89B',
  trustIconColor: '#9A6F26',
  trustTitleColor: '#1F1A16',
  trustSubtitleColor: '#6B5E52',
  inputBgColor: '#FFFFFF',
  inputBorderColor: '#E4D9C8',
  inputTextColor: '#1F1A16',
};

export type ThemeStringField = {
  [K in keyof ThemeTypographyAndColorConfig]-?: NonNullable<
    ThemeTypographyAndColorConfig[K]
  > extends string
    ? K
    : never;
}[keyof ThemeTypographyAndColorConfig];

export function normalizeHex6(hex?: string, fallback = '#1F1A16'): string {
  const raw = String(hex || '').trim().replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(raw)) return `#${raw.toUpperCase()}`;
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase()}`;
  }
  return fallback;
}

export function getWcagLuminance(hex?: string): number {
  const clean = normalizeHex6(hex, '#FFFFFF').slice(1);
  const toLinear = (v: number) => {
    const srgb = v / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  const r = toLinear(parseInt(clean.slice(0, 2), 16));
  const g = toLinear(parseInt(clean.slice(2, 4), 16));
  const b = toLinear(parseInt(clean.slice(4, 6), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getWcagContrastRatio(hexA?: string, hexB?: string): number {
  const l1 = getWcagLuminance(hexA);
  const l2 = getWcagLuminance(hexB);
  const brighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (brighter + 0.05) / (darker + 0.05);
}

export function isHexColorDark(hex?: string): boolean {
  const clean = normalizeHex6(hex, '#FFFFFF').slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 < 145;
}

/** Ensures button / badge text never blends into its background (WCAG >= minRatio). */
export function ensureContrastText(
  bgHex: string | undefined,
  preferredFgHex?: string,
  minRatio = 4.2,
  darkFallback = '#141210',
  lightFallback = '#FFFFFF',
): string {
  const safeBg = normalizeHex6(bgHex, '#FAF7F2');
  const candidate = normalizeHex6(preferredFgHex, '');
  if (candidate && getWcagContrastRatio(safeBg, candidate) >= minRatio) {
    return candidate;
  }
  const darkRatio = getWcagContrastRatio(safeBg, darkFallback);
  const lightRatio = getWcagContrastRatio(safeBg, lightFallback);
  return lightRatio >= darkRatio ? lightFallback : darkFallback;
}

export function isThemeFieldOverridden(
  theme: ThemeTypographyAndColorConfig | undefined,
  field: ThemeStringField,
): boolean {
  if (!theme) return false;
  if (theme.overrideAllColors) return true;
  if (Array.isArray(theme.overriddenFields) && theme.overriddenFields.includes(field)) {
    return true;
  }
  const cur = theme[field];
  const def = DEFAULT_THEME_CONFIG[field];
  if (typeof cur === 'string' && typeof def === 'string') {
    return cur.trim().toLowerCase() !== def.trim().toLowerCase();
  }
  return false;
}

export function resolveEffectiveColor(
  theme: ThemeTypographyAndColorConfig | undefined,
  field: ThemeStringField,
  smartFallback: string,
): string {
  if (!theme) return smartFallback;
  const raw = theme[field];
  if (typeof raw === 'string' && raw.trim() && isThemeFieldOverridden(theme, field)) {
    return raw;
  }
  return smartFallback;
}

export const THEME_COLOR_OVERRIDE_KEYS: ThemeStringField[] = [
  'headerBgColor',
  'headerTextColor',
  'headerAccentColor',
  'headerBorderColor',
  'announcementBgColor',
  'announcementTextColor',
  'footerBgColor',
  'footerTextColor',
  'footerLinkColor',
  'pageBgColor',
  'surfaceBgColor',
  'primaryAccentColor',
  'h1Color',
  'h2Color',
  'bodyColor',
  'productTitleColor',
  'productTitleHoverColor',
  'productCategoryColor',
  'productExcerptColor',
  'productPriceColor',
  'productRegularPriceColor',
  'productDiscountColor',
  'productBadgeColor',
  'linkColor',
  'linkHoverColor',
  'mutedTextColor',
  'cardBorderColor',
  'categoryIconColor',
  'categoryIconAccentColor',
  'categoryIconBgColor',
  'categoryIconBorderColor',
  'categoryIconLineColor',
  'categoryShowcaseEyebrowColor',
  'categoryShowcaseTitleColor',
  'categoryShowcaseSubtitleColor',
  'categoryCardBgColor',
  'categoryCardTitleColor',
  'categoryCardSubtitleColor',
  'heroBgColor',
  'heroBorderColor',
  'heroEyebrowColor',
  'bannerEyebrowColor',
  'bannerTitleColor',
  'bannerSubtitleColor',
  'bannerCtaBgColor',
  'bannerCtaTextColor',
  'bannerSplitCtaColor',
  'bannerOverlayScrimColor',
  'storyBannerBgColor',
  'storyBannerEyebrowColor',
  'storyBannerBodyColor',
  'testimonialBgColor',
  'testimonialCardBgColor',
  'testimonialTextColor',
  'testimonialAccentColor',
  'productDescBgColor',
  'productDescTextColor',
  'productDescAccentColor',
  'productDescBorderColor',
  'primaryBtnBgColor',
  'primaryBtnTextColor',
  'secondaryBtnBgColor',
  'secondaryBtnTextColor',
  'secondaryBtnBorderColor',
  'countdownBgColor',
  'countdownBorderColor',
  'countdownTextColor',
  'countdownTimerBoxBgColor',
  'countdownTimerNumColor',
  'countdownBannerBgColor',
  'countdownBannerTextColor',
  'trustIconColor',
  'trustTitleColor',
  'trustSubtitleColor',
  'inputBgColor',
  'inputBorderColor',
  'inputTextColor',
];

export type FontCategory = 'devanagari' | 'serif' | 'sans' | 'display' | 'handwriting' | 'mono';

export interface FontOption {
  name: string;
  stack: string;
  category: FontCategory;
  scripts: Array<'latin' | 'devanagari'>;
  googleFamily: string;
  hasItalic?: boolean;
  label?: string;
}

const SANS_DEV_FALLBACK = "'Noto Sans Devanagari', system-ui, sans-serif";
const SERIF_DEV_FALLBACK = "'Noto Serif Devanagari', Georgia, serif";

export const THEME_FONT_OPTIONS: FontOption[] = [
  // === Famous Devanagari (Hindi / Sanskrit / Marathi + Latin) ===
  {
    name: 'Noto Sans Devanagari',
    stack: `'Noto Sans Devanagari', system-ui, sans-serif`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Noto+Sans+Devanagari:wght@400;500;600;700',
    label: 'Clean UI (Hindi/Marathi/Sanskrit)',
  },
  {
    name: 'Noto Serif Devanagari',
    stack: `'Noto Serif Devanagari', Georgia, serif`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Noto+Serif+Devanagari:wght@400;500;600;700',
    label: 'Classic Serif (Sacred/Editorial)',
  },
  {
    name: 'Poppins',
    stack: `'Poppins', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Poppins:ital,wght@0,400;0,500;0,600;0,700;1,400;1,700',
    hasItalic: true,
    label: 'Most Popular Geometric Sans',
  },
  {
    name: 'Hind',
    stack: `'Hind', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Hind:wght@400;500;600;700',
    label: 'UI & Storefront Classic',
  },
  {
    name: 'Mukta',
    stack: `'Mukta', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Mukta:wght@400;500;600;700',
    label: 'Readable Modern Body',
  },
  {
    name: 'Tiro Devanagari Hindi',
    stack: `'Tiro Devanagari Hindi', ${SERIF_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Tiro+Devanagari+Hindi:ital@0;1',
    hasItalic: true,
    label: 'Calligraphic Hindi Serif',
  },
  {
    name: 'Tiro Devanagari Sanskrit',
    stack: `'Tiro Devanagari Sanskrit', ${SERIF_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Tiro+Devanagari+Sanskrit:ital@0;1',
    hasItalic: true,
    label: 'Authentic Sanskrit Scripture',
  },
  {
    name: 'Tiro Devanagari Marathi',
    stack: `'Tiro Devanagari Marathi', ${SERIF_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Tiro+Devanagari+Marathi:ital@0;1',
    hasItalic: true,
    label: 'Traditional Marathi Serif',
  },
  {
    name: 'Teko',
    stack: `'Teko', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Teko:wght@400;500;600;700',
    label: 'Bold Condensed Headline',
  },
  {
    name: 'Khand',
    stack: `'Khand', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Khand:wght@400;500;600;700',
    label: 'Sharp Poster Display',
  },
  {
    name: 'Rajdhani',
    stack: `'Rajdhani', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Rajdhani:wght@400;500;600;700',
    label: 'Modern Square Tech Sans',
  },
  {
    name: 'Anek Devanagari',
    stack: `'Anek Devanagari', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Anek+Devanagari:wght@400;500;600;700',
    label: 'Contemporary Variable Sans',
  },
  {
    name: 'Rozha One',
    stack: `'Rozha One', ${SERIF_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Rozha+One',
    label: 'High-Contrast Royal Display',
  },
  {
    name: 'Yatra One',
    stack: `'Yatra One', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Yatra+One',
    label: 'Heritage Sign-Painter Brush',
  },
  {
    name: 'Gotu',
    stack: `'Gotu', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Gotu',
    label: 'Graceful Spiritual Display',
  },
  {
    name: 'Kalam',
    stack: `'Kalam', cursive, ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Kalam:wght@400;700',
    label: 'Handwritten Marker Style',
  },
  {
    name: 'Amita',
    stack: `'Amita', cursive, ${SERIF_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Amita:wght@400;700',
    label: 'Decorative Calligraphy',
  },
  {
    name: 'Eczar',
    stack: `'Eczar', ${SERIF_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Eczar:wght@400;500;600;700',
    label: 'Expressive Editorial Serif',
  },
  {
    name: 'Martel',
    stack: `'Martel', ${SERIF_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Martel:wght@400;600;700',
    label: 'Classic Book Serif',
  },
  {
    name: 'Martel Sans',
    stack: `'Martel Sans', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Martel+Sans:wght@400;600;700',
    label: 'Crisp Humanist Sans',
  },
  {
    name: 'Karma',
    stack: `'Karma', ${SERIF_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Karma:wght@400;500;600;700',
    label: 'Warm Reading Serif',
  },
  {
    name: 'Laila',
    stack: `'Laila', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Laila:wght@400;500;600;700',
    label: 'Friendly Rounded Devanagari',
  },
  {
    name: 'Yantramanav',
    stack: `'Yantramanav', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Yantramanav:wght@400;500;700',
    label: 'Clean Neo-Grotesque',
  },
  {
    name: 'Vesper Libre',
    stack: `'Vesper Libre', ${SERIF_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Vesper+Libre:wght@400;500;700',
    label: 'Refined Print Serif',
  },
  {
    name: 'Modak',
    stack: `'Modak', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Modak',
    label: 'Heavy Festive Display',
  },
  {
    name: 'Bakbak One',
    stack: `'Bakbak One', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Bakbak+One',
    label: 'Bold Impact Display',
  },
  {
    name: 'Kurale',
    stack: `'Kurale', ${SERIF_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Kurale',
    label: 'Stylized Traditional Serif',
  },
  {
    name: 'Sahitya',
    stack: `'Sahitya', ${SERIF_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Sahitya:wght@400;700',
    label: 'Literary Hindi Serif',
  },
  {
    name: 'Halant',
    stack: `'Halant', ${SERIF_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Halant:wght@400;500;600;700',
    label: 'Clean Publishing Serif',
  },
  {
    name: 'Sumana',
    stack: `'Sumana', ${SERIF_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Sumana:wght@400;700',
    label: 'Balanced Text Serif',
  },
  {
    name: 'Sura',
    stack: `'Sura', ${SERIF_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Sura:wght@400;700',
    label: 'Elegant Classic Serif',
  },
  {
    name: 'Sarala',
    stack: `'Sarala', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Sarala:wght@400;700',
    label: 'Simple Clear Sans',
  },
  {
    name: 'Cambay',
    stack: `'Cambay', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Cambay:ital,wght@0,400;0,700;1,400;1,700',
    hasItalic: true,
    label: 'Geometric Sans (Italic Ready)',
  },
  {
    name: 'Arya',
    stack: `'Arya', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Arya:wght@400;700',
    label: 'Everyday Readable Sans',
  },
  {
    name: 'Palanquin',
    stack: `'Palanquin', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Palanquin:wght@400;500;600;700',
    label: 'Modern Light UI Sans',
  },
  {
    name: 'Palanquin Dark',
    stack: `'Palanquin Dark', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Palanquin+Dark:wght@400;500;600;700',
    label: 'Strong Display Sans',
  },
  {
    name: 'Pragati Narrow',
    stack: `'Pragati Narrow', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Pragati+Narrow:wght@400;700',
    label: 'Tall Condensed Sans',
  },
  {
    name: 'Glegoo',
    stack: `'Glegoo', ${SERIF_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Glegoo:wght@400;700',
    label: 'Slab Serif Classic',
  },
  {
    name: 'Sarpanch',
    stack: `'Sarpanch', ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Sarpanch:wght@400;500;600;700',
    label: 'Bold Angular Display',
  },
  {
    name: 'Tillana',
    stack: `'Tillana', cursive, ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Tillana:wght@400;500;600;700',
    label: 'Lively Brush Script',
  },
  {
    name: 'Ranga',
    stack: `'Ranga', cursive, ${SANS_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Ranga:wght@400;700',
    label: 'Playful Display Script',
  },
  {
    name: 'Shrikhand',
    stack: `'Shrikhand', cursive, ${SERIF_DEV_FALLBACK}`,
    category: 'devanagari',
    scripts: ['devanagari', 'latin'],
    googleFamily: 'Shrikhand',
    hasItalic: true,
    label: 'Vintage Bold Italic Display',
  },

  // === Famous Serif & Heritage Fonts ===
  {
    name: 'Cormorant Garamond',
    stack: "'Cormorant Garamond', Georgia, serif",
    category: 'serif',
    scripts: ['latin'],
    googleFamily: 'Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Playfair Display',
    stack: "'Playfair Display', Georgia, serif",
    category: 'serif',
    scripts: ['latin'],
    googleFamily: 'Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Cinzel',
    stack: "'Cinzel', Georgia, serif",
    category: 'serif',
    scripts: ['latin'],
    googleFamily: 'Cinzel:wght@400;500;600;700',
  },
  {
    name: 'Fraunces',
    stack: "'Fraunces', Georgia, serif",
    category: 'serif',
    scripts: ['latin'],
    googleFamily: 'Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;0,9..144,700;1,9..144,400;1,9..144,700',
    hasItalic: true,
  },
  {
    name: 'Bodoni Moda',
    stack: "'Bodoni Moda', Georgia, serif",
    category: 'serif',
    scripts: ['latin'],
    googleFamily: 'Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,600;0,6..96,700;1,6..96,400;1,6..96,700',
    hasItalic: true,
  },
  {
    name: 'Lora',
    stack: "'Lora', Georgia, serif",
    category: 'serif',
    scripts: ['latin'],
    googleFamily: 'Lora:ital,wght@0,400;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Source Serif 4',
    stack: "'Source Serif 4', Georgia, serif",
    category: 'serif',
    scripts: ['latin'],
    googleFamily: 'Source+Serif+4:ital,wght@0,400;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Merriweather',
    stack: "'Merriweather', Georgia, serif",
    category: 'serif',
    scripts: ['latin'],
    googleFamily: 'Merriweather:ital,wght@0,400;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'EB Garamond',
    stack: "'EB Garamond', Georgia, serif",
    category: 'serif',
    scripts: ['latin'],
    googleFamily: 'EB+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Libre Baskerville',
    stack: "'Libre Baskerville', Georgia, serif",
    category: 'serif',
    scripts: ['latin'],
    googleFamily: 'Libre+Baskerville:ital,wght@0,400;0,700;1,400',
    hasItalic: true,
  },
  {
    name: 'PT Serif',
    stack: "'PT Serif', Georgia, serif",
    category: 'serif',
    scripts: ['latin'],
    googleFamily: 'PT+Serif:ital,wght@0,400;0,700;1,400;1,700',
    hasItalic: true,
  },

  // === Famous Sans-Serif Modern Fonts ===
  {
    name: 'Plus Jakarta Sans',
    stack: "'Plus Jakarta Sans', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Inter',
    stack: "'Inter', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Inter:ital,wght@0,400;0,500;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Roboto',
    stack: "'Roboto', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Roboto:ital,wght@0,400;0,500;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Open Sans',
    stack: "'Open Sans', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Open+Sans:ital,wght@0,400;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Lato',
    stack: "'Lato', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Lato:ital,wght@0,400;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Montserrat',
    stack: "'Montserrat', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Montserrat:ital,wght@0,400;0,500;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Raleway',
    stack: "'Raleway', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Raleway:ital,wght@0,400;0,500;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Nunito',
    stack: "'Nunito', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Nunito:ital,wght@0,400;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'DM Sans',
    stack: "'DM Sans', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'DM+Sans:ital,wght@0,400;0,500;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Manrope',
    stack: "'Manrope', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Manrope:wght@400;500;600;700',
  },
  {
    name: 'Outfit',
    stack: "'Outfit', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Outfit:wght@400;500;600;700',
  },
  {
    name: 'Work Sans',
    stack: "'Work Sans', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Work+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Urbanist',
    stack: "'Urbanist', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Urbanist:ital,wght@0,400;0,500;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Sora',
    stack: "'Sora', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Sora:wght@400;500;600;700',
  },
  {
    name: 'Rubik',
    stack: "'Rubik', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Rubik:ital,wght@0,400;0,500;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Mulish',
    stack: "'Mulish', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Mulish:ital,wght@0,400;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Kanit',
    stack: "'Kanit', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Kanit:ital,wght@0,400;0,500;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Quicksand',
    stack: "'Quicksand', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Quicksand:wght@400;500;600;700',
  },
  {
    name: 'Josefin Sans',
    stack: "'Josefin Sans', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Josefin+Sans:ital,wght@0,400;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Space Grotesk',
    stack: "'Space Grotesk', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Space+Grotesk:wght@400;500;600;700',
  },
  {
    name: 'Archivo',
    stack: "'Archivo', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Archivo:ital,wght@0,400;0,500;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'IBM Plex Sans',
    stack: "'IBM Plex Sans', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'IBM+Plex+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Oswald',
    stack: "'Oswald', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Oswald:wght@400;500;600;700',
  },
  {
    name: 'Barlow Condensed',
    stack: "'Barlow Condensed', system-ui, sans-serif",
    category: 'sans',
    scripts: ['latin'],
    googleFamily: 'Barlow+Condensed:ital,wght@0,400;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },

  // === Famous Display & Decorative Fonts ===
  {
    name: 'Bebas Neue',
    stack: "'Bebas Neue', system-ui, sans-serif",
    category: 'display',
    scripts: ['latin'],
    googleFamily: 'Bebas+Neue',
  },
  {
    name: 'Abril Fatface',
    stack: "'Abril Fatface', Georgia, serif",
    category: 'display',
    scripts: ['latin'],
    googleFamily: 'Abril+Fatface',
  },
  {
    name: 'Syne',
    stack: "'Syne', system-ui, sans-serif",
    category: 'display',
    scripts: ['latin'],
    googleFamily: 'Syne:wght@400;500;600;700',
  },
  {
    name: 'Bricolage Grotesque',
    stack: "'Bricolage Grotesque', system-ui, sans-serif",
    category: 'display',
    scripts: ['latin'],
    googleFamily: 'Bricolage+Grotesque:wght@400;500;600;700',
  },

  // === Famous Handwriting & Signature Script Fonts ===
  {
    name: 'Pacifico',
    stack: "'Pacifico', cursive",
    category: 'handwriting',
    scripts: ['latin'],
    googleFamily: 'Pacifico',
  },
  {
    name: 'Dancing Script',
    stack: "'Dancing Script', cursive",
    category: 'handwriting',
    scripts: ['latin'],
    googleFamily: 'Dancing+Script:wght@400;600;700',
  },
  {
    name: 'Great Vibes',
    stack: "'Great Vibes', cursive",
    category: 'handwriting',
    scripts: ['latin'],
    googleFamily: 'Great+Vibes',
  },
  {
    name: 'Satisfy',
    stack: "'Satisfy', cursive",
    category: 'handwriting',
    scripts: ['latin'],
    googleFamily: 'Satisfy',
  },

  // === Famous Monospace & Code Fonts ===
  {
    name: 'JetBrains Mono',
    stack: "'JetBrains Mono', monospace",
    category: 'mono',
    scripts: ['latin'],
    googleFamily: 'JetBrains+Mono:ital,wght@0,400;0,500;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Roboto Mono',
    stack: "'Roboto Mono', monospace",
    category: 'mono',
    scripts: ['latin'],
    googleFamily: 'Roboto+Mono:ital,wght@0,400;0,500;0,700;1,400;1,700',
    hasItalic: true,
  },
  {
    name: 'Fira Code',
    stack: "'Fira Code', monospace",
    category: 'mono',
    scripts: ['latin'],
    googleFamily: 'Fira+Code:wght@400;500;600;700',
  },
  {
    name: 'Source Code Pro',
    stack: "'Source Code Pro', monospace",
    category: 'mono',
    scripts: ['latin'],
    googleFamily: 'Source+Code+Pro:ital,wght@0,400;0,600;0,700;1,400;1,700',
    hasItalic: true,
  },
];

export const FONT_CATEGORY_LABELS: Record<FontCategory, string> = {
  devanagari: 'Devanagari & Hindi (देवनागरी)',
  serif: 'Serif & Heritage',
  sans: 'Sans-Serif Modern',
  display: 'Display & Decorative',
  handwriting: 'Handwriting & Script',
  mono: 'Monospace & Code',
};

export function findFontOption(fontName?: string): FontOption | undefined {
  if (!fontName) return undefined;
  const target = fontName.trim().toLowerCase();
  return THEME_FONT_OPTIONS.find((f) => f.name.toLowerCase() === target);
}

export function resolveFontStack(fontName?: string, fallback = "'Plus Jakarta Sans', sans-serif"): string {
  const found = findFontOption(fontName);
  return found ? found.stack : fallback;
}

const loadedGoogleFontKeys = new Set<string>();

export function ensureGoogleFontLoaded(fontName?: string): void {
  if (typeof document === 'undefined' || !fontName) return;
  const opt = findFontOption(fontName);
  if (!opt) return;
  const key = opt.googleFamily;
  if (loadedGoogleFontKeys.has(key)) return;
  const existing = document.querySelector(`link[data-google-font="${key}"]`);
  if (existing) {
    loadedGoogleFontKeys.add(key);
    return;
  }
  loadedGoogleFontKeys.add(key);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${key}&display=swap`;
  link.setAttribute('data-google-font', key);
  document.head.appendChild(link);
}

export function ensureGoogleFontsLoaded(fontNames: Array<string | undefined>): void {
  if (typeof document === 'undefined') return;
  const familiesToLoad: string[] = [];
  for (const name of fontNames) {
    if (!name) continue;
    const opt = findFontOption(name);
    if (!opt) continue;
    const key = opt.googleFamily;
    if (loadedGoogleFontKeys.has(key)) continue;
    if (document.querySelector(`link[data-google-font="${key}"]`)) {
      loadedGoogleFontKeys.add(key);
      continue;
    }
    loadedGoogleFontKeys.add(key);
    familiesToLoad.push(key);
  }
  if (familiesToLoad.length === 0) return;
  // Load in clean batches so URLs stay short and reliable
  const chunkSize = 8;
  for (let i = 0; i < familiesToLoad.length; i += chunkSize) {
    const chunk = familiesToLoad.slice(i, i + chunkSize);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?${chunk.map((f) => `family=${f}`).join('&')}&display=swap`;
    link.setAttribute('data-google-font', chunk.join('|'));
    document.head.appendChild(link);
  }
}

export interface EcommerceMenuPresetSpec {
  id: EcommerceMenuPresetId;
  name: string;
  inspiredBy: string;
  description: string;
  displayFeatures: string[];
  navLayout:
    | 'two_row_centered'
    | 'single_row_minimal'
    | 'search_bar_mega'
    | 'icon_strip'
    | 'centered_logo_split'
    | 'bold_pill_search'
    | 'pastel_ribbon'
    | 'craft_search_first'
    | 'drawer_editorial'
    | 'luxury_gold_emblem'
    | 'athletic_center'
    | 'catalog_drawer'
    | 'department_cta'
    | 'dark_high_contrast'
    | 'split_highlight_cta';
  showIcons: boolean;
  showInlineSearch: boolean;
  uppercaseLinks: boolean;
  highlightCtaLabel?: string;
  recommendedColors?: Partial<ThemeTypographyAndColorConfig>;
  sampleMenuLabels: Array<{label: string; linkType: MenuItemConfig['linkType']; categorySlug?: string}>;
}

export const ECOMMERCE_MENU_PRESETS: EcommerceMenuPresetSpec[] = [
  {
    id: 'sanctum_classic',
    name: '1. Sanctum Classic Centered',
    inspiredBy: 'Heritage Boutique Store',
    description: 'Brand mark & utility left/right row with centered category & icon navigation bar below.',
    displayFeatures: ['Dual-row header', 'Menu icons', 'Dropdown mega-submenus', 'Expandable search'],
    navLayout: 'two_row_centered',
    showIcons: true,
    showInlineSearch: false,
    uppercaseLinks: false,
    sampleMenuLabels: [
      {label: 'Home', linkType: 'home'},
      {label: 'All Offerings', linkType: 'category', categorySlug: 'all'},
      {label: 'Rudraksha', linkType: 'category', categorySlug: 'rudraksha'},
      {label: 'Brass Idols', linkType: 'category', categorySlug: 'brass-idols'},
      {label: 'Track Order', linkType: 'track'},
    ],
  },
  {
    id: 'minimal_single_row',
    name: '2. Minimalist 1-Row Clean',
    inspiredBy: 'Apple / Aesop Clean Retail',
    description: 'Single ultra-clean horizontal bar with Brand wordmark, 5 single-line links, and primary Bag action.',
    displayFeatures: ['Strict single row', 'No clutter icons', 'Underline hover', 'Fastest above-fold'],
    navLayout: 'single_row_minimal',
    showIcons: false,
    showInlineSearch: false,
    uppercaseLinks: false,
    sampleMenuLabels: [
      {label: 'Shop All', linkType: 'category', categorySlug: 'all'},
      {label: 'Rudraksha', linkType: 'category', categorySlug: 'rudraksha'},
      {label: 'Brass', linkType: 'category', categorySlug: 'brass-idols'},
      {label: 'Journal', linkType: 'page'},
      {label: 'About', linkType: 'about'},
    ],
  },
  {
    id: 'amazon_mega_bar',
    name: '3. Marketplace Mega Search',
    inspiredBy: 'Amazon Retail Bar',
    description: 'Always-visible wide search bar inside the main header row plus dark-contrast department strip below.',
    displayFeatures: ['Inline wide search box', 'All-Departments drawer button', 'Track & Account shortcuts'],
    navLayout: 'search_bar_mega',
    showIcons: false,
    showInlineSearch: true,
    uppercaseLinks: false,
    sampleMenuLabels: [
      {label: 'All Departments', linkType: 'category', categorySlug: 'all'},
      {label: 'Rudraksha', linkType: 'category', categorySlug: 'rudraksha'},
      {label: 'Brass Idols', linkType: 'category', categorySlug: 'brass-idols'},
      {label: 'Malas', linkType: 'category', categorySlug: 'sacred-malas'},
      {label: 'Customer Care', linkType: 'contact'},
    ],
  },
  {
    id: 'flipkart_utility',
    name: '4. Utility + Visual Icon Strip',
    inspiredBy: 'Flipkart Marketplace',
    description: 'Prominent inline search + crisp category bar displaying icons prominently beside each category.',
    displayFeatures: ['Inline search bar', 'Prominent category icons', 'Seller/Admin pill shortcut'],
    navLayout: 'icon_strip',
    showIcons: true,
    showInlineSearch: true,
    uppercaseLinks: false,
    sampleMenuLabels: [
      {label: 'Top Offers', linkType: 'category', categorySlug: 'all'},
      {label: 'Rudraksha', linkType: 'category', categorySlug: 'rudraksha'},
      {label: 'Brass Idols', linkType: 'category', categorySlug: 'brass-idols'},
      {label: 'Sacred Malas', linkType: 'category', categorySlug: 'sacred-malas'},
      {label: 'Shivlings', linkType: 'category', categorySlug: 'shivlings-yantras'},
    ],
  },
  {
    id: 'shopify_luxury',
    name: '5. Luxury Centered Logo Split',
    inspiredBy: 'Shopify Prestige / Dawn',
    description: 'Navigation links aligned left, grand centered serif logo in the middle, Account/Search/Bag right.',
    displayFeatures: ['Centered Brand Logo', 'Balanced left-right symmetry', 'Editorial serif emphasis'],
    navLayout: 'centered_logo_split',
    showIcons: false,
    showInlineSearch: false,
    uppercaseLinks: false,
    sampleMenuLabels: [
      {label: 'Home', linkType: 'home'},
      {label: 'Collections', linkType: 'category', categorySlug: 'all'},
      {label: 'Our Craft', linkType: 'about'},
      {label: 'Track Order', linkType: 'track'},
    ],
  },
  {
    id: 'myntra_fashion',
    name: '6. Bold Uppercase Retail',
    inspiredBy: 'Myntra Fashion Studio',
    description: 'Uppercase tracked navigation links beside brand logo + sleek rounded search pill on the right.',
    displayFeatures: ['Bold uppercase links', 'Rounded pill search box', 'Single-row compact height'],
    navLayout: 'bold_pill_search',
    showIcons: false,
    showInlineSearch: true,
    uppercaseLinks: true,
    sampleMenuLabels: [
      {label: 'Rudraksha', linkType: 'category', categorySlug: 'rudraksha'},
      {label: 'Brass', linkType: 'category', categorySlug: 'brass-idols'},
      {label: 'Malas', linkType: 'category', categorySlug: 'sacred-malas'},
      {label: 'Yantras', linkType: 'category', categorySlug: 'shivlings-yantras'},
      {label: 'Track', linkType: 'track'},
    ],
  },
  {
    id: 'nykaa_beauty',
    name: '7. Editorial Category Ribbon',
    inspiredBy: 'Nykaa Beauty & Lifestyle',
    description: 'Top brand & search bar paired with a scrollable fine-divider ribbon of collections and featured pages.',
    displayFeatures: ['Inline search', 'Trending collection ribbon', 'Accent active underline'],
    navLayout: 'pastel_ribbon',
    showIcons: true,
    showInlineSearch: true,
    uppercaseLinks: false,
    sampleMenuLabels: [
      {label: 'Categories', linkType: 'category', categorySlug: 'all'},
      {label: 'Rudraksha', linkType: 'category', categorySlug: 'rudraksha'},
      {label: 'Crystal Shivlings', linkType: 'category', categorySlug: 'shivlings-yantras'},
      {label: 'Advice & Blog', linkType: 'page'},
      {label: 'Track Parcel', linkType: 'track'},
    ],
  },
  {
    id: 'etsy_artisan',
    name: '8. Artisan Marketplace Search-First',
    inspiredBy: 'Etsy Craft Market',
    description: 'Full pill search bar centerpiece between logo and bag, with warm rounded category tabs below.',
    displayFeatures: ['Full-width rounded search', 'Artisan craft categories', 'Icon + label pills'],
    navLayout: 'craft_search_first',
    showIcons: true,
    showInlineSearch: true,
    uppercaseLinks: false,
    sampleMenuLabels: [
      {label: 'All Handmade', linkType: 'category', categorySlug: 'all'},
      {label: 'Nepali Beads', linkType: 'category', categorySlug: 'rudraksha'},
      {label: 'Chola Brass', linkType: 'category', categorySlug: 'brass-idols'},
      {label: 'Japa Malas', linkType: 'category', categorySlug: 'sacred-malas'},
      {label: 'Story', linkType: 'about'},
    ],
  },
  {
    id: 'zara_editorial',
    name: '9. High-Fashion Drawer-First',
    inspiredBy: 'Zara / COS Editorial',
    description: 'Ultra-minimal gallery header featuring Menu Drawer + bold Brand Wordmark + Search & Bag only.',
    displayFeatures: ['Zero horizontal clutter', 'Gallery whitespace', 'Full-height slide drawer'],
    navLayout: 'drawer_editorial',
    showIcons: false,
    showInlineSearch: false,
    uppercaseLinks: true,
    sampleMenuLabels: [
      {label: 'New Editions', linkType: 'category', categorySlug: 'all'},
      {label: 'Rudraksha', linkType: 'category', categorySlug: 'rudraksha'},
      {label: 'Brass Sculptures', linkType: 'category', categorySlug: 'brass-idols'},
      {label: 'Contact', linkType: 'contact'},
    ],
  },
  {
    id: 'tanishq_jewellery',
    name: '10. Heritage Gold Emblem',
    inspiredBy: 'Tanishq / Jewellery Atelier',
    description: 'Royal double hairline border framing a centered gold-trimmed emblem and refined uppercase category links.',
    displayFeatures: ['Gold hairline dividers', 'Centered emblem', 'Trust-forward bar'],
    navLayout: 'luxury_gold_emblem',
    showIcons: true,
    showInlineSearch: false,
    uppercaseLinks: true,
    sampleMenuLabels: [
      {label: 'All Sacred Pieces', linkType: 'category', categorySlug: 'all'},
      {label: 'Rudraksha', linkType: 'category', categorySlug: 'rudraksha'},
      {label: 'Brass Idols', linkType: 'category', categorySlug: 'brass-idols'},
      {label: 'Policies & Lab', linkType: 'policies'},
      {label: 'Track Order', linkType: 'track'},
    ],
  },
  {
    id: 'nike_athletic',
    name: '11. Dynamic Center Links',
    inspiredBy: 'Nike / Allbirds Storefront',
    description: 'Logo pinned left, crisp medium-weight nav links centered directly in row 1, rounded search & bag right.',
    displayFeatures: ['Single-row 3-zone grid', 'Centered links', 'Compact pill search'],
    navLayout: 'athletic_center',
    showIcons: false,
    showInlineSearch: true,
    uppercaseLinks: false,
    sampleMenuLabels: [
      {label: 'Featured', linkType: 'home'},
      {label: 'Rudraksha', linkType: 'category', categorySlug: 'rudraksha'},
      {label: 'Brass', linkType: 'category', categorySlug: 'brass-idols'},
      {label: 'Malas', linkType: 'category', categorySlug: 'sacred-malas'},
      {label: 'Support', linkType: 'contact'},
    ],
  },
  {
    id: 'ikea_catalog',
    name: '12. Catalog Explorer Bar',
    inspiredBy: 'IKEA Home & Living',
    description: 'Blue/accent catalog explorer strip with inline quick-search and prominent track/account utility buttons.',
    displayFeatures: ['Inline wide search', 'Sub-bar quick links', 'Clear Track Order button'],
    navLayout: 'catalog_drawer',
    showIcons: true,
    showInlineSearch: true,
    uppercaseLinks: false,
    sampleMenuLabels: [
      {label: 'Products', linkType: 'category', categorySlug: 'all'},
      {label: 'Rudraksha', linkType: 'category', categorySlug: 'rudraksha'},
      {label: 'Home Altars', linkType: 'category', categorySlug: 'shivlings-yantras'},
      {label: 'Journal', linkType: 'page'},
      {label: 'Track Parcel', linkType: 'track'},
    ],
  },
  {
    id: 'decathlon_sport',
    name: '13. Department + Quick CTA',
    inspiredBy: 'Decathlon Gear Store',
    description: 'All-Products dropdown button beside logo, large central search box, and dedicated Track & Bag actions.',
    displayFeatures: ['All-Catalog quick button', 'Search bar centerpiece', 'Fast utility labels'],
    navLayout: 'department_cta',
    showIcons: true,
    showInlineSearch: true,
    uppercaseLinks: false,
    highlightCtaLabel: 'Browse Catalog',
    sampleMenuLabels: [
      {label: 'Rudraksha', linkType: 'category', categorySlug: 'rudraksha'},
      {label: 'Brass Idols', linkType: 'category', categorySlug: 'brass-idols'},
      {label: 'Malas', linkType: 'category', categorySlug: 'sacred-malas'},
      {label: 'About', linkType: 'about'},
      {label: 'Track', linkType: 'track'},
    ],
  },
  {
    id: 'sephora_bold',
    name: '14. Obsidian Dark Menu Bar',
    inspiredBy: 'Sephora / Luxury Noir',
    description: 'Crisp light top brand bar paired with a sleek full-width dark obsidian navigation & mega-category strip.',
    displayFeatures: ['High-contrast dark nav strip', 'Clean white link typography', 'Inline search'],
    navLayout: 'dark_high_contrast',
    showIcons: false,
    showInlineSearch: true,
    uppercaseLinks: false,
    sampleMenuLabels: [
      {label: 'New', linkType: 'home'},
      {label: 'Shop All', linkType: 'category', categorySlug: 'all'},
      {label: 'Rudraksha', linkType: 'category', categorySlug: 'rudraksha'},
      {label: 'Brass Idols', linkType: 'category', categorySlug: 'brass-idols'},
      {label: 'Sacred Malas', linkType: 'category', categorySlug: 'sacred-malas'},
    ],
  },
  {
    id: 'sticky_split_cta',
    name: '15. Split Nav + Feature CTA Button',
    inspiredBy: 'DTC Modern Brand (Glossier / Beardbrand)',
    description: 'Single clean top bar with 4–5 centered links and a high-intent featured collection CTA button beside the bag.',
    displayFeatures: ['Single-row 3-zone', 'Highlighted CTA button', 'Zero noise mobile & desktop'],
    navLayout: 'split_highlight_cta',
    showIcons: false,
    showInlineSearch: false,
    uppercaseLinks: false,
    highlightCtaLabel: 'Shop Bestsellers',
    sampleMenuLabels: [
      {label: 'Home', linkType: 'home'},
      {label: 'Rudraksha', linkType: 'category', categorySlug: 'rudraksha'},
      {label: 'Brass', linkType: 'category', categorySlug: 'brass-idols'},
      {label: 'Track', linkType: 'track'},
      {label: 'About', linkType: 'about'},
    ],
  },
];

export function getMenuPresetSpec(id?: EcommerceMenuPresetId): EcommerceMenuPresetSpec {
  return (
    ECOMMERCE_MENU_PRESETS.find((p) => p.id === id) || ECOMMERCE_MENU_PRESETS[0]
  );
}

/**
 * Normalize/hydrate homepage sectionOrder from existing categories + default built-in blocks
 * so existing stores seamlessly get drag-and-drop control over every homepage section.
 */
export function buildEffectiveHomepageSections(homepage: HomepageContent): HomepageSectionItem[] {
  const categories = homepage.categories || [];
  const existing = Array.isArray(homepage.sectionOrder) ? homepage.sectionOrder : [];

  if (existing.length > 0) {
    // Ensure any newly created categories with showOnHome !== false appear if not already placed
    const existingCatIds = new Set(
      existing.filter((s) => s.type === 'category_shelf' && s.categoryId).map((s) => s.categoryId),
    );
    const missingCats: HomepageSectionItem[] = categories
      .filter((c) => !existingCatIds.has(c.id))
      .map((c) => ({
        id: `sec-cat-${c.id}`,
        type: 'category_shelf',
        title: `Category Shelf: ${c.name}`,
        enabled: c.showOnHome !== false,
        categoryId: c.id,
      }));
    if (missingCats.length === 0) return existing;
    const storyIdx = existing.findIndex((s) => s.type === 'heritage_story');
    const copy = [...existing];
    if (storyIdx >= 0) {
      copy.splice(storyIdx, 0, ...missingCats);
    } else {
      copy.push(...missingCats);
    }
    return copy;
  }

  return [
    {id: 'sec-hero', type: 'hero_banner', title: 'Hero Collection Banner', enabled: true},
    {id: 'sec-trust', type: 'trust_strip', title: 'Store Trust Promises Strip', enabled: true},
    {id: 'sec-all', type: 'all_catalog', title: 'All Categories Shelf & Split Banners', enabled: true},
    ...categories.map(
      (c: CategoryHighlight): HomepageSectionItem => ({
        id: `sec-cat-${c.id}`,
        type: 'category_shelf',
        title: `Category Shelf: ${c.name}`,
        enabled: c.showOnHome !== false,
        categoryId: c.id,
      }),
    ),
    {id: 'sec-story', type: 'heritage_story', title: 'Heritage & Craftsmanship Story', enabled: true},
    {id: 'sec-google', type: 'google_reviews', title: 'Google Business Reviews Carousel', enabled: true},
    {id: 'sec-testimonials', type: 'testimonials', title: 'Verified Devotee Testimonials', enabled: true},
  ];
}

export function createDefaultElementorWidget(type: ElementorWidgetType): ElementorWidget {
  const id = `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case 'heading':
      return {
        id,
        type,
        title: 'Crafted With Vedic Precision',
        tag: 'h2',
        align: 'left',
        textColor: '#1F1A16',
        fontSizePx: 30,
        paddingPx: 8,
      };
    case 'text':
      return {
        id,
        type,
        text: 'Share your sanctuary story, ritual notes, or product highlight here. You can also embed video shortcodes like [youtube id="..." autoplay="false" controls="true"].',
        align: 'left',
        textColor: '#4A3F35',
        fontSizePx: 15,
        paddingPx: 8,
      };
    case 'image':
      return {
        id,
        type,
        title: 'Sanctum Visual',
        imageUrl: '/src/assets/images/banner_heritage_story_1796473100165.jpg',
        borderRadiusPx: 12,
        paddingPx: 4,
      };
    case 'video':
      return {
        id,
        type,
        title: 'Sacred Craftsmanship Video',
        videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
        videoAutoplay: false,
        videoMuted: false,
        videoLoop: false,
        videoControls: true,
        paddingPx: 4,
      };
    case 'button':
      return {
        id,
        type,
        buttonLabel: 'Explore Sacred Collection',
        buttonCategorySlug: 'all',
        bgColor: '#7A241D',
        textColor: '#FAF7F2',
        align: 'left',
        borderRadiusPx: 8,
        paddingPx: 8,
      };
    case 'product_grid':
      return {
        id,
        type,
        title: 'Featured Products',
        categorySlug: 'all',
        maxProducts: 3,
        paddingPx: 8,
      };
    case 'feature_list':
      return {
        id,
        type,
        title: 'Why Devotees Trust Us',
        text: 'Lab-Certified Botanical Origin\nOptional Gotra Prana-Pratishtha\nInsured Worldwide Dispatch',
        textColor: '#1F1A16',
        bgColor: '#FAF7F2',
        paddingPx: 16,
        borderRadiusPx: 10,
      };
    case 'shortcode':
      return {
        id,
        type,
        title: 'Video Shortcode Block',
        shortcodeText: '[video url="https://www.youtube.com/watch?v=aqz-KE-bpKQ" autoplay="false" controls="true" muted="false" loop="false"]',
        paddingPx: 4,
      };
    case 'divider':
      return {id, type, bgColor: '#E4D9C8', paddingPx: 12};
    case 'spacer':
    default:
      return {id, type: 'spacer', heightPx: 32};
  }
}

export function createDefaultElementorSection(
  columns: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 = 2,
): ElementorSection {
  const widgetColumns: ElementorWidget[][] = [];
  for (let i = 0; i < columns; i++) {
    if (columns === 2) {
      widgetColumns.push(
        i === 0
          ? [createDefaultElementorWidget('heading'), createDefaultElementorWidget('text'), createDefaultElementorWidget('button')]
          : [createDefaultElementorWidget('image')],
      );
    } else if (columns === 1) {
      widgetColumns.push([
        createDefaultElementorWidget('heading'),
        createDefaultElementorWidget('text'),
        createDefaultElementorWidget('button'),
      ]);
    } else {
      widgetColumns.push([
        {
          ...createDefaultElementorWidget('heading'),
          tag: 'h3',
          fontSizePx: columns >= 6 ? 15 : 18,
          text: `Column ${i + 1}`,
          align: 'center',
        },
        {
          ...createDefaultElementorWidget('text'),
          fontSizePx: 12,
          text: 'Edit this column block text or icon.',
          align: 'center',
        },
      ]);
    }
  }
  return {
    id: `el-sec-${Date.now().toString(36)}`,
    title: `Section ${columns} (${columns} Col${columns > 1 ? 's' : ''})`,
    columns,
    bgColor: '#FFFFFF',
    textColor: '#1F1A16',
    paddingY: 36,
    fullWidth: false,
    widgetColumns,
  };
}

export const SOCIAL_PLATFORM_OPTIONS: Array<{value: SocialPlatform; label: string}> = [
  {value: 'instagram', label: 'Instagram'},
  {value: 'facebook', label: 'Facebook'},
  {value: 'youtube', label: 'YouTube'},
  {value: 'whatsapp', label: 'WhatsApp'},
  {value: 'twitter', label: 'X / Twitter'},
  {value: 'linkedin', label: 'LinkedIn'},
  {value: 'pinterest', label: 'Pinterest'},
  {value: 'telegram', label: 'Telegram'},
];

export const DEFAULT_TOP_HEADER_CMS: TopHeaderCmsConfig = {
  enabled: true,
  announcementText: 'Complimentary',
  announcementHighlight: '5 Mukhi Nepali Rudraksha',
  announcementSuffix: 'on prepaid orders',
  showSparkleIcon: true,
  announcementIconKey: 'sparkles',
  showLanguageSelector: true,
  showCurrencySelector: true,
  showAccountLink: true,
  showSellerLink: true,
  showTrackOrderLink: false,
  customUtilityText: '',
  bgColor: '',
  textColor: '',
  highlightColor: '#E8C67A',
};

export const DEFAULT_MULTI_SELLER_CONFIG: MultiSellerConfig = {
  enabled: false,
  marketplaceTitle: 'Verified Artisan & Sanctum Sellers',
  defaultCommissionPercent: 12,
  commissionMode: 'percentage',
  defaultFlatCommissionInr: 0,
  categoryCommissionRates: {},
  allowVendorRegistration: true,
  autoApproveSellers: false,
  requireProductApproval: true,
  sharedCatalogEnabled: true,
  payoutScheduleLabel: 'Weekly Bank / UPI Settlement',
  minWithdrawalAmountInr: 500,
  returnWindowHoldDays: 7,
  taxResponsibility: 'seller',
  enabledPayoutGateways: ['bank_transfer', 'razorpay_route', 'stripe_connect', 'paypal', 'upi'],
  membershipPlans: [
    {
      id: 'plan-free',
      name: 'Free Starter Seller',
      maxProducts: 25,
      maxStorageMb: 250,
      monthlyFeeInr: 0,
      description: 'Standard marketplace access up to 25 SKUs',
    },
    {
      id: 'plan-pro',
      name: 'Pro Artisan Seller',
      maxProducts: 500,
      maxStorageMb: 5000,
      monthlyFeeInr: 999,
      commissionPercentOverride: 8,
      description: 'Reduced 8% commission, 500 SKUs & priority verification badge',
    },
  ],
};

export function createDefaultFooterWidget(type: FooterWidgetType): FooterWidget {
  const id = `fw-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case 'brand_about':
      return {
        id,
        type,
        title: 'About Our Sanctuary',
        text: 'Hand-selected Himalayan Rudraksha beads, lost-wax Chola brass idols, and sacred spiritual artifacts shipped worldwide with Kashi lab verification.',
        iconKey: 'angel',
      };
    case 'links':
      return {
        id,
        type,
        title: 'Quick Links',
        links: [
          {id: 'fl-1', label: 'All Offerings', linkType: 'category', categorySlug: 'all'},
          {id: 'fl-2', label: 'Track Order', linkType: 'track'},
          {id: 'fl-3', label: 'About Us', linkType: 'about'},
          {id: 'fl-4', label: 'Contact Us', linkType: 'contact'},
          {id: 'fl-5', label: 'Policies & Terms', linkType: 'policies'},
        ],
      };
    case 'contact':
      return {
        id,
        type,
        title: 'Concierge & Temple Desk',
        contactPhone: '+91 98765 43210',
        contactEmail: 'orders@advityasanatani.in',
        contactAddress: 'Dashashwamedh Sanctum Lane, Varanasi, UP 221001',
        contactHours: 'Mon–Sat · 9:30 AM – 7:00 PM IST',
      };
    case 'social':
      return {
        id,
        type,
        title: 'Connect With Us',
        text: 'Daily temple darshan updates, lab authenticity guides & seasonal batch releases.',
        socialLinks: [
          {id: 'soc-ig', platform: 'instagram', label: 'Instagram', url: 'https://instagram.com'},
          {id: 'soc-fb', platform: 'facebook', label: 'Facebook', url: 'https://facebook.com'},
          {id: 'soc-yt', platform: 'youtube', label: 'YouTube', url: 'https://youtube.com'},
          {id: 'soc-wa', platform: 'whatsapp', label: 'WhatsApp', url: 'https://whatsapp.com'},
        ],
      };
    case 'newsletter':
      return {
        id,
        type,
        title: 'Sanctum Newsletter',
        text: 'Receive rare Himalayan batch alerts, festival discounts & spiritual insights.',
        newsletterPlaceholder: 'Enter your email address',
        newsletterButtonText: 'Subscribe',
      };
    case 'video':
      return {
        id,
        type,
        title: 'Inside Our Kashi & Kumbakonam Workshops',
        videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
        videoAutoplay: false,
        videoMuted: false,
        videoLoop: false,
        videoControls: true,
      };
    case 'image':
      return {
        id,
        type,
        title: 'Authentic Craftsmanship',
        imageUrl: '/src/assets/images/banner_heritage_story_1796473100165.jpg',
        borderRadiusPx: 10,
      };
    case 'heading':
      return {
        id,
        type,
        title: 'Certified Purity · Delivered Worldwide',
        align: 'left',
        iconKey: 'om',
      };
    case 'text':
      return {
        id,
        type,
        title: 'Sacred Guarantee',
        text: 'Every Rudraksha bead includes a botanical X-ray lab certificate and optional Vedic Prana-Pratishtha in your family Gotra.',
      };
    case 'button':
      return {
        id,
        type,
        buttonLabel: 'Explore Sacred Catalog',
        buttonCategorySlug: 'all',
        iconKey: 'sparkles',
      };
    case 'payment_badges':
      return {
        id,
        type,
        title: 'Trusted Payments & Global Dispatch',
        paymentLabels: ['Razorpay', 'UPI / PhonePe', 'Visa / Mastercard', 'Cash on Delivery', 'Fast & Secure Shipping'],
      };
    case 'shortcode':
    default:
      return {
        id,
        type: 'shortcode',
        title: 'Video / Media Shortcode',
        shortcodeText: '[video url="https://www.youtube.com/watch?v=aqz-KE-bpKQ" autoplay="false" controls="true"]',
      };
  }
}

export function createDefaultFooterRow(columnsCount: 1 | 2 | 3 | 4 | 5 | 6 = 4): FooterRowConfig {
  const columns: FooterWidget[][] = [];
  const defaultSequence: FooterWidgetType[] = [
    'brand_about',
    'links',
    'contact',
    'newsletter',
    'social',
    'payment_badges',
  ];
  for (let i = 0; i < columnsCount; i++) {
    const wt = defaultSequence[i % defaultSequence.length];
    columns.push([createDefaultFooterWidget(wt)]);
  }
  return {
    id: `frow-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    title: `Footer Row (${columnsCount} Columns)`,
    columnsCount,
    borderTop: false,
    paddingY: 36,
    gapPx: 28,
    columns,
  };
}

export const DEFAULT_FOOTER_BUILDER: FooterBuilderConfig = {
  styleId: 1,
  useElementorRows: true,
  customColorsEnabled: false,
  bgColor: '#F3ECE1',
  textColor: '#1F1A16',
  linkColor: '#4A3F35',
  accentColor: '#7A241D',
  borderColor: '#E4D9C8',
  paddingY: 40,
  copyrightText: '',
  rows: [
    {
      id: 'frow-main',
      title: 'Main Directory, Social & Newsletter Row',
      columnsCount: 4,
      borderTop: false,
      paddingY: 36,
      gapPx: 28,
      columns: [
        [createDefaultFooterWidget('brand_about'), createDefaultFooterWidget('social')],
        [createDefaultFooterWidget('links')],
        [createDefaultFooterWidget('contact'), createDefaultFooterWidget('payment_badges')],
        [createDefaultFooterWidget('newsletter')],
      ],
    },
  ],
};

export const DEFAULT_BUTTON_COLORS_CONFIG: ButtonCustomColorsConfig = {
  customColorsEnabled: false,
  addToCart: {
    bgColor: '#7A241D',
    textColor: '#FAF7F2',
    borderColor: '#7A241D',
  },
  buyNow: {
    bgColor: '#FAF7F2',
    textColor: '#1F1A16',
    borderColor: '#CDBEAA',
  },
  checkout: {
    bgColor: '#7A241D',
    textColor: '#FAF7F2',
    borderColor: '#7A241D',
  },
  cart: {
    bgColor: '#FFFFFF',
    textColor: '#1F1A16',
    borderColor: '#E4D9C8',
  },
  primaryCta: {
    bgColor: '#7A241D',
    textColor: '#FAF7F2',
    borderColor: '#7A241D',
  },
};

export const DEFAULT_PRODUCT_PAGE_COLORS_CONFIG: ProductPageColorOverrideConfig = {
  customColorsEnabled: false,
  bgColor: '#FAF7F2',
  surfaceBgColor: '#FFFFFF',
  textColor: '#1F1A16',
  mutedTextColor: '#6B5E52',
  accentColor: '#7A241D',
  borderColor: '#E4D9C8',
};

export const OFFWHITE_EMERALD_GOLD_THEME_PRESET: Partial<ThemeTypographyAndColorConfig> = {
  pageBgColor: '#FAF9F4',
  surfaceBgColor: '#FFFFFF',
  headerBgColor: '#FAF9F4',
  headerTextColor: '#0B4F3A',
  headerAccentColor: '#C8A85C',
  headerBorderColor: '#D6E0DA',
  announcementBgColor: '#063B2B',
  announcementTextColor: '#FAF9F4',
  footerBgColor: '#F3F1E8',
  footerTextColor: '#0B4F3A',
  footerLinkColor: '#0E6B4E',
  primaryAccentColor: '#0B4F3A',
  h1Color: '#063B2B',
  h2Color: '#0B4F3A',
  bodyColor: '#0B4F3A',
  productTitleColor: '#063B2B',
  productTitleHoverColor: '#B58938',
  productCategoryColor: '#246650',
  productExcerptColor: '#2B5B4A',
  productPriceColor: '#063B2B',
  productRegularPriceColor: '#5B8073',
  productDiscountColor: '#9A6F26',
  productBadgeColor: '#9A6F26',
  linkColor: '#0B4F3A',
  linkHoverColor: '#9A6F26',
  mutedTextColor: '#366857',
  cardBorderColor: '#D6E0DA',
  categoryIconColor: '#0B4F3A',
  categoryIconAccentColor: '#C8A85C',
  categoryIconBgColor: '#F4F3EC',
  categoryIconBorderColor: '#C8A85C',
  categoryIconLineColor: '#C8A85C',
  categoryShowcaseEyebrowColor: '#9A6F26',
  categoryShowcaseTitleColor: '#063B2B',
  categoryShowcaseSubtitleColor: '#366857',
  categoryCardBgColor: '#FFFFFF',
  categoryCardTitleColor: '#063B2B',
  categoryCardSubtitleColor: '#366857',
  heroBgColor: '#F4F3EC',
  heroBorderColor: '#D6E0DA',
  heroEyebrowColor: '#9A6F26',
  bannerEyebrowColor: '#DFC178',
  bannerTitleColor: '#FAF9F4',
  bannerSubtitleColor: '#E5EDE9',
  bannerCtaBgColor: '#DFC178',
  bannerCtaTextColor: '#063B2B',
  bannerSplitCtaColor: '#DFC178',
  bannerOverlayScrimColor: '#063B2B',
  storyBannerBgColor: '#FFFFFF',
  storyBannerEyebrowColor: '#9A6F26',
  storyBannerBodyColor: '#0B4F3A',
  primaryBtnBgColor: '#DFC178',
  primaryBtnTextColor: '#063B2B',
  secondaryBtnBgColor: '#FAF9F4',
  secondaryBtnTextColor: '#0B4F3A',
  secondaryBtnBorderColor: '#C8A85C',
  countdownBgColor: '#F4F3EC',
  countdownBorderColor: '#C8A85C',
  countdownTextColor: '#063B2B',
  countdownTimerBoxBgColor: '#FFFFFF',
  countdownTimerNumColor: '#063B2B',
  countdownBannerBgColor: '#063B2B',
  countdownBannerTextColor: '#DFC178',
  trustIconColor: '#9A6F26',
  trustTitleColor: '#063B2B',
  trustSubtitleColor: '#366857',
  inputBgColor: '#FFFFFF',
  inputBorderColor: '#C8D8CF',
  inputTextColor: '#063B2B',
};

export const OFFWHITE_EMERALD_GOLD_FOOTER_COLORS = {
  bgColor: '#F3F1E8',
  textColor: '#0B4F3A',
  linkColor: '#0E6B4E',
  accentColor: '#DFC178',
  borderColor: '#D6E0DA',
};

export const OFFWHITE_EMERALD_GOLD_BUTTON_COLORS: ButtonCustomColorsConfig = {
  customColorsEnabled: true,
  addToCart: {
    bgColor: '#DFC178',
    textColor: '#063B2B',
    borderColor: '#C8A85C',
  },
  buyNow: {
    bgColor: '#0B4F3A',
    textColor: '#FAF9F4',
    borderColor: '#063B2B',
  },
  checkout: {
    bgColor: '#DFC178',
    textColor: '#063B2B',
    borderColor: '#B58938',
  },
  cart: {
    bgColor: '#FAF9F4',
    textColor: '#0B4F3A',
    borderColor: '#C8A85C',
  },
  primaryCta: {
    bgColor: '#DFC178',
    textColor: '#063B2B',
    borderColor: '#C8A85C',
  },
};

export const OFFWHITE_EMERALD_GOLD_PDP_COLORS: ProductPageColorOverrideConfig = {
  customColorsEnabled: true,
  bgColor: '#FAF9F4',
  surfaceBgColor: '#FFFFFF',
  textColor: '#0B4F3A',
  mutedTextColor: '#366857',
  accentColor: '#DFC178',
  borderColor: '#D6E0DA',
};


