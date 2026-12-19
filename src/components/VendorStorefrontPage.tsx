import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageSquare,
  Package,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Truck,
} from 'lucide-react';
import {useCallback, useEffect, useState, type FormEvent} from 'react';
import {
  formatCurrency,
  type CurrencyCode,
  type Product,
  type SellerReview,
  type VendorShippingSettings,
  type VendorSocialLinks,
} from '../lib/storeTypes.ts';
import {ResilientImage} from './ResilientImage.tsx';

interface PublicVendorSummary {
  id: string;
  storeName: string;
  slug: string;
  description: string;
  logoUrl?: string;
  bannerUrl?: string;
  kycStatus?: 'pending' | 'verified' | 'rejected';
  vacationMode?: boolean;
  vacationMessage?: string;
  responseTimeLabel?: string;
  avgShippingRating?: number;
  avgServiceRating?: number;
  sellerReviewCount?: number;
  productCount: number;
}

interface PublicVendorDetail extends Omit<PublicVendorSummary, 'productCount'> {
  ownerName?: string;
  returnPolicy?: string;
  socialLinks?: VendorSocialLinks;
  shippingSettings?: VendorShippingSettings;
  planName?: string;
  createdAt?: string;
}

interface VendorStorefrontPageProps {
  vendorSlug?: string;
  websiteName?: string;
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  onSelectProduct: (slug: string) => void;
  onQuickAdd: (product: Product) => void;
  onSelectVendor: (slug: string) => void;
  onOpenDirectory: () => void;
  onBecomeSeller: () => void;
  customerToken?: string;
  onOpenAccount?: () => void;
  onBackHome: () => void;
}

