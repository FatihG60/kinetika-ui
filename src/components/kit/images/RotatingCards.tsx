import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Rotate3D } from 'lucide-react';

export interface RotatingCardItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  tag: string;
  imageSrc?: string;
  variant?: number;
}

export interface RotatingCardsProps {
  /** Array of plates arranged around the 3D cylindrical ring */
  items?: RotatingCardItem[];
  /** Cylinder radius in CSS pixels */
  radius?: number;
  /** Idle turntable rotation speed in degrees per second (0 disables idle spin) */
  autoRotateSpeed?: number;
  /** Width of each card around the cylinder in CSS pixels */
  cardWidth?: number;
  /** Accent color for active border emphasis, badges, and SVG schematics */
  accentColor?: string;
  /** Enable pointer drag-to-spin inertia and click-to-focus */
  interactive?: boolean;
  /** Optional outer className */
  className?: string;
}

export const DEFAULT_ROTATING_CARDS: RotatingCardItem[] = [
  {
    id: 'ring-01',
    code: 'PLT // 01',
    title: 'Truss Cantilever Bay',
    subtitle: 'Primary steel tension chords & skylight truss',
    tag: 'STRUCTURE',
    variant: 0,
  },
  {
    id: 'ring-02',
    code: 'PLT // 02',
    title: 'Monolith Atrium Core',
    subtitle: 'Isometric concrete massing & void axis',
    tag: 'MASSING',
    variant: 1,
  },
  {
    id: 'ring-03',
    code: 'PLT // 03',
    title: 'Harmonic Acoustic Dome',
    subtitle: 'Concentric radial diffuser shell study',
    tag: 'ACOUSTICS',
    variant: 2,
  },
  {
    id: 'ring-04',
    code: 'PLT // 04',
    title: 'Solar Louvre Facade',
    subtitle: 'Articulated vertical fin curtain elevation',
    tag: 'ENVELOPE',
    variant: 3,
  },
  {
    id: 'ring-05',
    code: 'PLT // 05',
    title: 'Geodesic Horizon Ring',
    subtitle: 'Triangulated orbital observatory frame',
    tag: 'TOPOLOGY',
    variant: 4,
  },
  {
    id: 'ring-06',
    code: 'PLT // 06',
    title: 'Parabolic Vault Section',
    subtitle: 'Compression rib tunnel & floor datum',
    tag: 'SECTION',
    variant: 5,
  },
];

function wrapSignedAngle(deg: number): number {
  let a = ((deg + 180) % 360 + 360) % 360 - 180;
  if (a === -180) a = 180;
  return a;
}

