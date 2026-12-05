import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Gift,
  Mail,
  Minus,
  Plus,
  ShieldCheck,
  Trash2,
  Truck,
} from 'lucide-react';
import {useEffect, useState, type FormEvent} from 'react';
import {
  CURRENCY_META,
  formatCurrency,
  formatINR,
  type CartItem,
  type CourierEstimate,
  type CurrencyCode,
  type IndianGatewayId,
  type Order,
  type PaymentMethod,
  type Product,
} from '../lib/storeTypes.ts';
import {ResilientImage} from './ResilientImage.tsx';

export interface PublicGatewayOption {
  id: IndianGatewayId;
  name: string;
  subtitle: string;
  isCod: boolean;
  mode: 'test' | 'live';
  configured: boolean;
}

interface CartCheckoutPageProps {
  items: CartItem[];
  products: Product[];
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  gateways: PublicGatewayOption[];
  onChangeCurrency: (c: CurrencyCode) => void;
  onBackHome: () => void;
  onUpdateQty: (productId: string, variantId: string, delta: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onOrderSuccess: (order: Order) => void;
}

export function CartCheckoutPage({
  items,
  products,
  currency,
  rates,
  gateways,
  onChangeCurrency,
  onBackHome,
  onUpdateQty,
  onRemoveItem,
  onOrderSuccess,
}: CartCheckoutPageProps) {
  const prepaidGateways = gateways.filter((g) => !g.isCod);
  const codEnabled = gateways.some((g) => g.isCod);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('prepaid');
  const [selectedGatewayId, setSelectedGatewayId] = useState<IndianGatewayId>(
    prepaidGateways[0]?.id || 'razorpay',
  );
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [gotraNote, setGotraNote] = useState('');
  const [couriers, setCouriers] = useState<CourierEstimate[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (prepaidGateways.length > 0 && !prepaidGateways.some((g) => g.id === selectedGatewayId)) {
      setSelectedGatewayId(prepaidGateways[0].id);
    }
  }, [prepaidGateways, selectedGatewayId]);

