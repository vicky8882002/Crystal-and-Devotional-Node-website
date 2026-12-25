import {
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Gift,
  Heart,
  HelpCircle,
  Layers,
  MapPin,
  MessageSquare,
  Minus,
  Plus,
  Ruler,
  Send,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import {useEffect, useMemo, useState, type FormEvent, type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {
  getProductDescriptionStylePreset,
  getProductPageStylePreset,
  getProductReviewStylePreset,
} from '../lib/commerceDesignPresets.ts';
import {
  CURRENCY_META,
  DEFAULT_STOREFRONT_FEATURES,
  DEFAULT_STOREFRONT_SHIPPING_DISPLAY,
  formatCurrency,
  formatINR,
  getDiscountPercent,
  resolveProductOfferDisplay,
  type AttributeOptionTerm,
  type CategoryShippingOverride,
  type CourierEstimate,
  type CurrencyCode,
  type Product,
  type ProductAttribute,
  type ProductDescriptionColorsConfig,
  type ProductPageColorOverrideConfig,
  type ProductQuestion,
  type ProductReview,
  type ProductSizeChart,
  type ReviewsSettingsConfig,
  type SavedSizeChartEntry,
  type SellerReview,
  type StorefrontFeaturesConfig,
  type StorefrontShippingDisplayConfig,
  type ThemeTypographyAndColorConfig,
  type VendorProfile,
} from '../lib/storeTypes.ts';
import {
  WISHLIST_EVENT,
  getRecentlyViewedIds,
  isProductWishlisted,
  recordRecentlyViewed,
  toggleWishlistId,
} from '../lib/storefrontEnhancements.ts';
import {isThemeFieldOverridden} from '../lib/themeAndBuilder.ts';
import {CountdownTimer} from './CountdownTimer.tsx';
import {ImageLightboxModal} from './ImageLightboxModal.tsx';
import {ProductImageFrame} from './ProductImageFrame.tsx';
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
  productPageStyleId?: number;
  productDescriptionStyleId?: number;
  productReviewStyleId?: number;
  buttonStyleId?: number;
  globalShowAddToCart?: boolean;
  globalShowBuyNow?: boolean;
  storefrontFeatures?: StorefrontFeaturesConfig;
  theme?: ThemeTypographyAndColorConfig;
  productPageColors?: ProductPageColorOverrideConfig;
  productDescriptionColors?: ProductDescriptionColorsConfig;
  savedSizeCharts?: SavedSizeChartEntry[];
  storefrontShipping?: StorefrontShippingDisplayConfig;
  questionsEnabled?: boolean;
  multiSellerEnabled?: boolean;
  customerToken?: string;
  onOpenAccount?: () => void;
  onNavigateVendor?: (slug: string) => void;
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
  productPageStyleId = 1,
  productDescriptionStyleId = 1,
  productReviewStyleId = 1,
  globalShowAddToCart = true,
  globalShowBuyNow = true,
  storefrontFeatures,
  theme,
  productPageColors,
  productDescriptionColors,
  savedSizeCharts = [],
  storefrontShipping,
  questionsEnabled,
  multiSellerEnabled = false,
  customerToken = '',
  onOpenAccount,
  onNavigateVendor,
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
  const [activeTab, setActiveTab] = useState<string>('significance');
  const [openAccordion, setOpenAccordion] = useState<string>('significance');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [sizeChartModal, setSizeChartModal] = useState<{
    chart: ProductSizeChart;
    sourceLabel: string;
    highlightValue?: string;
  } | null>(null);
  const [inlineSizeChartOpen, setInlineSizeChartOpen] = useState(false);

  // Fast & Secure Delivery & COD serviceability check state
  const [pinCode, setPinCode] = useState('');
  const [checkingPin, setCheckingPin] = useState(false);
  const [couriers, setCouriers] = useState<CourierEstimate[]>([]);
  const [pinError, setPinError] = useState('');

  // Product Notification subscription state
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifyMsg, setNotifyMsg] = useState('');

  // Verified Product Reviews state (Submission happens inside logged-in Customer Account)
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [averageRating, setAverageRating] = useState(0);

  // Customer Questions & Answers state
  const isQuestionsAllowed =
    questionsEnabled !== false && reviewsConfig.questionsEnabled !== false;
  const [questions, setQuestions] = useState<ProductQuestion[]>([]);
  const [qName, setQName] = useState('');
  const [qEmail, setQEmail] = useState('');
  const [qText, setQText] = useState('');
  const [qSubmitting, setQSubmitting] = useState(false);
  const [qMsg, setQMsg] = useState('');
  const [qErr, setQErr] = useState('');

  // Multi-Seller Sold By, Other Sellers & Seller Reviews state
  const [productVendor, setProductVendor] = useState<Partial<VendorProfile> | null>(null);
  const [sellerOffers, setSellerOffers] = useState<
    Array<{product: Product; vendor: Partial<VendorProfile> | null}>
  >([]);
  const [sellerReviews, setSellerReviews] = useState<SellerReview[]>([]);
  const [sellerTab, setSellerTab] = useState<'sold_by' | 'seller_reviews'>('sold_by');
  const [inqOpen, setInqOpen] = useState(false);
  const [inqName, setInqName] = useState('');
  const [inqEmail, setInqEmail] = useState('');
  const [inqMsgText, setInqMsgText] = useState('');
  const [inqSubmitting, setInqSubmitting] = useState(false);
  const [inqSuccess, setInqSuccess] = useState('');
  const [inqErr, setInqErr] = useState('');
  const [sRevOpen, setSRevOpen] = useState(false);
  const [sRevOrderNo, setSRevOrderNo] = useState('');
  const [sRevShipRating, setSRevShipRating] = useState(5);
  const [sRevServRating, setSRevServRating] = useState(5);
  const [sRevComment, setSRevComment] = useState('');
  const [sRevSubmitting, setSRevSubmitting] = useState(false);
  const [sRevSuccess, setSRevSuccess] = useState('');
  const [sRevErr, setSRevErr] = useState('');
  const [reviewEligibility, setReviewEligibility] = useState<{
    enabled: boolean;
    loggedIn: boolean;
    hasPurchased: boolean;
    alreadyReviewed: boolean;
    canReview: boolean;
    orderNumber?: string;
    reason?: string;
  } | null>(null);
  const [sellerReviewEligibility, setSellerReviewEligibility] = useState<{
    loggedIn: boolean;
    hasPurchased: boolean;
    alreadyReviewed: boolean;
    canReview: boolean;
    orderNumber?: string;
    reason?: string;
  } | null>(null);

  const pdpStyle = getProductPageStylePreset(product.productPageStyleId || productPageStyleId);
  const descStyle = getProductDescriptionStylePreset(
    product.productDescriptionStyleId || productDescriptionStyleId,
  );
  const revStyle = getProductReviewStylePreset(product.productReviewStyleId || productReviewStyleId);

  const features: StorefrontFeaturesConfig = {
    ...DEFAULT_STOREFRONT_FEATURES,
    ...(storefrontFeatures || {}),
  };

  const [wishlisted, setWishlisted] = useState<boolean>(() => isProductWishlisted(product.id));
  const [shareCopied, setShareCopied] = useState(false);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [showStickyBar, setShowStickyBar] = useState(false);

  useEffect(() => {
    const sync = () => setWishlisted(isProductWishlisted(product.id));
    sync();
    window.addEventListener(WISHLIST_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(WISHLIST_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [product.id]);

  useEffect(() => {
    if (features.recentlyViewedEnabled) {
      recordRecentlyViewed(product.id);
      setRecentIds(getRecentlyViewedIds());
    }
  }, [product.id, features.recentlyViewedEnabled]);

  useEffect(() => {
    if (!features.stickyAddToCartEnabled) {
      setShowStickyBar(false);
      return;
    }
    const onScroll = () => setShowStickyBar(window.scrollY > 520);
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, [features.stickyAddToCartEnabled]);

  const handleShareProduct = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({title: product.name, text: product.name, url: shareUrl});
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setShareCopied(true);
        window.setTimeout(() => setShareCopied(false), 2200);
      }
    } catch {
      // User dismissed share sheet or clipboard unavailable
    }
  };

  const showAddToCart =
    product.showAddToCartOverride === 'show'
      ? true
      : product.showAddToCartOverride === 'hide'
        ? false
        : globalShowAddToCart !== false;
  const showBuyNow =
    product.showBuyNowOverride === 'show'
      ? true
      : product.showBuyNowOverride === 'hide'
        ? false
        : globalShowBuyNow !== false;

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
    setQMsg('');
    setQErr('');
    setInqOpen(false);
    setInqSuccess('');
    setInqErr('');
    setSRevOpen(false);
    setSRevSuccess('');
    setSRevErr('');
    setSellerTab('sold_by');
  }, [product]);

  const resolvedSizeChart = useMemo<ProductSizeChart | null>(() => {
    if (
      product.sizeChart?.enabled &&
      product.sizeChart.columns.length > 0 &&
      product.sizeChart.rows.length > 0
    ) {
      return product.sizeChart;
    }
    if (product.sizeChartId && savedSizeCharts.length > 0) {
      const match = savedSizeCharts.find((sc) => sc.id === product.sizeChartId);
      if (match?.chart && match.chart.columns.length > 0 && match.chart.rows.length > 0) {
        return match.chart;
      }
    }
    return null;
  }, [product.sizeChart, product.sizeChartId, savedSizeCharts]);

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

  const openImageLightbox = (url?: string) => {
    const target = url || selectedImage || gallery[0];
    const idx = Math.max(0, gallery.indexOf(target));
    setLightboxIndex(idx);
    setLightboxOpen(true);
  };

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

  // Check customer login & purchase eligibility for product review
  useEffect(() => {
    if (!reviewsConfig.enabled) {
      setReviewEligibility({
        enabled: false,
        loggedIn: false,
        hasPurchased: false,
        alreadyReviewed: false,
        canReview: false,
      });
      return;
    }
    let cancelled = false;
    const headers: Record<string, string> = {};
    if (customerToken) headers.Authorization = `Bearer ${customerToken}`;
    fetch(`/api/products/${encodeURIComponent(product.id)}/review-eligibility`, {
      credentials: 'include',
      headers,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) setReviewEligibility(data);
      })
      .catch(() => {
        if (!cancelled) setReviewEligibility(null);
      });
    return () => {
      cancelled = true;
    };
  }, [product.id, customerToken, reviewsConfig.enabled]);

  // Check customer login & purchase eligibility for seller review
  useEffect(() => {
    const vid = productVendor?.id;
    if (!vid) {
      setSellerReviewEligibility(null);
      return;
    }
    let cancelled = false;
    const headers: Record<string, string> = {};
    if (customerToken) headers.Authorization = `Bearer ${customerToken}`;
    fetch(`/api/vendors/${encodeURIComponent(vid)}/review-eligibility`, {
      credentials: 'include',
      headers,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setSellerReviewEligibility(data);
          if (data.orderNumber) setSRevOrderNo(String(data.orderNumber));
        }
      })
      .catch(() => {
        if (!cancelled) setSellerReviewEligibility(null);
      });
    return () => {
      cancelled = true;
    };
  }, [productVendor?.id, customerToken]);

  // Load Product Q&A, Sold By Seller Info, Shared Catalog Offers, and Seller Reviews
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/products/${encodeURIComponent(product.id)}?_cb=${Date.now()}`, {
      cache: 'no-store',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            questions?: ProductQuestion[];
            vendor?: Partial<VendorProfile> | null;
            sellerOffers?: Array<{product: Product; vendor: Partial<VendorProfile> | null}>;
            sellerReviews?: SellerReview[];
          } | null,
        ) => {
          if (cancelled || !data) return;
          setQuestions(Array.isArray(data.questions) ? data.questions : []);
          setProductVendor(data.vendor || null);
          setSellerOffers(Array.isArray(data.sellerOffers) ? data.sellerOffers : []);
          setSellerReviews(Array.isArray(data.sellerReviews) ? data.sellerReviews : []);
        },
      )
      .catch(() => {
        if (!cancelled) {
          setQuestions([]);
          setProductVendor(null);
          setSellerOffers([]);
          setSellerReviews([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [product.id]);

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

  const shippingDisplay = storefrontShipping || DEFAULT_STOREFRONT_SHIPPING_DISPLAY;
  const catShippingOverride: CategoryShippingOverride | undefined = useMemo(() => {
    const map = shippingDisplay.categoryOverrides;
    if (!map) return undefined;
    const catLower = product.category.trim().toLowerCase();
    for (const [k, v] of Object.entries(map)) {
      if (k.trim().toLowerCase() === catLower && v?.enabled !== false) return v;
    }
    return undefined;
  }, [shippingDisplay.categoryOverrides, product.category]);

  async function handlePinCheck(e: FormEvent) {
    e.preventDefault();
    setPinError('');
    setCouriers([]);
    const cleanPin = pinCode.trim();
    if (!/^\d{6}$/.test(cleanPin) && !/^[A-Za-z0-9\s-]{4,10}$/.test(cleanPin)) {
      setPinError('Enter a valid 6-digit PIN code or international postal code.');
      return;
    }
    setCheckingPin(true);
    try {
      const res = await fetch('/api/shipping/serviceability', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          pinCode: cleanPin,
          weightKg: product.weightKg,
          category: product.category,
          productId: product.id,
          cartSubtotal: finalSalePrice * quantity,
        }),
      });
      const data = (await res.json()) as {couriers?: CourierEstimate[]; error?: string};
      if (!res.ok || !data.couriers) {
        setPinError(data.error || 'Unable to check postal delivery serviceability.');
        return;
      }
      setCouriers(data.couriers);
    } catch {
      setPinError('Network error checking delivery serviceability.');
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

  async function handleQuestionSubmit(e: FormEvent) {
    e.preventDefault();
    setQErr('');
    setQMsg('');
    setQSubmitting(true);
    try {
      const res = await fetch('/api/questions', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          productId: product.id,
          customerName: qName,
          customerEmail: qEmail,
          question: qText,
        }),
      });
      const data = (await res.json()) as {
        question?: ProductQuestion;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setQErr(data.error || 'Could not submit your question.');
        return;
      }
      setQMsg(
        data.message || 'Your question has been submitted! Our team or seller will reply shortly.',
      );
      setQText('');
      if (data.question && data.question.status === 'published') {
        setQuestions((prev) => [data.question!, ...prev]);
      }
    } catch {
      setQErr('Network error submitting question.');
    } finally {
      setQSubmitting(false);
    }
  }

  async function handleSellerInquirySubmit(e: FormEvent) {
    e.preventDefault();
    if (!productVendor?.id) return;
    setInqErr('');
    setInqSuccess('');
    setInqSubmitting(true);
    try {
      const res = await fetch(`/api/vendors/${encodeURIComponent(productVendor.id)}/inquiries`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          productId: product.id,
          customerName: inqName,
          customerEmail: inqEmail,
          subject: `Pre-sale question about ${product.name}`,
          message: inqMsgText,
        }),
      });
      const data = (await res.json()) as {message?: string; error?: string};
      if (!res.ok) {
        setInqErr(data.error || 'Could not send message to seller.');
        return;
      }
      setInqSuccess(data.message || 'Message sent directly to the seller.');
      setInqMsgText('');
    } catch {
      setInqErr('Network error contacting seller.');
    } finally {
      setInqSubmitting(false);
    }
  }

  async function handleSellerReviewSubmit(e: FormEvent) {
    e.preventDefault();
    if (!productVendor?.id) return;
    setSRevErr('');
    setSRevSuccess('');
    setSRevSubmitting(true);
    try {
      const headers: Record<string, string> = {'Content-Type': 'application/json'};
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;
      const res = await fetch(`/api/vendors/${encodeURIComponent(productVendor.id)}/reviews`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          orderNumber: sRevOrderNo || undefined,
          shippingRating: sRevShipRating,
          serviceRating: sRevServRating,
          comment: sRevComment,
        }),
      });
      const data = (await res.json()) as {review?: SellerReview; error?: string};
      if (!res.ok) {
        setSRevErr(data.error || 'Could not submit seller review.');
        if (res.status === 409) {
          setSellerReviewEligibility((prev) =>
            prev ? {...prev, alreadyReviewed: true, canReview: false} : prev,
          );
        }
        return;
      }
      setSRevSuccess('Thank you! Your verified seller rating has been published.');
      setSRevComment('');
      setSellerReviewEligibility((prev) =>
        prev
          ? {
              ...prev,
              alreadyReviewed: true,
              canReview: false,
              reason: 'You have already submitted a review for this seller.',
            }
          : prev,
      );
      if (data.review) {
        setSellerReviews((prev) => [data.review!, ...prev]);
      }
    } catch {
      setSRevErr('Network error submitting seller review.');
    } finally {
      setSRevSubmitting(false);
    }
  }

  const ratingBreakdown = useMemo(() => {
    const counts = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: reviews.filter((r) => Math.round(r.rating) === star).length,
    }));
    const verifiedCount = reviews.filter((r) => r.verifiedBuyer).length;
    return {counts, verifiedCount};
  }, [reviews]);

  const isWideStageCenter = pdpStyle.archetype.buyBoxOrder === 'center';
  const isLeftBuyBox = pdpStyle.archetype.buyBoxOrder === 'left';
  const useCustomPdpColors = Boolean(productPageColors?.customColorsEnabled);
  const pdpPal = {
    ...pdpStyle.palette,
    bg:
      useCustomPdpColors && productPageColors?.bgColor
        ? productPageColors.bgColor
        : isThemeFieldOverridden(theme, 'pageBgColor')
          ? theme?.pageBgColor || pdpStyle.palette.bg
          : pdpStyle.palette.bg,
    surface:
      useCustomPdpColors && productPageColors?.surfaceBgColor
        ? productPageColors.surfaceBgColor
        : isThemeFieldOverridden(theme, 'surfaceBgColor')
          ? theme?.surfaceBgColor || pdpStyle.palette.surface
          : pdpStyle.palette.surface,
    border:
      useCustomPdpColors && productPageColors?.borderColor
        ? productPageColors.borderColor
        : isThemeFieldOverridden(theme, 'cardBorderColor')
          ? theme?.cardBorderColor || pdpStyle.palette.border
          : pdpStyle.palette.border,
    text:
      useCustomPdpColors && productPageColors?.textColor
        ? productPageColors.textColor
        : isThemeFieldOverridden(theme, 'bodyColor')
          ? theme?.bodyColor || pdpStyle.palette.text
          : pdpStyle.palette.text,
    muted:
      useCustomPdpColors && productPageColors?.mutedTextColor
        ? productPageColors.mutedTextColor
        : isThemeFieldOverridden(theme, 'mutedTextColor')
          ? theme?.mutedTextColor || pdpStyle.palette.muted
          : pdpStyle.palette.muted,
    accent:
      useCustomPdpColors && productPageColors?.accentColor
        ? productPageColors.accentColor
        : isThemeFieldOverridden(theme, 'primaryAccentColor')
          ? theme?.primaryAccentColor || pdpStyle.palette.accent
          : pdpStyle.palette.accent,
    accentText: isThemeFieldOverridden(theme, 'primaryBtnTextColor')
      ? theme?.primaryBtnTextColor || pdpStyle.palette.accentText
      : pdpStyle.palette.accentText,
  };

  return (
    <main
      style={{backgroundColor: pdpPal.bg, color: pdpPal.text}}
      className="w-full px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto py-8 lg:py-12 transition-colors"
    >
      {/* Breadcrumb & Currency Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <nav style={{color: pdpPal.muted}} className="flex items-center gap-2 text-xs" aria-label="Breadcrumb">
          <button
            type="button"
            onClick={onBackHome}
            className="store-hyperlink hover:opacity-80 transition-opacity cursor-pointer"
          >
            Home
          </button>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="store-product-category">{product.category}</span>
          <ChevronRight className="w-3.5 h-3.5" />
          <span style={{color: pdpPal.text}} className="font-medium truncate">
            {product.name}
          </span>
        </nav>

        <div
          style={{backgroundColor: pdpPal.surface, borderColor: pdpPal.border}}
          className="flex items-center gap-1 p-1 border rounded-md"
        >
          {activeCurrencies.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => onChangeCurrency(code)}
              style={
                currency === code
                  ? {backgroundColor: pdpPal.accent, color: pdpPal.accentText}
                  : {color: pdpPal.muted}
              }
              className="px-2.5 py-1 text-xs font-semibold rounded transition-colors cursor-pointer"
            >
              {code} {CURRENCY_META[code].symbol}
            </button>
          ))}
        </div>
      </div>

      {/* Dynamic 100-Style PDP Media + Buy Box */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div
          className={`${isWideStageCenter ? 'lg:col-span-12 max-w-5xl mx-auto w-full' : 'lg:col-span-6 lg:sticky lg:top-28'} ${
            isLeftBuyBox ? 'lg:order-last' : ''
          } space-y-4`}
        >
          {pdpStyle.archetype.galleryMode === 'vertical_rail_left' ? (
            <div className="flex flex-col-reverse sm:flex-row gap-3 items-start">
              {gallery.length > 1 && (
                <div className="flex sm:flex-col gap-2.5 sm:w-20 shrink-0 overflow-x-auto sm:overflow-visible w-full">
                  {gallery.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setSelectedImage(imgUrl)}
                      style={{
                        backgroundColor: pdpPal.surface,
                        borderColor: selectedImage === imgUrl ? pdpPal.accent : pdpPal.border,
                      }}
                      className={`store-fit-frame w-16 sm:w-full aspect-square p-1 ${pdpStyle.archetype.cardRadius} overflow-hidden border transition-all cursor-pointer shrink-0 ${
                        selectedImage === imgUrl ? 'ring-2' : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      <ResilientImage
                        src={imgUrl}
                        alt={`${product.name} view ${idx + 1}`}
                        className="w-full h-full object-contain"
                      />
                    </button>
                  ))}
                </div>
              )}
              <ProductImageFrame
                src={selectedImage}
                alt={product.name}
                floatingIcons={product.floatingIcons}
                imageMotion={product.imageMotion}
                seed={product.id}
                aspectClass="aspect-[1200/896]"
                targetWidth={1200}
                targetHeight={896}
                priority
                quality={92}
                role="button"
                tabIndex={0}
                onClick={() => openImageLightbox(selectedImage)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openImageLightbox(selectedImage);
                  }
                }}
                style={{backgroundColor: pdpPal.surface, borderColor: pdpPal.border}}
                className={`store-fit-frame group flex-1 w-full p-1 border ${pdpStyle.archetype.cardRadius} cursor-zoom-in`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openImageLightbox(selectedImage);
                  }}
                  className="absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/90 hover:bg-white text-[#1F1A16] border border-[#E4D9C8] text-[11px] font-semibold shadow-xs cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>Full Image</span>
                </button>
              </ProductImageFrame>
            </div>
          ) : pdpStyle.archetype.galleryMode === 'grid_2x2' ? (
            <div className="grid grid-cols-2 gap-3">
              {(gallery.length >= 2 ? gallery.slice(0, 4) : [selectedImage]).map((imgUrl, idx) => (
                <ProductImageFrame
                  key={`${imgUrl}-${idx}`}
                  src={imgUrl}
                  alt={`${product.name} lookbook ${idx + 1}`}
                  floatingIcons={product.floatingIcons}
                  seed={`${product.id}-grid-${idx}`}
                  aspectClass="aspect-[1200/896]"
                  targetWidth={1200}
                  targetHeight={896}
                  priority={idx === 0}
                  quality={90}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setSelectedImage(imgUrl);
                    openImageLightbox(imgUrl);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedImage(imgUrl);
                      openImageLightbox(imgUrl);
                    }
                  }}
                  style={{
                    backgroundColor: pdpPal.surface,
                    borderColor: selectedImage === imgUrl ? pdpPal.accent : pdpPal.border,
                  }}
                  imgClassName="hover:scale-[1.02] transition-transform"
                  className={`store-fit-frame group w-full p-1 border ${pdpStyle.archetype.cardRadius} cursor-zoom-in`}
                >
                  <span className="absolute top-2 right-2 z-20 p-1 rounded bg-white/85 text-[#1F1A16] border border-[#E4D9C8] opacity-85 group-hover:opacity-100">
                    <ZoomIn className="w-3.5 h-3.5" />
                  </span>
                </ProductImageFrame>
              ))}
            </div>
          ) : pdpStyle.archetype.galleryMode === 'vertical_stack' ? (
            <div className="space-y-4">
              {gallery.slice(0, 4).map((imgUrl, idx) => (
                <ProductImageFrame
                  key={`${imgUrl}-${idx}`}
                  src={imgUrl}
                  alt={`${product.name} angle ${idx + 1}`}
                  floatingIcons={product.floatingIcons}
                  seed={`${product.id}-stack-${idx}`}
                  aspectClass="aspect-[1200/896]"
                  targetWidth={1200}
                  targetHeight={896}
                  priority={idx === 0}
                  quality={92}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setSelectedImage(imgUrl);
                    openImageLightbox(imgUrl);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openImageLightbox(imgUrl);
                    }
                  }}
                  style={{backgroundColor: pdpPal.surface, borderColor: pdpPal.border}}
                  className={`store-fit-frame group w-full p-1 border ${pdpStyle.archetype.cardRadius} cursor-zoom-in`}
                >
                  <span className="absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/90 text-[#1F1A16] border border-[#E4D9C8] text-[11px] font-semibold shadow-xs">
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Full Image</span>
                  </span>
                </ProductImageFrame>
              ))}
            </div>
          ) : (
            <>
              <ProductImageFrame
                src={selectedImage}
                alt={product.name}
                floatingIcons={product.floatingIcons}
                imageMotion={product.imageMotion}
                seed={product.id}
                aspectClass="aspect-[1200/896]"
                targetWidth={1200}
                targetHeight={896}
                priority
                quality={92}
                role="button"
                tabIndex={0}
                onClick={() => openImageLightbox(selectedImage)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openImageLightbox(selectedImage);
                  }
                }}
                style={{backgroundColor: pdpPal.surface, borderColor: pdpPal.border}}
                className={`store-fit-frame group w-full p-1 border ${pdpStyle.archetype.cardRadius} cursor-zoom-in`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openImageLightbox(selectedImage);
                  }}
                  className="absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/90 hover:bg-white text-[#1F1A16] border border-[#E4D9C8] text-[11px] font-semibold shadow-xs cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>Full Image</span>
                </button>
              </ProductImageFrame>

              {gallery.length > 1 && (
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                  {gallery.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setSelectedImage(imgUrl)}
                      style={{
                        backgroundColor: pdpPal.surface,
                        borderColor: selectedImage === imgUrl ? pdpPal.accent : pdpPal.border,
                      }}
                      className={`store-fit-frame aspect-[4/3] p-1 ${pdpStyle.archetype.cardRadius} overflow-hidden border transition-all cursor-pointer ${
                        selectedImage === imgUrl ? 'ring-1' : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      <ResilientImage
                        src={imgUrl}
                        alt={`${product.name} view ${idx + 1}`}
                        className="w-full h-full object-contain"
                      />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Purchase Summary Column */}
        <div
          className={`${isWideStageCenter ? 'lg:col-span-12 max-w-4xl mx-auto w-full' : 'lg:col-span-6'} ${
            isLeftBuyBox ? 'lg:order-first' : ''
          } space-y-6`}
        >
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

            <h1
              style={
                isThemeFieldOverridden(theme, 'productTitleColor')
                  ? {color: theme?.productTitleColor}
                  : {color: pdpPal.text}
              }
              className="font-display text-3xl sm:text-4xl font-semibold leading-tight mb-2 [text-wrap:balance]"
            >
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
                <span className="text-xs font-semibold" style={{color: pdpPal.text}}>
                  {averageRating.toFixed(1)} ({reviews.length} verified review
                  {reviews.length === 1 ? '' : 's'})
                </span>
              </div>
            )}

            <p
              style={
                isThemeFieldOverridden(theme, 'productExcerptColor')
                  ? {color: theme?.productExcerptColor}
                  : {color: pdpPal.muted}
              }
              className="text-sm sm:text-base leading-relaxed"
            >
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
          <div
            style={{borderColor: pdpPal.border}}
            className="py-4 border-y flex flex-wrap items-baseline gap-3 tabular-nums"
          >
            <span
              style={
                isThemeFieldOverridden(theme, 'productPriceColor')
                  ? {color: theme?.productPriceColor}
                  : {color: pdpPal.text}
              }
              className="text-3xl font-bold"
            >
              {formatCurrency(finalSalePrice, currency, rates)}
            </span>
            {finalRegularPrice > finalSalePrice && (
              <span
                style={
                  isThemeFieldOverridden(theme, 'productRegularPriceColor')
                    ? {color: theme?.productRegularPriceColor}
                    : {color: pdpPal.muted}
                }
                className="text-lg line-through"
              >
                {formatCurrency(finalRegularPrice, currency, rates)}
              </span>
            )}
            {discount > 0 && (
              <span
                style={
                  isThemeFieldOverridden(theme, 'productDiscountColor')
                    ? {color: theme?.productDiscountColor}
                    : {color: pdpPal.accent}
                }
                className="text-sm font-semibold"
              >
                Save {discount}%
              </span>
            )}
            {currency !== 'INR' && (
              <span style={{color: pdpPal.muted}} className="text-xs ml-auto">
                Base INR: {formatINR(finalSalePrice)}
              </span>
            )}
          </div>

          {/* Digital / Downloadable Info Banner */}
          {(product.productType === 'downloadable' || product.productType === 'virtual') && (
            <div
              style={{
                backgroundColor: pdpPal.surface,
                borderColor: pdpPal.border,
                color: pdpPal.text,
              }}
              className="p-3.5 rounded-lg border flex items-center gap-3 text-xs"
            >
              <Download className="w-4 h-4 shrink-0" style={{color: pdpPal.accent}} />
              <span>
                <strong>Digital / Virtual Delivery:</strong> Instant download link unlocked after
                order confirmation
                {product.downloadLimit ? ` (Limit: ${product.downloadLimit} downloads` : ' (Unlimited downloads'}
                {product.downloadExpiryDays ? `, expires in ${product.downloadExpiryDays} days)` : ')'}.
              </span>
            </div>
          )}

          {/* Option Groups (Size, Color, Swatches) & Variation Dropdowns */}
          {(selectableAttributes.length > 0 || enabledVariants.length > 0) && (
            <div
              style={{
                backgroundColor: pdpPal.surface,
                borderColor: pdpPal.border,
                color: pdpPal.text,
              }}
              className="border rounded-xl p-4 space-y-4"
            >
              {selectableAttributes.length > 0 ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p
                      style={{color: pdpPal.muted}}
                      className="text-xs font-semibold uppercase tracking-wider"
                    >
                      Select Options (Auto-updates image &amp; variation price)
                    </p>
                    {customVariantLabel && (
                      <span style={{color: pdpPal.accent}} className="text-[11px] font-semibold">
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
                        <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
                          <label
                            style={{color: pdpPal.text}}
                            className="font-semibold flex items-center gap-2"
                          >
                            <span>{attr.name}:</span>
                            {chosenTerm?.colorCode && (
                              <span
                                className="inline-block w-3.5 h-3.5 rounded-full border border-current/25"
                                style={{backgroundColor: chosenTerm.colorCode}}
                              />
                            )}
                            <span style={{color: pdpPal.accent}} className="font-bold">
                              {chosenVal}
                            </span>
                          </label>
                          <div className="flex items-center gap-2.5">
                            {attr.sizeChart?.enabled &&
                              attr.sizeChart.columns.length > 0 &&
                              attr.sizeChart.rows.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSizeChartModal({
                                      chart: attr.sizeChart!,
                                      sourceLabel: `${attr.name} Size Chart`,
                                      highlightValue: chosenVal,
                                    })
                                  }
                                  style={{
                                    backgroundColor: pdpPal.bg,
                                    borderColor: pdpPal.accent,
                                    color: pdpPal.accent,
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-semibold transition-colors cursor-pointer"
                                >
                                  <Ruler className="w-3 h-3" />
                                  <span>Size Chart</span>
                                </button>
                              )}
                            <span style={{color: pdpPal.muted}} className="text-[11px]">
                              {terms.length} option{terms.length === 1 ? '' : 's'}
                            </span>
                          </div>
                        </div>

                        {attr.displayStyle !== 'buttons' && (
                          <select
                            aria-label={`Select ${attr.name}`}
                            value={chosenVal}
                            onChange={(e) => handleSelectOptionValue(attr.name, e.target.value)}
                            style={{
                              backgroundColor: pdpPal.bg,
                              borderColor: pdpPal.border,
                              color: pdpPal.text,
                            }}
                            className="w-full px-3.5 py-2.5 text-sm font-medium border rounded-md focus:outline-none cursor-pointer"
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
                                  style={
                                    isActive
                                      ? {
                                          backgroundColor: pdpPal.accent,
                                          borderColor: pdpPal.accent,
                                          color: pdpPal.accentText,
                                        }
                                      : {
                                          backgroundColor: pdpPal.bg,
                                          borderColor: pdpPal.border,
                                          color: pdpPal.text,
                                        }
                                  }
                                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md border text-xs transition-all font-medium cursor-pointer"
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
                    <div
                      style={{borderColor: pdpPal.border}}
                      className="pt-2 border-t space-y-1.5"
                    >
                      <label style={{color: pdpPal.text}} className="block text-xs font-semibold">
                        Edition / Package
                      </label>
                      <select
                        aria-label="Select Variation"
                        value={activeVariant?.id || ''}
                        onChange={(e) => handleSelectVariant(e.target.value)}
                        style={{
                          backgroundColor: pdpPal.bg,
                          borderColor: pdpPal.border,
                          color: pdpPal.text,
                        }}
                        className="w-full px-3.5 py-2 text-xs font-medium border rounded-md cursor-pointer"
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
                  <p
                    style={{color: pdpPal.muted}}
                    className="text-xs font-semibold uppercase tracking-wider"
                  >
                    Select Option / Variation (Auto-updates gallery &amp; stock)
                  </p>
                  <select
                    aria-label="Select Variation"
                    value={activeVariant?.id || ''}
                    onChange={(e) => handleSelectVariant(e.target.value)}
                    style={{
                      backgroundColor: pdpPal.bg,
                      borderColor: pdpPal.border,
                      color: pdpPal.text,
                    }}
                    className="w-full px-3.5 py-2.5 text-sm font-medium border rounded-md focus:outline-none cursor-pointer"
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
                          style={
                            active
                              ? {
                                  backgroundColor: pdpPal.accent,
                                  borderColor: pdpPal.accent,
                                  color: pdpPal.accentText,
                                }
                              : {
                                  backgroundColor: pdpPal.bg,
                                  borderColor: pdpPal.border,
                                  color: pdpPal.text,
                                }
                          }
                          className={`text-left px-3.5 py-2.5 rounded-md border text-xs transition-colors cursor-pointer ${
                            active ? 'font-semibold' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2 min-w-0">
                              {variant.colorCode && (
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-current/25 shrink-0"
                                  style={{backgroundColor: variant.colorCode}}
                                />
                              )}
                              <span className="truncate">{variant.label}</span>
                            </span>
                            <span className="tabular-nums opacity-85 shrink-0">
                              {variant.priceDelta === 0
                                ? 'Base'
                                : variant.priceDelta > 0
                                  ? `+${formatCurrency(variant.priceDelta, currency, rates)}`
                                  : formatCurrency(variant.priceDelta, currency, rates)}
                            </span>
                          </div>
                          {typeof variant.stock === 'number' && (
                            <p className="text-[10px] opacity-80 mt-0.5">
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
            <div
              style={{
                backgroundColor: pdpPal.surface,
                borderColor: pdpPal.border,
                color: pdpPal.text,
              }}
              className="p-4 border rounded-lg space-y-2.5"
            >
              <p
                style={{color: pdpPal.accent}}
                className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5"
              >
                <Layers className="w-4 h-4" />
                Included Offerings in This Grouped Collection
              </p>
              <div className="space-y-2">
                {groupedChildren.map((child) => (
                  <div
                    key={child.id}
                    style={{
                      backgroundColor: pdpPal.bg,
                      borderColor: pdpPal.border,
                    }}
                    className="flex flex-wrap items-center justify-between gap-2.5 p-2.5 rounded border"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectProduct(child.slug)}
                      className="store-product-title text-xs font-semibold text-left hover:underline cursor-pointer"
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
                        className="store-btn-primary store-btn-add-to-cart px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Single Inside-Product Size Chart Button + Expandable Card */}
          {resolvedSizeChart && (
            <div
              style={{backgroundColor: pdpPal.surface, borderColor: pdpPal.border}}
              className="border rounded-xl p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <Ruler className="w-4 h-4" style={{color: pdpPal.accent}} />
                  <span className="text-xs font-semibold">
                    {resolvedSizeChart.title || 'Product Size Guide & Measurements'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInlineSizeChartOpen((p) => !p)}
                    className="store-hyperlink text-[11px] font-semibold underline cursor-pointer"
                    style={
                      isThemeFieldOverridden(theme, 'linkColor')
                        ? undefined
                        : {color: pdpPal.accent}
                    }
                  >
                    {inlineSizeChartOpen ? 'Hide Table' : 'View Inline'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSizeChartModal({
                        chart: resolvedSizeChart,
                        sourceLabel: 'Product Size Chart',
                        highlightValue:
                          resolvedSizeChart.linkedOptionName &&
                          selectedOptions[resolvedSizeChart.linkedOptionName]
                            ? selectedOptions[resolvedSizeChart.linkedOptionName]
                            : Object.values(selectedOptions)[0],
                      })
                    }
                    style={{
                      backgroundColor: pdpPal.accent,
                      color: pdpPal.accentText,
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer"
                  >
                    <Ruler className="w-3 h-3" />
                    <span>Open Full Size Chart</span>
                  </button>
                </div>
              </div>

              {inlineSizeChartOpen && (
                <div className="space-y-2 pt-1">
                  {resolvedSizeChart.unitNote && (
                    <p style={{color: pdpPal.muted}} className="text-[11px]">
                      {resolvedSizeChart.unitNote}
                    </p>
                  )}
                  <div className="overflow-x-auto border rounded-lg" style={{borderColor: pdpPal.border}}>
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr style={{backgroundColor: pdpPal.bg}}>
                          {resolvedSizeChart.columns.map((col, ci) => (
                            <th
                              key={ci}
                              style={{borderColor: pdpPal.border}}
                              className="px-2.5 py-2 font-semibold border-b whitespace-nowrap"
                            >
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {resolvedSizeChart.rows.map((row, ri) => (
                          <tr key={ri} className="odd:bg-black/[0.02]">
                            {resolvedSizeChart.columns.map((_, ci) => (
                              <td
                                key={ci}
                                style={{borderColor: pdpPal.border}}
                                className="px-2.5 py-1.5 border-b whitespace-nowrap tabular-nums"
                              >
                                {row[ci] || '—'}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Quantity & Buy CTAs (Honor Per-Product & Global Add to Cart / Buy Now ON/OFF Toggles) */}
          {product.productType === 'external' && product.externalUrl ? (
            <a
              href={product.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="store-btn-primary w-full h-12 px-6 inline-flex items-center justify-center gap-2 text-sm transition-all"
            >
              <span>{product.externalButtonText || 'Buy from Partner Sanctum'}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          ) : !showAddToCart && !showBuyNow ? (
            <div
              style={{backgroundColor: pdpPal.surface, borderColor: pdpPal.border}}
              className="border rounded-lg p-3.5 text-xs flex items-center justify-between gap-3"
            >
              <span style={{color: pdpPal.muted}}>
                Catalog Inquiry Mode: Direct cart checkout is disabled for this offering.
              </span>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div
                style={{
                  backgroundColor: pdpPal.surface,
                  borderColor: pdpPal.border,
                  color: pdpPal.text,
                }}
                className="inline-flex items-center justify-between border rounded-md min-h-12 px-2 shrink-0"
              >
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-8 h-8 flex items-center justify-center hover:bg-black/10 rounded cursor-pointer"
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
                  className="w-8 h-8 flex items-center justify-center hover:bg-black/10 rounded cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {showAddToCart && (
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
                  className={`store-btn-add-to-cart ${
                    showBuyNow
                      ? 'store-secondary-btn flex-1 min-h-12 px-5 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-semibold border rounded-md'
                      : 'store-btn-primary flex-1 min-h-12 px-5 py-2.5 inline-flex items-center justify-center gap-2 text-sm'
                  } transition-all disabled:opacity-50 text-center leading-tight cursor-pointer`}
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span>{backorderMode === 'allow' && effectiveStock <= 0 ? 'Backorder' : 'Add to Cart'}</span>
                </button>
              )}

              {showBuyNow && (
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
                  className="store-btn-primary store-btn-buy-now flex-1 min-h-12 px-5 py-2.5 inline-flex items-center justify-center gap-2 text-sm transition-all disabled:opacity-50 text-center leading-tight cursor-pointer"
                >
                  <span>Buy Now &amp; Checkout</span>
                </button>
              )}
            </div>
          )}

          {/* Save to Wishlist & Share Product Link Action Row */}
          {(features.wishlistEnabled || features.shareButtonEnabled) && (
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {features.wishlistEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    const next = toggleWishlistId(product.id);
                    setWishlisted(next.saved);
                  }}
                  style={{
                    backgroundColor: wishlisted ? '#FDF2F2' : pdpPal.surface,
                    borderColor: wishlisted ? '#7A241D' : pdpPal.border,
                    color: wishlisted ? '#7A241D' : pdpPal.text,
                  }}
                  className="inline-flex items-center gap-2 px-3.5 py-2 border rounded-md text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-[#7A241D] text-[#7A241D]' : ''}`} />
                  <span>{wishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}</span>
                </button>
              )}

              {features.shareButtonEnabled && (
                <button
                  type="button"
                  onClick={() => void handleShareProduct()}
                  style={{
                    backgroundColor: shareCopied ? '#EDF7EE' : pdpPal.surface,
                    borderColor: shareCopied ? '#1D5E2A' : pdpPal.border,
                    color: shareCopied ? '#1D5E2A' : pdpPal.text,
                  }}
                  className="inline-flex items-center gap-2 px-3.5 py-2 border rounded-md text-xs font-semibold transition-colors cursor-pointer"
                >
                  {shareCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Share Product</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          {/* Dynamic Paired Product Offer Boxes */}
          {Array.isArray(product.productOffers) &&
            product.productOffers.length > 0 && (
              <div className="space-y-2.5">
                {product.productOffers.map((offer) => {
                  const offerProd = productPool.find((p) => p.id === offer.offerProductId);
                  if (!offerProd) return null;
                  const info = resolveProductOfferDisplay(offer, offerProd, currency, rates);
                  return (
                    <div
                      key={offer.id}
                      style={{
                        backgroundColor: pdpPal.surface,
                        borderColor: pdpPal.accent,
                        color: pdpPal.text,
                      }}
                      className="border rounded-lg p-3.5 flex flex-wrap sm:flex-nowrap items-center gap-3"
                    >
                      <div className="store-fit-frame w-12 h-12 rounded border bg-white shrink-0">
                        <ResilientImage
                          src={offerProd.imageUrl}
                          alt={offerProd.name}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="flex-1 min-w-0 text-sm">
                        <div
                          style={{color: pdpPal.accent}}
                          className="flex items-center gap-1.5 text-xs font-semibold"
                        >
                          <Gift className="w-4 h-4 shrink-0" />
                          <span>
                            {offer.isFree
                              ? offer.prepaidOnly
                                ? 'Prepaid Free Offer Included'
                                : 'Free Paired Gift Included'
                              : offer.prepaidOnly
                                ? 'Prepaid Paired Offer'
                                : 'Paired Product Offer'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectProduct(offerProd.slug)}
                          className="store-product-title font-semibold text-left hover:underline truncate block max-w-full cursor-pointer"
                        >
                          {offerProd.name}
                        </button>
                        <p style={{color: pdpPal.muted}} className="text-[11px]">
                          Original price:{' '}
                          <span className="line-through">{info.formattedOriginalPrice}</span> · Offer
                          price:{' '}
                          <strong style={{color: pdpPal.accent}}>{info.formattedOfferPrice}</strong>
                          {offer.prepaidOnly ? ' (Prepaid Online Orders)' : ' (Added with this product)'}
                        </p>
                      </div>
                      <span
                        style={{color: pdpPal.accent}}
                        className="text-sm font-bold tabular-nums shrink-0"
                      >
                        {info.formattedOfferPrice}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

          {/* Fast & Secure Delivery (National & International) & COD Serviceability Checker */}
          {product.productType !== 'virtual' &&
            product.productType !== 'downloadable' &&
            shippingDisplay.pinCheckerEnabled !== false && (
              <div
                style={{
                  backgroundColor: pdpPal.surface,
                  borderColor: pdpPal.border,
                  color: pdpPal.text,
                }}
                className="border rounded-lg p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <MapPin className="w-4 h-4 shrink-0" style={{color: pdpPal.accent}} />
                    <span>
                      {catShippingOverride?.pinCheckerTitle?.trim() || shippingDisplay.pinCheckerTitle}
                    </span>
                  </div>
                  <span style={{color: pdpPal.muted}} className="text-[11px]">
                    {catShippingOverride?.pinCheckerSublabel?.trim() ||
                      shippingDisplay.pinCheckerSublabel}
                  </span>
                </div>

                <form onSubmit={handlePinCheck} className="flex flex-wrap sm:flex-nowrap gap-2">
                  <input
                    type="text"
                    maxLength={10}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    placeholder={
                      catShippingOverride?.pinCheckerPlaceholder?.trim() ||
                      shippingDisplay.pinCheckerPlaceholder
                    }
                    aria-label="Delivery PIN or Postal Code"
                    style={{
                      backgroundColor: pdpPal.bg,
                      borderColor: pdpPal.border,
                      color: pdpPal.text,
                    }}
                    className="flex-1 min-w-[160px] px-3 py-2 text-xs font-mono-tabular border rounded focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={checkingPin}
                    className="store-btn-primary px-4 py-2 text-xs font-semibold rounded cursor-pointer shrink-0"
                  >
                    {checkingPin ? 'Checking...' : shippingDisplay.pinCheckerButtonText || 'Check'}
                  </button>
                </form>

                {pinError && <p className="text-xs text-[#DC2626]">{pinError}</p>}

                {couriers.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {couriers.map((c, idx) => (
                      <div
                        key={`${c.courierName}-${idx}`}
                        style={{
                          backgroundColor: pdpPal.bg,
                          borderColor: c.recommended ? pdpPal.accent : pdpPal.border,
                        }}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs px-3 py-2 rounded border"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold truncate">{c.courierName}</span>
                          {c.recommended && (
                            <span
                              style={{color: pdpPal.accent}}
                              className="text-[10px] font-bold uppercase tracking-wider"
                            >
                              · Best Affordable Rate
                            </span>
                          )}
                        </div>
                        <span
                          style={{color: pdpPal.accent}}
                          className="font-semibold tabular-nums"
                        >
                          {c.rateInr === 0 ? 'FREE' : formatCurrency(c.rateInr, currency, rates)} ·
                          Est. {c.etdDate} ({c.estimatedDays})
                          {c.codAvailable ? ' · COD Ready' : ' · Prepaid'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          {/* Product Restock / Email Notification Signup */}
          <div
            style={{
              backgroundColor: pdpPal.surface,
              borderColor: pdpPal.border,
              color: pdpPal.text,
            }}
            className="border rounded-lg p-4 space-y-2.5"
          >
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Bell className="w-4 h-4 shrink-0" style={{color: pdpPal.accent}} />
              <span>
                {effectiveStock > outThreshold
                  ? 'Receive Email Alerts for Sacred Batch Updates & Offers'
                  : 'Out of Stock — Notify Me by Email When Restocked'}
              </span>
            </div>
            <form onSubmit={handleNotifySubmit} className="flex flex-wrap sm:flex-nowrap gap-2">
              <input
                required
                type="email"
                value={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.value)}
                placeholder="you@example.com"
                aria-label="Email for product notification"
                style={{
                  backgroundColor: pdpPal.bg,
                  borderColor: pdpPal.border,
                  color: pdpPal.text,
                }}
                className="flex-1 min-w-[160px] px-3 py-2 text-xs border rounded focus:outline-none"
              />
              <button
                type="submit"
                className="store-secondary-btn px-4 py-2 text-xs font-semibold border rounded cursor-pointer shrink-0"
              >
                Notify Me
              </button>
            </form>
            {notifyMsg && (
              <p style={{color: pdpPal.accent}} className="text-xs font-medium">
                {notifyMsg}
              </p>
            )}
          </div>

          {/* Multi-Seller: Sold By, Other Sellers Offering This Item & Seller Reviews Tabs */}
          {multiSellerEnabled && (productVendor || sellerOffers.length > 0) && (
            <div
              style={{
                backgroundColor: pdpPal.surface,
                borderColor: pdpPal.border,
                color: pdpPal.text,
              }}
              className="border rounded-xl overflow-hidden"
            >
              <div
                style={{backgroundColor: pdpPal.bg, borderColor: pdpPal.border}}
                className="flex border-b"
              >
                <button
                  type="button"
                  onClick={() => setSellerTab('sold_by')}
                  style={
                    sellerTab === 'sold_by'
                      ? {backgroundColor: pdpPal.surface, color: pdpPal.accent, borderColor: pdpPal.accent}
                      : {color: pdpPal.muted}
                  }
                  className={`flex-1 px-4 py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    sellerTab === 'sold_by' ? 'border-b-2' : ''
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>Sold By {sellerOffers.length > 0 ? `& ${sellerOffers.length} More Seller(s)` : ''}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSellerTab('seller_reviews')}
                  style={
                    sellerTab === 'seller_reviews'
                      ? {backgroundColor: pdpPal.surface, color: pdpPal.accent, borderColor: pdpPal.accent}
                      : {color: pdpPal.muted}
                  }
                  className={`flex-1 px-4 py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    sellerTab === 'seller_reviews' ? 'border-b-2' : ''
                  }`}
                >
                  <Star className="w-3.5 h-3.5" />
                  <span>Seller Reviews ({sellerReviews.length})</span>
                </button>
              </div>

              {sellerTab === 'sold_by' ? (
                <div className="p-4 space-y-3">
                  {productVendor ? (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p style={{color: pdpPal.muted}} className="text-[11px] uppercase tracking-wider font-semibold">
                            Fulfilled &amp; Sold By
                          </p>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            {onNavigateVendor && productVendor.slug ? (
                              <button
                                type="button"
                                onClick={() => onNavigateVendor(productVendor.slug!)}
                                style={{color: pdpPal.accent}}
                                className="text-sm font-bold hover:underline cursor-pointer"
                              >
                                {productVendor.storeName}
                              </button>
                            ) : (
                              <span className="text-sm font-bold">{productVendor.storeName}</span>
                            )}
                            {productVendor.kycStatus === 'verified' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2E6F40]">
                                <ShieldCheck className="w-3.5 h-3.5" /> Verified Seller
                              </span>
                            )}
                          </div>
                          <div style={{color: pdpPal.muted}} className="flex flex-wrap items-center gap-2 text-[11px] mt-1 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Star className="w-3 h-3 text-[#F59E0B] fill-current" />
                              Service {(productVendor.avgServiceRating ?? 4.8).toFixed(1)} · Shipping {(productVendor.avgShippingRating ?? 4.9).toFixed(1)}
                            </span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {productVendor.responseTimeLabel || 'Replies within 2–4 hrs'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {onNavigateVendor && productVendor.slug && (
                            <button
                              type="button"
                              onClick={() => onNavigateVendor(productVendor.slug!)}
                              style={{borderColor: pdpPal.border, color: pdpPal.text, backgroundColor: pdpPal.bg}}
                              className="px-2.5 py-1.5 text-[11px] font-semibold border rounded cursor-pointer hover:opacity-85"
                            >
                              Visit Store
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setInqOpen((p) => !p)}
                            style={{borderColor: pdpPal.accent, color: pdpPal.accent}}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold border rounded cursor-pointer hover:opacity-85"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>{inqOpen ? 'Close' : 'Ask Seller'}</span>
                          </button>
                        </div>
                      </div>

                      {productVendor.vacationMode && (
                        <p className="text-xs text-[#9A6F26] bg-[#FFF8EC] border border-[#DFC48C] rounded p-2">
                          Store Vacation Notice: {productVendor.vacationMessage || 'Seller is currently on scheduled break.'}
                        </p>
                      )}

                      {productVendor.returnPolicy && (
                        <p style={{color: pdpPal.muted}} className="text-[11px] leading-relaxed">
                          <strong style={{color: pdpPal.text}}>Seller Return Policy:</strong> {productVendor.returnPolicy}
                        </p>
                      )}

                      {inqOpen && (
                        <form
                          onSubmit={handleSellerInquirySubmit}
                          style={{backgroundColor: pdpPal.bg, borderColor: pdpPal.border}}
                          className="border rounded-lg p-3 space-y-2"
                        >
                          <p className="text-xs font-semibold">Message {productVendor.storeName}</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              required
                              type="text"
                              value={inqName}
                              onChange={(e) => setInqName(e.target.value)}
                              placeholder="Your Name *"
                              style={{backgroundColor: pdpPal.surface, borderColor: pdpPal.border, color: pdpPal.text}}
                              className="px-2.5 py-1.5 text-xs border rounded"
                            />
                            <input
                              required
                              type="email"
                              value={inqEmail}
                              onChange={(e) => setInqEmail(e.target.value)}
                              placeholder="Email ID *"
                              style={{backgroundColor: pdpPal.surface, borderColor: pdpPal.border, color: pdpPal.text}}
                              className="px-2.5 py-1.5 text-xs border rounded"
                            />
                          </div>
                          <textarea
                            required
                            rows={2}
                            value={inqMsgText}
                            onChange={(e) => setInqMsgText(e.target.value)}
                            placeholder="Ask about availability, customization, or shipping..."
                            style={{backgroundColor: pdpPal.surface, borderColor: pdpPal.border, color: pdpPal.text}}
                            className="w-full px-2.5 py-1.5 text-xs border rounded"
                          />
                          {inqSuccess && <p className="text-[11px] text-[#2E6F40] font-medium">{inqSuccess}</p>}
                          {inqErr && <p className="text-[11px] text-[#DC2626] font-medium">{inqErr}</p>}
                          <button
                            type="submit"
                            disabled={inqSubmitting}
                            className="store-btn-primary px-3 py-1.5 text-[11px] font-semibold rounded cursor-pointer"
                          >
                            {inqSubmitting ? 'Sending...' : 'Send Seller Message'}
                          </button>
                        </form>
                      )}
                    </div>
                  ) : (
                    <p style={{color: pdpPal.muted}} className="text-xs">
                      Sold directly by <strong style={{color: pdpPal.text}}>{websiteName}</strong> Marketplace Flagship.
                    </p>
                  )}

                  {sellerOffers.length > 0 && (
                    <div style={{borderColor: pdpPal.border}} className="pt-3 border-t space-y-2">
                      <p className="text-xs font-semibold">
                        Other Verified Sellers Offering This Item ({sellerOffers.length})
                      </p>
                      <div className="space-y-2">
                        {sellerOffers.map((offer) => (
                          <div
                            key={offer.product.id}
                            style={{backgroundColor: pdpPal.bg, borderColor: pdpPal.border}}
                            className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded border text-xs"
                          >
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() =>
                                  offer.vendor?.slug && onNavigateVendor
                                    ? onNavigateVendor(offer.vendor.slug)
                                    : onSelectProduct(offer.product.slug)
                                }
                                style={{color: pdpPal.accent}}
                                className="font-semibold hover:underline text-left cursor-pointer"
                              >
                                {offer.vendor?.storeName || offer.product.vendorName || 'Partner Seller'}
                              </button>
                              <p style={{color: pdpPal.muted}} className="text-[11px]">
                                ★ {(offer.vendor?.avgServiceRating ?? 4.8).toFixed(1)} · Stock: {offer.product.stock}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-bold tabular-nums">
                                {formatCurrency(offer.product.salePrice, currency, rates)}
                              </span>
                              <button
                                type="button"
                                onClick={() => onSelectProduct(offer.product.slug)}
                                style={{borderColor: pdpPal.border, backgroundColor: pdpPal.surface}}
                                className="px-2 py-1 text-[11px] font-semibold border rounded cursor-pointer"
                              >
                                View
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onAddToCart(
                                    offer.product,
                                    offer.product.variants[0]?.id || 'var-standard',
                                    1,
                                    false,
                                  )
                                }
                                className="store-btn-primary px-2.5 py-1 text-[11px] rounded cursor-pointer"
                              >
                                Add
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 space-y-3">
                  {productVendor && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs">
                        <p className="font-semibold">{productVendor.storeName} Seller Ratings</p>
                        <p style={{color: pdpPal.muted}} className="tabular-nums">
                          Service: {(productVendor.avgServiceRating ?? 4.8).toFixed(1)}/5 · Shipping Speed:{' '}
                          {(productVendor.avgShippingRating ?? 4.9).toFixed(1)}/5
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSRevOpen((p) => !p)}
                        style={{borderColor: pdpPal.accent, color: pdpPal.accent}}
                        className="px-2.5 py-1 text-[11px] font-semibold border rounded cursor-pointer"
                      >
                        {sRevOpen ? 'Hide Form' : 'Rate Seller'}
                      </button>
                    </div>
                  )}

                  {sRevOpen && productVendor && (
                    <div
                      style={{backgroundColor: pdpPal.bg, borderColor: pdpPal.border}}
                      className="border rounded-lg p-3 space-y-2 text-xs"
                    >
                      {!sellerReviewEligibility?.loggedIn ? (
                        <div className="space-y-2">
                          <p style={{color: pdpPal.muted}} className="leading-relaxed">
                            Please log in to your account and purchase from this seller to leave a seller rating.
                          </p>
                          {onOpenAccount && (
                            <button
                              type="button"
                              onClick={onOpenAccount}
                              className="store-btn-primary px-3 py-1.5 text-[11px] font-semibold rounded cursor-pointer"
                            >
                              Sign In to Rate Seller
                            </button>
                          )}
                        </div>
                      ) : sellerReviewEligibility.alreadyReviewed ? (
                        <p className="text-[11px] text-[#2E6F40] font-medium">
                          {sRevSuccess || 'You have already submitted a verified review for this seller.'}
                        </p>
                      ) : !sellerReviewEligibility.hasPurchased ? (
                        <p style={{color: pdpPal.muted}} className="leading-relaxed">
                          Verified purchase required: you can rate this seller only after purchasing one of their products.
                        </p>
                      ) : (
                        <form onSubmit={handleSellerReviewSubmit} className="space-y-2">
                          {sellerReviewEligibility.orderNumber && (
                            <p style={{color: pdpPal.muted}} className="text-[11px]">
                              Verified Order:{' '}
                              <span className="font-mono-tabular font-semibold" style={{color: pdpPal.text}}>
                                {sellerReviewEligibility.orderNumber}
                              </span>
                            </p>
                          )}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <select
                              value={sRevShipRating}
                              onChange={(e) => setSRevShipRating(Number(e.target.value))}
                              style={{backgroundColor: pdpPal.surface, borderColor: pdpPal.border, color: pdpPal.text}}
                              className="px-2 py-1.5 border rounded"
                            >
                              {[5, 4, 3, 2, 1].map((n) => (
                                <option key={n} value={n}>
                                  Shipping: {n} ★
                                </option>
                              ))}
                            </select>
                            <select
                              value={sRevServRating}
                              onChange={(e) => setSRevServRating(Number(e.target.value))}
                              style={{backgroundColor: pdpPal.surface, borderColor: pdpPal.border, color: pdpPal.text}}
                              className="px-2 py-1.5 border rounded"
                            >
                              {[5, 4, 3, 2, 1].map((n) => (
                                <option key={n} value={n}>
                                  Service: {n} ★
                                </option>
                              ))}
                            </select>
                          </div>
                          <textarea
                            required
                            rows={2}
                            value={sRevComment}
                            onChange={(e) => setSRevComment(e.target.value)}
                            placeholder="Comment on packaging, dispatch speed & seller support..."
                            style={{backgroundColor: pdpPal.surface, borderColor: pdpPal.border, color: pdpPal.text}}
                            className="w-full px-2.5 py-1.5 border rounded"
                          />
                          {sRevSuccess && <p className="text-[11px] text-[#2E6F40] font-medium">{sRevSuccess}</p>}
                          {sRevErr && <p className="text-[11px] text-[#DC2626] font-medium">{sRevErr}</p>}
                          <button
                            type="submit"
                            disabled={sRevSubmitting}
                            className="store-btn-primary px-3 py-1.5 text-[11px] font-semibold rounded cursor-pointer"
                          >
                            {sRevSubmitting ? 'Publishing...' : 'Submit Seller Rating'}
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  {sellerReviews.length === 0 ? (
                    <p style={{color: pdpPal.muted}} className="text-xs">
                      No seller service reviews yet. Be the first buyer to rate dispatch speed &amp; seller communication.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {sellerReviews.map((sr) => (
                        <div
                          key={sr.id}
                          style={{backgroundColor: pdpPal.bg, borderColor: pdpPal.border}}
                          className="border rounded-lg p-2.5 text-xs space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1 font-semibold">
                            <span>{sr.customerName}</span>
                            <span style={{color: pdpPal.accent}} className="tabular-nums text-[11px]">
                              Shipping {sr.shippingRating}/5 ★ · Service {sr.serviceRating}/5 ★
                            </span>
                          </div>
                          <p style={{color: pdpPal.text}}>{sr.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Store Trust Promises (Editable Global & Per-Category) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {[
              {icon: Truck, text: catShippingOverride?.trustPromise1?.trim() || shippingDisplay.trustPromise1},
              {icon: CheckCircle2, text: catShippingOverride?.trustPromise2?.trim() || shippingDisplay.trustPromise2},
              {icon: ShieldCheck, text: catShippingOverride?.trustPromise3?.trim() || shippingDisplay.trustPromise3},
              {icon: Sparkles, text: catShippingOverride?.trustPromise4?.trim() || shippingDisplay.trustPromise4},
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  style={{
                    backgroundColor: pdpPal.surface,
                    borderColor: pdpPal.border,
                    color: pdpPal.text,
                  }}
                  className="flex items-center gap-2.5 p-3 border rounded-md text-xs"
                >
                  <Icon className="w-4 h-4 shrink-0" style={{color: pdpPal.accent}} />
                  <span>{item.text}</span>
                </div>
              );
            })}
          </div>

          {/* 100-Style Product Description & Specifications Block */}
          {(() => {
            const useCustomDescColors = Boolean(productDescriptionColors?.customColorsEnabled);
            const dPal = {
              ...descStyle.palette,
              bg:
                useCustomDescColors && productDescriptionColors?.bgColor
                  ? productDescriptionColors.bgColor
                  : useCustomPdpColors && productPageColors?.bgColor
                    ? productPageColors.bgColor
                    : isThemeFieldOverridden(theme, 'pageBgColor')
                      ? theme?.pageBgColor || descStyle.palette.bg
                      : descStyle.palette.bg,
              surface:
                useCustomDescColors && productDescriptionColors?.surfaceBgColor
                  ? productDescriptionColors.surfaceBgColor
                  : useCustomPdpColors && productPageColors?.surfaceBgColor
                    ? productPageColors.surfaceBgColor
                    : isThemeFieldOverridden(theme, 'surfaceBgColor')
                      ? theme?.surfaceBgColor || descStyle.palette.surface
                      : descStyle.palette.surface,
              border:
                useCustomDescColors && productDescriptionColors?.borderColor
                  ? productDescriptionColors.borderColor
                  : useCustomPdpColors && productPageColors?.borderColor
                    ? productPageColors.borderColor
                    : isThemeFieldOverridden(theme, 'cardBorderColor')
                      ? theme?.cardBorderColor || descStyle.palette.border
                      : descStyle.palette.border,
              text:
                useCustomDescColors && productDescriptionColors?.textColor
                  ? productDescriptionColors.textColor
                  : useCustomPdpColors && productPageColors?.textColor
                    ? productPageColors.textColor
                    : isThemeFieldOverridden(theme, 'bodyColor')
                      ? theme?.bodyColor || descStyle.palette.text
                      : descStyle.palette.text,
              muted:
                useCustomDescColors && productDescriptionColors?.mutedTextColor
                  ? productDescriptionColors.mutedTextColor
                  : useCustomPdpColors && productPageColors?.mutedTextColor
                    ? productPageColors.mutedTextColor
                    : isThemeFieldOverridden(theme, 'mutedTextColor')
                      ? theme?.mutedTextColor || descStyle.palette.muted
                      : descStyle.palette.muted,
              accent:
                useCustomDescColors && productDescriptionColors?.accentColor
                  ? productDescriptionColors.accentColor
                  : useCustomPdpColors && productPageColors?.accentColor
                    ? productPageColors.accentColor
                    : isThemeFieldOverridden(theme, 'primaryAccentColor')
                      ? theme?.primaryAccentColor || descStyle.palette.accent
                      : descStyle.palette.accent,
              accentText: isThemeFieldOverridden(theme, 'primaryBtnTextColor')
                ? theme?.primaryBtnTextColor || descStyle.palette.accentText
                : descStyle.palette.accentText,
            };
            const dKey = descStyle.archetype.key;

            const baseSpecRows: Array<{label: string; value: string; mono?: boolean}> = [
              {label: 'Origin', value: (product.origin || '').trim()},
              {label: 'Dimensions / Grade', value: (product.weightOrSize || '').trim()},
              {label: 'Catalog SKU', value: (activeVariant?.sku || product.sku || '').trim(), mono: true},
              {label: 'Category', value: (product.category || '').trim()},
            ].filter((r) => Boolean(r.value));

            const visibleAttrRows = (product.attributes || [])
              .filter((attr) => attr.visibleInSpecs !== false && attr.name?.trim())
              .map((attr) => ({
                label: attr.name.trim(),
                value: getNormalizedTerms(attr)
                  .map((t) => t.label.trim())
                  .filter(Boolean)
                  .join(', '),
              }))
              .filter((row) => Boolean(row.value));

            const cleanCustomSpecs = (product.customSpecs || [])
              .map((sp) => ({label: (sp.label || '').trim(), value: (sp.value || '').trim()}))
              .filter((sp) => Boolean(sp.label && sp.value));

            const cleanTags = (product.tags || []).map((t) => t.trim()).filter(Boolean);
            const hasAnySpecs =
              baseSpecRows.length > 0 ||
              visibleAttrRows.length > 0 ||
              cleanCustomSpecs.length > 0 ||
              cleanTags.length > 0;

            const specsGridNode = (
              <div className="space-y-4">
                {(baseSpecRows.length > 0 || visibleAttrRows.length > 0 || cleanCustomSpecs.length > 0) && (
                  <dl className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs">
                    {baseSpecRows.map((row) => (
                      <div key={row.label}>
                        <dt style={{color: dPal.muted}}>{row.label}</dt>
                        <dd
                          style={{color: dPal.text}}
                          className={`${row.mono ? 'font-mono-tabular ' : ''}font-semibold mt-0.5`}
                        >
                          {row.value}
                        </dd>
                      </div>
                    ))}
                    {visibleAttrRows.map((row) => (
                      <div key={row.label}>
                        <dt style={{color: dPal.muted}}>{row.label}</dt>
                        <dd style={{color: dPal.text}} className="font-semibold mt-0.5">
                          {row.value}
                        </dd>
                      </div>
                    ))}
                    {cleanCustomSpecs.map((sp, sIdx) => (
                      <div key={`${sp.label}-${sIdx}`}>
                        <dt style={{color: dPal.muted}}>{sp.label}</dt>
                        <dd style={{color: dPal.text}} className="font-semibold mt-0.5">
                          {sp.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
                {cleanTags.length > 0 && (
                  <div
                    style={{borderColor: dPal.border}}
                    className={`flex flex-wrap gap-1.5 ${
                      baseSpecRows.length > 0 || visibleAttrRows.length > 0 || cleanCustomSpecs.length > 0
                        ? 'pt-2 border-t'
                        : ''
                    }`}
                  >
                    {cleanTags.map((tag) => (
                      <span
                        key={tag}
                        style={{
                          backgroundColor: dPal.bg,
                          borderColor: dPal.border,
                          color: dPal.muted,
                        }}
                        className="text-[11px] px-2 py-0.5 border rounded"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );

            const tabsCfg = product.productTabsConfig;
            const tabLayoutMode = tabsCfg?.layout || 'default';
            const sigCfg = tabsCfg?.significance;
            const specCfg = tabsCfg?.specs;
            const vidhiCfg = tabsCfg?.vidhi;

            const showSignificance =
              !sigCfg?.deleted && sigCfg?.enabled !== false && Boolean((product.description || '').trim());
            const showSpecs =
              !specCfg?.deleted && specCfg?.enabled !== false && hasAnySpecs;
            const showVidhi =
              !vidhiCfg?.deleted && vidhiCfg?.enabled !== false && Boolean((product.ritualNote || '').trim());

            const significanceLabel = (sigCfg?.title || '').trim() || 'Sacred Significance';
            const specsLabel = (specCfg?.title || '').trim() || 'Specifications & Tags';
            const vidhiLabel = (vidhiCfg?.title || '').trim() || 'Wearing Vidhi';

            const cleanCustomTabs = (product.customTabs || [])
              .filter((tab) => tab.enabled !== false)
              .map((tab) => ({
                id: tab.id,
                title: (tab.title || '').trim(),
                content: (tab.content || '').trim(),
                specs: (tab.specs || [])
                  .map((s) => ({label: (s.label || '').trim(), value: (s.value || '').trim()}))
                  .filter((s) => Boolean(s.label && s.value)),
              }))
              .filter((tab) => Boolean(tab.title && (tab.content || tab.specs.length > 0)));

            const tabEntries: Array<{id: string; label: string; node: ReactNode}> = [];
            if (showSignificance) {
              tabEntries.push({
                id: 'significance',
                label: significanceLabel,
                node: <p className="whitespace-pre-line">{product.description}</p>,
              });
            }
            if (showSpecs) {
              tabEntries.push({
                id: 'specs',
                label: specsLabel,
                node: specsGridNode,
              });
            }
            if (showVidhi) {
              tabEntries.push({
                id: 'vidhi',
                label: vidhiLabel,
                node: <p className="whitespace-pre-line">{product.ritualNote}</p>,
              });
            }
            for (const cTab of cleanCustomTabs) {
              tabEntries.push({
                id: `custom-${cTab.id}`,
                label: cTab.title,
                node: (
                  <div className="space-y-3">
                    {cTab.content && <p className="whitespace-pre-line">{cTab.content}</p>}
                    {cTab.specs.length > 0 && (
                      <dl
                        style={{borderColor: dPal.border}}
                        className={`grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-4 text-xs ${
                          cTab.content ? 'pt-2.5 border-t' : ''
                        }`}
                      >
                        {cTab.specs.map((sp, spIdx) => (
                          <div key={`${sp.label}-${spIdx}`}>
                            <dt style={{color: dPal.muted}}>{sp.label}</dt>
                            <dd style={{color: dPal.text}} className="font-semibold mt-0.5">
                              {sp.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>
                ),
              });
            }

            if (tabEntries.length === 0) return null;
            const resolvedActiveTab = tabEntries.some((t) => t.id === activeTab)
              ? activeTab
              : tabEntries[0].id;
            const activeTabEntry =
              tabEntries.find((t) => t.id === resolvedActiveTab) || tabEntries[0];

            // Explicit per-product Horizontal Tabs
            if (tabLayoutMode === 'horizontal') {
              return (
                <div
                  style={{backgroundColor: dPal.surface, borderColor: dPal.border, color: dPal.text}}
                  className="border rounded-xl overflow-hidden"
                >
                  <div
                    style={{backgroundColor: dPal.bg, borderColor: dPal.border}}
                    className="flex flex-wrap border-b overflow-x-auto"
                  >
                    {tabEntries.map((entry) => {
                      const active = resolvedActiveTab === entry.id;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => setActiveTab(entry.id)}
                          style={
                            active
                              ? {
                                  backgroundColor: dPal.surface,
                                  color: dPal.accent,
                                  borderColor: dPal.accent,
                                }
                              : {color: dPal.muted, borderColor: 'transparent'}
                          }
                          className="px-4 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer"
                        >
                          {entry.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="p-5 text-sm leading-relaxed">{activeTabEntry.node}</div>
                </div>
              );
            }

            // Explicit per-product Vertical Tabs
            if (tabLayoutMode === 'vertical') {
              return (
                <div
                  style={{backgroundColor: dPal.surface, borderColor: dPal.border, color: dPal.text}}
                  className="border rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12"
                >
                  <div
                    style={{backgroundColor: dPal.bg, borderColor: dPal.border}}
                    className="md:col-span-4 border-b md:border-b-0 md:border-r flex flex-col divide-y"
                  >
                    {tabEntries.map((entry) => {
                      const active = resolvedActiveTab === entry.id;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => setActiveTab(entry.id)}
                          style={{
                            borderColor: dPal.border,
                            backgroundColor: active ? dPal.surface : 'transparent',
                            color: active ? dPal.accent : dPal.muted,
                          }}
                          className={`w-full px-4 py-3.5 text-left text-xs font-semibold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                            active ? 'font-bold' : ''
                          }`}
                        >
                          <span className="truncate">{entry.label}</span>
                          {active && (
                            <span
                              style={{backgroundColor: dPal.accent}}
                              className="w-2 h-2 rounded-full shrink-0"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <div className="md:col-span-8 p-5 sm:p-6 text-sm leading-relaxed space-y-2">
                    <h3
                      style={{color: dPal.accent, borderColor: dPal.border}}
                      className="text-xs font-bold uppercase tracking-wider pb-2 border-b"
                    >
                      {activeTabEntry.label}
                    </h3>
                    {activeTabEntry.node}
                  </div>
                </div>
              );
            }

            // Explicit per-product Zig-Zag Layout
            if (tabLayoutMode === 'zigzag') {
              return (
                <div className="space-y-4">
                  {tabEntries.map((entry, idx) => {
                    const flipped = idx % 2 === 1;
                    return (
                      <div
                        key={entry.id}
                        style={{backgroundColor: dPal.surface, borderColor: dPal.border, color: dPal.text}}
                        className={`border rounded-xl overflow-hidden flex flex-col ${
                          flipped ? 'md:flex-row-reverse' : 'md:flex-row'
                        }`}
                      >
                        <div
                          style={{backgroundColor: dPal.bg, borderColor: dPal.border}}
                          className={`md:w-56 shrink-0 p-5 flex flex-col justify-center items-start gap-1.5 border-b md:border-b-0 ${
                            flipped ? 'md:border-l' : 'md:border-r'
                          }`}
                        >
                          <span
                            style={{color: dPal.accent}}
                            className="text-[11px] font-bold uppercase tracking-widest tabular-nums"
                          >
                            0{idx + 1}
                          </span>
                          <h3
                            style={{color: dPal.text}}
                            className="font-display text-lg font-semibold leading-snug"
                          >
                            {entry.label}
                          </h3>
                        </div>
                        <div className="flex-1 p-5 text-sm leading-relaxed">{entry.node}</div>
                      </div>
                    );
                  })}
                </div>
              );
            }

            // Explicit per-product Circle Tabs Layout
            if (tabLayoutMode === 'circle') {
              return (
                <div
                  style={{backgroundColor: dPal.surface, borderColor: dPal.border, color: dPal.text}}
                  className="border rounded-xl p-5 sm:p-6 space-y-5"
                >
                  <div className="relative flex flex-wrap items-start justify-center gap-4 sm:gap-7 pb-2">
                    {tabEntries.map((entry, idx) => {
                      const active = resolvedActiveTab === entry.id;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => setActiveTab(entry.id)}
                          className="flex flex-col items-center gap-2 max-w-[116px] text-center cursor-pointer group"
                        >
                          <span
                            style={
                              active
                                ? {
                                    backgroundColor: dPal.accent,
                                    color: dPal.accentText,
                                    borderColor: dPal.accent,
                                  }
                                : {
                                    backgroundColor: dPal.bg,
                                    color: dPal.text,
                                    borderColor: dPal.border,
                                  }
                            }
                            className={`w-12 h-12 rounded-full border-2 flex items-center justify-center text-sm font-bold tabular-nums transition-transform duration-200 ${
                              active ? 'scale-105 shadow-md' : 'group-hover:scale-105'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span
                            style={{color: active ? dPal.accent : dPal.muted}}
                            className={`text-[11px] leading-tight ${active ? 'font-bold' : 'font-medium'}`}
                          >
                            {entry.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div
                    style={{backgroundColor: dPal.bg, borderColor: dPal.border}}
                    className="p-5 rounded-xl border text-sm leading-relaxed space-y-2"
                  >
                    <h3
                      style={{color: dPal.accent}}
                      className="text-xs font-bold uppercase tracking-wider"
                    >
                      {activeTabEntry.label}
                    </h3>
                    {activeTabEntry.node}
                  </div>
                </div>
              );
            }

            if (dKey === 'accordion_cards') {
              return (
                <div className="space-y-2.5">
                  {tabEntries.map((item) => {
                    const isOpen = openAccordion === item.id;
                    return (
                      <div
                        key={item.id}
                        style={{backgroundColor: dPal.surface, borderColor: dPal.border, color: dPal.text}}
                        className="border rounded-xl overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenAccordion(isOpen ? '' : item.id)}
                          className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-left cursor-pointer"
                        >
                          <span>{item.label}</span>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                          />
                        </button>
                        {isOpen && (
                          <div
                            style={{borderColor: dPal.border, color: dPal.text}}
                            className="px-4 pb-4 pt-2 border-t text-sm leading-relaxed"
                          >
                            {item.node}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            }

            if (dKey === 'stacked_chapters' || dKey === 'timeline_ritual') {
              return (
                <div
                  style={{backgroundColor: dPal.surface, borderColor: dPal.border, color: dPal.text}}
                  className="border rounded-xl p-5 space-y-5"
                >
                  {tabEntries.map((entry, idx) => (
                    <div
                      key={entry.id}
                      style={idx > 0 ? {borderColor: dPal.border} : undefined}
                      className={idx > 0 ? 'pt-4 border-t space-y-1.5 text-sm leading-relaxed' : 'space-y-1.5 text-sm leading-relaxed'}
                    >
                      <span
                        style={{color: dPal.accent}}
                        className="text-[10px] font-bold uppercase tracking-wider block"
                      >
                        {String(idx + 1).padStart(2, '0')} · {entry.label}
                      </span>
                      {entry.node}
                    </div>
                  ))}
                </div>
              );
            }

            if (
              dKey === 'two_col_story_specs' ||
              dKey === 'split_sidebar_specs' ||
              dKey === 'compact_cards_grid' ||
              dKey === 'editorial_lead' ||
              dKey === 'boxed_spec_table'
            ) {
              return (
                <div
                  style={{backgroundColor: dPal.surface, borderColor: dPal.border, color: dPal.text}}
                  className="border rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-5"
                >
                  <div className={`${showSpecs ? 'md:col-span-7' : 'md:col-span-12'} space-y-3`}>
                    <h3 style={{color: dPal.accent}} className="text-xs font-bold uppercase tracking-wider">
                      {showSignificance ? significanceLabel : 'Product Story & Details'}
                    </h3>
                    {showSignificance && (
                      <p className="text-sm leading-relaxed whitespace-pre-line">{product.description}</p>
                    )}
                    {showVidhi && (
                      <p
                        style={{backgroundColor: dPal.bg, borderColor: dPal.border, color: dPal.muted}}
                        className="text-xs p-3 rounded-lg border leading-relaxed whitespace-pre-line"
                      >
                        <strong style={{color: dPal.text}}>{vidhiLabel}:</strong> {product.ritualNote}
                      </p>
                    )}
                    {cleanCustomTabs.map((ct) => (
                      <div
                        key={ct.id}
                        style={{backgroundColor: dPal.bg, borderColor: dPal.border}}
                        className="p-3 rounded-lg border space-y-1.5 text-xs"
                      >
                        <p style={{color: dPal.accent}} className="font-bold uppercase tracking-wider text-[11px]">
                          {ct.title}
                        </p>
                        {ct.content && <p className="text-sm leading-relaxed whitespace-pre-line">{ct.content}</p>}
                        {ct.specs.length > 0 && (
                          <dl className="grid grid-cols-2 gap-2 pt-1">
                            {ct.specs.map((sp, sIdx) => (
                              <div key={`${sp.label}-${sIdx}`}>
                                <dt style={{color: dPal.muted}}>{sp.label}</dt>
                                <dd style={{color: dPal.text}} className="font-semibold">
                                  {sp.value}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        )}
                      </div>
                    ))}
                  </div>
                  {showSpecs && (
                    <div
                      style={{borderColor: dPal.border}}
                      className="md:col-span-5 md:border-l md:pl-4 space-y-2"
                    >
                      <h3 style={{color: dPal.accent}} className="text-xs font-bold uppercase tracking-wider">
                        {specsLabel}
                      </h3>
                      {specsGridNode}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <div
                style={{backgroundColor: dPal.surface, borderColor: dPal.border, color: dPal.text}}
                className="border rounded-lg overflow-hidden"
              >
                <div
                  style={{backgroundColor: dPal.bg, borderColor: dPal.border}}
                  className={`flex flex-wrap border-b ${dKey === 'pill_tabs_clean' ? 'p-1.5 gap-1.5' : ''}`}
                >
                  {tabEntries.map((entry) => {
                    const active = resolvedActiveTab === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => setActiveTab(entry.id)}
                        style={
                          active
                            ? dKey === 'pill_tabs_clean'
                              ? {backgroundColor: dPal.accent, color: dPal.accentText}
                              : {
                                  backgroundColor: dPal.surface,
                                  color: dPal.accent,
                                  borderColor: dPal.accent,
                                }
                            : {color: dPal.muted}
                        }
                        className={`px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                          dKey === 'pill_tabs_clean'
                            ? 'rounded-full flex-1'
                            : active
                              ? 'border-b-2'
                              : ''
                        }`}
                      >
                        {entry.label}
                      </button>
                    );
                  })}
                </div>

                <div className="p-5 text-sm leading-relaxed">{activeTabEntry.node}</div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Product Upsells Section */}
      {upsellProducts.length > 0 && (
        <section style={{borderColor: pdpPal.border}} className="mt-14 pt-10 border-t">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold mb-5">
            Recommended Sacred Upgrades (Upsells)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-6">
            {upsellProducts.map((item) => (
              <div
                key={item.id}
                style={{
                  backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                  borderColor: 'var(--theme-border-color, #E4D9C8)',
                }}
                className="group border rounded-lg overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(item.slug)}
                  style={{borderColor: pdpPal.border}}
                  className="store-fit-frame aspect-[4/3] bg-[#F3ECE1] p-2 border-b overflow-hidden cursor-pointer"
                >
                  <ResilientImage
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-contain"
                  />
                </button>
                <div className="p-4 flex-1 flex flex-col">
                  <button
                    type="button"
                    onClick={() => onSelectProduct(item.slug)}
                    className="store-product-title font-display text-lg font-semibold text-left mb-1 cursor-pointer"
                  >
                    {item.name}
                  </button>
                  <p className="store-product-category text-xs mb-3">{item.category}</p>
                  <div className="mt-auto flex items-center justify-between">
                    <span className="store-product-price text-sm font-bold tabular-nums">
                      {formatCurrency(item.salePrice, currency, rates)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onAddToCart(item, item.variants[0]?.id || 'var-standard', 1, false)
                      }
                      className="store-btn-primary store-btn-add-to-cart px-3 py-1.5 text-xs cursor-pointer"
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

      {/* Customer Ratings & Verified Reviews Section (100 Review Layouts x 10 Palettes) */}
      {reviewsConfig.enabled && (() => {
        const rPal = {
          ...revStyle.palette,
          bg:
            useCustomPdpColors && productPageColors?.bgColor
              ? productPageColors.bgColor
              : isThemeFieldOverridden(theme, 'pageBgColor')
                ? theme?.pageBgColor || revStyle.palette.bg
                : revStyle.palette.bg,
          surface:
            useCustomPdpColors && productPageColors?.surfaceBgColor
              ? productPageColors.surfaceBgColor
              : isThemeFieldOverridden(theme, 'surfaceBgColor')
                ? theme?.surfaceBgColor || revStyle.palette.surface
                : revStyle.palette.surface,
          border:
            useCustomPdpColors && productPageColors?.borderColor
              ? productPageColors.borderColor
              : isThemeFieldOverridden(theme, 'cardBorderColor')
                ? theme?.cardBorderColor || revStyle.palette.border
                : revStyle.palette.border,
          text:
            useCustomPdpColors && productPageColors?.textColor
              ? productPageColors.textColor
              : isThemeFieldOverridden(theme, 'bodyColor')
                ? theme?.bodyColor || revStyle.palette.text
                : revStyle.palette.text,
          muted:
            useCustomPdpColors && productPageColors?.mutedTextColor
              ? productPageColors.mutedTextColor
              : isThemeFieldOverridden(theme, 'mutedTextColor')
                ? theme?.mutedTextColor || revStyle.palette.muted
                : revStyle.palette.muted,
          accent:
            useCustomPdpColors && productPageColors?.accentColor
              ? productPageColors.accentColor
              : isThemeFieldOverridden(theme, 'primaryAccentColor')
                ? theme?.primaryAccentColor || revStyle.palette.accent
                : revStyle.palette.accent,
        };
        const rKey = revStyle.archetype.key;
        const topSpotlight =
          reviews.length > 0
            ? [...reviews].sort((a, b) => b.rating - a.rating)[0]
            : null;
        const use2ColCards =
          rKey === 'verified_2col_grid' || rKey === 'card_masonry';
        const isMinimalList = rKey === 'minimal_border_list';
        const isCompact = rKey === 'compact_stream';

        return (
          <section
            id="reviews"
            style={{
              backgroundColor: rPal.bg,
              borderColor: rPal.border,
              color: rPal.text,
            }}
            className="mt-14 pt-10 pb-8 px-4 sm:px-6 border-t rounded-xl"
          >
            {(rKey === 'histogram_scorecard' || rKey === 'top_summary_strip') && (
              <div
                style={{backgroundColor: rPal.surface, borderColor: rPal.border}}
                className="mb-8 border rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
              >
                <div className="md:col-span-4 space-y-1">
                  <span style={{color: rPal.accent}} className="text-[11px] font-bold uppercase tracking-wider">
                    Verified Rating Scorecard
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold tabular-nums">
                      {(averageRating || 5).toFixed(1)}
                    </span>
                    <span style={{color: rPal.muted}} className="text-xs">
                      / 5.0 ({reviews.length} review{reviews.length === 1 ? '' : 's'})
                    </span>
                  </div>
                  <p style={{color: rPal.muted}} className="text-xs">
                    {ratingBreakdown.verifiedCount} Verified Buyer purchase review
                    {ratingBreakdown.verifiedCount === 1 ? '' : 's'}
                  </p>
                </div>
                <div className="md:col-span-8 space-y-1.5">
                  {ratingBreakdown.counts.map((row) => {
                    const pct =
                      reviews.length > 0 ? Math.round((row.count / reviews.length) * 100) : 0;
                    return (
                      <div key={row.star} className="flex items-center gap-3 text-xs">
                        <span className="w-11 font-semibold tabular-nums">{row.star} ★</span>
                        <div
                          style={{backgroundColor: rPal.bg, borderColor: rPal.border}}
                          className="flex-1 h-2.5 rounded-full overflow-hidden border"
                        >
                          <div
                            style={{backgroundColor: rPal.accent, width: `${pct}%`}}
                            className="h-full rounded-full transition-all"
                          />
                        </div>
                        <span style={{color: rPal.muted}} className="w-10 text-right tabular-nums">
                          {pct}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {rKey === 'spotlight_quotes' && topSpotlight && (
              <div
                style={{backgroundColor: rPal.surface, borderColor: rPal.accent}}
                className="mb-8 border-2 rounded-xl p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span style={{color: rPal.accent}} className="text-xs font-bold uppercase tracking-wider">
                    Featured Verified Reflection
                  </span>
                  <span className="text-xs font-semibold text-[#2E6F40] bg-[#2E6F40]/10 px-2 py-0.5 rounded">
                    Top Rated · {topSpotlight.rating}/5 ★
                  </span>
                </div>
                <p className="font-display text-xl font-semibold">&ldquo;{topSpotlight.title || topSpotlight.comment.slice(0, 60)}&rdquo;</p>
                <p style={{color: rPal.muted}} className="text-sm">{topSpotlight.comment}</p>
                <p style={{color: rPal.muted}} className="text-xs font-semibold">
                  — {topSpotlight.customerName}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 space-y-4">
                <div>
                  <p
                    style={{color: rPal.accent}}
                    className="text-xs font-semibold uppercase tracking-wider"
                  >
                    Verified Buyer Reflections
                  </p>
                  <h2 style={{color: rPal.text}} className="font-display text-2xl sm:text-3xl font-semibold">
                    Customer Ratings &amp; Reviews ({reviews.length})
                  </h2>
                </div>

                {reviews.length === 0 ? (
                  <div
                    style={{backgroundColor: rPal.surface, borderColor: rPal.border, color: rPal.muted}}
                    className="border rounded-xl p-6 text-sm"
                  >
                    No published reviews yet for {product.name}. Verified buyers receive an email
                    invitation upon delivery.
                  </div>
                ) : (
                  <div className={use2ColCards ? 'grid grid-cols-1 sm:grid-cols-2 gap-4' : 'space-y-4'}>
                    {reviews.map((rev) => (
                      <article
                        key={rev.id}
                        style={{
                          backgroundColor: isMinimalList ? 'transparent' : rPal.surface,
                          borderColor: rPal.border,
                        }}
                        className={`${
                          isMinimalList
                            ? 'border-b pb-4 rounded-none'
                            : rKey === 'card_masonry'
                              ? 'border rounded-xl p-5 shadow-md'
                              : isCompact
                                ? 'border rounded-lg p-3.5'
                                : 'border rounded-xl p-5'
                        } space-y-2`}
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
                            <span style={{color: rPal.text}} className="text-xs font-bold">
                              {rev.title}
                            </span>
                          </div>
                          {rev.verifiedBuyer && (
                            <span className="text-[11px] font-semibold text-[#2E6F40] bg-[#2E6F40]/10 px-2 py-0.5 rounded">
                              Verified Buyer
                            </span>
                          )}
                        </div>
                        <p style={{color: rPal.text}} className="text-sm leading-relaxed">
                          {rev.comment}
                        </p>
                        <p style={{color: rPal.muted}} className="text-[11px]">
                          {rev.customerName} · {new Date(rev.createdAt).toLocaleDateString('en-IN')}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>

              <div
                style={{backgroundColor: rPal.surface, borderColor: rPal.border, color: rPal.text}}
                className={`lg:col-span-5 border rounded-xl p-6 space-y-4 ${
                  rKey === 'split_sticky_form' ? 'lg:sticky lg:top-24' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5" style={{color: rPal.accent}} />
                  <h3 className="font-display text-xl font-semibold">Write a Verified Review</h3>
                </div>
                {reviewEligibility?.loggedIn ? (
                  reviewEligibility.alreadyReviewed ? (
                    <p className="text-xs font-medium text-[#2E6F40] leading-relaxed">
                      Thank you — your verified review for this product has already been submitted.
                    </p>
                  ) : reviewEligibility.hasPurchased ? (
                    <>
                      <p style={{color: rPal.muted}} className="text-xs leading-relaxed">
                        Verified purchase detected
                        {reviewEligibility.orderNumber ? ` (Order ${reviewEligibility.orderNumber})` : ''}. Submit your
                        one-time review from <strong>Customer Account → Product Reviews</strong>.
                      </p>
                      {onOpenAccount && (
                        <button
                          type="button"
                          onClick={onOpenAccount}
                          className="store-btn-primary w-full py-2.5 text-xs font-semibold transition-all cursor-pointer"
                        >
                          Write My Verified Review
                        </button>
                      )}
                    </>
                  ) : (
                    <p style={{color: rPal.muted}} className="text-xs leading-relaxed">
                      Only customers who have purchased this product can write a review. Purchase this item first, then return to{' '}
                      <strong>Customer Account → Product Reviews</strong>.
                    </p>
                  )
                ) : (
                  <>
                    <p style={{color: rPal.muted}} className="text-xs leading-relaxed">
                      You can only write a review after <strong>logging in</strong> and <strong>purchasing this product</strong>.
                      Reviews are submitted inside <strong>Customer Account → Product Reviews</strong> and cannot be edited once submitted.
                    </p>
                    {onOpenAccount && (
                      <button
                        type="button"
                        onClick={onOpenAccount}
                        className="store-btn-primary w-full py-2.5 text-xs font-semibold transition-all cursor-pointer"
                      >
                        Sign In to Review
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </section>
        );
      })()}

      {/* Customer Questions & Answers ("Ask a Question" Q&A Section — Independently Toggled ON/OFF) */}
      {isQuestionsAllowed && (
        <section
          id="questions"
          style={{
            backgroundColor: pdpPal.surface,
            borderColor: pdpPal.border,
            color: pdpPal.text,
          }}
          className="mt-10 pt-8 pb-8 px-4 sm:px-6 border rounded-xl"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div>
                <p
                  style={{color: pdpPal.accent}}
                  className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>Product Questions &amp; Answers</span>
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold">
                  Customer Q&amp;A ({questions.length})
                </h2>
              </div>

              {questions.length === 0 ? (
                <div
                  style={{backgroundColor: pdpPal.bg, borderColor: pdpPal.border, color: pdpPal.muted}}
                  className="border rounded-xl p-6 text-sm"
                >
                  No published questions yet for {product.name}. Ask any question about sizing,
                  authenticity, delivery, or usage using the form.
                </div>
              ) : (
                <div className="space-y-3">
                  {questions.map((q) => (
                    <article
                      key={q.id}
                      style={{backgroundColor: pdpPal.bg, borderColor: pdpPal.border}}
                      className="border rounded-xl p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="text-sm font-semibold">Q: {q.question}</p>
                        <span style={{color: pdpPal.muted}} className="text-[11px]">
                          {q.customerName} · {new Date(q.createdAt).toLocaleDateString('en-IN')}
                        </span>
                      </div>
                      {q.answer ? (
                        <div
                          style={{backgroundColor: pdpPal.surface, borderColor: pdpPal.border}}
                          className="border rounded-lg p-3 space-y-1"
                        >
                          <p className="text-xs sm:text-sm leading-relaxed">
                            <strong style={{color: pdpPal.accent}}>A:</strong> {q.answer}
                          </p>
                          <p style={{color: pdpPal.muted}} className="text-[11px]">
                            Answered by {q.answeredBy || (q.answeredByRole === 'vendor' ? 'Seller' : `${websiteName} Team`)}
                            {q.answeredAt ? ` · ${new Date(q.answeredAt).toLocaleDateString('en-IN')}` : ''}
                          </p>
                        </div>
                      ) : (
                        <p style={{color: pdpPal.muted}} className="text-xs italic">
                          Awaiting reply from {productVendor?.storeName || websiteName} team.
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleQuestionSubmit}
              style={{backgroundColor: pdpPal.bg, borderColor: pdpPal.border, color: pdpPal.text}}
              className="lg:col-span-5 border rounded-xl p-6 space-y-4"
            >
              <h3 className="font-display text-xl font-semibold">Ask a Question</h3>
              <p style={{color: pdpPal.muted}} className="text-xs leading-relaxed">
                Have a pre-purchase question? Ask our team or seller and get a verified answer right here.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Your Name *</label>
                  <input
                    required
                    type="text"
                    value={qName}
                    onChange={(e) => setQName(e.target.value)}
                    placeholder="Your full name"
                    style={{backgroundColor: pdpPal.surface, borderColor: pdpPal.border, color: pdpPal.text}}
                    className="w-full px-3 py-2 text-xs border rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Email Address *</label>
                  <input
                    required
                    type="email"
                    value={qEmail}
                    onChange={(e) => setQEmail(e.target.value)}
                    placeholder="you@example.com"
                    style={{backgroundColor: pdpPal.surface, borderColor: pdpPal.border, color: pdpPal.text}}
                    className="w-full px-3 py-2 text-xs border rounded"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Your Question *</label>
                <textarea
                  required
                  minLength={4}
                  rows={3}
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  placeholder="Ask about authenticity, dimensions, custom options, or shipping..."
                  style={{backgroundColor: pdpPal.surface, borderColor: pdpPal.border, color: pdpPal.text}}
                  className="w-full px-3 py-2 text-xs border rounded"
                />
              </div>

              {qMsg && (
                <p className="text-xs text-[#2E6F40] bg-[#2E6F40]/10 p-2.5 rounded font-medium">
                  {qMsg}
                </p>
              )}
              {qErr && (
                <p className="text-xs text-[#7A241D] bg-[#7A241D]/10 p-2.5 rounded font-medium">
                  {qErr}
                </p>
              )}

              <button
                type="submit"
                disabled={qSubmitting}
                className="store-btn-primary w-full py-2.5 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{qSubmitting ? 'Posting Question...' : 'Submit Question'}</span>
              </button>
            </form>
          </div>
        </section>
      )}

      {/* Related Offerings */}
      {relatedProducts.length > 0 && (
        <section style={{borderColor: pdpPal.border}} className="mt-16 pt-12 border-t">
          <h2 style={{color: pdpPal.text}} className="font-display text-2xl sm:text-3xl font-semibold mb-6">
            Complementary Sacred Artifacts
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-6">
            {relatedProducts.slice(0, 4).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectProduct(item.slug)}
                style={{backgroundColor: pdpPal.surface, borderColor: pdpPal.border}}
                className="group text-left border rounded-lg overflow-hidden hover:shadow-md transition-all cursor-pointer"
              >
                <div className="store-fit-frame aspect-[4/3] w-full bg-[#F3ECE1] overflow-hidden">
                  <ResilientImage
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-4">
                  <p className="store-product-category text-xs mb-1">
                    {item.category} · {item.origin}
                  </p>
                  <p
                    style={
                      isThemeFieldOverridden(theme, 'productTitleColor')
                        ? undefined
                        : {color: pdpPal.text}
                    }
                    className="store-product-title font-display text-lg font-semibold mb-2"
                  >
                    {item.name}
                  </p>
                  <p
                    style={
                      isThemeFieldOverridden(theme, 'productPriceColor')
                        ? undefined
                        : {color: pdpPal.accent}
                    }
                    className="store-product-price text-sm font-bold tabular-nums"
                  >
                    {formatCurrency(item.salePrice, currency, rates)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Size Chart Modal */}
      {sizeChartModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setSizeChartModal(null);
            }}
            className="storefront-portal fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-[#1F1A16]/60 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-label={sizeChartModal.chart.title || 'Size Chart'}
          >
            <div className="bg-white border border-[#E4D9C8] rounded-xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden text-[#1F1A16]">
              <div className="px-5 py-4 border-b border-[#E4D9C8] bg-[#FAF7F2] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A6F26]">
                    {sizeChartModal.sourceLabel}
                  </p>
                  <h3 className="font-display text-xl font-semibold text-[#1F1A16] truncate">
                    {sizeChartModal.chart.title || 'Size & Measurement Guide'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSizeChartModal(null)}
                  aria-label="Close size chart"
                  className="p-1.5 text-[#6B5E52] hover:text-[#1F1A16] rounded cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-4">
                {sizeChartModal.highlightValue && (
                  <p className="text-xs text-[#4A3F35] bg-[#F8F2E6] border border-[#DFC48C] rounded-md px-3 py-2">
                    Currently selected option:{' '}
                    <strong className="text-[#7A241D]">{sizeChartModal.highlightValue}</strong>
                  </p>
                )}

                <div className="overflow-x-auto border border-[#E4D9C8] rounded-lg">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-[#FAF7F2] border-b border-[#E4D9C8]">
                        {sizeChartModal.chart.columns.map((col, ci) => (
                          <th
                            key={ci}
                            className="px-3 py-2.5 font-semibold text-[#1F1A16] whitespace-nowrap"
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sizeChartModal.chart.rows.map((row, ri) => {
                        const hl = (sizeChartModal.highlightValue || '').trim().toLowerCase();
                        const isMatched =
                          Boolean(hl) &&
                          (String(row[0] || '').toLowerCase() === hl ||
                            String(row[0] || '').toLowerCase().includes(hl) ||
                            hl.includes(String(row[0] || '').toLowerCase()));
                        return (
                          <tr
                            key={ri}
                            className={`border-b last:border-b-0 border-[#F3ECE1] ${
                              isMatched ? 'bg-[#FFF8EC] font-semibold' : 'odd:bg-[#FAF7F2]/40'
                            }`}
                          >
                            {sizeChartModal.chart.columns.map((_, ci) => (
                              <td
                                key={ci}
                                className="px-3 py-2 text-[#1F1A16] whitespace-nowrap tabular-nums"
                              >
                                {row[ci] || '—'}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {sizeChartModal.chart.unitNote && (
                  <p className="text-xs text-[#6B5E52] leading-relaxed">
                    <strong>Measurement Note:</strong> {sizeChartModal.chart.unitNote}
                  </p>
                )}
              </div>

              <div className="px-5 py-3 border-t border-[#E4D9C8] bg-[#FAF7F2] flex justify-end">
                <button
                  type="button"
                  onClick={() => setSizeChartModal(null)}
                  className="px-4 py-2 text-xs font-semibold bg-[#1F1A16] text-white rounded-md cursor-pointer"
                >
                  Close Size Guide
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Recently Viewed Products Strip */}
      {features.recentlyViewedEnabled &&
        (() => {
          const recentProducts = recentIds
            .filter((id) => id !== product.id)
            .map((id) => productPool.find((p) => p.id === id))
            .filter((p): p is Product => Boolean(p))
            .slice(0, 6);
          if (recentProducts.length === 0) return null;
          return (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-[#E4D9C8]">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                  Recently Viewed
                </h2>
                <span className="text-[11px] text-[#6B5E52]">
                  {recentProducts.length} item{recentProducts.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
                {recentProducts.map((item) => (
                  <div
                    key={item.id}
                    className="group bg-white border border-[#E4D9C8] rounded-xl overflow-hidden flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectProduct(item.slug)}
                      className="aspect-square bg-[#FAF7F2] p-2.5 overflow-hidden cursor-pointer"
                    >
                      <ResilientImage
                        src={item.imageUrl || item.galleryUrls?.[0] || ''}
                        alt={item.name}
                        targetWidth={320}
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                      />
                    </button>
                    <div className="p-2.5 flex-1 flex flex-col justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(item.slug)}
                        className="text-left text-xs font-semibold text-[#1F1A16] line-clamp-2 hover:text-[#7A241D] cursor-pointer"
                      >
                        {item.name}
                      </button>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-[#7A241D] tabular-nums">
                          {formatCurrency(item.salePrice, currency, rates)}
                        </span>
                        {showAddToCart && (
                          <button
                            type="button"
                            onClick={() =>
                              onAddToCart(item, item.variants[0]?.id || 'var-standard', 1, false)
                            }
                            className="px-2 py-1 text-[10px] font-semibold rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[#1F1A16] hover:bg-[#7A241D] hover:text-white hover:border-[#7A241D] transition-colors cursor-pointer"
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })()}

      {/* Sticky Scroll Add-to-Cart Bar */}
      {features.stickyAddToCartEnabled &&
        showStickyBar &&
        showAddToCart &&
        product.productType !== 'external' && (
          <div className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E4D9C8] shadow-[0_-4px_20px_rgba(31,26,22,0.08)]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-md bg-[#FAF7F2] border border-[#E4D9C8] overflow-hidden shrink-0">
                  <ResilientImage
                    src={selectedImage || product.imageUrl}
                    alt={product.name}
                    targetWidth={120}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-[#1F1A16] truncate">
                    {product.name}
                  </p>
                  <p className="text-xs font-bold text-[#7A241D] tabular-nums">
                    {formatCurrency(finalSalePrice, currency, rates)}
                    {customVariantLabel ? (
                      <span className="ml-1.5 font-normal text-[#6B5E52]">
                        · {customVariantLabel}
                      </span>
                    ) : null}
                  </p>
                </div>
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
                className="store-btn-primary shrink-0 px-4 sm:px-6 py-2.5 rounded-md text-xs sm:text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>
                  {backorderMode === 'allow' && effectiveStock <= 0 ? 'Backorder' : 'Add to Bag'}
                </span>
              </button>
            </div>
          </div>
        )}

      <ImageLightboxModal
        open={lightboxOpen}
        images={gallery}
        initialIndex={lightboxIndex}
        title={product.name}
        onClose={() => setLightboxOpen(false)}
      />
    </main>
  );
}
