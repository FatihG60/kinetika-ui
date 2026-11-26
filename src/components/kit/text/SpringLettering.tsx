import React, { useEffect, useMemo, useRef } from 'react';

export interface SpringLetteringProps {
  /** Headline text split into individual spring-driven characters */
  text?: string;
  /** Hooke spring stiffness constant (80 to 500) */
  stiffness?: number;
  /** Velocity damping coefficient (4 to 32) */
  damping?: number;
  /** Peak vertical hover lift height in CSS pixels */
  liftHeight?: number;
  /** Accent highlight color applied on peak vertical spring excursion */
  accentColor?: string;
  /** Incrementing key to fire a left-to-right spring wave impulse */
  replayKey?: number;
  /** Optional typography utility classes */
  className?: string;
}

interface CharBox {
  cx: number;
  cy: number;
}

interface ClickWave {
  originIdx: number;
  frontRadius: number;
  triggered: Uint8Array;
  strength: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const SpringLettering: React.FC<SpringLetteringProps> = ({
  text = 'SPRING LETTERING',
  stiffness = 280,
  damping = 14,
  liftHeight = 24,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const displayText = text.length > 0 ? text : 'SPRING LETTERING';
  const chars = useMemo(() => Array.from(displayText), [displayText]);

  const containerRef = useRef<HTMLSpanElement | null>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const triggerWaveRef = useRef<((originIdx: number, strength?: number) => void) | null>(null);

  const propsRef = useRef({
    stiffness,
    damping,
    liftHeight,
    accentColor,
  });
  propsRef.current = { stiffness, damping, liftHeight, accentColor };

  useEffect(() => {
    const count = chars.length;
    const container = containerRef.current;
    if (!container || count === 0) return undefined;

    const motionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReduced = Boolean(motionQuery?.matches);

    const posY = new Float32Array(count);
    const velY = new Float32Array(count);
    const tilt = new Float32Array(count);
    const velTilt = new Float32Array(count);
    let centers: CharBox[] = [];
    const waves: ClickWave[] = [];

    const pointer = {
      x: 0,
      y: 0,
      inside: false,
    };

    const resetDomStyles = () => {
      for (let i = 0; i < count; i += 1) {
        posY[i] = 0;
        velY[i] = 0;
        tilt[i] = 0;
        velTilt[i] = 0;
        const el = charRefs.current[i];
        if (el) {
          el.style.transform = '';
          el.style.color = '';
          el.style.textShadow = '';
        }
      }
    };

    const measureCenters = () => {
      centers = charRefs.current.slice(0, count).map((el) => {
        if (!el) return { cx: 0, cy: 0 };
        const rect = el.getBoundingClientRect();
        return {
          cx: rect.left + rect.width * 0.5,
          cy: rect.top + rect.height * 0.5,
        };
      });
    };

    measureCenters();

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const stepLoop = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden || isReduced) return;

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));

      const k = Number.isFinite(propsRef.current.stiffness)
        ? Math.max(60, Math.min(600, propsRef.current.stiffness))
        : 280;
      const c = Number.isFinite(propsRef.current.damping)
        ? Math.max(3, Math.min(40, propsRef.current.damping))
        : 14;
      const lift = Number.isFinite(propsRef.current.liftHeight)
        ? Math.max(4, Math.min(64, propsRef.current.liftHeight))
        : 24;
      const accent = propsRef.current.accentColor;

      // Advance outward click wave impulses
      for (let w = waves.length - 1; w >= 0; w -= 1) {
        const wave = waves[w];
        wave.frontRadius += 28 * dt;
        const maxIdxDist = Math.max(wave.originIdx, count - 1 - wave.originIdx);

        for (let i = 0; i < count; i += 1) {
          if (chars[i] === ' ' || wave.triggered[i]) continue;
          const idxDist = Math.abs(i - wave.originIdx);
          if (idxDist <= wave.frontRadius) {
            wave.triggered[i] = 1;
            const falloff = Math.max(0.28, 1 - idxDist / (count + 2));
            velY[i] -= (260 + lift * 10) * wave.strength * falloff;
            const side = i === wave.originIdx ? 0 : i < wave.originIdx ? -1 : 1;
            velTilt[i] += side * 95 * wave.strength * falloff;
          }
        }

        if (wave.frontRadius > maxIdxDist + 1) {
          waves.splice(w, 1);
        }
      }

      const subSteps = 3;
      const subDt = dt / subSteps;
      const hoverRadius = 92;
      let anyActive = waves.length > 0 || pointer.inside;

      for (let i = 0; i < count; i += 1) {
        if (chars[i] === ' ') continue;
        const el = charRefs.current[i];
        if (!el) continue;

        let targetY = 0;
        let targetTilt = 0;

        if (pointer.inside && centers[i]) {
          const dx = centers[i].cx - pointer.x;
          const dy = centers[i].cy - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < hoverRadius) {
            const norm = 1 - dist / hoverRadius;
            const eased = norm * norm;
            targetY = -lift * eased;
            targetTilt = Math.max(-14, Math.min(14, (dx / hoverRadius) * 18 * eased));
          }
        }

        for (let s = 0; s < subSteps; s += 1) {
          const ay = k * (targetY - posY[i]) - c * velY[i];
          velY[i] += ay * subDt;
          posY[i] += velY[i] * subDt;

          const at = k * 0.85 * (targetTilt - tilt[i]) - c * 1.15 * velTilt[i];
          velTilt[i] += at * subDt;
          tilt[i] += velTilt[i] * subDt;
        }

        const energy =
          Math.abs(posY[i] - targetY) +
          Math.abs(velY[i]) * 0.05 +
          Math.abs(tilt[i] - targetTilt);

        if (energy > 0.04) {
          anyActive = true;
        } else if (!pointer.inside && targetY === 0) {
          posY[i] = 0;
          velY[i] = 0;
          tilt[i] = 0;
          velTilt[i] = 0;
        }

        // Volume-preserving squash & stretch driven by vertical excursion and velocity
        const liftNorm = Math.max(-0.32, Math.min(0.32, -posY[i] / Math.max(12, lift) * 0.14));
        const velStretch = Math.max(-0.18, Math.min(0.18, -velY[i] * 0.00045));
        const scaleY = Math.max(0.72, Math.min(1.34, 1 + liftNorm + velStretch));
        const scaleX = 1 / Math.sqrt(scaleY);

        el.style.transform = `translate3d(0, ${posY[i].toFixed(2)}px, 0) rotate(${tilt[i].toFixed(
          2,
        )}deg) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;

        const activeRatio = Math.min(1, Math.abs(posY[i]) / Math.max(8, lift * 0.55));
        if (activeRatio > 0.22) {
          el.style.color = accent;
          el.style.textShadow = `0 6px 18px ${accent}55`;
        } else {
          el.style.color = '';
          el.style.textShadow = '';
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

    const spawnWave = (originIdx: number, strength = 1) => {
      if (isReduced) return;
      const clampedOrigin = Math.max(0, Math.min(count - 1, originIdx));
      waves.push({
        originIdx: clampedOrigin,
        frontRadius: 0,
        triggered: new Uint8Array(count),
        strength,
      });
      ensureRunning();
    };

    triggerWaveRef.current = spawnWave;

    const findNearestCharIndex = (clientX: number, clientY: number): number => {
      if (centers.length !== count) measureCenters();
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < count; i += 1) {
        if (chars[i] === ' ' || !centers[i]) continue;
        const d = Math.hypot(centers[i].cx - clientX, centers[i].cy - clientY);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      return bestIdx;
    };

    const onPointerEnter = (e: PointerEvent) => {
      measureCenters();
      if (Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.inside = true;
        ensureRunning();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
      if (centers.length !== count) measureCenters();
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.inside = true;
      ensureRunning();
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      ensureRunning();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
      measureCenters();
      const idx = findNearestCharIndex(e.clientX, e.clientY);
      spawnWave(idx, 1.1);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (pointer.inside || waves.length > 0) {
        ensureRunning();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReduced = e.matches;
      if (isReduced) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        resetDomStyles();
      }
    };

    const ro = new ResizeObserver(measureCenters);
    ro.observe(container);
    window.addEventListener('resize', measureCenters);
    container.addEventListener('pointerenter', onPointerEnter);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);
    container.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery?.addEventListener('change', onMotionChange);

    // Subtle entrance wave on mount
    if (!isReduced && !document.hidden) {
      spawnWave(0, 0.72);
    }

    return () => {
      disposed = true;
      triggerWaveRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', measureCenters);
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
      triggerWaveRef.current?.(0, 1.0);
    }
  }, [replayKey]);

  return (
    <span
      ref={containerRef}
      role="button"
      tabIndex={0}
      aria-label={`${displayText}. Hover or click to trigger spring wave.`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerWaveRef.current?.(Math.floor(chars.length * 0.5), 1.1);
        }
      }}
      className={`inline-flex cursor-pointer flex-wrap items-baseline outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${className}`}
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
            key={`ch-${idx}`}
            ref={(el) => {
              charRefs.current[idx] = el;
            }}
            aria-hidden="true"
            className="inline-block origin-[50%_85%] will-change-transform"
          >
            {char}
          </span>
        );
      })}
    </span>
  );
};
