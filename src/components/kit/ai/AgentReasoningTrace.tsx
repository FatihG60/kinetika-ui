import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  Terminal,
} from 'lucide-react';

export type ReasoningStepKind = 'thought' | 'tool' | 'verify' | 'answer';

export interface ReasoningStep {
  /** Unique identifier for the reasoning step */
  id: string;
  /** Semantic phase of the agent step */
  kind: ReasoningStepKind;
  /** Short headline displayed in the trace row */
  title: string;
  /** Simulated or recorded execution time in milliseconds */
  durationMs: number;
  /** Token budget consumed during this step */
  tokens: number;
  /** Detailed chain-of-thought reasoning notes */
  reasoning: string[];
  /** Optional MCP or runtime tool invoked during this step */
  toolName?: string;
  /** Optional structured summary of tool arguments and response */
  toolSummary?: string;
}

export interface AgentReasoningTraceProps {
  /** Ordered agent reasoning and tool invocation steps */
  steps?: ReasoningStep[];
  /** Base interval in milliseconds before completing each active step */
  stepDelayMs?: number;
  /** Automatically stream the trace on mount and replay */
  autoPlay?: boolean;
  /** Show live cumulative token counter and per-step token chips */
  showTokens?: boolean;
  /** Primary accent color for active indicators and streaming progress */
  accentColor?: string;
  /** Incrementing key to reset and replay the trace from step 0 */
  replayKey?: number;
  /** Optional outer utility classes */
  className?: string;
}

