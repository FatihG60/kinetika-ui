import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, Copy, Eye, Pause, Play, Shapes } from 'lucide-react';

export type MorphShapeId = 'hexagon' | 'starburst' | 'shield' | 'ribbon' | 'prism';

export interface SvgPathMorphStudioProps {
  /** Starting silhouette geometry for vertex-normalized morphing */
  fromShape?: MorphShapeId;
  /** Target silhouette geometry for vertex-normalized morphing */
  toShape?: MorphShapeId;
  /** Manual morph interpolation progress between 0 (from) and 1 (to) */
  morphProgress?: number;
  /** Enables continuous ping-pong morphing animation loop */
  autoLoop?: boolean;
  /** Displays vertex points, tangent displacement rays, and ghost keyframe outlines */
  showWireframe?: boolean;
  /** Primary accent color for morphed path fill, stroke, and active vertex nodes */
  accentColor?: string;
  /** Incrementing key that restarts the morph animation clock from t = 0 */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface Vec2 {
  x: number;
  y: number;
}

const VERTEX_COUNT = 60;
const SVG_W = 340;
const SVG_H = 240;
const CX = SVG_W * 0.5;
const CY = SVG_H * 0.5;
const RADIUS = 80;

const SHAPE_LABELS: Record<MorphShapeId, string> = {
  hexagon: 'Hexagon',
  starburst: 'Starburst',
  shield: 'Shield',
  ribbon: 'Ribbon',
  prism: 'Prism',
};

const SHAPE_ORDER: MorphShapeId[] = ['hexagon', 'starburst', 'shield', 'ribbon', 'prism'];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function buildPolygonPoints(vertices: Vec2[], targetCount: number): Vec2[] {
  const n = vertices.length;
  if (n < 3) return [];

  const cumLen: number[] = [0];
  let totalLen = 0;
  for (let i = 0; i < n; i += 1) {
    const a = vertices[i];
    const b = vertices[(i + 1) % n];
    totalLen += Math.hypot(b.x - a.x, b.y - a.y);
    cumLen.push(totalLen);
  }

  if (totalLen < 1e-6) return vertices.slice(0, targetCount);

  const sampled: Vec2[] = [];
  let edgeIdx = 0;
  for (let k = 0; k < targetCount; k += 1) {
    const targetDist = (k / targetCount) * totalLen;
    while (edgeIdx < n - 1 && cumLen[edgeIdx + 1] < targetDist) {
      edgeIdx += 1;
    }
    const segStart = cumLen[edgeIdx];
    const segEnd = cumLen[edgeIdx + 1];
    const segLen = Math.max(1e-6, segEnd - segStart);
    const localT = clamp((targetDist - segStart) / segLen, 0, 1);
    const a = vertices[edgeIdx];
    const b = vertices[(edgeIdx + 1) % n];
    sampled.push({
      x: a.x + (b.x - a.x) * localT,
      y: a.y + (b.y - a.y) * localT,
    });
  }

  // Align index 0 to the top-most anchor (-PI/2) to prevent rotational twist
  let bestIdx = 0;
  let bestScore = Infinity;
  for (let i = 0; i < sampled.length; i += 1) {
    const p = sampled[i];
    const angleDiff = Math.abs(Math.atan2(p.y - CY, p.x - CX) + Math.PI * 0.5);
    if (angleDiff < bestScore) {
      bestScore = angleDiff;
      bestIdx = i;
    }
  }

  return [...sampled.slice(bestIdx), ...sampled.slice(0, bestIdx)];
}

function generateRawShape(shape: MorphShapeId): Vec2[] {
  if (shape === 'hexagon') {
    const pts: Vec2[] = [];
    for (let i = 0; i < 6; i += 1) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      pts.push({ x: CX + Math.cos(a) * RADIUS, y: CY + Math.sin(a) * RADIUS });
    }
    return pts;
  }

