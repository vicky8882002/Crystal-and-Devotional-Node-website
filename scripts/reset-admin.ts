import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import {
  resolveStoreDataDir,
  writeLatestReadableBackups,
} from '../server/dbSyncAndBackup.ts';
import type {ExtendedStoreDatabase} from '../server/extendedRoutes.ts';
import {initSqliteDatabase, syncDatabaseToSqlite} from '../server/sqliteStore.ts';

const DEFAULT_DEMO_ADMIN_EMAIL = 'demo@demo.com';

interface StoredAdminCredential {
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
}

interface StoredAdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  salt: string;
  hash: string;
  totpEnabled?: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

function hashPassword(password: string): {salt: string; hash: string} {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return {salt, hash};
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function parseArgs(argv: string[]): {
  email?: string;
  password?: string;
  name?: string;
  disable2fa: boolean;
  list: boolean;
  resetToDemo: boolean;
  help: boolean;
} {
  const result: ReturnType<typeof parseArgs> = {
    disable2fa: false,
    list: false,
    resetToDemo: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') result.help = true;
    else if (arg === '--list') result.list = true;
    else if (arg === '--disable-2fa') result.disable2fa = true;
    else if (arg === '--reset-to-demo') result.resetToDemo = true;
    else if (arg === '--email' && argv[i + 1]) result.email = argv[++i];
    else if (arg.startsWith('--email=')) result.email = arg.slice('--email='.length);
    else if (arg === '--password' && argv[i + 1]) result.password = argv[++i];
    else if (arg.startsWith('--password=')) result.password = arg.slice('--password='.length);
    else if (arg === '--name' && argv[i + 1]) result.name = argv[++i];
    else if (arg.startsWith('--name=')) result.name = arg.slice('--name='.length);
  }
  return result;
}

function askQuestion(rl: readline.Interface, prompt: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => resolve(answer));
  });
}

