import type {
  ElementorSection,
  ElementorWidget,
  ProductSizeChart,
  SizeChartPresetKey,
} from './storeTypes.ts';

export interface DesignColorPalette10 {
  key: string;
  name: string;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
  border: string;
  isDark?: boolean;
}

export const COMMERCE_PALETTES_10: DesignColorPalette10[] = [
  {
    key: 'sanctum_crimson',
    name: 'Sanctum Crimson',
    bg: '#FAF7F2',
    surface: '#FFFFFF',
    text: '#1F1A16',
    muted: '#6B5E52',
    accent: '#7A241D',
    accentText: '#FAF7F2',
    border: '#E4D9C8',
  },
  {
    key: 'royal_saffron',
    name: 'Royal Saffron & Gold',
    bg: '#FFFBF2',
    surface: '#FFFFFF',
    text: '#22170B',
    muted: '#6D5435',
    accent: '#B45309',
    accentText: '#FFFFFF',
    border: '#F2D69E',
  },
  {
    key: 'obsidian_gold',
    name: 'Obsidian Luxe',
    bg: '#11100F',
    surface: '#1C1917',
    text: '#FAF7F2',
    muted: '#CDBEAA',
    accent: '#D4AF37',
    accentText: '#141210',
    border: '#3A3229',
    isDark: true,
  },
  {
    key: 'emerald_ayurveda',
    name: 'Emerald Sanctuary',
    bg: '#F3F8F4',
    surface: '#FFFFFF',
    text: '#122619',
    muted: '#4C6B57',
    accent: '#15803D',
    accentText: '#FFFFFF',
    border: '#C4DEC9',
  },
  {
    key: 'cobalt_atelier',
    name: 'Cobalt Atelier',
    bg: '#F4F7FB',
    surface: '#FFFFFF',
    text: '#0F172A',
    muted: '#475569',
    accent: '#1D4ED8',
    accentText: '#FFFFFF',
    border: '#CBD5E1',
  },
  {
    key: 'ivory_editorial',
    name: 'Ivory Minimalist',
    bg: '#FFFFFF',
    surface: '#F8F8F7',
    text: '#111111',
    muted: '#666666',
    accent: '#111111',
    accentText: '#FFFFFF',
    border: '#E5E5E5',
  },
  {
    key: 'plum_mystic',
    name: 'Mystic Plum',
    bg: '#FAF5FA',
    surface: '#FFFFFF',
    text: '#2A122E',
    muted: '#6E4C73',
    accent: '#7E22CE',
    accentText: '#FFFFFF',
    border: '#E5CEF0',
  },
  {
    key: 'terracotta_earth',
    name: 'Terracotta Clay',
    bg: '#FCF6F1',
    surface: '#FFFFFF',
    text: '#2B1810',
    muted: '#7B5A49',
    accent: '#C2410C',
    accentText: '#FFFFFF',
    border: '#ECCCB8',
  },
  {
    key: 'teal_clinical',
    name: 'Clinical Aqua',
    bg: '#F2FAFA',
    surface: '#FFFFFF',
    text: '#0E292B',
    muted: '#436B6E',
    accent: '#0F766E',
    accentText: '#FFFFFF',
    border: '#BCE0DF',
  },
  {
    key: 'midnight_indigo',
    name: 'Midnight Velvet',
    bg: '#0E1320',
    surface: '#171E30',
    text: '#F8FAFC',
    muted: '#CBD5E1',
    accent: '#F59E0B',
    accentText: '#0F172A',
    border: '#2A3550',
    isDark: true,
  },
];

// =========================================================================
// 1. SIZE CHART PRESET TEMPLATES (Shoes, Shirt, T-Shirt, Kurta, Ring/Mala, Custom)
// =========================================================================
export const SIZE_CHART_PRESETS: Record<
  SizeChartPresetKey,
  {
    label: string;
    title: string;
    unitNote: string;
    columns: string[];
    rows: string[][];
    defaultOptionName: string;
  }
