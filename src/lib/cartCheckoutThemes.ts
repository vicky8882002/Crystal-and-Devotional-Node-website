// 100 Unique Cart Page Themes + 100 Unique Checkout Page Themes
// Plus customizable Shipping & Billing Address Field Builder schema & sanitizers

export type AddressFieldType = 'text' | 'email' | 'tel' | 'textarea' | 'select';
export type AddressFieldWidth = 'full' | 'half';
export type AddressFieldSection = 'shipping' | 'billing';

export interface AddressFieldConfig {
  id: string;
  key: string; // e.g. 'fullName', 'phone', 'email', 'address', 'city', 'state', 'country', 'pinCode', or custom key
  label: string;
  placeholder: string;
  type: AddressFieldType;
  required: boolean;
  enabled: boolean;
  width: AddressFieldWidth;
  options?: string[]; // used when type === 'select'
  section: AddressFieldSection;
  isCore?: boolean; // core order shipping keys that map directly to Order fields
  isCustom?: boolean;
  order: number;
}

export type CartLayoutFamily =
  | 'classic_split'
  | 'editorial_wide'
  | 'compact_table'
  | 'card_stack'
  | 'minimal_list'
  | 'sticky_sidebar'
  | 'marketplace_grid'
  | 'bordered_ledger'
  | 'soft_rounded'
  | 'heritage_temple';

export type CheckoutLayoutFamily =
  | 'classic_two_col'
  | 'focused_single'
  | 'split_summary_dark'
  | 'editorial_clean'
  | 'stepped_cards'
  | 'compact_express'
  | 'boxed_enterprise'
  | 'soft_elevated'
  | 'heritage_brass'
  | 'minimal_line';

export interface CommerceThemePalette {
  pageBg: string;
  surfaceBg: string;
  subtleBg: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
  success: string;
  headerBg: string;
  headerText: string;
}

export interface CartThemePreset {
  id: number; // 1..100
  code: string; // e.g. CART-001
  name: string;
  family: CartLayoutFamily;
  familyLabel: string;
  paletteName: string;
  radiusClass: 'rounded-none' | 'rounded-md' | 'rounded-xl' | 'rounded-2xl';
  density: 'compact' | 'comfortable' | 'spacious';
  summaryPosition: 'right' | 'left' | 'bottom';
  cardBorderStyle: 'solid' | 'shadow' | 'flat' | 'double';
  isDark: boolean;
  palette: CommerceThemePalette;
}

export interface CheckoutThemePreset {
  id: number; // 1..100
  code: string; // e.g. CHK-001
  name: string;
  family: CheckoutLayoutFamily;
  familyLabel: string;
  paletteName: string;
  radiusClass: 'rounded-none' | 'rounded-md' | 'rounded-xl' | 'rounded-2xl';
  density: 'compact' | 'comfortable' | 'spacious';
  summaryPosition: 'right' | 'left' | 'top';
  inputStyle: 'filled' | 'outlined' | 'underline';
  cardBorderStyle: 'solid' | 'shadow' | 'flat' | 'double';
  isDark: boolean;
  palette: CommerceThemePalette;
}

export type BillingAddressMode = 'same_toggle' | 'always_separate' | 'same_only';

export interface CartPageConfig {
  themeId: number; // 1..100
  customColorsEnabled: boolean;
  customPageBg: string;
  customSurfaceBg: string;
  customAccentColor: string;
  customAccentTextColor: string;
  customTextColor: string;
  customBorderColor: string;
  pageTitle: string;
  pageSubtitle: string;
  proceedButtonText: string;
  continueShoppingText: string;
  emptyTitle: string;
  emptySubtitle: string;
  showCouponBox: boolean;
  showTrustStrip: boolean;
  showCrossSells: boolean;
  showPairedOffers: boolean;
  showCurrencySwitcher: boolean;
  showShippingEstimateHint: boolean;
}

export interface CheckoutPageConfig {
  themeId: number; // 1..100
  customColorsEnabled: boolean;
  customPageBg: string;
  customSurfaceBg: string;
  customAccentColor: string;
  customAccentTextColor: string;
  customTextColor: string;
  customBorderColor: string;
  pageTitle: string;
  pageSubtitle: string;
  backToCartText: string;
  placeOrderButtonText: string;
  shippingHeading: string;
  billingHeading: string;
  billingSameCheckboxLabel: string;
  paymentHeading: string;
  summaryHeading: string;
  showCouponBox: boolean;
  showOrderNotes: boolean;
  orderNotesLabel: string;
  orderNotesPlaceholder: string;
  showStickySummary: boolean;
  showCurrencySwitcher: boolean;
  showTrustBadges: boolean;
  showSavedAddresses: boolean;
  billingMode: BillingAddressMode;
  defaultBillingSameAsShipping: boolean;
  shippingFields: AddressFieldConfig[];
  billingFields: AddressFieldConfig[];
}

