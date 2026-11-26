import type { ComponentEntry } from '../types/studio';

import {
  PricingMatrix,
  type PricingTierId,
} from '../components/kit/blocks/PricingMatrix';
import { BentoFeatureGrid } from '../components/kit/blocks/BentoFeatureGrid';
import { ChangelogTimeline } from '../components/kit/blocks/ChangelogTimeline';
import { FaqAccordion } from '../components/kit/blocks/FaqAccordion';
import { MetricTickerBand } from '../components/kit/blocks/MetricTickerBand';
import { TestimonialWall } from '../components/kit/blocks/TestimonialWall';
import { HeroSplitShowcase } from '../components/kit/blocks/HeroSplitShowcase';
import { ComparisonTable } from '../components/kit/blocks/ComparisonTable';

import PricingMatrixSource from '../components/kit/blocks/PricingMatrix.tsx?raw';
import BentoFeatureGridSource from '../components/kit/blocks/BentoFeatureGrid.tsx?raw';
import ChangelogTimelineSource from '../components/kit/blocks/ChangelogTimeline.tsx?raw';
import FaqAccordionSource from '../components/kit/blocks/FaqAccordion.tsx?raw';
import MetricTickerBandSource from '../components/kit/blocks/MetricTickerBand.tsx?raw';
import TestimonialWallSource from '../components/kit/blocks/TestimonialWall.tsx?raw';
import HeroSplitShowcaseSource from '../components/kit/blocks/HeroSplitShowcase.tsx?raw';
import ComparisonTableSource from '../components/kit/blocks/ComparisonTable.tsx?raw';

