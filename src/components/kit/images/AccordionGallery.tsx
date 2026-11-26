import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Columns3, ArrowUpRight } from 'lucide-react';

export interface AccordionGalleryItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  tag: string;
  metric: string;
  imageSrc?: string;
  variant?: number;
}

export interface AccordionGalleryProps {
  /** Array of architectural exhibition slices */
  items?: AccordionGalleryItem[];
  /** Relative flex weight of the active expanded slice relative to collapsed slices (1.0) */
  expandedRatio?: number;
  /** Gap in CSS pixels between vertical exhibition panels */
  gap?: number;
  /** Expand panels automatically on pointer hover in addition to click */
  hoverExpand?: boolean;
  /** Accent color for active framing, captions, and SVG highlights */
  accentColor?: string;
  /** Optional outer className */
  className?: string;
}

export const DEFAULT_ACCORDION_GALLERY_ITEMS: AccordionGalleryItem[] = [
  {
    id: 'acc-01',
    code: 'SLICE // 01',
    title: 'Cantilever Atrium',
    subtitle: 'Long-span tension truss skylight chord assembly',
    tag: 'STRUCTURE',
    metric: '42.0M SPAN',
    variant: 0,
  },
  {
    id: 'acc-02',
    code: 'SLICE // 02',
    title: 'Monolith Courtyard',
    subtitle: 'Stepped precast massing with oblique light well',
    tag: 'MASSING',
    metric: '3.2M MODULE',
    variant: 1,
  },
  {
    id: 'acc-03',
    code: 'SLICE // 03',
    title: 'Acoustic Diffuser',
    subtitle: 'Concentric harmonic baffle array chamber',
    tag: 'ACOUSTICS',
    metric: '0.68S RT60',
    variant: 2,
  },
  {
    id: 'acc-04',
    code: 'SLICE // 04',
    title: 'Solar Louvre Veil',
    subtitle: 'Articulated vertical anodised aluminium curtain',
    tag: 'ENVELOPE',
    metric: '28 DEG FIN',
    variant: 3,
  },
  {
    id: 'acc-05',
    code: 'SLICE // 05',
    title: 'Geodesic Horizon',
    subtitle: 'Triangulated zenith observatory shell lattice',
    tag: 'TOPOLOGY',
    metric: '144 NODES',
    variant: 4,
  },
];

