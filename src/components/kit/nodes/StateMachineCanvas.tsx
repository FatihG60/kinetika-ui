import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Activity, Pause, Play, RotateCcw, Zap } from 'lucide-react';

export type FsmStateId = 'IDLE' | 'FETCHING' | 'VERIFYING' | 'READY' | 'ERROR';
export type FsmEvent = 'FETCH' | 'RESOLVE' | 'REJECT' | 'RETRY' | 'RESET';

export interface TransitionLogEntry {
  id: number;
  from: FsmStateId;
  to: FsmStateId;
  event: FsmEvent;
  timestamp: string;
}

export interface StateMachineCanvasProps {
  /** Initial active state of the state machine */
  initialState?: FsmStateId;
  /** Automatically steps through realistic state transitions and error recovery */
  autoDemo?: boolean;
  /** Interval in milliseconds between automated demo transitions */
  stepIntervalMs?: number;
  /** Displays transition event labels directly along SVG transition arcs */
  showGuardLabels?: boolean;
  /** Primary accent hex color for active state glow and valid transitions */
  accentColor?: string;
  /** Incrementing key that resets the state machine and transition log */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface StateNodeMeta {
  id: FsmStateId;
  x: number;
  y: number;
  color: string;
  desc: string;
}

interface TransitionDef {
  id: string;
  from: FsmStateId;
  to: FsmStateId;
  event: FsmEvent;
  path: string;
  labelX: number;
  labelY: number;
}

const VIEW_W = 680;
const VIEW_H = 290;

const STATE_NODES: StateNodeMeta[] = [
  { id: 'IDLE', x: 88, y: 120, color: '#9499A6', desc: 'Awaiting dispatch' },
  { id: 'FETCHING', x: 246, y: 120, color: '#3B82F6', desc: 'Streaming payload' },
  { id: 'VERIFYING', x: 422, y: 120, color: '#60A5FA', desc: 'Checking signature' },
  { id: 'READY', x: 584, y: 120, color: '#22C55E', desc: 'Session committed' },
  { id: 'ERROR', x: 334, y: 234, color: '#EF4444', desc: 'Fault recovery' },
];

const TRANSITIONS: TransitionDef[] = [
  {
    id: 't-idle-fetch',
    from: 'IDLE',
    to: 'FETCHING',
    event: 'FETCH',
    path: 'M 140 120 L 188 120',
    labelX: 164,
    labelY: 108,
  },
  {
    id: 't-fetch-verify',
    from: 'FETCHING',
    to: 'VERIFYING',
    event: 'RESOLVE',
    path: 'M 298 120 L 364 120',
    labelX: 331,
    labelY: 108,
  },
  {
    id: 't-verify-ready',
    from: 'VERIFYING',
    to: 'READY',
    event: 'RESOLVE',
    path: 'M 474 120 L 526 120',
    labelX: 500,
    labelY: 108,
  },
  {
    id: 't-fetch-error',
    from: 'FETCHING',
    to: 'ERROR',
    event: 'REJECT',
    path: 'M 254 146 Q 270 198 294 216',
    labelX: 248,
    labelY: 186,
  },
  {
    id: 't-verify-error',
    from: 'VERIFYING',
    to: 'ERROR',
    event: 'REJECT',
    path: 'M 412 146 Q 396 198 374 216',
    labelX: 416,
    labelY: 186,
  },
  {
    id: 't-error-retry',
    from: 'ERROR',
    to: 'FETCHING',
    event: 'RETRY',
    path: 'M 322 208 Q 294 176 274 146',
    labelX: 320,
    labelY: 174,
  },
  {
    id: 't-ready-reset',
    from: 'READY',
    to: 'IDLE',
    event: 'RESET',
    path: 'M 584 94 C 526 26, 146 26, 94 90',
    labelX: 339,
    labelY: 32,
  },
  {
    id: 't-error-reset',
    from: 'ERROR',
    to: 'IDLE',
    event: 'RESET',
    path: 'M 282 234 C 176 234, 96 196, 88 150',
    labelX: 162,
    labelY: 222,
  },
];

const ALL_EVENTS: FsmEvent[] = ['FETCH', 'RESOLVE', 'REJECT', 'RETRY', 'RESET'];

const DEMO_SEQUENCE: FsmEvent[] = [
  'FETCH',
  'REJECT',
  'RETRY',
  'RESOLVE',
  'RESOLVE',
  'RESET',
  'FETCH',
  'RESOLVE',
  'REJECT',
  'RETRY',
  'RESOLVE',
  'RESOLVE',
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function formatClock(step: number): string {
  const secs = (step * 1.2) % 60;
  return `T+${secs.toFixed(1)}s`;
}

export const StateMachineCanvas: React.FC<StateMachineCanvasProps> = ({
  initialState = 'IDLE',
  autoDemo = false,
  stepIntervalMs = 1200,
  showGuardLabels = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const safeInterval = clamp(Number.isFinite(stepIntervalMs) ? stepIntervalMs : 1200, 400, 4000);

  const [currentState, setCurrentState] = useState<FsmStateId>(initialState);
  const [lastEdgeId, setLastEdgeId] = useState<string | null>(null);
  const [isAutoDemo, setIsAutoDemo] = useState<boolean>(autoDemo);
  const [logs, setLogs] = useState<TransitionLogEntry[]>([
    {
      id: 1,
      from: initialState,
      to: initialState,
      event: 'RESET',
      timestamp: 'T+0.0s',
    },
  ]);

  const demoIdxRef = useRef<number>(0);
  const stepCounterRef = useRef<number>(1);
  const currentStateRef = useRef<FsmStateId>(currentState);
  currentStateRef.current = currentState;

  useEffect(() => {
    setIsAutoDemo(autoDemo);
  }, [autoDemo]);

  useEffect(() => {
    setCurrentState(initialState);
    setLastEdgeId(null);
    demoIdxRef.current = 0;
    stepCounterRef.current = 1;
    setLogs([
      {
        id: 1,
        from: initialState,
        to: initialState,
        event: 'RESET',
        timestamp: 'T+0.0s',
      },
    ]);
  }, [initialState, replayKey]);

  const availableTransitions = useMemo(
    () => TRANSITIONS.filter((t) => t.from === currentState),
    [currentState],
  );

  const fireEvent = useCallback((event: FsmEvent) => {
    const active = currentStateRef.current;
    const match = TRANSITIONS.find((t) => t.from === active && t.event === event);
    if (!match) return;

    stepCounterRef.current += 1;
    const nextStep = stepCounterRef.current;
    setCurrentState(match.to);
    setLastEdgeId(match.id);
    setLogs((prev) => [
      {
        id: nextStep,
        from: match.from,
        to: match.to,
        event: match.event,
        timestamp: formatClock(nextStep - 1),
      },
      ...prev.slice(0, 4),
    ]);
  }, []);

  useEffect(() => {
    if (!isAutoDemo) return undefined;

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (motionMq?.matches) return undefined;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const active = currentStateRef.current;
      const valid = TRANSITIONS.filter((t) => t.from === active);
      if (valid.length === 0) return;

      const candidateEvent = DEMO_SEQUENCE[demoIdxRef.current % DEMO_SEQUENCE.length];
      demoIdxRef.current += 1;
      const match = valid.find((t) => t.event === candidateEvent) ?? valid[0];
      fireEvent(match.event);
    }, safeInterval);

    return () => window.clearInterval(timer);
  }, [isAutoDemo, safeInterval, fireEvent]);

  const handleReset = () => {
    demoIdxRef.current = 0;
    stepCounterRef.current = 1;
    setCurrentState(initialState);
    setLastEdgeId(null);
    setLogs([
      {
        id: 1,
        from: initialState,
        to: initialState,
        event: 'RESET',
        timestamp: 'T+0.0s',
      },
    ]);
  };

  const activeMeta = STATE_NODES.find((s) => s.id === currentState) ?? STATE_NODES[0];

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Activity className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            State Machine // Async Lifecycle
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10.5px]"
            style={{ color: activeMeta.id === 'FETCHING' ? accentColor : activeMeta.color }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor:
                  activeMeta.id === 'FETCHING' ? accentColor : activeMeta.color,
              }}
            />
            <span>{currentState}</span>
          </span>

          <button
            type="button"
            onClick={() => setIsAutoDemo((p) => !p)}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
          >
            {isAutoDemo ? (
              <>
                <Pause className="h-3 w-3 text-[#9499A6]" strokeWidth={1.7} />
                <span>Stop Demo</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.7} />
                <span>Auto Demo</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* SVG FSM Canvas */}
      <div className="w-full bg-[#0A0B0E] select-none">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block h-auto w-full"
          role="img"
          aria-label="Interactive finite state machine diagram"
        >
          <defs>
            <marker
              id={`fsm-arr-dim-${uid}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#2A2F40" />
            </marker>
            <marker
              id={`fsm-arr-act-${uid}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={accentColor} />
            </marker>
            <marker
              id={`fsm-arr-err-${uid}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#EF4444" />
            </marker>
            <filter id={`fsm-glow-${uid}`} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect width={VIEW_W} height={VIEW_H} fill="#0A0B0E" />

          {/* Transition Arcs */}
          {TRANSITIONS.map((t) => {
            const isAvailable = t.from === currentState;
            const isLast = t.id === lastEdgeId;
            const isErrorEdge = t.to === 'ERROR';
            const strokeColor = isLast
              ? isErrorEdge
                ? '#EF4444'
                : accentColor
              : isAvailable
                ? isErrorEdge
                  ? '#EF4444'
                  : accentColor
                : '#252A3A';
            const markerId = isAvailable || isLast
              ? isErrorEdge
                ? `fsm-arr-err-${uid}`
                : `fsm-arr-act-${uid}`
              : `fsm-arr-dim-${uid}`;

            return (
              <g
                key={t.id}
                onClick={() => isAvailable && fireEvent(t.event)}
                style={{ cursor: isAvailable ? 'pointer' : 'default' }}
              >
                <path
                  d={t.path}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={isLast ? 2.2 : isAvailable ? 1.7 : 1.15}
                  strokeOpacity={isAvailable || isLast ? 0.92 : 0.6}
                  strokeDasharray={t.event === 'RESET' ? '4 4' : undefined}
                  markerEnd={`url(#${markerId})`}
                />

                {showGuardLabels && (
                  <g transform={`translate(${t.labelX}, ${t.labelY})`}>
                    <rect
                      x={-26}
                      y={-9}
                      width={52}
                      height={16}
                      rx={4}
                      fill={isAvailable ? '#161922' : '#0D0F15'}
                      stroke={isAvailable ? strokeColor : '#1E2230'}
                      strokeWidth={0.9}
                    />
                    <text
                      x={0}
                      y={2.5}
                      textAnchor="middle"
                      fill={isAvailable ? '#ECEEF2' : '#636875'}
                      fontSize="8.5"
                      fontWeight={isAvailable ? '600' : '500'}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {t.event}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* State Nodes */}
          {STATE_NODES.map((node) => {
            const isActive = node.id === currentState;
            const nodeColor = node.id === 'FETCHING' ? accentColor : node.color;
            const boxW = 104;
            const boxH = 50;

            return (
              <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                {isActive && (
                  <rect
                    x={-boxW / 2 - 4}
                    y={-boxH / 2 - 4}
                    width={boxW + 8}
                    height={boxH + 8}
                    rx={13}
                    fill="none"
                    stroke={nodeColor}
                    strokeOpacity={0.55}
                    strokeWidth={2}
                    filter={`url(#fsm-glow-${uid})`}
                  />
                )}

                <rect
                  x={-boxW / 2}
                  y={-boxH / 2}
                  width={boxW}
                  height={boxH}
                  rx={10}
                  fill={isActive ? '#161922' : '#0F1117'}
                  stroke={isActive ? nodeColor : '#2A2F40'}
                  strokeWidth={isActive ? 1.8 : 1.1}
                />

                <circle
                  cx={-boxW / 2 + 13}
                  cy={-6}
                  r={3.5}
                  fill={isActive ? nodeColor : '#2A2F40'}
                />
                <text
                  x={-boxW / 2 + 23}
                  y={-2.5}
                  fill={isActive ? '#ECEEF2' : '#9499A6'}
                  fontSize="10.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {node.id}
                </text>
                <text
                  x={0}
                  y={14}
                  textAnchor="middle"
                  fill={isActive ? '#9499A6' : '#636875'}
                  fontSize="8.5"
                  fontFamily="Inter, sans-serif"
                >
                  {node.desc}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Transition Trigger Pills & Compact Log */}
      <div className="border-t border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#636875]">
              <Zap className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.6} />
              <span>Dispatch:</span>
            </span>

            {ALL_EVENTS.map((evt) => {
              const enabled = availableTransitions.some((t) => t.event === evt);
              const isDanger = evt === 'REJECT';
              return (
                <button
                  key={evt}
                  type="button"
                  disabled={!enabled}
                  onClick={() => fireEvent(evt)}
                  className={`rounded-md border px-2.5 py-1 font-mono text-[10.5px] font-medium transition-colors ${
                    enabled
                      ? isDanger
                        ? 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#FCA5A5] hover:border-[#EF4444] cursor-pointer'
                        : 'border-[#2A2F40] bg-[#161922] text-[#ECEEF2] hover:border-[#3B82F6] cursor-pointer'
                      : 'border-[#1A1E2A] bg-[#0D0F15] text-[#454A58] cursor-not-allowed'
                  }`}
                  style={
                    enabled && !isDanger ? { borderColor: `${accentColor}66` } : undefined
                  }
                >
                  {evt}
                </button>
              );
            })}
          </div>

          <span className="font-mono text-[10px] tabular-nums text-[#636875]">
            {logs.length > 0 ? `Events logged: ${logs[0].id}` : 'Ready'}
          </span>
        </div>

        {/* Transition Log */}
        <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[#1A1E2A] pt-2">
          {logs.map((entry, idx) => (
            <div
              key={entry.id}
              className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] tabular-nums ${
                idx === 0
                  ? 'border-[#2A2F40] bg-[#161922] text-[#ECEEF2]'
                  : 'border-[#1A1E2A] bg-[#0F1117] text-[#636875]'
              }`}
            >
              <span className="text-[#636875]">{entry.timestamp}</span>
              <span>{entry.from}</span>
              <span style={{ color: accentColor }}>-&gt;</span>
              <span>{entry.to}</span>
              <span className="text-[#9499A6]">[{entry.event}]</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
