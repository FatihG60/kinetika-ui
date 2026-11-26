import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Sliders } from 'lucide-react';

export type EqPresetId = 'flat' | 'warm' | 'vocal' | 'air';

export interface EqBand {
  id: string;
  label: string;
  freqHz: number;
  gainDb: number;
  minHz: number;
  maxHz: number;
  kind: 'lowshelf' | 'bell' | 'highshelf';
}

export interface EqualizerCurveProps {
  /** Built-in mastering EQ preset curve */
  preset?: EqPresetId;
  /** Parametric filter bandwidth Q applied across bell bands (0.6 to 3.0) */
  bandQ?: number;
  /** Toggles background dB and logarithmic frequency grid lines */
  showGrid?: boolean;
  /** Primary accent color for curve stroke, area fill, and active handles */
  accentColor?: string;
  /** Incrementing key that restores the active preset curve */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

const PRESET_BANDS: Record<EqPresetId, EqBand[]> = {
  flat: [
    { id: 'low', label: 'LOW', freqHz: 64, gainDb: 0, minHz: 28, maxHz: 180, kind: 'lowshelf' },
    { id: 'lo-mid', label: 'LO-MID', freqHz: 250, gainDb: 0, minHz: 110, maxHz: 650, kind: 'bell' },
    { id: 'mid', label: 'MID', freqHz: 1000, gainDb: 0, minHz: 420, maxHz: 2600, kind: 'bell' },
    { id: 'hi-mid', label: 'HI-MID', freqHz: 3800, gainDb: 0, minHz: 1500, maxHz: 7500, kind: 'bell' },
    { id: 'air', label: 'AIR', freqHz: 11500, gainDb: 0, minHz: 5500, maxHz: 18000, kind: 'highshelf' },
  ],
  warm: [
    { id: 'low', label: 'LOW', freqHz: 68, gainDb: 4.5, minHz: 28, maxHz: 180, kind: 'lowshelf' },
    { id: 'lo-mid', label: 'LO-MID', freqHz: 220, gainDb: 2.2, minHz: 110, maxHz: 650, kind: 'bell' },
    { id: 'mid', label: 'MID', freqHz: 950, gainDb: -1.8, minHz: 420, maxHz: 2600, kind: 'bell' },
    { id: 'hi-mid', label: 'HI-MID', freqHz: 3400, gainDb: -2.4, minHz: 1500, maxHz: 7500, kind: 'bell' },
    { id: 'air', label: 'AIR', freqHz: 11000, gainDb: 1.5, minHz: 5500, maxHz: 18000, kind: 'highshelf' },
  ],
  vocal: [
    { id: 'low', label: 'LOW', freqHz: 75, gainDb: -5.5, minHz: 28, maxHz: 180, kind: 'lowshelf' },
    { id: 'lo-mid', label: 'LO-MID', freqHz: 260, gainDb: -2.5, minHz: 110, maxHz: 650, kind: 'bell' },
    { id: 'mid', label: 'MID', freqHz: 1450, gainDb: 3.2, minHz: 420, maxHz: 2600, kind: 'bell' },
    { id: 'hi-mid', label: 'HI-MID', freqHz: 4200, gainDb: 4.8, minHz: 1500, maxHz: 7500, kind: 'bell' },
    { id: 'air', label: 'AIR', freqHz: 12000, gainDb: 2.8, minHz: 5500, maxHz: 18000, kind: 'highshelf' },
  ],
  air: [
    { id: 'low', label: 'LOW', freqHz: 56, gainDb: 1.8, minHz: 28, maxHz: 180, kind: 'lowshelf' },
    { id: 'lo-mid', label: 'LO-MID', freqHz: 290, gainDb: -2.0, minHz: 110, maxHz: 650, kind: 'bell' },
    { id: 'mid', label: 'MID', freqHz: 1100, gainDb: 0.6, minHz: 420, maxHz: 2600, kind: 'bell' },
    { id: 'hi-mid', label: 'HI-MID', freqHz: 4800, gainDb: 3.4, minHz: 1500, maxHz: 7500, kind: 'bell' },
    { id: 'air', label: 'AIR', freqHz: 12500, gainDb: 6.8, minHz: 5500, maxHz: 18000, kind: 'highshelf' },
  ],
};

const PRESET_LIST: { id: EqPresetId; label: string }[] = [
  { id: 'flat', label: 'Flat' },
  { id: 'warm', label: 'Warm' },
  { id: 'vocal', label: 'Vocal' },
  { id: 'air', label: 'Air' },
];

const SVG_W = 640;
const SVG_H = 236;
const PAD_L = 40;
const PAD_R = 16;
const PAD_T = 18;
const PAD_B = 28;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_T - PAD_B;
const MIN_FREQ = 20;
const MAX_FREQ = 20000;
const MAX_DB = 12;

const GRID_FREQS = [30, 60, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const GRID_DBS = [12, 6, 0, -6, -12];

function freqToX(hz: number): number {
  const clamped = Math.max(MIN_FREQ, Math.min(MAX_FREQ, hz));
  const t = Math.log(clamped / MIN_FREQ) / Math.log(MAX_FREQ / MIN_FREQ);
  return PAD_L + t * PLOT_W;
}

function xToFreq(x: number): number {
  const t = Math.max(0, Math.min(1, (x - PAD_L) / PLOT_W));
  return MIN_FREQ * Math.pow(MAX_FREQ / MIN_FREQ, t);
}

function dbToY(db: number): number {
  const clamped = Math.max(-MAX_DB, Math.min(MAX_DB, db));
  const t = (MAX_DB - clamped) / (MAX_DB * 2);
  return PAD_T + t * PLOT_H;
}

function yToDb(y: number): number {
  const t = Math.max(0, Math.min(1, (y - PAD_T) / PLOT_H));
  return Number((MAX_DB - t * MAX_DB * 2).toFixed(1));
}

function formatFreq(hz: number): string {
  if (hz >= 1000) return `${(hz / 1000).toFixed(hz >= 10000 ? 1 : 2)}k`;
  return `${Math.round(hz)}`;
}

function bandResponseAtFreq(band: EqBand, hz: number, q: number): number {
  const octaves = Math.log2(hz / band.freqHz);
  if (band.kind === 'lowshelf') {
    const slope = 1 / (1 + Math.exp(octaves * (1.8 + q * 0.45)));
    return band.gainDb * slope;
  }
  if (band.kind === 'highshelf') {
    const slope = 1 / (1 + Math.exp(-octaves * (1.8 + q * 0.45)));
    return band.gainDb * slope;
  }
  const sigma = 1 / Math.max(0.45, q * 1.45);
  return band.gainDb * Math.exp(-0.5 * Math.pow(octaves / sigma, 2));
}

export const EqualizerCurve: React.FC<EqualizerCurveProps> = ({
  preset = 'warm',
  bandQ = 1.4,
  showGrid = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const [activePreset, setActivePreset] = useState<EqPresetId>(preset);
  const [bands, setBands] = useState<EqBand[]>(() =>
    PRESET_BANDS[preset].map((b) => ({ ...b })),
  );
  const [activeBandIdx, setActiveBandIdx] = useState<number | null>(null);

  useEffect(() => {
    setActivePreset(preset);
    setBands(PRESET_BANDS[preset].map((b) => ({ ...b })));
  }, [preset, replayKey]);

  const safeQ = Number.isFinite(bandQ) ? Math.max(0.6, Math.min(3.0, bandQ)) : 1.4;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragBandRef = useRef<number | null>(null);

  const { linePath, areaPath, activeBandPath } = useMemo(() => {
    const samples = 140;
    const pts: { x: number; y: number }[] = [];
    const bandPts: { x: number; y: number }[] = [];
    const zeroY = dbToY(0);

    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const hz = MIN_FREQ * Math.pow(MAX_FREQ / MIN_FREQ, u);
      const x = PAD_L + u * PLOT_W;

      let totalDb = 0;
      for (const b of bands) {
        totalDb += bandResponseAtFreq(b, hz, safeQ);
      }
      totalDb = Math.max(-MAX_DB, Math.min(MAX_DB, totalDb));
      pts.push({ x, y: dbToY(totalDb) });

      if (activeBandIdx !== null && bands[activeBandIdx]) {
        const singleDb = Math.max(
          -MAX_DB,
          Math.min(MAX_DB, bandResponseAtFreq(bands[activeBandIdx], hz, safeQ)),
        );
        bandPts.push({ x, y: dbToY(singleDb) });
      }
    }

    const line = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const area = `${line} L ${(PAD_L + PLOT_W).toFixed(1)} ${zeroY.toFixed(1)} L ${PAD_L.toFixed(1)} ${zeroY.toFixed(1)} Z`;
    const activeLine =
      bandPts.length > 0
        ? bandPts
            .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
            .join(' ')
        : '';

    return { linePath: line, areaPath: area, activeBandPath: activeLine };
  }, [bands, safeQ, activeBandIdx]);

  const updateBandFromClientPos = (idx: number, clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const svgX = ((clientX - rect.left) / rect.width) * SVG_W;
    const svgY = ((clientY - rect.top) / rect.height) * SVG_H;

    const nextHz = xToFreq(svgX);
    const nextDb = yToDb(svgY);

    setBands((prev) =>
      prev.map((b, i) =>
        i === idx
          ? {
              ...b,
              freqHz: Math.round(Math.max(b.minHz, Math.min(b.maxHz, nextHz))),
              gainDb: Math.max(-MAX_DB, Math.min(MAX_DB, nextDb)),
            }
          : b,
      ),
    );
  };

  const handleNodePointerDown = (idx: number, e: React.PointerEvent<SVGCircleElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragBandRef.current = idx;
    setActiveBandIdx(idx);
    updateBandFromClientPos(idx, e.clientX, e.clientY);
  };

  const handleNodePointerMove = (e: React.PointerEvent<SVGCircleElement>) => {
    if (dragBandRef.current === null) return;
    updateBandFromClientPos(dragBandRef.current, e.clientX, e.clientY);
  };

  const handleNodePointerUp = (e: React.PointerEvent<SVGCircleElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragBandRef.current = null;
  };

  const handleSelectPreset = (id: EqPresetId) => {
    setActivePreset(id);
    setBands(PRESET_BANDS[id].map((b) => ({ ...b })));
  };

  const focusedBand = activeBandIdx !== null ? bands[activeBandIdx] : null;

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top EQ Header & Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Sliders className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Parametric EQ // 5-Band
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {PRESET_LIST.map((p) => {
            const active = activePreset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPreset(p.id)}
                className={`rounded border px-2 py-0.5 font-mono text-[10.5px] transition-colors cursor-pointer ${
                  active
                    ? 'text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
                style={
                  active
                    ? { borderColor: accentColor, backgroundColor: `${accentColor}22` }
                    : undefined
                }
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive SVG Magnitude Response Plot */}
      <div className="relative bg-[#0A0B0E] px-2 pt-2 pb-1 select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="h-auto w-full touch-none"
          role="img"
          aria-label="5-band parametric equalizer magnitude curve"
        >
          <defs>
            <linearGradient id={`eq-fill-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.38" />
              <stop offset="50%" stopColor={accentColor} stopOpacity="0.12" />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0.34" />
            </linearGradient>
          </defs>

          {/* Grid Lines */}
          {showGrid && (
            <g>
              {GRID_DBS.map((db) => {
                const y = dbToY(db);
                const isZero = db === 0;
                return (
                  <g key={db}>
                    <line
                      x1={PAD_L}
                      y1={y}
                      x2={PAD_L + PLOT_W}
                      y2={y}
                      stroke={isZero ? '#2A2F40' : '#181C28'}
                      strokeWidth={isZero ? 1.25 : 1}
                    />
                    <text
                      x={PAD_L - 7}
                      y={y + 3}
                      textAnchor="end"
                      fill="#636875"
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {db > 0 ? `+${db}` : db}
                    </text>
                  </g>
                );
              })}

              {GRID_FREQS.map((hz) => {
                const x = freqToX(hz);
                return (
                  <g key={hz}>
                    <line
                      x1={x}
                      y1={PAD_T}
                      x2={x}
                      y2={PAD_T + PLOT_H}
                      stroke="#181C28"
                      strokeWidth={1}
                    />
                    <text
                      x={x}
                      y={SVG_H - 9}
                      textAnchor="middle"
                      fill="#636875"
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {formatFreq(hz)}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Shaded Magnitude Fill */}
          <path d={areaPath} fill={`url(#eq-fill-${uid})`} />

          {/* Active Single-Band Dotted Envelope */}
          {activeBandPath && (
            <path
              d={activeBandPath}
              fill="none"
              stroke="#ECEEF2"
              strokeOpacity="0.35"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />
          )}

          {/* Luminous Combined Curve */}
          <path
            d={linePath}
            fill="none"
            stroke={accentColor}
            strokeOpacity="0.35"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d={linePath}
            fill="none"
            stroke="#ECEEF2"
            strokeWidth="1.75"
            strokeLinecap="round"
          />

          {/* Draggable Parametric Band Nodes */}
          {bands.map((band, idx) => {
            const cx = freqToX(band.freqHz);
            const cy = dbToY(band.gainDb);
            const isActive = activeBandIdx === idx;
            return (
              <g key={band.id}>
                <line
                  x1={cx}
                  y1={dbToY(0)}
                  x2={cx}
                  y2={cy}
                  stroke={accentColor}
                  strokeOpacity={isActive ? 0.65 : 0.25}
                  strokeWidth={1}
                />
                {isActive && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={13}
                    fill={accentColor}
                    fillOpacity={0.18}
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isActive ? 7 : 5.8}
                  fill="#0F1117"
                  stroke={isActive ? '#ECEEF2' : accentColor}
                  strokeWidth={2}
                  tabIndex={0}
                  role="slider"
                  aria-label={`${band.label} EQ band`}
                  aria-valuemin={-MAX_DB}
                  aria-valuemax={MAX_DB}
                  aria-valuenow={band.gainDb}
                  onPointerDown={(e) => handleNodePointerDown(idx, e)}
                  onPointerMove={handleNodePointerMove}
                  onPointerUp={handleNodePointerUp}
                  onPointerCancel={handleNodePointerUp}
                  onFocus={() => setActiveBandIdx(idx)}
                  onDoubleClick={() =>
                    setBands((prev) =>
                      prev.map((b, i) => (i === idx ? { ...b, gainDb: 0 } : b)),
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setBands((prev) =>
                        prev.map((b, i) =>
                          i === idx
                            ? { ...b, gainDb: Math.min(MAX_DB, Number((b.gainDb + 0.5).toFixed(1))) }
                            : b,
                        ),
                      );
                    } else if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setBands((prev) =>
                        prev.map((b, i) =>
                          i === idx
                            ? { ...b, gainDb: Math.max(-MAX_DB, Number((b.gainDb - 0.5).toFixed(1))) }
                            : b,
                        ),
                      );
                    }
                  }}
                  className="cursor-grab active:cursor-grabbing focus:outline-none"
                />
                <text
                  x={cx}
                  y={cy - 11}
                  textAnchor="middle"
                  fill={isActive ? '#ECEEF2' : '#9499A6'}
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {idx + 1}
                </text>
              </g>
            );
          })}
        </svg>

        {focusedBand && (
          <div className="pointer-events-none absolute top-3 right-4 rounded border border-[#2A2F40] bg-[#161922]/95 px-2.5 py-1 font-mono text-[10.5px] tabular-nums text-[#ECEEF2]">
            {focusedBand.label}: {focusedBand.freqHz} Hz ·{' '}
            {focusedBand.gainDb >= 0 ? `+${focusedBand.gainDb.toFixed(1)}` : focusedBand.gainDb.toFixed(1)} dB · Q {safeQ.toFixed(1)}
          </div>
        )}
      </div>

      {/* Bottom 5-Band Telemetry Strip */}
      <div className="grid grid-cols-5 divide-x divide-[#1E2230] border-t border-[#1E2230] bg-[#0B0D13]">
        {bands.map((band, idx) => {
          const active = activeBandIdx === idx;
          return (
            <button
              key={band.id}
              type="button"
              onClick={() => setActiveBandIdx(idx)}
              className={`flex flex-col items-center px-1.5 py-2 font-mono transition-colors cursor-pointer ${
                active ? 'bg-[#161922]' : 'hover:bg-[#12151E]'
              }`}
            >
              <span
                className="text-[9.5px] font-semibold tracking-wider"
                style={{ color: active ? accentColor : '#9499A6' }}
              >
                {band.label}
              </span>
              <span className="mt-0.5 text-[10.5px] tabular-nums text-[#ECEEF2]">
                {band.gainDb >= 0 ? `+${band.gainDb.toFixed(1)}` : band.gainDb.toFixed(1)} dB
              </span>
              <span className="text-[9px] tabular-nums text-[#636875]">
                {band.freqHz >= 1000 ? `${(band.freqHz / 1000).toFixed(1)}k` : `${band.freqHz}Hz`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
