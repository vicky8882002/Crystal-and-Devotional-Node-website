import {Clock, Sparkles} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';

interface CountdownTimerProps {
  enabled?: boolean;
  endsAt?: string;
  label?: string;
  variant?: 'card' | 'showcase' | 'detail' | 'banner';
}

interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function resolveTargetMs(endsAt: string | undefined, defaultEndMs: number): number {
  if (!endsAt || !endsAt.trim()) return defaultEndMs;
  const parsed = new Date(endsAt).getTime();
  if (!Number.isFinite(parsed) || parsed <= Date.now()) {
    return !endsAt.trim() ? defaultEndMs : parsed;
  }
  return parsed;
}

function computeRemaining(targetMs: number): TimeParts | null {
  if (!Number.isFinite(targetMs)) return null;
  const diff = targetMs - Date.now();
  if (diff <= 0) return null;
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return {days, hours, minutes, seconds};
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function CountdownTimer({
  enabled,
  endsAt,
  label = 'Sacred Offer Ends In',
  variant = 'card',
}: CountdownTimerProps) {
  const defaultEndMs = useMemo(() => Date.now() + 3 * 24 * 60 * 60 * 1000, []);
  const targetMs = useMemo(() => resolveTargetMs(endsAt, defaultEndMs), [endsAt, defaultEndMs]);

  const [remaining, setRemaining] = useState<TimeParts | null>(() =>
    enabled ? computeRemaining(targetMs) : null,
  );

  useEffect(() => {
    if (!enabled) {
      setRemaining(null);
      return;
    }
    setRemaining(computeRemaining(targetMs));
    const timer = window.setInterval(() => {
      setRemaining(computeRemaining(targetMs));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [enabled, targetMs]);

  if (!enabled || !remaining) return null;

  if (variant === 'card') {
    return (
      <div className="mb-3 px-2.5 py-2 rounded-md bg-[#FFF8EC] border border-[#DFC48C] flex flex-col gap-1.5 text-[11px] w-full max-w-full overflow-hidden text-left box-border">
        <div className="flex items-start gap-1.5 font-semibold text-[#7A241D] leading-snug break-words min-w-0">
          <Clock className="w-3 h-3 shrink-0 mt-0.5" />
          <span className="break-words min-w-0">{label || 'Offer Ends In'}</span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-[#E4D9C8]/70 w-full">
          <span className="text-[10px] uppercase tracking-wider text-[#9A6F26] font-semibold">
            Time Left
          </span>
          <div className="flex flex-wrap items-center gap-1 font-mono-tabular font-bold text-[#1F1A16] text-[10px] sm:text-[11px]">
            {remaining.days > 0 && (
              <span className="px-1.5 py-0.5 bg-white border border-[#E4D9C8] rounded">
                {remaining.days}d
              </span>
            )}
            <span className="px-1.5 py-0.5 bg-white border border-[#E4D9C8] rounded">
              {pad(remaining.hours)}h
            </span>
            <span className="px-1.5 py-0.5 bg-white border border-[#E4D9C8] rounded">
              {pad(remaining.minutes)}m
            </span>
            <span className="px-1.5 py-0.5 bg-white border border-[#E4D9C8] rounded text-[#7A241D]">
              {pad(remaining.seconds)}s
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'banner') {
    return (
      <div className="bg-gradient-to-r from-[#2B1D16] via-[#4D1E18] to-[#2B1D16] text-[#FAF7F2] border-b border-[#B58938]/40 w-full overflow-hidden">
        <div className="w-full px-3.5 sm:px-5 md:px-4 min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto min-[1501px]:px-8 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 text-center sm:text-left">
          <div className="inline-flex items-center justify-center sm:justify-start gap-1.5 text-xs font-semibold tracking-wide text-[#F2D89B] leading-snug break-words max-w-full">
            <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#E8C67A]" />
            <span className="break-words">{label || 'Sacred Collection Offer Ends In'}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5 font-mono-tabular text-[11px] sm:text-xs font-bold max-w-full">
            <span className="px-1.5 sm:px-2 py-0.5 rounded bg-[#FAF7F2]/10 border border-[#E8C67A]/35 text-white">
              {pad(remaining.days)}d
            </span>
            <span className="text-[#E8C67A]">:</span>
            <span className="px-1.5 sm:px-2 py-0.5 rounded bg-[#FAF7F2]/10 border border-[#E8C67A]/35 text-white">
              {pad(remaining.hours)}h
            </span>
            <span className="text-[#E8C67A]">:</span>
            <span className="px-1.5 sm:px-2 py-0.5 rounded bg-[#FAF7F2]/10 border border-[#E8C67A]/35 text-white">
              {pad(remaining.minutes)}m
            </span>
            <span className="text-[#E8C67A]">:</span>
            <span className="px-1.5 sm:px-2 py-0.5 rounded bg-[#B58938] text-[#1F1A16]">
              {pad(remaining.seconds)}s
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-wrap items-center gap-2 px-3 py-2 rounded-lg border max-w-full overflow-hidden box-border ${
        variant === 'detail'
          ? 'bg-[#FFF8EC] border-[#DFC48C] w-full justify-center sm:justify-between'
          : 'bg-[#FFF8EC] border-[#DFC48C] w-full sm:w-auto justify-center sm:justify-between'
      }`}
    >
      <div className="inline-flex items-center justify-center sm:justify-start gap-1.5 text-xs font-semibold text-[#7A241D] leading-snug break-words text-center sm:text-left max-w-full">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span className="break-words">{label || 'Sacred Collection Countdown'}</span>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-1 font-mono-tabular text-[11px] sm:text-xs font-bold text-[#1F1A16] max-w-full">
        {remaining.days > 0 && (
          <span className="px-1.5 sm:px-2 py-0.5 bg-white border border-[#E4D9C8] rounded">
            {remaining.days}d
          </span>
        )}
        <span className="px-1.5 sm:px-2 py-0.5 bg-white border border-[#E4D9C8] rounded">
          {pad(remaining.hours)}h
        </span>
        <span className="text-[#9A6F26]">:</span>
        <span className="px-1.5 sm:px-2 py-0.5 bg-white border border-[#E4D9C8] rounded">
          {pad(remaining.minutes)}m
        </span>
        <span className="text-[#9A6F26]">:</span>
        <span className="px-1.5 sm:px-2 py-0.5 bg-white border border-[#E4D9C8] rounded text-[#7A241D]">
          {pad(remaining.seconds)}s
        </span>
      </div>
    </div>
  );
}
