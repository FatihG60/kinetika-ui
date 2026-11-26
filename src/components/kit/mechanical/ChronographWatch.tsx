import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Flag, Pause, Play, RotateCcw } from 'lucide-react';

export interface ChronographWatchProps {
  /** Automatically starts the chronograph seconds sweep on mount */
  autoStart?: boolean;
  /** Exposes the skeletonized mechanical gear train and balance wheel */
  showSkeleton?: boolean;
  /** Smooth 60 FPS high-beat sweep vs stepped 5 Hz mechanical ticks */
  smoothSweep?: boolean;
  /** Primary highlight color for chronograph hands and active controls */
  accentColor?: string;
  /** Incrementing key that resets elapsed chronograph time and laps */
  replayKey?: number;
  /** Optional utility classes applied to the outer horology container */
  className?: string;
}

interface LapRecord {
  id: number;
  splitMs: number;
  cumulativeMs: number;
}

function buildGearPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  teeth: number
): string {
  const step = (Math.PI * 2) / teeth;
  const parts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.66;
    const a4 = a0 + step * 0.78;

    const p0x = cx + Math.cos(a0) * innerR;
    const p0y = cy + Math.sin(a0) * innerR;
    const p1x = cx + Math.cos(a1) * innerR;
    const p1y = cy + Math.sin(a1) * innerR;
    const p2x = cx + Math.cos(a2) * outerR;
    const p2y = cy + Math.sin(a2) * outerR;
    const p3x = cx + Math.cos(a3) * outerR;
    const p3y = cy + Math.sin(a3) * outerR;
    const p4x = cx + Math.cos(a4) * innerR;
    const p4y = cy + Math.sin(a4) * innerR;

    parts.push(
      i === 0 ? `M ${p0x.toFixed(2)} ${p0y.toFixed(2)}` : `L ${p0x.toFixed(2)} ${p0y.toFixed(2)}`,
      `L ${p1x.toFixed(2)} ${p1y.toFixed(2)}`,
      `L ${p2x.toFixed(2)} ${p2y.toFixed(2)}`,
      `L ${p3x.toFixed(2)} ${p3y.toFixed(2)}`,
      `L ${p4x.toFixed(2)} ${p4y.toFixed(2)}`
    );
  }
  parts.push('Z');
  return parts.join(' ');
}

