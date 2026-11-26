import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronRight,
  GitCommitHorizontal,
  MessageSquare,
  Plus,
  Rocket,
  RotateCcw,
} from 'lucide-react';

export type ActivityCategory = 'commit' | 'comment' | 'deploy';
export type ActivityFilter = 'all' | ActivityCategory;

export interface ActivityEvent {
  id: string;
  category: ActivityCategory;
  actorName: string;
  actorInitials: string;
  actorColor: string;
  action: string;
  target: string;
  timestamp: string;
  chipSummary: string;
  metadata: { label: string; value: string }[];
}

export interface ActivityFeedStreamProps {
  /** Initial workspace activity stream items */
  events?: ActivityEvent[];
  /** Active category filter ('all' | 'commit' | 'comment' | 'deploy') */
  defaultFilter?: ActivityFilter;
  /** Automatically appends simulated live events at regular intervals */
  autoStream?: boolean;
  /** Displays expandable structured metadata chips on event rows */
  showMetadata?: boolean;
  /** Maximum number of visible events retained in the feed window (4 to 12) */
  maxItems?: number;
  /** Primary accent hex color for active filter tabs and stream highlights */
  accentColor?: string;
  /** Optional utility classes applied to the outer feed container */
  className?: string;
}

export const DEFAULT_ACTIVITY_EVENTS: ActivityEvent[] = [
  {
    id: 'evt-1',
    category: 'deploy',
    actorName: 'Tariq Rahman',
    actorInitials: 'TR',
    actorColor: '#22C55E',
    action: 'promoted release build to',
    target: 'prod-iad-04',
    timestamp: '14:32:18',
    chipSummary: 'v2.4.6 · 1.2s canary',
    metadata: [
      { label: 'release', value: 'v2.4.6' },
      { label: 'region', value: 'us-east-1' },
      { label: 'health', value: '24/24 pods' },
    ],
  },
  {
    id: 'evt-2',
    category: 'commit',
    actorName: 'Maya Kim',
    actorInitials: 'MK',
    actorColor: '#3B82F6',
    action: 'pushed CRDT cursor interpolation to',
    target: 'feat/mesh-presence',
    timestamp: '14:29:44',
    chipSummary: 'sha: 8c4a91f · +64/-18',
    metadata: [
      { label: 'branch', value: 'feat/mesh-presence' },
      { label: 'commit', value: '8c4a91fd02' },
      { label: 'files', value: '3 modified' },
    ],
  },
  {
    id: 'evt-3',
    category: 'comment',
    actorName: 'Sora Sato',
    actorInitials: 'SR',
    actorColor: '#A855F7',
    action: 'pinned layout feedback on',
    target: 'Pin #2 · Mobile Chart',
    timestamp: '14:24:09',
    chipSummary: 'thread: 2 replies',
    metadata: [
      { label: 'board', value: 'Dashboard v2' },
      { label: 'status', value: 'open' },
      { label: 'coords', value: '68%, 56%' },
    ],
  },
  {
    id: 'evt-4',
    category: 'commit',
    actorName: 'Elena Novak',
    actorInitials: 'EN',
    actorColor: '#F59E0B',
    action: 'updated RBAC policy schema in',
    target: 'core/permissions.ts',
    timestamp: '14:18:52',
    chipSummary: 'sha: 3d11b0c · +39/-7',
    metadata: [
      { label: 'branch', value: 'main' },
      { label: 'commit', value: '3d11b0c9a4' },
      { label: 'checks', value: '4/4 passed' },
    ],
  },
  {
    id: 'evt-5',
    category: 'deploy',
    actorName: 'Devon Park',
    actorInitials: 'DP',
    actorColor: '#06B6D4',
    action: 'synced edge cache manifest on',
    target: 'eu-central-1',
    timestamp: '14:11:03',
    chipSummary: 'ttl: 300s · 0ms drift',
    metadata: [
      { label: 'edge_pop', value: 'fra-02' },
      { label: 'hit_ratio', value: '99.4%' },
      { label: 'status', value: 'verified' },
    ],
  },
];

