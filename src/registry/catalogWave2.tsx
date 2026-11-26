import React, { useRef } from 'react';
import { Crosshair, Layers, Radar } from 'lucide-react';
import type { ComponentEntry } from '../types/studio';
import {
  CodeMorph,
  DraggableGrid,
  KineticMarquee,
  OrbitalSphere,
  PerspectiveGrid,
  PixelMagnetCursor,
  ScratchCard,
  WaveformPlayer,
} from '../components/kit';
import type { ScratchFoilStyle } from '../components/kit';

import KineticMarqueeSource from '../components/kit/text/KineticMarquee.tsx?raw';
import PerspectiveGridSource from '../components/kit/backgrounds/PerspectiveGrid.tsx?raw';
import DraggableGridSource from '../components/kit/images/DraggableGrid.tsx?raw';
import WaveformPlayerSource from '../components/kit/interface/WaveformPlayer.tsx?raw';
import CodeMorphSource from '../components/kit/interface/CodeMorph.tsx?raw';
import ScratchCardSource from '../components/kit/tactile/ScratchCard.tsx?raw';
import OrbitalSphereSource from '../components/kit/tactile/OrbitalSphere.tsx?raw';
import PixelMagnetCursorSource from '../components/kit/cursors/PixelMagnetCursor.tsx?raw';

function escapeAttr(val: string): string {
  return val.replace(/"/g, '\\"');
}

const PixelMagnetPreview: React.FC<{ props: Record<string, unknown> }> = ({ props }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const accent = String(props.accentColor ?? '#3B82F6');

  return (
    <div
      ref={stageRef}
      className="relative flex h-[420px] w-full flex-col justify-between overflow-hidden rounded-lg border border-[#1E2230] bg-[#090B10] p-6 select-none"
      style={{ cursor: 'none' }}
    >
      <PixelMagnetCursor
        containerRef={stageRef}
        cellSize={Number(props.cellSize ?? 20)}
        magnetRadius={Number(props.magnetRadius ?? 110)}
        pullStrength={Number(props.pullStrength ?? 0.28)}
        decaySpeed={Number(props.decaySpeed ?? 0.08)}
        clickRipple={Boolean(props.clickRipple ?? true)}
        baseColor={String(props.baseColor ?? '#1E2433')}
        accentColor={accent}
        showReticle={Boolean(props.showReticle ?? true)}
      />

      <div className="relative z-10 flex items-center justify-between font-mono text-[11px] text-[#636875]">
        <span>QUANTIZED LATTICE // PIXEL MAGNET</span>
        <span>MOVE &amp; CLICK INSIDE FRAME</span>
      </div>

      <div className="relative z-10 flex flex-wrap items-center justify-center gap-4 py-6">
        <div className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#0F1117]/85 px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] backdrop-blur-sm">
          <Crosshair className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.75} />
          <span>Snap Field</span>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#0F1117]/85 px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] backdrop-blur-sm">
          <Radar className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.75} />
          <span>Click for Pulse</span>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#0F1117]/85 px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] backdrop-blur-sm">
          <Layers className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.75} />
          <span>Thermal Wake</span>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-[#1E2230] pt-3 text-[11px] text-[#636875]">
        <span>Quantized pixel cells displace toward pointer and hold thermal decay</span>
        <span className="font-mono" style={{ color: accent }}>
          pitch={Number(props.cellSize ?? 20)}px
        </span>
      </div>
    </div>
  );
};

