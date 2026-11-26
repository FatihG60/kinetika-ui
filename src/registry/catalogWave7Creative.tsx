import type { ComponentEntry } from '../types/studio';

import {
  CubicBezierEditor,
  type BezierPresetId,
} from '../components/kit/creative/CubicBezierEditor';
import {
  MeshGradientStudio,
  type MeshPaletteId,
} from '../components/kit/creative/MeshGradientStudio';
import {
  PixelSpriteEditor,
  type SpritePresetId,
} from '../components/kit/creative/PixelSpriteEditor';
import {
  TypographyScaleLab,
  type TypeScaleRatioId,
} from '../components/kit/creative/TypographyScaleLab';
import {
  ColorHarmonyWheel,
  type HarmonyMode,
} from '../components/kit/creative/ColorHarmonyWheel';
import {
  SvgPathMorphStudio,
  type MorphShapeId,
} from '../components/kit/creative/SvgPathMorphStudio';
import {
  GridBlueprintBuilder,
  type GridPresetId,
} from '../components/kit/creative/GridBlueprintBuilder';
import {
  NoiseTextureForge,
  type NoiseModeId,
} from '../components/kit/creative/NoiseTextureForge';

import CubicBezierEditorSource from '../components/kit/creative/CubicBezierEditor.tsx?raw';
import MeshGradientStudioSource from '../components/kit/creative/MeshGradientStudio.tsx?raw';
import PixelSpriteEditorSource from '../components/kit/creative/PixelSpriteEditor.tsx?raw';
import TypographyScaleLabSource from '../components/kit/creative/TypographyScaleLab.tsx?raw';
import ColorHarmonyWheelSource from '../components/kit/creative/ColorHarmonyWheel.tsx?raw';
import SvgPathMorphStudioSource from '../components/kit/creative/SvgPathMorphStudio.tsx?raw';
import GridBlueprintBuilderSource from '../components/kit/creative/GridBlueprintBuilder.tsx?raw';
import NoiseTextureForgeSource from '../components/kit/creative/NoiseTextureForge.tsx?raw';

