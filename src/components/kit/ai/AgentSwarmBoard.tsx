import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  Clock,
  Cpu,
  Network,
  Radio,
  RotateCcw,
  Send,
  ShieldCheck,
  Terminal,
} from 'lucide-react';

export type SwarmWorkerStatus = 'WORKING' | 'WAITING' | 'DONE';

export type SwarmNodeId = 'coordinator' | 'planner' | 'coder' | 'verifier' | 'reviewer';

export interface SwarmWorkerNode {
  id: SwarmNodeId;
  name: string;
  role: string;
  status: SwarmWorkerStatus;
  ownedScope: string;
  currentTask: string;
  tokensUsed: number;
  latencyMs: number;
  lastMessage: string;
  x: number;
  y: number;
}

export interface SwarmEdge {
  id: string;
  from: SwarmNodeId;
  to: SwarmNodeId;
  label: string;
  kind: 'command' | 'handoff';
}

export interface AgentSwarmBoardProps {
  /** Velocity multiplier for animated message pulses along edges */
  pulseSpeed?: number;
  /** Automatically cycle simulated worker pulse stages */
  autoCycle?: boolean;
  /** Display protocol message labels along topology edges */
  showEdgeLabels?: boolean;
  /** Primary accent color for coordinator hub and active worker focus */
  accentColor?: string;
  /** Incrementing key to reset and replay the swarm broadcast cycle */
  replayKey?: number;
  /** Optional outer utility classes */
  className?: string;
}

const INITIAL_WORKERS: SwarmWorkerNode[] = [
  {
    id: 'coordinator',
    name: 'Coordinator',
    role: 'Orchestrator',
    status: 'WORKING',
    ownedScope: 'Swarm Board & Task Routing',
    currentTask: 'Dispatching Wave 8 agentic tasks and tracking peer handoffs',
    tokensUsed: 1420,
    latencyMs: 38,
    lastMessage: '@all [brief] Execute parallel module build & report to @coordinator',
    x: 340,
    y: 58,
  },
  {
    id: 'planner',
    name: 'Planner',
    role: 'Architecture',
    status: 'DONE',
    ownedScope: 'src/types/studio.ts',
    currentTask: 'Schema contracts & dependency graph locked',
    tokensUsed: 980,
    latencyMs: 145,
    lastMessage: '@coder [spec] Props interfaces & preset bounds verified',
    x: 92,
    y: 212,
  },
  {
    id: 'coder',
    name: 'Coder',
    role: 'Implementation',
    status: 'WORKING',
    ownedScope: 'src/components/kit/ai/*',
    currentTask: 'Authoring interactive Canvas 2D & SVG primitives',
    tokensUsed: 2640,
    latencyMs: 284,
    lastMessage: '@verifier Running incremental build on 8 exported symbols',
    x: 258,
    y: 212,
  },
  {
    id: 'verifier',
    name: 'Verifier',
    role: 'Type & Test',
    status: 'WORKING',
    ownedScope: 'tsc --noEmit & Runtime Guards',
    currentTask: 'Validating StrictMode purity & dt clamp invariants',
    tokensUsed: 1180,
    latencyMs: 192,
    lastMessage: '@reviewer Checking RAF lifecycle & reduced-motion fallbacks',
    x: 424,
    y: 212,
  },
  {
    id: 'reviewer',
    name: 'Reviewer',
    role: 'Gatekeeper',
    status: 'WAITING',
    ownedScope: 'Catalog & Diff Audit',
    currentTask: 'Waiting on @verifier sign-off before final merge check',
    tokensUsed: 540,
    latencyMs: 64,
    lastMessage: 'Standing by on seq #78 for verification report',
    x: 590,
    y: 212,
  },
];

const SWARM_EDGES: SwarmEdge[] = [
  { id: 'e-c-p', from: 'coordinator', to: 'planner', label: 'brief', kind: 'command' },
  { id: 'e-c-c', from: 'coordinator', to: 'coder', label: 'slice', kind: 'command' },
  { id: 'e-c-v', from: 'coordinator', to: 'verifier', label: 'audit', kind: 'command' },
  { id: 'e-c-r', from: 'coordinator', to: 'reviewer', label: 'gate', kind: 'command' },
  { id: 'e-p-c', from: 'planner', to: 'coder', label: 'spec', kind: 'handoff' },
  { id: 'e-c-v2', from: 'coder', to: 'verifier', label: 'patch', kind: 'handoff' },
  { id: 'e-v-r', from: 'verifier', to: 'reviewer', label: 'check', kind: 'handoff' },
];

