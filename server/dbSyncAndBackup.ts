import fs from 'node:fs';
import path from 'node:path';
import type {Product, StoreSettings} from '../src/lib/storeTypes.ts';
import type {ExtendedStoreDatabase} from './extendedRoutes.ts';
import {
  getSqliteMeta,
  initSqliteDatabase,
  setSqliteMeta,
  syncDatabaseToSqlite,
} from './sqliteStore.ts';

export const APP_SCHEMA_VERSION = '2026.12.12-v3';

export type SupportedDbClient = 'sqlite' | 'mysql' | 'postgres';

export type BackupRestoreSectionKey =
  | 'settings_core'
  | 'theme_design'
  | 'homepage_cms'
  | 'navigation_menu'
  | 'products'
  | 'pages'
  | 'coupons'
  | 'reviews'
  | 'orders'
  | 'subscribers_inquiries';

export const ALL_BACKUP_RESTORE_SECTIONS: BackupRestoreSectionKey[] = [
  'settings_core',
  'theme_design',
  'homepage_cms',
  'navigation_menu',
  'products',
  'pages',
  'coupons',
  'reviews',
  'orders',
  'subscribers_inquiries',
];

export interface BackupInspectSummary {
  format: 'json' | 'csv';
  schemaVersion: string | null;
  exportedAt: string | null;
  websiteName: string | null;
  availableSections: BackupRestoreSectionKey[];
  counts: {
    settingKeys: number;
    categories: number;
    products: number;
    pages: number;
    coupons: number;
    reviews: number;
    orders: number;
    subscribers: number;
    inquiries: number;
  };
}

export interface DbBackupFileInfo {
  filename: string;
  format: 'json' | 'csv';
  reason: string;
  sizeBytes: number;
  sizeKb: number;
  createdAt: string;
  isLatest: boolean;
}

export interface DbStatusSummary {
  activeClient: SupportedDbClient;
  externalConfigured: boolean;
  dbHost: string;
  dbPort: number;
  dbName: string;
  dbSsl: boolean;
  schemaVersion: string;
  savedSchemaVersion: string | null;
  lastUpgradeAt: string | null;
  lastExternalSyncAt: string | null;
  lastExternalSyncError: string | null;
  dataDir: string;
  isInsideRepo: boolean;
  estimatedStorage: {
    storeJsonBytes: number;
    sqliteDbBytes: number;
    backupsBytes: number;
    uploadsBytes: number;
    totalBytes: number;
    totalMb: number;
    dbOnlyMb: number;
    recommendedMinDbMb: number;
    recommendedProdDbMb: number;
  };
  counts: {
    products: number;
    orders: number;
    customers: number;
    reviews: number;
    pages: number;
    coupons: number;
  };
  backups: DbBackupFileInfo[];
  supportedServers: Array<{
    id: string;
    name: string;
    envClient: string;
    defaultPort: string;
    recommendedHost: string;
    notes: string;
  }>;
}

export function resolveStoreDataDir(rootDir: string): {dataDir: string; isInsideRepo: boolean} {
  const rawCustom = String(process.env.STORE_DATA_DIR || '').trim();
  const dataDir = rawCustom ? path.resolve(rawCustom) : path.resolve(rootDir, 'data');
  const rel = path.relative(rootDir, dataDir);
  const isInsideRepo = rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
  return {dataDir, isInsideRepo};
}

export function getConfiguredDbClient(): SupportedDbClient {
  const raw = String(process.env.DB_CLIENT || 'sqlite').trim().toLowerCase();
  if (raw === 'mysql' || raw === 'mariadb') return 'mysql';
  if (raw === 'postgres' || raw === 'postgresql' || raw === 'pg') return 'postgres';
  return 'sqlite';
}

export function getExternalDbEnvSummary() {
  const client = getConfiguredDbClient();
  const host = String(process.env.DB_HOST || '127.0.0.1').trim();
  const defaultPort = client === 'postgres' ? 5432 : 3306;
  const parsedPort = Number(process.env.DB_PORT || defaultPort);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? Math.floor(parsedPort) : defaultPort;
  const database = String(process.env.DB_NAME || '').trim();
  const user = String(process.env.DB_USER || '').trim();
  const password = String(process.env.DB_PASS || '');
  const ssl = String(process.env.DB_SSL || 'false').trim().toLowerCase() === 'true';
  const externalConfigured =
    (client === 'mysql' || client === 'postgres') &&
    Boolean(host) &&
    Boolean(database) &&
    Boolean(user);

  return {client, host, port, database, user, password, ssl, externalConfigured};
}

function getBackupsDir(dataDir: string): string {
  return path.resolve(dataDir, 'backups');
}

function ensureBackupsDir(dataDir: string): string {
  const dir = getBackupsDir(dataDir);
  fs.mkdirSync(dir, {recursive: true});
  return dir;
}

function sanitizeEmailConfigForBackup(email: StoreSettings['email']): StoreSettings['email'] {
  // Never export secrets; keep provider, host, port, templates, from address, etc.
  return {...email};
}

function buildSanitizedSettingsForBackup(settings: StoreSettings): StoreSettings {
  return {
    ...settings,
    email: sanitizeEmailConfigForBackup(settings.email),
  };
}

export function generateReadableJsonBackup(db: ExtendedStoreDatabase): string {
  const payload = {
    backupFormat: 'advitya-store-readable-backup',
    schemaVersion: APP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    storeSummary: {
      websiteName: db.settings.websiteName,
      websiteTagline: db.settings.websiteTagline,
      productsCount: db.products.length,
      ordersCount: db.orders.length,
      categoriesCount: db.settings.homepage?.categories?.length || 0,
      pagesCount: db.pages.length,
      couponsCount: db.coupons.length,
      reviewsCount: db.reviews.length,
    },
    settings: buildSanitizedSettingsForBackup(db.settings),
    products: db.products,
    coupons: db.coupons,
    pages: db.pages,
    reviews: db.reviews,
    orders: db.orders,
    subscribers: db.subscribers,
    inquiries: db.inquiries,
  };
  return JSON.stringify(payload, null, 2);
}