function escapeAttr(val: string): string {
  return val.replace(/"/g, '\\"');
}

export const WAVE5_BLOCKS_CATALOG: ComponentEntry[] = [
  {
    id: 'pricing-matrix',
    name: 'PricingMatrix',
    category: 'blocks',
    family: 'Conversion',
    engine: 'physics',
    isNew: true,
    summary:
      'Interactive 3-tier SaaS pricing matrix with a spring-driven Monthly/Annual pill toggle, rolling tabular-nums digit odometer transitions, spotlighted tier emphasis, and feature checklist.',
    tags: ['pricing', 'conversion', 'odometer', 'saas', 'spring'],
    supportsReplay: false,
    defaults: {
      annualDiscountPct: 20,
      defaultAnnual: true,
      highlightTier: 'pro',
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Pro Spotlight (-20%)',
        values: {
          annualDiscountPct: 20,
          defaultAnnual: true,
          highlightTier: 'pro',
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Enterprise Push (-25%)',
        values: {
          annualDiscountPct: 25,
          defaultAnnual: true,
          highlightTier: 'enterprise',
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Monthly Starter (-15%)',
        values: {
          annualDiscountPct: 15,
          defaultAnnual: false,
          highlightTier: 'starter',
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'annualDiscountPct',
        label: 'Annual Discount',
        type: 'range',
        min: 5,
        max: 40,
        step: 5,
        unit: '%',
      },
      { key: 'defaultAnnual', label: 'Default Annual Billing', type: 'boolean' },
      {
        key: 'highlightTier',
        label: 'Spotlight Tier',
        type: 'select',
        options: [
          { label: 'Starter', value: 'starter' },
          { label: 'Pro', value: 'pro' },
          { label: 'Enterprise', value: 'enterprise' },
        ],
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'tiers',
        type: 'PricingTier[]',
        defaultValue: 'DEFAULT_PRICING_TIERS',
        description: 'Three SaaS tier definitions with monthly baseline pricing and feature lists.',
      },
      {
        name: 'annualDiscountPct',
        type: 'number',
        defaultValue: '20',
        description: 'Discount percentage applied when Annual billing is toggled active.',
      },
      {
        name: 'defaultAnnual',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Initial billing cadence on mount (true = Annual, false = Monthly).',
      },
      {
        name: 'highlightTier',
        type: "'starter' | 'pro' | 'enterprise'",
        defaultValue: "'pro'",
        description: 'Emphasizes the selected tier card with spotlight glow and primary CTA styling.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent color for spotlight gradients, rolling price transitions, and primary CTA.',
      },
      {
        name: 'onSelectTier',
        type: '(tierId: PricingTierId, annual: boolean) => void',
        defaultValue: 'undefined',
        description: 'Optional callback invoked when a tier action button is clicked.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer pricing section.',
      },
    ],
    sourceCode: PricingMatrixSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <PricingMatrix
          annualDiscountPct={Number(props.annualDiscountPct ?? 20)}
          defaultAnnual={Boolean(props.defaultAnnual ?? true)}
          highlightTier={(props.highlightTier as PricingTierId) ?? 'pro'}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Toggle Monthly / Annual to watch spring pill &amp; rolling digit odometer transitions
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<PricingMatrix\n  annualDiscountPct={${Number(props.annualDiscountPct ?? 20)}}\n  defaultAnnual={${Boolean(props.defaultAnnual ?? true)}}\n  highlightTier="${String(props.highlightTier ?? 'pro')}"\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'bento-feature-grid',
    name: 'BentoFeatureGrid',
    category: 'blocks',
    family: 'Feature Showcases',
    engine: 'css-3d',
    isNew: true,
    summary:
      'Asymmetric 5-tile architectural Bento grid featuring interactive latency sparkline, live runtime toggles, radial mesh radar, typed code snippet, and cluster node status under unified cursor border-spotlight tracking.',
    tags: ['bento', 'grid', 'spotlight', 'features', 'css-3d'],
    supportsReplay: false,
    defaults: {
      spotlightRadius: 240,
      compact: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Architecture',
        values: {
          spotlightRadius: 240,
          compact: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Wide Spotlight Sweep',
        values: {
          spotlightRadius: 360,
          compact: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Compact Precision',
        values: {
          spotlightRadius: 150,
          compact: true,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      {
        key: 'spotlightRadius',
        label: 'Spotlight Radius',
        type: 'range',
        min: 120,
        max: 420,
        step: 30,
        unit: 'px',
      },
      { key: 'compact', label: 'Compact Density', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'spotlightRadius',
        type: 'number',
        defaultValue: '240',
        description: 'Radial border-spotlight beam radius in pixels shared across all 5 tiles.',
      },
      {
        name: 'compact',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Tightens tile padding and grid gutters for higher information density.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight tint for border spotlight, radar sweep, sparkline, and toggles.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer Bento wrapper.',
      },
    ],
    sourceCode: BentoFeatureGridSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <BentoFeatureGrid
          spotlightRadius={Number(props.spotlightRadius ?? 240)}
          compact={Boolean(props.compact ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Sweep pointer across tiles for unified border spotlight // Scrub sparkline or click toggles
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<BentoFeatureGrid\n  spotlightRadius={${Number(props.spotlightRadius ?? 240)}}\n  compact={${Boolean(props.compact ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'changelog-timeline',
    name: 'ChangelogTimeline',
    category: 'blocks',
    family: 'Product Updates',
    engine: 'physics',
    isNew: true,
    summary:
      'Vertical product release timeline with anchored version rail (v5.0, v4.0, v3.2), category filter pills (All, Feature, Perf, Fix), and spring-height animated diff blocks.',
    tags: ['changelog', 'timeline', 'releases', 'diff', 'physics'],
    supportsReplay: false,
    defaults: {
      showFilters: true,
      defaultExpanded: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Full Release Ledger',
        values: {
          showFilters: true,
          defaultExpanded: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Collapsed Summary',
        values: {
          showFilters: true,
          defaultExpanded: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Clean Stream',
        values: {
          showFilters: false,
          defaultExpanded: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      { key: 'showFilters', label: 'Show Filter Pills', type: 'boolean' },
      { key: 'defaultExpanded', label: 'Default Expanded', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'entries',
        type: 'ChangelogEntry[]',
        defaultValue: 'DEFAULT_CHANGELOG_ENTRIES',
        description: 'Ordered release records with commit hashes, highlights, and diff blocks.',
      },
      {
        name: 'showFilters',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays the interactive All / Feature / Perf / Fix filter bar.',
      },
      {
        name: 'defaultExpanded',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Controls whether release highlights and diffs open automatically.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active version rail nodes, filter rings, and bullets.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the timeline section.',
      },
    ],
    sourceCode: ChangelogTimelineSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <ChangelogTimeline
          showFilters={Boolean(props.showFilters ?? true)}
          defaultExpanded={Boolean(props.defaultExpanded ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Filter by release category or click any version card to spring-expand code diffs
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ChangelogTimeline\n  showFilters={${Boolean(props.showFilters ?? true)}}\n  defaultExpanded={${Boolean(props.defaultExpanded ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'faq-accordion',
    name: 'FaqAccordion',
    category: 'blocks',
    family: 'Conversion',
    engine: 'physics',
    isNew: true,
    summary:
      'Spring-height animated editorial FAQ accordion with rotating + indicator, optional multi-panel expansion, live keyword search bar, and full Arrow/Home/End keyboard navigation.',
    tags: ['faq', 'accordion', 'search', 'a11y', 'physics'],
    supportsReplay: false,
    defaults: {
      allowMultiple: false,
      showSearch: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Single Focus + Search',
        values: {
          allowMultiple: false,
          showSearch: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Multi-Open Docs',
        values: {
          allowMultiple: true,
          showSearch: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Minimal Editorial',
        values: {
          allowMultiple: false,
          showSearch: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'allowMultiple', label: 'Allow Multiple Open', type: 'boolean' },
      { key: 'showSearch', label: 'Show Keyword Filter', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'items',
        type: 'FaqItem[]',
        defaultValue: 'DEFAULT_FAQ_ITEMS',
        description: 'Question, category badge, and answer items rendered in the accordion.',
      },
      {
        name: 'allowMultiple',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Allows multiple accordion panels to remain expanded at the same time.',
      },
      {
        name: 'showSearch',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders the live keyword filter input with match counter.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color for active panel borders, rotating + badges, and category eyebrows.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the accordion container.',
      },
    ],
    sourceCode: FaqAccordionSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <FaqAccordion
          allowMultiple={Boolean(props.allowMultiple ?? false)}
          showSearch={Boolean(props.showSearch ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Filter by keyword or navigate triggers with Up/Down/Home/End keys
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<FaqAccordion\n  allowMultiple={${Boolean(props.allowMultiple ?? false)}}\n  showSearch={${Boolean(props.showSearch ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'metric-ticker-band',
    name: 'MetricTickerBand',
    category: 'blocks',
    family: 'Social Proof',
    engine: 'physics',
    isNew: true,
    summary:
      'Production KPI proof strip rolling up telemetry numbers (99.98%, 1.4 ms, 132, 4.2M) via staggered eased requestAnimationFrame odometers, delta badges, progress rails, and Replay support.',
    tags: ['metrics', 'kpi', 'counter', 'proof', 'physics'],
    supportsReplay: true,
    defaults: {
      durationMs: 1400,
      showDeltas: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Proof',
        values: {
          durationMs: 1400,
          showDeltas: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Snappy Telemetry',
        values: {
          durationMs: 800,
          showDeltas: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Measured Rollup',
        values: {
          durationMs: 2400,
          showDeltas: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'durationMs',
        label: 'Rollup Duration',
        type: 'range',
        min: 400,
        max: 3000,
        step: 200,
        unit: 'ms',
      },
      { key: 'showDeltas', label: 'Show Delta Badges', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'items',
        type: 'MetricTickerItem[]',
        defaultValue: 'DEFAULT_METRIC_ITEMS',
        description: 'KPI cells displaying target value, decimal precision, units, and deltas.',
      },
      {
        name: 'durationMs',
        type: 'number',
        defaultValue: '1400',
        description: 'Odometer rollup duration in milliseconds per staggered metric cell.',
      },
      {
        name: 'showDeltas',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Toggles the semantic change delta pill beside each KPI label.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color applied to bottom progress bars, active unit tints, and header icon.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restart the staggered odometer rollup from zero.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the KPI proof band.',
      },
    ],
    sourceCode: MetricTickerBandSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <MetricTickerBand
          durationMs={Number(props.durationMs ?? 1400)}
          showDeltas={Boolean(props.showDeltas ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click Replay in the toolbar or Replay Rollup inside the strip to re-run counters
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<MetricTickerBand\n  durationMs={${Number(props.durationMs ?? 1400)}}\n  showDeltas={${Boolean(props.showDeltas ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'testimonial-wall',
    name: 'TestimonialWall',
    category: 'blocks',
    family: 'Social Proof',
    engine: 'physics',
    isNew: true,
    summary:
      'Multi-column staggered quote wall with alternating seamless RAF marquee lanes, exponential hover-pause damping, crisp geometric SVG monogram badges, and role metadata.',
    tags: ['testimonials', 'marquee', 'quotes', 'proof', 'physics'],
    supportsReplay: false,
    defaults: {
      speed: 30,
      pauseOnHover: true,
      columns: 3,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: '3-Lane Drift',
        values: {
          speed: 30,
          pauseOnHover: true,
          columns: 3,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Fast 2-Column',
        values: {
          speed: 55,
          pauseOnHover: true,
          columns: 2,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Slow Ambient Flow',
        values: {
          speed: 15,
          pauseOnHover: false,
          columns: 3,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'speed',
        label: 'Drift Speed',
        type: 'range',
        min: 10,
        max: 80,
        step: 5,
        unit: 'px/s',
      },
      {
        key: 'columns',
        label: 'Lane Columns',
        type: 'range',
        min: 2,
        max: 3,
        step: 1,
      },
      { key: 'pauseOnHover', label: 'Pause On Hover', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'items',
        type: 'TestimonialItem[]',
        defaultValue: 'DEFAULT_TESTIMONIALS',
        description: 'Quote cards with author metadata, metric tags, and geometric badge variants.',
      },
      {
        name: 'speed',
        type: 'number',
        defaultValue: '30',
        description: 'Base vertical scroll velocity in pixels per second.',
      },
      {
        name: 'pauseOnHover',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Smoothly decelerates lane velocity to zero while hovering the wall.',
      },
      {
        name: 'columns',
        type: 'number',
        defaultValue: '3',
        description: 'Number of masonry marquee lanes rendered on standard desktop widths (2 or 3).',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for verified checkmarks, metric chips, and SVG monograms.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer testimonial container.',
      },
    ],
    sourceCode: TestimonialWallSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <TestimonialWall
          speed={Number(props.speed ?? 30)}
          pauseOnHover={Boolean(props.pauseOnHover ?? true)}
          columns={Number(props.columns ?? 3)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Hover over lanes for smooth damped pause // Toggle Pause/Resume in header
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<TestimonialWall\n  speed={${Number(props.speed ?? 30)}}\n  pauseOnHover={${Boolean(props.pauseOnHover ?? true)}}\n  columns={${Number(props.columns ?? 3)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'hero-split-showcase',
    name: 'HeroSplitShowcase',
    category: 'blocks',
    family: 'Hero Sections',
    engine: 'css-3d',
    isNew: true,
    summary:
      'Production split hero pairing an editorial left column, single cobalt CTA, and vector trust strip with a pointer-tilted CSS-3D right panel featuring Telemetry, Shader, and CLI Deploy modes.',
    tags: ['hero', 'split', 'cta', 'showcase', 'css-3d'],
    supportsReplay: false,
    defaults: {
      headline: 'Motion primitives engineered for production telemetry',
      showTrustStrip: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Operate Telemetry Hero',
        values: {
          headline: 'Motion primitives engineered for production telemetry',
          showTrustStrip: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Shader Runtime Launch',
        values: {
          headline: 'GPU-composited shaders with zero runtime overhead',
          showTrustStrip: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Minimal Conversion Split',
        values: {
          headline: 'Deterministic physics built for React 19 teams',
          showTrustStrip: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'headline',
        label: 'Headline Copy',
        type: 'text',
        placeholder: 'Enter hero headline...',
      },
      { key: 'showTrustStrip', label: 'Show Trust Strip', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'headline',
        type: 'string',
        defaultValue: "'Motion primitives engineered for production telemetry'",
        description: 'Primary H1 editorial headline displayed in the left column.',
      },
      {
        name: 'subheadline',
        type: 'string',
        defaultValue: 'Default subheadline copy',
        description: 'Supporting summary paragraph beneath the display headline.',
      },
      {
        name: 'ctaLabel',
        type: 'string',
        defaultValue: "'Deploy Studio Kit'",
        description: 'Action text for the single primary button.',
      },
      {
        name: 'showTrustStrip',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays crisp monochrome SVG partner emblems beneath the primary CTA.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent color for the primary CTA, live indicator, and interactive panel highlights.',
      },
      {
        name: 'onCtaClick',
        type: '() => void',
        defaultValue: 'undefined',
        description: 'Optional click handler invoked when the primary CTA button is pressed.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer hero section.',
      },
    ],
    sourceCode: HeroSplitShowcaseSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <HeroSplitShowcase
          headline={String(
            props.headline ?? 'Motion primitives engineered for production telemetry',
          )}
          showTrustStrip={Boolean(props.showTrustStrip ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Move pointer over the right workbench to tilt // Switch Telemetry, Shader, and Deploy tabs
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<HeroSplitShowcase\n  headline="${escapeAttr(String(props.headline ?? 'Motion primitives engineered for production telemetry'))}"\n  showTrustStrip={${Boolean(props.showTrustStrip ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'comparison-table',
    name: 'ComparisonTable',
    category: 'blocks',
    family: 'Conversion',
    engine: 'physics',
    isNew: true,
    summary:
      'Architectural feature comparison matrix (Kinetika UI vs Custom Build vs Legacy Kit) with animated Differences Only row filtering, primary column spotlight, and crisp Lucide check/minus indicators.',
    tags: ['comparison', 'table', 'matrix', 'conversion', 'filter'],
    supportsReplay: false,
    defaults: {
      differencesOnly: false,
      highlightPrimary: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Full Matrix Spotlight',
        values: {
          differencesOnly: false,
          highlightPrimary: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Differences Focused',
        values: {
          differencesOnly: true,
          highlightPrimary: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Neutral Flat Grid',
        values: {
          differencesOnly: false,
          highlightPrimary: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      { key: 'differencesOnly', label: 'Differences Only', type: 'boolean' },
      { key: 'highlightPrimary', label: 'Spotlight Kinetika Column', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'rows',
        type: 'ComparisonRow[]',
        defaultValue: 'DEFAULT_COMPARISON_ROWS',
        description: 'Comparison rows with feature metadata and values across all three stacks.',
      },
      {
        name: 'differencesOnly',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Smoothly collapses rows where all three options share identical values.',
      },
      {
        name: 'highlightPrimary',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Applies spotlight tint, top accent bar, and hairline border to Kinetika UI.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent color for the spotlighted column, active toggle, and checkmarks.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the comparison section.',
      },
    ],
    sourceCode: ComparisonTableSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <ComparisonTable
          differencesOnly={Boolean(props.differencesOnly ?? false)}
          highlightPrimary={Boolean(props.highlightPrimary ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Toggle Differences Only to collapse shared baseline capabilities
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ComparisonTable\n  differencesOnly={${Boolean(props.differencesOnly ?? false)}}\n  highlightPrimary={${Boolean(props.highlightPrimary ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
