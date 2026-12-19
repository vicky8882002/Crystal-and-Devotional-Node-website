import {Plus, Ruler, ShoppingBag, Search, Sparkles, Trash2} from 'lucide-react';
import {useState} from 'react';
import {
  AJAX_SEARCH_100_STYLES,
  AJAX_SEARCH_ARCHETYPES_10,
  BUTTON_200_STYLES,
  BUTTON_ARCHETYPES_20,
  CART_WIDGET_100_STYLES,
  CART_WIDGET_ARCHETYPES_10,
  PRODUCT_DESCRIPTION_100_STYLES,
  PRODUCT_DESC_ARCHETYPES_10,
  PRODUCT_PAGE_100_STYLES,
  PRODUCT_PAGE_ARCHETYPES_10,
  PRODUCT_REVIEW_100_STYLES,
  PRODUCT_REVIEW_ARCHETYPES_10,
  SIZE_CHART_PRESETS,
  createSizeChartFromPreset,
  getAjaxSearchStylePreset,
  getButtonStylePreset,
  getCartWidgetStylePreset,
  getProductDescriptionStylePreset,
  getProductPageStylePreset,
  getProductReviewStylePreset,
} from '../../lib/commerceDesignPresets.ts';
import {
  DEFAULT_STOREFRONT_FEATURES,
  type AjaxSearchPlacement,
  type ButtonCustomColorsConfig,
  type CartWidgetPlacement,
  type ProductPageColorOverrideConfig,
  type ProductSizeChart,
  type SizeChartPresetKey,
  type StoreSettings,
  type StorefrontFeaturesConfig,
} from '../../lib/storeTypes.ts';
import {
  DEFAULT_BUTTON_COLORS_CONFIG,
  DEFAULT_PRODUCT_PAGE_COLORS_CONFIG,
  OFFWHITE_EMERALD_GOLD_BUTTON_COLORS,
  OFFWHITE_EMERALD_GOLD_PDP_COLORS,
} from '../../lib/themeAndBuilder.ts';

interface SizeChartEditorPanelProps {
  heading: string;
  subtitle?: string;
  value?: ProductSizeChart;
  optionNames?: string[];
  defaultOptionName?: string;
  onChange: (next: ProductSizeChart | undefined) => void;
}

