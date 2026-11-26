import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  FileCode2,
  ShieldCheck,
} from 'lucide-react';

export interface CitationSource {
  id: number;
  title: string;
  path: string;
  lineRange: string;
  excerpt: string;
  confidence: number;
  status: 'verified' | 'partial';
}

export interface CitationClaimSegment {
  text: string;
  citationId?: number;
}

export interface CitationSpotlightProps {
  /** Display numerical confidence scores on source badges and cards */
  showConfidence?: boolean;
  /** Cross-highlight claims and source excerpts on pointer hover (vs click-only) */
  highlightOnHover?: boolean;
  /** Primary accent color for active citation badges and focus outlines */
  accentColor?: string;
  /** Optional outer utility classes */
  className?: string;
}

const DEFAULT_SOURCES: CitationSource[] = [
  {
    id: 1,
    title: 'Edge Ingress Drain Policy',
    path: 'deploy/helm/edge-ingress.yaml',
    lineRange: 'L42-L58',
    excerpt:
      'Setting preStop sleep to 1500ms ensures active HTTP/2 streams receive GOAWAY frames before kube-proxy removes the pod endpoint.',
    confidence: 0.98,
    status: 'verified',
  },
  {
    id: 2,
    title: 'Telemetry Span Correlation Report',
    path: 'incidents/2026-rev4821-p99.md',
    lineRange: 'L19-L31',
    excerpt:
      'All 19 HTTP 502 responses occurred within 180ms of pod SIGTERM while readiness probes still returned 200 OK on cached intervals.',
    confidence: 0.95,
    status: 'verified',
  },
  {
    id: 3,
    title: 'Zero-Downtime Rollout Benchmark',
    path: 'benchmarks/canary-4k-rps.json',
    lineRange: 'L88-L104',
    excerpt:
      'Dry-run replay at 4,000 req/s completed 3 rolling restarts with 0 dropped sockets and p99 ingress latency stabilized at 14.2ms.',
    confidence: 0.91,
    status: 'verified',
  },
  {
    id: 4,
    title: 'Keep-Alive Timeout Guidance',
    path: 'docs/proxy-tuning.md',
    lineRange: 'L114-L126',
    excerpt:
      'Upstream idle keep-alive timeout should exceed ingress pool timeout by at least 5 seconds to prevent asymmetric half-closed resets.',
    confidence: 0.84,
    status: 'partial',
  },
];

const CLAIM_SEGMENTS: CitationClaimSegment[] = [
  {
    text: 'The transient 502 errors during rolling deploys were triggered when pods terminated active sockets 180ms before readiness deregistration propagated',
    citationId: 2,
  },
  { text: '. ', citationId: undefined },
  {
    text: 'Introducing a 1,500ms preStop drain hook allows proxies to emit HTTP/2 GOAWAY frames prior to endpoint removal',
    citationId: 1,
  },
  { text: ', while ', citationId: undefined },
  {
    text: 'extending upstream keep-alive timeouts beyond the ingress pool window eliminates half-closed race resets',
    citationId: 4,
  },
  { text: '. ', citationId: undefined },
  {
    text: 'Under 4,000 req/s canary verification, three consecutive restarts recorded zero dropped connections and held p99 latency at 14.2ms',
    citationId: 3,
  },
  { text: '.', citationId: undefined },
];