const BROADCAST_TASKS = [
  'Sync StrictMode audit & verify ref initialization',
  'Run full schema validation & export symbol check',
  'Execute end-to-end telemetry pulse diagnostic',
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function statusPillColors(status: SwarmWorkerStatus): {
  bg: string;
  border: string;
  text: string;
  dot: string;
} {
  switch (status) {
    case 'WORKING':
      return {
        bg: 'rgba(59, 130, 246, 0.14)',
        border: 'rgba(59, 130, 246, 0.42)',
        text: '#60A5FA',
        dot: '#3B82F6',
      };
    case 'WAITING':
      return {
        bg: 'rgba(245, 158, 11, 0.12)',
        border: 'rgba(245, 158, 11, 0.36)',
        text: '#FBBF24',
        dot: '#F59E0B',
      };
    case 'DONE':
      return {
        bg: 'rgba(34, 197, 94, 0.14)',
        border: 'rgba(34, 197, 94, 0.38)',
        text: '#4ADE80',
        dot: '#22C55E',
      };
  }
}

function cubicPoint(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number },
  t: number,
): { x: number; y: number } {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

function getEdgeControlPoints(
  from: SwarmWorkerNode,
  to: SwarmWorkerNode,
  kind: 'command' | 'handoff',
) {
  if (kind === 'command') {
    const p0 = { x: from.x, y: from.y + 24 };
    const p3 = { x: to.x, y: to.y - 34 };
    const midY = (p0.y + p3.y) * 0.5;
    const p1 = { x: p0.x, y: midY };
    const p2 = { x: p3.x, y: midY };
    return { p0, p1, p2, p3 };
  }
  const p0 = { x: from.x + 56, y: from.y };
  const p3 = { x: to.x - 56, y: to.y };
  const arcY = from.y + 32;
  const p1 = { x: p0.x + 14, y: arcY };
  const p2 = { x: p3.x - 14, y: arcY };
  return { p0, p1, p2, p3 };
}

function renderNodeIcon(id: SwarmNodeId, color: string) {
  const cls = 'h-3.5 w-3.5 shrink-0';
  switch (id) {
    case 'coordinator':
      return <Network className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'planner':
      return <Cpu className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'coder':
      return <Terminal className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'verifier':
      return <ShieldCheck className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'reviewer':
      return <Bot className={cls} style={{ color }} strokeWidth={1.6} />;
  }
}

export const AgentSwarmBoard: React.FC<AgentSwarmBoardProps> = ({
  pulseSpeed = 1.0,
  autoCycle = true,
  showEdgeLabels = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const safeSpeed = Number.isFinite(pulseSpeed) ? Math.max(0.25, Math.min(3.0, pulseSpeed)) : 1.0;

  const [nodes, setNodes] = useState<SwarmWorkerNode[]>(INITIAL_WORKERS);
  const [selectedId, setSelectedId] = useState<SwarmNodeId>('coder');
  const [broadcastSeq, setBroadcastSeq] = useState<number>(77);
  const [broadcastWave, setBroadcastWave] = useState<number>(0);
  const [pulsePhase, setPulsePhase] = useState<number>(0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);
  const [boardLog, setBoardLog] = useState<string[]>([
    '#77 coordinator -> @all: Dispatched 4-worker parallel sprint',
    '#78 planner -> @coder: Interfaces & constraints locked',
    '#79 coder -> @verifier: Patch batch staged for tsc verification',
  ]);

  const phaseRef = useRef<number>(0);
  const waveRef = useRef<number>(0);
  const cycleTimerRef = useRef<number>(0);
  const cycleStageRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    setNodes(INITIAL_WORKERS);
    setBroadcastSeq(77);
    setBroadcastWave(1);
    waveRef.current = 1;
    cycleStageRef.current = 0;
  }, [replayKey]);

  const applyBroadcast = useCallback((seqNext: number, taskPrompt: string) => {
    setNodes((prev) =>
      prev.map((node) => {
        if (node.id === 'coordinator') {
          return {
            ...node,
            status: 'WORKING',
            tokensUsed: node.tokensUsed + 64,
            lastMessage: `@all #${seqNext}: ${taskPrompt}`,
          };
        }
        if (node.id === 'planner') {
          return {
            ...node,
            status: 'WORKING',
            tokensUsed: node.tokensUsed + 48,
            currentTask: `Re-evaluating constraints for #${seqNext}`,
            lastMessage: `@coordinator Ack #${seqNext}, refreshing plan graph`,
          };
        }
        if (node.id === 'coder') {
          return {
            ...node,
            status: 'WORKING',
            tokensUsed: node.tokensUsed + 92,
            currentTask: `Applying updates for #${seqNext}`,
          };
        }
        return {
          ...node,
          status: 'WAITING',
          currentTask: `Queued on #${seqNext} upstream output`,
        };
      }),
    );
    setBoardLog((prev) => [`#${seqNext} coordinator -> @all: ${taskPrompt}`, ...prev].slice(0, 5));
    waveRef.current = 1;
    setBroadcastWave(1);
  }, []);

  const handleBroadcastClick = () => {
    const nextSeq = broadcastSeq + 1;
    const taskPrompt = BROADCAST_TASKS[(nextSeq - 78) % BROADCAST_TASKS.length] ?? BROADCAST_TASKS[0];
    setBroadcastSeq(nextSeq);
    applyBroadcast(nextSeq, taskPrompt);
  };

  const handleCycleWorkerStatus = (id: SwarmNodeId) => {
    const order: SwarmWorkerStatus[] = ['WORKING', 'WAITING', 'DONE'];
    setNodes((prev) =>
      prev.map((n) => {
        if (n.id !== id) return n;
        const idx = order.indexOf(n.status);
        const nextStatus = order[(idx + 1) % order.length] ?? 'WORKING';
        return {
          ...n,
          status: nextStatus,
          tokensUsed: nextStatus === 'DONE' ? n.tokensUsed + 36 : n.tokensUsed,
        };
      }),
    );
  };

  useEffect(() => {
    if (reducedMotion) {
      setPulsePhase(0.45);
      setBroadcastWave(0);
      return undefined;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      phaseRef.current = (phaseRef.current + dt * 0.42 * safeSpeed) % 1;
      setPulsePhase(phaseRef.current);

      if (waveRef.current > 0) {
        waveRef.current = Math.max(0, waveRef.current - dt * 0.9);
        setBroadcastWave(waveRef.current);
      }

      if (autoCycle) {
        cycleTimerRef.current += dt * safeSpeed;
        if (cycleTimerRef.current >= 2.8) {
          cycleTimerRef.current = 0;
          cycleStageRef.current = (cycleStageRef.current + 1) % 4;
          const stage = cycleStageRef.current;
          setNodes((prev) =>
            prev.map((n) => {
              if (n.id === 'planner') {
                return { ...n, status: stage === 0 ? 'WORKING' : 'DONE' };
              }
              if (n.id === 'coder') {
                return {
                  ...n,
                  status: stage <= 1 ? 'WORKING' : 'DONE',
                  tokensUsed: stage === 1 ? n.tokensUsed + 24 : n.tokensUsed,
                };
              }
              if (n.id === 'verifier') {
                return {
                  ...n,
                  status: stage === 0 ? 'WAITING' : stage <= 2 ? 'WORKING' : 'DONE',
                };
              }
              if (n.id === 'reviewer') {
                return {
                  ...n,
                  status: stage < 2 ? 'WAITING' : stage === 2 ? 'WORKING' : 'DONE',
                };
              }
              return n;
            }),
          );
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [safeSpeed, autoCycle, reducedMotion]);

  const nodeMap = useMemo(() => {
    const map: Record<SwarmNodeId, SwarmWorkerNode> = {
      coordinator: nodes[0] ?? INITIAL_WORKERS[0],
      planner: nodes[1] ?? INITIAL_WORKERS[1],
      coder: nodes[2] ?? INITIAL_WORKERS[2],
      verifier: nodes[3] ?? INITIAL_WORKERS[3],
      reviewer: nodes[4] ?? INITIAL_WORKERS[4],
    };
    for (const n of nodes) {
      map[n.id] = n;
    }
    return map;
  }, [nodes]);

  const selectedNode = nodeMap[selectedId];
  const counts = useMemo(() => {
    const workers = nodes.filter((n) => n.id !== 'coordinator');
    return {
      working: workers.filter((n) => n.status === 'WORKING').length,
      waiting: workers.filter((n) => n.status === 'WAITING').length,
      done: workers.filter((n) => n.status === 'DONE').length,
    };
  }, [nodes]);

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Network className="h-3.5 w-3.5" strokeWidth={1.6} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">Agent Swarm Board</span>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[10px] text-[#9499A6] tabular-nums">
                {counts.working} WORKING · {counts.waiting} WAITING · {counts.done} DONE
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Click any node to inspect worker state · Broadcast Task dispatches @all pulses
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleBroadcastClick}
            className="flex h-7 items-center gap-1.5 rounded-md px-2.5 font-mono text-[11px] font-medium text-[#ECEEF2] transition-colors cursor-pointer"
            style={{
              backgroundColor: `${accentColor}24`,
              border: `1px solid ${accentColor}70`,
            }}
          >
            <Radio className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.7} />
            <span>Broadcast Task</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setNodes(INITIAL_WORKERS);
              setBroadcastSeq(77);
              waveRef.current = 1;
              setBroadcastWave(1);
            }}
            aria-label="Reset swarm topology"
            className="flex h-7 items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* SVG Swarm Topology */}
      <div className="overflow-x-auto bg-[#0A0B0E] px-2 pt-3 pb-2">
        <svg
          viewBox="0 0 680 286"
          className="h-auto min-w-[540px] w-full select-none"
          role="img"
          aria-label="Coordinator and 4 parallel workers swarm topology"
        >
          <defs>
            <pattern id={`grid-${uid}`} width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="12" cy="12" r="0.8" fill="#1E2230" />
            </pattern>
            <filter id={`glow-${uid}`} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect x="0" y="0" width="680" height="286" fill={`url(#grid-${uid})`} />

          {/* Broadcast Ripple Ring around Coordinator */}
          {broadcastWave > 0.02 && (
            <circle
              cx={nodeMap.coordinator.x}
              cy={nodeMap.coordinator.y}
              r={36 + (1 - broadcastWave) * 78}
              fill="none"
              stroke={accentColor}
              strokeWidth={1.5}
              strokeOpacity={broadcastWave * 0.65}
            />
          )}

          {/* Topology Edges & Animated Pulses */}
          {SWARM_EDGES.map((edge, idx) => {
            const fromNode = nodeMap[edge.from];
            const toNode = nodeMap[edge.to];
            const { p0, p1, p2, p3 } = getEdgeControlPoints(fromNode, toNode, edge.kind);
            const pathD = `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`;

            const isEdgeHighlighted =
              selectedId === edge.from || selectedId === edge.to;
            const isWorkingEdge =
              fromNode.status === 'WORKING' || toNode.status === 'WORKING';

            const strokeColor = isEdgeHighlighted
              ? accentColor
              : isWorkingEdge
                ? '#334155'
                : '#1E2230';

            const offset = (idx * 0.17) % 1;
            const t = (pulsePhase + offset) % 1;
            const pulsePt = cubicPoint(p0, p1, p2, p3, t);
            const labelPt = cubicPoint(p0, p1, p2, p3, edge.kind === 'command' ? 0.56 : 0.5);
            const pulseColor =
              edge.kind === 'command'
                ? accentColor
                : toNode.status === 'DONE'
                  ? '#22C55E'
                  : '#60A5FA';

            return (
              <g key={edge.id}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={isEdgeHighlighted ? 1.8 : 1.25}
                  strokeDasharray={edge.kind === 'handoff' ? '4 4' : undefined}
                  opacity={isEdgeHighlighted ? 0.95 : 0.72}
                />

                {(isWorkingEdge || broadcastWave > 0.05) && (
                  <circle
                    cx={pulsePt.x}
                    cy={pulsePt.y}
                    r={isEdgeHighlighted ? 3.8 : 3.0}
                    fill={pulseColor}
                    filter={`url(#glow-${uid})`}
                  />
                )}

                {showEdgeLabels && (
                  <g transform={`translate(${labelPt.x}, ${labelPt.y})`}>
                    <rect
                      x="-20"
                      y="-8"
                      width="40"
                      height="15"
                      rx="4"
                      fill="#0F1117"
                      stroke="#2A2F40"
                      strokeWidth="0.9"
                    />
                    <text
                      x="0"
                      y="2.5"
                      textAnchor="middle"
                      fill="#9499A6"
                      fontSize="8.5"
                      fontFamily="var(--font-mono)"
                    >
                      {edge.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Coordinator + 4 Worker Nodes */}
          {nodes.map((node) => {
            const isSelected = selectedId === node.id;
            const isCoordinator = node.id === 'coordinator';
            const cardW = isCoordinator ? 168 : 132;
            const cardH = isCoordinator ? 52 : 68;
            const x0 = node.x - cardW / 2;
            const y0 = node.y - cardH / 2;
            const pill = statusPillColors(node.status);

            return (
              <g
                key={node.id}
                transform={`translate(${x0}, ${y0})`}
                onClick={() => setSelectedId(node.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(node.id);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label={`Inspect ${node.name} worker`}
                className="cursor-pointer outline-none"
              >
                <rect
                  x="0"
                  y="0"
                  width={cardW}
                  height={cardH}
                  rx="8"
                  fill={isSelected ? '#161922' : '#0F1117'}
                  stroke={isSelected ? accentColor : '#2A2F40'}
                  strokeWidth={isSelected ? 1.6 : 1}
                />

                {/* Top accent bar */}
                <rect
                  x="1"
                  y="1"
                  width={cardW - 2}
                  height="2.5"
                  rx="2"
                  fill={isSelected ? accentColor : pill.dot}
                  opacity={isSelected ? 0.95 : 0.5}
                />

                {/* Name & Role */}
                <text
                  x="12"
                  y="21"
                  fill="#ECEEF2"
                  fontSize="11.5"
                  fontWeight="600"
                  fontFamily="var(--font-sans)"
                >
                  {node.name}
                </text>
                <text
                  x="12"
                  y="35"
                  fill="#636875"
                  fontSize="9.2"
                  fontFamily="var(--font-mono)"
                >
                  {node.role}
                </text>

                {/* Status Pill */}
                <g transform={`translate(${isCoordinator ? cardW - 70 : 12}, ${isCoordinator ? 15 : 44})`}>
                  <rect
                    x="0"
                    y="0"
                    width={isCoordinator ? 58 : 66}
                    height="16"
                    rx="4"
                    fill={pill.bg}
                    stroke={pill.border}
                    strokeWidth="0.9"
                  />
                  <circle cx="8" cy="8" r="2.6" fill={pill.dot} />
                  <text
                    x="15"
                    y="10.8"
                    fill={pill.text}
                    fontSize="8.2"
                    fontWeight="600"
                    fontFamily="var(--font-mono)"
                  >
                    {node.status}
                  </text>
                </g>

                {/* Latency readout on workers */}
                {!isCoordinator && (
                  <text
                    x={cardW - 10}
                    y="55"
                    textAnchor="end"
                    fill="#9499A6"
                    fontSize="8.5"
                    fontFamily="var(--font-mono)"
                  >
                    {node.latencyMs}ms
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Click-to-Inspect Worker Detail Drawer */}
      <div className="border-t border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#161922]">
              {renderNodeIcon(selectedNode.id, accentColor)}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[12px] font-semibold text-[#ECEEF2]">
                  @{selectedNode.id}
                </span>
                <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[9.5px] text-[#9499A6]">
                  {selectedNode.ownedScope}
                </span>
              </div>
              <p className="mt-0.5 text-[11.5px] text-[#9499A6]">{selectedNode.currentTask}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 rounded border border-[#1E2230] bg-[#0F1117] px-2 py-1 font-mono text-[10px] text-[#9499A6] tabular-nums">
              <Activity className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
              {selectedNode.tokensUsed} tok
            </span>
            <span className="flex items-center gap-1 rounded border border-[#1E2230] bg-[#0F1117] px-2 py-1 font-mono text-[10px] text-[#9499A6] tabular-nums">
              <Clock className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
              {selectedNode.latencyMs}ms
            </span>
            {selectedNode.id !== 'coordinator' && (
              <button
                type="button"
                onClick={() => handleCycleWorkerStatus(selectedNode.id)}
                className="flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
              >
                <CheckCircle2 className="h-3 w-3 text-[#60A5FA]" strokeWidth={1.5} />
                <span>Step State</span>
              </button>
            )}
          </div>
        </div>

        {/* Last Board Post & Mini Feed */}
        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] px-3 py-2">
            <div className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
              <Send className="h-2.5 w-2.5" strokeWidth={1.5} />
              <span>Latest Agent Post</span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-[#ECEEF2]">{selectedNode.lastMessage}</p>
          </div>

          <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] px-3 py-2">
            <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
              Message Board Tail (seq #{broadcastSeq})
            </div>
            <div className="mt-1 space-y-0.5">
              {boardLog.slice(0, 2).map((line, i) => (
                <div key={i} className="truncate font-mono text-[10.5px] text-[#9499A6]">
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
