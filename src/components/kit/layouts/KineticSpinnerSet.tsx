import React, { useEffect, useId, useRef, useState } from 'react';
import { LayoutGrid, Maximize2, Pause, Play } from 'lucide-react';

export type SpinnerId = 'orbital' | 'radar' | 'quad' | 'gear' | 'equalizer' | 'helix';
export type SpinnerViewMode = 'grid' | 'focus';

export interface KineticSpinnerSetProps {
  /** Display all 6 geometric spinners in a grid or isolate a single specimen */
  viewMode?: SpinnerViewMode;
  /** Active spinner ID when focusing a single specimen */
  selectedSpinner?: SpinnerId;
  /** Angular and oscillation speed multiplier (0.4 to 2.4) */
  speed?: number;
  /** Vector stroke thickness in pixels (1.5 to 4.5) */
  strokeWidth?: number;
  /** Primary accent color applied across spinner geometry */
  accentColor?: string;
  /** Pause continuous motion */
  paused?: boolean;
  /** Optional outer container className */
  className?: string;
}

interface SpinnerMeta {
  id: SpinnerId;
  label: string;
  code: string;
  spec: string;
}

const SPINNERS: SpinnerMeta[] = [
  { id: 'orbital', label: 'Orbital Ring', code: 'ORB-01', spec: 'Counter-rotating arcs' },
  { id: 'radar', label: 'Radar Sweep', code: 'RDR-02', spec: 'Conic sweep + echo' },
  { id: 'quad', label: 'Quad Pulse', code: 'QAD-03', spec: 'Phase-shifted matrix' },
  { id: 'gear', label: 'Gear Sync', code: 'GER-04', spec: 'Interlocked 1:1 teeth' },
  { id: 'equalizer', label: 'Equalizer Bars', code: 'EQZ-05', spec: 'Harmonic column wave' },
  { id: 'helix', label: 'Helix Dots', code: 'HLX-06', spec: 'Dual-strand phase' },
];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return `rgba(59, 130, 246, ${alpha})`;
}

function getReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function buildGearPath(cx: number, cy: number, rOuter: number, rInner: number, teeth: number): string {
  const parts: string[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.45;
    const a3 = a0 + step * 0.72;
    const p0x = cx + Math.cos(a0) * rInner;
    const p0y = cy + Math.sin(a0) * rInner;
    const p1x = cx + Math.cos(a1) * rOuter;
    const p1y = cy + Math.sin(a1) * rOuter;
    const p2x = cx + Math.cos(a2) * rOuter;
    const p2y = cy + Math.sin(a2) * rOuter;
    const p3x = cx + Math.cos(a3) * rInner;
    const p3y = cy + Math.sin(a3) * rInner;
    parts.push(
      `${i === 0 ? 'M' : 'L'}${p0x.toFixed(2)} ${p0y.toFixed(2)} L${p1x.toFixed(2)} ${p1y.toFixed(2)} L${p2x.toFixed(2)} ${p2y.toFixed(2)} L${p3x.toFixed(2)} ${p3y.toFixed(2)}`,
    );
  }
  parts.push('Z');
  return parts.join(' ');
}

const GEAR_A_PATH = buildGearPath(25, 25, 13.5, 10.2, 8);
const GEAR_B_PATH = buildGearPath(41, 41, 10.5, 7.6, 6);

interface SpinnerGlyphProps {
  id: SpinnerId;
  size: number;
  strokeWidth: number;
  accentColor: string;
  phase: number;
  uid: string;
}

