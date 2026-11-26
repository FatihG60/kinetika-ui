import React, { useEffect, useRef, useState } from 'react';
import { Grid3X3, Pause, Play, StepForward, Trash2 } from 'lucide-react';

export type LifePreset = 'glider-gun' | 'pulsar' | 'acorn' | 'random';

export interface GameOfLifeGridProps {
  /** Initial cellular automaton seed pattern */
  preset?: LifePreset;
  /** Simulation step rate in generations per second */
  tickSpeed?: number;
  /** Toggle subtle lattice grid lines between automaton cells */
  showGrid?: boolean;
  /** Primary accent color used for cell age heat interpolation */
  accentColor?: string;
  /** Incrementing key to reseed the grid from the active preset */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

const COLS = 48;
const ROWS = 28;
const CELL_TOTAL = COLS * ROWS;

const PRESET_OPTIONS: Array<{ id: LifePreset; label: string }> = [
  { id: 'glider-gun', label: 'Glider Gun' },
  { id: 'pulsar', label: 'Pulsar' },
  { id: 'acorn', label: 'Acorn' },
  { id: 'random', label: 'Random' },
];

const GOSPER_GUN_COORDS: ReadonlyArray<[number, number]> = [
  [0, 4], [0, 5], [1, 4], [1, 5],
  [10, 4], [10, 5], [10, 6],
  [11, 3], [11, 7],
  [12, 2], [12, 8],
  [13, 2], [13, 8],
  [14, 5],
  [15, 3], [15, 7],
  [16, 4], [16, 5], [16, 6],
  [17, 5],
  [20, 2], [20, 3], [20, 4],
  [21, 2], [21, 3], [21, 4],
  [22, 1], [22, 5],
  [24, 0], [24, 1], [24, 5], [24, 6],
  [34, 2], [34, 3], [35, 2], [35, 3],
];

const ACORN_COORDS: ReadonlyArray<[number, number]> = [
  [1, 0],
  [3, 1],
  [0, 2], [1, 2], [4, 2], [5, 2], [6, 2],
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

function createRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function populatePreset(
  ages: Uint16Array,
  ghosts: Float32Array,
  preset: LifePreset,
  seed: number,
): number {
  ages.fill(0);
  ghosts.fill(0);

  const setCell = (c: number, r: number) => {
    if (c >= 0 && c < COLS && r >= 0 && r < ROWS) {
      ages[r * COLS + c] = 1;
    }
  };

  if (preset === 'glider-gun') {
    const ox = 5;
    const oy = 3;
    for (let i = 0; i < GOSPER_GUN_COORDS.length; i += 1) {
      setCell(ox + GOSPER_GUN_COORDS[i][0], oy + GOSPER_GUN_COORDS[i][1]);
    }
  } else if (preset === 'pulsar') {
    const ox = Math.floor((COLS - 13) / 2);
    const oy = Math.floor((ROWS - 13) / 2);
    const hRows = [0, 5, 7, 12];
    const hCols = [2, 3, 4, 8, 9, 10];
    for (let r = 0; r < hRows.length; r += 1) {
      for (let c = 0; c < hCols.length; c += 1) {
        setCell(ox + hCols[c], oy + hRows[r]);
        setCell(ox + hRows[r], oy + hCols[c]);
      }
    }
  } else if (preset === 'acorn') {
    const ox = Math.floor((COLS - 7) / 2);
    const oy = Math.floor((ROWS - 3) / 2);
    for (let i = 0; i < ACORN_COORDS.length; i += 1) {
      setCell(ox + ACORN_COORDS[i][0], oy + ACORN_COORDS[i][1]);
    }
  } else {
    const rand = createRng(seed);
    for (let i = 0; i < CELL_TOTAL; i += 1) {
      if (rand() < 0.28) {
        ages[i] = 1;
      }
    }
  }

  let pop = 0;
  for (let i = 0; i < CELL_TOTAL; i += 1) {
    if (ages[i] > 0) pop += 1;
  }
  return pop;
}

export const GameOfLifeGrid: React.FC<GameOfLifeGridProps> = ({
  preset = 'glider-gun',
  tickSpeed = 10,
  showGrid = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [activePreset, setActivePreset] = useState<LifePreset>(preset);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [generation, setGeneration] = useState<number>(0);
  const [population, setPopulation] = useState<number>(36);
  const [reseedToken, setReseedToken] = useState<number>(0);

  useEffect(() => {
    setActivePreset(preset);
    setReseedToken((n) => n + 1);
  }, [preset]);

  useEffect(() => {
    setReseedToken((n) => n + 1);
  }, [replayKey]);

  const safeSpeed = clamp(finiteOr(tickSpeed, 10), 1, 40);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stepOnceRef = useRef<(() => void) | null>(null);
  const clearGridRef = useRef<(() => void) | null>(null);
  const reseedRef = useRef<((p: LifePreset, seed: number) => void) | null>(null);
  const renderNowRef = useRef<(() => void) | null>(null);

  const configRef = useRef({
    tickSpeed: safeSpeed,
    showGrid,
    isPlaying,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  });

  configRef.current = {
    tickSpeed: safeSpeed,
    showGrid,
    isPlaying,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  };

  useEffect(() => {
    reseedRef.current?.(activePreset, 401 + replayKey * 19 + reseedToken * 31);
  }, [activePreset, replayKey, reseedToken]);

  useEffect(() => {
    renderNowRef.current?.();
  }, [safeSpeed, showGrid, isPlaying, accentColor]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 600);
    let height = Math.max(1, container.clientHeight || 320);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let ages = new Uint16Array(CELL_TOTAL);
    let nextAges = new Uint16Array(CELL_TOTAL);
    let ghosts = new Float32Array(CELL_TOTAL);
    let genCount = 0;

    const initialPop = populatePreset(ages, ghosts, activePreset, 401);
    setPopulation(initialPop);
    setGeneration(0);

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

    const advanceGeneration = () => {
      let pop = 0;
      for (let r = 0; r < ROWS; r += 1) {
        const rowOffset = r * COLS;
        for (let c = 0; c < COLS; c += 1) {
          let neighbors = 0;
          for (let dr = -1; dr <= 1; dr += 1) {
            const nr = r + dr;
            if (nr < 0 || nr >= ROWS) continue;
            const nOffset = nr * COLS;
            for (let dc = -1; dc <= 1; dc += 1) {
              if (dr === 0 && dc === 0) continue;
              const nc = c + dc;
              if (nc < 0 || nc >= COLS) continue;
              if (ages[nOffset + nc] > 0) {
                neighbors += 1;
              }
            }
          }

          const idx = rowOffset + c;
          const curAge = ages[idx];
          if (curAge > 0) {
            if (neighbors === 2 || neighbors === 3) {
              nextAges[idx] = Math.min(65000, curAge + 1);
              ghosts[idx] = 0;
              pop += 1;
            } else {
              nextAges[idx] = 0;
              ghosts[idx] = 0.85;
            }
          } else if (neighbors === 3) {
            nextAges[idx] = 1;
            ghosts[idx] = 0;
            pop += 1;
          } else {
            nextAges[idx] = 0;
            ghosts[idx] = ghosts[idx] > 0.03 ? ghosts[idx] * 0.78 : 0;
          }
        }
      }

      const swap = ages;
      ages = nextAges;
      nextAges = swap;
      genCount += 1;
      setGeneration(genCount);
      setPopulation(pop);
    };

    const drawFrame = () => {
      const cfg = configRef.current;
      const { r, g, b: bl } = cfg.accentRgb;

      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);

      const cellW = width / COLS;
      const cellH = height / ROWS;
      const pad = Math.min(cellW, cellH) > 7 ? 1 : 0.5;

      // Grid lines
      if (cfg.showGrid) {
        ctx.strokeStyle = 'rgba(30, 34, 48, 0.72)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let c = 1; c < COLS; c += 1) {
          const gx = Math.round(c * cellW) + 0.5;
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, height);
        }
        for (let row = 1; row < ROWS; row += 1) {
          const gy = Math.round(row * cellH) + 0.5;
          ctx.moveTo(0, gy);
          ctx.lineTo(width, gy);
        }
        ctx.stroke();
      }

      // Alive cells (age heat palette) + ghost trail fade
      for (let row = 0; row < ROWS; row += 1) {
        const y = row * cellH + pad;
        const h = Math.max(1, cellH - pad * 2);
        const rowOffset = row * COLS;

        for (let col = 0; col < COLS; col += 1) {
          const idx = rowOffset + col;
          const age = ages[idx];
          const x = col * cellW + pad;
          const w = Math.max(1, cellW - pad * 2);

          if (age > 0) {
            if (age === 1) {
              ctx.fillStyle = '#ECEEF2';
            } else if (age <= 4) {
              const t = (age - 1) / 3;
              const cr = Math.round(236 + (r - 236) * t);
              const cg = Math.round(238 + (g - 238) * t);
              const cb = Math.round(242 + (bl - 242) * t);
              ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
            } else {
              const maturity = clamp((age - 4) / 24, 0, 1);
              const cr = Math.round(r * (1 - maturity * 0.58) + 22 * maturity);
              const cg = Math.round(g * (1 - maturity * 0.52) + 46 * maturity);
              const cb = Math.round(bl * (1 - maturity * 0.32) + 120 * maturity);
              ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
            }
            ctx.fillRect(x, y, w, h);
          } else {
            const ghost = ghosts[idx];
            if (ghost > 0.03) {
              ctx.fillStyle = `rgba(${r}, ${g}, ${bl}, ${(ghost * 0.18).toFixed(3)})`;
              ctx.fillRect(x, y, w, h);
            }
          }
        }
      }
    };

