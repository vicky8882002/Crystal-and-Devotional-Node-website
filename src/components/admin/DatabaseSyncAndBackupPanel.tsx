import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  GitMerge,
  HardDrive,
  Layers,
  RefreshCw,
  RotateCcw,
  Server,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useState, type ChangeEvent} from 'react';
import {readFileAsTextSafe} from '../../lib/safeFileRead';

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

interface BackupFileEntry {
  filename: string;
  format: 'json' | 'csv';
  reason: string;
  sizeBytes: number;
  sizeKb: number;
  createdAt: string;
  isLatest: boolean;
}

interface SupportedDbServer {
  id: string;
  name: string;
  envClient: string;
  defaultPort: string;
  recommendedHost: string;
  notes: string;
}

interface BackupInspectSummary {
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

export type BackupRestoreStrategy = 'restore_missing' | 'merge' | 'replace_full';

interface BackupDiffRecordEntry {
  itemKey: string;
  collection: string;
  section: BackupRestoreSectionKey;
  id: string;
  label: string;
  subtitle: string;
  status: 'deleted_in_live' | 'modified' | 'unchanged';
  changedFields?: string[];
  liveSummary?: string;
  backupSummary?: string;
}

interface BackupDiffSettingEntry {
  itemKey: string;
  section: BackupRestoreSectionKey;
  settingKey: string;
  label: string;
  status: 'missing_in_live' | 'modified' | 'unchanged';
  liveSummary?: string;
  backupSummary?: string;
}

interface BackupDiffNestedEntry {
  itemKey: string;
  kind: 'category' | 'menu_item';
  section: BackupRestoreSectionKey;
  id: string;
  label: string;
  status: 'deleted_in_live' | 'modified' | 'unchanged';
}

interface BackupDiffSectionSummary {
  section: BackupRestoreSectionKey;
  deletedInLive: number;
  modified: number;
  liveOnly: number;
  unchanged: number;
}

interface BackupDiffReport {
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

interface PendingRestoreSession {
  filename: string;
  format: 'json' | 'csv';
  content: string;
  summary: BackupInspectSummary;
  diff?: BackupDiffReport;
}

export interface ReplicationTargetForm {
  enabled: boolean;
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  hasPassword: boolean;
  ssl: boolean;
  fromEnv: boolean;
}

export interface DatabaseStatusPayload {
  activeClient: 'sqlite' | 'mysql' | 'postgres';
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
  lastSqliteMirrorAt?: string | null;
  failoverNotice?: string | null;
  replication?: {
    autoSyncMainToSqlite: boolean;
    autoMirrorBetweenEngines: boolean;
    autoFailoverToSqlite: boolean;
    mysql: Omit<ReplicationTargetForm, 'password'>;
    postgres: Omit<ReplicationTargetForm, 'password'>;
    updatedAt: string | null;
  };
  dataDir: string;
  isInsideRepo: boolean;
  uploadsDir?: string;
  uploadsIsInsideRepo?: boolean;
  mediaVaultFilesCount?: number;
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
  backups: BackupFileEntry[];
  supportedServers: SupportedDbServer[];
}

interface DatabaseSyncAndBackupPanelProps {
  token: string;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
  onDataRestored?: () => void;
}

type HostingGuideId =
  | 'cpanel'
  | 'directadmin'
  | 'cwp7'
  | 'aapanel'
  | 'docker'
  | 'plesk_vps'
  | 'cloud_paas';

interface HostingGuideEntry {
  id: HostingGuideId;
  tabLabel: string;
  title: string;
  supportedDbs: string;
  steps: string[];
  snippetLabel: string;
  snippet: string;
}

const HOSTING_PROCEDURES: HostingGuideEntry[] = [
  {
    id: 'cpanel',
    tabLabel: 'cPanel (Node.js Selector)',
    title: 'cPanel / WHM (Application Manager & Node.js Selector)',
    supportedDbs: 'MySQL 8 / MariaDB 10.4+, PostgreSQL 14+, SQLite WAL',
    steps: [
      'Open cPanel -> Databases -> MySQL Database Wizard (or PostgreSQL Database Wizard), create a database and user with All Privileges.',
      'Open cPanel -> Software -> Setup Node.js App (or Application Manager) and click Create Application.',
      'Select Node.js 20.x+, Application Mode: Production, Application Root (your repo folder), and Startup File: server.ts (or run build & start via package.json start script).',
      'Under Environment Variables in cPanel Node.js App, add DB_CLIENT, DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASS, and STORE_DATA_DIR pointing outside your Git folder (e.g. /home/cpaneluser/advitya-data).',
      'Click Run NPM Install in cPanel, run npm run build in Terminal, restart the Node App, and click "Auto-Backup & Safe Upgrade / Sync DB" above.',
    ],
    snippetLabel: 'cPanel Node.js .env Variables',
    snippet: `PORT=3000
NODE_ENV=production
STORE_DATA_DIR=/home/your_cpanel_user/advitya-persistent-data
DB_CLIENT=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=youruser_advitya
DB_USER=youruser_dbadmin
DB_PASS=your_strong_db_password
DB_SSL=false`,
  },
  {
    id: 'directadmin',
    tabLabel: 'DirectAdmin',
    title: 'DirectAdmin (Setup Node.js App + Local SQL)',
    supportedDbs: 'MySQL 8 / MariaDB 10.4+, PostgreSQL, SQLite WAL',
    steps: [
      'In DirectAdmin, open Account Manager -> Databases (or MySQL Management) to create your database, username, and password.',
      'Create a persistent data folder outside your Git repo (e.g. /home/youruser/advitya-persistent-data) so Git pulls never touch uploads or WAL.',
      'Open Extra Features -> Setup Node.js App -> Create Application (Node 20+, startup file server.ts, port 3000).',
      'Add DB_CLIENT=mysql (or postgres), DB_HOST=127.0.0.1, DB_PORT=3306 (or 5432), DB_NAME, DB_USER, DB_PASS, and STORE_DATA_DIR in Environment Variables.',
      'Run npm install && npm run build, restart the Node.js App, and click "Auto-Backup & Safe Upgrade / Sync DB" after every GitHub pull.',
    ],
    snippetLabel: 'DirectAdmin Environment (.env)',
    snippet: `PORT=3000
NODE_ENV=production
STORE_DATA_DIR=/home/youruser/advitya-persistent-data
DB_CLIENT=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=user_advitya
DB_USER=user_advitya
DB_PASS=your_password`,
  },
  {
    id: 'cwp7',
    tabLabel: 'CWP7 (CentOS Web Panel)',
    title: 'CWP7 / Control Web Panel (Node Manager + Nginx Proxy)',
    supportedDbs: 'MariaDB 10.4+ / MySQL 8, PostgreSQL, SQLite WAL',
    steps: [
      'Log into CWP.admin -> Server Settings or WebServer Settings and install Node.js 20+ via Node Manager / NVM.',
      'Open CWP User Panel -> SQL Services -> MySQL Manager (or PostgreSQL) to create the database and user.',
      'Upload or git-clone the project into /home/user/advitya-store and place .env with DB_CLIENT=mysql (or postgres) + STORE_DATA_DIR=/home/user/advitya-data.',
      'Run npm install && npm run build, then launch the app in the background with PM2 (pm2 start npm --name advitya -- start && pm2 save).',
      'In CWP.admin -> WebServer Settings -> WebServers Conf Editor (Nginx vhost), proxy your domain (:80 / :443 SSL) to http://127.0.0.1:3000.',
    ],
    snippetLabel: 'CWP7 Nginx Reverse Proxy + PM2 Command',
    snippet: `# Start Node server on port 3000
npm install && npm run build
pm2 start npm --name "advitya-store" -- start && pm2 save

# Add inside CWP Nginx domain vhost location / block:
location / {
  proxy_pass http://127.0.0.1:3000;
  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
}`,
  },
  {
    id: 'aapanel',
    tabLabel: 'aaPanel (Node Project)',
    title: 'aaPanel (App Store Node Project & One-Click Reverse Proxy)',
    supportedDbs: 'MySQL 8.0 / MariaDB, PostgreSQL 15+, SQLite WAL',
    steps: [
      'In aaPanel App Store, install Node version manager (install Node 20.x+) plus MySQL 8.0 and/or PostgreSQL.',
      'Open Databases in the aaPanel left sidebar, create your database, and note the database name, user, and password.',
      'Go to Website -> Node Project -> Add Project: pick your project folder, set Run Script / Start Command to npm start (Port 3000), and choose Node 20+.',
      'Add .env in the project root with STORE_DATA_DIR=/www/wwwroot/advitya-data (outside Git repo) and DB_CLIENT=mysql or postgres.',
      'In the Node Project settings, click Mapping / Domain Binding so aaPanel automatically configures Nginx reverse proxy and Let\'s Encrypt SSL.',
    ],
    snippetLabel: 'aaPanel .env & Startup',
    snippet: `PORT=3000
NODE_ENV=production
STORE_DATA_DIR=/www/wwwroot/advitya-persistent-data
DB_CLIENT=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=advitya_store
DB_USER=advitya_user
DB_PASS=your_strong_password`,
  },
  {
    id: 'docker',
    tabLabel: 'Docker & Compose',
    title: 'Docker & Docker Compose (Node App + MySQL / PostgreSQL + Persistent Volumes)',
    supportedDbs: 'MySQL 8.0 Container, PostgreSQL 15 Alpine Container, SQLite Volume',
    steps: [
      'Create Dockerfile and docker-compose.yml in your project root using persistent named volumes so image rebuilds or git pulls never erase data.',
      'Notice that inside Docker Compose networks, DB_HOST is the database service name (mysql_db or postgres_db), not 127.0.0.1.',
      'Mount a dedicated volume to /app/persistent-data and set STORE_DATA_DIR=/app/persistent-data for uploads, SQLite WAL, and rolling JSON/CSV backups.',
      'Run docker compose up -d --build to bring up the app and database containers together on port 3000.',
      'Place Nginx / Caddy / Traefik in front for HTTPS termination forwarding traffic to container port 3000.',
    ],
    snippetLabel: 'docker-compose.yml (App + MySQL + Postgres)',
    snippet: `services:
  app:
    build: .
    restart: always
    ports:
      - "3000:3000"
    environment:
      NODE_ENV: production
      PORT: 3000
      STORE_DATA_DIR: /app/persistent-data
      DB_CLIENT: mysql # or postgres
      DB_HOST: mysql_db # or postgres_db
      DB_PORT: 3306 # or 5432
      DB_NAME: advitya_store
      DB_USER: advitya_user
      DB_PASS: change_me_strong_pw
    volumes:
      - store_data:/app/persistent-data
    depends_on:
      - mysql_db

  mysql_db:
    image: mysql:8.0
    restart: always
    environment:
      MYSQL_DATABASE: advitya_store
      MYSQL_USER: advitya_user
      MYSQL_PASSWORD: change_me_strong_pw
      MYSQL_ROOT_PASSWORD: root_change_me
    volumes:
      - mysql_data:/var/lib/mysql

  postgres_db:
    image: postgres:15-alpine
    restart: always
    environment:
      POSTGRES_DB: advitya_store
      POSTGRES_USER: advitya_user
      POSTGRES_PASSWORD: change_me_strong_pw
    volumes:
      - pg_data:/var/lib/postgresql/data

volumes:
  store_data:
  mysql_data:
  pg_data:`,
  },
  {
    id: 'plesk_vps',
    tabLabel: 'Plesk / CyberPanel / VPS',
    title: 'Plesk Obsidian, CyberPanel & Ubuntu/Debian VPS (PM2 + Nginx)',
    supportedDbs: 'MySQL 8 / MariaDB, PostgreSQL 14-16+, SQLite WAL',
    steps: [
      'On Plesk: enable the Node.js Toolkit extension, point Application Startup File to server.ts (or compiled start), set environment variables, and enable npm install.',
      'On CyberPanel or Linux VPS: install Node.js 20+, PM2 (npm i -g pm2), Nginx, and MySQL/MariaDB or PostgreSQL.',
      'Create a persistent directory (/var/lib/advitya-data) owned by the app user and set STORE_DATA_DIR=/var/lib/advitya-data in .env.',
      'Build with npm install && npm run build, start with pm2 start npm --name advitya -- start && pm2 save.',
      'Configure Nginx reverse proxy + Certbot SSL to route HTTPS traffic to http://127.0.0.1:3000.',
    ],
    snippetLabel: 'VPS / CyberPanel Systemd & Nginx',
    snippet: `mkdir -p /var/lib/advitya-data
npm install && npm run build
pm2 start npm --name "advitya" -- start
pm2 startup && pm2 save`,
  },
  {
    id: 'cloud_paas',
    tabLabel: 'Railway / Render / Coolify',
    title: 'Modern Git PaaS (Coolify, Railway, Render, Fly.io, CloudPanel)',
    supportedDbs: 'Managed PostgreSQL (TLS), Managed MySQL (TLS), Persistent Volume SQLite',
    steps: [
      'Connect your GitHub repository in Coolify / Railway / Render.',
      'Attach a Persistent Disk / Volume mounted at /data and set STORE_DATA_DIR=/data so new Git deployments never lose uploads or local backups.',
      'Provision a managed PostgreSQL or MySQL add-on (or connect external host) and copy DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASS into service Environment Variables.',
      'For cloud-hosted MySQL/PostgreSQL requiring TLS certificates, set DB_SSL=true.',
      'Set Build Command to npm install && npm run build and Start Command to npm start (Port 3000).',
    ],
    snippetLabel: 'Cloud PaaS / Managed DB .env',
    snippet: `PORT=3000
NODE_ENV=production
STORE_DATA_DIR=/data
DB_CLIENT=postgres
DB_HOST=your-managed-db-host.example.com
DB_PORT=5432
DB_NAME=advitya_prod
DB_USER=advitya_admin
DB_PASS=your_managed_password
DB_SSL=true`,
  },
];

const RESTORE_SECTION_META: Array<{
  key: BackupRestoreSectionKey;
  title: string;
  description: string;
  getCountLabel: (c: BackupInspectSummary['counts']) => string;
}> = [
  {
    key: 'settings_core',
    title: 'Core Store Settings, Currency, Shipping, Tax & Email',
    description: 'Website Name, Tagline, Currencies, GST/Tax, Invoices, Shipping Zones, Couriers, Gateways & Email Config',
    getCountLabel: (c) => `${c.settingKeys} setting keys`,
  },
  {
    key: 'theme_design',
    title: 'Theme, Colors, Buttons, Header & Footer Design',
    description: '500 Front Page Theme preset, Layout geometry, Custom Colors, 200 Button Styles, Header & Footer Builder',
    getCountLabel: () => 'Design & Palette',
  },
  {
    key: 'homepage_cms',
    title: 'Homepage Banners, Categories & Testimonials CMS',
    description: 'Hero slides, Split banners, Categories grid & icon ornaments, Story section, Testimonials & Google Reviews',
    getCountLabel: (c) => `${c.categories} categories`,
  },
  {
    key: 'navigation_menu',
    title: 'Navigation Menu & Mega-Menu Items',
    description: 'Header menu links, dropdown submenus & mobile drawer navigation',
    getCountLabel: () => 'Header Navigation',
  },
  {
    key: 'products',
    title: 'Products Catalog',
    description: 'All products, prices, currencies, attributes, variants, size charts, stock & paired offers',
    getCountLabel: (c) => `${c.products} products`,
  },
  {
    key: 'pages',
    title: 'CMS Pages (About, Contact, Policies & Custom Pages)',
    description: 'Page titles, slugs, SEO metadata & HTML body content',
    getCountLabel: (c) => `${c.pages} pages`,
  },
  {
    key: 'coupons',
    title: 'Coupons & Promo Discounts',
    description: 'Promo codes, percentage/flat discounts & minimum order rules',
    getCountLabel: (c) => `${c.coupons} coupons`,
  },
  {
    key: 'reviews',
    title: 'Verified Product Reviews',
    description: 'Customer ratings, review comments & verified buyer metadata',
    getCountLabel: (c) => `${c.reviews} reviews`,
  },
  {
    key: 'orders',
    title: 'Orders & Invoices History',
    description: 'Order numbers, line items, shipping charges, courier selection & statuses',
    getCountLabel: (c) => `${c.orders} orders`,
  },
  {
    key: 'subscribers_inquiries',
    title: 'Restock Subscribers & Contact Inquiries',
    description: 'Product alert subscribers & customer contact form messages',
    getCountLabel: (c) => `${c.subscribers + c.inquiries} records`,
  },
];

export function DatabaseSyncAndBackupPanel({
  token,
  onFeedback,
  onError,
  onDataRestored,
}: DatabaseSyncAndBackupPanelProps) {
  const [status, setStatus] = useState<DatabaseStatusPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncingUpgrade, setSyncingUpgrade] = useState(false);
  const [testingConn, setTestingConn] = useState(false);
  const [connResult, setConnResult] = useState<{
    ok: boolean;
    serverVersion: string;
    latencyMs: number;
    message: string;
  } | null>(null);

