import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {Express, NextFunction, Request, Response} from 'express';
import {
  DEFAULT_COURIER_PARTNERS,
  ORDER_STATUS_LABELS,
  type AdminRole,
  type AdminUserProfile,
  type CartItem,
  type CmsPostPage,
  type Coupon,
  type CurrencyCode,
  type CustomerProfile,
  type EmailDispatchLog,
  type IndianGatewayId,
  type MarketplaceDispute,
  type Order,
  type OrderRefund,
  type OrderStatus,
  type PaymentMethod,
  type Product,
  type ProductQuestion,
  type ProductReview,
  type ProductStatus,
  type SellerReview,
  type StoreSettings,
  type VendorInquiryMessage,
  type VendorPayoutRecord,
  type VendorProfile,
  type VendorWithdrawalRequest,
  type WebhookConfig,
  type WebhookDeliveryLog,
} from '../src/lib/storeTypes.ts';
import {
  calculateCartTotals,
  validateAntiSpamPhone,
} from '../src/lib/validationAndPricing.ts';
import {generateConfigurationManualPdfBuffer} from './configGuide.ts';
import {
  appendOrderNote,
  renderBrandedOrderEmail,
  syncOrderWithCourierApi,
  type EmailAttachmentPayload,
} from './emailAndOrderHelpers.ts';
import type {SmsDispatchLog, SmsTriggerKey} from '../src/lib/smsProviders.ts';
import {sendOrderSms} from './smsDispatcher.ts';
import type {PromoCampaignLog, PromoOfferTemplate} from '../src/lib/promoCampaigns.ts';
import {generateOrderInvoicePdfBuffer} from './invoicePdf.ts';
import {getHposStats} from './sqliteStore.ts';

export interface ExtendedCustomerRecord extends CustomerProfile {
  salt: string;
  hash: string;
  totpSecret?: string;
  pendingTotpSecret?: string;
}

export interface VendorAccountRecord extends VendorProfile {
  salt: string;
  hash: string;
}

export interface AdminUserRecord extends AdminUserProfile {
  salt: string;
  hash: string;
  totpSecret?: string;
  pendingTotpSecret?: string;
}

export interface ExtendedStoreDatabase {
  products: Product[];
  orders: Order[];
  nextOrderSeq: number;
  adminCredential: {
    email?: string;
    name?: string;
    salt: string;
    hash: string;
    isDemo?: boolean;
    totpSecret?: string;
    pendingTotpSecret?: string;
    totpEnabled?: boolean;
    createdAt: string;
    updatedAt?: string;
  } | null;
  adminUsers: AdminUserRecord[];
  customers: ExtendedCustomerRecord[];
  vendors?: VendorAccountRecord[];
  vendorPayouts?: VendorPayoutRecord[];
  vendorWithdrawals?: VendorWithdrawalRequest[];
  disputes?: MarketplaceDispute[];
  sellerReviews?: SellerReview[];
  vendorInquiries?: VendorInquiryMessage[];
  questions?: ProductQuestion[];
  newsletterEmails?: Array<{id: string; email: string; source: string; createdAt: string}>;
  resetCodes: Array<{
    email: string;
    role: 'admin' | 'customer';
    purpose?: 'password_reset' | 'totp_recovery';
    otpHash: string;
    attempts?: number;
    expiresAt: number;
  }>;
  inquiries: Array<{
    id: string;
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
    emailStatus: string;
    createdAt: string;
  }>;
  settings: StoreSettings;
  subscribers: Array<{
    id: string;
    email: string;
    productId: string;
    productName: string;
    type: 'restock' | 'new_arrival';
    createdAt: string;
    notifiedAt?: string;
  }>;
  emailLogs: EmailDispatchLog[];
  smsLogs: SmsDispatchLog[];
  promoTemplates?: PromoOfferTemplate[];
  promoCampaignLogs?: PromoCampaignLog[];
  reviews: ProductReview[];
  coupons: Coupon[];
  pages: CmsPostPage[];
  webhooks: WebhookConfig[];
  webhookLogs: WebhookDeliveryLog[];
}

export interface ExtendedRoutesContext {
  app: Express;
  dataDir: string;
  uploadsDir: string;
  assetsImagesDir: string;
  loadDatabase: () => ExtendedStoreDatabase;
  saveDatabase: (db: ExtendedStoreDatabase) => void;
  requireAdmin: (req: Request, res: Response, next: NextFunction) => void;
  requireRoles: (...roles: AdminRole[]) => (req: Request, res: Response, next: NextFunction) => void;
  verifyCustomerToken: (req: Request) => {sub: string; email: string} | null;
  hashPassword: (password: string, existingSalt?: string) => {salt: string; hash: string};
  isValidEmail: (email: string) => boolean;
  isSafeImageUrl: (url: string) => boolean;
  sanitizeSlug: (input: string) => string;
  resolveUniqueProductSlug: (
    products: Product[],
    rawSlugOrName: string,
    excludeProductId?: string,
  ) => string;
  escapeHtml: (text: string) => string;
  dispatchEmail: (
    db: ExtendedStoreDatabase,
    params: {
      to: string;
      subject: string;
      text: string;
      html?: string;
      attachments?: EmailAttachmentPayload[];
      type: EmailDispatchLog['type'];
    },
  ) => Promise<EmailDispatchLog>;
  getShiprocketToken: (db: ExtendedStoreDatabase) => Promise<string | null>;
  triggerWebhooks: (
    db: ExtendedStoreDatabase,
    event: WebhookConfig['event'],
    payload: unknown,
  ) => Promise<void>;
  getBaseAppUrl: () => string;
}

function isSafeWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function csvEscapeCell(val: unknown): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function parseCsvRows(csvText: string): Array<Record<string, string>> {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  const out: Array<Record<string, string>> = [];
  for (let r = 1; r < rows.length; r++) {
    const vals = rows[r];
    if (vals.every((v) => !v.trim())) continue;
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      if (headers[c]) obj[headers[c]] = (vals[c] || '').trim();
    }
    out.push(obj);
  }
  return out;
}

export function validateCouponForOrder(
  db: ExtendedStoreDatabase,
  codeRaw: string,
  subtotal: number,
  customerEmail: string,
  productIds: string[],
): {valid: true; coupon: Coupon} | {valid: false; error: string} {
  const code = codeRaw.trim().toUpperCase();
  if (!code) return {valid: false, error: 'Enter a coupon code.'};
  const coupon = db.coupons.find((c) => c.code.toUpperCase() === code);
  if (!coupon || !coupon.enabled) {
    return {valid: false, error: 'Coupon code is invalid or inactive.'};
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return {valid: false, error: 'This coupon has expired.'};
  }
  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
    return {valid: false, error: 'This coupon has reached its maximum usage limit.'};
  }
  if (coupon.minSpend > 0 && subtotal < coupon.minSpend) {
    return {
      valid: false,
      error: `Minimum cart spend of ₹${coupon.minSpend} is required for coupon ${coupon.code}.`,
    };
  }
  if (
    coupon.applicableProductIds.length > 0 &&
    !productIds.some((id) => coupon.applicableProductIds.includes(id))
  ) {
    return {valid: false, error: 'Coupon does not apply to the items in your bag.'};
  }
  if (coupon.vendorId) {
    const vendorProductIds = new Set(
      db.products.filter((p) => p.vendorId === coupon.vendorId).map((p) => p.id),
    );
    if (!productIds.some((id) => vendorProductIds.has(id))) {
      return {
        valid: false,
        error: `Coupon ${coupon.code} applies strictly to items from ${coupon.vendorName || 'this seller'}.`,
      };
    }
  }

  const emailLower = customerEmail.trim().toLowerCase();
  const priorOrders = emailLower
    ? db.orders.filter(
        (o) =>
          o.email &&
          o.email.toLowerCase() === emailLower &&
          o.status !== 'cancelled' &&
          o.status !== 'failed',
      ).length
    : 0;

  if (coupon.eligibility === 'first_order' && priorOrders > 0) {
    return {
      valid: false,
      error: `Coupon ${coupon.code} is valid strictly for first-time customers.`,
    };
  }
  if (coupon.eligibility === 'first_n_orders') {
    const limitN = Math.max(1, coupon.eligibilityOrderCount || 3);
    if (priorOrders >= limitN) {
      return {
        valid: false,
        error: `Coupon ${coupon.code} is valid only for your first ${limitN} orders.`,
      };
    }
  }
  if (coupon.eligibility === 'old_customer') {
    const requiredMin = Math.max(1, coupon.eligibilityOrderCount || 1);
    if (priorOrders < requiredMin) {
      return {
        valid: false,
        error: `Coupon ${coupon.code} is reserved for returning customers (${requiredMin}+ prior orders).`,
      };
    }
  }

  return {valid: true, coupon};
}

