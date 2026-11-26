import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Aperture, RotateCw, ShieldCheck, Sparkles } from 'lucide-react';

export type FoilPalette = 'prismatic' | 'cobalt' | 'emerald';

export interface HolographicFoilBadgeProps {
  /** Collector pass classification title */
  title?: string;
  /** Primary holder or studio imprint printed on the pass */
  holderName?: string;
  /** Engraved verification serial identifier */
  serialCode?: string;
  /** Spectral diffraction grating color palette */
  foilPalette?: FoilPalette;
  /** Maximum CSS 3D pointer tilt angle in degrees */
  tiltMaxDeg?: number;
  /** Diffraction rainbow sheen & specular glare intensity */
  foilIntensity?: number;
  /** Accent color for optical emblem and engraved markings */
  accentColor?: string;
  /** Optional wrapper className */
  className?: string;
}

const PALETTE_GRADIENTS: Record<FoilPalette, string> = {
  prismatic:
    'linear-gradient(125deg, rgba(244,63,94,0.38) 0%, rgba(251,191,36,0.36) 22%, rgba(52,211,153,0.42) 45%, rgba(56,189,248,0.48) 68%, rgba(167,139,250,0.42) 86%, rgba(244,63,94,0.35) 100%)',
  cobalt:
    'linear-gradient(125deg, rgba(30,64,175,0.45) 0%, rgba(59,130,246,0.52) 32%, rgba(147,197,253,0.55) 54%, rgba(34,211,238,0.44) 76%, rgba(99,102,241,0.46) 100%)',
  emerald:
    'linear-gradient(125deg, rgba(6,95,70,0.45) 0%, rgba(16,185,129,0.5) 30%, rgba(110,231,183,0.52) 52%, rgba(56,189,248,0.45) 75%, rgba(52,211,153,0.46) 100%)',
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function finiteOr(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

function buildGuillochePaths(): string[] {
  const paths: string[] = [];
  const cx = 160;
  const cy = 96;
  const lobes = 12;

  for (let ring = 0; ring < 3; ring += 1) {
    const rBase = 34 + ring * 18;
    const amp = 5.5 + ring * 1.5;
    let d = '';
    const steps = 144;
    for (let i = 0; i <= steps; i += 1) {
      const t = (i / steps) * Math.PI * 2;
      const r = rBase + Math.sin(t * lobes + ring * 0.9) * amp;
      const x = (cx + Math.cos(t) * r).toFixed(2);
      const y = (cy + Math.sin(t) * r).toFixed(2);
      d += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
    }
    paths.push(`${d} Z`);
  }

  for (let w = 0; w < 4; w += 1) {
    let d = '';
    const y0 = 152 + w * 9;
    for (let x = 0; x <= 340; x += 6) {
      const y = y0 + Math.sin(x * 0.045 + w * 1.1) * 4.5;
      d += x === 0 ? `M ${x} ${y.toFixed(1)}` : ` L ${x} ${y.toFixed(1)}`;
    }
    paths.push(d);
  }

  return paths;
}

export const HolographicFoilBadge: React.FC<HolographicFoilBadgeProps> = ({
  title = 'OPTIC // 07',
  holderName = 'KINETIKA LABS',
  serialCode = 'KTK-7049-DIFF',
  foilPalette = 'prismatic',
  tiltMaxDeg = 16,
  foilIntensity = 0.85,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const cardHostRef = useRef<HTMLDivElement | null>(null);
  const tiltLayerRef = useRef<HTMLDivElement | null>(null);
  const sheenFrontRef = useRef<HTMLDivElement | null>(null);
  const sheenBackRef = useRef<HTMLDivElement | null>(null);
  const glareFrontRef = useRef<HTMLDivElement | null>(null);
  const glareBackRef = useRef<HTMLDivElement | null>(null);

  const [flipped, setFlipped] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const safeTiltMax = clamp(finiteOr(tiltMaxDeg, 16), 0, 28);
  const safeIntensity = clamp(finiteOr(foilIntensity, 0.85), 0, 1.2);

  const propsRef = useRef({
    tiltMaxDeg: safeTiltMax,
    foilIntensity: safeIntensity,
    reducedMotion,
  });

  propsRef.current = {
    tiltMaxDeg: safeTiltMax,
    foilIntensity: safeIntensity,
    reducedMotion,
  };

  const motionRef = useRef({
    nx: 0.5,
    ny: 0.5,
    targetNx: 0.5,
    targetNy: 0.5,
    active: false,
    energy: 0,
  });

  const guillochePaths = useMemo(() => buildGuillochePaths(), []);

  useEffect(() => {
    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    setReducedMotion(Boolean(mq?.matches));
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq?.addEventListener('change', onChange);
    return () => mq?.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const applyVisuals = () => {
      const m = motionRef.current;
      const cur = propsRef.current;
      const tiltEl = tiltLayerRef.current;
      if (!tiltEl) return;

      const rx = cur.reducedMotion ? 0 : (0.5 - m.ny) * 2 * cur.tiltMaxDeg * m.energy;
      const ry = cur.reducedMotion ? 0 : (m.nx - 0.5) * 2 * cur.tiltMaxDeg * m.energy;
      tiltEl.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;

      const bgPosX = (m.nx * 100).toFixed(1);
      const bgPosY = (m.ny * 100).toFixed(1);
      const foilOpacity = clamp(
        cur.foilIntensity * (0.28 + 0.62 * m.energy),
        0,
        0.95,
      ).toFixed(3);

      [sheenFrontRef.current, sheenBackRef.current].forEach((el) => {
        if (!el) return;
        el.style.backgroundPosition = `${bgPosX}% ${bgPosY}%`;
        el.style.opacity = foilOpacity;
      });

      const glareOpacity = clamp(cur.foilIntensity * 0.42 * m.energy, 0, 0.5).toFixed(3);
      const glareGrad = `radial-gradient(circle at ${bgPosX}% ${bgPosY}%, rgba(255,255,255,0.85) 0%, rgba(236,238,242,0.18) 28%, transparent 62%)`;
      [glareFrontRef.current, glareBackRef.current].forEach((el) => {
        if (!el) return;
        el.style.backgroundImage = glareGrad;
        el.style.opacity = glareOpacity;
      });
    };

    const tick = (now: number) => {
      rafId = 0;
      if (document.hidden) return;
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0, Math.min(finiteOr(rawDt, 0.016), 0.05));

      const m = motionRef.current;
      const cur = propsRef.current;
      const targetEnergy = m.active ? 1 : 0;
      const targetNx = m.active ? m.targetNx : 0.5;
      const targetNy = m.active ? m.targetNy : 0.5;

      if (cur.reducedMotion) {
        m.nx = targetNx;
        m.ny = targetNy;
        m.energy = targetEnergy;
      } else {
        const smooth = 1 - Math.exp(-12 * Math.max(dt, 0.001));
        m.nx += (targetNx - m.nx) * smooth;
        m.ny += (targetNy - m.ny) * smooth;
        m.energy += (targetEnergy - m.energy) * smooth;
      }

      applyVisuals();

      const settled =
        Math.abs(targetNx - m.nx) < 0.002 &&
        Math.abs(targetNy - m.ny) < 0.002 &&
        Math.abs(targetEnergy - m.energy) < 0.004;

      if (!settled && !cur.reducedMotion && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const kick = () => {
      if (document.hidden) return;
      if (propsRef.current.reducedMotion) {
        motionRef.current.nx = motionRef.current.active ? motionRef.current.targetNx : 0.5;
        motionRef.current.ny = motionRef.current.active ? motionRef.current.targetNy : 0.5;
        motionRef.current.energy = motionRef.current.active ? 1 : 0;
        applyVisuals();
        return;
      }
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const host = cardHostRef.current;
    if (!host) return undefined;

    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      const ny = clamp((e.clientY - rect.top) / rect.height, 0, 1);
      if (!Number.isFinite(nx) || !Number.isFinite(ny)) return;
      motionRef.current.targetNx = nx;
      motionRef.current.targetNy = ny;
      motionRef.current.active = true;
      kick();
    };

    const onPointerLeave = () => {
      motionRef.current.active = false;
      kick();
    };

    const onVisibilityChange = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    host.addEventListener('pointermove', onPointerMove);
    host.addEventListener('pointerenter', onPointerMove);
    host.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);

    applyVisuals();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerenter', onPointerMove);
      host.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const paletteGradient = PALETTE_GRADIENTS[foilPalette] ?? PALETTE_GRADIENTS.prismatic;

  return (
    <div className={`flex w-full flex-col items-center justify-center py-2 ${className}`}>
      <div
        ref={cardHostRef}
        className="w-full max-w-[380px] select-none"
        style={{ perspective: '1100px' }}
      >
        <div
          ref={tiltLayerRef}
          className="relative w-full"
          style={{ transformStyle: 'preserve-3d' }}
        >
          <div
            onClick={() => setFlipped((f) => !f)}
            role="button"
            tabIndex={0}
            aria-pressed={flipped}
            aria-label="Holographic diffraction collector pass, click to flip front and back"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlipped((f) => !f);
              }
            }}
            className="relative h-[230px] w-full cursor-pointer rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            style={{
              transformStyle: 'preserve-3d',
              transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
              transition: reducedMotion
                ? 'none'
                : 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* FRONT FACE */}
            <div
              className="absolute inset-0 overflow-hidden rounded-2xl border border-[#2A2F40] bg-[#0F1117] p-5 shadow-2xl"
              style={{ backfaceVisibility: 'hidden' }}
            >
              {/* Micro-Guilloche SVG Engraving */}
              <svg
                viewBox="0 0 340 200"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
                aria-hidden="true"
              >
                {guillochePaths.map((d, idx) => (
                  <path
                    key={`g-front-${idx}`}
                    d={d}
                    fill="none"
                    stroke={idx < 3 ? accentColor : '#636875'}
                    strokeOpacity={idx < 3 ? 0.5 : 0.35}
                    strokeWidth="0.7"
                  />
                ))}
              </svg>

              {/* Diffraction Grating Foil Layer */}
              <div
                ref={sheenFrontRef}
                className="pointer-events-none absolute inset-0 mix-blend-screen"
                style={{
                  backgroundImage: `${paletteGradient}, repeating-linear-gradient(125deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 6px)`,
                  backgroundSize: '220% 220%, 100% 100%',
                  opacity: 0.25,
                }}
              />

              {/* Specular Glare Spotlight */}
              <div
                ref={glareFrontRef}
                className="pointer-events-none absolute inset-0 mix-blend-overlay"
                style={{ opacity: 0 }}
              />

              <div className="relative z-10 flex h-full flex-col justify-between">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#9499A6]">
                      {title}
                    </span>
                    <div className="mt-1 text-[16px] font-semibold tracking-tight text-[#ECEEF2]">
                      {holderName}
                    </div>
                  </div>

                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2A2F40] bg-[#161922]/85">
                    <Aperture className="h-4.5 w-4.5" style={{ color: accentColor }} strokeWidth={1.6} />
                  </div>
                </div>

                {/* Central Optical Crest Seal */}
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#2A2F40] bg-[#0A0B0E]/80">
                    <Sparkles className="h-4 w-4 text-[#ECEEF2]" strokeWidth={1.5} />
                  </div>
                  <div className="space-y-0.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#9499A6]">
                      Diffraction Foil // Class I
                    </div>
                    <div className="font-mono text-[11px] text-[#ECEEF2]">
                      400 - 700nm Grating Pitch
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#1E2230] pt-3">
                  <span className="font-mono text-[11px] tracking-wider text-[#9499A6] tabular-nums">
                    {serialCode}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#ECEEF2]">
                    <RotateCw className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
                    <span>Flip Back</span>
                  </span>
                </div>
              </div>
            </div>

            {/* BACK FACE */}
            <div
              className="absolute inset-0 overflow-hidden rounded-2xl border border-[#2A2F40] bg-[#0B0D13] shadow-2xl"
              style={{
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
              }}
            >
              {/* Security Hologram Magnetic Stripe */}
              <div className="mt-5 h-10 w-full border-y border-[#2A2F40] bg-[#161922] relative overflow-hidden">
                <div
                  ref={sheenBackRef}
                  className="pointer-events-none absolute inset-0 mix-blend-screen"
                  style={{
                    backgroundImage: `${paletteGradient}, repeating-linear-gradient(90deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 3px, transparent 3px, transparent 7px)`,
                    backgroundSize: '220% 220%, 100% 100%',
                    opacity: 0.45,
                  }}
                />
                <div className="relative z-10 flex h-full items-center justify-between px-5 font-mono text-[10px] tracking-[0.22em] text-[#ECEEF2]/85">
                  <span>HOLO-AUTH</span>
                  <span>VERIFIED</span>
                </div>
              </div>

              <div
                ref={glareBackRef}
                className="pointer-events-none absolute inset-0 mix-blend-overlay"
                style={{ opacity: 0 }}
              />

              <div className="relative z-10 flex h-[calc(100%-60px)] flex-col justify-between p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#636875]">
                      Optical Checksum
                    </div>
                    <div className="font-mono text-[11.5px] text-[#ECEEF2] tabular-nums">
                      {serialCode} // 0x7F4A
                    </div>
                  </div>

                  {/* Calibration barcode matrix */}
                  <div className="flex items-center gap-0.5 rounded border border-[#1E2230] bg-[#0A0B0E] px-2 py-1.5">
                    {[12, 20, 8, 18, 10, 22, 14, 9, 19, 13].map((hVal, idx) => (
                      <span
                        key={`bar-${idx}`}
                        className="w-[2px] rounded-xs bg-[#9499A6]"
                        style={{ height: `${hVal}px`, opacity: idx % 2 === 0 ? 0.9 : 0.45 }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#1E2230] pt-3">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-[#22C55E]">
                    <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.7} />
                    <span>Micro-Guilloche Sealed</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#9499A6]">
                    <RotateCw className="h-3 w-3" strokeWidth={1.6} />
                    <span>Flip Front</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
