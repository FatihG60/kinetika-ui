import React, { useEffect, useMemo, useRef } from 'react';

export interface WaveTypeProps {
  /** Headline string driven by a continuous sinusoidal RAF wave */
  text?: string;
  /** Base vertical oscillation amplitude in CSS pixels */
  amplitude?: number;
  /** Spatial angular frequency (radians per character step) */
  frequency?: number;
  /** Wave angular propagation speed in radians per second */
  speed?: number;
  /** Accent highlight color applied on wave crests and pointer amplification */
  accentColor?: string;
  /** Optional typography and layout utility classes */
  className?: string;
}

interface CharCenter {
  cx: number;
  cy: number;
}

export const WaveType: React.FC<WaveTypeProps> = ({
  text = 'HARMONIC WAVEFORM',
  amplitude = 14,
  frequency = 0.45,
  speed = 2.5,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const displayText = text.length > 0 ? text : 'HARMONIC WAVEFORM';
  const chars = useMemo(() => Array.from(displayText), [displayText]);

  const containerRef = useRef<HTMLSpanElement | null>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const pulseBoostRef = useRef<(() => void) | null>(null);

  const propsRef = useRef({
    amplitude,
    frequency,
    speed,
    accentColor,
  });
  propsRef.current = { amplitude, frequency, speed, accentColor };

  useEffect(() => {
    const count = chars.length;
    const container = containerRef.current;
    if (!container || count === 0) return undefined;

    const motionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReduced = Boolean(motionQuery?.matches);

    const pointerGain = new Float32Array(count);
    let centers: CharCenter[] = [];
    let phase = 0;
    let clickBoost = 0;
    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const pointer = {
      x: 0,
      y: 0,
      inside: false,
    };

    const resetDom = () => {
      for (let i = 0; i < count; i += 1) {
        pointerGain[i] = 0;
        const el = charRefs.current[i];
        if (el) {
          el.style.transform = '';
          el.style.color = '';
          el.style.textShadow = '';
        }
      }
    };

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

      const safeAmp = Number.isFinite(propsRef.current.amplitude)
        ? Math.max(0, Math.min(60, propsRef.current.amplitude))
        : 14;
      const safeFreq = Number.isFinite(propsRef.current.frequency)
        ? Math.max(0.05, Math.min(2.0, propsRef.current.frequency))
        : 0.45;
      const safeSpeed = Number.isFinite(propsRef.current.speed)
        ? Math.max(0, Math.min(12, propsRef.current.speed))
        : 2.5;
      const accent = propsRef.current.accentColor;

      phase += dt * safeSpeed;
      clickBoost *= Math.exp(-dt * 4.5);
      if (clickBoost < 0.005) clickBoost = 0;

      const influenceRadius = 96;
      const lerpAlpha = Math.min(1, dt * 11);

      for (let i = 0; i < count; i += 1) {
        if (chars[i] === ' ') continue;
        const el = charRefs.current[i];
        if (!el) continue;

        let targetGain = 0;
        if (pointer.inside && centers[i]) {
          const dx = centers[i].cx - pointer.x;
          const dy = centers[i].cy - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < influenceRadius * influenceRadius * 2.2) {
            targetGain = Math.exp(-distSq / (2 * (influenceRadius * 0.52) * (influenceRadius * 0.52)));
          }
        }

        pointerGain[i] += (targetGain - pointerGain[i]) * lerpAlpha;

        const theta = i * safeFreq - phase;
        const localAmp = safeAmp * (1 + pointerGain[i] * 1.15 + clickBoost * 0.85);
        const y = Math.sin(theta) * localAmp;
        const tilt = Math.cos(theta) * Math.min(16, localAmp * 0.42);
        const scale = 1 + Math.max(0, Math.sin(theta)) * (pointerGain[i] * 0.14 + clickBoost * 0.08);

        el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) rotate(${tilt.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

        const crest = Math.max(0, -Math.sin(theta)); // Top peak (negative y = upward crest)
        if (crest > 0.68 || pointerGain[i] > 0.32) {
          el.style.color = accent;
          el.style.textShadow = `0 6px 16px ${accent}55`;
        } else {
          el.style.color = '';
          el.style.textShadow = '';
        }
      }

      if (!disposed && !document.hidden && !isReduced) {
        rafId = requestAnimationFrame(stepLoop);
      }
    };

    const startLoop = () => {
      if (disposed || document.hidden || isReduced || rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(stepLoop);
    };

    pulseBoostRef.current = () => {
      if (!isReduced) {
        clickBoost = 1.0;
        startLoop();
      }
    };

    const onPointerEnter = (e: PointerEvent) => {
      measureRestingCenters();
      if (Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.inside = true;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
      if (centers.length !== count) measureRestingCenters();
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.inside = true;
    };

    const onPointerLeave = () => {
      pointer.inside = false;
    };

    const onPointerDown = () => {
      pulseBoostRef.current?.();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startLoop();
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
      } else {
        startLoop();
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
      startLoop();
    }

    return () => {
      disposed = true;
      pulseBoostRef.current = null;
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

  return (
    <span
      ref={containerRef}
      role="button"
      tabIndex={0}
      aria-label={`${displayText}. Move pointer across letters to amplify harmonic wave.`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          pulseBoostRef.current?.();
        }
      }}
      className={`relative inline-flex cursor-pointer flex-wrap items-baseline justify-center outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${className}`}
    >
      {chars.map((char, idx) => {
        if (char === ' ') {
          return (
            <span key={`sp-${idx}`} aria-hidden="true" className="inline-block w-[0.36em]">
              &nbsp;
            </span>
          );
        }
        return (
          <span
            key={`wv-${idx}`}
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