const SIMULATED_EVENTS: Omit<ActivityEvent, 'id' | 'timestamp'>[] = [
  {
    category: 'commit',
    actorName: 'Maya Kim',
    actorInitials: 'MK',
    actorColor: '#3B82F6',
    action: 'merged spring transition preset into',
    target: 'main',
    chipSummary: 'sha: f72e81b · +28/-9',
    metadata: [
      { label: 'branch', value: 'main' },
      { label: 'commit', value: 'f72e81b41e' },
      { label: 'reviewer', value: 'Sora Sato' },
    ],
  },
  {
    category: 'comment',
    actorName: 'Tariq Rahman',
    actorInitials: 'TR',
    actorColor: '#22C55E',
    action: 'resolved annotation thread on',
    target: 'Pin #1 · Token Map',
    chipSummary: 'resolved · 3 replies',
    metadata: [
      { label: 'board', value: 'Design System' },
      { label: 'status', value: 'resolved' },
      { label: 'latency', value: '4m turnaround' },
    ],
  },
  {
    category: 'deploy',
    actorName: 'Sora Sato',
    actorInitials: 'SR',
    actorColor: '#A855F7',
    action: 'triggered preview snapshot for',
    target: 'staging-pr-421',
    chipSummary: 'bundle: 142 kB · 890ms',
    metadata: [
      { label: 'preview', value: 'pr-421.internal' },
      { label: 'region', value: 'global-edge' },
      { label: 'checks', value: 'passed' },
    ],
  },
];

function formatNowClock(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function renderCategoryIcon(category: ActivityCategory) {
  switch (category) {
    case 'commit':
      return <GitCommitHorizontal className="h-3.5 w-3.5 text-[#60A5FA]" strokeWidth={1.6} />;
    case 'comment':
      return <MessageSquare className="h-3.5 w-3.5 text-[#A855F7]" strokeWidth={1.6} />;
    case 'deploy':
      return <Rocket className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.6} />;
  }
}

