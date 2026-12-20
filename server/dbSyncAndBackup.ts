import fs from 'node:fs';
import path from 'node:path';
import type {Product, StoreSettings} from '../src/lib/storeTypes.ts';
import type {ExtendedStoreDatabase} from './extendedRoutes.ts';
import {
  getSqliteMeta,
  getUploadedFileFromSqlite,
  initSqliteDatabase,
  listUploadedFilesMetaFromSqlite,
  recoverCoreStateFromSqlite,
  restoreAllUploadedFilesToDisk,
  saveUploadedFileToSqlite,
  setSqliteMeta,
  syncDatabaseToSqlite,
} from './sqliteStore.ts';

export const APP_SCHEMA_VERSION = '2026.12.14-v5';

export type SupportedDbClient = 'sqlite' | 'mysql' | 'postgres';

export type SyncEngineId = 'active_node' | 'sqlite' | 'mysql' | 'postgres' | 'local_json';

export interface ExternalDbTargetConfig {
  enabled: boolean;
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  ssl: boolean;
}

export interface DbReplicationConfig {
  autoSyncMainToSqlite: boolean;
  autoMirrorBetweenEngines: boolean;
  autoFailoverToSqlite: boolean;
  mysql: ExternalDbTargetConfig;
  postgres: ExternalDbTargetConfig;
  updatedAt: string | null;
}

export interface PublicExternalDbTargetView {
  enabled: boolean;
  host: string;
  port: number;
  database: string;
  user: string;
  hasPassword: boolean;
  ssl: boolean;
  fromEnv: boolean;
}

export interface PublicDbReplicationView {
  autoSyncMainToSqlite: boolean;
  autoMirrorBetweenEngines: boolean;
  autoFailoverToSqlite: boolean;
  mysql: PublicExternalDbTargetView;
  postgres: PublicExternalDbTargetView;
  updatedAt: string | null;
}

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
  lastSqliteMirrorAt: string | null;
  failoverNotice: string | null;
  replication: PublicDbReplicationView;
  dataDir: string;
  isInsideRepo: boolean;
  uploadsDir: string;
  uploadsIsInsideRepo: boolean;
  mediaVaultFilesCount: number;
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

export function resolveStoreUploadsDir(
  rootDir: string,
  dataDir?: string,
): {
  uploadsDir: string;
  mediaVaultDir: string;
  legacyUploadsDir: string;
  isInsideRepo: boolean;
} {
  const resolvedDataDir = dataDir ? path.resolve(dataDir) : resolveStoreDataDir(rootDir).dataDir;
  const rawUploads = String(process.env.STORE_UPLOADS_DIR || '').trim();
  const rawData = String(process.env.STORE_DATA_DIR || '').trim();
  const legacyUploadsDir = path.resolve(rootDir, 'uploads');
  const uploadsDir = rawUploads
    ? path.resolve(rawUploads)
    : rawData
      ? path.resolve(resolvedDataDir, 'uploads')
      : legacyUploadsDir;
  const mediaVaultDir = path.resolve(resolvedDataDir, 'media-vault');
  const rel = path.relative(rootDir, uploadsDir);
  const isInsideRepo = rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
  return {uploadsDir, mediaVaultDir, legacyUploadsDir, isInsideRepo};
}

export function getConfiguredDbClient(): SupportedDbClient {
  const raw = String(process.env.DB_CLIENT || 'sqlite').trim().toLowerCase();
  if (raw === 'mysql' || raw === 'mariadb') return 'mysql';
  if (raw === 'postgres' || raw === 'postgresql' || raw === 'pg') return 'postgres';
  return 'sqlite';
}

function getReplicationConfigPath(dataDir: string): string {
  return path.resolve(dataDir, 'db-replication.json');
}

export function loadDbReplicationConfig(dataDir?: string): DbReplicationConfig {
  const envClient = getConfiguredDbClient();
  const envHost = String(process.env.DB_HOST || '127.0.0.1').trim();
  const envPort = Number(process.env.DB_PORT || 0);
  const envName = String(process.env.DB_NAME || '').trim();
  const envUser = String(process.env.DB_USER || '').trim();
  const envPass = String(process.env.DB_PASS || '');
  const envSsl = String(process.env.DB_SSL || 'false').trim().toLowerCase() === 'true';

  const baseMysql: ExternalDbTargetConfig = {
    enabled: envClient === 'mysql' && Boolean(envHost && envName && envUser),
    host: envClient === 'mysql' ? envHost : '127.0.0.1',
    port: envClient === 'mysql' && envPort > 0 ? Math.floor(envPort) : 3306,
    database: envClient === 'mysql' ? envName : '',
    user: envClient === 'mysql' ? envUser : '',
    password: envClient === 'mysql' ? envPass : '',
    ssl: envClient === 'mysql' ? envSsl : false,
  };

  const basePostgres: ExternalDbTargetConfig = {
    enabled: envClient === 'postgres' && Boolean(envHost && envName && envUser),
    host: envClient === 'postgres' ? envHost : '127.0.0.1',
    port: envClient === 'postgres' && envPort > 0 ? Math.floor(envPort) : 5432,
    database: envClient === 'postgres' ? envName : '',
    user: envClient === 'postgres' ? envUser : '',
    password: envClient === 'postgres' ? envPass : '',
    ssl: envClient === 'postgres' ? envSsl : false,
  };

  const defaults: DbReplicationConfig = {
    autoSyncMainToSqlite: true,
    autoMirrorBetweenEngines: true,
    autoFailoverToSqlite: true,
    mysql: baseMysql,
    postgres: basePostgres,
    updatedAt: null,
  };

  if (!dataDir) return defaults;
  const cfgPath = getReplicationConfigPath(dataDir);
  if (!fs.existsSync(cfgPath)) return defaults;

  try {
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as Partial<DbReplicationConfig>;
    const mergeTarget = (
      saved: Partial<ExternalDbTargetConfig> | undefined,
      base: ExternalDbTargetConfig,
      defPort: number,
    ): ExternalDbTargetConfig => {
      const host = String(saved?.host ?? base.host).trim() || '127.0.0.1';
      const portRaw = Number(saved?.port ?? base.port ?? defPort);
      const port = Number.isFinite(portRaw) && portRaw > 0 ? Math.floor(portRaw) : defPort;
      const database = String(saved?.database ?? base.database).trim();
      const user = String(saved?.user ?? base.user).trim();
      const password =
        typeof saved?.password === 'string' && saved.password.length > 0
          ? saved.password
          : base.password;
      const ssl = typeof saved?.ssl === 'boolean' ? saved.ssl : base.ssl;
      const enabled =
        typeof saved?.enabled === 'boolean'
          ? saved.enabled && Boolean(host && database && user)
          : base.enabled || Boolean(database && user);
      return {enabled, host, port, database, user, password, ssl};
    };

    return {
      autoSyncMainToSqlite:
        typeof raw.autoSyncMainToSqlite === 'boolean' ? raw.autoSyncMainToSqlite : true,
      autoMirrorBetweenEngines:
        typeof raw.autoMirrorBetweenEngines === 'boolean' ? raw.autoMirrorBetweenEngines : true,
      autoFailoverToSqlite:
        typeof raw.autoFailoverToSqlite === 'boolean' ? raw.autoFailoverToSqlite : true,
      mysql: mergeTarget(raw.mysql, baseMysql, 3306),
      postgres: mergeTarget(raw.postgres, basePostgres, 5432),
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : null,
    };
  } catch {
    return defaults;
  }
}

export function saveDbReplicationConfig(
  dataDir: string,
  incoming: {
    autoSyncMainToSqlite?: boolean;
    autoMirrorBetweenEngines?: boolean;
    autoFailoverToSqlite?: boolean;
    mysql?: Partial<ExternalDbTargetConfig> & {clearPassword?: boolean};
    postgres?: Partial<ExternalDbTargetConfig> & {clearPassword?: boolean};
  },
): DbReplicationConfig {
  const existing = loadDbReplicationConfig(dataDir);
  const nextTarget = (
    cur: ExternalDbTargetConfig,
    patch: (Partial<ExternalDbTargetConfig> & {clearPassword?: boolean}) | undefined,
    defPort: number,
  ): ExternalDbTargetConfig => {
    if (!patch) return cur;
    const host = typeof patch.host === 'string' ? patch.host.trim() || '127.0.0.1' : cur.host;
    const pNum = Number(patch.port ?? cur.port ?? defPort);
    const port = Number.isFinite(pNum) && pNum > 0 ? Math.floor(pNum) : defPort;
    const database =
      typeof patch.database === 'string' ? patch.database.trim() : cur.database;
    const user = typeof patch.user === 'string' ? patch.user.trim() : cur.user;
    let password = cur.password;
    if (patch.clearPassword) password = '';
    else if (typeof patch.password === 'string' && patch.password.length > 0) {
      password = patch.password;
    }
    const ssl = typeof patch.ssl === 'boolean' ? patch.ssl : cur.ssl;
    const hasCore = Boolean(host && database && user);
    const enabled =
      typeof patch.enabled === 'boolean' ? patch.enabled && hasCore : hasCore && cur.enabled;
    return {enabled, host, port, database, user, password, ssl};
  };

  const next: DbReplicationConfig = {
    autoSyncMainToSqlite:
      typeof incoming.autoSyncMainToSqlite === 'boolean'
        ? incoming.autoSyncMainToSqlite
        : existing.autoSyncMainToSqlite,
    autoMirrorBetweenEngines:
      typeof incoming.autoMirrorBetweenEngines === 'boolean'
        ? incoming.autoMirrorBetweenEngines
        : existing.autoMirrorBetweenEngines,
    autoFailoverToSqlite:
      typeof incoming.autoFailoverToSqlite === 'boolean'
        ? incoming.autoFailoverToSqlite
        : existing.autoFailoverToSqlite,
    mysql: nextTarget(existing.mysql, incoming.mysql, 3306),
    postgres: nextTarget(existing.postgres, incoming.postgres, 5432),
    updatedAt: new Date().toISOString(),
  };

  fs.mkdirSync(dataDir, {recursive: true});
  writeFileAtomic(getReplicationConfigPath(dataDir), JSON.stringify(next, null, 2));
  return next;
}

