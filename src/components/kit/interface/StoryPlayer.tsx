import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';

export interface StorySlide {
  id: string;
  kicker: string;
  title: string;
  caption: string;
  metricLabel: string;
  metricValue: string;
  pattern: 'orbital' | 'isometric' | 'waveform' | 'radar' | 'lattice';
}

export interface StoryPlayerProps {
  /** Ordered sequence of editorial story slides */
  slides?: StorySlide[];
  /** Duration each segment plays before advancing in milliseconds */
  slideDurationMs?: number;
  /** Automatically advance through segments on mount */
  autoPlay?: boolean;
  /** Wrap back to the first segment after the final segment finishes */
  loop?: boolean;
  /** Accent highlight color for active progress bar, badges, and SVG geometry */
  accentColor?: string;
  /** Incrementing key to restart playback from slide 1 */
  replayKey?: number;
  /** Optional outer container className */
  className?: string;
}

export const DEFAULT_STORY_SLIDES: StorySlide[] = [
  {
    id: 'story-01',
    kicker: '01 // ARCHITECTURE',
    title: 'Deterministic Frame Budget',
    caption:
      'Every animation kernel clamps frame deltas to 50ms and pauses cleanly when tabs background.',
    metricLabel: 'FRAME CAP',
    metricValue: '16.6 ms',
    pattern: 'orbital',
  },
  {
    id: 'story-02',
    kicker: '02 // COMPOSITOR',
    title: 'Layered Depth Planes',
    caption:
      'Hardware-accelerated transforms isolate geometry from layout reflow across desktop and mobile.',
    metricLabel: 'GPU PASSES',
    metricValue: '2 LAYERS',
    pattern: 'isometric',
  },
  {
    id: 'story-03',
    kicker: '03 // SPRING KERNEL',
    title: 'Critically Damped Motion',
    caption:
      'Sub-stepped Hooke integration converts pointer velocity into tactile physical momentum.',
    metricLabel: 'SOLVER STEP',
    metricValue: '0.38 ms',
    pattern: 'waveform',
  },
  {
    id: 'story-04',
    kicker: '04 // TELEMETRY',
    title: 'Real-Time Signal Sweep',
    caption:
      'High-DPI vector overlays track scrubbing, active thresholds, and state transitions live.',
    metricLabel: 'SYNC RATE',
    metricValue: '120 Hz',
    pattern: 'radar',
  },
  {
    id: 'story-05',
    kicker: '05 // RUNTIME',
    title: 'Zero External Dependencies',
    caption:
      'Clean-room React 19 primitives built for direct copy-paste ownership with strict typing.',
    metricLabel: 'BUNDLE DELTA',
    metricValue: '0.0 KB',
    pattern: 'lattice',
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const StoryPatternBackdrop: React.FC<{
  pattern: StorySlide['pattern'];
  accentColor: string;
}> = ({ pattern, accentColor }) => {
  return (
    <svg
      viewBox="0 0 320 260"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`story-glow-${pattern}`} cx="50%" cy="38%" r="55%">
          <stop offset="0%" stopColor={accentColor} stopOpacity="0.22" />
          <stop offset="100%" stopColor="#0A0B0E" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="260" fill={`url(#story-glow-${pattern})`} />

      {pattern === 'orbital' && (
        <g transform="translate(160 112)">
          <circle r="86" stroke="#1E2230" strokeWidth="1" />
          <circle r="60" stroke="#2A2F40" strokeWidth="1" strokeDasharray="4 4" />
          <circle r="34" stroke={accentColor} strokeWidth="1.4" strokeOpacity="0.85" />
          <circle cx="60" cy="0" r="3.5" fill={accentColor} />
          <circle cx="-42" cy="-42" r="2.5" fill="#ECEEF2" />
          <circle cx="24" cy="24" r="2.5" fill="#9499A6" />
          <line x1="-96" y1="0" x2="96" y2="0" stroke="#1E2230" strokeWidth="1" />
          <line x1="0" y1="-96" x2="0" y2="96" stroke="#1E2230" strokeWidth="1" />
        </g>
      )}

      {pattern === 'isometric' && (
        <g transform="translate(160 114)">
          <polygon
            points="0,-54 78,-14 0,26 -78,-14"
            fill="#0F1117"
            stroke="#2A2F40"
            strokeWidth="1.2"
          />
          <polygon
            points="0,-32 78,8 0,48 -78,8"
            fill="#121622"
            fillOpacity="0.88"
            stroke="#636875"
            strokeWidth="1.1"
          />
          <polygon
            points="0,-10 78,30 0,70 -78,30"
            fill="#161922"
            fillOpacity="0.92"
            stroke={accentColor}
            strokeWidth="1.4"
          />
          <circle cx="0" cy="30" r="4" fill={accentColor} />
        </g>
      )}

      {pattern === 'waveform' && (
        <g>
          <path
            d="M 16 112 Q 62 56, 108 112 T 200 112 T 292 112"
            stroke="#2A2F40"
            strokeWidth="1.2"
          />
          <path
            d="M 16 112 Q 52 38, 88 112 T 160 112 T 232 112 T 304 112"
            stroke={accentColor}
            strokeWidth="1.6"
          />
          <path
            d="M 16 112 Q 70 156, 124 112 T 232 112 T 304 112"
            stroke="#636875"
            strokeWidth="1.1"
            strokeDasharray="3 4"
          />
          <circle cx="88" cy="112" r="3.5" fill="#ECEEF2" />
          <circle cx="160" cy="112" r="4" fill={accentColor} />
          <circle cx="232" cy="112" r="3.5" fill="#ECEEF2" />
        </g>
      )}

      {pattern === 'radar' && (
        <g transform="translate(160 112)">
          <circle r="84" stroke="#1E2230" strokeWidth="1" />
          <circle r="56" stroke="#2A2F40" strokeWidth="1" />
          <circle r="28" stroke="#2A2F40" strokeWidth="1" />
          <path d="M 0 0 L 68 -48 A 84 84 0 0 1 82 18 Z" fill={accentColor} fillOpacity="0.16" />
          <line x1="0" y1="0" x2="68" y2="-48" stroke={accentColor} strokeWidth="1.5" />
          <circle cx="42" cy="-24" r="3.5" fill={accentColor} />
          <circle cx="-36" cy="22" r="2.5" fill="#ECEEF2" />
          <circle cx="0" cy="0" r="3" fill="#ECEEF2" />
        </g>
      )}

      {pattern === 'lattice' && (
        <g stroke="#1E2230" strokeWidth="1">
          {[48, 88, 128, 168, 208, 248, 272].map((x) => (
            <line key={`vx-${x}`} x1={x} y1="36" x2={x} y2="188" />
          ))}
          {[48, 82, 116, 150, 184].map((y) => (
            <line key={`hy-${y}`} x1="36" y1={y} x2="284" y2={y} />
          ))}
          <rect
            x="88"
            y="82"
            width="120"
            height="68"
            rx="6"
            fill="#121622"
            fillOpacity="0.88"
            stroke={accentColor}
            strokeWidth="1.4"
          />
          <circle cx="128" cy="116" r="3.5" fill={accentColor} />
          <circle cx="168" cy="116" r="3.5" fill="#ECEEF2" />
          <line x1="128" y1="116" x2="168" y2="116" stroke={accentColor} strokeWidth="1.4" />
        </g>
      )}
    </svg>
  );
};

export const StoryPlayer: React.FC<StoryPlayerProps> = ({
  slides = DEFAULT_STORY_SLIDES,
  slideDurationMs = 4000,
  autoPlay = true,
  loop = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeSlides = useMemo(
    () => (slides.length > 0 ? slides : DEFAULT_STORY_SLIDES),
    [slides],
  );
  const count = safeSlides.length;

  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(!autoPlay);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  const progressFillRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const activeIdxRef = useRef<number>(0);
  const elapsedRef = useRef<number>(0);
  const durationRef = useRef<number>(Math.max(500, slideDurationMs));
  const pausedRef = useRef<boolean>(!autoPlay);
  const autoPlayRef = useRef<boolean>(autoPlay);
  const holdPausedRef = useRef<boolean>(false);
  const loopRef = useRef<boolean>(loop);
  const holdTimerRef = useRef<number | null>(null);
  const suppressNextTapRef = useRef<boolean>(false);

  useEffect(() => {
    durationRef.current = Math.max(500, slideDurationMs);
  }, [slideDurationMs]);

  useEffect(() => {
    loopRef.current = loop;
  }, [loop]);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    autoPlayRef.current = autoPlay;
    setIsPaused(!autoPlay);
    pausedRef.current = !autoPlay;
    if (autoPlay) {
      setIsCompleted(false);
    }
  }, [autoPlay]);

  const syncProgressBars = useCallback(
    (idx: number, ratio: number) => {
      const clamped = Math.max(0, Math.min(1, ratio));
      for (let i = 0; i < count; i++) {
        const bar = progressFillRefs.current[i];
        if (!bar) continue;
        if (i < idx) {
          bar.style.transform = 'scaleX(1)';
        } else if (i > idx) {
          bar.style.transform = 'scaleX(0)';
        } else {
          bar.style.transform = `scaleX(${clamped.toFixed(4)})`;
        }
      }
    },
    [count],
  );

  const jumpToSlide = useCallback(
    (targetIdx: number, resumeIfCompleted = true) => {
      const bounded = Math.max(0, Math.min(count - 1, targetIdx));
      activeIdxRef.current = bounded;
      elapsedRef.current = 0;
      setActiveIdx(bounded);
      syncProgressBars(bounded, 0);
      if (resumeIfCompleted) {
        setIsCompleted(false);
        if (autoPlay) {
          setIsPaused(false);
          pausedRef.current = false;
        }
      }
    },
    [autoPlay, count, syncProgressBars],
  );

  const goNext = useCallback(() => {
    const cur = activeIdxRef.current;
    if (cur < count - 1) {
      jumpToSlide(cur + 1);
    } else if (loopRef.current) {
      jumpToSlide(0);
    } else {
      elapsedRef.current = durationRef.current;
      syncProgressBars(cur, 1);
      setIsCompleted(true);
      setIsPaused(true);
      pausedRef.current = true;
    }
  }, [count, jumpToSlide, syncProgressBars]);

  const goPrev = useCallback(() => {
    const cur = activeIdxRef.current;
    if (cur > 0) {
      jumpToSlide(cur - 1);
    } else if (loopRef.current) {
      jumpToSlide(count - 1);
    } else {
      jumpToSlide(0);
    }
  }, [count, jumpToSlide]);

  // Reset from start on replayKey change or slides array change
  useEffect(() => {
    activeIdxRef.current = 0;
    elapsedRef.current = 0;
    setActiveIdx(0);
    setIsCompleted(false);
    setIsPaused(!autoPlayRef.current);
    pausedRef.current = !autoPlayRef.current;
    syncProgressBars(0, 0);
  }, [replayKey, safeSlides, syncProgressBars]);

  // Main RAF timer loop
  useEffect(() => {
    let reduced = prefersReducedMotion();
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
    };
    mql?.addEventListener('change', onMotionChange);

    let rafId = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      if (lastTime === 0) lastTime = now;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const duration = Math.max(500, durationRef.current);

      if (!pausedRef.current && !holdPausedRef.current) {
        const dtMs = Number.isFinite(dt) ? dt * 1000 : 0;
        elapsedRef.current += dtMs;

        if (elapsedRef.current >= duration) {
          const cur = activeIdxRef.current;
          if (cur < count - 1) {
            const next = cur + 1;
            activeIdxRef.current = next;
            elapsedRef.current = 0;
            setActiveIdx(next);
          } else if (loopRef.current) {
            activeIdxRef.current = 0;
            elapsedRef.current = 0;
            setActiveIdx(0);
          } else {
            elapsedRef.current = duration;
            pausedRef.current = true;
            setIsPaused(true);
            setIsCompleted(true);
          }
        }
      }

      const ratio = reduced && pausedRef.current
        ? elapsedRef.current / duration
        : elapsedRef.current / duration;
      syncProgressBars(activeIdxRef.current, ratio);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      mql?.removeEventListener('change', onMotionChange);
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
    };
  }, [count, syncProgressBars]);

  const togglePlayPause = () => {
    if (isCompleted) {
      jumpToSlide(0);
      setIsPaused(false);
      pausedRef.current = false;
      setIsCompleted(false);
      return;
    }
    const nextPaused = !isPaused;
    setIsPaused(nextPaused);
    pausedRef.current = nextPaused;
  };

  const handlePointerDownStage = () => {
    suppressNextTapRef.current = false;
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
    }
    holdTimerRef.current = window.setTimeout(() => {
      holdPausedRef.current = true;
      suppressNextTapRef.current = true;
    }, 180);
  };

  const handlePointerReleaseStage = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    holdPausedRef.current = false;
  };

  const handleZoneClick = (dir: -1 | 1) => {
    if (suppressNextTapRef.current) {
      suppressNextTapRef.current = false;
      return;
    }
    if (dir === -1) {
      goPrev();
    } else {
      goNext();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    } else if (e.key === ' ') {
      e.preventDefault();
      togglePlayPause();
    }
  };

  const currentSlide = safeSlides[activeIdx] ?? safeSlides[0];

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Timed story player"
      onKeyDown={handleKeyDown}
      className={`relative flex h-[412px] w-full max-w-[318px] flex-col justify-between overflow-hidden rounded-2xl border border-[#2A2F40] bg-[#0B0D13] shadow-[0_24px_60px_rgba(0,0,0,0.7)] outline-none select-none ${className}`}
    >
      {/* Procedural Geometric Backdrop */}
      <StoryPatternBackdrop pattern={currentSlide.pattern} accentColor={accentColor} />

      {/* Top Overlay: Segmented Progress Bars & Controls */}
      <div className="relative z-20 space-y-2.5 bg-gradient-to-b from-[#0A0B0E]/90 via-[#0A0B0E]/55 to-transparent px-3.5 pt-3.5 pb-4">
        {/* Progress Segments */}
        <div className="flex items-center gap-1.5">
          {safeSlides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Jump to story ${idx + 1}`}
              onClick={() => jumpToSlide(idx)}
              className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-[#2A2F40]/80 cursor-pointer"
            >
              <span
                ref={(node) => {
                  progressFillRefs.current[idx] = node;
                }}
                className="block h-full w-full origin-left rounded-full"
                style={{
                  backgroundColor: idx === activeIdx ? accentColor : '#ECEEF2',
                  transform: idx < activeIdx ? 'scaleX(1)' : 'scaleX(0)',
                }}
              />
            </button>
          ))}
        </div>

        {/* Header Row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]">
              <Sparkles className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
            </span>
            <div>
              <div className="font-mono text-[10px] font-medium tracking-wider text-[#ECEEF2]">
                KINETIKA // FIELD NOTES
              </div>
              <div className="font-mono text-[9px] text-[#636875]">
                SEGMENT {String(activeIdx + 1).padStart(2, '0')} OF{' '}
                {String(count).padStart(2, '0')}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={togglePlayPause}
            aria-label={isCompleted ? 'Restart story' : isPaused ? 'Play story' : 'Pause story'}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]/90 text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
          >
            {isCompleted ? (
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : isPaused ? (
              <Play className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : (
              <Pause className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      {/* Tap Left / Right Invisible Zones */}
      <div
        onPointerDown={handlePointerDownStage}
        onPointerUp={handlePointerReleaseStage}
        onPointerCancel={handlePointerReleaseStage}
        onPointerLeave={handlePointerReleaseStage}
        className="absolute inset-0 z-10 flex"
      >
        <button
          type="button"
          aria-label="Previous story segment"
          onClick={() => handleZoneClick(-1)}
          className="h-full w-[35%] cursor-pointer bg-transparent focus:outline-none"
        />
        <button
          type="button"
          aria-label="Next story segment"
          onClick={() => handleZoneClick(1)}
          className="h-full w-[65%] cursor-pointer bg-transparent focus:outline-none"
        />
      </div>

      {/* Editorial Narrative & Telemetry Card */}
      <div className="pointer-events-none relative z-20 mt-auto bg-gradient-to-t from-[#0A0B0E] via-[#0A0B0E]/92 to-transparent px-4 pt-12 pb-4">
        <div className="inline-flex items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922]/90 px-2 py-0.5 font-mono text-[9.5px] tracking-wider text-[#ECEEF2]">
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
          <span>{currentSlide.kicker}</span>
        </div>

        <h3 className="mt-2.5 text-[18px] leading-snug font-semibold tracking-tight text-[#ECEEF2]">
          {currentSlide.title}
        </h3>

        <p className="mt-1.5 text-[12px] leading-relaxed text-[#9499A6]">
          {currentSlide.caption}
        </p>

        <div className="pointer-events-auto mt-4 flex items-center justify-between border-t border-[#1E2230] pt-3">
          <div>
            <div className="font-mono text-[9px] text-[#636875]">{currentSlide.metricLabel}</div>
            <div
              className="font-mono text-[13px] font-semibold tabular-nums"
              style={{ color: accentColor }}
            >
              {currentSlide.metricValue}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous slide"
              className="flex h-7 w-7 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next slide"
              className="flex h-7 w-7 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
