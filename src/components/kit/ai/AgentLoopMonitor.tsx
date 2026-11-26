import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  Minimize2,
  OctagonX,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';

export interface AgentStepSample {
  step: number;
  toolName: string;
  contextPct: number;
  tokens: number;
  isRetry: boolean;
  note: string;
}

export interface AgentLoopMonitorProps {
  /** Maximum autonomous execution iterations before hard stop (8 to 16, step 2) */
  maxSteps?: number;
  /** Interval in milliseconds between autonomous step ticks (600 to 2400, step 300) */
  stepIntervalMs?: number;
  /** Automatically advances steps on mount and replay */
  autoStep?: boolean;
  /** Primary highlight color for context pressure curve and active markers */
  accentColor?: string;
  /** Incrementing key to reset the autonomous loop budget trace */
  replayKey?: number;
  /** Optional utility classes applied to the outer monitor panel */
  className?: string;
}

interface CompactionEvent {
  step: number;
  savedPct: number;
}

interface MonitorSimState {
  steps: AgentStepSample[];
  compactions: CompactionEvent[];
  contextPct: number;
  stallPct: number;
  halted: boolean;
  retryCount: number;
  elapsedSinceStepMs: number;
  nextTemplateIdx: number;
}

interface HudSnapshot {
  stepCount: number;
  contextPct: number;
  stallPct: number;
  halted: boolean;
  retryCount: number;
  compactionCount: number;
  lastAction: string;
  lastIsRetry: boolean;
}

