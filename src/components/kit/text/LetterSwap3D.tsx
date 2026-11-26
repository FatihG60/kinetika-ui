import React, { useEffect, useMemo, useRef, useState } from 'react';

export type LetterSwapDirection = 'up' | 'down';

export interface LetterSwap3DProps {
  /** Headline string split into individual 3D roll-swap glyphs */
  text?: string;
  /** Per-character transition stagger delay in milliseconds */
  staggerMs?: number;
  /** CSS 3D roll transition duration in milliseconds */
  durationMs?: number;
  /** Vertical roll direction revealing the accented clone glyph */
  direction?: LetterSwapDirection;
  /** Accent color applied to the swapped clone face */
  accentColor?: string;
  /** Incrementing key to fire a staggered roll-swap replay wave */
  replayKey?: number;
  /** Optional typography and layout utility classes */
  className?: string;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const LetterSwap3D: React.FC<LetterSwap3DProps> = ({
  text = 'KINETIC SWAP',
  staggerMs = 30,
  durationMs = 420,
  direction = 'up',
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const displayText = text.length > 0 ? text : 'KINETIC SWAP';
  const chars = useMemo(() => Array.from(displayText), [displayText]);

  const [hovered, setHovered] = useState<boolean>(false);
  const [pulseActive, setPulseActive] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => prefersReducedMotion());

  const pulseTimerRef = useRef<number>(0);
  const triggerPulseRef = useRef<(() => void) | null>(null);
  const prevReplayKeyRef = useRef<number>(replayKey);

  const safeStagger = Number.isFinite(staggerMs) ? Math.max(0, Math.min(180, staggerMs)) : 30;
  const safeDuration = Number.isFinite(durationMs) ? Math.max(120, Math.min(1400, durationMs)) : 420;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const triggerPulse = () => {
    window.clearTimeout(pulseTimerRef.current);
    if (document.hidden || reducedMotion) return;

    setPulseActive(true);
    const holdMs = Math.max(260, safeDuration + Math.max(0, chars.length - 1) * safeStagger + 160);
    pulseTimerRef.current = window.setTimeout(() => {
      setPulseActive(false);
    }, holdMs);
  };
  triggerPulseRef.current = triggerPulse;

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        window.clearTimeout(pulseTimerRef.current);
        setPulseActive(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearTimeout(pulseTimerRef.current);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (replayKey !== prevReplayKeyRef.current) {
      prevReplayKeyRef.current = replayKey;
      if (replayKey > 0) {
        triggerPulseRef.current?.();
      }
    }
  }, [replayKey]);

  const isSwapped = hovered || pulseActive;
  const effectiveDuration = reducedMotion ? 0 : safeDuration;
  const drumAngle = isSwapped ? (direction === 'up' ? 90 : -90) : 0;
  const cloneFaceAngle = direction === 'up' ? -90 : 90;

  return (
    <span
      role="button"
      tabIndex={0}
      aria-label={`${displayText}. Hover or click to roll-swap letters.`}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      onClick={() => triggerPulse()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerPulse();
        }
      }}
      className={`inline-flex cursor-pointer flex-wrap items-baseline justify-center outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${className}`}
    >
      {chars.map((char, idx) => {
        if (char === ' ') {
          return (
            <span key={`sp-${idx}`} aria-hidden="true" className="inline-block w-[0.34em]">
              &nbsp;
            </span>
          );
        }

        const delayMs = reducedMotion
          ? 0
          : isSwapped
            ? idx * safeStagger
            : (chars.length - 1 - idx) * Math.round(safeStagger * 0.55);

        if (reducedMotion) {
          return (
            <span
              key={`rm-${idx}`}
              aria-hidden="true"
              className="inline-block leading-[1.15]"
              style={{
                color: isSwapped ? accentColor : undefined,
              }}
            >
              {char}
            </span>
          );
        }

        return (
          <span
            key={`slot-${idx}`}
            aria-hidden="true"
            className="relative inline-block leading-[1.15]"
            style={{ perspective: '560px' }}
          >
            {/* Invisible sizer keeps baseline width & height steady */}
            <span className="invisible inline-block">{char}</span>

            {/* 2-face orthogonal 3D drum per glyph */}
            <span
              className="absolute inset-0 inline-block will-change-transform"
              style={{
                transformStyle: 'preserve-3d',
                transform: `translateZ(-0.55em) rotateX(${drumAngle}deg)`,
                transitionProperty: 'transform',
                transitionDuration: `${effectiveDuration}ms`,
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                transitionDelay: `${delayMs}ms`,
              }}
            >
              {/* Front base glyph */}
              <span
                className="absolute inset-0 inline-flex items-center justify-center"
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: 'rotateX(0deg) translateZ(0.55em)',
                  opacity: isSwapped ? 0.14 : 1,
                  transitionProperty: 'opacity',
                  transitionDuration: `${effectiveDuration}ms`,
                  transitionDelay: `${delayMs}ms`,
                }}
              >
                {char}
              </span>

              {/* Orthogonal accented clone glyph */}
              <span
                className="absolute inset-0 inline-flex items-center justify-center"
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: `rotateX(${cloneFaceAngle}deg) translateZ(0.55em)`,
                  color: accentColor,
                  textShadow: `0 0 18px ${accentColor}55`,
                  opacity: isSwapped ? 1 : 0.14,
                  transitionProperty: 'opacity',
                  transitionDuration: `${effectiveDuration}ms`,
                  transitionDelay: `${delayMs}ms`,
                }}
              >
                {char}
              </span>
            </span>
          </span>
        );
      })}
    </span>
  );
};
