export interface FooterArchetypeSpec {
  key: string;
  name: string;
  layoutMode:
    | 'four_column_classic'
    | 'centered_editorial'
    | 'split_newsletter_media'
    | 'asymmetric_brand_grid'
    | 'minimal_hairline'
    | 'mega_directory'
    | 'card_modular'
    | 'full_bleed_hero_cta'
    | 'stacked_bands'
    | 'compact_utility_bar';
  roundedCards: boolean;
  centeredBrand: boolean;
  showTopWaveOrRule: boolean;
  cardElevation: boolean;
}

export interface StylePaletteSpec {
  key: string;
  name: string;
  bgColor: string;
  surfaceBgColor: string;
  textColor: string;
  mutedColor: string;
  linkColor: string;
  accentColor: string;
  borderColor: string;
  isDark: boolean;
}

export interface FooterStylePreset {
  id: number; // 1..100
  code: string;
  name: string;
  archetype: FooterArchetypeSpec;
  palette: StylePaletteSpec;
  bgColor: string;
  surfaceBgColor: string;
  textColor: string;
  mutedColor: string;
  linkColor: string;
  accentColor: string;
  borderColor: string;
  isDark: boolean;
}

export interface ReviewArchetypeSpec {
  key: string;
  name: string;
  displayMode: 'carousel' | 'grid_3' | 'grid_2' | 'masonry' | 'split_spotlight' | 'list_stack';
  headerAlignment: 'split' | 'center' | 'left_scorecard' | 'top_banner';
  cardBorderStyle: 'hairline' | 'shadow_soft' | 'double_gold' | 'borderless_tint' | 'top_accent';
  cardRadius: 'rounded-none' | 'rounded-lg' | 'rounded-2xl' | 'rounded-3xl';
  showSummaryBars: boolean;
  compactCard: boolean;
}

export interface ReviewOrTestimonialStylePreset {
  id: number; // 1..100
  name: string;
  archetype: ReviewArchetypeSpec;
  palette: StylePaletteSpec;
  bgColor: string;
  cardBgColor: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  borderColor: string;
  isDark: boolean;
}

