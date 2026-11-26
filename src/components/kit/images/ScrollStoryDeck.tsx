import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react';

export interface ScrollStoryChapter {
  id: string;
  code: string;
  eyebrow: string;
  title: string;
  description: string;
  metricA: string;
  metricB: string;
  variant?: number;
}

export interface ScrollStoryDeckProps {
  /** Editorial chapters synchronized with the sticky visual plate showcase */
  chapters?: ScrollStoryChapter[];
  /** Display the calibrated vertical scroll progress rail with clickable chapter nodes */
  showProgressRail?: boolean;
  /** Accent color for active chapter framing, progress bar, and plate highlights */
  accentColor?: string;
  /** Optional outer className */
  className?: string;
}

export const DEFAULT_SCROLL_STORY_CHAPTERS: ScrollStoryChapter[] = [
  {
    id: 'ch-01',
    code: 'CH // 01',
    eyebrow: 'FOUNDATION DATUM',
    title: 'Primary Cantilever Truss',
    description:
      'Long-span triangulated steel chords establish a rigid horizontal datum above the exhibition plinth, balancing dead-load deflection across 48 meters.',
    metricA: 'SPAN 48.0M',
    metricB: 'STEEL S355',
    variant: 0,
  },
  {
    id: 'ch-02',
    code: 'CH // 02',
    eyebrow: 'VOLUMETRIC MASSING',
    title: 'Isometric Atrium Core',
    description:
      'Stepped precast concrete cores anchor the lateral wind frame while carving an oblique light well through three mezzanine levels.',
    metricA: 'ELEV +32.4M',
    metricB: 'MODULE 3.2M',
    variant: 1,
  },
  {
    id: 'ch-03',
    code: 'CH // 03',
    eyebrow: 'WAVE DISPERSION',
    title: 'Acoustic Diffuser Shell',
    description:
      'Concentric parabolic ceiling ribs scatter mid-frequency reflections radially toward perimeter absorbers for calibrated gallery acoustics.',
    metricA: 'RT60 0.64S',
    metricB: 'BAND 480HZ',
    variant: 2,
  },
  {
    id: 'ch-04',
    code: 'CH // 04',
    eyebrow: 'SOLAR ENVELOPE',
    title: 'Articulated Louvre Veil',
    description:
      'Anodized vertical aluminium fins pivot along calibrated solar angles to suppress direct afternoon glare while preserving north sky daylight.',
    metricA: 'TILT 28 DEG',
    metricB: 'SHGC 0.24',
    variant: 3,
  },
  {
    id: 'ch-05',
    code: 'CH // 05',
    eyebrow: 'ZENITH TOPOLOGY',
    title: 'Geodesic Horizon Crown',
    description:
      'A double-curvature space-frame ring seals the observatory aperture with 144 pinned tension nodes engineered for zero thermal bridging.',
    metricA: 'NODES 144',
    metricB: 'LOAD 420KN',
    variant: 4,
  },
];

