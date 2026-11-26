import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GitBranch, Pause, Play, RotateCcw } from 'lucide-react';

export type LSystemSpecies = 'fern' | 'binary-tree' | 'koch-bush';

export interface LSystemBotanyProps {
  /** Botanical fractal grammar preset */
  species?: LSystemSpecies;
  /** Recursive L-System rewrite depth (2 to 5) */
  iterations?: number;
  /** Turning angle in degrees at each branching symbol */
  branchAngle?: number;
  /** Harmonic wind sway multiplier propagated by branch depth */
  windSway?: number;
  /** Primary accent color for terminal foliage buds and highlight strokes */
  accentColor?: string;
  /** Incrementing key to replay the progressive botanical growth sweep */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface GrammarSpec {
  id: LSystemSpecies;
  label: string;
  axiom: string;
  rules: Record<string, string>;
  initialAngleDeg: number;
}

interface RawSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  depth: number;
  isTip: boolean;
}

const SPECIES_SPECS: Record<LSystemSpecies, GrammarSpec> = {
  fern: {
    id: 'fern',
    label: 'Fractal Fern',
    axiom: 'X',
    rules: {
      X: 'F-[[X]+X]+F[+FX]-X',
      F: 'FF',
    },
    initialAngleDeg: -76,
  },
  'binary-tree': {
    id: 'binary-tree',
    label: 'Binary Tree',
    axiom: 'X',
    rules: {
      X: 'F[+X][-X]FX',
      F: 'FF',
    },
    initialAngleDeg: -90,
  },
  'koch-bush': {
    id: 'koch-bush',
    label: 'Koch Bush',
    axiom: 'X',
    rules: {
      X: 'F[-X][+X]F[-X+X]',
      F: 'FF',
    },
    initialAngleDeg: -90,
  },
};

const SPECIES_ORDER: LSystemSpecies[] = ['fern', 'binary-tree', 'koch-bush'];
const VIEW_W = 600;
const VIEW_H = 320;
const MAX_STRING_LEN = 18000;

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function expandLSystem(spec: GrammarSpec, iterations: number): string {
  let current = spec.axiom;
  for (let i = 0; i < iterations; i += 1) {
    let next = '';
    for (let c = 0; c < current.length; c += 1) {
      const ch = current[c];
      next += spec.rules[ch] ?? ch;
      if (next.length > MAX_STRING_LEN) {
        return next.slice(0, MAX_STRING_LEN);
      }
    }
    current = next;
  }
  return current;
}

function traceTurtle(
  program: string,
  initialAngleDeg: number,
  branchAngleDeg: number,
  swayTime: number,
  windSway: number,
): {
  segments: RawSegment[];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  maxDepth: number;
} {
  const stack: Array<{ x: number; y: number; angle: number; depth: number }> = [];
  let x = 0;
  let y = 0;
  let angle = (initialAngleDeg * Math.PI) / 180;
  let depth = 0;
  const turnRad = (branchAngleDeg * Math.PI) / 180;
  const stepLen = 6;

  let minX = 0;
  let maxX = 0;
  let minY = 0;
  let maxY = 0;
  let maxDepth = 1;
  const segments: RawSegment[] = [];

  for (let i = 0; i < program.length; i += 1) {
    const ch = program[i];
    if (ch === 'F') {
      const swayOffset =
        windSway > 0
          ? Math.sin(swayTime * 1.65 + depth * 0.65 + x * 0.025) *
            0.022 *
            windSway *
            (0.35 + depth * 0.25)
          : 0;
      const nx = x + Math.cos(angle + swayOffset) * stepLen;
      const ny = y + Math.sin(angle + swayOffset) * stepLen;
      const nextCh = program[i + 1];
      const isTip = nextCh === ']' || nextCh === undefined || nextCh === 'X';

      segments.push({ x1: x, y1: y, x2: nx, y2: ny, depth, isTip });
      if (nx < minX) minX = nx;
      if (nx > maxX) maxX = nx;
      if (ny < minY) minY = ny;
      if (ny > maxY) maxY = ny;
      if (depth > maxDepth) maxDepth = depth;
      x = nx;
      y = ny;
    } else if (ch === '+') {
      angle += turnRad;
    } else if (ch === '-') {
      angle -= turnRad;
    } else if (ch === '[') {
      stack.push({ x, y, angle, depth });
      depth += 1;
    } else if (ch === ']') {
      const popped = stack.pop();
      if (popped) {
        x = popped.x;
        y = popped.y;
        angle = popped.angle;
        depth = popped.depth;
      }
    }
  }

  return { segments, minX, maxX, minY, maxY, maxDepth };
}

