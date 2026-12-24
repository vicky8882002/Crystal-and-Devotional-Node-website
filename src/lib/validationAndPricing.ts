import {
  DEFAULT_CURRENCY_CONFIG,
  getTaxModeMeta,
  resolveProductOfferPriceInr,
  type CartItem,
  type Coupon,
  type CurrencyCode,
  type OrderLineItem,
  type PaymentMethod,
  type Product,
  type ShippingClassRule,
  type ShippingMethodOption,
  type ShippingZone,
  type TaxMode,
  type TaxSettingsConfig,
} from './storeTypes.ts';

export interface PhoneValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

/**
 * Keeps only digits (0-9) and an optional single '+' strictly at the start for country code.
 */
export function sanitizePhoneInput(raw: string): string {
  const str = String(raw || '');
  const hasLeadingPlus = str.trimStart().startsWith('+');
  const digitsOnly = str.replace(/\D/g, '').slice(0, 15);
  return hasLeadingPlus ? `+${digitsOnly}` : digitsOnly;
}

export interface EmailValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

/**
 * Validates that an email address contains '@' and follows a valid domain format.
 */
export function validateEmailFormat(raw: string, required = true): EmailValidationResult {
  const normalized = String(raw || '').trim().toLowerCase();
  if (!normalized) {
    return required
      ? {valid: false, normalized: '', error: 'Email address is required (e.g. name@example.com).'}
      : {valid: true, normalized: ''};
  }
  if (!normalized.includes('@')) {
    return {
      valid: false,
      normalized,
      error: "Email address must include '@' (e.g. name@example.com).",
    };
  }
  const parts = normalized.split('@');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return {
      valid: false,
      normalized,
      error: 'Please enter a valid email address (e.g. name@example.com).',
    };
  }
  if (
    normalized.includes('..') ||
    !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(normalized)
  ) {
    return {
      valid: false,
      normalized,
      error: 'Invalid email format. Enter a complete email like name@example.com.',
    };
  }
  return {valid: true, normalized};
}

/**
 * Validates customer mobile numbers against spam, fake, sequential, or repetitive cheat inputs.
 * Only digits are allowed, with an optional '+' strictly at the start for country code.
 */
