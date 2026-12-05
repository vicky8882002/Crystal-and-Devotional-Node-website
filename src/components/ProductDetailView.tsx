import {
  Bell,
  CheckCircle2,
  ChevronRight,
  Gift,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import {useEffect, useState, type FormEvent} from 'react';
import {
  CURRENCY_META,
  formatCurrency,
  formatINR,
  getDiscountPercent,
  type CourierEstimate,
  type CurrencyCode,
  type Product,
} from '../lib/storeTypes.ts';
import {CountdownTimer} from './CountdownTimer.tsx';
import {ResilientImage} from './ResilientImage.tsx';

interface ProductDetailViewProps {
  product: Product;
  relatedProducts: Product[];
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  onChangeCurrency: (c: CurrencyCode) => void;
  onBackHome: () => void;
  onSelectProduct: (slug: string) => void;
  onAddToCart: (product: Product, variantId: string, quantity: number, openCheckout?: boolean) => void;
}

export function ProductDetailView({
  product,
  relatedProducts,
  currency,
  rates,
  onChangeCurrency,
  onBackHome,
  onSelectProduct,
  onAddToCart,
}: ProductDetailViewProps) {
  const [selectedImage, setSelectedImage] = useState(product.imageUrl);
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants[0]?.id || 'var-standard',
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

  useEffect(() => {
    setSelectedImage(product.imageUrl);
    setSelectedVariantId(product.variants[0]?.id || 'var-standard');
    setQuantity(1);
    setCouriers([]);
    setPinError('');
    setNotifyMsg('');
  }, [product]);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const finalSalePrice = Math.max(1, product.salePrice + (activeVariant?.priceDelta || 0));
  const finalRegularPrice = Math.max(
    finalSalePrice,
    product.regularPrice + (activeVariant?.priceDelta || 0),
  );
  const discount = getDiscountPercent(finalRegularPrice, finalSalePrice);

  const gallery =
    product.galleryUrls && product.galleryUrls.length > 0
      ? product.galleryUrls
      : [product.imageUrl];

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
        type: product.stock > 0 ? 'new_arrival' : 'restock',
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

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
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
          {(['INR', 'USD', 'EUR', 'GBP'] as CurrencyCode[]).map((code) => (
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
            <div className="grid grid-cols-4 gap-3">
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
              <span className="font-mono-tabular">SKU: {product.sku}</span>
              <span aria-hidden="true">·</span>
              <span className={product.stock > 0 ? 'text-[#2E6F40] font-medium' : 'text-[#7A241D]'}>
                {product.stock > 0 ? `In Stock (${product.stock} ready)` : 'Out of Stock'}
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1A16] leading-tight mb-3 [text-wrap:balance]">
              {product.name}
            </h1>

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

          {/* Variant Selector */}
          {product.variants.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6B5E52] mb-2.5">
                Select Energization / Edition
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {product.variants.map((variant) => {
                  const active = variant.id === selectedVariantId;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`text-left px-3.5 py-2.5 rounded-md border text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#F8F2E6] border-[#7A241D] text-[#1F1A16] font-semibold'
                          : 'bg-white border-[#E4D9C8] text-[#4A3F35] hover:border-[#9A6F26]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate">{variant.label}</span>
                        <span className="tabular-nums text-[#6B5E52] shrink-0">
                          {variant.priceDelta === 0
                            ? 'Base'
                            : variant.priceDelta > 0
                              ? `+${formatCurrency(variant.priceDelta, currency, rates)}`
                              : formatCurrency(variant.priceDelta, currency, rates)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & Buy CTAs */}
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
                onClick={() => setQuantity((q) => Math.min(product.stock || 10, q + 1))}
                aria-label="Increase quantity"
                className="w-8 h-8 flex items-center justify-center text-[#1F1A16] hover:bg-[#F3ECE1] rounded cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => onAddToCart(product, selectedVariantId, quantity, false)}
              className="flex-1 h-12 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#1F1A16] bg-[#F3ECE1] hover:bg-[#EAE0CF] border border-[#CDBEAA] rounded-md transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add to Cart</span>
            </button>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => onAddToCart(product, selectedVariantId, quantity, true)}
              className="flex-1 h-12 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <span>Buy Now &amp; Checkout</span>
            </button>
          </div>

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
          <div className="bg-white border border-[#E4D9C8] rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1F1A16]">
                <MapPin className="w-4 h-4 text-[#9A6F26]" />
                <span>Check Shiprocket Delivery &amp; COD Availability</span>
              </div>
              <span className="text-[11px] text-[#6B5E52]">Free Shipping</span>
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

          {/* Product Restock / Email Notification Signup */}
          <div className="bg-white border border-[#E4D9C8] rounded-lg p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1F1A16]">
              <Bell className="w-4 h-4 text-[#9A6F26]" />
              <span>
                {product.stock > 0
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
                Specifications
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
                      {product.sku}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#8C7E70]">Category</dt>
                    <dd className="font-semibold text-[#1F1A16] mt-0.5">{product.category}</dd>
                  </div>
                </dl>
              )}
              {activeTab === 'vidhi' && <p>{product.ritualNote}</p>}
            </div>
          </div>
        </div>
      </div>

      {/* Related Offerings */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E4D9C8]">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1A16] mb-6">
            Complementary Sacred Artifacts
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {relatedProducts.slice(0, 3).map((item) => (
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
