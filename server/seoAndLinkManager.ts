import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import type {
  BrokenLinkIssue,
  CmsPostPage,
  MenuItemConfig,
  Product,
  SeoAuditChecklistItem,
  SeoAuditReport,
  SeoSubmissionEngineResult,
  SeoSubmissionLog,
  SeoSuiteConfig,
  StoreSettings,
} from '../src/lib/storeTypes.ts';
import type {ExtendedStoreDatabase} from './extendedRoutes.ts';
import {getUploadedFileFromSqlite, isSafeStoredFilename} from './sqliteStore.ts';

export const DEFAULT_SEO_SUITE_CONFIG: SeoSuiteConfig = {
  defaultMetaTitle: '',
  defaultMetaDescription: '',
  defaultKeywords: 'rudraksha, brass idols, spiritual artifacts, temple decor, handcrafted idols',
  ogImageUrl: '',
  twitterHandle: '',
  organizationName: '',
  organizationLogoUrl: '',
  googleVerification: '',
  bingVerification: '',
  yahooVerification: '',
  yandexVerification: '',
  autoSubmitNewLinks: true,
  indexNowKey: '',
  indexNowEndpoints: {
    bing: true,
    yandex: true,
    indexNowOrg: true,
  },
  autoRepairBrokenLinks: true,
  autoRemoveBrokenLinks24h: true,
  robotsCustomRules: '',
  robotsAllowAiCrawlers: true,
  enableStructuredData: true,
  enableHreflang: true,
};

export function generateIndexNowKey(): string {
  return crypto.randomBytes(16).toString('hex');
}

export function sanitizeSeoSuiteConfig(
  raw: Partial<SeoSuiteConfig> | undefined,
  existing?: Partial<SeoSuiteConfig>,
): SeoSuiteConfig {
  const base = {...DEFAULT_SEO_SUITE_CONFIG, ...(existing || {})};
  const keyCandidate = typeof raw?.indexNowKey === 'string' ? raw.indexNowKey.trim() : base.indexNowKey || '';
  const validKey = /^[a-f0-9]{16,64}$/i.test(keyCandidate) ? keyCandidate.toLowerCase() : '';

  const epRaw = raw?.indexNowEndpoints ?? base.indexNowEndpoints;
  return {
    defaultMetaTitle: String(raw?.defaultMetaTitle ?? base.defaultMetaTitle ?? '').trim().slice(0, 120),
    defaultMetaDescription: String(raw?.defaultMetaDescription ?? base.defaultMetaDescription ?? '')
      .trim()
      .slice(0, 320),
    defaultKeywords: String(raw?.defaultKeywords ?? base.defaultKeywords ?? '').trim().slice(0, 400),
    ogImageUrl: String(raw?.ogImageUrl ?? base.ogImageUrl ?? '').trim().slice(0, 400),
    twitterHandle: String(raw?.twitterHandle ?? base.twitterHandle ?? '').trim().slice(0, 60),
    organizationName: String(raw?.organizationName ?? base.organizationName ?? '').trim().slice(0, 120),
    organizationLogoUrl: String(raw?.organizationLogoUrl ?? base.organizationLogoUrl ?? '')
      .trim()
      .slice(0, 400),
    googleVerification: String(raw?.googleVerification ?? base.googleVerification ?? '')
      .trim()
      .slice(0, 160),
    bingVerification: String(raw?.bingVerification ?? base.bingVerification ?? '')
      .trim()
      .slice(0, 160),
    yahooVerification: String(raw?.yahooVerification ?? base.yahooVerification ?? '')
      .trim()
      .slice(0, 160),
    yandexVerification: String(raw?.yandexVerification ?? base.yandexVerification ?? '')
      .trim()
      .slice(0, 160),
    autoSubmitNewLinks:
      typeof raw?.autoSubmitNewLinks === 'boolean'
        ? raw.autoSubmitNewLinks
        : base.autoSubmitNewLinks !== false,
    indexNowKey: validKey,
    indexNowEndpoints: {
      bing: typeof epRaw?.bing === 'boolean' ? epRaw.bing : true,
      yandex: typeof epRaw?.yandex === 'boolean' ? epRaw.yandex : true,
      indexNowOrg: typeof epRaw?.indexNowOrg === 'boolean' ? epRaw.indexNowOrg : true,
    },
    autoRepairBrokenLinks:
      typeof raw?.autoRepairBrokenLinks === 'boolean'
        ? raw.autoRepairBrokenLinks
        : base.autoRepairBrokenLinks !== false,
    autoRemoveBrokenLinks24h:
      typeof raw?.autoRemoveBrokenLinks24h === 'boolean'
        ? raw.autoRemoveBrokenLinks24h
        : base.autoRemoveBrokenLinks24h !== false,
    robotsCustomRules: String(raw?.robotsCustomRules ?? base.robotsCustomRules ?? '')
      .replace(/\r/g, '')
      .slice(0, 2000),
    robotsAllowAiCrawlers:
      typeof raw?.robotsAllowAiCrawlers === 'boolean'
        ? raw.robotsAllowAiCrawlers
        : base.robotsAllowAiCrawlers !== false,
    enableStructuredData:
      typeof raw?.enableStructuredData === 'boolean'
        ? raw.enableStructuredData
        : base.enableStructuredData !== false,
    enableHreflang:
      typeof raw?.enableHreflang === 'boolean' ? raw.enableHreflang : base.enableHreflang !== false,
    lastSitemapGeneratedAt: raw?.lastSitemapGeneratedAt ?? base.lastSitemapGeneratedAt,
    lastRobotsGeneratedAt: raw?.lastRobotsGeneratedAt ?? base.lastRobotsGeneratedAt,
    lastBrokenLinkScanAt: raw?.lastBrokenLinkScanAt ?? base.lastBrokenLinkScanAt,
    lastAutoCleanAt: raw?.lastAutoCleanAt ?? base.lastAutoCleanAt,
  };
}

