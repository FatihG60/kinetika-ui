import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Clock, Hash, Pause, Play, Plus, RotateCcw, Timer } from 'lucide-react';

export type NixieMode = 'clock' | 'countdown' | 'tally';
export type NixieTone = 'amber' | 'ochre' | 'cobalt';

export interface NixieTubeClockProps {
  /** Operating mode: real-time wall clock, 5-minute countdown, or mechanical cycle tally */
  mode?: NixieMode;
  /** Warm cathode glow intensity multiplier */
  glowIntensity?: number;
  /** Shows internal hexagonal anode mesh and unlit cathode stack depth */
  showMesh?: boolean;
  /** Gas discharge phosphor tone */
  tubeTone?: NixieTone;
  /** Incrementing key that resets countdown or tally counters */
  replayKey?: number;
  /** Optional utility classes applied to the outer deck container */
  className?: string;
}

const DIGIT_PATHS: Record<string, string> = {
  '0': 'M 32 16 C 43 16, 48 25, 48 45 C 48 65, 43 74, 32 74 C 21 74, 16 65, 16 45 C 16 25, 21 16, 32 16 Z',
  '1': 'M 26 24 L 34 16 L 34 74 M 24 74 L 44 74',
  '2': 'M 19 28 C 19 18, 25 16, 32 16 C 41 16, 46 21, 46 29 C 46 39, 35 47, 18 74 L 47 74',
  '3': 'M 19 22 C 23 17, 28 16, 33 16 C 41 16, 46 20, 46 28 C 46 36, 40 42, 30 43 C 41 44, 47 50, 47 60 C 47 69, 41 74, 32 74 C 25 74, 20 71, 17 66',
  '4': 'M 40 74 L 40 16 L 16 54 L 48 54',
  '5': 'M 45 16 L 21 16 L 19 42 C 23 39, 28 38, 33 38 C 42 38, 47 45, 47 56 C 47 67, 41 74, 31 74 C 24 74, 19 71, 17 66',
  '6': 'M 42 19 C 39 17, 36 16, 32 16 C 21 16, 16 28, 16 48 C 16 66, 22 74, 32 74 C 42 74, 47 66, 47 55 C 47 45, 41 38, 32 38 C 24 38, 19 43, 17 50',
  '7': 'M 17 16 L 47 16 L 26 74',
  '8': 'M 32 43 C 23 43, 18 37, 18 29 C 18 21, 23 16, 32 16 C 41 16, 46 21, 46 29 C 46 37, 41 43, 32 43 Z M 32 43 C 21 43, 16 50, 16 59 C 16 68, 22 74, 32 74 C 42 74, 48 68, 48 59 C 48 50, 43 43, 32 43 Z',
  '9': 'M 22 71 C 25 73, 28 74, 32 74 C 43 74, 48 62, 48 42 C 48 24, 42 16, 32 16 C 22 16, 17 24, 17 35 C 17 45, 23 52, 32 52 C 40 52, 45 47, 47 40',
};

const STACK_DIGITS = ['0', '3', '8', '5', '2', '7'];

const TONE_PALETTE: Record<
  NixieTone,
  { core: string; mid: string; halo: string; ambient: string; label: string }
> = {
  amber: {
    core: '#FFE2B8',
    mid: '#FF7A1A',
    halo: '#E84A0C',
    ambient: 'rgba(255, 118, 24, 0.28)',
    label: 'IN-18 Neon Amber',
  },
  ochre: {
    core: '#FFF0C2',
    mid: '#F59E0B',
    halo: '#D97706',
    ambient: 'rgba(245, 158, 11, 0.25)',
    label: 'Z568M Warm Ochre',
  },
  cobalt: {
    core: '#E0F2FE',
    mid: '#3B82F6',
    halo: '#1D4ED8',
    ambient: 'rgba(59, 130, 246, 0.26)',
    label: 'Argon Cobalt',
  },
};

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function getClockDigits(date: Date): string[] {
  const h = pad2(date.getHours());
  const m = pad2(date.getMinutes());
  const s = pad2(date.getSeconds());
  return [h[0], h[1], m[0], m[1], s[0], s[1]];
}

function getCountdownDigits(secondsTotal: number): string[] {
  const clamped = Math.max(0, Math.floor(secondsTotal));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const h = pad2(hrs);
  const m = pad2(mins);
  const s = pad2(secs);
  return [h[0], h[1], m[0], m[1], s[0], s[1]];
}

