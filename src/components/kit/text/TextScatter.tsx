import React, { useEffect, useMemo, useRef } from 'react';

export interface TextScatterProps {
  /** Headline split into physics-simulated character bodies */
  text?: string;
  /** Impulse strength applied when brushing or clicking characters */
  scatterForce?: number;
  /** Hooke spring restoring stiffness returning characters to baseline */
  stiffness?: number;
  /** Velocity damping factor controlling oscillation decay */
  damping?: number;
  /** Accent highlight color applied to displaced characters */
  accentColor?: string;
  /** Incrementing key to trigger a radial center scatter burst */
  replayKey?: number;
  /** Optional typography and layout utility classes */
  className?: string;
}

interface CharCenter {
  cx: number;
  cy: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function deterministicUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export const TextScatter: React.FC<TextScatterProps> = ({
  text = 'SCATTER PHYSICS',
  scatterForce = 240,
  stiffness = 220,
  damping = 14,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const displayText = text.length > 0 ? text : 'SCATTER PHYSICS';
  const chars = useMemo(() => Array.from(displayText), [displayText]);

  const containerRef = useRef<HTMLSpanElement | null>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const burstFnRef = useRef<((clientX: number | null, clientY: number | null, scale?: number) => void) | null>(
    null,
  );

  const propsRef = useRef({
    scatterForce,
    stiffness,
    damping,
    accentColor,
  });
  propsRef.current = { scatterForce, stiffness, damping, accentColor };

  useEffect(() => {
    const count = chars.length;
    const container = containerRef.current;
    if (!container || count === 0) return undefined;

    const motionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReduced = Boolean(motionQuery?.matches);

    const posX = new Float32Array(count);
    const posY = new Float32Array(count);
    const velX = new Float32Array(count);
    const velY = new Float32Array(count);
    const rot = new Float32Array(count);
    const velRot = new Float32Array(count);

    let centers: CharCenter[] = [];
    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const pointer = {
      x: 0,
      y: 0,
      hasPrev: false,
    };

    const resetDom = () => {
      for (let i = 0; i < count; i += 1) {
        posX[i] = 0;
        posY[i] = 0;
        velX[i] = 0;
        velY[i] = 0;
        rot[i] = 0;
        velRot[i] = 0;
        const el = charRefs.current[i];
        if (el) {
          el.style.transform = '';
          el.style.color = '';
          el.style.textShadow = '';
        }
      }
    };

    // Measure resting centers using offsetLeft/offsetTop so active CSS transforms do not skew hit testing
    const measureRestingCenters = () => {
      const containerRect = container.getBoundingClientRect();
      centers = charRefs.current.slice(0, count).map((el) => {
        if (!el) return { cx: 0, cy: 0 };
        if (el.offsetParent === container) {
          return {
            cx: containerRect.left + el.offsetLeft + el.offsetWidth * 0.5,
            cy: containerRect.top + el.offsetTop + el.offsetHeight * 0.5,
          };
        }
        const rect = el.getBoundingClientRect();
        return {
          cx: rect.left + rect.width * 0.5,
          cy: rect.top + rect.height * 0.5,
        };
      });
    };

    measureRestingCenters();

    const stepLoop = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden || isReduced) return;

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));

      const k = Number.isFinite(propsRef.current.stiffness)
        ? Math.max(60, Math.min(600, propsRef.current.stiffness))
        : 220;
      const c = Number.isFinite(propsRef.current.damping)
        ? Math.max(2, Math.min(40, propsRef.current.damping))
        : 14;
      const accent = propsRef.current.accentColor;

      const subSteps = 3;
      const subDt = dt / subSteps;
      let anyActive = false;

      for (let i = 0; i < count; i += 1) {
        if (chars[i] === ' ') continue;
        const el = charRefs.current[i];
        if (!el) continue;

        for (let s = 0; s < subSteps; s += 1) {
          const ax = -k * posX[i] - c * velX[i];
          const ay = -k * posY[i] - c * velY[i];
          const arot = -(k * 0.85) * rot[i] - c * 1.1 * velRot[i];

          velX[i] += ax * subDt;
          velY[i] += ay * subDt;
          velRot[i] += arot * subDt;

          posX[i] += velX[i] * subDt;
          posY[i] += velY[i] * subDt;
          rot[i] += velRot[i] * subDt;
        }

        // Guard extreme numerical excursions
        posX[i] = Math.max(-280, Math.min(280, posX[i]));
        posY[i] = Math.max(-220, Math.min(220, posY[i]));
        rot[i] = Math.max(-360, Math.min(360, rot[i]));

        const energy =
          Math.abs(posX[i]) +
          Math.abs(posY[i]) +
          Math.abs(rot[i]) * 0.25 +
          (Math.abs(velX[i]) + Math.abs(velY[i]) + Math.abs(velRot[i])) * 0.04;

        if (energy > 0.08) {
          anyActive = true;
          el.style.transform = `translate3d(${posX[i].toFixed(2)}px, ${posY[i].toFixed(2)}px, 0) rotate(${rot[i].toFixed(2)}deg)`;
          const disp = Math.hypot(posX[i], posY[i]);
          if (disp > 10 || Math.abs(rot[i]) > 14) {
            el.style.color = accent;
            el.style.textShadow = `0 6px 18px ${accent}55`;
          } else {
            el.style.color = '';
            el.style.textShadow = '';
          }
        } else {
          posX[i] = 0;
          posY[i] = 0;
          velX[i] = 0;
          velY[i] = 0;
          rot[i] = 0;
          velRot[i] = 0;
          if (el.style.transform !== '') el.style.transform = '';
          if (el.style.color !== '') el.style.color = '';
          if (el.style.textShadow !== '') el.style.textShadow = '';
        }
      }

      if (anyActive && !document.hidden && !disposed) {
        rafId = requestAnimationFrame(stepLoop);
      }
    };

