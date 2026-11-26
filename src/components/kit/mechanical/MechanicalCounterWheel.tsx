import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';

export interface MechanicalCounterWheelProps {
  /** Initial integer value on the 6-drum odometer totalizer (0..9999) */
  initialValue?: number;
  /** Continuously advances the units reel to showcase carry-over ripples */
  autoRun?: boolean;
  /** Transition duration per drum detent in milliseconds */
  drumSpeedMs?: number;
  /** Primary highlight color for active auto-run badge and tenth-drum accent */
  accentColor?: string;
  /** Incrementing key that resets the odometer back to initialValue */
  replayKey?: number;
  /** Optional utility classes applied to the outer totalizer frame */
  className?: string;
}

const DRUM_COUNT = 6;
const FACE_HEIGHT_PX = 38;
// Exact decagon apothem for 10 faces of height 38px: (38 / 2) / tan(18 deg)
const CYLINDER_RADIUS_PX = (FACE_HEIGHT_PX / 2) / Math.tan(Math.PI / 10);
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const POWERS = [100000, 10000, 1000, 100, 10, 1];

function computeReelSteps(totalValue: number): number[] {
  const safe = Math.max(0, Math.floor(totalValue));
  return POWERS.map((p) => Math.floor(safe / p));
}

export const MechanicalCounterWheel: React.FC<MechanicalCounterWheelProps> = ({
  initialValue = 899,
  autoRun = false,
  drumSpeedMs = 300,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const clampedInitial = Number.isFinite(initialValue)
    ? Math.max(0, Math.min(999999, Math.floor(initialValue)))
    : 899;
  const safeSpeedMs = Number.isFinite(drumSpeedMs)
    ? Math.max(100, Math.min(800, drumSpeedMs))
    : 300;

  const [counterState, setCounterState] = useState<{
    count: number;
    reelSteps: number[];
    carryPulse: number;
  }>(() => ({
    count: clampedInitial,
    reelSteps: computeReelSteps(clampedInitial),
    carryPulse: 0,
  }));
  const [isAuto, setIsAuto] = useState<boolean>(autoRun);
  const [instantSnap, setInstantSnap] = useState<boolean>(false);

  const reducedMotionRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  }, []);

  useEffect(() => {
    setIsAuto(autoRun);
  }, [autoRun]);

  const jumpToValue = useCallback((target: number) => {
    const safeTarget = Math.max(0, Math.min(999999, Math.floor(target)));
    setInstantSnap(true);
    setCounterState({
      count: safeTarget,
      reelSteps: computeReelSteps(safeTarget),
      carryPulse: 0,
    });
  }, []);

  useEffect(() => {
    jumpToValue(clampedInitial);
  }, [clampedInitial, jumpToValue]);

  const prevReplayRef = useRef<number>(replayKey);
  useEffect(() => {
    if (replayKey !== prevReplayRef.current) {
      prevReplayRef.current = replayKey;
      jumpToValue(clampedInitial);
      setIsAuto(autoRun);
    }
  }, [replayKey, clampedInitial, autoRun, jumpToValue]);

  const advanceBy = useCallback((delta: number) => {
    if (delta <= 0) return;
    setInstantSnap(false);
    setCounterState((prev) => {
      const nextCount = (prev.count + delta) % 1000000;
      const nextTotalUnits = prev.reelSteps[DRUM_COUNT - 1] + delta;
      const updatedSteps = POWERS.map((p) => Math.floor(nextTotalUnits / p));
      let carries = 0;
      for (let i = 0; i < DRUM_COUNT - 1; i++) {
        if (updatedSteps[i] > prev.reelSteps[i]) carries += 1;
      }
      return {
        count: nextCount,
        reelSteps: updatedSteps,
        carryPulse: carries,
      };
    });
  }, []);

  // Re-enable smooth CSS transition right after an instant reset snap
  useEffect(() => {
    if (!instantSnap) return undefined;
    const id = window.requestAnimationFrame(() => setInstantSnap(false));
    return () => window.cancelAnimationFrame(id);
  }, [instantSnap]);

  useEffect(() => {
    if (!isAuto) return undefined;
    const intervalMs = Math.max(240, safeSpeedMs + 80);
    const id = window.setInterval(() => {
      if (document.hidden) return;
      advanceBy(1);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [isAuto, safeSpeedMs, advanceBy]);

  const formattedCount = useMemo(
    () => String(counterState.count).padStart(6, '0'),
    [counterState.count]
  );
  const transitionDuration =
    instantSnap || reducedMotionRef.current ? '0ms' : `${safeSpeedMs}ms`;

  return (
    <div
      className={`w-full max-w-[660px] mx-auto rounded-xl border border-[#2A2F40] bg-[#0F1117] shadow-2xl overflow-hidden select-none ${className}`}
    >
      {/* Top Industrial Serial Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#131620] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full transition-colors"
            style={{
              backgroundColor: isAuto ? accentColor : '#22C55E',
              boxShadow: isAuto ? `0 0 8px ${accentColor}` : '0 0 6px rgba(34,197,94,0.5)',
            }}
          />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[#ECEEF2] uppercase">
            Veeder-Root Mechanical Totalizer
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono text-[10.5px] text-[#9499A6]">
          <span>CARRY WHEELS:</span>
          <span className="text-[#ECEEF2] font-semibold">{counterState.carryPulse}</span>
        </div>
      </div>

      {/* Cast Steel Bezel & 3D Drum Cylinder Bay */}
      <div className="relative flex flex-col items-center justify-center bg-[#0A0B0E] px-4 py-8 sm:py-10">
        {/* Outer Die-Cast Steel Window Frame */}
        <div className="relative rounded-xl border-2 border-[#2C3346] bg-gradient-to-b from-[#1D212F] via-[#131620] to-[#1A1E2B] p-3.5 sm:p-5 shadow-[0_14px_35px_rgba(0,0,0,0.75)]">
          {/* Corner Slotted Mounting Screws */}
          <span
            aria-hidden="true"
            className="absolute top-2 left-2 h-2.5 w-2.5 rounded-full border border-[#3B4359] bg-[#242938]"
          />
          <span
            aria-hidden="true"
            className="absolute top-2 right-2 h-2.5 w-2.5 rounded-full border border-[#3B4359] bg-[#242938]"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-2 left-2 h-2.5 w-2.5 rounded-full border border-[#3B4359] bg-[#242938]"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-2 right-2 h-2.5 w-2.5 rounded-full border border-[#3B4359] bg-[#242938]"
          />

          {/* Recessed Drum Window Aperture */}
          <div className="relative flex items-center gap-1 sm:gap-1.5 rounded-lg border border-[#07080B] bg-[#06070A] px-2.5 py-2 shadow-[inset_0_4px_14px_rgba(0,0,0,0.95)] overflow-hidden">
            {counterState.reelSteps.map((steps, colIdx) => {
              const isUnitsDrum = colIdx === DRUM_COUNT - 1;
              const angleDeg = -steps * 36;

              return (
                <div
                  key={`drum-${colIdx}`}
                  className="relative h-[78px] w-[42px] sm:w-[52px] overflow-hidden rounded-[4px] border border-[#1E2230] bg-[#0B0D13]"
                  style={{ perspective: '240px' }}
                >
                  {/* 3D Cylindrical Decagon Drum */}
                  <div
                    className="relative h-full w-full"
                    style={{
                      transformStyle: 'preserve-3d',
                      transform: `translateZ(${-CYLINDER_RADIUS_PX}px) rotateX(${angleDeg}deg)`,
                      transition: `transform ${transitionDuration} cubic-bezier(0.22, 1, 0.36, 1)`,
                    }}
                  >
                    {DIGITS.map((digit) => (
                      <div
                        key={`face-${digit}`}
                        className="absolute inset-x-0 top-1/2 flex items-center justify-center font-mono text-[24px] sm:text-[28px] font-bold tabular-nums"
                        style={{
                          height: `${FACE_HEIGHT_PX}px`,
                          marginTop: `${-FACE_HEIGHT_PX / 2}px`,
                          backfaceVisibility: 'hidden',
                          transform: `rotateX(${digit * 36}deg) translateZ(${CYLINDER_RADIUS_PX}px)`,
                          backgroundColor: isUnitsDrum ? '#172033' : '#151822',
                          color: isUnitsDrum ? '#93C5FD' : '#ECEEF2',
                          borderTop: '1px solid rgba(255,255,255,0.06)',
                          borderBottom: '1px solid rgba(0,0,0,0.55)',
                        }}
                      >
                        {digit}
                      </div>
                    ))}
                  </div>

                  {/* Glossy Cylinder Top/Bottom Shading & Center Specular Band */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(5,6,10,0.92) 0%, rgba(5,6,10,0.28) 26%, rgba(255,255,255,0.07) 48%, rgba(5,6,10,0.22) 72%, rgba(5,6,10,0.94) 100%)',
                    }}
                  />
                </div>
              );
            })}

            {/* Center Horizontal Readline Pointers */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-0 h-0.5 w-1.5 -translate-y-1/2"
              style={{ backgroundColor: accentColor }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-0 h-0.5 w-1.5 -translate-y-1/2"
              style={{ backgroundColor: accentColor }}
            />
          </div>
        </div>

        <div className="mt-3 font-mono text-[10.5px] text-[#636875] tracking-wider">
          REGISTER VALUE: <span className="text-[#ECEEF2]">{formattedCount}</span> REVOLUTIONS
        </div>
      </div>

      {/* Mechanical Actuator Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0F1117] px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          {[
            { label: '+1', delta: 1 },
            { label: '+10', delta: 10 },
            { label: '+100', delta: 100 },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={() => advanceBy(btn.delta)}
              className="inline-flex h-7 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] px-3 font-mono text-[11px] font-semibold text-[#ECEEF2] transition-colors hover:bg-[#1E2230] active:translate-y-px cursor-pointer"
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsAuto((prev) => !prev)}
            className="inline-flex h-7 items-center gap-1.5 rounded px-3 font-mono text-[11px] font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: isAuto ? '#22C55E' : accentColor }}
          >
            {isAuto ? (
              <>
                <Pause className="h-3 w-3" strokeWidth={1.75} />
                <span>Pause Run</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3" strokeWidth={1.75} />
                <span>Auto-Run</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsAuto(false);
              jumpToValue(0);
            }}
            className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[11px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#1E2230] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
};