  if (shape === 'starburst') {
    const pts: Vec2[] = [];
    const innerR = RADIUS * 0.44;
    for (let i = 0; i < 10; i += 1) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? RADIUS : innerR;
      pts.push({ x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r });
    }
    return pts;
  }

  if (shape === 'shield') {
    const pts: Vec2[] = [
      { x: CX, y: CY - RADIUS * 0.94 },
      { x: CX + RADIUS * 0.48, y: CY - RADIUS * 0.78 },
      { x: CX + RADIUS * 0.84, y: CY - RADIUS * 0.68 },
      { x: CX + RADIUS * 0.82, y: CY - RADIUS * 0.08 },
    ];
    // Curved lower right flank
    for (let i = 1; i <= 7; i += 1) {
      const u = i / 8;
      const x = CX + RADIUS * 0.82 * (1 - u * u);
      const y = CY - RADIUS * 0.08 + u * RADIUS * 1.06;
      pts.push({ x, y });
    }
    pts.push({ x: CX, y: CY + RADIUS * 0.98 });
    // Curved lower left flank
    for (let i = 7; i >= 1; i -= 1) {
      const u = i / 8;
      const x = CX - RADIUS * 0.82 * (1 - u * u);
      const y = CY - RADIUS * 0.08 + u * RADIUS * 1.06;
      pts.push({ x, y });
    }
    pts.push({ x: CX - RADIUS * 0.82, y: CY - RADIUS * 0.08 });
    pts.push({ x: CX - RADIUS * 0.84, y: CY - RADIUS * 0.68 });
    pts.push({ x: CX - RADIUS * 0.48, y: CY - RADIUS * 0.78 });
    return pts;
  }

  if (shape === 'ribbon') {
    // Symmetric hourglass-bow silhouette traced clockwise from top-center pinch
    const pts: Vec2[] = [];
    const steps = 48;
    for (let i = 0; i < steps; i += 1) {
      const theta = -Math.PI / 2 + (i / steps) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const wing = 0.52 + 0.48 * Math.pow(Math.abs(cosT), 1.4);
      const pinch = 0.34 + 0.66 * Math.abs(cosT);
      const x = CX + cosT * RADIUS * 1.06 * wing;
      const y = CY + sinT * RADIUS * 0.88 * pinch;
      pts.push({ x, y });
    }
    return pts;
  }

  // Prism: precision faceted 8-vertex diamond silhouette
  return [
    { x: CX, y: CY - RADIUS * 0.96 },
    { x: CX + RADIUS * 0.66, y: CY - RADIUS * 0.46 },
    { x: CX + RADIUS * 0.92, y: CY + RADIUS * 0.04 },
    { x: CX + RADIUS * 0.5, y: CY + RADIUS * 0.68 },
    { x: CX, y: CY + RADIUS * 0.96 },
    { x: CX - RADIUS * 0.5, y: CY + RADIUS * 0.68 },
    { x: CX - RADIUS * 0.92, y: CY + RADIUS * 0.04 },
    { x: CX - RADIUS * 0.66, y: CY - RADIUS * 0.46 },
  ];
}

const NORMALIZED_SHAPES: Record<MorphShapeId, Vec2[]> = {
  hexagon: buildPolygonPoints(generateRawShape('hexagon'), VERTEX_COUNT),
  starburst: buildPolygonPoints(generateRawShape('starburst'), VERTEX_COUNT),
  shield: buildPolygonPoints(generateRawShape('shield'), VERTEX_COUNT),
  ribbon: buildPolygonPoints(generateRawShape('ribbon'), VERTEX_COUNT),
  prism: buildPolygonPoints(generateRawShape('prism'), VERTEX_COUNT),
};

function pointsToPath(pts: Vec2[]): string {
  if (pts.length === 0) return '';
  return (
    pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
    ' Z'
  );
}