  const [inspecting, setInspecting] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<PendingRestoreSession | null>(null);
  const [selectedSections, setSelectedSections] = useState<BackupRestoreSectionKey[]>([]);
  const [restoreStrategy, setRestoreStrategy] = useState<BackupRestoreStrategy>('restore_missing');
  const [selectedDiffItemKeys, setSelectedDiffItemKeys] = useState<string[]>([]);
  const [diffFilterTab, setDiffFilterTab] = useState<'all' | 'deleted' | 'modified'>('all');
  const [restoring, setRestoring] = useState(false);

  const [activeHostingTab, setActiveHostingTab] = useState<HostingGuideId>(() => {
    try {
      const saved = localStorage.getItem('advitya_admin_hosting_tab');
      if (saved) return saved as HostingGuideId;
    } catch {
      // ignore storage error
    }
    return 'cpanel';
  });
  useEffect(() => {
    try {
      localStorage.setItem('advitya_admin_hosting_tab', activeHostingTab);
    } catch {
      // ignore storage error
    }
  }, [activeHostingTab]);
  const [copiedSnippetId, setCopiedSnippetId] = useState<string | null>(null);

  const [autoSyncMainToSqlite, setAutoSyncMainToSqlite] = useState(true);
  const [autoMirrorBetweenEngines, setAutoMirrorBetweenEngines] = useState(true);
  const [autoFailoverToSqlite, setAutoFailoverToSqlite] = useState(true);
  const [mysqlTarget, setMysqlTarget] = useState<ReplicationTargetForm>({
    enabled: false,
    host: '127.0.0.1',
    port: 3306,
    database: '',
    user: '',
    password: '',
    hasPassword: false,
    ssl: false,
    fromEnv: false,
  });
  const [postgresTarget, setPostgresTarget] = useState<ReplicationTargetForm>({
    enabled: false,
    host: '127.0.0.1',
    port: 5432,
    database: '',
    user: '',
    password: '',
    hasPassword: false,
    ssl: false,
    fromEnv: false,
  });
  const [savingReplication, setSavingReplication] = useState(false);
  const [testingEngine, setTestingEngine] = useState<'sqlite' | 'mysql' | 'postgres' | null>(null);
  const [syncSource, setSyncSource] = useState<'active_node' | 'sqlite' | 'mysql' | 'postgres'>('active_node');
  const [syncTargets, setSyncTargets] = useState<Array<'sqlite' | 'mysql' | 'postgres' | 'local_json'>>([
    'sqlite',
  ]);
  const [runningCrossSync, setRunningCrossSync] = useState(false);
  const [crossSyncResults, setCrossSyncResults] = useState<
    Array<{target: string; ok: boolean; message: string; latencyMs: number}>
  >([]);

