import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, PenTool, Play, Trash2, Undo2 } from 'lucide-react';

export interface SignaturePoint {
  x: number;
  y: number;
  w: number;
  t: number;
}

export interface SignaturePadProps {
  /** Base calligraphic nib thickness in SVG user units */
  strokeWidth?: number;
  /** Exponential smoothing factor for velocity & stroke width (0.1 - 0.95) */
  smoothing?: number;
  /** Ink stroke fill color */
  penColor?: string;
  /** Accent color for active baseline markers, replay highlight, and controls */
  accentColor?: string;
  /** Render Undo, Clear, Replay, and Copy SVG Path toolbar */
  showToolbar?: boolean;
  /** Incrementing key to programmatically trigger animated stroke replay */
  replayKey?: number;
  /** Optional container className */
  className?: string;
}

const VIEWBOX_W = 640;
const VIEWBOX_H = 240;

const SPECIMEN_POINTS: { x: number; y: number; t: number }[][] = [
  [
    { x: 112, y: 158, t: 0 },
    { x: 122, y: 120, t: 28 },
    { x: 136, y: 84, t: 54 },
    { x: 152, y: 64, t: 80 },
    { x: 162, y: 62, t: 108 },
    { x: 160, y: 88, t: 132 },
    { x: 148, y: 128, t: 156 },
    { x: 138, y: 156, t: 184 },
    { x: 156, y: 130, t: 210 },
    { x: 184, y: 98, t: 234 },
    { x: 204, y: 86, t: 264 },
    { x: 194, y: 106, t: 292 },
    { x: 166, y: 120, t: 316 },
    { x: 186, y: 138, t: 342 },
    { x: 214, y: 154, t: 372 },
    { x: 244, y: 148, t: 404 },
    { x: 274, y: 130, t: 432 },
    { x: 298, y: 118, t: 460 },
    { x: 314, y: 128, t: 486 },
    { x: 302, y: 146, t: 514 },
    { x: 322, y: 148, t: 542 },
    { x: 348, y: 126, t: 568 },
    { x: 374, y: 120, t: 596 },
    { x: 392, y: 144, t: 622 },
    { x: 422, y: 146, t: 650 },
    { x: 454, y: 124, t: 680 },
    { x: 482, y: 122, t: 712 },
    { x: 514, y: 142, t: 744 },
  ],
  [
    { x: 266, y: 172, t: 840 },
    { x: 324, y: 168, t: 874 },
    { x: 392, y: 164, t: 904 },
    { x: 464, y: 158, t: 936 },
    { x: 526, y: 154, t: 974 },
  ],
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function buildWeightedStroke(
  rawPoints: { x: number; y: number; t: number }[],
  baseWidth: number,
  smoothing: number,
): SignaturePoint[] {
  if (rawPoints.length === 0) return [];
  const smooth = Math.max(0.1, Math.min(0.95, smoothing));
  let emaVelocity = 0.45;
  const result: SignaturePoint[] = [];

  for (let i = 0; i < rawPoints.length; i += 1) {
    const pt = rawPoints[i];
    if (i > 0) {
      const prev = rawPoints[i - 1];
      const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
      const dtMs = Math.max(6, pt.t - prev.t);
      const instVel = Math.min(3.5, dist / dtMs);
      emaVelocity = emaVelocity * smooth + instVel * (1 - smooth);
    }
    const speedFactor = Math.max(0, Math.min(1, emaVelocity / 1.8));
    const widthScale = 1.32 - speedFactor * 0.86;
    const endTaper =
      i === 0 || i === rawPoints.length - 1
        ? 0.42
        : i === 1 || i === rawPoints.length - 2
          ? 0.76
          : 1;
    result.push({
      x: pt.x,
      y: pt.y,
      w: Math.max(0.65, baseWidth * widthScale * endTaper * 0.5),
      t: pt.t,
    });
  }

  return result;
}

/**
 * Generates a smooth closed quadratic-Bezier calligraphic outline path from
 * timestamped variable-width points.
 */
function buildCalligraphicPath(points: SignaturePoint[]): string {
  const n = points.length;
  if (n === 0) return '';
  if (n === 1) {
    const p = points[0];
    const r = Math.max(0.8, p.w);
    return `M ${(p.x - r).toFixed(2)} ${p.y.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(p.x + r).toFixed(2)} ${p.y.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(p.x - r).toFixed(2)} ${p.y.toFixed(2)} Z`;
  }

  const left: { x: number; y: number }[] = [];
  const right: { x: number; y: number }[] = [];

  for (let i = 0; i < n; i += 1) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(n - 1, i + 1)];
    let dx = next.x - prev.x;
    let dy = next.y - prev.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.0001) {
      dx = 1;
      dy = 0;
    } else {
      dx /= len;
      dy /= len;
    }
    const nx = -dy;
    const ny = dx;
    const w = points[i].w;
    left.push({ x: points[i].x + nx * w, y: points[i].y + ny * w });
    right.push({ x: points[i].x - nx * w, y: points[i].y - ny * w });
  }

  const d: string[] = [`M ${left[0].x.toFixed(2)} ${left[0].y.toFixed(2)}`];

  for (let i = 1; i < n - 1; i += 1) {
    const midX = (left[i].x + left[i + 1].x) * 0.5;
    const midY = (left[i].y + left[i + 1].y) * 0.5;
    d.push(`Q ${left[i].x.toFixed(2)} ${left[i].y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`);
  }

  const endLeft = left[n - 1];
  const endRight = right[n - 1];
  const endCenter = points[n - 1];
  d.push(`L ${endLeft.x.toFixed(2)} ${endLeft.y.toFixed(2)}`);
  d.push(
    `Q ${(endCenter.x + (endLeft.x - endCenter.x) * 0.2).toFixed(2)} ${(endCenter.y + (endLeft.y - endCenter.y) * 0.2).toFixed(2)} ${endRight.x.toFixed(2)} ${endRight.y.toFixed(2)}`,
  );

  for (let i = n - 2; i > 0; i -= 1) {
    const midX = (right[i].x + right[i - 1].x) * 0.5;
    const midY = (right[i].y + right[i - 1].y) * 0.5;
    d.push(
      `Q ${right[i].x.toFixed(2)} ${right[i].y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`,
    );
  }

  d.push(`L ${right[0].x.toFixed(2)} ${right[0].y.toFixed(2)}`);
  d.push('Z');
  return d.join(' ');
}

