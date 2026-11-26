import React, { useEffect, useRef, useState } from 'react';
import { Flame, RotateCcw, Thermometer } from 'lucide-react';

export type ThermalPalette = 'ironbow' | 'cobalt' | 'mono';

export interface ThermalHeatmapMatrixProps {
  /** Color lookup table mapping sensor temperature to pseudocolor */
  palette?: ThermalPalette;
  /** Thermal dissipation rate toward ambient baseline (0.10 to 0.85) */
  coolingRate?: number;
  /** Ambient baseline sensor temperature in Celsius (16 to 30) */
  ambientTempC?: number;
  /** Displays subtle sensor matrix crosshair grid and isotherm tags */
  showContours?: boolean;
  /** Incrementing key to reset matrix with fresh baseline thermal signature */
  replayKey?: number;
  /** Optional utility classes applied to the outer sensor bezel */
  className?: string;
}

interface ThermalStats {
  spotC: number;
  minC: number;
  maxC: number;
  spotX: number;
  spotY: number;
  hasPointer: boolean;
}

const GRID_COLS = 36;
const GRID_ROWS = 22;
const UPSAMPLE_W = 144;
const UPSAMPLE_H = 88;
const MAX_SCALE_C = 82;

type RgbStop = [number, number, number, number]; // [t 0..1, r, g, b]

const PALETTE_STOPS: Record<ThermalPalette, RgbStop[]> = {
  ironbow: [
    [0.0, 9, 11, 18],
    [0.2, 46, 17, 94],
    [0.42, 152, 24, 92],
    [0.65, 232, 96, 26],
    [0.85, 250, 204, 21],
    [1.0, 255, 248, 220],
  ],
  cobalt: [
    [0.0, 7, 10, 16],
    [0.24, 17, 36, 82],
    [0.5, 37, 99, 235],
    [0.75, 56, 189, 248],
    [0.9, 186, 230, 253],
    [1.0, 248, 250, 252],
  ],
  mono: [
    [0.0, 8, 9, 13],
    [0.25, 39, 43, 56],
    [0.52, 99, 104, 117],
    [0.78, 168, 174, 186],
    [1.0, 244, 246, 250],
  ],
};

function buildPaletteLut(palette: ThermalPalette): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256 * 3);
  const stops = PALETTE_STOPS[palette];
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let lo = stops[0];
    let hi = stops[stops.length - 1];
    for (let s = 0; s < stops.length - 1; s++) {
      if (t >= stops[s][0] && t <= stops[s + 1][0]) {
        lo = stops[s];
        hi = stops[s + 1];
        break;
      }
    }
    const span = Math.max(1e-5, hi[0] - lo[0]);
    const f = (t - lo[0]) / span;
    lut[i * 3] = Math.round(lo[1] + (hi[1] - lo[1]) * f);
    lut[i * 3 + 1] = Math.round(lo[2] + (hi[2] - lo[2]) * f);
    lut[i * 3 + 2] = Math.round(lo[3] + (hi[3] - lo[3]) * f);
  }
  return lut;
}

const PALETTE_LUTS: Record<ThermalPalette, Uint8ClampedArray> = {
  ironbow: buildPaletteLut('ironbow'),
  cobalt: buildPaletteLut('cobalt'),
  mono: buildPaletteLut('mono'),
};

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function seedThermalField(grid: Float32Array, ambientC: number, withSignature: boolean): void {
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const idx = r * GRID_COLS + c;
      let temp = ambientC + Math.sin(c * 0.4 + r * 0.3) * 0.4;
      if (withSignature) {
        const d1 = ((c - 12) / 4.2) ** 2 + ((r - 9) / 3.4) ** 2;
        const d2 = ((c - 24) / 5.4) ** 2 + ((r - 13) / 4.1) ** 2;
        const d3 = ((c - 18) / 6.5) ** 2 + ((r - 11) / 3.0) ** 2;
        temp += 46 * Math.exp(-d1) + 32 * Math.exp(-d2) + 18 * Math.exp(-d3);
      }
      grid[idx] = clamp(temp, ambientC - 2, MAX_SCALE_C);
    }
  }
}

