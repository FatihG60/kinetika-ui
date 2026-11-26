import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Activity, Cpu, HardDrive, Pause, Play, Zap } from 'lucide-react';

export type RadialMetricKey = 'compute' | 'vram' | 'io';

export interface RadialMetric {
  key: RadialMetricKey;
  label: string;
  value: number;
  unitText: string;
  subtitle: string;
}

export interface RadialGaugeClusterProps {
  /** Enables live simulated telemetry jitter ticks */
  liveTick?: boolean;
  /** Stroke thickness of each concentric radial arc in pixels */
  ringWidth?: number;
  /** Primary accent hex color applied to outer Compute arc and active focus */
  accentColor?: string;
  /** Incrementing key that retriggers the concentric spring sweep from zero */
  replayKey?: number;
  /** Optional custom metric definitions */
  metrics?: RadialMetric[];
  /** Optional utility classes applied to the outer card */
  className?: string;
}

interface RingAnimState {
  value: number;
  vel: number;
}

const DEFAULT_METRICS: RadialMetric[] = [
  {
    key: 'compute',
    label: 'Compute',
    value: 76,
    unitText: '3.8 / 5.0 GHz',
    subtitle: '16 cores active',
  },
  {
    key: 'vram',
    label: 'VRAM',
    value: 64,
    unitText: '15.4 / 24.0 GB',
    subtitle: 'Tensor cache locked',
  },
  {
    key: 'io',
    label: 'I/O',
    value: 44,
    unitText: '1.84 GB/s',
    subtitle: 'NVMe RAID0 channel',
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getStatusInfo(value: number): { label: string; color: string } {
  if (value >= 88) return { label: 'CRITICAL', color: '#EF4444' };
  if (value >= 74) return { label: 'ELEVATED', color: '#F59E0B' };
  return { label: 'NOMINAL', color: '#22C55E' };
}

function renderMetricIcon(key: RadialMetricKey, color: string) {
  const props = { className: 'h-3.5 w-3.5 shrink-0', style: { color }, strokeWidth: 1.5 };
  if (key === 'compute') return <Cpu {...props} />;
  if (key === 'vram') return <HardDrive {...props} />;
  return <Activity {...props} />;
}

export const RadialGaugeCluster: React.FC<RadialGaugeClusterProps> = ({
  liveTick = true,
  ringWidth = 12,
  accentColor = '#3B82F6',
  replayKey = 0,
  metrics,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const baseMetrics = useMemo(
    () => (metrics && metrics.length === 3 ? metrics : DEFAULT_METRICS),
    [metrics],
  );

  const safeRingWidth = Math.max(6, Math.min(18, Number.isFinite(ringWidth) ? ringWidth : 12));

  const [targets, setTargets] = useState<number[]>(() => baseMetrics.map((m) => m.value));
  const [streaming, setStreaming] = useState<boolean>(liveTick);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(600);
  const [displayValues, setDisplayValues] = useState<number[]>(() =>
    baseMetrics.map((m) => m.value),
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const targetsRef = useRef<number[]>(targets);
  const animRef = useRef<RingAnimState[]>(baseMetrics.map(() => ({ value: 0, vel: 0 })));
  const arcRefs = useRef<(SVGCircleElement | null)[]>([]);
  const lastUiSyncRef = useRef<number>(0);

  // Sync streaming prop when changed from inspector
  useEffect(() => {
    setStreaming(liveTick);
  }, [liveTick]);

  // Sync targets if custom metrics prop changes
  useEffect(() => {
    const next = baseMetrics.map((m) => Math.max(0, Math.min(100, m.value)));
    setTargets(next);
    targetsRef.current = next;
  }, [baseMetrics]);

  // Keep target ref updated
  useEffect(() => {
    targetsRef.current = targets;
  }, [targets]);

  // Observe container size for responsive layout
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const updateWidth = (w: number) => {
      if (Number.isFinite(w) && w > 0) setContainerWidth(Math.round(w));
    };

    const rect = el.getBoundingClientRect();
    if (rect.width > 0) updateWidth(rect.width);

    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box) updateWidth(box.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Geometry per ring inside 250x250 SVG viewBox
  const rings = useMemo(() => {
    const center = 125;
    const outerRadius = 100;
    const ringGap = 7;
    const step = safeRingWidth + ringGap;

    return baseMetrics.map((m, idx) => {
      const r = Math.max(30, outerRadius - idx * step);
      const circumference = 2 * Math.PI * r;
      const stroke =
        idx === 0 ? accentColor : idx === 1 ? '#60A5FA' : '#9499A6';
      return {
        ...m,
        idx,
        center,
        r,
        circumference,
        stroke,
      };
    });
  }, [accentColor, baseMetrics, safeRingWidth]);

  const ringsRef = useRef(rings);
  useEffect(() => {
    ringsRef.current = rings;
  }, [rings]);

  // Reset anim values to zero whenever replayKey triggers
  useEffect(() => {
    if (prefersReducedMotion()) {
      animRef.current = targetsRef.current.map((v) => ({ value: v, vel: 0 }));
      setDisplayValues([...targetsRef.current]);
      return;
    }
    animRef.current = animRef.current.map(() => ({ value: 0, vel: 0 }));
    setDisplayValues([0, 0, 0]);
  }, [replayKey]);

  // Live telemetry tick interval
  useEffect(() => {
    if (!streaming) return undefined;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setTargets((prev) =>
        prev.map((val, idx) => {
          const base = baseMetrics[idx]?.value ?? 50;
          const delta = (Math.random() - 0.48) * 11;
          const pulled = val + delta + (base - val) * 0.22;
          return Math.round(Math.max(12, Math.min(98, pulled)));
        }),
      );
    }, 1450);

    return () => window.clearInterval(timer);
  }, [streaming, baseMetrics]);

  // Spring-damped RAF animation loop driving SVG stroke-dashoffset & tabular readouts
  useEffect(() => {
    let reduced = prefersReducedMotion();
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
    };
    mql?.addEventListener('change', onMotionChange);

    let rafId = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      if (lastTime === 0) lastTime = now;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const curTargets = targetsRef.current;
      const curRings = ringsRef.current;
      const stepScale = Number.isFinite(dt) && dt > 0 ? Math.min(2.2, dt * 60) : 1;
      const stiffness = 0.14 * stepScale;
      const damping = Math.pow(0.76, stepScale);

      const nextRounded: number[] = [];

      for (let i = 0; i < curRings.length; i++) {
        const ring = curRings[i];
        const target = curTargets[i] ?? 0;
        const st = animRef.current[i] ?? { value: 0, vel: 0 };

        if (reduced) {
          st.value = target;
          st.vel = 0;
        } else {
          st.vel = (st.vel + (target - st.value) * stiffness) * damping;
          st.value += st.vel * stepScale;
          st.value = Math.max(0, Math.min(100, st.value));
        }
        animRef.current[i] = st;

        const arcEl = arcRefs.current[i];
        if (arcEl && Number.isFinite(ring.circumference)) {
          const offset = ring.circumference * (1 - st.value / 100);
          arcEl.style.strokeDashoffset = offset.toFixed(2);
        }

        const rounded = Math.round(st.value);
        nextRounded.push(rounded);
      }

      if (now - lastUiSyncRef.current > 45 || reduced) {
        lastUiSyncRef.current = now;
        setDisplayValues((prev) => {
          for (let i = 0; i < nextRounded.length; i++) {
            if (prev[i] !== nextRounded[i]) {
              return nextRounded;
            }
          }
          return prev;
        });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      mql?.removeEventListener('change', onMotionChange);
    };
  }, []);

  const handleSpike = useCallback(() => {
    setTargets([91, 84, 72]);
  }, []);

  const activeIdx = selectedIdx ?? 0;
  const centerValue =
    selectedIdx !== null
      ? (displayValues[selectedIdx] ?? 0)
      : Math.round(displayValues.reduce((a, b) => a + b, 0) / Math.max(1, displayValues.length));
  const centerLabel = selectedIdx !== null ? rings[activeIdx].label : 'AVG LOAD';
  const centerStatus = getStatusInfo(centerValue);
  const stacked = containerWidth < 510;

  return (
    <div
      ref={containerRef}
      className={`w-full max-w-[660px] rounded-xl border border-[#1E2230] bg-[#0F1117] p-4 shadow-2xl select-none ${className}`}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] pb-3">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: streaming ? '#22C55E' : '#636875' }}
          />
          <h3 className="text-[13px] font-semibold tracking-tight text-[#ECEEF2]">
            Radial Telemetry Cluster
          </h3>
          <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6]">
            {streaming ? 'STREAMING' : 'HOLD'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSpike}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-[#9499A6] transition-colors hover:border-[#3B82F6]/60 hover:text-[#ECEEF2] cursor-pointer"
          >
            <Zap className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
            <span>Load Burst</span>
          </button>

          <button
            type="button"
            onClick={() => setStreaming((s) => !s)}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#1C202B] cursor-pointer"
          >
            {streaming ? (
              <>
                <Pause className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
                <span>Live Tick</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Gauge + Breakdown Layout */}
      <div
        className={`mt-4 flex items-center gap-5 ${
          stacked ? 'flex-col' : 'flex-row justify-between'
        }`}
      >
        {/* SVG Concentric Gauge Stage */}
        <div className="relative flex shrink-0 items-center justify-center rounded-xl border border-[#1E2230] bg-[#0A0B0E] p-3">
          <svg
            width="232"
            height="232"
            viewBox="0 0 250 250"
            className="block"
            role="img"
            aria-label="Concentric telemetry gauges for Compute, VRAM, and I/O"
          >
            <defs>
              <filter id={`glow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Outer Precision Bezel Ticks */}
            {Array.from({ length: 24 }, (_, tIdx) => {
              const angle = (tIdx / 24) * Math.PI * 2 - Math.PI / 2;
              const rIn = 115;
              const rOut = tIdx % 6 === 0 ? 121 : 118;
              return (
                <line
                  key={tIdx}
                  x1={125 + Math.cos(angle) * rIn}
                  y1={125 + Math.sin(angle) * rIn}
                  x2={125 + Math.cos(angle) * rOut}
                  y2={125 + Math.sin(angle) * rOut}
                  stroke={tIdx % 6 === 0 ? '#2A2F40' : '#1E2230'}
                  strokeWidth={tIdx % 6 === 0 ? 1.5 : 1}
                />
              );
            })}

            {/* Concentric Tracks & Active Spring Arcs */}
            {rings.map((ring, idx) => {
              const isDimmed = selectedIdx !== null && selectedIdx !== idx;
              const val = displayValues[idx] ?? 0;
              const initOffset = ring.circumference * (1 - val / 100);
              return (
                <g
                  key={ring.key}
                  className="cursor-pointer transition-opacity duration-200"
                  style={{ opacity: isDimmed ? 0.35 : 1 }}
                  onClick={() => setSelectedIdx((prev) => (prev === idx ? null : idx))}
                >
                  <circle
                    cx={ring.center}
                    cy={ring.center}
                    r={ring.r}
                    fill="none"
                    stroke="#161922"
                    strokeWidth={safeRingWidth}
                  />
                  <circle
                    cx={ring.center}
                    cy={ring.center}
                    r={ring.r}
                    fill="none"
                    stroke="#1E2230"
                    strokeWidth={0.8}
                  />
                  <circle
                    ref={(el) => {
                      arcRefs.current[idx] = el;
                    }}
                    cx={ring.center}
                    cy={ring.center}
                    r={ring.r}
                    fill="none"
                    stroke={ring.stroke}
                    strokeWidth={safeRingWidth}
                    strokeLinecap="round"
                    strokeDasharray={ring.circumference.toFixed(2)}
                    strokeDashoffset={initOffset.toFixed(2)}
                    transform={`rotate(-90 ${ring.center} ${ring.center})`}
                    filter={selectedIdx === idx ? `url(#glow-${uid})` : undefined}
                  />
                </g>
              );
            })}
          </svg>

          {/* Center Telemetry Hub */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono text-[9.5px] tracking-widest text-[#636875]">
              {centerLabel}
            </span>
            <span className="mt-0.5 font-mono text-[24px] leading-none font-semibold tabular-nums text-[#ECEEF2]">
              {centerValue}
              <span className="text-[13px] text-[#9499A6]">%</span>
            </span>
            <span
              className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-[#1E2230] bg-[#161922] px-2 py-0.5 font-mono text-[9px]"
              style={{ color: centerStatus.color }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: centerStatus.color }}
              />
              {centerStatus.label}
            </span>
          </div>
        </div>

        {/* Right Metric Detail Cards */}
        <div className="flex w-full min-w-0 flex-1 flex-col gap-2.5">
          {rings.map((ring, idx) => {
            const val = displayValues[idx] ?? 0;
            const status = getStatusInfo(val);
            const active = selectedIdx === idx;
            return (
              <button
                key={ring.key}
                type="button"
                onClick={() => setSelectedIdx((prev) => (prev === idx ? null : idx))}
                className={`flex flex-col rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3B82F6]/60 bg-[#161922]'
                    : 'border-[#1E2230] bg-[#0A0B0E] hover:border-[#2A2F40] hover:bg-[#12151E]'
                }`}
                style={active ? { borderColor: `${ring.stroke}99` } : undefined}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {renderMetricIcon(ring.key, ring.stroke)}
                    <span className="text-[12.5px] font-medium text-[#ECEEF2]">{ring.label}</span>
                    <span className="truncate font-mono text-[10.5px] text-[#636875]">
                      {ring.unitText}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: status.color }}
                      title={status.label}
                    />
                    <span className="font-mono text-[13px] font-semibold tabular-nums text-[#ECEEF2]">
                      {val}%
                    </span>
                  </div>
                </div>

                {/* Progress Sub-bar */}
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#161922]">
                  <div
                    className="h-full rounded-full transition-[width] duration-150"
                    style={{
                      width: `${val}%`,
                      backgroundColor: ring.stroke,
                    }}
                  />
                </div>

                <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[#636875]">
                  <span>{ring.subtitle}</span>
                  <span style={{ color: status.color }}>{status.label}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
