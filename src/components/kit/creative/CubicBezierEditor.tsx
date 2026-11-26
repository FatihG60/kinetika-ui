import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, Copy, Grid3x3, Pause, Play, RotateCcw, Spline } from 'lucide-react';

export type BezierPresetId = 'spring-pop' | 'sharp-snappy' | 'smooth-glide' | 'linear';

export interface CubicBezierPoints {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface CubicBezierEditorProps {
  /** Built-in easing curve preset */
  preset?: BezierPresetId;
  /** Duration of the animated runner preview cycle in milliseconds */
  durationMs?: number;
  /** Snaps dragged P1 and P2 control handles to 0.05 increments */
  snapToGrid?: boolean;
  /** Displays the live animated preview runner bar and curve tracer */
  showRunner?: boolean;
  /** Primary accent color for curve stroke, handles, and active runner */
  accentColor?: string;
  /** Incrementing key that resets curve handles to the selected preset */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

const PRESET_CURVES: Record<BezierPresetId, { label: string; points: CubicBezierPoints }> = {
  'spring-pop': {
    label: 'Spring Pop',
    points: { x1: 0.34, y1: 1.45, x2: 0.64, y2: 1.0 },
  },
  'sharp-snappy': {
    label: 'Sharp Snappy',
    points: { x1: 0.2, y1: 0.0, x2: 0.0, y2: 1.0 },
  },
  'smooth-glide': {
    label: 'Smooth Glide',
    points: { x1: 0.4, y1: 0.0, x2: 0.2, y2: 1.0 },
  },
  linear: {
    label: 'Linear',
    points: { x1: 0.0, y1: 0.0, x2: 1.0, y2: 1.0 },
  },
};

const PRESET_ORDER: BezierPresetId[] = ['spring-pop', 'sharp-snappy', 'smooth-glide', 'linear'];

const SVG_W = 320;
const SVG_H = 290;
const BOX_X = 48;
const BOX_W = 224;
const BOX_Y_TOP = 64; // y = 1.0
const BOX_H = 168; // y = 0.0 at 232 (leaves headroom to y=1.38 and footroom to y=-0.34)
const MIN_Y = -0.35;
const MAX_Y = 1.45;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function roundToStep(value: number, step: number): number {
  return Math.round(value / step) * step;
}

function formatNum(value: number): string {
  const fixed = Number(value.toFixed(2));
  return Object.is(fixed, -0) ? '0' : String(fixed);
}

function toSvgX(nx: number): number {
  return BOX_X + nx * BOX_W;
}

function toSvgY(ny: number): number {
  return BOX_Y_TOP + (1 - ny) * BOX_H;
}

function fromSvgX(sx: number): number {
  return clamp((sx - BOX_X) / BOX_W, 0, 1);
}

function fromSvgY(sy: number): number {
  return clamp(1 - (sy - BOX_Y_TOP) / BOX_H, MIN_Y, MAX_Y);
}

function sampleCubicCoord(u: number, p1: number, p2: number): number {
  const inv = 1 - u;
  return 3 * inv * inv * u * p1 + 3 * inv * u * u * p2 + u * u * u;
}

function sampleCubicDerivative(u: number, p1: number, p2: number): number {
  const inv = 1 - u;
  return 3 * inv * inv * p1 + 6 * inv * u * (p2 - p1) + 3 * u * u * (1 - p2);
}

function solveBezierProgress(t: number, pts: CubicBezierPoints): number {
  const targetX = clamp(t, 0, 1);
  if (targetX <= 0) return 0;
  if (targetX >= 1) return 1;

  let u = targetX;
  for (let i = 0; i < 6; i += 1) {
    const err = sampleCubicCoord(u, pts.x1, pts.x2) - targetX;
    if (Math.abs(err) < 1e-5) {
      return sampleCubicCoord(u, pts.y1, pts.y2);
    }
    const slope = sampleCubicDerivative(u, pts.x1, pts.x2);
    if (Math.abs(slope) < 1e-5) break;
    u = clamp(u - err / slope, 0, 1);
  }

  let lo = 0;
  let hi = 1;
  u = targetX;
  for (let i = 0; i < 14; i += 1) {
    const xVal = sampleCubicCoord(u, pts.x1, pts.x2);
    if (Math.abs(xVal - targetX) < 1e-5) break;
    if (xVal < targetX) {
      lo = u;
    } else {
      hi = u;
    }
    u = (lo + hi) * 0.5;
  }

  return sampleCubicCoord(u, pts.y1, pts.y2);
}

export const CubicBezierEditor: React.FC<CubicBezierEditorProps> = ({
  preset = 'spring-pop',
  durationMs = 900,
  snapToGrid = true,
  showRunner = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `bezier-glow-${uid}`;

  const safePreset: BezierPresetId = PRESET_CURVES[preset] ? preset : 'spring-pop';
  const safeDuration = clamp(Math.round(finiteOr(durationMs, 900)), 300, 2100);

  const [activePreset, setActivePreset] = useState<BezierPresetId | 'custom'>(safePreset);
  const [points, setPoints] = useState<CubicBezierPoints>(() => ({
    ...PRESET_CURVES[safePreset].points,
  }));
  const [snapEnabled, setSnapEnabled] = useState<boolean>(snapToGrid);
  const [playing, setPlaying] = useState<boolean>(true);
  const [phaseT, setPhaseT] = useState<number>(0.35);
  const [draggingHandle, setDraggingHandle] = useState<'p1' | 'p2' | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragTargetRef = useRef<'p1' | 'p2' | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const clockRef = useRef<number>(0);

  useEffect(() => {
    setActivePreset(safePreset);
    setPoints({ ...PRESET_CURVES[safePreset].points });
    clockRef.current = 0;
  }, [safePreset, replayKey]);

  useEffect(() => {
    setSnapEnabled(snapToGrid);
  }, [snapToGrid]);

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
    if (!showRunner || !playing || reducedMotion) return undefined;

    let rafId = 0;
    let lastTime = performance.now();
    const cycleSec = safeDuration / 1000;
    const pauseSec = 0.45;
    const totalCycle = cycleSec + pauseSec;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      clockRef.current = (clockRef.current + dt) % totalCycle;
      const t = clamp(clockRef.current / cycleSec, 0, 1);
      setPhaseT(t);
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
  }, [showRunner, playing, safeDuration, reducedMotion]);

