import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Lock,
  RotateCcw,
  Terminal,
} from 'lucide-react';

export type StepperOrientation = 'horizontal' | 'vertical';

export interface StepperStepDef {
  id: string;
  title: string;
  subtitle: string;
  command: string;
  checks: string[];
  durationLabel: string;
}

export interface StepperFlowProps {
  /** Layout direction of the deployment/onboarding steps */
  orientation?: StepperOrientation;
  /** Allows jumping forward to unvisited steps when true; completed rewind always allowed */
  allowJump?: boolean;
  /** Accent hex color applied to active step ring, connector fill, and primary actions */
  accentColor?: string;
  /** Optional custom step sequence */
  steps?: StepperStepDef[];
  /** Optional utility classes applied to the outer container */
  className?: string;
}

const DEFAULT_STEPS: StepperStepDef[] = [
  {
    id: 'preflight',
    title: 'Preflight',
    subtitle: 'Validate cluster quota & mesh health',
    command: 'kinetika preflight --cluster prod-us-east',
    checks: ['16 worker nodes ready', 'CNI latency < 1.2ms', 'Storage pool 42% free'],
    durationLabel: '0.8s',
  },
  {
    id: 'attest',
    title: 'Attest',
    subtitle: 'Verify deterministic SBOM & signature',
    command: 'kinetika sign --digest sha256:88e4a1f0',
    checks: ['Ed25519 signature matched', 'Zero critical CVEs', 'Artifact immutable'],
    durationLabel: '1.4s',
  },
  {
    id: 'canary',
    title: 'Canary',
    subtitle: 'Shift 10% shadow traffic & check P99',
    command: 'kinetika rollout --canary 10% --slo 25ms',
    checks: ['P99 holding at 14.2ms', 'Error rate 0.00%', 'Memory headroom nominal'],
    durationLabel: '3.2s',
  },
  {
    id: 'promote',
    title: 'Promote',
    subtitle: 'Cut over 100% ingress weights across AZs',
    command: 'kinetika traffic shift --weight 100',
    checks: ['Zero dropped connections', 'Autoscaler warm', 'Old replica set drained'],
    durationLabel: '2.1s',
  },
  {
    id: 'seal',
    title: 'Seal',
    subtitle: 'Lock telemetry baseline & tag release',
    command: 'kinetika release seal --tag v2.8.4',
    checks: ['Audit log archived', 'Telemetry snapshot locked', 'Release v2.8.4 live'],
    durationLabel: '0.5s',
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const StepperFlow: React.FC<StepperFlowProps> = ({
  orientation = 'horizontal',
  allowJump = true,
  accentColor = '#3B82F6',
  steps,
  className = '',
}) => {
  const safeSteps = useMemo(
    () => (steps && steps.length >= 2 ? steps : DEFAULT_STEPS),
    [steps],
  );

  const [activeIndex, setActiveIndex] = useState<number>(1);
  const [maxVisited, setMaxVisited] = useState<number>(1);
  const [completedAll, setCompletedAll] = useState<boolean>(false);
  const [containerWidth, setContainerWidth] = useState<number>(640);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const connectorRefs = useRef<(HTMLDivElement | null)[]>([]);
  const targetProgressRef = useRef<number>(1);
  const animProgressRef = useRef<number>(1);
  const velProgressRef = useRef<number>(0);
  const orientationRef = useRef<StepperOrientation>(orientation);

  useEffect(() => {
    orientationRef.current = orientation;
  }, [orientation]);

  useEffect(() => {
    targetProgressRef.current = completedAll ? safeSteps.length - 1 : activeIndex;
  }, [activeIndex, completedAll, safeSteps.length]);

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

  // Spring-physics RAF loop animating connector fill progress
  useEffect(() => {
    let reduced = prefersReducedMotion();
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
    };
    mql?.addEventListener('change', onMotionChange);

    let rafId = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      if (lastTime === 0) lastTime = now;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const target = targetProgressRef.current;
      if (reduced) {
        animProgressRef.current = target;
        velProgressRef.current = 0;
      } else {
        const stepScale = Number.isFinite(dt) && dt > 0 ? Math.min(2, dt * 60) : 1;
        const stiffness = 0.2 * stepScale;
        const damping = Math.pow(0.74, stepScale);
        velProgressRef.current =
          (velProgressRef.current + (target - animProgressRef.current) * stiffness) * damping;
        animProgressRef.current += velProgressRef.current * stepScale;
      }

      const progress = animProgressRef.current;
      const isHoriz = orientationRef.current === 'horizontal';

      for (let i = 0; i < connectorRefs.current.length; i++) {
        const fillEl = connectorRefs.current[i];
        if (!fillEl) continue;
        const ratio = Math.max(0, Math.min(1, progress - i));
        fillEl.style.transform = isHoriz
          ? `scaleX(${ratio.toFixed(4)})`
          : `scaleY(${ratio.toFixed(4)})`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      mql?.removeEventListener('change', onMotionChange);
    };
  }, []);

  const handleSelectStep = (idx: number) => {
    const canReach = idx <= maxVisited || allowJump;
    if (!canReach) return;
    setCompletedAll(false);
    setActiveIndex(idx);
    setMaxVisited((prev) => Math.max(prev, idx));
  };

  const handleNext = () => {
    if (activeIndex < safeSteps.length - 1) {
      const next = activeIndex + 1;
      setActiveIndex(next);
      setMaxVisited((prev) => Math.max(prev, next));
    } else {
      setCompletedAll(true);
    }
  };

  const handlePrev = () => {
    if (completedAll) {
      setCompletedAll(false);
      return;
    }
    if (activeIndex > 0) {
      setActiveIndex(activeIndex - 1);
    }
  };

  const handleReset = () => {
    setCompletedAll(false);
    setActiveIndex(0);
    setMaxVisited(0);
  };

  const activeStep = safeSteps[activeIndex] ?? safeSteps[0];
  const isHoriz = orientation === 'horizontal';
  const compactLabels = isHoriz && containerWidth < 460;

  return (
    <div
      ref={containerRef}
      className={`w-full max-w-[680px] rounded-xl border border-[#1E2230] bg-[#0F1117] p-4 shadow-2xl select-none ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] pb-3">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: completedAll ? '#22C55E' : accentColor }}
          />
          <h3 className="text-[13px] font-semibold tracking-tight text-[#ECEEF2]">
            Release Pipeline Stepper
          </h3>
          <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
            {completedAll ? 'COMPLETE' : `STEP ${activeIndex + 1} / ${safeSteps.length}`}
          </span>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 text-[11px] font-medium text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
          <span>Reset</span>
        </button>
      </div>

      {/* Main Stepper + Detail Body */}
      <div className={`mt-4 flex gap-4 ${isHoriz ? 'flex-col' : 'flex-col sm:flex-row'}`}>
        {/* Steps Rail */}
        <div
          className={
            isHoriz
              ? 'flex w-full items-start justify-between px-1'
              : 'flex flex-col sm:w-[220px] sm:shrink-0'
          }
        >
          {safeSteps.map((step, idx) => {
            const isCompleted = completedAll || idx < activeIndex;
            const isActive = !completedAll && idx === activeIndex;
            const isReachable = idx <= maxVisited || allowJump;
            const isLast = idx === safeSteps.length - 1;

            return (
              <React.Fragment key={step.id}>
                <div
                  className={
                    isHoriz
                      ? 'flex flex-col items-center text-center'
                      : 'flex items-start gap-3'
                  }
                >
                  <button
                    type="button"
                    disabled={!isReachable}
                    onClick={() => handleSelectStep(idx)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] font-semibold tabular-nums transition-all ${
                      isReachable ? 'cursor-pointer' : 'cursor-not-allowed opacity-45'
                    }`}
                    style={{
                      backgroundColor: isCompleted
                        ? '#13261B'
                        : isActive
                          ? '#161922'
                          : '#0A0B0E',
                      borderColor: isCompleted
                        ? '#22C55E'
                        : isActive
                          ? accentColor
                          : '#2A2F40',
                      color: isCompleted ? '#22C55E' : isActive ? '#ECEEF2' : '#636875',
                      boxShadow: isActive ? `0 0 0 3px ${accentColor}26` : undefined,
                    }}
                  >
                    {isCompleted ? (
                      <Check className="h-4 w-4" strokeWidth={2} />
                    ) : !isReachable ? (
                      <Lock className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.5} />
                    ) : (
                      <span>{String(idx + 1).padStart(2, '0')}</span>
                    )}
                  </button>

                  <div className={isHoriz ? 'mt-1.5 max-w-[76px]' : 'pb-1 pt-0.5'}>
                    <div
                      className={`font-mono text-[11px] font-medium ${
                        isActive
                          ? 'text-[#ECEEF2]'
                          : isCompleted
                            ? 'text-[#9499A6]'
                            : 'text-[#636875]'
                      }`}
                    >
                      {compactLabels ? String(idx + 1).padStart(2, '0') : step.title}
                    </div>
                    {!isHoriz && (
                      <div className="mt-0.5 text-[10.5px] text-[#636875]">{step.subtitle}</div>
                    )}
                  </div>
                </div>

                {/* Animated Connector Segment */}
                {!isLast && (
                  <div
                    className={
                      isHoriz
                        ? 'relative mx-1.5 mt-[15px] h-[2px] flex-1 overflow-hidden rounded-full bg-[#1E2230]'
                        : 'relative my-1 ml-[15px] h-6 w-[2px] overflow-hidden rounded-full bg-[#1E2230]'
                    }
                  >
                    <div
                      ref={(el) => {
                        connectorRefs.current[idx] = el;
                      }}
                      className="h-full w-full"
                      style={{
                        backgroundColor: idx < activeIndex || completedAll ? '#22C55E' : accentColor,
                        transformOrigin: isHoriz ? 'left center' : 'top center',
                        transform: isHoriz ? 'scaleX(0)' : 'scaleY(0)',
                      }}
                    />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Active Stage Inspection Panel */}
        <div className="flex flex-1 flex-col justify-between rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[10.5px] uppercase text-[#636875]">
                  {completedAll ? 'Deployment Sealed' : `Stage ${String(activeIndex + 1).padStart(2, '0')}`}
                </div>
                <h4 className="mt-0.5 text-[14px] font-semibold text-[#ECEEF2]">
                  {completedAll ? 'All Release Gates Passed' : activeStep.title}
                </h4>
              </div>
              <span className="rounded border border-[#1E2230] bg-[#161922] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[#9499A6]">
                {completedAll ? 'Total 8.0s' : `ETA ${activeStep.durationLabel}`}
              </span>
            </div>

            <p className="mt-1.5 text-[12px] text-[#9499A6]">
              {completedAll
                ? 'Production traffic is serving 100% on release v2.8.4. Click any completed node to rewind.'
                : activeStep.subtitle}
            </p>

            {/* Command Line Well */}
            <div className="mt-3 flex items-center gap-2 rounded-md border border-[#1E2230] bg-[#0F1117] px-3 py-2 font-mono text-[11px]">
              <Terminal className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
              <span className="truncate text-[#ECEEF2]">{activeStep.command}</span>
            </div>

            {/* Verification Checks */}
            <div className="mt-3 space-y-1.5">
              {activeStep.checks.map((chk, i) => (
                <div key={i} className="flex items-center gap-2 text-[11.5px] text-[#9499A6]">
                  <CheckCircle2
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: completedAll ? '#22C55E' : accentColor }}
                    strokeWidth={1.5}
                  />
                  <span>{chk}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Step Actions */}
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#1E2230] pt-3">
            <button
              type="button"
              disabled={activeIndex === 0 && !completedAll}
              onClick={handlePrev}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-3 py-1.5 text-[11.5px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#1C202B] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Prev</span>
            </button>

            <span className="hidden font-mono text-[10px] text-[#636875] sm:inline">
              {allowJump
                ? 'Click any node to jump or rewind'
                : 'Sequential gate · Click completed nodes to rewind'}
            </span>

            {completedAll ? (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11.5px] font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
                style={{ backgroundColor: '#22C55E' }}
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Run Again</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11.5px] font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
                style={{ backgroundColor: accentColor }}
              >
                <span>{activeIndex === safeSteps.length - 1 ? 'Seal Release' : 'Next Step'}</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
