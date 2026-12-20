import {
  ArrowRight,
  ArrowUpDown,
  Check,
  LayoutGrid,
  List,
  PanelLeft,
  PanelRight,
  PanelTop,
  Percent,
  Search,
  SlidersHorizontal,
  Star,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {createPortal} from 'react-dom';
import {getCategoryPageStylePreset} from '../lib/categoryPagePresets200.ts';
import {
  CURRENCY_META,
  DEFAULT_CATEGORY_PAGE_CONFIG,
  formatCurrency,
  getDiscountPercent,
  slugify,
  type BannerBlock,
  type CategoryBannerRow,
  type CategoryHighlight,
  type CategoryPageConfig,
  type CurrencyCode,
  type FrontPageDesignConfig,
  type Product,
  type ThemeTypographyAndColorConfig,
} from '../lib/storeTypes.ts';
import {
  ensureContrastText,
  getEffectiveCategoryBannerRows,
  isThemeFieldOverridden,
} from '../lib/themeAndBuilder.ts';
import {BannerMedia} from './BannerMedia.tsx';
import {CountdownTimer} from './CountdownTimer.tsx';
import {ProductImageFrame} from './ProductImageFrame.tsx';
import {ResilientImage} from './ResilientImage.tsx';
import {SacredShowcaseHeader} from './SacredArt.tsx';

export type SortOrder = 'newest' | 'price_asc' | 'price_desc' | 'discount_desc' | 'featured';

interface CategoryPageProps {
  products: Product[];
  categories: CategoryHighlight[];
  activeCategorySlug: string;
  currency: CurrencyCode;
  enabledCurrencies?: CurrencyCode[];
  rates: Record<CurrencyCode, number>;
  pageCountdown?: {enabled: boolean; label: string; endsAt: string; pages?: string[]};
  globalShowAddToCart?: boolean;
  globalShowBuyNow?: boolean;
  frontPageDesign?: FrontPageDesignConfig;
  categoryPageStyleId?: number;
  categoryPageConfig?: CategoryPageConfig;
  theme?: ThemeTypographyAndColorConfig;
  onChangeCurrency: (c: CurrencyCode) => void;
  onSelectCategory: (slug: string) => void;
  onSelectProduct: (slug: string) => void;
  onQuickAdd: (product: Product) => void;
  onBuyNow?: (product: Product) => void;
}

export function CategoryPage({
  products,
  categories,
  activeCategorySlug,
  currency,
  enabledCurrencies = ['INR', 'USD', 'EUR', 'GBP'],
  rates,
  pageCountdown,
  globalShowAddToCart = true,
  globalShowBuyNow = true,
  frontPageDesign,
  categoryPageStyleId = 71,
  categoryPageConfig,
  theme,
  onChangeCurrency,
  onSelectCategory,
  onSelectProduct,
  onQuickAdd,
  onBuyNow,
}: CategoryPageProps) {
  const preset = useMemo(
    () => getCategoryPageStylePreset(categoryPageStyleId),
    [categoryPageStyleId],
  );
  const arch = preset.archetype;

  const cfg: CategoryPageConfig = useMemo(
    () => ({
      ...DEFAULT_CATEGORY_PAGE_CONFIG,
      ...(categoryPageConfig || {}),
    }),
    [categoryPageConfig],
  );

  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [priceBand, setPriceBand] = useState<
    'all' | 'under_999' | '1000_1999' | '2000_4999' | '5000_plus'
  >('all');
  const [customMinPrice, setCustomMinPrice] = useState<string>('');
  const [customMaxPrice, setCustomMaxPrice] = useState<string>('');
  const [sidebarPref, setSidebarPref] = useState<'default' | 'side' | 'top'>(() => {
    try {
      const saved = window.localStorage.getItem('advitya_cat_nav_layout');
      if (saved === 'side' || saved === 'top') return saved;
    } catch {
      // ignore storage errors
    }
    return 'default';
  });
  const [sidebarSidePref, setSidebarSidePref] = useState<'default' | 'left' | 'right'>(() => {
    try {
      const saved = window.localStorage.getItem('advitya_cat_sidebar_side');
      if (saved === 'left' || saved === 'right') return saved;
    } catch {
      // ignore storage errors
    }
    return 'default';
  });
  const [mobileMenuPref, setMobileMenuPref] = useState<'default' | 'horizontal' | 'vertical'>(() => {
    try {
      const saved = window.localStorage.getItem('advitya_cat_mobile_menu_layout');
      if (saved === 'horizontal' || saved === 'vertical') return saved;
    } catch {
      // ignore storage errors
    }
    return 'default';
  });
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(arch.defaultViewMode);
  const [mobileFilterDrawerOpen, setMobileFilterDrawerOpen] = useState(false);

  const toggleCategoryLayout = (mode: 'side' | 'top') => {
    setSidebarPref(mode);
    try {
      window.localStorage.setItem('advitya_cat_nav_layout', mode);
    } catch {
      // ignore storage errors
    }
  };

  const toggleSidebarSide = (side: 'left' | 'right') => {
    setSidebarSidePref(side);
    try {
      window.localStorage.setItem('advitya_cat_sidebar_side', side);
    } catch {
      // ignore storage errors
    }
  };

  const toggleMobileMenuLayout = (mode: 'horizontal' | 'vertical') => {
    setMobileMenuPref(mode);
    try {
      window.localStorage.setItem('advitya_cat_mobile_menu_layout', mode);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    setViewMode(arch.defaultViewMode);
  }, [arch.key, arch.defaultViewMode]);

  // Resolve palette respecting custom Category Page colors > Theme color overrides > 200-Style Palette
  const catPal = useMemo(() => {
    const base = preset.palette;
    const useCustom = Boolean(cfg.customColorsEnabled);

    const bg =
      useCustom && cfg.bgColor
        ? cfg.bgColor
        : isThemeFieldOverridden(theme, 'pageBgColor')
          ? theme?.pageBgColor || base.bg
          : base.bg;
    const surface =
      useCustom && cfg.surfaceBgColor
        ? cfg.surfaceBgColor
        : isThemeFieldOverridden(theme, 'surfaceBgColor')
          ? theme?.surfaceBgColor || base.surface
          : base.surface;
    const border =
      useCustom && cfg.borderColor
        ? cfg.borderColor
        : isThemeFieldOverridden(theme, 'cardBorderColor')
          ? theme?.cardBorderColor || base.border
          : base.border;
    const rawText =
      useCustom && cfg.textColor
        ? cfg.textColor
        : isThemeFieldOverridden(theme, 'bodyColor')
          ? theme?.bodyColor || base.text
          : base.text;
    const rawMuted =
      useCustom && cfg.mutedTextColor
        ? cfg.mutedTextColor
        : isThemeFieldOverridden(theme, 'mutedTextColor')
          ? theme?.mutedTextColor || base.muted
          : base.muted;
    const accent =
      useCustom && cfg.accentColor
        ? cfg.accentColor
        : isThemeFieldOverridden(theme, 'primaryAccentColor')
          ? theme?.primaryAccentColor || base.accent
          : base.accent;

    const text = ensureContrastText(surface, rawText);
    const pageText = ensureContrastText(bg, rawText);
    const muted = ensureContrastText(surface, rawMuted, 3.3);
    const accentText = ensureContrastText(accent, base.accentText);
    const accentOnSurface = ensureContrastText(surface, accent, 3.2);

    return {
      bg,
      surface,
      border,
      text,
      pageText,
      muted,
      accent,
      accentText,
      accentOnSurface,
    };
  }, [preset, cfg, theme]);

  const activeCategoryObj = useMemo(() => {
    if (!activeCategorySlug || activeCategorySlug.toLowerCase() === 'all') return null;
    return (
      categories.find(
        (c) =>
          c.slug.toLowerCase() === activeCategorySlug.toLowerCase() ||
          c.name.toLowerCase() === activeCategorySlug.toLowerCase(),
      ) || null
    );
  }, [categories, activeCategorySlug]);

  const isAllCategorySelected =
    !activeCategorySlug || activeCategorySlug.toLowerCase() === 'all';

  const availableBadgesAndTags = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      const vals = [p.badge, ...(Array.isArray(p.tags) ? p.tags : [])]
        .map((v) => String(v || '').trim())
        .filter(Boolean);
      for (const v of new Set(vals)) {
        map.set(v, (map.get(v) || 0) + 1);
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);
  }, [products]);

  const discountCounts = useMemo(() => {
    const thresholds = [10, 20, 30, 40, 50];
    const counts: Record<number, number> = {};
    for (const t of thresholds) {
      counts[t] = products.filter(
        (p) => getDiscountPercent(p.regularPrice, p.salePrice) >= t,
      ).length;
    }
    return counts;
  }, [products]);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minP = customMinPrice.trim() !== '' ? Number(customMinPrice) : null;
    const maxP = customMaxPrice.trim() !== '' ? Number(customMaxPrice) : null;

    const list = products.filter((p) => {
      const discount = getDiscountPercent(p.regularPrice, p.salePrice);
      const matchesCat =
        isAllCategorySelected ||
        (activeCategoryObj
          ? p.category.toLowerCase() === activeCategoryObj.name.toLowerCase()
          : slugify(p.category) === activeCategorySlug.toLowerCase() ||
            p.category.toLowerCase() === activeCategorySlug.toLowerCase());
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.origin.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q));
      const matchesStock =
        !inStockOnly ||
        p.stock > (p.outOfStockThreshold ?? 0) ||
        p.backorderMode === 'allow';
      const matchesSale = !onSaleOnly || discount > 0;
      const matchesFeatured = !featuredOnly || Boolean(p.featured);
      const matchesDiscount = minDiscount <= 0 || discount >= minDiscount;
      const matchesTag =
        selectedTag === 'all' ||
        String(p.badge || '').trim().toLowerCase() === selectedTag.toLowerCase() ||
        (Array.isArray(p.tags) &&
          p.tags.some((t) => String(t).trim().toLowerCase() === selectedTag.toLowerCase()));
      const matchesPrice =
        priceBand === 'all'
          ? true
          : priceBand === 'under_999'
            ? p.salePrice <= 999
            : priceBand === '1000_1999'
              ? p.salePrice >= 1000 && p.salePrice <= 1999
              : priceBand === '2000_4999'
                ? p.salePrice >= 2000 && p.salePrice <= 4999
                : p.salePrice >= 5000;
      const matchesCustomMin = minP === null || !Number.isFinite(minP) || p.salePrice >= minP;
      const matchesCustomMax = maxP === null || !Number.isFinite(maxP) || p.salePrice <= maxP;

      return (
        matchesCat &&
        matchesSearch &&
        matchesStock &&
        matchesSale &&
        matchesFeatured &&
        matchesDiscount &&
        matchesTag &&
        matchesPrice &&
        matchesCustomMin &&
        matchesCustomMax
      );
    });

    if (sortOrder === 'price_asc') {
      return [...list].sort((a, b) => a.salePrice - b.salePrice);
    }
    if (sortOrder === 'price_desc') {
      return [...list].sort((a, b) => b.salePrice - a.salePrice);
    }
    if (sortOrder === 'discount_desc') {
      return [...list].sort(
        (a, b) =>
          getDiscountPercent(b.regularPrice, b.salePrice) -
          getDiscountPercent(a.regularPrice, a.salePrice),
      );
    }
    if (sortOrder === 'featured') {
      return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return [...list].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [
    products,
    isAllCategorySelected,
    activeCategorySlug,
    activeCategoryObj,
    searchQuery,
    sortOrder,
    inStockOnly,
    onSaleOnly,
    featuredOnly,
    minDiscount,
    selectedTag,
    priceBand,
    customMinPrice,
    customMaxPrice,
  ]);

  const hasActiveFilters =
    priceBand !== 'all' ||
    inStockOnly ||
    onSaleOnly ||
    featuredOnly ||
    minDiscount > 0 ||
    selectedTag !== 'all' ||
    customMinPrice.trim() !== '' ||
    customMaxPrice.trim() !== '' ||
    searchQuery.trim() !== '';

  const clearAllFilters = () => {
    setPriceBand('all');
    setCustomMinPrice('');
    setCustomMaxPrice('');
    setInStockOnly(false);
    setOnSaleOnly(false);
    setFeaturedOnly(false);
    setMinDiscount(0);
    setSelectedTag('all');
    setSearchQuery('');
  };

  // Grid & Density Class Computation
  const mobileColsCls = cfg.mobileColumns === 1 ? 'grid-cols-1' : 'grid-cols-2';
  const tabletColsCls = cfg.tabletColumns === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2';
  const resolvedDesktopCols =
    cfg.desktopColumns !== 'inherit'
      ? cfg.desktopColumns
      : arch.defaultDesktopCols || frontPageDesign?.gridColumnsDesktop || 3;
  const desktopColsCls =
    resolvedDesktopCols === 2
      ? 'lg:grid-cols-2'
      : resolvedDesktopCols === 5
        ? 'lg:grid-cols-5'
        : resolvedDesktopCols === 4
          ? 'lg:grid-cols-4'
          : 'lg:grid-cols-3';

  const gapCls =
    cfg.mobileCardDensity === 'ultra_compact'
      ? 'gap-2.5 sm:gap-5'
      : cfg.mobileCardDensity === 'compact'
        ? 'gap-3 sm:gap-6'
        : 'gap-5 sm:gap-7';

  const cardPadCls =
    cfg.mobileCardDensity === 'ultra_compact'
      ? 'p-2.5 sm:p-4'
      : cfg.mobileCardDensity === 'compact'
        ? 'p-3 sm:p-4'
        : 'p-4 sm:p-5';

  const cardRadiusPx = frontPageDesign?.cardRadiusPx ?? arch.cardRadiusPx ?? 10;
  const radiusStyle = {borderRadius: `${cardRadiusPx}px`};
  const cardElevation =
    arch.elevation === 'bold_border'
      ? 'border-2 shadow-none'
      : arch.elevation === 'shadow'
        ? 'border shadow-sm'
        : 'border shadow-none';

  const aspectCls =
    arch.cardAspect === '4/5'
      ? 'aspect-[4/5]'
      : arch.cardAspect === '1/1'
        ? 'aspect-square'
        : arch.cardAspect === '3/4'
          ? 'aspect-[3/4]'
          : 'aspect-[4/3]';

  const activeTitle = activeCategoryObj
    ? activeCategoryObj.name
    : !isAllCategorySelected
      ? activeCategorySlug.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      : 'All Sacred Offerings';
  const activeSubtitle = activeCategoryObj
    ? activeCategoryObj.subtitle
    : 'Browse authentic Rudraksha beads, Kumbakonam lost-wax brass idols, japa malas, and curated spiritual essentials.';
  const activeHeroImage =
    activeCategoryObj?.imageUrl ||
    categories[0]?.imageUrl ||
    products[0]?.imageUrl ||
    '/src/assets/images/banner_temple_brass_1796473734125.jpg';

  const countdownNode = activeCategoryObj?.countdownEnabled ? (
    <CountdownTimer
      enabled={activeCategoryObj.countdownEnabled}
      endsAt={activeCategoryObj.countdownEndsAt}
      label={activeCategoryObj.countdownLabel || `${activeCategoryObj.name} Offer Ends In`}
      variant="showcase"
    />
  ) : !activeCategoryObj && pageCountdown?.enabled ? (
    <CountdownTimer
      enabled={pageCountdown.enabled}
      endsAt={pageCountdown.endsAt}
      label={pageCountdown.label || 'All Offerings Batch Ends In'}
      variant="showcase"
    />
  ) : null;

  const allowDesktopSwitch = cfg.categoryMenuSwitchDesktop !== false;
  const allowMobileSwitch = cfg.categoryMenuSwitchMobile !== false;

  const defaultDesktopVertical =
    cfg.categoryMenuOrientation === 'vertical'
      ? true
      : cfg.categoryMenuOrientation === 'horizontal'
        ? false
        : Boolean(cfg.showDesktopSidebarFilters);

  const showSidebar =
    allowDesktopSwitch && sidebarPref === 'side'
      ? true
      : allowDesktopSwitch && sidebarPref === 'top'
        ? false
        : defaultDesktopVertical;

  const effectiveSidebarSide: 'left' | 'right' =
    allowDesktopSwitch && (sidebarSidePref === 'left' || sidebarSidePref === 'right')
      ? sidebarSidePref
      : cfg.categorySidebarSide === 'right'
        ? 'right'
        : 'left';

  const effectiveMobileVertical =
    allowMobileSwitch && mobileMenuPref === 'vertical'
      ? true
      : allowMobileSwitch && mobileMenuPref === 'horizontal'
        ? false
        : cfg.mobileCategoryMenuOrientation === 'vertical';

  function renderMobileAndDesktopCtas(product: Product) {
    const showAdd =
      product.showAddToCartOverride === 'show'
        ? true
        : product.showAddToCartOverride === 'hide'
          ? false
          : globalShowAddToCart !== false;
    const showBuy =
      product.showBuyNowOverride === 'show'
        ? true
        : product.showBuyNowOverride === 'hide'
          ? false
          : globalShowBuyNow !== false;
    const unavailable =
      product.stock <= (product.outOfStockThreshold ?? 0) &&
      product.backorderMode !== 'allow';

    if (!showAdd && !showBuy) {
      return (
        <button
          type="button"
          onClick={() => onSelectProduct(product.slug)}
          className="store-secondary-btn w-full px-3 py-2 text-xs font-semibold border rounded text-center leading-tight cursor-pointer"
        >
          View Details
        </button>
      );
    }

    const ctaMode = cfg.mobileCtaLayout;
    const isTwoColMobile = cfg.mobileColumns === 2;
    const shortAddLabel =
      product.stock > (product.outOfStockThreshold ?? 0)
        ? isTwoColMobile && ctaMode !== 'stacked_full'
          ? 'Add'
          : 'Add to Cart'
        : product.backorderMode === 'allow'
          ? 'Backorder'
          : 'Out of Stock';

    const containerCls =
      ctaMode === 'stacked_full'
        ? 'flex flex-col sm:flex-row sm:flex-wrap gap-1.5 w-full'
        : 'flex flex-wrap items-center gap-1.5 w-full';

    const btnRadiusCls = ctaMode === 'compact_pills' ? 'rounded-full' : 'rounded-md';

    return (
      <div className={containerCls}>
        {showAdd && (
          <button
            type="button"
            onClick={() => onQuickAdd(product)}
            disabled={unavailable}
            className={`store-btn-primary store-btn-add-to-cart ${btnRadiusCls} ${
              ctaMode === 'stacked_full'
                ? 'w-full sm:flex-1 px-3 py-2 text-[11px] sm:text-xs'
                : ctaMode === 'add_only'
                  ? 'w-full sm:w-auto sm:flex-1 px-3 py-2 text-[11px] sm:text-xs'
                  : 'flex-1 min-w-[72px] px-2.5 py-2 text-[11px] sm:text-xs'
            } font-semibold text-center leading-tight disabled:opacity-50 transition-all cursor-pointer`}
          >
            {shortAddLabel}
          </button>
        )}

        {showBuy && onBuyNow && !unavailable && (
          <button
            type="button"
            onClick={() => onBuyNow(product)}
            className={`store-btn-buy-now ${btnRadiusCls} ${
              showAdd ? 'store-secondary-btn border' : 'store-btn-primary'
            } ${
              ctaMode === 'add_only'
                ? 'hidden sm:inline-flex sm:flex-1 items-center justify-center'
                : ctaMode === 'stacked_full'
                  ? 'w-full sm:flex-1'
                  : 'flex-1 min-w-[68px]'
            } px-2.5 py-2 text-[11px] sm:text-xs font-semibold text-center leading-tight transition-colors cursor-pointer`}
          >
            Buy Now
          </button>
        )}
      </div>
    );
  }

  return (
    <main
      style={{
        backgroundColor: catPal.bg,
        color: catPal.pageText,
      }}
      className="w-full px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto py-5 sm:py-9 space-y-5 sm:space-y-7 relative z-20"
    >
      {/* 1) Category Header Banner (6 Architectural Header Styles) */}
      <div className={cfg.mobileShowBanner ? 'block' : 'hidden md:block'}>
        {arch.headerStyle === 'ornate_showcase' && (
          <SacredShowcaseHeader
            eyebrow={`${arch.brandInspiration} · ${preset.code}`}
            title={activeTitle}
            showSideIcons={activeCategoryObj ? activeCategoryObj.showSideIcons !== false : true}
            leftIconKey={activeCategoryObj?.leftIconKey || 'default_ornament'}
            rightIconKey={activeCategoryObj?.rightIconKey || 'default_ornament'}
            leftIconUrl={activeCategoryObj?.leftIconUrl}
            rightIconUrl={activeCategoryObj?.rightIconUrl}
            subtitle={activeSubtitle}
            extra={countdownNode || undefined}
          />
        )}

        {arch.headerStyle === 'minimal_rule' && (
          <section
            style={{borderColor: catPal.border}}
            className="pb-5 border-b flex flex-col md:flex-row md:items-end justify-between gap-4"
          >
            <div className="space-y-1.5 max-w-2xl">
              <p
                style={{color: ensureContrastText(catPal.bg, catPal.accent, 3.2)}}
                className="text-[11px] font-bold uppercase tracking-[0.16em]"
              >
                {activeCategoryObj ? 'Curated Department' : 'Complete Collection'} · {preset.code}
              </p>
              <h1 className="font-display text-2xl sm:text-4xl font-semibold leading-tight">
                {activeTitle}
              </h1>
              <p className="text-xs sm:text-sm opacity-80 leading-relaxed">{activeSubtitle}</p>
            </div>
            {countdownNode && <div className="shrink-0">{countdownNode}</div>}
          </section>
        )}

        {arch.headerStyle === 'centered_editorial' && (
          <section
            style={{borderColor: catPal.border}}
            className="py-5 sm:py-7 border-b text-center max-w-3xl mx-auto space-y-2.5"
          >
            <p
              style={{color: ensureContrastText(catPal.bg, catPal.accent, 3.2)}}
              className="text-[11px] font-bold uppercase tracking-[0.2em]"
            >
              {arch.brandInspiration} Collection
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold leading-tight">
              {activeTitle}
            </h1>
            <p className="text-xs sm:text-sm opacity-80 leading-relaxed">{activeSubtitle}</p>
            {countdownNode && <div className="pt-2 flex justify-center">{countdownNode}</div>}
          </section>
        )}

        {arch.headerStyle === 'compact_breadcrumb' && (
          <section
            style={{
              backgroundColor: catPal.surface,
              borderColor: catPal.border,
              color: catPal.text,
              ...radiusStyle,
            }}
            className="border px-4 py-3.5 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="min-w-0 space-y-0.5">
              <nav aria-label="Breadcrumb" className="text-[11px] opacity-75 flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => onSelectCategory('all')}
                  className="hover:underline cursor-pointer"
                >
                  Catalog
                </button>
                <span>/</span>
                <span className="font-semibold" style={{color: catPal.accentOnSurface}}>
                  {activeTitle}
                </span>
              </nav>
              <h1 className="font-display text-xl sm:text-3xl font-bold truncate">{activeTitle}</h1>
              <p className="text-xs line-clamp-1" style={{color: catPal.muted}}>
                {activeSubtitle}
              </p>
            </div>
            {countdownNode && <div className="shrink-0">{countdownNode}</div>}
          </section>
        )}

        {arch.headerStyle === 'split_banner_card' && (
          <section
            style={{
              backgroundColor: catPal.surface,
              borderColor: catPal.border,
              color: catPal.text,
              ...radiusStyle,
            }}
            className="border overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch"
          >
            <div className="md:col-span-8 p-5 sm:p-8 flex flex-col justify-center space-y-2.5">
              <span
                style={{color: catPal.accentOnSurface}}
                className="text-[11px] font-bold uppercase tracking-[0.15em]"
              >
                {arch.brandInspiration} Studio · {filteredAndSorted.length} Items
              </span>
              <h1 className="font-display text-2xl sm:text-4xl font-semibold leading-tight">
                {activeTitle}
              </h1>
              <p style={{color: catPal.muted}} className="text-xs sm:text-sm leading-relaxed max-w-2xl">
                {activeSubtitle}
              </p>
              {countdownNode && <div className="pt-1">{countdownNode}</div>}
            </div>
            <div className="md:col-span-4 min-h-[150px] sm:min-h-[190px] relative overflow-hidden bg-black/5">
              <ResilientImage
                src={activeHeroImage}
                alt={activeTitle}
                className="w-full h-full object-cover"
              />
            </div>
          </section>
        )}

        {arch.headerStyle === 'hero_gradient_band' && (
          <section
            style={{borderColor: catPal.border, ...radiusStyle}}
            className="relative overflow-hidden border min-h-[180px] sm:min-h-[230px] flex items-end"
          >
            <ResilientImage
              src={activeHeroImage}
              alt={activeTitle}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, rgba(12,12,16,0.88) 0%, rgba(12,12,16,0.58) 55%, rgba(12,12,16,0.25) 100%)',
              }}
            />
            <div className="relative z-10 p-5 sm:p-9 text-white w-full flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#F2D89B]">
                  {arch.brandInspiration} Flagship · {preset.code}
                </p>
                <h1 className="font-display text-2xl sm:text-4xl font-bold text-white leading-tight">
                  {activeTitle}
                </h1>
                <p className="text-xs sm:text-sm text-white/85 leading-relaxed line-clamp-2">
                  {activeSubtitle}
                </p>
              </div>
              {countdownNode && <div className="shrink-0">{countdownNode}</div>}
            </div>
          </section>
        )}
      </div>

      {/* 2) Category Filter Strip & Sticky Mobile Control Bar */}
      <section
        style={{
          backgroundColor: cfg.mobileStickySortBar ? catPal.bg : 'transparent',
          borderColor: catPal.border,
        }}
        className={`flex flex-col gap-3 pb-4 border-b ${
          cfg.mobileStickySortBar ? 'sticky top-0 z-30 pt-2 md:static md:pt-0' : ''
        }`}
      >
        {/* Mobile Horizontal / Vertical Menu Switch (controlled by Admin Mobile ON/OFF) */}
        {allowMobileSwitch && (
          <div className="flex lg:hidden items-center justify-between gap-2">
            <span className="text-[11px] font-semibold opacity-75">Category Menu</span>
            <div
              style={{backgroundColor: catPal.surface, borderColor: catPal.border}}
              className="inline-flex items-center border rounded-md p-0.5 shrink-0"
              title="Switch Mobile Category Menu: Horizontal or Vertical"
            >
              <button
                type="button"
                onClick={() => toggleMobileMenuLayout('horizontal')}
                aria-pressed={!effectiveMobileVertical}
                style={
                  !effectiveMobileVertical
                    ? {backgroundColor: catPal.accent, color: catPal.accentText}
                    : {color: catPal.text}
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold cursor-pointer"
              >
                <PanelTop className="w-3 h-3" />
                <span>Horizontal</span>
              </button>
              <button
                type="button"
                onClick={() => toggleMobileMenuLayout('vertical')}
                aria-pressed={effectiveMobileVertical}
                style={
                  effectiveMobileVertical
                    ? {backgroundColor: catPal.accent, color: catPal.accentText}
                    : {color: catPal.text}
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold cursor-pointer"
              >
                {effectiveSidebarSide === 'right' ? (
                  <PanelRight className="w-3 h-3" />
                ) : (
                  <PanelLeft className="w-3 h-3" />
                )}
                <span>Vertical</span>
              </button>
            </div>
          </div>
        )}

        {/* Mobile Filter Bar: Collapsible Drawer trigger OR Vertical Menu OR Horizontal Scroll / Stacked Pills */}
        {cfg.mobileFilterLayout === 'collapsible_drawer' ? (
          <div className="flex lg:hidden items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobileFilterDrawerOpen(true)}
              style={{
                backgroundColor: catPal.surface,
                borderColor: catPal.border,
                color: catPal.text,
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 border rounded-md text-xs font-semibold cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" style={{color: catPal.accentOnSurface}} />
              <span>Filter &amp; Categories</span>
            </button>

            <div
              style={{
                backgroundColor: catPal.surface,
                borderColor: catPal.border,
                color: catPal.text,
              }}
              className="flex items-center gap-1.5 border rounded-md px-2.5 py-1.5 flex-1 max-w-[200px]"
            >
              <ArrowUpDown className="w-3.5 h-3.5 shrink-0" style={{color: catPal.accentOnSurface}} />
              <select
                aria-label="Sort category products on mobile"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                style={{backgroundColor: catPal.surface, color: catPal.text}}
                className="text-xs font-semibold w-full focus:outline-none cursor-pointer"
              >
                <option value="newest">Newest First</option>
                <option value="price_asc">Price: Low → High</option>
                <option value="price_desc">Price: High → Low</option>
                <option value="discount_desc">Discount: High → Low (%)</option>
                <option value="featured">Featured</option>
              </select>
            </div>
          </div>
        ) : effectiveMobileVertical ? (
          <div
            style={{
              backgroundColor: catPal.surface,
              borderColor: catPal.border,
              ...radiusStyle,
            }}
            className="flex lg:hidden flex-col border p-1.5 gap-1"
          >
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              style={
                isAllCategorySelected
                  ? {backgroundColor: catPal.accent, color: catPal.accentText}
                  : {color: catPal.text}
              }
              className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded cursor-pointer text-left"
            >
              <span>All Categories</span>
              <span className="opacity-80 tabular-nums">{products.length}</span>
            </button>
            {categories.map((cat) => {
              const count = products.filter(
                (p) => p.category.toLowerCase() === cat.name.toLowerCase(),
              ).length;
              const isSelected = activeCategoryObj?.id === cat.id;
              return (
                <button
                  key={`mob-vert-${cat.id}`}
                  type="button"
                  onClick={() => onSelectCategory(cat.slug)}
                  style={
                    isSelected
                      ? {backgroundColor: catPal.accent, color: catPal.accentText}
                      : {color: catPal.text}
                  }
                  className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded cursor-pointer text-left"
                >
                  <span className="truncate">{cat.name}</span>
                  <span className="opacity-75 tabular-nums shrink-0">{count}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div
            className={
              cfg.mobileFilterLayout === 'stacked_pills'
                ? 'flex lg:hidden flex-wrap items-center gap-1.5'
                : 'flex lg:hidden overflow-x-auto pb-1'
            }
          >
            <div
              className={`flex items-center gap-1.5 ${
                cfg.mobileFilterLayout === 'horizontal_scroll' ? 'min-w-max' : 'flex-wrap'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectCategory('all')}
                style={
                  isAllCategorySelected
                    ? {backgroundColor: catPal.accent, color: catPal.accentText, borderColor: catPal.accent}
                    : {backgroundColor: catPal.surface, color: catPal.text, borderColor: catPal.border}
                }
                className="px-3 py-1.5 text-xs font-semibold rounded-md border whitespace-nowrap cursor-pointer"
              >
                All ({products.length})
              </button>
              {categories.map((cat) => {
                const count = products.filter(
                  (p) => p.category.toLowerCase() === cat.name.toLowerCase(),
                ).length;
                const isSelected = activeCategoryObj?.id === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategory(cat.slug)}
                    style={
                      isSelected
                        ? {backgroundColor: catPal.accent, color: catPal.accentText, borderColor: catPal.accent}
                        : {backgroundColor: catPal.surface, color: catPal.text, borderColor: catPal.border}
                    }
                    className="px-3 py-1.5 text-xs font-semibold rounded-md border whitespace-nowrap cursor-pointer"
                  >
                    {cat.name} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Desktop Category Tabs (hidden if desktop left sidebar is enabled to avoid duplication) */}
        {!showSidebar && (
          <div
            style={{backgroundColor: catPal.surface, borderColor: catPal.border}}
            className="hidden lg:flex flex-wrap items-center gap-1.5 p-1.5 border rounded-lg w-fit max-w-full"
          >
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              style={
                isAllCategorySelected
                  ? {backgroundColor: catPal.accent, color: catPal.accentText}
                  : {color: catPal.text}
              }
              className="px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer"
            >
              All Categories ({products.length})
            </button>
            {categories.map((cat) => {
              const count = products.filter(
                (p) => p.category.toLowerCase() === cat.name.toLowerCase(),
              ).length;
              const isSelected = activeCategoryObj?.id === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.slug)}
                  style={
                    isSelected
                      ? {backgroundColor: catPal.accent, color: catPal.accentText}
                      : {color: catPal.text}
                  }
                  className="px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer"
                >
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Toolbar: Count + Active Chips + Layout Switch + Search + Sort + View Mode + Currency */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-medium opacity-80">
              Showing <strong>{filteredAndSorted.length}</strong> item(s)
            </p>
            {minDiscount > 0 && (
              <button
                type="button"
                onClick={() => setMinDiscount(0)}
                style={{backgroundColor: catPal.surface, borderColor: catPal.border, color: catPal.text}}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-semibold cursor-pointer"
              >
                <span>{minDiscount}%+ Off</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {onSaleOnly && (
              <button
                type="button"
                onClick={() => setOnSaleOnly(false)}
                style={{backgroundColor: catPal.surface, borderColor: catPal.border, color: catPal.text}}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-semibold cursor-pointer"
              >
                <span>On Sale</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {featuredOnly && (
              <button
                type="button"
                onClick={() => setFeaturedOnly(false)}
                style={{backgroundColor: catPal.surface, borderColor: catPal.border, color: catPal.text}}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-semibold cursor-pointer"
              >
                <span>Featured</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {selectedTag !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedTag('all')}
                style={{backgroundColor: catPal.surface, borderColor: catPal.border, color: catPal.text}}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-semibold cursor-pointer"
              >
                <span>{selectedTag}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                style={{color: ensureContrastText(catPal.bg, catPal.accent, 3.2)}}
                className="text-xs underline font-semibold cursor-pointer"
              >
                Reset All Filters
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:flex-initial min-w-[140px]">
              <Search
                className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none opacity-60"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search category..."
                aria-label="Search products in category"
                style={{
                  backgroundColor: catPal.surface,
                  borderColor: catPal.border,
                  color: catPal.text,
                }}
                className="w-full sm:w-48 pl-8 pr-2.5 py-1.5 text-xs border rounded-md focus:outline-none"
              />
            </div>

            {/* Sort Selector */}
            <div
              style={{
                backgroundColor: catPal.surface,
                borderColor: catPal.border,
                color: catPal.text,
              }}
              className={`${
                cfg.mobileFilterLayout === 'collapsible_drawer' ? 'hidden lg:flex' : 'flex'
              } items-center gap-1.5 border rounded-md px-2.5 py-1.5`}
            >
              <ArrowUpDown className="w-3.5 h-3.5 shrink-0" style={{color: catPal.accentOnSurface}} />
              <label htmlFor="category-sort" className="text-xs font-semibold opacity-75 hidden sm:inline">
                Sort:
              </label>
              <select
                id="category-sort"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                style={{backgroundColor: catPal.surface, color: catPal.text}}
                className="text-xs font-semibold focus:outline-none cursor-pointer"
              >
                <option value="newest">Newest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="discount_desc">Discount: High to Low (%)</option>
                <option value="featured">Featured Offerings</option>
              </select>
            </div>

            {/* Desktop Horizontal / Vertical & Left / Right Switch (controlled by Admin Desktop ON/OFF) */}
            {allowDesktopSwitch && (
              <div className="hidden lg:inline-flex items-center gap-1 shrink-0">
                <div
                  style={{backgroundColor: catPal.surface, borderColor: catPal.border}}
                  className="inline-flex items-center border rounded-md p-0.5 shrink-0"
                  title="Switch Category Menu Layout: Horizontal Top Bar or Vertical Sidebar"
                >
                  <button
                    type="button"
                    onClick={() => toggleCategoryLayout('top')}
                    aria-label="Horizontal Top Bar Menu"
                    aria-pressed={!showSidebar}
                    style={
                      !showSidebar
                        ? {backgroundColor: catPal.accent, color: catPal.accentText}
                        : {color: catPal.text}
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold cursor-pointer"
                  >
                    <PanelTop className="w-3.5 h-3.5" />
                    <span>Horizontal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCategoryLayout('side')}
                    aria-label="Vertical Sidebar Menu"
                    aria-pressed={showSidebar}
                    style={
                      showSidebar
                        ? {backgroundColor: catPal.accent, color: catPal.accentText}
                        : {color: catPal.text}
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold cursor-pointer"
                  >
                    {effectiveSidebarSide === 'right' ? (
                      <PanelRight className="w-3.5 h-3.5" />
                    ) : (
                      <PanelLeft className="w-3.5 h-3.5" />
                    )}
                    <span>Vertical</span>
                  </button>
                </div>

                {showSidebar && (
                  <div
                    style={{backgroundColor: catPal.surface, borderColor: catPal.border}}
                    className="inline-flex items-center border rounded-md p-0.5 shrink-0"
                    title="Sidebar Side: Left or Right"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSidebarSide('left')}
                      aria-label="Place Sidebar on Left"
                      aria-pressed={effectiveSidebarSide === 'left'}
                      style={
                        effectiveSidebarSide === 'left'
                          ? {backgroundColor: catPal.accent, color: catPal.accentText}
                          : {color: catPal.text}
                      }
                      className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded text-[11px] font-semibold cursor-pointer"
                    >
                      <PanelLeft className="w-3.5 h-3.5" />
                      <span>L</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSidebarSide('right')}
                      aria-label="Place Sidebar on Right"
                      aria-pressed={effectiveSidebarSide === 'right'}
                      style={
                        effectiveSidebarSide === 'right'
                          ? {backgroundColor: catPal.accent, color: catPal.accentText}
                          : {color: catPal.text}
                      }
                      className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded text-[11px] font-semibold cursor-pointer"
                    >
                      <PanelRight className="w-3.5 h-3.5" />
                      <span>R</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Grid / List View Switcher */}
            <div
              style={{backgroundColor: catPal.surface, borderColor: catPal.border}}
              className="inline-flex items-center border rounded-md p-0.5 shrink-0"
            >
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid View"
                style={
                  viewMode === 'grid'
                    ? {backgroundColor: catPal.accent, color: catPal.accentText}
                    : {color: catPal.text}
                }
                className="p-1.5 rounded cursor-pointer"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List View"
                style={
                  viewMode === 'list'
                    ? {backgroundColor: catPal.accent, color: catPal.accentText}
                    : {color: catPal.text}
                }
                className="p-1.5 rounded cursor-pointer"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Currency Switcher */}
            {cfg.showCurrencySwitcher !== false && (
              <div
                style={{backgroundColor: catPal.surface, borderColor: catPal.border}}
                className="hidden sm:flex items-center gap-0.5 p-0.5 border rounded-md"
              >
                {(enabledCurrencies.length > 0 ? enabledCurrencies : (['INR'] as CurrencyCode[])).map(
                  (code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => onChangeCurrency(code)}
                      style={
                        currency === code
                          ? {backgroundColor: catPal.accent, color: catPal.accentText}
                          : {color: catPal.text}
                      }
                      className="px-2 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer"
                    >
                      {code} {CURRENCY_META[code].symbol}
                    </button>
                  ),
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3) Main Layout: Optional Desktop Left/Right Filter Sidebar + Catalog Grid/List */}
      <div className={showSidebar ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start' : ''}>
        {showSidebar && (
          <aside
            style={{
              backgroundColor: catPal.surface,
              borderColor: catPal.border,
              color: catPal.text,
              ...radiusStyle,
            }}
            className={`hidden lg:block lg:col-span-3 border p-4 space-y-5 sticky top-4 ${
              effectiveSidebarSide === 'right' ? 'lg:order-2' : 'lg:order-1'
            }`}
          >
            <div>
              <h2
                style={{color: catPal.accentOnSurface}}
                className="text-xs font-bold uppercase tracking-[0.14em] mb-2.5"
              >
                Departments
              </h2>
              <ul className="space-y-1">
                <li>
                  <button
                    type="button"
                    onClick={() => onSelectCategory('all')}
                    style={
                      isAllCategorySelected
                        ? {backgroundColor: catPal.accent, color: catPal.accentText}
                        : {color: catPal.text}
                    }
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs font-semibold cursor-pointer text-left"
                  >
                    <span>All Offerings</span>
                    <span>{products.length}</span>
                  </button>
                </li>
                {categories.map((cat) => {
                  const count = products.filter(
                    (p) => p.category.toLowerCase() === cat.name.toLowerCase(),
                  ).length;
                  const isSelected = activeCategoryObj?.id === cat.id;
                  return (
                    <li key={`side-cat-${cat.id}`}>
                      <button
                        type="button"
                        onClick={() => onSelectCategory(cat.slug)}
                        style={
                          isSelected
                            ? {backgroundColor: catPal.accent, color: catPal.accentText}
                            : {color: catPal.text}
                        }
                        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs font-medium cursor-pointer text-left hover:opacity-85"
                      >
                        <span className="truncate">{cat.name}</span>
                        <span className="opacity-75 shrink-0">{count}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div style={{borderColor: catPal.border}} className="pt-4 border-t space-y-2.5">
              <h3
                style={{color: catPal.accentOnSurface}}
                className="text-xs font-bold uppercase tracking-[0.14em]"
              >
                Price Range (Base INR)
              </h3>
              <div className="space-y-1">
                {(
                  [
                    {key: 'all', label: 'Any Price'},
                    {key: 'under_999', label: 'Under ₹999'},
                    {key: '1000_1999', label: '₹1,000 – ₹1,999'},
                    {key: '2000_4999', label: '₹2,000 – ₹4,999'},
                    {key: '5000_plus', label: '₹5,000+ Flagship'},
                  ] as const
                ).map((pb) => (
                  <button
                    key={pb.key}
                    type="button"
                    onClick={() => {
                      setPriceBand(pb.key);
                      setCustomMinPrice('');
                      setCustomMaxPrice('');
                    }}
                    style={
                      priceBand === pb.key
                        ? {backgroundColor: catPal.accent, color: catPal.accentText}
                        : {color: catPal.text}
                    }
                    className="w-full text-left px-2.5 py-1.5 rounded text-xs font-medium cursor-pointer"
                  >
                    {pb.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <input
                  type="number"
                  min={0}
                  value={customMinPrice}
                  onChange={(e) => {
                    setCustomMinPrice(e.target.value);
                    if (e.target.value) setPriceBand('all');
                  }}
                  placeholder="Min ₹"
                  aria-label="Minimum price"
                  style={{backgroundColor: catPal.bg, borderColor: catPal.border, color: catPal.text}}
                  className="w-full px-2 py-1 text-[11px] border rounded tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={customMaxPrice}
                  onChange={(e) => {
                    setCustomMaxPrice(e.target.value);
                    if (e.target.value) setPriceBand('all');
                  }}
                  placeholder="Max ₹"
                  aria-label="Maximum price"
                  style={{backgroundColor: catPal.bg, borderColor: catPal.border, color: catPal.text}}
                  className="w-full px-2 py-1 text-[11px] border rounded tabular-nums"
                />
              </div>
            </div>

            {/* Discount % Filter */}
            <div style={{borderColor: catPal.border}} className="pt-4 border-t space-y-2">
              <h3
                style={{color: catPal.accentOnSurface}}
                className="text-xs font-bold uppercase tracking-[0.14em] flex items-center gap-1.5"
              >
                <Percent className="w-3.5 h-3.5" />
                <span>Discount %</span>
              </h3>
              <div className="space-y-1">
                {[0, 10, 20, 30, 40, 50].map((pct) => (
                  <button
                    key={`disc-${pct}`}
                    type="button"
                    onClick={() => setMinDiscount(pct)}
                    style={
                      minDiscount === pct
                        ? {backgroundColor: catPal.accent, color: catPal.accentText}
                        : {color: catPal.text}
                    }
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs font-medium cursor-pointer"
                  >
                    <span>{pct === 0 ? 'All Discounts' : `${pct}% Off or More`}</span>
                    <span className="opacity-75 tabular-nums">
                      {pct === 0 ? products.length : discountCounts[pct] || 0}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Badges & Tags Filter */}
            {availableBadgesAndTags.length > 0 && (
              <div style={{borderColor: catPal.border}} className="pt-4 border-t space-y-2">
                <h3
                  style={{color: catPal.accentOnSurface}}
                  className="text-xs font-bold uppercase tracking-[0.14em] flex items-center gap-1.5"
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>Badges &amp; Tags</span>
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedTag('all')}
                    style={
                      selectedTag === 'all'
                        ? {backgroundColor: catPal.accent, color: catPal.accentText, borderColor: catPal.accent}
                        : {backgroundColor: catPal.bg, color: catPal.text, borderColor: catPal.border}
                    }
                    className="px-2 py-1 rounded border text-[11px] font-semibold cursor-pointer"
                  >
                    All
                  </button>
                  {availableBadgesAndTags.map(([tagName, cnt]) => (
                    <button
                      key={`tag-${tagName}`}
                      type="button"
                      onClick={() => setSelectedTag(tagName)}
                      style={
                        selectedTag === tagName
                          ? {backgroundColor: catPal.accent, color: catPal.accentText, borderColor: catPal.accent}
                          : {backgroundColor: catPal.bg, color: catPal.text, borderColor: catPal.border}
                      }
                      className="px-2 py-1 rounded border text-[11px] font-medium cursor-pointer"
                    >
                      {tagName} ({cnt})
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Availability & Special Offer Toggles */}
            <div style={{borderColor: catPal.border}} className="pt-4 border-t space-y-2">
              <h3
                style={{color: catPal.accentOnSurface}}
                className="text-xs font-bold uppercase tracking-[0.14em]"
              >
                Availability &amp; Offers
              </h3>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="accent-current"
                />
                <span>In-Stock Ready to Ship Only</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={onSaleOnly}
                  onChange={(e) => setOnSaleOnly(e.target.checked)}
                  className="accent-current"
                />
                <span>On Sale / Discounted Only</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={featuredOnly}
                  onChange={(e) => setFeaturedOnly(e.target.checked)}
                  className="accent-current"
                />
                <span>Featured Offerings Only</span>
              </label>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                style={{borderColor: catPal.border, color: catPal.accentOnSurface}}
                className="w-full py-2 rounded border text-xs font-semibold hover:opacity-80 cursor-pointer"
              >
                Clear All Filters
              </button>
            )}
          </aside>
        )}

        <div
          className={
            showSidebar
              ? `lg:col-span-9 ${effectiveSidebarSide === 'right' ? 'lg:order-1' : 'lg:order-2'}`
              : ''
          }
        >
          {filteredAndSorted.length === 0 ? (
            <div
              style={{
                backgroundColor: catPal.surface,
                borderColor: catPal.border,
                color: catPal.text,
                ...radiusStyle,
              }}
              className="border p-10 text-center space-y-3"
            >
              <p className="font-display text-2xl font-semibold">
                No products match your selected filters
              </p>
              <p style={{color: catPal.muted}} className="text-sm max-w-md mx-auto">
                Try clearing the search term or selecting all categories to view our full collection.
              </p>
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('all');
                  clearAllFilters();
                }}
                className="store-btn-primary px-5 py-2 text-xs font-semibold cursor-pointer"
              >
                Reset &amp; View All Offerings
              </button>
            </div>
          ) : viewMode === 'list' ? (
            <div className="space-y-4">
              {filteredAndSorted.map((product) => {
                const discount = getDiscountPercent(product.regularPrice, product.salePrice);
                return (
                  <article
                    key={product.id}
                    style={{
                      backgroundColor: catPal.surface,
                      borderColor: catPal.border,
                      color: catPal.text,
                      ...radiusStyle,
                    }}
                    className={`group ${cardElevation} overflow-hidden flex flex-col sm:flex-row transition-all hover:shadow-md`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product.slug)}
                      style={{borderColor: catPal.border}}
                      className="store-fit-frame sm:w-56 md:w-64 aspect-[4/3] sm:aspect-auto sm:min-h-[190px] sm:max-h-[260px] shrink-0 bg-[#FAF7F2] border-b sm:border-b-0 sm:border-r overflow-hidden cursor-pointer"
                    >
                      <ResilientImage
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </button>
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="font-semibold" style={{color: catPal.muted}}>
                            {product.category}
                          </span>
                          <span style={{color: catPal.muted}}>· {product.origin}</span>
                          {product.badge && (
                            <span
                              style={{color: catPal.accentOnSurface}}
                              className="font-bold uppercase tracking-wider"
                            >
                              · {product.badge}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product.slug)}
                          className="store-product-title text-left font-display text-lg sm:text-xl font-semibold leading-snug cursor-pointer"
                        >
                          {product.name}
                        </button>
                        <p style={{color: catPal.muted}} className="text-xs sm:text-sm line-clamp-2">
                          {product.shortDescription}
                        </p>
                      </div>

                      <div
                        style={{borderColor: catPal.border}}
                        className="pt-3 border-t flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex items-baseline gap-2 tabular-nums flex-wrap">
                          <span className="store-product-price text-lg font-bold">
                            {formatCurrency(product.salePrice, currency, rates)}
                          </span>
                          {product.regularPrice > product.salePrice && (
                            <span className="store-product-regular-price text-xs line-through">
                              {formatCurrency(product.regularPrice, currency, rates)}
                            </span>
                          )}
                          {discount > 0 && (
                            <span className="store-product-discount text-xs font-bold">
                              {discount}% off
                            </span>
                          )}
                        </div>
                        <div className="w-full sm:w-auto sm:min-w-[220px]">
                          {renderMobileAndDesktopCtas(product)}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className={`grid ${mobileColsCls} ${tabletColsCls} ${desktopColsCls} ${gapCls}`}>
              {filteredAndSorted.map((product) => {
                const discount = getDiscountPercent(product.regularPrice, product.salePrice);
                const reviewScore = product.featured ? '4.9' : '4.7';
                return (
                  <article
                    key={product.id}
                    style={{
                      ...radiusStyle,
                      backgroundColor: catPal.surface,
                      borderColor: catPal.border,
                      color: catPal.text,
                    }}
                    className={`fp-product-card group ${cardElevation} overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md`}
                  >
                    <div
                      style={{borderColor: catPal.border}}
                      className="store-fit-frame relative w-full border-b overflow-hidden"
                    >
                      <ProductImageFrame
                        src={product.imageUrl}
                        alt={product.name}
                        floatingIcons={product.floatingIcons}
                        imageMotion={product.imageMotion}
                        seed={product.id}
                        aspectClass="aspect-[1200/896]"
                        targetWidth={640}
                        targetHeight={478}
                        quality={88}
                        onClick={() => onSelectProduct(product.slug)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectProduct(product.slug);
                          }
                        }}
                        imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
                        className="w-full cursor-pointer"
                      />
                      {discount > 0 && (
                        <span
                          style={{backgroundColor: catPal.accent, color: catPal.accentText}}
                          className="absolute top-2 left-2 z-20 px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums shadow-xs"
                        >
                          -{discount}%
                        </span>
                      )}
                    </div>

                    <div className={`${cardPadCls} flex-1 flex flex-col gap-1.5`}>
                      <div
                        className={`${
                          cfg.mobileShowRatingAndOrigin ? 'flex' : 'hidden sm:flex'
                        } items-center gap-1.5 text-[10px] sm:text-xs flex-wrap`}
                        style={{color: catPal.muted}}
                      >
                        <span className="truncate font-medium">{product.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{product.origin}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectProduct(product.slug)}
                        className={`store-product-title text-left font-display ${
                          arch.cardStyle === 'streetwear_drop'
                            ? 'text-sm sm:text-lg uppercase font-bold tracking-tight'
                            : cfg.mobileColumns === 2
                              ? 'text-sm sm:text-base font-semibold line-clamp-2'
                              : 'text-lg sm:text-xl font-semibold line-clamp-2'
                        } leading-snug cursor-pointer`}
                      >
                        {product.name}
                      </button>

                      {arch.showRatingRow && (
                        <div
                          className={`${
                            cfg.mobileShowRatingAndOrigin ? 'flex' : 'hidden sm:flex'
                          } items-center gap-1 text-[11px] tabular-nums`}
                        >
                          <span className="inline-flex items-center gap-0.5 font-semibold text-[#D97706]">
                            <Star className="w-3 h-3 fill-current" />
                            {reviewScore}
                          </span>
                          <span style={{color: catPal.muted}} className="truncate">
                            · Verified
                          </span>
                        </div>
                      )}

                      {arch.showQuickDeliveryBadge && (
                        <div
                          style={{color: catPal.muted}}
                          className="text-[10px] sm:text-[11px] flex items-center gap-1 truncate"
                        >
                          <Truck className="w-3 h-3 shrink-0" />
                          <span className="truncate">Fast &amp; Secure Delivery</span>
                        </div>
                      )}

                      {product.shortDescription && (
                        <p
                          style={{color: catPal.muted}}
                          className={`${
                            cfg.mobileShowExcerpt ? 'block' : 'hidden sm:block'
                          } text-xs sm:text-sm line-clamp-2 leading-relaxed flex-1`}
                        >
                          {product.shortDescription}
                        </p>
                      )}

                      <div
                        style={{borderColor: catPal.border}}
                        className="mt-auto pt-2.5 border-t flex flex-col gap-2"
                      >
                        <div className="flex items-baseline gap-1.5 tabular-nums flex-wrap">
                          <span className="store-product-price text-sm sm:text-base font-bold">
                            {formatCurrency(product.salePrice, currency, rates)}
                          </span>
                          {product.regularPrice > product.salePrice && (
                            <span className="store-product-regular-price text-[11px] line-through">
                              {formatCurrency(product.regularPrice, currency, rates)}
                            </span>
                          )}
                        </div>

                        {renderMobileAndDesktopCtas(product)}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Category-Specific Alternating Promotional Banners (Only Shown on Custom Category Links) */}
      {activeCategoryObj &&
        (() => {
          const catBannerRows: CategoryBannerRow[] = getEffectiveCategoryBannerRows(activeCategoryObj);
          if (!catBannerRows.length) return null;
          return (
            <section className="space-y-6 pt-4">
              {catBannerRows.map((row, rowIdx) => {
                if (row.enabled === false || !row.banners || row.banners.length === 0) return null;
                if (row.layout === '1/1' || row.banners.length === 1) {
                  const banner: BannerBlock = row.banners[0];
                  return (
                    <div
                      key={`${row.id}-${rowIdx}`}
                      style={{
                        backgroundColor: 'var(--theme-banner-scrim-color, #1F1A16)',
                        borderColor: catPal.border,
                      }}
                      className="relative rounded-xl border overflow-hidden min-h-[240px] sm:min-h-[290px] flex items-center"
                    >
                      <BannerMedia
                        mediaType={banner.mediaType}
                        imageUrl={banner.imageUrl}
                        videoUrl={banner.videoUrl}
                        alt={banner.title}
                        className="absolute inset-0 w-full h-full object-cover opacity-80"
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(to right, var(--theme-banner-scrim-color, #1F1A16) 0%, color-mix(in srgb, var(--theme-banner-scrim-color, #1F1A16) 65%, transparent) 55%, color-mix(in srgb, var(--theme-banner-scrim-color, #1F1A16) 25%, transparent) 100%)',
                        }}
                      />
                      <div className="relative z-10 p-6 sm:p-10 max-w-2xl space-y-2.5">
                        {banner.eyebrow && (
                          <p
                            style={{color: 'var(--theme-banner-eyebrow-color, #E8C67A)'}}
                            className="text-[11px] font-semibold uppercase tracking-[0.15em]"
                          >
                            {banner.eyebrow}
                          </p>
                        )}
                        <h3
                          style={{color: 'var(--theme-banner-title-color, #FAF7F2)'}}
                          className="font-display text-2xl sm:text-4xl font-semibold leading-tight"
                        >
                          {banner.title}
                        </h3>
                        {banner.subtitle && (
                          <p
                            style={{color: 'var(--theme-banner-subtitle-color, #E4D9C8)'}}
                            className="text-sm leading-relaxed"
                          >
                            {banner.subtitle}
                          </p>
                        )}
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              onSelectCategory(banner.targetCategory || activeCategoryObj.slug)
                            }
                            style={{
                              backgroundColor: 'var(--theme-banner-cta-bg, #FAF7F2)',
                              color: 'var(--theme-banner-cta-text, #1F1A16)',
                            }}
                            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold hover:opacity-90 rounded-md transition-opacity cursor-pointer"
                          >
                            <span>{banner.ctaLabel || 'Explore Collection'}</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }

                const colCount = row.banners.length;
                const isDense = row.layout === '1/4' || colCount >= 4;
                const isThree = row.layout === '1/3' || colCount === 3;
                const gridColsClass =
                  row.layout === '1/2' || colCount === 2
                    ? 'grid-cols-1 md:grid-cols-2 gap-6'
                    : isThree
                      ? 'grid-cols-1 md:grid-cols-3 gap-5'
                      : row.layout === '1/4' || colCount === 4
                        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'
                        : colCount >= 5
                          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4'
                          : 'grid-cols-1 md:grid-cols-2 gap-6';

                return (
                  <div key={`${row.id}-${rowIdx}`} className={`grid ${gridColsClass}`}>
                    {row.banners.map((banner, bIdx) => (
                      <div
                        key={`${row.id}-${banner.title}-${bIdx}`}
                        style={{
                          backgroundColor: 'var(--theme-banner-scrim-color, #1F1A16)',
                          borderColor: catPal.border,
                        }}
                        className={`relative group rounded-xl overflow-hidden border ${
                          isDense
                            ? 'min-h-[240px] sm:min-h-[260px]'
                            : isThree
                              ? 'min-h-[250px] sm:min-h-[290px]'
                              : 'min-h-[270px] sm:min-h-[320px]'
                        } flex items-end`}
                      >
                        <BannerMedia
                          mediaType={banner.mediaType}
                          imageUrl={banner.imageUrl}
                          videoUrl={banner.videoUrl}
                          alt={banner.title}
                          className="absolute inset-0 w-full h-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                        <div
                          className="absolute inset-0"
                          style={{
                            background:
                              'linear-gradient(to top, var(--theme-banner-scrim-color, #1F1A16) 0%, color-mix(in srgb, var(--theme-banner-scrim-color, #1F1A16) 48%, transparent) 58%, transparent 100%)',
                          }}
                        />
                        <div
                          className={`relative z-10 ${
                            isDense ? 'p-4 sm:p-5 space-y-1.5' : isThree ? 'p-5 sm:p-6 space-y-2' : 'p-6 sm:p-8 space-y-2.5'
                          } max-w-lg`}
                        >
                          {banner.eyebrow && (
                            <p
                              style={{color: 'var(--theme-banner-eyebrow-color, #E8C67A)'}}
                              className="text-[11px] font-semibold uppercase tracking-[0.14em]"
                            >
                              {banner.eyebrow}
                            </p>
                          )}
                          <h3
                            style={{color: 'var(--theme-banner-title-color, #FAF7F2)'}}
                            className={`font-display ${
                              isDense ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
                            } font-semibold leading-tight`}
                          >
                            {banner.title}
                          </h3>
                          {banner.subtitle && (
                            <p
                              style={{color: 'var(--theme-banner-subtitle-color, #E4D9C8)'}}
                              className="text-xs sm:text-sm leading-relaxed line-clamp-2"
                            >
                              {banner.subtitle}
                            </p>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onSelectCategory(banner.targetCategory || activeCategoryObj.slug)
                            }
                            style={{color: 'var(--theme-banner-split-cta-color, #F2D89B)'}}
                            className="inline-flex items-center gap-2 pt-1 text-xs font-semibold hover:opacity-80 cursor-pointer"
                          >
                            <span>{banner.ctaLabel || 'Explore Collection'}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </section>
          );
        })()}

      {/* 4) Mobile Filter & Categories Slide-Out Drawer Portal */}
      {mobileFilterDrawerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileFilterDrawerOpen(false);
            }}
            className={`storefront-portal fixed inset-0 z-[9990] bg-black/60 backdrop-blur-[2px] flex ${
              effectiveSidebarSide === 'right' ? 'justify-end' : 'justify-start'
            }`}
            role="dialog"
            aria-modal="true"
            aria-label="Category Filters & Options"
          >
            <div
              style={{
                backgroundColor: catPal.surface,
                color: catPal.text,
                borderColor: catPal.border,
              }}
              className={`w-80 max-w-[88vw] h-full ${
                effectiveSidebarSide === 'right' ? 'border-l' : 'border-r'
              } flex flex-col shadow-2xl overflow-hidden`}
            >
              <div
                style={{borderColor: catPal.border}}
                className="px-4 py-3.5 border-b flex items-center justify-between gap-2"
              >
                <span className="font-display text-lg font-semibold">Filters &amp; Departments</span>
                <button
                  type="button"
                  onClick={() => setMobileFilterDrawerOpen(false)}
                  aria-label="Close filters"
                  className="p-1.5 rounded hover:bg-black/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
                <div>
                  <p
                    style={{color: catPal.accentOnSurface}}
                    className="font-bold uppercase tracking-wider mb-2"
                  >
                    Category
                  </p>
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCategory('all');
                        setMobileFilterDrawerOpen(false);
                      }}
                      style={
                        isAllCategorySelected
                          ? {backgroundColor: catPal.accent, color: catPal.accentText}
                          : {color: catPal.text}
                      }
                      className="w-full flex items-center justify-between px-3 py-2 rounded font-semibold cursor-pointer"
                    >
                      <span>All Categories</span>
                      <span>{products.length}</span>
                    </button>
                    {categories.map((cat) => {
                      const isSel = activeCategoryObj?.id === cat.id;
                      const count = products.filter(
                        (p) => p.category.toLowerCase() === cat.name.toLowerCase(),
                      ).length;
                      return (
                        <button
                          key={`mob-f-${cat.id}`}
                          type="button"
                          onClick={() => {
                            onSelectCategory(cat.slug);
                            setMobileFilterDrawerOpen(false);
                          }}
                          style={
                            isSel
                              ? {backgroundColor: catPal.accent, color: catPal.accentText}
                              : {color: catPal.text}
                          }
                          className="w-full flex items-center justify-between px-3 py-2 rounded font-medium cursor-pointer"
                        >
                          <span className="truncate">{cat.name}</span>
                          <span>{count}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{borderColor: catPal.border}} className="pt-4 border-t space-y-2">
                  <p
                    style={{color: catPal.accentOnSurface}}
                    className="font-bold uppercase tracking-wider"
                  >
                    Budget (Base INR)
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        {key: 'all', label: 'Any Price'},
                        {key: 'under_999', label: 'Under ₹999'},
                        {key: '1000_1999', label: '₹1,000 – ₹1,999'},
                        {key: '2000_4999', label: '₹2,000 – ₹4,999'},
                        {key: '5000_plus', label: '₹5,000+'},
                      ] as const
                    ).map((pb) => (
                      <button
                        key={`mob-pb-${pb.key}`}
                        type="button"
                        onClick={() => {
                          setPriceBand(pb.key);
                          setCustomMinPrice('');
                          setCustomMaxPrice('');
                        }}
                        style={
                          priceBand === pb.key
                            ? {backgroundColor: catPal.accent, color: catPal.accentText, borderColor: catPal.accent}
                            : {backgroundColor: catPal.bg, color: catPal.text, borderColor: catPal.border}
                        }
                        className="px-2.5 py-2 rounded border font-semibold cursor-pointer flex items-center justify-between"
                      >
                        <span>{pb.label}</span>
                        {priceBand === pb.key && <Check className="w-3 h-3" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mobile Discount % Filter */}
                <div style={{borderColor: catPal.border}} className="pt-4 border-t space-y-2">
                  <p
                    style={{color: catPal.accentOnSurface}}
                    className="font-bold uppercase tracking-wider"
                  >
                    Discount %
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[0, 10, 20, 30, 40, 50].map((pct) => (
                      <button
                        key={`mob-disc-${pct}`}
                        type="button"
                        onClick={() => setMinDiscount(pct)}
                        style={
                          minDiscount === pct
                            ? {backgroundColor: catPal.accent, color: catPal.accentText, borderColor: catPal.accent}
                            : {backgroundColor: catPal.bg, color: catPal.text, borderColor: catPal.border}
                        }
                        className="px-2 py-1.5 rounded border font-semibold cursor-pointer text-center"
                      >
                        {pct === 0 ? 'All' : `${pct}%+`}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{borderColor: catPal.border}} className="pt-4 border-t space-y-2">
                  <label className="flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inStockOnly}
                      onChange={(e) => setInStockOnly(e.target.checked)}
                    />
                    <span>Show In-Stock Items Only</span>
                  </label>
                  <label className="flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onSaleOnly}
                      onChange={(e) => setOnSaleOnly(e.target.checked)}
                    />
                    <span>On Sale / Discounted Only</span>
                  </label>
                  <label className="flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={featuredOnly}
                      onChange={(e) => setFeaturedOnly(e.target.checked)}
                    />
                    <span>Featured Offerings Only</span>
                  </label>
                </div>

                {cfg.showCurrencySwitcher !== false && (
                  <div style={{borderColor: catPal.border}} className="pt-4 border-t space-y-2">
                    <p
                      style={{color: catPal.accentOnSurface}}
                      className="font-bold uppercase tracking-wider"
                    >
                      Currency
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(enabledCurrencies.length > 0 ? enabledCurrencies : (['INR'] as CurrencyCode[])).map(
                        (code) => (
                          <button
                            key={`mob-cur-${code}`}
                            type="button"
                            onClick={() => onChangeCurrency(code)}
                            style={
                              currency === code
                                ? {backgroundColor: catPal.accent, color: catPal.accentText}
                                : {backgroundColor: catPal.bg, color: catPal.text, borderColor: catPal.border}
                            }
                            className="px-3 py-1.5 rounded border font-semibold cursor-pointer"
                          >
                            {code} {CURRENCY_META[code].symbol}
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div style={{borderColor: catPal.border}} className="p-4 border-t flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    clearAllFilters();
                    onSelectCategory('all');
                  }}
                  className="store-secondary-btn flex-1 py-2.5 text-xs font-semibold border rounded cursor-pointer"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFilterDrawerOpen(false)}
                  className="store-btn-primary flex-1 py-2.5 text-xs font-semibold rounded cursor-pointer"
                >
                  Show {filteredAndSorted.length} Items
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </main>
  );
}
