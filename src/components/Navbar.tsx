import {
  ChevronDown,
  ChevronRight,
  Lock,
  Menu,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  getAjaxSearchStylePreset,
  getCartWidgetStylePreset,
} from '../lib/commerceDesignPresets.ts';
import {
  CURRENCY_META,
  formatCurrency,
  type AjaxSearchPlacement,
  type BrandLogoPreset,
  type BrandLogoStyleConfig,
  type ButtonCustomColorsConfig,
  type CartCustomColorsConfig,
  type CartWidgetPlacement,
  type CurrencyCode,
  type EcommerceMenuPresetId,
  type FestivalRuntimeInfo,
  type LogoCustomColorsConfig,
  type MenuItemConfig,
  type MenuLinkType,
  type MenuSubItemConfig,
  type Product,
  type ThemeTypographyAndColorConfig,
  type TopHeaderCmsConfig,
} from '../lib/storeTypes.ts';
import {
  DEFAULT_THEME_CONFIG,
  DEFAULT_TOP_HEADER_CMS,
  ensureContrastText,
  getMenuPresetSpec,
  isThemeFieldOverridden,
  STORE_PAGE_CONTAINER_CLASS,
} from '../lib/themeAndBuilder.ts';
import {getMenuStylePreset, getSideMenuStylePreset} from '../lib/designPresets.ts';
import {tUi} from '../lib/validationAndPricing.ts';
import {GoogleTranslateControl} from './GoogleTranslateControl.tsx';
import {MenuShortcodeRenderer, type MenuShortcodeContext} from './MenuShortcodeRenderer.tsx';
import {ResilientImage} from './ResilientImage.tsx';
import {BrandLockup, BrandLogoMark, MenuIconGraphic} from './SacredArt.tsx';

export type ActiveRoute =
  | {page: 'home'}
  | {page: 'category'; slug: string}
  | {page: 'product'; slug: string}
  | {page: 'page'; slug: string}
  | {page: 'vendors'}
  | {page: 'vendor_store'; slug: string}
  | {page: 'cart'}
  | {page: 'checkout'}
  | {page: 'track'}
  | {page: 'about'}
  | {page: 'contact'}
  | {page: 'policies'}
  | {page: 'account'; mode?: 'customer' | 'seller'}
  | {page: 'admin'};

interface NavbarProps {
  websiteName?: string;
  websiteTagline?: string;
  cartCount: number;
  cartSubtotal?: number;
  activeRoute: ActiveRoute;
  currency: CurrencyCode;
  enabledCurrencies?: CurrencyCode[];
  rates: Record<CurrencyCode, number>;
  language?: string;
  customerName?: string;
  brandLogoUrl?: string;
  brandLogoPreset?: BrandLogoPreset;
  brandLogoStyle?: BrandLogoStyleConfig;
  logoColors?: LogoCustomColorsConfig;
  headerPreset?: EcommerceMenuPresetId;
  menuStyleId?: number;
  sideMenuStyleId?: number;
  ajaxSearchStyleId?: number;
  ajaxSearchDesktopPlacement?: AjaxSearchPlacement;
  ajaxSearchMobilePlacement?: AjaxSearchPlacement;
  cartWidgetStyleId?: number;
  cartDesktopPlacement?: CartWidgetPlacement;
  cartMobilePlacement?: CartWidgetPlacement;
  buttonStyleId?: number;
  buttonColors?: ButtonCustomColorsConfig;
  cartColors?: CartCustomColorsConfig;
  supportPhone?: string;
  theme?: ThemeTypographyAndColorConfig;
  topHeader?: TopHeaderCmsConfig;
  multiSellerEnabled?: boolean;
  menuItems: MenuItemConfig[];
  products: Product[];
  festival?: FestivalRuntimeInfo;
  onChangeCurrency: (currency: CurrencyCode) => void;
  onChangeLanguage?: (lang: string) => void;
  onOpenCart: () => void;
  onQuickAddProduct?: (product: Product) => void;
  onNavigate: (route: ActiveRoute) => void;
  onSelectProduct: (slug: string) => void;
}