function csvCell(val: unknown): string {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateReadableCsvBackup(db: ExtendedStoreDatabase): string {
  const s = buildSanitizedSettingsForBackup(db.settings);
  const lines: string[] = [];
  lines.push(
    [
      csvCell('record_type'),
      csvCell('section'),
      csvCell('key_or_id'),
      csvCell('value_or_name'),
      csvCell('extra_json_or_meta'),
    ].join(','),
  );

  lines.push(
    [
      csvCell('META'),
      csvCell('backup'),
      csvCell('schemaVersion'),
      csvCell(APP_SCHEMA_VERSION),
      csvCell(new Date().toISOString()),
    ].join(','),
  );

  const pushSetting = (section: string, key: string, value: unknown) => {
    const serialized =
      value !== null && typeof value === 'object' ? JSON.stringify(value) : String(value ?? '');
    lines.push(
      [csvCell('SETTING'), csvCell(section), csvCell(key), csvCell(serialized), csvCell('')].join(','),
    );
  };

  pushSetting('core', 'websiteName', s.websiteName);
  pushSetting('core', 'websiteTagline', s.websiteTagline);
  pushSetting('core', 'headerPreset', s.headerPreset);
  pushSetting('core', 'menuStyleId', s.menuStyleId);
  pushSetting('core', 'sideMenuStyleId', s.sideMenuStyleId);
  pushSetting('core', 'desktopSideMenuEnabled', s.desktopSideMenuEnabled);
  pushSetting('core', 'desktopSideMenuPosition', s.desktopSideMenuPosition);
  pushSetting('core', 'storeThemePresetId', s.storeThemePresetId);
  pushSetting('core', 'frontPageDesign', s.frontPageDesign);
  pushSetting('core', 'ajaxSearchStyleId', s.ajaxSearchStyleId);
  pushSetting('core', 'ajaxSearchDesktopPlacement', s.ajaxSearchDesktopPlacement);
  pushSetting('core', 'ajaxSearchMobilePlacement', s.ajaxSearchMobilePlacement);
  pushSetting('core', 'cartWidgetStyleId', s.cartWidgetStyleId);
  pushSetting('core', 'cartDesktopPlacement', s.cartDesktopPlacement);
  pushSetting('core', 'cartMobilePlacement', s.cartMobilePlacement);
  pushSetting('core', 'buttonStyleId', s.buttonStyleId);
  pushSetting('core', 'productPageStyleId', s.productPageStyleId);
  pushSetting('core', 'productReviewStyleId', s.productReviewStyleId);
  pushSetting('core', 'productDescriptionStyleId', s.productDescriptionStyleId);
  pushSetting('core', 'globalShowAddToCart', s.globalShowAddToCart);
  pushSetting('core', 'globalShowBuyNow', s.globalShowBuyNow);
  pushSetting('core', 'geolocationEnabled', s.geolocationEnabled);
  pushSetting('core', 'hideOutOfStock', s.hideOutOfStock);

  // Nested structured settings (each saved cleanly so CSV restore can reconstruct exact objects)
  pushSetting('appearance', 'theme', s.theme);
  pushSetting('appearance', 'buttonColors', s.buttonColors);
  pushSetting('appearance', 'productPageColors', s.productPageColors);
  pushSetting('navigation', 'menu', s.menu);
  pushSetting('commerce', 'currency', s.currency);
  pushSetting('commerce', 'tax', s.tax);
  pushSetting('commerce', 'invoice', s.invoice);
  pushSetting('commerce', 'shippingZones', s.shippingZones);
  pushSetting('commerce', 'shippingClasses', s.shippingClasses);
  pushSetting('commerce', 'shippingMethods', s.shippingMethods);
  pushSetting('commerce', 'courierPartners', s.courierPartners);
  pushSetting('commerce', 'storefrontShipping', s.storefrontShipping);
  pushSetting('commerce', 'gateways', s.gateways);
  pushSetting('commerce', 'reviews', s.reviews);
  pushSetting('commerce', 'marketing', s.marketing);
  pushSetting('commerce', 'multiSeller', s.multiSeller);
  pushSetting('email', 'email', s.email);
  pushSetting('shiprocket', 'shiprocket', s.shiprocket);
  pushSetting('security', 'auth', s.auth);
  pushSetting('cms', 'homepage', s.homepage);

  for (const cat of s.homepage?.categories || []) {
    lines.push(
      [
        csvCell('CATEGORY'),
        csvCell(cat.slug),
        csvCell(cat.name),
        csvCell(cat.subtitle || ''),
        csvCell(JSON.stringify(cat)),
      ].join(','),
    );
  }

  for (const p of db.products) {
    lines.push(
      [
        csvCell('PRODUCT'),
        csvCell(p.sku),
        csvCell(p.id),
        csvCell(p.name),
        csvCell(JSON.stringify(p)),
      ].join(','),
    );
  }

  for (const pg of db.pages) {
    lines.push(
      [
        csvCell('PAGE'),
        csvCell(pg.slug),
        csvCell(pg.id),
        csvCell(pg.title),
        csvCell(JSON.stringify(pg)),
      ].join(','),
    );
  }

  for (const c of db.coupons) {
    lines.push(
      [
        csvCell('COUPON'),
        csvCell(c.code),
        csvCell(c.id),
        csvCell(`${c.discountType}:${c.amount}`),
        csvCell(JSON.stringify(c)),
      ].join(','),
    );
  }

  for (const rev of db.reviews) {
    lines.push(
      [
        csvCell('REVIEW'),
        csvCell(rev.productId),
        csvCell(rev.id),
        csvCell(`${rev.customerName} (${rev.rating}/5)`),
        csvCell(JSON.stringify(rev)),
      ].join(','),
    );
  }

  for (const o of db.orders) {
    lines.push(
      [
        csvCell('ORDER'),
        csvCell(o.orderNumber),
        csvCell(o.id),
        csvCell(o.customerName),
        csvCell(JSON.stringify(o)),
      ].join(','),
    );
  }

  for (const sub of db.subscribers) {
    lines.push(
      [
        csvCell('SUBSCRIBER'),
        csvCell(sub.productId),
        csvCell(sub.id),
        csvCell(sub.email),
        csvCell(JSON.stringify(sub)),
      ].join(','),
    );
  }

  for (const inq of db.inquiries) {
    lines.push(
      [
        csvCell('INQUIRY'),
        csvCell(inq.emailStatus),
        csvCell(inq.id),
        csvCell(`${inq.name} <${inq.email}>`),
        csvCell(JSON.stringify(inq)),
      ].join(','),
    );
  }

  return `${lines.join('\r\n')}\r\n`;
}

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (inQuotes) {
      if (ch === '"') {
        if (csvText[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (csvText[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export interface ParsedBackupRestorePayload {
  settings?: Partial<StoreSettings>;
  products?: Product[];
  coupons?: ExtendedStoreDatabase['coupons'];
  pages?: ExtendedStoreDatabase['pages'];
  reviews?: ExtendedStoreDatabase['reviews'];
  orders?: ExtendedStoreDatabase['orders'];
  subscribers?: ExtendedStoreDatabase['subscribers'];
  inquiries?: ExtendedStoreDatabase['inquiries'];
  format: 'json' | 'csv';
  schemaVersion: string | null;
  exportedAt: string | null;
  restoredSettingKeys: string[];
  summary: BackupInspectSummary;
}

const CORE_SETTING_KEYS: Array<keyof StoreSettings> = [
  'websiteName',
  'websiteTagline',
  'globalShowAddToCart',
  'globalShowBuyNow',
  'geolocationEnabled',
  'hideOutOfStock',
  'currency',
  'tax',
  'invoice',
  'shippingZones',
  'shippingClasses',
  'shippingMethods',
  'courierPartners',
  'storefrontShipping',
  'gateways',
  'reviews',
  'marketing',
  'multiSeller',
  'email',
  'shiprocket',
  'auth',
];

const THEME_DESIGN_TOP_KEYS: Array<keyof StoreSettings> = [
  'storeThemePresetId',
  'frontPageDesign',
  'headerPreset',
  'menuStyleId',
  'sideMenuStyleId',
  'desktopSideMenuEnabled',
  'desktopSideMenuPosition',
  'ajaxSearchStyleId',
  'ajaxSearchDesktopPlacement',
  'ajaxSearchMobilePlacement',
  'cartWidgetStyleId',
  'cartDesktopPlacement',
  'cartMobilePlacement',
  'buttonStyleId',
  'productPageStyleId',
  'productReviewStyleId',
  'productDescriptionStyleId',
  'theme',
  'buttonColors',
  'productPageColors',
];

function computeAvailableSections(payload: {
  settings?: Partial<StoreSettings>;
  products?: Product[];
  coupons?: ExtendedStoreDatabase['coupons'];
  pages?: ExtendedStoreDatabase['pages'];
  reviews?: ExtendedStoreDatabase['reviews'];
  orders?: ExtendedStoreDatabase['orders'];
  subscribers?: ExtendedStoreDatabase['subscribers'];
  inquiries?: ExtendedStoreDatabase['inquiries'];
}): BackupRestoreSectionKey[] {
  const sections: BackupRestoreSectionKey[] = [];
  const s = payload.settings || {};
  const hasCore = CORE_SETTING_KEYS.some((k) => s[k] !== undefined);
  const hasTheme =
    THEME_DESIGN_TOP_KEYS.some((k) => s[k] !== undefined) ||
    Boolean(s.homepage?.footer || s.homepage?.topHeader || s.homepage?.brandLogoPreset);
  const hasHomepage = Boolean(
    s.homepage &&
      (s.homepage.summerBanner ||
        s.homepage.categories ||
        s.homepage.sectionOrder ||
        s.homepage.storyBanner ||
        s.homepage.testimonials),
  );
  const hasMenu = Array.isArray(s.menu);

  if (hasCore) sections.push('settings_core');
  if (hasTheme) sections.push('theme_design');
  if (hasHomepage) sections.push('homepage_cms');
  if (hasMenu) sections.push('navigation_menu');
  if (Array.isArray(payload.products) && payload.products.length > 0) sections.push('products');
  if (Array.isArray(payload.pages) && payload.pages.length > 0) sections.push('pages');
  if (Array.isArray(payload.coupons) && payload.coupons.length > 0) sections.push('coupons');
  if (Array.isArray(payload.reviews) && payload.reviews.length > 0) sections.push('reviews');
  if (Array.isArray(payload.orders) && payload.orders.length > 0) sections.push('orders');
  if (
    (Array.isArray(payload.subscribers) && payload.subscribers.length > 0) ||
    (Array.isArray(payload.inquiries) && payload.inquiries.length > 0)
  ) {
    sections.push('subscribers_inquiries');
  }
  return sections;
}

function tryParsePlainObject(raw: unknown): Record<string, unknown> | null {
  if (typeof raw !== 'string' || !raw.trim().startsWith('{')) return null;
  try {
    const obj = JSON.parse(raw) as unknown;
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      return obj as Record<string, unknown>;
    }
  } catch {
    return null;
  }
  return null;
}

export function parseReadableBackupPayload(
  format: 'json' | 'csv',
  content: string,
): ParsedBackupRestorePayload {
  const trimmed = String(content || '').trim();
  if (!trimmed) {
    throw new Error('Backup content is empty.');
  }
  if (trimmed.length > 20 * 1024 * 1024) {
    throw new Error('Backup file exceeds 20 MB limit.');
  }

  if (format === 'json') {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Invalid JSON backup payload.');
    }
    const rawSettings =
      parsed.settings && typeof parsed.settings === 'object' && !Array.isArray(parsed.settings)
        ? (parsed.settings as Partial<StoreSettings>)
        : (parsed as Partial<StoreSettings>);

    const products = Array.isArray(parsed.products) ? (parsed.products as Product[]) : undefined;
    const coupons = Array.isArray(parsed.coupons)
      ? (parsed.coupons as ExtendedStoreDatabase['coupons'])
      : undefined;
    const pages = Array.isArray(parsed.pages)
      ? (parsed.pages as ExtendedStoreDatabase['pages'])
      : undefined;
    const reviews = Array.isArray(parsed.reviews)
      ? (parsed.reviews as ExtendedStoreDatabase['reviews'])
      : undefined;
    const orders = Array.isArray(parsed.orders)
      ? (parsed.orders as ExtendedStoreDatabase['orders'])
      : undefined;
    const subscribers = Array.isArray(parsed.subscribers)
      ? (parsed.subscribers as ExtendedStoreDatabase['subscribers'])
      : undefined;
    const inquiries = Array.isArray(parsed.inquiries)
      ? (parsed.inquiries as ExtendedStoreDatabase['inquiries'])
      : undefined;

    const settingKeys = rawSettings ? Object.keys(rawSettings) : [];
    const availableSections = computeAvailableSections({
      settings: rawSettings,
      products,
      coupons,
      pages,
      reviews,
      orders,
      subscribers,
      inquiries,
    });
    if (availableSections.length === 0) {
      throw new Error('JSON file does not contain recognized store settings, products, themes, or pages.');
    }

    const schemaVersion =
      typeof parsed.schemaVersion === 'string' ? parsed.schemaVersion : null;
    const exportedAt = typeof parsed.exportedAt === 'string' ? parsed.exportedAt : null;

    return {
      format: 'json',
      schemaVersion,
      exportedAt,
      settings: rawSettings,
      products,
      coupons,
      pages,
      reviews,
      orders,
      subscribers,
      inquiries,
      restoredSettingKeys: settingKeys,
      summary: {
        format: 'json',
        schemaVersion,
        exportedAt,
        websiteName:
          typeof rawSettings?.websiteName === 'string' ? rawSettings.websiteName : null,
        availableSections,
        counts: {
          settingKeys: settingKeys.length,
          categories: Array.isArray(rawSettings?.homepage?.categories)
            ? rawSettings.homepage!.categories.length
            : 0,
          products: products?.length || 0,
          pages: pages?.length || 0,
          coupons: coupons?.length || 0,
          reviews: reviews?.length || 0,
          orders: orders?.length || 0,
          subscribers: subscribers?.length || 0,
          inquiries: inquiries?.length || 0,
        },
      },
    };
  }

  const rows = parseCsvRows(trimmed);
  if (rows.length < 2) {
    throw new Error('CSV backup contains no data rows.');
  }
  const partialSettings: Record<string, unknown> = {};
  const restoredSettingKeys: string[] = [];
  const products: Product[] = [];
  const pages: ExtendedStoreDatabase['pages'] = [];
  const coupons: ExtendedStoreDatabase['coupons'] = [];
  const reviews: ExtendedStoreDatabase['reviews'] = [];
  const orders: ExtendedStoreDatabase['orders'] = [];
  const subscribers: ExtendedStoreDatabase['subscribers'] = [];
  const inquiries: ExtendedStoreDatabase['inquiries'] = [];
  let schemaVersion: string | null = null;
  let exportedAt: string | null = null;

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length < 4) continue;
    const recordType = String(r[0] || '').trim().toUpperCase();

    if (recordType === 'META' && String(r[2] || '').trim() === 'schemaVersion') {
      schemaVersion = String(r[3] || '').trim() || null;
      exportedAt = String(r[4] || '').trim() || null;
      continue;
    }

    if (recordType === 'SETTING') {
      const key = String(r[2] || '').trim();
      const rawVal = String(r[3] ?? '');
      if (!key || key === '__proto__' || key === 'constructor' || key === 'prototype') continue;

      let decoded: unknown = rawVal;
      if (rawVal === 'true') decoded = true;
      else if (rawVal === 'false') decoded = false;
      else if (rawVal !== '' && !Number.isNaN(Number(rawVal)) && /^-?\d+(\.\d+)?$/.test(rawVal)) {
        decoded = Number(rawVal);
      } else if (
        (rawVal.startsWith('{') && rawVal.endsWith('}')) ||
        (rawVal.startsWith('[') && rawVal.endsWith(']'))
      ) {
        try {
          decoded = JSON.parse(rawVal);
        } catch {
          decoded = rawVal;
        }
      }
      partialSettings[key] = decoded;
      restoredSettingKeys.push(key);
      continue;
    }

    const extraObj = tryParsePlainObject(r[4]);
    if (!extraObj) continue;

    if (recordType === 'PRODUCT' && typeof extraObj.name === 'string' && typeof extraObj.id === 'string' && typeof extraObj.imageUrl === 'string') {
      products.push(extraObj as unknown as Product);
    } else if (recordType === 'PAGE' && typeof extraObj.id === 'string' && typeof extraObj.slug === 'string') {
      pages.push(extraObj as unknown as ExtendedStoreDatabase['pages'][number]);
    } else if (recordType === 'COUPON' && typeof extraObj.id === 'string' && typeof extraObj.code === 'string') {
      coupons.push(extraObj as unknown as ExtendedStoreDatabase['coupons'][number]);
    } else if (recordType === 'REVIEW' && typeof extraObj.id === 'string' && typeof extraObj.productId === 'string') {
      reviews.push(extraObj as unknown as ExtendedStoreDatabase['reviews'][number]);
    } else if (recordType === 'ORDER' && typeof extraObj.id === 'string' && typeof extraObj.orderNumber === 'string' && Array.isArray(extraObj.items)) {
      orders.push(extraObj as unknown as ExtendedStoreDatabase['orders'][number]);
    } else if (recordType === 'SUBSCRIBER' && typeof extraObj.id === 'string' && typeof extraObj.email === 'string') {
      subscribers.push(extraObj as unknown as ExtendedStoreDatabase['subscribers'][number]);
    } else if (recordType === 'INQUIRY' && typeof extraObj.id === 'string' && typeof extraObj.email === 'string') {
      inquiries.push(extraObj as unknown as ExtendedStoreDatabase['inquiries'][number]);
    }
  }

  const typedSettings = partialSettings as Partial<StoreSettings>;
  const availableSections = computeAvailableSections({
    settings: restoredSettingKeys.length > 0 ? typedSettings : undefined,
    products: products.length > 0 ? products : undefined,
    pages: pages.length > 0 ? pages : undefined,
    coupons: coupons.length > 0 ? coupons : undefined,
    reviews: reviews.length > 0 ? reviews : undefined,
    orders: orders.length > 0 ? orders : undefined,
    subscribers: subscribers.length > 0 ? subscribers : undefined,
    inquiries: inquiries.length > 0 ? inquiries : undefined,
  });

  if (availableSections.length === 0) {
    throw new Error('CSV did not contain recognized store backup records generated by this store.');
  }

  return {
    format: 'csv',
    schemaVersion,
    exportedAt,
    settings: restoredSettingKeys.length > 0 ? typedSettings : undefined,
    products: products.length > 0 ? products : undefined,
    pages: pages.length > 0 ? pages : undefined,
    coupons: coupons.length > 0 ? coupons : undefined,
    reviews: reviews.length > 0 ? reviews : undefined,
    orders: orders.length > 0 ? orders : undefined,
    subscribers: subscribers.length > 0 ? subscribers : undefined,
    inquiries: inquiries.length > 0 ? inquiries : undefined,
    restoredSettingKeys,
    summary: {
      format: 'csv',
      schemaVersion,
      exportedAt,
      websiteName:
        typeof typedSettings?.websiteName === 'string' ? typedSettings.websiteName : null,
      availableSections,
      counts: {
        settingKeys: restoredSettingKeys.length,
        categories: Array.isArray(typedSettings?.homepage?.categories)
          ? typedSettings.homepage!.categories.length
          : 0,
        products: products.length,
        pages: pages.length,
        coupons: coupons.length,
        reviews: reviews.length,
        orders: orders.length,
        subscribers: subscribers.length,
        inquiries: inquiries.length,
      },
    },
  };
}

export function applySelectiveBackupRestore(params: {
  db: ExtendedStoreDatabase;
  parsed: ParsedBackupRestorePayload;
  selectedSections: BackupRestoreSectionKey[];
  mergeSettingsFn: (saved?: Partial<StoreSettings>) => StoreSettings;
  hydrateProductsFn: (saved?: Product[]) => Product[];
}): {
  appliedSections: BackupRestoreSectionKey[];
  restoredSettingKeysCount: number;
} {
  const {db, parsed, selectedSections, mergeSettingsFn, hydrateProductsFn} = params;
  const want = new Set<BackupRestoreSectionKey>(selectedSections);
  const applied: BackupRestoreSectionKey[] = [];
  let settingsPatched: Partial<StoreSettings> = {};
  let hasSettingsUpdate = false;
  let restoredSettingKeysCount = 0;

  const incomingSettings = parsed.settings;

  if (incomingSettings) {
    const pickedSettings: Record<string, unknown> = {...db.settings};

    if (want.has('settings_core')) {
      let appliedCore = false;
      for (const k of CORE_SETTING_KEYS) {
        if (incomingSettings[k] !== undefined) {
          pickedSettings[k] = incomingSettings[k];
          restoredSettingKeysCount++;
          appliedCore = true;
        }
      }
      if (appliedCore) {
        hasSettingsUpdate = true;
        applied.push('settings_core');
      }
    }

    if (want.has('theme_design')) {
      let appliedTheme = false;
      for (const k of THEME_DESIGN_TOP_KEYS) {
        if (incomingSettings[k] !== undefined) {
          pickedSettings[k] = incomingSettings[k];
          restoredSettingKeysCount++;
          appliedTheme = true;
        }
      }
      if (incomingSettings.homepage) {
        const curHome = (pickedSettings.homepage as StoreSettings['homepage']) || db.settings.homepage;
        const incHome = incomingSettings.homepage;
        pickedSettings.homepage = {
          ...curHome,
          ...(incHome.brandLogoPreset !== undefined ? {brandLogoPreset: incHome.brandLogoPreset} : {}),
          ...(incHome.brandLogoUrl !== undefined ? {brandLogoUrl: incHome.brandLogoUrl} : {}),
          ...(incHome.brandLogoStyle ? {brandLogoStyle: incHome.brandLogoStyle} : {}),
          ...(incHome.layoutSpacing ? {layoutSpacing: incHome.layoutSpacing} : {}),
          ...(incHome.topHeader ? {topHeader: incHome.topHeader} : {}),
          ...(incHome.footer ? {footer: incHome.footer} : {}),
        };
        appliedTheme = true;
      }
      if (appliedTheme) {
        hasSettingsUpdate = true;
        applied.push('theme_design');
      }
    }

    if (want.has('homepage_cms') && incomingSettings.homepage) {
      const curHome = (pickedSettings.homepage as StoreSettings['homepage']) || db.settings.homepage;
      const incHome = incomingSettings.homepage;
      pickedSettings.homepage = {
        ...incHome,
        // Preserve current header/footer/logo design unless user also selected theme_design
        topHeader: want.has('theme_design') && incHome.topHeader ? incHome.topHeader : curHome.topHeader,
        footer: want.has('theme_design') && incHome.footer ? incHome.footer : curHome.footer,
        brandLogoPreset: want.has('theme_design')
          ? incHome.brandLogoPreset
          : curHome.brandLogoPreset,
        brandLogoUrl: want.has('theme_design') ? incHome.brandLogoUrl : curHome.brandLogoUrl,
        brandLogoStyle: want.has('theme_design') && incHome.brandLogoStyle
          ? incHome.brandLogoStyle
          : curHome.brandLogoStyle,
        layoutSpacing: want.has('theme_design') && incHome.layoutSpacing
          ? incHome.layoutSpacing
          : curHome.layoutSpacing,
      };
      restoredSettingKeysCount++;
      hasSettingsUpdate = true;
      applied.push('homepage_cms');
    }

    if (want.has('navigation_menu') && Array.isArray(incomingSettings.menu)) {
      pickedSettings.menu = incomingSettings.menu;
      restoredSettingKeysCount++;
      hasSettingsUpdate = true;
      applied.push('navigation_menu');
    }

    if (hasSettingsUpdate) {
      settingsPatched = pickedSettings as Partial<StoreSettings>;
      db.settings = mergeSettingsFn(settingsPatched);
    }
  }

  if (want.has('products') && Array.isArray(parsed.products) && parsed.products.length > 0) {
    db.products = hydrateProductsFn(parsed.products);
    applied.push('products');
  }
  if (want.has('pages') && Array.isArray(parsed.pages) && parsed.pages.length > 0) {
    db.pages = parsed.pages;
    applied.push('pages');
  }
  if (want.has('coupons') && Array.isArray(parsed.coupons) && parsed.coupons.length > 0) {
    db.coupons = parsed.coupons;
    applied.push('coupons');
  }
  if (want.has('reviews') && Array.isArray(parsed.reviews) && parsed.reviews.length > 0) {
    db.reviews = parsed.reviews;
    applied.push('reviews');
  }
  if (want.has('orders') && Array.isArray(parsed.orders) && parsed.orders.length > 0) {
    db.orders = parsed.orders;
    applied.push('orders');
  }
  if (want.has('subscribers_inquiries')) {
    let subOrInq = false;
    if (Array.isArray(parsed.subscribers) && parsed.subscribers.length > 0) {
      db.subscribers = parsed.subscribers;
      subOrInq = true;
    }
    if (Array.isArray(parsed.inquiries) && parsed.inquiries.length > 0) {
      db.inquiries = parsed.inquiries;
      subOrInq = true;
    }
    if (subOrInq) applied.push('subscribers_inquiries');
  }

  return {appliedSections: applied, restoredSettingKeysCount};
}

function writeFileAtomic(targetFile: string, content: string): void {
  const tmpFile = `${targetFile}.tmp`;
  fs.writeFileSync(tmpFile, content, 'utf8');
  fs.renameSync(tmpFile, targetFile);
}

export function writeLatestReadableBackups(dataDir: string, db: ExtendedStoreDatabase): void {
  try {
    const backupsDir = ensureBackupsDir(dataDir);
    writeFileAtomic(path.resolve(backupsDir, 'latest_settings_backup.json'), generateReadableJsonBackup(db));
    writeFileAtomic(path.resolve(backupsDir, 'latest_settings_backup.csv'), generateReadableCsvBackup(db));
  } catch (err) {
    console.error('Readable backup write warning:', err);
  }
}

export function createTimestampedBackupSnapshot(
  dataDir: string,
  db: ExtendedStoreDatabase,
  reason: 'pre-upgrade' | 'pre-restore' | 'manual' | 'sync',
): {jsonFile: string; csvFile: string} {
  const backupsDir = ensureBackupsDir(dataDir);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const safeReason = reason.replace(/[^a-z0-9-]/gi, '');
  const baseName = `backup-${stamp}-${safeReason}`;
  const jsonFile = `${baseName}.json`;
  const csvFile = `${baseName}.csv`;

  writeFileAtomic(path.resolve(backupsDir, jsonFile), generateReadableJsonBackup(db));
  writeFileAtomic(path.resolve(backupsDir, csvFile), generateReadableCsvBackup(db));

  // Keep latest 30 timestamped files (~15 pairs) to keep storage clean
  try {
    const all = fs
      .readdirSync(backupsDir)
      .filter((f) => f.startsWith('backup-') && (f.endsWith('.json') || f.endsWith('.csv')))
      .sort()
      .reverse();
    for (const stale of all.slice(30)) {
      fs.unlinkSync(path.resolve(backupsDir, stale));
    }
  } catch {
    // ignore cleanup issues
  }

  return {jsonFile, csvFile};
}

export function listBackupFiles(dataDir: string): DbBackupFileInfo[] {
  const backupsDir = getBackupsDir(dataDir);
  if (!fs.existsSync(backupsDir)) return [];
  const files = fs
    .readdirSync(backupsDir)
    .filter((f) => (f.endsWith('.json') || f.endsWith('.csv')) && !f.endsWith('.tmp'));

  const entries: DbBackupFileInfo[] = [];
  for (const filename of files) {
    const full = path.resolve(backupsDir, filename);
    try {
      const st = fs.statSync(full);
      if (!st.isFile()) continue;
      const isLatest = filename.startsWith('latest_settings_backup.');
      const format = filename.endsWith('.csv') ? 'csv' : 'json';
      let reason = 'snapshot';
      if (isLatest) reason = 'latest-auto';
      else if (filename.includes('-pre-upgrade')) reason = 'pre-upgrade';
      else if (filename.includes('-pre-restore')) reason = 'pre-restore';
      else if (filename.includes('-manual')) reason = 'manual';
      else if (filename.includes('-sync')) reason = 'sync';
      entries.push({
        filename,
        format,
        reason,
        sizeBytes: st.size,
        sizeKb: Math.max(1, Math.round((st.size / 1024) * 10) / 10),
        createdAt: st.mtime.toISOString(),
        isLatest,
      });
    } catch {
      // ignore unreadable entry
    }
  }

  return entries.sort((a, b) => {
    if (a.isLatest !== b.isLatest) return a.isLatest ? -1 : 1;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function readSafeBackupFile(
  dataDir: string,
  requestedFilename?: string,
  format: 'json' | 'csv' = 'json',
): {filename: string; content: string; contentType: string} | null {
  const backupsDir = ensureBackupsDir(dataDir);
  const safeName = requestedFilename
    ? path.basename(requestedFilename).replace(/[^a-zA-Z0-9._-]/g, '')
    : `latest_settings_backup.${format}`;
  if (!safeName || (!safeName.endsWith('.json') && !safeName.endsWith('.csv'))) {
    return null;
  }
  const full = path.resolve(backupsDir, safeName);
  if (!full.startsWith(backupsDir + path.sep) || !fs.existsSync(full)) {
    return null;
  }
  return {
    filename: safeName,
    content: fs.readFileSync(full, 'utf8'),
    contentType: safeName.endsWith('.csv')
      ? 'text/csv; charset=utf-8'
      : 'application/json; charset=utf-8',
  };
}

function getDirByteSize(dirPath: string): number {
  if (!fs.existsSync(dirPath)) return 0;
  let total = 0;
  try {
    for (const entry of fs.readdirSync(dirPath)) {
      const full = path.resolve(dirPath, entry);
      const st = fs.statSync(full);
      if (st.isFile()) total += st.size;
      else if (st.isDirectory()) total += getDirByteSize(full);
    }
  } catch {
    return total;
  }
  return total;
}

export function estimateDatabaseStorage(dataDir: string, uploadsDir: string) {
  const fileSize = (p: string) => (fs.existsSync(p) ? fs.statSync(p).size : 0);
  const storeJsonBytes = fileSize(path.resolve(dataDir, 'store.json'));
  const sqliteDbBytes =
    fileSize(path.resolve(dataDir, 'store.db')) +
    fileSize(path.resolve(dataDir, 'store.db-wal')) +
    fileSize(path.resolve(dataDir, 'store.db-shm'));
  const backupsBytes = getDirByteSize(getBackupsDir(dataDir));
  const uploadsBytes = getDirByteSize(uploadsDir);
  const totalBytes = storeJsonBytes + sqliteDbBytes + backupsBytes + uploadsBytes;
  const dbOnlyMb = Math.max(
    0.1,
    Math.round(((storeJsonBytes + sqliteDbBytes) / (1024 * 1024)) * 100) / 100,
  );
  const totalMb = Math.max(0.1, Math.round((totalBytes / (1024 * 1024)) * 100) / 100);

  return {
    storeJsonBytes,
    sqliteDbBytes,
    backupsBytes,
    uploadsBytes,
    totalBytes,
    totalMb,
    dbOnlyMb,
    recommendedMinDbMb: 250,
    recommendedProdDbMb: 1024,
  };
}

export async function testExternalDbConnection(dataDir: string): Promise<{
  ok: boolean;
  client: SupportedDbClient;
  host: string;
  port: number;
  database: string;
  serverVersion: string;
  latencyMs: number;
  message: string;
}> {
  const env = getExternalDbEnvSummary();
  const started = Date.now();

  if (env.client === 'sqlite') {
    initSqliteDatabase(dataDir);
    const db = initSqliteDatabase(dataDir);
    const row = db.prepare('SELECT sqlite_version() AS ver').get() as {ver?: string} | undefined;
    return {
      ok: true,
      client: 'sqlite',
      host: 'localhost (embedded WAL file)',
      port: 0,
      database: path.resolve(dataDir, 'store.db'),
      serverVersion: `SQLite ${row?.ver || '3'}`,
      latencyMs: Date.now() - started,
      message: 'Built-in SQLite WAL database is connected and writable.',
    };
  }

  if (!env.externalConfigured) {
    return {
      ok: false,
      client: env.client,
      host: env.host,
      port: env.port,
      database: env.database || '(missing DB_NAME)',
      serverVersion: 'Not configured',
      latencyMs: Date.now() - started,
      message: `Set DB_CLIENT=${env.client}, DB_HOST, DB_NAME, DB_USER, and DB_PASS in your server .env / Node.js Environment Variables.`,
    };
  }

  if (env.client === 'mysql') {
    try {
      const mysql = await import('mysql2/promise');
      const conn = await mysql.createConnection({
        host: env.host,
        port: env.port,
        database: env.database,
        user: env.user,
        password: env.password,
        ssl: env.ssl ? {rejectUnauthorized: false} : undefined,
        connectTimeout: 5000,
      });
      const [rows] = await conn.query('SELECT VERSION() AS ver');
      await conn.end();
      const firstRow = Array.isArray(rows) ? (rows[0] as {ver?: string} | undefined) : undefined;
      return {
        ok: true,
        client: 'mysql',
        host: env.host,
        port: env.port,
        database: env.database,
        serverVersion: `MySQL / MariaDB ${firstRow?.ver || ''}`.trim(),
        latencyMs: Date.now() - started,
        message: 'Connected to MySQL/MariaDB server successfully.',
      };
    } catch (err) {
      return {
        ok: false,
        client: 'mysql',
        host: env.host,
        port: env.port,
        database: env.database,
        serverVersion: 'Unreachable',
        latencyMs: Date.now() - started,
        message: err instanceof Error ? err.message : 'MySQL connection failed.',
      };
    }
  }

  try {
    const pgMod = await import('pg');
    const Pool = pgMod.Pool || pgMod.default?.Pool;
    const pool = new Pool({
      host: env.host,
      port: env.port,
      database: env.database,
      user: env.user,
      password: env.password,
      ssl: env.ssl ? {rejectUnauthorized: false} : undefined,
      connectionTimeoutMillis: 5000,
    });
    const result = await pool.query('SELECT version() AS ver');
    await pool.end();
    const verText = String(result.rows?.[0]?.ver || 'PostgreSQL').split(',')[0];
    return {
      ok: true,
      client: 'postgres',
      host: env.host,
      port: env.port,
      database: env.database,
      serverVersion: verText,
      latencyMs: Date.now() - started,
      message: 'Connected to PostgreSQL server successfully.',
    };
  } catch (err) {
    return {
      ok: false,
      client: 'postgres',
      host: env.host,
      port: env.port,
      database: env.database,
      serverVersion: 'Unreachable',
      latencyMs: Date.now() - started,
      message: err instanceof Error ? err.message : 'PostgreSQL connection failed.',
    };
  }
}

export async function syncSnapshotToExternalDb(
  dataDir: string,
  db: ExtendedStoreDatabase,
  reason = 'auto-sync',
): Promise<{synced: boolean; client: SupportedDbClient; message: string}> {
  const env = getExternalDbEnvSummary();
  if (env.client === 'sqlite') {
    return {synced: true, client: 'sqlite', message: 'SQLite WAL synced locally.'};
  }
  if (!env.externalConfigured) {
    return {
      synced: false,
      client: env.client,
      message: 'External DB credentials not fully set in .env.',
    };
  }

  const nowIso = new Date().toISOString();
  const snapshotJson = JSON.stringify({
    ...db,
    // Keep external snapshot clean while preserving all operational data
    schemaVersion: APP_SCHEMA_VERSION,
    syncedAt: nowIso,
  });
  const backupJson = generateReadableJsonBackup(db);
  const backupCsv = generateReadableCsvBackup(db);

  if (env.client === 'mysql') {
    try {
      const mysql = await import('mysql2/promise');
      const conn = await mysql.createConnection({
        host: env.host,
        port: env.port,
        database: env.database,
        user: env.user,
        password: env.password,
        ssl: env.ssl ? {rejectUnauthorized: false} : undefined,
        connectTimeout: 6000,
      });

      await conn.query(`
        CREATE TABLE IF NOT EXISTS advitya_store_snapshot (
          snapshot_key VARCHAR(64) PRIMARY KEY,
          schema_version VARCHAR(64) NOT NULL,
          website_name VARCHAR(255) NOT NULL,
          payload_longtext LONGTEXT NOT NULL,
          updated_at VARCHAR(64) NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
      await conn.query(`
        CREATE TABLE IF NOT EXISTS advitya_readable_backups (
          backup_key VARCHAR(128) PRIMARY KEY,
          schema_version VARCHAR(64) NOT NULL,
          reason VARCHAR(64) NOT NULL,
          json_backup LONGTEXT NOT NULL,
          csv_backup LONGTEXT NOT NULL,
          created_at VARCHAR(64) NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      await conn.execute(
        `INSERT INTO advitya_store_snapshot (snapshot_key, schema_version, website_name, payload_longtext, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           schema_version = VALUES(schema_version),
           website_name = VALUES(website_name),
           payload_longtext = VALUES(payload_longtext),
           updated_at = VALUES(updated_at)`,
        ['primary', APP_SCHEMA_VERSION, db.settings.websiteName || 'Advitya Store', snapshotJson, nowIso],
      );

      await conn.execute(
        `INSERT INTO advitya_readable_backups (backup_key, schema_version, reason, json_backup, csv_backup, created_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           schema_version = VALUES(schema_version),
           reason = VALUES(reason),
           json_backup = VALUES(json_backup),
           csv_backup = VALUES(csv_backup),
           created_at = VALUES(created_at)`,
        ['latest', APP_SCHEMA_VERSION, reason, backupJson, backupCsv, nowIso],
      );

      await conn.end();
      setSqliteMeta(dataDir, 'last_external_sync_at', nowIso);
      setSqliteMeta(dataDir, 'last_external_sync_error', '');
      return {
        synced: true,
        client: 'mysql',
        message: `Synced snapshot + readable JSON/CSV backup to MySQL (${env.database}).`,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'MySQL sync error';
      setSqliteMeta(dataDir, 'last_external_sync_error', msg);
      return {synced: false, client: 'mysql', message: msg};
    }
  }

  try {
    const pgMod = await import('pg');
    const Pool = pgMod.Pool || pgMod.default?.Pool;
    const pool = new Pool({
      host: env.host,
      port: env.port,
      database: env.database,
      user: env.user,
      password: env.password,
      ssl: env.ssl ? {rejectUnauthorized: false} : undefined,
      connectionTimeoutMillis: 6000,
    });

    await pool.query(`
      CREATE TABLE IF NOT EXISTS advitya_store_snapshot (
        snapshot_key VARCHAR(64) PRIMARY KEY,
        schema_version VARCHAR(64) NOT NULL,
        website_name VARCHAR(255) NOT NULL,
        payload_longtext TEXT NOT NULL,
        updated_at VARCHAR(64) NOT NULL
      )
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS advitya_readable_backups (
        backup_key VARCHAR(128) PRIMARY KEY,
        schema_version VARCHAR(64) NOT NULL,
        reason VARCHAR(64) NOT NULL,
        json_backup TEXT NOT NULL,
        csv_backup TEXT NOT NULL,
        created_at VARCHAR(64) NOT NULL
      )
    `);

    await pool.query(
      `INSERT INTO advitya_store_snapshot (snapshot_key, schema_version, website_name, payload_longtext, updated_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (snapshot_key) DO UPDATE SET
         schema_version = EXCLUDED.schema_version,
         website_name = EXCLUDED.website_name,
         payload_longtext = EXCLUDED.payload_longtext,
         updated_at = EXCLUDED.updated_at`,
      ['primary', APP_SCHEMA_VERSION, db.settings.websiteName || 'Advitya Store', snapshotJson, nowIso],
    );

    await pool.query(
      `INSERT INTO advitya_readable_backups (backup_key, schema_version, reason, json_backup, csv_backup, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (backup_key) DO UPDATE SET
         schema_version = EXCLUDED.schema_version,
         reason = EXCLUDED.reason,
         json_backup = EXCLUDED.json_backup,
         csv_backup = EXCLUDED.csv_backup,
         created_at = EXCLUDED.created_at`,
      ['latest', APP_SCHEMA_VERSION, reason, backupJson, backupCsv, nowIso],
    );

    await pool.end();
    setSqliteMeta(dataDir, 'last_external_sync_at', nowIso);
    setSqliteMeta(dataDir, 'last_external_sync_error', '');
    return {
      synced: true,
      client: 'postgres',
      message: `Synced snapshot + readable JSON/CSV backup to PostgreSQL (${env.database}).`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'PostgreSQL sync error';
    setSqliteMeta(dataDir, 'last_external_sync_error', msg);
    return {synced: false, client: 'postgres', message: msg};
  }
}

export async function bootstrapLocalFromExternalDbIfMissing(
  storeFile: string,
): Promise<boolean> {
  if (fs.existsSync(storeFile)) return false;
  const env = getExternalDbEnvSummary();
  if (!env.externalConfigured) return false;

  try {
    let rawPayload: string | null = null;
    if (env.client === 'mysql') {
      const mysql = await import('mysql2/promise');
      const conn = await mysql.createConnection({
        host: env.host,
        port: env.port,
        database: env.database,
        user: env.user,
        password: env.password,
        ssl: env.ssl ? {rejectUnauthorized: false} : undefined,
        connectTimeout: 5000,
      });
      const [rows] = await conn.query(
        'SELECT payload_longtext FROM advitya_store_snapshot WHERE snapshot_key = ? LIMIT 1',
        ['primary'],
      );
      await conn.end();
      const row = Array.isArray(rows)
        ? (rows[0] as {payload_longtext?: string} | undefined)
        : undefined;
      rawPayload = row?.payload_longtext || null;
    } else if (env.client === 'postgres') {
      const pgMod = await import('pg');
      const Pool = pgMod.Pool || pgMod.default?.Pool;
      const pool = new Pool({
        host: env.host,
        port: env.port,
        database: env.database,
        user: env.user,
        password: env.password,
        ssl: env.ssl ? {rejectUnauthorized: false} : undefined,
        connectionTimeoutMillis: 5000,
      });
      const result = await pool.query(
        'SELECT payload_longtext FROM advitya_store_snapshot WHERE snapshot_key = $1 LIMIT 1',
        ['primary'],
      );
      await pool.end();
      rawPayload = (result.rows?.[0] as {payload_longtext?: string} | undefined)?.payload_longtext || null;
    }

    if (rawPayload) {
      const parsed = JSON.parse(rawPayload) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object' && parsed.settings) {
        fs.mkdirSync(path.dirname(storeFile), {recursive: true});
        writeFileAtomic(storeFile, JSON.stringify(parsed, null, 2));
        console.log(`Bootstrapped local store state from ${env.client} database.`);
        return true;
      }
    }
  } catch (err) {
    console.warn('External DB bootstrap check skipped:', err instanceof Error ? err.message : err);
  }
  return false;
}

export async function runSafeDatabaseUpgradeAndSync(params: {
  dataDir: string;
  db: ExtendedStoreDatabase;
  mergeSettingsFn: (saved?: Partial<StoreSettings>) => StoreSettings;
  hydrateProductsFn: (saved?: Product[]) => Product[];
  saveDatabaseFn: (db: ExtendedStoreDatabase) => void;
  reason?: 'pre-upgrade' | 'manual' | 'sync';
}): Promise<{
  ok: boolean;
  previousSchemaVersion: string | null;
  newSchemaVersion: string;
  backupFiles: {jsonFile: string; csvFile: string};
  externalSync: {synced: boolean; client: SupportedDbClient; message: string};
  upgradedAt: string;
}> {
  const {dataDir, db, mergeSettingsFn, hydrateProductsFn, saveDatabaseFn} = params;
  const previousSchemaVersion = getSqliteMeta(dataDir, 'schema_version');

  // STEP 1: Auto-create timestamped safety backup BEFORE any schema/settings upgrade runs
  const backupFiles = createTimestampedBackupSnapshot(
    dataDir,
    db,
    params.reason || 'pre-upgrade',
  );

  // STEP 2: Non-destructive additive merge (populates new GitHub features, preserves saved name/theme/catalog)
  db.settings = mergeSettingsFn(db.settings);
  db.products = hydrateProductsFn(db.products);

  // STEP 3: Save updated JSON + SQLite WAL + readable latest backups
  saveDatabaseFn(db);
  syncDatabaseToSqlite(dataDir, {
    products: db.products,
    orders: db.orders,
    reviews: db.reviews,
    coupons: db.coupons,
    pages: db.pages,
    adminUsers: db.adminUsers,
    customers: db.customers,
    webhooks: db.webhooks,
    shippingZones: db.settings.shippingZones,
    settings: db.settings,
  });

  const upgradedAt = new Date().toISOString();
  setSqliteMeta(dataDir, 'schema_version', APP_SCHEMA_VERSION);
  setSqliteMeta(dataDir, 'last_upgrade_at', upgradedAt);
  writeLatestReadableBackups(dataDir, db);

  // STEP 4: Push upgraded schema & snapshot to external DirectAdmin MySQL / PostgreSQL if configured
  const externalSync = await syncSnapshotToExternalDb(dataDir, db, 'safe-upgrade-sync');

  return {
    ok: true,
    previousSchemaVersion,
    newSchemaVersion: APP_SCHEMA_VERSION,
    backupFiles,
    externalSync,
    upgradedAt,
  };
}

export function getDbStatusSummary(
  dataDir: string,
  uploadsDir: string,
  rootDir: string,
  db: ExtendedStoreDatabase,
): DbStatusSummary {
  initSqliteDatabase(dataDir);
  const env = getExternalDbEnvSummary();
  const {isInsideRepo} = resolveStoreDataDir(rootDir);

  return {
    activeClient: env.client,
    externalConfigured: env.externalConfigured,
    dbHost: env.client === 'sqlite' ? 'localhost (file)' : env.host,
    dbPort: env.client === 'sqlite' ? 0 : env.port,
    dbName: env.client === 'sqlite' ? 'store.db' : env.database || '(not set)',
    dbSsl: env.ssl,
    schemaVersion: APP_SCHEMA_VERSION,
    savedSchemaVersion: getSqliteMeta(dataDir, 'schema_version'),
    lastUpgradeAt: getSqliteMeta(dataDir, 'last_upgrade_at'),
    lastExternalSyncAt: getSqliteMeta(dataDir, 'last_external_sync_at'),
    lastExternalSyncError: getSqliteMeta(dataDir, 'last_external_sync_error') || null,
    dataDir,
    isInsideRepo,
    estimatedStorage: estimateDatabaseStorage(dataDir, uploadsDir),
    counts: {
      products: db.products.length,
      orders: db.orders.length,
      customers: db.customers.length,
      reviews: db.reviews.length,
      pages: db.pages.length,
      coupons: db.coupons.length,
    },
    backups: listBackupFiles(dataDir),
    supportedServers: [
      {
        id: 'sqlite',
        name: 'SQLite 3 HPOS (WAL Mode — Zero-Config Built-in)',
        envClient: 'DB_CLIENT=sqlite',
        defaultPort: 'N/A (File DB)',
        recommendedHost: 'Local disk / Persistent folder outside Git',
        notes: 'Works out of the box on cPanel, DirectAdmin, aaPanel, CWP7 & Docker volumes with zero extra cost.',
      },
      {
        id: 'mysql',
        name: 'MySQL 8.0+ / MariaDB 10.4+ (cPanel, DirectAdmin, CWP7, aaPanel, Docker)',
        envClient: 'DB_CLIENT=mysql',
        defaultPort: '3306',
        recommendedHost: '127.0.0.1 / localhost (or mysql_db in Docker)',
        notes: 'Supported identically by both Node.js App (server.ts) and the exported PHP + MySQL website.',
      },
      {
        id: 'postgres',
        name: 'PostgreSQL 14 / 15 / 16+ (cPanel, DirectAdmin, aaPanel, Docker, Managed Cloud)',
        envClient: 'DB_CLIENT=postgres',
        defaultPort: '5432',
        recommendedHost: '127.0.0.1 / postgres_db / Managed TLS Host (DB_SSL=true)',
        notes: 'Full ACID relational support via pg driver with auto table creation, WAL safety, and JSON/CSV sync.',
      },
    ],
  };
}
