import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Cpu,
  Layers,
  Search,
  Settings,
  Terminal,
} from 'lucide-react';

export interface CommandDockItem {
  id: string;
  label: string;
  shortcut: string;
  command: string;
  icon: 'search' | 'terminal' | 'layers' | 'cpu' | 'activity' | 'settings';
}

export interface CommandDockProps {
  /** Action items displayed in the spring magnification dock */
  items?: CommandDockItem[];
  /** Resting square tile size in pixels */
  baseSize?: number;
  /** Peak scale factor reached directly under the pointer */
  magnification?: number;
  /** Horizontal Gaussian proximity influence radius in pixels */
  influenceRadius?: number;
  /** Accent highlight color for active dot, hover borders, and command echo */
  accentColor?: string;
  /** Callback invoked when a dock command tile is clicked */
  onSelect?: (item: CommandDockItem) => void;
  /** Optional outer container className */
  className?: string;
}

export const DEFAULT_COMMAND_DOCK_ITEMS: CommandDockItem[] = [
  {
    id: 'dock-search',
    label: 'Command Palette',
    shortcut: 'Cmd+K',
    command: 'palette.open',
    icon: 'search',
  },
  {
    id: 'dock-terminal',
    label: 'Edge Shell',
    shortcut: 'Cmd+J',
    command: 'shell.attach --tty0',
    icon: 'terminal',
  },
  {
    id: 'dock-layers',
    label: 'Scene Graph',
    shortcut: 'Cmd+L',
    command: 'compositor.inspect',
    icon: 'layers',
  },
  {
    id: 'dock-cpu',
    label: 'Kernel Profiler',
    shortcut: 'Cmd+P',
    command: 'kernel.trace --60hz',
    icon: 'cpu',
  },
  {
    id: 'dock-activity',
    label: 'Live Telemetry',
    shortcut: 'Cmd+T',
    command: 'telemetry.stream',
    icon: 'activity',
  },
  {
    id: 'dock-settings',
    label: 'Runtime Config',
    shortcut: 'Cmd+,',
    command: 'runtime.preferences',
    icon: 'settings',
  },
];

