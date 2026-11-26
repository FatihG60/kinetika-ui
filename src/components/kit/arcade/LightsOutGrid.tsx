import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Grid3X3, Lightbulb, RotateCcw, Shuffle } from 'lucide-react';

export interface LightsOutGridProps {
  /** Number of reverse toggle moves used to scramble from the solved state (3 to 15) */
  scrambleDepth?: number;
  /** Shows row/column tactical coordinate labels (A1-E5) */
  showCoordinates?: boolean;
  /** Enables optimal GF(2) hint calculation and pulse highlight */
  hintEnabled?: boolean;
  /** Primary accent color for illuminated tiles, hint halo, and solved wave */
  accentColor?: string;
  /** Incrementing key to generate a fresh solvable scramble */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

const GRID_SIZE = 5;
const CELL_COUNT = GRID_SIZE * GRID_SIZE;
const COL_LABELS = ['A', 'B', 'C', 'D', 'E'] as const;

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

function getToggleMask(idx: number): number {
  const row = Math.floor(idx / GRID_SIZE);
  const col = idx % GRID_SIZE;
  let mask = 1 << idx;
  if (row > 0) mask |= 1 << (idx - GRID_SIZE);
  if (row < GRID_SIZE - 1) mask |= 1 << (idx + GRID_SIZE);
  if (col > 0) mask |= 1 << (idx - 1);
  if (col < GRID_SIZE - 1) mask |= 1 << (idx + 1);
  return mask;
}

const TOGGLE_MASKS: ReadonlyArray<number> = Array.from({ length: CELL_COUNT }, (_, idx) =>
  getToggleMask(idx),
);

function generateSolvableMask(depth: number, seed: number): number {
  const rand = createRng(seed);
  const pool = Array.from({ length: CELL_COUNT }, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }

  const movesCount = clamp(Math.round(depth), 1, CELL_COUNT);
  let stateMask = 0;
  for (let i = 0; i < movesCount; i += 1) {
    stateMask ^= TOGGLE_MASKS[pool[i]];
  }

  if (stateMask === 0) {
    stateMask ^= TOGGLE_MASKS[pool[0]];
  }
  return stateMask;
}

function popcount25(mask: number): number {
  let m = mask & 0x1ffffff;
  let count = 0;
  while (m !== 0) {
    m &= m - 1;
    count += 1;
  }
  return count;
}

/**
 * Exact GF(2) solver over all 4 nullspace variants of 5x5 Lights Out
 * so hints always propose a minimum-move optimal cell.
 */
function solveMinimumMoves(stateMask: number): number[] {
  if ((stateMask & 0x1ffffff) === 0) return [];

  const rows = new Array<number>(CELL_COUNT);
  for (let r = 0; r < CELL_COUNT; r += 1) {
    let rowMask = 0;
    for (let c = 0; c < CELL_COUNT; c += 1) {
      if ((TOGGLE_MASKS[c] >>> r) & 1) {
        rowMask |= 1 << c;
      }
    }
    if ((stateMask >>> r) & 1) {
      rowMask |= 1 << CELL_COUNT;
    }
    rows[r] = rowMask;
  }

  const pivotRowForCol = new Array<number>(CELL_COUNT).fill(-1);
  let currentRow = 0;

  for (let col = 0; col < CELL_COUNT && currentRow < CELL_COUNT; col += 1) {
    let pivot = -1;
    for (let r = currentRow; r < CELL_COUNT; r += 1) {
      if ((rows[r] >>> col) & 1) {
        pivot = r;
        break;
      }
    }
    if (pivot === -1) continue;

    if (pivot !== currentRow) {
      const tmp = rows[currentRow];
      rows[currentRow] = rows[pivot];
      rows[pivot] = tmp;
    }

    for (let r = 0; r < CELL_COUNT; r += 1) {
      if (r !== currentRow && ((rows[r] >>> col) & 1)) {
        rows[r] ^= rows[currentRow];
      }
    }

    pivotRowForCol[col] = currentRow;
    currentRow += 1;
  }

  const freeCols: number[] = [];
  for (let col = 0; col < CELL_COUNT; col += 1) {
    if (pivotRowForCol[col] === -1) {
      freeCols.push(col);
    }
  }

  let bestSolutionMask = 0;
  let bestWeight = CELL_COUNT + 1;
  const comboCount = 1 << freeCols.length;

  for (let combo = 0; combo < comboCount; combo += 1) {
    let candidate = 0;
    for (let f = 0; f < freeCols.length; f += 1) {
      if ((combo >>> f) & 1) {
        candidate |= 1 << freeCols[f];
      }
    }

    for (let col = 0; col < CELL_COUNT; col += 1) {
      const prow = pivotRowForCol[col];
      if (prow === -1) continue;
      const rhs = (rows[prow] >>> CELL_COUNT) & 1;
      const freeParity = popcount25(rows[prow] & candidate) & 1;
      if ((rhs ^ freeParity) === 1) {
        candidate |= 1 << col;
      }
    }

    const weight = popcount25(candidate);
    if (weight < bestWeight) {
      bestWeight = weight;
      bestSolutionMask = candidate;
    }
  }

  const indices: number[] = [];
  for (let i = 0; i < CELL_COUNT; i += 1) {
    if ((bestSolutionMask >>> i) & 1) {
      indices.push(i);
    }
  }
  return indices;
}

export const LightsOutGrid: React.FC<LightsOutGridProps> = ({
  scrambleDepth = 7,
  showCoordinates = true,
  hintEnabled = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeDepth = clamp(Math.round(finiteOr(scrambleDepth, 7)), 3, 15);
  const accentRgb = useMemo(
    () => parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
    [accentColor],
  );

  const [seedNonce, setSeedNonce] = useState<number>(1);
  const initialMask = useMemo(
    () => generateSolvableMask(safeDepth, 409 + replayKey * 73 + seedNonce * 131),
    [safeDepth, replayKey, seedNonce],
  );

  const [boardMask, setBoardMask] = useState<number>(initialMask);
  const [moves, setMoves] = useState<number>(0);
  const [hintCell, setHintCell] = useState<number | null>(null);
  const [lastClicked, setLastClicked] = useState<number | null>(null);
  const [waveTick, setWaveTick] = useState<number>(0);
  const [waveOrigin, setWaveOrigin] = useState<number>(12);

  useEffect(() => {
    setBoardMask(initialMask);
    setMoves(0);
    setHintCell(null);
    setLastClicked(null);
    setWaveTick(0);
  }, [initialMask]);

  const optimalSolution = useMemo(() => solveMinimumMoves(boardMask), [boardMask]);
  const litCount = useMemo(() => popcount25(boardMask), [boardMask]);
  const isSolved = litCount === 0;

  const waveOriginRef = useRef<number>(waveOrigin);
  waveOriginRef.current = waveOrigin;

  useEffect(() => {
    if (!isSolved) {
      setWaveTick(0);
      return undefined;
    }

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (motionMq?.matches) {
      setWaveTick(1);
      return undefined;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let progress = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
      lastTime = now;
      if (Number.isFinite(dt)) {
        progress += dt * 3.8;
        setWaveTick(progress);
      }
      if (progress < 9.5) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onVisibility = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.cancelAnimationFrame(rafId);
    };
  }, [isSolved]);

  const handleToggleCell = useCallback(
    (idx: number) => {
      if (isSolved) return;
      const nextMask = boardMask ^ TOGGLE_MASKS[idx];
      setBoardMask(nextMask);
      setMoves((m) => m + 1);
      setLastClicked(idx);
      setHintCell(null);
      if ((nextMask & 0x1ffffff) === 0) {
        setWaveOrigin(idx);
      }
    },
    [boardMask, isSolved],
  );

  const handleResetBoard = () => {
    setBoardMask(initialMask);
    setMoves(0);
    setHintCell(null);
    setLastClicked(null);
    setWaveTick(0);
  };

  const handleNewScramble = () => {
    setSeedNonce((n) => n + 1);
  };

  const handleRequestHint = () => {
    if (!hintEnabled || isSolved || optimalSolution.length === 0) return;
    setHintCell(optimalSolution[0]);
  };

  const lastRow = lastClicked !== null ? Math.floor(lastClicked / GRID_SIZE) : -1;
  const lastCol = lastClicked !== null ? lastClicked % GRID_SIZE : -1;
  const originRow = Math.floor(waveOrigin / GRID_SIZE);
  const originCol = waveOrigin % GRID_SIZE;

  return (
    <div
      className={`w-full max-w-[540px] rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-2xl select-none overflow-hidden ${className}`}
    >
      {/* Tactical Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#161922]/90 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#0F1117]">
            <Grid3X3 className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          </span>
          <div>
            <div className="text-[12.5px] font-semibold tracking-tight text-[#ECEEF2]">
              Lights Out Matrix
            </div>
            <div className="font-mono text-[10px] text-[#636875]">
              5x5 GF(2) SOLVABLE PUZZLE
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-3 rounded-md border border-[#1E2230] bg-[#0A0B0E] px-2.5 py-1 font-mono text-[11px] tabular-nums">
            <span className="text-[#636875]">
              MOVES <span className="text-[#ECEEF2]">{moves}</span>
            </span>
            <span className="text-[#2A2F40]">|</span>
            <span className="text-[#636875]">
              PAR <span className="text-[#60A5FA]">{optimalSolution.length}</span>
            </span>
            <span className="text-[#2A2F40]">|</span>
            <span className="text-[#636875]">
              LIT <span className="text-[#ECEEF2]">{litCount}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Matrix Stage */}
      <div className="relative flex flex-col items-center justify-center bg-[#0A0B0E] px-4 py-4">
        <div className="w-full max-w-[336px]">
          {showCoordinates && (
            <div className="mb-1.5 grid grid-cols-[18px_repeat(5,1fr)] gap-1.5 text-center font-mono text-[10px] text-[#636875]">
              <span />
              {COL_LABELS.map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
          )}

          <div className="space-y-1.5">
            {Array.from({ length: GRID_SIZE }, (_, row) => (
              <div
                key={row}
                className={`grid gap-1.5 ${
                  showCoordinates ? 'grid-cols-[18px_repeat(5,1fr)]' : 'grid-cols-5'
                }`}
              >
                {showCoordinates && (
                  <div className="flex items-center justify-center font-mono text-[10px] text-[#636875]">
                    {row + 1}
                  </div>
                )}

                {Array.from({ length: GRID_SIZE }, (__, col) => {
                  const idx = row * GRID_SIZE + col;
                  const isLit = ((boardMask >>> idx) & 1) === 1;
                  const isHint = hintEnabled && hintCell === idx && !isSolved;
                  const isAdjacentToLast =
                    !isSolved &&
                    lastClicked !== null &&
                    Math.abs(row - lastRow) + Math.abs(col - lastCol) <= 1;

                  const distFromWave = Math.hypot(row - originRow, col - originCol);
                  const waveIntensity = isSolved
                    ? Math.max(0, 1 - Math.abs(waveTick - distFromWave) / 1.55)
                    : 0;

                  const cellStyle: React.CSSProperties = isSolved
                    ? {
                        borderColor:
                          waveIntensity > 0.12
                            ? `rgba(34, 197, 94, ${(0.35 + waveIntensity * 0.65).toFixed(2)})`
                            : 'rgba(34, 197, 94, 0.25)',
                        backgroundColor:
                          waveIntensity > 0.12
                            ? `rgba(34, 197, 94, ${(0.08 + waveIntensity * 0.28).toFixed(2)})`
                            : '#101614',
                        transform:
                          waveIntensity > 0.12
                            ? `scale(${(1 + waveIntensity * 0.06).toFixed(3)})`
                            : 'scale(1)',
                      }
                    : isLit
                      ? {
                          borderColor: `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.85)`,
                          backgroundColor: `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.26)`,
                          boxShadow: `0 0 18px rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.35), inset 0 0 12px rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.24)`,
                        }
                      : {
                          borderColor: isAdjacentToLast ? '#2E364A' : '#1E2230',
                          backgroundColor: '#13161F',
                        };

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleToggleCell(idx)}
                      aria-label={`Cell ${COL_LABELS[col]}${row + 1}, ${isLit ? 'lit' : 'off'}`}
                      aria-pressed={isLit}
                      style={cellStyle}
                      className={`group relative aspect-square w-full rounded-lg border transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#3B82F6] cursor-pointer ${
                        isSolved ? 'cursor-default' : 'active:scale-95 hover:border-[#3B82F6]/60'
                      }`}
                    >
                      {/* Inner tactical core LED */}
                      <span
                        className="absolute inset-[28%] rounded transition-all duration-150"
                        style={
                          isSolved
                            ? {
                                backgroundColor: `rgba(34, 197, 94, ${(0.2 + waveIntensity * 0.6).toFixed(2)})`,
                              }
                            : isLit
                              ? {
                                  backgroundColor: accentColor,
                                  boxShadow: `0 0 10px ${accentColor}`,
                                }
                              : {
                                  backgroundColor: '#1B1F2C',
                                }
                        }
                      />

                      {/* Optimal GF(2) hint pulse ring */}
                      {isHint && (
                        <>
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -inset-0.5 rounded-lg border-2 animate-ping opacity-65"
                            style={{ borderColor: '#F59E0B' }}
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 rounded-lg border-2"
                            style={{ borderColor: '#F59E0B' }}
                          />
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Status / Solved Banner */}
        <div className="mt-3 flex h-7 items-center justify-center">
          {isSolved ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#22C55E]/40 bg-[#22C55E]/12 px-3 py-1 font-mono text-[11px] font-medium text-[#22C55E]">
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>MATRIX CLEARED IN {moves} MOVES</span>
            </div>
          ) : hintCell !== null ? (
            <div className="font-mono text-[11px] text-[#F59E0B]">
              HINT TARGET: {COL_LABELS[hintCell % GRID_SIZE]}
              {Math.floor(hintCell / GRID_SIZE) + 1} · {optimalSolution.length} MOVES TO CLEAR
            </div>
          ) : (
            <div className="font-mono text-[11px] text-[#636875]">
              CLICK TILE TO INVERT CROSS NEIGHBORS · EXTINGUISH ALL CELLS
            </div>
          )}
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#161922]/70 px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleRequestHint}
            disabled={!hintEnabled || isSolved}
            className="inline-flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#0F1117] px-2.5 text-[11.5px] font-medium text-[#ECEEF2] transition-colors hover:border-[#F59E0B]/60 hover:text-[#F59E0B] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            <Lightbulb className="h-3.5 w-3.5 text-[#F59E0B]" strokeWidth={1.6} />
            <span>Hint</span>
          </button>

          <button
            type="button"
            onClick={handleResetBoard}
            className="inline-flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#0F1117] px-2.5 text-[11.5px] font-medium text-[#9499A6] transition-colors hover:border-[#3B82F6]/50 hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Reset</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleNewScramble}
          className="inline-flex h-7 items-center gap-1.5 rounded border border-[#3B82F6]/45 bg-[#192338] px-3 text-[11.5px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#22304D] cursor-pointer"
        >
          <Shuffle className="h-3.5 w-3.5 text-[#60A5FA]" strokeWidth={1.6} />
          <span>New Scramble</span>
        </button>
      </div>
    </div>
  );
};
