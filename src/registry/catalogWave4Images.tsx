import type { ComponentEntry } from '../types/studio';

import { CircleStack } from '../components/kit/images/CircleStack';
import { PixelReveal, type PixelRevealPattern } from '../components/kit/images/PixelReveal';
import { LiquidSwap } from '../components/kit/images/LiquidSwap';
import { ShaderRevealCard } from '../components/kit/images/ShaderRevealCard';
import { AccordionGallery } from '../components/kit/images/AccordionGallery';
import { ZoomLoupe } from '../components/kit/images/ZoomLoupe';
import { ScrollStoryDeck } from '../components/kit/images/ScrollStoryDeck';

import CircleStackSource from '../components/kit/images/CircleStack.tsx?raw';
import PixelRevealSource from '../components/kit/images/PixelReveal.tsx?raw';
import LiquidSwapSource from '../components/kit/images/LiquidSwap.tsx?raw';
import ShaderRevealCardSource from '../components/kit/images/ShaderRevealCard.tsx?raw';
import AccordionGallerySource from '../components/kit/images/AccordionGallery.tsx?raw';
import ZoomLoupeSource from '../components/kit/images/ZoomLoupe.tsx?raw';
import ScrollStoryDeckSource from '../components/kit/images/ScrollStoryDeck.tsx?raw';

