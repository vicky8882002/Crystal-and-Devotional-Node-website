import {Lock, Palette, RotateCcw} from 'lucide-react';
import {useEffect, useState, type Dispatch, type SetStateAction} from 'react';
import {
  DEFAULT_CATEGORY_PAGE_CONFIG,
  type CartCustomColorsConfig,
  type CategoryPageConfig,
  type LogoCustomColorsConfig,
  type ProductDescriptionColorsConfig,
  type ProductPageColorOverrideConfig,
  type StoreSettings,
  type ThemeTypographyAndColorConfig,
  type TypographySizesConfig,
} from '../lib/storeTypes.ts';
import {
  DEFAULT_BUTTON_COLORS_CONFIG,
  DEFAULT_CART_COLORS_CONFIG,
  DEFAULT_LOGO_COLORS_CONFIG,
  DEFAULT_PRODUCT_DESC_COLORS_CONFIG,
  DEFAULT_PRODUCT_PAGE_COLORS_CONFIG,
  DEFAULT_THEME_CONFIG,
  DEFAULT_TYPOGRAPHY_SIZES_CONFIG,
  isThemeFieldOverridden,
  OFFWHITE_EMERALD_GOLD_THEME_PRESET,
  type ThemeStringField,
} from '../lib/themeAndBuilder.ts';
import {FontPickerWithPreview} from './admin/FontPickerWithPreview.tsx';

interface ThemeColorsAdminEditorProps {
  activeTheme: ThemeTypographyAndColorConfig;
  saving: boolean;
  onUpdateTheme: (nextTheme: ThemeTypographyAndColorConfig) => void;
  onSaveNow: () => void;
  settings?: StoreSettings | null;
  setSettings?: Dispatch<SetStateAction<StoreSettings | null>>;
  focusSectionId?: string | null;
  onJumpHandled?: () => void;
}

interface ColorGroupSpec {
  id: string;
  anchorId: string;
  title: string;
  description: string;
  fields: Array<{key: ThemeStringField; label: string}>;
}

const COLOR_GROUPS: ColorGroupSpec[] = [
  {
    id: 'product',
    anchorId: 'product_colors',
    title: 'Product Headline, Category Text, Excerpt & Pricing Colors',
    description:
      'Controls product card titles, hover states, category tags, excerpts/descriptions, pricing, discounts, and status badges across Home, Category, and Product Detail pages.',
    fields: [
      {key: 'productTitleColor', label: 'Product Headline'},
      {key: 'productTitleHoverColor', label: 'Headline Hover'},
      {key: 'productCategoryColor', label: 'Category Text'},
      {key: 'productExcerptColor', label: 'Product Excerpt'},
      {key: 'productPriceColor', label: 'Sale Price'},
      {key: 'productRegularPriceColor', label: 'Original Price'},
      {key: 'productDiscountColor', label: 'Discount % Text'},
      {key: 'productBadgeColor', label: 'Badge / Origin Tag'},
    ],
  },
  {
    id: 'core_layout',
    anchorId: 'header_footer',
    title: 'Header, Top Bar, Footer, Canvas, Borders & Hyperlinks',
    description:
      'Core site chrome colors: sticky header, top announcement bar, footer columns & links, page canvas, card surfaces, muted labels, primary accent, and global hyperlink overrides.',
    fields: [
      {key: 'headerBgColor', label: 'Header BG'},
      {key: 'headerTextColor', label: 'Header Text'},
      {key: 'headerAccentColor', label: 'Header Accent'},
      {key: 'headerBorderColor', label: 'Header Border'},
      {key: 'announcementBgColor', label: 'Top Bar BG'},
      {key: 'announcementTextColor', label: 'Top Bar Text'},
      {key: 'footerBgColor', label: 'Footer BG'},
      {key: 'footerTextColor', label: 'Footer Text'},
      {key: 'footerLinkColor', label: 'Footer Links'},
      {key: 'linkColor', label: 'Hyperlink Color'},
      {key: 'linkHoverColor', label: 'Hyperlink Hover'},
      {key: 'pageBgColor', label: 'Page Canvas BG'},
      {key: 'surfaceBgColor', label: 'Card Surface BG'},
      {key: 'cardBorderColor', label: 'Card Borders'},
      {key: 'primaryAccentColor', label: 'Primary Accent'},
      {key: 'mutedTextColor', label: 'Muted Helper Text'},
    ],
  },
  {
    id: 'category_showcase',
    anchorId: 'category_colors',
    title: 'Category Banner Name & Left / Right Side Icons',
    description:
      'Recolors icons added to the left & right side of Category/Page Showcase banners, flanking lines, icon circles, category banner titles, subtitles, and Home category tiles.',
    fields: [
      {key: 'categoryIconColor', label: 'Side Icon Color'},
      {key: 'categoryIconAccentColor', label: 'Icon Detail / Halo'},
      {key: 'categoryIconBgColor', label: 'Icon Circle BG'},
      {key: 'categoryIconBorderColor', label: 'Icon Circle Border'},
      {key: 'categoryIconLineColor', label: 'Side Divider Line'},
      {key: 'categoryShowcaseEyebrowColor', label: 'Showcase Eyebrow'},
      {key: 'categoryShowcaseTitleColor', label: 'Category Banner Name'},
      {key: 'categoryShowcaseSubtitleColor', label: 'Showcase Subtitle'},
      {key: 'categoryCardBgColor', label: 'Cat Grid Card BG'},
      {key: 'categoryCardTitleColor', label: 'Cat Grid Name'},
      {key: 'categoryCardSubtitleColor', label: 'Cat Grid Subtitle'},
    ],
  },
  {
    id: 'banner_overlays',
    anchorId: 'home_colors',
    title: 'Text Upon Banner Name, Hero Slider & Heritage Story Colors',
    description:
      'Controls text rendered on top of image/video banners (eyebrow, banner name/title, subtitle, CTAs, overlay scrim tint) plus Hero & Heritage story containers.',
    fields: [
      {key: 'bannerEyebrowColor', label: 'Banner Eyebrow'},
      {key: 'bannerTitleColor', label: 'Text Upon Banner Name'},
      {key: 'bannerSubtitleColor', label: 'Banner Subtitle'},
      {key: 'bannerCtaBgColor', label: 'Full Banner CTA BG'},
      {key: 'bannerCtaTextColor', label: 'Full Banner CTA Text'},
      {key: 'bannerSplitCtaColor', label: 'Split Banner CTA Text'},
      {key: 'bannerOverlayScrimColor', label: 'Banner Tint Overlay'},
      {key: 'heroBgColor', label: 'Hero Banner BG'},
      {key: 'heroBorderColor', label: 'Hero Border'},
      {key: 'heroEyebrowColor', label: 'Hero Eyebrow Text'},
      {key: 'storyBannerBgColor', label: 'Heritage Story BG'},
      {key: 'storyBannerEyebrowColor', label: 'Story Eyebrow'},
      {key: 'storyBannerBodyColor', label: 'Story Paragraph'},
    ],
  },
  {
    id: 'hyperlinks_buttons',
    anchorId: 'buttons_countdown',
    title: 'Primary / Secondary Buttons, Countdown Timers & Form Inputs',
    description:
      'Overrides CTA buttons, storefront form fields, countdown offer bars, and Trust Guarantee icons.',
    fields: [
      {key: 'primaryBtnBgColor', label: 'Primary Button BG'},
      {key: 'primaryBtnTextColor', label: 'Primary Button Text'},
      {key: 'secondaryBtnBgColor', label: 'Secondary Btn BG'},
      {key: 'secondaryBtnTextColor', label: 'Secondary Btn Text'},
      {key: 'secondaryBtnBorderColor', label: 'Secondary Btn Border'},
      {key: 'inputBgColor', label: 'Form Input BG'},
      {key: 'inputBorderColor', label: 'Form Input Border'},
      {key: 'inputTextColor', label: 'Form Input Text'},
      {key: 'countdownBgColor', label: 'Timer Card BG'},
      {key: 'countdownBorderColor', label: 'Timer Border'},
      {key: 'countdownTextColor', label: 'Timer Label Text'},
      {key: 'countdownTimerBoxBgColor', label: 'Timer Digit Box BG'},
      {key: 'countdownTimerNumColor', label: 'Timer Digits Color'},
      {key: 'countdownBannerBgColor', label: 'Page Timer Bar BG'},
      {key: 'countdownBannerTextColor', label: 'Page Timer Bar Text'},
      {key: 'trustIconColor', label: 'Trust Strip Icons'},
      {key: 'trustTitleColor', label: 'Trust Strip Headings'},
      {key: 'trustSubtitleColor', label: 'Trust Strip Subtitles'},
    ],
  },
];

