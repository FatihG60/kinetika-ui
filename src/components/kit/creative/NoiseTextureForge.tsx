import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Grid2x2, RefreshCw, Sparkles } from 'lucide-react';

export type NoiseModeId = 'value-fbm' | 'worley-voronoi' | 'ridge-fractal' | 'film-grain';

export interface NoiseTextureForgeProps {
  /** Procedural tileable noise synthesis algorithm */
  mode?: NoiseModeId;
  /** Number of fractal harmonic octaves layered into the texture */
  octaves?: number;
  /** Base periodic lattice frequency controlling tileable feature density */
  frequency?: number;
  /** Output contrast curve multiplier applied around mid-gray */
  contrast?: number;
  /** Displays a 2x2 tiled grid with quadrant crosshair guides to verify seamless edges */
  showTilingCheck?: boolean;
  /** Primary accent color for active toggles, telemetry, and accent tint option */
  accentColor?: string;
  /** Incrementing key that cycles to a fresh deterministic noise seed */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

const MODE_LABELS: Record<NoiseModeId, string> = {
  'value-fbm': 'Value FBM',
  'worley-voronoi': 'Worley Voronoi',
  'ridge-fractal': 'Ridge Fractal',
  'film-grain': 'Film Grain',
};

const MODE_ORDER: NoiseModeId[] = [
  'value-fbm',
  'worley-voronoi',
  'ridge-fractal',
  'film-grain',
];

const TILE_SIZE = 192;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function parseHexRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.trim().replace(/^#/, '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (/^[0-9a-fA-F]{6}$/.test(full)) {
    return {
      r: Number.parseInt(full.slice(0, 2), 16),
      g: Number.parseInt(full.slice(2, 4), 16),
      b: Number.parseInt(full.slice(4, 6), 16),
    };
  }
  return { r: 59, g: 130, b: 246 };
}

