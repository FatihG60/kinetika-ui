import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  Search,
  Server,
  X,
} from 'lucide-react';

export type ServiceStatus = 'healthy' | 'degraded' | 'alert';
export type SortKey = 'service' | 'latency' | 'rps' | 'uptime';
export type SortDirection = 'asc' | 'desc';

export interface SparklineServiceRow {
  id: string;
  service: string;
  region: string;
  status: ServiceStatus;
  latencyMs: number;
  p50Ms: number;
  p99Ms: number;
  rps: number;
  uptime: number;
  errorRate: string;
  pods: string;
  note: string;
  series: number[];
}

export interface SparklineTableProps {
  /** Shows inline SVG trend sparklines inside the table and detail strip */
  showSparklines?: boolean;
  /** Enables compact row padding for higher information density */
  dense?: boolean;
  /** Primary accent hex color applied to active sort indicators and sparklines */
  accentColor?: string;
  /** Optional custom service rows */
  rows?: SparklineServiceRow[];
  /** Optional utility classes applied to the outer table frame */
  className?: string;
}

const DEFAULT_ROWS: SparklineServiceRow[] = [
  {
    id: 'svc-gateway',
    service: 'edge-gateway',
    region: 'us-east-1',
    status: 'healthy',
    latencyMs: 12.4,
    p50Ms: 6.1,
    p99Ms: 24.8,
    rps: 18420,
    uptime: 99.99,
    errorRate: '0.01%',
    pods: '24 / 24',
    note: 'TLS 1.3 zero-RTT session cache hit ratio at 94.2%.',
    series: [14, 13, 15, 12, 11, 13, 12, 14, 12, 11, 12, 12.4],
  },
  {
    id: 'svc-router',
    service: 'inference-router',
    region: 'eu-central-1',
    status: 'degraded',
    latencyMs: 38.6,
    p50Ms: 18.2,
    p99Ms: 79.4,
    rps: 6290,
    uptime: 99.84,
    errorRate: '0.18%',
    pods: '15 / 16',
    note: 'Elevated queue depth on shard-b; autoscaler provisioning node.',
    series: [21, 23, 24, 29, 34, 31, 37, 42, 40, 39, 37, 38.6],
  },
  {
    id: 'svc-vector',
    service: 'vector-index',
    region: 'us-west-2',
    status: 'healthy',
    latencyMs: 16.8,
    p50Ms: 9.4,
    p99Ms: 31.0,
    rps: 9840,
    uptime: 99.97,
    errorRate: '0.02%',
    pods: '12 / 12',
    note: 'HNSW efSearch=64 tuned; RAM residency nominal at 68%.',
    series: [19, 18, 17, 18, 16, 17, 15, 16, 17, 16, 17, 16.8],
  },
  {
    id: 'svc-auth',
    service: 'auth-signer',
    region: 'eu-west-1',
    status: 'healthy',
    latencyMs: 8.2,
    p50Ms: 4.3,
    p99Ms: 15.1,
    rps: 14110,
    uptime: 100.0,
    errorRate: '0.00%',
    pods: '8 / 8',
    note: 'Ed25519 key rotation completed cleanly across all replicas.',
    series: [9, 8.5, 8.8, 8.1, 8.4, 7.9, 8.3, 8.0, 8.1, 8.4, 8.1, 8.2],
  },
  {
    id: 'svc-ingest',
    service: 'telemetry-ingest',
    region: 'ap-northeast-1',
    status: 'alert',
    latencyMs: 64.2,
    p50Ms: 28.5,
    p99Ms: 142.0,
    rps: 22150,
    uptime: 99.41,
    errorRate: '1.12%',
    pods: '18 / 20',
    note: 'Backpressure triggered on partition-07 during batch compaction.',
    series: [26, 29, 32, 38, 44, 49, 55, 61, 58, 67, 63, 64.2],
  },
  {
    id: 'svc-cache',
    service: 'cache-shard',
    region: 'us-east-2',
    status: 'healthy',
    latencyMs: 3.4,
    p50Ms: 1.8,
    p99Ms: 7.2,
    rps: 41680,
    uptime: 99.98,
    errorRate: '0.01%',
    pods: '16 / 16',
    note: 'Pipelined L1 ring buffer operating within 4ms SLA.',
    series: [3.8, 3.6, 3.5, 3.7, 3.4, 3.3, 3.5, 3.6, 3.4, 3.3, 3.5, 3.4],
  },
];

const STATUS_META: Record<ServiceStatus, { label: string; color: string }> = {
  healthy: { label: 'Healthy', color: '#22C55E' },
  degraded: { label: 'Degraded', color: '#F59E0B' },
  alert: { label: 'Alert', color: '#EF4444' },
};

