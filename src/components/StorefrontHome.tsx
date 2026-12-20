import {
  ArrowRight,
  Award,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Gift,
  Pause,
  Play,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Truck,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {
  DEFAULT_STOREFRONT_SHIPPING_DISPLAY,
  formatCurrency,
  getDiscountPercent,
  slugify,
  type BannerBlock,
  type CategoryBannerRow,
  type CategoryHighlight,
  type CurrencyCode,
  type FrontPageDesignConfig,
  type GoogleReviewItem,
  type HomepageContent,
  type HomepageSectionItem,
  type Product,
  type StorefrontShippingDisplayConfig,
  type SummerBannerSlide,
  type TestimonialItem,
} from '../lib/storeTypes.ts';
import {getGoogleReviewStylePreset, getTestimonialStylePreset} from '../lib/designPresets.ts';
import {
  buildEffectiveHomepageSections,
  getEffectiveAllOfferingsRows,
} from '../lib/themeAndBuilder.ts';
import {BannerMedia} from './BannerMedia.tsx';
import {CountdownTimer} from './CountdownTimer.tsx';
import {ProductImageFrame} from './ProductImageFrame.tsx';
import {ResilientImage} from './ResilientImage.tsx';
import {ElementorSectionRenderer} from './RichContentAndElementor.tsx';
import {SacredShowcaseHeader} from './SacredArt.tsx';

interface StorefrontHomeProps {
  products: Product[];
  homepage: HomepageContent;
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  multiSellerEnabled?: boolean;
  globalShowAddToCart?: boolean;
  globalShowBuyNow?: boolean;
  frontPageDesign?: FrontPageDesignConfig;
  storefrontShipping?: StorefrontShippingDisplayConfig;
  onSelectProduct: (slug: string) => void;
  onSelectCategory: (slug: string) => void;
  onQuickAdd: (product: Product) => void;
  onBuyNow?: (product: Product) => void;
  onOpenAbout: () => void;
}

function useResponsiveVisibleCount(): number {
  const [visibleCount, setVisibleCount] = useState<number>(() => {
    if (typeof window === 'undefined') return 3;
    if (window.innerWidth < 768) return 1;
    if (window.innerWidth < 1024) return 2;
    return 3;
  });

  useEffect(() => {
    function handleResize() {
      if (window.innerWidth < 768) setVisibleCount(1);
      else if (window.innerWidth < 1024) setVisibleCount(2);
      else setVisibleCount(3);
    }
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return visibleCount;
}

interface SlidingCarouselProps<T> {
  items: T[];
  label: string;
  intervalMs?: number;
  renderCard: (item: T, idx: number) => ReactNode;
}

function SlidingCarousel<T>({
  items,
  label,
  intervalMs = 4200,
  renderCard,
}: SlidingCarouselProps<T>) {
  const visibleCount = useResponsiveVisibleCount();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const trackItems =
    items.length > 1 && items.length <= visibleCount ? [...items, ...items] : items;
  const maxIndex = Math.max(0, trackItems.length - visibleCount);

  useEffect(() => {
    setActiveIndex((curr) => (curr > maxIndex ? 0 : curr));
  }, [maxIndex]);

  useEffect(() => {
    if (paused || trackItems.length <= 1 || maxIndex === 0) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [paused, trackItems.length, maxIndex, intervalMs]);

  function handlePrev() {
    if (maxIndex === 0) return;
    setActiveIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  }

  function handleNext() {
    if (maxIndex === 0) return;
    setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  }

  if (items.length === 0) return null;

  return (
    <div
      className="space-y-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const deltaX = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(deltaX) > 40) {
          if (deltaX < 0) handleNext();
          else handlePrev();
        }
      }}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
    >
      <div className="overflow-hidden -mx-2.5">
        <div
          className="flex transition-transform duration-500 ease-out will-change-transform"
          style={{
            transform: `translate3d(-${(activeIndex * 100) / visibleCount}%, 0, 0)`,
          }}
        >
          {trackItems.map((item, idx) => (
            <div
              key={`slide-${idx}`}
              className="px-2.5 shrink-0 flex"
              style={{flex: `0 0 ${100 / visibleCount}%`}}
            >
              <div className="w-full flex">{renderCard(item, idx)}</div>
            </div>
          ))}
        </div>
      </div>

      {maxIndex > 0 && (
        <div className="flex items-center justify-between gap-4 pt-1">
          <div className="flex items-center gap-1.5" role="tablist" aria-label={`${label} slides`}>
            {Array.from({length: maxIndex + 1}).map((_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={activeIndex === i}
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => setActiveIndex(i)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  activeIndex === i
                    ? 'w-6 bg-[#7A241D]'
                    : 'w-2 bg-[#D7C7B2] hover:bg-[#B58938]'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? `Resume ${label} slider` : `Pause ${label} slider`}
              className="w-8 h-8 rounded-md border border-[#E4D9C8] bg-[#FAF7F2] hover:bg-[#F3ECE1] text-[#6B5E52] inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handlePrev}
              aria-label={`Previous ${label}`}
              className="w-8 h-8 rounded-md border border-[#E4D9C8] bg-[#FAF7F2] hover:bg-[#F3ECE1] text-[#1F1A16] inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label={`Next ${label}`}
              className="w-8 h-8 rounded-md border border-[#E4D9C8] bg-[#FAF7F2] hover:bg-[#F3ECE1] text-[#1F1A16] inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function StorefrontHome({
  products,
  homepage,
  currency,
  rates,
  multiSellerEnabled = false,
  globalShowAddToCart = true,
  globalShowBuyNow = true,
  frontPageDesign,
  storefrontShipping,
  onSelectProduct,
  onSelectCategory,
  onQuickAdd,
  onBuyNow,
  onOpenAbout,
}: StorefrontHomeProps) {
  const shippingDisplay: StorefrontShippingDisplayConfig = {
    ...DEFAULT_STOREFRONT_SHIPPING_DISPLAY,
    ...(storefrontShipping || {}),
  };

  const cardAspectCls =
    frontPageDesign?.cardAspect === '3/4'
      ? 'aspect-[3/4]'
      : frontPageDesign?.cardAspect === '4/5'
        ? 'aspect-[4/5]'
        : frontPageDesign?.cardAspect === '1/1'
          ? 'aspect-square'
          : 'aspect-[4/3]';

  const desktopCols = frontPageDesign?.gridColumnsDesktop || 3;
  const mobileCols = frontPageDesign?.mobileGridColumns === 2 ? 2 : 1;
  const mobileGridCls = mobileCols === 2 ? 'grid-cols-2' : 'grid-cols-1';
  const desktopGridCls =
    desktopCols === 2
      ? 'lg:grid-cols-2'
      : desktopCols === 5
        ? 'lg:grid-cols-5'
        : desktopCols === 4
          ? 'lg:grid-cols-4'
          : 'lg:grid-cols-3';

  const cardElevationCls =
    frontPageDesign?.surfaceElevation === 'bold_border'
      ? 'border-2 shadow-none'
      : frontPageDesign?.surfaceElevation === 'soft_shadow'
        ? 'border shadow-sm'
        : 'border shadow-none';

  const cardStyleMode = frontPageDesign?.cardStyle || 'artisan_editorial';
  const categoryNavMode = frontPageDesign?.categoryNavMode || 'none';
  const showcaseBandMode = frontPageDesign?.showcaseBandMode || 'none';
  const isHeritageVault =
    !frontPageDesign?.architecture || frontPageDesign.architecture === 'tanishq_atelier_vault';
  const dynamicRadiusStyle = {borderRadius: `${frontPageDesign?.cardRadiusPx ?? 12}px`};

  const {
    summerBanner,
    categories,
    storyBanner,
    testimonials,
    googleReviews,
    pageCountdown,
    layoutSpacing,
  } = homepage;

  const pageWrapClass =
    'w-full px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto';

  const heroSlides: SummerBannerSlide[] = useMemo(() => {
    if (
      summerBanner.sliderEnabled &&
      Array.isArray(summerBanner.slides) &&
      summerBanner.slides.length > 0
    ) {
      return summerBanner.slides;
    }
    return [
      {
        id: 'hero-primary',
        eyebrow: summerBanner.eyebrow,
        title: summerBanner.title,
        subtitle: summerBanner.subtitle,
        ctaLabel: summerBanner.ctaLabel,
        targetCategory: summerBanner.targetCategory,
        mediaType: summerBanner.mediaType,
        imageUrl: summerBanner.imageUrl,
        videoUrl: summerBanner.videoUrl,
      },
    ];
  }, [summerBanner]);

  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [activeCollectionTab, setActiveCollectionTab] = useState<string>('all');
  const [priceTierFilter, setPriceTierFilter] = useState<
    'all' | 'under_999' | 'under_1999' | 'premium'
  >('all');

  const safeHeroIdx = heroSlideIdx >= heroSlides.length ? 0 : heroSlideIdx;
  const autoplayMs = Math.max(0, Number(summerBanner.sliderAutoplaySeconds ?? 5)) * 1000;

  useEffect(() => {
    if (heroSlides.length <= 1 || autoplayMs <= 0 || heroPaused) return;
    const timer = window.setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, autoplayMs);
    return () => window.clearInterval(timer);
  }, [heroSlides.length, autoplayMs, heroPaused]);

  const effectiveSections = useMemo(
    () => buildEffectiveHomepageSections(homepage),
    [homepage],
  );

  const showHomeHeroCountdown = Boolean(
    pageCountdown?.enabled &&
      (!pageCountdown.pages ||
        pageCountdown.pages.length === 0 ||
        pageCountdown.pages.includes('home')),
  );

  function navigateBannerTarget(targetCategory: string) {
    const clean = (targetCategory || 'All').trim();
    if (!clean || clean.toLowerCase() === 'all') {
      onSelectCategory('all');
      return;
    }
    const matched = categories.find(
      (c) =>
        c.name.toLowerCase() === clean.toLowerCase() ||
        c.slug.toLowerCase() === clean.toLowerCase(),
    );
    onSelectCategory(matched ? matched.slug : slugify(clean));
  }

  function renderCardCtaGroup(product: Product, fullWidthSplit = false) {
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
          className={`store-secondary-btn px-3 py-2 text-xs font-semibold border rounded-md transition-colors text-center leading-tight cursor-pointer ${
            fullWidthSplit ? 'w-full' : ''
          }`}
        >
          View Details
        </button>
      );
    }

    return (
      <div
        className={
          fullWidthSplit
            ? 'flex flex-wrap gap-1.5 w-full'
            : 'flex flex-wrap items-center justify-end gap-1.5'
        }
      >
        {showAdd && (
          <button
            type="button"
            onClick={() => onQuickAdd(product)}
            disabled={unavailable}
            className={`store-btn-primary store-btn-add-to-cart px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs disabled:opacity-50 transition-all text-center leading-tight cursor-pointer ${
              fullWidthSplit ? 'flex-1 min-w-[92px]' : ''
            }`}
          >
            {product.stock > (product.outOfStockThreshold ?? 0)
              ? 'Add to Bag'
              : product.backorderMode === 'allow'
                ? 'Backorder'
                : 'Out of Stock'}
          </button>
        )}
        {showBuy && onBuyNow && (!showAdd || product.productType !== 'external') && !unavailable && (
          <button
            type="button"
            onClick={() => onBuyNow(product)}
            className={`store-btn-buy-now px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs font-semibold rounded-md transition-colors text-center leading-tight cursor-pointer ${
              showAdd ? 'store-secondary-btn border' : 'store-btn-primary'
            } ${fullWidthSplit ? 'flex-1 min-w-[84px]' : ''}`}
          >
            Buy Now
          </button>
        )}
      </div>
    );
  }

  function renderProductCard(product: Product) {
    const discount = getDiscountPercent(product.regularPrice, product.salePrice);

    // 1) Fashion Lookbook Card (Myntra / Famita / Zara / Nykaa)
    if (cardStyleMode === 'fashion_lookbook') {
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
      return (
        <article
          key={product.id}
          style={{
            ...dynamicRadiusStyle,
            backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
            borderColor: 'var(--theme-border-color, #E4D9C8)',
          }}
          className={`fp-product-card group ${cardElevationCls} overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md`}
        >
          <div
            style={{borderColor: 'var(--theme-border-color, #E4D9C8)'}}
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
              imgClassName="transition-transform duration-500 group-hover:scale-[1.03]"
              className="w-full cursor-pointer"
            />
            {showAdd && (
              <div className="hidden md:flex absolute inset-x-3 bottom-3 z-20 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 gap-1.5">
                <button
                  type="button"
                  disabled={unavailable}
                  onClick={() => onQuickAdd(product)}
                  className="store-btn-primary store-btn-add-to-cart flex-1 py-2 text-xs font-semibold shadow-md cursor-pointer disabled:opacity-50"
                >
                  {unavailable ? 'Out of Stock' : 'Quick Add to Bag'}
                </button>
              </div>
            )}
          </div>

          <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2">
            <div>
              <div className="store-product-category flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.08em] mb-1">
                <span className="truncate font-semibold">{product.category}</span>
                {product.badge && (
                  <span className="store-product-badge shrink-0 font-semibold">{product.badge}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onSelectProduct(product.slug)}
                className="store-product-title text-left font-display text-base sm:text-lg font-semibold leading-snug line-clamp-1 cursor-pointer"
              >
                {product.name}
              </button>
              {multiSellerEnabled && product.vendorName && (
                <p className="store-hyperlink text-[11px] font-medium mt-0.5 truncate">
                  {product.vendorName}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-baseline gap-1.5 tabular-nums flex-wrap">
                <span className="store-product-price text-sm sm:text-base font-bold">
                  {formatCurrency(product.salePrice, currency, rates)}
                </span>
                {product.regularPrice > product.salePrice && (
                  <span className="store-product-regular-price text-xs line-through">
                    {formatCurrency(product.regularPrice, currency, rates)}
                  </span>
                )}
                {discount > 0 && (
                  <span className="store-product-discount text-xs font-semibold">
                    ({discount}% off)
                  </span>
                )}
              </div>
              <div className="md:hidden flex flex-wrap items-center gap-1.5 w-full pt-1">
                {showAdd && (
                  <button
                    type="button"
                    disabled={unavailable}
                    onClick={() => onQuickAdd(product)}
                    className="store-btn-primary store-btn-add-to-cart flex-1 min-w-[78px] px-2 py-1.5 text-[11px] font-semibold text-center leading-tight cursor-pointer disabled:opacity-50"
                  >
                    {unavailable ? 'Sold Out' : 'Add'}
                  </button>
                )}
                {showBuy && onBuyNow && !unavailable && (
                  <button
                    type="button"
                    onClick={() => onBuyNow(product)}
                    className="store-btn-buy-now store-secondary-btn border flex-1 min-w-[72px] px-2 py-1.5 text-[11px] font-semibold rounded text-center leading-tight cursor-pointer"
                  >
                    Buy
                  </button>
                )}
                {!showAdd && !showBuy && (
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product.slug)}
                    className="store-hyperlink text-xs font-semibold cursor-pointer"
                  >
                    Shop →
                  </button>
                )}
              </div>
            </div>
          </div>
        </article>
      );
    }

    // 2) Marketplace Dense Card (Amazon / Flipkart / Electro / Porto / JioMart)
    if (cardStyleMode === 'marketplace_dense') {
      const reviewScore = product.featured ? '4.9' : '4.7';
      return (
        <article
          key={product.id}
          style={{
            ...dynamicRadiusStyle,
            backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
            borderColor: 'var(--theme-border-color, #E4D9C8)',
          }}
          className={`fp-product-card group ${cardElevationCls} overflow-hidden flex flex-col transition-all duration-200 hover:shadow-md`}
        >
          <button
            type="button"
            onClick={() => onSelectProduct(product.slug)}
            style={{borderColor: 'var(--theme-border-color, #E4D9C8)'}}
            className={`store-fit-frame relative ${cardAspectCls} w-full p-2 border-b overflow-hidden cursor-pointer block text-left`}
          >
            <ResilientImage
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </button>

          <div className="p-3.5 flex-1 flex flex-col gap-1.5">
            <div className="store-product-category flex items-center gap-1.5 text-[11px] truncate">
              <span className="font-semibold truncate">{product.category}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{product.origin}</span>
            </div>

            <button
              type="button"
              onClick={() => onSelectProduct(product.slug)}
              className="store-product-title text-left text-sm sm:text-base font-semibold leading-snug line-clamp-2 cursor-pointer"
            >
              {product.name}
            </button>

            <div className="flex items-center gap-1.5 text-xs tabular-nums">
              <span className="inline-flex items-center gap-0.5 font-semibold text-[#D97706]">
                <Star className="w-3.5 h-3.5 fill-current" />
                {reviewScore}
              </span>
              <span className="store-product-excerpt opacity-75">· Verified Certified</span>
            </div>

            <div className="flex items-baseline gap-2 tabular-nums flex-wrap pt-0.5">
              <span className="store-product-price text-base sm:text-lg font-bold">
                {formatCurrency(product.salePrice, currency, rates)}
              </span>
              {product.regularPrice > product.salePrice && (
                <span className="store-product-regular-price text-xs line-through">
                  {formatCurrency(product.regularPrice, currency, rates)}
                </span>
              )}
              {discount > 0 && (
                <span className="store-product-discount text-xs font-bold">{discount}% off</span>
              )}
            </div>

            <p className="store-product-excerpt text-[11px] opacity-80 truncate">
              {shippingDisplay.homeTrustShippingTitle}
            </p>

            <div className="mt-auto pt-2.5">{renderCardCtaGroup(product, true)}</div>
          </div>
        </article>
      );
    }

    // 3) Value Social Card (Meesho / Decathlon / Budget Mart)
    if (cardStyleMode === 'value_social_card') {
      return (
        <article
          key={product.id}
          style={{
            ...dynamicRadiusStyle,
            backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
            borderColor: 'var(--theme-border-color, #E4D9C8)',
          }}
          className={`fp-product-card group ${cardElevationCls} overflow-hidden flex flex-col transition-all duration-200 hover:shadow-md`}
        >
          <button
            type="button"
            onClick={() => onSelectProduct(product.slug)}
            style={{borderColor: 'var(--theme-border-color, #E4D9C8)'}}
            className={`store-fit-frame relative ${cardAspectCls} w-full p-2 border-b overflow-hidden cursor-pointer block text-left`}
          >
            <ResilientImage
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </button>

          <div className="p-3.5 flex-1 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => onSelectProduct(product.slug)}
              className="store-product-title text-left text-sm font-semibold leading-snug line-clamp-2 cursor-pointer"
            >
              {product.name}
            </button>

            <div className="flex items-baseline gap-2 tabular-nums flex-wrap">
              <span className="store-product-price text-lg font-extrabold">
                {formatCurrency(product.salePrice, currency, rates)}
              </span>
              {product.regularPrice > product.salePrice && (
                <span className="store-product-regular-price text-xs line-through">
                  {formatCurrency(product.regularPrice, currency, rates)}
                </span>
              )}
              {discount > 0 && (
                <span className="store-product-discount text-xs font-bold">{discount}% Off</span>
              )}
            </div>

            <div className="store-product-excerpt text-[11px] flex items-center gap-1.5">
              <Truck className="w-3 h-3 shrink-0" />
              <span className="truncate">Free Delivery &amp; COD Eligible</span>
            </div>

            <div className="mt-auto pt-2.5">{renderCardCtaGroup(product, true)}</div>
          </div>
        </article>
      );
    }

    // 4) Streetwear Drop Card (Jordan / Nike / XStore Dark Flagship)
    if (cardStyleMode === 'streetwear_drop') {
      return (
        <article
          key={product.id}
          style={{
            ...dynamicRadiusStyle,
            backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
            borderColor: 'var(--theme-border-color, #1F1A16)',
          }}
          className={`fp-product-card group ${cardElevationCls} overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5`}
        >
          <button
            type="button"
            onClick={() => onSelectProduct(product.slug)}
            className={`relative ${cardAspectCls} w-full bg-[#111111] p-2 overflow-hidden cursor-pointer block text-left`}
          >
            <ResilientImage
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </button>

          <div className="p-4 flex-1 flex flex-col gap-2">
            <div className="store-product-category flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-[0.12em]">
              <span className="truncate">{product.category}</span>
              {product.badge && <span className="store-product-badge shrink-0">{product.badge}</span>}
            </div>

            <button
              type="button"
              onClick={() => onSelectProduct(product.slug)}
              className="store-product-title text-left font-display text-lg sm:text-xl font-bold uppercase tracking-tight leading-tight line-clamp-2 cursor-pointer"
            >
              {product.name}
            </button>

            <div className="flex items-baseline gap-2 tabular-nums pt-1">
              <span className="store-product-price text-base font-extrabold">
                {formatCurrency(product.salePrice, currency, rates)}
              </span>
              {product.regularPrice > product.salePrice && (
                <span className="store-product-regular-price text-xs line-through">
                  {formatCurrency(product.regularPrice, currency, rates)}
                </span>
              )}
              {discount > 0 && (
                <span className="store-product-discount text-xs font-bold">-{discount}%</span>
              )}
            </div>

            <div className="mt-auto pt-3 border-t" style={{borderColor: 'var(--theme-border-color, #E4D9C8)'}}>
              {renderCardCtaGroup(product, true)}
            </div>
          </div>
        </article>
      );
    }

    // 5) Bento Minimal Card (Apple / WoodMart / IKEA / Savoy)
    if (cardStyleMode === 'bento_minimal') {
      return (
        <article
          key={product.id}
          style={{
            ...dynamicRadiusStyle,
            backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
            borderColor: 'var(--theme-border-color, #E4D9C8)',
          }}
          className={`fp-product-card group ${cardElevationCls} overflow-hidden flex flex-col transition-all duration-200 hover:shadow-md`}
        >
          <button
            type="button"
            onClick={() => onSelectProduct(product.slug)}
            style={{borderColor: 'var(--theme-border-color, #E4D9C8)'}}
            className={`store-fit-frame relative ${cardAspectCls} w-full p-2 border-b overflow-hidden cursor-pointer block text-left`}
          >
            <ResilientImage
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </button>

          <div className="p-5 flex-1 flex flex-col">
            <div className="store-product-category flex items-center gap-2 text-xs mb-1">
              <span>{product.category}</span>
              {product.badge && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="store-product-badge font-medium">{product.badge}</span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => onSelectProduct(product.slug)}
              className="store-product-title text-left font-display text-lg font-semibold leading-snug mb-1.5 cursor-pointer"
            >
              {product.name}
            </button>

            <p className="store-product-excerpt text-xs sm:text-sm line-clamp-2 leading-relaxed mb-4 flex-1">
              {product.shortDescription}
            </p>

            <div
              style={{borderColor: 'var(--theme-border-color, #E4D9C8)'}}
              className="mt-auto pt-3.5 border-t flex flex-wrap items-center justify-between gap-2.5"
            >
              <div className="flex items-baseline gap-1.5 tabular-nums flex-wrap">
                <span className="store-product-price text-base font-bold">
                  {formatCurrency(product.salePrice, currency, rates)}
                </span>
                {product.regularPrice > product.salePrice && (
                  <span className="store-product-regular-price text-xs line-through">
                    {formatCurrency(product.regularPrice, currency, rates)}
                  </span>
                )}
              </div>
              {renderCardCtaGroup(product, false)}
            </div>
          </div>
        </article>
      );
    }

    // 6) Default: Artisan Editorial / Heritage Vault (Tanishq #191 / Etsy)
    return (
      <article
        key={product.id}
        style={{
          ...dynamicRadiusStyle,
          backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
          borderColor: 'var(--theme-border-color, #E4D9C8)',
        }}
        className={`fp-product-card group ${cardElevationCls} overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md`}
      >
        <button
          type="button"
          onClick={() => onSelectProduct(product.slug)}
          style={{borderColor: 'var(--theme-border-color, #E4D9C8)'}}
          className={`store-fit-frame relative ${cardAspectCls} w-full p-2 border-b overflow-hidden cursor-pointer block text-left`}
        >
          <ResilientImage
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <div className="p-5 flex-1 flex flex-col">
          <div className="store-product-category flex flex-wrap items-center gap-2 text-xs mb-1.5">
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span>{product.origin}</span>
            {product.badge && (
              <>
                <span aria-hidden="true">·</span>
                <span className="store-product-badge font-medium">{product.badge}</span>
              </>
            )}
            {multiSellerEnabled && product.vendorName && (
              <>
                <span aria-hidden="true">·</span>
                <span className="store-hyperlink font-semibold">Sold by {product.vendorName}</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSelectProduct(product.slug)}
            className="store-product-title text-left font-display text-xl font-semibold leading-snug mb-2 cursor-pointer"
          >
            {product.name}
          </button>

          {product.countdownEnabled ? (
            <>
              <p className="store-product-excerpt text-sm line-clamp-2 mb-4">{product.shortDescription}</p>
              <CountdownTimer
                enabled={product.countdownEnabled}
                endsAt={product.countdownEndsAt}
                label={product.countdownLabel || 'Sacred Offer'}
                variant="card"
              />
            </>
          ) : (
            <p className="store-product-excerpt text-sm line-clamp-5 leading-relaxed mb-4 flex-1">
              {product.shortDescription}
              {product.description && product.shortDescription.trim().length < 150
                ? ` ${product.description.trim()}`
                : ''}
            </p>
          )}

          <div
            style={{borderColor: 'var(--theme-border-color, #F3ECE1)'}}
            className="mt-auto pt-4 border-t flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-baseline gap-2 tabular-nums flex-wrap">
              <span className="store-product-price text-base font-bold">
                {formatCurrency(product.salePrice, currency, rates)}
              </span>
              {product.regularPrice > product.salePrice && (
                <span className="store-product-regular-price text-xs line-through">
                  {formatCurrency(product.regularPrice, currency, rates)}
                </span>
              )}
              {discount > 0 && (
                <span className="store-product-discount text-xs font-semibold">{discount}% off</span>
              )}
            </div>

            {renderCardCtaGroup(product, false)}
          </div>
        </div>
      </article>
    );
  }

  function getSectionBannerSpacing(banner?: BannerBlock): {
    isFull: boolean;
    wrapperClass: string;
    wrapperStyle?: Record<string, string>;
    innerRadiusClass: string;
  } {
    const mode =
      banner?.widthMode && banner.widthMode !== 'inherit'
        ? banner.widthMode
        : layoutSpacing?.sectionBannersWidthMode || 'match_page';

    if (mode === 'full') {
      return {
        isFull: true,
        wrapperClass: 'w-full px-0',
        innerRadiusClass: 'rounded-none border-x-0 border-y',
      };
    }
    if (mode === 'custom') {
      const px = Math.max(
        0,
        Math.min(
          200,
          banner?.widthMode === 'custom' && typeof banner.sidePaddingPx === 'number'
            ? banner.sidePaddingPx
            : layoutSpacing?.sectionBannersSidePaddingPx ?? 15,
        ),
      );
      return {
        isFull: px === 0,
        wrapperClass:
          px === 0
            ? 'w-full px-0'
            : 'w-full px-2 sm:px-2.5 md:px-[var(--sec-banner-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto',
        wrapperStyle:
          px === 0 ? undefined : ({'--sec-banner-px': `${px}px`} as Record<string, string>),
        innerRadiusClass: px === 0 ? 'rounded-none border-x-0 border-y' : 'rounded-xl border',
      };
    }
    return {
      isFull: false,
      wrapperClass: pageWrapClass,
      innerRadiusClass: 'rounded-xl border',
    };
  }

  function renderFullBanner(banner?: BannerBlock, wrapOutside = false) {
    if (!banner) return null;
    const spacing = getSectionBannerSpacing(banner);
    const cardNode = (
      <div
        style={{
          backgroundColor: 'var(--theme-banner-scrim-color, #1F1A16)',
          borderColor: 'var(--theme-border-color, #E4D9C8)',
        }}
        className={`relative ${spacing.innerRadiusClass} overflow-hidden mt-6 min-h-[250px] sm:min-h-[300px] flex items-center`}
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
        <div className="relative z-10 p-6 sm:p-11 max-w-2xl space-y-3">
          <p
            style={{color: 'var(--theme-banner-eyebrow-color, #E8C67A)'}}
            className="text-[11px] font-semibold uppercase tracking-[0.15em]"
          >
            {banner.eyebrow}
          </p>
          <h3
            style={{color: 'var(--theme-banner-title-color, #FAF7F2)'}}
            className="font-display text-2xl sm:text-4xl font-semibold leading-tight"
          >
            {banner.title}
          </h3>
          <p
            style={{color: 'var(--theme-banner-subtitle-color, #E4D9C8)'}}
            className="text-sm leading-relaxed"
          >
            {banner.subtitle}
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => navigateBannerTarget(banner.targetCategory)}
              style={{
                backgroundColor: 'var(--theme-banner-cta-bg, #FAF7F2)',
                color: 'var(--theme-banner-cta-text, #1F1A16)',
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold hover:opacity-90 rounded-md transition-opacity cursor-pointer"
            >
              <span>{banner.ctaLabel || 'Shop Collection'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
    if (!wrapOutside) return cardNode;
    return (
      <div className={spacing.wrapperClass} style={spacing.wrapperStyle}>
        {cardNode}
      </div>
    );
  }

  function renderCategoryBannerRow(row: CategoryBannerRow, rowIdx: number, wrapOutside = true) {
    if (row.enabled === false || !row.banners || row.banners.length === 0) return null;

    if (row.layout === '1/1' || row.banners.length === 1) {
      const b = row.banners[0];
      if (!b) return null;
      const effectiveBanner: BannerBlock = row.fullScreen
        ? {...b, widthMode: 'full'}
        : b;
      return <div key={`${row.id}-${rowIdx}`}>{renderFullBanner(effectiveBanner, wrapOutside)}</div>;
    }

    const baseSpacing = getSectionBannerSpacing(row.banners[0]);
    const isRowFull = Boolean(row.fullScreen) || baseSpacing.isFull;
    const wrapperClass = row.fullScreen ? 'w-full px-0' : baseSpacing.wrapperClass;
    const wrapperStyle = row.fullScreen ? undefined : baseSpacing.wrapperStyle;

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

    const gridNode = (
      <div className={`grid ${gridColsClass} mt-6`}>
        {row.banners.map((banner, i) => (
          <div
            key={`${row.id}-${banner.title}-${i}`}
            style={{
              backgroundColor: 'var(--theme-banner-scrim-color, #1F1A16)',
              borderColor: 'var(--theme-border-color, #E4D9C8)',
            }}
            className={`relative group ${
              isRowFull ? 'rounded-none md:rounded-lg' : 'rounded-xl'
            } overflow-hidden border ${
              isDense
                ? 'min-h-[240px] sm:min-h-[260px]'
                : isThree
                  ? 'min-h-[250px] sm:min-h-[290px]'
                  : 'min-h-[270px] sm:min-h-[330px]'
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
                  isDense ? 'text-xl sm:text-2xl' : isThree ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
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
                onClick={() => navigateBannerTarget(banner.targetCategory)}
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

    if (!wrapOutside) return <div key={`${row.id}-${rowIdx}`}>{gridNode}</div>;
    return (
      <div key={`${row.id}-${rowIdx}`} className={wrapperClass} style={wrapperStyle}>
        {gridNode}
      </div>
    );
  }

  function renderSplitBannerPair(left?: BannerBlock, right?: BannerBlock, wrapOutside = false) {
    const banners = [left, right].filter((b): b is BannerBlock => Boolean(b));
    if (banners.length === 0) return null;
    return renderCategoryBannerRow(
      {
        id: 'split-pair',
        layout: banners.length >= 2 ? '1/2' : '1/1',
        enabled: true,
        banners,
      },
      0,
      wrapOutside,
    );
  }

  function renderCategoryBlock(cat: CategoryHighlight, key: string) {
    const perRowCount = desktopCols === 5 ? 5 : desktopCols === 4 ? 4 : desktopCols === 2 ? 4 : 3;
    const catProducts = products
      .filter((p) => p.category.toLowerCase() === cat.name.toLowerCase())
      .slice(0, perRowCount);

    return (
      <section
        key={key}
        style={{borderColor: 'var(--theme-border-color, #E4D9C8)'}}
        className="w-full pt-10 pb-8 border-t"
      >
        <div className={pageWrapClass}>
          <SacredShowcaseHeader
            eyebrow="Category Showcase"
            title={cat.name}
            subtitle={cat.subtitle}
            showSideIcons={cat.showSideIcons !== false}
            leftIconKey={cat.leftIconKey || 'default_ornament'}
            rightIconKey={cat.rightIconKey || 'default_ornament'}
            leftIconUrl={cat.leftIconUrl}
            rightIconUrl={cat.rightIconUrl}
            extra={
              cat.countdownEnabled ? (
                <CountdownTimer
                  enabled={cat.countdownEnabled}
                  endsAt={cat.countdownEndsAt}
                  label={cat.countdownLabel || `${cat.name} Offer Ends In`}
                  variant="showcase"
                />
              ) : undefined
            }
            action={
              <button
                type="button"
                onClick={() => onSelectCategory(cat.slug)}
                className="store-hyperlink inline-flex items-center gap-1.5 text-xs font-semibold hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>View All {cat.name}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            }
          />

          {catProducts.length > 0 ? (
            <div className={`grid ${mobileGridCls} sm:grid-cols-2 ${desktopGridCls} gap-3.5 sm:gap-6`}>
              {catProducts.map((product) => renderProductCard(product))}
            </div>
          ) : (
            <div
              style={{
                backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                borderColor: 'var(--theme-border-color, #E4D9C8)',
              }}
              className="border rounded-xl p-8 text-center"
            >
              <p style={{color: 'var(--theme-muted-color, #6B5E52)'}} className="text-sm">
                No products added under <strong>{cat.name}</strong> yet. Add items in the Admin Panel
                to showcase them here.
              </p>
            </div>
          )}
        </div>
      </section>
    );
  }

  function renderSectionItem(sec: HomepageSectionItem) {
    if (sec.enabled === false) return null;

    switch (sec.type) {
      case 'hero_banner': {
        if (!summerBanner.enabled) return null;
        const activeSlide = heroSlides[safeHeroIdx] || heroSlides[0];
        const hasMultipleSlides = heroSlides.length > 1;
        const heroWidthMode =
          summerBanner.widthMode && summerBanner.widthMode !== 'inherit'
            ? summerBanner.widthMode
            : layoutSpacing?.heroBannerWidthMode || 'custom';
        const isHeroFullScreen = heroWidthMode === 'full';
        const heroPadPx = isHeroFullScreen
          ? 0
          : Math.max(
              0,
              Math.min(
                200,
                summerBanner.widthMode === 'custom' && typeof summerBanner.sidePaddingPx === 'number'
                  ? summerBanner.sidePaddingPx
                  : layoutSpacing?.heroBannerSidePaddingPx ?? layoutSpacing?.pageSidePaddingPx ?? 15,
              ),
            );

        const heroLayoutMode = frontPageDesign?.heroLayoutMode || 'split_showcase';
        const isFullCinematic = heroLayoutMode === 'full_cinematic';
        const isMarketplaceSidebarHero = heroLayoutMode === 'marketplace_sidebar_hero';
        const isBentoHeroSplit = heroLayoutMode === 'bento_hero_split';
        const heroLeftSpan =
          heroLayoutMode === 'lookbook_mosaic'
            ? 'lg:col-span-5'
            : heroLayoutMode === 'editorial_asymmetric'
              ? 'lg:col-span-7'
              : 'lg:col-span-6';
        const heroRightSpan =
          heroLayoutMode === 'lookbook_mosaic'
            ? 'lg:col-span-7'
            : heroLayoutMode === 'editorial_asymmetric'
              ? 'lg:col-span-5'
              : 'lg:col-span-6';

        const circularRailBlock =
          categoryNavMode === 'circular_rail' && categories.length > 0 ? (
            <div className="mb-4 overflow-x-auto pb-2">
              <div
                style={{
                  backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                  borderColor: 'var(--theme-border-color, #E4D9C8)',
                  borderRadius: `${frontPageDesign?.cardRadiusPx ?? 12}px`,
                }}
                className="border px-4 py-3 flex items-center justify-start lg:justify-between gap-5 min-w-max lg:min-w-0"
              >
                {categories.map((c) => (
                  <button
                    key={`rail-${c.id}`}
                    type="button"
                    onClick={() => onSelectCategory(c.slug)}
                    className="group flex flex-col items-center gap-1.5 min-w-[76px] cursor-pointer"
                  >
                    <div
                      style={{borderColor: 'var(--theme-border-color, #E4D9C8)'}}
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 overflow-hidden bg-[#F3ECE1] transition-transform duration-200 group-hover:scale-105"
                    >
                      <ResilientImage
                        src={c.imageUrl}
                        alt={c.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-center leading-tight line-clamp-1">
                      {c.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null;

        return (
          <section
            key={sec.id}
            style={
              heroPadPx > 0
                ? ({'--hero-banner-px': `${heroPadPx}px`} as Record<string, string>)
                : undefined
            }
            className={
              heroPadPx === 0
                ? 'w-full px-0 pt-2'
                : 'w-full px-2 sm:px-2.5 md:px-[var(--hero-banner-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto pt-4 min-[1501px]:pt-7'
            }
          >
            {circularRailBlock}

            {isMarketplaceSidebarHero ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* Compact Horizontal Department Pills on Mobile (<lg) so Hero stays immediately visible */}
                <div className="lg:hidden overflow-x-auto pb-1">
                  <div className="flex items-center gap-2 min-w-max">
                    <button
                      type="button"
                      onClick={() => onSelectCategory('all')}
                      style={{
                        backgroundColor: 'var(--theme-accent, #7A241D)',
                        color: 'var(--theme-accent-fg, #FFFFFF)',
                      }}
                      className="px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer"
                    >
                      All Departments
                    </button>
                    {categories.map((cat) => (
                      <button
                        key={`mob-dept-${cat.id}`}
                        type="button"
                        onClick={() => onSelectCategory(cat.slug)}
                        style={{
                          backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                          borderColor: 'var(--theme-border-color, #E4D9C8)',
                          color: 'var(--theme-body-color, #1F1A16)',
                        }}
                        className="px-3 py-1.5 rounded-md border text-xs font-medium cursor-pointer"
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Amazon / Porto Sticky Department Tree Sidebar on Desktop */}
                <aside
                  style={{
                    backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                    borderColor: 'var(--theme-border-color, #E4D9C8)',
                    borderRadius: `${frontPageDesign?.cardRadiusPx ?? 8}px`,
                  }}
                  className="hidden lg:flex lg:col-span-3 border p-4 flex-col justify-between"
                >
                  <div>
                    <p
                      style={{
                        color: 'var(--theme-accent, #7A241D)',
                        borderColor: 'var(--theme-border-color, #E4D9C8)',
                      }}
                      className="text-xs font-bold uppercase tracking-[0.12em] pb-2.5 mb-2.5 border-b"
                    >
                      Shop By Department
                    </p>
                    <ul className="space-y-1">
                      <li>
                        <button
                          type="button"
                          onClick={() => onSelectCategory('all')}
                          className="w-full flex items-center justify-between px-2.5 py-2 rounded text-xs font-semibold hover:bg-black/5 cursor-pointer text-left"
                        >
                          <span>All Catalog Departments</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                        </button>
                      </li>
                      {categories.map((cat) => (
                        <li key={`dept-${cat.id}`}>
                          <button
                            type="button"
                            onClick={() => onSelectCategory(cat.slug)}
                            className="w-full flex items-center justify-between px-2.5 py-2 rounded text-xs font-medium hover:bg-black/5 cursor-pointer text-left"
                          >
                            <span className="truncate">{cat.name}</span>
                            <ChevronRight className="w-3.5 h-3.5 opacity-50 shrink-0" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div
                    style={{borderColor: 'var(--theme-border-color, #E4D9C8)'}}
                    className="mt-4 pt-3 border-t text-[11px] flex items-center justify-between"
                  >
                    <span className="font-semibold">Today&apos;s Deals</span>
                    <button
                      type="button"
                      onClick={() => onSelectCategory('all')}
                      className="store-hyperlink font-bold cursor-pointer"
                    >
                      View All →
                    </button>
                  </div>
                </aside>

                {/* Right Main Marketplace Hero + 4-Box Department Shortcuts */}
                <div className="lg:col-span-9 flex flex-col gap-4">
                  <div
                    onMouseEnter={() => setHeroPaused(true)}
                    onMouseLeave={() => setHeroPaused(false)}
                    style={{
                      backgroundColor: 'var(--theme-banner-scrim-color, #111111)',
                      borderColor: 'var(--theme-hero-border, #E4D9C8)',
                      borderRadius: `${frontPageDesign?.cardRadiusPx ?? 8}px`,
                    }}
                    className="relative overflow-hidden border min-h-[290px] sm:min-h-[340px] flex items-center flex-1"
                  >
                    <BannerMedia
                      key={activeSlide.id}
                      mediaType={activeSlide.mediaType}
                      imageUrl={activeSlide.imageUrl}
                      videoUrl={activeSlide.videoUrl}
                      alt={activeSlide.title}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(90deg, rgba(12,15,20,0.88) 0%, rgba(12,15,20,0.52) 60%, rgba(12,15,20,0.16) 100%)',
                      }}
                    />
                    <div className="relative z-10 max-w-xl p-6 sm:p-10 space-y-4 text-white">
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F2D89B] block">
                        {activeSlide.eyebrow}
                      </span>
                      <h1 className="font-display text-2xl sm:text-4xl font-semibold leading-tight text-white">
                        {activeSlide.title}
                      </h1>
                      <p className="text-xs sm:text-sm text-white/85 leading-relaxed line-clamp-2">
                        {activeSlide.subtitle}
                      </p>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => navigateBannerTarget(activeSlide.targetCategory)}
                          className="store-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold cursor-pointer"
                        >
                          <span>{activeSlide.ctaLabel || 'Shop Deals'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {categories.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {categories.slice(0, 4).map((cat) => (
                        <button
                          key={`mkt-box-${cat.id}`}
                          type="button"
                          onClick={() => onSelectCategory(cat.slug)}
                          style={{
                            backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                            borderColor: 'var(--theme-border-color, #E4D9C8)',
                            borderRadius: `${frontPageDesign?.cardRadiusPx ?? 8}px`,
                          }}
                          className="group border p-2.5 text-left hover:shadow-sm transition-shadow flex items-center gap-2.5 cursor-pointer"
                        >
                          <div className="w-11 h-11 rounded overflow-hidden shrink-0 bg-[#F3ECE1]">
                            <ResilientImage
                              src={cat.imageUrl}
                              alt={cat.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">{cat.name}</p>
                            <p className="store-hyperlink text-[10px] font-semibold">Explore →</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : isBentoHeroSplit ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* Apple / WoodMart Bento Left Hero Spotlight */}
                <div
                  onMouseEnter={() => setHeroPaused(true)}
                  onMouseLeave={() => setHeroPaused(false)}
                  style={{
                    backgroundColor: 'var(--theme-hero-bg, #F3ECE1)',
                    borderColor: 'var(--theme-hero-border, #DFC99B)',
                    borderRadius: `${frontPageDesign?.cardRadiusPx ?? 16}px`,
                  }}
                  className="lg:col-span-6 relative overflow-hidden border min-h-[360px] flex flex-col justify-end p-6 sm:p-9"
                >
                  <BannerMedia
                    key={activeSlide.id}
                    mediaType={activeSlide.mediaType}
                    imageUrl={activeSlide.imageUrl}
                    videoUrl={activeSlide.videoUrl}
                    alt={activeSlide.title}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(10,12,16,0.12) 0%, rgba(10,12,16,0.82) 100%)',
                    }}
                  />
                  <div className="relative z-10 text-white space-y-3 max-w-lg">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F2D89B] block">
                      {activeSlide.eyebrow}
                    </span>
                    <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-tight text-white">
                      {activeSlide.title}
                    </h1>
                    <p className="text-xs sm:text-sm text-white/85 line-clamp-2">
                      {activeSlide.subtitle}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateBannerTarget(activeSlide.targetCategory)}
                      className="store-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold cursor-pointer"
                    >
                      <span>{activeSlide.ctaLabel || 'Explore Flagship'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Right 2x2 Bento Featured Product Grid */}
                <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                  {products.slice(0, 4).map((p) => (
                    <button
                      key={`bento-hero-${p.id}`}
                      type="button"
                      onClick={() => onSelectProduct(p.slug)}
                      style={{
                        backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                        borderColor: 'var(--theme-border-color, #E4D9C8)',
                        borderRadius: `${frontPageDesign?.cardRadiusPx ?? 16}px`,
                      }}
                      className="group border overflow-hidden flex flex-col text-left hover:shadow-md transition-all cursor-pointer"
                    >
                      <div className="store-fit-frame aspect-[4/3] w-full bg-[#F3ECE1] overflow-hidden">
                        <ResilientImage
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                      </div>
                      <div className="p-3 flex-1 flex flex-col justify-between gap-1">
                        <p className="store-product-title text-xs sm:text-sm font-semibold line-clamp-1">
                          {p.name}
                        </p>
                        <div className="flex items-center justify-between gap-2 tabular-nums">
                          <span className="store-product-price text-xs sm:text-sm font-bold">
                            {formatCurrency(p.salePrice, currency, rates)}
                          </span>
                          <span className="store-hyperlink text-[11px] font-semibold">Shop →</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : isFullCinematic ? (
              <div
                onMouseEnter={() => setHeroPaused(true)}
                onMouseLeave={() => setHeroPaused(false)}
                style={{
                  backgroundColor: 'var(--theme-banner-scrim-color, #111111)',
                  borderColor: 'var(--theme-hero-border, #DFC99B)',
                  borderRadius: heroPadPx === 0 ? '0px' : `${frontPageDesign?.cardRadiusPx ?? 12}px`,
                }}
                className="relative overflow-hidden border min-h-[380px] sm:min-h-[470px] flex items-center shadow-sm"
              >
                <BannerMedia
                  key={activeSlide.id}
                  mediaType={activeSlide.mediaType}
                  imageUrl={activeSlide.imageUrl}
                  videoUrl={activeSlide.videoUrl}
                  alt={activeSlide.title}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(10,10,12,0.88) 0%, rgba(10,10,12,0.58) 55%, rgba(10,10,12,0.18) 100%)',
                  }}
                />
                <div className="relative z-10 max-w-2xl p-7 sm:p-14 space-y-5 text-white">
                  <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] uppercase text-[#F2D89B]">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>{activeSlide.eyebrow}</span>
                  </div>
                  <h1 className="font-display text-3xl sm:text-5xl font-semibold leading-[1.06] text-white [text-wrap:balance]">
                    {activeSlide.title}
                  </h1>
                  <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                    {activeSlide.subtitle}
                  </p>
                  {showHomeHeroCountdown && pageCountdown && (
                    <CountdownTimer
                      enabled={pageCountdown.enabled}
                      endsAt={pageCountdown.endsAt}
                      label={pageCountdown.label}
                      variant="detail"
                    />
                  )}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => navigateBannerTarget(activeSlide.targetCategory)}
                      className="store-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm transition-colors cursor-pointer"
                    >
                      <span>{activeSlide.ctaLabel || 'Explore Collection'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectCategory('all')}
                      className="store-secondary-btn px-5 py-3 text-sm font-semibold border rounded-md transition-colors cursor-pointer"
                    >
                      Shop All Categories
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                onMouseEnter={() => setHeroPaused(true)}
                onMouseLeave={() => setHeroPaused(false)}
                style={{
                  backgroundColor: 'var(--theme-hero-bg, #F3ECE1)',
                  borderColor: 'var(--theme-hero-border, #DFC99B)',
                  borderRadius: heroPadPx === 0 ? '0px' : `${frontPageDesign?.cardRadiusPx ?? 12}px`,
                }}
                className={`relative overflow-hidden ${
                  heroPadPx === 0 ? 'border-x-0 border-y' : 'border'
                } grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-xs ${
                  heroLayoutMode === 'minimal_framed' ? 'p-3 sm:p-5 gap-4' : ''
                }`}
              >
                <div className={`${heroLeftSpan} p-6 sm:p-11 flex flex-col justify-center space-y-5`}>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      style={{color: 'var(--theme-hero-eyebrow-color, #9A6F26)'}}
                      className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] uppercase"
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>{activeSlide.eyebrow}</span>
                    </div>
                    {hasMultipleSlides && (
                      <span
                        style={{color: 'var(--theme-accent, #7A241D)'}}
                        className="text-[11px] font-semibold tabular-nums"
                      >
                        Slide {safeHeroIdx + 1} / {heroSlides.length}
                      </span>
                    )}
                  </div>

                  <h1
                    style={{color: 'var(--theme-h1-color, #1F1A16)'}}
                    className="font-display text-3xl sm:text-5xl font-semibold leading-[1.08] [text-wrap:balance]"
                  >
                    {activeSlide.title}
                  </h1>

                  <p
                    style={{color: 'var(--theme-body-color, #4A3F35)'}}
                    className="text-sm sm:text-base leading-relaxed"
                  >
                    {activeSlide.subtitle}
                  </p>

                  {showHomeHeroCountdown && pageCountdown && (
                    <CountdownTimer
                      enabled={pageCountdown.enabled}
                      endsAt={pageCountdown.endsAt}
                      label={pageCountdown.label}
                      variant="detail"
                    />
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => navigateBannerTarget(activeSlide.targetCategory)}
                      className="store-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm transition-colors cursor-pointer"
                    >
                      <span>{activeSlide.ctaLabel || 'Explore Collection'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectCategory('all')}
                      className="store-secondary-btn px-5 py-3 text-sm font-semibold border rounded-md transition-colors cursor-pointer"
                    >
                      Shop All Categories
                    </button>
                  </div>

                  {hasMultipleSlides && (
                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E4D9C8]/80">
                      <div className="flex items-center gap-1.5" role="tablist" aria-label="Hero banner slides">
                        {heroSlides.map((sl, i) => (
                          <button
                            key={sl.id || i}
                            type="button"
                            role="tab"
                            aria-selected={safeHeroIdx === i}
                            aria-label={`Hero slide ${i + 1}`}
                            onClick={() => setHeroSlideIdx(i)}
                            className={`h-2 rounded-full transition-all cursor-pointer ${
                              safeHeroIdx === i
                                ? 'w-7 bg-[#7A241D]'
                                : 'w-2.5 bg-[#CDBEAA] hover:bg-[#9A6F26]'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setHeroPaused((p) => !p)}
                          aria-label={heroPaused ? 'Resume slider' : 'Pause slider'}
                          className="w-8 h-8 rounded-md border border-[#CDBEAA] bg-white/85 hover:bg-white text-[#6B5E52] inline-flex items-center justify-center cursor-pointer"
                        >
                          {heroPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setHeroSlideIdx((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
                          }
                          aria-label="Previous hero slide"
                          className="w-8 h-8 rounded-md border border-[#CDBEAA] bg-white/85 hover:bg-white text-[#1F1A16] inline-flex items-center justify-center cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setHeroSlideIdx((prev) => (prev + 1) % heroSlides.length)}
                          aria-label="Next hero slide"
                          className="w-8 h-8 rounded-md border border-[#CDBEAA] bg-white/85 hover:bg-white text-[#1F1A16] inline-flex items-center justify-center cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div
                  className={`${heroRightSpan} min-h-[240px] ${
                    heroLayoutMode === 'lookbook_mosaic' ? 'lg:min-h-[460px]' : 'lg:min-h-[380px]'
                  } relative overflow-hidden ${heroLayoutMode === 'minimal_framed' ? 'rounded-lg' : ''}`}
                >
                  <BannerMedia
                    key={activeSlide.id}
                    mediaType={activeSlide.mediaType}
                    imageUrl={activeSlide.imageUrl}
                    videoUrl={activeSlide.videoUrl}
                    alt={activeSlide.title}
                    className="w-full h-full object-cover"
                  />
                  {hasMultipleSlides && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setHeroSlideIdx((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
                        }
                        aria-label="Previous slide"
                        className="hidden sm:inline-flex absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#1F1A16]/55 hover:bg-[#1F1A16]/80 text-white items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeroSlideIdx((prev) => (prev + 1) % heroSlides.length)}
                        aria-label="Next slide"
                        className="hidden sm:inline-flex absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#1F1A16]/55 hover:bg-[#1F1A16]/80 text-white items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </section>
        );
      }

      case 'trust_strip':
        return (
          <section key={sec.id} className={pageWrapClass}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-5 border-y border-[#E4D9C8]">
              <div className="flex items-center gap-3">
                <ShieldCheck
                  style={{color: 'var(--theme-trust-icon-color, #9A6F26)'}}
                  className="w-5 h-5 shrink-0"
                />
                <div>
                  <p
                    style={{color: 'var(--theme-trust-title-color, var(--theme-body-color, #1F1A16))'}}
                    className="text-sm font-semibold"
                  >
                    Government-Lab Certified
                  </p>
                  <p
                    style={{color: 'var(--theme-trust-subtitle-color, var(--theme-muted-color, #6B5E52))'}}
                    className="text-xs"
                  >
                    X-ray &amp; origin certificate in box
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Gift
                  style={{color: 'var(--theme-trust-icon-color, #9A6F26)'}}
                  className="w-5 h-5 shrink-0"
                />
                <div>
                  <p
                    style={{color: 'var(--theme-trust-title-color, var(--theme-body-color, #1F1A16))'}}
                    className="text-sm font-semibold"
                  >
                    Free 5 Mukhi Rudraksha
                  </p>
                  <p
                    style={{color: 'var(--theme-trust-subtitle-color, var(--theme-muted-color, #6B5E52))'}}
                    className="text-xs"
                  >
                    On all prepaid orders (worth ₹841)
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Award
                  style={{color: 'var(--theme-trust-icon-color, #9A6F26)'}}
                  className="w-5 h-5 shrink-0"
                />
                <div>
                  <p
                    style={{color: 'var(--theme-trust-title-color, var(--theme-body-color, #1F1A16))'}}
                    className="text-sm font-semibold"
                  >
                    Kashi Temple Energized
                  </p>
                  <p
                    style={{color: 'var(--theme-trust-subtitle-color, var(--theme-muted-color, #6B5E52))'}}
                    className="text-xs"
                  >
                    Optional Prana-Pratishtha in your Gotra
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Truck
                  style={{color: 'var(--theme-trust-icon-color, #9A6F26)'}}
                  className="w-5 h-5 shrink-0"
                />
                <div>
                  <p
                    style={{color: 'var(--theme-trust-title-color, var(--theme-body-color, #1F1A16))'}}
                    className="text-sm font-semibold"
                  >
                    {shippingDisplay.homeTrustShippingTitle}
                  </p>
                  <p
                    style={{color: 'var(--theme-trust-subtitle-color, var(--theme-muted-color, #6B5E52))'}}
                    className="text-xs"
                  >
                    {shippingDisplay.homeTrustShippingSubtitle}
                  </p>
                </div>
              </div>
            </div>
          </section>
        );

      case 'all_catalog': {
        const filteredShowcaseProducts = products.filter((p) => {
          if (categoryNavMode === 'collection_tabs' && activeCollectionTab !== 'all') {
            if (activeCollectionTab === 'featured' && !p.featured) return false;
            if (
              activeCollectionTab !== 'featured' &&
              p.category.toLowerCase() !== activeCollectionTab.toLowerCase()
            ) {
              return false;
            }
          }
          if (categoryNavMode === 'price_tiers' && priceTierFilter !== 'all') {
            if (priceTierFilter === 'under_999' && p.salePrice > 999) return false;
            if (priceTierFilter === 'under_1999' && p.salePrice > 1999) return false;
            if (priceTierFilter === 'premium' && p.salePrice < 2000) return false;
          }
          return true;
        });

        const catalogLimit =
          desktopCols === 5 ? 10 : desktopCols === 4 ? 8 : desktopCols === 2 ? 4 : 6;
        const displayCatalogProducts = filteredShowcaseProducts.slice(0, catalogLimit);

        const showcaseBandElement = (() => {
          if (showcaseBandMode === 'bento_5_tile' && products.length >= 2) {
            const heroTile = products[0];
            const subTiles = products.slice(1, 5);
            return (
              <div className="mb-10 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold">
                    Featured Flagship Bento Grid
                  </h3>
                  <button
                    type="button"
                    onClick={() => onSelectCategory('all')}
                    className="store-hyperlink text-xs font-semibold cursor-pointer"
                  >
                    Explore All →
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2 gap-4">
                  <button
                    type="button"
                    onClick={() => onSelectProduct(heroTile.slug)}
                    style={{
                      backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                      borderColor: 'var(--theme-border-color, #E4D9C8)',
                      ...dynamicRadiusStyle,
                    }}
                    className="group sm:col-span-2 lg:col-span-2 lg:row-span-2 border overflow-hidden relative min-h-[280px] lg:min-h-[380px] text-left cursor-pointer"
                  >
                    <ResilientImage
                      src={heroTile.imageUrl}
                      alt={heroTile.name}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, transparent 35%, rgba(12,14,18,0.86) 100%)',
                      }}
                    />
                    <div className="relative z-10 h-full flex flex-col justify-end p-6 text-white space-y-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F2D89B]">
                        {heroTile.category}
                      </span>
                      <p className="font-display text-2xl font-semibold text-white">
                        {heroTile.name}
                      </p>
                      <p className="text-sm font-bold tabular-nums text-white/95">
                        {formatCurrency(heroTile.salePrice, currency, rates)}
                      </p>
                    </div>
                  </button>

                  {subTiles.map((p) => (
                    <button
                      key={`bento-sub-${p.id}`}
                      type="button"
                      onClick={() => onSelectProduct(p.slug)}
                      style={{
                        backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                        borderColor: 'var(--theme-border-color, #E4D9C8)',
                        ...dynamicRadiusStyle,
                      }}
                      className="group border overflow-hidden flex flex-col text-left hover:shadow-md transition-shadow cursor-pointer"
                    >
                      <div className="store-fit-frame aspect-[4/3] w-full p-2 overflow-hidden">
                        <ResilientImage
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="p-3.5 flex-1 flex flex-col justify-between gap-1">
                        <p className="store-product-title text-sm font-semibold line-clamp-1">
                          {p.name}
                        </p>
                        <p className="store-product-price text-sm font-bold tabular-nums">
                          {formatCurrency(p.salePrice, currency, rates)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          }

          if (showcaseBandMode === 'deals_carousel_strip' && products.length > 0) {
            const dealItems = products.slice(0, 6);
            return (
              <div
                style={{
                  backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                  borderColor: 'var(--theme-border-color, #E4D9C8)',
                  ...dynamicRadiusStyle,
                }}
                className="mb-10 border p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Tag
                      style={{color: 'var(--theme-accent, #7A241D)'}}
                      className="w-4 h-4 shrink-0"
                    />
                    <h3 className="font-display text-xl sm:text-2xl font-semibold">
                      Today&apos;s Top Deals &amp; Offers
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectCategory('all')}
                    className="store-btn-primary px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    View All Deals
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {dealItems.map((p) => {
                    const disc = getDiscountPercent(p.regularPrice, p.salePrice);
                    return (
                      <button
                        key={`deal-${p.id}`}
                        type="button"
                        onClick={() => onSelectProduct(p.slug)}
                        style={{borderColor: 'var(--theme-border-color, #E4D9C8)'}}
                        className="group border rounded-lg p-2.5 text-left hover:shadow-sm transition-shadow cursor-pointer flex flex-col gap-2"
                      >
                        <div className="store-fit-frame aspect-square w-full p-1.5 rounded overflow-hidden">
                          <ResilientImage
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        </div>
                        <div>
                          <p className="store-product-title text-xs font-semibold line-clamp-1">
                            {p.name}
                          </p>
                          <div className="flex items-baseline gap-1.5 tabular-nums mt-0.5">
                            <span className="store-product-price text-xs font-bold">
                              {formatCurrency(p.salePrice, currency, rates)}
                            </span>
                            {disc > 0 && (
                              <span className="store-product-discount text-[10px] font-bold">
                                {disc}% off
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          }

          if (showcaseBandMode === 'shop_the_look_pair' && products.length >= 2) {
            const lookImage = summerBanner.imageUrl || products[0].imageUrl;
            const lookProducts = products.slice(0, 4);
            return (
              <div
                style={{
                  backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                  borderColor: 'var(--theme-border-color, #E4D9C8)',
                  ...dynamicRadiusStyle,
                }}
                className="mb-10 border overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
              >
                <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-[360px]">
                  <ResilientImage
                    src={lookImage}
                    alt="Shop The Curated Look"
                    className="w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-0 flex items-end p-6"
                    style={{
                      background:
                        'linear-gradient(180deg, transparent 40%, rgba(12,12,16,0.82) 100%)',
                    }}
                  >
                    <div className="text-white space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F2D89B]">
                        Curated Edit
                      </p>
                      <h3 className="font-display text-2xl font-semibold text-white">
                        Shop the Complete Look
                      </h3>
                    </div>
                  </div>
                </div>
                <div className="lg:col-span-7 p-4 sm:p-6 flex flex-col justify-center gap-3">
                  {lookProducts.map((p) => (
                    <div
                      key={`look-${p.id}`}
                      style={{borderColor: 'var(--theme-border-color, #E4D9C8)'}}
                      className="flex items-center justify-between gap-3 pb-3 border-b last:border-b-0 last:pb-0"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectProduct(p.slug)}
                        className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                      >
                        <div className="store-fit-frame w-14 h-16 p-1 rounded border overflow-hidden shrink-0">
                          <ResilientImage
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="store-product-category text-[10px] uppercase tracking-wider">
                            {p.category}
                          </p>
                          <p className="store-product-title text-sm font-semibold truncate">
                            {p.name}
                          </p>
                          <p className="store-product-price text-xs font-bold tabular-nums">
                            {formatCurrency(p.salePrice, currency, rates)}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickAdd(p)}
                        className="store-btn-primary store-btn-add-to-cart px-3 py-1.5 text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          }

          if (showcaseBandMode === 'editorial_3_pillar' && categories.length >= 3) {
            return (
              <div className="mb-10 grid grid-cols-1 md:grid-cols-3 gap-4">
                {categories.slice(0, 3).map((cat) => (
                  <button
                    key={`pillar-${cat.id}`}
                    type="button"
                    onClick={() => onSelectCategory(cat.slug)}
                    style={{
                      borderColor: 'var(--theme-border-color, #E4D9C8)',
                      ...dynamicRadiusStyle,
                    }}
                    className="group relative min-h-[240px] border overflow-hidden flex items-end text-left cursor-pointer"
                  >
                    <ResilientImage
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, transparent 35%, rgba(12,14,18,0.82) 100%)',
                      }}
                    />
                    <div className="relative z-10 p-5 text-white space-y-1">
                      <h3 className="font-display text-2xl font-semibold text-white">{cat.name}</h3>
                      <p className="text-xs text-white/80 line-clamp-1">{cat.subtitle}</p>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#F2D89B] pt-1">
                        Shop Collection <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            );
          }

          return null;
        })();

        return (
          <section key={sec.id} id="catalog" className={`${pageWrapClass} pt-4`}>
            <SacredShowcaseHeader
              eyebrow="Sacred Collections"
              title="All Sacred Offerings"
              subtitle="Explore authentic Nepali Rudraksha beads, lost-wax Chola brass murtis, natural Karungali malas, and crystal Sphatik Shivlings curated for daily worship."
              extra={
                showHomeHeroCountdown && !summerBanner.enabled && pageCountdown ? (
                  <CountdownTimer
                    enabled={pageCountdown.enabled}
                    endsAt={pageCountdown.endsAt}
                    label={pageCountdown.label}
                    variant="showcase"
                  />
                ) : undefined
              }
              action={
                <button
                  type="button"
                  onClick={() => onSelectCategory('all')}
                  className="store-hyperlink inline-flex items-center gap-1.5 text-xs font-semibold hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Filter &amp; Sort Catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              }
            />

            {showcaseBandElement}

            {/* Interactive Category Nav Strip when enabled by Theme */}
            {categoryNavMode === 'collection_tabs' && (
              <div className="mb-6 flex flex-wrap items-center gap-2 border-b pb-3" style={{borderColor: 'var(--theme-border-color, #E4D9C8)'}}>
                {[
                  {key: 'all', label: 'All Highlights'},
                  {key: 'featured', label: 'Featured Bestsellers'},
                  ...categories.slice(0, 5).map((c) => ({key: c.name, label: c.name})),
                ].map((tab) => {
                  const isActive = activeCollectionTab === tab.key;
                  return (
                    <button
                      key={`coltab-${tab.key}`}
                      type="button"
                      onClick={() => setActiveCollectionTab(tab.key)}
                      style={
                        isActive
                          ? {
                              backgroundColor: 'var(--theme-accent, #7A241D)',
                              color: 'var(--theme-accent-fg, #FFFFFF)',
                            }
                          : {borderColor: 'var(--theme-border-color, #E4D9C8)'}
                      }
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        isActive ? '' : 'border hover:bg-black/5'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            )}

            {categoryNavMode === 'price_tiers' && (
              <div className="mb-6 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold mr-1">Shop by Budget:</span>
                {(
                  [
                    {key: 'all', label: 'All Budgets'},
                    {key: 'under_999', label: 'Under ₹999'},
                    {key: 'under_1999', label: 'Under ₹1,999'},
                    {key: 'premium', label: '₹2,000+ Signature'},
                  ] as const
                ).map((tier) => {
                  const isActive = priceTierFilter === tier.key;
                  return (
                    <button
                      key={`tier-${tier.key}`}
                      type="button"
                      onClick={() => setPriceTierFilter(tier.key)}
                      style={
                        isActive
                          ? {
                              backgroundColor: 'var(--theme-accent, #7A241D)',
                              color: 'var(--theme-accent-fg, #FFFFFF)',
                            }
                          : {borderColor: 'var(--theme-border-color, #E4D9C8)'}
                      }
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        isActive ? '' : 'border hover:bg-black/5'
                      }`}
                    >
                      {tier.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-10">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.slug)}
                  style={{
                    backgroundColor: 'var(--theme-cat-card-bg, var(--theme-surface-bg, #FAF7F2))',
                    borderColor: 'var(--theme-border-color, #E4D9C8)',
                    ...(isHeritageVault ? {} : dynamicRadiusStyle),
                  }}
                  className={`group text-center border hover:border-[#B58938] ${
                    isHeritageVault ? 'rounded-t-3xl rounded-b-xl' : ''
                  } overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col p-2.5`}
                >
                  <div
                    style={isHeritageVault ? undefined : dynamicRadiusStyle}
                    className={`store-fit-frame aspect-[4/3] w-full p-2 ${
                      isHeritageVault ? 'rounded-t-2xl rounded-b-md' : ''
                    } overflow-hidden border border-[#E4D9C8]/70 relative`}
                  >
                    <ResilientImage
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="pt-3.5 pb-2 px-2 flex flex-col items-center w-full flex-1">
                    {isHeritageVault && (
                      <span className="inline-flex items-center gap-1.5 mb-1.5" aria-hidden="true">
                        <span
                          className="w-5 h-px opacity-60"
                          style={{backgroundColor: 'var(--theme-cat-icon-line, #B58938)'}}
                        />
                        <span
                          className="w-1.5 h-1.5 rotate-45"
                          style={{backgroundColor: 'var(--theme-cat-icon-color, #7A241D)'}}
                        />
                        <span
                          className="w-5 h-px opacity-60"
                          style={{backgroundColor: 'var(--theme-cat-icon-line, #B58938)'}}
                        />
                      </span>
                    )}
                    <h3
                      style={{color: 'var(--theme-cat-card-title-color, #1F1A16)'}}
                      className="font-display text-lg sm:text-xl font-semibold transition-colors leading-tight"
                    >
                      {cat.name}
                    </h3>
                    <p
                      style={{color: 'var(--theme-cat-card-subtitle-color, #6B5E52)'}}
                      className="text-xs line-clamp-1 mt-0.5 mb-2"
                    >
                      {cat.subtitle}
                    </p>
                    {cat.countdownEnabled && (
                      <div className="w-full mt-auto pt-1">
                        <CountdownTimer
                          enabled={cat.countdownEnabled}
                          endsAt={cat.countdownEndsAt}
                          label={cat.countdownLabel || 'Batch Ends'}
                          variant="card"
                        />
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>

            {displayCatalogProducts.length > 0 ? (
              <div className={`grid ${mobileGridCls} sm:grid-cols-2 ${desktopGridCls} gap-3.5 sm:gap-6`}>
                {displayCatalogProducts.map((product) => renderProductCard(product))}
              </div>
            ) : (
              <div
                style={{
                  backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                  borderColor: 'var(--theme-border-color, #E4D9C8)',
                }}
                className="border rounded-xl p-8 text-center"
              >
                <p style={{color: 'var(--theme-muted-color, #6B5E52)'}} className="text-sm mb-3">
                  No offerings match this quick filter right now.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCollectionTab('all');
                    setPriceTierFilter('all');
                  }}
                  className="store-btn-primary px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Show All Offerings
                </button>
              </div>
            )}

            {getEffectiveAllOfferingsRows(homepage).map((row, rIdx) =>
              renderCategoryBannerRow(row, rIdx, false),
            )}
          </section>
        );
      }

      case 'category_shelf': {
        const cat = categories.find((c) => c.id === sec.categoryId);
        if (!cat || cat.showOnHome === false) return null;
        return renderCategoryBlock(cat, sec.id);
      }

      case 'custom_banner':
        return (
          <section key={sec.id} className="w-full">
            {sec.bannerLayout === 'split'
              ? renderSplitBannerPair(sec.banner, sec.bannerRight, true)
              : renderFullBanner(sec.banner, true)}
          </section>
        );

      case 'heritage_story': {
        const activeStoryBanners =
          homepage.storyBanners && homepage.storyBanners.length > 0
            ? homepage.storyBanners
            : [storyBanner];
        return (
          <section key={sec.id} className={`${pageWrapClass} pt-6 space-y-6`}>
            {activeStoryBanners.map((sb, sbIdx) => (
              <div
                key={sb.id || `story-${sbIdx}`}
                style={{
                  backgroundColor: 'var(--theme-story-bg, var(--theme-surface-bg, #FFFFFF))',
                  borderColor: 'var(--theme-border-color, #E4D9C8)',
                }}
                className="border rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
              >
                <div className="store-fit-frame lg:col-span-6 min-h-[260px] p-2">
                  <BannerMedia
                    mediaType={sb.mediaType}
                    imageUrl={sb.imageUrl}
                    videoUrl={sb.videoUrl}
                    alt={sb.title}
                    className="w-full h-full object-contain rounded-lg"
                  />
                </div>
                <div className="lg:col-span-6 p-6 sm:p-12 flex flex-col justify-center space-y-4">
                  <p
                    style={{color: 'var(--theme-story-eyebrow-color, #9A6F26)'}}
                    className="text-xs font-semibold tracking-[0.14em] uppercase"
                  >
                    {sb.eyebrow}
                  </p>
                  <h2
                    style={{color: 'var(--theme-h1-color, #1F1A16)'}}
                    className="font-display text-2xl sm:text-4xl font-semibold leading-tight"
                  >
                    {sb.title}
                  </h2>
                  <p
                    style={{color: 'var(--theme-story-body-color, var(--theme-body-color, #4A3F35))'}}
                    className="text-sm sm:text-base leading-relaxed"
                  >
                    {sb.body}
                  </p>
                  <p
                    style={{color: 'var(--theme-muted-color, #6B5E52)'}}
                    className="text-sm leading-relaxed"
                  >
                    {sb.secondaryBody}
                  </p>
                  <div
                    style={{borderColor: 'var(--theme-border-color, #F3ECE1)'}}
                    className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t"
                  >
                    <span
                      style={{color: 'var(--theme-accent, #7A241D)'}}
                      className="text-xs font-medium"
                    >
                      {sb.founderNote}
                    </span>
                    <button
                      type="button"
                      onClick={onOpenAbout}
                      className="store-hyperlink inline-flex items-center gap-1.5 text-xs font-semibold hover:underline cursor-pointer"
                    >
                      <span>Read Our Full Story</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </section>
        );
      }

      case 'google_reviews': {
        if (!googleReviews || !googleReviews.enabled) return null;
        const preset = getGoogleReviewStylePreset(googleReviews.styleId);
        const bgColor = googleReviews.bgColor || preset.bgColor;
        const cardBgColor = googleReviews.cardBgColor || preset.cardBgColor;
        const textColor = googleReviews.textColor || preset.textColor;
        const accentColor = googleReviews.accentColor || preset.accentColor;
        const mutedColor = preset.mutedColor;
        const borderColor = preset.borderColor;
        const arch = preset.archetype;

        const cardBorderStyleObj =
          arch.cardBorderStyle === 'double_gold'
            ? {border: `2px double ${accentColor}`, backgroundColor: cardBgColor, color: textColor}
            : arch.cardBorderStyle === 'top_accent'
              ? {
                  border: `1px solid ${borderColor}`,
                  borderTop: `3px solid ${accentColor}`,
                  backgroundColor: cardBgColor,
                  color: textColor,
                }
              : arch.cardBorderStyle === 'borderless_tint'
                ? {border: 'none', backgroundColor: cardBgColor, color: textColor}
                : {border: `1px solid ${borderColor}`, backgroundColor: cardBgColor, color: textColor};
        const shadowCls = arch.cardBorderStyle === 'shadow_soft' ? 'shadow-md' : '';
        const padCls = arch.compactCard ? 'p-4' : 'p-5';

        const renderGoogleCard = (rev: GoogleReviewItem, extraKey?: string) => (
          <article
            key={extraKey || rev.id}
            style={cardBorderStyleObj}
            className={`w-full ${arch.cardRadius} ${padCls} ${shadowCls} flex flex-col justify-between break-inside-avoid`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-0.5 text-[#F59E0B]">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${s <= rev.rating ? 'fill-current' : 'opacity-25'}`}
                    />
                  ))}
                </div>
                <span className="text-[11px]" style={{color: mutedColor}}>
                  {rev.relativeTime}
                </span>
              </div>
              <p className="text-sm leading-relaxed mb-4 opacity-90">
                &ldquo;{rev.reviewText}&rdquo;
              </p>
            </div>
            <div
              className="pt-3 flex items-center justify-between gap-2"
              style={{borderTop: `1px solid ${borderColor}`}}
            >
              <span className="text-xs font-semibold">{rev.reviewerName}</span>
              {rev.verifiedPurchase && (
                <span className="text-[11px] font-medium truncate" style={{color: accentColor}}>
                  {rev.verifiedPurchase}
                </span>
              )}
            </div>
          </article>
        );

        const googleLogoSvg = (
          <div
            style={{backgroundColor: cardBgColor, borderColor}}
            className="w-12 h-12 rounded-xl border flex items-center justify-center shrink-0"
          >
            <svg viewBox="0 0 24 24" className="w-7 h-7" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
          </div>
        );

        return (
          <section key={sec.id} className={`${pageWrapClass} pt-6`}>
            <div
              style={{backgroundColor: bgColor, color: textColor, borderColor}}
              className={`border ${arch.cardRadius} p-5 sm:p-9 space-y-7`}
            >
              {arch.headerAlignment === 'top_banner' && (
                <div
                  style={{backgroundColor: accentColor, color: preset.isDark ? '#1F1A16' : '#FFFFFF'}}
                  className="px-4 py-2 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs font-semibold"
                >
                  <span>Verified Google Business Rating · {googleReviews.rating.toFixed(1)} / 5.0</span>
                  <span>{googleReviews.totalReviews.toLocaleString('en-IN')} Authenticated Reviews</span>
                </div>
              )}

              <div
                className={`flex flex-col ${
                  arch.headerAlignment === 'center'
                    ? 'items-center text-center'
                    : 'md:flex-row md:items-center justify-between'
                } gap-5 pb-6`}
                style={{borderBottom: `1px solid ${borderColor}`}}
              >
                <div
                  className={`flex ${
                    arch.headerAlignment === 'center'
                      ? 'flex-col items-center'
                      : 'items-start sm:items-center'
                  } gap-4`}
                >
                  {googleLogoSvg}
                  <div>
                    <p
                      className="text-[11px] font-semibold uppercase tracking-[0.14em]"
                      style={{color: accentColor}}
                    >
                      Google Business Profile
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold">
                      {googleReviews.businessName}
                    </h2>
                    <div
                      className={`flex flex-wrap items-center gap-2.5 mt-1 ${
                        arch.headerAlignment === 'center' ? 'justify-center' : ''
                      }`}
                    >
                      <span className="text-lg font-bold tabular-nums">
                        {googleReviews.rating.toFixed(1)}
                      </span>
                      <div
                        className="flex items-center gap-0.5 text-[#F59E0B]"
                        aria-label={`${googleReviews.rating} out of 5 stars`}
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`w-4 h-4 ${
                              n <= Math.round(googleReviews.rating) ? 'fill-current' : 'opacity-30'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs tabular-nums" style={{color: mutedColor}}>
                        Based on {googleReviews.totalReviews.toLocaleString('en-IN')} Google reviews
                      </span>
                    </div>
                  </div>
                </div>

                {arch.showSummaryBars && (
                  <div className="w-full md:w-64 space-y-1 text-[11px] tabular-nums">
                    {[
                      {stars: 5, pct: 88},
                      {stars: 4, pct: 9},
                      {stars: 3, pct: 2},
                    ].map((row) => (
                      <div key={row.stars} className="flex items-center gap-2">
                        <span className="w-8 shrink-0 font-semibold">{row.stars}★</span>
                        <div className="flex-1 h-1.5 rounded-full bg-black/10 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{width: `${row.pct}%`, backgroundColor: accentColor}}
                          />
                        </div>
                        <span className="w-8 text-right opacity-75">{row.pct}%</span>
                      </div>
                    ))}
                  </div>
                )}

                {googleReviews.googleProfileUrl && (
                  <a
                    href={googleReviews.googleProfileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{backgroundColor: cardBgColor, color: textColor, borderColor}}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border rounded-md transition-opacity hover:opacity-85 whitespace-nowrap shrink-0 self-start md:self-center"
                  >
                    <span>View All on Google</span>
                    <ExternalLink className="w-3.5 h-3.5" style={{color: accentColor}} />
                  </a>
                )}
              </div>

              {arch.displayMode === 'carousel' && (
                <SlidingCarousel<GoogleReviewItem>
                  items={googleReviews.reviews}
                  label="Google Business Reviews"
                  intervalMs={4200}
                  renderCard={(rev) => renderGoogleCard(rev)}
                />
              )}

              {arch.displayMode === 'grid_3' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {googleReviews.reviews.map((rev) => renderGoogleCard(rev))}
                </div>
              )}

              {arch.displayMode === 'grid_2' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {googleReviews.reviews.map((rev) => renderGoogleCard(rev))}
                </div>
              )}

              {arch.displayMode === 'masonry' && (
                <div className="columns-1 md:columns-2 lg:columns-3 gap-5 space-y-5">
                  {googleReviews.reviews.map((rev) => renderGoogleCard(rev))}
                </div>
              )}

              {arch.displayMode === 'list_stack' && (
                <div className="space-y-3">
                  {googleReviews.reviews.map((rev) => renderGoogleCard(rev))}
                </div>
              )}

              {arch.displayMode === 'split_spotlight' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  <div
                    style={{borderColor, backgroundColor: cardBgColor, color: textColor}}
                    className={`lg:col-span-4 border ${arch.cardRadius} p-6 flex flex-col justify-center space-y-3`}
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{color: accentColor}}>
                      Overall Devotee Rating
                    </p>
                    <p className="font-display text-5xl font-bold tabular-nums">
                      {googleReviews.rating.toFixed(1)}
                    </p>
                    <div className="flex items-center gap-1 text-[#F59E0B]">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} className="w-5 h-5 fill-current" />
                      ))}
                    </div>
                    <p className="text-xs" style={{color: mutedColor}}>
                      Verified reviews from {googleReviews.totalReviews.toLocaleString('en-IN')} devotees across India &amp; abroad.
                    </p>
                  </div>
                  <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {googleReviews.reviews.slice(0, 4).map((rev) => renderGoogleCard(rev))}
                  </div>
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'testimonials': {
        const tCfg = homepage.testimonialConfig;
        const preset = getTestimonialStylePreset(tCfg?.styleId);
        const bgColor = tCfg?.bgColor || preset.bgColor;
        const cardBgColor = tCfg?.cardBgColor || preset.cardBgColor;
        const textColor = tCfg?.textColor || preset.textColor;
        const accentColor = tCfg?.accentColor || preset.accentColor;
        const mutedColor = preset.mutedColor;
        const borderColor = preset.borderColor;
        const arch = preset.archetype;

        const eyebrowText = tCfg?.eyebrow || 'Verified Devotee Stories';
        const headingText = tCfg?.heading || 'Trusted by Homes & Sanctuaries Across India';
        const subtitleText =
          tCfg?.subtitle || 'Auto-sliding devotee reflections · Hover or swipe to pause';

        const cardStyleObj =
          arch.cardBorderStyle === 'double_gold'
            ? {border: `2px double ${accentColor}`, backgroundColor: cardBgColor, color: textColor}
            : arch.cardBorderStyle === 'top_accent'
              ? {
                  border: `1px solid ${borderColor}`,
                  borderTop: `3px solid ${accentColor}`,
                  backgroundColor: cardBgColor,
                  color: textColor,
                }
              : arch.cardBorderStyle === 'borderless_tint'
                ? {border: 'none', backgroundColor: cardBgColor, color: textColor}
                : {border: `1px solid ${borderColor}`, backgroundColor: cardBgColor, color: textColor};
        const shadowCls = arch.cardBorderStyle === 'shadow_soft' ? 'shadow-md' : 'shadow-xs';
        const padCls = arch.compactCard ? 'p-5' : 'p-6';

        const renderTestimonialCard = (t: TestimonialItem, idxKey?: string) => (
          <article
            key={idxKey || t.id}
            style={cardStyleObj}
            className={`w-full ${arch.cardRadius} ${padCls} ${shadowCls} flex flex-col justify-between break-inside-avoid`}
          >
            <div>
              <Quote className="w-6 h-6 mb-3 opacity-80" style={{color: accentColor}} />
              <p className="text-sm leading-relaxed mb-5 italic opacity-90">&ldquo;{t.quote}&rdquo;</p>
            </div>
            <div className="pt-4" style={{borderTop: `1px solid ${borderColor}`}}>
              <p className="text-sm font-semibold">{t.customerName}</p>
              <p className="text-xs mt-0.5" style={{color: mutedColor}}>
                {t.locationRole} · <span style={{color: accentColor}}>{t.productPurchased}</span>
              </p>
            </div>
          </article>
        );

        return (
          <section key={sec.id} className={`${pageWrapClass} pt-6`}>
            <div
              style={{backgroundColor: bgColor, color: textColor, borderColor}}
              className={`border ${arch.cardRadius} p-5 sm:p-9 space-y-7`}
            >
              {arch.headerAlignment === 'top_banner' && (
                <div
                  style={{backgroundColor: accentColor, color: preset.isDark ? '#1F1A16' : '#FFFFFF'}}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-center uppercase tracking-[0.14em]"
                >
                  {eyebrowText}
                </div>
              )}

              <div
                className={`flex flex-col ${
                  arch.headerAlignment === 'center'
                    ? 'items-center text-center'
                    : 'sm:flex-row sm:items-end justify-between'
                } gap-3`}
              >
                <div>
                  <p
                    className="text-xs font-semibold tracking-[0.14em] uppercase mb-1"
                    style={{color: accentColor}}
                  >
                    {eyebrowText}
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold">{headingText}</h2>
                </div>
                <span className="text-xs" style={{color: mutedColor}}>
                  {subtitleText}
                </span>
              </div>

              {arch.displayMode === 'carousel' && (
                <SlidingCarousel<TestimonialItem>
                  items={testimonials}
                  label="Devotee Testimonials"
                  intervalMs={4600}
                  renderCard={(t) => renderTestimonialCard(t)}
                />
              )}

              {arch.displayMode === 'grid_3' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {testimonials.map((t) => renderTestimonialCard(t))}
                </div>
              )}

              {arch.displayMode === 'grid_2' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {testimonials.map((t) => renderTestimonialCard(t))}
                </div>
              )}

              {arch.displayMode === 'masonry' && (
                <div className="columns-1 md:columns-2 lg:columns-3 gap-5 space-y-5">
                  {testimonials.map((t) => renderTestimonialCard(t))}
                </div>
              )}

              {arch.displayMode === 'list_stack' && (
                <div className="space-y-3">
                  {testimonials.map((t) => renderTestimonialCard(t))}
                </div>
              )}

              {arch.displayMode === 'split_spotlight' && testimonials.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  <div className="lg:col-span-5 flex">
                    {renderTestimonialCard(testimonials[0], 'lead-testimonial')}
                  </div>
                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(testimonials.length > 1 ? testimonials.slice(1) : testimonials).map((t) =>
                      renderTestimonialCard(t),
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'elementor_section':
        if (!sec.elementorSection) return null;
        return (
          <ElementorSectionRenderer
            key={sec.id}
            sections={[sec.elementorSection]}
            products={products}
            currency={currency}
            rates={rates}
            onSelectProduct={onSelectProduct}
            onSelectCategory={onSelectCategory}
          />
        );

      default:
        return null;
    }
  }

  return (
    <div className="space-y-10 pb-16 relative z-20">
      {effectiveSections.map((sec) => renderSectionItem(sec))}
    </div>
  );
}
