import React, { useEffect, useRef, useState } from 'react';
import { Activity, Cpu, ShieldCheck, Zap } from 'lucide-react';

export interface ChromaCardProps {
  /** Rotational velocity multiplier for the conic border highlight */
  borderSpeed?: number;
  /** Intensity of the iridescent edge sheen and corner aura (0.1 to 1) */
  glowIntensity?: number;
  /** Outer corner radius in pixels */
  borderRadius?: number;
  /** Primary accent color integrated into the conic and pointer edge sheen */
  accentColor?: string;
  /** Optional custom content inside the dark hardware shell */
  children?: React.ReactNode;
  /** Optional outer container className */
  className?: string;
}

type PowerProfile = 'Standard' | 'Turbo' | 'Eco';

const POWER_TELEMETRY: Record<
  PowerProfile,
  { clock: string; temp: string; power: string; load: number }
> = {
  Standard: { clock: '4.40 GHz', temp: '51 C', power: '42 W', load: 64 },
  Turbo: { clock: '5.35 GHz', temp: '67 C', power: '78 W', load: 92 },
  Eco: { clock: '3.10 GHz', temp: '38 C', power: '18 W', load: 31 },
};

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const ChromaCard: React.FC<ChromaCardProps> = ({
  borderSpeed = 1.0,
  glowIntensity = 0.6,
  borderRadius = 14,
  accentColor = '#3B82F6',
  children,
  className = '',
}) => {
  const [profile, setProfile] = useState<PowerProfile>('Standard');

  const cardRef = useRef<HTMLDivElement | null>(null);
  const conicRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);
  const surfaceGlintRef = useRef<HTMLDivElement | null>(null);
  const haloRef = useRef<HTMLDivElement | null>(null);

  const borderSpeedRef = useRef<number>(borderSpeed);
  const glowRef = useRef<number>(glowIntensity);
  const accentRef = useRef<string>(accentColor);

  useEffect(() => {
    borderSpeedRef.current = borderSpeed;
    glowRef.current = glowIntensity;
    accentRef.current = accentColor;
  }, [borderSpeed, glowIntensity, accentColor]);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return undefined;

    let reduced = prefersReducedMotion();
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
    };
    mql?.addEventListener('change', onMotionChange);

    const state = {
      angle: 35,
      rx: 0,
      ry: 0,
      vx: 0,
      vy: 0,
      targetRx: 0,
      targetRy: 0,
      px: 50,
      py: 50,
      targetPx: 50,
      targetPy: 50,
      hover: 0,
      targetHover: 0,
    };

    const applyVisuals = () => {
      const glow = Math.max(0.05, Math.min(1.2, glowRef.current));
      const accent = accentRef.current;

      card.style.transform = `rotateX(${state.rx.toFixed(3)}deg) rotateY(${state.ry.toFixed(3)}deg)`;

      if (conicRef.current) {
        const edgeOpacity = Math.min(1, 0.35 + glow * 0.55 + state.hover * 0.15);
        conicRef.current.style.opacity = edgeOpacity.toFixed(3);
        conicRef.current.style.background = `conic-gradient(from ${state.angle.toFixed(2)}deg, transparent 0deg, ${accent} 38deg, rgba(236, 238, 242, 0.65) 56deg, rgba(129, 140, 248, 0.55) 78deg, transparent 122deg, transparent 210deg, rgba(96, 165, 250, 0.52) 252deg, ${accent} 282deg, transparent 330deg)`;
      }

      if (sheenRef.current) {
        const sheenOpacity = Math.min(1, glow * (0.28 + state.hover * 0.72));
        sheenRef.current.style.opacity = sheenOpacity.toFixed(3);
        sheenRef.current.style.background = `radial-gradient(230px circle at ${state.px.toFixed(1)}% ${state.py.toFixed(1)}%, rgba(236, 238, 242, 0.78) 0%, ${accent} 34%, rgba(99, 102, 241, 0.45) 62%, transparent 82%)`;
      }

      if (surfaceGlintRef.current) {
        const glintAlpha = glow * (0.04 + state.hover * 0.12);
        surfaceGlintRef.current.style.background = `radial-gradient(260px circle at ${state.px.toFixed(1)}% ${state.py.toFixed(1)}%, rgba(236, 238, 242, ${glintAlpha.toFixed(3)}) 0%, transparent 70%)`;
      }

      if (haloRef.current) {
        const haloOpacity = Math.min(0.45, glow * (0.14 + state.hover * 0.22));
        haloRef.current.style.opacity = haloOpacity.toFixed(3);
      }
    };

    applyVisuals();

    const onPointerEnter = () => {
      state.targetHover = 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = card.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

      state.targetPx = nx * 100;
      state.targetPy = ny * 100;
      state.targetHover = 1;

      if (!reduced) {
        state.targetRy = (nx - 0.5) * 11;
        state.targetRx = (0.5 - ny) * 11;
      }
    };

    const onPointerLeave = () => {
      state.targetHover = 0;
      state.targetRx = 0;
      state.targetRy = 0;
      state.targetPx = 50;
      state.targetPy = 50;
    };

    card.addEventListener('pointerenter', onPointerEnter);
    card.addEventListener('pointermove', onPointerMove);
    card.addEventListener('pointerleave', onPointerLeave);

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

      const stepScale = Number.isFinite(dt) && dt > 0 ? Math.min(2, dt * 60) : 1;

      if (!reduced) {
        const speed = Math.max(0, borderSpeedRef.current);
        state.angle = (state.angle + dt * 58 * speed * (1 + state.hover * 0.45)) % 360;
      } else {
        state.targetRx = 0;
        state.targetRy = 0;
      }

      const stiffness = 0.14 * stepScale;
      const damping = Math.pow(0.76, stepScale);
      state.vx = (state.vx + (state.targetRx - state.rx) * stiffness) * damping;
      state.vy = (state.vy + (state.targetRy - state.ry) * stiffness) * damping;
      state.rx += state.vx;
      state.ry += state.vy;

      const lerp = 1 - Math.pow(0.84, stepScale);
      state.px += (state.targetPx - state.px) * lerp;
      state.py += (state.targetPy - state.py) * lerp;
      state.hover += (state.targetHover - state.hover) * lerp;

      applyVisuals();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      mql?.removeEventListener('change', onMotionChange);
      card.removeEventListener('pointerenter', onPointerEnter);
      card.removeEventListener('pointermove', onPointerMove);
      card.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  const clampedRadius = Math.max(4, Math.min(28, borderRadius));
  const innerRadius = Math.max(2, clampedRadius - 1.5);
  const telemetry = POWER_TELEMETRY[profile];

  return (
    <div
      className={`relative flex w-full max-w-[408px] items-center justify-center py-3 select-none ${className}`}
      style={{ perspective: '960px' }}
    >
      {/* Subtle Ambient Aura */}
      <div
        ref={haloRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 blur-2xl"
        style={{
          borderRadius: `${clampedRadius}px`,
          background: `radial-gradient(circle at 50% 50%, ${accentColor}55, transparent 72%)`,
        }}
      />

      {/* Interactive 3D Card Shell */}
      <div
        ref={cardRef}
        className="relative w-full overflow-hidden p-[1.5px] shadow-[0_22px_54px_rgba(0,0,0,0.72)] will-change-transform"
        style={{
          borderRadius: `${clampedRadius}px`,
          backgroundColor: '#1E2230',
        }}
      >
        {/* Rotating Conic Edge Highlight */}
        <div
          ref={conicRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ borderRadius: `${clampedRadius}px` }}
        />

        {/* Pointer-Reactive Iridescent Border Sheen */}
        <div
          ref={sheenRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ borderRadius: `${clampedRadius}px` }}
        />

        {/* Recessed Hardware Surface */}
        <div
          className="relative overflow-hidden bg-gradient-to-b from-[#11141D] to-[#0B0D12] p-5"
          style={{ borderRadius: `${innerRadius}px` }}
        >
          {/* Subtle Dot Grid Texture */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage: 'radial-gradient(#2A2F40 1px, transparent 1px)',
              backgroundSize: '14px 14px',
            }}
          />

          {/* Surface Specular Glint */}
          <div
            ref={surfaceGlintRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          />

          <div className="relative z-10">
            {children ?? (
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2A2F40] bg-[#161922]"
                      style={{ boxShadow: `inset 0 1px 0 rgba(236, 238, 242, 0.08)` }}
                    >
                      <Cpu className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.5} />
                    </span>
                    <div>
                      <div className="font-mono text-[10px] tracking-wider text-[#636875]">
                        CHROMACORE // REV-4
                      </div>
                      <h3 className="text-[14.5px] font-semibold tracking-tight text-[#ECEEF2]">
                        Neural Tensor Node
                      </h3>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2A2F40] bg-[#161922] px-2.5 py-0.5 font-mono text-[10px] text-[#ECEEF2]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                    ONLINE
                  </span>
                </div>

                {/* Power Profile Switcher */}
                <div className="grid grid-cols-3 gap-1 rounded-md border border-[#1E2230] bg-[#0A0B0E] p-1">
                  {(['Standard', 'Turbo', 'Eco'] as PowerProfile[]).map((mode) => {
                    const active = profile === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setProfile(mode)}
                        className={`rounded px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                          active ? 'text-[#ECEEF2]' : 'text-[#636875] hover:text-[#9499A6]'
                        }`}
                        style={
                          active
                            ? {
                                backgroundColor: '#161922',
                                boxShadow: `inset 0 0 0 1px ${accentColor}66`,
                              }
                            : undefined
                        }
                      >
                        {mode}
                      </button>
                    );
                  })}
                </div>

                {/* Telemetry Readout Cells */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-md border border-[#1E2230] bg-[#0D0F16] px-2.5 py-2">
                    <div className="font-mono text-[9.5px] text-[#636875]">CLOCK</div>
                    <div className="mt-0.5 font-mono text-[12.5px] font-semibold tabular-nums text-[#ECEEF2]">
                      {telemetry.clock}
                    </div>
                  </div>
                  <div className="rounded-md border border-[#1E2230] bg-[#0D0F16] px-2.5 py-2">
                    <div className="font-mono text-[9.5px] text-[#636875]">TEMP</div>
                    <div className="mt-0.5 font-mono text-[12.5px] font-semibold tabular-nums text-[#ECEEF2]">
                      {telemetry.temp}
                    </div>
                  </div>
                  <div className="rounded-md border border-[#1E2230] bg-[#0D0F16] px-2.5 py-2">
                    <div className="font-mono text-[9.5px] text-[#636875]">DRAW</div>
                    <div className="mt-0.5 font-mono text-[12.5px] font-semibold tabular-nums text-[#ECEEF2]">
                      {telemetry.power}
                    </div>
                  </div>
                </div>

                {/* Utilization Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="flex items-center gap-1.5 text-[#9499A6]">
                      <Activity className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
                      <span>CORE UTILIZATION</span>
                    </span>
                    <span className="tabular-nums text-[#ECEEF2]">{telemetry.load}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#161922]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${telemetry.load}%`,
                        backgroundColor: accentColor,
                      }}
                    />
                  </div>
                </div>

                {/* Footer Hardware Signature */}
                <div className="flex items-center justify-between border-t border-[#1E2230] pt-3 text-[11px] text-[#636875]">
                  <span className="flex items-center gap-1.5 font-mono">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
                    <span>SN-8840-KNT</span>
                  </span>
                  <span className="flex items-center gap-1 font-mono" style={{ color: accentColor }}>
                    <Zap className="h-3 w-3" strokeWidth={1.5} />
                    <span>{profile.toUpperCase()}</span>
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
