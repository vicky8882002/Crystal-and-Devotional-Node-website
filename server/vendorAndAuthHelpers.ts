import crypto from 'node:crypto';
import type {Express, NextFunction, Request, Response} from 'express';
import type {
  AdminRole,
  Coupon,
  MarketplaceDispute,
  MultiSellerConfig,
  Order,
  OrderVendorSplit,
  PayoutGatewayMethod,
  Product,
  ProductStatus,
  SellerReview,
  VendorInquiryMessage,
  VendorPayoutRecord,
  VendorProfile,
  VendorWithdrawalRequest,
} from '../src/lib/storeTypes.ts';
import {DEFAULT_MULTI_SELLER_CONFIG} from '../src/lib/themeAndBuilder.ts';
import type {ExtendedStoreDatabase, VendorAccountRecord} from './extendedRoutes.ts';

export const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
export const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;

export const CUSTOMER_COOKIE_NAME = 'adv_customer_session';
export const ADMIN_COOKIE_NAME = 'adv_admin_session';
export const VENDOR_COOKIE_NAME = 'adv_vendor_session';

export function getSessionDurationMs(rememberMe?: unknown): number {
  return rememberMe === true || rememberMe === 'true' ? ONE_MONTH_MS : ONE_WEEK_MS;
}

export function parseCookies(req: Request): Record<string, string> {
  const raw = req.headers.cookie || '';
  const map: Record<string, string> = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      map[k] = decodeURIComponent(v);
    } catch {
      map[k] = v;
    }
  }
  return map;
}

export function setAuthSessionCookie(
  res: Response,
  req: Request,
  cookieName: string,
  token: string,
  rememberMe?: unknown,
): void {
  const maxAgeMs = getSessionDurationMs(rememberMe);
  const maxAgeSec = Math.floor(maxAgeMs / 1000);
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    (req.headers.origin || '').startsWith('https://');
  const attrs = [
    `${cookieName}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    'HttpOnly',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
    ...(isHttps ? ['Secure', 'Partitioned'] : []),
  ];
  res.append('Set-Cookie', attrs.join('; '));
}

export function clearAuthSessionCookie(res: Response, req: Request, cookieName: string): void {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    (req.headers.origin || '').startsWith('https://');
  const attrs = [
    `${cookieName}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
    ...(isHttps ? ['Secure', 'Partitioned'] : []),
  ];
  res.append('Set-Cookie', attrs.join('; '));
}

export function isCookieAuthMutationAllowed(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') return true;
  const origin = String(req.headers.origin || '').trim();
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = String(req.headers['x-forwarded-host'] || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const host = String(req.headers.host || '').trim().toLowerCase();
    return originHost === forwardedHost || originHost === host;
  } catch {
    return false;
  }
}

export function extractBearerOrCookieToken(req: Request, cookieName: string): {
  token: string;
  fromCookie: boolean;
} {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return {token: bearer, fromCookie: false};
  }
  const cookies = parseCookies(req);
  const cookieVal = cookies[cookieName] || '';
  return {token: cookieVal, fromCookie: Boolean(cookieVal)};
}

function resolveCommissionRateForItem(
  prod: Product,
  vendor: VendorAccountRecord | undefined,
  multiCfg: MultiSellerConfig,
): {ratePercent: number; flatFeeInr: number} {
  const plan = (multiCfg.membershipPlans || []).find((pl) => pl.id === vendor?.membershipPlanId);
  const catRates = multiCfg.categoryCommissionRates || {};
  const catRate =
    typeof catRates[prod.category] === 'number'
      ? catRates[prod.category]
      : undefined;
  const ratePercent =
    typeof vendor?.commissionPercent === 'number'
      ? vendor.commissionPercent
      : typeof catRate === 'number'
        ? catRate
        : typeof plan?.commissionPercentOverride === 'number'
          ? plan.commissionPercentOverride
          : multiCfg.defaultCommissionPercent ?? 12;

  const flatFeeInr =
    typeof vendor?.commissionFlatFeeInr === 'number'
      ? vendor.commissionFlatFeeInr
      : Number(multiCfg.defaultFlatCommissionInr || 0);

  return {
    ratePercent: Math.max(0, Math.min(90, ratePercent)),
    flatFeeInr: Math.max(0, flatFeeInr),
  };
}

export function calculateOrderVendorSplits(
  order: Order,
  products: Product[],
  vendors: VendorAccountRecord[],
  defaultCommissionPercent: number,
  multiSellerConfig?: MultiSellerConfig,
): {splits: OrderVendorSplit[]; platformCommissionTotal: number} {
  const cfg: MultiSellerConfig = {
    ...DEFAULT_MULTI_SELLER_CONFIG,
    ...(multiSellerConfig || {}),
    defaultCommissionPercent,
  };
  const commMode = cfg.commissionMode || 'percentage';
  const holdDays = Math.max(0, Number(cfg.returnWindowHoldDays ?? 7));
  const heldUntilAt =
    holdDays > 0 ? new Date(Date.now() + holdDays * 24 * 60 * 60 * 1000).toISOString() : undefined;

  const map = new Map<string, OrderVendorSplit>();
  for (const item of order.items) {
    if (item.isFreeGift) continue;
    const prod = products.find((p) => p.id === item.productId);
    if (!prod || !prod.vendorId) continue;
    const vendor = vendors.find((v) => v.id === prod.vendorId);
    const vendorName = vendor?.storeName || prod.vendorName || 'Marketplace Seller';
    const {ratePercent, flatFeeInr} = resolveCommissionRateForItem(prod, vendor, cfg);
    const gross = Number(item.lineTotal || 0);
    const pctAmt =
      commMode === 'flat' ? 0 : Math.round((gross * ratePercent) / 100);
    const flatAmt =
      commMode === 'percentage' ? 0 : Math.round(flatFeeInr * Math.max(1, Number(item.quantity || 1)));
    const commission = Math.min(gross, pctAmt + flatAmt);
    const net = Math.max(0, gross - commission);

    const existing = map.get(prod.vendorId);
    if (existing) {
      existing.grossAmount += gross;
      existing.commissionAmount += commission;
      existing.netSellerEarnings += net;
    } else {
      map.set(prod.vendorId, {
        subOrderId: `${order.orderNumber}-S${map.size + 1}`,
        vendorId: prod.vendorId,
        vendorName,
        grossAmount: gross,
        commissionPercent: commMode === 'flat' ? 0 : ratePercent,
        commissionAmount: commission,
        netSellerEarnings: net,
        fulfillmentStatus: 'pending',
        heldUntilAt,
        payoutStatus: 'pending',
      });
    }
  }
  const splits = Array.from(map.values());
  const platformCommissionTotal = splits.reduce((s, sp) => s + sp.commissionAmount, 0);
  return {splits, platformCommissionTotal};
}

export function applyOrderVendorMetrics(
  db: ExtendedStoreDatabase,
  order: Order,
): void {
  const multiCfg = db.settings.multiSeller || DEFAULT_MULTI_SELLER_CONFIG;
  if (!multiCfg.enabled) return;
  const vendors = db.vendors || [];
  const {splits, platformCommissionTotal} = calculateOrderVendorSplits(
    order,
    db.products,
    vendors,
    multiCfg.defaultCommissionPercent ?? 12,
    multiCfg,
  );
  if (splits.length === 0) return;
  order.vendorSplits = splits;
  order.platformCommissionTotal = platformCommissionTotal;
  for (const sp of splits) {
    const v = vendors.find((item) => item.id === sp.vendorId);
    if (v) {
      v.totalSales = Number(v.totalSales || 0) + sp.grossAmount;
      v.totalCommissionEarned = Number(v.totalCommissionEarned || 0) + sp.commissionAmount;
    }
  }
}

function computeVendorBalances(
  vendor: VendorAccountRecord,
  orders: Order[],
  withdrawals: VendorWithdrawalRequest[],
): {netLifetime: number; availableBalanceInr: number; heldBalanceInr: number; pendingWithdrawalInr: number} {
  const nowTs = Date.now();
  let held = 0;
  for (const o of orders) {
    if (o.status === 'cancelled' || o.status === 'refunded' || o.status === 'failed') continue;
    for (const sp of o.vendorSplits || []) {
      if (sp.vendorId !== vendor.id || sp.payoutStatus === 'paid') continue;
      if (sp.heldUntilAt && new Date(sp.heldUntilAt).getTime() > nowTs) {
        held += Number(sp.netSellerEarnings || 0);
      }
    }
  }
  const netLifetime = Math.max(0, Number(vendor.totalSales || 0) - Number(vendor.totalCommissionEarned || 0));
  const pendingWithdrawals = withdrawals
    .filter((w) => w.vendorId === vendor.id && w.status === 'pending')
    .reduce((s, w) => s + Number(w.amount || 0), 0);
  const unpaidTotal = Math.max(0, netLifetime - Number(vendor.totalPaidOut || 0));
  const available = Math.max(0, unpaidTotal - held - pendingWithdrawals);
  return {
    netLifetime,
    availableBalanceInr: available,
    heldBalanceInr: held,
    pendingWithdrawalInr: pendingWithdrawals,
  };
}