export function getPublicReplicationView(dataDir: string): PublicDbReplicationView {
  const cfg = loadDbReplicationConfig(dataDir);
  const envClient = getConfiguredDbClient();
  return {
    autoSyncMainToSqlite: cfg.autoSyncMainToSqlite,
    autoMirrorBetweenEngines: cfg.autoMirrorBetweenEngines,
    autoFailoverToSqlite: cfg.autoFailoverToSqlite,
    mysql: {
      enabled: cfg.mysql.enabled,
      host: cfg.mysql.host,
      port: cfg.mysql.port,
      database: cfg.mysql.database,
      user: cfg.mysql.user,
      hasPassword: Boolean(cfg.mysql.password),
      ssl: cfg.mysql.ssl,
      fromEnv: envClient === 'mysql' && Boolean(process.env.DB_NAME),
    },
    postgres: {
      enabled: cfg.postgres.enabled,
      host: cfg.postgres.host,
      port: cfg.postgres.port,
      database: cfg.postgres.database,
      user: cfg.postgres.user,
      hasPassword: Boolean(cfg.postgres.password),
      ssl: cfg.postgres.ssl,
      fromEnv: envClient === 'postgres' && Boolean(process.env.DB_NAME),
    },
    updatedAt: cfg.updatedAt,
  };
}