const StoryPlateSvg: React.FC<{ variant: number; accentColor: string; uid: string }> = ({
  variant,
  accentColor,
  uid,
}) => {
  const mode = ((variant % 5) + 5) % 5;
  const bgId = `ssd-bg-${uid}-${mode}`;
  const glowId = `ssd-glow-${uid}-${mode}`;

  return (
    <svg
      viewBox="0 0 360 240"
      className="h-full w-full"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#090C14" />
          <stop offset="100%" stopColor="#141B2B" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="46%" r="58%">
          <stop offset="0%" stopColor={accentColor} stopOpacity="0.24" />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="360" height="240" fill={`url(#${bgId})`} />
      <rect width="360" height="240" fill={`url(#${glowId})`} />

      <g stroke="#1A2133" strokeWidth="0.9">
        <line x1="0" y1="60" x2="360" y2="60" />
        <line x1="0" y1="120" x2="360" y2="120" />
        <line x1="0" y1="180" x2="360" y2="180" />
        <line x1="72" y1="0" x2="72" y2="240" />
        <line x1="144" y1="0" x2="144" y2="240" />
        <line x1="216" y1="0" x2="216" y2="240" />
        <line x1="288" y1="0" x2="288" y2="240" />
      </g>

      {mode === 0 && (
        <g>
          <polygon points="48,184 180,48 312,184" fill="#111726" stroke="#3F4D6D" strokeWidth="1.4" />
          <line x1="94" y1="136" x2="266" y2="136" stroke="#526387" strokeWidth="1.1" />
          <line x1="180" y1="48" x2="180" y2="184" stroke="#3D4A68" strokeDasharray="4 4" />
          <path d="M112 184 L180 96 L248 184" stroke={accentColor} strokeWidth="2.1" />
          <circle cx="180" cy="96" r="15" fill="#0A0E17" stroke={accentColor} strokeWidth="1.5" />
          <circle cx="180" cy="96" r="3.8" fill={accentColor} />
        </g>
      )}

      {mode === 1 && (
        <g>
          <polygon points="180,40 274,88 180,136 86,88" fill="#171E31" stroke="#526288" strokeWidth="1.3" />
          <polygon points="86,88 180,136 180,192 86,144" fill="#101524" stroke="#384461" strokeWidth="1.3" />
          <polygon points="274,88 180,136 180,192 274,144" fill="#131B2D" stroke="#384461" strokeWidth="1.3" />
          <polygon points="180,64 238,94 180,124 122,94" fill="#0D1220" stroke={accentColor} strokeWidth="1.8" />
          <line x1="180" y1="40" x2="180" y2="192" stroke={accentColor} strokeOpacity="0.55" strokeDasharray="3 3" />
        </g>
      )}

      {mode === 2 && (
        <g>
          {[86, 66, 46, 26].map((r, idx) => (
            <circle
              key={r}
              cx="180"
              cy="120"
              r={r}
              stroke={idx === 1 ? accentColor : '#3C4866'}
              strokeWidth={idx === 1 ? 2 : 1.15}
              strokeDasharray={idx % 2 === 1 ? '6 4' : undefined}
            />
          ))}
          <line x1="76" y1="120" x2="284" y2="120" stroke="#2F3A54" />
          <line x1="180" y1="22" x2="180" y2="218" stroke="#2F3A54" />
          <circle cx="180" cy="120" r="6.5" fill={accentColor} />
        </g>
      )}

      {mode === 3 && (
        <g>
          <rect x="64" y="42" width="232" height="156" rx="4" fill="#101522" stroke="#33405C" strokeWidth="1.3" />
          {Array.from({ length: 10 }, (_, idx) => {
            const x = 86 + idx * 21;
            const active = idx === 4 || idx === 5;
            return (
              <g key={idx}>
                <line
                  x1={x}
                  y1="54"
                  x2={x - 16}
                  y2="186"
                  stroke={active ? accentColor : '#3E4B6A'}
                  strokeWidth={active ? 2.1 : 1.2}
                />
                <circle cx={x - 8} cy="120" r="2" fill={active ? accentColor : '#657292'} />
              </g>
            );
          })}
        </g>
      )}

      {mode === 4 && (
        <g>
          <polygon
            points="180,34 260,76 260,164 180,206 100,164 100,76"
            fill="#111726"
            stroke="#485678"
            strokeWidth="1.4"
          />
          <polygon
            points="180,58 234,88 234,152 180,182 126,152 126,88"
            stroke={accentColor}
            strokeWidth="1.8"
          />
          <line x1="100" y1="76" x2="260" y2="164" stroke="#313C57" />
          <line x1="260" y1="76" x2="100" y2="164" stroke="#313C57" />
          <circle cx="180" cy="120" r="9" fill="#0B0E16" stroke={accentColor} strokeWidth="1.4" />
        </g>
      )}

      <g stroke="#4E5973" strokeWidth="1.1">
        <path d="M16 24V16H24" />
        <path d="M336 16H344V24" />
        <path d="M16 216V224H24" />
        <path d="M336 224H344V216" />
      </g>
    </svg>
  );
};

