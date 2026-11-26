import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Layers, Maximize2, X } from 'lucide-react';

export interface InfiniteGalleryItem {
  id: string;
  code: string;
  title: string;
  category: string;
  specs: string;
  description: string;
  imageSrc?: string;
  variant?: number;
}

export interface InfiniteGalleryProps {
  /** Plates displayed across the continuous infinite exhibition tracks */
  items?: InfiniteGalleryItem[];
  /** Base horizontal stream velocity in CSS pixels per second */
  speed?: number;
  /** Spacing between cards inside each exhibition lane in pixels */
  cardGap?: number;
  /** Render a second counter-scrolling exhibition row beneath the primary track */
  dualRow?: boolean;
  /** Smoothly decelerate stream velocity when pointer hovers inside the wall */
  pauseOnHover?: boolean;
  /** Accent color for active borders, hover reticles, and vector highlights */
  accentColor?: string;
  /** Optional outer className */
  className?: string;
}

export const DEFAULT_INFINITE_GALLERY_ITEMS: InfiniteGalleryItem[] = [
  {
    id: 'ex-01',
    code: 'EXH // 01',
    title: 'Cantilever Atrium Section',
    category: 'STRUCTURE',
    specs: '42.0M SPAN // STL-355',
    description: 'Tension-balanced primary roof truss framing a stepped skylight aperture.',
    variant: 0,
  },
  {
    id: 'ex-02',
    code: 'EXH // 02',
    title: 'Monolith Courtyard Study',
    category: 'MASSING',
    specs: '3.2M MODULE // CONC-ARCH',
    description: 'Stepped isometric concrete volumes calibrated for oblique shadow lines.',
    variant: 1,
  },
  {
    id: 'ex-03',
    code: 'EXH // 03',
    title: 'Radial Acoustic Chamber',
    category: 'ACOUSTICS',
    specs: 'RT60 0.68S // 480HZ',
    description: 'Concentric harmonic rings diffusing standing waves toward the focal axis.',
    variant: 2,
  },
  {
    id: 'ex-04',
    code: 'EXH // 04',
    title: 'Solar Louvre Envelope',
    category: 'ENVELOPE',
    specs: '28 DEG TILT // AL-6061',
    description: 'Articulated vertical anodised fins regulating seasonal solar gain.',
    variant: 3,
  },
  {
    id: 'ex-05',
    code: 'EXH // 05',
    title: 'Geodesic Horizon Dome',
    category: 'TOPOLOGY',
    specs: '144 NODES // STRUT-T4',
    description: 'Triangulated double-curvature observatory lattice with axial zenith ring.',
    variant: 4,
  },
  {
    id: 'ex-06',
    code: 'EXH // 06',
    title: 'Parabolic Compression Vault',
    category: 'SECTION',
    specs: '18.5M RISE // RIB-AXIS',
    description: 'Repeating parabolic arch ribs channeling thrust into subterranean piers.',
    variant: 5,
  },
];