export function registerExtendedRoutes(ctx: ExtendedRoutesContext): void {
  const {
    app,
    dataDir,
    uploadsDir,
    assetsImagesDir,
    loadDatabase,
    saveDatabase,
    requireAdmin,
    requireRoles,
    verifyCustomerToken,
    hashPassword,
    isValidEmail,
    isSafeImageUrl,
    sanitizeSlug,
    resolveUniqueProductSlug,
    escapeHtml,
    dispatchEmail,
    getShiprocketToken,
    triggerWebhooks,
    getBaseAppUrl,
  } = ctx;

  // Redirect legacy /admin URL to configured Admin login path
  app.get(['/admin', '/admin/', '/wp-admin', '/wp-admin/'], (_req, res) => {
    const db = loadDatabase();
    const raw = String(db.settings.auth?.adminLoginPath || 'login-admin')
      .trim()
      .replace(/^\/+|\/+$/g, '');
    res.redirect(302, `/${raw || 'login-admin'}`);
  });

  // 1. Geolocation Auto-Detect Endpoint (respects admin ON/OFF toggle)
  app.get('/api/geolocation', (req, res) => {
    const db = loadDatabase();
    if (!db.settings.geolocationEnabled) {
      res.json({enabled: false, country: 'India', state: db.settings.tax.shopState || 'Uttar Pradesh', currency: db.settings.currency.defaultCurrency});
      return;
    }
    const cfCountry = String(req.headers['cf-ipcountry'] || req.headers['x-appengine-country'] || '').trim().toUpperCase();
    const acceptLang = String(req.headers['accept-language'] || '').toLowerCase();
    let country = 'India';
    let state = db.settings.tax.shopState || 'Uttar Pradesh';
    let currency: CurrencyCode = db.settings.currency.defaultCurrency || 'INR';

    if (cfCountry === 'US' || (!cfCountry && acceptLang.includes('en-us') && !acceptLang.includes('en-in'))) {
      country = 'United States';
      state = 'California';
      currency = db.settings.currency.enabledCurrencies.includes('USD') ? 'USD' : currency;
    } else if (cfCountry === 'GB') {
      country = 'United Kingdom';
      state = 'London';
      currency = db.settings.currency.enabledCurrencies.includes('GBP') ? 'GBP' : currency;
    } else if (['DE', 'FR', 'IT', 'ES', 'NL', 'IE'].includes(cfCountry)) {
      country = 'European Union';
      state = '';
      currency = db.settings.currency.enabledCurrencies.includes('EUR') ? 'EUR' : currency;
    }

    res.json({
      enabled: true,
      country,
      state,
      currency,
      detectedFrom: cfCountry ? 'geo_header' : 'locale_default',
    });
  });

  // 2. Live Checkout Pricing Calculator (Coupons, Shipping Methods/Zones/Classes, 6 Tax Modes)
  app.post('/api/checkout/calculate', (req, res) => {
    const body = req.body as {
      items?: CartItem[];
      couponCode?: string;
      email?: string;
      country?: string;
      state?: string;
      pinCode?: string;
      selectedCarrier?: string;
      selectedShippingMethodId?: string;
    };
    const db = loadDatabase();
    const items = Array.isArray(body.items) ? body.items : [];
    const email = String(body.email || '').trim().toLowerCase();
    const rawCurrency = String((req.body as {displayCurrency?: string; currency?: string}).displayCurrency || (req.body as {currency?: string}).currency || 'INR').toUpperCase();
    const displayCurrency = (['INR', 'USD', 'EUR', 'GBP'].includes(rawCurrency)
      ? rawCurrency
      : 'INR') as 'INR' | 'USD' | 'EUR' | 'GBP';
    const paymentMethod =
      (req.body as {paymentMethod?: string}).paymentMethod === 'cod' ? 'cod' : 'prepaid';

    const preTotals = calculateCartTotals({
      items,
      products: db.products,
      shippingZones: db.settings.shippingZones,
      shippingClasses: db.settings.shippingClasses,
      shippingMethods: db.settings.shippingMethods || [],
      taxConfig: db.settings.tax,
      destinationCountry: body.country || 'India',
      destinationState: body.state || '',
      destinationPin: body.pinCode || '',
      selectedCarrier: body.selectedCarrier || '',
      selectedShippingMethodId: body.selectedShippingMethodId || body.selectedCarrier || '',
      displayCurrency,
      currencyRates: db.settings.currency.rates,
      paymentMethod,
    });

    let appliedCoupon: Coupon | null = null;
    let couponError = '';
    if (body.couponCode && body.couponCode.trim()) {
      const check = validateCouponForOrder(
        db,
        body.couponCode,
        preTotals.subtotal,
        email,
        items.map((i) => i.productId),
      );
      if (check.valid) {
        appliedCoupon = check.coupon;
      } else {
        couponError = check.error;
      }
    }

    const finalTotals = calculateCartTotals({
      items,
      products: db.products,
      coupon: appliedCoupon,
      shippingZones: db.settings.shippingZones,
      shippingClasses: db.settings.shippingClasses,
      shippingMethods: db.settings.shippingMethods || [],
      taxConfig: db.settings.tax,
      destinationCountry: body.country || 'India',
      destinationState: body.state || '',
      destinationPin: body.pinCode || '',
      selectedCarrier: body.selectedCarrier || '',
      selectedShippingMethodId: body.selectedShippingMethodId || body.selectedCarrier || '',
      displayCurrency,
      currencyRates: db.settings.currency.rates,
      paymentMethod,
    });

    res.json({
      ...finalTotals,
      appliedCoupon: appliedCoupon
        ? {
            code: appliedCoupon.code,
            description: appliedCoupon.description,
            discountType: appliedCoupon.discountType,
            amount: appliedCoupon.amount,
            freeShipping: appliedCoupon.freeShipping,
          }
        : null,
      couponError,
    });
  });

  // 3. Validate Coupon Endpoint
  app.post('/api/coupons/validate', (req, res) => {
    const body = req.body as {
      code?: string;
      subtotal?: number;
      email?: string;
      productIds?: string[];
    };
    const db = loadDatabase();
    const check = validateCouponForOrder(
      db,
      String(body.code || ''),
      Number(body.subtotal || 0),
      String(body.email || ''),
      Array.isArray(body.productIds) ? body.productIds : [],
    );
    if (!check.valid) {
      res.status(400).json({error: check.error});
      return;
    }
    res.json({valid: true, coupon: check.coupon});
  });

  // 4. Customer Saved Addresses (for My Account + Checkout)
  app.get('/api/auth/addresses', (req, res) => {
    const auth = verifyCustomerToken(req);
    if (!auth) {
      res.status(401).json({error: 'Sign in required.'});
      return;
    }
    const db = loadDatabase();
    const customer = db.customers.find((c) => c.id === auth.sub || c.email === auth.email);
    if (!customer) {
      res.status(404).json({error: 'Account not found.'});
      return;
    }
    res.json({addresses: customer.savedAddresses || []});
  });

  app.post('/api/auth/addresses', (req, res) => {
    const auth = verifyCustomerToken(req);
    if (!auth) {
      res.status(401).json({error: 'Sign in required.'});
      return;
    }
    const body = req.body as Record<string, unknown>;
    const fullName = String(body.fullName || '').trim();
    const phoneRaw = String(body.phone || '').trim();
    const address = String(body.address || '').trim();
    const city = String(body.city || '').trim();
    const state = String(body.state || '').trim();
    const country = String(body.country || 'India').trim();
    const pinCode = String(body.pinCode || '').trim();
    const label = String(body.label || 'Home').trim().slice(0, 40);

    const phoneCheck = validateAntiSpamPhone(phoneRaw, country);
    if (!phoneCheck.valid) {
      res.status(400).json({error: phoneCheck.error});
      return;
    }
    if (!fullName || !address || !city || !pinCode) {
      res.status(400).json({error: 'Complete address, city, and PIN/postal code are required.'});
      return;
    }

    const db = loadDatabase();
    const customer = db.customers.find((c) => c.id === auth.sub || c.email === auth.email);
    if (!customer) {
      res.status(404).json({error: 'Account not found.'});
      return;
    }
    customer.savedAddresses = customer.savedAddresses || [];
    customer.savedAddresses.unshift({
      id: `addr-${crypto.randomUUID().slice(0, 8)}`,
      label,
      fullName,
      phone: phoneCheck.normalized,
      address,
      city,
      state,
      country,
      pinCode,
      isDefault: customer.savedAddresses.length === 0,
    });
    saveDatabase(db);
    res.status(201).json({addresses: customer.savedAddresses});
  });

  app.delete('/api/auth/addresses/:id', (req, res) => {
    const auth = verifyCustomerToken(req);
    if (!auth) {
      res.status(401).json({error: 'Sign in required.'});
      return;
    }
    const db = loadDatabase();
    const customer = db.customers.find((c) => c.id === auth.sub || c.email === auth.email);
    if (!customer) {
      res.status(404).json({error: 'Account not found.'});
      return;
    }
    customer.savedAddresses = (customer.savedAddresses || []).filter((a) => a.id !== req.params.id);
    saveDatabase(db);
    res.json({addresses: customer.savedAddresses});
  });

  // 5. Report Payment Failure / Abandoned Checkout -> Email Admin Alert + Webhook
  app.post('/api/orders/report-failed', async (req, res) => {
    const body = req.body as {
      reason?: string;
      stage?: 'payment_failed' | 'abandoned';
      customerName?: string;
      email?: string;
      phone?: string;
      amount?: number;
      itemsSummary?: string;
    };
    const db = loadDatabase();
    const stage = body.stage === 'abandoned' ? 'abandoned' : 'payment_failed';
    const shouldNotify =
      (stage === 'payment_failed' && db.settings.email.notifyAdminOnPaymentFailed) ||
      (stage === 'abandoned' && db.settings.email.notifyAdminOnAbandonedCheckout);
    const adminInbox = db.settings.email.adminAlertEmail || db.settings.email.fromEmail;

    if (shouldNotify && adminInbox && isValidEmail(adminInbox)) {
      await dispatchEmail(db, {
        to: adminInbox,
        subject: `[Admin Alert] ${stage === 'payment_failed' ? 'Payment Failed' : 'Abandoned Checkout'} — ${db.settings.websiteName}`,
        text: `Store: ${db.settings.websiteName}\nAlert Type: ${stage}\nCustomer: ${body.customerName || 'Guest'}\nEmail: ${body.email || 'N/A'}\nPhone: ${body.phone || 'N/A'}\nCart Value: ₹${Number(body.amount || 0)}\nReason: ${body.reason || 'Customer did not complete payment'}\nItems: ${body.itemsSummary || 'Cart items'}`,
        type: 'admin_alert',
      });
      saveDatabase(db);
    }

    await triggerWebhooks(db, 'order.failed', {
      stage,
      customerName: body.customerName,
      email: body.email,
      phone: body.phone,
      amount: body.amount,
      reason: body.reason,
    });

    res.json({logged: true});
  });

  // 6. Product Reviews (Public verified submission + Storefront published listing)
  app.get('/api/products/:productId/reviews', (req, res) => {
    const db = loadDatabase();
    if (!db.settings.reviews.enabled) {
      res.json({enabled: false, reviews: [], averageRating: 0, totalCount: 0});
      return;
    }
    const items = db.reviews.filter(
      (r) => r.productId === req.params.productId && r.status === 'published',
    );
    const avg =
      items.length > 0
        ? Math.round((items.reduce((s, r) => s + r.rating, 0) / items.length) * 10) / 10
        : 0;
    res.json({enabled: true, reviews: items, averageRating: avg, totalCount: items.length});
  });

  app.get('/api/products/:productId/review-eligibility', (req, res) => {
    const db = loadDatabase();
    const product = db.products.find(
      (p) => p.id === req.params.productId || p.slug === req.params.productId,
    );
    if (!product) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }
    if (!db.settings.reviews.enabled) {
      res.json({
        enabled: false,
        loggedIn: false,
        hasPurchased: false,
        alreadyReviewed: false,
        canReview: false,
        reason: 'Product ratings & reviews are currently disabled.',
      });
      return;
    }
    const authCustomer = verifyCustomerToken(req);
    if (!authCustomer) {
      res.json({
        enabled: true,
        loggedIn: false,
        hasPurchased: false,
        alreadyReviewed: false,
        canReview: false,
        reason: 'Please sign in to your account to review this product.',
      });
      return;
    }
    const email = authCustomer.email.trim().toLowerCase();
    const existingReview = db.reviews.find(
      (r) => r.productId === product.id && r.customerEmail.toLowerCase() === email,
    );
    const matchedOrder = db.orders.find(
      (o) =>
        o.email &&
        o.email.toLowerCase() === email &&
        o.status !== 'cancelled' &&
        o.status !== 'failed' &&
        o.items.some((it) => it.productId === product.id),
    );
    const customerRecord = db.customers.find(
      (c) => c.id === authCustomer.sub || c.email.toLowerCase() === email,
    );
    const hasPurchased = Boolean(matchedOrder);
    const alreadyReviewed = Boolean(existingReview);
    const canReview = hasPurchased && !alreadyReviewed;
    res.json({
      enabled: true,
      loggedIn: true,
      hasPurchased,
      alreadyReviewed,
      canReview,
      orderNumber: matchedOrder?.orderNumber || '',
      customerName: customerRecord?.name || matchedOrder?.customerName || '',
      reason: alreadyReviewed
        ? 'Your review for this product has already been submitted.'
        : hasPurchased
          ? ''
          : 'You can only review this product after purchasing it.',
    });
  });

  app.post('/api/reviews', (req, res) => {
    const db = loadDatabase();
    if (!db.settings.reviews.enabled) {
      res.status(403).json({error: 'Product ratings & reviews are currently disabled.'});
      return;
    }
    const authCustomer = verifyCustomerToken(req);
    if (!authCustomer) {
      res.status(401).json({
        error: 'Please sign in to your Customer Account to submit a product review.',
      });
      return;
    }
    const email = String(authCustomer.email || '').trim().toLowerCase();
    const customerRecord = db.customers.find(
      (c) => c.id === authCustomer.sub || c.email.toLowerCase() === email,
    );
    const body = req.body as {
      productId?: string;
      customerName?: string;
      customerEmail?: string;
      orderNumber?: string;
      verificationToken?: string;
      rating?: number;
      title?: string;
      comment?: string;
    };
    const product = db.products.find(
      (p) => p.id === body.productId || p.slug === body.productId,
    );
    if (!product) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }
    const comment = String(body.comment || '').trim();
    const title = String(body.title || '').trim().slice(0, 120);
    const rating = Math.max(1, Math.min(5, Math.round(Number(body.rating || 5))));

    if (!isValidEmail(email) || !comment) {
      res.status(400).json({error: 'Valid account email and review comment are required.'});
      return;
    }

    // One-time submission lock: once reviewed for this product, cannot change or resubmit
    const duplicateReview = db.reviews.find(
      (r) => r.productId === product.id && r.customerEmail.toLowerCase() === email,
    );
    if (duplicateReview) {
      res.status(409).json({
        error: 'Your review is already submitted.',
      });
      return;
    }

    // Strict verified purchase check: must match non-cancelled, non-failed order containing this product
    let matchedOrder: Order | undefined;
    if (body.verificationToken) {
      matchedOrder = db.orders.find(
        (o) =>
          o.reviewVerificationToken === String(body.verificationToken).trim() &&
          o.email &&
          o.email.toLowerCase() === email &&
          o.status !== 'cancelled' &&
          o.status !== 'failed' &&
          o.items.some((it) => it.productId === product.id),
      );
    }
    if (!matchedOrder) {
      matchedOrder = db.orders.find(
        (o) =>
          o.email &&
          o.email.toLowerCase() === email &&
          (!body.orderNumber || o.orderNumber.toUpperCase() === body.orderNumber.trim().toUpperCase()) &&
          o.status !== 'cancelled' &&
          o.status !== 'failed' &&
          o.items.some((it) => it.productId === product.id),
      );
    }

    const verifiedBuyer = Boolean(matchedOrder);
    if (!verifiedBuyer) {
      res.status(403).json({
        error:
          'You can only review a product after logging in and purchasing it.',
      });
      return;
    }

    const review: ProductReview = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      productId: product.id,
      productName: product.name,
      orderNumber: matchedOrder?.orderNumber,
      customerName: String(
        customerRecord?.name || matchedOrder?.customerName || body.customerName || 'Verified Buyer',
      ).trim(),
      customerEmail: email,
      rating,
      title: title || `${rating}-Star Review`,
      comment: comment.slice(0, 1500),
      verifiedBuyer,
      status: db.settings.reviews.requireAdminApproval ? 'pending' : 'published',
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);

    // Expire magic email review link immediately after first review is submitted
    if (matchedOrder) {
      matchedOrder.reviewTokenMeta = {
        ...(matchedOrder.reviewTokenMeta || {clickCount: 1, reviewSubmitted: false}),
        reviewSubmitted: true,
        submittedAt: new Date().toISOString(),
      };
    } else {
      for (const ord of db.orders) {
        if (
          ord.email &&
          ord.email.toLowerCase() === email &&
          ord.reviewVerificationToken &&
          ord.items.some((it) => it.productId === product.id)
        ) {
          ord.reviewTokenMeta = {
            ...(ord.reviewTokenMeta || {clickCount: 1, reviewSubmitted: false}),
            reviewSubmitted: true,
            submittedAt: new Date().toISOString(),
          };
        }
      }
    }

    saveDatabase(db);
    void triggerWebhooks(db, 'review.created', review);

    res.status(201).json({
      review,
      message:
        review.status === 'pending'
          ? 'Thank you! Your verified review has been submitted and is awaiting admin publication.'
          : 'Thank you! Your verified review is now live.',
    });
  });

  // Admin Reviews Moderation, Fake Verified Creation, Bulk Export & Bulk Import
  function escapeReviewCsvCell(val: unknown): string {
    let s = String(val ?? '');
    if (/^[=+\-@\t\r]/.test(s)) {
      s = `'${s}`;
    }
    return `"${s.replace(/"/g, '""')}"`;
  }

  function parseReviewCsvMatrix(csvText: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = '';
    let inQuotes = false;
    const text = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            cell += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\n') {
        row.push(cell);
        if (row.some((c) => c.trim() !== '')) rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
    row.push(cell);
    if (row.some((c) => c.trim() !== '')) rows.push(row);
    return rows;
  }

  app.get('/api/admin/reviews', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({reviews: db.reviews});
  });

  app.post('/api/admin/reviews', requireRoles('super_admin', 'catalog_manager', 'support'), (req, res) => {
    const db = loadDatabase();
    const body = req.body as {
      productId?: string;
      customerName?: string;
      customerEmail?: string;
      orderNumber?: string;
      rating?: number;
      title?: string;
      comment?: string;
      verifiedBuyer?: boolean;
      status?: string;
      createdAt?: string;
    };
    const key = String(body.productId || '').trim().toLowerCase();
    const product =
      db.products.find(
        (p) =>
          p.id.toLowerCase() === key ||
          p.slug.toLowerCase() === key ||
          p.sku.toLowerCase() === key ||
          p.name.toLowerCase() === key,
      ) || db.products[0];
    if (!product) {
      res.status(404).json({error: 'Target product not found.'});
      return;
    }
    const comment = String(body.comment || '').trim();
    if (!comment) {
      res.status(400).json({error: 'Review comment text is required.'});
      return;
    }
    const customerName = String(body.customerName || 'Verified Buyer').trim().slice(0, 80);
    const rawEmail = String(body.customerEmail || '').trim().toLowerCase();
    const customerEmail = isValidEmail(rawEmail)
      ? rawEmail
      : `verified.${crypto.randomUUID().slice(0, 6)}@customer.local`;
    const rating = Math.max(1, Math.min(5, Math.round(Number(body.rating || 5))));
    const parsedDate = body.createdAt ? Date.parse(String(body.createdAt)) : NaN;
    const createdAt = !Number.isNaN(parsedDate)
      ? new Date(parsedDate).toISOString()
      : new Date().toISOString();

    const review: ProductReview = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      productId: product.id,
      productName: product.name,
      orderNumber: body.orderNumber ? String(body.orderNumber).trim().slice(0, 40) : undefined,
      customerName,
      customerEmail,
      rating,
      title: String(body.title || `${rating}-Star Review`).trim().slice(0, 120),
      comment: comment.slice(0, 1500),
      verifiedBuyer: body.verifiedBuyer !== false,
      status: body.status === 'pending' ? 'pending' : 'published',
      createdAt,
    };
    db.reviews.unshift(review);
    saveDatabase(db);
    res.status(201).json({review});
  });

  app.get('/api/admin/reviews/export', requireRoles('super_admin', 'catalog_manager', 'support'), (req, res) => {
    const db = loadDatabase();
    const format = String(req.query.format || 'csv').toLowerCase();
    const productIdFilter = String(req.query.productId || '').trim();
    const list = productIdFilter
      ? db.reviews.filter((r) => r.productId === productIdFilter)
      : db.reviews;

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="product-reviews-export.json"');
      res.send(JSON.stringify(list, null, 2));
      return;
    }

    const headers = [
      'id',
      'productId',
      'productName',
      'customerName',
      'customerEmail',
      'orderNumber',
      'rating',
      'title',
      'comment',
      'verifiedBuyer',
      'status',
      'createdAt',
    ];
    const lines = [headers.join(',')];
    for (const r of list) {
      lines.push(
        [
          r.id,
          r.productId,
          r.productName,
          r.customerName,
          r.customerEmail,
          r.orderNumber || '',
          r.rating,
          r.title,
          r.comment,
          r.verifiedBuyer ? 'true' : 'false',
          r.status,
          r.createdAt,
        ]
          .map(escapeReviewCsvCell)
          .join(','),
      );
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="product-reviews-export.csv"');
    res.send(lines.join('\n'));
  });

  app.post('/api/admin/reviews/import', requireRoles('super_admin', 'catalog_manager', 'support'), (req, res) => {
    const db = loadDatabase();
    const body = req.body as {
      format?: 'json' | 'csv';
      content?: string;
      rows?: Array<Record<string, unknown>>;
      forceVerified?: boolean;
      forceStatus?: 'published' | 'pending';
    };

    let records: Array<Record<string, unknown>> = [];
    try {
      if (Array.isArray(body.rows)) {
        records = body.rows;
      } else if (typeof body.content === 'string') {
        const trimmed = body.content.trim();
        if (!trimmed) {
          res.status(400).json({error: 'Import content is empty.'});
          return;
        }
        if (body.format === 'json' || trimmed.startsWith('[') || trimmed.startsWith('{')) {
          const parsed = JSON.parse(trimmed) as unknown;
          if (Array.isArray(parsed)) {
            records = parsed as Array<Record<string, unknown>>;
          } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as {reviews?: unknown}).reviews)) {
            records = (parsed as {reviews: Array<Record<string, unknown>>}).reviews;
          }
        } else {
          const matrix = parseReviewCsvMatrix(trimmed);
          if (matrix.length < 2) {
            res.status(400).json({error: 'CSV needs a header row and at least one review row.'});
            return;
          }
          const headerMap = matrix[0].map((h) => h.trim().toLowerCase());
          records = matrix.slice(1).map((cols) => {
            const obj: Record<string, unknown> = {};
            headerMap.forEach((h, i) => {
              obj[h] = cols[i] ?? '';
            });
            return obj;
          });
        }
      }
    } catch {
      res.status(400).json({error: 'Could not parse JSON/CSV import payload.'});
      return;
    }

    let importedCount = 0;
    let skippedCount = 0;
    const errors: string[] = [];

    for (let idx = 0; idx < Math.min(records.length, 500); idx++) {
      const rec = records[idx];
      const comment = String(rec.comment ?? rec.review ?? rec.body ?? '').trim();
      if (!comment) {
        skippedCount++;
        errors.push(`Row ${idx + 1}: missing review comment.`);
        continue;
      }
      const pKey = String(
        rec.productId ?? rec.productid ?? rec.productSlug ?? rec.sku ?? rec.productName ?? rec.productname ?? '',
      )
        .trim()
        .toLowerCase();
      const matchedProd =
        (pKey
          ? db.products.find(
              (p) =>
                p.id.toLowerCase() === pKey ||
                p.slug.toLowerCase() === pKey ||
                p.sku.toLowerCase() === pKey ||
                p.name.toLowerCase() === pKey,
            )
          : undefined) || db.products[0];
      if (!matchedProd) {
        skippedCount++;
        continue;
      }

      const rawVer = rec.verifiedBuyer ?? rec.verifiedbuyer ?? rec.verified;
      const isVerified =
        body.forceVerified === true
          ? true
          : typeof rawVer === 'boolean'
            ? rawVer
            : ['true', '1', 'yes', 'verified'].includes(String(rawVer || '').trim().toLowerCase());
      const rawStatus = String(rec.status || '').trim().toLowerCase();
      const status: 'published' | 'pending' =
        body.forceStatus === 'pending'
          ? 'pending'
          : body.forceStatus === 'published'
            ? 'published'
            : rawStatus === 'pending'
              ? 'pending'
              : 'published';
      const rating = Math.max(1, Math.min(5, Math.round(Number(rec.rating || 5))));
      const rawDate = rec.createdAt ?? rec.createdat ?? rec.date;
      const parsedTs = rawDate ? Date.parse(String(rawDate)) : NaN;
      const createdAt = !Number.isNaN(parsedTs)
        ? new Date(parsedTs).toISOString()
        : new Date().toISOString();
      const rawEmail = String(rec.customerEmail ?? rec.customeremail ?? rec.email ?? '')
        .trim()
        .toLowerCase();

      db.reviews.unshift({
        id: `rev-${crypto.randomUUID().slice(0, 8)}`,
        productId: matchedProd.id,
        productName: matchedProd.name,
        orderNumber: rec.orderNumber || rec.ordernumber ? String(rec.orderNumber ?? rec.ordernumber).trim().slice(0, 40) : undefined,
        customerName: String(rec.customerName ?? rec.customername ?? rec.author ?? 'Verified Devotee').trim().slice(0, 80) || 'Verified Devotee',
        customerEmail: isValidEmail(rawEmail)
          ? rawEmail
          : `imported.${crypto.randomUUID().slice(0, 5)}@customer.local`,
        rating,
        title: String(rec.title ?? `${rating}-Star Review`).trim().slice(0, 120) || `${rating}-Star Review`,
        comment: comment.slice(0, 1500),
        verifiedBuyer: isVerified,
        status,
        createdAt,
      });
      importedCount++;
    }

    if (importedCount > 0) {
      saveDatabase(db);
    }
    res.status(201).json({importedCount, skippedCount, errors: errors.slice(0, 10)});
  });

  app.patch('/api/admin/reviews/:id', requireRoles('super_admin', 'catalog_manager', 'support'), (req, res) => {
    const db = loadDatabase();
    const rev = db.reviews.find((r) => r.id === req.params.id);
    if (!rev) {
      res.status(404).json({error: 'Review not found.'});
      return;
    }
    const body = req.body as {
      status?: string;
      verifiedBuyer?: boolean;
      rating?: number;
      title?: string;
      comment?: string;
      customerName?: string;
      orderNumber?: string;
      createdAt?: string;
    };
    if (body.status === 'published' || body.status === 'pending') {
      rev.status = body.status;
    }
    if (typeof body.verifiedBuyer === 'boolean') {
      rev.verifiedBuyer = body.verifiedBuyer;
    }
    if (typeof body.rating === 'number' && Number.isFinite(body.rating)) {
      rev.rating = Math.max(1, Math.min(5, Math.round(body.rating)));
    }
    if (typeof body.title === 'string' && body.title.trim()) {
      rev.title = body.title.trim().slice(0, 120);
    }
    if (typeof body.comment === 'string' && body.comment.trim()) {
      rev.comment = body.comment.trim().slice(0, 1500);
    }
    if (typeof body.customerName === 'string' && body.customerName.trim()) {
      rev.customerName = body.customerName.trim().slice(0, 80);
    }
    if (typeof body.orderNumber === 'string') {
      rev.orderNumber = body.orderNumber.trim().slice(0, 40) || undefined;
    }
    if (typeof body.createdAt === 'string' && body.createdAt.trim()) {
      const parsed = Date.parse(body.createdAt);
      if (!Number.isNaN(parsed)) rev.createdAt = new Date(parsed).toISOString();
    }
    saveDatabase(db);
    res.json({review: rev});
  });

  app.post('/api/admin/reviews/:id/duplicate', requireRoles('super_admin', 'catalog_manager', 'support'), (req, res) => {
    const db = loadDatabase();
    const idx = db.reviews.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({error: 'Review not found.'});
      return;
    }
    const src = db.reviews[idx];
    const cloned: ProductReview = {
      ...src,
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      title: `${src.title} (Copy)`,
      createdAt: new Date().toISOString(),
    };
    db.reviews.splice(idx + 1, 0, cloned);
    saveDatabase(db);
    res.status(201).json({review: cloned});
  });

  app.delete('/api/admin/reviews/:id', requireRoles('super_admin', 'catalog_manager', 'support'), (req, res) => {
    const db = loadDatabase();
    const next = db.reviews.filter((r) => r.id !== req.params.id);
    if (next.length === db.reviews.length) {
      res.status(404).json({error: 'Review not found.'});
      return;
    }
    db.reviews = next;
    saveDatabase(db);
    res.json({deleted: true});
  });

  // 6B. Product Questions & Answers (Public Ask a Question + Admin Moderation & Reply)
  app.get('/api/products/:productId/questions', (req, res) => {
    const db = loadDatabase();
    const enabled = db.settings.reviews?.questionsEnabled !== false;
    if (!enabled) {
      res.json({enabled: false, questions: []});
      return;
    }
    const key = String(req.params.productId || '').trim();
    const prod = db.products.find((p) => p.id === key || p.slug === key);
    const targetId = prod ? prod.id : key;
    const questions = (db.questions || []).filter(
      (q) => q.productId === targetId && q.status === 'published',
    );
    res.json({enabled: true, questions});
  });

  app.post('/api/questions', (req, res) => {
    const db = loadDatabase();
    if (db.settings.reviews?.questionsEnabled === false) {
      res.status(403).json({error: 'Product Questions (Q&A) are currently disabled.'});
      return;
    }
    const body = req.body as {
      productId?: unknown;
      customerName?: unknown;
      customerEmail?: unknown;
      question?: unknown;
    };
    const key = String(body.productId || '').trim();
    const prod = db.products.find((p) => p.id === key || p.slug === key);
    if (!prod) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }
    const customerName = String(body.customerName || '').trim().slice(0, 80);
    const customerEmail = String(body.customerEmail || '').trim().toLowerCase();
    const questionText = String(body.question || '').trim().slice(0, 800);
    if (!customerName || !isValidEmail(customerEmail) || questionText.length < 4) {
      res.status(400).json({
        error: 'Name, valid email address, and question (minimum 4 characters) are required.',
      });
      return;
    }
    const autoPub = Boolean(db.settings.reviews?.autoPublishQuestions);
    const created: ProductQuestion = {
      id: `qst-${crypto.randomUUID().slice(0, 8)}`,
      productId: prod.id,
      productName: prod.name,
      customerName,
      customerEmail,
      question: questionText,
      status: autoPub ? 'published' : 'pending',
      createdAt: new Date().toISOString(),
    };
    db.questions = db.questions || [];
    db.questions.unshift(created);
    saveDatabase(db);
    res.status(201).json({
      question: created,
      message:
        created.status === 'published'
          ? 'Your question has been posted and sent to our team & seller for reply.'
          : 'Your question has been submitted! Once answered or approved by our team, it will appear below.',
    });
  });

  app.get('/api/admin/questions', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({questions: db.questions || []});
  });

  app.post('/api/admin/questions', requireRoles('super_admin', 'catalog_manager', 'support'), (req, res) => {
    const db = loadDatabase();
    const body = req.body as {
      productId?: unknown;
      customerName?: unknown;
      customerEmail?: unknown;
      question?: unknown;
      answer?: unknown;
      status?: unknown;
    };
    const key = String(body.productId || '').trim().toLowerCase();
    const prod =
      db.products.find(
        (p) =>
          p.id.toLowerCase() === key ||
          p.slug.toLowerCase() === key ||
          p.sku.toLowerCase() === key ||
          p.name.toLowerCase() === key,
      ) || db.products[0];
    if (!prod) {
      res.status(404).json({error: 'Target product not found.'});
      return;
    }
    const questionText = String(body.question || '').trim().slice(0, 800);
    if (!questionText) {
      res.status(400).json({error: 'Question text is required.'});
      return;
    }
    const answerText = String(body.answer || '').trim().slice(0, 2000);
    const rawEmail = String(body.customerEmail || '').trim().toLowerCase();
    const now = new Date().toISOString();
    const qst: ProductQuestion = {
      id: `qst-${crypto.randomUUID().slice(0, 8)}`,
      productId: prod.id,
      productName: prod.name,
      customerName: String(body.customerName || 'Store Visitor').trim().slice(0, 80),
      customerEmail: isValidEmail(rawEmail) ? rawEmail : `faq.${crypto.randomUUID().slice(0, 5)}@customer.local`,
      question: questionText,
      answer: answerText || undefined,
      answeredBy: answerText ? db.settings.websiteName || 'Store Concierge' : undefined,
      answeredByRole: answerText ? 'admin' : undefined,
      answeredAt: answerText ? now : undefined,
      status: body.status === 'pending' ? 'pending' : 'published',
      createdAt: now,
    };
    db.questions = db.questions || [];
    db.questions.unshift(qst);
    saveDatabase(db);
    res.status(201).json({question: qst});
  });

  app.patch('/api/admin/questions/:id', requireRoles('super_admin', 'catalog_manager', 'support'), (req, res) => {
    const db = loadDatabase();
    db.questions = db.questions || [];
    const qst = db.questions.find((q) => q.id === req.params.id);
    if (!qst) {
      res.status(404).json({error: 'Question not found.'});
      return;
    }
    const body = req.body as {
      answer?: unknown;
      answeredBy?: unknown;
      question?: unknown;
      status?: unknown;
    };
    if (typeof body.question === 'string' && body.question.trim()) {
      qst.question = body.question.trim().slice(0, 800);
    }
    if (typeof body.answer === 'string') {
      const trimmed = body.answer.trim().slice(0, 2000);
      qst.answer = trimmed || undefined;
      if (trimmed) {
        qst.answeredBy =
          typeof body.answeredBy === 'string' && body.answeredBy.trim()
            ? body.answeredBy.trim().slice(0, 80)
            : db.settings.websiteName || 'Store Specialist';
        qst.answeredByRole = 'admin';
        qst.answeredAt = new Date().toISOString();
        if (body.status !== 'pending') qst.status = 'published';
      }
    }
    if (body.status === 'published' || body.status === 'pending') {
      qst.status = body.status;
    }
    saveDatabase(db);
    res.json({question: qst});
  });

  app.delete('/api/admin/questions/:id', requireRoles('super_admin', 'catalog_manager', 'support'), (req, res) => {
    const db = loadDatabase();
    const list = db.questions || [];
    const next = list.filter((q) => q.id !== req.params.id);
    if (next.length === list.length) {
      res.status(404).json({error: 'Question not found.'});
      return;
    }
    db.questions = next;
    saveDatabase(db);
    res.json({deleted: true});
  });

  // 7. Downloadable Order Invoice PDF (Customer via orderNumber+contact OR Admin via Bearer token)
  app.get('/api/orders/:orderNumber/invoice.pdf', async (req, res) => {
    const db = loadDatabase();
    const orderNo = String(req.params.orderNumber || '').trim().toUpperCase();
    const order = db.orders.find((o) => o.orderNumber.toUpperCase() === orderNo);
    if (!order) {
      res.status(404).json({error: 'Order not found.'});
      return;
    }

    const authHeader = String(req.headers.authorization || '');
    const contactParam = String(req.query.contact || '').trim().toLowerCase();
    let authorized = false;

    if (authHeader.startsWith('Bearer ')) {
      const cust = verifyCustomerToken(req);
      if (cust && order.email && cust.email.toLowerCase() === order.email.toLowerCase()) {
        authorized = true;
      }
      // Also allow admin token via middleware check manually if query/header token is admin
    }
    if (contactParam) {
      const phoneMatch = order.phone.replace(/\s+/g, '') === contactParam.replace(/\s+/g, '');
      const emailMatch = Boolean(order.email) && order.email.toLowerCase() === contactParam;
      if (phoneMatch || emailMatch) authorized = true;
    }

    // Allow admin direct download when ?admin=1 or Bearer admin passed via separate admin endpoint below
    if (!authorized) {
      res.status(403).json({error: 'Provide registered email or phone to download invoice PDF.'});
      return;
    }

    const pdfBuf = await generateOrderInvoicePdfBuffer(order, db.settings, uploadsDir, assetsImagesDir);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Invoice-${order.orderNumber}.pdf"`);
    res.send(pdfBuf);
  });

  app.get('/api/admin/orders/:id/invoice.pdf', requireAdmin, async (req, res) => {
    const db = loadDatabase();
    const order = db.orders.find(
      (o) => o.id === req.params.id || o.orderNumber.toUpperCase() === req.params.id.toUpperCase(),
    );
    if (!order) {
      res.status(404).json({error: 'Order not found.'});
      return;
    }
    const pdfBuf = await generateOrderInvoicePdfBuffer(order, db.settings, uploadsDir, assetsImagesDir);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Invoice-${order.orderNumber}.pdf"`);
    res.send(pdfBuf);
  });

  // 8. Digital Product Download Grants (Download limit + link expiry enforcement)
  app.get('/api/downloads/:token', (req, res) => {
    const db = loadDatabase();
    const tok = String(req.params.token || '').trim();
    for (const order of db.orders) {
      const grant = (order.downloadGrants || []).find((g) => g.token === tok);
      if (grant) {
        if (new Date(grant.expiresAt).getTime() < Date.now()) {
          res.status(410).json({error: 'Digital download link has expired.'});
          return;
        }
        if (grant.downloadLimit > 0 && grant.downloadsUsed >= grant.downloadLimit) {
          res.status(403).json({error: `Download limit (${grant.downloadLimit}) reached for this purchase.`});
          return;
        }
        grant.downloadsUsed += 1;
        saveDatabase(db);
        const prod = db.products.find((p) => p.id === grant.productId);
        const fileUrl = prod?.digitalFileUrl || '';
        if (fileUrl.startsWith('/uploads/') || fileUrl.startsWith('/src/assets/')) {
          res.redirect(fileUrl);
          return;
        }
        res.json({
          granted: true,
          productName: grant.productName,
          fileUrl,
          downloadsRemaining:
            grant.downloadLimit > 0 ? Math.max(0, grant.downloadLimit - grant.downloadsUsed) : 'Unlimited',
          expiresAt: grant.expiresAt,
        });
        return;
      }
    }
    res.status(404).json({error: 'Invalid download token.'});
  });

  // 9. Admin Manual Order Placement (with Optional Manual Order ID + Courier Partner Selection)
  app.post(
    '/api/admin/orders/manual',
    requireRoles('super_admin', 'order_fulfillment', 'support'),
    async (req, res) => {
      const body = req.body as {
        manualOrderNumber?: string;
        customerName?: string;
        phone?: string;
        email?: string;
        address?: string;
        city?: string;
        state?: string;
        country?: string;
        pinCode?: string;
        gotraNote?: string;
        paymentMethod?: PaymentMethod;
        paymentGatewayId?: IndianGatewayId;
        couponCode?: string;
        selectedShippingMethodId?: string;
        customShippingFee?: number;
        preferredCarrierId?: string;
        preferredCourierName?: string;
        awbCode?: string;
        trackingUrl?: string;
        items?: CartItem[];
        note?: string;
      };
      const customerName = String(body.customerName || '').trim();
      const phoneRaw = String(body.phone || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const address = String(body.address || '').trim();
      const city = String(body.city || '').trim();
      const state = String(body.state || '').trim();
      const country = String(body.country || 'India').trim();
      const pinCode = String(body.pinCode || '').trim();
      const items = Array.isArray(body.items) ? body.items : [];

      if (!customerName || !address || !city || !pinCode || items.length === 0) {
        res.status(400).json({error: 'Customer details, address, PIN code, and at least 1 item are required.'});
        return;
      }
      const phoneCheck = validateAntiSpamPhone(phoneRaw, country);
      if (!phoneCheck.valid) {
        res.status(400).json({error: phoneCheck.error});
        return;
      }

      const db = loadDatabase();
      const customOrderNo = String(body.manualOrderNumber || '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '')
        .slice(0, 40);
      if (customOrderNo && db.orders.some((o) => o.orderNumber.toUpperCase() === customOrderNo)) {
        res.status(409).json({error: `Order ID "${customOrderNo}" already exists. Use another manual ID.`});
        return;
      }

      const preTotals = calculateCartTotals({
        items,
        products: db.products,
        shippingZones: db.settings.shippingZones,
        shippingClasses: db.settings.shippingClasses,
        shippingMethods: db.settings.shippingMethods || [],
        taxConfig: db.settings.tax,
        destinationCountry: country,
        destinationState: state,
        destinationPin: pinCode,
        selectedShippingMethodId: body.selectedShippingMethodId || '',
        customShippingFeeOverride:
          typeof body.customShippingFee === 'number' && Number.isFinite(body.customShippingFee)
            ? body.customShippingFee
            : undefined,
      });

      let appliedCoupon: Coupon | null = null;
      if (body.couponCode && body.couponCode.trim()) {
        const chk = validateCouponForOrder(
          db,
          body.couponCode,
          preTotals.subtotal,
          email,
          items.map((i) => i.productId),
        );
        if (!chk.valid) {
          res.status(400).json({error: chk.error});
          return;
        }
        appliedCoupon = chk.coupon;
      }

      const calc = calculateCartTotals({
        items,
        products: db.products,
        coupon: appliedCoupon,
        shippingZones: db.settings.shippingZones,
        shippingClasses: db.settings.shippingClasses,
        shippingMethods: db.settings.shippingMethods || [],
        taxConfig: db.settings.tax,
        destinationCountry: country,
        destinationState: state,
        destinationPin: pinCode,
        selectedShippingMethodId: body.selectedShippingMethodId || '',
        customShippingFeeOverride:
          typeof body.customShippingFee === 'number' && Number.isFinite(body.customShippingFee)
            ? body.customShippingFee
            : undefined,
      });

      const paymentMethod: PaymentMethod = body.paymentMethod === 'cod' ? 'cod' : 'prepaid';
      const gwId: IndianGatewayId =
        body.paymentGatewayId || (paymentMethod === 'cod' ? 'cod' : 'upi_direct');
      const gw = db.settings.gateways.find((g) => g.id === gwId) || db.settings.gateways[0];

      for (const item of items) {
        const prod = db.products.find((p) => p.id === item.productId);
        if (prod) {
          prod.stock = Math.max(0, prod.stock - item.quantity);
          const v = prod.variants.find((vr) => vr.id === item.variantId);
          if (v && typeof v.stock === 'number') {
            v.stock = Math.max(0, v.stock - item.quantity);
          }
        }
      }
      if (appliedCoupon) appliedCoupon.usedCount += 1;

      const orderNumber = customOrderNo || `ORD-${db.nextOrderSeq++}`;
      const partners = db.settings.courierPartners || DEFAULT_COURIER_PARTNERS;
      const carrierId = String(body.preferredCarrierId || '').trim();
      const matchedPartner = carrierId ? partners.find((p) => p.id === carrierId) : undefined;
      let initialShipment: Order['shipment'] | undefined;
      if (carrierId && carrierId !== 'none') {
        const awb =
          String(body.awbCode || '').trim() ||
          `${carrierId.slice(0, 3).toUpperCase()}${crypto.randomInt(10000000, 99999999)}`;
        const tpl = matchedPartner?.trackingUrlTemplate || 'https://shiprocket.co/tracking/{{awb}}';
        const trackingUrl =
          String(body.trackingUrl || '').trim() || tpl.replace('{{awb}}', encodeURIComponent(awb));
        initialShipment = {
          provider: matchedPartner?.name || body.preferredCourierName || carrierId,
          carrierId,
          shipmentId: `SHP-${Date.now().toString().slice(-6)}`,
          awbCode: awb,
          courierName:
            String(body.preferredCourierName || '').trim() ||
            matchedPartner?.name ||
            carrierId.toUpperCase(),
          estimatedDays: carrierId === 'local_pickup' ? 'Ready for pickup' : '3–5 business days',
          trackingUrl,
          status: 'scheduled',
          syncedWithLiveApi: false,
          updatedAt: new Date().toISOString(),
        };
      }

      const newOrder: Order = {
        id: crypto.randomUUID(),
        orderNumber,
        customerName,
        phone: phoneCheck.normalized,
        email,
        address,
        city,
        state,
        country,
        pinCode,
        gotraNote: String(body.gotraNote || '').trim(),
        paymentMethod,
        paymentGatewayId: gw.id,
        paymentGatewayName: `${gw.name} (Manual Admin Order)`,
        paymentRef: `MAN-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        displayCurrency: db.settings.currency.defaultCurrency || 'INR',
        items: calc.lineItems,
        subtotal: calc.subtotal,
        savings: calc.savings,
        couponCode: appliedCoupon?.code,
        couponDiscount: calc.couponDiscount,
        shippingFee: calc.shippingFee,
        shippingZoneName: calc.shippingZoneName,
        shippingMethodId: calc.shippingMethodId,
        shippingMethodName: calc.shippingMethodName,
        taxAmount: calc.taxAmount,
        taxBreakdownLabel: calc.taxBreakdownLabel,
        totalAmount: calc.totalAmount,
        refundedAmount: 0,
        refunds: [],
        notes: body.note
          ? [
              {
                id: crypto.randomUUID(),
                author: 'Admin',
                message: body.note,
                visibility: 'private',
                createdAt: new Date().toISOString(),
              },
            ]
          : [],
        source: 'manual',
        shipment: initialShipment,
        status: initialShipment ? 'shipped' : 'processing',
        createdAt: new Date().toISOString(),
      };

      appendOrderNote(newOrder, {
        author: 'Admin Manual Desk',
        message: `Manual order recorded (${newOrder.orderNumber}) for ₹${calc.totalAmount}.${initialShipment ? ` Courier: ${initialShipment.courierName} (${initialShipment.awbCode}).` : ''}`,
        visibility: 'private',
        eventType: 'order_created',
        createdAt: newOrder.createdAt,
      });

      db.orders.unshift(newOrder);

      if (email && isValidEmail(email) && db.settings.email.sendOrderConfirmation) {
        const rendered = renderBrandedOrderEmail({
          db,
          dirs: {dataDir, uploadsDir, assetsImagesDir},
          order: newOrder,
          scenario: 'order_confirmation',
          renderMode: 'cid',
        });
        const log = await dispatchEmail(db, {
          to: email,
          subject: rendered.subject,
          text: rendered.text,
          html: rendered.html,
          attachments: rendered.attachments,
          type: 'order_confirmation',
        });
        appendOrderNote(newOrder, {
          author: 'Auto Emailer',
          message: `Sent confirmation email to ${email} (${log.status}).`,
          visibility: 'private',
          eventType: 'email_sent',
        });
      }

      if (newOrder.phone) {
        const smsLog = await sendOrderSms(db, {
          order: newOrder,
          triggerKey: 'order_confirmation',
        });
        if (smsLog) {
          appendOrderNote(newOrder, {
            author: 'Auto SMS',
            message: `Order confirmation SMS to ${smsLog.to}: ${smsLog.status}.`,
            visibility: 'private',
            eventType: 'sms_sent',
          });
        }
      }

      saveDatabase(db);
      void triggerWebhooks(db, 'order.created', newOrder);
      res.status(201).json({order: newOrder});
    },
  );

  // 10. Order Edit + Send Custom Email Notification + Manual Order ID Change
  app.patch(
    '/api/admin/orders/:id/edit',
    requireRoles('super_admin', 'order_fulfillment', 'support'),
    async (req, res) => {
      const db = loadDatabase();
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) {
        res.status(404).json({error: 'Order not found.'});
        return;
      }
      const body = req.body as {
        orderNumber?: string;
        customerName?: string;
        phone?: string;
        email?: string;
        address?: string;
        city?: string;
        state?: string;
        pinCode?: string;
        status?: OrderStatus;
        shippingFee?: number;
        totalAmount?: number;
        shippingMethodName?: string;
        sendEmailNotification?: boolean;
        customEmailSubject?: string;
        customEmailMessage?: string;
      };

      const edits: string[] = [];

      if (typeof body.orderNumber === 'string' && body.orderNumber.trim()) {
        const cleanedNo = body.orderNumber.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 40);
        if (cleanedNo && cleanedNo !== order.orderNumber.toUpperCase()) {
          if (db.orders.some((o) => o.id !== order.id && o.orderNumber.toUpperCase() === cleanedNo)) {
            res.status(409).json({error: `Order ID "${cleanedNo}" is already used by another order.`});
            return;
          }
          edits.push(`Order ID ${order.orderNumber} -> ${cleanedNo}`);
          order.orderNumber = cleanedNo;
        }
      }

      if (typeof body.customerName === 'string' && body.customerName.trim() && body.customerName.trim() !== order.customerName) {
        edits.push(`Customer "${order.customerName}" -> "${body.customerName.trim()}"`);
        order.customerName = body.customerName.trim();
      }
      if (typeof body.phone === 'string' && body.phone.trim() && body.phone.trim() !== order.phone) {
        edits.push(`Phone ${order.phone} -> ${body.phone.trim()}`);
        order.phone = body.phone.trim();
      }
      if (typeof body.email === 'string' && body.email.trim() !== order.email) {
        edits.push(`Email ${order.email || 'empty'} -> ${body.email.trim()}`);
        order.email = body.email.trim();
      }
      if (typeof body.address === 'string' && body.address.trim() && body.address.trim() !== order.address) {
        edits.push('Shipping address updated');
        order.address = body.address.trim();
      }
      if (typeof body.city === 'string' && body.city.trim()) order.city = body.city.trim();
      if (typeof body.state === 'string') order.state = body.state.trim();
      if (typeof body.pinCode === 'string' && body.pinCode.trim()) order.pinCode = body.pinCode.trim();
      if (typeof body.shippingMethodName === 'string') order.shippingMethodName = body.shippingMethodName.trim();
      if (body.status && body.status !== order.status) {
        edits.push(`Status "${ORDER_STATUS_LABELS[order.status] || order.status}" -> "${ORDER_STATUS_LABELS[body.status] || body.status}"`);
        order.status = body.status;
        if (body.status === 'delivered' && !order.deliveredAt) {
          order.deliveredAt = new Date().toISOString();
        }
      }
      if (typeof body.shippingFee === 'number' && Number.isFinite(body.shippingFee)) {
        const nextShip = Math.max(0, body.shippingFee);
        if (nextShip !== order.shippingFee) edits.push(`Shipping ₹${order.shippingFee} -> ₹${nextShip}`);
        order.shippingFee = nextShip;
      }
      if (typeof body.totalAmount === 'number' && Number.isFinite(body.totalAmount)) {
        const nextTotal = Math.max(0, body.totalAmount);
        if (nextTotal !== order.totalAmount) edits.push(`Total ₹${order.totalAmount} -> ₹${nextTotal}`);
        order.totalAmount = nextTotal;
      }
      order.updatedAt = new Date().toISOString();

      if (edits.length > 0) {
        appendOrderNote(order, {
          author: 'Admin Order Editor',
          message: `Order details edited: ${edits.join(' · ')}`,
          visibility: 'private',
          eventType: 'order_edited',
          createdAt: order.updatedAt,
        });
      }

      if (body.sendEmailNotification && order.email && isValidEmail(order.email)) {
        const rendered = renderBrandedOrderEmail({
          db,
          dirs: {dataDir, uploadsDir, assetsImagesDir},
          order,
          scenario: 'custom_order_email',
          customSubject: body.customEmailSubject?.trim(),
          customBody: body.customEmailMessage?.trim(),
          renderMode: 'cid',
        });
        const log = await dispatchEmail(db, {
          to: order.email,
          subject: rendered.subject,
          text: rendered.text,
          html: rendered.html,
          attachments: rendered.attachments,
          type: 'manual_order_edit',
        });
        appendOrderNote(order, {
          author: 'Admin Emailer',
          message: `Sent edit notification email "${rendered.subject}" to ${order.email} (${log.status}).`,
          visibility: 'private',
          eventType: 'email_sent',
        });
      }

      saveDatabase(db);
      void triggerWebhooks(db, 'order.updated', order);
      res.json({order});
    },
  );

  // 10B. Last-Moment Courier Partner Switch / AWB & Order ID Reassignment (Shiprocket <-> Any Global/India Partner)
  app.patch(
    '/api/admin/orders/:id/courier',
    requireRoles('super_admin', 'order_fulfillment', 'support'),
    async (req, res) => {
      const db = loadDatabase();
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) {
        res.status(404).json({error: 'Order not found.'});
        return;
      }
      const body = req.body as {
        carrierId?: string;
        courierName?: string;
        awbCode?: string;
        trackingUrl?: string;
        estimatedDays?: string;
        status?: OrderStatus;
        shipmentStatus?: 'scheduled' | 'in_transit' | 'delivered';
        orderNumber?: string;
        notifyCustomer?: boolean;
      };

      if (typeof body.orderNumber === 'string' && body.orderNumber.trim()) {
        const cleanedNo = body.orderNumber.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 40);
        if (cleanedNo && cleanedNo !== order.orderNumber.toUpperCase()) {
          if (db.orders.some((o) => o.id !== order.id && o.orderNumber.toUpperCase() === cleanedNo)) {
            res.status(409).json({error: `Order ID "${cleanedNo}" already exists.`});
            return;
          }
          appendOrderNote(order, {
            author: 'Admin Dispatch',
            message: `Order ID changed ${order.orderNumber} -> ${cleanedNo}`,
            visibility: 'private',
            eventType: 'order_edited',
          });
          order.orderNumber = cleanedNo;
        }
      }

      const partners = db.settings.courierPartners || DEFAULT_COURIER_PARTNERS;
      const carrierId = String(body.carrierId || order.shipment?.carrierId || 'shiprocket').trim();
      const matched = partners.find((p) => p.id === carrierId);
      const awbCode =
        String(body.awbCode || '').trim() ||
        order.shipment?.awbCode ||
        `${carrierId.slice(0, 3).toUpperCase()}${crypto.randomInt(10000000, 99999999)}`;
      const template =
        matched?.trackingUrlTemplate || 'https://shiprocket.co/tracking/{{awb}}';
      const trackingUrl =
        String(body.trackingUrl || '').trim() ||
        template.replace('{{awb}}', encodeURIComponent(awbCode)).replace('{awb}', encodeURIComponent(awbCode));
      const courierName =
        String(body.courierName || '').trim() || matched?.name || carrierId.toUpperCase();

      const nextShipStatus =
        body.shipmentStatus ||
        (body.status === 'delivered'
          ? 'delivered'
          : body.status === 'shipped'
            ? 'in_transit'
            : order.shipment?.status || 'scheduled');

      order.shipment = {
        provider: matched?.name || courierName,
        carrierId,
        shipmentId: order.shipment?.shipmentId || `SHP-${Date.now().toString().slice(-6)}`,
        awbCode,
        courierName,
        estimatedDays: String(body.estimatedDays || order.shipment?.estimatedDays || '3–5 business days'),
        trackingUrl,
        status: nextShipStatus,
        syncedWithLiveApi: Boolean(matched?.secretConfigured || order.shipment?.syncedWithLiveApi),
        updatedAt: new Date().toISOString(),
      };
      if (body.status) {
        order.status = body.status;
        if (body.status === 'delivered' && !order.deliveredAt) {
          order.deliveredAt = new Date().toISOString();
        }
      } else if (body.shipmentStatus === 'delivered') {
        order.status = 'delivered';
        if (!order.deliveredAt) {
          order.deliveredAt = new Date().toISOString();
        }
      } else if (order.status === 'processing' || order.status === 'pending') {
        order.status = 'shipped';
      }
      order.updatedAt = new Date().toISOString();
      appendOrderNote(order, {
        author: 'Admin Dispatch',
        message: `Courier assigned/updated to ${courierName} (AWB: ${awbCode}, Order Status: ${ORDER_STATUS_LABELS[order.status] || order.status}).`,
        visibility: 'private',
        eventType: 'courier_assigned',
        createdAt: order.updatedAt,
      });

      if (body.notifyCustomer && order.email && isValidEmail(order.email)) {
        const rendered = renderBrandedOrderEmail({
          db,
          dirs: {dataDir, uploadsDir, assetsImagesDir},
          order,
          scenario: order.status === 'delivered' ? 'delivered' : 'shipped',
          renderMode: 'cid',
        });
        const log = await dispatchEmail(db, {
          to: order.email,
          subject: rendered.subject,
          text: rendered.text,
          html: rendered.html,
          attachments: rendered.attachments,
          type: 'shipping_update',
        });
        appendOrderNote(order, {
          author: 'Admin Emailer',
          message: `Sent courier tracking update email to ${order.email} (${log.status}).`,
          visibility: 'private',
          eventType: 'email_sent',
        });
      }

      if (body.notifyCustomer && order.phone) {
        const smsLog = await sendOrderSms(db, {
          order,
          triggerKey: order.status === 'delivered' ? 'delivered' : 'shipped',
        });
        if (smsLog) {
          appendOrderNote(order, {
            author: 'Admin SMS',
            message: `Sent courier update SMS to ${smsLog.to}: ${smsLog.status}.`,
            visibility: 'private',
            eventType: 'sms_sent',
          });
        }
      }

      saveDatabase(db);
      void triggerWebhooks(db, 'order.updated', order);
      res.json({order});
    },
  );

  // 10B-2. Manual Status Email, Custom Order Email, & Courier API Tracking Sync Endpoints
  app.post(
    '/api/admin/orders/:id/send-status-email',
    requireRoles('super_admin', 'order_fulfillment', 'support'),
    async (req, res) => {
      const db = loadDatabase();
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) {
        res.status(404).json({error: 'Order not found.'});
        return;
      }
      if (!order.email || !isValidEmail(order.email)) {
        res.status(400).json({error: 'Customer order does not have a valid email address.'});
        return;
      }
      const body = (req.body || {}) as {
        status?: OrderStatus;
        customNote?: string;
        updateOrderStatus?: boolean;
      };
      const targetStatus: OrderStatus = body.status || order.status;
      if (body.updateOrderStatus && body.status && body.status !== order.status) {
        const prev = order.status;
        order.status = body.status;
        order.updatedAt = new Date().toISOString();
        if (body.status === 'delivered' && !order.deliveredAt) {
          order.deliveredAt = order.updatedAt;
        }
        appendOrderNote(order, {
          author: 'Admin',
          message: `Status changed "${ORDER_STATUS_LABELS[prev] || prev}" -> "${ORDER_STATUS_LABELS[body.status] || body.status}".`,
          visibility: 'private',
          eventType: 'status_change',
        });
      }

      const rendered = renderBrandedOrderEmail({
        db,
        dirs: {dataDir, uploadsDir, assetsImagesDir},
        order,
        scenario: targetStatus,
        extraTextLines: body.customNote?.trim() ? [body.customNote.trim()] : undefined,
        renderMode: 'cid',
      });
      const log = await dispatchEmail(db, {
        to: order.email,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
        attachments: rendered.attachments,
        type: 'order_status_manual',
      });
      appendOrderNote(order, {
        author: 'Admin Emailer',
        message: `Manually sent "${ORDER_STATUS_LABELS[targetStatus] || targetStatus}" email to ${order.email} (${log.status}).`,
        visibility: 'private',
        eventType: 'email_sent',
      });
      saveDatabase(db);
      res.json({order, log});
    },
  );

  app.post(
    '/api/admin/orders/:id/send-custom-email',
    requireRoles('super_admin', 'order_fulfillment', 'support'),
    async (req, res) => {
      const db = loadDatabase();
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) {
        res.status(404).json({error: 'Order not found.'});
        return;
      }
      if (!order.email || !isValidEmail(order.email)) {
        res.status(400).json({error: 'Customer order does not have a valid email address.'});
        return;
      }
      const body = (req.body || {}) as {
        subject?: string;
        message?: string;
        includeProductTable?: boolean;
      };
      const subject = String(body.subject || '').trim();
      const message = String(body.message || '').trim();
      if (!subject || !message) {
        res.status(400).json({error: 'Email subject and message are required.'});
        return;
      }
      const currentLayout = db.settings.email?.emailLayout;
      const rendered = renderBrandedOrderEmail({
        db,
        dirs: {dataDir, uploadsDir, assetsImagesDir},
        order,
        scenario: 'custom_order_email',
        customSubject: subject,
        customBody: message,
        renderMode: 'cid',
        ...(body.includeProductTable === false && currentLayout
          ? {layoutOverride: {...currentLayout, showOrderItemsTable: false}}
          : {}),
      });
      const log = await dispatchEmail(db, {
        to: order.email,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
        attachments: rendered.attachments,
        type: 'custom_email',
      });
      appendOrderNote(order, {
        author: 'Admin Custom Email',
        message: `Sent custom email "${subject}" to ${order.email} (${log.status}). Message preview: ${message.slice(0, 140)}`,
        visibility: 'private',
        eventType: 'email_sent',
      });
      saveDatabase(db);
      res.json({order, log});
    },
  );

  app.post(
    '/api/admin/orders/:id/send-status-sms',
    requireRoles('super_admin', 'order_fulfillment', 'support'),
    async (req, res) => {
      const db = loadDatabase();
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) {
        res.status(404).json({error: 'Order not found.'});
        return;
      }
      if (!order.phone) {
        res.status(400).json({error: 'Customer order does not have a phone number.'});
        return;
      }
      const body = (req.body || {}) as {
        triggerKey?: SmsTriggerKey;
        customNote?: string;
        updateOrderStatus?: boolean;
      };
      const triggerKey: SmsTriggerKey = body.triggerKey || order.status;
      const statusTriggers: OrderStatus[] = [
        'pending',
        'on_hold',
        'processing',
        'shipped',
        'delivered',
        'cancelled',
        'refunded',
        'partial_refund',
        'failed',
      ];
      if (
        body.updateOrderStatus &&
        statusTriggers.includes(triggerKey as OrderStatus) &&
        triggerKey !== order.status
      ) {
        const prev = order.status;
        order.status = triggerKey as OrderStatus;
        order.updatedAt = new Date().toISOString();
        if (order.status === 'delivered' && !order.deliveredAt) {
          order.deliveredAt = order.updatedAt;
        }
        appendOrderNote(order, {
          author: 'Admin',
          message: `Status changed "${ORDER_STATUS_LABELS[prev] || prev}" -> "${ORDER_STATUS_LABELS[order.status] || order.status}".`,
          visibility: 'private',
          eventType: 'status_change',
        });
      }
      const log = await sendOrderSms(db, {
        order,
        triggerKey,
        customNote: typeof body.customNote === 'string' ? body.customNote.trim().slice(0, 300) : '',
      });
      if (!log) {
        res.status(400).json({
          error: 'SMS is disabled globally or for this event. Turn it ON in Admin -> SMS Providers.',
        });
        return;
      }
      appendOrderNote(order, {
        author: 'Admin SMS',
        message: `Manually triggered "${triggerKey}" SMS to ${log.to} (${log.status}).`,
        visibility: 'private',
        eventType: 'sms_sent',
      });
      saveDatabase(db);
      res.json({order, log});
    },
  );

  app.post(
    '/api/admin/orders/:id/send-custom-sms',
    requireRoles('super_admin', 'order_fulfillment', 'support'),
    async (req, res) => {
      const db = loadDatabase();
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) {
        res.status(404).json({error: 'Order not found.'});
        return;
      }
      const body = (req.body || {}) as {
        phone?: string;
        message?: string;
      };
      const targetPhone = String(body.phone || order.phone || '').trim();
      const message = String(body.message || '').trim().slice(0, 480);
      if (!targetPhone || !message) {
        res.status(400).json({error: 'Recipient phone number and SMS message are required.'});
        return;
      }
      const log = await sendOrderSms(db, {
        order,
        triggerKey: 'custom_broadcast',
        customMessage: message,
        overridePhone: targetPhone,
      });
      if (!log) {
        res.status(400).json({
          error: 'Master SMS or Custom/Broadcast SMS toggle is OFF in Admin -> SMS Providers.',
        });
        return;
      }
      appendOrderNote(order, {
        author: 'Admin Custom SMS',
        message: `Sent custom SMS to ${log.to} (${log.status}): ${message.slice(0, 120)}`,
        visibility: 'private',
        eventType: 'sms_sent',
      });
      saveDatabase(db);
      res.json({order, log});
    },
  );

  app.post(
    '/api/admin/orders/:id/sync-tracking',
    requireRoles('super_admin', 'order_fulfillment', 'support'),
    async (req, res) => {
      const db = loadDatabase();
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) {
        res.status(404).json({error: 'Order not found.'});
        return;
      }
      const syncResult = await syncOrderWithCourierApi({
        db,
        dirs: {dataDir, uploadsDir, assetsImagesDir},
        order,
        getShiprocketToken,
        dispatchEmail,
        actorName: 'Courier API Sync',
      });
      saveDatabase(db);
      if (syncResult.statusChanged) {
        void triggerWebhooks(db, 'order.updated', order);
      }
      res.json(syncResult);
    },
  );

  app.post(
    '/api/admin/orders/sync-all-tracking',
    requireRoles('super_admin', 'order_fulfillment', 'support'),
    async (_req, res) => {
      const db = loadDatabase();
      const activeOrders = db.orders.filter(
        (o) =>
          o.shipment?.awbCode &&
          (o.status === 'pending' ||
            o.status === 'on_hold' ||
            o.status === 'processing' ||
            o.status === 'shipped'),
      );
      let updatedCount = 0;
      let emailedCount = 0;
      const summaries: Array<{orderNumber: string; summary: string; statusChanged: boolean}> = [];
      for (const order of activeOrders) {
        const result = await syncOrderWithCourierApi({
          db,
          dirs: {dataDir, uploadsDir, assetsImagesDir},
          order,
          getShiprocketToken,
          dispatchEmail,
          actorName: 'Bulk Courier Sync',
        });
        if (result.statusChanged) updatedCount++;
        if (result.emailSent) emailedCount++;
        summaries.push({
          orderNumber: order.orderNumber,
          summary: result.summary,
          statusChanged: result.statusChanged,
        });
      }
      saveDatabase(db);
      res.json({
        checkedCount: activeOrders.length,
        updatedCount,
        emailedCount,
        summaries,
      });
    },
  );

  // 10C. Server-Side Courier Partner Secret Vault + Shiprocket Catalog Product Sync + Config Manual PDF
  const secretsFile = path.resolve(dataDir, 'courier-secrets.json');
  const readCourierSecrets = (): Record<string, {secret: string; updatedAt: string}> => {
    try {
      if (fs.existsSync(secretsFile)) {
        return JSON.parse(fs.readFileSync(secretsFile, 'utf8')) as Record<
          string,
          {secret: string; updatedAt: string}
        >;
      }
    } catch {
      // Ignore malformed file
    }
    return {};
  };

  app.get('/api/admin/couriers/secrets-status', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    const vault = readCourierSecrets();
    const partners = db.settings.courierPartners || DEFAULT_COURIER_PARTNERS;
    const statusMap: Record<string, boolean> = {};
    for (const p of partners) {
      const envMatch =
        p.id === 'shiprocket' &&
        Boolean(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD);
      statusMap[p.id] = Boolean(vault[p.id]?.secret || envMatch);
    }
    res.json({configured: statusMap});
  });

  app.post(
    '/api/admin/couriers/secrets',
    requireRoles('super_admin', 'order_fulfillment'),
    (req, res) => {
      const body = req.body as {
        partnerId?: string;
        accountKeyOrId?: string;
        secretCode?: string;
      };
      const partnerId = String(body.partnerId || '').trim();
      if (!partnerId) {
        res.status(400).json({error: 'Courier partnerId is required.'});
        return;
      }
      const db = loadDatabase();
      const partners = [...(db.settings.courierPartners || DEFAULT_COURIER_PARTNERS)];
      const idx = partners.findIndex((p) => p.id === partnerId);
      if (idx !== -1 && typeof body.accountKeyOrId === 'string') {
        partners[idx] = {
          ...partners[idx],
          accountKeyOrId: body.accountKeyOrId.trim(),
          secretConfigured: body.secretCode?.trim()
            ? true
            : partners[idx].secretConfigured,
        };
        db.settings.courierPartners = partners;
      }
      if (typeof body.secretCode === 'string' && body.secretCode.trim()) {
        const vault = readCourierSecrets();
        vault[partnerId] = {
          secret: body.secretCode.trim(),
          updatedAt: new Date().toISOString(),
        };
        fs.writeFileSync(secretsFile, JSON.stringify(vault, null, 2), 'utf8');
        if (idx !== -1) {
          partners[idx] = {...partners[idx], secretConfigured: true};
          db.settings.courierPartners = partners;
        }
      }
      saveDatabase(db);
      res.json({saved: true, partnerId, configured: true});
    },
  );

  const syncSingleProductToShiprocket = async (
    db: ExtendedStoreDatabase,
    product: Product,
    vault: Record<string, {secret: string; updatedAt: string}>,
  ): Promise<{syncedLive: boolean; shiprocketProductId: string}> => {
    const srPartner = (db.settings.courierPartners || DEFAULT_COURIER_PARTNERS).find(
      (p) => p.id === 'shiprocket',
    );
    const email = (process.env.SHIPROCKET_EMAIL || srPartner?.accountKeyOrId || '').trim();
    const password = (process.env.SHIPROCKET_PASSWORD || vault.shiprocket?.secret || '').trim();

    let syncedLive = false;
    let shiprocketProductId =
      product.shiprocketSync?.shiprocketProductId || `SR-PRD-${product.sku}`;

    if (email && password) {
      try {
        const authRes = await fetch('https://apiv2.shiprocket.in/v1/external/auth/login', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({email, password}),
        });
        if (authRes.ok) {
          const authData = (await authRes.json()) as {token?: string};
          if (authData.token) {
            const createRes = await fetch('https://apiv2.shiprocket.in/v1/external/products', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${authData.token}`,
              },
              body: JSON.stringify({
                name: product.name,
                category_code: 'default',
                type: 'Single',
                qty: product.stock,
                sku: product.sku,
                description: product.shortDescription || product.name,
                mrp: product.regularPrice,
                selling_price: product.salePrice,
                cost_price: product.salePrice,
                weight: product.weightKg ?? db.settings.shiprocket.defaultWeightKg ?? 0.35,
                length: product.shiprocketSync?.lengthCm ?? db.settings.shiprocket.defaultLengthCm ?? 15,
                width: product.shiprocketSync?.breadthCm ?? db.settings.shiprocket.defaultBreadthCm ?? 12,
                height: product.shiprocketSync?.heightCm ?? db.settings.shiprocket.defaultHeightCm ?? 8,
                hsn: product.shiprocketSync?.hsnCode || '71179090',
                status: product.status === 'published' ? 1 : 0,
              }),
            });
            if (createRes.ok) {
              const pData = (await createRes.json()) as {id?: number | string};
              if (pData.id) shiprocketProductId = String(pData.id);
              syncedLive = true;
            }
          }
        }
      } catch {
        // Fallback to queued sync record below
      }
    }

    product.shiprocketSync = {
      enabled: true,
      hsnCode: product.shiprocketSync?.hsnCode || '71179090',
      lengthCm: product.shiprocketSync?.lengthCm ?? db.settings.shiprocket.defaultLengthCm ?? 15,
      breadthCm: product.shiprocketSync?.breadthCm ?? db.settings.shiprocket.defaultBreadthCm ?? 12,
      heightCm: product.shiprocketSync?.heightCm ?? db.settings.shiprocket.defaultHeightCm ?? 8,
      shiprocketProductId,
      lastSyncedAt: new Date().toISOString(),
      syncStatus: syncedLive ? 'synced' : 'queued',
    };

    return {syncedLive, shiprocketProductId};
  };

  app.post(
    '/api/admin/products/:id/shiprocket-sync',
    requireRoles('super_admin', 'catalog_manager', 'order_fulfillment'),
    async (req, res) => {
      const db = loadDatabase();
      const product = db.products.find((p) => p.id === req.params.id);
      if (!product) {
        res.status(404).json({error: 'Product not found.'});
        return;
      }
      const vault = readCourierSecrets();
      const result = await syncSingleProductToShiprocket(db, product, vault);
      saveDatabase(db);
      res.json({product, ...result});
    },
  );

  app.post(
    '/api/admin/products/shiprocket-sync-all',
    requireRoles('super_admin', 'catalog_manager', 'order_fulfillment'),
    async (_req, res) => {
      const db = loadDatabase();
      const vault = readCourierSecrets();
      let liveCount = 0;
      let queuedCount = 0;
      for (const product of db.products) {
        if (product.status === 'published') {
          const resSync = await syncSingleProductToShiprocket(db, product, vault);
          if (resSync.syncedLive) liveCount++;
          else queuedCount++;
        }
      }
      saveDatabase(db);
      res.json({
        totalSynced: liveCount + queuedCount,
        liveCount,
        queuedCount,
        syncedAt: new Date().toISOString(),
      });
    },
  );

  app.get('/api/admin/config-manual.pdf', requireAdmin, async (_req, res) => {
    const db = loadDatabase();
    const buf = await generateConfigurationManualPdfBuffer(db.settings);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Store-Shiprocket-Courier-Configuration-Manual.pdf"',
    );
    res.send(buf);
  });

  // 11. Order Refunds & Private/Customer Notes & Delivery Review Email Trigger
  app.post(
    '/api/admin/orders/:id/refund',
    requireRoles('super_admin', 'order_fulfillment'),
    async (req, res) => {
      const db = loadDatabase();
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) {
        res.status(404).json({error: 'Order not found.'});
        return;
      }
      const body = req.body as {amount?: number; reason?: string; restock?: boolean};
      const amount = Math.max(1, Number(body.amount || 0));
      const alreadyRefunded = order.refundedAmount || 0;
      const maxRemaining = Math.max(0, order.totalAmount - alreadyRefunded);
      if (amount > maxRemaining) {
        res.status(400).json({error: `Maximum refundable balance is ₹${maxRemaining}.`});
        return;
      }
      const refund: OrderRefund = {
        id: `ref-${crypto.randomUUID().slice(0, 8)}`,
        amount,
        reason: String(body.reason || 'Customer refund processed').trim(),
        createdBy: 'Admin',
        createdAt: new Date().toISOString(),
      };
      order.refunds = order.refunds || [];
      order.refunds.unshift(refund);
      order.refundedAmount = alreadyRefunded + amount;
      if (order.refundedAmount >= order.totalAmount) {
        order.status = 'refunded';
      } else {
        order.status = 'partial_refund';
      }
      order.updatedAt = refund.createdAt;
      appendOrderNote(order, {
        author: 'Admin Refund Desk',
        message: `Processed ${order.status === 'partial_refund' ? 'partial' : 'full'} refund of ₹${amount}. Reason: ${refund.reason}${body.restock ? ' · Items restocked' : ''}.`,
        visibility: 'private',
        eventType: 'refund',
        createdAt: refund.createdAt,
      });

      if (body.restock) {
        for (const it of order.items) {
          if (it.isFreeGift) continue;
          const p = db.products.find((pr) => pr.id === it.productId);
          if (p) p.stock += it.quantity;
        }
      }

      if (order.email && isValidEmail(order.email)) {
        const rendered = renderBrandedOrderEmail({
          db,
          dirs: {dataDir, uploadsDir, assetsImagesDir},
          order,
          scenario: order.status === 'partial_refund' ? 'partial_refund' : 'refunded',
          extraTextLines: [`Refund Amount: ₹${amount}`, `Reason: ${refund.reason}`],
          renderMode: 'cid',
        });
        const log = await dispatchEmail(db, {
          to: order.email,
          subject: rendered.subject,
          text: rendered.text,
          html: rendered.html,
          attachments: rendered.attachments,
          type: 'refund',
        });
        appendOrderNote(order, {
          author: 'Admin Emailer',
          message: `Sent refund notification email to ${order.email} (${log.status}).`,
          visibility: 'private',
          eventType: 'email_sent',
        });
      }

      if (order.phone) {
        const smsLog = await sendOrderSms(db, {
          order,
          triggerKey: order.status === 'partial_refund' ? 'partial_refund' : 'refunded',
          refundAmount: amount,
        });
        if (smsLog) {
          appendOrderNote(order, {
            author: 'Admin SMS',
            message: `Sent refund SMS to ${smsLog.to} (${smsLog.status}).`,
            visibility: 'private',
            eventType: 'sms_sent',
          });
        }
      }

      saveDatabase(db);
      void triggerWebhooks(db, 'order.refunded', {order, refund});
      res.json({order});
    },
  );

  app.post(
    '/api/admin/orders/:id/notes',
    requireRoles('super_admin', 'order_fulfillment', 'support'),
    async (req, res) => {
      const db = loadDatabase();
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) {
        res.status(404).json({error: 'Order not found.'});
        return;
      }
      const body = req.body as {message?: string; visibility?: 'private' | 'customer'};
      const message = String(body.message || '').trim();
      if (!message) {
        res.status(400).json({error: 'Note message cannot be empty.'});
        return;
      }
      const visibility = body.visibility === 'customer' ? 'customer' : 'private';
      const note = appendOrderNote(order, {
        author: 'Admin',
        message,
        visibility,
        eventType: visibility === 'customer' ? 'customer_note' : 'private_note',
      });

      if (visibility === 'customer' && order.email && isValidEmail(order.email)) {
        const rendered = renderBrandedOrderEmail({
          db,
          dirs: {dataDir, uploadsDir, assetsImagesDir},
          order,
          scenario: 'custom_order_email',
          customSubject: `Note on Order ${order.orderNumber} — ${db.settings.websiteName}`,
          customBody: `Namaste ${order.customerName},\n\nNote regarding your order ${order.orderNumber}:\n${message}`,
          renderMode: 'cid',
        });
        await dispatchEmail(db, {
          to: order.email,
          subject: rendered.subject,
          text: rendered.text,
          html: rendered.html,
          attachments: rendered.attachments,
          type: 'shipping_update',
        });
      }
      saveDatabase(db);
      res.json({order, note});
    },
  );

  app.post(
    '/api/admin/orders/:id/send-review-email',
    requireRoles('super_admin', 'order_fulfillment', 'support'),
    async (req, res) => {
      const db = loadDatabase();
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order || !order.email || !isValidEmail(order.email)) {
        res.status(400).json({error: 'Order or valid customer email not found.'});
        return;
      }
      if (!order.reviewVerificationToken) {
        order.reviewVerificationToken = crypto.randomBytes(16).toString('hex');
      }
      order.reviewVerificationSentAt = new Date().toISOString();
      const verifyUrl = `${getBaseAppUrl()}/?reviewToken=${order.reviewVerificationToken}&order=${encodeURIComponent(order.orderNumber)}`;
      const rendered = renderBrandedOrderEmail({
        db,
        dirs: {dataDir, uploadsDir, assetsImagesDir},
        order,
        scenario: 'review_verification',
        customBody: `Namaste ${order.customerName},\n\nWe hope your sacred items from order ${order.orderNumber} arrived safely!\nSubmit your verified buyer review here:\n${verifyUrl}`,
        renderMode: 'cid',
      });
      const log = await dispatchEmail(db, {
        to: order.email,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
        attachments: rendered.attachments,
        type: 'review_verification',
      });
      appendOrderNote(order, {
        author: 'Admin Emailer',
        message: `Sent review verification email to ${order.email} (${log.status}).`,
        visibility: 'private',
        eventType: 'email_sent',
      });
      saveDatabase(db);
      res.json({sent: true, verifyUrl, order});
    },
  );

  // Printable Home Shipping Label
  app.get('/api/admin/orders/:id/shipping-label', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const order = db.orders.find(
      (o) => o.id === req.params.id || o.orderNumber.toUpperCase() === req.params.id.toUpperCase(),
    );
    if (!order) {
      res.status(404).send('Order not found');
      return;
    }
    const storeName = escapeHtml(db.settings.websiteName || 'Advitya Sanatani Store');
    const storeAddr = escapeHtml(db.settings.invoice.storeAddress || 'Varanasi, UP 221001');
    const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Shipping Label — ${escapeHtml(order.orderNumber)}</title>
<style>
  body { font-family: Arial, sans-serif; margin: 24px; color: #111; }
  .label { width: 420px; border: 2px solid #111; padding: 18px; }
  .row { display: flex; justify-content: space-between; border-bottom: 1px dashed #666; padding: 8px 0; }
  .big { font-size: 20px; font-weight: bold; }
  .barcode { margin-top: 14px; padding: 10px; background: #f3f3f3; text-align: center; font-family: monospace; font-size: 16px; letter-spacing: 3px; border: 1px solid #ccc; }
  @media print { .no-print { display: none; } }
</style>
</head>
<body>
  <button class="no-print" onclick="window.print()" style="margin-bottom:16px;padding:8px 16px;background:#7A241D;color:#fff;border:none;border-radius:4px;cursor:pointer;">Print Shipping Label</button>
  <div class="label">
    <div class="row">
      <div><strong>FROM: ${storeName}</strong><br/><small>${storeAddr}</small></div>
      <div style="text-align:right;"><strong>${order.paymentMethod === 'cod' ? 'COD' : 'PREPAID'}</strong><br/><small>₹${order.totalAmount}</small></div>
    </div>
    <div style="padding:12px 0; border-bottom: 1px dashed #666;">
      <small>DELIVER TO:</small>
      <div class="big">${escapeHtml(order.customerName)}</div>
      <div>${escapeHtml(order.address)}</div>
      <div>${escapeHtml(order.city)}, ${escapeHtml(order.state)} — <strong>${escapeHtml(order.pinCode)}</strong></div>
      <div>${escapeHtml(order.country || 'India')} | Ph: ${escapeHtml(order.phone)}</div>
    </div>
    <div class="row">
      <div>Order: <strong>${escapeHtml(order.orderNumber)}</strong></div>
      <div>Carrier: <strong>${escapeHtml(order.shipment?.courierName || 'Shiprocket Surface')}</strong></div>
    </div>
    <div class="barcode">${escapeHtml(order.shipment?.awbCode || order.orderNumber)}</div>
  </div>
</body>
</html>`;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  });

  // 12. CSV Import/Export & Bulk Actions for Products & Orders
  app.get('/api/admin/products/export.csv', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    const headers = [
      'id',
      'sku',
      'name',
      'category',
      'productType',
      'regularPrice',
      'salePrice',
      'stock',
      'lowStockThreshold',
      'backorderMode',
      'weightKg',
      'shippingClass',
      'taxClass',
      'taxMode',
      'tags',
      'featured',
      'status',
    ];
    const lines = [headers.join(',')];
    for (const p of db.products) {
      lines.push(
        [
          p.id,
          p.sku,
          p.name,
          p.category,
          p.productType || 'simple',
          p.regularPrice,
          p.salePrice,
          p.stock,
          p.lowStockThreshold ?? 5,
          p.backorderMode || 'deny',
          p.weightKg ?? 0.35,
          p.shippingClass || '',
          p.taxClass || 'standard',
          p.taxMode || 'inclusive',
          (p.tags || []).join('|'),
          p.featured ? 'true' : 'false',
          p.status,
        ]
          .map(csvEscapeCell)
          .join(','),
      );
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="products-catalog.csv"');
    res.send(lines.join('\n'));
  });

  app.post(
    '/api/admin/products/import.csv',
    requireRoles('super_admin', 'catalog_manager'),
    (req, res) => {
      const csvText = String((req.body as {csv?: unknown}).csv || '');
      const rows = parseCsvRows(csvText);
      if (rows.length === 0) {
        res.status(400).json({error: 'CSV file is empty or invalid.'});
        return;
      }
      const db = loadDatabase();
      let created = 0;
      let updated = 0;
      const now = new Date().toISOString();

      for (const row of rows) {
        const match = db.products.find(
          (p) => (row.id && p.id === row.id) || (row.sku && p.sku === row.sku),
        );
        if (match) {
          if (row.name) match.name = row.name;
          if (row.category) match.category = row.category;
          if (row.regularPrice && Number.isFinite(Number(row.regularPrice))) {
            match.regularPrice = Math.max(1, Number(row.regularPrice));
          }
          if (row.salePrice && Number.isFinite(Number(row.salePrice))) {
            match.salePrice = Math.max(1, Number(row.salePrice));
          }
          if (row.stock !== undefined && row.stock !== '' && Number.isFinite(Number(row.stock))) {
            match.stock = Math.max(0, Math.floor(Number(row.stock)));
          }
          if (row.tags) match.tags = row.tags.split('|').map((t) => t.trim()).filter(Boolean);
          if (row.taxMode) match.taxMode = row.taxMode as Product['taxMode'];
          if (row.taxClass) match.taxClass = row.taxClass;
          if (row.backorderMode) match.backorderMode = row.backorderMode as Product['backorderMode'];
          if (row.status === 'draft' || row.status === 'published') match.status = row.status;
          if (row.featured === 'true' || row.featured === 'false') match.featured = row.featured === 'true';
          match.updatedAt = now;
          updated++;
        } else if (row.name) {
          const resolvedSlug = resolveUniqueProductSlug(db.products, row.slug || row.name);
          db.products.unshift({
            id: row.id || `prod-${crypto.randomUUID().slice(0, 8)}`,
            name: row.name,
            slug: resolvedSlug,
            sku: row.sku || `SKU-${Date.now().toString().slice(-5)}`,
            category: row.category || 'Rudraksha',
            productType: (row.productType as Product['productType']) || 'simple',
            regularPrice: Math.max(1, Number(row.regularPrice || 999)),
            salePrice: Math.max(1, Number(row.salePrice || row.regularPrice || 999)),
            stock: Math.max(0, Math.floor(Number(row.stock || 10))),
            lowStockThreshold: Number(row.lowStockThreshold || 5),
            backorderMode: (row.backorderMode as Product['backorderMode']) || 'deny',
            weightKg: Number(row.weightKg || 0.35),
            shippingClass: row.shippingClass || '',
            taxClass: row.taxClass || 'standard',
            taxMode: (row.taxMode as Product['taxMode']) || 'inclusive',
            tags: row.tags ? row.tags.split('|').map((t) => t.trim()).filter(Boolean) : [],
            origin: 'Himalayan Nepal',
            weightOrSize: 'Standard',
            badge: 'Authentic',
            shortDescription: row.name,
            description: row.name,
            ritualNote: 'Cleanse gently before altar placement.',
            imageUrl: '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg',
            galleryUrls: ['/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg'],
            variants: [{id: 'var-standard', label: 'Standard Edition', priceDelta: 0}],
            prepaidBonusEligible: true,
            featured: row.featured === 'true',
            status: (row.status === 'draft' ? 'draft' : 'published') as ProductStatus,
            createdAt: now,
            updatedAt: now,
          });
          created++;
        }
      }
      saveDatabase(db);
      res.json({created, updated, totalProducts: db.products.length});
    },
  );

  app.post(
    '/api/admin/products/bulk',
    requireRoles('super_admin', 'catalog_manager'),
    (req, res) => {
      const body = req.body as {
        productIds?: string[];
        action?: 'publish' | 'draft' | 'delete' | 'price_percent' | 'set_stock' | 'set_category';
        value?: string | number;
      };
      const ids = Array.isArray(body.productIds) ? body.productIds : [];
      if (ids.length === 0) {
        res.status(400).json({error: 'Select at least one product.'});
        return;
      }
      const db = loadDatabase();
      let affected = 0;
      if (body.action === 'delete') {
        const before = db.products.length;
        db.products = db.products.filter((p) => !ids.includes(p.id));
        affected = before - db.products.length;
      } else {
        for (const p of db.products) {
          if (!ids.includes(p.id)) continue;
          if (body.action === 'publish') p.status = 'published';
          else if (body.action === 'draft') p.status = 'draft';
          else if (body.action === 'set_stock') p.stock = Math.max(0, Math.floor(Number(body.value || 0)));
          else if (body.action === 'set_category' && body.value) p.category = String(body.value).trim();
          else if (body.action === 'price_percent') {
            const pct = Number(body.value || 0);
            p.salePrice = Math.max(1, Math.round(p.salePrice * (1 + pct / 100)));
          }
          p.updatedAt = new Date().toISOString();
          affected++;
        }
      }
      saveDatabase(db);
      res.json({affected, products: db.products});
    },
  );

  // Orders CSV Export & Import (create OR correct existing orders by orderNumber)
  app.get('/api/admin/orders/export.csv', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    const headers = [
      'orderNumber',
      'customerName',
      'phone',
      'email',
      'address',
      'city',
      'state',
      'country',
      'pinCode',
      'paymentMethod',
      'paymentGatewayId',
      'couponCode',
      'couponDiscount',
      'shippingFee',
      'taxAmount',
      'totalAmount',
      'status',
      'awbCode',
      'courierName',
      'itemsSummary',
      'createdAt',
    ];
    const lines = [headers.join(',')];
    for (const o of db.orders) {
      const itemsSummary = o.items
        .map((it) => `${it.sku}:${it.quantity}@${it.unitPrice}`)
        .join('; ');
      lines.push(
        [
          o.orderNumber,
          o.customerName,
          o.phone,
          o.email,
          o.address,
          o.city,
          o.state,
          o.country || 'India',
          o.pinCode,
          o.paymentMethod,
          o.paymentGatewayId,
          o.couponCode || '',
          o.couponDiscount || 0,
          o.shippingFee,
          o.taxAmount || 0,
          o.totalAmount,
          o.status,
          o.shipment?.awbCode || '',
          o.shipment?.courierName || '',
          itemsSummary,
          o.createdAt,
        ]
          .map(csvEscapeCell)
          .join(','),
      );
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="orders-export.csv"');
    res.send(lines.join('\n'));
  });

  app.post(
    '/api/admin/orders/import.csv',
    requireRoles('super_admin', 'order_fulfillment'),
    (req, res) => {
      const csvText = String((req.body as {csv?: unknown}).csv || '');
      const rows = parseCsvRows(csvText);
      if (rows.length === 0) {
        res.status(400).json({error: 'Order CSV file is empty or invalid.'});
        return;
      }
      const db = loadDatabase();
      let created = 0;
      let updated = 0;

      for (const row of rows) {
        const orderNo = (row.orderNumber || '').trim().toUpperCase();
        const existing = orderNo
          ? db.orders.find((o) => o.orderNumber.toUpperCase() === orderNo)
          : undefined;
        if (existing) {
          if (row.customerName) existing.customerName = row.customerName;
          if (row.phone) existing.phone = row.phone;
          if (row.email) existing.email = row.email;
          if (row.address) existing.address = row.address;
          if (row.city) existing.city = row.city;
          if (row.state) existing.state = row.state;
          if (row.pinCode) existing.pinCode = row.pinCode;
          if (row.totalAmount && Number.isFinite(Number(row.totalAmount))) {
            existing.totalAmount = Math.max(0, Number(row.totalAmount));
          }
          if (row.shippingFee && Number.isFinite(Number(row.shippingFee))) {
            existing.shippingFee = Math.max(0, Number(row.shippingFee));
          }
          if (
            row.status &&
            [
              'pending',
              'on_hold',
              'processing',
              'shipped',
              'delivered',
              'cancelled',
              'refunded',
              'partial_refund',
              'failed',
            ].includes(row.status)
          ) {
            existing.status = row.status as OrderStatus;
            if (row.status === 'delivered' && !existing.deliveredAt) {
              existing.deliveredAt = new Date().toISOString();
            }
          }
          if (row.awbCode) {
            existing.shipment = {
              provider: 'Shiprocket',
              shipmentId: existing.shipment?.shipmentId || `SR-CSV-${Date.now().toString().slice(-5)}`,
              awbCode: row.awbCode,
              courierName: row.courierName || existing.shipment?.courierName || 'Shiprocket Courier',
              estimatedDays: '3–5 business days',
              trackingUrl: `https://shiprocket.co/tracking/${row.awbCode}`,
              status: existing.status === 'delivered' ? 'delivered' : 'in_transit',
              syncedWithLiveApi: false,
            };
          }
          existing.updatedAt = new Date().toISOString();
          updated++;
        } else if (row.customerName && row.phone) {
          const newOrderNumber = orderNo || `ORD-${db.nextOrderSeq++}`;
          const total = Math.max(0, Number(row.totalAmount || 0));
          db.orders.unshift({
            id: crypto.randomUUID(),
            orderNumber: newOrderNumber,
            customerName: row.customerName,
            phone: row.phone,
            email: row.email || '',
            address: row.address || 'Imported via CSV',
            city: row.city || 'Varanasi',
            state: row.state || 'UP',
            country: row.country || 'India',
            pinCode: row.pinCode || '221001',
            gotraNote: '',
            paymentMethod: row.paymentMethod === 'cod' ? 'cod' : 'prepaid',
            paymentGatewayId: (row.paymentGatewayId as IndianGatewayId) || 'upi_direct',
            paymentGatewayName: 'CSV Imported Order',
            displayCurrency: 'INR',
            items: [
              {
                productId: 'csv-item',
                productName: row.itemsSummary || 'Imported Order Line',
                sku: 'CSV-ITEM',
                variantLabel: 'Imported',
                unitPrice: total,
                quantity: 1,
                lineTotal: total,
                imageUrl: '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg',
              },
            ],
            subtotal: total,
            savings: 0,
            shippingFee: Number(row.shippingFee || 0),
            taxAmount: Number(row.taxAmount || 0),
            totalAmount: total,
            status: (row.status as OrderStatus) || 'processing',
            source: 'csv_import',
            createdAt: row.createdAt || new Date().toISOString(),
          });
          created++;
        }
      }
      saveDatabase(db);
      res.json({created, updated, orders: db.orders});
    },
  );

  // 13. Coupons CRUD
  app.get('/api/admin/coupons', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({coupons: db.coupons});
  });

  app.post('/api/admin/coupons', requireRoles('super_admin', 'catalog_manager'), (req, res) => {
    const body = req.body as Partial<Coupon>;
    const code = String(body.code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!code) {
      res.status(400).json({error: 'Coupon code is required (letters/numbers only).'});
      return;
    }
    const db = loadDatabase();
    if (db.coupons.some((c) => c.code.toUpperCase() === code)) {
      res.status(409).json({error: `Coupon ${code} already exists.`});
      return;
    }
    const coupon: Coupon = {
      id: `cpn-${crypto.randomUUID().slice(0, 8)}`,
      code,
      description: String(body.description || '').trim(),
      discountType: body.discountType || 'percentage',
      amount: Math.max(1, Number(body.amount || 10)),
      eligibility: body.eligibility || 'all',
      eligibilityOrderCount: Math.max(1, Number(body.eligibilityOrderCount || 1)),
      maxUses: Math.max(0, Number(body.maxUses ?? 100)),
      usedCount: 0,
      minSpend: Math.max(0, Number(body.minSpend || 0)),
      freeShipping: Boolean(body.freeShipping),
      applicableProductIds: Array.isArray(body.applicableProductIds) ? body.applicableProductIds : [],
      expiresAt: body.expiresAt ? String(body.expiresAt) : '',
      enabled: body.enabled !== false,
      createdAt: new Date().toISOString(),
    };
    db.coupons.unshift(coupon);
    saveDatabase(db);
    res.status(201).json({coupon});
  });

  app.patch('/api/admin/coupons/:id', requireRoles('super_admin', 'catalog_manager'), (req, res) => {
    const db = loadDatabase();
    const coupon = db.coupons.find((c) => c.id === req.params.id);
    if (!coupon) {
      res.status(404).json({error: 'Coupon not found.'});
      return;
    }
    const body = req.body as Partial<Coupon>;
    if (typeof body.enabled === 'boolean') coupon.enabled = body.enabled;
    if (typeof body.amount === 'number') coupon.amount = Math.max(1, body.amount);
    if (typeof body.minSpend === 'number') coupon.minSpend = Math.max(0, body.minSpend);
    if (typeof body.freeShipping === 'boolean') coupon.freeShipping = body.freeShipping;
    saveDatabase(db);
    res.json({coupon});
  });

  app.delete('/api/admin/coupons/:id', requireRoles('super_admin', 'catalog_manager'), (req, res) => {
    const db = loadDatabase();
    db.coupons = db.coupons.filter((c) => c.id !== req.params.id);
    saveDatabase(db);
    res.json({deleted: true});
  });

  // 14. Multi-Role Admin Users Management (Super Admin creates Catalog Manager, Order Fulfillment, Support, etc.)
  app.get('/api/admin/team', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({
      adminUsers: db.adminUsers.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        active: u.active,
        totpEnabled: Boolean(u.totpEnabled),
        lastLoginAt: u.lastLoginAt,
        createdAt: u.createdAt,
      })),
    });
  });

  app.post('/api/admin/team', requireRoles('super_admin'), (req, res) => {
    const body = req.body as {
      name?: string;
      email?: string;
      password?: string;
      role?: AdminRole;
    };
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '').trim();
    const allowedRoles: AdminRole[] = [
      'super_admin',
      'catalog_manager',
      'order_fulfillment',
      'support',
    ];
    const role: AdminRole = allowedRoles.includes(body.role as AdminRole)
      ? (body.role as AdminRole)
      : 'catalog_manager';

    if (!name || !isValidEmail(email) || password.length < 6) {
      res.status(400).json({
        error: 'Name, valid email address, and password (6+ characters) are required.',
      });
      return;
    }
    if (email === 'demo@demo.com') {
      res.status(400).json({
        error: 'The reserved demo@demo.com email cannot be used for admin accounts.',
      });
      return;
    }

    const db = loadDatabase();
    if (
      db.adminUsers.some((u) => u.email.toLowerCase() === email) ||
      db.adminCredential?.email?.toLowerCase() === email
    ) {
      res.status(409).json({error: 'An admin user with this email already exists.'});
      return;
    }

    const {salt, hash} = hashPassword(password);
    const created: AdminUserRecord = {
      id: `adm-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      role,
      active: true,
      totpEnabled: false,
      salt,
      hash,
      createdAt: new Date().toISOString(),
    };
    db.adminUsers.push(created);
    saveDatabase(db);
    res.status(201).json({
      adminUser: {
        id: created.id,
        name: created.name,
        email: created.email,
        role: created.role,
        active: created.active,
        totpEnabled: false,
        createdAt: created.createdAt,
      },
    });
  });

  app.patch('/api/admin/team/:id', requireRoles('super_admin'), (req, res) => {
    const db = loadDatabase();
    const user = db.adminUsers.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({error: 'Admin user not found.'});
      return;
    }
    const body = req.body as {active?: boolean; role?: AdminRole};
    if (typeof body.active === 'boolean') user.active = body.active;
    if (
      body.role &&
      ['super_admin', 'catalog_manager', 'order_fulfillment', 'support'].includes(body.role)
    ) {
      user.role = body.role;
    }
    saveDatabase(db);
    res.json({
      adminUser: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        active: user.active,
        createdAt: user.createdAt,
      },
    });
  });

  app.delete('/api/admin/team/:id', requireRoles('super_admin'), (req, res) => {
    const db = loadDatabase();
    db.adminUsers = db.adminUsers.filter((u) => u.id !== req.params.id);
    saveDatabase(db);
    res.json({deleted: true});
  });

  // 15. CMS Posts & Pages (Text, Images, Video + App Sync API)
  app.get('/api/pages', (_req, res) => {
    const db = loadDatabase();
    res.json({pages: db.pages.filter((p) => p.status === 'published')});
  });

  app.get('/api/pages/:slug', (req, res) => {
    const db = loadDatabase();
    const rawKey = decodeURIComponent(req.params.slug || '')
      .trim()
      .replace(/^\/+|\/+$/g, '')
      .toLowerCase();
    const page = db.pages.find(
      (p) =>
        p.status === 'published' &&
        (p.slug.toLowerCase() === rawKey ||
          p.id === req.params.slug ||
          (p.customPermalink && p.customPermalink.replace(/^\/+|\/+$/g, '').toLowerCase() === rawKey)),
    );
    if (!page) {
      res.status(404).json({error: 'Page or post not found.'});
      return;
    }
    res.json({page});
  });

  app.get('/api/admin/pages', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({pages: db.pages});
  });

  const cleanPagePermalink = (val: unknown): string | undefined => {
    const cleaned = String(val || '')
      .trim()
      .replace(/^\/+|\/+$/g, '')
      .replace(/\s+/g, '-')
      .replace(/[^a-zA-Z0-9/_-]/g, '')
      .toLowerCase();
    return cleaned || undefined;
  };

  app.post('/api/admin/pages', requireRoles('super_admin', 'catalog_manager'), (req, res) => {
    const body = req.body as Partial<CmsPostPage>;
    const title = String(body.title || '').trim();
    if (!title) {
      res.status(400).json({error: 'Page/post title is required.'});
      return;
    }
    if (body.featuredImageUrl && !isSafeImageUrl(body.featuredImageUrl)) {
      res.status(400).json({error: 'Invalid featured image URL.'});
      return;
    }
    if (body.videoUrl && !isSafeImageUrl(body.videoUrl)) {
      res.status(400).json({error: 'Invalid video URL.'});
      return;
    }
    const db = loadDatabase();
    let slug = sanitizeSlug(String(body.slug || title));
    if (db.pages.some((p) => p.slug === slug)) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }
    const now = new Date().toISOString();
    const created: CmsPostPage = {
      id: `pg-${crypto.randomUUID().slice(0, 8)}`,
      title,
      slug,
      customPermalink: cleanPagePermalink(body.customPermalink),
      type: body.type === 'post' ? 'post' : 'page',
      status: body.status === 'draft' ? 'draft' : 'published',
      stylePresetId:
        typeof body.stylePresetId === 'number'
          ? Math.max(1, Math.min(100, Math.round(body.stylePresetId)))
          : undefined,
      excerpt: String(body.excerpt || '').trim(),
      content: String(body.content || '').trim(),
      featuredImageUrl: String(body.featuredImageUrl || '').trim(),
      videoUrl: String(body.videoUrl || '').trim(),
      blocks: Array.isArray(body.blocks) ? body.blocks : [],
      elementorSections: Array.isArray(body.elementorSections) ? body.elementorSections : [],
      showSideIcons: body.showSideIcons !== false,
      leftIconKey: body.leftIconKey || 'default_ornament',
      rightIconKey: body.rightIconKey || 'default_ornament',
      leftIconUrl: String(body.leftIconUrl || '').trim(),
      rightIconUrl: String(body.rightIconUrl || '').trim(),
      seoTitle: String(body.seoTitle || title).trim(),
      seoDescription: String(body.seoDescription || body.excerpt || '').trim(),
      appSyncEnabled: body.appSyncEnabled !== false,
      createdAt: now,
      updatedAt: now,
    };
    db.pages.unshift(created);
    saveDatabase(db);
    res.status(201).json({page: created});
  });

  app.put('/api/admin/pages/:id', requireRoles('super_admin', 'catalog_manager'), (req, res) => {
    const db = loadDatabase();
    const idx = db.pages.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({error: 'Page not found.'});
      return;
    }
    const existing = db.pages[idx];
    const body = req.body as Partial<CmsPostPage>;
    if (body.featuredImageUrl && !isSafeImageUrl(body.featuredImageUrl)) {
      res.status(400).json({error: 'Invalid featured image URL.'});
      return;
    }
    const updated: CmsPostPage = {
      ...existing,
      ...body,
      id: existing.id,
      customPermalink:
        body.customPermalink !== undefined
          ? cleanPagePermalink(body.customPermalink)
          : existing.customPermalink,
      stylePresetId:
        typeof body.stylePresetId === 'number'
          ? Math.max(1, Math.min(100, Math.round(body.stylePresetId)))
          : body.stylePresetId === undefined
            ? existing.stylePresetId
            : undefined,
      slug: body.slug ? sanitizeSlug(body.slug) : existing.slug,
      updatedAt: new Date().toISOString(),
    };
    db.pages[idx] = updated;
    saveDatabase(db);
    res.json({page: updated});
  });

  app.post('/api/admin/pages/:id/duplicate', requireRoles('super_admin', 'catalog_manager'), (req, res) => {
    const db = loadDatabase();
    const idx = db.pages.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({error: 'Page not found.'});
      return;
    }
    const src = db.pages[idx];
    const suffix = crypto.randomBytes(2).toString('hex');
    const now = new Date().toISOString();
    const cloned: CmsPostPage = {
      ...src,
      id: `pg-${crypto.randomUUID().slice(0, 8)}`,
      title: `${src.title} (Copy)`,
      slug: `${src.slug}-copy-${suffix}`,
      customPermalink: src.customPermalink ? `${src.customPermalink}-copy-${suffix}` : undefined,
      status: 'draft',
      blocks: Array.isArray(src.blocks)
        ? src.blocks.map((b) => ({...b, id: `blk-${crypto.randomUUID().slice(0, 6)}`}))
        : [],
      elementorSections: Array.isArray(src.elementorSections)
        ? src.elementorSections.map((sec) => ({
            ...sec,
            id: `el-${crypto.randomUUID().slice(0, 6)}`,
          }))
        : [],
      createdAt: now,
      updatedAt: now,
    };
    db.pages.splice(idx + 1, 0, cloned);
    saveDatabase(db);
    res.status(201).json({page: cloned});
  });

  app.delete('/api/admin/pages/:id', requireRoles('super_admin', 'catalog_manager'), (req, res) => {
    const db = loadDatabase();
    db.pages = db.pages.filter((p) => p.id !== req.params.id);
    saveDatabase(db);
    res.json({deleted: true});
  });

  // 16. Webhooks, HPOS SQLite Inspector, Built-in CLI Automation
  app.get('/api/admin/webhooks', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({
      webhooks: db.webhooks,
      logs: db.webhookLogs,
      hpos: getHposStats(dataDir),
    });
  });

  app.post('/api/admin/webhooks', requireRoles('super_admin'), (req, res) => {
    const body = req.body as Partial<WebhookConfig>;
    const targetUrl = String(body.targetUrl || '').trim();
    if (!isSafeWebhookUrl(targetUrl)) {
      res.status(400).json({error: 'Enter a valid public https:// or http:// webhook URL.'});
      return;
    }
    const db = loadDatabase();
    const wh: WebhookConfig = {
      id: `wh-${crypto.randomUUID().slice(0, 8)}`,
      name: String(body.name || 'CRM / ERP Sync').trim(),
      event: body.event || 'order.created',
      targetUrl,
      secret: String(body.secret || crypto.randomBytes(12).toString('hex')),
      active: body.active !== false,
      createdAt: new Date().toISOString(),
    };
    db.webhooks.unshift(wh);
    saveDatabase(db);
    res.status(201).json({webhook: wh});
  });

  app.delete('/api/admin/webhooks/:id', requireRoles('super_admin'), (req, res) => {
    const db = loadDatabase();
    db.webhooks = db.webhooks.filter((w) => w.id !== req.params.id);
    saveDatabase(db);
    res.json({deleted: true});
  });

  app.post('/api/admin/cli', requireRoles('super_admin'), (req, res) => {
    const cmdRaw = String((req.body as {command?: string}).command || '').trim();
    const parts = cmdRaw.split(/\s+/).filter(Boolean);
    const db = loadDatabase();
    const root = (parts[0] || '').toLowerCase();
    const sub = (parts[1] || '').toLowerCase();

    let output = '';
    if (!cmdRaw || root === 'help') {
      output = [
        'Available Store CLI Commands:',
        '  hpos stats            — Inspect SQLite HPOS order tables & row counts',
        '  orders list           — Show latest 10 orders from HPOS storage',
        '  stock low             — List products at or below low-stock threshold',
        '  coupons list          — List active discount coupons & usage counts',
        '  pages list            — Show published CMS posts & pages synced for App',
        '  sync sqlite           — Force full JSON -> SQLite HPOS synchronization',
      ].join('\n');
    } else if (root === 'hpos' && sub === 'stats') {
      output = JSON.stringify(getHposStats(dataDir), null, 2);
    } else if (root === 'orders' && sub === 'list') {
      output =
        db.orders.length === 0
          ? 'No orders yet.'
          : db.orders
              .slice(0, 10)
              .map((o) => `${o.orderNumber} | ${o.status} | ₹${o.totalAmount} | ${o.customerName}`)
              .join('\n');
    } else if (root === 'stock' && sub === 'low') {
      const low = db.products.filter((p) => p.stock <= (p.lowStockThreshold ?? 5));
      output =
        low.length === 0
          ? 'All products are well stocked.'
          : low.map((p) => `${p.sku} | ${p.name} | Stock: ${p.stock}`).join('\n');
    } else if (root === 'coupons' && sub === 'list') {
      output =
        db.coupons.length === 0
          ? 'No coupons configured.'
          : db.coupons
              .map((c) => `${c.code} | ${c.discountType}:${c.amount} | ${c.eligibility} | Used: ${c.usedCount}/${c.maxUses}`)
              .join('\n');
    } else if (root === 'pages' && sub === 'list') {
      output = db.pages.map((p) => `[${p.type}] /${p.slug} — ${p.title} (${p.status})`).join('\n');
    } else if (root === 'sync' && sub === 'sqlite') {
      saveDatabase(db);
      output = `Synced ${db.orders.length} HPOS orders and ${db.products.length} products to SQLite WAL database.`;
    } else {
      output = `Unknown command "${cmdRaw}". Type "help" for supported CLI commands.`;
    }

    res.json({command: cmdRaw, output});
  });

  // 17. Built-in Analytics & Reporting
  app.get('/api/admin/analytics', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    const validOrders = db.orders.filter((o) => o.status !== 'cancelled' && o.status !== 'failed');
    const totalRevenue = validOrders.reduce((s, o) => s + o.totalAmount - (o.refundedAmount || 0), 0);
    const totalTaxCollected = validOrders.reduce((s, o) => s + (o.taxAmount || 0), 0);
    const totalDiscounts = validOrders.reduce((s, o) => s + (o.couponDiscount || 0), 0);

    // Daily (last 7 days), Monthly (last 6 months), Yearly
    const dailyMap: Record<string, {orders: number; revenue: number}> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dailyMap[key] = {orders: 0, revenue: 0};
    }
    const monthlyMap: Record<string, {orders: number; revenue: number}> = {};
    for (const o of validOrders) {
      const dayKey = o.createdAt.slice(0, 10);
      if (dailyMap[dayKey]) {
        dailyMap[dayKey].orders += 1;
        dailyMap[dayKey].revenue += o.totalAmount - (o.refundedAmount || 0);
      }
      const monthKey = o.createdAt.slice(0, 7);
      if (!monthlyMap[monthKey]) monthlyMap[monthKey] = {orders: 0, revenue: 0};
      monthlyMap[monthKey].orders += 1;
      monthlyMap[monthKey].revenue += o.totalAmount - (o.refundedAmount || 0);
    }

    const topProductsMap: Record<string, {name: string; units: number; revenue: number}> = {};
    for (const o of validOrders) {
      for (const it of o.items) {
        if (it.isFreeGift) continue;
        if (!topProductsMap[it.productId]) {
          topProductsMap[it.productId] = {name: it.productName, units: 0, revenue: 0};
        }
        topProductsMap[it.productId].units += it.quantity;
        topProductsMap[it.productId].revenue += it.lineTotal;
      }
    }

    res.json({
      summary: {
        totalRevenue,
        totalOrders: validOrders.length,
        avgOrderValue: validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0,
        totalTaxCollected,
        totalDiscounts,
        lowStockCount: db.products.filter((p) => p.stock <= (p.lowStockThreshold ?? 5)).length,
        pendingReviewsCount: db.reviews.filter((r) => r.status === 'pending').length,
      },
      daily: Object.entries(dailyMap).map(([date, v]) => ({date, ...v})),
      monthly: Object.entries(monthlyMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, v]) => ({month, ...v})),
      topProducts: Object.values(topProductsMap)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 6),
    });
  });

  // 18. Marketing Feeds (Google Shopping XML, Facebook Catalog CSV, Mailchimp Subscribers CSV)
  app.get('/api/feeds/google-shopping.xml', (_req, res) => {
    const db = loadDatabase();
    const baseUrl = getBaseAppUrl();
    const itemsXml = db.products
      .filter((p) => p.status === 'published')
      .map(
        (p) => `  <item>
    <g:id>${escapeHtml(p.sku)}</g:id>
    <g:title>${escapeHtml(p.seoMetaTitle || p.name)}</g:title>
    <g:description>${escapeHtml(p.seoMetaDescription || p.shortDescription)}</g:description>
    <g:link>${escapeHtml(`${baseUrl}/?product=${p.slug}`)}</g:link>
    <g:image_link>${escapeHtml(p.imageUrl.startsWith('http') ? p.imageUrl : `${baseUrl}${p.imageUrl}`)}</g:image_link>
    <g:availability>${p.stock > 0 || p.backorderMode === 'allow' ? 'in_stock' : 'out_of_stock'}</g:availability>
    <g:price>${p.salePrice.toFixed(2)} INR</g:price>
    <g:brand>${escapeHtml(db.settings.websiteName)}</g:brand>
    <g:condition>new</g:condition>
  </item>`,
      )
      .join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
<channel>
  <title>${escapeHtml(db.settings.websiteName)}</title>
  <link>${escapeHtml(baseUrl)}</link>
  <description>${escapeHtml(db.settings.websiteTagline)}</description>
${itemsXml}
</channel>
</rss>`);
  });

  app.get('/api/feeds/facebook-catalog.csv', (_req, res) => {
    const db = loadDatabase();
    const baseUrl = getBaseAppUrl();
    const rows = ['id,title,description,availability,condition,price,link,image_link,brand'];
    for (const p of db.products.filter((pr) => pr.status === 'published')) {
      rows.push(
        [
          p.sku,
          p.name,
          p.shortDescription,
          p.stock > 0 ? 'in stock' : 'out of stock',
          'new',
          `${p.salePrice.toFixed(2)} INR`,
          `${baseUrl}/?product=${p.slug}`,
          p.imageUrl.startsWith('http') ? p.imageUrl : `${baseUrl}${p.imageUrl}`,
          db.settings.websiteName,
        ]
          .map(csvEscapeCell)
          .join(','),
      );
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.send(rows.join('\n'));
  });

  app.get('/api/feeds/mailchimp.csv', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    const emails = new Set<string>();
    const rows = ['Email Address,Name,Source,Created At'];
    for (const c of db.customers) {
      if (!emails.has(c.email)) {
        emails.add(c.email);
        rows.push([c.email, c.name, c.authProvider || 'customer', c.createdAt].map(csvEscapeCell).join(','));
      }
    }
    for (const s of db.subscribers) {
      if (!emails.has(s.email)) {
        emails.add(s.email);
        rows.push([s.email, '', `subscriber:${s.type}`, s.createdAt].map(csvEscapeCell).join(','));
      }
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="mailchimp-audience.csv"');
    res.send(rows.join('\n'));
  });
}