export function SizeChartEditorPanel({
  heading,
  subtitle,
  value,
  optionNames = [],
  defaultOptionName,
  onChange,
}: SizeChartEditorPanelProps) {
  const applyPreset = (presetKey: SizeChartPresetKey) => {
    onChange(createSizeChartFromPreset(presetKey, defaultOptionName));
  };

  if (!value) {
    return (
      <div className="p-3.5 rounded-lg border border-dashed border-[#CDBEAA] bg-[#FAF7F2] space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-semibold text-[#1F1A16] flex items-center gap-1.5">
              <Ruler className="w-3.5 h-3.5 text-[#7A241D]" />
              <span>{heading}</span>
            </p>
            {subtitle && <p className="text-[11px] text-[#6B5E52]">{subtitle}</p>}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(SIZE_CHART_PRESETS) as SizeChartPresetKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                className="px-2.5 py-1 rounded bg-white border border-[#CDBEAA] hover:border-[#7A241D] font-semibold text-[#1F1A16] cursor-pointer"
              >
                + {SIZE_CHART_PRESETS[key].label}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const updateColumnHeader = (colIdx: number, text: string) => {
    const nextCols = [...value.columns];
    nextCols[colIdx] = text;
    onChange({...value, columns: nextCols});
  };

  const addColumn = () => {
    if (value.columns.length >= 10) return;
    const nextCols = [...value.columns, `Col ${value.columns.length + 1}`];
    const nextRows = value.rows.map((r) => [...r, '-']);
    onChange({...value, columns: nextCols, rows: nextRows});
  };

  const removeColumn = (colIdx: number) => {
    if (value.columns.length <= 2) return;
    const nextCols = value.columns.filter((_, idx) => idx !== colIdx);
    const nextRows = value.rows.map((r) => r.filter((_, idx) => idx !== colIdx));
    onChange({...value, columns: nextCols, rows: nextRows});
  };

  const updateCell = (rowIdx: number, colIdx: number, val: string) => {
    const nextRows = value.rows.map((r, rI) =>
      rI === rowIdx ? r.map((c, cI) => (cI === colIdx ? val : c)) : r,
    );
    onChange({...value, rows: nextRows});
  };

  const addRow = () => {
    onChange({
      ...value,
      rows: [...value.rows, value.columns.map((_, idx) => (idx === 0 ? 'New' : '-'))],
    });
  };

  const removeRow = (rowIdx: number) => {
    if (value.rows.length <= 1) return;
    onChange({...value, rows: value.rows.filter((_, idx) => idx !== rowIdx)});
  };

  return (
    <div className="p-4 rounded-xl border border-[#DFC48C] bg-[#FFFDF8] space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4D9C8] pb-2">
        <div className="flex items-center gap-2">
          <Ruler className="w-4 h-4 text-[#7A241D]" />
          <span className="font-semibold text-[#1F1A16]">{heading}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold">
            <input
              type="checkbox"
              checked={value.enabled !== false}
              onChange={(e) => onChange({...value, enabled: e.target.checked})}
              className="accent-[#7A241D]"
            />
            <span>Visible on Storefront</span>
          </label>
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#7A241D]/30 text-[#7A241D] hover:bg-white cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>Remove Chart</span>
          </button>
        </div>
      </div>

      {/* Template Loader & Title */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <div className="sm:col-span-4">
          <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
            Load Template Preset (Shoes, Shirt, T-Shirt...)
          </label>
          <select
            value={value.presetKey}
            onChange={(e) => applyPreset(e.target.value as SizeChartPresetKey)}
            className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
          >
            {(Object.keys(SIZE_CHART_PRESETS) as SizeChartPresetKey[]).map((key) => (
              <option key={key} value={key}>
                {SIZE_CHART_PRESETS[key].label}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-5">
          <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
            Chart Modal / Section Title
          </label>
          <input
            type="text"
            value={value.title}
            onChange={(e) => onChange({...value, title: e.target.value})}
            className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white font-semibold"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
            Linked Option Name
          </label>
          {optionNames.length > 0 ? (
            <select
              value={value.linkedOptionName || ''}
              onChange={(e) => onChange({...value, linkedOptionName: e.target.value})}
              className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
            >
              <option value="">Any / General Size Chart</option>
              {optionNames.map((n) => (
                <option key={n} value={n}>
                  Option: {n}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={value.linkedOptionName || ''}
              onChange={(e) => onChange({...value, linkedOptionName: e.target.value})}
              placeholder="e.g. Size"
              className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
            />
          )}
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
          Measurement Note (cm / inches)
        </label>
        <input
          type="text"
          value={value.unitNote || ''}
          onChange={(e) => onChange({...value, unitNote: e.target.value})}
          placeholder="All measurements in inches unless stated..."
          className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
        />
      </div>

      {/* Editable Grid Table */}
      <div className="overflow-x-auto border border-[#E4D9C8] rounded-lg bg-white">
        <table className="w-full text-left border-collapse text-[11px]">
          <thead className="bg-[#F3ECE1]">
            <tr>
              {value.columns.map((col, cIdx) => (
                <th key={cIdx} className="p-1.5 border-b border-r border-[#E4D9C8] min-w-[90px]">
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={col}
                      onChange={(e) => updateColumnHeader(cIdx, e.target.value)}
                      className="w-full px-1.5 py-1 rounded border border-[#CDBEAA] bg-white font-bold text-[#1F1A16]"
                    />
                    {value.columns.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeColumn(cIdx)}
                        className="text-[#7A241D] hover:bg-white px-1 rounded cursor-pointer"
                        title="Remove column"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </th>
              ))}
              <th className="p-1.5 border-b border-[#E4D9C8] w-10 text-center">Row</th>
            </tr>
          </thead>
          <tbody>
            {value.rows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-[#FAF7F2]">
                {value.columns.map((_, cIdx) => (
                  <td key={cIdx} className="p-1 border-b border-r border-[#E4D9C8]">
                    <input
                      type="text"
                      value={row[cIdx] ?? ''}
                      onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                      className="w-full px-1.5 py-1 rounded border border-transparent focus:border-[#7A241D] bg-transparent focus:bg-white font-mono-tabular"
                    />
                  </td>
                ))}
                <td className="p-1 border-b border-[#E4D9C8] text-center">
                  <button
                    type="button"
                    disabled={value.rows.length <= 1}
                    onClick={() => removeRow(rIdx)}
                    className="text-[#8C7E70] hover:text-[#7A241D] disabled:opacity-30 cursor-pointer"
                    title="Delete row"
                  >
                    <Trash2 className="w-3.5 h-3.5 mx-auto" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={addRow}
          className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[#FAF7F2] border border-[#CDBEAA] hover:border-[#7A241D] font-semibold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Size Row</span>
        </button>
        <button
          type="button"
          onClick={addColumn}
          className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[#FAF7F2] border border-[#CDBEAA] hover:border-[#7A241D] font-semibold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Measurement Column</span>
        </button>
      </div>
    </div>
  );
}

interface StudioProps {
  settings: StoreSettings;
  setSettings: (next: StoreSettings) => void;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
  savingSettings: boolean;
  onJumpToColorSection?: (sectionId: string) => void;
}

export function AjaxCartButton100Studio({
  settings,
  setSettings,
  onSaveSettings,
  savingSettings,
}: StudioProps) {
  const [searchFilter, setSearchFilter] = useState('');
  const [searchArch, setSearchArch] = useState('all');
  const [cartFilter, setCartFilter] = useState('');
  const [cartArch, setCartArch] = useState('all');
  const [btnFilter, setBtnFilter] = useState('');
  const [btnArch, setBtnArch] = useState('all');

  const activeSearch = getAjaxSearchStylePreset(settings.ajaxSearchStyleId);
  const activeCart = getCartWidgetStylePreset(settings.cartWidgetStyleId);
  const activeBtn = getButtonStylePreset(settings.buttonStyleId);

  const filteredSearch = AJAX_SEARCH_100_STYLES.filter(
    (s) =>
      (searchArch === 'all' || s.archetype.key === searchArch) &&
      (!searchFilter.trim() ||
        s.name.toLowerCase().includes(searchFilter.trim().toLowerCase()) ||
        s.code.toLowerCase().includes(searchFilter.trim().toLowerCase())),
  );

  const filteredCart = CART_WIDGET_100_STYLES.filter(
    (s) =>
      (cartArch === 'all' || s.archetype.key === cartArch) &&
      (!cartFilter.trim() ||
        s.name.toLowerCase().includes(cartFilter.trim().toLowerCase()) ||
        s.code.toLowerCase().includes(cartFilter.trim().toLowerCase())),
  );

  const filteredBtn = BUTTON_200_STYLES.filter(
    (s) =>
      (btnArch === 'all' || s.archetype.key === btnArch) &&
      (!btnFilter.trim() ||
        s.name.toLowerCase().includes(btnFilter.trim().toLowerCase()) ||
        s.code.toLowerCase().includes(btnFilter.trim().toLowerCase())),
  );

  const btnColors: ButtonCustomColorsConfig = {
    ...DEFAULT_BUTTON_COLORS_CONFIG,
    ...(settings.buttonColors || {}),
    addToCart: {
      ...DEFAULT_BUTTON_COLORS_CONFIG.addToCart,
      ...(settings.buttonColors?.addToCart || {}),
    },
    buyNow: {
      ...DEFAULT_BUTTON_COLORS_CONFIG.buyNow,
      ...(settings.buttonColors?.buyNow || {}),
    },
    checkout: {
      ...DEFAULT_BUTTON_COLORS_CONFIG.checkout,
      ...(settings.buttonColors?.checkout || {}),
    },
    cart: {
      ...DEFAULT_BUTTON_COLORS_CONFIG.cart,
      ...(settings.buttonColors?.cart || {}),
    },
    primaryCta: {
      ...DEFAULT_BUTTON_COLORS_CONFIG.primaryCta,
      ...(settings.buttonColors?.primaryCta || {}),
    },
  };

  function updateButtonColorGroup(
    groupKey: 'addToCart' | 'buyNow' | 'checkout' | 'cart' | 'primaryCta',
    patch: {bgColor?: string; textColor?: string; borderColor?: string},
  ) {
    setSettings({
      ...settings,
      buttonColors: {
        ...btnColors,
        customColorsEnabled: true,
        [groupKey]: {
          ...btnColors[groupKey],
          ...patch,
        },
      },
    });
  }

  return (
    <div className="space-y-6">
      {/* 1. 100 AJAX Search Styles + Mobile/Desktop Inside/Outside Menu Placement */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
              <Search className="w-4 h-4 text-[#7A241D]" />
              <span>100 AJAX Live Search Styles · Desktop &amp; Mobile Menu Placement</span>
            </h2>
            <p className="text-xs text-[#6B5E52]">
              Choose 1 of 100 live product AJAX search bar designs and position it inside or outside your menu on Desktop and Mobile. Active:{' '}
              <strong className="text-[#7A241D]">{activeSearch.name}</strong>
            </p>
          </div>
          <button
            type="button"
            disabled={savingSettings}
            onClick={() => void onSaveSettings(settings)}
            className="px-4 py-2 rounded-lg bg-[#7A241D] text-white font-semibold cursor-pointer"
          >
            {savingSettings ? 'Saving...' : 'Save Search & Menu Styles'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8]">
          <div>
            <label className="block font-semibold text-[#1F1A16] mb-1">
              Desktop AJAX Search Position
            </label>
            <select
              value={settings.ajaxSearchDesktopPlacement || 'header_inline'}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  ajaxSearchDesktopPlacement: e.target.value as AjaxSearchPlacement,
                })
              }
              className="w-full px-3 py-1.5 border border-[#E4D9C8] rounded bg-white"
            >
              <option value="header_inline">Outside Menu · Top Header Bar (Inline / Trigger)</option>
              <option value="inside_menu">Inside Navigation Menu Row</option>
              <option value="below_header">Outside Menu · Full Bar Below Header</option>
              <option value="bottom_floating_bar">Outside Menu · Bottom Quick-Access Bar</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#1F1A16] mb-1">
              Mobile AJAX Search Position
            </label>
            <select
              value={settings.ajaxSearchMobilePlacement || 'below_header'}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  ajaxSearchMobilePlacement: e.target.value as AjaxSearchPlacement,
                })
              }
              className="w-full px-3 py-1.5 border border-[#E4D9C8] rounded bg-white"
            >
              <option value="below_header">Outside Menu · Sticky Strip Under Mobile Header</option>
              <option value="inside_menu">Inside Mobile Slide-Out Menu Drawer</option>
              <option value="header_inline">Header Icon Trigger Only</option>
              <option value="bottom_floating_bar">Outside Menu · Compact Mobile Bottom Dock</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search 100 AJAX search styles..."
            className="flex-1 min-w-[200px] px-3 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          />
          <select
            value={searchArch}
            onChange={(e) => setSearchArch(e.target.value)}
            className="px-3 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          >
            <option value="all">All 10 Search Archetypes</option>
            {AJAX_SEARCH_ARCHETYPES_10.map((a) => (
              <option key={a.key} value={a.key}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-[260px] overflow-y-auto pr-1">
          {filteredSearch.map((st) => {
            const isSel = Number(settings.ajaxSearchStyleId || 1) === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setSettings({...settings, ajaxSearchStyleId: st.id})}
                className={`p-3 rounded-lg border text-left cursor-pointer space-y-2 ${
                  isSel
                    ? 'border-[#7A241D] ring-2 ring-[#7A241D]/25 bg-[#FFFDF8]'
                    : 'border-[#E4D9C8] bg-[#FAF7F2] hover:border-[#B58938]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-[10px] font-bold text-[#6B5E52]">
                    {st.code}
                  </span>
                  {isSel && (
                    <span className="px-1.5 py-0.5 rounded bg-[#7A241D] text-white text-[9px] font-bold">
                      Active
                    </span>
                  )}
                </div>
                <p className="font-semibold text-[11px] text-[#1F1A16]">{st.name}</p>
                <div
                  className={`px-2 py-1 border flex items-center justify-between text-[10px] ${st.archetype.shapeClass}`}
                  style={{
                    backgroundColor: st.palette.surface,
                    borderColor: st.palette.accent,
                    color: st.palette.text,
                  }}
                >
                  <span className="opacity-75">AJAX Search...</span>
                  <span
                    className="px-1.5 py-0.5 rounded font-bold text-[9px]"
                    style={{backgroundColor: st.palette.accent, color: st.palette.accentText}}
                  >
                    Go
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. 100 Cart Widget Styles + Mobile/Desktop Inside/Outside Menu Placement */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#7A241D]" />
              <span>100 Cart Trigger &amp; Drawer Styles · Desktop &amp; Mobile Placement</span>
            </h2>
            <p className="text-xs text-[#6B5E52]">
              Active Cart Style: <strong className="text-[#7A241D]">{activeCart.name}</strong>
            </p>
          </div>
          <span className="font-semibold text-[#6B5E52]">{filteredCart.length} / 100 styles</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8]">
          <div>
            <label className="block font-semibold text-[#1F1A16] mb-1">
              Desktop Cart Position
            </label>
            <select
              value={settings.cartDesktopPlacement || 'header_right'}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  cartDesktopPlacement: e.target.value as CartWidgetPlacement,
                })
              }
              className="w-full px-3 py-1.5 border border-[#E4D9C8] rounded bg-white"
            >
              <option value="header_right">Outside Menu · Top Header Right</option>
              <option value="inside_menu">Inside Navigation Menu Row</option>
              <option value="floating_corner">Outside Menu · Floating Corner Cart Pill</option>
              <option value="bottom_floating_bar">Outside Menu · Bottom Action Strip</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#1F1A16] mb-1">
              Mobile Cart Position
            </label>
            <select
              value={settings.cartMobilePlacement || 'header_right'}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  cartMobilePlacement: e.target.value as CartWidgetPlacement,
                })
              }
              className="w-full px-3 py-1.5 border border-[#E4D9C8] rounded bg-white"
            >
              <option value="header_right">Top Mobile Header Right</option>
              <option value="inside_menu">Inside Mobile Slide-Out Menu</option>
              <option value="floating_corner">Floating Corner Bubble</option>
              <option value="bottom_floating_bar">Bottom Mobile Sticky Bag Strip</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={cartFilter}
            onChange={(e) => setCartFilter(e.target.value)}
            placeholder="Search 100 cart styles..."
            className="flex-1 min-w-[200px] px-3 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          />
          <select
            value={cartArch}
            onChange={(e) => setCartArch(e.target.value)}
            className="px-3 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          >
            <option value="all">All 10 Cart Archetypes</option>
            {CART_WIDGET_ARCHETYPES_10.map((a) => (
              <option key={a.key} value={a.key}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-[260px] overflow-y-auto pr-1">
          {filteredCart.map((st) => {
            const isSel = Number(settings.cartWidgetStyleId || 1) === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setSettings({...settings, cartWidgetStyleId: st.id})}
                className={`p-3 rounded-lg border text-left cursor-pointer space-y-2 ${
                  isSel
                    ? 'border-[#7A241D] ring-2 ring-[#7A241D]/25 bg-[#FFFDF8]'
                    : 'border-[#E4D9C8] bg-[#FAF7F2] hover:border-[#B58938]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-[10px] font-bold text-[#6B5E52]">
                    {st.code}
                  </span>
                  {isSel && (
                    <span className="px-1.5 py-0.5 rounded bg-[#7A241D] text-white text-[9px] font-bold">
                      Active
                    </span>
                  )}
                </div>
                <p className="font-semibold text-[11px] text-[#1F1A16]">{st.name}</p>
                <div
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 border text-[10px] font-bold ${st.archetype.buttonShape}`}
                  style={{
                    backgroundColor: st.palette.surface,
                    borderColor: st.palette.border,
                    color: st.palette.text,
                  }}
                >
                  <span>Bag</span>
                  <span
                    className="px-1.5 rounded-full text-[9px]"
                    style={{backgroundColor: st.palette.accent, color: st.palette.accentText}}
                  >
                    2
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. 200 Global Button Styles + Separate Per-Button Custom Color Overrides */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#7A241D]" />
              <span>200 Global Action Button Styles (Desktop &amp; Mobile)</span>
            </h2>
            <p className="text-xs text-[#6B5E52]">
              Controls button shape, radius, tracking &amp; shadow across Add to Cart, Buy Now, Checkout, Cart &amp; Hero CTAs. Active:{' '}
              <strong className="text-[#7A241D]">{activeBtn.name}</strong>
            </p>
          </div>
          <span className="font-semibold text-[#6B5E52]">{filteredBtn.length} / 200 styles</span>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={btnFilter}
            onChange={(e) => setBtnFilter(e.target.value)}
            placeholder="Search 200 button styles..."
            className="flex-1 min-w-[200px] px-3 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          />
          <select
            value={btnArch}
            onChange={(e) => setBtnArch(e.target.value)}
            className="px-3 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          >
            <option value="all">All 20 Button Shapes</option>
            {BUTTON_ARCHETYPES_20.map((a) => (
              <option key={a.key} value={a.key}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-[260px] overflow-y-auto pr-1">
          {filteredBtn.map((st) => {
            const isSel = Number(settings.buttonStyleId || 1) === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setSettings({...settings, buttonStyleId: st.id})}
                className={`p-3 rounded-lg border text-left cursor-pointer space-y-2 ${
                  isSel
                    ? 'border-[#7A241D] ring-2 ring-[#7A241D]/25 bg-[#FFFDF8]'
                    : 'border-[#E4D9C8] bg-[#FAF7F2] hover:border-[#B58938]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-[10px] font-bold text-[#6B5E52]">
                    {st.code}
                  </span>
                  {isSel && (
                    <span className="px-1.5 py-0.5 rounded bg-[#7A241D] text-white text-[9px] font-bold">
                      Active
                    </span>
                  )}
                </div>
                <p className="font-semibold text-[11px] text-[#1F1A16]">{st.name}</p>
                <div
                  className="px-3 py-1 text-center text-[10px]"
                  style={{
                    backgroundColor: st.palette.accent,
                    color: st.palette.accentText,
                    borderRadius: `${st.archetype.radiusPx}px`,
                    fontWeight: st.archetype.fontWeight,
                    letterSpacing: st.archetype.letterSpacing,
                    textTransform: st.archetype.uppercase ? 'uppercase' : 'none',
                    boxShadow: st.archetype.shadowCss,
                  }}
                >
                  Buy Now
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom Colors & Independent Colors for Add to Cart, Buy Now, Checkout, Cart, General CTA */}
        <div className="p-4 rounded-xl border border-[#DFC99B] bg-[#FAF7F2] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 font-semibold text-[#1F1A16] cursor-pointer">
              <input
                type="checkbox"
                checked={btnColors.customColorsEnabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    buttonColors: {...btnColors, customColorsEnabled: e.target.checked},
                  })
                }
                className="accent-[#7A241D]"
              />
              <span>
                Enable Custom Per-Button Colors (Distinct colors for Add to Cart, Buy Now, Checkout, Cart &amp; Store CTAs)
              </span>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSettings({
                    ...settings,
                    buttonColors: {...OFFWHITE_EMERALD_GOLD_BUTTON_COLORS},
                  })
                }
                className="px-2.5 py-1 rounded text-[11px] font-semibold bg-[#DFC178] text-[#063B2B] border border-[#C8A85C] cursor-pointer"
              >
                Apply Soft Gold &amp; Deep Emerald Preset
              </button>
              <button
                type="button"
                disabled={savingSettings}
                onClick={() => void onSaveSettings(settings)}
                className="px-3 py-1 rounded text-[11px] font-semibold bg-[#7A241D] hover:bg-[#5E1A15] text-white cursor-pointer disabled:opacity-50"
              >
                {savingSettings ? 'Saving…' : 'Save Colors'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setSettings({
                    ...settings,
                    buttonColors: {...DEFAULT_BUTTON_COLORS_CONFIG, customColorsEnabled: false},
                  })
                }
                className="px-2.5 py-1 rounded text-[11px] font-semibold bg-white text-[#7A241D] border border-[#E4D9C8] hover:border-[#7A241D] cursor-pointer"
              >
                Reset Custom Button Colors (Take Style/Theme)
              </button>
            </div>
          </div>

          <p className="text-[11px] text-[#6B5E52]">
            {btnColors.customColorsEnabled
              ? 'Custom Button Colors Locked — switching any of the 200 Button Styles or 200 Themes updates shape/radius without erasing your custom button colors until reset.'
              : 'Currently inheriting active Button Style / Theme colors. Edit any button swatch below to lock distinct custom colors per button.'}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
            {(
              [
                ['addToCart', 'Add to Cart Button', 'Add to Cart'],
                ['buyNow', 'Buy Now Button', 'Buy Now'],
                ['checkout', 'Checkout / Pay Button', 'Proceed to Checkout'],
                ['cart', 'Cart / Bag Button', 'Bag (2)'],
                ['primaryCta', 'Hero / General CTA', 'Explore Store'],
              ] as const
            ).map(([btnKey, headingLabel, previewLabel]) => {
              const spec = btnColors[btnKey];
              return (
                <div
                  key={btnKey}
                  className="p-3 rounded-lg bg-white border border-[#E4D9C8] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#1F1A16]">{headingLabel}</span>
                    <span
                      className="px-2 py-0.5 text-[10px] border truncate"
                      style={{
                        backgroundColor: spec.bgColor || '#7A241D',
                        color: spec.textColor || '#FAF7F2',
                        borderColor: spec.borderColor || spec.bgColor || '#7A241D',
                        borderRadius: `${activeBtn.archetype.radiusPx}px`,
                        fontWeight: activeBtn.archetype.fontWeight,
                      }}
                    >
                      {previewLabel}
                    </span>
                  </div>
                  {(
                    [
                      ['bgColor', 'BG Color'],
                      ['textColor', 'Text Color'],
                      ['borderColor', 'Border'],
                    ] as const
                  ).map(([fieldKey, fieldLabel]) => (
                    <div key={fieldKey} className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] text-[#6B5E52] w-14 shrink-0">{fieldLabel}</span>
                      <input
                        type="color"
                        value={spec[fieldKey] || '#1F1A16'}
                        onChange={(e) =>
                          updateButtonColorGroup(btnKey, {[fieldKey]: e.target.value.toUpperCase()})
                        }
                        className="w-6 h-5 rounded border border-[#E4D9C8] cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        value={spec[fieldKey] || ''}
                        onChange={(e) =>
                          updateButtonColorGroup(btnKey, {[fieldKey]: e.target.value})
                        }
                        className="flex-1 min-w-0 px-1.5 py-0.5 text-[10px] font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductDesignAndCtaStudio({
  settings,
  setSettings,
  onSaveSettings,
  savingSettings,
  onJumpToColorSection,
}: StudioProps) {
  const [pdpQuery, setPdpQuery] = useState('');
  const [pdpArch, setPdpArch] = useState('all');
  const [descQuery, setDescQuery] = useState('');
  const [descArch, setDescArch] = useState('all');
  const [revQuery, setRevQuery] = useState('');
  const [revArch, setRevArch] = useState('all');

  const activePdp = getProductPageStylePreset(settings.productPageStyleId);
  const activeDesc = getProductDescriptionStylePreset(settings.productDescriptionStyleId);
  const activeRev = getProductReviewStylePreset(settings.productReviewStyleId);

  const filteredPdp = PRODUCT_PAGE_100_STYLES.filter(
    (s) =>
      (pdpArch === 'all' || s.archetype.key === pdpArch) &&
      (!pdpQuery.trim() ||
        s.name.toLowerCase().includes(pdpQuery.trim().toLowerCase()) ||
        s.code.toLowerCase().includes(pdpQuery.trim().toLowerCase())),
  );
  const filteredDesc = PRODUCT_DESCRIPTION_100_STYLES.filter(
    (s) =>
      (descArch === 'all' || s.archetype.key === descArch) &&
      (!descQuery.trim() ||
        s.name.toLowerCase().includes(descQuery.trim().toLowerCase()) ||
        s.code.toLowerCase().includes(descQuery.trim().toLowerCase())),
  );
  const filteredRev = PRODUCT_REVIEW_100_STYLES.filter(
    (s) =>
      (revArch === 'all' || s.archetype.key === revArch) &&
      (!revQuery.trim() ||
        s.name.toLowerCase().includes(revQuery.trim().toLowerCase()) ||
        s.code.toLowerCase().includes(revQuery.trim().toLowerCase())),
  );

  return (
    <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
            Global Add-to-Cart / Buy-Now Controls &amp; 100× Product Single Page Studio
          </h2>
          <p className="text-xs text-[#6B5E52]">
            Switch Add to Cart &amp; Buy Now ON/OFF storewide (products can also override individually) and choose 100 Product Single Page, 100 Product Description, &amp; 100 Product Review styles.
          </p>
        </div>
        <button
          type="button"
          disabled={savingSettings}
          onClick={() => void onSaveSettings(settings)}
          className="px-4 py-2 rounded-lg bg-[#7A241D] text-white font-semibold cursor-pointer"
        >
          {savingSettings ? 'Saving...' : 'Save Product Page Studio'}
        </button>
      </div>

      {/* Global ON / OFF Switches for Add to Cart & Buy Now */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-center justify-between gap-3 cursor-pointer">
          <span>
            <strong className="block text-[#1F1A16]">Global &ldquo;Add to Cart&rdquo; Button</strong>
            <span className="text-[11px] text-[#6B5E52]">
              Turn OFF to hide Add to Cart buttons across catalog unless overridden per product.
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.globalShowAddToCart !== false}
            onChange={(e) => setSettings({...settings, globalShowAddToCart: e.target.checked})}
            className="w-4 h-4 accent-[#7A241D]"
          />
        </label>

        <label className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-center justify-between gap-3 cursor-pointer">
          <span>
            <strong className="block text-[#1F1A16]">Global &ldquo;Buy Now &amp; Checkout&rdquo; Button</strong>
            <span className="text-[11px] text-[#6B5E52]">
              Turn OFF to hide direct Buy Now express checkout button site-wide.
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.globalShowBuyNow !== false}
            onChange={(e) => setSettings({...settings, globalShowBuyNow: e.target.checked})}
            className="w-4 h-4 accent-[#7A241D]"
          />
        </label>

        <label className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-center justify-between gap-3 cursor-pointer">
          <span>
            <strong className="block text-[#1F1A16]">Single Product Reviews Section (ON/OFF)</strong>
            <span className="text-[11px] text-[#6B5E52]">
              Show or hide customer star ratings &amp; verified reviews on all single product pages.
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.reviews.enabled}
            onChange={(e) =>
              setSettings({...settings, reviews: {...settings.reviews, enabled: e.target.checked}})
            }
            className="w-4 h-4 accent-[#7A241D]"
          />
        </label>

        <label className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-center justify-between gap-3 cursor-pointer">
          <span>
            <strong className="block text-[#1F1A16]">Single Product &ldquo;Ask a Question&rdquo; Q&amp;A (ON/OFF)</strong>
            <span className="text-[11px] text-[#6B5E52]">
              Allow buyers to ask product questions &amp; read seller/admin replies on product pages.
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.reviews.questionsEnabled !== false}
            onChange={(e) =>
              setSettings({
                ...settings,
                reviews: {...settings.reviews, questionsEnabled: e.target.checked},
              })
            }
            className="w-4 h-4 accent-[#7A241D]"
          />
        </label>
      </div>

      {/* Storefront E-Commerce Features (ON / OFF) */}
      {(() => {
        const features: StorefrontFeaturesConfig = {
          ...DEFAULT_STOREFRONT_FEATURES,
          ...(settings.storefrontFeatures || {}),
        };
        const updateFeature = (patch: Partial<StorefrontFeaturesConfig>) =>
          setSettings({
            ...settings,
            storefrontFeatures: {...features, ...patch},
          });

        return (
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D9C8] space-y-3">
            <div>
              <h3 className="text-sm font-bold text-[#1F1A16]">
                Storefront Features (ON / OFF)
              </h3>
              <p className="text-[11px] text-[#6B5E52]">
                Turn each modern shopping feature ON or OFF individually across your storefront. Click &ldquo;Save Product Page Studio&rdquo; to apply.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <label className="p-3.5 rounded-lg bg-white border border-[#E4D9C8] flex items-center justify-between gap-3 cursor-pointer">
                <span>
                  <strong className="block text-[#1F1A16]">Free Shipping Progress Bar</strong>
                  <span className="text-[11px] text-[#6B5E52]">
                    Live progress bar inside Cart Drawer showing how much more to unlock free delivery.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={features.freeShippingBarEnabled}
                  onChange={(e) => updateFeature({freeShippingBarEnabled: e.target.checked})}
                  className="w-4 h-4 accent-[#7A241D] shrink-0"
                />
              </label>

              <label className="p-3.5 rounded-lg bg-white border border-[#E4D9C8] flex items-center justify-between gap-3 cursor-pointer">
                <span>
                  <strong className="block text-[#1F1A16]">Saved Wishlist / Favorites</strong>
                  <span className="text-[11px] text-[#6B5E52]">
                    Heart toggle on product pages plus floating Saved drawer with Move to Bag.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={features.wishlistEnabled}
                  onChange={(e) => updateFeature({wishlistEnabled: e.target.checked})}
                  className="w-4 h-4 accent-[#7A241D] shrink-0"
                />
              </label>

              <label className="p-3.5 rounded-lg bg-white border border-[#E4D9C8] flex items-center justify-between gap-3 cursor-pointer">
                <span>
                  <strong className="block text-[#1F1A16]">Recently Viewed Strip</strong>
                  <span className="text-[11px] text-[#6B5E52]">
                    Shows shoppers up to 6 recently browsed products at the bottom of product pages.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={features.recentlyViewedEnabled}
                  onChange={(e) => updateFeature({recentlyViewedEnabled: e.target.checked})}
                  className="w-4 h-4 accent-[#7A241D] shrink-0"
                />
              </label>

              <label className="p-3.5 rounded-lg bg-white border border-[#E4D9C8] flex items-center justify-between gap-3 cursor-pointer">
                <span>
                  <strong className="block text-[#1F1A16]">Sticky Add-to-Cart Bar</strong>
                  <span className="text-[11px] text-[#6B5E52]">
                    Floating bottom bar on product pages as customers scroll past the buy box.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={features.stickyAddToCartEnabled}
                  onChange={(e) => updateFeature({stickyAddToCartEnabled: e.target.checked})}
                  className="w-4 h-4 accent-[#7A241D] shrink-0"
                />
              </label>

              <label className="p-3.5 rounded-lg bg-white border border-[#E4D9C8] flex items-center justify-between gap-3 cursor-pointer">
                <span>
                  <strong className="block text-[#1F1A16]">Share / Copy Product Link</strong>
                  <span className="text-[11px] text-[#6B5E52]">
                    One-tap share or copy-link button right below Add to Cart on product pages.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={features.shareButtonEnabled}
                  onChange={(e) => updateFeature({shareButtonEnabled: e.target.checked})}
                  className="w-4 h-4 accent-[#7A241D] shrink-0"
                />
              </label>

              <div className="p-3.5 rounded-lg bg-white border border-[#E4D9C8] flex flex-col justify-between gap-1.5">
                <label
                  htmlFor="free-ship-threshold-inr"
                  className="font-bold text-[#1F1A16]"
                >
                  Free Shipping Bar Target (₹ INR)
                </label>
                <input
                  id="free-ship-threshold-inr"
                  type="number"
                  min={1}
                  max={1000000}
                  step={1}
                  disabled={!features.freeShippingBarEnabled}
                  value={features.freeShippingThresholdInr}
                  onChange={(e) =>
                    updateFeature({
                      freeShippingThresholdInr: Math.max(1, Math.round(Number(e.target.value) || 999)),
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-[#D8CBB8] bg-[#FAF7F2] text-xs font-semibold tabular-nums disabled:opacity-50"
                />
              </div>
            </div>
          </div>
        );
      })()}

      {/* Product Single Page Background & Custom Color Override (Protected Across Style Changes) */}
      {(() => {
        const pdpColors: ProductPageColorOverrideConfig = {
          ...DEFAULT_PRODUCT_PAGE_COLORS_CONFIG,
          ...(settings.productPageColors || {}),
        };
        const updatePdpColor = (patch: Partial<ProductPageColorOverrideConfig>) =>
          setSettings({
            ...settings,
            productPageColors: {...pdpColors, ...patch},
          });

        return (
          <div className="p-4 rounded-xl border border-[#DFC99B] bg-[#FAF7F2] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 font-semibold text-[#1F1A16] cursor-pointer">
                <input
                  type="checkbox"
                  checked={pdpColors.customColorsEnabled}
                  onChange={(e) => updatePdpColor({customColorsEnabled: e.target.checked})}
                  className="accent-[#7A241D]"
                />
                <span>
                  Product Single Page Custom Background &amp; Color Override (Protected Across PDP/Desc/Review Style Shifts)
                </span>
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => updatePdpColor({...OFFWHITE_EMERALD_GOLD_PDP_COLORS})}
                  className="px-2.5 py-1 rounded text-[11px] font-semibold bg-[#DFC178] text-[#063B2B] border border-[#C8A85C] cursor-pointer"
                >
                  Apply Off-White / Emerald / Gold
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePdpColor({
                      ...DEFAULT_PRODUCT_PAGE_COLORS_CONFIG,
                      customColorsEnabled: false,
                    })
                  }
                  className="px-2.5 py-1 rounded text-[11px] font-semibold bg-white text-[#7A241D] border border-[#E4D9C8] hover:border-[#7A241D] cursor-pointer"
                >
                  Reset Custom PDP Colors (Take Style/Theme)
                </button>
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() => void onSaveSettings(settings)}
                  className="px-3 py-1 rounded text-[11px] font-semibold bg-[#7A241D] hover:bg-[#5E1A15] text-white cursor-pointer disabled:opacity-50"
                >
                  {savingSettings ? 'Saving…' : 'Save Colors'}
                </button>
              </div>
            </div>

            <p className="text-[11px] text-[#6B5E52]">
              {pdpColors.customColorsEnabled
                ? 'Custom Product Page Colors Locked — switching any of the 100 Product Page, Description, or Review styles updates layout while preserving your custom colors until reset.'
                : 'Using selected Product Page Style / Storefront Theme colors. Edit any swatch below to lock custom PDP background & text colors.'}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {(
                [
                  ['bgColor', 'Product Page BG'],
                  ['surfaceBgColor', 'Buy Box / Card BG'],
                  ['textColor', 'Body Text Color'],
                  ['mutedTextColor', 'Muted Spec Text'],
                  ['accentColor', 'Accent / Highlight'],
                  ['borderColor', 'Borders & Dividers'],
                ] as const
              ).map(([fieldKey, fieldLabel]) => (
                <div
                  key={fieldKey}
                  className={`p-2 rounded border ${
                    fieldKey === 'bgColor'
                      ? 'bg-[#FFFDF8] border-[#DFC99B]'
                      : 'bg-white border-[#E4D9C8]'
                  }`}
                >
                  <label className="block text-[10px] font-semibold text-[#4A3F35] mb-1">
                    {fieldLabel}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={pdpColors[fieldKey] || '#1F1A16'}
                      onChange={(e) =>
                        updatePdpColor({
                          customColorsEnabled: true,
                          [fieldKey]: e.target.value.toUpperCase(),
                        })
                      }
                      className="w-7 h-6 rounded border border-[#E4D9C8] cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      value={pdpColors[fieldKey] || ''}
                      onChange={(e) =>
                        updatePdpColor({
                          customColorsEnabled: true,
                          [fieldKey]: e.target.value,
                        })
                      }
                      className="flex-1 min-w-0 px-1.5 py-1 text-[10px] font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* A. 100 Product Single Page Layouts */}
      <div className="space-y-3 pt-2 border-t border-[#F3ECE1]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-sm text-[#1F1A16]">
              100 Product Single Page Styles · Active:{' '}
              <span className="text-[#7A241D]">{activePdp.name}</span>
            </p>
            {onJumpToColorSection && (
              <button
                type="button"
                onClick={() => onJumpToColorSection('product_colors')}
                className="px-2.5 py-1 rounded border border-[#DFC99B] bg-[#FAF7F2] text-[#7A241D] font-semibold hover:bg-[#F3ECE1] cursor-pointer whitespace-nowrap shrink-0"
              >
                Change / Set Product Colors →
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={pdpQuery}
              onChange={(e) => setPdpQuery(e.target.value)}
              placeholder="Search 100 PDP styles..."
              className="px-2.5 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
            <select
              value={pdpArch}
              onChange={(e) => setPdpArch(e.target.value)}
              className="px-2.5 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            >
              <option value="all">All 10 Layouts</option>
              {PRODUCT_PAGE_ARCHETYPES_10.map((a) => (
                <option key={a.key} value={a.key}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 max-h-[220px] overflow-y-auto pr-1">
          {filteredPdp.map((st) => {
            const isSel = Number(settings.productPageStyleId || 1) === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setSettings({...settings, productPageStyleId: st.id})}
                className={`p-2.5 rounded-lg border text-left cursor-pointer space-y-1.5 ${
                  isSel
                    ? 'border-[#7A241D] ring-2 ring-[#7A241D]/25 bg-[#FFFDF8]'
                    : 'border-[#E4D9C8] bg-[#FAF7F2] hover:border-[#B58938]'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="font-mono-tabular text-[10px] font-bold text-[#6B5E52]">
                    {st.code}
                  </span>
                  <span
                    className="w-3 h-3 rounded-full border border-black/15"
                    style={{backgroundColor: st.palette.accent}}
                  />
                </div>
                <p className="font-semibold text-[11px] text-[#1F1A16]">{st.name}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* B. Product Description Styles & Custom Colors */}
      <div className="space-y-3 pt-2 border-t border-[#F3ECE1]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-sm text-[#1F1A16]">
              Product Description Styles &amp; Custom Colors (100 Styles) · Active:{' '}
              <span className="text-[#7A241D]">{activeDesc.name}</span>
            </p>
            {onJumpToColorSection && (
              <button
                type="button"
                onClick={() => onJumpToColorSection('product_desc_colors')}
                className="px-2.5 py-1 rounded border border-[#DFC99B] bg-[#FAF7F2] text-[#7A241D] font-semibold hover:bg-[#F3ECE1] cursor-pointer whitespace-nowrap shrink-0"
              >
                Change / Set Description Color →
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={descQuery}
              onChange={(e) => setDescQuery(e.target.value)}
              placeholder="Search 100 description styles..."
              className="px-2.5 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
            <select
              value={descArch}
              onChange={(e) => setDescArch(e.target.value)}
              className="px-2.5 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            >
              <option value="all">All 10 Description Formats</option>
              {PRODUCT_DESC_ARCHETYPES_10.map((a) => (
                <option key={a.key} value={a.key}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 max-h-[220px] overflow-y-auto pr-1">
          {filteredDesc.map((st) => {
            const isSel = Number(settings.productDescriptionStyleId || 1) === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setSettings({...settings, productDescriptionStyleId: st.id})}
                className={`p-2.5 rounded-lg border text-left cursor-pointer space-y-1.5 ${
                  isSel
                    ? 'border-[#7A241D] ring-2 ring-[#7A241D]/25 bg-[#FFFDF8]'
                    : 'border-[#E4D9C8] bg-[#FAF7F2] hover:border-[#B58938]'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="font-mono-tabular text-[10px] font-bold text-[#6B5E52]">
                    {st.code}
                  </span>
                  <span
                    className="w-3 h-3 rounded-full border border-black/15"
                    style={{backgroundColor: st.palette.accent}}
                  />
                </div>
                <p className="font-semibold text-[11px] text-[#1F1A16]">{st.name}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* C. 100 Product Review Section Styles */}
      <div className="space-y-3 pt-2 border-t border-[#F3ECE1]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold text-sm text-[#1F1A16]">
            100 Product Review Styles · Active:{' '}
            <span className="text-[#7A241D]">{activeRev.name}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={revQuery}
              onChange={(e) => setRevQuery(e.target.value)}
              placeholder="Search 100 review styles..."
              className="px-2.5 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
            <select
              value={revArch}
              onChange={(e) => setRevArch(e.target.value)}
              className="px-2.5 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            >
              <option value="all">All 10 Review Formats</option>
              {PRODUCT_REVIEW_ARCHETYPES_10.map((a) => (
                <option key={a.key} value={a.key}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 max-h-[220px] overflow-y-auto pr-1">
          {filteredRev.map((st) => {
            const isSel = Number(settings.productReviewStyleId || 1) === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setSettings({...settings, productReviewStyleId: st.id})}
                className={`p-2.5 rounded-lg border text-left cursor-pointer space-y-1.5 ${
                  isSel
                    ? 'border-[#7A241D] ring-2 ring-[#7A241D]/25 bg-[#FFFDF8]'
                    : 'border-[#E4D9C8] bg-[#FAF7F2] hover:border-[#B58938]'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="font-mono-tabular text-[10px] font-bold text-[#6B5E52]">
                    {st.code}
                  </span>
                  <span
                    className="w-3 h-3 rounded-full border border-black/15"
                    style={{backgroundColor: st.palette.accent}}
                  />
                </div>
                <p className="font-semibold text-[11px] text-[#1F1A16]">{st.name}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
