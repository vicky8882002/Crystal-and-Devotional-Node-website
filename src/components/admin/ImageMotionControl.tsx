import {useState} from 'react';
import {Orbit, RotateCcw, Sliders} from 'lucide-react';
import {
  DEFAULT_IMAGE_MOTION,
  MOTION_EFFECT_OPTIONS,
  type AutoRotateDirection,
  type ImageMotionConfig,
  type Media360Mode,
  type MediaMotionEffect,
} from '../../lib/imageMotion.ts';
import {SmartMotionMedia} from '../SmartMotionMedia.tsx';

interface ImageMotionControlProps {
  imageUrl: string;
  value?: ImageMotionConfig;
  onChange: (next: ImageMotionConfig) => void;
  /** Optional server-side 360 conversion handler (used in Media Library with sharp backend). */
  onConvert360Server?: (mode: Media360Mode) => Promise<void>;
  /** Optional server-side restore-to-normal handler (used in Media Library). */
  onRestoreNormalServer?: () => Promise<void>;
  converting?: boolean;
  label?: string;
  compact?: boolean;
  defaultOpen?: boolean;
}

export function ImageMotionControl({
  imageUrl,
  value,
  onChange,
  onConvert360Server,
  onRestoreNormalServer,
  converting = false,
  label = '360° & Image Motion Effects',
  compact = false,
  defaultOpen = false,
}: ImageMotionControlProps) {
  const [open, setOpen] = useState(defaultOpen);
  const current: ImageMotionConfig = {...DEFAULT_IMAGE_MOTION, ...(value || {})};
  const is360 = Boolean(current.is360);
  const hasCustom =
    is360 ||
    (current.motionEffect && current.motionEffect !== 'none') ||
    (current.autoRotateDirection && current.autoRotateDirection !== 'none');

  const patch = (next: Partial<ImageMotionConfig>) => {
    onChange({...current, ...next});
  };

  const handleToggle360 = async () => {
    if (is360) {
      if (onRestoreNormalServer) {
        await onRestoreNormalServer();
        return;
      }
      patch({
        is360: false,
        converted360Url: undefined,
        autoRotateDirection: 'none',
      });
    } else {
      const mode = current.media360Mode || 'cylindrical';
      if (onConvert360Server) {
        await onConvert360Server(mode);
        return;
      }
      patch({
        is360: true,
        originalImageUrl: current.originalImageUrl || imageUrl,
        media360Mode: mode,
        autoRotateDirection:
          current.autoRotateDirection && current.autoRotateDirection !== 'none'
            ? current.autoRotateDirection
            : 'left-to-right',
      });
    }
  };

  return (
    <div className="border border-[#E4D9C8] rounded-lg bg-[#FAF7F2]/80 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-[#F3ECE1]/60 transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#3B3027] min-w-0">
          {is360 ? (
            <Orbit className="w-3.5 h-3.5 text-[#7A241D] shrink-0" />
          ) : (
            <Sliders className="w-3.5 h-3.5 text-[#6B5E52] shrink-0" />
          )}
          <span className="truncate">{label}</span>
          {hasCustom && (
            <span className="text-[10px] font-medium text-[#7A241D] shrink-0">
              {is360 ? '360° Active' : current.motionEffect?.replace(/-/g, ' ')}
            </span>
          )}
        </span>
        <span className="text-[11px] font-medium text-[#6B5E52] shrink-0">
          {open ? 'Hide' : 'Customize'}
        </span>
      </button>

      {open && (
        <div className={`border-t border-[#E4D9C8] bg-white ${compact ? 'p-3 space-y-3' : 'p-4 space-y-3.5'}`}>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={converting || !imageUrl}
              onClick={() => void handleToggle360()}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                is360
                  ? 'bg-white border border-[#CDBEAA] text-[#3B3027] hover:bg-[#F5EFE6]'
                  : 'bg-[#7A241D] text-white hover:bg-[#5E1A15]'
              }`}
            >
              {is360 ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{converting ? 'Restoring…' : 'Restore to Normal Image'}</span>
                </>
              ) : (
                <>
                  <Orbit className="w-3.5 h-3.5" />
                  <span>{converting ? 'Converting…' : 'Convert to 360° Image'}</span>
                </>
              )}
            </button>

            {is360 && (
              <select
                value={current.media360Mode || 'cylindrical'}
                onChange={(e) => patch({media360Mode: e.target.value as Media360Mode})}
                className="px-2.5 py-1.5 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
              >
                <option value="cylindrical">360° Cylindrical Panorama</option>
                <option value="equirectangular">360° Equirectangular Wrap</option>
                <option value="turntable">360° 3D Turntable Spin</option>
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                Motion / Hover Effect
              </label>
              <select
                value={current.motionEffect || 'none'}
                onChange={(e) => patch({motionEffect: e.target.value as MediaMotionEffect})}
                className="w-full px-2.5 py-1.5 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
              >
                {MOTION_EFFECT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                360° Auto-Rotate Direction
              </label>
              <select
                value={current.autoRotateDirection || 'none'}
                onChange={(e) =>
                  patch({
                    autoRotateDirection: e.target.value as AutoRotateDirection,
                    is360: e.target.value !== 'none' ? true : current.is360,
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs border border-[#DCD2C1] rounded-md bg-[#FAF7F2]"
              >
                <option value="none">Manual Drag Only / Off</option>
                <option value="left-to-right">Auto Rotate Left → Right</option>
                <option value="right-to-left">Auto Rotate Right → Left</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div>
              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                360° Rotation Speed:{' '}
                <span className="tabular-nums font-normal text-[#6B5E52]">
                  {current.autoRotateSpeedSec || 18}s
                </span>
              </label>
              <input
                type="range"
                min={4}
                max={45}
                step={1}
                value={current.autoRotateSpeedSec || 18}
                onChange={(e) => patch({autoRotateSpeedSec: Number(e.target.value)})}
                className="w-full accent-[#7A241D]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                Effect Loop Speed:{' '}
                <span className="tabular-nums font-normal text-[#6B5E52]">
                  {current.motionSpeedSec || 8}s
                </span>
              </label>
              <input
                type="range"
                min={1}
                max={30}
                step={0.5}
                value={current.motionSpeedSec || 8}
                onChange={(e) => patch({motionSpeedSec: Number(e.target.value)})}
                className="w-full accent-[#7A241D]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#4A3F35]">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(current.motionOnHoverOnly)}
                onChange={(e) => patch({motionOnHoverOnly: e.target.checked})}
                className="accent-[#7A241D]"
              />
              <span>Animate on Hover Only</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={current.motionPauseOnHover !== false}
                onChange={(e) => patch({motionPauseOnHover: e.target.checked})}
                className="accent-[#7A241D]"
              />
              <span>Pause on Hover</span>
            </label>
          </div>

          {imageUrl && (
            <div className="pt-2 border-t border-[#EFE8DC]">
              <p className="text-[10px] font-semibold text-[#6B5E52] mb-1.5">
                Live Preview {is360 ? '— drag left/right to test 360° spin' : ''}
              </p>
              <div className="w-full h-36 rounded-lg overflow-hidden border border-[#E4D9C8] bg-[#F5EFE6]">
                <SmartMotionMedia
                  src={current.converted360Url || imageUrl}
                  alt="Motion preview"
                  motion={current}
                  className="w-full h-full"
                  imgClassName="object-contain"
                  compactControls
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
