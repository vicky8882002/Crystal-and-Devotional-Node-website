import {
  ArrowDown,
  ArrowUp,
  Copy,
  Film,
  GripVertical,
  LayoutGrid,
  Plus,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {useState, type ChangeEvent} from 'react';
import type {
  CategoryHighlight,
  ElementorSection,
  ElementorWidget,
  ElementorWidgetType,
  MenuIconKey,
} from '../../lib/storeTypes.ts';
import {createDefaultElementorSection, createDefaultElementorWidget} from '../../lib/themeAndBuilder.ts';
import {
  ELEMENTOR_SECTION_PRESETS_8,
  createElementorPresetSection,
} from '../../lib/commerceDesignPresets.ts';
import {MenuIconGraphic, SACRED_ICON_OPTIONS} from '../SacredArt.tsx';

const ICON_GROUPS = Array.from(new Set(SACRED_ICON_OPTIONS.map((i) => i.group)));

interface SacredIconPickerProps {
  label?: string;
  value?: MenuIconKey;
  onChange: (key: MenuIconKey) => void;
  showNone?: boolean;
  allowDefaultOrnament?: boolean;
}

export function SacredIconPicker({
  label = 'Icon',
  value = 'none',
  onChange,
  showNone = true,
  allowDefaultOrnament = false,
}: SacredIconPickerProps) {
  return (
    <div>
      {label && <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">{label}</label>}
      <div className="flex items-center gap-2">
        <span className="w-8 h-8 rounded border border-[#E4D9C8] bg-[#FAF7F2] inline-flex items-center justify-center shrink-0">
          {value && value !== 'none' && value !== 'default_ornament' ? (
            <MenuIconGraphic iconKey={value} className="w-4 h-4" />
          ) : value === 'default_ornament' ? (
            <MenuIconGraphic iconKey="lotus" className="w-4 h-4" />
          ) : (
            <span className="text-[10px] text-[#8C7E70]">—</span>
          )}
        </span>
        <select
          value={value || 'none'}
          onChange={(e) => onChange(e.target.value as MenuIconKey)}
          className="flex-1 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white text-xs min-w-0"
        >
          {ICON_GROUPS.map((grp) => {
            const opts = SACRED_ICON_OPTIONS.filter(
              (o) =>
                o.group === grp &&
                (showNone || o.key !== 'none') &&
                (allowDefaultOrnament || o.key !== 'default_ornament'),
            );
            if (opts.length === 0) return null;
            return (
              <optgroup key={grp} label={grp}>
                {opts.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
      </div>
    </div>
  );
}

interface VideoShortcodeGeneratorProps {
  onInsert: (shortcode: string) => void;
  uploadMedia?: (file: File) => Promise<string | null>;
}

export function VideoShortcodeGenerator({
  onInsert,
  uploadMedia,
}: VideoShortcodeGeneratorProps) {
  const [provider, setProvider] = useState<'youtube' | 'vimeo' | 'video'>('youtube');
  const [urlOrId, setUrlOrId] = useState('https://www.youtube.com/watch?v=aqz-KE-bpKQ');
  const [title, setTitle] = useState('Sacred Sanctum Feature Video');
  const [autoplay, setAutoplay] = useState(false);
  const [controls, setControls] = useState(true);
  const [muted, setMuted] = useState(false);
  const [loop, setLoop] = useState(false);

  const generatedShortcode =
    provider === 'youtube' && !urlOrId.includes('http')
      ? `[youtube id="${urlOrId}" title="${title}" autoplay="${autoplay}" controls="${controls}" muted="${muted}" loop="${loop}"]`
      : provider === 'vimeo' && !urlOrId.includes('http')
        ? `[vimeo id="${urlOrId}" title="${title}" autoplay="${autoplay}" controls="${controls}" muted="${muted}" loop="${loop}"]`
        : `[video url="${urlOrId}" title="${title}" autoplay="${autoplay}" controls="${controls}" muted="${muted}" loop="${loop}"]`;

  async function handleUploadMp4(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !uploadMedia) return;
    const url = await uploadMedia(file);
    if (url) {
      setProvider('video');
      setUrlOrId(url);
    }
    e.target.value = '';
  }

  return (
    <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2.5 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-[#1F1A16] inline-flex items-center gap-1.5">
          <Film className="w-3.5 h-3.5 text-[#7A241D]" />
          <span>Video Shortcode Builder (YouTube / Vimeo / MP4)</span>
        </span>
        <button
          type="button"
          onClick={() => onInsert(generatedShortcode)}
          className="px-3 py-1.5 bg-[#7A241D] hover:bg-[#621B15] text-white font-semibold rounded cursor-pointer"
        >
          + Insert Shortcode Into Content
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <select
          value={provider}
          onChange={(e) => setProvider(e.target.value as 'youtube' | 'vimeo' | 'video')}
          className="px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
        >
          <option value="youtube">YouTube Video</option>
          <option value="vimeo">Vimeo Video</option>
          <option value="video">MP4 / Custom URL</option>
        </select>
        <div className="sm:col-span-2 flex gap-1.5">
          <input
            value={urlOrId}
            onChange={(e) => setUrlOrId(e.target.value)}
            placeholder="Paste YouTube/Vimeo link or Video ID..."
            className="flex-1 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white min-w-0"
          />
          {uploadMedia && (
            <label className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#CDBEAA] rounded bg-white font-semibold cursor-pointer shrink-0">
              <UploadCloud className="w-3.5 h-3.5" />
              <span>MP4</span>
              <input type="file" accept="video/mp4,video/webm" onChange={(e) => void handleUploadMp4(e)} className="sr-only" />
            </label>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-1">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Video Title"
          className="px-2.5 py-1 border border-[#E4D9C8] rounded bg-white w-48"
        />
        <label className="inline-flex items-center gap-1 cursor-pointer">
          <input type="checkbox" checked={autoplay} onChange={(e) => setAutoplay(e.target.checked)} className="accent-[#7A241D]" />
          <span>Autoplay</span>
        </label>
        <label className="inline-flex items-center gap-1 cursor-pointer">
          <input type="checkbox" checked={controls} onChange={(e) => setControls(e.target.checked)} className="accent-[#7A241D]" />
          <span>Play/Pause Controls</span>
        </label>
        <label className="inline-flex items-center gap-1 cursor-pointer">
          <input type="checkbox" checked={muted} onChange={(e) => setMuted(e.target.checked)} className="accent-[#7A241D]" />
          <span>Muted</span>
        </label>
        <label className="inline-flex items-center gap-1 cursor-pointer">
          <input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} className="accent-[#7A241D]" />
          <span>Loop</span>
        </label>
      </div>

      <code className="block p-2 rounded bg-white border border-[#E4D9C8] font-mono-tabular text-[11px] text-[#7A241D] break-all">
        {generatedShortcode}
      </code>
    </div>
  );
}

interface ElementorSectionsBuilderProps {
  sections: ElementorSection[];
  onChange: (next: ElementorSection[]) => void;
  categories?: CategoryHighlight[];
  uploadMedia?: (file: File) => Promise<string | null>;
}

const WIDGET_TYPES: Array<{type: ElementorWidgetType; label: string}> = [
  {type: 'heading', label: '+ Heading'},
  {type: 'text', label: '+ Text / Shortcode'},
  {type: 'image', label: '+ Image'},
  {type: 'video', label: '+ Video Player'},
  {type: 'button', label: '+ Button'},
  {type: 'product_grid', label: '+ Product Grid'},
  {type: 'feature_list', label: '+ Icon Feature List'},
  {type: 'shortcode', label: '+ Raw Shortcode'},
  {type: 'divider', label: '+ Divider'},
  {type: 'spacer', label: '+ Spacer'},
];

export function ElementorSectionsBuilder({
  sections,
  onChange,
  categories = [],
  uploadMedia,
}: ElementorSectionsBuilderProps) {
  const [dragSecIdx, setDragSecIdx] = useState<number | null>(null);

  function addSection(cols: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8) {
    onChange([...sections, createDefaultElementorSection(cols)]);
  }

  function addPresetSection(sectionNum: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8) {
    onChange([
      ...sections,
      createElementorPresetSection(sectionNum, createDefaultElementorWidget),
    ]);
  }

  function updateSection(idx: number, patch: Partial<ElementorSection>) {
    const next = [...sections];
    const current = next[idx];
    if (!current) return;
    const updated: ElementorSection = {...current, ...patch};

    if (patch.columns && patch.columns !== current.columns) {
      const cols = [...(current.widgetColumns || [])];
      while (cols.length < patch.columns) {
        cols.push([createDefaultElementorWidget('text')]);
      }
      if (cols.length > patch.columns) {
        const overflow = cols.slice(patch.columns).flat();
        cols.length = patch.columns;
        cols[patch.columns - 1] = [...cols[patch.columns - 1], ...overflow];
      }
      updated.widgetColumns = cols;
    }

    next[idx] = updated;
    onChange(next);
  }

  function moveSection(from: number, to: number) {
    if (to < 0 || to >= sections.length || from === to) return;
    const copy = [...sections];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    onChange(copy);
  }

  function duplicateSection(idx: number) {
    const src = sections[idx];
    if (!src) return;
    const cloned: ElementorSection = {
      ...src,
      id: `el-sec-${Date.now().toString(36)}`,
      title: `${src.title} (Copy)`,
      widgetColumns: (src.widgetColumns || []).map((col) =>
        col.map((w) => ({
          ...w,
          id: `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        })),
      ),
    };
    const next = [...sections];
    next.splice(idx + 1, 0, cloned);
    onChange(next);
  }

  function addWidgetToCol(secIdx: number, colIdx: number, type: ElementorWidgetType) {
    const sec = sections[secIdx];
    if (!sec) return;
    const cols = sec.widgetColumns.map((col, idx) =>
      idx === colIdx ? [...col, createDefaultElementorWidget(type)] : col,
    );
    updateSection(secIdx, {widgetColumns: cols});
  }

  function updateWidget(secIdx: number, colIdx: number, wIdx: number, patch: Partial<ElementorWidget>) {
    const sec = sections[secIdx];
    if (!sec) return;
    const cols = sec.widgetColumns.map((col, idx) =>
      idx === colIdx
        ? col.map((w, wi) => (wi === wIdx ? {...w, ...patch} : w))
        : col,
    );
    updateSection(secIdx, {widgetColumns: cols});
  }

  function moveWidget(secIdx: number, colIdx: number, fromW: number, toW: number) {
    const sec = sections[secIdx];
    if (!sec) return;
    const col = [...(sec.widgetColumns[colIdx] || [])];
    if (toW < 0 || toW >= col.length || fromW === toW) return;
    const [moved] = col.splice(fromW, 1);
    col.splice(toW, 0, moved);
    const cols = sec.widgetColumns.map((c, idx) => (idx === colIdx ? col : c));
    updateSection(secIdx, {widgetColumns: cols});
  }

  function removeWidget(secIdx: number, colIdx: number, wIdx: number) {
    const sec = sections[secIdx];
    if (!sec) return;
    const cols = sec.widgetColumns.map((c, idx) =>
      idx === colIdx ? c.filter((_, wi) => wi !== wIdx) : c,
    );
    updateSection(secIdx, {widgetColumns: cols});
  }

  return (
    <div className="space-y-4 text-xs">
      <div className="space-y-2.5 p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 text-[#7A241D]" />
            <span className="font-semibold text-[#1F1A16]">
              Visual Column Block Builder · Sections 1–8 ({sections.length} active)
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {([1, 2, 3, 4, 5, 6, 7, 8] as const).map((colCount) => (
              <button
                key={colCount}
                type="button"
                onClick={() => addSection(colCount)}
                className={`px-2 py-1 rounded border font-semibold cursor-pointer ${
                  colCount === 3
                    ? 'bg-[#7A241D] text-white border-[#7A241D]'
                    : 'bg-white border-[#CDBEAA] hover:border-[#7A241D]'
                }`}
              >
                + {colCount}-Col
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#E4D9C8]/70">
          <span className="text-[11px] font-semibold text-[#6B5E52] mr-1">
            Quick Add Section 1–8 Templates:
          </span>
          {ELEMENTOR_SECTION_PRESETS_8.map((tpl) => (
            <button
              key={tpl.sectionNumber}
              type="button"
              onClick={() => addPresetSection(tpl.sectionNumber)}
              title={tpl.description}
              className="px-2 py-1 rounded bg-white border border-[#DFC48C] hover:border-[#7A241D] text-[11px] font-semibold text-[#1F1A16] cursor-pointer"
            >
              + Section {tpl.sectionNumber}
            </button>
          ))}
        </div>
      </div>

      {sections.length === 0 && (
        <div className="p-6 border border-dashed border-[#CDBEAA] rounded-lg text-center text-[#6B5E52]">
          No visual sections yet. Click Section 1 through Section 8 above to design multi-column grids (1–8 cols), headings, icon buttons, product grids, or embedded videos.
        </div>
      )}

      {sections.map((sec, secIdx) => (
        <div
          key={sec.id}
          draggable
          onDragStart={(e) => {
            const tag = (e.target as HTMLElement | null)?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') {
              e.preventDefault();
              return;
            }
            setDragSecIdx(secIdx);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => {
            if (dragSecIdx !== null) moveSection(dragSecIdx, secIdx);
            setDragSecIdx(null);
          }}
          className="border border-[#CDBEAA] rounded-xl bg-white overflow-hidden shadow-2xs"
        >
          {/* Section Header Bar */}
          <div className="px-3.5 py-2.5 bg-[#F3ECE1] border-b border-[#E4D9C8] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <GripVertical className="w-4 h-4 text-[#6B5E52] cursor-grab shrink-0" />
              <input
                value={sec.title}
                onChange={(e) => updateSection(secIdx, {title: e.target.value})}
                onMouseDown={(e) => e.stopPropagation()}
                placeholder="Section reference name..."
                title="Edit section name for internal reference"
                aria-label="Section reference name"
                className="px-2 py-1 rounded border border-[#E4D9C8] focus:border-[#7A241D] bg-white font-semibold text-[#1F1A16] w-48"
              />
              <select
                value={sec.columns}
                onChange={(e) =>
                  updateSection(secIdx, {
                    columns: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8,
                  })
                }
                className="px-2 py-1 rounded border border-[#E4D9C8] bg-white"
              >
                {([1, 2, 3, 4, 5, 6, 7, 8] as const).map((n) => (
                  <option key={n} value={n}>
                    Section {n} ({n} {n === 1 ? 'Column' : 'Columns'})
                  </option>
                ))}
              </select>
              <label className="inline-flex items-center gap-1">
                <span className="text-[11px] text-[#6B5E52]">BG:</span>
                <input
                  type="color"
                  value={sec.bgColor || '#FFFFFF'}
                  onChange={(e) => updateSection(secIdx, {bgColor: e.target.value})}
                  className="w-6 h-6 rounded border border-[#E4D9C8] cursor-pointer"
                />
              </label>
              <label className="inline-flex items-center gap-1">
                <span className="text-[11px] text-[#6B5E52]">PadY:</span>
                <input
                  type="number"
                  min={0}
                  max={140}
                  value={sec.paddingY ?? 32}
                  onChange={(e) => updateSection(secIdx, {paddingY: Number(e.target.value) || 0})}
                  className="w-14 px-1.5 py-0.5 rounded border border-[#E4D9C8] bg-white tabular-nums"
                />
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(sec.fullWidth)}
                  onChange={(e) => updateSection(secIdx, {fullWidth: e.target.checked})}
                  className="accent-[#7A241D]"
                />
                <span>Full-Bleed</span>
              </label>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={secIdx === 0}
                onClick={() => moveSection(secIdx, secIdx - 1)}
                className="p-1.5 rounded bg-white border border-[#E4D9C8] disabled:opacity-40 cursor-pointer"
                aria-label="Move section up"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={secIdx === sections.length - 1}
                onClick={() => moveSection(secIdx, secIdx + 1)}
                className="p-1.5 rounded bg-white border border-[#E4D9C8] disabled:opacity-40 cursor-pointer"
                aria-label="Move section down"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => duplicateSection(secIdx)}
                className="p-1.5 rounded bg-white border border-[#E4D9C8] cursor-pointer"
                aria-label="Duplicate section"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChange(sections.filter((_, i) => i !== secIdx))}
                className="p-1.5 rounded bg-white border border-[#E4D9C8] text-[#7A241D] cursor-pointer"
                aria-label="Delete section"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Columns */}
          <div
            className={`p-3 grid gap-3 ${
              sec.columns === 3
                ? 'grid-cols-1 lg:grid-cols-3'
                : sec.columns === 2
                  ? 'grid-cols-1 lg:grid-cols-2'
                  : 'grid-cols-1'
            }`}
          >
            {(sec.widgetColumns || []).map((colWidgets, colIdx) => (
              <div
                key={`${sec.id}-col-${colIdx}`}
                className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-1 border-b border-[#E4D9C8] pb-1.5">
                  <span className="font-semibold text-[11px] uppercase tracking-wider text-[#9A6F26]">
                    Column {colIdx + 1}
                  </span>
                  <select
                    value=""
                    onChange={(e) => {
                      const val = e.target.value as ElementorWidgetType;
                      if (val) addWidgetToCol(secIdx, colIdx, val);
                    }}
                    className="px-2 py-1 rounded border border-[#CDBEAA] bg-white text-[11px] font-semibold text-[#7A241D] cursor-pointer"
                  >
                    <option value="">+ Add Widget...</option>
                    {WIDGET_TYPES.map((wt) => (
                      <option key={wt.type} value={wt.type}>
                        {wt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {colWidgets.length === 0 && (
                  <p className="text-[11px] text-[#8C7E70] italic py-2">
                    Empty column — select a widget above.
                  </p>
                )}

                {colWidgets.map((w, wIdx) => (
                  <div key={w.id} className="p-2.5 rounded-lg bg-white border border-[#E4D9C8] space-y-2">
                    <div className="flex items-center justify-between gap-1.5 border-b border-[#F3ECE1] pb-1.5">
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <span className="uppercase text-[10px] font-bold text-[#7A241D] shrink-0">
                          {w.type.replace('_', ' ')}
                        </span>
                        <input
                          type="text"
                          value={w.blockName || ''}
                          onChange={(e) =>
                            updateWidget(secIdx, colIdx, wIdx, {blockName: e.target.value})
                          }
                          onMouseDown={(e) => e.stopPropagation()}
                          placeholder="Block name (ref)"
                          title="Edit widget block name for internal reference"
                          aria-label="Widget block reference name"
                          className="min-w-0 flex-1 px-1.5 py-0.5 text-[11px] font-medium text-[#1F1A16] bg-[#FAF7F2] focus:bg-white border border-[#E4D9C8] focus:border-[#7A241D] rounded"
                        />
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={wIdx === 0}
                          onClick={() => moveWidget(secIdx, colIdx, wIdx, wIdx - 1)}
                          className="p-1 rounded border border-[#E4D9C8] disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={wIdx === colWidgets.length - 1}
                          onClick={() => moveWidget(secIdx, colIdx, wIdx, wIdx + 1)}
                          className="p-1 rounded border border-[#E4D9C8] disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeWidget(secIdx, colIdx, wIdx)}
                          className="p-1 rounded border border-[#E4D9C8] text-[#7A241D] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {w.type === 'heading' && (
                      <div className="space-y-2">
                        <input
                          value={w.title || ''}
                          onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {title: e.target.value})}
                          placeholder="Heading Text"
                          className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                        <div className="grid grid-cols-4 gap-1.5">
                          <select
                            value={w.tag || 'h2'}
                            onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {tag: e.target.value as 'h1' | 'h2' | 'h3'})}
                            className="px-2 py-1 border border-[#E4D9C8] rounded"
                          >
                            <option value="h1">H1</option>
                            <option value="h2">H2</option>
                            <option value="h3">H3</option>
                          </select>
                          <select
                            value={w.align || 'left'}
                            onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {align: e.target.value as 'left' | 'center' | 'right'})}
                            className="px-2 py-1 border border-[#E4D9C8] rounded"
                          >
                            <option value="left">Left</option>
                            <option value="center">Center</option>
                            <option value="right">Right</option>
                          </select>
                          <input
                            type="number"
                            value={w.fontSizePx || 30}
                            onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {fontSizePx: Number(e.target.value) || 24})}
                            className="px-2 py-1 border border-[#E4D9C8] rounded"
                            title="Font Size (px)"
                          />
                          <input
                            type="color"
                            value={w.textColor || '#1F1A16'}
                            onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {textColor: e.target.value})}
                            className="w-full h-7 rounded border border-[#E4D9C8]"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <SacredIconPicker
                            label="Left Icon"
                            value={w.iconKey || 'none'}
                            onChange={(k) => updateWidget(secIdx, colIdx, wIdx, {iconKey: k})}
                          />
                          <SacredIconPicker
                            label="Right Icon"
                            value={w.rightIconKey || 'none'}
                            onChange={(k) => updateWidget(secIdx, colIdx, wIdx, {rightIconKey: k})}
                          />
                        </div>
                      </div>
                    )}

                    {w.type === 'text' && (
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          value={w.text || ''}
                          onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {text: e.target.value})}
                          placeholder="Paragraph copy or [video url=... autoplay=true] shortcode..."
                          className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                        <div className="grid grid-cols-3 gap-1.5">
                          <select
                            value={w.align || 'left'}
                            onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {align: e.target.value as 'left' | 'center' | 'right'})}
                            className="px-2 py-1 border border-[#E4D9C8] rounded"
                          >
                            <option value="left">Left</option>
                            <option value="center">Center</option>
                            <option value="right">Right</option>
                          </select>
                          <input
                            type="number"
                            value={w.fontSizePx || 15}
                            onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {fontSizePx: Number(e.target.value) || 15})}
                            className="px-2 py-1 border border-[#E4D9C8] rounded"
                            title="Font Size px"
                          />
                          <input
                            type="color"
                            value={w.textColor || '#4A3F35'}
                            onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {textColor: e.target.value})}
                            className="w-full h-7 rounded border border-[#E4D9C8]"
                          />
                        </div>
                        <SacredIconPicker
                          label="Accent Icon (Tarot, Om, Angel, Palm, Yoga, Festival...)"
                          value={w.iconKey || 'none'}
                          onChange={(k) => updateWidget(secIdx, colIdx, wIdx, {iconKey: k})}
                        />
                      </div>
                    )}

                    {w.type === 'image' && (
                      <div className="space-y-2">
                        <div className="flex gap-1.5">
                          <input
                            value={w.imageUrl || ''}
                            onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {imageUrl: e.target.value})}
                            placeholder="Image URL"
                            className="flex-1 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                          />
                          {uploadMedia && (
                            <label className="px-2.5 py-1.5 bg-[#F3ECE1] border border-[#CDBEAA] rounded font-semibold cursor-pointer">
                              Upload
                              <input
                                type="file"
                                accept="image/*"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const url = await uploadMedia(file);
                                  if (url) updateWidget(secIdx, colIdx, wIdx, {imageUrl: url});
                                }}
                                className="sr-only"
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    )}

                    {w.type === 'video' && (
                      <div className="space-y-2">
                        <input
                          value={w.title || ''}
                          onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {title: e.target.value})}
                          placeholder="Video Title"
                          className="w-full px-2.5 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                        <div className="flex gap-1.5">
                          <input
                            value={w.videoUrl || ''}
                            onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {videoUrl: e.target.value})}
                            placeholder="YouTube, Vimeo, or MP4 URL"
                            className="flex-1 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                          />
                          {uploadMedia && (
                            <label className="px-2.5 py-1.5 bg-[#F3ECE1] border border-[#CDBEAA] rounded font-semibold cursor-pointer">
                              MP4
                              <input
                                type="file"
                                accept="video/mp4,video/webm"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const url = await uploadMedia(file);
                                  if (url) updateWidget(secIdx, colIdx, wIdx, {videoUrl: url});
                                }}
                                className="sr-only"
                              />
                            </label>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-3 pt-1">
                          <label className="inline-flex items-center gap-1 cursor-pointer">
                            <input type="checkbox" checked={Boolean(w.videoAutoplay)} onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {videoAutoplay: e.target.checked})} className="accent-[#7A241D]" />
                            <span>Autoplay</span>
                          </label>
                          <label className="inline-flex items-center gap-1 cursor-pointer">
                            <input type="checkbox" checked={w.videoControls !== false} onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {videoControls: e.target.checked})} className="accent-[#7A241D]" />
                            <span>Controls</span>
                          </label>
                          <label className="inline-flex items-center gap-1 cursor-pointer">
                            <input type="checkbox" checked={Boolean(w.videoMuted)} onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {videoMuted: e.target.checked})} className="accent-[#7A241D]" />
                            <span>Muted</span>
                          </label>
                          <label className="inline-flex items-center gap-1 cursor-pointer">
                            <input type="checkbox" checked={Boolean(w.videoLoop)} onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {videoLoop: e.target.checked})} className="accent-[#7A241D]" />
                            <span>Loop</span>
                          </label>
                        </div>
                      </div>
                    )}

                    {w.type === 'button' && (
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            value={w.buttonLabel || ''}
                            onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {buttonLabel: e.target.value})}
                            placeholder="Button Label"
                            className="px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                          />
                          <select
                            value={w.buttonCategorySlug || 'all'}
                            onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {buttonCategorySlug: e.target.value})}
                            className="px-2 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                          >
                            <option value="all">Category: All</option>
                            {categories.map((c) => (
                              <option key={c.id} value={c.slug}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <input
                            type="color"
                            value={w.bgColor || '#7A241D'}
                            onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {bgColor: e.target.value})}
                            className="w-full h-7 rounded border border-[#E4D9C8]"
                            title="Button Color"
                          />
                          <input
                            type="color"
                            value={w.textColor || '#FAF7F2'}
                            onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {textColor: e.target.value})}
                            className="w-full h-7 rounded border border-[#E4D9C8]"
                            title="Text Color"
                          />
                          <select
                            value={w.align || 'left'}
                            onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {align: e.target.value as 'left' | 'center' | 'right'})}
                            className="px-2 py-1 border border-[#E4D9C8] rounded"
                          >
                            <option value="left">Left</option>
                            <option value="center">Center</option>
                            <option value="right">Right</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <SacredIconPicker
                            label="Button Left Icon"
                            value={w.iconKey || 'none'}
                            onChange={(k) => updateWidget(secIdx, colIdx, wIdx, {iconKey: k})}
                          />
                          <SacredIconPicker
                            label="Button Right Icon"
                            value={w.rightIconKey || 'none'}
                            onChange={(k) => updateWidget(secIdx, colIdx, wIdx, {rightIconKey: k})}
                          />
                        </div>
                      </div>
                    )}

                    {w.type === 'product_grid' && (
                      <div className="grid grid-cols-3 gap-1.5">
                        <input
                          value={w.title || ''}
                          onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {title: e.target.value})}
                          placeholder="Grid Heading"
                          className="px-2 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                        <select
                          value={w.categorySlug || 'all'}
                          onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {categorySlug: e.target.value})}
                          className="px-2 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        >
                          <option value="all">All Products</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.slug}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={w.maxProducts || 3}
                          onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {maxProducts: Number(e.target.value) || 3})}
                          className="px-2 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                          title="Max Items"
                        />
                      </div>
                    )}

                    {w.type === 'feature_list' && (
                      <div className="space-y-2">
                        <input
                          value={w.title || ''}
                          onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {title: e.target.value})}
                          placeholder="Feature Box Title"
                          className="w-full px-2.5 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                        <textarea
                          rows={3}
                          value={w.text || ''}
                          onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {text: e.target.value})}
                          placeholder="One bullet per line..."
                          className="w-full px-2.5 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                        <SacredIconPicker
                          label="Bullet Icon"
                          value={w.iconKey || 'sparkles'}
                          onChange={(k) => updateWidget(secIdx, colIdx, wIdx, {iconKey: k})}
                        />
                      </div>
                    )}

                    {w.type === 'shortcode' && (
                      <textarea
                        rows={2}
                        value={w.shortcodeText || ''}
                        onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {shortcodeText: e.target.value})}
                        placeholder='[video url="https://..." autoplay="false" controls="true"]'
                        className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular"
                      />
                    )}

                    {w.type === 'spacer' && (
                      <div className="flex items-center gap-2">
                        <span>Spacer Height (px):</span>
                        <input
                          type="number"
                          min={8}
                          max={160}
                          value={w.heightPx || 32}
                          onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {heightPx: Number(e.target.value) || 24})}
                          className="w-20 px-2 py-1 border border-[#E4D9C8] rounded"
                        />
                      </div>
                    )}

                    {w.type === 'divider' && (
                      <div className="flex items-center gap-2">
                        <span>Divider Color:</span>
                        <input
                          type="color"
                          value={w.bgColor || '#E4D9C8'}
                          onChange={(e) => updateWidget(secIdx, colIdx, wIdx, {bgColor: e.target.value})}
                          className="w-8 h-6 rounded border border-[#E4D9C8]"
                        />
                      </div>
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => addWidgetToCol(secIdx, colIdx, 'text')}
                  className="w-full py-1.5 border border-dashed border-[#CDBEAA] rounded text-[11px] font-semibold text-[#6B5E52] hover:text-[#7A241D] hover:border-[#7A241D] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Quick Add Text Block</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
