import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BadgeCheck, Pause, Play, Quote } from 'lucide-react';

export interface TestimonialItem {
  id: string;
  quote: string;
  author: string;
  role: string;
  company: string;
  initials: string;
  badgeVariant: 'grid' | 'rings' | 'hex' | 'prism' | 'cross' | 'orbit';
  metricTag: string;
}

export interface TestimonialWallProps {
  /** Quote entries distributed across vertical marquee lanes */
  items?: TestimonialItem[];
  /** Vertical drift speed in pixels per second */
  speed?: number;
  /** Smoothly decelerates lane drift when pointer hovers over the wall */
  pauseOnHover?: boolean;
  /** Number of masonry marquee columns on standard containers (2 or 3) */
  columns?: number;
  /** Primary accent color used for monogram badges, active borders, and tags */
  accentColor?: string;
  /** Optional outer container className */
  className?: string;
}

export const DEFAULT_TESTIMONIALS: TestimonialItem[] = [
  {
    id: 't-01',
    quote:
      'Replacing three heavy motion packages with Kinetika cut our main-thread hydration cost by 41% without losing spring fidelity.',
    author: 'Elena Vance',
    role: 'Principal Frontend Architect',
    company: 'Vortex Compute',
    initials: 'EV',
    badgeVariant: 'grid',
    metricTag: '-41% bundle',
  },
  {
    id: 't-02',
    quote:
      'The dt-clamped physics loops stay deterministic even when engineers switch between twelve telemetry tabs in Chrome.',
    author: 'Marcus Chen',
    role: 'Staff UI Engineer',
    company: 'ChronoDB',
    initials: 'MC',
    badgeVariant: 'rings',
    metricTag: '120fps lock',
  },
  {
    id: 't-03',
    quote:
      'Every component matches our Operate dark palette straight out of the box. Zero overrides needed for production ship.',
    author: 'Nadia Lindqvist',
    role: 'Head of Design Systems',
    company: 'Axion Labs',
    initials: 'NL',
    badgeVariant: 'hex',
    metricTag: '0 overrides',
  },
  {
    id: 't-04',
    quote:
      'Our pricing conversion lifted 18% the week we deployed PricingMatrix with the rolling annual odometer toggle.',
    author: 'Devon Patel',
    role: 'VP of Product Growth',
    company: 'Strata Cloud',
    initials: 'DP',
    badgeVariant: 'prism',
    metricTag: '+18% conv',
  },
  {
    id: 't-05',
    quote:
      'Strict React 19 ref hygiene and clean WebGL fallback coverage meant our QA compliance audit passed on the first run.',
    author: 'Sora Takahashi',
    role: 'Platform Lead',
    company: 'Kuroda Systems',
    initials: 'ST',
    badgeVariant: 'cross',
    metricTag: '100% pass',
  },
  {
    id: 't-06',
    quote:
      'The unified Bento border spotlight feels physical and restrained. Clients immediately notice the craftsmanship.',
    author: 'Lucas Meyer',
    role: 'Founding Designer',
    company: 'Northbeam IO',
    initials: 'LM',
    badgeVariant: 'orbit',
    metricTag: 'p99 0.4ms',
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return `rgba(59, 130, 246, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const GeometricMonogram: React.FC<{
  initials: string;
  variant: TestimonialItem['badgeVariant'];
  accentColor: string;
}> = ({ initials, variant, accentColor }) => {
  return (
    <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#2A2F40] bg-[#161922]">
      <svg
        viewBox="0 0 36 36"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
        aria-hidden="true"
      >
        {variant === 'grid' && (
          <>
            <path d="M12 0V36M24 0V36M0 12H36M0 24H36" stroke="#2A2F40" strokeWidth="1" />
            <circle cx="28" cy="8" r="2" fill={accentColor} />
          </>
        )}
        {variant === 'rings' && (
          <>
            <circle cx="18" cy="18" r="14" fill="none" stroke="#2A2F40" strokeWidth="1" />
            <circle cx="18" cy="18" r="8" fill="none" stroke={accentColor} strokeWidth="1" />
          </>
        )}
        {variant === 'hex' && (
          <polygon
            points="18,3 31,10.5 31,25.5 18,33 5,25.5 5,10.5"
            fill="none"
            stroke={accentColor}
            strokeWidth="1"
          />
        )}
        {variant === 'prism' && (
          <>
            <polygon points="18,4 32,30 4,30" fill="none" stroke="#2A2F40" strokeWidth="1" />
            <line x1="18" y1="4" x2="18" y2="30" stroke={accentColor} strokeWidth="1" />
          </>
        )}
        {variant === 'cross' && (
          <>
            <line x1="4" y1="4" x2="32" y2="32" stroke="#2A2F40" strokeWidth="1" />
            <line x1="32" y1="4" x2="4" y2="32" stroke={accentColor} strokeWidth="1" />
          </>
        )}
        {variant === 'orbit' && (
          <>
            <ellipse
              cx="18"
              cy="18"
              rx="14"
              ry="7"
              transform="rotate(-25 18 18)"
              fill="none"
              stroke={accentColor}
              strokeWidth="1"
            />
            <circle cx="29" cy="13" r="2" fill={accentColor} />
          </>
        )}
      </svg>
      <span className="relative z-10 font-mono text-[11px] font-semibold tracking-tight text-[#ECEEF2]">
        {initials}
      </span>
    </div>
  );
};

export const TestimonialWall: React.FC<TestimonialWallProps> = ({
  items = DEFAULT_TESTIMONIALS,
  speed = 30,
  pauseOnHover = true,
  columns = 3,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeItems = useMemo(
    () => (items.length > 0 ? items : DEFAULT_TESTIMONIALS),
    [items],
  );
  const safeColumns = Number.isFinite(columns) ? Math.max(2, Math.min(3, Math.round(columns))) : 3;
  const safeSpeed = Number.isFinite(speed) ? Math.max(5, Math.min(120, speed)) : 30;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRefs = useRef<(HTMLDivElement | null)[]>([null, null, null]);
  const copyRefs = useRef<(HTMLDivElement | null)[]>([null, null, null]);
  const halfHeightRefs = useRef<number[]>([0, 0, 0]);
  const offsetRefs = useRef<number[]>([0, 0, 0]);
  const hoveredRef = useRef<boolean>(false);
  const speedRef = useRef<number>(safeSpeed);
  const pauseOnHoverRef = useRef<boolean>(pauseOnHover);

  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [manualPaused, setManualPaused] = useState<boolean>(false);
  const [effectiveCols, setEffectiveCols] = useState<number>(safeColumns);
  const manualPausedRef = useRef<boolean>(false);

  useEffect(() => {
    speedRef.current = safeSpeed;
  }, [safeSpeed]);

  useEffect(() => {
    pauseOnHoverRef.current = pauseOnHover;
  }, [pauseOnHover]);

  useEffect(() => {
    manualPausedRef.current = manualPaused;
  }, [manualPaused]);

  // Measure container width to avoid horizontal cramping in mobile viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const updateCols = () => {
      const w = el.getBoundingClientRect().width;
      if (w < 460) {
        setEffectiveCols(1);
      } else if (w < 680) {
        setEffectiveCols(Math.min(2, safeColumns));
      } else {
        setEffectiveCols(safeColumns);
      }
    };

    updateCols();
    const ro = new ResizeObserver(updateCols);
    ro.observe(el);
    return () => ro.disconnect();
  }, [safeColumns]);

  const laneItems = useMemo(() => {
    const lanes: TestimonialItem[][] = Array.from({ length: effectiveCols }, () => []);
    safeItems.forEach((item, idx) => {
      lanes[idx % effectiveCols].push(item);
    });
    // Ensure each lane has at least 2 items for smooth vertical density
    return lanes.map((lane) => (lane.length === 1 ? [...lane, ...lane] : lane));
  }, [safeItems, effectiveCols]);

  // Measure half-heights for seamless modular wrap
  useEffect(() => {
    const measureAll = () => {
      for (let i = 0; i < effectiveCols; i++) {
        const copyEl = copyRefs.current[i];
        if (copyEl) {
          halfHeightRefs.current[i] = copyEl.getBoundingClientRect().height + 12;
        }
      }
    };
    measureAll();

    const ro = new ResizeObserver(measureAll);
    for (let i = 0; i < effectiveCols; i++) {
      const copyEl = copyRefs.current[i];
      if (copyEl) ro.observe(copyEl);
    }
    return () => ro.disconnect();
  }, [laneItems, effectiveCols]);

  // Continuous RAF marquee with smooth hover deceleration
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
    let velocityFactor = 1;

    const laneMultipliers = [1, -0.82, 1.12];

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
        return;
      }

      if (lastTime === 0) {
        lastTime = now;
        rafId = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const shouldPause =
        reduced || manualPausedRef.current || (pauseOnHoverRef.current && hoveredRef.current);
      const targetFactor = shouldPause ? 0 : 1;
      const damp = 1 - Math.exp(-8 * dt);
      velocityFactor += (targetFactor - velocityFactor) * damp;

      for (let i = 0; i < effectiveCols; i++) {
        const track = trackRefs.current[i];
        const halfH = halfHeightRefs.current[i];
        if (!track || !Number.isFinite(halfH) || halfH <= 0) continue;

        const dirSpeed = speedRef.current * (laneMultipliers[i] ?? 1) * velocityFactor;
        let nextOffset = offsetRefs.current[i] + dirSpeed * dt;

        // Wrap cleanly in [0, halfH)
        nextOffset = ((nextOffset % halfH) + halfH) % halfH;
        offsetRefs.current[i] = nextOffset;

        track.style.transform = `translate3d(0, ${-nextOffset.toFixed(2)}px, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    const onVisibility = () => {
      if (!document.hidden) lastTime = 0;
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
      mql?.removeEventListener('change', onMotionChange);
    };
  }, [effectiveCols]);

  const renderCard = (item: TestimonialItem, keyPrefix: string) => (
    <article
      key={`${keyPrefix}-${item.id}`}
      className="group rounded-xl border border-[#1E2230] bg-[#0F1117] p-4 transition-colors duration-200 hover:border-[#2A2F40]"
      style={{
        boxShadow: 'inset 0 1px 0 rgba(236, 238, 242, 0.03)',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <Quote className="h-4 w-4 shrink-0 text-[#636875]" strokeWidth={1.5} />
        <span
          className="rounded border px-1.5 py-0.5 font-mono text-[9.5px] tabular-nums"
          style={{
            borderColor: hexToRgba(accentColor, 0.35),
            backgroundColor: hexToRgba(accentColor, 0.1),
            color: accentColor,
          }}
        >
          {item.metricTag}
        </span>
      </div>

      <p className="mt-3 text-[12.5px] leading-relaxed text-[#ECEEF2]">
        "{item.quote}"
      </p>

      <div className="mt-4 flex items-center gap-2.5 border-t border-[#1E2230] pt-3">
        <GeometricMonogram
          initials={item.initials}
          variant={item.badgeVariant}
          accentColor={accentColor}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <span className="truncate text-[12px] font-semibold text-[#ECEEF2]">
              {item.author}
            </span>
            <BadgeCheck
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: accentColor }}
              strokeWidth={1.75}
            />
          </div>
          <div className="truncate text-[11px] text-[#9499A6]">
            {item.role} / <span className="text-[#636875]">{item.company}</span>
          </div>
        </div>
      </div>
    </article>
  );

  const isPausedNow = manualPaused || (pauseOnHover && isHovered);

  return (
    <section
      ref={containerRef}
      className={`w-full rounded-xl border border-[#1E2230] bg-[#0A0B0E] p-4 sm:p-5 ${className}`}
    >
      {/* Header Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#636875]">
            ENGINEER ENDORSEMENTS // {effectiveCols} LANES
          </span>
          <h2 className="mt-0.5 text-[17px] font-semibold tracking-tight text-[#ECEEF2]">
            Trusted across production engineering teams
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setManualPaused((p) => !p)}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
        >
          {manualPaused ? (
            <>
              <Play className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.75} />
              <span>Resume</span>
            </>
          ) : (
            <>
              <Pause className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
              <span>{isPausedNow ? 'Paused' : 'Pause'}</span>
            </>
          )}
        </button>
      </div>

      {/* Masked Multi-Column Lanes */}
      <div
        onPointerEnter={() => {
          hoveredRef.current = true;
          setIsHovered(true);
        }}
        onPointerLeave={() => {
          hoveredRef.current = false;
          setIsHovered(false);
        }}
        className="relative h-[400px] overflow-hidden rounded-xl border border-[#1E2230] bg-[#0B0D12] px-3"
      >
        {/* Top & Bottom Edge Fade Masks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-14 bg-gradient-to-b from-[#0B0D12] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-14 bg-gradient-to-t from-[#0B0D12] to-transparent"
        />

        <div
          className="grid h-full gap-3"
          style={{
            gridTemplateColumns: `repeat(${effectiveCols}, minmax(0, 1fr))`,
          }}
        >
          {laneItems.map((lane, laneIdx) => (
            <div key={`lane-${laneIdx}`} className="relative h-full overflow-hidden">
              <div
                ref={(el) => {
                  trackRefs.current[laneIdx] = el;
                }}
                className="flex flex-col gap-3 will-change-transform"
              >
                <div
                  ref={(el) => {
                    copyRefs.current[laneIdx] = el;
                  }}
                  className="flex flex-col gap-3"
                >
                  {lane.map((item, cardIdx) => renderCard(item, `a-${laneIdx}-${cardIdx}`))}
                </div>
                <div aria-hidden="true" className="flex flex-col gap-3">
                  {lane.map((item, cardIdx) => renderCard(item, `b-${laneIdx}-${cardIdx}`))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
