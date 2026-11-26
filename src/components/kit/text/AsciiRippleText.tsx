import React, { useEffect, useMemo, useRef } from 'react';

export interface AsciiRippleTextProps {
  /** Text string whose characters ripple into transient ASCII glyphs */
  text?: string;
  /** ASCII glyph pool sampled during ripple waves */
  charset?: string;
  /** Wave propagation span measured in neighboring characters */
  rippleRadius?: number;
  /** Wavefront propagation speed multiplier */
  waveSpeed?: number;
  /** Accent tint for energized transient ASCII glyphs */
  accentColor?: string;
  /** Incrementing key to programmatically fire a full-line ripple wave */
  replayKey?: number;
  /** Optional typography utility classes */
  className?: string;
}

interface RippleWave {
  originIdx: number;
  radius: number;
  maxRadius: number;
  strength: number;
  age: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function pickTransientGlyph(pool: string[], index: number, tick: number): string {
  const hash = (index * 31 + tick * 19 + ((index ^ tick) * 11)) >>> 0;
  return pool[hash % pool.length] ?? '#';
}

export const AsciiRippleText: React.FC<AsciiRippleTextProps> = ({
  text = 'CONCENTRIC GLYPH WAVE',
  charset = '#@%*+=~:;.',
  rippleRadius = 6,
  waveSpeed = 1.0,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const displayText = text.length > 0 ? text : 'CONCENTRIC GLYPH WAVE';
  const chars = useMemo(() => Array.from(displayText), [displayText]);
  const pool = useMemo(() => {
    const cleaned = Array.from(charset.replace(/\s+/g, ''));
    return cleaned.length > 0 ? cleaned : ['#', '@', '%', '*', '+', '=', '~', ':'];
  }, [charset]);

  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const spawnRippleRef = useRef<((originIdx: number, radiusScale?: number, strength?: number) => void) | null>(null);
  const lastHoverIdxRef = useRef<number>(-1);

  const propsRef = useRef({
    rippleRadius,
    waveSpeed,
    accentColor,
    pool,
  });
  propsRef.current = { rippleRadius, waveSpeed, accentColor, pool };

  useEffect(() => {
    const count = chars.length;
    if (count === 0) return undefined;

    const motionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReduced = Boolean(motionQuery?.matches);

    const waves: RippleWave[] = [];
    const activeCharState = new Uint8Array(count); // 0 = settled, 1 = transient
    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const restoreAll = () => {
      for (let i = 0; i < count; i += 1) {
        const el = charRefs.current[i];
        if (!el) continue;
        if (el.textContent !== chars[i]) {
          el.textContent = chars[i];
        }
        el.style.color = '';
        el.style.transform = '';
        el.style.textShadow = '';
        activeCharState[i] = 0;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden || isReduced) return;

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));

      const speedMul = Number.isFinite(propsRef.current.waveSpeed)
        ? Math.max(0.25, Math.min(3.5, propsRef.current.waveSpeed))
        : 1.0;
      const curPool = propsRef.current.pool;
      const accent = propsRef.current.accentColor;

      const bandWidth = 2.35;

      // Advance active concentric waves
      for (let w = waves.length - 1; w >= 0; w -= 1) {
        const wave = waves[w];
        wave.age += dt;
        wave.radius += 18 * speedMul * dt;
        if (wave.radius > wave.maxRadius + bandWidth) {
          waves.splice(w, 1);
        }
      }

      for (let i = 0; i < count; i += 1) {
        if (chars[i] === ' ') continue;
        const el = charRefs.current[i];
        if (!el) continue;

        let maxEnergy = 0;
        let dominantAge = 0;

        for (let w = 0; w < waves.length; w += 1) {
          const wave = waves[w];
          const dist = Math.abs(i - wave.originIdx);
          const delta = Math.abs(dist - wave.radius);
          if (delta < bandWidth) {
            const band = 1 - delta / bandWidth;
            const env = Math.max(0, 1 - wave.radius / (wave.maxRadius + bandWidth));
            const energy = band * env * wave.strength;
            if (energy > maxEnergy) {
              maxEnergy = energy;
              dominantAge = wave.age;
            }
          }
        }

        if (maxEnergy > 0.12) {
          const stepTick = Math.floor(dominantAge * 26);
          const glyph = pickTransientGlyph(curPool, i, stepTick);
          if (el.textContent !== glyph) {
            el.textContent = glyph;
          }
          const lift = -Math.min(5, maxEnergy * 4.5);
          const scale = 1 + Math.min(0.18, maxEnergy * 0.14);
          el.style.color = accent;
          el.style.transform = `translate3d(0, ${lift.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
          el.style.textShadow = `0 0 12px ${accent}88`;
          activeCharState[i] = 1;
        } else if (activeCharState[i] === 1) {
          el.textContent = chars[i];
          el.style.color = '';
          el.style.transform = '';
          el.style.textShadow = '';
          activeCharState[i] = 0;
        }
      }

      if (waves.length > 0 && !document.hidden && !disposed) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const ensureLoop = () => {
      if (disposed || document.hidden || isReduced || rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const spawnRipple = (originIdx: number, radiusScale = 1, strength = 1) => {
      if (isReduced) return;
      const baseRadius = Number.isFinite(propsRef.current.rippleRadius)
        ? Math.max(2, Math.min(20, propsRef.current.rippleRadius))
        : 6;
      waves.push({
        originIdx: Math.max(0, Math.min(count - 1, originIdx)),
        radius: 0,
        maxRadius: baseRadius * radiusScale,
        strength,
        age: 0,
      });
      if (waves.length > 10) {
        waves.shift();
      }
      ensureLoop();
    };

    spawnRippleRef.current = spawnRipple;

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (waves.length > 0) {
        ensureLoop();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReduced = e.matches;
      if (isReduced) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        waves.length = 0;
        restoreAll();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery?.addEventListener('change', onMotionChange);

    if (!isReduced && !document.hidden) {
      spawnRipple(Math.floor(count * 0.5), 1.4, 0.95);
    }

    return () => {
      disposed = true;
      spawnRippleRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery?.removeEventListener('change', onMotionChange);
    };
  }, [chars]);

  useEffect(() => {
    if (replayKey > 0 && !prefersReducedMotion()) {
      const span = Math.max(3, propsRef.current.rippleRadius);
      spawnRippleRef.current?.(0, Math.max(1.5, chars.length / span), 1.15);
    }
  }, [replayKey, chars.length]);

  return (
    <span
      role="button"
      tabIndex={0}
      aria-label={`${displayText}. Hover or click letters to trigger concentric ASCII ripples.`}
      onPointerLeave={() => {
        lastHoverIdxRef.current = -1;
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          spawnRippleRef.current?.(Math.floor(chars.length * 0.5), 1.6, 1.25);
        }
      }}
      className={`inline-flex cursor-pointer flex-wrap items-baseline outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${className}`}
    >
      {chars.map((char, idx) => {
        if (char === ' ') {
          return (
            <span key={`sp-${idx}`} aria-hidden="true" className="inline-block w-[0.38em]">
              &nbsp;
            </span>
          );
        }
        return (
          <span
            key={`ascii-${idx}`}
            ref={(el) => {
              charRefs.current[idx] = el;
            }}
            aria-hidden="true"
            onPointerEnter={() => {
              if (lastHoverIdxRef.current !== idx) {
                lastHoverIdxRef.current = idx;
                spawnRippleRef.current?.(idx, 1.0, 0.95);
              }
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              spawnRippleRef.current?.(idx, 1.75, 1.3);
            }}
            className="inline-block text-center transition-none will-change-transform"
          >
            {char}
          </span>
        );
      })}
    </span>
  );
};
