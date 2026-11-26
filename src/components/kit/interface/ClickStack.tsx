import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Layers,
  ShieldCheck,
  Terminal,
} from 'lucide-react';

export interface ClickStackItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  metric: string;
  unit: string;
  tag: string;
  icon: 'layers' | 'cpu' | 'shield' | 'activity' | 'terminal';
}

export interface ClickStackProps {
  /** Card items managed in the tactile deck */
  items?: ClickStackItem[];
  /** Vertical offset per stacked card layer in pixels */
  offsetY?: number;
  /** Scale step reduction per deeper deck slot */
  scaleStep?: number;
  /** Alternating angular spread in degrees for stacked cards */
  rotationSpread?: number;
  /** Accent color for active border, slot dots, and diagram highlights */
  accentColor?: string;
  /** Optional outer container className */
  className?: string;
}

export const DEFAULT_CLICK_STACK_ITEMS: ClickStackItem[] = [
  {
    id: 'stack-01',
    code: 'LAYER // 01',
    title: 'Vector Compositor',
    subtitle: 'Sub-pixel rasterization with deterministic frame pacing',
    metric: '120',
    unit: 'FPS',
    tag: 'RENDER',
    icon: 'layers',
  },
  {
    id: 'stack-02',
    code: 'LAYER // 02',
    title: 'Spring Integrator',
    subtitle: 'Critically damped Hooke solver clamped to 50ms steps',
    metric: '0.35',
    unit: 'MS',
    tag: 'PHYSICS',
    icon: 'activity',
  },
  {
    id: 'stack-03',
    code: 'LAYER // 03',
    title: 'Compute Kernel',
    subtitle: 'Isolated worker pipeline for parallel signal transforms',
    metric: '64',
    unit: 'THREADS',
    tag: 'COMPUTE',
    icon: 'cpu',
  },
  {
    id: 'stack-04',
    code: 'LAYER // 04',
    title: 'Attestation Vault',
    subtitle: 'Zero-trust hardware enclave for signed payload bundles',
    metric: '256',
    unit: 'BIT',
    tag: 'SECURITY',
    icon: 'shield',
  },
  {
    id: 'stack-05',
    code: 'LAYER // 05',
    title: 'Edge Telemetry',
    subtitle: 'Streaming ring buffer with instant rollback snapshots',
    metric: '99.9',
    unit: 'SYNC',
    tag: 'SHELL',
    icon: 'terminal',
  },
];

