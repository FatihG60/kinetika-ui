import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Compass } from 'lucide-react';

export interface ParallaxCarouselSlide {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  tag: string;
  imageSrc?: string;
  variant?: number;
}

export interface ParallaxCarouselProps {
  /** Slides rendered inside the parallax carousel */
  slides?: ParallaxCarouselSlide[];
  /** Opposing horizontal parallax offset strength in pixels */
  parallaxStrength?: number;
  /** Gap spacing between slide cards in pixels */
  cardGap?: number;
  /** Enable infinite seamless looping around the deck */
  loop?: boolean;
  /** Automatically advance through slides when idle */
  autoPlay?: boolean;
  /** Accent color for active indicators, borders, and vector highlights */
  accentColor?: string;
  /** Optional outer wrapper className */
  className?: string;
}

export const DEFAULT_CAROUSEL_SLIDES: ParallaxCarouselSlide[] = [
  {
    id: 'plate-01',
    code: 'PLT // 01',
    title: 'Cantilever Atrium Section',
    subtitle: 'Structural steel truss & skylight aperture study',
    tag: 'STRUCTURE',
    variant: 0,
  },
  {
    id: 'plate-02',
    code: 'PLT // 02',
    title: 'Isometric Monolith Pavilion',
    subtitle: 'Stepped concrete volumes with recessed glazing',
    tag: 'MASSING',
    variant: 1,
  },
  {
    id: 'plate-03',
    code: 'PLT // 03',
    title: 'Acoustic Chamber Array',
    subtitle: 'Radial harmonic diffuser baffles & focal axis',
    tag: 'ACOUSTICS',
    variant: 2,
  },
  {
    id: 'plate-04',
    code: 'PLT // 04',
    title: 'Kinetic Louvre Elevation',
    subtitle: 'Solar-tracking vertical fins on curtain wall',
    tag: 'ENVELOPE',
    variant: 3,
  },
  {
    id: 'plate-05',
    code: 'PLT // 05',
    title: 'Geodesic Observatory Shell',
    subtitle: 'Triangulated orbital frame & horizon zenith ring',
    tag: 'TOPOLOGY',
    variant: 4,
  },
  {
    id: 'plate-06',
    code: 'PLT // 06',
    title: 'Subterranean Vault Axis',
    subtitle: 'Parabolic rib compression tunnel elevation',
    tag: 'SECTION',
    variant: 5,
  },
];