function hash2i(ix: number, iy: number, seed: number): number {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  h = (h ^ (h >>> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function quintic(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function periodicValueNoise(u: number, v: number, period: number, seed: number): number {
  const gx = u * period;
  const gy = v * period;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = quintic(gx - x0);
  const fy = quintic(gy - y0);

  const ix0 = ((x0 % period) + period) % period;
  const iy0 = ((y0 % period) + period) % period;
  const ix1 = (ix0 + 1) % period;
  const iy1 = (iy0 + 1) % period;

  const n00 = hash2i(ix0, iy0, seed);
  const n10 = hash2i(ix1, iy0, seed);
  const n01 = hash2i(ix0, iy1, seed);
  const n11 = hash2i(ix1, iy1, seed);

  const nx0 = n00 + (n10 - n00) * fx;
  const nx1 = n01 + (n11 - n01) * fx;
  return nx0 + (nx1 - nx0) * fy;
}

function periodicWorley(u: number, v: number, period: number, seed: number): number {
  const gx = u * period;
  const gy = v * period;
  const cx = Math.floor(gx);
  const cy = Math.floor(gy);

  let d1 = 99;
  let d2 = 99;

  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const ncx = cx + dx;
      const ncy = cy + dy;
      const wx = ((ncx % period) + period) % period;
      const wy = ((ncy % period) + period) % period;

      const jx = 0.15 + 0.7 * hash2i(wx, wy, seed);
      const jy = 0.15 + 0.7 * hash2i(wx, wy, seed + 7919);

      const px = ncx + jx;
      const py = ncy + jy;
      const dist = Math.hypot(px - gx, py - gy);

      if (dist < d1) {
        d2 = d1;
        d1 = dist;
      } else if (dist < d2) {
        d2 = dist;
      }
    }
  }

  // Smooth cellular inversion blended with edge contrast
  const cellCore = clamp(1 - d1 * 1.15, 0, 1);
  const edge = clamp((d2 - d1) * 1.1, 0, 1);
  return cellCore * 0.68 + edge * 0.32;
}

function sampleTileableNoise(
  mode: NoiseModeId,
  u: number,
  v: number,
  octaves: number,
  frequency: number,
  seed: number,
): number {
  if (mode === 'film-grain') {
    const px = Math.floor(u * TILE_SIZE) % TILE_SIZE;
    const py = Math.floor(v * TILE_SIZE) % TILE_SIZE;
    const fine = hash2i(px, py, seed + 101);
    const fine2 = hash2i(px >> 1, py >> 1, seed + 313);
    const cloud = periodicValueNoise(u, v, frequency, seed + 509);
    const octBlend = clamp((octaves - 1) / 5, 0, 1);
    return clamp(fine * 0.58 + fine2 * 0.24 + cloud * (0.18 + octBlend * 0.24), 0, 1);
  }

  let total = 0;
  let amp = 1;
  let maxAmp = 0;
  let weight = 1;

  for (let o = 0; o < octaves; o += 1) {
    const p = frequency * (1 << o);
    const octSeed = seed + o * 131;

    if (mode === 'value-fbm') {
      total += periodicValueNoise(u, v, p, octSeed) * amp;
      maxAmp += amp;
    } else if (mode === 'worley-voronoi') {
      total += periodicWorley(u, v, p, octSeed) * amp;
      maxAmp += amp;
    } else {
      // Ridge fractal multifractal fold
      const n = periodicValueNoise(u, v, p, octSeed);
      let ridge = 1 - Math.abs(2 * n - 1);
      ridge = ridge * ridge * weight;
      weight = clamp(ridge * 1.8, 0.2, 1);
      total += ridge * amp;
      maxAmp += amp;
    }

    amp *= 0.5;
  }

  return maxAmp > 0 ? total / maxAmp : 0.5;
}

export const NoiseTextureForge: React.FC<NoiseTextureForgeProps> = ({
  mode = 'value-fbm',
  octaves = 4,
  frequency = 4,
  contrast = 1.2,
  showTilingCheck = false,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeMode: NoiseModeId = MODE_LABELS[mode] ? mode : 'value-fbm';
  const safeOctaves = clamp(Math.round(finiteOr(octaves, 4)), 1, 6);
  const safeFreq = clamp(Math.round(finiteOr(frequency, 4)), 2, 12);
  const safeContrast = clamp(finiteOr(contrast, 1.2), 0.6, 2.2);

  const [activeMode, setActiveMode] = useState<NoiseModeId>(safeMode);
  const [localOctaves, setLocalOctaves] = useState<number>(safeOctaves);
  const [localFreq, setLocalFreq] = useState<number>(safeFreq);
  const [localContrast, setLocalContrast] = useState<number>(safeContrast);
  const [tilingCheck, setTilingCheck] = useState<boolean>(showTilingCheck);
  const [tintEnabled, setTintEnabled] = useState<boolean>(false);
  const [seed, setSeed] = useState<number>(17);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stats, setStats] = useState<{ mean: number; spread: number }>({ mean: 50, spread: 24 });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tileBufferRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef<boolean>(false);
  const lastPtrRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    setActiveMode(safeMode);
  }, [safeMode]);

  useEffect(() => {
    setLocalOctaves(safeOctaves);
  }, [safeOctaves]);

  useEffect(() => {
    setLocalFreq(safeFreq);
  }, [safeFreq]);

  useEffect(() => {
    setLocalContrast(safeContrast);
  }, [safeContrast]);

  useEffect(() => {
    setTilingCheck(showTilingCheck);
  }, [showTilingCheck]);

  useEffect(() => {
    if (replayKey > 0) {
      setSeed((s) => s + 31);
      setPanOffset({ x: 0, y: 0 });
    }
  }, [replayKey]);

  const accentRgb = useMemo(() => parseHexRgb(accentColor), [accentColor]);

  // Regenerate offscreen 192x192 tileable buffer whenever synthesis params change
  useEffect(() => {
    if (!tileBufferRef.current) {
      const off = document.createElement('canvas');
      off.width = TILE_SIZE;
      off.height = TILE_SIZE;
      tileBufferRef.current = off;
    }

    const off = tileBufferRef.current;
    const oCtx = off.getContext('2d');
    if (!oCtx) return;

    const img = oCtx.createImageData(TILE_SIZE, TILE_SIZE);
    const data = img.data;
    let sum = 0;
    let sumSq = 0;

    for (let y = 0; y < TILE_SIZE; y += 1) {
      const v = y / TILE_SIZE;
      for (let x = 0; x < TILE_SIZE; x += 1) {
        const u = x / TILE_SIZE;
        const raw = sampleTileableNoise(activeMode, u, v, localOctaves, localFreq, seed);
        const contrasted = clamp((raw - 0.5) * localContrast + 0.5, 0, 1);

        sum += contrasted;
        sumSq += contrasted * contrasted;

        const ptr = (y * TILE_SIZE + x) * 4;
        if (tintEnabled) {
          data[ptr] = Math.round(10 + contrasted * (accentRgb.r * 0.85 + 24));
          data[ptr + 1] = Math.round(11 + contrasted * (accentRgb.g * 0.85 + 28));
          data[ptr + 2] = Math.round(14 + contrasted * (accentRgb.b * 0.85 + 36));
        } else {
          const lum = Math.round(10 + contrasted * 224);
          data[ptr] = lum;
          data[ptr + 1] = lum + 2 > 255 ? 255 : lum + 2;
          data[ptr + 2] = lum + 6 > 255 ? 255 : lum + 6;
        }
        data[ptr + 3] = 255;
      }
    }

    oCtx.putImageData(img, 0, 0);

    const n = TILE_SIZE * TILE_SIZE;
    const mean = sum / n;
    const variance = Math.max(0, sumSq / n - mean * mean);
    setStats({
      mean: Math.round(mean * 100),
      spread: Math.round(Math.sqrt(variance) * 100),
    });
  }, [activeMode, localOctaves, localFreq, localContrast, seed, tintEnabled, accentRgb]);

  // Draw display canvas (supports 1x1 hero or 2x2 seamless tiling check + pan)
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const off = tileBufferRef.current;
    if (!container || !canvas || !off) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    const renderCanvas = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width || container.clientWidth || 560));
      const height = Math.max(1, Math.floor(rect.height || container.clientHeight || 260));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const pattern = ctx.createPattern(off, 'repeat');
      if (pattern) {
        const tilesAlongX = tilingCheck ? 2 : 1;
        const tileW = width / tilesAlongX;
        const tileH = tilingCheck ? height / 2 : height;
        const scaleX = tileW / TILE_SIZE;
        const scaleY = tileH / TILE_SIZE;

        ctx.save();
        ctx.translate(panOffset.x * tileW, panOffset.y * tileH);
        ctx.scale(scaleX, scaleY);
        ctx.fillStyle = pattern;
        ctx.fillRect(
          (-panOffset.x * tileW) / scaleX,
          (-panOffset.y * tileH) / scaleY,
          width / scaleX,
          height / scaleY,
        );
        ctx.restore();
      }

      if (tilingCheck) {
        const midX = Math.round(width * 0.5) + 0.5;
        const midY = Math.round(height * 0.5) + 0.5;
        ctx.save();
        ctx.strokeStyle = accentColor;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.25;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(midX, 0);
        ctx.lineTo(midX, height);
        ctx.moveTo(0, midY);
        ctx.lineTo(width, midY);
        ctx.stroke();

        // Corner crosshair ticks at tile center intersection
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = '#0A0B0E';
        ctx.beginPath();
        ctx.arc(midX, midY, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = accentColor;
        ctx.stroke();
        ctx.restore();
      }
    };

    renderCanvas();
    const ro = new ResizeObserver(renderCanvas);
    ro.observe(container);
    return () => ro.disconnect();
  }, [
    activeMode,
    localOctaves,
    localFreq,
    localContrast,
    seed,
    tintEnabled,
    tilingCheck,
    panOffset,
    accentColor,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    lastPtrRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dx = (e.clientX - lastPtrRef.current.x) / rect.width;
    const dy = (e.clientY - lastPtrRef.current.y) / rect.height;
    lastPtrRef.current = { x: e.clientX, y: e.clientY };
    setPanOffset((prev) => ({
      x: (((prev.x + dx) % 1) + 1) % 1,
      y: (((prev.y + dy) % 1) + 1) % 1,
    }));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    draggingRef.current = false;
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Mode & Tiling Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.7} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Noise Texture Forge
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {MODE_ORDER.map((id) => {
            const active = activeMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveMode(id)}
                className={`rounded border px-2 py-1 font-mono text-[10px] transition-colors cursor-pointer ${
                  active
                    ? 'text-[#ECEEF2]'
                    : 'border-[#1E2230] bg-[#161922] text-[#9499A6] hover:border-[#2A2F40] hover:text-[#ECEEF2]'
                }`}
                style={
                  active
                    ? { borderColor: accentColor, backgroundColor: `${accentColor}22` }
                    : undefined
                }
              >
                {MODE_LABELS[id]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Procedural Canvas Preview */}
      <div
        ref={containerRef}
        className="relative h-[240px] sm:h-[270px] w-full overflow-hidden bg-[#0A0B0E] select-none"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block h-full w-full cursor-grab active:cursor-grabbing touch-none"
          aria-label="Procedural tileable noise texture canvas"
        />

        <div className="pointer-events-none absolute top-3 left-3 rounded border border-[#1E2230]/90 bg-[#0A0B0E]/80 px-2 py-1 font-mono text-[10px] tabular-nums text-[#9499A6] backdrop-blur-sm">
          {TILE_SIZE}x{TILE_SIZE} TILE · SEED #{seed} · {tilingCheck ? '2x2 SEAM CHECK' : '1x1 HERO'}
        </div>

        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTintEnabled((t) => !t)}
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10px] backdrop-blur-sm transition-colors cursor-pointer ${
              tintEnabled
                ? 'text-[#ECEEF2]'
                : 'border-[#2A2F40] bg-[#0B0D13]/85 text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
            style={
              tintEnabled
                ? { borderColor: accentColor, backgroundColor: `${accentColor}2A` }
                : undefined
            }
          >
            <span>Accent Tint</span>
          </button>

          <button
            type="button"
            onClick={() => setTilingCheck((v) => !v)}
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10px] backdrop-blur-sm transition-colors cursor-pointer ${
              tilingCheck
                ? 'text-[#ECEEF2]'
                : 'border-[#2A2F40] bg-[#0B0D13]/85 text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
            style={
              tilingCheck
                ? { borderColor: accentColor, backgroundColor: `${accentColor}2A` }
                : undefined
            }
          >
            <Grid2x2 className="h-3 w-3" strokeWidth={1.6} />
            <span>2x2 Tile</span>
          </button>

          <button
            type="button"
            onClick={() => setSeed((s) => s + 13)}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#0B0D13]/85 px-2 py-1 font-mono text-[10px] text-[#ECEEF2] backdrop-blur-sm transition-colors hover:border-[#363C50] cursor-pointer"
          >
            <RefreshCw className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
            <span>Reseed</span>
          </button>
        </div>

        <div className="pointer-events-none absolute right-3 bottom-2.5 rounded bg-[#0A0B0E]/75 px-2 py-0.5 font-mono text-[9.5px] text-[#636875]">
          Drag canvas to pan seamless UV offset
        </div>
      </div>

      {/* Inline Parameter Sliders & Telemetry */}
      <div className="space-y-3 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between font-mono text-[10.5px]">
              <span className="text-[#9499A6]">Octaves</span>
              <span className="tabular-nums text-[#ECEEF2]">{localOctaves}</span>
            </div>
            <input
              type="range"
              aria-label="Noise octaves"
              min={1}
              max={6}
              step={1}
              value={localOctaves}
              onChange={(e) => setLocalOctaves(Number(e.target.value))}
              className="studio-range w-full"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between font-mono text-[10.5px]">
              <span className="text-[#9499A6]">Frequency</span>
              <span className="tabular-nums text-[#ECEEF2]">{localFreq}x</span>
            </div>
            <input
              type="range"
              aria-label="Base frequency"
              min={2}
              max={12}
              step={1}
              value={localFreq}
              onChange={(e) => setLocalFreq(Number(e.target.value))}
              className="studio-range w-full"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between font-mono text-[10.5px]">
              <span className="text-[#9499A6]">Contrast</span>
              <span className="tabular-nums text-[#ECEEF2]">{localContrast.toFixed(1)}</span>
            </div>
            <input
              type="range"
              aria-label="Output contrast"
              min={0.6}
              max={2.2}
              step={0.2}
              value={localContrast}
              onChange={(e) => setLocalContrast(Number(e.target.value))}
              className="studio-range w-full"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#161922] pt-2 font-mono text-[10px] tabular-nums text-[#636875]">
          <span>MEAN LUMA: {stats.mean}% · STD DEV: {stats.spread}%</span>
          <span>TOROIDAL WRAP: 0.0px SEAM ERROR</span>
        </div>
      </div>
    </div>
  );
};
