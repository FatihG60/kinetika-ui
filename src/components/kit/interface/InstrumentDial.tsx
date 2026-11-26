import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';

export interface InstrumentDialProps {
  /** Hardware dial parameter label */
  label?: string;
  /** Measurement unit appended beside the numeric readout */
  unit?: string;
  /** Minimum dial value at -135 degrees */
  min?: number;
  /** Maximum dial value at +135 degrees */
  max?: number;
  /** Starting or externally updated dial value */
  initialValue?: number;
  /** Number of calibrated radial graduation ticks around the sweep */
  ticks?: number;
  /** Accent color for active value arc, tip glow, and focus ring */
  accentColor?: string;
  /** Callback fired whenever value changes via drag or keyboard */
  onChange?: (value: number) => void;
  /** Optional container className */
  className?: string;
}

const CX = 120;
const CY = 120;
const ARC_RADIUS = 82;
const START_ANGLE_DEG = -135;
const END_ANGLE_DEG = 135;
const SWEEP_DEG = END_ANGLE_DEG - START_ANGLE_DEG;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function polarToCartesian(cx: number, cy: number, r: number, degClockwiseFromTop: number) {
  const rad = ((degClockwiseFromTop - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const delta = endDeg - startDeg;
  if (Math.abs(delta) < 0.05) return '';
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = Math.abs(delta) > 180 ? 1 : 0;
  const sweepFlag = delta >= 0 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} ${sweepFlag} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export const InstrumentDial: React.FC<InstrumentDialProps> = ({
  label = 'GAIN',
  unit = 'dB',
  min = 0,
  max = 100,
  initialValue = 64,
  ticks = 24,
  accentColor = '#3B82F6',
  onChange,
  className = '',
}) => {
  const rawId = useId();
  const safeId = useMemo(
    () => `dial-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`,
    [rawId],
  );

  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) && max > safeMin ? max : safeMin + 100;
  const span = safeMax - safeMin;

  const clampValue = useCallback(
    (v: number) => Math.max(safeMin, Math.min(safeMax, v)),
    [safeMin, safeMax],
  );

  const [value, setValue] = useState<number>(() => clampValue(initialValue));
  const [dragging, setDragging] = useState<boolean>(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const activeArcRef = useRef<SVGPathElement | null>(null);
  const needleGroupRef = useRef<SVGGElement | null>(null);
  const tickRefs = useRef<(SVGLineElement | null)[]>([]);
  const activePointerIdRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);

  const targetNorm = Math.max(0, Math.min(1, (value - safeMin) / span));
  const targetNormRef = useRef<number>(targetNorm);
  const springRef = useRef<{ norm: number; vel: number }>({ norm: targetNorm, vel: 0 });

  // Sync external initialValue/min/max updates cleanly
  useEffect(() => {
    setValue(clampValue(initialValue));
  }, [initialValue, clampValue]);

  const tickCount = Math.max(8, Math.min(60, Math.round(ticks)));

  const tickMarks = useMemo(() => {
    return Array.from({ length: tickCount + 1 }, (_, idx) => {
      const norm = idx / tickCount;
      const deg = START_ANGLE_DEG + norm * SWEEP_DEG;
      const major = idx === 0 || idx === tickCount || idx % 4 === 0;
      const rInner = major ? 91 : 95;
      const rOuter = 103;
      const p1 = polarToCartesian(CX, CY, rInner, deg);
      const p2 = polarToCartesian(CX, CY, rOuter, deg);
      return { idx, norm, major, p1, p2 };
    });
  }, [tickCount]);

  const applyVisualNorm = useCallback(
    (norm: number) => {
      const clamped = Math.max(0, Math.min(1, norm));
      const deg = START_ANGLE_DEG + clamped * SWEEP_DEG;

      if (activeArcRef.current) {
        activeArcRef.current.setAttribute(
          'd',
          describeArc(CX, CY, ARC_RADIUS, START_ANGLE_DEG, deg),
        );
      }

      if (needleGroupRef.current) {
        needleGroupRef.current.setAttribute(
          'transform',
          `rotate(${deg.toFixed(2)} ${CX} ${CY})`,
        );
      }

      for (let i = 0; i < tickMarks.length; i += 1) {
        const line = tickRefs.current[i];
        if (!line) continue;
        const lit = tickMarks[i].norm <= clamped + 0.008;
        line.setAttribute('stroke', lit ? accentColor : tickMarks[i].major ? '#4A5164' : '#2A2F40');
        line.setAttribute('stroke-opacity', lit ? '0.95' : '1');
      }
    },
    [accentColor, tickMarks],
  );

  // Sync spring visual DOM before first paint and on accentColor/tick changes
  useLayoutEffect(() => {
    applyVisualNorm(springRef.current.norm);
  }, [applyVisualNorm]);

  // Spring needle inertia integrator
  useEffect(() => {
    targetNormRef.current = targetNorm;
    let lastTime = performance.now();
    let reduced = prefersReducedMotion();

    const step = (now: number) => {
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (document.hidden) {
        rafRef.current = 0;
        return;
      }

      const s = springRef.current;
      const goal = targetNormRef.current;

      if (reduced) {
        s.norm = goal;
        s.vel = 0;
        applyVisualNorm(s.norm);
        rafRef.current = 0;
        return;
      }

      const force = (goal - s.norm) * 310 - s.vel * 22;
      s.vel += force * dt;
      s.norm += s.vel * dt;

      if (!Number.isFinite(s.norm) || !Number.isFinite(s.vel)) {
        s.norm = goal;
        s.vel = 0;
      }

      applyVisualNorm(s.norm);

      if (Math.abs(goal - s.norm) < 0.0004 && Math.abs(s.vel) < 0.002) {
        s.norm = goal;
        s.vel = 0;
        applyVisualNorm(goal);
        rafRef.current = 0;
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    const startSpring = () => {
      if (rafRef.current) return;
      if (reduced) {
        springRef.current.norm = targetNormRef.current;
        springRef.current.vel = 0;
        applyVisualNorm(targetNormRef.current);
        return;
      }
      if (!document.hidden) {
        lastTime = performance.now();
        rafRef.current = requestAnimationFrame(step);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = 0;
        }
      } else if (Math.abs(targetNormRef.current - springRef.current.norm) > 0.0004) {
        startSpring();
      }
    };

    const mediaQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onMotionChange = () => {
      reduced = prefersReducedMotion();
      if (reduced) {
        springRef.current.norm = targetNormRef.current;
        springRef.current.vel = 0;
        applyVisualNorm(targetNormRef.current);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    mediaQuery?.addEventListener('change', onMotionChange);

    applyVisualNorm(springRef.current.norm);
    startSpring();

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      document.removeEventListener('visibilitychange', onVisibilityChange);
      mediaQuery?.removeEventListener('change', onMotionChange);
    };
  }, [targetNorm, applyVisualNorm]);

  const commitValue = useCallback(
    (nextRaw: number) => {
      const clamped = clampValue(nextRaw);
      const rounded = span >= 10 ? Math.round(clamped) : Math.round(clamped * 10) / 10;
      setValue(rounded);
      onChange?.(rounded);
    },
    [clampValue, span, onChange],
  );

  const scrubFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = clientX - cx;
      const dy = clientY - cy;
      if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
      if (Math.hypot(dx, dy) < 4) return;

      let deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
      const prevNorm = targetNormRef.current;

      // Prevent crossing the bottom 6 o'clock dead zone from flipping min <-> max
      if (prevNorm > 0.85 && deg < START_ANGLE_DEG) {
        deg = END_ANGLE_DEG;
      } else if (prevNorm < 0.15 && deg > END_ANGLE_DEG) {
        deg = START_ANGLE_DEG;
      } else {
        deg = Math.max(START_ANGLE_DEG, Math.min(END_ANGLE_DEG, deg));
      }

      const norm = (deg - START_ANGLE_DEG) / SWEEP_DEG;
      commitValue(safeMin + norm * span);
    },
    [commitValue, safeMin, span],
  );

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.focus();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerIdRef.current = e.pointerId;
    setDragging(true);
    scrubFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    scrubFromPointer(e.clientX, e.clientY);
  };

  const finishDrag = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    activePointerIdRef.current = null;
    setDragging(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    const step = span >= 20 ? Math.max(1, Math.round(span / 50)) : span / 50;
    const coarse = span * 0.1;

    switch (e.key) {
      case 'ArrowUp':
      case 'ArrowRight':
        e.preventDefault();
        commitValue(value + step);
        break;
      case 'ArrowDown':
      case 'ArrowLeft':
        e.preventDefault();
        commitValue(value - step);
        break;
      case 'PageUp':
        e.preventDefault();
        commitValue(value + coarse);
        break;
      case 'PageDown':
        e.preventDefault();
        commitValue(value - coarse);
        break;
      case 'Home':
        e.preventDefault();
        commitValue(safeMin);
        break;
      case 'End':
        e.preventDefault();
        commitValue(safeMax);
        break;
    }
  };

  const trackArcPath = useMemo(
    () => describeArc(CX, CY, ARC_RADIUS, START_ANGLE_DEG, END_ANGLE_DEG),
    [],
  );

  const formattedValue = span >= 10 ? String(Math.round(value)) : value.toFixed(1);

  return (
    <div
      className={`inline-flex flex-col items-center rounded-xl border border-[#1E2230] bg-[#0F1117] px-6 py-5 shadow-xl select-none ${className}`}
    >
      <div className="mb-1 flex w-full items-center justify-between gap-4">
        <span className="font-mono text-[10.5px] font-medium tracking-wider text-[#9499A6] uppercase">
          {label}
        </span>
        <span className="font-mono text-[10px] text-[#636875]">ROTARY // 270 DEG</span>
      </div>

      <svg
        ref={svgRef}
        viewBox="0 0 240 240"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={safeMin}
        aria-valuemax={safeMax}
        aria-valuenow={value}
        aria-valuetext={`${formattedValue} ${unit}`.trim()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onKeyDown={handleKeyDown}
        className={`h-[212px] w-[212px] touch-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F1117] ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          ['--tw-ring-color' as string]: accentColor,
        }}
      >
        <defs>
          <radialGradient id={`${safeId}-knob`} cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#262C3D" />
            <stop offset="55%" stopColor="#141822" />
            <stop offset="100%" stopColor="#0A0C12" />
          </radialGradient>
          <radialGradient id={`${safeId}-bezel`} cx="50%" cy="50%" r="50%">
            <stop offset="70%" stopColor="#0A0B0E" />
            <stop offset="100%" stopColor="#161922" />
          </radialGradient>
        </defs>

        {/* Outer Bezel Well */}
        <circle
          cx={CX}
          cy={CY}
          r={110}
          fill={`url(#${safeId}-bezel)`}
          stroke="#1E2230"
          strokeWidth={1.25}
        />

        {/* Calibrated Tick Marks */}
        <g>
          {tickMarks.map((tick) => (
            <line
              key={`tick-${tick.idx}`}
              ref={(el) => {
                tickRefs.current[tick.idx] = el;
              }}
              x1={tick.p1.x.toFixed(2)}
              y1={tick.p1.y.toFixed(2)}
              x2={tick.p2.x.toFixed(2)}
              y2={tick.p2.y.toFixed(2)}
              stroke={tick.major ? '#4A5164' : '#2A2F40'}
              strokeWidth={tick.major ? 1.75 : 1.1}
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* Track Arc Background */}
        <path
          d={trackArcPath}
          fill="none"
          stroke="#1E2230"
          strokeWidth={5}
          strokeLinecap="round"
        />

        {/* Active Illuminated Value Arc */}
        <path
          ref={activeArcRef}
          fill="none"
          stroke={accentColor}
          strokeWidth={5}
          strokeLinecap="round"
        />

        {/* Machined Rotary Cap */}
        <circle
          cx={CX}
          cy={CY}
          r={64}
          fill={`url(#${safeId}-knob)`}
          stroke={dragging ? accentColor : '#2A2F40'}
          strokeWidth={1.5}
        />
        <circle
          cx={CX}
          cy={CY}
          r={56}
          fill="none"
          stroke="#1E2230"
          strokeWidth={1}
        />

        {/* Rotating Indicator Needle Group */}
        <g ref={needleGroupRef}>
          <line
            x1={CX}
            y1={CY - 28}
            x2={CX}
            y2={CY - 55}
            stroke="#ECEEF2"
            strokeWidth={2.4}
            strokeLinecap="round"
          />
          <circle cx={CX} cy={CY - 55} r={2.8} fill={accentColor} />
        </g>

        {/* Center Precision Cap */}
        <circle cx={CX} cy={CY} r={10} fill="#0F1117" stroke="#2A2F40" strokeWidth={1.25} />
        <circle cx={CX} cy={CY} r={3} fill={accentColor} fillOpacity={0.85} />

        {/* Min / Max Endpoint Scale Labels */}
        <text
          x="45"
          y="206"
          textAnchor="middle"
          fill="#636875"
          fontSize="10"
          className="font-mono tabular-nums pointer-events-none"
        >
          {safeMin}
        </text>
        <text
          x="195"
          y="206"
          textAnchor="middle"
          fill="#636875"
          fontSize="10"
          className="font-mono tabular-nums pointer-events-none"
        >
          {safeMax}
        </text>
      </svg>

      {/* Digital Readout Box */}
      <div className="mt-1 flex w-full items-center justify-between gap-3 rounded-md border border-[#1E2230] bg-[#0A0B0E] px-3 py-2">
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono text-[18px] font-semibold tabular-nums text-[#ECEEF2]">
            {formattedValue}
          </span>
          {unit && (
            <span className="font-mono text-[11px] text-[#9499A6]">{unit}</span>
          )}
        </div>
        <span className="font-mono text-[10px] text-[#636875]">
          {Math.round(targetNorm * 100)}%
        </span>
      </div>
    </div>
  );
};
