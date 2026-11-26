import React, { useEffect, useRef, useState } from 'react';
import { hexToRgbBytes } from '../webgl/shaderUtils';

export interface GlassCursorProps {
  /** Base optical lens diameter in CSS pixels */
  size?: number;
  /** Backdrop blur radius in CSS pixels */
  blurPx?: number;
  /** Spring responsiveness factor (0.05 to 0.45) */
  stiffness?: number;
  /** Magnetic attraction pull toward [data-cursor-magnetic] elements (0 to 0.75) */
  magneticStrength?: number;
  /** Optical rim highlight accent color */
  accentColor?: string;
  /** Render internal precision hairline crosshair inside the lens */
  showCrosshair?: boolean;
  /** Optional container ref scoping the cursor to a stage box */
  containerRef?: React.RefObject<HTMLElement | null>;
}

export const GlassCursor: React.FC<GlassCursorProps> = ({
  size = 48,
  blurPx = 8,
  stiffness = 0.2,
  magneticStrength = 0.4,
  accentColor = '#3B82F6',
  showCrosshair = true,
  containerRef,
}) => {
  const [coarsePointer, setCoarsePointer] = useState<boolean>(false);
  const [visible, setVisible] = useState<boolean>(false);
  const [lockedMagnetic, setLockedMagnetic] = useState<boolean>(false);
  const [hoverLabel, setHoverLabel] = useState<string>('');

  const lensRef = useRef<HTMLDivElement | null>(null);
  const chromaticRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    size,
    blurPx,
    stiffness,
    magneticStrength,
    accentColor,
    showCrosshair,
  });

  propsRef.current = {
    size,
    blurPx,
    stiffness,
    magneticStrength,
    accentColor,
    showCrosshair,
  };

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

    let width = targetContainer ? targetContainer.clientWidth : window.innerWidth;
    let height = targetContainer ? targetContainer.clientHeight : window.innerHeight;

    const motionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReducedMotion = Boolean(motionQuery?.matches);

    const state = {
      px: width * 0.5,
      py: height * 0.5,
      lx: width * 0.5,
      ly: height * 0.5,
      lw: Number.isFinite(propsRef.current.size) ? propsRef.current.size : 48,
      lh: Number.isFinite(propsRef.current.size) ? propsRef.current.size : 48,
      targetW: Number.isFinite(propsRef.current.size) ? propsRef.current.size : 48,
      targetH: Number.isFinite(propsRef.current.size) ? propsRef.current.size : 48,
      radius: (Number.isFinite(propsRef.current.size) ? propsRef.current.size : 48) * 0.5,
      targetRadius: (Number.isFinite(propsRef.current.size) ? propsRef.current.size : 48) * 0.5,
      vx: 0,
      vy: 0,
      pressed: false,
      active: false,
      magnetic: false,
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

    const toLocalCoords = (clientX: number, clientY: number) => {
      if (!targetContainer) return { x: clientX, y: clientY };
      const rect = targetContainer.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    let disposed = false;
    let rafId = 0;
    let lastTime = performance.now();

    const applyDomTransforms = () => {
      const pressScale = state.pressed ? 0.92 : 1;
      const speed = Math.hypot(state.vx, state.vy);
      const tiltAngle = Math.atan2(state.vy, state.vx) * (180 / Math.PI);
      const stretch =
        state.magnetic || isReducedMotion ? 0 : Math.min(0.14, speed * 0.00025);

      if (lensRef.current) {
        lensRef.current.style.width = `${state.lw.toFixed(1)}px`;
        lensRef.current.style.height = `${state.lh.toFixed(1)}px`;
        lensRef.current.style.borderRadius = `${state.radius.toFixed(1)}px`;
        lensRef.current.style.transform = `translate3d(${state.lx.toFixed(
          1,
        )}px, ${state.ly.toFixed(1)}px, 0) translate(-50%, -50%) scale(${(
          pressScale *
          (1 + stretch * 0.5)
        ).toFixed(3)}, ${(pressScale * (1 - stretch * 0.35)).toFixed(3)})`;
      }

      if (chromaticRef.current) {
        chromaticRef.current.style.transform = `rotate(${
          Number.isFinite(tiltAngle) ? tiltAngle.toFixed(1) : '0'
        }deg)`;
      }

      if (dotRef.current) {
        const dotScale = state.pressed ? 0.72 : 1;
        dotRef.current.style.transform = `translate3d(${state.px.toFixed(
          1,
        )}px, ${state.py.toFixed(1)}px, 0) translate(-50%, -50%) scale(${dotScale})`;
      }

      if (labelRef.current) {
        labelRef.current.style.transform = `translate3d(${(
          state.lx +
          state.lw * 0.5 +
          10
        ).toFixed(1)}px, ${(state.ly - 12).toFixed(1)}px, 0)`;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden) return;

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));

      const baseSize = Number.isFinite(propsRef.current.size)
        ? Math.max(18, propsRef.current.size)
        : 48;
      if (!state.magnetic) {
        state.targetW = baseSize;
        state.targetH = baseSize;
        state.targetRadius = baseSize * 0.5;
      }

      if (isReducedMotion) {
        state.lx = state.px;
        state.ly = state.py;
        state.lw = state.targetW;
        state.lh = state.targetH;
        state.radius = state.targetRadius;
        state.vx = 0;
        state.vy = 0;
        applyDomTransforms();
        return;
      }

      const rawK = Number.isFinite(propsRef.current.stiffness)
        ? propsRef.current.stiffness
        : 0.2;
      const k = Math.max(0.04, Math.min(0.48, rawK));
      const posAlpha = 1 - Math.pow(1 - k, dt * 60);
      const morphAlpha = 1 - Math.pow(1 - 0.24, dt * 60);

      const prevX = state.lx;
      const prevY = state.ly;

      state.lx += (state.px - state.lx) * posAlpha;
      state.ly += (state.py - state.ly) * posAlpha;
      state.lw += (state.targetW - state.lw) * morphAlpha;
      state.lh += (state.targetH - state.lh) * morphAlpha;
      state.radius += (state.targetRadius - state.radius) * morphAlpha;

      const safeDt = Math.max(dt, 0.001);
      state.vx = (state.lx - prevX) / safeDt;
      state.vy = (state.ly - prevY) / safeDt;

      applyDomTransforms();

      if (state.active && !document.hidden && !disposed) {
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

      const pos = toLocalCoords(pe.clientX, pe.clientY);
      const baseSize = Number.isFinite(propsRef.current.size)
        ? Math.max(18, propsRef.current.size)
        : 48;
      const magPull = Number.isFinite(propsRef.current.magneticStrength)
        ? Math.max(0, Math.min(0.85, propsRef.current.magneticStrength))
        : 0.4;

      let targetX = pos.x;
      let targetY = pos.y;
      let nextW = baseSize;
      let nextH = baseSize;
      let nextRadius = baseSize * 0.5;
      let nextMagnetic = false;
      let nextLabel = '';

      const targetEl = pe.target as HTMLElement | null;
      const magneticEl = targetEl?.closest?.('[data-cursor-magnetic]') as HTMLElement | null;
      const labelEl = targetEl?.closest?.('[data-cursor-label]') as HTMLElement | null;

      if (labelEl) {
        nextLabel = labelEl.getAttribute('data-cursor-label') ?? '';
      }

      if (magneticEl) {
        const mRect = magneticEl.getBoundingClientRect();
        const cRect = targetContainer
          ? targetContainer.getBoundingClientRect()
          : { left: 0, top: 0 };
        const centerX = mRect.left - cRect.left + mRect.width * 0.5;
        const centerY = mRect.top - cRect.top + mRect.height * 0.5;
        if (Number.isFinite(centerX) && Number.isFinite(centerY)) {
          targetX = pos.x + (centerX - pos.x) * magPull;
          targetY = pos.y + (centerY - pos.y) * magPull;
          nextW = mRect.width + 12;
          nextH = mRect.height + 12;
          const computedRadius = Number.parseFloat(
            window.getComputedStyle(magneticEl).borderRadius || '8',
          );
          nextRadius = Number.isFinite(computedRadius)
            ? Math.min(24, Math.max(6, computedRadius + 3))
            : 10;
          nextMagnetic = true;
        }
      }

      state.px = targetX;
      state.py = targetY;
      state.targetW = nextW;
      state.targetH = nextH;
      state.targetRadius = nextRadius;
      state.magnetic = nextMagnetic;

      if (!state.active) {
        state.active = true;
        state.lx = targetX;
        state.ly = targetY;
        setVisible(true);
      }
      setLockedMagnetic(nextMagnetic);
      setHoverLabel(nextLabel);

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
      state.magnetic = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      setVisible(false);
      setLockedMagnetic(false);
      setHoverLabel('');
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (state.active) {
        lastTime = performance.now();
        scheduleTick();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReducedMotion = e.matches;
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

  const [ar, ag, ab] = hexToRgbBytes(accentColor, [59, 130, 246]);
  const safeBlur = Number.isFinite(blurPx) ? Math.max(0, blurPx) : 8;
  const positioningClass = containerRef ? 'absolute inset-0' : 'fixed inset-0';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none z-40 overflow-hidden transition-opacity duration-150 ${positioningClass} ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Optical frosted glass lens */}
      <div
        ref={lensRef}
        className="absolute top-0 left-0 overflow-hidden transition-[border-color,box-shadow] duration-150"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: `${size * 0.5}px`,
          backdropFilter: `blur(${safeBlur}px) saturate(145%) brightness(1.08)`,
          WebkitBackdropFilter: `blur(${safeBlur}px) saturate(145%) brightness(1.08)`,
          background: lockedMagnetic
            ? `linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(${ar},${ag},${ab},0.08) 100%)`
            : `radial-gradient(circle at 30% 28%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.05) 48%, rgba(${ar},${ag},${ab},0.10) 100%)`,
          border: lockedMagnetic
            ? `1px solid rgba(${ar},${ag},${ab},0.72)`
            : '1px solid rgba(236, 238, 242, 0.34)',
          boxShadow: lockedMagnetic
            ? `inset 0 1px 1px rgba(255,255,255,0.32), 0 0 0 1px rgba(${ar},${ag},${ab},0.22), 0 10px 28px rgba(0,0,0,0.45)`
            : `inset 0 1px 1.5px rgba(255,255,255,0.42), inset 0 -1px 2px rgba(${ar},${ag},${ab},0.28), -1.5px 0 6px rgba(96,165,250,0.22), 1.5px 0 6px rgba(167,139,250,0.18), 0 8px 24px rgba(0,0,0,0.38)`,
        }}
      >
        {/* Subtle rotating chromatic dispersion ring */}
        <div
          ref={chromaticRef}
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{
            background: `conic-gradient(from 40deg, rgba(255,255,255,0.28), rgba(${ar},${ag},${ab},0.22), rgba(167,139,250,0.16), rgba(255,255,255,0.04), rgba(255,255,255,0.28))`,
            WebkitMask:
              'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
            padding: '1px',
            opacity: lockedMagnetic ? 0.45 : 0.85,
          }}
        />

        {/* Specular glass refraction glint */}
        <div
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{
            background:
              'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.04) 36%, transparent 62%)',
            opacity: lockedMagnetic ? 0.4 : 0.9,
          }}
        />

        {/* Optional precision hairline crosshair */}
        {showCrosshair && (
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-150"
            style={{ opacity: lockedMagnetic ? 0.14 : 0.72 }}
          >
            <span
              className="absolute h-px w-3.5"
              style={{ backgroundColor: 'rgba(236, 238, 242, 0.7)' }}
            />
            <span
              className="absolute h-3.5 w-px"
              style={{ backgroundColor: 'rgba(236, 238, 242, 0.7)' }}
            />
          </div>
        )}
      </div>

      {/* Crisp center tracking jewel */}
      <div
        ref={dotRef}
        className="absolute top-0 left-0 h-1.5 w-1.5 rounded-full transition-opacity duration-150"
        style={{
          backgroundColor: accentColor,
          boxShadow: `0 0 8px ${accentColor}`,
          opacity: lockedMagnetic ? 0 : 1,
        }}
      />

      {hoverLabel && (
        <div
          ref={labelRef}
          className="absolute top-0 left-0 rounded border border-[#2A2F40] bg-[#0F1117]/95 px-2 py-0.5 font-mono text-[10px] font-medium tracking-wide text-[#ECEEF2] shadow-md backdrop-blur-sm"
        >
          <span style={{ color: accentColor }}>{hoverLabel}</span>
        </div>
      )}
    </div>
  );
};
