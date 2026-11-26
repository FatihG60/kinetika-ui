import React, { useEffect, useRef, useState } from 'react';
import { Activity, Pause, Play, RotateCcw } from 'lucide-react';

export type PendulumViewMode = 'side' | 'top-down';

export interface PendulumWaveProps {
  /** Projection camera perspective for the 15-pendulum harmonic array */
  viewMode?: PendulumViewMode;
  /** Base oscillation frequency in Hz controlling phase cycle speed */
  baseFrequency?: number;
  /** Opacity of motion trails and harmonic spline ribbons (0.1 to 0.9) */
  trailOpacity?: number;
  /** Automatically animate the pendulum wave on mount */
  autoPlay?: boolean;
  /** Primary accent color for bobs, wave spine, and active controls */
  accentColor?: string;
  /** Incrementing key to reset simulation phase back to t = 0 */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

const PENDULUM_COUNT = 15;
const CYCLE_BEATS = 15;

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function parseHexRgb(hex: string, fallback: HexRgb): HexRgb {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3 || clean.length === 4) {
    const r = Number.parseInt(clean[0] + clean[0], 16);
    const g = Number.parseInt(clean[1] + clean[1], 16);
    const b = Number.parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  } else if (clean.length === 6 || clean.length === 8) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  }
  return fallback;
}

function describeHarmonicPhase(cycleFrac: number): string {
  const distToZero = Math.min(cycleFrac, 1 - cycleFrac);
  if (distToZero < 0.04) return 'Phase Sync';
  if (Math.abs(cycleFrac - 0.5) < 0.045) return 'Double Helix';
  if (Math.abs(cycleFrac - 0.333) < 0.04 || Math.abs(cycleFrac - 0.667) < 0.04) {
    return 'Triple Braid';
  }
  if (Math.abs(cycleFrac - 0.25) < 0.04 || Math.abs(cycleFrac - 0.75) < 0.04) {
    return 'Quad Node';
  }
  return 'Traveling Wave';
}

