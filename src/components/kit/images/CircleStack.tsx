import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Layers, RotateCw } from 'lucide-react';

export interface CircleStackItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  tag: string;
  spec: string;
  imageSrc?: string;
  variant?: number;
}

export interface CircleStackProps {
  /** Array of architectural plates stacked in the interactive deck */
  items?: CircleStackItem[];
  /** Horizontal/vertical cascade offset per depth step in CSS pixels */
  stackOffset?: number;
  /** Drag displacement or fling threshold in CSS pixels to cycle the top card */
  dragThreshold?: number;
  /** Automatically cycle the top plate to the back when idle */
  autoPlay?: boolean;
  /** Accent color for active frame glow, focus indicators, and vector schematics */
  accentColor?: string;
  /** Optional outer className */
  className?: string;
}

export const DEFAULT_CIRCLE_STACK_ITEMS: CircleStackItem[] = [
  {
    id: 'stack-01',
    code: 'STK // 01',
    title: 'Cantilever Truss Study',
    subtitle: 'Long-span steel chord tension equilibrium bay',
    tag: 'STRUCTURE',
    spec: '48.0M SPAN',
    variant: 0,
  },
  {
    id: 'stack-02',
    code: 'STK // 02',
    title: 'Isometric Monolith Core',
    subtitle: 'Stepped precast atrium volume & light shaft',
    tag: 'MASSING',
    spec: 'ELEV +32M',
    variant: 1,
  },
  {
    id: 'stack-03',
    code: 'STK // 03',
    title: 'Harmonic Acoustic Shell',
    subtitle: 'Concentric radial diffuser baffle array',
    tag: 'ACOUSTICS',
    spec: 'RT60 0.64S',
    variant: 2,
  },
  {
    id: 'stack-04',
    code: 'STK // 04',
    title: 'Solar Louvre Curtain',
    subtitle: 'Calibrated anodized vertical fin envelope',
    tag: 'ENVELOPE',
    spec: '24 DEG TILT',
    variant: 3,
  },
  {
    id: 'stack-05',
    code: 'STK // 05',
    title: 'Geodesic Zenith Ring',
    subtitle: 'Triangulated double-curvature dome frame',
    tag: 'TOPOLOGY',
    spec: '144 STRUTS',
    variant: 4,
  },
  {
    id: 'stack-06',
    code: 'STK // 06',
    title: 'Parabolic Vault Section',
    subtitle: 'Ribbed subterranean compression arch axis',
    tag: 'SECTION',
    spec: '18.5M RISE',
    variant: 5,
  },
];

interface CardPhysicsState {
  x: number;
  y: number;
  rot: number;
  scale: number;
  opacity: number;
  vx: number;
  vy: number;
  vrot: number;
  vscale: number;
  zIndex: number;
}

