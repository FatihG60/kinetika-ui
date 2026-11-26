import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Pause,
  Play,
  Plus,
  Search,
  Terminal,
  Trash2,
  WrapText,
  X,
} from 'lucide-react';

export type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';

export interface StructuredLogEntry {
  id: string;
  seq: number;
  timestamp: string;
  level: LogLevel;
  service: string;
  traceId: string;
  durationMs: number;
  message: string;
  meta: Record<string, string | number | boolean>;
}

export interface LogStreamConsoleProps {
  /** Interval in milliseconds between simulated streaming log lines */
  streamIntervalMs?: number;
  /** Automatically stream new deterministic log entries while visible */
  autoStream?: boolean;
  /** Wrap long log messages onto multiple lines */
  wrapLines?: boolean;
  /** Display UTC timestamps alongside each log entry */
  showTimestamps?: boolean;
  /** Accent color for active toggles and stream indicators */
  accentColor?: string;
  /** Incrementing key to reset the log console to its initial seed */
  replayKey?: number;
  /** Optional outer utility classes */
  className?: string;
}

const LOG_TEMPLATES: {
  level: LogLevel;
  service: string;
  message: string;
  baseDuration: number;
  meta: Record<string, string | number | boolean>;
}[] = [
  {
    level: 'INFO',
    service: 'edge-gateway',
    message: 'Routed canary ingress request via weighted pool iad-04',
    baseDuration: 14,
    meta: { region: 'us-east-1', status: 200, pool: 'canary-15', tls: 'TLSv1.3' },
  },
  {
    level: 'DEBUG',
    service: 'kv-replicator',
    message: 'Synchronized distributed state shard delta across 3 replicas',
    baseDuration: 7,
    meta: { shard: 'shard-08', keysSynced: 42, lagMs: 3, compressed: true },
  },
  {
    level: 'INFO',
    service: 'auth-verifier',
    message: 'Verified Ed25519 session token signature from local keystore',
    baseDuration: 4,
    meta: { kid: 'k_ed25519_04', cacheHit: true, scope: 'deploy:read' },
  },
  {
    level: 'WARN',
    service: 'worker-pool',
    message: 'Upstream connection pool approaching soft saturation threshold (82%)',
    baseDuration: 38,
    meta: { activeSockets: 164, maxSockets: 200, queueDepth: 6 },
  },
  {
    level: 'INFO',
    service: 'tls-terminator',
    message: 'Renewed OCSP staple response for *.internal.local wildcard cert',
    baseDuration: 19,
    meta: { validHours: 168, cipher: 'CHACHA20_POLY1305', stapled: true },
  },
  {
    level: 'ERROR',
    service: 'edge-gateway',
    message: 'Upstream health probe timed out after 500ms on standby node-07',
    baseDuration: 502,
    meta: { node: 'node-07.internal', attempt: 2, circuitOpen: true },
  },
  {
    level: 'DEBUG',
    service: 'worker-pool',
    message: 'Completed graceful socket drain window with zero dropped frames',
    baseDuration: 112,
    meta: { drained: 24, dropped: 0, revision: 'rev-4821' },
  },
  {
    level: 'WARN',
    service: 'kv-replicator',
    message: 'Compacted WAL segment exceeding 16MB compaction watermark',
    baseDuration: 64,
    meta: { segmentId: 'wal-0092', reclaimedMb: 11.4, compacted: true },
  },
];

const LEVEL_STYLES: Record<LogLevel, string> = {
  INFO: 'border-[#3B82F6]/35 bg-[#3B82F6]/12 text-[#60A5FA]',
  WARN: 'border-[#F59E0B]/35 bg-[#F59E0B]/12 text-[#FBBF24]',
  ERROR: 'border-[#EF4444]/40 bg-[#EF4444]/12 text-[#F87171]',
  DEBUG: 'border-[#2A2F40] bg-[#161922] text-[#9499A6]',
};

const BASE_EPOCH_MS = Date.UTC(2026, 10, 25, 18, 30, 0);
const MAX_BUFFER_SIZE = 100;