function buildPaths(
  program: string,
  spec: GrammarSpec,
  branchAngleDeg: number,
  swayTime: number,
  windSway: number,
  growthFrac: number,
  baseBounds: { minX: number; maxX: number; minY: number; maxY: number },
): {
  tiers: [string, string, string, string];
  tipsPath: string;
  segmentCount: number;
} {
  const { segments, maxDepth } = traceTurtle(
    program,
    spec.initialAngleDeg,
    branchAngleDeg,
    swayTime,
    windSway,
  );

  const spanX = Math.max(12, baseBounds.maxX - baseBounds.minX);
  const spanY = Math.max(12, baseBounds.maxY - baseBounds.minY);
  const padX = 54;
  const padTop = 26;
  const padBottom = 26;
  const scale = Math.min((VIEW_W - padX * 2) / spanX, (VIEW_H - padTop - padBottom) / spanY);
  const midX = (baseBounds.minX + baseBounds.maxX) * 0.5;
  const bottomY = baseBounds.maxY;
  const offsetX = VIEW_W * 0.5 - midX * scale;
  const offsetY = VIEW_H - padBottom - bottomY * scale;

  const limit = clamp(growthFrac, 0, 1) * segments.length;
  const fullCount = Math.floor(limit);
  const partialFrac = limit - fullCount;

  const tiers: [string, string, string, string] = ['', '', '', ''];
  let tipsPath = '';
  const safeMaxDepth = Math.max(1, maxDepth);

  for (let i = 0; i < segments.length; i += 1) {
    if (i > fullCount) break;
    const seg = segments[i];
    const t = i === fullCount ? partialFrac : 1;
    if (t <= 0.01) break;

    const sx1 = (seg.x1 * scale + offsetX).toFixed(1);
    const sy1 = (seg.y1 * scale + offsetY).toFixed(1);
    const ex = seg.x1 + (seg.x2 - seg.x1) * t;
    const ey = seg.y1 + (seg.y2 - seg.y1) * t;
    const sx2 = (ex * scale + offsetX).toFixed(1);
    const sy2 = (ey * scale + offsetY).toFixed(1);

    const tierIdx = Math.min(3, Math.floor((seg.depth / safeMaxDepth) * 4));
    tiers[tierIdx] += `M${sx1} ${sy1}L${sx2} ${sy2}`;

    if (seg.isTip && t > 0.85) {
      const r = 1.6;
      const cx = Number(sx2);
      const cy = Number(sy2);
      tipsPath += `M${(cx - r).toFixed(1)} ${cy.toFixed(1)}a${r} ${r} 0 1 0 ${(r * 2).toFixed(1)} 0a${r} ${r} 0 1 0 -${(r * 2).toFixed(1)} 0`;
    }
  }

  return { tiers, tipsPath, segmentCount: segments.length };
}

