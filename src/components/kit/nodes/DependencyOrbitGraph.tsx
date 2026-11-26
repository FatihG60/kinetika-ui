import React, { useEffect, useRef, useState } from 'react';
import { Network, Pause, Play, RefreshCw } from 'lucide-react';

export interface DepNode {
  id: string;
  label: string;
  tier: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export interface DepEdge {
  from: string;
  to: string;
}

export interface DependencyOrbitGraphProps {
  /** Pairwise electrostatic repulsion constant keeping package nodes separated */
  repulsion?: number;
  /** Target spring rest length in pixels along directed dependency edges */
  springLength?: number;
  /** Per-frame velocity damping factor (0.80..0.94) */
  damping?: number;
  /** Draws directional arrowheads from dependent packages to their dependencies */
  showEdgeArrows?: boolean;
  /** Primary accent hex color for hovered root spotlight and UI icons */
  accentColor?: string;
  /** Incrementing key that reseeds node positions and restarts settling */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

const RAW_PACKAGES: Array<{ id: string; label: string; tier: number; radius: number }> = [
  { id: 'studio', label: '@kinetika/studio', tier: 0, radius: 11 },
  { id: 'nodes', label: '@kinetika/nodes', tier: 1, radius: 10 },
  { id: 'motion', label: '@kinetika/motion', tier: 1, radius: 10 },
  { id: 'canvas', label: '@kinetika/canvas', tier: 1, radius: 9.5 },
  { id: 'svg', label: '@kinetika/svg', tier: 2, radius: 9 },
  { id: 'tokens', label: '@kinetika/tokens', tier: 2, radius: 8.5 },
  { id: 'bezier', label: 'bezier-math', tier: 2, radius: 8.5 },
  { id: 'rk4', label: 'spring-rk4', tier: 2, radius: 8.5 },
  { id: 'dpr', label: 'dpr-scale', tier: 2, radius: 8.5 },
  { id: 'raf', label: 'raf-loop', tier: 3, radius: 8 },
  { id: 'color', label: 'color-space', tier: 3, radius: 8 },
];

const RAW_EDGES: DepEdge[] = [
  { from: 'studio', to: 'nodes' },
  { from: 'studio', to: 'motion' },
  { from: 'studio', to: 'canvas' },
  { from: 'studio', to: 'tokens' },
  { from: 'nodes', to: 'svg' },
  { from: 'nodes', to: 'motion' },
  { from: 'nodes', to: 'bezier' },
  { from: 'motion', to: 'rk4' },
  { from: 'motion', to: 'raf' },
  { from: 'canvas', to: 'dpr' },
  { from: 'canvas', to: 'raf' },
  { from: 'canvas', to: 'color' },
  { from: 'svg', to: 'bezier' },
  { from: 'svg', to: 'tokens' },
  { from: 'rk4', to: 'raf' },
  { from: 'dpr', to: 'color' },
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function finiteOr(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

function parseHexRgb(hex: string): HexRgb {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 6 || clean.length === 8) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  }
  return { r: 59, g: 130, b: 246 };
}

function createSeededNodes(width: number, height: number, seedOffset: number): DepNode[] {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const rx = Math.max(80, width * 0.34);
  const ry = Math.max(60, height * 0.32);

  return RAW_PACKAGES.map((pkg, idx) => {
    const angle = (idx / RAW_PACKAGES.length) * Math.PI * 2 + seedOffset * 0.85;
    const tierFrac = 0.28 + (pkg.tier / 3) * 0.72;
    const jitter = ((idx * 37 + seedOffset * 19) % 11) - 5;
    return {
      id: pkg.id,
      label: pkg.label,
      tier: pkg.tier,
      x: clamp(cx + Math.cos(angle) * rx * tierFrac + jitter * 2.5, 42, Math.max(46, width - 42)),
      y: clamp(cy + Math.sin(angle) * ry * tierFrac + jitter * 2, 30, Math.max(34, height - 30)),
      vx: 0,
      vy: 0,
      radius: pkg.radius,
    };
  });
}

function computeTransitiveGraph(rootId: string | null): {
  direct: Set<string>;
  transitive: Set<string>;
  activeEdges: Set<number>;
} {
  const direct = new Set<string>();
  const transitive = new Set<string>();
  const activeEdges = new Set<number>();
  if (!rootId) return { direct, transitive, activeEdges };

  const queue: Array<{ id: string; depth: number }> = [{ id: rootId, depth: 0 }];
  const visited = new Set<string>([rootId]);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (let i = 0; i < RAW_EDGES.length; i += 1) {
      const edge = RAW_EDGES[i];
      if (edge.from === curr.id) {
        activeEdges.add(i);
        if (curr.depth === 0) {
          direct.add(edge.to);
        } else {
          transitive.add(edge.to);
        }
        if (!visited.has(edge.to)) {
          visited.add(edge.to);
          queue.push({ id: edge.to, depth: curr.depth + 1 });
        }
      }
    }
  }