export const DESIGN_PALETTES_10: StylePaletteSpec[] = [
  {
    key: 'sanctum_parchment',
    name: 'Sanctum Parchment',
    bgColor: '#F3ECE1',
    surfaceBgColor: '#FFFFFF',
    textColor: '#1F1A16',
    mutedColor: '#6B5E52',
    linkColor: '#4A3F35',
    accentColor: '#7A241D',
    borderColor: '#E4D9C8',
    isDark: false,
  },
  {
    key: 'temple_espresso',
    name: 'Temple Espresso',
    bgColor: '#1F1A16',
    surfaceBgColor: '#2B241E',
    textColor: '#FAF7F2',
    mutedColor: '#CDBEAA',
    linkColor: '#E4D9C8',
    accentColor: '#E8C67A',
    borderColor: '#3E332B',
    isDark: true,
  },
  {
    key: 'crimson_vermilion',
    name: 'Crimson Vermilion',
    bgColor: '#5B1A15',
    surfaceBgColor: '#70221C',
    textColor: '#FFF8F3',
    mutedColor: '#F3C9B9',
    linkColor: '#FFE8DD',
    accentColor: '#F2D89B',
    borderColor: '#8B352D',
    isDark: true,
  },
  {
    key: 'sovereign_gold',
    name: 'Sovereign Gold',
    bgColor: '#FAF4E6',
    surfaceBgColor: '#FFFDF8',
    textColor: '#241B0E',
    mutedColor: '#7A674B',
    linkColor: '#5C482C',
    accentColor: '#B58938',
    borderColor: '#E5D3AC',
    isDark: false,
  },
  {
    key: 'midnight_obsidian',
    name: 'Midnight Obsidian',
    bgColor: '#111318',
    surfaceBgColor: '#1A1D24',
    textColor: '#F4F5F7',
    mutedColor: '#9CA3AF',
    linkColor: '#D1D5DB',
    accentColor: '#D4AF37',
    borderColor: '#2A2F3A',
    isDark: true,
  },
  {
    key: 'forest_sage',
    name: 'Forest Sage',
    bgColor: '#162820',
    surfaceBgColor: '#1F362C',
    textColor: '#F2F7F4',
    mutedColor: '#B4CEC0',
    linkColor: '#D8EAE0',
    accentColor: '#E0B96D',
    borderColor: '#2D4B3D',
    isDark: true,
  },
  {
    key: 'ivory_alabaster',
    name: 'Ivory Alabaster',
    bgColor: '#FFFFFF',
    surfaceBgColor: '#F8F6F2',
    textColor: '#18181B',
    mutedColor: '#71717A',
    linkColor: '#3F3F46',
    accentColor: '#9A6F26',
    borderColor: '#E4E4E7',
    isDark: false,
  },
  {
    key: 'indigo_twilight',
    name: 'Indigo Twilight',
    bgColor: '#171C33',
    surfaceBgColor: '#202744',
    textColor: '#F5F7FF',
    mutedColor: '#B6C0E4',
    linkColor: '#DCE2FA',
    accentColor: '#F0C76B',
    borderColor: '#30395E',
    isDark: true,
  },
  {
    key: 'rosewood_brass',
    name: 'Rosewood & Brass',
    bgColor: '#F6ECE9',
    surfaceBgColor: '#FFF9F7',
    textColor: '#2E1A18',
    mutedColor: '#7B5A56',
    linkColor: '#5B3A36',
    accentColor: '#9E4738',
    borderColor: '#E6CEC8',
    isDark: false,
  },
  {
    key: 'saffron_sandstone',
    name: 'Saffron Sandstone',
    bgColor: '#F5E7CE',
    surfaceBgColor: '#FFFBF3',
    textColor: '#2A1D11',
    mutedColor: '#785E44',
    linkColor: '#56412D',
    accentColor: '#B45309',
    borderColor: '#DFC59B',
    isDark: false,
  },
];

export const FOOTER_ARCHETYPES_10: FooterArchetypeSpec[] = [
  {
    key: 'four_col_classic',
    name: 'Classic Multi-Column Heritage',
    layoutMode: 'four_column_classic',
    roundedCards: false,
    centeredBrand: false,
    showTopWaveOrRule: true,
    cardElevation: false,
  },
  {
    key: 'centered_editorial',
    name: 'Centered Editorial Crest',
    layoutMode: 'centered_editorial',
    roundedCards: true,
    centeredBrand: true,
    showTopWaveOrRule: true,
    cardElevation: false,
  },
  {
    key: 'split_newsletter_media',
    name: 'Split Newsletter & Media Showcase',
    layoutMode: 'split_newsletter_media',
    roundedCards: true,
    centeredBrand: false,
    showTopWaveOrRule: true,
    cardElevation: true,
  },
  {
    key: 'asymmetric_brand_grid',
    name: 'Asymmetric Brand Story + Links',
    layoutMode: 'asymmetric_brand_grid',
    roundedCards: false,
    centeredBrand: false,
    showTopWaveOrRule: false,
    cardElevation: false,
  },
  {
    key: 'minimal_hairline',
    name: 'Minimal Single-Band Hairline',
    layoutMode: 'minimal_hairline',
    roundedCards: false,
    centeredBrand: false,
    showTopWaveOrRule: true,
    cardElevation: false,
  },
  {
    key: 'mega_directory',
    name: 'Mega Commerce Portal Directory',
    layoutMode: 'mega_directory',
    roundedCards: true,
    centeredBrand: false,
    showTopWaveOrRule: true,
    cardElevation: true,
  },
  {
    key: 'card_modular',
    name: 'Modular Elevated Columns',
    layoutMode: 'card_modular',
    roundedCards: true,
    centeredBrand: false,
    showTopWaveOrRule: false,
    cardElevation: true,
  },
  {
    key: 'full_bleed_hero_cta',
    name: 'Pre-Footer Promo + Structured Grid',
    layoutMode: 'full_bleed_hero_cta',
    roundedCards: true,
    centeredBrand: true,
    showTopWaveOrRule: true,
    cardElevation: true,
  },
  {
    key: 'stacked_bands',
    name: 'Stacked Double-Band Directory',
    layoutMode: 'stacked_bands',
    roundedCards: false,
    centeredBrand: true,
    showTopWaveOrRule: true,
    cardElevation: false,
  },
  {
    key: 'compact_utility',
    name: 'Compact App-Ready Docked Footer',
    layoutMode: 'compact_utility_bar',
    roundedCards: true,
    centeredBrand: false,
    showTopWaveOrRule: true,
    cardElevation: false,
  },
];

