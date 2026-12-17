import {
  Check,
  Code2,
  Copy,
  Edit3,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {useMemo, useState, type FormEvent} from 'react';
import {
  BUILTIN_GROUP_LABELS,
  BUILTIN_SHORTCODES_CATALOG,
  CUSTOM_CATEGORY_LABELS,
  extractShortcodeKey,
  normalizeCustomShortcodeCode,
  type BuiltinShortcodeGroup,
} from '../../lib/shortcodesCatalog.ts';
import type {
  CustomShortcodeCategory,
  CustomShortcodeItem,
  StoreSettings,
} from '../../lib/storeTypes.ts';
import {AutoExpandTextarea} from '../AutoExpandTextarea.tsx';

interface ShortcodesManagerTabProps {
  settings: StoreSettings;
  saving: boolean;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
  onFeedback: (msg: string) => void;
}

type FilterKey = 'all' | 'custom' | BuiltinShortcodeGroup;

interface ShortcodeFormState {
  id: string;
  label: string;
  code: string;
  syntax: 'variable' | 'shortcode';
  category: CustomShortcodeCategory;
  value: string;
  description: string;
  enabled: boolean;
}

const EMPTY_FORM: ShortcodeFormState = {
  id: '',
  label: '',
  code: '',
  syntax: 'variable',
  category: 'email_variable',
  value: '',
  description: '',
  enabled: true,
};

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to textarea fallback
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function ShortcodesManagerTab({
  settings,
  saving,
  onSaveSettings,
  onFeedback,
}: ShortcodesManagerTabProps) {
  const customList = settings.customShortcodes || [];
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [copiedId, setCopiedId] = useState('');
  const [form, setForm] = useState<ShortcodeFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const handleCopy = async (id: string, code: string) => {
    const ok = await copyTextSafe(code);
    if (ok) {
      setCopiedId(id);
      onFeedback(`Copied ${code} to clipboard.`);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? '' : prev));
      }, 1800);
    }
  };

  const previewNormalizedCode = useMemo(() => {
    const key = extractShortcodeKey(form.code || form.label);
    if (!key) return form.syntax === 'variable' ? '{{myVariable}}' : '[my_shortcode]';
    const clean = key.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
    if (!clean) return form.syntax === 'variable' ? '{{myVariable}}' : '[my_shortcode]';
    return form.syntax === 'variable' ? `{{${clean}}}` : `[${clean}]`;
  }, [form.code, form.label, form.syntax]);

  const startEditCustom = (item: CustomShortcodeItem) => {
    const isBracket = item.code.startsWith('[') && item.code.endsWith(']');
    setForm({
      id: item.id,
      label: item.label,
      code: extractShortcodeKey(item.code),
      syntax: isBracket ? 'shortcode' : 'variable',
      category: item.category,
      value: item.value,
      description: item.description || '',
      enabled: item.enabled !== false,
    });
    setFormError('');
  };

  const commitCustomList = async (nextList: CustomShortcodeItem[], message: string) => {
    await onSaveSettings({
      ...settings,
      customShortcodes: nextList,
    });
    onFeedback(message);
  };

  const handleSubmitCustom = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const rawKey = (form.code || form.label).trim();
    const wrappedRaw =
      form.syntax === 'variable'
        ? `{{${extractShortcodeKey(rawKey)}}}`
        : `[${extractShortcodeKey(rawKey)}]`;
    const normalized = normalizeCustomShortcodeCode(wrappedRaw, form.category);
    if (!normalized) {
      setFormError('Enter a shortcode key using letters, numbers, underscores, or hyphens.');
      return;
    }
    const label = (form.label || extractShortcodeKey(normalized)).trim().slice(0, 80);
    const duplicate = customList.find(
      (c) => c.code.toLowerCase() === normalized.toLowerCase() && c.id !== form.id,
    );
    if (duplicate) {
      setFormError(`A custom shortcode named ${normalized} already exists. Edit it or choose another code.`);
      return;
    }

    const now = new Date().toISOString();
    let savedItem: CustomShortcodeItem;
    let nextList: CustomShortcodeItem[];
    if (form.id) {
      const existing = customList.find((c) => c.id === form.id);
      savedItem = {
        id: form.id,
        code: normalized,
        label,
        category: form.category,
        value: form.value,
        description: form.description.trim(),
        enabled: form.enabled,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      nextList = customList.map((c) => (c.id === form.id ? savedItem : c));
    } else {
      savedItem = {
        id: `sc-${Date.now().toString(36)}`,
        code: normalized,
        label,
        category: form.category,
        value: form.value,
        description: form.description.trim(),
        enabled: form.enabled,
        createdAt: now,
        updatedAt: now,
      };
      nextList = [savedItem, ...customList];
    }

    await commitCustomList(
      nextList,
      form.id ? `Updated shortcode ${savedItem.code}.` : `Created shortcode ${savedItem.code}.`,
    );
    // Keep editing the saved shortcode so screen and context stay in place
    setForm({
      id: savedItem.id,
      label: savedItem.label,
      code: extractShortcodeKey(savedItem.code),
      syntax: savedItem.code.startsWith('[') ? 'shortcode' : 'variable',
      category: savedItem.category,
      value: savedItem.value,
      description: savedItem.description || '',
      enabled: savedItem.enabled,
    });
  };

  const handleToggleEnabled = async (item: CustomShortcodeItem) => {
    const nextList = customList.map((c) =>
      c.id === item.id ? {...c, enabled: !(c.enabled !== false), updatedAt: new Date().toISOString()} : c,
    );
    await commitCustomList(
      nextList,
      `${item.code} ${item.enabled !== false ? 'disabled' : 'enabled'}.`,
    );
  };

  const handleDuplicateCustom = async (item: CustomShortcodeItem) => {
    const baseKey = extractShortcodeKey(item.code);
    const isBracket = item.code.startsWith('[');
    let n = 1;
    let candidate = isBracket ? `[${baseKey}_${n}]` : `{{${baseKey}_${n}}}`;
    while (customList.some((c) => c.code.toLowerCase() === candidate.toLowerCase())) {
      n += 1;
      candidate = isBracket ? `[${baseKey}_${n}]` : `{{${baseKey}_${n}}}`;
    }
    const now = new Date().toISOString();
    const copy: CustomShortcodeItem = {
      ...item,
      id: `sc-${Date.now().toString(36)}`,
      code: candidate,
      label: `${item.label} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    await commitCustomList([copy, ...customList], `Duplicated as ${copy.code}.`);
  };

  const handleDeleteCustom = async (item: CustomShortcodeItem) => {
    const nextList = customList.filter((c) => c.id !== item.id);
    if (form.id === item.id) setForm(EMPTY_FORM);
    await commitCustomList(nextList, `Deleted shortcode ${item.code}.`);
  };

  const q = search.trim().toLowerCase();

  const filteredCustom = useMemo(() => {
    if (filter !== 'all' && filter !== 'custom') {
      const matchCat: CustomShortcodeCategory | null =
        filter === 'email_order' || filter === 'email_auth' || filter === 'shipping'
          ? 'email_variable'
          : filter === 'content'
            ? 'content_shortcode'
            : filter === 'menu'
              ? 'menu_shortcode'
              : null;
      if (!matchCat) return [];
      return customList.filter((c) => {
        if (c.category !== matchCat) return false;
        if (!q) return true;
        return (
          c.code.toLowerCase().includes(q) ||
          c.label.toLowerCase().includes(q) ||
          c.value.toLowerCase().includes(q) ||
          (c.description || '').toLowerCase().includes(q)
        );
      });
    }
    return customList.filter((c) => {
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.label.toLowerCase().includes(q) ||
        c.value.toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q)
      );
    });
  }, [customList, filter, q]);

  const filteredBuiltins = useMemo(() => {
    if (filter === 'custom') return [];
    return BUILTIN_SHORTCODES_CATALOG.filter((item) => {
      if (filter !== 'all' && item.group !== filter) return false;
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.whereUsed.toLowerCase().includes(q)
      );
    });
  }, [filter, q]);

  const filterTabs: Array<{id: FilterKey; label: string; count: number}> = [
    {id: 'all', label: 'All', count: customList.length + BUILTIN_SHORTCODES_CATALOG.length},
    {id: 'custom', label: 'My Custom', count: customList.length},
    {
      id: 'email_order',
      label: 'Email & Order',
      count: BUILTIN_SHORTCODES_CATALOG.filter((i) => i.group === 'email_order').length,
    },
    {
      id: 'email_auth',
      label: 'Auth & OTP',
      count: BUILTIN_SHORTCODES_CATALOG.filter((i) => i.group === 'email_auth').length,
    },
    {
      id: 'content',
      label: 'Content / Page',
      count: BUILTIN_SHORTCODES_CATALOG.filter((i) => i.group === 'content').length,
    },
    {
      id: 'menu',
      label: 'Menu / Nav',
      count: BUILTIN_SHORTCODES_CATALOG.filter((i) => i.group === 'menu').length,
    },
    {
      id: 'shipping',
      label: 'Shipping',
      count: BUILTIN_SHORTCODES_CATALOG.filter((i) => i.group === 'shipping').length,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16] flex items-center gap-2.5">
            <Code2 className="w-7 h-7 text-[#7A241D]" />
            <span>Shortcodes &amp; Variables</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#6B5E52] mt-1">
            Browse and copy every built-in placeholder (like{' '}
            <code className="font-mono-tabular px-1.5 py-0.5 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[#7A241D]">
              {'{{orderNumber}}'}
            </code>{' '}
            ·{' '}
            <code className="font-mono-tabular px-1.5 py-0.5 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[#7A241D]">
              {'{{statusLabel}}'}
            </code>
            ) or create reusable custom shortcodes for emails, pages, product descriptions, and menus.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(EMPTY_FORM);
            setFormError('');
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Custom Shortcode</span>
        </button>
      </div>

      {/* Create / Edit Custom Shortcode Card */}
      <form
        onSubmit={handleSubmitCustom}
        className="bg-white border border-[#E4D9C8] rounded-xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#9A6F26]" />
            <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
              {form.id ? 'Edit Custom Shortcode' : 'Create Custom Shortcode'}
            </h2>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#6B5E52]">Token preview:</span>
            <code className="font-mono-tabular px-2 py-1 rounded bg-[#FAF7F2] border border-[#DFC99B] text-[#7A241D] font-semibold">
              {previewNormalizedCode}
            </code>
          </div>
        </div>

        {formError && (
          <div className="px-3.5 py-2.5 rounded-lg bg-[#FDECEC] border border-[#F5B7B1] text-xs text-[#7A241D] font-medium">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-[#4A3F35] mb-1">
              Reference Name *
            </label>
            <input
              type="text"
              required
              value={form.label}
              onChange={(e) => setForm((prev) => ({...prev, label: e.target.value}))}
              placeholder="e.g. WhatsApp Helpline"
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#4A3F35] mb-1">
              Shortcode Key *
            </label>
            <input
              type="text"
              required
              value={form.code}
              onChange={(e) => setForm((prev) => ({...prev, code: e.target.value}))}
              placeholder={form.syntax === 'variable' ? 'whatsappNumber' : 'dispatch_note'}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#4A3F35] mb-1">
              Where to Use
            </label>
            <select
              value={form.category}
              onChange={(e) => {
                const nextCat = e.target.value as CustomShortcodeCategory;
                setForm((prev) => ({
                  ...prev,
                  category: nextCat,
                  syntax: nextCat === 'email_variable' ? 'variable' : 'shortcode',
                }));
              }}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            >
              <option value="email_variable">Email &amp; Order Variable</option>
              <option value="content_shortcode">Content / Page Shortcode</option>
              <option value="menu_shortcode">Menu / Navigation Shortcode</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#4A3F35] mb-1">
              Bracket Style
            </label>
            <select
              value={form.syntax}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  syntax: e.target.value === 'shortcode' ? 'shortcode' : 'variable',
                }))
              }
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular"
            >
              <option value="variable">{'{{variable}}'} (Double Braces)</option>
              <option value="shortcode">{'[shortcode]'} (Square Brackets)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
          <div className="lg:col-span-7">
            <label className="block font-semibold text-[#4A3F35] mb-1">
              Replacement Value / Output Text *
            </label>
            <AutoExpandTextarea
              minRows={2}
              required
              value={form.value}
              onChange={(e) => setForm((prev) => ({...prev, value: e.target.value}))}
              placeholder="Text or built-in menu shortcode inserted wherever this token is used..."
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div className="lg:col-span-5">
            <label className="block font-semibold text-[#4A3F35] mb-1">
              Admin Reference Note (Optional)
            </label>
            <AutoExpandTextarea
              minRows={2}
              value={form.description}
              onChange={(e) => setForm((prev) => ({...prev, description: e.target.value}))}
              placeholder="Internal note explaining where or why this shortcode is used..."
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F1A16] cursor-pointer">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm((prev) => ({...prev, enabled: e.target.checked}))}
              className="accent-[#7A241D]"
            />
            <span>Active (automatically replace this shortcode across store/emails)</span>
          </label>
          <div className="flex items-center gap-2">
            {form.id && (
              <button
                type="button"
                onClick={() => {
                  setForm(EMPTY_FORM);
                  setFormError('');
                }}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold border border-[#CDBEAA] rounded-md text-[#4A3F35] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Form</span>
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F1A16] hover:bg-[#342B24] rounded-md cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : form.id ? 'Update Shortcode' : 'Save Shortcode'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Search & Category Filter Bar */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#8C7E70] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shortcodes, e.g. orderNumber, statusLabel, tracking, video, promo..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#E4D9C8] rounded-lg bg-[#FAF7F2]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {filterTabs.map((t) => {
            const active = filter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-[#7A241D] text-white border-[#7A241D]'
                    : 'bg-[#FAF7F2] text-[#4A3F35] border-[#E4D9C8] hover:border-[#7A241D]'
                }`}
              >
                {t.label}{' '}
                <span className={`ml-1 tabular-nums ${active ? 'text-white/80' : 'text-[#8C7E70]'}`}>
                  ({t.count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Shortcodes List */}
      {(filter === 'all' || filter === 'custom' || filteredCustom.length > 0) && (
        <div className="bg-white border border-[#E4D9C8] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 bg-[#FAF7F2] border-b border-[#E4D9C8] flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
              Custom Shortcodes ({filteredCustom.length})
            </h3>
            <span className="text-[11px] text-[#6B5E52]">Saved in database</span>
          </div>
          {filteredCustom.length === 0 ? (
            <p className="px-5 py-6 text-xs text-[#6B5E52]">
              No custom shortcodes match this view yet. Create one using the form above to reuse text, notes, helpline numbers, or promo banners anywhere.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF7F2]/60 text-[#6B5E52] border-b border-[#E4D9C8]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Shortcode</th>
                    <th className="py-2.5 px-4 font-semibold">Reference Name</th>
                    <th className="py-2.5 px-4 font-semibold">Scope</th>
                    <th className="py-2.5 px-4 font-semibold">Replacement Value</th>
                    <th className="py-2.5 px-4 font-semibold">Status</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3ECE1]">
                  {filteredCustom.map((item) => (
                    <tr key={item.id} className="hover:bg-[#FAF7F2]/60">
                      <td className="py-3 px-4 align-top">
                        <div className="flex items-center gap-1.5">
                          <code className="font-mono-tabular px-2 py-0.5 rounded bg-[#FAF7F2] border border-[#DFC99B] text-[#7A241D] font-semibold whitespace-nowrap">
                            {item.code}
                          </code>
                          <button
                            type="button"
                            onClick={() => void handleCopy(item.id, item.code)}
                            className="p-1 rounded border border-[#E4D9C8] bg-white hover:border-[#7A241D] cursor-pointer"
                            title={`Copy ${item.code}`}
                            aria-label={`Copy ${item.code}`}
                          >
                            {copiedId === item.id ? (
                              <Check className="w-3.5 h-3.5 text-[#2E6F40]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-[#4A3F35]" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <p className="font-semibold text-[#1F1A16]">{item.label}</p>
                        {item.description && (
                          <p className="text-[11px] text-[#6B5E52] mt-0.5">{item.description}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-[#F3ECE1] text-[#4A3F35] text-[11px] font-medium">
                          {CUSTOM_CATEGORY_LABELS[item.category]}
                        </span>
                      </td>
                      <td className="py-3 px-4 align-top max-w-xs">
                        <p className="text-[#1F1A16] break-words line-clamp-2">{item.value}</p>
                      </td>
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleToggleEnabled(item)}
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold border cursor-pointer ${
                            item.enabled !== false
                              ? 'bg-[#2E6F40]/10 text-[#1F4E2C] border-[#2E6F40]/30'
                              : 'bg-gray-100 text-gray-600 border-gray-300'
                          }`}
                        >
                          {item.enabled !== false ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEditCustom(item)}
                            className="p-1.5 rounded border border-[#E4D9C8] bg-white hover:border-[#7A241D] cursor-pointer"
                            title="Edit"
                            aria-label={`Edit ${item.label}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleDuplicateCustom(item)}
                            className="p-1.5 rounded border border-[#E4D9C8] bg-white hover:border-[#7A241D] cursor-pointer"
                            title="Duplicate"
                            aria-label={`Duplicate ${item.label}`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleDeleteCustom(item)}
                            className="p-1.5 rounded border border-[#E4D9C8] bg-white text-[#7A241D] hover:bg-[#FDECEC] cursor-pointer"
                            title="Delete"
                            aria-label={`Delete ${item.label}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Built-in Shortcodes Reference */}
      {filter !== 'custom' && (
        <div className="bg-white border border-[#E4D9C8] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 bg-[#FAF7F2] border-b border-[#E4D9C8] flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
              Built-in Shortcodes &amp; Variables ({filteredBuiltins.length})
            </h3>
            <span className="text-[11px] text-[#6B5E52]">Click copy to paste anywhere supported</span>
          </div>
          {filteredBuiltins.length === 0 ? (
            <p className="px-5 py-6 text-xs text-[#6B5E52]">
              No built-in shortcodes matched &ldquo;{search}&rdquo;.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF7F2]/60 text-[#6B5E52] border-b border-[#E4D9C8]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Shortcode / Token</th>
                    <th className="py-2.5 px-4 font-semibold">Name &amp; Description</th>
                    <th className="py-2.5 px-4 font-semibold">Category</th>
                    <th className="py-2.5 px-4 font-semibold">Where Used</th>
                    <th className="py-2.5 px-4 font-semibold">Example</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3ECE1]">
                  {filteredBuiltins.map((item) => (
                    <tr key={item.id} className="hover:bg-[#FAF7F2]/60">
                      <td className="py-3 px-4 align-top">
                        <div className="flex items-start gap-1.5">
                          <code className="font-mono-tabular px-2 py-0.5 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[#7A241D] font-semibold break-all">
                            {item.code}
                          </code>
                          <button
                            type="button"
                            onClick={() => void handleCopy(item.id, item.code)}
                            className="p-1 rounded border border-[#E4D9C8] bg-white hover:border-[#7A241D] cursor-pointer shrink-0"
                            title={`Copy ${item.code}`}
                            aria-label={`Copy ${item.label}`}
                          >
                            {copiedId === item.id ? (
                              <Check className="w-3.5 h-3.5 text-[#2E6F40]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-[#4A3F35]" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top max-w-xs">
                        <p className="font-semibold text-[#1F1A16]">{item.label}</p>
                        <p className="text-[11px] text-[#6B5E52] mt-0.5">{item.description}</p>
                      </td>
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-[#F3ECE1] text-[#4A3F35] text-[11px] font-medium">
                          {BUILTIN_GROUP_LABELS[item.group]}
                        </span>
                      </td>
                      <td className="py-3 px-4 align-top text-[#4A3F35] max-w-xs">
                        {item.whereUsed}
                      </td>
                      <td className="py-3 px-4 align-top text-[#6B5E52] whitespace-nowrap font-mono-tabular text-[11px]">
                        {item.exampleOutput}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
