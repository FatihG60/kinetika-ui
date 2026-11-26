import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Pause,
  Play,
  Plus,
  ShieldCheck,
} from 'lucide-react';

export type AnimatedListEventKind = 'success' | 'compute' | 'network' | 'security' | 'warning';

export interface AnimatedListItem {
  /** Unique identifier for the event template */
  id: string;
  /** Primary event headline */
  title: string;
  /** Concise subsystem or diagnostic detail */
  detail: string;
  /** Subsystem tag badge */
  tag: string;
  /** Compact telemetry value (latency, throughput, delta) */
  metric: string;
  /** Visual icon category */
  kind?: AnimatedListEventKind;
}

export interface AnimatedListProps {
  /** Pool of telemetry events streamed into the list */
  items?: AnimatedListItem[];
  /** Maximum active stacked rows displayed simultaneously */
  maxVisible?: number;
  /** Stream cadence interval in milliseconds */
  intervalMs?: number;
  /** Enable automatic event streaming on mount */
  autoStream?: boolean;
  /** Accent highlight color for live indicator and active badges */
  accentColor?: string;
  /** Display Pause/Resume and Add Event controls in header */
  showControls?: boolean;
  /** Optional container className */
  className?: string;
}

export const DEFAULT_LIST_EVENTS: AnimatedListItem[] = [
  {
    id: 'evt-edge-sync',
    title: 'Edge Worker Ready',
    detail: 'Frankfurt PoP warm isolate initialized',
    tag: 'RUNTIME',
    metric: '4.2ms',
    kind: 'success',
  },
  {
    id: 'evt-vector-idx',
    title: 'Vector Index Synced',
    detail: 'HNSW shard-04 committed 12,480 vectors',
    tag: 'INDEX',
    metric: '18.6ms',
    kind: 'compute',
  },
  {
    id: 'evt-tls-verify',
    title: 'TLS Handshake Verified',
    detail: 'mTLS rotation confirmed across ingress',
    tag: 'AUTH',
    metric: '1.9ms',
    kind: 'security',
  },
  {
    id: 'evt-stream-bus',
    title: 'Telemetry Stream Active',
    detail: 'gRPC frame buffer stabilized at 60 Hz',
    tag: 'INGEST',
    metric: '940/s',
    kind: 'network',
  },
  {
    id: 'evt-cache-warm',
    title: 'Shader Cache Warmed',
    detail: 'Precompiled 14 fragment pipelines',
    tag: 'GPU',
    metric: '0.8ms',
    kind: 'compute',
  },
  {
    id: 'evt-burst-guard',
    title: 'Spike Load Balanced',
    detail: 'Rerouted 12% burst traffic to secondary pool',
    tag: 'TRAFFIC',
    metric: 'p95 21ms',
    kind: 'warning',
  },
  {
    id: 'evt-snap-commit',
    title: 'Snapshot Persisted',
    detail: 'Immutable state checkpoint written to WAL',
    tag: 'STORAGE',
    metric: '6.4ms',
    kind: 'success',
  },
  {
    id: 'evt-policy-pass',
    title: 'Schema Guard Passed',
    detail: 'Strict payload validation zero violations',
    tag: 'POLICY',
    metric: '0 err',
    kind: 'security',
  },
];

interface LiveRow {
  instanceKey: string;
  item: AnimatedListItem;
  timestampLabel: string;
  exiting: boolean;
}

interface RowSpringState {
  y: number;
  vy: number;
  scale: number;
  vScale: number;
  opacity: number;
  vOpacity: number;
}

const ROW_HEIGHT = 60;
const ROW_GAP = 8;
const SLOT_PITCH = ROW_HEIGHT + ROW_GAP;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function renderKindIcon(kind: AnimatedListEventKind | undefined, accentColor: string) {
  const cls = 'h-4 w-4 shrink-0';
  switch (kind) {
    case 'success':
      return <CheckCircle2 className={cls} style={{ color: '#22C55E' }} strokeWidth={1.5} />;
    case 'compute':
      return <Cpu className={cls} style={{ color: accentColor }} strokeWidth={1.5} />;
    case 'security':
      return <ShieldCheck className={cls} style={{ color: '#60A5FA' }} strokeWidth={1.5} />;
    case 'warning':
      return <AlertTriangle className={cls} style={{ color: '#F59E0B' }} strokeWidth={1.5} />;
    case 'network':
    default:
      return <Activity className={cls} style={{ color: accentColor }} strokeWidth={1.5} />;
  }
}