function formatUtcTime(epochMs: number): string {
  const d = new Date(epochMs);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  const ss = String(d.getUTCSeconds()).padStart(2, '0');
  const ms = String(d.getUTCMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

function generateDeterministicLog(seq: number): StructuredLogEntry {
  const idx = (seq * 5 + 3) % LOG_TEMPLATES.length;
  const tpl = LOG_TEMPLATES[idx];
  const jitter = (seq * 17) % 9;
  const traceHex = ((seq * 2654435761) >>> 0).toString(16).padStart(8, '0');

  return {
    id: `log-${seq}`,
    seq,
    timestamp: formatUtcTime(BASE_EPOCH_MS + seq * 1150),
    level: tpl.level,
    service: tpl.service,
    traceId: `tr_${traceHex}`,
    durationMs: tpl.baseDuration + jitter,
    message: tpl.message,
    meta: { ...tpl.meta, seq },
  };
}

function buildSeedLogs(count: number): StructuredLogEntry[] {
  const list: StructuredLogEntry[] = [];
  for (let i = 1; i <= count; i += 1) {
    list.push(generateDeterministicLog(i));
  }
  return list;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const LogStreamConsole: React.FC<LogStreamConsoleProps> = ({
  streamIntervalMs = 1200,
  autoStream = true,
  wrapLines = false,
  showTimestamps = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeInterval = Math.max(
    300,
    Math.min(5000, Number.isFinite(streamIntervalMs) ? streamIntervalMs : 1200),
  );
  const [logs, setLogs] = useState<StructuredLogEntry[]>(() => buildSeedLogs(8));
  const [isStreaming, setIsStreaming] = useState<boolean>(() => autoStream && !prefersReducedMotion());
  const [wrap, setWrap] = useState<boolean>(wrapLines);
  const [activeLevels, setActiveLevels] = useState<Record<LogLevel, boolean>>({
    INFO: true,
    WARN: true,
    ERROR: true,
    DEBUG: true,
  });
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [isTabHidden, setIsTabHidden] = useState<boolean>(false);

  const seqRef = useRef<number>(8);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setIsStreaming(autoStream && !prefersReducedMotion());
  }, [autoStream]);

  useEffect(() => {
    setWrap(wrapLines);
  }, [wrapLines]);

  useEffect(() => {
    if (replayKey > 0) {
      seqRef.current = 8;
      setLogs(buildSeedLogs(8));
      setExpandedIds({});
      setIsStreaming(autoStream && !prefersReducedMotion());
    }
  }, [replayKey, autoStream]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisChange = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, []);

  const appendLogs = useCallback((count: number) => {
    const batch: StructuredLogEntry[] = [];
    for (let i = 0; i < count; i += 1) {
      seqRef.current += 1;
      batch.push(generateDeterministicLog(seqRef.current));
    }
    setLogs((prev) => {
      const merged = [...prev, ...batch];
      return merged.length > MAX_BUFFER_SIZE
        ? merged.slice(merged.length - MAX_BUFFER_SIZE)
        : merged;
    });
  }, []);

  useEffect(() => {
    if (!isStreaming || isTabHidden) return;
    const id = window.setInterval(() => {
      appendLogs(1);
    }, safeInterval);
    return () => window.clearInterval(id);
  }, [isStreaming, isTabHidden, safeInterval, appendLogs]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !isStreaming) return;
    el.scrollTop = el.scrollHeight;
  }, [logs.length, isStreaming]);

  const levelCounts = useMemo(() => {
    const counts: Record<LogLevel, number> = { INFO: 0, WARN: 0, ERROR: 0, DEBUG: 0 };
    for (const item of logs) {
      counts[item.level] += 1;
    }
    return counts;
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((entry) => {
      if (!activeLevels[entry.level]) return false;
      if (!q) return true;
      return (
        entry.message.toLowerCase().includes(q) ||
        entry.service.toLowerCase().includes(q) ||
        entry.traceId.toLowerCase().includes(q) ||
        JSON.stringify(entry.meta).toLowerCase().includes(q)
      );
    });
  }, [logs, activeLevels, searchQuery]);

  const toggleLevel = useCallback((level: LogLevel) => {
    setActiveLevels((prev) => ({ ...prev, [level]: !prev[level] }));
  }, []);

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Console Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1E2230] bg-[#161922] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <Terminal className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="text-[12.5px] font-semibold text-[#ECEEF2]">Structured Log Stream</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2A2F40] bg-[#0F1117] px-2 py-0.5 font-mono text-[10px] text-[#9499A6]">
            <span
              className={`h-1.5 w-1.5 rounded-full ${isStreaming ? 'bg-[#22C55E]' : 'bg-[#636875]'}`}
            />
            <span>{isStreaming ? 'LIVE' : 'PAUSED'}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsStreaming((s) => !s)}
            className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#0F1117] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
          >
            {isStreaming ? (
              <>
                <Pause className="h-3 w-3 text-[#FBBF24]" strokeWidth={1.75} />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 text-[#22C55E]" strokeWidth={1.75} />
                <span>Resume</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => appendLogs(5)}
            className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#0F1117] px-2.5 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
          >
            <Plus className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
            <span>Burst +5</span>
          </button>

          <button
            type="button"
            aria-pressed={wrap}
            onClick={() => setWrap((w) => !w)}
            title="Toggle line wrapping"
            className={`inline-flex h-7 items-center gap-1 rounded border px-2 text-[11px] transition-colors cursor-pointer ${
              wrap
                ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#ECEEF2]'
                : 'border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
          >
            <WrapText className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span className="hidden sm:inline">Wrap</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setLogs([]);
              setExpandedIds({});
            }}
            aria-label="Clear log buffer"
            className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#0F1117] px-2 text-[11px] text-[#9499A6] transition-colors hover:text-[#F87171] cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {/* Filter Pills + Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0C0E14] px-4 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['INFO', 'WARN', 'ERROR', 'DEBUG'] as LogLevel[]).map((level) => {
            const active = activeLevels[level];
            return (
              <button
                key={level}
                type="button"
                aria-pressed={active}
                onClick={() => toggleLevel(level)}
                className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-medium transition-opacity cursor-pointer ${
                  LEVEL_STYLES[level]
                } ${active ? 'opacity-100' : 'opacity-40'}`}
              >
                <span>{level}</span>
                <span className="tabular-nums opacity-80">{levelCounts[level]}</span>
              </button>
            );
          })}
        </div>

        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#636875]"
            strokeWidth={1.6}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter service, trace, message..."
            aria-label="Filter log stream"
            className="h-7 w-48 sm:w-56 rounded-md border border-[#2A2F40] bg-[#161922] pr-7 pl-8 font-mono text-[11px] text-[#ECEEF2] placeholder-[#636875] outline-none focus:border-[#3B82F6]"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear log filter"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 text-[#636875] hover:text-[#ECEEF2] cursor-pointer"
            >
              <X className="h-3 w-3" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>

      {/* Log Feed */}
      <div
        ref={scrollContainerRef}
        className="h-[290px] overflow-auto bg-[#0A0B0E] p-2 font-mono text-[11px]"
      >
        {filteredLogs.length === 0 ? (
          <div className="flex h-full items-center justify-center text-[#636875]">
            No log lines match active filters. Click Burst +5 or reset filters.
          </div>
        ) : (
          <div className="space-y-0.5">
            {filteredLogs.map((entry) => {
              const isOpen = Boolean(expandedIds[entry.id]);
              return (
                <div
                  key={entry.id}
                  className="rounded border border-transparent transition-colors hover:border-[#1E2230] hover:bg-[#12151E]"
                >
                  <button
                    type="button"
                    onClick={() => toggleExpand(entry.id)}
                    className="flex w-full items-start gap-2 px-2 py-1 text-left cursor-pointer"
                  >
                    <span className="mt-0.5 shrink-0 text-[#636875]">
                      {isOpen ? (
                        <ChevronDown className="h-3 w-3" strokeWidth={1.75} />
                      ) : (
                        <ChevronRight className="h-3 w-3" strokeWidth={1.75} />
                      )}
                    </span>

                    {showTimestamps && (
                      <span className="shrink-0 tabular-nums text-[#636875]">
                        {entry.timestamp}
                      </span>
                    )}

                    <span
                      className={`shrink-0 rounded border px-1.5 py-0 text-[9.5px] font-semibold ${LEVEL_STYLES[entry.level]}`}
                    >
                      {entry.level}
                    </span>

                    <span className="shrink-0 text-[#9499A6]">[{entry.service}]</span>

                    <span
                      className={`min-w-0 flex-1 text-[#ECEEF2] ${
                        wrap ? 'whitespace-pre-wrap break-words' : 'truncate'
                      }`}
                    >
                      {entry.message}
                    </span>

                    <span className="hidden sm:inline shrink-0 tabular-nums text-[#636875]">
                      {entry.durationMs}ms
                    </span>
                  </button>

                  {isOpen && (
                    <div className="mx-7 mb-1.5 rounded border border-[#1E2230] bg-[#0F1117] px-3 py-2 text-[10.5px] text-[#9499A6]">
                      <div className="mb-1 flex flex-wrap items-center gap-3 text-[10px] text-[#636875]">
                        <span>traceId: {entry.traceId}</span>
                        <span className="tabular-nums">duration: {entry.durationMs}ms</span>
                      </div>
                      <pre className="m-0 overflow-x-auto text-[#ECEEF2]">
                        {JSON.stringify(entry.meta, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