const ExhibitionPlateSvg: React.FC<{ variant: number; accentColor: string; uid: string }> = ({
  variant,
  accentColor,
  uid,
}) => {
  const mode = ((variant % 6) + 6) % 6;
  const gradId = `ig-grad-${uid}-${mode}`;

  return (
    <svg
      viewBox="0 0 360 210"
      className="h-full w-full"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0B0E17" />
          <stop offset="100%" stopColor="#141A28" />
        </linearGradient>
      </defs>
      <rect width="360" height="210" fill={`url(#${gradId})`} />

      <g stroke="#1C2233" strokeWidth="1">
        <line x1="0" y1="70" x2="360" y2="70" />
        <line x1="0" y1="140" x2="360" y2="140" />
        <line x1="90" y1="0" x2="90" y2="210" />
        <line x1="180" y1="0" x2="180" y2="210" />
        <line x1="270" y1="0" x2="270" y2="210" />
      </g>

      {mode === 0 && (
        <g>
          <polygon points="48,162 180,44 312,162" fill="#121726" stroke="#3B4764" strokeWidth="1.4" />
          <line x1="98" y1="118" x2="262" y2="118" stroke="#4E5C7E" strokeWidth="1.1" />
          <line x1="180" y1="44" x2="180" y2="162" stroke="#3F4B68" strokeDasharray="4 4" />
          <path d="M114 162 L180 88 L246 162" stroke={accentColor} strokeWidth="2" />
          <circle cx="180" cy="88" r="14" fill="#0B0E17" stroke={accentColor} strokeWidth="1.5" />
          <circle cx="180" cy="88" r="3.5" fill={accentColor} />
        </g>
      )}

      {mode === 1 && (
        <g>
          <polygon points="180,36 270,82 180,128 90,82" fill="#171E30" stroke="#4E5C7E" strokeWidth="1.3" />
          <polygon points="90,82 180,128 180,174 90,128" fill="#101523" stroke="#37425D" strokeWidth="1.3" />
          <polygon points="270,82 180,128 180,174 270,128" fill="#13192A" stroke="#37425D" strokeWidth="1.3" />
          <polygon points="180,60 236,88 180,116 124,88" fill="#0E1320" stroke={accentColor} strokeWidth="1.7" />
        </g>
      )}

      {mode === 2 && (
        <g>
          {[76, 58, 40, 22].map((r, i) => (
            <circle
              key={r}
              cx="180"
              cy="105"
              r={r}
              stroke={i === 1 ? accentColor : '#384461'}
              strokeWidth={i === 1 ? 1.9 : 1.2}
              strokeDasharray={i % 2 === 1 ? '6 4' : undefined}
            />
          ))}
          <circle cx="180" cy="105" r="6" fill={accentColor} />
        </g>
      )}

      {mode === 3 && (
        <g>
          <rect x="64" y="40" width="232" height="130" rx="4" fill="#101522" stroke="#2F3952" strokeWidth="1.3" />
          {Array.from({ length: 10 }, (_, idx) => {
            const x = 84 + idx * 22;
            const active = idx === 4 || idx === 5;
            return (
              <line
                key={idx}
                x1={x}
                y1="50"
                x2={x - 14}
                y2="160"
                stroke={active ? accentColor : '#3B4764'}
                strokeWidth={active ? 2 : 1.2}
              />
            );
          })}
        </g>
      )}

      {mode === 4 && (
        <g>
          <polygon
            points="180,32 252,70 252,140 180,178 108,140 108,70"
            fill="#111726"
            stroke="#465373"
            strokeWidth="1.4"
          />
          <polygon
            points="180,54 230,82 230,128 180,156 130,128 130,82"
            stroke={accentColor}
            strokeWidth="1.7"
          />
          <line x1="108" y1="70" x2="252" y2="140" stroke="#313B54" />
          <line x1="252" y1="70" x2="108" y2="140" stroke="#313B54" />
        </g>
      )}

      {mode === 5 && (
        <g>
          {[0, 1, 2, 3].map((step) => {
            const inset = step * 22;
            const active = step === 2;
            return (
              <path
                key={step}
                d={`M ${68 + inset} 166 V ${92 + step * 8} C ${68 + inset} ${40 + step * 10}, ${
                  292 - inset
                } ${40 + step * 10}, ${292 - inset} ${92 + step * 8} V 166`}
                stroke={active ? accentColor : '#3E4A68'}
                strokeWidth={active ? 1.9 : 1.2}
              />
            );
          })}
          <line x1="54" y1="166" x2="306" y2="166" stroke="#4D5B7D" strokeWidth="1.3" />
        </g>
      )}

      <g stroke="#505A73" strokeWidth="1.1">
        <path d="M16 24V16H24" />
        <path d="M336 16H344V24" />
        <path d="M16 186V194H24" />
        <path d="M336 194H344V186" />
      </g>
    </svg>
  );
};

