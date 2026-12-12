import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  HardDrive,
  RefreshCw,
  Server,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {useCallback, useEffect, useState, type ChangeEvent} from 'react';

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
  backups: BackupFileEntry[];
  supportedServers: SupportedDbServer[];
}

interface DatabaseSyncAndBackupPanelProps {
  token: string;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
  onDataRestored?: () => void;
}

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
  const [restoreMode, setRestoreMode] = useState<'settings_only' | 'full'>('settings_only');
  const [restoring, setRestoring] = useState(false);

  const loadDbStatus = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/database/status', {
        headers: {Authorization: `Bearer ${token}`},
      });
      if (res.ok) {
        setStatus((await res.json()) as DatabaseStatusPayload);
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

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
      a.download = specificFile || `latest_settings_backup.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onFeedback(`Downloaded ${specificFile || `latest_settings_backup.${format}`}.`);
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

  async function handleTestDbConnection() {
    setTestingConn(true);
    onError('');
    try {
      const res = await fetch('/api/admin/database/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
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
    }
  }

  async function handleRestoreFileSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setRestoring(true);
    onError('');
    try {
      const content = await file.text();
      const format: 'json' | 'csv' = file.name.toLowerCase().endsWith('.csv') ? 'csv' : 'json';
      const res = await fetch('/api/admin/backup/restore', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          format,
          content,
          mode: format === 'csv' ? 'settings_only' : restoreMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Could not restore backup.');
        return;
      }
      if (data.status) setStatus(data.status as DatabaseStatusPayload);
      else await loadDbStatus();
      onFeedback(
        `Pre-restore safety backup (${data.safetyBackup?.jsonFile}) created! Restored ${data.restoredKeysCount} settings (${data.websiteName}).`,
      );
      onDataRestored?.();
    } catch {
      onError('Failed to read or upload backup file.');
    } finally {
      setRestoring(false);
    }
  }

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
              Designed for <strong>DirectAdmin Node.js</strong>, VPS, and cPanel/PHP hosting — zero
              Google Cloud SQL billing required. Always creates a readable safety backup before
              upgrading tables or syncing GitHub feature changes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleTestDbConnection}
              disabled={testingConn}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#1F1A16] bg-[#FAF7F2] border border-[#CDBEAA] hover:bg-[#F3ECE1] rounded-md cursor-pointer"
            >
              <Server className="w-4 h-4 text-[#7A241D]" />
              <span>{testingConn ? 'Testing...' : 'Test DB Connection'}</span>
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
                      ? 'SQLite 3 WAL (Built-in)'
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
                    Schema &amp; Safe Sync
                  </p>
                  <p className="text-sm font-bold text-[#1F1A16] mt-1 font-mono-tabular">
                    {status.savedSchemaVersion || status.schemaVersion}
                  </p>
                  <p className="text-[11px] text-[#6B5E52] mt-0.5">
                    {status.lastUpgradeAt
                      ? `Synced ${new Date(status.lastUpgradeAt).toLocaleString()}`
                      : 'Ready for sync'}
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
                      ? 'Protected (External SQL Server)'
                      : status.isInsideRepo
                        ? 'Local Repo Folder (Use STORE_DATA_DIR)'
                        : 'Protected (External Data Dir)'}
                  </p>
                  <p className="text-[10px] text-[#4A3F35] mt-0.5 font-mono-tabular truncate">
                    {status.dataDir}
                  </p>
                </div>
              </div>

              {status.isInsideRepo && status.activeClient === 'sqlite' && (
                <div className="p-3.5 rounded-lg bg-[#FFF9ED] border border-[#E7C686] text-xs text-[#5E4313] space-y-1">
                  <p className="font-semibold">
                    Why did a GitHub import revert Website Name or settings earlier?
                  </p>
                  <p>
                    Right now <code className="font-mono-tabular">data/store.json</code> sits inside
                    the repository directory (<code className="font-mono-tabular">{status.dataDir}</code>).
                    If GitHub import overwrites project files, it replaces <code className="font-mono-tabular">./data/</code> unless you either:
                    (1) set <code className="font-mono-tabular">STORE_DATA_DIR=/home/user/advitya-data</code> outside the Git folder on DirectAdmin, OR
                    (2) set <code className="font-mono-tabular">DB_CLIENT=mysql</code> (or <code className="font-mono-tabular">postgres</code>) in <code className="font-mono-tabular">.env</code>.
                    SQLite WAL + readable auto-backups also auto-recover if <code className="font-mono-tabular">store.json</code> is wiped while <code className="font-mono-tabular">store.db</code> remains.
                  </p>
                </div>
              )}
            </>
          )
        )}
      </div>

      {/* 2. Readable Last Changes Backup (JSON + CSV) & Restore */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#7A241D]" />
              <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                Readable Last Changes Backup &amp; Restore (JSON &amp; CSV)
              </h2>
            </div>
            <p className="text-xs text-[#6B5E52]">
              Every save automatically updates readable <code className="font-mono-tabular">latest_settings_backup.json</code> &amp;{' '}
              <code className="font-mono-tabular">latest_settings_backup.csv</code> (Website Name, Tagline, Logo, Theme Colors,
              Footer, Menu, Products, Currency, Shipping &amp; Email settings — excluding secret passwords).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleDownloadBackup('json')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#1F1A16] bg-white border border-[#CDBEAA] hover:bg-[#FAF7F2] rounded-md cursor-pointer"
            >
              <FileJson className="w-4 h-4 text-[#7A241D]" />
              <span>Download Latest JSON</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadBackup('csv')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#1F1A16] bg-white border border-[#CDBEAA] hover:bg-[#FAF7F2] rounded-md cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#2E6F40]" />
              <span>Download Readable CSV</span>
            </button>
          </div>
        </div>

        {/* Upload / Restore Bar */}
        <div className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#1F1A16]">
              Restore from Downloaded JSON or CSV Backup
            </p>
            <p className="text-[11px] text-[#6B5E52]">
              Creates an automatic <code className="font-mono-tabular">pre-restore</code> backup first before applying changes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={restoreMode}
              onChange={(e) => setRestoreMode(e.target.value as 'settings_only' | 'full')}
              className="px-3 py-2 text-xs bg-white border border-[#CDBEAA] rounded-md text-[#1F1A16]"
            >
              <option value="settings_only">Restore Settings, Website Name, Theme &amp; CMS</option>
              <option value="full">Full JSON Restore (Settings + Products + Pages + Orders)</option>
            </select>
            <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#1F1A16] hover:bg-[#342B24] rounded-md cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{restoring ? 'Restoring...' : 'Upload .JSON / .CSV to Restore'}</span>
              <input
                type="file"
                accept=".json,.csv,application/json,text/csv"
                onChange={handleRestoreFileSelected}
                disabled={restoring}
                className="hidden"
              />
            </label>
          </div>
        </div>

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
                  <button
                    type="button"
                    onClick={() => void handleDownloadBackup(b.format, b.filename)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold border border-[#CDBEAA] rounded bg-white hover:bg-[#F3ECE1] shrink-0 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. DirectAdmin Node.js + Supported Database Servers + Storage (MB) Guide */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5 text-xs text-[#4A3F35]">
        <div className="flex items-center gap-2 border-b border-[#EFE6D8] pb-3">
          <HardDrive className="w-5 h-5 text-[#7A241D]" />
          <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
            DirectAdmin Node.js Setup, Supported Database Servers &amp; Storage (MB) Requirements
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-2.5 p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8]">
            <h3 className="text-sm font-bold text-[#1F1A16]">
              Procedure: Connect DirectAdmin Node.js App with MySQL / PostgreSQL (No Cloud Billing)
            </h3>
            <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
              <li>
                In DirectAdmin, open <strong>Account Manager → Databases</strong> and create a database
                (e.g. <code className="font-mono-tabular">user_advitya</code>) + user/password.
              </li>
              <li>
                Create an external persistent folder outside your Git repo (for uploads/WAL/backups):
                <code className="font-mono-tabular block bg-white px-2 py-1 mt-1 rounded border border-[#E4D9C8]">
                  STORE_DATA_DIR=/home/youruser/advitya-persistent-data
                </code>
              </li>
              <li>
                In DirectAdmin <strong>Setup Node.js App</strong> (or <code className="font-mono-tabular">.env</code>),
                set <code className="font-mono-tabular">DB_CLIENT=mysql</code> (or <code className="font-mono-tabular">postgres</code>),{' '}
                <code className="font-mono-tabular">DB_HOST=127.0.0.1</code>,{' '}
                <code className="font-mono-tabular">DB_PORT=3306</code> (or <code className="font-mono-tabular">5432</code>),{' '}
                <code className="font-mono-tabular">DB_NAME</code>, <code className="font-mono-tabular">DB_USER</code>, and{' '}
                <code className="font-mono-tabular">DB_PASS</code>.
              </li>
              <li>
                Run <code className="font-mono-tabular">npm install &amp;&amp; npm run build</code> and start with{' '}
                <code className="font-mono-tabular">server.ts</code> (Port <code className="font-mono-tabular">3000</code>).
              </li>
              <li>
                After any future <strong>GitHub code pull</strong>, click{' '}
                <strong>Auto-Backup &amp; Safe Upgrade / Sync DB</strong> above — the app snapshots your live site to JSON/CSV first, updates tables safely, and keeps all settings intact.
              </li>
            </ol>
          </div>

          <div className="space-y-3">
            <div className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2">
              <h3 className="text-sm font-bold text-[#1F1A16]">
                Database Storage &amp; Hosting Space Required (MB)
              </h3>
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="border-b border-[#D5C6B2] text-[#6B5E52]">
                    <th className="py-1.5 pr-2">Store Stage</th>
                    <th className="py-1.5 pr-2">Database Size</th>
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
                    <td className="py-1.5 pr-2 font-medium">Uploads + Rolling Auto-Backups (Disk)</td>
                    <td className="py-1.5 pr-2 font-mono-tabular">100 – 500 MB</td>
                    <td className="py-1.5 font-mono-tabular">1 GB – 2 GB Disk</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="p-3.5 rounded-lg bg-[#EDF7F0] border border-[#A7D7B5] text-[#1F4E2D] text-[11px] leading-relaxed">
              <strong>Google Cloud SQL Billing Note:</strong> Google Cloud SQL is <strong>not</strong> enabled
              here because Cloud SQL charges hourly/monthly when running. DirectAdmin Node.js uses your
              included <strong>MySQL / MariaDB / PostgreSQL</strong> or built-in <strong>SQLite WAL</strong> at zero extra cloud cost.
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
