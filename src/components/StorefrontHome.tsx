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
  Truck,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {
  formatCurrency,
  getDiscountPercent,
  slugify,
  type BannerBlock,
  type CategoryHighlight,
  type CurrencyCode,
  type GoogleReviewItem,
  type HomepageContent,
  type HomepageSectionItem,
  type Product,
  type TestimonialItem,
} from '../lib/storeTypes.ts';
import {buildEffectiveHomepageSections} from '../lib/themeAndBuilder.ts';
import {BannerMedia} from './BannerMedia.tsx';
import {CountdownTimer} from './CountdownTimer.tsx';
import {ResilientImage} from './ResilientImage.tsx';
import {ElementorSectionRenderer} from './RichContentAndElementor.tsx';
import {SacredShowcaseHeader} from './SacredArt.tsx';

interface StorefrontHomeProps {
  products: Product[];
  homepage: HomepageContent;
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  onSelectProduct: (slug: string) => void;
  onSelectCategory: (slug: string) => void;
  onQuickAdd: (product: Product) => void;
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
  onSelectProduct,
  onSelectCategory,
  onQuickAdd,
  onOpenAbout,
}: StorefrontHomeProps) {
  const {
    summerBanner,
    allSplitLeftBanner,
    allSplitRightBanner,
    categories,
    storyBanner,
    testimonials,
    googleReviews,
    pageCountdown,
  } = homepage;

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

  function renderProductCard(product: Product) {
    const discount = getDiscountPercent(product.regularPrice, product.salePrice);
    return (
      <article
        key={product.id}
        className="group bg-white border border-[#E4D9C8] rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-[#CDBEAA]"
      >
        <button
          type="button"
          onClick={() => onSelectProduct(product.slug)}
          className="relative aspect-[4/3] w-full bg-[#F3ECE1] overflow-hidden cursor-pointer block text-left"
        >
          <ResilientImage
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <div className="p-5 flex-1 flex flex-col">
          <div className="flex items-center gap-2 text-xs text-[#6B5E52] mb-1.5">
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span>{product.origin}</span>
            {product.badge && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#9A6F26] font-medium">{product.badge}</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSelectProduct(product.slug)}
            className="text-left font-display text-xl font-semibold text-[#1F1A16] group-hover:text-[#7A241D] transition-colors leading-snug mb-2 cursor-pointer"
          >
            {product.name}
          </button>

          <p className="text-sm text-[#6B5E52] line-clamp-2 mb-4">{product.shortDescription}</p>

          {product.countdownEnabled && (
            <CountdownTimer
              enabled={product.countdownEnabled}
              endsAt={product.countdownEndsAt}
              label={product.countdownLabel || 'Sacred Offer'}
              variant="card"
            />
          )}

          <div className="mt-auto pt-4 border-t border-[#F3ECE1] flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-base font-bold text-[#1F1A16]">
                {formatCurrency(product.salePrice, currency, rates)}
              </span>
              {product.regularPrice > product.salePrice && (
                <span className="text-xs text-[#8C7E70] line-through">
                  {formatCurrency(product.regularPrice, currency, rates)}
                </span>
              )}
              {discount > 0 && (
                <span className="text-xs font-semibold text-[#7A241D]">{discount}% off</span>
              )}
            </div>

            <button
              type="button"
              onClick={() => onQuickAdd(product)}
              disabled={product.stock <= (product.outOfStockThreshold ?? 0) && product.backorderMode !== 'allow'}
              className="px-3.5 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {product.stock > (product.outOfStockThreshold ?? 0)
                ? 'Add to Bag'
                : product.backorderMode === 'allow'
                  ? 'Backorder'
                  : 'Out of Stock'}
            </button>
          </div>
        </div>
      </article>
    );
  }

  function renderSplitBannerPair(left?: BannerBlock, right?: BannerBlock) {
    if (!left && !right) return null;
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
        {[left, right].map(
          (banner, i) =>
            banner && (
              <div
                key={`${banner.title}-${i}`}
                className="relative group rounded-xl overflow-hidden border border-[#E4D9C8] bg-[#1F1A16] min-h-[270px] sm:min-h-[330px] flex items-end"
              >
                <BannerMedia
                  mediaType={banner.mediaType}
                  imageUrl={banner.imageUrl}
                  videoUrl={banner.videoUrl}
                  alt={banner.title}
                  className="absolute inset-0 w-full h-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1F1A16]/90 via-[#1F1A16]/45 to-transparent" />
                <div className="relative z-10 p-6 sm:p-8 text-[#FAF7F2] space-y-2.5 max-w-lg">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E8C67A]">
                    {banner.eyebrow}
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold leading-tight">
                    {banner.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#E4D9C8] leading-relaxed">
                    {banner.subtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateBannerTarget(banner.targetCategory)}
                    className="inline-flex items-center gap-2 pt-1 text-xs font-semibold text-[#F2D89B] hover:text-white cursor-pointer"
                  >
                    <span>{banner.ctaLabel || 'Explore Collection'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ),
        )}
      </div>
    );
  }

  function renderFullBanner(banner?: BannerBlock) {
    if (!banner) return null;
    return (
      <div className="relative rounded-xl md:rounded-none min-[1501px]:rounded-xl overflow-hidden border md:border-x-0 md:border-y min-[1501px]:border border-[#E4D9C8] bg-[#1F1A16] mt-6 min-h-[250px] sm:min-h-[300px] flex items-center">
        <BannerMedia
          mediaType={banner.mediaType}
          imageUrl={banner.imageUrl}
          videoUrl={banner.videoUrl}
          alt={banner.title}
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1F1A16]/90 via-[#1F1A16]/65 to-[#1F1A16]/25" />
        <div className="relative z-10 p-6 sm:p-11 max-w-2xl space-y-3 text-[#FAF7F2]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#E8C67A]">
            {banner.eyebrow}
          </p>
          <h3 className="font-display text-2xl sm:text-4xl font-semibold leading-tight">
            {banner.title}
          </h3>
          <p className="text-sm text-[#E4D9C8] leading-relaxed">{banner.subtitle}</p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => navigateBannerTarget(banner.targetCategory)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#1F1A16] bg-[#FAF7F2] hover:bg-[#E8C67A] rounded-md transition-colors cursor-pointer"
            >
              <span>{banner.ctaLabel || 'Shop Collection'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  function renderCategoryBlock(cat: CategoryHighlight, key: string) {
    const catProducts = products
      .filter((p) => p.category.toLowerCase() === cat.name.toLowerCase())
      .slice(0, 3);

    return (
      <section
        key={key}
        className="w-full px-3.5 sm:px-5 md:px-0 min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto min-[1501px]:px-8 pt-10 pb-8 border-t border-[#E4D9C8]"
      >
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
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A241D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View All {cat.name}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          }
        />

        {catProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {catProducts.map((product) => renderProductCard(product))}
          </div>
        ) : (
          <div className="bg-white border border-[#E4D9C8] rounded-xl p-8 text-center">
            <p className="text-sm text-[#6B5E52]">
              No products added under <strong>{cat.name}</strong> yet. Add items in the Admin Panel
              to showcase them here.
            </p>
          </div>
        )}

        {renderSplitBannerPair(cat.splitLeftBanner, cat.splitRightBanner)}
        {renderFullBanner(cat.fullBanner)}
      </section>
    );
  }

  function renderSectionItem(sec: HomepageSectionItem) {
    if (sec.enabled === false) return null;

    switch (sec.type) {
      case 'hero_banner':
        if (!summerBanner.enabled) return null;
        return (
          <section
            key={sec.id}
            className="w-full px-3.5 sm:px-5 md:px-0 min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto min-[1501px]:px-8 pt-4 min-[1501px]:pt-7"
          >
            <div className="relative overflow-hidden rounded-xl md:rounded-none min-[1501px]:rounded-2xl border md:border-x-0 md:border-y min-[1501px]:border border-[#DFC99B] bg-[#F3ECE1] grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-xs">
              <div className="lg:col-span-6 p-6 sm:p-11 flex flex-col justify-center space-y-5">
                <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] uppercase text-[#9A6F26]">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{summerBanner.eyebrow}</span>
                </div>

                <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#1F1A16] leading-[1.08] [text-wrap:balance]">
                  {summerBanner.title}
                </h1>

                <p className="text-sm sm:text-base text-[#4A3F35] leading-relaxed">
                  {summerBanner.subtitle}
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
                    onClick={() => navigateBannerTarget(summerBanner.targetCategory)}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md transition-colors cursor-pointer"
                  >
                    <span>{summerBanner.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectCategory('all')}
                    className="px-5 py-3 text-sm font-semibold text-[#1F1A16] border border-[#CDBEAA] bg-white/80 hover:bg-white rounded-md transition-colors cursor-pointer"
                  >
                    Shop All Categories
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 min-h-[240px] lg:min-h-[380px] relative">
                <BannerMedia
                  mediaType={summerBanner.mediaType}
                  imageUrl={summerBanner.imageUrl}
                  videoUrl={summerBanner.videoUrl}
                  alt={summerBanner.title}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </section>
        );

      case 'trust_strip':
        return (
          <section
            key={sec.id}
            className="w-full px-3.5 sm:px-5 md:px-0 min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto min-[1501px]:px-8"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-5 border-y border-[#E4D9C8]">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-[#9A6F26] shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-[#1F1A16]">Government-Lab Certified</p>
                  <p className="text-xs text-[#6B5E52]">X-ray &amp; origin certificate in box</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Gift className="w-5 h-5 text-[#9A6F26] shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-[#1F1A16]">Free 5 Mukhi Rudraksha</p>
                  <p className="text-xs text-[#6B5E52]">On all prepaid orders (worth ₹841)</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Award className="w-5 h-5 text-[#9A6F26] shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-[#1F1A16]">Kashi Temple Energized</p>
                  <p className="text-xs text-[#6B5E52]">Optional Prana-Pratishtha in your Gotra</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Truck className="w-5 h-5 text-[#9A6F26] shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-[#1F1A16]">Shiprocket Tracked Delivery</p>
                  <p className="text-xs text-[#6B5E52]">Free pan-India dispatch with AWB</p>
                </div>
              </div>
            </div>
          </section>
        );

      case 'all_catalog':
        return (
          <section
            key={sec.id}
            id="catalog"
            className="w-full px-3.5 sm:px-5 md:px-0 min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto min-[1501px]:px-8 pt-4"
          >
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
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A241D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Filter &amp; Sort Catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              }
            />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-10">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.slug)}
                  className="group text-center bg-gradient-to-b from-[#FAF7F2] to-white border border-[#E4D9C8] hover:border-[#B58938] rounded-t-3xl rounded-b-xl overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col p-2.5"
                >
                  <div className="aspect-[4/3] w-full rounded-t-2xl rounded-b-md overflow-hidden bg-[#F3ECE1] border border-[#E4D9C8]/70 relative">
                    <ResilientImage
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.05]"
                    />
                  </div>
                  <div className="pt-3.5 pb-2 px-2 flex flex-col items-center w-full flex-1">
                    <span className="inline-flex items-center gap-1.5 mb-1.5" aria-hidden="true">
                      <span className="w-5 h-px bg-[#B58938]/60" />
                      <span className="w-1.5 h-1.5 rotate-45 bg-[#7A241D]" />
                      <span className="w-5 h-px bg-[#B58938]/60" />
                    </span>
                    <h3 className="font-display text-lg sm:text-xl font-semibold text-[#1F1A16] group-hover:text-[#7A241D] transition-colors leading-tight">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-[#6B5E52] line-clamp-1 mt-0.5 mb-2">{cat.subtitle}</p>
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
              {products.slice(0, 6).map((product) => renderProductCard(product))}
            </div>

            {renderSplitBannerPair(allSplitLeftBanner, allSplitRightBanner)}
          </section>
        );

      case 'category_shelf': {
        const cat = categories.find((c) => c.id === sec.categoryId);
        if (!cat || cat.showOnHome === false) return null;
        return renderCategoryBlock(cat, sec.id);
      }

      case 'custom_banner':
        return (
          <section
            key={sec.id}
            className="w-full px-3.5 sm:px-5 md:px-0 min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto min-[1501px]:px-8"
          >
            {sec.bannerLayout === 'split'
              ? renderSplitBannerPair(sec.banner, sec.bannerRight)
              : renderFullBanner(sec.banner)}
          </section>
        );

      case 'heritage_story':
        return (
          <section
            key={sec.id}
            className="w-full px-3.5 sm:px-5 md:px-0 min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto min-[1501px]:px-8 pt-6"
          >
            <div className="bg-white border md:border-x-0 md:border-y min-[1501px]:border border-[#E4D9C8] rounded-xl md:rounded-none min-[1501px]:rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-6 min-h-[260px]">
                <BannerMedia
                  mediaType={storyBanner.mediaType}
                  imageUrl={storyBanner.imageUrl}
                  videoUrl={storyBanner.videoUrl}
                  alt={storyBanner.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="lg:col-span-6 p-6 sm:p-12 flex flex-col justify-center space-y-4">
                <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#9A6F26]">
                  {storyBanner.eyebrow}
                </p>
                <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#1F1A16] leading-tight">
                  {storyBanner.title}
                </h2>
                <p className="text-sm sm:text-base text-[#4A3F35] leading-relaxed">{storyBanner.body}</p>
                <p className="text-sm text-[#6B5E52] leading-relaxed">{storyBanner.secondaryBody}</p>
                <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#F3ECE1]">
                  <span className="text-xs font-medium text-[#7A241D]">{storyBanner.founderNote}</span>
                  <button
                    type="button"
                    onClick={onOpenAbout}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F1A16] hover:text-[#7A241D] cursor-pointer"
                  >
                    <span>Read Our Full Story</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </section>
        );

      case 'google_reviews':
        if (!googleReviews || !googleReviews.enabled) return null;
        return (
          <section
            key={sec.id}
            className="w-full px-3.5 sm:px-5 md:px-0 min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto min-[1501px]:px-8 pt-6"
          >
            <div className="bg-white border md:border-x-0 md:border-y min-[1501px]:border border-[#E4D9C8] rounded-xl md:rounded-none min-[1501px]:rounded-2xl p-5 sm:p-9 space-y-7">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-6 border-b border-[#F3ECE1]">
                <div className="flex items-start sm:items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#FAF7F2] border border-[#E4D9C8] flex items-center justify-center shrink-0">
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
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9A6F26]">
                      Google Business Profile
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1A16]">
                      {googleReviews.businessName}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2.5 mt-1">
                      <span className="text-lg font-bold text-[#1F1A16] tabular-nums">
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
                      <span className="text-xs text-[#6B5E52] tabular-nums">
                        Based on {googleReviews.totalReviews.toLocaleString('en-IN')} Google reviews
                      </span>
                    </div>
                  </div>
                </div>

                {googleReviews.googleProfileUrl && (
                  <a
                    href={googleReviews.googleProfileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#1F1A16] bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#CDBEAA] rounded-md transition-colors whitespace-nowrap shrink-0 self-start md:self-center"
                  >
                    <span>View All on Google</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#7A241D]" />
                  </a>
                )}
              </div>

              <SlidingCarousel<GoogleReviewItem>
                items={googleReviews.reviews}
                label="Google Business Reviews"
                intervalMs={4200}
                renderCard={(rev) => (
                  <article className="w-full bg-[#FAF7F2]/80 border border-[#E4D9C8] rounded-xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-0.5 text-[#F59E0B]">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= rev.rating ? 'fill-current' : 'opacity-25'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[11px] text-[#8C7E70]">{rev.relativeTime}</span>
                      </div>
                      <p className="text-sm text-[#3A3027] leading-relaxed mb-4">
                        &ldquo;{rev.reviewText}&rdquo;
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#E4D9C8]/70 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1F1A16]">
                        {rev.reviewerName}
                      </span>
                      {rev.verifiedPurchase && (
                        <span className="text-[11px] text-[#9A6F26] font-medium truncate">
                          {rev.verifiedPurchase}
                        </span>
                      )}
                    </div>
                  </article>
                )}
              />
            </div>
          </section>
        );

      case 'testimonials':
        return (
          <section
            key={sec.id}
            className="w-full px-3.5 sm:px-5 md:px-0 min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto min-[1501px]:px-8 pt-6"
          >
            <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#9A6F26] mb-1">
                  Verified Devotee Stories
                </p>
                <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#1F1A16]">
                  Trusted by Homes &amp; Sanctuaries Across India
                </h2>
              </div>
              <span className="text-xs text-[#6B5E52]">
                Auto-sliding devotee reflections · Hover or swipe to pause
              </span>
            </div>

            <SlidingCarousel<TestimonialItem>
              items={testimonials}
              label="Devotee Testimonials"
              intervalMs={4600}
              renderCard={(t) => (
                <article className="w-full bg-white border border-[#E4D9C8] rounded-xl p-6 flex flex-col justify-between shadow-xs">
                  <div>
                    <Quote className="w-6 h-6 text-[#DFC99B] mb-3" />
                    <p className="text-sm text-[#3A3027] leading-relaxed mb-5 italic">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                  </div>
                  <div className="pt-4 border-t border-[#F3ECE1]">
                    <p className="text-sm font-semibold text-[#1F1A16]">{t.customerName}</p>
                    <p className="text-xs text-[#6B5E52] mt-0.5">
                      {t.locationRole} · <span className="text-[#9A6F26]">{t.productPurchased}</span>
                    </p>
                  </div>
                </article>
              )}
            />
          </section>
        );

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