function getSeoDir(dataDir: string): string {
  const dir = path.resolve(dataDir, 'seo');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, {recursive: true});
  }
  return dir;
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, {recursive: true});
  const tmp = `${filePath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, filePath);
}

function readJsonSafe<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function normalizeBaseUrl(rawBaseUrl: string): string {
  const clean = String(rawBaseUrl || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\/[^/\s]+/i.test(clean)) return clean;
  return 'http://localhost:3000';
}

function isPrivateOrLocalIp(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === '::1' || normalized === '::') return true;
  if (normalized.startsWith('fc') || normalized.startsWith('fd') || normalized.startsWith('fe80:')) {
    return true;
  }
  const v4 = normalized.startsWith('::ffff:') ? normalized.slice(7) : normalized;
  if (net.isIPv4(v4)) {
    const [a, b] = v4.split('.').map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  return false;
}

async function isSafePublicExternalUrl(rawUrl: string): Promise<boolean> {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    if (net.isIP(host)) {
      return !isPrivateOrLocalIp(host);
    }
    const records = await dns.lookup(host, {all: true, verbatim: false});
    if (!records.length) return false;
    return records.every((r) => !isPrivateOrLocalIp(r.address));
  } catch {
    return false;
  }
}

export function isLocalPublicHostname(baseUrl: string): boolean {
  try {
    const parsed = new URL(normalizeBaseUrl(baseUrl));
    const h = parsed.hostname.toLowerCase();
    if (h === 'localhost' || h === '127.0.0.1' || h === '::1') return true;
    if (net.isIP(h) && isPrivateOrLocalIp(h)) return true;
    return false;
  } catch {
    return true;
  }
}

export function collectSitemapEntries(
  db: ExtendedStoreDatabase,
  rawBaseUrl: string,
): Array<{
  loc: string;
  lastmod: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
  imageUrl?: string;
  imageTitle?: string;
}> {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const today = new Date().toISOString().slice(0, 10);
  const seen = new Set<string>();
  const entries: Array<{
    loc: string;
    lastmod: string;
    changefreq: 'daily' | 'weekly' | 'monthly';
    priority: string;
    imageUrl?: string;
    imageTitle?: string;
  }> = [];

  const push = (entry: {
    pathOrUrl: string;
    lastmod?: string;
    changefreq: 'daily' | 'weekly' | 'monthly';
    priority: string;
    imageUrl?: string;
    imageTitle?: string;
  }) => {
    const cleanPath = entry.pathOrUrl.replace(/^\/+/, '');
    const loc = /^https?:\/\//i.test(entry.pathOrUrl)
      ? entry.pathOrUrl
      : cleanPath
        ? `${baseUrl}/${cleanPath}`
        : `${baseUrl}/`;
    if (seen.has(loc)) return;
    seen.add(loc);
    const fullImg =
      entry.imageUrl && entry.imageUrl.trim()
        ? /^https?:\/\//i.test(entry.imageUrl.trim())
          ? entry.imageUrl.trim()
          : `${baseUrl}${entry.imageUrl.trim().startsWith('/') ? '' : '/'}${entry.imageUrl.trim()}`
        : undefined;
    entries.push({
      loc,
      lastmod: (entry.lastmod || today).slice(0, 10),
      changefreq: entry.changefreq,
      priority: entry.priority,
      imageUrl: fullImg,
      imageTitle: entry.imageTitle,
    });
  };

  push({pathOrUrl: '', lastmod: today, changefreq: 'daily', priority: '1.0'});
  push({pathOrUrl: 'about', lastmod: today, changefreq: 'monthly', priority: '0.6'});
  push({pathOrUrl: 'contact', lastmod: today, changefreq: 'monthly', priority: '0.6'});
  push({pathOrUrl: 'track-order', lastmod: today, changefreq: 'monthly', priority: '0.4'});

  for (const cat of db.settings.homepage?.categories || []) {
    const slugPath = cat.customPermalink
      ? cat.customPermalink.replace(/^\/+/, '')
      : `category/${cat.slug}`;
    push({
      pathOrUrl: slugPath,
      lastmod: today,
      changefreq: 'weekly',
      priority: '0.8',
      imageUrl: cat.imageUrl,
      imageTitle: cat.name,
    });
  }

  for (const prod of db.products.filter(
    (p) =>
      p.status === 'published' &&
      p.vendorApprovalStatus !== 'pending' &&
      p.vendorApprovalStatus !== 'rejected',
  )) {
    const slugPath = prod.customPermalink
      ? prod.customPermalink.replace(/^\/+/, '')
      : `product/${prod.slug}`;
    push({
      pathOrUrl: slugPath,
      lastmod: prod.updatedAt || prod.createdAt || today,
      changefreq: 'daily',
      priority: prod.featured ? '0.95' : '0.9',
      imageUrl: prod.imageUrl,
      imageTitle: prod.name,
    });
  }

  for (const pg of db.pages.filter((p) => p.status === 'published')) {
    const slugPath = pg.customPermalink ? pg.customPermalink.replace(/^\/+/, '') : pg.slug;
    push({
      pathOrUrl: slugPath,
      lastmod: pg.updatedAt || pg.createdAt || today,
      changefreq: 'weekly',
      priority: '0.7',
      imageUrl: pg.featuredImageUrl,
      imageTitle: pg.title,
    });
  }

  for (const v of (db.vendors || []).filter((vn) => vn.status === 'active')) {
    push({
      pathOrUrl: `seller/${v.slug}`,
      lastmod: today,
      changefreq: 'weekly',
      priority: '0.7',
    });
  }

  return entries;
}

export function generateSitemapXml(
  db: ExtendedStoreDatabase,
  rawBaseUrl: string,
): {xml: string; urlCount: number} {
  const entries = collectSitemapEntries(db, rawBaseUrl);
  const enableHreflang = db.settings.seo?.enableHreflang !== false;

  const body = entries
    .map((u) => {
      const hreflangTags = enableHreflang
        ? `\n    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(u.loc)}" />\n    <xhtml:link rel="alternate" hreflang="hi" href="${escapeXml(u.loc)}" />\n    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(u.loc)}" />`
        : '';
      const imageTag = u.imageUrl
        ? `\n    <image:image>\n      <image:loc>${escapeXml(u.imageUrl)}</image:loc>${
            u.imageTitle
              ? `\n      <image:title>${escapeXml(u.imageTitle)}</image:title>`
              : ''
          }\n    </image:image>`
        : '';
      return `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${escapeXml(u.lastmod)}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>${hreflangTags}${imageTag}\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"\n        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`;
  return {xml, urlCount: entries.length};
}

export function generateRobotsTxt(db: ExtendedStoreDatabase, rawBaseUrl: string): string {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  let host = 'localhost:3000';
  try {
    host = new URL(baseUrl).host;
  } catch {
    // keep fallback
  }
  const seo = sanitizeSeoSuiteConfig(db.settings.seo);
  const disallows = [
    '/admin',
    '/api/admin/',
    '/api/auth/',
    '/api/customer/',
    '/api/vendor/',
    '/checkout',
    '/account',
    '/vendor',
    '/data/',
    '/trash/',
  ];
  const disallowLines = disallows.map((d) => `Disallow: ${d}`).join('\n');

  const lines = [
    `# Auto-generated robots.txt for ${db.settings.websiteName}`,
    `# Optimized for Google Search, Bing Search, Yahoo Search, and Yandex Search`,
    `# Updated: ${new Date().toISOString()}`,
    '',
    'User-agent: *',
    'Allow: /',
    'Allow: /product/',
    'Allow: /category/',
    'Allow: /uploads/',
    disallowLines,
    '',
    '# Google Search',
    'User-agent: Googlebot',
    'Allow: /',
    disallowLines,
    '',
    '# Bing Search',
    'User-agent: Bingbot',
    'Allow: /',
    disallowLines,
    '',
    '# Yahoo Search (Slurp)',
    'User-agent: Slurp',
    'Allow: /',
    disallowLines,
    '',
    '# Yandex Search',
    'User-agent: Yandex',
    'Allow: /',
    disallowLines,
    'Clean-param: _cb&utm_source&utm_medium&utm_campaign&utm_term&utm_content /',
    `Host: ${host}`,
    '',
  ];

  if (seo.robotsAllowAiCrawlers === false) {
    lines.push(
      '# AI Training Crawlers Disabled',
      'User-agent: GPTBot',
      'Disallow: /',
      'User-agent: CCBot',
      'Disallow: /',
      '',
    );
  }

  if (seo.robotsCustomRules && seo.robotsCustomRules.trim()) {
    lines.push('# Custom Admin Rules', seo.robotsCustomRules.trim(), '');
  }

  lines.push(`Sitemap: ${baseUrl}/sitemap.xml`);
  return `${lines.join('\n')}\n`;
}

export function writeSeoStaticFiles(
  dataDir: string,
  db: ExtendedStoreDatabase,
  rawBaseUrl: string,
): {sitemapUrlCount: number; sitemapPath: string; robotsPath: string; generatedAt: string} {
  const seoDir = getSeoDir(dataDir);
  const {xml, urlCount} = generateSitemapXml(db, rawBaseUrl);
  const robots = generateRobotsTxt(db, rawBaseUrl);
  const sitemapPath = path.join(seoDir, 'sitemap.xml');
  const robotsPath = path.join(seoDir, 'robots.txt');
  fs.writeFileSync(sitemapPath, xml, 'utf8');
  fs.writeFileSync(robotsPath, robots, 'utf8');
  const generatedAt = new Date().toISOString();
  return {sitemapUrlCount: urlCount, sitemapPath, robotsPath, generatedAt};
}

