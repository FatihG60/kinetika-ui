import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Gauge,
  RefreshCw,
  Wrench,
} from 'lucide-react';

export type SuggestionIntent = 'refactor' | 'explain' | 'benchmark' | 'test';

export interface SuggestionChipItem {
  /** Unique chip identifier */
  id: string;
  /** Categorized intent tag */
  intent: SuggestionIntent;
  /** Short pill headline */
  label: string;
  /** Expanded prompt payload dispatched on click or shortcut */
  promptPreview: string;
  /** Estimated follow-up token footprint */
  estimatedTokens: number;
}

export interface AiSuggestionChipsProps {
  /** Display 1..4 keyboard shortcut badges on each intent pill */
  showShortcuts?: boolean;
  /** Show live transition telemetry strip when a chip is dispatched */
  showTelemetry?: boolean;
  /** Allow pressing keys 1..4 when focused inside the deck to trigger chips */
  enableKeyboard?: boolean;
  /** Primary accent color for active dispatch ring and progress meter */
  accentColor?: string;
  /** Optional callback fired once a suggestion pill finishes dispatch transition */
  onDispatch?: (item: SuggestionChipItem) => void;
  /** Optional outer utility classes */
  className?: string;
}

const SUGGESTION_DECKS: SuggestionChipItem[][] = [
  [
    {
      id: 'deck1-refactor',
      intent: 'refactor',
      label: 'Extract pure reducer',
      promptPreview: 'Extract transition state into a pure reducer free of nested updaters.',
      estimatedTokens: 320,
    },
    {
      id: 'deck1-explain',
      intent: 'explain',
      label: 'Trace drain sequence',
      promptPreview: 'Walk through the socket drain sequence and GOAWAY frame ordering.',
      estimatedTokens: 240,
    },
    {
      id: 'deck1-benchmark',
      intent: 'benchmark',
      label: 'Profile p99 frame time',
      promptPreview: 'Benchmark Canvas 2D draw time at 2x DPR across 600 simulation frames.',
      estimatedTokens: 410,
    },
    {
      id: 'deck1-test',
      intent: 'test',
      label: 'Generate StrictMode spec',
      promptPreview: 'Write double-invoke StrictMode tests asserting zero duplicate timers.',
      estimatedTokens: 380,
    },
  ],
  [
    {
      id: 'deck2-refactor',
      intent: 'refactor',
      label: 'Deduplicate ring sampler',
      promptPreview: 'Unify horizontal and radial waveform samplers behind a shared buffer helper.',
      estimatedTokens: 295,
    },
    {
      id: 'deck2-explain',
      intent: 'explain',
      label: 'Summarize KV cache hits',
      promptPreview: 'Explain why prefix eviction occurs at 82% context utilization.',
      estimatedTokens: 215,
    },
    {
      id: 'deck2-benchmark',
      intent: 'benchmark',
      label: 'Compare BM25 vs Cosine',
      promptPreview: 'Measure top-5 recall delta before and after cross-encoder reranking.',
      estimatedTokens: 360,
    },
    {
      id: 'deck2-test',
      intent: 'test',
      label: 'Fuzz malformed JSON',
      promptPreview: 'Add adversarial partial-stream JSON schema validation edge cases.',
      estimatedTokens: 345,
    },
  ],
  [
    {
      id: 'deck3-refactor',
      intent: 'refactor',
      label: 'Guard NaN vector math',
      promptPreview: 'Add Number.isFinite clamps before computing radial gradients.',
      estimatedTokens: 260,
    },
    {
      id: 'deck3-explain',
      intent: 'explain',
      label: 'Map tool call bottlenecks',
      promptPreview: 'Highlight serial MCP dependencies blocking parallel execution lanes.',
      estimatedTokens: 280,
    },
    {
      id: 'deck3-benchmark',
      intent: 'benchmark',
      label: 'Measure TTFT under burst',
      promptPreview: 'Simulate 64 concurrent prompts and plot P50 vs P95 TTFT latency.',
      estimatedTokens: 430,
    },
    {
      id: 'deck3-test',
      intent: 'test',
      label: 'Verify reduced-motion',
      promptPreview: 'Assert all animated canvases snap cleanly when reduced-motion is enabled.',
      estimatedTokens: 310,
    },
  ],
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function intentMeta(intent: SuggestionIntent): {
  tag: string;
  color: string;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
} {
  switch (intent) {
    case 'refactor':
      return { tag: 'REFACTOR', color: '#60A5FA', icon: Wrench };
    case 'explain':
      return { tag: 'EXPLAIN', color: '#A78BFA', icon: BookOpen };
    case 'benchmark':
      return { tag: 'BENCHMARK', color: '#F59E0B', icon: Gauge };
    case 'test':
      return { tag: 'TEST', color: '#22C55E', icon: FlaskConical };
  }
}

interface DispatchTelemetry {
  item: SuggestionChipItem;
  shortcutIndex: number;
  phase: 'routing' | 'dispatched';
  progress: number;
  latencyMs: number;
}

export const AiSuggestionChips: React.FC<AiSuggestionChipsProps> = ({
  showShortcuts = true,
  showTelemetry = true,
  enableKeyboard = true,
  accentColor = '#3B82F6',
  onDispatch,
  className = '',
}) => {
  const [deckIndex, setDeckIndex] = useState<number>(0);
  const [dispatchCount, setDispatchCount] = useState<number>(0);
  const [telemetry, setTelemetry] = useState<DispatchTelemetry>({
    item: SUGGESTION_DECKS[0][0],
    shortcutIndex: 1,
    phase: 'dispatched',
    progress: 1,
    latencyMs: 14,
  });
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);

  const onDispatchRef = useRef(onDispatch);
  useEffect(() => {
    onDispatchRef.current = onDispatch;
  }, [onDispatch]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const currentDeck = useMemo(() => SUGGESTION_DECKS[deckIndex], [deckIndex]);

  const activeTransitionRef = useRef<{
    active: boolean;
    progress: number;
    targetItem: SuggestionChipItem | null;
    shortcutIndex: number;
    latencyMs: number;
  }>({
    active: false,
    progress: 1,
    targetItem: null,
    shortcutIndex: 1,
    latencyMs: 14,
  });

  // Animate dispatch transition progress smoothly via RAF
  useEffect(() => {
    if (telemetry.phase !== 'routing') return undefined;

    if (reducedMotion) {
      activeTransitionRef.current.active = false;
      setTelemetry((prev) => ({
        ...prev,
        phase: 'dispatched',
        progress: 1,
      }));
      onDispatchRef.current?.(telemetry.item);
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

      const state = activeTransitionRef.current;
      if (!state.active) return;

      const nextProgress = Math.min(1, state.progress + dt * 3.1);
      state.progress = nextProgress;

      if (nextProgress >= 1) {
        state.active = false;
        setTelemetry((prev) => ({
          ...prev,
          phase: 'dispatched',
          progress: 1,
        }));
        if (state.targetItem) {
          onDispatchRef.current?.(state.targetItem);
        }
        return;
      }

      setTelemetry((prev) => ({
        ...prev,
        progress: nextProgress,
      }));
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [telemetry.phase, telemetry.item, reducedMotion]);

  const triggerChip = (item: SuggestionChipItem, idx: number) => {
    const simulatedLatency = 11 + ((item.estimatedTokens % 17) + idx * 3);
    activeTransitionRef.current = {
      active: true,
      progress: reducedMotion ? 1 : 0.08,
      targetItem: item,
      shortcutIndex: idx + 1,
      latencyMs: simulatedLatency,
    };
    setDispatchCount((c) => c + 1);
    setTelemetry({
      item,
      shortcutIndex: idx + 1,
      phase: reducedMotion ? 'dispatched' : 'routing',
      progress: reducedMotion ? 1 : 0.08,
      latencyMs: simulatedLatency,
    });
    if (reducedMotion) {
      onDispatchRef.current?.(item);
    }
  };

  const handleRefreshDeck = () => {
    setDeckIndex((prev) => (prev + 1) % SUGGESTION_DECKS.length);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!enableKeyboard) return;
    if (e.key >= '1' && e.key <= '4') {
      const idx = Number(e.key) - 1;
      const target = currentDeck[idx];
      if (target) {
        e.preventDefault();
        triggerChip(target, idx);
      }
    }
  };

  const activeMeta = intentMeta(telemetry.item.intent);

  return (
    <div
      tabIndex={enableKeyboard ? 0 : undefined}
      onKeyDown={handleKeyDown}
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl outline-none focus-visible:ring-1 focus-visible:ring-[#3B82F6] ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Activity className="h-3.5 w-3.5" strokeWidth={1.6} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Contextual Follow-Up Chips
              </span>
              <span className="rounded-full border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] text-[#9499A6] tabular-nums">
                Deck {deckIndex + 1} / {SUGGESTION_DECKS.length}
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Click an intent pill{enableKeyboard ? ' or press 1-4 when focused' : ''} to dispatch follow-up
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRefreshDeck}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
        >
          <RefreshCw className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Categorized Intent Pill Bar */}
      <div className="grid grid-cols-1 gap-2 bg-[#0A0B0E] p-4 sm:grid-cols-2">
        {currentDeck.map((item, idx) => {
          const meta = intentMeta(item.intent);
          const Icon = meta.icon;
          const isSelected = telemetry.item.id === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => triggerChip(item, idx)}
              className="group flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition-all cursor-pointer"
              style={{
                borderColor: isSelected ? accentColor : '#2A2F40',
                backgroundColor: isSelected ? '#161B29' : '#161922',
              }}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {showShortcuts && (
                  <kbd
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded border font-mono text-[10px] font-semibold tabular-nums"
                    style={{
                      borderColor: isSelected ? accentColor : '#2A2F40',
                      backgroundColor: isSelected ? `${accentColor}26` : '#0F1117',
                      color: isSelected ? '#ECEEF2' : '#9499A6',
                    }}
                  >
                    {idx + 1}
                  </kbd>
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="inline-flex items-center gap-1 font-mono text-[9.5px] font-semibold"
                      style={{ color: meta.color }}
                    >
                      <Icon className="h-2.5 w-2.5" strokeWidth={1.7} />
                      {meta.tag}
                    </span>
                  </div>
                  <div className="truncate text-[12px] font-medium text-[#ECEEF2]">
                    {item.label}
                  </div>
                </div>
              </div>

              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 text-[#636875] transition-transform group-hover:translate-x-0.5 group-hover:text-[#ECEEF2]"
                strokeWidth={1.6}
              />
            </button>
          );
        })}
      </div>

      {/* Transition Telemetry Strip */}
      {showTelemetry && (
        <div className="border-t border-[#1E2230] bg-[#0F1117] px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-[10.5px]">
              <CheckCircle2
                className="h-3.5 w-3.5"
                style={{
                  color: telemetry.phase === 'dispatched' ? '#22C55E' : accentColor,
                }}
                strokeWidth={1.7}
              />
              <span className="text-[#ECEEF2]">
                {telemetry.phase === 'dispatched' ? 'Dispatched' : 'Routing'}{' '}
                <span style={{ color: activeMeta.color }}>{activeMeta.tag}</span>
              </span>
              <span className="text-[#636875] tabular-nums">
                · key [{telemetry.shortcutIndex}] · {telemetry.latencyMs}ms · +{telemetry.item.estimatedTokens} tok
              </span>
            </div>

            <span className="font-mono text-[10px] text-[#636875] tabular-nums">
              dispatches: {dispatchCount}
            </span>
          </div>

          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#161922]">
            <div
              className="h-full rounded-full transition-colors"
              style={{
                width: `${Math.round(telemetry.progress * 100)}%`,
                backgroundColor:
                  telemetry.phase === 'dispatched' ? '#22C55E' : accentColor,
              }}
            />
          </div>

          <p className="mt-2 font-mono text-[11px] text-[#9499A6]">
            &gt; {telemetry.item.promptPreview}
          </p>
        </div>
      )}
    </div>
  );
};
