import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp,
  ChevronDown,
  ChevronRight,
  Database,
  FileText,
  Search,
  Sparkles,
} from 'lucide-react';

export interface RagPassage {
  /** Unique passage chunk identifier */
  id: string;
  /** Document title or file path */
  source: string;
  /** Chunk range or section identifier */
  chunkLabel: string;
  /** Token count of retrieved chunk */
  tokens: number;
  /** Dense vector cosine similarity (0..1) */
  cosine: number;
  /** Sparse BM25 lexical relevance score */
  bm25: number;
  /** Initial hybrid RRF fusion rank (1-based) */
  baseRank: number;
  /** Cross-encoder reranked score (0..1) */
  rerankScore: number;
  /** Rank after cross-encoder reranking (1-based) */
  rerankRank: number;
  /** Passage text excerpt */
  excerpt: string;
  /** Terms highlighted as matched spans */
  matchedTerms: string[];
}

export interface RagQueryScenario {
  id: string;
  query: string;
  expansions: string[];
  passages: RagPassage[];
}

export interface RagRetrievalInspectorProps {
  /** Number of top passages displayed (2..6) */
  topK?: number;
  /** Enable cross-encoder reranking pass */
  rerankEnabled?: boolean;
  /** Display query expansion chips beneath search bar */
  showExpansion?: boolean;
  /** Primary accent color for similarity bars, active chips, and highlights */
  accentColor?: string;
  /** Optional outer utility classes */
  className?: string;
}