export function readSeoSubmissionLogs(dataDir: string): SeoSubmissionLog[] {
  const file = path.join(getSeoDir(dataDir), 'submission_logs.json');
  return readJsonSafe<SeoSubmissionLog[]>(file, []);
}

function appendSeoSubmissionLog(dataDir: string, entry: SeoSubmissionLog): void {
  const file = path.join(getSeoDir(dataDir), 'submission_logs.json');
  const existing = readSeoSubmissionLogs(dataDir);
  const updated = [entry, ...existing].slice(0, 100);
  writeJsonAtomic(file, updated);
}

export function readBrokenLinksState(dataDir: string): {
  issues: BrokenLinkIssue[];
  history: BrokenLinkIssue[];
  lastScanAt: string | null;
  lastAutoCleanAt: string | null;
} {
  const file = path.join(getSeoDir(dataDir), 'broken_links.json');
  return readJsonSafe(file, {
    issues: [],
    history: [],
    lastScanAt: null,
    lastAutoCleanAt: null,
  });
}

function writeBrokenLinksState(
  dataDir: string,
  state: {
    issues: BrokenLinkIssue[];
    history: BrokenLinkIssue[];
    lastScanAt: string | null;
    lastAutoCleanAt: string | null;
  },
): void {
  const file = path.join(getSeoDir(dataDir), 'broken_links.json');
  writeJsonAtomic(file, {
    issues: state.issues.slice(0, 500),
    history: state.history.slice(0, 200),
    lastScanAt: state.lastScanAt,
    lastAutoCleanAt: state.lastAutoCleanAt,
  });
}

