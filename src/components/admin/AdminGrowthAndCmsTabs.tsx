import {
  BarChart3,
  Copy,
  Database,
  Download,
  FileCode2,
  FileText,
  Globe,
  Plus,
  Send,
  Smartphone,
  Terminal,
  Trash2,
  UploadCloud,
  Webhook,
} from 'lucide-react';
import {
  useEffect,
  useState,
  type ChangeEvent,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from 'react';
import {
  formatINR,
  slugify,
  type CategoryHighlight,
  type CmsContentBlock,
  type CmsPostPage,
  type ContactPageConfig,
  type InvoicePdfFontFamily,
  type Order,
  type StoreSettings,
  type WebhookConfig,
  type WebhookDeliveryLog,
} from '../../lib/storeTypes.ts';
import {
  CONTACT_PAGE_100_STYLES,
  CONTACT_PAGE_ARCHETYPES_10,
  DEFAULT_CONTACT_PAGE_CONFIG,
  PAGE_POST_100_STYLES,
  PAGE_POST_ARCHETYPES_10,
} from '../../lib/contactAndPagePresets100.ts';
import {
  formatUnifiedSlugPermalink,
  parseUnifiedSlugPermalink,
} from '../../lib/validationAndPricing.ts';
import {AutoExpandTextarea} from '../AutoExpandTextarea.tsx';
import {ResilientImage} from '../ResilientImage.tsx';
import {downloadAuthenticatedBlob} from './AdminOperationsTabs.tsx';
import {
  ElementorSectionsBuilder,
  SacredIconPicker,
  VideoShortcodeGenerator,
} from './ElementorAndShortcodeEditors.tsx';

interface CmsPagesAndPostsTabProps {
  token: string;
  pages: CmsPostPage[];
  categories?: CategoryHighlight[];
  settings?: StoreSettings | null;
  setSettings?: Dispatch<SetStateAction<StoreSettings | null>>;
  savingSettings?: boolean;
  onSaveSettings?: (next: StoreSettings) => void;
  uploadImage: (file: File) => Promise<string | null>;
  onRefreshPages: () => Promise<void>;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
}

const EMPTY_PAGE: Partial<CmsPostPage> = {
  id: '',
  title: '',
  slug: '',
  customPermalink: '',
  type: 'page',
  status: 'published',
  excerpt: '',
  content: '',
  featuredImageUrl: '',
  videoUrl: '',
  stylePresetId: undefined,
  blocks: [],
  elementorSections: [],
  showSideIcons: true,
  leftIconKey: 'default_ornament',
  rightIconKey: 'default_ornament',
  leftIconUrl: '',
  rightIconUrl: '',
  seoTitle: '',
  seoDescription: '',
  appSyncEnabled: true,
};

export function CmsPagesAndPostsTab({
  token,
  pages,
  categories = [],
  settings,
  setSettings,
  savingSettings,
  onSaveSettings,
  uploadImage,
  onRefreshPages,
  onFeedback,
  onError,
}: CmsPagesAndPostsTabProps) {
  const [cmsSubTab, setCmsSubTab] = useState<'pages' | 'contact_100' | 'page_post_100'>(() => {
    try {
      const saved = localStorage.getItem('advitya_admin_cms_subtab');
      if (saved === 'pages' || saved === 'contact_100' || saved === 'page_post_100') return saved;
    } catch {
      // ignore storage issues
    }
    return 'pages';
  });
  useEffect(() => {
    try {
      localStorage.setItem('advitya_admin_cms_subtab', cmsSubTab);
    } catch {
      // ignore storage issues
    }
  }, [cmsSubTab]);
  const [contactArchFilter, setContactArchFilter] = useState('all');
  const [contactSearch, setContactSearch] = useState('');
  const [pageArchFilter, setPageArchFilter] = useState('all');
  const [pageSearch, setPageSearch] = useState('');
  const [form, setForm] = useState<Partial<CmsPostPage>>(EMPTY_PAGE);
  const [saving, setSaving] = useState(false);

  const contactCfg: ContactPageConfig = {
    ...DEFAULT_CONTACT_PAGE_CONFIG,
    ...(settings?.contactPageConfig || {}),
  };

  function updateContactCfg(patch: Partial<ContactPageConfig>) {
    if (!settings || !setSettings) return;
    setSettings({
      ...settings,
      contactPageConfig: {...contactCfg, ...patch},
    });
  }

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>, onUrl: (url: string) => void) {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = await uploadImage(f);
    if (url) onUrl(url);
    e.target.value = '';
  }

  async function handleSavePage(e: FormEvent) {
    e.preventDefault();
    const savedScrollY = window.scrollY;
    onError('');
    setSaving(true);
    try {
      const isEdit = Boolean(form.id);
      const res = await fetch(isEdit ? `/api/admin/pages/${form.id}` : '/api/admin/pages', {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...form,
          slug: form.slug || slugify(form.title || 'page'),
        }),
      });
      const data = (await res.json()) as {page?: CmsPostPage; error?: string};
      if (!res.ok || !data.page) {
        onError(data.error || 'Could not save CMS page.');
        return;
      }
      setForm(data.page);
      await onRefreshPages();
      onFeedback(`${data.page.type === 'post' ? 'Post' : 'Page'} "${data.page.title}" saved.`);
      window.requestAnimationFrame(() => {
        window.scrollTo({top: savedScrollY, behavior: 'instant'});
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePage(id: string) {
    const res = await fetch(`/api/admin/pages/${id}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${token}`},
    });
    if (res.ok) {
      if (form.id === id) setForm(EMPTY_PAGE);
      await onRefreshPages();
      onFeedback('CMS Page/Post deleted.');
    }
  }

  async function handleDuplicatePage(pg: CmsPostPage) {
    onError('');
    try {
      const res = await fetch(`/api/admin/pages/${encodeURIComponent(pg.id)}/duplicate`, {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {page?: CmsPostPage; error?: string};
      if (!res.ok || !data.page) {
        onError(data.error || 'Could not duplicate CMS page.');
        return;
      }
      await onRefreshPages();
      setForm(data.page);
      onFeedback(`Duplicated "${pg.title}" as "${data.page.title}".`);
    } catch {
      onError('Network error duplicating CMS page.');
    }
  }

  function addBlock(type: 'text' | 'image' | 'video') {
    const blk: CmsContentBlock = {
      id: `blk-${Date.now().toString().slice(-5)}`,
      type,
      heading: type === 'text' ? 'Sacred Section Heading' : '',
      text: '',
      mediaUrl: '',
      caption: '',
    };
    setForm((prev) => ({...prev, blocks: [...(prev.blocks || []), blk]}));
  }

  const filteredContactStyles = CONTACT_PAGE_100_STYLES.filter(
    (s) =>
      (contactArchFilter === 'all' || s.archetype.key === contactArchFilter) &&
      (!contactSearch.trim() ||
        s.name.toLowerCase().includes(contactSearch.trim().toLowerCase()) ||
        s.code.toLowerCase().includes(contactSearch.trim().toLowerCase())),
  );

  const filteredPagePostStyles = PAGE_POST_100_STYLES.filter(
    (s) =>
      (pageArchFilter === 'all' || s.archetype.key === pageArchFilter) &&
      (!pageSearch.trim() ||
        s.name.toLowerCase().includes(pageSearch.trim().toLowerCase()) ||
        s.code.toLowerCase().includes(pageSearch.trim().toLowerCase())),
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            CMS Pages, Blog Posts, Contact (100 Styles) &amp; Layout Studio
          </h1>
          <p className="text-sm text-[#6B5E52]">
            Create rich content pages or blog posts with per-page 100-style templates, customize 100 Contact Page designs &amp; FAQs, and sync live to mobile apps.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {settings && onSaveSettings && (
            <button
              type="button"
              disabled={savingSettings}
              onClick={() => onSaveSettings(settings)}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
            >
              {savingSettings ? 'Saving Styles...' : 'Save Contact & Style Settings'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setCmsSubTab('pages');
              setForm(EMPTY_PAGE);
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#1F1A16] rounded-md cursor-pointer"
          >
            + New Blank Page / Post
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E4D9C8] pb-3">
        {[
          {id: 'pages' as const, label: `Pages & Blog Posts (${pages.length})`},
          {id: 'contact_100' as const, label: 'Contact Page (100 Styles & Content)'},
          {id: 'page_post_100' as const, label: 'Default Page & Post Styles (100×)'},
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setCmsSubTab(t.id)}
            className={`px-4 py-2 text-xs font-semibold rounded-md border cursor-pointer ${
              cmsSubTab === t.id
                ? 'bg-[#1F1A16] text-white border-[#1F1A16]'
                : 'bg-white text-[#4A3F35] border-[#E4D9C8]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* CONTACT PAGE 100 STYLES & CONTENT STUDIO */}
      {cmsSubTab === 'contact_100' && settings && setSettings && (
        <div className="space-y-6 text-xs">
          <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                  100 Contact Page Design Styles (Active: #{settings.contactPageStyleId || 1})
                </h2>
                <p className="text-[#6B5E52]">
                  Select any layout architecture + color palette combination for the live Contact Us page.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={contactSearch}
                  onChange={(e) => setContactSearch(e.target.value)}
                  placeholder="Search 100 Contact styles..."
                  className="px-3 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
                <select
                  value={contactArchFilter}
                  onChange={(e) => setContactArchFilter(e.target.value)}
                  className="px-3 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                >
                  <option value="all">All 10 Layouts</option>
                  {CONTACT_PAGE_ARCHETYPES_10.map((a) => (
                    <option key={a.key} value={a.key}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-[280px] overflow-y-auto pr-1">
              {filteredContactStyles.map((st) => {
                const isSel = Number(settings.contactPageStyleId || 1) === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSettings({...settings, contactPageStyleId: st.id})}
                    className={`p-3 rounded-lg border text-left cursor-pointer space-y-1.5 ${
                      isSel
                        ? 'border-[#7A241D] ring-2 ring-[#7A241D]/25 bg-[#FFFDF8]'
                        : 'border-[#E4D9C8] bg-[#FAF7F2] hover:border-[#B58938]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tabular font-bold text-[10px] text-[#6B5E52]">{st.code}</span>
                      <span className="w-3 h-3 rounded-full border border-black/15" style={{backgroundColor: st.palette.accent}} />
                    </div>
                    <p className="font-semibold text-[#1F1A16]">{st.name}</p>
                    <p className="text-[10px] text-[#6B5E52]">{st.archetype.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#1F1A16] border-b border-[#F3ECE1] pb-2">
              Contact Page Content, Office Details, Colors &amp; FAQ Accordion
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold mb-1">Eyebrow Label</label>
                <input
                  value={contactCfg.eyebrow}
                  onChange={(e) => updateContactCfg({eyebrow: e.target.value})}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Main Headline</label>
                <input
                  value={contactCfg.heading}
                  onChange={(e) => updateContactCfg({heading: e.target.value})}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block font-semibold mb-1">Subtitle</label>
                <input
                  value={contactCfg.subtitle}
                  onChange={(e) => updateContactCfg({subtitle: e.target.value})}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Office / Studio Name</label>
                <input
                  value={contactCfg.officeTitle}
                  onChange={(e) => updateContactCfg({officeTitle: e.target.value})}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Working Hours</label>
                <input
                  value={contactCfg.workingHours}
                  onChange={(e) => updateContactCfg({workingHours: e.target.value})}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">WhatsApp / Helpline</label>
                <input
                  value={contactCfg.whatsappNumber}
                  onChange={(e) => updateContactCfg({whatsappNumber: e.target.value})}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Office Address</label>
                <input
                  value={contactCfg.officeAddress}
                  onChange={(e) => updateContactCfg({officeAddress: e.target.value})}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Subject Dropdown Options (comma-separated)</label>
                <input
                  value={contactCfg.subjectOptions.join(', ')}
                  onChange={(e) =>
                    updateContactCfg({
                      subjectOptions: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-5 pt-2">
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={contactCfg.showDirectChannels}
                  onChange={(e) => updateContactCfg({showDirectChannels: e.target.checked})}
                  className="accent-[#7A241D]"
                />
                <span>Show Direct Helpline / Email Cards</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={contactCfg.showMapCard}
                  onChange={(e) => updateContactCfg({showMapCard: e.target.checked})}
                  className="accent-[#7A241D]"
                />
                <span>Show Office Location Note Card</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={contactCfg.showFaqSection}
                  onChange={(e) => updateContactCfg({showFaqSection: e.target.checked})}
                  className="accent-[#7A241D]"
                />
                <span>Show Quick Answers FAQ Block</span>
              </label>
            </div>

            <div className="space-y-2 pt-3 border-t border-[#F3ECE1]">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#1F1A16]">Contact Page Quick FAQs ({contactCfg.faqs.length})</span>
                <button
                  type="button"
                  onClick={() =>
                    updateContactCfg({
                      faqs: [
                        ...contactCfg.faqs,
                        {id: `cfaq-${Date.now()}`, question: 'New Customer FAQ?', answer: 'Provide answer details here.'},
                      ],
                    })
                  }
                  className="px-2.5 py-1 rounded bg-[#1F1A16] text-white font-semibold cursor-pointer"
                >
                  + Add FAQ
                </button>
              </div>
              {contactCfg.faqs.map((fq, idx) => (
                <div key={fq.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 rounded bg-[#FAF7F2] border border-[#E4D9C8]">
                  <input
                    value={fq.question}
                    onChange={(e) => {
                      const next = [...contactCfg.faqs];
                      next[idx] = {...fq, question: e.target.value};
                      updateContactCfg({faqs: next});
                    }}
                    placeholder="Question"
                    className="sm:col-span-5 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                  />
                  <input
                    value={fq.answer}
                    onChange={(e) => {
                      const next = [...contactCfg.faqs];
                      next[idx] = {...fq, answer: e.target.value};
                      updateContactCfg({faqs: next});
                    }}
                    placeholder="Answer"
                    className="sm:col-span-6 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateContactCfg({faqs: contactCfg.faqs.filter((_, i) => i !== idx)})
                    }
                    className="sm:col-span-1 text-[#7A241D] cursor-pointer flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* DEFAULT PAGE & POST 100 STYLES STUDIO */}
      {cmsSubTab === 'page_post_100' && settings && setSettings && (
        <div className="space-y-6 text-xs">
          <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                  100 Page &amp; Blog Post Layout Templates
                </h2>
                <p className="text-[#6B5E52]">
                  Active Default Page Style: <strong>#{settings.defaultPageStyleId || 1}</strong> · Active Default Blog Post Style: <strong>#{settings.defaultPostStyleId || 2}</strong> (individual pages/posts can override in the editor).
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={pageSearch}
                  onChange={(e) => setPageSearch(e.target.value)}
                  placeholder="Search 100 Page/Post styles..."
                  className="px-3 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
                <select
                  value={pageArchFilter}
                  onChange={(e) => setPageArchFilter(e.target.value)}
                  className="px-3 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                >
                  <option value="all">All 10 Layouts</option>
                  {PAGE_POST_ARCHETYPES_10.map((a) => (
                    <option key={a.key} value={a.key}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
              {filteredPagePostStyles.map((st) => {
                const isPageDef = Number(settings.defaultPageStyleId || 1) === st.id;
                const isPostDef = Number(settings.defaultPostStyleId || 2) === st.id;
                return (
                  <div
                    key={st.id}
                    className={`p-3 rounded-lg border space-y-2 ${
                      isPageDef || isPostDef
                        ? 'border-[#7A241D] bg-[#FFFDF8]'
                        : 'border-[#E4D9C8] bg-[#FAF7F2]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tabular font-bold text-[10px] text-[#6B5E52]">{st.code}</span>
                      <span className="w-3 h-3 rounded-full border border-black/15" style={{backgroundColor: st.palette.accent}} />
                    </div>
                    <p className="font-semibold text-[#1F1A16]">{st.name}</p>
                    <p className="text-[10px] text-[#6B5E52]">{st.archetype.description}</p>
                    <div className="flex gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setSettings({...settings, defaultPageStyleId: st.id})}
                        className={`flex-1 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                          isPageDef ? 'bg-[#1F1A16] text-white' : 'bg-white border border-[#CDBEAA]'
                        }`}
                      >
                        {isPageDef ? '✓ Default Page' : 'Set Page'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSettings({...settings, defaultPostStyleId: st.id})}
                        className={`flex-1 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                          isPostDef ? 'bg-[#7A241D] text-white' : 'bg-white border border-[#CDBEAA]'
                        }`}
                      >
                        {isPostDef ? '✓ Default Post' : 'Set Post'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {cmsSubTab === 'pages' && (
      <>
      {/* Mobile App Sync Banner */}
      <div className="bg-[#FAF7F2] border border-[#E4D9C8] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <Smartphone className="w-4 h-4 text-[#7A241D]" />
          <span>
            <strong>Mobile App CMS Feed:</strong>{' '}
            <code className="font-mono-tabular px-1.5 py-0.5 bg-white border border-[#E4D9C8] rounded">
              GET /api/pages
            </code>{' '}
            &amp;{' '}
            <code className="font-mono-tabular px-1.5 py-0.5 bg-white border border-[#E4D9C8] rounded">
              GET /api/pages/:slug
            </code>
          </span>
        </div>
        <span className="text-[#2E6F40] font-semibold">Auto-Synced JSON API Active</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#1F1A16] border-b border-[#F3ECE1] pb-2">
            All Pages &amp; Posts ({pages.length})
          </h2>
          <div className="space-y-2 max-h-[560px] overflow-y-auto">
            {pages.map((pg) => (
              <div
                key={pg.id}
                className={`p-3 rounded-lg border text-xs flex items-start justify-between gap-2 ${
                  form.id === pg.id ? 'border-[#7A241D] bg-[#FAF7F2]' : 'border-[#E4D9C8]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setForm(pg)}
                  className="text-left flex-1 min-w-0 cursor-pointer"
                >
                  <span className="uppercase text-[10px] font-bold text-[#9A6F26]">{pg.type}</span>
                  <p className="font-semibold text-[#1F1A16] truncate">{pg.title}</p>
                  <p className="text-[11px] text-[#6B5E52] font-mono-tabular truncate">
                    {pg.customPermalink || `/page/${pg.slug}`} · {pg.status}
                  </p>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleDuplicatePage(pg)}
                    title={`Duplicate ${pg.title}`}
                    className="text-[#4A3F35] hover:text-[#1F1A16] p-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeletePage(pg.id)}
                    title={`Delete ${pg.title}`}
                    className="text-[#7A241D] p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleSavePage} className="lg:col-span-8 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs">
          <h2 className="font-display text-xl font-semibold text-[#1F1A16] border-b border-[#F3ECE1] pb-2.5">
            {form.id ? `Editing: ${form.title}` : 'Create New CMS Page or Blog Post'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-semibold mb-1">Title *</label>
              <input
                required
                value={form.title || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    title: val,
                    slug: prev.id ? prev.slug : slugify(val),
                  }));
                }}
                placeholder="e.g. How to Energize Rudraksha"
                className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold mb-1">
                URL Slug / Custom Permalink (SEO &amp; Sitemap)
              </label>
              <input
                value={formatUnifiedSlugPermalink(form.slug, form.customPermalink)}
                onChange={(e) => {
                  const parsed = parseUnifiedSlugPermalink(e.target.value, form.slug || '');
                  setForm((prev) => ({
                    ...prev,
                    slug: parsed.slug,
                    customPermalink: parsed.customPermalink,
                  }));
                }}
                placeholder="e.g. rudraksha-care or /guides/rudraksha-care"
                className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular"
              />
              <p className="text-[10px] text-[#6B5E52] mt-0.5 font-mono-tabular truncate">
                Sitemap &amp; Public URL:{' '}
                {form.customPermalink?.trim()
                  ? form.customPermalink.startsWith('/')
                    ? form.customPermalink
                    : `/${form.customPermalink}`
                  : `/page/${form.slug || 'my-page'}`}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold mb-1">Type</label>
                <select
                  value={form.type || 'page'}
                  onChange={(e) => setForm((prev) => ({...prev, type: e.target.value as 'post' | 'page'}))}
                  className="w-full px-2 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                >
                  <option value="page">Page</option>
                  <option value="post">Blog Post</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Status</label>
                <select
                  value={form.status || 'published'}
                  onChange={(e) => setForm((prev) => ({...prev, status: e.target.value as 'published' | 'draft'}))}
                  className="w-full px-2 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">Page / Post Design Template (100 Styles)</label>
            <select
              value={form.stylePresetId ?? ''}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  stylePresetId: e.target.value ? Number(e.target.value) : undefined,
                }))
              }
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            >
              <option value="">
                Inherit Global Default ({form.type === 'post' ? `Post Style #${settings?.defaultPostStyleId || 2}` : `Page Style #${settings?.defaultPageStyleId || 1}`})
              </option>
              {PAGE_POST_100_STYLES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.code} — {st.name} ({st.archetype.name})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Featured Image URL</label>
              <div className="flex gap-2">
                <input
                  value={form.featuredImageUrl || ''}
                  onChange={(e) => setForm((prev) => ({...prev, featuredImageUrl: e.target.value}))}
                  placeholder="/uploads/..."
                  className="flex-1 px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
                <label className="px-3 py-2 bg-[#F3ECE1] border border-[#CDBEAA] rounded font-semibold cursor-pointer">
                  Upload
                  <input type="file" accept="image/*" onChange={(e) => void handleFileUpload(e, (url) => setForm((prev) => ({...prev, featuredImageUrl: url})))} className="sr-only" />
                </label>
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Video URL (YouTube Embed or MP4 Upload)</label>
              <div className="flex gap-2">
                <input
                  value={form.videoUrl || ''}
                  onChange={(e) => setForm((prev) => ({...prev, videoUrl: e.target.value}))}
                  placeholder="https://youtube.com/... or /uploads/video.mp4"
                  className="flex-1 px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
                <label className="px-3 py-2 bg-[#F3ECE1] border border-[#CDBEAA] rounded font-semibold cursor-pointer">
                  MP4
                  <input type="file" accept="video/mp4,video/webm" onChange={(e) => void handleFileUpload(e, (url) => setForm((prev) => ({...prev, videoUrl: url})))} className="sr-only" />
                </label>
              </div>
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">Short Excerpt / Summary</label>
            <AutoExpandTextarea
              minRows={2}
              value={form.excerpt || ''}
              onChange={(e) => setForm((prev) => ({...prev, excerpt: e.target.value}))}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">Main Rich Content (Supports [video], [youtube], [vimeo], [icon], [cta] shortcodes)</label>
            <AutoExpandTextarea
              minRows={5}
              value={form.content || ''}
              onChange={(e) => setForm((prev) => ({...prev, content: e.target.value}))}
              placeholder="Write paragraphs separated by blank lines or insert video shortcodes below..."
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>

          <VideoShortcodeGenerator
            uploadMedia={uploadImage}
            onInsert={(code) =>
              setForm((prev) => ({
                ...prev,
                content: prev.content ? `${prev.content}\n\n${code}` : code,
              }))
            }
          />

          {/* Side Icon Ornament Controls (Pages & Blog Posts) */}
          <div className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-[#1F1A16]">
                  Page / Post Title Side Icons (Left &amp; Right)
                </p>
                <p className="text-[11px] text-[#6B5E52]">
                  Toggle left &amp; right sacred/spiritual/festival icons on or off or pick custom icons per page or post.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 font-semibold text-[#7A241D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showSideIcons !== false}
                  onChange={(e) => setForm((prev) => ({...prev, showSideIcons: e.target.checked}))}
                  className="accent-[#7A241D]"
                />
                <span>Show Side Icons ({form.showSideIcons !== false ? 'ON' : 'OFF'})</span>
              </label>
            </div>
            {form.showSideIcons !== false && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <SacredIconPicker
                    label="Left Decorative Icon"
                    value={form.leftIconKey || 'default_ornament'}
                    allowDefaultOrnament
                    onChange={(k) => setForm((prev) => ({...prev, leftIconKey: k}))}
                  />
                  <input
                    value={form.leftIconUrl || ''}
                    onChange={(e) => setForm((prev) => ({...prev, leftIconUrl: e.target.value}))}
                    placeholder="Optional Custom Left Icon URL"
                    className="w-full px-2.5 py-1 border border-[#E4D9C8] rounded bg-white text-[11px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <SacredIconPicker
                    label="Right Decorative Icon"
                    value={form.rightIconKey || 'default_ornament'}
                    allowDefaultOrnament
                    onChange={(k) => setForm((prev) => ({...prev, rightIconKey: k}))}
                  />
                  <input
                    value={form.rightIconUrl || ''}
                    onChange={(e) => setForm((prev) => ({...prev, rightIconUrl: e.target.value}))}
                    placeholder="Optional Custom Right Icon URL"
                    className="w-full px-2.5 py-1 border border-[#E4D9C8] rounded bg-white text-[11px]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Multi-Column Visual Sections for Page / Post */}
          <div className="pt-2 border-t border-[#F3ECE1]">
            <ElementorSectionsBuilder
              sections={form.elementorSections || []}
              categories={categories}
              uploadMedia={uploadImage}
              onChange={(nextSecs) => setForm((prev) => ({...prev, elementorSections: nextSecs}))}
            />
          </div>

          {/* Content Blocks Builder */}
          <div className="pt-2 border-t border-[#F3ECE1] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[#4A3F35]">Extra Media &amp; Text Blocks ({form.blocks?.length || 0})</span>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => addBlock('text')} className="px-2.5 py-1 border border-[#CDBEAA] rounded bg-[#FAF7F2] font-semibold cursor-pointer">
                  + Text Block
                </button>
                <button type="button" onClick={() => addBlock('image')} className="px-2.5 py-1 border border-[#CDBEAA] rounded bg-[#FAF7F2] font-semibold cursor-pointer">
                  + Image Block
                </button>
                <button type="button" onClick={() => addBlock('video')} className="px-2.5 py-1 border border-[#CDBEAA] rounded bg-[#FAF7F2] font-semibold cursor-pointer">
                  + Video Block
                </button>
              </div>
            </div>
            {(form.blocks || []).map((blk, idx) => (
              <div key={blk.id} className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="uppercase text-[10px] font-bold text-[#7A241D] shrink-0">
                      {blk.type} block
                    </span>
                    <input
                      type="text"
                      value={blk.blockName || ''}
                      onChange={(e) => {
                        const next = [...(form.blocks || [])];
                        next[idx] = {...blk, blockName: e.target.value};
                        setForm((prev) => ({...prev, blocks: next}));
                      }}
                      placeholder={`Block ${idx + 1} reference name...`}
                      title="Edit block name for internal reference"
                      aria-label="Content block reference name"
                      className="min-w-0 flex-1 max-w-xs px-2 py-0.5 text-[11px] font-medium text-[#1F1A16] bg-white border border-[#E4D9C8] focus:border-[#7A241D] rounded"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        blocks: (prev.blocks || []).filter((_, i) => i !== idx),
                      }))
                    }
                    className="text-[#7A241D] cursor-pointer shrink-0"
                  >
                    Remove
                  </button>
                </div>
                {blk.type === 'text' ? (
                  <>
                    <input
                      value={blk.heading || ''}
                      onChange={(e) => {
                        const next = [...(form.blocks || [])];
                        next[idx] = {...blk, heading: e.target.value};
                        setForm((prev) => ({...prev, blocks: next}));
                      }}
                      placeholder="Block Heading"
                      className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                    />
                    <AutoExpandTextarea
                      minRows={3}
                      value={blk.text || ''}
                      onChange={(e) => {
                        const next = [...(form.blocks || [])];
                        next[idx] = {...blk, text: e.target.value};
                        setForm((prev) => ({...prev, blocks: next}));
                      }}
                      placeholder="Block paragraph copy..."
                      className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                    />
                  </>
                ) : (
                  <>
                    <div className="flex gap-2">
                      <input
                        value={blk.mediaUrl || ''}
                        onChange={(e) => {
                          const next = [...(form.blocks || [])];
                          next[idx] = {...blk, mediaUrl: e.target.value};
                          setForm((prev) => ({...prev, blocks: next}));
                        }}
                        placeholder={blk.type === 'video' ? 'YouTube or MP4 URL' : 'Image URL'}
                        className="flex-1 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                      />
                      <label className="px-2.5 py-1.5 bg-white border border-[#CDBEAA] rounded font-semibold cursor-pointer">
                        Upload
                        <input
                          type="file"
                          accept={blk.type === 'video' ? 'video/mp4,video/webm' : 'image/*'}
                          onChange={(e) =>
                            void handleFileUpload(e, (url) => {
                              const next = [...(form.blocks || [])];
                              next[idx] = {...blk, mediaUrl: url};
                              setForm((prev) => ({...prev, blocks: next}));
                            })
                          }
                          className="sr-only"
                        />
                      </label>
                    </div>
                    <input
                      value={blk.caption || ''}
                      onChange={(e) => {
                        const next = [...(form.blocks || [])];
                        next[idx] = {...blk, caption: e.target.value};
                        setForm((prev) => ({...prev, blocks: next}));
                      }}
                      placeholder="Caption"
                      className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                    />
                  </>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#F3ECE1]">
            <input
              value={form.seoTitle || ''}
              onChange={(e) => setForm((prev) => ({...prev, seoTitle: e.target.value}))}
              placeholder="SEO Meta Title"
              className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
            <input
              value={form.seoDescription || ''}
              onChange={(e) => setForm((prev) => ({...prev, seoDescription: e.target.value}))}
              placeholder="SEO Meta Description"
              className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.appSyncEnabled !== false}
                onChange={(e) => setForm((prev) => ({...prev, appSyncEnabled: e.target.checked}))}
                className="accent-[#7A241D]"
              />
              <span>Expose via REST API (/api/pages) for Mobile App Sync</span>
            </label>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
            >
              {saving ? 'Saving...' : form.id ? 'Update Page / Post' : 'Publish Page / Post'}
            </button>
          </div>
        </form>
      </div>
      </>
      )}
    </div>
  );
}

interface InvoiceSetupTabProps {
  token: string;
  settings: StoreSettings;
  setSettings: (next: StoreSettings) => void;
  latestOrder: Order | undefined;
  savingSettings: boolean;
  uploadImage: (file: File) => Promise<string | null>;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
  onError: (msg: string) => void;
}

export function InvoiceSetupTab({
  token,
  settings,
  setSettings,
  latestOrder,
  savingSettings,
  uploadImage,
  onSaveSettings,
  onError,
}: InvoiceSetupTabProps) {
  const inv = settings.invoice;

  function patchInv<K extends keyof StoreSettings['invoice']>(key: K, val: StoreSettings['invoice'][K]) {
    setSettings({...settings, invoice: {...inv, [key]: val}});
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            Tax Invoice PDF Customization
          </h1>
          <p className="text-sm text-[#6B5E52]">
            Customize brand logo, signature image, GST/PAN details, promotional offer banner, comments, support info, and social links on customer PDF invoices.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {latestOrder && (
            <button
              type="button"
              onClick={() =>
                void downloadAuthenticatedBlob(
                  `/api/admin/orders/${latestOrder.id}/invoice.pdf`,
                  token,
                  `Sample-Invoice-${latestOrder.orderNumber}.pdf`,
                  onError,
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold border border-[#CDBEAA] bg-white rounded-md cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#7A241D]" />
              <span>Preview Sample PDF ({latestOrder.orderNumber})</span>
            </button>
          )}
          <button
            type="button"
            disabled={savingSettings}
            onClick={() => void onSaveSettings(settings)}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
          >
            {savingSettings ? 'Saving Invoice...' : 'Save Invoice Setup'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
        <div className="lg:col-span-6 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#1F1A16] border-b border-[#F3ECE1] pb-2">
            Seller Legal Details &amp; Authorized Signature
          </h2>
          <div>
            <label className="block font-semibold mb-1">Store Legal Entity Name</label>
            <input value={inv.storeLegalName} onChange={(e) => patchInv('storeLegalName', e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Registered Store Address</label>
            <textarea rows={2} value={inv.storeAddress} onChange={(e) => patchInv('storeAddress', e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">GSTIN / Tax ID</label>
              <input value={inv.gstNumber} onChange={(e) => patchInv('gstNumber', e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular" />
            </div>
            <div>
              <label className="block font-semibold mb-1">PAN Number</label>
              <input value={inv.panNumber} onChange={(e) => patchInv('panNumber', e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular" />
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2">
            <p className="font-semibold text-[#1F1A16]">Invoice Number Prefix &amp; Suffix Format</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Invoice Prefix</label>
                <input
                  value={inv.invoicePrefix ?? 'INV-'}
                  onChange={(e) => patchInv('invoicePrefix', e.target.value)}
                  placeholder="INV-"
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Invoice Suffix</label>
                <input
                  value={inv.invoiceSuffix ?? ''}
                  onChange={(e) => patchInv('invoiceSuffix', e.target.value)}
                  placeholder="/2026-27"
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white font-mono-tabular"
                />
              </div>
            </div>
            <p className="text-[11px] text-[#6B5E52]">
              Live Formatted Invoice Number:{' '}
              <strong className="font-mono-tabular text-[#7A241D]">
                {`${inv.invoicePrefix ?? 'INV-'}${latestOrder?.orderNumber || 'ORD-1001'}${inv.invoiceSuffix ?? ''}`}
              </strong>
            </p>
          </div>

          <div className="pt-2 border-t border-[#F3ECE1] space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Signatory Name</label>
                <input value={inv.signatoryName} onChange={(e) => patchInv('signatoryName', e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Printed Signature Label</label>
                <input value={inv.signatureText} onChange={(e) => patchInv('signatureText', e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Authorized Signature Image (PNG/JPG)</label>
              <div className="flex items-center gap-2">
                <input value={inv.signatureImageUrl} onChange={(e) => patchInv('signatureImageUrl', e.target.value)} placeholder="/uploads/signature.png" className="flex-1 px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
                <label className="inline-flex items-center gap-1 px-3 py-2 bg-[#F3ECE1] border border-[#CDBEAA] rounded font-semibold cursor-pointer">
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const url = await uploadImage(file);
                      if (url) patchInv('signatureImageUrl', url);
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
              {inv.signatureImageUrl && (
                <div className="mt-2 w-40 h-16 border border-[#E4D9C8] rounded bg-[#FAF7F2] p-1">
                  <ResilientImage src={inv.signatureImageUrl} alt="Signature preview" className="w-full h-full object-contain" />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#1F1A16] border-b border-[#F3ECE1] pb-2">
            Promotional Offer Box, Support &amp; Social Handles
          </h2>
          <div>
            <label className="block font-semibold mb-1">Invoice Comments / Declaration</label>
            <textarea rows={2} value={inv.invoiceComments} onChange={(e) => patchInv('invoiceComments', e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Promotional Offer Heading (Shown on Invoice PDF)</label>
            <input value={inv.promotionalOfferTitle} onChange={(e) => patchInv('promotionalOfferTitle', e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Promotional Offer Copy / Coupon Details</label>
            <textarea rows={2} value={inv.promotionalOfferDetails} onChange={(e) => patchInv('promotionalOfferDetails', e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Support Email</label>
              <input value={inv.supportEmail} onChange={(e) => patchInv('supportEmail', e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Support Phone</label>
              <input value={inv.supportPhone} onChange={(e) => patchInv('supportPhone', e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Instagram</label>
              <input value={inv.socialInstagram} onChange={(e) => patchInv('socialInstagram', e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Facebook</label>
              <input value={inv.socialFacebook} onChange={(e) => patchInv('socialFacebook', e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            </div>
            <div>
              <label className="block font-semibold mb-1">YouTube</label>
              <input value={inv.socialYoutube} onChange={(e) => patchInv('socialYoutube', e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            </div>
            <div>
              <label className="block font-semibold mb-1">WhatsApp</label>
              <input value={inv.socialWhatsapp} onChange={(e) => patchInv('socialWhatsapp', e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            </div>
          </div>

          {/* PDF Typography & Colors */}
          <div className="pt-3 border-t border-[#F3ECE1] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-[#1F1A16]">
                Order PDF Font Style, Auto-Fit Company Heading &amp; Color Palette
              </p>
              <button
                type="button"
                onClick={() =>
                  setSettings({
                    ...settings,
                    invoice: {
                      ...inv,
                      companyNameFont: 'Helvetica',
                      companyNameMaxFontSize: 18,
                      bodyFont: 'Helvetica',
                      headerBgColor: '#1F1A16',
                      headerTextColor: '#FAF7F2',
                      accentColor: '#B58938',
                      highlightColor: '#7A241D',
                      bodyTextColor: '#1F1A16',
                      promoBgColor: '#FFF7E8',
                    },
                  })
                }
                className="px-2.5 py-1 bg-[#F3ECE1] border border-[#CDBEAA] rounded font-semibold cursor-pointer"
              >
                Reset PDF Defaults
              </button>
            </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">Company Name Font</label>
                  <select
                    value={inv.companyNameFont || 'Helvetica'}
                    onChange={(e) => patchInv('companyNameFont', e.target.value as InvoicePdfFontFamily)}
                    className="w-full px-2.5 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  >
                    <option value="Helvetica">Helvetica (Clean Sans)</option>
                    <option value="Times-Roman">Times-Roman (Classic Serif)</option>
                    <option value="Courier">Courier (Monospace)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Body Content Font</label>
                  <select
                    value={inv.bodyFont || 'Helvetica'}
                    onChange={(e) => patchInv('bodyFont', e.target.value as InvoicePdfFontFamily)}
                    className="w-full px-2.5 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  >
                    <option value="Helvetica">Helvetica (Modern Clean)</option>
                    <option value="Times-Roman">Times-Roman (Editorial Serif)</option>
                    <option value="Courier">Courier (Ledger Mono)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Max Company Font ({inv.companyNameMaxFontSize ?? 18}px auto-fit)
                  </label>
                  <input
                    type="number"
                    min={11}
                    max={28}
                    value={inv.companyNameMaxFontSize ?? 18}
                    onChange={(e) => patchInv('companyNameMaxFontSize', Number(e.target.value) || 18)}
                    className="w-full px-2.5 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <label className="flex items-center justify-between gap-2 p-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]">
                  <span>Header BG</span>
                  <input type="color" value={inv.headerBgColor || '#1F1A16'} onChange={(e) => patchInv('headerBgColor', e.target.value)} className="w-7 h-6 rounded cursor-pointer" />
                </label>
                <label className="flex items-center justify-between gap-2 p-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]">
                  <span>Header Text</span>
                  <input type="color" value={inv.headerTextColor || '#FAF7F2'} onChange={(e) => patchInv('headerTextColor', e.target.value)} className="w-7 h-6 rounded cursor-pointer" />
                </label>
                <label className="flex items-center justify-between gap-2 p-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]">
                  <span>Gold Accent</span>
                  <input type="color" value={inv.accentColor || '#B58938'} onChange={(e) => patchInv('accentColor', e.target.value)} className="w-7 h-6 rounded cursor-pointer" />
                </label>
                <label className="flex items-center justify-between gap-2 p-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]">
                  <span>Total / Highlight</span>
                  <input type="color" value={inv.highlightColor || '#7A241D'} onChange={(e) => patchInv('highlightColor', e.target.value)} className="w-7 h-6 rounded cursor-pointer" />
                </label>
                <label className="flex items-center justify-between gap-2 p-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]">
                  <span>Body Text</span>
                  <input type="color" value={inv.bodyTextColor || '#1F1A16'} onChange={(e) => patchInv('bodyTextColor', e.target.value)} className="w-7 h-6 rounded cursor-pointer" />
                </label>
                <label className="flex items-center justify-between gap-2 p-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]">
                  <span>Promo Box BG</span>
                  <input type="color" value={inv.promoBgColor || '#FFF7E8'} onChange={(e) => patchInv('promoBgColor', e.target.value)} className="w-7 h-6 rounded cursor-pointer" />
                </label>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() => void onSaveSettings(settings)}
                  className="px-3.5 py-1.5 rounded text-[11px] font-semibold bg-[#7A241D] hover:bg-[#5E1A15] text-white cursor-pointer disabled:opacity-50"
                >
                  {savingSettings ? 'Saving…' : 'Save Invoice Colors'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
  );
}

export interface AnalyticsPayload {
  summary: {
    totalRevenue: number;
    totalOrders: number;
    avgOrderValue: number;
    totalTaxCollected: number;
    totalDiscounts: number;
    lowStockCount: number;
    pendingReviewsCount: number;
  };
  daily: Array<{date: string; orders: number; revenue: number}>;
  monthly: Array<{month: string; orders: number; revenue: number}>;
  topProducts: Array<{name: string; units: number; revenue: number}>;
}

interface AnalyticsAndFeedsTabProps {
  token: string;
  analytics: AnalyticsPayload | null;
  settings: StoreSettings;
  setSettings: (next: StoreSettings) => void;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
  onRefreshAnalytics: () => Promise<void>;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
}

export function AnalyticsAndFeedsTab({
  token,
  analytics,
  settings,
  setSettings,
  onSaveSettings,
  onRefreshAnalytics,
  onFeedback,
  onError,
}: AnalyticsAndFeedsTabProps) {
  const maxDaily = Math.max(1, ...(analytics?.daily || []).map((d) => d.revenue));

  async function copyFeedUrl(path: string) {
    await navigator.clipboard.writeText(`${window.location.origin}${path}`);
    onFeedback(`Copied feed URL: ${window.location.origin}${path}`);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            Sales Analytics &amp; Marketing Feeds
          </h1>
          <p className="text-sm text-[#6B5E52]">
            Daily &amp; monthly sales performance, GST &amp; coupon telemetry, plus live Google Shopping, Facebook Catalog &amp; Mailchimp exports.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onRefreshAnalytics()}
          className="px-4 py-2 text-xs font-semibold border border-[#CDBEAA] bg-white rounded-md cursor-pointer"
        >
          Refresh Metrics
        </button>
      </div>

      {analytics && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-5">
              <p className="text-xs text-[#6B5E52]">Net Revenue</p>
              <p className="text-2xl font-bold text-[#1F1A16] tabular-nums">{formatINR(analytics.summary.totalRevenue)}</p>
            </div>
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-5">
              <p className="text-xs text-[#6B5E52]">Valid Orders · AOV</p>
              <p className="text-2xl font-bold text-[#1F1A16] tabular-nums">
                {analytics.summary.totalOrders} · {formatINR(analytics.summary.avgOrderValue)}
              </p>
            </div>
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-5">
              <p className="text-xs text-[#6B5E52]">GST / Tax · Discounts</p>
              <p className="text-lg font-bold text-[#1F1A16] tabular-nums">
                {formatINR(analytics.summary.totalTaxCollected)} · {formatINR(analytics.summary.totalDiscounts)}
              </p>
            </div>
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-5">
              <p className="text-xs text-[#6B5E52]">Alerts (Low Stock / Pending Reviews)</p>
              <p className="text-2xl font-bold text-[#7A241D] tabular-nums">
                {analytics.summary.lowStockCount} / {analytics.summary.pendingReviewsCount}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#9A6F26]" />
                <span>Last 7 Days Revenue</span>
              </h2>
              <div className="space-y-2.5 text-xs">
                {analytics.daily.map((d) => (
                  <div key={d.date} className="grid grid-cols-12 items-center gap-2">
                    <span className="col-span-3 font-mono-tabular text-[#6B5E52]">{d.date}</span>
                    <div className="col-span-6 h-4 bg-[#FAF7F2] rounded overflow-hidden border border-[#E4D9C8]">
                      <div
                        className="h-full bg-[#7A241D]"
                        style={{width: `${Math.round((d.revenue / maxDaily) * 100)}%`}}
                      />
                    </div>
                    <span className="col-span-3 text-right font-semibold tabular-nums">
                      {formatINR(d.revenue)} ({d.orders})
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                Top Performing Products
              </h2>
              {analytics.topProducts.length === 0 ? (
                <p className="text-xs text-[#6B5E52]">Product sales leaders appear once orders are placed.</p>
              ) : (
                <div className="divide-y divide-[#F3ECE1] text-xs">
                  {analytics.topProducts.map((tp) => (
                    <div key={tp.name} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#1F1A16]">{tp.name}</p>
                        <p className="text-[#6B5E52]">{tp.units} units sold</p>
                      </div>
                      <span className="font-bold tabular-nums">{formatINR(tp.revenue)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Marketing & Feed Connectors */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2.5">
          <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#9A6F26]" />
            <span>Google Shopping, Facebook Catalog &amp; Mailchimp Feeds</span>
          </h2>
          <button
            type="button"
            onClick={() => void onSaveSettings(settings)}
            className="px-4 py-1.5 font-semibold text-white bg-[#7A241D] rounded cursor-pointer"
          >
            Save Feed Config
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2">
            <p className="font-semibold text-sm text-[#1F1A16]">Google Shopping XML Feed</p>
            <p className="text-[#6B5E52] font-mono-tabular break-all">/api/feeds/google-shopping.xml</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => void copyFeedUrl('/api/feeds/google-shopping.xml')} className="px-2.5 py-1 bg-white border border-[#CDBEAA] rounded font-semibold cursor-pointer">
                <Copy className="w-3 h-3 inline mr-1" />Copy URL
              </button>
              <a href="/api/feeds/google-shopping.xml" download="google-shopping.xml" className="px-2.5 py-1 bg-[#1F1A16] text-white rounded font-semibold">
                Download XML
              </a>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2">
            <p className="font-semibold text-sm text-[#1F1A16]">Facebook / Meta Catalog CSV</p>
            <p className="text-[#6B5E52] font-mono-tabular break-all">/api/feeds/facebook-catalog.csv</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => void copyFeedUrl('/api/feeds/facebook-catalog.csv')} className="px-2.5 py-1 bg-white border border-[#CDBEAA] rounded font-semibold cursor-pointer">
                <Copy className="w-3 h-3 inline mr-1" />Copy URL
              </button>
              <a href="/api/feeds/facebook-catalog.csv" download="facebook-catalog.csv" className="px-2.5 py-1 bg-[#1F1A16] text-white rounded font-semibold">
                Download CSV
              </a>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2">
            <p className="font-semibold text-sm text-[#1F1A16]">Mailchimp Audience Sync</p>
            <input
              value={settings.marketing.mailchimpListId}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  marketing: {...settings.marketing, mailchimpListId: e.target.value},
                })
              }
              placeholder="Mailchimp Audience / List ID"
              className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
            />
            <button
              type="button"
              onClick={() =>
                void downloadAuthenticatedBlob('/api/feeds/mailchimp.csv', token, 'mailchimp-audience.csv', onError)
              }
              className="px-3 py-1.5 bg-[#7A241D] text-white rounded font-semibold cursor-pointer"
            >
              Export Mailchimp CSV
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface WebhooksAndCliTabProps {
  token: string;
  webhooks: WebhookConfig[];
  webhookLogs: WebhookDeliveryLog[];
  hposStats: {ordersCount?: number; productsCount?: number; dbSizeBytes?: number; engine?: string} | null;
  onRefreshWebhooks: () => Promise<void>;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
}

export function WebhooksAndCliTab({
  token,
  webhooks,
  webhookLogs,
  hposStats,
  onRefreshWebhooks,
  onFeedback,
  onError,
}: WebhooksAndCliTabProps) {
  const [name, setName] = useState('');
  const [event, setEvent] = useState<WebhookConfig['event']>('order.created');
  const [targetUrl, setTargetUrl] = useState('https://');
  const [cliInput, setCliInput] = useState('help');
  const [cliOutput, setCliOutput] = useState('Type "help" and click Execute to inspect HPOS SQLite tables, stock alerts, or run store sync commands.');

  async function handleCreateWebhook(e: FormEvent) {
    e.preventDefault();
    onError('');
    const res = await fetch('/api/admin/webhooks', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({name, event, targetUrl}),
    });
    const data = (await res.json()) as {webhook?: WebhookConfig; error?: string};
    if (!res.ok || !data.webhook) {
      onError(data.error || 'Could not register webhook.');
      return;
    }
    setName('');
    setTargetUrl('https://');
    await onRefreshWebhooks();
    onFeedback(`Registered webhook "${data.webhook.name}" for ${data.webhook.event}.`);
  }

  async function handleDeleteWebhook(id: string) {
    await fetch(`/api/admin/webhooks/${id}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${token}`},
    });
    await onRefreshWebhooks();
  }

  async function runCliCommand(command: string) {
    onError('');
    const res = await fetch('/api/admin/cli', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({command}),
    });
    const data = (await res.json()) as {output?: string; error?: string};
    if (!res.ok) {
      onError(data.error || 'CLI command failed.');
      return;
    }
    setCliOutput(data.output || '');
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
          HPOS SQLite Storage, Webhooks, REST API &amp; Store CLI
        </h1>
        <p className="text-sm text-[#6B5E52]">
          High-Performance Order Storage (SQLite WAL), signed webhooks for external apps, and built-in command-line administration.
        </p>
      </div>

      {/* HPOS SQLite Summary */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-3">
          <Database className="w-5 h-5 text-[#7A241D]" />
          <div>
            <p className="font-semibold text-sm text-[#1F1A16]">
              High-Performance Order Storage (HPOS — {hposStats?.engine || 'SQLite WAL'})
            </p>
            <p className="text-[#6B5E52]">
              Dedicated indexed SQL tables: {hposStats?.ordersCount ?? 0} HPOS Orders · {hposStats?.productsCount ?? 0} Products · {Math.round((hposStats?.dbSizeBytes || 0) / 1024)} KB SQLite storage
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void runCliCommand('sync sqlite')}
          className="px-4 py-2 font-semibold text-white bg-[#1F1A16] rounded cursor-pointer"
        >
          Sync HPOS SQLite Now
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Webhooks Panel */}
        <div className="lg:col-span-6 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs">
          <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
            <Webhook className="w-4 h-4 text-[#9A6F26]" />
            <span>Webhooks ({webhooks.length})</span>
          </h2>
          <form onSubmit={handleCreateWebhook} className="space-y-2.5 p-3.5 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg">
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="Webhook Name" value={name} onChange={(e) => setName(e.target.value)} className="px-2.5 py-2 border border-[#E4D9C8] rounded bg-white" />
              <select value={event} onChange={(e) => setEvent(e.target.value as WebhookConfig['event'])} className="px-2.5 py-2 border border-[#E4D9C8] rounded bg-white">
                <option value="order.created">order.created</option>
                <option value="order.updated">order.updated</option>
                <option value="order.failed">order.failed</option>
                <option value="order.refunded">order.refunded</option>
                <option value="product.updated">product.updated</option>
                <option value="review.created">review.created</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input required type="url" value={targetUrl} onChange={(e) => setTargetUrl(e.target.value)} placeholder="https://hooks.example.com/..." className="flex-1 px-2.5 py-2 border border-[#E4D9C8] rounded bg-white" />
              <button type="submit" className="px-4 py-2 font-semibold text-white bg-[#7A241D] rounded cursor-pointer">
                Add
              </button>
            </div>
          </form>

          <div className="space-y-2 max-h-56 overflow-y-auto">
            {webhooks.map((wh) => (
              <div key={wh.id} className="p-3 rounded border border-[#E4D9C8] flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-[#1F1A16]">{wh.name} · <span className="font-mono-tabular text-[#7A241D]">{wh.event}</span></p>
                  <p className="text-[11px] text-[#6B5E52] break-all">{wh.targetUrl}</p>
                </div>
                <button type="button" onClick={() => void handleDeleteWebhook(wh.id)} className="text-[#7A241D] cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {webhookLogs.length > 0 && (
            <div className="pt-2 border-t border-[#F3ECE1]">
              <p className="font-semibold mb-1.5">Recent Deliveries</p>
              <div className="space-y-1 max-h-32 overflow-y-auto text-[11px]">
                {webhookLogs.slice(0, 8).map((l) => (
                  <div key={l.id} className="flex justify-between text-[#6B5E52]">
                    <span>{l.event} → {l.statusCode}</span>
                    <span>{l.success ? 'OK' : 'Failed'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Store CLI Console */}
        <div className="lg:col-span-6 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs">
          <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[#9A6F26]" />
            <span>Built-In Store CLI</span>
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {['help', 'hpos stats', 'orders list', 'stock low', 'coupons list', 'pages list', 'sync sqlite'].map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => {
                  setCliInput(cmd);
                  void runCliCommand(cmd);
                }}
                className="px-2.5 py-1 bg-[#FAF7F2] border border-[#CDBEAA] rounded font-mono-tabular hover:border-[#7A241D] cursor-pointer"
              >
                {cmd}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runCliCommand(cliInput);
            }}
            className="flex gap-2"
          >
            <input
              value={cliInput}
              onChange={(e) => setCliInput(e.target.value)}
              placeholder="Enter CLI command..."
              className="flex-1 px-3 py-2 font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
            <button type="submit" className="inline-flex items-center gap-1 px-4 py-2 font-semibold text-white bg-[#1F1A16] rounded cursor-pointer">
              <Send className="w-3.5 h-3.5" />
              <span>Execute</span>
            </button>
          </form>
          <pre className="p-4 rounded-lg bg-[#1F1A16] text-[#F3ECE1] font-mono-tabular text-[11px] overflow-x-auto max-h-64 whitespace-pre-wrap">
            {cliOutput}
          </pre>
        </div>
      </div>

      {/* REST API Reference */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-2 text-xs">
        <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
          <FileCode2 className="w-4 h-4 text-[#9A6F26]" />
          <span>REST API Endpoints (Storefront, Mobile App &amp; ERP)</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 font-mono-tabular text-[11px] text-[#4A3F35]">
          <div className="p-2 bg-[#FAF7F2] rounded">GET /api/catalog · Public catalog, categories &amp; settings</div>
          <div className="p-2 bg-[#FAF7F2] rounded">POST /api/checkout/calculate · Coupons, zones &amp; 6-mode taxes</div>
          <div className="p-2 bg-[#FAF7F2] rounded">GET /api/orders/:orderNumber/invoice.pdf · Order Invoice PDF</div>
          <div className="p-2 bg-[#FAF7F2] rounded">GET /api/pages &amp; /api/pages/:slug · Mobile App CMS sync</div>
          <div className="p-2 bg-[#FAF7F2] rounded">GET/POST /api/admin/products &amp; /products/import.csv</div>
          <div className="p-2 bg-[#FAF7F2] rounded">POST /api/admin/orders/manual &amp; /orders/import.csv</div>
        </div>
      </div>
    </div>
  );
}