const StackPlateSvg: React.FC<{ variant: number; accentColor: string; uid: string }> = ({
  variant,
  accentColor,
  uid,
}) => {
  const mode = ((variant % 6) + 6) % 6;
  const bgId = `cs-bg-${uid}-${mode}`;
  const glowId = `cs-glow-${uid}-${mode}`;

  return (
    <svg
      viewBox="0 0 360 210"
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
        <radialGradient id={glowId} cx="52%" cy="46%" r="58%">
          <stop offset="0%" stopColor={accentColor} stopOpacity="0.22" />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="360" height="210" fill={`url(#${bgId})`} />
      <rect width="360" height="210" fill={`url(#${glowId})`} />

      <g stroke="#1B2233" strokeWidth="0.9">
        <line x1="0" y1="52" x2="360" y2="52" />
        <line x1="0" y1="105" x2="360" y2="105" />
        <line x1="0" y1="158" x2="360" y2="158" />
        <line x1="72" y1="0" x2="72" y2="210" />
        <line x1="144" y1="0" x2="144" y2="210" />
        <line x1="216" y1="0" x2="216" y2="210" />
        <line x1="288" y1="0" x2="288" y2="210" />
      </g>

      {mode === 0 && (
        <g>
          <polygon points="46,162 180,42 314,162" fill="#111726" stroke="#3D4966" strokeWidth="1.4" />
          <line x1="94" y1="118" x2="266" y2="118" stroke="#4D5B7D" strokeWidth="1.1" />
          <line x1="180" y1="42" x2="180" y2="162" stroke="#3D4966" strokeDasharray="4 4" strokeWidth="1" />
          <path d="M112 162 L180 86 L248 162" stroke={accentColor} strokeWidth="2" />
          <circle cx="180" cy="86" r="14" fill="#0B0E17" stroke={accentColor} strokeWidth="1.5" />
          <circle cx="180" cy="86" r="3.5" fill={accentColor} />
        </g>
      )}

      {mode === 1 && (
        <g>
          <polygon points="180,34 270,80 180,126 90,80" fill="#161D2F" stroke="#4D5C7E" strokeWidth="1.3" />
          <polygon points="90,80 180,126 180,174 90,128" fill="#101523" stroke="#36425C" strokeWidth="1.3" />
          <polygon points="270,80 180,126 180,174 270,128" fill="#131A2B" stroke="#36425C" strokeWidth="1.3" />
          <polygon points="180,58 236,86 180,114 124,86" fill="#0D121F" stroke={accentColor} strokeWidth="1.7" />
          <line x1="180" y1="34" x2="180" y2="174" stroke={accentColor} strokeOpacity="0.55" strokeDasharray="3 3" />
        </g>
      )}

      {mode === 2 && (
        <g>
          {[76, 58, 40, 22].map((r, idx) => (
            <circle
              key={r}
              cx="180"
              cy="105"
              r={r}
              stroke={idx === 1 ? accentColor : '#384461'}
              strokeWidth={idx === 1 ? 1.9 : 1.1}
              strokeDasharray={idx % 2 === 1 ? '6 4' : undefined}
            />
          ))}
          <line x1="80" y1="105" x2="280" y2="105" stroke="#2D364E" strokeWidth="1" />
          <line x1="180" y1="20" x2="180" y2="190" stroke="#2D364E" strokeWidth="1" />
          <circle cx="180" cy="105" r="6" fill={accentColor} />
        </g>
      )}

      {mode === 3 && (
        <g>
          <rect x="64" y="38" width="232" height="134" rx="4" fill="#101522" stroke="#2F3952" strokeWidth="1.3" />
          {Array.from({ length: 10 }, (_, idx) => {
            const x = 84 + idx * 22;
            const active = idx === 4 || idx === 5;
            return (
              <g key={idx}>
                <line
                  x1={x}
                  y1="48"
                  x2={x - 14}
                  y2="162"
                  stroke={active ? accentColor : '#3C4865'}
                  strokeWidth={active ? 2 : 1.2}
                />
                <circle cx={x - 7} cy="105" r="2" fill={active ? accentColor : '#606D8D'} />
              </g>
            );
          })}
        </g>
      )}

      {mode === 4 && (
        <g>
          <polygon
            points="180,30 254,68 254,142 180,180 106,142 106,68"
            fill="#111726"
            stroke="#465373"
            strokeWidth="1.4"
          />
          <polygon
            points="180,54 230,80 230,130 180,156 130,130 130,80"
            stroke={accentColor}
            strokeWidth="1.7"
          />
          <line x1="106" y1="68" x2="254" y2="142" stroke="#313B54" />
          <line x1="254" y1="68" x2="106" y2="142" stroke="#313B54" />
          <circle cx="180" cy="105" r="9" fill="#0B0E16" stroke={accentColor} strokeWidth="1.4" />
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

export const CircleStack: React.FC<CircleStackProps> = ({
  items = DEFAULT_CIRCLE_STACK_ITEMS,
  stackOffset = 14,
  dragThreshold = 90,
  autoPlay = false,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeItems = useMemo(
    () => (items.length > 0 ? items : DEFAULT_CIRCLE_STACK_ITEMS),
    [items],
  );
  const count = safeItems.length;
  const rawUid = useId();
  const uid = useMemo(() => rawUid.replace(/[^a-zA-Z0-9_-]/g, ''), [rawUid]);

  const safeOffset = Number.isFinite(stackOffset) ? Math.max(4, Math.min(32, stackOffset)) : 14;
  const safeThreshold = Number.isFinite(dragThreshold)
    ? Math.max(30, Math.min(220, dragThreshold))
    : 90;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [order, setOrder] = useState<number[]>(() => safeItems.map((_, idx) => idx));
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const orderRef = useRef<number[]>(order);
  const offsetRef = useRef<number>(safeOffset);
  const thresholdRef = useRef<number>(safeThreshold);
  const autoPlayRef = useRef<boolean>(autoPlay);
  const reducedMotionRef = useRef<boolean>(false);

  useEffect(() => {
    const nextOrder = safeItems.map((_, idx) => idx);
    orderRef.current = nextOrder;
    setOrder(nextOrder);
  }, [safeItems]);

  useEffect(() => {
    offsetRef.current = safeOffset;
  }, [safeOffset]);

  useEffect(() => {
    thresholdRef.current = safeThreshold;
  }, [safeThreshold]);

  useEffect(() => {
    autoPlayRef.current = autoPlay;
  }, [autoPlay]);

  const physicsRef = useRef<{
    cards: CardPhysicsState[];
    draggingIdx: number | null;
    startX: number;
    startY: number;
    dragX: number;
    dragY: number;
    travel: number;
    lastPointerX: number;
    lastPointerTime: number;
    velX: number;
    hovering: boolean;
    autoTimer: number;
    stageWidth: number;
    fling: {
      cardIdx: number;
      direction: 1 | -1;
      phase: 'out' | 'in';
      timer: number;
    } | null;
  }>({
    cards: [],
    draggingIdx: null,
    startX: 0,
    startY: 0,
    dragX: 0,
    dragY: 0,
    travel: 0,
    lastPointerX: 0,
    lastPointerTime: 0,
    velX: 0,
    hovering: false,
    autoTimer: 0,
    stageWidth: 560,
    fling: null,
  });

  // Ensure card physics array matches item count cleanly
  if (physicsRef.current.cards.length !== count) {
    physicsRef.current.cards = safeItems.map((_, idx) => ({
      x: idx * safeOffset,
      y: idx * (safeOffset * 0.42),
      rot: idx * 2.1,
      scale: Math.max(0.78, 1 - idx * 0.045),
      opacity: Math.max(0.28, 1 - idx * 0.14),
      vx: 0,
      vy: 0,
      vrot: 0,
      vscale: 0,
      zIndex: count - idx,
    }));
  }

  const cycleForward = useCallback(
    (direction: 1 | -1 = 1) => {
      if (count <= 1) return;
      const phys = physicsRef.current;
      const topCardIdx = orderRef.current[0];
      if (topCardIdx === undefined) return;

      if (reducedMotionRef.current) {
        const next = [...orderRef.current.slice(1), topCardIdx];
        orderRef.current = next;
        setOrder(next);
        phys.autoTimer = 0;
        return;
      }

      phys.fling = {
        cardIdx: topCardIdx,
        direction,
        phase: 'out',
        timer: 0,
      };
      phys.cards[topCardIdx].vx = direction * 880;
      phys.cards[topCardIdx].vy = -120;
      phys.cards[topCardIdx].vrot = direction * 22;
      phys.autoTimer = 0;
    },
    [count],
  );

  const cycleBackward = useCallback(() => {
    if (count <= 1) return;
    const phys = physicsRef.current;
    const bottomCardIdx = orderRef.current[orderRef.current.length - 1];
    if (bottomCardIdx === undefined) return;

    const next = [bottomCardIdx, ...orderRef.current.slice(0, -1)];
    orderRef.current = next;
    setOrder(next);

    if (!reducedMotionRef.current) {
      const state = phys.cards[bottomCardIdx];
      state.x = -Math.min(200, phys.stageWidth * 0.38);
      state.y = -24;
      state.rot = -10;
      state.scale = 0.96;
      state.vx = 420;
    }
    phys.fling = null;
    phys.autoTimer = 0;
  }, [count]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    const phys = physicsRef.current;

    const syncSize = () => {
      const rect = stage.getBoundingClientRect();
      if (rect.width > 0) {
        phys.stageWidth = rect.width;
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(stage);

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

      const currentOrder = orderRef.current;
      const offsetPx = offsetRef.current;
      const fling = phys.fling;

      // Idle auto-play cycle
      if (
        autoPlayRef.current &&
        !reducedMotionRef.current &&
        phys.draggingIdx === null &&
        !phys.hovering &&
        !fling &&
        count > 1
      ) {
        phys.autoTimer += dt;
        if (phys.autoTimer >= 3.2) {
          phys.autoTimer = 0;
          cycleForward(1);
        }
      } else {
        phys.autoTimer = 0;
      }

      // Check fling phase transition (fly out -> swap index to back -> settle back)
      if (fling && fling.phase === 'out') {
        fling.timer += dt;
        const c = phys.cards[fling.cardIdx];
        const outTargetX = fling.direction * Math.min(260, phys.stageWidth * 0.48);
        if (Math.abs(c.x) > Math.abs(outTargetX) * 0.72 || fling.timer > 0.17) {
          const filtered = currentOrder.filter((id) => id !== fling.cardIdx);
          const next = [...filtered, fling.cardIdx];
          orderRef.current = next;
          setOrder(next);
          fling.phase = 'in';
          fling.timer = 0;
          c.vx *= 0.25;
        }
      } else if (fling && fling.phase === 'in') {
        fling.timer += dt;
        if (fling.timer > 0.28) {
          phys.fling = null;
        }
      }

      // Update each card with harmonic spring physics
      const activeOrder = orderRef.current;
      const stiffness = reducedMotionRef.current ? 420 : 210;
      const damping = reducedMotionRef.current ? 40 : 23;

      for (let slot = 0; slot < activeOrder.length; slot += 1) {
        const cardIdx = activeOrder[slot];
        const state = phys.cards[cardIdx];
        if (!state) continue;

        const el = cardRefs.current[cardIdx];
        const isDragged = phys.draggingIdx === cardIdx;
        const isFlingOut = phys.fling?.cardIdx === cardIdx && phys.fling.phase === 'out';

        const visibleDepth = Math.min(slot, 4);
        const targetXBase = visibleDepth * offsetPx;
        const targetYBase = visibleDepth * (offsetPx * 0.42);
        const targetRotBase = visibleDepth === 0 ? 0 : (slot % 2 === 0 ? 1 : -1) * visibleDepth * 1.9;
        const targetScaleBase = Math.max(0.76, 1 - visibleDepth * 0.048);
        const targetOpacity = slot > 4 ? 0 : Math.max(0.32, 1 - visibleDepth * 0.14);

        if (isDragged) {
          state.x = phys.dragX;
          state.y = phys.dragY;
          state.rot = Math.max(-18, Math.min(18, phys.dragX * 0.065));
          state.scale = 1.02;
          state.opacity = 1;
          state.zIndex = count + 6;
        } else if (isFlingOut && phys.fling) {
          const dir = phys.fling.direction;
          const targetOutX = dir * Math.min(280, phys.stageWidth * 0.52);
          const targetOutY = -28;
          const targetOutRot = dir * 16;

          const ax = (targetOutX - state.x) * 320 - state.vx * 24;
          const ay = (targetOutY - state.y) * 280 - state.vy * 22;
          const arot = (targetOutRot - state.rot) * 260 - state.vrot * 22;

          state.vx += ax * dt;
          state.vy += ay * dt;
          state.vrot += arot * dt;
          state.x += state.vx * dt;
          state.y += state.vy * dt;
          state.rot += state.vrot * dt;
          state.scale = 0.96;
          state.opacity = 0.95;
          state.zIndex = count + 4;
        } else if (reducedMotionRef.current) {
          state.x = targetXBase;
          state.y = targetYBase;
          state.rot = targetRotBase;
          state.scale = targetScaleBase;
          state.opacity = targetOpacity;
          state.vx = 0;
          state.vy = 0;
          state.vrot = 0;
          state.zIndex = count - slot;
        } else {
          const ax = (targetXBase - state.x) * stiffness - state.vx * damping;
          const ay = (targetYBase - state.y) * stiffness - state.vy * damping;
          const arot = (targetRotBase - state.rot) * stiffness - state.vrot * damping;
          const ascale = (targetScaleBase - state.scale) * stiffness - state.vscale * damping;

          state.vx += ax * dt;
          state.vy += ay * dt;
          state.vrot += arot * dt;
          state.vscale += ascale * dt;

          state.x += state.vx * dt;
          state.y += state.vy * dt;
          state.rot += state.vrot * dt;
          state.scale += state.vscale * dt;
          state.opacity += (targetOpacity - state.opacity) * Math.min(1, dt * 14);
          state.zIndex = count - slot;
        }

        if (el) {
          el.style.zIndex = String(state.zIndex);
          el.style.opacity = state.opacity.toFixed(3);
          el.style.transform = `translate3d(${state.x.toFixed(2)}px, ${state.y.toFixed(2)}px, 0) rotate(${state.rot.toFixed(2)}deg) scale(${state.scale.toFixed(4)})`;
          el.style.pointerEvents = slot === 0 && !phys.fling ? 'auto' : 'none';
        }
      }
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      mq.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [count, cycleForward]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>, cardIdx: number) => {
    if (orderRef.current[0] !== cardIdx || physicsRef.current.fling) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    e.currentTarget.setPointerCapture(e.pointerId);
    const phys = physicsRef.current;
    phys.draggingIdx = cardIdx;
    phys.startX = e.clientX;
    phys.startY = e.clientY;
    phys.dragX = phys.cards[cardIdx]?.x ?? 0;
    phys.dragY = phys.cards[cardIdx]?.y ?? 0;
    phys.travel = 0;
    phys.lastPointerX = e.clientX;
    phys.lastPointerTime = performance.now();
    phys.velX = 0;
    phys.autoTimer = 0;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const phys = physicsRef.current;
    if (phys.draggingIdx === null) return;

    const dx = e.clientX - phys.startX;
    const dy = e.clientY - phys.startY;
    phys.dragX = dx;
    phys.dragY = dy * 0.42;
    phys.travel = Math.max(phys.travel, Math.hypot(dx, dy));

    const now = performance.now();
    const elapse = Math.max(4, now - phys.lastPointerTime);
    phys.velX = ((e.clientX - phys.lastPointerX) / elapse) * 1000;
    phys.lastPointerX = e.clientX;
    phys.lastPointerTime = now;
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const phys = physicsRef.current;
    if (phys.draggingIdx === null) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const draggedCard = phys.draggingIdx;
    const dx = phys.dragX;
    const vx = phys.velX;
    const travel = phys.travel;

    phys.draggingIdx = null;
    setIsDragging(false);

    if (travel < 6) {
      // Crisp click on top card advances deck
      cycleForward(1);
      return;
    }

    const threshold = thresholdRef.current;
    if (Math.abs(dx) >= threshold || Math.abs(vx) >= 540) {
      const dir: 1 | -1 = (dx !== 0 ? dx : vx) >= 0 ? 1 : -1;
      const state = phys.cards[draggedCard];
      if (state) {
        state.vx = vx * 0.55 + dir * 560;
      }
      cycleForward(dir);
    } else {
      const state = phys.cards[draggedCard];
      if (state) {
        state.vx = vx * 0.35;
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === ' ') {
      e.preventDefault();
      cycleForward(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      cycleBackward();
    }
  };

  const topIdx = order[0] ?? 0;
  const activeItem = safeItems[topIdx] ?? safeItems[0];

  return (
    <div
      ref={stageRef}
      tabIndex={0}
      role="region"
      aria-label="Interactive stacked architectural card deck"
      onKeyDown={handleKeyDown}
      onMouseEnter={() => {
        physicsRef.current.hovering = true;
      }}
      onMouseLeave={() => {
        physicsRef.current.hovering = false;
      }}
      className={`relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] p-4 sm:p-5 select-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#3B82F6] ${className}`}
      style={{ minHeight: '420px' }}
    >
      {/* Top Operate Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[#1E2230] pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[#2A2F40] bg-[#161922]">
            <Layers className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          </span>
          <div className="min-w-0">
            <div className="truncate font-mono text-[11px] font-medium text-[#ECEEF2]">
              {activeItem.code} · {activeItem.title}
            </div>
            <div className="truncate text-[11px] text-[#636875]">{activeItem.subtitle}</div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[#9499A6]">
            {String(topIdx + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* Stacked Card Stage */}
      <div className="relative flex flex-1 items-center justify-center py-6">
        <div
          className="relative h-[244px] w-[min(330px,80%)]"
          style={{
            transform: `translateX(-${Math.min(28, safeOffset * 1.2)}px)`,
          }}
        >
          {safeItems.map((item, idx) => {
            const slot = order.indexOf(idx);
            const isTop = slot === 0;

            return (
              <div
                key={item.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                onPointerDown={(e) => handlePointerDown(e, idx)}
                onPointerMove={handlePointerMove}
                onPointerUp={finishDrag}
                onPointerCancel={finishDrag}
                className={`absolute inset-0 flex flex-col overflow-hidden rounded-xl border bg-[#0F1117] shadow-2xl transition-colors ${
                  isTop
                    ? isDragging
                      ? 'cursor-grabbing'
                      : 'cursor-grab'
                    : 'cursor-default'
                }`}
                style={{
                  borderColor: isTop ? accentColor : '#242A3B',
                  boxShadow: isTop
                    ? `0 20px 44px -14px rgba(0,0,0,0.85), 0 0 0 1px ${accentColor}33`
                    : '0 14px 28px -12px rgba(0,0,0,0.75)',
                  touchAction: 'none',
                  willChange: 'transform, opacity',
                }}
              >
                <div className="relative h-[158px] w-full overflow-hidden border-b border-[#1E2230] bg-[#0B0E17]">
                  {item.imageSrc ? (
                    <img
                      src={item.imageSrc}
                      alt={item.title}
                      className="h-full w-full object-cover"
                      draggable={false}
                    />
                  ) : (
                    <StackPlateSvg
                      variant={item.variant ?? idx}
                      accentColor={accentColor}
                      uid={uid}
                    />
                  )}
                  <span className="absolute top-2.5 left-2.5 rounded border border-[#2A2F40] bg-[#0A0B0E]/85 px-2 py-0.5 font-mono text-[9.5px] tracking-wider text-[#ECEEF2]">
                    {item.code}
                  </span>
                  <span
                    className="absolute top-2.5 right-2.5 rounded border px-2 py-0.5 font-mono text-[9.5px] tracking-wider"
                    style={{
                      borderColor: `${accentColor}66`,
                      backgroundColor: '#0A0B0E',
                      color: accentColor,
                    }}
                  >
                    {item.tag}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between px-3.5 py-2.5">
                  <div>
                    <div className="truncate text-[13px] font-semibold text-[#ECEEF2]">
                      {item.title}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-[#9499A6]">
                      {item.subtitle}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 font-mono text-[10px] text-[#636875]">
                    <span>{item.spec}</span>
                    <span style={{ color: isTop ? accentColor : '#636875' }}>
                      {isTop ? 'DRAG OR CLICK' : 'STACKED'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Controls Strip */}
      <div className="flex items-center justify-between gap-2 border-t border-[#1E2230] pt-3">
        <div className="flex items-center gap-1.5">
          {safeItems.map((item, idx) => {
            const active = idx === topIdx;
            return (
              <span
                key={item.id}
                className="h-1.5 rounded-full transition-all duration-200"
                style={{
                  width: active ? '18px' : '6px',
                  backgroundColor: active ? accentColor : '#2A2F40',
                }}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={cycleBackward}
            aria-label="Pull previous plate from back"
            className="flex h-7 w-7 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => cycleForward(1)}
            aria-label="Cycle top plate to back"
            className="flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] cursor-pointer"
          >
            <RotateCw className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
            <span>Cycle</span>
          </button>
          <button
            type="button"
            onClick={() => cycleForward(1)}
            aria-label="Fling next plate"
            className="flex h-7 w-7 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
};
