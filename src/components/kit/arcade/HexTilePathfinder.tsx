import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eraser, Play, Route, RotateCcw, Square } from 'lucide-react';

export type PathAlgorithm = 'astar' | 'dijkstra' | 'bfs';

export interface HexTilePathfinderProps {
  /** Graph search algorithm used to compute the wavefront and path */
  algorithm?: PathAlgorithm;
  /** Animated wavefront exploration speed in hexes per second (10 to 80) */
  stepRate?: number;
  /** Displays subtle axial col,row indices inside hex tiles */
  showCoords?: boolean;
  /** Primary highlight color for frontier hexes and shortest path */
  accentColor?: string;
  /** Incrementing key to restore default obstacle canyon and rerun */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

const COLS = 13;
const ROWS = 7;
const TOTAL_HEX = COLS * ROWS;
const HEX_R = 23;
const SQRT3 = Math.sqrt(3);

const ALGO_TABS: ReadonlyArray<{ id: PathAlgorithm; label: string }> = [
  { id: 'astar', label: 'A*' },
  { id: 'dijkstra', label: 'Dijkstra' },
  { id: 'bfs', label: 'BFS' },
];

function idxOf(col: number, row: number): number {
  return row * COLS + col;
}

function colOf(idx: number): number {
  return idx % COLS;
}

function rowOf(idx: number): number {
  return Math.floor(idx / COLS);
}

function getNeighbors(idx: number): number[] {
  const c = colOf(idx);
  const r = rowOf(idx);
  const deltas =
    (r & 1) === 0
      ? [
          [-1, 0],
          [1, 0],
          [-1, -1],
          [0, -1],
          [-1, 1],
          [0, 1],
        ]
      : [
          [-1, 0],
          [1, 0],
          [0, -1],
          [1, -1],
          [0, 1],
          [1, 1],
        ];

  const out: number[] = [];
  for (let i = 0; i < deltas.length; i += 1) {
    const nc = c + deltas[i][0];
    const nr = r + deltas[i][1];
    if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS) {
      out.push(idxOf(nc, nr));
    }
  }
  return out;
}

function hexDistance(a: number, b: number): number {
  const ac = colOf(a);
  const ar = rowOf(a);
  const bc = colOf(b);
  const br = rowOf(b);
  const ax = ac - ((ar - (ar & 1)) >> 1);
  const az = ar;
  const ay = -ax - az;
  const bx = bc - ((br - (br & 1)) >> 1);
  const bz = br;
  const by = -bx - bz;
  return (Math.abs(ax - bx) + Math.abs(ay - by) + Math.abs(az - bz)) * 0.5;
}

function hexCenter(col: number, row: number): { x: number; y: number } {
  const x = 44 + HEX_R * SQRT3 * (col + (row & 1) * 0.5);
  const y = 36 + HEX_R * 1.5 * row;
  return { x, y };
}

function hexPolygonPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
  }
  return pts.join(' ');
}

function buildDefaultWalls(): Set<number> {
  const coords: ReadonlyArray<[number, number]> = [
    [4, 1],
    [4, 2],
    [4, 3],
    [4, 4],
    [4, 5],
    [7, 0],
    [7, 1],
    [7, 2],
    [7, 3],
    [9, 3],
    [9, 4],
    [9, 5],
  ];
  return new Set(coords.map(([c, r]) => idxOf(c, r)));
}

interface SearchTrace {
  visitedOrder: number[];
  path: number[];
  found: boolean;
}

