import React, { useEffect, useId, useRef, useState } from 'react';
import { Crosshair, Lock, Radar, ScanLine } from 'lucide-react';

export interface FrameBorderProps {
  /** Length of each traveling perimeter laser trace segment in pixels */
  traceLength?: number;
  /** Perimeter travel speed multiplier */
  speed?: number;
  /** Length of the L-shaped corner registration brackets in pixels */
  cornerSize?: number;
  /** Accent color for laser traces, corner brackets, and active reticle */
  accentColor?: string;
  /** Optional inner frame content */
  children?: React.ReactNode;
  /** Optional outer container className */
  className?: string;
}

interface FrameDimensions {
  width: number;
  height: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function computeRoundedRectPerimeter(w: number, h: number, r: number): number {
  const safeW = Math.max(20, w);
  const safeH = Math.max(20, h);
  const clampedR = Math.min(r, safeW * 0.5, safeH * 0.5);
  return 2 * (safeW - 2 * clampedR) + 2 * (safeH - 2 * clampedR) + 2 * Math.PI * clampedR;
}

export const FrameBorder: React.FC<FrameBorderProps> = ({
  traceLength = 120,
  speed = 1.0,
  cornerSize = 16,
  accentColor = '#3B82F6',
  children,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const traceGlowARef = useRef<SVGRectElement | null>(null);
  const traceCoreARef = useRef<SVGRectElement | null>(null);
  const traceTipARef = useRef<SVGRectElement | null>(null);
  const traceGlowBRef = useRef<SVGRectElement | null>(null);
  const traceCoreBRef = useRef<SVGRectElement | null>(null);
  const traceTipBRef = useRef<SVGRectElement | null>(null);
  const bracketGroupRef = useRef<SVGGElement | null>(null);

  const [size, setSize] = useState<FrameDimensions>({ width: 460, height: 248 });
  const [locked, setLocked] = useState<boolean>(false);
  const [isBoosted, setIsBoosted] = useState<boolean>(false);

  const speedRef = useRef<number>(speed);
  const traceLenRef = useRef<number>(traceLength);
  const sizeRef = useRef<FrameDimensions>(size);
  const lockedRef = useRef<boolean>(locked);
  const hoverTargetRef = useRef<number>(0);

  useEffect(() => {
    speedRef.current = speed;
    traceLenRef.current = traceLength;
  }, [speed, traceLength]);

  useEffect(() => {
    lockedRef.current = locked;
  }, [locked]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const updateSize = (w: number, h: number) => {
      const nextW = Math.max(120, Math.round(w));
      const nextH = Math.max(100, Math.round(h));
      sizeRef.current = { width: nextW, height: nextH };
      setSize((prev) => (prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH }));
    };

    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      updateSize(rect.width, rect.height);
    }

    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box && box.width > 0 && box.height > 0) {
        updateSize(box.width, box.height);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let reduced = prefersReducedMotion();
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
    };
    mql?.addEventListener('change', onMotionChange);

    let distance = 0;
    let boost = 0;
    let rafId = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      if (lastTime === 0) lastTime = now;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const { width, height } = sizeRef.current;
      const rx = 8;
      const perimeter = computeRoundedRectPerimeter(width - 2, height - 2, rx);
      const safePerimeter = Math.max(80, perimeter);

      const stepScale = Number.isFinite(dt) && dt > 0 ? Math.min(2, dt * 60) : 1;
      const boostLerp = 1 - Math.pow(0.84, stepScale);
      boost += (hoverTargetRef.current - boost) * boostLerp;

      if (!reduced && !lockedRef.current) {
        const vel = Math.max(0.1, speedRef.current) * 115 * (1 + boost * 1.15);
        distance = (distance + dt * vel) % safePerimeter;
      }

      const segLen = Math.max(24, Math.min(safePerimeter * 0.42, traceLenRef.current));
      const tipLen = Math.max(6, Math.min(20, segLen * 0.16));
      const dashA = `${segLen.toFixed(1)} ${(safePerimeter - segLen).toFixed(1)}`;
      const dashTip = `${tipLen.toFixed(1)} ${(safePerimeter - tipLen).toFixed(1)}`;