export const AnimatedList: React.FC<AnimatedListProps> = ({
  items = DEFAULT_LIST_EVENTS,
  maxVisible = 5,
  intervalMs = 1800,
  autoStream = true,
  accentColor = '#3B82F6',
  showControls = true,
  className = '',
}) => {
  const pool = useMemo(
    () => (items.length > 0 ? items : DEFAULT_LIST_EVENTS),
    [items],
  );
  const clampedMax = Math.max(2, Math.min(8, Math.round(maxVisible)));

  const seqRef = useRef<number>(clampedMax);
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const springMapRef = useRef<Map<string, RowSpringState>>(new Map());
  const rowsMetaRef = useRef<LiveRow[]>([]);

  const [streaming, setStreaming] = useState<boolean>(autoStream);
  const [rows, setRows] = useState<LiveRow[]>(() => {
    const initial: LiveRow[] = [];
    for (let i = 0; i < clampedMax; i += 1) {
      const item = pool[i % pool.length];
      const key = `row-init-${i}`;
      initial.push({
        instanceKey: key,
        item,
        timestampLabel: i === 0 ? 'just now' : `-${i * 2}s`,
        exiting: false,
      });
    }
    return initial;
  });

  useEffect(() => {
    setStreaming(autoStream);
  }, [autoStream]);

  // Keep rowsMetaRef synchronized outside state updater
  useEffect(() => {
    rowsMetaRef.current = rows;
  }, [rows]);

  // Trim active list if maxVisible shrinks dynamically
  useEffect(() => {
    setRows((prev) => {
      let activeCount = 0;
      const next = prev.map((row) => {
        if (!row.exiting) {
          activeCount += 1;
          if (activeCount > clampedMax) {
            return { ...row, exiting: true };
          }
        }
        return row;
      });
      return next;
    });
  }, [clampedMax]);

  const pushNextEvent = useCallback(() => {
    const nextSeq = seqRef.current + 1;
    seqRef.current = nextSeq;

    const item = pool[nextSeq % pool.length];
    const key = `row-${nextSeq}-${item.id}`;
    const secLabel = `${String((nextSeq * 3) % 60).padStart(2, '0')}`;

    springMapRef.current.set(key, {
      y: -36,
      vy: 0,
      scale: 0.94,
      vScale: 0,
      opacity: 0,
      vOpacity: 0,
    });

    setRows((prev) => {
      const fresh: LiveRow = {
        instanceKey: key,
        item,
        timestampLabel: `T+${secLabel}s`,
        exiting: false,
      };
      const updated = [fresh, ...prev];
      let activeSeen = 0;
      const result: LiveRow[] = [];
      for (let i = 0; i < updated.length; i += 1) {
        const entry = updated[i];
        if (!entry.exiting) {
          activeSeen += 1;
          if (activeSeen > clampedMax) {
            result.push({ ...entry, exiting: true });
          } else {
            result.push(entry);
          }
        } else if (i < clampedMax + 2) {
          result.push(entry);
        }
      }
      return result;
    });
  }, [pool, clampedMax]);

  // Timed event stream with visibility pause
  useEffect(() => {
    if (!streaming) return undefined;
    const delay = Math.max(400, intervalMs);
    const id = window.setInterval(() => {
      if (!document.hidden) {
        pushNextEvent();
      }
    }, delay);

    return () => window.clearInterval(id);
  }, [streaming, intervalMs, pushNextEvent]);

  // Spring physics compositor loop (zero per-frame React re-renders)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let reduced = prefersReducedMotion();

    const applyInitialSprings = () => {
      const current = rowsMetaRef.current;
      let activeIdx = 0;
      for (let i = 0; i < current.length; i += 1) {
        const r = current[i];
        if (!springMapRef.current.has(r.instanceKey)) {
          const targetY = r.exiting ? clampedMax * SLOT_PITCH + 12 : activeIdx * SLOT_PITCH;
          springMapRef.current.set(r.instanceKey, {
            y: targetY,
            vy: 0,
            scale: r.exiting ? 0.95 : 1,
            vScale: 0,
            opacity: r.exiting ? 0 : 1,
            vOpacity: 0,
          });
        }
        if (!r.exiting) activeIdx += 1;
      }
    };

    applyInitialSprings();

    const stepPhysics = (now: number) => {
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (document.hidden) {
        rafId = 0;
        return;
      }

      const current = rowsMetaRef.current;
      let activeIdx = 0;
      const keysToPrune: string[] = [];

      const stiffness = 240;
      const damping = 22;

      for (let i = 0; i < current.length; i += 1) {
        const r = current[i];
        const targetY = r.exiting ? clampedMax * SLOT_PITCH + 10 : activeIdx * SLOT_PITCH;
        const targetScale = r.exiting ? 0.94 : 1;
        const targetOpacity = r.exiting ? 0 : 1;
        if (!r.exiting) activeIdx += 1;

        let state = springMapRef.current.get(r.instanceKey);
        if (!state) {
          state = {
            y: targetY,
            vy: 0,
            scale: targetScale,
            vScale: 0,
            opacity: targetOpacity,
            vOpacity: 0,
          };
          springMapRef.current.set(r.instanceKey, state);
        }

        if (reduced) {
          state.y = targetY;
          state.vy = 0;
          state.scale = targetScale;
          state.vScale = 0;
          state.opacity = targetOpacity;
          state.vOpacity = 0;
        } else {
          const ay = (targetY - state.y) * stiffness - state.vy * damping;
          state.vy += ay * dt;
          state.y += state.vy * dt;

          const as = (targetScale - state.scale) * stiffness - state.vScale * damping;
          state.vScale += as * dt;
          state.scale += state.vScale * dt;

          const ao = (targetOpacity - state.opacity) * 180 - state.vOpacity * 24;
          state.vOpacity += ao * dt;
          state.opacity = Math.max(0, Math.min(1, state.opacity + state.vOpacity * dt));
        }

        const el = rowRefs.current.get(r.instanceKey);
        if (el) {
          el.style.transform = `translate3d(0, ${state.y.toFixed(2)}px, 0) scale(${state.scale.toFixed(4)})`;
          el.style.opacity = state.opacity.toFixed(3);
        }

        if (r.exiting && state.opacity <= 0.015) {
          keysToPrune.push(r.instanceKey);
        }
      }

      if (keysToPrune.length > 0) {
        const pruneSet = new Set(keysToPrune);
        keysToPrune.forEach((k) => springMapRef.current.delete(k));
        setRows((prev) => prev.filter((row) => !pruneSet.has(row.instanceKey)));
      }

      rafId = requestAnimationFrame(stepPhysics);
    };

    const startLoop = () => {
      if (rafId || document.hidden) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(stepPhysics);
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const mediaQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onMotionChange = () => {
      reduced = prefersReducedMotion();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    mediaQuery?.addEventListener('change', onMotionChange);

    if (!document.hidden) {
      startLoop();
    }

    return () => {
      stopLoop();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      mediaQuery?.removeEventListener('change', onMotionChange);
    };
  }, [clampedMax]);

  const viewportHeight = clampedMax * SLOT_PITCH - ROW_GAP + 14;

  return (
    <div
      className={`flex w-full max-w-lg flex-col overflow-hidden rounded-lg border border-[#1E2230] bg-[#0F1117] select-none ${className}`}
    >
      {/* Header Bar */}
      <div className="flex h-10 items-center justify-between border-b border-[#1E2230] bg-[#0C0E14] px-3.5">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${streaming ? 'animate-pulse' : ''}`}
            style={{ backgroundColor: streaming ? accentColor : '#636875' }}
          />
          <span className="font-mono text-[11px] font-medium tracking-tight text-[#ECEEF2]">
            EVENT STREAM
          </span>
          <span className="rounded border border-[#1E2230] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
            {streaming ? 'LIVE' : 'PAUSED'}
          </span>
        </div>

        {showControls && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStreaming((prev) => !prev)}
              aria-label={streaming ? 'Pause event stream' : 'Resume event stream'}
              className="flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] cursor-pointer"
            >
              {streaming ? (
                <>
                  <Pause className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
                  <span>Resume</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={pushNextEvent}
              aria-label="Add event"
              className="flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] cursor-pointer"
            >
              <Plus className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
              <span>Add Event</span>
            </button>
          </div>
        )}
      </div>

      {/* Masked Spring Stream Viewport */}
      <div className="relative bg-[#0A0B0E] px-3.5 py-3">
        <div
          className="relative w-full overflow-hidden"
          style={{
            height: `${viewportHeight}px`,
            maskImage:
              'linear-gradient(to bottom, transparent 0%, #000 6%, #000 84%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, #000 6%, #000 84%, transparent 100%)',
          }}
        >
          {rows.map((row, idx) => (
            <div
              key={row.instanceKey}
              ref={(el) => {
                if (el) {
                  rowRefs.current.set(row.instanceKey, el);
                } else {
                  rowRefs.current.delete(row.instanceKey);
                }
              }}
              className="absolute right-0 left-0 flex h-[60px] items-center justify-between gap-3 rounded-md border border-[#1E2230] bg-[#0F1117] px-3 will-change-transform"
              style={{
                top: '6px',
                borderLeftColor: idx === 0 && !row.exiting ? accentColor : '#1E2230',
                borderLeftWidth: idx === 0 && !row.exiting ? '2px' : '1px',
              }}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#1E2230] bg-[#161922]">
                  {renderKindIcon(row.item.kind, accentColor)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[12.5px] font-medium text-[#ECEEF2]">
                      {row.item.title}
                    </span>
                    <span className="hidden sm:inline-block rounded border border-[#1E2230] bg-[#161922] px-1.5 py-0.2 font-mono text-[9.5px] text-[#636875]">
                      {row.item.tag}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-[#9499A6]">{row.item.detail}</p>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end font-mono tabular-nums">
                <span className="text-[11px] font-medium" style={{ color: accentColor }}>
                  {row.item.metric}
                </span>
                <span className="text-[10px] text-[#636875]">{row.timestampLabel}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
