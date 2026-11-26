import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Filter,
  GitBranch,
  Layers,
  RotateCcw,
  Terminal,
} from 'lucide-react';

export type ToolCallStatus = 'success' | 'retry' | 'cached' | 'error';

export interface ToolCallItem {
  /** Unique identifier of the tool execution span */
  id: string;
  /** Qualified MCP or agent tool name */
  toolName: string;
  /** Subsystem or server hosting the tool */
  server: string;
  /** Execution lane label showing concurrency group */
  lane: string;
  /** Start offset in milliseconds from turn start */
  startMs: number;
  /** Execution duration in milliseconds */
  durationMs: number;
  /** Outcome status of this invocation */
  status: ToolCallStatus;
  /** Optional note if retried or cached */
  statusNote?: string;
  /** Structured JSON input payload */
  input: Record<string, unknown>;
  /** Structured JSON output payload */
  output: Record<string, unknown>;
}

export interface ToolCallTimelineProps {
  /** Ordered list of MCP/agent tool invocation spans */
  calls?: ToolCallItem[];
  /** Show clickable JSON input/output inspection drawer */
  showPayload?: boolean;
  /** Animate Gantt bars and playhead sweep on mount and replay */
  animateBars?: boolean;
  /** Primary highlight color for active selection and playhead */
  accentColor?: string;
  /** Incrementing key to retrigger the waterfall animation */
  replayKey?: number;
  /** Optional outer utility classes */
  className?: string;
}

