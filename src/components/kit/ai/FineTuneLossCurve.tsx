import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkCheck,
  Cpu,
  LineChart,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';

export type TrainingRunId = 'llama-lora' | 'qwen-overfit' | 'mistral-dpo';

export interface FineTuneLossCurveProps {
  /** Exponential moving average smoothing factor for training loss (0.1 to 0.9, step 0.1) */
  smoothing?: number;
  /** Plots the cosine annealing learning rate schedule overlay on the secondary axis */
  showLrOverlay?: boolean;
  /** Renders raw mini-batch stochastic loss jitter behind the smoothed curve */
  showRawNoise?: boolean;
  /** Primary highlight color for smoothed Train Loss curve and active step marker */
  accentColor?: string;
  /** Incrementing key to reset live training progression from step 0 */
  replayKey?: number;
  /** Optional utility classes applied to the outer training monitor panel */
  className?: string;
}

interface LossSample {
  step: number;
  rawTrain: number;
  smoothTrain: number;
  valLoss: number;
  lr: number;
}

interface CheckpointTag {
  step: number;
  label: string;
  isBest?: boolean;
}

interface RunSpec {
  id: TrainingRunId;
  label: string;
  vramUsedGb: number;
  vramTotalGb: number;
  tokPerSec: number;
  peakLr: number;
  checkpoints: CheckpointTag[];
}

const TOTAL_STEPS = 2000;
const STEP_STRIDE = 25;

