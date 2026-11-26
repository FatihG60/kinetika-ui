import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Info,
  Layers,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: number;
  variant: ToastVariant;
  title: string;
  detail: string;
  timestamp: string;
  dismissing?: boolean;
}

export interface ToastStackProps {
  /** Maximum number of notifications stacked visibly at once (2 to 5) */
  maxVisible?: number;
  /** Fans the stacked deck open smoothly when pointer hovers the deck */
  expandOnHover?: boolean;
  /** Accent hex color applied to Info notifications and stack controls */
  accentColor?: string;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface ToastSpring {
  y: number;
  vy: number;
  scale: number;
  vScale: number;
  opacity: number;
  vOpacity: number;
  x: number;
  vx: number;
}

const INITIAL_TOASTS: ToastItem[] = [
  {
    id: 1,
    variant: 'warning',
    title: 'Canary P99 Latency Drift',
    detail: 'eu-central-1 inference queue reached 78ms (+14ms over baseline)',
    timestamp: '14:21:08',
  },
  {
    id: 2,
    variant: 'info',
    title: 'Telemetry Snapshot Archived',
    detail: 'Checkpoint sha256:9f3a synced to immutable replica bucket',
    timestamp: '14:22:19',
  },
  {
    id: 3,
    variant: 'success',
    title: 'Edge Rollout Promoted',
    detail: '24/24 gateway pods verified healthy across 3 availability zones',
    timestamp: '14:23:04',
  },
];

const VARIANT_TEMPLATES: Record<ToastVariant, { title: string; detail: string }[]> = {
  info: [
    {
      title: 'Schema Migration Queued',
      detail: 'Read-only shadow index compiling on partition-04',
    },
    {
      title: 'Telemetry Buffer Flushed',
      detail: '14,280 span samples committed with zero packet loss',
    },
  ],
  success: [
    {
      title: 'Build Artifact Verified',
      detail: 'Deterministic hash matched production manifest',
    },
    {
      title: 'Autoscaler Balanced',
      detail: 'Cluster headroom restored to 34% target capacity',
    },
  ],
  warning: [
    {
      title: 'Memory Pressure Threshold',
      detail: 'Worker pool-02 RSS reached 82% soft ceiling',
    },
    {
      title: 'Upstream Rate Limit Near',
      detail: '84% of 60s sliding token quota consumed',
    },
  ],
  error: [
    {
      title: 'Shard Heartbeat Missed',
      detail: 'Replica node-09 timed out after 3000ms probe window',
    },
    {
      title: 'Webhook Signature Mismatch',
      detail: 'Rejected unverified ingress payload on /hooks/deploy',
    },
  ],
};

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function renderVariantIcon(variant: ToastVariant, accentColor: string) {
  const props = { className: 'h-4 w-4 shrink-0', strokeWidth: 1.5 };
  if (variant === 'success') return <CheckCircle2 {...props} style={{ color: '#22C55E' }} />;
  if (variant === 'warning') return <AlertTriangle {...props} style={{ color: '#F59E0B' }} />;
  if (variant === 'error') return <XCircle {...props} style={{ color: '#EF4444' }} />;
  return <Info {...props} style={{ color: accentColor }} />;
}

function getVariantAccent(variant: ToastVariant, accentColor: string): string {
  if (variant === 'success') return '#22C55E';
  if (variant === 'warning') return '#F59E0B';
  if (variant === 'error') return '#EF4444';
  return accentColor;
}

export const ToastStack: React.FC<ToastStackProps> = ({
  maxVisible = 3,
  expandOnHover = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeMax = Math.max(2, Math.min(5, Math.round(Number.isFinite(maxVisible) ? maxVisible : 3)));

  const [toasts, setToasts] = useState<ToastItem[]>(INITIAL_TOASTS);
  const [hovered, setHovered] = useState<boolean>(false);
  const [pinnedOpen, setPinnedOpen] = useState<boolean>(false);

  const nextIdRef = useRef<number>(4);
  const templateCounterRef = useRef<number>(0);
  const timersRef = useRef<Set<number>>(new Set());
  const cardRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const springMapRef = useRef<Map<number, ToastSpring>>(new Map());

  const isExpanded = (expandOnHover && hovered) || pinnedOpen;

  // Ordered newest-first for stack indexing (index 0 = frontmost toast)
  const orderedToasts = [...toasts].reverse().slice(0, safeMax + 2);
  const orderedRef = useRef<ToastItem[]>(orderedToasts);
  const expandedRef = useRef<boolean>(isExpanded);
  const maxRef = useRef<number>(safeMax);

  useEffect(() => {
    orderedRef.current = orderedToasts;
    expandedRef.current = isExpanded;
    maxRef.current = safeMax;
  });

  // Clean up pending dismiss timers on unmount
  useEffect(() => {
    return () => {
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
      timersRef.current.clear();
    };
  }, []);

  const pushToast = useCallback((variant: ToastVariant) => {
    const id = nextIdRef.current;
    nextIdRef.current += 1;

    const pool = VARIANT_TEMPLATES[variant];
    const tplIdx = templateCounterRef.current % pool.length;
    templateCounterRef.current += 1;
    const tpl = pool[tplIdx];

    const sec = (20 + (id * 7) % 39).toString().padStart(2, '0');
    const min = (23 + Math.floor((id * 7) / 60)).toString().padStart(2, '0');
    const timestamp = `14:${min}:${sec}`;

    // Initialize spring state slightly below front slot for crisp slide-in
    springMapRef.current.set(id, {
      y: 28,
      vy: 0,
      scale: 0.94,
      vScale: 0,
      opacity: 0,
      vOpacity: 0,
      x: 0,
      vx: 0,
    });

    setToasts((prev) => [
      ...prev.slice(-7),
      {
        id,
        variant,
        title: tpl.title,
        detail: tpl.detail,
        timestamp,
      },
    ]);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, dismissing: true } : item)),
    );

