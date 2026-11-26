import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Cpu,
  ExternalLink,
  Share2,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';

export type MorphModalVariant = 'confirm' | 'inspector' | 'share';

export interface MorphingModalDialogProps {
  /** Dialog scenario layout ('confirm' | 'inspector' | 'share') */
  variant?: MorphModalVariant;
  /** Morph animation duration in milliseconds (180 to 540) */
  morphDurationMs?: number;
  /** Stage backdrop blur intensity in pixels (0 to 12) */
  backdropBlur?: number;
  /** Initial open state inside the bounded stage */
  defaultOpen?: boolean;
  /** Primary accent color */
  accentColor?: string;
  /** Optional callback fired when open state changes */
  onOpenChange?: (open: boolean) => void;
  /** Optional outer container className */
  className?: string;
}

interface RectSnapshot {
  left: number;
  top: number;
  width: number;
  height: number;
}

const VARIANT_OPTIONS: { id: MorphModalVariant; label: string }[] = [
  { id: 'confirm', label: 'Confirm' },
  { id: 'inspector', label: 'Inspector' },
  { id: 'share', label: 'Share' },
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

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export const MorphingModalDialog: React.FC<MorphingModalDialogProps> = ({
  variant = 'confirm',
  morphDurationMs = 300,
  backdropBlur = 6,
  defaultOpen = false,
  accentColor = '#3B82F6',
  onOpenChange,
  className = '',
}) => {
  const [activeVariant, setActiveVariant] = useState<MorphModalVariant>(variant);
  const [isOpen, setIsOpen] = useState<boolean>(defaultOpen);
  const [isMounted, setIsMounted] = useState<boolean>(defaultOpen);
  const [morphProgress, setMorphProgress] = useState<number>(defaultOpen ? 1 : 0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(getReducedMotion);
  const [statusNote, setStatusNote] = useState<string>('Ready · Trigger surface idle');
  const [shareRole, setShareRole] = useState<'Viewer' | 'Editor' | 'Maintainer'>('Editor');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [triggerBox, setTriggerBox] = useState<RectSnapshot>({
    left: 160,
    top: 145,
    width: 280,
    height: 84,
  });
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 640,
    height: 390,
  });

  const progressRef = useRef<number>(defaultOpen ? 1 : 0);
  const targetRef = useRef<number>(defaultOpen ? 1 : 0);
  const rafIdRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const copyTimerRef = useRef<number>(0);

  const safeDuration = Math.max(180, Math.min(540, Number.isFinite(morphDurationMs) ? morphDurationMs : 300));
  const safeBlur = Math.max(0, Math.min(12, Number.isFinite(backdropBlur) ? backdropBlur : 6));
  const durationRef = useRef<number>(safeDuration);
  durationRef.current = safeDuration;

  useEffect(() => {
    setActiveVariant(variant);
  }, [variant]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const measureGeometry = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const sRect = stage.getBoundingClientRect();
    if (sRect.width > 0 && sRect.height > 0) {
      setStageSize((prev) =>
        Math.abs(prev.width - sRect.width) < 0.5 && Math.abs(prev.height - sRect.height) < 0.5
          ? prev
          : { width: sRect.width, height: sRect.height },
      );
    }
    const trigger = triggerRef.current;
    if (trigger) {
      const tRect = trigger.getBoundingClientRect();
      const nextBox = {
        left: tRect.left - sRect.left,
        top: tRect.top - sRect.top,
        width: tRect.width,
        height: tRect.height,
      };
      setTriggerBox((prev) =>
        Math.abs(prev.left - nextBox.left) < 0.5 &&
        Math.abs(prev.top - nextBox.top) < 0.5 &&
        Math.abs(prev.width - nextBox.width) < 0.5 &&
        Math.abs(prev.height - nextBox.height) < 0.5
          ? prev
          : nextBox,
      );
    }
  }, []);

  useEffect(() => {
    measureGeometry();
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measureGeometry());
    ro.observe(stage);
    return () => ro.disconnect();
  }, [measureGeometry]);

  const runMorphTo = useCallback(
    (openNext: boolean) => {
      measureGeometry();
      setIsOpen(openNext);
      onOpenChange?.(openNext);

      if (openNext) {
        setIsMounted(true);
      }

      if (reducedMotion) {
        progressRef.current = openNext ? 1 : 0;
        targetRef.current = openNext ? 1 : 0;
        setMorphProgress(openNext ? 1 : 0);
        if (!openNext) {
          setIsMounted(false);
        }
        return;
      }

      targetRef.current = openNext ? 1 : 0;
      if (rafIdRef.current) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }

      lastTimeRef.current = performance.now();
      const step = (now: number) => {
        const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
        lastTimeRef.current = now;
        const speed = 1000 / durationRef.current;
        const dir = targetRef.current > progressRef.current ? 1 : -1;
        const next = Math.max(
          0,
          Math.min(1, progressRef.current + dir * dt * speed),
        );
        progressRef.current = next;
        setMorphProgress(next);

        const done =
          (dir === 1 && next >= 0.999) || (dir === -1 && next <= 0.001);
        if (done) {
          progressRef.current = targetRef.current;
          setMorphProgress(targetRef.current);
          rafIdRef.current = 0;
          if (targetRef.current === 0) {
            setIsMounted(false);
          }
          return;
        }
        rafIdRef.current = window.requestAnimationFrame(step);
      };

      rafIdRef.current = window.requestAnimationFrame(step);
    },
    [measureGeometry, onOpenChange, reducedMotion],
  );

  useEffect(() => {
    return () => {
      if (rafIdRef.current) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = 0;
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setStatusNote('Closed via Escape key');
        runMorphTo(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, runMorphTo]);

  const eased = easeOutCubic(morphProgress);
  const stageW = stageSize.width;
  const stageH = stageSize.height;
  const dialogW = Math.min(440, Math.max(260, stageW - 36));
  const dialogH = activeVariant === 'inspector' ? 278 : 248;
  const dialogLeft = (stageW - dialogW) / 2;
  const dialogTop = Math.max(54, (stageH - dialogH + 40) / 2);

  const curLeft = triggerBox.left + (dialogLeft - triggerBox.left) * eased;
  const curTop = triggerBox.top + (dialogTop - triggerBox.top) * eased;
  const curW = triggerBox.width + (dialogW - triggerBox.width) * eased;
  const curH = triggerBox.height + (dialogH - triggerBox.height) * eased;

  const contentOpacity = Math.max(0, Math.min(1, (eased - 0.25) / 0.75));

  const triggerMeta =
    activeVariant === 'confirm'
      ? {
          badge: 'CRITICAL ACTION',
          title: 'Rollback Production Deployment',
          sub: 'Click surface to morph confirmation dialog',
          icon: ShieldAlert,
          tone: '#F59E0B',
        }
      : activeVariant === 'inspector'
        ? {
            badge: 'NODE MANIFEST',
            title: 'Inspect Edge Worker #04',
            sub: 'Click surface to expand telemetry sheet',
            icon: Cpu,
            tone: accentColor,
          }
        : {
            badge: 'ACCESS POLICY',
            title: 'Share Scoped Environment',
            sub: 'Click surface to configure invite token',
            icon: Share2,
            tone: accentColor,
          };

  const TriggerIcon = triggerMeta.icon;

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(`kinetika://env/prod-iad?role=${shareRole.toLowerCase()}`);
    } catch {
      // Clipboard fallback in restricted contexts
    }
    setCopiedLink(true);
    setStatusNote(`Copied ${shareRole} invite token`);
    if (copyTimerRef.current) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => setCopiedLink(false), 1400);
  };

  return (
    <div
      ref={stageRef}
      className={`relative min-h-[390px] w-full max-w-[660px] overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Safe Stage Top Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#12151E] px-4 py-2.5 select-none">
        <div className="flex items-center gap-1 rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5">
          {VARIANT_OPTIONS.map((opt) => {
            const active = activeVariant === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setActiveVariant(opt.id);
                  setStatusNote(`Variant switched to ${opt.label}`);
                }}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#192338] text-[#ECEEF2]'
                    : 'text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <span className="font-mono text-[10.5px] text-[#636875]">{statusNote}</span>
      </div>

      {/* Bounded Stage Canvas */}
      <div className="relative flex min-h-[344px] flex-col items-center justify-center p-6 bg-[#0A0B0E]/60">
        <div className="mb-3 font-mono text-[10px] uppercase tracking-wider text-[#636875]">
          BOUNDED STAGE FRAME · ESC OR BACKDROP CLOSES
        </div>

        {/* Trigger Surface */}
        <button
          ref={triggerRef}
          type="button"
          onClick={() => {
            setStatusNote(`Morphed open (${activeVariant})`);
            runMorphTo(true);
          }}
          style={{
            opacity: isMounted ? Math.max(0, 1 - eased * 2.5) : 1,
            borderColor: hexToRgba(triggerMeta.tone, 0.35),
          }}
          className="group flex w-full max-w-[310px] items-center justify-between gap-3 rounded-xl border bg-[#141720] p-4 text-left shadow-lg transition-colors hover:bg-[#191E2B] cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#2A2F40] bg-[#161922]"
            >
              <TriggerIcon className="h-4.5 w-4.5" style={{ color: triggerMeta.tone }} strokeWidth={1.6} />
            </div>
            <div className="min-w-0">
              <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
                {triggerMeta.badge}
              </div>
              <div className="truncate text-[13px] font-semibold text-[#ECEEF2]">
                {triggerMeta.title}
              </div>
              <div className="truncate text-[11px] text-[#9499A6]">{triggerMeta.sub}</div>
            </div>
          </div>
          <ExternalLink
            className="h-4 w-4 shrink-0 text-[#636875] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#ECEEF2]"
            strokeWidth={1.5}
          />
        </button>
      </div>

      {/* Bounded Backdrop + Morphing Dialog Overlay */}
      {isMounted && (
        <div className="absolute inset-0 z-20 overflow-hidden">
          {/* Bounded Backdrop */}
          <div
            onClick={() => {
              setStatusNote('Closed via backdrop click');
              runMorphTo(false);
            }}
            style={{
              opacity: eased,
              backdropFilter: `blur(${(safeBlur * eased).toFixed(1)}px)`,
              backgroundColor: 'rgba(10, 11, 14, 0.68)',
            }}
            className="absolute inset-0 cursor-pointer"
          />

          {/* Morphing Dialog Frame */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label={triggerMeta.title}
            style={{
              left: `${curLeft.toFixed(1)}px`,
              top: `${curTop.toFixed(1)}px`,
              width: `${curW.toFixed(1)}px`,
              height: `${curH.toFixed(1)}px`,
              borderRadius: `${(12 + 2 * eased).toFixed(1)}px`,
            }}
            className="absolute overflow-hidden border border-[#2A2F40] bg-[#12151E] shadow-2xl"
          >
            <div
              style={{ opacity: contentOpacity }}
              className="flex h-full flex-col justify-between p-4"
            >
              {/* Dialog Header */}
              <div className="flex items-start justify-between gap-3 border-b border-[#1E2230] pb-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
                  >
                    <TriggerIcon className="h-4 w-4" style={{ color: triggerMeta.tone }} strokeWidth={1.6} />
                  </div>
                  <div>
                    <h3 className="text-[13.5px] font-semibold text-[#ECEEF2]">
                      {triggerMeta.title}
                    </h3>
                    <p className="font-mono text-[10.5px] text-[#636875]">
                      SCOPED OVERLAY · {safeDuration}ms MORPH
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close dialog"
                  onClick={() => {
                    setStatusNote('Closed via button');
                    runMorphTo(false);
                  }}
                  className="rounded-md p-1 text-[#636875] transition-colors hover:bg-[#1C202B] hover:text-[#ECEEF2] cursor-pointer"
                >
                  <X className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </div>

              {/* Variant Body */}
              {activeVariant === 'confirm' && (
                <div className="space-y-3 py-2">
                  <div className="flex items-start gap-2.5 rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-3 text-[12px] text-[#ECEEF2]">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" strokeWidth={1.6} />
                    <span>
                      Reverting <span className="font-mono text-[#F59E0B]">rev-4821</span> to{' '}
                      <span className="font-mono">rev-4819</span> drains 16 edge replicas across
                      us-east-1.
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                    <div className="rounded border border-[#1E2230] bg-[#0F1117] px-2.5 py-1.5 text-[#9499A6]">
                      ACTIVE: <span className="text-[#ECEEF2]">100% Canary</span>
                    </div>
                    <div className="rounded border border-[#1E2230] bg-[#0F1117] px-2.5 py-1.5 text-[#9499A6]">
                      TARGET: <span className="text-[#ECEEF2]">rev-4819</span>
                    </div>
                  </div>
                </div>
              )}

              {activeVariant === 'inspector' && (
                <div className="space-y-2.5 py-2">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded border border-[#1E2230] bg-[#0F1117] p-2">
                      <div className="text-[10px] text-[#636875]">CPU Load</div>
                      <div className="font-mono text-[13px] font-semibold tabular-nums text-[#ECEEF2]">
                        38.4%
                      </div>
                    </div>
                    <div className="rounded border border-[#1E2230] bg-[#0F1117] p-2">
                      <div className="text-[10px] text-[#636875]">Heap</div>
                      <div className="font-mono text-[13px] font-semibold tabular-nums text-[#ECEEF2]">
                        412 MB
                      </div>
                    </div>
                    <div className="rounded border border-[#1E2230] bg-[#0F1117] p-2">
                      <div className="text-[10px] text-[#636875]">Uptime</div>
                      <div className="font-mono text-[13px] font-semibold tabular-nums text-[#22C55E]">
                        14d 06h
                      </div>
                    </div>
                  </div>
                  <div className="rounded border border-[#1E2230] bg-[#0A0B0E] px-3 py-2 font-mono text-[11px] text-[#9499A6]">
                    digest: sha256:9f4c2a88e4a1f0 · healthy
                  </div>
                </div>
              )}

              {activeVariant === 'share' && (
                <div className="space-y-2.5 py-2">
                  <div className="flex items-center justify-between gap-2 rounded border border-[#1E2230] bg-[#0F1117] p-2">
                    <span className="flex items-center gap-1.5 text-[11.5px] text-[#9499A6]">
                      <Users className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Invite Role</span>
                    </span>
                    <div className="flex items-center gap-1">
                      {(['Viewer', 'Editor', 'Maintainer'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setShareRole(r)}
                          className={`rounded px-2 py-0.5 text-[10.5px] font-medium cursor-pointer ${
                            shareRole === r
                              ? 'bg-[#192338] text-[#ECEEF2]'
                              : 'text-[#636875] hover:text-[#ECEEF2]'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded border border-[#1E2230] bg-[#0A0B0E] px-2.5 py-1.5">
                    <span className="truncate font-mono text-[11px] text-[#9499A6]">
                      kinetika://env/prod-iad?role={shareRole.toLowerCase()}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyInvite}
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 text-[10.5px] text-[#ECEEF2] cursor-pointer"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.75} />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-2 border-t border-[#1E2230] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setStatusNote('Dismissed dialog');
                    runMorphTo(false);
                  }}
                  className="h-7 rounded-md border border-[#2A2F40] bg-[#161922] px-3 text-[11.5px] font-medium text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatusNote(
                      activeVariant === 'confirm'
                        ? 'Rollback dispatched to cluster'
                        : activeVariant === 'share'
                          ? `Invite policy saved (${shareRole})`
                          : 'Manifest verified',
                    );
                    runMorphTo(false);
                  }}
                  style={{
                    backgroundColor: activeVariant === 'confirm' ? '#F59E0B' : accentColor,
                    color: activeVariant === 'confirm' ? '#0A0B0E' : '#FFFFFF',
                  }}
                  className="h-7 rounded-md px-3 text-[11.5px] font-semibold transition-opacity hover:opacity-90 cursor-pointer"
                >
                  {activeVariant === 'confirm'
                    ? 'Confirm Rollback'
                    : activeVariant === 'share'
                      ? 'Save Policy'
                      : 'Done'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
