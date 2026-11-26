import React, { useEffect, useMemo, useState } from 'react';

export type BlurHighlightMode = 'stagger' | 'hover';

export interface BlurHighlightProps {
  /** Editorial headline or sentence split into word tokens */
  text?: string;
  /** Reveal sequentially on mount/replay ('stagger') or illuminate under pointer ('hover') */
  mode?: BlurHighlightMode;
  /** Soft optical blur radius in CSS pixels when unfocused */
  blurPx?: number;
  /** Sequential word reveal delay in milliseconds (stagger mode) */
  staggerMs?: number;
  /** Accent glow and focus underline color */
  accentColor?: string;
  /** Incrementing key to replay the sequential reveal */
  replayKey?: number;
  /** Optional typography and layout classes */
  className?: string;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const BlurHighlight: React.FC<BlurHighlightProps> = ({
  text = 'Precision motion turns static interface text into tactile physical signal.',
  mode = 'stagger',
  blurPx = 10,
  staggerMs = 90,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const words = useMemo(() => {
    const trimmed = text.trim();
    return trimmed.length > 0 ? trimmed.split(/\s+/) : ['Precision', 'motion'];
  }, [text]);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => prefersReducedMotion());
  const [revealed, setRevealed] = useState<boolean>(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (mode !== 'stagger') {
      setRevealed(false);
      return undefined;
    }

    if (reducedMotion) {
      setRevealed(true);
      return undefined;
    }

    setRevealed(false);
    let innerRaf = 0;
    const outerRaf = requestAnimationFrame(() => {
      innerRaf = requestAnimationFrame(() => {
        setRevealed(true);
      });
    });

    return () => {
      cancelAnimationFrame(outerRaf);
      cancelAnimationFrame(innerRaf);
    };
  }, [mode, replayKey, words, reducedMotion]);

  const safeBlur = Number.isFinite(blurPx) ? Math.max(0, Math.min(28, blurPx)) : 10;
  const safeStagger = Number.isFinite(staggerMs) ? Math.max(15, Math.min(400, staggerMs)) : 90;

  return (
    <p
      aria-label={text}
      onPointerLeave={() => setHoveredIdx(null)}
      className={`flex flex-wrap items-baseline justify-center gap-x-[0.34em] gap-y-[0.22em] select-none ${className}`}
      style={{ perspective: '760px' }}
    >
      {words.map((word, idx) => {
        let wordBlur = 0;
        let wordOpacity = 1;
        let wordY = 0;
        let wordZ = 0;
        let wordScale = 1;
        let isFocused = false;
        let isNeighbor = false;
        let transitionDelay = '0ms';

        if (mode === 'stagger') {
          const isSharp = reducedMotion || revealed;
          wordBlur = isSharp ? 0 : safeBlur;
          wordOpacity = isSharp ? 1 : 0.18;
          wordY = isSharp ? 0 : 8;
          wordZ = isSharp ? 0 : -16;
          wordScale = isSharp ? 1 : 0.96;
          isFocused = hoveredIdx === idx;
          transitionDelay = isSharp && !reducedMotion ? `${idx * safeStagger}ms` : '0ms';
        } else {
          if (reducedMotion) {
            isFocused = hoveredIdx === idx;
            wordBlur = 0;
            wordOpacity = hoveredIdx === null ? 0.72 : isFocused ? 1 : 0.55;
          } else if (hoveredIdx === idx) {
            isFocused = true;
            wordBlur = 0;
            wordOpacity = 1;
            wordY = -2;
            wordScale = 1.04;
          } else if (hoveredIdx !== null && Math.abs(idx - hoveredIdx) === 1) {
            isNeighbor = true;
            wordBlur = safeBlur * 0.36;
            wordOpacity = 0.72;
            wordY = 0;
            wordScale = 1;
          } else {
            wordBlur = safeBlur;
            wordOpacity = 0.42;
            wordY = 1;
            wordScale = 0.985;
          }
        }

        const durationMs = reducedMotion ? 0 : mode === 'stagger' ? 540 : 220;

        return (
          <span
            key={`${idx}-${word}`}
            tabIndex={0}
            onPointerEnter={() => setHoveredIdx(idx)}
            onFocus={() => setHoveredIdx(idx)}
            onBlur={() => setHoveredIdx((cur) => (cur === idx ? null : cur))}
            className="relative inline-block cursor-default rounded-sm px-[0.04em] outline-none will-change-[transform,filter,opacity]"
            style={{
              filter: `blur(${wordBlur.toFixed(1)}px)`,
              opacity: wordOpacity,
              color: isFocused
                ? '#FFFFFF'
                : mode === 'hover' && !isNeighbor && hoveredIdx !== idx
                  ? '#9499A6'
                  : undefined,
              transform: `translate3d(0, ${wordY}px, ${wordZ}px) scale(${wordScale})`,
              textShadow: isFocused ? `0 0 22px ${accentColor}66` : 'none',
              transitionProperty: 'transform, filter, opacity, color, text-shadow',
              transitionDuration: `${durationMs}ms`,
              transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              transitionDelay,
            }}
          >
            {word}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 -bottom-[2px] left-0 h-[1.5px] origin-center rounded-full transition-all duration-200"
              style={{
                backgroundColor: accentColor,
                opacity: isFocused ? 0.9 : 0,
                transform: isFocused ? 'scaleX(1)' : 'scaleX(0.35)',
                boxShadow: isFocused ? `0 0 8px ${accentColor}` : 'none',
              }}
            />
          </span>
        );
      })}
    </p>
  );
};
