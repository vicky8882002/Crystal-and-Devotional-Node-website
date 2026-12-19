import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import type {
  AdminUserProfile,
  CmsPostPage,
  Coupon,
  CustomerProfile,
  Order,
  Product,
  ProductReview,
  ShippingZone,
  StoreSettings,
  WebhookConfig,
} from '../src/lib/storeTypes.ts';

let dbInstance: DatabaseSync | null = null;
let dbFilePath = '';

export interface HposOrderStats {
  engine: string;
  dbPath: string;
  hposOrdersCount: number;
  hposOrderItemsCount: number;
  productsCount: number;
  reviewsCount: number;
  couponsCount: number;
  pagesCount: number;
  customersCount: number;
  adminUsersCount: number;
  webhooksCount: number;
}

export function initSqliteDatabase(dataDir: string): DatabaseSync {
  if (dbInstance) return dbInstance;
  fs.mkdirSync(dataDir, {recursive: true});
  dbFilePath = path.resolve(dataDir, 'store.db');
  const db = new DatabaseSync(dbFilePath);

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    -- High-Performance Order Storage (HPOS) dedicated custom tables
    CREATE TABLE IF NOT EXISTS hpos_orders (
      id TEXT PRIMARY KEY,
      order_number TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      country TEXT NOT NULL,
      pin_code TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      payment_gateway_id TEXT NOT NULL,
      display_currency TEXT NOT NULL,
      subtotal REAL NOT NULL,
      coupon_code TEXT,
      coupon_discount REAL DEFAULT 0,
      shipping_fee REAL DEFAULT 0,
      tax_amount REAL DEFAULT 0,
      total_amount REAL NOT NULL,
      refunded_amount REAL DEFAULT 0,
      status TEXT NOT NULL,
      source TEXT DEFAULT 'storefront',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      payload_json TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_hpos_orders_email ON hpos_orders(email);
    CREATE INDEX IF NOT EXISTS idx_hpos_orders_status ON hpos_orders(status);
    CREATE INDEX IF NOT EXISTS idx_hpos_orders_created_at ON hpos_orders(created_at);

    CREATE TABLE IF NOT EXISTS hpos_order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      sku TEXT NOT NULL,
      variant_label TEXT,
      unit_price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      line_total REAL NOT NULL,
      tax_amount REAL DEFAULT 0,
      FOREIGN KEY (order_id) REFERENCES hpos_orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS hpos_order_meta (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT NOT NULL,
      meta_key TEXT NOT NULL,
      meta_value TEXT NOT NULL,
      FOREIGN KEY (order_id) REFERENCES hpos_orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      sku TEXT NOT NULL,
      slug TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      product_type TEXT DEFAULT 'simple',
      regular_price REAL NOT NULL,
      sale_price REAL NOT NULL,
      stock INTEGER NOT NULL,
      status TEXT NOT NULL,
      tax_mode TEXT DEFAULT 'inclusive',
      payload_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      rating INTEGER NOT NULL,
      verified_buyer INTEGER DEFAULT 0,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      payload_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      discount_type TEXT NOT NULL,
      amount REAL NOT NULL,
      eligibility TEXT NOT NULL,
      used_count INTEGER DEFAULT 0,
      enabled INTEGER DEFAULT 1,
      payload_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shipping_zones (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      flat_rate REAL DEFAULT 0,
      enabled INTEGER DEFAULT 1,
      payload_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cms_posts_pages (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      status TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      payload_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL,
      active INTEGER DEFAULT 1,
      created_at TEXT NOT NULL,
      payload_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      auth_provider TEXT DEFAULT 'email',
      disabled INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      payload_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS webhooks (
      id TEXT PRIMARY KEY,
      event TEXT NOT NULL,
      target_url TEXT NOT NULL,
      active INTEGER DEFAULT 1,
      payload_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS store_settings_kv (
      setting_key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS store_meta (
      meta_key TEXT PRIMARY KEY,
      meta_value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_library (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      media_type TEXT NOT NULL,
      folder TEXT DEFAULT 'uploads',
      created_at TEXT NOT NULL,
      payload_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS size_charts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      payload_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS uploaded_files (
      filename TEXT PRIMARY KEY,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      sha256 TEXT NOT NULL,
      data_blob BLOB NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  // Safe additive column upgrades so existing data/tables are never dropped across updates
  const ensureColumn = (table: string, col: string, ddl: string) => {
    try {
      const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{name?: string}>;
      if (!cols.some((c) => c.name === col)) {
        db.exec(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
      }
    } catch {
      // ignore if already present
    }
  };
  ensureColumn('products', 'custom_permalink', 'custom_permalink TEXT');
  ensureColumn('cms_posts_pages', 'custom_permalink', 'custom_permalink TEXT');
  ensureColumn('hpos_orders', 'delivered_at', 'delivered_at TEXT');

  dbInstance = db;
  return db;
}

export function getSqliteMeta(dataDir: string, key: string): string | null {
  const db = initSqliteDatabase(dataDir);
  const row = db
    .prepare('SELECT meta_value FROM store_meta WHERE meta_key = ?')
    .get(key) as {meta_value?: string} | undefined;
  return typeof row?.meta_value === 'string' ? row.meta_value : null;
}

export function setSqliteMeta(dataDir: string, key: string, value: string): void {
  const db = initSqliteDatabase(dataDir);
  db.prepare(
    `INSERT INTO store_meta (meta_key, meta_value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(meta_key) DO UPDATE SET meta_value=excluded.meta_value, updated_at=excluded.updated_at`,
  ).run(key, value, new Date().toISOString());
}

export function recoverCoreStateFromSqlite(dataDir: string): {
  settings?: Partial<StoreSettings>;
  products?: Product[];
  orders?: Order[];
  reviews?: ProductReview[];
  coupons?: Coupon[];
  pages?: CmsPostPage[];
  adminUsers?: AdminUserProfile[];
  customers?: CustomerProfile[];
  webhooks?: WebhookConfig[];
} | null {
  try {
    const db = initSqliteDatabase(dataDir);
    const settingsRow = db
      .prepare('SELECT value_json FROM store_settings_kv WHERE setting_key = ?')
      .get('store_settings') as {value_json?: string} | undefined;
    if (!settingsRow?.value_json) return null;

    const readPayloadRows = <T,>(table: string): T[] => {
      const rows = db.prepare(`SELECT payload_json FROM ${table}`).all() as Array<{
        payload_json?: string;
      }>;
      const out: T[] = [];
      for (const r of rows) {
        if (r.payload_json) {
          try {
            out.push(JSON.parse(r.payload_json) as T);
          } catch {
            // ignore corrupted row
          }
        }
      }
      return out;
    };

    return {
      settings: JSON.parse(settingsRow.value_json) as Partial<StoreSettings>,
      products: readPayloadRows<Product>('products'),
      orders: readPayloadRows<Order>('hpos_orders'),
      reviews: readPayloadRows<ProductReview>('reviews'),
      coupons: readPayloadRows<Coupon>('coupons'),
      pages: readPayloadRows<CmsPostPage>('cms_posts_pages'),
      adminUsers: readPayloadRows<AdminUserProfile>('admin_users'),
      customers: readPayloadRows<CustomerProfile>('customers'),
      webhooks: readPayloadRows<WebhookConfig>('webhooks'),
    };
  } catch {
    return null;
  }
}

export function syncDatabaseToSqlite(
  dataDir: string,
  snapshot: {
    products: Product[];
    orders: Order[];
    reviews: ProductReview[];
    coupons: Coupon[];
    pages: CmsPostPage[];
    adminUsers: AdminUserProfile[];
    customers: CustomerProfile[];
    webhooks: WebhookConfig[];
    shippingZones: ShippingZone[];
    settings: StoreSettings;
  },
): void {
  const db = initSqliteDatabase(dataDir);
  try {
    db.exec('BEGIN');

    // Sync Products
    db.exec('DELETE FROM products');
    const insProd = db.prepare(
      `INSERT INTO products (id, sku, slug, name, category, product_type, regular_price, sale_price, stock, status, tax_mode, payload_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const p of snapshot.products) {
      insProd.run(
        p.id,
        p.sku,
        p.slug,
        p.name,
        p.category,
        p.productType || 'simple',
        p.regularPrice,
        p.salePrice,
        p.stock,
        p.status,
        p.taxMode || 'inclusive',
        JSON.stringify(p),
        p.updatedAt || new Date().toISOString(),
      );
    }

    // Sync HPOS Orders & Items & Meta
    db.exec('DELETE FROM hpos_order_meta');
    db.exec('DELETE FROM hpos_order_items');
    db.exec('DELETE FROM hpos_orders');
    const insOrder = db.prepare(
      `INSERT INTO hpos_orders (
        id, order_number, customer_name, phone, email, city, state, country, pin_code,
        payment_method, payment_gateway_id, display_currency, subtotal, coupon_code,
        coupon_discount, shipping_fee, tax_amount, total_amount, refunded_amount, status,
        source, created_at, updated_at, payload_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const insItem = db.prepare(
      `INSERT INTO hpos_order_items (
        order_id, product_id, product_name, sku, variant_label, unit_price, quantity, line_total, tax_amount
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const insMeta = db.prepare(
      `INSERT INTO hpos_order_meta (order_id, meta_key, meta_value) VALUES (?, ?, ?)`,
    );
    for (const o of snapshot.orders) {
      insOrder.run(
        o.id,
        o.orderNumber,
        o.customerName,
        o.phone,
        o.email || '',
        o.city,
        o.state || '',
        o.country || 'India',
        o.pinCode,
        o.paymentMethod,
        o.paymentGatewayId,
        o.displayCurrency,
        o.subtotal,
        o.couponCode || null,
        o.couponDiscount || 0,
        o.shippingFee || 0,
        o.taxAmount || 0,
        o.totalAmount,
        o.refundedAmount || 0,
        o.status,
        o.source || 'storefront',
        o.createdAt,
        o.updatedAt || o.createdAt,
        JSON.stringify(o),
      );
      for (const it of o.items) {
        insItem.run(
          o.id,
          it.productId,
          it.productName,
          it.sku,
          it.variantLabel || '',
          it.unitPrice,
          it.quantity,
          it.lineTotal,
          it.taxAmount || 0,
        );
      }
      if (o.gotraNote) insMeta.run(o.id, 'gotra_note', o.gotraNote);
      if (o.shipment?.awbCode) insMeta.run(o.id, 'shiprocket_awb', o.shipment.awbCode);
    }

    // Sync Reviews
    db.exec('DELETE FROM reviews');
    const insRev = db.prepare(
      `INSERT INTO reviews (id, product_id, customer_email, rating, verified_buyer, status, created_at, payload_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const r of snapshot.reviews) {
      insRev.run(
        r.id,
        r.productId,
        r.customerEmail,
        r.rating,
        r.verifiedBuyer ? 1 : 0,
        r.status,
        r.createdAt,
        JSON.stringify(r),
      );
    }

    // Sync Coupons
    db.exec('DELETE FROM coupons');
    const insCoupon = db.prepare(
      `INSERT INTO coupons (id, code, discount_type, amount, eligibility, used_count, enabled, payload_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const c of snapshot.coupons) {
      insCoupon.run(
        c.id,
        c.code,
        c.discountType,
        c.amount,
        c.eligibility,
        c.usedCount,
        c.enabled ? 1 : 0,
        JSON.stringify(c),
      );
    }

    // Sync Shipping Zones
    db.exec('DELETE FROM shipping_zones');
    const insZone = db.prepare(
      `INSERT INTO shipping_zones (id, name, flat_rate, enabled, payload_json) VALUES (?, ?, ?, ?, ?)`,
    );
    for (const z of snapshot.shippingZones) {
      insZone.run(z.id, z.name, z.flatRate, z.enabled ? 1 : 0, JSON.stringify(z));
    }

    // Sync CMS Posts & Pages
    db.exec('DELETE FROM cms_posts_pages');
    const insPage = db.prepare(
      `INSERT INTO cms_posts_pages (id, slug, type, title, status, updated_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const pg of snapshot.pages) {
      insPage.run(pg.id, pg.slug, pg.type, pg.title, pg.status, pg.updatedAt, JSON.stringify(pg));
    }

    // Sync Admin Users
    db.exec('DELETE FROM admin_users');
    const insAdm = db.prepare(
      `INSERT INTO admin_users (id, email, role, active, created_at, payload_json) VALUES (?, ?, ?, ?, ?, ?)`,
    );
    for (const au of snapshot.adminUsers) {
      insAdm.run(au.id, au.email, au.role, au.active ? 1 : 0, au.createdAt, JSON.stringify(au));
    }

    // Sync Customers
    db.exec('DELETE FROM customers');
    const insCust = db.prepare(
      `INSERT INTO customers (id, email, phone, auth_provider, disabled, created_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const cu of snapshot.customers) {
      insCust.run(
        cu.id,
        cu.email,
        cu.phone || '',
        cu.authProvider || 'email',
        cu.disabled ? 1 : 0,
        cu.createdAt,
        JSON.stringify(cu),
      );
    }

    // Sync Webhooks
    db.exec('DELETE FROM webhooks');
    const insWh = db.prepare(
      `INSERT INTO webhooks (id, event, target_url, active, payload_json) VALUES (?, ?, ?, ?, ?)`,
    );
    for (const wh of snapshot.webhooks) {
      insWh.run(wh.id, wh.event, wh.targetUrl, wh.active ? 1 : 0, JSON.stringify(wh));
    }

    // Sync Media Library
    db.exec('DELETE FROM media_library');
    const insMedia = db.prepare(
      `INSERT INTO media_library (id, title, url, media_type, folder, created_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const m of snapshot.settings.mediaLibrary || []) {
      insMedia.run(
        m.id,
        m.title || 'Media',
        m.url,
        m.mediaType || 'image',
        m.folder || 'uploads',
        m.createdAt || new Date().toISOString(),
        JSON.stringify(m),
      );
    }

    // Sync Saved Size Charts
    db.exec('DELETE FROM size_charts');
    const insSc = db.prepare(
      `INSERT INTO size_charts (id, name, updated_at, payload_json) VALUES (?, ?, ?, ?)`,
    );
    for (const sc of snapshot.settings.savedSizeCharts || []) {
      insSc.run(
        sc.id,
        sc.name || 'Size Chart',
        sc.updatedAt || new Date().toISOString(),
        JSON.stringify(sc),
      );
    }

    // Sync Settings KV
    const upsertSetting = db.prepare(
      `INSERT INTO store_settings_kv (setting_key, value_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(setting_key) DO UPDATE SET value_json=excluded.value_json, updated_at=excluded.updated_at`,
    );
    upsertSetting.run('store_settings', JSON.stringify(snapshot.settings), new Date().toISOString());

    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    console.error('SQLite sync warning:', err);
  }
}

export function getHposStats(dataDir: string): HposOrderStats {
  const db = initSqliteDatabase(dataDir);
  const scalar = (table: string): number => {
    const row = db.prepare(`SELECT COUNT(*) AS cnt FROM ${table}`).get() as {cnt?: number} | undefined;
    return Number(row?.cnt || 0);
  };
  return {
    engine: 'Node SQLite HPOS (WAL Enabled)',
    dbPath: dbFilePath,
    hposOrdersCount: scalar('hpos_orders'),
    hposOrderItemsCount: scalar('hpos_order_items'),
    productsCount: scalar('products'),
    reviewsCount: scalar('reviews'),
    couponsCount: scalar('coupons'),
    pagesCount: scalar('cms_posts_pages'),
    customersCount: scalar('customers'),
    adminUsersCount: scalar('admin_users'),
    webhooksCount: scalar('webhooks'),
  };
}

export interface UploadedFileMeta {
  filename: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  createdAt: string;
}

export interface UploadedFileRecord extends UploadedFileMeta {
  buffer: Buffer;
}

export function detectMimeFromFilename(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  switch (ext) {
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.webp':
      return 'image/webp';
    case '.gif':
      return 'image/gif';
    case '.svg':
      return 'image/svg+xml';
    case '.mp4':
      return 'video/mp4';
    case '.webm':
      return 'video/webm';
    case '.pdf':
      return 'application/pdf';
    case '.doc':
      return 'application/msword';
    case '.docx':
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case '.xls':
      return 'application/vnd.ms-excel';
    case '.xlsx':
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    case '.csv':
      return 'text/csv';
    case '.txt':
      return 'text/plain';
    default:
      return 'application/octet-stream';
  }
}

export function isSafeStoredFilename(filename: string): boolean {
  if (!filename || filename.includes('/') || filename.includes('\\') || filename.includes('..')) {
    return false;
  }
  return /^[a-zA-Z0-9._-]+$/.test(filename) && filename !== '.gitkeep' && filename !== 'README.txt';
}

export function saveUploadedFileToSqlite(
  dataDir: string,
  entry: {filename: string; mimeType?: string; buffer: Buffer; createdAt?: string},
): UploadedFileMeta | null {
  if (!isSafeStoredFilename(entry.filename) || !entry.buffer || entry.buffer.length === 0) {
    return null;
  }
  const db = initSqliteDatabase(dataDir);
  const sha256 = crypto.createHash('sha256').update(entry.buffer).digest('hex');
  const mimeType = entry.mimeType || detectMimeFromFilename(entry.filename);
  const createdAt = entry.createdAt || new Date().toISOString();
  db.prepare(
    `INSERT INTO uploaded_files (filename, mime_type, size_bytes, sha256, data_blob, created_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(filename) DO UPDATE SET
       mime_type=excluded.mime_type,
       size_bytes=excluded.size_bytes,
       sha256=excluded.sha256,
       data_blob=excluded.data_blob,
       created_at=excluded.created_at`,
  ).run(
    entry.filename,
    mimeType,
    entry.buffer.length,
    sha256,
    new Uint8Array(entry.buffer),
    createdAt,
  );
  return {
    filename: entry.filename,
    mimeType,
    sizeBytes: entry.buffer.length,
    sha256,
    createdAt,
  };
}

export function getUploadedFileFromSqlite(
  dataDir: string,
  filename: string,
): UploadedFileRecord | null {
  if (!isSafeStoredFilename(filename)) return null;
  const db = initSqliteDatabase(dataDir);
  const row = db
    .prepare(
      `SELECT filename, mime_type, size_bytes, sha256, data_blob, created_at
       FROM uploaded_files
       WHERE filename = ?
       LIMIT 1`,
    )
    .get(filename) as
    | {
        filename: string;
        mime_type: string;
        size_bytes: number;
        sha256: string;
        data_blob: Uint8Array;
        created_at: string;
      }
    | undefined;
  if (!row || !row.data_blob) return null;
  return {
    filename: row.filename,
    mimeType: row.mime_type || detectMimeFromFilename(row.filename),
    sizeBytes: Number(row.size_bytes || 0),
    sha256: row.sha256 || '',
    buffer: Buffer.from(row.data_blob),
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export function listUploadedFilesMetaFromSqlite(dataDir: string): UploadedFileMeta[] {
  const db = initSqliteDatabase(dataDir);
  const rows = db
    .prepare(
      `SELECT filename, mime_type, size_bytes, sha256, created_at
       FROM uploaded_files
       ORDER BY created_at DESC`,
    )
    .all() as Array<{
    filename: string;
    mime_type: string;
    size_bytes: number;
    sha256: string;
    created_at: string;
  }>;
  return rows.map((r) => ({
    filename: r.filename,
    mimeType: r.mime_type || detectMimeFromFilename(r.filename),
    sizeBytes: Number(r.size_bytes || 0),
    sha256: r.sha256 || '',
    createdAt: r.created_at || '',
  }));
}

export function deleteUploadedFileFromSqlite(dataDir: string, filename: string): boolean {
  if (!isSafeStoredFilename(filename)) return false;
  const db = initSqliteDatabase(dataDir);
  const info = db
    .prepare('DELETE FROM uploaded_files WHERE LOWER(filename) = LOWER(?)')
    .run(filename);
  return Number(info.changes || 0) > 0;
}

export function restoreAllUploadedFilesToDisk(
  dataDir: string,
  targetDirs: string[],
): {restoredCount: number; totalCount: number} {
  const db = initSqliteDatabase(dataDir);
  const uniqueDirs = Array.from(new Set(targetDirs.filter(Boolean).map((d) => path.resolve(d))));
  for (const dir of uniqueDirs) {
    fs.mkdirSync(dir, {recursive: true});
  }
  const rows = db
    .prepare('SELECT filename, data_blob FROM uploaded_files')
    .all() as Array<{filename: string; data_blob: Uint8Array}>;

  let restoredCount = 0;
  for (const row of rows) {
    if (!isSafeStoredFilename(row.filename) || !row.data_blob) continue;
    const buf = Buffer.from(row.data_blob);
    let wroteAny = false;
    for (const dir of uniqueDirs) {
      const dest = path.resolve(dir, row.filename);
      if (!dest.startsWith(dir + path.sep)) continue;
      if (!fs.existsSync(dest)) {
        fs.writeFileSync(dest, buf);
        wroteAny = true;
      }
    }
    if (wroteAny) restoredCount += 1;
  }
  return {restoredCount, totalCount: rows.length};
}

export function ingestExistingDiskUploadsIntoSqlite(
  dataDir: string,
  sourceDirs: string[],
): {ingestedCount: number} {
  const db = initSqliteDatabase(dataDir);
  const existingRows = db.prepare('SELECT filename FROM uploaded_files').all() as Array<{
    filename: string;
  }>;
  const known = new Set(existingRows.map((r) => r.filename));
  const uniqueDirs = Array.from(new Set(sourceDirs.filter(Boolean).map((d) => path.resolve(d))));
  let ingestedCount = 0;

  for (const dir of uniqueDirs) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir)) {
      if (!isSafeStoredFilename(entry) || known.has(entry)) continue;
      const fullPath = path.resolve(dir, entry);
      if (!fullPath.startsWith(dir + path.sep)) continue;
      try {
        const stat = fs.statSync(fullPath);
        if (!stat.isFile() || stat.size === 0 || stat.size > 25 * 1024 * 1024) continue;
        const buf = fs.readFileSync(fullPath);
        saveUploadedFileToSqlite(dataDir, {
          filename: entry,
          mimeType: detectMimeFromFilename(entry),
          buffer: buf,
          createdAt: stat.mtime.toISOString(),
        });
        known.add(entry);
        ingestedCount += 1;
      } catch {
        // skip unreadable file
      }
    }
  }
  return {ingestedCount};
}