function injectHeat(
  grid: Float32Array,
  u: number,
  v: number,
  targetTempC: number,
  radiusCells: number,
  strength: number,
): void {
  const gx = clamp(u, 0, 1) * (GRID_COLS - 1);
  const gy = clamp(v, 0, 1) * (GRID_ROWS - 1);
  const r2 = radiusCells * radiusCells;
  const cMin = Math.max(0, Math.floor(gx - radiusCells * 2));
  const cMax = Math.min(GRID_COLS - 1, Math.ceil(gx + radiusCells * 2));
  const rMin = Math.max(0, Math.floor(gy - radiusCells * 2));
  const rMax = Math.min(GRID_ROWS - 1, Math.ceil(gy + radiusCells * 2));

  for (let r = rMin; r <= rMax; r++) {
    for (let c = cMin; c <= cMax; c++) {
      const dist2 = (c - gx) ** 2 + (r - gy) ** 2;
      const w = Math.exp(-dist2 / r2) * strength;
      const idx = r * GRID_COLS + c;
      if (targetTempC > grid[idx]) {
        grid[idx] = grid[idx] + (targetTempC - grid[idx]) * clamp(w, 0, 1);
      }
    }
  }
}

function sampleBilinearTemp(grid: Float32Array, u: number, v: number): number {
  const fx = clamp(u, 0, 1) * (GRID_COLS - 1);
  const fy = clamp(v, 0, 1) * (GRID_ROWS - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(GRID_COLS - 1, x0 + 1);
  const y1 = Math.min(GRID_ROWS - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;

  const t00 = grid[y0 * GRID_COLS + x0];
  const t10 = grid[y0 * GRID_COLS + x1];
  const t01 = grid[y1 * GRID_COLS + x0];
  const t11 = grid[y1 * GRID_COLS + x1];

  const top = t00 + (t10 - t00) * tx;
  const bot = t01 + (t11 - t01) * tx;
  return top + (bot - top) * ty;
}

export const ThermalHeatmapMatrix: React.FC<ThermalHeatmapMatrixProps> = ({
  palette = 'ironbow',
  coolingRate = 0.35,
  ambientTempC = 22,
  showContours = true,
  replayKey = 0,
  className = '',
}) => {
  const safeAmbient = clamp(ambientTempC, 16, 30);
  const safeCooling = clamp(coolingRate, 0.1, 0.85);

  const [activePalette, setActivePalette] = useState<ThermalPalette>(palette);
  const [stats, setStats] = useState<ThermalStats>({
    spotC: 58.4,
    minC: safeAmbient,
    maxC: 66.2,
    spotX: 0.34,
    spotY: 0.42,
    hasPointer: false,
  });

  useEffect(() => {
    setActivePalette(palette);
  }, [palette]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gridRef = useRef<Float32Array>(new Float32Array(GRID_COLS * GRID_ROWS));
  const scratchRef = useRef<Float32Array>(new Float32Array(GRID_COLS * GRID_ROWS));
  const pointerRef = useRef<{
    u: number;
    v: number;
    inside: boolean;
    pressed: boolean;
  }>({ u: 0.34, v: 0.42, inside: false, pressed: false });
  const lastUiSyncRef = useRef<number>(0);

  const configRef = useRef<{
    palette: ThermalPalette;
    coolingRate: number;
    ambientC: number;
    showContours: boolean;
  }>({
    palette: activePalette,
    coolingRate: safeCooling,
    ambientC: safeAmbient,
    showContours,
  });

  useEffect(() => {
    configRef.current = {
      palette: activePalette,
      coolingRate: safeCooling,
      ambientC: safeAmbient,
      showContours,
    };
  }, [activePalette, safeCooling, safeAmbient, showContours]);

  useEffect(() => {
    seedThermalField(gridRef.current, safeAmbient, true);
  }, [replayKey, safeAmbient]);

  const handleAmbientReset = () => {
    seedThermalField(gridRef.current, safeAmbient, false);
    setStats((prev) => ({
      ...prev,
      spotC: safeAmbient,
      minC: safeAmbient,
      maxC: safeAmbient + 0.4,
    }));
  };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    const offscreen = document.createElement('canvas');
    offscreen.width = UPSAMPLE_W;
    offscreen.height = UPSAMPLE_H;
    const offCtx = offscreen.getContext('2d');
    if (!offCtx) return undefined;
    const imageData = offCtx.createImageData(UPSAMPLE_W, UPSAMPLE_H);

    let width = Math.max(1, container.clientWidth || 560);
    let height = Math.max(1, container.clientHeight || 280);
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

    const reducedMotionMq =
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

    const renderFrame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const cfg = configRef.current;
      const reduced = Boolean(reducedMotionMq?.matches);
      const grid = gridRef.current;
      const scratch = scratchRef.current;

      // Diffuse & cool thermal field exponentially toward ambientTempC
      if (!reduced) {
        const diffRate = Math.min(0.22, dt * 4.2);
        const coolAlpha = clamp(cfg.coolingRate * dt * 1.45, 0, 0.25);

        for (let r = 0; r < GRID_ROWS; r++) {
          for (let c = 0; c < GRID_COLS; c++) {
            const idx = r * GRID_COLS + c;
            const center = grid[idx];
            const left = grid[r * GRID_COLS + Math.max(0, c - 1)];
            const right = grid[r * GRID_COLS + Math.min(GRID_COLS - 1, c + 1)];
            const up = grid[Math.max(0, r - 1) * GRID_COLS + c];
            const down = grid[Math.min(GRID_ROWS - 1, r + 1) * GRID_COLS + c];
            const avgNeighbors = (left + right + up + down) * 0.25;
            const diffused = center + (avgNeighbors - center) * diffRate;
            scratch[idx] = diffused + (cfg.ambientC - diffused) * coolAlpha;
          }
        }
        grid.set(scratch);

        if (pointerRef.current.inside) {
          injectHeat(
            grid,
            pointerRef.current.u,
            pointerRef.current.v,
            pointerRef.current.pressed ? 81 : 70,
            pointerRef.current.pressed ? 2.8 : 2.1,
            pointerRef.current.pressed ? 0.55 : 0.34,
          );
        }
      }

      // Compute min/max & fill bilinear upscaled offscreen ImageData
      let minC = MAX_SCALE_C;
      let maxC = cfg.ambientC;
      let hotC = 0;
      let hotR = 0;
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const val = grid[r * GRID_COLS + c];
          if (val < minC) minC = val;
          if (val > maxC) {
            maxC = val;
            hotC = c;
            hotR = r;
          }
        }
      }

      const lut = PALETTE_LUTS[cfg.palette];
      const pixels = imageData.data;
      const rangeSpan = Math.max(20, MAX_SCALE_C - (cfg.ambientC - 2));

      for (let py = 0; py < UPSAMPLE_H; py++) {
        const gy = (py / (UPSAMPLE_H - 1)) * (GRID_ROWS - 1);
        const y0 = Math.floor(gy);
        const y1 = Math.min(GRID_ROWS - 1, y0 + 1);
        const ty = gy - y0;

        for (let px = 0; px < UPSAMPLE_W; px++) {
          const gx = (px / (UPSAMPLE_W - 1)) * (GRID_COLS - 1);
          const x0 = Math.floor(gx);
          const x1 = Math.min(GRID_COLS - 1, x0 + 1);
          const tx = gx - x0;

          const t00 = grid[y0 * GRID_COLS + x0];
          const t10 = grid[y0 * GRID_COLS + x1];
          const t01 = grid[y1 * GRID_COLS + x0];
          const t11 = grid[y1 * GRID_COLS + x1];
          const temp =
            t00 + (t10 - t00) * tx + (t01 + (t11 - t01) * tx - (t00 + (t10 - t00) * tx)) * ty;

          const norm = clamp((temp - (cfg.ambientC - 2)) / rangeSpan, 0, 1);
          const lutIdx = Math.round(norm * 255) * 3;
          const pIdx = (py * UPSAMPLE_W + px) * 4;
          pixels[pIdx] = lut[lutIdx];
          pixels[pIdx + 1] = lut[lutIdx + 1];
          pixels[pIdx + 2] = lut[lutIdx + 2];
          pixels[pIdx + 3] = 255;
        }
      }

      offCtx.putImageData(imageData, 0, 0);

      // Blit smooth bilinear heatmap
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(offscreen, 0, 0, width, height);

      // Optional subtle sensor matrix grid + isotherm calibration lines
      if (cfg.showContours) {
        ctx.strokeStyle = 'rgba(236, 238, 242, 0.06)';
        ctx.lineWidth = 1;
        const stepX = width / 12;
        const stepY = height / 8;
        for (let x = stepX; x < width; x += stepX) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }
        for (let y = stepY; y < height; y += stepY) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
      }

      // Crosshair position (pointer if inside, otherwise peak hotspot)
      const spotU = pointerRef.current.inside
        ? pointerRef.current.u
        : hotC / (GRID_COLS - 1);
      const spotV = pointerRef.current.inside
        ? pointerRef.current.v
        : hotR / (GRID_ROWS - 1);
      const spotTempC = sampleBilinearTemp(grid, spotU, spotV);

      const cx = spotU * width;
      const cy = spotV * height;

      // Precision crosshair lines
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(236, 238, 242, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, height);
      ctx.moveTo(0, cy);
      ctx.lineTo(width, cy);
      ctx.stroke();
      ctx.restore();

      // Target reticle circle
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.strokeStyle = '#ECEEF2';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 2, 0, Math.PI * 2);
      ctx.fillStyle = '#ECEEF2';
      ctx.fill();

      // Spot °C floating callout pill clamped inside viewport
      const labelText = `${spotTempC.toFixed(1)} °C`;
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      const pillW = 68;
      const pillH = 20;
      const pillX = clamp(cx + 12, 8, width - pillW - 8);
      const pillY = clamp(cy - 26, 8, height - pillH - 8);

      ctx.fillStyle = 'rgba(10, 11, 14, 0.86)';
      ctx.strokeStyle = 'rgba(236, 238, 242, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ECEEF2';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText, pillX + pillW * 0.5, pillY + pillH * 0.5 + 0.5);

      // Throttled stats sync
      if (now - lastUiSyncRef.current > 85) {
        lastUiSyncRef.current = now;
        setStats({
          spotC: Math.round(spotTempC * 10) / 10,
          minC: Math.round(minC * 10) / 10,
          maxC: Math.round(maxC * 10) / 10,
          spotX: spotU,
          spotY: spotV,
          hasPointer: pointerRef.current.inside,
        });
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const updatePointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerRef.current.u = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    pointerRef.current.v = clamp((e.clientY - rect.top) / rect.height, 0, 1);
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointerRef.current.inside = true;
    updatePointerPos(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointerRef.current.inside = true;
    updatePointerPos(e);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointerRef.current.pressed = true;
    pointerRef.current.inside = true;
    updatePointerPos(e);
  };

  const handlePointerUp = () => {
    pointerRef.current.pressed = false;
  };

  const handlePointerLeave = () => {
    pointerRef.current.inside = false;
    pointerRef.current.pressed = false;
  };

  const legendStops = PALETTE_STOPS[activePalette]
    .map((s) => `rgb(${s[1]}, ${s[2]}, ${s[3]}) ${Math.round(s[0] * 100)}%`)
    .join(', ');

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Thermal Sensor Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Thermometer className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]" strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            LWIR Thermal Matrix // 36x22 Array
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
          <span className="text-[#9499A6]">
            SPOT <strong className="font-semibold text-[#ECEEF2]">{stats.spotC.toFixed(1)} °C</strong>
          </span>
          <span className="text-[#636875]">MIN {stats.minC.toFixed(1)}°</span>
          <span className="text-[#F59E0B]">MAX {stats.maxC.toFixed(1)}°</span>
        </div>
      </div>

      {/* Thermal Matrix Canvas */}
      <div ref={containerRef} className="relative h-[260px] sm:h-[290px] w-full bg-[#07090D] select-none">
        <canvas
          ref={canvasRef}
          onPointerEnter={handlePointerEnter}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          className="block h-full w-full cursor-crosshair touch-none"
          aria-label="Interactive infrared thermal heatmap matrix"
        />

        {/* Calibration Temperature Legend Bar */}
        <div className="pointer-events-none absolute right-3 bottom-2.5 flex items-center gap-2 rounded border border-[#1E2230] bg-[#0A0B0E]/85 px-2 py-1 font-mono text-[9.5px] tabular-nums text-[#9499A6]">
          <span>{safeAmbient}°C</span>
          <span
            className="h-2 w-20 rounded-sm border border-[#2A2F40]"
            style={{ background: `linear-gradient(90deg, ${legendStops})` }}
          />
          <span>{MAX_SCALE_C}°C</span>
        </div>
      </div>

      {/* Bottom Palette Selector & Ambient Reset Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          {(['ironbow', 'cobalt', 'mono'] as ThermalPalette[]).map((pal) => {
            const active = activePalette === pal;
            return (
              <button
                key={pal}
                type="button"
                onClick={() => setActivePalette(pal)}
                className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[10.5px] uppercase transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3B82F6] bg-[#3B82F6]/20 text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                <Flame className="h-3 w-3" strokeWidth={1.5} />
                <span>{pal}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline font-mono text-[10px] text-[#636875]">
            MOVE CURSOR TO RADIATE TRAIL
          </span>
          <button
            type="button"
            onClick={handleAmbientReset}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#3A4258] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
            <span>Ambient Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
};
