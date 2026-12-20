import {useEffect, useMemo, useState} from 'react';
import {
  FONT_CATEGORY_LABELS,
  THEME_FONT_OPTIONS,
  ensureGoogleFontLoaded,
  findFontOption,
  resolveFontStack,
  type FontCategory,
  type FontOption,
} from '../../lib/themeAndBuilder.ts';

interface FontPickerWithPreviewProps {
  value: string;
  onChange: (fontName: string) => void;
  bold?: boolean;
  onToggleBold?: (nextBold: boolean) => void;
  italic?: boolean;
  onToggleItalic?: (nextItalic: boolean) => void;
  previewColor?: string;
  previewSizePx?: number;
  defaultSampleText?: string;
  showControlsInPreview?: boolean;
  compact?: boolean;
  ariaLabel?: string;
}

const CATEGORY_ORDER: FontCategory[] = [
  'devanagari',
  'serif',
  'sans',
  'display',
  'handwriting',
  'mono',
];

const SHORT_CATEGORY_TABS: Array<{id: 'all' | FontCategory; label: string}> = [
  {id: 'all', label: 'All'},
  {id: 'devanagari', label: 'देवनागरी'},
  {id: 'serif', label: 'Serif'},
  {id: 'sans', label: 'Sans'},
  {id: 'display', label: 'Display'},
  {id: 'handwriting', label: 'Script'},
  {id: 'mono', label: 'Mono'},
];