function formatChronoMs(ms: number): string {
  const safe = Math.max(0, Math.floor(ms));
  const mins = Math.floor(safe / 60000);
  const secs = Math.floor((safe % 60000) / 1000);
  const centis = Math.floor((safe % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

const TACHY_MARKS: { deg: number; label: string }[] = [
  { deg: 0, label: '60' },
  { deg: 36, label: '500' },
  { deg: 60, label: '360' },
  { deg: 90, label: '240' },
  { deg: 120, label: '180' },
  { deg: 150, label: '140' },
  { deg: 180, label: '120' },
  { deg: 215, label: '100' },
  { deg: 255, label: '85' },
  { deg: 300, label: '72' },
];

export const ChronographWatch: React.FC<ChronographWatchProps> = ({
  autoStart = true,
  showSkeleton = true,
  smoothSweep = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');

  const [running, setRunning] = useState<boolean>(autoStart);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [laps, setLaps] = useState<LapRecord[]>([]);
  const [pusherTopPressed, setPusherTopPressed] = useState<boolean>(false);
  const [pusherBotPressed, setPusherBotPressed] = useState<boolean>(false);

  const elapsedRef = useRef<number>(0);
  const runningRef = useRef<boolean>(running);
  const pusherTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    runningRef.current = running;
  }, [running]);

  useEffect(() => {
    setRunning(autoStart);
  }, [autoStart]);

  useEffect(() => {
    return () => {
      if (pusherTimeoutRef.current !== null) {
        window.clearTimeout(pusherTimeoutRef.current);
      }
    };
  }, []);

  const prevReplayRef = useRef<number>(replayKey);
  useEffect(() => {
    if (replayKey !== prevReplayRef.current) {
      prevReplayRef.current = replayKey;
      elapsedRef.current = 0;
      setElapsedMs(0);
      setLaps([]);
      setRunning(autoStart);
    }
  }, [replayKey, autoStart]);

  useEffect(() => {
    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const loop = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(loop);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (runningRef.current) {
        elapsedRef.current += dt * 1000;
        const reduced = Boolean(reducedMotionMq?.matches);
        if (reduced) {
          setElapsedMs(Math.floor(elapsedRef.current / 1000) * 1000);
        } else {
          setElapsedMs(elapsedRef.current);
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const triggerPusherAnim = useCallback((which: 'top' | 'bot') => {
    if (pusherTimeoutRef.current !== null) {
      window.clearTimeout(pusherTimeoutRef.current);
    }
    if (which === 'top') {
      setPusherTopPressed(true);
      pusherTimeoutRef.current = window.setTimeout(() => setPusherTopPressed(false), 150);
    } else {
      setPusherBotPressed(true);
      pusherTimeoutRef.current = window.setTimeout(() => setPusherBotPressed(false), 150);
    }
  }, []);

  const handleStartStop = useCallback(() => {
    triggerPusherAnim('top');
    setRunning((prev) => !prev);
  }, [triggerPusherAnim]);

  const handleLapOrReset = useCallback(() => {
    triggerPusherAnim('bot');
    if (runningRef.current) {
      const current = elapsedRef.current;
      setLaps((prev) => {
        const lastCum = prev.length > 0 ? prev[0].cumulativeMs : 0;
        const split = Math.max(0, current - lastCum);
        return [
          { id: prev.length + 1, splitMs: split, cumulativeMs: current },
          ...prev.slice(0, 7),
        ];
      });
    } else {
      elapsedRef.current = 0;
      setElapsedMs(0);
      setLaps([]);
    }
  }, [triggerPusherAnim]);

  // Angles derived from elapsedMs
  const displaySeconds = smoothSweep
    ? elapsedMs / 1000
    : Math.floor((elapsedMs / 1000) * 5) / 5;
  const chronoSecondDeg = (displaySeconds % 60) * 6;
  const minuteSubDeg = ((elapsedMs / 60000) % 30) * 12;
  const hourSubDeg = ((elapsedMs / 3600000) % 12) * 30;

  // Exposed mechanical gear angles
  const barrelDeg = (elapsedMs / 1000) * 6;
  const centerGearDeg = (elapsedMs / 1000) * 18;
  const fourthGearDeg = -(elapsedMs / 1000) * 36;
  const balanceSwingDeg = running ? Math.sin((elapsedMs / 1000) * Math.PI * 8) * 125 : 0;

  // Static gear paths (computed deterministically)
  const barrelGearPath = React.useMemo(() => buildGearPath(112, 112, 34, 29, 28), []);
  const centerGearPath = React.useMemo(() => buildGearPath(160, 160, 26, 21, 20), []);
  const fourthGearPath = React.useMemo(() => buildGearPath(112, 206, 24, 19, 18), []);

  const caseGradId = `chrono-case-${uid}`;
  const plateGradId = `chrono-plate-${uid}`;

  return (
    <div
      className={`w-full max-w-[660px] mx-auto rounded-xl border border-[#2A2F40] bg-[#0F1117] shadow-2xl overflow-hidden select-none ${className}`}
    >
      {/* Top Horology Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#131620] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: running ? accentColor : '#636875',
              boxShadow: running ? `0 0 8px ${accentColor}` : 'none',
            }}
          />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[#ECEEF2] uppercase">
            Caliber K-707 // Skeleton Chronograph
          </span>
        </div>

        <span className="font-mono text-[10.5px] text-[#9499A6]">
          {smoothSweep ? '28,800 VPH SWEEP' : '5 HZ MECHANICAL STEP'}
        </span>
      </div>

      {/* Responsive Split: SVG Skeleton Watch Case + Lap Telemetry Rail */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_240px] items-center gap-4 bg-[#0A0B0E] p-4 sm:p-5">
        {/* Skeleton Watch Case SVG */}
        <div className="flex items-center justify-center">
          <svg
            viewBox="0 0 320 320"
            className="w-full max-w-[290px] h-auto overflow-visible"
            role="img"
            aria-label="Skeleton mechanical chronograph watch"
          >
            <defs>
              <radialGradient id={caseGradId} cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#353B4E" />
                <stop offset="65%" stopColor="#1B1F2C" />
                <stop offset="100%" stopColor="#0E1017" />
              </radialGradient>
              <linearGradient id={plateGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1B202E" />
                <stop offset="50%" stopColor="#12151F" />
                <stop offset="100%" stopColor="#191E2B" />
              </linearGradient>
            </defs>

            {/* Top & Bottom Watch Lugs */}
            <path
              d="M 106 38 L 118 12 L 138 12 L 136 32 M 214 38 L 202 12 L 182 12 L 184 32"
              fill="#191D29"
              stroke="#2E3548"
              strokeWidth="1.5"
            />
            <path
              d="M 106 282 L 118 308 L 138 308 L 136 288 M 214 282 L 202 308 L 182 308 L 184 288"
              fill="#191D29"
              stroke="#2E3548"
              strokeWidth="1.5"
            />

            {/* Clickable 2 o'clock Pusher (Start / Stop) */}
            <g
              onClick={handleStartStop}
              className="cursor-pointer"
              role="button"
              aria-label={running ? 'Stop chronograph' : 'Start chronograph'}
              transform={pusherTopPressed ? 'translate(-4, 2.3)' : 'translate(0, 0)'}
              style={{ transition: 'transform 90ms ease-out' }}
            >
              <g transform="rotate(-30, 160, 160)">
                <rect x="284" y="151" width="14" height="18" rx="2" fill="#2A3042" stroke="#454D66" strokeWidth="1.2" />
                <rect x="296" y="147" width="8" height="26" rx="2" fill="#464E66" stroke="#687290" strokeWidth="1" />
              </g>
            </g>

            {/* Clickable 4 o'clock Pusher (Lap / Reset) */}
            <g
              onClick={handleLapOrReset}
              className="cursor-pointer"
              role="button"
              aria-label={running ? 'Record lap split' : 'Reset chronograph'}
              transform={pusherBotPressed ? 'translate(-4, -2.3)' : 'translate(0, 0)'}
              style={{ transition: 'transform 90ms ease-out' }}
            >
              <g transform="rotate(30, 160, 160)">
                <rect x="284" y="151" width="14" height="18" rx="2" fill="#2A3042" stroke="#454D66" strokeWidth="1.2" />
                <rect x="296" y="147" width="8" height="26" rx="2" fill="#464E66" stroke="#687290" strokeWidth="1" />
              </g>
            </g>

            {/* 3 o'clock Fluted Crown */}
            <rect x="287" y="146" width="14" height="28" rx="3" fill="#2A3042" stroke="#4D5670" strokeWidth="1.2" />
            {[150, 154, 158, 162, 166, 170].map((cy) => (
              <line key={cy} x1="289" y1={cy} x2="299" y2={cy} stroke="#626C8A" strokeWidth="1" />
            ))}

            {/* Outer Tachymeter Bezel */}
            <circle cx="160" cy="160" r="132" fill={`url(#${caseGradId})`} stroke="#3B435A" strokeWidth="2" />
            <circle cx="160" cy="160" r="115" fill="#0B0D13" stroke="#262C3D" strokeWidth="1.5" />

            {/* Tachymeter Bezel Labels */}
            {TACHY_MARKS.map((mark) => {
              const rad = ((mark.deg - 90) * Math.PI) / 180;
              return (
                <text
                  key={`tachy-${mark.label}`}
                  x={160 + Math.cos(rad) * 123.5}
                  y={160 + Math.sin(rad) * 123.5}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#9499A6"
                  fontSize="7"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                >
                  {mark.label}
                </text>
              );
            })}

            {/* Exposed Skeletonized Gear Train */}
            {showSkeleton ? (
              <g>
                {/* Openworked Mainplate Bridges */}
                <circle cx="160" cy="160" r="110" fill="#080A0F" />
                <path
                  d="M 70 112 Q 140 80, 215 112 L 222 140 Q 155 120, 74 142 Z"
                  fill={`url(#${plateGradId})`}
                  stroke="#2B3246"
                  strokeWidth="1"
                />

                {/* Mainspring Barrel Gear (Top-Left) */}
                <g style={{ transform: `rotate(${barrelDeg}deg)`, transformOrigin: '112px 112px' }}>
                  <path d={barrelGearPath} fill="#252B3C" stroke="#47506A" strokeWidth="0.9" />
                  <circle cx="112" cy="112" r="22" fill="#171B26" stroke="#363E54" strokeWidth="1" />
                  {[0, 90, 180, 270].map((a) => {
                    const rad = (a * Math.PI) / 180;
                    return (
                      <line
                        key={`bs-${a}`}
                        x1={112 + Math.cos(rad) * 6}
                        y1={112 + Math.sin(rad) * 6}
                        x2={112 + Math.cos(rad) * 20}
                        y2={112 + Math.sin(rad) * 20}
                        stroke="#3B435B"
                        strokeWidth="2.5"
                      />
                    );
                  })}
                  <circle cx="112" cy="112" r="3.2" fill="#E11D48" stroke="#D4AF37" strokeWidth="1" />
                </g>

                {/* Center Wheel (Behind Sub-dials & Hands) */}
                <g style={{ transform: `rotate(${centerGearDeg}deg)`, transformOrigin: '160px 160px' }}>
                  <path d={centerGearPath} fill="#2C3347" stroke="#505A78" strokeWidth="0.8" />
                  <circle cx="160" cy="160" r="15" fill="#0B0D13" stroke="#3B435B" strokeWidth="1" />
                </g>

                {/* Fourth Wheel + Oscillating Balance Wheel (Bottom-Left) */}
                <g style={{ transform: `rotate(${fourthGearDeg}deg)`, transformOrigin: '112px 206px' }}>
                  <path d={fourthGearPath} fill="#232838" stroke="#424B64" strokeWidth="0.8" />
                </g>
                <g style={{ transform: `rotate(${balanceSwingDeg}deg)`, transformOrigin: '112px 206px' }}>
                  <circle cx="112" cy="206" r="18" fill="none" stroke="#B48A3E" strokeWidth="2.2" />
                  <line x1="94" y1="206" x2="130" y2="206" stroke="#B48A3E" strokeWidth="1.6" />
                  <line x1="112" y1="188" x2="112" y2="224" stroke="#B48A3E" strokeWidth="1.6" />
                  <circle cx="112" cy="206" r="7" fill="none" stroke="#D4AF37" strokeWidth="0.8" strokeDasharray="2 1.5" />
                </g>
                <circle cx="112" cy="206" r="3.4" fill="#E11D48" stroke="#D4AF37" strokeWidth="1" />

                {/* Upper Escapement Ruby Chaton */}
                <circle cx="160" cy="96" r="3" fill="#E11D48" stroke="#9CA3AF" strokeWidth="1" />
              </g>
            ) : (
              <circle cx="160" cy="160" r="110" fill="#0D1018" />
            )}

            {/* Outer Chapter Ring (60 Major + 1/5th Second Ticks) */}
            <circle cx="160" cy="160" r="108" fill="none" stroke="#1E2332" strokeWidth="1" />
            {Array.from({ length: 60 }, (_, i) => {
              const deg = i * 6;
              const rad = ((deg - 90) * Math.PI) / 180;
              const isFive = i % 5 === 0;
              const r1 = 108;
              const r2 = isFive ? 97 : 102;
              return (
                <line
                  key={`sec-tick-${i}`}
                  x1={160 + Math.cos(rad) * r1}
                  y1={160 + Math.sin(rad) * r1}
                  x2={160 + Math.cos(rad) * r2}
                  y2={160 + Math.sin(rad) * r2}
                  stroke={isFive ? '#ECEEF2' : '#636875'}
                  strokeWidth={isFive ? 1.8 : 0.9}
                  strokeLinecap="round"
                />
              );
            })}

            {/* 30-Minute Sub-Dial (3 O'Clock) */}
            <g>
              <circle cx="212" cy="160" r="30" fill="#0B0D13" fillOpacity="0.92" stroke="#2D3448" strokeWidth="1.3" />
              {[0, 5, 10, 15, 20, 25].map((m) => {
                const rad = ((m * 12 - 90) * Math.PI) / 180;
                return (
                  <g key={`m30-${m}`}>
                    <line
                      x1={212 + Math.cos(rad) * 28}
                      y1={160 + Math.sin(rad) * 28}
                      x2={212 + Math.cos(rad) * 23}
                      y2={160 + Math.sin(rad) * 23}
                      stroke="#9499A6"
                      strokeWidth="1.2"
                    />
                    {m % 10 === 0 && (
                      <text
                        x={212 + Math.cos(rad) * 16}
                        y={160 + Math.sin(rad) * 16}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#ECEEF2"
                        fontSize="6.5"
                        fontFamily="var(--font-mono)"
                      >
                        {m === 0 ? '30' : m}
                      </text>
                    )}
                  </g>
                );
              })}
              <text x="212" y="175" textAnchor="middle" fill="#636875" fontSize="5.5" fontFamily="var(--font-mono)">
                MIN
              </text>
              <g style={{ transform: `rotate(${minuteSubDeg}deg)`, transformOrigin: '212px 160px' }}>
                <line x1="212" y1="165" x2="212" y2="136" stroke={accentColor} strokeWidth="1.8" strokeLinecap="round" />
                <circle cx="212" cy="160" r="2.6" fill="#ECEEF2" />
              </g>
            </g>

            {/* 12-Hour Sub-Dial (6 O'Clock) */}
            <g>
              <circle cx="160" cy="212" r="30" fill="#0B0D13" fillOpacity="0.92" stroke="#2D3448" strokeWidth="1.3" />
              {[0, 3, 6, 9].map((h) => {
                const rad = ((h * 30 - 90) * Math.PI) / 180;
                return (
                  <g key={`h12-${h}`}>
                    <line
                      x1={160 + Math.cos(rad) * 28}
                      y1={212 + Math.sin(rad) * 28}
                      x2={160 + Math.cos(rad) * 23}
                      y2={212 + Math.sin(rad) * 23}
                      stroke="#9499A6"
                      strokeWidth="1.2"
                    />
                    <text
                      x={160 + Math.cos(rad) * 16}
                      y={212 + Math.sin(rad) * 16}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#ECEEF2"
                      fontSize="6.5"
                      fontFamily="var(--font-mono)"
                    >
                      {h === 0 ? '12' : h}
                    </text>
                  </g>
                );
              })}
              <text x="160" y="227" textAnchor="middle" fill="#636875" fontSize="5.5" fontFamily="var(--font-mono)">
                HRS
              </text>
              <g style={{ transform: `rotate(${hourSubDeg}deg)`, transformOrigin: '160px 212px' }}>
                <line x1="160" y1="217" x2="160" y2="188" stroke="#ECEEF2" strokeWidth="1.8" strokeLinecap="round" />
                <circle cx="160" cy="212" r="2.6" fill="#ECEEF2" />
              </g>
            </g>

            {/* Brand Dial Signature */}
            <text
              x="160"
              y="124"
              textAnchor="middle"
              fill="#ECEEF2"
              fontSize="7.5"
              fontWeight="700"
              letterSpacing="1.6"
              fontFamily="var(--font-mono)"
            >
              KINETIKA
            </text>

            {/* Central Sweeping Chronograph Second Hand */}
            <g style={{ transform: `rotate(${chronoSecondDeg}deg)`, transformOrigin: '160px 160px' }}>
              <line x1="160" y1="184" x2="160" y2="54" stroke={accentColor} strokeWidth="2.2" strokeLinecap="round" />
              <polygon points="160,50 157,62 163,62" fill={accentColor} />
              <circle cx="160" cy="180" r="3.6" fill="#161922" stroke={accentColor} strokeWidth="1.5" />
            </g>

            {/* Center Pinion Cap */}
            <circle cx="160" cy="160" r="5" fill="#ECEEF2" stroke="#161922" strokeWidth="1.5" />
          </svg>
        </div>

        {/* Right Side: Digital Chronometer Readout, Pushers & Lap Split List */}
        <div className="flex flex-col gap-3 rounded-lg border border-[#1E2230] bg-[#0F1117] p-3.5 h-full justify-between">
          <div>
            <div className="font-mono text-[10px] text-[#636875] uppercase tracking-wider">
              Elapsed Chronometry
            </div>
            <div className="mt-1 rounded border border-[#1E2230] bg-[#0A0B0E] px-3 py-2 font-mono text-[22px] font-bold tracking-tight tabular-nums text-[#ECEEF2]">
              {formatChronoMs(elapsedMs)}
            </div>

            {/* Pusher Controls */}
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={handleStartStop}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded px-2.5 font-mono text-[11px] font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
                style={{ backgroundColor: running ? '#DC2626' : accentColor }}
              >
                {running ? (
                  <>
                    <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Start</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleLapOrReset}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[11px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#1E2230] cursor-pointer"
              >
                {running ? (
                  <>
                    <Flag className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.75} />
                    <span>Lap</span>
                  </>
                ) : (
                  <>
                    <RotateCcw className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.75} />
                    <span>Reset</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Lap Split Log */}
          <div className="flex flex-1 flex-col">
            <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-[#636875]">
              <span>LAP SPLITS</span>
              <span>{laps.length}/8</span>
            </div>
            <div className="h-[138px] overflow-y-auto rounded border border-[#1E2230] bg-[#0A0B0E] p-1.5 space-y-1">
              {laps.length === 0 ? (
                <div className="flex h-full items-center justify-center text-center font-mono text-[10.5px] text-[#636875] px-2">
                  Click 4h pusher or Lap while running to log splits
                </div>
              ) : (
                laps.map((lap) => (
                  <div
                    key={lap.id}
                    className="flex items-center justify-between rounded bg-[#131620] px-2 py-1 font-mono text-[10.5px] tabular-nums"
                  >
                    <span className="text-[#636875]">L{String(lap.id).padStart(2, '0')}</span>
                    <span className="text-[#ECEEF2] font-medium">
                      +{formatChronoMs(lap.splitMs)}
                    </span>
                    <span className="text-[#9499A6]">{formatChronoMs(lap.cumulativeMs)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
