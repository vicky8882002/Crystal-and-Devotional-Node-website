import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Download,
  FileDown,
  Gift,
  Globe2,
  Mail,
  MapPin,
  Minus,
  Plus,
  QrCode,
  ShieldCheck,
  Tag,
  Trash2,
  Truck,
} from 'lucide-react';
import {useEffect, useMemo, useState, type FormEvent} from 'react';
import {
  CURRENCY_META,
  DEFAULT_SHIPPING_METHODS,
  DEFAULT_STOREFRONT_SHIPPING_DISPLAY,
  formatCurrency,
  formatINR,
  resolveProductOfferDisplay,
  type CartCustomColorsConfig,
  type CartItem,
  type CourierEstimate,
  type CurrencyCode,
  type CustomerAddress,
  type CustomerProfile,
  type IndianGatewayId,
  type Order,
  type PaymentMethod,
  type Product,
  type ProductOfferConfig,
  type ShippingMethodOption,
  type StorefrontShippingDisplayConfig,
  type UpiDirectConfig,
} from '../lib/storeTypes.ts';
import {validateAntiSpamPhone} from '../lib/validationAndPricing.ts';
import {ResilientImage} from './ResilientImage.tsx';

export interface PublicGatewayOption {
  id: IndianGatewayId;
  name: string;
  subtitle: string;
  isCod: boolean;
  mode: 'test' | 'live';
  configured: boolean;
}

interface CheckoutTotalsResponse {
  subtotal: number;
  savings: number;
  couponDiscount: number;
  freeShippingByCoupon: boolean;
  shippingFee: number;
  shippingZoneName: string;
  shippingMethodId?: string;
  shippingMethodName?: string;
  taxAmount: number;
  taxBreakdownLabel: string;
  totalAmount: number;
  totalWeightKg: number;
  appliedCoupon?: {
    code: string;
    description: string;
    discountType: string;
    amount: number;
    freeShipping: boolean;
  } | null;
  couponError?: string;
}

interface CartCheckoutPageProps {
  websiteName?: string;
  items: CartItem[];
  products: Product[];
  currency: CurrencyCode;
  enabledCurrencies?: CurrencyCode[];
  rates: Record<CurrencyCode, number>;
  gateways: PublicGatewayOption[];
  customerToken?: string;
  customerUser?: CustomerProfile | null;
  geolocationEnabled?: boolean;
  geoInfo?: {country: string; state: string; detectedFrom?: string} | null;
  localPickupEnabled?: boolean;
  localPickupAddress?: string;
  shippingMethods?: ShippingMethodOption[];
  storefrontShipping?: StorefrontShippingDisplayConfig;
  upiDirectConfig?: UpiDirectConfig;
  cartColors?: CartCustomColorsConfig;
  onChangeCurrency: (c: CurrencyCode) => void;
  onBackHome: () => void;
  onUpdateQty: (
    productId: string,
    variantId: string,
    delta: number,
    customVariantLabel?: string,
  ) => void;
  onRemoveItem: (productId: string, variantId: string, customVariantLabel?: string) => void;
  onQuickAddProduct?: (product: Product) => void;
  onOrderSuccess: (order: Order) => void;
}

