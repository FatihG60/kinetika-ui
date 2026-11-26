import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CloudRain, Radio, ShieldAlert, ShieldCheck } from 'lucide-react';

export interface SatelliteLinkTelemetryProps {
  /** Nominal downlink signal-to-noise ratio in dB (4 to 28) */
  snrDb?: number;
  /** Simulates atmospheric rain/ionospheric fade attenuation */
  atmosphericFade?: boolean;
  /** Carrier symbol baud rate in megasymbols/sec (8 to 48) */
  baudMsps?: number;
  /** Primary RF scope accent color */
  accentColor?: string;
  /** Optional utility classes applied to the outer telemetry panel */
  className?: string;
}

interface ConstellationPoint {
  i: number;
  q: number;
  quadrant: number;
  err: boolean;
}

interface LinkSimSnapshot {
  effectiveSnrDb: number;
  points: ConstellationPoint[];
  historyMbps: number[];
  berExponent: number;
  evmPct: number;
}

const IDEAL_SYMBOLS: Array<{ i: number; q: number; bits: string }> = [
  { i: 0.707, q: 0.707, bits: '00' },
  { i: -0.707, q: 0.707, bits: '01' },
  { i: -0.707, q: -0.707, bits: '11' },
  { i: 0.707, q: -0.707, bits: '10' },
];

const POINT_COUNT = 48;
const HISTORY_LEN = 32;

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function deterministicGauss(seed: number): number {
  const s1 = Math.sin(seed * 12.9898 + 4.1414) * 43758.5453;
  const s2 = Math.sin(seed * 78.233 + 1.7321) * 28461.1923;
  const s3 = Math.sin(seed * 37.719 + 9.112) * 19532.8712;
  const u1 = s1 - Math.floor(s1);
  const u2 = s2 - Math.floor(s2);
  const u3 = s3 - Math.floor(s3);
  return (u1 + u2 + u3 - 1.5) * 1.15;
}

function computeSnapshot(
  nominalSnr: number,
  fadeDepthDb: number,
  baudMsps: number,
  tickIdx: number,
  prevHistory: number[],
): LinkSimSnapshot {
  const scintillation = Math.sin(tickIdx * 0.28) * 0.35 + Math.cos(tickIdx * 0.63) * 0.2;
  const effectiveSnrDb = clamp(nominalSnr - fadeDepthDb + scintillation, 1.8, 30);
  const sigma = Math.pow(10, -effectiveSnrDb / 20) * 1.18;

  const points: ConstellationPoint[] = [];
  for (let idx = 0; idx < POINT_COUNT; idx++) {
    const qIdx = idx % 4;
    const ideal = IDEAL_SYMBOLS[qIdx];
    const ni = deterministicGauss(tickIdx * 13.7 + idx * 3.17) * sigma;
    const nq = deterministicGauss(tickIdx * 19.3 + idx * 5.41 + 91) * sigma;
    const iVal = clamp(ideal.i + ni, -1.22, 1.22);
    const qVal = clamp(ideal.q + nq, -1.22, 1.22);
    const err = Math.sign(iVal) !== Math.sign(ideal.i) || Math.sign(qVal) !== Math.sign(ideal.q);
    points.push({ i: iVal, q: qVal, quadrant: qIdx, err });
  }

  // QPSK 2 bits/sym with LDPC 3/4 throughput curve
  const lockEfficiency =
    effectiveSnrDb >= 11 ? 1.0 : effectiveSnrDb >= 7.5 ? 0.58 : 0.14;
  const throughputMbps = clamp(
    baudMsps * 1.5 * lockEfficiency * (0.97 + Math.sin(tickIdx * 0.4) * 0.03),
    0.5,
    120,
  );

  const historyMbps = [...prevHistory.slice(1), Math.round(throughputMbps * 10) / 10];
  const evmPct = clamp(sigma * 100, 1.8, 95);
  const berExponent = clamp(-effectiveSnrDb * 0.42 + 0.6, -9.2, -1.1);

  return {
    effectiveSnrDb,
    points,
    historyMbps,
    berExponent,
    evmPct,
  };
}

