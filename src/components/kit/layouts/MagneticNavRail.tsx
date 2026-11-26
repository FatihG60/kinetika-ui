import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Layers,
  LayoutGrid,
  Settings,
  ShieldCheck,
  Terminal,
} from 'lucide-react';

export interface NavRailItem {
  id: string;
  label: string;
  badge?: string;
  path: string;
  description: string;
  icon: 'grid' | 'activity' | 'terminal' | 'layers' | 'git' | 'shield' | 'settings';
}

export interface MagneticNavRailProps {
  /** Collapse the navigation rail into icon-only compact width */
  collapsed?: boolean;
  /** Hooke spring stiffness for the active indicator pill (160 to 400) */
  springStiffness?: number;
  /** Maximum pointer magnetic hover offset in pixels (0 to 10) */
  magneticPull?: number;
  /** Display badge counters beside rail entries */
  showBadges?: boolean;
  /** Primary accent color for active pill border, glow, and active icon */
  accentColor?: string;
  /** Optional custom navigation entries */
  items?: NavRailItem[];
  /** Optional callback fired when active route changes */
  onNavigate?: (itemId: string) => void;
  /** Optional outer container className */
  className?: string;
}

const DEFAULT_NAV_ITEMS: NavRailItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    badge: '12',
    path: '/studio/overview',
    description: 'Cluster topology, replica distribution, and health budgets.',
    icon: 'grid',
  },
  {
    id: 'telemetry',
    label: 'Telemetry',
    badge: 'LIVE',
    path: '/studio/telemetry',
    description: 'Real-time frame timings, P99 ingress curves, and span heatmaps.',
    icon: 'activity',
  },
  {
    id: 'console',
    label: 'Console',
    path: '/studio/console',
    description: 'Interactive runtime shell and streaming kernel diagnostics.',
    icon: 'terminal',
  },
  {
    id: 'layers',
    label: 'Compositor',
    badge: '4',
    path: '/studio/compositor',
    description: 'Active GPU render targets and offscreen canvas surfaces.',
    icon: 'layers',
  },
  {
    id: 'releases',
    label: 'Releases',
    badge: '2',
    path: '/studio/releases',
    description: 'Canary rollout channels and deterministic artifact checksums.',
    icon: 'git',
  },
  {
    id: 'security',
    label: 'Enclave',
    path: '/studio/enclave',
    description: 'Hardware key attestation, RBAC policies, and audit trails.',
    icon: 'shield',
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/studio/settings',
    description: 'Workspace defaults, theme tokens, and motion tolerances.',
    icon: 'settings',
  },
];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return `rgba(59, 130, 246, ${alpha})`;
}

function getReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function renderNavIcon(icon: NavRailItem['icon'], active: boolean, accentColor: string) {
  const props = {
    className: 'h-4 w-4 shrink-0 transition-colors duration-150',
    style: { color: active ? accentColor : '#9499A6' },
    strokeWidth: 1.6,
  };
  switch (icon) {
    case 'grid':
      return <LayoutGrid {...props} />;
    case 'activity':
      return <Activity {...props} />;
    case 'terminal':
      return <Terminal {...props} />;
    case 'layers':
      return <Layers {...props} />;
    case 'git':
      return <GitBranch {...props} />;
    case 'shield':
      return <ShieldCheck {...props} />;
    case 'settings':
      return <Settings {...props} />;
  }
}