const SHARED_PALETTES: Array<{name: string; isDark: boolean; palette: CommerceThemePalette}> = [
  {
    name: 'Sacred Ivory',
    isDark: false,
    palette: {
      pageBg: '#FAF7F2',
      surfaceBg: '#FFFFFF',
      subtleBg: '#F4EEE4',
      border: '#E4D9C8',
      text: '#1F1A16',
      muted: '#6B5E52',
      accent: '#7A241D',
      accentText: '#FFFFFF',
      success: '#1D5E2A',
      headerBg: '#FAF7F2',
      headerText: '#1F1A16',
    },
  },
  {
    name: 'Royal Brass',
    isDark: false,
    palette: {
      pageBg: '#FCF9F3',
      surfaceBg: '#FFFFFF',
      subtleBg: '#F6EFE0',
      border: '#DFC48C',
      text: '#241B10',
      muted: '#6E5B3E',
      accent: '#9A6F26',
      accentText: '#FFFFFF',
      success: '#1D5E2A',
      headerBg: '#241B10',
      headerText: '#FAF5EA',
    },
  },
  {
    name: 'Obsidian Gold',
    isDark: true,
    palette: {
      pageBg: '#12100E',
      surfaceBg: '#1B1815',
      subtleBg: '#25201B',
      border: '#3A3229',
      text: '#F5EFE6',
      muted: '#B6A896',
      accent: '#D4A548',
      accentText: '#14110C',
      success: '#6CD483',
      headerBg: '#181411',
      headerText: '#F5EFE6',
    },
  },
  {
    name: 'Pure Slate',
    isDark: false,
    palette: {
      pageBg: '#F8FAFC',
      surfaceBg: '#FFFFFF',
      subtleBg: '#F1F5F9',
      border: '#CBD5E1',
      text: '#0F172A',
      muted: '#475569',
      accent: '#0F172A',
      accentText: '#FFFFFF',
      success: '#15803D',
      headerBg: '#FFFFFF',
      headerText: '#0F172A',
    },
  },
  {
    name: 'Emerald Grove',
    isDark: false,
    palette: {
      pageBg: '#F4F8F5',
      surfaceBg: '#FFFFFF',
      subtleBg: '#E6F0E8',
      border: '#C5D8C9',
      text: '#13261A',
      muted: '#46614F',
      accent: '#1B5E3A',
      accentText: '#FFFFFF',
      success: '#15803D',
      headerBg: '#13261A',
      headerText: '#F2F7F3',
    },
  },
  {
    name: 'Indigo Atelier',
    isDark: false,
    palette: {
      pageBg: '#F5F6FA',
      surfaceBg: '#FFFFFF',
      subtleBg: '#EAECEF',
      border: '#CBD2E1',
      text: '#171E36',
      muted: '#4D5775',
      accent: '#2D3A8C',
      accentText: '#FFFFFF',
      success: '#15803D',
      headerBg: '#FFFFFF',
      headerText: '#171E36',
    },
  },
  {
    name: 'Midnight Navy',
    isDark: true,
    palette: {
      pageBg: '#0B1220',
      surfaceBg: '#131C31',
      subtleBg: '#1C2842',
      border: '#2A3A5C',
      text: '#F1F5F9',
      muted: '#94A3B8',
      accent: '#38BDF8',
      accentText: '#08101C',
      success: '#4ADE80',
      headerBg: '#0E1729',
      headerText: '#F1F5F9',
    },
  },
  {
    name: 'Terracotta Clay',
    isDark: false,
    palette: {
      pageBg: '#FBF5F1',
      surfaceBg: '#FFFFFF',
      subtleBg: '#F4E6DD',
      border: '#E3C8B8',
      text: '#2B1B15',
      muted: '#735347',
      accent: '#B44C2B',
      accentText: '#FFFFFF',
      success: '#1D5E2A',
      headerBg: '#F4E6DD',
      headerText: '#2B1B15',
    },
  },
  {
    name: 'Plum Velvet',
    isDark: false,
    palette: {
      pageBg: '#F9F5F8',
      surfaceBg: '#FFFFFF',
      subtleBg: '#F1E8EF',
      border: '#DECBE0',
      text: '#251424',
      muted: '#664863',
      accent: '#6B245B',
      accentText: '#FFFFFF',
      success: '#15803D',
      headerBg: '#251424',
      headerText: '#FAF5F9',
    },
  },
  {
    name: 'Charcoal Stone',
    isDark: true,
    palette: {
      pageBg: '#141416',
      surfaceBg: '#1E1E22',
      subtleBg: '#27272C',
      border: '#383840',
      text: '#F4F4F5',
      muted: '#A1A1AA',
      accent: '#E4E4E7',
      accentText: '#141416',
      success: '#4ADE80',
      headerBg: '#1A1A1E',
      headerText: '#F4F4F5',
    },
  },
];