const RUN_SPECS: RunSpec[] = [
  {
    id: 'llama-lora',
    label: 'Llama-3.1 8B · LoRA r=32',
    vramUsedGb: 21.4,
    vramTotalGb: 24.0,
    tokPerSec: 18400,
    peakLr: 2.0e-4,
    checkpoints: [
      { step: 500, label: 'ckpt-500' },
      { step: 1000, label: 'ckpt-1000' },
      { step: 1650, label: 'best-val', isBest: true },
    ],
  },
  {
    id: 'qwen-overfit',
    label: 'Qwen-2.5 14B · SFT Full',
    vramUsedGb: 71.2,
    vramTotalGb: 80.0,
    tokPerSec: 11200,
    peakLr: 3.0e-4,
    checkpoints: [
      { step: 600, label: 'ckpt-600' },
      { step: 1200, label: 'best-val', isBest: true },
      { step: 1750, label: 'overfit-warn' },
    ],
  },
  {
    id: 'mistral-dpo',
    label: 'Mistral-7B · DPO',
    vramUsedGb: 19.6,
    vramTotalGb: 24.0,
    tokPerSec: 21900,
    peakLr: 5.0e-5,
    checkpoints: [
      { step: 500, label: 'ckpt-500' },
      { step: 1400, label: 'best-val', isBest: true },
    ],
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

function buildLossSeries(runId: TrainingRunId, smoothing: number, peakLr: number): LossSample[] {
  const count = TOTAL_STEPS / STEP_STRIDE + 1;
  const alpha = clamp(1 - smoothing * 0.85, 0.08, 0.92);
  const samples: LossSample[] = [];

  let ema = 0;
  for (let i = 0; i < count; i++) {
    const step = i * STEP_STRIDE;
    const u = step / TOTAL_STEPS;

    // Warmup + cosine decay LR schedule
    const warmup = 0.08;
    const lr =
      u < warmup
        ? peakLr * (u / warmup)
        : peakLr * (0.08 + 0.92 * 0.5 * (1 + Math.cos(Math.PI * ((u - warmup) / (1 - warmup)))));

    // Deterministic pseudo-noise
    const noise =
      Math.sin(i * 1.93 + 0.5) * 0.055 +
      Math.cos(i * 4.17) * 0.032 +
      Math.sin(i * 7.11) * 0.018;

    let baseTrain = 0;
    let val = 0;

    if (runId === 'llama-lora') {
      baseTrain = 0.42 + 1.78 * Math.exp(-3.4 * u);
      val = 0.49 + 1.76 * Math.exp(-3.1 * u) + Math.sin(i * 0.7) * 0.012;
    } else if (runId === 'qwen-overfit') {
      baseTrain = 0.24 + 1.94 * Math.exp(-3.9 * u);
      const diverge = u > 0.6 ? ((u - 0.6) / 0.4) ** 1.65 * 0.36 : 0;
      val = 0.56 + 1.68 * Math.exp(-3.4 * u) + diverge + Math.sin(i * 0.8) * 0.014;
    } else {
      baseTrain = 0.22 + 0.51 * Math.exp(-3.1 * u);
      val = 0.27 + 0.49 * Math.exp(-2.85 * u) + Math.cos(i * 0.6) * 0.008;
    }

    const rawTrain = Math.max(0.14, baseTrain + noise * (1.15 - u * 0.45));
    ema = i === 0 ? rawTrain : ema * (1 - alpha) + rawTrain * alpha;

    samples.push({
      step,
      rawTrain,
      smoothTrain: ema,
      valLoss: Math.max(0.18, val),
      lr,
    });
  }

  return samples;
}

export const FineTuneLossCurve: React.FC<FineTuneLossCurveProps> = ({
  smoothing = 0.6,
  showLrOverlay = true,
  showRawNoise = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeSmoothing = clamp(smoothing, 0.1, 0.9);
  const [runId, setRunId] = useState<TrainingRunId>('llama-lora');
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [liveProgressIdx, setLiveProgressIdx] = useState<number>(() =>
    prefersReducedMotion() ? TOTAL_STEPS / STEP_STRIDE : 18,
  );
  const [scrubIdx, setScrubIdx] = useState<number | null>(null);
  const [localReplay, setLocalReplay] = useState<number>(0);

  const runSpec = useMemo(
    () => RUN_SPECS.find((r) => r.id === runId) ?? RUN_SPECS[0],
    [runId],
  );

  const series = useMemo(
    () => buildLossSeries(runSpec.id, safeSmoothing, runSpec.peakLr),
    [runSpec.id, safeSmoothing, runSpec.peakLr],
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressFloatRef = useRef<number>(reducedMotion ? series.length - 1 : 18);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const startIdx = reducedMotion ? series.length - 1 : 12;
    progressFloatRef.current = startIdx;
    setLiveProgressIdx(startIdx);
    setScrubIdx(null);
    setIsPlaying(!reducedMotion);
  }, [runId, replayKey, localReplay, reducedMotion, series.length]);

  const drawStateRef = useRef<{
    series: LossSample[];
    runSpec: RunSpec;
    liveIdx: number;
    scrubIdx: number | null;
    showLrOverlay: boolean;
    showRawNoise: boolean;
    accentColor: string;
    accentRgb: { r: number; g: number; b: number };
    isPlaying: boolean;
    reducedMotion: boolean;
  }>({
    series,
    runSpec,
    liveIdx: liveProgressIdx,
    scrubIdx,
    showLrOverlay,
    showRawNoise,
    accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
    isPlaying,
    reducedMotion,
  });

  useEffect(() => {
    drawStateRef.current = {
      series,
      runSpec,
      liveIdx: liveProgressIdx,
      scrubIdx,
      showLrOverlay,
      showRawNoise,
      accentColor,
      accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
      isPlaying,
      reducedMotion,
    };
  }, [series, runSpec, liveProgressIdx, scrubIdx, showLrOverlay, showRawNoise, accentColor, isPlaying, reducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 560);
    let height = Math.max(1, container.clientHeight || 245);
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

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const renderFrame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const ds = drawStateRef.current;
      const maxIdx = ds.series.length - 1;

      if (ds.isPlaying && !ds.reducedMotion && progressFloatRef.current < maxIdx) {
        progressFloatRef.current = Math.min(maxIdx, progressFloatRef.current + dt * 11);
        const floored = Math.floor(progressFloatRef.current);
        if (floored !== ds.liveIdx) {
          ds.liveIdx = floored;
          setLiveProgressIdx(floored);
        }
      }

      const activeMaxIdx = clamp(ds.liveIdx, 0, maxIdx);
      const inspectIdx = ds.scrubIdx !== null ? clamp(ds.scrubIdx, 0, activeMaxIdx) : activeMaxIdx;

      // Backdrop
      ctx.fillStyle = '#07090D';
      ctx.fillRect(0, 0, width, height);

      const padL = 44;
      const padR = 46;
      const padT = 24;
      const padB = 30;
      const plotW = Math.max(1, width - padL - padR);
      const plotH = Math.max(1, height - padT - padB);

      const maxLoss = ds.runSpec.id === 'mistral-dpo' ? 0.85 : 2.4;
      const minLoss = 0.1;

      const xForIdx = (idx: number) => padL + (idx / maxIdx) * plotW;
      const yForLoss = (loss: number) =>
        padT + (1 - clamp((loss - minLoss) / (maxLoss - minLoss), 0, 1)) * plotH;
      const yForLr = (lr: number) =>
        padT + (1 - clamp(lr / ds.runSpec.peakLr, 0, 1)) * (plotH * 0.85);

      // Horizontal Grid Lines
      ctx.font = '500 9.5px "JetBrains Mono", monospace';
      for (let g = 0; g <= 4; g++) {
        const y = padT + (g / 4) * plotH;
        const lossTick = maxLoss - (g / 4) * (maxLoss - minLoss);
        ctx.strokeStyle = 'rgba(30, 34, 48, 0.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + plotW, y);
        ctx.stroke();

        ctx.fillStyle = '#636875';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(lossTick.toFixed(2), padL - 6, y);
      }

      // Vertical Step Grid
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (const s of [0, 500, 1000, 1500, 2000]) {
        const idx = s / STEP_STRIDE;
        const x = xForIdx(idx);
        ctx.strokeStyle = 'rgba(22, 25, 34, 0.9)';
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + plotH);
        ctx.stroke();

        ctx.fillStyle = '#636875';
        ctx.fillText(`${s}`, x, padT + plotH + 8);
      }

      // Cosine LR Overlay
      if (ds.showLrOverlay && activeMaxIdx >= 1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.68)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        for (let i = 0; i <= activeMaxIdx; i++) {
          const x = xForIdx(i);
          const y = yForLr(ds.series[i].lr);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = 'rgba(168, 85, 247, 0.78)';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '500 9px "JetBrains Mono", monospace';
        ctx.fillText(ds.runSpec.peakLr.toExponential(0), padL + plotW + 6, padT + plotH * 0.15);
        ctx.fillText('LR', padL + plotW + 6, padT + plotH * 0.25);
      }

      // Raw Mini-Batch Noise Underlay
      if (ds.showRawNoise && activeMaxIdx >= 1) {
        const { r, g, b } = ds.accentRgb;
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.24)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= activeMaxIdx; i++) {
          const x = xForIdx(i);
          const y = yForLoss(ds.series[i].rawTrain);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Smoothed Train Loss
      if (activeMaxIdx >= 1) {
        ctx.strokeStyle = ds.accentColor;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        for (let i = 0; i <= activeMaxIdx; i++) {
          const x = xForIdx(i);
          const y = yForLoss(ds.series[i].smoothTrain);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Validation Loss
        const lastVal = ds.series[activeMaxIdx].valLoss;
        const lastTrain = ds.series[activeMaxIdx].smoothTrain;
        const diverging = lastVal - lastTrain > 0.25;

        ctx.strokeStyle = diverging ? '#F59E0B' : '#22C55E';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= activeMaxIdx; i++) {
          const x = xForIdx(i);
          const y = yForLoss(ds.series[i].valLoss);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Checkpoint Tags on Curve
      for (const ckpt of ds.runSpec.checkpoints) {
        const ckIdx = Math.round(ckpt.step / STEP_STRIDE);
        if (ckIdx > activeMaxIdx) continue;
        const sample = ds.series[ckIdx];
        const cx = xForIdx(ckIdx);
        const cy = yForLoss(sample.valLoss);

        ctx.strokeStyle = ckpt.isBest ? 'rgba(34, 197, 94, 0.55)' : 'rgba(148, 153, 166, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx, padT + 14);
        ctx.stroke();

        ctx.fillStyle = ckpt.isBest ? '#22C55E' : '#9499A6';
        ctx.beginPath();
        ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '600 9px "JetBrains Mono", monospace';
        const tw = ctx.measureText(ckpt.label).width + 10;
        ctx.fillStyle = ckpt.isBest ? 'rgba(34, 197, 94, 0.16)' : 'rgba(22, 25, 34, 0.92)';
        ctx.fillRect(cx - tw / 2, padT + 1, tw, 13);
        ctx.strokeStyle = ckpt.isBest ? 'rgba(34, 197, 94, 0.6)' : '#2A2F40';
        ctx.strokeRect(cx - tw / 2, padT + 1, tw, 13);
        ctx.fillStyle = ckpt.isBest ? '#86EFAC' : '#C8CCD6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ckpt.label, cx, padT + 7.5);
      }

      // Interactive Step Scrubber Crosshair
      const curSample = ds.series[inspectIdx];
      const sx = xForIdx(inspectIdx);
      const ty = yForLoss(curSample.smoothTrain);
      const vy = yForLoss(curSample.valLoss);

      ctx.save();
      ctx.strokeStyle = 'rgba(236, 238, 242, 0.35)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(sx, padT);
      ctx.lineTo(sx, padT + plotH);
      ctx.stroke();
      ctx.restore();

      // Intersection dots
      ctx.fillStyle = ds.accentColor;
      ctx.beginPath();
      ctx.arc(sx, ty, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ECEEF2';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.arc(sx, vy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const handleScrubPointer = (clientX: number) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const padL = 44;
    const padR = 46;
    const plotW = Math.max(1, rect.width - padL - padR);
    const ratio = clamp((clientX - rect.left - padL) / plotW, 0, 1);
    const targetIdx = Math.round(ratio * liveProgressIdx);
    setScrubIdx(clamp(targetIdx, 0, liveProgressIdx));
  };

  const inspectIdx =
    scrubIdx !== null ? clamp(scrubIdx, 0, liveProgressIdx) : liveProgressIdx;
  const activeSample = series[inspectIdx] ?? series[0];
  const vramPct = Math.round((runSpec.vramUsedGb / runSpec.vramTotalGb) * 100);

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <LineChart className="h-3.5 w-3.5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Fine-Tune Loss Monitor
              </span>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[10px] text-[#9499A6] tabular-nums">
                Step {activeSample.step} / {TOTAL_STEPS}
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Drag or hover plot to scrub step telemetry · EMA smoothing {safeSmoothing.toFixed(1)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {RUN_SPECS.map((run) => {
            const active = run.id === runId;
            return (
              <button
                key={run.id}
                type="button"
                onClick={() => setRunId(run.id)}
                className={`rounded-md border px-2 py-1 font-mono text-[10px] transition-colors cursor-pointer ${
                  active
                    ? 'text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
                style={
                  active
                    ? {
                        borderColor: accentColor,
                        backgroundColor: `${accentColor}1E`,
                      }
                    : undefined
                }
              >
                {run.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pause training playback' : 'Resume training playback'}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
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
            aria-label="Restart training curve"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Canvas 2D Plot */}
      <div ref={containerRef} className="relative h-[245px] w-full bg-[#07090D]">
        <canvas
          ref={canvasRef}
          onPointerMove={(e) => handleScrubPointer(e.clientX)}
          onPointerDown={(e) => handleScrubPointer(e.clientX)}
          onPointerLeave={() => setScrubIdx(null)}
          className="block h-full w-full cursor-ew-resize"
        />

        <div className="pointer-events-none absolute left-12 top-2 flex flex-wrap items-center gap-3 rounded border border-[#1E2230] bg-[#0B0D13]/85 px-2.5 py-1 font-mono text-[9.5px] text-[#C8CCD6]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: accentColor }} />
            Train Loss (EMA)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
            Val Loss
          </span>
          {showLrOverlay && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-[#A855F7]" />
              Cosine LR
            </span>
          )}
        </div>
      </div>

      {/* Step Scrubber Bar */}
      <div className="flex items-center gap-3 border-t border-[#1E2230] bg-[#0A0B0E] px-4 py-2">
        <span className="shrink-0 font-mono text-[10px] text-[#636875]">SCRUB STEP</span>
        <input
          type="range"
          min={0}
          max={Math.max(1, liveProgressIdx)}
          step={1}
          value={inspectIdx}
          onChange={(e) => setScrubIdx(Number(e.target.value))}
          aria-label="Scrub training step"
          className="studio-range flex-1"
          style={{
            '--range-pct': `${liveProgressIdx > 0 ? (inspectIdx / liveProgressIdx) * 100 : 0}%`,
          } as React.CSSProperties}
        />
        <span className="w-20 text-right font-mono text-[10.5px] text-[#ECEEF2] tabular-nums">
          step {activeSample.step}
        </span>
      </div>

      {/* Telemetry & VRAM Footer */}
      <div className="grid grid-cols-2 gap-2.5 border-t border-[#1E2230] bg-[#0F1117] p-4 sm:grid-cols-4">
        <div className="rounded-lg border border-[#1E2230] bg-[#0B0D13] p-2.5">
          <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
            Train Loss
          </div>
          <div
            className="mt-1 font-mono text-[15px] font-semibold tabular-nums"
            style={{ color: accentColor }}
          >
            {activeSample.smoothTrain.toFixed(3)}
          </div>
        </div>

        <div className="rounded-lg border border-[#1E2230] bg-[#0B0D13] p-2.5">
          <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
            Validation Loss
          </div>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-[15px] font-semibold text-[#22C55E] tabular-nums">
            <span>{activeSample.valLoss.toFixed(3)}</span>
            <BookmarkCheck className="h-3.5 w-3.5 opacity-75" strokeWidth={1.5} />
          </div>
        </div>

        <div className="rounded-lg border border-[#1E2230] bg-[#0B0D13] p-2.5">
          <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
            Cosine LR
          </div>
          <div className="mt-1 font-mono text-[15px] font-semibold text-[#C084FC] tabular-nums">
            {activeSample.lr.toExponential(2)}
          </div>
        </div>

        <div className="rounded-lg border border-[#1E2230] bg-[#0B0D13] p-2.5">
          <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
            <span className="inline-flex items-center gap-1">
              <Cpu className="h-3 w-3" strokeWidth={1.5} />
              VRAM
            </span>
            <span className="tabular-nums">{vramPct}%</span>
          </div>
          <div className="mt-1 font-mono text-[12px] font-semibold text-[#ECEEF2] tabular-nums">
            {runSpec.vramUsedGb.toFixed(1)} / {runSpec.vramTotalGb.toFixed(0)} GB
          </div>
          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[#161922]">
            <div
              className="h-full rounded-full bg-[#3B82F6]"
              style={{ width: `${vramPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
