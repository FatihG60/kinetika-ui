import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarRange, ChevronLeft, ChevronRight } from 'lucide-react';

export interface DateRangeStripProps {
  /** Initial / active quick preset window in days (2 to 30) */
  presetDays?: number;
  /** Renders quick 7D / 14D / 30D preset buttons */
  showPresets?: boolean;
  /** Accent highlight color for active span bar, bounds, and presets */
  accentColor?: string;
  /** Total days shown across the horizontal date rail */
  totalDays?: number;
  /** Optional callback fired when the date range changes */
  onRangeChange?: (startDate: Date, endDate: Date, dayCount: number) => void;
  /** Optional outer container className */
  className?: string;
}

interface DayCellData {
  index: number;
  date: Date;
  weekday: string;
  dayNum: string;
  monthShort: string;
  isMonthStart: boolean;
}

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const QUICK_PRESETS = [7, 14, 30];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return `rgba(59, 130, 246, ${alpha})`;
}

function getReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function formatShortDate(date: Date): string {
  return `${MONTHS[date.getMonth()]} ${String(date.getDate()).padStart(2, '0')}`;
}

export const DateRangeStrip: React.FC<DateRangeStripProps> = ({
  presetDays = 7,
  showPresets = true,
  accentColor = '#3B82F6',
  totalDays = 30,
  onRangeChange,
  className = '',
}) => {
  const safeTotal = Math.max(7, Math.min(45, Math.round(Number.isFinite(totalDays) ? totalDays : 30)));
  const clampedPreset = Math.max(
    1,
    Math.min(safeTotal, Math.round(Number.isFinite(presetDays) ? presetDays : 7)),
  );

  const days = useMemo<DayCellData[]>(() => {
    const now = new Date();
    const endMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const list: DayCellData[] = [];
    for (let i = 0; i < safeTotal; i++) {
      const offset = safeTotal - 1 - i;
      const d = new Date(endMidnight);
      d.setDate(endMidnight.getDate() - offset);
      list.push({
        index: i,
        date: d,
        weekday: WEEKDAYS[d.getDay()],
        dayNum: String(d.getDate()).padStart(2, '0'),
        monthShort: MONTHS[d.getMonth()],
        isMonthStart: d.getDate() === 1 || i === 0,
      });
    }
    return list;
  }, [safeTotal]);

  const [range, setRange] = useState<[number, number]>(() => [
    Math.max(0, safeTotal - clampedPreset),
    safeTotal - 1,
  ]);
  const [anchorIdx, setAnchorIdx] = useState<number | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const railRef = useRef<HTMLDivElement | null>(null);
  const dayRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const spanBarRef = useRef<HTMLDivElement | null>(null);
  const rafIdRef = useRef<number>(0);
  const hasMeasuredRef = useRef<boolean>(false);
  const isReducedRef = useRef<boolean>(getReducedMotion());

  const springRef = useRef<{
    left: number;
    vLeft: number;
    tLeft: number;
    width: number;
    vWidth: number;
    tWidth: number;
  }>({
    left: 0,
    vLeft: 0,
    tLeft: 0,
    width: 44,
    vWidth: 0,
    tWidth: 44,
  });

  const applySpanDom = useCallback(() => {
    const bar = spanBarRef.current;
    if (!bar) return;
    const s = springRef.current;
    bar.style.transform = `translate3d(${s.left.toFixed(2)}px, 0, 0)`;
    bar.style.width = `${Math.max(0, s.width).toFixed(2)}px`;
  }, []);

  const ensureLoop = useCallback(() => {
    if (rafIdRef.current !== 0) return;
    let lastTime = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafIdRef.current = window.requestAnimationFrame(tick);
        return;
      }

      if (lastTime === 0) lastTime = now;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const s = springRef.current;
      if (isReducedRef.current) {
        s.left = s.tLeft;
        s.width = s.tWidth;
        s.vLeft = 0;
        s.vWidth = 0;
        applySpanDom();
        rafIdRef.current = 0;
        return;
      }

      if (!Number.isFinite(dt) || dt === 0) {
        rafIdRef.current = window.requestAnimationFrame(tick);
        return;
      }

      const subSteps = 2;
      const h = dt / subSteps;
      for (let i = 0; i < subSteps; i++) {
        s.vLeft += ((s.tLeft - s.left) * 340 - s.vLeft * 28) * h;
        s.left += s.vLeft * h;

        s.vWidth += ((s.tWidth - s.width) * 340 - s.vWidth * 28) * h;
        s.width += s.vWidth * h;
      }

      applySpanDom();

      const settled =
        Math.abs(s.tLeft - s.left) < 0.08 &&
        Math.abs(s.tWidth - s.width) < 0.08 &&
        Math.abs(s.vLeft) < 0.25 &&
        Math.abs(s.vWidth) < 0.25;

      if (settled) {
        s.left = s.tLeft;
        s.width = s.tWidth;
        s.vLeft = 0;
        s.vWidth = 0;
        applySpanDom();
        rafIdRef.current = 0;
        return;
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [applySpanDom]);

  const scrollIntoCenter = useCallback((startIdx: number, endIdx: number) => {
    const rail = railRef.current;
    const startBtn = dayRefs.current[startIdx];
    const endBtn = dayRefs.current[endIdx];
    if (!rail || !startBtn || !endBtn) return;

    const spanCenter = (startBtn.offsetLeft + endBtn.offsetLeft + endBtn.offsetWidth) / 2;
    const targetScroll = Math.max(0, spanCenter - rail.clientWidth / 2);
    rail.scrollTo({
      left: targetScroll,
      behavior: isReducedRef.current ? 'auto' : 'smooth',
    });
  }, []);

  const applyPresetSpan = useCallback(
    (numDays: number, notify: boolean) => {
      const span = Math.max(1, Math.min(safeTotal, numDays));
      const end = safeTotal - 1;
      const start = Math.max(0, end - span + 1);
      setAnchorIdx(null);
      setHoverIdx(null);
      setRange([start, end]);
      scrollIntoCenter(start, end);
      if (notify && days[start] && days[end]) {
        onRangeChange?.(days[start].date, days[end].date, end - start + 1);
      }
    },
    [safeTotal, days, onRangeChange, scrollIntoCenter],
  );

  // Sync range when presetDays control updates
  useEffect(() => {
    applyPresetSpan(clampedPreset, false);
  }, [clampedPreset, applyPresetSpan]);

  const measureSpanTarget = useCallback(
    (snap: boolean) => {
      const [startIdx, endIdx] = range;
      const startEl = dayRefs.current[startIdx];
      const endEl = dayRefs.current[endIdx];
      if (!startEl || !endEl) return;

      const s = springRef.current;
      s.tLeft = startEl.offsetLeft;
      s.tWidth = endEl.offsetLeft + endEl.offsetWidth - startEl.offsetLeft;

      if (snap || !hasMeasuredRef.current || isReducedRef.current) {
        hasMeasuredRef.current = true;
        s.left = s.tLeft;
        s.width = s.tWidth;
        s.vLeft = 0;
        s.vWidth = 0;
        applySpanDom();
      } else {
        ensureLoop();
      }
    },
    [range, applySpanDom, ensureLoop],
  );

  useEffect(() => {
    measureSpanTarget(false);
  }, [measureSpanTarget]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => measureSpanTarget(true));
    ro.observe(rail);
    return () => ro.disconnect();
  }, [measureSpanTarget]);

  useEffect(() => {
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (mql) {
      isReducedRef.current = mql.matches;
      const onChange = (e: MediaQueryListEvent) => {
        isReducedRef.current = e.matches;
        if (e.matches) measureSpanTarget(true);
      };
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    return undefined;
  }, [measureSpanTarget]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== 0) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
    };
  }, []);

  const handleDayClick = (idx: number) => {
    if (anchorIdx === null) {
      setAnchorIdx(idx);
      setRange([idx, idx]);
      return;
    }

    const start = Math.min(anchorIdx, idx);
    const end = Math.max(anchorIdx, idx);
    setAnchorIdx(null);
    setHoverIdx(null);
    setRange([start, end]);
    if (days[start] && days[end]) {
      onRangeChange?.(days[start].date, days[end].date, end - start + 1);
    }
  };

  const nudgeScroll = (dir: -1 | 1) => {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({
      left: dir * 180,
      behavior: isReducedRef.current ? 'auto' : 'smooth',
    });
  };

  const activeCount = range[1] - range[0] + 1;
  const startDay = days[range[0]];
  const endDay = days[range[1]];

  const previewMin =
    anchorIdx !== null && hoverIdx !== null ? Math.min(anchorIdx, hoverIdx) : null;
  const previewMax =
    anchorIdx !== null && hoverIdx !== null ? Math.max(anchorIdx, hoverIdx) : null;

  return (
    <div
      className={`w-full max-w-2xl rounded-xl border border-[#1E2230] bg-[#0F1117] p-4 sm:p-5 shadow-2xl select-none ${className}`}
    >
      {/* Top Bar: Selected Range Readout + Quick Presets */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]">
            <CalendarRange className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.5} />
          </span>
          <div>
            <div className="flex items-center gap-2 text-[12.5px] font-medium text-[#ECEEF2]">
              <span>
                {startDay && endDay
                  ? `${formatShortDate(startDay.date)} — ${formatShortDate(endDay.date)}`
                  : 'Select Window'}
              </span>
              <span
                style={{
                  borderColor: hexToRgba(accentColor, 0.45),
                  backgroundColor: hexToRgba(accentColor, 0.14),
                  color: accentColor,
                }}
                className="rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums"
              >
                {activeCount} {activeCount === 1 ? 'DAY' : 'DAYS'}
              </span>
            </div>
            <div className="font-mono text-[10px] text-[#636875]">
              {anchorIdx !== null
                ? 'Click an end date to complete range'
                : 'Click any start and end day across rail'}
            </div>
          </div>
        </div>

        {showPresets && (
          <div className="flex items-center gap-1 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-1">
            {QUICK_PRESETS.map((preset) => {
              const clampedP = Math.min(safeTotal, preset);
              const isPresetActive =
                anchorIdx === null &&
                activeCount === clampedP &&
                range[1] === safeTotal - 1;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => applyPresetSpan(clampedP, true)}
                  style={
                    isPresetActive
                      ? {
                          backgroundColor: hexToRgba(accentColor, 0.18),
                          borderColor: hexToRgba(accentColor, 0.55),
                          color: '#ECEEF2',
                        }
                      : undefined
                  }
                  className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                    isPresetActive
                      ? ''
                      : 'border-transparent text-[#9499A6] hover:bg-[#161922] hover:text-[#ECEEF2]'
                  }`}
                >
                  {preset}D
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Horizontal Scrollable Date Rail */}
      <div className="mt-4 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => nudgeScroll(-1)}
          aria-label="Scroll earlier days"
          className="flex h-16 w-7 shrink-0 items-center justify-center rounded-lg border border-[#1E2230] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#2A2F40] hover:text-[#ECEEF2] cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
        </button>

        <div
          ref={railRef}
          onMouseLeave={() => setHoverIdx(null)}
          className="flex-1 overflow-x-auto rounded-lg border border-[#1E2230] bg-[#0A0B0E]"
        >
          <div className="relative flex w-max min-w-full items-center gap-1.5 px-2 py-2">
            {/* Continuous Spring Highlighted Span Bar */}
            <div
              ref={spanBarRef}
              aria-hidden="true"
              style={{
                left: 0,
                top: '8px',
                bottom: '8px',
                backgroundColor: hexToRgba(accentColor, 0.16),
                borderColor: hexToRgba(accentColor, 0.55),
                boxShadow: `0 0 18px -4px ${hexToRgba(accentColor, 0.32)}`,
              }}
              className="pointer-events-none absolute rounded-md border"
            />

            {days.map((day) => {
              const isStart = day.index === range[0];
              const isEnd = day.index === range[1];
              const inRange = day.index >= range[0] && day.index <= range[1];
              const inPreview =
                previewMin !== null &&
                previewMax !== null &&
                day.index >= previewMin &&
                day.index <= previewMax;

              return (
                <button
                  key={day.index}
                  ref={(el) => {
                    dayRefs.current[day.index] = el;
                  }}
                  type="button"
                  onClick={() => handleDayClick(day.index)}
                  onMouseEnter={() => {
                    if (anchorIdx !== null) setHoverIdx(day.index);
                  }}
                  aria-pressed={inRange}
                  aria-label={`${day.monthShort} ${day.dayNum} (${day.weekday})`}
                  style={
                    isStart || isEnd
                      ? {
                          backgroundColor: accentColor,
                          borderColor: 'rgba(255,255,255,0.22)',
                        }
                      : inPreview
                        ? {
                            borderColor: hexToRgba(accentColor, 0.45),
                            backgroundColor: hexToRgba(accentColor, 0.08),
                          }
                        : undefined
                  }
                  className={`relative z-10 flex h-14 w-[44px] shrink-0 flex-col items-center justify-center rounded-md border transition-colors duration-150 cursor-pointer ${
                    isStart || isEnd
                      ? 'text-white shadow-md'
                      : inRange
                        ? 'border-transparent text-[#ECEEF2]'
                        : 'border-transparent text-[#9499A6] hover:bg-[#161922] hover:text-[#ECEEF2]'
                  }`}
                >
                  <span
                    className={`font-mono text-[8.5px] tracking-wider ${
                      isStart || isEnd
                        ? 'text-white/85'
                        : day.isMonthStart
                          ? 'text-[#60A5FA]'
                          : 'text-[#636875]'
                    }`}
                  >
                    {day.isMonthStart ? day.monthShort.toUpperCase() : day.weekday}
                  </span>
                  <span className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums">
                    {day.dayNum}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => nudgeScroll(1)}
          aria-label="Scroll later days"
          className="flex h-16 w-7 shrink-0 items-center justify-center rounded-lg border border-[#1E2230] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#2A2F40] hover:text-[#ECEEF2] cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
};