export function Navbar({
  websiteName = 'Advitya Sanatani Store',
  websiteTagline = '',
  cartCount,
  cartSubtotal = 0,
  activeRoute,
  currency,
  enabledCurrencies = ['INR', 'USD', 'EUR', 'GBP'],
  rates,
  language = 'en',
  customerName,
  brandLogoUrl,
  brandLogoPreset = 'lotus',
  brandLogoStyle,
  logoColors,
  headerPreset = 'sanctum_classic',
  menuStyleId = 1,
  sideMenuStyleId = 1,
  ajaxSearchStyleId = 1,
  ajaxSearchDesktopPlacement = 'header_inline',
  ajaxSearchMobilePlacement = 'header_inline',
  cartWidgetStyleId = 1,
  cartDesktopPlacement = 'header_right',
  cartMobilePlacement = 'header_right',
  buttonColors,
  cartColors,
  supportPhone,
  theme,
  topHeader,
  multiSellerEnabled = false,
  menuItems,
  products,
  festival,
  onChangeCurrency,
  onChangeLanguage,
  onOpenCart,
  onQuickAddProduct,
  onNavigate,
  onSelectProduct,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCategoryFilter, setSearchCategoryFilter] = useState<string>('all');
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [expandedMobileMenuIds, setExpandedMobileMenuIds] = useState<Record<string, boolean>>({});
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const dropdownContainerRef = useRef<HTMLDivElement | null>(null);

  const preset = getMenuPresetSpec(headerPreset);
  const menuStyle = getMenuStylePreset(menuStyleId);
  const drawerSideStyle = getSideMenuStylePreset(sideMenuStyleId);
  const ajaxStyle = getAjaxSearchStylePreset(ajaxSearchStyleId);
  const rawCartStyle = getCartWidgetStylePreset(cartWidgetStyleId);
  const customCartSpec = buttonColors?.customColorsEnabled ? buttonColors.cart : undefined;
  const cartStyle =
    cartColors?.customColorsEnabled
      ? {
          ...rawCartStyle,
          palette: {
            ...rawCartStyle.palette,
            bg: cartColors.bgColor || rawCartStyle.palette.bg,
            surface: cartColors.surfaceBgColor || rawCartStyle.palette.surface,
            accent: cartColors.badgeBgColor || cartColors.accentColor || rawCartStyle.palette.accent,
            text: cartColors.textColor || rawCartStyle.palette.text,
            accentText: cartColors.badgeTextColor || cartColors.buttonTextColor || rawCartStyle.palette.accentText,
            border: cartColors.borderColor || rawCartStyle.palette.border,
          },
        }
      : customCartSpec &&
          (customCartSpec.bgColor || customCartSpec.textColor || customCartSpec.borderColor)
        ? {
            ...rawCartStyle,
            palette: {
              ...rawCartStyle.palette,
              surface: customCartSpec.bgColor || rawCartStyle.palette.surface,
              accent: customCartSpec.bgColor || rawCartStyle.palette.accent,
              text: customCartSpec.textColor || rawCartStyle.palette.text,
              accentText: customCartSpec.textColor || rawCartStyle.palette.accentText,
              border: customCartSpec.borderColor || rawCartStyle.palette.border,
            },
          }
        : rawCartStyle;
  const hasCustomMenuStyle = (menuStyleId || 1) > 1;
  const activeTheme = theme || DEFAULT_THEME_CONFIG;
  const activeTopHeader = {...DEFAULT_TOP_HEADER_CMS, ...(topHeader || {})};
  const activeCurrencies: CurrencyCode[] =
    enabledCurrencies.length > 0 ? enabledCurrencies : ['INR'];
  const visibleMenu = menuItems.filter((item) => item.enabled !== false);

  const isSingleRowInline =
    preset.navLayout === 'single_row_minimal' ||
    preset.navLayout === 'athletic_center' ||
    preset.navLayout === 'split_highlight_cta';
  const isCenteredLogoSplit =
    preset.navLayout === 'centered_logo_split' ||
    preset.navLayout === 'luxury_gold_emblem';
  const isDrawerOnly = preset.navLayout === 'drawer_editorial';
  const isDarkNavBar = preset.navLayout === 'dark_high_contrast';

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  useEffect(() => {
    function handleDocClick(e: MouseEvent) {
      if (
        dropdownContainerRef.current &&
        !dropdownContainerRef.current.contains(e.target as Node)
      ) {
        setOpenDropdownId(null);
      }
    }
    document.addEventListener('mousedown', handleDocClick);
    return () => document.removeEventListener('mousedown', handleDocClick);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const availableSearchCategories = useMemo(() => {
    const cats = new Set<string>();
    products
      .filter((p) => p.status === 'published')
      .forEach((p) => {
        if (p.category) cats.add(p.category);
      });
    return Array.from(cats).slice(0, 8);
  }, [products]);

  const searchPreviewItems = useMemo(() => {
    const published = products.filter((p) => p.status === 'published');
    const byCat =
      searchCategoryFilter === 'all'
        ? published
        : published.filter((p) => p.category === searchCategoryFilter);
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return byCat.slice(0, ajaxStyle.archetype.dropdownLayout === 'grid_cards' ? 6 : 6);
    }
    return byCat
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q),
      )
      .slice(0, 9);
  }, [products, searchQuery, searchCategoryFilter, ajaxStyle.archetype.dropdownLayout]);

  function resolveIsActive(
    linkType: MenuLinkType,
    categorySlug?: string,
    pageSlug?: string,
  ): boolean {
    if (linkType === 'home') return activeRoute.page === 'home';
    if (linkType === 'category') {
      if (activeRoute.page !== 'category') return false;
      const target = (categorySlug || 'all').toLowerCase();
      return activeRoute.slug.toLowerCase() === target;
    }
    if (linkType === 'page') {
      return activeRoute.page === 'page' && activeRoute.slug === (pageSlug || '');
    }
    return activeRoute.page === linkType;
  }

  function handleNavAction(linkType: MenuLinkType, categorySlug?: string, pageSlug?: string) {
    setMobileMenuOpen(false);
    setOpenDropdownId(null);
    if (linkType === 'home') onNavigate({page: 'home'});
    else if (linkType === 'category') onNavigate({page: 'category', slug: categorySlug || 'all'});
    else if (linkType === 'page') onNavigate({page: 'page', slug: pageSlug || 'journal'});
    else if (linkType === 'track') onNavigate({page: 'track'});
    else if (linkType === 'about') onNavigate({page: 'about'});
    else if (linkType === 'contact') onNavigate({page: 'contact'});
    else if (linkType === 'policies') onNavigate({page: 'policies'});
    else if (linkType === 'account') onNavigate({page: 'account'});
    else if (linkType === 'admin') onNavigate({page: 'admin'});
  }

  function toggleMobileSub(id: string) {
    setExpandedMobileMenuIds((prev) => ({...prev, [id]: !prev[id]}));
  }

  function handleSelectPreviewProduct(slug: string) {
    setSearchOpen(false);
    setSearchQuery('');
    onSelectProduct(slug);
  }

  const effectiveHeaderTextColor =
    isThemeFieldOverridden(activeTheme, 'headerTextColor') || !hasCustomMenuStyle
      ? activeTheme.headerTextColor
      : menuStyle.textColor;
  const effectiveHeaderAccentColor =
    isThemeFieldOverridden(activeTheme, 'headerAccentColor') || !hasCustomMenuStyle
      ? activeTheme.headerAccentColor
      : menuStyle.accentColor;
  const effectiveHeaderBorderColor =
    isThemeFieldOverridden(activeTheme, 'headerBorderColor') || !hasCustomMenuStyle
      ? activeTheme.headerBorderColor
      : menuStyle.borderColor;
  const effectiveHeaderBarBgColor = isThemeFieldOverridden(activeTheme, 'headerBgColor')
    ? activeTheme.headerBgColor
    : hasCustomMenuStyle
      ? menuStyle.barBgColor
      : activeTheme.headerBgColor;

  const shortcodeCtx: MenuShortcodeContext = {
    cartCount,
    currency,
    enabledCurrencies: activeCurrencies,
    supportPhone,
    accentColor: effectiveHeaderAccentColor,
    textColor: effectiveHeaderTextColor,
    onChangeCurrency,
    onOpenCart,
    onOpenSearch: () => setSearchOpen(true),
    onNavigate: (route) => {
      setMobileMenuOpen(false);
      setOpenDropdownId(null);
      onNavigate(route);
    },
  };

  function getLinkStyleClass(isActive: boolean): {className: string; style: Record<string, string | undefined>} {
    const shape = menuStyle.archetype.linkShape;
    const textCaseClass =
      preset.uppercaseLinks || menuStyle.archetype.uppercase
        ? 'uppercase tracking-wider text-[11px]'
        : 'text-[13px]';
    const textCol = effectiveHeaderTextColor;
    const accentCol = effectiveHeaderAccentColor;
    const borderCol = effectiveHeaderBorderColor;

    if (shape === 'pill' || shape === 'floating_tab' || shape === 'cta_pill') {
      return {
        className: `rounded-full ${menuStyle.archetype.denseSpacing ? 'px-2.5 py-1' : 'px-3.5 py-1.5'} font-medium transition-all ${textCaseClass} ${
          isActive ? 'font-semibold shadow-xs' : 'hover:bg-black/5'
        }`,
        style: isActive
          ? {
              backgroundColor: isThemeFieldOverridden(activeTheme, 'headerAccentColor')
                ? activeTheme.headerAccentColor
                : menuStyle.activeBgColor,
              color: menuStyle.activeTextColor,
            }
          : {color: textCol},
      };
    }

    if (shape === 'segmented' || shape === 'double_rule') {
      return {
        className: `rounded-none border-r last:border-r-0 ${menuStyle.archetype.denseSpacing ? 'px-3 py-1.5' : 'px-4 py-2'} font-semibold transition-colors ${textCaseClass}`,
        style: isActive
          ? {
              backgroundColor: isThemeFieldOverridden(activeTheme, 'headerAccentColor')
                ? activeTheme.headerAccentColor
                : menuStyle.activeBgColor,
              color: menuStyle.activeTextColor,
              borderColor: borderCol,
            }
          : {color: textCol, borderColor: borderCol},
      };
    }

    if (shape === 'bracket') {
      return {
        className: `rounded-md px-3 py-1.5 font-medium border transition-colors ${textCaseClass}`,
        style: isActive
          ? {borderColor: accentCol, color: accentCol, fontWeight: '600'}
          : {borderColor: 'transparent', color: textCol},
      };
    }

    if (shape === 'icon_badge') {
      return {
        className: `rounded-lg px-2.5 py-1.5 font-medium border transition-colors ${textCaseClass}`,
        style: isActive
          ? {
              backgroundColor: isThemeFieldOverridden(activeTheme, 'headerAccentColor')
                ? activeTheme.headerAccentColor
                : menuStyle.activeBgColor,
              color: menuStyle.activeTextColor,
              borderColor: accentCol,
            }
          : {
              borderColor: borderCol,
              color: textCol,
            },
      };
    }

    return {
      className: `px-2.5 py-1.5 font-medium transition-opacity ${textCaseClass} ${
        isActive ? 'font-semibold underline underline-offset-4' : 'hover:opacity-80'
      }`,
      style: {color: isActive ? accentCol : textCol},
    };
  }

  function renderNavItems(darkTextSurface = false, limit?: number) {
    const itemsToShow = typeof limit === 'number' ? visibleMenu.slice(0, limit) : visibleMenu;
    return itemsToShow.map((item) => {
      const itemKind = item.itemKind || 'link';
      const subItems = (item.children || []).filter((s) => s.enabled !== false);
      const hasSub = subItems.length > 0;
      const active = resolveIsActive(item.linkType, item.categorySlug, item.pageSlug);
      const isOpen = openDropdownId === item.id;
      const showIcon =
        preset.showIcons ||
        menuStyle.archetype.linkShape === 'icon_badge' ||
        item.iconKey === 'angel' ||
        item.iconKey === 'om';

      const baseLinkColor = darkTextSurface
        ? active
          ? isThemeFieldOverridden(activeTheme, 'headerAccentColor')
            ? activeTheme.headerAccentColor
            : '#F2D89B'
          : isThemeFieldOverridden(activeTheme, 'headerTextColor')
            ? activeTheme.headerTextColor
            : '#FAF7F2'
        : active || isOpen
          ? effectiveHeaderAccentColor
          : effectiveHeaderTextColor;

      const shapeVisual = darkTextSurface
        ? {
            className: `px-2.5 py-1.5 font-medium transition-opacity ${
              preset.uppercaseLinks ? 'uppercase tracking-wider text-[11px]' : 'text-[13px]'
            } ${active || isOpen ? 'font-semibold underline underline-offset-4' : 'hover:opacity-80'}`,
            style: {color: baseLinkColor},
          }
        : getLinkStyleClass(active || isOpen);

      if (itemKind === 'shortcode') {
        return (
          <div key={item.id} className="inline-flex items-center shrink-0 px-1">
            <MenuShortcodeRenderer
              shortcode={item.shortcode}
              fallbackLabel={item.label}
              ctx={shortcodeCtx}
              compact
            />
          </div>
        );
      }

      if (itemKind === 'button') {
        const btnBg =
          item.buttonBgColor ||
          (hasCustomMenuStyle ? menuStyle.accentColor : activeTheme.headerAccentColor);
        const btnTxt = item.buttonTextColor || '#FFFFFF';
        const isOutline = item.buttonVariant === 'outline';
        const radiusClass =
          item.buttonVariant === 'pill'
            ? 'rounded-full'
            : item.buttonVariant === 'solid'
              ? 'rounded-md'
              : 'rounded-full';
        const btnStyle = isOutline
          ? {borderColor: btnBg, color: darkTextSurface ? '#FAF7F2' : btnBg, borderWidth: '1.5px'}
          : {backgroundColor: btnBg, color: btnTxt};

        if (item.linkType === 'external' && item.externalUrl) {
          return (
            <a
              key={item.id}
              href={item.externalUrl}
              target={item.openInNewTab ? '_blank' : undefined}
              rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
              style={btnStyle}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold shadow-xs hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 ${radiusClass}`}
            >
              <MenuIconGraphic iconKey={item.iconKey} iconUrl={item.iconUrl} className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </a>
          );
        }
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleNavAction(item.linkType, item.categorySlug, item.pageSlug)}
            style={btnStyle}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold shadow-xs hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer ${radiusClass}`}
          >
            <MenuIconGraphic iconKey={item.iconKey} iconUrl={item.iconUrl} className="w-3.5 h-3.5" />
            <span>{item.label}</span>
          </button>
        );
      }

      if (item.linkType === 'external' && item.externalUrl && !hasSub) {
        return (
          <a
            key={item.id}
            href={item.externalUrl}
            target={item.openInNewTab ? '_blank' : undefined}
            rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
            style={shapeVisual.style}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${shapeVisual.className}`}
          >
            {showIcon && <MenuIconGraphic iconKey={item.iconKey} iconUrl={item.iconUrl} />}
            <span>{item.label}</span>
          </a>
        );
      }

      if (hasSub) {
        return (
          <div
            key={item.id}
            className="relative"
            onMouseEnter={() => setOpenDropdownId(item.id)}
            onMouseLeave={() => setOpenDropdownId((curr) => (curr === item.id ? null : curr))}
          >
            <button
              type="button"
              onClick={() => setOpenDropdownId((curr) => (curr === item.id ? null : item.id))}
              aria-expanded={isOpen}
              style={shapeVisual.style}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${shapeVisual.className}`}
            >
              {showIcon && <MenuIconGraphic iconKey={item.iconKey} iconUrl={item.iconUrl} />}
              <span>{item.label}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {isOpen && (
              <div className="absolute left-0 top-full pt-1 w-64 z-50">
                <div className="bg-[#FAF7F2] border border-[#E4D9C8] rounded-xl shadow-xl p-1.5 space-y-0.5 text-[#1F1A16]">
                  {item.linkType !== 'external' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleNavAction(item.linkType, item.categorySlug, item.pageSlug)
                      }
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold text-[#7A241D] bg-[#F3ECE1]/70 hover:bg-[#F3ECE1] rounded-lg transition-colors cursor-pointer"
                    >
                      <span>View All {item.label}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {subItems.map((sub: MenuSubItemConfig) => {
                    if (sub.itemKind === 'shortcode') {
                      return (
                        <div key={sub.id} className="px-2 py-1.5">
                          <MenuShortcodeRenderer
                            shortcode={sub.shortcode}
                            fallbackLabel={sub.label}
                            ctx={shortcodeCtx}
                            compact
                          />
                        </div>
                      );
                    }
                    if (sub.itemKind === 'button') {
                      const subBg = sub.buttonBgColor || activeTheme.headerAccentColor;
                      const subTxt = sub.buttonTextColor || '#FFFFFF';
                      return sub.linkType === 'external' && sub.externalUrl ? (
                        <a
                          key={sub.id}
                          href={sub.externalUrl}
                          target={sub.openInNewTab ? '_blank' : undefined}
                          rel={sub.openInNewTab ? 'noopener noreferrer' : undefined}
                          style={{backgroundColor: subBg, color: subTxt}}
                          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg shadow-xs hover:opacity-90"
                        >
                          <MenuIconGraphic iconKey={sub.iconKey} iconUrl={sub.iconUrl} className="w-3.5 h-3.5" />
                          <span className="truncate">{sub.label}</span>
                        </a>
                      ) : (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() =>
                            handleNavAction(sub.linkType, sub.categorySlug, sub.pageSlug)
                          }
                          style={{backgroundColor: subBg, color: subTxt}}
                          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg shadow-xs hover:opacity-90 cursor-pointer"
                        >
                          <MenuIconGraphic iconKey={sub.iconKey} iconUrl={sub.iconUrl} className="w-3.5 h-3.5" />
                          <span className="truncate">{sub.label}</span>
                        </button>
                      );
                    }
                    return sub.linkType === 'external' && sub.externalUrl ? (
                      <a
                        key={sub.id}
                        href={sub.externalUrl}
                        target={sub.openInNewTab ? '_blank' : undefined}
                        rel={sub.openInNewTab ? 'noopener noreferrer' : undefined}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#1F1A16] hover:bg-white rounded-lg transition-colors"
                      >
                        <MenuIconGraphic
                          iconKey={sub.iconKey}
                          iconUrl={sub.iconUrl}
                          className="w-4 h-4"
                        />
                        <span className="truncate">{sub.label}</span>
                      </a>
                    ) : (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() =>
                          handleNavAction(sub.linkType, sub.categorySlug, sub.pageSlug)
                        }
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#1F1A16] hover:bg-white rounded-lg transition-colors text-left cursor-pointer"
                      >
                        <MenuIconGraphic
                          iconKey={sub.iconKey}
                          iconUrl={sub.iconUrl}
                          className="w-4 h-4"
                        />
                        <span className="truncate">{sub.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      }

      if (item.linkType === 'admin') {
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleNavAction('admin')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              active
                ? 'bg-[#1F1A16] text-[#FAF7F2] border-[#1F1A16]'
                : darkTextSurface
                  ? 'border-[#FAF7F2]/40 text-[#FAF7F2] hover:bg-white/10'
                  : 'border-[#E4D9C8] text-[#1F1A16] hover:bg-[#F3ECE1]'
            }`}
          >
            <MenuIconGraphic
              iconKey={item.iconKey || 'shield'}
              iconUrl={item.iconUrl}
              className="w-3.5 h-3.5"
            />
            <span>{item.label}</span>
          </button>
        );
      }

      return (
        <button
          key={item.id}
          type="button"
          onClick={() => handleNavAction(item.linkType, item.categorySlug, item.pageSlug)}
          style={shapeVisual.style}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${shapeVisual.className}`}
        >
          {showIcon && <MenuIconGraphic iconKey={item.iconKey} iconUrl={item.iconUrl} />}
          <span>{item.label}</span>
        </button>
      );
    });
  }

  return (
    <>
      <header
        style={{
          backgroundColor: activeTheme.headerBgColor,
          color: activeTheme.headerTextColor,
          borderColor: activeTheme.headerBorderColor,
        }}
        className="sticky top-0 z-40 backdrop-blur-md border-b"
      >
        {/* Top Announcement & Quick Utility Bar (Editable in Admin Homepage CMS) */}
        {activeTopHeader.enabled !== false && (
          <div
            style={{
              backgroundColor: isThemeFieldOverridden(activeTheme, 'announcementBgColor')
                ? activeTheme.announcementBgColor
                : activeTopHeader.bgColor || activeTheme.announcementBgColor,
              color: isThemeFieldOverridden(activeTheme, 'announcementTextColor')
                ? activeTheme.announcementTextColor
                : activeTopHeader.textColor || activeTheme.announcementTextColor,
            }}
            className="text-xs py-2 px-3.5 sm:px-5 md:px-4 min-[1501px]:px-8"
          >
            <div className="w-full min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 tracking-wide min-w-0">
                {activeTopHeader.showSparkleIcon !== false && (
                  activeTopHeader.announcementIconKey && activeTopHeader.announcementIconKey !== 'sparkles' ? (
                    <MenuIconGraphic
                      iconKey={activeTopHeader.announcementIconKey}
                      className="w-3.5 h-3.5 shrink-0"
                    />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-[#E8C67A] shrink-0" />
                  )
                )}
                <span className="truncate sm:whitespace-normal">
                  {festival && festival.activeTheme !== 'off'
                    ? `${festival.festivalTitle} · `
                    : ''}
                  {activeTopHeader.announcementText}{' '}
                  {activeTopHeader.announcementHighlight && (
                    <strong
                      style={{color: activeTopHeader.highlightColor || '#E8C67A'}}
                      className="font-semibold"
                    >
                      {activeTopHeader.announcementHighlight}
                    </strong>
                  )}{' '}
                  {activeTopHeader.announcementSuffix}
                </span>
              </div>

              <div className="flex items-center gap-2 sm:gap-3 ml-auto flex-wrap">
                {activeTopHeader.customUtilityText && (
                  <span className="hidden xl:inline text-[11px] opacity-85 whitespace-nowrap">
                    {activeTopHeader.customUtilityText}
                  </span>
                )}

                {activeTopHeader.showLanguageSelector !== false && onChangeLanguage && (
                  <GoogleTranslateControl
                    language={language}
                    onChangeLanguage={onChangeLanguage}
                    variant="header"
                  />
                )}

                {activeTopHeader.showCurrencySelector !== false && (
                  <div
                    className="flex items-center gap-1 notranslate"
                    translate="no"
                    role="group"
                    aria-label="Currency selector"
                  >
                    {activeCurrencies.map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => onChangeCurrency(code)}
                        className={`px-1.5 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                          currency === code
                            ? 'bg-[#B58938] text-[#1F1A16]'
                            : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                )}

                {activeTopHeader.showTrackOrderLink && (
                  <button
                    type="button"
                    onClick={() => handleNavAction('track')}
                    style={{
                      color: isThemeFieldOverridden(activeTheme, 'linkColor')
                        ? activeTheme.linkColor
                        : undefined,
                    }}
                    className="hidden md:inline-flex items-center text-[11px] font-medium opacity-90 hover:opacity-100 hover:underline transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Track Order
                  </button>
                )}

                {multiSellerEnabled && (
                  <button
                    type="button"
                    onClick={() => onNavigate({page: 'vendors'})}
                    style={{
                      color: isThemeFieldOverridden(activeTheme, 'linkColor')
                        ? activeTheme.linkColor
                        : undefined,
                    }}
                    className="hidden md:inline-flex items-center text-[11px] font-medium opacity-90 hover:opacity-100 hover:underline transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Marketplace Sellers
                  </button>
                )}

                {multiSellerEnabled && activeTopHeader.showSellerLink !== false && (
                  <button
                    type="button"
                    onClick={() => onNavigate({page: 'account', mode: 'seller'})}
                    style={{
                      color: isThemeFieldOverridden(activeTheme, 'linkColor')
                        ? activeTheme.linkColor
                        : activeTopHeader.highlightColor || '#E8C67A',
                    }}
                    className="hidden md:inline-flex items-center text-[11px] font-semibold hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Seller Portal
                  </button>
                )}

                {activeTopHeader.showAccountLink !== false && (
                  <button
                    type="button"
                    onClick={() => onNavigate({page: 'account', mode: 'customer'})}
                    style={{
                      color: isThemeFieldOverridden(activeTheme, 'linkColor')
                        ? activeTheme.linkColor
                        : undefined,
                    }}
                    className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium opacity-90 hover:opacity-100 hover:underline transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <User className="w-3 h-3" />
                    <span>{customerName ? customerName.split(' ')[0] : tUi(language, 'signIn')}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Main Top Row — Adapts dynamically across 15 E-Commerce Menu Presets */}
        <div
          className={`${STORE_PAGE_CONTAINER_CLASS} min-h-16 py-2 flex items-center justify-between gap-3 ${
            preset.navLayout === 'luxury_gold_emblem' ? 'border-b border-[#B58938]/50' : ''
          }`}
        >
          {/* Left Zone: Drawer Icon + Brand Logo (unless centered logo preset on desktop) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu drawer"
              style={{
                backgroundColor: activeTheme.surfaceBgColor,
                borderColor: activeTheme.headerBorderColor,
                color: ensureContrastText(activeTheme.surfaceBgColor, activeTheme.headerTextColor),
              }}
              className="inline-flex items-center justify-center w-9 h-9 rounded-md border hover:opacity-85 transition-colors shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            {(!isCenteredLogoSplit || typeof window === 'undefined') && (
              <button
                type="button"
                onClick={() => handleNavAction('home')}
                className="flex items-center text-left group cursor-pointer shrink-0 min-w-0"
              >
                <BrandLockup
                  websiteName={websiteName}
                  websiteTagline={websiteTagline}
                  brandLogoUrl={brandLogoUrl}
                  brandLogoPreset={brandLogoPreset}
                  logoStyle={brandLogoStyle}
                  logoColors={logoColors}
                  defaultTitleColor={activeTheme.headerTextColor}
                  defaultSubtextColor={activeTheme.headerAccentColor}
                />
              </button>
            )}

            {isCenteredLogoSplit && (
              <div className="hidden lg:flex items-center gap-1">{renderNavItems(false, 4)}</div>
            )}

            {isCenteredLogoSplit && (
              <button
                type="button"
                onClick={() => handleNavAction('home')}
                className="flex lg:hidden items-center text-left cursor-pointer min-w-0"
              >
                <BrandLockup
                  websiteName={websiteName}
                  websiteTagline={websiteTagline}
                  brandLogoUrl={brandLogoUrl}
                  brandLogoPreset={brandLogoPreset}
                  logoStyle={brandLogoStyle}
                  logoColors={logoColors}
                  defaultTitleColor={activeTheme.headerTextColor}
                  defaultSubtextColor={activeTheme.headerAccentColor}
                  compact
                />
              </button>
            )}
          </div>

          {/* Center Zone: Inline Search OR Inline Menu Links OR Centered Logo */}
          {isCenteredLogoSplit && (
            <button
              type="button"
              onClick={() => handleNavAction('home')}
              className="hidden lg:flex items-center text-center group cursor-pointer shrink-0"
            >
              <BrandLockup
                websiteName={websiteName}
                websiteTagline={websiteTagline}
                brandLogoUrl={brandLogoUrl}
                brandLogoPreset={brandLogoPreset}
                logoStyle={brandLogoStyle}
                logoColors={logoColors}
                defaultTitleColor={activeTheme.headerTextColor}
                defaultSubtextColor={activeTheme.headerAccentColor}
                align="center"
              />
            </button>
          )}

          {isSingleRowInline && (
            <nav
              className="hidden lg:flex items-center justify-center gap-1 flex-1 min-w-0"
              aria-label="Single row primary navigation"
            >
              {renderNavItems(false, 6)}
              {ajaxSearchDesktopPlacement === 'inside_menu' && (
                <button
                  type="button"
                  onClick={() => setSearchOpen((prev) => !prev)}
                  style={{
                    backgroundColor: ajaxStyle.palette.surface,
                    color: ajaxStyle.palette.text,
                    borderColor: ajaxStyle.palette.border,
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 border text-xs font-semibold cursor-pointer ${ajaxStyle.archetype.shapeClass}`}
                >
                  <Search className="w-3.5 h-3.5" style={{color: ajaxStyle.palette.accent}} />
                  <span>{tUi(language, 'search')}</span>
                </button>
              )}
              {cartDesktopPlacement === 'inside_menu' && (
                <button
                  type="button"
                  onClick={onOpenCart}
                  style={{
                    backgroundColor: cartStyle.palette.surface,
                    color: cartStyle.palette.text,
                    borderColor: cartStyle.palette.border,
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 border text-xs font-semibold cursor-pointer ${cartStyle.archetype.buttonShape}`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" style={{color: cartStyle.palette.accent}} />
                  <span>{cartCount}</span>
                </button>
              )}
            </nav>
          )}

          {(preset.showInlineSearch || ajaxStyle.archetype.triggerLabelMode === 'pill_input') &&
            !isSingleRowInline &&
            ajaxSearchDesktopPlacement === 'header_inline' && (
              <div className="hidden md:flex flex-1 max-w-md mx-2">
                <div
                  style={{
                    backgroundColor: ajaxStyle.palette.surface,
                    borderColor: ajaxStyle.palette.border,
                    color: ajaxStyle.palette.text,
                  }}
                  className={`w-full flex items-center gap-2 border px-3.5 py-1.5 ${ajaxStyle.archetype.shapeClass}`}
                >
                  <Search
                    className="w-4 h-4 shrink-0"
                    style={{color: ajaxStyle.palette.accent}}
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onFocus={() => setSearchOpen(true)}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setSearchOpen(true);
                    }}
                    placeholder={`Search ${websiteName}...`}
                    style={{color: ajaxStyle.palette.text}}
                    className="flex-1 bg-transparent text-xs focus:outline-none min-w-0"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      style={{color: ajaxStyle.palette.muted}}
                      className="text-[11px] hover:opacity-80 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}

          {/* Right Zone: CTA button + AJAX Search Trigger (styled 1..100) + Cart Bag (styled 1..100) */}
          <div className="flex items-center gap-2 shrink-0 ml-auto">
            {preset.highlightCtaLabel && (
              <button
                type="button"
                onClick={() => handleNavAction('category', 'all')}
                className="store-btn-primary hidden xl:inline-flex items-center px-3.5 py-2 text-xs transition-opacity whitespace-nowrap cursor-pointer"
              >
                {preset.highlightCtaLabel}
              </button>
            )}

            {(ajaxSearchMobilePlacement === 'header_inline' ||
              ajaxSearchDesktopPlacement === 'header_inline') && (
              <button
                type="button"
                onClick={() => setSearchOpen((prev) => !prev)}
                aria-expanded={searchOpen}
                aria-label="Toggle product search"
                style={
                  searchOpen
                    ? {
                        backgroundColor: ajaxStyle.palette.accent,
                        color: ajaxStyle.palette.accentText,
                        borderColor: ajaxStyle.palette.accent,
                      }
                    : {
                        backgroundColor: ajaxStyle.palette.surface,
                        color: ajaxStyle.palette.text,
                        borderColor: ajaxStyle.palette.border,
                      }
                }
                className={`${
                  ajaxSearchMobilePlacement === 'header_inline' ? 'inline-flex' : 'hidden'
                } ${
                  ajaxSearchDesktopPlacement === 'header_inline'
                    ? (preset.showInlineSearch || ajaxStyle.archetype.triggerLabelMode === 'pill_input') &&
                      !isSingleRowInline
                      ? 'md:hidden'
                      : 'lg:inline-flex'
                    : 'lg:hidden'
                } items-center gap-1.5 px-2.5 sm:px-3 py-2 border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${ajaxStyle.archetype.shapeClass}`}
              >
                {searchOpen ? (
                  <X className="w-4 h-4" />
                ) : (
                  <Search
                    className="w-4 h-4"
                    style={{color: searchOpen ? ajaxStyle.palette.accentText : ajaxStyle.palette.accent}}
                  />
                )}
                {ajaxStyle.archetype.triggerLabelMode !== 'icon_only' && (
                  <span className="hidden sm:inline">{tUi(language, 'search')}</span>
                )}
              </button>
            )}

            {(cartMobilePlacement === 'header_right' || cartDesktopPlacement === 'header_right') && (
              <button
                type="button"
                onClick={onOpenCart}
                aria-label={cartCount > 0 ? `Open cart with ${cartCount} items` : 'Open cart'}
                style={{
                  backgroundColor: cartStyle.palette.surface,
                  color: cartStyle.palette.text,
                  borderColor: cartStyle.palette.border,
                }}
                className={`${
                  cartMobilePlacement === 'header_right' ? 'inline-flex' : 'hidden'
                } ${
                  cartDesktopPlacement === 'header_right' ? 'lg:inline-flex' : 'lg:hidden'
                } relative items-center justify-center gap-2 ${
                  cartStyle.archetype.showTextLabel || cartStyle.archetype.showBadgeSubtotal
                    ? 'px-3 h-10'
                    : 'w-10 h-10'
                } ${cartStyle.archetype.buttonShape} border transition-colors shrink-0 cursor-pointer`}
              >
                <ShoppingBag className="w-4 h-4 shrink-0" style={{color: cartStyle.palette.accent}} />
                {cartStyle.archetype.showTextLabel && (
                  <span className="hidden sm:inline text-xs font-semibold">Bag</span>
                )}
                {cartStyle.archetype.showBadgeSubtotal && cartCount > 0 && (
                  <span
                    style={{color: cartStyle.palette.accent}}
                    className="hidden md:inline text-[11px] font-bold tabular-nums"
                  >
                    {formatCurrency(cartSubtotal, currency, rates)}
                  </span>
                )}
                {cartCount > 0 && (
                  <span
                    style={{
                      backgroundColor: cartStyle.palette.accent,
                      color: cartStyle.palette.accentText,
                    }}
                    className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold rounded-full tabular-nums shadow-xs"
                  >
                    {cartCount}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Optional Below-Header Search Row (Mobile &/or Desktop) */}
        {(ajaxSearchMobilePlacement === 'below_header' ||
          ajaxSearchDesktopPlacement === 'below_header') && (
          <div
            style={{
              backgroundColor: ajaxStyle.palette.bg,
              borderColor: ajaxStyle.palette.border,
            }}
            className={`${ajaxSearchMobilePlacement === 'below_header' ? 'block' : 'hidden'} ${
              ajaxSearchDesktopPlacement === 'below_header' ? 'lg:block' : 'lg:hidden'
            } border-t py-2`}
          >
            <div className={STORE_PAGE_CONTAINER_CLASS}>
              <div
                style={{
                  backgroundColor: ajaxStyle.palette.surface,
                  borderColor: ajaxStyle.palette.border,
                }}
                className={`flex items-center gap-2 border px-3.5 py-1.5 ${ajaxStyle.archetype.shapeClass}`}
              >
                <Search className="w-4 h-4 shrink-0" style={{color: ajaxStyle.palette.accent}} />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder={`Live Search ${websiteName}... (${ajaxStyle.code})`}
                  style={{color: ajaxStyle.palette.text}}
                  className="flex-1 bg-transparent text-xs focus:outline-none min-w-0"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    style={{color: ajaxStyle.palette.muted}}
                    className="text-xs cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Dedicated Desktop Second Row (Adapts across 15 Layouts x 100 Menu Styles + Inside-Menu Search/Cart) */}
        {!isSingleRowInline && !isCenteredLogoSplit && !isDrawerOnly && (
          <div
            ref={dropdownContainerRef}
            style={{
              backgroundColor:
                isDarkNavBar && !isThemeFieldOverridden(activeTheme, 'headerBgColor')
                  ? '#141210'
                  : effectiveHeaderBarBgColor,
              borderColor: effectiveHeaderBorderColor,
            }}
            className={`hidden lg:block border-t ${
              menuStyle.archetype.linkShape === 'double_rule' ? 'border-b-2' : ''
            } ${menuStyle.archetype.barShadow ? 'shadow-xs' : ''}`}
          >
            <nav
              className={`${STORE_PAGE_CONTAINER_CLASS} flex items-center justify-center flex-wrap ${
                menuStyle.archetype.showDividers ? 'gap-0' : 'gap-x-2 gap-y-1'
              } py-1.5`}
              aria-label="Main navigation"
            >
              {renderNavItems(
                isDarkNavBar ||
                  (hasCustomMenuStyle &&
                    menuStyle.isDark &&
                    !isThemeFieldOverridden(activeTheme, 'headerBgColor')),
              )}
              {ajaxSearchDesktopPlacement === 'inside_menu' && (
                <button
                  type="button"
                  onClick={() => setSearchOpen((prev) => !prev)}
                  style={{
                    backgroundColor: ajaxStyle.palette.surface,
                    color: ajaxStyle.palette.text,
                    borderColor: ajaxStyle.palette.border,
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 ml-1 border text-xs font-semibold cursor-pointer ${ajaxStyle.archetype.shapeClass}`}
                >
                  <Search className="w-3.5 h-3.5" style={{color: ajaxStyle.palette.accent}} />
                  <span>{tUi(language, 'search')}</span>
                </button>
              )}
              {cartDesktopPlacement === 'inside_menu' && (
                <button
                  type="button"
                  onClick={onOpenCart}
                  style={{
                    backgroundColor: cartStyle.palette.surface,
                    color: cartStyle.palette.text,
                    borderColor: cartStyle.palette.border,
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 ml-1 border text-xs font-semibold cursor-pointer ${cartStyle.archetype.buttonShape}`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" style={{color: cartStyle.palette.accent}} />
                  <span>Bag ({cartCount})</span>
                  {cartStyle.archetype.showBadgeSubtotal && cartCount > 0 && (
                    <span className="font-bold tabular-nums" style={{color: cartStyle.palette.accent}}>
                      · {formatCurrency(cartSubtotal, currency, rates)}
                    </span>
                  )}
                </button>
              )}
            </nav>
          </div>
        )}

        {/* Expanded AJAX Search Panel (100 Archetypes & Palettes) */}
        {searchOpen && (
          <div
            style={{
              backgroundColor: ajaxStyle.palette.bg,
              borderColor: ajaxStyle.palette.border,
              color: ajaxStyle.palette.text,
            }}
            className="border-t shadow-xl"
          >
            <div className="w-full px-3.5 sm:px-5 md:px-6 min-[1501px]:max-w-5xl min-[1501px]:mx-auto py-4 space-y-3">
              <div
                style={{
                  backgroundColor: ajaxStyle.palette.surface,
                  borderColor: ajaxStyle.palette.border,
                }}
                className={`flex items-center gap-3 border px-3.5 py-2.5 ${ajaxStyle.archetype.shapeClass}`}
              >
                <BrandLogoMark
                  logoUrl={brandLogoUrl}
                  logoPreset={brandLogoPreset}
                  alt={websiteName}
                  size="sm"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, SKU, category..."
                  aria-label="Search store catalog products"
                  style={{color: ajaxStyle.palette.text}}
                  className="flex-1 bg-transparent text-sm focus:outline-none min-w-0"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    style={{color: ajaxStyle.palette.muted}}
                    className="text-xs font-medium hover:opacity-80 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  style={{color: ajaxStyle.palette.muted}}
                  className="p-1 hover:opacity-80 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {ajaxStyle.archetype.showCategoryFilterPill && availableSearchCategories.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setSearchCategoryFilter('all')}
                    style={
                      searchCategoryFilter === 'all'
                        ? {
                            backgroundColor: ajaxStyle.palette.accent,
                            color: ajaxStyle.palette.accentText,
                            borderColor: ajaxStyle.palette.accent,
                          }
                        : {
                            backgroundColor: ajaxStyle.palette.surface,
                            color: ajaxStyle.palette.text,
                            borderColor: ajaxStyle.palette.border,
                          }
                    }
                    className="px-2.5 py-1 rounded-full border text-[11px] font-semibold cursor-pointer"
                  >
                    All
                  </button>
                  {availableSearchCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSearchCategoryFilter(cat)}
                      style={
                        searchCategoryFilter === cat
                          ? {
                              backgroundColor: ajaxStyle.palette.accent,
                              color: ajaxStyle.palette.accentText,
                              borderColor: ajaxStyle.palette.accent,
                            }
                          : {
                              backgroundColor: ajaxStyle.palette.surface,
                              color: ajaxStyle.palette.text,
                              borderColor: ajaxStyle.palette.border,
                            }
                      }
                      className="px-2.5 py-1 rounded-full border text-[11px] font-semibold cursor-pointer"
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}

              <div
                style={{
                  backgroundColor: ajaxStyle.palette.surface,
                  borderColor: ajaxStyle.palette.border,
                }}
                className={`border ${
                  ajaxStyle.archetype.shapeClass === 'rounded-full'
                    ? 'rounded-2xl'
                    : ajaxStyle.archetype.shapeClass
                } max-h-88 overflow-y-auto shadow-sm`}
              >
                {searchPreviewItems.length === 0 ? (
                  <div style={{color: ajaxStyle.palette.muted}} className="p-5 text-center text-xs">
                    No offerings matched &ldquo;{searchQuery}&rdquo;.
                  </div>
                ) : ajaxStyle.archetype.dropdownLayout === 'grid_cards' ? (
                  <div className="p-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {searchPreviewItems.map((p) => (
                      <div
                        key={p.id}
                        style={{borderColor: ajaxStyle.palette.border, backgroundColor: ajaxStyle.palette.bg}}
                        className="border rounded-lg p-2.5 flex flex-col gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectPreviewProduct(p.slug)}
                          className="text-left space-y-2 cursor-pointer"
                        >
                          <div className="aspect-[4/3] rounded overflow-hidden bg-black/5">
                            <ResilientImage
                              src={p.imageUrl}
                              alt={p.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <p
                            style={{color: ajaxStyle.palette.text}}
                            className="font-display text-sm font-semibold truncate"
                          >
                            {p.name}
                          </p>
                        </button>
                        <div className="mt-auto flex items-center justify-between gap-2">
                          <span
                            style={{color: ajaxStyle.palette.accent}}
                            className="text-xs font-bold tabular-nums"
                          >
                            {formatCurrency(p.salePrice, currency, rates)}
                          </span>
                          {ajaxStyle.archetype.showQuickAdd && onQuickAddProduct && (
                            <button
                              type="button"
                              onClick={() => onQuickAddProduct(p)}
                              style={{
                                backgroundColor: ajaxStyle.palette.accent,
                                color: ajaxStyle.palette.accentText,
                              }}
                              className="px-2 py-1 rounded text-[10px] font-semibold cursor-pointer"
                            >
                              + Add
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : ajaxStyle.archetype.dropdownLayout === 'split_featured' ? (
                  <div className="grid grid-cols-1 md:grid-cols-12">
                    <div
                      style={{borderColor: ajaxStyle.palette.border, backgroundColor: ajaxStyle.palette.bg}}
                      className="md:col-span-5 p-4 border-b md:border-b-0 md:border-r space-y-2.5"
                    >
                      <span
                        style={{color: ajaxStyle.palette.accent}}
                        className="text-[10px] font-bold uppercase tracking-wider"
                      >
                        Top Match
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSelectPreviewProduct(searchPreviewItems[0].slug)}
                        className="w-full text-left space-y-2 cursor-pointer"
                      >
                        <div className="aspect-[4/3] rounded-lg overflow-hidden bg-black/5">
                          <ResilientImage
                            src={searchPreviewItems[0].imageUrl}
                            alt={searchPreviewItems[0].name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <p
                          style={{color: ajaxStyle.palette.text}}
                          className="font-display text-lg font-semibold"
                        >
                          {searchPreviewItems[0].name}
                        </p>
                        <p style={{color: ajaxStyle.palette.muted}} className="text-xs line-clamp-2">
                          {searchPreviewItems[0].shortDescription}
                        </p>
                        <p
                          style={{color: ajaxStyle.palette.accent}}
                          className="text-sm font-bold tabular-nums"
                        >
                          {formatCurrency(searchPreviewItems[0].salePrice, currency, rates)}
                        </p>
                      </button>
                    </div>
                    <div className="md:col-span-7 divide-y" style={{borderColor: ajaxStyle.palette.border}}>
                      {searchPreviewItems.slice(1).map((p) => (
                        <div
                          key={p.id}
                          style={{borderColor: ajaxStyle.palette.border}}
                          className="flex items-center gap-3 p-2.5 hover:bg-black/5 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectPreviewProduct(p.slug)}
                            className="flex-1 flex items-center gap-3 text-left min-w-0 cursor-pointer"
                          >
                            <div className="w-10 h-10 rounded overflow-hidden shrink-0">
                              <ResilientImage
                                src={p.imageUrl}
                                alt={p.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p
                                style={{color: ajaxStyle.palette.text}}
                                className="text-xs font-semibold truncate"
                              >
                                {p.name}
                              </p>
                              <p style={{color: ajaxStyle.palette.muted}} className="text-[10px] truncate">
                                {p.category} · {p.sku}
                              </p>
                            </div>
                            <span
                              style={{color: ajaxStyle.palette.accent}}
                              className="text-xs font-bold tabular-nums shrink-0"
                            >
                              {formatCurrency(p.salePrice, currency, rates)}
                            </span>
                          </button>
                          {ajaxStyle.archetype.showQuickAdd && onQuickAddProduct && (
                            <button
                              type="button"
                              onClick={() => onQuickAddProduct(p)}
                              style={{
                                backgroundColor: ajaxStyle.palette.accent,
                                color: ajaxStyle.palette.accentText,
                              }}
                              className="px-2 py-1 rounded text-[10px] font-semibold shrink-0 cursor-pointer"
                            >
                              + Add
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="divide-y" style={{borderColor: ajaxStyle.palette.border}}>
                    {searchPreviewItems.map((p) => (
                      <div
                        key={p.id}
                        style={{borderColor: ajaxStyle.palette.border}}
                        className={`flex items-center gap-3 ${
                          ajaxStyle.archetype.dropdownLayout === 'compact_rows' ? 'p-2' : 'p-2.5'
                        } hover:bg-black/5 transition-colors`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectPreviewProduct(p.slug)}
                          className="flex-1 flex items-center gap-3 text-left min-w-0 cursor-pointer"
                        >
                          <div
                            className={`${
                              ajaxStyle.archetype.dropdownLayout === 'compact_rows'
                                ? 'w-9 h-9'
                                : 'w-12 h-12'
                            } rounded-md overflow-hidden bg-black/5 border shrink-0`}
                            style={{borderColor: ajaxStyle.palette.border}}
                          >
                            <ResilientImage
                              src={p.imageUrl}
                              alt={p.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p
                              style={{color: ajaxStyle.palette.text}}
                              className="font-display text-base font-semibold truncate"
                            >
                              {p.name}
                            </p>
                            <p style={{color: ajaxStyle.palette.muted}} className="text-[11px] truncate">
                              {p.category} · {p.origin} · SKU {p.sku}
                            </p>
                          </div>
                          <span
                            style={{color: ajaxStyle.palette.accent}}
                            className="text-xs font-bold tabular-nums shrink-0"
                          >
                            {formatCurrency(p.salePrice, currency, rates)}
                          </span>
                        </button>
                        {ajaxStyle.archetype.showQuickAdd && onQuickAddProduct && (
                          <button
                            type="button"
                            onClick={() => onQuickAddProduct(p)}
                            style={{
                              backgroundColor: ajaxStyle.palette.accent,
                              color: ajaxStyle.palette.accentText,
                            }}
                            className="px-2.5 py-1 rounded text-[11px] font-semibold shrink-0 cursor-pointer"
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Full-Height Slide-Out Menu Drawer */}
      {mobileMenuOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileMenuOpen(false);
            }}
            className="storefront-portal fixed inset-0 h-dvh z-50 flex justify-start bg-[#1F1A16]/55 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-label="Store navigation drawer"
          >
            <div
              style={{
                backgroundColor: drawerSideStyle.bgColor,
                color: drawerSideStyle.textColor,
                borderColor: drawerSideStyle.borderColor,
              }}
              className="w-80 max-w-[88vw] h-full shadow-2xl border-r flex flex-col animate-drawer-left"
            >
              <div
                style={{
                  backgroundColor: drawerSideStyle.surfaceBgColor,
                  borderColor: drawerSideStyle.borderColor,
                }}
                className="px-5 py-4 border-b flex items-center justify-between gap-2 shrink-0"
              >
                <div className="min-w-0">
                  <BrandLockup
                    websiteName={websiteName}
                    websiteTagline={websiteTagline}
                    brandLogoUrl={brandLogoUrl}
                    brandLogoPreset={brandLogoPreset}
                    logoStyle={brandLogoStyle}
                    logoColors={logoColors}
                    defaultTitleColor={drawerSideStyle.textColor}
                    defaultSubtextColor={drawerSideStyle.accentColor}
                    compact
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation drawer"
                  style={{color: drawerSideStyle.mutedColor}}
                  className="p-2 hover:opacity-80 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
                {/* Inside-Menu Mobile AJAX Search & Cart (when configured to inside_menu or always handy) */}
                {ajaxSearchMobilePlacement === 'inside_menu' && (
                  <div
                    style={{
                      backgroundColor: ajaxStyle.palette.surface,
                      borderColor: ajaxStyle.palette.border,
                    }}
                    className={`mb-2 p-2.5 border ${
                      ajaxStyle.archetype.shapeClass === 'rounded-full'
                        ? 'rounded-2xl'
                        : ajaxStyle.archetype.shapeClass
                    } space-y-2`}
                  >
                    <div className="flex items-center gap-2">
                      <Search className="w-4 h-4 shrink-0" style={{color: ajaxStyle.palette.accent}} />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search products..."
                        style={{color: ajaxStyle.palette.text}}
                        className="flex-1 bg-transparent text-xs focus:outline-none min-w-0"
                      />
                    </div>
                    {searchQuery.trim().length > 0 && (
                      <div className="max-h-40 overflow-y-auto divide-y" style={{borderColor: ajaxStyle.palette.border}}>
                        {searchPreviewItems.slice(0, 4).map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setMobileMenuOpen(false);
                              handleSelectPreviewProduct(p.slug);
                            }}
                            className="w-full flex items-center justify-between gap-2 py-1.5 text-left text-xs cursor-pointer"
                          >
                            <span style={{color: ajaxStyle.palette.text}} className="truncate font-medium">
                              {p.name}
                            </span>
                            <span style={{color: ajaxStyle.palette.accent}} className="font-bold tabular-nums shrink-0">
                              {formatCurrency(p.salePrice, currency, rates)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {cartMobilePlacement === 'inside_menu' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenCart();
                    }}
                    style={{
                      backgroundColor: cartStyle.palette.accent,
                      color: cartStyle.palette.accentText,
                    }}
                    className={`w-full mb-2 flex items-center justify-between px-3 py-2.5 text-xs font-semibold cursor-pointer ${cartStyle.archetype.buttonShape}`}
                  >
                    <span className="flex items-center gap-2">
                      <ShoppingBag className="w-4 h-4" />
                      <span>Open Cart ({cartCount})</span>
                    </span>
                    <span className="tabular-nums font-bold">
                      {formatCurrency(cartSubtotal, currency, rates)}
                    </span>
                  </button>
                )}

                {visibleMenu.map((item) => {
                  const subItems = (item.children || []).filter((s) => s.enabled !== false);
                  const hasSub = subItems.length > 0;
                  const isExpanded = Boolean(expandedMobileMenuIds[item.id]);
                  const itemKind = item.itemKind || 'link';

                  if (itemKind === 'shortcode') {
                    return (
                      <div key={item.id} className="py-1.5 px-1 border-b border-current/10">
                        <MenuShortcodeRenderer
                          shortcode={item.shortcode}
                          fallbackLabel={item.label}
                          ctx={shortcodeCtx}
                          compact
                        />
                      </div>
                    );
                  }

                  if (itemKind === 'button') {
                    const bBg = item.buttonBgColor || drawerSideStyle.accentColor;
                    const bTxt = item.buttonTextColor || '#FFFFFF';
                    return (
                      <div key={item.id} className="py-1.5">
                        {item.linkType === 'external' && item.externalUrl ? (
                          <a
                            href={item.externalUrl}
                            target={item.openInNewTab ? '_blank' : undefined}
                            rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                            style={{backgroundColor: bBg, color: bTxt}}
                            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-semibold rounded-lg shadow-xs"
                          >
                            <MenuIconGraphic iconKey={item.iconKey} iconUrl={item.iconUrl} className="w-4 h-4" />
                            <span>{item.label}</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handleNavAction(item.linkType, item.categorySlug, item.pageSlug)
                            }
                            style={{backgroundColor: bBg, color: bTxt}}
                            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-semibold rounded-lg shadow-xs cursor-pointer"
                          >
                            <MenuIconGraphic iconKey={item.iconKey} iconUrl={item.iconUrl} className="w-4 h-4" />
                            <span>{item.label}</span>
                          </button>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div
                      key={item.id}
                      style={{borderColor: drawerSideStyle.borderColor}}
                      className="border-b pb-1.5 last:border-b-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        {item.linkType === 'external' && item.externalUrl ? (
                          <a
                            href={item.externalUrl}
                            target={item.openInNewTab ? '_blank' : undefined}
                            rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                            style={{color: drawerSideStyle.textColor}}
                            className={`flex-1 flex items-center gap-2.5 px-2.5 py-2.5 text-sm font-semibold hover:bg-black/5 ${drawerSideStyle.archetype.itemRadius}`}
                          >
                            <MenuIconGraphic iconKey={item.iconKey} iconUrl={item.iconUrl} className="w-4 h-4" />
                            <span>{item.label}</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handleNavAction(item.linkType, item.categorySlug, item.pageSlug)
                            }
                            style={{color: drawerSideStyle.textColor}}
                            className={`flex-1 flex items-center gap-2.5 px-2.5 py-2.5 text-sm font-semibold hover:bg-black/5 text-left cursor-pointer ${drawerSideStyle.archetype.itemRadius}`}
                          >
                            <MenuIconGraphic iconKey={item.iconKey} iconUrl={item.iconUrl} className="w-4 h-4" />
                            <span>{item.label}</span>
                          </button>
                        )}

                        {hasSub && (
                          <button
                            type="button"
                            onClick={() => toggleMobileSub(item.id)}
                            aria-label={`Toggle ${item.label} submenu`}
                            style={{color: drawerSideStyle.mutedColor}}
                            className="p-2 cursor-pointer"
                          >
                            <ChevronDown
                              className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                            />
                          </button>
                        )}
                      </div>

                      {hasSub && isExpanded && (
                        <div className="pl-7 pr-2 pb-2 space-y-1">
                          {subItems.map((sub) =>
                            sub.itemKind === 'shortcode' ? (
                              <div key={sub.id} className="py-1">
                                <MenuShortcodeRenderer
                                  shortcode={sub.shortcode}
                                  fallbackLabel={sub.label}
                                  ctx={shortcodeCtx}
                                  compact
                                />
                              </div>
                            ) : sub.linkType === 'external' && sub.externalUrl ? (
                              <a
                                key={sub.id}
                                href={sub.externalUrl}
                                target={sub.openInNewTab ? '_blank' : undefined}
                                rel={sub.openInNewTab ? 'noopener noreferrer' : undefined}
                                style={{color: drawerSideStyle.mutedColor}}
                                className="flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium hover:underline rounded"
                              >
                                <MenuIconGraphic iconKey={sub.iconKey} iconUrl={sub.iconUrl} />
                                <span>{sub.label}</span>
                              </a>
                            ) : (
                              <button
                                key={sub.id}
                                type="button"
                                onClick={() =>
                                  handleNavAction(sub.linkType, sub.categorySlug, sub.pageSlug)
                                }
                                style={{color: drawerSideStyle.mutedColor}}
                                className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium hover:underline rounded text-left cursor-pointer"
                              >
                                <MenuIconGraphic iconKey={sub.iconKey} iconUrl={sub.iconUrl} />
                                <span>{sub.label}</span>
                              </button>
                            ),
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {multiSellerEnabled && (
                  <div className="pt-2 mt-2 border-t space-y-1" style={{borderColor: drawerSideStyle.borderColor}}>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onNavigate({page: 'vendors'});
                      }}
                      style={{color: drawerSideStyle.textColor}}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 text-sm font-semibold hover:bg-black/5 rounded-md text-left cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" style={{color: drawerSideStyle.accentColor}} />
                      <span>Marketplace Sellers Directory</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onNavigate({page: 'account', mode: 'seller'});
                      }}
                      style={{color: drawerSideStyle.accentColor}}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 text-sm font-semibold hover:bg-black/5 rounded-md text-left cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>Become a Seller / Vendor Portal</span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleNavAction('account')}
                  style={{
                    color: drawerSideStyle.accentColor,
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2.5 text-sm font-semibold hover:bg-black/5 rounded-md text-left cursor-pointer mt-2"
                >
                  <User className="w-4 h-4" />
                  <span>{customerName ? `Account (${customerName})` : 'Sign In / My Account'}</span>
                </button>
              </div>

              <div
                style={{
                  backgroundColor: drawerSideStyle.surfaceBgColor,
                  borderColor: drawerSideStyle.borderColor,
                }}
                className="p-4 border-t space-y-2 shrink-0"
              >
                <p
                  style={{color: drawerSideStyle.mutedColor}}
                  className="text-[11px] font-semibold uppercase tracking-wider"
                >
                  Display Currency
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {activeCurrencies.map((code) => {
                    const isSelected = currency === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => onChangeCurrency(code)}
                        style={{
                          backgroundColor: isSelected
                            ? drawerSideStyle.accentColor
                            : drawerSideStyle.bgColor,
                          color: isSelected
                            ? ensureContrastText(drawerSideStyle.accentColor, '#FFFFFF')
                            : drawerSideStyle.textColor,
                          borderColor: isSelected
                            ? drawerSideStyle.accentColor
                            : drawerSideStyle.borderColor,
                        }}
                        className="py-1.5 rounded text-xs font-semibold border cursor-pointer"
                      >
                        {code}
                      </button>
                    );
                  })}
                </div>
                <div
                  style={{color: drawerSideStyle.mutedColor}}
                  className="pt-1 flex items-center gap-1.5 text-[11px]"
                >
                  <Lock className="w-3 h-3" style={{color: drawerSideStyle.accentColor}} />
                  <span>Secured by {websiteName}</span>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Floating Corner / Compact Bottom Bar Controls for AJAX Search & Cart (Outside Menu) */}
      {typeof document !== 'undefined' &&
        (ajaxSearchDesktopPlacement === 'bottom_floating_bar' ||
          ajaxSearchMobilePlacement === 'bottom_floating_bar' ||
          cartDesktopPlacement === 'floating_corner' ||
          cartDesktopPlacement === 'bottom_floating_bar' ||
          cartMobilePlacement === 'floating_corner' ||
          cartMobilePlacement === 'bottom_floating_bar') &&
        activeRoute.page !== 'admin' &&
        createPortal(
          <div className="storefront-portal">
            {(cartMobilePlacement === 'floating_corner' ||
              cartDesktopPlacement === 'floating_corner') && (
              <button
                type="button"
                onClick={onOpenCart}
                aria-label="Open cart bag"
                style={{
                  backgroundColor: cartStyle.palette.accent,
                  color: ensureContrastText(cartStyle.palette.accent, cartStyle.palette.accentText),
                }}
                className={`${
                  cartMobilePlacement === 'floating_corner' ? 'flex' : 'hidden'
                } ${
                  cartDesktopPlacement === 'floating_corner' ? 'lg:flex' : 'lg:hidden'
                } fixed bottom-16 left-4 z-40 items-center gap-2 px-3.5 py-2.5 shadow-xl cursor-pointer ${cartStyle.archetype.buttonShape}`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="text-xs font-semibold tabular-nums">
                  Bag ({cartCount})
                </span>
              </button>
            )}

            {(ajaxSearchMobilePlacement === 'bottom_floating_bar' ||
              ajaxSearchDesktopPlacement === 'bottom_floating_bar' ||
              cartMobilePlacement === 'bottom_floating_bar' ||
              cartDesktopPlacement === 'bottom_floating_bar') && (
              <div
                style={{
                  backgroundColor: cartStyle.palette.surface,
                  borderColor: cartStyle.palette.border,
                }}
                className={`${
                  ajaxSearchMobilePlacement === 'bottom_floating_bar' ||
                  cartMobilePlacement === 'bottom_floating_bar'
                    ? 'flex'
                    : 'hidden'
                } ${
                  ajaxSearchDesktopPlacement === 'bottom_floating_bar' ||
                  cartDesktopPlacement === 'bottom_floating_bar'
                    ? 'lg:flex'
                    : 'lg:hidden'
                } fixed bottom-0 inset-x-0 z-40 h-12 border-t shadow-xl items-center justify-around px-3 gap-2`}
              >
                {(ajaxSearchMobilePlacement === 'bottom_floating_bar' ||
                  ajaxSearchDesktopPlacement === 'bottom_floating_bar') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen(true);
                      window.scrollTo({top: 0, behavior: 'smooth'});
                    }}
                    style={{
                      backgroundColor: ajaxStyle.palette.bg,
                      color: ensureContrastText(ajaxStyle.palette.bg, ajaxStyle.palette.text),
                      borderColor: ajaxStyle.palette.border,
                    }}
                    className={`flex-1 max-w-xs h-8 px-3 border flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer ${ajaxStyle.archetype.shapeClass}`}
                  >
                    <Search className="w-3.5 h-3.5" style={{color: ajaxStyle.palette.accent}} />
                    <span>Quick Search</span>
                  </button>
                )}
                {(cartMobilePlacement === 'bottom_floating_bar' ||
                  cartDesktopPlacement === 'bottom_floating_bar') && (
                  <button
                    type="button"
                    onClick={onOpenCart}
                    style={{
                      backgroundColor: cartStyle.palette.accent,
                      color: ensureContrastText(cartStyle.palette.accent, cartStyle.palette.accentText),
                    }}
                    className={`flex-1 max-w-xs h-8 px-3 flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer ${cartStyle.archetype.buttonShape}`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>
                      Bag ({cartCount}) · {formatCurrency(cartSubtotal, currency, rates)}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
