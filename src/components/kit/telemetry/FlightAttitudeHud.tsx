import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Compass, Plane, RotateCcw, Wind } from 'lucide-react';

export interface FlightAttitudeHudProps {
  /** Aircraft pitch angle in degrees (-25 to +25) */
  pitchDeg?: number;
  /** Aircraft roll/bank angle in degrees (-45 to +45) */
  rollDeg?: number;
  /** Indicated airspeed in knots (120 to 480) */
  airspeedKts?: number;
  /** Barometric altitude in feet (1000 to 35000) */
  altitudeFt?: number;
  /** Enables dynamic multi-axis turbulence oscillation demo */
  turbulence?: boolean;
  /** Primary HUD accent highlight color */
  accentColor?: string;
  /** Optional utility classes applied to the outer avionics bezel */
  className?: string;
}

const BANK_MARKS = [-45, -30, -20, -10, 0, 10, 20, 30, 45];
const PITCH_RUNGS = [-25, -20, -15, -10, -5, 5, 10, 15, 20, 25];

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function wrapHeading(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

function formatCompassTick(deg: number): string {
  const w = Math.round(wrapHeading(deg));
  if (w === 0 || w === 360) return 'N';
  if (w === 90) return 'E';
  if (w === 180) return 'S';
  if (w === 270) return 'W';
  return String(w).padStart(3, '0');
}

export const FlightAttitudeHud: React.FC<FlightAttitudeHudProps> = ({
  pitchDeg = 4,
  rollDeg = -8,
  airspeedKts = 285,
  altitudeFt = 14500,
  turbulence = false,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const horizonClipId = `hud-horizon-${uid}`;
  const speedClipId = `hud-speed-${uid}`;
  const altClipId = `hud-alt-${uid}`;
  const hdgClipId = `hud-hdg-${uid}`;

  const [localPitch, setLocalPitch] = useState<number>(() => clamp(pitchDeg, -25, 25));
  const [localRoll, setLocalRoll] = useState<number>(() => clamp(rollDeg, -45, 45));
  const [turbActive, setTurbActive] = useState<boolean>(turbulence);
  const [turbOffset, setTurbOffset] = useState<{
    pitch: number;
    roll: number;
    speed: number;
    alt: number;
    hdgOffset: number;
  }>({ pitch: 0, roll: 0, speed: 0, alt: 0, hdgOffset: 0 });
  const [dragging, setDragging] = useState<boolean>(false);

  useEffect(() => {
    setLocalPitch(clamp(pitchDeg, -25, 25));
  }, [pitchDeg]);

  useEffect(() => {
    setLocalRoll(clamp(rollDeg, -45, 45));
  }, [rollDeg]);

  useEffect(() => {
    setTurbActive(turbulence);
  }, [turbulence]);

  const safeSpeed = clamp(airspeedKts, 120, 480);
  const safeAlt = clamp(altitudeFt, 1000, 35000);

  const dragOriginRef = useRef<{
    clientX: number;
    clientY: number;
    startPitch: number;
    startRoll: number;
  } | null>(null);
  const simTimeRef = useRef<number>(0);
  const headingAccumRef = useRef<number>(285);
  const rollStateRef = useRef<number>(localRoll);

  useEffect(() => {
    rollStateRef.current = localRoll;
  }, [localRoll]);

  useEffect(() => {
    if (!turbActive) {
      setTurbOffset({ pitch: 0, roll: 0, speed: 0, alt: 0, hdgOffset: 0 });
      return undefined;
    }

    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    if (reducedMotionMq?.matches) {
      setTurbOffset({ pitch: 1.4, roll: -2.6, speed: -4, alt: 45, hdgOffset: 1.5 });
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
      simTimeRef.current += dt;
      const t = simTimeRef.current;

      const dp = Math.sin(t * 2.9) * 2.6 + Math.sin(t * 6.4) * 1.1;
      const dr = Math.sin(t * 2.1 + 0.7) * 5.2 + Math.cos(t * 5.1) * 1.8;
      const ds = Math.sin(t * 1.7) * 6.5 + Math.cos(t * 4.3) * 2.2;
      const da = Math.sin(t * 1.4 + 1.1) * 95;
      headingAccumRef.current = wrapHeading(
        headingAccumRef.current + (rollStateRef.current + dr) * 0.14 * dt,
      );

      setTurbOffset({
        pitch: dp,
        roll: dr,
        speed: ds,
        alt: da,
        hdgOffset: headingAccumRef.current - 285,
      });

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [turbActive]);

  const effPitch = clamp(localPitch + turbOffset.pitch, -30, 30);
  const effRoll = clamp(localRoll + turbOffset.roll, -55, 55);
  const effSpeed = clamp(safeSpeed + turbOffset.speed, 100, 500);
  const effAlt = clamp(safeAlt + turbOffset.alt, 500, 36000);
  const effHeading = wrapHeading(285 + localRoll * 0.45 + turbOffset.hdgOffset);
  const vsiFpm = Math.round(effPitch * 145);

  const speedTicks = useMemo(() => {
    const center = Math.round(effSpeed / 10) * 10;
    const items: number[] = [];
    for (let v = center - 70; v <= center + 70; v += 10) {
      if (v >= 40 && v <= 560) items.push(v);
    }
    return items;
  }, [effSpeed]);

  const altTicks = useMemo(() => {
    const center = Math.round(effAlt / 200) * 200;
    const items: number[] = [];
    for (let v = center - 1400; v <= center + 1400; v += 200) {
      if (v >= 0 && v <= 42000) items.push(v);
    }
    return items;
  }, [effAlt]);

  const headingTicks = useMemo(() => {
    const center = Math.round(effHeading / 5) * 5;
    const items: number[] = [];
    for (let d = center - 50; d <= center + 50; d += 5) {
      items.push(d);
    }
    return items;
  }, [effHeading]);

  const handleAttitudePointerDown = (e: React.PointerEvent<SVGRectElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOriginRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startPitch: localPitch,
      startRoll: localRoll,
    };
    setDragging(true);
  };

  const handleAttitudePointerMove = (e: React.PointerEvent<SVGRectElement>) => {
    const origin = dragOriginRef.current;
    if (!origin) return;
    const dx = e.clientX - origin.clientX;
    const dy = e.clientY - origin.clientY;
    setLocalRoll(Math.round(clamp(origin.startRoll + dx * 0.35, -45, 45)));
    setLocalPitch(Math.round(clamp(origin.startPitch - dy * 0.25, -25, 25)));
  };

  const handleAttitudePointerUp = (e: React.PointerEvent<SVGRectElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragOriginRef.current = null;
    setDragging(false);
  };

  const pxPerPitchDeg = 4.2;
  const pxPerKt = 2.15;
  const pxPerFt = 0.088;
  const pxPerHdgDeg = 3.2;

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Avionics Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Plane className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            EFIS Attitude HUD // PFD-01
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-[#9499A6]">
          <span>HDG {String(Math.round(effHeading)).padStart(3, '0')}°</span>
          <span>IAS {Math.round(effSpeed)} KT</span>
          <span
            className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px]"
            style={
              turbActive
                ? {
                    borderColor: 'rgba(245, 158, 11, 0.5)',
                    backgroundColor: 'rgba(245, 158, 11, 0.12)',
                    color: '#F59E0B',
                  }
                : {
                    borderColor: 'rgba(34, 197, 94, 0.35)',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)',
                    color: '#22C55E',
                  }
            }
          >
            {turbActive ? 'TURB ACTIVE' : 'ATTITUDE NOM'}
          </span>
        </div>
      </div>

      {/* Precision SVG Avionics Display */}
      <div className="relative w-full bg-[#07090D] px-2 py-2.5 select-none">
        <svg
          viewBox="0 0 600 348"
          className="block h-auto w-full"
          role="img"
          aria-label="Artificial horizon avionics heads-up display"
        >
          <defs>
            <clipPath id={horizonClipId}>
              <rect x="112" y="56" width="376" height="258" rx="8" />
            </clipPath>
            <clipPath id={speedClipId}>
              <rect x="16" y="56" width="84" height="258" rx="6" />
            </clipPath>
            <clipPath id={altClipId}>
              <rect x="500" y="56" width="84" height="258" rx="6" />
            </clipPath>
            <clipPath id={hdgClipId}>
              <rect x="148" y="10" width="304" height="36" rx="5" />
            </clipPath>
          </defs>

          {/* Outer Cockpit Frame Background */}
          <rect x="0" y="0" width="600" height="348" fill="#07090D" />

          {/* Heading Compass Strip (Top) */}
          <rect
            x="148"
            y="10"
            width="304"
            height="36"
            rx="5"
            fill="#0C0F17"
            stroke="#1E2230"
            strokeWidth="1"
          />
          <g clipPath={`url(#${hdgClipId})`}>
            {headingTicks.map((deg) => {
              const x = 300 + (deg - effHeading) * pxPerHdgDeg;
              const isMajor = ((deg % 15) + 15) % 15 === 0;
              return (
                <g key={`hdg-${deg}`}>
                  <line
                    x1={x}
                    y1={46}
                    x2={x}
                    y2={isMajor ? 34 : 39}
                    stroke={isMajor ? '#9499A6' : '#4E5463'}
                    strokeWidth={isMajor ? 1.2 : 1}
                  />
                  {isMajor && (
                    <text
                      x={x}
                      y={24}
                      textAnchor="middle"
                      fill="#9499A6"
                      fontSize="9.5"
                      fontFamily='"JetBrains Mono", monospace'
                    >
                      {formatCompassTick(deg)}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
          {/* Active Heading Readout Pill */}
          <rect
            x="274"
            y="11"
            width="52"
            height="22"
            rx="3"
            fill="#161922"
            stroke={accentColor}
            strokeWidth="1.2"
          />
          <text
            x="300"
            y="25.5"
            textAnchor="middle"
            fill="#ECEEF2"
            fontSize="11"
            fontWeight="600"
            fontFamily='"JetBrains Mono", monospace'
          >
            {String(Math.round(effHeading)).padStart(3, '0')}°
          </text>
          <polygon points="300,37 295,45 305,45" fill={accentColor} />

          {/* Central Artificial Horizon Window */}
          <rect
            x="112"
            y="56"
            width="376"
            height="258"
            rx="8"
            fill="#0A0D14"
            stroke="#2A2F40"
            strokeWidth="1.2"
          />

          <g clipPath={`url(#${horizonClipId})`}>
            {/* Rotating + Translating Pitch Ladder & Artificial Horizon */}
            <g transform={`translate(300, 185) rotate(${-effRoll}) translate(0, ${effPitch * pxPerPitchDeg})`}>
              {/* Sky Half-Plane */}
              <rect x="-460" y="-460" width="920" height="460" fill="#0B1322" />
              {/* Ground Half-Plane */}
              <rect x="-460" y="0" width="920" height="460" fill="#121011" />
              {/* Subtle ground grid lines */}
              <line x1="-220" y1="0" x2="220" y2="0" stroke="#ECEEF2" strokeWidth="1.6" />

              {/* Pitch Ladder Rungs */}
              {PITCH_RUNGS.map((deg) => {
                const y = -deg * pxPerPitchDeg;
                const isMajor = Math.abs(deg) % 10 === 0;
                const innerGap = 24;
                const outerEdge = isMajor ? 66 : 42;
                const hookDir = deg > 0 ? 6 : -6;
                const color = deg > 0 ? '#93C5FD' : '#F59E0B';
                const dash = deg < 0 ? '5 3' : undefined;

                return (
                  <g key={`pitch-${deg}`}>
                    <line
                      x1={-outerEdge}
                      y1={y}
                      x2={-innerGap}
                      y2={y}
                      stroke={color}
                      strokeWidth={isMajor ? 1.35 : 1}
                      strokeDasharray={dash}
                    />
                    <line
                      x1={innerGap}
                      y1={y}
                      x2={outerEdge}
                      y2={y}
                      stroke={color}
                      strokeWidth={isMajor ? 1.35 : 1}
                      strokeDasharray={dash}
                    />
                    {isMajor && (
                      <>
                        <line
                          x1={-outerEdge}
                          y1={y}
                          x2={-outerEdge}
                          y2={y + hookDir}
                          stroke={color}
                          strokeWidth="1.35"
                        />
                        <line
                          x1={outerEdge}
                          y1={y}
                          x2={outerEdge}
                          y2={y + hookDir}
                          stroke={color}
                          strokeWidth="1.35"
                        />
                        <text
                          x={-outerEdge - 7}
                          y={y + 3}
                          textAnchor="end"
                          fill={color}
                          fontSize="9.5"
                          fontFamily='"JetBrains Mono", monospace'
                        >
                          {Math.abs(deg)}
                        </text>
                        <text
                          x={outerEdge + 7}
                          y={y + 3}
                          textAnchor="start"
                          fill={color}
                          fontSize="9.5"
                          fontFamily='"JetBrains Mono", monospace'
                        >
                          {Math.abs(deg)}
                        </text>
                      </>
                    )}
                  </g>
                );
              })}
            </g>

            {/* Bank Angle Roll Scale Arc */}
            <path
              d="M 218 103 A 116 116 0 0 1 382 103"
              fill="none"
              stroke="rgba(148, 153, 166, 0.4)"
              strokeWidth="1"
            />
            {BANK_MARKS.map((deg) => {
              const rad = ((deg - 90) * Math.PI) / 180;
              const rIn = 116;
              const rOut = deg === 0 || Math.abs(deg) === 30 || Math.abs(deg) === 45 ? 124 : 121;
              return (
                <line
                  key={`bank-${deg}`}
                  x1={300 + Math.cos(rad) * rIn}
                  y1={185 + Math.sin(rad) * rIn}
                  x2={300 + Math.cos(rad) * rOut}
                  y2={185 + Math.sin(rad) * rOut}
                  stroke={deg === 0 ? '#ECEEF2' : '#9499A6'}
                  strokeWidth={deg === 0 ? 1.5 : 1}
                />
              );
            })}

            {/* Fixed Top Lubber Triangle */}
            <polygon points="300,67 295,58 305,58" fill="#ECEEF2" />

            {/* Rotating Bank Pointer */}
            <g transform={`rotate(${-effRoll}, 300, 185)`}>
              <polygon points="300,72 295,81 305,81" fill={accentColor} />
              <rect
                x={295 + clamp(effRoll * 0.14, -6, 6)}
                y="83"
                width="10"
                height="3.5"
                rx="1"
                fill="#ECEEF2"
              />
            </g>

            {/* Flight Path Vector (FPV) Marker */}
            <g
              transform={`translate(${300 + effRoll * 0.45}, ${185 - effPitch * 0.6})`}
              opacity="0.88"
            >
              <circle cx="0" cy="0" r="6" fill="none" stroke="#22C55E" strokeWidth="1.4" />
              <line x1="-14" y1="0" x2="-6" y2="0" stroke="#22C55E" strokeWidth="1.4" />
              <line x1="6" y1="0" x2="14" y2="0" stroke="#22C55E" strokeWidth="1.4" />
              <line x1="0" y1="-11" x2="0" y2="-6" stroke="#22C55E" strokeWidth="1.4" />
            </g>

            {/* Fixed Aircraft Bore-Sight / Waterline Reticle */}
            <path
              d="M 256 185 H 284 L 293 193 L 300 185 L 307 193 L 316 185 H 344"
              fill="none"
              stroke="#ECEEF2"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="300" cy="185" r="2.2" fill={accentColor} />

            {/* Corner Attitude Telemetry Tags */}
            <text
              x="124"
              y="74"
              fill="#9499A6"
              fontSize="9.5"
              fontFamily='"JetBrains Mono", monospace'
            >
              PITCH {effPitch >= 0 ? `+${effPitch.toFixed(1)}` : effPitch.toFixed(1)}°
            </text>
            <text
              x="476"
              y="74"
              textAnchor="end"
              fill="#9499A6"
              fontSize="9.5"
              fontFamily='"JetBrains Mono", monospace'
            >
              ROLL {effRoll >= 0 ? `+${effRoll.toFixed(1)}` : effRoll.toFixed(1)}°
            </text>
            <text
              x="300"
              y="303"
              textAnchor="middle"
              fill="#636875"
              fontSize="9"
              fontFamily='"JetBrains Mono", monospace'
            >
              DRAG ARTIFICIAL HORIZON TO STEER PITCH / BANK
            </text>

            {/* Interactive Drag Hit Area */}
            <rect
              x="112"
              y="56"
              width="376"
              height="258"
              fill="transparent"
              style={{ cursor: dragging ? 'grabbing' : 'grab', touchAction: 'none' }}
              onPointerDown={handleAttitudePointerDown}
              onPointerMove={handleAttitudePointerMove}
              onPointerUp={handleAttitudePointerUp}
              onPointerCancel={handleAttitudePointerUp}
            />
          </g>

          {/* Left Sliding Airspeed Tape */}
          <rect
            x="16"
            y="56"
            width="84"
            height="258"
            rx="6"
            fill="#0C0F17"
            stroke="#1E2230"
            strokeWidth="1"
          />
          <text
            x="58"
            y="71"
            textAnchor="middle"
            fill="#636875"
            fontSize="9"
            fontFamily='"JetBrains Mono", monospace'
          >
            IAS KTS
          </text>
          <g clipPath={`url(#${speedClipId})`}>
            {speedTicks.map((spd) => {
              const y = 185 - (spd - effSpeed) * pxPerKt;
              const isMajor = spd % 20 === 0;
              return (
                <g key={`spd-${spd}`}>
                  <line
                    x1={isMajor ? 82 : 89}
                    y1={y}
                    x2={100}
                    y2={y}
                    stroke={isMajor ? '#9499A6' : '#4E5463'}
                    strokeWidth={isMajor ? 1.2 : 1}
                  />
                  {isMajor && (
                    <text
                      x="76"
                      y={y + 3.5}
                      textAnchor="end"
                      fill="#9499A6"
                      fontSize="10"
                      fontFamily='"JetBrains Mono", monospace'
                    >
                      {spd}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
          {/* Airspeed Readout Box */}
          <path
            d="M 20 172 H 84 L 96 185 L 84 198 H 20 Z"
            fill="#161922"
            stroke={accentColor}
            strokeWidth="1.4"
          />
          <text
            x="53"
            y="189"
            textAnchor="middle"
            fill="#ECEEF2"
            fontSize="12.5"
            fontWeight="700"
            fontFamily='"JetBrains Mono", monospace'
          >
            {Math.round(effSpeed)}
          </text>
          <text
            x="58"
            y="305"
            textAnchor="middle"
            fill="#636875"
            fontSize="9"
            fontFamily='"JetBrains Mono", monospace'
          >
            M {(effSpeed / 661.5).toFixed(2)}
          </text>

          {/* Right Sliding Altitude Tape */}
          <rect
            x="500"
            y="56"
            width="84"
            height="258"
            rx="6"
            fill="#0C0F17"
            stroke="#1E2230"
            strokeWidth="1"
          />
          <text
            x="542"
            y="71"
            textAnchor="middle"
            fill="#636875"
            fontSize="9"
            fontFamily='"JetBrains Mono", monospace'
          >
            ALT FT
          </text>
          <g clipPath={`url(#${altClipId})`}>
            {altTicks.map((alt) => {
              const y = 185 - (alt - effAlt) * pxPerFt;
              const isMajor = alt % 400 === 0;
              return (
                <g key={`alt-${alt}`}>
                  <line
                    x1={500}
                    y1={y}
                    x2={isMajor ? 518 : 511}
                    y2={y}
                    stroke={isMajor ? '#9499A6' : '#4E5463'}
                    strokeWidth={isMajor ? 1.2 : 1}
                  />
                  {isMajor && (
                    <text
                      x="523"
                      y={y + 3.5}
                      textAnchor="start"
                      fill="#9499A6"
                      fontSize="9.5"
                      fontFamily='"JetBrains Mono", monospace'
                    >
                      {alt}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
          {/* Altitude Readout Box */}
          <path
            d="M 580 172 H 516 L 504 185 L 516 198 H 580 Z"
            fill="#161922"
            stroke={accentColor}
            strokeWidth="1.4"
          />
          <text
            x="547"
            y="189"
            textAnchor="middle"
            fill="#ECEEF2"
            fontSize="11.5"
            fontWeight="700"
            fontFamily='"JetBrains Mono", monospace'
          >
            {Math.round(effAlt)}
          </text>
          <text
            x="542"
            y="305"
            textAnchor="middle"
            fill={vsiFpm >= 0 ? '#22C55E' : '#F59E0B'}
            fontSize="9"
            fontFamily='"JetBrains Mono", monospace'
          >
            VS {vsiFpm >= 0 ? `+${vsiFpm}` : vsiFpm}
          </text>
        </svg>
      </div>

      {/* Bottom Interactive Pitch, Roll & Turbulence Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 font-mono text-[11px] text-[#9499A6]">
            <span>PITCH</span>
            <input
              type="range"
              min={-25}
              max={25}
              step={1}
              value={localPitch}
              onChange={(e) => setLocalPitch(Number(e.target.value))}
              className="studio-range w-20"
              aria-label="Pitch angle degrees"
            />
            <span className="w-9 tabular-nums text-[#ECEEF2]">{localPitch}°</span>
          </label>

          <label className="flex items-center gap-2 font-mono text-[11px] text-[#9499A6]">
            <Compass className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
            <span>ROLL</span>
            <input
              type="range"
              min={-45}
              max={45}
              step={1}
              value={localRoll}
              onChange={(e) => setLocalRoll(Number(e.target.value))}
              className="studio-range w-20"
              aria-label="Roll angle degrees"
            />
            <span className="w-9 tabular-nums text-[#ECEEF2]">{localRoll}°</span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setLocalPitch(0);
              setLocalRoll(0);
            }}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#3A4258] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
            <span>Level</span>
          </button>

          <button
            type="button"
            onClick={() => setTurbActive((v) => !v)}
            aria-pressed={turbActive}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[11px] transition-colors cursor-pointer"
            style={
              turbActive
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
            <Wind className="h-3 w-3" strokeWidth={1.5} />
            <span>Turbulence Demo</span>
          </button>
        </div>
      </div>
    </div>
  );
};