const CART_FAMILIES: Array<{
  family: CartLayoutFamily;
  label: string;
  radiusClass: CartThemePreset['radiusClass'];
  density: CartThemePreset['density'];
  summaryPosition: CartThemePreset['summaryPosition'];
  cardBorderStyle: CartThemePreset['cardBorderStyle'];
}> = [
  {family: 'classic_split', label: 'Classic Split', radiusClass: 'rounded-xl', density: 'comfortable', summaryPosition: 'right', cardBorderStyle: 'solid'},
  {family: 'editorial_wide', label: 'Editorial Wide', radiusClass: 'rounded-none', density: 'spacious', summaryPosition: 'right', cardBorderStyle: 'flat'},
  {family: 'compact_table', label: 'Compact Table', radiusClass: 'rounded-md', density: 'compact', summaryPosition: 'right', cardBorderStyle: 'solid'},
  {family: 'card_stack', label: 'Elevated Card Stack', radiusClass: 'rounded-2xl', density: 'comfortable', summaryPosition: 'right', cardBorderStyle: 'shadow'},
  {family: 'minimal_list', label: 'Minimal Line List', radiusClass: 'rounded-none', density: 'comfortable', summaryPosition: 'bottom', cardBorderStyle: 'flat'},
  {family: 'sticky_sidebar', label: 'Left Summary Rail', radiusClass: 'rounded-xl', density: 'comfortable', summaryPosition: 'left', cardBorderStyle: 'solid'},
  {family: 'marketplace_grid', label: 'Marketplace Grid', radiusClass: 'rounded-xl', density: 'compact', summaryPosition: 'right', cardBorderStyle: 'shadow'},
  {family: 'bordered_ledger', label: 'Double-Border Ledger', radiusClass: 'rounded-md', density: 'compact', summaryPosition: 'bottom', cardBorderStyle: 'double'},
  {family: 'soft_rounded', label: 'Soft Rounded Studio', radiusClass: 'rounded-2xl', density: 'spacious', summaryPosition: 'left', cardBorderStyle: 'shadow'},
  {family: 'heritage_temple', label: 'Heritage Sanctum', radiusClass: 'rounded-md', density: 'spacious', summaryPosition: 'right', cardBorderStyle: 'double'},
];

const CHECKOUT_FAMILIES: Array<{
  family: CheckoutLayoutFamily;
  label: string;
  radiusClass: CheckoutThemePreset['radiusClass'];
  density: CheckoutThemePreset['density'];
  summaryPosition: CheckoutThemePreset['summaryPosition'];
  inputStyle: CheckoutThemePreset['inputStyle'];
  cardBorderStyle: CheckoutThemePreset['cardBorderStyle'];
}> = [
  {family: 'classic_two_col', label: 'Classic Two-Column', radiusClass: 'rounded-xl', density: 'comfortable', summaryPosition: 'right', inputStyle: 'filled', cardBorderStyle: 'solid'},
  {family: 'focused_single', label: 'Focused Single Column', radiusClass: 'rounded-xl', density: 'comfortable', summaryPosition: 'top', inputStyle: 'outlined', cardBorderStyle: 'solid'},
  {family: 'split_summary_dark', label: 'Left Summary Split', radiusClass: 'rounded-md', density: 'comfortable', summaryPosition: 'left', inputStyle: 'outlined', cardBorderStyle: 'solid'},
  {family: 'editorial_clean', label: 'Editorial Clean', radiusClass: 'rounded-none', density: 'spacious', summaryPosition: 'right', inputStyle: 'underline', cardBorderStyle: 'flat'},
  {family: 'stepped_cards', label: 'Stepped Card Flow', radiusClass: 'rounded-2xl', density: 'comfortable', summaryPosition: 'right', inputStyle: 'filled', cardBorderStyle: 'shadow'},
  {family: 'compact_express', label: 'Compact Express', radiusClass: 'rounded-md', density: 'compact', summaryPosition: 'right', inputStyle: 'outlined', cardBorderStyle: 'solid'},
  {family: 'boxed_enterprise', label: 'Enterprise Ledger', radiusClass: 'rounded-none', density: 'compact', summaryPosition: 'left', inputStyle: 'outlined', cardBorderStyle: 'double'},
  {family: 'soft_elevated', label: 'Soft Elevated', radiusClass: 'rounded-2xl', density: 'spacious', summaryPosition: 'right', inputStyle: 'filled', cardBorderStyle: 'shadow'},
  {family: 'heritage_brass', label: 'Heritage Sanctum', radiusClass: 'rounded-md', density: 'spacious', summaryPosition: 'right', inputStyle: 'filled', cardBorderStyle: 'double'},
  {family: 'minimal_line', label: 'Minimal Line', radiusClass: 'rounded-none', density: 'comfortable', summaryPosition: 'top', inputStyle: 'underline', cardBorderStyle: 'flat'},
];