function askHidden(prompt: string): Promise<string> {
  if (!process.stdin.isTTY) {
    const rl = readline.createInterface({input: process.stdin, output: process.stdout});
    return new Promise((resolve) => {
      rl.question(prompt, (answer) => {
        rl.close();
        resolve(answer);
      });
    });
  }
  return new Promise((resolve) => {
    process.stdout.write(prompt);
    const stdin = process.stdin;
    const prevRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const onData = (ch: string) => {
      if (ch === '\r' || ch === '\n' || ch === '\u0004') {
        stdin.setRawMode(Boolean(prevRaw));
        stdin.removeListener('data', onData);
        stdin.pause();
        process.stdout.write('\n');
        resolve(value);
      } else if (ch === '\u0003') {
        stdin.setRawMode(Boolean(prevRaw));
        stdin.removeListener('data', onData);
        process.stdout.write('\nCancelled.\n');
        process.exit(1);
      } else if (ch === '\u007f' || ch === '\b') {
        if (value.length > 0) {
          value = value.slice(0, -1);
        }
      } else {
        value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

function printHelp(): void {
  console.log(`
Admin Credential Recovery CLI
-----------------------------
Use this tool when you forget the Admin email or password and have no email access.

Interactive mode:
  npm run admin:reset

Command-line flags:
  npm run admin:reset -- --email admin@yourdomain.com --password "YourStrongPassword"
  npm run admin:reset -- --email admin@yourdomain.com --password "NewPassword" --name "Owner" --disable-2fa
  npm run admin:reset -- --list
  npm run admin:reset -- --reset-to-demo

Options:
  --email <email>       New Super Admin email ID (cannot be demo@demo.com)
  --password <pass>     New Super Admin password (minimum 8 characters)
  --name <name>         Display name for Super Admin (optional)
  --disable-2fa         Disable Authenticator App 2FA if you lost your device
  --list                List current admin accounts (emails and roles only)
  --reset-to-demo       Re-enable first-login demo@demo.com / demo onboarding
  --help, -h            Show this help message
`);
}

function saveStoreSafely(
  dataDir: string,
  storeFile: string,
  rawDb: Record<string, unknown>,
): void {
  fs.mkdirSync(dataDir, {recursive: true});
  const tmpFile = `${storeFile}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(rawDb, null, 2), 'utf8');
  fs.renameSync(tmpFile, storeFile);

  const dbTyped = rawDb as unknown as ExtendedStoreDatabase;
  try {
    if (Array.isArray(dbTyped.products) && Array.isArray(dbTyped.orders) && dbTyped.settings) {
      initSqliteDatabase(dataDir);
      syncDatabaseToSqlite(dataDir, {
        products: dbTyped.products,
        orders: dbTyped.orders,
        reviews: Array.isArray(dbTyped.reviews) ? dbTyped.reviews : [],
        coupons: Array.isArray(dbTyped.coupons) ? dbTyped.coupons : [],
        pages: Array.isArray(dbTyped.pages) ? dbTyped.pages : [],
        adminUsers: Array.isArray(dbTyped.adminUsers) ? dbTyped.adminUsers : [],
        customers: Array.isArray(dbTyped.customers) ? dbTyped.customers : [],
        webhooks: Array.isArray(dbTyped.webhooks) ? dbTyped.webhooks : [],
        shippingZones: Array.isArray(dbTyped.settings.shippingZones)
          ? dbTyped.settings.shippingZones
          : [],
        settings: dbTyped.settings,
      });
      writeLatestReadableBackups(dataDir, dbTyped);
    }
  } catch (err) {
    console.warn(
      'Note: store.json updated, SQLite/backup mirror skipped:',
      err instanceof Error ? err.message : String(err),
    );
  }
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  const rootDir = process.cwd();
  const {dataDir} = resolveStoreDataDir(rootDir);
  const storeFile = path.resolve(dataDir, 'store.json');

  if (!fs.existsSync(storeFile)) {
    console.error(`Error: Store database file not found at ${storeFile}`);
    console.error('Start the server once first, or set STORE_DATA_DIR to your data directory.');
    process.exit(1);
  }

  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPass) {
    console.warn(
      '\nWARNING: ADMIN_PASSCODE is currently set in your environment (.env or host Secrets).',
    );
    console.warn(
      'While ADMIN_PASSCODE is set, it overrides the database password on login.',
    );
    console.warn(
      'Update or remove ADMIN_PASSCODE in your environment after running this command.\n',
    );
  }

  const rawText = fs.readFileSync(storeFile, 'utf8');
  const rawDb = JSON.parse(rawText) as Record<string, unknown>;
  const currentCred = (rawDb.adminCredential as StoredAdminCredential | null) || null;
  const adminUsers = Array.isArray(rawDb.adminUsers)
    ? (rawDb.adminUsers as StoredAdminUser[])
    : [];

  if (args.list) {
    console.log(`\nStore Data Dir: ${dataDir}`);
    console.log('Primary Super Admin:');
    if (currentCred) {
      console.log(
        `  - Email: ${currentCred.email || '(none)'} | Name: ${currentCred.name || 'Super Admin'} | Demo: ${currentCred.isDemo ? 'YES' : 'NO'} | 2FA: ${currentCred.totpEnabled ? 'ON' : 'OFF'}`,
      );
    } else {
      console.log('  - (not set)');
    }
    console.log(`Team Admin Users (${adminUsers.length}):`);
    for (const u of adminUsers) {
      console.log(
        `  - ${u.email} | Role: ${u.role} | Active: ${u.active ? 'YES' : 'NO'}`,
      );
    }
    console.log('');
    return;
  }

  if (args.resetToDemo) {
    const {salt, hash} = hashPassword('demo');
    rawDb.adminCredential = {
      email: DEFAULT_DEMO_ADMIN_EMAIL,
      name: 'Demo Setup Admin',
      salt,
      hash,
      isDemo: true,
      totpEnabled: false,
      createdAt: new Date().toISOString(),
    };
    rawDb.resetCodes = Array.isArray(rawDb.resetCodes)
      ? (rawDb.resetCodes as Array<{role?: string}>).filter((r) => r.role !== 'admin')
      : [];
    saveStoreSafely(dataDir, storeFile, rawDb);
    console.log('\nSuccess: Admin reset to first-login onboarding mode.');
    console.log('  Email:    demo@demo.com');
    console.log('  Password: demo');
    console.log('On next login, the portal will force creating a new permanent Admin account and delete demo@demo.com.\n');
    return;
  }

  let email = (args.email || '').trim().toLowerCase();
  let password = args.password ?? '';
  let name = (args.name || '').trim();
  let disable2fa = args.disable2fa;

  if (!email || !password) {
    console.log('\n=== Admin Terminal Recovery ===');
    console.log(`Data directory: ${dataDir}`);
    if (currentCred?.email) {
      console.log(
        `Current primary admin email: ${currentCred.email}${currentCred.isDemo ? ' (demo mode)' : ''}`,
      );
    }
    const rl = readline.createInterface({input: process.stdin, output: process.stdout});
    try {
      if (!email) {
        email = (await askQuestion(rl, 'New Admin Email ID: ')).trim().toLowerCase();
      }
      if (!name) {
        const enteredName = (
          await askQuestion(rl, `Display Name (press Enter for "${currentCred?.name || 'Super Admin'}"): `)
        ).trim();
        name = enteredName || currentCred?.name || 'Super Admin';
      }
      if (!disable2fa && currentCred?.totpEnabled) {
        const ans = (await askQuestion(rl, 'Disable existing Authenticator App 2FA? (y/N): '))
          .trim()
          .toLowerCase();
        disable2fa = ans === 'y' || ans === 'yes';
      }
    } finally {
      rl.close();
    }

    if (!password) {
      password = await askHidden('New Admin Password (min 8 chars): ');
      const confirm = await askHidden('Confirm New Password: ');
      if (password !== confirm) {
        console.error('\nError: Passwords do not match. No changes made.');
        process.exit(1);
      }
    }
  } else {
    name = name || currentCred?.name || 'Super Admin';
  }

  if (!isValidEmail(email)) {
    console.error('\nError: Please provide a valid Admin Email ID.');
    process.exit(1);
  }
  if (email === DEFAULT_DEMO_ADMIN_EMAIL) {
    console.error('\nError: Cannot use demo@demo.com as a permanent Admin Email ID.');
    process.exit(1);
  }
  if (password.trim().length < 8) {
    console.error('\nError: Password must be at least 8 characters long.');
    process.exit(1);
  }
  if (password.trim().toLowerCase() === 'demo') {
    console.error('\nError: Cannot reuse the default demo password.');
    process.exit(1);
  }

  const now = new Date().toISOString();
  const {salt, hash} = hashPassword(password);
  rawDb.adminCredential = {
    ...(currentCred && !currentCred.isDemo ? currentCred : {}),
    email,
    name: name.slice(0, 80),
    salt,
    hash,
    isDemo: false,
    ...(disable2fa || currentCred?.isDemo
      ? {
          totpEnabled: false,
          totpSecret: undefined,
          pendingTotpSecret: undefined,
        }
      : {
          totpEnabled: Boolean(currentCred?.totpEnabled),
          totpSecret: currentCred?.totpSecret,
          pendingTotpSecret: undefined,
        }),
    createdAt: currentCred && !currentCred.isDemo ? currentCred.createdAt : now,
    updatedAt: now,
  };

  // Ensure demo@demo.com is removed from team admin users as well
  rawDb.adminUsers = adminUsers.filter(
    (u) => u.email.toLowerCase() !== DEFAULT_DEMO_ADMIN_EMAIL,
  );
  // Clear pending admin reset OTP codes
  rawDb.resetCodes = Array.isArray(rawDb.resetCodes)
    ? (rawDb.resetCodes as Array<{role?: string}>).filter((r) => r.role !== 'admin')
    : [];

  saveStoreSafely(dataDir, storeFile, rawDb);

  console.log('\nSuccess: Super Admin credentials updated.');
  console.log(`  Email: ${email}`);
  console.log(`  Name:  ${name}`);
  console.log(`  2FA:   ${disable2fa || currentCred?.isDemo ? 'Disabled' : currentCred?.totpEnabled ? 'Kept enabled' : 'Disabled'}`);
  console.log('  Demo:  Deleted / disabled');
  console.log('\nIf the server is already running, you can sign in immediately with your new email and password.\n');
}

main().catch((err) => {
  console.error('Failed to reset admin credentials:', err);
  process.exit(1);
});
