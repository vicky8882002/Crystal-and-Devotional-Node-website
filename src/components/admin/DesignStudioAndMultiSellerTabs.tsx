import {
  ArrowDown,
  ArrowUp,
  Check,
  Coins,
  LayoutGrid,
  LayoutPanelTop,
  Palette,
  Plus,
  Search,
  Sparkles,
  Store,
  Trash2,
  UploadCloud,
  Users,
  Wallet,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from 'react';
import {
  FOOTER_100_STYLES,
  FOOTER_ARCHETYPES_10,
  GOOGLE_REVIEW_100_STYLES,
  GOOGLE_REVIEW_ARCHETYPES_10,
  TESTIMONIAL_100_STYLES,
  TESTIMONIAL_ARCHETYPES_10,
} from '../../lib/designPresets.ts';
import {
  formatINR,
  type FooterBuilderConfig,
  type FooterLinkItem,
  type FooterRowConfig,
  type FooterSocialItem,
  type FooterWidget,
  type FooterWidgetType,
  type MarketplaceDispute,
  type MenuLinkType,
  type MultiSellerConfig,
  type OrderVendorSplit,
  type PayoutGatewayMethod,
  type Product,
  type SellerReview,
  type SocialPlatform,
  type StoreSettings,
  type TopHeaderCmsConfig,
  type VendorMembershipPlan,
  type VendorPayoutRecord,
  type VendorProfile,
  type VendorWithdrawalRequest,
} from '../../lib/storeTypes.ts';
import {
  DEFAULT_FOOTER_BUILDER,
  DEFAULT_MULTI_SELLER_CONFIG,
  DEFAULT_TOP_HEADER_CMS,
  OFFWHITE_EMERALD_GOLD_FOOTER_COLORS,
  SOCIAL_PLATFORM_OPTIONS,
  createDefaultFooterRow,
  createDefaultFooterWidget,
} from '../../lib/themeAndBuilder.ts';
import {ResilientImage} from '../ResilientImage.tsx';
import {SacredIconPicker} from './ElementorAndShortcodeEditors.tsx';

/* -------------------------------------------------------------------------- */
/* 1. TOP HEADER CMS EDITOR CARD (Used in Admin -> Homepage CMS)               */
/* -------------------------------------------------------------------------- */

interface SettingsEditorProps {
  settings: StoreSettings;
  setSettings: Dispatch<SetStateAction<StoreSettings | null>>;
  onSaveSettings: (next: StoreSettings) => void;
  savingSettings: boolean;
  onJumpToColorSection?: (sectionId: string) => void;
}

export function TopHeaderCmsEditorCard({
  settings,
  setSettings,
  onSaveSettings,
  savingSettings,
  onJumpToColorSection,
}: SettingsEditorProps) {
  const top: TopHeaderCmsConfig = {
    ...DEFAULT_TOP_HEADER_CMS,
    ...(settings.homepage.topHeader || {}),
  };

  function updateTop(patch: Partial<TopHeaderCmsConfig>) {
    setSettings((prev) =>
      prev
        ? {
            ...prev,
            homepage: {
              ...prev.homepage,
              topHeader: {
                ...DEFAULT_TOP_HEADER_CMS,
                ...(prev.homepage.topHeader || {}),
                ...patch,
              },
            },
          }
        : prev,
    );
  }

  return (
    <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#1F1A16] flex items-center gap-2">
            <LayoutPanelTop className="w-5 h-5 text-[#7A241D]" />
            <span>Top Announcement Header &amp; Utility Bar CMS</span>
          </h2>
          <p className="text-xs text-[#6B5E52] mt-0.5">
            Easily enable/disable the top bar, edit announcement copy, toggle Google Translate,
            currency switcher, Seller Portal link, or customize bar colors.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F1A16] cursor-pointer">
            <input
              type="checkbox"
              checked={top.enabled}
              onChange={(e) => updateTop({enabled: e.target.checked})}
              className="accent-[#7A241D]"
            />
            <span>{top.enabled ? 'Top Bar Enabled' : 'Top Bar Disabled'}</span>
          </label>
          {onJumpToColorSection && (
            <button
              type="button"
              onClick={() => onJumpToColorSection('header_footer')}
              className="px-3 py-2 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] hover:border-[#7A241D] rounded-md whitespace-nowrap cursor-pointer"
            >
              Change / Set Color →
            </button>
          )}
          <button
            type="button"
            disabled={savingSettings}
            onClick={() => onSaveSettings(settings)}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
          >
            {savingSettings ? 'Saving...' : 'Save Top Header'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-3">
          <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
            Opening Text
          </label>
          <input
            type="text"
            value={top.announcementText}
            onChange={(e) => updateTop({announcementText: e.target.value})}
            placeholder="Complimentary"
            className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          />
        </div>
        <div className="md:col-span-3">
          <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
            Highlighted Offer Phrase
          </label>
          <input
            type="text"
            value={top.announcementHighlight}
            onChange={(e) => updateTop({announcementHighlight: e.target.value})}
            placeholder="5 Mukhi Nepali Rudraksha"
            className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          />
        </div>
        <div className="md:col-span-3">
          <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
            Closing Suffix
          </label>
          <input
            type="text"
            value={top.announcementSuffix}
            onChange={(e) => updateTop({announcementSuffix: e.target.value})}
            placeholder="on prepaid orders"
            className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          />
        </div>
        <div className="md:col-span-3">
          <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
            Right Utility Custom Note (Optional)
          </label>
          <input
            type="text"
            value={top.customUtilityText || ''}
            onChange={(e) => updateTop({customUtilityText: e.target.value})}
            placeholder="e.g. Support: +91 98765..."
            className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-3">
          <SacredIconPicker
            label="Announcement Left Icon"
            value={top.announcementIconKey || 'sparkles'}
            onChange={(key) => updateTop({announcementIconKey: key, showSparkleIcon: key !== 'none'})}
          />
        </div>
        <div className="md:col-span-3">
          <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
            Top Bar Background (blank = theme default)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={top.bgColor || settings.theme?.announcementBgColor || '#1F1A16'}
              onChange={(e) => updateTop({bgColor: e.target.value})}
              className="w-9 h-8 rounded border border-[#E4D9C8] cursor-pointer"
            />
            <input
              type="text"
              value={top.bgColor || ''}
              onChange={(e) => updateTop({bgColor: e.target.value})}
              placeholder="#1F1A16"
              className="flex-1 px-2.5 py-1.5 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
        </div>
        <div className="md:col-span-3">
          <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
            Top Bar Text Color
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={top.textColor || settings.theme?.announcementTextColor || '#F3ECE1'}
              onChange={(e) => updateTop({textColor: e.target.value})}
              className="w-9 h-8 rounded border border-[#E4D9C8] cursor-pointer"
            />
            <input
              type="text"
              value={top.textColor || ''}
              onChange={(e) => updateTop({textColor: e.target.value})}
              placeholder="#F3ECE1"
              className="flex-1 px-2.5 py-1.5 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
        </div>
        <div className="md:col-span-3">
          <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
            Highlight Accent Color
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={top.highlightColor || '#E8C67A'}
              onChange={(e) => updateTop({highlightColor: e.target.value})}
              className="w-9 h-8 rounded border border-[#E4D9C8] cursor-pointer"
            />
            <input
              type="text"
              value={top.highlightColor || '#E8C67A'}
              onChange={(e) => updateTop({highlightColor: e.target.value})}
              className="flex-1 px-2.5 py-1.5 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
        </div>
        <div className="md:col-span-12 flex justify-end">
          <button
            type="button"
            disabled={savingSettings}
            onClick={() => onSaveSettings(settings)}
            className="px-3 py-1.5 rounded text-[11px] font-semibold bg-[#7A241D] hover:bg-[#5E1A15] text-white cursor-pointer disabled:opacity-50"
          >
            {savingSettings ? 'Saving…' : 'Save Top Bar Colors'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 pt-2 border-t border-[#F3ECE1] text-xs font-medium text-[#1F1A16]">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={top.showLanguageSelector !== false}
            onChange={(e) => updateTop({showLanguageSelector: e.target.checked})}
            className="accent-[#7A241D]"
          />
          <span>Show Google Translate Language Switcher</span>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={top.showCurrencySelector !== false}
            onChange={(e) => updateTop({showCurrencySelector: e.target.checked})}
            className="accent-[#7A241D]"
          />
          <span>Show Currency Switcher</span>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={top.showAccountLink !== false}
            onChange={(e) => updateTop({showAccountLink: e.target.checked})}
            className="accent-[#7A241D]"
          />
          <span>Show Sign In / Account Link</span>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={top.showSellerLink !== false}
            onChange={(e) => updateTop({showSellerLink: e.target.checked})}
            className="accent-[#7A241D]"
          />
          <span>Show Seller Portal Link (when Multi-Seller ON)</span>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(top.showTrackOrderLink)}
            onChange={(e) => updateTop({showTrackOrderLink: e.target.checked})}
            className="accent-[#7A241D]"
          />
          <span>Show Track Order Shortcut</span>
        </label>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. 100 GOOGLE REVIEW STYLES + 100 TESTIMONIAL STYLES PICKER                 */
/* -------------------------------------------------------------------------- */

export function ReviewAndTestimonialStylePicker({
  settings,
  setSettings,
  onSaveSettings,
  savingSettings,
  onJumpToColorSection,
}: SettingsEditorProps) {
  const [subMode, setSubMode] = useState<'google' | 'testimonials'>(() => {
    try {
      const saved = localStorage.getItem('advitya_admin_review_picker_submode');
      return saved === 'testimonials' ? 'testimonials' : 'google';
    } catch {
      return 'google';
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('advitya_admin_review_picker_submode', subMode);
    } catch {
      // ignore storage error
    }
  }, [subMode]);
  const [archFilter, setArchFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const googleCfg = settings.homepage.googleReviews;
  const testCfg = settings.homepage.testimonialConfig || {styleId: 1};

  const activeStyles = subMode === 'google' ? GOOGLE_REVIEW_100_STYLES : TESTIMONIAL_100_STYLES;
  const activeArchetypes =
    subMode === 'google' ? GOOGLE_REVIEW_ARCHETYPES_10 : TESTIMONIAL_ARCHETYPES_10;
  const currentStyleId =
    subMode === 'google' ? googleCfg?.styleId || 1 : testCfg.styleId || 1;

  const filteredStyles = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return activeStyles.filter((st) => {
      if (archFilter !== 'all' && st.archetype.key !== archFilter) return false;
      if (q && !st.name.toLowerCase().includes(q) && !String(st.id).includes(q)) return false;
      return true;
    });
  }, [activeStyles, archFilter, searchTerm]);

  function selectStyle(id: number) {
    setSettings((prev) => {
      if (!prev) return prev;
      if (subMode === 'google') {
        if (!prev.homepage.googleReviews) return prev;
        return {
          ...prev,
          homepage: {
            ...prev.homepage,
            googleReviews: {
              ...prev.homepage.googleReviews,
              styleId: id,
            },
          },
        };
      }
      return {
        ...prev,
        homepage: {
          ...prev.homepage,
          testimonialConfig: {
            ...(prev.homepage.testimonialConfig || {}),
            styleId: id,
          },
        },
      };
    });
  }

  return (
    <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#1F1A16] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#9A6F26]" />
            <span>100 Google Business &amp; 100 Testimonial Style Library</span>
          </h2>
          <p className="text-xs text-[#6B5E52] mt-0.5">
            Choose from 100 Google Business Review layouts and 100 Testimonial styles (10 layout
            structures × 10 palettes) with optional color overrides.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onJumpToColorSection && (
            <button
              type="button"
              onClick={() =>
                onJumpToColorSection(
                  subMode === 'google' ? 'google_reviews_colors' : 'testimonials_colors',
                )
              }
              className="px-3 py-2 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] hover:border-[#7A241D] rounded-md whitespace-nowrap cursor-pointer"
            >
              Change / Set Color →
            </button>
          )}
          <button
            type="button"
            disabled={savingSettings}
            onClick={() => onSaveSettings(settings)}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer shrink-0"
          >
            {savingSettings ? 'Saving...' : 'Save Review Styles'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex border border-[#E4D9C8] rounded-lg p-1 bg-[#FAF7F2]">
          <button
            type="button"
            onClick={() => {
              setSubMode('google');
              setArchFilter('all');
            }}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              subMode === 'google' ? 'bg-[#7A241D] text-white' : 'text-[#6B5E52]'
            }`}
          >
            100 Google Review Styles (#{googleCfg?.styleId || 1})
          </button>
          <button
            type="button"
            onClick={() => {
              setSubMode('testimonials');
              setArchFilter('all');
            }}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              subMode === 'testimonials' ? 'bg-[#7A241D] text-white' : 'text-[#6B5E52]'
            }`}
          >
            100 Testimonial Styles (#{testCfg.styleId || 1})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={archFilter}
            onChange={(e) => setArchFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          >
            <option value="all">All 10 Layout Structures (100 Styles)</option>
            {activeArchetypes.map((a) => (
              <option key={a.key} value={a.key}>
                {a.name}
              </option>
            ))}
          </select>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#8C7E70] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search #1-100 or palette..."
              className="pl-8 pr-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2] w-48"
            />
          </div>
        </div>
      </div>

      {/* Scrollable Grid of 100 Styles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-72 overflow-y-auto p-1 bg-[#FAF7F2] rounded-lg border border-[#E4D9C8]">
        {filteredStyles.map((st) => {
          const active = currentStyleId === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => selectStyle(st.id)}
              className={`text-left p-3 rounded-lg border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                active
                  ? 'border-[#7A241D] bg-white ring-2 ring-[#7A241D]/25'
                  : 'border-[#E4D9C8] bg-white/80 hover:border-[#B58938]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tabular text-[11px] font-bold text-[#7A241D]">
                  Style #{String(st.id).padStart(3, '0')}
                </span>
                <div className="flex items-center gap-1">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/15"
                    style={{backgroundColor: st.bgColor}}
                    title="Section BG"
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/15"
                    style={{backgroundColor: st.cardBgColor}}
                    title="Card Surface"
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/15"
                    style={{backgroundColor: st.accentColor}}
                    title="Accent"
                  />
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#1F1A16] leading-snug">
                  {st.archetype.name}
                </p>
                <p className="text-[11px] text-[#6B5E52]">
                  {st.palette.name} · {st.archetype.displayMode.replace('_', ' ')}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Custom Color & Heading Overrides */}
      {subMode === 'google' && googleCfg && (
        <div className="p-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(
            [
              ['bgColor', 'Section Background Override'],
              ['cardBgColor', 'Review Card Background'],
              ['textColor', 'Text Color Override'],
              ['accentColor', 'Accent & Star Bar Color'],
            ] as const
          ).map(([field, label]) => (
            <div key={field}>
              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">{label}</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={googleCfg[field] || '#FFFFFF'}
                  onChange={(e) =>
                    setSettings((prev) =>
                      prev && prev.homepage.googleReviews
                        ? {
                            ...prev,
                            homepage: {
                              ...prev.homepage,
                              googleReviews: {
                                ...prev.homepage.googleReviews,
                                [field]: e.target.value,
                              },
                            },
                          }
                        : prev,
                    )
                  }
                  className="w-8 h-7 rounded border border-[#E4D9C8] cursor-pointer"
                />
                <input
                  type="text"
                  value={googleCfg[field] || ''}
                  placeholder="Preset default"
                  onChange={(e) =>
                    setSettings((prev) =>
                      prev && prev.homepage.googleReviews
                        ? {
                            ...prev,
                            homepage: {
                              ...prev.homepage,
                              googleReviews: {
                                ...prev.homepage.googleReviews,
                                [field]: e.target.value,
                              },
                            },
                          }
                        : prev,
                    )
                  }
                  className="flex-1 min-w-0 px-2 py-1 text-[11px] font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                />
              </div>
            </div>
          ))}
          <div className="col-span-2 sm:col-span-4 flex justify-end pt-1">
            <button
              type="button"
              disabled={savingSettings}
              onClick={() => onSaveSettings(settings)}
              className="px-3.5 py-1.5 rounded text-[11px] font-semibold bg-[#7A241D] hover:bg-[#5E1A15] text-white cursor-pointer disabled:opacity-50"
            >
              {savingSettings ? 'Saving…' : 'Save Colors'}
            </button>
          </div>
        </div>
      )}

      {subMode === 'testimonials' && (
        <div className="p-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">Eyebrow</label>
              <input
                type="text"
                value={testCfg.eyebrow || ''}
                placeholder="Verified Devotee Stories"
                onChange={(e) =>
                  setSettings((prev) =>
                    prev
                      ? {
                          ...prev,
                          homepage: {
                            ...prev.homepage,
                            testimonialConfig: {
                              ...(prev.homepage.testimonialConfig || {}),
                              eyebrow: e.target.value,
                            },
                          },
                        }
                      : prev,
                  )
                }
                className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">Heading</label>
              <input
                type="text"
                value={testCfg.heading || ''}
                placeholder="Trusted by Homes & Sanctuaries Across India"
                onChange={(e) =>
                  setSettings((prev) =>
                    prev
                      ? {
                          ...prev,
                          homepage: {
                            ...prev.homepage,
                            testimonialConfig: {
                              ...(prev.homepage.testimonialConfig || {}),
                              heading: e.target.value,
                            },
                          },
                        }
                      : prev,
                  )
                }
                className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">Subtitle</label>
              <input
                type="text"
                value={testCfg.subtitle || ''}
                placeholder="Auto-sliding devotee reflections"
                onChange={(e) =>
                  setSettings((prev) =>
                    prev
                      ? {
                          ...prev,
                          homepage: {
                            ...prev.homepage,
                            testimonialConfig: {
                              ...(prev.homepage.testimonialConfig || {}),
                              subtitle: e.target.value,
                            },
                          },
                        }
                      : prev,
                  )
                }
                className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(
              [
                ['bgColor', 'Section BG Override'],
                ['cardBgColor', 'Card BG Override'],
                ['textColor', 'Text Color Override'],
                ['accentColor', 'Accent Color Override'],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                  {label}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={testCfg[field] || '#FFFFFF'}
                    onChange={(e) =>
                      setSettings((prev) =>
                        prev
                          ? {
                              ...prev,
                              homepage: {
                                ...prev.homepage,
                                testimonialConfig: {
                                  ...(prev.homepage.testimonialConfig || {}),
                                  [field]: e.target.value,
                                },
                              },
                            }
                          : prev,
                      )
                    }
                    className="w-8 h-7 rounded border border-[#E4D9C8] cursor-pointer"
                  />
                  <input
                    type="text"
                    value={testCfg[field] || ''}
                    placeholder="Preset default"
                    onChange={(e) =>
                      setSettings((prev) =>
                        prev
                          ? {
                              ...prev,
                              homepage: {
                                ...prev.homepage,
                                testimonialConfig: {
                                  ...(prev.homepage.testimonialConfig || {}),
                                  [field]: e.target.value,
                                },
                              },
                            }
                          : prev,
                      )
                    }
                    className="flex-1 min-w-0 px-2 py-1 text-[11px] font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                  />
                </div>
              </div>
            ))}
            <div className="col-span-2 sm:col-span-4 flex justify-end pt-1">
              <button
                type="button"
                disabled={savingSettings}
                onClick={() => onSaveSettings(settings)}
                className="px-3.5 py-1.5 rounded text-[11px] font-semibold bg-[#7A241D] hover:bg-[#5E1A15] text-white cursor-pointer disabled:opacity-50"
              >
                {savingSettings ? 'Saving…' : 'Save Colors'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. 100 FOOTER STYLES & ELEMENTOR FOOTER BUILDER TAB                        */
/* -------------------------------------------------------------------------- */

const FOOTER_WIDGET_OPTIONS: Array<{type: FooterWidgetType; label: string}> = [
  {type: 'brand_about', label: 'Brand Logo & About'},
  {type: 'links', label: 'Navigation Links List'},
  {type: 'contact', label: 'Contact & Temple Address'},
  {type: 'social', label: 'Social Media Icons'},
  {type: 'newsletter', label: 'Newsletter Signup Form'},
  {type: 'video', label: 'Video Player (YouTube/Vimeo/MP4)'},
  {type: 'image', label: 'Picture / Banner Upload'},
  {type: 'heading', label: 'Heading + Sacred Icon'},
  {type: 'text', label: 'Paragraph Text Block'},
  {type: 'button', label: 'CTA Button + Icon'},
  {type: 'payment_badges', label: 'Payment & Trust Badges'},
  {type: 'shortcode', label: 'Shortcode Block'},
];

interface FooterStudioProps extends SettingsEditorProps {
  onUploadImage: (
    target: string,
    e: ChangeEvent<HTMLInputElement>,
    onDone: (url: string) => void,
  ) => void;
  uploadingTarget: string;
}

export function FooterStudioAndBuilderTab({
  settings,
  setSettings,
  onSaveSettings,
  savingSettings,
  onUploadImage,
  uploadingTarget,
  onJumpToColorSection,
}: FooterStudioProps & {onJumpToColorSection?: (sectionId: string) => void}) {
  const [archFilter, setArchFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [newRowCols, setNewRowCols] = useState<1 | 2 | 3 | 4 | 5 | 6>(4);
  const [addWidgetTypes, setAddWidgetTypes] = useState<Record<string, FooterWidgetType>>({});

  const footerCfg: FooterBuilderConfig = {
    ...DEFAULT_FOOTER_BUILDER,
    ...(settings.homepage.footer || {}),
    rows:
      settings.homepage.footer &&
      Array.isArray(settings.homepage.footer.rows) &&
      settings.homepage.footer.rows.length > 0
        ? settings.homepage.footer.rows
        : DEFAULT_FOOTER_BUILDER.rows,
  };

  function updateFooter(patch: Partial<FooterBuilderConfig>) {
    setSettings((prev) =>
      prev
        ? {
            ...prev,
            homepage: {
              ...prev.homepage,
              footer: {
                ...footerCfg,
                ...patch,
              },
            },
          }
        : prev,
    );
  }

  function updateRow(rowIdx: number, updater: (row: FooterRowConfig) => FooterRowConfig) {
    const nextRows = [...footerCfg.rows];
    nextRows[rowIdx] = updater(nextRows[rowIdx]);
    updateFooter({rows: nextRows});
  }

  function resizeRowColumns(rowIdx: number, nextCount: 1 | 2 | 3 | 4 | 5 | 6) {
    updateRow(rowIdx, (row) => {
      const cols = [...row.columns];
      while (cols.length < nextCount) cols.push([]);
      return {...row, columnsCount: nextCount, columns: cols};
    });
  }

  function moveRow(rowIdx: number, dir: -1 | 1) {
    const target = rowIdx + dir;
    if (target < 0 || target >= footerCfg.rows.length) return;
    const nextRows = [...footerCfg.rows];
    const [moved] = nextRows.splice(rowIdx, 1);
    nextRows.splice(target, 0, moved);
    updateFooter({rows: nextRows});
  }

  function updateWidget(
    rowIdx: number,
    colIdx: number,
    widgetIdx: number,
    patch: Partial<FooterWidget>,
  ) {
    updateRow(rowIdx, (row) => {
      const cols = row.columns.map((c) => [...c]);
      cols[colIdx][widgetIdx] = {...cols[colIdx][widgetIdx], ...patch};
      return {...row, columns: cols};
    });
  }

  const filteredStyles = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return FOOTER_100_STYLES.filter((st) => {
      if (archFilter !== 'all' && st.archetype.key !== archFilter) return false;
      if (
        q &&
        !st.name.toLowerCase().includes(q) &&
        !st.code.toLowerCase().includes(q) &&
        !String(st.id).includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [archFilter, searchTerm]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            Footer Studio (100 Styles) &amp; Multi-Row Column Builder
          </h1>
          <p className="text-sm text-[#6B5E52]">
            Pick from 100 footer styles, customize every color, add multiple rows &amp; 1–6 columns,
            and embed videos, uploaded pictures, social logos, newsletter forms, or shortcodes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onJumpToColorSection && (
            <button
              type="button"
              onClick={() => onJumpToColorSection('header_footer')}
              className="px-3 py-2 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] hover:border-[#7A241D] rounded-md whitespace-nowrap cursor-pointer"
            >
              Change Footer &amp; Link Colors →
            </button>
          )}
          <button
            type="button"
            disabled={savingSettings}
            onClick={() => onSaveSettings(settings)}
            className="px-5 py-2.5 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer shrink-0"
          >
            {savingSettings ? 'Saving Footer...' : 'Save Footer Design'}
          </button>
        </div>
      </div>

      {/* 1. 100 Footer Styles Browser */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1F1A16] flex items-center gap-2">
              <Palette className="w-5 h-5 text-[#7A241D]" />
              <span>Select Footer Style Preset (#{footerCfg.styleId} of 100)</span>
            </h2>
            <p className="text-xs text-[#6B5E52]">
              10 curated architectural layouts paired with 10 color palettes = 100 instant styles.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={archFilter}
              onChange={(e) => setArchFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            >
              <option value="all">All 10 Footer Layouts (100 Styles)</option>
              {FOOTER_ARCHETYPES_10.map((a) => (
                <option key={a.key} value={a.key}>
                  {a.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter style # or color..."
              className="px-3 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2] w-44"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-72 overflow-y-auto p-2 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg">
          {filteredStyles.map((st) => {
            const active = footerCfg.styleId === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => updateFooter({styleId: st.id})}
                className={`text-left p-3 rounded-lg border transition-all cursor-pointer flex flex-col gap-1.5 ${
                  active
                    ? 'border-[#7A241D] bg-white ring-2 ring-[#7A241D]/25'
                    : 'border-[#E4D9C8] bg-white hover:border-[#B58938]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-[11px] font-bold text-[#7A241D]">
                    {st.code}
                  </span>
                  <div className="flex items-center gap-1">
                    <span
                      className="w-4 h-4 rounded border border-black/15"
                      style={{backgroundColor: st.bgColor}}
                      title="Background"
                    />
                    <span
                      className="w-4 h-4 rounded border border-black/15"
                      style={{backgroundColor: st.textColor}}
                      title="Text"
                    />
                    <span
                      className="w-4 h-4 rounded border border-black/15"
                      style={{backgroundColor: st.accentColor}}
                      title="Accent"
                    />
                  </div>
                </div>
                <p className="text-xs font-semibold text-[#1F1A16] leading-tight">
                  {st.archetype.name}
                </p>
                <p className="text-[11px] text-[#6B5E52]">
                  {st.palette.name} · {st.isDark ? 'Dark' : 'Light'}
                </p>
              </button>
            );
          })}
        </div>

        {/* Global Footer Background & Custom Color Override Controls (Never Overwritten When Switching Styles) */}
        <div className="p-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F1A16] cursor-pointer">
              <input
                type="checkbox"
                checked={footerCfg.customColorsEnabled}
                onChange={(e) => updateFooter({customColorsEnabled: e.target.checked})}
                className="accent-[#7A241D]"
              />
              <span>
                Override Footer Style &amp; Theme Colors (Custom Footer Background &amp; Text Palette)
              </span>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  updateFooter({
                    customColorsEnabled: true,
                    ...OFFWHITE_EMERALD_GOLD_FOOTER_COLORS,
                  })
                }
                className="px-2.5 py-1 rounded text-[11px] font-semibold bg-[#DFC178] text-[#063B2B] border border-[#C8A85C] cursor-pointer"
              >
                Apply Off-White / Emerald / Gold
              </button>
              <button
                type="button"
                onClick={() =>
                  updateFooter({
                    customColorsEnabled: false,
                    bgColor: DEFAULT_FOOTER_BUILDER.bgColor,
                    textColor: DEFAULT_FOOTER_BUILDER.textColor,
                    linkColor: DEFAULT_FOOTER_BUILDER.linkColor,
                    accentColor: DEFAULT_FOOTER_BUILDER.accentColor,
                    borderColor: DEFAULT_FOOTER_BUILDER.borderColor,
                  })
                }
                className="px-2.5 py-1 rounded text-[11px] font-semibold bg-white text-[#7A241D] border border-[#E4D9C8] hover:border-[#7A241D] cursor-pointer"
              >
                Reset Custom Footer Colors (Take Style/Theme)
              </button>
              <button
                type="button"
                disabled={savingSettings}
                onClick={() => onSaveSettings(settings)}
                className="px-3 py-1 rounded text-[11px] font-semibold bg-[#7A241D] hover:bg-[#5E1A15] text-white cursor-pointer disabled:opacity-50"
              >
                {savingSettings ? 'Saving…' : 'Save Footer Colors'}
              </button>
            </div>
          </div>

          <p className="text-[11px] text-[#6B5E52]">
            Status:{' '}
            <strong className={footerCfg.customColorsEnabled ? 'text-[#0B4F3A]' : 'text-[#6B5E52]'}>
              {footerCfg.customColorsEnabled
                ? 'Custom Footer Colors Locked — switching any of the 100 Footer Styles will keep these colors until you click Reset.'
                : 'Using selected Footer Style / Theme palette. Edit any color below to automatically lock your custom footer colors.'}
            </strong>
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {(
              [
                ['bgColor', 'Footer Background (BG)'],
                ['textColor', 'Text Color'],
                ['linkColor', 'Link Color'],
                ['accentColor', 'Accent / Button'],
                ['borderColor', 'Divider Color'],
              ] as const
            ).map(([key, label]) => (
              <div
                key={key}
                className={`p-2 rounded border ${
                  key === 'bgColor'
                    ? 'bg-[#FFFDF8] border-[#DFC99B]'
                    : 'bg-white border-[#E4D9C8]'
                }`}
              >
                <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                  {label}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={footerCfg[key] || '#1F1A16'}
                    onChange={(e) =>
                      updateFooter({customColorsEnabled: true, [key]: e.target.value.toUpperCase()})
                    }
                    className="w-8 h-7 rounded border border-[#E4D9C8] cursor-pointer"
                  />
                  <input
                    type="text"
                    value={footerCfg[key] || ''}
                    onChange={(e) =>
                      updateFooter({customColorsEnabled: true, [key]: e.target.value})
                    }
                    className="flex-1 min-w-0 px-2 py-1 text-[11px] font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
              </div>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F1A16] cursor-pointer">
            <input
              type="checkbox"
              checked={footerCfg.useElementorRows !== false}
              onChange={(e) => updateFooter({useElementorRows: e.target.checked})}
              className="accent-[#7A241D]"
            />
            <span>Enable Multi-Row Column Footer Blocks</span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                Copyright Text
              </label>
              <input
                type="text"
                value={footerCfg.copyrightText || ''}
                onChange={(e) => updateFooter({copyrightText: e.target.value})}
                placeholder={`© 2026 ${settings.websiteName}. All rights reserved.`}
                className="w-full px-3 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                Default Row Padding Y (px)
              </label>
              <input
                type="number"
                min={12}
                max={96}
                value={footerCfg.paddingY ?? 40}
                onChange={(e) => updateFooter({paddingY: Number(e.target.value)})}
                className="w-full px-3 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Elementor Multi-Row & Column Footer Builder */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1F1A16] flex items-center gap-2">
              <LayoutGrid className="w-5 h-5 text-[#7A241D]" />
              <span>Footer Multi-Row &amp; Column Builder ({footerCfg.rows.length} Rows)</span>
            </h2>
            <p className="text-xs text-[#6B5E52]">
              Add rows with 1–6 columns, customize row colors/padding, and drop Videos, Pictures,
              Social Media Logos, Newsletters, Links, or Shortcodes in any column.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={newRowCols}
              onChange={(e) => setNewRowCols(Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6)}
              className="px-2.5 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            >
              {[1, 2, 3, 4, 5, 6].map((c) => (
                <option key={c} value={c}>
                  {c} Column{c > 1 ? 's' : ''}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                updateFooter({
                  rows: [...footerCfg.rows, createDefaultFooterRow(newRowCols)],
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1F1A16] hover:bg-[#342B24] rounded cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Footer Row</span>
            </button>
          </div>
        </div>

        <div className="space-y-6">
          {footerCfg.rows.map((row, rowIdx) => (
            <div
              key={row.id}
              className="border border-[#E4D9C8] rounded-xl bg-[#FAF7F2]/60 overflow-hidden"
            >
              <div className="px-4 py-3 bg-[#F3ECE1] border-b border-[#E4D9C8] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={row.title}
                    onChange={(e) =>
                      updateRow(rowIdx, (r) => ({...r, title: e.target.value}))
                    }
                    placeholder="Footer row reference name..."
                    title="Edit footer row name for internal reference"
                    aria-label="Footer row reference name"
                    className="px-2.5 py-1 text-xs font-semibold border border-[#CDBEAA] focus:border-[#7A241D] rounded bg-white"
                  />
                  <select
                    value={row.columnsCount}
                    onChange={(e) =>
                      resizeRowColumns(rowIdx, Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6)
                    }
                    className="px-2 py-1 text-xs border border-[#CDBEAA] rounded bg-white"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} Columns
                      </option>
                    ))}
                  </select>
                  <label className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1F1A16]">
                    <span>BG:</span>
                    <input
                      type="color"
                      value={row.bgColor || '#FAF7F2'}
                      onChange={(e) =>
                        updateRow(rowIdx, (r) => ({...r, bgColor: e.target.value}))
                      }
                      className="w-6 h-6 rounded border border-[#CDBEAA] cursor-pointer"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1F1A16]">
                    <span>Text:</span>
                    <input
                      type="color"
                      value={row.textColor || '#1F1A16'}
                      onChange={(e) =>
                        updateRow(rowIdx, (r) => ({...r, textColor: e.target.value}))
                      }
                      className="w-6 h-6 rounded border border-[#CDBEAA] cursor-pointer"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1F1A16]">
                    <span>PadY:</span>
                    <input
                      type="number"
                      min={8}
                      max={96}
                      value={row.paddingY ?? 36}
                      onChange={(e) =>
                        updateRow(rowIdx, (r) => ({...r, paddingY: Number(e.target.value)}))
                      }
                      className="w-14 px-1.5 py-1 text-[11px] border border-[#CDBEAA] rounded bg-white"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={savingSettings}
                    onClick={() => onSaveSettings(settings)}
                    className="px-2.5 py-1 rounded text-[11px] font-semibold bg-[#7A241D] hover:bg-[#5E1A15] text-white cursor-pointer disabled:opacity-50"
                  >
                    {savingSettings ? 'Saving…' : 'Save'}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveRow(rowIdx, -1)}
                    disabled={rowIdx === 0}
                    className="p-1.5 bg-white border border-[#CDBEAA] rounded disabled:opacity-40 cursor-pointer"
                    title="Move row up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveRow(rowIdx, 1)}
                    disabled={rowIdx === footerCfg.rows.length - 1}
                    className="p-1.5 bg-white border border-[#CDBEAA] rounded disabled:opacity-40 cursor-pointer"
                    title="Move row down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateFooter({rows: footerCfg.rows.filter((_, idx) => idx !== rowIdx)})
                    }
                    className="p-1.5 bg-white border border-[#CDBEAA] text-[#7A241D] rounded cursor-pointer"
                    title="Delete row"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Columns Grid */}
              <div
                className={`p-4 grid gap-4 ${
                  row.columnsCount === 1
                    ? 'grid-cols-1'
                    : row.columnsCount === 2
                      ? 'grid-cols-1 md:grid-cols-2'
                      : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
                }`}
              >
                {row.columns.slice(0, row.columnsCount).map((widgets, colIdx) => {
                  const colKey = `${row.id}-c-${colIdx}`;
                  const selectedType = addWidgetTypes[colKey] || 'text';
                  return (
                    <div
                      key={colKey}
                      className="bg-white border border-[#E4D9C8] rounded-lg p-3.5 space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2">
                          <span className="text-xs font-bold text-[#7A241D]">
                            Column {colIdx + 1} ({widgets.length} widget{widgets.length === 1 ? '' : 's'})
                          </span>
                        </div>

                        {widgets.map((w, wIdx) => (
                          <div
                            key={w.id}
                            className="p-3 rounded-lg border border-[#E4D9C8] bg-[#FAF7F2] space-y-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                <span className="font-bold text-[10px] uppercase tracking-wider text-[#7A241D] shrink-0">
                                  {FOOTER_WIDGET_OPTIONS.find((o) => o.type === w.type)?.label || w.type}
                                </span>
                                <input
                                  type="text"
                                  value={w.blockName || ''}
                                  onChange={(e) =>
                                    updateWidget(rowIdx, colIdx, wIdx, {blockName: e.target.value})
                                  }
                                  placeholder="Block name (ref)"
                                  title="Edit footer widget block name for internal reference"
                                  aria-label="Footer widget block reference name"
                                  className="min-w-0 flex-1 px-1.5 py-0.5 text-[11px] font-medium text-[#1F1A16] bg-white border border-[#E4D9C8] focus:border-[#7A241D] rounded"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  updateRow(rowIdx, (r) => {
                                    const cols = r.columns.map((c) => [...c]);
                                    cols[colIdx] = cols[colIdx].filter((_, i) => i !== wIdx);
                                    return {...r, columns: cols};
                                  })
                                }
                                className="text-[#7A241D] hover:opacity-75 p-1 cursor-pointer shrink-0"
                                title="Remove widget"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {w.type !== 'button' && (
                              <input
                                type="text"
                                value={w.title || ''}
                                onChange={(e) =>
                                  updateWidget(rowIdx, colIdx, wIdx, {title: e.target.value})
                                }
                                placeholder="Widget Title / Heading"
                                className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                              />
                            )}

                            {(w.type === 'brand_about' ||
                              w.type === 'social' ||
                              w.type === 'newsletter' ||
                              w.type === 'text') && (
                              <textarea
                                rows={2}
                                value={w.text || ''}
                                onChange={(e) =>
                                  updateWidget(rowIdx, colIdx, wIdx, {text: e.target.value})
                                }
                                placeholder="Description or paragraph copy..."
                                className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                              />
                            )}

                            {w.type === 'video' && (
                              <div className="space-y-2">
                                <input
                                  type="text"
                                  value={w.videoUrl || ''}
                                  onChange={(e) =>
                                    updateWidget(rowIdx, colIdx, wIdx, {videoUrl: e.target.value})
                                  }
                                  placeholder="YouTube, Vimeo, or MP4 video URL"
                                  className="w-full px-2.5 py-1.5 font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                                />
                                <div className="flex flex-wrap gap-3 text-[11px]">
                                  <label className="inline-flex items-center gap-1">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(w.videoAutoplay)}
                                      onChange={(e) =>
                                        updateWidget(rowIdx, colIdx, wIdx, {
                                          videoAutoplay: e.target.checked,
                                        })
                                      }
                                    />
                                    Autoplay
                                  </label>
                                  <label className="inline-flex items-center gap-1">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(w.videoMuted)}
                                      onChange={(e) =>
                                        updateWidget(rowIdx, colIdx, wIdx, {
                                          videoMuted: e.target.checked,
                                        })
                                      }
                                    />
                                    Muted
                                  </label>
                                  <label className="inline-flex items-center gap-1">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(w.videoLoop)}
                                      onChange={(e) =>
                                        updateWidget(rowIdx, colIdx, wIdx, {
                                          videoLoop: e.target.checked,
                                        })
                                      }
                                    />
                                    Loop
                                  </label>
                                  <label className="inline-flex items-center gap-1">
                                    <input
                                      type="checkbox"
                                      checked={w.videoControls !== false}
                                      onChange={(e) =>
                                        updateWidget(rowIdx, colIdx, wIdx, {
                                          videoControls: e.target.checked,
                                        })
                                      }
                                    />
                                    Show Controls
                                  </label>
                                </div>
                              </div>
                            )}

                            {w.type === 'image' && (
                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={w.imageUrl || ''}
                                    onChange={(e) =>
                                      updateWidget(rowIdx, colIdx, wIdx, {imageUrl: e.target.value})
                                    }
                                    placeholder="/uploads/... or image URL"
                                    className="flex-1 min-w-0 px-2.5 py-1.5 font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                                  />
                                  <label className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-[#CDBEAA] rounded cursor-pointer shrink-0">
                                    <UploadCloud className="w-3.5 h-3.5" />
                                    <span>
                                      {uploadingTarget === w.id ? '...' : 'Upload'}
                                    </span>
                                    <input
                                      type="file"
                                      accept="image/png,image/jpeg,image/webp"
                                      onChange={(e) =>
                                        onUploadImage(w.id, e, (url) =>
                                          updateWidget(rowIdx, colIdx, wIdx, {imageUrl: url}),
                                        )
                                      }
                                      className="sr-only"
                                    />
                                  </label>
                                </div>
                                {w.imageUrl && (
                                  <ResilientImage
                                    src={w.imageUrl}
                                    alt={w.title || 'Footer Image'}
                                    className="w-full h-24 object-cover rounded border border-[#E4D9C8]"
                                  />
                                )}
                              </div>
                            )}

                            {w.type === 'social' && (
                              <div className="space-y-2">
                                {(w.socialLinks || []).map((soc, sIdx) => (
                                  <div key={soc.id} className="grid grid-cols-12 gap-1.5 items-center">
                                    <select
                                      value={soc.platform}
                                      onChange={(e) => {
                                        const nextSoc: FooterSocialItem[] = [...(w.socialLinks || [])];
                                        nextSoc[sIdx] = {
                                          ...soc,
                                          platform: e.target.value as SocialPlatform,
                                        };
                                        updateWidget(rowIdx, colIdx, wIdx, {socialLinks: nextSoc});
                                      }}
                                      className="col-span-4 px-1.5 py-1 border border-[#E4D9C8] rounded bg-white text-[11px]"
                                    >
                                      {SOCIAL_PLATFORM_OPTIONS.map((sp) => (
                                        <option key={sp.value} value={sp.value}>
                                          {sp.label}
                                        </option>
                                      ))}
                                    </select>
                                    <input
                                      type="text"
                                      value={soc.url}
                                      onChange={(e) => {
                                        const nextSoc = [...(w.socialLinks || [])];
                                        nextSoc[sIdx] = {...soc, url: e.target.value};
                                        updateWidget(rowIdx, colIdx, wIdx, {socialLinks: nextSoc});
                                      }}
                                      placeholder="https://..."
                                      className="col-span-7 px-2 py-1 border border-[#E4D9C8] rounded bg-white text-[11px]"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateWidget(rowIdx, colIdx, wIdx, {
                                          socialLinks: (w.socialLinks || []).filter(
                                            (_, idx) => idx !== sIdx,
                                          ),
                                        })
                                      }
                                      className="col-span-1 text-[#7A241D] cursor-pointer"
                                    >
                                      ×
                                    </button>
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateWidget(rowIdx, colIdx, wIdx, {
                                      socialLinks: [
                                        ...(w.socialLinks || []),
                                        {
                                          id: `soc-${Date.now().toString(36)}`,
                                          platform: 'instagram',
                                          label: 'Instagram',
                                          url: 'https://instagram.com',
                                        },
                                      ],
                                    })
                                  }
                                  className="text-[11px] font-semibold text-[#7A241D] hover:underline cursor-pointer"
                                >
                                  + Add Social Icon
                                </button>
                              </div>
                            )}

                            {w.type === 'links' && (
                              <div className="space-y-2">
                                {(w.links || []).map((lnk, lIdx) => (
                                  <div key={lnk.id} className="grid grid-cols-12 gap-1 items-center">
                                    <input
                                      type="text"
                                      value={lnk.label}
                                      onChange={(e) => {
                                        const next: FooterLinkItem[] = [...(w.links || [])];
                                        next[lIdx] = {...lnk, label: e.target.value};
                                        updateWidget(rowIdx, colIdx, wIdx, {links: next});
                                      }}
                                      placeholder="Label"
                                      className="col-span-5 px-2 py-1 border border-[#E4D9C8] rounded bg-white text-[11px]"
                                    />
                                    <select
                                      value={lnk.linkType}
                                      onChange={(e) => {
                                        const next = [...(w.links || [])];
                                        next[lIdx] = {
                                          ...lnk,
                                          linkType: e.target.value as MenuLinkType,
                                        };
                                        updateWidget(rowIdx, colIdx, wIdx, {links: next});
                                      }}
                                      className="col-span-3 px-1.5 py-1 border border-[#E4D9C8] rounded bg-white text-[11px]"
                                    >
                                      <option value="home">Home</option>
                                      <option value="category">Category</option>
                                      <option value="track">Track</option>
                                      <option value="about">About</option>
                                      <option value="contact">Contact</option>
                                      <option value="policies">Policies</option>
                                      <option value="account">Account</option>
                                      <option value="external">External URL</option>
                                    </select>
                                    <input
                                      type="text"
                                      value={
                                        lnk.linkType === 'category'
                                          ? lnk.categorySlug || 'all'
                                          : lnk.linkType === 'external'
                                            ? lnk.externalUrl || ''
                                            : ''
                                      }
                                      onChange={(e) => {
                                        const next = [...(w.links || [])];
                                        if (lnk.linkType === 'category') {
                                          next[lIdx] = {...lnk, categorySlug: e.target.value};
                                        } else if (lnk.linkType === 'external') {
                                          next[lIdx] = {...lnk, externalUrl: e.target.value};
                                        }
                                        updateWidget(rowIdx, colIdx, wIdx, {links: next});
                                      }}
                                      placeholder={
                                        lnk.linkType === 'external' ? 'https://...' : 'slug/auto'
                                      }
                                      className="col-span-3 px-1.5 py-1 border border-[#E4D9C8] rounded bg-white text-[11px]"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateWidget(rowIdx, colIdx, wIdx, {
                                          links: (w.links || []).filter((_, i) => i !== lIdx),
                                        })
                                      }
                                      className="col-span-1 text-[#7A241D] cursor-pointer"
                                    >
                                      ×
                                    </button>
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateWidget(rowIdx, colIdx, wIdx, {
                                      links: [
                                        ...(w.links || []),
                                        {
                                          id: `fl-${Date.now().toString(36)}`,
                                          label: 'New Link',
                                          linkType: 'about',
                                        },
                                      ],
                                    })
                                  }
                                  className="text-[11px] font-semibold text-[#7A241D] hover:underline cursor-pointer"
                                >
                                  + Add Link
                                </button>
                              </div>
                            )}

                            {w.type === 'contact' && (
                              <div className="grid grid-cols-1 gap-1.5">
                                <input
                                  type="text"
                                  value={w.contactPhone || ''}
                                  onChange={(e) =>
                                    updateWidget(rowIdx, colIdx, wIdx, {contactPhone: e.target.value})
                                  }
                                  placeholder="Phone"
                                  className="px-2.5 py-1 border border-[#E4D9C8] rounded bg-white"
                                />
                                <input
                                  type="text"
                                  value={w.contactEmail || ''}
                                  onChange={(e) =>
                                    updateWidget(rowIdx, colIdx, wIdx, {contactEmail: e.target.value})
                                  }
                                  placeholder="Email"
                                  className="px-2.5 py-1 border border-[#E4D9C8] rounded bg-white"
                                />
                                <input
                                  type="text"
                                  value={w.contactAddress || ''}
                                  onChange={(e) =>
                                    updateWidget(rowIdx, colIdx, wIdx, {
                                      contactAddress: e.target.value,
                                    })
                                  }
                                  placeholder="Address"
                                  className="px-2.5 py-1 border border-[#E4D9C8] rounded bg-white"
                                />
                                <input
                                  type="text"
                                  value={w.contactHours || ''}
                                  onChange={(e) =>
                                    updateWidget(rowIdx, colIdx, wIdx, {contactHours: e.target.value})
                                  }
                                  placeholder="Hours"
                                  className="px-2.5 py-1 border border-[#E4D9C8] rounded bg-white"
                                />
                              </div>
                            )}

                            {w.type === 'newsletter' && (
                              <div className="grid grid-cols-2 gap-1.5">
                                <input
                                  type="text"
                                  value={w.newsletterPlaceholder || ''}
                                  onChange={(e) =>
                                    updateWidget(rowIdx, colIdx, wIdx, {
                                      newsletterPlaceholder: e.target.value,
                                    })
                                  }
                                  placeholder="Input placeholder"
                                  className="px-2 py-1 border border-[#E4D9C8] rounded bg-white"
                                />
                                <input
                                  type="text"
                                  value={w.newsletterButtonText || ''}
                                  onChange={(e) =>
                                    updateWidget(rowIdx, colIdx, wIdx, {
                                      newsletterButtonText: e.target.value,
                                    })
                                  }
                                  placeholder="Button text"
                                  className="px-2 py-1 border border-[#E4D9C8] rounded bg-white"
                                />
                              </div>
                            )}

                            {(w.type === 'button' || w.type === 'heading') && (
                              <div className="space-y-2">
                                <SacredIconPicker
                                  label="Sacred Icon"
                                  value={w.iconKey || 'none'}
                                  onChange={(key) =>
                                    updateWidget(rowIdx, colIdx, wIdx, {iconKey: key})
                                  }
                                />
                                {w.type === 'button' && (
                                  <div className="grid grid-cols-2 gap-1.5">
                                    <input
                                      type="text"
                                      value={w.buttonLabel || ''}
                                      onChange={(e) =>
                                        updateWidget(rowIdx, colIdx, wIdx, {
                                          buttonLabel: e.target.value,
                                        })
                                      }
                                      placeholder="Button Label"
                                      className="px-2 py-1 border border-[#E4D9C8] rounded bg-white"
                                    />
                                    <input
                                      type="text"
                                      value={w.buttonUrl || w.buttonCategorySlug || ''}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        if (val.startsWith('http') || val.startsWith('/')) {
                                          updateWidget(rowIdx, colIdx, wIdx, {buttonUrl: val});
                                        } else {
                                          updateWidget(rowIdx, colIdx, wIdx, {
                                            buttonUrl: '',
                                            buttonCategorySlug: val,
                                          });
                                        }
                                      }}
                                      placeholder="URL or category slug"
                                      className="px-2 py-1 border border-[#E4D9C8] rounded bg-white"
                                    />
                                  </div>
                                )}
                              </div>
                            )}

                            {w.type === 'payment_badges' && (
                              <input
                                type="text"
                                value={(w.paymentLabels || []).join(', ')}
                                onChange={(e) =>
                                  updateWidget(rowIdx, colIdx, wIdx, {
                                    paymentLabels: e.target.value
                                      .split(',')
                                      .map((s) => s.trim())
                                      .filter(Boolean),
                                  })
                                }
                                placeholder="Razorpay, UPI, COD, Shiprocket"
                                className="w-full px-2.5 py-1 border border-[#E4D9C8] rounded bg-white"
                              />
                            )}

                            {w.type === 'shortcode' && (
                              <textarea
                                rows={2}
                                value={w.shortcodeText || ''}
                                onChange={(e) =>
                                  updateWidget(rowIdx, colIdx, wIdx, {
                                    shortcodeText: e.target.value,
                                  })
                                }
                                placeholder='[video url="https://..." autoplay="false" controls="true"]'
                                className="w-full px-2.5 py-1 font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                              />
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Add Widget Footer */}
                      <div className="pt-2 border-t border-[#F3ECE1] flex items-center gap-1.5">
                        <select
                          value={selectedType}
                          onChange={(e) =>
                            setAddWidgetTypes((prev) => ({
                              ...prev,
                              [colKey]: e.target.value as FooterWidgetType,
                            }))
                          }
                          className="flex-1 min-w-0 px-2 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        >
                          {FOOTER_WIDGET_OPTIONS.map((o) => (
                            <option key={o.type} value={o.type}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            updateRow(rowIdx, (r) => {
                              const cols = r.columns.map((c) => [...c]);
                              cols[colIdx].push(createDefaultFooterWidget(selectedType));
                              return {...r, columns: cols};
                            })
                          }
                          className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer shrink-0"
                        >
                          + Add
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. MULTI-SELLER MARKETPLACE & COMMISSION ADMIN TAB                         */
/* -------------------------------------------------------------------------- */

interface MultiSellerAdminTabProps {
  token: string;
  settings: StoreSettings;
  setSettings: Dispatch<SetStateAction<StoreSettings | null>>;
  onSaveSettings: (next: StoreSettings) => void;
  savingSettings: boolean;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
  onCatalogUpdated: () => void;
}

interface AdminSubOrderRow extends OrderVendorSplit {
  orderNumber: string;
  customerName: string;
  orderStatus: string;
  createdAt: string;
}

interface AdminVendorsPayload {
  config: MultiSellerConfig;
  vendors: VendorProfile[];
  pendingProducts: Product[];
  payouts: VendorPayoutRecord[];
  withdrawals?: VendorWithdrawalRequest[];
  disputes?: MarketplaceDispute[];
  sellerReviews?: SellerReview[];
  subOrders?: AdminSubOrderRow[];
  summary: {
    totalVendors: number;
    activeVendors: number;
    totalMarketplaceSales: number;
    totalCommissionEarned: number;
    totalPaidOut: number;
  };
}

const PAYOUT_GATEWAY_OPTIONS: Array<{id: PayoutGatewayMethod; label: string}> = [
  {id: 'bank_transfer', label: 'Bank Transfer (NEFT/IMPS)'},
  {id: 'razorpay_route', label: 'Razorpay Route'},
  {id: 'stripe_connect', label: 'Stripe Connect'},
  {id: 'paypal', label: 'PayPal Payouts'},
  {id: 'upi', label: 'Direct UPI'},
];

export function MultiSellerAdminTab({
  token,
  settings,
  setSettings,
  onSaveSettings,
  savingSettings,
  onFeedback,
  onError,
  onCatalogUpdated,
}: MultiSellerAdminTabProps) {
  const [subTab, setSubTab] = useState<'controls' | 'sellers' | 'catalog' | 'payouts' | 'disputes'>(() => {
    try {
      const saved = localStorage.getItem('advitya_admin_multiseller_subtab');
      if (
        saved === 'controls' ||
        saved === 'sellers' ||
        saved === 'catalog' ||
        saved === 'payouts' ||
        saved === 'disputes'
      ) {
        return saved;
      }
    } catch {
      // ignore storage error
    }
    return 'controls';
  });
  useEffect(() => {
    try {
      localStorage.setItem('advitya_admin_multiseller_subtab', subTab);
    } catch {
      // ignore storage error
    }
  }, [subTab]);
  const [sellerFilter, setSellerFilter] = useState<'all' | 'pending' | 'active' | 'suspended' | 'banned'>('all');
  const [data, setData] = useState<AdminVendorsPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [commEdits, setCommEdits] = useState<Record<string, {pct: string; flat: string}>>({});
  const [payoutForms, setPayoutForms] = useState<
    Record<string, {amount: string; gatewayMethod: PayoutGatewayMethod; reference: string; note: string}>
  >({});
  const [disputeNotes, setDisputeNotes] = useState<Record<string, string>>({});
  const [withdrawalRefs, setWithdrawalRefs] = useState<Record<string, string>>({});

  const multiCfg: MultiSellerConfig = {
    ...DEFAULT_MULTI_SELLER_CONFIG,
    ...(settings.multiSeller || {}),
  };

  function updateMultiSeller(patch: Partial<MultiSellerConfig>) {
    setSettings((prev) =>
      prev
        ? {
            ...prev,
            multiSeller: {
              ...DEFAULT_MULTI_SELLER_CONFIG,
              ...(prev.multiSeller || {}),
              ...patch,
            },
          }
        : prev,
    );
  }

  const loadVendors = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/vendors', {
        credentials: 'include',
        headers: token && token !== 'cookie' ? {Authorization: `Bearer ${token}`} : undefined,
      });
      if (res.ok) {
        const d = (await res.json()) as AdminVendorsPayload;
        setData(d);
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadVendors();
  }, [loadVendors]);

  async function updateVendor(
    vendorId: string,
    payload: {
      status?: 'pending' | 'active' | 'suspended' | 'banned';
      kycStatus?: 'pending' | 'verified' | 'rejected';
      kycNotes?: string;
      membershipPlanId?: string;
      commissionPercent?: number | null;
      commissionFlatFeeInr?: number | null;
      vacationMode?: boolean;
    },
  ) {
    try {
      const res = await fetch(`/api/admin/vendors/${encodeURIComponent(vendorId)}`, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token && token !== 'cookie' ? {Authorization: `Bearer ${token}`} : {}),
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as {error?: string};
        onError(err.error || 'Could not update seller.');
        return;
      }
      onFeedback('Seller status / KYC / plan updated.');
      await loadVendors();
    } catch {
      onError('Network error updating seller.');
    }
  }

  async function submitPayout(e: FormEvent, vendorId: string) {
    e.preventDefault();
    const f = payoutForms[vendorId] || {amount: '', gatewayMethod: 'bank_transfer' as PayoutGatewayMethod, reference: '', note: ''};
    try {
      const res = await fetch(`/api/admin/vendors/${encodeURIComponent(vendorId)}/payout`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token && token !== 'cookie' ? {Authorization: `Bearer ${token}`} : {}),
        },
        body: JSON.stringify({
          amount: Number(f.amount),
          gatewayMethod: f.gatewayMethod || 'bank_transfer',
          reference: f.reference,
          note: f.note,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as {error?: string};
        onError(err.error || 'Payout recording failed.');
        return;
      }
      setPayoutForms((prev) => ({
        ...prev,
        [vendorId]: {amount: '', gatewayMethod: 'bank_transfer', reference: '', note: ''},
      }));
      onFeedback('Seller payout & commission invoice recorded.');
      await loadVendors();
    } catch {
      onError('Network error recording payout.');
    }
  }

  async function processWithdrawal(id: string, action: 'approve' | 'reject') {
    try {
      const res = await fetch(`/api/admin/vendors/withdrawals/${encodeURIComponent(id)}/process`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token && token !== 'cookie' ? {Authorization: `Bearer ${token}`} : {}),
        },
        body: JSON.stringify({
          action,
          reference: withdrawalRefs[id] || undefined,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as {error?: string};
        onError(err.error || 'Could not process withdrawal.');
        return;
      }
      onFeedback(`Withdrawal request ${action === 'approve' ? 'approved & paid' : 'rejected'}.`);
      await loadVendors();
    } catch {
      onError('Network error processing withdrawal.');
    }
  }

  async function resolveDispute(
    id: string,
    status: 'resolved_refund' | 'resolved_rejected',
  ) {
    try {
      const res = await fetch(`/api/admin/disputes/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token && token !== 'cookie' ? {Authorization: `Bearer ${token}`} : {}),
        },
        body: JSON.stringify({
          status,
          adminResolutionNote: disputeNotes[id] || '',
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as {error?: string};
        onError(err.error || 'Could not update dispute.');
        return;
      }
      onFeedback('Dispute resolution saved.');
      await loadVendors();
    } catch {
      onError('Network error updating dispute.');
    }
  }

  async function moderateProduct(productId: string, decision: 'approve' | 'reject') {
    try {
      const res = await fetch(
        `/api/admin/vendors/products/${encodeURIComponent(productId)}/moderate`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...(token && token !== 'cookie' ? {Authorization: `Bearer ${token}`} : {}),
          },
          body: JSON.stringify({decision}),
        },
      );
      if (res.ok) {
        onFeedback(`Seller product ${decision}d.`);
        onCatalogUpdated();
        await loadVendors();
      }
    } catch {
      onError('Network error moderating product.');
    }
  }

  const plans: VendorMembershipPlan[] = multiCfg.membershipPlans || DEFAULT_MULTI_SELLER_CONFIG.membershipPlans || [];
  const enabledGateways = multiCfg.enabledPayoutGateways || ['bank_transfer', 'upi'];
  const catRates = multiCfg.categoryCommissionRates || {};
  const storeCategories = settings.homepage.categories || [];
  const withdrawals = data?.withdrawals || [];
  const disputes = data?.disputes || [];
  const subOrders = data?.subOrders || [];
  const filteredVendors = (data?.vendors || []).filter((v) =>
    sellerFilter === 'all' ? true : v.status === sellerFilter,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            Multi-Seller Marketplace, KYC, Commission &amp; Dispute Hub
          </h1>
          <p className="text-sm text-[#6B5E52]">
            Manage seller KYC &amp; tiered plans, flexible/category commissions, shared multi-vendor catalogs, split sub-orders, payouts &amp; RMA disputes.
          </p>
        </div>
        <button
          type="button"
          disabled={savingSettings}
          onClick={() => onSaveSettings(settings)}
          className="px-5 py-2.5 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer shrink-0"
        >
          {savingSettings ? 'Saving...' : 'Save Multi-Seller Settings'}
        </button>
      </div>

      {/* KPI Metrics */}
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="bg-white border border-[#E4D9C8] rounded-xl p-4">
            <p className="text-[11px] text-[#6B5E52]">Active / Total Sellers</p>
            <p className="text-xl font-bold text-[#1F1A16] tabular-nums mt-1">
              {data.summary.activeVendors} / {data.summary.totalVendors}
            </p>
          </div>
          <div className="bg-white border border-[#E4D9C8] rounded-xl p-4">
            <p className="text-[11px] text-[#6B5E52]">Marketplace GMV</p>
            <p className="text-xl font-bold text-[#1F1A16] tabular-nums mt-1">
              {formatINR(data.summary.totalMarketplaceSales)}
            </p>
          </div>
          <div className="bg-white border border-[#E4D9C8] rounded-xl p-4">
            <p className="text-[11px] text-[#6B5E52]">Platform Commission</p>
            <p className="text-xl font-bold text-[#2E6F40] tabular-nums mt-1">
              {formatINR(data.summary.totalCommissionEarned)}
            </p>
          </div>
          <div className="bg-white border border-[#E4D9C8] rounded-xl p-4">
            <p className="text-[11px] text-[#6B5E52]">Pending Withdrawals</p>
            <p className="text-xl font-bold text-[#9A6F26] tabular-nums mt-1">
              {withdrawals.filter((w) => w.status === 'pending').length}
            </p>
          </div>
          <div className="bg-white border border-[#E4D9C8] rounded-xl p-4">
            <p className="text-[11px] text-[#6B5E52]">Open RMA Disputes</p>
            <p className="text-xl font-bold text-[#7A241D] tabular-nums mt-1">
              {disputes.filter((d) => d.status === 'open' || d.status === 'vendor_responded').length}
            </p>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E4D9C8] pb-3">
        {[
          {id: 'controls' as const, label: 'Commission, Plans & Controls'},
          {id: 'sellers' as const, label: `Sellers & KYC (${data?.vendors.length || 0})`},
          {id: 'catalog' as const, label: `Product Approvals (${data?.pendingProducts.length || 0})`},
          {id: 'payouts' as const, label: `Split Orders & Payouts (${subOrders.length})`},
          {id: 'disputes' as const, label: `RMA & Dispute Center (${disputes.length})`},
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md border cursor-pointer ${
              subTab === t.id
                ? 'bg-[#1F1A16] text-white border-[#1F1A16]'
                : 'bg-white text-[#4A3F35] border-[#E4D9C8]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* SUBTAB 1: COMMISSION, MEMBERSHIP PLANS & RULES */}
      {subTab === 'controls' && (
        <div className="space-y-6 text-xs">
          <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F3ECE1] pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#F3ECE1] border border-[#E4D9C8] flex items-center justify-center text-[#7A241D]">
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                    Multi-Seller Mode Status
                  </h2>
                  <p className="text-[#6B5E52]">
                    Enable the full Seller Portal, Vendor Registration, Vendor Storefronts, and Single Product Multi-Vendor offers.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const nextEnabled = !multiCfg.enabled;
                  const nextSettings: StoreSettings = {
                    ...settings,
                    multiSeller: {...multiCfg, enabled: nextEnabled},
                  };
                  setSettings(nextSettings);
                  onSaveSettings(nextSettings);
                }}
                className={`px-4 py-2 rounded-md font-bold cursor-pointer transition-colors ${
                  multiCfg.enabled
                    ? 'bg-[#2E6F40] text-white'
                    : 'bg-[#F3ECE1] text-[#6B5E52] border border-[#CDBEAA]'
                }`}
              >
                {multiCfg.enabled ? 'MULTI-SELLER: ON (Active)' : 'MULTI-SELLER: OFF (Single Store)'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold mb-1">Marketplace Title</label>
                <input
                  type="text"
                  value={multiCfg.marketplaceTitle}
                  onChange={(e) => updateMultiSeller({marketplaceTitle: e.target.value})}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Commission Model</label>
                <select
                  value={multiCfg.commissionMode || 'percentage'}
                  onChange={(e) =>
                    updateMultiSeller({
                      commissionMode: e.target.value as 'percentage' | 'flat' | 'both',
                    })
                  }
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                >
                  <option value="percentage">Percentage (% of Order)</option>
                  <option value="flat">Flat Fee per Sub-Order (₹)</option>
                  <option value="both">Both (% + Flat Fee)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Default Commission (%)</label>
                <input
                  type="number"
                  min={0}
                  max={90}
                  value={multiCfg.defaultCommissionPercent}
                  onChange={(e) => updateMultiSeller({defaultCommissionPercent: Number(e.target.value)})}
                  className="w-full px-3 py-2 font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Default Flat Fee (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={multiCfg.defaultFlatCommissionInr ?? 0}
                  onChange={(e) => updateMultiSeller({defaultFlatCommissionInr: Number(e.target.value)})}
                  className="w-full px-3 py-2 font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Min Withdrawal Threshold (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={multiCfg.minWithdrawalAmountInr ?? 500}
                  onChange={(e) => updateMultiSeller({minWithdrawalAmountInr: Number(e.target.value)})}
                  className="w-full px-3 py-2 font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Return-Window Fund Hold (Days)</label>
                <input
                  type="number"
                  min={0}
                  max={45}
                  value={multiCfg.returnWindowHoldDays ?? 7}
                  onChange={(e) => updateMultiSeller({returnWindowHoldDays: Number(e.target.value)})}
                  className="w-full px-3 py-2 font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Tax &amp; Invoice Split</label>
                <select
                  value={multiCfg.taxResponsibility || 'seller'}
                  onChange={(e) =>
                    updateMultiSeller({taxResponsibility: e.target.value as 'platform' | 'seller' | 'split'})
                  }
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                >
                  <option value="seller">Seller Remits Product Tax (GST)</option>
                  <option value="platform">Platform Collects &amp; Remits Tax</option>
                  <option value="split">Split Tax Invoice (Platform + Seller)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Payout Schedule Note</label>
                <input
                  type="text"
                  value={multiCfg.payoutScheduleLabel}
                  onChange={(e) => updateMultiSeller({payoutScheduleLabel: e.target.value})}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              {[
                {key: 'allowVendorRegistration' as const, label: 'Allow New Sellers to Register'},
                {key: 'autoApproveSellers' as const, label: 'Auto-Approve Seller Signups'},
                {key: 'requireProductApproval' as const, label: 'Require Approval Before Product Goes Live'},
                {key: 'sharedCatalogEnabled' as const, label: 'Single Product Multi-Vendor (Shared Offers)'},
              ].map((opt) => (
                <label key={opt.key} className="inline-flex items-center gap-2 font-medium cursor-pointer p-2.5 rounded bg-[#FAF7F2] border border-[#E4D9C8]">
                  <input
                    type="checkbox"
                    checked={Boolean(multiCfg[opt.key])}
                    onChange={(e) => updateMultiSeller({[opt.key]: e.target.checked})}
                    className="accent-[#7A241D]"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>

            {/* Enabled Payout Gateways */}
            <div className="pt-2 border-t border-[#F3ECE1] space-y-2">
              <p className="font-semibold text-[#1F1A16]">Enabled Seller Payout Gateways</p>
              <div className="flex flex-wrap gap-3">
                {PAYOUT_GATEWAY_OPTIONS.map((gw) => {
                  const checked = enabledGateways.includes(gw.id);
                  return (
                    <label key={gw.id} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#E4D9C8] bg-[#FAF7F2] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? Array.from(new Set([...enabledGateways, gw.id]))
                            : enabledGateways.filter((g) => g !== gw.id);
                          updateMultiSeller({enabledPayoutGateways: next.length ? next : ['bank_transfer']});
                        }}
                        className="accent-[#7A241D]"
                      />
                      <span>{gw.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Category-Specific Commission Rates */}
          <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-3">
            <h3 className="font-display text-xl font-semibold text-[#1F1A16] border-b border-[#F3ECE1] pb-2">
              Category-Specific Commission Overrides (%)
            </h3>
            <p className="text-[#6B5E52]">
              Leave blank to use the global/plan rate, or enter a custom % rate for each product category.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {storeCategories.map((cat) => (
                <div key={cat.id} className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#1F1A16] truncate">{cat.name}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <input
                      type="number"
                      min={0}
                      max={90}
                      placeholder={String(multiCfg.defaultCommissionPercent)}
                      value={catRates[cat.name] ?? ''}
                      onChange={(e) => {
                        const nextRates = {...catRates};
                        if (e.target.value.trim() === '') delete nextRates[cat.name];
                        else nextRates[cat.name] = Number(e.target.value);
                        updateMultiSeller({categoryCommissionRates: nextRates});
                      }}
                      className="w-14 px-2 py-1 border border-[#E4D9C8] rounded bg-white text-right font-mono-tabular"
                    />
                    <span>%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tiered Membership Plans */}
          <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-3">
            <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2">
              <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                Tiered Vendor Membership Plans ({plans.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  updateMultiSeller({
                    membershipPlans: [
                      ...plans,
                      {
                        id: `plan-${Date.now().toString().slice(-4)}`,
                        name: 'Enterprise Seller',
                        monthlyFeeInr: 1999,
                        maxProducts: 500,
                        maxStorageMb: 2048,
                        commissionPercentOverride: 8,
                        description: 'High-volume warehouse catalog & priority support.',
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#1F1A16] text-white font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Tier Plan</span>
              </button>
            </div>
            <div className="space-y-2.5">
              {plans.map((pl, idx) => (
                <div key={pl.id} className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                  <div className="md:col-span-3">
                    <label className="block text-[10px] font-semibold text-[#6B5E52]">Plan Name</label>
                    <input
                      value={pl.name}
                      onChange={(e) => {
                        const next = [...plans];
                        next[idx] = {...pl, name: e.target.value};
                        updateMultiSeller({membershipPlans: next});
                      }}
                      className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-semibold text-[#6B5E52]">Fee ₹/mo</label>
                    <input
                      type="number"
                      value={pl.monthlyFeeInr}
                      onChange={(e) => {
                        const next = [...plans];
                        next[idx] = {...pl, monthlyFeeInr: Number(e.target.value || 0)};
                        updateMultiSeller({membershipPlans: next});
                      }}
                      className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white tabular-nums"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-semibold text-[#6B5E52]">Max Products</label>
                    <input
                      type="number"
                      value={pl.maxProducts}
                      onChange={(e) => {
                        const next = [...plans];
                        next[idx] = {...pl, maxProducts: Number(e.target.value || 10)};
                        updateMultiSeller({membershipPlans: next});
                      }}
                      className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white tabular-nums"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-semibold text-[#6B5E52]">Storage MB</label>
                    <input
                      type="number"
                      value={pl.maxStorageMb}
                      onChange={(e) => {
                        const next = [...plans];
                        next[idx] = {...pl, maxStorageMb: Number(e.target.value || 50)};
                        updateMultiSeller({membershipPlans: next});
                      }}
                      className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white tabular-nums"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-semibold text-[#6B5E52]">Commission %</label>
                    <input
                      type="number"
                      placeholder="Default"
                      value={pl.commissionPercentOverride ?? ''}
                      onChange={(e) => {
                        const next = [...plans];
                        next[idx] = {
                          ...pl,
                          commissionPercentOverride:
                            e.target.value.trim() === '' ? undefined : Number(e.target.value),
                        };
                        updateMultiSeller({membershipPlans: next});
                      }}
                      className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white tabular-nums"
                    />
                  </div>
                  <div className="md:col-span-1 flex justify-end pt-3">
                    {plans.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateMultiSeller({membershipPlans: plans.filter((_, i) => i !== idx)})
                        }
                        className="text-[#7A241D] cursor-pointer p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: SELLERS, KYC VERIFICATION, PLANS & PAYOUTS */}
      {subTab === 'sellers' && (
        <div className="bg-white border border-[#E4D9C8] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4D9C8] bg-[#FAF7F2] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#7A241D]" />
              <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                Registered Sellers &amp; KYC Verification ({filteredVendors.length})
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {(['all', 'pending', 'active', 'suspended', 'banned'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSellerFilter(st)}
                  className={`px-2.5 py-1 rounded border capitalize cursor-pointer ${
                    sellerFilter === st
                      ? 'bg-[#1F1A16] text-white border-[#1F1A16]'
                      : 'bg-white border-[#E4D9C8]'
                  }`}
                >
                  {st}
                </button>
              ))}
              <button
                type="button"
                onClick={() => void loadVendors()}
                className="font-semibold text-[#7A241D] hover:underline cursor-pointer ml-2"
              >
                {loading ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
          </div>

          {filteredVendors.length === 0 ? (
            <p className="p-6 text-xs text-[#6B5E52]">
              No sellers in this status filter yet.
            </p>
          ) : (
            <div className="divide-y divide-[#F3ECE1]">
              {filteredVendors.map((v) => {
                const effRate =
                  typeof v.commissionPercent === 'number'
                    ? v.commissionPercent
                    : multiCfg.defaultCommissionPercent;
                const edit = commEdits[v.id] ?? {
                  pct: v.commissionPercent !== undefined ? String(v.commissionPercent) : '',
                  flat: v.commissionFlatFeeInr !== undefined ? String(v.commissionFlatFeeInr) : '',
                };
                const netEarned = Math.max(0, (v.totalSales || 0) - (v.totalCommissionEarned || 0));
                const owed = Math.max(0, netEarned - (v.totalPaidOut || 0));
                const pf = payoutForms[v.id] || {
                  amount: '',
                  gatewayMethod: 'bank_transfer' as PayoutGatewayMethod,
                  reference: '',
                  note: '',
                };

                return (
                  <div key={v.id} className="p-5 space-y-4 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-base font-semibold text-[#1F1A16]">
                          {v.storeName} ·{' '}
                          <span className="text-xs uppercase font-bold text-[#7A241D]">{v.status}</span>
                          {v.vacationMode && (
                            <span className="ml-2 text-xs font-semibold text-[#9A6F26]">(Vacation Mode ON)</span>
                          )}
                        </p>
                        <p className="text-[#6B5E52]">
                          Owner: {v.ownerName} · {v.email} {v.phone ? `· ${v.phone}` : ''}
                        </p>
                        <p className="text-[#4A3F35]">
                          KYC Status: <strong className={v.kycStatus === 'verified' ? 'text-[#2E6F40]' : v.kycStatus === 'rejected' ? 'text-[#7A241D]' : 'text-[#9A6F26]'}>{v.kycStatus || 'pending'}</strong>
                          {v.gstNumber ? ` · GSTIN: ${v.gstNumber}` : ''}
                          {v.panNumber ? ` · PAN: ${v.panNumber}` : ''}
                          {v.bankAccountNumber ? ` · A/C: ${v.bankAccountNumber} (${v.bankIfscCode || ''})` : ''}
                          {v.payoutUpiOrBank ? ` · Payout: ${v.payoutUpiOrBank}` : ''}
                        </p>
                        <p className="text-[#4A3F35] tabular-nums">
                          Sales: <strong>{formatINR(v.totalSales || 0)}</strong> · Commission ({effRate}%):{' '}
                          <strong className="text-[#7A241D]">{formatINR(v.totalCommissionEarned || 0)}</strong> · Paid:{' '}
                          <strong>{formatINR(v.totalPaidOut || 0)}</strong> · Net Balance Owed:{' '}
                          <strong className="text-[#2E6F40]">{formatINR(owed)}</strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {v.status !== 'active' && (
                          <button
                            type="button"
                            onClick={() => void updateVendor(v.id, {status: 'active'})}
                            className="px-2.5 py-1.5 font-semibold text-white bg-[#2E6F40] rounded cursor-pointer"
                          >
                            Approve Seller
                          </button>
                        )}
                        {v.status !== 'suspended' && (
                          <button
                            type="button"
                            onClick={() => void updateVendor(v.id, {status: 'suspended'})}
                            className="px-2.5 py-1.5 font-semibold text-[#9A6F26] border border-[#E4D9C8] rounded cursor-pointer"
                          >
                            Suspend
                          </button>
                        )}
                        {v.status !== 'banned' && (
                          <button
                            type="button"
                            onClick={() => void updateVendor(v.id, {status: 'banned'})}
                            className="px-2.5 py-1.5 font-semibold text-[#7A241D] border border-[#7A241D]/30 rounded cursor-pointer"
                          >
                            Ban
                          </button>
                        )}
                        {v.kycStatus !== 'verified' && (
                          <button
                            type="button"
                            onClick={() => void updateVendor(v.id, {kycStatus: 'verified'})}
                            className="px-2.5 py-1.5 font-semibold bg-[#FAF7F2] border border-[#2E6F40]/40 text-[#2E6F40] rounded cursor-pointer"
                          >
                            Verify KYC
                          </button>
                        )}
                        {v.kycStatus !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => void updateVendor(v.id, {kycStatus: 'rejected'})}
                            className="px-2.5 py-1.5 font-semibold bg-white border border-[#E4D9C8] text-[#7A241D] rounded cursor-pointer"
                          >
                            Reject KYC
                          </button>
                        )}
                        <select
                          value={v.membershipPlanId || plans[0]?.id || 'plan-free'}
                          onChange={(e) => void updateVendor(v.id, {membershipPlanId: e.target.value})}
                          className="px-2 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        >
                          {plans.map((pl) => (
                            <option key={pl.id} value={pl.id}>
                              Plan: {pl.name}
                            </option>
                          ))}
                        </select>
                        <div className="flex items-center gap-1 border border-[#E4D9C8] rounded px-2 py-1 bg-[#FAF7F2]">
                          <Coins className="w-3.5 h-3.5 text-[#9A6F26]" />
                          <input
                            type="number"
                            min={0}
                            max={90}
                            placeholder={`${multiCfg.defaultCommissionPercent}%`}
                            value={edit.pct}
                            onChange={(e) =>
                              setCommEdits((prev) => ({...prev, [v.id]: {...edit, pct: e.target.value}}))
                            }
                            className="w-12 font-mono-tabular bg-transparent focus:outline-none"
                          />
                          <span>%</span>
                          <input
                            type="number"
                            min={0}
                            placeholder={`₹${multiCfg.defaultFlatCommissionInr ?? 0}`}
                            value={edit.flat}
                            onChange={(e) =>
                              setCommEdits((prev) => ({...prev, [v.id]: {...edit, flat: e.target.value}}))
                            }
                            className="w-14 font-mono-tabular bg-transparent focus:outline-none border-l border-[#E4D9C8] pl-1"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              void updateVendor(v.id, {
                                commissionPercent: edit.pct.trim() === '' ? null : Number(edit.pct),
                                commissionFlatFeeInr: edit.flat.trim() === '' ? null : Number(edit.flat),
                              })
                            }
                            className="font-semibold text-[#7A241D] hover:underline cursor-pointer pl-1"
                          >
                            Set
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Manual Payout Row */}
                    <form
                      onSubmit={(e) => void submitPayout(e, v.id)}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-[#F3ECE1]"
                    >
                      <input
                        type="number"
                        min={1}
                        required
                        placeholder={`Payout INR (Owed: ${owed})`}
                        value={pf.amount}
                        onChange={(e) =>
                          setPayoutForms((prev) => ({...prev, [v.id]: {...pf, amount: e.target.value}}))
                        }
                        className="sm:col-span-2 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                      <select
                        value={pf.gatewayMethod}
                        onChange={(e) =>
                          setPayoutForms((prev) => ({
                            ...prev,
                            [v.id]: {...pf, gatewayMethod: e.target.value as PayoutGatewayMethod},
                          }))
                        }
                        className="sm:col-span-3 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      >
                        {PAYOUT_GATEWAY_OPTIONS.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="UTR / Transfer Ref #"
                        value={pf.reference}
                        onChange={(e) =>
                          setPayoutForms((prev) => ({...prev, [v.id]: {...pf, reference: e.target.value}}))
                        }
                        className="sm:col-span-2 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                      <input
                        type="text"
                        placeholder="Settlement Note"
                        value={pf.note}
                        onChange={(e) =>
                          setPayoutForms((prev) => ({...prev, [v.id]: {...pf, note: e.target.value}}))
                        }
                        className="sm:col-span-3 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                      <button
                        type="submit"
                        className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-1.5 font-semibold text-white bg-[#1F1A16] hover:bg-[#342B24] rounded cursor-pointer"
                      >
                        <Wallet className="w-3.5 h-3.5" />
                        <span>Record Payout</span>
                      </button>
                    </form>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 3: CATALOG APPROVAL QUEUE */}
      {subTab === 'catalog' && (
        <div className="bg-white border border-[#E4D9C8] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 bg-[#FFF8EC] border-b border-[#DFC48C] flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
              Pending Seller Product Approvals ({data?.pendingProducts.length || 0})
            </h3>
          </div>
          {!data || data.pendingProducts.length === 0 ? (
            <p className="p-8 text-center text-xs text-[#6B5E52]">
              No pending vendor products awaiting approval right now.
            </p>
          ) : (
            <div className="divide-y divide-[#F3ECE1]">
              {data.pendingProducts.map((p) => (
                <div key={p.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <ResilientImage
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-12 h-12 rounded object-cover bg-[#F3ECE1]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#1F1A16]">{p.name}</p>
                      <p className="text-xs text-[#6B5E52]">
                        Seller: <strong>{p.vendorName}</strong> · {p.category} · {formatINR(p.salePrice)} · Stock {p.stock}
                        {p.sharedMasterProductId ? ` · Shared Offer On: ${p.sharedMasterProductId}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void moderateProduct(p.id, 'approve')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#2E6F40] rounded cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve &amp; Publish</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void moderateProduct(p.id, 'reject')}
                      className="px-3 py-1.5 text-xs font-semibold text-[#7A241D] border border-[#E4D9C8] rounded cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 4: SPLIT SUB-ORDERS, WITHDRAWAL REQUESTS & PAYOUT INVOICES */}
      {subTab === 'payouts' && (
        <div className="space-y-6 text-xs">
          {/* Withdrawal Requests */}
          <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-3">
            <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
              Seller Withdrawal Requests ({withdrawals.length})
            </h3>
            {withdrawals.length === 0 ? (
              <p className="text-[#6B5E52]">No seller withdrawal requests submitted yet.</p>
            ) : (
              <div className="divide-y divide-[#F3ECE1]">
                {withdrawals.map((w) => (
                  <div key={w.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-[#1F1A16]">
                        {w.vendorName} · {formatINR(w.amount)} via {w.gatewayMethod.replace('_', ' ')} ·{' '}
                        <strong className={w.status === 'paid' ? 'text-[#2E6F40]' : w.status === 'rejected' ? 'text-[#7A241D]' : 'text-[#9A6F26]'}>
                          {w.status.toUpperCase()}
                        </strong>
                      </p>
                      <p className="text-[#6B5E52]">
                        {w.accountDetails} · Requested {new Date(w.createdAt).toLocaleString()}
                        {w.reference ? ` · Ref: ${w.reference}` : ''}
                      </p>
                    </div>
                    {w.status === 'pending' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={withdrawalRefs[w.id] || ''}
                          onChange={(e) =>
                            setWithdrawalRefs((prev) => ({...prev, [w.id]: e.target.value}))
                          }
                          placeholder="UTR / Payout Ref"
                          className="px-2.5 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                        <button
                          type="button"
                          onClick={() => void processWithdrawal(w.id, 'approve')}
                          className="px-3 py-1.5 rounded bg-[#2E6F40] text-white font-semibold cursor-pointer"
                        >
                          Approve &amp; Mark Paid
                        </button>
                        <button
                          type="button"
                          onClick={() => void processWithdrawal(w.id, 'reject')}
                          className="px-3 py-1.5 rounded border border-[#E4D9C8] text-[#7A241D] font-semibold cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Split Sub-Order Tracking */}
          <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-3">
            <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
              Split Order Tracking Per Vendor ({subOrders.length})
            </h3>
            {subOrders.length === 0 ? (
              <p className="text-[#6B5E52]">No multi-vendor split sub-orders recorded yet.</p>
            ) : (
              <div className="divide-y divide-[#F3ECE1]">
                {subOrders.map((so, i) => (
                  <div key={`${so.orderNumber}-${so.vendorId}-${i}`} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-[#1F1A16]">
                        Master Order <span className="font-mono-tabular">{so.orderNumber}</span>
                        {so.subOrderId ? ` (${so.subOrderId})` : ''} · Seller: <strong>{so.vendorName}</strong>
                      </p>
                      <p className="text-[#6B5E52]">
                        Buyer: {so.customerName} · Fulfillment: <strong>{so.fulfillmentStatus || 'pending'}</strong>
                        {so.trackingNumber ? ` · Tracking: ${so.courierName || ''} ${so.trackingNumber}` : ''}
                        {so.heldUntilAt ? ` · Hold Until: ${new Date(so.heldUntilAt).toLocaleDateString()}` : ''}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-semibold text-[#1F1A16]">Gross: {formatINR(so.grossAmount)}</p>
                      <p className="text-[#7A241D]">Commission ({so.commissionPercent}%): -{formatINR(so.commissionAmount)}</p>
                      <p className="font-bold text-[#2E6F40]">Net Seller: {formatINR(so.netSellerEarnings)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payout Ledger */}
          <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-3">
            <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
              Commission Invoices &amp; Seller Payouts ({data?.payouts.length || 0})
            </h3>
            {!data || data.payouts.length === 0 ? (
              <p className="text-[#6B5E52]">No payouts disbursed yet.</p>
            ) : (
              <div className="divide-y divide-[#F3ECE1]">
                {data.payouts.map((pay) => (
                  <div key={pay.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-[#1F1A16]">
                        {pay.vendorName} · <span className="font-mono-tabular">{pay.reference}</span>
                        {pay.invoiceNumber ? ` · Invoice ${pay.invoiceNumber}` : ''}
                        {pay.gatewayMethod ? ` · ${pay.gatewayMethod}` : ''}
                      </p>
                      <p className="text-[11px] text-[#6B5E52]">
                        {new Date(pay.createdAt).toLocaleString()} {pay.note ? `· ${pay.note}` : ''}
                      </p>
                    </div>
                    <span className="font-bold text-[#2E6F40] tabular-nums">
                      {formatINR(pay.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 5: RMA & DISPUTE RESOLUTION CENTER */}
      {subTab === 'disputes' && (
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs">
          <h3 className="font-display text-xl font-semibold text-[#1F1A16] border-b border-[#F3ECE1] pb-2">
            RMA &amp; Dispute Resolution Center ({disputes.length})
          </h3>
          {disputes.length === 0 ? (
            <p className="text-[#6B5E52] py-6 text-center">
              No buyer return requests or seller disputes open right now.
            </p>
          ) : (
            <div className="space-y-4">
              {disputes.map((dsp) => (
                <div key={dsp.id} className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-sm text-[#1F1A16]">
                      Order {dsp.orderNumber} · {dsp.type.replace(/_/g, ' ')} ({dsp.vendorName || 'Store'})
                    </p>
                    <span className="font-bold uppercase text-[#7A241D]">
                      {dsp.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-[#4A3F35]">
                    <strong>Buyer Claim ({dsp.customerName} · {dsp.customerEmail}):</strong> {dsp.reason} (Requested ₹{dsp.requestedAmount})
                  </p>
                  {dsp.vendorResponse && (
                    <p className="text-[#2E6F40]">
                      <strong>Seller Response:</strong> {dsp.vendorResponse}
                    </p>
                  )}
                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#E4D9C8]">
                    <input
                      type="text"
                      value={disputeNotes[dsp.id] ?? dsp.adminResolutionNote ?? ''}
                      onChange={(e) =>
                        setDisputeNotes((prev) => ({...prev, [dsp.id]: e.target.value}))
                      }
                      placeholder="Platform arbitration / refund decision note..."
                      className="flex-1 px-3 py-1.5 border border-[#E4D9C8] rounded bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => void resolveDispute(dsp.id, 'resolved_refund')}
                      className="px-3 py-1.5 rounded bg-[#2E6F40] text-white font-semibold cursor-pointer"
                    >
                      Resolve: Approve Refund
                    </button>
                    <button
                      type="button"
                      onClick={() => void resolveDispute(dsp.id, 'resolved_rejected')}
                      className="px-3 py-1.5 rounded border border-[#7A241D]/30 text-[#7A241D] font-semibold cursor-pointer"
                    >
                      Resolve: Reject Claim
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
