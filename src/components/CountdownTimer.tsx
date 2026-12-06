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
    // If an admin toggled ON without setting a future date, roll forward smoothly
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
      <div className="mb-3 px-2.5 py-2 rounded-md bg-[#FFF8EC] border border-[#DFC48C] flex flex-col gap-1 text-[11px] w-full text-left">
        <div className="flex items-start gap-1.5 font-semibold text-[#7A241D] leading-snug break-words">
          <Clock className="w-3 h-3 shrink-0 mt-0.5" />
          <span className="break-words">{label || 'Offer Ends In'}</span>
        </div>
        <div className="flex items-center justify-between gap-1 pt-0.5 border-t border-[#E4D9C8]/70">
          <span className="text-[10px] uppercase tracking-wider text-[#9A6F26] font-semibold">
            Time Left
          </span>
          <span className="font-mono-tabular font-bold text-[#1F1A16] whitespace-nowrap shrink-0">
            {remaining.days > 0 ? `${remaining.days}d ` : ''}
            {pad(remaining.hours)}h : {pad(remaining.minutes)}m : {pad(remaining.seconds)}s
          </span>
        </div>
      </div>
    );
  }

  if (variant === 'banner') {
    return (
      <div className="bg-gradient-to-r from-[#2B1D16] via-[#4D1E18] to-[#2B1D16] text-[#FAF7F2] border-b border-[#B58938]/40">
        <div className="w-full px-0 min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto min-[1501px]:px-8 py-2.5 flex flex-wrap items-center justify-center sm:justify-between gap-3">
          <div className="inline-flex items-start gap-2 text-xs font-semibold tracking-wide text-[#F2D89B] leading-snug break-words">
            <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#E8C67A]" />
            <span>{label || 'Sacred Collection Offer Ends In'}</span>
          </div>
          <div className="flex items-center gap-1.5 font-mono-tabular text-xs font-bold shrink-0">
            <span className="px-2 py-0.5 rounded bg-[#FAF7F2]/10 border border-[#E8C67A]/35 text-white">
              {pad(remaining.days)}d
            </span>
            <span className="text-[#E8C67A]">:</span>
            <span className="px-2 py-0.5 rounded bg-[#FAF7F2]/10 border border-[#E8C67A]/35 text-white">
              {pad(remaining.hours)}h
            </span>
            <span className="text-[#E8C67A]">:</span>
            <span className="px-2 py-0.5 rounded bg-[#FAF7F2]/10 border border-[#E8C67A]/35 text-white">
              {pad(remaining.minutes)}m
            </span>
            <span className="text-[#E8C67A]">:</span>
            <span className="px-2 py-0.5 rounded bg-[#B58938] text-[#1F1A16]">
              {pad(remaining.seconds)}s
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-2.5 px-3.5 py-2 rounded-lg border ${
        variant === 'detail'
          ? 'bg-[#FFF8EC] border-[#DFC48C] w-full justify-between'
          : 'bg-[#FFF8EC] border-[#DFC48C] max-w-full'
      }`}
    >
      <div className="inline-flex items-start gap-2 text-xs font-semibold text-[#7A241D] leading-snug break-words text-left">
        <Clock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>{label || 'Sacred Collection Countdown'}</span>
      </div>
      <div className="flex items-center gap-1.5 font-mono-tabular text-xs font-bold text-[#1F1A16] shrink-0">
        {remaining.days > 0 && (
          <span className="px-2 py-0.5 bg-white border border-[#E4D9C8] rounded">
            {remaining.days}d
          </span>
        )}
        <span className="px-2 py-0.5 bg-white border border-[#E4D9C8] rounded">
          {pad(remaining.hours)}h
        </span>
        <span className="text-[#9A6F26]">:</span>
        <span className="px-2 py-0.5 bg-white border border-[#E4D9C8] rounded">
          {pad(remaining.minutes)}m
        </span>
        <span className="text-[#9A6F26]">:</span>
        <span className="px-2 py-0.5 bg-white border border-[#E4D9C8] rounded text-[#7A241D]">
          {pad(remaining.seconds)}s
        </span>
      </div>
    </div>
  );
}