export async function submitUrlsToSearchEngines(
  dataDir: string,
  db: ExtendedStoreDatabase,
  urls: string[],
  action: SeoSubmissionLog['action'],
  rawBaseUrl: string,
): Promise<SeoSubmissionLog> {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const seo = sanitizeSeoSuiteConfig(db.settings.seo);
  const uniqueUrls = Array.from(
    new Set(
      urls
        .map((u) => String(u || '').trim())
        .filter(Boolean)
        .map((u) => (/^https?:\/\//i.test(u) ? u : `${baseUrl}${u.startsWith('/') ? '' : '/'}${u}`)),
    ),
  ).slice(0, 500);

  let host = '';
  try {
    host = new URL(baseUrl).host;
  } catch {
    host = '';
  }

  const keyLocation = `${baseUrl}/${seo.indexNowKey}.txt`;
  const localOnly = isLocalPublicHostname(baseUrl);
  const engineResults: SeoSubmissionEngineResult[] = [];

  // Always regenerate sitemap & robots first so crawlers see the latest links immediately
  writeSeoStaticFiles(dataDir, db, baseUrl);

  const targets: Array<{engine: string; endpoint: string; enabled: boolean; note: string}> = [
    {
      engine: 'Bing & Yahoo (IndexNow)',
      endpoint: 'https://www.bing.com/indexnow',
      enabled: seo.indexNowEndpoints?.bing !== false,
      note: 'Covers Bing Search and Yahoo Search via IndexNow',
    },
    {
      engine: 'Yandex (IndexNow)',
      endpoint: 'https://yandex.com/indexnow',
      enabled: seo.indexNowEndpoints?.yandex !== false,
      note: 'Direct Yandex Search IndexNow submission',
    },
    {
      engine: 'IndexNow Global Hub',
      endpoint: 'https://api.indexnow.org/indexnow',
      enabled: seo.indexNowEndpoints?.indexNowOrg !== false,
      note: 'Broadcasts to IndexNow partner search engines',
    },
  ];

  for (const t of targets) {
    if (!t.enabled) {
      engineResults.push({
        engine: t.engine,
        status: null,
        ok: false,
        detail: 'Disabled in SEO settings',
      });
      continue;
    }
    if (localOnly) {
      engineResults.push({
        engine: t.engine,
        status: null,
        ok: false,
        detail: 'Queued locally — set a live public Canonical Site URL so search engines can verify the IndexNow key file.',
      });
      continue;
    }
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const res = await fetch(t.endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json; charset=utf-8'},
        body: JSON.stringify({
          host,
          key: seo.indexNowKey,
          keyLocation,
          urlList: uniqueUrls,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      const ok = res.status >= 200 && res.status < 300;
      engineResults.push({
        engine: t.engine,
        status: res.status,
        ok,
        detail: ok
          ? `Submitted ${uniqueUrls.length} URL(s) (${t.note})`
          : `HTTP ${res.status} — ensure ${keyLocation} is publicly reachable`,
      });
    } catch (err) {
      engineResults.push({
        engine: t.engine,
        status: null,
        ok: false,
        detail: err instanceof Error ? err.message : 'Network error submitting to IndexNow',
      });
    }
  }

  // Google Search note: Google retired anonymous sitemap ping and uses Search Console + sitemap lastmod
  engineResults.push({
    engine: 'Google Search (Sitemap + Rich Data)',
    status: 200,
    ok: true,
    detail: `Updated /sitemap.xml (${collectSitemapEntries(db, baseUrl).length} URLs) with image tags & lastmod for Googlebot crawl.`,
  });

  const logEntry: SeoSubmissionLog = {
    id: `seo-sub-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
    url: uniqueUrls.length === 1 ? uniqueUrls[0] : `${uniqueUrls.length} URLs (${uniqueUrls[0] || baseUrl})`,
    urlCount: uniqueUrls.length,
    action,
    engines: engineResults,
    createdAt: new Date().toISOString(),
  };
  appendSeoSubmissionLog(dataDir, logEntry);
  return logEntry;
}

function resolveLocalAssetExists(
  rawUrl: string,
  dirs: {
    dataDir: string;
    uploadsDir: string;
    mediaVaultDir: string;
    legacyUploadsDir: string;
    assetsImagesDir: string;
  },
): boolean {
  const clean = rawUrl.split('?')[0].split('#')[0].trim();
  if (!clean) return false;

  const checkInDir = (baseDir: string, rel: string) => {
    const resolvedBase = path.resolve(baseDir);
    const full = path.resolve(baseDir, rel);
    if (!full.startsWith(resolvedBase + path.sep)) return false;
    return fs.existsSync(full);
  };

  if (clean.startsWith('/uploads/')) {
    const file = path.basename(clean.slice('/uploads/'.length));
    if (
      checkInDir(dirs.uploadsDir, file) ||
      checkInDir(dirs.mediaVaultDir, file) ||
      checkInDir(dirs.legacyUploadsDir, file)
    ) {
      return true;
    }
    if (isSafeStoredFilename(file) && getUploadedFileFromSqlite(dirs.dataDir, file)) {
      return true;
    }
    return false;
  }

  if (clean.startsWith('/src/assets/images/')) {
    const file = path.basename(clean.slice('/src/assets/images/'.length));
    return checkInDir(dirs.assetsImagesDir, file);
  }

  if (clean.startsWith('uploads/')) {
    const file = path.basename(clean.slice('uploads/'.length));
    if (
      checkInDir(dirs.uploadsDir, file) ||
      checkInDir(dirs.mediaVaultDir, file) ||
      checkInDir(dirs.legacyUploadsDir, file)
    ) {
      return true;
    }
    if (isSafeStoredFilename(file) && getUploadedFileFromSqlite(dirs.dataDir, file)) {
      return true;
    }
    return false;
  }

  return true;
}

function extractHrefsFromText(text: string): string[] {
  if (!text) return [];
  const found = new Set<string>();
  const hrefRe = /href\s*=\s*["']([^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = hrefRe.exec(text)) !== null) {
    const v = m[1].trim();
    if (v && !v.startsWith('mailto:') && !v.startsWith('tel:') && !v.startsWith('#') && !v.startsWith('javascript:')) {
      found.add(v);
    }
  }
  const mdRe = /\[[^\]]+\]\(([^)\s]+)\)/g;
  while ((m = mdRe.exec(text)) !== null) {
    const v = m[1].trim();
    if (v && !v.startsWith('mailto:') && !v.startsWith('tel:') && !v.startsWith('#') && !v.startsWith('javascript:')) {
      found.add(v);
    }
  }
  return Array.from(found);
}

function fuzzyMatchInternalPath(
  rawUrl: string,
  db: ExtendedStoreDatabase,
): string | null {
  const clean = rawUrl.trim().split('?')[0].split('#')[0];
  if (clean.startsWith('uploads/') || clean.startsWith('src/assets/images/')) {
    return `/${clean}`;
  }
  const noSlashes = clean.replace(/\/{2,}/g, '/');
  if (noSlashes !== clean && !/^https?:\/\//i.test(clean)) {
    return noSlashes;
  }

  // Match /product/<slug-or-id>
  const prodMatch = noSlashes.match(/^\/?product\/([^/]+)\/?$/i);
  if (prodMatch) {
    const key = prodMatch[1].toLowerCase();
    const byId = db.products.find((p) => p.status === 'published' && p.id.toLowerCase() === key);
    if (byId) return `/product/${byId.slug}`;
    const fuzzy = db.products.find(
      (p) =>
        p.status === 'published' &&
        (p.slug.toLowerCase().includes(key) ||
          key.includes(p.slug.toLowerCase()) ||
          p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').includes(key)),
    );
    if (fuzzy) return `/product/${fuzzy.slug}`;
  }

  // Match /category/<slug>
  const catMatch = noSlashes.match(/^\/?category\/([^/]+)\/?$/i);
  if (catMatch) {
    const key = catMatch[1].toLowerCase();
    const cats = db.settings.homepage?.categories || [];
    const fuzzyCat = cats.find(
      (c) =>
        c.slug.toLowerCase().includes(key) ||
        key.includes(c.slug.toLowerCase()) ||
        c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').includes(key),
    );
    if (fuzzyCat) return `/category/${fuzzyCat.slug}`;
  }

  // Match CMS page slug
  const bare = noSlashes.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (bare && !bare.includes('/')) {
    const pg = db.pages.find(
      (p) =>
        p.status === 'published' &&
        (p.slug.toLowerCase().includes(bare) || bare.includes(p.slug.toLowerCase())),
    );
    if (pg) return `/${pg.customPermalink || pg.slug}`;
  }
  return null;
}

async function checkExternalUrlReachable(
  rawUrl: string,
): Promise<{ok: boolean; statusCode: number | null; reason: string}> {
  const safe = await isSafePublicExternalUrl(rawUrl);
  if (!safe) {
    return {ok: false, statusCode: null, reason: 'Unsafe or unreachable private/invalid URL'};
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    let res = await fetch(rawUrl, {
      method: 'HEAD',
      redirect: 'manual',
      signal: controller.signal,
    });
    if (res.status === 405 || res.status === 403) {
      res = await fetch(rawUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
      });
    }
    clearTimeout(timer);
    if (res.status >= 200 && res.status < 400) {
      return {ok: true, statusCode: res.status, reason: 'OK'};
    }
    return {ok: false, statusCode: res.status, reason: `HTTP ${res.status}`};
  } catch (err) {
    return {
      ok: false,
      statusCode: null,
      reason: err instanceof Error ? err.message : 'Request failed / timeout',
    };
  }
}

export async function scanBrokenLinks(
  db: ExtendedStoreDatabase,
  dirs: {
    dataDir: string;
    uploadsDir: string;
    mediaVaultDir: string;
    legacyUploadsDir: string;
    assetsImagesDir: string;
  },
  rawBaseUrl: string,
): Promise<{issues: BrokenLinkIssue[]; scannedCount: number; scannedAt: string}> {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const prevState = readBrokenLinksState(dirs.dataDir);
  const prevByKey = new Map(
    prevState.issues.map((i) => [`${i.sourceType}:${i.sourceId}:${i.url}`, i]),
  );
  const now = new Date().toISOString();
  const issues: BrokenLinkIssue[] = [];
  let scannedCount = 0;

  const validCatSlugs = new Set([
    'all',
    ...(db.settings.homepage?.categories || []).map((c) => c.slug.toLowerCase()),
  ]);
  const validProdKeys = new Set<string>();
  for (const p of db.products.filter((pr) => pr.status === 'published')) {
    validProdKeys.add(p.slug.toLowerCase());
    validProdKeys.add(p.id.toLowerCase());
    if (p.customPermalink) validProdKeys.add(p.customPermalink.replace(/^\/+|\/+$/g, '').toLowerCase());
  }
  const validPageKeys = new Set<string>();
  for (const pg of db.pages.filter((x) => x.status === 'published')) {
    validPageKeys.add(pg.slug.toLowerCase());
    if (pg.customPermalink) validPageKeys.add(pg.customPermalink.replace(/^\/+|\/+$/g, '').toLowerCase());
  }

  const externalCache = new Map<string, {ok: boolean; statusCode: number | null; reason: string}>();
  const checkExt = async (url: string) => {
    if (externalCache.has(url)) return externalCache.get(url)!;
    const r = await checkExternalUrlReachable(url);
    externalCache.set(url, r);
    return r;
  };

  const recordIssue = (item: Omit<BrokenLinkIssue, 'id' | 'firstDetectedAt' | 'lastCheckedAt' | 'status'>) => {
    const k = `${item.sourceType}:${item.sourceId}:${item.url}`;
    const prev = prevByKey.get(k);
    issues.push({
      ...item,
      id: prev?.id || `brk-${crypto.createHash('sha1').update(k).digest('hex').slice(0, 10)}`,
      firstDetectedAt: prev?.firstDetectedAt || now,
      lastCheckedAt: now,
      status: 'broken',
    });
  };

  const checkHref = async (
    url: string,
    sourceType: BrokenLinkIssue['sourceType'],
    sourceId: string,
    sourceLabel: string,
  ) => {
    scannedCount += 1;
    const trimmed = url.trim();
    if (!trimmed) return;
    if (/^https?:\/\//i.test(trimmed)) {
      if (trimmed.startsWith(baseUrl)) {
        const rel = trimmed.slice(baseUrl.length) || '/';
        await checkHref(rel, sourceType, sourceId, sourceLabel);
        return;
      }
      const res = await checkExt(trimmed);
      if (!res.ok) {
        recordIssue({
          url: trimmed,
          sourceType,
          sourceId,
          sourceLabel,
          reason: res.reason,
          statusCode: res.statusCode,
          severity: 'warning',
          suggestedRepair: null,
        });
      }
      return;
    }

    if (trimmed.startsWith('/uploads/') || trimmed.startsWith('uploads/') || trimmed.startsWith('/src/assets/images/')) {
      if (!resolveLocalAssetExists(trimmed, dirs)) {
        recordIssue({
          url: trimmed,
          sourceType,
          sourceId,
          sourceLabel,
          reason: 'Local media file missing from server and SQLite vault',
          statusCode: 404,
          severity: 'critical',
          suggestedRepair: trimmed.startsWith('uploads/') && resolveLocalAssetExists(`/${trimmed}`, dirs)
            ? `/${trimmed}`
            : null,
        });
      }
      return;
    }

    // Internal storefront path validation
    const clean = trimmed.split('?')[0].split('#')[0];
    const staticOk = new Set(['/', '/about', '/contact', '/track-order', '/shop', '/cart', '/checkout', '/account', '/vendor']);
    if (staticOk.has(clean.replace(/\/+$/, '') || '/')) return;

    const prodMatch = clean.match(/^\/product\/([^/]+)\/?$/i);
    if (prodMatch) {
      if (!validProdKeys.has(decodeURIComponent(prodMatch[1]).toLowerCase())) {
        recordIssue({
          url: trimmed,
          sourceType,
          sourceId,
          sourceLabel,
          reason: 'Internal product link points to missing or draft product',
          statusCode: 404,
          severity: 'critical',
          suggestedRepair: fuzzyMatchInternalPath(trimmed, db),
        });
      }
      return;
    }

    const catMatch = clean.match(/^\/category\/([^/]+)\/?$/i);
    if (catMatch) {
      if (!validCatSlugs.has(decodeURIComponent(catMatch[1]).toLowerCase())) {
        recordIssue({
          url: trimmed,
          sourceType,
          sourceId,
          sourceLabel,
          reason: 'Internal category link points to deleted category',
          statusCode: 404,
          severity: 'critical',
          suggestedRepair: fuzzyMatchInternalPath(trimmed, db),
        });
      }
      return;
    }

    const bare = clean.replace(/^\/+|\/+$/g, '').toLowerCase();
    if (bare && !bare.startsWith('api/') && !bare.startsWith('seller/')) {
      if (!validPageKeys.has(bare) && !validProdKeys.has(bare) && !validCatSlugs.has(bare)) {
        recordIssue({
          url: trimmed,
          sourceType,
          sourceId,
          sourceLabel,
          reason: 'Internal link does not match any published page, product, or category',
          statusCode: 404,
          severity: 'warning',
          suggestedRepair: fuzzyMatchInternalPath(trimmed, db),
        });
      }
    }
  };

  // 1. Check Menu Items & Sub-items
  for (const item of db.settings.menu || []) {
    if (!item.enabled) continue;
    if (item.linkType === 'category' && item.categorySlug) {
      scannedCount += 1;
      if (!validCatSlugs.has(item.categorySlug.toLowerCase())) {
        recordIssue({
          url: `/category/${item.categorySlug}`,
          sourceType: 'menu',
          sourceId: item.id,
          sourceLabel: `Menu: ${item.label}`,
          reason: 'Menu category no longer exists',
          statusCode: 404,
          severity: 'critical',
          suggestedRepair: fuzzyMatchInternalPath(`/category/${item.categorySlug}`, db),
        });
      }
    } else if (item.linkType === 'page' && item.pageSlug) {
      scannedCount += 1;
      if (!validPageKeys.has(item.pageSlug.toLowerCase())) {
        recordIssue({
          url: `/${item.pageSlug}`,
          sourceType: 'menu',
          sourceId: item.id,
          sourceLabel: `Menu: ${item.label}`,
          reason: 'Menu CMS page no longer exists or is draft',
          statusCode: 404,
          severity: 'critical',
          suggestedRepair: fuzzyMatchInternalPath(`/${item.pageSlug}`, db),
        });
      }
    } else if (item.linkType === 'external' && item.externalUrl) {
      await checkHref(item.externalUrl, 'menu', item.id, `Menu: ${item.label}`);
    }

    for (const sub of item.children || []) {
      if (sub.enabled === false) continue;
      if (sub.linkType === 'category' && sub.categorySlug && !validCatSlugs.has(sub.categorySlug.toLowerCase())) {
        recordIssue({
          url: `/category/${sub.categorySlug}`,
          sourceType: 'submenu',
          sourceId: `${item.id}::${sub.id}`,
          sourceLabel: `Submenu: ${item.label} → ${sub.label}`,
          reason: 'Submenu category no longer exists',
          statusCode: 404,
          severity: 'critical',
          suggestedRepair: fuzzyMatchInternalPath(`/category/${sub.categorySlug}`, db),
        });
      } else if (sub.linkType === 'page' && sub.pageSlug && !validPageKeys.has(sub.pageSlug.toLowerCase())) {
        recordIssue({
          url: `/${sub.pageSlug}`,
          sourceType: 'submenu',
          sourceId: `${item.id}::${sub.id}`,
          sourceLabel: `Submenu: ${item.label} → ${sub.label}`,
          reason: 'Submenu CMS page no longer exists or is draft',
          statusCode: 404,
          severity: 'critical',
          suggestedRepair: fuzzyMatchInternalPath(`/${sub.pageSlug}`, db),
        });
      } else if (sub.linkType === 'external' && sub.externalUrl) {
        await checkHref(sub.externalUrl, 'submenu', `${item.id}::${sub.id}`, `Submenu: ${item.label} → ${sub.label}`);
      }
    }
  }

  // 2. Check Categories images
  for (const cat of db.settings.homepage?.categories || []) {
    if (cat.imageUrl) {
      await checkHref(cat.imageUrl, 'category', cat.id, `Category Image: ${cat.name}`);
    }
  }

  // 3. Check Products (main image, gallery, externalUrl, description links)
  for (const prod of db.products) {
    if (prod.imageUrl) {
      await checkHref(prod.imageUrl, 'product_image', prod.id, `Product Image: ${prod.name}`);
    }
    for (const gUrl of prod.galleryUrls || []) {
      if (gUrl && gUrl !== prod.imageUrl) {
        await checkHref(gUrl, 'product_gallery', prod.id, `Product Gallery: ${prod.name}`);
      }
    }
    if (prod.externalUrl) {
      await checkHref(prod.externalUrl, 'product_external', prod.id, `Product External Link: ${prod.name}`);
    }
    for (const href of [
      ...extractHrefsFromText(prod.description || ''),
      ...extractHrefsFromText(prod.shortDescription || ''),
      ...extractHrefsFromText(prod.ritualNote || ''),
    ]) {
      await checkHref(href, 'product_desc_link', prod.id, `Product Description: ${prod.name}`);
    }
  }

  // 4. Check CMS Pages images & content links
  for (const pg of db.pages) {
    if (pg.featuredImageUrl) {
      await checkHref(pg.featuredImageUrl, 'cms_image', pg.id, `Page Image: ${pg.title}`);
    }
    for (const href of extractHrefsFromText(pg.content || '')) {
      await checkHref(href, 'page_content_link', pg.id, `Page Content: ${pg.title}`);
    }
  }

  writeBrokenLinksState(dirs.dataDir, {
    issues,
    history: prevState.history,
    lastScanAt: now,
    lastAutoCleanAt: prevState.lastAutoCleanAt,
  });

  db.settings.seo = {
    ...sanitizeSeoSuiteConfig(db.settings.seo),
    lastBrokenLinkScanAt: now,
  };

  return {issues, scannedCount, scannedAt: now};
}

function stripDeadLinkFromText(text: string, deadUrl: string): string {
  if (!text) return text;
  const esc = deadUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let out = text.replace(
    new RegExp(`<a\\b[^>]*href\\s*=\\s*["']${esc}["'][^>]*>([\\s\\S]*?)<\\/a>`, 'gi'),
    '$1',
  );
  out = out.replace(new RegExp(`\\[([^\\]]+)\\]\\(${esc}\\)`, 'g'), '$1');
  return out;
}

export function repairBrokenLinks(
  dataDir: string,
  db: ExtendedStoreDatabase,
  dirs: {
    dataDir: string;
    uploadsDir: string;
    mediaVaultDir: string;
    legacyUploadsDir: string;
    assetsImagesDir: string;
  },
  selectedIds?: string[],
): {repairedCount: number; remainingIssues: BrokenLinkIssue[]; repairedItems: BrokenLinkIssue[]} {
  const state = readBrokenLinksState(dataDir);
  const idFilter = selectedIds && selectedIds.length > 0 ? new Set(selectedIds) : null;
  const now = new Date().toISOString();
  const repairedItems: BrokenLinkIssue[] = [];
  const remainingIssues: BrokenLinkIssue[] = [];

  for (const issue of state.issues) {
    if (idFilter && !idFilter.has(issue.id)) {
      remainingIssues.push(issue);
      continue;
    }
    let repaired = false;
    const replacement = issue.suggestedRepair || fuzzyMatchInternalPath(issue.url, db);

    if (issue.sourceType === 'menu') {
      const item = (db.settings.menu || []).find((m) => m.id === issue.sourceId);
      if (item && replacement) {
        if (replacement.startsWith('/category/')) {
          item.linkType = 'category';
          item.categorySlug = replacement.slice('/category/'.length);
          repaired = true;
        } else if (item.linkType === 'external') {
          item.externalUrl = replacement;
          repaired = true;
        } else {
          item.linkType = 'page';
          item.pageSlug = replacement.replace(/^\/+/, '');
          repaired = true;
        }
      }
    } else if (issue.sourceType === 'submenu') {
      const [menuId, subId] = issue.sourceId.split('::');
      const menu = (db.settings.menu || []).find((m) => m.id === menuId);
      const sub = menu?.children?.find((s) => s.id === subId);
      if (sub && replacement) {
        if (replacement.startsWith('/category/')) {
          sub.linkType = 'category';
          sub.categorySlug = replacement.slice('/category/'.length);
          repaired = true;
        } else if (sub.linkType === 'external') {
          sub.externalUrl = replacement;
          repaired = true;
        } else {
          sub.linkType = 'page';
          sub.pageSlug = replacement.replace(/^\/+/, '');
          repaired = true;
        }
      }
    } else if (issue.sourceType === 'product_image') {
      const prod = db.products.find((p) => p.id === issue.sourceId);
      if (prod) {
        if (replacement && resolveLocalAssetExists(replacement, dirs)) {
          prod.imageUrl = replacement;
          repaired = true;
        } else {
          const validGallery = (prod.galleryUrls || []).find(
            (g) => g && g !== prod.imageUrl && (!g.startsWith('/') || resolveLocalAssetExists(g, dirs)),
          );
          if (validGallery) {
            prod.imageUrl = validGallery;
            repaired = true;
          }
        }
      }
    } else if (issue.sourceType === 'product_gallery') {
      const prod = db.products.find((p) => p.id === issue.sourceId);
      if (prod && replacement && resolveLocalAssetExists(replacement, dirs)) {
        prod.galleryUrls = (prod.galleryUrls || []).map((g) => (g === issue.url ? replacement : g));
        repaired = true;
      }
    } else if (issue.sourceType === 'product_desc_link') {
      const prod = db.products.find((p) => p.id === issue.sourceId);
      if (prod && replacement) {
        prod.description = (prod.description || '').split(issue.url).join(replacement);
        prod.shortDescription = (prod.shortDescription || '').split(issue.url).join(replacement);
        prod.ritualNote = (prod.ritualNote || '').split(issue.url).join(replacement);
        repaired = true;
      }
    } else if (issue.sourceType === 'page_content_link') {
      const pg = db.pages.find((p) => p.id === issue.sourceId);
      if (pg && replacement) {
        pg.content = (pg.content || '').split(issue.url).join(replacement);
        repaired = true;
      }
    }

    if (repaired) {
      repairedItems.push({
        ...issue,
        status: 'repaired',
        suggestedRepair: replacement,
        lastCheckedAt: now,
      });
    } else {
      remainingIssues.push(issue);
    }
  }

  writeBrokenLinksState(dataDir, {
    issues: remainingIssues,
    history: [...repairedItems, ...state.history],
    lastScanAt: state.lastScanAt,
    lastAutoCleanAt: state.lastAutoCleanAt,
  });

  return {repairedCount: repairedItems.length, remainingIssues, repairedItems};
}

export function removeBrokenLinks(
  dataDir: string,
  db: ExtendedStoreDatabase,
  selectedIds?: string[],
  isAutoClean = false,
): {removedCount: number; remainingIssues: BrokenLinkIssue[]; removedItems: BrokenLinkIssue[]} {
  const state = readBrokenLinksState(dataDir);
  const idFilter = selectedIds && selectedIds.length > 0 ? new Set(selectedIds) : null;
  const now = new Date().toISOString();
  const removedItems: BrokenLinkIssue[] = [];
  const remainingIssues: BrokenLinkIssue[] = [];

  for (const issue of state.issues) {
    if (idFilter && !idFilter.has(issue.id)) {
      remainingIssues.push(issue);
      continue;
    }

    let removed = false;
    if (issue.sourceType === 'menu') {
      const idx = (db.settings.menu || []).findIndex((m) => m.id === issue.sourceId);
      if (idx !== -1) {
        db.settings.menu = db.settings.menu.filter((m) => m.id !== issue.sourceId);
        removed = true;
      }
    } else if (issue.sourceType === 'submenu') {
      const [menuId, subId] = issue.sourceId.split('::');
      const menu = (db.settings.menu || []).find((m) => m.id === menuId);
      if (menu && Array.isArray(menu.children)) {
        const before = menu.children.length;
        menu.children = menu.children.filter((s) => s.id !== subId);
        removed = menu.children.length < before;
      }
    } else if (issue.sourceType === 'product_gallery') {
      const prod = db.products.find((p) => p.id === issue.sourceId);
      if (prod && Array.isArray(prod.galleryUrls)) {
        const before = prod.galleryUrls.length;
        prod.galleryUrls = prod.galleryUrls.filter((g) => g !== issue.url);
        removed = prod.galleryUrls.length < before;
      }
    } else if (issue.sourceType === 'product_external') {
      const prod = db.products.find((p) => p.id === issue.sourceId);
      if (prod && prod.externalUrl === issue.url) {
        prod.externalUrl = '';
        removed = true;
      }
    } else if (issue.sourceType === 'product_desc_link') {
      const prod = db.products.find((p) => p.id === issue.sourceId);
      if (prod) {
        prod.description = stripDeadLinkFromText(prod.description || '', issue.url);
        prod.shortDescription = stripDeadLinkFromText(prod.shortDescription || '', issue.url);
        prod.ritualNote = stripDeadLinkFromText(prod.ritualNote || '', issue.url);
        removed = true;
      }
    } else if (issue.sourceType === 'page_content_link') {
      const pg = db.pages.find((p) => p.id === issue.sourceId);
      if (pg) {
        pg.content = stripDeadLinkFromText(pg.content || '', issue.url);
        removed = true;
      }
    } else if (issue.sourceType === 'cms_image') {
      const pg = db.pages.find((p) => p.id === issue.sourceId);
      if (pg && pg.featuredImageUrl === issue.url) {
        pg.featuredImageUrl = '';
        removed = true;
      }
    } else if (issue.sourceType === 'category') {
      const cat = (db.settings.homepage?.categories || []).find((c) => c.id === issue.sourceId);
      if (cat && cat.imageUrl === issue.url) {
        cat.imageUrl = '';
        removed = true;
      }
    } else if (issue.sourceType === 'product_image') {
      // Clear broken primary image ONLY if fallback gallery image exists; otherwise keep flagged for admin replacement
      const prod = db.products.find((p) => p.id === issue.sourceId);
      if (prod) {
        const nextValid = (prod.galleryUrls || []).find((g) => g && g !== issue.url);
        if (nextValid) {
          prod.imageUrl = nextValid;
          prod.galleryUrls = (prod.galleryUrls || []).filter((g) => g !== issue.url);
          removed = true;
        }
      }
    }

    if (removed) {
      removedItems.push({...issue, status: 'removed', lastCheckedAt: now});
    } else {
      remainingIssues.push(issue);
    }
  }

  const nextAutoCleanAt = isAutoClean ? now : state.lastAutoCleanAt;
  writeBrokenLinksState(dataDir, {
    issues: remainingIssues,
    history: [...removedItems, ...state.history],
    lastScanAt: state.lastScanAt,
    lastAutoCleanAt: nextAutoCleanAt,
  });

  if (isAutoClean) {
    db.settings.seo = {
      ...sanitizeSeoSuiteConfig(db.settings.seo),
      lastAutoCleanAt: now,
    };
  }

  return {removedCount: removedItems.length, remainingIssues, removedItems};
}

export function buildSeoAuditReport(
  dataDir: string,
  db: ExtendedStoreDatabase,
  rawBaseUrl: string,
): SeoAuditReport {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const seo = sanitizeSeoSuiteConfig(db.settings.seo);
  const sitemapEntries = collectSitemapEntries(db, baseUrl);
  const brokenState = readBrokenLinksState(dataDir);
  const submissionLogs = readSeoSubmissionLogs(dataDir);
  const publishedProducts = db.products.filter((p) => p.status === 'published');
  const publishedPages = db.pages.filter((p) => p.status === 'published');

  const metaTitle = (seo.defaultMetaTitle || `${db.settings.websiteName} — ${db.settings.websiteTagline}`).trim();
  const metaDesc = (seo.defaultMetaDescription || '').trim();
  const isLiveDomain = !isLocalPublicHostname(baseUrl);

  const checklist: SeoAuditChecklistItem[] = [
    {
      id: 'site_url',
      label: 'Canonical Public Domain URL',
      passed: isLiveDomain && Boolean(db.settings.siteUrl),
      severity: 'high',
      recommendation: isLiveDomain
        ? `Configured: ${baseUrl}`
        : 'Set a live public https:// domain in Site URL so Google, Bing, Yahoo, and Yandex can crawl and verify your site.',
      engines: ['Google', 'Bing', 'Yahoo', 'Yandex'],
    },
    {
      id: 'meta_title',
      label: `Default Meta Title Length (${metaTitle.length} chars)`,
      passed: metaTitle.length >= 30 && metaTitle.length <= 65,
      severity: 'high',
      recommendation:
        metaTitle.length >= 30 && metaTitle.length <= 65
          ? 'Optimal title length for search result snippets.'
          : 'Keep title between 30 and 60 characters for best Google/Bing/Yandex CTR.',
      engines: ['Google', 'Bing', 'Yahoo', 'Yandex'],
    },
    {
      id: 'meta_desc',
      label: `Default Meta Description (${metaDesc.length} chars)`,
      passed: metaDesc.length >= 120 && metaDesc.length <= 165,
      severity: 'high',
      recommendation:
        metaDesc.length >= 120 && metaDesc.length <= 165
          ? 'Strong meta description length.'
          : 'Add a compelling 120–160 character description with a clear call to action.',
      engines: ['Google', 'Bing', 'Yahoo', 'Yandex'],
    },
    {
      id: 'sitemap',
      label: `Dynamic sitemap.xml (${sitemapEntries.length} URLs + image tags)`,
      passed: sitemapEntries.length > 0,
      severity: 'high',
      recommendation: 'Active at /sitemap.xml with lastmod, priority, hreflang & product images.',
      engines: ['Google', 'Bing', 'Yahoo', 'Yandex'],
    },
    {
      id: 'robots',
      label: 'Dynamic robots.txt with Crawl Rules',
      passed: true,
      severity: 'high',
      recommendation: 'Active at /robots.txt tailored for Googlebot, Bingbot, Slurp (Yahoo), and Yandex.',
      engines: ['Google', 'Bing', 'Yahoo', 'Yandex'],
    },
    {
      id: 'json_ld',
      label: 'Schema.org Structured Data (JSON-LD)',
      passed: seo.enableStructuredData !== false,
      severity: 'high',
      recommendation:
        seo.enableStructuredData !== false
          ? 'Organization, WebSite SearchAction, Product, Offer & AggregateRating enabled.'
          : 'Enable JSON-LD structured data for rich star ratings & price snippets.',
      engines: ['Google', 'Bing', 'Yahoo', 'Yandex'],
    },
    {
      id: 'indexnow',
      label: 'IndexNow Auto-Submit Key & Endpoint',
      passed: Boolean(seo.indexNowKey && seo.autoSubmitNewLinks !== false),
      severity: 'medium',
      recommendation: seo.autoSubmitNewLinks
        ? `Key file served live at /${seo.indexNowKey}.txt for Bing, Yahoo & Yandex instant indexing.`
        : 'Enable Auto-Submit New Links for instant Bing/Yahoo/Yandex indexing.',
      engines: ['Bing', 'Yahoo', 'Yandex'],
    },
    {
      id: 'google_verify',
      label: 'Google Search Console Verification Tag',
      passed: Boolean(seo.googleVerification),
      severity: 'medium',
      recommendation: seo.googleVerification
        ? 'Verification meta tag active on storefront.'
        : 'Paste your Google Search Console verification code to verify domain ownership.',
      engines: ['Google'],
    },
    {
      id: 'bing_verify',
      label: 'Bing & Yahoo Webmaster Verification (msvalidate.01)',
      passed: Boolean(seo.bingVerification),
      severity: 'medium',
      recommendation: seo.bingVerification
        ? 'Bing/Yahoo verification tag active.'
        : 'Paste your Bing Webmaster verification token (also powers Yahoo Search).',
      engines: ['Bing', 'Yahoo'],
    },
    {
      id: 'yandex_verify',
      label: 'Yandex Webmaster Verification Tag',
      passed: Boolean(seo.yandexVerification),
      severity: 'medium',
      recommendation: seo.yandexVerification
        ? 'Yandex verification tag active.'
        : 'Paste your Yandex Webmaster verification code for Yandex ranking & reports.',
      engines: ['Yandex'],
    },
    {
      id: 'broken_links',
      label: `Broken Links Health (${brokenState.issues.length} active)`,
      passed: brokenState.issues.length === 0,
      severity: brokenState.issues.length > 0 ? 'high' : 'low',
      recommendation:
        brokenState.issues.length === 0
          ? 'No broken links detected. 24-hour auto-cleanup active.'
          : `${brokenState.issues.length} broken link(s) found — run Auto-Repair or Remove Broken Links.`,
      engines: ['Google', 'Bing', 'Yahoo', 'Yandex'],
    },
    {
      id: 'product_seo',
      label: 'Product SEO Title & Description Coverage',
      passed:
        publishedProducts.length > 0 &&
        publishedProducts.every((p) => Boolean(p.seoMetaTitle?.trim() || p.name?.trim()) && Boolean(p.seoMetaDescription?.trim() || p.shortDescription?.trim())),
      severity: 'medium',
      recommendation: 'Ensure every published product has custom SEO meta title, description, clean slug, and valid image.',
      engines: ['Google', 'Bing', 'Yahoo', 'Yandex'],
    },
  ];

  const calcScore = (filterEngine?: 'Google' | 'Bing' | 'Yahoo' | 'Yandex') => {
    const relevant = filterEngine
      ? checklist.filter((c) => c.engines.includes(filterEngine))
      : checklist;
    if (relevant.length === 0) return 100;
    const weight = (s: SeoAuditChecklistItem['severity']) => (s === 'high' ? 14 : s === 'medium' ? 8 : 4);
    const total = relevant.reduce((sum, c) => sum + weight(c.severity), 0);
    const earned = relevant.reduce((sum, c) => sum + (c.passed ? weight(c.severity) : 0), 0);
    return Math.round((earned / Math.max(1, total)) * 100);
  };

  const productIssues = publishedProducts.map((p) => {
    const problems: string[] = [];
    if (!p.seoMetaTitle?.trim()) problems.push('Missing custom SEO title');
    if (!p.seoMetaDescription?.trim()) problems.push('Missing custom SEO description');
    if (!p.seoFocusKeyword?.trim()) problems.push('Missing focus keyword');
    if (!p.slug || p.slug.length > 80) problems.push('Check URL slug length');
    if (!p.imageUrl) problems.push('Missing primary image');
    return {
      productId: p.id,
      name: p.name,
      slug: p.customPermalink || `product/${p.slug}`,
      score: Math.max(20, 100 - problems.length * 18),
      issues: problems,
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    baseUrl,
    overallScore: calcScore(),
    engineScores: {
      google: calcScore('Google'),
      bing: calcScore('Bing'),
      yahoo: calcScore('Yahoo'),
      yandex: calcScore('Yandex'),
    },
    counts: {
      sitemapUrls: sitemapEntries.length,
      publishedProducts: publishedProducts.length,
      publishedPages: publishedPages.length,
      activeBrokenLinks: brokenState.issues.length,
      repairedLinksTotal: brokenState.history.filter((h) => h.status === 'repaired').length,
      removedLinksTotal: brokenState.history.filter((h) => h.status === 'removed').length,
      totalSubmissions: submissionLogs.length,
    },
    checklist,
    productIssues,
    lastSitemapGeneratedAt: seo.lastSitemapGeneratedAt || null,
    lastRobotsGeneratedAt: seo.lastRobotsGeneratedAt || null,
    lastBrokenLinkScanAt: brokenState.lastScanAt || seo.lastBrokenLinkScanAt || null,
    lastAutoCleanAt: brokenState.lastAutoCleanAt || seo.lastAutoCleanAt || null,
  };
}

export function formatSeoReportCsv(report: SeoAuditReport, brokenIssues: BrokenLinkIssue[]): string {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    ['Section', 'Item', 'Status/Score', 'Engines/Source', 'Details'].map(esc).join(','),
    ['Summary', 'Overall SEO Score', `${report.overallScore}/100`, 'All Engines', report.baseUrl].map(esc).join(','),
    ['Summary', 'Google Search Score', `${report.engineScores.google}/100`, 'Google', ''].map(esc).join(','),
    ['Summary', 'Bing Search Score', `${report.engineScores.bing}/100`, 'Bing', ''].map(esc).join(','),
    ['Summary', 'Yahoo Search Score', `${report.engineScores.yahoo}/100`, 'Yahoo', ''].map(esc).join(','),
    ['Summary', 'Yandex Search Score', `${report.engineScores.yandex}/100`, 'Yandex', ''].map(esc).join(','),
    ...report.checklist.map((c) =>
      ['Checklist', c.label, c.passed ? 'PASS' : 'NEEDS ACTION', c.engines.join(' / '), c.recommendation]
        .map(esc)
        .join(','),
    ),
    ...report.productIssues.map((p) =>
      [
        'Product SEO',
        p.name,
        `${p.score}/100`,
        `/${p.slug}`,
        p.issues.length ? p.issues.join('; ') : 'Optimized',
      ]
        .map(esc)
        .join(','),
    ),
    ...brokenIssues.map((b) =>
      ['Broken Link', b.url, b.status.toUpperCase(), b.sourceLabel, `${b.reason} (detected ${b.firstDetectedAt})`]
        .map(esc)
        .join(','),
    ),
  ];
  return lines.join('\n');
}

export function formatSeoReportHtml(
  report: SeoAuditReport,
  brokenIssues: BrokenLinkIssue[],
  siteName: string,
): string {
  const esc = (s: unknown) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>SEO &amp; Broken Link Report — ${esc(siteName)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #1f1a16; background: #faf7f2; margin: 24px; line-height: 1.5; }
  h1, h2 { color: #7a241d; margin-top: 24px; }
  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin: 16px 0; }
  .card { background: #fff; border: 1px solid #e4d9c8; border-radius: 8px; padding: 14px; }
  .score { font-size: 28px; font-weight: 700; color: #1f1a16; }
  table { width: 100%; border-collapse: collapse; background: #fff; margin-top: 10px; font-size: 13px; }
  th, td { border: 1px solid #e4d9c8; padding: 8px 10px; text-align: left; }
  th { background: #f3ece1; }
  .pass { color: #166534; font-weight: 700; }
  .fail { color: #991b1b; font-weight: 700; }
</style>
</head>
<body>
<h1>SEO &amp; Broken Link Report — ${esc(siteName)}</h1>
<p>Generated: ${esc(report.generatedAt)} · Base URL: <code>${esc(report.baseUrl)}</code></p>
<div class="cards">
  <div class="card"><div>Overall Score</div><div class="score">${report.overallScore}/100</div></div>
  <div class="card"><div>Google Search</div><div class="score">${report.engineScores.google}/100</div></div>
  <div class="card"><div>Bing Search</div><div class="score">${report.engineScores.bing}/100</div></div>
  <div class="card"><div>Yahoo Search</div><div class="score">${report.engineScores.yahoo}/100</div></div>
  <div class="card"><div>Yandex Search</div><div class="score">${report.engineScores.yandex}/100</div></div>
  <div class="card"><div>Active Broken Links</div><div class="score">${report.counts.activeBrokenLinks}</div></div>
</div>
<h2>Search Engine Readiness Checklist</h2>
<table><thead><tr><th>Check</th><th>Status</th><th>Engines</th><th>Recommendation</th></tr></thead><tbody>
${report.checklist.map((c) => `<tr><td>${esc(c.label)}</td><td class="${c.passed ? 'pass' : 'fail'}">${c.passed ? 'PASS' : 'ACTION NEEDED'}</td><td>${esc(c.engines.join(', '))}</td><td>${esc(c.recommendation)}</td></tr>`).join('')}
</tbody></table>
<h2>Broken Links (${brokenIssues.length})</h2>
<table><thead><tr><th>URL</th><th>Source</th><th>Reason</th><th>Suggested Repair</th></tr></thead><tbody>
${brokenIssues.length ? brokenIssues.map((b) => `<tr><td><code>${esc(b.url)}</code></td><td>${esc(b.sourceLabel)}</td><td>${esc(b.reason)}</td><td>${esc(b.suggestedRepair || 'Auto-remove after 24h')}</td></tr>`).join('') : '<tr><td colspan="4">No broken links found.</td></tr>'}
</tbody></table>
<h2>Product SEO Audit</h2>
<table><thead><tr><th>Product</th><th>URL</th><th>Score</th><th>Issues</th></tr></thead><tbody>
${report.productIssues.map((p) => `<tr><td>${esc(p.name)}</td><td>/${esc(p.slug)}</td><td>${p.score}/100</td><td>${esc(p.issues.join(', ') || 'Fully Optimized')}</td></tr>`).join('')}
</tbody></table>
</body>
</html>`;
}