> = {
  shoes: {
    label: 'Footwear / Shoes',
    title: 'Shoes & Footwear Size Chart (UK / India / US / EU / cm)',
    unitNote: 'Measure heel to longest toe standing flat. Choose +0.5 size for wide feet.',
    defaultOptionName: 'Shoe Size',
    columns: ['UK / India', 'US Men', 'US Women', 'EU', 'Foot Length (cm)'],
    rows: [
      ['5', '6', '7.5', '39', '24.1 cm'],
      ['6', '7', '8.5', '40', '24.9 cm'],
      ['7', '8', '9.5', '41', '25.8 cm'],
      ['8', '9', '10.5', '42', '26.6 cm'],
      ['9', '10', '11.5', '43', '27.5 cm'],
      ['10', '11', '12.5', '44', '28.3 cm'],
      ['11', '12', '13.5', '45', '29.2 cm'],
    ],
  },
  shirt: {
    label: 'Formal / Casual Shirt',
    title: 'Tailored Shirt Size Guide (Inches & Collar)',
    unitNote: 'Garment measurements in inches. Allow 0.5" manufacturing tolerance.',
    defaultOptionName: 'Size',
    columns: ['Size', 'Chest (in)', 'Shoulder (in)', 'Collar (in)', 'Sleeve (in)', 'Length (in)'],
    rows: [
      ['S / 38', '40.0"', '17.2"', '15.0"', '24.5"', '28.5"'],
      ['M / 40', '42.0"', '18.0"', '15.5"', '25.0"', '29.5"'],
      ['L / 42', '44.0"', '18.8"', '16.0"', '25.5"', '30.5"'],
      ['XL / 44', '46.5"', '19.5"', '16.5"', '26.0"', '31.0"'],
      ['XXL / 46', '49.0"', '20.2"', '17.0"', '26.5"', '31.5"'],
    ],
  },
  tshirt: {
    label: 'T-Shirt & Active Tee',
    title: 'T-Shirt Fit & Chest Measurement Chart',
    unitNote: 'Unisex regular fit chest circumference and body length in inches.',
    defaultOptionName: 'Size',
    columns: ['Size', 'Chest (in)', 'Shoulder (in)', 'Length (in)', 'Fit Guidance'],
    rows: [
      ['XS', '36"', '16.0"', '26.0"', 'Slim / Petite Fit'],
      ['S', '38"', '16.8"', '27.0"', 'Regular S'],
      ['M', '40"', '17.5"', '28.0"', 'Regular M'],
      ['L', '42"', '18.3"', '29.0"', 'Regular L'],
      ['XL', '44"', '19.0"', '30.0"', 'Relaxed XL'],
      ['XXL', '47"', '19.8"', '31.0"', 'Relaxed XXL'],
    ],
  },
  kurta_ethnic: {
    label: 'Kurta / Ethnic Wear',
    title: 'Traditional Kurta & Robe Size Chart',
    unitNote: 'Traditional loose comfort cut across chest and shoulder.',
    defaultOptionName: 'Size',
    columns: ['Tag Size', 'Chest (in)', 'Kurta Length (in)', 'Waist Bottom (in)', 'Height Range'],
    rows: [
      ['S (36)', '40"', '40"', '28–30"', '5\'3" – 5\'6"'],
      ['M (38)', '42"', '41"', '31–33"', '5\'6" – 5\'9"'],
      ['L (40)', '44"', '42"', '34–36"', '5\'9" – 5\'11"'],
      ['XL (42)', '46"', '43"', '37–39"', '5\'11" – 6\'1"'],
      ['XXL (44)', '49"', '44"', '40–42"', '6\'0" – 6\'3"'],
    ],
  },
  ring_mala: {
    label: 'Ring / Mala / Bead Size',
    title: 'Sacred Bead, Bracelet & Ring Size Chart',
    unitNote: 'Bead diameter in millimeters and bracelet wrist fit in inches/cm.',
    defaultOptionName: 'Size / Grade',
    columns: ['Option', 'Diameter (mm)', 'Wrist / Circumference', 'Recommended Wear'],
    rows: [
      ['Small (6 mm)', '6 mm', '6.5 in / 16.5 cm', 'Delicate Japa / Slim Wrist'],
      ['Medium (8 mm)', '8 mm', '7.2 in / 18.3 cm', 'Everyday Mala / Standard Wrist'],
      ['Large (10 mm)', '10 mm', '7.8 in / 19.8 cm', 'Statement Beads / Broad Wrist'],
      ['Collector (14+ mm)', '14–22 mm', 'Custom Pendant / Altar', 'Siddha / Single Pendant'],
    ],
  },
  custom: {
    label: 'Custom Size Table',
    title: 'Custom Product Size Guide',
    unitNote: 'All dimensions verified before packaging.',
    defaultOptionName: 'Size',
    columns: ['Size', 'Width', 'Height / Length', 'Weight / Note'],
    rows: [
      ['Standard', '10 cm', '14 cm', 'Balanced Desk Fit'],
      ['Large', '15 cm', '21 cm', 'Primary Temple / Statement'],
    ],
  },
};

export function createSizeChartFromPreset(
  presetKey: SizeChartPresetKey,
  linkedOptionName?: string,
): ProductSizeChart {
  const tpl = SIZE_CHART_PRESETS[presetKey] || SIZE_CHART_PRESETS.custom;
  return {
    enabled: true,
    title: tpl.title,
    presetKey,
    unitNote: tpl.unitNote,
    columns: [...tpl.columns],
    rows: tpl.rows.map((r) => [...r]),
    linkedOptionName: linkedOptionName ?? tpl.defaultOptionName,
  };
}