    const delay = prefersReducedMotion() ? 10 : 210;
    const timer = window.setTimeout(() => {
      timersRef.current.delete(timer);
      springMapRef.current.delete(id);
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, delay);
    timersRef.current.add(timer);
  }, []);

  const handleReset = useCallback(() => {
    for (const timer of timersRef.current) {
      window.clearTimeout(timer);
    }
    timersRef.current.clear();
    springMapRef.current.clear();
    setToasts(INITIAL_TOASTS);
  }, []);

  // Spring physics RAF loop driving stacked/fanned card transforms
  useEffect(() => {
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

      const list = orderedRef.current;
      const expanded = expandedRef.current;
      const visibleLimit = maxRef.current;

      const stepScale = Number.isFinite(dt) && dt > 0 ? Math.min(2, dt * 60) : 1;
      const stiffness = 0.22 * stepScale;
      const damping = Math.pow(0.73, stepScale);

      let activeSlot = 0;
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        const el = cardRefs.current.get(item.id);
        if (!el) continue;

        const slot = item.dismissing ? activeSlot : activeSlot++;
        const beyondLimit = slot >= visibleLimit;

        let targetY = 0;
        let targetScale = 1;
        let targetOpacity = 1;
        let targetX = 0;

        if (item.dismissing) {
          targetX = 48;
          targetOpacity = 0;
          targetScale = 0.94;
        } else if (beyondLimit) {
          targetY = -(visibleLimit * 11);
          targetScale = Math.max(0.78, 1 - visibleLimit * 0.05);
          targetOpacity = 0;
        } else if (expanded) {
          targetY = -(slot * 76);
          targetScale = 1;
          targetOpacity = 1;
        } else {
          targetY = -(slot * 11);
          targetScale = Math.max(0.82, 1 - slot * 0.045);
          targetOpacity = Math.max(0.35, 1 - slot * 0.18);
        }

        let sp = springMapRef.current.get(item.id);
        if (!sp) {
          sp = {
            y: targetY,
            vy: 0,
            scale: targetScale,
            vScale: 0,
            opacity: targetOpacity,
            vOpacity: 0,
            x: targetX,
            vx: 0,
          };
          springMapRef.current.set(item.id, sp);
        }

        if (reduced) {
          sp.y = targetY;
          sp.scale = targetScale;
          sp.opacity = targetOpacity;
          sp.x = targetX;
          sp.vy = 0;
          sp.vScale = 0;
          sp.vOpacity = 0;
          sp.vx = 0;
        } else {
          sp.vy = (sp.vy + (targetY - sp.y) * stiffness) * damping;
          sp.y += sp.vy * stepScale;

          sp.vScale = (sp.vScale + (targetScale - sp.scale) * stiffness) * damping;
          sp.scale += sp.vScale * stepScale;

          sp.vOpacity = (sp.vOpacity + (targetOpacity - sp.opacity) * stiffness) * damping;
          sp.opacity += sp.vOpacity * stepScale;

          sp.vx = (sp.vx + (targetX - sp.x) * stiffness) * damping;
          sp.x += sp.vx * stepScale;
        }

        el.style.transform = `translate3d(${sp.x.toFixed(2)}px, ${sp.y.toFixed(2)}px, 0) scale(${sp.scale.toFixed(4)})`;
        el.style.opacity = Math.max(0, Math.min(1, sp.opacity)).toFixed(3);
        el.style.zIndex = String(100 - slot);
        el.style.pointerEvents = beyondLimit || item.dismissing ? 'none' : 'auto';
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      mql?.removeEventListener('change', onMotionChange);
    };
  }, []);

  const stageHeight = isExpanded ? Math.max(210, Math.min(safeMax, toasts.length) * 78 + 46) : 210;

  return (
    <div
      className={`w-full max-w-[620px] rounded-xl border border-[#1E2230] bg-[#0F1117] p-4 shadow-2xl select-none ${className}`}
    >
      {/* Top Dispatch Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] pb-3">
        <div className="flex items-center gap-2">
          <Bell className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          <h3 className="text-[13px] font-semibold tracking-tight text-[#ECEEF2]">
            Notification Deck
          </h3>
          <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
            {toasts.length} active
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPinnedOpen((p) => !p)}
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
              pinnedOpen
                ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
            style={pinnedOpen ? { borderColor: `${accentColor}88` } : undefined}
          >
            <Layers className="h-3 w-3" strokeWidth={1.5} />
            <span>{pinnedOpen ? 'Collapse' : 'Fan Open'}</span>
          </button>

          <button
            type="button"
            onClick={() => setToasts([])}
            disabled={toasts.length === 0}
            aria-label="Clear all notifications"
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 text-[11px] font-medium text-[#9499A6] transition-colors hover:text-[#ECEEF2] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <Trash2 className="h-3 w-3" strokeWidth={1.5} />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Trigger Row */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { variant: 'info', label: 'Info' },
              { variant: 'success', label: 'Success' },
              { variant: 'warning', label: 'Warning' },
              { variant: 'error', label: 'Error' },
            ] as const
          ).map((btn) => {
            const dot = getVariantAccent(btn.variant, accentColor);
            return (
              <button
                key={btn.variant}
                type="button"
                onClick={() => pushToast(btn.variant)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1.5 text-[11.5px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 hover:bg-[#1C202B] cursor-pointer"
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: dot }} />
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>

        {toasts.length === 0 && (
          <button
            type="button"
            onClick={handleReset}
            className="font-mono text-[11px] underline decoration-[#2A2F40] underline-offset-4 text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
          >
            Restore defaults
          </button>
        )}
      </div>

      {/* Stacked Deck Viewport */}
      <div
        className="relative mt-3.5 flex flex-col justify-end overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-4 transition-[height] duration-200"
        style={{ height: `${stageHeight}px` }}
      >
        <div className="pointer-events-none absolute top-3 left-3.5 font-mono text-[10px] text-[#636875]">
          {expandOnHover
            ? isExpanded
              ? 'STACK EXPANDED · CLICK X TO DISMISS'
              : 'HOVER STACK TO FAN OPEN'
            : 'STACK LOCKED · USE FAN OPEN TOGGLE'}
        </div>

        {toasts.length === 0 ? (
          <div className="m-auto flex flex-col items-center text-center">
            <Bell className="h-5 w-5 text-[#636875]" strokeWidth={1.5} />
            <p className="mt-2 font-mono text-[11.5px] text-[#636875]">
              Notification queue empty — dispatch an event above
            </p>
          </div>
        ) : (
          <div
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            className="relative mx-auto h-[68px] w-full max-w-[440px]"
          >
            {orderedToasts.map((toast) => {
              const borderTint = getVariantAccent(toast.variant, accentColor);
              return (
                <div
                  key={toast.id}
                  ref={(el) => {
                    if (el) cardRefs.current.set(toast.id, el);
                    else cardRefs.current.delete(toast.id);
                  }}
                  style={{
                    transformOrigin: 'bottom center',
                    borderColor: '#2A2F40',
                  }}
                  className="absolute inset-x-0 bottom-0 flex items-start gap-2.5 rounded-lg border bg-[#161922] px-3 py-2.5 shadow-xl"
                >
                  <div
                    className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#2A2F40] bg-[#0F1117]"
                    style={{ boxShadow: `inset 0 0 0 1px ${borderTint}22` }}
                  >
                    {renderVariantIcon(toast.variant, accentColor)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[12px] font-semibold text-[#ECEEF2]">
                        {toast.title}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#636875]">
                        {toast.timestamp}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[#9499A6]">{toast.detail}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => dismissToast(toast.id)}
                    aria-label={`Dismiss ${toast.title}`}
                    className="rounded p-1 text-[#636875] transition-colors hover:bg-[#0F1117] hover:text-[#ECEEF2] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
