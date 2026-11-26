import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  GitBranch,
  Globe,
  Layers,
  Lock,
  RotateCw,
  Server,
  ShieldCheck,
} from 'lucide-react';

export type BrowserTabId = 'overview' | 'telemetry' | 'deployments';

export interface BrowserWindowProps {
  /** Initial URL shown in the address bar */
  initialUrl?: string;
  /** Toggle display of the interactive browser tab bar */
  showTabs?: boolean;
  /** Accent highlight color for active tab indicator, progress shimmer, and live metrics */
  accentColor?: string;
  /** Incrementing key to retrigger the reload shimmer and view settle animation */
  replayKey?: number;
  /** Optional outer container className */
  className?: string;
}

interface TabMeta {
  id: BrowserTabId;
  label: string;
  path: string;
}

const BROWSER_TABS: TabMeta[] = [
  { id: 'overview', label: 'Overview', path: '/overview' },
  { id: 'telemetry', label: 'Telemetry', path: '/telemetry' },
  { id: 'deployments', label: 'Deployments', path: '/deployments' },
];

interface RegionNode {
  id: string;
  label: string;
  load: number;
  latency: string;
  status: string;
}

const CLUSTER_REGIONS: RegionNode[] = [
  { id: 'us-east', label: 'us-east-1', load: 74, latency: '14ms', status: 'Healthy' },
  { id: 'eu-central', label: 'eu-central-1', load: 58, latency: '19ms', status: 'Healthy' },
  { id: 'ap-tokyo', label: 'ap-tokyo-1', load: 42, latency: '28ms', status: 'Healthy' },
];

type TelemetryWindow = '15M' | '1H' | '24H';

const TELEMETRY_SERIES: Record<TelemetryWindow, { bars: number[]; p95: string; rps: string; err: string }> = {
  '15M': {
    bars: [42, 58, 51, 76, 68, 84, 79, 92, 71, 64, 88, 74, 81, 95, 78, 69],
    p95: '18.2ms',
    rps: '14.8k/s',
    err: '0.01%',
  },
  '1H': {
    bars: [54, 62, 70, 65, 58, 74, 82, 86, 77, 68, 72, 85, 90, 80, 76, 84],
    p95: '21.4ms',
    rps: '13.2k/s',
    err: '0.02%',
  },
  '24H': {
    bars: [35, 44, 52, 60, 74, 88, 94, 86, 78, 69, 62, 55, 67, 79, 85, 72],
    p95: '24.6ms',
    rps: '11.9k/s',
    err: '0.02%',
  },
};

interface DeploymentEntry {
  id: string;
  release: string;
  commit: string;
  env: string;
  duration: string;
  state: 'Active' | 'Verified' | 'Canary';
}

const DEPLOYMENT_LOGS: DeploymentEntry[] = [
  {
    id: 'dep-01',
    release: 'v2.14.0',
    commit: 'a8f2c1e',
    env: 'production',
    duration: '34s',
    state: 'Active',
  },
  {
    id: 'dep-02',
    release: 'v2.13.9',
    commit: '4d91b0a',
    env: 'canary-edge',
    duration: '29s',
    state: 'Canary',
  },
  {
    id: 'dep-03',
    release: 'v2.13.8',
    commit: '91c0e7f',
    env: 'production',
    duration: '38s',
    state: 'Verified',
  },
];

