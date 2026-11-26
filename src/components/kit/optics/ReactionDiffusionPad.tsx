import React, { useEffect, useRef, useState } from 'react';
import { Droplets, RefreshCw, Trash2 } from 'lucide-react';

export type ReactionDiffusionPreset = 'coral' | 'mitosis' | 'fingerprint' | 'maze';

export interface ReactionDiffusionPadProps {
  /** Gray-Scott reaction-diffusion chemical feed/kill preset */
  preset?: ReactionDiffusionPreset;
  /** Simulation PDE sub-steps executed per animation frame */
  simSpeed?: number;
  /** Reagent V seeding brush radius in simulation grid cells */
  brushRadius?: number;
  /** Accent tint used to shade elevated reagent V concentration bands */
  accentColor?: string;
  /** Incrementing key to reseed the chemical grid */
  replayKey?: number;
  /** Optional wrapper className */
  className?: string;
}

const GRID_W = 160;
const GRID_H = 104;
const CELL_COUNT = GRID_W * GRID_H;
const DU = 0.18;
const DV = 0.09;

const PRESET_PARAMS: Record<
  ReactionDiffusionPreset,
  { label: string; feed: number; kill: number }
> = {
  coral: { label: 'Coral', feed: 0.0545, kill: 0.062 },
  mitosis: { label: 'Mitosis', feed: 0.0367, kill: 0.0649 },
  fingerprint: { label: 'Fingerprint', feed: 0.037, kill: 0.06 },
  maze: { label: 'Maze', feed: 0.029, kill: 0.057 },
};

const PRESET_LIST: ReactionDiffusionPreset[] = ['coral', 'mitosis', 'fingerprint', 'maze'];

function finiteOr(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3 || clean.length === 4) {
    const r = Number.parseInt(clean[0] + clean[0], 16);
    const g = Number.parseInt(clean[1] + clean[1], 16);
    const b = Number.parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
  } else if (clean.length === 6 || clean.length === 8) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
  }
  return [59, 130, 246];
}

function createRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function injectReagent(
  u: Float32Array,
  v: Float32Array,
  cx: number,
  cy: number,
  radius: number,
  rand: () => number,
) {
  const r2 = radius * radius;
  const minX = Math.max(1, Math.floor(cx - radius));
  const maxX = Math.min(GRID_W - 2, Math.ceil(cx + radius));
  const minY = Math.max(1, Math.floor(cy - radius));
  const maxY = Math.min(GRID_H - 2, Math.ceil(cy + radius));

  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) {
        const idx = y * GRID_W + x;
        u[idx] = 0.5;
        v[idx] = 0.25 + (rand() - 0.5) * 0.04;
      }
    }
  }
}