const InlineSparkline: React.FC<{
  values: number[];
  color: string;
  width?: number;
  height?: number;
  uid: string;
}> = ({ values, color, width = 88, height = 24, uid }) => {
  const safeVals = values.length > 1 ? values : [0, 0];
  const min = Math.min(...safeVals);
  const max = Math.max(...safeVals);
  const span = Math.max(1e-6, max - min);
  const padX = 3;
  const padY = 3;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const coords = safeVals.map((v, i) => {
    const x = padX + (i / (safeVals.length - 1)) * plotW;
    const y = padY + (1 - (v - min) / span) * plotH;
    return { x, y };
  });

  const linePoints = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const first = coords[0];
  const last = coords[coords.length - 1];
  const areaPath = `M ${first.x.toFixed(1)} ${(height - padY).toFixed(1)} L ${coords
    .map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' L ')} L ${last.x.toFixed(1)} ${(height - padY).toFixed(1)} Z`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <defs>
        <linearGradient id={`spark-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#spark-${uid})`} />
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={linePoints}
      />
      <circle cx={last.x} cy={last.y} r="2" fill={color} />
    </svg>
  );
};

export const SparklineTable: React.FC<SparklineTableProps> = ({
  showSparklines = true,
  dense = false,
  accentColor = '#3B82F6',
  rows,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const sourceRows = rows && rows.length > 0 ? rows : DEFAULT_ROWS;

  const [query, setQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | ServiceStatus>('all');
  const [sortKey, setSortKey] = useState<SortKey>('rps');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [expandedId, setExpandedId] = useState<string | null>(sourceRows[1]?.id ?? null);
  const [containerWidth, setContainerWidth] = useState<number>(680);

  const containerRef = useRef<HTMLDivElement | null>(null);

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

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'service' ? 'asc' : 'desc');
    }
  };

  const visibleRows = useMemo(() => {
    const norm = query.trim().toLowerCase();
    const filtered = sourceRows.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (!norm) return true;
      return (
        row.service.toLowerCase().includes(norm) ||
        row.region.toLowerCase().includes(norm) ||
        row.status.toLowerCase().includes(norm)
      );
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'service') cmp = a.service.localeCompare(b.service);
      else if (sortKey === 'latency') cmp = a.latencyMs - b.latencyMs;
      else if (sortKey === 'rps') cmp = a.rps - b.rps;
      else cmp = a.uptime - b.uptime;
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [query, sortDir, sortKey, sourceRows, statusFilter]);

  const narrow = containerWidth < 520;
  const rowPadY = dense ? 'py-1.5' : 'py-2.5';

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.75} />
    ) : (
      <ArrowDown className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.75} />
    );
  };

  return (
    <div
      ref={containerRef}
      className={`w-full max-w-[700px] overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Top Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1E2230] bg-[#0F1117] px-4 py-3">
        <div className="relative min-w-[170px] flex-1 sm:max-w-[240px]">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#636875]"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter services or region..."
            aria-label="Filter telemetry services"
            className="h-7 w-full rounded-md border border-[#2A2F40] bg-[#161922] pr-7 pl-8 text-[11.5px] text-[#ECEEF2] placeholder-[#636875] outline-none transition-colors focus:border-[#3B82F6]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear service filter"
              className="absolute top-1/2 right-2 -translate-y-1/2 text-[#636875] hover:text-[#ECEEF2] cursor-pointer"
            >
              <X className="h-3 w-3" strokeWidth={1.5} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'healthy', 'degraded', 'alert'] as const).map((status) => {
            const active = statusFilter === status;
            const meta = status === 'all' ? null : STATUS_META[status];
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 text-[10.5px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3B82F6]/60 bg-[#161922] text-[#ECEEF2]'
                    : 'border-[#1E2230] bg-[#0A0B0E] text-[#9499A6] hover:border-[#2A2F40] hover:text-[#ECEEF2]'
                }`}
                style={active ? { borderColor: `${accentColor}88` } : undefined}
              >
                {meta && (
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: meta.color }}
                  />
                )}
                <span>{meta ? meta.label : 'All'}</span>
              </button>
            );
          })}

          <span className="ml-1 font-mono text-[10.5px] tabular-nums text-[#636875]">
            {visibleRows.length}/{sourceRows.length}
          </span>
        </div>
      </div>

      {/* Table Header */}
      <div className="overflow-x-auto">
        <div className="min-w-[340px]">
          <div className="grid grid-cols-12 items-center border-b border-[#1E2230] bg-[#161922]/70 px-4 py-2 text-[10.5px] font-medium tracking-wide text-[#636875] uppercase select-none">
            <div className={showSparklines && !narrow ? 'col-span-4' : 'col-span-5'}>
              <button
                type="button"
                onClick={() => handleSort('service')}
                className="inline-flex items-center gap-1 hover:text-[#ECEEF2] cursor-pointer"
              >
                <span>Service</span>
                {renderSortIcon('service')}
              </button>
            </div>
            <div className="col-span-2 text-right">
              <button
                type="button"
                onClick={() => handleSort('latency')}
                className="inline-flex items-center justify-end gap-1 hover:text-[#ECEEF2] cursor-pointer"
              >
                <span>Latency</span>
                {renderSortIcon('latency')}
              </button>
            </div>
            <div className="col-span-2 text-right">
              <button
                type="button"
                onClick={() => handleSort('rps')}
                className="inline-flex items-center justify-end gap-1 hover:text-[#ECEEF2] cursor-pointer"
              >
                <span>RPS</span>
                {renderSortIcon('rps')}
              </button>
            </div>
            <div className={showSparklines && !narrow ? 'col-span-2 text-right' : 'col-span-3 text-right'}>
              <button
                type="button"
                onClick={() => handleSort('uptime')}
                className="inline-flex items-center justify-end gap-1 hover:text-[#ECEEF2] cursor-pointer"
              >
                <span>Uptime</span>
                {renderSortIcon('uptime')}
              </button>
            </div>
            {showSparklines && !narrow && (
              <div className="col-span-2 text-right">Trend</div>
            )}
          </div>

          {/* Rows */}
          {visibleRows.length === 0 ? (
            <div className="flex flex-col items-center justify-center bg-[#0A0B0E] py-8 text-center">
              <Server className="h-5 w-5 text-[#636875]" strokeWidth={1.5} />
              <p className="mt-2 text-[12px] text-[#9499A6]">No services match the active filter</p>
            </div>
          ) : (
            <div className="divide-y divide-[#1E2230] bg-[#0A0B0E]">
              {visibleRows.map((row) => {
                const expanded = expandedId === row.id;
                const statusMeta = STATUS_META[row.status];
                const sparkColor =
                  row.status === 'alert'
                    ? '#EF4444'
                    : row.status === 'degraded'
                      ? '#F59E0B'
                      : accentColor;

                return (
                  <div key={row.id}>
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => setExpandedId((prev) => (prev === row.id ? null : row.id))}
                      className={`grid w-full grid-cols-12 items-center px-4 ${rowPadY} text-left transition-colors hover:bg-[#12151E] cursor-pointer ${
                        expanded ? 'bg-[#12151E]' : ''
                      }`}
                    >
                      <div
                        className={`${
                          showSparklines && !narrow ? 'col-span-4' : 'col-span-5'
                        } flex items-center gap-2 min-w-0 pr-2`}
                      >
                        {expanded ? (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#9499A6]" strokeWidth={1.5} />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#636875]" strokeWidth={1.5} />
                        )}
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: statusMeta.color }}
                          title={statusMeta.label}
                        />
                        <div className="min-w-0">
                          <div className="truncate font-mono text-[12px] font-medium text-[#ECEEF2]">
                            {row.service}
                          </div>
                          {!dense && (
                            <div className="truncate font-mono text-[10px] text-[#636875]">
                              {row.region}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="col-span-2 text-right font-mono text-[12px] tabular-nums text-[#ECEEF2]">
                        {row.latencyMs.toFixed(1)}
                        <span className="ml-0.5 text-[10px] text-[#636875]">ms</span>
                      </div>

                      <div className="col-span-2 text-right font-mono text-[12px] tabular-nums text-[#9499A6]">
                        {row.rps.toLocaleString()}
                      </div>

                      <div
                        className={`${
                          showSparklines && !narrow ? 'col-span-2' : 'col-span-3'
                        } text-right font-mono text-[12px] tabular-nums`}
                        style={{
                          color: row.status === 'alert' ? '#EF4444' : row.status === 'degraded' ? '#F59E0B' : '#ECEEF2',
                        }}
                      >
                        {row.uptime.toFixed(2)}%
                      </div>

                      {showSparklines && !narrow && (
                        <div className="col-span-2 flex justify-end">
                          <InlineSparkline
                            values={row.series}
                            color={sparkColor}
                            uid={`${uid}-${row.id}`}
                          />
                        </div>
                      )}
                    </button>

                    {/* Expandable Telemetry Detail Strip */}
                    {expanded && (
                      <div className="border-t border-[#1E2230] bg-[#0F1117] px-4 py-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums">
                            <span className="inline-flex items-center gap-1.5 text-[#9499A6]">
                              <Activity className="h-3 w-3" style={{ color: sparkColor }} strokeWidth={1.5} />
                              p50 <span className="text-[#ECEEF2]">{row.p50Ms}ms</span>
                            </span>
                            <span className="text-[#636875]">·</span>
                            <span className="text-[#9499A6]">
                              p99 <span className="text-[#ECEEF2]">{row.p99Ms}ms</span>
                            </span>
                            <span className="text-[#636875]">·</span>
                            <span className="text-[#9499A6]">
                              err <span className="text-[#ECEEF2]">{row.errorRate}</span>
                            </span>
                            <span className="text-[#636875]">·</span>
                            <span className="text-[#9499A6]">
                              pods <span className="text-[#ECEEF2]">{row.pods}</span>
                            </span>
                          </div>

                          {showSparklines && (
                            <div className="flex items-center gap-2 rounded border border-[#1E2230] bg-[#0A0B0E] px-2 py-1">
                              <span className="font-mono text-[9.5px] text-[#636875]">12m window</span>
                              <InlineSparkline
                                values={row.series}
                                color={sparkColor}
                                width={116}
                                height={22}
                                uid={`${uid}-exp-${row.id}`}
                              />
                            </div>
                          )}
                        </div>
                        <p className="mt-2 font-mono text-[11px] text-[#9499A6]">{row.note}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
