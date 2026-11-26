import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, Copy, Type } from 'lucide-react';

export type TypeScaleRatioId = 'minor-third' | 'perfect-fourth' | 'golden';

export interface TypographyScaleLabProps {
  /** Modular typographic scale multiplier ratio */
  ratio?: TypeScaleRatioId;
  /** Base body font size in pixels */
  basePx?: number;
  /** Default tracking letter-spacing in em units */
  trackingEm?: number;
  /** Baseline line-height multiplier */
  lineHeight?: number;
  /** Specimen phrase rendered across the typographic hierarchy */
  sampleText?: string;
  /** Primary accent color for curve highlights and active scale tokens */
  accentColor?: string;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface RatioMeta {
  id: TypeScaleRatioId;
  label: string;
  shortLabel: string;
  value: number;
}

const RATIOS: Record<TypeScaleRatioId, RatioMeta> = {
  'minor-third': {
    id: 'minor-third',
    label: 'Minor Third',
    shortLabel: '1.200',
    value: 1.2,
  },
  'perfect-fourth': {
    id: 'perfect-fourth',
    label: 'Perfect Fourth',
    shortLabel: '1.333',
    value: 1.333,
  },
  golden: {
    id: 'golden',
    label: 'Golden Ratio',
    shortLabel: '1.618',
    value: 1.618,
  },
};

const RATIO_ORDER: TypeScaleRatioId[] = ['minor-third', 'perfect-fourth', 'golden'];

interface ScaleStepDef {
  token: string;
  role: string;
  exponent: number;
  weight: number;
  trackingBias: number;
}

const SCALE_STEPS: ScaleStepDef[] = [
  { token: 'h1', role: 'H1 Display', exponent: 4, weight: 650, trackingBias: -0.02 },
  { token: 'h2', role: 'H2 Title', exponent: 3, weight: 600, trackingBias: -0.015 },
  { token: 'h3', role: 'H3 Section', exponent: 2, weight: 600, trackingBias: -0.01 },
  { token: 'h4', role: 'H4 Subhead', exponent: 1, weight: 500, trackingBias: -0.005 },
  { token: 'body', role: 'Body Base', exponent: 0, weight: 400, trackingBias: 0 },
  { token: 'caption', role: 'Caption', exponent: -1, weight: 500, trackingBias: 0.02 },
];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

export const TypographyScaleLab: React.FC<TypographyScaleLabProps> = ({
  ratio = 'perfect-fourth',
  basePx = 16,
  trackingEm = -0.02,
  lineHeight = 1.25,
  sampleText = 'Precision interfaces built on harmonic rhythm.',
  accentColor = '#3B82F6',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const curveGradId = `type-curve-${uid}`;

  const safeRatioId: TypeScaleRatioId = RATIOS[ratio] ? ratio : 'perfect-fourth';
  const [activeRatio, setActiveRatio] = useState<TypeScaleRatioId>(safeRatioId);
  const [localBasePx, setLocalBasePx] = useState<number>(() =>
    clamp(Math.round(finiteOr(basePx, 16)), 12, 20),
  );
  const [localTracking, setLocalTracking] = useState<number>(() =>
    clamp(finiteOr(trackingEm, -0.02), -0.06, 0.1),
  );
  const [localLineHeight, setLocalLineHeight] = useState<number>(() =>
    clamp(finiteOr(lineHeight, 1.25), 1.0, 1.75),
  );
  const [hoveredToken, setHoveredToken] = useState<string | null>(null);
  const [copiedCss, setCopiedCss] = useState<boolean>(false);

  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setActiveRatio(safeRatioId);
  }, [safeRatioId]);

  useEffect(() => {
    setLocalBasePx(clamp(Math.round(finiteOr(basePx, 16)), 12, 20));
  }, [basePx]);

  useEffect(() => {
    setLocalTracking(clamp(finiteOr(trackingEm, -0.02), -0.06, 0.1));
  }, [trackingEm]);