export function FontPickerWithPreview({
  value,
  onChange,
  bold,
  onToggleBold,
  italic,
  onToggleItalic,
  previewColor,
  previewSizePx,
  defaultSampleText = '',
  showControlsInPreview = true,
  compact = false,
  ariaLabel = 'Font family selector',
}: FontPickerWithPreviewProps) {
  const [filterCategory, setFilterCategory] = useState<'all' | FontCategory>('all');
  const [localBold, setLocalBold] = useState(Boolean(bold));
  const [localItalic, setLocalItalic] = useState(Boolean(italic));
  const [showDevanagariOverride, setShowDevanagariOverride] = useState<boolean | null>(null);
  const [customText, setCustomText] = useState(defaultSampleText);
  const [showCustomInput, setShowCustomInput] = useState(false);

  const isBold = onToggleBold ? Boolean(bold) : localBold;
  const isItalic = onToggleItalic ? Boolean(italic) : localItalic;

  const selectedOpt = useMemo(() => findFontOption(value), [value]);
  const isDevanagariFont = Boolean(selectedOpt?.scripts.includes('devanagari'));
  const showDevanagariSample =
    showDevanagariOverride !== null ? showDevanagariOverride : isDevanagariFont;

  useEffect(() => {
    ensureGoogleFontLoaded(value);
    if (isDevanagariFont) {
      ensureGoogleFontLoaded('Noto Sans Devanagari');
    }
  }, [value, isDevanagariFont]);

  const groupedFonts = useMemo(() => {
    const groups = new Map<FontCategory, FontOption[]>();
    for (const cat of CATEGORY_ORDER) {
      if (filterCategory !== 'all' && filterCategory !== cat) continue;
      const items = THEME_FONT_OPTIONS.filter((f) => f.category === cat);
      if (items.length > 0) {
        groups.set(cat, items);
      }
    }
    return groups;
  }, [filterCategory]);

  const fontStack = resolveFontStack(value, "'Plus Jakarta Sans', 'Noto Sans Devanagari', sans-serif");
  const clampedSize = previewSizePx
    ? Math.max(12, Math.min(compact ? 22 : 28, Math.round(previewSizePx)))
    : compact
      ? 14
      : 16;

  const styleSummary = isBold && isItalic
    ? 'Bold Italic'
    : isBold
      ? 'Bold'
      : isItalic
        ? 'Italic'
        : 'Regular';

  const handleToggleBold = () => {
    const next = !isBold;
    if (onToggleBold) {
      onToggleBold(next);
    } else {
      setLocalBold(next);
    }
  };

  const handleToggleItalic = () => {
    const next = !isItalic;
    if (onToggleItalic) {
      onToggleItalic(next);
    } else {
      setLocalItalic(next);
    }
  };

  const previewStyle = {
    fontFamily: fontStack,
    fontWeight: isBold ? 700 : 400,
    fontStyle: isItalic ? ('italic' as const) : ('normal' as const),
    color: previewColor || '#1F1A16',
  };

  return (
    <div className="space-y-2">
      {/* Quick Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1">
        {SHORT_CATEGORY_TABS.map((tab) => {
          const active = filterCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterCategory(tab.id)}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition cursor-pointer ${
                active
                  ? 'bg-[#7A241D] text-white border-[#7A241D]'
                  : 'bg-white text-[#6B5E52] border-[#E4D9C8] hover:border-[#7A241D]/50 hover:text-[#1F1A16]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Grouped Font Selector + Bold/Italic Quick Controls */}
      <div className="flex items-center gap-1.5">
        <select
          aria-label={ariaLabel}
          value={value}
          onChange={(e) => {
            const nextFont = e.target.value;
            ensureGoogleFontLoaded(nextFont);
            onChange(nextFont);
          }}
          className="flex-1 min-w-0 px-2.5 py-1.5 rounded border border-[#E4D9C8] bg-white text-xs text-[#1F1A16] focus:outline-none focus:border-[#7A241D]"
        >
          {!selectedOpt && value && (
            <option value={value}>{value} (current)</option>
          )}
          {Array.from(groupedFonts.entries()).map(([cat, list]) => (
            <optgroup key={cat} label={FONT_CATEGORY_LABELS[cat]}>
              {list.map((f) => (
                <option key={f.name} value={f.name}>
                  {f.name}
                  {f.scripts.includes('devanagari') ? ' · देवनागरी' : ''}
                  {f.label ? ` — ${f.label}` : ''}
                </option>
              ))}
            </optgroup>
          ))}
        </select>

        {showControlsInPreview && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleToggleBold}
              title={isBold ? 'Disable Bold (switch to Regular 400)' : 'Enable Bold (700)'}
              aria-pressed={isBold}
              className={`w-7 h-7 rounded text-xs font-bold border transition cursor-pointer ${
                isBold
                  ? 'bg-[#7A241D] text-white border-[#7A241D]'
                  : 'bg-white text-[#1F1A16] border-[#E4D9C8] hover:border-[#7A241D]/50'
              }`}
            >
              B
            </button>
            <button
              type="button"
              onClick={handleToggleItalic}
              title={isItalic ? 'Disable Italic' : 'Enable Italic'}
              aria-pressed={isItalic}
              className={`w-7 h-7 rounded text-xs italic font-serif border transition cursor-pointer ${
                isItalic
                  ? 'bg-[#7A241D] text-white border-[#7A241D]'
                  : 'bg-white text-[#1F1A16] border-[#E4D9C8] hover:border-[#7A241D]/50'
              }`}
            >
              I
            </button>
          </div>
        )}
      </div>

      {/* Live Font Specimen Preview Card */}
      <div className="rounded-lg border border-[#E4D9C8] bg-white p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 border-b border-[#F3ECE1]">
          <div className="min-w-0 flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#1F1A16] truncate">
              {selectedOpt?.name || value}
            </span>
            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[#6B5E52] shrink-0">
              {styleSummary}
            </span>
            {isDevanagariFont && (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FFF4E5] border border-[#E8C99B] text-[#7A4B16] shrink-0">
                देवनागरी + Latin
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setShowDevanagariOverride(!showDevanagariSample)}
              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                showDevanagariSample
                  ? 'bg-[#7A241D] text-white border-[#7A241D]'
                  : 'bg-[#FAF7F2] text-[#6B5E52] border-[#E4D9C8]'
              }`}
              title="Toggle Devanagari (Hindi / Sanskrit) preview line"
            >
              अ/आ
            </button>
            <button
              type="button"
              onClick={() => setShowCustomInput((prev) => !prev)}
              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                showCustomInput
                  ? 'bg-[#7A241D] text-white border-[#7A241D]'
                  : 'bg-[#FAF7F2] text-[#6B5E52] border-[#E4D9C8]'
              }`}
              title="Type your own preview text"
            >
              Test Text
            </button>
          </div>
        </div>

        {/* Custom Test Input */}
        {showCustomInput && (
          <input
            type="text"
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder="Type English, हिंदी, or numbers to preview…"
            className="w-full px-2 py-1 text-xs rounded border border-[#E4D9C8] bg-[#FAF7F2] focus:outline-none focus:border-[#7A241D]"
          />
        )}

        {/* Headline / Custom Specimen */}
        <div
          style={{
            ...previewStyle,
            fontSize: `${clampedSize}px`,
            lineHeight: 1.25,
          }}
          className="break-words"
        >
          {customText.trim()
            ? customText
            : isDevanagariFont
              ? 'शुभम् करोति कल्याणम् · Sacred Heritage 2026'
              : 'Sacred Heritage Craft · ₹1,151'}
        </div>

        {/* Uppercase, Lowercase, Numbers, Alphanumeric Matrix */}
        <div
          style={{
            ...previewStyle,
            fontSize: compact ? '11.5px' : '12.5px',
            lineHeight: 1.45,
          }}
          className="space-y-1 pt-1 border-t border-dashed border-[#EDE3D5]"
        >
          <div className="flex items-baseline gap-2">
            <span className="w-16 shrink-0 font-sans text-[9px] font-semibold uppercase tracking-wide text-[#8A7D70] not-italic">
              Upper
            </span>
            <span className="break-all tracking-wide">ABCDEFGHIJKLMNOPQRSTUVWXYZ</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="w-16 shrink-0 font-sans text-[9px] font-semibold uppercase tracking-wide text-[#8A7D70] not-italic">
              Lower
            </span>
            <span className="break-all tracking-wide">abcdefghijklmnopqrstuvwxyz</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="w-16 shrink-0 font-sans text-[9px] font-semibold uppercase tracking-wide text-[#8A7D70] not-italic">
              Numbers
            </span>
            <span className="break-all tracking-wider">0 1 2 3 4 5 6 7 8 9</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="w-16 shrink-0 font-sans text-[9px] font-semibold uppercase tracking-wide text-[#8A7D70] not-italic">
              AlphaNum
            </span>
            <span className="break-all">
              A1b2C3d4E5 · #1042 · ₹1,151.00 · 50% OFF · (!@#$%&amp;*)
            </span>
          </div>
          {showDevanagariSample && (
            <div className="flex items-baseline gap-2 pt-0.5">
              <span className="w-16 shrink-0 font-sans text-[9px] font-semibold uppercase tracking-wide text-[#8A7D70] not-italic">
                देवनागरी
              </span>
              <span className="break-words">
                ॐ नमः शिवाय · अ आ इ ई उ ऊ ए ऐ ओ औ · क ख ग घ च छ ज झ · ० १ २ ३ ४ ५ ६ ७ ८ ९
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