const SpinnerGlyph: React.FC<SpinnerGlyphProps> = ({
  id,
  size,
  strokeWidth,
  accentColor,
  phase,
  uid,
}) => {
  const softAccent = hexToRgba(accentColor, 0.28);

  if (id === 'orbital') {
    const outerDeg = (phase * 190) % 360;
    const innerDeg = (-phase * 260) % 360;
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="22" stroke="#232736" strokeWidth={strokeWidth} />
        <g transform={`rotate(${outerDeg.toFixed(2)} 32 32)`}>
          <circle
            cx="32"
            cy="32"
            r="22"
            stroke={accentColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray="48 92"
          />
          <circle cx="54" cy="32" r={Math.max(2.2, strokeWidth * 0.9)} fill="#ECEEF2" />
        </g>
        <g transform={`rotate(${innerDeg.toFixed(2)} 32 32)`}>
          <circle
            cx="32"
            cy="32"
            r="13"
            stroke="#9499A6"
            strokeWidth={Math.max(1.2, strokeWidth * 0.78)}
            strokeLinecap="round"
            strokeDasharray="24 58"
          />
        </g>
        <circle cx="32" cy="32" r="3" fill={accentColor} />
      </svg>
    );
  }

  if (id === 'radar') {
    const sweepDeg = (phase * 220) % 360;
    const gradId = `radar-${uid}`;
    const pulseR = 6 + ((phase * 0.8) % 1) * 18;
    const pulseOpacity = Math.max(0, 1 - ((phase * 0.8) % 1));
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="32" y1="32" x2="54" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.6" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="24" stroke="#232736" strokeWidth={Math.max(1.2, strokeWidth * 0.7)} />
        <circle cx="32" cy="32" r="15" stroke="#1E2230" strokeWidth="1" strokeDasharray="3 3" />
        <line x1="8" y1="32" x2="56" y2="32" stroke="#1E2230" strokeWidth="1" />
        <line x1="32" y1="8" x2="32" y2="56" stroke="#1E2230" strokeWidth="1" />
        <circle
          cx="32"
          cy="32"
          r={pulseR.toFixed(2)}
          stroke={accentColor}
          strokeOpacity={(pulseOpacity * 0.65).toFixed(2)}
          strokeWidth="1.2"
        />
        <g transform={`rotate(${sweepDeg.toFixed(2)} 32 32)`}>
          <path d="M32 32 L56 32 A24 24 0 0 0 44 11.2 Z" fill={`url(#${gradId})`} />
          <line
            x1="32"
            y1="32"
            x2="56"
            y2="32"
            stroke={accentColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        </g>
        <circle cx="32" cy="32" r="2.8" fill="#ECEEF2" />
      </svg>
    );
  }

  if (id === 'quad') {
    const cells = [
      { x: 14, y: 14, offset: 0 },
      { x: 35, y: 14, offset: 0.25 },
      { x: 35, y: 35, offset: 0.5 },
      { x: 14, y: 35, offset: 0.75 },
    ];
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        {cells.map((cell, i) => {
          const wave = 0.5 + 0.5 * Math.sin((phase * 1.4 - cell.offset) * Math.PI * 2);
          const scale = 0.72 + wave * 0.28;
          const cx = cell.x + 7.5;
          const cy = cell.y + 7.5;
          return (
            <g
              key={`quad-${i}`}
              transform={`translate(${cx} ${cy}) scale(${scale.toFixed(3)}) translate(${-cx} ${-cy})`}
            >
              <rect
                x={cell.x}
                y={cell.y}
                width="15"
                height="15"
                rx="3.5"
                fill={wave > 0.55 ? softAccent : '#161922'}
                stroke={wave > 0.55 ? accentColor : '#2A2F40'}
                strokeWidth={strokeWidth}
              />
            </g>
          );
        })}
      </svg>
    );
  }

  if (id === 'gear') {
    const degA = (phase * 120) % 360;
    const degB = (-phase * 160 + 18) % 360;
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <g transform={`rotate(${degA.toFixed(2)} 25 25)`}>
          <path
            d={GEAR_A_PATH}
            fill="#161922"
            stroke={accentColor}
            strokeWidth={Math.max(1.4, strokeWidth * 0.85)}
            strokeLinejoin="round"
          />
          <circle cx="25" cy="25" r="4" stroke="#ECEEF2" strokeWidth="1.5" />
        </g>
        <g transform={`rotate(${degB.toFixed(2)} 41 41)`}>
          <path
            d={GEAR_B_PATH}
            fill="#161922"
            stroke="#9499A6"
            strokeWidth={Math.max(1.4, strokeWidth * 0.85)}
            strokeLinejoin="round"
          />
          <circle cx="41" cy="41" r="3" fill={accentColor} />
        </g>
      </svg>
    );
  }

  if (id === 'equalizer') {
    const bars = 5;
    const barW = Math.max(3.5, Math.min(7, strokeWidth * 2));
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <line x1="11" y1="50" x2="53" y2="50" stroke="#232736" strokeWidth="1.5" strokeLinecap="round" />
        {Array.from({ length: bars }, (_, idx) => {
          const wave = 0.5 + 0.5 * Math.sin((phase * 1.6 - idx * 0.16) * Math.PI * 2);
          const h = 10 + wave * 28;
          const x = 14 + idx * 8.2;
          const y = 48 - h;
          return (
            <rect
              key={`eq-${idx}`}
              x={x.toFixed(2)}
              y={y.toFixed(2)}
              width={barW.toFixed(2)}
              height={h.toFixed(2)}
              rx={(barW / 2).toFixed(2)}
              fill={idx % 2 === 0 ? accentColor : '#ECEEF2'}
              fillOpacity={(0.55 + wave * 0.45).toFixed(2)}
            />
          );
        })}
      </svg>
    );
  }

  // Helix Dots
  const pairs = 6;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {Array.from({ length: pairs }, (_, idx) => {
        const theta = (phase * 1.35 + idx * 0.14) * Math.PI * 2;
        const x = 12 + idx * 8;
        const offsetY = Math.sin(theta) * 14;
        const depth = Math.cos(theta);
        const yA = 32 + offsetY;
        const yB = 32 - offsetY;
        const rA = Math.max(2.2, strokeWidth * 1.15 + depth * 1.1);
        const rB = Math.max(2.2, strokeWidth * 1.15 - depth * 1.1);
        return (
          <g key={`hlx-${idx}`}>
            <line
              x1={x}
              y1={yA.toFixed(2)}
              x2={x}
              y2={yB.toFixed(2)}
              stroke="#2A2F40"
              strokeWidth="1.2"
            />
            <circle
              cx={x}
              cy={yA.toFixed(2)}
              r={rA.toFixed(2)}
              fill={accentColor}
              fillOpacity={(0.6 + Math.max(0, depth) * 0.4).toFixed(2)}
            />
            <circle
              cx={x}
              cy={yB.toFixed(2)}
              r={rB.toFixed(2)}
              fill="#ECEEF2"
              fillOpacity={(0.55 + Math.max(0, -depth) * 0.45).toFixed(2)}
            />
          </g>
        );
      })}
    </svg>
  );
};