    stepOnceRef.current = () => {
      advanceGeneration();
      drawFrame();
    };

    clearGridRef.current = () => {
      ages.fill(0);
      ghosts.fill(0);
      genCount = 0;
      setGeneration(0);
      setPopulation(0);
      drawFrame();
    };

    reseedRef.current = (p: LifePreset, seed: number) => {
      const pop = populatePreset(ages, ghosts, p, seed);
      genCount = 0;
      setGeneration(0);
      setPopulation(pop);
      drawFrame();
    };

    renderNowRef.current = () => {
      drawFrame();
    };

    drawFrame();

    // Pointer paint-on-drag with Bresenham cell interpolation
    const dragState = {
      active: false,
      mode: 1 as 0 | 1,
      lastCol: -1,
      lastRow: -1,
    };

    const paintCell = (c: number, r: number, value: 0 | 1) => {
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
      const idx = r * COLS + c;
      ages[idx] = value;
      if (value === 1) ghosts[idx] = 0;
    };

    const paintLine = (c0: number, r0: number, c1: number, r1: number, value: 0 | 1) => {
      let x = c0;
      let y = r0;
      const dx = Math.abs(c1 - c0);
      const dy = Math.abs(r1 - r0);
      const sx = c0 < c1 ? 1 : -1;
      const sy = r0 < r1 ? 1 : -1;
      let err = dx - dy;

      for (;;) {
        paintCell(x, y, value);
        if (x === c1 && y === r1) break;
        const e2 = 2 * err;
        if (e2 > -dy) {
          err -= dy;
          x += sx;
        }
        if (e2 < dx) {
          err += dx;
          y += sy;
        }
      }
    };

