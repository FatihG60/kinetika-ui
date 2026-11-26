import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Droplets,
  Eraser,
  Flame,
  Hourglass,
  Mountain,
  Pause,
  Play,
  Sparkles,
  Trash2,
} from 'lucide-react';

export type SandTool = 'sand' | 'water' | 'stone' | 'spark' | 'eraser';
export type SandSeedPreset = 'hourglass' | 'cascade' | 'empty';

export interface SandPhysicsSandboxProps {
  /** Active painting brush material */
  brushTool?: SandTool;
  /** Brush radius in simulation cells (1 to 8) */
  brushRadius?: number;
  /** Cellular automata simulation speed multiplier (1 to 4) */
  simSpeed?: number;
  /** Initial sandbox layout preset */
  seedPreset?: SandSeedPreset;
  /** Primary UI accent color */
  accentColor?: string;
  /** Incrementing key to reseed the active layout */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

const COLS = 136;
const ROWS = 78;
const TOTAL = COLS * ROWS;

const MAT_EMPTY = 0;
const MAT_SAND = 1;
const MAT_WATER = 2;
const MAT_STONE = 3;
const MAT_SPARK = 4;

interface ToolMeta {
  id: SandTool;
  label: string;
  dotColor: string;
  icon: 'sand' | 'water' | 'stone' | 'spark' | 'eraser';
}

const TOOLS: ReadonlyArray<ToolMeta> = [
  { id: 'sand', label: 'Sand', dotColor: '#F59E0B', icon: 'sand' },
  { id: 'water', label: 'Water', dotColor: '#38BDF8', icon: 'water' },
  { id: 'stone', label: 'Stone', dotColor: '#64748B', icon: 'stone' },
  { id: 'spark', label: 'Spark', dotColor: '#FB923C', icon: 'spark' },
  { id: 'eraser', label: 'Eraser', dotColor: '#9499A6', icon: 'eraser' },
];

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function hash2d(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) & 255;
}

function populatePreset(
  grid: Uint8Array,
  variant: Uint8Array,
  life: Uint8Array,
  preset: SandSeedPreset,
): void {
  grid.fill(MAT_EMPTY);
  variant.fill(0);
  life.fill(0);

  const setCell = (c: number, r: number, mat: number, lifeVal = 0) => {
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
    const idx = r * COLS + c;
    grid[idx] = mat;
    variant[idx] = hash2d(c, r);
    life[idx] = lifeVal;
  };

  if (preset === 'empty') return;

  if (preset === 'hourglass') {
    const cx = Math.floor(COLS / 2);
    const topY = 8;
    const neckY = 38;
    const botY = 69;

    // Outer stone walls of hourglass
    for (let r = topY; r <= neckY; r += 1) {
      const halfW = Math.max(2, Math.round(28 * (1 - (r - topY) / (neckY - topY)) + 2));
      setCell(cx - halfW, r, MAT_STONE);
      setCell(cx - halfW + 1, r, MAT_STONE);
      setCell(cx + halfW, r, MAT_STONE);
      setCell(cx + halfW - 1, r, MAT_STONE);
    }
    for (let r = neckY + 1; r <= botY; r += 1) {
      const halfW = Math.max(2, Math.round(28 * ((r - neckY) / (botY - neckY)) + 2));
      setCell(cx - halfW, r, MAT_STONE);
      setCell(cx - halfW + 1, r, MAT_STONE);
      setCell(cx + halfW, r, MAT_STONE);
      setCell(cx + halfW - 1, r, MAT_STONE);
    }
    // Top cap & base floor
    for (let c = cx - 30; c <= cx + 30; c += 1) {
      setCell(c, botY, MAT_STONE);
      setCell(c, botY + 1, MAT_STONE);
    }
    // Fill upper bulb with sand + a pocket of sparks
    for (let r = topY + 2; r < neckY - 3; r += 1) {
      const halfW = Math.max(1, Math.round(28 * (1 - (r - topY) / (neckY - topY)) + 2)) - 2;
      for (let c = cx - halfW; c <= cx + halfW; c += 1) {
        if (r < topY + 7 && Math.abs(c - cx) < 6) {
          setCell(c, r, MAT_SPARK, 120 + (hash2d(c, r) % 90));
        } else {
          setCell(c, r, MAT_SAND);
        }
      }
    }
    // Side water basins flanking the lower bulb
    for (let r = botY - 12; r <= botY; r += 1) {
      setCell(cx - 42, r, MAT_STONE);
      setCell(cx + 42, r, MAT_STONE);
    }
    for (let c = cx - 42; c <= cx - 30; c += 1) {
      setCell(c, botY, MAT_STONE);
    }
    for (let c = cx + 30; c <= cx + 42; c += 1) {
      setCell(c, botY, MAT_STONE);
    }
    for (let r = botY - 8; r < botY; r += 1) {
      for (let c = cx - 40; c <= cx - 33; c += 1) {
        setCell(c, r, MAT_WATER);
      }
      for (let c = cx + 33; c <= cx + 40; c += 1) {
        setCell(c, r, MAT_WATER);
      }
    }
    return;
  }

  // Cascade preset: stepped stone shelves with sand, water, and spark reservoir
  for (let c = 16; c <= 52; c += 1) {
    setCell(c, 22, MAT_STONE);
    setCell(c, 23, MAT_STONE);
  }
  for (let c = 48; c <= 92; c += 1) {
    setCell(c, 40, MAT_STONE);
    setCell(c, 41, MAT_STONE);
  }
  for (let c = 76; c <= 120; c += 1) {
    setCell(c, 58, MAT_STONE);
    setCell(c, 59, MAT_STONE);
  }
  // Catch basin at bottom
  for (let c = 24; c <= 112; c += 1) {
    setCell(c, 73, MAT_STONE);
  }
  for (let r = 64; r <= 73; r += 1) {
    setCell(24, r, MAT_STONE);
    setCell(112, r, MAT_STONE);
  }
  // Sand on top shelf, water on middle shelf
  for (let r = 9; r < 22; r += 1) {
    for (let c = 20; c <= 46; c += 1) {
      setCell(c, r, MAT_SAND);
    }
  }
  for (let r = 29; r < 40; r += 1) {
    for (let c = 56; c <= 86; c += 1) {
      setCell(c, r, MAT_WATER);
    }
  }
  for (let r = 48; r < 57; r += 1) {
    for (let c = 86; c <= 104; c += 1) {
      if ((c + r) % 3 === 0) {
        setCell(c, r, MAT_SPARK, 160);
      }
    }
  }
}