export const DEFAULT_REASONING_STEPS: ReasoningStep[] = [
  {
    id: 'step-intent',
    kind: 'thought',
    title: 'Decompose query & inspect workspace constraints',
    durationMs: 240,
    tokens: 184,
    reasoning: [
      'Identified target failure: intermittent 502 spikes during blue-green edge rollout.',
      'Constraints: zero-downtime manifest swap, strict schema check on upstream health probes.',
    ],
  },
  {
    id: 'step-trace-fetch',
    kind: 'tool',
    title: 'Query distributed edge spans & ingress logs',
    durationMs: 420,
    tokens: 312,
    toolName: 'telemetry.query_spans',
    toolSummary: 'cluster="iad-edge-04" window="15m" status>=500 -> 19 matching spans',
    reasoning: [
      'Filtered ingress spans by deployment revision rev-4821 vs rev-4820.',
      'Detected connection pool drain timeout occurring 180ms before readiness probe flip.',
    ],
  },
  {
    id: 'step-patch-verify',
    kind: 'verify',
    title: 'Validate graceful drain hook & readiness threshold',
    durationMs: 360,
    tokens: 268,
    toolName: 'sandbox.dry_run',
    toolSummary: 'preStopDrainMs=1500 readinessThreshold=3 -> 0 dropped requests across 4k RPS',
    reasoning: [
      'Simulated rolling termination across 12 edge workers with 1.5s preStop grace period.',
      'Confirmed keep-alive sockets drain cleanly before endpoint deregistration.',
    ],
  },
  {
    id: 'step-synthesis',
    kind: 'answer',
    title: 'Synthesize remediation patch & verification summary',
    durationMs: 290,
    tokens: 226,
    reasoning: [
      'Prepared deterministic Helm values diff adding terminationGracePeriodSeconds: 20.',
      'Attached rollback guard and p99 latency assertion for post-deploy canary gate.',
    ],
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function renderStepIcon(kind: ReasoningStepKind, color: string) {
  const cls = 'h-3.5 w-3.5 shrink-0';
  switch (kind) {
    case 'thought':
      return <BrainCircuit className={cls} style={{ color }} strokeWidth={1.5} />;
    case 'tool':
      return <Terminal className={cls} style={{ color }} strokeWidth={1.5} />;
    case 'verify':
      return <ListChecks className={cls} style={{ color }} strokeWidth={1.5} />;
    case 'answer':
      return <Cpu className={cls} style={{ color }} strokeWidth={1.5} />;
  }
}

function kindLabel(kind: ReasoningStepKind): string {
  switch (kind) {
    case 'thought':
      return 'REASON';
    case 'tool':
      return 'TOOL';
    case 'verify':
      return 'VERIFY';
    case 'answer':
      return 'OUTPUT';
  }
}

export const AgentReasoningTrace: React.FC<AgentReasoningTraceProps> = ({
  steps = DEFAULT_REASONING_STEPS,
  stepDelayMs = 700,
  autoPlay = true,
  showTokens = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeSteps = useMemo(
    () => (steps.length > 0 ? steps : DEFAULT_REASONING_STEPS),
    [steps],
  );
  const safeStepDelay = Number.isFinite(stepDelayMs)
    ? Math.max(200, Math.min(3000, stepDelayMs))
    : 700;

  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);
  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [activeProgress, setActiveProgress] = useState<number>(0);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [localReplay, setLocalReplay] = useState<number>(0);

  const simRef = useRef<{
    completed: number;
    stepElapsedMs: number;
    totalElapsedMs: number;
  }>({
    completed: 0,
    stepElapsedMs: 0,
    totalElapsedMs: 0,
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const resetTrace = useCallback(
    (startPlaying: boolean) => {
      if (reducedMotion && startPlaying) {
        const totalDuration = safeSteps.reduce((acc, s) => acc + s.durationMs, 0);
        simRef.current = {
          completed: safeSteps.length,
          stepElapsedMs: 0,
          totalElapsedMs: totalDuration,
        };
        setCompletedCount(safeSteps.length);
        setActiveProgress(1);
        setElapsedMs(totalDuration);
        setIsPlaying(false);
        const initialExpanded: Record<string, boolean> = {};
        if (safeSteps[0]) initialExpanded[safeSteps[0].id] = true;
        setExpandedIds(initialExpanded);
        return;
      }

      simRef.current = {
        completed: 0,
        stepElapsedMs: 0,
        totalElapsedMs: 0,
      };
      setCompletedCount(0);
      setActiveProgress(0);
      setElapsedMs(0);
      setIsPlaying(startPlaying);
      const initialExpanded: Record<string, boolean> = {};
      if (safeSteps[0]) initialExpanded[safeSteps[0].id] = true;
      setExpandedIds(initialExpanded);
    },
    [reducedMotion, safeSteps],
  );

  useEffect(() => {
    resetTrace(autoPlay);
  }, [replayKey, localReplay, autoPlay, resetTrace]);

  useEffect(() => {
    if (!isPlaying || completedCount >= safeSteps.length) return undefined;

    if (reducedMotion) {
      const totalDuration = safeSteps.reduce((acc, s) => acc + s.durationMs, 0);
      simRef.current = {
        completed: safeSteps.length,
        stepElapsedMs: 0,
        totalElapsedMs: totalDuration,
      };
      setCompletedCount(safeSteps.length);
      setActiveProgress(1);
      setElapsedMs(totalDuration);
      setIsPlaying(false);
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

      const sim = simRef.current;
      const currentStep = safeSteps[sim.completed];
      if (!currentStep) {
        setIsPlaying(false);
        return;
      }

      const stepWindow = Math.max(
        220,
        safeStepDelay * (0.72 + (currentStep.durationMs / 400) * 0.28),
      );
      const dtMs = dt * 1000;
      sim.stepElapsedMs += dtMs;
      sim.totalElapsedMs += dtMs * (currentStep.durationMs / stepWindow);

      if (sim.stepElapsedMs >= stepWindow) {
        const nextCompleted = sim.completed + 1;
        sim.completed = nextCompleted;
        sim.stepElapsedMs = 0;
        const doneAll = nextCompleted >= safeSteps.length;

        setCompletedCount(nextCompleted);
        setActiveProgress(doneAll ? 1 : 0);
        setElapsedMs(Math.round(sim.totalElapsedMs));

        const finishedId = currentStep.id;
        const nextStep = safeSteps[nextCompleted];
        setExpandedIds((prev) => {
          const next = { ...prev };
          if (nextStep) {
            next[nextStep.id] = true;
          } else {
            next[finishedId] = true;
          }
          return next;
        });

        if (doneAll) {
          setIsPlaying(false);
          return;
        }
      } else {
        setActiveProgress(Math.max(0, Math.min(1, sim.stepElapsedMs / stepWindow)));
        setElapsedMs(Math.round(sim.totalElapsedMs));
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isPlaying, completedCount, safeSteps, safeStepDelay, reducedMotion]);

  const isDone = completedCount >= safeSteps.length;

  const streamedTokens = useMemo(() => {
    return safeSteps.reduce((acc, step, idx) => {
      if (idx < completedCount) return acc + step.tokens;
      if (idx === completedCount && !isDone) {
        return acc + Math.round(step.tokens * activeProgress);
      }
      return acc;
    }, 0);
  }, [safeSteps, completedCount, activeProgress, isDone]);

  const totalTokens = useMemo(
    () => safeSteps.reduce((acc, step) => acc + step.tokens, 0),
    [safeSteps],
  );

  const toggleStep = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const allExpanded = safeSteps.every((s) => Boolean(expandedIds[s.id]));
  const toggleAllExpanded = () => {
    const nextState = !allExpanded;
    const mapped: Record<string, boolean> = {};
    for (const s of safeSteps) {
      mapped[s.id] = nextState;
    }
    setExpandedIds(mapped);
  };

  const handleTogglePlay = () => {
    if (isDone) {
      setLocalReplay((r) => r + 1);
      return;
    }
    setIsPlaying((p) => !p);
  };

  const statusText = isDone ? 'Completed' : isPlaying ? 'Reasoning' : 'Paused';
  const statusColor = isDone ? '#22C55E' : isPlaying ? accentColor : '#F59E0B';

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Trace Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <BrainCircuit className="h-3.5 w-3.5" strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-[13px] font-semibold tracking-tight text-[#ECEEF2]">
                Agent Execution Trace
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium"
                style={{
                  borderColor: `${statusColor}44`,
                  backgroundColor: `${statusColor}14`,
                  color: statusColor,
                }}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${isPlaying && !isDone && !reducedMotion ? 'animate-pulse' : ''}`}
                  style={{ backgroundColor: statusColor }}
                />
                {statusText}
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              kinetika-planner-v2 // {Math.min(completedCount + (isDone ? 0 : 1), safeSteps.length)}/{safeSteps.length} steps
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2.5 rounded-md border border-[#1E2230] bg-[#161922] px-2.5 py-1 font-mono text-[11px] tabular-nums">
            <span className="inline-flex items-center gap-1 text-[#9499A6]">
              <Clock className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
              <span className="text-[#ECEEF2]">{(elapsedMs / 1000).toFixed(2)}s</span>
            </span>
            {showTokens && (
              <>
                <span className="text-[#2A2F40]">|</span>
                <span className="text-[#9499A6]">
                  <span className="text-[#ECEEF2]">{streamedTokens}</span>
                  <span className="text-[#636875]">/{totalTokens} tok</span>
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Pause trace' : isDone ? 'Replay trace' : 'Resume trace'}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : (
              <Play className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
          </button>

          <button
            type="button"
            onClick={() => setLocalReplay((r) => r + 1)}
            aria-label="Replay reasoning trace"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Reasoning Steps List */}
      <div className="divide-y divide-[#1E2230] px-4 py-2">
        {safeSteps.map((step, idx) => {
          const stepStatus: 'done' | 'active' | 'pending' =
            idx < completedCount
              ? 'done'
              : idx === completedCount && !isDone
                ? 'active'
                : 'pending';
          const expanded = Boolean(expandedIds[step.id]);
          const stepLatency =
            stepStatus === 'done'
              ? `${step.durationMs} ms`
              : stepStatus === 'active'
                ? `${Math.round(step.durationMs * activeProgress)} ms`
                : 'queued';

          return (
            <div key={step.id} className="py-2.5">
              <button
                type="button"
                onClick={() => toggleStep(step.id)}
                aria-expanded={expanded}
                className="group flex w-full items-start justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]">
                    {stepStatus === 'done' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.5} />
                    ) : stepStatus === 'active' ? (
                      renderStepIcon(step.kind, accentColor)
                    ) : (
                      renderStepIcon(step.kind, '#636875')
                    )}
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[9.5px] tracking-wide text-[#9499A6]">
                        {kindLabel(step.kind)}
                      </span>
                      <span
                        className={`text-[12.5px] font-medium transition-colors ${
                          stepStatus === 'pending'
                            ? 'text-[#636875]'
                            : 'text-[#ECEEF2] group-hover:text-white'
                        }`}
                      >
                        {step.title}
                      </span>
                    </div>

                    {stepStatus === 'active' && (
                      <div className="mt-1.5 h-1 w-44 max-w-full overflow-hidden rounded-full bg-[#161922]">
                        <div
                          className="h-full rounded-full transition-[width] duration-75"
                          style={{
                            width: `${Math.round(activeProgress * 100)}%`,
                            backgroundColor: accentColor,
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 pt-0.5 font-mono text-[10.5px] tabular-nums">
                  {showTokens && (
                    <span className="hidden sm:inline rounded border border-[#1E2230] bg-[#0A0B0E] px-1.5 py-0.5 text-[#9499A6]">
                      {stepStatus === 'pending'
                        ? `--`
                        : stepStatus === 'active'
                          ? `${Math.round(step.tokens * activeProgress)}`
                          : `${step.tokens}`}{' '}
                      tok
                    </span>
                  )}
                  <span
                    className={
                      stepStatus === 'done'
                        ? 'text-[#9499A6]'
                        : stepStatus === 'active'
                          ? 'text-[#ECEEF2]'
                          : 'text-[#636875]'
                    }
                  >
                    {stepLatency}
                  </span>
                  {expanded ? (
                    <ChevronDown className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.5} />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.5} />
                  )}
                </div>
              </button>

              {expanded && (
                <div className="mt-2 ml-7 space-y-1.5 rounded-lg border border-[#1E2230] bg-[#0A0B0E] px-3 py-2.5">
                  {step.toolName && (
                    <div className="flex flex-wrap items-center gap-2 border-b border-[#1E2230] pb-1.5 font-mono text-[11px]">
                      <span style={{ color: accentColor }}>{step.toolName}</span>
                      {step.toolSummary && (
                        <span className="truncate text-[#9499A6]">{step.toolSummary}</span>
                      )}
                    </div>
                  )}
                  <ul className="space-y-1">
                    {step.reasoning.map((line, lineIdx) => {
                      const visible =
                        stepStatus === 'done' ||
                        stepStatus === 'pending' ||
                        activeProgress >= lineIdx / Math.max(1, step.reasoning.length);
                      return (
                        <li
                          key={lineIdx}
                          className={`flex items-start gap-2 text-[11.5px] leading-relaxed transition-opacity duration-200 ${
                            stepStatus === 'pending'
                              ? 'text-[#636875] opacity-60'
                              : visible
                                ? 'text-[#9499A6] opacity-100'
                                : 'text-[#636875] opacity-35'
                          }`}
                        >
                          <span
                            className="mt-[7px] h-1 w-1 shrink-0 rounded-full"
                            style={{
                              backgroundColor:
                                stepStatus === 'active' ? accentColor : '#4B5263',
                            }}
                          />
                          <span>{line}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Strip */}
      <div className="flex items-center justify-between border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2 text-[11px] text-[#636875]">
        <span className="font-mono tabular-nums">
          {isDone
            ? `Trace verified · ${safeSteps.length} steps finalized`
            : isPlaying
              ? `Streaming step ${Math.min(completedCount + 1, safeSteps.length)} of ${safeSteps.length}`
              : 'Trace paused — click step row to inspect'}
        </span>
        <button
          type="button"
          onClick={toggleAllExpanded}
          className="font-mono text-[10.5px] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
        >
          {allExpanded ? 'Collapse all' : 'Expand all'}
        </button>
      </div>
    </div>
  );
};
