import React, { useEffect, useRef, useState } from 'react';
import { Hexagon, RefreshCw, Sparkles } from 'lucide-react';

export interface VoronoiTessellationProps {
  /** Number of static Voronoi seed sites partitioned across the canvas */
  seedCount?: number;
  /** Toggle crisp Voronoi cell boundary wireframe edges */
  showWireframe?: boolean;
  /** Toggle seed site markers and centroid indicators */
  showSites?: boolean;
  /** Primary accent color for cursor cell highlight, boundaries, and focal site */
  accentColor?: string;
  /** Incrementing key to scatter a fresh randomized seed layout */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface Vec2 {
  x: number;
  y: number;
}

interface SeedSite {
  x: number;
  y: number;
  tx: number;
  ty: number;
  tone: number;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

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

function createSites(count: number, width: number, height: number, seed: number): SeedSite[] {
  const rand = createRng(seed);
  const padX = Math.max(20, width * 0.06);
  const padY = Math.max(20, height * 0.06);
  const spanX = Math.max(20, width - padX * 2);
  const spanY = Math.max(20, height - padY * 2);
  const sites: SeedSite[] = [];
  for (let i = 0; i < count; i += 1) {
    const x = padX + rand() * spanX;
    const y = padY + rand() * spanY;
    sites.push({
      x,
      y,
      tx: x,
      ty: y,
      tone: rand(),
    });
  }
  return sites;
}

function clipCellHalfPlane(poly: Vec2[], sx: number, sy: number, ox: number, oy: number): Vec2[] {
  if (poly.length === 0) return poly;
  const mx = (sx + ox) * 0.5;
  const my = (sy + oy) * 0.5;
  const nx = ox - sx;
  const ny = oy - sy;

  const out: Vec2[] = [];
  let prev = poly[poly.length - 1];
  let prevDist = (prev.x - mx) * nx + (prev.y - my) * ny;

  for (let i = 0; i < poly.length; i += 1) {
    const curr = poly[i];
    const currDist = (curr.x - mx) * nx + (curr.y - my) * ny;

    const prevIn = prevDist <= 0;
    const currIn = currDist <= 0;

    if (currIn) {
      if (!prevIn) {
        const denom = prevDist - currDist;
        const t = Math.abs(denom) > 1e-9 ? prevDist / denom : 0.5;
        out.push({
          x: prev.x + (curr.x - prev.x) * t,
          y: prev.y + (curr.y - prev.y) * t,
        });
      }
      out.push(curr);
    } else if (prevIn) {
      const denom = prevDist - currDist;
      const t = Math.abs(denom) > 1e-9 ? prevDist / denom : 0.5;
      out.push({
        x: prev.x + (curr.x - prev.x) * t,
        y: prev.y + (curr.y - prev.y) * t,
      });
    }

    prev = curr;
    prevDist = currDist;
  }

  return out;
}

function computePolygonMetrics(poly: Vec2[]): { area: number; cx: number; cy: number } {
  if (poly.length < 3) return { area: 0, cx: 0, cy: 0 };
  let twiceArea = 0;
  let cxSum = 0;
  let cySum = 0;

  for (let i = 0; i < poly.length; i += 1) {
    const p0 = poly[i];
    const p1 = poly[(i + 1) % poly.length];
    const cross = p0.x * p1.y - p1.x * p0.y;
    twiceArea += cross;
    cxSum += (p0.x + p1.x) * cross;
    cySum += (p0.y + p1.y) * cross;
  }

  if (Math.abs(twiceArea) < 1e-5) {
    return { area: 0, cx: poly[0].x, cy: poly[0].y };
  }

  return {
    area: Math.abs(twiceArea) * 0.5,
    cx: cxSum / (3 * twiceArea),
    cy: cySum / (3 * twiceArea),
  };
}

export const VoronoiTessellation: React.FC<VoronoiTessellationProps> = ({
  seedCount = 24,
  showWireframe = true,
  showSites = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [localSeed, setLocalSeed] = useState<number>(1);
  const [relaxCount, setRelaxCount] = useState<number>(0);

  const safeSeeds = Math.round(clamp(finiteOr(seedCount, 24), 6, 72));

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const telemetryRef = useRef<HTMLSpanElement | null>(null);
  const lloydStepRef = useRef<(() => void) | null>(null);
  const reseedRef = useRef<((seed: number) => void) | null>(null);
  const renderNowRef = useRef<(() => void) | null>(null);

  const configRef = useRef({
    seedCount: safeSeeds,
    showWireframe,
    showSites,
    accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  });

  configRef.current = {
    seedCount: safeSeeds,
    showWireframe,
    showSites,
    accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  };

  useEffect(() => {
    setRelaxCount(0);
    reseedRef.current?.(203 + replayKey * 41 + localSeed * 29);
  }, [replayKey, localSeed]);

  useEffect(() => {
    renderNowRef.current?.();
  }, [safeSeeds, showWireframe, showSites, accentColor]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 600);
    let height = Math.max(1, container.clientHeight || 320);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let sites: SeedSite[] = createSites(configRef.current.seedCount, width, height, 203);
    let idleClock = 0;

    const cursorSite = {
      inside: false,
      x: width * 0.5,
      y: height * 0.5,
      targetX: width * 0.5,
      targetY: height * 0.5,
    };

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReducedMotion = Boolean(motionMq?.matches);

    const syncSize = () => {
      const prevW = width;
      const prevH = height;
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width || container.clientWidth || 600));
      height = Math.max(1, Math.floor(rect.height || container.clientHeight || 320));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (prevW > 1 && prevH > 1 && (prevW !== width || prevH !== height)) {
        const sx = width / prevW;
        const sy = height / prevH;
        for (let i = 0; i < sites.length; i += 1) {
          sites[i].x *= sx;
          sites[i].y *= sy;
          sites[i].tx *= sx;
          sites[i].ty *= sy;
        }
        cursorSite.x *= sx;
        cursorSite.y *= sy;
        cursorSite.targetX *= sx;
        cursorSite.targetY *= sy;
      }

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    const computeCells = () => {
      const allPoints: Array<{ x: number; y: number; isCursor: boolean; tone: number }> = [
        { x: cursorSite.x, y: cursorSite.y, isCursor: true, tone: 1 },
        ...sites.map((s) => ({ x: s.x, y: s.y, isCursor: false, tone: s.tone })),
      ];

      const bounds: Vec2[] = [
        { x: 0, y: 0 },
        { x: width, y: 0 },
        { x: width, y: height },
        { x: 0, y: height },
      ];

      return allPoints.map((site, idx) => {
        let poly = bounds;
        for (let j = 0; j < allPoints.length; j += 1) {
          if (idx === j) continue;
          const other = allPoints[j];
          poly = clipCellHalfPlane(poly, site.x, site.y, other.x, other.y);
          if (poly.length < 3) break;
        }
        const metrics = computePolygonMetrics(poly);
        return {
          ...site,
          poly,
          area: metrics.area,
          cx: metrics.cx,
          cy: metrics.cy,
        };
      });
    };

    const drawFrame = () => {
      const cfg = configRef.current;
      const { r, g, b: bl } = cfg.accentRgb;

      // Keep site count synced with prop
      if (sites.length < cfg.seedCount) {
        const extra = createSites(cfg.seedCount - sites.length, width, height, 619 + sites.length * 13);
        sites.push(...extra);
      } else if (sites.length > cfg.seedCount) {
        sites.length = cfg.seedCount;
      }

      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);

      const cells = computeCells();
      const maxDist = Math.max(80, Math.hypot(width, height) * 0.48);

      // Fill Voronoi polygons
      for (let i = 0; i < cells.length; i += 1) {
        const cell = cells[i];
        if (cell.poly.length < 3) continue;

        ctx.beginPath();
        ctx.moveTo(cell.poly[0].x, cell.poly[0].y);
        for (let v = 1; v < cell.poly.length; v += 1) {
          ctx.lineTo(cell.poly[v].x, cell.poly[v].y);
        }
        ctx.closePath();

        if (cell.isCursor) {
          const grad = ctx.createRadialGradient(
            cell.x,
            cell.y,
            2,
            cell.x,
            cell.y,
            Math.max(40, Math.sqrt(cell.area) * 0.9),
          );
          grad.addColorStop(0, `rgba(${r}, ${g}, ${bl}, 0.28)`);
          grad.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 0.08)`);
          ctx.fillStyle = grad;
        } else {
          const dist = Math.hypot(cell.x - cursorSite.x, cell.y - cursorSite.y);
          const prox = clamp(1 - dist / maxDist, 0, 1);
          const shade = 11 + cell.tone * 7 + prox * 12;
          const mixR = Math.round(shade + prox * (r - shade) * 0.16);
          const mixG = Math.round(shade + 2 + prox * (g - shade) * 0.16);
          const mixB = Math.round(shade + 6 + prox * (bl - shade) * 0.2);
          ctx.fillStyle = `rgb(${mixR}, ${mixG}, ${mixB})`;
        }
        ctx.fill();

        if (cfg.showWireframe) {
          ctx.strokeStyle = cell.isCursor
            ? `rgba(${r}, ${g}, ${bl}, 0.85)`
            : 'rgba(42, 47, 64, 0.9)';
          ctx.lineWidth = cell.isCursor ? 1.5 : 1;
          ctx.stroke();
        }
      }

      // Draw seed sites and cursor site marker
      if (cfg.showSites) {
        for (let i = 0; i < cells.length; i += 1) {
          const cell = cells[i];
          if (cell.isCursor) {
            ctx.strokeStyle = `rgba(${r}, ${g}, ${bl}, 0.75)`;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(cell.x, cell.y, 7, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = '#ECEEF2';
            ctx.beginPath();
            ctx.arc(cell.x, cell.y, 2.5, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = '#636875';
            ctx.beginPath();
            ctx.arc(cell.x, cell.y, 1.9, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (telemetryRef.current) {
        telemetryRef.current.textContent = `${cells.length} cells (${sites.length} + cursor)`;
      }
    };

    lloydStepRef.current = () => {
      const cells = computeCells();
      // Skip index 0 (cursor site); relax static sites toward cell centroids
      for (let i = 1; i < cells.length; i += 1) {
        const site = sites[i - 1];
        const cell = cells[i];
        if (!site || cell.area <= 1) continue;
        site.tx = clamp(cell.cx, 12, Math.max(13, width - 12));
        site.ty = clamp(cell.cy, 12, Math.max(13, height - 12));
        if (isReducedMotion) {
          site.x = site.tx;
          site.y = site.ty;
        }
      }
      drawFrame();
    };

    reseedRef.current = (seed: number) => {
      sites = createSites(configRef.current.seedCount, width, height, seed);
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

      if (!isReducedMotion) {
        idleClock += dt;
        const smooth = 1 - Math.exp(-12 * dt);
        if (!cursorSite.inside) {
          cursorSite.targetX = width * 0.5 + Math.cos(idleClock * 0.75) * width * 0.18;
          cursorSite.targetY = height * 0.5 + Math.sin(idleClock * 1.1) * height * 0.16;
        }
        cursorSite.x += (cursorSite.targetX - cursorSite.x) * smooth;
        cursorSite.y += (cursorSite.targetY - cursorSite.y) * smooth;

        const relaxSmooth = 1 - Math.exp(-9 * dt);
        for (let i = 0; i < sites.length; i += 1) {
          sites[i].x += (sites[i].tx - sites[i].x) * relaxSmooth;
          sites[i].y += (sites[i].ty - sites[i].y) * relaxSmooth;
        }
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
        for (let i = 0; i < sites.length; i += 1) {
          sites[i].x = sites[i].tx;
          sites[i].y = sites[i].ty;
        }
        drawFrame();
      } else if (rafId === 0) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };
    motionMq?.addEventListener('change', onMotionChange);

    const updatePointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      cursorSite.inside = true;
      cursorSite.targetX = clamp(e.clientX - rect.left, 4, Math.max(5, width - 4));
      cursorSite.targetY = clamp(e.clientY - rect.top, 4, Math.max(5, height - 4));
      if (isReducedMotion) {
        cursorSite.x = cursorSite.targetX;
        cursorSite.y = cursorSite.targetY;
        drawFrame();
      }
    };

    const onPointerLeave = () => {
      cursorSite.inside = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      updatePointer(e);
      // Plant a new static site on click if below max capacity
      if (sites.length < 72) {
        sites.push({
          x: cursorSite.targetX,
          y: cursorSite.targetY,
          tx: cursorSite.targetX,
          ty: cursorSite.targetY,
          tone: ((sites.length * 37) % 100) / 100,
        });
        drawFrame();
      }
    };

    canvas.addEventListener('pointermove', updatePointer);
    canvas.addEventListener('pointerenter', updatePointer);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('pointerdown', onPointerDown);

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
      canvas.removeEventListener('pointermove', updatePointer);
      canvas.removeEventListener('pointerenter', updatePointer);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  const handleLloydStep = () => {
    setRelaxCount((n) => n + 1);
    lloydStepRef.current?.();
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Hexagon className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Voronoi Tessellation
          </span>
        </div>
        <span
          ref={telemetryRef}
          className="font-mono text-[11px] tabular-nums text-[#9499A6]"
        >
          {safeSeeds + 1} cells
        </span>
      </div>

      <div
        ref={containerRef}
        className="relative h-[280px] sm:h-[320px] w-full select-none overflow-hidden bg-[#0A0B0E]"
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full cursor-crosshair"
          aria-label="Real-time Voronoi cell tessellation diagram"
        />
        <div className="pointer-events-none absolute right-3 bottom-2.5 font-mono text-[10px] text-[#636875]">
          Move cursor as live seed · Click to drop site
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
          Lloyd Passes: {relaxCount}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleLloydStep}
            className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] text-[#ECEEF2] transition-colors cursor-pointer"
            style={{
              borderColor: accentColor,
              backgroundColor: `${accentColor}22`,
            }}
          >
            <Sparkles className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.7} />
            <span>Lloyd Step</span>
          </button>

          <button
            type="button"
            onClick={() => setLocalSeed((s) => s + 1)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" strokeWidth={1.6} />
            <span>Reseed</span>
          </button>
        </div>
      </div>
    </div>
  );
};
