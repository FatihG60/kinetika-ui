import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Layers, ShieldCheck, Sparkles, Zap } from 'lucide-react';

export type PricingTierId = 'starter' | 'pro' | 'enterprise';

export interface PricingTier {
  id: PricingTierId;
  name: string;
  tagline: string;
  monthlyPrice: number;
  ctaLabel: string;
  badge?: string;
  specs: string[];
  features: string[];
}

export interface PricingMatrixProps {
  /** Three pricing tiers displayed in the comparison matrix */
  tiers?: PricingTier[];
  /** Percentage discount applied when Annual billing is selected */
  annualDiscountPct?: number;
  /** Initial billing cadence on mount (true = Annual, false = Monthly) */
  defaultAnnual?: boolean;
  /** Tier ID emphasized with elevated spotlight styling */
  highlightTier?: PricingTierId;
  /** Primary accent color used for spotlight rim, toggle pill, and primary CTA */
  accentColor?: string;
  /** Optional callback fired when a tier CTA button is clicked */
  onSelectTier?: (tierId: PricingTierId, annual: boolean) => void;
  /** Optional outer container className */
  className?: string;
}

export const DEFAULT_PRICING_TIERS: PricingTier[] = [
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'Core runtime primitives for solo builders and rapid prototypes.',
    monthlyPrice: 29,
    ctaLabel: 'Start Starter',
    specs: ['3 Workspaces', '100K Events/mo'],
    features: [
      'Zero-dependency React 19 primitives',
      'Hardware-composited spring physics',
      'Dark operate-mode design tokens',
      'Standard 99.5% uptime telemetry',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'Production motion systems with edge telemetry and team seats.',
    monthlyPrice: 79,
    ctaLabel: 'Deploy Pro',
    badge: 'RECOMMENDED',
    specs: ['Unlimited Seats', '5M Events/mo'],
    features: [
      'Everything in Starter runtime',
      'WebGL shader & Canvas 2D fallbacks',
      'Deterministic dt-clamped animators',
      'Priority cluster routing & 99.98% SLA',
      'Custom accent token compilation',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'Dedicated isolated pipelines with strict attestation and SLAs.',
    monthlyPrice: 249,
    ctaLabel: 'Contact Sales',
    specs: ['Isolated VPC', 'Unlimited Volume'],
    features: [
      'Dedicated single-tenant edge PoPs',
      'SOC2 Type II & SAML SSO enforcement',
      'Custom GLSL shader review & audit',
      '24/7 engineering escalation channel',
      'Contractual 99.995% availability SLA',
    ],
  },
];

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

interface RollingPriceProps {
  targetPrice: number;
  accentColor: string;
}

const DIGIT_LIST = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

const RollingPrice: React.FC<RollingPriceProps> = ({ targetPrice, accentColor }) => {
  const safeTarget = Number.isFinite(targetPrice) ? Math.max(0, Math.round(targetPrice)) : 0;
  const [displayValue, setDisplayValue] = useState<number>(safeTarget);
  const currentRef = useRef<number>(safeTarget);
  const velocityRef = useRef<number>(0);
  const targetRef = useRef<number>(safeTarget);

  useEffect(() => {
    targetRef.current = safeTarget;
    if (prefersReducedMotion()) {
      currentRef.current = safeTarget;
      velocityRef.current = 0;
      setDisplayValue(safeTarget);
      return undefined;
    }

    let rafId = 0;
    let lastTime = 0;
    const stiffness = 190;
    const damping = 24;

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

      const x = currentRef.current;
      const v = velocityRef.current;
      const target = targetRef.current;

      const force = (target - x) * stiffness;
      const nextV = (v + force * dt) * Math.exp(-damping * dt * 0.45);
      const nextX = x + nextV * dt;

      if (Math.abs(target - nextX) < 0.08 && Math.abs(nextV) < 0.4) {
        currentRef.current = target;
        velocityRef.current = 0;
        setDisplayValue(target);
        return;
      }

      currentRef.current = Number.isFinite(nextX) ? nextX : target;
      velocityRef.current = Number.isFinite(nextV) ? nextV : 0;
      setDisplayValue(Math.max(0, Math.round(currentRef.current)));

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = 0;
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [safeTarget]);

  const digits = String(displayValue).split('');

  return (
    <span
      className="inline-flex items-baseline font-mono tabular-nums tracking-tight text-[#ECEEF2]"
      aria-label={`$${safeTarget}`}
    >
      <span className="mr-0.5 text-[18px] font-medium text-[#9499A6]">$</span>
      <span className="inline-flex h-[40px] items-center overflow-hidden text-[34px] font-semibold leading-[40px]">
        {digits.map((ch, idx) => {
          const digit = Number(ch);
          const safeDigit = Number.isFinite(digit) ? digit : 0;
          return (
            <span
              key={`slot-${digits.length - idx}`}
              className="relative inline-block h-[40px] w-[20px] overflow-hidden"
            >
              <span
                className="flex flex-col transition-transform duration-150 ease-out will-change-transform"
                style={{
                  transform: `translate3d(0, ${-safeDigit * 40}px, 0)`,
                }}
              >
                {DIGIT_LIST.map((num) => (
                  <span
                    key={num}
                    className="flex h-[40px] items-center justify-center"
                    style={{
                      color: displayValue !== safeTarget ? accentColor : '#ECEEF2',
                    }}
                  >
                    {num}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
};

export const PricingMatrix: React.FC<PricingMatrixProps> = ({
  tiers = DEFAULT_PRICING_TIERS,
  annualDiscountPct = 20,
  defaultAnnual = true,
  highlightTier = 'pro',
  accentColor = '#3B82F6',
  onSelectTier,
  className = '',
}) => {
  const safeTiers = useMemo(
    () => (tiers.length > 0 ? tiers : DEFAULT_PRICING_TIERS),
    [tiers],
  );
  const safeDiscount = Number.isFinite(annualDiscountPct)
    ? Math.max(0, Math.min(75, annualDiscountPct))
    : 20;

  const [isAnnual, setIsAnnual] = useState<boolean>(defaultAnnual);
  const [selectedTier, setSelectedTier] = useState<PricingTierId | null>(null);

  useEffect(() => {
    setIsAnnual(defaultAnnual);
  }, [defaultAnnual]);

  // Spring-driven billing pill slider
  const toggleTrackRef = useRef<HTMLDivElement | null>(null);
  const monthlyBtnRef = useRef<HTMLButtonElement | null>(null);
  const annualBtnRef = useRef<HTMLButtonElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const pillStateRef = useRef<{ x: number; w: number; vx: number; vw: number }>({
    x: 0,
    w: 84,
    vx: 0,
    vw: 0,
  });

  useEffect(() => {
    const activeBtn = isAnnual ? annualBtnRef.current : monthlyBtnRef.current;
    const track = toggleTrackRef.current;
    const pill = pillRef.current;
    if (!activeBtn || !track || !pill) return undefined;

    const targetX = activeBtn.offsetLeft;
    const targetW = activeBtn.offsetWidth;

    if (prefersReducedMotion()) {
      pillStateRef.current = { x: targetX, w: targetW, vx: 0, vw: 0 };
      pill.style.transform = `translate3d(${targetX}px, 0, 0)`;
      pill.style.width = `${targetW}px`;
      return undefined;
    }

    if (pillStateRef.current.w === 84 && pillStateRef.current.x === 0) {
      pillStateRef.current.x = targetX;
      pillStateRef.current.w = targetW;
      pill.style.transform = `translate3d(${targetX}px, 0, 0)`;
      pill.style.width = `${targetW}px`;
      return undefined;
    }

    let rafId = 0;
    let lastTime = 0;
    const stiffness = 320;
    const damping = 26;

    const step = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafId = requestAnimationFrame(step);
        return;
      }
      if (lastTime === 0) {
        lastTime = now;
        rafId = requestAnimationFrame(step);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const s = pillStateRef.current;
      const ax = (targetX - s.x) * stiffness - s.vx * damping;
      const aw = (targetW - s.w) * stiffness - s.vw * damping;

      s.vx += ax * dt;
      s.vw += aw * dt;
      s.x += s.vx * dt;
      s.w += s.vw * dt;

      pill.style.transform = `translate3d(${s.x.toFixed(2)}px, 0, 0)`;
      pill.style.width = `${Math.max(0, s.w).toFixed(2)}px`;

      const settled =
        Math.abs(targetX - s.x) < 0.2 &&
        Math.abs(targetW - s.w) < 0.2 &&
        Math.abs(s.vx) < 0.5 &&
        Math.abs(s.vw) < 0.5;

      if (settled) {
        s.x = targetX;
        s.w = targetW;
        s.vx = 0;
        s.vw = 0;
        pill.style.transform = `translate3d(${targetX}px, 0, 0)`;
        pill.style.width = `${targetW}px`;
        return;
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isAnnual, safeDiscount]);

  const ctaTextColor = getContrastText(accentColor);

  const renderTierIcon = (id: PricingTierId, highlighted: boolean) => {
    const color = highlighted ? accentColor : '#9499A6';
    if (id === 'starter') return <Layers className="h-4 w-4" style={{ color }} strokeWidth={1.5} />;
    if (id === 'pro') return <Zap className="h-4 w-4" style={{ color }} strokeWidth={1.5} />;
    return <ShieldCheck className="h-4 w-4" style={{ color }} strokeWidth={1.5} />;
  };

  return (
    <section
      className={`@container w-full rounded-xl border border-[#1E2230] bg-[#0A0B0E] p-5 @[640px]:p-7 ${className}`}
    >
      {/* Header & Billing Cadence Switch */}
      <div className="flex flex-col gap-4 border-b border-[#1E2230] pb-6 @[640px]:flex-row @[640px]:items-end @[640px]:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#2A2F40] bg-[#161922] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#9499A6]">
            <Sparkles className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
            <span>Predictable Compute Tiers</span>
          </div>
          <h2 className="mt-2.5 text-[20px] font-semibold tracking-tight text-[#ECEEF2] @[640px]:text-[22px]">
            Scale telemetry without surprise billing
          </h2>
          <p className="mt-1 text-[12.5px] text-[#9499A6]">
            Every tier includes zero-dependency TSX primitives and deterministic frame-budget SLAs.
          </p>
        </div>

        {/* Spring-Animated Billing Toggle */}
        <div className="flex flex-wrap items-center gap-3 self-start @[640px]:self-auto">
          <div
            ref={toggleTrackRef}
            role="group"
            aria-label="Billing cadence"
            className="relative inline-flex items-center rounded-lg border border-[#2A2F40] bg-[#0F1117] p-1 select-none"
          >
            <span
              ref={pillRef}
              aria-hidden="true"
              className="absolute top-1 bottom-1 left-0 rounded-md border border-[#2A2F40] bg-[#161922] shadow-sm"
            />
            <button
              ref={monthlyBtnRef}
              type="button"
              onClick={() => setIsAnnual(false)}
              className={`relative z-10 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                !isAnnual ? 'text-[#ECEEF2]' : 'text-[#9499A6] hover:text-[#ECEEF2]'
              }`}
            >
              Monthly
            </button>
            <button
              ref={annualBtnRef}
              type="button"
              onClick={() => setIsAnnual(true)}
              className={`relative z-10 flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                isAnnual ? 'text-[#ECEEF2]' : 'text-[#9499A6] hover:text-[#ECEEF2]'
              }`}
            >
              <span>Annual</span>
              <span
                className="rounded px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums"
                style={{
                  backgroundColor: hexToRgba(accentColor, 0.16),
                  color: accentColor,
                }}
              >
                -{safeDiscount}%
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 3-Tier Cards Grid */}
      <div className="mt-6 grid grid-cols-1 gap-4 @[680px]:grid-cols-3">
        {safeTiers.map((tier) => {
          const isHighlighted = tier.id === highlightTier;
          const isSelected = selectedTier === tier.id;
          const computedPrice = isAnnual
            ? Math.max(1, Math.round(tier.monthlyPrice * (1 - safeDiscount / 100)))
            : tier.monthlyPrice;
          const annualTotal = computedPrice * 12;

          return (
            <div
              key={tier.id}
              className="relative flex flex-col justify-between overflow-hidden rounded-xl border p-5 transition-colors duration-200"
              style={{
                backgroundColor: isHighlighted ? '#0F1117' : '#0C0E14',
                borderColor: isHighlighted ? hexToRgba(accentColor, 0.65) : '#1E2230',
                boxShadow: isHighlighted
                  ? `0 0 0 1px ${hexToRgba(accentColor, 0.18)}, 0 16px 36px -18px ${hexToRgba(accentColor, 0.35)}`
                  : 'none',
              }}
            >
              {/* Top Spotlight Radial Beam */}
              {isHighlighted && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-28"
                  style={{
                    background: `radial-gradient(120% 80% at 50% 0%, ${hexToRgba(accentColor, 0.18)} 0%, transparent 100%)`,
                  }}
                />
              )}

              <div className="relative z-10">
                {/* Tier Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]">
                      {renderTierIcon(tier.id, isHighlighted)}
                    </span>
                    <span className="text-[14px] font-semibold text-[#ECEEF2]">{tier.name}</span>
                  </div>

                  {isHighlighted && (
                    <span
                      className="rounded border px-2 py-0.5 font-mono text-[9.5px] font-medium tracking-wider"
                      style={{
                        borderColor: hexToRgba(accentColor, 0.45),
                        backgroundColor: hexToRgba(accentColor, 0.14),
                        color: accentColor,
                      }}
                    >
                      {tier.badge ?? 'SPOTLIGHT'}
                    </span>
                  )}
                </div>

                <p className="mt-2.5 min-h-[36px] text-[12px] leading-relaxed text-[#9499A6]">
                  {tier.tagline}
                </p>

                {/* Rolling Price Block */}
                <div className="mt-4 flex items-baseline gap-1.5 border-y border-[#1E2230] py-4">
                  <RollingPrice targetPrice={computedPrice} accentColor={accentColor} />
                  <div className="flex flex-col">
                    <span className="font-mono text-[11px] text-[#9499A6]">/ month</span>
                    <span className="font-mono text-[10px] tabular-nums text-[#636875]">
                      {isAnnual
                        ? `$${annualTotal.toLocaleString()} billed yearly`
                        : 'billed monthly'}
                    </span>
                  </div>
                </div>

                {/* Hardware Spec Pills */}
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {tier.specs.map((spec) => (
                    <span
                      key={spec}
                      className="rounded border border-[#1E2230] bg-[#161922] px-2 py-0.5 font-mono text-[10px] text-[#9499A6]"
                    >
                      {spec}
                    </span>
                  ))}
                </div>

                {/* Feature Checklist */}
                <ul className="mt-4 space-y-2.5">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-[12px] text-[#9499A6]">
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        style={{ color: isHighlighted ? accentColor : '#636875' }}
                        strokeWidth={1.75}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Action CTA */}
              <div className="relative z-10 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTier(tier.id);
                    onSelectTier?.(tier.id, isAnnual);
                  }}
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border text-[12.5px] font-medium transition-all duration-150 cursor-pointer"
                  style={
                    isHighlighted
                      ? {
                          backgroundColor: accentColor,
                          borderColor: accentColor,
                          color: ctaTextColor,
                        }
                      : {
                          backgroundColor: isSelected ? hexToRgba(accentColor, 0.14) : '#161922',
                          borderColor: isSelected ? accentColor : '#2A2F40',
                          color: '#ECEEF2',
                        }
                  }
                >
                  <span>{isSelected ? `Selected: ${tier.name}` : tier.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Status Strip */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1E2230] bg-[#0F1117] px-3.5 py-2 font-mono text-[10.5px] text-[#636875]">
        <span>
          CADENCE: {isAnnual ? `ANNUAL (-${safeDiscount}%)` : 'MONTHLY'} // SPOTLIGHT:{' '}
          {highlightTier.toUpperCase()}
        </span>
        <span className="tabular-nums text-[#9499A6]">
          {selectedTier
            ? `ACTIVE SELECTION: ${selectedTier.toUpperCase()} (${isAnnual ? 'YR' : 'MO'})`
            : 'CLICK ANY TIER TO STAGE PLAN'}
        </span>
      </div>
    </section>
  );
};