// =========================================================================
// 2. 100 AJAX SEARCH STYLES
// =========================================================================
export interface AjaxSearchArchetype {
  key: string;
  name: string;
  shapeClass: string;
  dropdownLayout: 'list' | 'grid_cards' | 'compact_rows' | 'split_featured';
  showCategoryFilterPill: boolean;
  showQuickAdd: boolean;
  triggerLabelMode: 'icon_and_text' | 'pill_input' | 'icon_only';
}

export const AJAX_SEARCH_ARCHETYPES_10: AjaxSearchArchetype[] = [
  {key: 'capsule_live', name: 'Capsule Live Dropdown', shapeClass: 'rounded-full', dropdownLayout: 'list', showCategoryFilterPill: true, showQuickAdd: true, triggerLabelMode: 'pill_input'},
  {key: 'editorial_rule', name: 'Editorial Border Rule', shapeClass: 'rounded-none', dropdownLayout: 'split_featured', showCategoryFilterPill: false, showQuickAdd: true, triggerLabelMode: 'icon_and_text'},
  {key: 'mega_grid', name: 'Mega Visual Grid', shapeClass: 'rounded-xl', dropdownLayout: 'grid_cards', showCategoryFilterPill: true, showQuickAdd: true, triggerLabelMode: 'pill_input'},
  {key: 'compact_chip', name: 'Compact Catalog Chip', shapeClass: 'rounded-md', dropdownLayout: 'compact_rows', showCategoryFilterPill: false, showQuickAdd: false, triggerLabelMode: 'icon_and_text'},
  {key: 'glass_panel', name: 'Frosted Command Panel', shapeClass: 'rounded-2xl', dropdownLayout: 'list', showCategoryFilterPill: true, showQuickAdd: true, triggerLabelMode: 'icon_and_text'},
  {key: 'spotlight_card', name: 'Spotlight Dual Column', shapeClass: 'rounded-lg', dropdownLayout: 'split_featured', showCategoryFilterPill: true, showQuickAdd: true, triggerLabelMode: 'pill_input'},
  {key: 'minimal_trigger', name: 'Minimalist Louvre Search', shapeClass: 'rounded-md', dropdownLayout: 'compact_rows', showCategoryFilterPill: false, showQuickAdd: false, triggerLabelMode: 'icon_only'},
  {key: 'brutalist_frame', name: 'Framed Crisp Box', shapeClass: 'rounded-sm', dropdownLayout: 'grid_cards', showCategoryFilterPill: true, showQuickAdd: true, triggerLabelMode: 'pill_input'},
  {key: 'soft_pill', name: 'Soft Cushion Instant', shapeClass: 'rounded-2xl', dropdownLayout: 'list', showCategoryFilterPill: true, showQuickAdd: false, triggerLabelMode: 'pill_input'},
  {key: 'atelier_drawer', name: 'Atelier Top Bar', shapeClass: 'rounded-lg', dropdownLayout: 'split_featured', showCategoryFilterPill: true, showQuickAdd: true, triggerLabelMode: 'icon_and_text'},
];

export interface AjaxSearchStylePreset {
  id: number;
  code: string;
  name: string;
  archetype: AjaxSearchArchetype;
  palette: DesignColorPalette10;
}

export const AJAX_SEARCH_100_STYLES: AjaxSearchStylePreset[] = AJAX_SEARCH_ARCHETYPES_10.flatMap(
  (arch, aIdx) =>
    COMMERCE_PALETTES_10.map((pal, pIdx) => {
      const id = aIdx * 10 + pIdx + 1;
      return {
        id,
        code: `AS-${String(id).padStart(3, '0')}`,
        name: `${arch.name} · ${pal.name}`,
        archetype: arch,
        palette: pal,
      };
    }),
);

export function getAjaxSearchStylePreset(id?: number): AjaxSearchStylePreset {
  const num = Number(id || 1);
  return AJAX_SEARCH_100_STYLES.find((s) => s.id === num) || AJAX_SEARCH_100_STYLES[0];
}

// =========================================================================
// 3. 100 CART WIDGET & DRAWER STYLES
// =========================================================================
export interface CartWidgetArchetype {
  key: string;
  name: string;
  buttonShape: string;
  showTextLabel: boolean;
  showBadgeSubtotal: boolean;
  drawerSide: 'left' | 'right';
  drawerCardStyle: 'bordered' | 'minimal' | 'elevated' | 'compact';
}

