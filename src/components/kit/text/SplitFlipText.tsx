import React, { useEffect, useMemo, useRef } from 'react';

export interface SplitFlipTextProps {
  /** Target string rendered across mechanical Solari split-flap tiles */
  text?: string;
  /** Minimum mechanical flip steps each tile executes before settling */
  flipSteps?: number;
  /** Duration of a single half-and-half split-flap cycle in milliseconds */
  stepMs?: number;
  /** Accent highlight color for active flipping flaps and hover borders */
  accentColor?: string;
  /** Incrementing key to re-trigger the mechanical departure board cascade */
  replayKey?: number;
  /** Optional typography and layout utility classes */
  className?: string;
}

interface TileRefs {
  root: HTMLSpanElement | null;
  topStaticText: HTMLSpanElement | null;
  bottomStaticText: HTMLSpanElement | null;
  topFlap: HTMLSpanElement | null;
  topFlapText: HTMLSpanElement | null;
  bottomFlap: HTMLSpanElement | null;
  bottomFlapText: HTMLSpanElement | null;
  hingeAccent: HTMLSpanElement | null;
}

const DRUM_UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-.:/+';
const DRUM_LOWER = 'abcdefghijklmnopqrstuvwxyz0123456789-.:/+';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function pickDrumChar(targetChar: string, tileIndex: number, stepIndex: number): string {
  if (targetChar === ' ') return ' ';
  const isLower = targetChar >= 'a' && targetChar <= 'z';
  const drum = isLower ? DRUM_LOWER : DRUM_UPPER;
  const targetIdx = drum.indexOf(targetChar);
  const baseOffset = targetIdx >= 0 ? targetIdx : tileIndex * 7;
  const idx = (baseOffset + stepIndex * 3 + tileIndex * 5) % drum.length;
  return drum[idx] ?? 'X';
}