function getTallyDigits(count: number): string[] {
  return String(Math.max(0, Math.min(999999, Math.floor(count))))
    .padStart(6, '0')
    .split('');
}

export const NixieTubeClock: React.FC<NixieTubeClockProps> = ({
  mode = 'clock',
  glowIntensity = 1.0,
  showMesh = true,
  tubeTone = 'amber',
  replayKey = 0,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const safeGlow = Number.isFinite(glowIntensity)
    ? Math.max(0.3, Math.min(1.8, glowIntensity))
    : 1.0;

  const [activeMode, setActiveMode] = useState<NixieMode>(mode);
  const [clockNow, setClockNow] = useState<Date>(() => new Date());
  const [countdownSec, setCountdownSec] = useState<number>(300);
  const [countdownRunning, setCountdownRunning] = useState<boolean>(true);
  const [tallyCount, setTallyCount] = useState<number>(842);
  const [tallyAuto, setTallyAuto] = useState<boolean>(false);
  const [colonLit, setColonLit] = useState<boolean>(true);

  const reducedMotionRef = useRef<boolean>(false);

  useEffect(() => {
    setActiveMode(mode);
  }, [mode]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  }, []);

  const prevReplayRef = useRef<number>(replayKey);
  useEffect(() => {
    if (replayKey !== prevReplayRef.current) {
      prevReplayRef.current = replayKey;
      setCountdownSec(300);
      setCountdownRunning(true);
      setTallyCount(842);
    }
  }, [replayKey]);

  // 1-second precision ticker for Clock, Countdown, and Colon pulse
  useEffect(() => {
    const tick = () => {
      if (document.hidden) return;
      const now = new Date();
      setClockNow(now);
      if (!reducedMotionRef.current) {
        setColonLit((prev) => !prev);
      } else {
        setColonLit(true);
      }
      if (activeMode === 'countdown' && countdownRunning) {
        setCountdownSec((prev) => (prev > 0 ? prev - 1 : 0));
      }
    };

    const intervalId = window.setInterval(tick, 1000);
    return () => window.clearInterval(intervalId);
  }, [activeMode, countdownRunning]);

  // Fast pulse interval for Cycle Tally auto-increment
  useEffect(() => {
    if (activeMode !== 'tally' || !tallyAuto) return undefined;
    const intervalId = window.setInterval(() => {
      if (document.hidden) return;
      setTallyCount((prev) => (prev + 1) % 1000000);
    }, 320);
    return () => window.clearInterval(intervalId);
  }, [activeMode, tallyAuto]);

  const digits = useMemo(() => {
    if (activeMode === 'clock') return getClockDigits(clockNow);
    if (activeMode === 'countdown') return getCountdownDigits(countdownSec);
    return getTallyDigits(tallyCount);
  }, [activeMode, clockNow, countdownSec, tallyCount]);

  const palette = TONE_PALETTE[tubeTone];
  const showColons = activeMode !== 'tally';

  const glowFilterId = `nixie-glow-${uid}`;
  const meshPatternId = `nixie-mesh-${uid}`;
  const glassSheenId = `nixie-glass-${uid}`;

  const renderTube = (digit: string, index: number) => {
    const activePath = DIGIT_PATHS[digit] ?? DIGIT_PATHS['0'];
    const haloOpacity = Math.min(1, 0.35 * safeGlow);
    const midOpacity = Math.min(1, 0.72 * safeGlow);

    return (
      <div key={`tube-${index}`} className="flex flex-col items-center">
        <svg
          viewBox="0 0 64 114"
          className="w-[44px] sm:w-[62px] md:w-[70px] h-auto overflow-visible"
          role="img"
          aria-label={`Nixie digit ${digit}`}
        >
          <defs>
            <filter id={`${glowFilterId}-${index}`} x="-45%" y="-35%" width="190%" height="170%">
              <feGaussianBlur stdDeviation={2.8 * safeGlow} result="blurA" />
              <feGaussianBlur stdDeviation={6.5 * safeGlow} result="blurB" />
              <feMerge>
                <feMergeNode in="blurB" />
                <feMergeNode in="blurA" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Top Exhaust Pip */}
          <path
            d="M 28 8 C 28 3, 36 3, 36 8 L 38 11 L 26 11 Z"
            fill="#141824"
            stroke="#2D354A"
            strokeWidth="1"
          />

          {/* Outer Glass Vacuum Envelope */}
          <rect
            x="6"
            y="10"
            width="52"
            height="82"
            rx="16"
            fill="#090B10"
            stroke="#2B3245"
            strokeWidth="1.5"
          />

          {/* Ambient Discharge Wash inside Tube */}
          <ellipse
            cx="32"
            cy="49"
            rx="20"
            ry="28"
            fill={palette.ambient}
            opacity={Math.min(1, 0.65 * safeGlow)}
          />

          {/* Internal Ceramic Insulator Rails */}
          <line x1="12" y1="20" x2="12" y2="82" stroke="#222634" strokeWidth="1.2" />
          <line x1="52" y1="20" x2="52" y2="82" stroke="#222634" strokeWidth="1.2" />

          {/* Stacked Unlit Cathode Filaments Behind Active Digit */}
          {showMesh &&
            STACK_DIGITS.filter((d) => d !== digit).map((ghost) => (
              <path
                key={`ghost-${ghost}`}
                d={DIGIT_PATHS[ghost]}
                transform="translate(0, 4)"
                fill="none"
                stroke="#3A2F2A"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.22"
              />
            ))}

          {/* Active Glowing Cathode Filament */}
          <g transform="translate(0, 4)" filter={`url(#${glowFilterId}-${index})`}>
            <path
              d={activePath}
              fill="none"
              stroke={palette.halo}
              strokeWidth={5.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={haloOpacity}
            />
            <path
              d={activePath}
              fill="none"
              stroke={palette.mid}
              strokeWidth={3.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={midOpacity}
            />
            <path
              d={activePath}
              fill="none"
              stroke={palette.core}
              strokeWidth={1.65}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Hexagonal Anode Wire Mesh Overlay */}
          {showMesh && (
            <rect
              x="9"
              y="13"
              width="46"
              height="76"
              rx="13"
              fill={`url(#${meshPatternId})`}
              opacity="0.46"
            />
          )}

          {/* Borosilicate Glass Reflection & Side Specular */}
          <rect
            x="7"
            y="11"
            width="50"
            height="80"
            rx="15"
            fill={`url(#${glassSheenId})`}
            pointerEvents="none"
          />
          <path
            d="M 13 20 L 13 78"
            stroke="rgba(236, 238, 242, 0.22)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M 50 24 L 50 72"
            stroke="rgba(236, 238, 242, 0.08)"
            strokeWidth="1"
            strokeLinecap="round"
          />

          {/* Machined Collar & Bakelite Pin Socket Base */}
          <rect
            x="8"
            y="89"
            width="48"
            height="9"
            rx="2"
            fill="#161922"
            stroke="#2E3446"
            strokeWidth="1.2"
          />
          <rect x="11" y="98" width="42" height="6" rx="1.5" fill="#1E2230" />
          {[16, 24, 32, 40, 48].map((px) => (
            <rect
              key={`pin-${px}`}
              x={px - 1}
              y="104"
              width="2"
              height="6"
              rx="0.5"
              fill="#6E5A3E"
            />
          ))}
        </svg>
      </div>
    );
  };

  const renderNeonColon = (key: string) => (
    <div key={key} className="flex flex-col items-center justify-center gap-3 px-0.5 sm:px-1 pb-3">
      {[0, 1].map((dot) => (
        <span
          key={dot}
          className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full border border-[#2A2F40] transition-all duration-150"
          style={{
            backgroundColor: colonLit ? palette.mid : '#1B1E2A',
            boxShadow: colonLit
              ? `0 0 ${8 * safeGlow}px ${palette.mid}, inset 0 0 2px ${palette.core}`
              : 'none',
            opacity: colonLit ? 1 : 0.45,
          }}
        />
      ))}
    </div>
  );

  return (
    <div
      className={`w-full max-w-[660px] mx-auto rounded-xl border border-[#2A2F40] bg-[#0F1117] shadow-2xl overflow-hidden select-none ${className}`}
    >
      {/* Shared SVG Pattern & Glass Definitions */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <pattern id={meshPatternId} width="7" height="12" patternUnits="userSpaceOnUse">
            <path
              d="M 3.5 0 L 7 2 L 7 6 L 3.5 8 L 0 6 L 0 2 Z M 3.5 8 L 3.5 12"
              fill="none"
              stroke="#090B10"
              strokeWidth="0.9"
            />
          </pattern>
          <linearGradient id={glassSheenId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.12)" />
            <stop offset="18%" stopColor="rgba(255,255,255,0.03)" />
            <stop offset="55%" stopColor="rgba(255,255,255,0.0)" />
            <stop offset="88%" stopColor="rgba(255,255,255,0.05)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.10)" />
          </linearGradient>
        </defs>
      </svg>

      {/* Top Instrument Header & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#131620] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: palette.mid,
              boxShadow: `0 0 8px ${palette.mid}`,
            }}
          />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[#ECEEF2] uppercase">
            Nixie Array // {palette.label}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {[
            { id: 'clock' as const, label: 'Clock', icon: Clock },
            { id: 'countdown' as const, label: 'Timer', icon: Timer },
            { id: 'tally' as const, label: 'Tally', icon: Hash },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveMode(item.id)}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 font-mono text-[10.5px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                    : 'border border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                <Icon className="h-3 w-3" strokeWidth={1.6} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recessed Vacuum Tube Deck */}
      <div className="relative bg-[#0A0B0E] px-3 py-6 sm:px-6 sm:py-7">
        <div className="flex items-end justify-center gap-1 sm:gap-2">
          {renderTube(digits[0], 0)}
          {renderTube(digits[1], 1)}
          {showColons && renderNeonColon('c1')}
          {renderTube(digits[2], 2)}
          {renderTube(digits[3], 3)}
          {showColons && renderNeonColon('c2')}
          {renderTube(digits[4], 4)}
          {renderTube(digits[5], 5)}
        </div>

        {/* Anodized Deck Plinth */}
        <div className="mx-auto mt-1 h-2.5 w-[92%] rounded-b-md border-x border-b border-[#2A2F40] bg-gradient-to-b from-[#1A1E2B] to-[#11141D]" />
      </div>

      {/* Bottom Interactive Control Deck */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0F1117] px-4 py-2.5">
        <div className="font-mono text-[11px] text-[#9499A6]">
          {activeMode === 'clock' && 'HV ANODE 170V DC // SYNCED TO SYSTEM CLOCK'}
          {activeMode === 'countdown' &&
            `COUNTDOWN // ${countdownRunning ? 'RUNNING' : 'PAUSED'} (${pad2(Math.floor(countdownSec / 60))}:${pad2(countdownSec % 60)})`}
          {activeMode === 'tally' &&
            `CYCLE COUNTER // ${String(tallyCount).padStart(6, '0')} PULSES`}
        </div>

        {activeMode === 'countdown' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCountdownRunning((prev) => !prev)}
              className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] font-medium text-[#ECEEF2] hover:bg-[#1E2230] cursor-pointer"
            >
              {countdownRunning ? (
                <>
                  <Pause className="h-3 w-3" strokeWidth={1.75} />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" strokeWidth={1.75} />
                  <span>Start</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setCountdownSec((prev) => Math.min(35999, prev + 60))}
              className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] font-medium text-[#ECEEF2] hover:bg-[#1E2230] cursor-pointer"
            >
              <Plus className="h-3 w-3" strokeWidth={1.75} />
              <span>1m</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCountdownSec(300);
                setCountdownRunning(true);
              }}
              className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] font-medium text-[#ECEEF2] hover:bg-[#1E2230] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
              <span>Reset</span>
            </button>
          </div>
        )}

        {activeMode === 'tally' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTallyCount((prev) => (prev + 1) % 1000000)}
              className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] font-medium text-[#ECEEF2] hover:bg-[#1E2230] cursor-pointer"
            >
              <span>+1</span>
            </button>
            <button
              type="button"
              onClick={() => setTallyCount((prev) => (prev + 10) % 1000000)}
              className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] font-medium text-[#ECEEF2] hover:bg-[#1E2230] cursor-pointer"
            >
              <span>+10</span>
            </button>
            <button
              type="button"
              onClick={() => setTallyAuto((prev) => !prev)}
              className={`inline-flex h-7 items-center gap-1 rounded border px-2.5 font-mono text-[10.5px] font-medium cursor-pointer ${
                tallyAuto
                  ? 'border-[#3B82F6] bg-[#192338] text-[#ECEEF2]'
                  : 'border-[#2A2F40] bg-[#161922] text-[#ECEEF2] hover:bg-[#1E2230]'
              }`}
            >
              <span>{tallyAuto ? 'Stop Auto' : 'Auto Pulse'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTallyAuto(false);
                setTallyCount(0);
              }}
              className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] font-medium text-[#ECEEF2] hover:bg-[#1E2230] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
              <span>Zero</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
