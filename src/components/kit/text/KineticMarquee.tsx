import React, { useEffect, useMemo, useRef, useState } from 'react';

export interface KineticMarqueeProps {
  /** Array of phrase items repeated across marquee lanes */
  items?: string[];
  /** Base horizontal drift speed in CSS pixels per second */
  speed?: number;
  /** Horizontal spacing between items in pixels */
  gap?: number;
  /** Render a second counter-scrolling lane underneath */
  dualLane?: boolean;
  /** Smoothly decelerate lanes while pointer hovers */
  pauseOnHover?: boolean;
  /** Subtle angular skew in degrees (-12 to 12) */
  skewDeg?: number;
  /** Allow pointer drag-to-scrub with velocity inertia */
  draggable?: boolean;
  /** Accent color for geometric separator dots and drag indicator */
  accentColor?: string;
  /** Optional outer className */
  className?: string;
}

const DEFAULT_MARQUEE_ITEMS = [
  'DAMPED SPRINGS',
  'CANVAS 2D',
  'ZERO ALLOC RAF',
  'POINTER CAPTURE',
  'PERSPECTIVE DEPTH',
  'WEB AUDIO SYNTH',
  'STRICT TYPESCRIPT',
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const KineticMarquee: React.FC<KineticMarqueeProps> = ({
  items = DEFAULT_MARQUEE_ITEMS,
  speed = 56,
  gap = 28,
  dualLane = true,
  pauseOnHover = true,
  skewDeg = -3,
  draggable = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeItems = useMemo(
    () => (items.length > 0 ? items : DEFAULT_MARQUEE_ITEMS),
    [items],
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const topTrackRef = useRef<HTMLDivElement | null>(null);
  const bottomTrackRef = useRef<HTMLDivElement | null>(null);
  const topSetRef = useRef<HTMLDivElement | null>(null);
  const bottomSetRef = useRef<HTMLDivElement | null>(null);

  const hoveredRef = useRef<boolean>(false);
  const draggingRef = useRef<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const motionRef = useRef<{
    offsetTop: number;
    offsetBottom: number;
    velocityBoost: number;
    speedFactor: number;
    lastPointerX: number;
    topSetWidth: number;
    bottomSetWidth: number;
  }>({
    offsetTop: 0,
    offsetBottom: 0,
    velocityBoost: 0,
    speedFactor: 1,
    lastPointerX: 0,
    topSetWidth: 600,
    bottomSetWidth: 600,
  });

  useEffect(() => {
    const measure = () => {
      if (topSetRef.current) {
        motionRef.current.topSetWidth = Math.max(120, topSetRef.current.scrollWidth);
      }
      if (bottomSetRef.current) {
        motionRef.current.bottomSetWidth = Math.max(120, bottomSetRef.current.scrollWidth);
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    if (topSetRef.current) ro.observe(topSetRef.current);
    if (bottomSetRef.current) ro.observe(bottomSetRef.current);

    let rafId = 0;
    let lastTime = performance.now();
    const reduced = prefersReducedMotion();

    const wrapOffset = (val: number, period: number): number => {
      if (period <= 0) return 0;
      let mod = val % period;
      if (mod > 0) mod -= period;
      return mod;
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const m = motionRef.current;
      const targetFactor =
        draggingRef.current ? 0 : pauseOnHover && hoveredRef.current ? 0.14 : 1;
      m.speedFactor += (targetFactor - m.speedFactor) * 0.12;

      if (!document.hidden && !reduced) {
        const baseStep = speed * m.speedFactor * dt;
        const boostStep = m.velocityBoost * dt;

        m.offsetTop = wrapOffset(m.offsetTop - baseStep + boostStep, m.topSetWidth);
        m.offsetBottom = wrapOffset(m.offsetBottom + baseStep - boostStep * 0.75, m.bottomSetWidth);

        if (!draggingRef.current) {
          m.velocityBoost *= 0.92;
          if (Math.abs(m.velocityBoost) < 0.5) m.velocityBoost = 0;
        }
      }

      if (topTrackRef.current) {
        topTrackRef.current.style.transform = `translate3d(${m.offsetTop.toFixed(2)}px, 0, 0)`;
      }
      if (bottomTrackRef.current) {
        bottomTrackRef.current.style.transform = `translate3d(${m.offsetBottom.toFixed(2)}px, 0, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [speed, gap, dualLane, pauseOnHover, safeItems]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggable) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    setIsDragging(true);
    motionRef.current.lastPointerX = e.clientX;
    motionRef.current.velocityBoost = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggable || !draggingRef.current) return;
    const dx = e.clientX - motionRef.current.lastPointerX;
    motionRef.current.lastPointerX = e.clientX;

    const m = motionRef.current;
    const wrap = (val: number, period: number) => {
      let mod = val % period;
      if (mod > 0) mod -= period;
      return mod;
    };

    m.offsetTop = wrap(m.offsetTop + dx, m.topSetWidth);
    m.offsetBottom = wrap(m.offsetBottom - dx * 0.75, m.bottomSetWidth);
    m.velocityBoost = Math.max(-720, Math.min(720, dx * 32));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const renderLaneItems = (laneKey: string, refAttach?: React.RefObject<HTMLDivElement | null>) => (
    <div
      ref={refAttach}
      className="flex shrink-0 items-center"
      style={{ gap: `${gap}px`, paddingRight: `${gap}px` }}
    >
      {safeItems.map((item, idx) => (
        <div key={`${laneKey}-${idx}`} className="flex shrink-0 items-center" style={{ gap: `${gap}px` }}>
          <span className="whitespace-nowrap font-mono text-[17px] font-semibold tracking-wider text-[#ECEEF2] sm:text-[20px]">
            {item}
          </span>
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 rotate-45 rounded-[1px]"
            style={{ backgroundColor: accentColor }}
          />
        </div>
      ))}
    </div>
  );

  return (
    <div
      ref={containerRef}
      onPointerEnter={() => {
        hoveredRef.current = true;
      }}
      onPointerLeave={() => {
        hoveredRef.current = false;
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative flex w-full flex-col justify-center gap-4 overflow-hidden rounded-lg border border-[#1E2230] bg-[#0B0D13] py-10 select-none touch-pan-y ${
        draggable ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
      } ${className}`}
      style={{
        WebkitMaskImage:
          'linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%)',
        maskImage:
          'linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%)',
      }}
    >
      {/* Top Lane */}
      <div style={{ transform: `skewX(${skewDeg}deg)` }} className="w-full overflow-hidden">
        <div ref={topTrackRef} className="flex w-max items-center will-change-transform">
          {renderLaneItems('top-a', topSetRef)}
          {renderLaneItems('top-b')}
          {renderLaneItems('top-c')}
        </div>
      </div>

      {/* Counter-scrolling Bottom Lane */}
      {dualLane && (
        <div
          style={{ transform: `skewX(${skewDeg}deg)` }}
          className="w-full overflow-hidden opacity-75"
        >
          <div ref={bottomTrackRef} className="flex w-max items-center will-change-transform">
            {renderLaneItems('bot-a', bottomSetRef)}
            {renderLaneItems('bot-b')}
            {renderLaneItems('bot-c')}
          </div>
        </div>
      )}
    </div>
  );
};
