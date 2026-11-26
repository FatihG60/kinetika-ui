import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';

export interface SegmentedSliderProps {
  /** Minimum track bound */
  min?: number;
  /** Maximum track bound */
  max?: number;
  /** Snap detent step increment */
  step?: number;
  /** Enables dual low/high range thumbs */
  dualRange?: boolean;
  /** Renders precision detent tick marks along the track */
  showTicks?: boolean;
  /** Accent highlight color for active fill, thumb ring, and badge */
  accentColor?: string;
  /** Descriptive header label */
  label?: string;
  /** Value unit suffix */
  unit?: string;
  /** Initial single-thumb value */
  defaultValue?: number;
  /** Initial dual-thumb range tuple */
  defaultRange?: [number, number];
  /** Optional callback fired when committed value changes */
  onChange?: (value: number | [number, number]) => void;
  /** Optional outer container className */
  className?: string;
}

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

function getDecimals(step: number): number {
  const s = String(step);
  const idx = s.indexOf('.');
  return idx === -1 ? 0 : Math.min(4, s.length - idx - 1);
}

function roundToPrecision(val: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export const SegmentedSlider: React.FC<SegmentedSliderProps> = ({
  min = 0,
  max = 100,
  step = 10,
  dualRange = false,
  showTicks = true,
  accentColor = '#3B82F6',
  label = 'Gain Threshold',
  unit = '%',
  defaultValue,
  defaultRange,
  onChange,
  className = '',
}) => {
  const safeStep = Number.isFinite(step) && step > 0 ? step : 10;
  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) && max > safeMin ? max : safeMin + safeStep * 10;
  const decimals = useMemo(() => getDecimals(safeStep), [safeStep]);

  const snapValue = useCallback(
    (val: number) => {
      const clamped = Math.max(safeMin, Math.min(safeMax, val));
      const steps = Math.round((clamped - safeMin) / safeStep);
      const snapped = safeMin + steps * safeStep;
      return Math.max(safeMin, Math.min(safeMax, roundToPrecision(snapped, decimals)));
    },
    [safeMin, safeMax, safeStep, decimals],
  );

  const [singleVal, setSingleVal] = useState<number>(() =>
    snapValue(defaultValue ?? safeMin + (safeMax - safeMin) * 0.6),
  );
  const [rangeVal, setRangeVal] = useState<[number, number]>(() => {
    const lo = snapValue(defaultRange?.[0] ?? safeMin + (safeMax - safeMin) * 0.25);
    const hi = snapValue(defaultRange?.[1] ?? safeMin + (safeMax - safeMin) * 0.75);
    return lo <= hi ? [lo, hi] : [hi, lo];
  });

  const [activeThumb, setActiveThumb] = useState<'low' | 'high' | null>(null);
  const [hoveredThumb, setHoveredThumb] = useState<'low' | 'high' | null>(null);
  const [focusedThumb, setFocusedThumb] = useState<'low' | 'high' | null>(null);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);
  const lowThumbRef = useRef<HTMLDivElement | null>(null);
  const highThumbRef = useRef<HTMLDivElement | null>(null);
  const lowBadgeRef = useRef<HTMLDivElement | null>(null);
  const highBadgeRef = useRef<HTMLDivElement | null>(null);

  const rafIdRef = useRef<number>(0);
  const trackWidthRef = useRef<number>(360);
  const isReducedRef = useRef<boolean>(getReducedMotion());
  const draggingThumbRef = useRef<'low' | 'high' | null>(null);
  const pointerIdRef = useRef<number | null>(null);

  const toNorm = useCallback(
    (val: number) => {
      const span = safeMax - safeMin;
      if (span <= 0) return 0;
      return Math.max(0, Math.min(1, (val - safeMin) / span));
    },
    [safeMin, safeMax],
  );

  // Clamp state smoothly if min/max/step change dynamically from controls
  useEffect(() => {
    setSingleVal((prev) => snapValue(prev));
    setRangeVal(([lo, hi]) => {
      const nextLo = snapValue(lo);
      const nextHi = snapValue(hi);
      return nextLo <= nextHi ? [nextLo, nextHi] : [nextHi, nextLo];
    });
  }, [snapValue]);

  const springRef = useRef<{
    low: number;
    vLow: number;
    tLow: number;
    high: number;
    vHigh: number;
    tHigh: number;
    pulseLow: number;
    vPulseLow: number;
    pulseHigh: number;
    vPulseHigh: number;
  }>({
    low: dualRange ? toNorm(rangeVal[0]) : 0,
    vLow: 0,
    tLow: dualRange ? toNorm(rangeVal[0]) : 0,
    high: dualRange ? toNorm(rangeVal[1]) : toNorm(singleVal),
    vHigh: 0,
    tHigh: dualRange ? toNorm(rangeVal[1]) : toNorm(singleVal),
    pulseLow: 1,
    vPulseLow: 0,
    pulseHigh: 1,
    vPulseHigh: 0,
  });

  const dualRangeRef = useRef<boolean>(dualRange);
  dualRangeRef.current = dualRange;
  const singleValRef = useRef<number>(singleVal);
  singleValRef.current = singleVal;
  const rangeValRef = useRef<[number, number]>(rangeVal);
  rangeValRef.current = rangeVal;

  const applyDom = useCallback(() => {
    const s = springRef.current;
    const isDual = dualRangeRef.current;

    const lowPct = Math.max(0, Math.min(100, s.low * 100));
    const highPct = Math.max(0, Math.min(100, s.high * 100));

    if (fillRef.current) {
      if (isDual) {
        const left = Math.min(lowPct, highPct);
        const width = Math.max(0, Math.abs(highPct - lowPct));
        fillRef.current.style.left = `${left.toFixed(3)}%`;
        fillRef.current.style.width = `${width.toFixed(3)}%`;
      } else {
        fillRef.current.style.left = '0%';
        fillRef.current.style.width = `${highPct.toFixed(3)}%`;
      }
    }

    if (lowThumbRef.current && isDual) {
      lowThumbRef.current.style.left = `${lowPct.toFixed(3)}%`;
    }
    if (highThumbRef.current) {
      highThumbRef.current.style.left = `${highPct.toFixed(3)}%`;
    }

    if (lowBadgeRef.current && isDual) {
      const tilt = Math.max(-9, Math.min(9, s.vLow * 3.8));
      lowBadgeRef.current.style.transform = `translate3d(-50%, 0, 0) scale(${s.pulseLow.toFixed(3)}) rotate(${tilt.toFixed(2)}deg)`;
    }
    if (highBadgeRef.current) {
      const tilt = Math.max(-9, Math.min(9, s.vHigh * 3.8));
      highBadgeRef.current.style.transform = `translate3d(-50%, 0, 0) scale(${s.pulseHigh.toFixed(3)}) rotate(${tilt.toFixed(2)}deg)`;
    }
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
        s.low = s.tLow;
        s.high = s.tHigh;
        s.vLow = 0;
        s.vHigh = 0;
        s.pulseLow = 1;
        s.pulseHigh = 1;
        s.vPulseLow = 0;
        s.vPulseHigh = 0;
        applyDom();
        rafIdRef.current = 0;
        return;
      }

      if (!Number.isFinite(dt) || dt === 0) {
        rafIdRef.current = window.requestAnimationFrame(tick);
        return;
      }

      const k = 420;
      const c = 32;
      const subSteps = 2;
      const h = dt / subSteps;

      for (let i = 0; i < subSteps; i++) {
        s.vLow += ((s.tLow - s.low) * k - s.vLow * c) * h;
        s.low += s.vLow * h;

        s.vHigh += ((s.tHigh - s.high) * k - s.vHigh * c) * h;
        s.high += s.vHigh * h;

        s.vPulseLow += ((1 - s.pulseLow) * 340 - s.vPulseLow * 22) * h;
        s.pulseLow += s.vPulseLow * h;

        s.vPulseHigh += ((1 - s.pulseHigh) * 340 - s.vPulseHigh * 22) * h;
        s.pulseHigh += s.vPulseHigh * h;
      }

      applyDom();

      const settled =
        Math.abs(s.tLow - s.low) < 0.0005 &&
        Math.abs(s.tHigh - s.high) < 0.0005 &&
        Math.abs(s.vLow) < 0.004 &&
        Math.abs(s.vHigh) < 0.004 &&
        Math.abs(1 - s.pulseLow) < 0.002 &&
        Math.abs(1 - s.pulseHigh) < 0.002;

      if (settled) {
        s.low = s.tLow;
        s.high = s.tHigh;
        s.vLow = 0;
        s.vHigh = 0;
        s.pulseLow = 1;
        s.pulseHigh = 1;
        s.vPulseLow = 0;
        s.vPulseHigh = 0;
        applyDom();
        rafIdRef.current = 0;
        return;
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [applyDom]);

  useEffect(() => {
    if (draggingThumbRef.current === null) {
      springRef.current.tLow = dualRange ? toNorm(rangeVal[0]) : 0;
      springRef.current.tHigh = dualRange ? toNorm(rangeVal[1]) : toNorm(singleVal);
      ensureLoop();
    }
  }, [dualRange, rangeVal, singleVal, toNorm, ensureLoop]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return undefined;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) trackWidthRef.current = rect.width;
      applyDom();
    };
    measure();

    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [applyDom]);

  useEffect(() => {
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (mql) {
      isReducedRef.current = mql.matches;
      const onChange = (e: MediaQueryListEvent) => {
        isReducedRef.current = e.matches;
        ensureLoop();
      };
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    return undefined;
  }, [ensureLoop]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== 0) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
    };
  }, []);

  const commitSingle = useCallback(
    (nextVal: number, pulse = false) => {
      const snapped = snapValue(nextVal);
      if (snapped !== singleValRef.current) {
        singleValRef.current = snapped;
        setSingleVal(snapped);
        onChange?.(snapped);
        if (pulse && !isReducedRef.current) {
          springRef.current.vPulseHigh = 2.6;
        }
      }
      springRef.current.tHigh = toNorm(snapped);
      ensureLoop();
    },
    [snapValue, onChange, toNorm, ensureLoop],
  );

  const commitRange = useCallback(
    (which: 'low' | 'high', nextVal: number, pulse = false) => {
      const snapped = snapValue(nextVal);
      const [curLo, curHi] = rangeValRef.current;
      const nextLo = which === 'low' ? Math.min(snapped, curHi) : curLo;
      const nextHi = which === 'high' ? Math.max(snapped, curLo) : curHi;

      if (nextLo !== curLo || nextHi !== curHi) {
        const tuple: [number, number] = [nextLo, nextHi];
        rangeValRef.current = tuple;
        setRangeVal(tuple);
        onChange?.(tuple);
        if (pulse && !isReducedRef.current) {
          if (which === 'low') springRef.current.vPulseLow = 2.6;
          else springRef.current.vPulseHigh = 2.6;
        }
      }

      springRef.current.tLow = toNorm(nextLo);
      springRef.current.tHigh = toNorm(nextHi);
      ensureLoop();
    },
    [snapValue, onChange, toNorm, ensureLoop],
  );

  const normFromClientX = (clientX: number): number => {
    const track = trackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  // Magnetic detent attraction curve while dragging
  const applyMagneticPull = (rawNorm: number, snappedVal: number): number => {
    const detentNorm = toNorm(snappedVal);
    const stepNorm = safeStep / Math.max(1e-6, safeMax - safeMin);
    if (stepNorm <= 0) return detentNorm;
    const offset = rawNorm - detentNorm;
    const pull = offset * 0.28;
    return Math.max(0, Math.min(1, detentNorm + pull));
  };

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    if (!track) return;
    const norm = normFromClientX(e.clientX);
    const rawVal = safeMin + norm * (safeMax - safeMin);
    const snapped = snapValue(rawVal);

    let targetThumb: 'low' | 'high' = 'high';
    if (dualRange) {
      const dLow = Math.abs(norm - toNorm(rangeVal[0]));
      const dHigh = Math.abs(norm - toNorm(rangeVal[1]));
      targetThumb = dLow <= dHigh ? 'low' : 'high';
      commitRange(targetThumb, snapped, true);
    } else {
      commitSingle(snapped, true);
    }

    draggingThumbRef.current = targetThumb;
    pointerIdRef.current = e.pointerId;
    setActiveThumb(targetThumb);
    track.setPointerCapture(e.pointerId);
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const which = draggingThumbRef.current;
    if (!which) return;
    const norm = normFromClientX(e.clientX);
    const rawVal = safeMin + norm * (safeMax - safeMin);
    const snapped = snapValue(rawVal);

    if (dualRange) {
      const [curLo, curHi] = rangeValRef.current;
      const clampedSnapped =
        which === 'low' ? Math.min(snapped, curHi) : Math.max(snapped, curLo);
      commitRange(which, clampedSnapped, true);
      const [latestLo, latestHi] = rangeValRef.current;
      const magNorm = applyMagneticPull(norm, clampedSnapped);
      if (which === 'low') {
        springRef.current.tLow = Math.min(magNorm, toNorm(latestHi));
      } else {
        springRef.current.tHigh = Math.max(magNorm, toNorm(latestLo));
      }
      ensureLoop();
    } else {
      commitSingle(snapped, true);
      springRef.current.tHigh = applyMagneticPull(norm, snapped);
      ensureLoop();
    }
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingThumbRef.current === null) return;
    const track = trackRef.current;
    if (track && pointerIdRef.current !== null && track.hasPointerCapture(pointerIdRef.current)) {
      track.releasePointerCapture(pointerIdRef.current);
    }
    draggingThumbRef.current = null;
    pointerIdRef.current = null;
    setActiveThumb(null);
    springRef.current.tLow = dualRange ? toNorm(rangeVal[0]) : 0;
    springRef.current.tHigh = dualRange ? toNorm(rangeVal[1]) : toNorm(singleVal);
    ensureLoop();
    void e;
  };

  const handleThumbKeyDown = (which: 'low' | 'high', e: React.KeyboardEvent<HTMLDivElement>) => {
    const current = dualRange ? (which === 'low' ? rangeVal[0] : rangeVal[1]) : singleVal;
    let delta = 0;
    let nextAbsolute: number | null = null;

    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') delta = safeStep;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') delta = -safeStep;
    else if (e.key === 'PageUp') delta = safeStep * 2;
    else if (e.key === 'PageDown') delta = -safeStep * 2;
    else if (e.key === 'Home') nextAbsolute = safeMin;
    else if (e.key === 'End') nextAbsolute = safeMax;
    else return;

    e.preventDefault();
    const target = nextAbsolute !== null ? nextAbsolute : current + delta;
    if (dualRange) commitRange(which, target, true);
    else commitSingle(target, true);
  };

  const ticks = useMemo(() => {
    const count = Math.floor((safeMax - safeMin) / safeStep) + 1;
    const stride = count > 21 ? Math.ceil(count / 16) : 1;
    const list: { value: number; norm: number }[] = [];
    for (let i = 0; i < count; i += stride) {
      const val = roundToPrecision(safeMin + i * safeStep, decimals);
      if (val <= safeMax + 1e-6) {
        list.push({ value: val, norm: toNorm(val) });
      }
    }
    const last = list[list.length - 1];
    if (!last || Math.abs(last.value - safeMax) > 1e-6) {
      list.push({ value: roundToPrecision(safeMax, decimals), norm: 1 });
    }
    return list;
  }, [safeMin, safeMax, safeStep, decimals, toNorm]);

  const formatVal = (v: number) => `${decimals > 0 ? v.toFixed(decimals) : v}${unit}`;
  const closeBadges =
    dualRange && Math.abs(toNorm(rangeVal[1]) - toNorm(rangeVal[0])) < 0.14;

  return (
    <div
      className={`w-full max-w-xl rounded-xl border border-[#1E2230] bg-[#0F1117] px-5 py-5 shadow-2xl select-none ${className}`}
    >
      {/* Header Telemetry */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
          </span>
          <div>
            <div className="text-[12.5px] font-medium text-[#ECEEF2]">{label}</div>
            <div className="font-mono text-[10px] text-[#636875]">
              STEP {safeStep}{unit} · {dualRange ? 'DUAL WINDOW' : 'SINGLE DETENT'}
            </div>
          </div>
        </div>

        <div className="rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[12px] font-medium tabular-nums text-[#ECEEF2]">
          {dualRange
            ? `${formatVal(rangeVal[0])} – ${formatVal(rangeVal[1])}`
            : formatVal(singleVal)}
        </div>
      </div>

      {/* Tactile Detent Track */}
      <div className="mt-10 mb-3 px-2">
        <div
          ref={trackRef}
          onPointerDown={handleTrackPointerDown}
          onPointerMove={handleTrackPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="relative flex h-9 cursor-pointer items-center touch-none"
        >
          {/* Base Recessed Rail */}
          <div className="relative h-1.5 w-full overflow-hidden rounded-full border border-[#1E2230] bg-[#0A0B0E]">
            <div
              ref={fillRef}
              style={{
                backgroundColor: accentColor,
                boxShadow: `0 0 12px ${hexToRgba(accentColor, 0.55)}`,
              }}
              className="absolute top-0 bottom-0 rounded-full"
            />
          </div>

          {/* Magnetic Tick Detents */}
          {showTicks &&
            ticks.map((tick) => {
              const inActive = dualRange
                ? tick.value >= rangeVal[0] - 1e-6 && tick.value <= rangeVal[1] + 1e-6
                : tick.value <= singleVal + 1e-6;
              const isLocked = dualRange
                ? Math.abs(tick.value - rangeVal[0]) < 1e-6 ||
                  Math.abs(tick.value - rangeVal[1]) < 1e-6
                : Math.abs(tick.value - singleVal) < 1e-6;

              return (
                <div
                  key={tick.value}
                  style={{ left: `${(tick.norm * 100).toFixed(3)}%` }}
                  className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
                >
                  <span
                    style={{
                      backgroundColor: isLocked
                        ? '#ECEEF2'
                        : inActive
                          ? hexToRgba(accentColor, 0.78)
                          : '#2A2F40',
                    }}
                    className={`block w-[2px] rounded-full transition-all duration-150 ${
                      isLocked ? 'h-3.5' : 'h-2.5'
                    }`}
                  />
                </div>
              );
            })}

          {/* Low Thumb (Dual Mode) */}
          {dualRange && (
            <div
              ref={lowThumbRef}
              role="slider"
              tabIndex={0}
              aria-label={`${label} minimum`}
              aria-valuemin={safeMin}
              aria-valuemax={rangeVal[1]}
              aria-valuenow={rangeVal[0]}
              onPointerEnter={() => setHoveredThumb('low')}
              onPointerLeave={() => setHoveredThumb(null)}
              onFocus={() => setFocusedThumb('low')}
              onBlur={() => setFocusedThumb(null)}
              onKeyDown={(e) => handleThumbKeyDown('low', e)}
              className="absolute top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 outline-none"
            >
              {/* Floating Spring Value Badge */}
              <div
                ref={lowBadgeRef}
                style={{
                  borderColor:
                    activeThumb === 'low' || focusedThumb === 'low'
                      ? accentColor
                      : '#2A2F40',
                  bottom: closeBadges ? '44px' : '26px',
                }}
                className={`pointer-events-none absolute left-1/2 rounded-md border bg-[#161922] px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#ECEEF2] shadow-lg transition-colors ${
                  activeThumb === 'low' || hoveredThumb === 'low' || focusedThumb === 'low'
                    ? 'opacity-100'
                    : 'opacity-90'
                }`}
              >
                {formatVal(rangeVal[0])}
              </div>

              <div
                style={{
                  borderColor: accentColor,
                  boxShadow:
                    activeThumb === 'low' || focusedThumb === 'low'
                      ? `0 0 0 4px ${hexToRgba(accentColor, 0.24)}, 0 4px 12px rgba(0,0,0,0.6)`
                      : '0 2px 8px rgba(0,0,0,0.55)',
                }}
                className="flex h-5 w-5 items-center justify-center rounded-full border-2 bg-[#ECEEF2] transition-transform duration-150 hover:scale-110"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#0A0B0E]" />
              </div>
            </div>
          )}

          {/* Primary / High Thumb */}
          <div
            ref={highThumbRef}
            role="slider"
            tabIndex={0}
            aria-label={dualRange ? `${label} maximum` : label}
            aria-valuemin={dualRange ? rangeVal[0] : safeMin}
            aria-valuemax={safeMax}
            aria-valuenow={dualRange ? rangeVal[1] : singleVal}
            onPointerEnter={() => setHoveredThumb('high')}
            onPointerLeave={() => setHoveredThumb(null)}
            onFocus={() => setFocusedThumb('high')}
            onBlur={() => setFocusedThumb(null)}
            onKeyDown={(e) => handleThumbKeyDown('high', e)}
            className="absolute top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 outline-none"
          >
            <div
              ref={highBadgeRef}
              style={{
                borderColor:
                  activeThumb === 'high' || focusedThumb === 'high'
                    ? accentColor
                    : '#2A2F40',
                bottom: '26px',
              }}
              className={`pointer-events-none absolute left-1/2 rounded-md border bg-[#161922] px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#ECEEF2] shadow-lg transition-colors ${
                activeThumb === 'high' || hoveredThumb === 'high' || focusedThumb === 'high'
                  ? 'opacity-100'
                  : 'opacity-90'
              }`}
            >
              {formatVal(dualRange ? rangeVal[1] : singleVal)}
            </div>

            <div
              style={{
                borderColor: accentColor,
                boxShadow:
                  activeThumb === 'high' || focusedThumb === 'high'
                    ? `0 0 0 4px ${hexToRgba(accentColor, 0.24)}, 0 4px 12px rgba(0,0,0,0.6)`
                    : '0 2px 8px rgba(0,0,0,0.55)',
              }}
              className="flex h-5 w-5 items-center justify-center rounded-full border-2 bg-[#ECEEF2] transition-transform duration-150 hover:scale-110"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#0A0B0E]" />
            </div>
          </div>
        </div>

        {/* Scale Legend */}
        <div className="mt-1 flex items-center justify-between font-mono text-[10px] tabular-nums text-[#636875]">
          <span>{formatVal(safeMin)}</span>
          <span>{formatVal(roundToPrecision(safeMin + (safeMax - safeMin) / 2, decimals))}</span>
          <span>{formatVal(safeMax)}</span>
        </div>
      </div>
    </div>
  );
};
