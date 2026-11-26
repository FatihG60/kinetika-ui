import React, { useEffect, useRef, useState } from 'react';
import { Activity, ArrowRight, Check, Copy, Cpu, Terminal } from 'lucide-react';

export interface HeroSplitShowcaseProps {
  /** Primary editorial display headline in the left hero column */
  headline?: string;
  /** Supporting subheadline paragraph beneath the headline */
  subheadline?: string;
  /** Label for the single cobalt primary action CTA */
  ctaLabel?: string;
  /** Toggles the monochrome vector partner trust strip below the CTA */
  showTrustStrip?: boolean;
  /** Primary accent color used for CTA, active tabs, and 3D rim highlights */
  accentColor?: string;
  /** Optional callback fired when the primary CTA button is clicked */
  onCtaClick?: () => void;
  /** Optional outer container className */
  className?: string;
}

type PreviewMode = 'telemetry' | 'shader' | 'deploy';

const TELEMETRY_BARS = [
  { region: 'us-east-1', rtt: '1.4 ms', loadPct: 86 },
  { region: 'eu-central-1', rtt: '3.1 ms', loadPct: 71 },
  { region: 'ap-northeast-1', rtt: '4.8 ms', loadPct: 62 },
];

const SHADER_PASSES = [
  { id: 'fbm', label: 'Domain-Warped FBM', costMs: 0.19, defaultOn: true },
  { id: 'fresnel', label: 'Fresnel Edge Rim', costMs: 0.11, defaultOn: true },
  { id: 'dpr', label: 'DPR 2.0 Budget Cap', costMs: 0.08, defaultOn: true },
];

