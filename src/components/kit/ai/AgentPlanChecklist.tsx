import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  FastForward,
  ListChecks,
  Loader2,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';

export type PlanStepStatus = 'pending' | 'in_progress' | 'done' | 'failed' | 'skipped';

export interface AgentPlanStep {
  id: string;
  title: string;
  rationale: string;
  subSteps: string[];
  targetFile: string;
  canSimulateFail?: boolean;
}

export interface AgentPlanChecklistProps {
  /** Base execution time per plan step in milliseconds */
  stepDurationMs?: number;
  /** Start executing the plan automatically on mount and replay */
  autoExecute?: boolean;
  /** Simulate a deterministic failure on step 3 so Retry Step can be exercised */
  simulateFailure?: boolean;
  /** Primary accent color for progress bar and active indicators */
  accentColor?: string;
  /** Incrementing key to reset and replay the plan execution */
  replayKey?: number;
  /** Optional outer utility classes */
  className?: string;
}

interface StepRuntimeState {
  status: PlanStepStatus;
  elapsedMs: number;
  retried: boolean;
}

const DEFAULT_PLAN_STEPS: AgentPlanStep[] = [
  {
    id: 'plan-1',
    title: 'Inspect session middleware & token TTL contract',
    rationale: 'Locate silent expiry race condition before modifying rotation logic.',
    subSteps: [
      'Read src/auth/sessionGuard.ts lines 18-94',
      'Verify refresh token window against clock skew budget',
    ],
    targetFile: 'src/auth/sessionGuard.ts',
  },
  {
    id: 'plan-2',
    title: 'Implement atomic refresh rotation guard',
    rationale: 'Prevent concurrent requests from invalidating an in-flight refresh token.',
    subSteps: [
      'Add single-flight mutex keyed by sessionId',
      'Return cached token pair within 2s grace interval',
    ],
    targetFile: 'src/auth/tokenMutex.ts',
  },
  {
    id: 'plan-3',
    title: 'Run strict TypeScript check & rotation unit tests',
    rationale: 'Confirm zero type regressions and verify concurrent refresh behavior.',
    subSteps: [
      'Execute npx tsc --noEmit',
      'Run vitest suite: tests/sessionRotation.spec.ts',
    ],
    targetFile: 'tests/sessionRotation.spec.ts',
    canSimulateFail: true,
  },
  {
    id: 'plan-4',
    title: 'Update legacy telemetry adapter shims',
    rationale: 'Optional backward-compatibility shim for deprecated v1 header format.',
    subSteps: [
      'Check if v1 headers remain active in gateway config',
      'Skip when strict v2 mode is enabled',
    ],
    targetFile: 'src/telemetry/legacyShim.ts',
  },
  {
    id: 'plan-5',
    title: 'Stage verified diff & emit completion report',
    rationale: 'Package passing patch and telemetry metrics for coordinator sign-off.',
    subSteps: [
      'Generate hunk checksum and line telemetry',
      'Post [done] summary with verified test exit code',
    ],
    targetFile: 'CHANGELOG.md',
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function buildInitialRuntime(
  steps: AgentPlanStep[],
  autoExecute: boolean,
  reducedMotion: boolean,
): Record<string, StepRuntimeState> {
  const map: Record<string, StepRuntimeState> = {};
  steps.forEach((step, idx) => {
    map[step.id] = {
      status: reducedMotion && autoExecute ? 'done' : idx === 0 && autoExecute ? 'in_progress' : 'pending',
      elapsedMs: reducedMotion && autoExecute ? 420 : 0,
      retried: false,
    };
  });
  return map;
}

function statusColors(status: PlanStepStatus, accentColor: string) {
  switch (status) {
    case 'done':
      return { color: '#22C55E', bg: 'rgba(34, 197, 94, 0.14)', label: 'DONE' };
    case 'in_progress':
      return { color: accentColor, bg: `${accentColor}20`, label: 'RUNNING' };
    case 'failed':
      return { color: '#EF4444', bg: 'rgba(239, 68, 68, 0.14)', label: 'FAILED' };
    case 'skipped':
      return { color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.12)', label: 'SKIPPED' };
    case 'pending':
      return { color: '#636875', bg: 'rgba(99, 104, 117, 0.12)', label: 'PENDING' };
  }
}

export const AgentPlanChecklist: React.FC<AgentPlanChecklistProps> = ({
  stepDurationMs = 1000,
  autoExecute = true,
  simulateFailure = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeDuration = Number.isFinite(stepDurationMs)
    ? Math.max(300, Math.min(3000, stepDurationMs))
    : 1000;

  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);
  const [runtime, setRuntime] = useState<Record<string, StepRuntimeState>>(() =>
    buildInitialRuntime(DEFAULT_PLAN_STEPS, autoExecute, prefersReducedMotion()),
  );
  const [isRunning, setIsRunning] = useState<boolean>(() =>
    autoExecute && !prefersReducedMotion(),
  );
  const [expandedId, setExpandedId] = useState<string>('plan-3');

  const runtimeRef = useRef<Record<string, StepRuntimeState>>(runtime);
  useEffect(() => {
    runtimeRef.current = runtime;
  }, [runtime]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resetPlan = useCallback(
    (startImmediately: boolean) => {
      const next = buildInitialRuntime(DEFAULT_PLAN_STEPS, startImmediately, reducedMotion);
      runtimeRef.current = next;
      setRuntime(next);
      setIsRunning(startImmediately && !reducedMotion);
    },
    [reducedMotion],
  );

  useEffect(() => {
    resetPlan(autoExecute);
  }, [replayKey, autoExecute, resetPlan]);

  useEffect(() => {
    if (!isRunning || reducedMotion) return undefined;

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
      const dtMs = dt * 1000;

      const currentMap = runtimeRef.current;
      const activeIdx = DEFAULT_PLAN_STEPS.findIndex(
        (s) => currentMap[s.id]?.status === 'in_progress',
      );

      if (activeIdx === -1) {
        setIsRunning(false);
        return;
      }

      const activeStep = DEFAULT_PLAN_STEPS[activeIdx];
      const activeState = currentMap[activeStep.id];
      const nextElapsed = activeState.elapsedMs + dtMs;

      if (nextElapsed >= safeDuration) {
        const shouldFail = Boolean(
          simulateFailure && activeStep.canSimulateFail && !activeState.retried,
        );

        const nextMap: Record<string, StepRuntimeState> = {
          ...currentMap,
          [activeStep.id]: {
            ...activeState,
            elapsedMs: safeDuration,
            status: shouldFail ? 'failed' : 'done',
          },
        };

        if (shouldFail) {
          runtimeRef.current = nextMap;
          setRuntime(nextMap);
          setExpandedId(activeStep.id);
          setIsRunning(false);
          return;
        }

        // Advance to next pending step
        const nextStep = DEFAULT_PLAN_STEPS.slice(activeIdx + 1).find(
          (s) => nextMap[s.id]?.status === 'pending',
        );
        if (nextStep) {
          nextMap[nextStep.id] = {
            ...nextMap[nextStep.id],
            status: 'in_progress',
          };
          runtimeRef.current = nextMap;
          setRuntime(nextMap);
        } else {
          runtimeRef.current = nextMap;
          setRuntime(nextMap);
          setIsRunning(false);
          return;
        }
      } else {
        const nextMap: Record<string, StepRuntimeState> = {
          ...currentMap,
          [activeStep.id]: {
            ...activeState,
            elapsedMs: nextElapsed,
          },
        };
        runtimeRef.current = nextMap;
        setRuntime(nextMap);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isRunning, safeDuration, simulateFailure, reducedMotion]);

  const handleTogglePlay = () => {
    if (isRunning) {
      setIsRunning(false);
      return;
    }

    const currentMap = runtimeRef.current;
    const hasInProgress = DEFAULT_PLAN_STEPS.some(
      (s) => currentMap[s.id]?.status === 'in_progress',
    );
    if (hasInProgress) {
      setIsRunning(true);
      return;
    }

    const firstPending = DEFAULT_PLAN_STEPS.find((s) => currentMap[s.id]?.status === 'pending');
    if (firstPending) {
      const nextMap: Record<string, StepRuntimeState> = {
        ...currentMap,
        [firstPending.id]: {
          ...currentMap[firstPending.id],
          status: 'in_progress',
        },
      };
      runtimeRef.current = nextMap;
      setRuntime(nextMap);
      setIsRunning(true);
      return;
    }

    resetPlan(true);
  };

  const handleRetryStep = (stepId?: string) => {
    const currentMap = runtimeRef.current;
    const target =
      DEFAULT_PLAN_STEPS.find((s) => s.id === stepId) ??
      DEFAULT_PLAN_STEPS.find((s) => currentMap[s.id]?.status === 'failed');
    if (!target) return;

    const nextMap: Record<string, StepRuntimeState> = {
      ...currentMap,
      [target.id]: {
        status: reducedMotion ? 'done' : 'in_progress',
        elapsedMs: reducedMotion ? safeDuration : 0,
        retried: true,
      },
    };

    if (reducedMotion) {
      const idx = DEFAULT_PLAN_STEPS.findIndex((s) => s.id === target.id);
      for (let i = idx + 1; i < DEFAULT_PLAN_STEPS.length; i++) {
        const s = DEFAULT_PLAN_STEPS[i];
        if (nextMap[s.id].status === 'pending') {
          nextMap[s.id] = { status: 'done', elapsedMs: 420, retried: false };
        }
      }
      runtimeRef.current = nextMap;
      setRuntime(nextMap);
      setIsRunning(false);
      return;
    }

    runtimeRef.current = nextMap;
    setRuntime(nextMap);
    setIsRunning(true);
  };

  const handleSkipStep = (stepId: string) => {
    const currentMap = runtimeRef.current;
    const idx = DEFAULT_PLAN_STEPS.findIndex((s) => s.id === stepId);
    if (idx === -1) return;

    const nextMap: Record<string, StepRuntimeState> = {
      ...currentMap,
      [stepId]: {
        ...currentMap[stepId],
        status: 'skipped',
      },
    };

    const nextPending = DEFAULT_PLAN_STEPS.slice(idx + 1).find(
      (s) => nextMap[s.id]?.status === 'pending',
    );
    const anyInProgress = DEFAULT_PLAN_STEPS.some((s) => nextMap[s.id]?.status === 'in_progress');
    if (!anyInProgress && nextPending && !reducedMotion) {
      nextMap[nextPending.id] = {
        ...nextMap[nextPending.id],
        status: 'in_progress',
      };
      runtimeRef.current = nextMap;
      setRuntime(nextMap);
      setIsRunning(true);
      return;
    }

    runtimeRef.current = nextMap;
    setRuntime(nextMap);
  };

  const stats = useMemo(() => {
    let completed = 0;
    let totalMs = 0;
    let failedId: string | null = null;
    for (const s of DEFAULT_PLAN_STEPS) {
      const st = runtime[s.id];
      if (!st) continue;
      totalMs += st.elapsedMs;
      if (st.status === 'done' || st.status === 'skipped') {
        completed += 1;
      } else if (st.status === 'in_progress') {
        completed += Math.min(0.95, st.elapsedMs / safeDuration);
      } else if (st.status === 'failed' && !failedId) {
        failedId = s.id;
      }
    }
    const pct = Math.round((completed / DEFAULT_PLAN_STEPS.length) * 100);
    const doneCount = DEFAULT_PLAN_STEPS.filter(
      (s) => runtime[s.id]?.status === 'done' || runtime[s.id]?.status === 'skipped',
    ).length;
    return { pct, totalMs, failedId, doneCount };
  }, [runtime, safeDuration]);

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
            <ListChecks className="h-3.5 w-3.5" strokeWidth={1.6} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Agent Execution Plan
              </span>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[10px] text-[#9499A6] tabular-nums">
                {stats.doneCount}/{DEFAULT_PLAN_STEPS.length} resolved
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Expand steps for rationale · Retry failed or skip optional stages
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 rounded border border-[#1E2230] bg-[#0A0B0E] px-2 py-1 font-mono text-[10.5px] text-[#9499A6] tabular-nums">
            <Clock className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
            {(stats.totalMs / 1000).toFixed(1)}s
          </span>

          {stats.failedId && (
            <button
              type="button"
              onClick={() => handleRetryStep(stats.failedId ?? undefined)}
              className="flex h-7 items-center gap-1 rounded-md border border-[#EF4444]/45 bg-[#EF4444]/15 px-2.5 font-mono text-[11px] font-medium text-[#FCA5A5] transition-colors hover:bg-[#EF4444]/25 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3 text-[#EF4444]" strokeWidth={1.7} />
              <span>Retry Step</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleTogglePlay}
            className="flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
          >
            {isRunning ? (
              <>
                <Pause className="h-3 w-3 text-[#F59E0B]" strokeWidth={1.7} />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.7} />
                <span>{stats.doneCount === DEFAULT_PLAN_STEPS.length ? 'Re-run' : 'Execute Plan'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Animated Progress Strip */}
      <div className="border-b border-[#1E2230] bg-[#0A0B0E] px-4 py-2.5">
        <div className="flex items-center justify-between font-mono text-[10px] text-[#9499A6]">
          <span>PROGRESS</span>
          <span className="tabular-nums text-[#ECEEF2]">{stats.pct}%</span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#161922]">
          <div
            className="h-full rounded-full transition-[width] duration-150 ease-out"
            style={{
              width: `${stats.pct}%`,
              backgroundColor: stats.failedId ? '#EF4444' : accentColor,
            }}
          />
        </div>
      </div>

      {/* Checklist Rows */}
      <div className="divide-y divide-[#1E2230]">
        {DEFAULT_PLAN_STEPS.map((step, idx) => {
          const st = runtime[step.id] ?? { status: 'pending', elapsedMs: 0, retried: false };
          const meta = statusColors(st.status, accentColor);
          const isExpanded = expandedId === step.id;

          return (
            <div key={step.id} className="bg-[#0F1117]">
              <div className="flex items-center justify-between gap-2 px-4 py-2.5">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? '' : step.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                >
                  {st.status === 'done' && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22C55E]" strokeWidth={1.8} />
                  )}
                  {st.status === 'in_progress' && (
                    <Loader2
                      className="h-4 w-4 shrink-0 animate-spin"
                      style={{ color: accentColor }}
                      strokeWidth={1.8}
                    />
                  )}
                  {st.status === 'failed' && (
                    <AlertCircle className="h-4 w-4 shrink-0 text-[#EF4444]" strokeWidth={1.8} />
                  )}
                  {st.status === 'skipped' && (
                    <FastForward className="h-4 w-4 shrink-0 text-[#F59E0B]" strokeWidth={1.8} />
                  )}
                  {st.status === 'pending' && (
                    <Circle className="h-4 w-4 shrink-0 text-[#636875]" strokeWidth={1.6} />
                  )}

                  <span className="font-mono text-[10.5px] text-[#636875] tabular-nums">
                    0{idx + 1}
                  </span>
                  <span
                    className={`truncate text-[12.5px] font-medium ${
                      st.status === 'skipped' ? 'text-[#636875] line-through' : 'text-[#ECEEF2]'
                    }`}
                  >
                    {step.title}
                  </span>
                </button>

                <div className="flex shrink-0 items-center gap-2">
                  {(st.status === 'pending' || st.status === 'failed') && (
                    <button
                      type="button"
                      onClick={() => handleSkipStep(step.id)}
                      className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[9.5px] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
                    >
                      Skip
                    </button>
                  )}

                  {st.status === 'failed' && (
                    <button
                      type="button"
                      onClick={() => handleRetryStep(step.id)}
                      className="rounded border border-[#EF4444]/40 bg-[#EF4444]/15 px-1.5 py-0.5 font-mono text-[9.5px] text-[#FCA5A5] transition-colors hover:bg-[#EF4444]/25 cursor-pointer"
                    >
                      Retry
                    </button>
                  )}

                  <span
                    className="rounded px-1.5 py-[1px] font-mono text-[9.5px] font-semibold"
                    style={{ backgroundColor: meta.bg, color: meta.color }}
                  >
                    {meta.label}
                  </span>

                  <span className="w-11 text-right font-mono text-[10.5px] text-[#9499A6] tabular-nums">
                    {(st.elapsedMs / 1000).toFixed(1)}s
                  </span>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? '' : step.id)}
                    aria-label={isExpanded ? 'Collapse step details' : 'Expand step details'}
                    className="text-[#636875] hover:text-[#ECEEF2] cursor-pointer"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.6} />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                    )}
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="border-t border-[#1E2230] bg-[#0A0B0E] px-4 py-2.5 pl-11">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11.5px] text-[#9499A6]">{step.rationale}</p>
                    <span className="rounded border border-[#1E2230] bg-[#161922] px-1.5 py-0.5 font-mono text-[9.5px] text-[#636875]">
                      {step.targetFile}
                    </span>
                  </div>

                  <ul className="mt-2 space-y-1">
                    {step.subSteps.map((sub, subIdx) => (
                      <li
                        key={subIdx}
                        className="flex items-center gap-2 font-mono text-[10.5px] text-[#9499A6]"
                      >
                        <span className="h-1 w-1 rounded-full bg-[#3B82F6]" />
                        <span>{sub}</span>
                      </li>
                    ))}
                  </ul>

                  {st.status === 'failed' && (
                    <div className="mt-2 rounded border border-[#EF4444]/35 bg-[#EF4444]/10 px-2.5 py-1.5 font-mono text-[10.5px] text-[#FCA5A5]">
                      ERR: Assertion failed in concurrent refresh mutex check (timeout 180ms). Click Retry Step to re-verify.
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