function escapeAttr(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export const WAVE7_CREATIVE_CATALOG: ComponentEntry[] = [
  {
    id: 'cubic-bezier-editor',
    name: 'CubicBezierEditor',
    category: 'creative',
    family: 'Motion & Curves',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive SVG cubic-bezier easing curve workbench with draggable P1/P2 tangent handles, 0.05 snap-to-grid lock, live curve tracer and puck runner, easing presets, and CSS snippet copy.',
    tags: ['bezier', 'easing', 'motion', 'curve', 'svg'],
    supportsReplay: true,
    defaults: {
      preset: 'spring-pop',
      durationMs: 900,
      snapToGrid: true,
      showRunner: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Spring Pop',
        values: {
          preset: 'spring-pop',
          durationMs: 900,
          snapToGrid: true,
          showRunner: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Sharp Snappy',
        values: {
          preset: 'sharp-snappy',
          durationMs: 500,
          snapToGrid: true,
          showRunner: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Smooth Glide',
        values: {
          preset: 'smooth-glide',
          durationMs: 1400,
          snapToGrid: false,
          showRunner: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'preset',
        label: 'Curve Preset',
        type: 'select',
        options: [
          { label: 'Spring Pop', value: 'spring-pop' },
          { label: 'Sharp Snappy', value: 'sharp-snappy' },
          { label: 'Smooth Glide', value: 'smooth-glide' },
          { label: 'Linear', value: 'linear' },
        ],
      },
      {
        key: 'durationMs',
        label: 'Cycle Duration',
        type: 'range',
        min: 300,
        max: 2100,
        step: 100,
        unit: 'ms',
      },
      { key: 'snapToGrid', label: 'Snap 0.05 Grid', type: 'boolean' },
      { key: 'showRunner', label: 'Live Puck Runner', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'preset',
        type: "'spring-pop' | 'sharp-snappy' | 'smooth-glide' | 'linear'",
        defaultValue: "'spring-pop'",
        description: 'Selects one of four curated cubic-bezier easing curve presets.',
      },
      {
        name: 'durationMs',
        type: 'number',
        defaultValue: '900',
        description: 'Cycle time in milliseconds for the live curve tracer and preview puck.',
      },
      {
        name: 'snapToGrid',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Quantizes dragged P1 and P2 handles to crisp 0.05 increments.',
      },
      {
        name: 'showRunner',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays the synchronized sliding puck track, progress bar, and velocity readout.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for the Bezier path stroke and runner puck.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset control handles to the active preset.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: CubicBezierEditorSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <CubicBezierEditor
          preset={(props.preset as BezierPresetId) ?? 'spring-pop'}
          durationMs={Number(props.durationMs ?? 900)}
          snapToGrid={Boolean(props.snapToGrid ?? true)}
          showRunner={Boolean(props.showRunner ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Drag P1 and P2 tangent handles · Toggle grid snap or copy cubic-bezier() CSS
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<CubicBezierEditor\n  preset="${String(props.preset ?? 'spring-pop')}"\n  durationMs={${Number(props.durationMs ?? 900)}}\n  snapToGrid={${Boolean(props.snapToGrid ?? true)}}\n  showRunner={${Boolean(props.showRunner ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'mesh-gradient-studio',
    name: 'MeshGradientStudio',
    category: 'creative',
    family: 'Color & Atmosphere',
    engine: 'canvas',
    isNew: true,
    summary:
      'Canvas 2D multi-node organic Gaussian mesh gradient generator with 4-6 draggable color control points, live diffusion blur and film grain sliders, curated dark studio palettes, and CSS readout.',
    tags: ['mesh', 'gradient', 'canvas', 'grain', 'palette'],
    supportsReplay: true,
    defaults: {
      palette: 'obsidian-cobalt',
      nodeCount: 5,
      diffusion: 75,
      grainIntensity: 14,
      autoDrift: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Obsidian Cobalt',
        values: {
          palette: 'obsidian-cobalt',
          nodeCount: 5,
          diffusion: 75,
          grainIntensity: 14,
          autoDrift: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Emerald Abyss',
        values: {
          palette: 'emerald-abyss',
          nodeCount: 6,
          diffusion: 90,
          grainIntensity: 8,
          autoDrift: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Amber Nocturne',
        values: {
          palette: 'amber-nocturne',
          nodeCount: 4,
          diffusion: 50,
          grainIntensity: 24,
          autoDrift: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'palette',
        label: 'Studio Palette',
        type: 'select',
        options: [
          { label: 'Obsidian Cobalt', value: 'obsidian-cobalt' },
          { label: 'Emerald Abyss', value: 'emerald-abyss' },
          { label: 'Amber Nocturne', value: 'amber-nocturne' },
          { label: 'Violet Slate', value: 'violet-slate' },
        ],
      },
      {
        key: 'nodeCount',
        label: 'Control Nodes',
        type: 'range',
        min: 4,
        max: 6,
        step: 1,
      },
      {
        key: 'diffusion',
        label: 'Diffusion Blur',
        type: 'range',
        min: 30,
        max: 100,
        step: 5,
        unit: '%',
      },
      {
        key: 'grainIntensity',
        label: 'Film Grain',
        type: 'range',
        min: 0,
        max: 36,
        step: 2,
        unit: '%',
      },
      { key: 'autoDrift', label: 'Ambient Drift', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'palette',
        type: "'obsidian-cobalt' | 'emerald-abyss' | 'amber-nocturne' | 'violet-slate'",
        defaultValue: "'obsidian-cobalt'",
        description: 'Curated dark studio palette supplying base and control node hues.',
      },
      {
        name: 'nodeCount',
        type: 'number',
        defaultValue: '5',
        description: 'Number of draggable color control nodes (4 to 6).',
      },
      {
        name: 'diffusion',
        type: 'number',
        defaultValue: '75',
        description: 'Gaussian falloff diffusion percentage governing color field blending.',
      },
      {
        name: 'grainIntensity',
        type: 'number',
        defaultValue: '14',
        description: 'Procedural monochrome film grain overlay opacity percentage.',
      },
      {
        name: 'autoDrift',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Enables gentle continuous orbital drift of mesh control points.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for active palette pills and studio accents.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reseed and scatter control node positions.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: MeshGradientStudioSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <MeshGradientStudio
          palette={(props.palette as MeshPaletteId) ?? 'obsidian-cobalt'}
          nodeCount={Number(props.nodeCount ?? 5)}
          diffusion={Number(props.diffusion ?? 75)}
          grainIntensity={Number(props.grainIntensity ?? 14)}
          autoDrift={Boolean(props.autoDrift ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Drag N1..N6 handles to warp mesh · Adjust diffusion, grain, or copy layered CSS
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<MeshGradientStudio\n  palette="${String(props.palette ?? 'obsidian-cobalt')}"\n  nodeCount={${Number(props.nodeCount ?? 5)}}\n  diffusion={${Number(props.diffusion ?? 75)}}\n  grainIntensity={${Number(props.grainIntensity ?? 14)}}\n  autoDrift={${Boolean(props.autoDrift ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'pixel-sprite-editor',
    name: 'PixelSpriteEditor',
    category: 'creative',
    family: 'Raster & Vector Authoring',
    engine: 'canvas',
    isNew: true,
    summary:
      'Interactive 16x16 pixel-art sprite canvas featuring Bresenham Pencil, Eraser, and BFS Bucket Fill tools, live X/Y mirror symmetry axes, 40-step Undo stack, 1x/4x crisp previews, and RLE SVG path export.',
    tags: ['pixel', 'sprite', 'editor', 'symmetry', 'svg-export'],
    supportsReplay: true,
    defaults: {
      preset: 'rocket',
      showGrid: true,
      symmetryX: false,
      symmetryY: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Orbit Rocket',
        values: {
          preset: 'rocket',
          showGrid: true,
          symmetryX: true,
          symmetryY: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Silicon Chip',
        values: {
          preset: 'chip',
          showGrid: true,
          symmetryX: true,
          symmetryY: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Clean Canvas',
        values: {
          preset: 'blank',
          showGrid: true,
          symmetryX: false,
          symmetryY: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'preset',
        label: 'Sprite Preset',
        type: 'select',
        options: [
          { label: 'Rocket', value: 'rocket' },
          { label: 'Silicon Chip', value: 'chip' },
          { label: 'Pixel Heart', value: 'heart' },
          { label: 'Blank 16x16', value: 'blank' },
        ],
      },
      { key: 'showGrid', label: 'Show Pixel Grid', type: 'boolean' },
      { key: 'symmetryX', label: 'Symmetry X Axis', type: 'boolean' },
      { key: 'symmetryY', label: 'Symmetry Y Axis', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Ink', type: 'color' },
    ],
    propDocs: [
      {
        name: 'preset',
        type: "'rocket' | 'chip' | 'heart' | 'blank'",
        defaultValue: "'rocket'",
        description: 'Preloaded 16x16 sprite template loaded on initialization or reset.',
      },
      {
        name: 'showGrid',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Toggles subtle pixel cell grid borders across the 16x16 canvas.',
      },
      {
        name: 'symmetryX',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Mirrors strokes and fills horizontally across the vertical centerline.',
      },
      {
        name: 'symmetryY',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Mirrors strokes and fills vertically across the horizontal centerline.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Default ink swatch and symmetry guideline accent color.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restore the selected sprite template.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: PixelSpriteEditorSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <PixelSpriteEditor
          preset={(props.preset as SpritePresetId) ?? 'rocket'}
          showGrid={Boolean(props.showGrid ?? true)}
          symmetryX={Boolean(props.symmetryX ?? false)}
          symmetryY={Boolean(props.symmetryY ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Paint with Pencil, Eraser, or Bucket Fill · Toggle Sym X/Y and copy RLE SVG markup
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<PixelSpriteEditor\n  preset="${String(props.preset ?? 'rocket')}"\n  showGrid={${Boolean(props.showGrid ?? true)}}\n  symmetryX={${Boolean(props.symmetryX ?? false)}}\n  symmetryY={${Boolean(props.symmetryY ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'typography-scale-lab',
    name: 'TypographyScaleLab',
    category: 'creative',
    family: 'Type & Hierarchy',
    engine: 'svg',
    isNew: true,
    summary:
      'Modular typographic scale workbench comparing Minor Third (1.200), Perfect Fourth (1.333), and Golden Ratio (1.618) with SVG progression curve, live H1-caption waterfall, and CSS custom property export.',
    tags: ['typography', 'scale', 'modular', 'svg', 'css-vars'],
    supportsReplay: false,
    defaults: {
      ratio: 'perfect-fourth',
      basePx: 16,
      trackingEm: -0.02,
      lineHeight: 1.25,
      sampleText: 'Precision interfaces built on harmonic rhythm.',
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Editorial Fourth',
        values: {
          ratio: 'perfect-fourth',
          basePx: 16,
          trackingEm: -0.02,
          lineHeight: 1.25,
          sampleText: 'Precision interfaces built on harmonic rhythm.',
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Compact Minor Third',
        values: {
          ratio: 'minor-third',
          basePx: 14,
          trackingEm: 0,
          lineHeight: 1.4,
          sampleText: 'Dense telemetry dashboards with crisp hierarchy.',
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Golden Display',
        values: {
          ratio: 'golden',
          basePx: 18,
          trackingEm: -0.03,
          lineHeight: 1.15,
          sampleText: 'Harmonic proportion across headline and body.',
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'ratio',
        label: 'Scale Ratio',
        type: 'select',
        options: [
          { label: 'Minor Third (1.200)', value: 'minor-third' },
          { label: 'Perfect Fourth (1.333)', value: 'perfect-fourth' },
          { label: 'Golden Ratio (1.618)', value: 'golden' },
        ],
      },
      {
        key: 'basePx',
        label: 'Base Size',
        type: 'range',
        min: 12,
        max: 20,
        step: 1,
        unit: 'px',
      },
      {
        key: 'trackingEm',
        label: 'Base Tracking',
        type: 'range',
        min: -0.06,
        max: 0.1,
        step: 0.01,
        unit: 'em',
      },
      {
        key: 'lineHeight',
        label: 'Line Height',
        type: 'range',
        min: 1.0,
        max: 1.75,
        step: 0.05,
      },
      {
        key: 'sampleText',
        label: 'Specimen Text',
        type: 'text',
        placeholder: 'Enter specimen phrase...',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'ratio',
        type: "'minor-third' | 'perfect-fourth' | 'golden'",
        defaultValue: "'perfect-fourth'",
        description: 'Modular multiplier ratio driving exponential step sizes from Caption to H1.',
      },
      {
        name: 'basePx',
        type: 'number',
        defaultValue: '16',
        description: 'Root body font size in pixels from which all hierarchy steps derive.',
      },
      {
        name: 'trackingEm',
        type: 'number',
        defaultValue: '-0.02',
        description: 'Baseline letter-spacing in em units with automatic optical tightening on headings.',
      },
      {
        name: 'lineHeight',
        type: 'number',
        defaultValue: '1.25',
        description: 'Baseline line-height multiplier applied to the typographic waterfall.',
      },
      {
        name: 'sampleText',
        type: 'string',
        defaultValue: "'Precision interfaces built on harmonic rhythm.'",
        description: 'Editable phrase rendered across all H1 through Caption specimen tiers.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for the SVG exponential ratio curve and active tokens.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: TypographyScaleLabSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <TypographyScaleLab
          ratio={(props.ratio as TypeScaleRatioId) ?? 'perfect-fourth'}
          basePx={Number(props.basePx ?? 16)}
          trackingEm={Number(props.trackingEm ?? -0.02)}
          lineHeight={Number(props.lineHeight ?? 1.25)}
          sampleText={String(props.sampleText ?? 'Precision interfaces built on harmonic rhythm.')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Hover SVG scale nodes to inspect tiers · Switch ratios or copy :root CSS tokens
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<TypographyScaleLab\n  ratio="${String(props.ratio ?? 'perfect-fourth')}"\n  basePx={${Number(props.basePx ?? 16)}}\n  trackingEm={${Number(props.trackingEm ?? -0.02)}}\n  lineHeight={${Number(props.lineHeight ?? 1.25)}}\n  sampleText="${escapeAttr(String(props.sampleText ?? 'Precision interfaces built on harmonic rhythm.'))}"\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'color-harmony-wheel',
    name: 'ColorHarmonyWheel',
    category: 'creative',
    family: 'Color & Atmosphere',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive SVG chromatic hue/saturation wheel with Complementary, Triadic, Analogous, and Split-Complementary angle locks, clickable swatch strip, and live WCAG 2.1 AA/AAA contrast verification.',
    tags: ['color', 'wheel', 'wcag', 'contrast', 'harmony'],
    supportsReplay: false,
    defaults: {
      harmony: 'triadic',
      baseHue: 217,
      saturation: 85,
      lightness: 60,
      spreadDeg: 30,
    },
    presets: [
      {
        label: 'Cobalt Triadic',
        values: {
          harmony: 'triadic',
          baseHue: 217,
          saturation: 85,
          lightness: 60,
          spreadDeg: 30,
        },
      },
      {
        label: 'Emerald Analogous',
        values: {
          harmony: 'analogous',
          baseHue: 155,
          saturation: 75,
          lightness: 55,
          spreadDeg: 25,
        },
      },
      {
        label: 'Amber Split-Comp',
        values: {
          harmony: 'split-complementary',
          baseHue: 32,
          saturation: 90,
          lightness: 65,
          spreadDeg: 40,
        },
      },
    ],
    controls: [
      {
        key: 'harmony',
        label: 'Harmony Lock',
        type: 'select',
        options: [
          { label: 'Complementary', value: 'complementary' },
          { label: 'Triadic', value: 'triadic' },
          { label: 'Analogous', value: 'analogous' },
          { label: 'Split-Complementary', value: 'split-complementary' },
        ],
      },
      {
        key: 'baseHue',
        label: 'Primary Hue',
        type: 'range',
        min: 0,
        max: 360,
        step: 1,
        unit: 'deg',
      },
      {
        key: 'saturation',
        label: 'Saturation',
        type: 'range',
        min: 20,
        max: 100,
        step: 5,
        unit: '%',
      },
      {
        key: 'lightness',
        label: 'Lightness',
        type: 'range',
        min: 25,
        max: 80,
        step: 5,
        unit: '%',
      },
      {
        key: 'spreadDeg',
        label: 'Spread Angle',
        type: 'range',
        min: 15,
        max: 60,
        step: 5,
        unit: 'deg',
      },
    ],
    propDocs: [
      {
        name: 'harmony',
        type: "'complementary' | 'triadic' | 'analogous' | 'split-complementary'",
        defaultValue: "'triadic'",
        description: 'Geometric angle-lock rule deriving secondary swatches from the base hue.',
      },
      {
        name: 'baseHue',
        type: 'number',
        defaultValue: '217',
        description: 'Primary hue angle around the 360-degree chromatic SVG circle.',
      },
      {
        name: 'saturation',
        type: 'number',
        defaultValue: '85',
        description: 'Radial saturation percentage from neutral core (20%) to chromatic rim (100%).',
      },
      {
        name: 'lightness',
        type: 'number',
        defaultValue: '60',
        description: 'HSL lightness level evaluated for all swatches and WCAG contrast checks.',
      },
      {
        name: 'spreadDeg',
        type: 'number',
        defaultValue: '30',
        description: 'Angular offset in degrees used for Analogous and Split-Complementary modes.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: ColorHarmonyWheelSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ColorHarmonyWheel
          harmony={(props.harmony as HarmonyMode) ?? 'triadic'}
          baseHue={Number(props.baseHue ?? 217)}
          saturation={Number(props.saturation ?? 85)}
          lightness={Number(props.lightness ?? 60)}
          spreadDeg={Number(props.spreadDeg ?? 30)}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Drag inside the SVG wheel to sample hue &amp; saturation · Inspect WCAG AA/AAA ratios
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ColorHarmonyWheel\n  harmony="${String(props.harmony ?? 'triadic')}"\n  baseHue={${Number(props.baseHue ?? 217)}}\n  saturation={${Number(props.saturation ?? 85)}}\n  lightness={${Number(props.lightness ?? 60)}}\n  spreadDeg={${Number(props.spreadDeg ?? 30)}}\n/>`,
  },

  {
    id: 'svg-path-morph-studio',
    name: 'SvgPathMorphStudio',
    category: 'creative',
    family: 'Raster & Vector Authoring',
    engine: 'svg',
    isNew: true,
    summary:
      'Arc-length vertex-normalized SVG silhouette morphing studio smoothly interpolating 60 matched contour vertices between Hexagon, Starburst, Shield, Ribbon, and Prism geometries.',
    tags: ['svg', 'morph', 'path', 'geometry', 'wireframe'],
    supportsReplay: true,
    defaults: {
      fromShape: 'hexagon',
      toShape: 'starburst',
      morphProgress: 0.5,
      autoLoop: true,
      showWireframe: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Hex to Starburst',
        values: {
          fromShape: 'hexagon',
          toShape: 'starburst',
          morphProgress: 0.5,
          autoLoop: true,
          showWireframe: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Shield to Prism',
        values: {
          fromShape: 'shield',
          toShape: 'prism',
          morphProgress: 0.36,
          autoLoop: true,
          showWireframe: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Ribbon Silhouette',
        values: {
          fromShape: 'ribbon',
          toShape: 'hexagon',
          morphProgress: 0.68,
          autoLoop: false,
          showWireframe: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'fromShape',
        label: 'From Shape',
        type: 'select',
        options: [
          { label: 'Hexagon', value: 'hexagon' },
          { label: 'Starburst', value: 'starburst' },
          { label: 'Shield', value: 'shield' },
          { label: 'Ribbon', value: 'ribbon' },
          { label: 'Prism', value: 'prism' },
        ],
      },
      {
        key: 'toShape',
        label: 'To Shape',
        type: 'select',
        options: [
          { label: 'Starburst', value: 'starburst' },
          { label: 'Hexagon', value: 'hexagon' },
          { label: 'Shield', value: 'shield' },
          { label: 'Ribbon', value: 'ribbon' },
          { label: 'Prism', value: 'prism' },
        ],
      },
      {
        key: 'morphProgress',
        label: 'Manual Scrub t',
        type: 'range',
        min: 0,
        max: 1,
        step: 0.02,
      },
      { key: 'autoLoop', label: 'Auto-Morph Loop', type: 'boolean' },
      { key: 'showWireframe', label: 'Wireframe Overlay', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'fromShape',
        type: "'hexagon' | 'starburst' | 'shield' | 'ribbon' | 'prism'",
        defaultValue: "'hexagon'",
        description: 'Source silhouette normalized to 60 arc-length vertices.',
      },
      {
        name: 'toShape',
        type: "'hexagon' | 'starburst' | 'shield' | 'ribbon' | 'prism'",
        defaultValue: "'starburst'",
        description: 'Destination silhouette aligned clockwise from top center.',
      },
      {
        name: 'morphProgress',
        type: 'number',
        defaultValue: '0.5',
        description: 'Normalized interpolation factor between 0.0 and 1.0 when scrubbed manually.',
      },
      {
        name: 'autoLoop',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Continuously animates an eased ping-pong morph cycle between shapes.',
      },
      {
        name: 'showWireframe',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays ghost contour outlines, vertex dots, and displacement rays.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for the morphed SVG fill and stroke.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset the morph cycle clock to t = 0.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: SvgPathMorphStudioSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <SvgPathMorphStudio
          fromShape={(props.fromShape as MorphShapeId) ?? 'hexagon'}
          toShape={(props.toShape as MorphShapeId) ?? 'starburst'}
          morphProgress={Number(props.morphProgress ?? 0.5)}
          autoLoop={Boolean(props.autoLoop ?? true)}
          showWireframe={Boolean(props.showWireframe ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Pick From/To silhouettes · Scrub t=0..1 or toggle Wireframe vertex telemetry
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<SvgPathMorphStudio\n  fromShape="${String(props.fromShape ?? 'hexagon')}"\n  toShape="${String(props.toShape ?? 'starburst')}"\n  morphProgress={${Number(props.morphProgress ?? 0.5)}}\n  autoLoop={${Boolean(props.autoLoop ?? true)}}\n  showWireframe={${Boolean(props.showWireframe ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'grid-blueprint-builder',
    name: 'GridBlueprintBuilder',
    category: 'creative',
    family: 'Layout & Grids',
    engine: 'physics',
    isNew: true,
    summary:
      'Interactive Bento and CSS Grid wireframe builder where clicking tiles cycles column/row span weights with ResizeObserver pixel dimensions, column track rulers, and generated CSS Grid code.',
    tags: ['bento', 'css-grid', 'blueprint', 'layout', 'wireframe'],
    supportsReplay: true,
    defaults: {
      preset: 'bento-studio',
      columns: 4,
      gapPx: 10,
      radiusPx: 10,
      showDimensions: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Bento Studio',
        values: {
          preset: 'bento-studio',
          columns: 4,
          gapPx: 10,
          radiusPx: 10,
          showDimensions: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Editorial Grid',
        values: {
          preset: 'editorial',
          columns: 3,
          gapPx: 14,
          radiusPx: 6,
          showDimensions: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Telemetry Matrix',
        values: {
          preset: 'dashboard',
          columns: 5,
          gapPx: 8,
          radiusPx: 14,
          showDimensions: false,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'preset',
        label: 'Layout Preset',
        type: 'select',
        options: [
          { label: 'Bento Studio', value: 'bento-studio' },
          { label: 'Editorial', value: 'editorial' },
          { label: 'Dashboard', value: 'dashboard' },
          { label: 'Gallery', value: 'gallery' },
        ],
      },
      {
        key: 'columns',
        label: 'Grid Columns',
        type: 'range',
        min: 2,
        max: 6,
        step: 1,
      },
      {
        key: 'gapPx',
        label: 'Track Gap',
        type: 'range',
        min: 4,
        max: 24,
        step: 2,
        unit: 'px',
      },
      {
        key: 'radiusPx',
        label: 'Tile Radius',
        type: 'range',
        min: 0,
        max: 20,
        step: 2,
        unit: 'px',
      },
      { key: 'showDimensions', label: 'Wireframe Dims', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'preset',
        type: "'bento-studio' | 'editorial' | 'dashboard' | 'gallery'",
        defaultValue: "'bento-studio'",
        description: 'Preset arrangement of bento modules with distinct col/row span weights.',
      },
      {
        name: 'columns',
        type: 'number',
        defaultValue: '4',
        description: 'Number of equal 1fr grid tracks across the layout canvas.',
      },
      {
        name: 'gapPx',
        type: 'number',
        defaultValue: '10',
        description: 'CSS grid row and column gap in pixels.',
      },
      {
        name: 'radiusPx',
        type: 'number',
        defaultValue: '10',
        description: 'Corner border radius in pixels applied to all blueprint modules.',
      },
      {
        name: 'showDimensions',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays live ResizeObserver pixel measurements and 1fr column rulers.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for selected tile outline and span badges.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restore the preset span weights.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: GridBlueprintBuilderSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <GridBlueprintBuilder
          preset={(props.preset as GridPresetId) ?? 'bento-studio'}
          columns={Number(props.columns ?? 4)}
          gapPx={Number(props.gapPx ?? 10)}
          radiusPx={Number(props.radiusPx ?? 10)}
          showDimensions={Boolean(props.showDimensions ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Click any tile to cycle col/row span weights · Copy generated CSS Grid snippet
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<GridBlueprintBuilder\n  preset="${String(props.preset ?? 'bento-studio')}"\n  columns={${Number(props.columns ?? 4)}}\n  gapPx={${Number(props.gapPx ?? 10)}}\n  radiusPx={${Number(props.radiusPx ?? 10)}}\n  showDimensions={${Boolean(props.showDimensions ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'noise-texture-forge',
    name: 'NoiseTextureForge',
    category: 'creative',
    family: 'Procedural Synthesis',
    engine: 'canvas',
    isNew: true,
    summary:
      'Canvas 2D toroidal tileable noise synthesizer supporting Value FBM, Worley Voronoi, Ridge Fractal, and Film Grain modes with octave/frequency/contrast controls and a 2x2 seamless tiling check overlay.',
    tags: ['noise', 'fbm', 'voronoi', 'procedural', 'tileable'],
    supportsReplay: true,
    defaults: {
      mode: 'value-fbm',
      octaves: 4,
      frequency: 4,
      contrast: 1.2,
      showTilingCheck: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Value FBM Clouds',
        values: {
          mode: 'value-fbm',
          octaves: 4,
          frequency: 4,
          contrast: 1.2,
          showTilingCheck: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Voronoi Cellular',
        values: {
          mode: 'worley-voronoi',
          octaves: 3,
          frequency: 5,
          contrast: 1.4,
          showTilingCheck: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Ridge Veins',
        values: {
          mode: 'ridge-fractal',
          octaves: 5,
          frequency: 3,
          contrast: 1.8,
          showTilingCheck: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'mode',
        label: 'Noise Mode',
        type: 'select',
        options: [
          { label: 'Value FBM', value: 'value-fbm' },
          { label: 'Worley Voronoi', value: 'worley-voronoi' },
          { label: 'Ridge Fractal', value: 'ridge-fractal' },
          { label: 'Film Grain', value: 'film-grain' },
        ],
      },
      {
        key: 'octaves',
        label: 'Octaves',
        type: 'range',
        min: 1,
        max: 6,
        step: 1,
      },
      {
        key: 'frequency',
        label: 'Base Frequency',
        type: 'range',
        min: 2,
        max: 12,
        step: 1,
        unit: 'x',
      },
      {
        key: 'contrast',
        label: 'Contrast',
        type: 'range',
        min: 0.6,
        max: 2.2,
        step: 0.2,
      },
      { key: 'showTilingCheck', label: '2x2 Seamless Check', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'mode',
        type: "'value-fbm' | 'worley-voronoi' | 'ridge-fractal' | 'film-grain'",
        defaultValue: "'value-fbm'",
        description: 'Procedural toroidal noise synthesis algorithm.',
      },
      {
        name: 'octaves',
        type: 'number',
        defaultValue: '4',
        description: 'Number of layered harmonic octaves contributing fractal detail.',
      },
      {
        name: 'frequency',
        type: 'number',
        defaultValue: '4',
        description: 'Base integer periodic frequency guaranteeing 0.0px wrap seam error.',
      },
      {
        name: 'contrast',
        type: 'number',
        defaultValue: '1.2',
        description: 'Contrast curve multiplier expanding or softening tonal midtones.',
      },
      {
        name: 'showTilingCheck',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Renders a 2x2 tiled preview with quadrant seam crosshair markers.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent tint and seam overlay indicator color.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to regenerate the texture with a fresh seed.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: NoiseTextureForgeSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <NoiseTextureForge
          mode={(props.mode as NoiseModeId) ?? 'value-fbm'}
          octaves={Number(props.octaves ?? 4)}
          frequency={Number(props.frequency ?? 4)}
          contrast={Number(props.contrast ?? 1.2)}
          showTilingCheck={Boolean(props.showTilingCheck ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Drag canvas to pan UV wrap · Toggle 2x2 Tile to verify seamless toroidal boundaries
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<NoiseTextureForge\n  mode="${String(props.mode ?? 'value-fbm')}"\n  octaves={${Number(props.octaves ?? 4)}}\n  frequency={${Number(props.frequency ?? 4)}}\n  contrast={${Number(props.contrast ?? 1.2)}}\n  showTilingCheck={${Boolean(props.showTilingCheck ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