const CLI_COMMAND = 'npx kinetika@latest add pricing-matrix bento-grid';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return `rgba(59, 130, 246, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getContrastText(hex: string): string {
  const clean = hex.trim().replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return '#FFFFFF';
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.62 ? '#0A0B0E' : '#FFFFFF';
}

export const HeroSplitShowcase: React.FC<HeroSplitShowcaseProps> = ({
  headline = 'Motion primitives engineered for production telemetry',
  subheadline = 'Ship deterministic spring physics, GPU-composited shaders, and zero-dependency React 19 interface blocks calibrated for dark operate-mode consoles.',
  ctaLabel = 'Deploy Studio Kit',
  showTrustStrip = true,
  accentColor = '#3B82F6',
  onCtaClick,
  className = '',
}) => {
  const [mode, setMode] = useState<PreviewMode>('telemetry');
  const [ctaTriggered, setCtaTriggered] = useState<boolean>(false);
  const [shaderActive, setShaderActive] = useState<Record<string, boolean>>({
    fbm: true,
    fresnel: true,
    dpr: true,
  });
  const [copiedCli, setCopiedCli] = useState<boolean>(false);
  const [deployVerified, setDeployVerified] = useState<boolean>(false);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);
  const ctaTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (ctaTimerRef.current !== null) window.clearTimeout(ctaTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return undefined;

    let reduced = prefersReducedMotion();
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
      if (reduced) {
        panel.style.transform = 'rotateX(0deg) rotateY(0deg)';
      }
    };
    mql?.addEventListener('change', onMotionChange);

    const state = {
      rx: 0,
      ry: 0,
      targetRx: 0,
      targetRy: 0,
      px: 50,
      py: 35,
      hover: 0,
      targetHover: 0,
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = panel.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      state.px = nx * 100;
      state.py = ny * 100;
      state.targetHover = 1;
      if (!reduced) {
        state.targetRy = (nx - 0.5) * 8;
        state.targetRx = (0.5 - ny) * 8;
      }
    };

    const onPointerLeave = () => {
      state.targetRx = 0;
      state.targetRy = 0;
      state.targetHover = 0;
    };

    panel.addEventListener('pointermove', onPointerMove);
    panel.addEventListener('pointerleave', onPointerLeave);

    let rafId = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
        return;
      }
      if (lastTime === 0) {
        lastTime = now;
        rafId = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const damp = 1 - Math.exp(-12 * dt);
      state.rx += (state.targetRx - state.rx) * damp;
      state.ry += (state.targetRy - state.ry) * damp;
      state.hover += (state.targetHover - state.hover) * damp;

      if (!reduced) {
        panel.style.transform = `rotateX(${state.rx.toFixed(3)}deg) rotateY(${state.ry.toFixed(3)}deg)`;
      }

      if (sheenRef.current) {
        sheenRef.current.style.opacity = (0.25 + state.hover * 0.55).toFixed(3);
        sheenRef.current.style.background = `radial-gradient(280px circle at ${state.px.toFixed(1)}% ${state.py.toFixed(1)}%, ${hexToRgba(accentColor, 0.14)}, transparent 72%)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    const onVisibility = () => {
      if (!document.hidden) lastTime = 0;
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(rafId);
      panel.removeEventListener('pointermove', onPointerMove);
      panel.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      mql?.removeEventListener('change', onMotionChange);
    };
  }, [accentColor]);

  const activeBudgetMs = SHADER_PASSES.reduce(
    (sum, p) => (shaderActive[p.id] ? sum + p.costMs : sum),
    0,
  );

  const handleCopyCli = async () => {
    try {
      await navigator.clipboard.writeText(CLI_COMMAND);
      setCopiedCli(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedCli(false), 1400);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  const ctaTextColor = getContrastText(accentColor);

  return (
    <section
      className={`@container w-full overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] p-5 @[640px]:p-8 ${className}`}
    >
      <div className="grid grid-cols-1 items-center gap-7 @[740px]:grid-cols-12 @[740px]:gap-8">
        {/* Left Column: Sharp Typography + Single Cobalt CTA + Trust Strip */}
        <div className="@[740px]:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#2A2F40] bg-[#161922] px-3 py-1 font-mono text-[10.5px] text-[#9499A6]">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor: accentColor,
                boxShadow: `0 0 8px ${accentColor}`,
              }}
            />
            <span>KINETIKA V5.0 // OPERATE RUNTIME</span>
          </div>

          <h1 className="mt-4 text-[26px] font-semibold leading-[1.14] tracking-tight text-[#ECEEF2] @[640px]:text-[34px]">
            {headline}
          </h1>

          <p className="mt-3.5 max-w-xl text-[13.5px] leading-relaxed text-[#9499A6]">
            {subheadline}
          </p>

          {/* Single Cobalt Primary CTA */}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setCtaTriggered(true);
                onCtaClick?.();
                if (ctaTimerRef.current !== null) window.clearTimeout(ctaTimerRef.current);
                ctaTimerRef.current = window.setTimeout(() => setCtaTriggered(false), 1500);
              }}
              className="group inline-flex h-10 items-center gap-2 rounded-lg px-5 text-[13px] font-medium transition-all duration-150 cursor-pointer"
              style={{
                backgroundColor: accentColor,
                color: ctaTextColor,
                boxShadow: `0 10px 24px -10px ${hexToRgba(accentColor, 0.7)}`,
              }}
            >
              <span>{ctaTriggered ? 'Runtime Staged' : ctaLabel}</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                strokeWidth={1.75}
              />
            </button>

            <span className="font-mono text-[11px] tabular-nums text-[#636875]">
              React 19.0 / Strict TS / 0 deps
            </span>
          </div>

          {/* Monochrome Vector Trust Strip */}
          {showTrustStrip && (
            <div className="mt-7 border-t border-[#1E2230] pt-5">
              <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
                Verified Production Stacks
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[#636875]">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#9499A6]">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <polygon points="8,1 15,8 8,15 1,8" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                  VORTEX
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#9499A6]">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.4" />
                    <circle cx="8" cy="8" r="2" fill="currentColor" />
                  </svg>
                  CHRONO
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#9499A6]">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <rect x="2" y="2" width="5" height="5" stroke="currentColor" strokeWidth="1.4" />
                    <rect x="9" y="9" width="5" height="5" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                  AXION
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#9499A6]">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M2 12L8 3L14 12H2Z" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                  STRATA
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Live Interactive CSS-3D Mode-Switching Panel */}
        <div
          className="@[740px]:col-span-6"
          style={{ perspective: '1100px' }}
        >
          <div
            ref={panelRef}
            className="relative overflow-hidden rounded-xl border border-[#2A2F40] bg-[#0F1117] shadow-2xl will-change-transform"
          >
            {/* Dynamic Pointer Sheen */}
            <div
              ref={sheenRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10"
              style={{ opacity: 0.25 }}
            />

            {/* Panel Chrome & Mode Switcher */}
            <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0C0E14] px-4 py-2.5">
              <div className="flex items-center gap-1.5 font-mono text-[10.5px] text-[#9499A6]">
                <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                <span>LIVE WORKBENCH</span>
              </div>

              <div
                role="tablist"
                aria-label="Preview panel mode"
                className="flex items-center gap-1 rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5"
              >
                {(
                  [
                    { id: 'telemetry', label: 'Telemetry', icon: Activity },
                    { id: 'shader', label: 'Shader', icon: Cpu },
                    { id: 'deploy', label: 'Deploy', icon: Terminal },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setMode(tab.id)}
                      className="inline-flex items-center gap-1 rounded px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active ? '#161922' : 'transparent',
                        color: active ? '#ECEEF2' : '#636875',
                        boxShadow: active
                          ? `inset 0 0 0 1px ${hexToRgba(accentColor, 0.45)}`
                          : 'none',
                      }}
                    >
                      <Icon
                        className="h-3 w-3"
                        style={{ color: active ? accentColor : '#636875' }}
                        strokeWidth={1.5}
                      />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Panel Body */}
            <div className="relative z-20 min-h-[250px] p-4 @[640px]:p-5">
              {mode === 'telemetry' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3">
                      <div className="font-mono text-[10px] text-[#636875]">FRAME TIMING</div>
                      <div className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-[#ECEEF2]">
                        0.38 <span className="text-[12px] text-[#9499A6]">ms</span>
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3">
                      <div className="font-mono text-[10px] text-[#636875]">COMPOSITOR</div>
                      <div
                        className="mt-1 font-mono text-[20px] font-semibold tabular-nums"
                        style={{ color: accentColor }}
                      >
                        120 <span className="text-[12px] text-[#9499A6]">Hz</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3.5">
                    <div className="flex items-center justify-between font-mono text-[10px] text-[#636875]">
                      <span>REGIONAL EDGE RTT</span>
                      <span>P50 / LOAD</span>
                    </div>
                    {TELEMETRY_BARS.map((bar) => (
                      <div key={bar.region} className="space-y-1">
                        <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                          <span className="text-[#ECEEF2]">{bar.region}</span>
                          <span className="text-[#9499A6]">{bar.rtt}</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#161922]">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${bar.loadPct}%`,
                              backgroundColor: accentColor,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {mode === 'shader' && (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between rounded-lg border border-[#1E2230] bg-[#0A0B0E] px-3.5 py-2.5">
                    <span className="font-mono text-[11px] text-[#9499A6]">
                      COMPUTED GPU BUDGET
                    </span>
                    <span
                      className="font-mono text-[14px] font-semibold tabular-nums"
                      style={{ color: accentColor }}
                    >
                      {activeBudgetMs.toFixed(2)} ms / 16.6 ms
                    </span>
                  </div>

                  <div className="space-y-2">
                    {SHADER_PASSES.map((pass) => {
                      const on = Boolean(shaderActive[pass.id]);
                      return (
                        <button
                          key={pass.id}
                          type="button"
                          onClick={() =>
                            setShaderActive((prev) => ({
                              ...prev,
                              [pass.id]: !prev[pass.id],
                            }))
                          }
                          className="flex w-full items-center justify-between rounded-lg border border-[#1E2230] bg-[#0A0B0E] px-3.5 py-2.5 text-left transition-colors hover:border-[#2A2F40] cursor-pointer"
                        >
                          <div>
                            <div className="text-[12.5px] font-medium text-[#ECEEF2]">
                              {pass.label}
                            </div>
                            <div className="font-mono text-[10px] tabular-nums text-[#636875]">
                              +{pass.costMs.toFixed(2)} ms shader pass
                            </div>
                          </div>
                          <span
                            className="rounded border px-2 py-0.5 font-mono text-[10px]"
                            style={{
                              borderColor: on ? hexToRgba(accentColor, 0.55) : '#2A2F40',
                              backgroundColor: on ? hexToRgba(accentColor, 0.14) : '#161922',
                              color: on ? accentColor : '#636875',
                            }}
                          >
                            {on ? 'ACTIVE' : 'BYPASS'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {mode === 'deploy' && (
                <div className="space-y-3.5">
                  <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] text-[#636875]">CLI INSTALL</span>
                      <button
                        type="button"
                        onClick={handleCopyCli}
                        className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] text-[#ECEEF2] hover:border-[#3B82F6] cursor-pointer"
                      >
                        {copiedCli ? (
                          <>
                            <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.75} />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="mt-2 overflow-x-auto font-mono text-[11px] text-[#ECEEF2]">
                      $ {CLI_COMMAND}
                    </pre>
                  </div>

                  <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3 font-mono text-[11px] leading-relaxed text-[#9499A6]">
                    <div>[ok] Resolved React 19 peer types</div>
                    <div>[ok] Verified 0 runtime motion dependencies</div>
                    <div className="mt-1 flex items-center justify-between border-t border-[#1E2230] pt-2">
                      <span className="text-[#ECEEF2]">
                        {deployVerified ? 'Bundle verified: 11.4 KB gzip' : 'Ready to verify build'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDeployVerified((v) => !v)}
                        className="rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 text-[10px] text-[#ECEEF2] hover:border-[#3B82F6] cursor-pointer"
                      >
                        {deployVerified ? 'Verified' : 'Run Check'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