export const LSystemBotany: React.FC<LSystemBotanyProps> = ({
  species = 'fern',
  iterations = 4,
  branchAngle = 24,
  windSway = 0.8,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [activeSpecies, setActiveSpecies] = useState<LSystemSpecies>(species);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [localReplay, setLocalReplay] = useState<number>(0);

  useEffect(() => {
    setActiveSpecies(species);
  }, [species]);

  const safeIter = Math.round(clamp(finiteOr(iterations, 4), 2, 5));
  const safeAngle = clamp(finiteOr(branchAngle, 24), 8, 55);
  const safeWind = clamp(finiteOr(windSway, 0.8), 0, 3);

  const spec = SPECIES_SPECS[activeSpecies] ?? SPECIES_SPECS.fern;

  const { program, baseBounds, totalSegments } = useMemo(() => {
    const prog = expandLSystem(spec, safeIter);
    const traced = traceTurtle(prog, spec.initialAngleDeg, safeAngle, 0, 0);
    return {
      program: prog,
      baseBounds: {
        minX: traced.minX,
        maxX: traced.maxX,
        minY: traced.minY,
        maxY: traced.maxY,
      },
      totalSegments: traced.segments.length,
    };
  }, [spec, safeIter, safeAngle]);

  const initialStatic = useMemo(
    () => buildPaths(program, spec, safeAngle, 0, 0, 1, baseBounds),
    [program, spec, safeAngle, baseBounds],
  );

  const [paths, setPaths] = useState(initialStatic);
  const growthRef = useRef<number>(1);
  const swayTimeRef = useRef<number>(0);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      growthRef.current = 1;
      setPaths(buildPaths(program, spec, safeAngle, 0, 0, 1, baseBounds));
      return;
    }
    growthRef.current = 0.02;
  }, [program, spec, safeAngle, replayKey, localReplay, baseBounds]);

  useEffect(() => {
    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    if (motionMq?.matches) {
      growthRef.current = 1;
      setPaths(buildPaths(program, spec, safeAngle, 0, 0, 1, baseBounds));
      return undefined;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      let dirty = false;
      if (growthRef.current < 1) {
        growthRef.current = Math.min(1, growthRef.current + dt * 0.95);
        dirty = true;
      }
      if (!isPaused && safeWind > 0.01) {
        swayTimeRef.current += dt;
        dirty = true;
      }

      if (dirty) {
        setPaths(
          buildPaths(
            program,
            spec,
            safeAngle,
            swayTimeRef.current,
            safeWind,
            growthRef.current,
            baseBounds,
          ),
        );
      }

      if (growthRef.current < 1 || (!isPaused && safeWind > 0.01)) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Ensure at least one frame renders immediately when settings change while paused
    setPaths(
      buildPaths(
        program,
        spec,
        safeAngle,
        swayTimeRef.current,
        safeWind,
        growthRef.current,
        baseBounds,
      ),
    );

    if (growthRef.current < 1 || (!isPaused && safeWind > 0.01)) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [program, spec, safeAngle, safeWind, isPaused, baseBounds]);

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <GitBranch className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            L-System Botany // {spec.label}
          </span>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-[#9499A6]">
          D{safeIter} · {totalSegments} segments
        </span>
      </div>

      <div className="relative flex h-[270px] sm:h-[310px] w-full items-center justify-center overflow-hidden bg-[#0A0B0E]">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="h-full w-full select-none"
          role="img"
          aria-label={`Generative ${spec.label} L-System fractal SVG`}
        >
          {/* Architectural axis grid */}
          <g stroke="#161A25" strokeWidth="1">
            <line x1={VIEW_W * 0.5} y1={14} x2={VIEW_W * 0.5} y2={VIEW_H - 14} strokeDasharray="3 4" />
            <line x1={28} y1={VIEW_H - 26} x2={VIEW_W - 28} y2={VIEW_H - 26} />
          </g>

          {/* Tapered SVG branch tiers */}
          <path d={paths.tiers[0]} fill="none" stroke="#9499A6" strokeWidth={2.5} strokeLinecap="round" />
          <path d={paths.tiers[1]} fill="none" stroke="#B6BCC9" strokeWidth={1.75} strokeLinecap="round" />
          <path d={paths.tiers[2]} fill="none" stroke={accentColor} strokeOpacity={0.85} strokeWidth={1.2} strokeLinecap="round" />
          <path d={paths.tiers[3]} fill="none" stroke="#ECEEF2" strokeOpacity={0.78} strokeWidth={0.85} strokeLinecap="round" />

          {/* Terminal botanical node buds */}
          {paths.tipsPath && (
            <path d={paths.tipsPath} fill={accentColor} fillOpacity={0.88} />
          )}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {SPECIES_ORDER.map((id) => {
            const item = SPECIES_SPECS[id];
            const active = activeSpecies === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveSpecies(id)}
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
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
          >
            {isPaused ? (
              <>
                <Play className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.75} />
                <span>Sway</span>
              </>
            ) : (
              <>
                <Pause className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
                <span>Freeze</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setLocalReplay((n) => n + 1)}
            className="inline-flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            <span>Regrow</span>
          </button>
        </div>
      </div>
    </div>
  );
};