      const offsetA = -distance;
      const offsetB = -((distance + safePerimeter * 0.5) % safePerimeter);
      const tipOffsetA = -((distance + segLen - tipLen) % safePerimeter);
      const tipOffsetB = -((distance + safePerimeter * 0.5 + segLen - tipLen) % safePerimeter);

      const glowOpacity = (0.2 + boost * 0.28).toFixed(3);
      const coreOpacity = (0.8 + boost * 0.2).toFixed(3);

      const applyTrace = (
        glowEl: SVGRectElement | null,
        coreEl: SVGRectElement | null,
        tipEl: SVGRectElement | null,
        offset: number,
        tipOffset: number,
      ) => {
        if (glowEl) {
          glowEl.style.strokeDasharray = dashA;
          glowEl.style.strokeDashoffset = offset.toFixed(2);
          glowEl.style.opacity = glowOpacity;
        }
        if (coreEl) {
          coreEl.style.strokeDasharray = dashA;
          coreEl.style.strokeDashoffset = offset.toFixed(2);
          coreEl.style.opacity = coreOpacity;
        }
        if (tipEl) {
          tipEl.style.strokeDasharray = dashTip;
          tipEl.style.strokeDashoffset = tipOffset.toFixed(2);
          tipEl.style.opacity = (0.7 + boost * 0.3).toFixed(3);
        }
      };

      applyTrace(traceGlowARef.current, traceCoreARef.current, traceTipARef.current, offsetA, tipOffsetA);
      applyTrace(traceGlowBRef.current, traceCoreBRef.current, traceTipBRef.current, offsetB, tipOffsetB);

