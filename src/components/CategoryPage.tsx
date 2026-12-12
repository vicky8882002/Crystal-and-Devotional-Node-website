import {ArrowUpDown, Search, Star, Truck} from 'lucide-react';
import {useMemo, useState} from 'react';
import {
  CURRENCY_META,
  formatCurrency,
  getDiscountPercent,
  slugify,
  type CategoryHighlight,
  type CurrencyCode,
  type FrontPageDesignConfig,
  type Product,
} from '../lib/storeTypes.ts';
import {CountdownTimer} from './CountdownTimer.tsx';
import {ResilientImage} from './ResilientImage.tsx';
import {SacredShowcaseHeader} from './SacredArt.tsx';

export type SortOrder = 'newest' | 'price_asc' | 'price_desc' | 'featured';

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
  onChangeCurrency,
  onSelectCategory,
  onSelectProduct,
  onQuickAdd,
  onBuyNow,
}: CategoryPageProps) {
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [searchQuery, setSearchQuery] = useState('');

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

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchesCat =
        !activeCategorySlug ||
        activeCategorySlug.toLowerCase() === 'all' ||
        (activeCategoryObj
          ? p.category.toLowerCase() === activeCategoryObj.name.toLowerCase()
          : slugify(p.category) === activeCategorySlug.toLowerCase() ||
            p.category.toLowerCase() === activeCategorySlug.toLowerCase());
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });

    if (sortOrder === 'price_asc') {
      return [...list].sort((a, b) => a.salePrice - b.salePrice);
    }
    if (sortOrder === 'price_desc') {
      return [...list].sort((a, b) => b.salePrice - a.salePrice);
    }
    if (sortOrder === 'featured') {
      return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return [...list].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [products, activeCategorySlug, activeCategoryObj, searchQuery, sortOrder]);

  return (
    <main className="w-full px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto py-10 space-y-8 relative z-20">
      {/* Category Header Banner */}
      <SacredShowcaseHeader
        eyebrow="Category Showcase"
        title={activeCategoryObj ? activeCategoryObj.name : 'All Sacred Offerings'}
        showSideIcons={activeCategoryObj ? activeCategoryObj.showSideIcons !== false : true}
        leftIconKey={activeCategoryObj?.leftIconKey || 'default_ornament'}
        rightIconKey={activeCategoryObj?.rightIconKey || 'default_ornament'}
        leftIconUrl={activeCategoryObj?.leftIconUrl}
        rightIconUrl={activeCategoryObj?.rightIconUrl}
        subtitle={
          activeCategoryObj
            ? activeCategoryObj.subtitle
            : 'Browse every authentic Rudraksha bead, Kumbakonam lost-wax brass idol, japa mala, and crystal Shivling—filter by category and sort from latest arrivals or lowest price.'
        }
        extra={
          activeCategoryObj?.countdownEnabled ? (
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
          ) : undefined
        }
      />

      {/* Dynamic Category Tabs + Sort + Search + Currency */}
      <section className="flex flex-col gap-4 pb-6 border-b border-[#E4D9C8]">
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F3ECE1] border border-[#E4D9C8] rounded-lg w-fit">
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
              !activeCategoryObj
                ? 'bg-white text-[#7A241D] shadow-xs'
                : 'text-[#6B5E52] hover:text-[#1F1A16]'
            }`}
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
                className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'bg-white text-[#7A241D] shadow-xs'
                    : 'text-[#6B5E52] hover:text-[#1F1A16]'
                }`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-medium text-[#6B5E52]">
            Showing <strong className="text-[#1F1A16]">{filteredAndSorted.length}</strong> sacred
            item(s)
          </p>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#6B5E52] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search in category..."
                aria-label="Search products in category"
                className="w-full sm:w-52 pl-9 pr-3 py-2 text-xs bg-white border border-[#E4D9C8] rounded-md text-[#1F1A16] placeholder:text-[#8C7E70] focus:outline-none focus:border-[#9A6F26]"
              />
            </div>

            {/* Sort Selector: New to Latest, Low to High, High to Low */}
            <div className="flex items-center gap-2 bg-white border border-[#E4D9C8] rounded-md px-3 py-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#9A6F26]" />
              <label htmlFor="category-sort" className="text-xs font-semibold text-[#6B5E52]">
                Sort:
              </label>
              <select
                id="category-sort"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                className="text-xs font-semibold text-[#1F1A16] bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="newest">New to Latest (Newest First)</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="featured">Featured Offerings</option>
              </select>
            </div>

            {/* Currency Switcher */}
            <div className="flex items-center gap-1 p-1 bg-[#F3ECE1] border border-[#E4D9C8] rounded-md">
              {(enabledCurrencies.length > 0 ? enabledCurrencies : (['INR'] as CurrencyCode[])).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeCurrency(code)}
                  className={`px-2 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    currency === code
                      ? 'bg-white text-[#7A241D] shadow-xs'
                      : 'text-[#6B5E52] hover:text-[#1F1A16]'
                  }`}
                >
                  {code} {CURRENCY_META[code].symbol}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Product Grid */}
      {filteredAndSorted.length === 0 ? (
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-12 text-center">
          <p className="font-display text-2xl text-[#1F1A16] mb-2">
            No products found in this category yet
          </p>
          <p className="text-sm text-[#6B5E52] mb-5">
            Add products under &ldquo;{activeCategoryObj?.name || activeCategorySlug}&rdquo; from
            the Admin Panel or browse all categories.
          </p>
          <button
            type="button"
            onClick={() => {
              onSelectCategory('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#1F1A16] rounded-md cursor-pointer"
          >
            View All Offerings
          </button>
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            frontPageDesign?.gridColumnsDesktop === 2
              ? 'lg:grid-cols-2'
              : frontPageDesign?.gridColumnsDesktop === 5
                ? 'lg:grid-cols-5'
                : frontPageDesign?.gridColumnsDesktop === 4
                  ? 'lg:grid-cols-4'
                  : 'lg:grid-cols-3'
          } gap-6 sm:gap-7`}
        >
          {filteredAndSorted.map((product) => {
            const discount = getDiscountPercent(product.regularPrice, product.salePrice);
            const cardStyle = frontPageDesign?.cardStyle || 'artisan_editorial';
            const cardElevation =
              frontPageDesign?.surfaceElevation === 'bold_border'
                ? 'border-2 shadow-none'
                : frontPageDesign?.surfaceElevation === 'soft_shadow'
                  ? 'border shadow-sm'
                  : 'border shadow-none';
            const radiusStyle = {borderRadius: `${frontPageDesign?.cardRadiusPx ?? 12}px`};
            const aspectCls =
              frontPageDesign?.cardAspect === '4/5'
                ? 'aspect-[4/5]'
                : frontPageDesign?.cardAspect === '1/1'
                  ? 'aspect-square'
                  : frontPageDesign?.cardAspect === '3/4'
                    ? 'aspect-[3/4]'
                    : 'aspect-[4/3]';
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
                  ...radiusStyle,
                  backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                  borderColor: 'var(--theme-border-color, #E4D9C8)',
                }}
                className={`fp-product-card group ${cardElevation} overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md`}
              >
                <div className={`relative ${aspectCls} w-full bg-[#F3ECE1] overflow-hidden`}>
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product.slug)}
                    className="w-full h-full cursor-pointer block text-left"
                  >
                    <ResilientImage
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>
                  {cardStyle === 'fashion_lookbook' && showAdd && (
                    <div className="hidden md:flex absolute inset-x-3 bottom-3 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
                      <button
                        type="button"
                        disabled={unavailable}
                        onClick={() => onQuickAdd(product)}
                        className="store-btn-primary store-btn-add-to-cart w-full py-2 text-xs font-semibold shadow-md cursor-pointer disabled:opacity-50"
                      >
                        {unavailable ? 'Out of Stock' : 'Quick Add to Bag'}
                      </button>
                    </div>
                  )}
                </div>

                <div className={`${cardStyle === 'marketplace_dense' || cardStyle === 'value_social_card' ? 'p-3.5' : 'p-5'} flex-1 flex flex-col`}>
                  <div className="store-product-category flex items-center gap-2 text-xs mb-1.5">
                    <span>{product.category}</span>
                    {cardStyle !== 'value_social_card' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{product.origin}</span>
                      </>
                    )}
                    {product.badge && cardStyle !== 'marketplace_dense' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="store-product-badge font-medium">{product.badge}</span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProduct(product.slug)}
                    className={`store-product-title text-left font-display ${
                      cardStyle === 'streetwear_drop'
                        ? 'text-lg uppercase font-bold tracking-tight'
                        : cardStyle === 'marketplace_dense' || cardStyle === 'value_social_card'
                          ? 'text-base font-semibold line-clamp-2'
                          : 'text-xl font-semibold'
                    } transition-colors leading-snug mb-2 cursor-pointer`}
                  >
                    {product.name}
                  </button>

                  {cardStyle === 'marketplace_dense' && (
                    <div className="flex items-center gap-1.5 text-xs tabular-nums mb-2">
                      <span className="inline-flex items-center gap-0.5 font-semibold text-[#D97706]">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {product.featured ? '4.9' : '4.7'}
                      </span>
                      <span className="store-product-excerpt opacity-75">· Verified Certified</span>
                    </div>
                  )}

                  {cardStyle === 'value_social_card' && (
                    <div className="store-product-excerpt text-[11px] flex items-center gap-1.5 mb-2">
                      <Truck className="w-3 h-3 shrink-0" />
                      <span className="truncate">Free Delivery &amp; COD Eligible</span>
                    </div>
                  )}

                  {cardStyle !== 'fashion_lookbook' &&
                    cardStyle !== 'marketplace_dense' &&
                    cardStyle !== 'value_social_card' &&
                    (product.countdownEnabled ? (
                      <>
                        <p className="store-product-excerpt text-sm line-clamp-2 mb-4">
                          {product.shortDescription}
                        </p>
                        <CountdownTimer
                          enabled={product.countdownEnabled}
                          endsAt={product.countdownEndsAt}
                          label={product.countdownLabel || 'Sacred Offer'}
                          variant="card"
                        />
                      </>
                    ) : (
                      <p className="store-product-excerpt text-sm line-clamp-3 leading-relaxed mb-4 flex-1">
                        {product.shortDescription}
                      </p>
                    ))}

                  <div
                    style={{borderColor: 'var(--theme-border-color, #F3ECE1)'}}
                    className="mt-auto pt-3.5 border-t flex items-center justify-between gap-2 flex-wrap"
                  >
                    <div className="flex items-baseline gap-2 tabular-nums">
                      <span className="store-product-price text-base font-bold">
                        {formatCurrency(product.salePrice, currency, rates)}
                      </span>
                      {product.regularPrice > product.salePrice && (
                        <span className="store-product-regular-price text-xs line-through">
                          {formatCurrency(product.regularPrice, currency, rates)}
                        </span>
                      )}
                      {discount > 0 && (
                        <span className="store-product-discount text-xs font-semibold">
                          {discount}% off
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {cardStyle !== 'fashion_lookbook' && (
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product.slug)}
                          className="store-secondary-btn px-2.5 py-1.5 text-xs font-semibold border rounded transition-colors cursor-pointer"
                        >
                          View
                        </button>
                      )}
                      {showAdd && (
                        <button
                          type="button"
                          onClick={() => onQuickAdd(product)}
                          disabled={unavailable}
                          className="store-btn-primary store-btn-add-to-cart px-3 py-1.5 text-xs disabled:opacity-50 transition-all cursor-pointer"
                        >
                          {product.stock > (product.outOfStockThreshold ?? 0)
                            ? 'Add to Cart'
                            : product.backorderMode === 'allow'
                              ? 'Backorder'
                              : 'Out of Stock'}
                        </button>
                      )}
                      {showBuy && onBuyNow && !unavailable && (
                        <button
                          type="button"
                          onClick={() => onBuyNow(product)}
                          className={`store-btn-buy-now px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                            showAdd
                              ? 'store-secondary-btn border'
                              : 'store-btn-primary'
                          }`}
                        >
                          Buy Now
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