const STEP_TEMPLATES: Array<{
  toolName: string;
  deltaContext: number;
  tokens: number;
  isRetry: boolean;
  note: string;
}> = [
  {
    toolName: 'repo.search_symbols',
    deltaContext: 11,
    tokens: 940,
    isRetry: false,
    note: 'Located target auth middleware across 3 workspace modules',
  },
  {
    toolName: 'fs.read_range',
    deltaContext: 13,
    tokens: 1380,
    isRetry: false,
    note: 'Loaded token verification pipeline lines 42-178',
  },
  {
    toolName: 'sandbox.run_tests',
    deltaContext: 14,
    tokens: 1620,
    isRetry: true,
    note: 'RETRY: ECONNRESET on ephemeral test DB container (backoff 300ms)',
  },
  {
    toolName: 'fs.patch_file',
    deltaContext: 9,
    tokens: 1120,
    isRetry: false,
    note: 'Applied atomic token rotation guard in refreshSession()',
  },
  {
    toolName: 'sandbox.run_tests',
    deltaContext: 12,
    tokens: 1490,
    isRetry: true,
    note: 'RETRY: Schema validation mismatch on mock JWKS fixture',
  },
  {
    toolName: 'sandbox.run_tests',
    deltaContext: 10,
    tokens: 1210,
    isRetry: true,
    note: 'RETRY: Identical test invocation flagged by loop-stall detector',
  },
  {
    toolName: 'telemetry.verify_span',
    deltaContext: 8,
    tokens: 880,
    isRetry: false,
    note: 'Confirmed zero stale refresh collisions across 200 concurrent threads',
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function parseHexRgb(hex: string, fallback: { r: number; g: number; b: number }) {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  }
  return fallback;
}

function createInitialSim(seedStepsCount: number): MonitorSimState {
  const steps: AgentStepSample[] = [];
  let contextPct = 14;
  let stallPct = 6;
  let retryCount = 0;

  for (let i = 0; i < seedStepsCount; i++) {
    const tpl = STEP_TEMPLATES[i % STEP_TEMPLATES.length];
    contextPct = clamp(contextPct + tpl.deltaContext, 8, 96);
    if (tpl.isRetry) {
      retryCount += 1;
      stallPct = clamp(stallPct + 22, 0, 98);
    } else {
      stallPct = clamp(stallPct - 6, 6, 98);
    }
    steps.push({
      step: i + 1,
      toolName: tpl.toolName,
      contextPct,
      tokens: tpl.tokens,
      isRetry: tpl.isRetry,
      note: tpl.note,
    });
  }

  return {
    steps,
    compactions: [],
    contextPct,
    stallPct,
    halted: false,
    retryCount,
    elapsedSinceStepMs: 0,
    nextTemplateIdx: seedStepsCount,
  };
}

function toHudSnapshot(sim: MonitorSimState): HudSnapshot {
  const last = sim.steps[sim.steps.length - 1];
  return {
    stepCount: sim.steps.length,
    contextPct: Math.round(sim.contextPct),
    stallPct: Math.round(sim.stallPct),
    halted: sim.halted,
    retryCount: sim.retryCount,
    compactionCount: sim.compactions.length,
    lastAction: last ? `[Step ${last.step}] ${last.toolName} — ${last.note}` : 'Idle',
    lastIsRetry: Boolean(last?.isRetry),
  };
}

export const AgentLoopMonitor: React.FC<AgentLoopMonitorProps> = ({
  maxSteps = 12,
  stepIntervalMs = 1200,
  autoStep = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeMaxSteps = clamp(Math.round(maxSteps), 8, 16);
  const safeIntervalMs = clamp(stepIntervalMs, 600, 2400);

  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);
  const simRef = useRef<MonitorSimState>(createInitialSim(reducedMotion ? 6 : 3));
  const [hud, setHud] = useState<HudSnapshot>(() => toHudSnapshot(simRef.current));

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef<{
    maxSteps: number;
    stepIntervalMs: number;
    autoStep: boolean;
    accentColor: string;
    accentRgb: { r: number; g: number; b: number };
  }>({
    maxSteps: safeMaxSteps,
    stepIntervalMs: safeIntervalMs,
    autoStep,
    accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  });

  useEffect(() => {
    configRef.current = {
      maxSteps: safeMaxSteps,
      stepIntervalMs: safeIntervalMs,
      autoStep,
      accentColor,
      accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
    };
  }, [safeMaxSteps, safeIntervalMs, autoStep, accentColor]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resetMonitor = useCallback(() => {
    const seeded = createInitialSim(reducedMotion ? 6 : 3);
    simRef.current = seeded;
    setHud(toHudSnapshot(seeded));
  }, [reducedMotion]);

  useEffect(() => {
    resetMonitor();
  }, [replayKey, safeMaxSteps, resetMonitor]);

  const appendOneStep = useCallback((forceUnpause = false) => {
    const sim = simRef.current;
    const maxS = configRef.current.maxSteps;
    if (sim.steps.length >= maxS) {
      sim.halted = true;
      setHud(toHudSnapshot(sim));
      return;
    }
    if (forceUnpause) {
      sim.halted = false;
    }

    const tpl = STEP_TEMPLATES[sim.nextTemplateIdx % STEP_TEMPLATES.length];
    sim.nextTemplateIdx += 1;

    const nextContext = clamp(sim.contextPct + tpl.deltaContext, 8, 97);
    let nextStall = sim.stallPct;
    if (tpl.isRetry) {
      sim.retryCount += 1;
      nextStall = clamp(nextStall + 24, 0, 99);
    } else {
      nextStall = clamp(nextStall - 8, 6, 99);
    }
    if (nextContext > 85) {
      nextStall = clamp(nextStall + 9, 0, 99);
    }

    sim.contextPct = nextContext;
    sim.stallPct = nextStall;
    sim.steps.push({
      step: sim.steps.length + 1,
      toolName: tpl.toolName,
      contextPct: nextContext,
      tokens: tpl.tokens,
      isRetry: tpl.isRetry,
      note: tpl.note,
    });

    if (sim.steps.length >= maxS || sim.stallPct >= 92) {
      sim.halted = true;
    }
    sim.elapsedSinceStepMs = 0;
    setHud(toHudSnapshot(sim));
  }, []);

  const handleCompactContext = () => {
    const sim = simRef.current;
    const prev = sim.contextPct;
    const reduced = clamp(Math.round(prev * 0.56), 14, 85);
    const saved = Math.max(0, Math.round(prev - reduced));
    if (saved <= 0) return;

    sim.contextPct = reduced;
    sim.stallPct = clamp(sim.stallPct - 18, 6, 99);
    const currentStep = sim.steps.length > 0 ? sim.steps[sim.steps.length - 1].step : 1;
    sim.compactions.push({ step: currentStep, savedPct: saved });

    if (sim.steps.length > 0) {
      const last = sim.steps[sim.steps.length - 1];
      sim.steps[sim.steps.length - 1] = {
        ...last,
        contextPct: reduced,
      };
    }

    setHud(toHudSnapshot(sim));
  };

  const handleToggleHalt = () => {
    const sim = simRef.current;
    if (sim.steps.length >= configRef.current.maxSteps) {
      resetMonitor();
      return;
    }
    sim.halted = !sim.halted;
    setHud(toHudSnapshot(sim));
  };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 560);
    let height = Math.max(1, container.clientHeight || 228);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    const reducedMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const drawFrame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(drawFrame);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const cfg = configRef.current;
      const sim = simRef.current;
      const reduced = Boolean(reducedMq?.matches);

      if (cfg.autoStep && !sim.halted && !reduced && sim.steps.length < cfg.maxSteps) {
        sim.elapsedSinceStepMs += dt * 1000;
        if (sim.elapsedSinceStepMs >= cfg.stepIntervalMs) {
          appendOneStep(false);
        }
      }

      // Backdrop
      ctx.fillStyle = '#07090D';
      ctx.fillRect(0, 0, width, height);

      const padL = 42;
      const padR = 18;
      const padT = 22;
      const padB = 34;
      const plotW = Math.max(1, width - padL - padR);
      const plotH = Math.max(1, height - padT - padB);

      // Context Warning Threshold Band (>80%)
      const warnTop = padT;
      const warnH = plotH * 0.2;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.06)';
      ctx.fillRect(padL, warnTop, plotW, warnH);

      // Horizontal Grid Lines (0%, 25%, 50%, 75%, 100%)
      ctx.font = '500 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (const pct of [0, 25, 50, 75, 100]) {
        const y = padT + plotH * (1 - pct / 100);
        ctx.strokeStyle = pct === 75 ? 'rgba(245, 158, 11, 0.25)' : 'rgba(30, 34, 48, 0.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + plotW, y);
        ctx.stroke();

        ctx.fillStyle = '#636875';
        ctx.fillText(`${pct}%`, padL - 6, y);
      }

      const xForStep = (stepNum: number) =>
        padL + ((stepNum - 1) / Math.max(1, cfg.maxSteps - 1)) * plotW;
      const yForPct = (pct: number) => padT + plotH * (1 - clamp(pct, 0, 100) / 100);

      // X-axis step grid ticks
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let s = 1; s <= cfg.maxSteps; s++) {
        const x = xForStep(s);
        ctx.strokeStyle = 'rgba(22, 25, 34, 0.9)';
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + plotH);
        ctx.stroke();

        if (s === 1 || s % 2 === 0 || s === cfg.maxSteps) {
          ctx.fillStyle = s <= sim.steps.length ? '#9499A6' : '#636875';
          ctx.fillText(`S${s}`, x, padT + plotH + 8);
        }
      }

      // Tool Retry Spikes along bottom lane
      for (const s of sim.steps) {
        const x = xForStep(s.step);
        const barH = s.isRetry ? plotH * 0.34 : Math.max(6, (s.tokens / 2000) * (plotH * 0.14));
        ctx.fillStyle = s.isRetry ? 'rgba(239, 68, 68, 0.75)' : 'rgba(148, 153, 166, 0.22)';
        ctx.fillRect(x - 3.5, padT + plotH - barH, 7, barH);

        if (s.isRetry) {
          ctx.font = '600 8.5px "JetBrains Mono", monospace';
          ctx.fillStyle = '#FCA5A5';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText('RETRY', x, padT + plotH - barH - 3);
        }
      }

      // Context Compaction Markers
      for (const comp of sim.compactions) {
        const cx = xForStep(comp.step);
        ctx.save();
        ctx.strokeStyle = '#22C55E';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(cx, padT);
        ctx.lineTo(cx, padT + plotH);
        ctx.stroke();
        ctx.restore();

        const tag = `-${comp.savedPct}%`;
        ctx.fillStyle = 'rgba(34, 197, 94, 0.18)';
        ctx.strokeStyle = 'rgba(34, 197, 94, 0.65)';
        ctx.lineWidth = 1;
        ctx.fillRect(cx - 18, padT + 2, 36, 14);
        ctx.strokeRect(cx - 18, padT + 2, 36, 14);
        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.fillStyle = '#86EFAC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, cx, padT + 9);
      }

      // Context Pressure Area & Curve
      if (sim.steps.length > 0) {
        const { r, g, b } = cfg.accentRgb;
        const pts = sim.steps.map((s) => ({
          x: xForStep(s.step),
          y: yForPct(s.contextPct),
          step: s,
        }));

        if (pts.length >= 2) {
          const areaGrad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
          areaGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.28)`);
          areaGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.02)`);

          ctx.beginPath();
          ctx.moveTo(pts[0].x, padT + plotH);
          for (const p of pts) ctx.lineTo(p.x, p.y);
          ctx.lineTo(pts[pts.length - 1].x, padT + plotH);
          ctx.closePath();
          ctx.fillStyle = areaGrad;
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
          ctx.strokeStyle = cfg.accentColor;
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          const isHead = i === pts.length - 1;
          ctx.fillStyle = p.step.isRetry ? '#EF4444' : isHead ? '#ECEEF2' : cfg.accentColor;
          ctx.beginPath();
          ctx.arc(p.x, p.y, isHead ? 4.5 : 3.2, 0, Math.PI * 2);
          ctx.fill();
          if (isHead) {
            ctx.strokeStyle = cfg.accentColor;
            ctx.lineWidth = 1.8;
            ctx.stroke();
          }
        }
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [appendOneStep]);

  const stallColor =
    hud.stallPct >= 70 ? '#EF4444' : hud.stallPct >= 42 ? '#F59E0B' : '#22C55E';
  const stallLabel =
    hud.stallPct >= 70 ? 'STALL ALERT' : hud.stallPct >= 42 ? 'DRIFT' : 'NOMINAL';

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header + Loop-Stall Gauge */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: hud.halted ? '#EF4444' : accentColor }}
          >
            <Activity className="h-3.5 w-3.5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Agent Loop Monitor
              </span>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[10px] font-medium text-[#ECEEF2] tabular-nums">
                Step {hud.stepCount} / {safeMaxSteps}
              </span>
              {hud.halted && (
                <span className="rounded border border-[#EF4444]/50 bg-[#EF4444]/15 px-1.5 py-[1px] font-mono text-[10px] font-medium text-[#FCA5A5]">
                  HALTED
                </span>
              )}
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              ReAct execution budget · {hud.retryCount} retries · {hud.compactionCount} compactions
            </p>
          </div>
        </div>

        {/* Loop-Stall Gauge Widget */}
        <div className="flex items-center gap-3 rounded-lg border border-[#1E2230] bg-[#161922] px-3 py-1.5 font-mono text-[10.5px] tabular-nums">
          <div className="flex items-center gap-1.5">
            <AlertOctagon className="h-3.5 w-3.5" style={{ color: stallColor }} strokeWidth={1.5} />
            <span className="text-[#9499A6]">Stall Risk</span>
          </div>
          <div className="h-2 w-20 overflow-hidden rounded-full bg-[#0A0B0E]">
            <div
              className="h-full rounded-full transition-[width] duration-150"
              style={{
                width: `${hud.stallPct}%`,
                backgroundColor: stallColor,
              }}
            />
          </div>
          <span className="font-semibold" style={{ color: stallColor }}>
            {hud.stallPct}% {stallLabel}
          </span>
        </div>
      </div>

      {/* Canvas 2D Execution Timeline */}
      <div ref={containerRef} className="relative h-[228px] w-full bg-[#07090D]">
        <canvas ref={canvasRef} className="block h-full w-full" />

        <div className="pointer-events-none absolute right-3 top-2 flex items-center gap-3 rounded border border-[#1E2230] bg-[#0B0D13]/85 px-2.5 py-1 font-mono text-[9.5px] text-[#9499A6] tabular-nums">
          <span>
            Context: <strong className="text-[#ECEEF2]">{hud.contextPct}%</strong>
          </span>
          <span className="text-[#22C55E]">Dashed = Compaction</span>
          <span className="text-[#EF4444]">Bars = Retry Spike</span>
        </div>
      </div>

      {/* Live Action Strip + Control Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div
          className="min-w-0 flex-1 truncate font-mono text-[11px]"
          style={{ color: hud.lastIsRetry ? '#FCA5A5' : '#9499A6' }}
        >
          {hud.lastAction}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => appendOneStep(true)}
            disabled={hud.stepCount >= safeMaxSteps}
            className="inline-flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] disabled:opacity-45 cursor-pointer"
          >
            <Plus className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
            <span>Inject Step</span>
          </button>

          <button
            type="button"
            onClick={handleCompactContext}
            className="inline-flex items-center gap-1 rounded-md border border-[#22C55E]/40 bg-[#22C55E]/10 px-2.5 py-1 font-mono text-[10.5px] text-[#86EFAC] transition-colors hover:bg-[#22C55E]/20 cursor-pointer"
          >
            <Minimize2 className="h-3 w-3" strokeWidth={1.5} />
            <span>Compact Context</span>
          </button>

          <button
            type="button"
            onClick={handleToggleHalt}
            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
              hud.halted
                ? 'border-[#3B82F6]/50 bg-[#3B82F6]/15 text-[#93C5FD]'
                : 'border-[#EF4444]/50 bg-[#EF4444]/15 text-[#FCA5A5]'
            }`}
          >
            {hud.halted ? (
              <>
                <Play className="h-3 w-3" strokeWidth={1.5} />
                <span>{hud.stepCount >= safeMaxSteps ? 'Restart' : 'Resume'}</span>
              </>
            ) : (
              <>
                <OctagonX className="h-3 w-3" strokeWidth={1.5} />
                <span>Halt</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={resetMonitor}
            aria-label="Reset loop monitor"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
};