export const SplitFlipText: React.FC<SplitFlipTextProps> = ({
  text = 'KINETIKA FL-04',
  flipSteps = 8,
  stepMs = 70,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const displayText = text.length > 0 ? text : 'KINETIKA FL-04';
  const chars = useMemo(() => Array.from(displayText), [displayText]);

  const tileRefs = useRef<TileRefs[]>([]);
  const triggerBoardRef = useRef<((startTile?: number) => void) | null>(null);

  const propsRef = useRef({
    flipSteps,
    stepMs,
    accentColor,
  });
  propsRef.current = { flipSteps, stepMs, accentColor };

  useEffect(() => {
    const count = chars.length;
    if (count === 0) return undefined;

    const motionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReduced = Boolean(motionQuery?.matches);

    const tileElapsed = new Float32Array(count);
    const tileTotalFlips = new Int32Array(count);
    const tileActive = new Uint8Array(count);
    const tileLastStep = new Int32Array(count);

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const setTileText = (el: HTMLSpanElement | null, value: string) => {
      if (!el) return;
      const display = value === ' ' ? '\u00A0' : value;
      if (el.textContent !== display) {
        el.textContent = display;
      }
    };

    const settleTileVisual = (i: number) => {
      const refs = tileRefs.current[i];
      if (!refs) return;
      const target = chars[i] ?? ' ';
      setTileText(refs.topStaticText, target);
      setTileText(refs.bottomStaticText, target);
      if (refs.topFlap) {
        refs.topFlap.style.opacity = '0';
        refs.topFlap.style.transform = 'rotateX(-90deg)';
      }
      if (refs.bottomFlap) {
        refs.bottomFlap.style.opacity = '0';
        refs.bottomFlap.style.transform = 'rotateX(90deg)';
      }
      if (refs.topStaticText) refs.topStaticText.style.color = '';
      if (refs.bottomStaticText) refs.bottomStaticText.style.color = '';
      if (refs.topFlapText) refs.topFlapText.style.color = '';
      if (refs.bottomFlapText) refs.bottomFlapText.style.color = '';
      if (refs.hingeAccent) refs.hingeAccent.style.opacity = '0';
      if (refs.root) refs.root.style.borderColor = '';
    };

    const settleAll = () => {
      for (let i = 0; i < count; i += 1) {
        tileActive[i] = 0;
        tileLastStep[i] = -1;
        settleTileVisual(i);
      }
    };

    const stepLoop = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden || isReduced) return;

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));
      const dtMs = dt * 1000;

      const safeStepMs = Number.isFinite(propsRef.current.stepMs)
        ? Math.max(30, Math.min(240, propsRef.current.stepMs))
        : 70;
      const accent = propsRef.current.accentColor;

      let anyRunning = false;

      for (let i = 0; i < count; i += 1) {
        if (!tileActive[i]) continue;

        tileElapsed[i] += dtMs;
        if (tileElapsed[i] < 0) {
          anyRunning = true;
          continue;
        }

        const totalSteps = tileTotalFlips[i];
        const stepIdx = Math.floor(tileElapsed[i] / safeStepMs);

        if (stepIdx >= totalSteps) {
          tileActive[i] = 0;
          tileLastStep[i] = -1;
          settleTileVisual(i);
          continue;
        }

        anyRunning = true;
        const refs = tileRefs.current[i];
        if (!refs) continue;

        const target = chars[i] ?? ' ';
        const prevChar =
          stepIdx === 0 ? pickDrumChar(target, i, 0) : pickDrumChar(target, i, stepIdx);
        const nextChar =
          stepIdx === totalSteps - 1 ? target : pickDrumChar(target, i, stepIdx + 1);

        if (tileLastStep[i] !== stepIdx) {
          tileLastStep[i] = stepIdx;
          setTileText(refs.topStaticText, nextChar);
          setTileText(refs.bottomStaticText, prevChar);
          setTileText(refs.topFlapText, prevChar);
          setTileText(refs.bottomFlapText, nextChar);

          const isFinalFlip = stepIdx === totalSteps - 1;
          if (refs.topStaticText) refs.topStaticText.style.color = isFinalFlip ? '' : accent;
          if (refs.bottomStaticText) refs.bottomStaticText.style.color = accent;
          if (refs.topFlapText) refs.topFlapText.style.color = accent;
          if (refs.bottomFlapText) refs.bottomFlapText.style.color = isFinalFlip ? '' : accent;
          if (refs.hingeAccent) {
            refs.hingeAccent.style.backgroundColor = accent;
            refs.hingeAccent.style.opacity = '0.85';
          }
          if (refs.root) {
            refs.root.style.borderColor = `${accent}66`;
          }
        }

        const p = (tileElapsed[i] - stepIdx * safeStepMs) / safeStepMs;
        if (p < 0.5) {
          const t = p / 0.5;
          const angle = -t * 90;
          if (refs.topFlap) {
            refs.topFlap.style.opacity = '1';
            refs.topFlap.style.transform = `rotateX(${angle.toFixed(1)}deg)`;
          }
          if (refs.bottomFlap) {
            refs.bottomFlap.style.opacity = '0';
            refs.bottomFlap.style.transform = 'rotateX(90deg)';
          }
        } else {
          const t = (p - 0.5) / 0.5;
          const angle = (1 - t) * 90;
          if (refs.topFlap) {
            refs.topFlap.style.opacity = '0';
            refs.topFlap.style.transform = 'rotateX(-90deg)';
          }
          if (refs.bottomFlap) {
            refs.bottomFlap.style.opacity = '1';
            refs.bottomFlap.style.transform = `rotateX(${angle.toFixed(1)}deg)`;
          }
        }
      }

      if (anyRunning && !disposed && !document.hidden) {
        rafId = requestAnimationFrame(stepLoop);
      }
    };

    const ensureLoop = () => {
      if (disposed || document.hidden || isReduced || rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(stepLoop);
    };

    const triggerBoard = (startTile = 0) => {
      if (isReduced) {
        settleAll();
        return;
      }

      const safeSteps = Number.isFinite(propsRef.current.flipSteps)
        ? Math.max(1, Math.min(30, Math.round(propsRef.current.flipSteps)))
        : 8;
      const safeStepMs = Number.isFinite(propsRef.current.stepMs)
        ? Math.max(30, Math.min(240, propsRef.current.stepMs))
        : 70;
      const staggerGap = Math.min(42, Math.round(safeStepMs * 0.45));

      for (let i = startTile; i < count; i += 1) {
        const rel = i - startTile;
        tileElapsed[i] = -(rel * staggerGap);
        tileTotalFlips[i] = chars[i] === ' ' ? 2 : safeSteps + (i % 3);
        tileActive[i] = 1;
        tileLastStep[i] = -1;

        const refs = tileRefs.current[i];
        if (refs) {
          const initialGlyph = pickDrumChar(chars[i] ?? ' ', i, 0);
          setTileText(refs.topStaticText, initialGlyph);
          setTileText(refs.bottomStaticText, initialGlyph);
        }
      }
      ensureLoop();
    };

    triggerBoardRef.current = triggerBoard;

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        for (let i = 0; i < count; i += 1) {
          if (tileActive[i]) {
            ensureLoop();
            break;
          }
        }
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReduced = e.matches;
      if (isReduced) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        settleAll();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery?.addEventListener('change', onMotionChange);

    if (isReduced) {
      settleAll();
    } else if (!document.hidden) {
      triggerBoard(0);
    }

    return () => {
      disposed = true;
      triggerBoardRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery?.removeEventListener('change', onMotionChange);
    };
  }, [chars]);

  useEffect(() => {
    if (replayKey > 0 && !prefersReducedMotion()) {
      triggerBoardRef.current?.(0);
    }
  }, [replayKey]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${displayText}. Click to flip mechanical split-flap tiles.`}
      onClick={() => triggerBoardRef.current?.(0)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerBoardRef.current?.(0);
        }
      }}
      className={`inline-flex cursor-pointer flex-wrap items-center justify-center gap-[0.22em] rounded-lg outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${className}`}
    >
      {chars.map((char, idx) => {
        const displayChar = char === ' ' ? '\u00A0' : char;
        return (
          <span
            key={`tile-${idx}`}
            ref={(el) => {
              if (!tileRefs.current[idx]) {
                tileRefs.current[idx] = {
                  root: null,
                  topStaticText: null,
                  bottomStaticText: null,
                  topFlap: null,
                  topFlapText: null,
                  bottomFlap: null,
                  bottomFlapText: null,
                  hingeAccent: null,
                };
              }
              tileRefs.current[idx].root = el;
            }}
            aria-hidden="true"
            onClick={(e) => {
              e.stopPropagation();
              triggerBoardRef.current?.(idx);
            }}
            className="relative inline-flex h-[1.68em] w-[1.22em] items-center justify-center rounded-[5px] border border-[#2A2F40] bg-[#0F1117] font-mono font-bold text-[#ECEEF2] shadow-[0_6px_16px_rgba(0,0,0,0.45)] transition-colors duration-150"
            style={{ perspective: '320px' }}
          >
            {/* Static top half (reveals next character behind falling top flap) */}
            <span className="absolute inset-x-0 top-0 h-1/2 overflow-hidden rounded-t-[4px] bg-[#151822]">
              <span
                ref={(el) => {
                  if (tileRefs.current[idx]) tileRefs.current[idx].topStaticText = el;
                }}
                className="flex h-[200%] w-full items-center justify-center leading-none"
              >
                {displayChar}
              </span>
            </span>

            {/* Static bottom half (holds previous character until bottom flap lands) */}
            <span className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden rounded-b-[4px] bg-[#0D1017]">
              <span
                ref={(el) => {
                  if (tileRefs.current[idx]) tileRefs.current[idx].bottomStaticText = el;
                }}
                className="flex h-[200%] w-full -translate-y-1/2 items-center justify-center leading-none"
              >
                {displayChar}
              </span>
            </span>

            {/* Animated 3D falling top flap */}
            <span
              ref={(el) => {
                if (tileRefs.current[idx]) tileRefs.current[idx].topFlap = el;
              }}
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-1/2 origin-bottom overflow-hidden rounded-t-[4px] bg-[#171B26] opacity-0 will-change-transform"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateX(-90deg)',
              }}
            >
              <span
                ref={(el) => {
                  if (tileRefs.current[idx]) tileRefs.current[idx].topFlapText = el;
                }}
                className="flex h-[200%] w-full items-center justify-center leading-none"
              >
                {displayChar}
              </span>
            </span>

            {/* Animated 3D unfolding bottom flap */}
            <span
              ref={(el) => {
                if (tileRefs.current[idx]) tileRefs.current[idx].bottomFlap = el;
              }}
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1/2 origin-top overflow-hidden rounded-b-[4px] bg-[#10131C] opacity-0 will-change-transform"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateX(90deg)',
              }}
            >
              <span
                ref={(el) => {
                  if (tileRefs.current[idx]) tileRefs.current[idx].bottomFlapText = el;
                }}
                className="flex h-[200%] w-full -translate-y-1/2 items-center justify-center leading-none"
              >
                {displayChar}
              </span>
            </span>

            {/* Center mechanical hinge split line + side axle notches */}
            <span className="pointer-events-none absolute inset-x-0 top-1/2 z-20 h-[1.5px] -translate-y-1/2 bg-[#07080B]" />
            <span
              ref={(el) => {
                if (tileRefs.current[idx]) tileRefs.current[idx].hingeAccent = el;
              }}
              className="pointer-events-none absolute inset-x-1 top-1/2 z-20 h-[1px] -translate-y-1/2 opacity-0 transition-opacity duration-150"
            />
            <span className="pointer-events-none absolute top-1/2 left-0 z-20 h-[5px] w-[2px] -translate-y-1/2 bg-[#2A2F40]" />
            <span className="pointer-events-none absolute top-1/2 right-0 z-20 h-[5px] w-[2px] -translate-y-1/2 bg-[#2A2F40]" />
          </span>
        );
      })}
    </div>
  );
};