function escapeCsvCell(val: unknown): string {
  let s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  return `"${s.replace(/"/g, '""')}"`;
}

function parseCsvMatrix(csvText: string): string[][] {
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

export interface VendorRoutesContext {
  app: Express;
  loadDatabase: () => ExtendedStoreDatabase;
  saveDatabase: (db: ExtendedStoreDatabase) => void;
  requireAdmin: (req: Request, res: Response, next: NextFunction) => void;
  hashPassword: (password: string, existingSalt?: string) => {salt: string; hash: string};
  verifyPassword: (password: string, cred: {salt: string; hash: string}) => boolean;
  signToken: (
    role: 'admin' | 'customer' | 'vendor',
    subjectId?: string,
    email?: string,
    adminRole?: AdminRole,
    rememberMe?: boolean,
  ) => string;
  verifyTokenPayload: (
    token: string,
    expectedRole: 'admin' | 'customer' | 'vendor',
  ) => {sub: string; email: string; adminRole: AdminRole} | null;
  isValidEmail: (email: string) => boolean;
  isSafeImageUrl: (url: string) => boolean;
  sanitizeSlug: (input: string) => string;
  resolveUniqueProductSlug: (
    products: Product[],
    rawSlugOrName: string,
    excludeProductId?: string,
  ) => string;
}

function toPublicVendor(v: VendorAccountRecord): VendorProfile {
  const {salt: _s, hash: _h, ...pub} = v;
  return pub;
}

export function registerVendorAndNewsletterRoutes(ctx: VendorRoutesContext): void {
  const {
    app,
    loadDatabase,
    saveDatabase,
    requireAdmin,
    hashPassword,
    verifyPassword,
    signToken,
    verifyTokenPayload,
    isValidEmail,
    isSafeImageUrl,
    sanitizeSlug,
    resolveUniqueProductSlug,
  } = ctx;

  function verifyVendorAuth(req: Request): VendorAccountRecord | null {
    const {token, fromCookie} = extractBearerOrCookieToken(req, VENDOR_COOKIE_NAME);
    if (!token) return null;
    if (fromCookie && !isCookieAuthMutationAllowed(req)) return null;
    const payload = verifyTokenPayload(token, 'vendor');
    if (!payload) return null;
    const db = loadDatabase();
    return (db.vendors || []).find((v) => v.id === payload.sub) || null;
  }

  function verifyCustomerAuth(req: Request): {sub: string; email: string} | null {
    const {token, fromCookie} = extractBearerOrCookieToken(req, CUSTOMER_COOKIE_NAME);
    if (!token) return null;
    if (fromCookie && !isCookieAuthMutationAllowed(req)) return null;
    const payload = verifyTokenPayload(token, 'customer');
    if (!payload) return null;
    return {sub: payload.sub, email: payload.email};
  }

  function findVerifiedVendorOrder(
    db: ExtendedStoreDatabase,
    vendorId: string,
    customerEmail: string,
    orderNo?: string,
  ): Order | undefined {
    return db.orders.find(
      (o) =>
        o.email &&
        o.email.toLowerCase() === customerEmail &&
        o.status !== 'cancelled' &&
        o.status !== 'failed' &&
        (!orderNo || o.orderNumber.toUpperCase() === orderNo) &&
        ((o.vendorSplits || []).some((sp) => sp.vendorId === vendorId) ||
          (o.items || []).some((it) => {
            const p = db.products.find((prod) => prod.id === it.productId);
            return p?.vendorId === vendorId;
          })),
    );
  }

  // Public Newsletter Subscription
  app.post('/api/newsletter', (req, res) => {
    const body = req.body as {email?: unknown; source?: unknown};
    const email = String(body.email || '').trim().toLowerCase();
    if (!isValidEmail(email)) {
      res.status(400).json({error: 'Please enter a valid email address.'});
      return;
    }
    const db = loadDatabase();
    db.newsletterEmails = db.newsletterEmails || [];
    const exists = db.newsletterEmails.some((e) => e.email === email);
    if (!exists) {
      db.newsletterEmails.unshift({
        id: `nl-${crypto.randomUUID().slice(0, 8)}`,
        email,
        source: String(body.source || 'footer_newsletter').slice(0, 40),
        createdAt: new Date().toISOString(),
      });
    }
    db.subscribers = db.subscribers || [];
    if (!db.subscribers.some((s) => s.email === email && s.productId === 'newsletter')) {
      db.subscribers.unshift({
        id: `sub-${crypto.randomUUID().slice(0, 8)}`,
        email,
        productId: 'newsletter',
        productName: 'Sanctum Newsletter',
        type: 'new_arrival',
        createdAt: new Date().toISOString(),
      });
    }
    saveDatabase(db);
    res.json({
      ok: true,
      message: exists
        ? 'You are already subscribed to our updates.'
        : 'Subscribed successfully! Thank you for joining.',
    });
  });

  // Public Vendor Directory
  app.get('/api/vendors/public', (_req, res) => {
    const db = loadDatabase();
    const cfg = {...DEFAULT_MULTI_SELLER_CONFIG, ...(db.settings.multiSeller || {})};
    if (!cfg.enabled) {
      res.json({enabled: false, vendors: []});
      return;
    }
    const activeVendors = (db.vendors || [])
      .filter((v) => v.status === 'active')
      .map((v) => ({
        id: v.id,
        storeName: v.storeName,
        slug: v.slug,
        description: v.description,
        logoUrl: v.logoUrl || '',
        bannerUrl: v.bannerUrl || '',
        kycStatus: v.kycStatus || 'pending',
        vacationMode: Boolean(v.vacationMode),
        vacationMessage: v.vacationMessage || '',
        responseTimeLabel: v.responseTimeLabel || 'Replies within 2–4 hrs',
        avgShippingRating: v.avgShippingRating || 5,
        avgServiceRating: v.avgServiceRating || 5,
        sellerReviewCount: v.sellerReviewCount || 0,
        productCount: db.products.filter(
          (p) =>
            p.vendorId === v.id &&
            p.status === 'published' &&
            p.vendorApprovalStatus !== 'pending' &&
            p.vendorApprovalStatus !== 'rejected',
        ).length,
      }));
    res.json({
      enabled: true,
      marketplaceTitle: cfg.marketplaceTitle,
      plans: cfg.membershipPlans || DEFAULT_MULTI_SELLER_CONFIG.membershipPlans,
      vendors: activeVendors,
    });
  });

  // Public Individual Vendor Storefront Page + Catalog + Seller Reviews
  app.get('/api/vendors/store/:slugOrId', (req, res) => {
    const db = loadDatabase();
    const cfg = {...DEFAULT_MULTI_SELLER_CONFIG, ...(db.settings.multiSeller || {})};
    if (!cfg.enabled) {
      res.status(404).json({error: 'Marketplace storefronts are disabled.'});
      return;
    }
    const key = String(req.params.slugOrId || '').trim().toLowerCase();
    const vendor = (db.vendors || []).find(
      (v) =>
        v.status === 'active' &&
        (v.slug.toLowerCase() === key || v.id.toLowerCase() === key),
    );
    if (!vendor) {
      res.status(404).json({error: 'Seller storefront not found or inactive.'});
      return;
    }
    const products = db.products.filter(
      (p) =>
        p.vendorId === vendor.id &&
        p.status === 'published' &&
        p.vendorApprovalStatus !== 'pending' &&
        p.vendorApprovalStatus !== 'rejected',
    );
    const reviews = (db.sellerReviews || []).filter(
      (r) => r.vendorId === vendor.id && r.status === 'published',
    );
    const plan = (cfg.membershipPlans || []).find((pl) => pl.id === vendor.membershipPlanId);
    res.json({
      vendor: {
        id: vendor.id,
        storeName: vendor.storeName,
        slug: vendor.slug,
        ownerName: vendor.ownerName,
        description: vendor.description,
        logoUrl: vendor.logoUrl,
        bannerUrl: vendor.bannerUrl,
        returnPolicy: vendor.returnPolicy,
        responseTimeLabel: vendor.responseTimeLabel || 'Replies within 2–4 hrs',
        socialLinks: vendor.socialLinks || {},
        shippingSettings: vendor.shippingSettings,
        kycStatus: vendor.kycStatus || 'pending',
        vacationMode: Boolean(vendor.vacationMode),
        vacationMessage: vendor.vacationMessage,
        avgShippingRating: vendor.avgShippingRating || 5,
        avgServiceRating: vendor.avgServiceRating || 5,
        sellerReviewCount: reviews.length,
        planName: plan?.name || 'Verified Seller',
        createdAt: vendor.createdAt,
      },
      products,
      reviews,
    });
  });

  // Check if logged-in customer is eligible to review this seller
  app.get('/api/vendors/:id/review-eligibility', (req, res) => {
    const db = loadDatabase();
    const vendor = (db.vendors || []).find(
      (v) => v.id === req.params.id || v.slug === req.params.id,
    );
    if (!vendor) {
      res.status(404).json({error: 'Seller not found.'});
      return;
    }
    const authCustomer = verifyCustomerAuth(req);
    if (!authCustomer) {
      res.json({
        loggedIn: false,
        hasPurchased: false,
        alreadyReviewed: false,
        canReview: false,
        reason: 'Please sign in to your account to rate this seller.',
      });
      return;
    }
    const customerEmail = authCustomer.email.trim().toLowerCase();
    const existing = (db.sellerReviews || []).find(
      (r) => r.vendorId === vendor.id && r.customerEmail.toLowerCase() === customerEmail,
    );
    const matchedOrder = findVerifiedVendorOrder(db, vendor.id, customerEmail);
    const customerRecord = db.customers.find(
      (c) => c.id === authCustomer.sub || c.email.toLowerCase() === customerEmail,
    );
    const hasPurchased = Boolean(matchedOrder);
    const alreadyReviewed = Boolean(existing);
    res.json({
      loggedIn: true,
      hasPurchased,
      alreadyReviewed,
      canReview: hasPurchased && !alreadyReviewed,
      orderNumber: matchedOrder?.orderNumber || '',
      customerName: customerRecord?.name || matchedOrder?.customerName || '',
      reason: alreadyReviewed
        ? 'You have already submitted a review for this seller.'
        : hasPurchased
          ? ''
          : 'You can only rate this seller after purchasing one of their products.',
    });
  });

  // Buyer Submits Seller Review (Requires Login + Verified Purchase of Seller's Product)
  app.post('/api/vendors/:id/reviews', (req, res) => {
    const db = loadDatabase();
    const vendor = (db.vendors || []).find(
      (v) => v.id === req.params.id || v.slug === req.params.id,
    );
    if (!vendor) {
      res.status(404).json({error: 'Seller not found.'});
      return;
    }
    const authCustomer = verifyCustomerAuth(req);
    if (!authCustomer) {
      res.status(401).json({
        error: 'Please sign in to your Customer Account to submit a seller review.',
      });
      return;
    }
    const customerEmail = String(authCustomer.email || '').trim().toLowerCase();
    const customerRecord = db.customers.find(
      (c) => c.id === authCustomer.sub || c.email.toLowerCase() === customerEmail,
    );
    const body = req.body as {
      customerName?: unknown;
      customerEmail?: unknown;
      orderNumber?: unknown;
      shippingRating?: unknown;
      serviceRating?: unknown;
      comment?: unknown;
    };
    const comment = String(body.comment || '').trim().slice(0, 1200);
    const shippingRating = Math.max(1, Math.min(5, Math.round(Number(body.shippingRating || 5))));
    const serviceRating = Math.max(1, Math.min(5, Math.round(Number(body.serviceRating || 5))));
    if (!isValidEmail(customerEmail) || !comment) {
      res.status(400).json({error: 'Valid account email and review feedback are required.'});
      return;
    }

    const duplicate = (db.sellerReviews || []).find(
      (r) => r.vendorId === vendor.id && r.customerEmail.toLowerCase() === customerEmail,
    );
    if (duplicate) {
      res.status(409).json({
        error: 'You have already submitted a review for this seller.',
      });
      return;
    }

    const orderNo = String(body.orderNumber || '').trim().toUpperCase();
    const matchedOrder = findVerifiedVendorOrder(db, vendor.id, customerEmail, orderNo || undefined);
    if (!matchedOrder) {
      res.status(403).json({
        error: 'You can only rate a seller after logging in and purchasing one of their products.',
      });
      return;
    }

    const customerName = String(
      customerRecord?.name || matchedOrder.customerName || body.customerName || 'Verified Buyer',
    )
      .trim()
      .slice(0, 80);

    const rev: SellerReview = {
      id: `srev-${crypto.randomUUID().slice(0, 8)}`,
      vendorId: vendor.id,
      vendorName: vendor.storeName,
      orderNumber: matchedOrder.orderNumber,
      customerName,
      customerEmail,
      shippingRating,
      serviceRating,
      comment,
      verifiedBuyer: true,
      status: 'published',
      createdAt: new Date().toISOString(),
    };
    db.sellerReviews = db.sellerReviews || [];
    db.sellerReviews.unshift(rev);

    const vReviews = db.sellerReviews.filter(
      (r) => r.vendorId === vendor.id && r.status === 'published',
    );
    vendor.sellerReviewCount = vReviews.length;
    vendor.avgShippingRating =
      Math.round(
        (vReviews.reduce((s, r) => s + r.shippingRating, 0) / Math.max(1, vReviews.length)) * 10,
      ) / 10;
    vendor.avgServiceRating =
      Math.round(
        (vReviews.reduce((s, r) => s + r.serviceRating, 0) / Math.max(1, vReviews.length)) * 10,
      ) / 10;

    saveDatabase(db);
    res.status(201).json({review: rev});
  });

  // Buyer Sends Pre-Sale Product Inquiry or Order Message to Vendor
  app.post('/api/vendors/:id/inquiries', (req, res) => {
    const db = loadDatabase();
    const vendor = (db.vendors || []).find(
      (v) => v.id === req.params.id || v.slug === req.params.id,
    );
    if (!vendor) {
      res.status(404).json({error: 'Seller not found.'});
      return;
    }
    const body = req.body as {
      productId?: unknown;
      orderNumber?: unknown;
      customerName?: unknown;
      customerEmail?: unknown;
      subject?: unknown;
      message?: unknown;
    };
    const customerName = String(body.customerName || '').trim().slice(0, 80);
    const customerEmail = String(body.customerEmail || '').trim().toLowerCase();
    const subject = String(body.subject || 'Product & Order Inquiry').trim().slice(0, 140);
    const message = String(body.message || '').trim().slice(0, 1200);
    if (!customerName || !isValidEmail(customerEmail) || message.length < 4) {
      res.status(400).json({error: 'Name, valid email, and message (4+ chars) are required.'});
      return;
    }
    const prod = body.productId
      ? db.products.find((p) => p.id === String(body.productId))
      : undefined;

    const msg: VendorInquiryMessage = {
      id: `vinq-${crypto.randomUUID().slice(0, 8)}`,
      vendorId: vendor.id,
      vendorName: vendor.storeName,
      productId: prod?.id,
      productName: prod?.name,
      orderNumber: body.orderNumber ? String(body.orderNumber).trim().slice(0, 40) : undefined,
      customerName,
      customerEmail,
      subject,
      message,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    db.vendorInquiries = db.vendorInquiries || [];
    db.vendorInquiries.unshift(msg);
    saveDatabase(db);
    res.status(201).json({
      inquiry: msg,
      message: `Inquiry sent directly to ${vendor.storeName}.`,
    });
  });

  // Customer Submits RMA / Refund / Dispute Ticket on Order
  app.post('/api/orders/:orderNumber/disputes', (req, res) => {
    const db = loadDatabase();
    const orderNo = String(req.params.orderNumber || '').trim().toUpperCase();
    const order = db.orders.find((o) => o.orderNumber.toUpperCase() === orderNo);
    if (!order) {
      res.status(404).json({error: 'Order not found.'});
      return;
    }
    const body = req.body as {
      customerEmail?: unknown;
      vendorId?: unknown;
      type?: unknown;
      reason?: unknown;
      requestedAmount?: unknown;
    };
    const email = String(body.customerEmail || '').trim().toLowerCase();
    if (!email || order.email.toLowerCase() !== email) {
      res.status(403).json({error: 'Order email verification mismatch.'});
      return;
    }
    const reason = String(body.reason || '').trim().slice(0, 1200);
    if (reason.length < 6) {
      res.status(400).json({error: 'Describe the RMA / dispute reason (minimum 6 characters).'});
      return;
    }
    const vendorSplit = body.vendorId
      ? (order.vendorSplits || []).find((sp) => sp.vendorId === String(body.vendorId))
      : (order.vendorSplits || [])[0];
    const reqType =
      body.type === 'refund' || body.type === 'chargeback' || body.type === 'quality_complaint'
        ? body.type
        : 'rma_return';
    const maxAllowed = vendorSplit ? vendorSplit.grossAmount : order.totalAmount;
    const requestedAmount = Math.max(
      0,
      Math.min(maxAllowed, Number(body.requestedAmount || maxAllowed)),
    );
    const now = new Date().toISOString();
    const dispute: MarketplaceDispute = {
      id: `dsp-${crypto.randomUUID().slice(0, 8)}`,
      orderNumber: order.orderNumber,
      vendorId: vendorSplit?.vendorId,
      vendorName: vendorSplit?.vendorName || 'Platform Store',
      customerName: order.customerName,
      customerEmail: order.email,
      type: reqType,
      reason,
      requestedAmount,
      status: 'open',
      createdAt: now,
      updatedAt: now,
    };
    db.disputes = db.disputes || [];
    db.disputes.unshift(dispute);
    saveDatabase(db);
    res.status(201).json({dispute});
  });

  // Vendor Registration
  app.post('/api/vendors/register', (req, res) => {
    const db = loadDatabase();
    const multiCfg = {...DEFAULT_MULTI_SELLER_CONFIG, ...(db.settings.multiSeller || {})};
    if (!multiCfg.enabled || !multiCfg.allowVendorRegistration) {
      res.status(403).json({error: 'Multi-seller registration is currently disabled by store admin.'});
      return;
    }
    const body = req.body as {
      storeName?: unknown;
      ownerName?: unknown;
      email?: unknown;
      phone?: unknown;
      password?: unknown;
      description?: unknown;
      gstNumber?: unknown;
      panNumber?: unknown;
      bankAccountNumber?: unknown;
      bankIfscCode?: unknown;
      kycDocumentUrl?: unknown;
      payoutUpiOrBank?: unknown;
      membershipPlanId?: unknown;
      rememberMe?: unknown;
    };
    const storeName = String(body.storeName || '').trim().slice(0, 90);
    const ownerName = String(body.ownerName || '').trim().slice(0, 80);
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim().slice(0, 24);
    const password = String(body.password || '');

    if (!storeName || !ownerName || !isValidEmail(email) || password.length < 6) {
      res.status(400).json({
        error: 'Store name, owner name, valid email, and password (6+ chars) are required.',
      });
      return;
    }
    const kycUrl = String(body.kycDocumentUrl || '').trim();
    if (kycUrl && !isSafeImageUrl(kycUrl)) {
      res.status(400).json({error: 'Invalid KYC document URL.'});
      return;
    }
    db.vendors = db.vendors || [];
    if (db.vendors.some((v) => v.email === email)) {
      res.status(409).json({error: 'A seller account with this email already exists.'});
      return;
    }

    const plans = multiCfg.membershipPlans || DEFAULT_MULTI_SELLER_CONFIG.membershipPlans || [];
    const chosenPlan = plans.find((pl) => pl.id === String(body.membershipPlanId || '')) || plans[0];

    const {salt, hash} = hashPassword(password);
    const now = new Date().toISOString();
    let slug = sanitizeSlug(storeName) || `seller-${Date.now().toString(36)}`;
    if (db.vendors.some((v) => v.slug === slug)) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }
    const vendor: VendorAccountRecord = {
      id: `vnd-${crypto.randomUUID().slice(0, 8)}`,
      storeName,
      slug,
      ownerName,
      email,
      phone,
      description: String(body.description || '').trim().slice(0, 500),
      gstNumber: String(body.gstNumber || '').trim().slice(0, 30),
      panNumber: String(body.panNumber || '').trim().toUpperCase().slice(0, 20),
      bankAccountNumber: String(body.bankAccountNumber || '').trim().slice(0, 34),
      bankIfscCode: String(body.bankIfscCode || '').trim().toUpperCase().slice(0, 20),
      kycDocumentUrl: kycUrl,
      kycStatus: kycUrl || body.gstNumber ? 'pending' : 'pending',
      payoutUpiOrBank: String(body.payoutUpiOrBank || '').trim().slice(0, 120),
      membershipPlanId: chosenPlan?.id || 'plan-free',
      responseTimeLabel: 'Replies within 2–4 hrs',
      vacationMode: false,
      shippingSettings: {
        zonesLabel: 'All India & International Dispatch',
        flatRateInr: 79,
        perKgRateInr: 40,
        freeShippingThresholdInr: 999,
        estimatedDays: '3–5 business days',
      },
      status: multiCfg.autoApproveSellers ? 'active' : 'pending',
      totalSales: 0,
      totalCommissionEarned: 0,
      totalPaidOut: 0,
      lastLoginAt: now,
      createdAt: now,
      salt,
      hash,
    };
    db.vendors.unshift(vendor);
    saveDatabase(db);

    const token = signToken('vendor', vendor.id, vendor.email, 'super_admin', Boolean(body.rememberMe));
    setAuthSessionCookie(res, req, VENDOR_COOKIE_NAME, token, body.rememberMe);
    res.status(201).json({token, vendor: toPublicVendor(vendor)});
  });

  // Vendor Login
  app.post('/api/vendors/login', (req, res) => {
    const db = loadDatabase();
    const multiCfg = db.settings.multiSeller || DEFAULT_MULTI_SELLER_CONFIG;
    if (!multiCfg.enabled) {
      res.status(403).json({error: 'Multi-seller mode is currently switched off.'});
      return;
    }
    const body = req.body as {email?: unknown; password?: unknown; rememberMe?: unknown};
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const vendor = (db.vendors || []).find((v) => v.email === email);
    if (!vendor || !verifyPassword(password, vendor)) {
      res.status(401).json({error: 'Invalid seller email or password.'});
      return;
    }
    if (vendor.status === 'suspended' || vendor.status === 'banned') {
      res.status(403).json({
        error: `Your seller account has been ${vendor.status} by platform administrator.`,
      });
      return;
    }
    vendor.lastLoginAt = new Date().toISOString();
    saveDatabase(db);
    const token = signToken('vendor', vendor.id, vendor.email, 'super_admin', Boolean(body.rememberMe));
    setAuthSessionCookie(res, req, VENDOR_COOKIE_NAME, token, body.rememberMe);
    res.json({token, vendor: toPublicVendor(vendor)});
  });

  app.get('/api/vendors/session', (req, res) => {
    const vendor = verifyVendorAuth(req);
    if (!vendor) {
      res.status(401).json({authenticated: false});
      return;
    }
    const {token} = extractBearerOrCookieToken(req, VENDOR_COOKIE_NAME);
    res.json({authenticated: true, token, vendor: toPublicVendor(vendor)});
  });

  app.post('/api/vendors/logout', (req, res) => {
    clearAuthSessionCookie(res, req, VENDOR_COOKIE_NAME);
    res.json({ok: true});
  });

  // Vendor Full Self-Service Dashboard Payload
  app.get('/api/vendors/me', (req, res) => {
    const vendor = verifyVendorAuth(req);
    if (!vendor) {
      res.status(401).json({error: 'Seller sign-in required.'});
      return;
    }
    const db = loadDatabase();
    const multiCfg = {...DEFAULT_MULTI_SELLER_CONFIG, ...(db.settings.multiSeller || {})};
    const myProducts = db.products.filter((p) => p.vendorId === vendor.id);
    const myProdIds = new Set(myProducts.map((p) => p.id));

    const myOrderSplits = db.orders
      .filter((o) => (o.vendorSplits || []).some((sp) => sp.vendorId === vendor.id))
      .map((o) => {
        const split = (o.vendorSplits || []).find((sp) => sp.vendorId === vendor.id)!;
        const vendorItems = o.items.filter((it) => myProdIds.has(it.productId));
        return {
          orderNumber: o.orderNumber,
          customerName: o.customerName,
          shippingCity: o.city,
          shippingState: o.state,
          shippingPinCode: o.pinCode,
          shippingAddress: o.address,
          paymentMethod: o.paymentMethod,
          status: o.status,
          createdAt: o.createdAt,
          items: vendorItems,
          ...split,
        };
      });

    const myPayouts = (db.vendorPayouts || []).filter((p) => p.vendorId === vendor.id);
    const myWithdrawals = (db.vendorWithdrawals || []).filter((w) => w.vendorId === vendor.id);
    const myCoupons = (db.coupons || []).filter((c) => c.vendorId === vendor.id);
    const myQuestions = (db.questions || []).filter((q) => myProdIds.has(q.productId));
    const myInquiries = (db.vendorInquiries || []).filter((inq) => inq.vendorId === vendor.id);
    const myDisputes = (db.disputes || []).filter((d) => d.vendorId === vendor.id);
    const balances = computeVendorBalances(vendor, db.orders, db.vendorWithdrawals || []);
    const masterCatalog = db.products
      .filter((p) => p.status === 'published' && !p.vendorId)
      .slice(0, 60)
      .map((p) => ({id: p.id, name: p.name, category: p.category, salePrice: p.salePrice}));

    res.json({
      vendor: toPublicVendor(vendor),
      multiSellerConfig: multiCfg,
      products: myProducts,
      masterCatalog,
      orderSplits: myOrderSplits,
      payouts: myPayouts,
      withdrawals: myWithdrawals,
      coupons: myCoupons,
      questions: myQuestions,
      inquiries: myInquiries,
      disputes: myDisputes,
      balances,
    });
  });

  // Vendor Add Product
  app.post('/api/vendors/products', (req, res) => {
    const vendor = verifyVendorAuth(req);
    if (!vendor) {
      res.status(401).json({error: 'Seller sign-in required.'});
      return;
    }
    if (vendor.status !== 'active') {
      res.status(403).json({error: 'Your seller account is awaiting administrator approval.'});
      return;
    }
    const db = loadDatabase();
    const multiCfg = {...DEFAULT_MULTI_SELLER_CONFIG, ...(db.settings.multiSeller || {})};
    if (!multiCfg.enabled) {
      res.status(403).json({error: 'Multi-seller marketplace is currently disabled.'});
      return;
    }
    const plans = multiCfg.membershipPlans || [];
    const activePlan = plans.find((pl) => pl.id === vendor.membershipPlanId) || plans[0];
    const currentCount = db.products.filter((p) => p.vendorId === vendor.id).length;
    if (activePlan && activePlan.maxProducts > 0 && currentCount >= activePlan.maxProducts) {
      res.status(403).json({
        error: `Plan limit reached (${activePlan.maxProducts} products max on ${activePlan.name}). Ask admin to upgrade your tier.`,
      });
      return;
    }

    const body = req.body as Partial<Product>;
    const name = String(body.name || '').trim().slice(0, 140);
    const salePrice = Number(body.salePrice || 0);
    const regularPrice = Math.max(salePrice, Number(body.regularPrice || salePrice));
    const imageUrl = String(
      body.imageUrl || '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg',
    ).trim();
    if (!name || salePrice <= 0 || !isSafeImageUrl(imageUrl)) {
      res.status(400).json({error: 'Product name, valid price, and safe image URL are required.'});
      return;
    }
    const now = new Date().toISOString();
    const needsApproval = multiCfg.requireProductApproval;
    const stockNum = Math.max(0, Number(body.stock ?? 10));
    const variants =
      Array.isArray(body.variants) && body.variants.length > 0
        ? body.variants.slice(0, 20)
        : [{id: 'var-default', label: 'Standard', priceDelta: 0, stock: stockNum, enabled: true}];

    const product: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      name,
      slug: resolveUniqueProductSlug(db.products, String(body.slug || '').trim() || name),
      sku: String(body.sku || `VND-${Date.now().toString(36).toUpperCase().slice(-5)}`),
      category: String(body.category || 'Rudraksha'),
      productType: variants.length > 1 ? 'variable' : 'simple',
      regularPrice,
      salePrice,
      stock: stockNum,
      weightKg: Math.max(0.05, Number(body.weightKg ?? 0.35)),
      origin: String(body.origin || vendor.storeName),
      weightOrSize: String(body.weightOrSize || 'Standard'),
      badge: vendor.storeName,
      shortDescription: String(body.shortDescription || '').slice(0, 320),
      description: String(body.description || body.shortDescription || '').slice(0, 4000),
      ritualNote: String(body.ritualNote || '').slice(0, 800),
      imageUrl,
      galleryUrls: [imageUrl],
      attributes: Array.isArray(body.attributes) ? body.attributes : [],
      variants,
      prepaidBonusEligible: false,
      featured: false,
      vendorId: vendor.id,
      vendorName: vendor.storeName,
      sharedMasterProductId:
        multiCfg.sharedCatalogEnabled !== false && body.sharedMasterProductId
          ? String(body.sharedMasterProductId).trim()
          : undefined,
      vendorApprovalStatus: needsApproval ? 'pending' : 'approved',
      status: (needsApproval ? 'draft' : 'published') as ProductStatus,
      createdAt: now,
      updatedAt: now,
    };
    db.products.unshift(product);
    saveDatabase(db);
    res.status(201).json({product});
  });

  // Vendor Update Own Product (strict ownership check)
  app.put('/api/vendors/products/:id', (req, res) => {
    const vendor = verifyVendorAuth(req);
    if (!vendor) {
      res.status(401).json({error: 'Seller sign-in required.'});
      return;
    }
    const db = loadDatabase();
    const prod = db.products.find((p) => p.id === req.params.id && p.vendorId === vendor.id);
    if (!prod) {
      res.status(404).json({error: 'Product not found under your seller account.'});
      return;
    }
    const body = req.body as Partial<Product>;
    if (typeof body.name === 'string' && body.name.trim()) {
      prod.name = body.name.trim().slice(0, 140);
    }
    if (typeof body.salePrice === 'number' && body.salePrice > 0) {
      prod.salePrice = body.salePrice;
    }
    if (typeof body.regularPrice === 'number' && body.regularPrice > 0) {
      prod.regularPrice = Math.max(prod.salePrice, body.regularPrice);
    }
    if (typeof body.stock === 'number' && body.stock >= 0) {
      prod.stock = Math.round(body.stock);
    }
    if (typeof body.category === 'string' && body.category.trim()) {
      prod.category = body.category.trim();
    }
    if (typeof body.shortDescription === 'string') {
      prod.shortDescription = body.shortDescription.slice(0, 320);
    }
    if (typeof body.description === 'string') {
      prod.description = body.description.slice(0, 4000);
    }
    if (typeof body.weightOrSize === 'string' && body.weightOrSize.trim()) {
      prod.weightOrSize = body.weightOrSize.trim().slice(0, 80);
    }
    if (typeof body.imageUrl === 'string' && isSafeImageUrl(body.imageUrl)) {
      prod.imageUrl = body.imageUrl.trim();
    }
    if (typeof body.sharedMasterProductId === 'string') {
      prod.sharedMasterProductId = body.sharedMasterProductId.trim() || undefined;
    }
    prod.updatedAt = new Date().toISOString();
    saveDatabase(db);
    res.json({product: prod});
  });

  // Vendor Delete Own Product
  app.delete('/api/vendors/products/:id', (req, res) => {
    const vendor = verifyVendorAuth(req);
    if (!vendor) {
      res.status(401).json({error: 'Seller sign-in required.'});
      return;
    }
    const db = loadDatabase();
    const before = db.products.length;
    db.products = db.products.filter((p) => !(p.id === req.params.id && p.vendorId === vendor.id));
    if (db.products.length === before) {
      res.status(404).json({error: 'Product not found under your seller account.'});
      return;
    }
    saveDatabase(db);
    res.json({deleted: true});
  });

  // Vendor Bulk CSV Export & Import
  app.get('/api/vendors/products/export-csv', (req, res) => {
    const vendor = verifyVendorAuth(req);
    if (!vendor) {
      res.status(401).json({error: 'Seller sign-in required.'});
      return;
    }
    const db = loadDatabase();
    const mine = db.products.filter((p) => p.vendorId === vendor.id);
    const headers = [
      'sku',
      'name',
      'category',
      'regularPrice',
      'salePrice',
      'stock',
      'weightOrSize',
      'shortDescription',
      'imageUrl',
      'sharedMasterProductId',
    ];
    const lines = [headers.join(',')];
    for (const p of mine) {
      lines.push(
        [
          p.sku,
          p.name,
          p.category,
          p.regularPrice,
          p.salePrice,
          p.stock,
          p.weightOrSize,
          p.shortDescription,
          p.imageUrl,
          p.sharedMasterProductId || '',
        ]
          .map(escapeCsvCell)
          .join(','),
      );
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="seller-${vendor.slug}-products.csv"`,
    );
    res.send(lines.join('\n'));
  });

  app.post('/api/vendors/products/import-csv', (req, res) => {
    const vendor = verifyVendorAuth(req);
    if (!vendor) {
      res.status(401).json({error: 'Seller sign-in required.'});
      return;
    }
    if (vendor.status !== 'active') {
      res.status(403).json({error: 'Active seller approval required to import products.'});
      return;
    }
    const db = loadDatabase();
    const multiCfg = {...DEFAULT_MULTI_SELLER_CONFIG, ...(db.settings.multiSeller || {})};
    const plans = multiCfg.membershipPlans || [];
    const activePlan = plans.find((pl) => pl.id === vendor.membershipPlanId) || plans[0];
    const csvText = String((req.body as {csv?: unknown}).csv || '').trim();
    const rows = parseCsvMatrix(csvText);
    if (rows.length < 2) {
      res.status(400).json({error: 'CSV needs a header row and at least one product row.'});
      return;
    }
    const headers = rows[0].map((h) => h.trim().toLowerCase());
    let imported = 0;
    let currentCount = db.products.filter((p) => p.vendorId === vendor.id).length;
    const now = new Date().toISOString();

    for (let r = 1; r < Math.min(rows.length, 200); r++) {
      if (activePlan && activePlan.maxProducts > 0 && currentCount >= activePlan.maxProducts) {
        break;
      }
      const cols = rows[r];
      const rec: Record<string, string> = {};
      headers.forEach((h, i) => {
        rec[h] = (cols[i] || '').trim();
      });
      const name = (rec.name || '').slice(0, 140);
      const salePrice = Number(rec.saleprice || rec.price || 0);
      if (!name || salePrice <= 0) continue;
      const regularPrice = Math.max(salePrice, Number(rec.regularprice || salePrice));
      const img =
        rec.imageurl && isSafeImageUrl(rec.imageurl)
          ? rec.imageurl
          : '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg';
      const stock = Math.max(0, Number(rec.stock || 10));
      const needsApproval = multiCfg.requireProductApproval;

      db.products.unshift({
        id: `prod-${crypto.randomUUID().slice(0, 8)}`,
        name,
        slug: resolveUniqueProductSlug(db.products, rec.slug || name),
        sku: rec.sku || `VND-${Date.now().toString(36).toUpperCase().slice(-4)}-${r}`,
        category: rec.category || 'Rudraksha',
        productType: 'simple',
        regularPrice,
        salePrice,
        stock,
        origin: vendor.storeName,
        weightOrSize: rec.weightorsize || 'Standard',
        badge: vendor.storeName,
        shortDescription: (rec.shortdescription || '').slice(0, 320),
        description: (rec.description || rec.shortdescription || '').slice(0, 4000),
        ritualNote: '',
        imageUrl: img,
        galleryUrls: [img],
        variants: [{id: 'var-default', label: 'Standard', priceDelta: 0, stock, enabled: true}],
        prepaidBonusEligible: false,
        featured: false,
        vendorId: vendor.id,
        vendorName: vendor.storeName,
        sharedMasterProductId: rec.sharedmasterproductid || undefined,
        vendorApprovalStatus: needsApproval ? 'pending' : 'approved',
        status: (needsApproval ? 'draft' : 'published') as ProductStatus,
        createdAt: now,
        updatedAt: now,
      });
      imported++;
      currentCount++;
    }
    if (imported > 0) saveDatabase(db);
    res.status(201).json({imported});
  });

  // Vendor Updates Fulfillment & Tracking Strictly on Their Own Sub-Order Split
  app.patch('/api/vendors/orders/:orderNumber/fulfillment', (req, res) => {
    const vendor = verifyVendorAuth(req);
    if (!vendor) {
      res.status(401).json({error: 'Seller sign-in required.'});
      return;
    }
    const db = loadDatabase();
    const order = db.orders.find(
      (o) => o.orderNumber.toUpperCase() === String(req.params.orderNumber || '').toUpperCase(),
    );
    if (!order) {
      res.status(404).json({error: 'Order not found.'});
      return;
    }
    const split = (order.vendorSplits || []).find((sp) => sp.vendorId === vendor.id);
    if (!split) {
      res.status(403).json({error: 'This order does not contain items belonging to your store.'});
      return;
    }
    const body = req.body as {
      fulfillmentStatus?: unknown;
      trackingNumber?: unknown;
      courierName?: unknown;
    };
    if (
      body.fulfillmentStatus === 'pending' ||
      body.fulfillmentStatus === 'packed' ||
      body.fulfillmentStatus === 'shipped' ||
      body.fulfillmentStatus === 'delivered'
    ) {
      split.fulfillmentStatus = body.fulfillmentStatus;
    }
    if (typeof body.trackingNumber === 'string') {
      split.trackingNumber = body.trackingNumber.trim().slice(0, 80);
    }
    if (typeof body.courierName === 'string') {
      split.courierName = body.courierName.trim().slice(0, 80);
    }
    // Sync top-level order status cleanly if single-vendor order shipped/delivered
    if (
      (order.vendorSplits || []).length === 1 &&
      (split.fulfillmentStatus === 'shipped' || split.fulfillmentStatus === 'delivered')
    ) {
      order.status = split.fulfillmentStatus;
      if (split.fulfillmentStatus === 'delivered' && !order.deliveredAt) {
        order.deliveredAt = new Date().toISOString();
      }
      order.updatedAt = new Date().toISOString();
    }
    saveDatabase(db);
    res.json({split});
  });

  // Vendor Requests Withdrawal Against Available Non-Held Balance
  app.post('/api/vendors/withdrawals', (req, res) => {
    const vendor = verifyVendorAuth(req);
    if (!vendor) {
      res.status(401).json({error: 'Seller sign-in required.'});
      return;
    }
    const db = loadDatabase();
    const multiCfg = {...DEFAULT_MULTI_SELLER_CONFIG, ...(db.settings.multiSeller || {})};
    const minW = Math.max(0, Number(multiCfg.minWithdrawalAmountInr ?? 500));
    const balances = computeVendorBalances(vendor, db.orders, db.vendorWithdrawals || []);
    const body = req.body as {
      amount?: unknown;
      gatewayMethod?: unknown;
      accountDetails?: unknown;
    };
    const amount = Math.round(Number(body.amount || 0));
    if (!Number.isFinite(amount) || amount < minW) {
      res.status(400).json({error: `Minimum withdrawal amount is ₹${minW}.`});
      return;
    }
    if (amount > balances.availableBalanceInr) {
      res.status(400).json({
        error: `Requested amount exceeds available non-held balance (₹${balances.availableBalanceInr}).`,
      });
      return;
    }
    const allowedGateways: PayoutGatewayMethod[] = [
      'bank_transfer',
      'stripe_connect',
      'razorpay_route',
      'paypal',
      'upi',
    ];
    const gw: PayoutGatewayMethod = allowedGateways.includes(body.gatewayMethod as PayoutGatewayMethod)
      ? (body.gatewayMethod as PayoutGatewayMethod)
      : 'bank_transfer';

    const wr: VendorWithdrawalRequest = {
      id: `wdr-${crypto.randomUUID().slice(0, 8)}`,
      vendorId: vendor.id,
      vendorName: vendor.storeName,
      amount,
      gatewayMethod: gw,
      accountDetails: String(
        body.accountDetails || vendor.payoutUpiOrBank || `${vendor.bankAccountNumber || ''} ${vendor.bankIfscCode || ''}`,
      )
        .trim()
        .slice(0, 180),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    db.vendorWithdrawals = db.vendorWithdrawals || [];
    db.vendorWithdrawals.unshift(wr);
    saveDatabase(db);
    res.status(201).json({withdrawal: wr});
  });

  // Vendor Updates Store Branding, Shipping, Return Policy, Vacation Mode & KYC
  app.put('/api/vendors/settings', (req, res) => {
    const vendor = verifyVendorAuth(req);
    if (!vendor) {
      res.status(401).json({error: 'Seller sign-in required.'});
      return;
    }
    const db = loadDatabase();
    const target = (db.vendors || []).find((v) => v.id === vendor.id);
    if (!target) {
      res.status(404).json({error: 'Seller not found.'});
      return;
    }
    const body = req.body as Partial<VendorProfile>;
    if (typeof body.storeName === 'string' && body.storeName.trim()) {
      target.storeName = body.storeName.trim().slice(0, 90);
    }
    if (typeof body.description === 'string') {
      target.description = body.description.trim().slice(0, 800);
    }
    if (typeof body.returnPolicy === 'string') {
      target.returnPolicy = body.returnPolicy.trim().slice(0, 1200);
    }
    if (typeof body.responseTimeLabel === 'string') {
      target.responseTimeLabel = body.responseTimeLabel.trim().slice(0, 60);
    }
    if (typeof body.logoUrl === 'string' && (!body.logoUrl.trim() || isSafeImageUrl(body.logoUrl))) {
      target.logoUrl = body.logoUrl.trim();
    }
    if (typeof body.bannerUrl === 'string' && (!body.bannerUrl.trim() || isSafeImageUrl(body.bannerUrl))) {
      target.bannerUrl = body.bannerUrl.trim();
    }
    if (typeof body.kycDocumentUrl === 'string' && (!body.kycDocumentUrl.trim() || isSafeImageUrl(body.kycDocumentUrl))) {
      target.kycDocumentUrl = body.kycDocumentUrl.trim();
    }
    if (typeof body.gstNumber === 'string') target.gstNumber = body.gstNumber.trim().slice(0, 30);
    if (typeof body.panNumber === 'string') target.panNumber = body.panNumber.trim().toUpperCase().slice(0, 20);
    if (typeof body.bankAccountNumber === 'string') target.bankAccountNumber = body.bankAccountNumber.trim().slice(0, 34);
    if (typeof body.bankIfscCode === 'string') target.bankIfscCode = body.bankIfscCode.trim().toUpperCase().slice(0, 20);
    if (typeof body.payoutUpiOrBank === 'string') target.payoutUpiOrBank = body.payoutUpiOrBank.trim().slice(0, 120);
    if (typeof body.vacationMode === 'boolean') target.vacationMode = body.vacationMode;
    if (typeof body.vacationMessage === 'string') {
      target.vacationMessage = body.vacationMessage.trim().slice(0, 300);
    }
    if (body.socialLinks && typeof body.socialLinks === 'object') {
      target.socialLinks = {
        instagram: String(body.socialLinks.instagram || '').trim().slice(0, 200),
        facebook: String(body.socialLinks.facebook || '').trim().slice(0, 200),
        youtube: String(body.socialLinks.youtube || '').trim().slice(0, 200),
        website: String(body.socialLinks.website || '').trim().slice(0, 200),
      };
    }
    if (body.shippingSettings && typeof body.shippingSettings === 'object') {
      target.shippingSettings = {
        zonesLabel: String(body.shippingSettings.zonesLabel || 'All India').slice(0, 120),
        flatRateInr: Math.max(0, Number(body.shippingSettings.flatRateInr || 0)),
        perKgRateInr: Math.max(0, Number(body.shippingSettings.perKgRateInr || 0)),
        freeShippingThresholdInr: Math.max(0, Number(body.shippingSettings.freeShippingThresholdInr || 0)),
        estimatedDays: String(body.shippingSettings.estimatedDays || '3–5 business days').slice(0, 60),
      };
    }
    saveDatabase(db);
    res.json({vendor: toPublicVendor(target)});
  });

  // Vendor Store-Scoped Coupons CRUD
  app.post('/api/vendors/coupons', (req, res) => {
    const vendor = verifyVendorAuth(req);
    if (!vendor) {
      res.status(401).json({error: 'Seller sign-in required.'});
      return;
    }
    if (vendor.status !== 'active') {
      res.status(403).json({error: 'Active seller approval required.'});
      return;
    }
    const db = loadDatabase();
    const body = req.body as Partial<Coupon>;
    const code = String(body.code || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 28);
    if (!code || Number(body.amount || 0) <= 0) {
      res.status(400).json({error: 'Valid coupon code and discount amount are required.'});
      return;
    }
    if (db.coupons.some((c) => c.code.toUpperCase() === code)) {
      res.status(409).json({error: 'A coupon with this code already exists.'});
      return;
    }
    const vendorProductIds = db.products.filter((p) => p.vendorId === vendor.id).map((p) => p.id);
    const coupon: Coupon = {
      id: `vcpn-${crypto.randomUUID().slice(0, 8)}`,
      code,
      description: String(body.description || `${vendor.storeName} Store Promo`).slice(0, 180),
      discountType:
        body.discountType === 'fixed_cart' || body.discountType === 'fixed_product'
          ? body.discountType
          : 'percentage',
      amount: Math.max(1, Number(body.amount || 10)),
      eligibility: 'all',
      eligibilityOrderCount: 1,
      maxUses: Math.max(0, Number(body.maxUses || 100)),
      usedCount: 0,
      minSpend: Math.max(0, Number(body.minSpend || 0)),
      freeShipping: Boolean(body.freeShipping),
      applicableProductIds: vendorProductIds,
      vendorId: vendor.id,
      vendorName: vendor.storeName,
      expiresAt: body.expiresAt ? String(body.expiresAt) : '',
      enabled: body.enabled !== false,
      createdAt: new Date().toISOString(),
    };
    db.coupons.unshift(coupon);
    saveDatabase(db);
    res.status(201).json({coupon});
  });

  app.delete('/api/vendors/coupons/:id', (req, res) => {
    const vendor = verifyVendorAuth(req);
    if (!vendor) {
      res.status(401).json({error: 'Seller sign-in required.'});
      return;
    }
    const db = loadDatabase();
    const before = db.coupons.length;
    db.coupons = db.coupons.filter((c) => !(c.id === req.params.id && c.vendorId === vendor.id));
    if (db.coupons.length === before) {
      res.status(404).json({error: 'Store coupon not found.'});
      return;
    }
    saveDatabase(db);
    res.json({deleted: true});
  });

  // Vendor Replies to Product Questions (Strictly Owned Products)
  app.post('/api/vendors/questions/:id/reply', (req, res) => {
    const vendor = verifyVendorAuth(req);
    if (!vendor) {
      res.status(401).json({error: 'Seller sign-in required.'});
      return;
    }
    const db = loadDatabase();
    const qst = (db.questions || []).find((q) => q.id === req.params.id);
    if (!qst) {
      res.status(404).json({error: 'Question not found.'});
      return;
    }
    const prod = db.products.find((p) => p.id === qst.productId && p.vendorId === vendor.id);
    if (!prod) {
      res.status(403).json({error: 'You can only answer questions on your own products.'});
      return;
    }
    const answer = String((req.body as {answer?: unknown}).answer || '').trim().slice(0, 2000);
    if (!answer) {
      res.status(400).json({error: 'Reply text is required.'});
      return;
    }
    qst.answer = answer;
    qst.answeredBy = vendor.storeName;
    qst.answeredByRole = 'vendor';
    qst.answeredAt = new Date().toISOString();
    qst.status = 'published';
    saveDatabase(db);
    res.json({question: qst});
  });

  // Vendor Replies to Buyer Pre-Sale / Post-Sale Inquiry
  app.post('/api/vendors/inquiries/:id/reply', (req, res) => {
    const vendor = verifyVendorAuth(req);
    if (!vendor) {
      res.status(401).json({error: 'Seller sign-in required.'});
      return;
    }
    const db = loadDatabase();
    const inq = (db.vendorInquiries || []).find(
      (i) => i.id === req.params.id && i.vendorId === vendor.id,
    );
    if (!inq) {
      res.status(404).json({error: 'Inquiry not found.'});
      return;
    }
    const reply = String((req.body as {reply?: unknown}).reply || '').trim().slice(0, 2000);
    if (!reply) {
      res.status(400).json({error: 'Reply message is required.'});
      return;
    }
    inq.reply = reply;
    inq.repliedAt = new Date().toISOString();
    inq.status = 'replied';
    saveDatabase(db);
    res.json({inquiry: inq});
  });

  // Vendor Responds to RMA / Dispute Ticket
  app.post('/api/vendors/disputes/:id/respond', (req, res) => {
    const vendor = verifyVendorAuth(req);
    if (!vendor) {
      res.status(401).json({error: 'Seller sign-in required.'});
      return;
    }
    const db = loadDatabase();
    const dsp = (db.disputes || []).find(
      (d) => d.id === req.params.id && d.vendorId === vendor.id,
    );
    if (!dsp) {
      res.status(404).json({error: 'Dispute not found under your account.'});
      return;
    }
    const responseText = String((req.body as {response?: unknown}).response || '').trim().slice(0, 1500);
    if (!responseText) {
      res.status(400).json({error: 'Dispute response text is required.'});
      return;
    }
    dsp.vendorResponse = responseText;
    if (dsp.status === 'open') dsp.status = 'vendor_responded';
    dsp.updatedAt = new Date().toISOString();
    saveDatabase(db);
    res.json({dispute: dsp});
  });

  // Admin Multi-Seller Dashboard, Sub-Orders, Withdrawals & Disputes
  app.get('/api/admin/vendors', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    const multiCfg = {...DEFAULT_MULTI_SELLER_CONFIG, ...(db.settings.multiSeller || {})};
    const vendors = (db.vendors || []).map(toPublicVendor);
    const pendingProducts = db.products.filter(
      (p) => p.vendorId && p.vendorApprovalStatus === 'pending',
    );
    const payouts = db.vendorPayouts || [];
    const withdrawals = db.vendorWithdrawals || [];
    const disputes = db.disputes || [];
    const sellerReviews = db.sellerReviews || [];
    const subOrders = db.orders
      .filter((o) => Array.isArray(o.vendorSplits) && o.vendorSplits.length > 0)
      .flatMap((o) =>
        (o.vendorSplits || []).map((sp) => ({
          orderNumber: o.orderNumber,
          customerName: o.customerName,
          orderStatus: o.status,
          createdAt: o.createdAt,
          ...sp,
        })),
      );
    const totalMarketplaceSales = vendors.reduce((s, v) => s + Number(v.totalSales || 0), 0);
    const totalCommissionEarned = vendors.reduce(
      (s, v) => s + Number(v.totalCommissionEarned || 0),
      0,
    );
    const totalPaidOut = vendors.reduce((s, v) => s + Number(v.totalPaidOut || 0), 0);
    res.json({
      config: multiCfg,
      vendors,
      pendingProducts,
      payouts,
      withdrawals,
      disputes,
      sellerReviews,
      subOrders,
      summary: {
        totalVendors: vendors.length,
        activeVendors: vendors.filter((v) => v.status === 'active').length,
        totalMarketplaceSales,
        totalCommissionEarned,
        totalPaidOut,
      },
    });
  });

  // Admin Update Vendor Status, KYC, Plan, Commission & Vacation Mode
  app.put('/api/admin/vendors/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const vendor = (db.vendors || []).find((v) => v.id === req.params.id);
    if (!vendor) {
      res.status(404).json({error: 'Seller not found.'});
      return;
    }
    const body = req.body as {
      status?: 'pending' | 'active' | 'suspended' | 'banned';
      kycStatus?: 'pending' | 'verified' | 'rejected';
      kycNotes?: string;
      membershipPlanId?: string;
      commissionPercent?: number | null;
      commissionFlatFeeInr?: number | null;
      vacationMode?: boolean;
      storeName?: string;
    };
    if (body.status && ['pending', 'active', 'suspended', 'banned'].includes(body.status)) {
      vendor.status = body.status;
    }
    if (body.kycStatus && ['pending', 'verified', 'rejected'].includes(body.kycStatus)) {
      vendor.kycStatus = body.kycStatus;
    }
    if (typeof body.kycNotes === 'string') {
      vendor.kycNotes = body.kycNotes.trim().slice(0, 300);
    }
    if (typeof body.membershipPlanId === 'string' && body.membershipPlanId.trim()) {
      vendor.membershipPlanId = body.membershipPlanId.trim();
    }
    if (typeof body.vacationMode === 'boolean') {
      vendor.vacationMode = body.vacationMode;
    }
    if (body.commissionPercent === null) {
      delete vendor.commissionPercent;
    } else if (typeof body.commissionPercent === 'number' && !Number.isNaN(body.commissionPercent)) {
      vendor.commissionPercent = Math.max(0, Math.min(90, Number(body.commissionPercent)));
    }
    if (body.commissionFlatFeeInr === null) {
      delete vendor.commissionFlatFeeInr;
    } else if (typeof body.commissionFlatFeeInr === 'number' && !Number.isNaN(body.commissionFlatFeeInr)) {
      vendor.commissionFlatFeeInr = Math.max(0, Number(body.commissionFlatFeeInr));
    }
    if (body.storeName && body.storeName.trim()) {
      vendor.storeName = body.storeName.trim().slice(0, 90);
    }
    saveDatabase(db);
    res.json({vendor: toPublicVendor(vendor)});
  });

  // Admin Record Seller Payout (generates Commission Invoice Ref)
  app.post('/api/admin/vendors/:id/payout', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const vendor = (db.vendors || []).find((v) => v.id === req.params.id);
    if (!vendor) {
      res.status(404).json({error: 'Seller not found.'});
      return;
    }
    const body = req.body as {
      amount?: unknown;
      gatewayMethod?: unknown;
      reference?: unknown;
      note?: unknown;
    };
    const amount = Number(body.amount || 0);
    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({error: 'Enter a valid payout amount greater than 0.'});
      return;
    }
    const gw: PayoutGatewayMethod =
      body.gatewayMethod === 'stripe_connect' ||
      body.gatewayMethod === 'razorpay_route' ||
      body.gatewayMethod === 'paypal' ||
      body.gatewayMethod === 'upi'
        ? body.gatewayMethod
        : 'bank_transfer';

    vendor.totalPaidOut = Number(vendor.totalPaidOut || 0) + amount;
    const payout: VendorPayoutRecord = {
      id: `vpay-${crypto.randomUUID().slice(0, 8)}`,
      vendorId: vendor.id,
      vendorName: vendor.storeName,
      amount,
      gatewayMethod: gw,
      reference: String(body.reference || `PAY-${Date.now().toString(36).toUpperCase()}`),
      invoiceNumber: `CINV-${Date.now().toString(36).toUpperCase()}`,
      note: String(body.note || '').slice(0, 240),
      createdAt: new Date().toISOString(),
    };
    db.vendorPayouts = db.vendorPayouts || [];
    db.vendorPayouts.unshift(payout);
    saveDatabase(db);
    res.status(201).json({vendor: toPublicVendor(vendor), payout});
  });

  // Admin Approve or Reject Vendor Withdrawal Request
  app.post('/api/admin/vendors/withdrawals/:id/process', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const wr = (db.vendorWithdrawals || []).find((w) => w.id === req.params.id);
    if (!wr) {
      res.status(404).json({error: 'Withdrawal request not found.'});
      return;
    }
    if (wr.status !== 'pending') {
      res.status(400).json({error: 'Withdrawal request already processed.'});
      return;
    }
    const body = req.body as {action?: unknown; reference?: unknown; adminNote?: unknown};
    const action = body.action === 'reject' ? 'reject' : 'approve';
    const now = new Date().toISOString();
    wr.processedAt = now;
    wr.adminNote = String(body.adminNote || '').slice(0, 240);

    if (action === 'approve') {
      wr.status = 'paid';
      wr.reference = String(body.reference || `WDR-${Date.now().toString(36).toUpperCase()}`);
      const vendor = (db.vendors || []).find((v) => v.id === wr.vendorId);
      if (vendor) {
        vendor.totalPaidOut = Number(vendor.totalPaidOut || 0) + wr.amount;
      }
      db.vendorPayouts = db.vendorPayouts || [];
      db.vendorPayouts.unshift({
        id: `vpay-${crypto.randomUUID().slice(0, 8)}`,
        vendorId: wr.vendorId,
        vendorName: wr.vendorName,
        amount: wr.amount,
        gatewayMethod: wr.gatewayMethod,
        reference: wr.reference,
        invoiceNumber: `CINV-${Date.now().toString(36).toUpperCase()}`,
        note: wr.adminNote || 'Processed withdrawal request',
        createdAt: now,
      });
    } else {
      wr.status = 'rejected';
    }
    saveDatabase(db);
    res.json({withdrawal: wr});
  });

  // Admin Resolve RMA / Dispute Center
  app.patch('/api/admin/disputes/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const dsp = (db.disputes || []).find((d) => d.id === req.params.id);
    if (!dsp) {
      res.status(404).json({error: 'Dispute ticket not found.'});
      return;
    }
    const body = req.body as {
      status?: 'open' | 'vendor_responded' | 'resolved_refund' | 'resolved_rejected';
      adminResolutionNote?: string;
    };
    if (
      body.status &&
      ['open', 'vendor_responded', 'resolved_refund', 'resolved_rejected'].includes(body.status)
    ) {
      dsp.status = body.status;
    }
    if (typeof body.adminResolutionNote === 'string') {
      dsp.adminResolutionNote = body.adminResolutionNote.trim().slice(0, 800);
    }
    dsp.updatedAt = new Date().toISOString();
    saveDatabase(db);
    res.json({dispute: dsp});
  });

  // Admin Approve or Reject Pending Vendor Product
  app.post('/api/admin/vendors/products/:productId/moderate', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const prod = db.products.find((p) => p.id === req.params.productId);
    if (!prod) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }
    const decision = (req.body as {decision?: unknown}).decision === 'approve' ? 'approved' : 'rejected';
    prod.vendorApprovalStatus = decision;
    prod.status = decision === 'approved' ? 'published' : 'draft';
    prod.updatedAt = new Date().toISOString();
    saveDatabase(db);
    res.json({product: prod});
  });
}