export const FOOTER_100_STYLES: FooterStylePreset[] = FOOTER_ARCHETYPES_10.flatMap((arch, aIdx) =>
  DESIGN_PALETTES_10.map((pal, pIdx) => {
    const id = aIdx * 10 + pIdx + 1;
    return {
      id,
      code: `FT-${String(id).padStart(3, '0')}`,
      name: `${String(id).padStart(3, '0')} · ${arch.name} (${pal.name})`,
      archetype: arch,
      palette: pal,
      bgColor: pal.bgColor,
      surfaceBgColor: pal.surfaceBgColor,
      textColor: pal.textColor,
      mutedColor: pal.mutedColor,
      linkColor: pal.linkColor,
      accentColor: pal.accentColor,
      borderColor: pal.borderColor,
      isDark: pal.isDark,
    };
  }),
);

export const GOOGLE_REVIEW_ARCHETYPES_10: ReviewArchetypeSpec[] = [
  {
    key: 'carousel_classic',
    name: 'Verified Carousel Strip',
    displayMode: 'carousel',
    headerAlignment: 'split',
    cardBorderStyle: 'hairline',
    cardRadius: 'rounded-2xl',
    showSummaryBars: false,
    compactCard: false,
  },
  {
    key: 'score_split_grid',
    name: 'Score Breakdown + 3-Col Grid',
    displayMode: 'grid_3',
    headerAlignment: 'left_scorecard',
    cardBorderStyle: 'shadow_soft',
    cardRadius: 'rounded-2xl',
    showSummaryBars: true,
    compactCard: false,
  },
  {
    key: 'centered_bento',
    name: 'Centered Google Badge Trio',
    displayMode: 'grid_3',
    headerAlignment: 'center',
    cardBorderStyle: 'double_gold',
    cardRadius: 'rounded-3xl',
    showSummaryBars: false,
    compactCard: false,
  },
  {
    key: 'dual_spotlight',
    name: '2-Column Wide Review Showcase',
    displayMode: 'grid_2',
    headerAlignment: 'split',
    cardBorderStyle: 'top_accent',
    cardRadius: 'rounded-lg',
    showSummaryBars: false,
    compactCard: false,
  },
  {
    key: 'masonry_wall',
    name: 'Editorial Review Wall',
    displayMode: 'masonry',
    headerAlignment: 'top_banner',
    cardBorderStyle: 'borderless_tint',
    cardRadius: 'rounded-2xl',
    showSummaryBars: true,
    compactCard: false,
  },
  {
    key: 'compact_ribbon',
    name: 'Compact Verified Trust Slider',
    displayMode: 'carousel',
    headerAlignment: 'split',
    cardBorderStyle: 'hairline',
    cardRadius: 'rounded-lg',
    showSummaryBars: false,
    compactCard: true,
  },
  {
    key: 'spotlight_featured',
    name: 'Hero Google Rating + Cards',
    displayMode: 'split_spotlight',
    headerAlignment: 'left_scorecard',
    cardBorderStyle: 'shadow_soft',
    cardRadius: 'rounded-2xl',
    showSummaryBars: true,
    compactCard: false,
  },
  {
    key: 'architectural_sharp',
    name: 'Architectural Sharp Hairline Grid',
    displayMode: 'grid_3',
    headerAlignment: 'split',
    cardBorderStyle: 'hairline',
    cardRadius: 'rounded-none',
    showSummaryBars: false,
    compactCard: false,
  },
  {
    key: 'vertical_verified_feed',
    name: 'Chronological Verified Feed',
    displayMode: 'list_stack',
    headerAlignment: 'left_scorecard',
    cardBorderStyle: 'top_accent',
    cardRadius: 'rounded-lg',
    showSummaryBars: true,
    compactCard: true,
  },
  {
    key: 'temple_banner_carousel',
    name: 'Elevated Banner Header Carousel',
    displayMode: 'carousel',
    headerAlignment: 'top_banner',
    cardBorderStyle: 'double_gold',
    cardRadius: 'rounded-2xl',
    showSummaryBars: false,
    compactCard: false,
  },
];

