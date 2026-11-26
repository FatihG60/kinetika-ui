import React, { useEffect, useMemo, useRef, useState } from 'react';

export interface ArcCursorProps {
  /** Base orbital arc radius around pointer center in CSS pixels */
  radius?: number;
  /** Angular span of each opposing segmented arc in degrees (40 to 150) */
  arcSpanDeg?: number;
  /** Frame-rate-independent spring following stiffness (0.05 to 0.45) */
  stiffness?: number;
  /** Accent color for primary arcs, center dot, and velocity readout */
  accentColor?: string;
  /** Display live velocity telemetry badge alongside the cursor */
  showVelocity?: boolean;
  /** Optional container ref scoping the cursor to a stage box */
  containerRef?: React.RefObject<HTMLElement | null>;
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const startRad = ((startDeg - 90) * Math.PI) / 180;
  const endRad = ((endDeg - 90) * Math.PI) / 180;
  const x0 = cx + r * Math.cos(startRad);
  const y0 = cy + r * Math.sin(startRad);
  const x1 = cx + r * Math.cos(endRad);
  const y1 = cy + r * Math.sin(endRad);
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(
    2,
  )} 0 ${largeArc} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export const ArcCursor: React.FC<ArcCursorProps> = ({
  radius = 22,
  arcSpanDeg = 108,
  stiffness = 0.2,
  accentColor = '#3B82F6',
  showVelocity = true,
  containerRef,
}) => {
  const [coarsePointer, setCoarsePointer] = useState<boolean>(false);
  const [visible, setVisible] = useState<boolean>(false);
  const [pressedUi, setPressedUi] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const outerArcsRef = useRef<SVGGElement | null>(null);
  const innerArcsRef = useRef<SVGGElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const hudRef = useRef<HTMLDivElement | null>(null);
  const hudTextRef = useRef<HTMLSpanElement | null>(null);

  const safeRadius = Number.isFinite(radius) ? Math.max(12, Math.min(48, radius)) : 22;
  const safeSpan = Number.isFinite(arcSpanDeg) ? Math.max(30, Math.min(160, arcSpanDeg)) : 108;

  const propsRef = useRef({
    radius: safeRadius,
    stiffness,
    showVelocity,
  });
  propsRef.current = { radius: safeRadius, stiffness, showVelocity };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(pointer: coarse)');
    setCoarsePointer(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setCoarsePointer(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (coarsePointer) return undefined;

    const targetContainer = containerRef?.current ?? null;
    const listenTarget: HTMLElement | Window = targetContainer ?? window;

    let width = targetContainer ? Math.max(1, targetContainer.clientWidth) : window.innerWidth;
    let height = targetContainer ? Math.max(1, targetContainer.clientHeight) : window.innerHeight;

    const motionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReduced = Boolean(motionQuery?.matches);

    const state = {
      px: width * 0.5,
      py: height * 0.5,
      lx: width * 0.5,
      ly: height * 0.5,
      vx: 0,
      vy: 0,
      outerAngle: 0,
      innerAngle: 0,
      tighten: 1,
      targetTighten: 1,
      speedSmoothed: 0,
      pressed: false,
      magnetic: false,
      active: false,
    };

    const syncBounds = () => {
      if (targetContainer) {
        const rect = targetContainer.getBoundingClientRect();
        width = Math.max(1, Math.floor(rect.width || targetContainer.clientWidth));
        height = Math.max(1, Math.floor(rect.height || targetContainer.clientHeight));
      } else {
        width = Math.max(1, window.innerWidth);
        height = Math.max(1, window.innerHeight);
      }
    };

    syncBounds();
    const ro = targetContainer ? new ResizeObserver(syncBounds) : null;
    if (ro && targetContainer) ro.observe(targetContainer);
    if (!targetContainer) window.addEventListener('resize', syncBounds);

    const toLocal = (clientX: number, clientY: number) => {
      if (!targetContainer) return { x: clientX, y: clientY };
      const rect = targetContainer.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const applyDom = () => {
      const expand = 1 + Math.min(0.28, state.speedSmoothed / 2400);
      const scale = state.tighten * (state.pressed ? 1 : expand);

      if (stageRef.current) {
        stageRef.current.style.transform = `translate3d(${state.lx.toFixed(1)}px, ${state.ly.toFixed(
          1,
        )}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      }

      if (outerArcsRef.current) {
        outerArcsRef.current.setAttribute(
          'transform',
          `rotate(${state.outerAngle.toFixed(2)} 50 50)`,
        );
      }

      if (innerArcsRef.current) {
        innerArcsRef.current.setAttribute(
          'transform',
          `rotate(${state.innerAngle.toFixed(2)} 50 50)`,
        );
      }

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${state.px.toFixed(1)}px, ${state.py.toFixed(
          1,
        )}px, 0) translate(-50%, -50%) scale(${state.pressed ? 0.72 : 1})`;
      }

      if (hudRef.current && hudTextRef.current && propsRef.current.showVelocity) {
        const curR = propsRef.current.radius * scale;
        const offset = curR + 14;
        const flipX = state.lx > width - 155;
        const flipY = state.ly > height - 48;
        const hx = flipX ? state.lx - offset - 110 : state.lx + offset;
        const hy = flipY ? state.ly - offset - 16 : state.ly + offset * 0.5;
        hudRef.current.style.transform = `translate3d(${hx.toFixed(1)}px, ${hy.toFixed(1)}px, 0)`;
        hudTextRef.current.textContent = state.pressed
          ? `LOCK ${Math.round(state.speedSmoothed)} px/s`
          : `V ${String(Math.round(state.speedSmoothed)).padStart(4, '0')} px/s`;
      }
    };

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden) return;

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));

      if (isReduced) {
        state.lx = state.px;
        state.ly = state.py;
        state.speedSmoothed = 0;
        state.tighten = state.pressed ? 0.76 : 1;
        applyDom();
        return;
      }

      const rawK = Number.isFinite(propsRef.current.stiffness) ? propsRef.current.stiffness : 0.2;
      const k = Math.max(0.05, Math.min(0.48, rawK));
      const posAlpha = 1 - Math.pow(1 - k, dt * 60);
      const tightAlpha = 1 - Math.pow(1 - 0.28, dt * 60);

      const prevLx = state.lx;
      const prevLy = state.ly;
      state.lx += (state.px - state.lx) * posAlpha;
      state.ly += (state.py - state.ly) * posAlpha;

      const safeDt = Math.max(dt, 0.001);
      const instVx = (state.lx - prevLx) / safeDt;
      const instVy = (state.ly - prevLy) / safeDt;
      const velAlpha = 1 - Math.pow(1 - 0.24, dt * 60);
      state.vx += (instVx - state.vx) * velAlpha;
      state.vy += (instVy - state.vy) * velAlpha;

      const speed = Math.hypot(state.vx, state.vy);
      state.speedSmoothed += (speed - state.speedSmoothed) * velAlpha;

      state.targetTighten = state.pressed ? 0.72 : state.magnetic ? 1.18 : 1;
      state.tighten += (state.targetTighten - state.tighten) * tightAlpha;

      // Dual SVG arcs accelerate rotation smoothly with pointer velocity
      const spinSign = state.vx >= -20 ? 1 : -1;
      const outerRate = (26 + Math.min(480, state.speedSmoothed * 0.45)) * spinSign;
      const innerRate = (-38 - Math.min(540, state.speedSmoothed * 0.55)) * spinSign;

      state.outerAngle = (state.outerAngle + outerRate * dt + 3600) % 360;
      state.innerAngle = (state.innerAngle + innerRate * dt + 3600) % 360;

      applyDom();

      const deltaDist = Math.hypot(state.px - state.lx, state.py - state.ly);
      if (
        (state.active || deltaDist > 0.2 || state.speedSmoothed > 4) &&
        !document.hidden &&
        !disposed
      ) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const scheduleTick = () => {
      if (disposed || document.hidden || rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: Event) => {
      const pe = e as PointerEvent;
      if (!Number.isFinite(pe.clientX) || !Number.isFinite(pe.clientY)) return;
      const pos = toLocal(pe.clientX, pe.clientY);

      let tx = pos.x;
      let ty = pos.y;
      let nextMag = false;

      const targetEl = pe.target as HTMLElement | null;
      const magEl = targetEl?.closest?.('[data-cursor-magnetic]') as HTMLElement | null;
      if (magEl) {
        const mRect = magEl.getBoundingClientRect();
        const cRect = targetContainer
          ? targetContainer.getBoundingClientRect()
          : { left: 0, top: 0 };
        const cx = mRect.left - cRect.left + mRect.width * 0.5;
        const cy = mRect.top - cRect.top + mRect.height * 0.5;
        if (Number.isFinite(cx) && Number.isFinite(cy)) {
          tx = pos.x + (cx - pos.x) * 0.28;
          ty = pos.y + (cy - pos.y) * 0.28;
          nextMag = true;
        }
      }

      state.px = tx;
      state.py = ty;
      state.magnetic = nextMag;

      if (!state.active) {
        state.active = true;
        state.lx = tx;
        state.ly = ty;
        setVisible(true);
      }
      scheduleTick();
    };

    const onPointerDown = () => {
      state.pressed = true;
      setPressedUi(true);
      scheduleTick();
    };

    const onPointerUp = () => {
      if (!state.pressed) return;
      state.pressed = false;
      setPressedUi(false);
      if (state.active) scheduleTick();
    };

    const onPointerLeave = () => {
      state.active = false;
      state.pressed = false;
      state.magnetic = false;
      setVisible(false);
      setPressedUi(false);
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (state.active) {
        scheduleTick();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReduced = e.matches;
      if (state.active) scheduleTick();
    };

    listenTarget.addEventListener('pointermove', onPointerMove);
    listenTarget.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery?.addEventListener('change', onMotionChange);
    if (targetContainer) {
      targetContainer.addEventListener('pointerleave', onPointerLeave);
    }

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro?.disconnect();
      if (!targetContainer) window.removeEventListener('resize', syncBounds);
      listenTarget.removeEventListener('pointermove', onPointerMove);
      listenTarget.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery?.removeEventListener('change', onMotionChange);
      if (targetContainer) {
        targetContainer.removeEventListener('pointerleave', onPointerLeave);
      }
    };
  }, [coarsePointer, containerRef]);

  const svgPaths = useMemo(() => {
    const halfSpan = safeSpan * 0.5;
    const outerA = describeArc(50, 50, 44, -halfSpan, halfSpan);
    const outerB = describeArc(50, 50, 44, 180 - halfSpan, 180 + halfSpan);

    const innerSpan = Math.max(24, safeSpan * 0.62);
    const innerHalf = innerSpan * 0.5;
    const innerA = describeArc(50, 50, 31, 90 - innerHalf, 90 + innerHalf);
    const innerB = describeArc(50, 50, 31, 270 - innerHalf, 270 + innerHalf);

    return { outerA, outerB, innerA, innerB };
  }, [safeSpan]);

  if (coarsePointer) return null;

  const boxSize = Math.round(safeRadius * 2.4);
  const positioningClass = containerRef ? 'absolute inset-0' : 'fixed inset-0';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none z-40 overflow-hidden transition-opacity duration-150 ${positioningClass} ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Dual Segmented SVG Arc Reticle */}
      <div
        ref={stageRef}
        className="absolute top-0 left-0 will-change-transform"
        style={{ width: `${boxSize}px`, height: `${boxSize}px` }}
      >
        <svg
          width={boxSize}
          height={boxSize}
          viewBox="0 0 100 100"
          className="block h-full w-full overflow-visible"
        >
          {/* Outer Primary Segmented Arcs */}
          <g ref={outerArcsRef}>
            <path
              d={svgPaths.outerA}
              fill="none"
              stroke={accentColor}
              strokeWidth={pressedUi ? 4.2 : 3.2}
              strokeLinecap="round"
            />
            <path
              d={svgPaths.outerB}
              fill="none"
              stroke={accentColor}
              strokeWidth={pressedUi ? 4.2 : 3.2}
              strokeLinecap="round"
            />
            <circle cx="50" cy="6" r="2.2" fill="#ECEEF2" />
            <circle cx="50" cy="94" r="2.2" fill="#ECEEF2" />
          </g>

          {/* Inner Counter-Rotating Vernier Arcs */}
          <g ref={innerArcsRef}>
            <path
              d={svgPaths.innerA}
              fill="none"
              stroke="#ECEEF2"
              strokeOpacity="0.65"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d={svgPaths.innerB}
              fill="none"
              stroke="#ECEEF2"
              strokeOpacity="0.65"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <line x1="14" y1="50" x2="21" y2="50" stroke={accentColor} strokeWidth="1.8" />
            <line x1="79" y1="50" x2="86" y2="50" stroke={accentColor} strokeWidth="1.8" />
          </g>
        </svg>
      </div>

      {/* Exact Center Precision Pointer Core */}
      <div
        ref={dotRef}
        className="absolute top-0 left-0 h-2 w-2 rounded-full border border-[#ECEEF2] will-change-transform"
        style={{
          backgroundColor: accentColor,
          boxShadow: `0 0 10px ${accentColor}`,
        }}
      />

      {/* Velocity Telemetry Badge */}
      {showVelocity && (
        <div
          ref={hudRef}
          className="absolute top-0 left-0 rounded border border-[#2A2F40] bg-[#0F1117]/95 px-2 py-0.5 font-mono text-[9.5px] whitespace-nowrap tabular-nums text-[#ECEEF2] shadow-md"
        >
          <span ref={hudTextRef} style={{ color: pressedUi ? accentColor : '#9499A6' }}>
            V 0000 px/s
          </span>
        </div>
      )}
    </div>
  );
};
