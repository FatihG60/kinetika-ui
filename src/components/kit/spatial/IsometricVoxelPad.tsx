import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Box, RotateCcw } from 'lucide-react';

export type VoxelPreset = 'pyramid' | 'wave' | 'monolith';

export interface IsometricVoxelPadProps {
  /** Initial 6x6 architectural height-field sculpture preset */
  preset?: VoxelPreset;
  /** Maximum stack height in isometric voxel blocks (3 to 7) */
  maxHeight?: number;
  /** Pixel spacing between isometric tile columns (0 to 6) */
  tileGap?: number;
  /** Toggle base isometric grid coordinate pad outlines */
  showGrid?: boolean;
  /** Primary cobalt/accent tint driving elevation shading */
  accentColor?: string;
  /** Incrementing key to restore the active sculpture preset */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

const GRID_SIZE = 6;
const CELL_COUNT = GRID_SIZE * GRID_SIZE;
const SVG_W = 560;
const SVG_H = 330;

const PRESETS: Array<{ id: VoxelPreset; label: string }> = [
  { id: 'pyramid', label: 'Pyramid' },
  { id: 'wave', label: 'Wave' },
  { id: 'monolith', label: 'Monolith' },
];

const MONOLITH_TEMPLATE = [
  1, 1, 2, 1, 0, 1,
  1, 4, 5, 2, 1, 1,
  1, 5, 7, 3, 1, 2,
  0, 2, 3, 2, 4, 5,
  1, 1, 2, 3, 6, 4,
  0, 1, 1, 2, 3, 2,
];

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

function lerpRgb(a: HexRgb, b: HexRgb, t: number): HexRgb {
  const clamped = clamp(t, 0, 1);
  return {
    r: Math.round(a.r + (b.r - a.r) * clamped),
    g: Math.round(a.g + (b.g - a.g) * clamped),
    b: Math.round(a.b + (b.b - a.b) * clamped),
  };
}

function mixRgb(a: HexRgb, b: HexRgb, t: number): string {
  const mixed = lerpRgb(a, b, t);
  return `rgb(${mixed.r}, ${mixed.g}, ${mixed.b})`;
}

function buildPresetHeights(preset: VoxelPreset, maxHeight: number): number[] {
  const out: number[] = [];
  for (let r = 0; r < GRID_SIZE; r += 1) {
    for (let c = 0; c < GRID_SIZE; c += 1) {
      if (preset === 'pyramid') {
        const ringDist = Math.min(r, c, GRID_SIZE - 1 - r, GRID_SIZE - 1 - c);
        const h = Math.round((ringDist / 2) * (maxHeight - 1)) + 1;
        out.push(clamp(h, 1, maxHeight));
      } else if (preset === 'wave') {
        const wave = (Math.sin((r + c) * 0.72) + 1) * 0.5;
        const h = Math.round(wave * (maxHeight - 1)) + 1;
        out.push(clamp(h, 1, maxHeight));
      } else {
        const raw = MONOLITH_TEMPLATE[r * GRID_SIZE + c];
        const scaled = Math.round((raw / 7) * maxHeight);
        out.push(clamp(scaled, 0, maxHeight));
      }
    }
  }
  return out;
}

export const IsometricVoxelPad: React.FC<IsometricVoxelPadProps> = ({
  preset = 'pyramid',
  maxHeight = 5,
  tileGap = 2,
  showGrid = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeMaxH = Math.round(clamp(finiteOr(maxHeight, 5), 2, 9));
  const safeGap = clamp(finiteOr(tileGap, 2), 0, 8);

  const [activePreset, setActivePreset] = useState<VoxelPreset>(preset);
  const [toolMode, setToolMode] = useState<'extrude' | 'carve'>('extrude');
  const [targetHeights, setTargetHeights] = useState<number[]>(() =>
    buildPresetHeights(preset, safeMaxH),
  );
  const [animHeights, setAnimHeights] = useState<number[]>(() =>
    buildPresetHeights(preset, safeMaxH),
  );
  const [hoveredCell, setHoveredCell] = useState<number | null>(null);

  const animRef = useRef<number[]>(animHeights);
  animRef.current = animHeights;

  useEffect(() => {
    setActivePreset(preset);
    setTargetHeights(buildPresetHeights(preset, safeMaxH));
  }, [preset, safeMaxH, replayKey]);

  // Smooth spring/exponential height tweening (instant snap on prefers-reduced-motion)
  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      setAnimHeights(targetHeights);
      return undefined;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(step);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;
      const factor = 1 - Math.exp(-16 * dt);

      let moving = false;
      const prev = animRef.current;
      const next = new Array<number>(CELL_COUNT);
      for (let i = 0; i < CELL_COUNT; i += 1) {
        const diff = targetHeights[i] - prev[i];
        if (Math.abs(diff) > 0.015) {
          next[i] = prev[i] + diff * factor;
          moving = true;
        } else {
          next[i] = targetHeights[i];
        }
      }

      setAnimHeights(next);
      if (moving) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [targetHeights]);

  const handleTileAction = useCallback(
    (idx: number, forceDirection?: 'extrude' | 'carve') => {
      const dir = forceDirection ?? toolMode;
      setTargetHeights((prev) => {
        const next = [...prev];
        const cur = clamp(next[idx], 0, safeMaxH);
        if (dir === 'extrude') {
          next[idx] = cur >= safeMaxH ? 0 : cur + 1;
        } else {
          next[idx] = cur <= 0 ? safeMaxH : cur - 1;
        }
        return next;
      });
    },
    [toolMode, safeMaxH],
  );

  const handleSelectPreset = (nextPreset: VoxelPreset) => {
    setActivePreset(nextPreset);
    setTargetHeights(buildPresetHeights(nextPreset, safeMaxH));
  };

  const accentRgb = useMemo(
    () => parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
    [accentColor],
  );

  const totalVolume = useMemo(
    () => targetHeights.reduce((sum, h) => sum + h, 0),
    [targetHeights],
  );

  const halfW = 30 - safeGap * 0.7;
  const halfH = halfW * 0.5;
  const blockH = 15;
  const originX = SVG_W * 0.5;
  const originY = 152;

  const baseDark: HexRgb = { r: 17, g: 21, b: 33 };
  const summitLight: HexRgb = { r: 222, g: 234, b: 252 };

  // Painter's order: sorted strictly back-to-front by (r + c)
  const orderedIndices = useMemo(() => {
    const items: Array<{ r: number; c: number; idx: number }> = [];
    for (let r = 0; r < GRID_SIZE; r += 1) {
      for (let c = 0; c < GRID_SIZE; c += 1) {
        items.push({ r, c, idx: r * GRID_SIZE + c });
      }
    }
    items.sort((a, b) => a.r + a.c - (b.r + b.c) || a.r - b.r);
    return items;
  }, []);

  const hoveredStats = hoveredCell !== null
    ? {
        r: Math.floor(hoveredCell / GRID_SIZE),
        c: hoveredCell % GRID_SIZE,
        h: targetHeights[hoveredCell],
      }
    : null;

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Box className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Isometric Voxel Pad // 6x6
          </span>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-[#9499A6]">
          {hoveredStats
            ? `Tile (${hoveredStats.r},${hoveredStats.c}) · H=${hoveredStats.h}/${safeMaxH}`
            : `Volume ${totalVolume} voxels`}
        </span>
      </div>

      <div className="relative flex h-[280px] sm:h-[320px] w-full items-center justify-center overflow-hidden bg-[#0A0B0E]">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="h-full w-full select-none"
          role="img"
          aria-label="Interactive 6x6 isometric voxel height-field sculpture"
        >
          {orderedIndices.map(({ r, c, idx }) => {
            const cx = originX + (c - r) * (halfW + safeGap * 0.45);
            const cy = originY + (c + r) * (halfH + safeGap * 0.22);
            const hVal = clamp(animHeights[idx] ?? 0, 0, safeMaxH);
            const isHovered = hoveredCell === idx;

            // Base pad tile diamond points at z = 0
            const basePts = `${cx},${cy - halfH} ${cx + halfW},${cy} ${cx},${cy + halfH} ${cx - halfW},${cy}`;
            const layerCount = Math.ceil(hVal);

            const blocks: React.ReactNode[] = [];
            for (let k = 0; k < layerCount; k += 1) {
              const unitFraction = clamp(hVal - k, 0, 1);
              const zBottom = k * blockH;
              const zTop = (k + unitFraction) * blockH;
              const yBot = cy - zBottom;
              const yTop = cy - zTop;

              const elevT = clamp((k + unitFraction) / Math.max(1, safeMaxH), 0, 1);
              const layerBase = lerpRgb(baseDark, accentRgb, 0.34 + elevT * 0.66);
              const topFill = isHovered && k === layerCount - 1
                ? mixRgb(accentRgb, summitLight, 0.6)
                : mixRgb(layerBase, summitLight, elevT * 0.38);
              const leftFill = mixRgb(baseDark, accentRgb, 0.18 + elevT * 0.52);
              const rightFill = mixRgb(baseDark, accentRgb, 0.06 + elevT * 0.34);

              const topFace = `${cx},${yTop - halfH} ${cx + halfW},${yTop} ${cx},${yTop + halfH} ${cx - halfW},${yTop}`;
              const leftFace = `${cx - halfW},${yTop} ${cx},${yTop + halfH} ${cx},${yBot + halfH} ${cx - halfW},${yBot}`;
              const rightFace = `${cx},${yTop + halfH} ${cx + halfW},${yTop} ${cx + halfW},${yBot} ${cx},${yBot + halfH}`;

              blocks.push(
                <g key={`blk-${idx}-${k}`}>
                  <polygon
                    points={leftFace}
                    fill={leftFill}
                    stroke="#0F1117"
                    strokeWidth={0.8}
                    strokeLinejoin="round"
                  />
                  <polygon
                    points={rightFace}
                    fill={rightFill}
                    stroke="#0F1117"
                    strokeWidth={0.8}
                    strokeLinejoin="round"
                  />
                  <polygon
                    points={topFace}
                    fill={topFill}
                    stroke={isHovered && k === layerCount - 1 ? '#ECEEF2' : '#1E2230'}
                    strokeWidth={isHovered && k === layerCount - 1 ? 1.15 : 0.75}
                    strokeLinejoin="round"
                  />
                </g>,
              );
            }

            return (
              <g
                key={`tile-${idx}`}
                className="cursor-pointer"
                onPointerEnter={() => setHoveredCell(idx)}
                onPointerLeave={() => setHoveredCell((prev) => (prev === idx ? null : prev))}
                onClick={() => handleTileAction(idx)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  handleTileAction(idx, 'carve');
                }}
              >
                <polygon
                  points={basePts}
                  fill={isHovered ? `${accentColor}33` : showGrid ? '#10131C' : '#0A0B0E'}
                  stroke={isHovered ? accentColor : showGrid ? '#1E2230' : 'transparent'}
                  strokeWidth={isHovered ? 1.2 : 0.9}
                  strokeLinejoin="round"
                />
                {blocks}
              </g>
            );
          })}
        </svg>

        <div className="pointer-events-none absolute right-3 bottom-2 font-mono text-[10px] text-[#636875]">
          Click to {toolMode} · Right-click to carve
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((p) => {
            const active = activePreset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPreset(p.id)}
                aria-pressed={active}
                className={`rounded-md border px-2.5 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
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
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setToolMode((m) => (m === 'extrude' ? 'carve' : 'extrude'))}
            className="inline-flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
          >
            {toolMode === 'extrude' ? (
              <>
                <ArrowUp className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.75} />
                <span>Extrude</span>
              </>
            ) : (
              <>
                <ArrowDown className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
                <span>Carve</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTargetHeights(buildPresetHeights(activePreset, safeMaxH))}
            className="inline-flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
};