export const ActivityFeedStream: React.FC<ActivityFeedStreamProps> = ({
  events = DEFAULT_ACTIVITY_EVENTS,
  defaultFilter = 'all',
  autoStream = false,
  showMetadata = true,
  maxItems = 8,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeMaxItems = Number.isFinite(maxItems)
    ? Math.max(4, Math.min(12, Math.round(maxItems)))
    : 8;

  const [streamEvents, setStreamEvents] = useState<ActivityEvent[]>(() =>
    events.length > 0 ? events : DEFAULT_ACTIVITY_EVENTS,
  );
  const [filter, setFilter] = useState<ActivityFilter>(defaultFilter);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({ 'evt-1': true });
  const [latestId, setLatestId] = useState<string | null>(null);

  const simIndexRef = useRef<number>(0);
  const nextIdRef = useRef<number>(100);
  const isHiddenRef = useRef<boolean>(false);

  useEffect(() => {
    setFilter(defaultFilter);
  }, [defaultFilter]);

  useEffect(() => {
    const onVisibility = () => {
      isHiddenRef.current = document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const pushSimulatedEvent = useCallback(() => {
    const tpl = SIMULATED_EVENTS[simIndexRef.current % SIMULATED_EVENTS.length];
    simIndexRef.current += 1;
    const newId = `evt-sim-${nextIdRef.current++}`;
    const entry: ActivityEvent = {
      ...tpl,
      id: newId,
      timestamp: formatNowClock(),
    };
    setLatestId(newId);
    setStreamEvents((prev) => [entry, ...prev].slice(0, safeMaxItems));
  }, [safeMaxItems]);

  useEffect(() => {
    if (!autoStream) return undefined;
    const timer = window.setInterval(() => {
      if (!isHiddenRef.current) {
        pushSimulatedEvent();
      }
    }, 3200);
    return () => window.clearInterval(timer);
  }, [autoStream, pushSimulatedEvent]);

  const counts = useMemo(() => {
    const c = { all: 0, commit: 0, comment: 0, deploy: 0 };
    const capped = streamEvents.slice(0, safeMaxItems);
    c.all = capped.length;
    for (const evt of capped) {
      c[evt.category] += 1;
    }
    return c;
  }, [streamEvents, safeMaxItems]);

  const visibleEvents = useMemo(() => {
    const capped = streamEvents.slice(0, safeMaxItems);
    if (filter === 'all') return capped;
    return capped.filter((evt) => evt.category === filter);
  }, [streamEvents, safeMaxItems, filter]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleReset = () => {
    const base = events.length > 0 ? events : DEFAULT_ACTIVITY_EVENTS;
    setStreamEvents(base);
    setLatestId(null);
    setExpandedIds({ [base[0]?.id ?? 'evt-1']: true });
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Feed Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-6 w-6 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Activity className="h-3.5 w-3.5" strokeWidth={1.5} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] font-semibold tracking-tight text-[#ECEEF2]">
                Activity Stream
              </span>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
                {counts.all} events
              </span>
            </div>
            <p className="font-mono text-[10px] text-[#636875]">
              Chronological workspace commits, reviews &amp; edge deploys
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={pushSimulatedEvent}
            style={{ borderColor: `${accentColor}55` }}
            className="inline-flex items-center gap-1.5 rounded-md border bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#1E2230] cursor-pointer"
          >
            <Plus className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.75} />
            <span>Simulate Event</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="Reset stream"
            aria-label="Reset stream"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D12] px-4 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'commit', label: 'Commits' },
              { id: 'comment', label: 'Comments' },
              { id: 'deploy', label: 'Deploys' },
            ] as { id: ActivityFilter; label: string }[]
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                style={
                  active
                    ? { borderColor: `${accentColor}66`, color: '#ECEEF2', backgroundColor: '#161922' }
                    : undefined
                }
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3B82F6]/60'
                    : 'border-transparent text-[#9499A6] hover:bg-[#161922]/60 hover:text-[#ECEEF2]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[10px] tabular-nums text-[#636875]">
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[10px] text-[#636875]">
          <span
            className={`h-1.5 w-1.5 rounded-full ${autoStream ? 'bg-[#22C55E]' : 'bg-[#636875]'}`}
          />
          {autoStream ? 'Live stream' : 'Manual'}
        </span>
      </div>

      {/* Timeline Event List */}
      <div className="max-h-[340px] overflow-y-auto px-4 py-3">
        {visibleEvents.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#2A2F40] bg-[#0A0B0E] px-4 py-8 text-center text-[12px] text-[#636875]">
            No events matching this category filter.
          </div>
        ) : (
          <div className="relative space-y-2.5">
            {visibleEvents.map((evt, idx) => {
              const isExpanded = Boolean(expandedIds[evt.id]);
              const isNew = latestId === evt.id;
              const isLast = idx === visibleEvents.length - 1;

              return (
                <div key={evt.id} className="relative flex gap-3">
                  {/* Vertical Connector Rail */}
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className="absolute left-[13px] top-7 -bottom-3 w-px bg-[#1E2230]"
                    />
                  )}

                  {/* Category Node Icon */}
                  <div className="relative z-10 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#2A2F40] bg-[#161922]">
                    {renderCategoryIcon(evt.category)}
                  </div>

                  {/* Event Row Card */}
                  <div
                    style={isNew ? { borderColor: `${accentColor}66` } : undefined}
                    className="min-w-0 flex-1 rounded-lg border border-[#1E2230] bg-[#0B0D12] px-3 py-2 transition-colors"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[12px] leading-snug">
                        <span
                          style={{ borderColor: `${evt.actorColor}55`, color: evt.actorColor }}
                          className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border bg-[#161922] font-mono text-[8.5px] font-semibold"
                        >
                          {evt.actorInitials}
                        </span>
                        <span className="font-medium text-[#ECEEF2]">{evt.actorName}</span>
                        <span className="text-[#9499A6]">{evt.action}</span>
                        <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10.5px] text-[#ECEEF2]">
                          {evt.target}
                        </span>
                      </div>

                      <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#636875]">
                        {evt.timestamp}
                      </span>
                    </div>

                    {showMetadata && (
                      <div className="mt-2">
                        <button
                          type="button"
                          onClick={() => toggleExpand(evt.id)}
                          aria-expanded={isExpanded}
                          className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] text-[#9499A6] transition-colors hover:border-[#3B82F6]/50 hover:text-[#ECEEF2] cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronDown className="h-3 w-3" strokeWidth={1.6} />
                          ) : (
                            <ChevronRight className="h-3 w-3" strokeWidth={1.6} />
                          )}
                          <span>{evt.chipSummary}</span>
                        </button>

                        {isExpanded && (
                          <div className="mt-2 grid grid-cols-1 gap-1.5 rounded border border-[#1E2230] bg-[#0A0B0E] px-2.5 py-2 sm:grid-cols-3">
                            {evt.metadata.map((m) => (
                              <div key={m.label} className="min-w-0 font-mono text-[10px]">
                                <span className="text-[#636875]">{m.label}: </span>
                                <span className="truncate text-[#ECEEF2]">{m.value}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