  const applyStatusReplication = useCallback((payload: DatabaseStatusPayload) => {
    if (!payload.replication) return;
    setAutoSyncMainToSqlite(payload.replication.autoSyncMainToSqlite);
    setAutoMirrorBetweenEngines(payload.replication.autoMirrorBetweenEngines);
    setAutoFailoverToSqlite(payload.replication.autoFailoverToSqlite);
    setMysqlTarget((prev) => ({
      ...payload.replication!.mysql,
      password: prev.password,
    }));
    setPostgresTarget((prev) => ({
      ...payload.replication!.postgres,
      password: prev.password,
    }));
  }, []);

  const loadDbStatus = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/database/status', {
        headers: {Authorization: `Bearer ${token}`},
      });
      if (res.ok) {
        const data = (await res.json()) as DatabaseStatusPayload;
        setStatus(data);
        applyStatusReplication(data);
      }
    } finally {
      setLoading(false);
    }
  }, [token, applyStatusReplication]);

  useEffect(() => {
    void loadDbStatus();
  }, [loadDbStatus]);

  async function handleDownloadBackup(format: 'json' | 'csv', specificFile?: string) {
    onError('');
    try {
      const qs = specificFile
        ? `format=${format}&file=${encodeURIComponent(specificFile)}`
        : `format=${format}`;
      const res = await fetch(`/api/admin/backup/download?${qs}`, {
        headers: {Authorization: `Bearer ${token}`},
      });
      if (!res.ok) {
        onError('Could not download backup file.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = specificFile || `whole_store_backup.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onFeedback(`Downloaded complete ${format.toUpperCase()} backup (${specificFile || `whole_store_backup.${format}`}).`);
    } catch {
      onError('Backup download failed.');
    }
  }

  async function handleSafeSyncUpgrade() {
    setSyncingUpgrade(true);
    onError('');
    try {
      const res = await fetch('/api/admin/database/sync-upgrade', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Safe upgrade sync failed.');
        return;
      }
      if (data.status) setStatus(data.status as DatabaseStatusPayload);
      else await loadDbStatus();
      onFeedback(
        `Safety backup created (${data.backupFiles?.jsonFile}) -> Schema upgraded to ${data.newSchemaVersion} without overwriting your store name/theme/catalog. ${
          data.externalSync?.message || ''
        }`,
      );
      onDataRestored?.();
    } finally {
      setSyncingUpgrade(false);
    }
  }

  async function handleTestDbConnection(engine?: 'sqlite' | 'mysql' | 'postgres') {
    if (engine) setTestingEngine(engine);
    else setTestingConn(true);
    onError('');
    try {
      const overrideTarget =
        engine === 'mysql'
          ? {
              host: mysqlTarget.host,
              port: mysqlTarget.port,
              database: mysqlTarget.database,
              user: mysqlTarget.user,
              password: mysqlTarget.password || undefined,
              ssl: mysqlTarget.ssl,
            }
          : engine === 'postgres'
            ? {
                host: postgresTarget.host,
                port: postgresTarget.port,
                database: postgresTarget.database,
                user: postgresTarget.user,
                password: postgresTarget.password || undefined,
                ssl: postgresTarget.ssl,
              }
            : undefined;

      const res = await fetch('/api/admin/database/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(engine ? {engine, overrideTarget} : {}),
      });
      const data = await res.json();
      setConnResult(data);
      if (data.ok) {
        onFeedback(`${data.serverVersion} connected (${data.latencyMs}ms).`);
      } else {
        onError(data.message || 'Database connection test failed.');
      }
    } finally {
      setTestingConn(false);
      setTestingEngine(null);
    }
  }

  async function handleSaveReplicationConfig() {
    setSavingReplication(true);
    onError('');
    try {
      const res = await fetch('/api/admin/database/replication-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          autoSyncMainToSqlite,
          autoMirrorBetweenEngines,
          autoFailoverToSqlite,
          mysql: {
            enabled: mysqlTarget.enabled,
            host: mysqlTarget.host,
            port: Number(mysqlTarget.port) || 3306,
            database: mysqlTarget.database,
            user: mysqlTarget.user,
            ...(mysqlTarget.password ? {password: mysqlTarget.password} : {}),
            ssl: mysqlTarget.ssl,
          },
          postgres: {
            enabled: postgresTarget.enabled,
            host: postgresTarget.host,
            port: Number(postgresTarget.port) || 5432,
            database: postgresTarget.database,
            user: postgresTarget.user,
            ...(postgresTarget.password ? {password: postgresTarget.password} : {}),
            ssl: postgresTarget.ssl,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Could not save multi-database sync settings.');
        return;
      }
      if (data.status) {
        setStatus(data.status as DatabaseStatusPayload);
        applyStatusReplication(data.status as DatabaseStatusPayload);
      }
      setMysqlTarget((p) => ({...p, password: ''}));
      setPostgresTarget((p) => ({...p, password: ''}));
      onFeedback('Multi-database auto-sync & failover settings saved safely.');
    } catch {
      onError('Failed to save multi-database sync configuration.');
    } finally {
      setSavingReplication(false);
    }
  }

  async function handleRunCrossSync(
    sourceOverride?: 'active_node' | 'sqlite' | 'mysql' | 'postgres',
    targetsOverride?: Array<'sqlite' | 'mysql' | 'postgres' | 'local_json'>,
  ) {
    const src = sourceOverride || syncSource;
    const tgts = targetsOverride || syncTargets;
    if (tgts.length === 0) {
      onError('Select at least one target database to sync or restore.');
      return;
    }
    setRunningCrossSync(true);
    onError('');
    try {
      const res = await fetch('/api/admin/database/cross-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({source: src, targets: tgts}),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Cross-database sync failed.');
        return;
      }
      setCrossSyncResults(data.results || []);
      if (data.status) {
        setStatus(data.status as DatabaseStatusPayload);
        applyStatusReplication(data.status as DatabaseStatusPayload);
      } else {
        await loadDbStatus();
      }
      const okCount = (data.results || []).filter((r: {ok: boolean}) => r.ok).length;
      const totalCount = (data.results || []).length;
      if (data.ok) {
        onFeedback(
          `Cross-DB sync complete (${src.toUpperCase()} -> ${tgts.join(', ').toUpperCase()})! Pre-sync safety backup: ${data.safetyBackup?.jsonFile}.`,
        );
        onDataRestored?.();
      } else {
        onError(
          `Synced ${okCount}/${totalCount} target(s). Check per-engine status details below.`,
        );
      }
    } catch {
      onError('Cross-database sync request failed.');
    } finally {
      setRunningCrossSync(false);
    }
  }

  function toggleCrossTarget(t: 'sqlite' | 'mysql' | 'postgres' | 'local_json') {
    setSyncTargets((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }

  async function inspectBackupContent(
    filename: string,
    format: 'json' | 'csv',
    content: string,
  ) {
    setInspecting(true);
    onError('');
    try {
      const res = await fetch('/api/admin/backup/inspect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({format, content}),
      });
      const data = await res.json();
      if (!res.ok || !data.summary) {
        onError(data.error || 'Could not analyze backup file.');
        return;
      }
      const summary = data.summary as BackupInspectSummary;
      const diff = data.diff as BackupDiffReport | undefined;
      setPendingRestore({filename, format, content, summary, diff});
      setSelectedSections(summary.availableSections);
      setDiffFilterTab('all');

      if (diff) {
        const missingKeys = [
          ...diff.records.filter((r) => r.status === 'deleted_in_live').map((r) => r.itemKey),
          ...diff.settings.filter((s) => s.status === 'missing_in_live').map((s) => s.itemKey),
          ...diff.nestedItems.filter((n) => n.status === 'deleted_in_live').map((n) => n.itemKey),
        ];
        if (missingKeys.length > 0) {
          setRestoreStrategy('restore_missing');
          setSelectedDiffItemKeys(missingKeys);
        } else if (diff.totalModified > 0) {
          setRestoreStrategy('merge');
          setSelectedDiffItemKeys([]);
        } else {
          setRestoreStrategy('restore_missing');
          setSelectedDiffItemKeys([]);
        }
      } else {
        setRestoreStrategy('replace_full');
        setSelectedDiffItemKeys([]);
      }
    } catch {
      onError('Failed to analyze backup file.');
    } finally {
      setInspecting(false);
    }
  }

  async function handleRestoreFileSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const content = await readFileAsTextSafe(file);
      const format: 'json' | 'csv' = file.name.toLowerCase().endsWith('.csv') ? 'csv' : 'json';
      await inspectBackupContent(file.name, format, content);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to read backup file.');
    }
  }

  async function handleInspectSavedBackup(entry: BackupFileEntry) {
    setInspecting(true);
    onError('');
    try {
      const qs = `format=${entry.format}&file=${encodeURIComponent(entry.filename)}`;
      const res = await fetch(`/api/admin/backup/download?${qs}`, {
        headers: {Authorization: `Bearer ${token}`},
      });
      if (!res.ok) {
        onError('Could not load saved backup snapshot.');
        return;
      }
      const content = await res.text();
      await inspectBackupContent(entry.filename, entry.format, content);
    } catch {
      onError('Failed to load saved backup file.');
    } finally {
      setInspecting(false);
    }
  }

  function toggleSectionSelection(key: BackupRestoreSectionKey) {
    setSelectedSections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }

  function toggleDiffItemKey(key: string) {
    setSelectedDiffItemKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }

  function getMissingDiffKeys(diff?: BackupDiffReport): string[] {
    if (!diff) return [];
    return [
      ...diff.records.filter((r) => r.status === 'deleted_in_live').map((r) => r.itemKey),
      ...diff.settings.filter((s) => s.status === 'missing_in_live').map((s) => s.itemKey),
      ...diff.nestedItems.filter((n) => n.status === 'deleted_in_live').map((n) => n.itemKey),
    ];
  }

  function getModifiedDiffKeys(diff?: BackupDiffReport): string[] {
    if (!diff) return [];
    return [
      ...diff.records.filter((r) => r.status === 'modified').map((r) => r.itemKey),
      ...diff.settings.filter((s) => s.status === 'modified').map((s) => s.itemKey),
      ...diff.nestedItems.filter((n) => n.status === 'modified').map((n) => n.itemKey),
    ];
  }

  async function handleConfirmSelectiveRestore() {
    if (!pendingRestore) return;
    if (restoreStrategy === 'replace_full' && selectedSections.length === 0) return;
    if (restoreStrategy !== 'replace_full' && selectedDiffItemKeys.length === 0) return;

    setRestoring(true);
    onError('');
    try {
      const res = await fetch('/api/admin/backup/restore', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          format: pendingRestore.format,
          content: pendingRestore.content,
          restoreStrategy,
          sections: selectedSections,
          selectedItemKeys:
            restoreStrategy === 'replace_full' ? undefined : selectedDiffItemKeys,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Could not restore selected backup parts.');
        return;
      }
      if (data.status) setStatus(data.status as DatabaseStatusPayload);
      else await loadDbStatus();

      if (restoreStrategy === 'restore_missing') {
        onFeedback(
          `Safety backup (${data.safetyBackup?.jsonFile}) created! Restored ${data.restoredMissingCount || 0} deleted/missing record(s) without modifying any existing live data (${data.preservedLiveOnlyCount || 0} newer live record(s) kept intact).`,
        );
      } else if (restoreStrategy === 'merge') {
        onFeedback(
          `Safety backup (${data.safetyBackup?.jsonFile}) created! Merged backup differences: restored ${data.restoredMissingCount || 0} deleted record(s), updated ${data.mergedModifiedCount || 0} modified item(s), and preserved ${data.preservedLiveOnlyCount || 0} live-only record(s).`,
        );
      } else {
        const restoredNames =
          (data.appliedSections as string[] | undefined)?.join(', ') || 'selected sections';
        onFeedback(
          `Pre-restore safety backup (${data.safetyBackup?.jsonFile}) created! Replaced [${restoredNames}] (${data.websiteName}).`,
        );
      }
      setPendingRestore(null);
      setSelectedSections([]);
      setSelectedDiffItemKeys([]);
      onDataRestored?.();
    } catch {
      onError('Restore request failed.');
    } finally {
      setRestoring(false);
    }
  }

  const activeHostingGuide =
    HOSTING_PROCEDURES.find((h) => h.id === activeHostingTab) || HOSTING_PROCEDURES[0];

  return (
    <div className="space-y-6">
      {/* 1. Multi-DB Engine Status & Auto-Backup Safe Upgrade Sync */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#EFE6D8] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5 text-[#7A241D]" />
              <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                Database Connection, Auto-Backup &amp; Safe GitHub Upgrade Sync
              </h2>
            </div>
            <p className="text-xs text-[#6B5E52]">
              Compatible with <strong>cPanel, DirectAdmin, CWP7, aaPanel, Docker, Plesk, CyberPanel &amp; VPS</strong> — zero
              cloud billing required. Automatically creates a readable backup before schema upgrades or GitHub sync.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleTestDbConnection()}
              disabled={testingConn}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#1F1A16] bg-[#FAF7F2] border border-[#CDBEAA] hover:bg-[#F3ECE1] rounded-md cursor-pointer"
            >
              <Server className="w-4 h-4 text-[#7A241D]" />
              <span>{testingConn ? 'Testing...' : 'Test Active DB'}</span>
            </button>
            <button
              type="button"
              onClick={handleSafeSyncUpgrade}
              disabled={syncingUpgrade}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#FAF7F2] bg-[#2E6F40] hover:bg-[#235631] rounded-md cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${syncingUpgrade ? 'animate-spin' : ''}`} />
              <span>
                {syncingUpgrade
                  ? 'Backing Up & Upgrading...'
                  : 'Auto-Backup & Safe Upgrade / Sync DB'}
              </span>
            </button>
          </div>
        </div>

        {connResult && (
          <div
            className={`p-3 rounded-lg border text-xs flex items-center gap-2.5 ${
              connResult.ok
                ? 'bg-[#EDF7F0] border-[#A7D7B5] text-[#1F4E2D]'
                : 'bg-[#FDF2F2] border-[#E7B5B5] text-[#7A241D]'
            }`}
          >
            {connResult.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>
              <strong>{connResult.serverVersion}</strong> — {connResult.message} (
              {connResult.latencyMs}ms)
            </span>
          </div>
        )}

        {status?.failoverNotice && (
          <div className="p-3 rounded-lg border border-[#E7C686] bg-[#FFF9ED] text-xs text-[#5E4313] flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 text-[#B7791F]" />
            <span>
              <strong>SQLite Failover Guard Active:</strong> {status.failoverNotice}
            </span>
          </div>
        )}

        {loading && !status ? (
          <p className="text-xs text-[#6B5E52]">Loading database diagnostics...</p>
        ) : (
          status && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8]">
                  <p className="text-[11px] uppercase tracking-wide text-[#6B5E52] font-semibold">
                    Active Node.js Engine
                  </p>
                  <p className="text-sm font-bold text-[#1F1A16] mt-1 uppercase">
                    {status.activeClient === 'sqlite'
                      ? 'SQLite 3 WAL (DatabaseLite)'
                      : status.activeClient === 'mysql'
                        ? 'MySQL / MariaDB'
                        : 'PostgreSQL'}
                  </p>
                  <p className="text-[11px] text-[#6B5E52] mt-0.5 truncate">
                    {status.dbHost} · {status.dbName}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8]">
                  <p className="text-[11px] uppercase tracking-wide text-[#6B5E52] font-semibold">
                    SQLite DatabaseLite Mirror
                  </p>
                  <p className="text-sm font-bold text-[#2E6F40] mt-1">
                    {autoSyncMainToSqlite ? 'Auto-Sync ON' : 'Manual Sync'}
                  </p>
                  <p className="text-[11px] text-[#6B5E52] mt-0.5">
                    {status.lastSqliteMirrorAt
                      ? `Mirrored ${new Date(status.lastSqliteMirrorAt).toLocaleString()}`
                      : `Schema ${status.savedSchemaVersion || status.schemaVersion}`}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8]">
                  <p className="text-[11px] uppercase tracking-wide text-[#6B5E52] font-semibold">
                    Live Database Footprint
                  </p>
                  <p className="text-sm font-bold text-[#1F1A16] mt-1 font-mono-tabular">
                    {status.estimatedStorage.dbOnlyMb} MB (DB) · {status.estimatedStorage.totalMb}{' '}
                    MB (Total)
                  </p>
                  <p className="text-[11px] text-[#6B5E52] mt-0.5">
                    {status.counts.products} products · {status.counts.orders} orders ·{' '}
                    {status.counts.pages} pages
                  </p>
                </div>

                <div
                  className={`p-3.5 rounded-lg border ${
                    status.isInsideRepo && status.activeClient === 'sqlite'
                      ? 'bg-[#FFF9ED] border-[#E7C686]'
                      : 'bg-[#EDF7F0] border-[#A7D7B5]'
                  }`}
                >
                  <p className="text-[11px] uppercase tracking-wide text-[#6B5E52] font-semibold">
                    GitHub Pull Protection
                  </p>
                  <p className="text-xs font-bold text-[#1F1A16] mt-1">
                    {status.activeClient !== 'sqlite'
                      ? 'Protected (External SQL + SQLite Mirror)'
                      : status.isInsideRepo
                        ? 'Local Repo Folder (Use STORE_DATA_DIR)'
                        : 'Protected (External Data Dir)'}
                  </p>
                  <p className="text-[10px] text-[#4A3F35] mt-0.5 font-mono-tabular truncate">
                    Data: {status.dataDir}
                  </p>
                  {status.uploadsDir && (
                    <p className="text-[10px] text-[#4A3F35] font-mono-tabular truncate">
                      Uploads: {status.uploadsDir} ({status.mediaVaultFilesCount ?? 0} in DB Vault)
                    </p>
                  )}
                </div>
              </div>

              {status.isInsideRepo && status.activeClient === 'sqlite' && (
                <div className="p-3.5 rounded-lg bg-[#FFF9ED] border border-[#E7C686] text-xs text-[#5E4313] space-y-1">
                  <p className="font-semibold">
                    How uploaded images, files &amp; settings stay safe across GitHub imports:
                  </p>
                  <p>
                    All uploads are mirrored into the database binary vault (<code className="font-mono-tabular">uploaded_files</code>) and{' '}
                    <code className="font-mono-tabular">.gitignore</code> now excludes <code className="font-mono-tabular">uploads/*</code> and{' '}
                    <code className="font-mono-tabular">data/*</code>. For extra server-level isolation, set{' '}
                    <code className="font-mono-tabular">STORE_DATA_DIR</code> and <code className="font-mono-tabular">STORE_UPLOADS_DIR</code> outside
                    the Git folder (or connect MySQL / PostgreSQL below, which also mirrors every uploaded image &amp; file).
                  </p>
                </div>
              )}
            </>
          )
        )}
      </div>

      {/* 1B. Cross-Database Auto-Sync (MySQL <-> PostgreSQL <-> SQLite DatabaseLite) & Disaster Recovery */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#EFE6D8] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#7A241D]" />
              <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                Multi-Engine Auto-Sync (MySQL &harr; PostgreSQL &harr; SQLite DatabaseLite) &amp; Disaster Restore
              </h2>
            </div>
            <p className="text-xs text-[#6B5E52]">
              Automatically mirrors live writes from MySQL or PostgreSQL into built-in Node.js{' '}
              <strong>SQLite DatabaseLite (store.db)</strong> so your store survives database corruption or downtime.
              Supports <strong>MySQL 5.7 / 8.0 / 8.4 / 9.x (caching_sha2_password + allowPublicKeyRetrieval fixed)</strong>,{' '}
              <strong>MariaDB 10+</strong>, and <strong>PostgreSQL 12–17+</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleSaveReplicationConfig()}
            disabled={savingReplication}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#5E1A15] rounded-md cursor-pointer shrink-0"
          >
            <Check className="w-4 h-4" />
            <span>{savingReplication ? 'Saving DB Config...' : 'Save Multi-DB Sync Settings'}</span>
          </button>
        </div>

        {/* Auto-Sync Toggles */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] cursor-pointer">
            <input
              type="checkbox"
              checked={autoSyncMainToSqlite}
              onChange={(e) => setAutoSyncMainToSqlite(e.target.checked)}
              className="mt-0.5 accent-[#7A241D]"
            />
            <div>
              <span className="font-bold text-[#1F1A16] block">
                Auto-Sync Main DB &rarr; SQLite DatabaseLite
              </span>
              <span className="text-[11px] text-[#6B5E52]">
                Every change in MySQL/PostgreSQL auto-syncs into local Node SQLite WAL (store.db).
              </span>
            </div>
          </label>

          <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] cursor-pointer">
            <input
              type="checkbox"
              checked={autoMirrorBetweenEngines}
              onChange={(e) => setAutoMirrorBetweenEngines(e.target.checked)}
              className="mt-0.5 accent-[#7A241D]"
            />
            <div>
              <span className="font-bold text-[#1F1A16] block">
                Live Cross-Engine Mirroring (MySQL &harr; PG)
              </span>
              <span className="text-[11px] text-[#6B5E52]">
                Automatically pushes updates to both MySQL and PostgreSQL when enabled below.
              </span>
            </div>
          </label>

          <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] cursor-pointer">
            <input
              type="checkbox"
              checked={autoFailoverToSqlite}
              onChange={(e) => setAutoFailoverToSqlite(e.target.checked)}
              className="mt-0.5 accent-[#7A241D]"
            />
            <div>
              <span className="font-bold text-[#1F1A16] block">
                Corruption / Downtime Failover Guard
              </span>
              <span className="text-[11px] text-[#6B5E52]">
                Keeps storefront serving from SQLite DatabaseLite if external SQL crashes.
              </span>
            </div>
          </label>
        </div>

        {/* MySQL + PostgreSQL Target Connection Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          {/* MySQL Card */}
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D9C8] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#1F1A16]">
                  MySQL 5.7 – 9.x / MariaDB Target
                </h3>
                <p className="text-[11px] text-[#2E6F40]">
                  allowPublicKeyRetrieval + TLS auto-fallback enabled
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1F1A16] cursor-pointer">
                <input
                  type="checkbox"
                  checked={mysqlTarget.enabled}
                  onChange={(e) => setMysqlTarget((p) => ({...p, enabled: e.target.checked}))}
                  className="accent-[#7A241D]"
                />
                <span>Auto-Mirror</span>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-[10px] font-semibold uppercase text-[#6B5E52] mb-1">
                  Host
                </label>
                <input
                  type="text"
                  value={mysqlTarget.host}
                  onChange={(e) => setMysqlTarget((p) => ({...p, host: e.target.value}))}
                  placeholder="127.0.0.1"
                  className="w-full px-2.5 py-1.5 rounded border border-[#D5C6B2] bg-white font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase text-[#6B5E52] mb-1">
                  Port
                </label>
                <input
                  type="number"
                  value={mysqlTarget.port}
                  onChange={(e) =>
                    setMysqlTarget((p) => ({...p, port: Number(e.target.value) || 3306}))
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-[#D5C6B2] bg-white font-mono-tabular"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold uppercase text-[#6B5E52] mb-1">
                  Database Name
                </label>
                <input
                  type="text"
                  value={mysqlTarget.database}
                  onChange={(e) => setMysqlTarget((p) => ({...p, database: e.target.value}))}
                  placeholder="advitya_mysql"
                  className="w-full px-2.5 py-1.5 rounded border border-[#D5C6B2] bg-white font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase text-[#6B5E52] mb-1">
                  Username
                </label>
                <input
                  type="text"
                  value={mysqlTarget.user}
                  onChange={(e) => setMysqlTarget((p) => ({...p, user: e.target.value}))}
                  placeholder="root / db_user"
                  className="w-full px-2.5 py-1.5 rounded border border-[#D5C6B2] bg-white font-mono-tabular"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-end">
              <div>
                <label className="block text-[10px] font-semibold uppercase text-[#6B5E52] mb-1">
                  Password {mysqlTarget.hasPassword ? '(Saved on Server)' : ''}
                </label>
                <input
                  type="password"
                  value={mysqlTarget.password}
                  onChange={(e) => setMysqlTarget((p) => ({...p, password: e.target.value}))}
                  placeholder={mysqlTarget.hasPassword ? '•••••••• (saved)' : 'Enter MySQL password'}
                  className="w-full px-2.5 py-1.5 rounded border border-[#D5C6B2] bg-white"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mysqlTarget.ssl}
                    onChange={(e) => setMysqlTarget((p) => ({...p, ssl: e.target.checked}))}
                    className="accent-[#7A241D]"
                  />
                  <span>Require TLS/SSL</span>
                </label>
                <button
                  type="button"
                  disabled={testingEngine === 'mysql'}
                  onClick={() => void handleTestDbConnection('mysql')}
                  className="px-3 py-1.5 rounded border border-[#CDBEAA] bg-white hover:bg-[#F3ECE1] font-semibold text-[#1F1A16] cursor-pointer"
                >
                  {testingEngine === 'mysql' ? 'Testing...' : 'Test MySQL'}
                </button>
              </div>
            </div>
          </div>

          {/* PostgreSQL Card */}
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D9C8] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#1F1A16]">
                  PostgreSQL 12 – 17+ Target
                </h3>
                <p className="text-[11px] text-[#2E6F40]">
                  ACID mirror &amp; automatic pg_hba TLS retry
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1F1A16] cursor-pointer">
                <input
                  type="checkbox"
                  checked={postgresTarget.enabled}
                  onChange={(e) => setPostgresTarget((p) => ({...p, enabled: e.target.checked}))}
                  className="accent-[#7A241D]"
                />
                <span>Auto-Mirror</span>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-[10px] font-semibold uppercase text-[#6B5E52] mb-1">
                  Host
                </label>
                <input
                  type="text"
                  value={postgresTarget.host}
                  onChange={(e) => setPostgresTarget((p) => ({...p, host: e.target.value}))}
                  placeholder="127.0.0.1"
                  className="w-full px-2.5 py-1.5 rounded border border-[#D5C6B2] bg-white font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase text-[#6B5E52] mb-1">
                  Port
                </label>
                <input
                  type="number"
                  value={postgresTarget.port}
                  onChange={(e) =>
                    setPostgresTarget((p) => ({...p, port: Number(e.target.value) || 5432}))
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-[#D5C6B2] bg-white font-mono-tabular"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold uppercase text-[#6B5E52] mb-1">
                  Database Name
                </label>
                <input
                  type="text"
                  value={postgresTarget.database}
                  onChange={(e) => setPostgresTarget((p) => ({...p, database: e.target.value}))}
                  placeholder="advitya_postgres"
                  className="w-full px-2.5 py-1.5 rounded border border-[#D5C6B2] bg-white font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase text-[#6B5E52] mb-1">
                  Username
                </label>
                <input
                  type="text"
                  value={postgresTarget.user}
                  onChange={(e) => setPostgresTarget((p) => ({...p, user: e.target.value}))}
                  placeholder="postgres / pg_user"
                  className="w-full px-2.5 py-1.5 rounded border border-[#D5C6B2] bg-white font-mono-tabular"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-end">
              <div>
                <label className="block text-[10px] font-semibold uppercase text-[#6B5E52] mb-1">
                  Password {postgresTarget.hasPassword ? '(Saved on Server)' : ''}
                </label>
                <input
                  type="password"
                  value={postgresTarget.password}
                  onChange={(e) => setPostgresTarget((p) => ({...p, password: e.target.value}))}
                  placeholder={postgresTarget.hasPassword ? '•••••••• (saved)' : 'Enter PostgreSQL password'}
                  className="w-full px-2.5 py-1.5 rounded border border-[#D5C6B2] bg-white"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={postgresTarget.ssl}
                    onChange={(e) => setPostgresTarget((p) => ({...p, ssl: e.target.checked}))}
                    className="accent-[#7A241D]"
                  />
                  <span>Require TLS/SSL</span>
                </label>
                <button
                  type="button"
                  disabled={testingEngine === 'postgres'}
                  onClick={() => void handleTestDbConnection('postgres')}
                  className="px-3 py-1.5 rounded border border-[#CDBEAA] bg-white hover:bg-[#F3ECE1] font-semibold text-[#1F1A16] cursor-pointer"
                >
                  {testingEngine === 'postgres' ? 'Testing...' : 'Test Postgres'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* One-Click Sync + Single/All Database Restore Matrix */}
        <div className="p-4 rounded-xl bg-[#FDF9F1] border border-[#E4D9C8] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#1F1A16]">
                Cross-Engine Sync &amp; Single / All Database Recovery
              </h3>
              <p className="text-[11px] text-[#6B5E52]">
                Choose a clean source database (e.g. MySQL, PostgreSQL, or Node SQLite DatabaseLite) and restore a single DB or all databases together.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                disabled={runningCrossSync}
                onClick={() =>
                  void handleRunCrossSync('active_node', ['sqlite', 'mysql', 'postgres'])
                }
                className="px-3 py-1.5 rounded bg-[#2E6F40] hover:bg-[#235631] text-white font-semibold cursor-pointer"
              >
                Sync All Together (SQLite + MySQL + PG)
              </button>
              <button
                type="button"
                disabled={runningCrossSync}
                onClick={() =>
                  void handleRunCrossSync('sqlite', ['local_json', 'mysql', 'postgres'])
                }
                className="px-3 py-1.5 rounded border border-[#7A241D] bg-white hover:bg-[#FDF2F2] text-[#7A241D] font-semibold cursor-pointer"
              >
                Restore All from SQLite DatabaseLite
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center text-xs">
            <div className="md:col-span-4">
              <label className="block text-[10px] font-bold uppercase text-[#6B5E52] mb-1">
                1. Source Database (Read Clean Copy From)
              </label>
              <select
                value={syncSource}
                onChange={(e) =>
                  setSyncSource(e.target.value as 'active_node' | 'sqlite' | 'mysql' | 'postgres')
                }
                className="w-full px-3 py-2 rounded border border-[#CDBEAA] bg-white text-[#1F1A16] font-semibold"
              >
                <option value="active_node">Live Active Node Store</option>
                <option value="sqlite">SQLite DatabaseLite (store.db)</option>
                <option value="mysql">MySQL / MariaDB Server</option>
                <option value="postgres">PostgreSQL Server</option>
              </select>
            </div>

            <div className="md:col-span-5">
              <span className="block text-[10px] font-bold uppercase text-[#6B5E52] mb-1">
                2. Target Database(s) to Restore / Sync (Pick One or All)
              </span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    {id: 'sqlite', label: 'SQLite DatabaseLite'},
                    {id: 'local_json', label: 'Node JSON + CSV'},
                    {id: 'mysql', label: 'MySQL'},
                    {id: 'postgres', label: 'PostgreSQL'},
                  ] as const
                ).map((item) => {
                  const checked = syncTargets.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border cursor-pointer font-medium ${
                        checked
                          ? 'bg-[#7A241D] text-white border-[#7A241D]'
                          : 'bg-white text-[#1F1A16] border-[#CDBEAA]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCrossTarget(item.id)}
                        className="accent-white"
                      />
                      <span>{item.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-3 flex md:justify-end">
              <button
                type="button"
                disabled={runningCrossSync || syncTargets.length === 0}
                onClick={() => void handleRunCrossSync()}
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-[#7A241D] hover:bg-[#5E1A15] disabled:opacity-45 text-white font-semibold cursor-pointer"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${runningCrossSync ? 'animate-spin' : ''}`} />
                <span>
                  {runningCrossSync
                    ? 'Syncing...'
                    : `Restore / Sync (${syncTargets.length})`}
                </span>
              </button>
            </div>
          </div>

          {crossSyncResults.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
              {crossSyncResults.map((r) => (
                <div
                  key={r.target}
                  className={`p-2.5 rounded-lg border text-[11px] ${
                    r.ok
                      ? 'bg-[#EDF7F0] border-[#A7D7B5] text-[#1F4E2D]'
                      : 'bg-[#FDF2F2] border-[#E7B5B5] text-[#7A241D]'
                  }`}
                >
                  <p className="font-bold uppercase">
                    {r.target} · {r.ok ? 'OK' : 'Error'} ({r.latencyMs}ms)
                  </p>
                  <p className="mt-0.5 leading-snug">{r.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 2. Whole-Website JSON & CSV Backup Download + Interactive Selective Restore */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#7A241D]" />
              <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                Complete Whole-Store Backup &amp; Selective Restore (JSON &amp; CSV)
              </h2>
            </div>
            <p className="text-xs text-[#6B5E52]">
              Download your <strong>entire store as a single JSON or CSV file</strong> (Settings, 500 Themes &amp; Colors,
              Homepage CMS, Menus, Full Products, Pages, Coupons, Reviews, Orders &amp; Inquiries — excluding passwords).
              Uploading asks <strong>which exact parts</strong> you want to restore or restores everything together.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleDownloadBackup('json')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#1F1A16] bg-white border border-[#CDBEAA] hover:bg-[#FAF7F2] rounded-md cursor-pointer"
            >
              <FileJson className="w-4 h-4 text-[#7A241D]" />
              <span>Download Whole Store (.JSON)</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadBackup('csv')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#1F1A16] bg-white border border-[#CDBEAA] hover:bg-[#FAF7F2] rounded-md cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#2E6F40]" />
              <span>Download Whole Store (.CSV)</span>
            </button>
          </div>
        </div>

        {/* Upload Bar -> Triggers Interactive Section Inspection */}
        <div className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#1F1A16]">
              Import JSON or CSV Backup &amp; Choose What to Restore
            </p>
            <p className="text-[11px] text-[#6B5E52]">
              Step 1: Upload your <code className="font-mono-tabular">.json</code> or{' '}
              <code className="font-mono-tabular">.csv</code> file. Step 2: Pick only Settings, Theme, Products, Pages, or Whole Store together.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#FAF7F2] bg-[#1F1A16] hover:bg-[#342B24] rounded-md cursor-pointer shrink-0">
            <Upload className="w-3.5 h-3.5" />
            <span>{inspecting ? 'Inspecting Backup...' : 'Upload .JSON / .CSV to Inspect & Restore'}</span>
            <input
              type="file"
              accept=".json,.csv,application/json,text/csv"
              onChange={handleRestoreFileSelected}
              disabled={inspecting || restoring}
              className="hidden"
            />
          </label>
        </div>

        {/* Post-Import Live Comparison, Merge & Selective Restore Picker */}
        {pendingRestore && (() => {
          const diff = pendingRestore.diff;
          const missingKeys = getMissingDiffKeys(diff);
          const modifiedKeys = getModifiedDiffKeys(diff);
          const diffEntries = diff
            ? [
                ...diff.records
                  .filter((r) => r.status !== 'unchanged')
                  .map((r) => ({
                    itemKey: r.itemKey,
                    group: r.collection,
                    section: r.section,
                    label: r.label,
                    subtitle: r.subtitle,
                    isMissing: r.status === 'deleted_in_live',
                    liveSummary: r.liveSummary,
                    backupSummary: r.backupSummary,
                  })),
                ...diff.settings
                  .filter((s) => s.status !== 'unchanged')
                  .map((s) => ({
                    itemKey: s.itemKey,
                    group: 'setting',
                    section: s.section,
                    label: s.label,
                    subtitle: s.settingKey,
                    isMissing: s.status === 'missing_in_live',
                    liveSummary: s.liveSummary,
                    backupSummary: s.backupSummary,
                  })),
                ...diff.nestedItems
                  .filter((n) => n.status !== 'unchanged')
                  .map((n) => ({
                    itemKey: n.itemKey,
                    group: n.kind === 'category' ? 'category' : 'menu',
                    section: n.section,
                    label: n.label,
                    subtitle: n.id,
                    isMissing: n.status === 'deleted_in_live',
                    liveSummary: n.status === 'deleted_in_live' ? '(Deleted / Not in live DB)' : 'Different in live DB',
                    backupSummary: n.status === 'deleted_in_live' ? 'Available to restore' : 'Backup version available',
                  })),
              ]
            : [];
          const visibleDiffEntries = diffEntries.filter((e) => {
            if (restoreStrategy === 'restore_missing' && !e.isMissing) return false;
            if (diffFilterTab === 'deleted') return e.isMissing;
            if (diffFilterTab === 'modified') return !e.isMissing;
            return true;
          });
          const confirmDisabled =
            restoring ||
            (restoreStrategy === 'replace_full'
              ? selectedSections.length === 0
              : selectedDiffItemKeys.length === 0);

          return (
            <div className="border-2 border-[#7A241D] rounded-xl bg-[#FDFBF7] p-5 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4D9C8] pb-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <GitMerge className="w-4 h-4 text-[#7A241D]" />
                    <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
                      Live Database Comparison &amp; Restore Options
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-[#EFE6D8] text-[#7A241D] font-mono-tabular">
                      {pendingRestore.format}
                    </span>
                  </div>
                  <p className="text-xs text-[#6B5E52]">
                    Backup: <strong className="text-[#1F1A16]">{pendingRestore.filename}</strong>
                    {pendingRestore.summary.websiteName
                      ? ` · Store: "${pendingRestore.summary.websiteName}"`
                      : ''}
                    {pendingRestore.summary.exportedAt
                      ? ` · Exported: ${new Date(pendingRestore.summary.exportedAt).toLocaleString()}`
                      : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPendingRestore(null);
                    setSelectedSections([]);
                    setSelectedDiffItemKeys([]);
                  }}
                  aria-label="Cancel restore inspection"
                  className="p-1.5 rounded border border-[#E4D9C8] bg-white hover:bg-[#FAF7F2] text-[#6B5E52] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Comparison Summary Counters */}
              {diff && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 text-xs">
                  <div className="p-3 rounded-lg bg-[#EDF7F0] border border-[#A7D7B5]">
                    <p className="text-[10px] font-bold uppercase text-[#2E6F40]">Deleted / Missing in Live</p>
                    <p className="text-xl font-bold text-[#1F4E2D] font-mono-tabular mt-0.5">
                      {diff.totalDeletedInLive}
                    </p>
                    <p className="text-[10px] text-[#2E6F40]">Safe to recover without overwrites</p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#FFF9ED] border border-[#E7C686]">
                    <p className="text-[10px] font-bold uppercase text-[#8A5A00]">Different / Modified</p>
                    <p className="text-xl font-bold text-[#5E4313] font-mono-tabular mt-0.5">
                      {diff.totalModified}
                    </p>
                    <p className="text-[10px] text-[#8A5A00]">Compare before merging</p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#EEF5FC] border border-[#B8D4EE]">
                    <p className="text-[10px] font-bold uppercase text-[#1E5485]">Newer in Live Only</p>
                    <p className="text-xl font-bold text-[#153E63] font-mono-tabular mt-0.5">
                      {diff.totalLiveOnly}
                    </p>
                    <p className="text-[10px] text-[#1E5485]">Preserved in Merge / Missing mode</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white border border-[#E4D9C8]">
                    <p className="text-[10px] font-bold uppercase text-[#6B5E52]">Unchanged</p>
                    <p className="text-xl font-bold text-[#1F1A16] font-mono-tabular mt-0.5">
                      {diff.totalUnchanged}
                    </p>
                    <p className="text-[10px] text-[#6B5E52]">Already identical in live DB</p>
                  </div>
                </div>
              )}

              {/* Strategy Choice: Restore Missing Only vs Merge Differences vs Full Replace */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#1F1A16]">
                  How would you like to restore this backup into your live website?
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setRestoreStrategy('restore_missing');
                      setSelectedDiffItemKeys(missingKeys);
                      setDiffFilterTab('deleted');
                    }}
                    className={`text-left p-3.5 rounded-lg border-2 cursor-pointer transition-colors ${
                      restoreStrategy === 'restore_missing'
                        ? 'bg-[#EDF7F0] border-[#2E6F40]'
                        : 'bg-white border-[#E4D9C8] hover:border-[#2E6F40]/50'
                    }`}
                  >
                    <p className="font-bold text-[#1F1A16] flex items-center justify-between gap-2">
                      <span>Restore Deleted / Missing Only</span>
                      <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase rounded bg-[#2E6F40] text-white">
                        Safest
                      </span>
                    </p>
                    <p className="text-[11px] text-[#4A3F35] mt-1">
                      Only inserts records missing from your live website ({missingKeys.length} found). Existing live records and queries stay untouched.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRestoreStrategy('merge');
                      setSelectedDiffItemKeys([...missingKeys]);
                      setDiffFilterTab('all');
                    }}
                    className={`text-left p-3.5 rounded-lg border-2 cursor-pointer transition-colors ${
                      restoreStrategy === 'merge'
                        ? 'bg-[#FFF9ED] border-[#B58938]'
                        : 'bg-white border-[#E4D9C8] hover:border-[#B58938]/50'
                    }`}
                  >
                    <p className="font-bold text-[#1F1A16] flex items-center justify-between gap-2">
                      <span>Compare &amp; Merge Differences</span>
                      <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase rounded bg-[#B58938] text-white">
                        Smart Merge
                      </span>
                    </p>
                    <p className="text-[11px] text-[#4A3F35] mt-1">
                      Keeps all newer live records, restores selected deleted items, and merges only the modified items/settings you check below.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRestoreStrategy('replace_full')}
                    className={`text-left p-3.5 rounded-lg border-2 cursor-pointer transition-colors ${
                      restoreStrategy === 'replace_full'
                        ? 'bg-[#FDF2F2] border-[#7A241D]'
                        : 'bg-white border-[#E4D9C8] hover:border-[#7A241D]/50'
                    }`}
                  >
                    <p className="font-bold text-[#1F1A16] flex items-center justify-between gap-2">
                      <span>Restore Complete Database</span>
                      <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase rounded bg-[#7A241D] text-white">
                        Overwrite
                      </span>
                    </p>
                    <p className="text-[11px] text-[#4A3F35] mt-1">
                      Replaces the entire selected section(s) from this backup file. Use only if you want a full rollback.
                    </p>
                  </button>
                </div>
              </div>

              {/* Diff Record & Setting Picker for Restore Deleted / Merge Modes */}
              {restoreStrategy !== 'replace_full' ? (
                <div className="bg-white border border-[#E4D9C8] rounded-lg overflow-hidden">
                  <div className="px-3.5 py-2.5 bg-[#FAF7F2] border-b border-[#E4D9C8] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {restoreStrategy === 'merge' && (
                        <>
                          <button
                            type="button"
                            onClick={() => setDiffFilterTab('all')}
                            className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                              diffFilterTab === 'all'
                                ? 'bg-[#1F1A16] text-white'
                                : 'bg-white border border-[#E4D9C8] text-[#4A3F35]'
                            }`}
                          >
                            All Differences ({diffEntries.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setDiffFilterTab('deleted')}
                            className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                              diffFilterTab === 'deleted'
                                ? 'bg-[#2E6F40] text-white'
                                : 'bg-white border border-[#E4D9C8] text-[#2E6F40]'
                            }`}
                          >
                            Deleted / Missing ({missingKeys.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setDiffFilterTab('modified')}
                            className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                              diffFilterTab === 'modified'
                                ? 'bg-[#B58938] text-white'
                                : 'bg-white border border-[#E4D9C8] text-[#8A5A00]'
                            }`}
                          >
                            Modified ({modifiedKeys.length})
                          </button>
                        </>
                      )}
                      {restoreStrategy === 'restore_missing' && (
                        <span className="font-semibold text-[#2E6F40]">
                          Deleted / Missing records ready to recover ({missingKeys.length})
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {missingKeys.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedDiffItemKeys((prev) =>
                              Array.from(new Set([...prev, ...missingKeys])),
                            )
                          }
                          className="px-2 py-1 text-[11px] font-semibold rounded border border-[#A7D7B5] bg-[#EDF7F0] text-[#1F4E2D] cursor-pointer"
                        >
                          Select All Deleted ({missingKeys.length})
                        </button>
                      )}
                      {restoreStrategy === 'merge' && modifiedKeys.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedDiffItemKeys((prev) =>
                              Array.from(new Set([...prev, ...modifiedKeys])),
                            )
                          }
                          className="px-2 py-1 text-[11px] font-semibold rounded border border-[#E7C686] bg-[#FFF9ED] text-[#5E4313] cursor-pointer"
                        >
                          Select All Modified ({modifiedKeys.length})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedDiffItemKeys([])}
                        className="px-2 py-1 text-[11px] font-semibold rounded border border-[#E4D9C8] bg-white text-[#6B5E52] cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  {visibleDiffEntries.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#6B5E52]">
                      {diff && !diff.hasDifferences
                        ? 'Your live database is already completely up to date with this backup — no deleted or modified records found.'
                        : restoreStrategy === 'restore_missing'
                          ? 'No deleted/missing records found compared to this backup. Switch to "Compare & Merge Differences" to inspect modified items.'
                          : 'No items match the selected filter.'}
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#F3ECE1]">
                      {visibleDiffEntries.map((entry) => {
                        const checked = selectedDiffItemKeys.includes(entry.itemKey);
                        return (
                          <label
                            key={entry.itemKey}
                            className={`flex items-start gap-3 px-3.5 py-2.5 text-xs cursor-pointer hover:bg-[#FAF7F2] ${
                              checked ? 'bg-[#FDFBF7]' : 'bg-white'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={restoring}
                              onChange={() => toggleDiffItemKey(entry.itemKey)}
                              className="mt-1 accent-[#7A241D] shrink-0"
                            />
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`px-1.5 py-0.5 text-[9px] font-bold uppercase rounded ${
                                    entry.isMissing
                                      ? 'bg-[#EDF7F0] text-[#2E6F40] border border-[#A7D7B5]'
                                      : 'bg-[#FFF9ED] text-[#8A5A00] border border-[#E7C686]'
                                  }`}
                                >
                                  {entry.isMissing ? 'Deleted / Missing' : 'Modified'}
                                </span>
                                <span className="px-1.5 py-0.5 text-[9px] font-semibold uppercase rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[#5D4B3B]">
                                  {entry.group}
                                </span>
                                <span className="font-bold text-[#1F1A16] truncate">
                                  {entry.label}
                                </span>
                                {entry.subtitle && (
                                  <span className="text-[11px] text-[#6B5E52] truncate">
                                    ({entry.subtitle})
                                  </span>
                                )}
                              </div>
                              {!entry.isMissing && (entry.liveSummary || entry.backupSummary) && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 pt-1 text-[10px] font-mono-tabular">
                                  <div className="px-2 py-1 rounded bg-[#EEF5FC] text-[#153E63] truncate" title={entry.liveSummary}>
                                    <strong>Live:</strong> {entry.liveSummary || '—'}
                                  </div>
                                  <div className="px-2 py-1 rounded bg-[#FFF9ED] text-[#5E4313] truncate" title={entry.backupSummary}>
                                    <strong>Backup:</strong> {entry.backupSummary || '—'}
                                  </div>
                                </div>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Quick Presets for Complete Section Replace */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setSelectedSections(pendingRestore.summary.availableSections)}
                      className="px-3 py-1.5 rounded border border-[#7A241D] bg-[#7A241D] text-white font-semibold cursor-pointer"
                    >
                      Restore Whole Website Together ({pendingRestore.summary.availableSections.length} Parts)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedSections(
                          pendingRestore.summary.availableSections.filter((s) =>
                            ['settings_core', 'theme_design', 'homepage_cms', 'navigation_menu'].includes(s),
                          ),
                        )
                      }
                      className="px-3 py-1.5 rounded border border-[#CDBEAA] bg-white hover:bg-[#F3ECE1] text-[#1F1A16] font-semibold cursor-pointer"
                    >
                      Settings + Theme + CMS Only
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedSections(
                          pendingRestore.summary.availableSections.filter((s) => s === 'theme_design'),
                        )
                      }
                      className="px-3 py-1.5 rounded border border-[#CDBEAA] bg-white hover:bg-[#F3ECE1] text-[#1F1A16] font-semibold cursor-pointer"
                    >
                      Only Theme &amp; Colors
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedSections(
                          pendingRestore.summary.availableSections.filter((s) => s === 'products'),
                        )
                      }
                      className="px-3 py-1.5 rounded border border-[#CDBEAA] bg-white hover:bg-[#F3ECE1] text-[#1F1A16] font-semibold cursor-pointer"
                    >
                      Only Products
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedSections(
                          pendingRestore.summary.availableSections.filter((s) => s === 'pages'),
                        )
                      }
                      className="px-3 py-1.5 rounded border border-[#CDBEAA] bg-white hover:bg-[#F3ECE1] text-[#1F1A16] font-semibold cursor-pointer"
                    >
                      Only Pages
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedSections([])}
                      className="px-2.5 py-1.5 rounded border border-[#E4D9C8] bg-white text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer ml-auto"
                    >
                      Clear All
                    </button>
                  </div>

                  {/* Individual Granular Section Checkboxes */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {RESTORE_SECTION_META.map((sec) => {
                      const available = pendingRestore.summary.availableSections.includes(sec.key);
                      const checked = selectedSections.includes(sec.key);
                      return (
                        <label
                          key={sec.key}
                          className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
                            !available
                              ? 'opacity-45 bg-[#F7F4EF] border-[#E4D9C8] cursor-not-allowed'
                              : checked
                                ? 'bg-white border-[#7A241D] cursor-pointer shadow-2xs'
                                : 'bg-white border-[#E4D9C8] hover:border-[#B58938] cursor-pointer'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={!available || restoring}
                            checked={checked}
                            onChange={() => toggleSectionSelection(sec.key)}
                            className="mt-0.5 accent-[#7A241D]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#1F1A16]">{sec.title}</span>
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[#7A241D] shrink-0 font-mono-tabular">
                                {available
                                  ? sec.getCountLabel(pendingRestore.summary.counts)
                                  : 'Not in file'}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#6B5E52] mt-0.5">{sec.description}</p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E4D9C8]">
                <p className="text-[11px] text-[#5D4B3B]">
                  An automatic <code className="font-mono-tabular">pre-restore</code> safety backup will be created first.{' '}
                  {restoreStrategy === 'restore_missing'
                    ? `Only ${selectedDiffItemKeys.length} deleted/missing item(s) will be added — zero existing live data modified.`
                    : restoreStrategy === 'merge'
                      ? `${selectedDiffItemKeys.length} selected item(s) will be merged — ${diff?.totalLiveOnly || 0} live-only record(s) stay untouched.`
                      : `${selectedSections.length} selected section(s) will be completely overwritten by this backup.`}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPendingRestore(null);
                      setSelectedSections([]);
                      setSelectedDiffItemKeys([]);
                    }}
                    className="px-3.5 py-2 text-xs font-semibold rounded border border-[#CDBEAA] bg-white hover:bg-[#FAF7F2] text-[#1F1A16] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={confirmDisabled}
                    onClick={() => void handleConfirmSelectiveRestore()}
                    className={`inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded disabled:opacity-45 text-white cursor-pointer ${
                      restoreStrategy === 'replace_full'
                        ? 'bg-[#7A241D] hover:bg-[#621B15]'
                        : 'bg-[#2E6F40] hover:bg-[#235631]'
                    }`}
                  >
                    {restoreStrategy === 'merge' ? (
                      <GitMerge className="w-3.5 h-3.5" />
                    ) : (
                      <RotateCcw className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {restoring
                        ? 'Applying Changes...'
                        : restoreStrategy === 'restore_missing'
                          ? `Restore ${selectedDiffItemKeys.length} Deleted Item(s)`
                          : restoreStrategy === 'merge'
                            ? `Merge ${selectedDiffItemKeys.length} Selected Item(s)`
                            : `Replace ${selectedSections.length} Complete Section(s)`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Recent Backup History */}
        {status && status.backups.length > 0 && (
          <div className="border border-[#E4D9C8] rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-[#FAF7F2] border-b border-[#E4D9C8] text-xs font-semibold text-[#6B5E52] flex items-center justify-between">
              <span>Saved Auto-Backups ({status.backups.length})</span>
              <span className="font-mono-tabular text-[11px]">{status.dataDir}/backups</span>
            </div>
            <div className="max-h-56 overflow-y-auto divide-y divide-[#F3ECE1]">
              {status.backups.map((b) => (
                <div
                  key={b.filename}
                  className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs hover:bg-[#FAF7F2]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular font-semibold text-[#1F1A16] truncate">
                        {b.filename}
                      </span>
                      <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase rounded bg-[#EFE6D8] text-[#5D4B3B]">
                        {b.reason}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B5E52]">
                      {b.sizeKb} KB · {new Date(b.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={inspecting || restoring}
                      onClick={() => void handleInspectSavedBackup(b)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold border border-[#7A241D]/40 text-[#7A241D] rounded bg-white hover:bg-[#FDF2F2] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Compare &amp; Restore</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDownloadBackup(b.format, b.filename)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold border border-[#CDBEAA] rounded bg-white hover:bg-[#F3ECE1] cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Multi-Panel Hosting Procedures (cPanel, DirectAdmin, CWP7, aaPanel, Docker, Plesk/VPS, PaaS) & Storage Guide */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5 text-xs text-[#4A3F35]">
        <div className="flex items-center gap-2 border-b border-[#EFE6D8] pb-3">
          <HardDrive className="w-5 h-5 text-[#7A241D]" />
          <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
            All Hosting Setup Procedures (cPanel, DirectAdmin, CWP7, aaPanel, Docker), Database Compatibility &amp; Storage (MB)
          </h2>
        </div>

        {/* Hosting Panel Selector Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {HOSTING_PROCEDURES.map((panel) => {
            const active = activeHostingTab === panel.id;
            return (
              <button
                key={panel.id}
                type="button"
                onClick={() => setActiveHostingTab(panel.id)}
                className={`px-3 py-1.5 rounded-md font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#7A241D] text-white border-[#7A241D]'
                    : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8] hover:border-[#7A241D]'
                }`}
              >
                {panel.tabLabel}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Active Panel Procedure + Copyable Config */}
          <div className="lg:col-span-7 space-y-3 p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8]">
            <div>
              <h3 className="text-sm font-bold text-[#1F1A16]">{activeHostingGuide.title}</h3>
              <p className="text-[11px] font-semibold text-[#2E6F40] mt-0.5">
                Database Compatibility: {activeHostingGuide.supportedDbs}
              </p>
            </div>
            <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
              {activeHostingGuide.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>

            <div className="pt-2 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#1F1A16]">
                  {activeHostingGuide.snippetLabel}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(activeHostingGuide.snippet);
                    setCopiedSnippetId(activeHostingGuide.id);
                    setTimeout(() => setCopiedSnippetId(null), 1800);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#CDBEAA] bg-white hover:bg-[#F3ECE1] text-[11px] font-semibold cursor-pointer"
                >
                  {copiedSnippetId === activeHostingGuide.id ? (
                    <>
                      <Check className="w-3 h-3 text-[#2E6F40]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy Config</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3 rounded bg-[#1F1A16] text-[#F3ECE1] font-mono-tabular text-[11px] overflow-x-auto leading-relaxed">
                <code>{activeHostingGuide.snippet}</code>
              </pre>
            </div>
          </div>

          {/* Storage MB & Cloud SQL Cost Note */}
          <div className="lg:col-span-5 space-y-3">
            <div className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2">
              <h3 className="text-sm font-bold text-[#1F1A16]">
                Database Storage &amp; Hosting Space Required (MB)
              </h3>
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="border-b border-[#D5C6B2] text-[#6B5E52]">
                    <th className="py-1.5 pr-2">Store Stage</th>
                    <th className="py-1.5 pr-2">DB Size</th>
                    <th className="py-1.5">Recommended Quota</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE6D8]">
                  <tr>
                    <td className="py-1.5 pr-2 font-medium">Base Schema, CMS &amp; Seed Store</td>
                    <td className="py-1.5 pr-2 font-mono-tabular">3 – 6 MB</td>
                    <td className="py-1.5 font-mono-tabular">100 MB min</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 font-medium">Small Store (100–500 Products + Orders)</td>
                    <td className="py-1.5 pr-2 font-mono-tabular">8 – 25 MB</td>
                    <td className="py-1.5 font-mono-tabular">250 MB DB</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 font-medium">Medium Store (500–2,000 Products + Logs)</td>
                    <td className="py-1.5 pr-2 font-mono-tabular">25 – 80 MB</td>
                    <td className="py-1.5 font-mono-tabular">500 MB – 1 GB DB</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 font-medium">Uploads + Rolling Backups (Disk)</td>
                    <td className="py-1.5 pr-2 font-mono-tabular">100 – 500 MB</td>
                    <td className="py-1.5 font-mono-tabular">1 GB – 2 GB Disk</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="p-3.5 rounded-lg bg-[#EDF7F0] border border-[#A7D7B5] text-[#1F4E2D] text-[11px] leading-relaxed">
              <strong>Zero Cloud SQL Billing:</strong> Google Cloud SQL is <strong>not</strong> required.
              Deploy on any cPanel, DirectAdmin, CWP7, aaPanel, Docker, Plesk, or VPS server using your included{' '}
              <strong>MySQL 8 / MariaDB 10.4+, PostgreSQL 14–16+, or built-in SQLite WAL</strong> with zero hourly cloud DB fees.
            </div>

            <div className="p-3.5 rounded-lg bg-[#FFF9ED] border border-[#E7C686] text-[#5E4313] text-[11px] leading-relaxed">
              <strong>GitHub Pull Safety Rule:</strong> Always store <code className="font-mono-tabular">STORE_DATA_DIR</code> outside
              your Git clone path (or use Docker named volumes / MySQL / PostgreSQL), and click{' '}
              <strong>Auto-Backup &amp; Safe Upgrade / Sync DB</strong> after pulling updates.
            </div>
          </div>
        </div>

        {/* Supported Database Servers */}
        {status?.supportedServers && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {status.supportedServers.map((srv) => (
              <div
                key={srv.id}
                className="p-3.5 rounded-lg border border-[#E4D9C8] bg-[#FAF7F2] space-y-1"
              >
                <p className="text-xs font-bold text-[#1F1A16]">{srv.name}</p>
                <p className="text-[11px] font-mono-tabular text-[#7A241D]">
                  {srv.envClient} · Port: {srv.defaultPort}
                </p>
                <p className="text-[11px] text-[#6B5E52]">{srv.notes}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
