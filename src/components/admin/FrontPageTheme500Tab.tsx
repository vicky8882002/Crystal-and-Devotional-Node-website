import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  LayoutGrid,
  Monitor,
  Palette,
  RotateCcw,
  Save,
  Search,
  Smartphone,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  FRONT_PAGE_ARCHITECTURE_FILTERS,
  FRONT_PAGE_INDUSTRY_FILTERS_25,
  FRONT_PAGE_THEMES_500,
  PLATFORM_INSPIRATION_FILTERS,
  getFrontPageTheme500,
  getThemeDemoGallery9,
  type FrontPageDemoSlide,
  type FrontPageIndustry25Key,
  type FrontPageTheme500Preset,
  type PlatformInspirationFamilyKey,
} from '../../lib/frontPageThemes500.ts';
import {
  DEFAULT_CATEGORY_PAGE_CONFIG,
  DEFAULT_FRONT_PAGE_DESIGN,
  type FrontPageCardStyleMode,
  type FrontPageCategoryNavMode,
  type FrontPageDesignConfig,
  type FrontPageHeroLayoutMode,
  type FrontPageShowcaseBandMode,
  type StoreSettings,
  type ThemeTypographyAndColorConfig,
} from '../../lib/storeTypes.ts';
import {
  DEFAULT_BUTTON_COLORS_CONFIG,
  DEFAULT_FOOTER_BUILDER,
  DEFAULT_PRODUCT_PAGE_COLORS_CONFIG,
  DEFAULT_THEME_CONFIG,
  DEFAULT_TOP_HEADER_CMS,
  OFFWHITE_EMERALD_GOLD_BUTTON_COLORS,
  OFFWHITE_EMERALD_GOLD_FOOTER_COLORS,
  OFFWHITE_EMERALD_GOLD_PDP_COLORS,
  OFFWHITE_EMERALD_GOLD_THEME_PRESET,
  THEME_COLOR_OVERRIDE_KEYS,
  ensureContrastText,
  isThemeFieldOverridden,
} from '../../lib/themeAndBuilder.ts';
import {ResilientImage} from '../ResilientImage.tsx';

interface FrontPageTheme500TabProps {
  settings: StoreSettings;
  setSettings: (next: StoreSettings) => void;
  saving: boolean;
  onSaveSettings: (nextSettings: StoreSettings) => Promise<void>;
  onFeedback: (msg: string) => void;
}

const ITEMS_PER_PAGE = 24;

