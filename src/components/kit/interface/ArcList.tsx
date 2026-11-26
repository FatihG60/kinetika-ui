import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Compass } from 'lucide-react';

export interface ArcListItem {
  /** Unique identifier for the radial item */
  id: string;
  /** Compact monospace subsystem code */
  code: string;
  /** Primary display title */
  title: string;
  /** Concise technical summary */
  subtitle: string;
  /** Telemetry metric shown on the trailing badge */
  metric: string;
  /** Short classification tag */
  tag: string;
}

export interface ArcListProps {
  /** Collection of items arranged along the radial arc */
  items?: ArcListItem[];
  /** Radius of the semicircular layout curve in pixels */
  arcRadius?: number;
  /** Number of items visible along the active radial span */
  visibleSpan?: number;
  /** Accent color for active border, focal reticle, and selected node */
  accentColor?: string;
  /** Callback fired when the active centered item changes */
  onSelect?: (item: ArcListItem, index: number) => void;
  /** Optional outer container className */
  className?: string;
}

export const DEFAULT_ARC_ITEMS: ArcListItem[] = [
  {
    id: 'arc-edge-router',
    code: 'SYS-01',
    title: 'Edge Ingress Router',
    subtitle: 'Anycast L7 TLS termination & geo-steering',
    metric: '1.2ms',
    tag: 'NETWORK',
  },
  {
    id: 'arc-shader-core',
    code: 'SYS-02',
    title: 'GPU Shader Pipeline',
    subtitle: 'Precompiled GLSL fragment compositors',
    metric: '120Hz',
    tag: 'RENDER',
  },
  {
    id: 'arc-spring-bus',
    code: 'SYS-03',
    title: 'Spring Motion Kernel',
    subtitle: 'Sub-stepped Hooke solver with dt clamp',
    metric: '0.4ms',
    tag: 'PHYSICS',
  },
  {
    id: 'arc-vector-idx',
    code: 'SYS-04',
    title: 'HNSW Vector Shard',
    subtitle: 'Quantized cosine similarity index',
    metric: '4.8M',
    tag: 'INDEX',
  },
  {
    id: 'arc-telemetry-bus',
    code: 'SYS-05',
    title: 'Telemetry Aggregator',
    subtitle: 'Zero-copy streaming ring buffer',
    metric: '94k/s',
    tag: 'STREAM',
  },
  {
    id: 'arc-vault-enclave',
    code: 'SYS-06',
    title: 'Hardware Key Enclave',
    subtitle: 'Isolated mTLS attestation store',
    metric: '256b',
    tag: 'AUTH',
  },
  {
    id: 'arc-mesh-sync',
    code: 'SYS-07',
    title: 'Consensus Mesh',
    subtitle: 'Multi-region state replication log',
    metric: '99.9%',
    tag: 'SYNC',
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface ArcGeometry {
  radius: number;
  anchorX: number;
  centerY: number;
  angleStep: number;
  halfSpan: number;
  cardWidth: number;
}

function computeArcGeometry(
  width: number,
  height: number,
  arcRadius: number,
  visibleSpan: number,
): ArcGeometry {
  const safeW = Math.max(280, width);
  const safeH = Math.max(260, height);
  const radius = Math.max(120, arcRadius);
  const halfSpan = Math.max(1, (Math.max(3, visibleSpan) - 1) / 2);

  const maxVerticalTravel = safeH * 0.38;
  const maxSin = Math.min(0.9, maxVerticalTravel / radius);
  const maxAngle = Math.asin(Math.max(0.25, maxSin));
  const angleStep = maxAngle / halfSpan;

  const maxDx = radius * (1 - Math.cos(maxAngle));
  const anchorX = Math.max(maxDx + 24, Math.min(safeW * 0.27, 152));
  const cardWidth = Math.max(180, Math.min(340, safeW - anchorX - 34));

  return {
    radius,
    anchorX,
    centerY: safeH * 0.5,
    angleStep,
    halfSpan,
    cardWidth,
  };
}

export const ArcList: React.FC<ArcListProps> = ({
  items = DEFAULT_ARC_ITEMS,
  arcRadius = 190,
  visibleSpan = 5,
  accentColor = '#3B82F6',
  onSelect,
  className = '',
}) => {
  const safeItems = useMemo(
    () => (items.length > 0 ? items : DEFAULT_ARC_ITEMS),
    [items],
  );

  const initialIndex = Math.min(safeItems.length - 1, Math.floor(safeItems.length / 2));
  const [activeIndex, setActiveIndex] = useState<number>(initialIndex);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 600,
    height: 350,
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const targetIndexRef = useRef<number>(initialIndex);
  const geomRef = useRef<ArcGeometry>(
    computeArcGeometry(600, 350, arcRadius, visibleSpan),
  );

  useEffect(() => {
    setActiveIndex((prev) => Math.max(0, Math.min(safeItems.length - 1, prev)));
  }, [safeItems.length]);

  useEffect(() => {
    targetIndexRef.current = activeIndex;
  }, [activeIndex]);

  const geometry = useMemo(
    () => computeArcGeometry(stageSize.width, stageSize.height, arcRadius, visibleSpan),
    [stageSize.width, stageSize.height, arcRadius, visibleSpan],
  );

  useEffect(() => {
    geomRef.current = geometry;
  }, [geometry]);

  // Measure stage with ResizeObserver
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;

    const updateSize = (w: number, h: number) => {
      const nextW = Math.floor(w);
      const nextH = Math.floor(h);
      if (nextW >= 100 && nextH >= 100) {
        setStageSize((prev) =>
          prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH },
        );
      }
    };

    const rect = el.getBoundingClientRect();
    updateSize(rect.width, rect.height);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        updateSize(entry.contentRect.width, entry.contentRect.height);
      }
    });
    ro.observe(el);

    return () => ro.disconnect();
  }, []);

  const selectIndex = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(safeItems.length - 1, nextIdx));
      setActiveIndex(clamped);
      const item = safeItems[clamped];
      if (item && onSelect) {
        onSelect(item, clamped);
      }
    },
    [onSelect, safeItems],
  );

  // Spring physics positioning loop driving DOM transforms directly
  useEffect(() => {
    let springPos = targetIndexRef.current;
    let springVel = 0;
    let reduced = prefersReducedMotion();
    let rafId = 0;
    let lastTime = performance.now();

    const layoutItems = () => {
      const g = geomRef.current;
      const count = safeItems.length;

      for (let i = 0; i < count; i += 1) {
        const el = itemRefs.current[i];
        if (!el) continue;

        const delta = i - springPos;
        const absDelta = Math.abs(delta);
        const theta = delta * g.angleStep;

        const nodeX = g.anchorX - g.radius * (1 - Math.cos(theta));
        const nodeY = g.centerY + g.radius * Math.sin(theta);

        const visibilityFade = Math.max(0, 1 - Math.max(0, absDelta - g.halfSpan) / 0.85);
        const focusFalloff = Math.exp(-absDelta * absDelta * 0.45);
        const opacity = visibilityFade * (0.3 + 0.7 * focusFalloff);
        const scale = 0.85 + 0.15 * Math.exp(-absDelta * absDelta * 0.65);
        const rotDeg = Math.max(-10, Math.min(10, ((theta * 180) / Math.PI) * 0.13));

        if (!Number.isFinite(nodeX) || !Number.isFinite(nodeY) || !Number.isFinite(opacity)) {
          continue;
        }

        el.style.width = `${Math.round(g.cardWidth)}px`;
        el.style.transform = `translate3d(${nodeX.toFixed(2)}px, ${nodeY.toFixed(2)}px, 0) translateY(-50%) rotate(${rotDeg.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(100 - Math.round(absDelta * 10));
        el.style.pointerEvents = opacity < 0.08 ? 'none' : 'auto';
      }
    };

    layoutItems();

    const tick = (now: number) => {
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (document.hidden) {
        rafId = 0;
        return;
      }

      const target = targetIndexRef.current;

      if (reduced) {
        springPos = target;
        springVel = 0;
      } else {
        const subSteps = 2;
        const subDt = dt / subSteps;
        const stiffness = 185;
        const damping = 21.5;

        for (let s = 0; s < subSteps; s += 1) {
          const accel = stiffness * (target - springPos) - damping * springVel;
          springVel += accel * subDt;
          springPos += springVel * subDt;
        }

        if (!Number.isFinite(springPos) || !Number.isFinite(springVel)) {
          springPos = target;
          springVel = 0;
        }
      }

      layoutItems();
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId || document.hidden) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };

    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onMotionChange = () => {
      reduced = prefersReducedMotion();
      if (reduced) {
        springPos = targetIndexRef.current;
        springVel = 0;
        layoutItems();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    mq?.addEventListener('change', onMotionChange);
    startLoop();

    return () => {
      stopLoop();
      document.removeEventListener('visibilitychange', onVisibility);
      mq?.removeEventListener('change', onMotionChange);
    };
  }, [safeItems, geometry]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectIndex(activeIndex - 1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectIndex(activeIndex + 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      selectIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      selectIndex(safeItems.length - 1);
    }
  };

  const activeItem = safeItems[activeIndex] ?? safeItems[0];
  const circleCx = geometry.anchorX - geometry.radius;
  const circleCy = geometry.centerY;

  // Build tick marks along the mathematical guide arc
  const arcTicks = useMemo(() => {
    const ticks: { x1: number; y1: number; x2: number; y2: number; major: boolean }[] = [];
    const maxAngle = geometry.angleStep * geometry.halfSpan * 1.15;
    const steps = 16;
    for (let i = -steps; i <= steps; i += 1) {
      const a = (i / steps) * maxAngle;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const major = i % 4 === 0;
      const rInner = geometry.radius - (major ? 8 : 4);
      const rOuter = geometry.radius + (major ? 4 : 1);
      ticks.push({
        x1: circleCx + cosA * rInner,
        y1: circleCy + sinA * rInner,
        x2: circleCx + cosA * rOuter,
        y2: circleCy + sinA * rOuter,
        major,
      });
    }
    return ticks;
  }, [circleCx, circleCy, geometry.angleStep, geometry.halfSpan, geometry.radius]);

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Radial arc selector. Use ArrowUp and ArrowDown keys to navigate."
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] select-none ${className}`}
    >
      {/* Header Toolbar */}
      <div className="flex h-11 items-center justify-between border-b border-[#1E2230] bg-[#0C0E14] px-4">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[#ECEEF2]">
            RADIAL ARC SELECTOR
          </span>
          <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
            {String(activeIndex + 1).padStart(2, '0')} / {String(safeItems.length).padStart(2, '0')}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => selectIndex(activeIndex - 1)}
            disabled={activeIndex <= 0}
            aria-label="Previous item"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
          >
            <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span className="hidden sm:inline">Prev</span>
          </button>
          <button
            type="button"
            onClick={() => selectIndex(activeIndex + 1)}
            disabled={activeIndex >= safeItems.length - 1}
            aria-label="Next item"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Radial Arc Stage */}
      <div
        ref={stageRef}
        className="relative h-[340px] sm:h-[360px] w-full overflow-hidden bg-[#0A0B0E]"
      >
        {/* Mathematical Guide Arc & Focal Reticle */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="arc-focal-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.22" />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle circular guide rail */}
          <circle
            cx={circleCx}
            cy={circleCy}
            r={geometry.radius}
            fill="none"
            stroke="#1E2230"
            strokeWidth="1.25"
            strokeDasharray="4 5"
          />

          {/* Calibrated radial ticks along arc */}
          {arcTicks.map((t, idx) => (
            <line
              key={idx}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.major ? '#2A2F40' : '#1E2230'}
              strokeWidth={t.major ? '1.2' : '1'}
            />
          ))}

          {/* Active center focal halo */}
          <circle cx={geometry.anchorX} cy={geometry.centerY} r={22} fill="url(#arc-focal-glow)" />
          <circle
            cx={geometry.anchorX}
            cy={geometry.centerY}
            r={8}
            fill="none"
            stroke={accentColor}
            strokeOpacity="0.55"
            strokeWidth="1"
          />
          <line
            x1={0}
            y1={geometry.centerY}
            x2={geometry.anchorX - 14}
            y2={geometry.centerY}
            stroke={accentColor}
            strokeOpacity="0.25"
            strokeWidth="1"
            strokeDasharray="2 3"
          />
        </svg>

        {/* Spring-Gliding Arc Items */}
        <div role="listbox" aria-label="Arc subsystems" className="relative h-full w-full">
          {safeItems.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                type="button"
                role="option"
                aria-selected={isActive}
                onClick={() => selectIndex(idx)}
                style={{
                  transformOrigin: '0% 50%',
                  left: 0,
                  top: 0,
                }}
                className="group absolute flex items-center gap-3 text-left outline-none cursor-pointer"
              >
                {/* Node dot centered mathematically on the arc rail */}
                <span
                  aria-hidden="true"
                  className="relative -ml-1.5 flex h-3 w-3 shrink-0 items-center justify-center rounded-full border transition-colors"
                  style={{
                    borderColor: isActive ? accentColor : '#2A2F40',
                    backgroundColor: isActive ? accentColor : '#0F1117',
                    boxShadow: isActive ? `0 0 12px ${accentColor}88` : 'none',
                  }}
                >
                  {isActive && <span className="h-1 w-1 rounded-full bg-[#ECEEF2]" />}
                </span>

                {/* Radial Card Pill */}
                <div
                  className={`flex min-w-0 flex-1 items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 transition-colors ${
                    isActive
                      ? 'bg-[#161922] shadow-[0_12px_30px_rgba(0,0,0,0.45)]'
                      : 'border-[#1E2230] bg-[#0F1117]/95 group-hover:border-[#2A2F40]'
                  }`}
                  style={
                    isActive
                      ? {
                          borderColor: accentColor,
                        }
                      : undefined
                  }
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="font-mono text-[10px] font-medium"
                        style={{ color: isActive ? accentColor : '#636875' }}
                      >
                        {item.code}
                      </span>
                      <span className="truncate text-[13px] font-semibold text-[#ECEEF2]">
                        {item.title}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-[#9499A6]">
                      {item.subtitle}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <div
                      className="font-mono text-[12px] font-semibold tabular-nums"
                      style={{ color: isActive ? accentColor : '#ECEEF2' }}
                    >
                      {item.metric}
                    </div>
                    <div className="font-mono text-[9px] tracking-wider text-[#636875]">
                      {item.tag}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0C0E14] px-4 py-2 font-mono text-[10.5px] text-[#636875]">
        <span className="truncate text-[#9499A6]">
          <strong className="text-[#ECEEF2]">{activeItem.code}</strong> · {activeItem.title}
        </span>
        <span>CLICK ITEM OR ARROW UP / DOWN</span>
      </div>
    </div>
  );
};