      if (bracketGroupRef.current) {
        bracketGroupRef.current.style.opacity = (0.55 + boost * 0.45).toFixed(3);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      mql?.removeEventListener('change', onMotionChange);
    };
  }, []);

  const w = size.width;
  const h = size.height;
  const clampedCorner = Math.max(6, Math.min(32, cornerSize));
  const perimeter = Math.round(computeRoundedRectPerimeter(w - 2, h - 2, 8));
  const activeVelocity = Math.round(speed * 115 * (isBoosted ? 2.15 : 1));

  return (
    <div
      ref={containerRef}
      onPointerEnter={() => {
        hoverTargetRef.current = 1;
        setIsBoosted(true);
      }}
      onPointerLeave={() => {
        hoverTargetRef.current = 0;
        setIsBoosted(false);
      }}
      className={`relative w-full max-w-[480px] rounded-lg bg-[#0F1117] p-6 select-none ${className}`}
    >
      {/* Architectural SVG Perimeter Frame & Traveling Laser Traces */}
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        className="pointer-events-none absolute inset-0 overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <filter id={`laser-blur-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.2" />
          </filter>
        </defs>

        {/* Base Hairline Perimeter */}
        <rect
          x="1"
          y="1"
          width={Math.max(10, w - 2)}
          height={Math.max(10, h - 2)}
          rx="8"
          stroke="#1E2230"
          strokeWidth="1"
        />

        {/* Laser Trace A */}
        <rect
          ref={traceGlowARef}
          x="1"
          y="1"
          width={Math.max(10, w - 2)}
          height={Math.max(10, h - 2)}
          rx="8"
          stroke={accentColor}
          strokeWidth="3.5"
          strokeLinecap="round"
          filter={`url(#laser-blur-${uid})`}
        />
        <rect
          ref={traceCoreARef}
          x="1"
          y="1"
          width={Math.max(10, w - 2)}
          height={Math.max(10, h - 2)}
          rx="8"
          stroke={accentColor}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <rect
          ref={traceTipARef}
          x="1"
          y="1"
          width={Math.max(10, w - 2)}
          height={Math.max(10, h - 2)}
          rx="8"
          stroke="#ECEEF2"
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        {/* Laser Trace B (Opposing Phase) */}
        <rect
          ref={traceGlowBRef}
          x="1"
          y="1"
          width={Math.max(10, w - 2)}
          height={Math.max(10, h - 2)}
          rx="8"
          stroke={accentColor}
          strokeWidth="3.5"
          strokeLinecap="round"
          filter={`url(#laser-blur-${uid})`}
        />
        <rect
          ref={traceCoreBRef}
          x="1"
          y="1"
          width={Math.max(10, w - 2)}
          height={Math.max(10, h - 2)}
          rx="8"
          stroke={accentColor}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <rect
          ref={traceTipBRef}
          x="1"
          y="1"
          width={Math.max(10, w - 2)}
          height={Math.max(10, h - 2)}
          rx="8"
          stroke="#ECEEF2"
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        {/* Corner Registration Brackets */}
        <g ref={bracketGroupRef} stroke={isBoosted ? accentColor : '#636875'} strokeWidth="1.6">
          {/* Top-Left */}
          <path d={`M 1 ${1 + clampedCorner} V 1 H ${1 + clampedCorner}`} />
          {/* Top-Right */}
          <path d={`M ${w - 1 - clampedCorner} 1 H ${w - 1} V ${1 + clampedCorner}`} />
          {/* Bottom-Left */}
          <path d={`M 1 ${h - 1 - clampedCorner} V ${h - 1} H ${1 + clampedCorner}`} />
          {/* Bottom-Right */}
          <path d={`M ${w - 1 - clampedCorner} ${h - 1} H ${w - 1} V ${h - 1 - clampedCorner}`} />
        </g>

        {/* Corner Fiducial Nodes */}
        <g fill={isBoosted ? accentColor : '#2A2F40'}>
          <circle cx="1" cy="1" r="1.8" />
          <circle cx={w - 1} cy="1" r="1.8" />
          <circle cx="1" cy={h - 1} r="1.8" />
          <circle cx={w - 1} cy={h - 1} r="1.8" />
        </g>
      </svg>

      {/* Inner Architectural Module Content */}
      <div className="relative z-10">
        {children ?? (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]">
                  <Crosshair className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.5} />
                </span>
                <div>
                  <div className="font-mono text-[10px] tracking-wider text-[#636875]">
                    BOUNDARY // CAD-09
                  </div>
                  <h3 className="text-[14.5px] font-semibold tracking-tight text-[#ECEEF2]">
                    Perimeter Scan Gate
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setLocked((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
              >
                {locked ? (
                  <>
                    <Lock className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
                    <span>PAUSED</span>
                  </>
                ) : (
                  <>
                    <ScanLine className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
                    <span>{isBoosted ? 'BOOSTED' : 'TRACING'}</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-md border border-[#1E2230] bg-[#0A0B0E] px-3 py-2">
                <div className="font-mono text-[9.5px] text-[#636875]">PERIMETER</div>
                <div className="mt-0.5 font-mono text-[12.5px] font-semibold tabular-nums text-[#ECEEF2]">
                  {perimeter} px
                </div>
              </div>
              <div className="rounded-md border border-[#1E2230] bg-[#0A0B0E] px-3 py-2">
                <div className="font-mono text-[9.5px] text-[#636875]">TRACE VEL</div>
                <div className="mt-0.5 font-mono text-[12.5px] font-semibold tabular-nums text-[#ECEEF2]">
                  {locked ? '0' : activeVelocity} px/s
                </div>
              </div>
              <div className="rounded-md border border-[#1E2230] bg-[#0A0B0E] px-3 py-2">
                <div className="font-mono text-[9.5px] text-[#636875]">BRACKET</div>
                <div className="mt-0.5 font-mono text-[12.5px] font-semibold tabular-nums text-[#ECEEF2]">
                  {clampedCorner} px
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#1E2230] pt-3 font-mono text-[10.5px] text-[#636875]">
              <span className="flex items-center gap-1.5">
                <Radar className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
                <span>Hover frame to engage 2.15x trace boost</span>
              </span>
              <span style={{ color: accentColor }}>2x LASER</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
