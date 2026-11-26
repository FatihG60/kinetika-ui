import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Play,
  Plug,
  Search,
  Server,
  Terminal,
  Zap,
} from 'lucide-react';

export type McpTransport = 'stdio' | 'sse' | 'http';

export interface McpToolParam {
  name: string;
  type: string;
  required: boolean;
  description: string;
  example: unknown;
}

export interface McpToolDef {
  name: string;
  description: string;
  params: McpToolParam[];
  sampleResult: Record<string, unknown>;
}

export interface McpServerDef {
  id: string;
  name: string;
  transport: McpTransport;
  endpoint: string;
  latencyMs: number;
  version: string;
  tools: McpToolDef[];
}

export interface McpServerInspectorProps {
  /** Initially selected MCP transport server */
  activeTransport?: McpTransport;
  /** Toggle raw JSON Schema block alongside typed parameter table */
  showRawSchema?: boolean;
  /** Animate live SVG latency pulse and protocol link packet */
  animatePulse?: boolean;
  /** Primary highlight color for active transport and test call wave */
  accentColor?: string;
  /** Optional outer utility classes */
  className?: string;
}

const MCP_SERVERS: McpServerDef[] = [
  {
    id: 'srv-stdio',
    name: 'workspace-fs',
    transport: 'stdio',
    endpoint: 'npx @kinetika/mcp-fs --root .',
    latencyMs: 11,
    version: 'v1.4.2',
    tools: [
      {
        name: 'fs.read_range',
        description: 'Read exact line bounds from a workspace file without loading full buffer.',
        params: [
          { name: 'path', type: 'string', required: true, description: 'Workspace-relative file path', example: 'src/auth/tokenMutex.ts' },
          { name: 'startLine', type: 'integer', required: true, description: '1-indexed start line', example: 1 },
          { name: 'endLine', type: 'integer', required: false, description: '1-indexed inclusive end line', example: 80 },
        ],
        sampleResult: {
          jsonrpc: '2.0',
          status: '200 OK',
          linesRead: 64,
          encoding: 'utf-8',
          sha256Prefix: '9a4f1c8e',
        },
      },
      {
        name: 'fs.grep_symbols',
        description: 'Search TypeScript symbol declarations and call sites using AST index.',
        params: [
          { name: 'query', type: 'string', required: true, description: 'Identifier or regex pattern', example: 'acquireRefreshLock' },
          { name: 'glob', type: 'string', required: false, description: 'Optional file glob filter', example: 'src/**/*.ts' },
        ],
        sampleResult: {
          jsonrpc: '2.0',
          status: '200 OK',
          matches: [
            { file: 'src/auth/tokenMutex.ts', line: 28 },
            { file: 'src/auth/sessionGuard.ts', line: 74 },
          ],
          indexedFiles: 148,
        },
      },
      {
        name: 'fs.apply_patch',
        description: 'Atomically validate and apply unified hunks to target module.',
        params: [
          { name: 'path', type: 'string', required: true, description: 'Target file path', example: 'src/runtime/rateLimiter.ts' },
          { name: 'dryRun', type: 'boolean', required: false, description: 'Validate hunks without writing', example: true },
        ],
        sampleResult: {
          jsonrpc: '2.0',
          status: '200 OK',
          appliedHunks: 3,
          dryRun: true,
          conflicts: 0,
        },
      },
    ],
  },
  {
    id: 'srv-sse',
    name: 'telemetry-stream',
    transport: 'sse',
    endpoint: 'mcp+sse://telemetry.local/mcp/sse',
    latencyMs: 36,
    version: 'v2.1.0',
    tools: [
      {
        name: 'spans.query_window',
        description: 'Aggregate distributed trace spans across edge workers over a time slice.',
        params: [
          { name: 'service', type: 'string', required: true, description: 'Target microservice name', example: 'auth-edge-gateway' },
          { name: 'windowMin', type: 'integer', required: true, description: 'Lookback window in minutes', example: 15 },
          { name: 'minStatus', type: 'integer', required: false, description: 'Filter HTTP status >= code', example: 500 },
        ],
        sampleResult: {
          jsonrpc: '2.0',
          transport: 'SSE',
          matchingSpans: 14,
          p99Ms: 18.4,
          errorRate: 0.003,
        },
      },
      {
        name: 'logs.tail_pod',
        description: 'Attach ephemeral cursor to structured container stdout/stderr stream.',
        params: [
          { name: 'pod', type: 'string', required: true, description: 'Pod identifier', example: 'edge-iad-04-7f9b' },
          { name: 'lines', type: 'integer', required: false, description: 'Max trailing entries', example: 40 },
        ],
        sampleResult: {
          jsonrpc: '2.0',
          transport: 'SSE',
          linesReturned: 40,
          warnings: 1,
          cursor: 'seq_88412',
        },
      },
    ],
  },
  {
    id: 'srv-http',
    name: 'repo-ops-rpc',
    transport: 'http',
    endpoint: 'localhost:4190/mcp/jsonrpc',
    latencyMs: 58,
    version: 'v3.0.1',
    tools: [
      {
        name: 'checks.get_status',
        description: 'Fetch CI typecheck and integration matrix verdicts for a commit SHA.',
        params: [
          { name: 'ref', type: 'string', required: true, description: 'Branch name or commit SHA', example: 'feat/wave8-agents' },
          { name: 'includeLogs', type: 'boolean', required: false, description: 'Include failing step excerpts', example: false },
        ],
        sampleResult: {
          jsonrpc: '2.0',
          httpStatus: 200,
          checksPassed: 6,
          checksFailed: 0,
          conclusion: 'success',
        },
      },
      {
        name: 'pr.post_review',
        description: 'Submit structured line-anchored verification verdict to pull request.',
        params: [
          { name: 'prNumber', type: 'integer', required: true, description: 'Pull request ID', example: 412 },
          { name: 'verdict', type: 'string', required: true, description: 'APPROVE | COMMENT | REQUEST_CHANGES', example: 'APPROVE' },
        ],
        sampleResult: {
          jsonrpc: '2.0',
          httpStatus: 201,
          reviewId: 'rev_7721a',
          verdict: 'APPROVE',
        },
      },
    ],
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function transportBadgeStyle(transport: McpTransport) {
  switch (transport) {
    case 'stdio':
      return { label: 'STDIO', color: '#22C55E', bg: 'rgba(34, 197, 94, 0.14)', border: 'rgba(34, 197, 94, 0.35)' };
    case 'sse':
      return { label: 'SSE', color: '#38BDF8', bg: 'rgba(56, 189, 248, 0.14)', border: 'rgba(56, 189, 248, 0.35)' };
    case 'http':
      return { label: 'HTTP', color: '#A78BFA', bg: 'rgba(167, 139, 250, 0.14)', border: 'rgba(167, 139, 250, 0.35)' };
  }
}

export const McpServerInspector: React.FC<McpServerInspectorProps> = ({
  activeTransport = 'stdio',
  showRawSchema = true,
  animatePulse = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const [selectedTransport, setSelectedTransport] = useState<McpTransport>(activeTransport);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedToolName, setSelectedToolName] = useState<string>('fs.read_range');
  const [rawMode, setRawMode] = useState<boolean>(showRawSchema);
  const [testResult, setTestResult] = useState<{
    toolName: string;
    durationMs: number;
    payload: Record<string, unknown>;
  } | null>(null);
  const [testRunCount, setTestRunCount] = useState<number>(0);
  const [pingPhase, setPingPhase] = useState<number>(0);
  const [callPacketPos, setCallPacketPos] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);

  const phaseRef = useRef<number>(0);
  const callAnimRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedTransport(activeTransport);
  }, [activeTransport]);

  useEffect(() => {
    setRawMode(showRawSchema);
  }, [showRawSchema]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const currentServer = useMemo(() => {
    return MCP_SERVERS.find((s) => s.transport === selectedTransport) ?? MCP_SERVERS[0];
  }, [selectedTransport]);

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return currentServer.tools;
    return currentServer.tools.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q),
    );
  }, [currentServer, searchQuery]);

  useEffect(() => {
    if (!filteredTools.some((t) => t.name === selectedToolName)) {
      setSelectedToolName(filteredTools[0]?.name ?? currentServer.tools[0]?.name ?? '');
    }
  }, [filteredTools, currentServer, selectedToolName]);

  const activeTool = useMemo(() => {
    return (
      filteredTools.find((t) => t.name === selectedToolName) ??
      currentServer.tools[0]
    );
  }, [filteredTools, currentServer, selectedToolName]);

  useEffect(() => {
    if (!animatePulse || reducedMotion) {
      setPingPhase(0.5);
      setCallPacketPos(null);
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

      phaseRef.current = (phaseRef.current + dt * 0.85) % 1;
      setPingPhase(phaseRef.current);

      if (callAnimRef.current !== null) {
        const nextPos = callAnimRef.current + dt * 2.1;
        if (nextPos >= 1) {
          callAnimRef.current = null;
          setCallPacketPos(null);
        } else {
          callAnimRef.current = nextPos;
          setCallPacketPos(nextPos);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [animatePulse, reducedMotion]);

  const handleTestCall = () => {
    if (!activeTool) return;
    const nextRun = testRunCount + 1;
    setTestRunCount(nextRun);
    if (!reducedMotion && animatePulse) {
      callAnimRef.current = 0;
      setCallPacketPos(0);
    }
    const deterministicOffset = ((activeTool.name.length + nextRun * 3) % 7) + 2;
    setTestResult({
      toolName: activeTool.name,
      durationMs: currentServer.latencyMs + deterministicOffset,
      payload: {
        ...activeTool.sampleResult,
        invocation: nextRun,
        server: currentServer.name,
      },
    });
  };

  const jsonSchemaPreview = useMemo(() => {
    if (!activeTool) return '{}';
    const properties: Record<string, { type: string; description: string; example: unknown }> = {};
    const required: string[] = [];
    for (const p of activeTool.params) {
      properties[p.name] = {
        type: p.type,
        description: p.description,
        example: p.example,
      };
      if (p.required) required.push(p.name);
    }
    return JSON.stringify(
      {
        $schema: 'mcp-tool/v1',
        name: activeTool.name,
        inputSchema: {
          type: 'object',
          properties,
          required,
        },
      },
      null,
      2,
    );
  }, [activeTool]);

  const tMeta = transportBadgeStyle(currentServer.transport);
  const pulseRadius = 3 + Math.sin(pingPhase * Math.PI * 2) * 1.4;

  // Deterministic SVG heartbeat polyline points
  const wavePoints = useMemo(() => {
    const pts: string[] = [];
    const count = 24;
    for (let i = 0; i < count; i++) {
      const x = 448 + i * 7.2;
      const amp = Math.sin((i / count) * Math.PI * 3 + pingPhase * Math.PI * 2);
      const y = 38 + amp * (i % 5 === 0 ? 7 : 3);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [pingPhase]);

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Server Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Plug className="h-3.5 w-3.5" strokeWidth={1.6} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                MCP Server Inspector
              </span>
              <span
                className="rounded border px-1.5 py-[1px] font-mono text-[9.5px] font-semibold"
                style={{
                  color: tMeta.color,
                  backgroundColor: tMeta.bg,
                  borderColor: tMeta.border,
                }}
              >
                {tMeta.label}
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              {currentServer.endpoint} · {currentServer.version}
            </p>
          </div>
        </div>

        {/* Transport / Server Tabs */}
        <div className="flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] p-0.5">
          {MCP_SERVERS.map((srv) => {
            const active = srv.transport === currentServer.transport;
            const badge = transportBadgeStyle(srv.transport);
            return (
              <button
                key={srv.id}
                type="button"
                onClick={() => {
                  setSelectedTransport(srv.transport);
                  setTestResult(null);
                }}
                className={`flex items-center gap-1.5 rounded px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F1117] text-[#ECEEF2]'
                    : 'text-[#636875] hover:text-[#9499A6]'
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: badge.color }}
                />
                <span>{srv.transport.toUpperCase()}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SVG Transport Link & Live Latency Telemetry */}
      <div className="border-b border-[#1E2230] bg-[#0A0B0E] px-3 py-2">
        <svg
          viewBox="0 0 640 72"
          className="h-auto w-full select-none"
          role="img"
          aria-label="MCP client to server transport link and live latency monitor"
        >
          <defs>
            <linearGradient id={`link-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.6" />
              <stop offset="100%" stopColor={tMeta.color} stopOpacity="0.8" />
            </linearGradient>
          </defs>

          {/* Client Node */}
          <rect x="10" y="16" width="124" height="40" rx="6" fill="#0F1117" stroke="#2A2F40" />
          <text x="24" y="33" fill="#ECEEF2" fontSize="10.5" fontWeight="600" fontFamily="var(--font-sans)">
            Agent Host
          </text>
          <text x="24" y="46" fill="#636875" fontSize="8.8" fontFamily="var(--font-mono)">
            JSON-RPC 2.0
          </text>

          {/* Protocol Link */}
          <line
            x1="134"
            y1="36"
            x2="266"
            y2="36"
            stroke={`url(#link-${uid})`}
            strokeWidth="1.6"
            strokeDasharray="4 4"
          />

          {/* Ambient Heartbeat Packet */}
          <circle
            cx={142 + pingPhase * 116}
            cy="36"
            r="2.6"
            fill={accentColor}
            opacity={animatePulse ? 0.75 : 0.3}
          />

          {/* Active Test Tool Call Packet */}
          {callPacketPos !== null && (
            <circle
              cx={
                callPacketPos < 0.5
                  ? 138 + callPacketPos * 2 * 124
                  : 262 - (callPacketPos - 0.5) * 2 * 124
              }
              cy="36"
              r="4.2"
              fill={callPacketPos < 0.5 ? '#ECEEF2' : '#22C55E'}
            />
          )}

          {/* Transport Badge Pill on Link */}
          <rect x="176" y="25" width="48" height="18" rx="4" fill="#161922" stroke={tMeta.border} />
          <text
            x="200"
            y="37"
            textAnchor="middle"
            fill={tMeta.color}
            fontSize="8.5"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            {tMeta.label}
          </text>

          {/* Server Node */}
          <rect x="266" y="16" width="160" height="40" rx="6" fill="#0F1117" stroke={tMeta.border} />
          <circle cx="282" cy="36" r={pulseRadius} fill="#22C55E" opacity="0.28" />
          <circle cx="282" cy="36" r="2.6" fill="#22C55E" />
          <text x="294" y="33" fill="#ECEEF2" fontSize="10.5" fontWeight="600" fontFamily="var(--font-mono)">
            {currentServer.name}
          </text>
          <text x="294" y="46" fill="#9499A6" fontSize="8.8" fontFamily="var(--font-mono)">
            RTT {currentServer.latencyMs}ms · LIVE
          </text>

          {/* Live Latency Sparkline Box */}
          <rect x="440" y="14" width="190" height="44" rx="6" fill="#0F1117" stroke="#1E2230" />
          <polyline
            points={wavePoints}
            fill="none"
            stroke={tMeta.color}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <text x="450" y="25" fill="#636875" fontSize="7.8" fontFamily="var(--font-mono)">
            PING STREAM ({currentServer.latencyMs}ms)
          </text>
        </svg>
      </div>

      {/* Main Split Inspector */}
      <div className="grid grid-cols-1 divide-y divide-[#1E2230] md:grid-cols-12 md:divide-x md:divide-y-0">
        {/* Left: Searchable Tool List */}
        <div className="flex flex-col bg-[#0B0D13] p-3 md:col-span-5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[#636875]"
              strokeWidth={1.6}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tools..."
              aria-label="Search MCP tools"
              className="h-8 w-full rounded-md border border-[#1E2230] bg-[#0A0B0E] pr-2.5 pl-8 font-mono text-[11px] text-[#ECEEF2] placeholder-[#636875] outline-none focus:border-[#3B82F6]"
            />
          </div>

          <div className="mt-2.5 space-y-1.5">
            {filteredTools.length === 0 ? (
              <div className="rounded-md border border-[#1E2230] bg-[#0A0B0E] px-3 py-4 text-center font-mono text-[11px] text-[#636875]">
                No tools matching "{searchQuery}"
              </div>
            ) : (
              filteredTools.map((tool) => {
                const isSelected = activeTool?.name === tool.name;
                return (
                  <button
                    key={tool.name}
                    type="button"
                    onClick={() => {
                      setSelectedToolName(tool.name);
                      setTestResult(null);
                    }}
                    className={`w-full rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#3B82F6]/60 bg-[#161922]'
                        : 'border-[#1E2230] bg-[#0A0B0E] hover:border-[#2A2F40]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-mono text-[11.5px] font-medium text-[#ECEEF2]">
                        <Server className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
                        {tool.name}
                      </span>
                      <span className="rounded bg-[#161922] px-1.5 py-[1px] font-mono text-[9.5px] text-[#9499A6] tabular-nums">
                        {tool.params.length} args
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#9499A6]">
                      {tool.description}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Schema Viewer + Test Tool Call Runner */}
        <div className="flex flex-col justify-between bg-[#0F1117] p-3.5 md:col-span-7">
          {activeTool && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Terminal className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
                  <span className="font-mono text-[12px] font-semibold text-[#ECEEF2]">
                    {activeTool.name}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRawMode((r) => !r)}
                    className="flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10px] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
                  >
                    <Code2 className="h-3 w-3" strokeWidth={1.5} />
                    <span>{rawMode ? 'Fields' : 'JSON Schema'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleTestCall}
                    className="flex h-7 items-center gap-1.5 rounded px-2.5 font-mono text-[10.5px] font-semibold text-[#ECEEF2] transition-opacity hover:opacity-90 cursor-pointer"
                    style={{ backgroundColor: accentColor }}
                  >
                    <Play className="h-3 w-3" strokeWidth={2} />
                    <span>Test Tool Call</span>
                  </button>
                </div>
              </div>

              {!rawMode ? (
                <div className="overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E]">
                  <div className="border-b border-[#1E2230] px-3 py-1.5 font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
                    Input Parameters
                  </div>
                  <div className="divide-y divide-[#1E2230]">
                    {activeTool.params.map((p) => (
                      <div key={p.name} className="px-3 py-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[11px] font-semibold text-[#ECEEF2]">
                              {p.name}
                            </span>
                            <span className="rounded bg-[#161922] px-1.5 py-[1px] font-mono text-[9.5px] text-[#60A5FA]">
                              {p.type}
                            </span>
                            {p.required && (
                              <span className="font-mono text-[9px] text-[#F59E0B]">required</span>
                            )}
                          </div>
                          <span className="font-mono text-[10px] text-[#636875]">
                            e.g. {JSON.stringify(p.example)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#9499A6]">{p.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <pre className="max-h-48 overflow-auto rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3 font-mono text-[10.5px] leading-relaxed text-[#9499A6]">
                  {jsonSchemaPreview}
                </pre>
              )}

              {/* Deterministic Runner Response */}
              <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="flex items-center gap-1.5 text-[#9499A6]">
                    <Zap className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.6} />
                    <span>DETERMINISTIC RESPONSE</span>
                  </span>
                  {testResult ? (
                    <span className="flex items-center gap-1 text-[#22C55E] tabular-nums">
                      <CheckCircle2 className="h-3 w-3" strokeWidth={1.7} />
                      {testResult.durationMs}ms
                    </span>
                  ) : (
                    <span className="text-[#636875]">Idle</span>
                  )}
                </div>

                {testResult ? (
                  <pre className="mt-2 max-h-36 overflow-auto font-mono text-[10.5px] leading-relaxed text-[#ECEEF2]">
                    {JSON.stringify(testResult.payload, null, 2)}
                  </pre>
                ) : (
                  <p className="mt-1.5 font-mono text-[10.5px] text-[#636875]">
                    Click Test Tool Call to invoke {activeTool.name} against {currentServer.name}.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
