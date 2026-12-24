import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Download,
  FileDown,
  Gift,
  Lock,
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
import {useEffect, useMemo, useState, type CSSProperties, type FormEvent} from 'react';
import {
  DEFAULT_CART_PAGE_CONFIG,
  DEFAULT_CHECKOUT_PAGE_CONFIG,
  getCartThemePreset,
  getCheckoutThemePreset,
  resolveCommercePalette,
  sanitizeCartPageConfig,
  sanitizeCheckoutPageConfig,
  type AddressFieldConfig,
  type CartPageConfig,
  type CheckoutPageConfig,
  type CommerceThemePalette,
} from '../lib/cartCheckoutThemes.ts';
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
import {
  sanitizePhoneInput,
  validateAntiSpamPhone,
  validateEmailFormat,
} from '../lib/validationAndPricing.ts';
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
  mode?: 'cart' | 'checkout';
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
  cartPageConfig?: CartPageConfig;
  checkoutPageConfig?: CheckoutPageConfig;
  onChangeCurrency: (c: CurrencyCode) => void;
  onBackHome: () => void;
  onGoToCart?: () => void;
  onGoToCheckout?: () => void;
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

const DRAFT_KEY = 'advitya_checkout_draft_v1';

interface CheckoutDraft {
  shippingValues: Record<string, string>;
  billingValues: Record<string, string>;
  billingSame: boolean;
  gotraNote: string;
  appliedCouponCode: string;
}

function readCheckoutDraft(): Partial<CheckoutDraft> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Partial<CheckoutDraft>) : {};
  } catch {
    return {};
  }
}

function cardBorderCss(
  borderStyle: 'solid' | 'shadow' | 'flat' | 'double',
  palette: CommerceThemePalette,
): {className: string; style: CSSProperties} {
  if (borderStyle === 'double') {
    return {
      className: 'border-4 border-double',
      style: {backgroundColor: palette.surfaceBg, borderColor: palette.border, color: palette.text},
    };
  }
  if (borderStyle === 'shadow') {
    return {
      className: 'border shadow-lg',
      style: {backgroundColor: palette.surfaceBg, borderColor: palette.border, color: palette.text},
    };
  }
  if (borderStyle === 'flat') {
    return {
      className: 'border-b',
      style: {backgroundColor: palette.surfaceBg, borderColor: palette.border, color: palette.text},
    };
  }
  return {
    className: 'border',
    style: {backgroundColor: palette.surfaceBg, borderColor: palette.border, color: palette.text},
  };
}

function densityPadding(density: 'compact' | 'comfortable' | 'spacious'): string {
  if (density === 'compact') return 'p-3.5 sm:p-4';
  if (density === 'spacious') return 'p-6 sm:p-8';
  return 'p-4 sm:p-6';
}

