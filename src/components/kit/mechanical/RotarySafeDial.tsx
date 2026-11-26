import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock, Play, RotateCcw, Unlock } from 'lucide-react';

export interface RotarySafeDialProps {
  /** Three-number R-L-R combination sequence (each 0..59) */
  combination?: [number, number, number];
  /** Displays the combination guide strip for interactive verification */
  showHint?: boolean;
  /** Snaps dial angle crisply onto 6-degree mechanical detents */
  detentSnap?: boolean;
  /** Primary accent color for engaged tumbler gates and active highlights */
  accentColor?: string;
  /** Incrementing key that re-locks the safe bolt and resets tumblers */
  replayKey?: number;
  /** Optional utility classes applied to the outer vault container */
  className?: string;
}

const DETENTS = 60;
const DEG_PER_DETENT = 360 / DETENTS;

interface LockState {
  stage: 0 | 1 | 2 | 3; // 3 = unlocked
  tumblers: [boolean, boolean, boolean];
  lastDirection: 'cw' | 'ccw' | null;
  cwTravel: number;
  ccwTravel: number;
}

function normalizeDetent(n: number): number {
  return ((Math.round(n) % DETENTS) + DETENTS) % DETENTS;
}

function clampCombo(combo: [number, number, number]): [number, number, number] {
  return [
    normalizeDetent(Number.isFinite(combo[0]) ? combo[0] : 18),
    normalizeDetent(Number.isFinite(combo[1]) ? combo[1] : 42),
    normalizeDetent(Number.isFinite(combo[2]) ? combo[2] : 7),
  ];
}

function pad2(n: number): string {
  return String(normalizeDetent(n)).padStart(2, '0');
}

function evaluateLockStep(
  prev: LockState,
  deltaDetents: number,
  newDetent: number,
  combo: [number, number, number]
): LockState {
  if (prev.stage === 3 || deltaDetents === 0) {
    return prev;
  }

  const dir: 'cw' | 'ccw' = deltaDetents > 0 ? 'cw' : 'ccw';
  const mag = Math.abs(deltaDetents);

  // Safe dial convention:
  // Stage 0: Turn CW (Right) to combo[0]
  // Stage 1: Reverse CCW (Left) to combo[1]
  // Stage 2: Reverse CW (Right) to combo[2]
  if (prev.stage === 0) {
    if (dir === 'cw') {
      const cwTravel = prev.cwTravel + mag;
      if (newDetent === combo[0] && cwTravel >= 3) {
        return {
          stage: 1,
          tumblers: [true, false, false],
          lastDirection: 'cw',
          cwTravel,
          ccwTravel: 0,
        };
      }
      return { ...prev, lastDirection: 'cw', cwTravel, ccwTravel: 0 };
    }
    return {
      stage: 0,
      tumblers: [false, false, false],
      lastDirection: 'ccw',
      cwTravel: 0,
      ccwTravel: prev.ccwTravel + mag,
    };
  }

  if (prev.stage === 1) {
    if (dir === 'ccw') {
      const ccwTravel = prev.ccwTravel + mag;
      if (newDetent === combo[1] && ccwTravel >= 3) {
        return {
          stage: 2,
          tumblers: [true, true, false],
          lastDirection: 'ccw',
          cwTravel: 0,
          ccwTravel,
        };
      }
      return { ...prev, lastDirection: 'ccw', ccwTravel };
    }
    // Reversing CW before hitting combo[1] resets stage 1 unless small 1-detent jitter
    if (prev.cwTravel + mag > 2) {
      return {
        stage: 0,
        tumblers: [false, false, false],
        lastDirection: 'cw',
        cwTravel: mag,
        ccwTravel: 0,
      };
    }
    return { ...prev, cwTravel: prev.cwTravel + mag };
  }

  // Stage 2: Turn CW (Right) to combo[2]
  if (dir === 'cw') {
    const cwTravel = prev.cwTravel + mag;
    if (newDetent === combo[2] && cwTravel >= 3) {
      return {
        stage: 3,
        tumblers: [true, true, true],
        lastDirection: 'cw',
        cwTravel,
        ccwTravel: 0,
      };
    }
    return { ...prev, lastDirection: 'cw', cwTravel };
  }

  // Reversing CCW on stage 2 clears tumblers
  if (prev.ccwTravel + mag > 2) {
    return {
      stage: 0,
      tumblers: [false, false, false],
      lastDirection: 'ccw',
      cwTravel: 0,
      ccwTravel: mag,
    };
  }
  return { ...prev, ccwTravel: prev.ccwTravel + mag };
}