interface CardPhysics {
  x: number;
  y: number;
  vx: number;
  vy: number;
  scale: number;
  vScale: number;
  rot: number;
  vRot: number;
  opacity: number;
  zIndex: number;
  tossTimer: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function renderCardIcon(icon: ClickStackItem['icon'], color: string) {
  const props = { className: 'h-4 w-4', style: { color }, strokeWidth: 1.5 };
  switch (icon) {
    case 'layers':
      return <Layers {...props} />;
    case 'cpu':
      return <Cpu {...props} />;
    case 'shield':
      return <ShieldCheck {...props} />;
    case 'activity':
      return <Activity {...props} />;
    case 'terminal':
      return <Terminal {...props} />;
  }
}

function computeSlotRotation(slot: number, rotationSpread: number): number {
  if (slot === 0 || rotationSpread === 0) return 0;
  const sign = slot % 2 === 1 ? 1 : -1;
  return sign * rotationSpread * (0.65 + (slot - 1) * 0.22);
}

export const ClickStack: React.FC<ClickStackProps> = ({
  items = DEFAULT_CLICK_STACK_ITEMS,
  offsetY = 12,
  scaleStep = 0.05,
  rotationSpread = 3,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeItems = useMemo(
    () => (items.length > 0 ? items : DEFAULT_CLICK_STACK_ITEMS),
    [items],
  );
  const count = safeItems.length;

  const [order, setOrder] = useState<number[]>(() => safeItems.map((_, idx) => idx));

  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const orderRef = useRef<number[]>(safeItems.map((_, idx) => idx));
  const physicsRef = useRef<CardPhysics[]>([]);
  const offsetYRef = useRef<number>(offsetY);
  const scaleStepRef = useRef<number>(scaleStep);
  const rotationSpreadRef = useRef<number>(rotationSpread);

  useEffect(() => {
    offsetYRef.current = offsetY;
    scaleStepRef.current = scaleStep;
    rotationSpreadRef.current = rotationSpread;
  }, [offsetY, scaleStep, rotationSpread]);

  // Reset order and physics cleanly if item count changes
  useEffect(() => {
    const nextOrder = safeItems.map((_, idx) => idx);
    orderRef.current = nextOrder;
    setOrder(nextOrder);
    physicsRef.current = nextOrder.map((_, slot) => ({
      x: 0,
      y: slot * offsetYRef.current,
      vx: 0,
      vy: 0,
      scale: Math.max(0.65, 1 - slot * scaleStepRef.current),
      vScale: 0,
      rot: computeSlotRotation(slot, rotationSpreadRef.current),
      vRot: 0,
      opacity: Math.max(0.25, 1 - slot * 0.16),
      zIndex: count - slot,
      tossTimer: 0,
    }));
  }, [safeItems, count]);

  const cycleDeck = useCallback(
    (direction: 1 | -1) => {
      if (count <= 1) return;
      const curOrder = orderRef.current;
      const reduced = prefersReducedMotion();

      const nextOrder =
        direction === 1
          ? [...curOrder.slice(1), curOrder[0]]
          : [curOrder[count - 1], ...curOrder.slice(0, count - 1)];

      orderRef.current = nextOrder;
      setOrder(nextOrder);

      const states = physicsRef.current;
      if (states.length !== count) return;

      if (reduced) {
        nextOrder.forEach((cardIdx, slot) => {
          const st = states[cardIdx];
          if (!st) return;
          st.x = 0;
          st.y = slot * offsetYRef.current;
          st.scale = Math.max(0.65, 1 - slot * scaleStepRef.current);
          st.rot = computeSlotRotation(slot, rotationSpreadRef.current);
          st.opacity = Math.max(0.25, 1 - slot * 0.16);
          st.zIndex = count - slot;
          st.tossTimer = 0;
        });
        return;
      }

      if (direction === 1) {
        const tossedIdx = curOrder[0];
        const st = states[tossedIdx];
        if (st) {
          st.vx = 1040;
          st.vy = -240;
          st.vRot = 72;
          st.tossTimer = 0.17;
          st.zIndex = count + 6;
        }
      } else {
        const pulledIdx = curOrder[count - 1];
        const st = states[pulledIdx];
        if (st) {
          st.vx = -960;
          st.vy = -190;
          st.vRot = -58;
          st.tossTimer = 0.14;
          st.zIndex = 0;
        }
      }
    },
    [count],
  );

  useEffect(() => {
    if (physicsRef.current.length !== count) {
      physicsRef.current = Array.from({ length: count }, (_, slot) => ({
        x: 0,
        y: slot * offsetYRef.current,
        vx: 0,
        vy: 0,
        scale: Math.max(0.65, 1 - slot * scaleStepRef.current),
        vScale: 0,
        rot: computeSlotRotation(slot, rotationSpreadRef.current),
        vRot: 0,
        opacity: Math.max(0.25, 1 - slot * 0.16),
        zIndex: count - slot,
        tossTimer: 0,
      }));
    }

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

      const curOrder = orderRef.current;
      const states = physicsRef.current;
      const stepScale = Number.isFinite(dt) && dt > 0 ? Math.min(2, dt * 60) : 1;
      const stiffness = 0.17 * stepScale;
      const damping = Math.pow(0.75, stepScale);

      for (let slot = 0; slot < curOrder.length; slot++) {
        const cardIdx = curOrder[slot];
        const st = states[cardIdx];
        const el = cardRefs.current[cardIdx];
        if (!st || !el) continue;

        const targetY = slot * offsetYRef.current;
        const targetScale = Math.max(0.65, 1 - slot * scaleStepRef.current);
        const targetRot = computeSlotRotation(slot, rotationSpreadRef.current);
        const targetOpacity = Math.max(0.24, 1 - slot * 0.16);

        if (reduced) {
          st.x = 0;
          st.y = targetY;
          st.scale = targetScale;
          st.rot = targetRot;
          st.opacity = targetOpacity;
          st.zIndex = count - slot;
          st.tossTimer = 0;
        } else {
          let targetX = 0;
          let slotTargetY = targetY;
          let slotTargetRot = targetRot;

          if (st.tossTimer > 0) {
            st.tossTimer = Math.max(0, st.tossTimer - dt);
            const isFrontLanding = slot === 0;
            targetX = isFrontLanding ? -135 : 155;
            slotTargetY = targetY - 18;
            slotTargetRot = isFrontLanding ? -8 : 10;
            if (st.tossTimer === 0) {
              st.zIndex = count - slot;
            }
          } else {
            st.zIndex = count - slot;
          }

          st.vx = (st.vx + (targetX - st.x) * stiffness) * damping;
          st.vy = (st.vy + (slotTargetY - st.y) * stiffness) * damping;
          st.vScale = (st.vScale + (targetScale - st.scale) * stiffness) * damping;
          st.vRot = (st.vRot + (slotTargetRot - st.rot) * stiffness) * damping;

          st.x += st.vx * stepScale;
          st.y += st.vy * stepScale;
          st.scale += st.vScale * stepScale;
          st.rot += st.vRot * stepScale;
          st.opacity += (targetOpacity - st.opacity) * Math.min(1, 0.2 * stepScale);
        }

        el.style.transform = `translate3d(${st.x.toFixed(2)}px, ${st.y.toFixed(2)}px, 0) scale(${st.scale.toFixed(4)}) rotate(${st.rot.toFixed(2)}deg)`;
        el.style.opacity = st.opacity.toFixed(3);
        el.style.zIndex = String(st.zIndex);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      mql?.removeEventListener('change', onMotionChange);
    };
  }, [count]);

  const frontIndex = order[0] ?? 0;
  const deckStageHeight = 232 + Math.max(0, count - 1) * Math.min(24, Math.max(4, offsetY));

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      cycleDeck(1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      cycleDeck(-1);
    }
  };

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Interactive tactile card stack"
      onKeyDown={handleKeyDown}
      className={`flex w-full max-w-[440px] flex-col items-center outline-none select-none ${className}`}
    >
      {/* Stacked Deck Stage */}
      <div
        className="relative flex w-full items-start justify-center pt-3"
        style={{ height: `${deckStageHeight}px` }}
      >
        {safeItems.map((item, idx) => {
          const isFront = idx === frontIndex;
          return (
            <div
              key={item.id}
              ref={(node) => {
                cardRefs.current[idx] = node;
              }}
              onClick={() => cycleDeck(1)}
              className="absolute top-2 flex h-[206px] w-full max-w-[336px] flex-col justify-between rounded-xl border p-4 shadow-[0_18px_40px_rgba(0,0,0,0.55)] cursor-pointer will-change-transform"
              style={{
                backgroundColor: isFront ? '#12151F' : '#0F1117',
                borderColor: isFront ? `${accentColor}88` : '#1E2230',
                boxShadow: isFront
                  ? `0 22px 46px rgba(0, 0, 0, 0.65), 0 0 0 1px ${accentColor}22`
                  : '0 14px 32px rgba(0, 0, 0, 0.5)',
              }}
            >
              {/* Top Row */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
                    style={{
                      borderColor: isFront ? `${accentColor}66` : '#2A2F40',
                    }}
                  >
                    {renderCardIcon(item.icon, isFront ? accentColor : '#9499A6')}
                  </span>
                  <span className="font-mono text-[10.5px] tracking-wider text-[#9499A6]">
                    {item.code}
                  </span>
                </div>

                <span
                  className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[9.5px] tracking-wider"
                  style={{ color: isFront ? accentColor : '#636875' }}
                >
                  {item.tag}
                </span>
              </div>

              {/* Body */}
              <div className="my-auto">
                <h3 className="text-[15px] font-semibold tracking-tight text-[#ECEEF2]">
                  {item.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-[#9499A6]">
                  {item.subtitle}
                </p>
              </div>

              {/* Footer Telemetry */}
              <div className="flex items-center justify-between border-t border-[#1E2230] pt-2.5">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono text-[16px] font-semibold tabular-nums text-[#ECEEF2]">
                    {item.metric}
                  </span>
                  <span className="font-mono text-[10px] text-[#636875]">{item.unit}</span>
                </div>
                <span className="font-mono text-[10px] text-[#636875]">
                  {isFront ? 'CLICK TO CYCLE' : 'STACKED'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Controls & Deck Counter */}
      <div className="mt-2 flex items-center gap-3 rounded-lg border border-[#1E2230] bg-[#0F1117] px-3 py-1.5">
        <button
          type="button"
          onClick={() => cycleDeck(-1)}
          aria-label="Previous card"
          className="flex h-7 w-7 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>

        <div className="flex items-center gap-1.5 px-1">
          {safeItems.map((item, idx) => {
            const active = idx === frontIndex;
            return (
              <span
                key={`dot-${item.id}`}
                className="h-1.5 rounded-full transition-all duration-200"
                style={{
                  width: active ? '16px' : '6px',
                  backgroundColor: active ? accentColor : '#2A2F40',
                }}
              />
            );
          })}
        </div>

        <span className="font-mono text-[11px] tabular-nums text-[#ECEEF2]">
          {String(frontIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
        </span>

        <button
          type="button"
          onClick={() => cycleDeck(1)}
          aria-label="Next card"
          className="flex h-7 w-7 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
        >
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
};
