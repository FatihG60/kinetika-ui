import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  GitBranch,
  Layers,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

export type SkeletonVariant = 'card' | 'list' | 'analytics';

export interface SkeletonShimmerCardProps {
  /** Layout variant rendered in both skeleton and hydrated modes */
  variant?: SkeletonVariant;
  /** Sweep speed multiplier (0.5 to 2.5) */
  shimmerSpeed?: number;
  /** Shimmer gradient sweep angle in degrees (-45 to 45) */
  shimmerAngle?: number;
  /** Border radius of individual skeleton bones in pixels (2 to 16) */
  boneRadius?: number;
  /** Toggles crossfade between skeleton bones and hydrated live content */
  hydrated?: boolean;
  /** Primary accent color used for hydrated highlights and active shimmer tint */
  accentColor?: string;
  /** Incrementing replay counter to restart sweep phase and resync hydrated state */
  replayKey?: number;
  /** Optional callback fired when user toggles hydration inside the stage */
  onHydrateChange?: (hydrated: boolean) => void;
  /** Optional outer container className */
  className?: string;
}

const VARIANT_OPTIONS: { id: SkeletonVariant; label: string }[] = [
  { id: 'card', label: 'Card' },
  { id: 'list', label: 'List' },
  { id: 'analytics', label: 'Analytics' },
];

const WORKER_ROWS = [
  { id: 'w1', name: 'iad-edge-ingress-01', region: 'us-east-1', latency: '11.4 ms', load: '62%' },
  { id: 'w2', name: 'fra-stream-router-04', region: 'eu-central-1', latency: '14.2 ms', load: '48%' },
  { id: 'w3', name: 'nrt-vector-cache-02', region: 'ap-northeast-1', latency: '18.9 ms', load: '71%' },
  { id: 'w4', name: 'sfo-auth-enclave-03', region: 'us-west-2', latency: '9.6 ms', load: '34%' },
];

const THROUGHPUT_BARS = [42, 58, 51, 76, 84, 68, 92];
const THROUGHPUT_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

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

