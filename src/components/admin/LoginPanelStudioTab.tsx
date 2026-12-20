import {useMemo, useState} from 'react';
import {
  Copy,
  Image as ImageIcon,
  LayoutGrid,
  Monitor,
  Palette,
  RotateCcw,
  Save,
  Search,
  Smartphone,
  Sparkles,
  Tag,
  Type,
} from 'lucide-react';
import {
  createDefaultPortalConfig,
  DEFAULT_LOGIN_PANELS_CONFIG,
  getLoginLayoutPreset,
  LOGIN_LAYOUT_FAMILIES,
  LOGIN_LAYOUT_PRESETS,
  type LoginLayoutFamily,
  type LoginMediaType,
  type LoginPanelColors,
  type LoginPanelPortalConfig,
  type LoginPanelsConfig,
  type LoginPortalKey,
} from '../../lib/loginPanelDesigns.ts';
import type {MediaAssetItem, StoreSettings} from '../../lib/storeTypes.ts';
import {LoginPanelThemedShell} from '../LoginPanelThemedShell.tsx';
import {ImageMotionControl} from './ImageMotionControl.tsx';
import {MediaPickerModal} from './MediaLibraryTab.tsx';

interface LoginPanelStudioTabProps {
  token: string;
  settings: StoreSettings;
  mediaItems?: MediaAssetItem[];
  onMediaUpdated?: (items: MediaAssetItem[]) => void;
  saving: boolean;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
}

type StudioSubTab = 'formats' | 'media' | 'offers' | 'text' | 'colors';

const PORTAL_OPTIONS: Array<{id: LoginPortalKey; label: string; pathHint: string}> = [
  {id: 'admin', label: 'Admin Login', pathHint: '/login-admin'},
  {id: 'customer', label: 'Customer Login', pathHint: '/account'},
  {id: 'vendor', label: 'Vendor Login', pathHint: '/vendor'},
];

const COLOR_FIELDS: Array<{key: keyof LoginPanelColors; label: string}> = [
  {key: 'pageBg', label: 'Page Background'},
  {key: 'cardBg', label: 'Card Surface'},
  {key: 'cardBorder', label: 'Card Border'},
  {key: 'panelBg', label: 'Media Panel BG'},
  {key: 'headingColor', label: 'Heading Color'},
  {key: 'textColor', label: 'Body Text'},
  {key: 'mutedColor', label: 'Muted / Footer Text'},
  {key: 'accentColor', label: 'Primary Button'},
  {key: 'accentTextColor', label: 'Button Text'},
  {key: 'buttonHoverBg', label: 'Button Hover'},
  {key: 'inputBg', label: 'Input Background'},
  {key: 'inputBorder', label: 'Input Border'},
  {key: 'inputText', label: 'Input Text'},
  {key: 'offerBg', label: 'Offer Banner BG'},
  {key: 'offerText', label: 'Offer Text'},
  {key: 'offerAccent', label: 'Offer Accent'},
];

