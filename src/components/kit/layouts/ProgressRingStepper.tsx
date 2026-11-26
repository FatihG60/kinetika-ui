import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, Clock, Pause, Play, RotateCcw } from 'lucide-react';

export interface PipelineStage {
  id: string;
  label: string;
  detail: string;
  durationSec: number;
}

export interface ProgressRingStepperProps {
  /** Automatically advances through pipeline stages */
  autoStep?: boolean;
  /** Duration in milliseconds per pipeline stage when auto-stepping (800 to 3200) */
  stepIntervalMs?: number;
  /** Radial SVG stroke thickness in pixels (6 to 16) */
  ringThickness?: number;
  /** Primary accent color for active ring arc and stage markers */
  accentColor?: string;
  /** Incrementing key to reset pipeline progress from stage 0 */
  replayKey?: number;
  /** Custom pipeline stage definitions */
  stages?: PipelineStage[];
  /** Optional callback fired when active stage index changes */
  onStageChange?: (stageIndex: number, stage: PipelineStage) => void;
  /** Optional outer container className */
  className?: string;
}

export const DEFAULT_PIPELINE_STAGES: PipelineStage[] = [
  { id: 'build', label: 'Build', detail: 'Compile TypeScript & bundle assets', durationSec: 4 },
  { id: 'lint', label: 'Lint', detail: 'Strict typecheck & static policy rules', durationSec: 2 },
  { id: 'test', label: 'Test', detail: 'Run unit & visual regression checks', durationSec: 6 },
  { id: 'stage', label: 'Stage', detail: 'Provision canary pod & health probes', durationSec: 5 },
  { id: 'deploy', label: 'Deploy', detail: 'Atomic traffic shift across edge POPs', durationSec: 3 },
];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return `rgba(59, 130, 246, ${alpha})`;
}

function getReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const ProgressRingStepper: React.FC<ProgressRingStepperProps> = ({
  autoStep = true,
  stepIntervalMs = 1600,
  ringThickness = 10,
  accentColor = '#3B82F6',
  replayKey = 0,
  stages = DEFAULT_PIPELINE_STAGES,
  onStageChange,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const safeStages = useMemo(
    () => (stages.length >= 2 ? stages : DEFAULT_PIPELINE_STAGES),
    [stages],
  );
  const safeInterval = Math.max(800, Math.min(3200, Number.isFinite(stepIntervalMs) ? stepIntervalMs : 1600));
  const safeThickness = Math.max(6, Math.min(16, Number.isFinite(ringThickness) ? ringThickness : 10));

  const [isAuto, setIsAuto] = useState<boolean>(autoStep);
  const [stageIndex, setStageIndex] = useState<number>(1);
  const [completedAll, setCompletedAll] = useState<boolean>(false);
  const [displayProgress, setDisplayProgress] = useState<number>(0.4);
  const [reducedMotion, setReducedMotion] = useState<boolean>(getReducedMotion);

  const stageIdxRef = useRef<number>(1);
  const completedRef = useRef<boolean>(false);
  const subElapsedRef = useRef<number>(0);
  const holdElapsedRef = useRef<number>(0);
  const smoothProgressRef = useRef<number>(0.4);
  const rafIdRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const intervalRef = useRef<number>(safeInterval);
  const countRef = useRef<number>(safeStages.length);

  intervalRef.current = safeInterval;
  countRef.current = safeStages.length;

  useEffect(() => {
    setIsAuto(autoStep);
  }, [autoStep]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    stageIdxRef.current = 0;
    completedRef.current = false;
    subElapsedRef.current = 0;
    holdElapsedRef.current = 0;
    smoothProgressRef.current = 0;
    setStageIndex(0);
    setCompletedAll(false);
    setDisplayProgress(0);
  }, [replayKey]);

  useEffect(() => {
    if (reducedMotion) {
      const target = completedRef.current
        ? 1
        : (stageIdxRef.current + 1) / Math.max(1, countRef.current);
      smoothProgressRef.current = target;
      setDisplayProgress(target);

      if (!isAuto) return;
      const timer = window.setInterval(() => {
        if (completedRef.current) {
          stageIdxRef.current = 0;
          completedRef.current = false;
          setStageIndex(0);
          setCompletedAll(false);
          setDisplayProgress(1 / countRef.current);
          return;
        }
        if (stageIdxRef.current + 1 >= countRef.current) {
          completedRef.current = true;
          setCompletedAll(true);
          setDisplayProgress(1);
        } else {
          stageIdxRef.current += 1;
          setStageIndex(stageIdxRef.current);
          setDisplayProgress((stageIdxRef.current + 1) / countRef.current);
        }
      }, safeInterval);
      return () => window.clearInterval(timer);
    }

    lastTimeRef.current = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = now;
      const total = Math.max(1, countRef.current);
      const stepDur = intervalRef.current / 1000;

      if (isAuto) {
        if (completedRef.current) {
          holdElapsedRef.current += dt;
          if (holdElapsedRef.current >= 1.8) {
            holdElapsedRef.current = 0;
            subElapsedRef.current = 0;
            stageIdxRef.current = 0;
            completedRef.current = false;
            setStageIndex(0);
            setCompletedAll(false);
          }
        } else {
          subElapsedRef.current += dt;
          if (subElapsedRef.current >= stepDur) {
            subElapsedRef.current = 0;
            if (stageIdxRef.current + 1 >= total) {
              completedRef.current = true;
              setCompletedAll(true);
            } else {
              stageIdxRef.current += 1;
              setStageIndex(stageIdxRef.current);
            }
          }
        }
      }

      const targetProgress = completedRef.current
        ? 1
        : isAuto
          ? (stageIdxRef.current + Math.min(1, subElapsedRef.current / stepDur)) / total
          : (stageIdxRef.current + 1) / total;

      const lerpAlpha = 1 - Math.exp(-10 * dt);
      smoothProgressRef.current += (targetProgress - smoothProgressRef.current) * lerpAlpha;
      if (Math.abs(targetProgress - smoothProgressRef.current) < 0.0005) {
        smoothProgressRef.current = targetProgress;
      }
      setDisplayProgress(smoothProgressRef.current);

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafIdRef.current) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
    };
  }, [isAuto, reducedMotion, safeInterval]);

  const handleSelectStage = (idx: number) => {
    stageIdxRef.current = idx;
    completedRef.current = false;
    subElapsedRef.current = 0;
    holdElapsedRef.current = 0;
    setStageIndex(idx);
    setCompletedAll(false);
    if (reducedMotion) {
      const target = (idx + 1) / safeStages.length;
      smoothProgressRef.current = target;
      setDisplayProgress(target);
    }
    onStageChange?.(idx, safeStages[idx]);
  };

  const handleRestart = () => {
    stageIdxRef.current = 0;
    completedRef.current = false;
    subElapsedRef.current = 0;
    holdElapsedRef.current = 0;
    smoothProgressRef.current = 0;
    setStageIndex(0);
    setCompletedAll(false);
    setDisplayProgress(0);
    onStageChange?.(0, safeStages[0]);
  };

  const totalNominalSec = useMemo(
    () => safeStages.reduce((acc, s) => acc + s.durationSec, 0),
    [safeStages],
  );
  const etaSeconds = Math.max(0, totalNominalSec * (1 - displayProgress));
  const pctDisplay = Math.round(displayProgress * 100);

  const svgSize = 188;
  const cx = svgSize / 2;
  const cy = svgSize / 2;
  const radius = 74;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(1, displayProgress)));
  const tipAngle = -Math.PI / 2 + displayProgress * Math.PI * 2;
  const tipX = cx + Math.cos(tipAngle) * radius;
  const tipY = cy + Math.sin(tipAngle) * radius;
  const ringGradId = `ring-grad-${uid}`;

  return (
    <div
      className={`w-full max-w-[660px] rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl overflow-hidden ${className}`}
    >
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#12151E] px-4 py-2.5 select-none">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: completedAll ? '#22C55E' : accentColor }}
          />
          <span className="font-mono text-[11px] font-medium text-[#ECEEF2]">
            RELEASE PIPELINE // REV-4821
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAuto((a) => !a)}
            aria-pressed={isAuto}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 hover:bg-[#1C202B] cursor-pointer"
          >
            {isAuto ? (
              <>
                <Pause className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
                <span>Auto-Step: On</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.6} />
                <span>Auto-Step: Off</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleRestart}
            aria-label="Restart pipeline"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2 text-[11px] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Main Split Body: SVG Progress Ring + Clickable Stages */}
      <div className="grid grid-cols-1 md:grid-cols-[232px_1fr] gap-5 p-5 items-center bg-[#0A0B0E]/50">
        {/* Radial Progress Ring */}
        <div className="flex flex-col items-center justify-center">
          <div className="relative flex items-center justify-center">
            <svg width={svgSize} height={svgSize} viewBox={`0 0 ${svgSize} ${svgSize}`}>
              <defs>
                <linearGradient id={ringGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={completedAll ? '#22C55E' : accentColor} />
                  <stop offset="100%" stopColor={completedAll ? '#4ADE80' : '#93C5FD'} />
                </linearGradient>
              </defs>

              {/* Base Track */}
              <circle
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke="#1E2230"
                strokeWidth={safeThickness}
              />

              {/* Milestone Tick Marks */}
              {safeStages.map((st, idx) => {
                const frac = (idx + 1) / safeStages.length;
                const a = -Math.PI / 2 + frac * Math.PI * 2;
                const mx = cx + Math.cos(a) * radius;
                const my = cy + Math.sin(a) * radius;
                const reached = displayProgress + 0.01 >= frac;
                return (
                  <circle
                    key={st.id}
                    cx={mx.toFixed(2)}
                    cy={my.toFixed(2)}
                    r="2.4"
                    fill={reached ? '#ECEEF2' : '#2A2F40'}
                  />
                );
              })}

              {/* Progress Arc */}
              <circle
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke={`url(#${ringGradId})`}
                strokeWidth={safeThickness}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform={`rotate(-90 ${cx} ${cy})`}
              />

              {/* Glowing Active Arc Tip */}
              {displayProgress > 0.01 && displayProgress < 0.995 && (
                <circle
                  cx={tipX.toFixed(2)}
                  cy={tipY.toFixed(2)}
                  r={Math.max(3, safeThickness * 0.42)}
                  fill="#ECEEF2"
                  stroke={accentColor}
                  strokeWidth="2"
                />
              )}
            </svg>

            {/* Center Numeric & Stage Readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#636875]">
                {completedAll ? 'COMPLETE' : `STAGE 0${stageIndex + 1}/0${safeStages.length}`}
              </span>
              <span className="mt-0.5 font-mono text-[28px] font-semibold leading-none tabular-nums text-[#ECEEF2]">
                {pctDisplay}%
              </span>
              <span className="mt-1.5 inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
                <Clock className="h-2.5 w-2.5" style={{ color: completedAll ? '#22C55E' : accentColor }} strokeWidth={1.6} />
                <span>{completedAll ? 'ETA 0.0s' : `ETA ${etaSeconds.toFixed(1)}s`}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Pipeline Stages List */}
        <div className="flex flex-col gap-2">
          {safeStages.map((stage, idx) => {
            const isDone = completedAll || idx < stageIndex;
            const isActive = !completedAll && idx === stageIndex;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => handleSelectStage(idx)}
                className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#3B82F6]/60 bg-[#141926]'
                    : isDone
                      ? 'border-[#1E2230] bg-[#11141C] hover:border-[#2A2F40]'
                      : 'border-[#1E2230] bg-[#0F1117] hover:border-[#2A2F40]'
                }`}
                style={
                  isActive
                    ? {
                        borderColor: hexToRgba(accentColor, 0.55),
                        backgroundColor: hexToRgba(accentColor, 0.08),
                      }
                    : undefined
                }
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[10.5px] font-semibold"
                    style={{
                      borderColor: isDone
                        ? '#22C55E'
                        : isActive
                          ? accentColor
                          : '#2A2F40',
                      backgroundColor: isDone
                        ? 'rgba(34, 197, 94, 0.14)'
                        : isActive
                          ? hexToRgba(accentColor, 0.18)
                          : '#161922',
                      color: isDone ? '#22C55E' : isActive ? '#ECEEF2' : '#636875',
                    }}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : idx + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[12.5px] font-medium ${
                          isActive || isDone ? 'text-[#ECEEF2]' : 'text-[#9499A6]'
                        }`}
                      >
                        {stage.label}
                      </span>
                      {isActive && (
                        <span
                          className="rounded px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider"
                          style={{
                            backgroundColor: hexToRgba(accentColor, 0.16),
                            color: accentColor,
                          }}
                        >
                          Running
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] text-[#636875]">{stage.detail}</p>
                  </div>
                </div>

                <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-[#636875]">
                  {stage.durationSec}s
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