  const updateHandleFromPointer = (handle: 'p1' | 'p2', clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const sx = ((clientX - rect.left) / rect.width) * SVG_W;
    const sy = ((clientY - rect.top) / rect.height) * SVG_H;

    const step = snapEnabled ? 0.05 : 0.01;
    const nx = clamp(Number(roundToStep(fromSvgX(sx), step).toFixed(2)), 0, 1);
    const ny = clamp(Number(roundToStep(fromSvgY(sy), step).toFixed(2)), MIN_Y, MAX_Y);

    setActivePreset('custom');
    setPoints((prev) =>
      handle === 'p1' ? { ...prev, x1: nx, y1: ny } : { ...prev, x2: nx, y2: ny },
    );
  };

  const handlePointerDown = (handle: 'p1' | 'p2', e: React.PointerEvent<SVGCircleElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragTargetRef.current = handle;
    setDraggingHandle(handle);
    updateHandleFromPointer(handle, e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGCircleElement>) => {
    if (!dragTargetRef.current) return;
    updateHandleFromPointer(dragTargetRef.current, e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<SVGCircleElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragTargetRef.current = null;
    setDraggingHandle(null);
  };

  const handleSelectPreset = (id: BezierPresetId) => {
    setActivePreset(id);
    setPoints({ ...PRESET_CURVES[id].points });
    clockRef.current = 0;
    setPhaseT(0);
  };

  const cssSnippet = useMemo(
    () =>
      `cubic-bezier(${formatNum(points.x1)}, ${formatNum(points.y1)}, ${formatNum(
        points.x2,
      )}, ${formatNum(points.y2)})`,
    [points],
  );

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(cssSnippet);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const p0 = { x: toSvgX(0), y: toSvgY(0) };
  const p1 = { x: toSvgX(points.x1), y: toSvgY(points.y1) };
  const p2 = { x: toSvgX(points.x2), y: toSvgY(points.y2) };
  const p3 = { x: toSvgX(1), y: toSvgY(1) };

  const curvePath = `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C ${p1.x.toFixed(1)} ${p1.y.toFixed(
    1,
  )}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}, ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`;

  const easedY = solveBezierProgress(phaseT, points);
  const tracerX = toSvgX(phaseT);
  const tracerY = toSvgY(easedY);

  // Sample velocity indicator at current phaseT
  const dtSample = 0.015;
  const vBefore = solveBezierProgress(Math.max(0, phaseT - dtSample), points);
  const vAfter = solveBezierProgress(Math.min(1, phaseT + dtSample), points);
  const slopeVel = clamp((vAfter - vBefore) / (dtSample * 2), -2, 4);

  const gridTicks = [0.2, 0.4, 0.6, 0.8];

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Spline className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.7} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Cubic Bezier Studio
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSnapEnabled((s) => !s)}
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
              snapEnabled
                ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
            style={
              snapEnabled
                ? { borderColor: accentColor, backgroundColor: `${accentColor}22` }
                : undefined
            }
          >
            <Grid3x3 className="h-3 w-3" strokeWidth={1.6} />
            <span>Snap {snapEnabled ? '0.05' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectPreset(safePreset)}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
            title="Reset handles to preset"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Interactive SVG Curve + Presets & Preview */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_240px]">
        {/* Interactive SVG Curve Canvas */}
        <div className="relative border-b border-[#1E2230] bg-[#0A0B0E] p-3 md:border-r md:border-b-0">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="h-auto w-full select-none touch-none"
            role="img"
            aria-label="Interactive cubic bezier easing curve editor"
          >
            <defs>
              <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={accentColor} stopOpacity="0.24" />
                <stop offset="100%" stopColor={accentColor} stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Overshoot reference zone */}
            <rect
              x={BOX_X}
              y={BOX_Y_TOP}
              width={BOX_W}
              height={BOX_H}
              fill="#0E1017"
              stroke="#2A2F40"
              strokeWidth={1}
            />

            {/* Grid Subdivisions */}
            {gridTicks.map((tick) => {
              const gx = toSvgX(tick);
              const gy = toSvgY(tick);
              return (
                <g key={tick}>
                  <line
                    x1={gx}
                    y1={BOX_Y_TOP}
                    x2={gx}
                    y2={BOX_Y_TOP + BOX_H}
                    stroke="#181C28"
                    strokeWidth={1}
                  />
                  <line
                    x1={BOX_X}
                    y1={gy}
                    x2={BOX_X + BOX_W}
                    y2={gy}
                    stroke="#181C28"
                    strokeWidth={1}
                  />
                </g>
              );
            })}

            {/* Linear diagonal reference */}
            <line
              x1={p0.x}
              y1={p0.y}
              x2={p3.x}
              y2={p3.y}
              stroke="#2A2F40"
              strokeWidth={1}
              strokeDasharray="4 4"
            />

            {/* Axis Labels */}
            <text
              x={BOX_X}
              y={BOX_Y_TOP + BOX_H + 18}
              fill="#636875"
              fontSize="9"
              fontFamily="monospace"
            >
              0.0
            </text>
            <text
              x={BOX_X + BOX_W - 14}
              y={BOX_Y_TOP + BOX_H + 18}
              fill="#636875"
              fontSize="9"
              fontFamily="monospace"
            >
              1.0
            </text>
            <text
              x={BOX_X + BOX_W * 0.5}
              y={BOX_Y_TOP + BOX_H + 18}
              fill="#636875"
              fontSize="9"
              fontFamily="monospace"
              textAnchor="middle"
            >
              TIME (t)
            </text>
            <text
              x={BOX_X - 8}
              y={BOX_Y_TOP + 4}
              fill="#636875"
              fontSize="9"
              fontFamily="monospace"
              textAnchor="end"
            >
              1.0
            </text>
            <text
              x={BOX_X - 8}
              y={BOX_Y_TOP + BOX_H + 3}
              fill="#636875"
              fontSize="9"
              fontFamily="monospace"
              textAnchor="end"
            >
              0.0
            </text>

            {/* Curve under-fill */}
            <path
              d={`${curvePath} L ${p3.x.toFixed(1)} ${p0.y.toFixed(1)} Z`}
              fill={`url(#${gradId})`}
              opacity={0.45}
            />

            {/* Tangent Arm Lines */}
            <line
              x1={p0.x}
              y1={p0.y}
              x2={p1.x}
              y2={p1.y}
              stroke="#60A5FA"
              strokeOpacity={0.65}
              strokeWidth={1.5}
            />
            <line
              x1={p3.x}
              y1={p3.y}
              x2={p2.x}
              y2={p2.y}
              stroke="#22C55E"
              strokeOpacity={0.65}
              strokeWidth={1.5}
            />

            {/* Primary Cubic Bezier Path */}
            <path
              d={curvePath}
              fill="none"
              stroke={accentColor}
              strokeWidth={2.6}
              strokeLinecap="round"
            />

            {/* Anchor Points P0 and P3 */}
            <circle cx={p0.x} cy={p0.y} r={3.5} fill="#161922" stroke="#9499A6" strokeWidth={1.5} />
            <circle cx={p3.x} cy={p3.y} r={3.5} fill="#161922" stroke="#9499A6" strokeWidth={1.5} />

            {/* Live Curve Tracer */}
            {showRunner && (
              <g pointerEvents="none">
                <line
                  x1={tracerX}
                  y1={BOX_Y_TOP + BOX_H}
                  x2={tracerX}
                  y2={tracerY}
                  stroke={accentColor}
                  strokeOpacity={0.35}
                  strokeWidth={1}
                  strokeDasharray="2 2"
                />
                <circle cx={tracerX} cy={tracerY} r={6} fill={accentColor} fillOpacity={0.22} />
                <circle cx={tracerX} cy={tracerY} r={3.2} fill="#ECEEF2" stroke={accentColor} strokeWidth={1.5} />
              </g>
            )}

            {/* Draggable Handle P1 */}
            <g>
              {draggingHandle === 'p1' && (
                <circle cx={p1.x} cy={p1.y} r={14} fill="#60A5FA" fillOpacity={0.18} />
              )}
              <circle
                cx={p1.x}
                cy={p1.y}
                r={7}
                fill="#0F1117"
                stroke="#60A5FA"
                strokeWidth={2.2}
                className="cursor-grab active:cursor-grabbing"
                onPointerDown={(e) => handlePointerDown('p1', e)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
              />
              <text
                x={p1.x + (p1.x > BOX_X + BOX_W - 44 ? -12 : 12)}
                y={p1.y + 3}
                fill="#9499A6"
                fontSize="9"
                fontFamily="monospace"
                textAnchor={p1.x > BOX_X + BOX_W - 44 ? 'end' : 'start'}
                pointerEvents="none"
              >
                P1({formatNum(points.x1)},{formatNum(points.y1)})
              </text>
            </g>

            {/* Draggable Handle P2 */}
            <g>
              {draggingHandle === 'p2' && (
                <circle cx={p2.x} cy={p2.y} r={14} fill="#22C55E" fillOpacity={0.18} />
              )}
              <circle
                cx={p2.x}
                cy={p2.y}
                r={7}
                fill="#0F1117"
                stroke="#22C55E"
                strokeWidth={2.2}
                className="cursor-grab active:cursor-grabbing"
                onPointerDown={(e) => handlePointerDown('p2', e)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
              />
              <text
                x={p2.x + (p2.x < BOX_X + 50 ? 12 : -12)}
                y={p2.y + 3}
                fill="#9499A6"
                fontSize="9"
                fontFamily="monospace"
                textAnchor={p2.x < BOX_X + 50 ? 'start' : 'end'}
                pointerEvents="none"
              >
                P2({formatNum(points.x2)},{formatNum(points.y2)})
              </text>
            </g>
          </svg>
        </div>

        {/* Right Side Controls: Presets, Telemetry & Live Runner */}
        <div className="flex flex-col justify-between gap-4 bg-[#0F1117] p-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#636875]">
                Easing Presets
              </span>
              <span className="font-mono text-[10px] tabular-nums text-[#9499A6]">
                {safeDuration}ms
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {PRESET_ORDER.map((id) => {
                const isSelected = activePreset === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectPreset(id)}
                    className={`rounded-md border px-2.5 py-1.5 text-left text-[11px] font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'text-[#ECEEF2]'
                        : 'border-[#1E2230] bg-[#161922] text-[#9499A6] hover:border-[#2A2F40] hover:text-[#ECEEF2]'
                    }`}
                    style={
                      isSelected
                        ? { borderColor: accentColor, backgroundColor: `${accentColor}22` }
                        : undefined
                    }
                  >
                    {PRESET_CURVES[id].label}
                  </button>
                );
              })}
            </div>

            {/* P1 / P2 Numeric Readout */}
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#1E2230] bg-[#0B0D13] p-2.5 font-mono text-[10.5px]">
              <div>
                <div className="text-[#60A5FA]">P1 (In)</div>
                <div className="mt-0.5 tabular-nums text-[#ECEEF2]">
                  {formatNum(points.x1)}, {formatNum(points.y1)}
                </div>
              </div>
              <div>
                <div className="text-[#22C55E]">P2 (Out)</div>
                <div className="mt-0.5 tabular-nums text-[#ECEEF2]">
                  {formatNum(points.x2)}, {formatNum(points.y2)}
                </div>
              </div>
            </div>
          </div>

          {/* Live Animated Runner Bar & Puck */}
          {showRunner && (
            <div className="space-y-2 rounded-lg border border-[#1E2230] bg-[#0B0D13] p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#9499A6]">
                  Live Runner
                </span>
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] text-[#ECEEF2] hover:border-[#363C50] cursor-pointer"
                >
                  {playing ? (
                    <>
                      <Pause className="h-2.5 w-2.5" strokeWidth={1.8} />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-2.5 w-2.5" strokeWidth={1.8} />
                      <span>Play</span>
                    </>
                  )}
                </button>
              </div>

              {/* Sliding Puck Track */}
              <div className="relative h-7 rounded border border-[#1E2230] bg-[#0A0B0E] px-2">
                <div className="absolute inset-y-0 left-3 right-3 flex items-center">
                  <div className="h-[2px] w-full bg-[#1E2230]" />
                </div>
                <div
                  className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#ECEEF2]/80 shadow-md"
                  style={{
                    left: `${clamp(10 + easedY * 80, 4, 96)}%`,
                    backgroundColor: accentColor,
                    boxShadow: `0 0 12px ${accentColor}88`,
                  }}
                />
              </div>

              {/* Progress Bar & Velocity */}
              <div className="space-y-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#161922]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${clamp(easedY * 100, 0, 100)}%`,
                      backgroundColor: accentColor,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between font-mono text-[10px] tabular-nums text-[#636875]">
                  <span>y(t)={easedY.toFixed(2)}</span>
                  <span>v={slopeVel.toFixed(2)}x</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom CSS Snippet Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <code className="min-w-0 truncate font-mono text-[11px] text-[#ECEEF2]">
          transition-timing-function: <span style={{ color: accentColor }}>{cssSnippet}</span>;
        </code>

        <button
          type="button"
          onClick={handleCopySnippet}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.8} />
              <span>Copied</span>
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
  );
};
