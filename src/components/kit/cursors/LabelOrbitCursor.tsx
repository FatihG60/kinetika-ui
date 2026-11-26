import React, { useEffect, useId, useMemo, useRef, useState } from 'react';

export interface LabelOrbitCursorProps {
  /** Phrase tiled along the circular SVG orbital textPath */
  label?: string;
  /** Base orbital circle radius in CSS pixels */
  orbitRadius?: number;
  /** Angular rotation speed multiplier */
  spinSpeed?: number;
  /** Spring tracking responsiveness (0.05 to 0.45) */
  stiffness?: number;
  /** Accent color for core reticle, guide ticks, and active magnetic state */
  accentColor?: string;
  /** Optional container ref scoping the cursor inside a stage element */
  containerRef?: React.RefObject<HTMLElement | null>;
}

export const LabelOrbitCursor: React.FC<LabelOrbitCursorProps> = ({
  label = 'EXPLORE • INSPECT •',
  orbitRadius = 38,
  spinSpeed = 1.0,
  stiffness = 0.18,
  accentColor = '#3B82F6',
  containerRef,
}) => {
  const rawId = useId();
  const safePathId = useMemo(
    () => `kinetika-orbit-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`,
    [rawId],
  );

  const [coarsePointer, setCoarsePointer] = useState<boolean>(false);
  const [visible, setVisible] = useState<boolean>(false);
  const [magneticActive, setMagneticActive] = useState<boolean>(false);
  const [targetTag, setTargetTag] = useState<string>('');

  const orbitRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const tagRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    orbitRadius,
    spinSpeed,
    stiffness,
  });
  propsRef.current = { orbitRadius, spinSpeed, stiffness };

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
      angle: 0,
      scale: 1,
      targetScale: 1,
      speedMul: 1,
      targetSpeedMul: 1,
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

    const applyTransforms = () => {
      const pressMul = state.pressed ? 0.88 : 1;
      if (orbitRef.current) {
        orbitRef.current.style.transform = `translate3d(${state.lx.toFixed(1)}px, ${state.ly.toFixed(
          1,
        )}px, 0) translate(-50%, -50%) rotate(${state.angle.toFixed(2)}deg) scale(${(
          state.scale * pressMul
        ).toFixed(3)})`;
      }
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${state.px.toFixed(1)}px, ${state.py.toFixed(
          1,
        )}px, 0) translate(-50%, -50%) scale(${state.pressed ? 0.72 : 1})`;
      }
      if (tagRef.current) {
        const r = Number.isFinite(propsRef.current.orbitRadius)
          ? Math.max(20, propsRef.current.orbitRadius)
          : 38;
        const yOff = state.ly - r * state.scale - 22;
        tagRef.current.style.transform = `translate3d(${state.lx.toFixed(1)}px, ${yOff.toFixed(
          1,
        )}px, 0) translateX(-50%)`;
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
        state.scale = state.targetScale;
        applyTransforms();
        return;
      }

      const rawK = Number.isFinite(propsRef.current.stiffness) ? propsRef.current.stiffness : 0.18;
      const k = Math.max(0.04, Math.min(0.48, rawK));
      const posAlpha = 1 - Math.pow(1 - k, dt * 60);
      const morphAlpha = 1 - Math.pow(1 - 0.16, dt * 60);

      state.lx += (state.px - state.lx) * posAlpha;
      state.ly += (state.py - state.ly) * posAlpha;
      state.scale += (state.targetScale - state.scale) * morphAlpha;
      state.speedMul += (state.targetSpeedMul - state.speedMul) * morphAlpha;

      const spin = Number.isFinite(propsRef.current.spinSpeed) ? propsRef.current.spinSpeed : 1.0;
      state.angle = (state.angle + spin * 42 * state.speedMul * dt) % 360;

      applyTransforms();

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
      const pos = toLocal(pe.clientX, pe.clientY);

      let tx = pos.x;
      let ty = pos.y;
      let nextMag = false;
      let nextTag = '';

      const targetEl = pe.target as HTMLElement | null;
      const magEl = targetEl?.closest?.('[data-cursor-magnetic]') as HTMLElement | null;
      const labelEl = targetEl?.closest?.('[data-cursor-label]') as HTMLElement | null;

      if (labelEl) {
        nextTag = labelEl.getAttribute('data-cursor-label') ?? '';
      }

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
      state.targetScale = nextMag ? 1.28 : 1;
      state.targetSpeedMul = nextMag ? 2.25 : 1;

      if (!state.active) {
        state.active = true;
        state.lx = tx;
        state.ly = ty;
        setVisible(true);
      }
      setMagneticActive(nextMag);
      setTargetTag(nextTag);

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
      state.targetSpeedMul = 1;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      setVisible(false);
      setMagneticActive(false);
      setTargetTag('');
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

  const safeRadius = Number.isFinite(orbitRadius) ? Math.max(22, Math.min(84, orbitRadius)) : 38;
  const svgSize = Math.ceil(safeRadius * 2 + 34);
  const center = svgSize * 0.5;
  const circlePathD = `M ${center},${center + safeRadius} A ${safeRadius},${safeRadius} 0 1,1 ${center + 0.01},${center + safeRadius} Z`;
  const circumference = 2 * Math.PI * safeRadius;

  const { displayOrbitText, fontSize } = useMemo(() => {
    const activePhrase = targetTag.trim().length > 0 ? targetTag.trim() : label.trim();
    const base = activePhrase.length > 0 ? activePhrase : 'EXPLORE • INSPECT';
    const clean = base.replace(/[•/]+$/g, '').trim();
    const unit = `${clean} • `;
    const baseFontSize = Math.max(7.5, Math.min(10.5, safeRadius * 0.23));
    const charAdvance = baseFontSize * 0.74;
    const maxChars = Math.max(8, Math.floor((circumference * 0.92) / charAdvance));
    const reps = Math.max(1, Math.floor(maxChars / unit.length));
    const joined = Array.from({ length: reps }, () => unit).join('').trim();
    const fitFontSize =
      joined.length * charAdvance > circumference * 0.92
        ? Math.max(6.2, (circumference * 0.9) / (joined.length * 0.74))
        : baseFontSize;
    return {
      displayOrbitText: joined,
      fontSize: Number(fitFontSize.toFixed(2)),
    };
  }, [label, targetTag, circumference, safeRadius]);

  if (coarsePointer) return null;

  const positioningClass = containerRef ? 'absolute inset-0' : 'fixed inset-0';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none z-40 overflow-hidden transition-opacity duration-150 ${positioningClass} ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Orbiting circular SVG textPath badge */}
      <div
        ref={orbitRef}
        className="absolute top-0 left-0 will-change-transform"
        style={{ width: `${svgSize}px`, height: `${svgSize}px` }}
      >
        <svg width={svgSize} height={svgSize} viewBox={`0 0 ${svgSize} ${svgSize}`}>
          <defs>
            <path id={safePathId} d={circlePathD} fill="none" />
          </defs>

          {/* Outer guide ring */}
          <circle
            cx={center}
            cy={center}
            r={safeRadius - 7}
            fill="none"
            stroke={magneticActive ? accentColor : '#2A2F40'}
            strokeWidth={1}
            strokeDasharray="2 4"
            opacity={magneticActive ? 0.9 : 0.65}
          />

          {/* 4 cardinal perimeter pips */}
          {[0, 90, 180, 270].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const px = center + Math.cos(rad) * (safeRadius - 7);
            const py = center + Math.sin(rad) * (safeRadius - 7);
            return (
              <circle
                key={`pip-${deg}`}
                cx={px}
                cy={py}
                r={1.5}
                fill={accentColor}
                opacity={magneticActive ? 1 : 0.55}
              />
            );
          })}

          <text
            fill={magneticActive ? '#FFFFFF' : '#ECEEF2'}
            fontSize={fontSize}
            fontWeight={600}
            letterSpacing="0.12em"
            className="font-mono uppercase"
          >
            <textPath
              href={`#${safePathId}`}
              startOffset="50%"
              textAnchor="middle"
            >
              {displayOrbitText}
            </textPath>
          </text>
        </svg>
      </div>

      {/* Exact pointer center jewel */}
      <div
        ref={dotRef}
        className="absolute top-0 left-0 h-2 w-2 rounded-full border border-[#ECEEF2] transition-colors duration-150 will-change-transform"
        style={{
          backgroundColor: accentColor,
          boxShadow: `0 0 10px ${accentColor}`,
        }}
      />

      {targetTag && (
        <div
          ref={tagRef}
          className="absolute top-0 left-0 rounded border border-[#2A2F40] bg-[#0F1117]/95 px-2 py-0.5 font-mono text-[9.5px] font-medium tracking-wider whitespace-nowrap uppercase shadow-md"
          style={{ color: accentColor }}
        >
          {targetTag}
        </div>
      )}
    </div>
  );
};