export const CART_WIDGET_ARCHETYPES_10: CartWidgetArchetype[] = [
  {key: 'classic_badge', name: 'Classic Bag + Count Badge', buttonShape: 'rounded-md', showTextLabel: false, showBadgeSubtotal: false, drawerSide: 'left', drawerCardStyle: 'bordered'},
  {key: 'pill_subtotal', name: 'Pill Bag + Live Price', buttonShape: 'rounded-full', showTextLabel: true, showBadgeSubtotal: true, drawerSide: 'right', drawerCardStyle: 'elevated'},
  {key: 'atelier_square', name: 'Square Editorial Bag', buttonShape: 'rounded-none', showTextLabel: true, showBadgeSubtotal: false, drawerSide: 'right', drawerCardStyle: 'minimal'},
  {key: 'soft_capsule', name: 'Soft Cushion Drawer', buttonShape: 'rounded-xl', showTextLabel: false, showBadgeSubtotal: false, drawerSide: 'right', drawerCardStyle: 'bordered'},
  {key: 'compact_mini', name: 'Compact Inline Cart', buttonShape: 'rounded-md', showTextLabel: true, showBadgeSubtotal: false, drawerSide: 'left', drawerCardStyle: 'compact'},
  {key: 'split_chip', name: 'Dual-Tone Split Counter', buttonShape: 'rounded-lg', showTextLabel: true, showBadgeSubtotal: true, drawerSide: 'right', drawerCardStyle: 'elevated'},
  {key: 'brutalist_tag', name: 'Crisp Frame Cart', buttonShape: 'rounded-sm', showTextLabel: true, showBadgeSubtotal: false, drawerSide: 'left', drawerCardStyle: 'bordered'},
  {key: 'floating_bubble', name: 'Floating Bubble Bag', buttonShape: 'rounded-full', showTextLabel: false, showBadgeSubtotal: true, drawerSide: 'right', drawerCardStyle: 'elevated'},
  {key: 'minimal_dot', name: 'Minimalist Dot Counter', buttonShape: 'rounded-lg', showTextLabel: false, showBadgeSubtotal: false, drawerSide: 'right', drawerCardStyle: 'minimal'},
  {key: 'sanctum_ribbon', name: 'Showcase Ribbon Drawer', buttonShape: 'rounded-xl', showTextLabel: true, showBadgeSubtotal: true, drawerSide: 'left', drawerCardStyle: 'bordered'},
];

export interface CartWidgetStylePreset {
  id: number;
  code: string;
  name: string;
  archetype: CartWidgetArchetype;
  palette: DesignColorPalette10;
}

export const CART_WIDGET_100_STYLES: CartWidgetStylePreset[] = CART_WIDGET_ARCHETYPES_10.flatMap(
  (arch, aIdx) =>
    COMMERCE_PALETTES_10.map((pal, pIdx) => {
      const id = aIdx * 10 + pIdx + 1;
      return {
        id,
        code: `CW-${String(id).padStart(3, '0')}`,
        name: `${arch.name} · ${pal.name}`,
        archetype: arch,
        palette: pal,
      };
    }),
);

export function getCartWidgetStylePreset(id?: number): CartWidgetStylePreset {
  const num = Number(id || 1);
  return CART_WIDGET_100_STYLES.find((s) => s.id === num) || CART_WIDGET_100_STYLES[0];
}

// =========================================================================
// 4. 200 GLOBAL BUTTON STYLES (20 Archetypes × 10 Palettes)
// =========================================================================
export interface ButtonArchetype {
  key: string;
  name: string;
  radiusPx: number;
  fontWeight: number;
  uppercase: boolean;
  letterSpacing: string;
  shadowCss: string;
  borderMode: 'solid' | 'double' | 'none' | 'offset';
}