export const RotarySafeDial: React.FC<RotarySafeDialProps> = ({
  combination = [18, 42, 7],
  showHint = true,
  detentSnap = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const safeCombo = useMemo(() => clampCombo(combination), [combination]);

  const [dialAngleDeg, setDialAngleDeg] = useState<number>(0);
  const [lockState, setLockState] = useState<LockState>({
    stage: 0,
    tumblers: [false, false, false],
    lastDirection: null,
    cwTravel: 0,
    ccwTravel: 0,
  });
  const [isAutoDialing, setIsAutoDialing] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    lastPointerAngle: number;
    accumDeg: number;
    lastDetent: number;
  }>({
    active: false,
    lastPointerAngle: 0,
    accumDeg: 0,
    lastDetent: 0,
  });
  const autoTimerRef = useRef<number | null>(null);
  const angleRef = useRef<number>(0);
  const lockStateRef = useRef<LockState>(lockState);

  useEffect(() => {
    angleRef.current = dialAngleDeg;
  }, [dialAngleDeg]);

  useEffect(() => {
    lockStateRef.current = lockState;
  }, [lockState]);

  const stopAutoDial = useCallback(() => {
    if (autoTimerRef.current !== null) {
      window.clearInterval(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    setIsAutoDialing(false);
  }, []);

  const resetVault = useCallback(() => {
    stopAutoDial();
    setDialAngleDeg(0);
    angleRef.current = 0;
    dragRef.current.accumDeg = 0;
    dragRef.current.lastDetent = 0;
    const fresh: LockState = {
      stage: 0,
      tumblers: [false, false, false],
      lastDirection: null,
      cwTravel: 0,
      ccwTravel: 0,
    };
    lockStateRef.current = fresh;
    setLockState(fresh);
  }, [stopAutoDial]);

  useEffect(() => {
    return () => {
      stopAutoDial();
    };
  }, [stopAutoDial]);

  const prevReplayRef = useRef<number>(replayKey);
  useEffect(() => {
    if (replayKey !== prevReplayRef.current) {
      prevReplayRef.current = replayKey;
      resetVault();
    }
  }, [replayKey, resetVault]);

  // Reset if combination changes
  const comboKey = `${safeCombo[0]}-${safeCombo[1]}-${safeCombo[2]}`;
  const prevComboRef = useRef<string>(comboKey);
  useEffect(() => {
    if (comboKey !== prevComboRef.current) {
      prevComboRef.current = comboKey;
      resetVault();
    }
  }, [comboKey, resetVault]);

  // Notice: Rotating the physical dial CW (+angle) moves smaller detent numbers under the 12-o'clock index?
  // On standard safe dials, ticks increase counter-clockwise around the face so turning CW reads increasing numbers
  // OR decreasing numbers. Let's render ticks increasing counter-clockwise around the dial so turning CW (+angle)
  // advances the reading under 12 o'clock upward (0 -> 1 -> 2 -> ... -> 59) — intuitive AND authentic!
  const currentDetent = useMemo(() => {
    const rawDetent = Math.round(dialAngleDeg / DEG_PER_DETENT);
    return normalizeDetent(rawDetent);
  }, [dialAngleDeg]);

  const applyStepDetents = useCallback(
    (deltaDetents: number) => {
      if (deltaDetents === 0) return;
      const nextAngle = angleRef.current + deltaDetents * DEG_PER_DETENT;
      angleRef.current = nextAngle;
      setDialAngleDeg(nextAngle);

      const stepSign = deltaDetents > 0 ? 1 : -1;
      const stepsCount = Math.abs(deltaDetents);
      let stateAcc = lockStateRef.current;
      let cursorAngle = angleRef.current - deltaDetents * DEG_PER_DETENT;
      for (let i = 0; i < stepsCount; i++) {
        cursorAngle += stepSign * DEG_PER_DETENT;
        const det = normalizeDetent(Math.round(cursorAngle / DEG_PER_DETENT));
        stateAcc = evaluateLockStep(stateAcc, stepSign, det, safeCombo);
      }
      lockStateRef.current = stateAcc;
      setLockState(stateAcc);
    },
    [safeCombo]
  );

  const getPointerAngle = (clientX: number, clientY: number): number => {
    const svg = svgRef.current;
    if (!svg) return 0;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    stopAutoDial();
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    const pointerAngle = getPointerAngle(e.clientX, e.clientY);
    dragRef.current = {
      active: true,
      lastPointerAngle: pointerAngle,
      accumDeg: angleRef.current,
      lastDetent: Math.round(angleRef.current / DEG_PER_DETENT),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active) return;
    const pointerAngle = getPointerAngle(e.clientX, e.clientY);
    let delta = pointerAngle - dragRef.current.lastPointerAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    dragRef.current.lastPointerAngle = pointerAngle;
    dragRef.current.accumDeg += delta;

    const newRoundedDetent = Math.round(dragRef.current.accumDeg / DEG_PER_DETENT);
    const detentDelta = newRoundedDetent - dragRef.current.lastDetent;

    const displayedAngle = detentSnap
      ? newRoundedDetent * DEG_PER_DETENT
      : dragRef.current.accumDeg;
    angleRef.current = displayedAngle;
    setDialAngleDeg(displayedAngle);

    if (detentDelta !== 0) {
      dragRef.current.lastDetent = newRoundedDetent;
      const sign = detentDelta > 0 ? 1 : -1;
      const steps = Math.abs(detentDelta);
      let stateAcc = lockStateRef.current;
      let tempDet = newRoundedDetent - detentDelta;
      for (let i = 0; i < steps; i++) {
        tempDet += sign;
        stateAcc = evaluateLockStep(stateAcc, sign, normalizeDetent(tempDet), safeCombo);
      }
      lockStateRef.current = stateAcc;
      setLockState(stateAcc);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }
    if (detentSnap) {
      const snapped = Math.round(angleRef.current / DEG_PER_DETENT) * DEG_PER_DETENT;
      angleRef.current = snapped;
      setDialAngleDeg(snapped);
    }
  };

  const handleAutoUnlock = () => {
    resetVault();
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      const targetAngle = safeCombo[2] * DEG_PER_DETENT;
      angleRef.current = targetAngle;
      setDialAngleDeg(targetAngle);
      const unlocked: LockState = {
        stage: 3,
        tumblers: [true, true, true],
        lastDirection: 'cw',
        cwTravel: 10,
        ccwTravel: 0,
      };
      lockStateRef.current = unlocked;
      setLockState(unlocked);
      return;
    }

    setIsAutoDialing(true);
    // Compute exact detent sequence: CW to c0, CCW to c1, CW to c2
    const c0 = safeCombo[0];
    const c1 = safeCombo[1];
    const c2 = safeCombo[2];

    const step1 = c0 >= 6 ? c0 : c0 + DETENTS; // CW steps from 0
    const step2 = ((c0 - c1 + DETENTS) % DETENTS) || DETENTS; // CCW steps from c0
    const step3 = ((c2 - c1 + DETENTS) % DETENTS) || DETENTS; // CW steps from c1

    const queue: number[] = [
      ...Array<number>(step1).fill(1),
      ...Array<number>(step2).fill(-1),
      ...Array<number>(step3).fill(1),
    ];

    let cursor = 0;
    autoTimerRef.current = window.setInterval(() => {
      if (document.hidden) return;
      if (cursor >= queue.length) {
        stopAutoDial();
        return;
      }
      applyStepDetents(queue[cursor]);
      cursor += 1;
    }, 38);
  };

  const isUnlocked = lockState.stage === 3;
  const bezelGradId = `safe-bezel-${uid}`;
  const metalGradId = `safe-metal-${uid}`;

  return (
    <div
      className={`w-full max-w-[660px] mx-auto rounded-xl border border-[#2A2F40] bg-[#0F1117] shadow-2xl overflow-hidden select-none ${className}`}
    >
      {/* Vault Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#131620] px-4 py-2.5">
        <div className="flex items-center gap-2">
          {isUnlocked ? (
            <Unlock className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.75} />
          ) : (
            <Lock className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.75} />
          )}
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[#ECEEF2] uppercase">
            Sargent Mechanical Vault // 60-Detent
          </span>
        </div>

        {showHint && (
          <div className="flex items-center gap-1.5 rounded border border-[#2A2F40] bg-[#0A0B0E] px-2.5 py-0.5 font-mono text-[10.5px] text-[#9499A6]">
            <span>CODE:</span>
            <span className={lockState.tumblers[0] ? 'text-[#22C55E]' : 'text-[#ECEEF2]'}>
              R{pad2(safeCombo[0])}
            </span>
            <span>-</span>
            <span className={lockState.tumblers[1] ? 'text-[#22C55E]' : 'text-[#ECEEF2]'}>
              L{pad2(safeCombo[1])}
            </span>
            <span>-</span>
            <span className={lockState.tumblers[2] ? 'text-[#22C55E]' : 'text-[#ECEEF2]'}>
              R{pad2(safeCombo[2])}
            </span>
          </div>
        )}
      </div>

      {/* Main Vault Plate & Bolt Bay */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_220px] items-center gap-5 bg-[#0A0B0E] p-5 sm:p-6">
        {/* Precision SVG Brushed-Metal Dial */}
        <div className="flex items-center justify-center">
          <svg
            ref={svgRef}
            viewBox="0 0 280 280"
            className="w-full max-w-[260px] h-auto touch-none cursor-grab active:cursor-grabbing"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            role="slider"
            aria-label="Rotary combination safe dial"
            aria-valuemin={0}
            aria-valuemax={59}
            aria-valuenow={currentDetent}
          >
            <defs>
              <radialGradient id={bezelGradId} cx="42%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#2A3042" />
                <stop offset="65%" stopColor="#161A25" />
                <stop offset="100%" stopColor="#0C0E14" />
              </radialGradient>
              <linearGradient id={metalGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#353B4F" />
                <stop offset="35%" stopColor="#1C202E" />
                <stop offset="70%" stopColor="#2B3144" />
                <stop offset="100%" stopColor="#141822" />
              </linearGradient>
            </defs>

            {/* Outer Stationary Steel Collar Ring */}
            <circle
              cx="140"
              cy="140"
              r="130"
              fill={`url(#${bezelGradId})`}
              stroke="#2E3548"
              strokeWidth="2"
            />
            <circle cx="140" cy="140" r="121" fill="#0B0D12" stroke="#1E2230" strokeWidth="1.5" />

            {/* Collar Mounting Rivets */}
            {[45, 135, 225, 315].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <circle
                  key={`rivet-${deg}`}
                  cx={140 + Math.cos(rad) * 125}
                  cy={140 + Math.sin(rad) * 125}
                  r="2.4"
                  fill="#4B5268"
                />
              );
            })}

            {/* Fixed 12 O'Clock Index Triangle */}
            <polygon
              points="140,22 134,10 146,10"
              fill={isUnlocked ? '#22C55E' : accentColor}
            />

            {/* Rotatable Dial Wheel */}
            <g
              style={{
                transform: `rotate(${dialAngleDeg}deg)`,
                transformOrigin: '140px 140px',
                transition: isDragging ? 'none' : 'transform 90ms ease-out',
              }}
            >
              <circle
                cx="140"
                cy="140"
                r="112"
                fill={`url(#${metalGradId})`}
                stroke="#3A4259"
                strokeWidth="1.5"
              />
              <circle
                cx="140"
                cy="140"
                r="82"
                fill="#11141E"
                stroke="#2A2F40"
                strokeWidth="1.5"
              />

              {/* 60 Detent Ticks (increasing CCW so CW rotation advances numbers at 12 o'clock) */}
              {Array.from({ length: DETENTS }, (_, i) => {
                const tickDeg = -i * DEG_PER_DETENT;
                const isMajor = i % 5 === 0;
                const rad = ((tickDeg - 90) * Math.PI) / 180;
                const rOuter = 110;
                const rInner = isMajor ? 99 : 104;
                const x1 = 140 + Math.cos(rad) * rOuter;
                const y1 = 140 + Math.sin(rad) * rOuter;
                const x2 = 140 + Math.cos(rad) * rInner;
                const y2 = 140 + Math.sin(rad) * rInner;

                return (
                  <g key={`tick-${i}`}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={isMajor ? '#ECEEF2' : '#636875'}
                      strokeWidth={isMajor ? 1.8 : 1}
                      strokeLinecap="round"
                    />
                    {isMajor && (
                      <text
                        x={140 + Math.cos(rad) * 89}
                        y={140 + Math.sin(rad) * 89}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#D8DCE6"
                        fontSize="9"
                        fontWeight="600"
                        fontFamily="var(--font-mono)"
                        transform={`rotate(${tickDeg}, ${140 + Math.cos(rad) * 89}, ${
                          140 + Math.sin(rad) * 89
                        })`}
                      >
                        {i}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Knurled Inner Grip Knob */}
              <circle
                cx="140"
                cy="140"
                r="60"
                fill={`url(#${bezelGradId})`}
                stroke="#3A4259"
                strokeWidth="2"
              />
              {Array.from({ length: 24 }, (_, i) => {
                const deg = i * 15;
                const rad = (deg * Math.PI) / 180;
                return (
                  <line
                    key={`knurl-${i}`}
                    x1={140 + Math.cos(rad) * 52}
                    y1={140 + Math.sin(rad) * 52}
                    x2={140 + Math.cos(rad) * 59}
                    y2={140 + Math.sin(rad) * 59}
                    stroke="#4B5268"
                    strokeWidth="2"
                  />
                );
              })}

              {/* Center Spindle Hub */}
              <circle cx="140" cy="140" r="34" fill="#0D0F16" stroke="#2E3548" strokeWidth="1.5" />
              <line x1="140" y1="112" x2="140" y2="122" stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" />
            </g>

            {/* Non-rotating Center Detent Digital Readout Overlay */}
            <text
              x="140"
              y="138"
              textAnchor="middle"
              dominantBaseline="central"
              fill="#ECEEF2"
              fontSize="20"
              fontWeight="700"
              fontFamily="var(--font-mono)"
            >
              {pad2(currentDetent)}
            </text>
            <text
              x="140"
              y="156"
              textAnchor="middle"
              fill={isUnlocked ? '#22C55E' : '#636875'}
              fontSize="7.5"
              fontWeight="600"
              fontFamily="var(--font-mono)"
            >
              {isUnlocked ? 'OPEN' : lockState.lastDirection ? lockState.lastDirection.toUpperCase() : 'LOCKED'}
            </text>
          </svg>
        </div>

        {/* Right Side: Tumbler Gate Matrix & Sliding Locking Bolt */}
        <div className="flex flex-col gap-3 rounded-lg border border-[#1E2230] bg-[#0F1117] p-3.5">
          {/* Sliding Bolt Mechanism */}
          <div>
            <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-[#9499A6]">
              <span>STEEL DEADBOLT</span>
              <span className={isUnlocked ? 'text-[#22C55E] font-semibold' : 'text-[#636875]'}>
                {isUnlocked ? 'RETRACTED' : 'ENGAGED'}
              </span>
            </div>
            <div className="relative h-9 w-full overflow-hidden rounded border border-[#2A2F40] bg-[#080A0F]">
              {/* Bolt Strike Slot */}
              <div className="absolute inset-y-1 right-1 w-8 rounded-sm border border-dashed border-[#2A2F40] bg-[#050608]" />
              {/* Sliding Machined Bolt */}
              <div
                className="absolute inset-y-1.5 left-1.5 rounded-sm border border-[#495169] bg-gradient-to-b from-[#6B738A] via-[#3A4154] to-[#262B3A] shadow transition-all duration-300 ease-out"
                style={{
                  width: isUnlocked ? '48%' : '82%',
                }}
              >
                <div className="flex h-full items-center justify-end pr-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: isUnlocked ? '#22C55E' : '#EF4444' }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3-Step R-L-R Tumbler Gate Indicators */}
          <div className="space-y-1.5">
            <div className="font-mono text-[10px] text-[#9499A6]">TUMBLER GATES</div>
            {[
              { idx: 0, label: 'GATE 1 (CW)', target: safeCombo[0] },
              { idx: 1, label: 'GATE 2 (CCW)', target: safeCombo[1] },
              { idx: 2, label: 'GATE 3 (CW)', target: safeCombo[2] },
            ].map((gate) => {
              const engaged = lockState.tumblers[gate.idx];
              const activeGate = lockState.stage === gate.idx;
              return (
                <div
                  key={gate.label}
                  className={`flex items-center justify-between rounded border px-2.5 py-1.5 font-mono text-[10.5px] transition-colors ${
                    engaged
                      ? 'border-[#22C55E]/50 bg-[#11241A] text-[#ECEEF2]'
                      : activeGate
                        ? 'border-[#3B82F6]/60 bg-[#141D2F] text-[#ECEEF2]'
                        : 'border-[#1E2230] bg-[#0A0B0E] text-[#636875]'
                  }`}
                >
                  <span>{gate.label}</span>
                  <span className="flex items-center gap-1.5">
                    <span>{engaged ? pad2(gate.target) : '--'}</span>
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: engaged
                          ? '#22C55E'
                          : activeGate
                            ? accentColor
                            : '#2A2F40',
                      }}
                    />
                  </span>
                </div>
              );
            })}
          </div>

          {/* Wheel Step Buttons */}
          <div className="grid grid-cols-4 gap-1 pt-0.5">
            {[
              { label: '-5', delta: -5 },
              { label: '-1', delta: -1 },
              { label: '+1', delta: 1 },
              { label: '+5', delta: 5 },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => {
                  stopAutoDial();
                  applyStepDetents(btn.delta);
                }}
                className="inline-flex h-7 items-center justify-center gap-0.5 rounded border border-[#2A2F40] bg-[#161922] font-mono text-[10.5px] font-medium text-[#ECEEF2] hover:bg-[#1E2230] cursor-pointer"
              >
                {btn.delta < 0 ? (
                  <ChevronLeft className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
                ) : null}
                <span>{btn.label}</span>
                {btn.delta > 0 ? (
                  <ChevronRight className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
                ) : null}
              </button>
            ))}
          </div>

          {/* Auto-Dial & Relock Actions */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleAutoUnlock}
              disabled={isAutoDialing}
              className="flex-1 inline-flex h-7 items-center justify-center gap-1.5 rounded px-2.5 font-mono text-[10.5px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
              style={{ backgroundColor: accentColor }}
            >
              <Play className="h-3 w-3" strokeWidth={1.75} />
              <span>{isAutoDialing ? 'Dialing...' : 'Auto Dial'}</span>
            </button>

            <button
              type="button"
              onClick={resetVault}
              className="inline-flex h-7 items-center justify-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] font-medium text-[#ECEEF2] hover:bg-[#1E2230] cursor-pointer"
              title="Reset lock & bolt"
            >
              <RotateCcw className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
              <span>Lock</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
