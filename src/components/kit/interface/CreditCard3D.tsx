import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, RotateCw, ShieldCheck, Wifi } from 'lucide-react';

export type CreditCardTier = 'Obsidian' | 'Titanium' | 'Cobalt';

export interface CreditCard3DProps {
  /** Cardholder name printed on the front lower band */
  holderName?: string;
  /** Anodized metallic finish tier */
  cardTier?: CreditCardTier;
  /** Maximum tilt deflection angle in degrees along X and Y axes */
  maxTilt?: number;
  /** Holographic specular foil reflection opacity (0 to 0.6) */
  foilOpacity?: number;
  /** Accent highlight color for chip bezel, edge sheen, and active tier mark */
  accentColor?: string;
  /** Optional outer wrapper className */
  className?: string;
}

interface TierVisualConfig {
  label: string;
  frontSurface: string;
  backSurface: string;
  borderTint: string;
  tagBg: string;
  lastFour: string;
}

const TIER_CONFIGS: Record<CreditCardTier, TierVisualConfig> = {
  Obsidian: {
    label: 'OBSIDIAN',
    frontSurface: 'linear-gradient(135deg, #0E1016 0%, #171B26 48%, #0A0C10 100%)',
    backSurface: 'linear-gradient(135deg, #0B0D12 0%, #141722 52%, #090A0E 100%)',
    borderTint: 'rgba(148, 153, 166, 0.22)',
    tagBg: '#161922',
    lastFour: '9042',
  },
  Titanium: {
    label: 'TITANIUM',
    frontSurface: 'linear-gradient(135deg, #161A24 0%, #242A3A 46%, #11141C 100%)',
    backSurface: 'linear-gradient(135deg, #12151E 0%, #1E2432 50%, #0E1118 100%)',
    borderTint: 'rgba(236, 238, 242, 0.28)',
    tagBg: '#1D2230',
    lastFour: '4418',
  },
  Cobalt: {
    label: 'COBALT',
    frontSurface: 'linear-gradient(135deg, #0C1322 0%, #16223C 50%, #090E1A 100%)',
    backSurface: 'linear-gradient(135deg, #0A101C 0%, #131D33 50%, #080C15 100%)',
    borderTint: 'rgba(96, 165, 250, 0.30)',
    tagBg: '#131D33',
    lastFour: '7730',
  },
};

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const CreditCard3D: React.FC<CreditCard3DProps> = ({
  holderName = 'ELENA VANCE',
  cardTier = 'Obsidian',
  maxTilt = 14,
  foilOpacity = 0.35,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [revealDigits, setRevealDigits] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const flipRef = useRef<HTMLDivElement | null>(null);

  const flippedTargetRef = useRef<number>(0);
  const maxTiltRef = useRef<number>(maxTilt);
  const foilOpacityRef = useRef<number>(foilOpacity);

  useEffect(() => {
    flippedTargetRef.current = isFlipped ? 180 : 0;
  }, [isFlipped]);

  useEffect(() => {
    maxTiltRef.current = maxTilt;
    foilOpacityRef.current = foilOpacity;
  }, [maxTilt, foilOpacity]);

  useEffect(() => {
    const stage = stageRef.current;
    const tiltEl = tiltRef.current;
    const flipEl = flipRef.current;
    if (!stage || !tiltEl || !flipEl) return undefined;

    let reduced = prefersReducedMotion();

    const state = {
      rx: 0,
      ry: 0,
      vx: 0,
      vy: 0,
      targetRx: 0,
      targetRy: 0,
      flip: flippedTargetRef.current,
      vFlip: 0,
      px: 50,
      py: 50,
      targetPx: 50,
      targetPy: 50,
      foil: 0.14,
      targetFoil: 0.14,
      scale: 1,
      targetScale: 1,
      hovering: false,
    };

    const applyVars = () => {
      const clampedFoil = Math.max(0, Math.min(0.8, state.foil * foilOpacityRef.current * 2.2));
      const angle = 115 + state.ry * 3.4 - state.rx * 2.2;
      tiltEl.style.transform = `rotateX(${state.rx.toFixed(3)}deg) rotateY(${state.ry.toFixed(3)}deg) scale(${state.scale.toFixed(4)})`;
      flipEl.style.transform = `rotateY(${state.flip.toFixed(3)}deg)`;
      stage.style.setProperty('--cc-px', `${state.px.toFixed(2)}%`);
      stage.style.setProperty('--cc-py', `${state.py.toFixed(2)}%`);
      stage.style.setProperty('--cc-foil', clampedFoil.toFixed(3));
      stage.style.setProperty('--cc-angle', `${angle.toFixed(2)}deg`);
    };

    applyVars();

    const onPointerEnter = () => {
      if (reduced) return;
      state.hovering = true;
      state.targetFoil = 0.65;
      state.targetScale = 1.02;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (reduced) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const limit = Math.max(0, Math.min(28, maxTiltRef.current));

      state.hovering = true;
      state.targetRy = (nx - 0.5) * 2 * limit;
      state.targetRx = (0.5 - ny) * 2 * limit;
      state.targetPx = nx * 100;
      state.targetPy = ny * 100;
      state.targetFoil = 0.72;
      state.targetScale = 1.02;
    };

    const onPointerLeave = () => {
      state.hovering = false;
      state.targetRx = 0;
      state.targetRy = 0;
      state.targetPx = 50;
      state.targetPy = 50;
      state.targetFoil = 0.14;
      state.targetScale = 1;
    };

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (document.hidden) {
        rafId = 0;
        return;
      }

      if (reduced) {
        state.rx = 0;
        state.ry = 0;
        state.vx = 0;
        state.vy = 0;
        state.flip = flippedTargetRef.current;
        state.vFlip = 0;
        state.scale = 1;
        state.foil = 0.16;
        applyVars();
      } else {
        const dt60 = dt * 60;
        const tiltDamping = Math.pow(0.78, dt60);
        const flipDamping = Math.pow(0.8, dt60);

        state.vx = (state.vx + (state.targetRx - state.rx) * 0.14 * dt60) * tiltDamping;
        state.vy = (state.vy + (state.targetRy - state.ry) * 0.14 * dt60) * tiltDamping;
        state.rx += state.vx;
        state.ry += state.vy;

        const flipTarget = flippedTargetRef.current;
        state.vFlip = (state.vFlip + (flipTarget - state.flip) * 0.13 * dt60) * flipDamping;
        state.flip += state.vFlip;

        const lerpAlpha = 1 - Math.pow(0.84, dt60);
        state.px += (state.targetPx - state.px) * lerpAlpha;
        state.py += (state.targetPy - state.py) * lerpAlpha;
        state.foil += (state.targetFoil - state.foil) * lerpAlpha;
        state.scale += (state.targetScale - state.scale) * lerpAlpha;

        if (
          !Number.isFinite(state.rx) ||
          !Number.isFinite(state.ry) ||
          !Number.isFinite(state.flip)
        ) {
          state.rx = 0;
          state.ry = 0;
          state.vx = 0;
          state.vy = 0;
          state.flip = flipTarget;
          state.vFlip = 0;
        }

        applyVars();
      }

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
        state.rx = 0;
        state.ry = 0;
        state.flip = flippedTargetRef.current;
        state.scale = 1;
        applyVars();
      }
    };

    stage.addEventListener('pointerenter', onPointerEnter);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);
    mq?.addEventListener('change', onMotionChange);
    startLoop();

    return () => {
      stopLoop();
      stage.removeEventListener('pointerenter', onPointerEnter);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      mq?.removeEventListener('change', onMotionChange);
    };
  }, []);

  const tierCfg = TIER_CONFIGS[cardTier] ?? TIER_CONFIGS.Obsidian;
  const formattedHolder = (holderName.trim() || 'ELENA VANCE').toUpperCase();
  const displayNumber = revealDigits
    ? `4829  7104  3892  ${tierCfg.lastFour}`
    : `4829  ••••  ••••  ${tierCfg.lastFour}`;
  const displayCvv = revealDigits ? '842' : '•••';

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setIsFlipped((prev) => !prev);
    }
  };

  return (
    <div className={`flex w-full max-w-[390px] flex-col items-center gap-4 select-none ${className}`}>
      {/* 3D Perspective Stage */}
      <div
        ref={stageRef}
        role="button"
        tabIndex={0}
        aria-pressed={isFlipped}
        aria-label={`Interactive 3D ${tierCfg.label} card for ${formattedHolder}. Click to flip between front and back.`}
        onClick={() => setIsFlipped((prev) => !prev)}
        onKeyDown={handleCardKeyDown}
        className="relative aspect-[1.586/1] w-full cursor-pointer rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
        style={{ perspective: '1100px' }}
      >
        <div
          ref={tiltRef}
          className="relative h-full w-full"
          style={{ transformStyle: 'preserve-3d' }}
        >
          <div
            ref={flipRef}
            className="relative h-full w-full"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* FRONT FACE */}
            <div
              className="absolute inset-0 overflow-hidden rounded-2xl p-5 sm:p-6 flex flex-col justify-between shadow-[0_24px_54px_rgba(0,0,0,0.68)]"
              style={{
                background: tierCfg.frontSurface,
                border: `1px solid ${tierCfg.borderTint}`,
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(0deg) translateZ(1px)',
              }}
            >
              {/* Anodized brushed metallic grain lines */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-35"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, rgba(255,255,255,0.018) 0px, rgba(255,255,255,0.018) 1px, transparent 1px, transparent 3px)',
                }}
              />

              {/* Holographic specular foil reflection */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  opacity: 'var(--cc-foil, 0.25)',
                  background: `radial-gradient(circle 220px at var(--cc-px, 50%) var(--cc-py, 50%), ${accentColor}44, rgba(236,238,242,0.14) 36%, transparent 72%), linear-gradient(var(--cc-angle, 115deg), transparent 18%, rgba(236,238,242,0.14) 44%, ${accentColor}38 52%, transparent 76%)`,
                  mixBlendMode: 'screen',
                }}
              />

              {/* Top Brand + Tier Row */}
              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-5 w-5 items-center justify-center rounded border border-[#2A2F40]"
                    style={{ backgroundColor: tierCfg.tagBg }}
                  >
                    <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <rect x="2" y="2" width="5" height="5" rx="1" fill="#ECEEF2" />
                      <rect x="9" y="2" width="5" height="5" rx="1" fill={accentColor} />
                      <rect x="2" y="9" width="5" height="5" rx="1" fill="#636875" />
                      <rect x="9" y="9" width="5" height="5" rx="1" stroke="#ECEEF2" strokeWidth="1.4" />
                    </svg>
                  </span>
                  <span className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#ECEEF2]">
                    KINETIKA
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className="rounded border px-2 py-0.5 font-mono text-[9.5px] font-medium tracking-[0.14em]"
                    style={{
                      borderColor: `${accentColor}55`,
                      backgroundColor: '#0A0B0E99',
                      color: '#ECEEF2',
                    }}
                  >
                    {tierCfg.label}
                  </span>
                  <Wifi className="h-4 w-4 rotate-90 text-[#9499A6]" strokeWidth={1.5} />
                </div>
              </div>

              {/* EMV Metallic Chip & Card Number */}
              <div className="relative z-10 space-y-3">
                <div className="flex items-center justify-between">
                  <svg
                    width="40"
                    height="28"
                    viewBox="0 0 40 28"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <rect
                      x="0.75"
                      y="0.75"
                      width="38.5"
                      height="26.5"
                      rx="4.5"
                      fill="#1B202E"
                      stroke="#636875"
                      strokeWidth="1.2"
                    />
                    <path
                      d="M13 1V27M27 1V27M1 10H13M1 18H13M27 10H39M27 18H39M13 14H27"
                      stroke="#9499A6"
                      strokeOpacity="0.55"
                      strokeWidth="1"
                    />
                    <rect x="15.5" y="9.5" width="9" height="9" rx="1.5" stroke={accentColor} strokeWidth="1.1" />
                  </svg>
                  <span className="font-mono text-[9.5px] tracking-[0.18em] text-[#636875]">
                    VIRTUAL TREASURY
                  </span>
                </div>

                <div className="font-mono text-[16px] sm:text-[18px] font-medium tracking-[0.16em] tabular-nums text-[#ECEEF2]">
                  {displayNumber}
                </div>
              </div>

              {/* Cardholder & Network Mark */}
              <div className="relative z-10 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-[8.5px] tracking-[0.16em] text-[#636875]">
                    CARDHOLDER
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[12px] font-medium tracking-[0.12em] text-[#ECEEF2]">
                    {formattedHolder}
                  </div>
                </div>

                <div className="flex shrink-0 items-end gap-4">
                  <div>
                    <div className="font-mono text-[8.5px] tracking-[0.16em] text-[#636875]">
                      VALID THRU
                    </div>
                    <div className="mt-0.5 font-mono text-[12px] tabular-nums text-[#ECEEF2]">
                      09/29
                    </div>
                  </div>
                  {/* Interlocking vector rings */}
                  <svg width="34" height="22" viewBox="0 0 34 22" fill="none" aria-hidden="true">
                    <circle cx="12" cy="11" r="8.5" fill={accentColor} fillOpacity="0.72" />
                    <circle
                      cx="22"
                      cy="11"
                      r="8.5"
                      fill="#ECEEF2"
                      fillOpacity="0.22"
                      stroke="#ECEEF2"
                      strokeOpacity="0.55"
                      strokeWidth="1"
                    />
                  </svg>
                </div>
              </div>
            </div>

            {/* BACK FACE */}
            <div
              className="absolute inset-0 overflow-hidden rounded-2xl flex flex-col justify-between py-5 shadow-[0_24px_54px_rgba(0,0,0,0.68)]"
              style={{
                background: tierCfg.backSurface,
                border: `1px solid ${tierCfg.borderTint}`,
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(180deg) translateZ(1px)',
              }}
            >
              {/* Subtle specular foil sheen on back */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  opacity: 'var(--cc-foil, 0.2)',
                  background: `radial-gradient(circle 200px at var(--cc-px, 50%) var(--cc-py, 50%), ${accentColor}33, transparent 70%)`,
                  mixBlendMode: 'screen',
                }}
              />

              {/* Top Magnetic Stripe */}
              <div className="relative z-10 space-y-2">
                <div className="flex items-center justify-between px-5 font-mono text-[8.5px] tracking-[0.16em] text-[#636875]">
                  <span>ISO/IEC 7810 // ID-1</span>
                  <span>AUTHORIZED HARDWARE KEY</span>
                </div>
                <div className="h-10 w-full border-y border-[#1E2230] bg-[#06070A]" />
              </div>

              {/* Signature Panel & CVV */}
              <div className="relative z-10 px-5">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-9 flex-1 items-center justify-between rounded border border-[#2A2F40] px-3"
                    style={{
                      background:
                        'repeating-linear-gradient(-45deg, #12151E, #12151E 5px, #161A25 5px, #161A25 10px)',
                    }}
                  >
                    <span className="font-mono text-[10px] italic tracking-wider text-[#9499A6]">
                      {formattedHolder}
                    </span>
                    <ShieldCheck className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.5} />
                  </div>

                  <div className="flex h-9 w-16 flex-col items-center justify-center rounded border border-[#2A2F40] bg-[#0A0B0E]">
                    <span className="font-mono text-[7.5px] tracking-[0.14em] text-[#636875]">CVV</span>
                    <span
                      className="font-mono text-[12px] font-semibold tabular-nums"
                      style={{ color: revealDigits ? accentColor : '#ECEEF2' }}
                    >
                      {displayCvv}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom Security Strip */}
              <div className="relative z-10 flex items-center justify-between px-5 text-[9.5px] font-mono text-[#636875]">
                <span>KINETIKA TREASURY // ZERO-TRUST ENCLAVE</span>
                <span className="text-[#9499A6]">{tierCfg.label}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Compact Control Bar */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsFlipped((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-3 py-1.5 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
        >
          <RotateCw className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          <span>{isFlipped ? 'Show Front' : 'Flip Card'}</span>
        </button>

        <button
          type="button"
          onClick={() => setRevealDigits((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-3 py-1.5 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#3A4158] hover:text-[#ECEEF2] cursor-pointer"
        >
          {revealDigits ? (
            <EyeOff className="h-3.5 w-3.5" strokeWidth={1.5} />
          ) : (
            <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />
          )}
          <span>{revealDigits ? 'Mask Digits' : 'Reveal Digits'}</span>
        </button>
      </div>
    </div>
  );
};