export const DEFAULT_TOOL_CALLS: ToolCallItem[] = [
  {
    id: 'call-schema',
    toolName: 'schema.inspect_graph',
    server: 'mcp-postgres',
    lane: 'Seq 01',
    startMs: 0,
    durationMs: 185,
    status: 'cached',
    statusNote: 'warm cache',
    input: { database: 'telemetry_prod', tables: ['spans', 'deployments'] },
    output: { revision: 42, columns: 18, cacheHit: true },
  },
  {
    id: 'call-vector',
    toolName: 'vector.query_runbooks',
    server: 'mcp-qdrant',
    lane: 'Par A1',
    startMs: 195,
    durationMs: 360,
    status: 'success',
    input: { query: '502 blue-green preStop drain', topK: 4, minScore: 0.78 },
    output: { matches: 4, topDoc: 'runbooks/edge-drain.md', topScore: 0.96 },
  },
  {
    id: 'call-repo',
    toolName: 'repo.read_manifest',
    server: 'mcp-workspace',
    lane: 'Par A2',
    startMs: 195,
    durationMs: 290,
    status: 'success',
    input: { path: 'deploy/helm/edge-ingress.yaml', lines: [38, 92] },
    output: { preStopMs: 0, terminationGracePeriodSeconds: 5, replicas: 12 },
  },
  {
    id: 'call-metrics',
    toolName: 'metrics.fetch_p99',
    server: 'mcp-prom',
    lane: 'Par A3',
    startMs: 210,
    durationMs: 440,
    status: 'retry',
    statusNote: '1 retry (429)',
    input: { metric: 'ingress_http_502_total', range: '30m', stepSec: 30 },
    output: { peakErrorsPerMin: 19, p99DrainLatencyMs: 680, attempts: 2 },
  },
  {
    id: 'call-dryrun',
    toolName: 'sandbox.verify_patch',
    server: 'mcp-verifier',
    lane: 'Seq 02',
    startMs: 665,
    durationMs: 380,
    status: 'success',
    input: { patchId: 'diff-918a', preStopSleepMs: 1500, rpsLoad: 4000 },
    output: { passed: true, droppedConnections: 0, p99LatencyMs: 14.2 },
  },
  {
    id: 'call-stage',
    toolName: 'git.stage_diff',
    server: 'mcp-workspace',
    lane: 'Seq 03',
    startMs: 1055,
    durationMs: 165,
    status: 'success',
    input: { files: ['deploy/helm/edge-ingress.yaml'], signOff: true },
    output: { stagedFiles: 1, sha: '7c4e29b', readyForReview: true },
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function statusColorFor(status: ToolCallStatus, accentColor: string): string {
  switch (status) {
    case 'success':
      return '#22C55E';
    case 'retry':
      return '#F59E0B';
    case 'error':
      return '#EF4444';
    case 'cached':
      return accentColor;
  }
}

function statusLabelFor(status: ToolCallStatus): string {
  switch (status) {
    case 'success':
      return 'OK';
    case 'retry':
      return 'RETRY';
    case 'error':
      return 'ERR';
    case 'cached':
      return 'CACHED';
  }
}

export const ToolCallTimeline: React.FC<ToolCallTimelineProps> = ({
  calls = DEFAULT_TOOL_CALLS,
  showPayload = true,
  animateBars = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const safeCalls = useMemo(
    () => (calls.length > 0 ? calls : DEFAULT_TOOL_CALLS),
    [calls],
  );

  const [selectedId, setSelectedId] = useState<string>(safeCalls[0]?.id ?? '');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [payloadTab, setPayloadTab] = useState<'input' | 'output'>('output');
  const [filterMode, setFilterMode] = useState<'all' | 'parallel' | 'flagged'>('all');
  const [localReplay, setLocalReplay] = useState<number>(0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);
  const [animProgress, setAnimProgress] = useState<number>(animateBars ? 0 : 1);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const filteredCalls = useMemo(() => {
    if (filterMode === 'parallel') {
      return safeCalls.filter((c) => c.lane.startsWith('Par'));
    }
    if (filterMode === 'flagged') {
      return safeCalls.filter((c) => c.status === 'retry' || c.status === 'error');
    }
    return safeCalls;
  }, [safeCalls, filterMode]);

  useEffect(() => {
    if (!filteredCalls.some((c) => c.id === selectedId) && filteredCalls[0]) {
      setSelectedId(filteredCalls[0].id);
    }
  }, [filteredCalls, selectedId]);

  const totalSpanMs = useMemo(() => {
    const rawMax = safeCalls.reduce(
      (max, c) => Math.max(max, c.startMs + c.durationMs),
      1000,
    );
    return Math.ceil(rawMax / 250) * 250;
  }, [safeCalls]);

  useEffect(() => {
    if (!animateBars || reducedMotion) {
      setAnimProgress(1);
      return undefined;
    }

    setAnimProgress(0);
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    const duration = 1.05;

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
      elapsed = Math.min(duration, elapsed + dt);
      const t = elapsed / duration;
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimProgress(eased);

      if (elapsed < duration) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [animateBars, reducedMotion, replayKey, localReplay]);

  const selectedCall = useMemo(
    () =>
      filteredCalls.find((c) => c.id === selectedId) ??
      safeCalls.find((c) => c.id === selectedId) ??
      safeCalls[0],
    [filteredCalls, safeCalls, selectedId],
  );

  // SVG layout metrics
  const svgW = 680;
  const labelColW = 196;
  const padRight = 24;
  const headerH = 28;
  const rowH = 38;
  const plotW = svgW - labelColW - padRight;
  const svgH = headerH + filteredCalls.length * rowH + 14;
  const playheadMs = animProgress * totalSpanMs;

  const ticks = useMemo(() => {
    const count = 5;
    return Array.from({ length: count + 1 }, (_, i) => Math.round((totalSpanMs / count) * i));
  }, [totalSpanMs]);

  const parallelCount = safeCalls.filter((c) => c.lane.startsWith('Par')).length;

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
            <GitBranch className="h-3.5 w-3.5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                MCP Tool Call Waterfall
              </span>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[10px] text-[#9499A6] tabular-nums">
                {safeCalls.length} spans · {parallelCount} parallel
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Click any span bar to inspect JSON args &amp; output payload
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-md border border-[#2A2F40] bg-[#161922] p-0.5 text-[10.5px] font-mono">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'parallel', label: 'Parallel' },
                { id: 'flagged', label: 'Retry' },
              ] as const
            ).map((tab) => {
              const active = filterMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id)}
                  className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0F1117] text-[#ECEEF2]'
                      : 'text-[#636875] hover:text-[#9499A6]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setLocalReplay((r) => r + 1)}
            aria-label="Replay waterfall"
            className="flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
            <span className="hidden sm:inline">Replay</span>
          </button>
        </div>
      </div>

      {/* SVG Gantt Waterfall */}
      <div className="overflow-x-auto bg-[#0A0B0E] px-2 py-3">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="h-auto w-full min-w-[540px] select-none"
          role="img"
          aria-label="Tool call execution waterfall chart"
        >
          <defs>
            <linearGradient id={`bar-grad-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.9" />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0.55" />
            </linearGradient>
          </defs>

          {/* Column Separator */}
          <line
            x1={labelColW}
            y1={headerH}
            x2={labelColW}
            y2={svgH - 6}
            stroke="#1E2230"
            strokeWidth="1"
          />

          {/* Time Grid Ticks */}
          {ticks.map((tickMs) => {
            const x = labelColW + (tickMs / totalSpanMs) * plotW;
            return (
              <g key={tickMs}>
                <line
                  x1={x}
                  y1={headerH}
                  x2={x}
                  y2={svgH - 6}
                  stroke="#161922"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <text
                  x={x}
                  y={16}
                  textAnchor="middle"
                  fill="#636875"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                >
                  {tickMs}ms
                </text>
              </g>
            );
          })}

          {/* Label Column Header */}
          <text
            x={14}
            y={16}
            fill="#636875"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            TOOL INVOCATION
          </text>

          {/* Rows */}
          {filteredCalls.map((call, idx) => {
            const y = headerH + idx * rowH;
            const isSelected = selectedCall?.id === call.id;
            const isHovered = hoveredId === call.id;
            const color = statusColorFor(call.status, accentColor);

            const startX = labelColW + (call.startMs / totalSpanMs) * plotW;
            const fullBarW = Math.max(8, (call.durationMs / totalSpanMs) * plotW);

            // Calculate revealed bar width relative to playhead
            const revealedMs = Math.max(0, Math.min(call.durationMs, playheadMs - call.startMs));
            const currentW =
              animProgress >= 0.999
                ? fullBarW
                : revealedMs <= 0
                  ? 0
                  : Math.max(4, (revealedMs / totalSpanMs) * plotW);

            return (
              <g
                key={call.id}
                onClick={() => setSelectedId(call.id)}
                onMouseEnter={() => setHoveredId(call.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="cursor-pointer"
              >
                {/* Row Backdrop */}
                <rect
                  x={4}
                  y={y + 2}
                  width={svgW - 8}
                  height={rowH - 4}
                  rx={6}
                  fill={isSelected ? '#161922' : isHovered ? '#11141D' : 'transparent'}
                  stroke={isSelected ? '#2A2F40' : 'transparent'}
                  strokeWidth="1"
                />

                {/* Status Dot */}
                <circle cx={18} cy={y + rowH * 0.5} r={3.5} fill={color} />

                {/* Tool Name */}
                <text
                  x={30}
                  y={y + rowH * 0.5 - 2}
                  fill={isSelected || isHovered ? '#ECEEF2' : '#C8CCD6'}
                  fontSize="11.5"
                  fontWeight={isSelected ? '600' : '500'}
                  fontFamily="var(--font-mono)"
                >
                  {call.toolName}
                </text>
                <text
                  x={30}
                  y={y + rowH * 0.5 + 11}
                  fill="#636875"
                  fontSize="9.5"
                  fontFamily="var(--font-mono)"
                >
                  {call.lane} · {call.server}
                </text>

                {/* Track Guide Line */}
                <line
                  x1={labelColW + 4}
                  y1={y + rowH * 0.5}
                  x2={svgW - padRight}
                  y2={y + rowH * 0.5}
                  stroke="#141824"
                  strokeWidth="1"
                />

                {/* Gantt Span Bar */}
                {currentW > 0 && (
                  <g>
                    <rect
                      x={startX}
                      y={y + 9}
                      width={currentW}
                      height={rowH - 18}
                      rx={4}
                      fill={call.status === 'cached' ? `url(#bar-grad-${uid})` : color}
                      fillOpacity={isSelected ? 0.92 : 0.72}
                      stroke={isSelected ? '#ECEEF2' : color}
                      strokeOpacity={isSelected ? 0.7 : 0.4}
                      strokeWidth={isSelected ? 1.2 : 0.75}
                    />

                    {currentW > 46 && (
                      <text
                        x={startX + 7}
                        y={y + rowH * 0.5 + 3.5}
                        fill="#0A0B0E"
                        fontSize="9.5"
                        fontWeight="700"
                        fontFamily="var(--font-mono)"
                      >
                        {call.durationMs}ms
                      </text>
                    )}
                  </g>
                )}

                {/* External Duration Label for Narrow Bars */}
                {currentW > 0 && currentW <= 46 && (
                  <text
                    x={startX + currentW + 6}
                    y={y + rowH * 0.5 + 3.5}
                    fill="#9499A6"
                    fontSize="9.5"
                    fontFamily="var(--font-mono)"
                  >
                    {call.durationMs}ms
                  </text>
                )}
              </g>
            );
          })}

          {/* Animated Playhead Sweep */}
          {animProgress > 0 && animProgress < 0.999 && (
            <line
              x1={labelColW + (playheadMs / totalSpanMs) * plotW}
              y1={headerH}
              x2={labelColW + (playheadMs / totalSpanMs) * plotW}
              y2={svgH - 6}
              stroke={accentColor}
              strokeWidth="1.5"
              strokeOpacity="0.85"
            />
          )}
        </svg>
      </div>

      {/* JSON Payload Inspection Drawer */}
      {showPayload && selectedCall && (
        <div className="border-t border-[#1E2230] bg-[#0F1117] px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Terminal className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
              <span className="font-mono text-[12px] font-semibold text-[#ECEEF2]">
                {selectedCall.toolName}
              </span>
              <span
                className="inline-flex items-center gap-1 rounded border px-1.5 py-[1px] font-mono text-[9.5px] font-semibold"
                style={{
                  borderColor: `${statusColorFor(selectedCall.status, accentColor)}44`,
                  backgroundColor: `${statusColorFor(selectedCall.status, accentColor)}18`,
                  color: statusColorFor(selectedCall.status, accentColor),
                }}
              >
                {selectedCall.status === 'retry' ? (
                  <AlertTriangle className="h-2.5 w-2.5" strokeWidth={1.5} />
                ) : (
                  <CheckCircle2 className="h-2.5 w-2.5" strokeWidth={1.5} />
                )}
                {statusLabelFor(selectedCall.status)}
                {selectedCall.statusNote ? ` · ${selectedCall.statusNote}` : ''}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#636875] tabular-nums">
                <Clock className="h-3 w-3" strokeWidth={1.5} />
                +{selectedCall.startMs}ms &rarr; {selectedCall.startMs + selectedCall.durationMs}ms (
                {selectedCall.durationMs}ms)
              </span>
            </div>

            <div className="inline-flex rounded-md border border-[#2A2F40] bg-[#161922] p-0.5 font-mono text-[10.5px]">
              {(['input', 'output'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPayloadTab(tab)}
                  className={`rounded px-2.5 py-0.5 capitalize transition-colors cursor-pointer ${
                    payloadTab === tab
                      ? 'bg-[#0F1117] text-[#ECEEF2]'
                      : 'text-[#636875] hover:text-[#9499A6]'
                  }`}
                >
                  {tab} JSON
                </button>
              ))}
            </div>
          </div>

          <pre className="max-h-36 overflow-auto rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3 font-mono text-[11px] leading-relaxed text-[#9499A6]">
            {JSON.stringify(
              payloadTab === 'input' ? selectedCall.input : selectedCall.output,
              null,
              2,
            )}
          </pre>
        </div>
      )}

      {/* Footer Summary */}
      <div className="flex items-center justify-between border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2 font-mono text-[10.5px] text-[#636875] tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <Layers className="h-3 w-3" strokeWidth={1.5} />
          Wall-clock span: {Math.max(...safeCalls.map((c) => c.startMs + c.durationMs))} ms
        </span>
        <span className="inline-flex items-center gap-1 text-[#9499A6]">
          <Filter className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
          Showing {filteredCalls.length}/{safeCalls.length}
          <ChevronRight className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
          {selectedCall?.server}
        </span>
      </div>
    </div>
  );
};