export const PendulumWave: React.FC<PendulumWaveProps> = ({
  viewMode = 'side',
  baseFrequency = 0.6,
  trailOpacity = 0.6,
  autoPlay = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [activeView, setActiveView] = useState<PendulumViewMode>(viewMode);
  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [localReset, setLocalReset] = useState<number>(0);

  useEffect(() => {
    setActiveView(viewMode);
  }, [viewMode]);

  useEffect(() => {
    setIsPlaying(autoPlay);
  }, [autoPlay]);

  const safeFreq = clamp(finiteOr(baseFrequency, 0.6), 0.1, 2.5);
  const safeTrailOpacity = clamp(finiteOr(trailOpacity, 0.6), 0.05, 1.0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const readoutRef = useRef<HTMLSpanElement | null>(null);
  const resetPhaseRef = useRef<(() => void) | null>(null);
  const renderNowRef = useRef<(() => void) | null>(null);

  const configRef = useRef({
    viewMode: activeView,
    baseFrequency: safeFreq,
    trailOpacity: safeTrailOpacity,
    isPlaying,
    accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  });

  configRef.current = {
    viewMode: activeView,
    baseFrequency: safeFreq,
    trailOpacity: safeTrailOpacity,
    isPlaying,
    accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  };

  useEffect(() => {
    resetPhaseRef.current?.();
  }, [replayKey, localReset]);

  useEffect(() => {
    renderNowRef.current?.();
  }, [activeView, safeFreq, safeTrailOpacity, isPlaying, accentColor]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 600);
    let height = Math.max(1, container.clientHeight || 320);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let phaseTime = 1.85; // Start slightly into wave for rich initial silhouette

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReducedMotion = Boolean(motionMq?.matches);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width || container.clientWidth || 600));
      height = Math.max(1, Math.floor(rect.height || container.clientHeight || 320));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    const drawFrame = () => {
      const cfg = configRef.current;
      const { r, g, b: bl } = cfg.accentRgb;

      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);

      // Subtle background grid lines
      ctx.strokeStyle = 'rgba(30, 34, 48, 0.55)';
      ctx.lineWidth = 1;
      const step = 36;
      ctx.beginPath();
      for (let gx = step; gx < width; gx += step) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
      }
      for (let gy = step; gy < height; gy += step) {
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
      }
      ctx.stroke();

      const cycleFrac = ((phaseTime * cfg.baseFrequency) % CYCLE_BEATS) / CYCLE_BEATS;
      const bobs: Array<{ x: number; y: number; scale: number; phaseNorm: number }> = [];

      if (cfg.viewMode === 'side') {
        const padX = Math.max(36, width * 0.1);
        const usableW = Math.max(120, width - padX * 2);
        const pivotY = 34;
        const maxSwingAngle = 0.36;
        const minLen = Math.max(96, height * 0.44);
        const maxLen = Math.max(minLen + 40, height - 68);

        // Overhead aluminum gantry bar
        ctx.strokeStyle = '#2A2F40';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(padX - 18, pivotY);
        ctx.lineTo(width - padX + 18, pivotY);
        ctx.stroke();

        // Compute positions & draw trails/rods
        for (let i = 0; i < PENDULUM_COUNT; i += 1) {
          const tIdx = i / (PENDULUM_COUNT - 1);
          const pivotX = padX + tIdx * usableW;
          const freqRatio = 1 + i / CYCLE_BEATS;
          const omega = Math.PI * 2 * cfg.baseFrequency * freqRatio;
          // Physical pendulum length scales inversely with frequency squared
          const lenNorm = 1 / (freqRatio * freqRatio);
          const minRatio = 1 / ((1 + (PENDULUM_COUNT - 1) / CYCLE_BEATS) ** 2);
          const lFrac = (lenNorm - minRatio) / (1 - minRatio);
          const length = minLen + lFrac * (maxLen - minLen);

          const angle = Math.sin(omega * phaseTime) * maxSwingAngle;
          const bx = pivotX + Math.sin(angle) * length;
          const by = pivotY + Math.cos(angle) * length;

          // Swing arc guide
          ctx.strokeStyle = 'rgba(42, 47, 64, 0.4)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(pivotX, pivotY, length, Math.PI * 0.5 - maxSwingAngle, Math.PI * 0.5 + maxSwingAngle);
          ctx.stroke();

          // Recent phase trail along arc
          if (cfg.trailOpacity > 0.05) {
            ctx.beginPath();
            const trailSteps = 10;
            for (let s = 0; s <= trailSteps; s += 1) {
              const dtBack = (s / trailSteps) * 0.22;
              const prevAngle = Math.sin(omega * Math.max(0, phaseTime - dtBack)) * maxSwingAngle;
              const tx = pivotX + Math.sin(prevAngle) * length;
              const ty = pivotY + Math.cos(prevAngle) * length;
              if (s === 0) ctx.moveTo(tx, ty);
              else ctx.lineTo(tx, ty);
            }
            ctx.strokeStyle = `rgba(${r}, ${g}, ${bl}, ${(cfg.trailOpacity * 0.55).toFixed(3)})`;
            ctx.lineWidth = 2;
            ctx.stroke();
          }

          // Pivot pin & suspension rod
          ctx.fillStyle = '#636875';
          ctx.beginPath();
          ctx.arc(pivotX, pivotY, 2.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(148, 153, 166, 0.35)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(pivotX, pivotY);
          ctx.lineTo(bx, by);
          ctx.stroke();

          bobs.push({
            x: bx,
            y: by,
            scale: 1,
            phaseNorm: (Math.sin(omega * phaseTime) + 1) * 0.5,
          });
        }
      } else {
        // Top-down orthographic phase plane
        const padY = 28;
        const usableH = Math.max(120, height - padY * 2);
        const cx = width * 0.5;
        const ampX = Math.max(60, Math.min(width * 0.36, 210));

        // Central equilibrium axis
        ctx.strokeStyle = '#2A2F40';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(cx, padY - 10);
        ctx.lineTo(cx, height - padY + 10);
        ctx.stroke();
        ctx.setLineDash([]);

        for (let i = 0; i < PENDULUM_COUNT; i += 1) {
          const tIdx = i / (PENDULUM_COUNT - 1);
          const rowY = padY + tIdx * usableH;
          const freqRatio = 1 + i / CYCLE_BEATS;
          const omega = Math.PI * 2 * cfg.baseFrequency * freqRatio;

          // Horizontal guide track
          ctx.strokeStyle = 'rgba(42, 47, 64, 0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx - ampX, rowY);
          ctx.lineTo(cx + ampX, rowY);
          ctx.stroke();

          const disp = Math.sin(omega * phaseTime);
          const bx = cx + disp * ampX;
          const zLift = 1 - Math.abs(disp) * 0.14;

          // Phase ribbon trail along track
          if (cfg.trailOpacity > 0.05) {
            const trailSteps = 14;
            for (let s = 1; s <= trailSteps; s += 1) {
              const dt0 = ((s - 1) / trailSteps) * 0.28;
              const dt1 = (s / trailSteps) * 0.28;
              const x0 = cx + Math.sin(omega * Math.max(0, phaseTime - dt0)) * ampX;
              const x1 = cx + Math.sin(omega * Math.max(0, phaseTime - dt1)) * ampX;
              const alpha = (1 - s / trailSteps) * cfg.trailOpacity * 0.72;
              ctx.strokeStyle = `rgba(${r}, ${g}, ${bl}, ${alpha.toFixed(3)})`;
              ctx.lineWidth = 3.2 * (1 - s / (trailSteps + 2));
              ctx.beginPath();
              ctx.moveTo(x0, rowY);
              ctx.lineTo(x1, rowY);
              ctx.stroke();
            }
          }

          // Center tether indicator
          ctx.fillStyle = '#2A2F40';
          ctx.beginPath();
          ctx.arc(cx, rowY, 1.8, 0, Math.PI * 2);
          ctx.fill();

          bobs.push({
            x: bx,
            y: rowY,
            scale: zLift,
            phaseNorm: (disp + 1) * 0.5,
          });
        }
      }

      // Harmonic wave spine connecting all 15 bobs
      if (bobs.length > 1) {
        ctx.strokeStyle = `rgba(${r}, ${g}, ${bl}, ${(0.25 + cfg.trailOpacity * 0.55).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(bobs[0].x, bobs[0].y);
        for (let i = 1; i < bobs.length; i += 1) {
          ctx.lineTo(bobs[i].x, bobs[i].y);
        }
        ctx.stroke();
      }

      // Draw luminous bobs on top
      for (let i = 0; i < bobs.length; i += 1) {
        const bob = bobs[i];
        const tIdx = i / (PENDULUM_COUNT - 1);
        const bobR = 6.2 * bob.scale;

        // Glow halo
        const glow = ctx.createRadialGradient(bob.x, bob.y, 1, bob.x, bob.y, bobR * 2.4);
        glow.addColorStop(0, `rgba(${r}, ${g}, ${bl}, 0.35)`);
        glow.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bob.x, bob.y, bobR * 2.4, 0, Math.PI * 2);
        ctx.fill();

        // Bob gradient blend from slate-cobalt to bright accent
        const mix = clamp(0.25 + tIdx * 0.55 + bob.phaseNorm * 0.2, 0, 1);
        const fillR = Math.round(148 + (r - 148) * mix);
        const fillG = Math.round(153 + (g - 153) * mix);
        const fillB = Math.round(166 + (bl - 166) * mix);

        ctx.fillStyle = `rgb(${fillR}, ${fillG}, ${fillB})`;
        ctx.beginPath();
        ctx.arc(bob.x, bob.y, bobR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ECEEF2';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      if (readoutRef.current) {
        const pct = Math.round(cycleFrac * 100);
        const pattern = describeHarmonicPhase(cycleFrac);
        readoutRef.current.textContent = `${pattern} · ${pct}% cycle`;
      }
    };

    resetPhaseRef.current = () => {
      phaseTime = 0;
      drawFrame();
    };

    renderNowRef.current = () => {
      drawFrame();
    };

    drawFrame();

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(loop);
        return;
      }
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (!isReducedMotion && configRef.current.isPlaying) {
        phaseTime += dt;
      }
      drawFrame();

      if (!isReducedMotion) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const onMotionChange = () => {
      isReducedMotion = Boolean(motionMq?.matches);
      if (isReducedMotion) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        drawFrame();
      } else if (rafId === 0) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };
    motionMq?.addEventListener('change', onMotionChange);

    const ro = new ResizeObserver(() => {
      syncSize();
      drawFrame();
    });
    ro.observe(container);

    if (!isReducedMotion) {
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionMq?.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Activity className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Pendulum Wave // {PENDULUM_COUNT} Nodes
          </span>
        </div>
        <span
          ref={readoutRef}
          className="font-mono text-[11px] tabular-nums text-[#9499A6]"
        >
          Traveling Wave · 0% cycle
        </span>
      </div>

      <div
        ref={containerRef}
        className="relative h-[280px] sm:h-[320px] w-full select-none overflow-hidden bg-[#0A0B0E]"
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          aria-label="15-pendulum harmonic phase-offset simulation"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'side', label: 'Side View' },
              { id: 'top-down', label: 'Top-Down' },
            ] as const
          ).map((mode) => {
            const active = activeView === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setActiveView(mode.id)}
                aria-pressed={active}
                className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                  active
                    ? 'text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:border-[#363C50] hover:text-[#ECEEF2]'
                }`}
                style={
                  active
                    ? {
                        borderColor: accentColor,
                        backgroundColor: `${accentColor}22`,
                      }
                    : undefined
                }
              >
                {mode.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.75} />
                <span>Play</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setLocalReset((n) => n + 1)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
};
