import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  Gift,
  Globe,
  History,
  Image as ImageIcon,
  LayoutTemplate,
  Mail,
  Plus,
  RefreshCw,
  Send,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useState, type FormEvent} from 'react';
import type {Product, StoreSettings} from '../../lib/storeTypes.ts';
import {
  makeDefaultPromoTemplates,
  type MatchedPromoRecipient,
  type PromoAudienceFilter,
  type PromoAudienceMode,
  type PromoCampaignLog,
  type PromoCanvasBlock,
  type PromoCanvasBlockType,
  type PromoChannel,
  type PromoOfferTemplate,
} from '../../lib/promoCampaigns.ts';

interface PromoCampaignsTabProps {
  token: string;
  products: Product[];
  settings: StoreSettings;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
  onPagesChanged?: () => void;
}

const BLOCK_PALETTE: Array<{type: PromoCanvasBlockType; label: string}> = [
  {type: 'hero_banner', label: 'Hero Banner'},
  {type: 'headline', label: 'Headline'},
  {type: 'paragraph', label: 'Paragraph'},
  {type: 'coupon_box', label: 'Coupon / Offer Box'},
  {type: 'cta_button', label: 'Action Button'},
  {type: 'image', label: 'Image'},
  {type: 'product_grid', label: 'Product Showcase'},
  {type: 'divider', label: 'Divider'},
  {type: 'spacer', label: 'Spacer'},
  {type: 'footer_note', label: 'Footer Note'},
];

const INACTIVE_MONTH_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const INACTIVE_YEAR_OPTIONS = [1, 2, 3, 4, 5, 6, 7];

