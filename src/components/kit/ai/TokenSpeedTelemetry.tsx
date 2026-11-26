import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Cpu,
  Gauge,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Zap,
} from 'lucide-react';

export type SpeedTierId = 'eco' | 'balanced' | 'speculative';

export interface TokenSpeedTelemetryProps {
  /** Inference speed preset governing target throughput and TTFT */
  speedTier?: SpeedTierId;
  /** KV-cache prefix hit ratio percentage (20..95) */
  kvCacheHitPct?: number;
  /** Speculative decoding draft acceptance percentage (40..95) */
  speculativeAcceptPct?: number;
  /** Automatically stream synthetic tokens and telemetry sparkline */
  autoPlay?: boolean;
  /** Primary accent color for Canvas sparkline, active tier pill, and meters */
  accentColor?: string;
  /** Incrementing key to reset and replay the synthetic token stream */
  replayKey?: number;
  /** Optional outer utility classes */
  className?: string;
}

interface TierProfile {
  id: SpeedTierId;
  label: string;
  targetTps: number;
  ttftMs: number;
  draftWidth: number;
  modelTag: string;
}

const SPEED_TIERS: Record<SpeedTierId, TierProfile> = {
  eco: {
    id: 'eco',
    label: 'Eco 45',
    targetTps: 45,
    ttftMs: 240,
    draftWidth: 2,
    modelTag: '70B-FP8 Standard',
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced 95',
    targetTps: 95,
    ttftMs: 138,
    draftWidth: 4,
    modelTag: '32B-FP8 TensorRT',
  },
  speculative: {
    id: 'speculative',
    label: 'Speculative 180',
    targetTps: 180,
    ttftMs: 64,
    draftWidth: 6,
    modelTag: 'Medusa-Draft + FP8',
  },
};

const SYNTHETIC_TOKENS: string[] = [
  'Initializing', ' radix', ' KV-cache', ' lookup', ' for', ' prefix', ' hash', ' 0x9f4a.',
  ' Reused', ' 1,408', ' cached', ' system', ' tokens', ' with', ' zero', ' prefill', ' recompute.',
  ' Speculative', ' draft', ' head', ' proposing', ' 4-token', ' lookahead', ' window:',
  ' verify', ' ->', ' accept(', '4/4', ')', ' ->', ' commit', ' hidden', ' states', ' to', ' HBM.',
  ' Streaming', ' structured', ' patch', ' chunk', ' at', ' steady', ' decode', ' cadence.',
];

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

