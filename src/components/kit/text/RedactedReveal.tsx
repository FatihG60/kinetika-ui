import React, { useEffect, useMemo, useRef, useState } from 'react';

export type RedactedRevealMode = 'stagger' | 'hover';

export interface RedactedRevealProps {
  /** Technical document headline; wrap specific phrases in [brackets] or redact all words automatically */
  text?: string;
  /** Sequential reveal on mount/replay ('stagger') or retract individual censor bars on hover/click ('hover') */
  mode?: RedactedRevealMode;
  /** Retraction duration of each censor bar in milliseconds */
  barDurationMs?: number;
  /** Per-segment stagger delay in milliseconds during sequential reveal */
  staggerMs?: number;
  /** Accent highlight tint and scanner edge color for revealed phrases */
  accentColor?: string;
  /** Incrementing key to re-arm and replay the censor bar retraction sequence */
  replayKey?: number;
  /** Optional typography and layout utility classes */
  className?: string;
}

interface TextSegment {
  text: string;
  isRedacted: boolean;
  redactedIdx: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function parseRedactedSegments(raw: string): TextSegment[] {
  const source = raw.trim().length > 0 ? raw : 'SIGNAL [DECLASSIFIED] AT [0.42 MS] LATENCY';
  const bracketPattern = /\[([^\]]+)\]/g;
  const segments: TextSegment[] = [];
  let redactedCounter = 0;
  let lastIdx = 0;
  let match: RegExpExecArray | null = bracketPattern.exec(source);

  if (match) {
    while (match !== null) {
      if (match.index > lastIdx) {
        segments.push({
          text: source.slice(lastIdx, match.index),
          isRedacted: false,
          redactedIdx: -1,
        });
      }
      segments.push({
        text: match[1],
        isRedacted: true,
        redactedIdx: redactedCounter,
      });
      redactedCounter += 1;
      lastIdx = match.index + match[0].length;
      match = bracketPattern.exec(source);
    }
    if (lastIdx < source.length) {
      segments.push({
        text: source.slice(lastIdx),
        isRedacted: false,
        redactedIdx: -1,
      });
    }
    return segments;
  }

  // Fallback when no [brackets] are supplied: redact individual words seamlessly
  const tokens = source.split(/(\s+)/);
  for (const token of tokens) {
    if (token.length === 0) continue;
    if (/^\s+$/.test(token)) {
      segments.push({ text: token, isRedacted: false, redactedIdx: -1 });
    } else {
      segments.push({
        text: token,
        isRedacted: true,
        redactedIdx: redactedCounter,
      });
      redactedCounter += 1;
    }
  }
  return segments;
}