export const MagneticNavRail: React.FC<MagneticNavRailProps> = ({
  collapsed = false,
  springStiffness = 280,
  magneticPull = 4,
  showBadges = true,
  accentColor = '#3B82F6',
  items = DEFAULT_NAV_ITEMS,
  onNavigate,
  className = '',
}) => {
  const safeItems = items.length > 0 ? items : DEFAULT_NAV_ITEMS;
  const safeStiffness = Math.max(160, Math.min(400, Number.isFinite(springStiffness) ? springStiffness : 280));
  const safePull = Math.max(0, Math.min(10, Number.isFinite(magneticPull) ? magneticPull : 4));

  const [isCollapsed, setIsCollapsed] = useState<boolean>(collapsed);
  const [activeId, setActiveId] = useState<string>(safeItems[0].id);
  const [reducedMotion, setReducedMotion] = useState<boolean>(getReducedMotion);
  const [hoverOffsets, setHoverOffsets] = useState<Record<string, { x: number; y: number }>>({});

  const listRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const pillRef = useRef<HTMLDivElement | null>(null);

  const springRef = useRef<{ y: number; vy: number; ty: number; h: number; vh: number; th: number }>({
    y: 0,
    vy: 0,
    ty: 0,
    h: 36,
    vh: 0,
    th: 36,
  });
  const stiffnessRef = useRef<number>(safeStiffness);
  const rafIdRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const hasMeasuredRef = useRef<boolean>(false);

  stiffnessRef.current = safeStiffness;

  useEffect(() => {
    setIsCollapsed(collapsed);
  }, [collapsed]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const applyPillDom = useCallback(() => {
    const pill = pillRef.current;
    if (!pill) return;
    const s = springRef.current;
    pill.style.transform = `translate3d(0, ${s.y.toFixed(2)}px, 0)`;
    pill.style.height = `${s.h.toFixed(2)}px`;
  }, []);

  const syncTargetFromDom = useCallback(() => {
    const btn = buttonRefs.current[activeId];
    if (!btn) return;
    const ty = btn.offsetTop;
    const th = btn.offsetHeight;
    const s = springRef.current;
    s.ty = ty;
    s.th = th;
    if (!hasMeasuredRef.current || reducedMotion) {
      s.y = ty;
      s.h = th;
      s.vy = 0;
      s.vh = 0;
      hasMeasuredRef.current = true;
      applyPillDom();
    }
  }, [activeId, applyPillDom, reducedMotion]);

  useEffect(() => {
    syncTargetFromDom();
  }, [syncTargetFromDom, isCollapsed, showBadges]);

  useEffect(() => {
    const listEl = listRef.current;
    if (!listEl || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => syncTargetFromDom());
    ro.observe(listEl);
    return () => ro.disconnect();
  }, [syncTargetFromDom]);

  useEffect(() => {
    if (reducedMotion) {
      syncTargetFromDom();
      return;
    }

    lastTimeRef.current = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = now;

      const k = stiffnessRef.current;
      const d = 2 * Math.sqrt(k) * 0.92;
      const s = springRef.current;

      const ay = (s.ty - s.y) * k - s.vy * d;
      s.vy += ay * dt;
      s.y += s.vy * dt;

      const ah = (s.th - s.h) * k - s.vh * d;
      s.vh += ah * dt;
      s.h += s.vh * dt;

      applyPillDom();
      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafIdRef.current) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
    };
  }, [applyPillDom, reducedMotion, syncTargetFromDom]);

  const handleSelectItem = (id: string) => {
    setActiveId(id);
    onNavigate?.(id);
  };

  const handlePointerMoveItem = (id: string, e: React.PointerEvent<HTMLButtonElement>) => {
    if (reducedMotion || safePull <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setHoverOffsets((prev) => ({
      ...prev,
      [id]: { x: nx * safePull, y: ny * (safePull * 0.5) },
    }));
  };

  const handlePointerLeaveItem = (id: string) => {
    setHoverOffsets((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const activeItem = safeItems.find((item) => item.id === activeId) ?? safeItems[0];

  return (
    <div
      className={`flex min-h-[380px] w-full max-w-[660px] overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Collapsible Magnetic Rail */}
      <nav
        aria-label="Studio navigation rail"
        style={{ width: isCollapsed ? '64px' : '216px' }}
        className="flex shrink-0 flex-col justify-between border-r border-[#1E2230] bg-[#0C0E14] transition-[width] duration-200 ease-out select-none"
      >
        <div className="p-2.5">
          {/* Brand + Collapse Toggle */}
          <div
            className={`mb-3 flex h-9 items-center ${
              isCollapsed ? 'justify-center' : 'justify-between px-1.5'
            }`}
          >
            {!isCollapsed && (
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
                  style={{ borderColor: hexToRgba(accentColor, 0.45) }}
                >
                  <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: accentColor }} />
                </span>
                <span className="truncate text-[12.5px] font-semibold text-[#ECEEF2]">
                  Kinetika Rail
                </span>
              </div>
            )}

            <button
              type="button"
              aria-label={isCollapsed ? 'Expand navigation rail' : 'Collapse navigation rail'}
              onClick={() => setIsCollapsed((c) => !c)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#3B82F6]/60 hover:text-[#ECEEF2] cursor-pointer"
            >
              {isCollapsed ? (
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </button>
          </div>

          {/* Rail Items with Sliding Spring Indicator Pill */}
          <div ref={listRef} className="relative flex flex-col gap-1">
            {/* Sliding Spring Indicator Pill */}
            <div
              ref={pillRef}
              aria-hidden="true"
              style={{
                backgroundColor: hexToRgba(accentColor, 0.14),
                borderColor: hexToRgba(accentColor, 0.5),
              }}
              className="pointer-events-none absolute top-0 right-0 left-0 rounded-lg border"
            >
              <span
                style={{ backgroundColor: accentColor }}
                className="absolute top-2 bottom-2 left-0 w-[3px] rounded-r"
              />
            </div>

            {safeItems.map((item) => {
              const active = item.id === activeId;
              const offset = hoverOffsets[item.id] ?? { x: 0, y: 0 };

              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    buttonRefs.current[item.id] = el;
                  }}
                  type="button"
                  title={isCollapsed ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleSelectItem(item.id)}
                  onPointerMove={(e) => handlePointerMoveItem(item.id, e)}
                  onPointerLeave={() => handlePointerLeaveItem(item.id)}
                  className={`relative z-10 flex h-9 items-center rounded-lg transition-colors cursor-pointer ${
                    isCollapsed ? 'justify-center px-0' : 'justify-between px-2.5'
                  } ${active ? 'text-[#ECEEF2]' : 'text-[#9499A6] hover:text-[#ECEEF2]'}`}
                >
                  <span
                    style={{
                      transform: `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px, 0)`,
                    }}
                    className="flex items-center gap-2.5 min-w-0 transition-transform duration-100 ease-out"
                  >
                    {renderNavIcon(item.icon, active, accentColor)}
                    {!isCollapsed && (
                      <span className="truncate text-[12px] font-medium">{item.label}</span>
                    )}
                  </span>

                  {!isCollapsed && showBadges && item.badge && (
                    <span
                      className="shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9.5px] tabular-nums"
                      style={
                        item.badge === 'LIVE'
                          ? {
                              borderColor: 'rgba(34, 197, 94, 0.35)',
                              backgroundColor: 'rgba(34, 197, 94, 0.1)',
                              color: '#22C55E',
                            }
                          : {
                              borderColor: '#2A2F40',
                              backgroundColor: '#161922',
                              color: active ? '#ECEEF2' : '#9499A6',
                            }
                      }
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Status Chip */}
        <div className="border-t border-[#1E2230] p-2.5">
          <div
            className={`flex items-center rounded-md border border-[#1E2230] bg-[#12151E] py-1.5 ${
              isCollapsed ? 'justify-center px-0' : 'justify-between px-2.5'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
            {!isCollapsed && (
              <span className="font-mono text-[10px] text-[#636875]">
                k={safeStiffness} · pull {safePull}px
              </span>
            )}
          </div>
        </div>
      </nav>

      {/* Adjacent Live Route Preview Pane */}
      <div className="flex flex-1 flex-col justify-between bg-[#0A0B0E]/60 p-5">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-[#1E2230] pb-3">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#636875]">
                ACTIVE ROUTE
              </div>
              <div className="mt-0.5 text-[16px] font-semibold text-[#ECEEF2]">
                {activeItem.label}
              </div>
            </div>
            <span className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10.5px] text-[#9499A6]">
              {activeItem.path}
            </span>
          </div>

          <p className="text-[12.5px] leading-relaxed text-[#9499A6]">
            {activeItem.description}
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-[#1E2230] bg-[#0F1117] p-3">
              <div className="text-[10.5px] text-[#636875]">Spring Stiffness</div>
              <div className="mt-0.5 font-mono text-[14px] font-semibold tabular-nums text-[#ECEEF2]">
                {safeStiffness} N/m
              </div>
            </div>
            <div className="rounded-lg border border-[#1E2230] bg-[#0F1117] p-3">
              <div className="text-[10.5px] text-[#636875]">Rail Mode</div>
              <div className="mt-0.5 font-mono text-[14px] font-semibold text-[#ECEEF2]">
                {isCollapsed ? 'Compact 64px' : 'Expanded 216px'}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#1E2230] pt-3 font-mono text-[10.5px] text-[#636875]">
          <span>Hover rail buttons for magnetic offset</span>
          <span style={{ color: accentColor }}>SPRING ACTIVE</span>
        </div>
      </div>
    </div>
  );
};