    const ensureRunning = () => {
      if (disposed || document.hidden || isReduced || rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(stepLoop);
    };

    const triggerBurst = (clientX: number | null, clientY: number | null, scale = 1) => {
      if (isReduced) return;
      measureRestingCenters();

      const force = Number.isFinite(propsRef.current.scatterForce)
        ? Math.max(40, Math.min(600, propsRef.current.scatterForce))
        : 240;

      const containerRect = container.getBoundingClientRect();
      const originX =
        clientX !== null && Number.isFinite(clientX)
          ? clientX
          : containerRect.left + containerRect.width * 0.5;
      const originY =
        clientY !== null && Number.isFinite(clientY)
          ? clientY
          : containerRect.top + containerRect.height * 0.5;

      for (let i = 0; i < count; i += 1) {
        if (chars[i] === ' ' || !centers[i]) continue;
        const dx = centers[i].cx - originX;
        const dy = centers[i].cy - originY;
        const dist = Math.hypot(dx, dy);

        const jitterA = deterministicUnit(i + 1) - 0.5;
        const jitterB = deterministicUnit(i * 3 + 7) - 0.5;
        const angle = dist > 4 ? Math.atan2(dy, dx) + jitterA * 0.85 : (jitterA * Math.PI * 2);
        const falloff = Math.max(0.45, 1.15 - dist / 460);
        const speed = force * (1.8 + Math.abs(jitterB) * 1.4) * falloff * scale;

        velX[i] += Math.cos(angle) * speed;
        velY[i] += Math.sin(angle) * speed - force * 0.65 * scale;
        const spinDir = dx >= 0 ? 1 : -1;
        velRot[i] += spinDir * (force * 2.4 + Math.abs(jitterA) * 520) * falloff * scale;
      }

      ensureRunning();
    };

    burstFnRef.current = triggerBurst;

    const onPointerEnter = (e: PointerEvent) => {
      measureRestingCenters();
      if (Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.hasPrev = true;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isReduced || !Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
      if (centers.length !== count) measureRestingCenters();

      if (!pointer.hasPrev) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.hasPrev = true;
        return;
      }

      const moveDx = e.clientX - pointer.x;
      const moveDy = e.clientY - pointer.y;
      pointer.x = e.clientX;
      pointer.y = e.clientY;

      const moveDist = Math.hypot(moveDx, moveDy);
      if (moveDist < 1.2) return;

      const force = Number.isFinite(propsRef.current.scatterForce)
        ? Math.max(40, Math.min(600, propsRef.current.scatterForce))
        : 240;
      const brushRadius = 78;
      const swipeStrength = Math.min(1.5, moveDist / 14);
      const dirMoveX = moveDx / moveDist;
      const dirMoveY = moveDy / moveDist;

      let disturbed = false;
      for (let i = 0; i < count; i += 1) {
        if (chars[i] === ' ' || !centers[i]) continue;
        const cx = centers[i].cx + posX[i] * 0.45;
        const cy = centers[i].cy + posY[i] * 0.45;
        const rx = cx - e.clientX;
        const ry = cy - e.clientY;
        const dist = Math.hypot(rx, ry);

        if (dist < brushRadius) {
          const proximity = 1 - dist / brushRadius;
          const eased = proximity * proximity;
          const nx = dist > 1 ? rx / dist : dirMoveX;
          const ny = dist > 1 ? ry / dist : dirMoveY;

          const impulse = force * 0.95 * eased * swipeStrength;
          velX[i] += (nx * 0.55 + dirMoveX * 0.85) * impulse;
          velY[i] += (ny * 0.55 + dirMoveY * 0.85) * impulse;

          // Cross-product torque gives organic rotational momentum from brush direction
          const torque = nx * dirMoveY - ny * dirMoveX;
          velRot[i] += torque * force * 2.2 * eased * swipeStrength;
          disturbed = true;
        }
      }

      if (disturbed) {
        ensureRunning();
      }
    };

    const onPointerLeave = () => {
      pointer.hasPrev = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
      triggerBurst(e.clientX, e.clientY, 1.05);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        let active = false;
        for (let i = 0; i < count; i += 1) {
          if (Math.abs(posX[i]) + Math.abs(posY[i]) + Math.abs(velX[i]) + Math.abs(velY[i]) > 0.1) {
            active = true;
            break;
          }
        }
        if (active) ensureRunning();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReduced = e.matches;
      if (isReduced) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        resetDom();
      }
    };