export const BUTTON_ARCHETYPES_20: ButtonArchetype[] = [
  {key: 'crisp_modern', name: 'Crisp Classic', radiusPx: 6, fontWeight: 600, uppercase: false, letterSpacing: '0em', shadowCss: '0 2px 6px rgba(0,0,0,0.08)', borderMode: 'none'},
  {key: 'pill_smooth', name: 'Full Pill Capsule', radiusPx: 999, fontWeight: 600, uppercase: false, letterSpacing: '0.01em', shadowCss: '0 4px 12px rgba(0,0,0,0.12)', borderMode: 'none'},
  {key: 'editorial_sharp', name: 'Sharp Architectural', radiusPx: 0, fontWeight: 700, uppercase: true, letterSpacing: '0.08em', shadowCss: 'none', borderMode: 'solid'},
  {key: 'cushion_soft', name: 'Soft Cushion', radiusPx: 14, fontWeight: 600, uppercase: false, letterSpacing: '0em', shadowCss: '0 6px 18px rgba(0,0,0,0.10)', borderMode: 'none'},
  {key: 'offset_shadow', name: 'Offset Print Shadow', radiusPx: 4, fontWeight: 700, uppercase: false, letterSpacing: '0.01em', shadowCss: '3px 3px 0px rgba(0,0,0,0.85)', borderMode: 'offset'},
  {key: 'outline_refined', name: 'Refined Outline Fill', radiusPx: 8, fontWeight: 600, uppercase: false, letterSpacing: '0.02em', shadowCss: 'none', borderMode: 'solid'},
  {key: 'luxury_double', name: 'Framed Double Rule', radiusPx: 2, fontWeight: 600, uppercase: true, letterSpacing: '0.06em', shadowCss: '0 2px 8px rgba(0,0,0,0.06)', borderMode: 'double'},
  {key: 'micro_compact', name: 'Compact Utilitarian', radiusPx: 4, fontWeight: 600, uppercase: false, letterSpacing: '0em', shadowCss: 'none', borderMode: 'none'},
  {key: 'elevated_glass', name: 'Elevated Tinted Edge', radiusPx: 12, fontWeight: 700, uppercase: false, letterSpacing: '0.01em', shadowCss: '0 8px 20px -4px rgba(0,0,0,0.16)', borderMode: 'solid'},
  {key: 'atelier_wide', name: 'Atelier Wide Tracking', radiusPx: 10, fontWeight: 600, uppercase: true, letterSpacing: '0.05em', shadowCss: '0 3px 10px rgba(0,0,0,0.08)', borderMode: 'none'},
  {key: 'soft_gold_luxe', name: 'Soft Gold Satin Crest', radiusPx: 8, fontWeight: 700, uppercase: false, letterSpacing: '0.02em', shadowCss: '0 4px 14px rgba(181,137,56,0.22)', borderMode: 'solid'},
  {key: 'beveled_emerald', name: 'Beveled Heritage Plate', radiusPx: 3, fontWeight: 700, uppercase: true, letterSpacing: '0.06em', shadowCss: '0 2px 0 rgba(0,0,0,0.28)', borderMode: 'solid'},
  {key: 'pill_bordered', name: 'Framed Full Pill', radiusPx: 999, fontWeight: 700, uppercase: false, letterSpacing: '0.015em', shadowCss: '0 2px 8px rgba(0,0,0,0.06)', borderMode: 'double'},
  {key: 'sculpted_round', name: 'Sculpted Pebble Round', radiusPx: 18, fontWeight: 600, uppercase: false, letterSpacing: '0.01em', shadowCss: '0 10px 22px -6px rgba(0,0,0,0.18)', borderMode: 'none'},
  {key: 'tactile_3d_push', name: 'Tactile 3D Press', radiusPx: 8, fontWeight: 700, uppercase: false, letterSpacing: '0.01em', shadowCss: '0 4px 0 rgba(0,0,0,0.28)', borderMode: 'solid'},
  {key: 'boutique_thin', name: 'Boutique Hairline Frame', radiusPx: 0, fontWeight: 500, uppercase: true, letterSpacing: '0.11em', shadowCss: 'none', borderMode: 'solid'},
  {key: 'commerce_bold', name: 'High-Contrast Conversion', radiusPx: 6, fontWeight: 800, uppercase: true, letterSpacing: '0.04em', shadowCss: '0 6px 16px rgba(0,0,0,0.14)', borderMode: 'none'},
  {key: 'stamped_badge', name: 'Stamped Atelier Ribbon', radiusPx: 5, fontWeight: 700, uppercase: true, letterSpacing: '0.05em', shadowCss: '2px 2px 0 rgba(0,0,0,0.35)', borderMode: 'double'},
  {key: 'rounded_float', name: 'Floating Studio Chip', radiusPx: 16, fontWeight: 600, uppercase: false, letterSpacing: '0.01em', shadowCss: '0 12px 24px -8px rgba(0,0,0,0.20)', borderMode: 'none'},
  {key: 'minimal_soft_block', name: 'Minimalist Satin Block', radiusPx: 10, fontWeight: 500, uppercase: false, letterSpacing: '0.02em', shadowCss: '0 1px 4px rgba(0,0,0,0.06)', borderMode: 'solid'},
];

export const BUTTON_ARCHETYPES_10 = BUTTON_ARCHETYPES_20.slice(0, 10);

export interface ButtonStylePreset {
  id: number;
  code: string;
  name: string;
  archetype: ButtonArchetype;
  palette: DesignColorPalette10;
}

export const BUTTON_200_STYLES: ButtonStylePreset[] = BUTTON_ARCHETYPES_20.flatMap((arch, aIdx) =>
  COMMERCE_PALETTES_10.map((pal, pIdx) => {
    const id = aIdx * 10 + pIdx + 1;
    return {
      id,
      code: `BTN-${String(id).padStart(3, '0')}`,
      name: `${arch.name} · ${pal.name}`,
      archetype: arch,
      palette: pal,
    };
  }),
);

export const BUTTON_100_STYLES = BUTTON_200_STYLES;

export function getButtonStylePreset(id?: number): ButtonStylePreset {
  const num = Number(id || 1);
  return BUTTON_200_STYLES.find((s) => s.id === num) || BUTTON_200_STYLES[0];
}

