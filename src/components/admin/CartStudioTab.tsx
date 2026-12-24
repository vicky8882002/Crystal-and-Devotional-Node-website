import {Check, ExternalLink, Palette, RefreshCw, Save, Search} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {
  CART_THEME_PRESETS,
  DEFAULT_CART_PAGE_CONFIG,
  getCartThemePreset,
  resolveCommercePalette,
  sanitizeCartPageConfig,
  type CartLayoutFamily,
  type CartPageConfig,
} from '../../lib/cartCheckoutThemes.ts';
import type {StoreSettings} from '../../lib/storeTypes.ts';

interface CartStudioTabProps {
  settings: StoreSettings;
  setSettings: React.Dispatch<React.SetStateAction<StoreSettings | null>>;
  saving: boolean;
  onSaveSettings: (nextSettings: StoreSettings) => Promise<void>;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
}

const FAMILY_LABELS: Array<{id: 'all' | CartLayoutFamily; label: string}> = [
  {id: 'all', label: 'All 100 Themes'},
  {id: 'classic_split', label: 'Classic Split'},
  {id: 'editorial_wide', label: 'Editorial Wide'},
  {id: 'compact_table', label: 'Compact Table'},
  {id: 'card_stack', label: 'Card Stack'},
  {id: 'minimal_list', label: 'Minimal List'},
  {id: 'sticky_sidebar', label: 'Left Summary'},
  {id: 'marketplace_grid', label: 'Marketplace'},
  {id: 'bordered_ledger', label: 'Double Ledger'},
  {id: 'soft_rounded', label: 'Soft Rounded'},
  {id: 'heritage_temple', label: 'Heritage Sanctum'},
];