export const SandPhysicsSandbox: React.FC<SandPhysicsSandboxProps> = ({
  brushTool = 'sand',
  brushRadius = 3,
  simSpeed = 2,
  seedPreset = 'hourglass',
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [activeTool, setActiveTool] = useState<SandTool>(brushTool);
  const [localRadius, setLocalRadius] = useState<number>(
    clamp(Math.round(finiteOr(brushRadius, 3)), 1, 8),
  );
  const [isPaused, setIsPaused] = useState<boolean>(false);

  useEffect(() => {
    setActiveTool(brushTool);
  }, [brushTool]);

  useEffect(() => {
    setLocalRadius(clamp(Math.round(finiteOr(brushRadius, 3)), 1, 8));
  }, [brushRadius]);

  const safeSpeed = clamp(Math.round(finiteOr(simSpeed, 2)), 1, 4);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const telemetryRef = useRef<HTMLSpanElement | null>(null);

  const gridRef = useRef<Uint8Array>(new Uint8Array(TOTAL));
  const variantRef = useRef<Uint8Array>(new Uint8Array(TOTAL));
  const lifeRef = useRef<Uint8Array>(new Uint8Array(TOTAL));
  const stampRef = useRef<Uint8Array>(new Uint8Array(TOTAL));
  const renderNowRef = useRef<(() => void) | null>(null);
  const tickRef = useRef<number>(0);

  const configRef = useRef({
    tool: activeTool,
    radius: localRadius,
    speed: safeSpeed,
    isPaused,
    accentColor,
  });

  configRef.current = {
    tool: activeTool,
    radius: localRadius,
    speed: safeSpeed,
    isPaused,
    accentColor,
  };

  const applySeed = useCallback((preset: SandSeedPreset) => {
    populatePreset(gridRef.current, variantRef.current, lifeRef.current, preset);
    stampRef.current.fill(0);
    renderNowRef.current?.();
  }, []);

  useEffect(() => {
    applySeed(seedPreset);
  }, [seedPreset, replayKey, applySeed]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    const offscreen = document.createElement('canvas');
    offscreen.width = COLS;
    offscreen.height = ROWS;
    const offCtx = offscreen.getContext('2d');
    if (!offCtx) return undefined;
    const imgData = offCtx.createImageData(COLS, ROWS);

    let width = Math.max(1, container.clientWidth || 560);
    let height = Math.max(1, container.clientHeight || 320);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = {
      active: false,
      down: false,
      cellX: -1,
      cellY: -1,
      prevCellX: -1,
      prevCellY: -1,
    };

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReducedMotion = Boolean(motionMq?.matches);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width || container.clientWidth || 560));
      height = Math.max(1, Math.floor(rect.height || container.clientHeight || 320));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    const paintDisk = (cx: number, cy: number) => {
      const grid = gridRef.current;
      const variant = variantRef.current;
      const life = lifeRef.current;
      const tool = configRef.current.tool;
      const rad = configRef.current.radius;
      const r2 = rad * rad;

      const mat =
        tool === 'sand'
          ? MAT_SAND
          : tool === 'water'
            ? MAT_WATER
            : tool === 'stone'
              ? MAT_STONE
              : tool === 'spark'
                ? MAT_SPARK
                : MAT_EMPTY;

      for (let dy = -rad; dy <= rad; dy += 1) {
        for (let dx = -rad; dx <= rad; dx += 1) {
          if (dx * dx + dy * dy > r2) continue;
          const x = cx + dx;
          const y = cy + dy;
          if (x < 0 || x >= COLS || y < 0 || y >= ROWS) continue;
          const idx = y * COLS + x;
          if (mat === MAT_EMPTY) {
            grid[idx] = MAT_EMPTY;
            life[idx] = 0;
          } else if (mat === MAT_STONE) {
            grid[idx] = MAT_STONE;
            variant[idx] = hash2d(x, y);
            life[idx] = 0;
          } else if (grid[idx] === MAT_EMPTY || mat === MAT_SPARK) {
            // Soft scatter for organic powder/fluid brushes
            if (rad > 1 && mat !== MAT_SPARK && Math.random() > 0.72) continue;
            grid[idx] = mat;
            variant[idx] = (hash2d(x, y) + Math.floor(Math.random() * 40)) & 255;
            life[idx] = mat === MAT_SPARK ? 70 + Math.floor(Math.random() * 90) : 0;
          }
        }
      }
    };

    const paintLine = (x0: number, y0: number, x1: number, y1: number) => {
      const steps = Math.max(1, Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
      for (let s = 0; s <= steps; s += 1) {
        const t = s / steps;
        const px = Math.round(x0 + (x1 - x0) * t);
        const py = Math.round(y0 + (y1 - y0) * t);
        paintDisk(px, py);
      }
    };

    const swapCells = (a: number, b: number, markParity: number) => {
      const grid = gridRef.current;
      const variant = variantRef.current;
      const life = lifeRef.current;
      const stamp = stampRef.current;

      const tmpG = grid[a];
      const tmpV = variant[a];
      const tmpL = life[a];

      grid[a] = grid[b];
      variant[a] = variant[b];
      life[a] = life[b];

      grid[b] = tmpG;
      variant[b] = tmpV;
      life[b] = tmpL;

      stamp[a] = markParity;
      stamp[b] = markParity;
    };

    const stepAutomata = () => {
      const grid = gridRef.current;
      const life = lifeRef.current;
      const stamp = stampRef.current;
      tickRef.current = (tickRef.current + 1) & 255;
      const parity = (tickRef.current & 1) + 1;

      const leftFirst = (tickRef.current & 1) === 0;

      for (let r = ROWS - 1; r >= 0; r -= 1) {
        for (let stepC = 0; stepC < COLS; stepC += 1) {
          const c = leftFirst ? stepC : COLS - 1 - stepC;
          const idx = r * COLS + c;
          if (stamp[idx] === parity) continue;
          const mat = grid[idx];
          if (mat === MAT_EMPTY || mat === MAT_STONE) continue;

          if (mat === MAT_SAND) {
            if (r + 1 < ROWS) {
              const below = (r + 1) * COLS + c;
              if (grid[below] === MAT_EMPTY || grid[below] === MAT_WATER) {
                swapCells(idx, below, parity);
                continue;
              }
              const dirA = Math.random() < 0.5 ? -1 : 1;
              const dirs = [dirA, -dirA];
              for (let d = 0; d < 2; d += 1) {
                const nc = c + dirs[d];
                if (nc >= 0 && nc < COLS) {
                  const diag = (r + 1) * COLS + nc;
                  if (grid[diag] === MAT_EMPTY || grid[diag] === MAT_WATER) {
                    swapCells(idx, diag, parity);
                    break;
                  }
                }
              }
            }
          } else if (mat === MAT_WATER) {
            if (r + 1 < ROWS) {
              const below = (r + 1) * COLS + c;
              if (grid[below] === MAT_EMPTY) {
                swapCells(idx, below, parity);
                continue;
              }
              const dirA = Math.random() < 0.5 ? -1 : 1;
              const diagA = c + dirA >= 0 && c + dirA < COLS ? (r + 1) * COLS + (c + dirA) : -1;
              const diagB = c - dirA >= 0 && c - dirA < COLS ? (r + 1) * COLS + (c - dirA) : -1;
              if (diagA >= 0 && grid[diagA] === MAT_EMPTY) {
                swapCells(idx, diagA, parity);
                continue;
              }
              if (diagB >= 0 && grid[diagB] === MAT_EMPTY) {
                swapCells(idx, diagB, parity);
                continue;
              }
            }
            // Lateral fluid spread
            const dir = Math.random() < 0.5 ? -1 : 1;
            const nc1 = c + dir;
            const nc2 = c - dir;
            if (nc1 >= 0 && nc1 < COLS && grid[r * COLS + nc1] === MAT_EMPTY) {
              swapCells(idx, r * COLS + nc1, parity);
            } else if (nc2 >= 0 && nc2 < COLS && grid[r * COLS + nc2] === MAT_EMPTY) {
              swapCells(idx, r * COLS + nc2, parity);
            }
          } else if (mat === MAT_SPARK) {
            if (life[idx] <= 1) {
              grid[idx] = MAT_EMPTY;
              life[idx] = 0;
              continue;
            }
            life[idx] -= 1;

            // Extinguish on contact with water
            const near = [
              r > 0 ? (r - 1) * COLS + c : -1,
              r + 1 < ROWS ? (r + 1) * COLS + c : -1,
              c > 0 ? r * COLS + (c - 1) : -1,
              c + 1 < COLS ? r * COLS + (c + 1) : -1,
            ];
            let hitWater = false;
            for (let k = 0; k < near.length; k += 1) {
              if (near[k] >= 0 && grid[near[k]] === MAT_WATER) {
                hitWater = true;
                break;
              }
            }
            if (hitWater) {
              grid[idx] = MAT_EMPTY;
              life[idx] = 0;
              continue;
            }

            // Buoyant jitter motion
            const dc = Math.floor(Math.random() * 3) - 1;
            const dr = Math.random() < 0.52 ? -1 : 1;
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
              const target = nr * COLS + nc;
              if (grid[target] === MAT_EMPTY) {
                swapCells(idx, target, parity);
              }
            }
          }
        }
      }
    };

    const drawFrame = () => {
      const grid = gridRef.current;
      const variant = variantRef.current;
      const life = lifeRef.current;
      const data = imgData.data;

      let activeParticles = 0;
      const shimmerTick = tickRef.current;

      for (let i = 0; i < TOTAL; i += 1) {
        const mat = grid[i];
        const p = i * 4;
        if (mat === MAT_EMPTY) {
          data[p] = 10;
          data[p + 1] = 11;
          data[p + 2] = 14;
          data[p + 3] = 255;
          continue;
        }

        const v = variant[i];
        if (mat === MAT_SAND) {
          activeParticles += 1;
          const tone = (v & 31) - 15;
          data[p] = clamp(234 + tone, 180, 255);
          data[p + 1] = clamp(174 + tone, 120, 220);
          data[p + 2] = clamp(44 + Math.floor(tone * 0.4), 20, 90);
          data[p + 3] = 255;
        } else if (mat === MAT_WATER) {
          activeParticles += 1;
          const shimmer = ((i + shimmerTick * 3) % 19 === 0) ? 24 : 0;
          const tone = (v & 15) - 7;
          data[p] = clamp(32 + shimmer + tone, 18, 140);
          data[p + 1] = clamp(148 + shimmer + tone, 110, 220);
          data[p + 2] = clamp(240 + Math.floor(shimmer * 0.4), 200, 255);
          data[p + 3] = 255;
        } else if (mat === MAT_STONE) {
          const tone = (v & 15) - 8;
          data[p] = clamp(56 + tone, 34, 86);
          data[p + 1] = clamp(65 + tone, 42, 96);
          data[p + 2] = clamp(84 + tone, 58, 118);
          data[p + 3] = 255;
        } else if (mat === MAT_SPARK) {
          activeParticles += 1;
          const heat = clamp(life[i] / 140, 0.25, 1);
          data[p] = 255;
          data[p + 1] = Math.round(115 + heat * 125);
          data[p + 2] = Math.round(45 + heat * 110);
          data[p + 3] = 255;
        }
      }

      offCtx.putImageData(imgData, 0, 0);

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(offscreen, 0, 0, width, height);

      // Subtle calibration grid overlay
      ctx.strokeStyle = 'rgba(30, 34, 48, 0.28)';
      ctx.lineWidth = 1;
      const cellW = width / COLS;
      const cellH = height / ROWS;

      // Brush preview reticle
      if (pointer.active && pointer.cellX >= 0 && pointer.cellY >= 0) {
        const px = (pointer.cellX + 0.5) * cellW;
        const py = (pointer.cellY + 0.5) * cellH;
        const pr = Math.max(4, configRef.current.radius * Math.min(cellW, cellH));
        ctx.strokeStyle =
          configRef.current.tool === 'eraser'
            ? 'rgba(236, 238, 242, 0.7)'
            : configRef.current.accentColor;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (telemetryRef.current) {
        telemetryRef.current.textContent = `${activeParticles} active · ${COLS}x${ROWS}`;
      }
    };

    renderNowRef.current = drawFrame;
    drawFrame();

    let rafId = 0;
    let lastTime = performance.now();
    let accum = 0;

    const loop = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = 0;
        return;
      }

      const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
      lastTime = now;

      if (!isReducedMotion && !configRef.current.isPaused && Number.isFinite(dt)) {
        const stepsPerSec = 30 * configRef.current.speed;
        accum += dt * stepsPerSec;
        const substeps = Math.min(4, Math.floor(accum));
        if (substeps > 0) {
          accum -= substeps;
          for (let s = 0; s < substeps; s += 1) {
            stepAutomata();
          }
        }
        if (pointer.down && pointer.cellX >= 0 && pointer.cellY >= 0) {
          paintDisk(pointer.cellX, pointer.cellY);
        }
      }

      drawFrame();

      if (!isReducedMotion) {
        rafId = window.requestAnimationFrame(loop);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (!isReducedMotion && !document.hidden && rafId === 0) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const onMotionChange = () => {
      isReducedMotion = Boolean(motionMq?.matches);
      if (isReducedMotion) {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        drawFrame();
      } else {
        startLoop();
      }
    };
    motionMq?.addEventListener('change', onMotionChange);

    const toCell = (e: PointerEvent): { cx: number; cy: number } | null => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const nx = clamp((e.clientX - rect.left) / rect.width, 0, 0.9999);
      const ny = clamp((e.clientY - rect.top) / rect.height, 0, 0.9999);
      return {
        cx: clamp(Math.floor(nx * COLS), 0, COLS - 1),
        cy: clamp(Math.floor(ny * ROWS), 0, ROWS - 1),
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      const cell = toCell(e);
      if (!cell) return;
      canvas.setPointerCapture?.(e.pointerId);
      pointer.active = true;
      pointer.down = true;
      pointer.cellX = cell.cx;
      pointer.cellY = cell.cy;
      pointer.prevCellX = cell.cx;
      pointer.prevCellY = cell.cy;
      paintDisk(cell.cx, cell.cy);
      drawFrame();
    };

    const onPointerMove = (e: PointerEvent) => {
      const cell = toCell(e);
      if (!cell) return;
      pointer.active = true;
      if (pointer.down && pointer.prevCellX >= 0 && pointer.prevCellY >= 0) {
        paintLine(pointer.prevCellX, pointer.prevCellY, cell.cx, cell.cy);
      }
      pointer.prevCellX = cell.cx;
      pointer.prevCellY = cell.cy;
      pointer.cellX = cell.cx;
      pointer.cellY = cell.cy;
      if (isReducedMotion || configRef.current.isPaused) {
        drawFrame();
      }
    };

    const onPointerUp = () => {
      pointer.down = false;
      pointer.prevCellX = -1;
      pointer.prevCellY = -1;
    };

    const onPointerLeave = () => {
      pointer.active = false;
      pointer.down = false;
      if (isReducedMotion || configRef.current.isPaused) {
        drawFrame();
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('pointerleave', onPointerLeave);

    const ro = new ResizeObserver(() => {
      syncSize();
      drawFrame();
    });
    ro.observe(container);

    startLoop();

    return () => {
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionMq?.removeEventListener('change', onMotionChange);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const renderToolIcon = (icon: ToolMeta['icon'], dotColor: string) => {
    if (icon === 'sand') return <Sparkles className="h-3.5 w-3.5" style={{ color: dotColor }} strokeWidth={1.6} />;
    if (icon === 'water') return <Droplets className="h-3.5 w-3.5" style={{ color: dotColor }} strokeWidth={1.6} />;
    if (icon === 'stone') return <Mountain className="h-3.5 w-3.5" style={{ color: dotColor }} strokeWidth={1.6} />;
    if (icon === 'spark') return <Flame className="h-3.5 w-3.5" style={{ color: dotColor }} strokeWidth={1.6} />;
    return <Eraser className="h-3.5 w-3.5" style={{ color: dotColor }} strokeWidth={1.6} />;
  };

  return (
    <div
      className={`w-full max-w-[660px] rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-2xl select-none overflow-hidden ${className}`}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#161922]/90 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1">
          {TOOLS.map((tool) => {
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveTool(tool.id)}
                className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11.5px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3B82F6]/65 bg-[#192338] text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:border-[#3A4158] hover:text-[#ECEEF2]'
                }`}
              >
                {renderToolIcon(tool.icon, tool.dotColor)}
                <span>{tool.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span
            ref={telemetryRef}
            className="hidden sm:inline font-mono text-[10.5px] tabular-nums text-[#636875]"
          >
            0 active · {COLS}x{ROWS}
          </span>
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? 'Resume simulation' : 'Pause simulation'}
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#2A2F40] bg-[#0F1117] text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
          >
            {isPaused ? (
              <Play className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.6} />
            ) : (
              <Pause className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.6} />
            )}
          </button>
        </div>
      </div>

      {/* Sand Simulation Canvas */}
      <div
        ref={containerRef}
        className="relative h-[290px] w-full bg-[#0A0B0E] touch-none"
      >
        <canvas
          ref={canvasRef}
          aria-label="Falling sand cellular automata canvas"
          className="block h-full w-full cursor-crosshair"
        />
      </div>

      {/* Bottom Controls & Seed Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2230] bg-[#161922]/70 px-3.5 py-2.5">
        <div className="flex items-center gap-2.5">
          <label
            htmlFor="sand-brush-radius"
            className="font-mono text-[11px] text-[#9499A6]"
          >
            RADIUS
          </label>
          <input
            id="sand-brush-radius"
            type="range"
            className="studio-range w-24"
            min={1}
            max={8}
            step={1}
            value={localRadius}
            onChange={(e) => setLocalRadius(Number(e.target.value))}
          />
          <span className="w-6 font-mono text-[11px] tabular-nums text-[#ECEEF2]">
            {localRadius}px
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => applySeed('hourglass')}
            className="inline-flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#0F1117] px-2.5 text-[11.5px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
          >
            <Hourglass className="h-3.5 w-3.5 text-[#F59E0B]" strokeWidth={1.6} />
            <span>Hourglass</span>
          </button>
          <button
            type="button"
            onClick={() => applySeed('cascade')}
            className="inline-flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#0F1117] px-2.5 text-[11.5px] font-medium text-[#9499A6] transition-colors hover:border-[#3B82F6]/60 hover:text-[#ECEEF2] cursor-pointer"
          >
            <span>Cascade</span>
          </button>
          <button
            type="button"
            onClick={() => applySeed('empty')}
            className="inline-flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#0F1117] px-2.5 text-[11.5px] font-medium text-[#9499A6] transition-colors hover:border-[#EF4444]/60 hover:text-[#ECEEF2] cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Clear</span>
          </button>
        </div>
      </div>
    </div>
  );
};