export const ReactionDiffusionPad: React.FC<ReactionDiffusionPadProps> = ({
  preset = 'coral',
  simSpeed = 8,
  brushRadius = 6,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const telemetryRef = useRef<HTMLSpanElement | null>(null);

  const [localPreset, setLocalPreset] = useState<ReactionDiffusionPreset>(preset);

  useEffect(() => {
    setLocalPreset(preset);
  }, [preset]);

  const propsRef = useRef({
    preset: localPreset,
    simSpeed,
    brushRadius,
    accentColor,
  });

  propsRef.current = {
    preset: localPreset,
    simSpeed: clamp(Math.round(finiteOr(simSpeed, 8)), 1, 24),
    brushRadius: clamp(finiteOr(brushRadius, 6), 2, 18),
    accentColor,
  };

  const simRef = useRef<{
    u0: Float32Array;
    v0: Float32Array;
    u1: Float32Array;
    v1: Float32Array;
    painting: boolean;
    stepsTotal: number;
    seedCounter: number;
    width: number;
    height: number;
  }>({
    u0: new Float32Array(CELL_COUNT).fill(1),
    v0: new Float32Array(CELL_COUNT).fill(0),
    u1: new Float32Array(CELL_COUNT).fill(1),
    v1: new Float32Array(CELL_COUNT).fill(0),
    painting: false,
    stepsTotal: 0,
    seedCounter: 1,
    width: 640,
    height: 320,
  });

  const actionsRef = useRef<{
    reseed: (prewarmSteps: number) => void;
    clear: () => void;
    render: () => void;
  } | null>(null);

  useEffect(() => {
    actionsRef.current?.reseed(240);
  }, [localPreset, replayKey]);

  useEffect(() => {
    actionsRef.current?.render();
  }, [accentColor]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const offCanvas = document.createElement('canvas');
    offCanvas.width = GRID_W;
    offCanvas.height = GRID_H;
    const offCtx = offCanvas.getContext('2d');
    if (!offCtx) return undefined;

    const imageData = offCtx.createImageData(GRID_W, GRID_H);
    const pixels = imageData.data;

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReduced = Boolean(motionMq?.matches);

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(240, Math.floor(rect.width > 0 ? rect.width : container.clientWidth || 640));
      const h = Math.max(200, Math.floor(rect.height > 0 ? rect.height : container.clientHeight || 320));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.floor(w * dpr);
      const ph = Math.floor(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      simRef.current.width = w;
      simRef.current.height = h;
    };

    const stepPde = (steps: number) => {
      const st = simRef.current;
      const params = PRESET_PARAMS[propsRef.current.preset] ?? PRESET_PARAMS.coral;
      const f = params.feed;
      const k = params.kill;

      for (let s = 0; s < steps; s += 1) {
        const { u0, v0, u1, v1 } = st;
        for (let y = 0; y < GRID_H; y += 1) {
          const ym = y === 0 ? GRID_H - 1 : y - 1;
          const yp = y === GRID_H - 1 ? 0 : y + 1;
          const row = y * GRID_W;
          const rowM = ym * GRID_W;
          const rowP = yp * GRID_W;

          for (let x = 0; x < GRID_W; x += 1) {
            const xm = x === 0 ? GRID_W - 1 : x - 1;
            const xp = x === GRID_W - 1 ? 0 : x + 1;
            const idx = row + x;

            const a = u0[idx];
            const b = v0[idx];

            const lapA =
              -a +
              (u0[row + xm] + u0[row + xp] + u0[rowM + x] + u0[rowP + x]) * 0.2 +
              (u0[rowM + xm] + u0[rowM + xp] + u0[rowP + xm] + u0[rowP + xp]) * 0.05;

            const lapB =
              -b +
              (v0[row + xm] + v0[row + xp] + v0[rowM + x] + v0[rowP + x]) * 0.2 +
              (v0[rowM + xm] + v0[rowM + xp] + v0[rowP + xm] + v0[rowP + xp]) * 0.05;

            const abb = a * b * b;
            u1[idx] = clamp(a + (DU * lapA - abb + f * (1 - a)), 0, 1);
            v1[idx] = clamp(b + (DV * lapB + abb - (k + f) * b), 0, 1);
          }
        }

        // Swap double buffers
        st.u0 = u1;
        st.v0 = v1;
        st.u1 = u0;
        st.v1 = v0;
      }

      st.stepsTotal += steps;
    };

    const renderField = () => {
      const st = simRef.current;
      const [ar, ag, ab] = parseHexRgb(propsRef.current.accentColor);
      const { u0, v0 } = st;

      for (let i = 0; i < CELL_COUNT; i += 1) {
        const b = v0[i];
        const a = u0[i];
        // Emphasize active chemical interface boundary
        const val = clamp(b * 2.25 + (1 - a) * 0.35, 0, 1);
        const p = i * 4;

        if (val < 0.35) {
          const t = val / 0.35;
          pixels[p] = Math.round(10 + t * (22 - 10));
          pixels[p + 1] = Math.round(11 + t * (26 - 11));
          pixels[p + 2] = Math.round(14 + t * (40 - 14));
        } else if (val < 0.78) {
          const t = (val - 0.35) / 0.43;
          pixels[p] = Math.round(22 + t * (ar - 22));
          pixels[p + 1] = Math.round(26 + t * (ag - 26));
          pixels[p + 2] = Math.round(40 + t * (ab - 40));
        } else {
          const t = (val - 0.78) / 0.22;
          pixels[p] = Math.round(ar + t * (236 - ar));
          pixels[p + 1] = Math.round(ag + t * (238 - ag));
          pixels[p + 2] = Math.round(ab + t * (242 - ab));
        }
        pixels[p + 3] = 255;
      }

      offCtx.putImageData(imageData, 0, 0);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(offCanvas, 0, 0, st.width, st.height);

      if (telemetryRef.current) {
        const params = PRESET_PARAMS[propsRef.current.preset] ?? PRESET_PARAMS.coral;
        telemetryRef.current.textContent = `f=${params.feed.toFixed(4)} k=${params.kill.toFixed(4)} · Step ${st.stepsTotal}`;
      }
    };

    const reseed = (prewarmSteps: number) => {
      const st = simRef.current;
      st.u0.fill(1);
      st.v0.fill(0);
      st.u1.fill(1);
      st.v1.fill(0);
      st.stepsTotal = 0;
      st.seedCounter += 1;
      const rand = createRng(1337 + st.seedCounter * 97);

      // Balanced geometric seed cluster + asymmetric satellites
      injectReagent(st.u0, st.v0, GRID_W * 0.5, GRID_H * 0.5, 7, rand);
      for (let i = 0; i < 6; i += 1) {
        const ang = (i / 6) * Math.PI * 2 + 0.4;
        const rx = GRID_W * 0.5 + Math.cos(ang) * 26 + (rand() - 0.5) * 6;
        const ry = GRID_H * 0.5 + Math.sin(ang) * 18 + (rand() - 0.5) * 6;
        injectReagent(st.u0, st.v0, rx, ry, 4.5, rand);
      }

      if (prewarmSteps > 0) {
        stepPde(prewarmSteps);
      }
      renderField();
    };

    const clearField = () => {
      const st = simRef.current;
      st.u0.fill(1);
      st.v0.fill(0);
      st.u1.fill(1);
      st.v1.fill(0);
      st.stepsTotal = 0;
      renderField();
    };

    actionsRef.current = { reseed, clear: clearField, render: renderField };

    syncSize();
    reseed(240);

    const tick = () => {
      rafId = 0;
      if (document.hidden || isReduced) return;
      stepPde(propsRef.current.simSpeed);
      renderField();
      if (!document.hidden && !isReduced) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (isReduced || document.hidden || rafId) return;
      rafId = requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        renderField();
        startLoop();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReduced = e.matches;
      if (isReduced && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      renderField();
      startLoop();
    };

    const ro = new ResizeObserver(() => {
      syncSize();
      renderField();
    });
    ro.observe(container);

    const paintAtPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const gx = ((e.clientX - rect.left) / rect.width) * GRID_W;
      const gy = ((e.clientY - rect.top) / rect.height) * GRID_H;
      if (!Number.isFinite(gx) || !Number.isFinite(gy)) return;
      const st = simRef.current;
      const rand = createRng(Math.round(gx * 31 + gy * 17 + st.stepsTotal + 1));
      injectReagent(st.u0, st.v0, gx, gy, propsRef.current.brushRadius, rand);
      if (isReduced) {
        stepPde(4);
      }
      renderField();
    };

    const onPointerDown = (e: PointerEvent) => {
      simRef.current.painting = true;
      paintAtPointer(e);
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture error
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!simRef.current.painting) return;
      paintAtPointer(e);
    };

    const onPointerUp = (e: PointerEvent) => {
      simRef.current.painting = false;
      try {
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore capture release error
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionMq?.addEventListener('change', onMotionChange);

    startLoop();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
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
          <Droplets className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.7} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Gray-Scott Morphogenesis
          </span>
        </div>
        <span
          ref={telemetryRef}
          className="font-mono text-[11px] tabular-nums text-[#9499A6]"
        >
          160x104 Chemical Grid
        </span>
      </div>

      <div
        ref={containerRef}
        className="relative h-[280px] sm:h-[320px] w-full select-none overflow-hidden bg-[#0A0B0E]"
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full cursor-crosshair touch-none"
          aria-label="Interactive Gray-Scott reaction diffusion simulation pad"
        />
        <div className="pointer-events-none absolute right-3 bottom-2.5 font-mono text-[10px] text-[#636875]">
          Drag across substrate to seed reagent V
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1">
          {PRESET_LIST.map((p) => {
            const active = localPreset === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setLocalPreset(p)}
                className="rounded-md border px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer"
                style={{
                  borderColor: active ? accentColor : '#2A2F40',
                  backgroundColor: active ? `${accentColor}22` : '#161922',
                  color: active ? '#ECEEF2' : '#9499A6',
                }}
              >
                {PRESET_PARAMS[p].label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => actionsRef.current?.reseed(240)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" strokeWidth={1.6} />
            <span>Reseed</span>
          </button>

          <button
            type="button"
            onClick={() => actionsRef.current?.clear()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <Trash2 className="h-3 w-3" strokeWidth={1.6} />
            <span>Clear</span>
          </button>
        </div>
      </div>
    </div>
  );
};
