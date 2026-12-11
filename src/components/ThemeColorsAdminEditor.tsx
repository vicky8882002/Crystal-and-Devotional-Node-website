import {Lock, Palette, RotateCcw} from 'lucide-react';
import {useState} from 'react';
import type {ThemeTypographyAndColorConfig} from '../lib/storeTypes.ts';
import {
  DEFAULT_THEME_CONFIG,
  isThemeFieldOverridden,
  OFFWHITE_EMERALD_GOLD_THEME_PRESET,
  THEME_FONT_OPTIONS,
  type ThemeStringField,
} from '../lib/themeAndBuilder.ts';

interface ThemeColorsAdminEditorProps {
  activeTheme: ThemeTypographyAndColorConfig;
  saving: boolean;
  onUpdateTheme: (nextTheme: ThemeTypographyAndColorConfig) => void;
  onSaveNow: () => void;
}

interface ColorGroupSpec {
  id: string;
  title: string;
  description: string;
  fields: Array<{key: ThemeStringField; label: string}>;
}

const COLOR_GROUPS: ColorGroupSpec[] = [
  {
    id: 'product',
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
    id: 'hyperlinks_buttons',
    title: 'Hyperlinks, Primary / Secondary Buttons & Form Inputs',
    description:
      'Overrides text hyperlinks (View All, Filter & Sort, Breadcrumbs, Story Links), CTA buttons, and storefront form fields.',
    fields: [
      {key: 'linkColor', label: 'Hyperlink Text'},
      {key: 'linkHoverColor', label: 'Hyperlink Hover'},
      {key: 'primaryBtnBgColor', label: 'Primary Button BG'},
      {key: 'primaryBtnTextColor', label: 'Primary Button Text'},
      {key: 'secondaryBtnBgColor', label: 'Secondary Btn BG'},
      {key: 'secondaryBtnTextColor', label: 'Secondary Btn Text'},
      {key: 'secondaryBtnBorderColor', label: 'Secondary Btn Border'},
      {key: 'inputBgColor', label: 'Form Input BG'},
      {key: 'inputBorderColor', label: 'Form Input Border'},
      {key: 'inputTextColor', label: 'Form Input Text'},
    ],
  },
  {
    id: 'category_showcase',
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
    id: 'core_layout',
    title: 'Header, Top Bar, Footer, Canvas & Borders',
    description:
      'Core site chrome colors: sticky header, top announcement bar, footer columns & links, page canvas, card surfaces, muted labels, and primary accent.',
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
      {key: 'pageBgColor', label: 'Page Canvas BG'},
      {key: 'surfaceBgColor', label: 'Card Surface BG'},
      {key: 'cardBorderColor', label: 'Card Borders'},
      {key: 'primaryAccentColor', label: 'Primary Accent'},
      {key: 'mutedTextColor', label: 'Muted Helper Text'},
    ],
  },
  {
    id: 'countdown_trust',
    title: 'Countdown Timers & Trust Guarantee Strip (Extras)',
    description:
      'Customizes card/detail/page countdown timer bars and homepage Trust & Authenticity strip icon/text colors.',
    fields: [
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
  field: ThemeStringField;
  label: string;
  value: string;
  isOverridden: boolean;
  onChange: (val: string) => void;
  onResetField: () => void;
}) {
  const [draftHex, setDraftHex] = useState<string | null>(null);
  const safePickerValue = /^#[0-9a-fA-F]{6}$/.test(value)
    ? value
    : (DEFAULT_THEME_CONFIG[field] as string) || '#1F1A16';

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
        {isOverridden && (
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

export function ThemeColorsAdminEditor({
  activeTheme,
  saving,
  onUpdateTheme,
  onSaveNow,
}: ThemeColorsAdminEditorProps) {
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

  return (
    <div
      id="storefront-theme-colors-typography"
      className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-4">
        <div className="flex items-start gap-2.5 max-w-3xl">
          <Palette className="w-5 h-5 text-[#7A241D] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
              Storefront Theme Colors &amp; Typography (Header, Footer, H1, H2, Paragraph)
            </h2>
            <p className="text-xs text-[#6B5E52] mt-0.5">
              Customize &amp; override every storefront color—including Product Headlines, Category Tags, Product Excerpts, Hyperlinks, Left/Right Category Banner Icons, Text Upon Banners, Buttons, Countdowns, and Presets.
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
            {saving ? 'Saving...' : 'Save Theme Colors'}
          </button>
        </div>
      </div>

      {/* 1-Click Signature Theme Option: Off-White BG + Deep Emerald Green Text + Soft Gold Buttons */}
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
              Apply this palette to the entire site (Header, Footer, Categories, Typography &amp; Buttons) or target just Header, Footer, or Category Showcase. Preserved across theme shifts until reset.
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
            className="px-3 py-1.5 rounded font-semibold bg-[#DFC178] hover:brightness-95 text-[#063B2B] border border-[#C8A85C] cursor-pointer"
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
            className="px-2.5 py-1.5 rounded font-semibold bg-white text-[#0B4F3A] border border-[#0B4F3A]/30 hover:border-[#0B4F3A] cursor-pointer"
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
            className="px-2.5 py-1.5 rounded font-semibold bg-white text-[#0B4F3A] border border-[#0B4F3A]/30 hover:border-[#0B4F3A] cursor-pointer"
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
            className="px-2.5 py-1.5 rounded font-semibold bg-white text-[#0B4F3A] border border-[#0B4F3A]/30 hover:border-[#0B4F3A] cursor-pointer"
          >
            Footer Only
          </button>
        </div>
      </div>

      {/* Separate Storefront & Section Background Color Overrides */}
      <div className="p-4 rounded-xl border border-[#DFC99B] bg-[#FFFDF8] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
              Separate Storefront &amp; Section Background Colors (Protected Across Style Changes)
            </h3>
            <p className="text-[11px] text-[#6B5E52]">
              Change Page Canvas, Cards, Header, Footer, Hero, Categories, Story &amp; Timer backgrounds independently. Changing any theme or style will NOT overwrite your custom backgrounds until reset.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              resetGroup([
                {key: 'pageBgColor'},
                {key: 'surfaceBgColor'},
                {key: 'headerBgColor'},
                {key: 'footerBgColor'},
                {key: 'heroBgColor'},
                {key: 'categoryCardBgColor'},
                {key: 'storyBannerBgColor'},
                {key: 'countdownBgColor'},
              ])
            }
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[11px] font-semibold text-[#4A3F35] hover:border-[#7A241D] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset All Backgrounds</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {(
            [
              {key: 'pageBgColor', label: 'Page Canvas BG'},
              {key: 'surfaceBgColor', label: 'Card Surface BG'},
              {key: 'headerBgColor', label: 'Header BG'},
              {key: 'footerBgColor', label: 'Footer BG'},
              {key: 'heroBgColor', label: 'Hero Banner BG'},
              {key: 'categoryCardBgColor', label: 'Category Tile BG'},
              {key: 'storyBannerBgColor', label: 'Story Banner BG'},
              {key: 'countdownBgColor', label: 'Countdown BG'},
            ] as const
          ).map((item) => (
            <ColorFieldCell
              key={item.key}
              field={item.key}
              label={item.label}
              value={String(activeTheme[item.key] || DEFAULT_THEME_CONFIG[item.key] || '#FAF7F2')}
              isOverridden={isThemeFieldOverridden(activeTheme, item.key)}
              onChange={(val) => setColorField(item.key, val)}
              onResetField={() => resetSingleField(item.key)}
            />
          ))}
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
              Forces every swatch below to override 100 Menu/Footer/Product-Page presets across all pages. Even without this, any single color you pick automatically overrides.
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
              Preserve My Custom Color Overrides When Switching 200 Themes
            </span>
            <span className="block text-[11px] text-[#6B5E52] mt-0.5">
              When checked, clicking &ldquo;Apply Theme Shift&rdquo; keeps your customized product, hyperlink, category icon, and banner overlay colors intact.
            </span>
          </span>
        </label>
      </div>

      {/* Compact Live Preview Strip for Category Showcase Icons & Text Upon Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div
          className="rounded-xl border p-4 flex flex-col items-center justify-center text-center gap-2"
          style={{
            backgroundColor: activeTheme.pageBgColor || '#FAF7F2',
            borderColor: activeTheme.cardBorderColor || '#E4D9C8',
          }}
        >
          <div className="flex items-center justify-center gap-3">
            <span className="w-8 h-px" style={{backgroundColor: activeTheme.categoryIconLineColor || '#B58938'}} />
            <span
              className="w-8 h-8 rounded-full border inline-flex items-center justify-center text-sm font-bold"
              style={{
                backgroundColor: activeTheme.categoryIconBgColor || '#FAF7F2',
                borderColor: activeTheme.categoryIconBorderColor || '#DFC99B',
                color: activeTheme.categoryIconColor || '#7A241D',
              }}
            >
              ॐ
            </span>
            <div>
              <p
                className="text-[10px] font-semibold uppercase tracking-[0.16em]"
                style={{color: activeTheme.categoryShowcaseEyebrowColor || '#9A6F26'}}
              >
                Category Showcase
              </p>
              <p
                className="font-display text-xl font-semibold leading-tight"
                style={{color: activeTheme.categoryShowcaseTitleColor || '#1F1A16'}}
              >
                Category Banner Name
              </p>
            </div>
            <span
              className="w-8 h-8 rounded-full border inline-flex items-center justify-center text-sm font-bold"
              style={{
                backgroundColor: activeTheme.categoryIconBgColor || '#FAF7F2',
                borderColor: activeTheme.categoryIconBorderColor || '#DFC99B',
                color: activeTheme.categoryIconColor || '#7A241D',
              }}
            >
              ✦
            </span>
            <span className="w-8 h-px" style={{backgroundColor: activeTheme.categoryIconLineColor || '#B58938'}} />
          </div>
          <p className="text-[11px]" style={{color: activeTheme.categoryShowcaseSubtitleColor || '#6B5E52'}}>
            Preview of left/right icon colors, lines, category banner title &amp; hyperlink:{' '}
            <span className="underline font-semibold" style={{color: activeTheme.linkColor || '#7A241D'}}>
              View All Offerings →
            </span>
          </p>
        </div>

        <div
          className="rounded-xl border p-4 relative overflow-hidden flex flex-col justify-center gap-1"
          style={{
            backgroundColor: activeTheme.bannerOverlayScrimColor || '#1F1A16',
            borderColor: activeTheme.cardBorderColor || '#E4D9C8',
          }}
        >
          <p
            className="text-[10px] font-semibold uppercase tracking-[0.14em]"
            style={{color: activeTheme.bannerEyebrowColor || '#E8C67A'}}
          >
            Banner Eyebrow Overlay
          </p>
          <p
            className="font-display text-xl font-semibold leading-tight"
            style={{color: activeTheme.bannerTitleColor || '#FAF7F2'}}
          >
            Text Upon Banner Name &amp; Headlines
          </p>
          <p className="text-[11px]" style={{color: activeTheme.bannerSubtitleColor || '#E4D9C8'}}>
            Banner overlay subtitle preview with custom CTA colors:{' '}
            <span
              className="inline-block ml-1 px-2 py-0.5 rounded font-semibold text-[10px]"
              style={{
                backgroundColor: activeTheme.bannerCtaBgColor || '#FAF7F2',
                color: activeTheme.bannerCtaTextColor || '#1F1A16',
              }}
            >
              Shop Banner CTA
            </span>
          </p>
        </div>
      </div>

      {/* Granular Color Groups */}
      <div className="space-y-5">
        {COLOR_GROUPS.map((grp) => (
          <div
            key={grp.id}
            className="p-4 rounded-xl border border-[#E4D9C8] bg-white space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
                  {grp.title}
                </h3>
                <p className="text-[11px] text-[#6B5E52]">{grp.description}</p>
              </div>
              <button
                type="button"
                onClick={() => resetGroup(grp.fields)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[11px] font-semibold text-[#4A3F35] hover:border-[#7A241D] cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Group</span>
              </button>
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

      {/* H1, H2, Paragraph Font Families, Colors & Pixel Sizes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#F3ECE1]">
        <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2">
          <p className="font-semibold text-[#7A241D]">H1 Main Hero &amp; Product Detail Headings</p>
          <select
            value={activeTheme.h1Font}
            onChange={(e) => onUpdateTheme({...activeTheme, h1Font: e.target.value})}
            className="w-full px-2.5 py-1.5 rounded border border-[#E4D9C8] bg-white"
          >
            {THEME_FONT_OPTIONS.map((f) => (
              <option key={f.name} value={f.name}>
                {f.name} ({f.category})
              </option>
            ))}
          </select>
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

        <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2">
          <p className="font-semibold text-[#7A241D]">H2 Section &amp; Category Banner Headings</p>
          <select
            value={activeTheme.h2Font}
            onChange={(e) => onUpdateTheme({...activeTheme, h2Font: e.target.value})}
            className="w-full px-2.5 py-1.5 rounded border border-[#E4D9C8] bg-white"
          >
            {THEME_FONT_OPTIONS.map((f) => (
              <option key={f.name} value={f.name}>
                {f.name} ({f.category})
              </option>
            ))}
          </select>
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

        <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2">
          <p className="font-semibold text-[#7A241D]">Paragraph &amp; Body Copy</p>
          <select
            value={activeTheme.bodyFont}
            onChange={(e) => onUpdateTheme({...activeTheme, bodyFont: e.target.value})}
            className="w-full px-2.5 py-1.5 rounded border border-[#E4D9C8] bg-white"
          >
            {THEME_FONT_OPTIONS.map((f) => (
              <option key={f.name} value={f.name}>
                {f.name} ({f.category})
              </option>
            ))}
          </select>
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
    </div>
  );
}