export const RedactedReveal: React.FC<RedactedRevealProps> = ({
  text = 'SYSTEM [TELEMETRY] VERIFIED AT [0.42 MS] UNDER [ZERO TRUST] LOCK',
  mode = 'stagger',
  barDurationMs = 420,
  staggerMs = 140,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const segments = useMemo(() => parseRedactedSegments(text), [text]);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => prefersReducedMotion());
  const [staggerRevealed, setStaggerRevealed] = useState<boolean>(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [pinnedIndices, setPinnedIndices] = useState<Set<number>>(() => new Set());
  const [localReplayCount, setLocalReplayCount] = useState<number>(0);

  const rafPairRef = useRef<{ outer: number; inner: number }>({ outer: 0, inner: 0 });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    cancelAnimationFrame(rafPairRef.current.outer);
    cancelAnimationFrame(rafPairRef.current.inner);

    if (mode !== 'stagger') {
      setStaggerRevealed(false);
      setPinnedIndices(new Set());
      return undefined;
    }

    if (reducedMotion || document.hidden) {
      setStaggerRevealed(true);
      return undefined;
    }

    setStaggerRevealed(false);
    rafPairRef.current.outer = requestAnimationFrame(() => {
      rafPairRef.current.inner = requestAnimationFrame(() => {
        setStaggerRevealed(true);
      });
    });

    const onVisibilityChange = () => {
      if (!document.hidden && mode === 'stagger') {
        setStaggerRevealed(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelAnimationFrame(rafPairRef.current.outer);
      cancelAnimationFrame(rafPairRef.current.inner);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [mode, replayKey, localReplayCount, segments, reducedMotion]);

  const safeBarDuration = Number.isFinite(barDurationMs)
    ? Math.max(120, Math.min(1400, barDurationMs))
    : 420;
  const safeStagger = Number.isFinite(staggerMs) ? Math.max(0, Math.min(500, staggerMs)) : 140;
  const effectiveDuration = reducedMotion ? 0 : safeBarDuration;

  const togglePin = (redactedIdx: number) => {
    setPinnedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(redactedIdx)) {
        next.delete(redactedIdx);
      } else {
        next.add(redactedIdx);
      }
      return next;
    });
  };

  const accessibleText = useMemo(
    () => segments.map((s) => s.text).join(''),
    [segments],
  );

  return (
    <p
      aria-label={accessibleText}
      onPointerLeave={() => setHoveredIdx(null)}
      onClick={() => {
        if (mode === 'stagger') {
          setLocalReplayCount((c) => c + 1);
        }
      }}
      className={`leading-relaxed select-none ${mode === 'stagger' ? 'cursor-pointer' : ''} ${className}`}
    >
      {segments.map((seg, idx) => {
        if (!seg.isRedacted) {
          return (
            <span key={`txt-${idx}`} className="whitespace-pre-wrap">
              {seg.text}
            </span>
          );
        }

        const rIdx = seg.redactedIdx;
        const isPinned = pinnedIndices.has(rIdx);
        const isHovered = hoveredIdx === rIdx;
        const isRevealed =
          mode === 'stagger'
            ? reducedMotion || staggerRevealed
            : isHovered || isPinned;

        const delayMs =
          mode === 'stagger' && !reducedMotion && staggerRevealed ? rIdx * safeStagger : 0;
        const barDuration = mode === 'stagger' ? effectiveDuration : Math.min(280, effectiveDuration);
        const fadeDelay = delayMs + Math.round(barDuration * 0.65);

        return (
          <span
            key={`red-${idx}-${rIdx}`}
            role="button"
            tabIndex={0}
            aria-label={`${seg.text} (${isRevealed ? 'revealed' : 'redacted'})`}
            onPointerEnter={() => setHoveredIdx(rIdx)}
            onFocus={() => setHoveredIdx(rIdx)}
            onBlur={() => setHoveredIdx((cur) => (cur === rIdx ? null : cur))}
            onClick={(e) => {
              if (mode === 'hover') {
                e.stopPropagation();
                togglePin(rIdx);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                if (mode === 'hover') {
                  togglePin(rIdx);
                } else {
                  setLocalReplayCount((c) => c + 1);
                }
              }
            }}
            className="relative mx-[0.06em] inline-block cursor-pointer rounded-[4px] px-[0.26em] py-[0.02em] align-baseline outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            style={{
              backgroundColor: isRevealed ? `${accentColor}1E` : 'transparent',
              color: isRevealed ? '#FFFFFF' : '#636875',
              boxShadow: isRevealed ? `inset 0 -1.5px 0 ${accentColor}` : 'none',
              transitionProperty: 'background-color, color, box-shadow',
              transitionDuration: `${Math.max(120, Math.round(barDuration * 0.6))}ms`,
              transitionDelay: `${delayMs}ms`,
            }}
          >
            <span className="relative z-0">{seg.text}</span>

            {/* Solid monochrome censor bar retracting left-to-right */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-[1px] inset-y-0 z-10 overflow-hidden rounded-[4px] border border-[#2A2F40] bg-[#161922] shadow-[0_2px_8px_rgba(0,0,0,0.45)] will-change-transform"
              style={{
                transformOrigin: 'right center',
                transform: isRevealed ? 'scaleX(0)' : 'scaleX(1)',
                opacity: isRevealed ? 0 : 1,
                transitionProperty: 'transform, opacity',
                transitionDuration: `${barDuration}ms, ${Math.max(80, Math.round(barDuration * 0.35))}ms`,
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1), ease',
                transitionDelay: `${delayMs}ms, ${isRevealed ? fadeDelay : delayMs}ms`,
              }}
            >
              {/* Leading scanner edge strip */}
              <span
                className="absolute inset-y-0 left-0 w-[2.5px]"
                style={{
                  backgroundColor: accentColor,
                  boxShadow: `0 0 8px ${accentColor}AA`,
                }}
              />
              {/* Subtle monochrome micro-stripe texture inside censor bar */}
              <span
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(-45deg, #2A2F40 0px, #2A2F40 2px, transparent 2px, transparent 6px)',
                }}
              />
            </span>
          </span>
        );
      })}
    </p>
  );
};