export const ScrollStoryDeck: React.FC<ScrollStoryDeckProps> = ({
  chapters = DEFAULT_SCROLL_STORY_CHAPTERS,
  showProgressRail = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeChapters = useMemo(
    () => (chapters.length > 0 ? chapters : DEFAULT_SCROLL_STORY_CHAPTERS),
    [chapters],
  );
  const count = safeChapters.length;
  const rawUid = useId();
  const uid = useMemo(() => rawUid.replace(/[^a-zA-Z0-9_-]/g, ''), [rawUid]);

  const scrollViewportRef = useRef<HTMLDivElement | null>(null);
  const chapterRefs = useRef<(HTMLDivElement | null)[]>([]);
  const railFillRef = useRef<HTMLDivElement | null>(null);
  const mobileRailFillRef = useRef<HTMLDivElement | null>(null);
  const plateFrameRef = useRef<HTMLDivElement | null>(null);

  const [activeIndex, setActiveIndex] = useState<number>(0);

  const scrollPhysicsRef = useRef<{
    targetProgress: number;
    smoothProgress: number;
    velProgress: number;
    activeIdx: number;
    reducedMotion: boolean;
    wake: (() => void) | null;
  }>({
    targetProgress: 0,
    smoothProgress: 0,
    velProgress: 0,
    activeIdx: 0,
    reducedMotion: false,
    wake: null,
  });

  const scrollToChapter = useCallback(
    (idx: number) => {
      const viewport = scrollViewportRef.current;
      const targetEl = chapterRefs.current[idx];
      if (!viewport || !targetEl) return;

      const clamped = Math.max(0, Math.min(count - 1, idx));
      const targetTop = Math.max(0, targetEl.offsetTop - 16);
      viewport.scrollTo({
        top: targetTop,
        behavior: scrollPhysicsRef.current.reducedMotion ? 'auto' : 'smooth',
      });
      setActiveIndex(clamped);
    },
    [count],
  );

  useEffect(() => {
    const viewport = scrollViewportRef.current;
    if (!viewport) return undefined;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    scrollPhysicsRef.current.reducedMotion = mq.matches;

    const measureScroll = () => {
      const maxScroll = Math.max(1, viewport.scrollHeight - viewport.clientHeight);
      const ratio = Math.max(0, Math.min(1, viewport.scrollTop / maxScroll));
      scrollPhysicsRef.current.targetProgress = ratio;

      // Determine which chapter is nearest the focal reading band inside the framed viewport
      const focalY = viewport.scrollTop + viewport.clientHeight * 0.32;
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < count; i += 1) {
        const el = chapterRefs.current[i];
        if (!el) continue;
        const center = el.offsetTop + el.offsetHeight * 0.42;
        const dist = Math.abs(center - focalY);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }

      if (bestIdx !== scrollPhysicsRef.current.activeIdx) {
        scrollPhysicsRef.current.activeIdx = bestIdx;
        setActiveIndex(bestIdx);
      }

      scrollPhysicsRef.current.wake?.();
    };

    const onScroll = () => {
      measureScroll();
    };
    viewport.addEventListener('scroll', onScroll, { passive: true });

    const ro = new ResizeObserver(() => {
      measureScroll();
    });
    ro.observe(viewport);

    let rafId = 0;
    let lastTime = performance.now();
    let hidden = document.hidden;

    const applyVisuals = (p: number) => {
      if (railFillRef.current) {
        railFillRef.current.style.height = `${(p * 100).toFixed(2)}%`;
      }
      if (mobileRailFillRef.current) {
        mobileRailFillRef.current.style.width = `${(p * 100).toFixed(2)}%`;
      }
      if (plateFrameRef.current) {
        const microLift = (p - 0.5) * -8;
        plateFrameRef.current.style.transform = `translate3d(0, ${microLift.toFixed(2)}px, 0)`;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (hidden) return;

      const sp = scrollPhysicsRef.current;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (sp.reducedMotion) {
        sp.smoothProgress = sp.targetProgress;
        sp.velProgress = 0;
        applyVisuals(sp.smoothProgress);
        return;
      }

      const stiffness = 190;
      const damping = 24;
      const accel = (sp.targetProgress - sp.smoothProgress) * stiffness - sp.velProgress * damping;
      sp.velProgress += accel * dt;
      sp.smoothProgress = Math.max(0, Math.min(1, sp.smoothProgress + sp.velProgress * dt));

      applyVisuals(sp.smoothProgress);

      const settled =
        Math.abs(sp.targetProgress - sp.smoothProgress) < 0.001 &&
        Math.abs(sp.velProgress) < 0.002;
      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        sp.smoothProgress = sp.targetProgress;
        sp.velProgress = 0;
        applyVisuals(sp.smoothProgress);
      }
    };

    const wake = () => {
      if (rafId === 0 && !hidden) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };
    scrollPhysicsRef.current.wake = wake;

    measureScroll();
    applyVisuals(scrollPhysicsRef.current.smoothProgress);

    const onVisChange = () => {
      hidden = document.hidden;
      if (!hidden) wake();
    };
    document.addEventListener('visibilitychange', onVisChange);

    const onMotionChange = (e: MediaQueryListEvent) => {
      scrollPhysicsRef.current.reducedMotion = e.matches;
      if (e.matches) {
        scrollPhysicsRef.current.smoothProgress = scrollPhysicsRef.current.targetProgress;
        applyVisuals(scrollPhysicsRef.current.smoothProgress);
      }
    };
    mq.addEventListener('change', onMotionChange);

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      scrollPhysicsRef.current.wake = null;
      viewport.removeEventListener('scroll', onScroll);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisChange);
      mq.removeEventListener('change', onMotionChange);
    };
  }, [count]);

  useEffect(() => {
    scrollPhysicsRef.current.wake?.();
  }, [showProgressRail]);

  const activeChapter = safeChapters[activeIndex] ?? safeChapters[0];

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] select-none ${className}`}
    >
      {/* Top Operate Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0F1117] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <BookOpen className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="truncate font-mono text-[11px] font-medium text-[#ECEEF2]">
            {activeChapter.code} · {activeChapter.title}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
            {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={() => scrollToChapter(Math.max(0, activeIndex - 1))}
            disabled={activeIndex === 0}
            aria-label="Previous chapter"
            className="flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] disabled:opacity-40 cursor-pointer disabled:cursor-default"
          >
            <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => scrollToChapter(Math.min(count - 1, activeIndex + 1))}
            disabled={activeIndex === count - 1}
            aria-label="Next chapter"
            className="flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] disabled:opacity-40 cursor-pointer disabled:cursor-default"
          >
            <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Self-Contained Framed Scrollable Viewport */}
      <div
        ref={scrollViewportRef}
        className="relative h-[386px] w-full overflow-y-auto overscroll-contain bg-[#0A0B0E]"
      >
        <div className="grid grid-cols-1 items-start gap-4 p-4 sm:grid-cols-[1fr_1.06fr] sm:p-5">
          {/* Sticky Architectural Plate Showcase */}
          <div className="order-first sticky top-0 z-10 bg-[#0A0B0E] pb-2 sm:order-last sm:top-2 sm:pb-0">
            <div className="flex items-stretch gap-2.5">
              <div
                ref={plateFrameRef}
                className="relative flex-1 overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-xl"
                style={{ willChange: 'transform' }}
              >
                <div className="relative h-[176px] w-full overflow-hidden border-b border-[#1E2230] sm:h-[234px]">
                  {safeChapters.map((ch, idx) => {
                    const visible = idx === activeIndex;
                    return (
                      <div
                        key={ch.id}
                        className="absolute inset-0 transition-all duration-300"
                        style={{
                          opacity: visible ? 1 : 0,
                          transform: visible ? 'scale(1)' : 'scale(1.03)',
                          pointerEvents: visible ? 'auto' : 'none',
                        }}
                      >
                        <StoryPlateSvg
                          variant={ch.variant ?? idx}
                          accentColor={accentColor}
                          uid={uid}
                        />
                      </div>
                    );
                  })}

                  <span className="absolute top-2.5 left-2.5 rounded border border-[#2A2F40] bg-[#0A0B0E]/90 px-2 py-0.5 font-mono text-[9.5px] tracking-wider text-[#ECEEF2]">
                    {activeChapter.code}
                  </span>
                  <span
                    className="absolute top-2.5 right-2.5 rounded border px-2 py-0.5 font-mono text-[9.5px] tracking-wider"
                    style={{
                      borderColor: `${accentColor}66`,
                      backgroundColor: '#0A0B0E',
                      color: accentColor,
                    }}
                  >
                    {activeChapter.eyebrow}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold text-[#ECEEF2]">
                      {activeChapter.title}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-[#9499A6]">
                      <span>{activeChapter.metricA}</span>
                      <span className="text-[#2A2F40]">/</span>
                      <span>{activeChapter.metricB}</span>
                    </div>
                  </div>
                </div>
                {showProgressRail && (
                  <div className="h-[2px] w-full bg-[#161922] sm:hidden">
                    <div
                      ref={mobileRailFillRef}
                      className="h-full"
                      style={{ width: '0%', backgroundColor: accentColor }}
                    />
                  </div>
                )}
              </div>

              {/* Calibrated Vertical Progress Rail */}
              {showProgressRail && (
                <div className="hidden sm:flex w-6 shrink-0 flex-col items-center justify-between rounded-lg border border-[#1E2230] bg-[#0F1117] py-2.5">
                  <div className="relative flex w-1 flex-1 flex-col items-center overflow-hidden rounded-full bg-[#161922]">
                    <div
                      ref={railFillRef}
                      className="w-full rounded-full"
                      style={{
                        height: '0%',
                        backgroundColor: accentColor,
                      }}
                    />
                  </div>
                  <div className="mt-2.5 flex flex-col items-center gap-1.5">
                    {safeChapters.map((ch, idx) => {
                      const active = idx === activeIndex;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => scrollToChapter(idx)}
                          aria-label={`Jump to ${ch.title}`}
                          className="flex h-3 w-3 items-center justify-center rounded-full transition-transform hover:scale-125 cursor-pointer"
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full transition-all"
                            style={{
                              backgroundColor: active ? accentColor : '#2A2F40',
                              transform: active ? 'scale(1.4)' : 'scale(1)',
                            }}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Scrollable Editorial Chapters Column */}
          <div className="order-last space-y-3.5 pb-20 sm:order-first">
            {safeChapters.map((ch, idx) => {
              const active = idx === activeIndex;
              return (
                <div
                  key={ch.id}
                  ref={(el) => {
                    chapterRefs.current[idx] = el;
                  }}
                  onClick={() => scrollToChapter(idx)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      scrollToChapter(idx);
                    }
                  }}
                  className="rounded-lg border p-4 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#3B82F6]"
                  style={{
                    borderColor: active ? accentColor : '#1E2230',
                    backgroundColor: active ? '#121624' : '#0F1117',
                    opacity: active ? 1 : 0.72,
                  }}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                    <span style={{ color: active ? accentColor : '#9499A6' }}>{ch.code}</span>
                    <span className="text-[#636875]">{ch.eyebrow}</span>
                  </div>
                  <h3 className="mt-1.5 text-[14px] font-semibold tracking-tight text-[#ECEEF2]">
                    {ch.title}
                  </h3>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-[#9499A6]">
                    {ch.description}
                  </p>
                  <div className="mt-3 flex items-center gap-2 border-t border-[#1E2230] pt-2.5 font-mono text-[10px] text-[#636875]">
                    <span className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 text-[#9499A6]">
                      {ch.metricA}
                    </span>
                    <span className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 text-[#9499A6]">
                      {ch.metricB}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Scroll Hint Strip */}
      <div className="flex items-center justify-between border-t border-[#1E2230] bg-[#0F1117] px-4 py-2 font-mono text-[10.5px] text-[#636875]">
        <span>SCROLL INSIDE FRAME TO SYNC PLATES</span>
        <span style={{ color: accentColor }}>
          {showProgressRail ? 'PROGRESS RAIL ON' : 'PROGRESS RAIL OFF'}
        </span>
      </div>
    </div>
  );
};