export function CartStudioTab({
  settings,
  setSettings,
  saving,
  onSaveSettings,
  onFeedback,
  onError,
}: CartStudioTabProps) {
  const [draft, setDraft] = useState<CartPageConfig>(() =>
    sanitizeCartPageConfig(settings.cartPageConfig || DEFAULT_CART_PAGE_CONFIG),
  );
  const [familyFilter, setFamilyFilter] = useState<'all' | CartLayoutFamily>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setDraft(sanitizeCartPageConfig(settings.cartPageConfig || DEFAULT_CART_PAGE_CONFIG));
  }, [settings.cartPageConfig]);

  const activePreset = useMemo(() => getCartThemePreset(draft.themeId), [draft.themeId]);
  const activePalette = useMemo(
    () => resolveCommercePalette(activePreset.palette, draft),
    [activePreset, draft],
  );

  const filteredThemes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CART_THEME_PRESETS.filter((preset) => {
      if (familyFilter !== 'all' && preset.family !== familyFilter) return false;
      if (!q) return true;
      return `${preset.code} ${preset.name} ${preset.familyLabel} ${preset.paletteName}`
        .toLowerCase()
        .includes(q);
    });
  }, [familyFilter, searchQuery]);

  function updateField<K extends keyof CartPageConfig>(key: K, value: CartPageConfig[K]) {
    setDraft((prev) => ({...prev, [key]: value}));
  }

  async function handleSave() {
    try {
      const clean = sanitizeCartPageConfig(draft);
      setDraft(clean);
      const nextSettings: StoreSettings = {...settings, cartPageConfig: clean};
      setSettings(nextSettings);
      await onSaveSettings(nextSettings);
      onFeedback(`Saved Cart Page settings (Theme ${activePreset.code} — ${activePreset.name}).`);
    } catch {
      onError('Could not save Cart Page settings.');
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
            Cart Page Studio (100 Themes)
          </h2>
          <p className="text-xs text-[#6B5E52] mt-1">
            Customize the dedicated <code className="px-1 py-0.5 bg-[#FAF7F2] rounded">/cart</code>{' '}
            page independently from Checkout with 100 themes, custom colors, copy, and section toggles.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/cart"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1F1A16] bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg hover:bg-[#F3ECE1] whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open /cart</span>
          </a>
          <button
            type="button"
            onClick={() => setDraft(DEFAULT_CART_PAGE_CONFIG)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#6B5E52] border border-[#E4D9C8] rounded-lg hover:bg-[#FAF7F2] cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-lg disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Cart Page'}</span>
          </button>
        </div>
      </div>

      {/* Live Mini Preview */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#6B5E52]">
            Live Cart Theme Preview · {activePreset.code} ({activePreset.name})
          </span>
          <span className="text-[11px] text-[#6B5E52]">
            Summary: {activePreset.summaryPosition} · Density: {activePreset.density} · Border:{' '}
            {activePreset.cardBorderStyle}
          </span>
        </div>
        <div
          style={{backgroundColor: activePalette.pageBg, borderColor: activePalette.border, color: activePalette.text}}
          className={`p-4 border ${activePreset.radiusClass} transition-colors`}
        >
          <div className="flex items-center justify-between pb-3 mb-3 border-b" style={{borderColor: activePalette.border}}>
            <div>
              <p className="font-display text-lg font-semibold leading-tight">{draft.pageTitle || 'Shopping Cart'}</p>
              <p style={{color: activePalette.muted}} className="text-[11px]">{draft.pageSubtitle}</p>
            </div>
            {draft.showCurrencySwitcher && (
              <span
                style={{backgroundColor: activePalette.subtleBg, borderColor: activePalette.border, color: activePalette.text}}
                className="px-2 py-1 text-[10px] font-semibold border rounded"
              >
                INR ₹ · USD $
              </span>
            )}
          </div>
          <div
            className={`grid gap-3 ${
              activePreset.summaryPosition === 'bottom' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'
            }`}
          >
            <div
              style={{backgroundColor: activePalette.surfaceBg, borderColor: activePalette.border}}
              className={`border ${activePreset.radiusClass} p-3 space-y-2 ${
                activePreset.summaryPosition === 'bottom' ? '' : 'md:col-span-2'
              } ${activePreset.summaryPosition === 'left' ? 'md:order-2' : ''}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div style={{backgroundColor: activePalette.subtleBg, borderColor: activePalette.border}} className="w-10 h-10 rounded border" />
                  <div>
                    <p className="text-xs font-semibold">Sample Sacred Product</p>
                    <p style={{color: activePalette.muted}} className="text-[10px]">Qty 1 · Standard</p>
                  </div>
                </div>
                <span className="text-xs font-bold tabular-nums">₹2,499</span>
              </div>
              {draft.showTrustStrip && (
                <p style={{color: activePalette.muted}} className="text-[10px] pt-2 border-t" >
                  Fast Shipping · Lab Certified · Instant Invoice
                </p>
              )}
            </div>
            <div
              style={{backgroundColor: activePalette.surfaceBg, borderColor: activePalette.border}}
              className={`border ${activePreset.radiusClass} p-3 space-y-2 ${
                activePreset.summaryPosition === 'left' ? 'md:order-1' : ''
              }`}
            >
              <p className="text-xs font-semibold">Cart Summary</p>
              {draft.showCouponBox && (
                <div style={{backgroundColor: activePalette.subtleBg, borderColor: activePalette.border}} className="px-2 py-1 text-[10px] border rounded">
                  Coupon code box
                </div>
              )}
              <div className="flex justify-between text-xs font-bold pt-1">
                <span>Total</span>
                <span>₹2,499</span>
              </div>
              <div
                style={{backgroundColor: activePalette.accent, color: activePalette.accentText}}
                className={`py-1.5 text-center text-[11px] font-semibold ${activePreset.radiusClass}`}
              >
                {draft.proceedButtonText || 'Proceed to Checkout'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Theme Gallery (100 Themes) */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[#1F1A16]">
            Choose From 100 Cart Page Themes ({filteredThemes.length} shown)
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#6B5E52] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search theme name or code..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#E4D9C8] rounded-lg bg-[#FAF7F2]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FAMILY_LABELS.map((fam) => {
            const active = familyFilter === fam.id;
            return (
              <button
                key={fam.id}
                type="button"
                onClick={() => setFamilyFilter(fam.id)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#7A241D] text-white border-[#7A241D]'
                    : 'bg-[#FAF7F2] text-[#4A3F35] border-[#E4D9C8] hover:border-[#9A6F26]'
                }`}
              >
                {fam.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
          {filteredThemes.map((preset) => {
            const selected = draft.themeId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => updateField('themeId', preset.id)}
                className={`text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                  selected
                    ? 'border-[#7A241D] ring-2 ring-[#7A241D]/20 bg-[#FDF7F2]'
                    : 'border-[#E4D9C8] hover:border-[#9A6F26] bg-white'
                }`}
              >
                <div
                  style={{backgroundColor: preset.palette.pageBg, borderColor: preset.palette.border}}
                  className="h-14 rounded border p-1.5 flex flex-col justify-between mb-2"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      style={{backgroundColor: preset.palette.headerBg}}
                      className="h-2 w-10 rounded-xs"
                    />
                    <span
                      style={{backgroundColor: preset.palette.accent}}
                      className="w-3 h-3 rounded-full"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <span
                      style={{backgroundColor: preset.palette.surfaceBg, borderColor: preset.palette.border}}
                      className={`h-6 col-span-2 border rounded-xs ${
                        preset.summaryPosition === 'left' ? 'order-2' : ''
                      }`}
                    />
                    <span
                      style={{backgroundColor: preset.palette.accent}}
                      className={`h-6 rounded-xs ${
                        preset.summaryPosition === 'left' ? 'order-1' : ''
                      }`}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold text-[#7A241D] tabular-nums">{preset.code}</span>
                  {selected && <Check className="w-3.5 h-3.5 text-[#7A241D]" />}
                </div>
                <p className="text-[11px] font-semibold text-[#1F1A16] truncate">{preset.familyLabel}</p>
                <p className="text-[10px] text-[#6B5E52] truncate">{preset.paletteName}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Colors + Text & Visibility Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1F1A16] flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-[#7A241D]" />
              Custom Cart Colors Override
            </h3>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={draft.customColorsEnabled}
                onChange={(e) => updateField('customColorsEnabled', e.target.checked)}
                className="w-4 h-4 accent-[#7A241D]"
              />
              <span>Enable</span>
            </label>
          </div>
          <div className={`grid grid-cols-2 gap-3 ${draft.customColorsEnabled ? '' : 'opacity-50 pointer-events-none'}`}>
            {(
              [
                ['customPageBg', 'Page Background'],
                ['customSurfaceBg', 'Card Surface'],
                ['customAccentColor', 'Accent / Button'],
                ['customAccentTextColor', 'Button Text'],
                ['customTextColor', 'Body Text'],
                ['customBorderColor', 'Borders'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="space-y-1 text-xs font-medium text-[#4A3F35]">
                <span>{label}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={draft[key]}
                    onChange={(e) => updateField(key, e.target.value)}
                    className="w-8 h-8 rounded border border-[#E4D9C8] cursor-pointer"
                  />
                  <input
                    type="text"
                    value={draft[key]}
                    onChange={(e) => updateField(key, e.target.value)}
                    className="flex-1 px-2 py-1 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
              </label>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#1F1A16]">Cart Copy &amp; Section Visibility</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs font-medium text-[#4A3F35] space-y-1">
              <span>Page Title</span>
              <input
                type="text"
                value={draft.pageTitle}
                onChange={(e) => updateField('pageTitle', e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </label>
            <label className="text-xs font-medium text-[#4A3F35] space-y-1">
              <span>Proceed Button Text</span>
              <input
                type="text"
                value={draft.proceedButtonText}
                onChange={(e) => updateField('proceedButtonText', e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </label>
            <label className="text-xs font-medium text-[#4A3F35] space-y-1 sm:col-span-2">
              <span>Page Subtitle</span>
              <input
                type="text"
                value={draft.pageSubtitle}
                onChange={(e) => updateField('pageSubtitle', e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </label>
            <label className="text-xs font-medium text-[#4A3F35] space-y-1">
              <span>Continue Shopping Text</span>
              <input
                type="text"
                value={draft.continueShoppingText}
                onChange={(e) => updateField('continueShoppingText', e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </label>
            <label className="text-xs font-medium text-[#4A3F35] space-y-1">
              <span>Empty Cart Heading</span>
              <input
                type="text"
                value={draft.emptyTitle}
                onChange={(e) => updateField('emptyTitle', e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E4D9C8]">
            {(
              [
                ['showCouponBox', 'Coupon Box'],
                ['showTrustStrip', 'Trust Badges Strip'],
                ['showCrossSells', 'Recommended Cross-Sells'],
                ['showPairedOffers', 'Paired Offers'],
                ['showCurrencySwitcher', 'Currency Switcher'],
                ['showShippingEstimateHint', 'Shipping Hint'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-2 text-xs text-[#4A3F35] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft[key]}
                  onChange={(e) => updateField(key, e.target.checked)}
                  className="w-3.5 h-3.5 accent-[#7A241D]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
