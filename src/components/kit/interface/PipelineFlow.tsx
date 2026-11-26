import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Cpu,
  Database,
  Download,
  Pause,
  Play,
  Rocket,
} from 'lucide-react';

export interface PipelineFlowProps {
  /** Velocity multiplier for animated data pulses along Bezier paths */
  pulseSpeed?: number;
  /** Pause data pulse flow animation */
  paused?: boolean;
  /** Display throughput, p95 latency, and buffer utilization metrics */
  showMetrics?: boolean;
  /** Accent highlight color for active edges, pulses, and selected node */
  accentColor?: string;
  /** Optional container className */
  className?: string;
}

type NodeId = 'ingest' | 'transform' | 'index' | 'deploy';

interface PipelineNodeSpec {
  id: NodeId;
  label: string;
  subtitle: string;
  endpoint: string;
  x: number;
  y: number;
  throughput: string;
  latency: string;
  bufferPct: number;
  description: string;
}

interface BezierEdgeSpec {
  id: string;
  from: NodeId;
  to: NodeId;
  p0: [number, number];
  p1: [number, number];
  p2: [number, number];
  p3: [number, number];
  dashed?: boolean;
  pulseCount: number;
  phaseOffset: number;
  speedMul: number;
}

const NODE_W = 132;
const NODE_H = 56;

const PIPELINE_NODES: PipelineNodeSpec[] = [
  {
    id: 'ingest',
    label: 'Ingest',
    subtitle: 'gRPC Stream',
    endpoint: 'edge.ingest/v2',
    x: 84,
    y: 118,
    throughput: '14.2k/s',
    latency: '2.1 ms',
    bufferPct: 64,
    description: 'Terminates TLS frames, validates binary protobuf envelopes, and batches ingress frames.',
  },
  {
    id: 'transform',
    label: 'Transform',
    subtitle: 'WASM Worker',
    endpoint: 'worker.wasm/norm',
    x: 280,
    y: 68,
    throughput: '13.9k/s',
    latency: '4.8 ms',
    bufferPct: 76,
    description: 'Executes deterministic schema normalization and dense feature tokenization in isolate.',
  },
  {
    id: 'index',
    label: 'Index',
    subtitle: 'HNSW Shard',
    endpoint: 'vector.shard-04',
    x: 476,
    y: 146,
    throughput: '11.4k/s',
    latency: '7.3 ms',
    bufferPct: 82,
    description: 'Commits quantized embeddings to replicated graph partitions with WAL durability.',
  },
  {
    id: 'deploy',
    label: 'Deploy',
    subtitle: 'Edge Commit',
    endpoint: 'cdn.manifest/prod',
    x: 674,
    y: 94,
    throughput: '11.4k/s',
    latency: '1.6 ms',
    bufferPct: 48,
    description: 'Publishes atomic routing manifests across global edge PoPs with zero-downtime swap.',
  },
];

