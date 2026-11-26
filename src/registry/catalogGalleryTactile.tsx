import React, { useRef } from 'react';
import { Command, Crosshair, Terminal } from 'lucide-react';
import type { ComponentEntry } from '../types/studio';

import { ParallaxCarousel } from '../components/kit/images/ParallaxCarousel';
import { PixelateHover, type PixelateMode } from '../components/kit/images/PixelateHover';
import { CardSpread } from '../components/kit/interface/CardSpread';
import { PageFlip } from '../components/kit/tactile/PageFlip';
import { PinScreen } from '../components/kit/tactile/PinScreen';
import { ElasticSticker } from '../components/kit/tactile/ElasticSticker';
import { AsciiCursor } from '../components/kit/cursors/AsciiCursor';

import ParallaxCarouselSource from '../components/kit/images/ParallaxCarousel.tsx?raw';
import PixelateHoverSource from '../components/kit/images/PixelateHover.tsx?raw';
import CardSpreadSource from '../components/kit/interface/CardSpread.tsx?raw';
import PageFlipSource from '../components/kit/tactile/PageFlip.tsx?raw';
import PinScreenSource from '../components/kit/tactile/PinScreen.tsx?raw';
import ElasticStickerSource from '../components/kit/tactile/ElasticSticker.tsx?raw';
import AsciiCursorSource from '../components/kit/cursors/AsciiCursor.tsx?raw';