const CylinderPlateSvg: React.FC<{ variant: number; accentColor: string; uid: string }> = ({
  variant,
  accentColor,
  uid,
}) => {
  const mode = ((variant % 6) + 6) % 6;
  const bgId = `rc-bg-${uid}-${mode}`;
  const glowId = `rc-glow-${uid}-${mode}`;

  return (
    <svg
      viewBox="0 0 320 200"
      className="h-full w-full"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0B0E16" />
          <stop offset="100%" stopColor="#141A28" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="48%" r="58%">
          <stop offset="0%" stopColor={accentColor} stopOpacity="0.22" />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="320" height="200" fill={`url(#${bgId})`} />
      <rect width="320" height="200" fill={`url(#${glowId})`} />

      <g stroke="#1C2233" strokeWidth="0.9">
        <line x1="0" y1="50" x2="320" y2="50" />
        <line x1="0" y1="100" x2="320" y2="100" />
        <line x1="0" y1="150" x2="320" y2="150" />
        <line x1="80" y1="0" x2="80" y2="200" />
        <line x1="160" y1="0" x2="160" y2="200" />
        <line x1="240" y1="0" x2="240" y2="200" />
      </g>

      {mode === 0 && (
        <g>
          <polygon points="44,152 160,42 276,152" fill="#121725" stroke="#3D4966" strokeWidth="1.3" />
          <line x1="86" y1="112" x2="234" y2="112" stroke="#4E5C7E" strokeWidth="1.1" />
          <line x1="160" y1="42" x2="160" y2="152" stroke="#3E4966" strokeDasharray="3 3" strokeWidth="1.1" />
          <path d="M100 152 L160 82 L220 152" stroke={accentColor} strokeWidth="1.8" />
          <circle cx="160" cy="82" r="14" fill="#0B0E16" stroke={accentColor} strokeWidth="1.4" />
          <circle cx="160" cy="82" r="3.5" fill={accentColor} />
        </g>
      )}

      {mode === 1 && (
        <g>
          <polygon points="160,34 240,76 160,118 80,76" fill="#171E30" stroke="#4D5C7E" strokeWidth="1.3" />
          <polygon points="80,76 160,118 160,166 80,124" fill="#101522" stroke="#37425D" strokeWidth="1.3" />
          <polygon points="240,76 160,118 160,166 240,124" fill="#131929" stroke="#37425D" strokeWidth="1.3" />
          <polygon points="160,56 212,84 160,112 108,84" fill="#0E1320" stroke={accentColor} strokeWidth="1.6" />
          <line x1="160" y1="34" x2="160" y2="166" stroke={accentColor} strokeOpacity="0.6" strokeDasharray="3 3" />
        </g>
      )}

      {mode === 2 && (
        <g>
          {[72, 56, 40, 24].map((r, idx) => (
            <circle
              key={r}
              cx="160"
              cy="100"
              r={r}
              stroke={idx === 1 ? accentColor : '#384461'}
              strokeWidth={idx === 1 ? 1.8 : 1.1}
              strokeDasharray={idx % 2 === 1 ? '5 4' : undefined}
            />
          ))}
          <line x1="72" y1="100" x2="248" y2="100" stroke="#2D364E" strokeWidth="1" />
          <line x1="160" y1="20" x2="160" y2="180" stroke="#2D364E" strokeWidth="1" />
          <circle cx="160" cy="100" r="6" fill={accentColor} />
        </g>
      )}

      {mode === 3 && (
        <g>
          <rect x="54" y="36" width="212" height="128" rx="4" fill="#101522" stroke="#2F3952" strokeWidth="1.2" />
          {Array.from({ length: 9 }, (_, i) => {
            const x = 76 + i * 22;
            const active = i === 4 || i === 5;
            return (
              <g key={i}>
                <line
                  x1={x}
                  y1="44"
                  x2={x - 14}
                  y2="156"
                  stroke={active ? accentColor : '#3C4865'}
                  strokeWidth={active ? 2 : 1.2}
                />
                <circle cx={x - 7} cy="100" r="2" fill={active ? accentColor : '#606D8D'} />
              </g>
            );
          })}
        </g>
      )}

      {mode === 4 && (
        <g>
          <polygon
            points="160,30 222,65 222,135 160,170 98,135 98,65"
            fill="#111725"
            stroke="#455373"
            strokeWidth="1.3"
          />
          <polygon
            points="160,52 204,77 204,123 160,148 116,123 116,77"
            stroke={accentColor}
            strokeWidth="1.6"
          />
          <line x1="98" y1="65" x2="222" y2="135" stroke="#303A52" strokeWidth="1" />
          <line x1="222" y1="65" x2="98" y2="135" stroke="#303A52" strokeWidth="1" />
          <circle cx="160" cy="100" r="9" fill="#0B0E16" stroke={accentColor} strokeWidth="1.4" />
        </g>
      )}

      {mode === 5 && (
        <g>
          {[0, 1, 2, 3].map((step) => {
            const inset = step * 20;
            const active = step === 2;
            return (
              <path
                key={step}
                d={`M ${60 + inset} 158 V ${88 + step * 8} C ${60 + inset} ${38 + step * 10}, ${
                  260 - inset
                } ${38 + step * 10}, ${260 - inset} ${88 + step * 8} V 158`}
                stroke={active ? accentColor : '#3E4A68'}
                strokeWidth={active ? 1.8 : 1.2}
              />
            );
          })}
          <line x1="48" y1="158" x2="272" y2="158" stroke="#4E5C7E" strokeWidth="1.2" />
        </g>
      )}

      <g stroke="#505A73" strokeWidth="1.1">
        <path d="M14 22V14H22" />
        <path d="M298 14H306V22" />
        <path d="M14 178V186H22" />
        <path d="M298 186H306V178" />
      </g>
    </svg>
  );
};

