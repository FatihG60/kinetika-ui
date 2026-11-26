import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, ListFilter } from 'lucide-react';

export interface HoverPreviewItem {
  id: string;
  code: string;
  title: string;
  category: string;
  year: string;
  specs: string;
  imageSrc?: string;
  variant?: number;
}

export interface HoverPreviewListProps {
  /** Ordered editorial project entries rendered in the index list */
  items?: HoverPreviewItem[];
  /** Spring stiffness coefficient controlling floating plate follow rate (0.06 to 0.38) */
  stiffness?: number;
  /** Scale multiplier applied to the floating preview card (0.7 to 1.3) */
  previewScale?: number;
  /** Display numbered tabular index column (01, 02, ...) */
  showIndex?: boolean;
  /** Accent color for active row highlight, markers, and schematic lines */
  accentColor?: string;
  /** Optional outer className */
  className?: string;
}

export const DEFAULT_HOVER_PREVIEW_ITEMS: HoverPreviewItem[] = [
  {
    id: 'idx-01',
    code: 'ARC-01',
    title: 'Cantilever Atrium Section',
    category: 'STRUCTURE',
    year: '2026',
    specs: '42.0M SPAN',
    variant: 0,
  },
  {
    id: 'idx-02',
    code: 'ARC-02',
    title: 'Isometric Monolith Pavilion',
    category: 'MASSING',
    year: '2026',
    specs: '3.2M GRID',
    variant: 1,
  },
  {
    id: 'idx-03',
    code: 'ARC-03',
    title: 'Harmonic Acoustic Chamber',
    category: 'ACOUSTICS',
    year: '2025',
    specs: '0.68S RT60',
    variant: 2,
  },
  {
    id: 'idx-04',
    code: 'ARC-04',
    title: 'Kinetic Louvre Elevation',
    category: 'ENVELOPE',
    year: '2025',
    specs: '28 DEG TILT',
    variant: 3,
  },
  {
    id: 'idx-05',
    code: 'ARC-05',
    title: 'Geodesic Horizon Observatory',
    category: 'TOPOLOGY',
    year: '2024',
    specs: '144 NODES',
    variant: 4,
  },
  {
    id: 'idx-06',
    code: 'ARC-06',
    title: 'Subterranean Vault Axis',
    category: 'SECTION',
    year: '2024',
    specs: '18.5M RISE',
    variant: 5,
  },
];