// =========================================================================
// 5. 100 PRODUCT SINGLE PAGE (PDP) LAYOUT STYLES
// =========================================================================
export type ProductPageLayoutKey =
  | 'classic_left_gallery'
  | 'right_gallery_split'
  | 'vertical_photo_stack'
  | 'grid_gallery_2x2'
  | 'centered_editorial'
  | 'compact_catalog_strip'
  | 'sticky_buy_box'
  | 'wide_banner_stage'
  | 'minimalist_gallery'
  | 'split_thumb_rail';

export interface ProductPageArchetype {
  key: ProductPageLayoutKey;
  name: string;
  description: string;
  galleryMode: 'main_plus_thumbs' | 'vertical_rail_left' | 'grid_2x2' | 'vertical_stack' | 'wide_stage';
  buyBoxOrder: 'left' | 'right' | 'center';
  cardRadius: string;
}

export const PRODUCT_PAGE_ARCHETYPES_10: ProductPageArchetype[] = [
  {key: 'classic_left_gallery', name: 'Classic Left Gallery + Sticky Buy Box', description: 'Main photo on left, thumbnail strip below, structured buy box on right', galleryMode: 'main_plus_thumbs', buyBoxOrder: 'right', cardRadius: 'rounded-lg'},
  {key: 'split_thumb_rail', name: 'Vertical Left Thumbnail Rail', description: 'Vertical photo thumbnails beside hero frame for quick angle switching', galleryMode: 'vertical_rail_left', buyBoxOrder: 'right', cardRadius: 'rounded-lg'},
  {key: 'right_gallery_split', name: 'Buy Box Left · Showcase Right', description: 'Editorial buy box anchored left with large visual canvas right', galleryMode: 'main_plus_thumbs', buyBoxOrder: 'left', cardRadius: 'rounded-xl'},
  {key: 'grid_gallery_2x2', name: 'Atelier 2x2 Lookbook Grid', description: 'Four-photo 2x2 masonry lookbook grid paired with sticky buy summary', galleryMode: 'grid_2x2', buyBoxOrder: 'right', cardRadius: 'rounded-none'},
  {key: 'vertical_photo_stack', name: 'Editorial Vertical Photo Stack', description: 'Scrollable high-res photo stack paired with floating sticky details', galleryMode: 'vertical_stack', buyBoxOrder: 'right', cardRadius: 'rounded-md'},
  {key: 'centered_editorial', name: 'Centered Showcase Stage', description: 'Centered hero gallery above balanced dual-column purchase controls', galleryMode: 'wide_stage', buyBoxOrder: 'center', cardRadius: 'rounded-xl'},
  {key: 'compact_catalog_strip', name: 'Compact High-Density Spec View', description: 'Tight above-the-fold layout prioritizing specs, stock, and rapid checkout', galleryMode: 'vertical_rail_left', buyBoxOrder: 'right', cardRadius: 'rounded-md'},
  {key: 'sticky_buy_box', name: 'Sticky Conversion Buy Panel', description: 'Pinned purchase panel framed with contrast border and spacious media', galleryMode: 'main_plus_thumbs', buyBoxOrder: 'right', cardRadius: 'rounded-xl'},
  {key: 'wide_banner_stage', name: 'Widescreen Showcase Stage', description: 'Wide 16:10 hero showcase above structured options and trust grid', galleryMode: 'wide_stage', buyBoxOrder: 'right', cardRadius: 'rounded-lg'},
  {key: 'minimalist_gallery', name: 'Minimalist Borderless Canvas', description: 'Clean negative space frame with zero excess ornamentation', galleryMode: 'vertical_rail_left', buyBoxOrder: 'left', cardRadius: 'rounded-sm'},
];

export interface ProductPageStylePreset {
  id: number;
  code: string;
  name: string;
  archetype: ProductPageArchetype;
  palette: DesignColorPalette10;
}

export const PRODUCT_PAGE_100_STYLES: ProductPageStylePreset[] = PRODUCT_PAGE_ARCHETYPES_10.flatMap(
  (arch, aIdx) =>
    COMMERCE_PALETTES_10.map((pal, pIdx) => {
      const id = aIdx * 10 + pIdx + 1;
      return {
        id,
        code: `PDP-${String(id).padStart(3, '0')}`,
        name: `${arch.name} · ${pal.name}`,
        archetype: arch,
        palette: pal,
      };
    }),
);

export function getProductPageStylePreset(id?: number): ProductPageStylePreset {
  const num = Number(id || 1);
  return PRODUCT_PAGE_100_STYLES.find((s) => s.id === num) || PRODUCT_PAGE_100_STYLES[0];
}

