import {
  Check,
  ChevronLeft,
  ChevronRight,
  Monitor,
  Palette,
  PanelLeft,
  PanelRight,
  PanelTop,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Smartphone,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {
  CATEGORY_PAGE_200_STYLES,
  CATEGORY_PAGE_ARCHETYPES_20,
  getCategoryPageStylePreset,
  type CategoryPageStylePreset,
} from '../../lib/categoryPagePresets200.ts';
import {
  DEFAULT_CATEGORY_PAGE_CONFIG,
  type CategoryPageConfig,
  type CategoryPageMenuOrientation,
  type CategoryPageMobileCtaLayout,
  type CategoryPageMobileDensity,
  type CategoryPageMobileFilterLayout,
  type CategoryPageSidebarSide,
  type StoreSettings,
} from '../../lib/storeTypes.ts';
import {ensureContrastText} from '../../lib/themeAndBuilder.ts';

interface CategoryPage200TabProps {
  settings: StoreSettings;
  setSettings: (next: StoreSettings) => void;
  saving: boolean;
  onSaveSettings: (nextSettings: StoreSettings) => Promise<void>;
  onFeedback: (msg: string) => void;
}

const ITEMS_PER_PAGE = 24;

function CategoryMiniPreview({
  preset,
  config,
  mode,
}: {
  preset: CategoryPageStylePreset;
  config: CategoryPageConfig;
  mode: 'mobile' | 'desktop';
}) {
  const pal = config.customColorsEnabled
    ? {
        bg: config.bgColor || preset.palette.bg,
        surface: config.surfaceBgColor || preset.palette.surface,
        border: config.borderColor || preset.palette.border,
        text: ensureContrastText(
          config.surfaceBgColor || preset.palette.surface,
          config.textColor || preset.palette.text,
        ),
        accent: config.accentColor || preset.palette.accent,
        accentText: ensureContrastText(
          config.accentColor || preset.palette.accent,
          '#FFFFFF',
        ),
      }
    : {
        bg: preset.palette.bg,
        surface: preset.palette.surface,
        border: preset.palette.border,
        text: ensureContrastText(preset.palette.surface, preset.palette.text),
        accent: preset.palette.accent,
        accentText: ensureContrastText(preset.palette.accent, preset.palette.accentText),
      };

  const isMobile = mode === 'mobile';
  const desktopVertical =
    config.categoryMenuOrientation === 'vertical' ||
    (config.categoryMenuOrientation !== 'horizontal' && Boolean(config.showDesktopSidebarFilters));
  const mobileVertical = config.mobileCategoryMenuOrientation === 'vertical';
  const sidebarSide: CategoryPageSidebarSide =
    config.categorySidebarSide === 'right' ? 'right' : 'left';
  const showSwitch = isMobile
    ? Boolean(config.categoryMenuSwitchMobile)
    : Boolean(config.categoryMenuSwitchDesktop);

  const colCount = isMobile
    ? config.mobileColumns
    : config.desktopColumns === 'inherit'
      ? preset.archetype.defaultDesktopCols
      : config.desktopColumns;

  const gridCls =
    colCount === 1
      ? 'grid-cols-1'
      : colCount === 2
        ? 'grid-cols-2'
        : colCount === 5
          ? 'grid-cols-5'
          : colCount === 4
            ? 'grid-cols-4'
            : 'grid-cols-3';

  return (
    <div
      style={{
        backgroundColor: pal.bg,
        borderColor: pal.border,
        color: pal.text,
      }}
      className={`${
        isMobile ? 'w-52 mx-auto rounded-2xl border-2' : 'w-full rounded-xl border'
      } p-2.5 space-y-2 select-none transition-all`}
    >
      {/* Header Preview */}
      {(!isMobile || config.mobileShowBanner) && (
        <div
          style={{
            backgroundColor: pal.surface,
            borderColor: pal.border,
          }}
          className="border rounded px-2.5 py-1.5 flex items-center justify-between gap-2"
        >
          <div className="min-w-0">
            <p style={{color: pal.accent}} className="text-[7px] font-bold uppercase truncate">
              {preset.archetype.brandInspiration} · {preset.code}
            </p>
            <p className="text-[10px] font-bold truncate">Sacred Collection</p>
          </div>
          {!isMobile && (
            <span
              style={{backgroundColor: pal.accent, color: pal.accentText}}
              className="px-1.5 py-0.5 rounded text-[7px] font-bold shrink-0"
            >
              {config.mobileStickySortBar ? 'Sticky Bar' : 'Sort'}
            </span>
          )}
        </div>
      )}

      {/* Filter / Orientation Bar Preview */}
      <div className="flex items-center justify-between gap-1 overflow-hidden text-[7px]">
        <div className="flex items-center gap-1 overflow-hidden min-w-0">
          {isMobile && config.mobileFilterLayout === 'collapsible_drawer' ? (
            <span
              style={{backgroundColor: pal.surface, borderColor: pal.border}}
              className="px-1.5 py-0.5 border rounded font-bold whitespace-nowrap"
            >
              Drawer ({sidebarSide === 'right' ? 'R' : 'L'})
            </span>
          ) : (isMobile && !mobileVertical) || (!isMobile && !desktopVertical) ? (
            ['All', 'Rudraksha', 'Brass'].map((t, i) => (
              <span
                key={t}
                style={
                  i === 0
                    ? {backgroundColor: pal.accent, color: pal.accentText}
                    : {backgroundColor: pal.surface, borderColor: pal.border}
                }
                className={`px-1.5 py-0.5 rounded whitespace-nowrap ${i === 0 ? 'font-bold' : 'border'}`}
              >
                {t}
              </span>
            ))
          ) : (
            <span className="opacity-70 font-semibold truncate">
              {isMobile
                ? `Vertical Menu`
                : `${sidebarSide === 'right' ? 'Right' : 'Left'} Sidebar`}
            </span>
          )}
        </div>

        {showSwitch && (
          <div
            style={{backgroundColor: pal.surface, borderColor: pal.border}}
            className="inline-flex items-center gap-0.5 border rounded p-0.5 shrink-0"
            title="Shopper Menu Style Switch (Visible)"
          >
            <span
              style={
                (isMobile ? !mobileVertical : !desktopVertical)
                  ? {backgroundColor: pal.accent, color: pal.accentText}
                  : {opacity: 0.65}
              }
              className="px-1 py-0.2 rounded text-[6px] font-bold"
            >
              H
            </span>
            <span
              style={
                (isMobile ? mobileVertical : desktopVertical)
                  ? {backgroundColor: pal.accent, color: pal.accentText}
                  : {opacity: 0.65}
              }
              className="px-1 py-0.2 rounded text-[6px] font-bold"
            >
              V
            </span>
            {!isMobile && desktopVertical && (
              <span
                style={{borderColor: pal.border}}
                className="pl-1 ml-0.5 border-l text-[6px] font-bold uppercase opacity-80"
              >
                {sidebarSide === 'right' ? 'R' : 'L'}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Mobile Vertical Category Menu Preview */}
      {isMobile && mobileVertical && config.mobileFilterLayout !== 'collapsible_drawer' && (
        <div
          style={{backgroundColor: pal.surface, borderColor: pal.border}}
          className="border rounded p-1.5 space-y-0.5 text-[7px]"
        >
          {['All Categories (5)', 'Rudraksha (2)', 'Brass Idols (1)'].map((label, idx) => (
            <div
              key={label}
              style={
                idx === 0
                  ? {backgroundColor: pal.accent, color: pal.accentText}
                  : undefined
              }
              className={`px-1.5 py-0.5 rounded flex items-center justify-between ${
                idx === 0 ? 'font-bold' : 'opacity-80'
              }`}
            >
              <span className="truncate">{label}</span>
              {idx === 0 && <span className="text-[5px] uppercase">{sidebarSide}</span>}
            </div>
          ))}
        </div>
      )}

      {/* Main Content (Optional Left or Right Vertical Sidebar + Product Cards) */}
      <div
        className={`flex gap-2 items-stretch ${
          !isMobile && desktopVertical && sidebarSide === 'right' ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        {!isMobile && desktopVertical && (
          <div
            style={{backgroundColor: pal.surface, borderColor: pal.border}}
            className="w-20 shrink-0 border rounded p-1.5 text-[7px] space-y-1"
          >
            <p style={{color: pal.accent}} className="font-bold uppercase truncate">
              {sidebarSide === 'right' ? 'Menu →' : '← Menu'}
            </p>
            <div
              style={{backgroundColor: pal.accent, color: pal.accentText}}
              className="px-1 py-0.5 rounded font-bold truncate"
            >
              All
            </div>
            <div className="opacity-75 truncate">• Rudraksha</div>
            <div className="opacity-75 truncate">• Discount %</div>
            <div className="opacity-75 truncate">• Price</div>
          </div>
        )}

        <div className={`flex-1 grid ${gridCls} gap-1.5`}>
          {Array.from({length: Math.min(colCount, 4)}).map((_, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: pal.surface,
                borderColor: pal.border,
                borderRadius: `${Math.min(10, preset.archetype.cardRadiusPx)}px`,
              }}
              className="border p-1.5 space-y-1 flex flex-col justify-between"
            >
              <div className="aspect-[4/3] w-full rounded bg-black/10" />
              <div className="space-y-0.5">
                <p className="text-[7px] font-bold truncate">Offering #{idx + 1}</p>
                <p style={{color: pal.accent}} className="text-[7px] font-bold tabular-nums">
                  ₹{(1499 + idx * 350).toLocaleString('en-IN')}
                </p>
              </div>
              <div
                className={
                  config.mobileCtaLayout === 'stacked_full'
                    ? 'space-y-0.5'
                    : 'flex gap-0.5'
                }
              >
                <span
                  style={{backgroundColor: pal.accent, color: pal.accentText}}
                  className={`block text-center py-0.5 px-1 text-[6px] font-bold flex-1 ${
                    config.mobileCtaLayout === 'compact_pills' ? 'rounded-full' : 'rounded'
                  }`}
                >
                  Add
                </span>
                {config.mobileCtaLayout !== 'add_only' && (
                  <span
                    style={{borderColor: pal.border}}
                    className={`block text-center py-0.5 px-1 border text-[6px] font-bold flex-1 ${
                      config.mobileCtaLayout === 'compact_pills' ? 'rounded-full' : 'rounded'
                    }`}
                  >
                    Buy
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CategoryPage200Tab({
  settings,
  setSettings,
  saving,
  onSaveSettings,
  onFeedback,
}: CategoryPage200TabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [archetypeFilter, setArchetypeFilter] = useState<string>('all');
  const [toneFilter, setToneFilter] = useState<'all' | 'light' | 'dark'>('all');
  const [currentPage, setCurrentPage] = useState(() => {
    try {
      const p = Number(localStorage.getItem('advitya_admin_cat200_page') || 1);
      return Number.isFinite(p) && p >= 1 ? p : 1;
    } catch {
      return 1;
    }
  });
  const [previewMode, setPreviewMode] = useState<'mobile' | 'desktop'>(() => {
    try {
      return localStorage.getItem('advitya_admin_cat200_preview_mode') === 'desktop'
        ? 'desktop'
        : 'mobile';
    } catch {
      return 'mobile';
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('advitya_admin_cat200_page', String(currentPage));
      localStorage.setItem('advitya_admin_cat200_preview_mode', previewMode);
    } catch {
      // ignore storage error
    }
  }, [currentPage, previewMode]);

  const activeStyleId = Number(settings.categoryPageStyleId || 71);
  const activePreset = useMemo(() => getCategoryPageStylePreset(activeStyleId), [activeStyleId]);

  const currentCfg: CategoryPageConfig = useMemo(
    () => ({
      ...DEFAULT_CATEGORY_PAGE_CONFIG,
      ...(settings.categoryPageConfig || {}),
    }),
    [settings.categoryPageConfig],
  );

  const updateCfg = (patch: Partial<CategoryPageConfig>) => {
    setSettings({
      ...settings,
      categoryPageConfig: {
        ...currentCfg,
        ...patch,
      },
    });
  };

  const applyCategoryStyle = (styleId: number, resetCustomColors = false) => {
    const preset = getCategoryPageStylePreset(styleId);
    const arch = preset.archetype;
    setSettings({
      ...settings,
      categoryPageStyleId: preset.id,
      categoryPageConfig: {
        ...currentCfg,
        mobileColumns: arch.defaultMobileCols,
        mobileCardDensity: arch.defaultMobileDensity,
        mobileCtaLayout: arch.defaultMobileCtaLayout,
        mobileFilterLayout: arch.defaultMobileFilterLayout,
        showDesktopSidebarFilters: arch.hasDesktopSidebar,
        categoryMenuOrientation: arch.hasDesktopSidebar ? 'vertical' : 'horizontal',
        desktopColumns: 'inherit',
        ...(resetCustomColors ? {customColorsEnabled: false} : {}),
      },
    });
    onFeedback(
      resetCustomColors
        ? `Applied ${preset.code} (${preset.name}) and reset custom Category colors. Click "Save Category Page Settings" to publish.`
        : `Applied ${preset.code} (${preset.name}) with ${arch.defaultMobileCols}-col mobile layout & ${arch.defaultMobileFilterLayout.replace(/_/g, ' ')}.`,
    );
  };

  const switchModeValue: 'both' | 'desktop' | 'mobile' | 'off' =
    currentCfg.categoryMenuSwitchDesktop && currentCfg.categoryMenuSwitchMobile
      ? 'both'
      : currentCfg.categoryMenuSwitchDesktop
        ? 'desktop'
        : currentCfg.categoryMenuSwitchMobile
          ? 'mobile'
          : 'off';

  const setSwitchMode = (mode: 'both' | 'desktop' | 'mobile' | 'off') => {
    updateCfg({
      categoryMenuSwitchDesktop: mode === 'both' || mode === 'desktop',
      categoryMenuSwitchMobile: mode === 'both' || mode === 'mobile',
    });
  };

  const setDesktopMenuOrientation = (orientation: CategoryPageMenuOrientation) => {
    updateCfg({
      categoryMenuOrientation: orientation,
      showDesktopSidebarFilters: orientation === 'vertical',
    });
  };

  const applyOffWhiteEmeraldGoldCategory = () => {
    updateCfg({
      customColorsEnabled: true,
      bgColor: '#FAF7F2',
      surfaceBgColor: '#FFFFFF',
      textColor: '#063B2B',
      mutedTextColor: '#1E5A46',
      accentColor: '#DFC178',
      borderColor: '#D7CBB4',
    });
    onFeedback('Applied Off-White · Deep Emerald Green · Soft Gold palette to Category Page.');
  };

  const filteredStyles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CATEGORY_PAGE_200_STYLES.filter((st) => {
      if (archetypeFilter !== 'all' && st.archetype.key !== archetypeFilter) return false;
      if (toneFilter === 'dark' && !st.palette.isDark) return false;
      if (toneFilter === 'light' && st.palette.isDark) return false;
      if (!q) return true;
      return (
        st.code.toLowerCase().includes(q) ||
        st.name.toLowerCase().includes(q) ||
        st.archetype.brandInspiration.toLowerCase().includes(q) ||
        st.palette.name.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, archetypeFilter, toneFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredStyles.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedStyles = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredStyles.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredStyles, safePage]);

  return (
    <div className="space-y-6 text-xs">
      {/* Top Action Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            Category Page Studio (200 Styles &amp; Mobile Customizer)
          </h1>
          <p className="text-sm text-[#6B5E52] mt-1">
            Customize mobile grids (1-col or 2-col), button stacking, sticky sort bar, slide-out
            mobile filter drawer, desktop sidebar, and 200 category archive templates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={applyOffWhiteEmeraldGoldCategory}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#DFC178] text-[#063B2B] border border-[#C8A85C] font-semibold cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Off-White · Emerald · Gold</span>
          </button>
          <button
            type="button"
            onClick={() => applyCategoryStyle(activePreset.id, true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white text-[#7A241D] border border-[#E4D9C8] hover:border-[#7A241D] font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Custom Colors</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSaveSettings(settings)}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-[#7A241D] hover:bg-[#621B15] text-white font-semibold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Category Page Settings'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Customization & Live Preview Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F3ECE1]">
            <div className="flex items-center gap-2.5">
              <SlidersHorizontal className="w-4 h-4 text-[#7A241D]" />
              <div>
                <h2 className="font-display text-lg font-semibold text-[#1F1A16]">
                  Mobile &amp; Archive Responsive Controls ({activePreset.code})
                </h2>
                <p className="text-[11px] text-[#6B5E52]">{activePreset.name}</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded bg-[#F3ECE1] text-[#7A241D] font-semibold">
              {activePreset.archetype.brandInspiration} Architecture
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                Mobile Columns (&lt;640px)
              </label>
              <select
                value={String(currentCfg.mobileColumns)}
                onChange={(e) => updateCfg({mobileColumns: e.target.value === '1' ? 1 : 2})}
                className="w-full px-2.5 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-medium"
              >
                <option value="2">2 Columns (App Marketplace Grid)</option>
                <option value="1">1 Column (Full Showcase Card)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                Tablet Columns (640px–1023px)
              </label>
              <select
                value={String(currentCfg.tabletColumns)}
                onChange={(e) => updateCfg({tabletColumns: e.target.value === '3' ? 3 : 2})}
                className="w-full px-2.5 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-medium"
              >
                <option value="2">2 Columns</option>
                <option value="3">3 Columns</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                Desktop Columns (1024px+)
              </label>
              <select
                value={String(currentCfg.desktopColumns)}
                onChange={(e) => {
                  const v = e.target.value;
                  updateCfg({
                    desktopColumns:
                      v === '2' ? 2 : v === '3' ? 3 : v === '4' ? 4 : v === '5' ? 5 : 'inherit',
                  });
                }}
                className="w-full px-2.5 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-medium"
              >
                <option value="inherit">
                  Auto from Style ({activePreset.archetype.defaultDesktopCols} Cols)
                </option>
                <option value="2">2 Columns (Editorial)</option>
                <option value="3">3 Columns (Boutique)</option>
                <option value="4">4 Columns (Flagship)</option>
                <option value="5">5 Columns (High-Density)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                Mobile Card Spacing &amp; Density
              </label>
              <select
                value={currentCfg.mobileCardDensity}
                onChange={(e) =>
                  updateCfg({mobileCardDensity: e.target.value as CategoryPageMobileDensity})
                }
                className="w-full px-2.5 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-medium"
              >
                <option value="ultra_compact">Ultra Compact (Max Products)</option>
                <option value="compact">Compact Balanced</option>
                <option value="comfortable">Comfortable Airy Padding</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                Mobile Button / CTA Layout
              </label>
              <select
                value={currentCfg.mobileCtaLayout}
                onChange={(e) =>
                  updateCfg({mobileCtaLayout: e.target.value as CategoryPageMobileCtaLayout})
                }
                className="w-full px-2.5 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-medium"
              >
                <option value="stacked_full">Stacked Full-Width Buttons</option>
                <option value="side_by_side">Side-by-Side Auto-Wrap</option>
                <option value="add_only">Compact Add Only on Phone</option>
                <option value="compact_pills">Rounded Pill CTAs</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                Mobile Category &amp; Filter UI
              </label>
              <select
                value={currentCfg.mobileFilterLayout}
                onChange={(e) =>
                  updateCfg({mobileFilterLayout: e.target.value as CategoryPageMobileFilterLayout})
                }
                className="w-full px-2.5 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-medium"
              >
                <option value="horizontal_scroll">Horizontal Swipe Pills</option>
                <option value="collapsible_drawer">Slide-Out Filter Drawer</option>
                <option value="stacked_pills">Stacked Wrap Pills</option>
              </select>
            </div>
          </div>

          {/* Category Style Menu Orientation (Horizontal / Vertical), Sidebar Side (Left / Right) & Switch ON/OFF */}
          <div className="pt-3 border-t border-[#F3ECE1] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#7A241D]">
                  Category Style Menu &amp; Sidebar Position
                </h3>
                <p className="text-[11px] text-[#6B5E52]">
                  Choose Horizontal (Top Bar) or Vertical (Sidebar), pick Left or Right side, and
                  toggle the live menu switch on Desktop, Mobile, Both, or Off.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => void onSaveSettings(settings)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded text-[11px] font-semibold bg-[#7A241D] hover:bg-[#5E1A15] text-white cursor-pointer disabled:opacity-50 shrink-0"
              >
                <Save className="w-3 h-3" />
                <span>{saving ? 'Saving…' : 'Save Layout'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Desktop Orientation */}
              <div className="p-2.5 rounded-lg border border-[#E4D9C8] bg-[#FAF7F2] space-y-1.5">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#4A3F35]">
                  <Monitor className="w-3.5 h-3.5 text-[#7A241D]" />
                  <span>Desktop Category Menu</span>
                </span>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setDesktopMenuOrientation('horizontal')}
                    className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded border text-[11px] font-semibold cursor-pointer ${
                      currentCfg.categoryMenuOrientation === 'horizontal'
                        ? 'bg-[#7A241D] text-white border-[#7A241D]'
                        : 'bg-white text-[#4A3F35] border-[#E4D9C8] hover:border-[#7A241D]'
                    }`}
                  >
                    <PanelTop className="w-3.5 h-3.5" />
                    <span>Horizontal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDesktopMenuOrientation('vertical')}
                    className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded border text-[11px] font-semibold cursor-pointer ${
                      currentCfg.categoryMenuOrientation !== 'horizontal'
                        ? 'bg-[#7A241D] text-white border-[#7A241D]'
                        : 'bg-white text-[#4A3F35] border-[#E4D9C8] hover:border-[#7A241D]'
                    }`}
                  >
                    {currentCfg.categorySidebarSide === 'right' ? (
                      <PanelRight className="w-3.5 h-3.5" />
                    ) : (
                      <PanelLeft className="w-3.5 h-3.5" />
                    )}
                    <span>Vertical</span>
                  </button>
                </div>
              </div>

              {/* Mobile Orientation */}
              <div className="p-2.5 rounded-lg border border-[#E4D9C8] bg-[#FAF7F2] space-y-1.5">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#4A3F35]">
                  <Smartphone className="w-3.5 h-3.5 text-[#7A241D]" />
                  <span>Mobile Category Menu</span>
                </span>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => updateCfg({mobileCategoryMenuOrientation: 'horizontal'})}
                    className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded border text-[11px] font-semibold cursor-pointer ${
                      currentCfg.mobileCategoryMenuOrientation !== 'vertical'
                        ? 'bg-[#7A241D] text-white border-[#7A241D]'
                        : 'bg-white text-[#4A3F35] border-[#E4D9C8] hover:border-[#7A241D]'
                    }`}
                  >
                    <PanelTop className="w-3.5 h-3.5" />
                    <span>Horizontal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateCfg({mobileCategoryMenuOrientation: 'vertical'})}
                    className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded border text-[11px] font-semibold cursor-pointer ${
                      currentCfg.mobileCategoryMenuOrientation === 'vertical'
                        ? 'bg-[#7A241D] text-white border-[#7A241D]'
                        : 'bg-white text-[#4A3F35] border-[#E4D9C8] hover:border-[#7A241D]'
                    }`}
                  >
                    {currentCfg.categorySidebarSide === 'right' ? (
                      <PanelRight className="w-3.5 h-3.5" />
                    ) : (
                      <PanelLeft className="w-3.5 h-3.5" />
                    )}
                    <span>Vertical</span>
                  </button>
                </div>
              </div>

              {/* Sidebar / Drawer Side */}
              <div className="p-2.5 rounded-lg border border-[#E4D9C8] bg-[#FAF7F2] space-y-1.5">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#4A3F35]">
                  <PanelLeft className="w-3.5 h-3.5 text-[#7A241D]" />
                  <span>Sidebar / Drawer Side</span>
                </span>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => updateCfg({categorySidebarSide: 'left'})}
                    className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded border text-[11px] font-semibold cursor-pointer ${
                      currentCfg.categorySidebarSide !== 'right'
                        ? 'bg-[#7A241D] text-white border-[#7A241D]'
                        : 'bg-white text-[#4A3F35] border-[#E4D9C8] hover:border-[#7A241D]'
                    }`}
                  >
                    <PanelLeft className="w-3.5 h-3.5" />
                    <span>Left Side</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateCfg({categorySidebarSide: 'right'})}
                    className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded border text-[11px] font-semibold cursor-pointer ${
                      currentCfg.categorySidebarSide === 'right'
                        ? 'bg-[#7A241D] text-white border-[#7A241D]'
                        : 'bg-white text-[#4A3F35] border-[#E4D9C8] hover:border-[#7A241D]'
                    }`}
                  >
                    <PanelRight className="w-3.5 h-3.5" />
                    <span>Right Side</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Shopper Style Switch ON/OFF per Mode */}
            <div className="p-3 rounded-lg border border-[#E4D9C8] bg-[#FAF7F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-[#1F1A16]">
                  Live Menu Style Switch Button (ON / OFF)
                </p>
                <p className="text-[10px] text-[#6B5E52]">
                  Show the Horizontal / Vertical (&amp; Left / Right) switcher to visitors on Desktop,
                  Mobile, Both, or hide it completely.
                </p>
              </div>
              <div className="inline-flex flex-wrap items-center gap-1 shrink-0">
                {(
                  [
                    {id: 'both', label: 'Both Modes'},
                    {id: 'desktop', label: 'Desktop Only'},
                    {id: 'mobile', label: 'Mobile Only'},
                    {id: 'off', label: 'Off'},
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSwitchMode(m.id)}
                    className={`px-2.5 py-1.5 rounded border text-[11px] font-semibold cursor-pointer ${
                      switchModeValue === m.id
                        ? 'bg-[#7A241D] text-white border-[#7A241D]'
                        : 'bg-white text-[#4A3F35] border-[#E4D9C8] hover:border-[#7A241D]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-[#E4D9C8] bg-white cursor-pointer font-medium text-[#1F1A16]">
                <span className="inline-flex items-center gap-2">
                  <Monitor className="w-3.5 h-3.5 text-[#7A241D]" />
                  <span>Menu Switch in Desktop Mode</span>
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(currentCfg.categoryMenuSwitchDesktop)}
                  onChange={(e) => updateCfg({categoryMenuSwitchDesktop: e.target.checked})}
                  className="accent-[#7A241D]"
                />
              </label>
              <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-[#E4D9C8] bg-white cursor-pointer font-medium text-[#1F1A16]">
                <span className="inline-flex items-center gap-2">
                  <Smartphone className="w-3.5 h-3.5 text-[#7A241D]" />
                  <span>Menu Switch in Mobile Mode</span>
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(currentCfg.categoryMenuSwitchMobile)}
                  onChange={(e) => updateCfg({categoryMenuSwitchMobile: e.target.checked})}
                  className="accent-[#7A241D]"
                />
              </label>
            </div>
          </div>

          {/* Mobile & Sidebar Behavior Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2 border-t border-[#F3ECE1]">
            {[
              {key: 'mobileStickySortBar', label: 'Sticky Mobile Sort/Filter Bar'},
              {key: 'mobileShowBanner', label: 'Show Category Banner on Mobile'},
              {key: 'mobileShowRatingAndOrigin', label: 'Show Rating & Origin on Mobile'},
              {key: 'mobileShowExcerpt', label: 'Show Short Description on Mobile'},
              {key: 'showDesktopSidebarFilters', label: 'Desktop Sidebar Filter Panel'},
              {key: 'showCurrencySwitcher', label: 'Show Currency Switcher'},
            ].map((item) => {
              const k = item.key as keyof CategoryPageConfig;
              return (
                <label
                  key={item.key}
                  className="flex items-center gap-2 px-3 py-2 rounded-md border border-[#E4D9C8] bg-[#FAF7F2] cursor-pointer font-medium text-[#1F1A16]"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(currentCfg[k])}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      if (k === 'showDesktopSidebarFilters') {
                        updateCfg({
                          showDesktopSidebarFilters: checked,
                          categoryMenuOrientation: checked ? 'vertical' : 'horizontal',
                        });
                      } else {
                        updateCfg({[k]: checked} as Partial<CategoryPageConfig>);
                      }
                    }}
                    className="accent-[#7A241D]"
                  />
                  <span>{item.label}</span>
                </label>
              );
            })}
          </div>

          {/* Custom Color Overrides (Never overwritten by style shift unless Reset clicked) */}
          <div className="pt-3 border-t border-[#F3ECE1] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 font-semibold text-[#1F1A16] cursor-pointer">
                <input
                  type="checkbox"
                  checked={currentCfg.customColorsEnabled}
                  onChange={(e) => updateCfg({customColorsEnabled: e.target.checked})}
                  className="accent-[#7A241D]"
                />
                <span>Lock Custom Category Page Colors (Protected across Style Changes)</span>
              </label>
              <button
                type="button"
                disabled={saving}
                onClick={() => void onSaveSettings(settings)}
                className="px-3 py-1 rounded text-[11px] font-semibold bg-[#7A241D] hover:bg-[#5E1A15] text-white cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save Colors'}
              </button>
            </div>

            {currentCfg.customColorsEnabled && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {(
                  [
                    {key: 'bgColor', label: 'Page BG'},
                    {key: 'surfaceBgColor', label: 'Card Surface'},
                    {key: 'textColor', label: 'Primary Text'},
                    {key: 'mutedTextColor', label: 'Muted Text'},
                    {key: 'accentColor', label: 'Accent / CTA'},
                    {key: 'borderColor', label: 'Border'},
                  ] as const
                ).map((col) => (
                  <label
                    key={col.key}
                    className="flex flex-col gap-1 p-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  >
                    <span className="text-[10px] font-semibold text-[#4A3F35]">{col.label}</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={currentCfg[col.key] || '#FAF7F2'}
                        onChange={(e) => updateCfg({[col.key]: e.target.value})}
                        className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
                      />
                      <span className="font-mono-tabular text-[10px] text-[#6B5E52]">
                        {currentCfg[col.key]}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Live Responsive Preview Card */}
        <div className="lg:col-span-4 bg-white border border-[#E4D9C8] rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#1F1A16]">Live Layout Preview</h3>
              <p className="text-[11px] text-[#6B5E52]">Instant mobile &amp; desktop wireframe</p>
            </div>
            <div className="inline-flex rounded-md border border-[#E4D9C8] overflow-hidden">
              <button
                type="button"
                onClick={() => setPreviewMode('mobile')}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 font-semibold cursor-pointer ${
                  previewMode === 'mobile'
                    ? 'bg-[#7A241D] text-white'
                    : 'bg-[#FAF7F2] text-[#4A3F35]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('desktop')}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 font-semibold cursor-pointer ${
                  previewMode === 'desktop'
                    ? 'bg-[#7A241D] text-white'
                    : 'bg-[#FAF7F2] text-[#4A3F35]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop</span>
              </button>
            </div>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center bg-[#FAF7F2] border border-[#E4D9C8] rounded-xl p-4 gap-3">
            <CategoryMiniPreview preset={activePreset} config={currentCfg} mode={previewMode} />
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-semibold text-[#4A3F35]">
              <span className="px-2 py-0.5 rounded bg-white border border-[#E4D9C8]">
                {previewMode === 'mobile' ? 'Mobile' : 'Desktop'}:{' '}
                {(
                  previewMode === 'mobile'
                    ? currentCfg.mobileCategoryMenuOrientation === 'vertical'
                    : currentCfg.categoryMenuOrientation !== 'horizontal'
                )
                  ? `Vertical (${currentCfg.categorySidebarSide === 'right' ? 'Right' : 'Left'})`
                  : 'Horizontal Top Bar'}
              </span>
              <span
                className={`px-2 py-0.5 rounded border ${
                  (
                    previewMode === 'mobile'
                      ? currentCfg.categoryMenuSwitchMobile
                      : currentCfg.categoryMenuSwitchDesktop
                  )
                    ? 'bg-[#E9F5EC] border-[#A7D7B4] text-[#2E6F40]'
                    : 'bg-white border-[#E4D9C8] text-[#6B5E52]'
                }`}
              >
                Switch:{' '}
                {(
                  previewMode === 'mobile'
                    ? currentCfg.categoryMenuSwitchMobile
                    : currentCfg.categoryMenuSwitchDesktop
                )
                  ? 'ON'
                  : 'OFF'}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-[#6B5E52]">
            Preview updates live for <strong>Horizontal / Vertical</strong> menu orientation,{' '}
            <strong>Left / Right</strong> sidebar side, and <strong>Desktop / Mobile</strong> switch
            visibility.
          </p>
        </div>
      </div>

      {/* 200-Style Filter Bar */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#6B5E52] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search Amazon, Flipkart, Myntra, Zara, Meesho, Apple, CAT-071..."
              className="w-full pl-9 pr-3 py-2 border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={archetypeFilter}
              onChange={(e) => {
                setArchetypeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded-md bg-[#FAF7F2] font-medium"
            >
              <option value="all">All 20 Category Page Architectures (200 Styles)</option>
              {CATEGORY_PAGE_ARCHETYPES_20.map((arch) => (
                <option key={arch.key} value={arch.key}>
                  {arch.name} ({arch.brandInspiration} · 10 Palettes)
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex rounded-md border border-[#E4D9C8] overflow-hidden">
            {(['all', 'light', 'dark'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setToneFilter(t);
                  setCurrentPage(1);
                }}
                className={`flex-1 py-2 font-semibold capitalize cursor-pointer ${
                  toneFilter === t
                    ? 'bg-[#7A241D] text-white'
                    : 'bg-[#FAF7F2] text-[#4A3F35] hover:bg-white'
                }`}
              >
                {t === 'all' ? 'All Tones' : t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B5E52]">
          <span>
            Showing <strong>{pagedStyles.length}</strong> of <strong>{filteredStyles.length}</strong>{' '}
            Category Page Styles (Total 200)
          </span>
          {totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>
              <span className="font-mono-tabular font-semibold text-[#1F1A16] px-2">
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2] disabled:opacity-40 cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 200 Styles Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {pagedStyles.map((st) => {
          const isActive = st.id === activeStyleId;
          return (
            <div
              key={st.id}
              className={`rounded-xl border bg-white overflow-hidden flex flex-col justify-between transition-all ${
                isActive
                  ? 'border-[#7A241D] ring-2 ring-[#7A241D]/25 shadow-sm'
                  : 'border-[#E4D9C8] hover:border-[#B58938]'
              }`}
            >
              <div className="p-3 bg-[#F3ECE1]/60 border-b border-[#EFE6D8]">
                <CategoryMiniPreview
                  preset={st}
                  config={{
                    ...DEFAULT_CATEGORY_PAGE_CONFIG,
                    showDesktopSidebarFilters: st.archetype.hasDesktopSidebar,
                    categoryMenuOrientation: st.archetype.hasDesktopSidebar ? 'vertical' : 'horizontal',
                    categorySidebarSide: currentCfg.categorySidebarSide,
                    categoryMenuSwitchDesktop: currentCfg.categoryMenuSwitchDesktop,
                    categoryMenuSwitchMobile: currentCfg.categoryMenuSwitchMobile,
                  }}
                  mode="desktop"
                />
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[#7A241D]">
                      {st.code}
                    </span>
                    {isActive && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#2E6F40]">
                        <Check className="w-3 h-3" />
                        <span>Active</span>
                      </span>
                    )}
                  </div>
                  <p className="font-display text-base font-semibold text-[#1F1A16] leading-snug">
                    {st.archetype.name}
                  </p>
                  <p className="text-[11px] text-[#6B5E52] line-clamp-1">
                    {st.palette.name} · {st.archetype.defaultMobileCols}-Col Mobile ·{' '}
                    {st.archetype.defaultDesktopCols}-Col Desktop
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyCategoryStyle(st.id, false)}
                    className={`px-2.5 py-2 rounded-md font-semibold cursor-pointer ${
                      isActive
                        ? 'bg-[#2E6F40] text-white'
                        : 'bg-[#7A241D] hover:bg-[#621B15] text-white'
                    }`}
                  >
                    {isActive ? 'Selected' : 'Apply Style'}
                  </button>
                  <button
                    type="button"
                    onClick={() => applyCategoryStyle(st.id, true)}
                    className="px-2.5 py-2 rounded-md border border-[#E4D9C8] bg-[#FAF7F2] hover:bg-white text-[#4A3F35] font-semibold cursor-pointer"
                  >
                    Apply + Reset
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