export const CART_THEME_PRESETS: CartThemePreset[] = CART_FAMILIES.flatMap((fam, fi) =>
  SHARED_PALETTES.map((pal, pi) => {
    const id = fi * 10 + pi + 1;
    return {
      id,
      code: `CART-${String(id).padStart(3, '0')}`,
      name: `${fam.label} · ${pal.name}`,
      family: fam.family,
      familyLabel: fam.label,
      paletteName: pal.name,
      radiusClass: fam.radiusClass,
      density: fam.density,
      summaryPosition: fam.summaryPosition,
      cardBorderStyle: fam.cardBorderStyle,
      isDark: pal.isDark,
      palette: pal.palette,
    };
  }),
);

export const CHECKOUT_THEME_PRESETS: CheckoutThemePreset[] = CHECKOUT_FAMILIES.flatMap((fam, fi) =>
  SHARED_PALETTES.map((pal, pi) => {
    const id = fi * 10 + pi + 1;
    return {
      id,
      code: `CHK-${String(id).padStart(3, '0')}`,
      name: `${fam.label} · ${pal.name}`,
      family: fam.family,
      familyLabel: fam.label,
      paletteName: pal.name,
      radiusClass: fam.radiusClass,
      density: fam.density,
      summaryPosition: fam.summaryPosition,
      inputStyle: fam.inputStyle,
      cardBorderStyle: fam.cardBorderStyle,
      isDark: pal.isDark,
      palette: pal.palette,
    };
  }),
);

export function getCartThemePreset(themeId?: number): CartThemePreset {
  const num = Math.max(1, Math.min(100, Math.round(Number(themeId) || 1)));
  return CART_THEME_PRESETS[num - 1] || CART_THEME_PRESETS[0];
}

export function getCheckoutThemePreset(themeId?: number): CheckoutThemePreset {
  const num = Math.max(1, Math.min(100, Math.round(Number(themeId) || 1)));
  return CHECKOUT_THEME_PRESETS[num - 1] || CHECKOUT_THEME_PRESETS[0];
}

export function resolveCommercePalette(
  presetPalette: CommerceThemePalette,
  cfg: {
    customColorsEnabled?: boolean;
    customPageBg?: string;
    customSurfaceBg?: string;
    customAccentColor?: string;
    customAccentTextColor?: string;
    customTextColor?: string;
    customBorderColor?: string;
  },
): CommerceThemePalette {
  if (!cfg.customColorsEnabled) return presetPalette;
  return {
    ...presetPalette,
    pageBg: isValidHexColor(cfg.customPageBg) ? cfg.customPageBg! : presetPalette.pageBg,
    surfaceBg: isValidHexColor(cfg.customSurfaceBg) ? cfg.customSurfaceBg! : presetPalette.surfaceBg,
    accent: isValidHexColor(cfg.customAccentColor) ? cfg.customAccentColor! : presetPalette.accent,
    accentText: isValidHexColor(cfg.customAccentTextColor)
      ? cfg.customAccentTextColor!
      : presetPalette.accentText,
    text: isValidHexColor(cfg.customTextColor) ? cfg.customTextColor! : presetPalette.text,
    border: isValidHexColor(cfg.customBorderColor) ? cfg.customBorderColor! : presetPalette.border,
  };
}

function isValidHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(value.trim());
}