export const GOOGLE_REVIEW_100_STYLES: ReviewOrTestimonialStylePreset[] =
  GOOGLE_REVIEW_ARCHETYPES_10.flatMap((arch, aIdx) =>
    DESIGN_PALETTES_10.map((pal, pIdx) => {
      const id = aIdx * 10 + pIdx + 1;
      return {
        id,
        name: `${String(id).padStart(3, '0')} · ${arch.name} (${pal.name})`,
        archetype: arch,
        palette: pal,
        bgColor: pal.bgColor,
        cardBgColor: pal.surfaceBgColor,
        textColor: pal.textColor,
        mutedColor: pal.mutedColor,
        accentColor: pal.accentColor,
        borderColor: pal.borderColor,
        isDark: pal.isDark,
      };
    }),
  );

export const TESTIMONIAL_ARCHETYPES_10: ReviewArchetypeSpec[] = [
  {
    key: 'classic_slider',
    name: 'Classic Serif Quote Slider',
    displayMode: 'carousel',
    headerAlignment: 'split',
    cardBorderStyle: 'hairline',
    cardRadius: 'rounded-2xl',
    showSummaryBars: false,
    compactCard: false,
  },
  {
    key: 'trio_editorial',
    name: '3-Column Devotee Stories',
    displayMode: 'grid_3',
    headerAlignment: 'center',
    cardBorderStyle: 'shadow_soft',
    cardRadius: 'rounded-2xl',
    showSummaryBars: false,
    compactCard: false,
  },
  {
    key: 'double_gold_frame',
    name: 'Heirloom Framed Portrait Grid',
    displayMode: 'grid_2',
    headerAlignment: 'center',
    cardBorderStyle: 'double_gold',
    cardRadius: 'rounded-3xl',
    showSummaryBars: false,
    compactCard: false,
  },
  {
    key: 'spotlight_story',
    name: 'Lead Devotee Spotlight Split',
    displayMode: 'split_spotlight',
    headerAlignment: 'left_scorecard',
    cardBorderStyle: 'top_accent',
    cardRadius: 'rounded-2xl',
    showSummaryBars: false,
    compactCard: false,
  },
  {
    key: 'masonry_quotes',
    name: 'Masonry Sanctuary Reflections',
    displayMode: 'masonry',
    headerAlignment: 'split',
    cardBorderStyle: 'borderless_tint',
    cardRadius: 'rounded-2xl',
    showSummaryBars: false,
    compactCard: false,
  },
  {
    key: 'minimal_mono_quotes',
    name: 'Sharp Minimalist Hairline',
    displayMode: 'grid_3',
    headerAlignment: 'split',
    cardBorderStyle: 'hairline',
    cardRadius: 'rounded-none',
    showSummaryBars: false,
    compactCard: false,
  },
  {
    key: 'compact_slider',
    name: 'Compact Endorsement Strip',
    displayMode: 'carousel',
    headerAlignment: 'center',
    cardBorderStyle: 'top_accent',
    cardRadius: 'rounded-lg',
    showSummaryBars: false,
    compactCard: true,
  },
  {
    key: 'chronicle_stack',
    name: 'Chronicle Verified List',
    displayMode: 'list_stack',
    headerAlignment: 'left_scorecard',
    cardBorderStyle: 'hairline',
    cardRadius: 'rounded-lg',
    showSummaryBars: false,
    compactCard: true,
  },
  {
    key: 'banner_carousel',
    name: 'Top-Crest Carousel Showcase',
    displayMode: 'carousel',
    headerAlignment: 'top_banner',
    cardBorderStyle: 'shadow_soft',
    cardRadius: 'rounded-2xl',
    showSummaryBars: false,
    compactCard: false,
  },
  {
    key: 'wide_paired_cards',
    name: 'Wide 2-Up Luxury Cards',
    displayMode: 'grid_2',
    headerAlignment: 'split',
    cardBorderStyle: 'double_gold',
    cardRadius: 'rounded-2xl',
    showSummaryBars: false,
    compactCard: false,
  },
];

