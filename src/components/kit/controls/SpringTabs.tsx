import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Activity, GitBranch, Layers, ShieldCheck } from 'lucide-react';

export type SpringTabsIndicatorStyle = 'pill' | 'underline';

export interface SpringTabItem {
  id: string;
  label: string;
  badge?: string;
  icon: 'layers' | 'activity' | 'git' | 'shield';
  title: string;
  description: string;
  stats: { label: string; value: string }[];
}

export interface SpringTabsProps {
  /** Tab entries rendered in the navigation bar and panel */
  tabs?: SpringTabItem[];
  /** Visual indicator style ('pill' | 'underline') */
  indicatorStyle?: SpringTabsIndicatorStyle;
  /** Spring stiffness coefficient (120 to 480) */
  stiffness?: number;
  /** Active indicator and status accent color */
  accentColor?: string;
  /** Optional initial tab ID */
  defaultTabId?: string;
  /** Optional callback invoked when active tab changes */
  onChange?: (tabId: string) => void;
  /** Optional outer container className */
  className?: string;
}

export const DEFAULT_SPRING_TABS: SpringTabItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    badge: 'v2.4',
    icon: 'layers',
    title: 'Deterministic Runtime Architecture',
    description:
      'Isolated layout compositor with zero-allocation physics ticks and shared-element spring transitions.',
    stats: [
      { label: 'Frame Budget', value: '0.42 ms' },
      { label: 'Active Nodes', value: '128' },
      { label: 'Sync State', value: 'LOCKED' },
    ],
  },
  {
    id: 'telemetry',
    label: 'Metrics',
    badge: 'LIVE',
    icon: 'activity',
    title: 'Real-Time Throughput Telemetry',
    description:
      'Sub-millisecond event dispatch across edge workers with bounded circular frame sampling.',
    stats: [
      { label: 'p99 Latency', value: '1.38 ms' },
      { label: 'Throughput', value: '48.2k/s' },
      { label: 'Drop Rate', value: '0.00%' },
    ],
  },
  {
    id: 'releases',
    label: 'Releases',
    icon: 'git',
    title: 'Canary Rollout Pipeline',
    description:
      'Atomic bundle promotion across regional edge POPs with automated checksum attestation.',
    stats: [
      { label: 'Build SHA', value: '9F4C2A' },
      { label: 'Regions', value: '24 / 24' },
      { label: 'Rollout', value: '100%' },
    ],
  },
  {
    id: 'security',
    label: 'Security',
    icon: 'shield',
    title: 'Enclave Policy & Keys',
    description:
      'Hardware-backed key rotation with strict CSP headers and zero third-party script execution.',
    stats: [
      { label: 'Cipher', value: 'TLS 1.3' },
      { label: 'Attestation', value: 'VALID' },
      { label: 'Rotation', value: '12h' },
    ],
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

function renderTabIcon(icon: SpringTabItem['icon'], active: boolean, accentColor: string) {
  const props = {
    className: 'h-3.5 w-3.5 shrink-0 transition-colors duration-150',
    style: { color: active ? accentColor : '#636875' },
    strokeWidth: 1.5,
  };
  switch (icon) {
    case 'layers':
      return <Layers {...props} />;
    case 'activity':
      return <Activity {...props} />;
    case 'git':
      return <GitBranch {...props} />;
    case 'shield':
      return <ShieldCheck {...props} />;
  }
}

export const SpringTabs: React.FC<SpringTabsProps> = ({
  tabs = DEFAULT_SPRING_TABS,
  indicatorStyle = 'pill',
  stiffness = 260,
  accentColor = '#3B82F6',
  defaultTabId,
  onChange,
  className = '',
}) => {
  const safeTabs = useMemo(() => (tabs.length > 0 ? tabs : DEFAULT_SPRING_TABS), [tabs]);
  const [activeId, setActiveId] = useState<string>(
    () => defaultTabId && safeTabs.some((t) => t.id === defaultTabId) ? defaultTabId : safeTabs[0].id,
  );
  const [panelVisible, setPanelVisible] = useState<boolean>(true);

  const instanceId = useId();
  const tablistRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const indicatorRef = useRef<HTMLDivElement | null>(null);

  const rafIdRef = useRef<number>(0);
  const fadeTimerRef = useRef<number>(0);
  const isReducedRef = useRef<boolean>(getReducedMotion());
  const hasMeasuredRef = useRef<boolean>(false);

  const springRef = useRef<{
    x: number;
    vx: number;
    tx: number;
    w: number;
    vw: number;
    tw: number;
    y: number;
    vy: number;
    ty: number;
    h: number;
    vh: number;
    th: number;
  }>({
    x: 0,
    vx: 0,
    tx: 0,
    w: 80,
    vw: 0,
    tw: 80,
    y: 0,
    vy: 0,
    ty: 0,
    h: 32,
    vh: 0,
    th: 32,
  });

  const stiffnessRef = useRef<number>(stiffness);
  const indicatorStyleRef = useRef<SpringTabsIndicatorStyle>(indicatorStyle);
  stiffnessRef.current = stiffness;
  indicatorStyleRef.current = indicatorStyle;

  useEffect(() => {
    if (!safeTabs.some((t) => t.id === activeId)) {
      setActiveId(safeTabs[0].id);
    }
  }, [safeTabs, activeId]);

  const applyIndicatorDom = useCallback(() => {
    const el = indicatorRef.current;
    if (!el) return;
    const s = springRef.current;
    const mode = indicatorStyleRef.current;

    if (mode === 'pill') {
      el.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0)`;
      el.style.width = `${Math.max(0, s.w).toFixed(2)}px`;
      el.style.height = `${Math.max(0, s.h).toFixed(2)}px`;
    } else {
      el.style.transform = `translate3d(${s.x.toFixed(2)}px, 0px, 0)`;
      el.style.width = `${Math.max(0, s.w).toFixed(2)}px`;
      el.style.height = '2px';
    }
  }, []);

  const startLoop = useCallback(() => {
    if (rafIdRef.current !== 0) return;
    let lastTime = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafIdRef.current = window.requestAnimationFrame(tick);
        return;
      }

      if (lastTime === 0) lastTime = now;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const s = springRef.current;
      if (isReducedRef.current) {
        s.x = s.tx;
        s.w = s.tw;
        s.y = s.ty;
        s.h = s.th;
        s.vx = 0;
        s.vw = 0;
        s.vy = 0;
        s.vh = 0;
        applyIndicatorDom();
        rafIdRef.current = 0;
        return;
      }

      if (!Number.isFinite(dt) || dt === 0) {
        rafIdRef.current = window.requestAnimationFrame(tick);
        return;
      }

      const k = Math.max(80, Math.min(600, stiffnessRef.current));
      const c = 2 * 0.82 * Math.sqrt(k);
      const subSteps = 3;
      const h = dt / subSteps;

      for (let i = 0; i < subSteps; i++) {
        s.vx += ((s.tx - s.x) * k - s.vx * c) * h;
        s.x += s.vx * h;

        s.vw += ((s.tw - s.w) * k - s.vw * c) * h;
        s.w += s.vw * h;

        s.vy += ((s.ty - s.y) * k - s.vy * c) * h;
        s.y += s.vy * h;

        s.vh += ((s.th - s.h) * k - s.vh * c) * h;
        s.h += s.vh * h;
      }

      applyIndicatorDom();

      const settled =
        Math.abs(s.tx - s.x) < 0.08 &&
        Math.abs(s.tw - s.w) < 0.08 &&
        Math.abs(s.ty - s.y) < 0.08 &&
        Math.abs(s.th - s.h) < 0.08 &&
        Math.abs(s.vx) < 0.25 &&
        Math.abs(s.vw) < 0.25;

      if (settled) {
        s.x = s.tx;
        s.w = s.tw;
        s.y = s.ty;
        s.h = s.th;
        s.vx = 0;
        s.vw = 0;
        s.vy = 0;
        s.vh = 0;
        applyIndicatorDom();
        rafIdRef.current = 0;
        return;
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [applyIndicatorDom]);

  const measureActiveTab = useCallback(
    (snapImmediate: boolean) => {
      const idx = safeTabs.findIndex((t) => t.id === activeId);
      const btn = tabRefs.current[idx >= 0 ? idx : 0];
      if (!btn) return;

      const s = springRef.current;
      s.tx = btn.offsetLeft;
      s.tw = btn.offsetWidth;
      s.ty = btn.offsetTop;
      s.th = btn.offsetHeight;

      if (snapImmediate || !hasMeasuredRef.current || isReducedRef.current) {
        hasMeasuredRef.current = true;
        s.x = s.tx;
        s.w = s.tw;
        s.y = s.ty;
        s.h = s.th;
        s.vx = 0;
        s.vw = 0;
        s.vy = 0;
        s.vh = 0;
        applyIndicatorDom();
      } else {
        startLoop();
      }
    },
    [activeId, applyIndicatorDom, safeTabs, startLoop],
  );

  useEffect(() => {
    measureActiveTab(false);
  }, [measureActiveTab, indicatorStyle]);

  useEffect(() => {
    const listEl = tablistRef.current;
    if (!listEl) return undefined;

    measureActiveTab(!hasMeasuredRef.current);

    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => {
      measureActiveTab(true);
    });
    ro.observe(listEl);
    return () => ro.disconnect();
  }, [measureActiveTab]);

  useEffect(() => {
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (mql) {
      isReducedRef.current = mql.matches;
      const onChange = (e: MediaQueryListEvent) => {
        isReducedRef.current = e.matches;
        if (e.matches) measureActiveTab(true);
      };
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    return undefined;
  }, [measureActiveTab]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== 0) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
      if (fadeTimerRef.current !== 0) {
        window.clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = 0;
      }
    };
  }, []);

  const selectTab = useCallback(
    (tabId: string) => {
      if (tabId === activeId) return;
      if (!isReducedRef.current) {
        setPanelVisible(false);
        if (fadeTimerRef.current !== 0) window.clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = window.setTimeout(() => {
          fadeTimerRef.current = 0;
          setPanelVisible(true);
        }, 35);
      }
      setActiveId(tabId);
      onChange?.(tabId);
    },
    [activeId, onChange],
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = safeTabs.findIndex((t) => t.id === activeId);
    if (currentIndex === -1) return;

    let nextIndex = -1;
    if (e.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % safeTabs.length;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + safeTabs.length) % safeTabs.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = safeTabs.length - 1;
    }

    if (nextIndex !== -1) {
      e.preventDefault();
      const targetTab = safeTabs[nextIndex];
      selectTab(targetTab.id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const activeIndex = Math.max(
    0,
    safeTabs.findIndex((t) => t.id === activeId),
  );
  const activeTab = safeTabs[activeIndex];

  return (
    <div
      className={`w-full max-w-xl rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Header Bar */}
      <div
        className={
          indicatorStyle === 'pill'
            ? 'border-b border-[#1E2230] px-3 py-2.5'
            : 'border-b border-[#1E2230] px-3 pt-2.5'
        }
      >
        <div
          ref={tablistRef}
          role="tablist"
          aria-label="Spring navigation tabs"
          onKeyDown={handleKeyDown}
          className={`relative flex items-center gap-1 ${
            indicatorStyle === 'pill' ? 'rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-1' : 'pb-0'
          }`}
        >
          {/* Spring Animated Shared-Layout Indicator */}
          <div
            ref={indicatorRef}
            aria-hidden="true"
            style={
              indicatorStyle === 'pill'
                ? {
                    top: 0,
                    bottom: 'auto',
                    left: 0,
                    backgroundColor: '#161922',
                    borderColor: hexToRgba(accentColor, 0.45),
                    boxShadow: `0 4px 14px -4px ${hexToRgba(accentColor, 0.35)}`,
                  }
                : {
                    top: 'auto',
                    bottom: 0,
                    left: 0,
                    backgroundColor: accentColor,
                    boxShadow: `0 0 10px ${hexToRgba(accentColor, 0.65)}`,
                  }
            }
            className={
              indicatorStyle === 'pill'
                ? 'pointer-events-none absolute rounded-md border'
                : 'pointer-events-none absolute rounded-full'
            }
          />

          {safeTabs.map((tab, idx) => {
            const isActive = tab.id === activeId;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`${instanceId}-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`${instanceId}-panel-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => selectTab(tab.id)}
                className={`relative z-10 flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-[11.5px] sm:px-3 sm:text-[12px] font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#3B82F6] ${
                  isActive ? 'text-[#ECEEF2]' : 'text-[#9499A6] hover:text-[#ECEEF2]'
                } ${indicatorStyle === 'underline' ? 'pb-2.5' : ''}`}
              >
                {renderTabIcon(tab.icon, isActive, accentColor)}
                <span className="truncate">{tab.label}</span>
                {tab.badge && (
                  <span
                    style={
                      isActive
                        ? {
                            borderColor: hexToRgba(accentColor, 0.45),
                            backgroundColor: hexToRgba(accentColor, 0.14),
                            color: accentColor,
                          }
                        : undefined
                    }
                    className={`hidden sm:inline-flex items-center rounded border px-1.5 py-0.2 font-mono text-[9px] leading-tight ${
                      isActive
                        ? ''
                        : 'border-[#2A2F40] bg-[#161922] text-[#636875]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Smooth Crossfade Panel */}
      <div
        id={`${instanceId}-panel-${activeTab.id}`}
        role="tabpanel"
        aria-labelledby={`${instanceId}-tab-${activeTab.id}`}
        className={`p-4 sm:p-5 transition-all duration-200 ${
          panelVisible ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-40'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: accentColor,
                  boxShadow: `0 0 8px ${hexToRgba(accentColor, 0.8)}`,
                }}
              />
              <h3 className="text-[13.5px] font-semibold text-[#ECEEF2]">
                {activeTab.title}
              </h3>
            </div>
            <p className="mt-1.5 text-[12px] leading-relaxed text-[#9499A6]">
              {activeTab.description}
            </p>
          </div>
          <span className="hidden sm:inline-flex shrink-0 rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#636875]">
            0{activeIndex + 1} / 0{safeTabs.length}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {activeTab.stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] px-3 py-2.5"
            >
              <div className="text-[10.5px] text-[#636875]">{stat.label}</div>
              <div className="mt-1 font-mono text-[12.5px] sm:text-[13px] font-semibold tabular-nums text-[#ECEEF2]">
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