export const KineticSpinnerSet: React.FC<KineticSpinnerSetProps> = ({
  viewMode = 'grid',
  selectedSpinner = 'orbital',
  speed = 1.0,
  strokeWidth = 2.5,
  accentColor = '#3B82F6',
  paused = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const [activeView, setActiveView] = useState<SpinnerViewMode>(viewMode);
  const [activeSpinner, setActiveSpinner] = useState<SpinnerId>(selectedSpinner);
  const [isPaused, setIsPaused] = useState<boolean>(paused);
  const [reducedMotion, setReducedMotion] = useState<boolean>(getReducedMotion);
  const [phase, setPhase] = useState<number>(0.28);

  const phaseRef = useRef<number>(0.28);
  const rafIdRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  const safeSpeed = Math.max(0.4, Math.min(2.4, Number.isFinite(speed) ? speed : 1.0));
  const safeStroke = Math.max(1.5, Math.min(4.5, Number.isFinite(strokeWidth) ? strokeWidth : 2.5));

  const speedRef = useRef<number>(safeSpeed);
  speedRef.current = safeSpeed;

  useEffect(() => {
    setActiveView(viewMode);
  }, [viewMode]);

  useEffect(() => {
    setActiveSpinner(selectedSpinner);
  }, [selectedSpinner]);

  useEffect(() => {
    setIsPaused(paused);
  }, [paused]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (isPaused || reducedMotion) {
      return;
    }

    lastTimeRef.current = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = now;
      phaseRef.current += dt * speedRef.current;
      setPhase(phaseRef.current);
      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafIdRef.current) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
    };
  }, [isPaused, reducedMotion]);

  const currentMeta = SPINNERS.find((s) => s.id === activeSpinner) ?? SPINNERS[0];

  return (
    <div
      className={`w-full max-w-[660px] rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl overflow-hidden ${className}`}
    >
      {/* Studio Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#12151E] px-4 py-2.5 select-none">
        <div className="flex items-center gap-1 rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5">
          <button
            type="button"
            onClick={() => setActiveView('grid')}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
              activeView === 'grid'
                ? 'bg-[#192338] text-[#ECEEF2]'
                : 'text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
          >
            <LayoutGrid className="h-3 w-3" strokeWidth={1.6} />
            <span>Grid (6)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('focus')}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
              activeView === 'focus'
                ? 'bg-[#192338] text-[#ECEEF2]'
                : 'text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
          >
            <Maximize2 className="h-3 w-3" strokeWidth={1.6} />
            <span>Focus</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
            {reducedMotion ? 'REDUCED MOTION' : `${safeSpeed.toFixed(1)}x · ${safeStroke.toFixed(1)}px`}
          </span>
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-pressed={isPaused}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 hover:bg-[#1C202B] cursor-pointer"
          >
            {isPaused || reducedMotion ? (
              <>
                <Play className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.6} />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Pause className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
                <span>Pause</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Display Area */}
      {activeView === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-[#0A0B0E]/60">
          {SPINNERS.map((item) => {
            const isSelected = item.id === activeSpinner;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSpinner(item.id);
                  setActiveView('focus');
                }}
                className={`group flex flex-col items-center justify-between rounded-lg border p-3.5 text-center transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#3B82F6]/60 bg-[#141926]'
                    : 'border-[#1E2230] bg-[#0F1117] hover:border-[#2A2F40] hover:bg-[#141720]'
                }`}
              >
                <div className="flex w-full items-center justify-between font-mono text-[9.5px] text-[#636875]">
                  <span>{item.code}</span>
                  <span className="opacity-0 transition-opacity group-hover:opacity-100 text-[#9499A6]">
                    FOCUS
                  </span>
                </div>

                <div className="my-2 flex h-16 w-16 items-center justify-center">
                  <SpinnerGlyph
                    id={item.id}
                    size={56}
                    strokeWidth={safeStroke}
                    accentColor={accentColor}
                    phase={phase}
                    uid={`${uid}-${item.id}`}
                  />
                </div>

                <div className="w-full">
                  <div className="text-[12px] font-medium text-[#ECEEF2]">{item.label}</div>
                  <div className="mt-0.5 truncate text-[10.5px] text-[#636875]">{item.spec}</div>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-between gap-4 p-5 bg-[#0A0B0E]/60">
          <div className="relative flex h-44 w-full max-w-[360px] flex-col items-center justify-center rounded-lg border border-[#1E2230] bg-[#0F1117] px-6 py-4">
            <div className="absolute top-2.5 left-3 font-mono text-[10px] text-[#636875]">
              SPECIMEN // {currentMeta.code}
            </div>
            <div className="absolute top-2.5 right-3 font-mono text-[10px] tabular-nums text-[#636875]">
              {currentMeta.spec}
            </div>
            <SpinnerGlyph
              id={currentMeta.id}
              size={104}
              strokeWidth={safeStroke}
              accentColor={accentColor}
              phase={phase}
              uid={`${uid}-focus`}
            />
            <div className="mt-2 text-[13px] font-semibold text-[#ECEEF2]">{currentMeta.label}</div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {SPINNERS.map((item) => {
              const active = item.id === activeSpinner;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSpinner(item.id)}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                      : 'border-[#1E2230] bg-[#161922] text-[#9499A6] hover:border-[#2A2F40] hover:text-[#ECEEF2]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