export const TESTIMONIAL_100_STYLES: ReviewOrTestimonialStylePreset[] =
  TESTIMONIAL_ARCHETYPES_10.flatMap((arch, aIdx) =>
    DESIGN_PALETTES_10.map((pal, pIdx) => {
      const id = aIdx * 10 + pIdx + 1;
      return {
        id,
        name: `${String(id).padStart(3, '0')} · ${arch.name} (${pal.name})`,
        archetype: arch,
        palette: pal,
        bgColor: pal.bgColor,
        cardBgColor: pal.surfaceBgColor,
        textColor: pal.textColor,
        mutedColor: pal.mutedColor,
        accentColor: pal.accentColor,
        borderColor: pal.borderColor,
        isDark: pal.isDark,
      };
    }),
  );

export function getFooterStylePreset(styleId?: number): FooterStylePreset {
  const num = Number(styleId || 1);
  return FOOTER_100_STYLES.find((s) => s.id === num) || FOOTER_100_STYLES[0];
}

export function getGoogleReviewStylePreset(styleId?: number): ReviewOrTestimonialStylePreset {
  const num = Number(styleId || 1);
  return GOOGLE_REVIEW_100_STYLES.find((s) => s.id === num) || GOOGLE_REVIEW_100_STYLES[0];
}

export function getTestimonialStylePreset(styleId?: number): ReviewOrTestimonialStylePreset {
  const num = Number(styleId || 1);
  return TESTIMONIAL_100_STYLES.find((s) => s.id === num) || TESTIMONIAL_100_STYLES[0];
}

export interface MenuArchetypeSpec {
  key: string;
  name: string;
  linkShape:
    | 'underline'
    | 'pill'
    | 'segmented'
    | 'floating_tab'
    | 'solid_band'
    | 'editorial_hairline'
    | 'bracket'
    | 'icon_badge'
    | 'double_rule'
    | 'cta_pill';
  uppercase: boolean;
  denseSpacing: boolean;
  showDividers: boolean;
  barShadow: boolean;
  roundedBar: boolean;
}

export interface MenuStylePreset {
  id: number; // 1..100
  code: string;
  name: string;
  archetype: MenuArchetypeSpec;
  palette: StylePaletteSpec;
  barBgColor: string;
  textColor: string;
  activeTextColor: string;
  activeBgColor: string;
  accentColor: string;
  borderColor: string;
  isDark: boolean;
}