const ArchitecturalPlateArtwork: React.FC<{ variant: number; accentColor: string }> = ({
  variant,
  accentColor,
}) => {
  const mode = ((variant % 6) + 6) % 6;

  return (
    <svg
      viewBox="0 0 560 320"
      className="h-full w-full"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`bg-${mode}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0C0F17" />
          <stop offset="100%" stopColor="#141926" />
        </linearGradient>
        <radialGradient id={`glow-${mode}`} cx="50%" cy="48%" r="55%">
          <stop offset="0%" stopColor={accentColor} stopOpacity="0.18" />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="560" height="320" fill={`url(#bg-${mode})`} />
      <rect width="560" height="320" fill={`url(#glow-${mode})`} />

      {/* Technical drafting grid */}
      <g stroke="#1C2233" strokeWidth="1">
        <line x1="0" y1="80" x2="560" y2="80" />
        <line x1="0" y1="160" x2="560" y2="160" />
        <line x1="0" y1="240" x2="560" y2="240" />
        <line x1="140" y1="0" x2="140" y2="320" />
        <line x1="280" y1="0" x2="280" y2="320" />
        <line x1="420" y1="0" x2="420" y2="320" />
      </g>

      {mode === 0 && (
        <g>
          <polygon points="72,235 280,72 488,235" fill="#121724" stroke="#36415C" strokeWidth="1.5" />
          <line x1="138" y1="184" x2="422" y2="184" stroke="#4D5B7D" strokeWidth="1.2" />
          <line x1="280" y1="72" x2="280" y2="235" stroke="#4D5B7D" strokeWidth="1.2" strokeDasharray="4 4" />
          <line x1="280" y1="72" x2="176" y2="235" stroke="#2D374F" strokeWidth="1.2" />
          <line x1="280" y1="72" x2="384" y2="235" stroke="#2D374F" strokeWidth="1.2" />
          <path d="M176 235 L280 132 L384 235" stroke={accentColor} strokeWidth="2" />
          <circle cx="280" cy="132" r="22" stroke={accentColor} strokeWidth="1.5" fill="#0C0F17" />
          <circle cx="280" cy="132" r="5" fill={accentColor} />
        </g>
      )}

      {mode === 1 && (
        <g>
          <polygon points="280,62 410,126 280,190 150,126" fill="#171E2E" stroke="#4C5A7A" strokeWidth="1.4" />
          <polygon points="150,126 280,190 280,262 150,198" fill="#111623" stroke="#38435E" strokeWidth="1.4" />
          <polygon points="410,126 280,190 280,262 410,198" fill="#141A29" stroke="#38435E" strokeWidth="1.4" />
          <polygon points="280,96 364,138 280,180 196,138" stroke={accentColor} strokeWidth="1.8" fill="#0E131F" />
          <line x1="280" y1="62" x2="280" y2="262" stroke={accentColor} strokeOpacity="0.65" strokeDasharray="3 4" />
        </g>
      )}

      {mode === 2 && (
        <g>
          {[116, 92, 68, 44, 22].map((r, i) => (
            <circle
              key={r}
              cx="280"
              cy="160"
              r={r}
              stroke={i === 2 ? accentColor : '#384461'}
              strokeWidth={i === 2 ? 2 : 1.25}
              strokeDasharray={i % 2 === 1 ? '6 5' : undefined}
            />
          ))}
          <line x1="126" y1="160" x2="434" y2="160" stroke="#2D364E" strokeWidth="1" />
          <line x1="280" y1="34" x2="280" y2="286" stroke="#2D364E" strokeWidth="1" />
          <circle cx="280" cy="160" r="8" fill={accentColor} />
        </g>
      )}

      {mode === 3 && (
        <g>
          <rect x="108" y="64" width="344" height="192" rx="4" fill="#101522" stroke="#2E374F" strokeWidth="1.4" />
          {Array.from({ length: 13 }, (_, idx) => {
            const x = 132 + idx * 24;
            const isFocus = idx === 6 || idx === 7;
            return (
              <g key={idx}>
                <line
                  x1={x}
                  y1="76"
                  x2={x - 16}
                  y2="244"
                  stroke={isFocus ? accentColor : '#3A4663'}
                  strokeWidth={isFocus ? 2.2 : 1.3}
                />
                <circle cx={x - 8} cy="160" r="2.2" fill={isFocus ? accentColor : '#5D6A8A'} />
              </g>
            );
          })}
        </g>
      )}

      {mode === 4 && (
        <g>
          <polygon
            points="280,52 382,110 382,210 280,268 178,210 178,110"
            fill="#121826"
            stroke="#465373"
            strokeWidth="1.5"
          />
          <polygon
            points="280,82 356,125 356,195 280,238 204,195 204,125"
            stroke={accentColor}
            strokeWidth="1.75"
          />
          <line x1="178" y1="110" x2="382" y2="210" stroke="#313B54" strokeWidth="1.1" />
          <line x1="382" y1="110" x2="178" y2="210" stroke="#313B54" strokeWidth="1.1" />
          <line x1="280" y1="52" x2="280" y2="268" stroke="#313B54" strokeWidth="1.1" />
          <circle cx="280" cy="160" r="14" fill="#0C0F17" stroke={accentColor} strokeWidth="1.6" />
        </g>
      )}

      {mode === 5 && (
        <g>
          {[0, 1, 2, 3, 4].map((step) => {
            const inset = step * 26;
            const active = step === 2;
            return (
              <path
                key={step}
                d={`M ${108 + inset} 252 V ${138 + step * 10} C ${108 + inset} ${64 + step * 14}, ${
                  452 - inset
                } ${64 + step * 14}, ${452 - inset} ${138 + step * 10} V 252`}
                stroke={active ? accentColor : '#3E4A68'}
                strokeWidth={active ? 2 : 1.3}
              />
            );
          })}
          <line x1="88" y1="252" x2="472" y2="252" stroke="#4D5B7D" strokeWidth="1.4" />
        </g>
      )}

      {/* Corner registration marks */}
      <g stroke="#505A73" strokeWidth="1.2">
        <path d="M22 34V22H34" />
        <path d="M526 22H538V34" />
        <path d="M22 286V298H34" />
        <path d="M526 298H538V286" />
      </g>
    </svg>
  );
};

export const ParallaxCarousel: React.FC<ParallaxCarouselProps> = ({
  slides = DEFAULT_CAROUSEL_SLIDES,
  parallaxStrength = 36,
  cardGap = 20,
  loop = true,
  autoPlay = false,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeSlides = useMemo(
    () => (slides.length > 0 ? slides : DEFAULT_CAROUSEL_SLIDES),
    [slides],
  );
  const count = safeSlides.length;

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const artRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [dragging, setDragging] = useState<boolean>(false);

  const engineRef = useRef({
    pos: 0,
    targetPos: 0,
    vel: 0,
    isDown: false,
    startX: 0,
    lastX: 0,
    travel: 0,
    lastMoveTime: 0,
    dragVel: 0,
    hovering: false,
    autoTimer: 0,
    viewportWidth: 720,
    activeIndex: 0,
  });

  const snapToDelta = useCallback(
    (delta: number) => {
      const eng = engineRef.current;
      let nextTarget = Math.round(eng.targetPos) + delta;
      if (!loop) {
        nextTarget = Math.max(0, Math.min(count - 1, nextTarget));
      }
      eng.targetPos = nextTarget;
      eng.autoTimer = 0;
    },
    [count, loop],
  );

  const goToWrappedIndex = useCallback(
    (targetIdx: number) => {
      const eng = engineRef.current;
      if (count <= 0) return;
      if (!loop) {
        eng.targetPos = Math.max(0, Math.min(count - 1, targetIdx));
        eng.autoTimer = 0;
        return;
      }
      const currentRound = Math.round(eng.targetPos);
      const currentMod = ((currentRound % count) + count) % count;
      let delta = targetIdx - currentMod;
      if (delta > count * 0.5) delta -= count;
      if (delta < -count * 0.5) delta += count;
      eng.targetPos = currentRound + delta;
      eng.autoTimer = 0;
    },
    [count, loop],
  );

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;

    const eng = engineRef.current;
    if (!loop && count > 0) {
      const wrapped = ((Math.round(eng.targetPos) % count) + count) % count;
      eng.pos = wrapped;
      eng.targetPos = wrapped;
      eng.vel = 0;
    }

    const syncSize = () => {
      const rect = viewport.getBoundingClientRect();
      if (rect.width > 0) {
        eng.viewportWidth = rect.width;
      }
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(viewport);

    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;
      const reducedMotion = Boolean(reducedMotionMq?.matches);

      const cardWidth = Math.min(440, Math.max(210, eng.viewportWidth * 0.64));
      const stride = cardWidth + cardGap;

      if (!eng.isDown) {
        if (autoPlay && !eng.hovering && !reducedMotion && count > 1) {
          eng.autoTimer += dt;
          if (eng.autoTimer >= 3.4) {
            eng.autoTimer = 0;
            if (loop) {
              eng.targetPos += 1;
            } else {
              const cur = Math.round(eng.targetPos);
              eng.targetPos = cur >= count - 1 ? 0 : cur + 1;
            }
          }
        }

        if (reducedMotion) {
          eng.pos = eng.targetPos;
          eng.vel = 0;
        } else {
          const force = (eng.targetPos - eng.pos) * 145;
          eng.vel = (eng.vel + force * dt) * Math.exp(-14 * dt);
          eng.pos += eng.vel * dt;
          if (Math.abs(eng.targetPos - eng.pos) < 0.0005 && Math.abs(eng.vel) < 0.002) {
            eng.pos = eng.targetPos;
            eng.vel = 0;
          }
        }
      }

      // Compute nearest logical index and update React state only on boundary cross
      const rawRound = Math.round(eng.pos);
      const nearestIdx = loop
        ? ((rawRound % count) + count) % count
        : Math.max(0, Math.min(count - 1, rawRound));

      if (nearestIdx !== eng.activeIndex) {
        eng.activeIndex = nearestIdx;
        setActiveIndex(nearestIdx);
      }

      const canWrap = loop && count >= 3;
      const clampedPos = eng.pos;

      for (let i = 0; i < count; i += 1) {
        const cardEl = cardRefs.current[i];
        const artEl = artRefs.current[i];
        if (!cardEl) continue;

        let rel: number;
        if (canWrap) {
          const modPos = ((clampedPos % count) + count) % count;
          rel = i - modPos;
          if (rel > count * 0.5) rel -= count;
          if (rel < -count * 0.5) rel += count;
        } else if (loop && count === 2) {
          const modPos = ((clampedPos % 2) + 2) % 2;
          rel = i - modPos;
          if (rel > 1) rel -= 2;
          if (rel <= -1) rel += 2;
        } else {
          rel = i - clampedPos;
        }

        const absRel = Math.abs(rel);
        const tx = rel * stride;
        const scale = 1 - Math.min(0.09, absRel * 0.048);
        const isWrapSeam = canWrap && absRel >= count * 0.5 - 0.25;
        const opacity = isWrapSeam ? 0 : Math.max(0.28, 1 - absRel * 0.26);
        const zIndex = 20 - Math.round(absRel * 4);

        cardEl.style.width = `${cardWidth.toFixed(1)}px`;
        cardEl.style.transform = `translate3d(calc(-50% + ${tx.toFixed(2)}px), -50%, 0) scale(${scale.toFixed(
          4,
        )})`;
        cardEl.style.opacity = opacity.toFixed(3);
        cardEl.style.zIndex = String(zIndex);
        cardEl.style.pointerEvents = opacity < 0.05 ? 'none' : 'auto';

        if (artEl) {
          const maxShift = parallaxStrength * 1.35;
          const shiftX = Math.max(-maxShift, Math.min(maxShift, -rel * parallaxStrength));
          artEl.style.transform = `translate3d(${shiftX.toFixed(2)}px, 0, 0)`;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [autoPlay, cardGap, count, loop, parallaxStrength]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button[data-carousel-control]')) return;
    const eng = engineRef.current;
    eng.isDown = true;
    eng.startX = e.clientX;
    eng.lastX = e.clientX;
    eng.travel = 0;
    eng.dragVel = 0;
    eng.vel = 0;
    eng.lastMoveTime = performance.now();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const eng = engineRef.current;
    if (!eng.isDown) return;

    const now = performance.now();
    const dx = e.clientX - eng.lastX;
    const elapsed = Math.max(0.008, (now - eng.lastMoveTime) / 1000);
    eng.lastX = e.clientX;
    eng.lastMoveTime = now;
    eng.travel += Math.abs(dx);

    if (eng.travel >= 6) {
      if (!dragging) setDragging(true);
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Pointer capture unavailable
        }
      }
      const cardWidth = Math.min(440, Math.max(210, eng.viewportWidth * 0.64));
      const stride = cardWidth + cardGap;
      let deltaSlide = -dx / stride;

      if (!loop && (eng.pos < 0 || eng.pos > count - 1)) {
        deltaSlide *= 0.32;
      }

      eng.pos += deltaSlide;
      eng.targetPos = eng.pos;
      const instVel = deltaSlide / elapsed;
      eng.dragVel = eng.dragVel * 0.55 + instVel * 0.45;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const eng = engineRef.current;
    if (!eng.isDown) return;
    eng.isDown = false;
    setDragging(false);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (eng.travel >= 6) {
      const projected = eng.pos + Math.max(-1.6, Math.min(1.6, eng.dragVel * 0.16));
      let nextIdx = Math.round(projected);
      if (!loop) {
        nextIdx = Math.max(0, Math.min(count - 1, nextIdx));
      }
      eng.targetPos = nextIdx;
      eng.vel = eng.dragVel * 0.45;
    }
    eng.autoTimer = 0;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      snapToDelta(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      snapToDelta(1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      goToWrappedIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      goToWrappedIndex(count - 1);
    }
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Architectural parallax gallery"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerEnter={() => {
        engineRef.current.hovering = true;
      }}
      onPointerLeave={() => {
        engineRef.current.hovering = false;
      }}
      className={`relative flex w-full flex-col gap-3 rounded-xl border border-[#1E2230] bg-[#0A0B0E] p-4 outline-none focus-visible:border-[#3B82F6] select-none ${className}`}
    >
      {/* Header strip */}
      <div className="flex items-center justify-between px-1 text-[11px] font-mono text-[#636875]">
        <div className="flex items-center gap-2">
          <Compass className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="text-[#9499A6]">PARALLAX PLATE DECK</span>
        </div>
        <span className="tabular-nums text-[#ECEEF2]">
          {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
        </span>
      </div>

      {/* Stage Viewport */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative h-[280px] w-full overflow-hidden rounded-lg border border-[#1E2230] bg-[#08090C] touch-pan-y ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {safeSlides.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div
              key={slide.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              onClick={() => {
                if (engineRef.current.travel < 6) {
                  goToWrappedIndex(idx);
                }
              }}
              className="absolute top-1/2 left-1/2 overflow-hidden rounded-lg border bg-[#0F1117] shadow-2xl transition-colors will-change-transform"
              style={{
                borderColor: isActive ? `${accentColor}77` : '#1E2230',
              }}
            >
              {/* Parallax Artwork Frame */}
              <div className="relative h-[180px] w-full overflow-hidden border-b border-[#1E2230] bg-[#0C0F17]">
                <div
                  ref={(el) => {
                    artRefs.current[idx] = el;
                  }}
                  className="absolute inset-y-0 -inset-x-[18%] will-change-transform"
                >
                  {slide.imageSrc ? (
                    <img
                      src={slide.imageSrc}
                      alt={slide.title}
                      className="h-full w-full object-cover"
                      draggable={false}
                    />
                  ) : (
                    <ArchitecturalPlateArtwork
                      variant={slide.variant ?? idx}
                      accentColor={accentColor}
                    />
                  )}
                </div>

                {/* Top metadata badge */}
                <div className="pointer-events-none absolute top-2.5 right-2.5 left-2.5 flex items-center justify-between font-mono text-[10px]">
                  <span
                    className="rounded border border-[#2A2F40] bg-[#0A0B0E]/85 px-2 py-0.5 backdrop-blur-sm"
                    style={{ color: accentColor }}
                  >
                    {slide.code}
                  </span>
                  <span className="rounded border border-[#1E2230] bg-[#0A0B0E]/85 px-2 py-0.5 text-[#9499A6] backdrop-blur-sm">
                    {slide.tag}
                  </span>
                </div>
              </div>

              {/* Card caption footer */}
              <div className="flex items-center justify-between gap-2 bg-[#0F1117] px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-medium text-[#ECEEF2]">
                    {slide.title}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-[#9499A6]">
                    {slide.subtitle}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Edge Vignette Mask */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-30 w-10 bg-gradient-to-r from-[#08090C] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-30 w-10 bg-gradient-to-l from-[#08090C] to-transparent"
        />
      </div>

      {/* Controls & Indicator Dots */}
      <div className="flex items-center justify-between gap-3 px-1">
        <span className="hidden sm:inline font-mono text-[10.5px] text-[#636875]">
          DRAG, CLICK OR USE ARROWS
        </span>

        <div className="flex items-center gap-1.5" role="tablist" aria-label="Slide indicators">
          {safeSlides.map((slide, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                data-carousel-control
                role="tab"
                aria-selected={active}
                aria-label={`Go to ${slide.title}`}
                onClick={() => goToWrappedIndex(idx)}
                className="h-1.5 rounded-full transition-all cursor-pointer"
                style={{
                  width: active ? '20px' : '6px',
                  backgroundColor: active ? accentColor : '#2A2F40',
                }}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-carousel-control
            aria-label="Previous slide"
            disabled={!loop && activeIndex === 0}
            onClick={() => snapToDelta(-1)}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            data-carousel-control
            aria-label="Next slide"
            disabled={!loop && activeIndex === count - 1}
            onClick={() => snapToDelta(1)}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
};