export const RotatingCards: React.FC<RotatingCardsProps> = ({
  items = DEFAULT_ROTATING_CARDS,
  radius = 260,
  autoRotateSpeed = 12,
  cardWidth = 200,
  accentColor = '#3B82F6',
  interactive = true,
  className = '',
}) => {
  const safeItems = useMemo(
    () => (items.length > 0 ? items : DEFAULT_ROTATING_CARDS),
    [items],
  );
  const count = safeItems.length;
  const stepAngle = 360 / count;
  const rawUid = useId();
  const uid = useMemo(() => rawUid.replace(/[^a-zA-Z0-9_-]/g, ''), [rawUid]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const angleReadoutRef = useRef<HTMLSpanElement | null>(null);

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [dragging, setDragging] = useState<boolean>(false);

  const engineRef = useRef({
    angle: 0,
    targetAngle: null as number | null,
    angularVel: 0,
    isDown: false,
    startX: 0,
    lastX: 0,
    travel: 0,
    lastMoveTime: 0,
    dragVel: 0,
    hovering: false,
    stageWidth: 680,
    activeIndex: 0,
  });

  const safeRadius = Number.isFinite(radius) ? Math.max(120, radius) : 260;
  const safeSpeed = Number.isFinite(autoRotateSpeed) ? autoRotateSpeed : 12;
  const safeCardWidth = Number.isFinite(cardWidth) ? Math.max(120, cardWidth) : 200;

  const snapToIndex = useCallback(
    (targetIdx: number) => {
      const eng = engineRef.current;
      const desired = -targetIdx * stepAngle;
      const delta = wrapSignedAngle(desired - eng.angle);
      eng.targetAngle = eng.angle + delta;
      eng.angularVel = 0;
    },
    [stepAngle],
  );

  const stepBy = useCallback(
    (dir: number) => {
      const eng = engineRef.current;
      const baseAngle = eng.targetAngle ?? eng.angle;
      const currentSlot = Math.round(-baseAngle / stepAngle);
      eng.targetAngle = -(currentSlot + dir) * stepAngle;
      eng.angularVel = 0;
    },
    [stepAngle],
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
        if (eng.targetAngle !== null) {
          if (reduced) {
            eng.angle = eng.targetAngle;
            eng.angularVel = 0;
            eng.targetAngle = null;
          } else {
            const diff = eng.targetAngle - eng.angle;
            const springForce = diff * 95;
            eng.angularVel = (eng.angularVel + springForce * dt) * Math.exp(-13 * dt);
            eng.angle += eng.angularVel * dt;
            if (Math.abs(diff) < 0.08 && Math.abs(eng.angularVel) < 0.4) {
              eng.angle = eng.targetAngle;
              eng.angularVel = 0;
              eng.targetAngle = null;
            }
          }
        } else {
          // Decay drag momentum and smoothly hand back to idle turntable spin
          if (Math.abs(eng.angularVel) > 0.05) {
            eng.angle += eng.angularVel * dt;
            eng.angularVel *= Math.exp(-4.2 * dt);
            if (Math.abs(eng.angularVel) < 0.15) {
              eng.angularVel = 0;
            }
          }
          if (!reduced && !eng.hovering && safeSpeed !== 0) {
            eng.angle -= safeSpeed * dt;
          }
        }
      }

      // Compute responsive cylindrical radius so narrow viewports never clip cards
      const responsiveScale = Math.min(1, Math.max(0.58, (eng.stageWidth - 36) / (safeRadius * 2.25)));
      const effectiveRadius = safeRadius * responsiveScale;
      const effectiveCardW = Math.min(safeCardWidth, Math.max(130, safeCardWidth * (0.72 + 0.28 * responsiveScale)));
      const effectiveCardH = Math.round(effectiveCardW * 0.92);

      if (ringRef.current) {
        ringRef.current.style.transform = `translateZ(${-effectiveRadius.toFixed(1)}px) rotateX(-5deg) rotateY(${eng.angle.toFixed(2)}deg)`;
      }

      // Find nearest front card
      let bestIdx = 0;
      let bestCos = -2;

      for (let i = 0; i < count; i += 1) {
        const cardEl = cardRefs.current[i];
        const cardTheta = i * stepAngle;
        const worldDeg = wrapSignedAngle(cardTheta + eng.angle);
        const rad = (worldDeg * Math.PI) / 180;
        const frontness = Math.cos(rad);

        if (frontness > bestCos) {
          bestCos = frontness;
          bestIdx = i;
        }

        if (!cardEl) continue;

        const isFront = frontness >= 0;
        const emphasis = Math.max(0, frontness);
        const opacity = isFront
          ? 0.34 + 0.66 * Math.pow(emphasis, 0.7)
          : Math.max(0.14, 0.34 + frontness * 0.2);
        const scale = 0.88 + 0.12 * emphasis;
        const zIndex = Math.round((frontness + 1) * 50);

        cardEl.style.width = `${effectiveCardW.toFixed(1)}px`;
        cardEl.style.height = `${effectiveCardH.toFixed(1)}px`;
        cardEl.style.marginLeft = `${(-effectiveCardW * 0.5).toFixed(1)}px`;
        cardEl.style.marginTop = `${(-effectiveCardH * 0.5).toFixed(1)}px`;
        cardEl.style.transform = `rotateY(${cardTheta.toFixed(2)}deg) translateZ(${effectiveRadius.toFixed(1)}px) scale(${scale.toFixed(4)})`;
        cardEl.style.opacity = opacity.toFixed(3);
        cardEl.style.zIndex = String(zIndex);
      }

      if (bestIdx !== eng.activeIndex) {
        eng.activeIndex = bestIdx;
        setActiveIndex(bestIdx);
      }

      if (angleReadoutRef.current) {
        const displayDeg = (((-eng.angle % 360) + 360) % 360).toFixed(0).padStart(3, '0');
        angleReadoutRef.current.textContent = `${displayDeg} DEG`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [count, safeCardWidth, safeRadius, safeSpeed, stepAngle]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const eng = engineRef.current;
    eng.isDown = true;
    eng.targetAngle = null;
    eng.startX = e.clientX;
    eng.lastX = e.clientX;
    eng.travel = 0;
    eng.dragVel = 0;
    eng.angularVel = 0;
    eng.lastMoveTime = performance.now();
    setDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Pointer capture unavailable
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const eng = engineRef.current;
    if (!eng.isDown) return;

    const now = performance.now();
    const dx = e.clientX - eng.lastX;
    const dtMs = Math.max(4, now - eng.lastMoveTime);
    eng.lastX = e.clientX;
    eng.lastMoveTime = now;
    eng.travel += Math.abs(dx);

    const degPerPx = 180 / Math.max(180, safeRadius * Math.PI * 0.55);
    const deltaDeg = dx * degPerPx;
    eng.angle += deltaDeg;
    const instVel = (deltaDeg / dtMs) * 1000;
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
      eng.angularVel = Math.max(-240, Math.min(240, eng.dragVel));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!interactive) return;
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
          <Rotate3D className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="text-[#9499A6]">3D CYLINDRICAL TURNTABLE</span>
        </div>
        <div className="flex items-center gap-2.5 tabular-nums">
          <span ref={angleReadoutRef} className="text-[#9499A6]">
            000 DEG
          </span>
          <span className="text-[#2A2F40]">|</span>
          <span style={{ color: accentColor }}>
            {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* 3D Cylindrical Stage */}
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
        style={{ perspective: '1050px' }}
        className={`relative h-[288px] w-full overflow-hidden rounded-lg border border-[#1E2230] bg-[#0B0D13] touch-none ${
          interactive ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
        }`}
      >
        {/* Subtle radial spotlight under cylinder */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-12 bottom-3 h-10 rounded-full blur-xl"
          style={{ background: `${accentColor}1E` }}
        />

        <div
          ref={ringRef}
          className="absolute inset-0"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {safeItems.map((item, idx) => {
            const isFront = idx === activeIndex;
            return (
              <div
                key={item.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                onClick={() => {
                  if (interactive && engineRef.current.travel < 6) {
                    snapToIndex(idx);
                  }
                }}
                className="absolute top-1/2 left-1/2 overflow-hidden rounded-lg border bg-[#111520] shadow-2xl transition-colors duration-200 will-change-transform"
                style={{
                  borderColor: isFront ? `${accentColor}99` : '#232838',
                  boxShadow: isFront
                    ? `0 18px 42px -12px rgba(0, 0, 0, 0.85), 0 0 22px -6px ${accentColor}40`
                    : '0 12px 28px -10px rgba(0, 0, 0, 0.7)',
                }}
              >
                <div className="relative h-[62%] w-full overflow-hidden border-b border-[#1E2230]">
                  {item.imageSrc ? (
                    <img
                      src={item.imageSrc}
                      alt={item.title}
                      className="h-full w-full object-cover"
                      draggable={false}
                    />
                  ) : (
                    <CylinderPlateSvg
                      variant={item.variant ?? idx}
                      accentColor={accentColor}
                      uid={uid}
                    />
                  )}
                  <span
                    className="absolute top-2 left-2 rounded border border-[#2A2F40] bg-[#0B0E16]/85 px-1.5 py-0.5 font-mono text-[9px]"
                    style={{ color: isFront ? accentColor : '#9499A6' }}
                  >
                    {item.code}
                  </span>
                </div>

                <div className="flex h-[38%] flex-col justify-between p-2.5">
                  <div className="truncate text-[12px] font-semibold text-[#ECEEF2]">
                    {item.title}
                  </div>
                  <div className="flex items-center justify-between font-mono text-[9.5px] text-[#636875]">
                    <span className="truncate">{item.tag}</span>
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: isFront ? accentColor : '#2A2F40' }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Controls & Front Plate Readout */}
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
                aria-label={`Rotate to ${item.title}`}
                onClick={() => snapToIndex(idx)}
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
            aria-label="Previous plate"
            onClick={() => stepBy(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            aria-label="Next plate"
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