export const MENU_ARCHETYPES_10: MenuArchetypeSpec[] = [
  {
    key: 'underline_classic',
    name: 'Classic Underline Bar',
    linkShape: 'underline',
    uppercase: false,
    denseSpacing: false,
    showDividers: false,
    barShadow: false,
    roundedBar: false,
  },
  {
    key: 'capsule_tabs',
    name: 'Capsule Active Pills',
    linkShape: 'pill',
    uppercase: false,
    denseSpacing: false,
    showDividers: false,
    barShadow: false,
    roundedBar: false,
  },
  {
    key: 'segmented_hairline',
    name: 'Hairline Segmented Nav',
    linkShape: 'segmented',
    uppercase: true,
    denseSpacing: true,
    showDividers: true,
    barShadow: false,
    roundedBar: false,
  },
  {
    key: 'floating_ribbon',
    name: 'Floating Soft Ribbon',
    linkShape: 'floating_tab',
    uppercase: false,
    denseSpacing: false,
    showDividers: false,
    barShadow: true,
    roundedBar: true,
  },
  {
    key: 'solid_contrast_band',
    name: 'Executive Contrast Strip',
    linkShape: 'solid_band',
    uppercase: true,
    denseSpacing: false,
    showDividers: false,
    barShadow: true,
    roundedBar: false,
  },
  {
    key: 'editorial_hairline',
    name: 'Minimal Editorial Line',
    linkShape: 'editorial_hairline',
    uppercase: true,
    denseSpacing: false,
    showDividers: false,
    barShadow: false,
    roundedBar: false,
  },
  {
    key: 'bracket_highlight',
    name: 'Corner Bracket Highlight',
    linkShape: 'bracket',
    uppercase: false,
    denseSpacing: false,
    showDividers: false,
    barShadow: false,
    roundedBar: false,
  },
  {
    key: 'icon_badge',
    name: 'Icon + Label Chip Bar',
    linkShape: 'icon_badge',
    uppercase: false,
    denseSpacing: true,
    showDividers: false,
    barShadow: false,
    roundedBar: true,
  },
  {
    key: 'double_rule',
    name: 'Double-Rule Atelier Frame',
    linkShape: 'double_rule',
    uppercase: true,
    denseSpacing: false,
    showDividers: true,
    barShadow: false,
    roundedBar: false,
  },
  {
    key: 'cta_pill_bar',
    name: 'Modern Action Pill Strip',
    linkShape: 'cta_pill',
    uppercase: false,
    denseSpacing: false,
    showDividers: false,
    barShadow: true,
    roundedBar: true,
  },
];

export const MENU_STYLES_100: MenuStylePreset[] = MENU_ARCHETYPES_10.flatMap((arch, aIdx) =>
  DESIGN_PALETTES_10.map((pal, pIdx) => {
    const id = aIdx * 10 + pIdx + 1;
    const isSolidDarkBar = pal.isDark;
    return {
      id,
      code: `MN-${String(id).padStart(3, '0')}`,
      name: `${String(id).padStart(3, '0')} · ${arch.name} (${pal.name})`,
      archetype: arch,
      palette: pal,
      barBgColor: pal.bgColor,
      textColor: pal.textColor,
      activeTextColor: isSolidDarkBar ? pal.accentColor : '#FFFFFF',
      activeBgColor: isSolidDarkBar ? pal.surfaceBgColor : pal.accentColor,
      accentColor: pal.accentColor,
      borderColor: pal.borderColor,
      isDark: pal.isDark,
    };
  }),
);

export function getMenuStylePreset(styleId?: number): MenuStylePreset {
  const num = Number(styleId || 1);
  return MENU_STYLES_100.find((s) => s.id === num) || MENU_STYLES_100[0];
}

export interface SideMenuArchetypeSpec {
  key: string;
  name: string;
  layoutMode:
    | 'classic_rail'
    | 'pill_dock'
    | 'accent_spine'
    | 'floating_card'
    | 'segmented_directory'
    | 'clean_saas'
    | 'compact_icon_col'
    | 'atelier_frame'
    | 'split_header_dock'
    | 'executive_ribbon';
  itemRadius: 'rounded-none' | 'rounded-md' | 'rounded-xl' | 'rounded-full';
  showLeftIndicatorBar: boolean;
  dividedRows: boolean;
  floatingCard: boolean;
  defaultWidthPx: number;
}

export interface SideMenuStylePreset {
  id: number; // 1..100
  code: string;
  name: string;
  archetype: SideMenuArchetypeSpec;
  palette: StylePaletteSpec;
  bgColor: string;
  surfaceBgColor: string;
  textColor: string;
  mutedColor: string;
  activeBgColor: string;
  activeTextColor: string;
  accentColor: string;
  borderColor: string;
  isDark: boolean;
}