export const WAVE4_IMAGES_CATALOG: ComponentEntry[] = [
  {
    id: 'circle-stack',
    name: 'CircleStack',
    category: 'images',
    family: 'Galleries & Carousels',
    engine: 'physics',
    isNew: true,
    summary:
      'Interactive stacked deck of procedural architectural plates where dragging or clicking flings the top plate cleanly to the back with spring re-indexing.',
    tags: ['stack', 'deck', 'physics', 'drag', 'cards'],
    supportsReplay: false,
    defaults: {
      stackOffset: 14,
      dragThreshold: 90,
      autoPlay: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Cascade',
        values: {
          stackOffset: 14,
          dragThreshold: 90,
          autoPlay: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Deep Auto Deck',
        values: {
          stackOffset: 22,
          dragThreshold: 60,
          autoPlay: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Tight Weighted Stack',
        values: {
          stackOffset: 8,
          dragThreshold: 140,
          autoPlay: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'stackOffset', label: 'Cascade Offset', type: 'range', min: 6, max: 24, step: 2, unit: 'px' },
      { key: 'dragThreshold', label: 'Fling Threshold', type: 'range', min: 50, max: 170, step: 10, unit: 'px' },
      { key: 'autoPlay', label: 'Auto Cycle', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'items', type: 'CircleStackItem[]', defaultValue: 'DEFAULT_CIRCLE_STACK_ITEMS', description: 'Array of architectural plates arranged in the stacked deck.' },
      { name: 'stackOffset', type: 'number', defaultValue: '14', description: 'Horizontal and vertical depth cascade offset per underlying plate in pixels.' },
      { name: 'dragThreshold', type: 'number', defaultValue: '90', description: 'Pointer drag distance required to fling the top plate to the back.' },
      { name: 'autoPlay', type: 'boolean', defaultValue: 'false', description: 'Automatically cycles the top plate to the rear when idle.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Highlight tint for top card border, indicators, and plate vectors.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional outer wrapper className.' },
    ],
    sourceCode: CircleStackSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <CircleStack
          stackOffset={Number(props.stackOffset ?? 14)}
          dragThreshold={Number(props.dragThreshold ?? 90)}
          autoPlay={Boolean(props.autoPlay ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<CircleStack\n  stackOffset={${Number(props.stackOffset ?? 14)}}\n  dragThreshold={${Number(props.dragThreshold ?? 90)}}\n  autoPlay={${Boolean(props.autoPlay ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'pixel-reveal',
    name: 'PixelReveal',
    category: 'images',
    family: 'Image Effects',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D deterministic mosaic tile reveal assembling procedural architectural vector artwork in radial, diagonal, or scattered order with Replay trigger.',
    tags: ['mosaic', 'pixel', 'reveal', 'canvas', 'deterministic'],
    supportsReplay: true,
    defaults: {
      gridSize: 16,
      pattern: 'radial',
      durationMs: 1400,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Radial Iris Assembly',
        values: {
          gridSize: 16,
          pattern: 'radial',
          durationMs: 1400,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Fine Matrix Sweep',
        values: {
          gridSize: 28,
          pattern: 'diagonal',
          durationMs: 1100,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Coarse Tile Scatter',
        values: {
          gridSize: 10,
          pattern: 'random',
          durationMs: 1900,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      {
        key: 'pattern',
        label: 'Reveal Pattern',
        type: 'select',
        options: [
          { label: 'Radial Iris', value: 'radial' },
          { label: 'Diagonal Sweep', value: 'diagonal' },
          { label: 'Deterministic Scatter', value: 'random' },
        ],
      },
      { key: 'gridSize', label: 'Grid Columns', type: 'range', min: 8, max: 32, step: 2, unit: 'cols' },
      { key: 'durationMs', label: 'Reveal Duration', type: 'range', min: 600, max: 2600, step: 100, unit: 'ms' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'gridSize', type: 'number', defaultValue: '16', description: 'Number of horizontal mosaic grid columns across the viewport.' },
      { name: 'pattern', type: "'radial' | 'diagonal' | 'random'", defaultValue: "'radial'", description: 'Deterministic tile ordering function driving the reveal wave.' },
      { name: 'durationMs', type: 'number', defaultValue: '1400', description: 'Total assembly duration in milliseconds.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Highlight tint for settling tile perimeters and vector artwork.' },
      { name: 'replayKey', type: 'number', defaultValue: '0', description: 'Incrementing key to restart the mosaic assembly from frame zero.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional outer container className.' },
    ],
    sourceCode: PixelRevealSource,
    renderPreview: (props, replayKey) => (
      <div className="mx-auto w-full max-w-2xl">
        <PixelReveal
          gridSize={Number(props.gridSize ?? 16)}
          pattern={(props.pattern as PixelRevealPattern) ?? 'radial'}
          durationMs={Number(props.durationMs ?? 1400)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<PixelReveal\n  gridSize={${Number(props.gridSize ?? 16)}}\n  pattern="${String(props.pattern ?? 'radial')}"\n  durationMs={${Number(props.durationMs ?? 1400)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'liquid-swap',
    name: 'LiquidSwap',
    category: 'images',
    family: 'Image Effects',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D sinusoidal horizontal liquid-ripple crossfade switcher transitioning smoothly between 3 procedural architectural plates.',
    tags: ['liquid', 'ripple', 'crossfade', 'canvas', 'switcher'],
    supportsReplay: false,
    defaults: {
      displacement: 36,
      durationMs: 950,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Fluid Refraction',
        values: {
          displacement: 36,
          durationMs: 950,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Deep Surge Ripple',
        values: {
          displacement: 60,
          durationMs: 1350,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Subtle Glass Shear',
        values: {
          displacement: 16,
          durationMs: 650,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'displacement', label: 'Wave Displacement', type: 'range', min: 12, max: 72, step: 4, unit: 'px' },
      { key: 'durationMs', label: 'Swap Duration', type: 'range', min: 450, max: 1650, step: 50, unit: 'ms' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'displacement', type: 'number', defaultValue: '36', description: 'Peak horizontal sinusoidal wave displacement amplitude in CSS pixels.' },
      { name: 'durationMs', type: 'number', defaultValue: '950', description: 'Duration of the liquid crossfade transition in milliseconds.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Highlight tint for ripple wave crests, switcher pills, and vector plates.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional outer container className.' },
    ],
    sourceCode: LiquidSwapSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <LiquidSwap
          displacement={Number(props.displacement ?? 36)}
          durationMs={Number(props.durationMs ?? 950)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<LiquidSwap\n  displacement={${Number(props.displacement ?? 36)}}\n  durationMs={${Number(props.durationMs ?? 950)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'shader-reveal-card',
    name: 'ShaderRevealCard',
    category: 'images',
    family: 'Image Effects',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D organic 2D FBM noise-threshold dissolve card sweeping smoothly from a 1:1 CAD wireframe silhouette into a shaded architectural plate on hover or click.',
    tags: ['dissolve', 'noise', 'wireframe', 'canvas', 'hover'],
    supportsReplay: true,
    defaults: {
      noiseScale: 5.0,
      edgeWidth: 0.12,
      revealSpeed: 1.1,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Calibrated FBM Dissolve',
        values: {
          noiseScale: 5.0,
          edgeWidth: 0.12,
          revealSpeed: 1.1,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Fine Luminous Frontier',
        values: {
          noiseScale: 8.5,
          edgeWidth: 0.22,
          revealSpeed: 1.8,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Broad Ink Sweep',
        values: {
          noiseScale: 3.0,
          edgeWidth: 0.06,
          revealSpeed: 0.7,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'noiseScale', label: 'Noise Frequency', type: 'range', min: 2, max: 12, step: 0.5 },
      { key: 'edgeWidth', label: 'Frontier Glow Width', type: 'range', min: 0.04, max: 0.28, step: 0.02 },
      { key: 'revealSpeed', label: 'Sweep Rate', type: 'range', min: 0.4, max: 2.4, step: 0.1, unit: 'x' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'noiseScale', type: 'number', defaultValue: '5.0', description: 'Spatial frequency of the deterministic 2D FBM dissolve threshold field.' },
      { name: 'edgeWidth', type: 'number', defaultValue: '0.12', description: 'Normalized width of the glowing dissolve frontier band.' },
      { name: 'revealSpeed', type: 'number', defaultValue: '1.1', description: 'Dissolve progression speed multiplier.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Glow hue along the active dissolve edge and CAD highlights.' },
      { name: 'replayKey', type: 'number', defaultValue: '0', description: 'Incrementing key to trigger a fresh dissolve sweep from CAD wireframe.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional outer container className.' },
    ],
    sourceCode: ShaderRevealCardSource,
    renderPreview: (props, replayKey) => (
      <div className="mx-auto w-full max-w-2xl">
        <ShaderRevealCard
          noiseScale={Number(props.noiseScale ?? 5.0)}
          edgeWidth={Number(props.edgeWidth ?? 0.12)}
          revealSpeed={Number(props.revealSpeed ?? 1.1)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<ShaderRevealCard\n  noiseScale={${Number(props.noiseScale ?? 5.0)}}\n  edgeWidth={${Number(props.edgeWidth ?? 0.12)}}\n  revealSpeed={${Number(props.revealSpeed ?? 1.1)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'accordion-gallery',
    name: 'AccordionGallery',
    category: 'images',
    family: 'Galleries & Carousels',
    engine: 'physics',
    isNew: true,
    summary:
      'Horizontal split-panel exhibition gallery driving slice expansion weights via harmonic spring physics on hover or click with smooth caption reveal.',
    tags: ['accordion', 'gallery', 'split', 'physics', 'spring'],
    supportsReplay: false,
    defaults: {
      expandedRatio: 3.6,
      gap: 10,
      hoverExpand: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Exhibition Split',
        values: {
          expandedRatio: 3.6,
          gap: 10,
          hoverExpand: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Widescreen Focal Slice',
        values: {
          expandedRatio: 5.4,
          gap: 16,
          hoverExpand: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Compact Click Index',
        values: {
          expandedRatio: 2.6,
          gap: 6,
          hoverExpand: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'expandedRatio', label: 'Expanded Ratio', type: 'range', min: 2.0, max: 6.0, step: 0.2, unit: 'x' },
      { key: 'gap', label: 'Slice Gap', type: 'range', min: 4, max: 24, step: 2, unit: 'px' },
      { key: 'hoverExpand', label: 'Expand on Hover', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'items', type: 'AccordionGalleryItem[]', defaultValue: 'DEFAULT_ACCORDION_GALLERY_ITEMS', description: 'Exhibition plates rendered as expandable vertical slices.' },
      { name: 'expandedRatio', type: 'number', defaultValue: '3.6', description: 'Relative flex weight of the expanded slice compared to collapsed slices (1.0).' },
      { name: 'gap', type: 'number', defaultValue: '10', description: 'Horizontal gap in CSS pixels between vertical slices.' },
      { name: 'hoverExpand', type: 'boolean', defaultValue: 'true', description: 'Expands slices automatically on pointer hover in addition to click.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Highlight tint for active panel borders, badges, and vector schematics.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional outer container className.' },
    ],
    sourceCode: AccordionGallerySource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-3xl">
        <AccordionGallery
          expandedRatio={Number(props.expandedRatio ?? 3.6)}
          gap={Number(props.gap ?? 10)}
          hoverExpand={Boolean(props.hoverExpand ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<AccordionGallery\n  expandedRatio={${Number(props.expandedRatio ?? 3.6)}}\n  gap={${Number(props.gap ?? 10)}}\n  hoverExpand={${Boolean(props.hoverExpand ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'zoom-loupe',
    name: 'ZoomLoupe',
    category: 'images',
    family: 'Image Effects',
    engine: 'canvas',
    isNew: true,
    summary:
      'Precision optical circular magnifying loupe hovering with damped spring inertia over a vector-crisp procedural technical blueprint canvas.',
    tags: ['loupe', 'magnifier', 'zoom', 'blueprint', 'canvas'],
    supportsReplay: false,
    defaults: {
      zoomFactor: 2.5,
      loupeSize: 150,
      showCrosshair: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Calibrated 2.5x Optic',
        values: {
          zoomFactor: 2.5,
          loupeSize: 150,
          showCrosshair: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Micro-Vernier Macro',
        values: {
          zoomFactor: 3.75,
          loupeSize: 190,
          showCrosshair: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Clean Wide Field',
        values: {
          zoomFactor: 1.75,
          loupeSize: 120,
          showCrosshair: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'zoomFactor', label: 'Magnification', type: 'range', min: 1.5, max: 4.0, step: 0.25, unit: 'x' },
      { key: 'loupeSize', label: 'Lens Diameter', type: 'range', min: 90, max: 230, step: 10, unit: 'px' },
      { key: 'showCrosshair', label: 'Vernier Crosshair', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'zoomFactor', type: 'number', defaultValue: '2.5', description: 'Optical magnification scale applied inside the circular lens.' },
      { name: 'loupeSize', type: 'number', defaultValue: '150', description: 'Diameter of the circular magnifying lens in CSS pixels.' },
      { name: 'showCrosshair', type: 'boolean', defaultValue: 'true', description: 'Renders precision open-aperture crosshair and vernier reticle inside the lens.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Highlight tint for lens bezel hairline, reticle, and blueprint callouts.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional outer wrapper className.' },
    ],
    sourceCode: ZoomLoupeSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <ZoomLoupe
          zoomFactor={Number(props.zoomFactor ?? 2.5)}
          loupeSize={Number(props.loupeSize ?? 150)}
          showCrosshair={Boolean(props.showCrosshair ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<ZoomLoupe\n  zoomFactor={${Number(props.zoomFactor ?? 2.5)}}\n  loupeSize={${Number(props.loupeSize ?? 150)}}\n  showCrosshair={${Boolean(props.showCrosshair ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'scroll-story-deck',
    name: 'ScrollStoryDeck',
    category: 'images',
    family: 'Scroll Stories',
    engine: 'physics',
    isNew: true,
    summary:
      'Self-contained scrollable editorial chapter showcase inside a framed viewport syncing sticky procedural architectural plates with spring-damped scroll progress.',
    tags: ['scroll', 'story', 'sticky', 'chapters', 'editorial'],
    supportsReplay: false,
    defaults: {
      showProgressRail: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Editorial Rail Active',
        values: {
          showProgressRail: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Cyan Blueprint Deck',
        values: {
          showProgressRail: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Minimal Rail-Free Scroll',
        values: {
          showProgressRail: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'showProgressRail', label: 'Show Progress Rail', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'chapters', type: 'ScrollStoryChapter[]', defaultValue: 'DEFAULT_SCROLL_STORY_CHAPTERS', description: 'Ordered editorial chapters paired with synchronized architectural plates.' },
      { name: 'showProgressRail', type: 'boolean', defaultValue: 'true', description: 'Displays the calibrated vertical progress rail and clickable chapter dots.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Highlight tint for active chapter cards, rail bar, and plate schematics.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional outer container className.' },
    ],
    sourceCode: ScrollStoryDeckSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-3xl">
        <ScrollStoryDeck
          showProgressRail={Boolean(props.showProgressRail ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<ScrollStoryDeck\n  showProgressRail={${Boolean(props.showProgressRail ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
