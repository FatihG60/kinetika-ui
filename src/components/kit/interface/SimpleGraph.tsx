import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Activity, Cpu, HardDrive } from 'lucide-react';

export type SimpleGraphDatasetKey = 'Requests' | 'Latency' | 'Memory';

export interface SimpleGraphProps {
  /** Render translucent gradient area fill beneath the spline */
  showArea?: boolean;
  /** Display horizontal and vertical telemetry grid lines */
  showGrid?: boolean;
  /** Use smooth Catmull-Rom cubic Bezier spline vs straight polyline segments */
  smoothCurve?: boolean;
  /** Accent stroke, area gradient, and active node color */
  accentColor?: string;
  /** Incrementing key to retrigger the animated SVG path draw-in */
  replayKey?: number;
  /** Dataset initially active on mount */
  initialDataset?: SimpleGraphDatasetKey;
  /** Optional outer container className */
  className?: string;
}

interface TelemetrySeries {
  key: SimpleGraphDatasetKey;
  unit: string;
  minY: number;
  maxY: number;
  headline: string;
  delta: string;
  values: number[];
}

const TIME_LABELS = [
  '00:00',
  '02:00',
  '04:00',
  '06:00',
  '08:00',
  '10:00',
  '12:00',
  '14:00',
  '16:00',
  '18:00',
  '20:00',
  '22:00',
  '24:00',
];

const DATASETS: Record<SimpleGraphDatasetKey, TelemetrySeries> = {
  Requests: {
    key: 'Requests',
    unit: 'req/s',
    minY: 0,
    maxY: 1600,
    headline: '1,380 req/s',
    delta: '+16.2%',
    values: [420, 510, 465, 690, 920, 845, 1080, 1210, 1140, 1420, 1310, 1490, 1380],
  },
  Latency: {
    key: 'Latency',
    unit: 'ms',
    minY: 0,
    maxY: 50,
    headline: '14.2 ms',
    delta: '-24.0%',
    values: [36, 33, 39, 29, 24, 28, 21, 18, 22, 16, 17, 13, 14.2],
  },
  Memory: {
    key: 'Memory',
    unit: 'GB',
    minY: 0,
    maxY: 64,
    headline: '44.8 GB',
    delta: '+6.4%',
    values: [24, 26, 25, 29, 34, 38, 36, 41, 46, 43, 47, 45, 44.8],
  },
};

const DATASET_ORDER: SimpleGraphDatasetKey[] = ['Requests', 'Latency', 'Memory'];

interface Point2D {
  x: number;
  y: number;
  value: number;
  label: string;
}

const SVG_W = 640;
const SVG_H = 252;
const PAD_L = 48;
const PAD_R = 20;
const PAD_T = 22;
const PAD_B = 34;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function buildSplinePaths(
  points: Point2D[],
  smooth: boolean,
  plotTop: number,
  plotBottom: number,
): { linePath: string; areaPath: string } {
  if (points.length === 0) return { linePath: '', areaPath: '' };
  if (points.length === 1) {
    const p = points[0];
    return {
      linePath: `M ${p.x.toFixed(2)} ${p.y.toFixed(2)}`,
      areaPath: `M ${p.x.toFixed(2)} ${plotBottom.toFixed(2)} L ${p.x.toFixed(2)} ${p.y.toFixed(2)} L ${p.x.toFixed(2)} ${plotBottom.toFixed(2)} Z`,
    };
  }

  let line = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;

  if (!smooth) {
    for (let i = 1; i < points.length; i++) {
      line += ` L ${points[i].x.toFixed(2)} ${points[i].y.toFixed(2)}`;
    }
  } else {
    const tension = 0.2;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];

      const cp1x = p1.x + (p2.x - p0.x) * tension;
      const cp1y = Math.max(plotTop, Math.min(plotBottom, p1.y + (p2.y - p0.y) * tension));
      const cp2x = p2.x - (p3.x - p1.x) * tension;
      const cp2y = Math.max(plotTop, Math.min(plotBottom, p2.y - (p3.y - p1.y) * tension));

      line += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
    }
  }

  const first = points[0];
  const last = points[points.length - 1];
  const area = `${line} L ${last.x.toFixed(2)} ${plotBottom.toFixed(2)} L ${first.x.toFixed(2)} ${plotBottom.toFixed(2)} Z`;
  return { linePath: line, areaPath: area };
}

function renderDatasetIcon(key: SimpleGraphDatasetKey, color: string) {
  const props = { className: 'h-3.5 w-3.5', style: { color }, strokeWidth: 1.5 };
  if (key === 'Requests') return <Activity {...props} />;
  if (key === 'Latency') return <Cpu {...props} />;
  return <HardDrive {...props} />;
}