export const SatelliteLinkTelemetry: React.FC<SatelliteLinkTelemetryProps> = ({
  snrDb = 18,
  atmosphericFade = false,
  baudMsps = 24,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const sparkGradId = `sat-spark-${uid}`;

  const safeSnr = clamp(snrDb, 4, 28);
  const safeBaud = clamp(baudMsps, 8, 48);

  const [fadeActive, setFadeActive] = useState<boolean>(atmosphericFade);
  const [snapshot, setSnapshot] = useState<LinkSimSnapshot>(() => {
    const baseMbps = safeBaud * 1.5 * (safeSnr >= 11 ? 1 : 0.58);
    const initialHistory = Array.from({ length: HISTORY_LEN }, (_, idx) =>
      Math.round((baseMbps + Math.sin(idx * 0.35) * 1.2) * 10) / 10,
    );
    return computeSnapshot(safeSnr, atmosphericFade ? 9.5 : 0, safeBaud, 1, initialHistory);
  });

  useEffect(() => {
    setFadeActive(atmosphericFade);
  }, [atmosphericFade]);

  const configRef = useRef<{
    snrDb: number;
    baudMsps: number;
    fadeActive: boolean;
  }>({
    snrDb: safeSnr,
    baudMsps: safeBaud,
    fadeActive,
  });

  useEffect(() => {
    configRef.current = {
      snrDb: safeSnr,
      baudMsps: safeBaud,
      fadeActive,
    };
  }, [safeSnr, safeBaud, fadeActive]);

  const fadeLevelRef = useRef<number>(atmosphericFade ? 9.5 : 0);
  const tickCountRef = useRef<number>(1);
  const historyRef = useRef<number[]>(snapshot.historyMbps);
  const accumRef = useRef<number>(0);

  useEffect(() => {
    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    if (reducedMotionMq?.matches) {
      const targetFade = configRef.current.fadeActive ? 9.8 : 0;
      fadeLevelRef.current = targetFade;
      const snap = computeSnapshot(
        configRef.current.snrDb,
        targetFade,
        configRef.current.baudMsps,
        tickCountRef.current,
        historyRef.current,
      );
      historyRef.current = snap.historyMbps;
      setSnapshot(snap);
      return undefined;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;
      accumRef.current += dt;

      if (accumRef.current >= 0.095) {
        accumRef.current = 0;
        tickCountRef.current += 1;
        const cfg = configRef.current;
        const targetFade = cfg.fadeActive
          ? 9.4 + Math.sin(tickCountRef.current * 0.22) * 1.9
          : 0;
        fadeLevelRef.current += (targetFade - fadeLevelRef.current) * 0.25;

        const next = computeSnapshot(
          cfg.snrDb,
          fadeLevelRef.current,
          cfg.baudMsps,
          tickCountRef.current,
          historyRef.current,
        );
        historyRef.current = next.historyMbps;
        setSnapshot(next);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [safeSnr, safeBaud, fadeActive]);

  const lockState =
    snapshot.effectiveSnrDb >= 11
      ? { label: 'CARRIER LOCKED', color: '#22C55E', bg: 'rgba(34, 197, 94, 0.12)' }
      : snapshot.effectiveSnrDb >= 7.5
        ? { label: 'MARGINAL SYNC', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.14)' }
        : { label: 'LOCK LOST', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.14)' };

  const currentMbps = snapshot.historyMbps[snapshot.historyMbps.length - 1] ?? 0;

  // Build SVG sparkline geometry
  const sparkGeom = useMemo(() => {
    const w = 276;
    const h = 74;
    const maxY = Math.max(20, safeBaud * 1.65);
    const pts = snapshot.historyMbps.map((val, idx) => {
      const x = (idx / (HISTORY_LEN - 1)) * w;
      const y = h - clamp(val / maxY, 0.03, 0.96) * h;
      return { x, y };
    });
    const linePath = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L ${w} ${h} L 0 ${h} Z`;
    return { linePath, areaPath, last: pts[pts.length - 1] };
  }, [snapshot.historyMbps, safeBaud]);

  const snrSegments = 24;
  const activeSnrSegments = Math.round((clamp(snapshot.effectiveSnrDb, 0, 30) / 30) * snrSegments);

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Link Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Radio className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Deep-Space Ka-Band // QPSK Demod
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-medium"
            style={{
              borderColor: `${lockState.color}55`,
              backgroundColor: lockState.bg,
              color: lockState.color,
            }}
          >
            {snapshot.effectiveSnrDb >= 11 ? (
              <ShieldCheck className="h-3 w-3" strokeWidth={1.6} />
            ) : (
              <ShieldAlert className="h-3 w-3" strokeWidth={1.6} />
            )}
            <span>{lockState.label}</span>
          </span>
        </div>
      </div>

      {/* Main Split SVG Telemetry Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-[240px_1fr] divide-y sm:divide-y-0 sm:divide-x divide-[#1E2230] bg-[#07090D]">
        {/* Left: SVG QPSK Phase Constellation Plot */}
        <div className="flex flex-col items-center justify-center p-3">
          <div className="mb-1.5 flex w-full items-center justify-between font-mono text-[10px] text-[#636875]">
            <span>I/Q CONSTELLATION</span>
            <span className="tabular-nums text-[#9499A6]">EVM {snapshot.evmPct.toFixed(1)}%</span>
          </div>

          <svg
            viewBox="0 0 220 220"
            className="h-[200px] w-[200px]"
            role="img"
            aria-label="Live QPSK phase constellation scatter plot"
          >
            <rect x="2" y="2" width="216" height="216" rx="8" fill="#090C12" stroke="#1E2230" />

            {/* Unit Circle & Reference Rings */}
            <circle
              cx="110"
              cy="110"
              r="76"
              fill="none"
              stroke="rgba(42, 47, 64, 0.7)"
              strokeDasharray="3 3"
            />
            <circle cx="110" cy="110" r="42" fill="none" stroke="rgba(30, 34, 48, 0.7)" />

            {/* I / Q Decision Axes */}
            <line x1="12" y1="110" x2="208" y2="110" stroke="#2A2F40" strokeWidth="1" />
            <line x1="110" y1="12" x2="110" y2="208" stroke="#2A2F40" strokeWidth="1" />

            {/* Axis Labels */}
            <text
              x="202"
              y="104"
              textAnchor="end"
              fill="#636875"
              fontSize="9"
              fontFamily='"JetBrains Mono", monospace'
            >
              +I
            </text>
            <text
              x="116"
              y="22"
              fill="#636875"
              fontSize="9"
              fontFamily='"JetBrains Mono", monospace'
            >
              +Q
            </text>

            {/* Ideal QPSK Target Crosshairs */}
            {IDEAL_SYMBOLS.map((sym) => {
              const cx = 110 + sym.i * 76;
              const cy = 110 - sym.q * 76;
              return (
                <g key={`ideal-${sym.bits}`}>
                  <line
                    x1={cx - 6}
                    y1={cy}
                    x2={cx + 6}
                    y2={cy}
                    stroke="rgba(148, 153, 166, 0.45)"
                    strokeWidth="1"
                  />
                  <line
                    x1={cx}
                    y1={cy - 6}
                    x2={cx}
                    y2={cy + 6}
                    stroke="rgba(148, 153, 166, 0.45)"
                    strokeWidth="1"
                  />
                  <text
                    x={cx + (sym.i > 0 ? 14 : -14)}
                    y={cy + (sym.q > 0 ? -12 : 16)}
                    textAnchor="middle"
                    fill="#4E5463"
                    fontSize="8.5"
                    fontFamily='"JetBrains Mono", monospace'
                  >
                    {sym.bits}
                  </text>
                </g>
              );
            })}

            {/* Live Symbol Sample Dots */}
            {snapshot.points.map((pt, idx) => {
              const sx = 110 + pt.i * 76;
              const sy = 110 - pt.q * 76;
              return (
                <circle
                  key={`sym-${idx}`}
                  cx={sx}
                  cy={sy}
                  r={pt.err ? 2.6 : 2.2}
                  fill={pt.err ? '#EF4444' : accentColor}
                  fillOpacity={pt.err ? 0.9 : 0.85}
                />
              );
            })}
          </svg>
        </div>

        {/* Right: SVG SNR dB Meter + Throughput Sparkline + Metrics */}
        <div className="flex flex-col justify-between gap-3 p-4">
          {/* Segmented SNR Meter */}
          <div>
            <div className="mb-1.5 flex items-baseline justify-between font-mono">
              <span className="text-[10.5px] text-[#9499A6]">CARRIER SNR (Eb/N0)</span>
              <span className="text-[14px] font-semibold tabular-nums text-[#ECEEF2]">
                {snapshot.effectiveSnrDb.toFixed(1)} dB
              </span>
            </div>

            <svg
              viewBox="0 0 280 28"
              className="block h-7 w-full"
              role="img"
              aria-label="Segmented SNR dB meter"
            >
              {Array.from({ length: snrSegments }, (_, i) => {
                const active = i < activeSnrSegments;
                const x = i * 11.6 + 1;
                const segSnr = ((i + 1) / snrSegments) * 30;
                const segColor =
                  segSnr < 8
                    ? '#EF4444'
                    : segSnr < 12
                      ? '#F59E0B'
                      : accentColor;
                return (
                  <rect
                    key={`seg-${i}`}
                    x={x}
                    y="4"
                    width="8.5"
                    height="14"
                    rx="1.5"
                    fill={active ? segColor : '#161922'}
                    stroke={active ? 'none' : '#1E2230'}
                  />
                );
              })}
              {/* Lock threshold tick at 11 dB */}
              <line
                x1={(11 / 30) * 278}
                y1="1"
                x2={(11 / 30) * 278}
                y2="24"
                stroke="#22C55E"
                strokeWidth="1.2"
                strokeDasharray="2 2"
              />
              <text
                x={(11 / 30) * 278 + 4}
                y="26"
                fill="#636875"
                fontSize="8"
                fontFamily='"JetBrains Mono", monospace'
              >
                LOCK 11dB
              </text>
            </svg>
          </div>

          {/* Throughput Sparkline */}
          <div className="rounded-lg border border-[#1E2230] bg-[#0B0D13] p-2.5">
            <div className="mb-1.5 flex items-baseline justify-between font-mono">
              <span className="text-[10px] text-[#9499A6]">DOWNLINK THROUGHPUT</span>
              <span className="text-[12.5px] font-semibold tabular-nums text-[#ECEEF2]">
                {currentMbps.toFixed(1)} Mbps
              </span>
            </div>

            <svg
              viewBox="0 0 276 74"
              className="block h-[74px] w-full overflow-visible"
              role="img"
              aria-label="Satellite downlink throughput sparkline"
            >
              <defs>
                <linearGradient id={sparkGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={lockState.color} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={lockState.color} stopOpacity="0.01" />
                </linearGradient>
              </defs>

              <line x1="0" y1="25" x2="276" y2="25" stroke="#161922" strokeWidth="1" />
              <line x1="0" y1="50" x2="276" y2="50" stroke="#161922" strokeWidth="1" />

              <path d={sparkGeom.areaPath} fill={`url(#${sparkGradId})`} />
              <path
                d={sparkGeom.linePath}
                fill="none"
                stroke={lockState.color}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              {sparkGeom.last && (
                <circle
                  cx={sparkGeom.last.x}
                  cy={sparkGeom.last.y}
                  r="3"
                  fill="#ECEEF2"
                  stroke={lockState.color}
                  strokeWidth="1.5"
                />
              )}
            </svg>
          </div>

          {/* Link Diagnostics Micro-Grid */}
          <div className="grid grid-cols-3 gap-2 font-mono">
            <div className="rounded border border-[#1E2230] bg-[#0B0D13] px-2.5 py-1.5">
              <div className="text-[9.5px] text-[#636875]">EST. BER</div>
              <div className="mt-0.5 text-[11.5px] font-medium tabular-nums text-[#ECEEF2]">
                {Math.pow(10, snapshot.berExponent).toExponential(1)}
              </div>
            </div>
            <div className="rounded border border-[#1E2230] bg-[#0B0D13] px-2.5 py-1.5">
              <div className="text-[9.5px] text-[#636875]">SYMBOL RATE</div>
              <div className="mt-0.5 text-[11.5px] font-medium tabular-nums text-[#ECEEF2]">
                {safeBaud} Msps
              </div>
            </div>
            <div className="rounded border border-[#1E2230] bg-[#0B0D13] px-2.5 py-1.5">
              <div className="text-[9.5px] text-[#636875]">FEC MODE</div>
              <div className="mt-0.5 text-[11.5px] font-medium text-[#ECEEF2]">LDPC 3/4</div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Atmospheric Fade Simulation Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <span className="font-mono text-[10.5px] text-[#9499A6]">
          {fadeActive
            ? 'RAIN FADE ACTIVE (-9.5 dB ATTENUATION)'
            : `CLEAR SKY NOMINAL (${safeSnr} dB BASELINE)`}
        </span>

        <button
          type="button"
          onClick={() => setFadeActive((v) => !v)}
          aria-pressed={fadeActive}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border px-3 font-mono text-[11px] transition-colors cursor-pointer"
          style={
            fadeActive
              ? {
                  borderColor: '#F59E0B',
                  backgroundColor: 'rgba(245, 158, 11, 0.16)',
                  color: '#FCD34D',
                }
              : {
                  borderColor: '#2A2F40',
                  backgroundColor: '#161922',
                  color: '#ECEEF2',
                }
          }
        >
          <CloudRain className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Atmospheric Fade</span>
        </button>
      </div>
    </div>
  );
};