function createDefaultBlock(type: PromoCanvasBlockType): PromoCanvasBlock {
  const id = `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case 'hero_banner':
      return {
        id,
        type,
        label: 'Hero Banner',
        eyebrow: 'SPECIAL OFFER',
        heading: 'Timeless Sacred Offerings',
        text: 'Handpicked essentials delivered with care.',
        imageUrl: '/src/assets/images/banner_temple_brass_1796473734125.jpg',
        bgColor: '#2B1D14',
        textColor: '#FFFFFF',
        accentColor: '#D9B15F',
        overlayOpacity: 55,
        align: 'center',
        paddingY: 44,
      };
    case 'headline':
      return {id, type, label: 'Headline', heading: 'Exclusive Offer for You', align: 'center', textColor: '#1F1A16', fontSize: '2xl'};
    case 'paragraph':
      return {id, type, label: 'Paragraph', text: 'Namaste {{name}}, enjoy our latest curated collection and special savings.', align: 'center', textColor: '#4A3F35', fontSize: 'base'};
    case 'coupon_box':
      return {id, type, label: 'Coupon Box', discountBadge: 'SAVE 15%', heading: 'Use Code at Checkout', couponCode: 'OFFER15', validityNote: 'Limited time offer', bgColor: '#FFF8EB', accentColor: '#7A241D', textColor: '#1F1A16', align: 'center'};
    case 'cta_button':
      return {id, type, label: 'Button', buttonLabel: 'Shop Now', buttonUrl: '/', bgColor: '#7A241D', textColor: '#FFFFFF', align: 'center', rounded: true};
    case 'image':
      return {id, type, label: 'Image', imageUrl: '/src/assets/images/banner_rudraksha_japa_1796473734777.jpg', caption: '', align: 'center', rounded: true};
    case 'product_grid':
      return {id, type, label: 'Featured Products', heading: 'Recommended for You', productIds: [], accentColor: '#7A241D', textColor: '#1F1A16'};
    case 'divider':
      return {id, type, label: 'Divider', accentColor: '#E4D9C8'};
    case 'spacer':
      return {id, type, label: 'Spacer', heightPx: 24};
    case 'footer_note':
      return {id, type, label: 'Footer Note', text: 'Sent by {{storeName}}. Thank you for being part of our community.', textColor: '#6B5E52', align: 'center'};
  }
}

export function PromoCampaignsTab({
  token,
  products,
  settings,
  onFeedback,
  onError,
  onPagesChanged,
}: PromoCampaignsTabProps) {
  const [subView, setSubView] = useState<'designer' | 'send' | 'history'>('designer');
  const [templates, setTemplates] = useState<PromoOfferTemplate[]>(() => makeDefaultPromoTemplates());
  const [campaignLogs, setCampaignLogs] = useState<PromoCampaignLog[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [summary, setSummary] = useState({
    totalContacts: 0,
    withEmail: 0,
    withPhone: 0,
    fiveStarReviewers: 0,
    inactive1Month: 0,
    inactive6Months: 0,
    inactive1Year: 0,
  });
  const [loading, setLoading] = useState(false);

  const [draft, setDraft] = useState<PromoOfferTemplate>(() => makeDefaultPromoTemplates()[0]);
  const [selectedBlockId, setSelectedBlockId] = useState<string>('');
  const [savingTpl, setSavingTpl] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [lastPublishedUrl, setLastPublishedUrl] = useState('');

  // Campaign Sender state
  const [filter, setFilter] = useState<PromoAudienceFilter>({
    mode: 'inactive_since',
    categories: [],
    minAccountAgeDays: 180,
    inactiveDurationUnit: 'months',
    inactiveDurationValue: 1,
    minRating: 5,
    minOrders: 2,
    minTotalSpend: 5000,
    combineFilters: false,
  });
  const [audiencePreview, setAudiencePreview] = useState<{
    audienceSummary: string;
    totalMatched: number;
    emailCount: number;
    phoneCount: number;
    sample: MatchedPromoRecipient[];
  } | null>(null);
  const [previewingAudience, setPreviewingAudience] = useState(false);
  const [campaignTitle, setCampaignTitle] = useState('');
  const [channel, setChannel] = useState<PromoChannel>('both');
  const [sendTemplateId, setSendTemplateId] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [smsBody, setSmsBody] = useState('');
  const [sendingCampaign, setSendingCampaign] = useState(false);

  const loadPromoData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/promo', {
        headers: {Authorization: `Bearer ${token}`},
      });
      if (res.ok) {
        const data = (await res.json()) as {
          templates?: PromoOfferTemplate[];
          campaignLogs?: PromoCampaignLog[];
          categories?: string[];
          summary?: typeof summary;
        };
        if (Array.isArray(data.templates) && data.templates.length > 0) {
          setTemplates(data.templates);
          setSendTemplateId((prev) => prev || data.templates![0].id);
          setDraft((prev) => {
            const match = data.templates!.find((t) => t.id === prev.id);
            return match || data.templates![0];
          });
        }
        if (Array.isArray(data.campaignLogs)) setCampaignLogs(data.campaignLogs);
        if (Array.isArray(data.categories)) setCategories(data.categories);
        if (data.summary) setSummary(data.summary);
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadPromoData();
  }, [loadPromoData]);

  useEffect(() => {
    const selected = templates.find((t) => t.id === sendTemplateId);
    if (selected) {
      setEmailSubject(selected.emailSubject);
      setSmsBody(selected.smsBody);
      if (!campaignTitle) setCampaignTitle(selected.name);
    }
  }, [sendTemplateId, templates, campaignTitle]);

  const selectedBlock = useMemo(
    () => draft.blocks.find((b) => b.id === selectedBlockId) || draft.blocks[0] || null,
    [draft.blocks, selectedBlockId],
  );

  const updateBlock = (id: string, patch: Partial<PromoCanvasBlock>) => {
    setDraft((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === id ? {...b, ...patch} : b)),
    }));
  };

  const addBlock = (type: PromoCanvasBlockType) => {
    const blk = createDefaultBlock(type);
    setDraft((prev) => ({...prev, blocks: [...prev.blocks, blk]}));
    setSelectedBlockId(blk.id);
  };

  const moveBlock = (id: string, dir: -1 | 1) => {
    setDraft((prev) => {
      const idx = prev.blocks.findIndex((b) => b.id === id);
      if (idx < 0) return prev;
      const nextIdx = idx + dir;
      if (nextIdx < 0 || nextIdx >= prev.blocks.length) return prev;
      const next = [...prev.blocks];
      const [item] = next.splice(idx, 1);
      next.splice(nextIdx, 0, item);
      return {...prev, blocks: next};
    });
  };

  const duplicateBlock = (id: string) => {
    setDraft((prev) => {
      const idx = prev.blocks.findIndex((b) => b.id === id);
      if (idx < 0) return prev;
      const copy: PromoCanvasBlock = {
        ...prev.blocks[idx],
        id: `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      };
      const next = [...prev.blocks];
      next.splice(idx + 1, 0, copy);
      setSelectedBlockId(copy.id);
      return {...prev, blocks: next};
    });
  };

  const removeBlock = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      blocks: prev.blocks.filter((b) => b.id !== id),
    }));
  };

  const saveTemplate = async (asNewCopy = false) => {
    setSavingTpl(true);
    onError('');
    try {
      const payload: PromoOfferTemplate = asNewCopy
        ? {
            ...draft,
            id: `tpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            name: `${draft.name} (Copy)`,
            publishedPageId: undefined,
            publishedPageSlug: undefined,
          }
        : draft;
      const res = await fetch('/api/admin/promo/templates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        template?: PromoOfferTemplate;
        templates?: PromoOfferTemplate[];
        error?: string;
      };
      if (!res.ok) {
        onError(data.error || 'Could not save template.');
        return null;
      }
      if (data.templates) setTemplates(data.templates);
      if (data.template) {
        setDraft(data.template);
        setSendTemplateId(data.template.id);
      }
      onFeedback(asNewCopy ? 'Saved a new reusable copy of your template.' : 'Offer template saved.');
      return data.template || null;
    } finally {
      setSavingTpl(false);
    }
  };

  const handleDuplicateSavedTemplate = async (tplId: string) => {
    const res = await fetch(`/api/admin/promo/templates/${encodeURIComponent(tplId)}/duplicate`, {
      method: 'POST',
      headers: {Authorization: `Bearer ${token}`},
    });
    const data = (await res.json()) as {
      template?: PromoOfferTemplate;
      templates?: PromoOfferTemplate[];
      error?: string;
    };
    if (!res.ok) {
      onError(data.error || 'Could not duplicate template.');
      return;
    }
    if (data.templates) setTemplates(data.templates);
    if (data.template) setDraft(data.template);
    onFeedback('Template copy created and saved in your library.');
  };

  const handleDeleteTemplate = async (tplId: string) => {
    const res = await fetch(`/api/admin/promo/templates/${encodeURIComponent(tplId)}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${token}`},
    });
    const data = (await res.json()) as {templates?: PromoOfferTemplate[]; error?: string};
    if (!res.ok) {
      onError(data.error || 'Could not delete template.');
      return;
    }
    const nextList = data.templates || [];
    setTemplates(nextList);
    if (draft.id === tplId && nextList.length > 0) setDraft(nextList[0]);
    onFeedback('Template deleted.');
  };

  const handlePublishAsPage = async () => {
    setPublishing(true);
    onError('');
    try {
      const saved = await saveTemplate(false);
      if (!saved) return;
      const res = await fetch(
        `/api/admin/promo/templates/${encodeURIComponent(saved.id)}/publish-page`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({}),
        },
      );
      const data = (await res.json()) as {
        url?: string;
        template?: PromoOfferTemplate;
        error?: string;
      };
      if (!res.ok) {
        onError(data.error || 'Could not publish template as a page.');
        return;
      }
      if (data.template) {
        setDraft(data.template);
        setTemplates((prev) => prev.map((t) => (t.id === data.template!.id ? data.template! : t)));
      }
      if (data.url) setLastPublishedUrl(data.url);
      onPagesChanged?.();
      onFeedback(`Published live offer page: ${data.url}`);
    } finally {
      setPublishing(false);
    }
  };

  const handlePreviewAudience = async () => {
    setPreviewingAudience(true);
    onError('');
    try {
      const res = await fetch('/api/admin/promo/audience-preview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(filter),
      });
      const data = (await res.json()) as typeof audiencePreview & {error?: string};
      if (!res.ok) {
        onError(data?.error || 'Could not preview audience.');
        return;
      }
      setAudiencePreview(data);
    } finally {
      setPreviewingAudience(false);
    }
  };

  const handleSendCampaign = async (e: FormEvent) => {
    e.preventDefault();
    setSendingCampaign(true);
    onError('');
    try {
      const res = await fetch('/api/admin/promo/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: campaignTitle.trim() || 'Promotional Offer Campaign',
          templateId: sendTemplateId,
          channel,
          filter,
          emailSubject: emailSubject.trim(),
          smsBody: smsBody.trim(),
        }),
      });
      const data = (await res.json()) as {
        campaign?: PromoCampaignLog;
        campaignLogs?: PromoCampaignLog[];
        error?: string;
      };
      if (!res.ok) {
        onError(data.error || 'Could not send promotional campaign.');
        return;
      }
      if (data.campaignLogs) setCampaignLogs(data.campaignLogs);
      onFeedback(
        `Campaign dispatched (${data.campaign?.status || 'ok'}): ${data.campaign?.emailSentCount || 0} email(s), ${data.campaign?.smsSentCount || 0} SMS.`,
      );
    } finally {
      setSendingCampaign(false);
    }
  };

  const toggleCategory = (cat: string) => {
    setFilter((prev) => {
      const existing = prev.categories || [];
      const next = existing.includes(cat) ? existing.filter((c) => c !== cat) : [...existing, cat];
      return {...prev, categories: next};
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-view switcher */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Gift className="w-5 h-5 text-[#7A241D]" />
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1A16]">
              Offers, Canvas Designer &amp; Campaigns
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#6B5E52] mt-1">
            Design reusable offer templates on a live canvas, publish any template as a storefront
            page, or send targeted promotional Email &amp; SMS by category, customer age, inactive
            months/years, or 5-star reviews.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSubView('designer')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
              subView === 'designer'
                ? 'bg-[#7A241D] text-white border-[#7A241D]'
                : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8]'
            }`}
          >
            <LayoutTemplate className="w-3.5 h-3.5" />
            <span>Canvas Designer ({templates.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSubView('send');
              void handlePreviewAudience();
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
              subView === 'send'
                ? 'bg-[#7A241D] text-white border-[#7A241D]'
                : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8]'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send Email &amp; SMS</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('history')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
              subView === 'history'
                ? 'bg-[#7A241D] text-white border-[#7A241D]'
                : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>History ({campaignLogs.length})</span>
          </button>
        </div>
      </div>

      {/* Quick Audience Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 text-xs">
        {[
          {label: 'Total Contacts', value: summary.totalContacts},
          {label: 'With Email', value: summary.withEmail},
          {label: 'With Phone', value: summary.withPhone},
          {label: '5-Star Reviewers', value: summary.fiveStarReviewers},
          {label: 'Inactive 1+ Mo', value: summary.inactive1Month},
          {label: 'Inactive 1+ Yr', value: summary.inactive1Year},
        ].map((stat) => (
          <div key={stat.label} className="bg-white border border-[#E4D9C8] rounded-lg px-3 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B5E52]">
              {stat.label}
            </div>
            <div className="text-xl font-bold text-[#1F1A16] mt-0.5 tabular-nums">{stat.value}</div>
          </div>
        ))}
      </div>

      {/* ==================== SUB-VIEW 1: CANVAS DESIGNER ==================== */}
      {subView === 'designer' && (
        <div className="space-y-4">
          {/* Action Toolbar */}
          <div className="bg-white border border-[#E4D9C8] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
              <input
                value={draft.name}
                onChange={(e) => setDraft((p) => ({...p, name: e.target.value}))}
                placeholder="Template Name"
                className="px-3 py-2 text-sm font-semibold border border-[#E4D9C8] rounded-lg bg-[#FAF7F2] flex-1 min-w-[180px]"
              />
              <input
                value={draft.categoryTag || ''}
                onChange={(e) => setDraft((p) => ({...p, categoryTag: e.target.value}))}
                placeholder="Tag (Festival, VIP...)"
                className="px-3 py-2 text-xs border border-[#E4D9C8] rounded-lg bg-[#FAF7F2] w-36"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={savingTpl}
                onClick={() => void saveTemplate(false)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#7A241D] rounded-lg cursor-pointer disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{savingTpl ? 'Saving...' : 'Save Copy'}</span>
              </button>
              <button
                type="button"
                disabled={savingTpl}
                onClick={() => void saveTemplate(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#CDBEAA] bg-white rounded-lg cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Save As New Copy</span>
              </button>
              <button
                type="button"
                disabled={publishing}
                onClick={() => void handlePublishAsPage()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1D5E2A] rounded-lg cursor-pointer disabled:opacity-60"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{publishing ? 'Publishing...' : 'Publish as Page'}</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  const saved = await saveTemplate(false);
                  if (saved) {
                    setSendTemplateId(saved.id);
                    setCampaignTitle(saved.name);
                    setEmailSubject(saved.emailSubject);
                    setSmsBody(saved.smsBody);
                    setSubView('send');
                    void handlePreviewAudience();
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1F1A16] rounded-lg cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Send as Email / SMS</span>
              </button>
            </div>
          </div>

          {(lastPublishedUrl || draft.publishedPageSlug) && (
            <div className="bg-[#EDF7EE] border border-[#B6E0BA] rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#1D5E2A]">
              <span>
                This template is published as a live storefront page:{' '}
                <strong>{lastPublishedUrl || `/page/${draft.publishedPageSlug}`}</strong>
              </span>
              <a
                href={lastPublishedUrl || `/page/${draft.publishedPageSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold underline"
              >
                <span>Open Page</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* 3-Column Studio: Saved Library | Live Canvas | Inspector */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            {/* Left: Saved Reusable Template Library */}
            <div className="xl:col-span-3 bg-white border border-[#E4D9C8] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#6B5E52]">
                  Saved Templates ({templates.length})
                </h2>
                <button
                  type="button"
                  onClick={() => void loadPromoData()}
                  className="p-1 text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
                  title="Refresh templates"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
              <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                {templates.map((tpl) => {
                  const active = tpl.id === draft.id;
                  return (
                    <div
                      key={tpl.id}
                      className={`p-3 rounded-lg border transition-colors ${
                        active
                          ? 'bg-[#FFF8EB] border-[#7A241D]'
                          : 'bg-[#FAF7F2] border-[#E4D9C8] hover:border-[#9A6F26]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setDraft(tpl);
                          setSelectedBlockId(tpl.blocks[0]?.id || '');
                        }}
                        className="w-full text-left cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#1F1A16] truncate">
                            {tpl.name}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#E4D9C8] text-[#6B5E52] shrink-0">
                            {tpl.categoryTag || 'Offer'}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#6B5E52] mt-0.5 line-clamp-2">
                          {tpl.description || `${tpl.blocks.length} canvas blocks`}
                        </p>
                      </button>
                      <div className="mt-2 pt-2 border-t border-[#E4D9C8]/70 flex flex-wrap gap-1.5 text-[10px]">
                        <button
                          type="button"
                          onClick={() => void handleDuplicateSavedTemplate(tpl.id)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-[#E4D9C8] rounded cursor-pointer hover:border-[#1F1A16]"
                        >
                          <Copy className="w-3 h-3" /> Copy
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSendTemplateId(tpl.id);
                            setCampaignTitle(tpl.name);
                            setEmailSubject(tpl.emailSubject);
                            setSmsBody(tpl.smsBody);
                            setSubView('send');
                            void handlePreviewAudience();
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-[#E4D9C8] rounded cursor-pointer hover:border-[#7A241D] text-[#7A241D]"
                        >
                          <Send className="w-3 h-3" /> Use
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteTemplate(tpl.id)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-[#F2C6C6] rounded cursor-pointer text-[#9A2323] ml-auto"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add Block Palette */}
              <div className="pt-3 border-t border-[#F0E6D7] space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#6B5E52]">
                  Add Canvas Block
                </h3>
                <div className="grid grid-cols-2 gap-1.5">
                  {BLOCK_PALETTE.map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => addBlock(item.type)}
                      className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-semibold bg-[#FAF7F2] border border-[#E4D9C8] rounded hover:border-[#7A241D] cursor-pointer text-left"
                    >
                      <Plus className="w-3 h-3 text-[#7A241D] shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Center: Interactive Visual Offer Canvas */}
            <div
              className="xl:col-span-6 rounded-xl border border-[#E4D9C8] p-5 min-h-[540px]"
              style={{backgroundColor: draft.canvasBgColor}}
            >
              <div
                className="mx-auto rounded-xl border border-[#E4D9C8] overflow-hidden shadow-lg"
                style={{
                  maxWidth: `${draft.maxWidthPx}px`,
                  backgroundColor: draft.cardBgColor,
                  fontFamily:
                    draft.fontFamily === 'serif'
                      ? 'Cormorant Garamond, Georgia, serif'
                      : 'Plus Jakarta Sans, sans-serif',
                  color: draft.textColor,
                }}
              >
                {draft.blocks.length === 0 ? (
                  <div className="p-12 text-center text-xs text-[#6B5E52]">
                    Add blocks from the left panel to design your offer template.
                  </div>
                ) : (
                  draft.blocks.map((blk, idx) => {
                    const isSelected = selectedBlock?.id === blk.id;
                    const alignClass =
                      blk.align === 'left'
                        ? 'text-left'
                        : blk.align === 'right'
                          ? 'text-right'
                          : 'text-center';

                    return (
                      <div
                        key={blk.id}
                        onClick={() => setSelectedBlockId(blk.id)}
                        className={`relative group cursor-pointer transition-all ${
                          isSelected ? 'ring-2 ring-inset ring-[#7A241D]' : 'hover:ring-1 hover:ring-inset hover:ring-[#9A6F26]/60'
                        }`}
                      >
                        {/* Floating block controls */}
                        <div
                          className={`absolute top-1.5 right-1.5 z-10 flex items-center gap-1 bg-white/95 border border-[#E4D9C8] rounded shadow px-1 py-0.5 ${
                            isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                          }`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveBlock(blk.id, -1)}
                            className="p-1 hover:bg-[#FAF7F2] rounded disabled:opacity-30 cursor-pointer"
                            title="Move up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === draft.blocks.length - 1}
                            onClick={() => moveBlock(blk.id, 1)}
                            className="p-1 hover:bg-[#FAF7F2] rounded disabled:opacity-30 cursor-pointer"
                            title="Move down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateBlock(blk.id)}
                            className="p-1 hover:bg-[#FAF7F2] rounded cursor-pointer"
                            title="Duplicate block"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeBlock(blk.id)}
                            className="p-1 hover:bg-[#FDECEC] text-[#9A2323] rounded cursor-pointer"
                            title="Delete block"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>

                        {/* Render Block Preview */}
                        {blk.type === 'hero_banner' && (
                          <div
                            className={`relative px-7 ${alignClass}`}
                            style={{
                              paddingTop: `${blk.paddingY ?? 44}px`,
                              paddingBottom: `${blk.paddingY ?? 44}px`,
                              backgroundColor: blk.bgColor || '#2B1D14',
                              color: blk.textColor || '#FFFFFF',
                              backgroundImage: blk.imageUrl
                                ? `linear-gradient(rgba(20,14,10,${(blk.overlayOpacity ?? 50) / 100}),rgba(20,14,10,${(blk.overlayOpacity ?? 50) / 100})),url("${blk.imageUrl}")`
                                : undefined,
                              backgroundSize: 'cover',
                              backgroundPosition: 'center',
                            }}
                          >
                            {blk.eyebrow && (
                              <div
                                className="text-[11px] font-bold uppercase tracking-[0.2em] mb-2"
                                style={{color: blk.accentColor || '#D9B15F'}}
                              >
                                {blk.eyebrow}
                              </div>
                            )}
                            <h2 className="text-3xl font-semibold leading-tight">{blk.heading}</h2>
                            {blk.text && <p className="mt-2.5 text-sm opacity-95 max-w-md mx-auto">{blk.text}</p>}
                          </div>
                        )}

                        {blk.type === 'headline' && (
                          <div className={`px-7 pt-5 pb-2 ${alignClass}`} style={{color: blk.textColor || draft.textColor}}>
                            <h3
                              className={`font-semibold ${
                                blk.fontSize === '3xl'
                                  ? 'text-3xl'
                                  : blk.fontSize === '2xl'
                                    ? 'text-2xl'
                                    : blk.fontSize === 'xl'
                                      ? 'text-xl'
                                      : 'text-lg'
                              }`}
                            >
                              {blk.heading}
                            </h3>
                          </div>
                        )}

                        {blk.type === 'paragraph' && (
                          <div
                            className={`px-7 py-2.5 leading-relaxed ${alignClass} ${
                              blk.fontSize === 'lg' ? 'text-base' : blk.fontSize === 'sm' ? 'text-xs' : 'text-sm'
                            }`}
                            style={{color: blk.textColor || '#4A3F35'}}
                          >
                            {blk.text}
                          </div>
                        )}

                        {blk.type === 'image' && (
                          <div className={`px-7 py-3 ${alignClass}`}>
                            {blk.imageUrl ? (
                              <img
                                src={blk.imageUrl}
                                alt={blk.caption || 'Offer visual'}
                                className={`inline-block max-w-full max-h-64 object-contain ${
                                  blk.rounded ? 'rounded-lg' : ''
                                }`}
                              />
                            ) : (
                              <div className="p-6 bg-[#FAF7F2] border border-dashed border-[#CDBEAA] rounded-lg text-xs text-[#6B5E52] inline-flex items-center gap-2">
                                <ImageIcon className="w-4 h-4" /> Set image URL in inspector
                              </div>
                            )}
                            {blk.caption && (
                              <div className="text-[11px] text-[#6B5E52] mt-1.5">{blk.caption}</div>
                            )}
                          </div>
                        )}

                        {blk.type === 'coupon_box' && (
                          <div className="px-7 py-4">
                            <div
                              className={`rounded-xl border-2 border-dashed p-5 ${alignClass}`}
                              style={{
                                backgroundColor: blk.bgColor || '#FFF8EB',
                                borderColor: blk.accentColor || draft.accentColor,
                                color: blk.textColor || draft.textColor,
                              }}
                            >
                              {blk.discountBadge && (
                                <span
                                  className="inline-block px-3 py-1 text-[11px] font-bold tracking-wider text-white rounded-full mb-2"
                                  style={{backgroundColor: blk.accentColor || draft.accentColor}}
                                >
                                  {blk.discountBadge}
                                </span>
                              )}
                              {blk.heading && <div className="text-lg font-semibold mb-2">{blk.heading}</div>}
                              {blk.couponCode && (
                                <div
                                  className="inline-block px-5 py-1.5 bg-white border rounded font-mono-tabular text-lg font-bold tracking-widest"
                                  style={{
                                    borderColor: blk.accentColor || draft.accentColor,
                                    color: blk.accentColor || draft.accentColor,
                                  }}
                                >
                                  {blk.couponCode}
                                </div>
                              )}
                              {blk.validityNote && (
                                <div className="text-[11px] text-[#6B5E52] mt-2">{blk.validityNote}</div>
                              )}
                            </div>
                          </div>
                        )}

                        {blk.type === 'cta_button' && (
                          <div className={`px-7 py-4 ${alignClass}`}>
                            <span
                              className={`inline-block px-7 py-2.5 text-sm font-semibold ${
                                blk.rounded ? 'rounded-lg' : 'rounded-sm'
                              }`}
                              style={{
                                backgroundColor: blk.bgColor || draft.accentColor,
                                color: blk.textColor || '#FFFFFF',
                              }}
                            >
                              {blk.buttonLabel || 'Shop Now'}
                            </span>
                          </div>
                        )}

                        {blk.type === 'product_grid' && (
                          <div className="px-6 py-4 space-y-2.5">
                            {blk.heading && (
                              <h4 className="text-center text-lg font-semibold">{blk.heading}</h4>
                            )}
                            <div className="grid grid-cols-2 gap-3">
                              {(blk.productIds && blk.productIds.length > 0
                                ? blk.productIds
                                    .map((id) => products.find((p) => p.id === id))
                                    .filter((p): p is Product => Boolean(p))
                                : products.slice(0, 2)
                              )
                                .slice(0, 4)
                                .map((p) => (
                                  <div
                                    key={p.id}
                                    className="p-2.5 rounded-lg border border-[#E4D9C8] bg-[#FAF7F2] text-center"
                                  >
                                    <img
                                      src={p.imageUrl || p.galleryUrls?.[0]}
                                      alt={p.name}
                                      className="w-full h-24 object-contain rounded mb-1.5"
                                    />
                                    <div className="text-xs font-semibold truncate">{p.name}</div>
                                    <div className="text-xs font-bold text-[#7A241D]">
                                      ₹{p.salePrice && p.salePrice > 0 ? p.salePrice : p.regularPrice}
                                    </div>
                                  </div>
                                ))}
                            </div>
                          </div>
                        )}

                        {blk.type === 'divider' && (
                          <div className="px-7 py-3">
                            <hr style={{borderColor: blk.accentColor || '#E4D9C8'}} />
                          </div>
                        )}

                        {blk.type === 'spacer' && (
                          <div style={{height: `${blk.heightPx ?? 24}px`}} />
                        )}

                        {blk.type === 'footer_note' && (
                          <div
                            className={`px-7 py-4 text-[11px] bg-[#FAF7F2] border-t border-[#EDE4D8] ${alignClass}`}
                            style={{color: blk.textColor || '#6B5E52'}}
                          >
                            {blk.text}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right: Block & Canvas Inspector */}
            <div className="xl:col-span-3 bg-white border border-[#E4D9C8] rounded-xl p-4 space-y-4 text-xs">
              <div className="space-y-2.5 pb-3 border-b border-[#F0E6D7]">
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#6B5E52]">
                  Canvas Theme
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10px] font-semibold">Outer BG</span>
                    <input
                      type="color"
                      value={draft.canvasBgColor}
                      onChange={(e) => setDraft((p) => ({...p, canvasBgColor: e.target.value}))}
                      className="w-full h-8 rounded border border-[#E4D9C8] cursor-pointer"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] font-semibold">Card BG</span>
                    <input
                      type="color"
                      value={draft.cardBgColor}
                      onChange={(e) => setDraft((p) => ({...p, cardBgColor: e.target.value}))}
                      className="w-full h-8 rounded border border-[#E4D9C8] cursor-pointer"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] font-semibold">Accent</span>
                    <input
                      type="color"
                      value={draft.accentColor}
                      onChange={(e) => setDraft((p) => ({...p, accentColor: e.target.value}))}
                      className="w-full h-8 rounded border border-[#E4D9C8] cursor-pointer"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] font-semibold">Text</span>
                    <input
                      type="color"
                      value={draft.textColor}
                      onChange={(e) => setDraft((p) => ({...p, textColor: e.target.value}))}
                      className="w-full h-8 rounded border border-[#E4D9C8] cursor-pointer"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10px] font-semibold">Font Style</span>
                    <select
                      value={draft.fontFamily}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          fontFamily: e.target.value === 'serif' ? 'serif' : 'sans',
                        }))
                      }
                      className="w-full px-2 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    >
                      <option value="serif">Classic Serif</option>
                      <option value="sans">Modern Sans</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] font-semibold">Width (px)</span>
                    <input
                      type="number"
                      min={480}
                      max={820}
                      value={draft.maxWidthPx}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          maxWidthPx: Math.max(480, Math.min(820, Number(e.target.value) || 640)),
                        }))
                      }
                      className="w-full px-2 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                  </label>
                </div>
              </div>

              {selectedBlock ? (
                <div className="space-y-2.5">
                  <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#7A241D]">
                    Edit Block: {selectedBlock.type.replace('_', ' ')}
                  </h2>

                  {('eyebrow' in selectedBlock || selectedBlock.type === 'hero_banner') && (
                    <div>
                      <label className="block font-semibold mb-1">Eyebrow</label>
                      <input
                        value={selectedBlock.eyebrow || ''}
                        onChange={(e) => updateBlock(selectedBlock.id, {eyebrow: e.target.value})}
                        className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                    </div>
                  )}

                  {(selectedBlock.type === 'hero_banner' ||
                    selectedBlock.type === 'headline' ||
                    selectedBlock.type === 'coupon_box' ||
                    selectedBlock.type === 'product_grid') && (
                    <div>
                      <label className="block font-semibold mb-1">Heading</label>
                      <input
                        value={selectedBlock.heading || ''}
                        onChange={(e) => updateBlock(selectedBlock.id, {heading: e.target.value})}
                        className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                    </div>
                  )}

                  {(selectedBlock.type === 'hero_banner' ||
                    selectedBlock.type === 'paragraph' ||
                    selectedBlock.type === 'footer_note') && (
                    <div>
                      <label className="block font-semibold mb-1">Text</label>
                      <textarea
                        rows={3}
                        value={selectedBlock.text || ''}
                        onChange={(e) => updateBlock(selectedBlock.id, {text: e.target.value})}
                        className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                    </div>
                  )}

                  {(selectedBlock.type === 'hero_banner' || selectedBlock.type === 'image') && (
                    <div>
                      <label className="block font-semibold mb-1">Image URL</label>
                      <input
                        value={selectedBlock.imageUrl || ''}
                        onChange={(e) => updateBlock(selectedBlock.id, {imageUrl: e.target.value})}
                        placeholder="/uploads/... or https://..."
                        className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                    </div>
                  )}

                  {selectedBlock.type === 'coupon_box' && (
                    <>
                      <div>
                        <label className="block font-semibold mb-1">Discount Badge</label>
                        <input
                          value={selectedBlock.discountBadge || ''}
                          onChange={(e) =>
                            updateBlock(selectedBlock.id, {discountBadge: e.target.value})
                          }
                          className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Coupon Code</label>
                        <input
                          value={selectedBlock.couponCode || ''}
                          onChange={(e) =>
                            updateBlock(selectedBlock.id, {couponCode: e.target.value})
                          }
                          className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular uppercase"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Validity Note</label>
                        <input
                          value={selectedBlock.validityNote || ''}
                          onChange={(e) =>
                            updateBlock(selectedBlock.id, {validityNote: e.target.value})
                          }
                          className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                      </div>
                    </>
                  )}

                  {selectedBlock.type === 'cta_button' && (
                    <>
                      <div>
                        <label className="block font-semibold mb-1">Button Label</label>
                        <input
                          value={selectedBlock.buttonLabel || ''}
                          onChange={(e) =>
                            updateBlock(selectedBlock.id, {buttonLabel: e.target.value})
                          }
                          className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Button Link</label>
                        <input
                          value={selectedBlock.buttonUrl || ''}
                          onChange={(e) =>
                            updateBlock(selectedBlock.id, {buttonUrl: e.target.value})
                          }
                          placeholder="/category/... or https://..."
                          className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                      </div>
                    </>
                  )}

                  {selectedBlock.type === 'product_grid' && (
                    <div>
                      <label className="block font-semibold mb-1">Select Products (max 4)</label>
                      <div className="max-h-40 overflow-y-auto space-y-1 border border-[#E4D9C8] rounded p-2 bg-[#FAF7F2]">
                        {products.slice(0, 30).map((p) => {
                          const checked = (selectedBlock.productIds || []).includes(p.id);
                          return (
                            <label key={p.id} className="flex items-center gap-2 cursor-pointer text-[11px]">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => {
                                  const curr = selectedBlock.productIds || [];
                                  const next = checked
                                    ? curr.filter((x) => x !== p.id)
                                    : [...curr, p.id].slice(0, 4);
                                  updateBlock(selectedBlock.id, {productIds: next});
                                }}
                                className="accent-[#7A241D]"
                              />
                              <span className="truncate">{p.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {selectedBlock.type === 'hero_banner' && (
                    <div>
                      <label className="block font-semibold mb-1">
                        Overlay Darkness ({selectedBlock.overlayOpacity ?? 50}%)
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={85}
                        value={selectedBlock.overlayOpacity ?? 50}
                        onChange={(e) =>
                          updateBlock(selectedBlock.id, {overlayOpacity: Number(e.target.value)})
                        }
                        className="w-full accent-[#7A241D]"
                      />
                    </div>
                  )}

                  {selectedBlock.type === 'spacer' && (
                    <div>
                      <label className="block font-semibold mb-1">Height (px)</label>
                      <input
                        type="number"
                        min={8}
                        max={80}
                        value={selectedBlock.heightPx ?? 24}
                        onChange={(e) =>
                          updateBlock(selectedBlock.id, {heightPx: Number(e.target.value) || 24})
                        }
                        className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2">
                    <label className="space-y-1">
                      <span className="text-[10px] font-semibold">BG</span>
                      <input
                        type="color"
                        value={selectedBlock.bgColor || '#FFFFFF'}
                        onChange={(e) => updateBlock(selectedBlock.id, {bgColor: e.target.value})}
                        className="w-full h-7 rounded border border-[#E4D9C8]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] font-semibold">Text</span>
                      <input
                        type="color"
                        value={selectedBlock.textColor || '#1F1A16'}
                        onChange={(e) => updateBlock(selectedBlock.id, {textColor: e.target.value})}
                        className="w-full h-7 rounded border border-[#E4D9C8]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] font-semibold">Accent</span>
                      <input
                        type="color"
                        value={selectedBlock.accentColor || '#7A241D'}
                        onChange={(e) =>
                          updateBlock(selectedBlock.id, {accentColor: e.target.value})
                        }
                        className="w-full h-7 rounded border border-[#E4D9C8]"
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Alignment</label>
                    <div className="grid grid-cols-3 gap-1">
                      {(['left', 'center', 'right'] as const).map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => updateBlock(selectedBlock.id, {align: a})}
                          className={`py-1 rounded border text-[11px] font-semibold capitalize cursor-pointer ${
                            selectedBlock.align === a
                              ? 'bg-[#7A241D] text-white border-[#7A241D]'
                              : 'bg-[#FAF7F2] border-[#E4D9C8]'
                          }`}
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-[#6B5E52]">Click any block on the canvas to edit it.</p>
              )}

              <div className="pt-3 border-t border-[#F0E6D7] space-y-2">
                <label className="block font-semibold">Default Email Subject</label>
                <input
                  value={draft.emailSubject}
                  onChange={(e) => setDraft((p) => ({...p, emailSubject: e.target.value}))}
                  className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
                <label className="block font-semibold">Default SMS Copy</label>
                <textarea
                  rows={2}
                  value={draft.smsBody}
                  onChange={(e) => setDraft((p) => ({...p, smsBody: e.target.value}))}
                  className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
                <p className="text-[10px] text-[#6B5E52]">
                  Tokens: &#123;&#123;name&#125;&#125;, &#123;&#123;storeName&#125;&#125;, &#123;&#123;couponCode&#125;&#125;, &#123;&#123;offerUrl&#125;&#125;
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SUB-VIEW 2: SEND PROMOTIONAL EMAIL & SMS ==================== */}
      {subView === 'send' && (
        <form onSubmit={handleSendCampaign} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Audience Builder */}
          <div className="lg:col-span-7 bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#7A241D]" />
                <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                  1. Target Audience Filter
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void handlePreviewAudience()}
                disabled={previewingAudience}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold border border-[#E4D9C8] bg-[#FAF7F2] rounded-lg cursor-pointer hover:border-[#7A241D]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${previewingAudience ? 'animate-spin' : ''}`} />
                <span>Refresh Match Count</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  {id: 'inactive_since', label: 'Not Purchased For'},
                  {id: 'category', label: 'By Category'},
                  {id: 'customer_age', label: 'Old Customers (Age)'},
                  {id: 'five_star_review', label: '5-Star Reviewers'},
                  {id: 'repeat_buyers', label: 'Repeat Buyers'},
                  {id: 'high_value', label: 'High Value VIP'},
                  {id: 'newsletter_subscribers', label: 'Newsletter List'},
                  {id: 'all', label: 'All Contacts'},
                ] as Array<{id: PromoAudienceMode; label: string}>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setFilter((p) => ({...p, mode: m.id}))}
                  className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer text-left ${
                    filter.mode === m.id
                      ? 'bg-[#FFF8EB] border-[#7A241D] text-[#7A241D]'
                      : 'bg-[#FAF7F2] border-[#E4D9C8] text-[#1F1A16]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Filter Specific Controls */}
            {filter.mode === 'inactive_since' && (
              <div className="p-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-semibold">Not purchased in the last:</span>
                  <div className="flex rounded-lg border border-[#E4D9C8] overflow-hidden bg-white">
                    {(['months', 'years'] as const).map((unit) => (
                      <button
                        key={unit}
                        type="button"
                        onClick={() =>
                          setFilter((p) => ({
                            ...p,
                            inactiveDurationUnit: unit,
                            inactiveDurationValue: 1,
                          }))
                        }
                        className={`px-3 py-1 font-semibold capitalize cursor-pointer ${
                          filter.inactiveDurationUnit === unit
                            ? 'bg-[#7A241D] text-white'
                            : 'text-[#1F1A16]'
                        }`}
                      >
                        {unit}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(filter.inactiveDurationUnit === 'years'
                    ? INACTIVE_YEAR_OPTIONS
                    : INACTIVE_MONTH_OPTIONS
                  ).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setFilter((p) => ({...p, inactiveDurationValue: n}))}
                      className={`px-3 py-1.5 rounded border font-semibold cursor-pointer ${
                        filter.inactiveDurationValue === n
                          ? 'bg-[#7A241D] text-white border-[#7A241D]'
                          : 'bg-white border-[#E4D9C8]'
                      }`}
                    >
                      {n} {filter.inactiveDurationUnit === 'years' ? 'Yr' : 'Mo'}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={filter.inactiveDurationValue || 1}
                    onChange={(e) =>
                      setFilter((p) => ({
                        ...p,
                        inactiveDurationValue: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    className="w-20 px-2 py-1 border border-[#E4D9C8] rounded bg-white"
                    title="Custom number"
                  />
                </div>
              </div>
            )}

            {filter.mode === 'category' && (
              <div className="p-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg space-y-2">
                <div className="font-semibold">Select Product Categories Purchased/Reviewed:</div>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const checked = (filter.categories || []).includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleCategory(cat)}
                        className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                          checked
                            ? 'bg-[#7A241D] text-white border-[#7A241D]'
                            : 'bg-white border-[#E4D9C8]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {filter.mode === 'customer_age' && (
              <div className="p-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg space-y-2">
                <div className="font-semibold">Customer Account / First Order Age (minimum):</div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    {days: 30, label: '1 Month+'},
                    {days: 90, label: '3 Months+'},
                    {days: 180, label: '6 Months+'},
                    {days: 365, label: '1 Year+'},
                    {days: 730, label: '2 Years+'},
                    {days: 1095, label: '3 Years+'},
                    {days: 1460, label: '4 Years+'},
                    {days: 1825, label: '5 Years+'},
                  ].map((opt) => (
                    <button
                      key={opt.days}
                      type="button"
                      onClick={() => setFilter((p) => ({...p, minAccountAgeDays: opt.days}))}
                      className={`px-3 py-1.5 rounded border font-semibold cursor-pointer ${
                        filter.minAccountAgeDays === opt.days
                          ? 'bg-[#7A241D] text-white border-[#7A241D]'
                          : 'bg-white border-[#E4D9C8]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    value={filter.minAccountAgeDays || 30}
                    onChange={(e) =>
                      setFilter((p) => ({...p, minAccountAgeDays: Math.max(1, Number(e.target.value) || 1)}))
                    }
                    className="w-24 px-2 py-1 border border-[#E4D9C8] rounded bg-white"
                    placeholder="Days"
                  />
                </div>
              </div>
            )}

            {filter.mode === 'five_star_review' && (
              <div className="p-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg flex flex-wrap items-center gap-3">
                <Star className="w-4 h-4 text-[#9A6F26]" />
                <span className="font-semibold">Minimum Review Rating:</span>
                {[5, 4, 3].map((stars) => (
                  <button
                    key={stars}
                    type="button"
                    onClick={() => setFilter((p) => ({...p, minRating: stars}))}
                    className={`px-3 py-1 rounded border font-semibold cursor-pointer ${
                      filter.minRating === stars
                        ? 'bg-[#1D5E2A] text-white border-[#1D5E2A]'
                        : 'bg-white border-[#E4D9C8]'
                    }`}
                  >
                    {stars}★ &amp; Up
                  </button>
                ))}
              </div>
            )}

            {filter.mode === 'repeat_buyers' && (
              <div className="p-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg flex items-center gap-3">
                <span className="font-semibold">Minimum Orders Placed:</span>
                <input
                  type="number"
                  min={2}
                  value={filter.minOrders || 2}
                  onChange={(e) => setFilter((p) => ({...p, minOrders: Math.max(2, Number(e.target.value) || 2)}))}
                  className="w-24 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                />
              </div>
            )}

            {filter.mode === 'high_value' && (
              <div className="p-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg flex items-center gap-3">
                <span className="font-semibold">Minimum Lifetime Spend (₹):</span>
                <input
                  type="number"
                  min={100}
                  step={500}
                  value={filter.minTotalSpend || 5000}
                  onChange={(e) => setFilter((p) => ({...p, minTotalSpend: Math.max(0, Number(e.target.value) || 0)}))}
                  className="w-32 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                />
              </div>
            )}

            {/* Audience Preview Results */}
            {audiencePreview && (
              <div className="pt-3 border-t border-[#F0E6D7] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#1F1A16]">
                    Matched: <strong className="text-[#7A241D]">{audiencePreview.totalMatched}</strong>{' '}
                    ({audiencePreview.emailCount} email · {audiencePreview.phoneCount} SMS)
                  </span>
                  <span className="text-[11px] text-[#6B5E52]">
                    {audiencePreview.audienceSummary}
                  </span>
                </div>
                {audiencePreview.sample.length > 0 && (
                  <div className="max-h-52 overflow-y-auto border border-[#E4D9C8] rounded-lg">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-[#FAF7F2] sticky top-0 border-b border-[#E4D9C8]">
                        <tr>
                          <th className="py-1.5 px-2.5">Customer</th>
                          <th className="py-1.5 px-2.5">Email / Phone</th>
                          <th className="py-1.5 px-2.5">Orders</th>
                          <th className="py-1.5 px-2.5">Top Rating</th>
                        </tr>
                      </thead>
                      <tbody>
                        {audiencePreview.sample.map((r) => (
                          <tr key={r.key} className="border-b border-[#F3ECE1]">
                            <td className="py-1.5 px-2.5 font-semibold">{r.name}</td>
                            <td className="py-1.5 px-2.5 text-[#6B5E52]">
                              {r.email || '—'} {r.phone ? `· ${r.phone}` : ''}
                            </td>
                            <td className="py-1.5 px-2.5 tabular-nums">{r.ordersCount}</td>
                            <td className="py-1.5 px-2.5">{r.topRating ? `${r.topRating}★` : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Campaign Compose & Dispatch */}
          <div className="lg:col-span-5 bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4 text-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#9A6F26]" />
              <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                2. Compose &amp; Send
              </h2>
            </div>

            <div>
              <label className="block font-semibold mb-1">Campaign Title</label>
              <input
                value={campaignTitle}
                onChange={(e) => setCampaignTitle(e.target.value)}
                placeholder="e.g. 6-Month Winback Offer"
                className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Delivery Channel</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    {id: 'email', label: 'Email Only', icon: Mail},
                    {id: 'sms', label: 'SMS Only', icon: Smartphone},
                    {id: 'both', label: 'Email + SMS', icon: Send},
                  ] as const
                ).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setChannel(ch.id)}
                    className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border font-semibold cursor-pointer ${
                      channel === ch.id
                        ? 'bg-[#7A241D] text-white border-[#7A241D]'
                        : 'bg-[#FAF7F2] border-[#E4D9C8]'
                    }`}
                  >
                    <ch.icon className="w-3.5 h-3.5" />
                    <span>{ch.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Offer Template (for Email &amp; Link)</label>
              <select
                value={sendTemplateId}
                onChange={(e) => setSendTemplateId(e.target.value)}
                className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} {t.publishedPageSlug ? '(Published Page)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {(channel === 'email' || channel === 'both') && (
              <div>
                <label className="block font-semibold mb-1">Email Subject</label>
                <input
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="Special Offer from {{storeName}}"
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
            )}

            {(channel === 'sms' || channel === 'both') && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold">SMS Message</label>
                  <span className="text-[11px] text-[#6B5E52]">{smsBody.length}/480</span>
                </div>
                <textarea
                  rows={3}
                  maxLength={480}
                  value={smsBody}
                  onChange={(e) => setSmsBody(e.target.value)}
                  placeholder="Namaste {{name}}! Use {{couponCode}} at {{storeName}}..."
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={sendingCampaign}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#7A241D] hover:bg-[#621C16] rounded-lg cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{sendingCampaign ? 'Sending Campaign...' : 'Send Promotional Campaign'}</span>
            </button>
            <p className="text-[11px] text-[#6B5E52]">
              Respects your configured Email &amp; SMS gateway settings in <strong>{settings.websiteName}</strong>.
              If server keys are not connected yet, deliveries safely record in Preview Mode.
            </p>
          </div>
        </form>
      )}

      {/* ==================== SUB-VIEW 3: CAMPAIGN HISTORY ==================== */}
      {subView === 'history' && (
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
              Sent Campaign History ({campaignLogs.length})
            </h2>
            <button
              type="button"
              onClick={() => void loadPromoData()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#E4D9C8] bg-[#FAF7F2] rounded cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
          {campaignLogs.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#6B5E52] bg-[#FAF7F2] rounded-lg border border-dashed border-[#E4D9C8]">
              No promotional campaigns sent yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#E4D9C8] text-[11px] uppercase tracking-wider text-[#6B5E52]">
                    <th className="py-2 px-3">Date</th>
                    <th className="py-2 px-3">Campaign</th>
                    <th className="py-2 px-3">Audience Filter</th>
                    <th className="py-2 px-3">Channel</th>
                    <th className="py-2 px-3">Sent</th>
                    <th className="py-2 px-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {campaignLogs.map((c) => (
                    <tr key={c.id} className="border-b border-[#F3ECE1]">
                      <td className="py-2.5 px-3 whitespace-nowrap text-[#6B5E52]">
                        {new Date(c.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-[#1F1A16]">
                        <div>{c.title}</div>
                        {c.templateName && (
                          <div className="text-[10px] font-normal text-[#6B5E52]">
                            Template: {c.templateName}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-[#4A3F35]">{c.audienceSummary}</td>
                      <td className="py-2.5 px-3 uppercase font-semibold text-[11px]">{c.channel}</td>
                      <td className="py-2.5 px-3 tabular-nums">
                        {c.emailSentCount} email · {c.smsSentCount} SMS
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${
                            c.status === 'completed'
                              ? 'bg-[#EDF7EE] border-[#B6E0BA] text-[#1D5E2A]'
                              : 'bg-[#FFF8EB] border-[#F0D5A0] text-[#8A5B0E]'
                          }`}
                        >
                          {c.status}
                        </span>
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
