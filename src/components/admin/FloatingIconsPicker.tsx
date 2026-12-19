import {Sparkles} from 'lucide-react';
import {
  DEFAULT_FLOATING_ICONS_CONFIG,
  FLOATING_ICON_CATALOG,
  FLOATING_ICON_COLOR_SWATCHES,
  type FloatingIconSize,
  type ProductFloatingIconsConfig,
} from '../../lib/floatingIcons.ts';

interface FloatingIconsPickerProps {
  value?: ProductFloatingIconsConfig;
  onChange: (next: ProductFloatingIconsConfig) => void;
}

export function FloatingIconsPicker({value, onChange}: FloatingIconsPickerProps) {
  const cfg: ProductFloatingIconsConfig = {
    ...DEFAULT_FLOATING_ICONS_CONFIG,
    ...(value || {}),
    iconIds: Array.isArray(value?.iconIds)
      ? value!.iconIds
      : DEFAULT_FLOATING_ICONS_CONFIG.iconIds,
  };

  const toggleIcon = (id: string) => {
    const exists = cfg.iconIds.includes(id);
    const nextIds = exists
      ? cfg.iconIds.filter((x) => x !== id)
      : [...cfg.iconIds, id].slice(0, 12);
    onChange({...cfg, iconIds: nextIds, enabled: true});
  };

  return (
    <div className="pt-3 border-t border-[#F3ECE1] space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-[#1F1A16] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#B58938]" />
            <span>1200×896 Margin Floating Icons</span>
          </p>
          <p className="text-[11px] text-[#6B5E52] leading-snug">
            Images auto-fit 1200×896 with zero crop and crisp auto-upscaling. Pick 1, 2, 3, 4+ icons to gently float in any empty width/height space.
          </p>
        </div>
        <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1F1A16] shrink-0 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.enabled}
            onChange={(e) => onChange({...cfg, enabled: e.target.checked})}
            className="w-4 h-4 accent-[#7A241D]"
          />
          <span>{cfg.enabled ? 'ON' : 'OFF'}</span>
        </label>
      </div>

      {/* Selected count & quick helpers */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-[#4A3F35]">
          Selected Icons: <strong className="text-[#7A241D]">{cfg.iconIds.length}</strong>
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onChange({
                ...cfg,
                enabled: true,
                iconIds: ['sparkles', 'star', 'flower2', 'gem'],
              })
            }
            className="px-2 py-0.5 rounded border border-[#E4D9C8] bg-[#FAF7F2] hover:border-[#7A241D] font-medium text-[#1F1A16] cursor-pointer"
          >
            Preset 4
          </button>
          <button
            type="button"
            onClick={() => onChange({...cfg, iconIds: []})}
            className="px-2 py-0.5 rounded border border-[#E4D9C8] bg-white hover:border-[#7A241D] font-medium text-[#6B5E52] cursor-pointer"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Multi-select icon grid */}
      <div className="grid grid-cols-6 gap-1.5 max-h-44 overflow-y-auto p-1 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg">
        {FLOATING_ICON_CATALOG.map(({id, label, Icon}) => {
          const active = cfg.iconIds.includes(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => toggleIcon(id)}
              title={label}
              style={
                active
                  ? {
                      borderColor: cfg.color || '#7A241D',
                      backgroundColor: '#FFFFFF',
                      color: cfg.color || '#7A241D',
                    }
                  : undefined
              }
              className={`aspect-square rounded-md border flex flex-col items-center justify-center gap-0.5 p-1 transition-all cursor-pointer ${
                active
                  ? 'ring-1 ring-[#7A241D]/30 shadow-xs'
                  : 'border-transparent bg-white/70 text-[#6B5E52] hover:border-[#CDBEAA] hover:text-[#1F1A16]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.7} />
              <span className="text-[8px] leading-none truncate w-full text-center font-medium">
                {label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Color picker + swatches */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label className="text-[11px] font-semibold text-[#4A3F35]">
            Icon Colour
          </label>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              value={cfg.color}
              onChange={(e) => onChange({...cfg, color: e.target.value})}
              className="w-6 h-6 rounded border border-[#D8CBB8] cursor-pointer bg-white p-0.5"
              aria-label="Pick floating icon color"
            />
            <input
              type="text"
              value={cfg.color}
              onChange={(e) => {
                const v = e.target.value.trim();
                onChange({...cfg, color: v});
              }}
              className="w-20 px-2 py-1 text-[11px] font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FLOATING_ICON_COLOR_SWATCHES.map((sw) => (
            <button
              key={sw.hex}
              type="button"
              title={sw.label}
              onClick={() => onChange({...cfg, color: sw.hex})}
              style={{backgroundColor: sw.hex}}
              className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                cfg.color.toLowerCase() === sw.hex.toLowerCase()
                  ? 'border-[#1F1A16] scale-110 ring-1 ring-offset-1 ring-[#1F1A16]'
                  : 'border-white shadow-xs hover:scale-110'
              }`}
              aria-label={sw.label}
            />
          ))}
        </div>
      </div>

      {/* Background Tint + Size + Opacity */}
      <div className="grid grid-cols-2 gap-2.5 text-[11px]">
        <div className="space-y-1">
          <label className="block font-semibold text-[#4A3F35]">Icon Size</label>
          <div className="flex rounded border border-[#E4D9C8] overflow-hidden bg-[#FAF7F2]">
            {(['sm', 'md', 'lg'] as FloatingIconSize[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onChange({...cfg, size: sz})}
                className={`flex-1 py-1 font-semibold uppercase cursor-pointer ${
                  (cfg.size || 'sm') === sz
                    ? 'bg-[#7A241D] text-white'
                    : 'text-[#6B5E52] hover:bg-[#F3ECE1]'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <label className="block font-semibold text-[#4A3F35]">
            Opacity ({Math.round((cfg.opacity ?? 0.38) * 100)}%)
          </label>
          <input
            type="range"
            min={10}
            max={85}
            step={5}
            value={Math.round((cfg.opacity ?? 0.38) * 100)}
            onChange={(e) =>
              onChange({...cfg, opacity: Math.max(0.08, Math.min(0.85, Number(e.target.value) / 100))})
            }
            className="w-full accent-[#7A241D] mt-1"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 text-[11px]">
        <label className="font-semibold text-[#4A3F35]">
          Frame Backdrop Tint (optional)
        </label>
        <div className="flex items-center gap-1.5">
          <input
            type="color"
            value={cfg.bgColor || '#FAF7F2'}
            onChange={(e) => onChange({...cfg, bgColor: e.target.value})}
            className="w-6 h-6 rounded border border-[#D8CBB8] cursor-pointer bg-white p-0.5"
            aria-label="Pick frame background tint color"
          />
          {cfg.bgColor && (
            <button
              type="button"
              onClick={() => onChange({...cfg, bgColor: ''})}
              className="px-1.5 py-0.5 text-[10px] rounded border border-[#E4D9C8] text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
