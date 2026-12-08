import {
  Bell,
  CheckCircle2,
  ChevronRight,
  Download,
  ExternalLink,
  Gift,
  Layers,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import {useEffect, useMemo, useState, type FormEvent} from 'react';
import {
  CURRENCY_META,
  formatCurrency,
  formatINR,
  getDiscountPercent,
  type AttributeOptionTerm,
  type CourierEstimate,
  type CurrencyCode,
  type Product,
  type ProductAttribute,
  type ProductReview,
  type ReviewsSettingsConfig,
} from '../lib/storeTypes.ts';
import {CountdownTimer} from './CountdownTimer.tsx';
import {ResilientImage} from './ResilientImage.tsx';

function getNormalizedTerms(attr: ProductAttribute): AttributeOptionTerm[] {
  if (attr.terms && attr.terms.length > 0) return attr.terms;
  return (attr.options || []).map((label) => ({label}));
}

function buildInitialOptions(prod: Product): Record<string, string> {
  const enVars = prod.variants.filter((v) => v.enabled !== false);
  const attrs = (prod.attributes || []).filter(
    (a) =>
      a.usedForVariations !== false &&
      ((a.terms && a.terms.length > 0) || (a.options && a.options.length > 0)),
  );
  const initial: Record<string, string> = {};
  const firstAttrs = enVars[0]?.attributes || {};
  for (const a of attrs) {
    const terms = getNormalizedTerms(a);
    const matchFirst = firstAttrs[a.name];
    if (matchFirst && terms.some((t) => t.label.toLowerCase() === matchFirst.toLowerCase())) {
      initial[a.name] =
        terms.find((t) => t.label.toLowerCase() === matchFirst.toLowerCase())?.label ||
        terms[0]?.label ||
        '';
    } else if (terms[0]?.label) {
      initial[a.name] = terms[0].label;
    }
  }
  return initial;
}

interface ProductDetailViewProps {
  websiteName?: string;
  product: Product;
  allProducts?: Product[];
  relatedProducts: Product[];
  currency: CurrencyCode;
  enabledCurrencies?: CurrencyCode[];
  rates: Record<CurrencyCode, number>;
  reviewsConfig?: ReviewsSettingsConfig;
  initialReviewToken?: string;
  initialOrderNumber?: string;
  onChangeCurrency: (c: CurrencyCode) => void;
  onBackHome: () => void;
  onSelectProduct: (slug: string) => void;
  onAddToCart: (
    product: Product,
    variantId: string,
    quantity: number,
    openCheckout?: boolean,
    selectedOptions?: Record<string, string>,
    customVariantLabel?: string,
  ) => void;
}

export function ProductDetailView({
  websiteName = 'Advitya Sanatani Store',
  product,
  allProducts = [],
  relatedProducts,
  currency,
  enabledCurrencies = ['INR', 'USD', 'EUR', 'GBP'],
  rates,
  reviewsConfig = {enabled: true, verifiedBuyersOnly: false, requireAdminApproval: true},
  initialReviewToken = '',
  initialOrderNumber = '',
  onChangeCurrency,
  onBackHome,
  onSelectProduct,
  onAddToCart,
}: ProductDetailViewProps) {
  const enabledVariants = useMemo(
    () => product.variants.filter((v) => v.enabled !== false),
    [product.variants],
  );
  const selectableAttributes = useMemo(
    () =>
      (product.attributes || []).filter(
        (a) =>
          a.usedForVariations !== false &&
          ((a.terms && a.terms.length > 0) || (a.options && a.options.length > 0)),
      ),
    [product.attributes],
  );

  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(() =>
    buildInitialOptions(product),
  );
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants.find((v) => v.enabled !== false)?.id || product.variants[0]?.id || 'var-standard',
  );
  const [selectedImage, setSelectedImage] = useState(
    product.variants.find((v) => v.enabled !== false)?.imageUrl || product.imageUrl,
  );
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'significance' | 'specs' | 'vidhi'>('significance');

  // Shiprocket PIN code check state
  const [pinCode, setPinCode] = useState('');
  const [checkingPin, setCheckingPin] = useState(false);
  const [couriers, setCouriers] = useState<CourierEstimate[]>([]);
  const [pinError, setPinError] = useState('');

  // Product Notification subscription state
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifyMsg, setNotifyMsg] = useState('');

  // Verified Product Reviews state
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [revName, setRevName] = useState('');
  const [revEmail, setRevEmail] = useState('');
  const [revOrderNo, setRevOrderNo] = useState(initialOrderNumber);
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revMsg, setRevMsg] = useState('');
  const [revErr, setRevErr] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);

  const matchedVariantByOptions = useMemo(() => {
    if (selectableAttributes.length === 0) return undefined;
    return enabledVariants.find(
      (v) =>
        v.attributes &&
        selectableAttributes.every((a) => {
          const chosen = selectedOptions[a.name];
          if (!chosen) return true;
          return String(v.attributes?.[a.name] || '').toLowerCase() === chosen.toLowerCase();
        }),
    );
  }, [selectableAttributes, enabledVariants, selectedOptions]);

  const activeVariant =
    matchedVariantByOptions ||
    enabledVariants.find((v) => v.id === selectedVariantId) ||
    enabledVariants[0] ||
    product.variants[0];

  const selectedTermList = useMemo(() => {
    const list: Array<{attrName: string; term: AttributeOptionTerm}> = [];
    for (const a of selectableAttributes) {
      const val = selectedOptions[a.name];
      if (!val) continue;
      const term = getNormalizedTerms(a).find((t) => t.label.toLowerCase() === val.toLowerCase());
      if (term) list.push({attrName: a.name, term});
    }
    return list;
  }, [selectableAttributes, selectedOptions]);

  const termPriceDelta = useMemo(() => {
    if (matchedVariantByOptions) return 0;
    return selectedTermList.reduce((acc, entry) => acc + (entry.term.priceDelta || 0), 0);
  }, [matchedVariantByOptions, selectedTermList]);

  const effectivePriceDelta = (activeVariant?.priceDelta || 0) + termPriceDelta;

  const customVariantLabel = useMemo(() => {
    if (selectableAttributes.length > 0) {
      const parts = selectableAttributes
        .map((a) => (selectedOptions[a.name] ? `${a.name}: ${selectedOptions[a.name]}` : ''))
        .filter(Boolean);
      if (parts.length > 0) return parts.join(' · ');
    }
    return activeVariant?.label || '';
  }, [selectableAttributes, selectedOptions, activeVariant]);

  // Auto-reset when product changes
  useEffect(() => {
    const enVars = product.variants.filter((v) => v.enabled !== false);
    const firstVar = enVars[0] || product.variants[0];
    const initOpts = buildInitialOptions(product);
    setSelectedOptions(initOpts);
    setSelectedVariantId(firstVar?.id || 'var-standard');

    let initTermImg = '';
    for (const a of product.attributes || []) {
      if (a.usedForVariations === false) continue;
      const val = initOpts[a.name];
      if (!val) continue;
      const term = getNormalizedTerms(a).find((t) => t.label.toLowerCase() === val.toLowerCase());
      if (term?.imageUrl) {
        initTermImg = term.imageUrl;
        break;
      }
    }
    setSelectedImage(
      firstVar?.imageUrl ||
        firstVar?.galleryUrls?.[0] ||
        initTermImg ||
        product.imageUrl,
    );
    setQuantity(1);
    setCouriers([]);
    setPinError('');
    setNotifyMsg('');
    setRevMsg('');
    setRevErr('');
  }, [product]);

  // Variation Gallery: swaps automatically when selecting a variant or option term
  const gallery = useMemo(() => {
    const urls: string[] = [];
    if (activeVariant?.imageUrl) urls.push(activeVariant.imageUrl);
    if (Array.isArray(activeVariant?.galleryUrls)) {
      for (const u of activeVariant.galleryUrls) {
        if (u && !urls.includes(u)) urls.push(u);
      }
    }
    for (const entry of selectedTermList) {
      if (entry.term.imageUrl && !urls.includes(entry.term.imageUrl)) {
        urls.push(entry.term.imageUrl);
      }
      if (Array.isArray(entry.term.galleryUrls)) {
        for (const u of entry.term.galleryUrls) {
          if (u && !urls.includes(u)) urls.push(u);
        }
      }
    }
    if (product.imageUrl && !urls.includes(product.imageUrl)) urls.push(product.imageUrl);
    if (Array.isArray(product.galleryUrls)) {
      for (const u of product.galleryUrls) {
        if (u && !urls.includes(u)) urls.push(u);
      }
    }
    return urls.length > 0 ? urls : [product.imageUrl];
  }, [product, activeVariant, selectedTermList]);

  function handleSelectVariant(variantId: string) {
    setSelectedVariantId(variantId);
    const v = enabledVariants.find((item) => item.id === variantId) || product.variants.find((item) => item.id === variantId);
    if (v?.attributes && selectableAttributes.length > 0) {
      setSelectedOptions((prev) => ({...prev, ...v.attributes}));
    }
    if (v?.imageUrl) {
      setSelectedImage(v.imageUrl);
    } else if (v?.galleryUrls && v.galleryUrls.length > 0) {
      setSelectedImage(v.galleryUrls[0]);
    } else {
      setSelectedImage(product.imageUrl);
    }
  }

  function handleSelectOptionValue(attrName: string, optionLabel: string) {
    const nextOpts = {...selectedOptions, [attrName]: optionLabel};
    setSelectedOptions(nextOpts);

    const matched = enabledVariants.find(
      (v) =>
        v.attributes &&
        selectableAttributes.every((a) => {
          const chosen = nextOpts[a.name];
          if (!chosen) return true;
          return String(v.attributes?.[a.name] || '').toLowerCase() === chosen.toLowerCase();
        }),
    );
    if (matched) {
      setSelectedVariantId(matched.id);
    }

    const clickedAttr = selectableAttributes.find((a) => a.name === attrName);
    const clickedTerm = clickedAttr
      ? getNormalizedTerms(clickedAttr).find(
          (t) => t.label.toLowerCase() === optionLabel.toLowerCase(),
        )
      : undefined;

    if (clickedTerm?.imageUrl) {
      setSelectedImage(clickedTerm.imageUrl);
    } else if (clickedTerm?.galleryUrls && clickedTerm.galleryUrls.length > 0) {
      setSelectedImage(clickedTerm.galleryUrls[0]);
    } else if (matched?.imageUrl) {
      setSelectedImage(matched.imageUrl);
    } else if (matched?.galleryUrls && matched.galleryUrls.length > 0) {
      setSelectedImage(matched.galleryUrls[0]);
    } else {
      let fallbackTermImg = '';
      for (const a of selectableAttributes) {
        const val = nextOpts[a.name];
        const t = getNormalizedTerms(a).find(
          (x) => x.label.toLowerCase() === String(val || '').toLowerCase(),
        );
        if (t?.imageUrl) {
          fallbackTermImg = t.imageUrl;
          break;
        }
      }
      setSelectedImage(fallbackTermImg || product.imageUrl);
    }
  }

  // Load published reviews when reviewsConfig.enabled is true
  useEffect(() => {
    if (!reviewsConfig.enabled) {
      setReviews([]);
      setAverageRating(0);
      return;
    }
    let cancelled = false;
    fetch(`/api/products/${encodeURIComponent(product.id)}/reviews`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: {reviews?: ProductReview[]; averageRating?: number} | null) => {
        if (!cancelled && data) {
          setReviews(data.reviews || []);
          setAverageRating(data.averageRating || 0);
        }
      })
      .catch(() => {
        if (!cancelled) setReviews([]);
      });
    return () => {
      cancelled = true;
    };
  }, [product.id, reviewsConfig.enabled]);

  // Google Search Structured Data (JSON-LD Product + AggregateRating + Review)
  useEffect(() => {
    const scriptId = 'product-structured-json-ld';
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();

    const effectivePrice = Math.max(1, product.salePrice + effectivePriceDelta);
    const effectiveStock =
      typeof activeVariant?.stock === 'number' ? activeVariant.stock : product.stock;
    const isAvailable =
      effectiveStock > (product.outOfStockThreshold ?? 0) || product.backorderMode === 'allow';

    const schema: Record<string, unknown> = {
      '@context': 'https://schema.org/',
      '@type': 'Product',
      name: product.name,
      image: gallery,
      description: product.shortDescription || product.description,
      sku: activeVariant?.sku || product.sku,
      brand: {
        '@type': 'Brand',
        name: websiteName,
      },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: effectivePrice,
        availability: isAvailable
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
        url: typeof window !== 'undefined' ? window.location.href : '',
      },
    };

    if (reviewsConfig.enabled && reviews.length > 0) {
      schema.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: averageRating || 5,
        reviewCount: reviews.length,
      };
      schema.review = reviews.slice(0, 10).map((r) => ({
        '@type': 'Review',
        author: {'@type': 'Person', name: r.customerName},
        datePublished: r.createdAt.slice(0, 10),
        reviewBody: r.comment,
        name: r.title,
        reviewRating: {
          '@type': 'Rating',
          ratingValue: r.rating,
          bestRating: 5,
          worstRating: 1,
        },
      }));
    }

    const script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.text = JSON.stringify(schema);
    document.head.appendChild(script);
    return () => {
      document.getElementById(scriptId)?.remove();
    };
  }, [product, activeVariant, effectivePriceDelta, gallery, reviews, averageRating, reviewsConfig.enabled, websiteName]);

  const finalSalePrice = Math.max(1, product.salePrice + effectivePriceDelta);
  const finalRegularPrice = Math.max(
    finalSalePrice,
    product.regularPrice + effectivePriceDelta,
  );
  const discount = getDiscountPercent(finalRegularPrice, finalSalePrice);

  const effectiveStock =
    typeof activeVariant?.stock === 'number' ? activeVariant.stock : product.stock;
  const outThreshold = product.outOfStockThreshold ?? 0;
  const lowThreshold = product.lowStockThreshold ?? 3;
  const backorderMode = product.backorderMode || 'deny';
  const canPurchase = effectiveStock > outThreshold || backorderMode === 'allow';
  const isLowStock = effectiveStock > outThreshold && effectiveStock <= lowThreshold;

  const productPool = allProducts.length > 0 ? allProducts : [product, ...relatedProducts];
  const upsellProducts = (product.upsellProductIds || [])
    .map((id) => productPool.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));
  const groupedChildren =
    product.productType === 'grouped' && product.groupedProductIds
      ? product.groupedProductIds
          .map((id) => productPool.find((p) => p.id === id))
          .filter((p): p is Product => Boolean(p))
      : [];

  const activeCurrencies: CurrencyCode[] =
    enabledCurrencies.length > 0 ? enabledCurrencies : ['INR'];

  async function handlePinCheck(e: FormEvent) {
    e.preventDefault();
    setPinError('');
    setCouriers([]);
    if (!/^\d{6}$/.test(pinCode.trim())) {
      setPinError('Enter a valid 6-digit PIN code.');
      return;
    }
    setCheckingPin(true);
    try {
      const res = await fetch('/api/shipping/serviceability', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({pinCode: pinCode.trim()}),
      });
      const data = (await res.json()) as {couriers?: CourierEstimate[]; error?: string};
      if (!res.ok || !data.couriers) {
        setPinError(data.error || 'Unable to check PIN code.');
        return;
      }
      setCouriers(data.couriers);
    } catch {
      setPinError('Network error checking Shiprocket serviceability.');
    } finally {
      setCheckingPin(false);
    }
  }

  async function handleNotifySubmit(e: FormEvent) {
    e.preventDefault();
    setNotifyMsg('');
    const res = await fetch('/api/notifications/subscribe', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        email: notifyEmail,
        productId: product.id,
        type: effectiveStock > outThreshold ? 'new_arrival' : 'restock',
      }),
    });
    const data = (await res.json()) as {message?: string; error?: string};
    if (res.ok) {
      setNotifyMsg(data.message || 'Subscribed to email alerts for this product.');
      setNotifyEmail('');
    } else {
      setNotifyMsg(data.error || 'Please enter a valid email address.');
    }
  }

  async function handleReviewSubmit(e: FormEvent) {
    e.preventDefault();
    setRevErr('');
    setRevMsg('');
    setRevSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          productId: product.id,
          customerName: revName,
          customerEmail: revEmail,
          orderNumber: revOrderNo,
          verificationToken: initialReviewToken,
          rating: revRating,
          title: revTitle,
          comment: revComment,
        }),
      });
      const data = (await res.json()) as {
        review?: ProductReview;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setRevErr(data.error || 'Could not submit review.');
        return;
      }
      setRevMsg(data.message || 'Review submitted.');
      setRevTitle('');
      setRevComment('');
      if (data.review && data.review.status === 'published') {
        setReviews((prev) => [data.review!, ...prev]);
      }
    } catch {
      setRevErr('Network error submitting review.');
    } finally {
      setRevSubmitting(false);
    }
  }

  return (
    <main className="w-full px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto py-8 lg:py-12">
      {/* Breadcrumb & Currency Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <nav className="flex items-center gap-2 text-xs text-[#6B5E52]" aria-label="Breadcrumb">
          <button
            type="button"
            onClick={onBackHome}
            className="hover:text-[#1F1A16] transition-colors cursor-pointer"
          >
            Home
          </button>
          <ChevronRight className="w-3.5 h-3.5" />
          <span>{product.category}</span>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-[#1F1A16] font-medium truncate">{product.name}</span>
        </nav>

        <div className="flex items-center gap-1 p-1 bg-[#F3ECE1] border border-[#E4D9C8] rounded-md">
          {activeCurrencies.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => onChangeCurrency(code)}
              className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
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

      {/* Two-Column Sticky PDP Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-6 lg:sticky lg:top-28 space-y-4">
          <div className="aspect-[4/3] w-full bg-[#F3ECE1] border border-[#E4D9C8] rounded-xl overflow-hidden">
            <ResilientImage
              src={selectedImage}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>

          {gallery.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImage(imgUrl)}
                  className={`aspect-[4/3] rounded-md overflow-hidden border transition-all cursor-pointer ${
                    selectedImage === imgUrl
                      ? 'border-[#7A241D] ring-1 ring-[#7A241D]'
                      : 'border-[#E4D9C8] opacity-80 hover:opacity-100'
                  }`}
                >
                  <ResilientImage
                    src={imgUrl}
                    alt={`${product.name} view ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5E52] mb-2">
              <span>{product.origin}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">SKU: {activeVariant?.sku || product.sku}</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  effectiveStock > outThreshold
                    ? isLowStock
                      ? 'text-[#B58938] font-semibold'
                      : 'text-[#2E6F40] font-medium'
                    : backorderMode === 'allow'
                      ? 'text-[#9A6F26] font-semibold'
                      : 'text-[#7A241D] font-medium'
                }
              >
                {effectiveStock > outThreshold
                  ? isLowStock
                    ? `Low Stock (${effectiveStock} left)`
                    : `In Stock (${effectiveStock} ready)`
                  : backorderMode === 'allow'
                    ? 'Available on Backorder'
                    : 'Out of Stock'}
              </span>
              {product.productType && product.productType !== 'simple' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="uppercase tracking-wider text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F3ECE1] text-[#7A241D]">
                    {product.productType}
                  </span>
                </>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1A16] leading-tight mb-2 [text-wrap:balance]">
              {product.name}
            </h1>

            {reviewsConfig.enabled && reviews.length > 0 && (
              <div className="flex items-center gap-2 mb-3">
                <div className="flex items-center gap-0.5 text-[#F59E0B]">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-4 h-4 ${
                        s <= Math.round(averageRating) ? 'fill-current' : 'opacity-25'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs font-semibold text-[#1F1A16]">
                  {averageRating.toFixed(1)} ({reviews.length} verified review
                  {reviews.length === 1 ? '' : 's'})
                </span>
              </div>
            )}

            <p className="text-sm sm:text-base text-[#4A3F35] leading-relaxed">
              {product.shortDescription}
            </p>
          </div>

          {product.countdownEnabled && (
            <CountdownTimer
              enabled={product.countdownEnabled}
              endsAt={product.countdownEndsAt}
              label={product.countdownLabel || 'Sacred Offer Ends In'}
              variant="detail"
            />
          )}

          {/* Pricing Row */}
          <div className="py-4 border-y border-[#E4D9C8] flex flex-wrap items-baseline gap-3 tabular-nums">
            <span className="text-3xl font-bold text-[#1F1A16]">
              {formatCurrency(finalSalePrice, currency, rates)}
            </span>
            {finalRegularPrice > finalSalePrice && (
              <span className="text-lg text-[#8C7E70] line-through">
                {formatCurrency(finalRegularPrice, currency, rates)}
              </span>
            )}
            {discount > 0 && (
              <span className="text-sm font-semibold text-[#7A241D]">Save {discount}%</span>
            )}
            {currency !== 'INR' && (
              <span className="text-xs text-[#6B5E52] ml-auto">
                Base INR: {formatINR(finalSalePrice)}
              </span>
            )}
          </div>

          {/* Digital / Downloadable Info Banner */}
          {(product.productType === 'downloadable' || product.productType === 'virtual') && (
            <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#DFC48C] flex items-center gap-3 text-xs text-[#4A3F35]">
              <Download className="w-4 h-4 text-[#7A241D] shrink-0" />
              <span>
                <strong>Digital / Virtual Delivery:</strong> Instant download link unlocked after
                order confirmation
                {product.downloadLimit ? ` (Limit: ${product.downloadLimit} downloads` : ' (Unlimited downloads'}
                {product.downloadExpiryDays ? `, expires in ${product.downloadExpiryDays} days)` : ')'}.
              </span>
            </div>
          )}

          {/* WordPress-Style Option Groups (Size, Color, Swatches) & Variation Dropdowns */}
          {(selectableAttributes.length > 0 || enabledVariants.length > 0) && (
            <div className="bg-[#FAF7F2] border border-[#E4D9C8] rounded-xl p-4 space-y-4">
              {selectableAttributes.length > 0 ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#6B5E52]">
                      Select Options (Auto-updates image &amp; variation price)
                    </p>
                    {customVariantLabel && (
                      <span className="text-[11px] font-semibold text-[#7A241D]">
                        {customVariantLabel}
                      </span>
                    )}
                  </div>

                  {selectableAttributes.map((attr) => {
                    const terms = getNormalizedTerms(attr);
                    const chosenVal = selectedOptions[attr.name] || terms[0]?.label || '';
                    const chosenTerm = terms.find(
                      (t) => t.label.toLowerCase() === chosenVal.toLowerCase(),
                    );
                    const hasVisualSwatches =
                      attr.displayStyle === 'buttons' ||
                      terms.some((t) => Boolean(t.colorCode || t.imageUrl));

                    return (
                      <div key={attr.name} className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <label className="font-semibold text-[#1F1A16] flex items-center gap-2">
                            <span>{attr.name}:</span>
                            {chosenTerm?.colorCode && (
                              <span
                                className="inline-block w-3.5 h-3.5 rounded-full border border-[#1F1A16]/25"
                                style={{backgroundColor: chosenTerm.colorCode}}
                              />
                            )}
                            <span className="text-[#7A241D] font-bold">{chosenVal}</span>
                          </label>
                          <span className="text-[11px] text-[#8C7E70]">
                            {terms.length} option{terms.length === 1 ? '' : 's'}
                          </span>
                        </div>

                        {attr.displayStyle !== 'buttons' && (
                          <select
                            aria-label={`Select ${attr.name}`}
                            value={chosenVal}
                            onChange={(e) => handleSelectOptionValue(attr.name, e.target.value)}
                            className="w-full px-3.5 py-2.5 text-sm font-medium bg-white border border-[#CDBEAA] rounded-md text-[#1F1A16] focus:outline-none focus:border-[#7A241D] cursor-pointer"
                          >
                            {terms.map((term) => (
                              <option key={term.label} value={term.label}>
                                {term.label}
                                {term.priceDelta
                                  ? ` (${term.priceDelta > 0 ? '+' : ''}${formatCurrency(term.priceDelta, currency, rates)})`
                                  : ''}
                              </option>
                            ))}
                          </select>
                        )}

                        {hasVisualSwatches && (
                          <div className="flex flex-wrap gap-2 pt-0.5">
                            {terms.map((term) => {
                              const isActive =
                                term.label.toLowerCase() === chosenVal.toLowerCase();
                              return (
                                <button
                                  key={term.label}
                                  type="button"
                                  onClick={() => handleSelectOptionValue(attr.name, term.label)}
                                  title={term.label}
                                  className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md border text-xs transition-all cursor-pointer ${
                                    isActive
                                      ? 'bg-[#F8F2E6] border-[#7A241D] ring-1 ring-[#7A241D] font-semibold text-[#1F1A16]'
                                      : 'bg-white border-[#E4D9C8] text-[#4A3F35] hover:border-[#9A6F26]'
                                  }`}
                                >
                                  {term.imageUrl ? (
                                    <span className="w-6 h-6 rounded overflow-hidden border border-[#E4D9C8] shrink-0">
                                      <ResilientImage
                                        src={term.imageUrl}
                                        alt={term.label}
                                        className="w-full h-full object-cover"
                                      />
                                    </span>
                                  ) : term.colorCode ? (
                                    <span
                                      className="w-4 h-4 rounded-full border border-[#1F1A16]/25 shrink-0"
                                      style={{backgroundColor: term.colorCode}}
                                    />
                                  ) : null}
                                  <span>{term.label}</span>
                                  {term.priceDelta ? (
                                    <span className="text-[10px] text-[#6B5E52] tabular-nums">
                                      ({term.priceDelta > 0 ? '+' : ''}
                                      {formatCurrency(term.priceDelta, currency, rates)})
                                    </span>
                                  ) : null}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {enabledVariants.length > 0 && !matchedVariantByOptions && (
                    <div className="pt-2 border-t border-[#E4D9C8] space-y-1.5">
                      <label className="block text-xs font-semibold text-[#4A3F35]">
                        Edition / Package
                      </label>
                      <select
                        aria-label="Select Variation"
                        value={activeVariant?.id || ''}
                        onChange={(e) => handleSelectVariant(e.target.value)}
                        className="w-full px-3.5 py-2 text-xs font-medium bg-white border border-[#CDBEAA] rounded-md text-[#1F1A16] cursor-pointer"
                      >
                        {enabledVariants.map((variant) => (
                          <option key={variant.id} value={variant.id}>
                            {variant.label}
                            {variant.priceDelta
                              ? ` (${variant.priceDelta > 0 ? '+' : ''}${formatCurrency(variant.priceDelta, currency, rates)})`
                              : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#6B5E52]">
                    Select Option / Variation (Auto-updates gallery &amp; stock)
                  </p>
                  <select
                    aria-label="Select Variation"
                    value={activeVariant?.id || ''}
                    onChange={(e) => handleSelectVariant(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-medium bg-white border border-[#CDBEAA] rounded-md text-[#1F1A16] focus:outline-none focus:border-[#7A241D] cursor-pointer"
                  >
                    {enabledVariants.map((variant) => (
                      <option key={variant.id} value={variant.id}>
                        {variant.label}
                        {variant.priceDelta
                          ? ` (${variant.priceDelta > 0 ? '+' : ''}${formatCurrency(variant.priceDelta, currency, rates)})`
                          : ' (Base)'}
                      </option>
                    ))}
                  </select>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {enabledVariants.map((variant) => {
                      const active = variant.id === activeVariant?.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => handleSelectVariant(variant.id)}
                          className={`text-left px-3.5 py-2.5 rounded-md border text-xs transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#F8F2E6] border-[#7A241D] text-[#1F1A16] font-semibold'
                              : 'bg-white border-[#E4D9C8] text-[#4A3F35] hover:border-[#9A6F26]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2 min-w-0">
                              {variant.colorCode && (
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-[#1F1A16]/25 shrink-0"
                                  style={{backgroundColor: variant.colorCode}}
                                />
                              )}
                              <span className="truncate">{variant.label}</span>
                            </span>
                            <span className="tabular-nums text-[#6B5E52] shrink-0">
                              {variant.priceDelta === 0
                                ? 'Base'
                                : variant.priceDelta > 0
                                  ? `+${formatCurrency(variant.priceDelta, currency, rates)}`
                                  : formatCurrency(variant.priceDelta, currency, rates)}
                            </span>
                          </div>
                          {typeof variant.stock === 'number' && (
                            <p className="text-[10px] text-[#6B5E52] mt-0.5">
                              Stock: {variant.stock}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Grouped Bundle Children */}
          {groupedChildren.length > 0 && (
            <div className="p-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7A241D] flex items-center gap-1.5">
                <Layers className="w-4 h-4" />
                Included Offerings in This Grouped Collection
              </p>
              <div className="space-y-2">
                {groupedChildren.map((child) => (
                  <div
                    key={child.id}
                    className="flex items-center justify-between gap-3 bg-white p-2.5 rounded border border-[#E4D9C8]"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectProduct(child.slug)}
                      className="text-xs font-semibold text-[#1F1A16] hover:text-[#7A241D] text-left cursor-pointer"
                    >
                      {child.name}
                    </button>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold tabular-nums">
                        {formatCurrency(child.salePrice, currency, rates)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onAddToCart(child, child.variants[0]?.id || 'var-standard', 1, false)
                        }
                        className="px-2.5 py-1 text-[11px] font-semibold bg-[#7A241D] text-white rounded cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & Buy CTAs OR External Link */}
          {product.productType === 'external' && product.externalUrl ? (
            <a
              href={product.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-12 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md transition-colors"
            >
              <span>{product.externalButtonText || 'Buy from Partner Sanctum'}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          ) : (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="inline-flex items-center justify-between border border-[#CDBEAA] bg-white rounded-md h-12 px-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-8 h-8 flex items-center justify-center text-[#1F1A16] hover:bg-[#F3ECE1] rounded cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) =>
                      Math.min(backorderMode === 'allow' ? 25 : Math.max(1, effectiveStock), q + 1),
                    )
                  }
                  aria-label="Increase quantity"
                  className="w-8 h-8 flex items-center justify-center text-[#1F1A16] hover:bg-[#F3ECE1] rounded cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!canPurchase}
                onClick={() =>
                  onAddToCart(
                    product,
                    activeVariant?.id || selectedVariantId,
                    quantity,
                    false,
                    selectedOptions,
                    customVariantLabel,
                  )
                }
                className="flex-1 h-12 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#1F1A16] bg-[#F3ECE1] hover:bg-[#EAE0CF] border border-[#CDBEAA] rounded-md transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{backorderMode === 'allow' && effectiveStock <= 0 ? 'Backorder' : 'Add to Cart'}</span>
              </button>

              <button
                type="button"
                disabled={!canPurchase}
                onClick={() =>
                  onAddToCart(
                    product,
                    activeVariant?.id || selectedVariantId,
                    quantity,
                    true,
                    selectedOptions,
                    customVariantLabel,
                  )
                }
                className="flex-1 h-12 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                <span>Buy Now &amp; Checkout</span>
              </button>
            </div>
          )}

          {/* Prepaid Promotional Offer Box */}
          {product.prepaidBonusEligible && (
            <div className="bg-[#F8F2E6] border border-[#B58938] rounded-lg p-4 flex items-start gap-3">
              <Gift className="w-5 h-5 text-[#9A6F26] shrink-0 mt-0.5" />
              <div className="text-sm text-[#1F1A16] leading-relaxed">
                <span className="font-semibold text-[#7A241D]">Prepaid Offer: </span>A{' '}
                <strong>
                  FREE 5 Mukhi Nepali Rudraksha (worth {formatCurrency(841, currency, rates)})
                </strong>{' '}
                is automatically added to your cart with this product — pay online via Razorpay,
                UPI, PhonePe, Cashfree, Paytm, or PayU to keep it free.
              </div>
            </div>
          )}

          {/* Shiprocket Live Delivery & COD Serviceability Checker */}
          {product.productType !== 'virtual' && product.productType !== 'downloadable' && (
            <div className="bg-white border border-[#E4D9C8] rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1F1A16]">
                  <MapPin className="w-4 h-4 text-[#9A6F26]" />
                  <span>Check Shiprocket Delivery &amp; COD Availability</span>
                </div>
                <span className="text-[11px] text-[#6B5E52]">Calculated by Shipping Zone</span>
              </div>

              <form onSubmit={handlePinCheck} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  placeholder="Enter 6-digit PIN (e.g. 110001)"
                  aria-label="Delivery PIN code"
                  className="flex-1 px-3 py-2 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26]"
                />
                <button
                  type="submit"
                  disabled={checkingPin}
                  className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#1F1A16] hover:bg-[#342B24] rounded cursor-pointer whitespace-nowrap"
                >
                  {checkingPin ? 'Checking...' : 'Check'}
                </button>
              </form>

              {pinError && <p className="text-xs text-[#7A241D]">{pinError}</p>}

              {couriers.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {couriers.map((c) => (
                    <div
                      key={c.courierName}
                      className="flex items-center justify-between text-xs bg-[#FAF7F2] px-3 py-2 rounded border border-[#F3ECE1]"
                    >
                      <span className="font-medium text-[#1F1A16]">{c.courierName}</span>
                      <span className="text-[#2E6F40] font-semibold tabular-nums">
                        Est. {c.etdDate} ({c.estimatedDays}) · COD Ready
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Product Restock / Email Notification Signup */}
          <div className="bg-white border border-[#E4D9C8] rounded-lg p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1F1A16]">
              <Bell className="w-4 h-4 text-[#9A6F26]" />
              <span>
                {effectiveStock > outThreshold
                  ? 'Receive Email Alerts for Sacred Batch Updates & Offers'
                  : 'Out of Stock — Notify Me by Email When Restocked'}
              </span>
            </div>
            <form onSubmit={handleNotifySubmit} className="flex gap-2">
              <input
                required
                type="email"
                value={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.value)}
                placeholder="you@example.com"
                aria-label="Email for product notification"
                className="flex-1 px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26]"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-[#1F1A16] bg-[#F3ECE1] hover:bg-[#EAE0CF] border border-[#CDBEAA] rounded cursor-pointer whitespace-nowrap"
              >
                Notify Me
              </button>
            </form>
            {notifyMsg && <p className="text-xs text-[#2E6F40] font-medium">{notifyMsg}</p>}
          </div>

          {/* Store Trust Promises */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="flex items-center gap-2.5 p-3 bg-white border border-[#E4D9C8] rounded-md text-xs text-[#4A3F35]">
              <Truck className="w-4 h-4 text-[#9A6F26] shrink-0" />
              <span>Shiprocket insured delivery across India</span>
            </div>
            <div className="flex items-center gap-2.5 p-3 bg-white border border-[#E4D9C8] rounded-md text-xs text-[#4A3F35]">
              <CheckCircle2 className="w-4 h-4 text-[#9A6F26] shrink-0" />
              <span>Razorpay, PhonePe, Paytm, Cashfree &amp; COD</span>
            </div>
            <div className="flex items-center gap-2.5 p-3 bg-white border border-[#E4D9C8] rounded-md text-xs text-[#4A3F35]">
              <ShieldCheck className="w-4 h-4 text-[#9A6F26] shrink-0" />
              <span>Government-lab X-ray certified</span>
            </div>
            <div className="flex items-center gap-2.5 p-3 bg-white border border-[#E4D9C8] rounded-md text-xs text-[#4A3F35]">
              <Sparkles className="w-4 h-4 text-[#9A6F26] shrink-0" />
              <span>Temple puja in your name &amp; Gotra</span>
            </div>
          </div>

          {/* Tabbed Details */}
          <div className="border border-[#E4D9C8] bg-white rounded-lg overflow-hidden">
            <div className="flex border-b border-[#E4D9C8] bg-[#FAF7F2]">
              <button
                type="button"
                onClick={() => setActiveTab('significance')}
                className={`px-4 py-3 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'significance'
                    ? 'bg-white text-[#7A241D] border-b-2 border-[#7A241D]'
                    : 'text-[#6B5E52] hover:text-[#1F1A16]'
                }`}
              >
                Sacred Significance
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('specs')}
                className={`px-4 py-3 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'specs'
                    ? 'bg-white text-[#7A241D] border-b-2 border-[#7A241D]'
                    : 'text-[#6B5E52] hover:text-[#1F1A16]'
                }`}
              >
                Specifications &amp; Tags
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('vidhi')}
                className={`px-4 py-3 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'vidhi'
                    ? 'bg-white text-[#7A241D] border-b-2 border-[#7A241D]'
                    : 'text-[#6B5E52] hover:text-[#1F1A16]'
                }`}
              >
                Wearing Vidhi
              </button>
            </div>

            <div className="p-5 text-sm text-[#4A3F35] leading-relaxed">
              {activeTab === 'significance' && <p>{product.description}</p>}
              {activeTab === 'specs' && (
                <div className="space-y-4">
                  <dl className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs">
                    <div>
                      <dt className="text-[#8C7E70]">Origin</dt>
                      <dd className="font-semibold text-[#1F1A16] mt-0.5">{product.origin}</dd>
                    </div>
                    <div>
                      <dt className="text-[#8C7E70]">Dimensions / Grade</dt>
                      <dd className="font-semibold text-[#1F1A16] mt-0.5">{product.weightOrSize}</dd>
                    </div>
                    <div>
                      <dt className="text-[#8C7E70]">Catalog SKU</dt>
                      <dd className="font-mono-tabular font-semibold text-[#1F1A16] mt-0.5">
                        {activeVariant?.sku || product.sku}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#8C7E70]">Category</dt>
                      <dd className="font-semibold text-[#1F1A16] mt-0.5">{product.category}</dd>
                    </div>
                    {product.attributes
                      ?.filter((attr) => attr.visibleInSpecs !== false)
                      .map((attr) => (
                        <div key={attr.name}>
                          <dt className="text-[#8C7E70]">{attr.name}</dt>
                          <dd className="font-semibold text-[#1F1A16] mt-0.5">
                            {getNormalizedTerms(attr)
                              .map((t) => t.label)
                              .join(', ')}
                          </dd>
                        </div>
                      ))}
                  </dl>
                  {product.tags && product.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#F3ECE1]">
                      {product.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[11px] px-2 py-0.5 bg-[#FAF7F2] border border-[#E4D9C8] rounded text-[#6B5E52]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {activeTab === 'vidhi' && <p>{product.ritualNote}</p>}
            </div>
          </div>
        </div>
      </div>

      {/* Product Upsells Section */}
      {upsellProducts.length > 0 && (
        <section className="mt-14 pt-10 border-t border-[#E4D9C8]">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1A16] mb-5">
            Recommended Sacred Upgrades (Upsells)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-6">
            {upsellProducts.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-[#E4D9C8] rounded-lg overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(item.slug)}
                  className="aspect-[4/3] bg-[#F3ECE1] overflow-hidden cursor-pointer"
                >
                  <ResilientImage
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </button>
                <div className="p-4 flex-1 flex flex-col">
                  <button
                    type="button"
                    onClick={() => onSelectProduct(item.slug)}
                    className="font-display text-lg font-semibold text-[#1F1A16] hover:text-[#7A241D] text-left mb-1 cursor-pointer"
                  >
                    {item.name}
                  </button>
                  <p className="text-xs text-[#6B5E52] mb-3">{item.category}</p>
                  <div className="mt-auto flex items-center justify-between">
                    <span className="text-sm font-bold tabular-nums">
                      {formatCurrency(item.salePrice, currency, rates)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onAddToCart(item, item.variants[0]?.id || 'var-standard', 1, false)
                      }
                      className="px-3 py-1.5 text-xs font-semibold bg-[#7A241D] text-white rounded cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Customer Ratings & Verified Reviews Section (Honors Admin ON/OFF Toggle) */}
      {reviewsConfig.enabled && (
        <section id="reviews" className="mt-14 pt-10 border-t border-[#E4D9C8]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9A6F26]">
                  Verified Buyer Reflections
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1A16]">
                  Customer Ratings &amp; Reviews ({reviews.length})
                </h2>
              </div>

              {reviews.length === 0 ? (
                <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 text-sm text-[#6B5E52]">
                  No published reviews yet for {product.name}. Verified buyers receive an email
                  invitation upon delivery.
                </div>
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <article
                      key={rev.id}
                      className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="flex text-[#F59E0B]">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  s <= rev.rating ? 'fill-current' : 'opacity-25'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-xs font-bold text-[#1F1A16]">{rev.title}</span>
                        </div>
                        {rev.verifiedBuyer && (
                          <span className="text-[11px] font-semibold text-[#2E6F40] bg-[#2E6F40]/10 px-2 py-0.5 rounded">
                            Verified Buyer
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-[#3A3027] leading-relaxed">{rev.comment}</p>
                      <p className="text-[11px] text-[#8C7E70]">
                        {rev.customerName} · {new Date(rev.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleReviewSubmit}
              className="lg:col-span-5 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4"
            >
              <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                Write a Product Review
              </h3>
              {reviewsConfig.verifiedBuyersOnly && (
                <p className="text-xs text-[#9A6F26] bg-[#FFF8EC] border border-[#DFC48C] rounded p-2.5">
                  Verified buyers only: use your order email ID or click the verification link sent
                  in your delivery email.
                </p>
              )}
              {initialReviewToken && (
                <p className="text-xs text-[#2E6F40] bg-[#2E6F40]/10 rounded p-2.5 font-medium">
                  Delivery review verification link active!
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Your Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={revName}
                    onChange={(e) => setRevName(e.target.value)}
                    placeholder="Devotee Name"
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Order Email ID *
                  </label>
                  <input
                    required
                    type="email"
                    value={revEmail}
                    onChange={(e) => setRevEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Order Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={revOrderNo}
                    onChange={(e) => setRevOrderNo(e.target.value)}
                    placeholder="ORD-1001"
                    className="w-full px-3 py-2 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Rating</label>
                  <select
                    value={revRating}
                    onChange={(e) => setRevRating(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  >
                    <option value={5}>5 Stars — Excellent</option>
                    <option value={4}>4 Stars — Very Good</option>
                    <option value={3}>3 Stars — Good</option>
                    <option value={2}>2 Stars — Fair</option>
                    <option value={1}>1 Star — Needs Improvement</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                  Review Headline
                </label>
                <input
                  type="text"
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  placeholder="Genuine bead with clear X-ray report"
                  className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                  Your Review *
                </label>
                <textarea
                  required
                  rows={3}
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Share your experience..."
                  className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>

              {revMsg && (
                <p className="text-xs text-[#2E6F40] bg-[#2E6F40]/10 p-2.5 rounded font-medium">
                  {revMsg}
                </p>
              )}
              {revErr && (
                <p className="text-xs text-[#7A241D] bg-[#7A241D]/10 p-2.5 rounded font-medium">
                  {revErr}
                </p>
              )}

              <button
                type="submit"
                disabled={revSubmitting}
                className="w-full py-2.5 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
              >
                {revSubmitting ? 'Submitting Review...' : 'Submit Review'}
              </button>
            </form>
          </div>
        </section>
      )}

      {/* Related Offerings */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E4D9C8]">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1A16] mb-6">
            Complementary Sacred Artifacts
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-6">
            {relatedProducts.slice(0, 4).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectProduct(item.slug)}
                className="group text-left bg-white border border-[#E4D9C8] rounded-lg overflow-hidden hover:shadow-md transition-all cursor-pointer"
              >
                <div className="aspect-[4/3] bg-[#F3ECE1] overflow-hidden">
                  <ResilientImage
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-4">
                  <p className="text-xs text-[#6B5E52] mb-1">
                    {item.category} · {item.origin}
                  </p>
                  <p className="font-display text-lg font-semibold text-[#1F1A16] group-hover:text-[#7A241D] mb-2">
                    {item.name}
                  </p>
                  <p className="text-sm font-bold text-[#1F1A16] tabular-nums">
                    {formatCurrency(item.salePrice, currency, rates)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