const PIPELINE_EDGES: BezierEdgeSpec[] = [
  {
    id: 'edge-ingest-transform',
    from: 'ingest',
    to: 'transform',
    p0: [150, 118],
    p1: [194, 118],
    p2: [170, 68],
    p3: [214, 68],
    pulseCount: 2,
    phaseOffset: 0.0,
    speedMul: 1.0,
  },
  {
    id: 'edge-transform-index',
    from: 'transform',
    to: 'index',
    p0: [346, 68],
    p1: [396, 68],
    p2: [362, 146],
    p3: [410, 146],
    pulseCount: 2,
    phaseOffset: 0.35,
    speedMul: 0.92,
  },
  {
    id: 'edge-index-deploy',
    from: 'index',
    to: 'deploy',
    p0: [542, 146],
    p1: [586, 146],
    p2: [564, 94],
    p3: [608, 94],
    pulseCount: 2,
    phaseOffset: 0.65,
    speedMul: 1.05,
  },
  {
    id: 'edge-transform-deploy-tap',
    from: 'transform',
    to: 'deploy',
    p0: [280, 40],
    p1: [360, 10],
    p2: [590, 12],
    p3: [674, 66],
    dashed: true,
    pulseCount: 1,
    phaseOffset: 0.18,
    speedMul: 0.72,
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function evalCubicBezier(edge: BezierEdgeSpec, t: number): { x: number; y: number } {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  const a = mt2 * mt;
  const b = 3 * mt2 * t;
  const c = 3 * mt * t2;
  const d = t2 * t;

  return {
    x: a * edge.p0[0] + b * edge.p1[0] + c * edge.p2[0] + d * edge.p3[0],
    y: a * edge.p0[1] + b * edge.p1[1] + c * edge.p2[1] + d * edge.p3[1],
  };
}

function edgeToSvgPath(edge: BezierEdgeSpec): string {
  return `M ${edge.p0[0]} ${edge.p0[1]} C ${edge.p1[0]} ${edge.p1[1]}, ${edge.p2[0]} ${edge.p2[1]}, ${edge.p3[0]} ${edge.p3[1]}`;
}

function renderNodeIcon(id: NodeId, color: string) {
  const cls = 'h-3.5 w-3.5 shrink-0';
  switch (id) {
    case 'ingest':
      return <Download className={cls} style={{ color }} strokeWidth={1.5} />;
    case 'transform':
      return <Cpu className={cls} style={{ color }} strokeWidth={1.5} />;
    case 'index':
      return <Database className={cls} style={{ color }} strokeWidth={1.5} />;
    case 'deploy':
      return <Rocket className={cls} style={{ color }} strokeWidth={1.5} />;
  }
}

export const PipelineFlow: React.FC<PipelineFlowProps> = ({
  pulseSpeed = 1.0,
  paused = false,
  showMetrics = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const [selectedId, setSelectedId] = useState<NodeId>('transform');
  const [localPaused, setLocalPaused] = useState<boolean>(paused);

  const pulseRefs = useRef<(SVGGElement | null)[]>([]);
  const phaseRef = useRef<number>(0);

  useEffect(() => {
    setLocalPaused(paused);
  }, [paused]);

  const pulseSlots = useMemo(() => {
    const slots: { edge: BezierEdgeSpec; localOffset: number }[] = [];
    for (const edge of PIPELINE_EDGES) {
      for (let i = 0; i < edge.pulseCount; i += 1) {
        slots.push({
          edge,
          localOffset: edge.phaseOffset + i / edge.pulseCount,
        });
      }
    }
    return slots;
  }, []);

  const applyPulses = useCallback(
    (phase: number) => {
      for (let i = 0; i < pulseSlots.length; i += 1) {
        const g = pulseRefs.current[i];
        if (!g) continue;
        const slot = pulseSlots[i];
        const t = ((phase * slot.edge.speedMul + slot.localOffset) % 1 + 1) % 1;
        const pos = evalCubicBezier(slot.edge, t);
        const tailPos = evalCubicBezier(slot.edge, Math.max(0, t - 0.045));
        const dx = pos.x - tailPos.x;
        const dy = pos.y - tailPos.y;
        const angle = Math.atan2(dy, dx) * (180 / Math.PI);
        const edgeFade = Math.sin(Math.min(1, Math.max(0, t)) * Math.PI);
        const opacity = 0.25 + edgeFade * 0.75;

        g.setAttribute(
          'transform',
          `translate(${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}) rotate(${angle.toFixed(1)})`,
        );
        g.setAttribute('opacity', opacity.toFixed(3));
      }
    },
    [pulseSlots],
  );

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let reduced = prefersReducedMotion();

    applyPulses(phaseRef.current);

    const tick = (now: number) => {
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (document.hidden || localPaused || reduced) {
        rafId = 0;
        return;
      }

      phaseRef.current = (phaseRef.current + dt * 0.42 * Math.max(0.1, pulseSpeed)) % 1000;
      applyPulses(phaseRef.current);
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId || document.hidden || localPaused || reduced) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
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
      if (reduced) {
        stopLoop();
        applyPulses(0.45);
      } else {
        startLoop();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    mediaQuery?.addEventListener('change', onMotionChange);

    if (!localPaused && !reduced && !document.hidden) {
      startLoop();
    }

    return () => {
      stopLoop();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      mediaQuery?.removeEventListener('change', onMotionChange);
    };
  }, [localPaused, pulseSpeed, applyPulses]);

  const selectedNode = useMemo(
    () => PIPELINE_NODES.find((n) => n.id === selectedId) ?? PIPELINE_NODES[0],
    [selectedId],
  );

  return (
    <div
      className={`flex w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-[#1E2230] bg-[#0F1117] select-none ${className}`}
    >
      {/* Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0C0E14] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Activity className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-medium tracking-tight text-[#ECEEF2]">
            PIPELINE // VECTOR-SYNC-04
          </span>
          <span className="rounded border border-[#1E2230] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6]">
            {localPaused ? 'PAUSED' : 'STREAMING'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {showMetrics && (
            <span className="hidden sm:inline font-mono text-[11px] tabular-nums text-[#636875]">
              e2e p95 <span className="text-[#ECEEF2]">15.8 ms</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => setLocalPaused((p) => !p)}
            aria-label={localPaused ? 'Play pipeline flow' : 'Pause pipeline flow'}
            className="flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] cursor-pointer"
          >
            {localPaused ? (
              <>
                <Play className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
                <span>Play</span>
              </>
            ) : (
              <>
                <Pause className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
                <span>Pause</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* SVG Node Topology Canvas */}
      <div className="relative bg-[#0A0B0E] px-3 py-4">
        <svg
          viewBox="0 0 760 205"
          className="block h-auto w-full"
          role="img"
          aria-label="Interactive pipeline architecture from Ingest to Deploy"
        >
          {/* Subtle architectural dot pattern */}
          <defs>
            <pattern id="pipeline-dots" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="0.8" fill="#1E2230" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="760" height="205" fill="url(#pipeline-dots)" opacity="0.6" />

          {/* Cubic Bezier Connections */}
          {PIPELINE_EDGES.map((edge) => {
            const connected = edge.from === selectedId || edge.to === selectedId;
            return (
              <g key={edge.id}>
                <path
                  d={edgeToSvgPath(edge)}
                  fill="none"
                  stroke={connected ? accentColor : '#2A2F40'}
                  strokeOpacity={connected ? 0.72 : 0.85}
                  strokeWidth={connected ? 1.8 : 1.3}
                  strokeDasharray={edge.dashed ? '4 5' : undefined}
                />
              </g>
            );
          })}

          {/* Animated Data Pulses along Cubic Beziers */}
          {pulseSlots.map((slot, idx) => (
            <g
              key={`pulse-${slot.edge.id}-${idx}`}
              ref={(el) => {
                pulseRefs.current[idx] = el;
              }}
            >
              <line
                x1="-12"
                y1="0"
                x2="0"
                y2="0"
                stroke={accentColor}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeOpacity="0.45"
              />
              <circle cx="0" cy="0" r="4.5" fill={accentColor} fillOpacity="0.24" />
              <circle cx="0" cy="0" r="2.3" fill="#ECEEF2" />
            </g>
          ))}

          {/* Interactive Stage Nodes */}
          {PIPELINE_NODES.map((node) => {
            const active = node.id === selectedId;
            const left = node.x - NODE_W / 2;
            const top = node.y - NODE_H / 2;
            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-pressed={active}
                aria-label={`Inspect ${node.label} stage`}
                onClick={() => setSelectedId(node.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(node.id);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                {/* Selection Halo */}
                {active && (
                  <rect
                    x={left - 3}
                    y={top - 3}
                    width={NODE_W + 6}
                    height={NODE_H + 6}
                    rx={9}
                    fill="none"
                    stroke={accentColor}
                    strokeOpacity={0.35}
                    strokeWidth={1.5}
                  />
                )}

                {/* Node Chassis */}
                <rect
                  x={left}
                  y={top}
                  width={NODE_W}
                  height={NODE_H}
                  rx={7}
                  fill={active ? '#161B28' : '#0F1117'}
                  stroke={active ? accentColor : '#2A2F40'}
                  strokeWidth={active ? 1.5 : 1}
                />

                {/* Input / Output Ports */}
                <circle
                  cx={left}
                  cy={node.y}
                  r={3}
                  fill={active ? accentColor : '#2A2F40'}
                  stroke="#0A0B0E"
                  strokeWidth={1}
                />
                <circle
                  cx={left + NODE_W}
                  cy={node.y}
                  r={3}
                  fill={active ? accentColor : '#2A2F40'}
                  stroke="#0A0B0E"
                  strokeWidth={1}
                />

                {/* Title & Subtitle */}
                <text
                  x={left + 14}
                  y={top + 23}
                  fill="#ECEEF2"
                  fontSize="12.5"
                  fontWeight="600"
                  className="font-sans pointer-events-none"
                >
                  {node.label}
                </text>
                <text
                  x={left + 14}
                  y={top + 41}
                  fill="#9499A6"
                  fontSize="10"
                  className="font-mono pointer-events-none"
                >
                  {node.subtitle}
                </text>

                {/* Status Indicator Dot */}
                <circle
                  cx={left + NODE_W - 14}
                  cy={top + 20}
                  r={3}
                  fill={localPaused ? '#636875' : active ? accentColor : '#22C55E'}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Inspector Readout */}
      <div className="border-t border-[#1E2230] bg-[#0F1117] px-4 py-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#161922]">
                {renderNodeIcon(selectedNode.id, accentColor)}
              </div>
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                {selectedNode.label} Stage
              </span>
              <span className="rounded border border-[#1E2230] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6]">
                {selectedNode.endpoint}
              </span>
            </div>
            <p className="text-[11.5px] leading-relaxed text-[#9499A6]">
              {selectedNode.description}
            </p>
          </div>

          {showMetrics && (
            <div className="grid shrink-0 grid-cols-3 gap-2">
              <div className="rounded border border-[#1E2230] bg-[#0A0B0E] px-2.5 py-1.5">
                <div className="text-[10px] text-[#636875]">Throughput</div>
                <div className="font-mono text-[11.5px] font-medium tabular-nums text-[#ECEEF2]">
                  {selectedNode.throughput}
                </div>
              </div>
              <div className="rounded border border-[#1E2230] bg-[#0A0B0E] px-2.5 py-1.5">
                <div className="text-[10px] text-[#636875]">P95 Latency</div>
                <div className="font-mono text-[11.5px] font-medium tabular-nums text-[#ECEEF2]">
                  {selectedNode.latency}
                </div>
              </div>
              <div className="rounded border border-[#1E2230] bg-[#0A0B0E] px-2.5 py-1.5">
                <div className="text-[10px] text-[#636875]">Buffer Load</div>
                <div className="flex items-center gap-1.5">
                  <span
                    className="font-mono text-[11.5px] font-medium tabular-nums"
                    style={{ color: accentColor }}
                  >
                    {selectedNode.bufferPct}%
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
