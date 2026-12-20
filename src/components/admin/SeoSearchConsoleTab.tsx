import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCode,
  Globe,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  Wrench,
  XCircle,
} from 'lucide-react';
import {useCallback, useEffect, useState} from 'react';
import type {
  BrokenLinkIssue,
  SeoAuditReport,
  SeoSubmissionLog,
  SeoSuiteConfig,
} from '../../lib/storeTypes.ts';

interface SeoSearchConsoleTabProps {
  token: string;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
}

type SubView = 'overview' | 'settings' | 'broken' | 'files' | 'submissions' | 'products';

export function SeoSearchConsoleTab({token, onFeedback, onError}: SeoSearchConsoleTabProps) {
  const [subView, setSubView] = useState<SubView>('overview');
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string>('');
  const [siteUrl, setSiteUrl] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [seo, setSeo] = useState<SeoSuiteConfig>({});
  const [report, setReport] = useState<SeoAuditReport | null>(null);
  const [brokenIssues, setBrokenIssues] = useState<BrokenLinkIssue[]>([]);
  const [brokenHistory, setBrokenHistory] = useState<BrokenLinkIssue[]>([]);
  const [submissions, setSubmissions] = useState<SeoSubmissionLog[]>([]);
  const [sitemapPreview, setSitemapPreview] = useState('');
  const [robotsPreview, setRobotsPreview] = useState('');
  const [manualUrl, setManualUrl] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/seo/overview', {
        headers: {Authorization: `Bearer ${token}`},
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Could not load SEO overview.');
        return;
      }
      setSiteUrl(data.siteUrl || '');
      setBaseUrl(data.baseUrl || '');
      setSeo(data.seo || {});
      setReport(data.report || null);
      setBrokenIssues(data.brokenIssues || []);
      setBrokenHistory(data.brokenHistory || []);
      setSubmissions(data.submissions || []);
      setSitemapPreview(data.sitemapPreview || '');
      setRobotsPreview(data.robotsPreview || '');
    } catch {
      onError('Network error while loading SEO overview.');
    } finally {
      setLoading(false);
    }
  }, [token, onError]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  async function saveConfig() {
    setBusyAction('save');
    try {
      const res = await fetch('/api/admin/seo/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({siteUrl, seo}),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Failed to save SEO settings.');
        return;
      }
      setSiteUrl(data.siteUrl || '');
      setSeo(data.seo || {});
      setReport(data.report || null);
      setSitemapPreview(data.sitemapPreview || '');
      setRobotsPreview(data.robotsPreview || '');
      onFeedback(data.message || 'SEO settings saved.');
    } catch {
      onError('Network error saving SEO settings.');
    } finally {
      setBusyAction('');
    }
  }

  async function generateFiles() {
    setBusyAction('generate');
    try {
      const res = await fetch('/api/admin/seo/generate-files', {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Failed to generate sitemap.xml and robots.txt.');
        return;
      }
      setSitemapPreview(data.sitemapPreview || '');
      setRobotsPreview(data.robotsPreview || '');
      setReport(data.report || null);
      onFeedback(data.message || 'Generated sitemap.xml and robots.txt.');
    } catch {
      onError('Network error generating SEO files.');
    } finally {
      setBusyAction('');
    }
  }

  async function submitUrls(urls?: string[]) {
    setBusyAction('submit');
    try {
      const res = await fetch('/api/admin/seo/submit-urls', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(urls && urls.length ? {urls} : {}),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Failed to submit URLs.');
        return;
      }
      setSubmissions(data.submissions || []);
      setReport(data.report || null);
      if (urls?.length) setManualUrl('');
      onFeedback(data.message || 'Submitted URLs to search engines.');
    } catch {
      onError('Network error submitting URLs.');
    } finally {
      setBusyAction('');
    }
  }

  async function scanLinks() {
    setBusyAction('scan');
    try {
      const res = await fetch('/api/admin/seo/scan-broken-links', {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Broken link scan failed.');
        return;
      }
      setBrokenIssues(data.brokenIssues || []);
      setBrokenHistory(data.brokenHistory || []);
      setReport(data.report || null);
      onFeedback(data.message || 'Broken link scan completed.');
    } catch {
      onError('Network error scanning broken links.');
    } finally {
      setBusyAction('');
    }
  }

  async function repairLinks(ids?: string[]) {
    setBusyAction('repair');
    try {
      const res = await fetch('/api/admin/seo/repair-broken-links', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(ids ? {ids} : {}),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Failed to repair broken links.');
        return;
      }
      setBrokenIssues(data.brokenIssues || []);
      setBrokenHistory(data.brokenHistory || []);
      setReport(data.report || null);
      onFeedback(data.message || 'Auto-repair completed.');
    } catch {
      onError('Network error repairing links.');
    } finally {
      setBusyAction('');
    }
  }

  async function removeLinks(ids?: string[]) {
    setBusyAction('remove');
    try {
      const res = await fetch('/api/admin/seo/remove-broken-links', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(ids ? {ids} : {}),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Failed to remove broken links.');
        return;
      }
      setBrokenIssues(data.brokenIssues || []);
      setBrokenHistory(data.brokenHistory || []);
      setReport(data.report || null);
      onFeedback(data.message || 'Removed broken links.');
    } catch {
      onError('Network error removing broken links.');
    } finally {
      setBusyAction('');
    }
  }

  async function downloadReport(format: 'html' | 'csv' | 'json') {
    try {
      const res = await fetch(`/api/admin/seo/report/download?format=${format}`, {
        headers: {Authorization: `Bearer ${token}`},
      });
      if (!res.ok) {
        onError('Could not download SEO report.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `seo-report-${new Date().toISOString().slice(0, 10)}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onFeedback(`Downloaded ${format.toUpperCase()} SEO report.`);
    } catch {
      onError('Network error downloading report.');
    }
  }

  function downloadTextFile(filename: string, content: string, mime: string) {
    const blob = new Blob([content], {type: mime});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function scoreBadgeColor(score: number): string {
    if (score >= 85) return 'text-[#166534] bg-[#DCFCE7] border-[#BBF7D0]';
    if (score >= 60) return 'text-[#92400E] bg-[#FEF3C7] border-[#FDE68A]';
    return 'text-[#991B1B] bg-[#FEE2E2] border-[#FECACA]';
  }

  if (loading && !report) {
    return (
      <div className="p-8 rounded-xl bg-white border border-[#E4D9C8] text-sm text-[#6B5E52]">
        Loading SEO &amp; Search Console engine…
      </div>
    );
  }

  const titleLen = (seo.defaultMetaTitle || '').trim().length;
  const descLen = (seo.defaultMetaDescription || '').trim().length;

  return (
    <div className="space-y-5">
      {/* Header & Primary Action Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            SEO, Search Engines &amp; Broken Links
          </h1>
          <p className="text-sm text-[#6B5E52]">
            Optimize rankings across Google, Bing, Yahoo &amp; Yandex with auto-submitted new links (IndexNow), dynamic sitemap.xml &amp; robots.txt, JSON-LD structured data, and 24-hour broken link cleanup.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={() => void generateFiles()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#D9CBB6] hover:bg-[#F5EFE6] text-xs font-semibold text-[#1F1A16] cursor-pointer disabled:opacity-50"
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>{busyAction === 'generate' ? 'Generating…' : 'Generate sitemap & robots'}</span>
          </button>
          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={() => void submitUrls()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#7A241D] hover:bg-[#5E1A15] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{busyAction === 'submit' ? 'Submitting…' : 'Submit All Links'}</span>
          </button>
          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={() => void scanLinks()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1F4E2C] hover:bg-[#173A21] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busyAction === 'scan' ? 'animate-spin' : ''}`} />
            <span>{busyAction === 'scan' ? 'Scanning…' : 'Scan Broken Links'}</span>
          </button>
        </div>
      </div>

      {/* Engine Score Cards */}
      {report && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            {label: 'Overall SEO', score: report.overallScore, sub: `${report.counts.sitemapUrls} URLs`},
            {label: 'Google Search', score: report.engineScores.google, sub: 'Sitemap + JSON-LD'},
            {label: 'Bing Search', score: report.engineScores.bing, sub: 'IndexNow + Meta'},
            {label: 'Yahoo Search', score: report.engineScores.yahoo, sub: 'Bing/Slurp + Meta'},
            {label: 'Yandex Search', score: report.engineScores.yandex, sub: 'IndexNow + Host'},
          ].map((c) => (
            <div key={c.label} className="p-3.5 rounded-xl bg-white border border-[#E4D9C8] space-y-1">
              <div className="text-[11px] font-semibold text-[#6B5E52]">{c.label}</div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-[#1F1A16] tabular-nums">{c.score}</span>
                <span className="text-xs text-[#8A7D70]">/100</span>
              </div>
              <span className={`inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded border ${scoreBadgeColor(c.score)}`}>
                {c.sub}
              </span>
            </div>
          ))}
          <div className="p-3.5 rounded-xl bg-white border border-[#E4D9C8] space-y-1">
            <div className="text-[11px] font-semibold text-[#6B5E52]">Broken Links</div>
            <div className="text-2xl font-bold text-[#1F1A16] tabular-nums">
              {report.counts.activeBrokenLinks}
            </div>
            <div className="text-[10px] text-[#6B5E52]">
              {report.counts.repairedLinksTotal} repaired · {report.counts.removedLinksTotal} removed
            </div>
          </div>
        </div>
      )}

      {/* Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E4D9C8] pb-2">
        {(
          [
            {id: 'overview', label: 'Checklist & Report'},
            {id: 'settings', label: 'Search Engine Setup'},
            {id: 'broken', label: `Broken Links (${brokenIssues.length})`},
            {id: 'files', label: 'sitemap.xml & robots.txt'},
            {id: 'submissions', label: `Auto-Submit Logs (${submissions.length})`},
            {id: 'products', label: 'Product SEO Audit'},
          ] as Array<{id: SubView; label: string}>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubView(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
              subView === tab.id
                ? 'bg-[#7A241D] text-white'
                : 'bg-white border border-[#E4D9C8] text-[#4A3F35] hover:bg-[#FAF7F2]'
            }`}
          >
            {tab.label}
          </button>
        ))}

        <div className="ml-auto flex items-center gap-1.5">
          {(['html', 'csv', 'json'] as const).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => void downloadReport(fmt)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#D9CBB6] hover:bg-[#F3ECE1] text-[11px] font-semibold text-[#5B4031] cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span>{fmt.toUpperCase()} Report</span>
            </button>
          ))}
        </div>
      </div>

      {/* Overview & Checklist */}
      {subView === 'overview' && report && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-white border border-[#E4D9C8] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <div className="font-semibold text-[#1F1A16] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#166534]" />
                <span>Automatic 24-Hour Maintenance &amp; Real-Time Link Indexing</span>
              </div>
              <p className="text-[#6B5E52]">
                Auto-Submit New Links: <strong>{seo.autoSubmitNewLinks !== false ? 'ON' : 'OFF'}</strong> · Auto-Repair Broken Links: <strong>{seo.autoRepairBrokenLinks !== false ? 'ON' : 'OFF'}</strong> · Auto-Remove Broken Links Every 24h: <strong>{seo.autoRemoveBrokenLinks24h !== false ? 'ON' : 'OFF'}</strong>
              </p>
              <p className="text-[11px] text-[#8A7D70]">
                Last Scan: {report.lastBrokenLinkScanAt ? new Date(report.lastBrokenLinkScanAt).toLocaleString() : 'Never'} · Last 24h Auto-Clean: {report.lastAutoCleanAt ? new Date(report.lastAutoCleanAt).toLocaleString() : 'Scheduled (every 24h)'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="/sitemap.xml"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#FAF7F2] border border-[#E4D9C8] font-semibold text-[#7A241D]"
              >
                <ExternalLink className="w-3 h-3" />
                /sitemap.xml
              </a>
              <a
                href="/robots.txt"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#FAF7F2] border border-[#E4D9C8] font-semibold text-[#7A241D]"
              >
                <ExternalLink className="w-3 h-3" />
                /robots.txt
              </a>
            </div>
          </div>

          <div className="rounded-xl border border-[#E4D9C8] bg-white overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#FAF7F2] border-b border-[#E4D9C8] text-[#4A3F35]">
                <tr>
                  <th className="text-left px-3.5 py-2.5 font-semibold">Check</th>
                  <th className="text-left px-3.5 py-2.5 font-semibold">Status</th>
                  <th className="text-left px-3.5 py-2.5 font-semibold">Engines</th>
                  <th className="text-left px-3.5 py-2.5 font-semibold">Recommendation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3ECE1]">
                {report.checklist.map((item) => (
                  <tr key={item.id}>
                    <td className="px-3.5 py-2.5 font-medium text-[#1F1A16]">{item.label}</td>
                    <td className="px-3.5 py-2.5">
                      {item.passed ? (
                        <span className="inline-flex items-center gap-1 text-[#166534] font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#991B1B] font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" /> ACTION
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 text-[#6B5E52]">{item.engines.join(', ')}</td>
                    <td className="px-3.5 py-2.5 text-[#4A3F35]">{item.recommendation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Search Engine Settings */}
      {subView === 'settings' && (
        <div className="p-5 rounded-xl bg-white border border-[#E4D9C8] space-y-5 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block font-semibold text-[#4A3F35] mb-1">
                Canonical Live Domain URL (used in sitemap.xml, robots.txt, canonical &amp; IndexNow)
              </label>
              <input
                type="url"
                value={siteUrl}
                onChange={(e) => setSiteUrl(e.target.value)}
                placeholder="https://yourdomain.com"
                className="w-full px-3 py-2 rounded border border-[#E4D9C8] bg-[#FAF7F2] font-mono-tabular"
              />
            </div>

            <div>
              <label className="flex justify-between font-semibold text-[#4A3F35] mb-1">
                <span>Default Meta Title</span>
                <span className={titleLen >= 30 && titleLen <= 60 ? 'text-[#166534]' : 'text-[#92400E]'}>
                  {titleLen}/60 chars
                </span>
              </label>
              <input
                type="text"
                value={seo.defaultMetaTitle || ''}
                onChange={(e) => setSeo({...seo, defaultMetaTitle: e.target.value})}
                placeholder="Petals Crystal Store — Sacred Rudraksha & Brass Idols"
                className="w-full px-3 py-2 rounded border border-[#E4D9C8] bg-[#FAF7F2]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#4A3F35] mb-1">Default Keywords</label>
              <input
                type="text"
                value={seo.defaultKeywords || ''}
                onChange={(e) => setSeo({...seo, defaultKeywords: e.target.value})}
                placeholder="rudraksha, brass idols, temple decor, sacred artifacts"
                className="w-full px-3 py-2 rounded border border-[#E4D9C8] bg-[#FAF7F2]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="flex justify-between font-semibold text-[#4A3F35] mb-1">
                <span>Default Meta Description</span>
                <span className={descLen >= 120 && descLen <= 160 ? 'text-[#166534]' : 'text-[#92400E]'}>
                  {descLen}/160 chars
                </span>
              </label>
              <textarea
                rows={2}
                value={seo.defaultMetaDescription || ''}
                onChange={(e) => setSeo({...seo, defaultMetaDescription: e.target.value})}
                placeholder="Shop handcrafted brass idols, lab-certified Nepali Rudraksha beads, and sacred temple artifacts with fast worldwide shipping."
                className="w-full px-3 py-2 rounded border border-[#E4D9C8] bg-[#FAF7F2]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#4A3F35] mb-1">Google Search Console Verification Code</label>
              <input
                type="text"
                value={seo.googleVerification || ''}
                onChange={(e) => setSeo({...seo, googleVerification: e.target.value})}
                placeholder="Paste google-site-verification content value"
                className="w-full px-3 py-2 rounded border border-[#E4D9C8] bg-[#FAF7F2] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#4A3F35] mb-1">Bing &amp; Yahoo Webmaster Verification (msvalidate.01)</label>
              <input
                type="text"
                value={seo.bingVerification || ''}
                onChange={(e) => setSeo({...seo, bingVerification: e.target.value})}
                placeholder="Paste msvalidate.01 token"
                className="w-full px-3 py-2 rounded border border-[#E4D9C8] bg-[#FAF7F2] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#4A3F35] mb-1">Yahoo Legacy Verification Key (y_key, optional)</label>
              <input
                type="text"
                value={seo.yahooVerification || ''}
                onChange={(e) => setSeo({...seo, yahooVerification: e.target.value})}
                placeholder="Optional y_key token"
                className="w-full px-3 py-2 rounded border border-[#E4D9C8] bg-[#FAF7F2] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#4A3F35] mb-1">Yandex Webmaster Verification Code</label>
              <input
                type="text"
                value={seo.yandexVerification || ''}
                onChange={(e) => setSeo({...seo, yandexVerification: e.target.value})}
                placeholder="Paste yandex-verification content value"
                className="w-full px-3 py-2 rounded border border-[#E4D9C8] bg-[#FAF7F2] font-mono-tabular"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#4A3F35] mb-1">OpenGraph / Social Share Image URL</label>
              <input
                type="text"
                value={seo.ogImageUrl || ''}
                onChange={(e) => setSeo({...seo, ogImageUrl: e.target.value})}
                placeholder="/uploads/og-banner.jpg"
                className="w-full px-3 py-2 rounded border border-[#E4D9C8] bg-[#FAF7F2]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#4A3F35] mb-1">Twitter / X Handle (optional)</label>
              <input
                type="text"
                value={seo.twitterHandle || ''}
                onChange={(e) => setSeo({...seo, twitterHandle: e.target.value})}
                placeholder="@yourstore"
                className="w-full px-3 py-2 rounded border border-[#E4D9C8] bg-[#FAF7F2]"
              />
            </div>
          </div>

          {/* IndexNow Key */}
          <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-semibold text-[#1F1A16] flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#7A241D]" />
                <span>IndexNow Verification Key (Bing, Yahoo &amp; Yandex instant indexing)</span>
              </div>
              <div className="font-mono-tabular text-[11px] text-[#6B5E52] mt-0.5">
                {baseUrl}/{seo.indexNowKey || 'generated'}.txt
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (seo.indexNowKey) {
                    void navigator.clipboard?.writeText(seo.indexNowKey);
                    onFeedback('Copied IndexNow key.');
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-[#E4D9C8] font-semibold cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Copy Key
              </button>
              <a
                href={`/${seo.indexNowKey}.txt`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-[#E4D9C8] font-semibold text-[#7A241D]"
              >
                <ExternalLink className="w-3 h-3" /> Verify File
              </a>
            </div>
          </div>

          {/* Automation Toggles */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              {
                key: 'autoSubmitNewLinks' as const,
                title: 'Auto-Submit New & Updated Links',
                desc: 'Automatically pushes new/edited products & categories to Bing, Yahoo & Yandex via IndexNow and updates sitemap.xml.',
              },
              {
                key: 'autoRepairBrokenLinks' as const,
                title: 'Auto-Repair Broken Links',
                desc: 'Matches renamed slugs, missing leading slashes & fallback gallery images automatically.',
              },
              {
                key: 'autoRemoveBrokenLinks24h' as const,
                title: 'Auto-Remove Broken Links (24h)',
                desc: 'Scans and removes permanently dead menu items, gallery URLs & dead hrefs automatically every 24 hours.',
              },
              {
                key: 'enableStructuredData' as const,
                title: 'Schema.org JSON-LD Rich Snippets',
                desc: 'Outputs Organization, WebSite SearchAction, Product, Offer & BreadcrumbList schema.',
              },
              {
                key: 'enableHreflang' as const,
                title: 'Hreflang (English & Hindi)',
                desc: 'Adds alternate hreflang tags (en, hi, x-default) to head and sitemap.xml.',
              },
              {
                key: 'robotsAllowAiCrawlers' as const,
                title: 'Allow AI Search Crawlers in robots.txt',
                desc: 'Uncheck to block GPTBot & CCBot in robots.txt while keeping Google/Bing/Yahoo/Yandex allowed.',
              },
            ].map((t) => (
              <label key={t.key} className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={seo[t.key] !== false}
                  onChange={(e) => setSeo({...seo, [t.key]: e.target.checked})}
                  className="mt-0.5 accent-[#7A241D]"
                />
                <span>
                  <strong className="block text-[#1F1A16]">{t.title}</strong>
                  <span className="text-[#6B5E52]">{t.desc}</span>
                </span>
              </label>
            ))}
          </div>

          <div>
            <label className="block font-semibold text-[#4A3F35] mb-1">
              Custom robots.txt Rules (optional, appended below standard crawler rules)
            </label>
            <textarea
              rows={3}
              value={seo.robotsCustomRules || ''}
              onChange={(e) => setSeo({...seo, robotsCustomRules: e.target.value})}
              placeholder="Disallow: /private-promo/"
              className="w-full px-3 py-2 rounded border border-[#E4D9C8] bg-[#FAF7F2] font-mono-tabular"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={busyAction === 'save'}
              onClick={() => void saveConfig()}
              className="px-5 py-2.5 rounded-lg bg-[#7A241D] hover:bg-[#5E1A15] text-white font-semibold cursor-pointer disabled:opacity-50"
            >
              {busyAction === 'save' ? 'Saving & Regenerating…' : 'Save SEO Settings & Regenerate Files'}
            </button>
          </div>
        </div>
      )}

      {/* Broken Links Scanner, Repair & 24h Removal */}
      {subView === 'broken' && (
        <div className="space-y-4 text-xs">
          <div className="p-4 rounded-xl bg-white border border-[#E4D9C8] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-sm text-[#1F1A16]">
                Broken Link Repair &amp; 24-Hour Auto-Removal
              </h3>
              <p className="text-[#6B5E52]">
                Checks menu items, submenus, categories, product images, galleries, external URLs, product descriptions, and CMS pages.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => void scanLinks()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#D9CBB6] font-semibold cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${busyAction === 'scan' ? 'animate-spin' : ''}`} />
                Scan Now
              </button>
              <button
                type="button"
                disabled={Boolean(busyAction) || brokenIssues.length === 0}
                onClick={() => void repairLinks()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1F4E2C] text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                <Wrench className="w-3.5 h-3.5" />
                Auto-Repair All
              </button>
              <button
                type="button"
                disabled={Boolean(busyAction) || brokenIssues.length === 0}
                onClick={() => void removeLinks()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#991B1B] text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove All Broken
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[#E4D9C8] bg-white overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#FAF7F2] border-b border-[#E4D9C8] text-[#4A3F35]">
                <tr>
                  <th className="text-left px-3 py-2.5 font-semibold">Broken URL</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Source</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Reason</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Suggested Repair</th>
                  <th className="text-right px-3 py-2.5 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3ECE1]">
                {brokenIssues.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-[#166534] font-semibold">
                      No active broken links detected. Click &ldquo;Scan Now&rdquo; to re-check your entire store.
                    </td>
                  </tr>
                ) : (
                  brokenIssues.map((issue) => (
                    <tr key={issue.id}>
                      <td className="px-3 py-2.5 font-mono-tabular text-[#991B1B] break-all max-w-xs">{issue.url}</td>
                      <td className="px-3 py-2.5 text-[#1F1A16]">{issue.sourceLabel}</td>
                      <td className="px-3 py-2.5 text-[#6B5E52]">{issue.reason}</td>
                      <td className="px-3 py-2.5 font-mono-tabular text-[#166534]">
                        {issue.suggestedRepair || <span className="text-[#8A7D70] font-sans">Auto-remove</span>}
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1.5">
                        {issue.suggestedRepair && (
                          <button
                            type="button"
                            onClick={() => void repairLinks([issue.id])}
                            className="px-2 py-1 rounded bg-[#DCFCE7] text-[#166534] font-semibold cursor-pointer"
                          >
                            Repair
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void removeLinks([issue.id])}
                          className="px-2 py-1 rounded bg-[#FEE2E2] text-[#991B1B] font-semibold cursor-pointer"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {brokenHistory.length > 0 && (
            <div className="rounded-xl border border-[#E4D9C8] bg-white overflow-x-auto">
              <div className="px-3.5 py-2.5 bg-[#FAF7F2] border-b border-[#E4D9C8] font-semibold text-[#4A3F35]">
                Recent Repaired &amp; Removed History ({brokenHistory.length})
              </div>
              <table className="w-full text-xs">
                <tbody className="divide-y divide-[#F3ECE1]">
                  {brokenHistory.slice(0, 25).map((h, idx) => (
                    <tr key={`${h.id}-${idx}`}>
                      <td className="px-3 py-2 font-semibold uppercase text-[10px]">
                        <span className={h.status === 'repaired' ? 'text-[#166534]' : 'text-[#92400E]'}>
                          {h.status}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono-tabular break-all">{h.url}</td>
                      <td className="px-3 py-2 text-[#6B5E52]">{h.sourceLabel}</td>
                      <td className="px-3 py-2 text-[#8A7D70]">{new Date(h.lastCheckedAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* sitemap.xml & robots.txt */}
      {subView === 'files' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-[#E4D9C8] bg-white overflow-hidden">
            <div className="px-4 py-3 bg-[#FAF7F2] border-b border-[#E4D9C8] flex items-center justify-between gap-2">
              <span className="font-semibold text-[#1F1A16]">Live /sitemap.xml</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => downloadTextFile('sitemap.xml', sitemapPreview, 'application/xml')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-[#E4D9C8] font-semibold cursor-pointer"
                >
                  <Download className="w-3 h-3" /> Download
                </button>
                <a
                  href="/sitemap.xml"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-[#E4D9C8] font-semibold text-[#7A241D]"
                >
                  <ExternalLink className="w-3 h-3" /> Open
                </a>
              </div>
            </div>
            <pre className="p-3.5 max-h-[420px] overflow-auto text-[11px] font-mono-tabular text-[#1F1A16] bg-[#FCFAF7]">
              {sitemapPreview}
            </pre>
          </div>

          <div className="rounded-xl border border-[#E4D9C8] bg-white overflow-hidden">
            <div className="px-4 py-3 bg-[#FAF7F2] border-b border-[#E4D9C8] flex items-center justify-between gap-2">
              <span className="font-semibold text-[#1F1A16]">Live /robots.txt</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => downloadTextFile('robots.txt', robotsPreview, 'text/plain')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-[#E4D9C8] font-semibold cursor-pointer"
                >
                  <Download className="w-3 h-3" /> Download
                </button>
                <a
                  href="/robots.txt"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-[#E4D9C8] font-semibold text-[#7A241D]"
                >
                  <ExternalLink className="w-3 h-3" /> Open
                </a>
              </div>
            </div>
            <pre className="p-3.5 max-h-[420px] overflow-auto text-[11px] font-mono-tabular text-[#1F1A16] bg-[#FCFAF7]">
              {robotsPreview}
            </pre>
          </div>
        </div>
      )}

      {/* Auto-Submit History & Manual Submit */}
      {subView === 'submissions' && (
        <div className="space-y-4 text-xs">
          <div className="p-4 rounded-xl bg-white border border-[#E4D9C8] flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              placeholder="/product/your-new-slug or https://yourdomain.com/page"
              className="flex-1 min-w-[240px] px-3 py-2 rounded border border-[#E4D9C8] bg-[#FAF7F2] font-mono-tabular"
            />
            <button
              type="button"
              disabled={Boolean(busyAction) || !manualUrl.trim()}
              onClick={() => void submitUrls([manualUrl.trim()])}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7A241D] text-white font-semibold cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> Submit URL Now
            </button>
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => void submitUrls()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-[#D9CBB6] font-semibold cursor-pointer disabled:opacity-50"
            >
              Submit Entire Sitemap
            </button>
          </div>

          <div className="space-y-2.5">
            {submissions.length === 0 ? (
              <div className="p-6 rounded-xl bg-white border border-[#E4D9C8] text-center text-[#6B5E52]">
                No search engine submission logs yet. New/updated products and categories automatically log submissions here.
              </div>
            ) : (
              submissions.map((s) => (
                <div key={s.id} className="p-3.5 rounded-xl bg-white border border-[#E4D9C8] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-tabular font-semibold text-[#1F1A16] break-all">{s.url}</span>
                    <span className="text-[11px] text-[#6B5E52]">
                      {s.action.toUpperCase()} · {new Date(s.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                    {s.engines.map((eng, idx) => (
                      <div
                        key={idx}
                        className={`px-2.5 py-1.5 rounded border text-[11px] flex items-start gap-1.5 ${
                          eng.ok
                            ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                            : 'bg-[#FEF3C7]/40 border-[#FDE68A] text-[#92400E]'
                        }`}
                      >
                        {eng.ok ? (
                          <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        )}
                        <span>
                          <strong>{eng.engine}:</strong> {eng.detail}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Product SEO Audit */}
      {subView === 'products' && report && (
        <div className="rounded-xl border border-[#E4D9C8] bg-white overflow-x-auto text-xs">
          <table className="w-full">
            <thead className="bg-[#FAF7F2] border-b border-[#E4D9C8] text-[#4A3F35]">
              <tr>
                <th className="text-left px-3.5 py-2.5 font-semibold">Product</th>
                <th className="text-left px-3.5 py-2.5 font-semibold">URL Slug</th>
                <th className="text-left px-3.5 py-2.5 font-semibold">Score</th>
                <th className="text-left px-3.5 py-2.5 font-semibold">Optimization Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3ECE1]">
              {report.productIssues.map((p) => (
                <tr key={p.productId}>
                  <td className="px-3.5 py-2.5 font-medium text-[#1F1A16]">{p.name}</td>
                  <td className="px-3.5 py-2.5 font-mono-tabular text-[#6B5E52]">/{p.slug}</td>
                  <td className="px-3.5 py-2.5">
                    <span className={`inline-block px-2 py-0.5 rounded border font-semibold ${scoreBadgeColor(p.score)}`}>
                      {p.score}/100
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 text-[#4A3F35]">
                    {p.issues.length ? p.issues.join(' · ') : 'Fully optimized'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