export const SIDE_MENU_ARCHETYPES_10: SideMenuArchetypeSpec[] = [
  {
    key: 'classic_rail',
    name: 'Heritage Classic Sidebar',
    layoutMode: 'classic_rail',
    itemRadius: 'rounded-md',
    showLeftIndicatorBar: true,
    dividedRows: false,
    floatingCard: false,
    defaultWidthPx: 264,
  },
  {
    key: 'pill_dock',
    name: 'Modern Capsule Pill Rail',
    layoutMode: 'pill_dock',
    itemRadius: 'rounded-full',
    showLeftIndicatorBar: false,
    dividedRows: false,
    floatingCard: false,
    defaultWidthPx: 268,
  },
  {
    key: 'accent_spine',
    name: 'Left Accent Spine Dock',
    layoutMode: 'accent_spine',
    itemRadius: 'rounded-md',
    showLeftIndicatorBar: true,
    dividedRows: true,
    floatingCard: false,
    defaultWidthPx: 272,
  },
  {
    key: 'floating_card',
    name: 'Floating Elevated Dock Card',
    layoutMode: 'floating_card',
    itemRadius: 'rounded-xl',
    showLeftIndicatorBar: false,
    dividedRows: false,
    floatingCard: true,
    defaultWidthPx: 276,
  },
  {
    key: 'segmented_directory',
    name: 'Architectural Sharp Directory',
    layoutMode: 'segmented_directory',
    itemRadius: 'rounded-none',
    showLeftIndicatorBar: true,
    dividedRows: true,
    floatingCard: false,
    defaultWidthPx: 264,
  },
  {
    key: 'clean_saas',
    name: 'Clean Minimal Catalog Rail',
    layoutMode: 'clean_saas',
    itemRadius: 'rounded-md',
    showLeftIndicatorBar: false,
    dividedRows: false,
    floatingCard: false,
    defaultWidthPx: 256,
  },
  {
    key: 'compact_icon_col',
    name: 'Compact Icon-First Rail',
    layoutMode: 'compact_icon_col',
    itemRadius: 'rounded-xl',
    showLeftIndicatorBar: false,
    dividedRows: false,
    floatingCard: true,
    defaultWidthPx: 240,
  },
  {
    key: 'atelier_frame',
    name: 'Atelier Double-Frame Menu',
    layoutMode: 'atelier_frame',
    itemRadius: 'rounded-md',
    showLeftIndicatorBar: true,
    dividedRows: true,
    floatingCard: true,
    defaultWidthPx: 276,
  },
  {
    key: 'split_header_dock',
    name: 'Contrast Brand-Header Sidebar',
    layoutMode: 'split_header_dock',
    itemRadius: 'rounded-md',
    showLeftIndicatorBar: true,
    dividedRows: false,
    floatingCard: false,
    defaultWidthPx: 268,
  },
  {
    key: 'executive_ribbon',
    name: 'Executive Commerce Panel',
    layoutMode: 'executive_ribbon',
    itemRadius: 'rounded-xl',
    showLeftIndicatorBar: true,
    dividedRows: true,
    floatingCard: false,
    defaultWidthPx: 280,
  },
];

export const SIDE_MENU_STYLES_100: SideMenuStylePreset[] = SIDE_MENU_ARCHETYPES_10.flatMap(
  (arch, aIdx) =>
    DESIGN_PALETTES_10.map((pal, pIdx) => {
      const id = aIdx * 10 + pIdx + 1;
      return {
        id,
        code: `SM-${String(id).padStart(3, '0')}`,
        name: `${String(id).padStart(3, '0')} · ${arch.name} (${pal.name})`,
        archetype: arch,
        palette: pal,
        bgColor: pal.bgColor,
        surfaceBgColor: pal.surfaceBgColor,
        textColor: pal.textColor,
        mutedColor: pal.mutedColor,
        activeBgColor: pal.accentColor,
        activeTextColor: pal.isDark ? '#141210' : '#FFFFFF',
        accentColor: pal.accentColor,
        borderColor: pal.borderColor,
        isDark: pal.isDark,
      };
    }),
);

export function getSideMenuStylePreset(styleId?: number): SideMenuStylePreset {
  const num = Number(styleId || 1);
  return SIDE_MENU_STYLES_100.find((s) => s.id === num) || SIDE_MENU_STYLES_100[0];
}