function ColorFieldCell({
  field,
  label,
  value,
  isOverridden,
  onChange,
  onResetField,
}: {
  field: string;
  label: string;
  value: string;
  isOverridden: boolean;
  onChange: (val: string) => void;
  onResetField?: () => void;
}) {
  const [draftHex, setDraftHex] = useState<string | null>(null);
  const defaultFallback =
    (DEFAULT_THEME_CONFIG as unknown as Record<string, string>)[field] || '#1F1A16';
  const safePickerValue = /^#[0-9a-fA-F]{6}$/.test(value) ? value : defaultFallback;

  return (
    <div
      className={`p-2.5 rounded-lg border transition-colors ${
        isOverridden
          ? 'bg-[#FFFDF7] border-[#B58938]'
          : 'bg-[#FAF7F2] border-[#E4D9C8]'
      }`}
    >
      <div className="flex items-center justify-between gap-1.5 mb-1.5">
        <span className="font-semibold text-[#1F1A16] truncate text-[11px]" title={label}>
          {label}
        </span>
        {isOverridden && onResetField && (
          <button
            type="button"
            onClick={onResetField}
            title={`Reset ${label} override`}
            aria-label={`Reset ${label}`}
            className="text-[#7A241D] hover:opacity-75 p-0.5 cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={safePickerValue}
          onChange={(e) => {
            setDraftHex(null);
            onChange(e.target.value.toUpperCase());
          }}
          aria-label={`${label} color picker`}
          className="w-7 h-6 rounded cursor-pointer border border-[#CDBEAA] shrink-0 bg-white p-0"
        />
        <input
          type="text"
          value={draftHex ?? value}
          onChange={(e) => {
            const raw = e.target.value;
            setDraftHex(raw);
            if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(raw.trim())) {
              onChange(raw.trim().toUpperCase());
            }
          }}
          onBlur={() => setDraftHex(null)}
          aria-label={`${label} hex value`}
          className="w-full min-w-0 px-1.5 py-1 text-[11px] font-mono-tabular bg-white border border-[#E4D9C8] rounded text-[#1F1A16]"
        />
      </div>
    </div>
  );
}

function IsolatedHexField({
  label,
  value,
  placeholder = '#1F1A16',
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  onChange: (val: string) => void;
}) {
  const pickerVal = /^#[0-9a-fA-F]{6}$/.test(value) ? value : placeholder;
  return (
    <div className="p-2.5 rounded-lg border border-[#E4D9C8] bg-[#FAF7F2]">
      <label className="block font-semibold text-[#1F1A16] truncate text-[11px] mb-1.5">
        {label}
      </label>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={pickerVal}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="w-7 h-6 rounded cursor-pointer border border-[#CDBEAA] shrink-0 bg-white p-0"
        />
        <input
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-w-0 px-1.5 py-1 text-[11px] font-mono-tabular bg-white border border-[#E4D9C8] rounded text-[#1F1A16]"
        />
      </div>
    </div>
  );
}

export function ThemeColorsAdminEditor({
  activeTheme,
  saving,
  onUpdateTheme,
  onSaveNow,
  settings,
  setSettings,
  focusSectionId,
  onJumpHandled,
}: ThemeColorsAdminEditorProps) {
  const [highlightedSection, setHighlightedSection] = useState<string | null>(null);

  useEffect(() => {
    if (!focusSectionId) return;
    setHighlightedSection(focusSectionId);
    const timerScroll = setTimeout(() => {
      const el = document.getElementById(`color-section-${focusSectionId}`);
      if (el) {
        el.scrollIntoView({behavior: 'smooth', block: 'start'});
      }
      onJumpHandled?.();
    }, 80);
    const timerClear = setTimeout(() => {
      setHighlightedSection((prev) => (prev === focusSectionId ? null : prev));
    }, 2800);
    return () => {
      clearTimeout(timerScroll);
      clearTimeout(timerClear);
    };
  }, [focusSectionId, onJumpHandled]);

  function scrollToAnchor(anchorKey: string) {
    setHighlightedSection(anchorKey);
    const el = document.getElementById(`color-section-${anchorKey}`);
    if (el) el.scrollIntoView({behavior: 'smooth', block: 'start'});
    setTimeout(() => setHighlightedSection(null), 2200);
  }

  function setColorField(field: ThemeStringField, hex: string) {
    const existing = Array.isArray(activeTheme.overriddenFields)
      ? activeTheme.overriddenFields
      : [];
    const nextFields = existing.includes(field) ? existing : [...existing, field];
    onUpdateTheme({
      ...activeTheme,
      [field]: hex,
      overriddenFields: nextFields,
    });
  }

  function resetSingleField(field: ThemeStringField) {
    const existing = Array.isArray(activeTheme.overriddenFields)
      ? activeTheme.overriddenFields
      : [];
    onUpdateTheme({
      ...activeTheme,
      [field]: DEFAULT_THEME_CONFIG[field],
      overriddenFields: existing.filter((k) => k !== field),
    });
  }

  function resetGroup(fields: Array<{key: ThemeStringField}>) {
    const fieldSet = new Set<string>(fields.map((f) => f.key));
    const next: ThemeTypographyAndColorConfig = {
      ...activeTheme,
      overriddenFields: (activeTheme.overriddenFields || []).filter((k) => !fieldSet.has(k)),
    };
    for (const f of fields) {
      (next as unknown as Record<string, unknown>)[f.key] = DEFAULT_THEME_CONFIG[f.key];
    }
    onUpdateTheme(next);
  }

  const overrideCount = Array.isArray(activeTheme.overriddenFields)
    ? activeTheme.overriddenFields.length
    : 0;

  const cartColors: CartCustomColorsConfig = {
    ...DEFAULT_CART_COLORS_CONFIG,
    ...(settings?.cartColors || {}),
  };

  const logoColors: LogoCustomColorsConfig = {
    ...DEFAULT_LOGO_COLORS_CONFIG,
    ...(settings?.logoColors || {}),
  };

  const productDescColors: ProductDescriptionColorsConfig = {
    ...DEFAULT_PRODUCT_DESC_COLORS_CONFIG,
    ...(settings?.productDescriptionColors || {}),
  };

  const productPageColors: ProductPageColorOverrideConfig = {
    ...DEFAULT_PRODUCT_PAGE_COLORS_CONFIG,
    ...(settings?.productPageColors || {}),
  };

  const categoryPageCfg: CategoryPageConfig = {
    ...DEFAULT_CATEGORY_PAGE_CONFIG,
    ...(settings?.categoryPageConfig || {}),
  };

  const typoSizes: TypographySizesConfig = {
    ...DEFAULT_TYPOGRAPHY_SIZES_CONFIG,
    ...(settings?.typographySizes || {}),
  };

  const btnColors = settings?.buttonColors || DEFAULT_BUTTON_COLORS_CONFIG;

  const ringCls = (sectionKey: string) =>
    highlightedSection === sectionKey
      ? 'ring-2 ring-[#7A241D] border-[#7A241D]'
      : 'border-[#E4D9C8]';

  return (
    <div
      id="storefront-theme-colors-typography"
      className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-6 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-4">
        <div className="flex items-start gap-2.5 max-w-3xl">
          <Palette className="w-5 h-5 text-[#7A241D] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
              Color &amp; Size Studio (Isolated Custom Colors, Font Sizes &amp; Protected Overrides)
            </h2>
            <p className="text-xs text-[#6B5E52] mt-0.5">
              Customize every storefront color, separate Cart &amp; Logo colors, Product Description palettes, Testimonials, Google Reviews, Hyperlinks, and pixel Typography sizes. All custom colors stay locked in your database across themes and GitHub imports.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onUpdateTheme({
                ...activeTheme,
                overrideAllColors: false,
                overriddenFields: [],
              })
            }
            className="px-3 py-1.5 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[#4A3F35] font-semibold hover:border-[#7A241D] cursor-pointer whitespace-nowrap"
          >
            Reset Custom Colors (Take Theme) ({overrideCount})
          </button>
          <button
            type="button"
            onClick={() => onUpdateTheme({...DEFAULT_THEME_CONFIG})}
            className="px-3 py-1.5 rounded bg-[#FAF7F2] border border-[#CDBEAA] font-semibold text-[#1F1A16] hover:border-[#7A241D] cursor-pointer whitespace-nowrap"
          >
            Reset Theme Defaults
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onSaveNow}
            className="px-4 py-1.5 rounded bg-[#7A241D] hover:bg-[#621B15] text-white font-semibold cursor-pointer whitespace-nowrap"
          >
            {saving ? 'Saving...' : 'Save Color & Size Changes'}
          </button>
        </div>
      </div>

      {/* Quick Section Jump Navigation */}
      <div className="flex flex-wrap gap-1.5 p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8]">
        {[
          ['header_footer', 'Header, Footer & Hyperlinks'],
          ['cart_colors', 'Cart Colors (Isolated)'],
          ['logo_colors', 'Logo Image Colors'],
          ['home_colors', 'Hero, Banners & Story'],
          ['category_colors', 'Categories & Showcase'],
          ['product_colors', 'Products & PDP Override'],
          ['product_desc_colors', 'Product Description'],
          ['testimonials_colors', 'Testimonials'],
          ['google_reviews_colors', 'Google Reviews'],
          ['buttons_countdown', 'Buttons & Countdowns'],
          ['typography_sizes', 'Font & Pixel Sizes'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => scrollToAnchor(id)}
            className="px-2.5 py-1 rounded bg-white border border-[#CDBEAA] hover:border-[#7A241D] text-[11px] font-semibold text-[#1F1A16] whitespace-nowrap cursor-pointer"
          >
            {label}
          </button>
        ))}
      </div>

      {/* 1-Click Signature Theme Option */}
      <div className="p-4 rounded-xl border border-[#C8D8CF] bg-[#FAF9F4] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex items-center gap-1 pt-0.5 shrink-0">
            <span className="w-5 h-5 rounded border border-[#C8D8CF] bg-[#FAF9F4]" title="Off-White BG" />
            <span className="w-5 h-5 rounded border border-black/15 bg-[#0B4F3A]" title="Deep Emerald Text" />
            <span className="w-5 h-5 rounded border border-[#B58938] bg-[#DFC178]" title="Soft Gold Buttons" />
          </div>
          <div>
            <p className="font-semibold text-sm text-[#063B2B]">
              Signature Theme Option: Off-White Background · Deep Emerald Green Text · Soft Gold Buttons
            </p>
            <p className="text-[11px] text-[#366857]">
              Apply across the full storefront or target Header, Categories, or Footer independently.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              const keys = Object.keys(OFFWHITE_EMERALD_GOLD_THEME_PRESET) as ThemeStringField[];
              const existing = Array.isArray(activeTheme.overriddenFields) ? activeTheme.overriddenFields : [];
              onUpdateTheme({
                ...activeTheme,
                ...OFFWHITE_EMERALD_GOLD_THEME_PRESET,
                overriddenFields: Array.from(new Set([...existing, ...keys])),
              });
            }}
            className="px-3 py-1.5 rounded font-semibold bg-[#DFC178] hover:brightness-95 text-[#063B2B] border border-[#C8A85C] whitespace-nowrap cursor-pointer"
          >
            Apply Full Storefront
          </button>
          <button
            type="button"
            onClick={() => {
              const hdrKeys: ThemeStringField[] = [
                'headerBgColor',
                'headerTextColor',
                'headerAccentColor',
                'headerBorderColor',
                'announcementBgColor',
                'announcementTextColor',
              ];
              const existing = Array.isArray(activeTheme.overriddenFields) ? activeTheme.overriddenFields : [];
              onUpdateTheme({
                ...activeTheme,
                headerBgColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.headerBgColor!,
                headerTextColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.headerTextColor!,
                headerAccentColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.headerAccentColor!,
                headerBorderColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.headerBorderColor!,
                announcementBgColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.announcementBgColor!,
                announcementTextColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.announcementTextColor!,
                overriddenFields: Array.from(new Set([...existing, ...hdrKeys])),
              });
            }}
            className="px-2.5 py-1.5 rounded font-semibold bg-white text-[#0B4F3A] border border-[#0B4F3A]/30 hover:border-[#0B4F3A] whitespace-nowrap cursor-pointer"
          >
            Header Only
          </button>
          <button
            type="button"
            onClick={() => {
              const catKeys: ThemeStringField[] = [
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
              ];
              const existing = Array.isArray(activeTheme.overriddenFields) ? activeTheme.overriddenFields : [];
              onUpdateTheme({
                ...activeTheme,
                categoryIconColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.categoryIconColor!,
                categoryIconAccentColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.categoryIconAccentColor!,
                categoryIconBgColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.categoryIconBgColor!,
                categoryIconBorderColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.categoryIconBorderColor!,
                categoryIconLineColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.categoryIconLineColor!,
                categoryShowcaseEyebrowColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.categoryShowcaseEyebrowColor!,
                categoryShowcaseTitleColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.categoryShowcaseTitleColor!,
                categoryShowcaseSubtitleColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.categoryShowcaseSubtitleColor!,
                categoryCardBgColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.categoryCardBgColor!,
                categoryCardTitleColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.categoryCardTitleColor!,
                categoryCardSubtitleColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.categoryCardSubtitleColor!,
                overriddenFields: Array.from(new Set([...existing, ...catKeys])),
              });
            }}
            className="px-2.5 py-1.5 rounded font-semibold bg-white text-[#0B4F3A] border border-[#0B4F3A]/30 hover:border-[#0B4F3A] whitespace-nowrap cursor-pointer"
          >
            Categories Only
          </button>
          <button
            type="button"
            onClick={() => {
              const ftrKeys: ThemeStringField[] = ['footerBgColor', 'footerTextColor', 'footerLinkColor'];
              const existing = Array.isArray(activeTheme.overriddenFields) ? activeTheme.overriddenFields : [];
              onUpdateTheme({
                ...activeTheme,
                footerBgColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.footerBgColor!,
                footerTextColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.footerTextColor!,
                footerLinkColor: OFFWHITE_EMERALD_GOLD_THEME_PRESET.footerLinkColor!,
                overriddenFields: Array.from(new Set([...existing, ...ftrKeys])),
              });
            }}
            className="px-2.5 py-1.5 rounded font-semibold bg-white text-[#0B4F3A] border border-[#0B4F3A]/30 hover:border-[#0B4F3A] whitespace-nowrap cursor-pointer"
          >
            Footer Only
          </button>
        </div>
      </div>

      {/* Override Mode Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#FAF7F2] border border-[#DFC99B]">
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(activeTheme.overrideAllColors)}
            onChange={(e) =>
              onUpdateTheme({
                ...activeTheme,
                overrideAllColors: e.target.checked,
              })
            }
            className="mt-0.5 accent-[#7A241D]"
          />
          <span>
            <span className="font-semibold text-[#1F1A16] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#7A241D]" />
              Override All Preset Palettes (Header, Menu, Footer &amp; Product Page Styles)
            </span>
            <span className="block text-[11px] text-[#6B5E52] mt-0.5">
              Forces every swatch below to override 100 Menu/Footer/Product-Page presets across all pages.
            </span>
          </span>
        </label>

        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={activeTheme.lockOverridesOnThemeShift !== false}
            onChange={(e) =>
              onUpdateTheme({
                ...activeTheme,
                lockOverridesOnThemeShift: e.target.checked,
              })
            }
            className="mt-0.5 accent-[#7A241D]"
          />
          <span>
            <span className="font-semibold text-[#1F1A16] block">
              Preserve Custom Color Overrides Across Theme Shifts &amp; Imports
            </span>
            <span className="block text-[11px] text-[#6B5E52] mt-0.5">
              Keeps your customized product, hyperlink, category icon, cart, logo &amp; banner colors protected in the database.
            </span>
          </span>
        </label>
      </div>

      {/* Granular Theme Color Groups with Anchor IDs */}
      <div className="space-y-5">
        {COLOR_GROUPS.map((grp) => (
          <div
            key={grp.id}
            id={`color-section-${grp.anchorId}`}
            className={`p-4 rounded-xl border bg-white space-y-3 transition-shadow ${ringCls(grp.anchorId)}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
                  {grp.title}
                </h3>
                <p className="text-[11px] text-[#6B5E52]">{grp.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => resetGroup(grp.fields)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[11px] font-semibold text-[#4A3F35] hover:border-[#7A241D] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Group</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={onSaveNow}
                  className="px-3 py-1 rounded bg-[#7A241D] hover:bg-[#5E1A15] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {grp.fields.map((item) => (
                <ColorFieldCell
                  key={item.key}
                  field={item.key}
                  label={item.label}
                  value={String(
                    activeTheme[item.key] || DEFAULT_THEME_CONFIG[item.key] || '#1F1A16',
                  )}
                  isOverridden={isThemeFieldOverridden(activeTheme, item.key)}
                  onChange={(val) => setColorField(item.key, val)}
                  onResetField={() => resetSingleField(item.key)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Isolated Feature Color Sections (Cart, Logo Image, Product Description, Product Page, Category Page, Testimonials, Google Reviews, Button Colors) */}
      {settings && setSettings && (
        <div className="space-y-5">
          {/* Separate Cart & Mini-Bag Colors (Never Overridden by Themes) */}
          <div
            id="color-section-cart_colors"
            className={`p-4 rounded-xl border bg-white space-y-3 transition-shadow ${ringCls('cart_colors')}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
                  Separate Cart, Slide-Out Bag &amp; Checkout Colors (Never Overridden)
                </h3>
                <p className="text-[11px] text-[#6B5E52]">
                  Controls Mini-Cart drawer, header Cart badge, cart item cards, and Checkout action buttons independently from theme changes.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 font-semibold text-[#7A241D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(cartColors.customColorsEnabled)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        cartColors: {...cartColors, customColorsEnabled: e.target.checked},
                      })
                    }
                    className="accent-[#7A241D]"
                  />
                  <span>Enable Cart Custom Colors</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setSettings({...settings, cartColors: {...DEFAULT_CART_COLORS_CONFIG}})
                  }
                  className="px-2.5 py-1 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[11px] font-semibold cursor-pointer"
                >
                  Reset Cart Colors
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={onSaveNow}
                  className="px-3 py-1 rounded bg-[#7A241D] hover:bg-[#5E1A15] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {(
                [
                  ['bgColor', 'Cart Canvas BG'],
                  ['surfaceBgColor', 'Cart Item Card BG'],
                  ['textColor', 'Cart Text Color'],
                  ['mutedTextColor', 'Muted Helper Text'],
                  ['borderColor', 'Cart Borders'],
                  ['accentColor', 'Highlight Accent'],
                  ['buttonBgColor', 'Checkout Button BG'],
                  ['buttonTextColor', 'Checkout Button Text'],
                  ['badgeBgColor', 'Header Badge BG'],
                  ['badgeTextColor', 'Header Badge Text'],
                ] as const
              ).map(([field, label]) => (
                <IsolatedHexField
                  key={field}
                  label={label}
                  value={String(cartColors[field] || '')}
                  placeholder={String(DEFAULT_CART_COLORS_CONFIG[field])}
                  onChange={(val) =>
                    setSettings({
                      ...settings,
                      cartColors: {
                        ...cartColors,
                        customColorsEnabled: true,
                        [field]: val,
                      },
                    })
                  }
                />
              ))}
            </div>
          </div>

          {/* Image Logo Only Custom Container Colors */}
          <div
            id="color-section-logo_colors"
            className={`p-4 rounded-xl border bg-white space-y-3 transition-shadow ${ringCls('logo_colors')}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
                  Brand Image Logo Only Frame, Tint &amp; Custom Colors
                </h3>
                <p className="text-[11px] text-[#6B5E52]">
                  Customize container background, border, optional tint, padding, and corner radius for Image-Only Brand Logos.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 font-semibold text-[#7A241D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(logoColors.customColorsEnabled)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        logoColors: {...logoColors, customColorsEnabled: e.target.checked},
                      })
                    }
                    className="accent-[#7A241D]"
                  />
                  <span>Enable Custom Logo Frame</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setSettings({...settings, logoColors: {...DEFAULT_LOGO_COLORS_CONFIG}})
                  }
                  className="px-2.5 py-1 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[11px] font-semibold cursor-pointer"
                >
                  Reset Logo Style
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={onSaveNow}
                  className="px-3 py-1 rounded bg-[#7A241D] hover:bg-[#5E1A15] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <IsolatedHexField
                label="Logo Container BG"
                value={logoColors.imageBgColor || '#FFFFFF'}
                placeholder="#FFFFFF"
                onChange={(val) =>
                  setSettings({
                    ...settings,
                    logoColors: {...logoColors, customColorsEnabled: true, imageBgColor: val},
                  })
                }
              />
              <IsolatedHexField
                label="Logo Border Color"
                value={logoColors.imageBorderColor || '#E4D9C8'}
                placeholder="#E4D9C8"
                onChange={(val) =>
                  setSettings({
                    ...settings,
                    logoColors: {...logoColors, customColorsEnabled: true, imageBorderColor: val},
                  })
                }
              />
              <IsolatedHexField
                label="Image Tint Overlay"
                value={logoColors.imageTintColor || ''}
                placeholder="#7A241D"
                onChange={(val) =>
                  setSettings({
                    ...settings,
                    logoColors: {...logoColors, customColorsEnabled: true, imageTintColor: val},
                  })
                }
              />
              <div className="p-2.5 rounded-lg border border-[#E4D9C8] bg-[#FAF7F2]">
                <label className="block font-semibold text-[11px] text-[#1F1A16] mb-1.5">
                  Padding (px)
                </label>
                <input
                  type="number"
                  min={0}
                  max={32}
                  value={logoColors.imagePaddingPx}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      logoColors: {
                        ...logoColors,
                        customColorsEnabled: true,
                        imagePaddingPx: Math.max(0, Math.min(32, Number(e.target.value) || 0)),
                      },
                    })
                  }
                  className="w-full px-2 py-1 text-[11px] font-mono-tabular bg-white border border-[#E4D9C8] rounded"
                />
              </div>
              <div className="p-2.5 rounded-lg border border-[#E4D9C8] bg-[#FAF7F2]">
                <label className="block font-semibold text-[11px] text-[#1F1A16] mb-1.5">
                  Corner Radius (px)
                </label>
                <input
                  type="number"
                  min={0}
                  max={48}
                  value={logoColors.imageRoundedPx}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      logoColors: {
                        ...logoColors,
                        customColorsEnabled: true,
                        imageRoundedPx: Math.max(0, Math.min(48, Number(e.target.value) || 0)),
                      },
                    })
                  }
                  className="w-full px-2 py-1 text-[11px] font-mono-tabular bg-white border border-[#E4D9C8] rounded"
                />
              </div>
            </div>
          </div>

          {/* Isolated Product Description Palette */}
          <div
            id="color-section-product_desc_colors"
            className={`p-4 rounded-xl border bg-white space-y-3 transition-shadow ${ringCls('product_desc_colors')}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
                  Product Description &amp; Specification Table Custom Colors
                </h3>
                <p className="text-[11px] text-[#6B5E52]">
                  Isolates the full Product Description / Story / Spec tabs palette from global page theme switches.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 font-semibold text-[#7A241D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(productDescColors.customColorsEnabled)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        productDescriptionColors: {
                          ...productDescColors,
                          customColorsEnabled: e.target.checked,
                        },
                      })
                    }
                    className="accent-[#7A241D]"
                  />
                  <span>Enable Description Colors</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      productDescriptionColors: {...DEFAULT_PRODUCT_DESC_COLORS_CONFIG},
                    })
                  }
                  className="px-2.5 py-1 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[11px] font-semibold cursor-pointer"
                >
                  Reset Desc Colors
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={onSaveNow}
                  className="px-3 py-1 rounded bg-[#7A241D] hover:bg-[#5E1A15] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {(
                [
                  ['bgColor', 'Section Background'],
                  ['surfaceBgColor', 'Card / Spec BG'],
                  ['textColor', 'Description Text'],
                  ['mutedTextColor', 'Muted Label Text'],
                  ['accentColor', 'Tab & Accent Color'],
                  ['borderColor', 'Divider Border'],
                ] as const
              ).map(([field, label]) => (
                <IsolatedHexField
                  key={field}
                  label={label}
                  value={String(productDescColors[field] || '')}
                  placeholder={String(DEFAULT_PRODUCT_DESC_COLORS_CONFIG[field])}
                  onChange={(val) =>
                    setSettings({
                      ...settings,
                      productDescriptionColors: {
                        ...productDescColors,
                        customColorsEnabled: true,
                        [field]: val,
                      },
                    })
                  }
                />
              ))}
            </div>
          </div>

          {/* Isolated Product Detail Page Override + Category Page Colors Override */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-[#E4D9C8] bg-white space-y-3">
              <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
                    Single Product Page (PDP) Palette Override
                  </h3>
                  <p className="text-[11px] text-[#6B5E52]">
                    Overrides the 100 PDP Preset palette across single product pages.
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 font-semibold text-[#7A241D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(productPageColors.customColorsEnabled)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        productPageColors: {
                          ...productPageColors,
                          customColorsEnabled: e.target.checked,
                        },
                      })
                    }
                    className="accent-[#7A241D]"
                  />
                  <span>Enable</span>
                </label>
                <button
                  type="button"
                  disabled={saving}
                  onClick={onSaveNow}
                  className="px-3 py-1 rounded bg-[#7A241D] hover:bg-[#5E1A15] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(
                  [
                    ['bgColor', 'PDP Background'],
                    ['surfaceBgColor', 'Panel Surface'],
                    ['textColor', 'Main Text'],
                    ['mutedTextColor', 'Muted Text'],
                    ['accentColor', 'Accent Color'],
                    ['borderColor', 'Borders'],
                  ] as const
                ).map(([field, label]) => (
                  <IsolatedHexField
                    key={field}
                    label={label}
                    value={String(productPageColors[field] || '')}
                    placeholder={String(DEFAULT_PRODUCT_PAGE_COLORS_CONFIG[field])}
                    onChange={(val) =>
                      setSettings({
                        ...settings,
                        productPageColors: {
                          ...productPageColors,
                          customColorsEnabled: true,
                          [field]: val,
                        },
                      })
                    }
                  />
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[#E4D9C8] bg-white space-y-3">
              <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
                    Category Archive Page Custom Colors
                  </h3>
                  <p className="text-[11px] text-[#6B5E52]">
                    Custom palette override applied to `/category/...` archive pages (200 Styles).
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 font-semibold text-[#7A241D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(categoryPageCfg.customColorsEnabled)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        categoryPageConfig: {
                          ...categoryPageCfg,
                          customColorsEnabled: e.target.checked,
                        },
                      })
                    }
                    className="accent-[#7A241D]"
                  />
                  <span>Enable</span>
                </label>
                <button
                  type="button"
                  disabled={saving}
                  onClick={onSaveNow}
                  className="px-3 py-1 rounded bg-[#7A241D] hover:bg-[#5E1A15] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(
                  [
                    ['bgColor', 'Archive Background'],
                    ['surfaceBgColor', 'Card Surface'],
                    ['textColor', 'Main Text'],
                    ['mutedTextColor', 'Muted Text'],
                    ['accentColor', 'Accent Color'],
                    ['borderColor', 'Borders'],
                  ] as const
                ).map(([field, label]) => (
                  <IsolatedHexField
                    key={field}
                    label={label}
                    value={String(categoryPageCfg[field] || '')}
                    placeholder={String(DEFAULT_CATEGORY_PAGE_CONFIG[field])}
                    onChange={(val) =>
                      setSettings({
                        ...settings,
                        categoryPageConfig: {
                          ...categoryPageCfg,
                          customColorsEnabled: true,
                          [field]: val,
                        },
                      })
                    }
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Customer Testimonials & Google Business Profile Reviews Section Colors */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div
              id="color-section-testimonials_colors"
              className={`p-4 rounded-xl border bg-white space-y-3 transition-shadow ${ringCls('testimonials_colors')}`}
            >
              <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
                    Customer Testimonials Section Colors
                  </h3>
                  <p className="text-[11px] text-[#6B5E52]">
                    Overrides background, quote cards, text &amp; accent on the Testimonials band.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      homepage: {
                        ...settings.homepage,
                        testimonialConfig: {
                          ...(settings.homepage.testimonialConfig || {}),
                          bgColor: '',
                          cardBgColor: '',
                          textColor: '',
                          accentColor: '',
                        },
                      },
                    })
                  }
                  className="px-2.5 py-1 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[11px] font-semibold cursor-pointer"
                >
                  Reset
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={onSaveNow}
                  className="px-3 py-1 rounded bg-[#7A241D] hover:bg-[#5E1A15] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['bgColor', 'Section BG'],
                    ['cardBgColor', 'Quote Card BG'],
                    ['textColor', 'Quote Text Color'],
                    ['accentColor', 'Accent & Badges'],
                  ] as const
                ).map(([field, label]) => (
                  <IsolatedHexField
                    key={field}
                    label={label}
                    value={String(settings.homepage.testimonialConfig?.[field] || '')}
                    placeholder="#FAF7F2"
                    onChange={(val) =>
                      setSettings({
                        ...settings,
                        homepage: {
                          ...settings.homepage,
                          testimonialConfig: {
                            ...(settings.homepage.testimonialConfig || {}),
                            [field]: val,
                          },
                        },
                      })
                    }
                  />
                ))}
              </div>
            </div>

            <div
              id="color-section-google_reviews_colors"
              className={`p-4 rounded-xl border bg-white space-y-3 transition-shadow ${ringCls('google_reviews_colors')}`}
            >
              <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
                    Google Business Profile Reviews Colors
                  </h3>
                  <p className="text-[11px] text-[#6B5E52]">
                    Overrides background, review cards, text &amp; stars on the Google Reviews band.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    settings.homepage.googleReviews &&
                    setSettings({
                      ...settings,
                      homepage: {
                        ...settings.homepage,
                        googleReviews: {
                          ...settings.homepage.googleReviews,
                          bgColor: '',
                          cardBgColor: '',
                          textColor: '',
                          accentColor: '',
                        },
                      },
                    })
                  }
                  className="px-2.5 py-1 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[11px] font-semibold cursor-pointer"
                >
                  Reset
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={onSaveNow}
                  className="px-3 py-1 rounded bg-[#7A241D] hover:bg-[#5E1A15] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['bgColor', 'Section BG'],
                    ['cardBgColor', 'Review Card BG'],
                    ['textColor', 'Review Text Color'],
                    ['accentColor', 'Star & Accent Color'],
                  ] as const
                ).map(([field, label]) => (
                  <IsolatedHexField
                    key={field}
                    label={label}
                    value={String(settings.homepage.googleReviews?.[field] || '')}
                    placeholder="#FFFFFF"
                    onChange={(val) =>
                      settings.homepage.googleReviews &&
                      setSettings({
                        ...settings,
                        homepage: {
                          ...settings.homepage,
                          googleReviews: {
                            ...settings.homepage.googleReviews,
                            [field]: val,
                          },
                        },
                      })
                    }
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Dedicated Per-Action Button Overrides */}
          <div className="p-4 rounded-xl border border-[#E4D9C8] bg-white space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
                  Per-Button Custom Colors (Add to Cart, Buy Now, Checkout, Cart Drawer)
                </h3>
                <p className="text-[11px] text-[#6B5E52]">
                  Enable custom button overrides independent of the 200 Button Styles preset.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 font-semibold text-[#7A241D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(btnColors.customColorsEnabled)}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      buttonColors: {...btnColors, customColorsEnabled: e.target.checked},
                    })
                  }
                  className="accent-[#7A241D]"
                />
                <span>Enable Per-Button Overrides</span>
              </label>
              <button
                type="button"
                disabled={saving}
                onClick={onSaveNow}
                className="px-3 py-1 rounded bg-[#7A241D] hover:bg-[#5E1A15] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {(
                [
                  ['addToCart', 'Add to Cart'],
                  ['buyNow', 'Buy Now'],
                  ['checkout', 'Checkout'],
                  ['cart', 'Open Bag / Cart'],
                  ['primaryCta', 'Primary Store CTA'],
                ] as const
              ).map(([btnKey, btnLabel]) => {
                const spec = btnColors[btnKey] || {};
                const patchSpec = (prop: 'bgColor' | 'textColor' | 'borderColor', val: string) =>
                  setSettings({
                    ...settings,
                    buttonColors: {
                      ...btnColors,
                      customColorsEnabled: true,
                      [btnKey]: {...spec, [prop]: val},
                    },
                  });
                return (
                  <div
                    key={btnKey}
                    className="p-2.5 rounded-lg border border-[#E4D9C8] bg-[#FAF7F2] space-y-2"
                  >
                    <p className="font-semibold text-[#1F1A16]">{btnLabel}</p>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-[#6B5E52]">BG</span>
                      <input
                        type="color"
                        value={spec.bgColor || '#7A241D'}
                        onChange={(e) => patchSpec('bgColor', e.target.value.toUpperCase())}
                        className="w-7 h-5 cursor-pointer rounded border border-[#CDBEAA]"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-[#6B5E52]">Text</span>
                      <input
                        type="color"
                        value={spec.textColor || '#FFFFFF'}
                        onChange={(e) => patchSpec('textColor', e.target.value.toUpperCase())}
                        className="w-7 h-5 cursor-pointer rounded border border-[#CDBEAA]"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-[#6B5E52]">Border</span>
                      <input
                        type="color"
                        value={spec.borderColor || '#7A241D'}
                        onChange={(e) => patchSpec('borderColor', e.target.value.toUpperCase())}
                        className="w-7 h-5 cursor-pointer rounded border border-[#CDBEAA]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Typography Families, Base Sizes & Per-Element Pixel Size Studio */}
      <div
        id="color-section-typography_sizes"
        className={`p-4 rounded-xl border bg-white space-y-4 transition-shadow ${ringCls('typography_sizes')}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
              Typography Families &amp; Exact Pixel Font Sizes (px)
            </h3>
            <p className="text-[11px] text-[#6B5E52]">
              Configure H1, H2, Body copy, Category titles/subtitles, Product titles, Prices &amp; Description sizes in pixels.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {settings && setSettings && (
              <button
                type="button"
                onClick={() =>
                  setSettings({...settings, typographySizes: {...DEFAULT_TYPOGRAPHY_SIZES_CONFIG}})
                }
                className="px-2.5 py-1 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[11px] font-semibold cursor-pointer"
              >
                Reset Pixel Sizes
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={onSaveNow}
              className="px-3 py-1 rounded bg-[#7A241D] hover:bg-[#5E1A15] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2.5">
            <p className="font-semibold text-[#7A241D]">H1 Main Hero &amp; Product Detail Headings</p>
            <FontPickerWithPreview
              value={activeTheme.h1Font}
              onChange={(nextFont) => onUpdateTheme({...activeTheme, h1Font: nextFont})}
              bold={Boolean(activeTheme.h1Bold)}
              onToggleBold={(nextBold) => onUpdateTheme({...activeTheme, h1Bold: nextBold})}
              italic={Boolean(activeTheme.h1Italic)}
              onToggleItalic={(nextItalic) => onUpdateTheme({...activeTheme, h1Italic: nextItalic})}
              previewColor={activeTheme.h1Color}
              previewSizePx={activeTheme.h1SizePx}
              ariaLabel="H1 font family"
            />
            <div className="flex items-center gap-2">
              <label className="flex-1 flex items-center justify-between px-2 py-1 rounded bg-white border border-[#E4D9C8]">
                <span>Color</span>
                <input
                  type="color"
                  value={activeTheme.h1Color}
                  onChange={(e) => setColorField('h1Color', e.target.value.toUpperCase())}
                  className="w-6 h-5 cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-1 px-2 py-1 rounded bg-white border border-[#E4D9C8]">
                <span>px</span>
                <input
                  type="number"
                  min={20}
                  max={88}
                  value={activeTheme.h1SizePx}
                  onChange={(e) =>
                    onUpdateTheme({...activeTheme, h1SizePx: Number(e.target.value) || 44})
                  }
                  className="w-12 text-right tabular-nums"
                />
              </label>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2.5">
            <p className="font-semibold text-[#7A241D]">H2 Section &amp; Category Banner Headings</p>
            <FontPickerWithPreview
              value={activeTheme.h2Font}
              onChange={(nextFont) => onUpdateTheme({...activeTheme, h2Font: nextFont})}
              bold={Boolean(activeTheme.h2Bold)}
              onToggleBold={(nextBold) => onUpdateTheme({...activeTheme, h2Bold: nextBold})}
              italic={Boolean(activeTheme.h2Italic)}
              onToggleItalic={(nextItalic) => onUpdateTheme({...activeTheme, h2Italic: nextItalic})}
              previewColor={activeTheme.h2Color}
              previewSizePx={activeTheme.h2SizePx}
              ariaLabel="H2 font family"
            />
            <div className="flex items-center gap-2">
              <label className="flex-1 flex items-center justify-between px-2 py-1 rounded bg-white border border-[#E4D9C8]">
                <span>Color</span>
                <input
                  type="color"
                  value={activeTheme.h2Color}
                  onChange={(e) => setColorField('h2Color', e.target.value.toUpperCase())}
                  className="w-6 h-5 cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-1 px-2 py-1 rounded bg-white border border-[#E4D9C8]">
                <span>px</span>
                <input
                  type="number"
                  min={18}
                  max={64}
                  value={activeTheme.h2SizePx}
                  onChange={(e) =>
                    onUpdateTheme({...activeTheme, h2SizePx: Number(e.target.value) || 30})
                  }
                  className="w-12 text-right tabular-nums"
                />
              </label>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2.5">
            <p className="font-semibold text-[#7A241D]">Paragraph &amp; Body Copy</p>
            <FontPickerWithPreview
              value={activeTheme.bodyFont}
              onChange={(nextFont) => onUpdateTheme({...activeTheme, bodyFont: nextFont})}
              bold={Boolean(activeTheme.bodyBold)}
              onToggleBold={(nextBold) => onUpdateTheme({...activeTheme, bodyBold: nextBold})}
              italic={Boolean(activeTheme.bodyItalic)}
              onToggleItalic={(nextItalic) => onUpdateTheme({...activeTheme, bodyItalic: nextItalic})}
              previewColor={activeTheme.bodyColor}
              previewSizePx={activeTheme.bodySizePx}
              ariaLabel="Body font family"
            />
            <div className="flex items-center gap-2">
              <label className="flex-1 flex items-center justify-between px-2 py-1 rounded bg-white border border-[#E4D9C8]">
                <span>Color</span>
                <input
                  type="color"
                  value={activeTheme.bodyColor}
                  onChange={(e) => setColorField('bodyColor', e.target.value.toUpperCase())}
                  className="w-6 h-5 cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-1 px-2 py-1 rounded bg-white border border-[#E4D9C8]">
                <span>px</span>
                <input
                  type="number"
                  min={12}
                  max={24}
                  value={activeTheme.bodySizePx}
                  onChange={(e) =>
                    onUpdateTheme({...activeTheme, bodySizePx: Number(e.target.value) || 15})
                  }
                  className="w-12 text-right tabular-nums"
                />
              </label>
            </div>
          </div>
        </div>

        {settings && setSettings && (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 pt-2 border-t border-[#F3ECE1]">
            {(
              [
                ['h1SizePx', 'H1 Hero (px)', 20, 88],
                ['h2SizePx', 'H2 Heading (px)', 16, 64],
                ['bodySizePx', 'Body Copy (px)', 12, 24],
                ['categoryTitleSizePx', 'Category Title (px)', 16, 56],
                ['categorySubtitleSizePx', 'Cat Subtitle (px)', 11, 28],
                ['productTitleSizePx', 'Product Name (px)', 13, 44],
                ['productPriceSizePx', 'Product Price (px)', 13, 40],
                ['productDescSizePx', 'Description (px)', 12, 26],
              ] as const
            ).map(([field, label, minPx, maxPx]) => (
              <div
                key={field}
                className="p-2.5 rounded-lg border border-[#E4D9C8] bg-[#FAF7F2]"
              >
                <label className="block font-semibold text-[11px] text-[#1F1A16] mb-1 truncate">
                  {label}
                </label>
                <input
                  type="number"
                  min={minPx}
                  max={maxPx}
                  value={typoSizes[field]}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      typographySizes: {
                        ...typoSizes,
                        [field]: Math.max(
                          minPx,
                          Math.min(maxPx, Number(e.target.value) || DEFAULT_TYPOGRAPHY_SIZES_CONFIG[field]),
                        ),
                      },
                    })
                  }
                  className="w-full px-2 py-1 text-xs font-mono-tabular bg-white border border-[#E4D9C8] rounded text-[#1F1A16]"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
