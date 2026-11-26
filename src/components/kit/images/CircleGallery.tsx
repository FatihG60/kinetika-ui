import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Disc3 } from 'lucide-react';

export interface CircleGalleryItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  tag: string;
  imageSrc?: string;
  variant?: number;
}

export interface CircleGalleryProps {
  /** Plates positioned along the curved radial exhibition wheel */
  items?: CircleGalleryItem[];
  /** Radius of the orbital arc wheel in CSS pixels */
  arcRadius?: number;
  /** Angular separation in degrees between adjacent plates */
  angleSpread?: number;
  /** Slowly advance the orbital wheel automatically when idle */
  autoRotate?: boolean;
  /** Accent color for active card framing, arc reticle, and indicators */
  accentColor?: string;
  /** Optional outer className */
  className?: string;
}

export const DEFAULT_CIRCLE_GALLERY_ITEMS: CircleGalleryItem[] = [
  {
    id: 'orb-01',
    code: 'RAD // 01',
    title: 'Cantilever Truss Study',
    subtitle: 'Long-span steel chord tension equilibrium',
    tag: 'STRUCTURE',
    variant: 0,
  },
  {
    id: 'orb-02',
    code: 'RAD // 02',
    title: 'Isometric Monolith Mass',
    subtitle: 'Stepped architectural volume projection',
    tag: 'MASSING',
    variant: 1,
  },
  {
    id: 'orb-03',
    code: 'RAD // 03',
    title: 'Acoustic Diffuser Array',
    subtitle: 'Concentric wavefront dispersion geometry',
    tag: 'ACOUSTICS',
    variant: 2,
  },
  {
    id: 'orb-04',
    code: 'RAD // 04',
    title: 'Solar Louvre Curtain',
    subtitle: 'Calibrated fin angle daylight modulation',
    tag: 'ENVELOPE',
    variant: 3,
  },
  {
    id: 'orb-05',
    code: 'RAD // 05',
    title: 'Geodesic Horizon Shell',
    subtitle: 'Triangulated zenith observatory frame',
    tag: 'TOPOLOGY',
    variant: 4,
  },
  {
    id: 'orb-06',
    code: 'RAD // 06',
    title: 'Parabolic Vault Axis',
    subtitle: 'Ribbed subterranean compression arch',
    tag: 'SECTION',
    variant: 5,
  },
  {
    id: 'orb-07',
    code: 'RAD // 07',
    title: 'Tension Spire Datum',
    subtitle: 'Radial guy-wire mast calibration study',
    tag: 'DATUM',
    variant: 0,
  },
];

