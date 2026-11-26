import React, { useEffect, useMemo, useRef, useState } from 'react';

export interface TextCubeProps {
  /** Phrases cycled across the 4 faces of the 3D prism cube */
  phrases?: string[];
  /** Automatic flip cadence in milliseconds (set 0 to disable auto-flip) */
  intervalMs?: number;
  /** CSS 3D flip transition duration in milliseconds */
  flipDurationMs?: number;
  /** Pause automatic flipping while the pointer hovers the cube */
  pauseOnHover?: boolean;
  /** Accent color for active face highlight and telemetry index pips */
  accentColor?: string;
  /** Incrementing key to programmatically advance/replay a 3D flip */
  replayKey?: number;
  /** Optional outer utility classes */
  className?: string;
}

const DEFAULT_PHRASES = ['PRECISION', 'KINETIC', 'TACTILE', 'MODULAR'];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function normalizePhrases(phrases?: string[]): string[] {
  if (!phrases || phrases.length === 0) return DEFAULT_PHRASES;
  const cleaned = phrases.map((p) => p.trim()).filter((p) => p.length > 0);
  return cleaned.length > 0 ? cleaned : DEFAULT_PHRASES;
}

export const TextCube: React.FC<TextCubeProps> = ({
  phrases = DEFAULT_PHRASES,
  intervalMs = 2400,
  flipDurationMs = 650,
  pauseOnHover = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safePhrases = useMemo(() => normalizePhrases(phrases), [phrases]);
  const [step, setStep] = useState<number>(0);
  const [hovered, setHovered] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => prefersReducedMotion());
  const [cubeHeight, setCubeHeight] = useState<number>(76);

  const stageRef = useRef<HTMLDivElement | null>(null);

  // Track reduced motion changes cleanly
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Measure rendered prism height via ResizeObserver so translateZ matches exact half-height
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (Number.isFinite(rect.height) && rect.height >= 24) {
        setCubeHeight(Math.round(rect.height));
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Advance step when replayKey increments
  useEffect(() => {
    if (replayKey > 0) {
      setStep((prev) => prev + 1);
    }
  }, [replayKey]);

  // Automatic interval flipping (paused on hover when pauseOnHover=true, paused when hidden)
  useEffect(() => {
    const safeInterval = Number.isFinite(intervalMs) ? intervalMs : 2400;
    if (safeInterval <= 0 || reducedMotion) return undefined;
    if (pauseOnHover && hovered) return undefined;

    let timerId = 0;

    const scheduleNext = () => {
      window.clearTimeout(timerId);
      if (document.hidden) return;
      timerId = window.setTimeout(() => {
        if (!document.hidden) {
          setStep((prev) => prev + 1);
        }
        scheduleNext();
      }, Math.max(450, safeInterval));
    };

    scheduleNext();

    const onVisibilityChange = () => {
      if (document.hidden) {
        window.clearTimeout(timerId);
      } else {
        scheduleNext();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearTimeout(timerId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [intervalMs, pauseOnHover, hovered, reducedMotion]);

  // Pure deterministic mapping onto the 4 prism faces so only the hidden back face updates on step++
  const count = safePhrases.length;
  const activeFace = ((step % 4) + 4) % 4;
  const facePhrases = useMemo(() => {
    const offsets = [0, 1, 2, -1];
    return [0, 1, 2, 3].map((faceIdx) => {
      const rel = ((faceIdx - activeFace) % 4 + 4) % 4;
      const phraseStep = step + offsets[rel];
      const pIdx = ((phraseStep % count) + count) % count;
      return {
        phrase: safePhrases[pIdx],
        index: pIdx,
      };
    });
  }, [activeFace, count, safePhrases, step]);

  const longestPhrase = useMemo(
    () =>
      safePhrases.reduce(
        (best, cur) => (cur.length > best.length ? cur : best),
        safePhrases[0] ?? 'PRECISION',
      ),
    [safePhrases],
  );

  const halfDepth = cubeHeight * 0.5;
  const safeDuration = reducedMotion
    ? 0
    : Math.max(150, Number.isFinite(flipDurationMs) ? flipDurationMs : 650);
  const activePhraseIdx = ((step % count) + count) % count;

  const faceRotations = [0, -90, -180, -270];

  const handleAdvance = () => {
    setStep((prev) => prev + 1);
  };

  return (
    <div
      className={`relative inline-flex flex-col items-center gap-3 select-none ${className}`}
    >
      <button
        type="button"
        onClick={handleAdvance}
        onPointerEnter={() => {
          setHovered(true);
          if (!pauseOnHover && !reducedMotion) {
            setStep((prev) => prev + 1);
          }
        }}
        onPointerLeave={() => setHovered(false)}
        aria-label={`3D rotating cube showing ${facePhrases[activeFace].phrase}. Click to flip.`}
        className="group relative block cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
        style={{ perspective: '900px' }}
      >
        {/* Invisible sizer keeps prism width rock-steady across phrases */}
        <span
          aria-hidden="true"
          className="invisible flex h-[76px] items-center justify-center px-10 font-mono text-2xl font-bold tracking-[0.12em] whitespace-nowrap sm:text-3xl"
        >
          {longestPhrase}
        </span>

        <div
          ref={stageRef}
          className="absolute inset-0"
          style={{
            transformStyle: 'preserve-3d',
            transform: reducedMotion
              ? 'translateZ(0px)'
              : `translateZ(-${halfDepth}px) rotateX(${step * 90}deg)`,
            transitionProperty: 'transform',
            transitionDuration: `${safeDuration}ms`,
            transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {[0, 1, 2, 3].map((faceIdx) => {
            const isActive = faceIdx === activeFace;
            const faceInfo = reducedMotion ? facePhrases[activeFace] : facePhrases[faceIdx];
            if (reducedMotion && !isActive) return null;

            return (
              <div
                key={`cube-face-${faceIdx}`}
                aria-hidden={!isActive}
                className="absolute inset-0 flex items-center justify-between rounded-lg border px-5"
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: reducedMotion
                    ? 'none'
                    : `rotateX(${faceRotations[faceIdx]}deg) translateZ(${halfDepth}px)`,
                  background: isActive
                    ? 'linear-gradient(180deg, #161922 0%, #0F1117 100%)'
                    : 'linear-gradient(180deg, #10131B 0%, #0A0B0E 100%)',
                  borderColor: isActive && hovered ? accentColor : '#2A2F40',
                  boxShadow: isActive
                    ? `inset 0 1px 0 rgba(255,255,255,0.06), 0 14px 32px rgba(0,0,0,0.45)`
                    : 'inset 0 1px 0 rgba(255,255,255,0.02)',
                }}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full transition-opacity duration-200"
                  style={{
                    backgroundColor: isActive ? accentColor : '#2A2F40',
                    boxShadow: isActive ? `0 0 10px ${accentColor}` : 'none',
                  }}
                />
                <span className="px-4 font-mono text-2xl font-bold tracking-[0.12em] whitespace-nowrap text-[#ECEEF2] sm:text-3xl">
                  {faceInfo.phrase}
                </span>
                <span className="font-mono text-[10px] tabular-nums text-[#636875]">
                  0{faceInfo.index + 1}
                </span>
              </div>
            );
          })}
        </div>
      </button>

      {/* Subtle phrase progress pips */}
      <div className="flex items-center gap-1.5" aria-hidden="true">
        {safePhrases.map((p, idx) => {
          const isCur = idx === activePhraseIdx;
          return (
            <button
              key={`${p}-${idx}`}
              type="button"
              tabIndex={-1}
              onClick={() => {
                const delta = ((idx - activePhraseIdx) + count) % count;
                if (delta > 0) setStep((prev) => prev + delta);
              }}
              className="h-1.5 cursor-pointer rounded-full transition-all duration-300"
              style={{
                width: isCur ? '18px' : '6px',
                backgroundColor: isCur ? accentColor : '#2A2F40',
              }}
              aria-label={`Flip to ${p}`}
            />
          );
        })}
      </div>
    </div>
  );
};