export const DEFAULT_SHIPPING_FIELDS: AddressFieldConfig[] = [
  {
    id: 'ship-firstname',
    key: 'firstName',
    label: 'First Name',
    placeholder: 'Aarav',
    type: 'text',
    required: true,
    enabled: true,
    width: 'half',
    section: 'shipping',
    isCore: true,
    order: 1,
  },
  {
    id: 'ship-lastname',
    key: 'lastName',
    label: 'Last Name',
    placeholder: 'Sharma',
    type: 'text',
    required: true,
    enabled: true,
    width: 'half',
    section: 'shipping',
    isCore: true,
    order: 2,
  },
  {
    id: 'ship-phone',
    key: 'phone',
    label: 'Mobile Number',
    placeholder: '+919876543210 or 9876543210',
    type: 'tel',
    required: true,
    enabled: true,
    width: 'half',
    section: 'shipping',
    isCore: true,
    order: 3,
  },
  {
    id: 'ship-email',
    key: 'email',
    label: 'Email Address (For Invoice PDF & Tracking)',
    placeholder: 'name@example.com',
    type: 'email',
    required: true,
    enabled: true,
    width: 'half',
    section: 'shipping',
    isCore: true,
    order: 4,
  },
  {
    id: 'ship-address',
    key: 'address',
    label: 'Street Address',
    placeholder: 'House No, Building, Street, Locality',
    type: 'text',
    required: true,
    enabled: true,
    width: 'full',
    section: 'shipping',
    isCore: true,
    order: 5,
  },
  {
    id: 'ship-landmark',
    key: 'landmark',
    label: 'Landmark',
    placeholder: 'Near Temple, Park, or Main Road',
    type: 'text',
    required: false,
    enabled: true,
    width: 'full',
    section: 'shipping',
    isCore: true,
    order: 6,
  },
  {
    id: 'ship-city',
    key: 'city',
    label: 'City',
    placeholder: 'Varanasi',
    type: 'text',
    required: true,
    enabled: true,
    width: 'half',
    section: 'shipping',
    isCore: true,
    order: 7,
  },
  {
    id: 'ship-state',
    key: 'state',
    label: 'State / Province',
    placeholder: 'Uttar Pradesh',
    type: 'text',
    required: false,
    enabled: true,
    width: 'half',
    section: 'shipping',
    isCore: true,
    order: 8,
  },
  {
    id: 'ship-country',
    key: 'country',
    label: 'Country',
    placeholder: 'India',
    type: 'text',
    required: true,
    enabled: true,
    width: 'half',
    section: 'shipping',
    isCore: true,
    order: 9,
  },
  {
    id: 'ship-pincode',
    key: 'pinCode',
    label: 'PIN / Postal Code',
    placeholder: '221001',
    type: 'text',
    required: true,
    enabled: true,
    width: 'half',
    section: 'shipping',
    isCore: true,
    order: 10,
  },
];

export const DEFAULT_BILLING_FIELDS: AddressFieldConfig[] = [
  {
    id: 'bill-firstname',
    key: 'firstName',
    label: 'Billing First Name',
    placeholder: 'Aarav',
    type: 'text',
    required: true,
    enabled: true,
    width: 'half',
    section: 'billing',
    isCore: true,
    order: 1,
  },
  {
    id: 'bill-lastname',
    key: 'lastName',
    label: 'Billing Last Name',
    placeholder: 'Sharma',
    type: 'text',
    required: true,
    enabled: true,
    width: 'half',
    section: 'billing',
    isCore: true,
    order: 2,
  },
  {
    id: 'bill-phone',
    key: 'phone',
    label: 'Billing Phone',
    placeholder: '+919876543210 or 9876543210',
    type: 'tel',
    required: false,
    enabled: true,
    width: 'half',
    section: 'billing',
    isCore: true,
    order: 3,
  },
  {
    id: 'bill-email',
    key: 'email',
    label: 'Billing Email Address',
    placeholder: 'billing@example.com',
    type: 'email',
    required: false,
    enabled: true,
    width: 'half',
    section: 'billing',
    isCore: true,
    order: 4,
  },
  {
    id: 'bill-gstin',
    key: 'gstNumber',
    label: 'GSTIN / Tax ID (Optional)',
    placeholder: '22AAAAA0000A1Z5',
    type: 'text',
    required: false,
    enabled: true,
    width: 'full',
    section: 'billing',
    isCustom: true,
    order: 5,
  },
  {
    id: 'bill-address',
    key: 'address',
    label: 'Billing Street Address',
    placeholder: 'Building, Street, Area',
    type: 'text',
    required: true,
    enabled: true,
    width: 'full',
    section: 'billing',
    isCore: true,
    order: 6,
  },
  {
    id: 'bill-landmark',
    key: 'landmark',
    label: 'Billing Landmark',
    placeholder: 'Near Landmark or Main Road',
    type: 'text',
    required: false,
    enabled: true,
    width: 'full',
    section: 'billing',
    isCore: true,
    order: 7,
  },
  {
    id: 'bill-city',
    key: 'city',
    label: 'Billing City',
    placeholder: 'Varanasi',
    type: 'text',
    required: true,
    enabled: true,
    width: 'half',
    section: 'billing',
    isCore: true,
    order: 8,
  },
  {
    id: 'bill-state',
    key: 'state',
    label: 'Billing State / Province',
    placeholder: 'Uttar Pradesh',
    type: 'text',
    required: false,
    enabled: true,
    width: 'half',
    section: 'billing',
    isCore: true,
    order: 9,
  },
  {
    id: 'bill-country',
    key: 'country',
    label: 'Billing Country',
    placeholder: 'India',
    type: 'text',
    required: true,
    enabled: true,
    width: 'half',
    section: 'billing',
    isCore: true,
    order: 10,
  },
  {
    id: 'bill-pincode',
    key: 'pinCode',
    label: 'Billing PIN / Postal Code',
    placeholder: '221001',
    type: 'text',
    required: true,
    enabled: true,
    width: 'half',
    section: 'billing',
    isCore: true,
    order: 11,
  },
];