const WheelPlateSvg: React.FC<{ variant: number; accentColor: string; uid: string }> = ({
  variant,
  accentColor,
  uid,
}) => {
  const mode = ((variant % 6) + 6) % 6;
  const bgId = `cg-bg-${uid}-${mode}`;

  return (
    <svg
      viewBox="0 0 280 180"
      className="h-full w-full"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0B0E17" />
          <stop offset="100%" stopColor="#141A29" />
        </linearGradient>
      </defs>
      <rect width="280" height="180" fill={`url(#${bgId})`} />

      <g stroke="#1C2233" strokeWidth="0.9">
        <line x1="0" y1="60" x2="280" y2="60" />
        <line x1="0" y1="120" x2="280" y2="120" />
        <line x1="70" y1="0" x2="70" y2="180" />
        <line x1="140" y1="0" x2="140" y2="180" />
        <line x1="210" y1="0" x2="210" y2="180" />
      </g>

      {mode === 0 && (
        <g>
          <polygon points="36,142 140,38 244,142" fill="#121726" stroke="#3D4966" strokeWidth="1.3" />
          <line x1="140" y1="38" x2="140" y2="142" stroke="#3F4B68" strokeDasharray="3 3" />
          <path d="M88 142 L140 74 L192 142" stroke={accentColor} strokeWidth="1.9" />
          <circle cx="140" cy="74" r="12" fill="#0B0E17" stroke={accentColor} strokeWidth="1.4" />
        </g>
      )}

      {mode === 1 && (
        <g>
          <polygon points="140,28 214,68 140,108 66,68" fill="#171E30" stroke="#4D5C7E" strokeWidth="1.2" />
          <polygon points="66,68 140,108 140,150 66,110" fill="#101523" stroke="#37425D" strokeWidth="1.2" />
          <polygon points="214,68 140,108 140,150 214,110" fill="#131929" stroke="#37425D" strokeWidth="1.2" />
          <polygon points="140,48 188,74 140,100 92,74" fill="#0E1320" stroke={accentColor} strokeWidth="1.6" />
        </g>
      )}

      {mode === 2 && (
        <g>
          {[64, 48, 32, 16].map((r, idx) => (
            <circle
              key={r}
              cx="140"
              cy="90"
              r={r}
              stroke={idx === 1 ? accentColor : '#384461'}
              strokeWidth={idx === 1 ? 1.9 : 1.1}
              strokeDasharray={idx % 2 === 1 ? '4 4' : undefined}
            />
          ))}
          <circle cx="140" cy="90" r="5" fill={accentColor} />
        </g>
      )}

      {mode === 3 && (
        <g>
          <rect x="46" y="34" width="188" height="112" rx="4" fill="#101522" stroke="#2F3952" strokeWidth="1.2" />
          {Array.from({ length: 8 }, (_, idx) => {
            const x = 66 + idx * 21;
            const active = idx === 3 || idx === 4;
            return (
              <line
                key={idx}
                x1={x}
                y1="42"
                x2={x - 12}
                y2="138"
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
            points="140,26 198,58 198,122 140,154 82,122 82,58"
            fill="#111726"
            stroke="#465373"
            strokeWidth="1.3"
          />
          <polygon
            points="140,46 180,68 180,112 140,134 100,112 100,68"
            stroke={accentColor}
            strokeWidth="1.6"
          />
          <line x1="82" y1="58" x2="198" y2="122" stroke="#313B54" />
          <line x1="198" y1="58" x2="82" y2="122" stroke="#313B54" />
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
                d={`M ${52 + inset} 144 V ${80 + step * 7} C ${52 + inset} ${36 + step * 9}, ${
                  228 - inset
                } ${36 + step * 9}, ${228 - inset} ${80 + step * 7} V 144`}
                stroke={active ? accentColor : '#3E4A68'}
                strokeWidth={active ? 1.8 : 1.1}
              />
            );
          })}
          <line x1="40" y1="144" x2="240" y2="144" stroke="#4D5B7D" strokeWidth="1.2" />
        </g>
      )}

      <g stroke="#505A73" strokeWidth="1">
        <path d="M12 20V12H20" />
        <path d="M260 12H268V20" />
        <path d="M12 160V168H20" />
        <path d="M260 168H268V160" />
      </g>
    </svg>
  );
};