function computeSearchTrace(
  algo: PathAlgorithm,
  startIdx: number,
  goalIdx: number,
  walls: Set<number>,
): SearchTrace {
  const visitedOrder: number[] = [];
  const closed = new Set<number>();
  const parent = new Map<number, number>();
  const gScore = new Map<number, number>();
  gScore.set(startIdx, 0);

  if (algo === 'bfs') {
    const queue: number[] = [startIdx];
    const seen = new Set<number>([startIdx]);
    let found = false;

    while (queue.length > 0) {
      const curr = queue.shift() as number;
      visitedOrder.push(curr);
      if (curr === goalIdx) {
        found = true;
        break;
      }
      const neighbors = getNeighbors(curr);
      for (let i = 0; i < neighbors.length; i += 1) {
        const nb = neighbors[i];
        if (walls.has(nb) || seen.has(nb)) continue;
        seen.add(nb);
        parent.set(nb, curr);
        queue.push(nb);
      }
    }

    const path: number[] = [];
    if (found) {
      let step: number | undefined = goalIdx;
      while (step !== undefined) {
        path.push(step);
        step = parent.get(step);
      }
      path.reverse();
    }
    return { visitedOrder, path, found };
  }

  // A* or Dijkstra
  const open: number[] = [startIdx];
  const fScore = new Map<number, number>();
  fScore.set(startIdx, algo === 'astar' ? hexDistance(startIdx, goalIdx) : 0);
  let found = false;

  while (open.length > 0) {
    let bestPos = 0;
    let bestF = fScore.get(open[0]) ?? Infinity;
    let bestH = hexDistance(open[0], goalIdx);

    for (let i = 1; i < open.length; i += 1) {
      const node = open[i];
      const f = fScore.get(node) ?? Infinity;
      const h = hexDistance(node, goalIdx);
      if (f < bestF || (f === bestF && algo === 'astar' && h < bestH)) {
        bestF = f;
        bestH = h;
        bestPos = i;
      }
    }

    const curr = open.splice(bestPos, 1)[0];
    if (closed.has(curr)) continue;
    closed.add(curr);
    visitedOrder.push(curr);

    if (curr === goalIdx) {
      found = true;
      break;
    }

    const currG = gScore.get(curr) ?? Infinity;
    const neighbors = getNeighbors(curr);
    for (let i = 0; i < neighbors.length; i += 1) {
      const nb = neighbors[i];
      if (walls.has(nb) || closed.has(nb)) continue;
      const nextG = currG + 1;
      if (nextG < (gScore.get(nb) ?? Infinity)) {
        parent.set(nb, curr);
        gScore.set(nb, nextG);
        const h = algo === 'astar' ? hexDistance(nb, goalIdx) : 0;
        fScore.set(nb, nextG + h);
        if (!open.includes(nb)) {
          open.push(nb);
        }
      }
    }
  }

  const path: number[] = [];
  if (found) {
    let step: number | undefined = goalIdx;
    while (step !== undefined) {
      path.push(step);
      step = parent.get(step);
    }
    path.reverse();
  }
  return { visitedOrder, path, found };
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export const HexTilePathfinder: React.FC<HexTilePathfinderProps> = ({
  algorithm = 'astar',
  stepRate = 30,
  showCoords = false,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeRate = clamp(Math.round(finiteOr(stepRate, 30)), 10, 80);

  const [activeAlgo, setActiveAlgo] = useState<PathAlgorithm>(algorithm);
  const [startIdx, setStartIdx] = useState<number>(() => idxOf(1, 3));
  const [goalIdx, setGoalIdx] = useState<number>(() => idxOf(11, 3));
  const [walls, setWalls] = useState<Set<number>>(() => buildDefaultWalls());
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [revealedSteps, setRevealedSteps] = useState<number>(TOTAL_HEX);

  const dragModeRef = useRef<'none' | 'start' | 'goal' | 'paint' | 'clear'>('none');

  const trace = useMemo(
    () => computeSearchTrace(activeAlgo, startIdx, goalIdx, walls),
    [activeAlgo, startIdx, goalIdx, walls],
  );

  const startAnimation = useCallback(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setRevealedSteps(TOTAL_HEX);
      setIsAnimating(false);
      return;
    }
    setRevealedSteps(1);
    setIsAnimating(true);
  }, []);

  useEffect(() => {
    setActiveAlgo(algorithm);
  }, [algorithm]);

  useEffect(() => {
    setStartIdx(idxOf(1, 3));
    setGoalIdx(idxOf(11, 3));
    setWalls(buildDefaultWalls());
    startAnimation();
  }, [replayKey, startAnimation]);

  const rateRef = useRef<number>(safeRate);
  rateRef.current = safeRate;
  const maxTraceStepsRef = useRef<number>(trace.visitedOrder.length + trace.path.length);
  maxTraceStepsRef.current = trace.visitedOrder.length + trace.path.length;

  useEffect(() => {
    if (!isAnimating) return undefined;

    let rafId = 0;
    let lastTime = performance.now();
    let accum = 0;

    const loop = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(loop);
        return;
      }
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
      lastTime = now;

      if (Number.isFinite(dt)) {
        accum += dt * rateRef.current;
        const advance = Math.floor(accum);
        if (advance >= 1) {
          accum -= advance;
          setRevealedSteps((prev) => {
            const next = prev + advance;
            if (next >= maxTraceStepsRef.current) {
              return maxTraceStepsRef.current;
            }
            return next;
          });
        }
      }
      rafId = window.requestAnimationFrame(loop);
    };

    const onVisibility = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    rafId = window.requestAnimationFrame(loop);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.cancelAnimationFrame(rafId);
    };
  }, [isAnimating]);

  useEffect(() => {
    if (isAnimating && revealedSteps >= trace.visitedOrder.length + trace.path.length) {
      setIsAnimating(false);
    }
  }, [isAnimating, revealedSteps, trace.visitedOrder.length, trace.path.length]);

  const visibleVisitedCount = Math.min(revealedSteps, trace.visitedOrder.length);
  const visiblePathCount = Math.max(0, revealedSteps - trace.visitedOrder.length);

  const visitedSet = useMemo(() => {
    const s = new Set<number>();
    for (let i = 0; i < visibleVisitedCount; i += 1) {
      s.add(trace.visitedOrder[i]);
    }
    return s;
  }, [trace.visitedOrder, visibleVisitedCount]);

  const frontierSet = useMemo(() => {
    const s = new Set<number>();
    const startF = Math.max(0, visibleVisitedCount - 3);
    for (let i = startF; i < visibleVisitedCount; i += 1) {
      s.add(trace.visitedOrder[i]);
    }
    return s;
  }, [trace.visitedOrder, visibleVisitedCount]);

  const visiblePathNodes = useMemo(
    () => trace.path.slice(0, visiblePathCount),
    [trace.path, visiblePathCount],
  );
  const pathSet = useMemo(() => new Set<number>(visiblePathNodes), [visiblePathNodes]);

  const pathPolyline = useMemo(() => {
    if (visiblePathNodes.length < 2) return '';
    return visiblePathNodes
      .map((idx) => {
        const pt = hexCenter(colOf(idx), rowOf(idx));
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(' ');
  }, [visiblePathNodes]);

  const handleHexPointerDown = (idx: number) => {
    if (idx === startIdx) {
      dragModeRef.current = 'start';
      return;
    }
    if (idx === goalIdx) {
      dragModeRef.current = 'goal';
      return;
    }
    if (walls.has(idx)) {
      dragModeRef.current = 'clear';
      setWalls((prev) => {
        const next = new Set(prev);
        next.delete(idx);
        return next;
      });
    } else {
      dragModeRef.current = 'paint';
      setWalls((prev) => {
        const next = new Set(prev);
        next.add(idx);
        return next;
      });
    }
    setIsAnimating(false);
    setRevealedSteps(TOTAL_HEX);
  };

  const handleHexPointerEnter = (idx: number) => {
    const mode = dragModeRef.current;
    if (mode === 'none') return;

    if (mode === 'start' && idx !== goalIdx && !walls.has(idx)) {
      setStartIdx(idx);
      setIsAnimating(false);
      setRevealedSteps(TOTAL_HEX);
    } else if (mode === 'goal' && idx !== startIdx && !walls.has(idx)) {
      setGoalIdx(idx);
      setIsAnimating(false);
      setRevealedSteps(TOTAL_HEX);
    } else if (mode === 'paint' && idx !== startIdx && idx !== goalIdx) {
      setWalls((prev) => {
        if (prev.has(idx)) return prev;
        const next = new Set(prev);
        next.add(idx);
        return next;
      });
    } else if (mode === 'clear' && walls.has(idx)) {
      setWalls((prev) => {
        if (!prev.has(idx)) return prev;
        const next = new Set(prev);
        next.delete(idx);
        return next;
      });
    }
  };

  useEffect(() => {
    const stopDrag = () => {
      dragModeRef.current = 'none';
    };
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
    return () => {
      window.removeEventListener('pointerup', stopDrag);
      window.removeEventListener('pointercancel', stopDrag);
    };
  }, []);

  return (
    <div
      className={`w-full max-w-[660px] rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-2xl select-none overflow-hidden ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#161922]/90 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#0F1117]">
            <Route className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          </span>
          <div>
            <div className="text-[12.5px] font-semibold text-[#ECEEF2]">
              Hex Tile Pathfinder
            </div>
            <div className="font-mono text-[10px] text-[#636875]">
              DRAG S/G · PAINT OBSTACLE HEXES
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {ALGO_TABS.map((tab) => {
            const active = activeAlgo === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveAlgo(tab.id);
                  startAnimation();
                }}
                className={`h-7 rounded border px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3B82F6]/65 bg-[#192338] text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* SVG Hex Lattice */}
      <div className="bg-[#0A0B0E] px-3 py-2.5">
        <svg
          viewBox="0 0 580 280"
          className="h-auto w-full touch-none"
          role="img"
          aria-label="Interactive hexagonal pathfinding grid"
        >
          {Array.from({ length: TOTAL_HEX }, (_, idx) => {
            const c = colOf(idx);
            const r = rowOf(idx);
            const { x, y } = hexCenter(c, r);
            const isStart = idx === startIdx;
            const isGoal = idx === goalIdx;
            const isWall = walls.has(idx);
            const isPath = pathSet.has(idx);
            const isFrontier = frontierSet.has(idx);
            const isVisited = visitedSet.has(idx);

            let fill = '#11141D';
            let stroke = '#222738';
            let strokeWidth = 1.1;

            if (isWall) {
              fill = '#232838';
              stroke = '#394158';
            } else if (isStart) {
              fill = 'rgba(34, 197, 94, 0.25)';
              stroke = '#22C55E';
              strokeWidth = 1.8;
            } else if (isGoal) {
              fill = 'rgba(245, 158, 11, 0.25)';
              stroke = '#F59E0B';
              strokeWidth = 1.8;
            } else if (isPath) {
              fill = 'rgba(59, 130, 246, 0.34)';
              stroke = accentColor;
              strokeWidth = 1.5;
            } else if (isFrontier && isAnimating) {
              fill = 'rgba(96, 165, 250, 0.28)';
              stroke = '#60A5FA';
            } else if (isVisited) {
              fill = 'rgba(59, 130, 246, 0.12)';
              stroke = '#2B3B5E';
            }

            return (
              <g
                key={idx}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleHexPointerDown(idx);
                }}
                onPointerEnter={() => handleHexPointerEnter(idx)}
                className="cursor-pointer"
              >
                <polygon
                  points={hexPolygonPoints(x, y, HEX_R - 1.8)}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                />
                {isStart && (
                  <text
                    x={x}
                    y={y + 4}
                    textAnchor="middle"
                    fill="#22C55E"
                    fontSize={11}
                    fontWeight={700}
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    pointerEvents="none"
                  >
                    S
                  </text>
                )}
                {isGoal && (
                  <text
                    x={x}
                    y={y + 4}
                    textAnchor="middle"
                    fill="#F59E0B"
                    fontSize={11}
                    fontWeight={700}
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    pointerEvents="none"
                  >
                    G
                  </text>
                )}
                {!isStart && !isGoal && showCoords && (
                  <text
                    x={x}
                    y={y + 3}
                    textAnchor="middle"
                    fill="#636875"
                    fontSize={7.5}
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    pointerEvents="none"
                  >
                    {c},{r}
                  </text>
                )}
              </g>
            );
          })}

          {pathPolyline && (
            <polyline
              points={pathPolyline}
              fill="none"
              stroke={accentColor}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              pointerEvents="none"
              opacity={0.9}
            />
          )}
        </svg>
      </div>

      {/* Footer Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#161922]/70 px-4 py-2.5">
        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-[#9499A6]">
          <span>
            VISITED <span className="text-[#ECEEF2]">{visibleVisitedCount}</span>
          </span>
          <span className="text-[#2A2F40]">|</span>
          <span>
            PATH{' '}
            <span className={trace.found ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
              {trace.found ? `${Math.max(0, trace.path.length - 1)} hops` : 'BLOCKED'}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (isAnimating) setIsAnimating(false);
              else startAnimation();
            }}
            className="inline-flex h-7 items-center gap-1.5 rounded border border-[#3B82F6]/50 bg-[#192338] px-3 text-[11.5px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#22304D] cursor-pointer"
          >
            {isAnimating ? (
              <>
                <Square className="h-3 w-3 text-[#EF4444]" strokeWidth={2} />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 text-[#22C55E]" strokeWidth={2} />
                <span>Run Wave</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setWalls(new Set());
              setIsAnimating(false);
              setRevealedSteps(TOTAL_HEX);
            }}
            className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#0F1117] px-2.5 text-[11.5px] font-medium text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <Eraser className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Clear Walls</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setStartIdx(idxOf(1, 3));
              setGoalIdx(idxOf(11, 3));
              setWalls(buildDefaultWalls());
              startAnimation();
            }}
            aria-label="Reset maze layout"
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:border-[#3B82F6]/60 hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </div>
  );
};