// =========================================================================
// 6. 100 PRODUCT DESCRIPTION & SPECIFICATION STYLES
// =========================================================================
export type ProductDescriptionLayoutKey =
  | 'tabs_classic'
  | 'accordion_cards'
  | 'two_col_story_specs'
  | 'stacked_chapters'
  | 'timeline_ritual'
  | 'boxed_spec_table'
  | 'editorial_lead'
  | 'pill_tabs_clean'
  | 'split_sidebar_specs'
  | 'compact_cards_grid';

export interface ProductDescriptionArchetype {
  key: ProductDescriptionLayoutKey;
  name: string;
  description: string;
}

export const PRODUCT_DESC_ARCHETYPES_10: ProductDescriptionArchetype[] = [
  {key: 'tabs_classic', name: 'Classic Underline Tabs', description: 'Switch cleanly between Significance, Specs & Tags, and Usage Guide'},
  {key: 'accordion_cards', name: 'Interactive Accordion Panels', description: 'Expandable drawers for description, specifications, and care guide'},
  {key: 'two_col_story_specs', name: '2-Column Narrative & Spec Matrix', description: 'Full description on left alongside structured specification ledger'},
  {key: 'stacked_chapters', name: 'Editorial Numbered Chapters', description: '01 Story, 02 Technical Specs, 03 Ritual & Care visible at once'},
  {key: 'timeline_ritual', name: 'Step-by-Step Story & Usage Flow', description: 'Structured vertical milestone layout connecting origin to daily use'},
  {key: 'boxed_spec_table', name: 'Precision Zebra Spec Ledger', description: 'Tabular specification grid beneath crisp narrative summary'},
  {key: 'editorial_lead', name: 'Editorial Lead Callout + Grid', description: 'Display lead paragraph followed by balanced 3-card spec summary'},
  {key: 'pill_tabs_clean', name: 'Segmented Pill Tabs', description: 'Soft pill switchers for description, sizing/specs, and care guide'},
  {key: 'split_sidebar_specs', name: 'Sticky Summary + Key-Value Rail', description: 'Wide readable story paired with compact metadata column'},
  {key: 'compact_cards_grid', name: '3-Tile Feature & Spec Deck', description: 'Side-by-side cards showing Significance, Specs, and Care notes'},
];

export interface ProductDescriptionStylePreset {
  id: number;
  code: string;
  name: string;
  archetype: ProductDescriptionArchetype;
  palette: DesignColorPalette10;
}

export const PRODUCT_DESCRIPTION_100_STYLES: ProductDescriptionStylePreset[] =
  PRODUCT_DESC_ARCHETYPES_10.flatMap((arch, aIdx) =>
    COMMERCE_PALETTES_10.map((pal, pIdx) => {
      const id = aIdx * 10 + pIdx + 1;
      return {
        id,
        code: `PDESC-${String(id).padStart(3, '0')}`,
        name: `${arch.name} · ${pal.name}`,
        archetype: arch,
        palette: pal,
      };
    }),
  );

export function getProductDescriptionStylePreset(id?: number): ProductDescriptionStylePreset {
  const num = Number(id || 1);
  return (
    PRODUCT_DESCRIPTION_100_STYLES.find((s) => s.id === num) ||
    PRODUCT_DESCRIPTION_100_STYLES[0]
  );
}

// =========================================================================
// 7. 100 PRODUCT REVIEW SECTION STYLES
// =========================================================================
export type ProductReviewLayoutKey =
  | 'list_with_form'
  | 'histogram_scorecard'
  | 'verified_2col_grid'
  | 'spotlight_quotes'
  | 'compact_stream'
  | 'timeline_reviews'
  | 'top_summary_strip'
  | 'card_masonry'
  | 'split_sticky_form'
  | 'minimal_border_list';

export interface ProductReviewArchetype {
  key: ProductReviewLayoutKey;
  name: string;
  description: string;
}

export const PRODUCT_REVIEW_ARCHETYPES_10: ProductReviewArchetype[] = [
  {key: 'list_with_form', name: 'Classic List + Review Form', description: 'Clean vertical review cards beside buyer submission box'},
  {key: 'histogram_scorecard', name: 'Star Breakdown Scorecard + Stream', description: '5-star distribution bars and average rating scorecard at top'},
  {key: 'verified_2col_grid', name: '2-Column Verified Grid', description: 'Two-column grid of verified buyer cards with prominent badges'},
  {key: 'spotlight_quotes', name: 'Featured Top Review Spotlight', description: 'Highlights highest-rated review above remaining customer voices'},
  {key: 'compact_stream', name: 'High-Density Compact Rows', description: 'Tight horizontal review strips ideal for products with many reviews'},
  {key: 'timeline_reviews', name: 'Chronological Buyer Feed', description: 'Dated vertical feed with star pills and order badges'},
  {key: 'top_summary_strip', name: 'Full-Width Trust Banner + Cards', description: 'Full-width verified purchase metrics banner above dual-column form'},
  {key: 'card_masonry', name: 'Elevated Card Deck', description: 'Tactile raised cards with clear rating hierarchy'},
  {key: 'split_sticky_form', name: 'Sticky Form Rail + Review Feed', description: 'Write-a-review form anchored alongside scrollable verified list'},
  {key: 'minimal_border_list', name: 'Architectural Ruled List', description: 'Ultra-clean divider rows with editorial typography'},
];

