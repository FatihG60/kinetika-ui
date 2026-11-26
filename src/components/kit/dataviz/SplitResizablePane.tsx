import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Columns,
  PanelLeftClose,
  PanelRightClose,
  RotateCcw,
  Rows,
  Terminal,
} from 'lucide-react';

export type SplitOrientation = 'horizontal' | 'vertical';

export interface SplitResizablePaneProps {
  /** Layout axis separating primary and secondary panes */
  orientation?: SplitOrientation;
  /** Initial primary pane percentage split (25 to 75) */
  initialSplit?: number;
  /** Minimum allowed percentage for either pane before collapse (15 to 35) */
  minSplit?: number;
  /** Accent hex color applied to the active divider handle and selected nodes */
  accentColor?: string;
  /** Optional utility classes applied to the outer chrome container */
  className?: string;
}

interface PipelineNode {
  id: string;
  name: string;
  stage: string;
  status: 'nominal' | 'elevated';
  throughput: string;
  latency: string;
  logs: string[];
}

const PIPELINE_NODES: PipelineNode[] = [
  {
    id: 'ingest',
    name: 'ingest-edge-01',
    stage: 'Ingress',
    status: 'nominal',
    throughput: '18.4k/s',
    latency: '4.2ms',
    logs: [
      '[14:22:01.104] TLS zero-RTT handshake pool warmed (64 workers)',
      '[14:22:01.418] Frame batch #8821 committed -> ring-buffer-0',
      '[14:22:01.890] Backpressure check: 11% queue depth (nominal)',
    ],
  },
  {
    id: 'transform',
    name: 'normalize-ast-02',
    stage: 'Transform',
    status: 'elevated',
    throughput: '14.9k/s',
    latency: '11.8ms',
    logs: [
      '[14:22:02.012] Schema validator v4 matched 100% payload keys',
      '[14:22:02.310] Partition-3 burst buffered (+18% above rolling mean)',
      '[14:22:02.774] SIMD vector projection flushed in 6.4ms',
    ],
  },
  {
    id: 'index',
    name: 'hnsw-shard-03',
    stage: 'Index',
    status: 'nominal',
    throughput: '9.2k/s',
    latency: '7.1ms',
    logs: [
      '[14:22:03.005] Segment merge #44 completed without lock contention',
      '[14:22:03.412] Cache hit ratio holding steady at 96.4%',
      '[14:22:03.908] Snapshot checksum verified: sha256:49a2f0e1',
    ],
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const SplitResizablePane: React.FC<SplitResizablePaneProps> = ({
  orientation = 'horizontal',
  initialSplit = 40,
  minSplit = 20,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeMin = Math.max(10, Math.min(40, Number.isFinite(minSplit) ? minSplit : 20));
  const clampedInitial = Math.max(
    safeMin,
    Math.min(100 - safeMin, Number.isFinite(initialSplit) ? initialSplit : 40),
  );

  const [targetSplit, setTargetSplit] = useState<number>(clampedInitial);
  const [displaySplit, setDisplaySplit] = useState<number>(clampedInitial);
  const [dragging, setDragging] = useState<boolean>(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(PIPELINE_NODES[0].id);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const paneARef = useRef<HTMLDivElement | null>(null);
  const paneBRef = useRef<HTMLDivElement | null>(null);
  const containerSizeRef = useRef<{ width: number; height: number }>({ width: 640, height: 300 });

  const targetRef = useRef<number>(clampedInitial);
  const currentRef = useRef<number>(clampedInitial);
  const velRef = useRef<number>(0);
  const draggingRef = useRef<boolean>(false);
  const orientationRef = useRef<SplitOrientation>(orientation);
  const lastUiSyncRef = useRef<number>(0);

  // Sync external initialSplit changes
  useEffect(() => {
    setTargetSplit(clampedInitial);
    targetRef.current = clampedInitial;
  }, [clampedInitial]);

  useEffect(() => {
    targetRef.current = targetSplit;
  }, [targetSplit]);

  useEffect(() => {
    draggingRef.current = dragging;
  }, [dragging]);

  useEffect(() => {
    orientationRef.current = orientation;
  }, [orientation]);

  // Measure split stage bounds cleanly with ResizeObserver
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;

    const updateBounds = (w: number, h: number) => {
      if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
        containerSizeRef.current = { width: w, height: h };
      }
    };

    const rect = el.getBoundingClientRect();
    updateBounds(rect.width, rect.height);

    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box) updateBounds(box.width, box.height);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Spring-physics RAF loop for smooth collapse / reset / keyboard snaps
  useEffect(() => {
    let reduced = prefersReducedMotion();
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
    };
    mql?.addEventListener('change', onMotionChange);

    let rafId = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      if (lastTime === 0) lastTime = now;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const target = targetRef.current;

      if (reduced || draggingRef.current) {
        currentRef.current = target;
        velRef.current = 0;
      } else {
        const stepScale = Number.isFinite(dt) && dt > 0 ? Math.min(2, dt * 60) : 1;
        const stiffness = 0.24 * stepScale;
        const damping = Math.pow(0.72, stepScale);
        velRef.current = (velRef.current + (target - currentRef.current) * stiffness) * damping;
        currentRef.current += velRef.current * stepScale;
        if (Math.abs(target - currentRef.current) < 0.05 && Math.abs(velRef.current) < 0.05) {
          currentRef.current = target;
          velRef.current = 0;
        }
      }

      const pctA = Math.max(0, Math.min(100, currentRef.current));
      const pctB = 100 - pctA;

      const paneA = paneARef.current;
      const paneB = paneBRef.current;
      const isHoriz = orientationRef.current === 'horizontal';

      if (paneA && paneB) {
        const subA = ((pctA / 100) * 5).toFixed(2);
        const subB = ((pctB / 100) * 5).toFixed(2);
        const sizeA = `calc(${pctA.toFixed(2)}% - ${subA}px)`;
        const sizeB = `calc(${pctB.toFixed(2)}% - ${subB}px)`;
        if (isHoriz) {
          paneA.style.width = sizeA;
          paneA.style.height = '100%';
          paneB.style.width = sizeB;
          paneB.style.height = '100%';
        } else {
          paneA.style.height = sizeA;
          paneA.style.width = '100%';
          paneB.style.height = sizeB;
          paneB.style.width = '100%';
        }
      }

      const rounded = Math.round(pctA);
      if (now - lastUiSyncRef.current > 40 || draggingRef.current || reduced) {
        lastUiSyncRef.current = now;
        setDisplaySplit((prev) => (prev !== rounded ? rounded : prev));
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      mql?.removeEventListener('change', onMotionChange);
    };
  }, []);

  const updateFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const rawPct =
        orientation === 'horizontal'
          ? ((clientX - rect.left) / Math.max(1, rect.width)) * 100
          : ((clientY - rect.top) / Math.max(1, rect.height)) * 100;

      if (!Number.isFinite(rawPct)) return;

      let next = rawPct;
      if (rawPct < safeMin * 0.45) {
        next = 0;
      } else if (rawPct > 100 - safeMin * 0.45) {
        next = 100;
      } else {
        next = Math.max(safeMin, Math.min(100 - safeMin, rawPct));
      }

      setTargetSplit(next);
      targetRef.current = next;
    },
    [orientation, safeMin],
  );

  const handleDividerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromPointer(e.clientX, e.clientY);
  };

  const handleDividerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromPointer(e.clientX, e.clientY);
  };

  const handleDividerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
  };

  const handleDividerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const decKey = orientation === 'horizontal' ? 'ArrowLeft' : 'ArrowUp';
    const incKey = orientation === 'horizontal' ? 'ArrowRight' : 'ArrowDown';

    if (e.key === decKey) {
      e.preventDefault();
      const next = Math.max(safeMin, (targetSplit === 100 ? 100 - safeMin : targetSplit) - 5);
      setTargetSplit(next);
    } else if (e.key === incKey) {
      e.preventDefault();
      const next = Math.min(100 - safeMin, (targetSplit === 0 ? safeMin : targetSplit) + 5);
      setTargetSplit(next);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setTargetSplit(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setTargetSplit(100);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      setTargetSplit(50);
    }
  };

  const selectedNode =
    PIPELINE_NODES.find((n) => n.id === selectedNodeId) ?? PIPELINE_NODES[0];
  const isHoriz = orientation === 'horizontal';
  const ratioA = displaySplit;
  const ratioB = 100 - displaySplit;

  return (
    <div
      className={`w-full max-w-[700px] overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl select-none ${className}`}
    >
      {/* Top App Chrome Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0F1117] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          {isHoriz ? (
            <Columns className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          ) : (
            <Rows className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          )}
          <span className="text-[12.5px] font-semibold text-[#ECEEF2]">Split Workspace</span>
          <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
            {ratioA}% / {ratioB}%
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTargetSplit((prev) => (prev <= 2 ? clampedInitial : 0))}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 text-[10.5px] font-medium text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
            title={isHoriz ? 'Toggle collapse left pane' : 'Toggle collapse top pane'}
          >
            <PanelLeftClose className="h-3 w-3" strokeWidth={1.5} />
            <span>{targetSplit <= 2 ? 'Restore A' : isHoriz ? 'Collapse L' : 'Collapse T'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTargetSplit(50)}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:bg-[#1C202B] cursor-pointer"
            title="Reset split to 50% / 50%"
          >
            <RotateCcw className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
            <span>50/50</span>
          </button>

          <button
            type="button"
            onClick={() => setTargetSplit((prev) => (prev >= 98 ? clampedInitial : 100))}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 text-[10.5px] font-medium text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
            title={isHoriz ? 'Toggle collapse right pane' : 'Toggle collapse bottom pane'}
          >
            <span>{targetSplit >= 98 ? 'Restore B' : isHoriz ? 'Collapse R' : 'Collapse B'}</span>
            <PanelRightClose className="h-3 w-3" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Split Panes Stage */}
      <div
        ref={stageRef}
        className={`relative flex h-[300px] w-full overflow-hidden bg-[#0A0B0E] ${
          isHoriz ? 'flex-row' : 'flex-col'
        }`}
      >
        {/* Primary Pane */}
        <div
          ref={paneARef}
          className="flex min-h-0 min-w-0 shrink-0 grow-0 flex-col overflow-hidden bg-[#0B0D13]"
          style={
            isHoriz
              ? { width: `calc(${clampedInitial}% - ${((clampedInitial / 100) * 5).toFixed(2)}px)` }
              : { height: `calc(${clampedInitial}% - ${((clampedInitial / 100) * 5).toFixed(2)}px)` }
          }
        >
          <div className="flex h-8 shrink-0 items-center justify-between border-b border-[#1E2230] bg-[#12151E] px-3">
            <span className="font-mono text-[10.5px] font-medium text-[#9499A6]">
              PIPELINE NODES
            </span>
            <span className="font-mono text-[10px] tabular-nums text-[#636875]">
              {PIPELINE_NODES.length} active
            </span>
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
            {PIPELINE_NODES.map((node) => {
              const active = node.id === selectedNode.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNodeId(node.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#3B82F6]/60 bg-[#161922]'
                      : 'border-[#1E2230] bg-[#0F1117] hover:border-[#2A2F40]'
                  }`}
                  style={active ? { borderColor: `${accentColor}88` } : undefined}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: node.status === 'elevated' ? '#F59E0B' : '#22C55E',
                        }}
                      />
                      <span className="truncate font-mono text-[11.5px] font-medium text-[#ECEEF2]">
                        {node.name}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[10px] text-[#636875]">
                      {node.stage} · {node.latency}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-[#9499A6]">
                    {node.throughput}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Draggable Divider Handle */}
        <div
          role="separator"
          tabIndex={0}
          aria-label="Resize split panes"
          aria-orientation={orientation}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={displaySplit}
          onPointerDown={handleDividerPointerDown}
          onPointerMove={handleDividerPointerMove}
          onPointerUp={handleDividerPointerUp}
          onPointerCancel={handleDividerPointerUp}
          onDoubleClick={() => setTargetSplit(50)}
          onKeyDown={handleDividerKeyDown}
          className={`group relative z-20 flex shrink-0 items-center justify-center bg-[#1E2230] transition-colors outline-none focus-visible:ring-1 focus-visible:ring-[#3B82F6] ${
            isHoriz
              ? 'h-full w-[5px] cursor-col-resize'
              : 'h-[5px] w-full cursor-row-resize'
          }`}
          style={
            dragging
              ? { backgroundColor: accentColor }
              : undefined
          }
          title="Drag to resize · Double-click to reset 50/50"
        >
          {/* Floating Live Ratio Pill */}
          <div
            className={`pointer-events-none flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9.5px] tabular-nums shadow-lg transition-colors ${
              dragging
                ? 'bg-[#161922] text-[#ECEEF2]'
                : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] group-hover:text-[#ECEEF2]'
            }`}
            style={dragging ? { borderColor: accentColor } : undefined}
          >
            <span>{ratioA}%</span>
          </div>
        </div>

        {/* Secondary Pane */}
        <div
          ref={paneBRef}
          className="flex min-h-0 min-w-0 shrink-0 grow-0 flex-col overflow-hidden bg-[#0A0B0E]"
          style={
            isHoriz
              ? {
                  width: `calc(${100 - clampedInitial}% - ${(((100 - clampedInitial) / 100) * 5).toFixed(2)}px)`,
                }
              : {
                  height: `calc(${100 - clampedInitial}% - ${(((100 - clampedInitial) / 100) * 5).toFixed(2)}px)`,
                }
          }
        >
          <div className="flex h-8 shrink-0 items-center justify-between border-b border-[#1E2230] bg-[#12151E] px-3">
            <div className="flex items-center gap-1.5 min-w-0">
              <Terminal className="h-3 w-3 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
              <span className="truncate font-mono text-[10.5px] font-medium text-[#ECEEF2]">
                {selectedNode.name}
              </span>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
              <Activity className="h-3 w-3 text-[#22C55E]" strokeWidth={1.5} />
              <span>{selectedNode.latency}</span>
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-between overflow-y-auto p-3">
            <div className="space-y-1.5 font-mono text-[11px]">
              {selectedNode.logs.map((line, i) => (
                <div
                  key={i}
                  className="rounded border border-[#1E2230] bg-[#0F1117] px-2.5 py-1.5 text-[#9499A6]"
                >
                  {line}
                </div>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] pt-2 font-mono text-[10px] text-[#636875]">
              <span>Stage: {selectedNode.stage}</span>
              <span>Double-click divider to center 50/50</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
