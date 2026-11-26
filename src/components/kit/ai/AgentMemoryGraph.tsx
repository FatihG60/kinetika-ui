import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Brain,
  Clock,
  Link2,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';

export type MemoryCategory = 'Facts' | 'Decisions' | 'Tools' | 'Preferences';

export interface MemoryNodeData {
  id: string;
  category: MemoryCategory;
  label: string;
  detail: string;
  confidence: number;
  ttlMinutes: number;
  maxTtlMinutes: number;
  neighbors: string[];
  tags: string[];
  nx: number;
  ny: number;
}

export interface AgentMemoryGraphProps {
  /** Multiplier for live TTL & recall confidence decay velocity */
  decayRate?: number;
  /** Minimum recall confidence threshold before a node is flagged stale */
  minConfidence?: number;
  /** Render semantic association links between neighboring memory nodes */
  showLinks?: boolean;
  /** Primary highlight color for active selection and recall wave */
  accentColor?: string;
  /** Incrementing key to restore pruned memories and reset TTLs */
  replayKey?: number;
  /** Optional outer utility classes */
  className?: string;
}

interface SimNode extends MemoryNodeData {
  x: number;
  y: number;
  vx: number;
  vy: number;
  pruned: boolean;
  recallBoost: number;
}

const CATEGORY_COLORS: Record<MemoryCategory, string> = {
  Facts: '#3B82F6',
  Decisions: '#A78BFA',
  Tools: '#22C55E',
  Preferences: '#F59E0B',
};

const RECALL_QUERIES = [
  { id: 'auth', label: 'auth mutex', keywords: ['mutex', 'jwt', 'session', 'hitl'] },
  { id: 'canvas', label: 'canvas safety', keywords: ['dpr', 'canvas', 'clamp', 'reduced'] },
  { id: 'mcp', label: 'mcp & tests', keywords: ['mcp', 'vitest', 'tsc', 'schema'] },
];

