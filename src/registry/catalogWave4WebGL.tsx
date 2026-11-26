import type { ComponentEntry } from '../types/studio';

import { AuroraVeil } from '../components/kit/backgrounds/AuroraVeil';
import { CausticWater } from '../components/kit/backgrounds/CausticWater';
import { WarpTunnel } from '../components/kit/backgrounds/WarpTunnel';
import { ChromaGrid } from '../components/kit/backgrounds/ChromaGrid';
import { PortalVortex } from '../components/kit/tactile/PortalVortex';
import { FogSphere } from '../components/kit/tactile/FogSphere';

import AuroraVeilSource from '../components/kit/backgrounds/AuroraVeil.tsx?raw';
import CausticWaterSource from '../components/kit/backgrounds/CausticWater.tsx?raw';
import WarpTunnelSource from '../components/kit/backgrounds/WarpTunnel.tsx?raw';
import ChromaGridSource from '../components/kit/backgrounds/ChromaGrid.tsx?raw';
import PortalVortexSource from '../components/kit/tactile/PortalVortex.tsx?raw';
import FogSphereSource from '../components/kit/tactile/FogSphere.tsx?raw';

export const WAVE4_WEBGL_CATALOG: ComponentEntry[] = [
  {
    id: 'aurora-veil',
    name: 'AuroraVeil',
    category: 'backgrounds',
    family: 'Light & Beams',
    engine: 'webgl',
    isNew: true,
    summary:
      'WebGL1 volumetric multi-curtain northern-lights aurora shader with vertical ray striations, organic FBM sway, pointer horizon tilt, and Canvas 2D fallback.',
    tags: ['webgl', 'glsl', 'aurora', 'volumetric', 'beams', 'sky'],
    supportsReplay: false,
    defaults: {
      curtainCount: 3,
      speed: 0.7,
      elevation: 0.45,
      colorA: '#2DD4BF',
      colorB: '#3B82F6',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Boreal Cobalt',
        values: {
          curtainCount: 3,
          speed: 0.7,
          elevation: 0.45,
          colorA: '#2DD4BF',
          colorB: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Arctic Surge',
        values: {
          curtainCount: 5,
          speed: 1.2,
          elevation: 0.55,
          colorA: '#10B981',
          colorB: '#60A5FA',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Ionized Twilight',
        values: {
          curtainCount: 2,
          speed: 0.4,
          elevation: 0.35,
          colorA: '#38BDF8',
          colorB: '#6366F1',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'curtainCount', label: 'Curtain Layers', type: 'range', min: 1, max: 6, step: 1 },
      { key: 'speed', label: 'Sway Speed', type: 'range', min: 0.1, max: 2.0, step: 0.1, unit: 'x' },
      { key: 'elevation', label: 'Horizon Lift', type: 'range', min: 0.2, max: 0.8, step: 0.05 },
      { key: 'interactive', label: 'Pointer Tilt', type: 'boolean' },
      { key: 'colorA', label: 'Lower Crest', type: 'color' },
      { key: 'colorB', label: 'Upper Dispersion', type: 'color' },
      { key: 'backgroundColor', label: 'Night Sky Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'curtainCount', type: 'number', defaultValue: '3', description: 'Number of overlapping volumetric aurora curtain sheets (1 to 6).' },
      { name: 'speed', type: 'number', defaultValue: '0.7', description: 'FBM curtain sway and vertical ray shimmer speed multiplier.' },
      { name: 'elevation', type: 'number', defaultValue: '0.45', description: 'Normalized vertical horizon height of the primary aurora band (0.2 to 0.8).' },
      { name: 'colorA', type: 'string', defaultValue: "'#2DD4BF'", description: 'Primary lower-edge geomagnetic emission color.' },
      { name: 'colorB', type: 'string', defaultValue: "'#3B82F6'", description: 'Upper altitude atmospheric dispersion color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Deep night sky substrate fill color.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Enables pointer parallax and vertical field-line tilt.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: AuroraVeilSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <AuroraVeil
          curtainCount={Number(props.curtainCount ?? 3)}
          speed={Number(props.speed ?? 0.7)}
          elevation={Number(props.elevation ?? 0.45)}
          colorA={String(props.colorA ?? '#2DD4BF')}
          colorB={String(props.colorB ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <AuroraVeil\n    curtainCount={${Number(props.curtainCount ?? 3)}}\n    speed={${Number(props.speed ?? 0.7)}}\n    elevation={${Number(props.elevation ?? 0.45)}}\n    colorA="${String(props.colorA ?? '#2DD4BF')}"\n    colorB="${String(props.colorB ?? '#3B82F6')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'caustic-water',
    name: 'CausticWater',
    category: 'backgrounds',
    family: 'Gradients & Fluids',
    engine: 'webgl',
    isNew: true,
    summary:
      'WebGL1 Voronoi interference underwater refractive caustic lattice rippling over deep slate water with pointer wave disturbance and Canvas 2D fallback.',
    tags: ['webgl', 'glsl', 'caustics', 'water', 'voronoi', 'refraction'],
    supportsReplay: false,
    defaults: {
      scale: 3.0,
      speed: 0.7,
      sharpness: 2.5,
      waterColor: '#1E40AF',
      accentColor: '#60A5FA',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Abyssal Lattice',
        values: {
          scale: 3.0,
          speed: 0.7,
          sharpness: 2.5,
          waterColor: '#1E40AF',
          accentColor: '#60A5FA',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Razor Basin',
        values: {
          scale: 4.5,
          speed: 1.3,
          sharpness: 4.0,
          waterColor: '#1D4ED8',
          accentColor: '#93C5FD',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Deep Slate Tide',
        values: {
          scale: 2.0,
          speed: 0.4,
          sharpness: 1.5,
          waterColor: '#2A344A',
          accentColor: '#94A3B8',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'scale', label: 'Cell Scale', type: 'range', min: 1.5, max: 6.0, step: 0.5 },
      { key: 'speed', label: 'Current Speed', type: 'range', min: 0.1, max: 2.0, step: 0.1, unit: 'x' },
      { key: 'sharpness', label: 'Crest Sharpness', type: 'range', min: 1.0, max: 5.0, step: 0.5 },
      { key: 'interactive', label: 'Pointer Ripples', type: 'boolean' },
      { key: 'waterColor', label: 'Water Depth', type: 'color' },
      { key: 'accentColor', label: 'Caustic Crest', type: 'color' },
      { key: 'backgroundColor', label: 'Abyss Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'scale', type: 'number', defaultValue: '3.0', description: 'Voronoi refractive lattice frequency across the viewport (1.5 to 6.0).' },
      { name: 'speed', type: 'number', defaultValue: '0.7', description: 'Caustic interference drift speed multiplier.' },
      { name: 'sharpness', type: 'number', defaultValue: '2.5', description: 'Exponent controlling filament width and intersection brightness (1.0 to 5.0).' },
      { name: 'waterColor', type: 'string', defaultValue: "'#1E40AF'", description: 'Ambient underwater depth gradient color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#60A5FA'", description: 'Focused refractive caustic filament highlight color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Deep abyssal substrate backdrop color.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Emits concentric pointer wave disturbances across the caustic web.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: CausticWaterSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <CausticWater
          scale={Number(props.scale ?? 3.0)}
          speed={Number(props.speed ?? 0.7)}
          sharpness={Number(props.sharpness ?? 2.5)}
          waterColor={String(props.waterColor ?? '#1E40AF')}
          accentColor={String(props.accentColor ?? '#60A5FA')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <CausticWater\n    scale={${Number(props.scale ?? 3.0)}}\n    speed={${Number(props.speed ?? 0.7)}}\n    sharpness={${Number(props.sharpness ?? 2.5)}}\n    waterColor="${String(props.waterColor ?? '#1E40AF')}"\n    accentColor="${String(props.accentColor ?? '#60A5FA')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'warp-tunnel',
    name: 'WarpTunnel',
    category: 'backgrounds',
    family: 'Horizons & Tunnels',
    engine: 'webgl',
    isNew: true,
    summary:
      'WebGL1 polar-coordinate infinite cylindrical hyper-tunnel with luminous ring ribs, helical energy filaments, pointer steering, and Canvas 2D fallback.',
    tags: ['webgl', 'glsl', 'tunnel', 'warp', 'polar', 'hyperspace'],
    supportsReplay: false,
    defaults: {
      twist: 0.8,
      ringDensity: 10,
      speed: 1.0,
      tunnelColor: '#2563EB',
      accentColor: '#60A5FA',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Conduit Velocity',
        values: {
          twist: 0.8,
          ringDensity: 10,
          speed: 1.0,
          tunnelColor: '#2563EB',
          accentColor: '#60A5FA',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Helix Overdrive',
        values: {
          twist: 1.6,
          ringDensity: 16,
          speed: 2.2,
          tunnelColor: '#1D4ED8',
          accentColor: '#93C5FD',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Reverse Transit',
        values: {
          twist: -0.6,
          ringDensity: 6,
          speed: 0.6,
          tunnelColor: '#334155',
          accentColor: '#ECEEF2',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'twist', label: 'Helical Twist', type: 'range', min: -2.0, max: 2.0, step: 0.2 },
      { key: 'ringDensity', label: 'Ring Density', type: 'range', min: 4, max: 20, step: 2 },
      { key: 'speed', label: 'Transit Speed', type: 'range', min: 0.2, max: 3.0, step: 0.2, unit: 'x' },
      { key: 'interactive', label: 'Pointer Steering', type: 'boolean' },
      { key: 'tunnelColor', label: 'Conduit Wall', type: 'color' },
      { key: 'accentColor', label: 'Filament Glow', type: 'color' },
      { key: 'backgroundColor', label: 'Void Core', type: 'color' },
    ],
    propDocs: [
      { name: 'twist', type: 'number', defaultValue: '0.8', description: 'Helical angular rotation rate along tunnel depth (-2.0 to 2.0).' },
      { name: 'ringDensity', type: 'number', defaultValue: '10', description: 'Frequency of luminous structural ring ribs along the tunnel axis (4 to 20).' },
      { name: 'speed', type: 'number', defaultValue: '1.0', description: 'Forward tunnel traversal speed multiplier.' },
      { name: 'tunnelColor', type: 'string', defaultValue: "'#2563EB'", description: 'Primary structural ring and conduit wall color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#60A5FA'", description: 'Twisting energy filament and vanishing core highlight color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Deep void center and outer vignette color.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Bends the distant tunnel vanishing axis smoothly toward the pointer.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: WarpTunnelSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <WarpTunnel
          twist={Number(props.twist ?? 0.8)}
          ringDensity={Number(props.ringDensity ?? 10)}
          speed={Number(props.speed ?? 1.0)}
          tunnelColor={String(props.tunnelColor ?? '#2563EB')}
          accentColor={String(props.accentColor ?? '#60A5FA')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <WarpTunnel\n    twist={${Number(props.twist ?? 0.8)}}\n    ringDensity={${Number(props.ringDensity ?? 10)}}\n    speed={${Number(props.speed ?? 1.0)}}\n    tunnelColor="${String(props.tunnelColor ?? '#2563EB')}"\n    accentColor="${String(props.accentColor ?? '#60A5FA')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'chroma-grid',
    name: 'ChromaGrid',
    category: 'backgrounds',
    family: 'Dots & Pixels',
    engine: 'webgl',
    isNew: true,
    summary:
      'WebGL1 precision coordinate laser grid with subtle RGB chromatic dispersion, intersection fiducial nodes, radial pointer lens flare, and Canvas 2D fallback.',
    tags: ['webgl', 'glsl', 'grid', 'chromatic', 'dispersion', 'laser'],
    supportsReplay: false,
    defaults: {
      cellCount: 12,
      lineWidth: 0.05,
      dispersion: 0.7,
      speed: 0.8,
      gridColor: '#3B82F6',
      accentColor: '#93C5FD',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Optical Coordinate',
        values: {
          cellCount: 12,
          lineWidth: 0.05,
          dispersion: 0.7,
          speed: 0.8,
          gridColor: '#3B82F6',
          accentColor: '#93C5FD',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Prism Telemetry',
        values: {
          cellCount: 18,
          lineWidth: 0.08,
          dispersion: 1.2,
          speed: 1.4,
          gridColor: '#2563EB',
          accentColor: '#ECEEF2',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Fine CAD Mesh',
        values: {
          cellCount: 8,
          lineWidth: 0.03,
          dispersion: 0.3,
          speed: 0.4,
          gridColor: '#475569',
          accentColor: '#60A5FA',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'cellCount', label: 'Grid Cells', type: 'range', min: 6, max: 24, step: 2 },
      { key: 'lineWidth', label: 'Laser Width', type: 'range', min: 0.02, max: 0.14, step: 0.01 },
      { key: 'dispersion', label: 'RGB Dispersion', type: 'range', min: 0.0, max: 1.5, step: 0.1 },
      { key: 'speed', label: 'Scan Speed', type: 'range', min: 0.1, max: 2.0, step: 0.1, unit: 'x' },
      { key: 'interactive', label: 'Pointer Lens Flare', type: 'boolean' },
      { key: 'gridColor', label: 'Grid Line Color', type: 'color' },
      { key: 'accentColor', label: 'Node & Flare', type: 'color' },
      { key: 'backgroundColor', label: 'Substrate Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'cellCount', type: 'number', defaultValue: '12', description: 'Number of coordinate cells across the vertical axis (6 to 24).' },
      { name: 'lineWidth', type: 'number', defaultValue: '0.05', description: 'Normalized coordinate laser line thickness within each cell (0.02 to 0.14).' },
      { name: 'dispersion', type: 'number', defaultValue: '0.7', description: 'Chromatic RGB channel separation intensity around edges and pointer flare.' },
      { name: 'speed', type: 'number', defaultValue: '0.8', description: 'Telemetry scan wave and drift speed multiplier.' },
      { name: 'gridColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Primary coordinate lattice color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#93C5FD'", description: 'Intersection node and radial pointer lens flare highlight color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque dark substrate background fill color.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Projects radial optical distortion and anamorphic lens flare at pointer.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: ChromaGridSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <ChromaGrid
          cellCount={Number(props.cellCount ?? 12)}
          lineWidth={Number(props.lineWidth ?? 0.05)}
          dispersion={Number(props.dispersion ?? 0.7)}
          speed={Number(props.speed ?? 0.8)}
          gridColor={String(props.gridColor ?? '#3B82F6')}
          accentColor={String(props.accentColor ?? '#93C5FD')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <ChromaGrid\n    cellCount={${Number(props.cellCount ?? 12)}}\n    lineWidth={${Number(props.lineWidth ?? 0.05)}}\n    dispersion={${Number(props.dispersion ?? 0.7)}}\n    speed={${Number(props.speed ?? 0.8)}}\n    gridColor="${String(props.gridColor ?? '#3B82F6')}"\n    accentColor="${String(props.accentColor ?? '#93C5FD')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'portal-vortex',
    name: 'PortalVortex',
    category: 'tactile',
    family: 'Orbs & Shapes',
    engine: 'webgl',
    isNew: true,
    summary:
      'WebGL1 swirling dimensional aperture portal with logarithmic spiral filaments, dark core aperture, spark rim motes, pointer pull, and Canvas 2D fallback.',
    tags: ['webgl', 'glsl', 'portal', 'vortex', 'spiral', '3d'],
    supportsReplay: false,
    defaults: {
      vortexRadius: 0.3,
      swirlSpeed: 1.0,
      spiralArms: 4,
      ringColor: '#3B82F6',
      accentColor: '#93C5FD',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Dimensional Gate',
        values: {
          vortexRadius: 0.3,
          swirlSpeed: 1.0,
          spiralArms: 4,
          ringColor: '#3B82F6',
          accentColor: '#93C5FD',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Hyperion Aperture',
        values: {
          vortexRadius: 0.4,
          swirlSpeed: 1.8,
          spiralArms: 6,
          ringColor: '#2563EB',
          accentColor: '#ECEEF2',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Quiet Singlet',
        values: {
          vortexRadius: 0.2,
          swirlSpeed: 0.4,
          spiralArms: 3,
          ringColor: '#475569',
          accentColor: '#60A5FA',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'vortexRadius', label: 'Aperture Radius', type: 'range', min: 0.15, max: 0.45, step: 0.05 },
      { key: 'swirlSpeed', label: 'Swirl Speed', type: 'range', min: 0.2, max: 2.4, step: 0.2, unit: 'x' },
      { key: 'spiralArms', label: 'Spiral Arms', type: 'range', min: 2, max: 8, step: 1 },
      { key: 'interactive', label: 'Pointer Pull', type: 'boolean' },
      { key: 'ringColor', label: 'Plasma Ring', type: 'color' },
      { key: 'accentColor', label: 'Spark Rim', type: 'color' },
      { key: 'backgroundColor', label: 'Void Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'vortexRadius', type: 'number', defaultValue: '0.3', description: 'Normalized radius of the dark dimensional aperture core (0.15 to 0.45).' },
      { name: 'swirlSpeed', type: 'number', defaultValue: '1.0', description: 'Angular spiral velocity and rim spark speed multiplier.' },
      { name: 'spiralArms', type: 'number', defaultValue: '4', description: 'Number of symmetric logarithmic plasma spiral arms (2 to 8).' },
      { name: 'ringColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Primary vortex plasma filament color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#93C5FD'", description: 'Incandescent spark rim and orbiting mote accent color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Deep stage backdrop fill color.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Applies gravitational pointer pull to the portal center and filaments.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: PortalVortexSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
          <PortalVortex
            vortexRadius={Number(props.vortexRadius ?? 0.3)}
            swirlSpeed={Number(props.swirlSpeed ?? 1.0)}
            spiralArms={Number(props.spiralArms ?? 4)}
            ringColor={String(props.ringColor ?? '#3B82F6')}
            accentColor={String(props.accentColor ?? '#93C5FD')}
            backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
            interactive={Boolean(props.interactive ?? true)}
          />
        </div>
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <PortalVortex\n    vortexRadius={${Number(props.vortexRadius ?? 0.3)}}\n    swirlSpeed={${Number(props.swirlSpeed ?? 1.0)}}\n    spiralArms={${Number(props.spiralArms ?? 4)}}\n    ringColor="${String(props.ringColor ?? '#3B82F6')}"\n    accentColor="${String(props.accentColor ?? '#93C5FD')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'fog-sphere',
    name: 'FogSphere',
    category: 'tactile',
    family: 'Orbs & Shapes',
    engine: 'webgl',
    isNew: true,
    summary:
      'WebGL1 raymarched translucent volumetric fog sphere with internal 3D FBM cloud swirls, directional self-shadowing, Fresnel limb scattering, pointer lighting, and Canvas 2D fallback.',
    tags: ['webgl', 'glsl', 'raymarching', 'volumetric', 'fog', 'sphere', '3d'],
    supportsReplay: false,
    defaults: {
      sphereScale: 0.9,
      cloudDensity: 1.1,
      speed: 0.6,
      fogColor: '#60A5FA',
      accentColor: '#ECEEF2',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Ionized Mist',
        values: {
          sphereScale: 0.9,
          cloudDensity: 1.1,
          speed: 0.6,
          fogColor: '#60A5FA',
          accentColor: '#ECEEF2',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Dense Nebula Orb',
        values: {
          sphereScale: 1.2,
          cloudDensity: 1.7,
          speed: 1.2,
          fogColor: '#3B82F6',
          accentColor: '#93C5FD',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Obsidian Vapor',
        values: {
          sphereScale: 0.7,
          cloudDensity: 0.7,
          speed: 0.3,
          fogColor: '#64748B',
          accentColor: '#60A5FA',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'sphereScale', label: 'Sphere Scale', type: 'range', min: 0.5, max: 1.4, step: 0.1 },
      { key: 'cloudDensity', label: 'Cloud Density', type: 'range', min: 0.4, max: 2.0, step: 0.1 },
      { key: 'speed', label: 'Swirl Speed', type: 'range', min: 0.1, max: 2.0, step: 0.1, unit: 'x' },
      { key: 'interactive', label: 'Pointer Key Light', type: 'boolean' },
      { key: 'fogColor', label: 'Mist Volume', type: 'color' },
      { key: 'accentColor', label: 'Fresnel Scattering', type: 'color' },
      { key: 'backgroundColor', label: 'Stage Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'sphereScale', type: 'number', defaultValue: '0.9', description: 'Normalized 3D volumetric sphere radius scale (0.5 to 1.4).' },
      { name: 'cloudDensity', type: 'number', defaultValue: '1.1', description: 'Internal optical fog density and absorption factor (0.4 to 2.0).' },
      { name: 'speed', type: 'number', defaultValue: '0.6', description: 'Internal 3D FBM cloud swirl speed multiplier.' },
      { name: 'fogColor', type: 'string', defaultValue: "'#60A5FA'", description: 'Primary internal volumetric mist tint color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#ECEEF2'", description: 'Directional key-light forward scattering and Fresnel limb color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque dark stage backdrop fill color.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Steers directional volumetric key lighting toward pointer coordinates.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: FogSphereSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
          <FogSphere
            sphereScale={Number(props.sphereScale ?? 0.9)}
            cloudDensity={Number(props.cloudDensity ?? 1.1)}
            speed={Number(props.speed ?? 0.6)}
            fogColor={String(props.fogColor ?? '#60A5FA')}
            accentColor={String(props.accentColor ?? '#ECEEF2')}
            backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
            interactive={Boolean(props.interactive ?? true)}
          />
        </div>
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <FogSphere\n    sphereScale={${Number(props.sphereScale ?? 0.9)}}\n    cloudDensity={${Number(props.cloudDensity ?? 1.1)}}\n    speed={${Number(props.speed ?? 0.6)}}\n    fogColor="${String(props.fogColor ?? '#60A5FA')}"\n    accentColor="${String(props.accentColor ?? '#ECEEF2')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },
];