function renderDynamicField(
  field: AddressFieldConfig,
  value: string,
  onChange: (next: string) => void,
  palette: CommerceThemePalette,
  inputStyle: 'filled' | 'outlined' | 'underline',
  radiusClass: string,
  inlineError?: string,
) {
  const inputBaseStyle: CSSProperties =
    inputStyle === 'underline'
      ? {
          backgroundColor: 'transparent',
          borderColor: palette.border,
          color: palette.text,
          borderTopWidth: 0,
          borderLeftWidth: 0,
          borderRightWidth: 0,
          borderBottomWidth: 1,
          borderRadius: 0,
        }
      : inputStyle === 'outlined'
        ? {
            backgroundColor: palette.surfaceBg,
            borderColor: palette.border,
            color: palette.text,
          }
        : {
            backgroundColor: palette.subtleBg,
            borderColor: palette.border,
            color: palette.text,
          };

  const sharedClass = `w-full px-3 py-2 text-sm border focus:outline-none ${
    inputStyle === 'underline' ? '' : radiusClass
  }`;

  const isPhoneField = field.type === 'tel' || field.key === 'phone';
  const isEmailField = field.type === 'email' || field.key === 'email';

  return (
    <div
      key={field.id}
      className={field.width === 'half' ? 'col-span-1' : 'col-span-1 sm:col-span-2'}
    >
      <label
        style={{color: palette.text}}
        className="block text-xs font-medium mb-1 opacity-90"
      >
        {field.label}
        {field.required ? ' *' : ''}
      </label>
      {field.type === 'textarea' ? (
        <textarea
          rows={2}
          required={field.required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          style={inputBaseStyle}
          className={sharedClass}
        />
      ) : field.type === 'select' ? (
        <select
          required={field.required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={inputBaseStyle}
          className={sharedClass}
        >
          <option value="">{field.placeholder || `Select ${field.label}`}</option>
          {(field.options || []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      ) : isPhoneField ? (
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={16}
          required={field.required}
          value={value}
          onKeyDown={(e) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            const navKeys = [
              'Backspace',
              'Delete',
              'Tab',
              'Escape',
              'Enter',
              'ArrowLeft',
              'ArrowRight',
              'ArrowUp',
              'ArrowDown',
              'Home',
              'End',
            ];
            if (navKeys.includes(e.key)) return;
            if (e.key === '+') {
              const target = e.currentTarget;
              const atStart = (target.selectionStart ?? 0) === 0;
              const hasSelectionReplacingStart =
                atStart && (target.selectionEnd ?? 0) > 0 && target.value.startsWith('+');
              if (atStart && (!target.value.startsWith('+') || hasSelectionReplacingStart)) {
                return;
              }
              e.preventDefault();
              return;
            }
            if (!/^[0-9]$/.test(e.key)) {
              e.preventDefault();
            }
          }}
          onChange={(e) => onChange(sanitizePhoneInput(e.target.value))}
          placeholder={field.placeholder || '+919876543210'}
          style={inputBaseStyle}
          className={`${sharedClass} tabular-nums`}
        />
      ) : isEmailField ? (
        <div className="relative flex items-center">
          <span
            aria-hidden="true"
            style={{color: palette.muted}}
            className="absolute left-3 text-sm font-semibold pointer-events-none select-none"
          >
            @
          </span>
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            required={field.required}
            value={value}
            onChange={(e) => onChange(e.target.value.replace(/\s+/g, ''))}
            placeholder={field.placeholder || 'name@example.com'}
            style={{
              ...inputBaseStyle,
              borderColor: inlineError ? palette.accent : palette.border,
            }}
            className={`${sharedClass} pl-8`}
          />
        </div>
      ) : (
        <input
          type={field.type}
          required={field.required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          style={inputBaseStyle}
          className={`${sharedClass} ${field.key === 'pinCode' ? 'tabular-nums' : ''}`}
        />
      )}
      {isPhoneField && !inlineError && (
        <p style={{color: palette.muted}} className="text-[10px] mt-1">
          Numbers only. Use &lsquo;+&rsquo; only at the start for country code.
        </p>
      )}
      {inlineError && (
        <p style={{color: palette.accent}} className="text-[11px] mt-1 font-medium">
          {inlineError}
        </p>
      )}
    </div>
  );
}

export function CartCheckoutPage({
  mode = 'cart',
  websiteName = 'Advitya Sanatani Store',
  items,
  products,
  currency,
  enabledCurrencies = ['INR', 'USD', 'EUR', 'GBP'],
  rates,
  gateways,
  customerToken = '',
  customerUser = null,
  localPickupEnabled = false,
  localPickupAddress = '',
  shippingMethods = DEFAULT_SHIPPING_METHODS,
  storefrontShipping,
  upiDirectConfig,
  cartPageConfig,
  checkoutPageConfig,
  onChangeCurrency,
  onBackHome,
  onGoToCart,
  onGoToCheckout,
  onUpdateQty,
  onRemoveItem,
  onQuickAddProduct,
  onOrderSuccess,
}: CartCheckoutPageProps) {
  const cartCfg = useMemo(
    () => sanitizeCartPageConfig(cartPageConfig || DEFAULT_CART_PAGE_CONFIG),
    [cartPageConfig],
  );
  const checkoutCfg = useMemo(
    () => sanitizeCheckoutPageConfig(checkoutPageConfig || DEFAULT_CHECKOUT_PAGE_CONFIG),
    [checkoutPageConfig],
  );

  const cartTheme = useMemo(() => getCartThemePreset(cartCfg.themeId), [cartCfg.themeId]);
  const checkoutTheme = useMemo(
    () => getCheckoutThemePreset(checkoutCfg.themeId),
    [checkoutCfg.themeId],
  );

  const activePalette = useMemo(
    () =>
      mode === 'checkout'
        ? resolveCommercePalette(checkoutTheme.palette, checkoutCfg)
        : resolveCommercePalette(cartTheme.palette, cartCfg),
    [mode, cartTheme, checkoutTheme, cartCfg, checkoutCfg],
  );

  const activeRadius = mode === 'checkout' ? checkoutTheme.radiusClass : cartTheme.radiusClass;
  const activeDensity = mode === 'checkout' ? checkoutTheme.density : cartTheme.density;
  const activeBorderStyle =
    mode === 'checkout' ? checkoutTheme.cardBorderStyle : cartTheme.cardBorderStyle;
  const cardSurface = cardBorderCss(activeBorderStyle, activePalette);
  const padClass = densityPadding(activeDensity);

  const prepaidGateways = gateways.filter((g) => !g.isCod);
  const codEnabled = gateways.some((g) => g.isCod);

  const availableShippingMethods = useMemo(() => {
    const enabled = (shippingMethods || []).filter((m) => m.enabled);
    if (localPickupEnabled && !enabled.some((m) => m.type === 'local_pickup')) {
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

  const initialDraft = useMemo(() => readCheckoutDraft(), []);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('prepaid');
  const [selectedGatewayId, setSelectedGatewayId] = useState<IndianGatewayId>(
    prepaidGateways[0]?.id || 'razorpay',
  );
  const [shippingValues, setShippingValues] = useState<Record<string, string>>(() => {
    const parts = (customerUser?.name || '').trim().split(/\s+/).filter(Boolean);
    const derivedFirst = parts[0] || '';
    const derivedLast = parts.slice(1).join(' ');
    return {
      country: 'India',
      ...(customerUser
        ? {
            firstName: derivedFirst,
            lastName: derivedLast,
            fullName: customerUser.name || '',
            phone: sanitizePhoneInput(customerUser.phone || ''),
            email: customerUser.email || '',
          }
        : {}),
      ...(initialDraft.shippingValues || {}),
    };
  });
  const [billingValues, setBillingValues] = useState<Record<string, string>>(() => ({
    country: 'India',
    ...(initialDraft.billingValues || {}),
  }));
  const [billingSame, setBillingSame] = useState<boolean>(() => {
    if (checkoutCfg.billingMode === 'always_separate') return false;
    if (checkoutCfg.billingMode === 'same_only') return true;
    return typeof initialDraft.billingSame === 'boolean'
      ? initialDraft.billingSame
      : checkoutCfg.defaultBillingSameAsShipping;
  });
  const [gotraNote, setGotraNote] = useState(initialDraft.gotraNote || '');
  const [selectedCarrier, setSelectedCarrier] = useState('standard');
  const [selectedShippingMethodId, setSelectedShippingMethodId] = useState<string>(
    availableShippingMethods[0]?.id || '',
  );
  const [couponInput, setCouponInput] = useState(initialDraft.appliedCouponCode || '');
  const [appliedCouponCode, setAppliedCouponCode] = useState(initialDraft.appliedCouponCode || '');
  const [calcTotals, setCalcTotals] = useState<CheckoutTotalsResponse | null>(null);

  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
  const [couriers, setCouriers] = useState<CourierEstimate[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [phoneInlineError, setPhoneInlineError] = useState('');
  const [emailInlineError, setEmailInlineError] = useState('');
  const [billingPhoneInlineError, setBillingPhoneInlineError] = useState('');
  const [billingEmailInlineError, setBillingEmailInlineError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  // BHIM UPI 2-Step QR Checkout State
  const [upiStep, setUpiStep] = useState<1 | 2>(1);
  const [upiQrDataUrl, setUpiQrDataUrl] = useState('');
  const [upiMeta, setUpiMeta] = useState<{upiId?: string; payeeName?: string; mode?: string}>({});
  const [upiQrLoading, setUpiQrLoading] = useState(false);
  const [upiAppUsed, setUpiAppUsed] = useState('Google Pay');
  const [upiTransactionId, setUpiTransactionId] = useState('');

  const isUpiDirectSelected = paymentMethod === 'prepaid' && selectedGatewayId === 'upi_direct';
  const activeCurrencies: CurrencyCode[] =
    enabledCurrencies.length > 0 ? enabledCurrencies : ['INR'];

  const firstName = (shippingValues.firstName || '').trim();
  const lastName = (shippingValues.lastName || '').trim();
  const customerName = `${firstName} ${lastName}`.trim() || (shippingValues.fullName || '').trim();
  const phone = shippingValues.phone || '';
  const email = shippingValues.email || '';
  const streetAddress = (shippingValues.address || '').trim();
  const landmark = (shippingValues.landmark || '').trim();
  const address = landmark ? `${streetAddress}, Landmark: ${landmark}` : streetAddress;
  const city = shippingValues.city || '';
  const stateName = shippingValues.state || '';
  const country = shippingValues.country || 'India';
  const pinCode = shippingValues.pinCode || '';

  // Enforce admin billingMode when config changes
  useEffect(() => {
    if (checkoutCfg.billingMode === 'always_separate') setBillingSame(false);
    if (checkoutCfg.billingMode === 'same_only') setBillingSame(true);
  }, [checkoutCfg.billingMode]);

  // Persist checkout form draft across page refresh
  useEffect(() => {
    if (typeof window === 'undefined' || confirmedOrder) return;
    try {
      const payload: CheckoutDraft = {
        shippingValues,
        billingValues,
        billingSame,
        gotraNote,
        appliedCouponCode,
      };
      window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    } catch {
      // ignore session storage errors
    }
  }, [shippingValues, billingValues, billingSame, gotraNote, appliedCouponCode, confirmedOrder]);

  useEffect(() => {
    if (customerUser) {
      const parts = (customerUser.name || '').trim().split(/\s+/).filter(Boolean);
      setShippingValues((prev) => ({
        ...prev,
        firstName: prev.firstName || parts[0] || '',
        lastName: prev.lastName || parts.slice(1).join(' ') || '',
        fullName: prev.fullName || customerUser.name || '',
        email: prev.email || customerUser.email || '',
        phone: prev.phone || sanitizePhoneInput(customerUser.phone || ''),
      }));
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
    if (mode !== 'checkout' || !isUpiDirectSelected || finalTotal <= 0) return;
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
      .then((d: {qrDataUrl?: string; upiId?: string; payeeName?: string; mode?: string} | null) => {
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
  }, [mode, isUpiDirectSelected, finalTotal, websiteName, upiDirectConfig]);

  const enabledShippingFields = useMemo(
    () => [...checkoutCfg.shippingFields].filter((f) => f.enabled).sort((a, b) => a.order - b.order),
    [checkoutCfg.shippingFields],
  );
  const enabledBillingFields = useMemo(
    () => [...checkoutCfg.billingFields].filter((f) => f.enabled).sort((a, b) => a.order - b.order),
    [checkoutCfg.billingFields],
  );

  function setShippingField(key: string, val: string) {
    const nextVal = key === 'phone' ? sanitizePhoneInput(val) : val;
    setShippingValues((prev) => ({...prev, [key]: nextVal}));
    if (key === 'phone') {
      if (nextVal.trim().length >= 5) {
        const check = validateAntiSpamPhone(nextVal, country);
        setPhoneInlineError(check.valid ? '' : check.error || 'Invalid mobile number.');
      } else {
        setPhoneInlineError('');
      }
    }
    if (key === 'email') {
      if (nextVal.trim().length > 0) {
        const emailCheck = validateEmailFormat(nextVal, false);
        setEmailInlineError(emailCheck.valid ? '' : emailCheck.error || 'Invalid email format.');
      } else {
        setEmailInlineError('');
      }
    }
  }

  function setBillingField(key: string, val: string) {
    const nextVal = key === 'phone' ? sanitizePhoneInput(val) : val;
    setBillingValues((prev) => ({...prev, [key]: nextVal}));
    if (key === 'phone') {
      if (nextVal.trim().length >= 5) {
        const check = validateAntiSpamPhone(nextVal, billingValues.country || country);
        setBillingPhoneInlineError(check.valid ? '' : check.error || 'Invalid billing phone number.');
      } else {
        setBillingPhoneInlineError('');
      }
    }
    if (key === 'email') {
      if (nextVal.trim().length > 0) {
        const emailCheck = validateEmailFormat(nextVal, false);
        setBillingEmailInlineError(
          emailCheck.valid ? '' : emailCheck.error || 'Invalid billing email format.',
        );
      } else {
        setBillingEmailInlineError('');
      }
    }
  }

  function applySavedAddress(addr: CustomerAddress) {
    const parts = (addr.fullName || '').trim().split(/\s+/).filter(Boolean);
    setShippingValues((prev) => ({
      ...prev,
      firstName: parts[0] || '',
      lastName: parts.slice(1).join(' ') || '',
      fullName: addr.fullName,
      phone: sanitizePhoneInput(addr.phone || ''),
      address: addr.address,
      city: addr.city,
      state: addr.state,
      country: addr.country || 'India',
      pinCode: addr.pinCode,
    }));
    setPhoneInlineError('');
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
          itemsSummary: resolvedItems.map((r) => `${r.product.name} x${r.item.quantity}`).join(', '),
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
      setErrorMsg(
        'Please select the UPI app used and enter your valid Transaction ID / UTR (at least 6 characters).',
      );
      return;
    }

    const firstNameField = enabledShippingFields.find((f) => f.key === 'firstName');
    const lastNameField = enabledShippingFields.find((f) => f.key === 'lastName');
    if (firstNameField?.required && !firstName) {
      setErrorMsg('Please enter your First Name.');
      return;
    }
    if (lastNameField?.required && !lastName) {
      setErrorMsg('Please enter your Last Name.');
      return;
    }

    const phoneCheck = validateAntiSpamPhone(phone, country);
    if (!phoneCheck.valid) {
      const msg = phoneCheck.error || 'Please enter a valid 10-digit mobile number.';
      setPhoneInlineError(msg);
      setErrorMsg(msg);
      return;
    }

    const emailField = enabledShippingFields.find((f) => f.key === 'email' || f.type === 'email');
    const emailCheck = validateEmailFormat(email, Boolean(emailField?.required));
    if (!emailCheck.valid) {
      const msg = emailCheck.error || "Please enter a valid email address containing '@'.";
      setEmailInlineError(msg);
      setErrorMsg(msg);
      return;
    }
    setEmailInlineError('');

    const coreKeys = new Set([
      'firstName',
      'lastName',
      'fullName',
      'phone',
      'email',
      'address',
      'landmark',
      'city',
      'state',
      'country',
      'pinCode',
    ]);
    const customShippingFields: Record<string, string> = {};
    if (landmark) customShippingFields.landmark = landmark;
    if (firstName) customShippingFields.firstName = firstName;
    if (lastName) customShippingFields.lastName = lastName;
    for (const f of enabledShippingFields) {
      if (!coreKeys.has(f.key) && shippingValues[f.key]?.trim()) {
        customShippingFields[f.key] = shippingValues[f.key].trim();
      }
    }

    const shouldSendSeparateBilling =
      checkoutCfg.billingMode === 'always_separate' ||
      (checkoutCfg.billingMode === 'same_toggle' && !billingSame);

    const billingAddressPayload: Record<string, string> = {};
    if (shouldSendSeparateBilling) {
      const billPhoneVal = (billingValues.phone || '').trim();
      if (billPhoneVal) {
        const bpCheck = validateAntiSpamPhone(billPhoneVal, billingValues.country || country);
        if (!bpCheck.valid) {
          const msg = bpCheck.error || 'Please enter a valid billing phone number.';
          setBillingPhoneInlineError(msg);
          setErrorMsg(msg);
          return;
        }
        setBillingPhoneInlineError('');
      }
      const billEmailVal = (billingValues.email || '').trim();
      const billEmailField = enabledBillingFields.find((f) => f.key === 'email' || f.type === 'email');
      if (billEmailVal || billEmailField?.required) {
        const beCheck = validateEmailFormat(billEmailVal, Boolean(billEmailField?.required));
        if (!beCheck.valid) {
          const msg = beCheck.error || "Please enter a valid billing email address containing '@'.";
          setBillingEmailInlineError(msg);
          setErrorMsg(msg);
          return;
        }
        setBillingEmailInlineError('');
      }
      for (const f of enabledBillingFields) {
        if (billingValues[f.key]?.trim()) {
          billingAddressPayload[f.key] = billingValues[f.key].trim();
        }
      }
    }

    setSubmitting(true);
    try {
      const gatewayToSend: IndianGatewayId = paymentMethod === 'cod' ? 'cod' : selectedGatewayId;
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          firstName,
          lastName,
          customerName,
          phone: phoneCheck.normalized,
          email: emailCheck.normalized,
          address,
          streetAddress,
          landmark,
          city,
          state: stateName,
          country,
          pinCode,
          gotraNote,
          billingSameAsShipping: !shouldSendSeparateBilling,
          billingAddress: shouldSendSeparateBilling ? billingAddressPayload : undefined,
          customShippingFields:
            Object.keys(customShippingFields).length > 0 ? customShippingFields : undefined,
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
      if (typeof window !== 'undefined') {
        try {
          window.sessionStorage.removeItem(DRAFT_KEY);
        } catch {
          // ignore
        }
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

  // Shared Coupon Box
  const renderCouponBox = () => (
    <div
      style={{backgroundColor: activePalette.subtleBg, borderColor: activePalette.border}}
      className={`p-3 border ${activeRadius} space-y-2`}
    >
      <p
        style={{color: activePalette.text}}
        className="text-xs font-semibold flex items-center gap-1.5"
      >
        <Tag className="w-3.5 h-3.5" style={{color: activePalette.accent}} />
        Have a Coupon Code?
      </p>
      <div className="flex gap-2">
        <input
          type="text"
          value={couponInput}
          onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
          placeholder="Enter code (e.g. FIRST10)"
          style={{
            backgroundColor: activePalette.surfaceBg,
            borderColor: activePalette.border,
            color: activePalette.text,
          }}
          className={`flex-1 px-3 py-1.5 text-xs font-mono-tabular border ${activeRadius}`}
        />
        <button
          type="button"
          onClick={() => setAppliedCouponCode(couponInput.trim().toUpperCase())}
          style={{backgroundColor: activePalette.text, color: activePalette.pageBg}}
          className={`px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${activeRadius} cursor-pointer`}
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
            style={{
              backgroundColor: activePalette.surfaceBg,
              borderColor: activePalette.border,
              color: activePalette.accent,
            }}
            className={`px-2.5 py-1.5 text-xs border whitespace-nowrap ${activeRadius} cursor-pointer`}
          >
            Clear
          </button>
        )}
      </div>
      {calcTotals?.appliedCoupon && (
        <p style={{color: activePalette.success}} className="text-[11px] font-medium">
          Applied <strong>{calcTotals.appliedCoupon.code}</strong> —{' '}
          {calcTotals.appliedCoupon.description}
        </p>
      )}
      {calcTotals?.couponError && (
        <p style={{color: activePalette.accent}} className="text-[11px] font-medium">
          {calcTotals.couponError}
        </p>
      )}
    </div>
  );

  // Shared Totals Block
  const renderTotalsBreakdown = () => (
    <div
      style={{borderColor: activePalette.border}}
      className="pt-4 border-t space-y-2 text-sm tabular-nums"
    >
      <div className="flex justify-between" style={{color: activePalette.muted}}>
        <span>Items Subtotal</span>
        <span>{formatCurrency(subtotal, currency, rates)}</span>
      </div>
      {savings > 0 && (
        <div className="flex justify-between" style={{color: activePalette.success}}>
          <span>Catalog &amp; Offer Savings</span>
          <span>-{formatCurrency(savings, currency, rates)}</span>
        </div>
      )}
      {couponDiscount > 0 && (
        <div className="flex justify-between font-medium" style={{color: activePalette.success}}>
          <span>Coupon Discount ({calcTotals?.appliedCoupon?.code})</span>
          <span>-{formatCurrency(couponDiscount, currency, rates)}</span>
        </div>
      )}
      <div className="flex justify-between" style={{color: activePalette.muted}}>
        <span>
          Shipping ({calcTotals?.shippingMethodName || calcTotals?.shippingZoneName || 'Calculated at checkout'})
        </span>
        <span style={shippingFee === 0 ? {color: activePalette.success, fontWeight: 600} : undefined}>
          {shippingFee === 0 ? 'Free' : formatCurrency(shippingFee, currency, rates)}
        </span>
      </div>
      {calcTotals && (
        <div className="flex justify-between text-xs" style={{color: activePalette.muted}}>
          <span>Tax ({calcTotals.taxBreakdownLabel})</span>
          <span>{formatCurrency(taxAmount, currency, rates)}</span>
        </div>
      )}
      <div
        style={{borderColor: activePalette.border, color: activePalette.text}}
        className="flex justify-between text-base font-bold pt-2 border-t"
      >
        <span>Total Payable ({currency})</span>
        <span>{formatCurrency(finalTotal, currency, rates)}</span>
      </div>
      {currency !== 'INR' && (
        <p style={{color: activePalette.muted}} className="text-[11px] text-right">
          Indian Gateway Settlement Amount: {formatINR(finalTotal)}
        </p>
      )}
    </div>
  );

  // Order Confirmation State
  if (confirmedOrder) {
    const invoiceContact = encodeURIComponent(confirmedOrder.phone || confirmedOrder.email || '');
    return (
      <main
        style={{backgroundColor: activePalette.pageBg, color: activePalette.text}}
        className="w-full min-h-[60vh] px-3 sm:px-6 lg:px-10 py-12"
      >
        <div
          style={cardSurface.style}
          className={`${cardSurface.className} ${activeRadius} p-6 sm:p-10 w-full max-w-4xl mx-auto`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3" style={{color: activePalette.success}}>
              <CheckCircle2 className="w-7 h-7" />
              <span className="text-sm font-semibold uppercase tracking-wider">Order Confirmed</span>
            </div>
            <a
              href={`/api/orders/${encodeURIComponent(confirmedOrder.orderNumber)}/invoice.pdf?contact=${invoiceContact}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{backgroundColor: activePalette.text, color: activePalette.pageBg}}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold whitespace-nowrap ${activeRadius}`}
            >
              <FileDown className="w-4 h-4" />
              <span>Download Tax Invoice PDF</span>
            </a>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-semibold mb-2">
            Order {confirmedOrder.orderNumber} Confirmed — {websiteName}
          </h1>
          <p style={{color: activePalette.muted}} className="text-sm mb-4">
            Thank you, {confirmedOrder.customerName}. Your order has been recorded and is queued for
            fulfillment to {confirmedOrder.city}, {confirmedOrder.pinCode}.
            {confirmedOrder.email && (
              <span className="block mt-1 font-medium" style={{color: activePalette.success}}>
                Confirmation &amp; tracking updates dispatched to {confirmedOrder.email}.
              </span>
            )}
          </p>

          {(confirmedOrder.paymentGatewayId === 'upi_direct' ||
            confirmedOrder.paymentVerificationStatus === 'pending_verification') && (
            <div className="mb-6 p-4 rounded-lg bg-[#FFF8EC] border border-[#DFC48C] space-y-1.5 text-[#1F1A16]">
              <p className="text-sm font-semibold text-[#7A241D]">
                We will verify your payment within 24 hours and will proceed with your order.
              </p>
              <p className="text-xs text-[#4A3F35]">
                Paid via <strong>{confirmedOrder.upiAppUsed || 'BHIM UPI'}</strong>
                {confirmedOrder.upiTransactionId ? (
                  <>
                    {' '}
                    · Transaction ID / UTR:{' '}
                    <span className="font-mono-tabular font-semibold">
                      {confirmedOrder.upiTransactionId}
                    </span>
                  </>
                ) : null}
              </p>
            </div>
          )}

          <div
            style={{borderColor: activePalette.border}}
            className="border-y py-5 space-y-3 mb-6"
          >
            {confirmedOrder.items.map((line, i) => (
              <div key={`${line.sku}-${i}`} className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium">
                    {line.productName} × {line.quantity}
                  </p>
                  <p style={{color: activePalette.muted}} className="text-xs">
                    {line.variantLabel}
                  </p>
                </div>
                <span className="font-semibold tabular-nums">
                  {line.isFreeGift
                    ? 'FREE'
                    : formatCurrency(line.lineTotal, confirmedOrder.displayCurrency, rates)}
                </span>
              </div>
            ))}
          </div>

          {confirmedOrder.downloadGrants && confirmedOrder.downloadGrants.length > 0 && (
            <div className="mb-6 p-4 rounded-lg bg-[#FFF8EC] border border-[#DFC48C] space-y-2 text-[#1F1A16]">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7A241D] flex items-center gap-1.5">
                <Download className="w-4 h-4" />
                Digital Downloads Unlocked
              </p>
              {confirmedOrder.downloadGrants.map((grant) => (
                <div key={grant.id} className="flex items-center justify-between text-xs">
                  <span className="font-medium">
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

          <div
            style={{backgroundColor: activePalette.subtleBg, borderColor: activePalette.border}}
            className={`grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm p-4 border ${activeRadius} mb-8`}
          >
            <div>
              <p style={{color: activePalette.muted}} className="text-xs">
                Payment Gateway
              </p>
              <p className="font-semibold mt-0.5">{confirmedOrder.paymentGatewayName}</p>
            </div>
            <div>
              <p style={{color: activePalette.muted}} className="text-xs">
                Shipping &amp; Tax
              </p>
              <p className="text-xs font-semibold mt-1">
                Ship: {formatINR(confirmedOrder.shippingFee || 0)} · Tax:{' '}
                {formatINR(confirmedOrder.taxAmount || 0)}
              </p>
            </div>
            <div>
              <p style={{color: activePalette.muted}} className="text-xs">
                Total Payable
              </p>
              <p className="font-bold tabular-nums mt-0.5">
                {formatCurrency(confirmedOrder.totalAmount, confirmedOrder.displayCurrency, rates)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackHome}
            style={{backgroundColor: activePalette.accent, color: activePalette.accentText}}
            className={`px-6 py-3 text-sm font-semibold whitespace-nowrap ${activeRadius} cursor-pointer`}
          >
            Continue Exploring Storefront
          </button>
        </div>
      </main>
    );
  }

  const currencySwitcher = (
    <div
      style={{backgroundColor: activePalette.subtleBg, borderColor: activePalette.border}}
      className={`flex items-center gap-1 p-1 border ${activeRadius}`}
    >
      {activeCurrencies.map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => onChangeCurrency(code)}
          style={
            currency === code
              ? {backgroundColor: activePalette.surfaceBg, color: activePalette.accent}
              : {color: activePalette.muted}
          }
          className={`px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${activeRadius} transition-colors cursor-pointer`}
        >
          {code} {CURRENCY_META[code].symbol}
        </button>
      ))}
    </div>
  );

  // =========================================================================
  // DEDICATED CART PAGE (/cart)
  // =========================================================================
  if (mode === 'cart') {
    const isBottomSummary = cartTheme.summaryPosition === 'bottom';
    const isLeftSummary = cartTheme.summaryPosition === 'left';

    const itemsPanel = (
      <div className={isBottomSummary ? 'space-y-5' : 'lg:col-span-7 xl:col-span-8 space-y-5'}>
        <div
          style={cardSurface.style}
          className={`${cardSurface.className} ${activeRadius} overflow-hidden`}
        >
          <div
            style={{
              backgroundColor: activePalette.headerBg,
              color: activePalette.headerText,
              borderColor: activePalette.border,
            }}
            className="px-5 py-3.5 border-b flex items-center justify-between text-xs font-semibold uppercase tracking-wider"
          >
            <span>Items in Your Cart</span>
            <span className="tabular-nums">{resolvedItems.length} item(s)</span>
          </div>

          <div className="divide-y" style={{borderColor: activePalette.border}}>
            {resolvedItems.map(
              ({item, product, unitPrice, regularUnit, displayLabel, displayImage}) => (
                <div
                  key={`${item.productId}-${item.variantId}-${item.customVariantLabel || ''}`}
                  style={{borderColor: activePalette.border}}
                  className={`${padClass} flex flex-col sm:flex-row gap-4`}
                >
                  <div
                    style={{borderColor: activePalette.border, backgroundColor: activePalette.subtleBg}}
                    className={`store-fit-frame w-24 h-24 overflow-hidden shrink-0 border ${activeRadius}`}
                  >
                    <ResilientImage
                      src={displayImage}
                      alt={product.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p style={{color: activePalette.muted}} className="text-xs mb-0.5">
                          {product.category} · {product.origin}
                        </p>
                        <h3 className="font-display text-xl font-semibold leading-snug">
                          {product.name}
                        </h3>
                        <p style={{color: activePalette.muted}} className="text-xs mt-0.5">
                          Option: {displayLabel}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onRemoveItem(item.productId, item.variantId, item.customVariantLabel)
                        }
                        aria-label={`Remove ${product.name}`}
                        style={{color: activePalette.muted}}
                        className="p-1.5 hover:opacity-75 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-4">
                      <div
                        style={{
                          backgroundColor: activePalette.subtleBg,
                          borderColor: activePalette.border,
                        }}
                        className={`inline-flex items-center border ${activeRadius}`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty(item.productId, item.variantId, -1, item.customVariantLabel)
                          }
                          className="w-8 h-8 flex items-center justify-center cursor-pointer"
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
                            onUpdateQty(item.productId, item.variantId, 1, item.customVariantLabel)
                          }
                          className="w-8 h-8 flex items-center justify-center cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-right tabular-nums">
                        <span className="text-base font-bold">
                          {formatCurrency(unitPrice * item.quantity, currency, rates)}
                        </span>
                        {regularUnit > unitPrice && (
                          <span
                            style={{color: activePalette.muted}}
                            className="block text-xs line-through"
                          >
                            {formatCurrency(regularUnit * item.quantity, currency, rates)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ),
            )}

            {cartCfg.showPairedOffers &&
              pairedOfferLines.map((row) => (
                <div
                  key={row.key}
                  style={{
                    backgroundColor: activePalette.subtleBg,
                    borderColor: activePalette.border,
                  }}
                  className={`${padClass} flex items-center gap-4`}
                >
                  <div
                    style={{borderColor: activePalette.accent}}
                    className={`store-fit-frame w-20 h-20 overflow-hidden border shrink-0 bg-white ${activeRadius}`}
                  >
                    <ResilientImage
                      src={row.offerProduct.imageUrl}
                      alt={row.offerProduct.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div
                      style={{color: activePalette.accent}}
                      className="flex items-center gap-1.5 text-xs font-semibold mb-1"
                    >
                      <Gift className="w-4 h-4 shrink-0" />
                      <span>
                        {row.offer.isFree
                          ? `Free Paired Offer (${row.parentProduct.name})`
                          : `Paired Offer (${row.parentProduct.name})`}
                      </span>
                    </div>
                    <p className="font-display text-lg font-semibold">
                      {row.offerProduct.name}{' '}
                      <span style={{color: activePalette.muted}} className="line-through text-sm">
                        {row.display.formattedOriginalPrice}
                      </span>
                    </p>
                    {row.offer.prepaidOnly && (
                      <p style={{color: activePalette.muted}} className="text-xs mt-0.5">
                        Unlocked when selecting Prepaid Online at checkout.
                      </p>
                    )}
                  </div>
                  <span
                    style={{color: activePalette.success}}
                    className="text-sm font-bold tabular-nums shrink-0"
                  >
                    {row.display.isFree
                      ? 'FREE'
                      : formatCurrency(row.display.unitInr * row.quantity, currency, rates)}
                  </span>
                </div>
              ))}
          </div>
        </div>

        {cartCfg.showCrossSells && crossSellProducts.length > 0 && onQuickAddProduct && (
          <div
            style={cardSurface.style}
            className={`${cardSurface.className} ${activeRadius} ${padClass} space-y-3`}
          >
            <p
              style={{color: activePalette.accent}}
              className="text-xs font-semibold uppercase tracking-wider"
            >
              Recommended Additions
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {crossSellProducts.map((cs) => (
                <div
                  key={cs.id}
                  style={{
                    backgroundColor: activePalette.subtleBg,
                    borderColor: activePalette.border,
                  }}
                  className={`flex items-center gap-3 p-2.5 border ${activeRadius}`}
                >
                  <div
                    style={{borderColor: activePalette.border}}
                    className={`store-fit-frame w-12 h-12 border bg-white shrink-0 ${activeRadius}`}
                  >
                    <ResilientImage
                      src={cs.imageUrl}
                      alt={cs.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate">{cs.name}</p>
                    <p
                      style={{color: activePalette.accent}}
                      className="text-xs font-bold tabular-nums"
                    >
                      {formatCurrency(cs.salePrice, currency, rates)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuickAddProduct(cs)}
                    style={{backgroundColor: activePalette.accent, color: activePalette.accentText}}
                    className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${activeRadius} cursor-pointer`}
                  >
                    + Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {cartCfg.showTrustStrip && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div
              style={cardSurface.style}
              className={`${cardSurface.className} ${activeRadius} p-3.5 flex items-center gap-2.5 text-xs`}
            >
              <Truck className="w-4 h-4 shrink-0" style={{color: activePalette.accent}} />
              <span>
                {storefrontShipping?.cartDeliveryBadgeText ||
                  DEFAULT_STOREFRONT_SHIPPING_DISPLAY.cartDeliveryBadgeText}
              </span>
            </div>
            <div
              style={cardSurface.style}
              className={`${cardSurface.className} ${activeRadius} p-3.5 flex items-center gap-2.5 text-xs`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" style={{color: activePalette.accent}} />
              <span>Lab Certified Authenticity</span>
            </div>
            <div
              style={cardSurface.style}
              className={`${cardSurface.className} ${activeRadius} p-3.5 flex items-center gap-2.5 text-xs`}
            >
              <Mail className="w-4 h-4 shrink-0" style={{color: activePalette.accent}} />
              <span>Instant PDF Invoice &amp; Tracking</span>
            </div>
          </div>
        )}
      </div>
    );

    const summaryPanel = (
      <div
        className={
          isBottomSummary
            ? 'max-w-xl ml-auto w-full'
            : 'lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24'
        }
      >
        <div
          style={cardSurface.style}
          className={`${cardSurface.className} ${activeRadius} ${padClass} space-y-5`}
        >
          <div>
            <h2 className="font-display text-2xl font-semibold">Cart Summary</h2>
            {cartCfg.showShippingEstimateHint && (
              <p style={{color: activePalette.muted}} className="text-xs mt-1">
                Taxes, shipping method, and payment options are finalized on the Checkout page.
              </p>
            )}
          </div>

          {cartCfg.showCouponBox && renderCouponBox()}
          {renderTotalsBreakdown()}

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => (onGoToCheckout ? onGoToCheckout() : undefined)}
              style={{backgroundColor: activePalette.accent, color: activePalette.accentText}}
              className={`w-full h-12 inline-flex items-center justify-center gap-2 text-sm font-semibold whitespace-nowrap ${activeRadius} cursor-pointer hover:opacity-95 transition-opacity`}
            >
              <span>{cartCfg.proceedButtonText || 'Proceed to Checkout'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onBackHome}
              style={{
                backgroundColor: activePalette.subtleBg,
                borderColor: activePalette.border,
                color: activePalette.text,
              }}
              className={`w-full h-10 inline-flex items-center justify-center gap-1.5 text-xs font-semibold border whitespace-nowrap ${activeRadius} cursor-pointer hover:opacity-85 transition-opacity`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{cartCfg.continueShoppingText || 'Continue Shopping'}</span>
            </button>
          </div>
        </div>
      </div>
    );

    return (
      <main
        style={{backgroundColor: activePalette.pageBg, color: activePalette.text}}
        className="w-full min-h-[65vh] px-3.5 sm:px-6 lg:px-10 min-[1501px]:px-14 py-8 lg:py-12"
      >
        <div className="w-full min-[1501px]:max-w-[1680px] min-[1501px]:mx-auto">
          <div
            style={{borderColor: activePalette.border}}
            className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b mb-8"
          >
            <div>
              <button
                type="button"
                onClick={onBackHome}
                style={{color: activePalette.muted}}
                className="inline-flex items-center gap-1.5 text-xs font-medium mb-2 cursor-pointer hover:opacity-80"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Storefront</span>
              </button>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold">
                {cartCfg.pageTitle || 'Shopping Cart'}
              </h1>
              {cartCfg.pageSubtitle && (
                <p style={{color: activePalette.muted}} className="text-sm mt-1">
                  {cartCfg.pageSubtitle}
                </p>
              )}
            </div>
            {cartCfg.showCurrencySwitcher && currencySwitcher}
          </div>

          {resolvedItems.length === 0 ? (
            <div
              style={cardSurface.style}
              className={`${cardSurface.className} ${activeRadius} p-12 text-center`}
            >
              <h2 className="font-display text-2xl font-semibold mb-2">
                {cartCfg.emptyTitle || 'Your shopping cart is currently empty'}
              </h2>
              <p style={{color: activePalette.muted}} className="text-sm mb-6">
                {cartCfg.emptySubtitle || 'Add items to proceed to checkout.'}
              </p>
              <button
                type="button"
                onClick={onBackHome}
                style={{backgroundColor: activePalette.accent, color: activePalette.accentText}}
                className={`px-6 py-3 text-sm font-semibold whitespace-nowrap ${activeRadius} cursor-pointer`}
              >
                {cartCfg.continueShoppingText || 'Continue Shopping'}
              </button>
            </div>
          ) : isBottomSummary ? (
            <div className="space-y-8">
              {itemsPanel}
              {summaryPanel}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {isLeftSummary ? (
                <>
                  {summaryPanel}
                  {itemsPanel}
                </>
              ) : (
                <>
                  {itemsPanel}
                  {summaryPanel}
                </>
              )}
            </div>
          )}
        </div>
      </main>
    );
  }

  // =========================================================================
  // DEDICATED CHECKOUT PAGE (/checkout)
  // =========================================================================
  const isTopSummary = checkoutTheme.summaryPosition === 'top';
  const isLeftSummary = checkoutTheme.summaryPosition === 'left';
  const showBillingFields =
    checkoutCfg.billingMode === 'always_separate' ||
    (checkoutCfg.billingMode === 'same_toggle' && !billingSame);

  const orderSummaryPanel = (
    <div
      className={
        isTopSummary
          ? 'w-full'
          : `lg:col-span-5 xl:col-span-4 ${checkoutCfg.showStickySummary ? 'lg:sticky lg:top-24' : ''}`
      }
    >
      <div
        style={cardSurface.style}
        className={`${cardSurface.className} ${activeRadius} ${padClass} space-y-4`}
      >
        <div
          style={{borderColor: activePalette.border}}
          className="flex items-center justify-between pb-3 border-b"
        >
          <h2 className="font-display text-2xl font-semibold">
            {checkoutCfg.summaryHeading || 'Order Summary'}
          </h2>
          {onGoToCart && (
            <button
              type="button"
              onClick={onGoToCart}
              style={{color: activePalette.accent}}
              className="text-xs font-semibold hover:underline cursor-pointer whitespace-nowrap"
            >
              Edit Cart
            </button>
          )}
        </div>

        <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
          {resolvedItems.map(({item, product, unitPrice, displayLabel, displayImage}) => (
            <div
              key={`${item.productId}-${item.variantId}-${item.customVariantLabel || ''}`}
              className="flex items-center gap-3"
            >
              <div
                style={{borderColor: activePalette.border, backgroundColor: activePalette.subtleBg}}
                className={`store-fit-frame w-14 h-14 border shrink-0 overflow-hidden ${activeRadius}`}
              >
                <ResilientImage
                  src={displayImage}
                  alt={product.name}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{product.name}</p>
                <p style={{color: activePalette.muted}} className="text-[11px] truncate">
                  {displayLabel} · Qty {item.quantity}
                </p>
              </div>
              <span className="text-sm font-bold tabular-nums shrink-0">
                {formatCurrency(unitPrice * item.quantity, currency, rates)}
              </span>
            </div>
          ))}

          {pairedOfferLines.map((row) => (
            <div
              key={row.key}
              style={{backgroundColor: activePalette.subtleBg, borderColor: activePalette.border}}
              className={`p-2.5 border ${activeRadius} flex items-center justify-between gap-2 text-xs`}
            >
              <span className="truncate font-medium">
                <Gift className="w-3.5 h-3.5 inline mr-1" style={{color: activePalette.accent}} />
                {row.offerProduct.name} ×{row.quantity}
              </span>
              <span
                style={{color: row.unlocked ? activePalette.success : activePalette.muted}}
                className="font-bold shrink-0"
              >
                {row.unlocked
                  ? row.display.isFree
                    ? 'FREE'
                    : formatCurrency(row.display.unitInr * row.quantity, currency, rates)
                  : 'Prepaid only'}
              </span>
            </div>
          ))}
        </div>

        {checkoutCfg.showCouponBox && renderCouponBox()}
        {renderTotalsBreakdown()}

        {errorMsg && (
          <div
            style={{
              backgroundColor: 'rgba(122,36,29,0.1)',
              borderColor: 'rgba(122,36,29,0.3)',
              color: activePalette.accent,
            }}
            className={`p-3 border ${activeRadius} text-xs font-medium`}
          >
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          form="dedicated-checkout-form"
          disabled={submitting}
          style={{backgroundColor: activePalette.accent, color: activePalette.accentText}}
          className={`w-full h-12 inline-flex items-center justify-center gap-2 text-sm font-semibold whitespace-nowrap ${activeRadius} disabled:opacity-60 cursor-pointer hover:opacity-95 transition-opacity`}
        >
          <Lock className="w-4 h-4" />
          <span>
            {submitting
              ? 'Confirming Order...'
              : isUpiDirectSelected
                ? upiStep === 1
                  ? 'Next → Enter UPI Transaction ID'
                  : `Complete BHIM UPI (${formatCurrency(finalTotal, currency, rates)})`
                : paymentMethod === 'prepaid'
                  ? `${checkoutCfg.placeOrderButtonText || 'Place Order'} · ${formatCurrency(finalTotal, currency, rates)}`
                  : `Place COD Order (${formatCurrency(finalTotal, currency, rates)})`}
          </span>
        </button>

        {checkoutCfg.showTrustBadges && (
          <div
            style={{color: activePalette.muted}}
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] pt-1"
          >
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" style={{color: activePalette.success}} />
              SSL Encrypted
            </span>
            <span className="inline-flex items-center gap-1">
              <Mail className="w-3.5 h-3.5" />
              Instant Invoice
            </span>
          </div>
        )}
      </div>
    </div>
  );

  const checkoutFormPanel = (
    <form
      id="dedicated-checkout-form"
      onSubmit={handleCheckoutSubmit}
      className={isTopSummary ? 'space-y-6' : 'lg:col-span-7 xl:col-span-8 space-y-6'}
    >
      {/* Shipping Address Section */}
      <div
        style={cardSurface.style}
        className={`${cardSurface.className} ${activeRadius} ${padClass} space-y-4`}
      >
        <div
          style={{borderColor: activePalette.border}}
          className="pb-3 border-b flex flex-wrap items-center justify-between gap-2"
        >
          <h2 className="font-display text-2xl font-semibold">
            {checkoutCfg.shippingHeading || 'Shipping Address'}
          </h2>
          <span style={{color: activePalette.muted}} className="text-xs">
            {customerUser
              ? `Signed in as ${customerUser.name}`
              : 'Guest Checkout enabled'}
          </span>
        </div>

        {checkoutCfg.showSavedAddresses && savedAddresses.length > 0 && (
          <div className="space-y-1.5">
            <p
              style={{color: activePalette.muted}}
              className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1"
            >
              <MapPin className="w-3.5 h-3.5" style={{color: activePalette.accent}} />
              Use Saved Address
            </p>
            <div className="flex flex-wrap gap-2">
              {savedAddresses.map((addr) => (
                <button
                  key={addr.id}
                  type="button"
                  onClick={() => applySavedAddress(addr)}
                  style={{
                    backgroundColor: activePalette.subtleBg,
                    borderColor: activePalette.border,
                    color: activePalette.text,
                  }}
                  className={`px-3 py-1.5 text-xs border ${activeRadius} text-left cursor-pointer`}
                >
                  <strong>{addr.label}</strong>: {addr.city} ({addr.pinCode})
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {enabledShippingFields.map((field) =>
            renderDynamicField(
              field,
              shippingValues[field.key] || '',
              (val) => setShippingField(field.key, val),
              activePalette,
              checkoutTheme.inputStyle,
              activeRadius,
              field.key === 'phone' || field.type === 'tel'
                ? phoneInlineError
                : field.key === 'email' || field.type === 'email'
                  ? emailInlineError
                  : undefined,
            ),
          )}
        </div>

        {/* Shipping Methods */}
        <div className="pt-2">
          <label className="block text-xs font-semibold uppercase tracking-wider mb-2 opacity-80">
            Shipping / Local Pickup Method
          </label>
          {availableShippingMethods.length > 0 ? (
            <div className="space-y-2">
              {availableShippingMethods.map((m) => {
                const isSelected = selectedShippingMethodId === m.id;
                const freeByOrder = Boolean(
                  m.freeOverAmount && m.freeOverAmount > 0 && subtotal >= m.freeOverAmount,
                );
                const effPrice = freeByOrder ? 0 : m.price;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelectedShippingMethodId(m.id);
                      setSelectedCarrier(m.type === 'local_pickup' ? 'local_pickup' : m.id);
                    }}
                    style={{
                      backgroundColor: isSelected ? activePalette.subtleBg : activePalette.surfaceBg,
                      borderColor: isSelected ? activePalette.accent : activePalette.border,
                      color: activePalette.text,
                    }}
                    className={`w-full p-3 border ${activeRadius} text-left transition-colors flex items-start justify-between gap-3 cursor-pointer`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold">{m.name}</span>
                        <span style={{color: activePalette.muted}} className="text-[10px] uppercase">
                          {m.region}
                        </span>
                      </div>
                      {m.estimatedDays && (
                        <p style={{color: activePalette.muted}} className="text-[11px] mt-0.5">
                          {m.estimatedDays}
                        </p>
                      )}
                      {m.type === 'local_pickup' && m.addressOrNote && (
                        <p style={{color: activePalette.success}} className="text-[11px] mt-0.5">
                          Pickup Counter: {m.addressOrNote}
                        </p>
                      )}
                    </div>
                    <span
                      style={{color: effPrice === 0 ? activePalette.success : activePalette.accent}}
                      className="text-xs font-bold tabular-nums shrink-0"
                    >
                      {effPrice === 0 ? 'FREE' : formatCurrency(effPrice, currency, rates)}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <select
              value={selectedCarrier}
              onChange={(e) => setSelectedCarrier(e.target.value)}
              style={{
                backgroundColor: activePalette.subtleBg,
                borderColor: activePalette.border,
                color: activePalette.text,
              }}
              className={`w-full px-3 py-2 text-xs border ${activeRadius}`}
            >
              <option value="standard">
                Zone Courier ({calcTotals?.shippingZoneName || 'Standard'})
              </option>
              <option value="express">Express Air Courier</option>
            </select>
          )}
        </div>

        {couriers.length > 0 && (
          <div
            style={{backgroundColor: activePalette.subtleBg, borderColor: activePalette.border}}
            className={`p-3 border ${activeRadius} text-xs space-y-1`}
          >
            <p className="font-semibold">Courier Estimate for {pinCode}:</p>
            <p style={{color: activePalette.success}} className="tabular-nums">
              {couriers[0].courierName}
              {couriers[0].recommended ? ' · Recommended' : ''} ·{' '}
              {couriers[0].rateInr === 0
                ? 'FREE'
                : formatCurrency(couriers[0].rateInr, currency, rates)}{' '}
              — Est. {couriers[0].etdDate}
            </p>
          </div>
        )}
      </div>

      {/* Billing Address Section (Same or Separate) */}
      {checkoutCfg.billingMode !== 'same_only' && (
        <div
          style={cardSurface.style}
          className={`${cardSurface.className} ${activeRadius} ${padClass} space-y-4`}
        >
          <div
            style={{borderColor: activePalette.border}}
            className="pb-3 border-b flex flex-wrap items-center justify-between gap-2"
          >
            <h2 className="font-display text-2xl font-semibold">
              {checkoutCfg.billingHeading || 'Billing Address'}
            </h2>
          </div>

          {checkoutCfg.billingMode === 'same_toggle' && (
            <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={billingSame}
                onChange={(e) => setBillingSame(e.target.checked)}
                className="w-4 h-4 accent-[#7A241D]"
              />
              <span>
                {checkoutCfg.billingSameCheckboxLabel ||
                  'Billing address is the same as shipping address'}
              </span>
            </label>
          )}

          {showBillingFields && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              {enabledBillingFields.map((field) =>
                renderDynamicField(
                  field,
                  billingValues[field.key] || '',
                  (val) => setBillingField(field.key, val),
                  activePalette,
                  checkoutTheme.inputStyle,
                  activeRadius,
                  field.key === 'phone' || field.type === 'tel'
                    ? billingPhoneInlineError
                    : field.key === 'email' || field.type === 'email'
                      ? billingEmailInlineError
                      : undefined,
                ),
              )}
            </div>
          )}
        </div>
      )}

      {/* Payment Section */}
      <div
        style={cardSurface.style}
        className={`${cardSurface.className} ${activeRadius} ${padClass} space-y-4`}
      >
        <div style={{borderColor: activePalette.border}} className="pb-3 border-b">
          <h2 className="font-display text-2xl font-semibold">
            {checkoutCfg.paymentHeading || 'Payment Method'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setPaymentMethod('prepaid')}
            style={{
              backgroundColor:
                paymentMethod === 'prepaid' ? activePalette.subtleBg : activePalette.surfaceBg,
              borderColor:
                paymentMethod === 'prepaid' ? activePalette.accent : activePalette.border,
              color: activePalette.text,
            }}
            className={`p-3.5 border ${activeRadius} text-left cursor-pointer`}
          >
            <div className="flex items-center gap-2 text-xs font-semibold">
              <CreditCard className="w-4 h-4" style={{color: activePalette.accent}} />
              <span>Prepaid Online</span>
            </div>
            <p style={{color: activePalette.success}} className="text-[11px] mt-1 font-medium">
              {hasPrepaidOnlyOffers
                ? 'Unlocks Paired Prepaid Offer'
                : 'Instant online confirmation'}
            </p>
          </button>

          {codEnabled && (
            <button
              type="button"
              onClick={() => setPaymentMethod('cod')}
              style={{
                backgroundColor:
                  paymentMethod === 'cod' ? activePalette.subtleBg : activePalette.surfaceBg,
                borderColor: paymentMethod === 'cod' ? activePalette.accent : activePalette.border,
                color: activePalette.text,
              }}
              className={`p-3.5 border ${activeRadius} text-left cursor-pointer`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Truck className="w-4 h-4" style={{color: activePalette.accent}} />
                <span>Cash on Delivery</span>
              </div>
              <p style={{color: activePalette.muted}} className="text-[11px] mt-1">
                Pay upon delivery
              </p>
            </button>
          )}
        </div>

        {paymentMethod === 'prepaid' && prepaidGateways.length > 0 && (
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                    style={{
                      backgroundColor: active ? activePalette.subtleBg : activePalette.surfaceBg,
                      borderColor: active ? activePalette.accent : activePalette.border,
                      color: activePalette.text,
                    }}
                    className={`p-3 border ${activeRadius} text-left cursor-pointer`}
                  >
                    <p className="text-xs font-semibold">{gw.name}</p>
                    <p style={{color: activePalette.muted}} className="text-[11px] truncate mt-0.5">
                      {gw.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>

            {isUpiDirectSelected && (
              <div
                style={{backgroundColor: activePalette.subtleBg, borderColor: activePalette.border}}
                className={`p-4 border ${activeRadius} space-y-3`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span
                    style={{color: activePalette.accent}}
                    className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
                  >
                    <QrCode className="w-4 h-4" />
                    BHIM UPI QR Payment · Step {upiStep} of 2
                  </span>
                  <span className="text-xs font-bold tabular-nums">
                    Pay {formatINR(finalTotal)}
                  </span>
                </div>

                {upiStep === 1 ? (
                  <div className="space-y-3 text-center">
                    <div
                      style={{borderColor: activePalette.border}}
                      className="w-48 h-48 mx-auto rounded-lg border bg-white p-2 flex items-center justify-center text-[#1F1A16]"
                    >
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
                    <div className="text-xs space-y-0.5">
                      {(upiMeta.payeeName || upiDirectConfig?.payeeName) && (
                        <p className="font-semibold">
                          Payee: {upiMeta.payeeName || upiDirectConfig?.payeeName}
                        </p>
                      )}
                      {(upiMeta.upiId || upiDirectConfig?.upiId) && (
                        <p className="font-mono-tabular">
                          UPI ID: {upiMeta.upiId || upiDirectConfig?.upiId}
                        </p>
                      )}
                      {upiDirectConfig?.instructions && (
                        <p style={{color: activePalette.muted}} className="text-[11px]">
                          {upiDirectConfig.instructions}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      {upiQrDataUrl && (
                        <a
                          href={upiQrDataUrl}
                          download={`bhim-upi-qr-${Math.round(finalTotal)}.png`}
                          style={{
                            backgroundColor: activePalette.surfaceBg,
                            borderColor: activePalette.border,
                            color: activePalette.text,
                          }}
                          className={`no-theme-link inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border ${activeRadius}`}
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download QR</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setUpiStep(2)}
                        style={{backgroundColor: activePalette.accent, color: activePalette.accentText}}
                        className={`px-4 py-2 text-xs font-semibold ${activeRadius} cursor-pointer`}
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
                        style={{color: activePalette.accent}}
                        className="text-xs font-semibold hover:underline cursor-pointer"
                      >
                        ← Back to QR Code
                      </button>
                      <span style={{color: activePalette.muted}} className="text-[11px]">
                        Payment verified within 24 hrs
                      </span>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1.5">
                        Which UPI App did you pay via? *
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {['Paytm', 'Google Pay', 'PhonePe', 'BHIM UPI', 'PayUmoney', 'Amazon Pay', 'Other'].map(
                          (app) => (
                            <button
                              key={app}
                              type="button"
                              onClick={() => setUpiAppUsed(app)}
                              style={
                                upiAppUsed === app
                                  ? {
                                      backgroundColor: activePalette.accent,
                                      borderColor: activePalette.accent,
                                      color: activePalette.accentText,
                                    }
                                  : {
                                      backgroundColor: activePalette.surfaceBg,
                                      borderColor: activePalette.border,
                                      color: activePalette.text,
                                    }
                              }
                              className={`px-2.5 py-1.5 text-xs font-semibold border ${activeRadius} cursor-pointer`}
                            >
                              {app}
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        UPI Transaction ID / UTR Reference Number *
                      </label>
                      <input
                        required={isUpiDirectSelected && upiStep === 2}
                        type="text"
                        value={upiTransactionId}
                        onChange={(e) => setUpiTransactionId(e.target.value)}
                        placeholder="e.g., 432910847512 or UTR reference"
                        style={{
                          backgroundColor: activePalette.surfaceBg,
                          borderColor: activePalette.border,
                          color: activePalette.text,
                        }}
                        className={`w-full px-3 py-2 text-sm font-mono-tabular border ${activeRadius}`}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Optional Order Notes */}
      {checkoutCfg.showOrderNotes && (
        <div
          style={cardSurface.style}
          className={`${cardSurface.className} ${activeRadius} ${padClass}`}
        >
          <label className="block text-xs font-semibold mb-1.5">
            {checkoutCfg.orderNotesLabel || 'Order notes (Optional)'}
          </label>
          <textarea
            rows={2}
            value={gotraNote}
            onChange={(e) => setGotraNote(e.target.value)}
            placeholder={
              checkoutCfg.orderNotesPlaceholder ||
              'e.g., Delivery instructions, gift message, or special requirement'
            }
            style={{
              backgroundColor: activePalette.subtleBg,
              borderColor: activePalette.border,
              color: activePalette.text,
            }}
            className={`w-full px-3 py-2 text-sm border ${activeRadius}`}
          />
        </div>
      )}
    </form>
  );

  return (
    <main
      style={{backgroundColor: activePalette.pageBg, color: activePalette.text}}
      className="w-full min-h-[65vh] px-3.5 sm:px-6 lg:px-10 min-[1501px]:px-14 py-8 lg:py-12"
    >
      <div className="w-full min-[1501px]:max-w-[1680px] min-[1501px]:mx-auto">
        <div
          style={{borderColor: activePalette.border}}
          className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b mb-8"
        >
          <div>
            <button
              type="button"
              onClick={() => (onGoToCart ? onGoToCart() : onBackHome())}
              style={{color: activePalette.muted}}
              className="inline-flex items-center gap-1.5 text-xs font-medium mb-2 cursor-pointer hover:opacity-80"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{checkoutCfg.backToCartText || 'Back to Cart'}</span>
            </button>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold">
              {checkoutCfg.pageTitle || 'Secure Checkout'}
            </h1>
            {checkoutCfg.pageSubtitle && (
              <p style={{color: activePalette.muted}} className="text-sm mt-1">
                {checkoutCfg.pageSubtitle}
              </p>
            )}
          </div>
          {checkoutCfg.showCurrencySwitcher && currencySwitcher}
        </div>

        {resolvedItems.length === 0 ? (
          <div
            style={cardSurface.style}
            className={`${cardSurface.className} ${activeRadius} p-12 text-center`}
          >
            <h2 className="font-display text-2xl font-semibold mb-2">
              Your cart is empty
            </h2>
            <p style={{color: activePalette.muted}} className="text-sm mb-6">
              Please add items to your cart before proceeding to checkout.
            </p>
            <button
              type="button"
              onClick={onBackHome}
              style={{backgroundColor: activePalette.accent, color: activePalette.accentText}}
              className={`px-6 py-3 text-sm font-semibold whitespace-nowrap ${activeRadius} cursor-pointer`}
            >
              Continue Shopping
            </button>
          </div>
        ) : isTopSummary ? (
          <div className="max-w-3xl mx-auto space-y-6">
            {orderSummaryPanel}
            {checkoutFormPanel}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {isLeftSummary ? (
              <>
                {orderSummaryPanel}
                {checkoutFormPanel}
              </>
            ) : (
              <>
                {checkoutFormPanel}
                {orderSummaryPanel}
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
