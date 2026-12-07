import crypto from 'node:crypto';
import type {Express, NextFunction, Request, Response} from 'express';
import type {
  AdminRole,
  Order,
  OrderVendorSplit,
  Product,
  ProductStatus,
  VendorPayoutRecord,
  VendorProfile,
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
    const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim().toLowerCase();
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

export function calculateOrderVendorSplits(
  order: Order,
  products: Product[],
  vendors: VendorAccountRecord[],
  defaultCommissionPercent: number,
): {splits: OrderVendorSplit[]; platformCommissionTotal: number} {
  const map = new Map<string, OrderVendorSplit>();
  for (const item of order.items) {
    if (item.isFreeGift) continue;
    const prod = products.find((p) => p.id === item.productId);
    if (!prod || !prod.vendorId) continue;
    const vendor = vendors.find((v) => v.id === prod.vendorId);
    const vendorName = vendor?.storeName || prod.vendorName || 'Marketplace Seller';
    const rate =
      typeof vendor?.commissionPercent === 'number'
        ? vendor.commissionPercent
        : defaultCommissionPercent;
    const gross = Number(item.lineTotal || 0);
    const commission = Math.round((gross * Math.max(0, Math.min(90, rate))) / 100);
    const net = Math.max(0, gross - commission);
    const existing = map.get(prod.vendorId);
    if (existing) {
      existing.grossAmount += gross;
      existing.commissionAmount += commission;
      existing.netSellerEarnings += net;
    } else {
      map.set(prod.vendorId, {
        vendorId: prod.vendorId,
        vendorName,
        grossAmount: gross,
        commissionPercent: rate,
        commissionAmount: commission,
        netSellerEarnings: net,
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

  // Public Newsletter Subscription (used by Elementor Footer Newsletter widget)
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

  // Public Vendor Directory (when Multi-Seller is enabled)
  app.get('/api/vendors/public', (_req, res) => {
    const db = loadDatabase();
    const cfg = db.settings.multiSeller || DEFAULT_MULTI_SELLER_CONFIG;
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
      }));
    res.json({enabled: true, vendors: activeVendors});
  });

  // Vendor Registration
  app.post('/api/vendors/register', (req, res) => {
    const db = loadDatabase();
    const multiCfg = db.settings.multiSeller || DEFAULT_MULTI_SELLER_CONFIG;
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
      payoutUpiOrBank?: unknown;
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
    db.vendors = db.vendors || [];
    if (db.vendors.some((v) => v.email === email)) {
      res.status(409).json({error: 'A seller account with this email already exists.'});
      return;
    }

    const {salt, hash} = hashPassword(password);
    const now = new Date().toISOString();
    const vendor: VendorAccountRecord = {
      id: `vnd-${crypto.randomUUID().slice(0, 8)}`,
      storeName,
      slug: sanitizeSlug(storeName) || `seller-${Date.now().toString(36)}`,
      ownerName,
      email,
      phone,
      description: String(body.description || '').trim().slice(0, 400),
      gstNumber: String(body.gstNumber || '').trim().slice(0, 30),
      payoutUpiOrBank: String(body.payoutUpiOrBank || '').trim().slice(0, 120),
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

  // Vendor Login (with 1-week default / 1-month Remember Me browser cookie)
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
    if (vendor.status === 'suspended') {
      res.status(403).json({error: 'Your seller account has been suspended by administrator.'});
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

  // Vendor Dashboard (My Products, Order Splits, Net Commission Earnings & Payouts)
  app.get('/api/vendors/me', (req, res) => {
    const vendor = verifyVendorAuth(req);
    if (!vendor) {
      res.status(401).json({error: 'Seller sign-in required.'});
      return;
    }
    const db = loadDatabase();
    const multiCfg = db.settings.multiSeller || DEFAULT_MULTI_SELLER_CONFIG;
    const myProducts = db.products.filter((p) => p.vendorId === vendor.id);
    const myOrderSplits = db.orders
      .filter((o) => (o.vendorSplits || []).some((sp) => sp.vendorId === vendor.id))
      .map((o) => {
        const split = (o.vendorSplits || []).find((sp) => sp.vendorId === vendor.id)!;
        return {
          orderNumber: o.orderNumber,
          status: o.status,
          createdAt: o.createdAt,
          ...split,
        };
      });
    const myPayouts = (db.vendorPayouts || []).filter((p) => p.vendorId === vendor.id);
    res.json({
      vendor: toPublicVendor(vendor),
      multiSellerConfig: multiCfg,
      products: myProducts,
      orderSplits: myOrderSplits,
      payouts: myPayouts,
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
    const multiCfg = db.settings.multiSeller || DEFAULT_MULTI_SELLER_CONFIG;
    if (!multiCfg.enabled) {
      res.status(403).json({error: 'Multi-seller marketplace is currently disabled.'});
      return;
    }
    const body = req.body as Partial<Product>;
    const name = String(body.name || '').trim().slice(0, 140);
    const salePrice = Number(body.salePrice || 0);
    const regularPrice = Math.max(salePrice, Number(body.regularPrice || salePrice));
    const imageUrl = String(body.imageUrl || '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg').trim();
    if (!name || salePrice <= 0 || !isSafeImageUrl(imageUrl)) {
      res.status(400).json({error: 'Product name, valid price, and safe image URL are required.'});
      return;
    }
    const now = new Date().toISOString();
    const needsApproval = multiCfg.requireProductApproval;
    const product: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      name,
      slug: `${sanitizeSlug(name) || 'item'}-${Date.now().toString(36).slice(-4)}`,
      sku: String(body.sku || `VND-${Date.now().toString(36).toUpperCase().slice(-5)}`),
      category: String(body.category || 'Rudraksha'),
      productType: 'simple',
      regularPrice,
      salePrice,
      stock: Math.max(0, Number(body.stock ?? 10)),
      origin: String(body.origin || vendor.storeName),
      weightOrSize: String(body.weightOrSize || 'Standard'),
      badge: vendor.storeName,
      shortDescription: String(body.shortDescription || '').slice(0, 320),
      description: String(body.description || body.shortDescription || '').slice(0, 4000),
      ritualNote: String(body.ritualNote || '').slice(0, 800),
      imageUrl,
      galleryUrls: [imageUrl],
      variants: [{id: 'var-default', label: 'Standard', priceDelta: 0, stock: Math.max(0, Number(body.stock ?? 10))}],
      prepaidBonusEligible: false,
      featured: false,
      vendorId: vendor.id,
      vendorName: vendor.storeName,
      vendorApprovalStatus: needsApproval ? 'pending' : 'approved',
      status: (needsApproval ? 'draft' : 'published') as ProductStatus,
      createdAt: now,
      updatedAt: now,
    };
    db.products.unshift(product);
    saveDatabase(db);
    res.status(201).json({product});
  });

  // Admin Multi-Seller Dashboard & Commission Ledger
  app.get('/api/admin/vendors', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    const multiCfg = db.settings.multiSeller || DEFAULT_MULTI_SELLER_CONFIG;
    const vendors = (db.vendors || []).map(toPublicVendor);
    const pendingProducts = db.products.filter(
      (p) => p.vendorId && p.vendorApprovalStatus === 'pending',
    );
    const payouts = db.vendorPayouts || [];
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
      summary: {
        totalVendors: vendors.length,
        activeVendors: vendors.filter((v) => v.status === 'active').length,
        totalMarketplaceSales,
        totalCommissionEarned,
        totalPaidOut,
      },
    });
  });

  // Admin Update Vendor Status or Custom Commission %
  app.put('/api/admin/vendors/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const vendor = (db.vendors || []).find((v) => v.id === req.params.id);
    if (!vendor) {
      res.status(404).json({error: 'Seller not found.'});
      return;
    }
    const body = req.body as {
      status?: 'pending' | 'active' | 'suspended';
      commissionPercent?: number | null;
      storeName?: string;
    };
    if (body.status && ['pending', 'active', 'suspended'].includes(body.status)) {
      vendor.status = body.status;
    }
    if (body.commissionPercent === null || body.commissionPercent === undefined || Number.isNaN(Number(body.commissionPercent))) {
      if (body.commissionPercent === null) delete vendor.commissionPercent;
    } else {
      vendor.commissionPercent = Math.max(0, Math.min(90, Number(body.commissionPercent)));
    }
    if (body.storeName && body.storeName.trim()) {
      vendor.storeName = body.storeName.trim().slice(0, 90);
    }
    saveDatabase(db);
    res.json({vendor: toPublicVendor(vendor)});
  });

  // Admin Record Seller Payout
  app.post('/api/admin/vendors/:id/payout', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const vendor = (db.vendors || []).find((v) => v.id === req.params.id);
    if (!vendor) {
      res.status(404).json({error: 'Seller not found.'});
      return;
    }
    const body = req.body as {amount?: unknown; reference?: unknown; note?: unknown};
    const amount = Number(body.amount || 0);
    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({error: 'Enter a valid payout amount greater than 0.'});
      return;
    }
    vendor.totalPaidOut = Number(vendor.totalPaidOut || 0) + amount;
    const payout: VendorPayoutRecord = {
      id: `vpay-${crypto.randomUUID().slice(0, 8)}`,
      vendorId: vendor.id,
      vendorName: vendor.storeName,
      amount,
      reference: String(body.reference || `PAY-${Date.now().toString(36).toUpperCase()}`),
      note: String(body.note || '').slice(0, 240),
      createdAt: new Date().toISOString(),
    };
    db.vendorPayouts = db.vendorPayouts || [];
    db.vendorPayouts.unshift(payout);
    saveDatabase(db);
    res.status(201).json({vendor: toPublicVendor(vendor), payout});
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
