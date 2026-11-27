import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Layers,
  RotateCcw,
  ShieldCheck,
  Terminal,
  Zap,
} from 'lucide-react';
import {
  AuroraVeil,
  BentoFeatureGrid,
  ChangelogTimeline,
  ComparisonTable,
  FaqAccordion,
  HeroSplitShowcase,
  KineticDecodeText,
  MagneticButton,
  MetricTickerBand,
  PricingMatrix,
  TestimonialWall,
  type PricingTierId,
} from '../kit';

export const SaasFlagshipLandingTemplate: React.FC = () => {
  const [replayKey, setReplayKey] = useState<number>(0);
  const [selectedPlan, setSelectedPlan] = useState<{
    tierId: PricingTierId;
    annual: boolean;
  } | null>(null);

  const platformRef = useRef<HTMLElement | null>(null);
  const benchmarksRef = useRef<HTMLElement | null>(null);
  const pricingRef = useRef<HTMLElement | null>(null);
  const changelogRef = useRef<HTMLElement | null>(null);
  const faqRef = useRef<HTMLElement | null>(null);

  const scrollToSection = (ref: React.RefObject<HTMLElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="flex w-full flex-col overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] text-[#ECEEF2] shadow-2xl">
      {/* Sticky Flagship Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#1E2230] bg-[#0F1117]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <rect x="2" y="2" width="5" height="5" rx="1" fill="#ECEEF2" />
                <rect x="9" y="2" width="5" height="5" rx="1" fill="#3B82F6" />
                <rect x="2" y="9" width="5" height="5" rx="1" fill="#636875" />
                <path d="M9 9H14V14H9V9Z" stroke="#ECEEF2" strokeWidth="1.4" />
              </svg>
            </span>
            <span className="truncate text-[13.5px] font-semibold tracking-tight text-[#ECEEF2]">
              Kinetika Cloud
            </span>
            <span className="hidden sm:inline-flex rounded border border-[#3B82F6]/35 bg-[#3B82F6]/10 px-1.5 py-0.5 font-mono text-[9.5px] text-[#60A5FA]">
              v5.0
            </span>
          </div>

          <nav
            aria-label="Flagship landing sections"
            className="hidden md:flex items-center gap-5 text-[12px] font-medium text-[#9499A6]"
          >
            <button
              type="button"
              onClick={() => scrollToSection(platformRef)}
              className="transition-colors hover:text-[#ECEEF2] cursor-pointer"
            >
              Platform
            </button>
            <button
              type="button"
              onClick={() => scrollToSection(benchmarksRef)}
              className="transition-colors hover:text-[#ECEEF2] cursor-pointer"
            >
              Benchmarks
            </button>
            <button
              type="button"
              onClick={() => scrollToSection(pricingRef)}
              className="transition-colors hover:text-[#ECEEF2] cursor-pointer"
            >
              Pricing
            </button>
            <button
              type="button"
              onClick={() => scrollToSection(changelogRef)}
              className="transition-colors hover:text-[#ECEEF2] cursor-pointer"
            >
              Changelog
            </button>
            <button
              type="button"
              onClick={() => scrollToSection(faqRef)}
              className="transition-colors hover:text-[#ECEEF2] cursor-pointer"
            >
              FAQ
            </button>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setReplayKey((prev) => prev + 1)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#9499A6] transition-colors hover:border-[#3B82F6]/50 hover:text-[#ECEEF2] cursor-pointer"
              title="Replay hero decode and metric rollup"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="hidden sm:inline">Replay</span>
            </button>
            <button
              type="button"
              onClick={() => scrollToSection(pricingRef)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#3B82F6] px-3 text-[11.5px] font-medium text-white transition-colors hover:bg-[#2563EB] cursor-pointer"
            >
              <Terminal className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>Start Free</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero with WebGL / Canvas AuroraVeil Backdrop */}
      <section className="relative overflow-hidden border-b border-[#1E2230] bg-[#0A0B0E]">
        <div className="absolute inset-0">
          <AuroraVeil
            curtainCount={4}
            speed={0.85}
            elevation={0.48}
            colorA="#3B82F6"
            colorB="#06B6D4"
            backgroundColor="#0A0B0E"
            interactive
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0A0B0E]/20 via-[#0A0B0E]/55 to-[#0A0B0E]"
        />

        <div className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-24">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#2A2F40] bg-[#0F1117]/90 px-3.5 py-1 font-mono text-[10.5px] text-[#9499A6]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#3B82F6]" />
            <span>Operate-Mode Runtime · React 19 + Deterministic Physics</span>
          </span>

          <h1 className="mt-6 max-w-3xl text-3xl font-semibold tracking-tight text-[#ECEEF2] sm:text-5xl sm:leading-[1.12]">
            <KineticDecodeText
              text="Deterministic Motion for High-Signal Interfaces"
              mode="decode"
              durationMs={1050}
              staggerMs={24}
              accentColor="#3B82F6"
              replayKey={replayKey}
              className="text-3xl font-semibold tracking-tight text-[#ECEEF2] sm:text-5xl"
            />
          </h1>

          <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-[#9499A6] sm:text-[15.5px]">
            Ship GPU-composited shaders, Hooke spring interactions, and real-time operational
            telemetry blocks with zero third-party animation dependencies and strict TypeScript
            contracts.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <MagneticButton
              label="Deploy Production Kit"
              variant="primary"
              pullStrength={0.35}
              spotlightOpacity={0.35}
              accentColor="#3B82F6"
              icon={<ArrowRight className="h-4 w-4" strokeWidth={1.8} />}
              onClick={() => scrollToSection(pricingRef)}
            />
            <MagneticButton
              label="Explore Architecture"
              variant="surface"
              pullStrength={0.3}
              spotlightOpacity={0.25}
              accentColor="#3B82F6"
              icon={<Layers className="h-4 w-4" strokeWidth={1.7} />}
              onClick={() => scrollToSection(platformRef)}
            />
          </div>
        </div>
      </section>

      {/* Proof Telemetry Metric Ticker */}
      <section className="border-b border-[#1E2230] bg-[#0B0D12] px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-6xl min-w-0">
          <MetricTickerBand
            durationMs={1400}
            showDeltas
            accentColor="#3B82F6"
            replayKey={replayKey}
          />
        </div>
      </section>

      {/* Interactive Split Showcase */}
      <section ref={platformRef} className="border-b border-[#1E2230] px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-6xl space-y-6 min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#3B82F6]">
                01 · Core Runtime
              </span>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#ECEEF2] sm:text-2xl">
                Real-Time Telemetry &amp; Shader Pipeline
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[#636875]">
              dt &lt;= 0.05s clamped · DPR &lt;= 2.0
            </span>
          </div>

          <HeroSplitShowcase
            headline="Motion primitives engineered for production telemetry"
            subheadline="Ship deterministic spring physics, GPU-composited shaders, and zero-dependency React 19 interface blocks calibrated for dark operate-mode consoles."
            ctaLabel="Select Plan Tier"
            showTrustStrip
            accentColor="#3B82F6"
            onCtaClick={() => scrollToSection(pricingRef)}
          />
        </div>
      </section>

      {/* Bento Feature Grid */}
      <section className="border-b border-[#1E2230] bg-[#0B0D12] px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-6xl space-y-6 min-w-0">
          <div>
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#3B82F6]">
              02 · Modular Primitives
            </span>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#ECEEF2] sm:text-2xl">
              Unified Surface Spotlight &amp; Micro-Telemetry
            </h2>
          </div>

          <BentoFeatureGrid spotlightRadius={260} compact={false} accentColor="#3B82F6" />
        </div>
      </section>

      {/* Architecture Comparison Matrix */}
      <section ref={benchmarksRef} className="border-b border-[#1E2230] px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-6xl space-y-6 min-w-0">
          <div>
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#3B82F6]">
              03 · Engineering Benchmarks
            </span>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#ECEEF2] sm:text-2xl">
              Runtime Overhead Comparison
            </h2>
          </div>

          <ComparisonTable differencesOnly={false} highlightPrimary accentColor="#3B82F6" />
        </div>
      </section>

      {/* Pricing Matrix */}
      <section ref={pricingRef} className="border-b border-[#1E2230] bg-[#0B0D12] px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-6xl space-y-6 min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#3B82F6]">
                04 · Licensing &amp; Infrastructure
              </span>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#ECEEF2] sm:text-2xl">
                Transparent Scaling for Product Teams
              </h2>
            </div>

            {selectedPlan && (
              <div className="inline-flex items-center gap-2 rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/10 px-3 py-1.5 font-mono text-[11px] text-[#22C55E]">
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>
                  Provisioned: {selectedPlan.tierId.toUpperCase()} (
                  {selectedPlan.annual ? 'Annual' : 'Monthly'})
                </span>
              </div>
            )}
          </div>

          <PricingMatrix
            annualDiscountPct={20}
            defaultAnnual
            highlightTier="pro"
            accentColor="#3B82F6"
            onSelectTier={(tierId, annual) => setSelectedPlan({ tierId, annual })}
          />
        </div>
      </section>

      {/* Customer Testimonial Wall */}
      <section className="border-b border-[#1E2230] px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-6xl space-y-6 min-w-0">
          <div>
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#3B82F6]">
              05 · Production Proof
            </span>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#ECEEF2] sm:text-2xl">
              Adopted by Systems &amp; Interface Engineers
            </h2>
          </div>

          <TestimonialWall speed={22} pauseOnHover columns={3} accentColor="#3B82F6" />
        </div>
      </section>

      {/* Changelog & Release Notes */}
      <section ref={changelogRef} className="border-b border-[#1E2230] bg-[#0B0D12] px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-6xl space-y-6 min-w-0">
          <div>
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#3B82F6]">
              06 · Release Ledger
            </span>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#ECEEF2] sm:text-2xl">
              Deterministic Engine Changelog
            </h2>
          </div>

          <ChangelogTimeline showFilters defaultExpanded={false} accentColor="#3B82F6" />
        </div>
      </section>

      {/* Technical FAQ */}
      <section ref={faqRef} className="border-b border-[#1E2230] px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-6xl space-y-6 min-w-0">
          <div>
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#3B82F6]">
              07 · Technical Answers
            </span>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#ECEEF2] sm:text-2xl">
              Architecture &amp; Compliance FAQ
            </h2>
          </div>

          <FaqAccordion allowMultiple showSearch accentColor="#3B82F6" />
        </div>
      </section>

      {/* Crisp Offline Footer */}
      <footer className="bg-[#0F1117] px-4 py-10 sm:px-6">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#161922]">
                <Zap className="h-3.5 w-3.5 text-[#3B82F6]" strokeWidth={1.7} />
              </span>
              <span className="text-[13.5px] font-semibold text-[#ECEEF2]">Kinetika Cloud</span>
            </div>
            <p className="max-w-sm text-[12px] leading-relaxed text-[#9499A6]">
              Copy-paste React 19 + TypeScript UI architecture built with strict StrictMode
              purity, Canvas 2D fallbacks, and Operate Mode tokens.
            </p>
            <div className="inline-flex items-center gap-2 rounded-md border border-[#1E2230] bg-[#0A0B0E] px-2.5 py-1 font-mono text-[10.5px] text-[#9499A6]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
              <span>All Edge PoPs Operational · 99.98% SLA</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 text-[12px] sm:grid-cols-3 md:col-span-7">
            <div className="space-y-2">
              <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#636875]">
                Navigation
              </div>
              <div className="flex flex-col items-start gap-1.5 text-[#9499A6]">
                <button
                  type="button"
                  onClick={() => scrollToSection(platformRef)}
                  className="hover:text-[#ECEEF2] cursor-pointer"
                >
                  Platform Showcase
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection(benchmarksRef)}
                  className="hover:text-[#ECEEF2] cursor-pointer"
                >
                  Benchmarks
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection(pricingRef)}
                  className="hover:text-[#ECEEF2] cursor-pointer"
                >
                  Pricing Matrix
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#636875]">
                Documentation
              </div>
              <div className="flex flex-col items-start gap-1.5 text-[#9499A6]">
                <button
                  type="button"
                  onClick={() => scrollToSection(changelogRef)}
                  className="hover:text-[#ECEEF2] cursor-pointer"
                >
                  Release Notes
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection(faqRef)}
                  className="hover:text-[#ECEEF2] cursor-pointer"
                >
                  Architecture FAQ
                </button>
                <span className="text-[#636875]">TypeScript Contracts</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#636875]">
                Guarantees
              </div>
              <div className="flex flex-col gap-1.5 text-[#9499A6]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.6} />
                  <span>Zero Runtime Deps</span>
                </span>
                <span className="text-[#636875]">MIT Open Source</span>
                <span className="text-[#636875]">React 19 Strict</span>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