export const DEFAULT_CART_PAGE_CONFIG: CartPageConfig = {
  themeId: 1,
  customColorsEnabled: false,
  customPageBg: '#FAF7F2',
  customSurfaceBg: '#FFFFFF',
  customAccentColor: '#7A241D',
  customAccentTextColor: '#FFFFFF',
  customTextColor: '#1F1A16',
  customBorderColor: '#E4D9C8',
  pageTitle: 'Shopping Cart',
  pageSubtitle: 'Review your selected items, apply a coupon code, and proceed to secure checkout.',
  proceedButtonText: 'Proceed to Checkout',
  continueShoppingText: 'Continue Shopping',
  emptyTitle: 'Your shopping cart is currently empty',
  emptySubtitle: 'Add sacred beads, malas, or handcrafted brass idols to proceed.',
  showCouponBox: true,
  showTrustStrip: true,
  showCrossSells: true,
  showPairedOffers: true,
  showCurrencySwitcher: true,
  showShippingEstimateHint: true,
};

export const DEFAULT_CHECKOUT_PAGE_CONFIG: CheckoutPageConfig = {
  themeId: 1,
  customColorsEnabled: false,
  customPageBg: '#FAF7F2',
  customSurfaceBg: '#FFFFFF',
  customAccentColor: '#7A241D',
  customAccentTextColor: '#FFFFFF',
  customTextColor: '#1F1A16',
  customBorderColor: '#E4D9C8',
  pageTitle: 'Secure Checkout',
  pageSubtitle: 'Complete your shipping, billing, and payment details to place your order.',
  backToCartText: 'Back to Cart',
  placeOrderButtonText: 'Place Order',
  shippingHeading: 'Shipping Address',
  billingHeading: 'Billing Address',
  billingSameCheckboxLabel: 'Billing address is the same as shipping address',
  paymentHeading: 'Payment Method',
  summaryHeading: 'Order Summary',
  showCouponBox: true,
  showOrderNotes: true,
  orderNotesLabel: 'Add your comment for order and specific requirement (Optional)',
  orderNotesPlaceholder: 'e.g., Delivery instructions, gift message, or special requirement',
  showStickySummary: true,
  showCurrencySwitcher: true,
  showTrustBadges: true,
  showSavedAddresses: true,
  billingMode: 'same_toggle',
  defaultBillingSameAsShipping: true,
  shippingFields: DEFAULT_SHIPPING_FIELDS,
  billingFields: DEFAULT_BILLING_FIELDS,
};

function cleanString(val: unknown, fallback: string, maxLen = 180): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

function cleanColor(val: unknown, fallback: string): string {
  return isValidHexColor(val) ? val.trim() : fallback;
}