export function VendorStorefrontPage({
  vendorSlug,
  websiteName = 'Advitya Sanatani Store',
  currency,
  rates,
  onSelectProduct,
  onQuickAdd,
  onSelectVendor,
  onOpenDirectory,
  onBecomeSeller,
  customerToken = '',
  onOpenAccount,
  onBackHome,
}: VendorStorefrontPageProps) {
  const [directoryLoading, setDirectoryLoading] = useState(false);
  const [marketplaceTitle, setMarketplaceTitle] = useState(`${websiteName} Marketplace`);
  const [vendors, setVendors] = useState<PublicVendorSummary[]>([]);

  const [storeLoading, setStoreLoading] = useState(false);
  const [storeError, setStoreError] = useState('');
  const [vendor, setVendor] = useState<PublicVendorDetail | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [sellerReviews, setSellerReviews] = useState<SellerReview[]>([]);
  const [activeTab, setActiveTab] = useState<'catalog' | 'reviews' | 'contact'>('catalog');

  // Seller Review Form
  const [revOrderNo, setRevOrderNo] = useState('');
  const [shipRating, setShipRating] = useState(5);
  const [servRating, setServRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revBusy, setRevBusy] = useState(false);
  const [revMsg, setRevMsg] = useState('');
  const [revErr, setRevErr] = useState('');
  const [sellerEligibility, setSellerEligibility] = useState<{
    loggedIn: boolean;
    hasPurchased: boolean;
    alreadyReviewed: boolean;
    canReview: boolean;
    orderNumber?: string;
    reason?: string;
  } | null>(null);

  // Ask Seller Inquiry Form
  const [inqName, setInqName] = useState('');
  const [inqEmail, setInqEmail] = useState('');
  const [inqSubject, setInqSubject] = useState('');
  const [inqMessage, setInqMessage] = useState('');
  const [inqBusy, setInqBusy] = useState(false);
  const [inqMsg, setInqMsg] = useState('');
  const [inqErr, setInqErr] = useState('');

  const loadDirectory = useCallback(async () => {
    setDirectoryLoading(true);
    try {
      const res = await fetch('/api/vendors/public');
      if (res.ok) {
        const data = (await res.json()) as {
          marketplaceTitle?: string;
          vendors?: PublicVendorSummary[];
        };
        if (data.marketplaceTitle) setMarketplaceTitle(data.marketplaceTitle);
        setVendors(data.vendors || []);
      }
    } finally {
      setDirectoryLoading(false);
    }
  }, []);

  const loadStore = useCallback(async (slug: string) => {
    setStoreLoading(true);
    setStoreError('');
    try {
      const res = await fetch(`/api/vendors/store/${encodeURIComponent(slug)}`);
      const data = (await res.json()) as {
        vendor?: PublicVendorDetail;
        products?: Product[];
        reviews?: SellerReview[];
        error?: string;
      };
      if (!res.ok || !data.vendor) {
        setVendor(null);
        setStoreError(data.error || 'Seller storefront not found.');
        return;
      }
      setVendor(data.vendor);
      setProducts(data.products || []);
      setSellerReviews(data.reviews || []);
    } catch {
      setStoreError('Could not load seller storefront.');
    } finally {
      setStoreLoading(false);
    }
  }, []);

  useEffect(() => {
    if (vendorSlug) {
      setActiveTab('catalog');
      void loadStore(vendorSlug);
    } else {
      void loadDirectory();
    }
  }, [vendorSlug, loadDirectory, loadStore]);

  useEffect(() => {
    const vid = vendor?.id;
    if (!vid) {
      setSellerEligibility(null);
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
          setSellerEligibility(data);
          if (data.orderNumber) setRevOrderNo(String(data.orderNumber));
        }
      })
      .catch(() => {
        if (!cancelled) setSellerEligibility(null);
      });
    return () => {
      cancelled = true;
    };
  }, [vendor?.id, customerToken]);

  async function handleSubmitSellerReview(e: FormEvent) {
    e.preventDefault();
    if (!vendor) return;
    setRevBusy(true);
    setRevMsg('');
    setRevErr('');
    try {
      const headers: Record<string, string> = {'Content-Type': 'application/json'};
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;
      const res = await fetch(`/api/vendors/${encodeURIComponent(vendor.id)}/reviews`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          orderNumber: revOrderNo || undefined,
          shippingRating: shipRating,
          serviceRating: servRating,
          comment: revComment,
        }),
      });
      const data = (await res.json()) as {review?: SellerReview; error?: string};
      if (!res.ok || !data.review) {
        setRevErr(data.error || 'Could not submit seller review.');
        if (res.status === 409) {
          setSellerEligibility((prev) =>
            prev ? {...prev, alreadyReviewed: true, canReview: false} : prev,
          );
        }
        return;
      }
      setRevOrderNo('');
      setRevComment('');
      setRevMsg('Thank you! Your verified seller shipping and service review has been published.');
      setSellerEligibility((prev) =>
        prev
          ? {
              ...prev,
              alreadyReviewed: true,
              canReview: false,
              reason: 'You have already submitted a review for this seller.',
            }
          : prev,
      );
      if (vendorSlug) await loadStore(vendorSlug);
    } catch {
      setRevErr('Network error submitting review.');
    } finally {
      setRevBusy(false);
    }
  }

  async function handleSubmitInquiry(e: FormEvent) {
    e.preventDefault();
    if (!vendor) return;
    setInqBusy(true);
    setInqMsg('');
    setInqErr('');
    try {
      const res = await fetch(`/api/vendors/${encodeURIComponent(vendor.id)}/inquiries`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          customerName: inqName,
          customerEmail: inqEmail,
          subject: inqSubject || `Storefront Inquiry — ${vendor.storeName}`,
          message: inqMessage,
        }),
      });
      const data = (await res.json()) as {message?: string; error?: string};
      if (!res.ok) {
        setInqErr(data.error || 'Could not send inquiry to seller.');
        return;
      }
      setInqName('');
      setInqEmail('');
      setInqSubject('');
      setInqMessage('');
      setInqMsg(data.message || `Inquiry sent directly to ${vendor.storeName}.`);
    } catch {
      setInqErr('Network error sending inquiry.');
    } finally {
      setInqBusy(false);
    }
  }

  // DIRECTORY VIEW (/ #vendors)
  if (!vendorSlug) {
    return (
      <main className="w-full px-3 sm:px-5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--theme-border-color,#E4D9C8)] pb-5">
          <div>
            <button
              type="button"
              onClick={onBackHome}
              className="store-hyperlink inline-flex items-center gap-1.5 text-xs font-semibold mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to {websiteName}</span>
            </button>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold">
              {marketplaceTitle} · Verified Seller Boutiques
            </h1>
            <p style={{color: 'var(--theme-muted-color, #6B5E52)'}} className="text-sm mt-1">
              Explore independent artisan workshops, specialty curators, and verified marketplace storefronts.
            </p>
          </div>
          <button
            type="button"
            onClick={onBecomeSeller}
            className="store-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold cursor-pointer"
          >
            <Store className="w-4 h-4" />
            <span>Become a Seller</span>
          </button>
        </div>

        {directoryLoading ? (
          <div className="p-12 text-center text-sm text-[var(--theme-muted-color,#6B5E52)]">
            Loading marketplace sellers...
          </div>
        ) : vendors.length === 0 ? (
          <div
            style={{
              backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
              borderColor: 'var(--theme-border-color, #E4D9C8)',
            }}
            className="border rounded-xl p-12 text-center space-y-3"
          >
            <Store className="w-10 h-10 text-[#9A6F26] mx-auto" />
            <h2 className="font-display text-2xl font-semibold">No Active Marketplace Sellers Yet</h2>
            <p style={{color: 'var(--theme-muted-color, #6B5E52)'}} className="text-sm max-w-md mx-auto">
              Be the first verified artisan workshop or merchant to open a dedicated storefront on {websiteName}.
            </p>
            <button
              type="button"
              onClick={onBecomeSeller}
              className="store-btn-primary px-5 py-2.5 text-xs font-semibold cursor-pointer"
            >
              Apply as a Marketplace Seller
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {vendors.map((v) => (
              <article
                key={v.id}
                style={{
                  backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                  borderColor: 'var(--theme-border-color, #E4D9C8)',
                }}
                className="border rounded-xl overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="h-28 bg-[#2B1D16] relative overflow-hidden">
                    {v.bannerUrl && (
                      <ResilientImage
                        src={v.bannerUrl}
                        alt={v.storeName}
                        className="w-full h-full object-cover opacity-85"
                      />
                    )}
                  </div>
                  <div className="px-5 pb-5 -mt-7 relative space-y-3">
                    <div className="flex items-end justify-between gap-3">
                      <div className="w-14 h-14 rounded-xl bg-white border-2 border-[#E4D9C8] overflow-hidden flex items-center justify-center shadow-sm">
                        {v.logoUrl ? (
                          <ResilientImage
                            src={v.logoUrl}
                            alt={v.storeName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Store className="w-6 h-6 text-[#7A241D]" />
                        )}
                      </div>
                      <span className="text-xs font-semibold tabular-nums text-[#2E6F40]">
                        {v.kycStatus === 'verified' ? 'KYC Verified' : 'Approved Seller'}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-display text-2xl font-semibold">{v.storeName}</h2>
                      <p
                        style={{color: 'var(--theme-muted-color, #6B5E52)'}}
                        className="text-xs mt-1 line-clamp-2"
                      >
                        {v.description || `Authorized ${websiteName} marketplace partner.`}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--theme-muted-color,#6B5E52)] tabular-nums">
                      <span>{v.productCount} Products</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-[#F59E0B] fill-current" />
                        {(v.avgServiceRating ?? 5).toFixed(1)} Service ({v.sellerReviewCount ?? 0})
                      </span>
                      {v.vacationMode && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#9A6F26] font-semibold">Vacation Mode</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2">
                  <button
                    type="button"
                    onClick={() => onSelectVendor(v.slug)}
                    className="store-btn-primary w-full py-2.5 text-xs font-semibold cursor-pointer"
                  >
                    Visit {v.storeName} Storefront
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    );
  }

  // INDIVIDUAL SELLER STOREFRONT VIEW
  return (
    <main className="w-full px-3 sm:px-5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs">
          <button
            type="button"
            onClick={onBackHome}
            className="store-hyperlink inline-flex items-center gap-1 font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Store Home</span>
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenDirectory}
            className="store-hyperlink font-semibold cursor-pointer"
          >
            All Sellers Directory
          </button>
        </div>
        <button
          type="button"
          onClick={onBecomeSeller}
          className="text-xs font-semibold underline cursor-pointer"
        >
          Open Your Seller Store
        </button>
      </div>

      {storeLoading ? (
        <div className="p-12 text-center text-sm text-[var(--theme-muted-color,#6B5E52)]">
          Loading seller boutique...
        </div>
      ) : storeError || !vendor ? (
        <div
          style={{
            backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
            borderColor: 'var(--theme-border-color, #E4D9C8)',
          }}
          className="border rounded-xl p-12 text-center space-y-4"
        >
          <Store className="w-10 h-10 text-[#7A241D] mx-auto" />
          <h1 className="font-display text-2xl font-semibold">{storeError || 'Storefront Unavailable'}</h1>
          <button
            type="button"
            onClick={onOpenDirectory}
            className="store-btn-primary px-5 py-2.5 text-xs font-semibold cursor-pointer"
          >
            Browse Active Sellers
          </button>
        </div>
      ) : (
        <>
          {/* Hero Storefront Banner */}
          <section
            style={{
              backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
              borderColor: 'var(--theme-border-color, #E4D9C8)',
            }}
            className="border rounded-2xl overflow-hidden shadow-xs"
          >
            <div className="h-44 sm:h-60 bg-[#2B1D16] relative overflow-hidden">
              {vendor.bannerUrl ? (
                <ResilientImage
                  src={vendor.bannerUrl}
                  alt={vendor.storeName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-r from-[#2B1D16] via-[#511B16] to-[#2B1D16]" />
              )}
            </div>

            <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 sm:w-20 sm:h-20 -mt-12 sm:-mt-14 relative rounded-2xl bg-white border-2 border-[#E4D9C8] overflow-hidden flex items-center justify-center shadow-md shrink-0">
                  {vendor.logoUrl ? (
                    <ResilientImage
                      src={vendor.logoUrl}
                      alt={vendor.storeName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Store className="w-8 h-8 text-[#7A241D]" />
                  )}
                </div>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h1 className="font-display text-3xl font-semibold">{vendor.storeName}</h1>
                    {vendor.kycStatus === 'verified' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E6F40]">
                        <ShieldCheck className="w-4 h-4" />
                        <span>KYC Verified Merchant</span>
                      </span>
                    )}
                  </div>
                  <p style={{color: 'var(--theme-muted-color, #6B5E52)'}} className="text-sm max-w-2xl">
                    {vendor.description || `Authorized merchant selling verified items on ${websiteName}.`}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--theme-muted-color,#6B5E52)] pt-1 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-[#F59E0B] fill-current" />
                      Service {(vendor.avgServiceRating ?? 5).toFixed(1)} · Shipping {(vendor.avgShippingRating ?? 5).toFixed(1)} ({vendor.sellerReviewCount ?? 0} reviews)
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {vendor.responseTimeLabel || 'Replies within 2–4 hrs'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{vendor.planName || 'Partner Tier'}</span>
                  </div>
                </div>
              </div>

              {vendor.socialLinks && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {vendor.socialLinks.website && (
                    <a
                      href={vendor.socialLinks.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-[var(--theme-border-color,#E4D9C8)] rounded-md hover:opacity-80"
                    >
                      <span>Website</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {vendor.socialLinks.instagram && (
                    <a
                      href={vendor.socialLinks.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-[var(--theme-border-color,#E4D9C8)] rounded-md hover:opacity-80"
                    >
                      <span>Instagram</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
            </div>

            {vendor.vacationMode && (
              <div className="mx-6 mb-6 p-3.5 rounded-lg bg-[#FFF8EC] border border-[#DFC48C] text-xs text-[#7A241D] font-medium">
                <strong>Store Vacation Notice:</strong>{' '}
                {vendor.vacationMessage || 'This seller is temporarily on vacation; orders may experience slight dispatch delays.'}
              </div>
            )}
          </section>

          {/* Storefront Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-[var(--theme-border-color,#E4D9C8)] pb-3">
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                activeTab === 'catalog'
                  ? 'store-btn-primary'
                  : 'border border-[var(--theme-border-color,#E4D9C8)] bg-[var(--theme-surface-bg,#FFFFFF)]'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Catalog Products ({products.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                activeTab === 'reviews'
                  ? 'store-btn-primary'
                  : 'border border-[var(--theme-border-color,#E4D9C8)] bg-[var(--theme-surface-bg,#FFFFFF)]'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>Seller Reviews ({sellerReviews.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('contact')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                activeTab === 'contact'
                  ? 'store-btn-primary'
                  : 'border border-[var(--theme-border-color,#E4D9C8)] bg-[var(--theme-surface-bg,#FFFFFF)]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Ask Seller &amp; Store Policies</span>
            </button>
          </div>

          {/* Tab 1: Catalog */}
          {activeTab === 'catalog' && (
            products.length === 0 ? (
              <div className="p-10 text-center border border-[var(--theme-border-color,#E4D9C8)] rounded-xl text-sm text-[var(--theme-muted-color,#6B5E52)]">
                No published offerings in this seller&apos;s storefront yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {products.map((item) => (
                  <article
                    key={item.id}
                    style={{
                      backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                      borderColor: 'var(--theme-border-color, #E4D9C8)',
                    }}
                    className="border rounded-xl overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectProduct(item.slug)}
                      className="text-left cursor-pointer"
                    >
                      <div className="store-fit-frame aspect-[4/3] w-full bg-[#F3ECE1] overflow-hidden">
                        <ResilientImage
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-full h-full object-contain hover:scale-[1.03] transition-transform duration-300"
                        />
                      </div>
                      <div className="p-4 space-y-1.5">
                        <p className="store-product-category text-[11px] uppercase tracking-wider">
                          {item.category} · {item.weightOrSize}
                        </p>
                        <h3 className="store-product-title font-display text-lg font-semibold line-clamp-2">
                          {item.name}
                        </h3>
                        <p className="store-product-price text-base font-bold tabular-nums">
                          {formatCurrency(item.salePrice, currency, rates)}
                        </p>
                      </div>
                    </button>
                    <div className="px-4 pb-4">
                      <button
                        type="button"
                        onClick={() => onQuickAdd(item)}
                        className="store-btn-primary w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add to Bag</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )
          )}

          {/* Tab 2: Seller Reviews */}
          {activeTab === 'reviews' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 space-y-4">
                <div
                  style={{
                    backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                    borderColor: 'var(--theme-border-color, #E4D9C8)',
                  }}
                  className="border rounded-xl p-5 grid grid-cols-2 gap-4 tabular-nums"
                >
                  <div>
                    <p className="text-xs text-[var(--theme-muted-color,#6B5E52)]">Shipping Speed Rating</p>
                    <p className="text-2xl font-bold mt-1 flex items-center gap-1.5">
                      <span>{(vendor.avgShippingRating ?? 5).toFixed(1)}</span>
                      <Star className="w-5 h-5 text-[#F59E0B] fill-current" />
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--theme-muted-color,#6B5E52)]">Seller Service Rating</p>
                    <p className="text-2xl font-bold mt-1 flex items-center gap-1.5">
                      <span>{(vendor.avgServiceRating ?? 5).toFixed(1)}</span>
                      <Star className="w-5 h-5 text-[#F59E0B] fill-current" />
                    </p>
                  </div>
                </div>

                {sellerReviews.length === 0 ? (
                  <p className="p-6 border border-[var(--theme-border-color,#E4D9C8)] rounded-xl text-sm text-[var(--theme-muted-color,#6B5E52)]">
                    No seller reviews yet. Share your shipping and customer service experience on the right.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {sellerReviews.map((sr) => (
                      <article
                        key={sr.id}
                        style={{
                          backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                          borderColor: 'var(--theme-border-color, #E4D9C8)',
                        }}
                        className="border rounded-xl p-4 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold">
                            {sr.customerName}{' '}
                            {sr.verifiedBuyer && (
                              <span className="text-[#2E6F40] ml-1.5">· Verified Buyer</span>
                            )}
                          </span>
                          <span className="text-[var(--theme-muted-color,#6B5E52)] tabular-nums">
                            Shipping {sr.shippingRating}/5 ★ · Service {sr.serviceRating}/5 ★
                          </span>
                        </div>
                        <p className="text-sm">{sr.comment}</p>
                        <p className="text-[11px] text-[var(--theme-muted-color,#6B5E52)]">
                          {new Date(sr.createdAt).toLocaleDateString('en-IN')}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>

              <div
                style={{
                  backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                  borderColor: 'var(--theme-border-color, #E4D9C8)',
                }}
                className="lg:col-span-5 border rounded-xl p-6 space-y-4"
              >
                <h2 className="font-display text-xl font-semibold">Rate {vendor.storeName}</h2>
                <p className="text-xs text-[var(--theme-muted-color,#6B5E52)]">
                  Evaluate packaging, dispatch speed, and seller communication separately from the product itself.
                </p>

                {!sellerEligibility?.loggedIn ? (
                  <div className="space-y-3 pt-1">
                    <p className="text-xs text-[var(--theme-muted-color,#6B5E52)] leading-relaxed">
                      You can only rate this seller after <strong>logging in</strong> and <strong>purchasing one of their products</strong>.
                    </p>
                    {onOpenAccount && (
                      <button
                        type="button"
                        onClick={onOpenAccount}
                        className="store-btn-primary w-full py-2.5 text-xs font-semibold cursor-pointer"
                      >
                        Sign In to Rate Seller
                      </button>
                    )}
                  </div>
                ) : sellerEligibility.alreadyReviewed ? (
                  <p className="text-xs text-[#2E6F40] font-medium">
                    {revMsg || 'You have already submitted a verified review for this seller.'}
                  </p>
                ) : !sellerEligibility.hasPurchased ? (
                  <p className="text-xs text-[var(--theme-muted-color,#6B5E52)] leading-relaxed">
                    Verified purchase required: you can rate {vendor.storeName} only after purchasing a product from this store.
                  </p>
                ) : (
                  <form onSubmit={handleSubmitSellerReview} className="space-y-4">
                    {sellerEligibility.orderNumber && (
                      <p className="text-xs text-[var(--theme-muted-color,#6B5E52)]">
                        Verified Order:{' '}
                        <span className="font-mono-tabular font-semibold text-[#231B15]">
                          {sellerEligibility.orderNumber}
                        </span>
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold mb-1">Shipping Speed</label>
                        <select
                          value={shipRating}
                          onChange={(e) => setShipRating(Number(e.target.value))}
                          className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>{n} ★</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Seller Service</label>
                        <select
                          value={servRating}
                          onChange={(e) => setServRating(Number(e.target.value))}
                          className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>{n} ★</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">Seller Feedback *</label>
                      <textarea
                        required
                        rows={3}
                        value={revComment}
                        onChange={(e) => setRevComment(e.target.value)}
                        placeholder="Packaging quality, courier turnaround, and responsiveness..."
                        className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                    </div>

                    {revMsg && <p className="text-xs text-[#2E6F40] font-medium">{revMsg}</p>}
                    {revErr && <p className="text-xs text-[#7A241D] font-medium">{revErr}</p>}

                    <button
                      type="submit"
                      disabled={revBusy}
                      className="store-btn-primary w-full py-2.5 text-xs font-semibold cursor-pointer"
                    >
                      {revBusy ? 'Submitting...' : 'Submit Seller Review'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* Tab 3: Ask Seller & Store Policies */}
          {activeTab === 'contact' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div
                style={{
                  backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                  borderColor: 'var(--theme-border-color, #E4D9C8)',
                }}
                className="lg:col-span-5 border rounded-xl p-6 space-y-5"
              >
                <div>
                  <h2 className="font-display text-xl font-semibold flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#9A6F26]" />
                    <span>Shipping &amp; Dispatch Rules</span>
                  </h2>
                  {vendor.shippingSettings ? (
                    <div className="text-xs text-[var(--theme-muted-color,#6B5E52)] mt-2 space-y-1 tabular-nums">
                      <p>Zones: {vendor.shippingSettings.zonesLabel}</p>
                      <p>
                        Standard Rate: ₹{vendor.shippingSettings.flatRateInr} (+₹{vendor.shippingSettings.perKgRateInr}/kg)
                      </p>
                      <p>Free Shipping Over: ₹{vendor.shippingSettings.freeShippingThresholdInr}</p>
                      <p>Estimated Dispatch: {vendor.shippingSettings.estimatedDays}</p>
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--theme-muted-color,#6B5E52)] mt-1">
                      Follows standard platform shipping zones &amp; courier rates.
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t border-[var(--theme-border-color,#E4D9C8)]">
                  <h3 className="font-display text-lg font-semibold">Return &amp; Refund Policy</h3>
                  <p className="text-xs text-[var(--theme-muted-color,#6B5E52)] mt-1.5 leading-relaxed">
                    {vendor.returnPolicy ||
                      '7-day return eligibility for damaged, wrong, or unsealed items covered by platform buyer protection and RMA Dispute Center.'}
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleSubmitInquiry}
                style={{
                  backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
                  borderColor: 'var(--theme-border-color, #E4D9C8)',
                }}
                className="lg:col-span-7 border rounded-xl p-6 space-y-4"
              >
                <h2 className="font-display text-xl font-semibold">
                  Send Direct Message to {vendor.storeName}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Your Name *</label>
                    <input
                      required
                      type="text"
                      value={inqName}
                      onChange={(e) => setInqName(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Your Email *</label>
                    <input
                      required
                      type="email"
                      value={inqEmail}
                      onChange={(e) => setInqEmail(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Subject</label>
                  <input
                    type="text"
                    value={inqSubject}
                    onChange={(e) => setInqSubject(e.target.value)}
                    placeholder="Bulk inquiry, custom sizing, or order question"
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Message *</label>
                  <textarea
                    required
                    rows={4}
                    value={inqMessage}
                    onChange={(e) => setInqMessage(e.target.value)}
                    placeholder="Write your pre-sale or post-sale message..."
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>

                {inqMsg && (
                  <p className="text-xs text-[#2E6F40] font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{inqMsg}</span>
                  </p>
                )}
                {inqErr && <p className="text-xs text-[#7A241D] font-medium">{inqErr}</p>}

                <button
                  type="submit"
                  disabled={inqBusy}
                  className="store-btn-primary px-6 py-2.5 text-xs font-semibold cursor-pointer"
                >
                  {inqBusy ? 'Sending...' : 'Send Message to Seller'}
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </main>
  );
}