export const SvgPathMorphStudio: React.FC<SvgPathMorphStudioProps> = ({
  fromShape = 'hexagon',
  toShape = 'starburst',
  morphProgress = 0.5,
  autoLoop = true,
  showWireframe = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const fillGradId = `morph-fill-${uid}`;

  const safeFrom: MorphShapeId = SHAPE_LABELS[fromShape] ? fromShape : 'hexagon';
  const safeTo: MorphShapeId = SHAPE_LABELS[toShape] ? toShape : 'starburst';
  const safeProgress = clamp(finiteOr(morphProgress, 0.5), 0, 1);

  const [sourceShape, setSourceShape] = useState<MorphShapeId>(safeFrom);
  const [targetShape, setTargetShape] = useState<MorphShapeId>(safeTo);
  const [tValue, setTValue] = useState<number>(safeProgress);
  const [loopActive, setLoopActive] = useState<boolean>(autoLoop);
  const [wireframe, setWireframe] = useState<boolean>(showWireframe);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [copiedPath, setCopiedPath] = useState<boolean>(false);

  const clockRef = useRef<number>(0);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSourceShape(safeFrom);
  }, [safeFrom]);

  useEffect(() => {
    setTargetShape(safeTo);
  }, [safeTo]);

  useEffect(() => {
    setLoopActive(autoLoop);
  }, [autoLoop]);

  useEffect(() => {
    setWireframe(showWireframe);
  }, [showWireframe]);

  useEffect(() => {
    setTValue(safeProgress);
    clockRef.current = 0;
  }, [safeProgress, replayKey]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (!mq) return undefined;
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!loopActive || reducedMotion) return undefined;

    let rafId = 0;
    let lastTime = performance.now();
    const halfPeriod = 1.9; // seconds per morph direction
    const fullPeriod = halfPeriod * 2;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      clockRef.current = (clockRef.current + dt) % fullPeriod;
      const cycle = clockRef.current / halfPeriod;
      const rawPingPong = cycle <= 1 ? cycle : 2 - cycle;
      setTValue(easeInOutCubic(rawPingPong));
      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [loopActive, reducedMotion]);

  const fromVerts = NORMALIZED_SHAPES[sourceShape];
  const toVerts = NORMALIZED_SHAPES[targetShape];

  const { morphedVerts, morphedPath, fromPath, toPath } = useMemo(() => {
    const pts = fromVerts.map((a, i) => {
      const b = toVerts[i] ?? a;
      return {
        x: a.x + (b.x - a.x) * tValue,
        y: a.y + (b.y - a.y) * tValue,
      };
    });
    return {
      morphedVerts: pts,
      morphedPath: pointsToPath(pts),
      fromPath: pointsToPath(fromVerts),
      toPath: pointsToPath(toVerts),
    };
  }, [fromVerts, toVerts, tValue]);

  const handleScrub = (val: number) => {
    setLoopActive(false);
    setTValue(clamp(val, 0, 1));
  };

  const handleCopyPath = async () => {
    try {
      const svgOut = `<svg viewBox="0 0 ${SVG_W} ${SVG_H}" xmlns="http://www.w3.org/2000/svg">\n  <path d="${morphedPath}" fill="${accentColor}" />\n</svg>`;
      await navigator.clipboard.writeText(svgOut);
      setCopiedPath(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedPath(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Shapes className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.7} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            SVG Path Morph Studio
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setWireframe((w) => !w)}
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
              wireframe
                ? 'text-[#ECEEF2]'
                : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
            style={
              wireframe
                ? { borderColor: accentColor, backgroundColor: `${accentColor}22` }
                : undefined
            }
          >
            <Eye className="h-3 w-3" strokeWidth={1.6} />
            <span>Wireframe</span>
          </button>

          <button
            type="button"
            onClick={() => setLoopActive((p) => !p)}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
          >
            {loopActive ? (
              <>
                <Pause className="h-3 w-3" strokeWidth={1.7} />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3" strokeWidth={1.7} />
                <span>Auto-Morph</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Shape Pair Selectors */}
      <div className="grid grid-cols-1 gap-2 border-b border-[#1E2230] bg-[#0C0E14] px-4 py-2.5 sm:grid-cols-2">
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 font-mono text-[10px] uppercase text-[#636875]">From</span>
          {SHAPE_ORDER.map((id) => {
            const active = sourceShape === id;
            return (
              <button
                key={`from-${id}`}
                type="button"
                onClick={() => setSourceShape(id)}
                className={`rounded border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer ${
                  active
                    ? 'border-[#ECEEF2]/40 bg-[#1E2230] text-[#ECEEF2]'
                    : 'border-[#1E2230] bg-[#141720] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                {SHAPE_LABELS[id]}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1 sm:justify-end">
          <span className="mr-1 font-mono text-[10px] uppercase text-[#636875]">To</span>
          {SHAPE_ORDER.map((id) => {
            const active = targetShape === id;
            return (
              <button
                key={`to-${id}`}
                type="button"
                onClick={() => setTargetShape(id)}
                className={`rounded border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer ${
                  active
                    ? 'text-[#ECEEF2]'
                    : 'border-[#1E2230] bg-[#141720] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
                style={
                  active
                    ? { borderColor: accentColor, backgroundColor: `${accentColor}22` }
                    : undefined
                }
              >
                {SHAPE_LABELS[id]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Center SVG Morph Viewport */}
      <div className="relative bg-[#0A0B0E] p-3">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="h-auto max-h-[250px] w-full select-none"
          role="img"
          aria-label={`SVG path morphing from ${SHAPE_LABELS[sourceShape]} to ${SHAPE_LABELS[targetShape]}`}
        >
          <defs>
            <radialGradient id={fillGradId} cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.34" />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0.06" />
            </radialGradient>
          </defs>

          {/* Reference Crosshairs & Concentric Guide */}
          <line x1={CX} y1={16} x2={CX} y2={SVG_H - 16} stroke="#161922" strokeWidth={1} />
          <line x1={32} y1={CY} x2={SVG_W - 32} y2={CY} stroke="#161922" strokeWidth={1} />
          <circle
            cx={CX}
            cy={CY}
            r={RADIUS}
            fill="none"
            stroke="#1A1E2B"
            strokeWidth={1}
            strokeDasharray="3 4"
          />

          {/* Ghost Outlines & Vertex Displacement Vectors */}
          {wireframe && (
            <g>
              <path
                d={fromPath}
                fill="none"
                stroke="#636875"
                strokeOpacity={0.45}
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <path
                d={toPath}
                fill="none"
                stroke={accentColor}
                strokeOpacity={0.35}
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              {fromVerts.map((a, idx) => {
                if (idx % 3 !== 0) return null;
                const b = toVerts[idx] ?? a;
                return (
                  <line
                    key={`vec-${idx}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="#2A2F40"
                    strokeWidth={0.9}
                  />
                );
              })}
            </g>
          )}

          {/* Interpolated Silhouette */}
          <path
            d={morphedPath}
            fill={`url(#${fillGradId})`}
            stroke={accentColor}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />

          {/* Normalized Vertex Overlay Nodes */}
          {wireframe &&
            morphedVerts.map((pt, idx) => (
              <circle
                key={`vtx-${idx}`}
                cx={pt.x}
                cy={pt.y}
                r={idx === 0 ? 3.5 : idx % 5 === 0 ? 2.2 : 1.3}
                fill={idx === 0 ? '#ECEEF2' : accentColor}
                fillOpacity={idx % 5 === 0 ? 0.95 : 0.65}
              />
            ))}
        </svg>

        <div className="pointer-events-none absolute top-3 left-4 font-mono text-[10px] tabular-nums text-[#636875]">
          {VERTEX_COUNT} VTX · ARC-NORMALIZED
        </div>
        <div className="pointer-events-none absolute top-3 right-4 font-mono text-[10px] tabular-nums text-[#9499A6]">
          t = {tValue.toFixed(2)}
        </div>
      </div>

      {/* Scrub Bar & Export Footer */}
      <div className="space-y-2.5 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[10.5px] text-[#9499A6] shrink-0">
            {SHAPE_LABELS[sourceShape]}
          </span>
          <input
            type="range"
            aria-label="Morph progress scrub"
            min={0}
            max={1}
            step={0.02}
            value={Number(tValue.toFixed(2))}
            onChange={(e) => handleScrub(Number(e.target.value))}
            className="studio-range flex-1"
          />
          <span className="font-mono text-[10.5px] text-[#ECEEF2] shrink-0">
            {SHAPE_LABELS[targetShape]}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <code className="min-w-0 flex-1 truncate font-mono text-[10px] text-[#636875]">
            d=&quot;{morphedPath.slice(0, 72)}...&quot;
          </code>

          <button
            type="button"
            onClick={handleCopyPath}
            className="inline-flex shrink-0 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
          >
            {copiedPath ? (
              <>
                <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.8} />
                <span>Copied SVG</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
                <span>Copy SVG</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