export function validateAntiSpamPhone(rawInput: string, country = 'India'): PhoneValidationResult {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) {
    return {valid: false, normalized: '', error: 'Mobile number is required.'};
  }

  if (!/^\+?\d+$/.test(trimmed)) {
    return {
      valid: false,
      normalized: sanitizePhoneInput(trimmed),
      error: "Only numbers are allowed, with optional '+' only at the start for country code.",
    };
  }

  let digits = trimmed.startsWith('+') ? trimmed.slice(1) : trimmed;
  const isIndia = !country || country.trim().toLowerCase() === 'india' || country.trim().toUpperCase() === 'IN';

  // Normalize leading country code for India (+91 / 91 / 0)
  if (isIndia) {
    if (digits.startsWith('91') && digits.length === 12) {
      digits = digits.slice(2);
    } else if (digits.startsWith('0') && digits.length === 11) {
      digits = digits.slice(1);
    }
  }

  if (!/^\d+$/.test(digits)) {
    return {valid: false, normalized: digits, error: 'Phone number must contain only digits.'};
  }

  if (digits.length < 10) {
    return {
      valid: false,
      normalized: digits,
      error: 'Mobile number cannot be less than 10 digits.',
    };
  }

  if (isIndia && digits.length !== 10) {
    return {
      valid: false,
      normalized: digits,
      error: 'Enter a valid 10-digit Indian mobile number.',
    };
  }

  if (digits.length > 15) {
    return {valid: false, normalized: digits, error: 'Mobile number is too long (max 15 digits).'};
  }

  // Check last 10 digits for anti-spam patterns
  const core = digits.slice(-10);

  // 1. All identical digits (e.g., 0000000000, 9999999999)
  if (/^(\d)\1{9}$/.test(core)) {
    return {
      valid: false,
      normalized: digits,
      error: 'Fake/repeated digits like 9999999999 are not allowed.',
    };
  }

  // 2. Low digit entropy (<= 2 unique digits or any single digit appears 7+ times)
  const counts: Record<string, number> = {};
  for (const ch of core) {
    counts[ch] = (counts[ch] || 0) + 1;
  }
  const uniqueCount = Object.keys(counts).length;
  const maxFreq = Math.max(...Object.values(counts));
  if (uniqueCount <= 2 || maxFreq >= 7) {
    return {
      valid: false,
      normalized: digits,
      error: 'Please enter a genuine mobile number without repeated digits.',
    };
  }

  // 3. Repeating 2-digit, 3-digit, or 5-digit blocks (e.g., 1212121212, 1231231231, 1234512345)
  if (
    /^(\d{2})\1{4}$/.test(core) ||
    /^(\d{5})\1$/.test(core) ||
    core.slice(0, 6) === core.slice(3, 9)
  ) {
    return {
      valid: false,
      normalized: digits,
      error: 'Repeating pattern mobile numbers (like 1212121212 or 1234512345) are blocked.',
    };
  }

  // 4. Sequential ascending/descending patterns (1234567890, 0123456789, 9876543210, 8765432109, or >=6 consecutive steps)
  const asc = '01234567890123456789';
  const desc = '98765432109876543210';
  for (let i = 0; i <= core.length - 6; i++) {
    const chunk = core.slice(i, i + 6);
    if (asc.includes(chunk) || desc.includes(chunk)) {
      return {
        valid: false,
        normalized: digits,
        error: 'Sequential test numbers like 1234567890 or 9876543210 are not permitted.',
      };
    }
  }

  // 5. Known dummy prefixes / Indian mobile series (6, 7, 8, 9)
  if (isIndia && !/^[6-9]\d{9}$/.test(core)) {
    return {
      valid: false,
      normalized: digits,
      error: 'Indian mobile numbers must start with 6, 7, 8, or 9.',
    };
  }

  return {valid: true, normalized: isIndia ? core : digits};
}

export interface PricingCalculationInput {
  items: CartItem[];
  products: Product[];
  coupon?: Coupon | null;
  customerPriorOrderCount?: number;
  shippingZones: ShippingZone[];
  shippingClasses: ShippingClassRule[];
  shippingMethods?: ShippingMethodOption[];
  taxConfig: TaxSettingsConfig;
  destinationCountry?: string;
  destinationState?: string;
  destinationPin?: string;
  selectedCarrier?: string;
  selectedShippingMethodId?: string;
  customShippingFeeOverride?: number;
  isManualPriceOverride?: boolean;
  displayCurrency?: CurrencyCode;
  currencyRates?: Record<CurrencyCode, number>;
  paymentMethod?: PaymentMethod;
}

export interface PricingCalculationOutput {
  lineItems: OrderLineItem[];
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
}

export function matchShippingZone(
  zones: ShippingZone[],
  country = 'India',
  state = '',
  pinCode = '',
): ShippingZone | null {
  const active = zones.filter((z) => z.enabled !== false);
  const cNorm = country.trim().toLowerCase();
  const sNorm = state.trim().toLowerCase();
  const pNorm = pinCode.trim();

  // Highest specificity: PIN prefix match -> State match -> Country match -> Fallback All
  for (const z of active) {
    if (pNorm && z.pinPrefixes.some((p) => p && pNorm.startsWith(p.trim()))) {
      return z;
    }
  }
  for (const z of active) {
    if (sNorm && z.states.some((s) => s && s.trim().toLowerCase() === sNorm)) {
      return z;
    }
  }
  for (const z of active) {
    if (cNorm && z.countries.some((c) => c && (c.trim().toLowerCase() === cNorm || c.trim() === '*'))) {
      return z;
    }
  }
  return active[0] || null;
}

