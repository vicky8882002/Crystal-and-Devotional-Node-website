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
  CURRENCY_META,
  formatCurrency,
  type BrandLogoPreset,
  type CurrencyCode,
  type EcommerceMenuPresetId,
  type FestivalRuntimeInfo,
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
  getMenuPresetSpec,
} from '../lib/themeAndBuilder.ts';
import {tUi} from '../lib/validationAndPricing.ts';
import {GoogleTranslateControl} from './GoogleTranslateControl.tsx';
import {ResilientImage} from './ResilientImage.tsx';
import {BrandLogoMark, MenuIconGraphic} from './SacredArt.tsx';

export type ActiveRoute =
  | {page: 'home'}
  | {page: 'category'; slug: string}
  | {page: 'product'; slug: string}
  | {page: 'page'; slug: string}
  | {page: 'cart'}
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
  activeRoute: ActiveRoute;
  currency: CurrencyCode;
  enabledCurrencies?: CurrencyCode[];
  rates: Record<CurrencyCode, number>;
  language?: string;
  customerName?: string;
  brandLogoUrl?: string;
  brandLogoPreset?: BrandLogoPreset;
  headerPreset?: EcommerceMenuPresetId;
  theme?: ThemeTypographyAndColorConfig;
  topHeader?: TopHeaderCmsConfig;
  multiSellerEnabled?: boolean;
  menuItems: MenuItemConfig[];
  products: Product[];
  festival?: FestivalRuntimeInfo;
  onChangeCurrency: (currency: CurrencyCode) => void;
  onChangeLanguage?: (lang: string) => void;
  onOpenCart: () => void;
  onNavigate: (route: ActiveRoute) => void;
  onSelectProduct: (slug: string) => void;
}