function extractBaseOrigin(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return 'https://console.kinetika.dev';
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const match = withProto.match(/^(https?:\/\/[^/?#]+)/i);
  return match ? match[1] : 'https://console.kinetika.dev';
}

function resolveTabFromUrl(rawUrl: string): BrowserTabId {
  const lower = rawUrl.toLowerCase();
  if (lower.includes('telemetry')) return 'telemetry';
  if (lower.includes('deploy')) return 'deployments';
  return 'overview';
}

function buildUrlForTab(initialUrl: string, tab: BrowserTabId): string {
  const origin = extractBaseOrigin(initialUrl);
  const meta = BROWSER_TABS.find((t) => t.id === tab) ?? BROWSER_TABS[0];
  return `${origin}${meta.path}`;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const BrowserWindow: React.FC<BrowserWindowProps> = ({
  initialUrl = 'https://console.kinetika.dev/overview',
  showTabs = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const initialTab = useMemo(() => resolveTabFromUrl(initialUrl), [initialUrl]);

  const [history, setHistory] = useState<BrowserTabId[]>([initialTab]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);
  const [isReloading, setIsReloading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [telemetryWindow, setTelemetryWindow] = useState<TelemetryWindow>('15M');
  const [selectedRegion, setSelectedRegion] = useState<string>('us-east');
  const [selectedDeployment, setSelectedDeployment] = useState<string>('dep-01');
  const [pulsePhase, setPulsePhase] = useState<number>(0);

  const frameRef = useRef<HTMLDivElement | null>(null);
  const reloadTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const activeTab: BrowserTabId = history[historyIndex] ?? 'overview';
  const activeUrl = useMemo(() => {
    if (historyIndex === 0 && history.length === 1 && activeTab === initialTab && initialUrl.trim().length > 0) {
      return initialUrl.trim();
    }
    return buildUrlForTab(initialUrl, activeTab);
  }, [activeTab, history.length, historyIndex, initialTab, initialUrl]);

  const triggerReload = useCallback(() => {
    if (reloadTimerRef.current !== null) {
      window.clearTimeout(reloadTimerRef.current);
      reloadTimerRef.current = null;
    }
    if (prefersReducedMotion()) {
      setIsReloading(false);
      return;
    }
    setIsReloading(true);
    reloadTimerRef.current = window.setTimeout(() => {
      setIsReloading(false);
      reloadTimerRef.current = null;
    }, 460);
  }, []);

  // Sync external initialUrl change cleanly
  useEffect(() => {
    const resolved = resolveTabFromUrl(initialUrl);
    setHistory([resolved]);
    setHistoryIndex(0);
  }, [initialUrl]);

  // Trigger reload shimmer when external replayKey increments
  useEffect(() => {
    if (replayKey > 0) {
      triggerReload();
    }
  }, [replayKey, triggerReload]);

  // Subtle live telemetry bar pulse when on telemetry view
  useEffect(() => {
    if (activeTab !== 'telemetry' || prefersReducedMotion()) return undefined;
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setPulsePhase((p) => (p + 1) % 60);
      }
    }, 950);
    return () => window.clearInterval(id);
  }, [activeTab]);

  // Subtle CSS-3D perspective tilt on frame shell
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return undefined;

    let reduced = prefersReducedMotion();
    let rx = 0;
    let ry = 0;
    let targetRx = 0;
    let targetRy = 0;
    let vx = 0;
    let vy = 0;
    let rafId = 0;
    let lastTime = performance.now();

    const applyTransform = () => {
      el.style.setProperty('--bw-rx', `${rx.toFixed(3)}deg`);
      el.style.setProperty('--bw-ry', `${ry.toFixed(3)}deg`);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (reduced) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      targetRy = (nx - 0.5) * 3.2;
      targetRx = (0.5 - ny) * 2.4;
    };

    const onPointerLeave = () => {
      targetRx = 0;
      targetRy = 0;
    };

    const tick = (now: number) => {
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (document.hidden) {
        rafId = 0;
        return;
      }

      if (!reduced) {
        const dt60 = dt * 60;
        const damping = Math.pow(0.8, dt60);
        vx = (vx + (targetRx - rx) * 0.12 * dt60) * damping;
        vy = (vy + (targetRy - ry) * 0.12 * dt60) * damping;
        rx += vx;
        ry += vy;
        if (!Number.isFinite(rx) || !Number.isFinite(ry)) {
          rx = 0;
          ry = 0;
          vx = 0;
          vy = 0;
        }
        applyTransform();
      }
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId || document.hidden || reduced) return;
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

    const mq = typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
    const onMotionChange = () => {
      reduced = prefersReducedMotion();
      if (reduced) {
        rx = 0;
        ry = 0;
        applyTransform();
        stopLoop();
      } else {
        startLoop();
      }
    };

    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);
    mq?.addEventListener('change', onMotionChange);
    applyTransform();
    startLoop();

    return () => {
      stopLoop();
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      mq?.removeEventListener('change', onMotionChange);
    };
  }, []);

  // Cleanup active timers on unmount
  useEffect(() => {
    return () => {
      if (reloadTimerRef.current !== null) window.clearTimeout(reloadTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const navigateToTab = (tab: BrowserTabId) => {
    if (tab === activeTab) return;
    const nextHistory = history.slice(0, historyIndex + 1);
    nextHistory.push(tab);
    setHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
    triggerReload();
  };

  const handleBack = () => {
    if (historyIndex <= 0) return;
    setHistoryIndex((idx) => Math.max(0, idx - 1));
  };

  const handleForward = () => {
    if (historyIndex >= history.length - 1) return;
    setHistoryIndex((idx) => Math.min(history.length - 1, idx + 1));
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(activeUrl);
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1500);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < history.length - 1;
  const currentSeries = TELEMETRY_SERIES[telemetryWindow];

  const renderTabIcon = (id: BrowserTabId, isActive: boolean) => {
    const color = isActive ? accentColor : '#636875';
    if (id === 'overview') return <Layers className="h-3.5 w-3.5 shrink-0" style={{ color }} strokeWidth={1.5} />;
    if (id === 'telemetry') return <Activity className="h-3.5 w-3.5 shrink-0" style={{ color }} strokeWidth={1.5} />;
    return <GitBranch className="h-3.5 w-3.5 shrink-0" style={{ color }} strokeWidth={1.5} />;
  };

  return (
    <div
      className={`w-full max-w-3xl select-none ${className}`}
      style={{ perspective: '1200px' }}
    >
      <div
        ref={frameRef}
        className="relative overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-[0_24px_60px_rgba(0,0,0,0.65)] transition-shadow"
        style={{
          transformStyle: 'preserve-3d',
          transform: 'rotateX(var(--bw-rx, 0deg)) rotateY(var(--bw-ry, 0deg))',
        }}
      >
        {/* Top specular hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px"
          style={{
            background: `linear-gradient(90deg, transparent, ${accentColor}55, transparent)`,
          }}
        />

        {/* Browser Window Title / Tab Strip */}
        <div className="flex min-h-[40px] items-center gap-3 border-b border-[#1E2230] bg-[#0C0E14] px-3.5 pt-1.5">
          {/* Monochrome traffic dots */}
          <div className="flex shrink-0 items-center gap-1.5 pb-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-[#2A2F40] bg-[#161922]" />
            <span className="h-2.5 w-2.5 rounded-full border border-[#2A2F40] bg-[#161922]" />
            <span className="h-2.5 w-2.5 rounded-full border border-[#2A2F40] bg-[#161922]" />
          </div>

          {showTabs ? (
            <div role="tablist" aria-label="Browser tabs" className="flex min-w-0 flex-1 items-end gap-1 overflow-x-auto">
              {BROWSER_TABS.map((tab) => {
                const isActive = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => navigateToTab(tab.id)}
                    className={`relative flex min-w-0 items-center gap-1.5 rounded-t-md border border-b-0 px-3 py-1.5 text-[11.5px] font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[#1E2230] bg-[#0F1117] text-[#ECEEF2]'
                        : 'border-transparent bg-transparent text-[#636875] hover:bg-[#161922]/60 hover:text-[#9499A6]'
                    }`}
                  >
                    {renderTabIcon(tab.id, isActive)}
                    <span className="truncate">{tab.label}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 top-0 h-[2px] rounded-t-md"
                        style={{ backgroundColor: accentColor }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-1 items-center gap-1.5 pb-1.5 font-mono text-[11px] text-[#636875]">
              <Globe className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
              <span>Kinetika Console</span>
            </div>
          )}
        </div>

        {/* Navigation & URL Bar */}
        <div className="relative flex items-center gap-2 border-b border-[#1E2230] bg-[#0F1117] px-3 py-2">
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={handleBack}
              disabled={!canGoBack}
              aria-label="Navigate back"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#3A4158] hover:text-[#ECEEF2] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={handleForward}
              disabled={!canGoForward}
              aria-label="Navigate forward"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#3A4158] hover:text-[#ECEEF2] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
            >
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={triggerReload}
              aria-label="Reload page"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#3A4158] hover:text-[#ECEEF2] cursor-pointer"
            >
              <RotateCw
                className={`h-3.5 w-3.5 transition-transform duration-300 ${isReloading ? 'rotate-180' : ''}`}
                style={{ color: isReloading ? accentColor : undefined }}
                strokeWidth={1.5}
              />
            </button>
          </div>

          <div className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-md border border-[#2A2F40] bg-[#0A0B0E] px-2.5 py-1">
            <div className="flex min-w-0 items-center gap-2">
              <Lock className="h-3 w-3 shrink-0 text-[#22C55E]" strokeWidth={1.5} />
              <span className="truncate font-mono text-[11.5px] text-[#ECEEF2]">{activeUrl}</span>
            </div>
            <button
              type="button"
              onClick={handleCopyUrl}
              aria-label="Copy URL"
              className="flex shrink-0 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.5} />
                  <span className="text-[#22C55E]">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" strokeWidth={1.5} />
                  <span className="hidden sm:inline">Copy</span>
                </>
              )}
            </button>
          </div>

          {/* Reload Shimmer Bar */}
          {isReloading && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden bg-[#1E2230]"
            >
              <div
                className="h-full w-1/2 animate-pulse rounded-full"
                style={{
                  background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
                  transform: 'translateX(55%)',
                }}
              />
            </div>
          )}
        </div>

        {/* Viewport Content */}
        <div
          className={`relative min-h-[268px] bg-[#0A0B0E] p-4 sm:p-5 transition-opacity duration-200 ${
            isReloading ? 'opacity-55' : 'opacity-100'
          }`}
        >
          {activeTab === 'overview' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.5} />
                  <span className="text-[13px] font-semibold text-[#ECEEF2]">
                    Edge Compute Mesh
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2A2F40] bg-[#161922] px-2.5 py-0.5 font-mono text-[10.5px] text-[#ECEEF2]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                  <span>99.98% SLA</span>
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-lg border border-[#1E2230] bg-[#0F1117] p-3">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#636875]">
                    Requests
                  </div>
                  <div className="mt-1 font-mono text-[16px] font-semibold tabular-nums text-[#ECEEF2]">
                    14.8k/s
                  </div>
                </div>
                <div className="rounded-lg border border-[#1E2230] bg-[#0F1117] p-3">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#636875]">
                    Edge PoPs
                  </div>
                  <div className="mt-1 font-mono text-[16px] font-semibold tabular-nums text-[#ECEEF2]">
                    42 active
                  </div>
                </div>
                <div className="rounded-lg border border-[#1E2230] bg-[#0F1117] p-3">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#636875]">
                    P99 RTT
                  </div>
                  <div
                    className="mt-1 font-mono text-[16px] font-semibold tabular-nums"
                    style={{ color: accentColor }}
                  >
                    18.4ms
                  </div>
                </div>
              </div>

              <div className="space-y-2 rounded-lg border border-[#1E2230] bg-[#0F1117] p-3">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#636875]">
                  <span>Regional Saturation</span>
                  <span>Click row to inspect</span>
                </div>
                {CLUSTER_REGIONS.map((region) => {
                  const isSelected = selectedRegion === region.id;
                  return (
                    <button
                      key={region.id}
                      type="button"
                      onClick={() => setSelectedRegion(region.id)}
                      className={`flex w-full items-center gap-3 rounded-md border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#2A2F40] bg-[#161922]'
                          : 'border-transparent bg-transparent hover:bg-[#161922]/50'
                      }`}
                    >
                      <span className="w-24 shrink-0 font-mono text-[11px] text-[#ECEEF2]">
                        {region.label}
                      </span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#1E2230]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${region.load}%`,
                            backgroundColor: isSelected ? accentColor : '#636875',
                          }}
                        />
                      </div>
                      <span className="w-12 text-right font-mono text-[11px] tabular-nums text-[#9499A6]">
                        {region.latency}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'telemetry' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.5} />
                  <span className="text-[13px] font-semibold text-[#ECEEF2]">
                    Ingress Stream Latency
                  </span>
                </div>
                <div className="flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] p-0.5">
                  {(['15M', '1H', '24H'] as TelemetryWindow[]).map((win) => (
                    <button
                      key={win}
                      type="button"
                      onClick={() => setTelemetryWindow(win)}
                      className={`rounded px-2 py-0.5 font-mono text-[10.5px] transition-colors cursor-pointer ${
                        telemetryWindow === win
                          ? 'bg-[#0F1117] text-[#ECEEF2]'
                          : 'text-[#636875] hover:text-[#9499A6]'
                      }`}
                      style={telemetryWindow === win ? { color: accentColor } : undefined}
                    >
                      {win}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-[#1E2230] bg-[#0F1117] p-3.5">
                <div className="flex h-32 items-end gap-1.5">
                  {currentSeries.bars.map((val, idx) => {
                    const jitter = Math.sin(pulsePhase * 0.65 + idx * 0.9) * 5;
                    const heightPct = Math.max(16, Math.min(98, val + jitter));
                    const isPeak = idx === currentSeries.bars.length - 1 || val >= 90;
                    return (
                      <div key={idx} className="flex h-full flex-1 flex-col justify-end">
                        <div
                          className="w-full rounded-t-sm transition-all duration-500"
                          style={{
                            height: `${heightPct}%`,
                            backgroundColor: isPeak ? accentColor : '#2A2F40',
                            opacity: isPeak ? 0.95 : 0.78,
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[#1E2230] pt-2.5 font-mono text-[11px] tabular-nums">
                  <span className="text-[#9499A6]">
                    p95 <strong className="text-[#ECEEF2]">{currentSeries.p95}</strong>
                  </span>
                  <span className="text-[#9499A6]">
                    rate <strong style={{ color: accentColor }}>{currentSeries.rps}</strong>
                  </span>
                  <span className="text-[#9499A6]">
                    err <strong className="text-[#22C55E]">{currentSeries.err}</strong>
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'deployments' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.5} />
                  <span className="text-[13px] font-semibold text-[#ECEEF2]">
                    Immutable Release Ledger
                  </span>
                </div>
                <span className="font-mono text-[10.5px] text-[#636875]">main branch</span>
              </div>

              <div className="space-y-2">
                {DEPLOYMENT_LOGS.map((dep) => {
                  const isSelected = selectedDeployment === dep.id;
                  const stateColor =
                    dep.state === 'Active'
                      ? '#22C55E'
                      : dep.state === 'Canary'
                        ? accentColor
                        : '#9499A6';
                  return (
                    <button
                      key={dep.id}
                      type="button"
                      onClick={() => setSelectedDeployment(dep.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#2A2F40] bg-[#161922]'
                          : 'border-[#1E2230] bg-[#0F1117] hover:border-[#2A2F40]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[12px] font-semibold text-[#ECEEF2]">
                            {dep.release}
                          </span>
                          <span className="rounded border border-[#2A2F40] bg-[#0A0B0E] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6]">
                            {dep.commit}
                          </span>
                        </div>
                        <div className="mt-0.5 font-mono text-[10.5px] text-[#636875]">
                          {dep.env} · built in {dep.duration}
                        </div>
                      </div>
                      <span
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#2A2F40] bg-[#0A0B0E] px-2.5 py-0.5 font-mono text-[10.5px]"
                        style={{ color: stateColor }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: stateColor }}
                        />
                        {dep.state}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