export interface ProductReviewStylePreset {
  id: number;
  code: string;
  name: string;
  archetype: ProductReviewArchetype;
  palette: DesignColorPalette10;
}

export const PRODUCT_REVIEW_100_STYLES: ProductReviewStylePreset[] =
  PRODUCT_REVIEW_ARCHETYPES_10.flatMap((arch, aIdx) =>
    COMMERCE_PALETTES_10.map((pal, pIdx) => {
      const id = aIdx * 10 + pIdx + 1;
      return {
        id,
        code: `PREV-${String(id).padStart(3, '0')}`,
        name: `${arch.name} · ${pal.name}`,
        archetype: arch,
        palette: pal,
      };
    }),
  );

export function getProductReviewStylePreset(id?: number): ProductReviewStylePreset {
  const num = Number(id || 1);
  return PRODUCT_REVIEW_100_STYLES.find((s) => s.id === num) || PRODUCT_REVIEW_100_STYLES[0];
}

// =========================================================================
// 8. VISUAL ELEMENTOR SECTION 1..8 PRESET TEMPLATES
// =========================================================================
export interface ElementorSectionTemplate8 {
  sectionNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  label: string;
  description: string;
  columns: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
}

export const ELEMENTOR_SECTION_PRESETS_8: ElementorSectionTemplate8[] = [
  {sectionNumber: 1, label: 'Section 1 · Full Story Feature (1 Col)', description: 'Centered hero headline, editorial story, and call-to-action', columns: 1},
  {sectionNumber: 2, label: 'Section 2 · Split Image + Copy (2 Cols)', description: 'Two-column showcase pairing imagery with structured copy', columns: 2},
  {sectionNumber: 3, label: 'Section 3 · 3-Pillar Benefits (3 Cols)', description: 'Three equal feature cards across desktop', columns: 3},
  {sectionNumber: 4, label: 'Section 4 · 4-Card Collection Grid (4 Cols)', description: 'Four-column showcase for highlights, categories, or badges', columns: 4},
  {sectionNumber: 5, label: 'Section 5 · 5-Step Story Strip (5 Cols)', description: 'Five-column horizontal sequence for process or guarantees', columns: 5},
  {sectionNumber: 6, label: 'Section 6 · 6-Tile Quick Links (6 Cols)', description: 'Six-column compact icon & label strip', columns: 6},
  {sectionNumber: 7, label: 'Section 7 · 7-Day / 7-Chakra Strip (7 Cols)', description: 'Seven-column thematic grid for icons and affirmations', columns: 7},
  {sectionNumber: 8, label: 'Section 8 · 8-Block Mega Grid (8 Cols)', description: 'Eight-column high-density visual grid for swatches, badges, or logos', columns: 8},
];

export function createElementorPresetSection(
  sectionNum: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8,
  baseCreateWidget: (type: ElementorWidget['type']) => ElementorWidget,
): ElementorSection {
  const meta =
    ELEMENTOR_SECTION_PRESETS_8.find((p) => p.sectionNumber === sectionNum) ||
    ELEMENTOR_SECTION_PRESETS_8[1];
  const widgetColumns: ElementorWidget[][] = [];
  for (let i = 0; i < meta.columns; i++) {
    if (meta.columns === 1) {
      widgetColumns.push([
        baseCreateWidget('heading'),
        baseCreateWidget('text'),
        baseCreateWidget('button'),
      ]);
    } else if (meta.columns === 2) {
      widgetColumns.push(
        i === 0
          ? [baseCreateWidget('heading'), baseCreateWidget('text'), baseCreateWidget('button')]
          : [baseCreateWidget('image')],
      );
    } else {
      widgetColumns.push([
        {
          ...baseCreateWidget('heading'),
          tag: 'h3',
          fontSizePx: meta.columns >= 6 ? 15 : 18,
          text: `Block ${i + 1}`,
          align: 'center',
        },
        {
          ...baseCreateWidget('text'),
          fontSizePx: 12,
          text: `Section ${meta.sectionNumber} · Column ${i + 1} content`,
          align: 'center',
        },
      ]);
    }
  }
  return {
    id: `el-sec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    title: meta.label,
    columns: meta.columns,
    bgColor: '#FFFFFF',
    textColor: '#1F1A16',
    paddingY: 32,
    fullWidth: false,
    widgetColumns,
  };
}