export function LoginPanelStudioTab({
  token,
  settings,
  mediaItems = [],
  onMediaUpdated,
  saving,
  onSaveSettings,
  onFeedback,
  onError,
}: LoginPanelStudioTabProps) {
  const [portal, setPortal] = useState<LoginPortalKey>('customer');
  const [subTab, setSubTab] = useState<StudioSubTab>('formats');
  const [familyFilter, setFamilyFilter] = useState<LoginLayoutFamily | 'all'>('all');
  const [presetSearch, setPresetSearch] = useState('');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [mediaPickerTarget, setMediaPickerTarget] = useState<'main' | 'poster' | 'logo' | null>(null);
  const [draftPanels, setDraftPanels] = useState<LoginPanelsConfig>(() => ({
    admin: settings.loginPanels?.admin || DEFAULT_LOGIN_PANELS_CONFIG.admin,
    customer: settings.loginPanels?.customer || DEFAULT_LOGIN_PANELS_CONFIG.customer,
    vendor: settings.loginPanels?.vendor || DEFAULT_LOGIN_PANELS_CONFIG.vendor,
  }));

  const current = draftPanels[portal];
  const activePreset = getLoginLayoutPreset(current.presetId);

  const patchPortal = (patch: Partial<LoginPanelPortalConfig>) => {
    setDraftPanels((prev) => ({
      ...prev,
      [portal]: {
        ...prev[portal],
        ...patch,
      },
    }));
  };

  const patchColor = (key: keyof LoginPanelColors, val: string) => {
    setDraftPanels((prev) => ({
      ...prev,
      [portal]: {
        ...prev[portal],
        colors: {
          ...prev[portal].colors,
          [key]: val,
        },
      },
    }));
  };

  const filteredPresets = useMemo(() => {
    const q = presetSearch.trim().toLowerCase();
    return LOGIN_LAYOUT_PRESETS.filter((p) => {
      if (familyFilter !== 'all' && p.family !== familyFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.familyLabel.toLowerCase().includes(q) ||
        String(p.id).includes(q)
      );
    });
  }, [familyFilter, presetSearch]);

  const applyPreset = (presetId: number, applyPalette: boolean) => {
    const preset = getLoginLayoutPreset(presetId);
    if (!applyPalette) {
      patchPortal({presetId: preset.id});
      return;
    }
    const rc = preset.recommendedColors;
    const isDark =
      rc.cardBg.startsWith('#1') ||
      rc.cardBg.startsWith('#0') ||
      rc.cardBg.startsWith('rgba(1') ||
      rc.cardBg.startsWith('rgba(2');
    patchPortal({
      presetId: preset.id,
      colors: {
        ...current.colors,
        ...rc,
        inputBg: isDark ? '#111216' : '#FAF7F2',
        inputBorder: isDark ? '#323640' : '#DED6C8',
        inputText: isDark ? '#F5F6F8' : '#1F1A16',
        buttonHoverBg: isDark ? '#E4BC6F' : rc.accentColor,
      },
    });
  };

  const handleSave = async () => {
    await onSaveSettings({
      ...settings,
      loginPanels: draftPanels,
    });
    onFeedback('Login panel designs saved for Admin, Customer, and Vendor portals.');
  };

  const handleCopyTo = (target: LoginPortalKey) => {
    setDraftPanels((prev) => ({
      ...prev,
      [target]: {
        ...JSON.parse(JSON.stringify(prev[portal])),
        heading: prev[target].heading,
        buttonText: prev[target].buttonText,
      },
    }));
    onFeedback(`Copied layout, colors, and media style from ${portal} to ${target}. Click Save to apply.`);
  };

  const handleResetPortal = () => {
    setDraftPanels((prev) => ({
      ...prev,
      [portal]: createDefaultPortalConfig(portal),
    }));
    onFeedback(`Reset ${portal} login panel to default style.`);
  };

  const toHexInput = (val: string) => (/^#[0-9a-f]{6}$/i.test(val) ? val : '#1F1A16');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            Login Panel Studio
          </h1>
          <p className="text-sm text-[#6B5E52] mt-1">
            Customize Admin, Customer, and Vendor login screens with 100 layout formats, custom colors, offers, banners, text, and Image / Video / GIF / 360° media.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetPortal}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#4A3F35] bg-white border border-[#D4C8B4] hover:border-[#7A241D] rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Portal</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#5E1A15] rounded-lg cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving…' : 'Save Login Designs'}</span>
          </button>
        </div>
      </div>

      {/* Portal Switcher */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {PORTAL_OPTIONS.map((opt) => {
            const active = portal === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPortal(opt.id)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#1F1A16] text-[#FAF7F2]'
                    : 'bg-[#FAF7F2] text-[#4A3F35] hover:bg-[#EFE7DA]'
                }`}
              >
                {opt.label}{' '}
                <span className={active ? 'text-[#E8C67A]' : 'text-[#8C7E70]'}>
                  · {opt.pathHint}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#6B5E52] font-medium">Copy style to:</span>
          {PORTAL_OPTIONS.filter((o) => o.id !== portal).map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => handleCopyTo(o.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#DCD2C1] bg-white hover:bg-[#FAF7F2] text-[#3B3027] font-medium cursor-pointer"
            >
              <Copy className="w-3 h-3" />
              <span>{o.label.replace(' Login', '')}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E4D9C8] pb-3">
        {[
          {id: 'formats' as const, label: '100 Format Presets', icon: LayoutGrid},
          {id: 'media' as const, label: 'Image / Video / GIF / 360°', icon: ImageIcon},
          {id: 'offers' as const, label: 'Offers & Banners', icon: Tag},
          {id: 'text' as const, label: 'Custom Text & Trust', icon: Type},
          {id: 'colors' as const, label: 'Custom Colors', icon: Palette},
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#7A241D] text-white'
                  : 'bg-white border border-[#E4D9C8] text-[#4A3F35] hover:bg-[#FAF7F2]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Editor + Live Preview Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Controls */}
        <div className="xl:col-span-6 space-y-4">
          {subTab === 'formats' && (
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#1F1A16]">
                    Active: #{activePreset.id} — {activePreset.name}
                  </h2>
                  <p className="text-xs text-[#6B5E52]">
                    {activePreset.familyLabel} · Click any format to apply its layout &amp; curated color palette.
                  </p>
                </div>
                <div className="relative w-full sm:w-52">
                  <Search className="w-3.5 h-3.5 text-[#8C7E70] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={presetSearch}
                    onChange={(e) => setPresetSearch(e.target.value)}
                    placeholder="Search 100 formats…"
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#DCD2C1] rounded-lg bg-[#FAF7F2]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {LOGIN_LAYOUT_FAMILIES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFamilyFilter(f.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                      familyFilter === f.id
                        ? 'bg-[#1F1A16] text-white'
                        : 'bg-[#FAF7F2] text-[#5B4F44] border border-[#E4D9C8] hover:bg-[#EFE7DA]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[520px] overflow-y-auto pr-1">
                {filteredPresets.map((p) => {
                  const selected = p.id === current.presetId;
                  const rc = p.recommendedColors;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyPreset(p.id, true)}
                      className={`text-left rounded-lg p-2.5 border transition-all cursor-pointer ${
                        selected
                          ? 'border-[#7A241D] ring-2 ring-[#7A241D]/20 bg-[#FAF4EC]'
                          : 'border-[#E4D9C8] bg-white hover:border-[#B59B78]'
                      }`}
                    >
                      {/* Miniature schematic preview of the real layout */}
                      <div
                        className="w-full h-14 rounded overflow-hidden border border-black/10 mb-2 flex"
                        style={{backgroundColor: rc.pageBg}}
                      >
                        {p.mediaPosition === 'left' && (
                          <>
                            <div className="w-5/12 h-full" style={{backgroundColor: rc.panelBg}} />
                            <div className="w-7/12 h-full p-1.5 flex flex-col justify-center gap-1" style={{backgroundColor: rc.cardBg}}>
                              <div className="h-1.5 w-3/4 rounded-sm" style={{backgroundColor: rc.headingColor, opacity: 0.7}} />
                              <div className="h-1.5 w-full rounded-sm" style={{backgroundColor: rc.cardBorder}} />
                              <div className="h-2 w-2/3 rounded-sm" style={{backgroundColor: rc.accentColor}} />
                            </div>
                          </>
                        )}
                        {p.mediaPosition === 'right' && (
                          <>
                            <div className="w-7/12 h-full p-1.5 flex flex-col justify-center gap-1" style={{backgroundColor: rc.cardBg}}>
                              <div className="h-1.5 w-3/4 rounded-sm" style={{backgroundColor: rc.headingColor, opacity: 0.7}} />
                              <div className="h-1.5 w-full rounded-sm" style={{backgroundColor: rc.cardBorder}} />
                              <div className="h-2 w-2/3 rounded-sm" style={{backgroundColor: rc.accentColor}} />
                            </div>
                            <div className="w-5/12 h-full" style={{backgroundColor: rc.panelBg}} />
                          </>
                        )}
                        {p.mediaPosition === 'top' && (
                          <div className="w-full h-full flex flex-col">
                            <div className="h-5 w-full" style={{backgroundColor: rc.panelBg}} />
                            <div className="flex-1 p-1.5 flex flex-col items-center justify-center gap-1" style={{backgroundColor: rc.cardBg}}>
                              <div className="h-1.5 w-1/2 rounded-sm" style={{backgroundColor: rc.headingColor, opacity: 0.7}} />
                              <div className="h-2 w-2/5 rounded-sm" style={{backgroundColor: rc.accentColor}} />
                            </div>
                          </div>
                        )}
                        {p.mediaPosition === 'background' && (
                          <div
                            className={`w-full h-full p-1.5 flex items-center ${
                              p.cardAlign === 'left'
                                ? 'justify-start'
                                : p.cardAlign === 'right'
                                  ? 'justify-end'
                                  : 'justify-center'
                            }`}
                            style={{background: `linear-gradient(135deg, ${rc.panelBg}, ${rc.offerBg})`}}
                          >
                            <div
                              className="w-3/5 h-9 rounded-sm p-1 flex flex-col justify-center gap-1 border"
                              style={{backgroundColor: rc.cardBg, borderColor: rc.cardBorder}}
                            >
                              <div className="h-1 w-3/4 rounded-sm" style={{backgroundColor: rc.headingColor, opacity: 0.75}} />
                              <div className="h-1.5 w-full rounded-sm" style={{backgroundColor: rc.accentColor}} />
                            </div>
                          </div>
                        )}
                      </div>
                      <p className="text-[11px] font-semibold text-[#1F1A16] truncate">
                        #{p.id} · {p.name}
                      </p>
                      <p className="text-[10px] text-[#7A6D60] truncate">{p.familyLabel}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {subTab === 'media' && (
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#1F1A16]">
                Background / Showcase Media (Image, Video, GIF, or 360°)
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {(
                  [
                    {id: 'none', label: 'Color Only'},
                    {id: 'image', label: 'Image'},
                    {id: 'video', label: 'Video (MP4)'},
                    {id: 'gif', label: 'GIF'},
                    {id: 'image360', label: '360° Image'},
                  ] as Array<{id: LoginMediaType; label: string}>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      patchPortal({
                        mediaType: m.id,
                        mediaMotion: {
                          ...current.mediaMotion,
                          is360: m.id === 'image360',
                          autoRotateDirection:
                            m.id === 'image360' &&
                            (!current.mediaMotion?.autoRotateDirection ||
                              current.mediaMotion.autoRotateDirection === 'none')
                              ? 'left-to-right'
                              : current.mediaMotion?.autoRotateDirection || 'none',
                        },
                      })
                    }
                    className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                      current.mediaType === m.id
                        ? 'bg-[#7A241D] text-white'
                        : 'bg-[#FAF7F2] border border-[#E4D9C8] text-[#4A3F35]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {current.mediaType !== 'none' && (
                <>
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-[#4A3F35]">
                      Media URL ({current.mediaType.toUpperCase()})
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={current.mediaUrl}
                        onChange={(e) => patchPortal({mediaUrl: e.target.value})}
                        placeholder="/uploads/your-banner.jpg or https://..."
                        className="flex-1 min-w-[200px] px-3 py-2 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
                      />
                      <button
                        type="button"
                        onClick={() => setMediaPickerTarget('main')}
                        className="px-3 py-2 text-xs font-semibold bg-[#1F1A16] text-white rounded-md cursor-pointer"
                      >
                        Choose from Media
                      </button>
                    </div>
                  </div>

                  {current.mediaType === 'video' && (
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-[#4A3F35]">
                        Video Poster Thumbnail (Optional)
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="text"
                          value={current.mediaPosterUrl || ''}
                          onChange={(e) => patchPortal({mediaPosterUrl: e.target.value})}
                          placeholder="/uploads/poster.jpg"
                          className="flex-1 min-w-[200px] px-3 py-2 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
                        />
                        <button
                          type="button"
                          onClick={() => setMediaPickerTarget('poster')}
                          className="px-3 py-2 text-xs font-semibold border border-[#CDBEAA] rounded-md cursor-pointer"
                        >
                          Pick Poster
                        </button>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Dark Scrim Overlay Opacity:{' '}
                      <span className="tabular-nums font-normal">{current.mediaOverlayOpacity}%</span>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      value={current.mediaOverlayOpacity}
                      onChange={(e) => patchPortal({mediaOverlayOpacity: Number(e.target.value)})}
                      className="w-full accent-[#7A241D]"
                    />
                  </div>

                  {current.mediaType !== 'video' && (
                    <ImageMotionControl
                      imageUrl={current.mediaUrl}
                      value={current.mediaMotion}
                      onChange={(nextMotion) =>
                        patchPortal({
                          mediaMotion: nextMotion,
                          mediaType: nextMotion.is360 ? 'image360' : current.mediaType === 'image360' ? 'image' : current.mediaType,
                        })
                      }
                      defaultOpen
                      label="360° & Motion Effects for Login Media"
                    />
                  )}
                </>
              )}
            </div>
          )}

          {subTab === 'offers' && (
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold text-[#1F1A16]">
                  Offer Card, Coupon &amp; Top Announcement Banner
                </h2>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#3B3027] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={current.offerEnabled}
                    onChange={(e) => patchPortal({offerEnabled: e.target.checked})}
                    className="accent-[#7A241D]"
                  />
                  <span>Show Offer</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Offer Kicker</label>
                  <input
                    type="text"
                    value={current.offerKicker}
                    onChange={(e) => patchPortal({offerKicker: e.target.value})}
                    placeholder="Member Exclusive"
                    className="w-full px-3 py-2 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Coupon Code (Copyable)</label>
                  <input
                    type="text"
                    value={current.offerCode}
                    onChange={(e) => patchPortal({offerCode: e.target.value})}
                    placeholder="WELCOME10"
                    className="w-full px-3 py-2 text-xs font-mono border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Offer Headline</label>
                <input
                  type="text"
                  value={current.offerTitle}
                  onChange={(e) => patchPortal({offerTitle: e.target.value})}
                  className="w-full px-3 py-2 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Offer Description</label>
                <textarea
                  rows={2}
                  value={current.offerDescription}
                  onChange={(e) => patchPortal({offerDescription: e.target.value})}
                  className="w-full px-3 py-2 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Offer CTA Label</label>
                  <input
                    type="text"
                    value={current.offerCtaText}
                    onChange={(e) => patchPortal({offerCtaText: e.target.value})}
                    placeholder="Explore Catalog"
                    className="w-full px-3 py-2 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Offer CTA Link</label>
                  <input
                    type="text"
                    value={current.offerCtaUrl}
                    onChange={(e) => patchPortal({offerCtaUrl: e.target.value})}
                    placeholder="/"
                    className="w-full px-3 py-2 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#EFE8DC] space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Top Announcement Banner Strip Text
                  </label>
                  <input
                    type="text"
                    value={current.offerBannerText}
                    onChange={(e) => patchPortal({offerBannerText: e.target.value})}
                    placeholder="Free express shipping on all prepaid orders this week."
                    className="w-full px-3 py-2 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Banner Strip Link (Optional)
                  </label>
                  <input
                    type="text"
                    value={current.offerBannerUrl}
                    onChange={(e) => patchPortal({offerBannerUrl: e.target.value})}
                    placeholder="/shop"
                    className="w-full px-3 py-2 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
                  />
                </div>
              </div>
            </div>
          )}

          {subTab === 'text' && (
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#1F1A16]">
                Custom Branding, Text &amp; Trust Points
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#4A3F35]">Custom Logo URL (Optional)</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={current.logoUrl || ''}
                      onChange={(e) => patchPortal({logoUrl: e.target.value})}
                      placeholder="/uploads/logo.png"
                      className="flex-1 px-3 py-2 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
                    />
                    <button
                      type="button"
                      onClick={() => setMediaPickerTarget('logo')}
                      className="px-2.5 py-2 text-xs font-semibold border border-[#CDBEAA] rounded-md cursor-pointer"
                    >
                      Pick
                    </button>
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#3B3027] mt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={current.showBrandName}
                    onChange={(e) => patchPortal({showBrandName: e.target.checked})}
                    className="accent-[#7A241D]"
                  />
                  <span>Show Website Name on Login</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Portal Kicker Label</label>
                  <input
                    type="text"
                    value={current.badgeText}
                    onChange={(e) => patchPortal({badgeText: e.target.value})}
                    className="w-full px-3 py-2 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Primary Submit Button Label</label>
                  <input
                    type="text"
                    value={current.buttonText}
                    onChange={(e) => patchPortal({buttonText: e.target.value})}
                    className="w-full px-3 py-2 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Login Heading</label>
                <input
                  type="text"
                  value={current.heading}
                  onChange={(e) => patchPortal({heading: e.target.value})}
                  className="w-full px-3 py-2 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Login Subtitle / Description</label>
                <textarea
                  rows={2}
                  value={current.subheading}
                  onChange={(e) => patchPortal({subheading: e.target.value})}
                  className="w-full px-3 py-2 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Footer Note</label>
                <input
                  type="text"
                  value={current.footerText}
                  onChange={(e) => patchPortal({footerText: e.target.value})}
                  className="w-full px-3 py-2 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                  Trust Points (one per line)
                </label>
                <textarea
                  rows={4}
                  value={current.trustPoints.join('\n')}
                  onChange={(e) =>
                    patchPortal({
                      trustPoints: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .slice(0, 6),
                    })
                  }
                  className="w-full px-3 py-2 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
                />
              </div>
            </div>
          )}

          {subTab === 'colors' && (
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-[#1F1A16]">
                  Custom Colors
                </h2>
                <button
                  type="button"
                  onClick={() => applyPreset(current.presetId, true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-[#DCD2C1] rounded-md hover:bg-[#FAF7F2] cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Reset to Format Palette</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {COLOR_FIELDS.map((cf) => (
                  <label key={cf.key} className="flex items-center justify-between gap-2 border border-[#ECE4D8] rounded-lg px-3 py-2 bg-[#FAF7F2]">
                    <span className="text-xs font-medium text-[#3B3027]">{cf.label}</span>
                    <span className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={toHexInput(current.colors[cf.key])}
                        onChange={(e) => patchColor(cf.key, e.target.value)}
                        className="w-7 h-7 rounded border border-[#D2C6B4] cursor-pointer bg-transparent p-0"
                      />
                      <input
                        type="text"
                        value={current.colors[cf.key]}
                        onChange={(e) => patchColor(cf.key, e.target.value)}
                        className="w-24 px-1.5 py-1 text-[11px] font-mono border border-[#DCD2C1] rounded bg-white"
                      />
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Live Interactive Preview */}
        <div className="xl:col-span-6 space-y-3 xl:sticky xl:top-16">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#3B3027]">
              Live Preview — {PORTAL_OPTIONS.find((o) => o.id === portal)?.label} · #{activePreset.id}{' '}
              {activePreset.name}
            </p>
            <div className="flex items-center gap-1 bg-white border border-[#E4D9C8] rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                  previewDevice === 'desktop' ? 'bg-[#1F1A16] text-white' : 'text-[#5B4F44]'
                }`}
              >
                <Monitor className="w-3 h-3" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                  previewDevice === 'mobile' ? 'bg-[#1F1A16] text-white' : 'text-[#5B4F44]'
                }`}
              >
                <Smartphone className="w-3 h-3" />
                <span>Mobile</span>
              </button>
            </div>
          </div>

          <div
            className={`border border-[#D9CEBC] rounded-xl overflow-hidden shadow-sm mx-auto transition-all ${
              previewDevice === 'mobile' ? 'max-w-[390px]' : 'w-full'
            }`}
          >
            <LoginPanelThemedShell
              config={current}
              websiteName={settings.websiteName}
              previewMode
            >
              <div className="space-y-3">
                <div>
                  <h2 className="font-display text-2xl font-semibold">
                    {current.heading || 'Sign In'}
                  </h2>
                  <p className="text-xs opacity-80 mt-1 leading-relaxed">
                    {current.subheading}
                  </p>
                </div>
                <div className="space-y-2.5 pt-2">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Email Address</label>
                    <input
                      type="email"
                      readOnly
                      value="member@example.com"
                      className="w-full px-3 py-2 text-xs border rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Password</label>
                    <input
                      type="password"
                      readOnly
                      value="••••••••••"
                      className="w-full px-3 py-2 text-xs border rounded-md"
                    />
                  </div>
                  <button
                    type="button"
                    className="w-full py-2.5 rounded-md text-xs font-semibold"
                    style={{
                      backgroundColor: current.colors.accentColor,
                      color: current.colors.accentTextColor,
                    }}
                  >
                    {current.buttonText || 'Sign In'}
                  </button>
                </div>
              </div>
            </LoginPanelThemedShell>
          </div>
        </div>
      </div>

      {/* Media Library Picker Modal */}
      {mediaPickerTarget && (
        <MediaPickerModal
          isOpen={Boolean(mediaPickerTarget)}
          token={token}
          mediaFilter={mediaPickerTarget === 'main' ? 'all' : 'image'}
          initialItems={mediaItems}
          onClose={() => setMediaPickerTarget(null)}
          onSelect={(item) => {
            const url = item.url;
            if (mediaPickerTarget === 'logo') {
              patchPortal({logoUrl: url});
            } else if (mediaPickerTarget === 'poster') {
              patchPortal({mediaPosterUrl: url});
            } else {
              const lower = url.split('?')[0].toLowerCase();
              const guessed: LoginMediaType =
                item.mediaType === 'video' || /\.(mp4|webm|mov)$/i.test(lower)
                  ? 'video'
                  : /\.gif$/i.test(lower)
                    ? 'gif'
                    : item.is360 || current.mediaType === 'image360'
                      ? 'image360'
                      : 'image';
              patchPortal({
                mediaUrl: url,
                mediaType: guessed,
                mediaMotion: item.imageMotion || (item.is360 ? {...current.mediaMotion, is360: true} : current.mediaMotion),
              });
            }
            setMediaPickerTarget(null);
          }}
        />
      )}
    </div>
  );
}