  for (const d of direct) {
    transitive.delete(d);
  }
  return { direct, transitive, activeEdges };
}

export const DependencyOrbitGraph: React.FC<DependencyOrbitGraphProps> = ({
  repulsion = 2400,
  springLength = 88,
  damping = 0.88,
  showEdgeArrows = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeRepulsion = clamp(finiteOr(repulsion, 2400), 600, 6000);
  const safeSpring = clamp(finiteOr(springLength, 88), 40, 160);
  const safeDamping = clamp(finiteOr(damping, 0.88), 0.7, 0.97);

  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [reseedNonce, setReseedNonce] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const statusRef = useRef<HTMLSpanElement | null>(null);
  const reseedActionRef = useRef<((seed: number) => void) | null>(null);
  const renderNowRef = useRef<(() => void) | null>(null);

  const configRef = useRef({
    repulsion: safeRepulsion,
    springLength: safeSpring,
    damping: safeDamping,
    showEdgeArrows,
    isPaused,
    accentColor,
    accentRgb: parseHexRgb(accentColor),
  });

  configRef.current = {
    repulsion: safeRepulsion,
    springLength: safeSpring,
    damping: safeDamping,
    showEdgeArrows,
    isPaused,
    accentColor,
    accentRgb: parseHexRgb(accentColor),
  };

  useEffect(() => {
    reseedActionRef.current?.(replayKey + reseedNonce);
  }, [replayKey, reseedNonce]);

  useEffect(() => {
    renderNowRef.current?.();
  }, [safeRepulsion, safeSpring, safeDamping, showEdgeArrows, isPaused, accentColor]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 600);
    let height = Math.max(1, container.clientHeight || 310);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let nodes: DepNode[] = createSeededNodes(width, height, 0);
    const nodeIndex = new Map<string, number>();
    for (let i = 0; i < nodes.length; i += 1) {
      nodeIndex.set(nodes[i].id, i);
    }

    let hoveredIdx: number | null = null;
    let dragIdx: number | null = null;
    let pointerX = 0;
    let pointerY = 0;

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReduced = Boolean(motionMq?.matches);

    const syncSize = () => {
      const prevW = width;
      const prevH = height;
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width || container.clientWidth || 600));
      height = Math.max(1, Math.floor(rect.height || container.clientHeight || 310));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (prevW > 1 && prevH > 1 && (prevW !== width || prevH !== height)) {
        const dx = (width - prevW) * 0.5;
        const dy = (height - prevH) * 0.5;
        for (let i = 0; i < nodes.length; i += 1) {
          nodes[i].x = clamp(nodes[i].x + dx, 40, Math.max(44, width - 40));
          nodes[i].y = clamp(nodes[i].y + dy, 28, Math.max(32, height - 28));
        }
      }

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    const stepPhysics = (dt: number) => {
      const cfg = configRef.current;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const nCount = nodes.length;
      const fx = new Float64Array(nCount);
      const fy = new Float64Array(nCount);

      // Pairwise Coulomb repulsion
      for (let i = 0; i < nCount; i += 1) {
        for (let j = i + 1; j < nCount; j += 1) {
          let dx = nodes[i].x - nodes[j].x;
          let dy = nodes[i].y - nodes[j].y;
          let distSq = dx * dx + dy * dy;
          if (distSq < 16) {
            dx = (i - j) * 0.4 + 0.5;
            dy = ((i + j) % 3) - 1;
            distSq = dx * dx + dy * dy + 16;
          }
          const dist = Math.sqrt(distSq);
          const force = Math.min(950, cfg.repulsion / (distSq + 140));
          const ux = (dx / dist) * force;
          const uy = (dy / dist) * force;
          fx[i] += ux;
          fy[i] += uy;
          fx[j] -= ux;
          fy[j] -= uy;
        }
      }

      // Hooke spring attraction along dependency edges
      const kSpring = 15;
      for (let e = 0; e < RAW_EDGES.length; e += 1) {
        const edge = RAW_EDGES[e];
        const iA = nodeIndex.get(edge.from);
        const iB = nodeIndex.get(edge.to);
        if (iA === undefined || iB === undefined) continue;
        const a = nodes[iA];
        const b = nodes[iB];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const disp = dist - cfg.springLength;
        const f = kSpring * disp;
        const ux = (dx / dist) * f;
        const uy = (dy / dist) * f;
        fx[iA] += ux;
        fy[iA] += uy;
        fx[iB] -= ux;
        fy[iB] -= uy;
      }

      // Gentle center anchor + hierarchical tier pull
      const dampFactor = Math.pow(cfg.damping, dt * 60);
      for (let i = 0; i < nCount; i += 1) {
        const node = nodes[i];
        if (dragIdx === i) {
          node.x = clamp(pointerX, 42, Math.max(46, width - 42));
          node.y = clamp(pointerY, 26, Math.max(30, height - 26));
          node.vx = 0;
          node.vy = 0;
          continue;
        }

        const pullX = (cx - node.x) * 1.15;
        const pullY = (cy - node.y) * 1.45;
        fx[i] += pullX;
        fy[i] += pullY;

        node.vx = (node.vx + fx[i] * dt) * dampFactor;
        node.vy = (node.vy + fy[i] * dt) * dampFactor;

        const spd = Math.hypot(node.vx, node.vy);
        if (!Number.isFinite(spd) || spd > 420) {
          const scale = Number.isFinite(spd) && spd > 0 ? 420 / spd : 0;
          node.vx *= scale;
          node.vy *= scale;
        }

        node.x = clamp(node.x + node.vx * dt, 42, Math.max(46, width - 42));
        node.y = clamp(node.y + node.vy * dt, 26, Math.max(30, height - 26));
      }
    };

    const drawFrame = () => {
      const cfg = configRef.current;
      const { r, g, b } = cfg.accentRgb;

      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);

      // Subtle dot grid
      ctx.fillStyle = '#141824';
      for (let gx = 20; gx < width; gx += 24) {
        for (let gy = 20; gy < height; gy += 24) {
          ctx.fillRect(gx, gy, 1.2, 1.2);
        }
      }

      const activeId = hoveredIdx !== null ? nodes[hoveredIdx]?.id ?? null : null;
      const spotlight = computeTransitiveGraph(activeId);
      const hasSpotlight = activeId !== null;

      // Draw Edges
      for (let i = 0; i < RAW_EDGES.length; i += 1) {
        const edge = RAW_EDGES[i];
        const iA = nodeIndex.get(edge.from);
        const iB = nodeIndex.get(edge.to);
        if (iA === undefined || iB === undefined) continue;
        const a = nodes[iA];
        const b = nodes[iB];

        const isActiveEdge = spotlight.activeEdges.has(i);
        const alpha = hasSpotlight ? (isActiveEdge ? 0.92 : 0.12) : 0.52;
        ctx.strokeStyle =
          hasSpotlight && isActiveEdge
            ? `rgba(${r}, ${g}, ${b}, ${alpha})`
            : `rgba(66, 74, 96, ${alpha})`;
        ctx.lineWidth = hasSpotlight && isActiveEdge ? 1.8 : 1.15;

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        if (cfg.showEdgeArrows) {
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist > b.radius + 8) {
            const ang = Math.atan2(dy, dx);
            const tipX = b.x - (dx / dist) * (b.radius + 3);
            const tipY = b.y - (dy / dist) * (b.radius + 3);
            ctx.fillStyle =
              hasSpotlight && isActiveEdge
                ? `rgba(${r}, ${g}, ${b}, 0.95)`
                : `rgba(100, 108, 128, ${hasSpotlight ? 0.14 : 0.65})`;
            ctx.beginPath();
            ctx.moveTo(tipX, tipY);
            ctx.lineTo(tipX - Math.cos(ang - 0.42) * 6, tipY - Math.sin(ang - 0.42) * 6);
            ctx.lineTo(tipX - Math.cos(ang + 0.42) * 6, tipY - Math.sin(ang + 0.42) * 6);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Draw Nodes & Labels
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < nodes.length; i += 1) {
        const node = nodes[i];
        const isRoot = activeId === node.id;
        const isDirect = spotlight.direct.has(node.id);
        const isTransitive = spotlight.transitive.has(node.id);
        const isLit = !hasSpotlight || isRoot || isDirect || isTransitive;

        let stroke = '#2A2F40';
        let fill = '#161922';
        if (isRoot) {
          stroke = cfg.accentColor;
          fill = '#1B2436';
        } else if (isDirect) {
          stroke = '#22C55E';
          fill = '#12221A';
        } else if (isTransitive) {
          stroke = '#60A5FA';
          fill = '#131D2E';
        } else if (!hasSpotlight && node.tier === 0) {
          stroke = cfg.accentColor;
        }

        const alpha = isLit ? 1 : 0.22;
        ctx.save();
        ctx.globalAlpha = alpha;

        if (isRoot || isDirect) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius + 5, 0, Math.PI * 2);
          ctx.fillStyle = isRoot
            ? `rgba(${r}, ${g}, ${b}, 0.22)`
            : 'rgba(34, 197, 94, 0.18)';
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = isRoot ? 2.2 : 1.5;
        ctx.strokeStyle = stroke;
        ctx.stroke();

        // Core dot
        ctx.beginPath();
        ctx.arc(node.x, node.y, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = isRoot ? cfg.accentColor : isDirect ? '#22C55E' : '#ECEEF2';
        ctx.fill();

        // Package label pill below node
        const labelW = ctx.measureText(node.label).width + 12;
        const labelY = node.y + node.radius + 11;
        ctx.fillStyle = 'rgba(10, 11, 14, 0.88)';
        ctx.fillRect(node.x - labelW / 2, labelY - 7, labelW, 14);
        ctx.strokeStyle = isRoot ? stroke : 'rgba(30, 34, 48, 0.9)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(node.x - labelW / 2, labelY - 7, labelW, 14);

        ctx.fillStyle = isLit ? '#ECEEF2' : '#636875';
        ctx.fillText(node.label, node.x, labelY + 0.5);
        ctx.restore();
      }

      if (statusRef.current) {
        if (activeId) {
          statusRef.current.textContent = `${activeId} · ${spotlight.direct.size} direct · ${spotlight.transitive.size} transitive deps`;
        } else {
          statusRef.current.textContent = `${nodes.length} packages · ${RAW_EDGES.length} edges`;
        }
      }
    };

    const settleInitial = () => {
      for (let k = 0; k < 90; k += 1) {
        stepPhysics(0.016);
      }
      drawFrame();
    };

    reseedActionRef.current = (seed: number) => {
      nodes = createSeededNodes(width, height, seed);
      nodeIndex.clear();
      for (let i = 0; i < nodes.length; i += 1) {
        nodeIndex.set(nodes[i].id, i);
      }
      if (isReduced) {
        settleInitial();
      } else {
        drawFrame();
      }
    };

    renderNowRef.current = () => {
      drawFrame();
    };

    if (isReduced) {
      settleInitial();
    } else {
      for (let k = 0; k < 24; k += 1) {
        stepPhysics(0.016);
      }
      drawFrame();
    }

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

      if (!isReduced && !configRef.current.isPaused) {
        stepPhysics(dt);
      }
      drawFrame();

      if (!isReduced) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const onVis = () => {
      if (!document.hidden) lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVis);

    const onMotion = () => {
      isReduced = Boolean(motionMq?.matches);
      if (isReduced) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        settleInitial();
      } else if (rafId === 0) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };
    motionMq?.addEventListener('change', onMotion);