export function Navbar({
  websiteName = 'Advitya Sanatani Store',
  websiteTagline = 'Sacred Relics & Brass',
  cartCount,
  activeRoute,
  currency,
  enabledCurrencies = ['INR', 'USD', 'EUR', 'GBP'],
  rates,
  language = 'en',
  customerName,
  brandLogoUrl,
  brandLogoPreset = 'lotus',
  headerPreset = 'sanctum_classic',
  theme,
  topHeader,
  multiSellerEnabled = false,
  menuItems,
  products,
  festival,
  onChangeCurrency,
  onChangeLanguage,
  onOpenCart,
  onNavigate,
  onSelectProduct,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [expandedMobileMenuIds, setExpandedMobileMenuIds] = useState<Record<string, boolean>>({});
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const dropdownContainerRef = useRef<HTMLDivElement | null>(null);

  const preset = getMenuPresetSpec(headerPreset);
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

  const searchPreviewItems = useMemo(() => {
    const published = products.filter((p) => p.status === 'published');
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return published.slice(0, 6);
    }
    return published
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [products, searchQuery]);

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

  function renderNavItems(darkTextSurface = false, limit?: number) {
    const itemsToShow = typeof limit === 'number' ? visibleMenu.slice(0, limit) : visibleMenu;
    return itemsToShow.map((item) => {
      const subItems = (item.children || []).filter((s) => s.enabled !== false);
      const hasSub = subItems.length > 0;
      const active = resolveIsActive(item.linkType, item.categorySlug, item.pageSlug);
      const isOpen = openDropdownId === item.id;
      const showIcon = preset.showIcons || item.iconKey === 'angel' || item.iconKey === 'om';

      const baseLinkColor = darkTextSurface
        ? active
          ? '#F2D89B'
          : '#FAF7F2'
        : active || isOpen
          ? activeTheme.headerAccentColor
          : activeTheme.headerTextColor;

      const textCaseClass = preset.uppercaseLinks ? 'uppercase tracking-wider text-[11px]' : 'text-[13px]';

      if (item.linkType === 'external' && item.externalUrl && !hasSub) {
        return (
          <a
            key={item.id}
            href={item.externalUrl}
            target={item.openInNewTab ? '_blank' : undefined}
            rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
            style={{color: baseLinkColor}}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 font-medium hover:opacity-80 transition-opacity whitespace-nowrap shrink-0 ${textCaseClass}`}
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
              style={{color: baseLinkColor}}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 font-medium transition-opacity whitespace-nowrap shrink-0 cursor-pointer ${textCaseClass} ${
                active || isOpen ? 'font-semibold underline underline-offset-4' : 'hover:opacity-80'
              }`}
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
                  {subItems.map((sub: MenuSubItemConfig) =>
                    sub.linkType === 'external' && sub.externalUrl ? (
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
                    ),
                  )}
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
          style={{color: baseLinkColor}}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 font-medium transition-opacity whitespace-nowrap shrink-0 cursor-pointer ${textCaseClass} ${
            active ? 'font-semibold underline underline-offset-4' : 'hover:opacity-80'
          }`}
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
              backgroundColor: activeTopHeader.bgColor || activeTheme.announcementBgColor,
              color: activeTopHeader.textColor || activeTheme.announcementTextColor,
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
                            : 'text-[#CDBEAA] hover:text-white'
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
                    className="hidden md:inline-flex items-center text-[11px] font-medium text-[#E4D9C8] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Track Order
                  </button>
                )}

                {multiSellerEnabled && activeTopHeader.showSellerLink !== false && (
                  <button
                    type="button"
                    onClick={() => onNavigate({page: 'account', mode: 'seller'})}
                    className="hidden md:inline-flex items-center text-[11px] font-semibold text-[#E8C67A] hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Seller Portal
                  </button>
                )}

                {activeTopHeader.showAccountLink !== false && (
                  <button
                    type="button"
                    onClick={() => onNavigate({page: 'account', mode: 'customer'})}
                    className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-[#E4D9C8] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
          className={`w-full px-3.5 sm:px-5 md:px-4 min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto min-[1501px]:px-8 h-16 flex items-center justify-between gap-3 ${
            preset.navLayout === 'luxury_gold_emblem' ? 'border-b border-[#B58938]/50' : ''
          }`}
        >
          {/* Left Zone: Drawer Icon + Brand Logo (unless centered logo preset on desktop) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu drawer"
              className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#E4D9C8] bg-[#F3ECE1] hover:bg-[#EAE0CF] text-[#1F1A16] transition-colors shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            {(!isCenteredLogoSplit || typeof window === 'undefined') && (
              <button
                type="button"
                onClick={() => handleNavAction('home')}
                className="flex items-center gap-2 sm:gap-2.5 text-left group cursor-pointer shrink-0 min-w-0"
              >
                <BrandLogoMark logoUrl={brandLogoUrl} logoPreset={brandLogoPreset} alt={websiteName} />
                <div className="flex flex-col leading-none min-w-0">
                  <span
                    style={{color: activeTheme.headerTextColor}}
                    className="font-display text-base sm:text-2xl font-bold tracking-tight transition-colors truncate max-w-[165px] sm:max-w-none"
                  >
                    {websiteName}
                  </span>
                  <span
                    style={{color: activeTheme.headerAccentColor}}
                    className="text-[9px] sm:text-[10px] tracking-[0.14em] uppercase font-semibold truncate max-w-[165px] sm:max-w-none"
                  >
                    {websiteTagline}
                  </span>
                </div>
              </button>
            )}

            {isCenteredLogoSplit && (
              <div className="hidden lg:flex items-center gap-1">{renderNavItems(false, 4)}</div>
            )}

            {isCenteredLogoSplit && (
              <button
                type="button"
                onClick={() => handleNavAction('home')}
                className="flex lg:hidden items-center gap-2 text-left cursor-pointer min-w-0"
              >
                <BrandLogoMark logoUrl={brandLogoUrl} logoPreset={brandLogoPreset} alt={websiteName} size="sm" />
                <span
                  style={{color: activeTheme.headerTextColor}}
                  className="font-display text-base font-bold truncate"
                >
                  {websiteName}
                </span>
              </button>
            )}
          </div>

          {/* Center Zone: Inline Search OR Inline Menu Links OR Centered Logo */}
          {isCenteredLogoSplit && (
            <button
              type="button"
              onClick={() => handleNavAction('home')}
              className="hidden lg:flex items-center gap-2.5 text-center group cursor-pointer shrink-0"
            >
              <BrandLogoMark logoUrl={brandLogoUrl} logoPreset={brandLogoPreset} alt={websiteName} />
              <div className="flex flex-col leading-none text-left">
                <span
                  style={{color: activeTheme.headerTextColor}}
                  className="font-display text-2xl font-bold tracking-tight"
                >
                  {websiteName}
                </span>
                <span
                  style={{color: activeTheme.headerAccentColor}}
                  className="text-[10px] tracking-[0.16em] uppercase font-semibold"
                >
                  {websiteTagline}
                </span>
              </div>
            </button>
          )}

          {isSingleRowInline && (
            <nav
              className="hidden lg:flex items-center justify-center gap-1 flex-1 min-w-0"
              aria-label="Single row primary navigation"
            >
              {renderNavItems(false, 6)}
            </nav>
          )}

          {preset.showInlineSearch && !isSingleRowInline && (
            <div className="hidden md:flex flex-1 max-w-md mx-2">
              <div className="w-full flex items-center gap-2 bg-white border border-[#CDBEAA] rounded-full px-3.5 py-1.5 focus-within:border-[#7A241D]">
                <Search className="w-4 h-4 text-[#7A241D] shrink-0" />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder={`Search ${websiteName}...`}
                  className="flex-1 bg-transparent text-xs text-[#1F1A16] placeholder:text-[#8C7E70] focus:outline-none min-w-0"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-[11px] text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Right Zone: CTA button (for CTA presets) + Search trigger + Cart Bag */}
          <div className="flex items-center gap-2 shrink-0 ml-auto">
            {preset.highlightCtaLabel && (
              <button
                type="button"
                onClick={() => handleNavAction('category', 'all')}
                style={{backgroundColor: activeTheme.headerAccentColor}}
                className="hidden xl:inline-flex items-center px-3.5 py-2 rounded-md text-xs font-semibold text-white hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
              >
                {preset.highlightCtaLabel}
              </button>
            )}

            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-expanded={searchOpen}
              aria-label="Toggle product search"
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-md border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                preset.showInlineSearch ? 'md:hidden' : ''
              } ${
                searchOpen
                  ? 'bg-[#1F1A16] text-[#FAF7F2] border-[#1F1A16]'
                  : 'bg-white text-[#1F1A16] border-[#E4D9C8] hover:border-[#9A6F26]'
              }`}
            >
              {searchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4 text-[#7A241D]" />}
              <span className="hidden sm:inline">{tUi(language, 'search')}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={cartCount > 0 ? `Open cart with ${cartCount} items` : 'Open cart'}
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-md bg-[#F3ECE1] hover:bg-[#EAE0CF] border border-[#CDBEAA] text-[#1F1A16] transition-colors shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-5 h-5 text-[#7A241D]" />
              {cartCount > 0 && (
                <span
                  style={{backgroundColor: activeTheme.headerAccentColor}}
                  className="absolute -top-1.5 -right-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold rounded-full text-[#FAF7F2] tabular-nums shadow-sm"
                >
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Dedicated Desktop Second Row (for Classic, Marketplace, Utility Icon Strip, Gold Emblem, Obsidian Dark) */}
        {!isSingleRowInline && !isCenteredLogoSplit && !isDrawerOnly && (
          <div
            ref={dropdownContainerRef}
            style={{
              backgroundColor: isDarkNavBar ? '#141210' : activeTheme.headerBgColor,
              borderColor: activeTheme.headerBorderColor,
            }}
            className="hidden lg:block border-t"
          >
            <nav
              className="w-full px-3.5 sm:px-5 md:px-4 min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto min-[1501px]:px-8 flex items-center justify-center flex-wrap gap-x-2 gap-y-1 py-1.5"
              aria-label="Main navigation"
            >
              {renderNavItems(isDarkNavBar)}
            </nav>
          </div>
        )}

        {/* Expanded Search Bar With Brand Logo & Live Thumbnail + Header Preview */}
        {searchOpen && (
          <div className="border-t border-[#E4D9C8] bg-[#FAF7F2] shadow-xl">
            <div className="w-full px-3.5 sm:px-5 md:px-6 min-[1501px]:max-w-5xl min-[1501px]:mx-auto py-4 space-y-3">
              <div className="flex items-center gap-3 bg-white border border-[#CDBEAA] rounded-lg px-3.5 py-2.5 focus-within:border-[#7A241D]">
                <BrandLogoMark logoUrl={brandLogoUrl} logoPreset={brandLogoPreset} alt={websiteName} size="sm" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Nirakar Rudraksha, Brass Ganesha, Sphatik Shivling..."
                  aria-label="Search sacred catalog products"
                  className="flex-1 bg-transparent text-sm text-[#1F1A16] placeholder:text-[#8C7E70] focus:outline-none min-w-0"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-xs font-medium text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="p-1 text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-white border border-[#E4D9C8] rounded-lg divide-y divide-[#F3ECE1] max-h-80 overflow-y-auto">
                {searchPreviewItems.length === 0 ? (
                  <div className="p-5 text-center text-xs text-[#6B5E52]">
                    No offerings matched &ldquo;{searchQuery}&rdquo;. Try Rudraksha, Brass, Mala, or Shivling.
                  </div>
                ) : (
                  searchPreviewItems.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPreviewProduct(p.slug)}
                      className="w-full flex items-center gap-3.5 p-2.5 hover:bg-[#FAF7F2] transition-colors text-left cursor-pointer"
                    >
                      <div className="w-12 h-12 rounded-md overflow-hidden bg-[#F3ECE1] border border-[#E4D9C8] shrink-0">
                        <ResilientImage
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-base font-semibold text-[#1F1A16] truncate">
                          {p.name}
                        </p>
                        <p className="text-[11px] text-[#6B5E52] truncate">
                          {p.category} · {p.origin}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[#7A241D] tabular-nums shrink-0">
                        {formatCurrency(p.salePrice, currency, rates)} ({CURRENCY_META[currency].symbol})
                      </span>
                    </button>
                  ))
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
            className="fixed inset-0 h-dvh z-50 flex justify-start bg-[#1F1A16]/55 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-label="Store navigation drawer"
          >
            <div className="w-80 max-w-[88vw] bg-[#FAF7F2] h-full shadow-2xl border-r border-[#E4D9C8] flex flex-col animate-drawer-left">
              <div className="px-5 py-4 border-b border-[#E4D9C8] bg-[#F3ECE1] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <BrandLogoMark logoUrl={brandLogoUrl} logoPreset={brandLogoPreset} alt={websiteName} size="sm" />
                  <div className="min-w-0">
                    <p className="font-display text-lg font-bold text-[#1F1A16] truncate">
                      {websiteName}
                    </p>
                    <p className="text-[10px] uppercase tracking-widest text-[#9A6F26] font-semibold">
                      {websiteTagline}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation drawer"
                  className="p-2 text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
                {visibleMenu.map((item) => {
                  const subItems = (item.children || []).filter((s) => s.enabled !== false);
                  const hasSub = subItems.length > 0;
                  const isExpanded = Boolean(expandedMobileMenuIds[item.id]);

                  return (
                    <div key={item.id} className="border-b border-[#F3ECE1] pb-1.5 last:border-b-0">
                      <div className="flex items-center justify-between gap-2">
                        {item.linkType === 'external' && item.externalUrl ? (
                          <a
                            href={item.externalUrl}
                            target={item.openInNewTab ? '_blank' : undefined}
                            rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                            className="flex-1 flex items-center gap-2.5 px-2.5 py-2.5 text-sm font-semibold text-[#1F1A16] hover:bg-white rounded-md"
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
                            className="flex-1 flex items-center gap-2.5 px-2.5 py-2.5 text-sm font-semibold text-[#1F1A16] hover:bg-white rounded-md text-left cursor-pointer"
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
                            className="p-2 text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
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
                            sub.linkType === 'external' && sub.externalUrl ? (
                              <a
                                key={sub.id}
                                href={sub.externalUrl}
                                target={sub.openInNewTab ? '_blank' : undefined}
                                rel={sub.openInNewTab ? 'noopener noreferrer' : undefined}
                                className="flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium text-[#4A3F35] hover:bg-white rounded"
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
                                className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium text-[#4A3F35] hover:bg-white rounded text-left cursor-pointer"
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

                <button
                  type="button"
                  onClick={() => handleNavAction('account')}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2.5 text-sm font-semibold text-[#7A241D] hover:bg-white rounded-md text-left cursor-pointer mt-2"
                >
                  <User className="w-4 h-4" />
                  <span>{customerName ? `Account (${customerName})` : 'Sign In / My Account'}</span>
                </button>
              </div>

              <div className="p-4 border-t border-[#E4D9C8] bg-[#F3ECE1]/60 space-y-2 shrink-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B5E52]">
                  Display Currency
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {activeCurrencies.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => onChangeCurrency(code)}
                      className={`py-1.5 rounded text-xs font-semibold border cursor-pointer ${
                        currency === code
                          ? 'bg-[#7A241D] text-[#FAF7F2] border-[#7A241D]'
                          : 'bg-white text-[#1F1A16] border-[#E4D9C8]'
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
                <div className="pt-1 flex items-center gap-1.5 text-[11px] text-[#6B5E52]">
                  <Lock className="w-3 h-3 text-[#9A6F26]" />
                  <span>Secured by {websiteName}</span>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