    const recountPopulation = () => {
      let pop = 0;
      for (let i = 0; i < CELL_TOTAL; i += 1) {
        if (ages[i] > 0) pop += 1;
      }
      setPopulation(pop);
    };

    const getCellCoords = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const col = clamp(Math.floor(((e.clientX - rect.left) / Math.max(1, rect.width)) * COLS), 0, COLS - 1);
      const row = clamp(Math.floor(((e.clientY - rect.top) / Math.max(1, rect.height)) * ROWS), 0, ROWS - 1);
      return { col, row };
    };

    const onPointerDown = (e: PointerEvent) => {
      const { col, row } = getCellCoords(e);
      const currentlyAlive = ages[row * COLS + col] > 0;
      dragState.active = true;
      dragState.mode = currentlyAlive ? 0 : 1;
      dragState.lastCol = col;
      dragState.lastRow = row;
      paintCell(col, row, dragState.mode);
      recountPopulation();
      canvas.setPointerCapture?.(e.pointerId);
      drawFrame();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragState.active) return;
      const { col, row } = getCellCoords(e);
      if (col === dragState.lastCol && row === dragState.lastRow) return;
      paintLine(dragState.lastCol, dragState.lastRow, col, row, dragState.mode);
      dragState.lastCol = col;
      dragState.lastRow = row;
      recountPopulation();
      drawFrame();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!dragState.active) return;
      dragState.active = false;
      if (canvas.hasPointerCapture?.(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;

    const loop = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(loop);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (!isReducedMotion && configRef.current.isPlaying) {
        const interval = 1 / configRef.current.tickSpeed;
        accumulator += dt;
        let steps = 0;
        while (accumulator >= interval && steps < 3) {
          advanceGeneration();
          accumulator -= interval;
          steps += 1;
        }
        if (steps > 0) {
          drawFrame();
        }
      }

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
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  const handleSelectPreset = (next: LifePreset) => {
    setActivePreset(next);
    setReseedToken((n) => n + 1);
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Grid3X3 className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Game of Life // {COLS}x{ROWS}
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
          <span className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 text-[#ECEEF2]">
            Gen {String(generation).padStart(4, '0')}
          </span>
          <span className="text-[#9499A6]">Pop {population}</span>
        </div>
      </div>

      <div
        ref={containerRef}
        className="relative h-[260px] sm:h-[310px] w-full select-none overflow-hidden bg-[#0A0B0E]"
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full cursor-crosshair"
          aria-label="Interactive Conway's Game of Life grid"
        />
        <div className="pointer-events-none absolute right-3 bottom-2 rounded bg-[#0A0B0E]/80 px-1.5 py-0.5 font-mono text-[10px] text-[#636875]">
          Drag across cells to paint or erase
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESET_OPTIONS.map((item) => {
            const active = activePreset === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPreset(item.id)}
                aria-pressed={active}
                className={`rounded-md border px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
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
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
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
            onClick={() => stepOnceRef.current?.()}
            className="inline-flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <StepForward className="h-3 w-3" strokeWidth={1.6} />
            <span>Step</span>
          </button>

          <button
            type="button"
            onClick={() => clearGridRef.current?.()}
            className="inline-flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <Trash2 className="h-3 w-3" strokeWidth={1.6} />
            <span>Clear</span>
          </button>
        </div>
      </div>
    </div>
  );
};