  useEffect(() => {
    if (!/^\d{6}$/.test(pinCode.trim())) {
      setCouriers([]);
      return;
    }
    let cancelled = false;
    fetch('/api/shipping/serviceability', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({pinCode: pinCode.trim()}),
    })
      .then((r) => r.json())
      .then((data: {couriers?: CourierEstimate[]}) => {
        if (!cancelled && data.couriers) setCouriers(data.couriers);
      })
      .catch(() => {
        if (!cancelled) setCouriers([]);
      });
    return () => {
      cancelled = true;
    };
  }, [pinCode]);

  if (confirmedOrder) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-8 sm:p-10">
          <div className="flex items-center gap-3 text-[#2E6F40] mb-4">
            <CheckCircle2 className="w-7 h-7" />
            <span className="text-sm font-semibold uppercase tracking-wider">Order Confirmed</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1A16] mb-2">
            Order {confirmedOrder.orderNumber} Confirmed — Preparing Shiprocket Dispatch
          </h1>
          <p className="text-sm text-[#6B5E52] mb-6">
            Thank you, {confirmedOrder.customerName}. Your sacred offerings are being prepared for
            insured dispatch to {confirmedOrder.city}, {confirmedOrder.pinCode}.
            {confirmedOrder.email && (
              <span className="block mt-1 text-[#2E6F40] font-medium">
                Order confirmation &amp; tracking updates scheduled for {confirmedOrder.email}.
              </span>
            )}
          </p>

          <div className="border-y border-[#E4D9C8] py-5 space-y-3 mb-6">
            {confirmedOrder.items.map((line, i) => (
              <div key={`${line.sku}-${i}`} className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium text-[#1F1A16]">
                    {line.productName} × {line.quantity}
                  </p>
                  <p className="text-xs text-[#6B5E52]">{line.variantLabel}</p>
                </div>
                <span className="font-semibold tabular-nums text-[#1F1A16]">
                  {line.isFreeGift
                    ? 'FREE'
                    : formatCurrency(line.lineTotal, confirmedOrder.displayCurrency, rates)}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm bg-[#FAF7F2] p-4 rounded-lg border border-[#E4D9C8] mb-8">
            <div>
              <p className="text-xs text-[#6B5E52]">Payment Gateway</p>
              <p className="font-semibold text-[#1F1A16] mt-0.5">
                {confirmedOrder.paymentGatewayName}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B5E52]">Transaction Ref</p>
              <p className="font-mono-tabular text-xs font-semibold text-[#1F1A16] mt-1">
                {confirmedOrder.paymentRef || 'Confirmed'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B5E52]">Total Payable</p>
              <p className="font-bold text-[#1F1A16] tabular-nums mt-0.5">
                {formatCurrency(confirmedOrder.totalAmount, confirmedOrder.displayCurrency, rates)}
                {confirmedOrder.displayCurrency !== 'INR' && (
                  <span className="block text-[11px] font-normal text-[#6B5E52]">
                    ({formatINR(confirmedOrder.totalAmount)})
                  </span>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackHome}
            className="px-6 py-3 text-sm font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md transition-colors cursor-pointer"
          >
            Continue Exploring Storefront
          </button>
        </div>
      </main>
    );
  }

  let subtotal = 0;
  let savings = 0;
  let prepaidGiftEligible = false;

  const resolvedItems = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      const variant = product.variants.find((v) => v.id === item.variantId) || product.variants[0];
      const regularUnit = Math.max(1, product.regularPrice + (variant?.priceDelta || 0));
      const unitPrice = Math.max(1, product.salePrice + (variant?.priceDelta || 0));
      subtotal += unitPrice * item.quantity;
      if (regularUnit > unitPrice) {
        savings += (regularUnit - unitPrice) * item.quantity;
      }
      if (product.prepaidBonusEligible) {
        prepaidGiftEligible = true;
      }
      return {item, product, variant, unitPrice, regularUnit};
    })
    .filter(Boolean) as Array<{
    item: CartItem;
    product: Product;
    variant: Product['variants'][0] | undefined;
    unitPrice: number;
    regularUnit: number;
  }>;

  if (subtotal >= 999) prepaidGiftEligible = true;
  const giftIncluded = paymentMethod === 'prepaid' && prepaidGiftEligible;

  async function handleCheckoutSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const gatewayToSend: IndianGatewayId =
        paymentMethod === 'cod' ? 'cod' : selectedGatewayId;
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          customerName,
          phone,
          email,
          address,
          city,
          state: stateName,
          pinCode,
          gotraNote,
          paymentMethod,
          paymentGatewayId: gatewayToSend,
          displayCurrency: currency,
          items,
        }),
      });
      const data = (await res.json()) as {order?: Order; error?: string};
      if (!res.ok || !data.order) {
        setErrorMsg(data.error || 'Could not place your order. Please verify your details.');
        return;
      }
      setConfirmedOrder(data.order);
      onOrderSuccess(data.order);
    } catch {
      setErrorMsg('Network error while submitting your order.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#E4D9C8] mb-8">
        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B5E52] hover:text-[#1F1A16] mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Storefront</span>
          </button>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1A16]">
            Shopping Cart &amp; Checkout
          </h1>
        </div>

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

      {resolvedItems.length === 0 ? (
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-12 text-center">
          <h2 className="font-display text-2xl font-semibold text-[#1F1A16] mb-2">
            Your shopping cart is currently empty
          </h2>
          <p className="text-sm text-[#6B5E52] mb-6">
            Add our flagship Nirakar Zero Mukhi Rudraksha or handcrafted brass idols to proceed.
          </p>
          <button
            type="button"
            onClick={onBackHome}
            className="px-6 py-3 text-sm font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
          >
            Browse Sacred Offerings
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Cart Items + Prepaid Offer Module */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white border border-[#E4D9C8] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 bg-[#FAF7F2] border-b border-[#E4D9C8] flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#6B5E52]">
                <span>Itemized Sacred Cart</span>
                <span className="tabular-nums">{resolvedItems.length} item(s)</span>
              </div>

              <div className="divide-y divide-[#F3ECE1]">
                {resolvedItems.map(({item, product, variant, unitPrice, regularUnit}) => (
                  <div
                    key={`${item.productId}-${item.variantId}`}
                    className="p-5 flex flex-col sm:flex-row gap-4"
                  >
                    <div className="w-24 h-24 rounded-md bg-[#F3ECE1] overflow-hidden shrink-0 border border-[#E4D9C8]">
                      <ResilientImage
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-[#6B5E52] mb-0.5">
                            {product.category} · {product.origin}
                          </p>
                          <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                            {product.name}
                          </h3>
                          <p className="text-xs text-[#6B5E52] mt-0.5">
                            Option: {variant?.label || 'Standard'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.productId, item.variantId)}
                          aria-label={`Remove ${product.name}`}
                          className="text-[#8C7E70] hover:text-[#7A241D] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-4">
                        <div className="inline-flex items-center border border-[#CDBEAA] rounded-md bg-[#FAF7F2]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, item.variantId, -1)}
                            className="w-8 h-8 flex items-center justify-center text-[#1F1A16] cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-9 text-center text-sm font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, item.variantId, 1)}
                            className="w-8 h-8 flex items-center justify-center text-[#1F1A16] cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right tabular-nums">
                          <span className="text-base font-bold text-[#1F1A16]">
                            {formatCurrency(unitPrice * item.quantity, currency, rates)}
                          </span>
                          {regularUnit > unitPrice && (
                            <span className="block text-xs text-[#8C7E70] line-through">
                              {formatCurrency(regularUnit * item.quantity, currency, rates)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {prepaidGiftEligible && (
                  <div
                    className={`p-5 flex items-center gap-4 ${
                      giftIncluded ? 'bg-[#F8F2E6]' : 'bg-[#FAF7F2] opacity-80'
                    }`}
                  >
                    <div className="w-20 h-20 rounded-md overflow-hidden border border-[#B58938] shrink-0">
                      <ResilientImage
                        src="/src/assets/images/product_five_mukhi_rudraksha_1796471960860.jpg"
                        alt="FREE 5 Mukhi Nepali Rudraksha"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7A241D] mb-1">
                        <Gift className="w-4 h-4" />
                        <span>
                          {giftIncluded
                            ? 'Prepaid Offer Unlocked Automatically'
                            : 'Switch to Prepaid Online to Keep This Free'}
                        </span>
                      </div>
                      <p className="font-display text-lg font-semibold text-[#1F1A16]">
                        FREE 5 Mukhi Nepali Rudraksha (Worth {formatCurrency(841, currency, rates)})
                      </p>
                      <p className="text-xs text-[#6B5E52] mt-0.5">
                        {giftIncluded
                          ? 'Included complimentary with your online prepaid order.'
                          : 'Currently excluded because Cash on Delivery is selected.'}
                      </p>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <span className="text-sm font-bold text-[#2E6F40]">
                        {giftIncluded ? 'FREE' : formatCurrency(841, currency, rates)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white border border-[#E4D9C8] rounded-lg p-3.5 flex items-center gap-2.5 text-xs text-[#4A3F35]">
                <Truck className="w-4 h-4 text-[#9A6F26] shrink-0" />
                <span>Shiprocket Pan-India Delivery</span>
              </div>
              <div className="bg-white border border-[#E4D9C8] rounded-lg p-3.5 flex items-center gap-2.5 text-xs text-[#4A3F35]">
                <ShieldCheck className="w-4 h-4 text-[#9A6F26] shrink-0" />
                <span>Lab Certified Origin</span>
              </div>
              <div className="bg-white border border-[#E4D9C8] rounded-lg p-3.5 flex items-center gap-2.5 text-xs text-[#4A3F35]">
                <Mail className="w-4 h-4 text-[#9A6F26] shrink-0" />
                <span>Instant Email Receipt &amp; AWB</span>
              </div>
            </div>
          </div>

          {/* Right: Indian Gateways + Shiprocket + Checkout Form */}
          <form
            onSubmit={handleCheckoutSubmit}
            className="lg:col-span-5 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5"
          >
            <h2 className="font-display text-2xl font-semibold text-[#1F1A16] pb-3 border-b border-[#E4D9C8]">
              Indian Payment Gateways &amp; Shipping
            </h2>

            {/* Payment Mode Switcher */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6B5E52] mb-2">
                1. Payment Mode
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('prepaid')}
                  className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                    paymentMethod === 'prepaid'
                      ? 'bg-[#F8F2E6] border-[#7A241D] text-[#1F1A16]'
                      : 'bg-[#FAF7F2] border-[#E4D9C8] text-[#6B5E52]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <CreditCard className="w-3.5 h-3.5 text-[#7A241D]" />
                    <span>Prepaid Online</span>
                  </div>
                  <p className="text-[11px] text-[#2E6F40] mt-1 font-medium">
                    Unlocks Free 5 Mukhi Gift
                  </p>
                </button>

                {codEnabled && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                      paymentMethod === 'cod'
                        ? 'bg-[#F8F2E6] border-[#7A241D] text-[#1F1A16]'
                        : 'bg-[#FAF7F2] border-[#E4D9C8] text-[#6B5E52]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <Truck className="w-3.5 h-3.5 text-[#9A6F26]" />
                      <span>Cash on Delivery</span>
                    </div>
                    <p className="text-[11px] text-[#6B5E52] mt-1">Pay upon delivery</p>
                  </button>
                )}
              </div>
            </div>

            {/* All Indian Payment Gateways Selector */}
            {paymentMethod === 'prepaid' && prepaidGateways.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B5E52] mb-2">
                  2. Choose Indian Payment Gateway
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {prepaidGateways.map((gw) => {
                    const active = selectedGatewayId === gw.id;
                    return (
                      <button
                        key={gw.id}
                        type="button"
                        onClick={() => setSelectedGatewayId(gw.id)}
                        className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#F8F2E6] border-[#7A241D] text-[#1F1A16]'
                            : 'bg-[#FAF7F2] border-[#E4D9C8] text-[#4A3F35] hover:border-[#9A6F26]'
                        }`}
                      >
                        <p className="text-xs font-semibold text-[#1F1A16]">{gw.name}</p>
                        <p className="text-[11px] text-[#6B5E52] truncate mt-0.5">{gw.subtitle}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Shipping Fields */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A3F35] mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3F35] mb-1">
                    Mobile Number *
                  </label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A3F35] mb-1">
                  Email (For Order Confirmation &amp; Shiprocket Tracking)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="devotee@example.com"
                  className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A3F35] mb-1">
                  Street Address &amp; Landmark *
                </label>
                <input
                  required
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House No, Street, Locality"
                  className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A3F35] mb-1">City *</label>
                  <input
                    required
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Varanasi"
                    className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3F35] mb-1">State</label>
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="UP"
                    className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3F35] mb-1">
                    PIN Code *
                  </label>
                  <input
                    required
                    type="text"
                    maxLength={6}
                    pattern="\d{6}"
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    placeholder="221001"
                    className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26] tabular-nums"
                  />
                </div>
              </div>

              {couriers.length > 0 && (
                <div className="p-3 bg-[#FAF7F2] border border-[#E4D9C8] rounded text-xs space-y-1">
                  <p className="font-semibold text-[#1F1A16]">
                    Shiprocket Courier Available for {pinCode}:
                  </p>
                  <p className="text-[#2E6F40]">
                    {couriers[0].courierName} — Est. {couriers[0].etdDate} (Free)
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#4A3F35] mb-1">
                  Gotra &amp; Sankalp Name for Temple Puja (Optional)
                </label>
                <input
                  type="text"
                  value={gotraNote}
                  onChange={(e) => setGotraNote(e.target.value)}
                  placeholder="e.g., Kashyap Gotra · Sankalp for Family Peace"
                  className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26]"
                />
              </div>
            </div>

            {/* Totals Breakdown */}
            <div className="pt-4 border-t border-[#E4D9C8] space-y-2 text-sm tabular-nums">
              <div className="flex justify-between text-[#6B5E52]">
                <span>Items Subtotal</span>
                <span>{formatCurrency(subtotal, currency, rates)}</span>
              </div>
              <div className="flex justify-between text-[#2E6F40]">
                <span>Total Savings {giftIncluded ? '(incl. Free Gift)' : ''}</span>
                <span>-{formatCurrency(savings + (giftIncluded ? 841 : 0), currency, rates)}</span>
              </div>
              <div className="flex justify-between text-[#6B5E52]">
                <span>Shiprocket Insured Delivery</span>
                <span className="text-[#2E6F40] font-medium">Free</span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#1F1A16] pt-2 border-t border-[#F3ECE1]">
                <span>Total Payable ({currency})</span>
                <span>{formatCurrency(subtotal, currency, rates)}</span>
              </div>
              {currency !== 'INR' && (
                <p className="text-[11px] text-[#6B5E52] text-right">
                  Indian Gateway Settlement Amount: {formatINR(subtotal)}
                </p>
              )}
            </div>

            {errorMsg && (
              <div className="p-3 bg-[#7A241D]/10 border border-[#7A241D]/30 rounded text-xs text-[#7A241D] font-medium">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 text-sm font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              {submitting
                ? 'Confirming Order...'
                : paymentMethod === 'prepaid'
                  ? `Pay via ${
                      prepaidGateways.find((g) => g.id === selectedGatewayId)?.name || 'Gateway'
                    } (${formatCurrency(subtotal, currency, rates)})`
                  : `Place COD Order (${formatCurrency(subtotal, currency, rates)})`}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
