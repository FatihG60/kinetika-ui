import React, { useEffect, useRef, useState } from 'react';

export interface GyroscopeCursorProps {
  /** Outer gimbal ring diameter in CSS pixels */
  size?: number;
  /** Spring tracking stiffness (0.05 to 0.45) */
  stiffness?: number;
  /** Velocity-to-3D-tilt sensitivity multiplier (0.2 to 2.0) */
  tiltSensitivity?: number;
  /** Accent color for active gimbal arcs, telemetry, and focus jewel */
  accentColor?: string;
  /** Render live pitch/roll/velocity HUD tag beside the cursor */
  showTelemetry?: boolean;
  /** Optional container ref scoping the cursor to a stage box */
  containerRef?: React.RefObject<HTMLElement | null>;
}

export const GyroscopeCursor: React.FC<GyroscopeCursorProps> = ({
  size = 52,
  stiffness = 0.18,
  tiltSensitivity = 1.0,
  accentColor = '#3B82F6',
  showTelemetry = true,
  containerRef,
}) => {
  const [coarsePointer, setCoarsePointer] = useState<boolean>(false);
  const [visible, setVisible] = useState<boolean>(false);
  const [magnetic, setMagnetic] = useState<boolean>(false);

  const gimbalStageRef = useRef<HTMLDivElement | null>(null);
  const outerRingRef = useRef<HTMLDivElement | null>(null);
  const innerRingRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const hudRef = useRef<HTMLDivElement | null>(null);
  const hudTextRef = useRef<HTMLSpanElement | null>(null);

  const propsRef = useRef({
    size,
    stiffness,
    tiltSensitivity,
    showTelemetry,
  });
  propsRef.current = { size, stiffness, tiltSensitivity, showTelemetry };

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
      pitch: 0,
      roll: 0,
      spin: 0,
      scale: 1,
      targetScale: 1,
      pressed: false,
      active: false,
    };

    const syncBounds = () => {
      if (targetContainer) {
        const rect = targetContainer.getBoundingClientRect();
        width = Math.max(1, Math.floor(rect.width));
        height = Math.max(1, Math.floor(rect.height));
      } else {
        width = window.innerWidth;
        height = window.innerHeight;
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

    const applyDom = (speedPx: number) => {
      const pressMul = state.pressed ? 0.88 : 1;
      const curScale = state.scale * pressMul;

      if (gimbalStageRef.current) {
        gimbalStageRef.current.style.transform = `translate3d(${state.lx.toFixed(
          1,
        )}px, ${state.ly.toFixed(1)}px, 0) translate(-50%, -50%) scale(${curScale.toFixed(3)})`;
      }

      if (outerRingRef.current) {
        outerRingRef.current.style.transform = `rotateX(${state.pitch.toFixed(
          2,
        )}deg) rotateY(${state.roll.toFixed(2)}deg)`;
      }

      if (innerRingRef.current) {
        const innerPitch = (-state.pitch * 0.72).toFixed(2);
        const innerRoll = (state.roll * 1.28).toFixed(2);
        innerRingRef.current.style.transform = `rotateX(${innerPitch}deg) rotateY(${innerRoll}deg) rotateZ(${state.spin.toFixed(
          2,
        )}deg)`;
      }

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${state.px.toFixed(1)}px, ${state.py.toFixed(
          1,
        )}px, 0) translate(-50%, -50%) scale(${state.pressed ? 0.7 : 1})`;
      }

      if (hudRef.current && hudTextRef.current && propsRef.current.showTelemetry) {
        const ringSize = Number.isFinite(propsRef.current.size) ? propsRef.current.size : 52;
        const offset = ringSize * 0.5 * curScale + 10;
        const flipX = state.lx > width - 165;
        const flipY = state.ly > height - 55;
        const hx = flipX ? state.lx - offset - 134 : state.lx + offset;
        const hy = flipY ? state.ly - offset - 18 : state.ly + offset * 0.55;
        hudRef.current.style.transform = `translate3d(${hx.toFixed(1)}px, ${hy.toFixed(1)}px, 0)`;
        hudTextRef.current.textContent = `P ${state.pitch >= 0 ? '+' : ''}${Math.round(
          state.pitch,
        )}°  R ${state.roll >= 0 ? '+' : ''}${Math.round(state.roll)}°  ${Math.round(speedPx)}`;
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
        state.pitch = 0;
        state.roll = 0;
        state.spin = 0;
        state.scale = state.targetScale;
        applyDom(0);
        return;
      }

      const rawK = Number.isFinite(propsRef.current.stiffness) ? propsRef.current.stiffness : 0.18;
      const k = Math.max(0.04, Math.min(0.48, rawK));
      const posAlpha = 1 - Math.pow(1 - k, dt * 60);
      const tiltAlpha = 1 - Math.pow(1 - 0.22, dt * 60);
      const morphAlpha = 1 - Math.pow(1 - 0.18, dt * 60);

      const prevX = state.lx;
      const prevY = state.ly;

      state.lx += (state.px - state.lx) * posAlpha;
      state.ly += (state.py - state.ly) * posAlpha;
      state.scale += (state.targetScale - state.scale) * morphAlpha;

      const safeDt = Math.max(dt, 0.001);
      const instVx = (state.lx - prevX) / safeDt;
      const instVy = (state.ly - prevY) / safeDt;

      state.vx += (instVx - state.vx) * tiltAlpha;
      state.vy += (instVy - state.vy) * tiltAlpha;

      const sens = Number.isFinite(propsRef.current.tiltSensitivity)
        ? Math.max(0.1, Math.min(2.5, propsRef.current.tiltSensitivity))
        : 1.0;
      const maxAngle = Math.min(60, 44 * sens);

      const targetRoll = Math.tanh((state.vx * sens) / 720) * maxAngle;
      const targetPitch = -Math.tanh((state.vy * sens) / 720) * maxAngle;

      state.roll += (targetRoll - state.roll) * tiltAlpha;
      state.pitch += (targetPitch - state.pitch) * tiltAlpha;

      const speed = Math.hypot(state.vx, state.vy);
      state.spin = (state.spin + (22 + Math.min(180, speed * 0.18)) * dt) % 360;

      applyDom(speed);

      const energy =
        Math.abs(state.px - state.lx) +
        Math.abs(state.py - state.ly) +
        Math.abs(state.pitch) +
        Math.abs(state.roll);

      if ((state.active || energy > 0.15) && !document.hidden && !disposed) {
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
          tx = pos.x + (cx - pos.x) * 0.3;
          ty = pos.y + (cy - pos.y) * 0.3;
          nextMag = true;
        }
      }

      state.px = tx;
      state.py = ty;
      state.targetScale = nextMag ? 1.24 : 1;

      if (!state.active) {
        state.active = true;
        state.lx = tx;
        state.ly = ty;
        setVisible(true);
      }
      setMagnetic(nextMag);
      scheduleTick();
    };

    const onPointerDown = () => {
      state.pressed = true;
      scheduleTick();
    };

    const onPointerUp = () => {
      state.pressed = false;
      if (state.active) scheduleTick();
    };

    const onPointerLeave = () => {
      state.active = false;
      state.targetScale = 1;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      setVisible(false);
      setMagnetic(false);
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
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery?.removeEventListener('change', onMotionChange);
      if (targetContainer) {
        targetContainer.removeEventListener('pointerleave', onPointerLeave);
      }
    };
  }, [coarsePointer, containerRef]);

  if (coarsePointer) return null;

  const safeSize = Number.isFinite(size) ? Math.max(28, Math.min(96, size)) : 52;
  const innerSize = Math.round(safeSize * 0.64);
  const positioningClass = containerRef ? 'absolute inset-0' : 'fixed inset-0';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none z-40 overflow-hidden transition-opacity duration-150 ${positioningClass} ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* 3D Perspective Dual-Gimbal Stage */}
      <div
        ref={gimbalStageRef}
        className="absolute top-0 left-0 flex items-center justify-center will-change-transform"
        style={{
          width: `${safeSize}px`,
          height: `${safeSize}px`,
          perspective: '420px',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Outer Gimbal Ring */}
        <div
          ref={outerRingRef}
          className="absolute inset-0 will-change-transform"
          style={{ transformStyle: 'preserve-3d' }}
        >
          <svg
            width={safeSize}
            height={safeSize}
            viewBox="0 0 100 100"
            className="block h-full w-full overflow-visible"
          >
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke={magnetic ? accentColor : '#2A2F40'}
              strokeWidth="2.2"
            />
            <path
              d="M 50 4 A 46 46 0 0 1 96 50"
              fill="none"
              stroke={accentColor}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M 50 96 A 46 46 0 0 1 4 50"
              fill="none"
              stroke={accentColor}
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Gimbal trunnion ticks */}
            <line x1="50" y1="0" x2="50" y2="9" stroke="#ECEEF2" strokeWidth="2" />
            <line x1="50" y1="91" x2="50" y2="100" stroke="#ECEEF2" strokeWidth="2" />
            <line x1="0" y1="50" x2="9" y2="50" stroke="#9499A6" strokeWidth="1.5" />
            <line x1="91" y1="50" x2="100" y2="50" stroke="#9499A6" strokeWidth="1.5" />
          </svg>
        </div>

        {/* Inner Counter-Coupled Gimbal Ring */}
        <div
          ref={innerRingRef}
          className="absolute flex items-center justify-center will-change-transform"
          style={{
            width: `${innerSize}px`,
            height: `${innerSize}px`,
            transformStyle: 'preserve-3d',
          }}
        >
          <svg
            width={innerSize}
            height={innerSize}
            viewBox="0 0 100 100"
            className="block h-full w-full"
          >
            <circle
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke="#ECEEF2"
              strokeOpacity="0.45"
              strokeWidth="2"
              strokeDasharray="16 12"
            />
            <circle cx="50" cy="6" r="3.5" fill={accentColor} />
            <circle cx="50" cy="94" r="3.5" fill={accentColor} />
          </svg>
        </div>
      </div>

      {/* Exact pointer core reticle */}
      <div
        ref={dotRef}
        className="absolute top-0 left-0 h-2 w-2 rounded-full border border-[#ECEEF2] will-change-transform"
        style={{
          backgroundColor: accentColor,
          boxShadow: `0 0 10px ${accentColor}`,
        }}
      />

      {showTelemetry && (
        <div
          ref={hudRef}
          className="absolute top-0 left-0 rounded border border-[#2A2F40] bg-[#0F1117]/95 px-2 py-0.5 font-mono text-[9.5px] whitespace-nowrap tabular-nums text-[#9499A6] shadow-md"
        >
          <span ref={hudTextRef}>P +0°  R +0°  0</span>
        </div>
      )}
    </div>
  );
};