export const CircleGallery: React.FC<CircleGalleryProps> = ({
  items = DEFAULT_CIRCLE_GALLERY_ITEMS,
  arcRadius = 520,
  angleSpread = 18,
  autoRotate = false,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeItems = useMemo(
    () => (items.length > 0 ? items : DEFAULT_CIRCLE_GALLERY_ITEMS),
    [items],
  );
  const count = safeItems.length;
  const rawUid = useId();
  const uid = useMemo(() => rawUid.replace(/[^a-zA-Z0-9_-]/g, ''), [rawUid]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const wheelGuideRef = useRef<HTMLDivElement | null>(null);

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [dragging, setDragging] = useState<boolean>(false);

  const safeRadius = Number.isFinite(arcRadius) ? Math.max(240, arcRadius) : 520;
  const safeSpread = Number.isFinite(angleSpread) ? Math.max(6, Math.min(36, angleSpread)) : 18;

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
    stageWidth: 680,
    activeIndex: 0,
  });

  const stepBy = useCallback((delta: number) => {
    const eng = engineRef.current;
    eng.targetPos = Math.round(eng.targetPos) + delta;
    eng.autoTimer = 0;
  }, []);

  const focusItemIndex = useCallback(
    (targetIdx: number) => {
      const eng = engineRef.current;
      const curRound = Math.round(eng.targetPos);
      const curMod = ((curRound % count) + count) % count;
      let delta = targetIdx - curMod;
      if (delta > count * 0.5) delta -= count;
      if (delta < -count * 0.5) delta += count;
      eng.targetPos = curRound + delta;
      eng.autoTimer = 0;
    },
    [count],
  );

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    const eng = engineRef.current;

    const syncSize = () => {
      const rect = stage.getBoundingClientRect();
      if (rect.width > 0) {
        eng.stageWidth = rect.width;
      }
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(stage);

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

      const reduced = Boolean(reducedMotionMq?.matches);

      if (!eng.isDown) {
        if (autoRotate && !eng.hovering && !reduced && count > 1) {
          eng.autoTimer += dt;
          if (eng.autoTimer >= 3.1) {
            eng.autoTimer = 0;
            eng.targetPos += 1;
          }
        }

        if (reduced) {
          eng.pos = eng.targetPos;
          eng.vel = 0;
        } else {
          const force = (eng.targetPos - eng.pos) * 140;
          eng.vel = (eng.vel + force * dt) * Math.exp(-14 * dt);
          eng.pos += eng.vel * dt;
          if (Math.abs(eng.targetPos - eng.pos) < 0.0005 && Math.abs(eng.vel) < 0.002) {
            eng.pos = eng.targetPos;
            eng.vel = 0;
          }
        }
      }

      const rawRound = Math.round(eng.pos);
      const nearestIdx = ((rawRound % count) + count) % count;
      if (nearestIdx !== eng.activeIndex) {
        eng.activeIndex = nearestIdx;
        setActiveIndex(nearestIdx);
      }

      const responsiveScale = Math.min(1, Math.max(0.68, eng.stageWidth / 640));
      const effRadius = safeRadius * responsiveScale;
      const cardW = Math.round(176 * (0.78 + 0.22 * responsiveScale));

      if (wheelGuideRef.current) {
        const d = effRadius * 2;
        wheelGuideRef.current.style.width = `${d.toFixed(0)}px`;
        wheelGuideRef.current.style.height = `${d.toFixed(0)}px`;
        wheelGuideRef.current.style.marginLeft = `${(-effRadius).toFixed(0)}px`;
        wheelGuideRef.current.style.top = '32px';
        wheelGuideRef.current.style.transform = `rotate(${(-eng.pos * safeSpread).toFixed(2)}deg)`;
      }

      const modPos = ((eng.pos % count) + count) % count;

      for (let i = 0; i < count; i += 1) {
        const cardEl = cardRefs.current[i];
        if (!cardEl) continue;

        let rel = i - modPos;
        if (rel > count * 0.5) rel -= count;
        if (rel < -count * 0.5) rel += count;

        const absRel = Math.abs(rel);
        const angleDeg = rel * safeSpread;
        const angleRad = (angleDeg * Math.PI) / 180;

        const tx = effRadius * Math.sin(angleRad);
        const ty = effRadius * (1 - Math.cos(angleRad));

        const isWrapSeam = count >= 3 && absRel >= count * 0.5 - 0.25;
        const angleFade = Math.max(0, 1 - Math.max(0, Math.abs(angleDeg) - 24) / 40);
        const opacity = isWrapSeam ? 0 : Math.min(1, Math.max(0.18, angleFade));
        const scale = 1 - Math.min(0.14, absRel * 0.055);
        const zIndex = 30 - Math.round(absRel * 4);

        cardEl.style.width = `${cardW}px`;
        cardEl.style.marginLeft = `${(-cardW * 0.5).toFixed(1)}px`;
        cardEl.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(
          2,
        )}px, 0) rotate(${angleDeg.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        cardEl.style.opacity = opacity.toFixed(3);
        cardEl.style.zIndex = String(zIndex);
        cardEl.style.pointerEvents = opacity < 0.08 ? 'none' : 'auto';
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [autoRotate, count, safeRadius, safeSpread]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const eng = engineRef.current;
    eng.isDown = true;
    eng.startX = e.clientX;
    eng.lastX = e.clientX;
    eng.travel = 0;
    eng.dragVel = 0;
    eng.vel = 0;
    eng.autoTimer = 0;
    eng.lastMoveTime = performance.now();
    setDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Pointer capture unavailable
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const eng = engineRef.current;
    if (!eng.isDown) return;

    const now = performance.now();
    const dx = e.clientX - eng.lastX;
    const dtMs = Math.max(4, now - eng.lastMoveTime);
    eng.lastX = e.clientX;
    eng.lastMoveTime = now;
    eng.travel += Math.abs(dx);

    const arcStepPx = Math.max(90, safeRadius * ((safeSpread * Math.PI) / 180));
    const deltaIdx = -dx / arcStepPx;
    eng.pos += deltaIdx;
    eng.targetPos = eng.pos;

    const instVel = (deltaIdx / dtMs) * 1000;
    eng.dragVel = eng.dragVel * 0.45 + instVel * 0.55;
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
      const momentumThrow = Math.max(-1.6, Math.min(1.6, eng.dragVel * 0.24));
      eng.targetPos = Math.round(eng.pos + momentumThrow);
    } else {
      eng.targetPos = Math.round(eng.pos);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepBy(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepBy(1);
    }
  };

  const activeItem = safeItems[activeIndex] ?? safeItems[0];

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={`relative flex w-full flex-col gap-3 rounded-xl border border-[#1E2230] bg-[#0A0B0E] p-4 outline-none focus-visible:border-[#3B82F6] select-none ${className}`}
    >
      {/* Top Status Strip */}
      <div className="flex items-center justify-between font-mono text-[10.5px] text-[#636875]">
        <div className="flex items-center gap-2">
          <Disc3 className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="text-[#9499A6]">RADIAL EXHIBITION WHEEL</span>
        </div>
        <div className="flex items-center gap-2 tabular-nums">
          <span>R={safeRadius}PX</span>
          <span className="text-[#2A2F40]">|</span>
          <span style={{ color: accentColor }}>
            {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* Orbital Wheel Stage */}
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
        className={`relative h-[288px] w-full overflow-hidden rounded-lg border border-[#1E2230] bg-[#0B0D13] touch-none ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* Dashed orbital rim guide ring rotating synchronously with cards */}
        <div
          ref={wheelGuideRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 rounded-full border border-dashed border-[#242B3D]"
        />

        {/* Apex calibration tick */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-2 left-1/2 z-10 h-2.5 w-[1px] -translate-x-1/2"
          style={{ backgroundColor: accentColor }}
        />

        {/* Radial Cards */}
        {safeItems.map((item, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div
              key={item.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              onClick={() => {
                if (engineRef.current.travel < 6) {
                  focusItemIndex(idx);
                }
              }}
              className="absolute top-[26px] left-1/2 origin-center overflow-hidden rounded-lg border bg-[#111520] shadow-xl transition-colors duration-200 will-change-transform cursor-pointer"
              style={{
                borderColor: isActive ? `${accentColor}99` : '#232838',
                boxShadow: isActive
                  ? `0 20px 38px -12px rgba(0, 0, 0, 0.85), 0 0 22px -8px ${accentColor}44`
                  : '0 10px 24px -10px rgba(0, 0, 0, 0.7)',
              }}
            >
              <div className="relative h-[112px] w-full overflow-hidden border-b border-[#1E2230]">
                {item.imageSrc ? (
                  <img
                    src={item.imageSrc}
                    alt={item.title}
                    className="h-full w-full object-cover"
                    draggable={false}
                  />
                ) : (
                  <WheelPlateSvg
                    variant={item.variant ?? idx}
                    accentColor={accentColor}
                    uid={uid}
                  />
                )}
                <span
                  className="absolute top-2 left-2 rounded border border-[#2A2F40] bg-[#0B0E17]/85 px-1.5 py-0.5 font-mono text-[9px]"
                  style={{ color: isActive ? accentColor : '#9499A6' }}
                >
                  {item.code}
                </span>
              </div>

              <div className="p-2.5">
                <div className="truncate text-[12px] font-semibold text-[#ECEEF2]">
                  {item.title}
                </div>
                <div className="mt-1 flex items-center justify-between font-mono text-[9.5px] text-[#636875]">
                  <span>{item.tag}</span>
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: isActive ? accentColor : '#2A2F40' }}
                  />
                </div>
              </div>
            </div>
          );
        })}

        {/* Subtle bottom edge vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#0B0D13] to-transparent"
        />
      </div>

      {/* Bottom Controls & Active Plate Caption */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10.5px]" style={{ color: accentColor }}>
              {activeItem.code}
            </span>
            <span className="truncate text-[13px] font-medium text-[#ECEEF2]">
              {activeItem.title}
            </span>
          </div>
          <p className="truncate text-[11px] text-[#636875]">{activeItem.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1 pr-1">
            {safeItems.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Select ${item.title}`}
                onClick={() => focusItemIndex(idx)}
                className="h-1.5 rounded-full transition-all cursor-pointer"
                style={{
                  width: idx === activeIndex ? '18px' : '6px',
                  backgroundColor: idx === activeIndex ? accentColor : '#2A2F40',
                }}
              />
            ))}
          </div>

          <button
            type="button"
            aria-label="Rotate wheel left"
            onClick={() => stepBy(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            aria-label="Rotate wheel right"
            onClick={() => stepBy(1)}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
};