const INITIAL_MEMORIES: MemoryNodeData[] = [
  {
    id: 'm1',
    category: 'Facts',
    label: 'Auth Mutex TTL 2s',
    detail: 'Single-flight refresh lock keeps grace token valid for 2,000ms across burst retries.',
    confidence: 0.94,
    ttlMinutes: 54,
    maxTtlMinutes: 60,
    neighbors: ['m4', 'm7', 'm8'],
    tags: ['auth', 'mutex', 'session'],
    nx: 0.24,
    ny: 0.3,
  },
  {
    id: 'm2',
    category: 'Facts',
    label: 'Canvas DPR <= 2',
    detail: 'Clamp canvas backing store devicePixelRatio <= 2 and dt <= 0.05s in RAF loops.',
    confidence: 0.91,
    ttlMinutes: 52,
    maxTtlMinutes: 60,
    neighbors: ['m5', 'm11'],
    tags: ['canvas', 'dpr', 'clamp'],
    nx: 0.74,
    ny: 0.26,
  },
  {
    id: 'm3',
    category: 'Facts',
    label: 'Legacy v1 Header',
    detail: 'Deprecated X-Legacy-Token header scheduled for removal after gateway migration.',
    confidence: 0.31,
    ttlMinutes: 8,
    maxTtlMinutes: 60,
    neighbors: ['m1'],
    tags: ['legacy', 'session'],
    nx: 0.14,
    ny: 0.72,
  },
  {
    id: 'm4',
    category: 'Decisions',
    label: 'Gate Bash via HITL',
    detail: 'Require explicit operator Allow Once or Allow Session before destructive shell runs.',
    confidence: 0.89,
    ttlMinutes: 48,
    maxTtlMinutes: 60,
    neighbors: ['m1', 'm6', 'm7'],
    tags: ['hitl', 'auth', 'safety'],
    nx: 0.48,
    ny: 0.24,
  },
  {
    id: 'm5',
    category: 'Decisions',
    label: 'Reduced Motion Mode',
    detail: 'Pause animation loops and settle static frames when prefers-reduced-motion matches.',
    confidence: 0.86,
    ttlMinutes: 44,
    maxTtlMinutes: 60,
    neighbors: ['m2', 'm10'],
    tags: ['reduced', 'canvas'],
    nx: 0.84,
    ny: 0.56,
  },
  {
    id: 'm6',
    category: 'Decisions',
    label: 'StrictMode Purity',
    detail: 'Zero nested setState calls or side effects inside React state updater functions.',
    confidence: 0.92,
    ttlMinutes: 56,
    maxTtlMinutes: 60,
    neighbors: ['m4', 'm9'],
    tags: ['react', 'tsc'],
    nx: 0.56,
    ny: 0.52,
  },
  {
    id: 'm7',
    category: 'Tools',
    label: 'mcp-fs.read_range',
    detail: 'Reads bounded file line spans cleanly without flooding prompt context window.',
    confidence: 0.83,
    ttlMinutes: 40,
    maxTtlMinutes: 60,
    neighbors: ['m1', 'm4', 'm8'],
    tags: ['mcp', 'schema'],
    nx: 0.34,
    ny: 0.58,
  },
  {
    id: 'm8',
    category: 'Tools',
    label: 'vitest.run_suite',
    detail: 'Executes session mutex and rotation specs with deterministic latency telemetry.',
    confidence: 0.78,
    ttlMinutes: 35,
    maxTtlMinutes: 60,
    neighbors: ['m1', 'm7', 'm9'],
    tags: ['vitest', 'mutex'],
    nx: 0.48,
    ny: 0.8,
  },
  {
    id: 'm9',
    category: 'Tools',
    label: 'tsc --noEmit Gate',
    detail: 'Verifies strict TypeScript compilation across all exported component symbols.',
    confidence: 0.95,
    ttlMinutes: 58,
    maxTtlMinutes: 60,
    neighbors: ['m6', 'm8'],
    tags: ['tsc', 'vitest'],
    nx: 0.68,
    ny: 0.76,
  },
  {
    id: 'm10',
    category: 'Preferences',
    label: 'Operate Dark Palette',
    detail: 'Use #0A0B0E void, #0F1117 panels, #1E2230 hairlines, and crisp monospace labels.',
    confidence: 0.9,
    ttlMinutes: 50,
    maxTtlMinutes: 60,
    neighbors: ['m5', 'm11'],
    tags: ['dark', 'ui'],
    nx: 0.86,
    ny: 0.82,
  },
  {
    id: 'm11',
    category: 'Preferences',
    label: 'Zero Unicode Emojis',
    detail: 'Render lucide-react vector icons and geometric SVGs instead of emoji glyphs.',
    confidence: 0.88,
    ttlMinutes: 47,
    maxTtlMinutes: 60,
    neighbors: ['m2', 'm10'],
    tags: ['icons', 'canvas'],
    nx: 0.72,
    ny: 0.48,
  },
  {
    id: 'm12',
    category: 'Preferences',
    label: 'Old Draft Cache',
    detail: 'Stale scratch buffer from prior workspace preview session.',
    confidence: 0.28,
    ttlMinutes: 5,
    maxTtlMinutes: 60,
    neighbors: ['m3'],
    tags: ['stale'],
    nx: 0.16,
    ny: 0.44,
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function createInitialSimNodes(width: number, height: number): SimNode[] {
  return INITIAL_MEMORIES.map((m) => ({
    ...m,
    x: m.nx * width,
    y: m.ny * height,
    vx: 0,
    vy: 0,
    pruned: false,
    recallBoost: 0,
  }));
}

export const AgentMemoryGraph: React.FC<AgentMemoryGraphProps> = ({
  decayRate = 1.0,
  minConfidence = 0.4,
  showLinks = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeDecay = Number.isFinite(decayRate) ? Math.max(0.1, Math.min(3.0, decayRate)) : 1.0;
  const safeMinConf = Number.isFinite(minConfidence)
    ? Math.max(0.1, Math.min(0.9, minConfidence))
    : 0.4;

  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);
  const [selectedId, setSelectedId] = useState<string>('m1');
  const [activeCategory, setActiveCategory] = useState<MemoryCategory | 'All'>('All');
  const [queryIdx, setQueryIdx] = useState<number>(0);
  const [prunedCount, setPrunedCount] = useState<number>(0);
  const [uiNodesSnapshot, setUiNodesSnapshot] = useState<SimNode[]>(() =>
    createInitialSimNodes(620, 260),
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simNodesRef = useRef<SimNode[]>(createInitialSimNodes(620, 260));
  const selectedIdRef = useRef<string>(selectedId);
  const hoveredIdRef = useRef<string | null>(null);
  const draggedIdRef = useRef<string | null>(null);
  const recallWaveRef = useRef<number>(0);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 620, h: 260 });

  const cfgRef = useRef<{
    decayRate: number;
    minConfidence: number;
    showLinks: boolean;
    activeCategory: MemoryCategory | 'All';
    accentColor: string;
  }>({
    decayRate: safeDecay,
    minConfidence: safeMinConf,
    showLinks,
    activeCategory,
    accentColor,
  });

  useEffect(() => {
    cfgRef.current = {
      decayRate: safeDecay,
      minConfidence: safeMinConf,
      showLinks,
      activeCategory,
      accentColor,
    };
  }, [safeDecay, safeMinConf, showLinks, activeCategory, accentColor]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resetGraph = useCallback(() => {
    const { w, h } = sizeRef.current;
    const fresh = createInitialSimNodes(w, h);
    simNodesRef.current = fresh;
    setUiNodesSnapshot(fresh);
    setSelectedId('m1');
    selectedIdRef.current = 'm1';
    setPrunedCount(0);
    recallWaveRef.current = 0;
  }, []);

  useEffect(() => {
    resetGraph();
  }, [replayKey, resetGraph]);

  const handleRecallQuery = () => {
    const nextQueryIdx = (queryIdx + 1) % RECALL_QUERIES.length;
    const query = RECALL_QUERIES[queryIdx] ?? RECALL_QUERIES[0];
    setQueryIdx(nextQueryIdx);

    let bestNodeId = '';
    let bestScore = -1;

    const updated = simNodesRef.current.map((n) => {
      if (n.pruned) return n;
      const hit = query.keywords.some((kw) => n.tags.includes(kw));
      if (!hit) return n;
      const nextConf = Math.min(0.99, n.confidence + 0.24);
      if (nextConf > bestScore) {
        bestScore = nextConf;
        bestNodeId = n.id;
      }
      return {
        ...n,
        confidence: nextConf,
        ttlMinutes: n.maxTtlMinutes,
        recallBoost: 1,
      };
    });

    simNodesRef.current = updated;
    setUiNodesSnapshot(updated);
    recallWaveRef.current = 1;
    if (bestNodeId) {
      setSelectedId(bestNodeId);
      selectedIdRef.current = bestNodeId;
    }
  };

  const handlePruneStale = () => {
    let newlyPruned = 0;
    const updated = simNodesRef.current.map((n) => {
      if (n.pruned) return n;
      if (n.confidence < safeMinConf || n.ttlMinutes <= 1) {
        newlyPruned += 1;
        return { ...n, pruned: true };
      }
      return n;
    });

    simNodesRef.current = updated;
    setUiNodesSnapshot(updated);
    if (newlyPruned > 0) {
      setPrunedCount((c) => c + newlyPruned);
    }

    const activeSelected = updated.find((n) => n.id === selectedIdRef.current && !n.pruned);
    if (!activeSelected) {
      const fallback = updated.find((n) => !n.pruned);
      if (fallback) {
        setSelectedId(fallback.id);
        selectedIdRef.current = fallback.id;
      }
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(240, Math.floor(rect.width));
      const height = Math.max(180, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const prevW = sizeRef.current.w || width;
      const prevH = sizeRef.current.h || height;
      sizeRef.current = { w: width, h: height };

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      simNodesRef.current = simNodesRef.current.map((n) => ({
        ...n,
        x: (n.x / prevW) * width,
        y: (n.y / prevH) * height,
      }));
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    const hitTestNode = (px: number, py: number): SimNode | null => {
      const list = simNodesRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const n = list[i];
        if (n.pruned) continue;
        const dx = px - n.x;
        const dy = py - n.y;
        if (dx * dx + dy * dy <= 22 * 22) return n;
      }
      return null;
    };

    const getLocalCoords = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const onPointerDown = (e: PointerEvent) => {
      const { x, y } = getLocalCoords(e);
      const hit = hitTestNode(x, y);
      if (hit) {
        draggedIdRef.current = hit.id;
        selectedIdRef.current = hit.id;
        setSelectedId(hit.id);
        canvas.setPointerCapture(e.pointerId);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const { x, y } = getLocalCoords(e);
      if (draggedIdRef.current) {
        const { w, h } = sizeRef.current;
        const clampedX = Math.max(24, Math.min(w - 24, x));
        const clampedY = Math.max(24, Math.min(h - 24, y));
        simNodesRef.current = simNodesRef.current.map((n) =>
          n.id === draggedIdRef.current ? { ...n, x: clampedX, y: clampedY, vx: 0, vy: 0 } : n,
        );
        return;
      }
      const hover = hitTestNode(x, y);
      hoveredIdRef.current = hover ? hover.id : null;
      canvas.style.cursor = hover ? 'pointer' : 'default';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (draggedIdRef.current) {
        draggedIdRef.current = null;
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);

    let rafId = 0;
    let lastTime = performance.now();
    let clock = 0;
    let snapshotTimer = 0;

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const frame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(frame);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const { w, h } = sizeRef.current;
      const cfg = cfgRef.current;

      if (!reducedMotion) {
        clock += dt;
        snapshotTimer += dt;
        recallWaveRef.current = Math.max(0, recallWaveRef.current - dt * 0.75);

        const nodes = simNodesRef.current;
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          if (n.pruned) continue;

          // Gentle deterministic anchor spring + ambient float
          if (draggedIdRef.current !== n.id) {
            const targetX = n.nx * w + Math.sin(clock * 0.65 + i * 1.4) * 5;
            const targetY = n.ny * h + Math.cos(clock * 0.55 + i * 1.1) * 4;
            n.vx = (n.vx + (targetX - n.x) * 4.5 * dt) * Math.exp(-3.8 * dt);
            n.vy = (n.vy + (targetY - n.y) * 4.5 * dt) * Math.exp(-3.8 * dt);
            n.x = Math.max(24, Math.min(w - 24, n.x + n.vx * dt));
            n.y = Math.max(24, Math.min(h - 24, n.y + n.vy * dt));
          }

          n.recallBoost = Math.max(0, n.recallBoost - dt * 0.65);
          // Subtle continuous TTL & confidence decay
          n.ttlMinutes = Math.max(0.5, n.ttlMinutes - dt * 0.45 * cfg.decayRate);
          n.confidence = Math.max(0.15, n.confidence - dt * 0.005 * cfg.decayRate);
        }

        if (snapshotTimer >= 0.45) {
          snapshotTimer = 0;
          setUiNodesSnapshot(nodes.map((n) => ({ ...n })));
        }
      }

      // Render Opaque Background
      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, w, h);

      // Subtle coordinate dots
      ctx.fillStyle = 'rgba(30, 34, 48, 0.75)';
      for (let gx = 20; gx < w; gx += 28) {
        for (let gy = 20; gy < h; gy += 28) {
          ctx.fillRect(gx, gy, 1, 1);
        }
      }

      // Recall query radial pulse wave
      if (recallWaveRef.current > 0.01) {
        const waveR = (1 - recallWaveRef.current) * Math.max(w, h) * 0.65;
        ctx.strokeStyle = `rgba(59, 130, 246, ${recallWaveRef.current * 0.5})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, waveR, 0, Math.PI * 2);
        ctx.stroke();
      }

      const nodes = simNodesRef.current;
      const byId = new Map<string, SimNode>();
      for (const n of nodes) {
        if (!n.pruned) byId.set(n.id, n);
      }

      const activeId = selectedIdRef.current;
      const selectedNode = byId.get(activeId);

      // Neighbor Links
      if (cfg.showLinks) {
        for (const n of nodes) {
          if (n.pruned) continue;
          for (const nbId of n.neighbors) {
            if (n.id > nbId) continue;
            const nb = byId.get(nbId);
            if (!nb) continue;

            const isIncident = n.id === activeId || nb.id === activeId;
            const catMatch =
              cfg.activeCategory === 'All' ||
              n.category === cfg.activeCategory ||
              nb.category === cfg.activeCategory;

            ctx.strokeStyle = isIncident
              ? 'rgba(96, 165, 250, 0.75)'
              : catMatch
                ? 'rgba(42, 47, 64, 0.8)'
                : 'rgba(30, 34, 48, 0.35)';
            ctx.lineWidth = isIncident ? 1.7 : 1;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(nb.x, nb.y);
            ctx.stroke();
          }
        }
      }

      // Memory Nodes
      for (const n of nodes) {
        if (n.pruned) continue;
        const color = CATEGORY_COLORS[n.category];
        const isSelected = n.id === activeId;
        const isNeighbor = Boolean(selectedNode?.neighbors.includes(n.id));
        const isHovered = n.id === hoveredIdRef.current;
        const isStale = n.confidence < cfg.minConfidence;
        const categoryMatch =
          cfg.activeCategory === 'All' || n.category === cfg.activeCategory;

        const baseR = isSelected ? 13 : isNeighbor ? 10.5 : 9;
        const alpha = categoryMatch ? (isStale ? 0.45 : 1) : 0.24;

        ctx.save();
        ctx.globalAlpha = alpha;

        // Recall boost halo
        if (n.recallBoost > 0.02 || isSelected) {
          ctx.fillStyle = color;
          ctx.globalAlpha = alpha * (0.16 + n.recallBoost * 0.22);
          ctx.beginPath();
          ctx.arc(n.x, n.y, baseR + 8 + n.recallBoost * 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = alpha;
        }

        // TTL decay ring arc
        const ttlFrac = Math.max(0.05, Math.min(1, n.ttlMinutes / n.maxTtlMinutes));
        ctx.strokeStyle = isStale ? '#EF4444' : color;
        ctx.lineWidth = isSelected ? 2.2 : 1.5;
        if (isStale) ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(
          n.x,
          n.y,
          baseR + 3.5,
          -Math.PI / 2,
          -Math.PI / 2 + ttlFrac * Math.PI * 2,
        );
        ctx.stroke();
        ctx.setLineDash([]);

        // Node fill disc
        ctx.fillStyle = '#0F1117';
        ctx.beginPath();
        ctx.arc(n.x, n.y, baseR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isSelected || isHovered ? '#ECEEF2' : color;
        ctx.lineWidth = isSelected ? 2 : 1.4;
        ctx.stroke();

        // Inner confidence core
        ctx.fillStyle = isStale ? '#EF4444' : color;
        ctx.beginPath();
        ctx.arc(n.x, n.y, Math.max(2.5, (baseR - 4) * n.confidence), 0, Math.PI * 2);
        ctx.fill();

        // Crisp node label
        ctx.font = '10px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isSelected ? '#ECEEF2' : '#9499A6';
        ctx.fillText(n.label, n.x, n.y + baseR + 14);

        ctx.restore();
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [reducedMotion]);

  const activeNodes = useMemo(
    () => uiNodesSnapshot.filter((n) => !n.pruned),
    [uiNodesSnapshot],
  );
  const staleCount = useMemo(
    () => activeNodes.filter((n) => n.confidence < safeMinConf).length,
    [activeNodes, safeMinConf],
  );
  const selectedNode = useMemo(
    () => activeNodes.find((n) => n.id === selectedId) ?? activeNodes[0] ?? null,
    [activeNodes, selectedId],
  );
  const currentQuery = RECALL_QUERIES[queryIdx] ?? RECALL_QUERIES[0];

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Brain className="h-3.5 w-3.5" strokeWidth={1.6} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Agent Memory Graph
              </span>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[10px] text-[#9499A6] tabular-nums">
                {activeNodes.length} active · {staleCount} stale
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Click or drag memory nodes · Outer arc tracks remaining TTL decay
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleRecallQuery}
            className="flex h-7 items-center gap-1.5 rounded-md px-2.5 font-mono text-[10.5px] font-medium text-[#ECEEF2] transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: `${accentColor}24`,
              border: `1px solid ${accentColor}70`,
            }}
          >
            <Search className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.7} />
            <span>Recall Query ({currentQuery.label})</span>
          </button>

          <button
            type="button"
            onClick={handlePruneStale}
            disabled={staleCount === 0}
            className="flex h-7 items-center gap-1 rounded-md border border-[#EF4444]/40 bg-[#EF4444]/12 px-2.5 font-mono text-[10.5px] text-[#FCA5A5] transition-colors hover:bg-[#EF4444]/22 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <Trash2 className="h-3 w-3 text-[#EF4444]" strokeWidth={1.6} />
            <span>Prune Stale</span>
          </button>

          {prunedCount > 0 && (
            <button
              type="button"
              onClick={resetGraph}
              aria-label="Restore pruned memories"
              className="flex h-7 items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10.5px] text-[#ECEEF2] hover:border-[#3B82F6] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
              <span>Restore</span>
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0A0B0E] px-4 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'Facts', 'Decisions', 'Tools', 'Preferences'] as const).map((cat) => {
            const active = activeCategory === cat;
            const dotColor = cat === 'All' ? '#9499A6' : CATEGORY_COLORS[cat];
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3B82F6]/60 bg-[#161922] text-[#ECEEF2]'
                    : 'border-[#1E2230] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: dotColor }} />
                <span>{cat}</span>
              </button>
            );
          })}
        </div>

        <span className="font-mono text-[10px] text-[#636875] tabular-nums">
          Threshold {(safeMinConf * 100).toFixed(0)}% · Decay {safeDecay.toFixed(2)}x
        </span>
      </div>

      {/* Canvas 2D Graph Viewport */}
      <div ref={containerRef} className="h-[256px] w-full bg-[#0A0B0E]">
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      {/* Selected Memory Node Inspector */}
      {selectedNode && (
        <div className="border-t border-[#1E2230] bg-[#0B0D13] px-4 py-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded px-1.5 py-[1px] font-mono text-[9.5px] font-semibold"
                  style={{
                    color: CATEGORY_COLORS[selectedNode.category],
                    backgroundColor: `${CATEGORY_COLORS[selectedNode.category]}22`,
                  }}
                >
                  {selectedNode.category.toUpperCase()}
                </span>
                <span className="font-mono text-[12px] font-semibold text-[#ECEEF2]">
                  {selectedNode.label}
                </span>
                {selectedNode.confidence < safeMinConf && (
                  <span className="rounded border border-[#EF4444]/40 bg-[#EF4444]/15 px-1.5 py-[1px] font-mono text-[9.5px] text-[#FCA5A5]">
                    STALE
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11.5px] text-[#9499A6]">{selectedNode.detail}</p>
            </div>

            <div className="flex shrink-0 items-center gap-2 font-mono text-[10.5px] tabular-nums">
              <span className="flex items-center gap-1 rounded border border-[#1E2230] bg-[#0F1117] px-2 py-1 text-[#ECEEF2]">
                <Sparkles className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.6} />
                {(selectedNode.confidence * 100).toFixed(0)}% conf
              </span>
              <span className="flex items-center gap-1 rounded border border-[#1E2230] bg-[#0F1117] px-2 py-1 text-[#9499A6]">
                <Clock className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
                {selectedNode.ttlMinutes.toFixed(0)}m TTL
              </span>
            </div>
          </div>

          {/* TTL Decay Bar + Linked Neighbors */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-[160px] flex-1 items-center gap-2">
              <span className="font-mono text-[9.5px] uppercase text-[#636875]">TTL</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#161922]">
                <div
                  className="h-full rounded-full transition-[width] duration-200"
                  style={{
                    width: `${Math.min(100, Math.round((selectedNode.ttlMinutes / selectedNode.maxTtlMinutes) * 100))}%`,
                    backgroundColor:
                      selectedNode.confidence < safeMinConf
                        ? '#EF4444'
                        : CATEGORY_COLORS[selectedNode.category],
                  }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="flex items-center gap-1 font-mono text-[9.5px] text-[#636875]">
                <Link2 className="h-3 w-3" strokeWidth={1.5} />
                Neighbors:
              </span>
              {selectedNode.neighbors.map((nbId) => {
                const nb = activeNodes.find((n) => n.id === nbId);
                if (!nb) return null;
                return (
                  <button
                    key={nbId}
                    type="button"
                    onClick={() => {
                      setSelectedId(nb.id);
                      selectedIdRef.current = nb.id;
                    }}
                    className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[9.5px] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
                  >
                    {nb.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