export function resolveTaxRatePercent(
  taxClassSlug: string | undefined,
  taxConfig: TaxSettingsConfig,
  country = 'India',
  state = '',
): number {
  if (!taxConfig.automationEnabled) return 0;
  const slug = (taxClassSlug || 'standard').toLowerCase();
  const cNorm = country.trim().toLowerCase();
  const sNorm = state.trim().toLowerCase();

  // Match state-specific rule first
  const stateMatch = taxConfig.classes.find(
    (r) =>
      r.slug.toLowerCase() === slug &&
      r.state &&
      r.state.trim().toLowerCase() === sNorm &&
      (!r.country || r.country.trim().toLowerCase() === cNorm),
  );
  if (stateMatch) return Math.max(0, stateMatch.ratePercent);

  const countryMatch = taxConfig.classes.find(
    (r) =>
      r.slug.toLowerCase() === slug &&
      !r.state &&
      r.country &&
      r.country.trim().toLowerCase() === cNorm,
  );
  if (countryMatch) return Math.max(0, countryMatch.ratePercent);

  const fallback = taxConfig.classes.find((r) => r.slug.toLowerCase() === slug);
  return fallback ? Math.max(0, fallback.ratePercent) : 0;
}

export function calculateCartTotals(input: PricingCalculationInput): PricingCalculationOutput {
  const {
    items,
    products,
    coupon,
    shippingZones,
    shippingClasses,
    shippingMethods = [],
    taxConfig,
    destinationCountry = 'India',
    destinationState = '',
    destinationPin = '',
    selectedCarrier = '',
    selectedShippingMethodId = '',
    customShippingFeeOverride,
    displayCurrency = 'INR',
    currencyRates = DEFAULT_CURRENCY_CONFIG.rates,
    paymentMethod = 'prepaid',
  } = input;

  let subtotal = 0;
  let savings = 0;
  let totalWeightKg = 0;
  let shippingClassSurcharge = 0;
  let virtualOrDownloadableOnly = true;

  const resolvedLines: Array<{
    line: OrderLineItem;
    product: Product;
    taxRate: number;
    taxMode: TaxMode;
  }> = [];

  for (const cartItem of items) {
    const product = products.find((p) => p.id === cartItem.productId);
    if (!product) continue;
    const qty = Math.max(1, Math.floor(cartItem.quantity));
    const selOpts = cartItem.selectedOptions || {};
    const optEntries = Object.entries(selOpts).filter(([, v]) => Boolean(v));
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
      product.variants.find((v) => v.id === cartItem.variantId) ||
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
    const baseRegular = Math.max(1, product.regularPrice + effectiveDelta);
    const unitPrice = Math.max(1, product.salePrice + effectiveDelta);
    const lineTotal = unitPrice * qty;

    subtotal += lineTotal;
    if (baseRegular > unitPrice) {
      savings += (baseRegular - unitPrice) * qty;
    }

    const pType = product.productType || 'simple';
    if (pType !== 'virtual' && pType !== 'downloadable') {
      virtualOrDownloadableOnly = false;
      const weight = (variant?.weightKg ?? product.weightKg ?? 0.35) * qty;
      totalWeightKg += weight;
      if (product.shippingClass) {
        const cls = shippingClasses.find(
          (c) => c.slug.toLowerCase() === product.shippingClass!.toLowerCase(),
        );
        if (cls) shippingClassSurcharge += cls.surcharge * qty;
      }
    }

    const rate = resolveTaxRatePercent(
      product.taxClass,
      taxConfig,
      taxConfig.calculateBasedOn === 'shop' ? taxConfig.shopCountry : destinationCountry,
      taxConfig.calculateBasedOn === 'shop' ? taxConfig.shopState : destinationState,
    );
    const mode: TaxMode = product.taxMode || taxConfig.defaultTaxMode || 'inclusive';
    const resolvedVariantLabel =
      cartItem.customVariantLabel ||
      (optEntries.length > 0
        ? optEntries.map(([k, v]) => `${k}: ${v}`).join(' · ')
        : variant?.label || 'Standard');

    resolvedLines.push({
      product,
      taxRate: rate,
      taxMode: mode,
      line: {
        productId: product.id,
        productName: product.name,
        sku: variant?.sku || product.sku,
        variantLabel: resolvedVariantLabel,
        unitPrice,
        quantity: qty,
        lineTotal,
        taxRatePercent: rate,
        taxMode: mode,
        imageUrl: termImageUrl || variant?.imageUrl || product.imageUrl,
        digitalFileUrl: product.digitalFileUrl,
      },
    });

    // Paired product offers (free gift or discounted offer product in active currency)
    if (Array.isArray(product.productOffers) && product.productOffers.length > 0) {
      for (const offer of product.productOffers) {
        if (offer.prepaidOnly && paymentMethod !== 'prepaid') continue;
        const offerProd = products.find((p) => p.id === offer.offerProductId);
        if (!offerProd) continue;
        const offerUnitPrice = resolveProductOfferPriceInr(
          offer,
          offerProd,
          displayCurrency,
          currencyRates,
        );
        const offerLineTotal = Math.round(offerUnitPrice * qty * 100) / 100;
        subtotal += offerLineTotal;
        if (offerProd.salePrice > offerUnitPrice) {
          savings += (offerProd.salePrice - offerUnitPrice) * qty;
        }
        const oRate = resolveTaxRatePercent(
          offerProd.taxClass,
          taxConfig,
          taxConfig.calculateBasedOn === 'shop' ? taxConfig.shopCountry : destinationCountry,
          taxConfig.calculateBasedOn === 'shop' ? taxConfig.shopState : destinationState,
        );
        const oMode: TaxMode = offerProd.taxMode || taxConfig.defaultTaxMode || 'inclusive';
        resolvedLines.push({
          product: offerProd,
          taxRate: oRate,
          taxMode: oMode,
          line: {
            productId: offerProd.id,
            productName: offerProd.name,
            sku: offerProd.sku,
            variantLabel: offer.isFree
              ? `Free Offer with ${product.name}`
              : `${offer.label || 'Paired Offer'} with ${product.name}`,
            unitPrice: offerUnitPrice,
            quantity: qty,
            lineTotal: offerLineTotal,
            taxRatePercent: oRate,
            taxMode: oMode,
            imageUrl: offerProd.imageUrl,
            isFreeGift: Boolean(offer.isFree),
            digitalFileUrl: offerProd.digitalFileUrl,
          },
        });
      }
    }
  }

  // Coupon discount calculation
  let couponDiscount = 0;
  let freeShippingByCoupon = false;
  if (coupon && coupon.enabled && subtotal >= (coupon.minSpend || 0)) {
    freeShippingByCoupon = Boolean(coupon.freeShipping);
    if (coupon.discountType === 'percentage') {
      couponDiscount = Math.round((subtotal * Math.min(100, Math.max(0, coupon.amount))) / 100);
    } else if (coupon.discountType === 'fixed_cart') {
      couponDiscount = Math.min(subtotal, Math.max(0, Math.round(coupon.amount)));
    } else if (coupon.discountType === 'fixed_product') {
      for (const entry of resolvedLines) {
        if (
          coupon.applicableProductIds.length === 0 ||
          coupon.applicableProductIds.includes(entry.product.id)
        ) {
          couponDiscount += Math.min(entry.line.lineTotal, coupon.amount * entry.line.quantity);
        }
      }
      couponDiscount = Math.min(subtotal, Math.round(couponDiscount));
    }
  }

  // Shipping fee calculation: check configured ShippingMethodOption first, else zone rules
  const zone = matchShippingZone(shippingZones, destinationCountry, destinationState, destinationPin);
  let shippingFee = 0;
  let shippingZoneName = zone?.name || 'Fast & Secure National Standard';
  let resolvedMethodId: string | undefined;
  let resolvedMethodName: string | undefined;

  const lookupMethodKey = (selectedShippingMethodId || selectedCarrier || '').trim();
  const matchedMethod = lookupMethodKey
    ? shippingMethods.find((m) => m.enabled !== false && m.id === lookupMethodKey)
    : undefined;

  const netAfterCoupon = Math.max(0, subtotal - couponDiscount);

  if (typeof customShippingFeeOverride === 'number' && Number.isFinite(customShippingFeeOverride)) {
    shippingFee = Math.max(0, Math.round(customShippingFeeOverride));
    resolvedMethodId = matchedMethod?.id;
    resolvedMethodName = matchedMethod?.name || 'Custom Shipping Rate';
    shippingZoneName = resolvedMethodName;
  } else if (matchedMethod) {
    resolvedMethodId = matchedMethod.id;
    resolvedMethodName = matchedMethod.name;
    shippingZoneName = matchedMethod.name;
    if (matchedMethod.type === 'local_pickup') {
      shippingFee = Math.max(0, Math.round(matchedMethod.price || 0));
    } else if (virtualOrDownloadableOnly || freeShippingByCoupon) {
      shippingFee = 0;
    } else if (
      matchedMethod.freeOverAmount &&
      matchedMethod.freeOverAmount > 0 &&
      netAfterCoupon >= matchedMethod.freeOverAmount
    ) {
      shippingFee = 0;
    } else {
      shippingFee = Math.round((matchedMethod.price || 0) + shippingClassSurcharge);
    }
  } else if (selectedCarrier === 'local_pickup') {
    shippingFee = 0;
    shippingZoneName = 'Local Temple Sanctum Pickup (Free)';
    resolvedMethodId = 'local_pickup';
    resolvedMethodName = shippingZoneName;
  } else if (virtualOrDownloadableOnly || freeShippingByCoupon) {
    shippingFee = 0;
  } else if (zone) {
    if (zone.freeShippingThreshold > 0 && netAfterCoupon >= zone.freeShippingThreshold) {
      shippingFee = 0;
    } else {
      shippingFee = Math.round(
        (zone.flatRate || 0) +
          (zone.perKgRate || 0) * Math.max(0, totalWeightKg) +
          shippingClassSurcharge,
      );
    }
  }

  // Tax calculation across all 12 global & India GST product tax/discount/shipping modes
  let exclusiveTaxAdded = 0;
  let totalTaxRecorded = 0;
  const modesPresent = new Set<string>();
  const postDiscountSubtotal = Math.max(0, subtotal - couponDiscount);

  // First pass: allocate coupon discount across lines so shipping can follow post-discount share
  const lineAllocations = resolvedLines.map((entry) => {
    const sharePre = subtotal > 0 ? entry.line.lineTotal / subtotal : 0;
    const allocatedDiscount = couponDiscount * sharePre;
    const discountedProduct = Math.max(0, entry.line.lineTotal - allocatedDiscount);
    return {entry, sharePre, allocatedDiscount, discountedProduct};
  });

  for (const alloc of lineAllocations) {
    const {entry, sharePre, allocatedDiscount, discountedProduct} = alloc;
    const {line, taxRate, taxMode} = entry;

    if (taxMode === 'zero_rated_export') {
      line.taxAmount = 0;
      modesPresent.add('Zero-Rated Export (0%)');
      continue;
    }

    if (taxRate <= 0 || subtotal <= 0) {
      line.taxAmount = 0;
      continue;
    }

    // Allocate shipping proportional to post-discount value (matches India GST / EU / UK mixed carts)
    const sharePost =
      postDiscountSubtotal > 0 ? discountedProduct / postDiscountSubtotal : sharePre;
    const allocatedShipping = shippingFee * sharePost;
    const modeMeta = getTaxModeMeta(taxMode);

    if (taxMode === 'inclusive_product_excl_shipping') {
      const prodTax =
        Math.round((discountedProduct - discountedProduct / (1 + taxRate / 100)) * 100) / 100;
      const shipTax = Math.round(((allocatedShipping * taxRate) / 100) * 100) / 100;
      line.taxAmount = Math.round((prodTax + shipTax) * 100) / 100;
      totalTaxRecorded += line.taxAmount;
      exclusiveTaxAdded += shipTax;
      modesPresent.add(`Incl. ${taxRate}% Prod + Excl. ${taxRate}% Ship`);
      continue;
    }

    let taxableAmount = line.lineTotal;
    switch (taxMode) {
      case 'inclusive':
      case 'exclusive':
      case 'inclusive_discount_after_tax':
      case 'exclusive_discount_after_tax':
        taxableAmount = line.lineTotal;
        break;
      case 'inclusive_after_coupon':
      case 'exclusive_after_coupon':
        taxableAmount = discountedProduct;
        break;
      case 'inclusive_after_shipping':
      case 'exclusive_after_shipping':
        // India GST Sec 15(3)(a) & 15(2)(c) composite supply: discount before tax, shipping added after discount
        taxableAmount = Math.max(0, discountedProduct + allocatedShipping);
        break;
      case 'inclusive_shipping_discount_after_tax':
      case 'exclusive_shipping_discount_after_tax':
        // Full pre-discount product + shipping taxed before post-tax rebate/credit note
        taxableAmount = Math.max(0, line.lineTotal + shippingFee * sharePre);
        break;
      default:
        taxableAmount = Math.max(0, line.lineTotal - allocatedDiscount * 0);
        break;
    }

    const isInclusive = taxMode.startsWith('inclusive');
    if (isInclusive) {
      const extracted =
        Math.round((taxableAmount - taxableAmount / (1 + taxRate / 100)) * 100) / 100;
      line.taxAmount = extracted;
      totalTaxRecorded += extracted;
      modesPresent.add(`Incl. ${taxRate}% · ${modeMeta.shortLabel.replace(/^Incl\.(\s*·)?\s*/i, '')}`);
    } else {
      const added = Math.round(((taxableAmount * taxRate) / 100) * 100) / 100;
      line.taxAmount = added;
      totalTaxRecorded += added;
      exclusiveTaxAdded += added;
      modesPresent.add(`Excl. +${taxRate}% · ${modeMeta.shortLabel.replace(/^Excl\.(\s*·)?\s*/i, '')}`);
    }
  }

  const taxAmount = Math.round(totalTaxRecorded);
  const totalAmount = Math.max(
    0,
    Math.round(subtotal - couponDiscount + shippingFee + exclusiveTaxAdded),
  );

  return {
    lineItems: resolvedLines.map((e) => e.line),
    subtotal: Math.round(subtotal),
    savings: Math.round(savings),
    couponDiscount: Math.round(couponDiscount),
    freeShippingByCoupon,
    shippingFee: Math.round(shippingFee),
    shippingZoneName,
    shippingMethodId: resolvedMethodId,
    shippingMethodName: resolvedMethodName,
    taxAmount,
    taxBreakdownLabel:
      modesPresent.size > 0
        ? Array.from(modesPresent).join(' · ')
        : taxConfig.automationEnabled
          ? 'Zero Tax / Exempt'
          : 'Tax Automation Off',
    totalAmount,
    totalWeightKg: Math.round(totalWeightKg * 100) / 100,
  };
}

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
}