const RAG_SCENARIOS: RagQueryScenario[] = [
  {
    id: 'ingress-502',
    query: 'edge ingress 502 errors during rolling pod termination',
    expansions: ['preStop', 'GOAWAY', 'readinessProbe', 'SIGTERM', 'keep-alive'],
    passages: [
      {
        id: 'chk-101',
        source: 'runbooks/edge-drain-policy.md',
        chunkLabel: 'chunk #14 · L42-L64',
        tokens: 210,
        cosine: 0.87,
        bm25: 13.4,
        baseRank: 2,
        rerankScore: 0.97,
        rerankRank: 1,
        excerpt:
          'Configure a 1500ms preStop sleep hook so HTTP/2 proxies emit GOAWAY frames before SIGTERM closes active upstream sockets.',
        matchedTerms: ['preStop', 'GOAWAY', 'SIGTERM', 'HTTP/2'],
      },
      {
        id: 'chk-102',
        source: 'incidents/rev4821-postmortem.md',
        chunkLabel: 'chunk #07 · L19-L36',
        tokens: 185,
        cosine: 0.91,
        bm25: 15.2,
        baseRank: 1,
        rerankScore: 0.93,
        rerankRank: 2,
        excerpt:
          'Observed 502 responses clustered within 180ms of pod termination while cached readinessProbe checks continued returning 200 OK.',
        matchedTerms: ['502', 'pod', 'readinessProbe'],
      },
      {
        id: 'chk-103',
        source: 'docs/envoy-keepalive-tuning.md',
        chunkLabel: 'chunk #29 · L108-L132',
        tokens: 196,
        cosine: 0.81,
        bm25: 9.8,
        baseRank: 4,
        rerankScore: 0.89,
        rerankRank: 3,
        excerpt:
          'Ensure upstream keep-alive idle timeout exceeds the ingress pool window by 5s to avoid asymmetric half-closed reset races.',
        matchedTerms: ['keep-alive', 'ingress'],
      },
      {
        id: 'chk-104',
        source: 'deploy/helm/values-prod.yaml',
        chunkLabel: 'chunk #03 · L11-L28',
        tokens: 142,
        cosine: 0.84,
        bm25: 11.6,
        baseRank: 3,
        rerankScore: 0.82,
        rerankRank: 4,
        excerpt:
          'RollingUpdate maxSurge 25% with terminationGracePeriodSeconds set to 20s across all edge ingress worker pools.',
        matchedTerms: ['edge', 'ingress'],
      },
      {
        id: 'chk-105',
        source: 'benchmarks/canary-4k-rps.json',
        chunkLabel: 'chunk #19 · L80-L99',
        tokens: 164,
        cosine: 0.76,
        bm25: 8.4,
        baseRank: 5,
        rerankScore: 0.78,
        rerankRank: 5,
        excerpt:
          'Replay at 4,000 RPS across three rolling restarts yielded 0 dropped connections once preStop drain exceeded endpoint propagation delay.',
        matchedTerms: ['preStop', 'rolling'],
      },
      {
        id: 'chk-106',
        source: 'architecture/mesh-tls-notes.md',
        chunkLabel: 'chunk #41 · L210-L228',
        tokens: 158,
        cosine: 0.69,
        bm25: 6.1,
        baseRank: 6,
        rerankScore: 0.64,
        rerankRank: 6,
        excerpt:
          'mTLS session resumption tickets rotate every 4 hours on regional ingress gateways without dropping established streams.',
        matchedTerms: ['ingress'],
      },
    ],
  },
  {
    id: 'kv-cache',
    query: 'kv-cache prefix hit rate drops on multi-turn tool loops',
    expansions: ['prefix-hash', 'paged-attention', 'eviction', 'system-prompt', 'radix'],
    passages: [
      {
        id: 'chk-201',
        source: 'inference/radix-kv-allocator.md',
        chunkLabel: 'chunk #05 · L22-L44',
        tokens: 224,
        cosine: 0.86,
        bm25: 12.9,
        baseRank: 2,
        rerankScore: 0.96,
        rerankRank: 1,
        excerpt:
          'Pin the immutable system-prompt block at radix tree depth 0 so tool-result mutations do not invalidate shared prefix-hash blocks.',
        matchedTerms: ['system-prompt', 'radix', 'prefix-hash'],
      },
      {
        id: 'chk-202',
        source: 'telemetry/kv-eviction-trace.md',
        chunkLabel: 'chunk #11 · L51-L72',
        tokens: 192,
        cosine: 0.89,
        bm25: 14.5,
        baseRank: 1,
        rerankScore: 0.91,
        rerankRank: 2,
        excerpt:
          'LRU eviction spikes once GPU HBM utilization crosses 84%, reducing multi-turn cache hit ratio from 88% to 43%.',
        matchedTerms: ['eviction', 'cache', 'multi-turn'],
      },
      {
        id: 'chk-203',
        source: 'engine/paged-attention-v3.ts',
        chunkLabel: 'chunk #18 · L90-L115',
        tokens: 178,
        cosine: 0.8,
        bm25: 10.2,
        baseRank: 3,
        rerankScore: 0.87,
        rerankRank: 3,
        excerpt:
          'Coalesce 16-token KV pages under paged-attention block tables to eliminate external fragmentation between concurrent agent loops.',
        matchedTerms: ['paged-attention', 'KV'],
      },
      {
        id: 'chk-204',
        source: 'docs/tool-ordering-guide.md',
        chunkLabel: 'chunk #02 · L09-L26',
        tokens: 150,
        cosine: 0.77,
        bm25: 8.9,
        baseRank: 5,
        rerankScore: 0.84,
        rerankRank: 4,
        excerpt:
          'Sort MCP tool declarations deterministically before serialization so prefix-hash tokens remain identical across worker pods.',
        matchedTerms: ['prefix-hash'],
      },
      {
        id: 'chk-205',
        source: 'benchmarks/speculative-draft.md',
        chunkLabel: 'chunk #12 · L60-L79',
        tokens: 168,
        cosine: 0.75,
        bm25: 9.4,
        baseRank: 4,
        rerankScore: 0.76,
        rerankRank: 5,
        excerpt:
          'Draft head verification reuses parent KV blocks with zero extra memory writes when token acceptance exceeds 78%.',
        matchedTerms: ['KV'],
      },
      {
        id: 'chk-206',
        source: 'ops/gpu-memory-ceilings.md',
        chunkLabel: 'chunk #09 · L30-L47',
        tokens: 144,
        cosine: 0.68,
        bm25: 5.8,
        baseRank: 6,
        rerankScore: 0.62,
        rerankRank: 6,
        excerpt:
          'Reserve 12% VRAM headroom for dynamic activation tensors during 32-batch prefill bursts.',
        matchedTerms: ['bursts'],
      },
    ],
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function renderHighlightedExcerpt(
  excerpt: string,
  terms: string[],
  activeExpansion: string | null,
  accentColor: string,
) {
  const activeList = activeExpansion
    ? Array.from(new Set([activeExpansion, ...terms]))
    : terms;
  if (activeList.length === 0) return <span>{excerpt}</span>;

  const escaped = activeList
    .slice()
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = excerpt.split(regex);

  return (
    <>
      {parts.map((part, idx) => {
        const lower = part.toLowerCase();
        const isMatched = activeList.some((t) => t.toLowerCase() === lower);
        if (!isMatched) return <span key={idx}>{part}</span>;
        const isExpansionHit =
          activeExpansion !== null && activeExpansion.toLowerCase() === lower;
        return (
          <mark
            key={idx}
            className="rounded px-1 py-0.5 font-mono text-[11px]"
            style={{
              backgroundColor: isExpansionHit ? `${accentColor}40` : `${accentColor}22`,
              color: '#ECEEF2',
              boxShadow: isExpansionHit ? `0 0 0 1px ${accentColor}` : undefined,
            }}
          >
            {part}
          </mark>
        );
      })}
    </>
  );
}

export const RagRetrievalInspector: React.FC<RagRetrievalInspectorProps> = ({
  topK = 4,
  rerankEnabled = true,
  showExpansion = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const clampedInitialK = Number.isFinite(topK)
    ? Math.max(2, Math.min(6, Math.round(topK)))
    : 4;

  const [scenarioIdx, setScenarioIdx] = useState<number>(0);
  const [localTopK, setLocalTopK] = useState<number>(clampedInitialK);
  const [rerankerOn, setRerankerOn] = useState<boolean>(rerankEnabled);
  const [selectedExpansion, setSelectedExpansion] = useState<string | null>(null);
  const [expandedPassageId, setExpandedPassageId] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);

  const prevTopKPropRef = useRef<number>(clampedInitialK);
  useEffect(() => {
    if (prevTopKPropRef.current !== clampedInitialK) {
      prevTopKPropRef.current = clampedInitialK;
      setLocalTopK(clampedInitialK);
    }
  }, [clampedInitialK]);

  useEffect(() => {
    setRerankerOn(rerankEnabled);
  }, [rerankEnabled]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const scenario = RAG_SCENARIOS[scenarioIdx];

  const rankedPassages = useMemo(() => {
    const sorted = [...scenario.passages].sort((a, b) =>
      rerankerOn ? a.rerankRank - b.rerankRank : a.baseRank - b.baseRank,
    );
    return sorted.slice(0, localTopK);
  }, [scenario.passages, rerankerOn, localTopK]);

  // Smoothly animate displayed similarity scores when toggling reranker or query
  const targetScores = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of scenario.passages) {
      map[p.id] = rerankerOn ? p.rerankScore : p.cosine;
    }
    return map;
  }, [scenario.passages, rerankerOn]);

  const [displayScores, setDisplayScores] = useState<Record<string, number>>(targetScores);
  const displayScoresRef = useRef<Record<string, number>>(targetScores);

  useEffect(() => {
    if (reducedMotion) {
      displayScoresRef.current = targetScores;
      setDisplayScores(targetScores);
      return undefined;
    }

    let rafId = 0;
    let lastTime = performance.now();
    const onVisibility = () => {
      if (!document.hidden) lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const alpha = 1 - Math.exp(-12 * dt);
      const cur = displayScoresRef.current;
      const next: Record<string, number> = {};
      let maxDelta = 0;

      for (const key of Object.keys(targetScores)) {
        const from = cur[key] ?? targetScores[key];
        const to = targetScores[key];
        const val = from + (to - from) * alpha;
        next[key] = val;
        maxDelta = Math.max(maxDelta, Math.abs(val - to));
      }

      if (maxDelta < 0.002) {
        displayScoresRef.current = targetScores;
        setDisplayScores(targetScores);
        return;
      }

      displayScoresRef.current = next;
      setDisplayScores(next);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [targetScores, reducedMotion]);

  const topKPct = ((localTopK - 2) / 4) * 100;

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header */}
      <div className="border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
              style={{ color: accentColor }}
            >
              <Database className="h-3.5 w-3.5" strokeWidth={1.6} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-semibold text-[#ECEEF2]">
                  Hybrid RAG Retrieval Inspector
                </span>
                <span className="rounded-full border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] text-[#9499A6] tabular-nums">
                  BM25 + Cosine · Top-{localTopK}
                </span>
              </div>
              <p className="font-mono text-[10.5px] text-[#636875]">
                Inspect reciprocal rank fusion vs cross-encoder reranking & matched spans
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setScenarioIdx((prev) => (prev + 1) % RAG_SCENARIOS.length);
              setSelectedExpansion(null);
              setExpandedPassageId(null);
            }}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <Search className="h-3 w-3" strokeWidth={1.6} />
            <span>Switch Query</span>
          </button>
        </div>

        {/* Query Bar + Top-K + Reranker Controls */}
        <div className="mt-3 flex flex-col gap-2.5 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <Search className="h-3.5 w-3.5 shrink-0 text-[#636875]" strokeWidth={1.6} />
              <span className="truncate font-mono text-[11.5px] text-[#ECEEF2]">
                {scenario.query}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* Reranker Before/After Toggle */}
              <div className="inline-flex rounded-md border border-[#2A2F40] bg-[#161922] p-0.5 font-mono text-[10px]">
                <button
                  type="button"
                  onClick={() => setRerankerOn(false)}
                  className="rounded px-2 py-0.5 transition-colors cursor-pointer"
                  style={{
                    backgroundColor: !rerankerOn ? '#2A2F40' : 'transparent',
                    color: !rerankerOn ? '#ECEEF2' : '#9499A6',
                  }}
                >
                  Before
                </button>
                <button
                  type="button"
                  onClick={() => setRerankerOn(true)}
                  className="inline-flex items-center gap-1 rounded px-2 py-0.5 transition-colors cursor-pointer"
                  style={{
                    backgroundColor: rerankerOn ? accentColor : 'transparent',
                    color: rerankerOn ? '#FFFFFF' : '#9499A6',
                  }}
                >
                  <ArrowDownUp className="h-2.5 w-2.5" strokeWidth={1.7} />
                  <span>Reranked</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2230] pt-2">
            {showExpansion ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
                  <Sparkles className="h-2.5 w-2.5" strokeWidth={1.6} />
                  Expansions:
                </span>
                {scenario.expansions.map((term) => {
                  const active = selectedExpansion === term;
                  return (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setSelectedExpansion((prev) => (prev === term ? null : term))}
                      className="rounded border px-1.5 py-0.5 font-mono text-[10px] transition-colors cursor-pointer"
                      style={{
                        borderColor: active ? accentColor : '#2A2F40',
                        backgroundColor: active ? `${accentColor}26` : '#161922',
                        color: active ? '#ECEEF2' : '#9499A6',
                      }}
                    >
                      +{term}
                    </button>
                  );
                })}
              </div>
            ) : (
              <span className="font-mono text-[10px] text-[#636875]">
                Hybrid RRF k=60 · Dense 1536d
              </span>
            )}

            <label className="flex items-center gap-2 font-mono text-[10.5px] text-[#9499A6] tabular-nums">
              <span>Top-K: {localTopK}</span>
              <input
                type="range"
                min={2}
                max={6}
                step={1}
                value={localTopK}
                onChange={(e) => setLocalTopK(Number(e.target.value))}
                className="studio-range w-24"
                style={{ '--range-pct': `${topKPct.toFixed(1)}%` } as React.CSSProperties}
                aria-label="Top-K retrieved passages"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Ranked Passages List */}
      <div className="divide-y divide-[#1E2230] bg-[#0A0B0E]">
        {rankedPassages.map((passage, idx) => {
          const rankDelta = passage.baseRank - passage.rerankRank;
          const activeScore = displayScores[passage.id] ?? (rerankerOn ? passage.rerankScore : passage.cosine);
          const scorePct = Math.max(0, Math.min(100, activeScore * 100));
          const isOpen = expandedPassageId === passage.id;

          return (
            <div
              key={passage.id}
              onClick={() => setExpandedPassageId((prev) => (prev === passage.id ? null : passage.id))}
              className="px-4 py-3 transition-colors hover:bg-[#0F1117] cursor-pointer"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="flex h-5 min-w-[24px] items-center justify-center rounded border px-1 font-mono text-[10px] font-semibold tabular-nums"
                    style={{
                      borderColor: idx === 0 ? accentColor : '#2A2F40',
                      backgroundColor: idx === 0 ? `${accentColor}22` : '#161922',
                      color: idx === 0 ? '#ECEEF2' : '#9499A6',
                    }}
                  >
                    #{idx + 1}
                  </span>

                  {rerankerOn && rankDelta !== 0 && (
                    <span
                      className="rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold tabular-nums"
                      style={{
                        backgroundColor:
                          rankDelta > 0 ? 'rgba(34, 197, 94, 0.14)' : 'rgba(245, 158, 11, 0.14)',
                        color: rankDelta > 0 ? '#22C55E' : '#F59E0B',
                      }}
                    >
                      {rankDelta > 0 ? `+${rankDelta}` : rankDelta}
                    </span>
                  )}

                  <FileText className="h-3.5 w-3.5 shrink-0 text-[#636875]" strokeWidth={1.6} />
                  <span className="truncate font-mono text-[11.5px] font-medium text-[#ECEEF2]">
                    {passage.source}
                  </span>
                  <span className="hidden sm:inline font-mono text-[10px] text-[#636875]">
                    {passage.chunkLabel}
                  </span>
                </div>

                {/* Cosine / Rerank Similarity Bar */}
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] text-[#9499A6] tabular-nums">
                    <span>BM25 {passage.bm25.toFixed(1)}</span>
                    <span className="text-[#636875]">·</span>
                    <span className="text-[#ECEEF2]">
                      {rerankerOn ? 'rerank' : 'cos'} {activeScore.toFixed(2)}
                    </span>
                  </div>
                  <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#161922]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${scorePct.toFixed(1)}%`,
                        backgroundColor: idx === 0 ? accentColor : '#60A5FA',
                      }}
                    />
                  </div>
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.6} />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.6} />
                  )}
                </div>
              </div>

              <p className="mt-2 text-[12px] leading-relaxed text-[#C4C9D4]">
                {renderHighlightedExcerpt(
                  passage.excerpt,
                  passage.matchedTerms,
                  selectedExpansion,
                  accentColor,
                )}
              </p>

              {isOpen && (
                <div className="mt-2.5 flex flex-wrap items-center gap-3 rounded-md border border-[#1E2230] bg-[#161922] px-3 py-1.5 font-mono text-[10px] text-[#9499A6] tabular-nums">
                  <span>id: {passage.id}</span>
                  <span>cos: {passage.cosine.toFixed(2)}</span>
                  <span>rerank: {passage.rerankScore.toFixed(2)}</span>
                  <span>bm25: {passage.bm25.toFixed(1)}</span>
                  <span>tokens: {passage.tokens}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
