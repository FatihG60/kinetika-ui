import type { ComponentEntry } from '../types/studio';

import { RotatingCards } from '../components/kit/images/RotatingCards';
import { InfiniteGallery } from '../components/kit/images/InfiniteGallery';
import { HoverPreviewList } from '../components/kit/images/HoverPreviewList';
import { CircleGallery } from '../components/kit/images/CircleGallery';
import { PhotonKnot } from '../components/kit/tactile/PhotonKnot';
import { ReceiptPrinter } from '../components/kit/tactile/ReceiptPrinter';
import { TumbleWall } from '../components/kit/tactile/TumbleWall';

import RotatingCardsSource from '../components/kit/images/RotatingCards.tsx?raw';
import InfiniteGallerySource from '../components/kit/images/InfiniteGallery.tsx?raw';
import HoverPreviewListSource from '../components/kit/images/HoverPreviewList.tsx?raw';
import CircleGallerySource from '../components/kit/images/CircleGallery.tsx?raw';
import PhotonKnotSource from '../components/kit/tactile/PhotonKnot.tsx?raw';
import ReceiptPrinterSource from '../components/kit/tactile/ReceiptPrinter.tsx?raw';
import TumbleWallSource from '../components/kit/tactile/TumbleWall.tsx?raw';

function escapeAttr(val: string): string {
  return val.replace(/"/g, '\\"');
}

export const WAVE3_GALLERY_TACTILE_CATALOG: ComponentEntry[] = [
  {
    id: 'rotating-cards',
    name: 'RotatingCards',
    category: 'images',
    family: 'Galleries & Carousels',
    engine: 'css-3d',
    isNew: true,
    summary:
      'Interactive 3D cylindrical ring turntable arranging 6 procedural architectural plates via rotateY and translateZ with drag-to-spin inertia, Prev/Next buttons, and front-card emphasis.',
    tags: ['3d', 'carousel', 'turntable', 'css-3d', 'cylinder'],
    supportsReplay: false,
    defaults: {
      radius: 260,
      autoRotateSpeed: 12,
      cardWidth: 200,
      accentColor: '#3B82F6',
      interactive: true,
    },
    presets: [
      {
        label: 'Orbital Ring Turntable',
        values: {
          radius: 260,
          autoRotateSpeed: 12,
          cardWidth: 200,
          accentColor: '#3B82F6',
          interactive: true,
        },
      },
      {
        label: 'Wide Rapid Carousel',
        values: {
          radius: 320,
          autoRotateSpeed: 26,
          cardWidth: 220,
          accentColor: '#60A5FA',
          interactive: true,
        },
      },
      {
        label: 'Static Inspection Ring',
        values: {
          radius: 210,
          autoRotateSpeed: 0,
          cardWidth: 160,
          accentColor: '#ECEEF2',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'radius', label: 'Cylinder Radius', type: 'range', min: 180, max: 360, step: 10, unit: 'px' },
      { key: 'autoRotateSpeed', label: 'Spin Velocity', type: 'range', min: 0, max: 40, step: 2, unit: 'deg/s' },
      { key: 'cardWidth', label: 'Plate Width', type: 'range', min: 140, max: 260, step: 10, unit: 'px' },
      { key: 'interactive', label: 'Drag & Click Orbit', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'items', type: 'RotatingCardItem[]', defaultValue: 'DEFAULT_ROTATING_CARDS', description: 'Array of plates arranged evenly around the 3D cylindrical ring.' },
      { name: 'radius', type: 'number', defaultValue: '260', description: 'Cylindrical ring depth radius in CSS pixels.' },
      { name: 'autoRotateSpeed', type: 'number', defaultValue: '12', description: 'Idle turntable rotation rate in degrees per second.' },
      { name: 'cardWidth', type: 'number', defaultValue: '200', description: 'Width of each curved ring plate in CSS pixels.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Highlight tint for front-card border emphasis, markers, and vector schematics.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Enables pointer drag-to-spin inertia, card click focus, and arrow key stepping.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional Tailwind or custom className on the outer frame.' },
    ],
    sourceCode: RotatingCardsSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-3xl">
        <RotatingCards
          radius={Number(props.radius ?? 260)}
          autoRotateSpeed={Number(props.autoRotateSpeed ?? 12)}
          cardWidth={Number(props.cardWidth ?? 200)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<RotatingCards\n  radius={${Number(props.radius ?? 260)}}\n  autoRotateSpeed={${Number(props.autoRotateSpeed ?? 12)}}\n  cardWidth={${Number(props.cardWidth ?? 200)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  interactive={${Boolean(props.interactive ?? true)}}\n/>`,
  },

  {
    id: 'infinite-gallery',
    name: 'InfiniteGallery',
    category: 'images',
    family: 'Galleries & Carousels',
    engine: 'physics',
    isNew: true,
    summary:
      'Dual-row counter-scrolling RAF zero-rerender infinite exhibition wall of procedural architectural plates with smooth hover deceleration and click-to-inspect lightbox modal.',
    tags: ['gallery', 'infinite', 'marquee', 'lightbox', 'raf'],
    supportsReplay: false,
    defaults: {
      speed: 48,
      cardGap: 16,
      dualRow: true,
      pauseOnHover: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Dual Counter-Stream',
        values: {
          speed: 48,
          cardGap: 16,
          dualRow: true,
          pauseOnHover: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Velocity Wall',
        values: {
          speed: 84,
          cardGap: 24,
          dualRow: true,
          pauseOnHover: false,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Single Monograph Rail',
        values: {
          speed: 28,
          cardGap: 12,
          dualRow: false,
          pauseOnHover: true,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'speed', label: 'Stream Velocity', type: 'range', min: 12, max: 120, step: 4, unit: 'px/s' },
      { key: 'cardGap', label: 'Plate Gap', type: 'range', min: 8, max: 36, step: 4, unit: 'px' },
      { key: 'dualRow', label: 'Dual Counter Rows', type: 'boolean' },
      { key: 'pauseOnHover', label: 'Brake on Hover', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'items', type: 'InfiniteGalleryItem[]', defaultValue: 'DEFAULT_INFINITE_GALLERY_ITEMS', description: 'Exhibition plates rendered seamlessly across the looped horizontal tracks.' },
      { name: 'speed', type: 'number', defaultValue: '48', description: 'Base horizontal stream velocity in CSS pixels per second.' },
      { name: 'cardGap', type: 'number', defaultValue: '16', description: 'Spacing in pixels between exhibition plates and rows.' },
      { name: 'dualRow', type: 'boolean', defaultValue: 'true', description: 'Displays a second counter-scrolling exhibition row underneath.' },
      { name: 'pauseOnHover', type: 'boolean', defaultValue: 'true', description: 'Smoothly brakes stream velocity while the pointer hovers inside the wall.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Highlight tint for plate codes, schematics, and lightbox borders.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional outer container className.' },
    ],
    sourceCode: InfiniteGallerySource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-3xl">
        <InfiniteGallery
          speed={Number(props.speed ?? 48)}
          cardGap={Number(props.cardGap ?? 16)}
          dualRow={Boolean(props.dualRow ?? true)}
          pauseOnHover={Boolean(props.pauseOnHover ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<InfiniteGallery\n  speed={${Number(props.speed ?? 48)}}\n  cardGap={${Number(props.cardGap ?? 16)}}\n  dualRow={${Boolean(props.dualRow ?? true)}}\n  pauseOnHover={${Boolean(props.pauseOnHover ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'hover-preview-list',
    name: 'HoverPreviewList',
    category: 'images',
    family: 'Image Effects',
    engine: 'physics',
    isNew: true,
    summary:
      'Editorial numbered index list where hovering any project row spawns a spring-damped floating visual preview plate smoothly tracking pointer coordinates inside the container.',
    tags: ['hover', 'preview', 'list', 'spring', 'editorial'],
    supportsReplay: false,
    defaults: {
      stiffness: 0.18,
      previewScale: 1.0,
      showIndex: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Calibrated Spring',
        values: {
          stiffness: 0.18,
          previewScale: 1.0,
          showIndex: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Snappy Macro Card',
        values: {
          stiffness: 0.3,
          previewScale: 1.2,
          showIndex: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Damped Minimal Index',
        values: {
          stiffness: 0.1,
          previewScale: 0.8,
          showIndex: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'stiffness', label: 'Spring Stiffness', type: 'range', min: 0.06, max: 0.38, step: 0.02 },
      { key: 'previewScale', label: 'Preview Scale', type: 'range', min: 0.7, max: 1.3, step: 0.1, unit: 'x' },
      { key: 'showIndex', label: 'Show Index Numbers', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'items', type: 'HoverPreviewItem[]', defaultValue: 'DEFAULT_HOVER_PREVIEW_ITEMS', description: 'Ordered editorial project rows with codes, specs, and SVG plates.' },
      { name: 'stiffness', type: 'number', defaultValue: '0.18', description: 'Harmonic spring stiffness governing floating preview follow response.' },
      { name: 'previewScale', type: 'number', defaultValue: '1.0', description: 'Scale multiplier applied to the floating preview card.' },
      { name: 'showIndex', type: 'boolean', defaultValue: 'true', description: 'Renders the tabular index column on the left side of each row.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Highlight hue for active row badges, arrows, and preview border glow.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional outer container className.' },
    ],
    sourceCode: HoverPreviewListSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <HoverPreviewList
          stiffness={Number(props.stiffness ?? 0.18)}
          previewScale={Number(props.previewScale ?? 1.0)}
          showIndex={Boolean(props.showIndex ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<HoverPreviewList\n  stiffness={${Number(props.stiffness ?? 0.18)}}\n  previewScale={${Number(props.previewScale ?? 1.0)}}\n  showIndex={${Boolean(props.showIndex ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'circle-gallery',
    name: 'CircleGallery',
    category: 'images',
    family: 'Galleries & Carousels',
    engine: 'physics',
    isNew: true,
    summary:
      'Radial curved exhibition wheel positioning plates along a large orbital arc rotating smoothly via pointer drag momentum, Prev/Next buttons, or keyboard arrows.',
    tags: ['wheel', 'radial', 'arc', 'gallery', 'physics'],
    supportsReplay: false,
    defaults: {
      arcRadius: 520,
      angleSpread: 18,
      autoRotate: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Orbital Arc',
        values: {
          arcRadius: 520,
          angleSpread: 18,
          autoRotate: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Broad Horizon Sweep',
        values: {
          arcRadius: 680,
          angleSpread: 14,
          autoRotate: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Tight Steep Wheel',
        values: {
          arcRadius: 400,
          angleSpread: 24,
          autoRotate: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'arcRadius', label: 'Orbital Radius', type: 'range', min: 360, max: 760, step: 20, unit: 'px' },
      { key: 'angleSpread', label: 'Angular Spread', type: 'range', min: 10, max: 28, step: 2, unit: 'deg' },
      { key: 'autoRotate', label: 'Auto Advance', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'items', type: 'CircleGalleryItem[]', defaultValue: 'DEFAULT_CIRCLE_GALLERY_ITEMS', description: 'Plates positioned radially along the circular orbital wheel.' },
      { name: 'arcRadius', type: 'number', defaultValue: '520', description: 'Radius of the curved orbital arc in CSS pixels.' },
      { name: 'angleSpread', type: 'number', defaultValue: '18', description: 'Angular spacing in degrees between adjacent wheel plates.' },
      { name: 'autoRotate', type: 'boolean', defaultValue: 'false', description: 'Advances plates automatically around the arc when idle.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Highlight color for active apex plate, calibration tick, and indicators.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional outer container className.' },
    ],
    sourceCode: CircleGallerySource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-3xl">
        <CircleGallery
          arcRadius={Number(props.arcRadius ?? 520)}
          angleSpread={Number(props.angleSpread ?? 18)}
          autoRotate={Boolean(props.autoRotate ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<CircleGallery\n  arcRadius={${Number(props.arcRadius ?? 520)}}\n  angleSpread={${Number(props.angleSpread ?? 18)}}\n  autoRotate={${Boolean(props.autoRotate ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'photon-knot',
    name: 'PhotonKnot',
    category: 'tactile',
    family: 'Orbs & Shapes',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D 3D parametric (p, q) torus/trefoil knot ribbon sorted back-to-front with traveling luminous photon pulses and pointer drag-to-orbit inertia.',
    tags: ['3d', 'torus-knot', 'canvas', 'photon', 'orbit'],
    supportsReplay: false,
    defaults: {
      pLoops: 2,
      qLoops: 3,
      pulseSpeed: 0.45,
      ribbonWidth: 12,
      baseColor: '#4A5368',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Trefoil (2, 3)',
        values: {
          pLoops: 2,
          qLoops: 3,
          pulseSpeed: 0.45,
          ribbonWidth: 12,
          baseColor: '#4A5368',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Harmonic Braid (3, 5)',
        values: {
          pLoops: 3,
          qLoops: 5,
          pulseSpeed: 0.85,
          ribbonWidth: 8,
          baseColor: '#56617A',
          accentColor: '#60A5FA',
          backgroundColor: '#08090C',
          interactive: true,
        },
      },
      {
        label: 'Heavy Cinquefoil (2, 7)',
        values: {
          pLoops: 2,
          qLoops: 7,
          pulseSpeed: 0.25,
          ribbonWidth: 18,
          baseColor: '#4F5666',
          accentColor: '#ECEEF2',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'pLoops', label: 'P Winding Loops', type: 'range', min: 1, max: 5, step: 1 },
      { key: 'qLoops', label: 'Q Winding Loops', type: 'range', min: 2, max: 7, step: 1 },
      { key: 'pulseSpeed', label: 'Photon Speed', type: 'range', min: 0.05, max: 1.2, step: 0.05, unit: 'Hz' },
      { key: 'ribbonWidth', label: 'Ribbon Width', type: 'range', min: 4, max: 24, step: 2, unit: 'px' },
      { key: 'interactive', label: 'Drag to Orbit', type: 'boolean' },
      { key: 'baseColor', label: 'Ribbon Metal', type: 'color' },
      { key: 'accentColor', label: 'Photon Color', type: 'color' },
      { key: 'backgroundColor', label: 'Canvas Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'pLoops', type: 'number', defaultValue: '2', description: 'Longitudinal winding parameter p of the torus knot.' },
      { name: 'qLoops', type: 'number', defaultValue: '3', description: 'Meridional winding parameter q of the torus knot.' },
      { name: 'pulseSpeed', type: 'number', defaultValue: '0.45', description: 'Speed of traveling luminous photon packets in Hz.' },
      { name: 'ribbonWidth', type: 'number', defaultValue: '12', description: 'Base stroke thickness of the depth-sorted 3D ribbon in CSS pixels.' },
      { name: 'baseColor', type: 'string', defaultValue: "'#4A5368'", description: 'Resting shaded metallic color of unlit ribbon segments.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Luminous photon packet tint and outer glow color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque canvas fill behind the knot geometry.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Enables pointer drag-to-orbit angular inertia.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional outer wrapper className.' },
    ],
    sourceCode: PhotonKnotSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <PhotonKnot
          pLoops={Number(props.pLoops ?? 2)}
          qLoops={Number(props.qLoops ?? 3)}
          pulseSpeed={Number(props.pulseSpeed ?? 0.45)}
          ribbonWidth={Number(props.ribbonWidth ?? 12)}
          baseColor={String(props.baseColor ?? '#4A5368')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<PhotonKnot\n  pLoops={${Number(props.pLoops ?? 2)}}\n  qLoops={${Number(props.qLoops ?? 3)}}\n  pulseSpeed={${Number(props.pulseSpeed ?? 0.45)}}\n  ribbonWidth={${Number(props.ribbonWidth ?? 12)}}\n  baseColor="${String(props.baseColor ?? '#4A5368')}"\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  interactive={${Boolean(props.interactive ?? true)}}\n/>`,
  },

  {
    id: 'receipt-printer',
    name: 'ReceiptPrinter',
    category: 'tactile',
    family: 'Tactile & Physics',
    engine: 'physics',
    isNew: true,
    summary:
      'Tactile dark thermal printer slot feeding out a serrated-edge monochrome build/deployment receipt line-by-line with realistic paper feed motion, tear-off click gesture, and Reprint button.',
    tags: ['printer', 'receipt', 'tactile', 'thermal', 'deployment'],
    supportsReplay: true,
    defaults: {
      merchant: 'KINETIKA BUILD LABS',
      printSpeed: 180,
      autoPrint: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Build Ledger Feed',
        values: {
          merchant: 'KINETIKA BUILD LABS',
          printSpeed: 180,
          autoPrint: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Speed Dispatch',
        values: {
          merchant: 'EDGE CLUSTER PROD-04',
          printSpeed: 100,
          autoPrint: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Slow Archival Thermal',
        values: {
          merchant: 'MONO FOUNDRY SPEC',
          printSpeed: 280,
          autoPrint: true,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'merchant', label: 'Header Title', type: 'text', placeholder: 'KINETIKA BUILD LABS' },
      { key: 'printSpeed', label: 'Feed Interval', type: 'range', min: 80, max: 360, step: 20, unit: 'ms/line' },
      { key: 'autoPrint', label: 'Auto Feed', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'merchant', type: 'string', defaultValue: "'KINETIKA BUILD LABS'", description: 'Header title printed at the top of the thermal build ledger.' },
      { name: 'printSpeed', type: 'number', defaultValue: '180', description: 'Delay in milliseconds between consecutive thermal line feeds.' },
      { name: 'autoPrint', type: 'boolean', defaultValue: 'true', description: 'Starts feeding the receipt automatically on mount or replay.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Tint for thermal head glow, verification stamp, and accent lines.' },
      { name: 'replayKey', type: 'number', defaultValue: '0', description: 'Incrementing key to reset and restart receipt feeding.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional outer container className.' },
    ],
    sourceCode: ReceiptPrinterSource,
    renderPreview: (props, replayKey) => (
      <div className="mx-auto w-full max-w-xl">
        <ReceiptPrinter
          merchant={String(props.merchant ?? 'KINETIKA BUILD LABS')}
          printSpeed={Number(props.printSpeed ?? 180)}
          autoPrint={Boolean(props.autoPrint ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<ReceiptPrinter\n  merchant="${escapeAttr(String(props.merchant ?? 'KINETIKA BUILD LABS'))}"\n  printSpeed={${Number(props.printSpeed ?? 180)}}\n  autoPrint={${Boolean(props.autoPrint ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'tumble-wall',
    name: 'TumbleWall',
    category: 'tactile',
    family: 'Tactile & Physics',
    engine: 'physics',
    isNew: true,
    summary:
      'High-DPI Canvas 2D interactive 2D rigid-body physics chamber dropping crisp architectural rounded pills and blocks under gravity with OBB SAT collisions, pointer grab-and-throw, and Drop / Shake controls.',
    tags: ['physics', 'rigid-body', 'collision', 'canvas', 'tactile'],
    supportsReplay: false,
    defaults: {
      gravity: 950,
      bounciness: 0.55,
      itemCount: 14,
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
    },
    presets: [
      {
        label: 'Standard Gravity Stack',
        values: {
          gravity: 950,
          bounciness: 0.55,
          itemCount: 14,
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
        },
      },
      {
        label: 'Low-G Elastic Chamber',
        values: {
          gravity: 450,
          bounciness: 0.85,
          itemCount: 20,
          accentColor: '#60A5FA',
          backgroundColor: '#08090C',
        },
      },
      {
        label: 'Heavy Damped Blocks',
        values: {
          gravity: 1600,
          bounciness: 0.25,
          itemCount: 10,
          accentColor: '#ECEEF2',
          backgroundColor: '#0A0B0E',
        },
      },
    ],
    controls: [
      { key: 'gravity', label: 'Gravity', type: 'range', min: 200, max: 1800, step: 50, unit: 'px/s²' },
      { key: 'bounciness', label: 'Restitution', type: 'range', min: 0.15, max: 0.9, step: 0.05 },
      { key: 'itemCount', label: 'Body Count', type: 'range', min: 6, max: 24, step: 2 },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
      { key: 'backgroundColor', label: 'Canvas Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'gravity', type: 'number', defaultValue: '950', description: 'Downward gravitational acceleration in CSS pixels per second squared.' },
      { name: 'bounciness', type: 'number', defaultValue: '0.55', description: 'Collision coefficient of restitution (0.15 to 0.90).' },
      { name: 'itemCount', type: 'number', defaultValue: '14', description: 'Number of rigid architectural pills and blocks active in the chamber.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Highlight tint for focal blocks, grab tether, and toolbar icons.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque canvas fill behind the physics chamber.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional outer wrapper className.' },
    ],
    sourceCode: TumbleWallSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <TumbleWall
          gravity={Number(props.gravity ?? 950)}
          bounciness={Number(props.bounciness ?? 0.55)}
          itemCount={Number(props.itemCount ?? 14)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<TumbleWall\n  gravity={${Number(props.gravity ?? 950)}}\n  bounciness={${Number(props.bounciness ?? 0.55)}}\n  itemCount={${Number(props.itemCount ?? 14)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