export const InfiniteGallery: React.FC<InfiniteGalleryProps> = ({
  items = DEFAULT_INFINITE_GALLERY_ITEMS,
  speed = 48,
  cardGap = 16,
  dualRow = true,
  pauseOnHover = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeItems = useMemo(
    () => (items.length > 0 ? items : DEFAULT_INFINITE_GALLERY_ITEMS),
    [items],
  );
  const rawUid = useId();
  const uid = useMemo(() => rawUid.replace(/[^a-zA-Z0-9_-]/g, ''), [rawUid]);

  const rowTwoItems = useMemo(() => {
    const mid = Math.ceil(safeItems.length / 2);
    return [...safeItems.slice(mid), ...safeItems.slice(0, mid)];
  }, [safeItems]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const track1Ref = useRef<HTMLDivElement | null>(null);
  const track2Ref = useRef<HTMLDivElement | null>(null);
  const velocityReadoutRef = useRef<HTMLSpanElement | null>(null);

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [dragging, setDragging] = useState<boolean>(false);

  const engineRef = useRef({
    offset1: 0,
    offset2: 0,
    halfW1: 1200,
    halfW2: 1200,
    factor: 1,
    hovering: false,
    modalOpen: false,
    isDown: false,
    lastX: 0,
    travel: 0,
    dragVel: 0,
  });

  useEffect(() => {
    engineRef.current.modalOpen = selectedIndex !== null;
  }, [selectedIndex]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    const eng = engineRef.current;

    const measureTracks = () => {
      if (track1Ref.current) {
        const w1 = track1Ref.current.scrollWidth / 2;
        if (w1 > 10) eng.halfW1 = w1;
      }
      if (track2Ref.current) {
        const w2 = track2Ref.current.scrollWidth / 2;
        if (w2 > 10) eng.halfW2 = w2;
      }
    };

    measureTracks();
    const ro = new ResizeObserver(measureTracks);
    ro.observe(stage);
    if (track1Ref.current) ro.observe(track1Ref.current);
    if (track2Ref.current) ro.observe(track2Ref.current);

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

    const safeSpeed = Number.isFinite(speed) ? Math.max(0, speed) : 48;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const reduced = Boolean(reducedMotionMq?.matches);

      if (!eng.isDown) {
        const shouldBrake = eng.modalOpen || (pauseOnHover && eng.hovering);
        const targetFactor = reduced ? 0 : shouldBrake ? 0.06 : 1;
        eng.factor += (targetFactor - eng.factor) * (1 - Math.exp(-8 * dt));

        if (!reduced) {
          const v1 = safeSpeed * eng.factor;
          eng.offset1 -= (v1 - eng.dragVel) * dt;
          eng.offset2 += (v1 * 0.85 + eng.dragVel * 0.75) * dt;
        }
        eng.dragVel *= Math.exp(-5 * dt);
        if (Math.abs(eng.dragVel) < 0.2) eng.dragVel = 0;
      }

      if (eng.halfW1 > 1) {
        eng.offset1 = ((eng.offset1 % eng.halfW1) - eng.halfW1) % eng.halfW1;
      }
      if (eng.halfW2 > 1) {
        eng.offset2 = ((eng.offset2 % eng.halfW2) - eng.halfW2) % eng.halfW2;
      }

      if (track1Ref.current) {
        track1Ref.current.style.transform = `translate3d(${eng.offset1.toFixed(2)}px, 0, 0)`;
      }
      if (track2Ref.current) {
        track2Ref.current.style.transform = `translate3d(${eng.offset2.toFixed(2)}px, 0, 0)`;
      }
      if (velocityReadoutRef.current) {
        const activePx = reduced ? 0 : Math.round(safeSpeed * eng.factor);
        velocityReadoutRef.current.textContent = `${activePx} PX/S`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [cardGap, dualRow, pauseOnHover, safeItems.length, speed]);

  // Escape and arrow keys inside lightbox modal
  useEffect(() => {
    if (selectedIndex === null) return undefined;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedIndex(null);
      } else if (e.key === 'ArrowLeft') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev - 1 + safeItems.length) % safeItems.length,
        );
      } else if (e.key === 'ArrowRight') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev + 1) % safeItems.length,
        );
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [safeItems.length, selectedIndex]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (selectedIndex !== null) return;
    const eng = engineRef.current;
    eng.isDown = true;
    eng.lastX = e.clientX;
    eng.travel = 0;
    eng.dragVel = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const eng = engineRef.current;
    if (!eng.isDown) return;
    const dx = e.clientX - eng.lastX;
    eng.lastX = e.clientX;
    eng.travel += Math.abs(dx);

    if (eng.travel >= 5) {
      if (!dragging) setDragging(true);
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Pointer capture unavailable
        }
      }
      eng.offset1 += dx;
      eng.offset2 -= dx * 0.75;
      eng.dragVel = dx * 28;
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
  };

  const openInspect = useCallback((itemId: string) => {
    if (engineRef.current.travel >= 6) return;
    const idx = safeItems.findIndex((it) => it.id === itemId);
    if (idx >= 0) setSelectedIndex(idx);
  }, [safeItems]);

  const selectedItem = selectedIndex !== null ? safeItems[selectedIndex] ?? null : null;
  const safeGap = Number.isFinite(cardGap) ? Math.max(4, cardGap) : 16;

  const renderCard = (item: InfiniteGalleryItem, idxKey: string, originalIdx: number) => (
    <button
      key={idxKey}
      type="button"
      onClick={() => openInspect(item.id)}
      className="group relative flex shrink-0 flex-col overflow-hidden rounded-lg border border-[#1E2230] bg-[#111520] text-left transition-colors hover:border-[#363E55] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer"
      style={{ width: dualRow ? '224px' : '264px' }}
    >
      <div
        className={`relative w-full overflow-hidden border-b border-[#1E2230] ${
          dualRow ? 'h-[112px]' : 'h-[154px]'
        }`}
      >
        {item.imageSrc ? (
          <img
            src={item.imageSrc}
            alt={item.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            draggable={false}
          />
        ) : (
          <ExhibitionPlateSvg
            variant={item.variant ?? originalIdx}
            accentColor={accentColor}
            uid={uid}
          />
        )}
        <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#0F1117]/85 text-[#9499A6] opacity-0 transition-opacity group-hover:opacity-100">
          <Maximize2 className="h-3 w-3" strokeWidth={1.5} />
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <div className="min-w-0">
          <div className="font-mono text-[9.5px]" style={{ color: accentColor }}>
            {item.code}
          </div>
          <div className="truncate text-[12px] font-medium text-[#ECEEF2]">{item.title}</div>
        </div>
        <span className="shrink-0 rounded border border-[#232838] bg-[#0B0E16] px-1.5 py-0.5 font-mono text-[9px] text-[#636875]">
          {item.category}
        </span>
      </div>
    </button>
  );

  return (
    <div
      ref={stageRef}
      onPointerEnter={() => {
        engineRef.current.hovering = true;
      }}
      onPointerLeave={() => {
        engineRef.current.hovering = false;
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative flex w-full flex-col justify-between gap-3 overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] py-4 select-none touch-none ${
        dragging ? 'cursor-grabbing' : 'cursor-grab'
      } ${className}`}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 font-mono text-[10.5px] text-[#636875]">
        <div className="flex items-center gap-2">
          <Layers className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="text-[#9499A6]">INFINITE EXHIBITION WALL</span>
        </div>
        <div className="flex items-center gap-2.5">
          <span ref={velocityReadoutRef} className="tabular-nums text-[#ECEEF2]">
            {speed} PX/S
          </span>
        </div>
      </div>

      {/* Infinite Tracks Viewport */}
      <div className="relative flex flex-col justify-center overflow-hidden" style={{ gap: `${safeGap}px` }}>
        {/* Left & Right Atmospheric Edge Masks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-14 bg-gradient-to-r from-[#0A0B0E] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-14 bg-gradient-to-l from-[#0A0B0E] to-transparent"
        />

        {/* Row 1 */}
        <div className="overflow-hidden">
          <div
            ref={track1Ref}
            className="flex w-max will-change-transform"
            style={{ gap: `${safeGap}px`, paddingRight: `${safeGap}px` }}
          >
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0" style={{ gap: `${safeGap}px` }}>
                {safeItems.map((item, idx) => renderCard(item, `r1-${copy}-${item.id}`, idx))}
              </div>
            ))}
          </div>
        </div>

        {/* Row 2 (Counter-Scrolling) */}
        {dualRow && (
          <div className="overflow-hidden">
            <div
              ref={track2Ref}
              className="flex w-max will-change-transform"
              style={{ gap: `${safeGap}px`, paddingRight: `${safeGap}px` }}
            >
              {[0, 1].map((copy) => (
                <div key={copy} className="flex shrink-0" style={{ gap: `${safeGap}px` }}>
                  {rowTwoItems.map((item, idx) =>
                    renderCard(item, `r2-${copy}-${item.id}`, (idx + 3) % safeItems.length),
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer Hint */}
      <div className="flex items-center justify-between px-4 font-mono text-[10px] text-[#636875]">
        <span>CLICK PLATE TO INSPECT // DRAG TO SCRUB</span>
        <span style={{ color: accentColor }}>
          {dualRow ? 'DUAL COUNTER-STREAM' : 'SINGLE STREAM'}
        </span>
      </div>

      {/* Lightbox Inspect Modal */}
      {selectedItem && selectedIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Inspect ${selectedItem.title}`}
          onClick={() => setSelectedIndex(null)}
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#0A0B0E]/88 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-xl border border-[#2A2F40] bg-[#0F1117] shadow-2xl"
          >
            <div className="flex h-10 items-center justify-between border-b border-[#1E2230] px-3.5">
              <div className="flex items-center gap-2 font-mono text-[10.5px]">
                <span style={{ color: accentColor }}>{selectedItem.code}</span>
                <span className="text-[#2A2F40]">/</span>
                <span className="text-[#9499A6]">{selectedItem.category}</span>
              </div>
              <button
                type="button"
                aria-label="Close lightbox"
                onClick={() => setSelectedIndex(null)}
                className="flex h-6 w-6 items-center justify-center rounded text-[#9499A6] transition-colors hover:bg-[#161922] hover:text-[#ECEEF2] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="h-44 w-full border-b border-[#1E2230]">
              {selectedItem.imageSrc ? (
                <img
                  src={selectedItem.imageSrc}
                  alt={selectedItem.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <ExhibitionPlateSvg
                  variant={selectedItem.variant ?? selectedIndex}
                  accentColor={accentColor}
                  uid={uid}
                />
              )}
            </div>

            <div className="space-y-2 p-4">
              <div className="flex items-start justify-between gap-3">
                <h4 className="text-[14px] font-semibold text-[#ECEEF2]">{selectedItem.title}</h4>
                <span className="shrink-0 rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[9.5px] text-[#9499A6]">
                  {selectedItem.specs}
                </span>
              </div>
              <p className="text-[12px] leading-relaxed text-[#9499A6]">
                {selectedItem.description}
              </p>

              <div className="flex items-center justify-between border-t border-[#1E2230] pt-3">
                <span className="font-mono text-[10px] text-[#636875]">
                  PLATE {String(selectedIndex + 1).padStart(2, '0')} OF{' '}
                  {String(safeItems.length).padStart(2, '0')}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Previous plate"
                    onClick={() =>
                      setSelectedIndex(
                        (selectedIndex - 1 + safeItems.length) % safeItems.length,
                      )
                    }
                    className="flex h-7 w-7 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] text-[#ECEEF2] hover:border-[#3B82F6] cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next plate"
                    onClick={() => setSelectedIndex((selectedIndex + 1) % safeItems.length)}
                    className="flex h-7 w-7 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] text-[#ECEEF2] hover:border-[#3B82F6] cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
