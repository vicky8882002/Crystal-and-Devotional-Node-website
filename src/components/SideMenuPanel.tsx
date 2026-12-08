import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  ShoppingBag,
  User,
} from 'lucide-react';
import {useState} from 'react';
import {getSideMenuStylePreset} from '../lib/designPresets.ts';
import type {
  BrandLogoPreset,
  BrandLogoStyleConfig,
  CurrencyCode,
  MenuItemConfig,
  MenuLinkType,
} from '../lib/storeTypes.ts';
import {MenuShortcodeRenderer, type MenuShortcodeContext} from './MenuShortcodeRenderer.tsx';
import type {ActiveRoute} from './Navbar.tsx';
import {BrandLockup, MenuIconGraphic} from './SacredArt.tsx';

interface SideMenuPanelProps {
  sideMenuStyleId?: number;
  position?: 'left' | 'right';
  websiteName: string;
  websiteTagline: string;
  brandLogoUrl?: string;
  brandLogoPreset?: BrandLogoPreset;
  brandLogoStyle?: BrandLogoStyleConfig;
  menuItems: MenuItemConfig[];
  activeRoute: ActiveRoute;
  cartCount: number;
  currency: CurrencyCode;
  enabledCurrencies: CurrencyCode[];
  customerName?: string;
  supportPhone?: string;
  onChangeCurrency: (c: CurrencyCode) => void;
  onOpenCart: () => void;
  onNavigate: (route: ActiveRoute) => void;
}