interface TilePhysics {
  size: number;
  vel: number;
  bounce: number;
  vBounce: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function renderDockIcon(icon: CommandDockItem['icon'], active: boolean, accentColor: string) {
  const props = {
    className: 'h-1/2 w-1/2 transition-colors duration-150',
    style: { color: active ? accentColor : '#ECEEF2' },
    strokeWidth: 1.5,
  };
  switch (icon) {
    case 'search':
      return <Search {...props} />;
    case 'terminal':
      return <Terminal {...props} />;
    case 'layers':
      return <Layers {...props} />;
    case 'cpu':
      return <Cpu {...props} />;
    case 'activity':
      return <Activity {...props} />;
    case 'settings':
      return <Settings {...props} />;
  }
}

export const CommandDock: React.FC<CommandDockProps> = ({
  items = DEFAULT_COMMAND_DOCK_ITEMS,
  baseSize = 44,
  magnification = 1.6,
  influenceRadius = 140,
  accentColor = '#3B82F6',
  onSelect,
  className = '',
}) => {
  const safeItems = useMemo(
    () => (items.length > 0 ? items : DEFAULT_COMMAND_DOCK_ITEMS),
    [items],
  );
  const count = safeItems.length;

  const [activeId, setActiveId] = useState<string>(safeItems[1]?.id ?? safeItems[0].id);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(600);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const tileRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pointerRelXRef = useRef<number | null>(null);
  const physicsRef = useRef<TilePhysics[]>([]);

  // Fit cleanly inside narrow viewports (e.g. mobile 390px) without overflow
  const effectiveBaseSize = useMemo(() => {
    const gap = 8;
    const maxAvail = Math.max(220, containerWidth - 28);
    const needed = count * baseSize + Math.max(0, count - 1) * gap;
    if (needed <= maxAvail) return baseSize;
    return Math.max(30, Math.floor((maxAvail - Math.max(0, count - 1) * gap) / count));
  }, [baseSize, containerWidth, count]);

  const baseSizeRef = useRef<number>(effectiveBaseSize);
  const magRef = useRef<number>(magnification);
  const radiusRef = useRef<number>(influenceRadius);

  useEffect(() => {
    baseSizeRef.current = effectiveBaseSize;
    magRef.current = magnification;
    radiusRef.current = influenceRadius;
  }, [effectiveBaseSize, magnification, influenceRadius]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;

    const updateWidth = (w: number) => {
      if (w > 0) setContainerWidth(Math.round(w));
    };

    const rect = el.getBoundingClientRect();
    if (rect.width > 0) updateWidth(rect.width);

    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box && box.width > 0) updateWidth(box.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    physicsRef.current = Array.from({ length: count }, () => ({
      size: baseSizeRef.current,
      vel: 0,
      bounce: 0,
      vBounce: 0,
    }));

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

      const restSize = baseSizeRef.current;
      const peakMag = Math.max(1, magRef.current);
      const radius = Math.max(40, radiusRef.current);
      const sigma = Math.max(24, radius * 0.42);
      const gap = 8;
      const relX = pointerRelXRef.current;

      const stepScale = Number.isFinite(dt) && dt > 0 ? Math.min(2, dt * 60) : 1;
      const stiffness = 0.22 * stepScale;
      const damping = Math.pow(0.72, stepScale);

      for (let i = 0; i < count; i++) {
        const st = physicsRef.current[i];
        const btn = tileRefs.current[i];
        if (!st || !btn) continue;

        let targetSize = restSize;
        if (!reduced && relX !== null) {
          const restCenterOffset = (i - (count - 1) / 2) * (restSize + gap);
          const dist = Math.abs(relX - restCenterOffset);
          if (dist <= radius * 1.6) {
            const gauss = Math.exp(-(dist * dist) / (2 * sigma * sigma));
            targetSize = restSize * (1 + (peakMag - 1) * gauss);
          }
        }

        if (reduced) {
          st.size = restSize;
          st.vel = 0;
          st.bounce = 0;
          st.vBounce = 0;
        } else {
          st.vel = (st.vel + (targetSize - st.size) * stiffness) * damping;
          st.size += st.vel * stepScale;

          st.vBounce = (st.vBounce + (0 - st.bounce) * (0.2 * stepScale)) * Math.pow(0.76, stepScale);
          st.bounce += st.vBounce * stepScale;
        }

        const lift = Math.max(0, (st.size - restSize) * 0.45) + st.bounce;
        btn.style.width = `${st.size.toFixed(2)}px`;
        btn.style.height = `${st.size.toFixed(2)}px`;
        btn.style.transform = `translate3d(0, ${(-lift).toFixed(2)}px, 0)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      mql?.removeEventListener('change', onMotionChange);
    };
  }, [count]);

  const handleDockPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const dock = dockRef.current;
    if (!dock) return;
    const rect = dock.getBoundingClientRect();
    if (rect.width <= 0) return;

    const relX = e.clientX - (rect.left + rect.width * 0.5);
    pointerRelXRef.current = relX;

    // Identify nearest tile for crisp floating tooltip
    const restSize = baseSizeRef.current;
    const gap = 8;
    let nearestIdx = 0;
    let nearestDist = Infinity;
    for (let i = 0; i < count; i++) {
      const center = (i - (count - 1) / 2) * (restSize + gap);
      const d = Math.abs(relX - center);
      if (d < nearestDist) {
        nearestDist = d;
        nearestIdx = i;
      }
    }
    if (nearestDist <= restSize * 0.9) {
      setHoveredIdx((prev) => (prev === nearestIdx ? prev : nearestIdx));
    } else {
      setHoveredIdx(null);
    }
  };

  const handleDockPointerLeave = () => {
    pointerRelXRef.current = null;
    setHoveredIdx(null);
  };

  const handleTileClick = (item: CommandDockItem, idx: number) => {
    setActiveId(item.id);
    const st = physicsRef.current[idx];
    if (st && !prefersReducedMotion()) {
      st.vBounce = 4.6;
    }
    onSelect?.(item);
  };

  const activeItem = safeItems.find((item) => item.id === activeId) ?? safeItems[0];
  const peakHeight = Math.round(effectiveBaseSize * Math.max(1, magnification));

  return (
    <div
      ref={stageRef}
      className={`flex w-full max-w-[580px] flex-col items-center justify-center gap-6 py-4 select-none ${className}`}
    >
      {/* Active Command Telemetry Pill */}
      <div className="flex items-center gap-2 rounded-full border border-[#1E2230] bg-[#0F1117] px-3.5 py-1.5 font-mono text-[11px] text-[#9499A6]">
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
        <span className="text-[#ECEEF2]">{activeItem.label}</span>
        <span className="text-[#636875]">//</span>
        <span style={{ color: accentColor }}>{activeItem.command}</span>
      </div>

      {/* Magnification Dock Stage */}
      <div
        className="flex w-full items-end justify-center"
        style={{ minHeight: `${peakHeight + 44}px` }}
      >
        <div
          ref={dockRef}
          onPointerMove={handleDockPointerMove}
          onPointerLeave={handleDockPointerLeave}
          className="relative flex items-end justify-center gap-2 rounded-2xl border border-[#2A2F40] bg-[#0F1117]/95 px-3 py-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.68)]"
          style={{
            boxShadow:
              '0 20px 50px rgba(0, 0, 0, 0.68), inset 0 1px 0 rgba(236, 238, 242, 0.08)',
          }}
        >
          {safeItems.map((item, idx) => {
            const active = item.id === activeId;
            const hovered = hoveredIdx === idx;
            return (
              <div key={item.id} className="relative flex flex-col items-center">
                {/* Floating Tooltip */}
                {hovered && (
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute -top-11 z-30 flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 whitespace-nowrap shadow-xl"
                  >
                    <span className="text-[11px] font-medium text-[#ECEEF2]">{item.label}</span>
                    <span className="rounded border border-[#2A2F40] bg-[#0A0B0E] px-1 py-0.5 font-mono text-[9px] text-[#9499A6]">
                      {item.shortcut}
                    </span>
                  </div>
                )}

                <button
                  ref={(node) => {
                    tileRefs.current[idx] = node;
                  }}
                  type="button"
                  aria-label={item.label}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                  onClick={() => handleTileClick(item, idx)}
                  style={{
                    width: `${effectiveBaseSize}px`,
                    height: `${effectiveBaseSize}px`,
                    borderColor: hovered || active ? `${accentColor}88` : '#2A2F40',
                    backgroundColor: active ? '#181C28' : '#161922',
                    boxShadow: active
                      ? `0 8px 22px rgba(0, 0, 0, 0.45), inset 0 0 0 1px ${accentColor}33`
                      : 'inset 0 1px 0 rgba(236, 238, 242, 0.06)',
                  }}
                  className="relative flex shrink-0 items-center justify-center rounded-xl border transition-colors duration-150 cursor-pointer will-change-transform focus-visible:outline-none"
                >
                  {renderDockIcon(item.icon, active || hovered, accentColor)}
                </button>

                {/* Active Dot Indicator */}
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-1 w-1 rounded-full transition-opacity duration-150"
                  style={{
                    backgroundColor: accentColor,
                    opacity: active ? 1 : 0,
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