export function CartCheckoutPage({
  websiteName = 'Advitya Sanatani Store',
  items,
  products,
  currency,
  enabledCurrencies = ['INR', 'USD', 'EUR', 'GBP'],
  rates,
  gateways,
  customerToken = '',
  customerUser = null,
  geolocationEnabled = false,
  geoInfo = null,
  localPickupEnabled = false,
  localPickupAddress = '',
  shippingMethods = DEFAULT_SHIPPING_METHODS,
  storefrontShipping,
  upiDirectConfig,
  onChangeCurrency,
  onBackHome,
  onUpdateQty,
  onRemoveItem,
  onQuickAddProduct,
  onOrderSuccess,
}: CartCheckoutPageProps) {
  const prepaidGateways = gateways.filter((g) => !g.isCod);
  const codEnabled = gateways.some((g) => g.isCod);

  const availableShippingMethods = useMemo(() => {
    const enabled = (shippingMethods || []).filter((m) => m.enabled);
    if (
      localPickupEnabled &&
      !enabled.some((m) => m.type === 'local_pickup')
    ) {
      enabled.push({
        id: 'ship-local-pickup-fallback',
        name: 'Local Store Pickup',
        type: 'local_pickup',
        region: 'india',
        price: 0,
        estimatedDays: 'Same-day pickup',
        addressOrNote: localPickupAddress || 'Sanctum Store Pickup Desk',
        enabled: true,
      });
    }
    return enabled;
  }, [shippingMethods, localPickupEnabled, localPickupAddress]);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('prepaid');
  const [selectedGatewayId, setSelectedGatewayId] = useState<IndianGatewayId>(
    prepaidGateways[0]?.id || 'razorpay',
  );
  const [customerName, setCustomerName] = useState(customerUser?.name || '');
  const [phone, setPhone] = useState(customerUser?.phone || '');
  const [email, setEmail] = useState(customerUser?.email || '');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState(geoInfo?.state || '');
  const [country, setCountry] = useState(geoInfo?.country || 'India');
  const [pinCode, setPinCode] = useState('');
  const [gotraNote, setGotraNote] = useState('');
  const [selectedCarrier, setSelectedCarrier] = useState('standard');
  const [selectedShippingMethodId, setSelectedShippingMethodId] = useState<string>(
    availableShippingMethods[0]?.id || '',
  );
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState('');
  const [calcTotals, setCalcTotals] = useState<CheckoutTotalsResponse | null>(null);

  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
  const [couriers, setCouriers] = useState<CourierEstimate[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [phoneInlineError, setPhoneInlineError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  // BHIM UPI 2-Step QR Checkout State
  const [upiStep, setUpiStep] = useState<1 | 2>(1);
  const [upiQrDataUrl, setUpiQrDataUrl] = useState('');
  const [upiMeta, setUpiMeta] = useState<{upiId?: string; payeeName?: string; mode?: string}>({});
  const [upiQrLoading, setUpiQrLoading] = useState(false);
  const [upiAppUsed, setUpiAppUsed] = useState('Google Pay');
  const [upiTransactionId, setUpiTransactionId] = useState('');

  const isUpiDirectSelected =
    paymentMethod === 'prepaid' && selectedGatewayId === 'upi_direct';

  const activeCurrencies: CurrencyCode[] =
    enabledCurrencies.length > 0 ? enabledCurrencies : ['INR'];

  useEffect(() => {
    if (customerUser) {
      setCustomerName((prev) => prev || customerUser.name);
      setEmail((prev) => prev || customerUser.email);
      setPhone((prev) => prev || customerUser.phone);
    }
  }, [customerUser]);

  useEffect(() => {
    if (!customerToken) {
      setSavedAddresses([]);
      return;
    }
    fetch('/api/auth/addresses', {
      headers: {Authorization: `Bearer ${customerToken}`},
    })
      .then((r) => (r.ok ? r.json() : {addresses: []}))
      .then((d: {addresses?: CustomerAddress[]}) => setSavedAddresses(d.addresses || []))
      .catch(() => setSavedAddresses([]));
  }, [customerToken]);

  useEffect(() => {
    if (prepaidGateways.length > 0 && !prepaidGateways.some((g) => g.id === selectedGatewayId)) {
      setSelectedGatewayId(prepaidGateways[0].id);
    }
  }, [prepaidGateways, selectedGatewayId]);

  useEffect(() => {
    const cleanPin = pinCode.trim();
    if (!/^\d{6}$/.test(cleanPin) && !/^[A-Za-z0-9\s-]{4,10}$/.test(cleanPin)) {
      setCouriers([]);
      return;
    }
    let cancelled = false;
    const firstProd = products.find((p) => p.id === items[0]?.productId);
    fetch('/api/shipping/serviceability', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        pinCode: cleanPin,
        country,
        category: firstProd?.category || '',
        cartSubtotal: calcTotals?.subtotal || 0,
      }),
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
  }, [pinCode, country, products, items, calcTotals?.subtotal]);

  useEffect(() => {
    if (
      availableShippingMethods.length > 0 &&
      !availableShippingMethods.some((m) => m.id === selectedShippingMethodId)
    ) {
      const first = availableShippingMethods[0];
      setSelectedShippingMethodId(first.id);
      setSelectedCarrier(first.type === 'local_pickup' ? 'local_pickup' : first.id);
    }
  }, [availableShippingMethods, selectedShippingMethodId]);

  // Live calculate taxes, shipping zones, and coupons via backend engine
  useEffect(() => {
    if (items.length === 0) {
      setCalcTotals(null);
      return;
    }
    let cancelled = false;
    fetch('/api/checkout/calculate', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        items,
        couponCode: appliedCouponCode,
        email,
        country,
        state: stateName,
        pinCode,
        selectedCarrier,
        selectedShippingMethodId,
        displayCurrency: currency,
        paymentMethod,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: CheckoutTotalsResponse | null) => {
        if (!cancelled && data) setCalcTotals(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [
    items,
    appliedCouponCode,
    email,
    country,
    stateName,
    pinCode,
    selectedCarrier,
    selectedShippingMethodId,
    currency,
    paymentMethod,
  ]);

  const {
    resolvedItems,
    pairedOfferLines,
    hasPrepaidOnlyOffers,
    fallbackSubtotal,
    fallbackSavings,
    crossSellProducts,
  } = useMemo(() => {
    let sub = 0;
    let sav = 0;
    let prepaidOnlyFound = false;
    const crossIds = new Set<string>();
    const cartIds = new Set(items.map((i) => i.productId));
    const offerRows: Array<{
      key: string;
      parentProduct: Product;
      offer: ProductOfferConfig;
      offerProduct: Product;
      quantity: number;
      unlocked: boolean;
      display: ReturnType<typeof resolveProductOfferDisplay>;
    }> = [];

    const rows = items
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) return null;
        const optEntries = Object.entries(item.selectedOptions || {}).filter(([, v]) => Boolean(v));
        const matchedByAttrs =
          optEntries.length > 0
            ? product.variants.find(
                (v) =>
                  v.enabled !== false &&
                  v.attributes &&
                  optEntries.every(
                    ([k, val]) =>
                      String(v.attributes?.[k] || '').toLowerCase() === String(val).toLowerCase(),
                  ),
              )
            : undefined;
        const variant =
          matchedByAttrs ||
          product.variants.find((v) => v.id === item.variantId) ||
          product.variants[0];

        let termPriceDelta = 0;
        let termImageUrl = '';
        if (!matchedByAttrs && optEntries.length > 0 && Array.isArray(product.attributes)) {
          for (const [attrName, optVal] of optEntries) {
            const attrDef = product.attributes.find(
              (a) => a.name.toLowerCase() === attrName.toLowerCase(),
            );
            const term = attrDef?.terms?.find(
              (t) => t.label.toLowerCase() === String(optVal).toLowerCase(),
            );
            if (term) {
              if (typeof term.priceDelta === 'number') termPriceDelta += term.priceDelta;
              if (!termImageUrl && term.imageUrl) termImageUrl = term.imageUrl;
            }
          }
        }

        const effectiveDelta = (variant?.priceDelta || 0) + termPriceDelta;
        const regularUnit = Math.max(1, product.regularPrice + effectiveDelta);
        const unitPrice = Math.max(1, product.salePrice + effectiveDelta);
        const displayLabel =
          item.customVariantLabel ||
          (optEntries.length > 0
            ? optEntries.map(([k, v]) => `${k}: ${v}`).join(' · ')
            : variant?.label || 'Standard');
        const displayImage = termImageUrl || variant?.imageUrl || product.imageUrl;

        sub += unitPrice * item.quantity;
        if (regularUnit > unitPrice) sav += (regularUnit - unitPrice) * item.quantity;
        if (Array.isArray(product.productOffers)) {
          for (const offer of product.productOffers) {
            const offerProd = products.find((p) => p.id === offer.offerProductId);
            if (!offerProd) continue;
            if (offer.prepaidOnly) prepaidOnlyFound = true;
            const unlocked = !offer.prepaidOnly || paymentMethod === 'prepaid';
            const display = resolveProductOfferDisplay(offer, offerProd, currency, rates);
            if (unlocked) {
              sub += display.unitInr * item.quantity;
              if (offerProd.salePrice > display.unitInr) {
                sav += (offerProd.salePrice - display.unitInr) * item.quantity;
              }
            }
            offerRows.push({
              key: `${item.productId}-${item.variantId}-${offer.id}`,
              parentProduct: product,
              offer,
              offerProduct: offerProd,
              quantity: item.quantity,
              unlocked,
              display,
            });
          }
        }
        (product.crossSellProductIds || []).forEach((id) => {
          if (!cartIds.has(id)) crossIds.add(id);
        });
        return {
          item,
          product,
          variant,
          unitPrice,
          regularUnit,
          displayLabel,
          displayImage,
        };
      })
      .filter(Boolean) as Array<{
      item: CartItem;
      product: Product;
      variant: Product['variants'][0] | undefined;
      unitPrice: number;
      regularUnit: number;
      displayLabel: string;
      displayImage: string;
    }>;

    const crossSells = Array.from(crossIds)
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p))
      .slice(0, 4);

    return {
      resolvedItems: rows,
      pairedOfferLines: offerRows,
      hasPrepaidOnlyOffers: prepaidOnlyFound,
      fallbackSubtotal: sub,
      fallbackSavings: sav,
      crossSellProducts: crossSells,
    };
  }, [items, products, currency, rates, paymentMethod]);

  const subtotal = calcTotals ? calcTotals.subtotal : fallbackSubtotal;
  const savings = calcTotals ? calcTotals.savings : fallbackSavings;
  const couponDiscount = calcTotals?.couponDiscount || 0;
  const shippingFee = calcTotals?.shippingFee || 0;
  const taxAmount = calcTotals?.taxAmount || 0;
  const finalTotal = calcTotals ? calcTotals.totalAmount : fallbackSubtotal;

  useEffect(() => {
    if (!isUpiDirectSelected || finalTotal <= 0) return;
    let cancelled = false;
    setUpiQrLoading(true);
    fetch('/api/upi/generate-qr', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        amountInr: Math.max(1, Math.round(finalTotal)),
        orderRef: `Order-${websiteName}`,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: {
        qrDataUrl?: string;
        upiId?: string;
        payeeName?: string;
        mode?: string;
      } | null) => {
        if (!cancelled && d) {
          setUpiQrDataUrl(d.qrDataUrl || upiDirectConfig?.customQrImageUrl || '');
          setUpiMeta({upiId: d.upiId, payeeName: d.payeeName, mode: d.mode});
        }
      })
      .catch(() => {
        if (!cancelled && upiDirectConfig?.customQrImageUrl) {
          setUpiQrDataUrl(upiDirectConfig.customQrImageUrl);
        }
      })
      .finally(() => {
        if (!cancelled) setUpiQrLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isUpiDirectSelected, finalTotal, websiteName, upiDirectConfig]);

  function applySavedAddress(addr: CustomerAddress) {
    setCustomerName(addr.fullName);
    setPhone(addr.phone);
    setAddress(addr.address);
    setCity(addr.city);
    setStateName(addr.state);
    setCountry(addr.country || 'India');
    setPinCode(addr.pinCode);
    setPhoneInlineError('');
  }

  function handlePhoneChange(val: string) {
    setPhone(val);
    if (val.trim().length >= 5) {
      const check = validateAntiSpamPhone(val, country);
      setPhoneInlineError(check.valid ? '' : check.error || 'Invalid mobile number.');
    } else {
      setPhoneInlineError('');
    }
  }

  async function reportFailedAttempt(reason: string, stage: 'payment_failed' | 'abandoned') {
    try {
      await fetch('/api/orders/report-failed', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          reason,
          stage,
          customerName,
          email,
          phone,
          amount: finalTotal,
          itemsSummary: resolvedItems
            .map((r) => `${r.product.name} x${r.item.quantity}`)
            .join(', '),
        }),
      });
    } catch {
      // Non-blocking alert
    }
  }

  async function handleCheckoutSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (isUpiDirectSelected && upiStep === 1) {
      setUpiStep(2);
      return;
    }

    if (isUpiDirectSelected && upiTransactionId.trim().length < 6) {
      setErrorMsg('Please select the UPI app used and enter your valid Transaction ID / UTR (at least 6 characters).');
      return;
    }

    const phoneCheck = validateAntiSpamPhone(phone, country);
    if (!phoneCheck.valid) {
      const msg = phoneCheck.error || 'Please enter a valid 10-digit mobile number.';
      setPhoneInlineError(msg);
      setErrorMsg(msg);
      return;
    }

    setSubmitting(true);
    try {
      const gatewayToSend: IndianGatewayId =
        paymentMethod === 'cod' ? 'cod' : selectedGatewayId;
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          customerName,
          phone: phoneCheck.normalized,
          email,
          address,
          city,
          state: stateName,
          country,
          pinCode,
          gotraNote,
          paymentMethod,
          paymentGatewayId: gatewayToSend,
          upiAppUsed: isUpiDirectSelected ? upiAppUsed : undefined,
          upiTransactionId: isUpiDirectSelected ? upiTransactionId.trim() : undefined,
          displayCurrency: currency,
          couponCode: calcTotals?.appliedCoupon?.code || appliedCouponCode,
          selectedCarrier,
          selectedShippingMethodId,
          items,
        }),
      });
      const data = (await res.json()) as {order?: Order; error?: string};
      if (!res.ok || !data.order) {
        const errText = data.error || 'Could not place your order. Please verify your details.';
        setErrorMsg(errText);
        if (email || customerName) {
          void reportFailedAttempt(errText, 'payment_failed');
        }
        return;
      }
      setConfirmedOrder(data.order);
      onOrderSuccess(data.order);
    } catch {
      setErrorMsg('Network error while submitting your order.');
      if (email || customerName) {
        void reportFailedAttempt('Network checkout error', 'payment_failed');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmedOrder) {
    const invoiceContact = encodeURIComponent(confirmedOrder.phone || confirmedOrder.email || '');
    return (
      <main className="w-full px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto py-12">
        <div className="bg-white border md:border-x-0 md:border-y min-[1501px]:border border-[#E4D9C8] rounded-xl md:rounded-none min-[1501px]:rounded-xl p-6 sm:p-10 w-full min-[1501px]:max-w-5xl min-[1501px]:mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3 text-[#2E6F40]">
              <CheckCircle2 className="w-7 h-7" />
              <span className="text-sm font-semibold uppercase tracking-wider">Order Confirmed</span>
            </div>
            <a
              href={`/api/orders/${encodeURIComponent(confirmedOrder.orderNumber)}/invoice.pdf?contact=${invoiceContact}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1F1A16] hover:bg-[#342B24] rounded-md"
            >
              <FileDown className="w-4 h-4" />
              <span>Download Tax Invoice PDF</span>
            </a>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1A16] mb-2">
            Order {confirmedOrder.orderNumber} Confirmed — {websiteName}
          </h1>
          <p className="text-sm text-[#6B5E52] mb-4">
            Thank you, {confirmedOrder.customerName}. Your order has been recorded and is queued for
            fulfillment to {confirmedOrder.city}, {confirmedOrder.pinCode}.
            {confirmedOrder.email && (
              <span className="block mt-1 text-[#2E6F40] font-medium">
                Confirmation &amp; tracking updates dispatched to {confirmedOrder.email}.
              </span>
            )}
          </p>

          {(confirmedOrder.paymentGatewayId === 'upi_direct' ||
            confirmedOrder.paymentVerificationStatus === 'pending_verification') && (
            <div className="mb-6 p-4 rounded-lg bg-[#FFF8EC] border border-[#DFC48C] space-y-1.5">
              <p className="text-sm font-semibold text-[#7A241D]">
                We will verify your payment within 24 hours and will proceed with your order.
              </p>
              <p className="text-xs text-[#4A3F35]">
                Paid via <strong>{confirmedOrder.upiAppUsed || 'BHIM UPI'}</strong>
                {confirmedOrder.upiTransactionId ? (
                  <>
                    {' '}· Transaction ID / UTR:{' '}
                    <span className="font-mono-tabular font-semibold">
                      {confirmedOrder.upiTransactionId}
                    </span>
                  </>
                ) : null}
              </p>
            </div>
          )}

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

          {confirmedOrder.downloadGrants && confirmedOrder.downloadGrants.length > 0 && (
            <div className="mb-6 p-4 rounded-lg bg-[#FFF8EC] border border-[#DFC48C] space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7A241D] flex items-center gap-1.5">
                <Download className="w-4 h-4" />
                Digital Downloads Unlocked
              </p>
              {confirmedOrder.downloadGrants.map((grant) => (
                <div key={grant.id} className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#1F1A16]">
                    {grant.productName} (Limit: {grant.downloadLimit || 'Unlimited'} · Expires{' '}
                    {new Date(grant.expiresAt).toLocaleDateString()})
                  </span>
                  <a
                    href={`/api/downloads/${encodeURIComponent(grant.token)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1 bg-[#7A241D] text-white rounded font-semibold"
                  >
                    Download Now
                  </a>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm bg-[#FAF7F2] p-4 rounded-lg border border-[#E4D9C8] mb-8">
            <div>
              <p className="text-xs text-[#6B5E52]">Payment Gateway</p>
              <p className="font-semibold text-[#1F1A16] mt-0.5">
                {confirmedOrder.paymentGatewayName}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B5E52]">Shipping &amp; Tax</p>
              <p className="text-xs font-semibold text-[#1F1A16] mt-1">
                Ship: {formatINR(confirmedOrder.shippingFee || 0)} · Tax:{' '}
                {formatINR(confirmedOrder.taxAmount || 0)}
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

  return (
    <main className="w-full px-3.5 sm:px-5 md:px-0 min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto min-[1501px]:px-8 py-8 lg:py-12">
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

      {resolvedItems.length === 0 ? (
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-12 text-center">
          <h2 className="font-display text-2xl font-semibold text-[#1F1A16] mb-2">
            Your shopping cart is currently empty
          </h2>
          <p className="text-sm text-[#6B5E52] mb-6">
            Add sacred beads, malas, or handcrafted brass idols to proceed.
          </p>
          <button
            type="button"
            onClick={onBackHome}
            className="store-btn-primary px-6 py-3 text-sm cursor-pointer"
          >
            Browse Sacred Offerings
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Cart Items + Prepaid Offer Module + Cross-Sells */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white border border-[#E4D9C8] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 bg-[#FAF7F2] border-b border-[#E4D9C8] flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#6B5E52]">
                <span>Itemized Sacred Cart</span>
                <span className="tabular-nums">{resolvedItems.length} item(s)</span>
              </div>

              <div className="divide-y divide-[#F3ECE1]">
                {resolvedItems.map(
                  ({item, product, unitPrice, regularUnit, displayLabel, displayImage}) => (
                    <div
                      key={`${item.productId}-${item.variantId}-${item.customVariantLabel || ''}`}
                      className="p-5 flex flex-col sm:flex-row gap-4"
                    >
                      <div className="store-fit-frame store-cart-bg w-24 h-24 rounded-md overflow-hidden shrink-0 border border-[#E4D9C8]">
                        <ResilientImage
                          src={displayImage}
                          alt={product.name}
                          className="w-full h-full object-contain"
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
                              Option: {displayLabel}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onRemoveItem(item.productId, item.variantId, item.customVariantLabel)
                            }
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
                              onClick={() =>
                                onUpdateQty(
                                  item.productId,
                                  item.variantId,
                                  -1,
                                  item.customVariantLabel,
                                )
                              }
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
                              onClick={() =>
                                onUpdateQty(
                                  item.productId,
                                  item.variantId,
                                  1,
                                  item.customVariantLabel,
                                )
                              }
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
                  ),
                )}

                {pairedOfferLines.map((row) => (
                  <div
                    key={row.key}
                    className={`p-5 flex items-center gap-4 ${
                      row.unlocked ? 'bg-[#F8F2E6]' : 'bg-[#FAF7F2] opacity-80'
                    }`}
                  >
                    <div className="store-fit-frame w-20 h-20 rounded-md overflow-hidden border border-[#B58938] shrink-0 bg-white">
                      <ResilientImage
                        src={row.offerProduct.imageUrl}
                        alt={row.offerProduct.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7A241D] mb-1">
                        <Gift className="w-4 h-4 shrink-0" />
                        <span>
                          {row.unlocked
                            ? row.offer.isFree
                              ? `Free Paired Offer (${row.parentProduct.name})`
                              : `Paired Offer (${row.parentProduct.name})`
                            : 'Switch to Prepaid Online to Unlock This Offer'}
                        </span>
                      </div>
                      <p className="font-display text-lg font-semibold text-[#1F1A16]">
                        {row.offerProduct.name} (Orig:{' '}
                        <span className="line-through">{row.display.formattedOriginalPrice}</span>)
                      </p>
                      <p className="text-xs text-[#6B5E52] mt-0.5">
                        {row.unlocked
                          ? `Qty ${row.quantity} included with your ${row.parentProduct.name} order.`
                          : 'Currently excluded because Cash on Delivery is selected.'}
                      </p>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <span className="text-sm font-bold text-[#2E6F40]">
                        {row.unlocked
                          ? row.display.isFree
                            ? 'FREE'
                            : formatCurrency(row.display.unitInr * row.quantity, currency, rates)
                          : 'Locked'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {crossSellProducts.length > 0 && onQuickAddProduct && (
              <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9A6F26]">
                  Recommended Cross-Sells for Your Bag
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {crossSellProducts.map((cs) => (
                    <div
                      key={cs.id}
                      className="flex items-center gap-3 p-2.5 border border-[#E4D9C8] rounded-lg bg-[#FAF7F2]"
                    >
                      <div className="store-fit-frame w-12 h-12 rounded border border-[#E4D9C8] bg-white shrink-0">
                        <ResilientImage
                          src={cs.imageUrl}
                          alt={cs.name}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[#1F1A16] truncate">{cs.name}</p>
                        <p className="text-xs font-bold text-[#7A241D] tabular-nums">
                          {formatCurrency(cs.salePrice, currency, rates)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onQuickAddProduct(cs)}
                        className="px-3 py-1.5 text-xs font-semibold bg-[#7A241D] text-white rounded cursor-pointer"
                      >
                        + Add
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white border border-[#E4D9C8] rounded-lg p-3.5 flex items-center gap-2.5 text-xs text-[#4A3F35]">
                <Truck className="w-4 h-4 text-[#9A6F26] shrink-0" />
                <span>
                  {storefrontShipping?.cartDeliveryBadgeText ||
                    DEFAULT_STOREFRONT_SHIPPING_DISPLAY.cartDeliveryBadgeText}
                </span>
              </div>
              <div className="bg-white border border-[#E4D9C8] rounded-lg p-3.5 flex items-center gap-2.5 text-xs text-[#4A3F35]">
                <ShieldCheck className="w-4 h-4 text-[#9A6F26] shrink-0" />
                <span>Lab Certified Origin</span>
              </div>
              <div className="bg-white border border-[#E4D9C8] rounded-lg p-3.5 flex items-center gap-2.5 text-xs text-[#4A3F35]">
                <Mail className="w-4 h-4 text-[#9A6F26] shrink-0" />
                <span>Instant PDF Invoice &amp; AWB</span>
              </div>
            </div>
          </div>

          {/* Right: Guest/Saved Address Checkout, Coupons, Zones, 6-Mode Taxes */}
          <form
            onSubmit={handleCheckoutSubmit}
            className="store-cart-surface lg:col-span-5 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5"
          >
            <div className="pb-3 border-b border-[#E4D9C8]">
              <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                Payment, Shipping Zones &amp; Checkout
              </h2>
              <p className="text-xs text-[#6B5E52] mt-1">
                {customerUser
                  ? `Signed in as ${customerUser.name} (${customerUser.email})`
                  : 'Guest Checkout enabled — automatic devotee profile created for your email.'}
              </p>
            </div>

            {geolocationEnabled && geoInfo && (
              <div className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#DFC48C] flex items-center gap-2 text-xs text-[#4A3F35]">
                <Globe2 className="w-4 h-4 text-[#9A6F26] shrink-0" />
                <span>
                  Location auto-detected: <strong>{geoInfo.country}</strong>
                  {geoInfo.state ? ` (${geoInfo.state})` : ''}
                </span>
              </div>
            )}

            {savedAddresses.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B5E52] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#7A241D]" />
                  Use Saved Address
                </p>
                <div className="flex flex-wrap gap-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => applySavedAddress(addr)}
                      className="px-3 py-1.5 text-xs bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#E4D9C8] rounded-md text-left cursor-pointer"
                    >
                      <strong>{addr.label}</strong>: {addr.city} ({addr.pinCode})
                    </button>
                  ))}
                </div>
              </div>
            )}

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
                    {hasPrepaidOnlyOffers
                      ? 'Unlocks Paired Prepaid Offer'
                      : 'Instant online confirmation'}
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

            {paymentMethod === 'prepaid' && prepaidGateways.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B5E52]">
                  2. Choose Indian Payment Gateway
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {prepaidGateways.map((gw) => {
                    const active = selectedGatewayId === gw.id;
                    return (
                      <button
                        key={gw.id}
                        type="button"
                        onClick={() => {
                          setSelectedGatewayId(gw.id);
                          setUpiStep(1);
                          setErrorMsg('');
                        }}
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

                {isUpiDirectSelected && (
                  <div className="p-4 rounded-xl border border-[#DFC48C] bg-[#FAF7F2] space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7A241D] uppercase tracking-wider">
                        <QrCode className="w-4 h-4" />
                        BHIM UPI QR Payment · Step {upiStep} of 2
                      </span>
                      <span className="text-xs font-bold tabular-nums text-[#1F1A16]">
                        Pay {formatINR(finalTotal)}
                      </span>
                    </div>

                    {upiStep === 1 ? (
                      <div className="space-y-3 text-center">
                        <div className="w-48 h-48 mx-auto rounded-lg border border-[#E4D9C8] bg-white p-2 flex items-center justify-center">
                          {upiQrLoading ? (
                            <span className="text-xs text-[#6B5E52]">Generating QR...</span>
                          ) : upiQrDataUrl ? (
                            <img
                              src={upiQrDataUrl}
                              alt="BHIM UPI QR Code"
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="text-xs text-[#7A241D] px-2">
                              Configure UPI ID or Custom QR image in Admin Payment settings.
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#4A3F35] space-y-0.5">
                          {(upiMeta.payeeName || upiDirectConfig?.payeeName) && (
                            <p className="font-semibold text-[#1F1A16]">
                              Payee: {upiMeta.payeeName || upiDirectConfig?.payeeName}
                            </p>
                          )}
                          {(upiMeta.upiId || upiDirectConfig?.upiId) && (
                            <p className="font-mono-tabular">
                              UPI ID: {upiMeta.upiId || upiDirectConfig?.upiId}
                            </p>
                          )}
                          {upiDirectConfig?.instructions && (
                            <p className="text-[11px] text-[#6B5E52]">
                              {upiDirectConfig.instructions}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                          {upiQrDataUrl && (
                            <a
                              href={upiQrDataUrl}
                              download={`bhim-upi-qr-${Math.round(finalTotal)}.png`}
                              className="no-theme-link inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#CDBEAA] bg-white text-[#1F1A16] rounded-md hover:bg-[#F3ECE1]"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download QR Code Image</span>
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setUpiStep(2)}
                            className="store-btn-primary px-4 py-2 text-xs font-semibold rounded-md cursor-pointer"
                          >
                            Next → Enter Transaction ID
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setUpiStep(1)}
                            className="text-xs font-semibold text-[#7A241D] hover:underline cursor-pointer"
                          >
                            ← Back to QR Code
                          </button>
                          <span className="text-[11px] text-[#6B5E52]">
                            Payment verified within 24 hrs
                          </span>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#4A3F35] mb-1.5">
                            Which UPI App did you pay via? *
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              'Paytm',
                              'Google Pay',
                              'PhonePe',
                              'BHIM UPI',
                              'PayUmoney',
                              'Amazon Pay',
                              'Other',
                            ].map((app) => (
                              <button
                                key={app}
                                type="button"
                                onClick={() => setUpiAppUsed(app)}
                                className={`px-2.5 py-1.5 text-xs font-semibold rounded border cursor-pointer transition-colors ${
                                  upiAppUsed === app
                                    ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                    : 'bg-white text-[#4A3F35] border-[#E4D9C8] hover:border-[#9A6F26]'
                                }`}
                              >
                                {app}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                            UPI Transaction ID / UTR Reference Number *
                          </label>
                          <input
                            required={isUpiDirectSelected && upiStep === 2}
                            type="text"
                            value={upiTransactionId}
                            onChange={(e) => setUpiTransactionId(e.target.value)}
                            placeholder="e.g., 432910847512 or UTR reference"
                            className="w-full px-3 py-2 text-sm font-mono-tabular border border-[#E4D9C8] rounded-md bg-white"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Coupon Code Box */}
            <div className="p-3 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg space-y-2">
              <p className="text-xs font-semibold text-[#4A3F35] flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#7A241D]" />
                Have a Coupon Code?
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter code (e.g. FIRST10)"
                  className="flex-1 px-3 py-1.5 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                />
                <button
                  type="button"
                  onClick={() => setAppliedCouponCode(couponInput.trim().toUpperCase())}
                  className="px-3.5 py-1.5 text-xs font-semibold bg-[#1F1A16] text-white rounded cursor-pointer"
                >
                  Apply
                </button>
                {appliedCouponCode && (
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCouponCode('');
                      setCouponInput('');
                    }}
                    className="px-2.5 py-1.5 text-xs text-[#7A241D] border border-[#E4D9C8] rounded bg-white cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              {calcTotals?.appliedCoupon && (
                <p className="text-[11px] text-[#2E6F40] font-medium">
                  Applied <strong>{calcTotals.appliedCoupon.code}</strong> —{' '}
                  {calcTotals.appliedCoupon.description}
                </p>
              )}
              {calcTotals?.couponError && (
                <p className="text-[11px] text-[#7A241D] font-medium">{calcTotals.couponError}</p>
              )}
            </div>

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
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="9876543210"
                    className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26]"
                  />
                  {phoneInlineError && (
                    <p className="text-[11px] text-[#7A241D] mt-1 font-medium">{phoneInlineError}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A3F35] mb-1">
                  Email (For Order Confirmation, Invoice PDF &amp; Tracking)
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

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A3F35] mb-1">City *</label>
                  <input
                    required
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Varanasi"
                    className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3F35] mb-1">State</label>
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="UP"
                    className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3F35] mb-1">Country</label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="India"
                    className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3F35] mb-1">
                    PIN / Postal *
                  </label>
                  <input
                    required
                    type="text"
                    maxLength={10}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    placeholder="221001"
                    className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2] tabular-nums"
                  />
                </div>
              </div>

              {/* Shipping Methods & Local Pickup (Shows Admin Configured Price) */}
              <div>
                <label className="block text-xs font-medium text-[#4A3F35] mb-1.5">
                  Shipping / Local Pickup Method
                </label>
                {availableShippingMethods.length > 0 ? (
                  <div className="space-y-2">
                    {availableShippingMethods.map((m) => {
                      const isSelected = selectedShippingMethodId === m.id;
                      const freeByOrder =
                        Boolean(m.freeOverAmount && m.freeOverAmount > 0 && subtotal >= m.freeOverAmount);
                      const effPrice = freeByOrder ? 0 : m.price;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setSelectedShippingMethodId(m.id);
                            setSelectedCarrier(m.type === 'local_pickup' ? 'local_pickup' : m.id);
                          }}
                          className={`w-full p-2.5 rounded-md border text-left transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                            isSelected
                              ? 'bg-[#F8F2E6] border-[#7A241D] text-[#1F1A16]'
                              : 'bg-[#FAF7F2] border-[#E4D9C8] text-[#4A3F35] hover:border-[#9A6F26]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-semibold">{m.name}</span>
                              <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-white border border-[#E4D9C8] text-[#6B5E52]">
                                {m.region}
                              </span>
                            </div>
                            {m.estimatedDays && (
                              <p className="text-[11px] text-[#6B5E52] mt-0.5">{m.estimatedDays}</p>
                            )}
                            {m.type === 'local_pickup' && m.addressOrNote && (
                              <p className="text-[11px] text-[#2E6F40] mt-0.5">
                                Pickup Counter: {m.addressOrNote}
                              </p>
                            )}
                            {m.freeOverAmount && m.freeOverAmount > 0 && !freeByOrder ? (
                              <p className="text-[10px] text-[#9A6F26] mt-0.5">
                                Free shipping over {formatCurrency(m.freeOverAmount, currency, rates)}
                              </p>
                            ) : null}
                          </div>
                          <span
                            className={`text-xs font-bold tabular-nums shrink-0 ${
                              effPrice === 0 ? 'text-[#2E6F40]' : 'text-[#7A241D]'
                            }`}
                          >
                            {effPrice === 0
                              ? 'FREE'
                              : formatCurrency(effPrice, currency, rates)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <select
                    value={selectedCarrier}
                    onChange={(e) => setSelectedCarrier(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                  >
                    <option value="standard">
                      Zone Courier ({calcTotals?.shippingZoneName || 'Fast & Secure Standard'})
                    </option>
                    <option value="express">
                      Fast &amp; Secure Express Air (National &amp; International)
                    </option>
                  </select>
                )}
              </div>

              {couriers.length > 0 && (
                <div className="p-3 bg-[#FAF7F2] border border-[#E4D9C8] rounded text-xs space-y-1">
                  <p className="font-semibold text-[#1F1A16]">
                    Fast &amp; Secure Courier Options for {pinCode}:
                  </p>
                  <p className="text-[#2E6F40] tabular-nums">
                    {couriers[0].courierName}
                    {couriers[0].recommended ? ' · Most Affordable' : ''} ·{' '}
                    {couriers[0].rateInr === 0
                      ? 'FREE'
                      : formatCurrency(couriers[0].rateInr, currency, rates)}{' '}
                    — Est. {couriers[0].etdDate}
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#4A3F35] mb-1">
                  Add your comment for order and specific requirement (Optional)
                </label>
                <input
                  type="text"
                  value={gotraNote}
                  onChange={(e) => setGotraNote(e.target.value)}
                  placeholder="e.g., Delivery instructions, gift message, or special requirement"
                  className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                />
              </div>
            </div>

            {/* Full Totals, Coupons, Shipping Zone & 6-Mode Tax Breakdown */}
            <div className="pt-4 border-t border-[#E4D9C8] space-y-2 text-sm tabular-nums">
              <div className="flex justify-between text-[#6B5E52]">
                <span>Items Subtotal</span>
                <span>{formatCurrency(subtotal, currency, rates)}</span>
              </div>
              {savings > 0 && (
                <div className="flex justify-between text-[#2E6F40]">
                  <span>Catalog &amp; Offer Savings</span>
                  <span>-{formatCurrency(savings, currency, rates)}</span>
                </div>
              )}
              {couponDiscount > 0 && (
                <div className="flex justify-between text-[#2E6F40] font-medium">
                  <span>Coupon Discount ({calcTotals?.appliedCoupon?.code})</span>
                  <span>-{formatCurrency(couponDiscount, currency, rates)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#6B5E52]">
                <span>
                  Shipping ({calcTotals?.shippingMethodName || calcTotals?.shippingZoneName || 'Standard'})
                </span>
                <span className={shippingFee === 0 ? 'text-[#2E6F40] font-medium' : ''}>
                  {shippingFee === 0 ? 'Free' : formatCurrency(shippingFee, currency, rates)}
                </span>
              </div>
              {calcTotals && (
                <div className="flex justify-between text-xs text-[#6B5E52]">
                  <span>Tax ({calcTotals.taxBreakdownLabel})</span>
                  <span>{formatCurrency(taxAmount, currency, rates)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-[#1F1A16] pt-2 border-t border-[#F3ECE1]">
                <span>Total Payable ({currency})</span>
                <span>{formatCurrency(finalTotal, currency, rates)}</span>
              </div>
              {currency !== 'INR' && (
                <p className="text-[11px] text-[#6B5E52] text-right">
                  Indian Gateway Settlement Amount: {formatINR(finalTotal)}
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
              className="store-btn-primary store-btn-checkout store-cart-btn w-full h-12 text-sm disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting
                ? 'Confirming Order...'
                : isUpiDirectSelected
                  ? upiStep === 1
                    ? 'Next → Enter UPI Transaction ID'
                    : `Complete BHIM UPI Order (${formatCurrency(finalTotal, currency, rates)})`
                  : paymentMethod === 'prepaid'
                    ? `Pay via ${
                        prepaidGateways.find((g) => g.id === selectedGatewayId)?.name || 'Gateway'
                      } (${formatCurrency(finalTotal, currency, rates)})`
                    : `Place COD Order (${formatCurrency(finalTotal, currency, rates)})`}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
