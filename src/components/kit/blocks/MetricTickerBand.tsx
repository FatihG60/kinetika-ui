import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ArrowDownRight, ArrowUpRight, Minus, RotateCcw } from 'lucide-react';

export interface MetricTickerItem {
  id: string;
  label: string;
  value: number;
  decimals: number;
  prefix?: string;
  suffix: string;
  delta: string;
  deltaDirection: 'up' | 'down' | 'neutral';
  sublabel: string;
}

export interface MetricTickerBandProps {
  /** KPI metrics displayed in the horizontal proof band */
  items?: MetricTickerItem[];
  /** Total odometer rollup duration in milliseconds */
  durationMs?: number;
  /** Displays semantic delta badge next to each rolled-up metric */
  showDeltas?: boolean;
  /** Primary accent color used for gauge rails and active highlights */
  accentColor?: string;
  /** Incrementing key to restart the odometer animation cleanly */
  replayKey?: number;
  /** Optional outer container className */
  className?: string;
}

export const DEFAULT_METRIC_ITEMS: MetricTickerItem[] = [
  {
    id: 'uptime',
    label: 'EDGE AVAILABILITY',
    value: 99.98,
    decimals: 2,
    suffix: '%',
    delta: '+0.04%',
    deltaDirection: 'up',
    sublabel: 'Rolling 90-day SLA',
  },
  {
    id: 'latency',
    label: 'MEDIAN DISPATCH',
    value: 1.4,
    decimals: 1,
    suffix: ' ms',
    delta: '-0.6 ms',
    deltaDirection: 'down',
    sublabel: 'Global p50 frame latency',
  },
  {
    id: 'pops',
    label: 'ACTIVE EDGE POPS',
    value: 132,
    decimals: 0,
    suffix: '',
    delta: '+18 regions',
    deltaDirection: 'up',
    sublabel: 'Anycast hardware nodes',
  },
  {
    id: 'events',
    label: 'DAILY TELEMETRY',
    value: 4.2,
    decimals: 1,
    suffix: 'M',
    delta: '+34.8%',
    deltaDirection: 'up',
    sublabel: 'Verified payloads / day',
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function easeOutQuart(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 4);
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return `rgba(59, 130, 246, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const MetricTickerBand: React.FC<MetricTickerBandProps> = ({
  items = DEFAULT_METRIC_ITEMS,
  durationMs = 1400,
  showDeltas = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeItems = useMemo(
    () => (items.length > 0 ? items : DEFAULT_METRIC_ITEMS),
    [items],
  );
  const safeDurationSec = Number.isFinite(durationMs)
    ? Math.max(0.25, Math.min(5, durationMs / 1000))
    : 1.4;

  const [localReplay, setLocalReplay] = useState<number>(0);
  const [progressList, setProgressList] = useState<number[]>(() =>
    safeItems.map(() => 0),
  );

  const elapsedRef = useRef<number>(0);
  const itemReplayTargetRef = useRef<number | null>(null);

  useEffect(() => {
    itemReplayTargetRef.current = null;
    elapsedRef.current = 0;

    if (prefersReducedMotion()) {
      setProgressList(safeItems.map(() => 1));
      return undefined;
    }

    setProgressList(safeItems.map(() => 0));

    let rafId = 0;
    let lastTime = 0;
    const staggerSec = 0.08;
    const totalWindowSec = safeDurationSec + staggerSec * Math.max(0, safeItems.length - 1);

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
        return;
      }

      if (lastTime === 0) {
        lastTime = now;
        rafId = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;
      elapsedRef.current += dt;

      const elapsed = elapsedRef.current;
      const next = safeItems.map((_, idx) => {
        const localT = (elapsed - idx * staggerSec) / safeDurationSec;
        return easeOutQuart(localT);
      });
      setProgressList(next);

      if (elapsed >= totalWindowSec) {
        setProgressList(safeItems.map(() => 1));
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    const onVisibility = () => {
      if (!document.hidden) {
        lastTime = 0;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [safeItems, safeDurationSec, replayKey, localReplay]);

  const renderDeltaBadge = (item: MetricTickerItem) => {
    if (!showDeltas) return null;
    if (item.deltaDirection === 'neutral') {
      return (
        <span className="inline-flex items-center gap-0.5 rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
          <Minus className="h-3 w-3" strokeWidth={1.75} />
          <span>{item.delta}</span>
        </span>
      );
    }

    const isPositive = item.deltaDirection === 'up';
    const Icon = isPositive ? ArrowUpRight : ArrowDownRight;

    return (
      <span className="inline-flex items-center gap-0.5 rounded border border-[#22C55E]/30 bg-[#22C55E]/10 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#22C55E]">
        <Icon className="h-3 w-3" strokeWidth={1.75} />
        <span>{item.delta}</span>
      </span>
    );
  };

  return (
    <section
      className={`@container w-full rounded-xl border border-[#1E2230] bg-[#0A0B0E] p-4 @[640px]:p-5 ${className}`}
    >
      {/* Top Telemetry Strip */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-wider text-[#9499A6]">
          <Activity className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          <span>Verified Production Telemetry</span>
        </div>

        <button
          type="button"
          onClick={() => setLocalReplay((n) => n + 1)}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
          <span>Replay Rollup</span>
        </button>
      </div>

      {/* KPI Proof Grid */}
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[#1E2230] bg-[#1E2230] @[480px]:grid-cols-2 @[780px]:grid-cols-4">
        {safeItems.map((item, idx) => {
          const progress = progressList[idx] ?? 1;
          const safeTarget = Number.isFinite(item.value) ? item.value : 0;
          const animatedVal = safeTarget * progress;
          const formattedVal = animatedVal.toFixed(item.decimals);

          return (
            <div
              key={item.id}
              className="relative flex flex-col justify-between bg-[#0F1117] p-4 @[640px]:p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] tracking-wider text-[#636875]">
                    {item.label}
                  </span>
                  {renderDeltaBadge(item)}
                </div>

                <div className="mt-3 flex items-baseline font-mono text-[28px] font-semibold leading-none tracking-tight tabular-nums text-[#ECEEF2] @[640px]:text-[32px]">
                  {item.prefix && (
                    <span className="mr-0.5 text-[20px] font-medium text-[#9499A6]">
                      {item.prefix}
                    </span>
                  )}
                  <span>{formattedVal}</span>
                  {item.suffix && (
                    <span
                      className="ml-0.5 text-[16px] font-medium"
                      style={{ color: progress < 0.99 ? accentColor : '#9499A6' }}
                    >
                      {item.suffix}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <div className="text-[11.5px] text-[#9499A6]">{item.sublabel}</div>
                {/* Progress Bar Track */}
                <div className="mt-2.5 h-[2px] w-full overflow-hidden rounded-full bg-[#161922]">
                  <div
                    className="h-full origin-left rounded-full will-change-transform"
                    style={{
                      backgroundColor: accentColor,
                      boxShadow: `0 0 8px ${hexToRgba(accentColor, 0.5)}`,
                      transform: `scaleX(${progress.toFixed(4)})`,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
