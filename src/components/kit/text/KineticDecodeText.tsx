import React, { useEffect, useMemo, useRef, useState } from 'react';

export type KineticTextMode = 'decode' | 'stagger-3d' | 'magnetic';

export interface KineticDecodeTextProps {
  /** Text string to animate and render */
  text: string;
  /** Animation mode: scramble decode, 3D perspective stagger, or pointer-reactive magnetic */
  mode?: KineticTextMode;
  /** Total decode animation duration in milliseconds */
  durationMs?: number;
  /** Per-character stagger delay in milliseconds (used in stagger-3d and decode) */
  staggerMs?: number;
  /** Glyph pool used while scrambling characters in decode mode */
  charset?: string;
  /** Pointer attraction/deflection radius in pixels (magnetic mode) */
  hoverRadius?: number;
  /** Accent highlight color applied to unsettled glyphs and active pointer proximity */
  accentColor?: string;
  /** Incrementing key to re-trigger entrance animations */
  replayKey?: number;
  /** Additional utility classes for typography */
  className?: string;
}

interface GlyphCell {
  char: string;
  settled: boolean;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Deterministic pseudo-random glyph selector so scramble cycles feel rhythmic
 * without allocating arrays on every animation frame.
 */
function pickScrambleGlyph(charset: string, index: number, tick: number): string {
  const pool = charset.length > 0 ? charset : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%';
  const hash = (index * 37 + tick * 17 + ((index ^ tick) * 13)) >>> 0;
  return pool[hash % pool.length] ?? '#';
}

export const KineticDecodeText: React.FC<KineticDecodeTextProps> = ({
  text,
  mode = 'decode',
  durationMs = 1100,
  staggerMs = 34,
  charset = '01ABCDEFGHJKLMNPQRSTUVWXYZ#$%+=',
  hoverRadius = 110,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const chars = useMemo(() => Array.from(text), [text]);

  // Decode mode glyph state
  const [decodedCells, setDecodedCells] = useState<GlyphCell[]>(() =>
    chars.map((char) => ({ char, settled: true })),
  );

  // Stagger-3D reveal toggle
  const [staggerVisible, setStaggerVisible] = useState<boolean>(true);

  useEffect(() => {
    const reduced = prefersReducedMotion();

    if (mode === 'decode') {
      if (reduced) {
        setDecodedCells(chars.map((char) => ({ char, settled: true })));
        return;
      }

      let rafId = 0;
      const startTime = performance.now();
      const totalChars = Math.max(chars.length, 1);
      const effectiveDuration = Math.max(durationMs, totalChars * Math.min(staggerMs, 24), 240);

      const frame = (now: number) => {
        const elapsed = now - startTime;
        const tick = Math.floor(elapsed / 42);
        let allSettled = true;

        const nextCells: GlyphCell[] = chars.map((targetChar, idx) => {
          if (targetChar === ' ') {
            return { char: ' ', settled: true };
          }
          const settleAt =
            (idx / totalChars) * effectiveDuration * 0.72 + effectiveDuration * 0.22;
          if (elapsed >= settleAt) {
            return { char: targetChar, settled: true };
          }
          allSettled = false;
          // Lead-in window before scrambling starts so characters ripple cleanly left-to-right
          const leadIn = (idx / totalChars) * effectiveDuration * 0.25;
          if (elapsed < leadIn) {
            return {
              char: pickScrambleGlyph(charset, idx, tick + 1),
              settled: false,
            };
          }
          return {
            char: pickScrambleGlyph(charset, idx, tick),
            settled: false,
          };
        });

        setDecodedCells(nextCells);

        if (!allSettled) {
          rafId = requestAnimationFrame(frame);
        }
      };

      rafId = requestAnimationFrame(frame);
      return () => cancelAnimationFrame(rafId);
    }

    if (mode === 'stagger-3d') {
      if (reduced) {
        setStaggerVisible(true);
        return;
      }
      setStaggerVisible(false);
      let rafInner = 0;
      const rafOuter = requestAnimationFrame(() => {
        rafInner = requestAnimationFrame(() => {
          setStaggerVisible(true);
        });
      });
      return () => {
        cancelAnimationFrame(rafOuter);
        cancelAnimationFrame(rafInner);
      };
    }

    // Magnetic mode rests settled until pointer interacts
    setStaggerVisible(true);
    setDecodedCells(chars.map((char) => ({ char, settled: true })));
    return undefined;
  }, [chars, mode, durationMs, staggerMs, charset, replayKey]);

  // Pointer-reactive physics loop for magnetic mode (zero React re-renders during pointer move)
  useEffect(() => {
    if (mode !== 'magnetic' || prefersReducedMotion()) {
      charRefs.current.forEach((el) => {
        if (el) {
          el.style.transform = '';
          el.style.color = '';
        }
      });
      return undefined;
    }

    let rafId = 0;
    const count = chars.length;
    const currentX = new Float32Array(count);
    const currentY = new Float32Array(count);
    const currentScale = new Float32Array(count).fill(1);
    let centers: { cx: number; cy: number }[] = [];

    const measureCenters = () => {
      centers = charRefs.current.slice(0, count).map((el) => {
        if (!el) return { cx: 0, cy: 0 };
        const rect = el.getBoundingClientRect();
        return { cx: rect.left + rect.width * 0.5, cy: rect.top + rect.height * 0.5 };
      });
    };

    measureCenters();

    const container = containerRef.current;
    const onPointerMove = (e: PointerEvent) => {
      if (centers.length !== count) measureCenters();
      pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
    };
    const onPointerEnter = () => {
      measureCenters();
      pointerRef.current.active = true;
    };
    const onPointerLeave = () => {
      pointerRef.current.active = false;
    };

    window.addEventListener('resize', measureCenters);
    container?.addEventListener('pointerenter', onPointerEnter);
    container?.addEventListener('pointermove', onPointerMove);
    container?.addEventListener('pointerleave', onPointerLeave);

    const radius = Math.max(hoverRadius, 24);
    const tick = () => {
      const ptr = pointerRef.current;
      for (let i = 0; i < count; i += 1) {
        const el = charRefs.current[i];
        if (!el) continue;

        let targetX = 0;
        let targetY = 0;
        let targetScale = 1;
        let influence = 0;

        if (ptr.active && centers[i]) {
          const dx = centers[i].cx - ptr.x;
          const dy = centers[i].cy - ptr.y;
          const dist = Math.hypot(dx, dy);
          if (dist < radius) {
            influence = 1 - dist / radius;
            const eased = influence * influence;
            const normX = dist > 0.001 ? dx / dist : 0;
            const normY = dist > 0.001 ? dy / dist : 0;
            targetX = normX * eased * 14;
            targetY = normY * eased * 8 - eased * 12;
            targetScale = 1 + eased * 0.22;
          }
        }

        currentX[i] += (targetX - currentX[i]) * 0.18;
        currentY[i] += (targetY - currentY[i]) * 0.18;
        currentScale[i] += (targetScale - currentScale[i]) * 0.18;

        el.style.transform = `translate3d(${currentX[i].toFixed(2)}px, ${currentY[i].toFixed(
          2,
        )}px, 0) scale(${currentScale[i].toFixed(3)})`;
        el.style.color = influence > 0.28 ? accentColor : '';
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measureCenters);
      container?.removeEventListener('pointerenter', onPointerEnter);
      container?.removeEventListener('pointermove', onPointerMove);
      container?.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [chars.length, mode, hoverRadius, accentColor]);

  return (
    <span
      ref={containerRef}
      aria-label={text}
      className={`inline-flex flex-wrap items-baseline select-none ${className}`}
      style={{ perspective: '680px' }}
    >
      {chars.map((char, index) => {
        if (char === ' ') {
          return (
            <span key={`space-${index}`} aria-hidden="true" className="inline-block w-[0.32em]">
              &nbsp;
            </span>
          );
        }

        if (mode === 'decode') {
          const cell = decodedCells[index] ?? { char, settled: true };
          return (
            <span
              key={`decode-${index}`}
              aria-hidden="true"
              className="inline-block transition-colors duration-150"
              style={{
                color: cell.settled ? undefined : accentColor,
                opacity: cell.settled ? 1 : 0.85,
              }}
            >
              {cell.char}
            </span>
          );
        }

        if (mode === 'stagger-3d') {
          return (
            <span
              key={`stagger-${index}`}
              aria-hidden="true"
              className="inline-block will-change-transform"
              style={{
                transformOrigin: '50% 80%',
                transitionProperty: 'transform, opacity, filter, color',
                transitionDuration: `${Math.max(durationMs * 0.55, 280)}ms`,
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                transitionDelay: `${index * staggerMs}ms`,
                transform: staggerVisible
                  ? 'translate3d(0, 0, 0) rotateX(0deg)'
                  : 'translate3d(0, 18px, -18px) rotateX(-75deg)',
                opacity: staggerVisible ? 1 : 0,
                filter: staggerVisible ? 'blur(0px)' : 'blur(5px)',
                color: staggerVisible ? undefined : accentColor,
              }}
            >
              {char}
            </span>
          );
        }

        return (
          <span
            key={`mag-${index}`}
            ref={(el) => {
              charRefs.current[index] = el;
            }}
            aria-hidden="true"
            className="inline-block will-change-transform transition-colors duration-150"
          >
            {char}
          </span>
        );
      })}
    </span>
  );
};