// 65+ Global & Indian Localization Languages
export const LOCALIZATION_LANGUAGES: LanguageOption[] = [
  {code: 'en', name: 'English', nativeName: 'English'},
  {code: 'hi', name: 'Hindi', nativeName: 'हिन्दी'},
  {code: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्'},
  {code: 'ta', name: 'Tamil', nativeName: 'தமிழ்'},
  {code: 'te', name: 'Telugu', nativeName: 'తెలుగు'},
  {code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ'},
  {code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം'},
  {code: 'mr', name: 'Marathi', nativeName: 'मराठी'},
  {code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી'},
  {code: 'bn', name: 'Bengali', nativeName: 'বাংলা'},
  {code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ'},
  {code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ'},
  {code: 'as', name: 'Assamese', nativeName: 'অসমীয়া'},
  {code: 'ne', name: 'Nepali', nativeName: 'नेपाली'},
  {code: 'ur', name: 'Urdu', nativeName: 'اردو'},
  {code: 'es', name: 'Spanish', nativeName: 'Español'},
  {code: 'fr', name: 'French', nativeName: 'Français'},
  {code: 'de', name: 'German', nativeName: 'Deutsch'},
  {code: 'it', name: 'Italian', nativeName: 'Italiano'},
  {code: 'pt', name: 'Portuguese', nativeName: 'Português'},
  {code: 'nl', name: 'Dutch', nativeName: 'Nederlands'},
  {code: 'ru', name: 'Russian', nativeName: 'Русский'},
  {code: 'ja', name: 'Japanese', nativeName: '日本語'},
  {code: 'ko', name: 'Korean', nativeName: '한국어'},
  {code: 'zh', name: 'Chinese (Simplified)', nativeName: '简体中文'},
  {code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '繁體中文'},
  {code: 'ar', name: 'Arabic', nativeName: 'العربية'},
  {code: 'tr', name: 'Turkish', nativeName: 'Türkçe'},
  {code: 'th', name: 'Thai', nativeName: 'ไทย'},
  {code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt'},
  {code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia'},
  {code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu'},
  {code: 'pl', name: 'Polish', nativeName: 'Polski'},
  {code: 'uk', name: 'Ukrainian', nativeName: 'Українська'},
  {code: 'sv', name: 'Swedish', nativeName: 'Svenska'},
  {code: 'no', name: 'Norwegian', nativeName: 'Norsk'},
  {code: 'da', name: 'Danish', nativeName: 'Dansk'},
  {code: 'fi', name: 'Finnish', nativeName: 'Suomi'},
  {code: 'el', name: 'Greek', nativeName: 'Ελληνικά'},
  {code: 'he', name: 'Hebrew', nativeName: 'עברית'},
  {code: 'cs', name: 'Czech', nativeName: 'Čeština'},
  {code: 'hu', name: 'Hungarian', nativeName: 'Magyar'},
  {code: 'ro', name: 'Romanian', nativeName: 'Română'},
  {code: 'bg', name: 'Bulgarian', nativeName: 'Български'},
  {code: 'hr', name: 'Croatian', nativeName: 'Hrvatski'},
  {code: 'sk', name: 'Slovak', nativeName: 'Slovenčina'},
  {code: 'sl', name: 'Slovenian', nativeName: 'Slovenščina'},
  {code: 'sr', name: 'Serbian', nativeName: 'Српски'},
  {code: 'lt', name: 'Lithuanian', nativeName: 'Lietuvių'},
  {code: 'lv', name: 'Latvian', nativeName: 'Latviešu'},
  {code: 'et', name: 'Estonian', nativeName: 'Eesti'},
  {code: 'fa', name: 'Persian', nativeName: 'فارسی'},
  {code: 'sw', name: 'Swahili', nativeName: 'Kiswahili'},
  {code: 'af', name: 'Afrikaans', nativeName: 'Afrikaans'},
  {code: 'fil', name: 'Filipino', nativeName: 'Filipino'},
  {code: 'si', name: 'Sinhala', nativeName: 'සිංහල'},
  {code: 'my', name: 'Burmese', nativeName: 'မြန်မာ'},
  {code: 'km', name: 'Khmer', nativeName: 'ខ្មែរ'},
  {code: 'lo', name: 'Lao', nativeName: 'ລາວ'},
  {code: 'mn', name: 'Mongolian', nativeName: 'Монгол'},
  {code: 'ka', name: 'Georgian', nativeName: 'ქართული'},
  {code: 'hy', name: 'Armenian', nativeName: 'Հայերեն'},
  {code: 'az', name: 'Azerbaijani', nativeName: 'Azərbaycan'},
  {code: 'kk', name: 'Kazakh', nativeName: 'Қазақ'},
  {code: 'uz', name: 'Uzbek', nativeName: 'Oʻzbek'},
  {code: 'is', name: 'Icelandic', nativeName: 'Íslenska'},
  {code: 'ga', name: 'Irish', nativeName: 'Gaeilge'},
  {code: 'cy', name: 'Welsh', nativeName: 'Cymraeg'},
];

export const UI_TRANSLATIONS: Record<string, Record<string, string>> = {
  en: {
    search: 'Search',
    cart: 'Bag',
    addToCart: 'Add to Cart',
    buyNow: 'Buy Now',
    trackOrder: 'Track Order',
    signIn: 'Sign In',
    home: 'Home',
    explore: 'Explore Sacred Offerings',
  },
  hi: {
    search: 'खोजें',
    cart: 'बैग',
    addToCart: 'कार्ट में जोड़ें',
    buyNow: 'अभी खरीदें',
    trackOrder: 'ऑर्डर ट्रैक करें',
    signIn: 'साइन इन',
    home: 'होम',
    explore: 'पवित्र संग्रह देखें',
  },
  sa: {
    search: 'अन्वेषणम्',
    cart: 'स्यूतः',
    addToCart: 'स्यूते योजयतु',
    buyNow: 'अधुना क्रीणातु',
    trackOrder: 'आदेशं पश्यतु',
    signIn: 'प्रवेशः',
    home: 'गृहम्',
    explore: 'पवित्रसंग्रहः',
  },
  ta: {
    search: 'தேடு',
    cart: 'பை',
    addToCart: 'கார்ட்டில் சேர்',
    buyNow: 'இப்போதே வாங்கு',
    trackOrder: 'ஆர்டர் நிலை',
    signIn: 'உள்நுழை',
    home: 'முகப்பு',
    explore: 'புனித பொருட்கள்',
  },
  te: {
    search: 'వెతకండి',
    cart: 'సంచి',
    addToCart: 'కార్ట్‌లో చేర్చు',
    buyNow: 'ఇప్పుడే కొనండి',
    trackOrder: 'ఆర్డర్ ట్రాక్',
    signIn: 'సైన్ ఇన్',
    home: 'హోమ్',
    explore: 'పవిత్ర వస్తువులు',
  },
  es: {
    search: 'Buscar',
    cart: 'Bolsa',
    addToCart: 'Añadir al carrito',
    buyNow: 'Comprar ahora',
    trackOrder: 'Rastrear pedido',
    signIn: 'Iniciar sesión',
    home: 'Inicio',
    explore: 'Explorar ofrendas',
  },
  fr: {
    search: 'Rechercher',
    cart: 'Panier',
    addToCart: 'Ajouter au panier',
    buyNow: 'Acheter maintenant',
    trackOrder: 'Suivre la commande',
    signIn: 'Connexion',
    home: 'Accueil',
    explore: 'Explorer la collection',
  },
  de: {
    search: 'Suchen',
    cart: 'Tasche',
    addToCart: 'In den Warenkorb',
    buyNow: 'Jetzt kaufen',
    trackOrder: 'Bestellung verfolgen',
    signIn: 'Anmelden',
    home: 'Startseite',
    explore: 'Kollektion entdecken',
  },
  ja: {
    search: '検索',
    cart: 'バッグ',
    addToCart: 'カートに追加',
    buyNow: '今すぐ購入',
    trackOrder: '注文追跡',
    signIn: 'ログイン',
    home: 'ホーム',
    explore: 'コレクションを見る',
  },
};

export function tUi(lang: string, key: string): string {
  const dict = UI_TRANSLATIONS[lang] || UI_TRANSLATIONS.en;
  return dict[key] || UI_TRANSLATIONS.en[key] || key;
}

export function formatUnifiedSlugPermalink(slug?: string, customPermalink?: string): string {
  const cp = (customPermalink || '').trim();
  if (cp) return cp;
  return slug || '';
}

export function parseUnifiedSlugPermalink(
  rawInput: string,
  prevSlug = '',
): {slug: string; customPermalink: string} {
  const raw = rawInput || '';
  if (raw.includes('/')) {
    const cleaned = raw
      .trim()
      .replace(/^https?:\/\/[^/]+/i, '')
      .replace(/[^a-zA-Z0-9/_-]+/g, '-')
      .replace(/\/+/g, '/');
    const normalizedPath = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
    const lastSeg = normalizedPath
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean)
      .pop();
    const derivedSlug = lastSeg
      ? lastSeg.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/(^-|-$)/g, '')
      : prevSlug;
    return {
      slug: derivedSlug || prevSlug,
      customPermalink: normalizedPath,
    };
  }
  const cleanSlug = raw
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+/g, '');
  return {
    slug: cleanSlug,
    customPermalink: '',
  };
}