export const SkeletonShimmerCard: React.FC<SkeletonShimmerCardProps> = ({
  variant = 'card',
  shimmerSpeed = 1.25,
  shimmerAngle = 15,
  boneRadius = 6,
  hydrated = false,
  accentColor = '#3B82F6',
  replayKey = 0,
  onHydrateChange,
  className = '',
}) => {
  const [activeVariant, setActiveVariant] = useState<SkeletonVariant>(variant);
  const [isHydrated, setIsHydrated] = useState<boolean>(hydrated);
  const [reducedMotion, setReducedMotion] = useState<boolean>(getReducedMotion);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<number>(0);
  const rafIdRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  const safeSpeed = Math.max(0.5, Math.min(2.5, Number.isFinite(shimmerSpeed) ? shimmerSpeed : 1.25));
  const safeAngle = Math.max(-45, Math.min(45, Number.isFinite(shimmerAngle) ? shimmerAngle : 15));
  const safeRadius = Math.max(2, Math.min(16, Number.isFinite(boneRadius) ? boneRadius : 6));

  const speedRef = useRef<number>(safeSpeed);
  speedRef.current = safeSpeed;

  useEffect(() => {
    setActiveVariant(variant);
  }, [variant]);

  useEffect(() => {
    setIsHydrated(hydrated);
  }, [hydrated]);

  useEffect(() => {
    phaseRef.current = 0;
    setIsHydrated(hydrated);
    if (stageRef.current) {
      stageRef.current.style.setProperty('--shimmer-pct', '0%');
    }
  }, [replayKey, hydrated]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    if (reducedMotion || isHydrated) {
      el.style.setProperty('--shimmer-pct', '50%');
      return;
    }

    lastTimeRef.current = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = now;
      phaseRef.current = (phaseRef.current + dt * speedRef.current * 0.62) % 1;
      const pct = (1 - phaseRef.current) * 200 - 50;
      if (stageRef.current) {
        stageRef.current.style.setProperty('--shimmer-pct', `${pct.toFixed(2)}%`);
      }
      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafIdRef.current) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
    };
  }, [reducedMotion, isHydrated]);

  const boneStyle = useMemo<React.CSSProperties>(() => {
    const shimmerHighlight = hexToRgba(accentColor, 0.14);
    const angleDeg = 90 + safeAngle;
    return {
      borderRadius: `${safeRadius}px`,
      backgroundColor: '#161922',
      backgroundImage: reducedMotion
        ? 'linear-gradient(90deg, rgba(255,255,255,0.02) 0%, rgba(255,255,255,0.05) 50%, rgba(255,255,255,0.02) 100%)'
        : `linear-gradient(${angleDeg}deg, rgba(22, 25, 34, 0) 0%, rgba(36, 42, 58, 0.55) 42%, ${shimmerHighlight} 50%, rgba(36, 42, 58, 0.55) 58%, rgba(22, 25, 34, 0) 100%)`,
      backgroundSize: '240% 100%',
      backgroundPosition: 'var(--shimmer-pct, 50%) 0%',
      border: '1px solid rgba(42, 47, 64, 0.55)',
    };
  }, [accentColor, safeAngle, safeRadius, reducedMotion]);

  const handleToggleHydrate = () => {
    const next = !isHydrated;
    setIsHydrated(next);
    onHydrateChange?.(next);
  };

  const transitionClass = reducedMotion
    ? 'transition-none'
    : 'transition-[opacity,transform,filter] duration-300 ease-out';

  return (
    <div
      ref={stageRef}
      className={`w-full max-w-[640px] rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl overflow-hidden ${className}`}
    >
      {/* Operate-Mode Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#12151E] px-4 py-2.5 select-none">
        <div className="flex items-center gap-1 rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5">
          {VARIANT_OPTIONS.map((opt) => {
            const active = activeVariant === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActiveVariant(opt.id)}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#192338] text-[#ECEEF2]'
                    : 'text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[10.5px] tabular-nums text-[#636875]">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: isHydrated ? '#22C55E' : accentColor }}
            />
            <span>{isHydrated ? 'HYDRATED · 24ms' : `SHIMMER · ${safeSpeed.toFixed(2)}x`}</span>
          </span>

          <button
            type="button"
            onClick={handleToggleHydrate}
            aria-pressed={isHydrated}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 hover:bg-[#1C202B] cursor-pointer"
          >
            {isHydrated ? (
              <>
                <RefreshCw className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
                <span>Show Skeleton</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.6} />
                <span>Hydrate Content</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Matched-Stack Crossfade Stage */}
      <div className="grid p-5 bg-[#0A0B0E]/60">
        {/* Skeleton Layer */}
        <div
          aria-hidden={isHydrated}
          className={`col-start-1 row-start-1 ${transitionClass} ${
            isHydrated
              ? 'pointer-events-none opacity-0 scale-[0.985] blur-[2px]'
              : 'opacity-100 scale-100 blur-0'
          }`}
        >
          {activeVariant === 'card' && (
            <div className="rounded-lg border border-[#1E2230] bg-[#0F1117] p-4 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 shrink-0" style={boneStyle} />
                  <div className="space-y-2">
                    <div className="h-3.5 w-40" style={boneStyle} />
                    <div className="h-2.5 w-28" style={boneStyle} />
                  </div>
                </div>
                <div className="h-6 w-20 shrink-0" style={boneStyle} />
              </div>

              <div className="space-y-2 pt-1">
                <div className="h-2.5 w-full" style={boneStyle} />
                <div className="h-2.5 w-11/12" style={boneStyle} />
                <div className="h-2.5 w-3/4" style={boneStyle} />
              </div>

              <div className="grid grid-cols-3 gap-2.5 pt-1">
                <div className="h-12 w-full" style={boneStyle} />
                <div className="h-12 w-full" style={boneStyle} />
                <div className="h-12 w-full" style={boneStyle} />
              </div>

              <div className="flex items-center justify-between border-t border-[#1E2230] pt-3">
                <div className="h-3 w-28" style={boneStyle} />
                <div className="flex gap-2">
                  <div className="h-7 w-20" style={boneStyle} />
                  <div className="h-7 w-24" style={boneStyle} />
                </div>
              </div>
            </div>
          )}

          {activeVariant === 'list' && (
            <div className="divide-y divide-[#1E2230] rounded-lg border border-[#1E2230] bg-[#0F1117]">
              {WORKER_ROWS.map((row) => (
                <div key={row.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-8 w-8 shrink-0" style={{ ...boneStyle, borderRadius: `${Math.min(safeRadius, 999)}px` }} />
                    <div className="space-y-1.5 min-w-0">
                      <div className="h-3 w-36" style={boneStyle} />
                      <div className="h-2.5 w-24" style={boneStyle} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="h-5 w-14" style={boneStyle} />
                    <div className="h-5 w-12" style={boneStyle} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeVariant === 'analytics' && (
            <div className="rounded-lg border border-[#1E2230] bg-[#0F1117] p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2 rounded-md border border-[#1E2230] bg-[#12151E] p-3">
                  <div className="h-2.5 w-24" style={boneStyle} />
                  <div className="h-6 w-28" style={boneStyle} />
                </div>
                <div className="space-y-2 rounded-md border border-[#1E2230] bg-[#12151E] p-3">
                  <div className="h-2.5 w-24" style={boneStyle} />
                  <div className="h-6 w-24" style={boneStyle} />
                </div>
              </div>

              <div className="flex h-28 items-end justify-between gap-2.5 rounded-md border border-[#1E2230] bg-[#12151E] px-4 py-3">
                {THROUGHPUT_BARS.map((height, idx) => (
                  <div key={`sk-bar-${idx}`} className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end">
                    <div
                      className="w-full"
                      style={{ ...boneStyle, height: `${height}%` }}
                    />
                    <div className="h-2 w-6" style={boneStyle} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Hydrated Live Content Layer */}
        <div
          aria-hidden={!isHydrated}
          className={`col-start-1 row-start-1 ${transitionClass} ${
            isHydrated
              ? 'opacity-100 scale-100 blur-0'
              : 'pointer-events-none opacity-0 scale-[0.985] blur-[2px]'
          }`}
        >
          {activeVariant === 'card' && (
            <div className="rounded-lg border border-[#1E2230] bg-[#0F1117] p-4 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#2A2F40] bg-[#161922]"
                    style={{ borderColor: hexToRgba(accentColor, 0.45) }}
                  >
                    <Server className="h-4.5 w-4.5" style={{ color: accentColor }} strokeWidth={1.6} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-[13.5px] font-semibold text-[#ECEEF2]">
                        Edge Gateway Cluster
                      </h3>
                      <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6]">
                        rev-4821
                      </span>
                    </div>
                    <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-[#636875]">
                      <GitBranch className="h-3 w-3" strokeWidth={1.5} />
                      <span>main · us-east-1a</span>
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#22C55E]/30 bg-[#22C55E]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#22C55E]">
                  <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                  <span>Healthy</span>
                </span>
              </div>

              <p className="text-[12.5px] leading-relaxed text-[#9499A6]">
                Multi-region HTTP/3 ingress mesh calibrated for sub-15ms cold routing with
                deterministic fallback pools and zero-downtime canary drainage.
              </p>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-md border border-[#1E2230] bg-[#141720] px-3 py-2">
                  <div className="text-[10.5px] text-[#636875]">P99 Latency</div>
                  <div className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums text-[#ECEEF2]">
                    12.4 ms
                  </div>
                </div>
                <div className="rounded-md border border-[#1E2230] bg-[#141720] px-3 py-2">
                  <div className="text-[10.5px] text-[#636875]">Requests / s</div>
                  <div className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums text-[#ECEEF2]">
                    44.8k
                  </div>
                </div>
                <div className="rounded-md border border-[#1E2230] bg-[#141720] px-3 py-2">
                  <div className="text-[10.5px] text-[#636875]">Availability</div>
                  <div className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums text-[#22C55E]">
                    99.99%
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#1E2230] pt-3">
                <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#636875]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
                  <span>TLS 1.3 Verified</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleHydrate}
                    className="h-7 rounded border border-[#2A2F40] bg-[#161922] px-2.5 text-[11.5px] font-medium text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
                  >
                    Re-Stream
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-7 items-center gap-1 rounded px-2.5 text-[11.5px] font-medium text-white cursor-pointer"
                    style={{ backgroundColor: accentColor }}
                  >
                    <span>Inspect Node</span>
                    <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeVariant === 'list' && (
            <div className="divide-y divide-[#1E2230] rounded-lg border border-[#1E2230] bg-[#0F1117]">
              {WORKER_ROWS.map((row) => (
                <div key={row.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
                    >
                      <Cpu className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-mono text-[12px] font-medium text-[#ECEEF2]">
                        {row.name}
                      </div>
                      <div className="truncate text-[11px] text-[#636875]">{row.region}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[#9499A6]">
                      {row.load}
                    </span>
                    <span className="rounded border border-[#22C55E]/30 bg-[#22C55E]/10 px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[#22C55E]">
                      {row.latency}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeVariant === 'analytics' && (
            <div className="rounded-lg border border-[#1E2230] bg-[#0F1117] p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-md border border-[#1E2230] bg-[#12151E] p-3">
                  <div className="flex items-center justify-between text-[11px] text-[#636875]">
                    <span>Weekly Cache Hit</span>
                    <Layers className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
                  </div>
                  <div className="mt-1 font-mono text-[18px] font-semibold tabular-nums text-[#ECEEF2]">
                    96.4%
                  </div>
                </div>
                <div className="rounded-md border border-[#1E2230] bg-[#12151E] p-3">
                  <div className="flex items-center justify-between text-[11px] text-[#636875]">
                    <span>Burst Throughput</span>
                    <Activity className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.5} />
                  </div>
                  <div className="mt-1 font-mono text-[18px] font-semibold tabular-nums text-[#ECEEF2]">
                    1.92 GB/s
                  </div>
                </div>
              </div>

              <div className="flex h-28 items-end justify-between gap-2.5 rounded-md border border-[#1E2230] bg-[#12151E] px-4 py-3">
                {THROUGHPUT_BARS.map((height, idx) => (
                  <div key={THROUGHPUT_DAYS[idx]} className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end">
                    <div
                      className="w-full rounded-t transition-all duration-300"
                      style={{
                        height: `${height}%`,
                        background:
                          idx === THROUGHPUT_BARS.length - 1
                            ? accentColor
                            : hexToRgba(accentColor, 0.35),
                        border: `1px solid ${hexToRgba(accentColor, 0.55)}`,
                      }}
                    />
                    <span className="font-mono text-[10px] text-[#636875]">
                      {THROUGHPUT_DAYS[idx]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