interface StoredStroke {
  points: SignaturePoint[];
  isSpecimen: boolean;
}

export const SignaturePad: React.FC<SignaturePadProps> = ({
  strokeWidth = 3.2,
  smoothing = 0.65,
  penColor = '#ECEEF2',
  accentColor = '#3B82F6',
  showToolbar = true,
  replayKey = 0,
  className = '',
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const strokeStartTimeRef = useRef<number>(0);
  const lastSampleRef = useRef<{ x: number; y: number; t: number; vel: number } | null>(null);
  const replayRafRef = useRef<number>(0);
  const replayCleanRef = useRef<(() => void) | null>(null);

  const [storedStrokes, setStoredStrokes] = useState<StoredStroke[]>(() =>
    SPECIMEN_POINTS.map((raw) => ({
      points: buildWeightedStroke(raw, strokeWidth, smoothing),
      isSpecimen: true,
    })),
  );
  const [activeStroke, setActiveStroke] = useState<SignaturePoint[]>([]);
  const [replayTime, setReplayTime] = useState<number | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  // Re-weight unedited specimen strokes live when Inspector adjusts strokeWidth/smoothing
  const strokes = useMemo<SignaturePoint[][]>(() => {
    let specIdx = 0;
    return storedStrokes.map((s) => {
      if (s.isSpecimen && SPECIMEN_POINTS[specIdx]) {
        const raw = SPECIMEN_POINTS[specIdx];
        specIdx += 1;
        return buildWeightedStroke(raw, strokeWidth, smoothing);
      }
      return s.points;
    });
  }, [storedStrokes, strokeWidth, smoothing]);

  const stopReplay = useCallback(() => {
    if (replayCleanRef.current) {
      replayCleanRef.current();
      replayCleanRef.current = null;
    }
    if (replayRafRef.current) {
      cancelAnimationFrame(replayRafRef.current);
      replayRafRef.current = 0;
    }
    setReplayTime(null);
  }, []);

  const startReplay = useCallback(() => {
    if (strokes.length === 0) return;
    if (prefersReducedMotion()) {
      stopReplay();
      return;
    }

    stopReplay();
    const maxT = strokes.reduce((acc, s) => {
      const last = s[s.length - 1];
      return last ? Math.max(acc, last.t) : acc;
    }, 0);

    if (maxT <= 0) {
      setReplayTime(null);
      return;
    }

    let elapsed = 0;
    let lastNow = performance.now();
    setReplayTime(0);

    const step = (now: number) => {
      const dt = Math.max(0, Math.min((now - lastNow) / 1000, 0.05));
      lastNow = now;

      if (document.hidden) {
        replayRafRef.current = 0;
        return;
      }

      elapsed += dt * 1000;
      if (elapsed >= maxT + 80) {
        stopReplay();
        return;
      }
      setReplayTime(elapsed);
      replayRafRef.current = requestAnimationFrame(step);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (replayRafRef.current) {
          cancelAnimationFrame(replayRafRef.current);
          replayRafRef.current = 0;
        }
      } else if (!replayRafRef.current) {
        lastNow = performance.now();
        replayRafRef.current = requestAnimationFrame(step);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    replayCleanRef.current = () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };

    if (!document.hidden) {
      replayRafRef.current = requestAnimationFrame(step);
    }
  }, [strokes, stopReplay]);

  useEffect(() => {
    if (replayKey > 0) {
      startReplay();
    }
  }, [replayKey, startReplay]);

  useEffect(() => {
    return () => {
      if (replayCleanRef.current) {
        replayCleanRef.current();
        replayCleanRef.current = null;
      }
      if (replayRafRef.current) {
        cancelAnimationFrame(replayRafRef.current);
      }
    };
  }, []);

  const mapPointerToSvg = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.max(0, Math.min(VIEWBOX_W, ((clientX - rect.left) / rect.width) * VIEWBOX_W));
    const y = Math.max(0, Math.min(VIEWBOX_H, ((clientY - rect.top) / rect.height) * VIEWBOX_H));
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return { x, y };
  };

  const getTimelineBase = () => {
    let maxT = 0;
    for (const s of strokes) {
      const last = s[s.length - 1];
      if (last) maxT = Math.max(maxT, last.t);
    }
    return strokes.length > 0 ? maxT + 140 : 0;
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    stopReplay();
    const coords = mapPointerToSvg(e.clientX, e.clientY);
    if (!coords) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerIdRef.current = e.pointerId;
    const baseT = getTimelineBase();
    strokeStartTimeRef.current = performance.now() - baseT;

    const pt: SignaturePoint = {
      x: coords.x,
      y: coords.y,
      w: Math.max(0.8, strokeWidth * 0.45),
      t: baseT,
    };
    lastSampleRef.current = { x: coords.x, y: coords.y, t: baseT, vel: 0.4 };
    setActiveStroke([pt]);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    const coords = mapPointerToSvg(e.clientX, e.clientY);
    const prev = lastSampleRef.current;
    if (!coords || !prev) return;

    const smooth = Math.max(0.1, Math.min(0.95, smoothing));
    const sx = prev.x * (smooth * 0.48) + coords.x * (1 - smooth * 0.48);
    const sy = prev.y * (smooth * 0.48) + coords.y * (1 - smooth * 0.48);
    const dist = Math.hypot(sx - prev.x, sy - prev.y);
    if (dist < 1.8) return;

    const t = performance.now() - strokeStartTimeRef.current;
    const dtMs = Math.max(6, t - prev.t);
    const instVel = Math.min(3.5, dist / dtMs);
    const emaVel = prev.vel * smooth + instVel * (1 - smooth);
    const speedNorm = Math.max(0, Math.min(1, emaVel / 1.85));
    const widthScale = 1.35 - speedNorm * 0.9;
    const w = Math.max(0.65, strokeWidth * widthScale * 0.5);

    lastSampleRef.current = { x: sx, y: sy, t, vel: emaVel };
    setActiveStroke((curr) => [...curr, { x: sx, y: sy, w, t }]);
  };

  const finishStroke = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    activePointerIdRef.current = null;
    lastSampleRef.current = null;

    if (activeStroke.length > 0) {
      const finalized = [...activeStroke];
      if (finalized.length >= 2) {
        finalized[finalized.length - 1] = {
          ...finalized[finalized.length - 1],
          w: Math.max(0.6, finalized[finalized.length - 1].w * 0.55),
        };
      }
      setStoredStrokes((prev) => [...prev, { points: finalized, isSpecimen: false }]);
      setActiveStroke([]);
    }
  };

  const handleUndo = () => {
    stopReplay();
    setStoredStrokes((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    stopReplay();
    setActiveStroke([]);
    setStoredStrokes([]);
  };

  const visibleStrokes = useMemo(() => {
    const all = activeStroke.length > 0 ? [...strokes, activeStroke] : strokes;
    if (replayTime === null) return all;

    const sliced: SignaturePoint[][] = [];
    for (const s of strokes) {
      const pts = s.filter((pt) => pt.t <= replayTime);
      if (pts.length > 0) {
        sliced.push(pts);
      }
    }
    return sliced;
  }, [strokes, activeStroke, replayTime]);

  const renderedPaths = useMemo(
    () => visibleStrokes.map((s) => buildCalligraphicPath(s)).filter((d) => d.length > 0),
    [visibleStrokes],
  );

  const fullCompoundPath = useMemo(() => {
    const all = strokes.map((s) => buildCalligraphicPath(s)).filter((d) => d.length > 0);
    return all.join(' ');
  }, [strokes]);

  const handleCopyPath = async () => {
    if (!fullCompoundPath) return;
    try {
      await navigator.clipboard.writeText(fullCompoundPath);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  return (
    <div
      className={`flex w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-[#1E2230] bg-[#0F1117] select-none ${className}`}
    >
      {/* Toolbar */}
      {showToolbar && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0C0E14] px-3.5 py-2">
          <div className="flex items-center gap-2">
            <PenTool className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
            <span className="font-mono text-[11px] font-medium text-[#ECEEF2]">
              CALLIGRAPHIC VECTOR PAD
            </span>
            <span className="rounded border border-[#1E2230] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
              {strokes.length} {strokes.length === 1 ? 'stroke' : 'strokes'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={strokes.length === 0}
              aria-label="Undo last stroke"
              className="flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              <Undo2 className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
              <span>Undo</span>
            </button>

            <button
              type="button"
              onClick={handleClear}
              disabled={strokes.length === 0 && activeStroke.length === 0}
              aria-label="Clear signature"
              className="flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              <Trash2 className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
              <span>Clear</span>
            </button>

            <button
              type="button"
              onClick={startReplay}
              disabled={strokes.length === 0}
              aria-label="Replay signature strokes"
              className="flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              <Play className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
              <span>Replay</span>
            </button>

            <button
              type="button"
              onClick={handleCopyPath}
              disabled={!fullCompoundPath}
              aria-label="Copy SVG path"
              className="flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.5} />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
                  <span>Copy SVG Path</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Drawing Surface */}
      <div className="relative bg-[#0A0B0E] p-3">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          role="application"
          aria-label="Signature drawing pad"
          className="aspect-[8/3] w-full touch-none rounded-md border border-[#1E2230] bg-[#0B0D13] cursor-crosshair"
        >
          {/* Technical registration guides */}
          <g stroke="#1E2230" strokeWidth={1}>
            <line x1="56" y1="178" x2="584" y2="178" strokeDasharray="4 6" />
            <line x1="56" y1="170" x2="56" y2="186" />
            <line x1="584" y1="170" x2="584" y2="186" />
          </g>

          <text
            x="56"
            y="198"
            fill="#636875"
            fontSize="10"
            letterSpacing="0.08em"
            className="font-mono uppercase pointer-events-none"
          >
            Sign above baseline // velocity-modulated ink
          </text>

          {/* Rendered Calligraphic Strokes */}
          {renderedPaths.map((d, idx) => (
            <path
              key={`sig-stroke-${idx}`}
              d={d}
              fill={replayTime !== null && idx === renderedPaths.length - 1 ? accentColor : penColor}
            />
          ))}
        </svg>

        {strokes.length === 0 && activeStroke.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="font-mono text-[11px] text-[#636875]">
              DRAG POINTER TO SIGN
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