export function getExternalDbEnvSummary(dataDir?: string) {
  const client = getConfiguredDbClient();
  const rep = loadDbReplicationConfig(dataDir);
  if (client === 'mysql') {
    return {
      client,
      host: rep.mysql.host,
      port: rep.mysql.port,
      database: rep.mysql.database,
      user: rep.mysql.user,
      password: rep.mysql.password,
      ssl: rep.mysql.ssl,
      externalConfigured: Boolean(rep.mysql.host && rep.mysql.database && rep.mysql.user),
    };
  }
  if (client === 'postgres') {
    return {
      client,
      host: rep.postgres.host,
      port: rep.postgres.port,
      database: rep.postgres.database,
      user: rep.postgres.user,
      password: rep.postgres.password,
      ssl: rep.postgres.ssl,
      externalConfigured: Boolean(rep.postgres.host && rep.postgres.database && rep.postgres.user),
    };
  }
  return {
    client: 'sqlite' as SupportedDbClient,
    host: '127.0.0.1',
    port: 0,
    database: '',
    user: '',
    password: '',
    ssl: false,
    externalConfigured: false,
  };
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

  pushSetting('core', 'siteUrl', s.siteUrl || '');
  pushSetting('core', 'websiteName', s.websiteName);
  pushSetting('core', 'websiteTagline', s.websiteTagline);
  pushSetting('core', 'headerPreset', s.headerPreset);
  pushSetting('core', 'menuStyleId', s.menuStyleId);
  pushSetting('core', 'sideMenuStyleId', s.sideMenuStyleId);
  pushSetting('core', 'desktopSideMenuEnabled', s.desktopSideMenuEnabled);
  pushSetting('core', 'desktopSideMenuPosition', s.desktopSideMenuPosition);
  pushSetting('core', 'storeThemePresetId', s.storeThemePresetId);
  pushSetting('core', 'frontPageDesign', s.frontPageDesign);
  pushSetting('core', 'categoryPageStyleId', s.categoryPageStyleId);
  pushSetting('core', 'categoryPageConfig', s.categoryPageConfig);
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
  pushSetting('appearance', 'productDescriptionColors', s.productDescriptionColors);
  pushSetting('appearance', 'cartColors', s.cartColors);
  pushSetting('appearance', 'logoColors', s.logoColors);
  pushSetting('appearance', 'typographySizes', s.typographySizes);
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
  pushSetting('commerce', 'upiDirectConfig', s.upiDirectConfig);
  pushSetting('commerce', 'savedSizeCharts', s.savedSizeCharts);
  pushSetting('commerce', 'savedProductSpecTemplates', s.savedProductSpecTemplates);
  pushSetting('cms', 'customShortcodes', s.customShortcodes);
  pushSetting('media', 'mediaLibrary', s.mediaLibrary);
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
  'siteUrl',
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
  'upiDirectConfig',
  'savedSizeCharts',
  'savedProductSpecTemplates',
  'customShortcodes',
  'mediaLibrary',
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
  'categoryPageStyleId',
  'categoryPageConfig',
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
  'productDescriptionColors',
  'cartColors',
  'logoColors',
  'typographySizes',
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
        s.homepage.allSplitRows ||
        s.homepage.categories ||
        s.homepage.sectionOrder ||
        s.homepage.storyBanner ||
        s.homepage.storyBanners ||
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

export type BackupRestoreStrategy = 'restore_missing' | 'merge' | 'replace_full';

export type DiffCollectionKey =
  | 'products'
  | 'pages'
  | 'coupons'
  | 'reviews'
  | 'orders'
  | 'subscribers'
  | 'inquiries';

export interface BackupDiffRecordEntry {
  itemKey: string;
  collection: DiffCollectionKey;
  section: BackupRestoreSectionKey;
  id: string;
  label: string;
  subtitle: string;
  status: 'deleted_in_live' | 'modified' | 'unchanged';
  changedFields?: string[];
  liveSummary?: string;
  backupSummary?: string;
}

export interface BackupDiffSettingEntry {
  itemKey: string;
  section: BackupRestoreSectionKey;
  settingKey: string;
  label: string;
  status: 'missing_in_live' | 'modified' | 'unchanged';
  liveSummary?: string;
  backupSummary?: string;
}

export interface BackupDiffNestedEntry {
  itemKey: string;
  kind: 'category' | 'menu_item';
  section: BackupRestoreSectionKey;
  id: string;
  label: string;
  status: 'deleted_in_live' | 'modified' | 'unchanged';
}

export interface BackupDiffSectionSummary {
  section: BackupRestoreSectionKey;
  deletedInLive: number;
  modified: number;
  liveOnly: number;
  unchanged: number;
}

export interface BackupDiffReport {
  hasDifferences: boolean;
  totalDeletedInLive: number;
  totalModified: number;
  totalLiveOnly: number;
  totalUnchanged: number;
  sections: BackupDiffSectionSummary[];
  records: BackupDiffRecordEntry[];
  settings: BackupDiffSettingEntry[];
  nestedItems: BackupDiffNestedEntry[];
}

const UNSAFE_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function stableStringify(val: unknown): string {
  if (val === null || val === undefined) return String(val);
  if (typeof val !== 'object') return JSON.stringify(val);
  if (Array.isArray(val)) {
    return `[${val.map((item) => stableStringify(item)).join(',')}]`;
  }
  const obj = val as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => !UNSAFE_OBJECT_KEYS.has(k) && obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(',')}}`;
}

function summarizeValueShort(val: unknown): string {
  if (val === undefined) return '(missing)';
  if (val === null) return '(empty)';
  if (typeof val === 'boolean') return val ? 'Enabled (true)' : 'Disabled (false)';
  if (typeof val === 'number') return String(val);
  if (typeof val === 'string') {
    const clean = val.replace(/\s+/g, ' ').trim();
    if (!clean) return '(empty text)';
    return clean.length > 72 ? `${clean.slice(0, 69)}...` : clean;
  }
  if (Array.isArray(val)) {
    return `${val.length} item(s)`;
  }
  if (typeof val === 'object') {
    const keys = Object.keys(val as Record<string, unknown>).filter((k) => !UNSAFE_OBJECT_KEYS.has(k));
    return `${keys.length} field(s)`;
  }
  return String(val);
}

function isSettingValueEmpty(val: unknown): boolean {
  if (val === undefined || val === null) return true;
  if (typeof val === 'string') return val.trim() === '';
  if (Array.isArray(val)) return val.length === 0;
  return false;
}

function humanizeSettingKey(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^./, (c) => c.toUpperCase());
}

function getChangedObjectFields(liveObj: Record<string, unknown>, backupObj: Record<string, unknown>): string[] {
  const keys = new Set([...Object.keys(liveObj), ...Object.keys(backupObj)]);
  const changed: string[] = [];
  for (const k of keys) {
    if (UNSAFE_OBJECT_KEYS.has(k) || k === 'updatedAt') continue;
    if (stableStringify(liveObj[k]) !== stableStringify(backupObj[k])) {
      changed.push(k);
    }
  }
  return changed.sort();
}

function describeRecordLabel(
  collection: DiffCollectionKey,
  rec: Record<string, unknown>,
): {label: string; subtitle: string} {
  if (collection === 'products') {
    const name = String(rec.name || rec.id || 'Product');
    const sku = rec.sku ? `SKU: ${String(rec.sku)}` : '';
    const price = rec.priceInr !== undefined ? `₹${String(rec.priceInr)}` : '';
    return {label: name, subtitle: [sku, price, rec.category ? String(rec.category) : ''].filter(Boolean).join(' · ')};
  }
  if (collection === 'pages') {
    return {
      label: String(rec.title || rec.slug || rec.id || 'Page'),
      subtitle: rec.slug ? `/${String(rec.slug)}` : String(rec.status || 'page'),
    };
  }
  if (collection === 'coupons') {
    const discount =
      rec.type === 'percent' ? `${String(rec.value || 0)}% off` : `₹${String(rec.value || 0)} off`;
    return {label: String(rec.code || rec.id || 'Coupon'), subtitle: discount};
  }
  if (collection === 'reviews') {
    return {
      label: String(rec.authorName || rec.customerName || rec.id || 'Review'),
      subtitle: `${String(rec.rating || 5)}★ · ${String(rec.comment || '').slice(0, 48)}`,
    };
  }
  if (collection === 'orders') {
    const total = rec.totalInr !== undefined ? `₹${String(rec.totalInr)}` : '';
    return {
      label: String(rec.orderNumber || rec.id || 'Order'),
      subtitle: [rec.customerEmail ? String(rec.customerEmail) : '', total, rec.status ? String(rec.status) : '']
        .filter(Boolean)
        .join(' · '),
    };
  }
  if (collection === 'subscribers') {
    return {
      label: String(rec.email || rec.id || 'Subscriber'),
      subtitle: String(rec.productName || rec.productId || 'Restock alert'),
    };
  }
  return {
    label: String(rec.name || rec.email || rec.id || 'Inquiry'),
    subtitle: [rec.email ? String(rec.email) : '', rec.subject ? String(rec.subject) : '']
      .filter(Boolean)
      .join(' · '),
  };
}

const COLLECTION_TO_SECTION: Array<{
  collection: DiffCollectionKey;
  section: BackupRestoreSectionKey;
}> = [
  {collection: 'products', section: 'products'},
  {collection: 'pages', section: 'pages'},
  {collection: 'coupons', section: 'coupons'},
  {collection: 'reviews', section: 'reviews'},
  {collection: 'orders', section: 'orders'},
  {collection: 'subscribers', section: 'subscribers_inquiries'},
  {collection: 'inquiries', section: 'subscribers_inquiries'},
];

function getCollectionArray(
  source: Partial<ExtendedStoreDatabase> | ParsedBackupRestorePayload,
  collection: DiffCollectionKey,
): Array<Record<string, unknown>> {
  const arr = (source as Record<string, unknown>)[collection];
  return Array.isArray(arr) ? (arr as Array<Record<string, unknown>>) : [];
}

function getRecordId(rec: Record<string, unknown>, fallbackCollection: DiffCollectionKey): string | null {
  if (typeof rec.id === 'string' && rec.id.trim()) return rec.id.trim();
  if (fallbackCollection === 'orders' && typeof rec.orderNumber === 'string' && rec.orderNumber.trim()) {
    return rec.orderNumber.trim();
  }
  if (fallbackCollection === 'coupons' && typeof rec.code === 'string' && rec.code.trim()) {
    return rec.code.trim().toUpperCase();
  }
  if (fallbackCollection === 'pages' && typeof rec.slug === 'string' && rec.slug.trim()) {
    return rec.slug.trim();
  }
  return null;
}

export function compareBackupWithLiveDatabase(
  db: ExtendedStoreDatabase,
  parsed: ParsedBackupRestorePayload,
): BackupDiffReport {
  const sectionStats = new Map<BackupRestoreSectionKey, BackupDiffSectionSummary>();
  const ensureSection = (section: BackupRestoreSectionKey): BackupDiffSectionSummary => {
    let s = sectionStats.get(section);
    if (!s) {
      s = {section, deletedInLive: 0, modified: 0, liveOnly: 0, unchanged: 0};
      sectionStats.set(section, s);
    }
    return s;
  };

  const records: BackupDiffRecordEntry[] = [];
  const settings: BackupDiffSettingEntry[] = [];
  const nestedItems: BackupDiffNestedEntry[] = [];

  // 1) Compare all collection tables record-by-record
  for (const {collection, section} of COLLECTION_TO_SECTION) {
    const backupArr = getCollectionArray(parsed, collection);
    if (backupArr.length === 0) continue;
    const liveArr = getCollectionArray(db, collection);
    const liveById = new Map<string, Record<string, unknown>>();
    for (const r of liveArr) {
      const id = getRecordId(r, collection);
      if (id) liveById.set(id, r);
    }
    const backupIds = new Set<string>();
    const st = ensureSection(section);

    for (const bRec of backupArr) {
      const id = getRecordId(bRec, collection);
      if (!id) continue;
      backupIds.add(id);
      const {label, subtitle} = describeRecordLabel(collection, bRec);
      const itemKey = `${collection}:${id}`;
      const lRec = liveById.get(id);
      if (!lRec) {
        st.deletedInLive += 1;
        records.push({
          itemKey,
          collection,
          section,
          id,
          label,
          subtitle,
          status: 'deleted_in_live',
          liveSummary: '(Deleted / Not in live DB)',
          backupSummary: subtitle || label,
        });
      } else {
        const changedFields = getChangedObjectFields(lRec, bRec);
        if (changedFields.length === 0) {
          st.unchanged += 1;
          records.push({
            itemKey,
            collection,
            section,
            id,
            label,
            subtitle,
            status: 'unchanged',
          });
        } else {
          st.modified += 1;
          const previewFields = changedFields.slice(0, 4);
          records.push({
            itemKey,
            collection,
            section,
            id,
            label,
            subtitle,
            status: 'modified',
            changedFields,
            liveSummary: previewFields.map((f) => `${f}: ${summarizeValueShort(lRec[f])}`).join(' | '),
            backupSummary: previewFields.map((f) => `${f}: ${summarizeValueShort(bRec[f])}`).join(' | '),
          });
        }
      }
    }

    for (const lId of liveById.keys()) {
      if (!backupIds.has(lId)) {
        st.liveOnly += 1;
      }
    }
  }

  // 2) Compare Settings keys (core + theme)
  const incSettings = parsed.settings;
  if (incSettings) {
    const liveSettings = db.settings as unknown as Record<string, unknown>;
    const backupSettings = incSettings as unknown as Record<string, unknown>;

    const compareSettingKeys = (keys: Array<keyof StoreSettings>, section: BackupRestoreSectionKey) => {
      for (const rawKey of keys) {
        const key = String(rawKey);
        if (UNSAFE_OBJECT_KEYS.has(key) || backupSettings[key] === undefined) continue;
        const st = ensureSection(section);
        const lVal = liveSettings[key];
        const bVal = backupSettings[key];
        const itemKey = `setting:${key}`;
        if (isSettingValueEmpty(lVal) && !isSettingValueEmpty(bVal)) {
          st.deletedInLive += 1;
          settings.push({
            itemKey,
            section,
            settingKey: key,
            label: humanizeSettingKey(key),
            status: 'missing_in_live',
            liveSummary: summarizeValueShort(lVal),
            backupSummary: summarizeValueShort(bVal),
          });
        } else if (stableStringify(lVal) !== stableStringify(bVal)) {
          st.modified += 1;
          settings.push({
            itemKey,
            section,
            settingKey: key,
            label: humanizeSettingKey(key),
            status: 'modified',
            liveSummary: summarizeValueShort(lVal),
            backupSummary: summarizeValueShort(bVal),
          });
        } else {
          st.unchanged += 1;
        }
      }
    };

    compareSettingKeys(CORE_SETTING_KEYS, 'settings_core');
    compareSettingKeys(THEME_DESIGN_TOP_KEYS, 'theme_design');

    // 3) Compare Homepage Categories & Menu Items so deleted categories/menus can be individually recovered
    const backupCats = Array.isArray(incSettings.homepage?.categories)
      ? (incSettings.homepage!.categories as unknown as Array<Record<string, unknown>>)
      : [];
    if (backupCats.length > 0) {
      const liveCats = Array.isArray(db.settings.homepage?.categories)
        ? (db.settings.homepage!.categories as unknown as Array<Record<string, unknown>>)
        : [];
      const liveCatById = new Map<string, Record<string, unknown>>();
      for (const c of liveCats) {
        const cid = String(c.id || c.name || '').trim();
        if (cid) liveCatById.set(cid, c);
      }
      const backupCatIds = new Set<string>();
      const st = ensureSection('homepage_cms');
      for (const bc of backupCats) {
        const cid = String(bc.id || bc.name || '').trim();
        if (!cid) continue;
        backupCatIds.add(cid);
        const lc = liveCatById.get(cid);
        const label = String(bc.name || cid);
        if (!lc) {
          st.deletedInLive += 1;
          nestedItems.push({
            itemKey: `category:${cid}`,
            kind: 'category',
            section: 'homepage_cms',
            id: cid,
            label,
            status: 'deleted_in_live',
          });
        } else if (stableStringify(lc) !== stableStringify(bc)) {
          st.modified += 1;
          nestedItems.push({
            itemKey: `category:${cid}`,
            kind: 'category',
            section: 'homepage_cms',
            id: cid,
            label,
            status: 'modified',
          });
        } else {
          st.unchanged += 1;
        }
      }
      for (const lcid of liveCatById.keys()) {
        if (!backupCatIds.has(lcid)) st.liveOnly += 1;
      }
    }

    const backupMenu = Array.isArray(incSettings.menu)
      ? (incSettings.menu as unknown as Array<Record<string, unknown>>)
      : [];
    if (backupMenu.length > 0) {
      const liveMenu = Array.isArray(db.settings.menu)
        ? (db.settings.menu as unknown as Array<Record<string, unknown>>)
        : [];
      const liveMenuById = new Map<string, Record<string, unknown>>();
      for (const m of liveMenu) {
        const mid = String(m.id || m.label || '').trim();
        if (mid) liveMenuById.set(mid, m);
      }
      const backupMenuIds = new Set<string>();
      const st = ensureSection('navigation_menu');
      for (const bm of backupMenu) {
        const mid = String(bm.id || bm.label || '').trim();
        if (!mid) continue;
        backupMenuIds.add(mid);
        const lm = liveMenuById.get(mid);
        const label = String(bm.label || mid);
        if (!lm) {
          st.deletedInLive += 1;
          nestedItems.push({
            itemKey: `menu_item:${mid}`,
            kind: 'menu_item',
            section: 'navigation_menu',
            id: mid,
            label,
            status: 'deleted_in_live',
          });
        } else if (stableStringify(lm) !== stableStringify(bm)) {
          st.modified += 1;
          nestedItems.push({
            itemKey: `menu_item:${mid}`,
            kind: 'menu_item',
            section: 'navigation_menu',
            id: mid,
            label,
            status: 'modified',
          });
        } else {
          st.unchanged += 1;
        }
      }
      for (const lmid of liveMenuById.keys()) {
        if (!backupMenuIds.has(lmid)) st.liveOnly += 1;
      }
    }
  }

  const sections = ALL_BACKUP_RESTORE_SECTIONS.map((s) => sectionStats.get(s)).filter(
    (x): x is BackupDiffSectionSummary => Boolean(x),
  );
  const totalDeletedInLive = sections.reduce((acc, s) => acc + s.deletedInLive, 0);
  const totalModified = sections.reduce((acc, s) => acc + s.modified, 0);
  const totalLiveOnly = sections.reduce((acc, s) => acc + s.liveOnly, 0);
  const totalUnchanged = sections.reduce((acc, s) => acc + s.unchanged, 0);

  return {
    hasDifferences: totalDeletedInLive > 0 || totalModified > 0,
    totalDeletedInLive,
    totalModified,
    totalLiveOnly,
    totalUnchanged,
    sections,
    records,
    settings,
    nestedItems,
  };
}

export function applySmartBackupRestore(params: {
  db: ExtendedStoreDatabase;
  parsed: ParsedBackupRestorePayload;
  strategy: BackupRestoreStrategy;
  selectedSections: BackupRestoreSectionKey[];
  selectedItemKeys?: string[];
  overwriteModified?: boolean;
  mergeSettingsFn: (saved?: Partial<StoreSettings>) => StoreSettings;
  hydrateProductsFn: (saved?: Product[]) => Product[];
}): {
  strategy: BackupRestoreStrategy;
  appliedSections: BackupRestoreSectionKey[];
  restoredSettingKeysCount: number;
  restoredMissingCount: number;
  mergedModifiedCount: number;
  preservedLiveOnlyCount: number;
} {
  const {
    db,
    parsed,
    strategy,
    selectedSections,
    selectedItemKeys,
    overwriteModified = false,
    mergeSettingsFn,
    hydrateProductsFn,
  } = params;

  if (strategy === 'replace_full') {
    const legacy = applySelectiveBackupRestore({
      db,
      parsed,
      selectedSections,
      mergeSettingsFn,
      hydrateProductsFn,
    });
    return {
      strategy,
      appliedSections: legacy.appliedSections,
      restoredSettingKeysCount: legacy.restoredSettingKeysCount,
      restoredMissingCount: 0,
      mergedModifiedCount: 0,
      preservedLiveOnlyCount: 0,
    };
  }

  const diff = compareBackupWithLiveDatabase(db, parsed);
  const wantSections = new Set<BackupRestoreSectionKey>(selectedSections);
  const explicitKeySet =
    Array.isArray(selectedItemKeys) && selectedItemKeys.length > 0
      ? new Set(selectedItemKeys.filter((k) => typeof k === 'string'))
      : null;

  const shouldApplyMissing = (itemKey: string, section: BackupRestoreSectionKey): boolean => {
    if (explicitKeySet) return explicitKeySet.has(itemKey);
    return wantSections.has(section);
  };
  const shouldApplyModified = (itemKey: string, section: BackupRestoreSectionKey): boolean => {
    if (strategy !== 'merge') return false;
    if (explicitKeySet) return explicitKeySet.has(itemKey);
    return overwriteModified && wantSections.has(section);
  };

  const appliedSet = new Set<BackupRestoreSectionKey>();
  let restoredSettingKeysCount = 0;
  let restoredMissingCount = 0;
  let mergedModifiedCount = 0;

  // 1) Restore deleted / merge modified collection records WITHOUT removing any live-only rows
  for (const {collection, section} of COLLECTION_TO_SECTION) {
    const backupArr = getCollectionArray(parsed, collection);
    if (backupArr.length === 0) continue;

    const liveArr = [...getCollectionArray(db, collection)];
    const liveIdxById = new Map<string, number>();
    for (let i = 0; i < liveArr.length; i++) {
      const id = getRecordId(liveArr[i], collection);
      if (id) liveIdxById.set(id, i);
    }

    let changedCollection = false;
    for (const bRec of backupArr) {
      const id = getRecordId(bRec, collection);
      if (!id) continue;
      const itemKey = `${collection}:${id}`;
      const existingIdx = liveIdxById.get(id);

      if (existingIdx === undefined) {
        if (shouldApplyMissing(itemKey, section)) {
          liveArr.push(bRec);
          liveIdxById.set(id, liveArr.length - 1);
          restoredMissingCount += 1;
          changedCollection = true;
        }
      } else {
        if (
          shouldApplyModified(itemKey, section) &&
          stableStringify(liveArr[existingIdx]) !== stableStringify(bRec)
        ) {
          liveArr[existingIdx] = bRec;
          mergedModifiedCount += 1;
          changedCollection = true;
        }
      }
    }

    if (changedCollection) {
      if (collection === 'products') {
        db.products = hydrateProductsFn(liveArr as unknown as Product[]);
      } else {
        (db as unknown as Record<string, unknown>)[collection] = liveArr;
      }
      appliedSet.add(section);
    }
  }

  // 2) Settings & nested homepage categories / menu items
  const incSettings = parsed.settings;
  if (incSettings) {
    const liveSettings = db.settings as unknown as Record<string, unknown>;
    const backupSettings = incSettings as unknown as Record<string, unknown>;
    const patchedSettings: Record<string, unknown> = {...liveSettings};
    let settingsChanged = false;

    const patchSettingKeys = (keys: Array<keyof StoreSettings>, section: BackupRestoreSectionKey) => {
      for (const rawKey of keys) {
        const key = String(rawKey);
        if (UNSAFE_OBJECT_KEYS.has(key) || backupSettings[key] === undefined) continue;
        const itemKey = `setting:${key}`;
        const lVal = liveSettings[key];
        const bVal = backupSettings[key];
        if (isSettingValueEmpty(lVal) && !isSettingValueEmpty(bVal)) {
          if (shouldApplyMissing(itemKey, section)) {
            patchedSettings[key] = bVal;
            restoredSettingKeysCount += 1;
            restoredMissingCount += 1;
            settingsChanged = true;
            appliedSet.add(section);
          }
        } else if (stableStringify(lVal) !== stableStringify(bVal)) {
          if (shouldApplyModified(itemKey, section)) {
            patchedSettings[key] = bVal;
            restoredSettingKeysCount += 1;
            mergedModifiedCount += 1;
            settingsChanged = true;
            appliedSet.add(section);
          }
        }
      }
    };

    patchSettingKeys(CORE_SETTING_KEYS, 'settings_core');
    patchSettingKeys(THEME_DESIGN_TOP_KEYS, 'theme_design');

    // Merge deleted / selected modified homepage categories
    const backupCats = Array.isArray(incSettings.homepage?.categories)
      ? (incSettings.homepage!.categories as unknown as Array<Record<string, unknown>>)
      : [];
    if (backupCats.length > 0) {
      const curHome = (patchedSettings.homepage as StoreSettings['homepage']) || db.settings.homepage;
      const liveCats = Array.isArray(curHome?.categories)
        ? [...(curHome.categories as unknown as Array<Record<string, unknown>>)]
        : [];
      const catIdxById = new Map<string, number>();
      for (let i = 0; i < liveCats.length; i++) {
        const cid = String(liveCats[i].id || liveCats[i].name || '').trim();
        if (cid) catIdxById.set(cid, i);
      }
      let catsChanged = false;
      for (const bc of backupCats) {
        const cid = String(bc.id || bc.name || '').trim();
        if (!cid) continue;
        const itemKey = `category:${cid}`;
        const idx = catIdxById.get(cid);
        if (idx === undefined) {
          if (shouldApplyMissing(itemKey, 'homepage_cms')) {
            liveCats.push(bc);
            catIdxById.set(cid, liveCats.length - 1);
            restoredMissingCount += 1;
            catsChanged = true;
          }
        } else if (
          shouldApplyModified(itemKey, 'homepage_cms') &&
          stableStringify(liveCats[idx]) !== stableStringify(bc)
        ) {
          liveCats[idx] = bc;
          mergedModifiedCount += 1;
          catsChanged = true;
        }
      }
      if (catsChanged) {
        patchedSettings.homepage = {...curHome, categories: liveCats};
        settingsChanged = true;
        appliedSet.add('homepage_cms');
      }
    }

    // Merge deleted / selected modified menu items
    const backupMenu = Array.isArray(incSettings.menu)
      ? (incSettings.menu as unknown as Array<Record<string, unknown>>)
      : [];
    if (backupMenu.length > 0) {
      const liveMenu = Array.isArray(patchedSettings.menu)
        ? [...(patchedSettings.menu as Array<Record<string, unknown>>)]
        : [];
      const menuIdxById = new Map<string, number>();
      for (let i = 0; i < liveMenu.length; i++) {
        const mid = String(liveMenu[i].id || liveMenu[i].label || '').trim();
        if (mid) menuIdxById.set(mid, i);
      }
      let menuChanged = false;
      for (const bm of backupMenu) {
        const mid = String(bm.id || bm.label || '').trim();
        if (!mid) continue;
        const itemKey = `menu_item:${mid}`;
        const idx = menuIdxById.get(mid);
        if (idx === undefined) {
          if (shouldApplyMissing(itemKey, 'navigation_menu')) {
            liveMenu.push(bm);
            menuIdxById.set(mid, liveMenu.length - 1);
            restoredMissingCount += 1;
            menuChanged = true;
          }
        } else if (
          shouldApplyModified(itemKey, 'navigation_menu') &&
          stableStringify(liveMenu[idx]) !== stableStringify(bm)
        ) {
          liveMenu[idx] = bm;
          mergedModifiedCount += 1;
          menuChanged = true;
        }
      }
      if (menuChanged) {
        patchedSettings.menu = liveMenu;
        settingsChanged = true;
        appliedSet.add('navigation_menu');
      }
    }

    if (settingsChanged) {
      db.settings = mergeSettingsFn(patchedSettings as Partial<StoreSettings>);
    }
  }

  return {
    strategy,
    appliedSections: Array.from(appliedSet),
    restoredSettingKeysCount,
    restoredMissingCount,
    mergedModifiedCount,
    preservedLiveOnlyCount: diff.totalLiveOnly,
  };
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

async function openMysqlConnection(target: {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  ssl: boolean;
}) {
  const mysql = await import('mysql2/promise');
  const buildOpts = (useSsl: boolean) =>
    ({
      host: target.host,
      port: target.port,
      database: target.database,
      user: target.user,
      password: target.password,
      charset: 'utf8mb4',
      // Fixes MySQL 8.0+ / 8.4 / 9.x caching_sha2_password RSA public key error over non-TLS connections
      // while maintaining compatibility with MySQL 5.5/5.7 and MariaDB 10.x/11.x
      allowPublicKeyRetrieval: true,
      ssl: useSsl ? {rejectUnauthorized: false} : undefined,
      connectTimeout: 8000,
    }) as Record<string, unknown>;

  try {
    const conn = await mysql.createConnection(buildOpts(target.ssl) as never);
    return {conn, transportNote: target.ssl ? 'TLS/SSL' : 'TCP + PublicKeyRetrieval'};
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const shouldRetryTls =
      !target.ssl &&
      /(caching_sha2_password|RSA public key|secure transport|require_secure_transport|SSL)/i.test(
        msg,
      );
    const shouldRetryPlain =
      target.ssl && /(does not support secure|no TLS|SSL connection error|wrong version number)/i.test(msg);

    if (shouldRetryTls || shouldRetryPlain) {
      const retrySsl = shouldRetryTls;
      const conn = await mysql.createConnection(buildOpts(retrySsl) as never);
      return {
        conn,
        transportNote: retrySsl
          ? 'Auto-upgraded to TLS/SSL'
          : 'Auto-fallback non-TLS + PublicKeyRetrieval',
      };
    }
    throw err;
  }
}

async function openPostgresPool(target: {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  ssl: boolean;
}) {
  const pgMod = await import('pg');
  const Pool = pgMod.Pool || pgMod.default?.Pool;
  const makePool = (useSsl: boolean) =>
    new Pool({
      host: target.host,
      port: target.port,
      database: target.database,
      user: target.user,
      password: target.password,
      ssl: useSsl ? {rejectUnauthorized: false} : undefined,
      connectionTimeoutMillis: 8000,
    });

  const pool = makePool(target.ssl);
  try {
    await pool.query('SELECT 1');
    return {pool, transportNote: target.ssl ? 'TLS/SSL' : 'Standard TCP'};
  } catch (err) {
    await pool.end().catch(() => {});
    const msg = err instanceof Error ? err.message : String(err);
    if (!target.ssl && /(pg_hba\.conf|SSL|encryption|TLS)/i.test(msg)) {
      const tlsPool = makePool(true);
      await tlsPool.query('SELECT 1');
      return {pool: tlsPool, transportNote: 'Auto-upgraded to TLS/SSL'};
    }
    throw err;
  }
}

function saveFullSnapshotToSqliteKv(dataDir: string, db: ExtendedStoreDatabase): void {
  const sqlite = initSqliteDatabase(dataDir);
  sqlite
    .prepare(
      `INSERT INTO store_settings_kv (setting_key, value_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(setting_key) DO UPDATE SET value_json=excluded.value_json, updated_at=excluded.updated_at`,
    )
    .run('full_store_snapshot', JSON.stringify(db), new Date().toISOString());
}

function readFullSnapshotFromSqliteKv(dataDir: string): Partial<ExtendedStoreDatabase> | null {
  try {
    const sqlite = initSqliteDatabase(dataDir);
    const row = sqlite
      .prepare('SELECT value_json FROM store_settings_kv WHERE setting_key = ?')
      .get('full_store_snapshot') as {value_json?: string} | undefined;
    if (!row?.value_json) return null;
    const parsed = JSON.parse(row.value_json) as Partial<ExtendedStoreDatabase>;
    if (parsed && typeof parsed === 'object' && parsed.settings) {
      return parsed;
    }
  } catch {
    // fallback to relational tables
  }
  return null;
}

export async function testExternalDbConnection(
  dataDir: string,
  options?: {
    engine?: SupportedDbClient;
    overrideTarget?: Partial<ExternalDbTargetConfig>;
  },
): Promise<{
  ok: boolean;
  client: SupportedDbClient;
  host: string;
  port: number;
  database: string;
  serverVersion: string;
  latencyMs: number;
  message: string;
}> {
  const rep = loadDbReplicationConfig(dataDir);
  const envClient = getConfiguredDbClient();
  const targetClient: SupportedDbClient = options?.engine || envClient;
  const started = Date.now();

  if (targetClient === 'sqlite') {
    const sqliteDb = initSqliteDatabase(dataDir);
    const row = sqliteDb.prepare('SELECT sqlite_version() AS ver').get() as {ver?: string} | undefined;
    return {
      ok: true,
      client: 'sqlite',
      host: 'localhost (embedded WAL file)',
      port: 0,
      database: path.resolve(dataDir, 'store.db'),
      serverVersion: `SQLite ${row?.ver || '3'}`,
      latencyMs: Date.now() - started,
      message: 'Built-in SQLite WAL DatabaseLite is connected and writable.',
    };
  }

  const savedCfg = targetClient === 'mysql' ? rep.mysql : rep.postgres;
  const ov = options?.overrideTarget;
  const target = {
    host: String(ov?.host ?? savedCfg.host ?? '127.0.0.1').trim() || '127.0.0.1',
    port:
      Number(ov?.port ?? savedCfg.port ?? (targetClient === 'postgres' ? 5432 : 3306)) ||
      (targetClient === 'postgres' ? 5432 : 3306),
    database: String(ov?.database ?? savedCfg.database ?? '').trim(),
    user: String(ov?.user ?? savedCfg.user ?? '').trim(),
    password:
      typeof ov?.password === 'string' && ov.password.length > 0
        ? ov.password
        : savedCfg.password,
    ssl: typeof ov?.ssl === 'boolean' ? ov.ssl : savedCfg.ssl,
  };

  if (!target.host || !target.database || !target.user) {
    return {
      ok: false,
      client: targetClient,
      host: target.host,
      port: target.port,
      database: target.database || '(missing DB_NAME)',
      serverVersion: 'Not configured',
      latencyMs: Date.now() - started,
      message: `Enter ${targetClient.toUpperCase()} Host, Database Name, and Username above (or set DB_HOST/DB_NAME/DB_USER in .env).`,
    };
  }

  if (targetClient === 'mysql') {
    try {
      const {conn, transportNote} = await openMysqlConnection(target);
      const [rows] = await conn.query('SELECT VERSION() AS ver');
      await conn.end();
      const firstRow = Array.isArray(rows) ? (rows[0] as {ver?: string} | undefined) : undefined;
      return {
        ok: true,
        client: 'mysql',
        host: target.host,
        port: target.port,
        database: target.database,
        serverVersion: `MySQL / MariaDB ${firstRow?.ver || ''}`.trim(),
        latencyMs: Date.now() - started,
        message: `Connected to MySQL/MariaDB server successfully (${transportNote}).`,
      };
    } catch (err) {
      return {
        ok: false,
        client: 'mysql',
        host: target.host,
        port: target.port,
        database: target.database,
        serverVersion: 'Unreachable',
        latencyMs: Date.now() - started,
        message: err instanceof Error ? err.message : 'MySQL connection failed.',
      };
    }
  }

  try {
    const {pool, transportNote} = await openPostgresPool(target);
    const result = await pool.query('SELECT version() AS ver');
    await pool.end();
    const verText = String(result.rows?.[0]?.ver || 'PostgreSQL').split(',')[0];
    return {
      ok: true,
      client: 'postgres',
      host: target.host,
      port: target.port,
      database: target.database,
      serverVersion: verText,
      latencyMs: Date.now() - started,
      message: `Connected to PostgreSQL server successfully (${transportNote}).`,
    };
  } catch (err) {
    return {
      ok: false,
      client: 'postgres',
      host: target.host,
      port: target.port,
      database: target.database,
      serverVersion: 'Unreachable',
      latencyMs: Date.now() - started,
      message: err instanceof Error ? err.message : 'PostgreSQL connection failed.',
    };
  }
}

export async function pushSnapshotToTargetEngine(
  dataDir: string,
  db: ExtendedStoreDatabase,
  engine: 'sqlite' | 'mysql' | 'postgres',
  reason = 'auto-sync',
): Promise<{synced: boolean; client: SupportedDbClient; message: string}> {
  const nowIso = new Date().toISOString();

  if (engine === 'sqlite') {
    try {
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
      saveFullSnapshotToSqliteKv(dataDir, db);
      setSqliteMeta(dataDir, 'last_sqlite_mirror_at', nowIso);
      return {
        synced: true,
        client: 'sqlite',
        message: 'SQLite DatabaseLite WAL synced locally (store.db).',
      };
    } catch (err) {
      return {
        synced: false,
        client: 'sqlite',
        message: err instanceof Error ? err.message : 'SQLite sync error',
      };
    }
  }

  const rep = loadDbReplicationConfig(dataDir);
  const cfg = engine === 'mysql' ? rep.mysql : rep.postgres;
  if (!cfg.host || !cfg.database || !cfg.user) {
    return {
      synced: false,
      client: engine,
      message: `${engine.toUpperCase()} host/database/user not configured yet.`,
    };
  }

  const snapshotJson = JSON.stringify({
    ...db,
    schemaVersion: APP_SCHEMA_VERSION,
    syncedAt: nowIso,
  });
  const backupJson = generateReadableJsonBackup(db);
  const backupCsv = generateReadableCsvBackup(db);

  if (engine === 'mysql') {
    try {
      const {conn} = await openMysqlConnection(cfg);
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

      // Sync binary uploaded media files (only missing or changed sha256) so GitHub pulls never lose images
      await conn.query(`
        CREATE TABLE IF NOT EXISTS advitya_uploaded_files (
          filename VARCHAR(255) PRIMARY KEY,
          mime_type VARCHAR(128) NOT NULL,
          size_bytes BIGINT NOT NULL,
          sha256 VARCHAR(64) NOT NULL,
          data_base64 LONGTEXT NOT NULL,
          created_at VARCHAR(64) NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
      const vaultFiles = listUploadedFilesMetaFromSqlite(dataDir);
      if (vaultFiles.length > 0) {
        const [existingMetaRows] = await conn.query(
          'SELECT filename, sha256 FROM advitya_uploaded_files',
        );
        const existingHashes = new Map<string, string>();
        if (Array.isArray(existingMetaRows)) {
          for (const r of existingMetaRows as Array<{filename?: string; sha256?: string}>) {
            if (r?.filename) existingHashes.set(r.filename, String(r.sha256 || ''));
          }
        }
        for (const meta of vaultFiles) {
          if (existingHashes.get(meta.filename) === meta.sha256) continue;
          const full = getUploadedFileFromSqlite(dataDir, meta.filename);
          if (!full || !full.buffer.length) continue;
          await conn.execute(
            `INSERT INTO advitya_uploaded_files (filename, mime_type, size_bytes, sha256, data_base64, created_at)
             VALUES (?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               mime_type = VALUES(mime_type),
               size_bytes = VALUES(size_bytes),
               sha256 = VALUES(sha256),
               data_base64 = VALUES(data_base64)`,
            [
              full.filename,
              full.mimeType,
              full.sizeBytes,
              full.sha256,
              full.buffer.toString('base64'),
              full.createdAt,
            ],
          );
        }
      }

      await conn.end();
      setSqliteMeta(dataDir, 'last_external_sync_at', nowIso);
      setSqliteMeta(dataDir, 'last_external_sync_error', '');
      return {
        synced: true,
        client: 'mysql',
        message: `Synced snapshot + readable JSON/CSV backup to MySQL (${cfg.database}).`,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'MySQL sync error';
      setSqliteMeta(dataDir, 'last_external_sync_error', msg);
      return {synced: false, client: 'mysql', message: msg};
    }
  }

  try {
    const {pool} = await openPostgresPool(cfg);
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

    // Sync binary uploaded media files into PostgreSQL so GitHub updates never wipe uploads
    await pool.query(`
      CREATE TABLE IF NOT EXISTS advitya_uploaded_files (
        filename VARCHAR(255) PRIMARY KEY,
        mime_type VARCHAR(128) NOT NULL,
        size_bytes BIGINT NOT NULL,
        sha256 VARCHAR(64) NOT NULL,
        data_base64 TEXT NOT NULL,
        created_at VARCHAR(64) NOT NULL
      )
    `);
    const vaultFilesPg = listUploadedFilesMetaFromSqlite(dataDir);
    if (vaultFilesPg.length > 0) {
      const existingPg = await pool.query('SELECT filename, sha256 FROM advitya_uploaded_files');
      const existingHashesPg = new Map<string, string>();
      for (const r of (existingPg.rows || []) as Array<{filename?: string; sha256?: string}>) {
        if (r?.filename) existingHashesPg.set(r.filename, String(r.sha256 || ''));
      }
      for (const meta of vaultFilesPg) {
        if (existingHashesPg.get(meta.filename) === meta.sha256) continue;
        const full = getUploadedFileFromSqlite(dataDir, meta.filename);
        if (!full || !full.buffer.length) continue;
        await pool.query(
          `INSERT INTO advitya_uploaded_files (filename, mime_type, size_bytes, sha256, data_base64, created_at)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (filename) DO UPDATE SET
             mime_type = EXCLUDED.mime_type,
             size_bytes = EXCLUDED.size_bytes,
             sha256 = EXCLUDED.sha256,
             data_base64 = EXCLUDED.data_base64`,
          [
            full.filename,
            full.mimeType,
            full.sizeBytes,
            full.sha256,
            full.buffer.toString('base64'),
            full.createdAt,
          ],
        );
      }
    }

    await pool.end();
    setSqliteMeta(dataDir, 'last_external_sync_at', nowIso);
    setSqliteMeta(dataDir, 'last_external_sync_error', '');
    return {
      synced: true,
      client: 'postgres',
      message: `Synced snapshot + readable JSON/CSV backup to PostgreSQL (${cfg.database}).`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'PostgreSQL sync error';
    setSqliteMeta(dataDir, 'last_external_sync_error', msg);
    return {synced: false, client: 'postgres', message: msg};
  }
}

export async function pullSnapshotFromTargetEngine(
  dataDir: string,
  engine: 'sqlite' | 'mysql' | 'postgres',
): Promise<Partial<ExtendedStoreDatabase> | null> {
  if (engine === 'sqlite') {
    const kv = readFullSnapshotFromSqliteKv(dataDir);
    if (kv) return kv;
    const {recoverCoreStateFromSqlite} = await import('./sqliteStore.ts');
    const rel = recoverCoreStateFromSqlite(dataDir);
    return rel ? (rel as Partial<ExtendedStoreDatabase>) : null;
  }

  const rep = loadDbReplicationConfig(dataDir);
  const cfg = engine === 'mysql' ? rep.mysql : rep.postgres;
  if (!cfg.host || !cfg.database || !cfg.user) {
    throw new Error(`${engine.toUpperCase()} credentials are not configured.`);
  }

  let rawPayload: string | null = null;
  if (engine === 'mysql') {
    const {conn} = await openMysqlConnection(cfg);
    try {
      const [rows] = await conn.query(
        'SELECT payload_longtext FROM advitya_store_snapshot WHERE snapshot_key = ? LIMIT 1',
        ['primary'],
      );
      const row = Array.isArray(rows)
        ? (rows[0] as {payload_longtext?: string} | undefined)
        : undefined;
      rawPayload = row?.payload_longtext || null;
    } finally {
      await conn.end().catch(() => {});
    }
  } else {
    const {pool} = await openPostgresPool(cfg);
    try {
      const result = await pool.query(
        'SELECT payload_longtext FROM advitya_store_snapshot WHERE snapshot_key = $1 LIMIT 1',
        ['primary'],
      );
      rawPayload =
        (result.rows?.[0] as {payload_longtext?: string} | undefined)?.payload_longtext || null;
    } finally {
      await pool.end().catch(() => {});
    }
  }

  if (!rawPayload) return null;
  const parsed = JSON.parse(rawPayload) as Partial<ExtendedStoreDatabase>;
  if (!parsed || typeof parsed !== 'object' || !parsed.settings) {
    throw new Error(`${engine.toUpperCase()} snapshot JSON is invalid or corrupted.`);
  }
  await pullUploadedFilesFromTargetEngine(dataDir, engine).catch(() => {});
  return parsed;
}

export async function pullUploadedFilesFromTargetEngine(
  dataDir: string,
  engine: 'sqlite' | 'mysql' | 'postgres',
  targetDirs?: string[],
): Promise<{pulledCount: number; restoredCount: number}> {
  let pulledCount = 0;
  if (engine === 'mysql' || engine === 'postgres') {
    const rep = loadDbReplicationConfig(dataDir);
    const cfg = engine === 'mysql' ? rep.mysql : rep.postgres;
    if (cfg.host && cfg.database && cfg.user) {
      const known = new Set(listUploadedFilesMetaFromSqlite(dataDir).map((m) => m.filename));
      if (engine === 'mysql') {
        const {conn} = await openMysqlConnection(cfg);
        try {
          const [rows] = await conn.query(
            'SELECT filename, mime_type, data_base64, created_at FROM advitya_uploaded_files',
          );
          if (Array.isArray(rows)) {
            for (const r of rows as Array<{
              filename?: string;
              mime_type?: string;
              data_base64?: string;
              created_at?: string;
            }>) {
              if (!r?.filename || !r?.data_base64 || known.has(r.filename)) continue;
              const buf = Buffer.from(r.data_base64, 'base64');
              if (buf.length > 0) {
                saveUploadedFileToSqlite(dataDir, {
                  filename: r.filename,
                  mimeType: r.mime_type,
                  buffer: buf,
                  createdAt: r.created_at,
                });
                pulledCount += 1;
              }
            }
          }
        } catch {
          // table may not exist yet on older external DB
        } finally {
          await conn.end().catch(() => {});
        }
      } else {
        const {pool} = await openPostgresPool(cfg);
        try {
          const result = await pool.query(
            'SELECT filename, mime_type, data_base64, created_at FROM advitya_uploaded_files',
          );
          for (const r of (result.rows || []) as Array<{
            filename?: string;
            mime_type?: string;
            data_base64?: string;
            created_at?: string;
          }>) {
            if (!r?.filename || !r?.data_base64 || known.has(r.filename)) continue;
            const buf = Buffer.from(r.data_base64, 'base64');
            if (buf.length > 0) {
              saveUploadedFileToSqlite(dataDir, {
                filename: r.filename,
                mimeType: r.mime_type,
                buffer: buf,
                createdAt: r.created_at,
              });
              pulledCount += 1;
            }
          }
        } catch {
          // table may not exist yet
        } finally {
          await pool.end().catch(() => {});
        }
      }
    }
  }
  const diskRes = targetDirs && targetDirs.length > 0
    ? restoreAllUploadedFilesToDisk(dataDir, targetDirs)
    : {restoredCount: 0, totalCount: 0};
  return {pulledCount, restoredCount: diskRes.restoredCount};
}

export async function fetchSingleUploadedFileFromExternalDb(
  dataDir: string,
  filename: string,
): Promise<{filename: string; mimeType: string; buffer: Buffer} | null> {
  const rep = loadDbReplicationConfig(dataDir);
  const candidates: Array<'mysql' | 'postgres'> = [];
  const active = getConfiguredDbClient();
  if (active === 'mysql' || rep.mysql.enabled) candidates.push('mysql');
  if (active === 'postgres' || rep.postgres.enabled) candidates.push('postgres');

  for (const engine of candidates) {
    const cfg = engine === 'mysql' ? rep.mysql : rep.postgres;
    if (!cfg.host || !cfg.database || !cfg.user) continue;
    try {
      if (engine === 'mysql') {
        const {conn} = await openMysqlConnection(cfg);
        try {
          const [rows] = await conn.query(
            'SELECT filename, mime_type, data_base64, created_at FROM advitya_uploaded_files WHERE filename = ? LIMIT 1',
            [filename],
          );
          const row = Array.isArray(rows)
            ? (rows[0] as {filename?: string; mime_type?: string; data_base64?: string; created_at?: string} | undefined)
            : undefined;
          if (row?.data_base64) {
            const buffer = Buffer.from(row.data_base64, 'base64');
            saveUploadedFileToSqlite(dataDir, {
              filename,
              mimeType: row.mime_type,
              buffer,
              createdAt: row.created_at,
            });
            return {filename, mimeType: row.mime_type || 'application/octet-stream', buffer};
          }
        } finally {
          await conn.end().catch(() => {});
        }
      } else {
        const {pool} = await openPostgresPool(cfg);
        try {
          const result = await pool.query(
            'SELECT filename, mime_type, data_base64, created_at FROM advitya_uploaded_files WHERE filename = $1 LIMIT 1',
            [filename],
          );
          const row = result.rows?.[0] as
            | {filename?: string; mime_type?: string; data_base64?: string; created_at?: string}
            | undefined;
          if (row?.data_base64) {
            const buffer = Buffer.from(row.data_base64, 'base64');
            saveUploadedFileToSqlite(dataDir, {
              filename,
              mimeType: row.mime_type,
              buffer,
              createdAt: row.created_at,
            });
            return {filename, mimeType: row.mime_type || 'application/octet-stream', buffer};
          }
        } finally {
          await pool.end().catch(() => {});
        }
      }
    } catch {
      // try next engine
    }
  }
  return null;
}

export async function deleteUploadedFileFromExternalDbs(
  dataDir: string,
  filename: string,
): Promise<{deletedCount: number; enginesChecked: string[]; errors: string[]}> {
  const result = {deletedCount: 0, enginesChecked: [] as string[], errors: [] as string[]};
  if (!filename || !/^[a-zA-Z0-9._-]+$/.test(filename)) return result;
  const rep = loadDbReplicationConfig(dataDir);
  const candidates: Array<'mysql' | 'postgres'> = [];
  const active = getConfiguredDbClient();
  if (active === 'mysql' || rep.mysql.enabled) candidates.push('mysql');
  if (active === 'postgres' || rep.postgres.enabled) candidates.push('postgres');

  for (const engine of candidates) {
    const cfg = engine === 'mysql' ? rep.mysql : rep.postgres;
    if (!cfg.host || !cfg.database || !cfg.user) continue;
    result.enginesChecked.push(engine);
    try {
      if (engine === 'mysql') {
        const {conn} = await openMysqlConnection(cfg);
        try {
          const [res] = (await conn.query(
            'DELETE FROM advitya_uploaded_files WHERE LOWER(filename) = LOWER(?)',
            [filename],
          )) as Array<{affectedRows?: number}>;
          result.deletedCount += Number(res?.affectedRows || 0);
        } finally {
          await conn.end().catch(() => {});
        }
      } else {
        const {pool} = await openPostgresPool(cfg);
        try {
          const res = await pool.query(
            'DELETE FROM advitya_uploaded_files WHERE LOWER(filename) = LOWER($1)',
            [filename],
          );
          result.deletedCount += Number(res.rowCount || 0);
        } finally {
          await pool.end().catch(() => {});
        }
      }
    } catch (err) {
      result.errors.push(
        `${engine}: ${err instanceof Error ? err.message : 'delete failed'}`,
      );
    }
  }
  return result;
}

export async function syncSnapshotToExternalDb(
  dataDir: string,
  db: ExtendedStoreDatabase,
  reason = 'auto-sync',
): Promise<{
  synced: boolean;
  client: SupportedDbClient;
  message: string;
  mirrorResults?: Array<{client: SupportedDbClient; synced: boolean; message: string}>;
}> {
  const rep = loadDbReplicationConfig(dataDir);
  const activeClient = getConfiguredDbClient();
  const mirrorResults: Array<{client: SupportedDbClient; synced: boolean; message: string}> = [];

  if (rep.autoSyncMainToSqlite) {
    const sqliteRes = await pushSnapshotToTargetEngine(dataDir, db, 'sqlite', reason);
    mirrorResults.push(sqliteRes);
  }

  const pushTargets: Array<'mysql' | 'postgres'> = [];
  if (activeClient === 'mysql' || (rep.autoMirrorBetweenEngines && rep.mysql.enabled)) {
    if (rep.mysql.host && rep.mysql.database && rep.mysql.user) pushTargets.push('mysql');
  }
  if (activeClient === 'postgres' || (rep.autoMirrorBetweenEngines && rep.postgres.enabled)) {
    if (rep.postgres.host && rep.postgres.database && rep.postgres.user) pushTargets.push('postgres');
  }

  for (const target of pushTargets) {
    const res = await pushSnapshotToTargetEngine(dataDir, db, target, reason);
    mirrorResults.push(res);
  }

  if (activeClient === 'sqlite' && pushTargets.length === 0) {
    return {
      synced: true,
      client: 'sqlite',
      message: 'SQLite DatabaseLite WAL synced locally.',
      mirrorResults,
    };
  }

  const primaryRes =
    mirrorResults.find((r) => r.client === activeClient) ||
    mirrorResults[mirrorResults.length - 1] || {
      synced: true,
      client: activeClient,
      message: 'Local SQLite DatabaseLite synced.',
    };

  if (!primaryRes.synced && rep.autoFailoverToSqlite) {
    setSqliteMeta(
      dataDir,
      'failover_notice',
      `Primary ${activeClient.toUpperCase()} unreachable (${primaryRes.message}). Running safely on SQLite DatabaseLite mirror.`,
    );
  } else if (primaryRes.synced) {
    setSqliteMeta(dataDir, 'failover_notice', '');
  }

  return {
    ...primaryRes,
    mirrorResults,
  };
}

export async function syncBetweenEngines(params: {
  dataDir: string;
  currentDb: ExtendedStoreDatabase;
  source: SyncEngineId;
  targets: Array<'sqlite' | 'mysql' | 'postgres' | 'local_json'>;
  mergeSettingsFn: (saved?: Partial<StoreSettings>) => StoreSettings;
  hydrateProductsFn: (saved?: Product[]) => Product[];
  applyToMemoryAndSaveFn: (nextDb: ExtendedStoreDatabase) => void;
  reason?: string;
}): Promise<{
  ok: boolean;
  source: SyncEngineId;
  safetyBackup: {jsonFile: string; csvFile: string};
  results: Array<{target: string; ok: boolean; message: string; latencyMs: number}>;
  websiteName: string;
}> {
  const {
    dataDir,
    currentDb,
    source,
    targets,
    mergeSettingsFn,
    hydrateProductsFn,
    applyToMemoryAndSaveFn,
  } = params;

  // Always save current state as a safety snapshot first
  const safetyBackup = createTimestampedBackupSnapshot(
    dataDir,
    currentDb,
    (params.reason as 'manual' | 'sync' | 'pre-restore' | 'pre-upgrade') || 'pre-restore',
  );

  let sourceSnapshot: Partial<ExtendedStoreDatabase> | null = null;
  if (source === 'active_node' || source === 'local_json') {
    sourceSnapshot = currentDb;
  } else {
    sourceSnapshot = await pullSnapshotFromTargetEngine(dataDir, source);
    if (!sourceSnapshot || !sourceSnapshot.settings) {
      throw new Error(
        `No valid snapshot found in ${source.toUpperCase()} to restore/sync from.`,
      );
    }
  }

  const normalizedDb: ExtendedStoreDatabase = {
    ...currentDb,
    products: hydrateProductsFn(
      Array.isArray(sourceSnapshot.products) ? sourceSnapshot.products : currentDb.products,
    ),
    orders: Array.isArray(sourceSnapshot.orders) ? sourceSnapshot.orders : currentDb.orders,
    nextOrderSeq:
      typeof sourceSnapshot.nextOrderSeq === 'number'
        ? sourceSnapshot.nextOrderSeq
        : currentDb.nextOrderSeq,
    adminUsers: Array.isArray(sourceSnapshot.adminUsers)
      ? sourceSnapshot.adminUsers
      : currentDb.adminUsers,
    customers: Array.isArray(sourceSnapshot.customers)
      ? sourceSnapshot.customers
      : currentDb.customers,
    vendors: Array.isArray(sourceSnapshot.vendors) ? sourceSnapshot.vendors : currentDb.vendors,
    vendorPayouts: Array.isArray(sourceSnapshot.vendorPayouts)
      ? sourceSnapshot.vendorPayouts
      : currentDb.vendorPayouts,
    newsletterEmails: Array.isArray(sourceSnapshot.newsletterEmails)
      ? sourceSnapshot.newsletterEmails
      : currentDb.newsletterEmails,
    inquiries: Array.isArray(sourceSnapshot.inquiries)
      ? sourceSnapshot.inquiries
      : currentDb.inquiries,
    settings: mergeSettingsFn(sourceSnapshot.settings || currentDb.settings),
    subscribers: Array.isArray(sourceSnapshot.subscribers)
      ? sourceSnapshot.subscribers
      : currentDb.subscribers,
    reviews: Array.isArray(sourceSnapshot.reviews) ? sourceSnapshot.reviews : currentDb.reviews,
    coupons: Array.isArray(sourceSnapshot.coupons) ? sourceSnapshot.coupons : currentDb.coupons,
    pages: Array.isArray(sourceSnapshot.pages) ? sourceSnapshot.pages : currentDb.pages,
    webhooks: Array.isArray(sourceSnapshot.webhooks) ? sourceSnapshot.webhooks : currentDb.webhooks,
  };

  const results: Array<{target: string; ok: boolean; message: string; latencyMs: number}> = [];
  const uniqueTargets = Array.from(new Set(targets));

  for (const tgt of uniqueTargets) {
    const t0 = Date.now();
    if (tgt === 'local_json') {
      applyToMemoryAndSaveFn(normalizedDb);
      results.push({
        target: 'local_json',
        ok: true,
        message: 'Active store state, store.json & readable JSON/CSV backups updated.',
        latencyMs: Date.now() - t0,
      });
    } else {
      const pushRes = await pushSnapshotToTargetEngine(
        dataDir,
        normalizedDb,
        tgt,
        `cross-sync-from-${source}`,
      );
      if (tgt === 'sqlite' && !uniqueTargets.includes('local_json') && source !== 'active_node') {
        // Keep active memory & store.json aligned when SQLite mirror is updated from an external source
        applyToMemoryAndSaveFn(normalizedDb);
      }
      results.push({
        target: tgt,
        ok: pushRes.synced,
        message: pushRes.message,
        latencyMs: Date.now() - t0,
      });
    }
  }

  return {
    ok: results.every((r) => r.ok),
    source,
    safetyBackup,
    results,
    websiteName: normalizedDb.settings.websiteName,
  };
}

const SEED_PRODUCT_IDS = new Set([
  'prod-nirakar-zero-mukhi',
  'prod-five-mukhi-rudraksha',
  'prod-chola-brass-ganesha',
  'prod-karungali-malai',
  'prod-sphatik-shivling',
]);

const SEED_PRODUCT_SLUGS = new Set([
  'nirakar-zero-mukhi-rudraksha',
  'five-mukhi-nepali-rudraksha',
  'chola-heritage-brass-ganesha',
  'authentic-karungali-malai-108',
  'pure-crystal-sphatik-shivling',
]);

const SEED_CUTOFF_MS = Date.parse('2026-11-20T00:00:00.000Z');

function getLatestRecordTimestampMs(
  snapshot: Partial<ExtendedStoreDatabase> | null | undefined,
): number {
  if (!snapshot) return 0;
  let latest = 0;
  const consider = (raw: unknown) => {
    if (typeof raw !== 'string' || !raw) return;
    const ms = Date.parse(raw);
    if (Number.isFinite(ms) && ms > latest) latest = ms;
  };
  for (const p of snapshot.products || []) {
    consider(p.updatedAt);
    consider(p.createdAt);
  }
  for (const o of snapshot.orders || []) {
    consider(o.updatedAt);
    consider(o.createdAt);
  }
  for (const r of snapshot.reviews || []) {
    consider(r.createdAt);
  }
  for (const c of snapshot.coupons || []) {
    consider(c.createdAt);
  }
  return latest;
}

function hasUserCustomizedStoreData(
  data: Partial<ExtendedStoreDatabase> | null | undefined,
  localUpgradeAt: string | null,
  localSavedAt: string | null,
): boolean {
  if (!data) return false;
  if (localUpgradeAt || localSavedAt) return true;
  if ((data.orders?.length || 0) > 0) return true;
  if ((data.reviews?.length || 0) > 0) return true;
  if ((data.inquiries?.length || 0) > 0) return true;
  if ((data.subscribers?.length || 0) > 0) return true;
  if ((data.settings?.theme?.overriddenFields?.length || 0) > 0) return true;
  const websiteName = String(data.settings?.websiteName || '').trim();
  if (websiteName && websiteName.toLowerCase() !== 'advitya') return true;
  if (Array.isArray(data.products) && data.products.length > 0) {
    if (data.products.length !== SEED_PRODUCT_IDS.size) return true;
    for (const p of data.products) {
      if (!SEED_PRODUCT_IDS.has(p.id)) return true;
      if (p.customPermalink) return true;
      if (p.slug && !SEED_PRODUCT_SLUGS.has(p.slug)) return true;
      const updatedMs = Date.parse(p.updatedAt || '');
      if (Number.isFinite(updatedMs) && updatedMs > SEED_CUTOFF_MS) return true;
    }
  }
  return false;
}

export async function bootstrapLocalFromExternalDbIfMissing(
  storeFile: string,
): Promise<boolean> {
  const dataDir = path.dirname(storeFile);
  const env = getExternalDbEnvSummary(dataDir);
  if (!env.externalConfigured) return false;
  const rep = loadDbReplicationConfig(dataDir);

  try {
    const ext = await pullSnapshotFromTargetEngine(dataDir, env.client as 'mysql' | 'postgres');
    if (ext && ext.settings) {
      const hasLocalFile = fs.existsSync(storeFile);
      const localUpgradeAt = getSqliteMeta(dataDir, 'last_upgrade_at');
      const localSavedAt = getSqliteMeta(dataDir, 'last_saved_at');
      const extLatestMs = getLatestRecordTimestampMs(ext);

      let parsedLocal: Partial<ExtendedStoreDatabase> | null = null;
      if (hasLocalFile) {
        try {
          parsedLocal = JSON.parse(fs.readFileSync(storeFile, 'utf8')) as Partial<ExtendedStoreDatabase>;
        } catch {
          parsedLocal = null;
        }
      } else {
        // When store.json is missing after a GitHub pull, check if local SQLite already has newer edited data
        const recovered = recoverCoreStateFromSqlite(dataDir);
        if (recovered && recovered.settings) {
          parsedLocal = recovered as Partial<ExtendedStoreDatabase>;
        }
      }

      const localHasCustomData = hasUserCustomizedStoreData(
        parsedLocal,
        localUpgradeAt,
        localSavedAt,
      );
      const localLatestMs = Math.max(
        getLatestRecordTimestampMs(parsedLocal),
        localSavedAt ? Date.parse(localSavedAt) || 0 : 0,
      );

      // Hydrate from external DB ONLY when:
      // 1) Neither local store.json nor SQLite recovery exists, OR
      // 2) Local store has no user customizations AND external DB is strictly newer or populated, OR
      // 3) Local store.json is missing AND external DB is newer than SQLite recovery
      const shouldHydrateFromExternal =
        !parsedLocal ||
        (!hasLocalFile && extLatestMs > localLatestMs) ||
        (!localHasCustomData && extLatestMs >= localLatestMs);

      if (shouldHydrateFromExternal) {
        fs.mkdirSync(dataDir, {recursive: true});
        writeFileAtomic(storeFile, JSON.stringify(ext, null, 2));
        console.log(
          `Restored persisted store state from ${env.client} (preserving custom products, slugs, colors & data).`,
        );
        return true;
      }
      if (rep.autoSyncMainToSqlite) {
        setSqliteMeta(dataDir, 'last_sqlite_mirror_at', new Date().toISOString());
        setSqliteMeta(dataDir, 'failover_notice', '');
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    setSqliteMeta(dataDir, 'last_external_sync_error', msg);
    if (rep.autoFailoverToSqlite) {
      setSqliteMeta(
        dataDir,
        'failover_notice',
        `External ${env.client.toUpperCase()} unavailable at boot (${msg}). Running from local SQLite DatabaseLite.`,
      );
    }
    console.warn('External DB bootstrap fallback to SQLite DatabaseLite:', msg);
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
  await pushSnapshotToTargetEngine(dataDir, db, 'sqlite', 'safe-upgrade');

  const upgradedAt = new Date().toISOString();
  setSqliteMeta(dataDir, 'schema_version', APP_SCHEMA_VERSION);
  setSqliteMeta(dataDir, 'last_upgrade_at', upgradedAt);
  writeLatestReadableBackups(dataDir, db);

  // STEP 4: Push upgraded schema & snapshot to configured external MySQL / PostgreSQL & mirrors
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
  const env = getExternalDbEnvSummary(dataDir);
  const {isInsideRepo} = resolveStoreDataDir(rootDir);
  const uploadsResolution = resolveStoreUploadsDir(rootDir, dataDir);
  const mediaVaultFilesCount = listUploadedFilesMetaFromSqlite(dataDir).length;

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
    lastSqliteMirrorAt: getSqliteMeta(dataDir, 'last_sqlite_mirror_at'),
    failoverNotice: getSqliteMeta(dataDir, 'failover_notice') || null,
    replication: getPublicReplicationView(dataDir),
    dataDir,
    isInsideRepo,
    uploadsDir,
    uploadsIsInsideRepo: uploadsResolution.isInsideRepo,
    mediaVaultFilesCount,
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
        name: 'SQLite 3 HPOS DatabaseLite (WAL Mode — Auto-Mirror & Failover)',
        envClient: 'DB_CLIENT=sqlite',
        defaultPort: 'N/A (File DB)',
        recommendedHost: 'Local disk / Persistent folder outside Git',
        notes: 'Built into Node.js. Automatically mirrors MySQL/Postgres so the store keeps running even if main SQL fails.',
      },
      {
        id: 'mysql',
        name: 'MySQL 5.7 / 8.0 / 8.4 / MariaDB 10.4+ (cPanel, DirectAdmin, CWP7, aaPanel, Docker)',
        envClient: 'DB_CLIENT=mysql',
        defaultPort: '3306',
        recommendedHost: '127.0.0.1 / localhost (or mysql_db in Docker)',
        notes: 'Includes allowPublicKeyRetrieval=true & automatic TLS fallback for caching_sha2_password on all old and new versions.',
      },
      {
        id: 'postgres',
        name: 'PostgreSQL 12 – 17+ (cPanel, DirectAdmin, aaPanel, Docker, Managed Cloud)',
        envClient: 'DB_CLIENT=postgres',
        defaultPort: '5432',
        recommendedHost: '127.0.0.1 / postgres_db / Managed TLS Host (DB_SSL=true)',
        notes: 'Full ACID relational support via pg driver with auto table creation, SSL retry, and SQLite/MySQL sync.',
      },
    ],
  };
}