export function sanitizeAddressFields(
  raw: unknown,
  section: AddressFieldSection,
  fallback: AddressFieldConfig[],
): AddressFieldConfig[] {
  if (!Array.isArray(raw)) {
    return fallback.map((f, idx) => ({...f, section, order: idx + 1}));
  }
  const allowedTypes: AddressFieldType[] = ['text', 'email', 'tel', 'textarea', 'select'];
  const cleaned: AddressFieldConfig[] = [];
  const seenKeys = new Set<string>();

  raw.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') return;
    const item = entry as Partial<AddressFieldConfig>;
    const rawKey = String(item.key || item.label || `field_${idx + 1}`)
      .trim()
      .replace(/[^a-zA-Z0-9_]/g, '_')
      .slice(0, 48);
    if (!rawKey) return;
    let uniqueKey = rawKey;
    let suffix = 2;
    while (seenKeys.has(uniqueKey)) {
      uniqueKey = `${rawKey}_${suffix++}`;
    }
    seenKeys.add(uniqueKey);

    const type: AddressFieldType = allowedTypes.includes(item.type as AddressFieldType)
      ? (item.type as AddressFieldType)
      : 'text';
    const options =
      type === 'select' && Array.isArray(item.options)
        ? item.options
            .map((o) => String(o || '').trim().slice(0, 80))
            .filter(Boolean)
            .slice(0, 30)
        : undefined;

    cleaned.push({
      id: cleanString(item.id, `${section}-${uniqueKey}-${idx + 1}`, 64),
      key: uniqueKey,
      label: cleanString(item.label, uniqueKey, 120),
      placeholder: typeof item.placeholder === 'string' ? item.placeholder.trim().slice(0, 140) : '',
      type,
      required: Boolean(item.required),
      enabled: item.enabled !== false,
      width: item.width === 'half' ? 'half' : 'full',
      ...(options && options.length > 0 ? {options} : {}),
      section,
      isCore: Boolean(item.isCore),
      isCustom: Boolean(item.isCustom),
      order: typeof item.order === 'number' && Number.isFinite(item.order) ? item.order : idx + 1,
    });
  });

  if (cleaned.length === 0) {
    return fallback.map((f, idx) => ({...f, section, order: idx + 1}));
  }

  return cleaned
    .sort((a, b) => a.order - b.order)
    .map((f, idx) => ({...f, order: idx + 1}));
}

export function sanitizeCartPageConfig(
  raw?: Partial<CartPageConfig> | null,
  previous?: Partial<CartPageConfig> | null,
): CartPageConfig {
  const base = previous ? {...DEFAULT_CART_PAGE_CONFIG, ...previous} : DEFAULT_CART_PAGE_CONFIG;
  if (!raw || typeof raw !== 'object') return {...base};
  return {
    themeId: Math.max(1, Math.min(100, Math.round(Number(raw.themeId ?? base.themeId) || 1))),
    customColorsEnabled:
      typeof raw.customColorsEnabled === 'boolean'
        ? raw.customColorsEnabled
        : Boolean(base.customColorsEnabled),
    customPageBg: cleanColor(raw.customPageBg, base.customPageBg),
    customSurfaceBg: cleanColor(raw.customSurfaceBg, base.customSurfaceBg),
    customAccentColor: cleanColor(raw.customAccentColor, base.customAccentColor),
    customAccentTextColor: cleanColor(raw.customAccentTextColor, base.customAccentTextColor),
    customTextColor: cleanColor(raw.customTextColor, base.customTextColor),
    customBorderColor: cleanColor(raw.customBorderColor, base.customBorderColor),
    pageTitle: cleanString(raw.pageTitle, base.pageTitle, 80),
    pageSubtitle: typeof raw.pageSubtitle === 'string' ? raw.pageSubtitle.trim().slice(0, 220) : base.pageSubtitle,
    proceedButtonText: cleanString(raw.proceedButtonText, base.proceedButtonText, 60),
    continueShoppingText: cleanString(raw.continueShoppingText, base.continueShoppingText, 60),
    emptyTitle: cleanString(raw.emptyTitle, base.emptyTitle, 100),
    emptySubtitle: cleanString(raw.emptySubtitle, base.emptySubtitle, 200),
    showCouponBox: typeof raw.showCouponBox === 'boolean' ? raw.showCouponBox : base.showCouponBox,
    showTrustStrip: typeof raw.showTrustStrip === 'boolean' ? raw.showTrustStrip : base.showTrustStrip,
    showCrossSells: typeof raw.showCrossSells === 'boolean' ? raw.showCrossSells : base.showCrossSells,
    showPairedOffers:
      typeof raw.showPairedOffers === 'boolean' ? raw.showPairedOffers : base.showPairedOffers,
    showCurrencySwitcher:
      typeof raw.showCurrencySwitcher === 'boolean'
        ? raw.showCurrencySwitcher
        : base.showCurrencySwitcher,
    showShippingEstimateHint:
      typeof raw.showShippingEstimateHint === 'boolean'
        ? raw.showShippingEstimateHint
        : base.showShippingEstimateHint,
  };
}