export const WAVE2_CATALOG: ComponentEntry[] = [
  {
    id: 'kinetic-marquee',
    name: 'KineticMarquee',
    category: 'text',
    family: 'Kinetic & 3D',
    engine: 'physics',
    summary:
      'RAF-driven dual-lane counter-scrolling typography stream with pointer drag inertia, hover deceleration, and geometric edge masking.',
    tags: ['marquee', 'text', 'scroll', 'draggable', 'raf'],
    supportsReplay: false,
    defaults: {
      speed: 56,
      gap: 28,
      dualLane: true,
      pauseOnHover: true,
      skewDeg: -3,
      draggable: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Dual Counter-Drift',
        values: {
          speed: 56,
          gap: 28,
          dualLane: true,
          pauseOnHover: true,
          skewDeg: -3,
          draggable: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Flat Editorial',
        values: {
          speed: 36,
          gap: 36,
          dualLane: false,
          pauseOnHover: true,
          skewDeg: 0,
          draggable: true,
          accentColor: '#ECEEF2',
        },
      },
      {
        label: 'Kinetic Velocity',
        values: {
          speed: 96,
          gap: 20,
          dualLane: true,
          pauseOnHover: false,
          skewDeg: -6,
          draggable: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      { key: 'speed', label: 'Scroll Speed', type: 'range', min: 10, max: 140, step: 2, unit: 'px/s' },
      { key: 'gap', label: 'Item Spacing', type: 'range', min: 12, max: 56, step: 4, unit: 'px' },
      { key: 'skewDeg', label: 'Skew Angle', type: 'range', min: -12, max: 12, step: 1, unit: 'deg' },
      { key: 'dualLane', label: 'Dual Counter Lane', type: 'boolean' },
      { key: 'pauseOnHover', label: 'Slow on Hover', type: 'boolean' },
      { key: 'draggable', label: 'Drag Momentum', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'items', type: 'string[]', defaultValue: 'DEFAULT_MARQUEE_ITEMS', description: 'Array of phrases rendered seamlessly across each track.' },
      { name: 'speed', type: 'number', defaultValue: '56', description: 'Base horizontal drift velocity in CSS pixels per second.' },
      { name: 'gap', type: 'number', defaultValue: '28', description: 'Spacing in pixels between phrases and diamond separators.' },
      { name: 'dualLane', type: 'boolean', defaultValue: 'true', description: 'Adds a second counter-scrolling lane underneath.' },
      { name: 'pauseOnHover', type: 'boolean', defaultValue: 'true', description: 'Smoothly decelerates tracks while the pointer hovers.' },
      { name: 'skewDeg', type: 'number', defaultValue: '-3', description: 'Subtle horizontal skew applied to the marquee lanes.' },
      { name: 'draggable', type: 'boolean', defaultValue: 'true', description: 'Enables pointer drag-to-scrub with decaying momentum inertia.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Color of the geometric diamond dividers.' },
    ],
    sourceCode: KineticMarqueeSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-3xl py-6">
        <KineticMarquee
          speed={Number(props.speed ?? 56)}
          gap={Number(props.gap ?? 28)}
          dualLane={Boolean(props.dualLane ?? true)}
          pauseOnHover={Boolean(props.pauseOnHover ?? true)}
          skewDeg={Number(props.skewDeg ?? -3)}
          draggable={Boolean(props.draggable ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<KineticMarquee\n  speed={${Number(props.speed ?? 56)}}\n  gap={${Number(props.gap ?? 28)}}\n  dualLane={${Boolean(props.dualLane ?? true)}}\n  pauseOnHover={${Boolean(props.pauseOnHover ?? true)}}\n  skewDeg={${Number(props.skewDeg ?? -3)}}\n  draggable={${Boolean(props.draggable ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'perspective-grid',
    name: 'PerspectiveGrid',
    category: 'backgrounds',
    family: 'Horizons & Tunnels',
    engine: 'canvas',
    summary:
      'High-DPI Canvas 2D infinite vanishing-point architectural grid with traveling signal pulses, optional ceiling mirror, and camera parallax.',
    tags: ['grid', 'perspective', 'canvas', 'horizon', '3d'],
    supportsReplay: false,
    defaults: {
      gridColor: '#262D40',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      speed: 1.0,
      density: 18,
      horizonY: 0.42,
      pulseCount: 6,
      dualPlane: false,
      interactive: true,
    },
    presets: [
      {
        label: 'Horizon Floor',
        values: {
          gridColor: '#262D40',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          speed: 1.0,
          density: 18,
          horizonY: 0.42,
          pulseCount: 6,
          dualPlane: false,
          interactive: true,
        },
      },
      {
        label: 'Dual Corridor',
        values: {
          gridColor: '#242B3E',
          accentColor: '#60A5FA',
          backgroundColor: '#080A0F',
          speed: 1.8,
          density: 24,
          horizonY: 0.50,
          pulseCount: 10,
          dualPlane: true,
          interactive: true,
        },
      },
      {
        label: 'Architectural Blueprint',
        values: {
          gridColor: '#2F3646',
          accentColor: '#ECEEF2',
          backgroundColor: '#090A0D',
          speed: 0.6,
          density: 14,
          horizonY: 0.38,
          pulseCount: 4,
          dualPlane: false,
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'speed', label: 'Travel Speed', type: 'range', min: 0.2, max: 2.6, step: 0.1, unit: 'x' },
      { key: 'density', label: 'Rail Density', type: 'range', min: 8, max: 32, step: 2 },
      { key: 'horizonY', label: 'Horizon Level', type: 'range', min: 0.25, max: 0.70, step: 0.01 },
      { key: 'pulseCount', label: 'Signal Pulses', type: 'range', min: 0, max: 14, step: 1 },
      { key: 'dualPlane', label: 'Mirror Ceiling', type: 'boolean' },
      { key: 'interactive', label: 'Camera Parallax', type: 'boolean' },
      { key: 'gridColor', label: 'Grid Line Color', type: 'color' },
      { key: 'accentColor', label: 'Pulse Accent', type: 'color' },
      { key: 'backgroundColor', label: 'Canvas Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'gridColor', type: 'string', defaultValue: "'#262D40'", description: 'Color of converging rails and depth horizontals.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Color for traveling pulses and horizon mist glow.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque canvas fill behind the perspective plane.' },
      { name: 'speed', type: 'number', defaultValue: '1.0', description: 'Forward scroll velocity multiplier.' },
      { name: 'density', type: 'number', defaultValue: '18', description: 'Number of perspective rail divisions.' },
      { name: 'horizonY', type: 'number', defaultValue: '0.42', description: 'Normalized vertical position of the vanishing horizon.' },
      { name: 'pulseCount', type: 'number', defaultValue: '6', description: 'Count of animated luminous signal streaks gliding along rails.' },
      { name: 'dualPlane', type: 'boolean', defaultValue: 'false', description: 'Mirrors an inverted ceiling plane above the horizon.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Shifts vanishing point smoothly with pointer coordinates.' },
    ],
    sourceCode: PerspectiveGridSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <PerspectiveGrid
          gridColor={String(props.gridColor ?? '#262D40')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          speed={Number(props.speed ?? 1.0)}
          density={Number(props.density ?? 18)}
          horizonY={Number(props.horizonY ?? 0.42)}
          pulseCount={Number(props.pulseCount ?? 6)}
          dualPlane={Boolean(props.dualPlane ?? false)}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <PerspectiveGrid\n    gridColor="${String(props.gridColor ?? '#262D40')}"\n    accentColor="${String(props.accentColor ?? '#3B82F6')}"\n    speed={${Number(props.speed ?? 1.0)}}\n    density={${Number(props.density ?? 18)}}\n    horizonY={${Number(props.horizonY ?? 0.42)}}\n    pulseCount={${Number(props.pulseCount ?? 6)}}\n    dualPlane={${Boolean(props.dualPlane ?? false)}}\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'draggable-grid',
    name: 'DraggableGrid',
    category: 'images',
    family: 'Galleries & Carousels',
    engine: 'physics',
    summary:
      'Interactive pan-and-drag gallery surface with momentum inertia, drag-velocity 3D tilt, recenter HUD, and click-to-inspect modal.',
    tags: ['gallery', 'drag', 'pan', 'grid', 'inertia'],
    supportsReplay: false,
    defaults: {
      columns: 3,
      cardGap: 18,
      inertia: 0.92,
      tiltOnDrag: true,
      showHud: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: '3-Column Spatial',
        values: {
          columns: 3,
          cardGap: 18,
          inertia: 0.92,
          tiltOnDrag: true,
          showHud: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: '2-Column Wide',
        values: {
          columns: 2,
          cardGap: 24,
          inertia: 0.94,
          tiltOnDrag: true,
          showHud: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Damped Flat',
        values: {
          columns: 3,
          cardGap: 12,
          inertia: 0.86,
          tiltOnDrag: false,
          showHud: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'columns', label: 'Columns', type: 'range', min: 2, max: 4, step: 1 },
      { key: 'cardGap', label: 'Card Gap', type: 'range', min: 8, max: 36, step: 2, unit: 'px' },
      { key: 'inertia', label: 'Glide Inertia', type: 'range', min: 0.80, max: 0.96, step: 0.02 },
      { key: 'tiltOnDrag', label: 'Velocity 3D Tilt', type: 'boolean' },
      { key: 'showHud', label: 'Coordinate HUD', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'items', type: 'DraggableGridItem[]', defaultValue: 'DEFAULT_GRID_ITEMS', description: 'Cards rendered inside the pannable matrix (supports custom imageSrc or built-in vector art).' },
      { name: 'columns', type: 'number', defaultValue: '3', description: 'Number of grid columns across the spatial plane.' },
      { name: 'cardGap', type: 'number', defaultValue: '18', description: 'Spacing between gallery cards in pixels.' },
      { name: 'inertia', type: 'number', defaultValue: '0.92', description: 'Momentum retention factor after releasing pointer drag.' },
      { name: 'tiltOnDrag', type: 'boolean', defaultValue: 'true', description: 'Applies velocity-reactive 3D tilt while panning.' },
      { name: 'showHud', type: 'boolean', defaultValue: 'true', description: 'Displays live XY pan telemetry and Recenter button.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Highlight accent for study codes and SVG strokes.' },
    ],
    sourceCode: DraggableGridSource,
    renderPreview: (props) => (
      <DraggableGrid
        columns={Number(props.columns ?? 3)}
        cardGap={Number(props.cardGap ?? 18)}
        inertia={Number(props.inertia ?? 0.92)}
        tiltOnDrag={Boolean(props.tiltOnDrag ?? true)}
        showHud={Boolean(props.showHud ?? true)}
        accentColor={String(props.accentColor ?? '#3B82F6')}
      />
    ),
    generateUsage: (props) =>
      `<DraggableGrid\n  columns={${Number(props.columns ?? 3)}}\n  cardGap={${Number(props.cardGap ?? 18)}}\n  inertia={${Number(props.inertia ?? 0.92)}}\n  tiltOnDrag={${Boolean(props.tiltOnDrag ?? true)}}\n  showHud={${Boolean(props.showHud ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'waveform-player',
    name: 'WaveformPlayer',
    category: 'interface',
    family: 'Data & Media',
    engine: 'physics',
    summary:
      'Interactive audio waveform scrub timeline with pointer-capture seeking, live bar modulation, speed cycling, and optional Web Audio synthesis.',
    tags: ['audio', 'waveform', 'player', 'timeline', 'media'],
    supportsReplay: false,
    defaults: {
      title: 'Sub-Harmonic Pulse 04',
      subtitle: '48 kHz // Synthesized Telemetry',
      durationSec: 48,
      barCount: 56,
      barGap: 3,
      soundEnabled: true,
      showSpeedControl: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Studio Telemetry',
        values: {
          title: 'Sub-Harmonic Pulse 04',
          subtitle: '48 kHz // Synthesized Telemetry',
          durationSec: 48,
          barCount: 56,
          barGap: 3,
          soundEnabled: true,
          showSpeedControl: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Dense Spectrum',
        values: {
          title: 'Master Bus Stem 09',
          subtitle: '96 kHz // 24-bit PCM',
          durationSec: 96,
          barCount: 72,
          barGap: 2,
          soundEnabled: true,
          showSpeedControl: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Compact Voice Note',
        values: {
          title: 'Standup Sync Brief',
          subtitle: 'Mono // 32 kbps',
          durationSec: 24,
          barCount: 36,
          barGap: 4,
          soundEnabled: false,
          showSpeedControl: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'title', label: 'Track Title', type: 'text' },
      { key: 'subtitle', label: 'Metadata', type: 'text' },
      { key: 'durationSec', label: 'Duration', type: 'range', min: 12, max: 180, step: 4, unit: 's' },
      { key: 'barCount', label: 'Bar Count', type: 'range', min: 24, max: 80, step: 4 },
      { key: 'barGap', label: 'Bar Gap', type: 'range', min: 1, max: 6, step: 1, unit: 'px' },
      { key: 'soundEnabled', label: 'Web Audio Synth', type: 'boolean' },
      { key: 'showSpeedControl', label: 'Speed Toggle', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'title', type: 'string', defaultValue: "'Sub-Harmonic Pulse 04'", description: 'Primary track or audio stream title.' },
      { name: 'subtitle', type: 'string', defaultValue: "'48 kHz // Synthesized Telemetry'", description: 'Secondary codec or format metadata.' },
      { name: 'durationSec', type: 'number', defaultValue: '48', description: 'Total playback duration in seconds.' },
      { name: 'barCount', type: 'number', defaultValue: '56', description: 'Number of rendered vertical waveform bars.' },
      { name: 'barGap', type: 'number', defaultValue: '3', description: 'Gap between bars in pixels.' },
      { name: 'soundEnabled', type: 'boolean', defaultValue: 'true', description: 'Synthesizes gentle ambient Web Audio chord during playback.' },
      { name: 'showSpeedControl', type: 'boolean', defaultValue: 'true', description: 'Displays 1x / 1.5x / 2x playback rate toggle.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Fill color for elapsed waveform bars and Play button.' },
    ],
    sourceCode: WaveformPlayerSource,
    renderPreview: (props) => (
      <div className="flex min-h-[280px] w-full items-center justify-center py-4">
        <WaveformPlayer
          title={String(props.title ?? 'Sub-Harmonic Pulse 04')}
          subtitle={String(props.subtitle ?? '48 kHz // Synthesized Telemetry')}
          durationSec={Number(props.durationSec ?? 48)}
          barCount={Number(props.barCount ?? 56)}
          barGap={Number(props.barGap ?? 3)}
          soundEnabled={Boolean(props.soundEnabled ?? true)}
          showSpeedControl={Boolean(props.showSpeedControl ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<WaveformPlayer\n  title="${escapeAttr(String(props.title ?? 'Sub-Harmonic Pulse 04'))}"\n  subtitle="${escapeAttr(String(props.subtitle ?? '48 kHz // Synthesized Telemetry'))}"\n  durationSec={${Number(props.durationSec ?? 48)}}\n  barCount={${Number(props.barCount ?? 56)}}\n  barGap={${Number(props.barGap ?? 3)}}\n  soundEnabled={${Boolean(props.soundEnabled ?? true)}}\n  showSpeedControl={${Boolean(props.showSpeedControl ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'code-morph',
    name: 'CodeMorph',
    category: 'interface',
    family: 'Product Mockups',
    engine: 'css-3d',
    summary:
      'Animated code evolution viewer smoothly transitioning across refactor snapshots with line-level diff markers and monochrome syntax tokens.',
    tags: ['code', 'diff', 'morph', 'editor', 'syntax'],
    supportsReplay: true,
    defaults: {
      filename: 'TiltCard.tsx',
      showDiffMarkers: true,
      autoCycle: false,
      cycleIntervalMs: 3200,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Manual Diff Steps',
        values: {
          filename: 'TiltCard.tsx',
          showDiffMarkers: true,
          autoCycle: false,
          cycleIntervalMs: 3200,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Auto Evolution Loop',
        values: {
          filename: 'SpringPhysics.ts',
          showDiffMarkers: true,
          autoCycle: true,
          cycleIntervalMs: 2200,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Clean Snapshot View',
        values: {
          filename: 'Renderer.tsx',
          showDiffMarkers: false,
          autoCycle: false,
          cycleIntervalMs: 4000,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'filename', label: 'Filename', type: 'text' },
      { key: 'showDiffMarkers', label: 'Diff Markers', type: 'boolean' },
      { key: 'autoCycle', label: 'Auto Cycle', type: 'boolean' },
      {
        key: 'cycleIntervalMs',
        label: 'Cycle Interval',
        type: 'range',
        min: 1400,
        max: 6000,
        step: 200,
        unit: 'ms',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'filename', type: 'string', defaultValue: "'TiltCard.tsx'", description: 'Filename displayed in the editor header bar.' },
      { name: 'snapshots', type: 'CodeSnapshot[]', defaultValue: 'DEFAULT_CODE_SNAPSHOTS', description: 'Ordered array of labeled code revision snapshots.' },
      { name: 'initialIndex', type: 'number', defaultValue: '0', description: 'Starting snapshot tab index.' },
      { name: 'showDiffMarkers', type: 'boolean', defaultValue: 'true', description: 'Shows + markers and highlight bars on newly introduced lines.' },
      { name: 'autoCycle', type: 'boolean', defaultValue: 'false', description: 'Automatically advances across snapshots on an interval.' },
      { name: 'cycleIntervalMs', type: 'number', defaultValue: '3200', description: 'Delay in milliseconds between auto-cycled snapshots.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Accent color for keyword tokens, active tab, and diff highlights.' },
    ],
    sourceCode: CodeMorphSource,
    renderPreview: (props, replayKey) => (
      <div className="mx-auto w-full max-w-2xl py-2">
        <CodeMorph
          filename={String(props.filename ?? 'TiltCard.tsx')}
          showDiffMarkers={Boolean(props.showDiffMarkers ?? true)}
          autoCycle={Boolean(props.autoCycle ?? false)}
          cycleIntervalMs={Number(props.cycleIntervalMs ?? 3200)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<CodeMorph\n  filename="${escapeAttr(String(props.filename ?? 'TiltCard.tsx'))}"\n  showDiffMarkers={${Boolean(props.showDiffMarkers ?? true)}}\n  autoCycle={${Boolean(props.autoCycle ?? false)}}\n  cycleIntervalMs={${Number(props.cycleIntervalMs ?? 3200)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'scratch-card',
    name: 'ScratchCard',
    category: 'tactile',
    family: 'Tactile & Physics',
    engine: 'canvas',
    summary:
      'Tactile brushed-foil scratch-off card using Canvas 2D destination-out masking, live alpha clearance metering, and threshold auto-reveal.',
    tags: ['scratch', 'foil', 'canvas', 'tactile', 'card'],
    supportsReplay: true,
    defaults: {
      brushSize: 32,
      revealThreshold: 55,
      foilStyle: 'graphite',
      showProgress: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Graphite Anodized',
        values: {
          brushSize: 32,
          revealThreshold: 55,
          foilStyle: 'graphite',
          showProgress: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Brushed Titanium',
        values: {
          brushSize: 42,
          revealThreshold: 40,
          foilStyle: 'titanium',
          showProgress: true,
          accentColor: '#ECEEF2',
        },
      },
      {
        label: 'Deep Cobalt Foil',
        values: {
          brushSize: 22,
          revealThreshold: 70,
          foilStyle: 'cobalt',
          showProgress: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'foilStyle',
        label: 'Foil Finish',
        type: 'select',
        options: [
          { label: 'Graphite Matte', value: 'graphite' },
          { label: 'Brushed Titanium', value: 'titanium' },
          { label: 'Anodized Cobalt', value: 'cobalt' },
        ],
      },
      { key: 'brushSize', label: 'Brush Width', type: 'range', min: 14, max: 60, step: 2, unit: 'px' },
      { key: 'revealThreshold', label: 'Reveal Threshold', type: 'range', min: 20, max: 85, step: 5, unit: '%' },
      { key: 'showProgress', label: 'Show Progress Bar', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'brushSize', type: 'number', defaultValue: '32', description: 'Circular eraser stroke width in CSS pixels.' },
      { name: 'revealThreshold', type: 'number', defaultValue: '55', description: 'Cleared foil percentage (20-85%) triggering smooth full reveal.' },
      { name: 'foilStyle', type: "'graphite' | 'titanium' | 'cobalt'", defaultValue: "'graphite'", description: 'Metallic foil gradient and brushed sheen palette.' },
      { name: 'showProgress', type: 'boolean', defaultValue: 'true', description: 'Renders live scratched percentage bar and Reset Foil control.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Progress bar fill and reward badge accent.' },
      { name: 'onReveal', type: '() => void', defaultValue: 'undefined', description: 'Optional callback invoked once revealThreshold is reached.' },
    ],
    sourceCode: ScratchCardSource,
    renderPreview: (props, replayKey) => (
      <div className="flex min-h-[320px] w-full items-center justify-center py-4">
        <ScratchCard
          brushSize={Number(props.brushSize ?? 32)}
          revealThreshold={Number(props.revealThreshold ?? 55)}
          foilStyle={(props.foilStyle as ScratchFoilStyle) ?? 'graphite'}
          showProgress={Boolean(props.showProgress ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<ScratchCard\n  brushSize={${Number(props.brushSize ?? 32)}}\n  revealThreshold={${Number(props.revealThreshold ?? 55)}}\n  foilStyle="${String(props.foilStyle ?? 'graphite')}"\n  showProgress={${Boolean(props.showProgress ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'orbital-sphere',
    name: 'OrbitalSphere',
    category: 'tactile',
    family: 'Orbs & Shapes',
    engine: 'canvas',
    summary:
      'Interactive 3D Fibonacci-lattice wireframe and node globe with pointer drag-to-spin angular momentum and depth-sorted projection.',
    tags: ['3d', 'sphere', 'globe', 'canvas', 'fibonacci'],
    supportsReplay: false,
    defaults: {
      pointCount: 120,
      radius: 130,
      autoRotateSpeed: 0.45,
      showEdges: true,
      showRings: true,
      nodeColor: '#9499A6',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Constellation Mesh',
        values: {
          pointCount: 120,
          radius: 130,
          autoRotateSpeed: 0.45,
          showEdges: true,
          showRings: true,
          nodeColor: '#9499A6',
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Dense Point Cloud',
        values: {
          pointCount: 180,
          radius: 145,
          autoRotateSpeed: 0.75,
          showEdges: false,
          showRings: true,
          nodeColor: '#636875',
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Minimal Lattice',
        values: {
          pointCount: 70,
          radius: 110,
          autoRotateSpeed: 0.25,
          showEdges: true,
          showRings: false,
          nodeColor: '#7D8496',
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'pointCount', label: 'Nodes', type: 'range', min: 40, max: 220, step: 10 },
      { key: 'radius', label: 'Radius', type: 'range', min: 70, max: 180, step: 5, unit: 'px' },
      { key: 'autoRotateSpeed', label: 'Spin Speed', type: 'range', min: 0.0, max: 1.5, step: 0.05 },
      { key: 'showEdges', label: 'Wireframe Edges', type: 'boolean' },
      { key: 'showRings', label: 'Orbital Ring', type: 'boolean' },
      { key: 'interactive', label: 'Drag to Spin', type: 'boolean' },
      { key: 'nodeColor', label: 'Base Node Color', type: 'color' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'pointCount', type: 'number', defaultValue: '120', description: 'Number of Fibonacci-distributed surface vertices.' },
      { name: 'radius', type: 'number', defaultValue: '130', description: 'Target sphere radius in CSS pixels.' },
      { name: 'autoRotateSpeed', type: 'number', defaultValue: '0.45', description: 'Idle Y-axis rotation velocity in radians per second.' },
      { name: 'showEdges', type: 'boolean', defaultValue: 'true', description: 'Connects neighboring vertices with depth-faded lines.' },
      { name: 'showRings', type: 'boolean', defaultValue: 'true', description: 'Draws a tilted 3D orbital guide ellipse around the globe.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Enables pointer drag-to-spin angular velocity inertia.' },
      { name: 'nodeColor', type: 'string', defaultValue: "'#9499A6'", description: 'Color for far-hemisphere nodes.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Color for front-facing nodes and atmospheric halo.' },
    ],
    sourceCode: OrbitalSphereSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <OrbitalSphere
          pointCount={Number(props.pointCount ?? 120)}
          radius={Number(props.radius ?? 130)}
          autoRotateSpeed={Number(props.autoRotateSpeed ?? 0.45)}
          showEdges={Boolean(props.showEdges ?? true)}
          showRings={Boolean(props.showRings ?? true)}
          nodeColor={String(props.nodeColor ?? '#9499A6')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<OrbitalSphere\n  pointCount={${Number(props.pointCount ?? 120)}}\n  radius={${Number(props.radius ?? 130)}}\n  autoRotateSpeed={${Number(props.autoRotateSpeed ?? 0.45)}}\n  showEdges={${Boolean(props.showEdges ?? true)}}\n  showRings={${Boolean(props.showRings ?? true)}}\n  nodeColor="${String(props.nodeColor ?? '#9499A6')}"\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  interactive={${Boolean(props.interactive ?? true)}}\n/>`,
  },

  {
    id: 'pixel-magnet-cursor',
    name: 'PixelMagnetCursor',
    category: 'cursors',
    family: 'Cursor Trails',
    engine: 'canvas',
    summary:
      'Quantized pixel-lattice cursor effect where micro-cells pull magnetically toward the pointer, retain a thermal wake, and pulse on click.',
    tags: ['cursor', 'pixel', 'magnet', 'canvas', 'ripple'],
    supportsReplay: false,
    defaults: {
      cellSize: 20,
      magnetRadius: 110,
      pullStrength: 0.28,
      decaySpeed: 0.08,
      clickRipple: true,
      showReticle: true,
      baseColor: '#1E2433',
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Cobalt Lattice',
        values: {
          cellSize: 20,
          magnetRadius: 110,
          pullStrength: 0.28,
          decaySpeed: 0.08,
          clickRipple: true,
          showReticle: true,
          baseColor: '#1E2433',
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Fine Thermal Wake',
        values: {
          cellSize: 16,
          magnetRadius: 140,
          pullStrength: 0.45,
          decaySpeed: 0.04,
          clickRipple: true,
          showReticle: true,
          baseColor: '#1A202E',
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Crisp Architectural',
        values: {
          cellSize: 24,
          magnetRadius: 80,
          pullStrength: 0.15,
          decaySpeed: 0.14,
          clickRipple: true,
          showReticle: false,
          baseColor: '#252B3B',
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'cellSize', label: 'Cell Pitch', type: 'range', min: 14, max: 32, step: 2, unit: 'px' },
      { key: 'magnetRadius', label: 'Magnet Radius', type: 'range', min: 50, max: 190, step: 10, unit: 'px' },
      { key: 'pullStrength', label: 'Pull Strength', type: 'range', min: 0.05, max: 0.65, step: 0.01 },
      { key: 'decaySpeed', label: 'Wake Decay', type: 'range', min: 0.02, max: 0.24, step: 0.02 },
      { key: 'clickRipple', label: 'Click Ripple', type: 'boolean' },
      { key: 'showReticle', label: 'Show Reticle', type: 'boolean' },
      { key: 'baseColor', label: 'Base Cell Color', type: 'color' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      { name: 'cellSize', type: 'number', defaultValue: '20', description: 'Spacing in CSS pixels between quantized lattice cells.' },
      { name: 'magnetRadius', type: 'number', defaultValue: '110', description: 'Pointer proximity radius influencing cell attraction and heat.' },
      { name: 'pullStrength', type: 'number', defaultValue: '0.28', description: 'Normalized displacement pulling cells toward the cursor.' },
      { name: 'decaySpeed', type: 'number', defaultValue: '0.08', description: 'Per-frame decay rate of the trailing thermal illumination.' },
      { name: 'clickRipple', type: 'boolean', defaultValue: 'true', description: 'Fires an expanding quantized ring pulse on pointer down.' },
      { name: 'showReticle', type: 'boolean', defaultValue: 'true', description: 'Draws a precision crosshair reticle at the cursor point.' },
      { name: 'containerRef', type: 'RefObject<HTMLElement | null>', defaultValue: 'undefined', description: 'Optional container ref scoping the lattice inside a stage box.' },
    ],
    sourceCode: PixelMagnetCursorSource,
    renderPreview: (props) => <PixelMagnetPreview props={props} />,
    generateUsage: (props) =>
      `<PixelMagnetCursor\n  cellSize={${Number(props.cellSize ?? 20)}}\n  magnetRadius={${Number(props.magnetRadius ?? 110)}}\n  pullStrength={${Number(props.pullStrength ?? 0.28)}}\n  decaySpeed={${Number(props.decaySpeed ?? 0.08)}}\n  clickRipple={${Boolean(props.clickRipple ?? true)}}\n  showReticle={${Boolean(props.showReticle ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