    const hitTest = (x: number, y: number): number | null => {
      let best: number | null = null;
      let bestDist = 22;
      for (let i = 0; i < nodes.length; i += 1) {
        const d = Math.hypot(nodes[i].x - x, nodes[i].y - y);
        if (d <= nodes[i].radius + 11 && d < bestDist) {
          best = i;
          bestDist = d;
        }
      }
      return best;
    };

    const getPos = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      const pos = getPos(e);
      pointerX = pos.x;
      pointerY = pos.y;
      const hit = hitTest(pos.x, pos.y);
      hoveredIdx = hit;
      if (hit !== null) {
        dragIdx = hit;
        canvas.setPointerCapture?.(e.pointerId);
      }
      drawFrame();
    };

    const onPointerMove = (e: PointerEvent) => {
      const pos = getPos(e);
      pointerX = pos.x;
      pointerY = pos.y;
      if (dragIdx !== null) {
        nodes[dragIdx].x = clamp(pos.x, 42, Math.max(46, width - 42));
        nodes[dragIdx].y = clamp(pos.y, 26, Math.max(30, height - 26));
        drawFrame();
        return;
      }
      const hit = hitTest(pos.x, pos.y);
      if (hit !== hoveredIdx) {
        hoveredIdx = hit;
        canvas.style.cursor = hit !== null ? 'grab' : 'default';
        if (isReduced || configRef.current.isPaused) {
          drawFrame();
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (dragIdx !== null) {
        dragIdx = null;
        if (canvas.hasPointerCapture?.(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
        drawFrame();
      }
    };

    const onPointerLeave = () => {
      if (dragIdx === null && hoveredIdx !== null) {
        hoveredIdx = null;
        canvas.style.cursor = 'default';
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

    if (!isReduced) {
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      motionMq?.removeEventListener('change', onMotion);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Network className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Dependency Orbit // Force Graph
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
          >
            {isPaused ? (
              <>
                <Play className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.7} />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Pause className="h-3 w-3 text-[#9499A6]" strokeWidth={1.7} />
                <span>Pause</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setReseedNonce((n) => n + 1)}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" strokeWidth={1.6} />
            <span>Reseed</span>
          </button>
        </div>
      </div>

      {/* Canvas Force Field */}
      <div
        ref={containerRef}
        className="relative h-[280px] sm:h-[310px] w-full select-none overflow-hidden bg-[#0A0B0E]"
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full touch-none"
          aria-label="Force-directed package dependency graph"
        />
        <div className="pointer-events-none absolute top-2.5 left-3 flex items-center gap-3 font-mono text-[9.5px] text-[#9499A6]">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: accentColor }} />
            <span>Root</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
            <span>Direct</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#60A5FA]" />
            <span>Transitive</span>
          </span>
        </div>
      </div>

      {/* Footer Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5 font-mono text-[10.5px]">
        <span ref={statusRef} className="tabular-nums text-[#9499A6]">
          11 packages · 16 edges
        </span>
        <span className="text-[#636875]">
          Hover node for transitive deps · Drag any package
        </span>
      </div>
    </div>
  );
};