const SliceArtworkSvg: React.FC<{ variant: number; accentColor: string; uid: string }> = ({
  variant,
  accentColor,
  uid,
}) => {
  const mode = ((variant % 5) + 5) % 5;
  const bgId = `ag-bg-${uid}-${mode}`;
  const glowId = `ag-glow-${uid}-${mode}`;

  return (
    <svg
      viewBox="0 0 440 340"
      preserveAspectRatio="xMidYMid slice"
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
        <radialGradient id={glowId} cx="50%" cy="44%" r="55%">
          <stop offset="0%" stopColor={accentColor} stopOpacity="0.24" />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="440" height="340" fill={`url(#${bgId})`} />
      <rect width="440" height="340" fill={`url(#${glowId})`} />

      <g stroke="#1B2234" strokeWidth="1">
        <line x1="0" y1="85" x2="440" y2="85" />
        <line x1="0" y1="170" x2="440" y2="170" />
        <line x1="0" y1="255" x2="440" y2="255" />
        <line x1="110" y1="0" x2="110" y2="340" />
        <line x1="220" y1="0" x2="220" y2="340" />
        <line x1="330" y1="0" x2="330" y2="340" />
      </g>

      {mode === 0 && (
        <g>
          <polygon points="74,250 220,76 366,250" fill="#111727" stroke="#3F4D6D" strokeWidth="1.5" />
          <line x1="130" y1="184" x2="310" y2="184" stroke="#53648A" strokeWidth="1.2" />
          <line x1="220" y1="76" x2="220" y2="250" stroke="#3D4A68" strokeDasharray="4 4" />
          <path d="M144 250 L220 138 L296 250" stroke={accentColor} strokeWidth="2.2" />
          <circle cx="220" cy="138" r="18" fill="#0A0E17" stroke={accentColor} strokeWidth="1.6" />
          <circle cx="220" cy="138" r="4" fill={accentColor} />
        </g>
      )}

      {mode === 1 && (
        <g>
          <polygon points="220,62 332,120 220,178 108,120" fill="#171E31" stroke="#526288" strokeWidth="1.4" />
          <polygon points="108,120 220,178 220,256 108,198" fill="#101524" stroke="#394563" strokeWidth="1.4" />
          <polygon points="332,120 220,178 220,256 332,198" fill="#131B2D" stroke="#394563" strokeWidth="1.4" />
          <polygon points="220,92 290,128 220,164 150,128" fill="#0D1220" stroke={accentColor} strokeWidth="1.8" />
          <line x1="220" y1="62" x2="220" y2="256" stroke={accentColor} strokeOpacity="0.5" strokeDasharray="4 4" />
        </g>
      )}

      {mode === 2 && (
        <g>
          {[108, 84, 60, 36].map((r, idx) => (
            <circle
              key={r}
              cx="220"
              cy="160"
              r={r}
              stroke={idx === 1 ? accentColor : '#3C4866'}
              strokeWidth={idx === 1 ? 2 : 1.2}
              strokeDasharray={idx % 2 === 1 ? '6 5' : undefined}
            />
          ))}
          <line x1="90" y1="160" x2="350" y2="160" stroke="#2F3A54" />
          <line x1="220" y1="40" x2="220" y2="280" stroke="#2F3A54" />
          <circle cx="220" cy="160" r="8" fill={accentColor} />
        </g>
      )}

      {mode === 3 && (
        <g>
          <rect x="86" y="66" width="268" height="196" rx="6" fill="#101522" stroke="#34405D" strokeWidth="1.4" />
          {Array.from({ length: 11 }, (_, idx) => {
            const x = 112 + idx * 22;
            const active = idx === 5 || idx === 6;
            return (
              <g key={idx}>
                <line
                  x1={x}
                  y1="82"
                  x2={x - 18}
                  y2="246"
                  stroke={active ? accentColor : '#3E4B6A'}
                  strokeWidth={active ? 2.2 : 1.25}
                />
                <circle cx={x - 9} cy="164" r="2.2" fill={active ? accentColor : '#657292'} />
              </g>
            );
          })}
        </g>
      )}

      {mode === 4 && (
        <g>
          <polygon
            points="220,54 316,108 316,214 220,268 124,214 124,108"
            fill="#111726"
            stroke="#485678"
            strokeWidth="1.5"
          />
          <polygon
            points="220,86 284,122 284,198 220,234 156,198 156,122"
            stroke={accentColor}
            strokeWidth="1.8"
          />
          <line x1="124" y1="108" x2="316" y2="214" stroke="#313C57" />
          <line x1="316" y1="108" x2="124" y2="214" stroke="#313C57" />
          <circle cx="220" cy="160" r="11" fill="#0B0E16" stroke={accentColor} strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
};

export const AccordionGallery: React.FC<AccordionGalleryProps> = ({
  items = DEFAULT_ACCORDION_GALLERY_ITEMS,
  expandedRatio = 3.6,
  gap = 10,
  hoverExpand = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeItems = useMemo(
    () => (items.length > 0 ? items : DEFAULT_ACCORDION_GALLERY_ITEMS),
    [items],
  );
  const count = safeItems.length;
  const rawUid = useId();
  const uid = useMemo(() => rawUid.replace(/[^a-zA-Z0-9_-]/g, ''), [rawUid]);

  const safeRatio = Number.isFinite(expandedRatio)
    ? Math.max(1.5, Math.min(8, expandedRatio))
    : 3.6;
  const safeGap = Number.isFinite(gap) ? Math.max(0, Math.min(32, gap)) : 10;

  const [activeIndex, setActiveIndex] = useState<number>(0);

  const activeIndexRef = useRef<number>(activeIndex);
  const ratioRef = useRef<number>(safeRatio);
  const reducedMotionRef = useRef<boolean>(false);

  const sliceRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const weightsRef = useRef<number[]>([]);
  const velocitiesRef = useRef<number[]>([]);

  if (weightsRef.current.length !== count) {
    weightsRef.current = safeItems.map((_, idx) => (idx === activeIndex ? safeRatio : 1));
    velocitiesRef.current = safeItems.map(() => 0);
  }

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    ratioRef.current = safeRatio;
  }, [safeRatio]);

  useEffect(() => {
    const clampedIdx = Math.max(0, Math.min(count - 1, activeIndexRef.current));
    if (clampedIdx !== activeIndexRef.current) {
      activeIndexRef.current = clampedIdx;
      setActiveIndex(clampedIdx);
    }
  }, [count]);

  // Harmonic spring animation driving slice flex-grow smoothly without per-frame React renders
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener('change', onMotionChange);

    let rafId = 0;
    let lastTime = performance.now();
    let hidden = document.hidden;

    const onVisChange = () => {
      hidden = document.hidden;
      if (!hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisChange);

    const step = (now: number) => {
      rafId = window.requestAnimationFrame(step);
      if (hidden) return;

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const targetIdx = activeIndexRef.current;
      const targetRatio = ratioRef.current;
      const stiffness = 210;
      const damping = 24;

      for (let i = 0; i < count; i += 1) {
        const targetWeight = i === targetIdx ? targetRatio : 1;
        let cur = weightsRef.current[i] ?? targetWeight;
        let vel = velocitiesRef.current[i] ?? 0;

        if (reducedMotionRef.current) {
          cur = targetWeight;
          vel = 0;
        } else {
          const accel = (targetWeight - cur) * stiffness - vel * damping;
          vel += accel * dt;
          cur += vel * dt;
          if (Math.abs(targetWeight - cur) < 0.001 && Math.abs(vel) < 0.005) {
            cur = targetWeight;
            vel = 0;
          }
        }

        weightsRef.current[i] = cur;
        velocitiesRef.current[i] = vel;

        const el = sliceRefs.current[i];
        if (el) {
          el.style.flex = `${Math.max(0.4, cur).toFixed(4)} 1 0%`;
        }
      }
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
      mq.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [count]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % count);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + count) % count);
    }
  };

  const activeItem = safeItems[activeIndex] ?? safeItems[0];

  return (
    <div
      role="region"
      aria-label="Horizontal split-panel exhibition gallery"
      onKeyDown={handleKeyDown}
      className={`flex flex-col overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] p-4 select-none ${className}`}
    >
      {/* Operate Header */}
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#1E2230] pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[#2A2F40] bg-[#161922]">
            <Columns3 className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          </span>
          <span className="truncate font-mono text-[11px] font-medium text-[#ECEEF2]">
            {activeItem.code} — {activeItem.title}
          </span>
        </div>
        <span className="shrink-0 rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
          {hoverExpand ? 'HOVER OR CLICK' : 'CLICK TO EXPAND'}
        </span>
      </div>

      {/* Accordion Slice Row */}
      <div className="flex h-[320px] w-full items-stretch" style={{ gap: `${safeGap}px` }}>
        {safeItems.map((item, idx) => {
          const isExpanded = idx === activeIndex;
          return (
            <button
              key={item.id}
              ref={(el) => {
                sliceRefs.current[idx] = el;
              }}
              type="button"
              aria-expanded={isExpanded}
              onClick={() => setActiveIndex(idx)}
              onMouseEnter={() => {
                if (hoverExpand) setActiveIndex(idx);
              }}
              onFocus={() => setActiveIndex(idx)}
              className="group relative min-w-[30px] overflow-hidden rounded-lg border bg-[#0F1117] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#3B82F6]"
              style={{
                flex: `${isExpanded ? safeRatio : 1} 1 0%`,
                borderColor: isExpanded ? accentColor : '#1E2230',
                boxShadow: isExpanded
                  ? `0 14px 32px -14px rgba(0,0,0,0.85), inset 0 0 0 1px ${accentColor}26`
                  : 'none',
                transition: 'border-color 220ms ease, box-shadow 220ms ease',
              }}
            >
              {/* Artwork Canvas */}
              <div
                className="absolute inset-0 transition-opacity duration-300"
                style={{ opacity: isExpanded ? 1 : 0.48 }}
              >
                {item.imageSrc ? (
                  <img
                    src={item.imageSrc}
                    alt={item.title}
                    className="h-full w-full object-cover"
                    draggable={false}
                  />
                ) : (
                  <SliceArtworkSvg
                    variant={item.variant ?? idx}
                    accentColor={accentColor}
                    uid={uid}
                  />
                )}
              </div>

              {/* Contrast Scrim */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background: isExpanded
                    ? 'linear-gradient(180deg, rgba(10,11,14,0.22) 0%, rgba(10,11,14,0.12) 45%, rgba(10,11,14,0.92) 100%)'
                    : 'linear-gradient(180deg, rgba(10,11,14,0.55) 0%, rgba(10,11,14,0.82) 100%)',
                }}
              />

              {/* Collapsed Vertical Index Strip */}
              <div
                className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-between py-3 transition-opacity duration-200 ${
                  isExpanded ? 'opacity-0' : 'opacity-100'
                }`}
              >
                <span className="font-mono text-[10.5px] font-semibold tabular-nums text-[#9499A6]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span
                  className="font-mono text-[10px] tracking-[0.18em] text-[#9499A6] whitespace-nowrap"
                  style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                >
                  {item.tag}
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#2A2F40]" />
              </div>

              {/* Expanded Top Badge */}
              <div
                className={`pointer-events-none absolute top-3 right-3 left-3 flex items-center justify-between transition-all duration-300 ${
                  isExpanded ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
                }`}
              >
                <span className="rounded border border-[#2A2F40] bg-[#0A0B0E]/90 px-2 py-0.5 font-mono text-[10px] tracking-wider text-[#ECEEF2]">
                  {item.code}
                </span>
                <span
                  className="rounded border px-2 py-0.5 font-mono text-[10px] tracking-wider"
                  style={{
                    borderColor: `${accentColor}66`,
                    backgroundColor: '#0A0B0E',
                    color: accentColor,
                  }}
                >
                  {item.metric}
                </span>
              </div>

              {/* Expanded Bottom Caption */}
              <div
                className={`pointer-events-none absolute right-3 bottom-3 left-3 transition-all duration-300 ${
                  isExpanded ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-[14px] font-semibold tracking-tight text-[#ECEEF2]">
                      {item.title}
                    </div>
                    <div className="mt-0.5 truncate text-[11.5px] text-[#9499A6]">
                      {item.subtitle}
                    </div>
                  </div>
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border bg-[#161922]"
                    style={{ borderColor: `${accentColor}66` }}
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer Slice Indicator */}
      <div className="mt-3 flex items-center justify-between border-t border-[#1E2230] pt-2.5 font-mono text-[10.5px] text-[#636875]">
        <span>SPRING RATIO {safeRatio.toFixed(1)}X</span>
        <span style={{ color: accentColor }}>
          ACTIVE {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
        </span>
      </div>
    </div>
  );
};