export function SideMenuPanel({
  sideMenuStyleId = 1,
  position = 'left',
  websiteName,
  websiteTagline,
  brandLogoUrl,
  brandLogoPreset = 'lotus',
  brandLogoStyle,
  menuItems,
  activeRoute,
  cartCount,
  currency,
  enabledCurrencies,
  customerName,
  supportPhone,
  onChangeCurrency,
  onOpenCart,
  onNavigate,
}: SideMenuPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const preset = getSideMenuStylePreset(sideMenuStyleId);
  const visibleMenu = menuItems.filter((item) => item.enabled !== false);
  const isCompactMode = collapsed || preset.archetype.layoutMode === 'compact_icon_col';

  function resolveIsActive(
    linkType: MenuLinkType,
    categorySlug?: string,
    pageSlug?: string,
  ): boolean {
    if (linkType === 'home') return activeRoute.page === 'home';
    if (linkType === 'category') {
      if (activeRoute.page !== 'category') return false;
      return activeRoute.slug.toLowerCase() === (categorySlug || 'all').toLowerCase();
    }
    if (linkType === 'page') {
      return activeRoute.page === 'page' && activeRoute.slug === (pageSlug || '');
    }
    return activeRoute.page === linkType;
  }

  function handleNavAction(linkType: MenuLinkType, categorySlug?: string, pageSlug?: string) {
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

  const shortcodeCtx: MenuShortcodeContext = {
    cartCount,
    currency,
    enabledCurrencies: enabledCurrencies.length > 0 ? enabledCurrencies : ['INR'],
    supportPhone,
    accentColor: preset.accentColor,
    textColor: preset.textColor,
    onChangeCurrency,
    onOpenCart,
    onNavigate,
  };

  const widthPx = collapsed ? 74 : preset.archetype.defaultWidthPx;

  const asideBorderClass = preset.archetype.floatingCard
    ? 'border rounded-2xl shadow-lg my-3 mx-2'
    : position === 'right'
      ? 'border-l'
      : 'border-r';

  return (
    <aside
      aria-label="Desktop side menu navigation"
      style={{
        width: `${widthPx}px`,
        backgroundColor: preset.bgColor,
        color: preset.textColor,
        borderColor: preset.borderColor,
      }}
      className={`hidden lg:flex flex-col shrink-0 transition-[width] duration-200 lg:sticky lg:top-[76px] lg:h-[calc(100vh-84px)] z-30 overflow-hidden ${asideBorderClass} ${
        preset.archetype.layoutMode === 'atelier_frame' ? 'ring-1 ring-inset ring-current/15' : ''
      }`}
    >
      {/* Top Side-Menu Header */}
      <div
        style={{
          backgroundColor:
            preset.archetype.layoutMode === 'split_header_dock'
              ? preset.accentColor
              : preset.surfaceBgColor,
          color:
            preset.archetype.layoutMode === 'split_header_dock'
              ? preset.activeTextColor
              : preset.textColor,
          borderColor: preset.borderColor,
        }}
        className="px-3.5 py-3 border-b flex items-center justify-between gap-2 shrink-0"
      >
        {!collapsed ? (
          <div className="min-w-0 flex-1">
            <BrandLockup
              websiteName={websiteName}
              websiteTagline={websiteTagline}
              brandLogoUrl={brandLogoUrl}
              brandLogoPreset={brandLogoPreset}
              logoStyle={brandLogoStyle}
              defaultTitleColor={
                preset.archetype.layoutMode === 'split_header_dock'
                  ? preset.activeTextColor
                  : preset.textColor
              }
              defaultSubtextColor={
                preset.archetype.layoutMode === 'split_header_dock'
                  ? preset.activeTextColor
                  : preset.mutedColor
              }
              compact
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate({page: 'home'})}
            title={websiteName}
            className="mx-auto cursor-pointer"
          >
            <MenuIconGraphic iconKey="home" className="w-5 h-5" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          title={collapsed ? 'Expand side menu' : 'Collapse side menu'}
          aria-label={collapsed ? 'Expand side menu' : 'Collapse side menu'}
          style={{borderColor: preset.borderColor}}
          className="p-1.5 rounded-md border bg-black/5 hover:bg-black/10 shrink-0 cursor-pointer"
        >
          {collapsed ? (
            position === 'right' ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <PanelLeftOpen className="w-4 h-4" />
            )
          ) : position === 'right' ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Menu Links, CTA Buttons & Shortcodes */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
        {!collapsed && (
          <p
            style={{color: preset.mutedColor}}
            className="px-2 pb-1 text-[10px] font-bold uppercase tracking-widest"
          >
            Store Navigation · {preset.code}
          </p>
        )}

        {visibleMenu.map((item) => {
          const itemKind = item.itemKind || 'link';
          const subItems = (item.children || []).filter((s) => s.enabled !== false);
          const hasSub = subItems.length > 0;
          const active = resolveIsActive(item.linkType, item.categorySlug, item.pageSlug);
          const isExpanded = Boolean(expandedIds[item.id]);

          if (itemKind === 'shortcode') {
            if (collapsed) return null;
            return (
              <div key={item.id} className="px-1.5 py-1">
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
            const bgCol = item.buttonBgColor || preset.accentColor;
            const txtCol = item.buttonTextColor || '#FFFFFF';
            const isOutline = item.buttonVariant === 'outline';
            const radiusCls =
              item.buttonVariant === 'pill' ? 'rounded-full' : preset.archetype.itemRadius;
            if (item.linkType === 'external' && item.externalUrl) {
              return (
                <a
                  key={item.id}
                  href={item.externalUrl}
                  target={item.openInNewTab ? '_blank' : undefined}
                  rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                  style={
                    isOutline
                      ? {borderColor: bgCol, color: bgCol, borderWidth: '1.5px'}
                      : {backgroundColor: bgCol, color: txtCol}
                  }
                  className={`w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold shadow-xs hover:opacity-90 transition-opacity ${radiusCls}`}
                >
                  <MenuIconGraphic iconKey={item.iconKey} iconUrl={item.iconUrl} className="w-4 h-4" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </a>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavAction(item.linkType, item.categorySlug, item.pageSlug)}
                style={
                  isOutline
                    ? {borderColor: bgCol, color: bgCol, borderWidth: '1.5px'}
                    : {backgroundColor: bgCol, color: txtCol}
                }
                className={`w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold shadow-xs hover:opacity-90 transition-opacity cursor-pointer ${radiusCls}`}
              >
                <MenuIconGraphic iconKey={item.iconKey} iconUrl={item.iconUrl} className="w-4 h-4" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          }

          const rowStyle = active
            ? {
                backgroundColor: preset.activeBgColor,
                color: preset.activeTextColor,
                borderLeft:
                  preset.archetype.showLeftIndicatorBar && !collapsed
                    ? `3px solid ${preset.textColor}`
                    : undefined,
              }
            : {
                color: preset.textColor,
              };

          return (
            <div
              key={item.id}
              style={
                preset.archetype.dividedRows
                  ? {borderBottom: `1px solid ${preset.borderColor}`}
                  : undefined
              }
              className={preset.archetype.dividedRows ? 'pb-1 mb-1 last:border-b-0' : ''}
            >
              <div className="flex items-center gap-1">
                {item.linkType === 'external' && item.externalUrl ? (
                  <a
                    href={item.externalUrl}
                    target={item.openInNewTab ? '_blank' : undefined}
                    rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                    title={collapsed ? item.label : undefined}
                    style={rowStyle}
                    className={`flex-1 flex items-center ${
                      isCompactMode ? 'justify-center px-2' : 'gap-2.5 px-3'
                    } py-2 text-xs font-semibold hover:opacity-85 transition-opacity ${
                      preset.archetype.itemRadius
                    }`}
                  >
                    <MenuIconGraphic
                      iconKey={item.iconKey === 'none' && collapsed ? 'grid' : item.iconKey}
                      iconUrl={item.iconUrl}
                      className="w-4 h-4 shrink-0"
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </a>
                ) : (
                  <button
                    type="button"
                    title={collapsed ? item.label : undefined}
                    onClick={() => handleNavAction(item.linkType, item.categorySlug, item.pageSlug)}
                    style={rowStyle}
                    className={`flex-1 flex items-center ${
                      collapsed ? 'justify-center px-2' : 'gap-2.5 px-3'
                    } py-2 text-xs font-semibold hover:opacity-85 transition-opacity text-left cursor-pointer ${
                      preset.archetype.itemRadius
                    }`}
                  >
                    <MenuIconGraphic
                      iconKey={item.iconKey === 'none' && collapsed ? 'grid' : item.iconKey}
                      iconUrl={item.iconUrl}
                      className="w-4 h-4 shrink-0"
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </button>
                )}

                {hasSub && !collapsed && (
                  <button
                    type="button"
                    onClick={() => setExpandedIds((prev) => ({...prev, [item.id]: !prev[item.id]}))}
                    aria-label={`Toggle ${item.label} submenu`}
                    className="p-1.5 rounded hover:bg-black/10 cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    />
                  </button>
                )}
              </div>

              {hasSub && !collapsed && isExpanded && (
                <div className="pl-5 pr-1 pt-1 pb-1.5 space-y-1">
                  {subItems.map((sub) => {
                    if (sub.itemKind === 'shortcode') {
                      return (
                        <div key={sub.id} className="py-0.5">
                          <MenuShortcodeRenderer
                            shortcode={sub.shortcode}
                            fallbackLabel={sub.label}
                            ctx={shortcodeCtx}
                            compact
                          />
                        </div>
                      );
                    }
                    if (sub.linkType === 'external' && sub.externalUrl) {
                      return (
                        <a
                          key={sub.id}
                          href={sub.externalUrl}
                          target={sub.openInNewTab ? '_blank' : undefined}
                          rel={sub.openInNewTab ? 'noopener noreferrer' : undefined}
                          style={{color: preset.mutedColor}}
                          className="flex items-center gap-2 px-2 py-1 text-[11px] font-medium hover:underline rounded"
                        >
                          <MenuIconGraphic iconKey={sub.iconKey} iconUrl={sub.iconUrl} className="w-3.5 h-3.5" />
                          <span className="truncate">{sub.label}</span>
                        </a>
                      );
                    }
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleNavAction(sub.linkType, sub.categorySlug, sub.pageSlug)}
                        style={{color: preset.mutedColor}}
                        className="w-full flex items-center gap-2 px-2 py-1 text-[11px] font-medium hover:underline rounded text-left cursor-pointer"
                      >
                        <MenuIconGraphic iconKey={sub.iconKey} iconUrl={sub.iconUrl} className="w-3.5 h-3.5" />
                        <span className="truncate">{sub.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Side Menu Utility Footer */}
      <div
        style={{
          backgroundColor: preset.surfaceBgColor,
          borderColor: preset.borderColor,
        }}
        className="p-2.5 border-t space-y-2 shrink-0"
      >
        <button
          type="button"
          onClick={onOpenCart}
          style={{backgroundColor: preset.activeBgColor, color: preset.activeTextColor}}
          className={`w-full flex items-center justify-center gap-2 py-2 px-2.5 text-xs font-semibold cursor-pointer hover:opacity-90 ${preset.archetype.itemRadius}`}
        >
          <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
          {!collapsed && <span>View Bag ({cartCount})</span>}
        </button>

        {!collapsed && (
          <>
            <button
              type="button"
              onClick={() => onNavigate({page: 'account'})}
              style={{borderColor: preset.borderColor, color: preset.textColor}}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md border text-[11px] font-medium hover:bg-black/5 cursor-pointer"
            >
              <User className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{customerName || 'Account / Sign In'}</span>
            </button>

            <div className="flex items-center justify-between gap-1 pt-0.5">
              <div className="flex items-center gap-1">
                {shortcodeCtx.enabledCurrencies.slice(0, 4).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChangeCurrency(code)}
                    style={
                      currency === code
                        ? {backgroundColor: preset.accentColor, color: preset.activeTextColor}
                        : {borderColor: preset.borderColor, color: preset.mutedColor}
                    }
                    className="px-1.5 py-0.5 rounded border text-[10px] font-bold cursor-pointer"
                  >
                    {code}
                  </button>
                ))}
              </div>
              <Lock className="w-3 h-3 opacity-60 shrink-0" />
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