    const ro = new ResizeObserver(measureRestingCenters);
    ro.observe(container);
    window.addEventListener('resize', measureRestingCenters);
    container.addEventListener('pointerenter', onPointerEnter);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);
    container.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery?.addEventListener('change', onMotionChange);

    if (!isReduced && !document.hidden) {
      triggerBurst(null, null, 0.72);
    }

    return () => {
      disposed = true;
      burstFnRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', measureRestingCenters);
      container.removeEventListener('pointerenter', onPointerEnter);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery?.removeEventListener('change', onMotionChange);
    };
  }, [chars]);

  useEffect(() => {
    if (replayKey > 0 && !prefersReducedMotion()) {
      burstFnRef.current?.(null, null, 1.05);
    }
  }, [replayKey]);

  return (
    <span
      ref={containerRef}
      role="button"
      tabIndex={0}
      aria-label={`${displayText}. Brush or click to scatter letters.`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          burstFnRef.current?.(null, null, 1.05);
        }
      }}
      className={`relative inline-flex cursor-pointer flex-wrap items-baseline justify-center outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${className}`}
    >
      {chars.map((char, idx) => {
        if (char === ' ') {
          return (
            <span key={`sp-${idx}`} aria-hidden="true" className="inline-block w-[0.34em]">
              &nbsp;
            </span>
          );
        }
        return (
          <span
            key={`sc-${idx}`}
            ref={(el) => {
              charRefs.current[idx] = el;
            }}
            aria-hidden="true"
            className="inline-block origin-center will-change-transform"
          >
            {char}
          </span>
        );
      })}
    </span>
  );
};