export const SimpleGraph: React.FC<SimpleGraphProps> = ({
  showArea = true,
  showGrid = true,
  smoothCurve = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  initialDataset = 'Requests',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const [datasetKey, setDatasetKey] = useState<SimpleGraphDatasetKey>(initialDataset);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const linePathRef = useRef<SVGPathElement | null>(null);
  const areaPathRef = useRef<SVGPathElement | null>(null);

  const series = DATASETS[datasetKey];
  const plotW = SVG_W - PAD_L - PAD_R;
  const plotH = SVG_H - PAD_T - PAD_B;
  const plotBottom = PAD_T + plotH;

  const points = useMemo<Point2D[]>(() => {
    const vals = series.values;
    const span = Math.max(1e-6, series.maxY - series.minY);
    return vals.map((val, idx) => {
      const t = vals.length > 1 ? idx / (vals.length - 1) : 0;
      const norm = Math.max(0, Math.min(1, (val - series.minY) / span));
      return {
        x: PAD_L + t * plotW,
        y: plotBottom - norm * plotH,
        value: val,
        label: TIME_LABELS[idx] ?? '',
      };
    });
  }, [series, plotW, plotH, plotBottom]);

  const { linePath, areaPath } = useMemo(
    () => buildSplinePaths(points, smoothCurve, PAD_T, plotBottom),
    [points, smoothCurve, plotBottom],
  );

  // Path draw-in animation on mount, replay, dataset switch, or curve style change
  useEffect(() => {
    const pathEl = linePathRef.current;
    const areaEl = areaPathRef.current;
    if (!pathEl) return undefined;

    let length = 0;
    try {
      length = pathEl.getTotalLength();
    } catch {
      length = 0;
    }

    if (!Number.isFinite(length) || length <= 0 || prefersReducedMotion()) {
      pathEl.style.strokeDasharray = 'none';
      pathEl.style.strokeDashoffset = '0';
      if (areaEl) areaEl.style.opacity = '1';
      return undefined;
    }

    pathEl.style.strokeDasharray = `${length.toFixed(2)} ${length.toFixed(2)}`;
    pathEl.style.strokeDashoffset = `${length.toFixed(2)}`;
    if (areaEl) areaEl.style.opacity = '0';

    let elapsed = 0;
    const duration = 0.78;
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

      elapsed = Math.min(duration, elapsed + dt);
      const t = elapsed / duration;
      const eased = 1 - Math.pow(1 - t, 3);

      pathEl.style.strokeDashoffset = ((1 - eased) * length).toFixed(2);
      if (areaEl) {
        areaEl.style.opacity = eased.toFixed(3);
      }

      if (elapsed < duration) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        pathEl.style.strokeDasharray = 'none';
        pathEl.style.strokeDashoffset = '0';
        if (areaEl) areaEl.style.opacity = '1';
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [linePath, replayKey, datasetKey, smoothCurve]);

  const updatePointerIndex = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return;

    const svgX = ((clientX - rect.left) / rect.width) * SVG_W;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < points.length; i++) {
      const dist = Math.abs(points[i].x - svgX);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    setHoverIdx(bestIdx);
  };

  const activePoint = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];
  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const tooltipW = 108;
  const tooltipH = 38;
  const tooltipX = activePoint
    ? Math.max(PAD_L + 4, Math.min(SVG_W - PAD_R - tooltipW - 4, activePoint.x - tooltipW * 0.5))
    : PAD_L;
  const tooltipY = activePoint
    ? activePoint.y - tooltipH - 12 < PAD_T
      ? activePoint.y + 12
      : activePoint.y - tooltipH - 12
    : PAD_T;

  return (
    <div
      className={`w-full max-w-[660px] rounded-xl border border-[#1E2230] bg-[#0F1117] p-4 shadow-[0_18px_44px_rgba(0,0,0,0.45)] select-none ${className}`}
    >
      {/* Header & Dataset Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]">
            {renderDatasetIcon(datasetKey, accentColor)}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] tracking-wider text-[#636875]">
                TELEMETRY // {datasetKey.toUpperCase()}
              </span>
              <span
                className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[9.5px] tabular-nums"
                style={{ color: accentColor }}
              >
                {series.delta}
              </span>
            </div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="font-mono text-[16px] font-semibold tabular-nums text-[#ECEEF2]">
                {activePoint ? `${activePoint.value} ${series.unit}` : series.headline}
              </span>
              <span className="font-mono text-[10.5px] text-[#9499A6]">
                {hoverIdx !== null && activePoint ? `@ ${activePoint.label}` : 'LATEST'}
              </span>
            </div>
          </div>
        </div>

        {/* Dataset Switcher Pills */}
        <div
          role="tablist"
          aria-label="Telemetry datasets"
          className="flex items-center gap-1 rounded-md border border-[#1E2230] bg-[#0A0B0E] p-1"
        >
          {DATASET_ORDER.map((key) => {
            const active = key === datasetKey;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setDatasetKey(key);
                  setHoverIdx(null);
                }}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  active ? 'text-[#ECEEF2]' : 'text-[#636875] hover:text-[#9499A6]'
                }`}
                style={
                  active
                    ? {
                        backgroundColor: '#161922',
                        boxShadow: `inset 0 0 0 1px ${accentColor}66`,
                      }
                    : undefined
                }
              >
                {key}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive SVG Plot */}
      <div className="mt-3 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-2">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="h-auto w-full touch-none"
          onPointerMove={(e) => updatePointerIndex(e.clientX)}
          onPointerDown={(e) => updatePointerIndex(e.clientX)}
          onPointerLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id={`sg-area-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.32" />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid & Y Axis Ticks */}
          {yTicks.map((ratio) => {
            const y = plotBottom - ratio * plotH;
            const val = Math.round(series.minY + ratio * (series.maxY - series.minY));
            return (
              <g key={`ytick-${ratio}`}>
                {showGrid && (
                  <line
                    x1={PAD_L}
                    y1={y}
                    x2={SVG_W - PAD_R}
                    y2={y}
                    stroke="#1E2230"
                    strokeWidth="1"
                    strokeDasharray={ratio === 0 ? undefined : '3 3'}
                  />
                )}
                <text
                  x={PAD_L - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="#636875"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Vertical Grid & X Axis Labels */}
          {points.map((pt, idx) => {
            const showLabel = idx % 2 === 0;
            return (
              <g key={`xtick-${pt.label}`}>
                {showGrid && showLabel && (
                  <line
                    x1={pt.x}
                    y1={PAD_T}
                    x2={pt.x}
                    y2={plotBottom}
                    stroke="#161922"
                    strokeWidth="1"
                  />
                )}
                {showLabel && (
                  <text
                    x={pt.x}
                    y={SVG_H - 10}
                    textAnchor="middle"
                    fill={hoverIdx === idx ? '#ECEEF2' : '#636875'}
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                  >
                    {pt.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Area Fill */}
          {showArea && (
            <path
              ref={areaPathRef}
              d={areaPath}
              fill={`url(#sg-area-${uid})`}
            />
          )}

          {/* Main Spline / Line */}
          <path
            ref={linePathRef}
            d={linePath}
            fill="none"
            stroke={accentColor}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Subtle Baseline Vertices */}
          {points.map((pt, idx) => (
            <circle
              key={`pt-${pt.label}`}
              cx={pt.x}
              cy={pt.y}
              r={hoverIdx === idx ? 4.5 : 2.2}
              fill={hoverIdx === idx ? '#ECEEF2' : accentColor}
              opacity={hoverIdx === idx ? 1 : 0.65}
            />
          ))}

          {/* Interactive Vertical Crosshair & Floating Value Pill */}
          {hoverIdx !== null && activePoint && (
            <g className="pointer-events-none">
              <line
                x1={activePoint.x}
                y1={PAD_T}
                x2={activePoint.x}
                y2={plotBottom}
                stroke="#9499A6"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="10"
                fill={accentColor}
                opacity="0.22"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="4.5"
                fill="#0A0B0E"
                stroke="#ECEEF2"
                strokeWidth="2"
              />

              <rect
                x={tooltipX}
                y={tooltipY}
                width={tooltipW}
                height={tooltipH}
                rx="6"
                fill="#161922"
                stroke="#2A2F40"
                strokeWidth="1"
              />
              <text
                x={tooltipX + tooltipW * 0.5}
                y={tooltipY + 14}
                textAnchor="middle"
                fill="#9499A6"
                fontSize="9.5"
                fontFamily="var(--font-mono)"
              >
                {activePoint.label}
              </text>
              <text
                x={tooltipX + tooltipW * 0.5}
                y={tooltipY + 29}
                textAnchor="middle"
                fill="#ECEEF2"
                fontSize="11"
                fontWeight="600"
                fontFamily="var(--font-mono)"
              >
                {activePoint.value} {series.unit}
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};