function DemoScreenMockup({
  preset,
  slide,
  compact = false,
}: {
  preset: FrontPageTheme500Preset;
  slide: FrontPageDemoSlide;
  compact?: boolean;
}) {
  const th = preset.theme;
  const design = preset.frontPageDesign;
  const radius = `${Math.min(design.cardRadiusPx, compact ? 8 : 14)}px`;
  const cols =
    design.gridColumnsDesktop === 2
      ? 2
      : design.gridColumnsDesktop === 5
        ? 5
        : design.gridColumnsDesktop === 4
          ? 4
          : 3;
  const catalogGridCls =
    cols === 2
      ? 'grid-cols-2'
      : cols === 5
        ? 'grid-cols-5'
        : cols === 4
          ? 'grid-cols-4'
          : 'grid-cols-3';

  return (
    <div
      style={{
        backgroundColor: th.pageBgColor,
        color: th.bodyColor,
        borderColor: th.headerBorderColor,
      }}
      className="w-full h-full rounded-lg border overflow-hidden flex flex-col select-none"
    >
      {/* Top Announcement & Store Header */}
      <div
        style={{
          backgroundColor: th.announcementBgColor,
          color: th.announcementTextColor,
        }}
        className={`px-2.5 ${compact ? 'py-0.5 text-[7px]' : 'py-1 text-[10px]'} font-semibold text-center truncate`}
      >
        {preset.sampleAnnouncement}
      </div>
      <div
        style={{
          backgroundColor: th.headerBgColor,
          color: th.headerTextColor,
          borderColor: th.headerBorderColor,
        }}
        className={`px-3 ${compact ? 'py-1.5 text-[9px]' : 'py-2.5 text-xs'} border-b flex items-center justify-between gap-2`}
      >
        <span className="font-bold tracking-tight truncate">{preset.sampleStoreName}</span>
        <div className="flex items-center gap-2 opacity-80 shrink-0">
          {!compact && (
            <>
              <span>Shop</span>
              <span>Collections</span>
              <span>Deals</span>
            </>
          )}
          <span
            style={{
              backgroundColor: th.primaryAccentColor,
              color: ensureContrastText(th.primaryAccentColor, '#FFFFFF'),
            }}
            className="px-1.5 py-0.5 rounded text-[8px] font-bold"
          >
            Bag (2)
          </span>
        </div>
      </div>

      {/* Screen-Specific Layout Visual */}
      <div className={`flex-1 ${compact ? 'p-2' : 'p-4'} flex flex-col justify-between gap-1.5 overflow-hidden`}>
        {slide.screenType === 'hero' && (
          <div className="flex flex-col gap-1.5 flex-1">
            {design.categoryNavMode === 'circular_rail' && (
              <div className="flex items-center justify-around gap-1 pb-1 border-b border-black/10">
                {[0, 1, 2, 3, 4].map((idx) => (
                  <div key={idx} className="flex flex-col items-center gap-0.5">
                    <div
                      style={{borderColor: th.primaryAccentColor}}
                      className={`${compact ? 'w-4 h-4' : 'w-7 h-7'} rounded-full border overflow-hidden`}
                    >
                      <ResilientImage
                        src={preset.imagePool[idx % preset.imagePool.length] || slide.imageUrl}
                        alt="Story"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {design.heroLayoutMode === 'marketplace_sidebar_hero' ? (
              <div className="grid grid-cols-12 gap-1.5 flex-1 items-stretch">
                <div
                  style={{
                    backgroundColor: th.surfaceBgColor,
                    borderColor: th.headerBorderColor,
                    borderRadius: radius,
                  }}
                  className="col-span-3 border p-1.5 flex flex-col justify-between text-[7px]"
                >
                  <p style={{color: th.primaryAccentColor}} className="font-bold uppercase truncate">
                    Depts
                  </p>
                  <div className="space-y-0.5 opacity-80">
                    <div className="truncate">• Featured</div>
                    <div className="truncate">• Bestsellers</div>
                    <div className="truncate">• New Drops</div>
                    <div className="truncate">• Offers</div>
                  </div>
                </div>
                <div className="col-span-9 flex flex-col gap-1.5">
                  <div style={{borderRadius: radius}} className="flex-1 relative overflow-hidden min-h-[54px]">
                    <ResilientImage src={slide.imageUrl} alt={slide.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent p-2 flex flex-col justify-center">
                      <p className={`${compact ? 'text-[9px]' : 'text-sm'} font-bold text-white leading-tight line-clamp-1`}>
                        {preset.sampleStoreName}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-1 h-6">
                    {[0, 1, 2, 3].map((i) => (
                      <div
                        key={i}
                        style={{backgroundColor: th.surfaceBgColor, borderColor: th.headerBorderColor}}
                        className="border rounded overflow-hidden"
                      >
                        <ResilientImage
                          src={preset.imagePool[i % preset.imagePool.length] || slide.imageUrl}
                          alt="Dept"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : design.heroLayoutMode === 'bento_hero_split' ? (
              <div className="grid grid-cols-12 gap-1.5 flex-1 items-stretch">
                <div style={{borderRadius: radius}} className="col-span-6 relative overflow-hidden min-h-[75px]">
                  <ResilientImage src={slide.imageUrl} alt={slide.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent p-2 flex flex-col justify-end">
                    <p className={`${compact ? 'text-[9px]' : 'text-sm'} font-bold text-white truncate`}>
                      {preset.sampleStoreName}
                    </p>
                  </div>
                </div>
                <div className="col-span-6 grid grid-cols-2 grid-rows-2 gap-1">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      style={{
                        backgroundColor: th.surfaceBgColor,
                        borderColor: th.headerBorderColor,
                        borderRadius: radius,
                      }}
                      className="border overflow-hidden relative"
                    >
                      <ResilientImage
                        src={preset.imagePool[(i + 1) % preset.imagePool.length] || slide.imageUrl}
                        alt="Bento Tile"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : design.heroLayoutMode === 'full_cinematic' ? (
              <div
                style={{borderRadius: radius}}
                className="relative overflow-hidden flex-1 min-h-[85px] flex items-center"
              >
                <ResilientImage
                  src={slide.imageUrl}
                  alt={slide.title}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-transparent" />
                <div className="relative z-10 p-3 text-white space-y-1 max-w-[78%]">
                  <p className="text-[7px] uppercase tracking-widest opacity-80">{preset.platformLabel}</p>
                  <p className={`${compact ? 'text-[10px]' : 'text-lg'} font-bold leading-tight`}>
                    {preset.sampleStoreName}
                  </p>
                  <span
                    style={{
                      backgroundColor: th.primaryAccentColor,
                      color: ensureContrastText(th.primaryAccentColor, '#FFFFFF'),
                    }}
                    className="inline-block px-2 py-0.5 rounded text-[7px] font-bold"
                  >
                    Explore Campaign
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-12 gap-1.5 flex-1 items-stretch">
                <div
                  style={{backgroundColor: th.surfaceBgColor, borderRadius: radius}}
                  className={`${
                    design.heroLayoutMode === 'lookbook_mosaic'
                      ? 'col-span-5'
                      : design.heroLayoutMode === 'editorial_asymmetric'
                        ? 'col-span-7'
                        : 'col-span-6'
                  } p-2 flex flex-col justify-center gap-1 border`}
                >
                  <span
                    style={{color: ensureContrastText(th.surfaceBgColor, th.primaryAccentColor, 3.2)}}
                    className="text-[7px] font-bold uppercase tracking-wider truncate"
                  >
                    {preset.platformLabel}
                  </span>
                  <p
                    style={{color: ensureContrastText(th.surfaceBgColor, th.h1Color)}}
                    className={`${compact ? 'text-[10px]' : 'text-base'} font-bold leading-tight line-clamp-2`}
                  >
                    {preset.sampleTagline}
                  </p>
                  <div className="pt-0.5">
                    <span
                      style={{
                        backgroundColor: th.primaryAccentColor,
                        color: ensureContrastText(th.primaryAccentColor, '#FFFFFF'),
                      }}
                      className="inline-block px-2 py-0.5 rounded text-[7px] font-bold"
                    >
                      Shop Now
                    </span>
                  </div>
                </div>
                <div
                  style={{borderRadius: radius}}
                  className={`${
                    design.heroLayoutMode === 'lookbook_mosaic'
                      ? 'col-span-7'
                      : design.heroLayoutMode === 'editorial_asymmetric'
                        ? 'col-span-5'
                        : 'col-span-6'
                  } overflow-hidden relative min-h-[70px]`}
                >
                  <ResilientImage
                    src={slide.imageUrl}
                    alt={slide.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {(slide.screenType === 'catalog' || slide.screenType === 'cards') && (
          <div className="flex flex-col gap-1.5 flex-1">
            {(design.categoryNavMode === 'collection_tabs' ||
              design.categoryNavMode === 'price_tiers') && (
              <div className="flex items-center gap-1 text-[7px] font-bold">
                {(design.categoryNavMode === 'price_tiers'
                  ? ['All', 'Under ₹999', 'Under ₹1,999']
                  : ['Featured', 'Bestsellers', 'New Drops']
                ).map((lbl, i) => (
                  <span
                    key={lbl}
                    style={
                      i === 0
                        ? {
                            backgroundColor: th.primaryAccentColor,
                            color: ensureContrastText(th.primaryAccentColor, '#FFFFFF'),
                          }
                        : {borderColor: th.headerBorderColor}
                    }
                    className={`px-1.5 py-0.5 rounded ${i === 0 ? '' : 'border opacity-75'}`}
                  >
                    {lbl}
                  </span>
                ))}
              </div>
            )}
            <div className={`grid ${catalogGridCls} gap-1.5 flex-1 items-stretch`}>
              {Array.from({length: cols}).map((_, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: th.surfaceBgColor,
                    borderColor: th.headerBorderColor,
                    borderRadius: radius,
                  }}
                  className="border overflow-hidden flex flex-col"
                >
                  <div className="flex-1 min-h-[40px] overflow-hidden bg-black/5">
                    <ResilientImage
                      src={preset.imagePool[idx % preset.imagePool.length] || slide.imageUrl}
                      alt={`Card ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-1.5 space-y-0.5">
                    <p
                      style={{color: ensureContrastText(th.surfaceBgColor, th.h2Color)}}
                      className="text-[7px] font-bold truncate"
                    >
                      Item #{idx + 1}
                    </p>
                    <div className="flex items-center justify-between">
                      <span
                        style={{color: ensureContrastText(th.surfaceBgColor, th.primaryAccentColor, 3.2)}}
                        className="text-[7px] font-bold tabular-nums"
                      >
                        ₹{(1299 + idx * 450).toLocaleString('en-IN')}
                      </span>
                      {!compact && (
                        <span
                          style={{
                            backgroundColor: th.primaryAccentColor,
                            color: ensureContrastText(th.primaryAccentColor, '#FFFFFF'),
                          }}
                          className="px-1.5 py-0.5 rounded text-[6px] font-bold"
                        >
                          Buy
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {slide.screenType === 'lookbook' &&
          (design.showcaseBandMode === 'bento_5_tile' ? (
            <div className="grid grid-cols-4 grid-rows-2 gap-1.5 flex-1">
              <div
                style={{borderRadius: radius}}
                className="col-span-2 row-span-2 relative overflow-hidden min-h-[80px]"
              >
                <ResilientImage src={slide.imageUrl} alt={slide.title} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent flex items-end p-2">
                  <span className="text-[8px] font-bold text-white">5-Tile Bento Spotlight</span>
                </div>
              </div>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} style={{borderRadius: radius}} className="relative overflow-hidden">
                  <ResilientImage
                    src={preset.imagePool[(i + 1) % preset.imagePool.length] || slide.imageUrl}
                    alt={`Tile ${i}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          ) : design.showcaseBandMode === 'editorial_3_pillar' ? (
            <div className="grid grid-cols-3 gap-1.5 flex-1">
              {[0, 1, 2].map((i) => (
                <div key={i} style={{borderRadius: radius}} className="relative overflow-hidden min-h-[80px]">
                  <ResilientImage
                    src={preset.imagePool[i % preset.imagePool.length] || slide.imageUrl}
                    alt={`Pillar ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent flex items-end p-1.5">
                    <span className="text-[8px] font-bold text-white">Pillar {i + 1}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-12 gap-2 flex-1">
              <div style={{borderRadius: radius}} className="col-span-7 relative overflow-hidden min-h-[80px]">
                <ResilientImage
                  src={slide.imageUrl}
                  alt={slide.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-end p-2">
                  <span className="text-[9px] font-bold text-white">
                    {design.showcaseBandMode === 'deals_carousel_strip'
                      ? 'Deals Carousel Showcase'
                      : 'Shop-the-Look Split'}
                  </span>
                </div>
              </div>
              <div style={{borderRadius: radius}} className="col-span-5 relative overflow-hidden min-h-[80px]">
                <ResilientImage
                  src={preset.imagePool[1] || slide.imageUrl}
                  alt="Right Split"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-end p-2">
                  <span className="text-[9px] font-bold text-white">Pair &amp; Add</span>
                </div>
              </div>
            </div>
          ))}

        {slide.screenType === 'pdp' && (
          <div className="grid grid-cols-12 gap-2.5 flex-1 items-stretch">
            <div style={{borderRadius: radius}} className="col-span-5 overflow-hidden relative">
              <ResilientImage
                src={slide.imageUrl}
                alt={slide.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div
              style={{backgroundColor: th.surfaceBgColor, borderColor: th.headerBorderColor, borderRadius: radius}}
              className="col-span-7 border p-2 flex flex-col justify-between space-y-1"
            >
              <div>
                <p style={{color: th.h1Color}} className="text-[10px] font-bold truncate">
                  Product Single #{preset.productPageStyleId}
                </p>
                <p style={{color: th.primaryAccentColor}} className="text-[9px] font-bold tabular-nums">
                  ₹2,499 · Size Chart + Paired Offer
                </p>
              </div>
              <div
                style={{borderColor: th.headerBorderColor}}
                className="border rounded p-1.5 text-[8px] space-y-0.5"
              >
                <div className="flex items-center gap-1 font-semibold">
                  <Truck className="w-2.5 h-2.5 shrink-0" />
                  <span className="truncate">Fast &amp; Secure Shipping (National &amp; Int&apos;l)</span>
                </div>
                <p className="text-[7px] opacity-80 truncate">
                  PIN 110001 · Most Affordable Courier Selected Automatically (₹49 / 2–4 Days)
                </p>
              </div>
              <div className="flex gap-1.5">
                <span
                  style={{
                    backgroundColor: th.primaryAccentColor,
                    color: ensureContrastText(th.primaryAccentColor, '#FFFFFF'),
                  }}
                  className="flex-1 text-center py-1 rounded text-[8px] font-bold"
                >
                  Add to Bag
                </span>
                <span
                  style={{
                    borderColor: th.primaryAccentColor,
                    color: ensureContrastText(th.surfaceBgColor, th.h1Color),
                  }}
                  className="flex-1 text-center py-1 rounded border text-[8px] font-bold"
                >
                  Buy Now
                </span>
              </div>
            </div>
          </div>
        )}

        {(slide.screenType === 'cart' || slide.screenType === 'checkout') && (
          <div className="grid grid-cols-12 gap-2 flex-1">
            <div
              style={{backgroundColor: th.surfaceBgColor, borderColor: th.headerBorderColor, borderRadius: radius}}
              className="col-span-7 border p-2 space-y-1.5"
            >
              <p
                style={{color: ensureContrastText(th.surfaceBgColor, th.h2Color)}}
                className="text-[9px] font-bold"
              >
                {slide.screenType === 'checkout' ? 'Zone & Multi-Currency Checkout' : 'Slide-Out Cart Drawer'}
              </p>
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded overflow-hidden shrink-0">
                  <ResilientImage src={slide.imageUrl} alt="Cart Item" className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0 flex-1 text-[8px]">
                  <p className="font-semibold truncate">{preset.sampleStoreName} Edition</p>
                  <p className="opacity-75 tabular-nums">Qty 1 · ₹2,499</p>
                </div>
              </div>
              <p className="text-[7px] opacity-80 truncate">
                INR · USD · EUR · GBP + Auto-Lowest Courier Fee
              </p>
            </div>
            <div
              style={{backgroundColor: th.surfaceBgColor, borderColor: th.headerBorderColor, borderRadius: radius}}
              className="col-span-5 border p-2 flex flex-col justify-between text-[8px]"
            >
              <div className="space-y-0.5">
                <p className="font-bold">Summary</p>
                <p className="opacity-80 tabular-nums">Shipping: FREE / Best Rate</p>
                <p
                  style={{color: ensureContrastText(th.surfaceBgColor, th.primaryAccentColor, 3.2)}}
                  className="font-bold tabular-nums"
                >
                  Total: ₹2,499
                </p>
              </div>
              <span
                style={{
                  backgroundColor: th.primaryAccentColor,
                  color: ensureContrastText(th.primaryAccentColor, '#FFFFFF'),
                }}
                className="block text-center py-1 rounded font-bold"
              >
                Checkout
              </span>
            </div>
          </div>
        )}

        {slide.screenType === 'mobile' && (
          <div className="flex items-center justify-center flex-1">
            <div
              style={{
                backgroundColor: th.surfaceBgColor,
                borderColor: th.headerBorderColor,
              }}
              className="w-36 h-full rounded-xl border-2 overflow-hidden flex flex-col shadow-xs"
            >
              <div
                style={{backgroundColor: th.headerBgColor, color: th.headerTextColor}}
                className="px-2 py-1 text-[7px] font-bold flex items-center justify-between"
              >
                <span>≡</span>
                <span className="truncate">{preset.sampleStoreName}</span>
                <span>Bag</span>
              </div>
              <div className="h-14 overflow-hidden">
                <ResilientImage src={slide.imageUrl} alt="Mobile Hero" className="w-full h-full object-cover" />
              </div>
              <div className="p-1.5 grid grid-cols-2 gap-1 flex-1">
                <div className="rounded bg-black/10 overflow-hidden">
                  <ResilientImage src={preset.imagePool[0] || slide.imageUrl} alt="M1" className="w-full h-full object-cover" />
                </div>
                <div className="rounded bg-black/10 overflow-hidden">
                  <ResilientImage src={preset.imagePool[1] || slide.imageUrl} alt="M2" className="w-full h-full object-cover" />
                </div>
              </div>
            </div>
          </div>
        )}

        {slide.screenType === 'footer' && (
          <div className="flex-1 flex flex-col justify-end gap-2">
            <div className="grid grid-cols-3 gap-2 opacity-80">
              <div style={{backgroundColor: th.surfaceBgColor, borderRadius: radius}} className="h-8 border p-1.5 text-[8px] font-semibold truncate">
                Verified Trust
              </div>
              <div style={{backgroundColor: th.surfaceBgColor, borderRadius: radius}} className="h-8 border p-1.5 text-[8px] font-semibold truncate">
                Global Delivery
              </div>
              <div style={{backgroundColor: th.surfaceBgColor, borderRadius: radius}} className="h-8 border p-1.5 text-[8px] font-semibold truncate">
                24/7 Support
              </div>
            </div>
            <div
              style={{
                backgroundColor: th.footerBgColor,
                color: th.footerTextColor,
                borderRadius: radius,
              }}
              className="p-2.5 grid grid-cols-3 gap-2 text-[8px]"
            >
              <div>
                <p className="font-bold truncate">{preset.sampleStoreName}</p>
                <p style={{color: th.footerLinkColor}} className="truncate opacity-80">
                  Footer #{preset.footerStyleId}
                </p>
              </div>
              <div style={{color: th.footerLinkColor}}>
                <p>Collections</p>
                <p>Shipping Policy</p>
              </div>
              <div style={{color: th.footerLinkColor}}>
                <p>Track Order</p>
                <p>Secure Checkout</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Miniature Footer Accent Strip */}
      <div
        style={{
          backgroundColor: th.footerBgColor,
          color: th.footerLinkColor,
        }}
        className={`px-3 ${compact ? 'py-1 text-[7px]' : 'py-1.5 text-[9px]'} flex items-center justify-between`}
      >
        <span className="truncate">{preset.code} · {preset.theme.h1Font}</span>
        <span className="tabular-nums shrink-0">{cols}-Col · {design.cardAspect}</span>
      </div>
    </div>
  );
}

export function FrontPageTheme500Tab({
  settings,
  setSettings,
  saving,
  onSaveSettings,
  onFeedback,
}: FrontPageTheme500TabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [industryFilter, setIndustryFilter] = useState<string>('all');
  const [platformFilter, setPlatformFilter] = useState<PlatformInspirationFamilyKey>('all');
  const [architectureFilter, setArchitectureFilter] = useState<string>('all');
  const [toneFilter, setToneFilter] = useState<'all' | 'light' | 'dark'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [applyIdentityOnSelect, setApplyIdentityOnSelect] = useState(false);

  const [previewTheme, setPreviewTheme] = useState<FrontPageTheme500Preset | null>(null);
  const [previewSlideIdx, setPreviewSlideIdx] = useState(0);

  const activeTheme: ThemeTypographyAndColorConfig = {
    ...DEFAULT_THEME_CONFIG,
    ...(settings.theme || {}),
  };

  const activePreset = useMemo(
    () => getFrontPageTheme500(settings.storeThemePresetId),
    [settings.storeThemePresetId],
  );

  const currentDesign: FrontPageDesignConfig = {
    ...DEFAULT_FRONT_PAGE_DESIGN,
    ...(settings.frontPageDesign || {}),
  };

  const filteredThemes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FRONT_PAGE_THEMES_500.filter((t) => {
      if (industryFilter !== 'all' && t.industry !== industryFilter) return false;
      if (platformFilter !== 'all' && t.platformFamily !== platformFilter) return false;
      if (
        architectureFilter !== 'all' &&
        t.frontPageDesign.heroLayoutMode !== architectureFilter
      ) {
        return false;
      }
      if (toneFilter === 'dark' && !t.isDark) return false;
      if (toneFilter === 'light' && t.isDark) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.industryLabel.toLowerCase().includes(q) ||
        t.platformLabel.toLowerCase().includes(q) ||
        t.inspirationNote.toLowerCase().includes(q) ||
        t.variantName.toLowerCase().includes(q) ||
        t.sampleStoreName.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, industryFilter, platformFilter, architectureFilter, toneFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredThemes.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedThemes = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredThemes.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredThemes, safePage]);

  const applyFrontPageTheme = (presetId: number, forceResetOverrides = false) => {
    const preset = getFrontPageTheme500(presetId);
    const keepOverrides =
      !forceResetOverrides && activeTheme.lockOverridesOnThemeShift !== false;
    const existingLocked = Array.isArray(activeTheme.overriddenFields)
      ? activeTheme.overriddenFields
      : [];
    const detectedCustomKeys = keepOverrides
      ? THEME_COLOR_OVERRIDE_KEYS.filter(
          (k) => existingLocked.includes(k) || isThemeFieldOverridden(activeTheme, k),
        )
      : [];

    const mergedTheme: ThemeTypographyAndColorConfig = {
      ...DEFAULT_THEME_CONFIG,
      ...preset.theme,
      lockOverridesOnThemeShift: activeTheme.lockOverridesOnThemeShift !== false,
      overrideAllColors: keepOverrides ? Boolean(activeTheme.overrideAllColors) : false,
      overriddenFields: keepOverrides ? Array.from(new Set(detectedCustomKeys)) : [],
    };
    if (keepOverrides) {
      const keysToKeep = activeTheme.overrideAllColors
        ? THEME_COLOR_OVERRIDE_KEYS
        : detectedCustomKeys;
      for (const k of keysToKeep) {
        const key = k as keyof ThemeTypographyAndColorConfig;
        const val = activeTheme[key];
        if (typeof val === 'string' && val.trim()) {
          (mergedTheme as unknown as Record<string, unknown>)[key] = val;
        }
      }
    }

    const nextSettings: StoreSettings = {
      ...settings,
      storeThemePresetId: preset.id,
      frontPageDesign: {...preset.frontPageDesign},
      headerPreset: preset.headerPreset,
      menuStyleId: preset.menuStyleId,
      sideMenuStyleId: preset.sideMenuStyleId,
      buttonStyleId: preset.buttonStyleId,
      productPageStyleId: preset.productPageStyleId,
      productReviewStyleId: preset.productReviewStyleId,
      productDescriptionStyleId: preset.productDescriptionStyleId,
      categoryPageStyleId: preset.categoryPageStyleId,
      categoryPageConfig: {
        ...DEFAULT_CATEGORY_PAGE_CONFIG,
        ...(settings.categoryPageConfig || {}),
        mobileColumns: preset.frontPageDesign.mobileGridColumns === 2 ? 2 : 1,
        ...(forceResetOverrides ? {customColorsEnabled: false} : {}),
      },
      theme: mergedTheme,
      ...(forceResetOverrides
        ? {
            buttonColors: {
              ...DEFAULT_BUTTON_COLORS_CONFIG,
              customColorsEnabled: false,
            },
            productPageColors: {
              ...DEFAULT_PRODUCT_PAGE_COLORS_CONFIG,
              customColorsEnabled: false,
            },
          }
        : {}),
      ...(applyIdentityOnSelect
        ? {
            websiteName: preset.sampleStoreName,
            websiteTagline: preset.sampleTagline,
          }
        : {}),
      homepage: {
        ...settings.homepage,
        ...(applyIdentityOnSelect
          ? {
              brandLogoPreset: preset.brandLogoPreset,
              topHeader: {
                ...DEFAULT_TOP_HEADER_CMS,
                ...(settings.homepage.topHeader || {}),
                announcementHighlight: preset.sampleAnnouncement,
              },
            }
          : {}),
        footer: {
          ...DEFAULT_FOOTER_BUILDER,
          ...(settings.homepage.footer || {}),
          styleId: preset.footerStyleId,
          ...(forceResetOverrides ? {customColorsEnabled: false} : {}),
        },
        googleReviews: {
          enabled: settings.homepage.googleReviews?.enabled ?? true,
          businessName:
            settings.homepage.googleReviews?.businessName ||
            settings.websiteName ||
            'Store Reviews',
          rating: settings.homepage.googleReviews?.rating ?? 4.9,
          totalReviews: settings.homepage.googleReviews?.totalReviews ?? 120,
          googleProfileUrl: settings.homepage.googleReviews?.googleProfileUrl || '',
          reviews: settings.homepage.googleReviews?.reviews || [],
          ...(settings.homepage.googleReviews || {}),
          styleId: preset.googleReviewStyleId,
        },
        testimonialConfig: {
          ...(settings.homepage.testimonialConfig || {}),
          styleId: preset.testimonialStyleId,
        },
      },
    };

    setSettings(nextSettings);
    onFeedback(
      forceResetOverrides
        ? `Applied ${preset.code} (${preset.industryLabel} · ${preset.variantName}) with all colors & layout reset cleanly. Click "Save Front Page Theme" to publish.`
        : `Applied ${preset.code} (${preset.industryLabel} · ${preset.variantName}) front-page architecture! Locked custom colors remained protected.`,
    );
  };

  const applyOffWhiteEmeraldGold = () => {
    const keys = Object.keys(OFFWHITE_EMERALD_GOLD_THEME_PRESET);
    const existingLocked = Array.isArray(activeTheme.overriddenFields)
      ? activeTheme.overriddenFields
      : [];
    setSettings({
      ...settings,
      theme: {
        ...activeTheme,
        ...OFFWHITE_EMERALD_GOLD_THEME_PRESET,
        overriddenFields: Array.from(new Set([...existingLocked, ...keys])),
      },
      buttonColors: {...OFFWHITE_EMERALD_GOLD_BUTTON_COLORS},
      productPageColors: {...OFFWHITE_EMERALD_GOLD_PDP_COLORS},
      homepage: {
        ...settings.homepage,
        footer: {
          ...DEFAULT_FOOTER_BUILDER,
          ...(settings.homepage.footer || {}),
          customColorsEnabled: true,
          ...OFFWHITE_EMERALD_GOLD_FOOTER_COLORS,
        },
      },
    });
    onFeedback(
      'Applied Off-White BG · Deep Emerald Green Text · Soft Gold Buttons across Header, Footer, Categories & Product Pages.',
    );
  };

  const updateFrontPageDesign = (patch: Partial<FrontPageDesignConfig>) => {
    setSettings({
      ...settings,
      frontPageDesign: {
        ...currentDesign,
        ...patch,
      },
    });
  };

  const demoGallery9 = useMemo(
    () => (previewTheme ? getThemeDemoGallery9(previewTheme) : []),
    [previewTheme],
  );
  const focusedDemoSlide = demoGallery9[previewSlideIdx] || demoGallery9[0];

  return (
    <div className="space-y-6 text-xs">
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            Front Page Theme Studio (500 Complete Designs)
          </h1>
          <p className="text-sm text-[#6B5E52] mt-1">
            Switch between 500 full website architectures (25 Industries × 20 Designs including
            Jordan Athletic Split &amp; Famita Editorial Lookbook) and inspect 9 live demo screens
            before applying.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={applyOffWhiteEmeraldGold}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#DFC178] text-[#063B2B] border border-[#C8A85C] font-semibold cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Off-White · Emerald · Gold</span>
          </button>
          <button
            type="button"
            onClick={() => applyFrontPageTheme(activePreset.id, true)}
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
            <span>{saving ? 'Saving Theme...' : 'Save Front Page Theme'}</span>
          </button>
        </div>
      </div>

      {/* Active Theme & Live Front-Page Architecture Customizer */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono-tabular px-2.5 py-1 rounded bg-[#7A241D] text-white font-bold text-xs">
              {activePreset.code}
            </span>
            <div>
              <p className="font-display text-lg font-semibold text-[#1F1A16]">
                Active: {activePreset.industryLabel} — {activePreset.variantName}
              </p>
              <p className="text-[11px] text-[#6B5E52]">
                {activePreset.inspirationNote} · Hero: {currentDesign.heroLayoutMode.replace(/_/g, ' ')} · Grid:{' '}
                {currentDesign.gridColumnsDesktop} Desktop Cols · Aspect: {currentDesign.cardAspect} · Radius:{' '}
                {currentDesign.cardRadiusPx}px
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#FAF7F2] border border-[#E4D9C8] cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={applyIdentityOnSelect}
                onChange={(e) => setApplyIdentityOnSelect(e.target.checked)}
                className="accent-[#7A241D]"
              />
              <span>Also switch Store Name, Tagline &amp; Announcement on Apply</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setPreviewTheme(activePreset);
                setPreviewSlideIdx(0);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#FAF7F2] border border-[#CDBEAA] hover:border-[#7A241D] text-[#1F1A16] font-semibold cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#7A241D]" />
              <span>View Active 9 Demo Screens</span>
            </button>
          </div>
        </div>

        {/* Fine-tune active Front Page Layout Mechanics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
              Hero Layout Geometry
            </label>
            <select
              value={currentDesign.heroLayoutMode}
              onChange={(e) =>
                updateFrontPageDesign({
                  heroLayoutMode: e.target.value as FrontPageHeroLayoutMode,
                })
              }
              className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-medium"
            >
              {FRONT_PAGE_ARCHITECTURE_FILTERS.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
              Product Card Style
            </label>
            <select
              value={currentDesign.cardStyle || 'artisan_editorial'}
              onChange={(e) =>
                updateFrontPageDesign({
                  cardStyle: e.target.value as FrontPageCardStyleMode,
                })
              }
              className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-medium"
            >
              <option value="marketplace_dense">Amazon / Flipkart Marketplace Dense</option>
              <option value="fashion_lookbook">Myntra / Zara / Famita Lookbook</option>
              <option value="bento_minimal">Apple / WoodMart / IKEA Minimal</option>
              <option value="streetwear_drop">Jordan / Nike Bold Streetwear</option>
              <option value="value_social_card">Meesho / Decathlon Social Value</option>
              <option value="artisan_editorial">Tanishq / Etsy Artisan Heritage</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
              Category Navigation Rail
            </label>
            <select
              value={currentDesign.categoryNavMode || 'none'}
              onChange={(e) =>
                updateFrontPageDesign({
                  categoryNavMode: e.target.value as FrontPageCategoryNavMode,
                })
              }
              className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-medium"
            >
              <option value="none">Clean Standard Flow</option>
              <option value="circular_rail">Flipkart / JioMart Circular Bubbles</option>
              <option value="department_sidebar">Amazon / Porto Left Dept Tree</option>
              <option value="collection_tabs">WoodMart / Myntra Live Tabs</option>
              <option value="price_tiers">Meesho / Decathlon Budget Tiers</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
              Showcase Section Band
            </label>
            <select
              value={currentDesign.showcaseBandMode || 'none'}
              onChange={(e) =>
                updateFrontPageDesign({
                  showcaseBandMode: e.target.value as FrontPageShowcaseBandMode,
                })
              }
              className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-medium"
            >
              <option value="none">Standard Category Grid</option>
              <option value="bento_5_tile">Apple / WoodMart 5-Tile Bento</option>
              <option value="deals_carousel_strip">Flipkart / Amazon Deals Shelf</option>
              <option value="shop_the_look_pair">Myntra / Zara Shop-the-Look Split</option>
              <option value="editorial_3_pillar">Famita / Etsy 3-Pillar Mosaic</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
              Product Card Aspect
            </label>
            <select
              value={currentDesign.cardAspect}
              onChange={(e) =>
                updateFrontPageDesign({
                  cardAspect: e.target.value as FrontPageDesignConfig['cardAspect'],
                })
              }
              className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-medium"
            >
              <option value="4/3">4/3 Wide Split</option>
              <option value="3/4">3/4 Editorial Fashion</option>
              <option value="4/5">4/5 Tall Boutique</option>
              <option value="1/1">1/1 Square Marketplace</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
              Desktop Grid Columns
            </label>
            <select
              value={String(currentDesign.gridColumnsDesktop)}
              onChange={(e) => {
                const n = Number(e.target.value);
                updateFrontPageDesign({
                  gridColumnsDesktop: n === 2 ? 2 : n === 5 ? 5 : n === 4 ? 4 : 3,
                });
              }}
              className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-medium"
            >
              <option value="2">2 Columns (Zara Gallery)</option>
              <option value="3">3 Columns (Boutique)</option>
              <option value="4">4 Columns (Flagship)</option>
              <option value="5">5 Columns (Amazon Dense)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
              Mobile Grid Columns
            </label>
            <select
              value={String(currentDesign.mobileGridColumns || 1)}
              onChange={(e) =>
                updateFrontPageDesign({
                  mobileGridColumns: e.target.value === '2' ? 2 : 1,
                })
              }
              className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-medium"
            >
              <option value="1">1 Column (Full Mobile Card)</option>
              <option value="2">2 Columns (Compact Marketplace)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
              Card Corner Radius (px)
            </label>
            <input
              type="number"
              min={0}
              max={32}
              value={currentDesign.cardRadiusPx}
              onChange={(e) =>
                updateFrontPageDesign({
                  cardRadiusPx: Math.max(0, Math.min(32, Number(e.target.value || 0))),
                })
              }
              className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
              Surface Elevation
            </label>
            <select
              value={currentDesign.surfaceElevation}
              onChange={(e) =>
                updateFrontPageDesign({
                  surfaceElevation: e.target.value as FrontPageDesignConfig['surfaceElevation'],
                })
              }
              className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-medium"
            >
              <option value="flat_hairline">Flat Crisp Hairline</option>
              <option value="soft_shadow">Soft Editorial Shadow</option>
              <option value="bold_border">Bold Streetwear Border</option>
            </select>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {PLATFORM_INSPIRATION_FILTERS.map((pf) => {
            const active = platformFilter === pf.key;
            return (
              <button
                key={pf.key}
                type="button"
                onClick={() => {
                  setPlatformFilter(pf.key);
                  if (pf.key === 'all') {
                    setIndustryFilter('all');
                    setArchitectureFilter('all');
                  }
                  setCurrentPage(1);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md font-semibold border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#7A241D] text-white border-[#7A241D]'
                    : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8] hover:border-[#7A241D]'
                }`}
              >
                {pf.key === 'jordan_nike' && <Sparkles className="w-3 h-3" />}
                {pf.key === 'apple_bento' && <LayoutGrid className="w-3 h-3" />}
                <span>{pf.label}</span>
              </button>
            );
          })}

          <div className="inline-flex rounded-md border border-[#E4D9C8] overflow-hidden ml-auto">
            {(['all', 'light', 'dark'] as const).map((tMode) => (
              <button
                key={tMode}
                type="button"
                onClick={() => {
                  setToneFilter(tMode);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 font-semibold capitalize cursor-pointer ${
                  toneFilter === tMode
                    ? 'bg-[#7A241D] text-white'
                    : 'bg-[#FAF7F2] text-[#4A3F35] hover:bg-white'
                }`}
              >
                {tMode === 'all' ? 'Light & Dark' : `${tMode} Only`}
              </button>
            ))}
          </div>
        </div>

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
              placeholder="Search Amazon, Flipkart, Myntra, Meesho, Zara, WoodMart, Flatsome, FP-001..."
              className="w-full pl-9 pr-3 py-2 border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={industryFilter}
              onChange={(e) => {
                setIndustryFilter(e.target.value as FrontPageIndustry25Key | 'all');
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded-md bg-[#FAF7F2] font-medium"
            >
              <option value="all">All 25 Store Industries (500 Themes)</option>
              {FRONT_PAGE_INDUSTRY_FILTERS_25.map((ind) => (
                <option key={ind.key} value={ind.key}>
                  {ind.label} (20 Designs)
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={architectureFilter}
              onChange={(e) => {
                setArchitectureFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded-md bg-[#FAF7F2] font-medium"
            >
              <option value="all">All 7 Hero Geometries</option>
              {FRONT_PAGE_ARCHITECTURE_FILTERS.map((arch) => (
                <option key={arch.key} value={arch.key}>
                  {arch.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Pagination Summary Top */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B5E52] pt-1">
          <span>
            Showing <strong className="text-[#1F1A16]">{pagedThemes.length}</strong> of{' '}
            <strong className="text-[#1F1A16]">{filteredThemes.length}</strong> matching designs (Total 500 Themes · Each includes 9 Demo Screens)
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

      {/* Themes Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {pagedThemes.map((preset) => {
          const isActive = Number(settings.storeThemePresetId || 191) === preset.id;
          const heroSlide = getThemeDemoGallery9(preset)[0];
          return (
            <div
              key={preset.id}
              className={`rounded-xl border overflow-hidden bg-white flex flex-col transition-all ${
                isActive
                  ? 'border-[#7A241D] ring-2 ring-[#7A241D]/25 shadow-sm'
                  : 'border-[#E4D9C8] hover:border-[#B58938]'
              }`}
            >
              {/* Compact Architectural Miniature Wireframe */}
              <div className="h-44 p-2.5 bg-[#F3ECE1]/60 border-b border-[#EFE6D8] relative">
                <DemoScreenMockup preset={preset} slide={heroSlide} compact />
                <div className="absolute top-3.5 right-3.5 flex items-center gap-1">
                  <span className="font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/75 text-white">
                    {preset.code}
                  </span>
                </div>
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7A241D] truncate">
                      {preset.variantName}
                    </span>
                    {isActive && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#2E6F40] shrink-0">
                        <Check className="w-3 h-3" />
                        <span>Active</span>
                      </span>
                    )}
                  </div>
                  <p className="font-display text-base font-semibold text-[#1F1A16] leading-snug line-clamp-1">
                    {preset.industryLabel}
                  </p>
                  <p className="text-[11px] text-[#6B5E52] line-clamp-1">
                    {preset.platformLabel} · {preset.frontPageDesign.gridColumnsDesktop}-Col ·{' '}
                    {preset.frontPageDesign.cardAspect} · {preset.frontPageDesign.cardRadiusPx}px
                  </p>

                  {/* Palette Swatches */}
                  <div className="flex items-center gap-1.5 pt-1">
                    <span
                      className="w-4 h-4 rounded border border-black/15"
                      style={{backgroundColor: preset.theme.pageBgColor}}
                      title="Page Background"
                    />
                    <span
                      className="w-4 h-4 rounded border border-black/15"
                      style={{backgroundColor: preset.theme.headerBgColor}}
                      title="Header Background"
                    />
                    <span
                      className="w-4 h-4 rounded border border-black/15"
                      style={{backgroundColor: preset.theme.primaryAccentColor}}
                      title="Primary Accent"
                    />
                    <span
                      className="w-4 h-4 rounded border border-black/15"
                      style={{backgroundColor: preset.theme.footerBgColor}}
                      title="Footer Background"
                    />
                    <span className="ml-auto text-[10px] text-[#6B5E52] truncate max-w-[100px]">
                      {preset.theme.h1Font}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewTheme(preset);
                      setPreviewSlideIdx(0);
                    }}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-md border border-[#CDBEAA] bg-[#FAF7F2] hover:bg-white text-[#1F1A16] font-semibold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#7A241D]" />
                    <span>9 Demos</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyFrontPageTheme(preset.id)}
                    className={`px-2.5 py-2 rounded-md font-semibold cursor-pointer ${
                      isActive
                        ? 'bg-[#2E6F40] text-white'
                        : 'bg-[#7A241D] hover:bg-[#621B15] text-white'
                    }`}
                  >
                    {isActive ? 'Selected' : 'Apply Theme'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 border border-[#E4D9C8] rounded bg-white disabled:opacity-40 font-semibold cursor-pointer"
          >
            Previous Page
          </button>
          <span className="font-mono-tabular px-3 py-1.5 text-xs font-semibold text-[#1F1A16]">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1.5 border border-[#E4D9C8] rounded bg-white disabled:opacity-40 font-semibold cursor-pointer"
          >
            Next Page
          </button>
        </div>
      )}

      {/* 9 Demo Screens Lightbox Modal */}
      {previewTheme &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label={`${previewTheme.code} 9 Demo Screens Preview`}
          >
            <div className="bg-[#FAF7F2] border border-[#DFC99B] rounded-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
              {/* Modal Top Bar */}
              <div className="px-5 py-4 bg-white border-b border-[#E4D9C8] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular px-2 py-0.5 rounded bg-[#7A241D] text-white text-xs font-bold">
                      {previewTheme.code}
                    </span>
                    <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1F1A16]">
                      {previewTheme.industryLabel} — {previewTheme.variantName}
                    </h2>
                  </div>
                  <p className="text-xs text-[#6B5E52] mt-0.5">
                    {previewTheme.inspirationNote} · Inspecting 9 full storefront demo screens before applying
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      applyFrontPageTheme(previewTheme.id, true);
                      setPreviewTheme(null);
                    }}
                    className="px-3 py-2 rounded-md border border-[#CDBEAA] bg-[#FAF7F2] hover:bg-white text-[#7A241D] text-xs font-semibold cursor-pointer"
                  >
                    Apply &amp; Reset Custom Colors
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      applyFrontPageTheme(previewTheme.id, false);
                      setPreviewTheme(null);
                    }}
                    className="px-4 py-2 rounded-md bg-[#7A241D] hover:bg-[#621B15] text-white text-xs font-semibold cursor-pointer"
                  >
                    Apply This Complete Theme
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTheme(null)}
                    aria-label="Close theme demo modal"
                    className="p-2 rounded-md border border-[#E4D9C8] bg-white hover:bg-[#FAF7F2] text-[#1F1A16] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Modal Body: Large Focused Screen + 9 Demo Grid */}
              <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
                {focusedDemoSlide && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    <div className="lg:col-span-8 h-72 sm:h-96">
                      <DemoScreenMockup preset={previewTheme} slide={focusedDemoSlide} />
                    </div>
                    <div className="lg:col-span-4 bg-white border border-[#E4D9C8] rounded-xl p-4 flex flex-col justify-between gap-4">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-[#7A241D]">
                          <span className="inline-flex items-center gap-1">
                            {focusedDemoSlide.screenType === 'mobile' ? (
                              <Smartphone className="w-3.5 h-3.5" />
                            ) : (
                              <Monitor className="w-3.5 h-3.5" />
                            )}
                            <span>Screen {focusedDemoSlide.screenNumber} of 9</span>
                          </span>
                          <span>{previewTheme.isDark ? 'Dark Theme' : 'Light Theme'}</span>
                        </div>
                        <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
                          {focusedDemoSlide.title}
                        </h3>
                        <p className="text-xs text-[#6B5E52] leading-relaxed">
                          {focusedDemoSlide.subtitle}
                        </p>

                        <div className="pt-2 border-t border-[#F3ECE1] grid grid-cols-2 gap-2 text-[11px]">
                          <div>
                            <span className="block text-[#6B5E52]">Hero Geometry</span>
                            <strong className="text-[#1F1A16]">
                              {previewTheme.frontPageDesign.heroLayoutMode.replace(/_/g, ' ')}
                            </strong>
                          </div>
                          <div>
                            <span className="block text-[#6B5E52]">Desktop Catalog</span>
                            <strong className="text-[#1F1A16]">
                              {previewTheme.frontPageDesign.gridColumnsDesktop} Columns ·{' '}
                              {previewTheme.frontPageDesign.cardAspect}
                            </strong>
                          </div>
                          <div>
                            <span className="block text-[#6B5E52]">Display Font</span>
                            <strong className="text-[#1F1A16]">{previewTheme.theme.h1Font}</strong>
                          </div>
                          <div>
                            <span className="block text-[#6B5E52]">Included Presets</span>
                            <strong className="text-[#1F1A16]">
                              Btn #{previewTheme.buttonStyleId} · PDP #{previewTheme.productPageStyleId}
                            </strong>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F3ECE1]">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewSlideIdx((i) => (i - 1 + demoGallery9.length) % demoGallery9.length)
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[#E4D9C8] bg-[#FAF7F2] hover:bg-white font-semibold cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>Prev Screen</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewSlideIdx((i) => (i + 1) % demoGallery9.length)
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[#E4D9C8] bg-[#FAF7F2] hover:bg-white font-semibold cursor-pointer"
                        >
                          <span>Next Screen</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* All 9 Demo Screens Thumbnails Strip */}
                <div>
                  <p className="text-xs font-semibold text-[#4A3F35] mb-2.5">
                    All 9 Interactive Demo Screens for {previewTheme.code} (Click any screen to enlarge):
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 gap-3">
                    {demoGallery9.map((sl, idx) => {
                      const activeSlide = idx === previewSlideIdx;
                      return (
                        <button
                          key={sl.id}
                          type="button"
                          onClick={() => setPreviewSlideIdx(idx)}
                          className={`text-left rounded-xl border p-2.5 bg-white transition-all cursor-pointer flex flex-col gap-2 ${
                            activeSlide
                              ? 'border-[#7A241D] ring-2 ring-[#7A241D]/25'
                              : 'border-[#E4D9C8] hover:border-[#B58938]'
                          }`}
                        >
                          <div className="h-36 w-full pointer-events-none">
                            <DemoScreenMockup preset={previewTheme} slide={sl} compact />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-[#1F1A16] truncate">
                              {sl.title}
                            </p>
                            <p className="text-[10px] text-[#6B5E52] truncate">{sl.subtitle}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