  useEffect(() => {
    setLocalLineHeight(clamp(finiteOr(lineHeight, 1.25), 1.0, 1.75));
  }, [lineHeight]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const ratioMeta = RATIOS[activeRatio];
  const displayPhrase =
    sampleText.trim().length > 0
      ? sampleText.trim()
      : 'Precision interfaces built on harmonic rhythm.';

  const computedSteps = useMemo(() => {
    return SCALE_STEPS.map((step) => {
      const px = localBasePx * Math.pow(ratioMeta.value, step.exponent);
      const rem = px / 16;
      const effectiveTracking = clamp(localTracking + step.trackingBias, -0.08, 0.14);
      const effectiveLineHeight =
        step.exponent >= 3
          ? Math.max(1.0, localLineHeight - 0.14)
          : step.exponent >= 1
            ? Math.max(1.05, localLineHeight - 0.06)
            : localLineHeight;
      return {
        ...step,
        px,
        rem,
        tracking: effectiveTracking,
        leading: effectiveLineHeight,
        previewPx: clamp(px, 11, 56),
      };
    });
  }, [localBasePx, ratioMeta.value, localTracking, localLineHeight]);

  const cssVarsSnippet = useMemo(() => {
    const lines = [':root {'];
    for (let i = computedSteps.length - 1; i >= 0; i -= 1) {
      const s = computedSteps[i];
      lines.push(`  --text-${s.token}: ${s.rem.toFixed(3)}rem; /* ${s.px.toFixed(1)}px */`);
    }
    lines.push(`  --tracking-base: ${localTracking.toFixed(2)}em;`);
    lines.push(`  --leading-base: ${localLineHeight.toFixed(2)};`);
    lines.push('}');
    return lines.join('\n');
  }, [computedSteps, localTracking, localLineHeight]);

  const handleCopyCss = async () => {
    try {
      await navigator.clipboard.writeText(cssVarsSnippet);
      setCopiedCss(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedCss(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  // SVG scale curve geometry (left-to-right ascending: caption -> h1)
  const svgW = 560;
  const svgH = 128;
  const padL = 36;
  const padR = 24;
  const padT = 18;
  const padB = 24;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const ascending = useMemo(() => [...computedSteps].reverse(), [computedSteps]);
  const maxPx = Math.max(24, ascending[ascending.length - 1]?.px ?? 64);

  const curveCoords = useMemo(() => {
    return ascending.map((step, idx) => {
      const u = idx / Math.max(1, ascending.length - 1);
      const x = padL + u * plotW;
      const y = padT + (1 - step.px / maxPx) * plotH;
      return { ...step, x, y };
    });
  }, [ascending, maxPx, plotW, plotH]);

  const curvePath = useMemo(() => {
    return curveCoords
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
  }, [curveCoords]);

  const areaPath = useMemo(() => {
    if (curveCoords.length === 0) return '';
    const baseY = padT + plotH;
    return `${curvePath} L ${curveCoords[curveCoords.length - 1].x.toFixed(1)} ${baseY.toFixed(
      1,
    )} L ${curveCoords[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`;
  }, [curvePath, curveCoords, plotH]);

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Ratio Selector Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Type className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.7} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Typography Scale Lab
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {RATIO_ORDER.map((id) => {
            const meta = RATIOS[id];
            const active = activeRatio === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveRatio(id)}
                className={`rounded border px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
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
                {meta.label} · {meta.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Workbench Sliders */}
      <div className="grid grid-cols-1 gap-3 border-b border-[#1E2230] bg-[#0C0E14] px-4 py-3 sm:grid-cols-3">
        <div className="space-y-1">
          <div className="flex items-center justify-between font-mono text-[10.5px]">
            <span className="text-[#9499A6]">Base Size</span>
            <span className="tabular-nums text-[#ECEEF2]">{localBasePx} px</span>
          </div>
          <input
            type="range"
            aria-label="Base font size"
            min={12}
            max={20}
            step={1}
            value={localBasePx}
            onChange={(e) => setLocalBasePx(Number(e.target.value))}
            className="studio-range w-full"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between font-mono text-[10.5px]">
            <span className="text-[#9499A6]">Tracking</span>
            <span className="tabular-nums text-[#ECEEF2]">{localTracking.toFixed(2)} em</span>
          </div>
          <input
            type="range"
            aria-label="Letter tracking"
            min={-0.06}
            max={0.1}
            step={0.01}
            value={localTracking}
            onChange={(e) => setLocalTracking(Number(e.target.value))}
            className="studio-range w-full"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between font-mono text-[10.5px]">
            <span className="text-[#9499A6]">Line Height</span>
            <span className="tabular-nums text-[#ECEEF2]">{localLineHeight.toFixed(2)}</span>
          </div>
          <input
            type="range"
            aria-label="Line height"
            min={1.0}
            max={1.75}
            step={0.05}
            value={localLineHeight}
            onChange={(e) => setLocalLineHeight(Number(e.target.value))}
            className="studio-range w-full"
          />
        </div>
      </div>

      {/* SVG Modular Scale Curve Visualizer */}
      <div className="border-b border-[#1E2230] bg-[#0A0B0E] px-4 py-2.5">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label="Modular typographic scale ratio curve"
        >
          <defs>
            <linearGradient id={curveGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[0.25, 0.5, 0.75, 1].map((frac) => {
            const y = padT + (1 - frac) * plotH;
            return (
              <line
                key={frac}
                x1={padL}
                y1={y}
                x2={svgW - padR}
                y2={y}
                stroke="#181C28"
                strokeWidth={1}
              />
            );
          })}

          {areaPath && <path d={areaPath} fill={`url(#${curveGradId})`} />}
          {curvePath && (
            <path
              d={curvePath}
              fill="none"
              stroke={accentColor}
              strokeWidth={2}
              strokeLinecap="round"
            />
          )}

          {curveCoords.map((pt) => {
            const isHovered = hoveredToken === pt.token;
            const barTop = pt.y;
            const barBottom = padT + plotH;
            return (
              <g
                key={pt.token}
                onMouseEnter={() => setHoveredToken(pt.token)}
                onMouseLeave={() => setHoveredToken(null)}
                className="cursor-pointer"
              >
                <line
                  x1={pt.x}
                  y1={barTop}
                  x2={pt.x}
                  y2={barBottom}
                  stroke={isHovered ? accentColor : '#2A2F40'}
                  strokeWidth={isHovered ? 2 : 1}
                  strokeDasharray={isHovered ? undefined : '2 2'}
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 5 : 3.5}
                  fill={isHovered ? '#ECEEF2' : '#0F1117'}
                  stroke={accentColor}
                  strokeWidth={2}
                />
                <text
                  x={pt.x}
                  y={pt.y - 7}
                  fill={isHovered ? '#ECEEF2' : '#9499A6'}
                  fontSize="9"
                  fontFamily="monospace"
                  textAnchor="middle"
                >
                  {pt.px.toFixed(0)}px
                </text>
                <text
                  x={pt.x}
                  y={svgH - 6}
                  fill={isHovered ? accentColor : '#636875'}
                  fontSize="9"
                  fontFamily="monospace"
                  textAnchor="middle"
                >
                  {pt.token.toUpperCase()}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Live Specimen Waterfall */}
      <div className="divide-y divide-[#161922] bg-[#0F1117]">
        {computedSteps.map((step) => {
          const isHovered = hoveredToken === step.token;
          return (
            <div
              key={step.token}
              onMouseEnter={() => setHoveredToken(step.token)}
              onMouseLeave={() => setHoveredToken(null)}
              className="flex flex-col gap-1.5 px-4 py-2.5 transition-colors hover:bg-[#131722] sm:flex-row sm:items-baseline sm:gap-4"
            >
              <div className="flex w-36 shrink-0 items-center justify-between sm:block">
                <div className="flex items-center gap-1.5">
                  <span
                    className="inline-block h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: isHovered ? accentColor : '#636875' }}
                  />
                  <span className="font-mono text-[11px] font-medium text-[#ECEEF2]">
                    {step.role}
                  </span>
                </div>
                <div className="font-mono text-[10px] tabular-nums text-[#636875]">
                  {step.px.toFixed(1)}px · {step.rem.toFixed(2)}rem
                </div>
              </div>

              <div className="min-w-0 flex-1 overflow-hidden">
                <p
                  className="truncate text-[#ECEEF2]"
                  style={{
                    fontSize: `${step.previewPx.toFixed(1)}px`,
                    fontWeight: step.weight,
                    letterSpacing: `${step.tracking.toFixed(3)}em`,
                    lineHeight: step.leading.toFixed(2),
                  }}
                >
                  {displayPhrase}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* CSS Custom Properties Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="min-w-0 flex-1">
          <code className="block truncate font-mono text-[10.5px] text-[#9499A6]">
            --text-h1: <span style={{ color: accentColor }}>{computedSteps[0].rem.toFixed(3)}rem</span> ·
            --text-body: <span className="text-[#ECEEF2]">{(localBasePx / 16).toFixed(3)}rem</span> ·
            ratio: <span className="text-[#ECEEF2]">{ratioMeta.shortLabel}</span>
          </code>
        </div>

        <button
          type="button"
          onClick={handleCopyCss}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
        >
          {copiedCss ? (
            <>
              <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.8} />
              <span>Copied Tokens</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
              <span>Copy CSS Vars</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
