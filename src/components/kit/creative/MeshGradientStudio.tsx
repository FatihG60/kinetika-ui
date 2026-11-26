import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Eye, EyeOff, Layers, Shuffle } from 'lucide-react';

export type MeshPaletteId =
  | 'obsidian-cobalt'
  | 'emerald-abyss'
  | 'amber-nocturne'
  | 'violet-slate';

export interface MeshGradientStudioProps {
  /** Curated dark-mode mesh gradient color palette */
  palette?: MeshPaletteId;
  /** Number of draggable organic color control nodes (4 to 6) */
  nodeCount?: number;
  /** Gaussian diffusion radius percentage controlling blend softness */
  diffusion?: number;
  /** Film grain intensity percentage overlaid across the canvas */
  grainIntensity?: number;
  /** Enables subtle ambient orbital drift of control nodes */
  autoDrift?: boolean;
  /** Primary accent color used for UI highlights and active node rings */
  accentColor?: string;
  /** Incrementing key that resets node positions to the palette layout */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface MeshNode {
  x: number;
  y: number;
  ax: number;
  ay: number;
  phaseX: number;
  phaseY: number;
  color: string;
  rgb: { r: number; g: number; b: number };
}

interface PaletteDef {
  id: MeshPaletteId;
  label: string;
  baseHex: string;
  colors: string[];
}

const PALETTES: Record<MeshPaletteId, PaletteDef> = {
  'obsidian-cobalt': {
    id: 'obsidian-cobalt',
    label: 'Cobalt',
    baseHex: '#090C14',
    colors: ['#1D4ED8', '#3B82F6', '#0F766E', '#38BDF8', '#1E1B4B', '#2563EB'],
  },
  'emerald-abyss': {
    id: 'emerald-abyss',
    label: 'Emerald',
    baseHex: '#071014',
    colors: ['#059669', '#10B981', '#0D9488', '#0284C7', '#134E4A', '#22C55E'],
  },
  'amber-nocturne': {
    id: 'amber-nocturne',
    label: 'Amber',
    baseHex: '#100B09',
    colors: ['#B45309', '#F59E0B', '#DC2626', '#7C2D12', '#1D4ED8', '#EA580C'],
  },
  'violet-slate': {
    id: 'violet-slate',
    label: 'Violet',
    baseHex: '#0B0914',
    colors: ['#4F46E5', '#7C3AED', '#2563EB', '#0EA5E9', '#312E81', '#8B5CF6'],
  },
};

const PALETTE_ORDER: MeshPaletteId[] = [
  'obsidian-cobalt',
  'emerald-abyss',
  'amber-nocturne',
  'violet-slate',
];

const DEFAULT_ANCHORS: Array<{ x: number; y: number }> = [
  { x: 0.22, y: 0.28 },
  { x: 0.76, y: 0.24 },
  { x: 0.52, y: 0.56 },
  { x: 0.2, y: 0.78 },
  { x: 0.82, y: 0.74 },
  { x: 0.46, y: 0.18 },
];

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

function createPrng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildNodes(paletteId: MeshPaletteId, count: number, seed: number): MeshNode[] {
  const pal = PALETTES[paletteId];
  const rand = createPrng(seed);
  const useRandom = seed > 1;
  const list: MeshNode[] = [];
  for (let i = 0; i < count; i += 1) {
    const baseAnchor = DEFAULT_ANCHORS[i % DEFAULT_ANCHORS.length];
    const x = useRandom ? 0.14 + rand() * 0.72 : baseAnchor.x;
    const y = useRandom ? 0.16 + rand() * 0.68 : baseAnchor.y;
    const color = pal.colors[i % pal.colors.length];
    list.push({
      x,
      y,
      ax: x,
      ay: y,
      phaseX: i * 1.37 + rand() * 1.5,
      phaseY: i * 2.11 + rand() * 1.5,
      color,
      rgb: parseHexRgb(color),
    });
  }
  return list;
}

export const MeshGradientStudio: React.FC<MeshGradientStudioProps> = ({
  palette = 'obsidian-cobalt',
  nodeCount = 5,
  diffusion = 75,
  grainIntensity = 14,
  autoDrift = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safePalette: MeshPaletteId = PALETTES[palette] ? palette : 'obsidian-cobalt';
  const safeCount = clamp(Math.round(finiteOr(nodeCount, 5)), 4, 6);
  const safeDiffusion = clamp(Math.round(finiteOr(diffusion, 75)), 30, 100);
  const safeGrain = clamp(Math.round(finiteOr(grainIntensity, 14)), 0, 36);

  const [activePalette, setActivePalette] = useState<MeshPaletteId>(safePalette);
  const [localDiffusion, setLocalDiffusion] = useState<number>(safeDiffusion);
  const [localGrain, setLocalGrain] = useState<number>(safeGrain);
  const [showNodes, setShowNodes] = useState<boolean>(true);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [seedCounter, setSeedCounter] = useState<number>(1);
  const [cssNodesSnapshot, setCssNodesSnapshot] = useState<
    Array<{ x: number; y: number; color: string }>
  >(() =>
    buildNodes(safePalette, safeCount, 1).map((n) => ({
      x: n.x,
      y: n.y,
      color: n.color,
    })),
  );
  const [copiedCss, setCopiedCss] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const nodesRef = useRef<MeshNode[]>(buildNodes(safePalette, safeCount, 1));
  const dragIdxRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const drawOnceRef = useRef<(() => void) | null>(null);

  const configRef = useRef({
    palette: activePalette,
    nodeCount: safeCount,
    diffusion: localDiffusion,
    grain: localGrain,
    autoDrift,
    showNodes,
    selectedIdx,
    accentColor,
  });

  configRef.current = {
    palette: activePalette,
    nodeCount: safeCount,
    diffusion: localDiffusion,
    grain: localGrain,
    autoDrift,
    showNodes,
    selectedIdx,
    accentColor,
  };

  useEffect(() => {
    setActivePalette(safePalette);
  }, [safePalette]);

  useEffect(() => {
    setLocalDiffusion(safeDiffusion);
  }, [safeDiffusion]);

  useEffect(() => {
    setLocalGrain(safeGrain);
  }, [safeGrain]);

  useEffect(() => {
    const nextNodes = buildNodes(activePalette, safeCount, seedCounter + replayKey * 19);
    nodesRef.current = nextNodes;
    setSelectedIdx((idx) => Math.min(idx, nextNodes.length - 1));
    setCssNodesSnapshot(nextNodes.map((n) => ({ x: n.x, y: n.y, color: n.color })));
    drawOnceRef.current?.();
  }, [activePalette, safeCount, seedCounter, replayKey]);

  useEffect(() => {
    drawOnceRef.current?.();
  }, [localDiffusion, localGrain, showNodes, selectedIdx, accentColor]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    // Low-resolution offscreen buffer for fast Gaussian RBF organic mesh blending
    const meshW = 96;
    const meshH = 56;
    const meshCanvas = document.createElement('canvas');
    meshCanvas.width = meshW;
    meshCanvas.height = meshH;
    const meshCtx = meshCanvas.getContext('2d');
    const meshImg = meshCtx ? meshCtx.createImageData(meshW, meshH) : null;

    // Deterministic tileable film grain pattern
    const grainSize = 128;
    const grainCanvas = document.createElement('canvas');
    grainCanvas.width = grainSize;
    grainCanvas.height = grainSize;
    const grainCtx = grainCanvas.getContext('2d');
    if (grainCtx) {
      const gImg = grainCtx.createImageData(grainSize, grainSize);
      const rand = createPrng(9173);
      for (let i = 0; i < gImg.data.length; i += 4) {
        const v = Math.floor(rand() * 255);
        gImg.data[i] = v;
        gImg.data[i + 1] = v;
        gImg.data[i + 2] = v;
        gImg.data[i + 3] = 255;
      }
      grainCtx.putImageData(gImg, 0, 0);
    }
    const grainPattern = grainCtx ? ctx.createPattern(grainCanvas, 'repeat') : null;

    let width = Math.max(1, container.clientWidth || 600);
    let height = Math.max(1, container.clientHeight || 280);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let driftClock = 0;

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReducedMotion = Boolean(motionMq?.matches);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width || container.clientWidth || 600));
      height = Math.max(1, Math.floor(rect.height || container.clientHeight || 280));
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
      const nodes = nodesRef.current;
      const baseRgb = parseHexRgb(PALETTES[cfg.palette].baseHex);

      // Gaussian spread inversely scaled by diffusion slider
      const sigma = 0.14 + (cfg.diffusion / 100) * 0.42;
      const invTwoSigmaSq = 1 / (2 * sigma * sigma);
      const baseWeight = 0.22;

      if (meshCtx && meshImg) {
        const data = meshImg.data;
        let ptr = 0;
        for (let py = 0; py < meshH; py += 1) {
          const ny = py / (meshH - 1);
          for (let px = 0; px < meshW; px += 1) {
            const nx = px / (meshW - 1);
            let sumW = baseWeight;
            let accR = baseRgb.r * baseWeight;
            let accG = baseRgb.g * baseWeight;
            let accB = baseRgb.b * baseWeight;

            for (let i = 0; i < nodes.length; i += 1) {
              const node = nodes[i];
              const dx = nx - node.x;
              const dy = (ny - node.y) * 0.85;
              const d2 = dx * dx + dy * dy;
              const w = Math.exp(-d2 * invTwoSigmaSq);
              sumW += w;
              accR += node.rgb.r * w;
              accG += node.rgb.g * w;
              accB += node.rgb.b * w;
            }

            data[ptr] = clamp(Math.round(accR / sumW), 0, 255);
            data[ptr + 1] = clamp(Math.round(accG / sumW), 0, 255);
            data[ptr + 2] = clamp(Math.round(accB / sumW), 0, 255);
            data[ptr + 3] = 255;
            ptr += 4;
          }
        }
        meshCtx.putImageData(meshImg, 0, 0);
      }

      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(meshCanvas, 0, 0, width, height);

      // Subtle dark edge vignette for crisp Operate Mode integration
      const vig = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.25,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.78,
      );
      vig.addColorStop(0, 'rgba(10, 11, 14, 0)');
      vig.addColorStop(1, 'rgba(10, 11, 14, 0.34)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);

      // Film grain overlay
      if (grainPattern && cfg.grain > 0) {
        ctx.save();
        ctx.globalAlpha = (cfg.grain / 100) * 0.32;
        ctx.globalCompositeOperation = 'overlay';
        ctx.fillStyle = grainPattern;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      // Draggable Control Node Handles
      if (cfg.showNodes) {
        for (let i = 0; i < nodes.length; i += 1) {
          const node = nodes[i];
          const sx = node.x * width;
          const sy = node.y * height;
          const isSelected = i === cfg.selectedIdx;

          ctx.save();
          if (isSelected) {
            ctx.beginPath();
            ctx.arc(sx, sy, 14, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(236, 238, 242, 0.45)';
            ctx.lineWidth = 1.2;
            ctx.setLineDash([3, 3]);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          ctx.beginPath();
          ctx.arc(sx, sy, 8.5, 0, Math.PI * 2);
          ctx.fillStyle = node.color;
          ctx.fill();
          ctx.lineWidth = isSelected ? 2.2 : 1.5;
          ctx.strokeStyle = isSelected ? '#ECEEF2' : 'rgba(236, 238, 242, 0.65)';
          ctx.stroke();

          ctx.font = '600 9px monospace';
          ctx.fillStyle = '#ECEEF2';
          ctx.textAlign = 'center';
          ctx.fillText(`N${i + 1}`, sx, sy - 13);
          ctx.restore();
        }
      }
    };

    drawOnceRef.current = drawFrame;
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

      if (!isReducedMotion && configRef.current.autoDrift) {
        driftClock += dt;
        const nodes = nodesRef.current;
        for (let i = 0; i < nodes.length; i += 1) {
          if (dragIdxRef.current === i) continue;
          const n = nodes[i];
          n.x = clamp(n.ax + Math.sin(driftClock * 0.55 + n.phaseX) * 0.045, 0.06, 0.94);
          n.y = clamp(n.ay + Math.cos(driftClock * 0.48 + n.phaseY) * 0.05, 0.08, 0.92);
        }
      }

      drawFrame();
      if (!isReducedMotion) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const onVisibility = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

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

    const pointerToNorm = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return { nx: 0.5, ny: 0.5 };
      return {
        nx: clamp((clientX - rect.left) / rect.width, 0.04, 0.96),
        ny: clamp((clientY - rect.top) / rect.height, 0.06, 0.94),
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      const { nx, ny } = pointerToNorm(e.clientX, e.clientY);
      const nodes = nodesRef.current;
      let nearest = -1;
      let bestDist = Infinity;
      for (let i = 0; i < nodes.length; i += 1) {
        const d = Math.hypot((nodes[i].x - nx) * width, (nodes[i].y - ny) * height);
        if (d < bestDist) {
          bestDist = d;
          nearest = i;
        }
      }

      if (nearest >= 0 && bestDist <= 34) {
        dragIdxRef.current = nearest;
        setSelectedIdx(nearest);
        canvas.setPointerCapture(e.pointerId);
        nodes[nearest].x = nx;
        nodes[nearest].y = ny;
        nodes[nearest].ax = nx;
        nodes[nearest].ay = ny;
        drawFrame();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const idx = dragIdxRef.current;
      if (idx === null || !nodesRef.current[idx]) return;
      const { nx, ny } = pointerToNorm(e.clientX, e.clientY);
      nodesRef.current[idx].x = nx;
      nodesRef.current[idx].y = ny;
      nodesRef.current[idx].ax = nx;
      nodesRef.current[idx].ay = ny;
      drawFrame();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (dragIdxRef.current !== null) {
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
        dragIdxRef.current = null;
        setCssNodesSnapshot(
          nodesRef.current.map((n) => ({ x: n.x, y: n.y, color: n.color })),
        );
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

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
      document.removeEventListener('visibilitychange', onVisibility);
      motionMq?.removeEventListener('change', onMotionChange);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  const cssReadout = useMemo(() => {
    const baseHex = PALETTES[activePalette].baseHex;
    const radiusPct = Math.round(35 + (localDiffusion / 100) * 45);
    const layers = cssNodesSnapshot.map(
      (n) =>
        `radial-gradient(circle at ${Math.round(n.x * 100)}% ${Math.round(
          n.y * 100,
        )}%, ${n.color}CC 0%, transparent ${radiusPct}%)`,
    );
    return `background: ${layers.join(', ')}, ${baseHex};`;
  }, [activePalette, localDiffusion, cssNodesSnapshot]);

  const handleCopyCss = async () => {
    try {
      await navigator.clipboard.writeText(cssReadout);
      setCopiedCss(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedCss(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const activeNodeInfo = cssNodesSnapshot[selectedIdx];

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Layers className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.7} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Mesh Gradient Studio
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {PALETTE_ORDER.map((id) => {
            const p = PALETTES[id];
            const active = activePalette === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActivePalette(id)}
                className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 font-mono text-[10px] transition-colors cursor-pointer ${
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
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: p.colors[1] }}
                />
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Canvas Viewport */}
      <div
        ref={containerRef}
        className="relative h-[250px] sm:h-[280px] w-full overflow-hidden bg-[#0A0B0E] select-none"
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full cursor-grab active:cursor-grabbing touch-none"
          aria-label="Interactive multi-node organic mesh gradient canvas"
        />

        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5 rounded border border-[#1E2230]/80 bg-[#0A0B0E]/75 px-2 py-1 font-mono text-[10px] text-[#9499A6] backdrop-blur-sm">
          <span>{safeCount} Nodes</span>
          {activeNodeInfo && (
            <>
              <span className="text-[#2A2F40]">|</span>
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: activeNodeInfo.color }}
              />
              <span className="tabular-nums text-[#ECEEF2]">
                N{selectedIdx + 1} ({Math.round(activeNodeInfo.x * 100)}%,{' '}
                {Math.round(activeNodeInfo.y * 100)}%)
              </span>
            </>
          )}
        </div>

        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowNodes((s) => !s)}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#0B0D13]/85 px-2 py-1 font-mono text-[10px] text-[#ECEEF2] backdrop-blur-sm transition-colors hover:border-[#363C50] cursor-pointer"
          >
            {showNodes ? (
              <Eye className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
            ) : (
              <EyeOff className="h-3 w-3 text-[#636875]" strokeWidth={1.6} />
            )}
            <span>Nodes</span>
          </button>

          <button
            type="button"
            onClick={() => setSeedCounter((s) => s + 1)}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#0B0D13]/85 px-2 py-1 font-mono text-[10px] text-[#ECEEF2] backdrop-blur-sm transition-colors hover:border-[#363C50] cursor-pointer"
          >
            <Shuffle className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
            <span>Randomize</span>
          </button>
        </div>
      </div>

      {/* Inline Sliders & CSS Readout */}
      <div className="space-y-3 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between font-mono text-[10.5px]">
              <span className="text-[#9499A6]">Diffusion Blur</span>
              <span className="tabular-nums text-[#ECEEF2]">{localDiffusion}%</span>
            </div>
            <input
              type="range"
              aria-label="Diffusion blur"
              min={30}
              max={100}
              step={5}
              value={localDiffusion}
              onChange={(e) => setLocalDiffusion(Number(e.target.value))}
              className="studio-range w-full"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between font-mono text-[10.5px]">
              <span className="text-[#9499A6]">Film Grain</span>
              <span className="tabular-nums text-[#ECEEF2]">{localGrain}%</span>
            </div>
            <input
              type="range"
              aria-label="Film grain intensity"
              min={0}
              max={36}
              step={2}
              value={localGrain}
              onChange={(e) => setLocalGrain(Number(e.target.value))}
              className="studio-range w-full"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#161922] pt-2.5">
          <code className="min-w-0 flex-1 truncate font-mono text-[10px] text-[#636875]">
            {cssReadout}
          </code>

          <button
            type="button"
            onClick={handleCopyCss}
            className="inline-flex shrink-0 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
          >
            {copiedCss ? (
              <>
                <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.8} />
                <span>Copied CSS</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
                <span>Copy CSS</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