function parseHexRgb(hex: string, fallback: HexRgb): HexRgb {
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

function buildBaselineSamples(targetTps: number, count: number): number[] {
  const arr: number[] = [];
  for (let i = 0; i < count; i++) {
    const ripple =
      Math.sin(i * 0.42) * 0.06 +
      Math.cos(i * 0.91) * 0.035 +
      Math.sin(i * 0.17) * 0.04;
    arr.push(Math.max(8, targetTps * (1 + ripple)));
  }
  return arr;
}

export const TokenSpeedTelemetry: React.FC<TokenSpeedTelemetryProps> = ({
  speedTier = 'balanced',
  kvCacheHitPct = 85,
  speculativeAcceptPct = 80,
  autoPlay = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeKvHit = Number.isFinite(kvCacheHitPct)
    ? Math.max(20, Math.min(95, kvCacheHitPct))
    : 85;
  const safeSpecAccept = Number.isFinite(speculativeAcceptPct)
    ? Math.max(40, Math.min(95, speculativeAcceptPct))
    : 80;

  const [activeTier, setActiveTier] = useState<SpeedTierId>(speedTier);
  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [visibleTokenCount, setVisibleTokenCount] = useState<number>(10);
  const [liveTps, setLiveTps] = useState<number>(SPEED_TIERS[speedTier].targetTps);
  const [localReplay, setLocalReplay] = useState<number>(0);

  useEffect(() => {
    setActiveTier(speedTier);
  }, [speedTier]);

  useEffect(() => {
    setIsPlaying(autoPlay);
  }, [autoPlay]);

  useEffect(() => {
    setVisibleTokenCount(6);
  }, [replayKey, localReplay]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const redrawReducedRef = useRef<(() => void) | null>(null);

  const tierProfile = SPEED_TIERS[activeTier];
  const configRef = useRef<{
    targetTps: number;
    isPlaying: boolean;
    accentRgb: HexRgb;
    accentColor: string;
  }>({
    targetTps: tierProfile.targetTps,
    isPlaying,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
    accentColor,
  });

  useEffect(() => {
    configRef.current = {
      targetTps: tierProfile.targetTps,
      isPlaying,
      accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
      accentColor,
    };
  }, [tierProfile.targetTps, isPlaying, accentColor]);

  // Canvas 2D sparkline + synchronized token telemetry loop
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 560);
    let height = Math.max(1, container.clientHeight || 136);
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

    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    const SAMPLE_COUNT = 56;
    const samples = buildBaselineSamples(configRef.current.targetTps, SAMPLE_COUNT);
    let smoothedTps = configRef.current.targetTps;
    let phase = 0;
    let sampleAccum = 0;
    let hudAccum = 0;
    let tokenAccum = 0;

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibility = () => {
      if (!document.hidden) lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const drawSparkline = (reduced: boolean) => {
      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);

      const padLeft = 10;
      const padRight = 10;
      const padTop = 14;
      const padBottom = 18;
      const plotW = Math.max(10, width - padLeft - padRight);
      const plotH = Math.max(10, height - padTop - padBottom);
      const maxScale = 220;

      // Subtle horizontal guide lines (50, 100, 150, 200 tok/s)
      ctx.lineWidth = 1;
      const ticks = [50, 100, 150, 200];
      ctx.font = '10px monospace';
      for (const tickVal of ticks) {
        const y = padTop + plotH * (1 - tickVal / maxScale);
        if (!Number.isFinite(y)) continue;
        ctx.strokeStyle = '#181C28';
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(width - padRight, y);
        ctx.stroke();

        ctx.fillStyle = '#4B5263';
        ctx.fillText(`${tickVal}`, padLeft + 2, y - 3);
      }

      // Target tier dashed line
      const targetY = padTop + plotH * (1 - Math.min(maxScale, configRef.current.targetTps) / maxScale);
      if (Number.isFinite(targetY)) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(148, 153, 166, 0.35)';
        ctx.beginPath();
        ctx.moveTo(padLeft, targetY);
        ctx.lineTo(width - padRight, targetY);
        ctx.stroke();
        ctx.restore();
      }

      const { r, g, b } = configRef.current.accentRgb;
      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i < samples.length; i++) {
        const raw = Number.isFinite(samples[i]) ? samples[i] : 0;
        const clamped = Math.max(0, Math.min(maxScale, raw));
        const x = padLeft + (i / Math.max(1, samples.length - 1)) * plotW;
        const y = padTop + plotH * (1 - clamped / maxScale);
        if (Number.isFinite(x) && Number.isFinite(y)) {
          pts.push({ x, y });
        }
      }

      if (pts.length >= 2) {
        // Area gradient fill
        const grad = ctx.createLinearGradient(0, padTop, 0, padTop + plotH);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.34)`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.02)`);

        ctx.beginPath();
        ctx.moveTo(pts[0].x, padTop + plotH);
        ctx.lineTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          const prev = pts[i - 1];
          const cur = pts[i];
          const cx = (prev.x + cur.x) / 2;
          ctx.bezierCurveTo(cx, prev.y, cx, cur.y, cur.x, cur.y);
        }
        ctx.lineTo(pts[pts.length - 1].x, padTop + plotH);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Stroke line
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          const prev = pts[i - 1];
          const cur = pts[i];
          const cx = (prev.x + cur.x) / 2;
          ctx.bezierCurveTo(cx, prev.y, cx, cur.y, cur.x, cur.y);
        }
        ctx.strokeStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Head glow indicator
        const head = pts[pts.length - 1];
        if (!reduced) {
          ctx.beginPath();
          ctx.arc(head.x, head.y, 6, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.25)`;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(head.x, head.y, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = '#ECEEF2';
        ctx.fill();
      }
    };

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const reduced = Boolean(mq?.matches);
      const cfg = configRef.current;

      if (reduced) {
        const staticSamples = buildBaselineSamples(cfg.targetTps, SAMPLE_COUNT);
        for (let i = 0; i < SAMPLE_COUNT; i++) samples[i] = staticSamples[i];
        smoothedTps = cfg.targetTps;
        drawSparkline(true);
        setLiveTps(Math.round(cfg.targetTps));
        setVisibleTokenCount(SYNTHETIC_TOKENS.length);
        return;
      }

      if (cfg.isPlaying) {
        phase += dt * 3.4;
        const jitter =
          Math.sin(phase * 1.3) * 0.07 +
          Math.cos(phase * 2.7) * 0.04 +
          Math.sin(phase * 0.55) * 0.03;
        const targetNow = cfg.targetTps * (1 + jitter);
        smoothedTps += (targetNow - smoothedTps) * (1 - Math.exp(-7 * dt));

        sampleAccum += dt;
        if (sampleAccum >= 0.065) {
          sampleAccum = 0;
          samples.shift();
          samples.push(smoothedTps);
        }

        hudAccum += dt;
        if (hudAccum >= 0.14) {
          hudAccum = 0;
          setLiveTps(Math.max(1, Math.round(smoothedTps)));
        }

        const tokensPerStep = Math.max(0.05, (smoothedTps / 24) * dt);
        tokenAccum += tokensPerStep;
        if (tokenAccum >= 1) {
          const advance = Math.floor(tokenAccum);
          tokenAccum -= advance;
          setVisibleTokenCount((prev) =>
            prev >= SYNTHETIC_TOKENS.length ? 4 : Math.min(SYNTHETIC_TOKENS.length, prev + advance),
          );
        }
      }

      drawSparkline(false);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    const onReducedChange = () => {
      if (mq?.matches) {
        const staticSamples = buildBaselineSamples(configRef.current.targetTps, SAMPLE_COUNT);
        for (let i = 0; i < SAMPLE_COUNT; i++) samples[i] = staticSamples[i];
        drawSparkline(true);
      } else {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };
    redrawReducedRef.current = () => {
      if (!mq?.matches) return;
      const staticSamples = buildBaselineSamples(configRef.current.targetTps, SAMPLE_COUNT);
      for (let i = 0; i < SAMPLE_COUNT; i++) samples[i] = staticSamples[i];
      smoothedTps = configRef.current.targetTps;
      drawSparkline(true);
      setLiveTps(Math.round(configRef.current.targetTps));
    };
    mq?.addEventListener('change', onReducedChange);

    return () => {
      redrawReducedRef.current = null;
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      mq?.removeEventListener('change', onReducedChange);
    };
  }, []);

  useEffect(() => {
    redrawReducedRef.current?.();
  }, [activeTier, accentColor]);

  const streamedPreview = useMemo(
    () => SYNTHETIC_TOKENS.slice(0, visibleTokenCount).join(''),
    [visibleTokenCount],
  );

  const avgSpecTokensPerStep = (1 + (safeSpecAccept / 100) * (tierProfile.draftWidth - 1)).toFixed(1);

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header + Tier Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Gauge className="h-3.5 w-3.5" strokeWidth={1.6} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Inference Speed Telemetry
              </span>
              <span className="rounded-full border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] text-[#9499A6]">
                {tierProfile.modelTag}
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Live tok/s sparkline, TTFT budget, KV-cache & speculative decode acceptance
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pause telemetry' : 'Resume telemetry'}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
            ) : (
              <Play className="h-3 w-3 text-[#22C55E]" strokeWidth={1.6} />
            )}
            <span>{isPlaying ? 'Pause' : 'Live'}</span>
          </button>

          <button
            type="button"
            onClick={() => setLocalReplay((k) => k + 1)}
            aria-label="Replay synthetic token stream"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {/* Speed Tier Selector + Primary Metrics Row */}
      <div className="grid grid-cols-1 gap-3 border-b border-[#1E2230] bg-[#0C0E14] px-4 py-3 sm:grid-cols-3">
        <div className="rounded-lg border border-[#1E2230] bg-[#161922] px-3 py-2">
          <div className="flex items-center justify-between font-mono text-[10px] text-[#636875]">
            <span>THROUGHPUT</span>
            <Zap className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.6} />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className="text-[20px] font-semibold text-[#ECEEF2]">{liveTps}</span>
            <span className="text-[11px] text-[#9499A6]">tok/s</span>
          </div>
        </div>

        <div className="rounded-lg border border-[#1E2230] bg-[#161922] px-3 py-2">
          <div className="flex items-center justify-between font-mono text-[10px] text-[#636875]">
            <span>TTFT LATENCY</span>
            <Cpu className="h-3 w-3 text-[#22C55E]" strokeWidth={1.6} />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className="text-[20px] font-semibold text-[#ECEEF2]">
              {tierProfile.ttftMs}
            </span>
            <span className="text-[11px] text-[#9499A6]">ms</span>
          </div>
        </div>

        <div className="rounded-lg border border-[#1E2230] bg-[#161922] px-3 py-2">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-[#636875]">
            <span>SPEED TIER PRESET</span>
            <Layers className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
          </div>
          <div className="flex gap-1">
            {(Object.keys(SPEED_TIERS) as SpeedTierId[]).map((tid) => {
              const active = activeTier === tid;
              return (
                <button
                  key={tid}
                  type="button"
                  onClick={() => setActiveTier(tid)}
                  className="flex-1 rounded border py-1 font-mono text-[9.5px] font-medium transition-colors cursor-pointer"
                  style={{
                    borderColor: active ? accentColor : '#2A2F40',
                    backgroundColor: active ? `${accentColor}24` : '#0F1117',
                    color: active ? '#ECEEF2' : '#9499A6',
                  }}
                >
                  {tid === 'eco' ? 'Eco' : tid === 'balanced' ? 'Bal' : 'Spec'}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Canvas 2D Sparkline Stage */}
      <div className="border-b border-[#1E2230] bg-[#0A0B0E] px-4 py-3">
        <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-[#636875]">
          <span>LIVE DECODER THROUGHPUT SPARKLINE (TOK/S)</span>
          <span className="tabular-nums text-[#9499A6]">
            Target {tierProfile.targetTps} tok/s
          </span>
        </div>
        <div
          ref={containerRef}
          className="relative h-32 w-full overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E]"
        >
          <canvas ref={canvasRef} className="block h-full w-full" />
        </div>
      </div>

      {/* KV-Cache & Speculative Acceptance Meters */}
      <div className="grid grid-cols-1 gap-3 border-b border-[#1E2230] bg-[#0F1117] px-4 py-3 sm:grid-cols-2">
        <div className="space-y-1.5 rounded-lg border border-[#1E2230] bg-[#161922] p-2.5">
          <div className="flex items-center justify-between font-mono text-[10.5px] tabular-nums">
            <span className="text-[#9499A6]">KV-Cache Hit Ratio</span>
            <span className="font-semibold text-[#22C55E]">{safeKvHit.toFixed(0)}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0A0B0E]">
            <div
              className="h-full rounded-full transition-all duration-200"
              style={{ width: `${safeKvHit}%`, backgroundColor: '#22C55E' }}
            />
          </div>
          <div className="font-mono text-[9.5px] text-[#636875] tabular-nums">
            Radix prefix reuse · 1,408 / 1,640 prefill tokens cached
          </div>
        </div>

        <div className="space-y-1.5 rounded-lg border border-[#1E2230] bg-[#161922] p-2.5">
          <div className="flex items-center justify-between font-mono text-[10.5px] tabular-nums">
            <span className="text-[#9499A6]">Speculative Decode Accept</span>
            <span className="font-semibold" style={{ color: accentColor }}>
              {safeSpecAccept.toFixed(0)}% · {avgSpecTokensPerStep} tok/step
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0A0B0E]">
            <div
              className="h-full rounded-full transition-all duration-200"
              style={{ width: `${safeSpecAccept}%`, backgroundColor: accentColor }}
            />
          </div>
          <div className="font-mono text-[9.5px] text-[#636875] tabular-nums">
            Draft lookahead k={tierProfile.draftWidth} · mean verification 14.2ms
          </div>
        </div>
      </div>

      {/* Synthetic Token Stream Strip */}
      <div className="bg-[#0A0B0E] px-4 py-2.5">
        <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-[#636875]">
          <span>SYNTHETIC OUTPUT STREAM</span>
          <span className="tabular-nums">
            {visibleTokenCount} / {SYNTHETIC_TOKENS.length} chunks
          </span>
        </div>
        <div className="min-h-[42px] rounded-md border border-[#1E2230] bg-[#0F1117] px-3 py-2 font-mono text-[11px] leading-relaxed text-[#C8CCD6]">
          <span>{streamedPreview}</span>
          {isPlaying && (
            <span
              className="ml-0.5 inline-block h-3.5 w-1.5 align-middle"
              style={{ backgroundColor: accentColor }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