function escapeAttr(val: string): string {
  return val.replace(/"/g, '\\"');
}

const AsciiCursorPreview: React.FC<{ props: Record<string, unknown> }> = ({ props }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const accent = String(props.accentColor ?? '#3B82F6');
  const charset = String(props.charset ?? '01+*:;.');

  return (
    <div
      ref={stageRef}
      className="relative flex h-[380px] w-full flex-col justify-between overflow-hidden rounded-xl border border-[#1E2230] bg-[#090B10] p-6 select-none"
      style={{ cursor: 'none' }}
    >
      <AsciiCursor
        containerRef={stageRef}
        charset={charset}
        spawnDistance={Number(props.spawnDistance ?? 14)}
        fadeSpeed={Number(props.fadeSpeed ?? 0.03)}
        fontSize={Number(props.fontSize ?? 14)}
        accentColor={accent}
        showCrosshair={Boolean(props.showCrosshair ?? true)}
      />

      <div className="relative z-10 flex items-center justify-between font-mono text-[10.5px] text-[#636875]">
        <span>SCOPED PLAYGROUND // ASCII GLYPH STREAM</span>
        <span>MOVE &amp; CLICK INSIDE FRAME</span>
      </div>

      <div className="relative z-10 flex flex-wrap items-center justify-center gap-4 py-6">
        <div className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#0F1117]/85 px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] backdrop-blur-sm">
          <Terminal className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
          <span>Glyph Emitter</span>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#0F1117]/85 px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] backdrop-blur-sm">
          <Crosshair className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
          <span>Click for Burst</span>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#0F1117]/85 px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] backdrop-blur-sm">
          <Command className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
          <span>Velocity Trail</span>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-[#1E2230] pt-3 font-mono text-[10.5px] text-[#636875]">
        <span>Velocity-aligned ASCII particles decay along pointer vector</span>
        <span style={{ color: accent }}>charset="{charset}"</span>
      </div>
    </div>
  );
};

export const GALLERY_TACTILE_CATALOG: ComponentEntry[] = [
  {
    id: 'parallax-carousel',
    name: 'ParallaxCarousel',
    category: 'images',
    family: 'Galleries & Carousels',
    engine: 'physics',
    isNew: true,
    summary:
      'Spring-damped horizontal slide deck with opposing inner-plate parallax, drag inertia, indicator dots, and keyboard navigation.',
    tags: ['carousel', 'parallax', 'gallery', 'physics', 'drag'],
    supportsReplay: false,
    defaults: {
      parallaxStrength: 36,
      cardGap: 20,
      loop: true,
      autoPlay: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Architectural',
        values: {
          parallaxStrength: 36,
          cardGap: 20,
          loop: true,
          autoPlay: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Deep Kinetic Shift',
        values: {
          parallaxStrength: 60,
          cardGap: 28,
          loop: true,
          autoPlay: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Tight Linear Rail',
        values: {
          parallaxStrength: 16,
          cardGap: 12,
          loop: false,
          autoPlay: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'parallaxStrength', label: 'Parallax Shift', type: 'range', min: 0, max: 72, step: 4, unit: 'px' },
      { key: 'cardGap', label: 'Card Gap', type: 'range', min: 8, max: 40, step: 4, unit: 'px' },
      { key: 'loop', label: 'Infinite Loop', type: 'boolean' },
      { key: 'autoPlay', label: 'Auto Advance', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'slides', type: 'ParallaxCarouselSlide[]', defaultValue: 'DEFAULT_CAROUSEL_SLIDES', description: 'Array of slide objects with optional custom imageSrc or built-in SVG plates.' },
      { name: 'parallaxStrength', type: 'number', defaultValue: '36', description: 'Maximum opposing horizontal offset of inner artwork in pixels.' },
      { name: 'cardGap', type: 'number', defaultValue: '20', description: 'Spacing in pixels between adjacent carousel frames.' },
      { name: 'loop', type: 'boolean', defaultValue: 'true', description: 'Enables continuous circular slide wrapping.' },
      { name: 'autoPlay', type: 'boolean', defaultValue: 'false', description: 'Advances slides automatically when idle and not hovered.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Highlight tint for active indicator dots, badges, and SVG schematics.' },
    ],
    sourceCode: ParallaxCarouselSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-3xl">
        <ParallaxCarousel
          parallaxStrength={Number(props.parallaxStrength ?? 36)}
          cardGap={Number(props.cardGap ?? 20)}
          loop={Boolean(props.loop ?? true)}
          autoPlay={Boolean(props.autoPlay ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<ParallaxCarousel\n  parallaxStrength={${Number(props.parallaxStrength ?? 36)}}\n  cardGap={${Number(props.cardGap ?? 20)}}\n  loop={${Boolean(props.loop ?? true)}}\n  autoPlay={${Boolean(props.autoPlay ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'pixelate-hover',
    name: 'PixelateHover',
    category: 'images',
    family: 'Image Effects',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D quantized mosaic reveal frame resolving procedural architectural geometry inside a proximity lens or full-frame hover.',
    tags: ['pixelate', 'mosaic', 'canvas', 'lens', 'hover'],
    supportsReplay: false,
    defaults: {
      mode: 'lens',
      pixelSize: 18,
      lensRadius: 110,
      revealSpeed: 0.18,
      accentColor: '#3B82F6',
      label: 'OPTIC // MOSAIC-04',
    },
    presets: [
      {
        label: 'Optical Spotlight',
        values: {
          mode: 'lens',
          pixelSize: 18,
          lensRadius: 110,
          revealSpeed: 0.18,
          accentColor: '#3B82F6',
          label: 'OPTIC // MOSAIC-04',
        },
      },
      {
        label: 'Coarse Full Reveal',
        values: {
          mode: 'full',
          pixelSize: 28,
          lensRadius: 150,
          revealSpeed: 0.12,
          accentColor: '#60A5FA',
          label: 'FRAME // FULL-SCAN',
        },
      },
      {
        label: 'Fine Precision Lens',
        values: {
          mode: 'lens',
          pixelSize: 12,
          lensRadius: 80,
          revealSpeed: 0.28,
          accentColor: '#ECEEF2',
          label: 'MACRO // 12PX-GRID',
        },
      },
    ],
    controls: [
      {
        key: 'mode',
        label: 'Reveal Mode',
        type: 'select',
        options: [
          { label: 'Proximity Lens', value: 'lens' },
          { label: 'Full Frame Hover', value: 'full' },
        ],
      },
      { key: 'pixelSize', label: 'Mosaic Block', type: 'range', min: 6, max: 36, step: 2, unit: 'px' },
      { key: 'lensRadius', label: 'Lens Radius', type: 'range', min: 50, max: 200, step: 10, unit: 'px' },
      { key: 'revealSpeed', label: 'Resolve Speed', type: 'range', min: 0.06, max: 0.40, step: 0.02 },
      { key: 'label', label: 'Frame Label', type: 'text' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'mode', type: "'lens' | 'full'", defaultValue: "'lens'", description: 'Selects localized cursor spotlight or whole-canvas hover resolution.' },
      { name: 'pixelSize', type: 'number', defaultValue: '18', description: 'Quantized mosaic block width and height in CSS pixels.' },
      { name: 'lensRadius', type: 'number', defaultValue: '110', description: 'Radius of the clarity spotlight around the pointer in lens mode.' },
      { name: 'revealSpeed', type: 'number', defaultValue: '0.18', description: 'Exponential smoothing rate for pixel-to-vector clarity transitions.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Accent hue for vector geometry highlights and lens reticle.' },
      { name: 'label', type: 'string', defaultValue: "'OPTIC // MOSAIC-04'", description: 'Monospace frame identifier shown in top-left telemetry badge.' },
    ],
    sourceCode: PixelateHoverSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <PixelateHover
          mode={(props.mode as PixelateMode) ?? 'lens'}
          pixelSize={Number(props.pixelSize ?? 18)}
          lensRadius={Number(props.lensRadius ?? 110)}
          revealSpeed={Number(props.revealSpeed ?? 0.18)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          label={String(props.label ?? 'OPTIC // MOSAIC-04')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<PixelateHover\n  mode="${String(props.mode ?? 'lens')}"\n  pixelSize={${Number(props.pixelSize ?? 18)}}\n  lensRadius={${Number(props.lensRadius ?? 110)}}\n  revealSpeed={${Number(props.revealSpeed ?? 0.18)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  label="${escapeAttr(String(props.label ?? 'OPTIC // MOSAIC-04'))}"\n/>`,
  },

  {
    id: 'card-spread',
    name: 'CardSpread',
    category: 'interface',
    family: 'Cards & Widgets',
    engine: 'css-3d',
    isNew: true,
    summary:
      'Fanned 5-card 3D spatial deck expanding smoothly on hover with click-to-front focus, keyboard cycling, and monochrome telemetry schematics.',
    tags: ['cards', 'fan', 'deck', 'css-3d', 'spatial'],
    supportsReplay: false,
    defaults: {
      spreadAngle: 10,
      spreadOffset: 38,
      hoverExpand: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced 5-Card Fan',
        values: {
          spreadAngle: 10,
          spreadOffset: 38,
          hoverExpand: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Wide Architectural Arc',
        values: {
          spreadAngle: 16,
          spreadOffset: 56,
          hoverExpand: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Compact Static Deck',
        values: {
          spreadAngle: 5,
          spreadOffset: 24,
          hoverExpand: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'spreadAngle', label: 'Fan Angle', type: 'range', min: 2, max: 20, step: 1, unit: 'deg' },
      { key: 'spreadOffset', label: 'Slot Spread', type: 'range', min: 14, max: 70, step: 2, unit: 'px' },
      { key: 'hoverExpand', label: 'Expand on Hover', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'cards', type: 'CardSpreadItem[]', defaultValue: 'DEFAULT_SPREAD_CARDS', description: 'Array of card items rendered in the fanned spatial stack.' },
      { name: 'spreadAngle', type: 'number', defaultValue: '10', description: 'Rotation angle step in degrees per adjacent card slot.' },
      { name: 'spreadOffset', type: 'number', defaultValue: '38', description: 'Horizontal pixel spacing between fanned cards.' },
      { name: 'hoverExpand', type: 'boolean', defaultValue: 'true', description: 'Widens the card fan smoothly when pointer hovers the deck.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Highlight tint for the active front card border and schematic.' },
    ],
    sourceCode: CardSpreadSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <CardSpread
          spreadAngle={Number(props.spreadAngle ?? 10)}
          spreadOffset={Number(props.spreadOffset ?? 38)}
          hoverExpand={Boolean(props.hoverExpand ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<CardSpread\n  spreadAngle={${Number(props.spreadAngle ?? 10)}}\n  spreadOffset={${Number(props.spreadOffset ?? 38)}}\n  hoverExpand={${Boolean(props.hoverExpand ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'page-flip',
    name: 'PageFlip',
    category: 'tactile',
    family: 'Tactile & Physics',
    engine: 'css-3d',
    isNew: true,
    summary:
      '3D CSS perspective architectural zine folio with dual-hinged curved paper turns, dynamic spine specular sheen, and multi-spread typography.',
    tags: ['book', 'page-flip', 'css-3d', 'tactile', 'editorial'],
    supportsReplay: false,
    defaults: {
      flipDurationMs: 650,
      perspective: 1400,
      showControls: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Editorial Monograph',
        values: {
          flipDurationMs: 650,
          perspective: 1400,
          showControls: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Crisp Rapid Leaf',
        values: {
          flipDurationMs: 450,
          perspective: 1100,
          showControls: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Heavy Archival Folio',
        values: {
          flipDurationMs: 950,
          perspective: 1900,
          showControls: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'flipDurationMs', label: 'Turn Duration', type: 'range', min: 300, max: 1200, step: 50, unit: 'ms' },
      { key: 'perspective', label: 'Perspective', type: 'range', min: 800, max: 2200, step: 100, unit: 'px' },
      { key: 'showControls', label: 'Show Pagination', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'leaves', type: 'PageFlipLeaf[]', defaultValue: 'DEFAULT_FOLIO_LEAVES', description: 'Hinged double-sided folio sheets with front and back spread plates.' },
      { name: 'flipDurationMs', type: 'number', defaultValue: '650', description: 'Full 180-degree page turn duration in milliseconds.' },
      { name: 'perspective', type: 'number', defaultValue: '1400', description: '3D CSS perspective distance controlling foreshortening depth.' },
      { name: 'showControls', type: 'boolean', defaultValue: 'true', description: 'Displays Prev/Next buttons and clickable spread dot indicators.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Accent color for folio page numbers, diagrams, and active dots.' },
    ],
    sourceCode: PageFlipSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <PageFlip
          flipDurationMs={Number(props.flipDurationMs ?? 650)}
          perspective={Number(props.perspective ?? 1400)}
          showControls={Boolean(props.showControls ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<PageFlip\n  flipDurationMs={${Number(props.flipDurationMs ?? 650)}}\n  perspective={${Number(props.perspective ?? 1400)}}\n  showControls={${Boolean(props.showControls ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'pin-screen',
    name: 'PinScreen',
    category: 'tactile',
    family: 'Tactile & Physics',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D interactive 3D metallic pin-art board where pointer hover and press sculpt shaded cylindrical pins with spring rebound.',
    tags: ['pin-art', '3d', 'canvas', 'tactile', 'spring'],
    supportsReplay: false,
    defaults: {
      cols: 28,
      rows: 18,
      pinRadius: 4.5,
      extrudeDepth: 24,
      reboundSpeed: 0.14,
      pinColor: '#8E96A8',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      autoWave: true,
    },
    presets: [
      {
        label: 'Machined Steel Relief',
        values: {
          cols: 28,
          rows: 18,
          pinRadius: 4.5,
          extrudeDepth: 24,
          reboundSpeed: 0.14,
          pinColor: '#8E96A8',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          autoWave: true,
        },
      },
      {
        label: 'Fine High-Density Pins',
        values: {
          cols: 38,
          rows: 24,
          pinRadius: 3.5,
          extrudeDepth: 34,
          reboundSpeed: 0.24,
          pinColor: '#7D8699',
          accentColor: '#60A5FA',
          backgroundColor: '#08090C',
          autoWave: true,
        },
      },
      {
        label: 'Heavy Brass Matrix',
        values: {
          cols: 20,
          rows: 14,
          pinRadius: 6.5,
          extrudeDepth: 16,
          reboundSpeed: 0.08,
          pinColor: '#9499A6',
          accentColor: '#ECEEF2',
          backgroundColor: '#0A0B0E',
          autoWave: false,
        },
      },
    ],
    controls: [
      { key: 'cols', label: 'Columns', type: 'range', min: 14, max: 44, step: 2 },
      { key: 'rows', label: 'Rows', type: 'range', min: 10, max: 28, step: 2 },
      { key: 'pinRadius', label: 'Pin Radius', type: 'range', min: 2.5, max: 8.0, step: 0.5, unit: 'px' },
      { key: 'extrudeDepth', label: 'Extrude Height', type: 'range', min: 8, max: 44, step: 2, unit: 'px' },
      { key: 'reboundSpeed', label: 'Spring Rebound', type: 'range', min: 0.04, max: 0.36, step: 0.02 },
      { key: 'autoWave', label: 'Ambient Wave', type: 'boolean' },
      { key: 'pinColor', label: 'Pin Metal Color', type: 'color' },
      { key: 'accentColor', label: 'Peak Accent', type: 'color' },
      { key: 'backgroundColor', label: 'Canvas Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'cols', type: 'number', defaultValue: '28', description: 'Horizontal pin grid column count.' },
      { name: 'rows', type: 'number', defaultValue: '18', description: 'Vertical pin grid row count.' },
      { name: 'pinRadius', type: 'number', defaultValue: '4.5', description: 'Base cylindrical pin cap radius in CSS pixels.' },
      { name: 'extrudeDepth', type: 'number', defaultValue: '24', description: 'Maximum 3D vertical extrusion height in CSS pixels.' },
      { name: 'reboundSpeed', type: 'number', defaultValue: '0.14', description: 'Spring stiffness and damping rate for tactile pin rebound.' },
      { name: 'pinColor', type: 'string', defaultValue: "'#8E96A8'", description: 'Resting metallic pin head color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Color blended onto elevated pin heads.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque canvas fill behind the pin board chassis.' },
      { name: 'autoWave', type: 'boolean', defaultValue: 'true', description: 'Animates a gentle harmonic surface ripple when idle.' },
    ],
    sourceCode: PinScreenSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <PinScreen
          cols={Number(props.cols ?? 28)}
          rows={Number(props.rows ?? 18)}
          pinRadius={Number(props.pinRadius ?? 4.5)}
          extrudeDepth={Number(props.extrudeDepth ?? 24)}
          reboundSpeed={Number(props.reboundSpeed ?? 0.14)}
          pinColor={String(props.pinColor ?? '#8E96A8')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          autoWave={Boolean(props.autoWave ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<PinScreen\n  cols={${Number(props.cols ?? 28)}}\n  rows={${Number(props.rows ?? 18)}}\n  pinRadius={${Number(props.pinRadius ?? 4.5)}}\n  extrudeDepth={${Number(props.extrudeDepth ?? 24)}}\n  reboundSpeed={${Number(props.reboundSpeed ?? 0.14)}}\n  pinColor="${String(props.pinColor ?? '#8E96A8')}"\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  autoWave={${Boolean(props.autoWave ?? true)}}\n/>`,
  },

  {
    id: 'elastic-sticker',
    name: 'ElasticSticker',
    category: 'tactile',
    family: 'Tactile & Physics',
    engine: 'physics',
    isNew: true,
    summary:
      'Peelable and draggable die-cut technical badge featuring corner peel curl, specular foil sheen, velocity squash/stretch, and damped spring snap-back.',
    tags: ['sticker', 'elastic', 'spring', 'peel', 'physics'],
    supportsReplay: false,
    defaults: {
      label: 'KINETIKA LABS',
      code: 'SPEC // 09',
      stiffness: 0.18,
      damping: 0.78,
      peelIntensity: 0.75,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Calibrated Snap',
        values: {
          label: 'KINETIKA LABS',
          code: 'SPEC // 09',
          stiffness: 0.18,
          damping: 0.78,
          peelIntensity: 0.75,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Foil Bouncy',
        values: {
          label: 'ORBITAL CORE',
          code: 'UNIT // A4',
          stiffness: 0.28,
          damping: 0.86,
          peelIntensity: 1.05,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Heavy Damped Vinyl',
        values: {
          label: 'MONO SEAL',
          code: 'REV // 02',
          stiffness: 0.10,
          damping: 0.70,
          peelIntensity: 0.40,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'label', label: 'Badge Label', type: 'text' },
      { key: 'code', label: 'Serial Code', type: 'text' },
      { key: 'stiffness', label: 'Spring Stiffness', type: 'range', min: 0.06, max: 0.36, step: 0.02 },
      { key: 'damping', label: 'Spring Damping', type: 'range', min: 0.60, max: 0.92, step: 0.02 },
      { key: 'peelIntensity', label: 'Peel & Sheen', type: 'range', min: 0.20, max: 1.20, step: 0.05 },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'label', type: 'string', defaultValue: "'KINETIKA LABS'", description: 'Primary display title printed on the die-cut badge.' },
      { name: 'code', type: 'string', defaultValue: "'SPEC // 09'", description: 'Monospace serial tag in the badge header.' },
      { name: 'stiffness', type: 'number', defaultValue: '0.18', description: 'Harmonic spring stiffness governing snap-back speed.' },
      { name: 'damping', type: 'number', defaultValue: '0.78', description: 'Velocity retention per 60Hz frame during spring rebound.' },
      { name: 'peelIntensity', type: 'number', defaultValue: '0.75', description: 'Strength of the corner fold curl and metallic foil sheen.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Foil accent color for tags, barcode ticks, and tether line.' },
    ],
    sourceCode: ElasticStickerSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-xl">
        <ElasticSticker
          label={String(props.label ?? 'KINETIKA LABS')}
          code={String(props.code ?? 'SPEC // 09')}
          stiffness={Number(props.stiffness ?? 0.18)}
          damping={Number(props.damping ?? 0.78)}
          peelIntensity={Number(props.peelIntensity ?? 0.75)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<ElasticSticker\n  label="${escapeAttr(String(props.label ?? 'KINETIKA LABS'))}"\n  code="${escapeAttr(String(props.code ?? 'SPEC // 09'))}"\n  stiffness={${Number(props.stiffness ?? 0.18)}}\n  damping={${Number(props.damping ?? 0.78)}}\n  peelIntensity={${Number(props.peelIntensity ?? 0.75)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'ascii-cursor',
    name: 'AsciiCursor',
    category: 'cursors',
    family: 'Cursor Trails',
    engine: 'canvas',
    isNew: true,
    summary:
      'Container-scoped Canvas 2D monospace ASCII trail emitter spawning decaying velocity-aligned characters with click bursts and coarse-pointer guard.',
    tags: ['cursor', 'ascii', 'trail', 'canvas', 'monospace'],
    supportsReplay: false,
    defaults: {
      charset: '01+*:;.',
      spawnDistance: 14,
      fadeSpeed: 0.03,
      fontSize: 14,
      accentColor: '#3B82F6',
      showCrosshair: true,
    },
    presets: [
      {
        label: 'Binary Telemetry',
        values: {
          charset: '01+*:;.',
          spawnDistance: 14,
          fadeSpeed: 0.03,
          fontSize: 14,
          accentColor: '#3B82F6',
          showCrosshair: true,
        },
      },
      {
        label: 'Dense Matrix Stream',
        values: {
          charset: '.:+*#%@',
          spawnDistance: 10,
          fadeSpeed: 0.02,
          fontSize: 12,
          accentColor: '#60A5FA',
          showCrosshair: true,
        },
      },
      {
        label: 'Minimal Vector Ticks',
        values: {
          charset: '+/-\\|',
          spawnDistance: 22,
          fadeSpeed: 0.05,
          fontSize: 18,
          accentColor: '#ECEEF2',
          showCrosshair: false,
        },
      },
    ],
    controls: [
      { key: 'charset', label: 'Glyph Charset', type: 'text' },
      { key: 'spawnDistance', label: 'Spawn Pitch', type: 'range', min: 6, max: 36, step: 2, unit: 'px' },
      { key: 'fadeSpeed', label: 'Decay Rate', type: 'range', min: 0.01, max: 0.08, step: 0.01 },
      { key: 'fontSize', label: 'Glyph Size', type: 'range', min: 10, max: 24, step: 1, unit: 'px' },
      { key: 'showCrosshair', label: 'Show Crosshair', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'charset', type: 'string', defaultValue: "'01+*:;.'", description: 'Sequence of monospace characters cycled along pointer travel.' },
      { name: 'spawnDistance', type: 'number', defaultValue: '14', description: 'Minimum pointer distance in pixels before emitting the next glyph.' },
      { name: 'fadeSpeed', type: 'number', defaultValue: '0.03', description: 'Per-frame opacity decay rate normalized to 60Hz.' },
      { name: 'fontSize', type: 'number', defaultValue: '14', description: 'Rendered glyph font size in CSS pixels.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Accent color for highlighted glyphs and crosshair reticle.' },
      { name: 'showCrosshair', type: 'boolean', defaultValue: 'true', description: 'Draws a precision crosshair and live local coordinates.' },
      { name: 'containerRef', type: 'RefObject<HTMLElement | null>', defaultValue: 'undefined', description: 'Optional container ref scoping cursor tracking inside a stage element.' },
    ],
    sourceCode: AsciiCursorSource,
    renderPreview: (props) => <AsciiCursorPreview props={props} />,
    generateUsage: (props) =>
      `<AsciiCursor\n  charset="${escapeAttr(String(props.charset ?? '01+*:;.'))}"\n  spawnDistance={${Number(props.spawnDistance ?? 14)}}\n  fadeSpeed={${Number(props.fadeSpeed ?? 0.03)}}\n  fontSize={${Number(props.fontSize ?? 14)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  showCrosshair={${Boolean(props.showCrosshair ?? true)}}\n/>`,
  },
];