const PreviewPlateSvg: React.FC<{ variant: number; accentColor: string; uid: string }> = ({
  variant,
  accentColor,
  uid,
}) => {
  const mode = ((variant % 6) + 6) % 6;
  const bgId = `hpl-bg-${uid}-${mode}`;

  return (
    <svg
      viewBox="0 0 280 176"
      className="h-full w-full"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0A0D15" />
          <stop offset="100%" stopColor="#141A29" />
        </linearGradient>
      </defs>
      <rect width="280" height="176" fill={`url(#${bgId})`} />

      <g stroke="#1C2233" strokeWidth="0.9">
        <line x1="0" y1="44" x2="280" y2="44" />
        <line x1="0" y1="88" x2="280" y2="88" />
        <line x1="0" y1="132" x2="280" y2="132" />
        <line x1="70" y1="0" x2="70" y2="176" />
        <line x1="140" y1="0" x2="140" y2="176" />
        <line x1="210" y1="0" x2="210" y2="176" />
      </g>

      {mode === 0 && (
        <g>
          <polygon points="36,136 140,36 244,136" fill="#111725" stroke="#3D4966" strokeWidth="1.3" />
          <line x1="140" y1="36" x2="140" y2="136" stroke="#3F4B68" strokeDasharray="3 3" />
          <path d="M88 136 L140 72 L192 136" stroke={accentColor} strokeWidth="1.8" />
          <circle cx="140" cy="72" r="12" fill="#0A0D15" stroke={accentColor} strokeWidth="1.4" />
        </g>
      )}

      {mode === 1 && (
        <g>
          <polygon points="140,28 212,66 140,104 68,66" fill="#171E30" stroke="#4D5C7E" strokeWidth="1.2" />
          <polygon points="68,66 140,104 140,146 68,108" fill="#101523" stroke="#37425D" strokeWidth="1.2" />
          <polygon points="212,66 140,104 140,146 212,108" fill="#131929" stroke="#37425D" strokeWidth="1.2" />
          <polygon points="140,48 186,72 140,96 94,72" fill="#0E1320" stroke={accentColor} strokeWidth="1.6" />
        </g>
      )}

      {mode === 2 && (
        <g>
          {[62, 46, 30, 14].map((r, idx) => (
            <circle
              key={r}
              cx="140"
              cy="88"
              r={r}
              stroke={idx === 1 ? accentColor : '#384461'}
              strokeWidth={idx === 1 ? 1.8 : 1.1}
              strokeDasharray={idx % 2 === 1 ? '4 4' : undefined}
            />
          ))}
          <circle cx="140" cy="88" r="5" fill={accentColor} />
        </g>
      )}

      {mode === 3 && (
        <g>
          <rect x="46" y="32" width="188" height="112" rx="4" fill="#101522" stroke="#2F3952" strokeWidth="1.2" />
          {Array.from({ length: 8 }, (_, idx) => {
            const x = 66 + idx * 21;
            const active = idx === 3 || idx === 4;
            return (
              <line
                key={idx}
                x1={x}
                y1="40"
                x2={x - 12}
                y2="136"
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
            points="140,26 196,57 196,119 140,150 84,119 84,57"
            fill="#111726"
            stroke="#465373"
            strokeWidth="1.3"
          />
          <polygon
            points="140,44 178,66 178,110 140,132 102,110 102,66"
            stroke={accentColor}
            strokeWidth="1.6"
          />
          <line x1="84" y1="57" x2="196" y2="119" stroke="#313B54" />
          <line x1="196" y1="57" x2="84" y2="119" stroke="#313B54" />
        </g>
      )}

      {mode === 5 && (
        <g>
          {[0, 1, 2, 3].map((step) => {
            const inset = step * 18;
            const active = step === 2;
            return (
              <path
                key={step}
                d={`M ${52 + inset} 142 V ${78 + step * 7} C ${52 + inset} ${34 + step * 9}, ${
                  228 - inset
                } ${34 + step * 9}, ${228 - inset} ${78 + step * 7} V 142`}
                stroke={active ? accentColor : '#3E4A68'}
                strokeWidth={active ? 1.8 : 1.1}
              />
            );
          })}
          <line x1="40" y1="142" x2="240" y2="142" stroke="#4D5B7D" strokeWidth="1.2" />
        </g>
      )}

      <g stroke="#505A73" strokeWidth="1">
        <path d="M12 20V12H20" />
        <path d="M260 12H268V20" />
        <path d="M12 156V164H20" />
        <path d="M260 164H268V156" />
      </g>
    </svg>
  );
};

export const HoverPreviewList: React.FC<HoverPreviewListProps> = ({
  items = DEFAULT_HOVER_PREVIEW_ITEMS,
  stiffness = 0.18,
  previewScale = 1.0,
  showIndex = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeItems = useMemo(
    () => (items.length > 0 ? items : DEFAULT_HOVER_PREVIEW_ITEMS),
    [items],
  );
  const rawUid = useId();
  const uid = useMemo(() => rawUid.replace(/[^a-zA-Z0-9_-]/g, ''), [rawUid]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const floatingRef = useRef<HTMLDivElement | null>(null);

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const lastActiveIdxRef = useRef<number>(0);

  const safeStiffness = Number.isFinite(stiffness)
    ? Math.max(0.04, Math.min(0.45, stiffness))
    : 0.18;
  const safeScale = Number.isFinite(previewScale)
    ? Math.max(0.6, Math.min(1.5, previewScale))
    : 1.0;

  const physRef = useRef({
    x: 240,
    y: 120,
    vx: 0,
    vy: 0,
    targetX: 240,
    targetY: 120,
    reveal: 0,
    targetReveal: 0,
    width: 640,
    height: 360,
    hasMoved: false,
  });

  useEffect(() => {
    physRef.current.targetReveal = hoveredIdx !== null ? 1 : 0;
    if (hoveredIdx !== null) {
      lastActiveIdxRef.current = hoveredIdx;
    }
  }, [hoveredIdx]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const syncBounds = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        physRef.current.width = rect.width;
        physRef.current.height = rect.height;
      }
    };

    syncBounds();
    const ro = new ResizeObserver(syncBounds);
    ro.observe(container);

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

    const cardBaseW = 224;
    const cardBaseH = 186;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const p = physRef.current;
      const reduced = Boolean(reducedMotionMq?.matches);

      const scaledW = cardBaseW * safeScale;
      const scaledH = cardBaseH * safeScale;
      const margin = 12;
      const maxX = Math.max(margin, p.width - scaledW - margin);
      const maxY = Math.max(margin, p.height - scaledH - margin);
      const clampedTargetX = Math.max(margin, Math.min(maxX, p.targetX));
      const clampedTargetY = Math.max(margin, Math.min(maxY, p.targetY));

      if (reduced) {
        p.x = clampedTargetX;
        p.y = clampedTargetY;
        p.vx = 0;
        p.vy = 0;
        p.reveal = p.targetReveal;
      } else {
        const dt60 = dt * 60;
        const k = safeStiffness;
        const damp = Math.pow(0.76, dt60);
        const ax = (clampedTargetX - p.x) * k;
        const ay = (clampedTargetY - p.y) * k;
        p.vx = (p.vx + ax * dt60) * damp;
        p.vy = (p.vy + ay * dt60) * damp;
        p.x += p.vx * dt60;
        p.y += p.vy * dt60;

        p.reveal += (p.targetReveal - p.reveal) * (1 - Math.exp(-14 * dt));
      }

      if (floatingRef.current) {
        const tiltZ = reduced ? 0 : Math.max(-5.5, Math.min(5.5, p.vx * 0.18));
        const activeScale = (0.86 + 0.14 * p.reveal) * safeScale;
        floatingRef.current.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(
          2,
        )}px, 0) scale(${activeScale.toFixed(4)}) rotate(${tiltZ.toFixed(2)}deg)`;
        floatingRef.current.style.opacity = p.reveal.toFixed(3);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [safeScale, safeStiffness]);

  const positionFloatingTarget = (clientX: number, clientY: number) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;

    const scaledW = 224 * safeScale;
    const scaledH = 186 * safeScale;

    // Anchor floating plate slightly to the right of pointer, flipping left near edge
    const preferRight = localX + scaledW + 28 <= rect.width;
    const targetX = preferRight ? localX + 24 : localX - scaledW - 24;
    const targetY = localY - scaledH * 0.52;

    const p = physRef.current;
    p.targetX = targetX;
    p.targetY = targetY;
    if (!p.hasMoved) {
      p.hasMoved = true;
      p.x = Math.max(12, Math.min(rect.width - scaledW - 12, targetX));
      p.y = Math.max(12, Math.min(rect.height - scaledH - 12, targetY));
    }
  };

  const handleRowEnter = (idx: number, e: React.PointerEvent<HTMLButtonElement>) => {
    positionFloatingTarget(e.clientX, e.clientY);
    setHoveredIdx(idx);
  };

  const handleRowFocus = (idx: number, e: React.FocusEvent<HTMLButtonElement>) => {
    const container = containerRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const rRect = e.currentTarget.getBoundingClientRect();
    positionFloatingTarget(
      cRect.left + cRect.width * 0.56,
      rRect.top + rRect.height * 0.5,
    );
    setHoveredIdx(idx);
  };

  const previewIdx = hoveredIdx !== null ? hoveredIdx : lastActiveIdxRef.current;
  const activeItem = safeItems[previewIdx] ?? safeItems[0];

  return (
    <div
      ref={containerRef}
      onPointerMove={(e) => {
        if (hoveredIdx !== null) {
          positionFloatingTarget(e.clientX, e.clientY);
        }
      }}
      onPointerLeave={() => {
        setHoveredIdx(null);
      }}
      className={`relative w-full overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] p-4 sm:p-5 select-none ${className}`}
    >
      {/* Header Bar */}
      <div className="mb-3 flex items-center justify-between border-b border-[#1E2230] pb-2.5 font-mono text-[10.5px] text-[#636875]">
        <div className="flex items-center gap-2">
          <ListFilter className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="text-[#9499A6]">EDITORIAL PROJECT INDEX</span>
        </div>
        <span className="tabular-nums" style={{ color: hoveredIdx !== null ? accentColor : '#636875' }}>
          {hoveredIdx !== null
            ? `PREVIEW // ${activeItem.code}`
            : `${safeItems.length} ARCHIVED PLATES`}
        </span>
      </div>

      {/* Index List Rows */}
      <div className="divide-y divide-[#1E2230]">
        {safeItems.map((item, idx) => {
          const isActive = hoveredIdx === idx;
          const isDimmed = hoveredIdx !== null && !isActive;

          return (
            <button
              key={item.id}
              type="button"
              onPointerEnter={(e) => handleRowEnter(idx, e)}
              onFocus={(e) => handleRowFocus(idx, e)}
              onBlur={() => setHoveredIdx(null)}
              onClick={() => {
                if (hoveredIdx === idx) {
                  setHoveredIdx(null);
                } else {
                  setHoveredIdx(idx);
                }
              }}
              className="group flex w-full items-center justify-between gap-3 py-3 text-left transition-colors outline-none cursor-pointer"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                {showIndex && (
                  <span
                    className="w-6 shrink-0 font-mono text-[11px] tabular-nums transition-colors"
                    style={{
                      color: isActive ? accentColor : isDimmed ? '#424754' : '#636875',
                    }}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                )}
                <span
                  className="truncate text-[14px] font-medium transition-all duration-200"
                  style={{
                    color: isActive ? '#ECEEF2' : isDimmed ? '#636875' : '#D5D9E2',
                    transform: isActive ? 'translateX(6px)' : 'translateX(0px)',
                  }}
                >
                  {item.title}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <span
                  className="hidden sm:inline font-mono text-[10px] transition-colors"
                  style={{ color: isActive ? '#9499A6' : '#636875' }}
                >
                  {item.specs}
                </span>
                <span
                  className="rounded border px-2 py-0.5 font-mono text-[9.5px] transition-colors"
                  style={{
                    borderColor: isActive ? `${accentColor}66` : '#232838',
                    backgroundColor: isActive ? `${accentColor}14` : '#0F1117',
                    color: isActive ? accentColor : '#9499A6',
                  }}
                >
                  {item.category}
                </span>
                <span className="hidden md:inline font-mono text-[10.5px] tabular-nums text-[#636875]">
                  {item.year}
                </span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 transition-transform duration-200"
                  style={{
                    color: isActive ? accentColor : '#636875',
                    transform: isActive ? 'translate(2px, -2px)' : 'translate(0, 0)',
                  }}
                  strokeWidth={1.5}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer */}
      <div className="mt-3 flex items-center justify-between border-t border-[#1E2230] pt-2.5 font-mono text-[10px] text-[#636875]">
        <span>HOVER OR FOCUS ROW TO FLOAT PLATE</span>
        <span style={{ color: accentColor }}>SPRING k={safeStiffness.toFixed(2)}</span>
      </div>

      {/* Spring-Damped Floating Preview Plate */}
      <div
        ref={floatingRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-20 w-[224px] origin-top-left overflow-hidden rounded-lg border bg-[#0F1117] shadow-2xl will-change-transform"
        style={{
          opacity: 0,
          borderColor: `${accentColor}88`,
          boxShadow: `0 22px 44px -10px rgba(0, 0, 0, 0.85), 0 0 24px -8px ${accentColor}40`,
        }}
      >
        <div className="relative h-[132px] w-full overflow-hidden border-b border-[#1E2230]">
          {activeItem.imageSrc ? (
            <img
              src={activeItem.imageSrc}
              alt=""
              className="h-full w-full object-cover"
              draggable={false}
            />
          ) : (
            <PreviewPlateSvg
              variant={activeItem.variant ?? previewIdx}
              accentColor={accentColor}
              uid={uid}
            />
          )}
          <span
            className="absolute top-2 left-2 rounded border border-[#2A2F40] bg-[#0A0D15]/90 px-1.5 py-0.5 font-mono text-[9px]"
            style={{ color: accentColor }}
          >
            {activeItem.code}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <div className="min-w-0">
            <div className="truncate text-[11.5px] font-semibold text-[#ECEEF2]">
              {activeItem.title}
            </div>
            <div className="font-mono text-[9.5px] text-[#636875]">{activeItem.specs}</div>
          </div>
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: accentColor }}
          />
        </div>
      </div>
    </div>
  );
};