export const CitationSpotlight: React.FC<CitationSpotlightProps> = ({
  showConfidence = true,
  highlightOnHover = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [pinnedId, setPinnedId] = useState<number | null>(1);
  const [copied, setCopied] = useState<boolean>(false);

  const activeId = hoveredId ?? pinnedId;

  const avgConfidence = useMemo(() => {
    const sum = DEFAULT_SOURCES.reduce((acc, s) => acc + s.confidence, 0);
    return sum / DEFAULT_SOURCES.length;
  }, []);

  const handleEnter = (id: number) => {
    if (highlightOnHover) {
      setHoveredId(id);
    }
  };

  const handleLeave = () => {
    if (highlightOnHover) {
      setHoveredId(null);
    }
  };

  const handleTogglePin = (id: number) => {
    setPinnedId((prev) => (prev === id ? null : id));
  };

  const handleCopyGrounded = async () => {
    const body = CLAIM_SEGMENTS.map((seg) =>
      seg.citationId ? `${seg.text} [${seg.citationId}]` : seg.text,
    ).join('');
    const refs = DEFAULT_SOURCES.map(
      (s) => `[${s.id}] ${s.title} (${s.path}:${s.lineRange})`,
    ).join('\n');
    try {
      await navigator.clipboard.writeText(`${body}\n\nSources:\n${refs}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  const activeSource = DEFAULT_SOURCES.find((s) => s.id === activeId) ?? null;

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Grounded Response Spotlight
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#22C55E]/40 bg-[#22C55E]/15 px-2 py-0.5 font-mono text-[10px] font-medium text-[#22C55E] tabular-nums">
                <CheckCircle2 className="h-2.5 w-2.5" strokeWidth={1.5} />
                4/4 cited
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875] tabular-nums">
              {highlightOnHover ? 'Hover or click' : 'Click'} inline [n] badges or source cards
              {showConfidence ? ` · ${Math.round(avgConfidence * 100)}% avg grounding` : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyGrounded}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.5} />
              <span className="text-[#22C55E]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" strokeWidth={1.5} />
              <span>Copy Answer</span>
            </>
          )}
        </button>
      </div>

      {/* Grounded Answer Paragraph */}
      <div className="border-b border-[#1E2230] bg-[#0A0B0E] px-5 py-4 text-[13.5px] leading-[1.7] text-[#C8CCD6]">
        {CLAIM_SEGMENTS.map((seg, idx) => {
          if (!seg.citationId) {
            return <span key={idx}>{seg.text}</span>;
          }

          const cid = seg.citationId;
          const isActive = activeId === cid;
          const isDimmed = activeId !== null && !isActive;

          return (
            <span
              key={idx}
              onMouseEnter={() => handleEnter(cid)}
              onMouseLeave={handleLeave}
              onClick={() => handleTogglePin(cid)}
              className={`rounded px-1 py-0.5 transition-all duration-150 cursor-pointer ${
                isDimmed ? 'opacity-45' : 'opacity-100'
              }`}
              style={
                isActive
                  ? {
                      backgroundColor: `${accentColor}24`,
                      color: '#ECEEF2',
                      boxShadow: `inset 0 -1px 0 ${accentColor}`,
                    }
                  : undefined
              }
            >
              <span>{seg.text}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleTogglePin(cid);
                }}
                aria-label={`Inspect citation ${cid}`}
                aria-pressed={pinnedId === cid}
                className="mx-1 inline-flex h-4 min-w-[20px] -translate-y-0.5 items-center justify-center rounded border px-1 font-mono text-[10px] font-semibold tabular-nums transition-colors cursor-pointer"
                style={{
                  borderColor: isActive ? accentColor : '#2A2F40',
                  backgroundColor: isActive ? accentColor : '#161922',
                  color: isActive ? '#FFFFFF' : '#9499A6',
                }}
              >
                {cid}
              </button>
            </span>
          );
        })}
      </div>

      {/* Verified Source Excerpt Cards */}
      <div className="space-y-2.5 bg-[#0F1117] p-4">
        <div className="flex items-center justify-between font-mono text-[10.5px] text-[#636875]">
          <span className="inline-flex items-center gap-1.5 uppercase tracking-wider">
            <BookOpen className="h-3 w-3" strokeWidth={1.5} />
            Retrieved Evidence ({DEFAULT_SOURCES.length})
          </span>
          {activeSource && (
            <span className="text-[#9499A6]">
              Spotlight: [{activeSource.id}] {activeSource.path}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DEFAULT_SOURCES.map((source) => {
            const isActive = activeId === source.id;
            const isPinned = pinnedId === source.id;
            const statusColor = source.status === 'verified' ? '#22C55E' : '#F59E0B';

            return (
              <button
                key={source.id}
                type="button"
                onMouseEnter={() => handleEnter(source.id)}
                onMouseLeave={handleLeave}
                onClick={() => handleTogglePin(source.id)}
                className={`flex flex-col justify-between rounded-lg border p-3 text-left transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#161922]'
                    : 'border-[#1E2230] bg-[#0B0D13] hover:border-[#2A2F40]'
                }`}
                style={
                  isActive
                    ? {
                        borderColor: accentColor,
                        boxShadow: `0 0 0 1px ${accentColor}33`,
                      }
                    : undefined
                }
              >
                <div>
                  <div className="flex items-center justify-between gap-2 pb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded border font-mono text-[10.5px] font-semibold tabular-nums"
                        style={{
                          borderColor: isActive ? accentColor : '#2A2F40',
                          backgroundColor: isActive ? accentColor : '#161922',
                          color: isActive ? '#FFFFFF' : '#ECEEF2',
                        }}
                      >
                        {source.id}
                      </span>
                      <span className="truncate text-[12px] font-medium text-[#ECEEF2]">
                        {source.title}
                      </span>
                    </div>

                    {showConfidence && (
                      <span
                        className="shrink-0 rounded border px-1.5 py-[1px] font-mono text-[9.5px] font-semibold tabular-nums"
                        style={{
                          borderColor: `${statusColor}44`,
                          backgroundColor: `${statusColor}16`,
                          color: statusColor,
                        }}
                      >
                        {(source.confidence * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>

                  <p className="text-[11.5px] leading-relaxed text-[#9499A6]">
                    &ldquo;{source.excerpt}&rdquo;
                  </p>
                </div>

                <div className="mt-2.5 flex items-center justify-between border-t border-[#1E2230] pt-2 font-mono text-[10px] text-[#636875]">
                  <span className="inline-flex items-center gap-1 truncate">
                    <FileCode2 className="h-3 w-3 shrink-0" strokeWidth={1.5} />
                    <span className="truncate">{source.path}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-[#9499A6]">
                    {source.lineRange}
                    {isPinned ? ' · PINNED' : ''}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
