import {
  ArrowDown,
  ArrowUp,
  Code2,
  Eye,
  GripVertical,
  LayoutTemplate,
  Monitor,
  Plus,
  RefreshCw,
  Save,
  Send,
  Smartphone,
  Trash2,
} from 'lucide-react';
import {useCallback, useEffect, useState, type FormEvent} from 'react';
import {
  DEFAULT_EMAIL_LAYOUT_CONFIG,
  EMAIL_HEADER_FOOTER_PRESETS,
  EMAIL_TEST_SCENARIOS,
  sanitizeEmailLayoutConfig,
  type EmailTestScenarioId,
} from '../../lib/emailLayoutPresets.ts';
import type {
  EmailLayoutBlock,
  EmailTemplateLayoutConfig,
  StoreSettings,
} from '../../lib/storeTypes.ts';

interface EmailTemplateBuilderCardProps {
  token: string;
  settings: StoreSettings;
  setSettings: (next: StoreSettings) => void;
  savingSettings: boolean;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
  onRefreshAdminData: () => Promise<void>;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
  onOpenShortcodes?: () => void;
}

export function EmailTemplateBuilderCard({
  token,
  settings,
  setSettings,
  savingSettings,
  onSaveSettings,
  onRefreshAdminData,
  onFeedback,
  onError,
  onOpenShortcodes,
}: EmailTemplateBuilderCardProps) {
  const layout: EmailTemplateLayoutConfig = sanitizeEmailLayoutConfig(
    settings.email.emailLayout || DEFAULT_EMAIL_LAYOUT_CONFIG,
  );

  const [scenario, setScenario] = useState<EmailTestScenarioId>('order_confirmation');
  const [testNote, setTestNote] = useState(
    'Sample test note: Checking header, product table thumbnails, and footer alignment.',
  );
  const [testRecipient, setTestRecipient] = useState(
    settings.email.adminAlertEmail || settings.email.fromEmail || '',
  );
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [previewSubject, setPreviewSubject] = useState('');
  const [previewHtml, setPreviewHtml] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);

  const [dragSection, setDragSection] = useState<'header' | 'footer' | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  function updateLayout(patch: Partial<EmailTemplateLayoutConfig>) {
    const nextLayout = sanitizeEmailLayoutConfig({
      ...layout,
      ...patch,
    });
    setSettings({
      ...settings,
      email: {
        ...settings.email,
        emailLayout: nextLayout,
      },
    });
  }

  function applyPreset(presetId: string) {
    const p = EMAIL_HEADER_FOOTER_PRESETS.find((item) => item.id === presetId);
    if (!p) return;
    updateLayout({
      presetId: p.id,
      accentColor: p.accentColor,
      bodyBgColor: p.bodyBgColor,
      cardBgColor: p.cardBgColor,
      textColor: p.textColor,
      tableHeaderBgColor: p.tableHeaderBgColor,
      tableHeaderTextColor: p.tableHeaderTextColor,
      headerBgColor: p.headerBgColor,
      headerTextColor: p.headerTextColor,
      footerBgColor: p.footerBgColor,
      footerTextColor: p.footerTextColor,
    });
  }

  function reorderBlocks(section: 'header' | 'footer', fromIdx: number, toIdx: number) {
    if (fromIdx === toIdx) return;
    const list =
      section === 'header' ? [...layout.headerBlocks] : [...layout.footerBlocks];
    if (fromIdx < 0 || toIdx < 0 || fromIdx >= list.length || toIdx >= list.length) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    updateLayout(section === 'header' ? {headerBlocks: list} : {footerBlocks: list});
  }

  function updateBlock(
    section: 'header' | 'footer',
    idx: number,
    patch: Partial<EmailLayoutBlock>,
  ) {
    const list =
      section === 'header' ? [...layout.headerBlocks] : [...layout.footerBlocks];
    list[idx] = {...list[idx], ...patch};
    updateLayout(section === 'header' ? {headerBlocks: list} : {footerBlocks: list});
  }

  function addCustomBlock(section: 'header' | 'footer') {
    const newBlock: EmailLayoutBlock = {
      id: `${section === 'header' ? 'hdr' : 'ftr'}-${Date.now().toString(36)}`,
      type: 'custom_text',
      label: section === 'header' ? 'Custom Header Strip' : 'Custom Footer Note',
      text:
        section === 'header'
          ? 'Verified Sacred Merchandise · {{orderNumber}}'
          : 'Need help? Contact {{supportEmail}}',
      subtext: '',
      align: 'center',
      enabled: true,
    };
    const list =
      section === 'header'
        ? [...layout.headerBlocks, newBlock]
        : [...layout.footerBlocks, newBlock];
    updateLayout(section === 'header' ? {headerBlocks: list} : {footerBlocks: list});
  }

  function removeBlock(section: 'header' | 'footer', idx: number) {
    const list =
      section === 'header' ? [...layout.headerBlocks] : [...layout.footerBlocks];
    if (list.length <= 1) return;
    list.splice(idx, 1);
    updateLayout(section === 'header' ? {headerBlocks: list} : {footerBlocks: list});
  }

  const fetchLivePreview = useCallback(async () => {
    setLoadingPreview(true);
    try {
      const res = await fetch('/api/admin/email-preview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          scenario,
          testNote,
          layoutOverride: layout,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as {subject?: string; html?: string};
      setPreviewSubject(data.subject || '');
      setPreviewHtml(data.html || '');
    } catch {
      // ignore transient preview failures
    } finally {
      setLoadingPreview(false);
    }
  }, [token, scenario, testNote, layout]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchLivePreview();
    }, 260);
    return () => window.clearTimeout(timer);
  }, [fetchLivePreview]);

  async function handleSendScenarioTest(e: FormEvent) {
    e.preventDefault();
    if (!testRecipient.trim()) return;
    setSendingTest(true);
    onError('');
    try {
      const res = await fetch('/api/admin/notifications/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          to: testRecipient.trim(),
          scenario,
          testNote: testNote.trim(),
          layoutOverride: layout,
        }),
      });
      const data = (await res.json()) as {log?: {status?: string; detail?: string}; error?: string};
      if (!res.ok) {
        onError(data.error || 'Could not dispatch test email.');
        return;
      }
      await onRefreshAdminData();
      onFeedback(
        data.log?.status === 'sent'
          ? `Test email (${scenario}) sent to ${testRecipient.trim()}.`
          : `Test email (${scenario}) logged (${data.log?.detail}).`,
      );
    } finally {
      setSendingTest(false);
    }
  }

  const renderBlockEditor = (section: 'header' | 'footer', blocks: EmailLayoutBlock[]) => (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F1A16]">
          {section === 'header' ? 'Drag & Drop Header Blocks' : 'Drag & Drop Footer Blocks'}
        </h3>
        <button
          type="button"
          onClick={() => addCustomBlock(section)}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-[#FAF7F2] border border-[#CDBEAA] hover:border-[#7A241D] rounded cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          <span>Add Block</span>
        </button>
      </div>

      <div className="space-y-2">
        {blocks.map((blk, idx) => (
          <div
            key={blk.id}
            draggable
            onDragStart={(e) => {
              const tag = (e.target as HTMLElement | null)?.tagName;
              if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') {
                e.preventDefault();
                return;
              }
              setDragSection(section);
              setDragIndex(idx);
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragSection === section && dragIndex !== null) {
                reorderBlocks(section, dragIndex, idx);
              }
              setDragSection(null);
              setDragIndex(null);
            }}
            onDragEnd={() => {
              setDragSection(null);
              setDragIndex(null);
            }}
            className="p-3 rounded-lg border border-[#E4D9C8] bg-[#FAF7F2] space-y-2 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="cursor-grab text-[#8C7E70]" title="Drag to reorder">
                  <GripVertical className="w-4 h-4" />
                </span>
                <input
                  type="checkbox"
                  checked={blk.enabled}
                  onChange={(e) => updateBlock(section, idx, {enabled: e.target.checked})}
                  className="accent-[#7A241D]"
                />
                <input
                  type="text"
                  value={blk.label}
                  onChange={(e) => updateBlock(section, idx, {label: e.target.value})}
                  onMouseDown={(e) => e.stopPropagation()}
                  placeholder="Block reference name..."
                  title="Edit block name for internal reference"
                  aria-label="Block reference name"
                  className="px-2 py-0.5 text-xs font-semibold text-[#1F1A16] bg-white/80 hover:bg-white focus:bg-white border border-[#E4D9C8] focus:border-[#7A241D] rounded min-w-[140px] max-w-[220px]"
                />
              </div>
              <div className="flex items-center gap-1">
                <select
                  value={blk.align || 'center'}
                  onChange={(e) =>
                    updateBlock(section, idx, {
                      align: e.target.value as 'left' | 'center' | 'right',
                    })
                  }
                  className="px-1.5 py-0.5 text-[11px] border border-[#E4D9C8] rounded bg-white"
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => reorderBlocks(section, idx, idx - 1)}
                  className="p-1 border border-[#E4D9C8] rounded bg-white disabled:opacity-40 cursor-pointer"
                  title="Move Up"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={idx === blocks.length - 1}
                  onClick={() => reorderBlocks(section, idx, idx + 1)}
                  className="p-1 border border-[#E4D9C8] rounded bg-white disabled:opacity-40 cursor-pointer"
                  title="Move Down"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                {blocks.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeBlock(section, idx)}
                    className="p-1 text-[#B91C1C] border border-[#E4D9C8] rounded bg-white cursor-pointer"
                    title="Delete Block"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {blk.enabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={blk.text}
                  onChange={(e) => updateBlock(section, idx, {text: e.target.value})}
                  placeholder="Primary text (supports {{storeName}}, {{orderNumber}})"
                  className="px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white text-[11px]"
                />
                <input
                  type="text"
                  value={blk.subtext || ''}
                  onChange={(e) => updateBlock(section, idx, {subtext: e.target.value})}
                  placeholder="Subtext / caption (optional)"
                  className="px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white text-[11px]"
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#1F1A16] flex items-center gap-2">
            <LayoutTemplate className="w-5 h-5 text-[#7A241D]" />
            <span>Custom Email Header, Footer Drag &amp; Drop Builder + Live Test Preview</span>
          </h2>
          <p className="text-xs text-[#6B5E52] mt-0.5">
            All order, status, UPI &amp; custom emails render items in a clean table with small embedded thumbnails (never linked to the website) wrapped in your custom Header &amp; Footer design.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenShortcodes && (
            <button
              type="button"
              onClick={onOpenShortcodes}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] hover:bg-[#F3ECE1] rounded-md cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Shortcodes &amp; Variables</span>
            </button>
          )}
          <button
            type="button"
            disabled={savingSettings}
            onClick={() => void onSaveSettings(settings)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{savingSettings ? 'Saving...' : 'Save Header & Footer Design'}</span>
          </button>
        </div>
      </div>

      {/* Step 1: Preview All Header/Footer Design Themes */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F1A16]">
            Select &amp; Preview Any Header / Footer Theme Preset
          </h3>
          <span className="text-[11px] text-[#6B5E52]">Click any theme to load &amp; preview immediately</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {EMAIL_HEADER_FOOTER_PRESETS.map((preset) => {
            const active = layout.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`text-left p-3 rounded-lg border transition cursor-pointer ${
                  active
                    ? 'border-[#7A241D] bg-[#FFF8EB] ring-1 ring-[#7A241D]'
                    : 'border-[#E4D9C8] bg-[#FAF7F2] hover:border-[#9A6F26]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-bold text-[#1F1A16]">{preset.name}</span>
                  <div className="flex items-center gap-1">
                    <span className="w-3.5 h-3.5 rounded-full border border-black/15" style={{backgroundColor: preset.headerBgColor}} />
                    <span className="w-3.5 h-3.5 rounded-full border border-black/15" style={{backgroundColor: preset.accentColor}} />
                    <span className="w-3.5 h-3.5 rounded-full border border-black/15" style={{backgroundColor: preset.footerBgColor}} />
                  </div>
                </div>
                <p className="text-[11px] text-[#6B5E52] leading-snug">{preset.description}</p>
              </button>
            );
          })}
        </div>

        {/* Custom Colors & Table Thumbnail Options */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] text-[11px]">
          {(
            [
              ['headerBgColor', 'Header Bg'],
              ['headerTextColor', 'Header Text'],
              ['accentColor', 'Accent'],
              ['tableHeaderBgColor', 'Table Hdr Bg'],
              ['tableHeaderTextColor', 'Table Hdr Txt'],
              ['footerBgColor', 'Footer Bg'],
              ['footerTextColor', 'Footer Text'],
              ['bodyBgColor', 'Canvas Bg'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="space-y-1 block">
              <span className="font-semibold text-[#4A3F35] block truncate">{label}</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={layout[key]}
                  onChange={(e) => updateLayout({[key]: e.target.value})}
                  className="w-7 h-7 rounded border border-[#CDBEAA] cursor-pointer"
                />
                <span className="font-mono-tabular text-[10px] text-[#6B5E52]">{layout[key]}</span>
              </div>
            </label>
          ))}
          <div className="col-span-2 sm:col-span-4 lg:col-span-8 flex justify-end pt-1">
            <button
              type="button"
              disabled={savingSettings}
              onClick={() => void onSaveSettings(settings)}
              className="px-3.5 py-1.5 rounded text-[11px] font-semibold bg-[#7A241D] hover:bg-[#5E1A15] text-white cursor-pointer disabled:opacity-50"
            >
              {savingSettings ? 'Saving…' : 'Save Email Colors'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={layout.showOrderItemsTable}
              onChange={(e) => updateLayout({showOrderItemsTable: e.target.checked})}
              className="accent-[#7A241D]"
            />
            <span>Render Order Items in Structured HTML Table</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={layout.showProductThumbnails}
              onChange={(e) => updateLayout({showProductThumbnails: e.target.checked})}
              className="accent-[#7A241D]"
            />
            <span>Include Small Embedded Product Thumbnails (Unlinked, Private CID/Inline)</span>
          </label>
        </div>
      </div>

      {/* Step 2: Drag & Drop Header & Footer Blocks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-[#F3ECE1]">
        {renderBlockEditor('header', layout.headerBlocks)}
        {renderBlockEditor('footer', layout.footerBlocks)}
      </div>

      {/* Step 3: Live Email Preview & Multi-Scenario Test Dispatcher with Custom Note */}
      <div className="pt-4 border-t border-[#F3ECE1] grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form
          onSubmit={handleSendScenarioTest}
          className="xl:col-span-5 bg-[#FAF7F2] border border-[#E4D9C8] rounded-xl p-5 space-y-3.5 text-xs h-fit"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-[#1F1A16]">
            <Send className="w-4 h-4 text-[#7A241D]" />
            <span>Send Test Email &amp; Test Note Across All Email Types</span>
          </div>
          <p className="text-[11px] text-[#6B5E52]">
            Pick any transactional email type (new order, failed order, on hold, shipped, delivered, refund, partial refund, UPI update, review link), add a custom test note, preview live on the right, and send a real test email.
          </p>

          <div>
            <label className="block font-semibold text-[#1F1A16] mb-1">
              Select Email Type / Scenario *
            </label>
            <select
              value={scenario}
              onChange={(e) => setScenario(e.target.value as EmailTestScenarioId)}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white font-semibold"
            >
              {EMAIL_TEST_SCENARIOS.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.label}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-[#6B5E52] mt-1">
              {EMAIL_TEST_SCENARIOS.find((s) => s.id === scenario)?.description}
            </p>
          </div>

          <div>
            <label className="block font-semibold text-[#1F1A16] mb-1">
              Test Note to Include Inside Email
            </label>
            <textarea
              rows={3}
              value={testNote}
              onChange={(e) => setTestNote(e.target.value)}
              placeholder="Write a test note to see how notes render inside the customer email..."
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#1F1A16] mb-1">
              Test Recipient Email Address *
            </label>
            <input
              required
              type="email"
              value={testRecipient}
              onChange={(e) => setTestRecipient(e.target.value)}
              placeholder="you@yourdomain.com"
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="submit"
              disabled={sendingTest}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 font-semibold text-white bg-[#1F1A16] hover:bg-[#342B24] rounded cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sendingTest ? 'Sending Test...' : 'Send Test Email with Note'}</span>
            </button>
            <button
              type="button"
              onClick={() => void fetchLivePreview()}
              className="inline-flex items-center gap-1 px-3 py-2.5 font-semibold border border-[#CDBEAA] bg-white rounded cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingPreview ? 'animate-spin' : ''}`} />
              <span>Refresh Preview</span>
            </button>
          </div>
        </form>

        <div className="xl:col-span-7 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1F1A16]">
              <Eye className="w-4 h-4 text-[#7A241D]" />
              <span className="truncate max-w-[380px]">
                Preview Subject: <span className="font-normal text-[#4A3F35]">{previewSubject || 'Loading...'}</span>
              </span>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded bg-[#FAF7F2] border border-[#E4D9C8]">
              <button
                type="button"
                onClick={() => setPreviewMode('desktop')}
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                  previewMode === 'desktop' ? 'bg-[#7A241D] text-white' : 'text-[#4A3F35]'
                }`}
              >
                <Monitor className="w-3 h-3" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('mobile')}
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                  previewMode === 'mobile' ? 'bg-[#7A241D] text-white' : 'text-[#4A3F35]'
                }`}
              >
                <Smartphone className="w-3 h-3" />
                <span>Mobile</span>
              </button>
            </div>
          </div>

          <div className="border border-[#E4D9C8] rounded-xl bg-[#EFE9DD] p-3 flex justify-center">
            <iframe
              title="Custom Email Live Preview"
              srcDoc={previewHtml}
              sandbox=""
              className={`bg-white rounded-lg border border-[#DFD3C0] shadow-sm transition-all ${
                previewMode === 'mobile' ? 'w-[360px] h-[560px]' : 'w-full h-[560px]'
              }`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
