import React, { useRef } from 'react';
import {
  Activity,
  ArrowUpRight,
  Cpu,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { CategoryMeta, ComponentEntry } from '../types/studio';
import { WAVE2_CATALOG } from './catalogWave2';
import { WEBGL_CATALOG } from './catalogWebGL';
import { TEXT_INTERFACE_CATALOG } from './catalogTextInterface';
import { GALLERY_TACTILE_CATALOG } from './catalogGalleryTactile';
import { WAVE3_WEBGL_CATALOG } from './catalogWave3WebGL';
import { WAVE3_TEXT_CURSORS_CATALOG } from './catalogWave3TextCursors';
import { WAVE3_GALLERY_TACTILE_CATALOG } from './catalogWave3GalleryTactile';
import { WAVE3_INTERFACE_CATALOG } from './catalogWave3Interface';
import { WAVE4_WEBGL_CATALOG } from './catalogWave4WebGL';
import { WAVE4_BACKGROUNDS_CATALOG } from './catalogWave4Backgrounds';
import { WAVE4_TEXT_CATALOG } from './catalogWave4Text';
import { WAVE4_IMAGES_CATALOG } from './catalogWave4Images';
import { WAVE4_INTERFACE_CATALOG } from './catalogWave4Interface';
import { WAVE4_TACTILE_CURSORS_CATALOG } from './catalogWave4TactileCursors';
import { WAVE5_AI_CATALOG } from './catalogWave5AI';
import { WAVE5_CONTROLS_CATALOG } from './catalogWave5Controls';
import { WAVE5_BLOCKS_CATALOG } from './catalogWave5Blocks';
import { WAVE5_DATAVIZ_CATALOG } from './catalogWave5DataViz';
import { WAVE6_DEVTOOLS_CATALOG } from './catalogWave6DevTools';
import { WAVE6_COMMERCE_CATALOG } from './catalogWave6Commerce';
import { WAVE6_AUDIO_CATALOG } from './catalogWave6Audio';
import { WAVE6_SPATIAL_CATALOG } from './catalogWave6Spatial';
import { WAVE6_COLLAB_CATALOG } from './catalogWave6Collab';
import { WAVE6_LAYOUTS_CATALOG } from './catalogWave6Layouts';
import { WAVE7_OPTICS_CATALOG } from './catalogWave7Optics';
import { WAVE7_MECHANICAL_CATALOG } from './catalogWave7Mechanical';
import { WAVE7_ARCADE_CATALOG } from './catalogWave7Arcade';
import { WAVE7_CREATIVE_CATALOG } from './catalogWave7Creative';
import { WAVE7_NODES_CATALOG } from './catalogWave7Nodes';
import { WAVE7_TELEMETRY_CATALOG } from './catalogWave7Telemetry';
import { WAVE8_AI_AGENTS_CATALOG } from './catalogWave8AIAgents';
import { WAVE8_AI_CHAT_CATALOG } from './catalogWave8AIChat';
import { WAVE8_AI_EVALS_CATALOG } from './catalogWave8AIEvals';
import {
  AsciiFlowField,
  ComparisonLens,
  DepthLayer,
  DepthTiltCard,
  DottedWaveField,
  KineticCursor,
  KineticDecodeText,
  TactileKeycaps,
  TerminalReplay,
} from '../components/kit';
import type { KineticCursorMode } from '../components/kit';
import type { KineticTextMode } from '../components/kit';
import type { ComparisonOrientation } from '../components/kit';
import type { KeycapSurfaceStyle } from '../components/kit';

import KineticDecodeTextSource from '../components/kit/text/KineticDecodeText.tsx?raw';
import DottedWaveFieldSource from '../components/kit/backgrounds/DottedWaveField.tsx?raw';
import AsciiFlowFieldSource from '../components/kit/backgrounds/AsciiFlowField.tsx?raw';
import ComparisonLensSource from '../components/kit/images/ComparisonLens.tsx?raw';
import DepthTiltCardSource from '../components/kit/interface/DepthTiltCard.tsx?raw';
import TerminalReplaySource from '../components/kit/interface/TerminalReplay.tsx?raw';
import TactileKeycapsSource from '../components/kit/tactile/TactileKeycaps.tsx?raw';
import KineticCursorSource from '../components/kit/cursors/KineticCursor.tsx?raw';

export const CATEGORIES: CategoryMeta[] = [
  { id: 'text', label: 'Text' },
  { id: 'backgrounds', label: 'Backgrounds' },
  { id: 'images', label: 'Images & Galleries' },
  { id: 'interface', label: 'Interface' },
  { id: 'tactile', label: '3D & Tactile' },
  { id: 'cursors', label: 'Cursors' },
  { id: 'ai', label: 'AI & Agent UI' },
  { id: 'controls', label: 'Controls & Forms' },
  { id: 'blocks', label: 'Marketing & Sections' },
  { id: 'dataviz', label: 'Data & Navigation' },
  { id: 'devtools', label: 'DevTools & Code' },
  { id: 'commerce', label: 'Commerce & Fintech' },
  { id: 'audio', label: 'Audio & Media' },
  { id: 'spatial', label: 'Spatial & Canvas Labs' },
  { id: 'collab', label: 'Collaboration' },
  { id: 'layouts', label: 'Loaders & Motion' },
  { id: 'optics', label: 'Optics & Shaders' },
  { id: 'mechanical', label: 'Analog & Horology' },
  { id: 'arcade', label: 'Micro-Games & Toys' },
  { id: 'creative', label: 'Creative & Design Tools' },
  { id: 'nodes', label: 'Nodes & Visual Flows' },
  { id: 'telemetry', label: 'Sci-Fi HUD & Telemetry' },
];

function escapeAttr(val: string): string {
  return val.replace(/"/g, '\\"');
}

const CursorPlaygroundPreview: React.FC<{ props: Record<string, unknown> }> = ({ props }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const accent = String(props.accentColor ?? '#3B82F6');

  return (
    <div
      ref={stageRef}
      className="relative flex h-[420px] w-full flex-col justify-between overflow-hidden rounded-lg border border-[#1E2230] bg-[#0B0D13] p-6 select-none"
      style={{ cursor: 'none' }}
    >
      <KineticCursor
        containerRef={stageRef}
        mode={(props.mode as KineticCursorMode) ?? 'spring-ring'}
        accentColor={accent}
        size={Number(props.size ?? 32)}
        stiffness={Number(props.stiffness ?? 0.18)}
        trailLength={Number(props.trailLength ?? 22)}
        magneticStrength={Number(props.magneticStrength ?? 0.35)}
        showCoordinates={Boolean(props.showCoordinates ?? true)}
      />

      <div className="flex items-center justify-between text-[11px] font-mono text-[#636875]">
        <span>POINTER PLAYGROUND // SCOPED CONTAINER</span>
        <span>MOVE POINTER INSIDE FRAME</span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 py-6">
        <button
          type="button"
          data-cursor-magnetic
          data-cursor-label="DEPLOY"
          className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#161922] px-4 py-2.5 text-[13px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]"
        >
          <span>Deploy Cluster</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          data-cursor-magnetic
          data-cursor-label="INSPECT"
          className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#161922] px-4 py-2.5 text-[13px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]"
        >
          <Cpu className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.75} />
          <span>Inspect Pipeline</span>
        </button>

        <div
          data-cursor-label="TELEMETRY"
          className="rounded-md border border-dashed border-[#2A2F40] bg-[#0F1117] px-4 py-2.5 text-[12px] font-mono text-[#9499A6]"
        >
          Hover Hotspot
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#1E2230] pt-3 text-[11px] text-[#636875]">
        <span>Magnetic targets morph spring-ring geometry on hover</span>
        <span className="font-mono" style={{ color: accent }}>
          mode={String(props.mode ?? 'spring-ring')}
        </span>
      </div>
    </div>
  );
};

const WAVE1_CATALOG: ComponentEntry[] = [
  {
    id: 'kinetic-decode-text',
    name: 'KineticDecodeText',
    category: 'text',
    family: 'Reveal & Decode',
    engine: 'physics',
    summary:
      'Multi-mode kinetic typography with deterministic glyph scramble decode, 3D perspective stagger, and magnetic pointer deflection.',
    tags: ['text', 'scramble', 'decode', '3d', 'magnetic'],
    supportsReplay: true,
    defaults: {
      text: 'Precision Kinetic Systems',
      mode: 'decode',
      durationMs: 1100,
      staggerMs: 34,
      charset: '01ABCDEFGHJKLMNPQRSTUVWXYZ#$%+=',
      hoverRadius: 110,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Cipher Decode',
        values: {
          text: 'Precision Kinetic Systems',
          mode: 'decode',
          durationMs: 1100,
          staggerMs: 34,
          charset: '01ABCDEFGHJKLMNPQRSTUVWXYZ#$%+=',
          accentColor: '#3B82F6',
        },
      },
      {
        label: '3D Stagger Reveal',
        values: {
          text: 'Built for Tactile Interfaces',
          mode: 'stagger-3d',
          durationMs: 950,
          staggerMs: 28,
          accentColor: '#ECEEF2',
        },
      },
      {
        label: 'Magnetic Type',
        values: {
          text: 'Move Cursor Over Letters',
          mode: 'magnetic',
          hoverRadius: 130,
          accentColor: '#3B82F6',
        },
      },
    ],
    controls: [
      { key: 'text', label: 'Text', type: 'text', placeholder: 'Display headline...' },
      {
        key: 'mode',
        label: 'Animation Mode',
        type: 'select',
        options: [
          { label: 'Decode Scramble', value: 'decode' },
          { label: 'Stagger 3D', value: 'stagger-3d' },
          { label: 'Magnetic Pointer', value: 'magnetic' },
        ],
      },
      { key: 'durationMs', label: 'Duration', type: 'range', min: 300, max: 2400, step: 50, unit: 'ms' },
      { key: 'staggerMs', label: 'Stagger', type: 'range', min: 10, max: 90, step: 2, unit: 'ms' },
      { key: 'hoverRadius', label: 'Magnetic Radius', type: 'range', min: 40, max: 220, step: 10, unit: 'px' },
      { key: 'charset', label: 'Scramble Charset', type: 'text' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'text', type: 'string', defaultValue: 'required', description: 'Text string rendered and split into animated character glyphs.' },
      { name: 'mode', type: "'decode' | 'stagger-3d' | 'magnetic'", defaultValue: "'decode'", description: 'Selects character scramble, 3D rotateX stagger, or pointer proximity physics.' },
      { name: 'durationMs', type: 'number', defaultValue: '1100', description: 'Total animation duration in milliseconds.' },
      { name: 'staggerMs', type: 'number', defaultValue: '34', description: 'Per-character phase offset in milliseconds.' },
      { name: 'charset', type: 'string', defaultValue: "'01ABC...'", description: 'Pool of scramble characters used prior to settlement in decode mode.' },
      { name: 'hoverRadius', type: 'number', defaultValue: '110', description: 'Pointer influence radius in pixels for magnetic mode.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Highlight tint applied to active or unsettled glyphs.' },
      { name: 'replayKey', type: 'number', defaultValue: '0', description: 'Incrementing key to programmatically replay entrance animations.' },
    ],
    sourceCode: KineticDecodeTextSource,
    renderPreview: (props, replayKey) => (
      <div className="flex min-h-[320px] w-full flex-col items-center justify-center rounded-lg border border-[#1E2230] bg-[#0B0D13] px-8 py-12 text-center">
        <KineticDecodeText
          text={String(props.text ?? 'Precision Kinetic Systems')}
          mode={(props.mode as KineticTextMode) ?? 'decode'}
          durationMs={Number(props.durationMs ?? 1100)}
          staggerMs={Number(props.staggerMs ?? 34)}
          charset={String(props.charset ?? '01ABCDEFGHJKLMNPQRSTUVWXYZ#$%+=')}
          hoverRadius={Number(props.hoverRadius ?? 110)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
          className="justify-center text-3xl font-semibold tracking-tight text-[#ECEEF2] sm:text-4xl"
        />
        <p className="mt-4 font-mono text-[11px] text-[#636875]">
          {props.mode === 'magnetic'
            ? 'Move pointer across characters to displace glyphs'
            : 'Press Replay or R to re-trigger animation'}
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<KineticDecodeText\n  text="${escapeAttr(String(props.text ?? 'Precision Kinetic Systems'))}"\n  mode="${String(props.mode ?? 'decode')}"\n  durationMs={${Number(props.durationMs ?? 1100)}}\n  staggerMs={${Number(props.staggerMs ?? 34)}}\n  hoverRadius={${Number(props.hoverRadius ?? 110)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  className="text-4xl font-semibold tracking-tight text-neutral-100"\n/>`,
  },

  {
    id: 'dotted-wave-field',
    name: 'DottedWaveField',
    category: 'backgrounds',
    family: 'Dots & Pixels',
    engine: 'canvas',
    summary:
      'High-DPI Canvas 2D perspective-projected 3D sinusoidal interference dot mesh with interactive decaying Gaussian pointer ripples.',
    tags: ['canvas', 'background', 'waves', '3d', 'dots'],
    supportsReplay: false,
    defaults: {
      dotColor: '#636875',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      gridCols: 44,
      gridRows: 28,
      waveAmplitude: 26,
      waveSpeed: 1.0,
      dotSize: 2.4,
      perspective: 460,
      interactive: true,
      showOverlay: true,
    },
    presets: [
      {
        label: 'Cobalt Horizon',
        values: {
          dotColor: '#636875',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          gridCols: 44,
          gridRows: 28,
          waveAmplitude: 26,
          waveSpeed: 1.0,
          dotSize: 2.4,
          perspective: 460,
          interactive: true,
        },
      },
      {
        label: 'Monochrome Precision',
        values: {
          dotColor: '#4E5463',
          accentColor: '#ECEEF2',
          backgroundColor: '#090A0D',
          gridCols: 54,
          gridRows: 32,
          waveAmplitude: 18,
          waveSpeed: 0.7,
          dotSize: 1.8,
          perspective: 540,
          interactive: true,
        },
      },
      {
        label: 'Deep Surge',
        values: {
          dotColor: '#384664',
          accentColor: '#60A5FA',
          backgroundColor: '#06080D',
          gridCols: 36,
          gridRows: 24,
          waveAmplitude: 38,
          waveSpeed: 1.5,
          dotSize: 3.0,
          perspective: 390,
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'gridCols', label: 'Columns', type: 'range', min: 18, max: 72, step: 2 },
      { key: 'gridRows', label: 'Depth Rows', type: 'range', min: 12, max: 44, step: 2 },
      { key: 'waveAmplitude', label: 'Amplitude', type: 'range', min: 4, max: 56, step: 2 },
      { key: 'waveSpeed', label: 'Speed', type: 'range', min: 0.2, max: 2.5, step: 0.1, unit: 'x' },
      { key: 'dotSize', label: 'Dot Radius', type: 'range', min: 1, max: 5, step: 0.2, unit: 'px' },
      { key: 'perspective', label: 'Perspective', type: 'range', min: 240, max: 800, step: 10, unit: 'px' },
      { key: 'interactive', label: 'Pointer Ripples', type: 'boolean' },
      { key: 'showOverlay', label: 'Preview Caption', type: 'boolean' },
      { key: 'dotColor', label: 'Base Dot Color', type: 'color' },
      { key: 'accentColor', label: 'Crest Accent', type: 'color' },
      { key: 'backgroundColor', label: 'Canvas Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'dotColor', type: 'string', defaultValue: "'#636875'", description: 'Base hex color for valley and distant dots.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Highlight hex color blended near wave crests and pointer ripples.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque canvas fill color.' },
      { name: 'gridCols', type: 'number', defaultValue: '44', description: 'Horizontal dot count across the lattice.' },
      { name: 'gridRows', type: 'number', defaultValue: '28', description: 'Depth row count projected into perspective.' },
      { name: 'waveAmplitude', type: 'number', defaultValue: '26', description: 'Vertical displacement amplitude of harmonic wave interference.' },
      { name: 'waveSpeed', type: 'number', defaultValue: '1.0', description: 'Phase velocity multiplier.' },
      { name: 'dotSize', type: 'number', defaultValue: '2.4', description: 'Base dot radius prior to perspective scaling.' },
      { name: 'perspective', type: 'number', defaultValue: '460', description: 'Focal distance controlling foreshortening strength.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Enables decaying Gaussian pointer ripples on hover.' },
    ],
    sourceCode: DottedWaveFieldSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <DottedWaveField
          dotColor={String(props.dotColor ?? '#636875')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          gridCols={Number(props.gridCols ?? 44)}
          gridRows={Number(props.gridRows ?? 28)}
          waveAmplitude={Number(props.waveAmplitude ?? 26)}
          waveSpeed={Number(props.waveSpeed ?? 1.0)}
          dotSize={Number(props.dotSize ?? 2.4)}
          perspective={Number(props.perspective ?? 460)}
          interactive={Boolean(props.interactive ?? true)}
        />
        {Boolean(props.showOverlay ?? true) && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <span className="rounded border border-[#2A2F40] bg-[#0F1117]/80 px-2.5 py-0.5 font-mono text-[11px] text-[#9499A6] backdrop-blur-sm">
              CANVAS 2D // PERSPECTIVE PROJECTION
            </span>
            <h3 className="mt-3 text-2xl font-semibold tracking-tight text-[#ECEEF2] sm:text-3xl">
              Harmonic Depth Lattice
            </h3>
            <p className="mt-1.5 max-w-md text-[13px] text-[#9499A6]">
              Move the cursor across the mesh to inject decaying radial wave interference.
            </p>
          </div>
        )}
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <DottedWaveField\n    dotColor="${String(props.dotColor ?? '#636875')}"\n    accentColor="${String(props.accentColor ?? '#3B82F6')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n    gridCols={${Number(props.gridCols ?? 44)}}\n    gridRows={${Number(props.gridRows ?? 28)}}\n    waveAmplitude={${Number(props.waveAmplitude ?? 26)}}\n    waveSpeed={${Number(props.waveSpeed ?? 1.0)}}\n    dotSize={${Number(props.dotSize ?? 2.4)}}\n    perspective={${Number(props.perspective ?? 460)}}\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'ascii-flow-field',
    name: 'AsciiFlowField',
    category: 'backgrounds',
    family: 'ASCII & Glyphs',
    engine: 'canvas',
    summary:
      'High-DPI Canvas 2D procedural vector field mapping trigonometric turbulence to monospace ASCII density ramps with cursor illumination.',
    tags: ['ascii', 'canvas', 'procedural', 'background', 'monospace'],
    supportsReplay: false,
    defaults: {
      charset: ' .:-=+*#%@',
      cellSize: 15,
      speed: 1.0,
      noiseScale: 1.35,
      baseColor: '#495062',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      mouseRadius: 150,
      contrast: 1.25,
    },
    presets: [
      {
        label: 'Dense Terminal Ramp',
        values: {
          charset: ' .:-=+*#%@',
          cellSize: 15,
          speed: 1.0,
          noiseScale: 1.35,
          baseColor: '#495062',
          accentColor: '#3B82F6',
          contrast: 1.25,
        },
      },
      {
        label: 'Binary Signal',
        values: {
          charset: ' .01',
          cellSize: 16,
          speed: 1.3,
          noiseScale: 1.6,
          baseColor: '#3D4454',
          accentColor: '#60A5FA',
          contrast: 1.15,
        },
      },
      {
        label: 'Box Glyphs',
        values: {
          charset: ' .:+xX#',
          cellSize: 13,
          speed: 0.8,
          noiseScale: 1.1,
          baseColor: '#525866',
          accentColor: '#ECEEF2',
          contrast: 1.4,
        },
      },
    ],
    controls: [
      { key: 'charset', label: 'Glyph Ramp', type: 'text' },
      { key: 'cellSize', label: 'Cell Size', type: 'range', min: 10, max: 26, step: 1, unit: 'px' },
      { key: 'speed', label: 'Flow Speed', type: 'range', min: 0.2, max: 2.5, step: 0.1, unit: 'x' },
      { key: 'noiseScale', label: 'Noise Scale', type: 'range', min: 0.5, max: 2.8, step: 0.05 },
      { key: 'mouseRadius', label: 'Vortex Radius', type: 'range', min: 50, max: 280, step: 10, unit: 'px' },
      { key: 'contrast', label: 'Density Gamma', type: 'range', min: 0.7, max: 2.2, step: 0.05 },
      { key: 'baseColor', label: 'Base Glyph Color', type: 'color' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
      { key: 'backgroundColor', label: 'Canvas Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'charset', type: 'string', defaultValue: "' .:-=+*#%@'", description: 'Ordered character density ramp from lowest to highest intensity.' },
      { name: 'cellSize', type: 'number', defaultValue: '15', description: 'Grid pitch in CSS pixels between sampled ASCII glyphs.' },
      { name: 'speed', type: 'number', defaultValue: '1.0', description: 'Time multiplier for vector field advection.' },
      { name: 'noiseScale', type: 'number', defaultValue: '1.35', description: 'Spatial frequency of the multi-octave field.' },
      { name: 'baseColor', type: 'string', defaultValue: "'#495062'", description: 'Default color for low-energy glyphs.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Color blended onto wave crests and cursor vortex neighborhood.' },
      { name: 'mouseRadius', type: 'number', defaultValue: '150', description: 'Pointer ripple illumination radius in pixels.' },
      { name: 'contrast', type: 'number', defaultValue: '1.25', description: 'Exponent shaping the glyph density distribution.' },
    ],
    sourceCode: AsciiFlowFieldSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <AsciiFlowField
          charset={String(props.charset ?? ' .:-=+*#%@')}
          cellSize={Number(props.cellSize ?? 15)}
          speed={Number(props.speed ?? 1.0)}
          noiseScale={Number(props.noiseScale ?? 1.35)}
          baseColor={String(props.baseColor ?? '#495062')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          mouseRadius={Number(props.mouseRadius ?? 150)}
          contrast={Number(props.contrast ?? 1.25)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <AsciiFlowField\n    charset="${escapeAttr(String(props.charset ?? ' .:-=+*#%@'))}"\n    cellSize={${Number(props.cellSize ?? 15)}}\n    speed={${Number(props.speed ?? 1.0)}}\n    noiseScale={${Number(props.noiseScale ?? 1.35)}}\n    baseColor="${String(props.baseColor ?? '#495062')}"\n    accentColor="${String(props.accentColor ?? '#3B82F6')}"\n    mouseRadius={${Number(props.mouseRadius ?? 150)}}\n    contrast={${Number(props.contrast ?? 1.25)}}\n  />\n</div>`,
  },

  {
    id: 'comparison-lens',
    name: 'ComparisonLens',
    category: 'images',
    family: 'Image Effects',
    engine: 'physics',
    summary:
      'Spring-damped before/after visual comparison slider supporting pointer capture, hover tracking, vertical/horizontal split, and keyboard navigation.',
    tags: ['comparison', 'slider', 'image', 'svg', 'accessible'],
    supportsReplay: false,
    defaults: {
      beforeLabel: 'Wireframe',
      afterLabel: 'PBR Shaded',
      initialPosition: 52,
      orientation: 'horizontal',
      followHover: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Horizontal Drag',
        values: {
          beforeLabel: 'Wireframe',
          afterLabel: 'PBR Shaded',
          initialPosition: 52,
          orientation: 'horizontal',
          followHover: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Vertical Split',
        values: {
          beforeLabel: 'Topology Pass',
          afterLabel: 'Final Render',
          initialPosition: 45,
          orientation: 'vertical',
          followHover: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Hover Scrub',
        values: {
          beforeLabel: 'Blueprint',
          afterLabel: 'Surface',
          initialPosition: 50,
          orientation: 'horizontal',
          followHover: true,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      {
        key: 'orientation',
        label: 'Orientation',
        type: 'select',
        options: [
          { label: 'Horizontal', value: 'horizontal' },
          { label: 'Vertical', value: 'vertical' },
        ],
      },
      { key: 'initialPosition', label: 'Split Position', type: 'range', min: 5, max: 95, step: 1, unit: '%' },
      { key: 'followHover', label: 'Follow Hover', type: 'boolean' },
      { key: 'beforeLabel', label: 'Before Label', type: 'text' },
      { key: 'afterLabel', label: 'After Label', type: 'text' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'beforeSrc / beforeContent', type: 'string | ReactNode', defaultValue: 'built-in SVG', description: 'Before layer image URL or custom React content.' },
      { name: 'afterSrc / afterContent', type: 'string | ReactNode', defaultValue: 'built-in SVG', description: 'After layer image URL or custom React content.' },
      { name: 'beforeLabel', type: 'string', defaultValue: "'Wireframe'", description: 'Badge text pinned to the top-left corner.' },
      { name: 'afterLabel', type: 'string', defaultValue: "'Rendered'", description: 'Badge text pinned to the bottom-right corner.' },
      { name: 'initialPosition', type: 'number', defaultValue: '50', description: 'Initial percentage position of the divider (0-100).' },
      { name: 'orientation', type: "'horizontal' | 'vertical'", defaultValue: "'horizontal'", description: 'Axis of the split divider.' },
      { name: 'followHover', type: 'boolean', defaultValue: 'false', description: 'Continuously track pointer hover without requiring drag.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Color of the hairline divider and active drag ring.' },
    ],
    sourceCode: ComparisonLensSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <ComparisonLens
          beforeLabel={String(props.beforeLabel ?? 'Wireframe')}
          afterLabel={String(props.afterLabel ?? 'PBR Shaded')}
          initialPosition={Number(props.initialPosition ?? 52)}
          orientation={(props.orientation as ComparisonOrientation) ?? 'horizontal'}
          followHover={Boolean(props.followHover ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<ComparisonLens\n  beforeLabel="${escapeAttr(String(props.beforeLabel ?? 'Wireframe'))}"\n  afterLabel="${escapeAttr(String(props.afterLabel ?? 'PBR Shaded'))}"\n  initialPosition={${Number(props.initialPosition ?? 52)}}\n  orientation="${String(props.orientation ?? 'horizontal')}"\n  followHover={${Boolean(props.followHover ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'depth-tilt-card',
    name: 'DepthTiltCard',
    category: 'interface',
    family: 'Cards & Widgets',
    engine: 'css-3d',
    summary:
      'Spatial 3D parallax card powered by RAF damped-spring CSS custom properties, specular glare, border spotlight, and multi-plane DepthLayer.',
    tags: ['3d', 'card', 'parallax', 'tilt', 'spotlight'],
    supportsReplay: false,
    defaults: {
      maxTilt: 14,
      perspective: 920,
      glareOpacity: 0.22,
      parallaxDepth: 24,
      scaleOnHover: 1.02,
      borderSpotlight: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Precision Hardware',
        values: {
          maxTilt: 14,
          perspective: 920,
          glareOpacity: 0.22,
          parallaxDepth: 24,
          scaleOnHover: 1.02,
          borderSpotlight: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Subtle Editorial',
        values: {
          maxTilt: 7,
          perspective: 1200,
          glareOpacity: 0.12,
          parallaxDepth: 14,
          scaleOnHover: 1.01,
          borderSpotlight: true,
          accentColor: '#ECEEF2',
        },
      },
      {
        label: 'Deep Spatial',
        values: {
          maxTilt: 20,
          perspective: 700,
          glareOpacity: 0.3,
          parallaxDepth: 34,
          scaleOnHover: 1.04,
          borderSpotlight: true,
          accentColor: '#3B82F6',
        },
      },
    ],
    controls: [
      { key: 'maxTilt', label: 'Max Tilt', type: 'range', min: 2, max: 26, step: 1, unit: 'deg' },
      { key: 'perspective', label: 'Perspective', type: 'range', min: 500, max: 1600, step: 20, unit: 'px' },
      { key: 'parallaxDepth', label: 'Layer Depth', type: 'range', min: 0, max: 44, step: 2, unit: 'px' },
      { key: 'glareOpacity', label: 'Glare Intensity', type: 'range', min: 0, max: 0.46, step: 0.02 },
      { key: 'scaleOnHover', label: 'Hover Scale', type: 'range', min: 1.0, max: 1.08, step: 0.01, unit: 'x' },
      { key: 'borderSpotlight', label: 'Border Spotlight', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'maxTilt', type: 'number', defaultValue: '14', description: 'Maximum X/Y rotation angle in degrees.' },
      { name: 'perspective', type: 'number', defaultValue: '920', description: '3D CSS perspective distance in pixels.' },
      { name: 'glareOpacity', type: 'number', defaultValue: '0.22', description: 'Intensity of the cursor-tracking specular sheen.' },
      { name: 'parallaxDepth', type: 'number', defaultValue: '24', description: 'Base Z-axis displacement unit consumed by DepthLayer.' },
      { name: 'scaleOnHover', type: 'number', defaultValue: '1.02', description: 'Spring-interpolated scale factor on hover.' },
      { name: 'borderSpotlight', type: 'boolean', defaultValue: 'true', description: 'Renders a radial border highlight tracking pointer coordinates.' },
      { name: 'DepthLayer', type: 'component', defaultValue: 'depth={1}', description: 'Child wrapper translating elements along the Z-axis by depth * parallaxDepth.' },
    ],
    sourceCode: DepthTiltCardSource,
    renderPreview: (props) => {
      const accent = String(props.accentColor ?? '#3B82F6');
      return (
        <div className="mx-auto w-full max-w-[380px] py-4">
          <DepthTiltCard
            maxTilt={Number(props.maxTilt ?? 14)}
            perspective={Number(props.perspective ?? 920)}
            glareOpacity={Number(props.glareOpacity ?? 0.22)}
            parallaxDepth={Number(props.parallaxDepth ?? 24)}
            scaleOnHover={Number(props.scaleOnHover ?? 1.02)}
            borderSpotlight={Boolean(props.borderSpotlight ?? true)}
            accentColor={accent}
          >
            <div className="space-y-5">
              <DepthLayer depth={0.7} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
                    style={{ color: accent }}
                  >
                    <Activity className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </span>
                  <div>
                    <div className="text-[12px] font-medium text-[#ECEEF2]">Telemetry Node</div>
                    <div className="font-mono text-[10px] text-[#636875]">eu-central-1a</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded border border-[#22302A] bg-[#111B16] px-2 py-0.5 font-mono text-[10px] text-[#4ADE80]">
                  <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
                  HEALTHY
                </span>
              </DepthLayer>

              <DepthLayer depth={1.4}>
                <div className="rounded-lg border border-[#1E2230] bg-[#0B0D13] p-3.5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[11px] text-[#9499A6]">Frame Dispatch Latency</span>
                    <span className="font-mono text-[11px] tabular-nums" style={{ color: accent }}>
                      p99
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-2xl font-semibold tracking-tight tabular-nums text-[#ECEEF2]">
                    0.42 ms
                  </div>
                  <div className="mt-3 grid grid-cols-12 gap-1">
                    {[38, 52, 46, 61, 49, 70, 58, 42, 65, 55, 76, 62].map((h, i) => (
                      <div
                        key={`bar-${i}`}
                        className="rounded-sm bg-[#1E2433]"
                        style={{
                          height: '28px',
                          display: 'flex',
                          alignItems: 'flex-end',
                        }}
                      >
                        <div
                          className="w-full rounded-sm"
                          style={{
                            height: `${h}%`,
                            backgroundColor: i >= 10 ? accent : '#3E475E',
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </DepthLayer>

              <DepthLayer depth={0.9} className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-1.5 text-[11px] text-[#9499A6]">
                  <Sparkles className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.75} />
                  <span>Zero-rerender spring plane</span>
                </div>
                <span className="font-mono text-[11px] tabular-nums text-[#636875]">60 FPS</span>
              </DepthLayer>
            </div>
          </DepthTiltCard>
        </div>
      );
    },
    generateUsage: (props) =>
      `<DepthTiltCard\n  maxTilt={${Number(props.maxTilt ?? 14)}}\n  perspective={${Number(props.perspective ?? 920)}}\n  glareOpacity={${Number(props.glareOpacity ?? 0.22)}}\n  parallaxDepth={${Number(props.parallaxDepth ?? 24)}}\n  scaleOnHover={${Number(props.scaleOnHover ?? 1.02)}}\n  borderSpotlight={${Boolean(props.borderSpotlight ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n>\n  <DepthLayer depth={1.2}>\n    <h3>Spatial Surface</h3>\n  </DepthLayer>\n</DepthTiltCard>`,
  },

  {
    id: 'terminal-replay',
    name: 'TerminalReplay',
    category: 'interface',
    family: 'Product Mockups',
    engine: 'css-3d',
    summary:
      'Animated CLI session replayer with per-character typing cadence, staggered stdout streaming, progress bar stage, and playback controls.',
    tags: ['terminal', 'cli', 'mockup', 'replay', 'typing'],
    supportsReplay: true,
    defaults: {
      title: 'kinetika-cli — zsh',
      prompt: '~/workspace $',
      typingSpeed: 38,
      autoPlay: true,
      loop: false,
      showControls: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Standard CLI',
        values: {
          title: 'kinetika-cli — zsh',
          prompt: '~/workspace $',
          typingSpeed: 38,
          autoPlay: true,
          loop: false,
          showControls: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Fast Loop Demo',
        values: {
          title: 'build-pipeline — runner',
          prompt: 'ci@node01 >',
          typingSpeed: 64,
          autoPlay: true,
          loop: true,
          showControls: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Minimal Headless',
        values: {
          title: 'deploy.sh',
          prompt: '$',
          typingSpeed: 42,
          autoPlay: true,
          loop: false,
          showControls: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'title', label: 'Window Title', type: 'text' },
      { key: 'prompt', label: 'Prompt Prefix', type: 'text' },
      { key: 'typingSpeed', label: 'Typing Speed', type: 'range', min: 14, max: 90, step: 2, unit: 'cps' },
      { key: 'autoPlay', label: 'Auto Play', type: 'boolean' },
      { key: 'loop', label: 'Loop Playback', type: 'boolean' },
      { key: 'showControls', label: 'Show Toolbar', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'title', type: 'string', defaultValue: "'kinetika-cli — zsh'", description: 'Header label displayed in the terminal title bar.' },
      { name: 'prompt', type: 'string', defaultValue: "'~/workspace $'", description: 'Prompt string rendered prior to each typed command.' },
      { name: 'steps', type: 'TerminalStep[]', defaultValue: 'DEFAULT_TERMINAL_STEPS', description: 'Ordered array of commands, stdout lines, and optional progress labels.' },
      { name: 'typingSpeed', type: 'number', defaultValue: '38', description: 'Command typing velocity in characters per second.' },
      { name: 'autoPlay', type: 'boolean', defaultValue: 'true', description: 'Starts replaying automatically on mount or replay.' },
      { name: 'loop', type: 'boolean', defaultValue: 'false', description: 'Restarts from step 0 automatically upon completion.' },
      { name: 'showControls', type: 'boolean', defaultValue: 'true', description: 'Displays Play/Pause, Restart, and Copy toolbar controls.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Prompt, caret, and progress bar highlight color.' },
    ],
    sourceCode: TerminalReplaySource,
    renderPreview: (props, replayKey) => (
      <div className="mx-auto w-full max-w-2xl">
        <TerminalReplay
          title={String(props.title ?? 'kinetika-cli — zsh')}
          prompt={String(props.prompt ?? '~/workspace $')}
          typingSpeed={Number(props.typingSpeed ?? 38)}
          autoPlay={Boolean(props.autoPlay ?? true)}
          loop={Boolean(props.loop ?? false)}
          showControls={Boolean(props.showControls ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<TerminalReplay\n  title="${escapeAttr(String(props.title ?? 'kinetika-cli — zsh'))}"\n  prompt="${escapeAttr(String(props.prompt ?? '~/workspace $'))}"\n  typingSpeed={${Number(props.typingSpeed ?? 38)}}\n  autoPlay={${Boolean(props.autoPlay ?? true)}}\n  loop={${Boolean(props.loop ?? false)}}\n  showControls={${Boolean(props.showControls ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'tactile-keycaps',
    name: 'TactileKeycaps',
    category: 'tactile',
    family: 'Tactile & Physics',
    engine: 'css-3d',
    summary:
      'Sculpted 3D extruded mechanical keycap cluster with isometric bevels, live physical keyboard sync, and synthesized Web Audio switch thock.',
    tags: ['3d', 'tactile', 'keyboard', 'audio', 'keycaps'],
    supportsReplay: false,
    defaults: {
      keycapStyle: 'obsidian',
      travelDepth: 8,
      tiltAngle: 18,
      soundEnabled: true,
      showLiveKeylog: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Obsidian Tactile',
        values: {
          keycapStyle: 'obsidian',
          travelDepth: 8,
          tiltAngle: 18,
          soundEnabled: true,
          showLiveKeylog: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Industrial Slate',
        values: {
          keycapStyle: 'slate',
          travelDepth: 9,
          tiltAngle: 22,
          soundEnabled: true,
          showLiveKeylog: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Retro Ivory',
        values: {
          keycapStyle: 'ivory',
          travelDepth: 7,
          tiltAngle: 14,
          soundEnabled: true,
          showLiveKeylog: true,
          accentColor: '#2563EB',
        },
      },
    ],
    controls: [
      {
        key: 'keycapStyle',
        label: 'Material Finish',
        type: 'select',
        options: [
          { label: 'Obsidian Dark', value: 'obsidian' },
          { label: 'Anodized Slate', value: 'slate' },
          { label: 'Retro Ivory', value: 'ivory' },
        ],
      },
      { key: 'travelDepth', label: 'Key Travel', type: 'range', min: 4, max: 14, step: 1, unit: 'px' },
      { key: 'tiltAngle', label: 'Isometric Tilt', type: 'range', min: 0, max: 32, step: 2, unit: 'deg' },
      { key: 'soundEnabled', label: 'Web Audio Thock', type: 'boolean' },
      { key: 'showLiveKeylog', label: 'Live Keylog', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'keys', type: 'KeycapSpec[]', defaultValue: 'DEFAULT_KEYCAP_CLUSTER', description: 'Array of keycap definitions with labels, widths, and keyCodes.' },
      { name: 'keycapStyle', type: "'obsidian' | 'slate' | 'ivory'", defaultValue: "'obsidian'", description: 'Material gradient and bevel palette.' },
      { name: 'travelDepth', type: 'number', defaultValue: '8', description: 'Vertical depression travel distance in pixels.' },
      { name: 'tiltAngle', type: 'number', defaultValue: '18', description: 'X-axis perspective tilt angle in degrees.' },
      { name: 'soundEnabled', type: 'boolean', defaultValue: 'true', description: 'Synthesizes zero-dependency mechanical switch audio via Web Audio API.' },
      { name: 'showLiveKeylog', type: 'boolean', defaultValue: 'true', description: 'Displays a live strip of recent pressed keys.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Legend and active keycap border highlight color.' },
    ],
    sourceCode: TactileKeycapsSource,
    renderPreview: (props) => (
      <div className="flex min-h-[320px] w-full items-center justify-center">
        <TactileKeycaps
          keycapStyle={(props.keycapStyle as KeycapSurfaceStyle) ?? 'obsidian'}
          travelDepth={Number(props.travelDepth ?? 8)}
          tiltAngle={Number(props.tiltAngle ?? 18)}
          soundEnabled={Boolean(props.soundEnabled ?? true)}
          showLiveKeylog={Boolean(props.showLiveKeylog ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<TactileKeycaps\n  keycapStyle="${String(props.keycapStyle ?? 'obsidian')}"\n  travelDepth={${Number(props.travelDepth ?? 8)}}\n  tiltAngle={${Number(props.tiltAngle ?? 18)}}\n  soundEnabled={${Boolean(props.soundEnabled ?? true)}}\n  showLiveKeylog={${Boolean(props.showLiveKeylog ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'kinetic-cursor',
    name: 'KineticCursor',
    category: 'cursors',
    family: 'Custom Cursors',
    engine: 'physics',
    summary:
      'Physics-driven custom cursor supporting magnetic spring-ring morphing, quadratic velocity ribbon trails, and radial stardust bursts.',
    tags: ['cursor', 'magnetic', 'trail', 'particles', 'spring'],
    supportsReplay: false,
    defaults: {
      mode: 'spring-ring',
      size: 32,
      stiffness: 0.18,
      trailLength: 22,
      magneticStrength: 0.35,
      showCoordinates: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Magnetic Reticle',
        values: {
          mode: 'spring-ring',
          size: 32,
          stiffness: 0.18,
          magneticStrength: 0.4,
          showCoordinates: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Velocity Ribbon',
        values: {
          mode: 'ribbon-trail',
          size: 28,
          stiffness: 0.24,
          trailLength: 26,
          showCoordinates: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Stardust Burst',
        values: {
          mode: 'stardust',
          size: 26,
          stiffness: 0.22,
          trailLength: 24,
          showCoordinates: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'mode',
        label: 'Cursor Mode',
        type: 'select',
        options: [
          { label: 'Spring Ring + Magnetic', value: 'spring-ring' },
          { label: 'Ribbon Trail', value: 'ribbon-trail' },
          { label: 'Stardust Particles', value: 'stardust' },
        ],
      },
      { key: 'size', label: 'Reticle Size', type: 'range', min: 18, max: 56, step: 2, unit: 'px' },
      { key: 'stiffness', label: 'Spring Stiffness', type: 'range', min: 0.06, max: 0.42, step: 0.02 },
      { key: 'trailLength', label: 'Trail Length', type: 'range', min: 8, max: 44, step: 2 },
      { key: 'magneticStrength', label: 'Magnetic Pull', type: 'range', min: 0, max: 0.7, step: 0.05 },
      { key: 'showCoordinates', label: 'Coordinate Readout', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'mode', type: "'spring-ring' | 'ribbon-trail' | 'stardust'", defaultValue: "'spring-ring'", description: 'Selects magnetic ring follower, quadratic ribbon trail, or particle trail.' },
      { name: 'size', type: 'number', defaultValue: '32', description: 'Base ring diameter and ribbon stroke width basis.' },
      { name: 'stiffness', type: 'number', defaultValue: '0.18', description: 'Spring follower stiffness (0.05 to 0.45).' },
      { name: 'trailLength', type: 'number', defaultValue: '22', description: 'Buffer length for ribbon segments and particle pool.' },
      { name: 'magneticStrength', type: 'number', defaultValue: '0.35', description: 'Attraction factor toward [data-cursor-magnetic] elements.' },
      { name: 'showCoordinates', type: 'boolean', defaultValue: 'false', description: 'Renders live X/Y pointer coordinates beside the reticle.' },
      { name: 'containerRef', type: 'RefObject<HTMLElement | null>', defaultValue: 'undefined', description: 'Optional container ref scoping cursor tracking to a specific stage.' },
    ],
    sourceCode: KineticCursorSource,
    renderPreview: (props) => <CursorPlaygroundPreview props={props} />,
    generateUsage: (props) =>
      `<KineticCursor\n  mode="${String(props.mode ?? 'spring-ring')}"\n  size={${Number(props.size ?? 32)}}\n  stiffness={${Number(props.stiffness ?? 0.18)}}\n  trailLength={${Number(props.trailLength ?? 22)}}\n  magneticStrength={${Number(props.magneticStrength ?? 0.35)}}\n  showCoordinates={${Boolean(props.showCoordinates ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];

export const COMPONENT_CATALOG: ComponentEntry[] = [
  ...WAVE1_CATALOG,
  ...WAVE2_CATALOG,
  ...WEBGL_CATALOG,
  ...TEXT_INTERFACE_CATALOG,
  ...GALLERY_TACTILE_CATALOG,
  ...WAVE3_WEBGL_CATALOG,
  ...WAVE3_TEXT_CURSORS_CATALOG,
  ...WAVE3_GALLERY_TACTILE_CATALOG,
  ...WAVE3_INTERFACE_CATALOG,
  ...WAVE4_WEBGL_CATALOG,
  ...WAVE4_BACKGROUNDS_CATALOG,
  ...WAVE4_TEXT_CATALOG,
  ...WAVE4_IMAGES_CATALOG,
  ...WAVE4_INTERFACE_CATALOG,
  ...WAVE4_TACTILE_CURSORS_CATALOG,
  ...WAVE5_AI_CATALOG,
  ...WAVE5_CONTROLS_CATALOG,
  ...WAVE5_BLOCKS_CATALOG,
  ...WAVE5_DATAVIZ_CATALOG,
  ...WAVE6_DEVTOOLS_CATALOG,
  ...WAVE6_COMMERCE_CATALOG,
  ...WAVE6_AUDIO_CATALOG,
  ...WAVE6_SPATIAL_CATALOG,
  ...WAVE6_COLLAB_CATALOG,
  ...WAVE6_LAYOUTS_CATALOG,
  ...WAVE7_OPTICS_CATALOG,
  ...WAVE7_MECHANICAL_CATALOG,
  ...WAVE7_ARCADE_CATALOG,
  ...WAVE7_CREATIVE_CATALOG,
  ...WAVE7_NODES_CATALOG,
  ...WAVE7_TELEMETRY_CATALOG,
  ...WAVE8_AI_AGENTS_CATALOG,
  ...WAVE8_AI_CHAT_CATALOG,
  ...WAVE8_AI_EVALS_CATALOG,
];