export function sanitizeCheckoutPageConfig(
  raw?: Partial<CheckoutPageConfig> | null,
  previous?: Partial<CheckoutPageConfig> | null,
): CheckoutPageConfig {
  const base = previous
    ? {...DEFAULT_CHECKOUT_PAGE_CONFIG, ...previous}
    : DEFAULT_CHECKOUT_PAGE_CONFIG;
  if (!raw || typeof raw !== 'object') {
    return {
      ...base,
      shippingFields: sanitizeAddressFields(base.shippingFields, 'shipping', DEFAULT_SHIPPING_FIELDS),
      billingFields: sanitizeAddressFields(base.billingFields, 'billing', DEFAULT_BILLING_FIELDS),
    };
  }
  const allowedBillingModes: BillingAddressMode[] = ['same_toggle', 'always_separate', 'same_only'];
  const billingMode: BillingAddressMode = allowedBillingModes.includes(
    raw.billingMode as BillingAddressMode,
  )
    ? (raw.billingMode as BillingAddressMode)
    : base.billingMode;

  return {
    themeId: Math.max(1, Math.min(100, Math.round(Number(raw.themeId ?? base.themeId) || 1))),
    customColorsEnabled:
      typeof raw.customColorsEnabled === 'boolean'
        ? raw.customColorsEnabled
        : Boolean(base.customColorsEnabled),
    customPageBg: cleanColor(raw.customPageBg, base.customPageBg),
    customSurfaceBg: cleanColor(raw.customSurfaceBg, base.customSurfaceBg),
    customAccentColor: cleanColor(raw.customAccentColor, base.customAccentColor),
    customAccentTextColor: cleanColor(raw.customAccentTextColor, base.customAccentTextColor),
    customTextColor: cleanColor(raw.customTextColor, base.customTextColor),
    customBorderColor: cleanColor(raw.customBorderColor, base.customBorderColor),
    pageTitle: cleanString(raw.pageTitle, base.pageTitle, 80),
    pageSubtitle: typeof raw.pageSubtitle === 'string' ? raw.pageSubtitle.trim().slice(0, 220) : base.pageSubtitle,
    backToCartText: cleanString(raw.backToCartText, base.backToCartText, 60),
    placeOrderButtonText: cleanString(raw.placeOrderButtonText, base.placeOrderButtonText, 60),
    shippingHeading: cleanString(raw.shippingHeading, base.shippingHeading, 80),
    billingHeading: cleanString(raw.billingHeading, base.billingHeading, 80),
    billingSameCheckboxLabel: cleanString(
      raw.billingSameCheckboxLabel,
      base.billingSameCheckboxLabel,
      120,
    ),
    paymentHeading: cleanString(raw.paymentHeading, base.paymentHeading, 80),
    summaryHeading: cleanString(raw.summaryHeading, base.summaryHeading, 80),
    showCouponBox: typeof raw.showCouponBox === 'boolean' ? raw.showCouponBox : base.showCouponBox,
    showOrderNotes: typeof raw.showOrderNotes === 'boolean' ? raw.showOrderNotes : base.showOrderNotes,
    orderNotesLabel: cleanString(raw.orderNotesLabel, base.orderNotesLabel, 140),
    orderNotesPlaceholder:
      typeof raw.orderNotesPlaceholder === 'string'
        ? raw.orderNotesPlaceholder.trim().slice(0, 180)
        : base.orderNotesPlaceholder,
    showStickySummary:
      typeof raw.showStickySummary === 'boolean' ? raw.showStickySummary : base.showStickySummary,
    showCurrencySwitcher:
      typeof raw.showCurrencySwitcher === 'boolean'
        ? raw.showCurrencySwitcher
        : base.showCurrencySwitcher,
    showTrustBadges:
      typeof raw.showTrustBadges === 'boolean' ? raw.showTrustBadges : base.showTrustBadges,
    showSavedAddresses:
      typeof raw.showSavedAddresses === 'boolean' ? raw.showSavedAddresses : base.showSavedAddresses,
    billingMode,
    defaultBillingSameAsShipping:
      typeof raw.defaultBillingSameAsShipping === 'boolean'
        ? raw.defaultBillingSameAsShipping
        : base.defaultBillingSameAsShipping,
    shippingFields: sanitizeAddressFields(
      raw.shippingFields !== undefined ? raw.shippingFields : base.shippingFields,
      'shipping',
      DEFAULT_SHIPPING_FIELDS,
    ),
    billingFields: sanitizeAddressFields(
      raw.billingFields !== undefined ? raw.billingFields : base.billingFields,
      'billing',
      DEFAULT_BILLING_FIELDS,
    ),
  };
}
