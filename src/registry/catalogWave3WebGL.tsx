import type { ComponentEntry } from '../types/studio';

import { StippleGradient } from '../components/kit/backgrounds/StippleGradient';
import { GrainMass } from '../components/kit/backgrounds/GrainMass';
import { SpectralTiles } from '../components/kit/backgrounds/SpectralTiles';
import { BlackHole } from '../components/kit/tactile/BlackHole';
import { LightspeedField } from '../components/kit/backgrounds/LightspeedField';
import { GlassCoins } from '../components/kit/backgrounds/GlassCoins';

import StippleGradientSource from '../components/kit/backgrounds/StippleGradient.tsx?raw';
import GrainMassSource from '../components/kit/backgrounds/GrainMass.tsx?raw';
import SpectralTilesSource from '../components/kit/backgrounds/SpectralTiles.tsx?raw';
import BlackHoleSource from '../components/kit/tactile/BlackHole.tsx?raw';
import LightspeedFieldSource from '../components/kit/backgrounds/LightspeedField.tsx?raw';
import GlassCoinsSource from '../components/kit/backgrounds/GlassCoins.tsx?raw';

export const WAVE3_WEBGL_CATALOG: ComponentEntry[] = [
  {
    id: 'stipple-gradient',
    name: 'StippleGradient',
    category: 'backgrounds',
    family: 'Dots & Pixels',
    engine: 'webgl',
    isNew: true,
    summary:
      'WebGL1 ordered Bayer 4x4 stipple dithering gradient mesh shifting organically across tonal bands with pointer warmth bloom and Canvas 2D fallback.',
    tags: ['webgl', 'glsl', 'bayer', 'dither', 'stipple', 'gradient'],
    supportsReplay: false,
    defaults: {
      pixelScale: 4,
      speed: 0.7,
      contrast: 1.2,
      colorA: '#1E40AF',
      colorB: '#60A5FA',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Cobalt Halftone',
        values: {
          pixelScale: 4,
          speed: 0.7,
          contrast: 1.2,
          colorA: '#1E40AF',
          colorB: '#60A5FA',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Monolith Print',
        values: {
          pixelScale: 3,
          speed: 0.3,
          contrast: 0.9,
          colorA: '#2A2F40',
          colorB: '#ECEEF2',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Coarse Signal Matrix',
        values: {
          pixelScale: 7,
          speed: 1.4,
          contrast: 1.7,
          colorA: '#1D4ED8',
          colorB: '#93C5FD',
          backgroundColor: '#07090E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'pixelScale', label: 'Stipple Scale', type: 'range', min: 2, max: 12, step: 1, unit: 'px' },
      { key: 'speed', label: 'Drift Speed', type: 'range', min: 0.1, max: 2.0, step: 0.1, unit: 'x' },
      { key: 'contrast', label: 'Band Contrast', type: 'range', min: 0.6, max: 2.0, step: 0.1 },
      { key: 'interactive', label: 'Pointer Warmth', type: 'boolean' },
      { key: 'colorA', label: 'Midtone Color A', type: 'color' },
      { key: 'colorB', label: 'Highlight Color B', type: 'color' },
      { key: 'backgroundColor', label: 'Substrate Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'pixelScale', type: 'number', defaultValue: '4', description: 'Ordered Bayer 4x4 stipple cell size in CSS pixels (2 to 12).' },
      { name: 'speed', type: 'number', defaultValue: '0.7', description: 'Organic gradient flow speed multiplier.' },
      { name: 'contrast', type: 'number', defaultValue: '1.2', description: 'Tonal contrast curve across quantized dither stops.' },
      { name: 'colorA', type: 'string', defaultValue: "'#1E40AF'", description: 'Primary mid-tone stipple band color.' },
      { name: 'colorB', type: 'string', defaultValue: "'#60A5FA'", description: 'Brightest crest stipple band color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque dark substrate color for lowest tonal stops.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Applies pointer warmth bloom and local contour distortion.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: StippleGradientSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <StippleGradient
          pixelScale={Number(props.pixelScale ?? 4)}
          speed={Number(props.speed ?? 0.7)}
          contrast={Number(props.contrast ?? 1.2)}
          colorA={String(props.colorA ?? '#1E40AF')}
          colorB={String(props.colorB ?? '#60A5FA')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <StippleGradient\n    pixelScale={${Number(props.pixelScale ?? 4)}}\n    speed={${Number(props.speed ?? 0.7)}}\n    contrast={${Number(props.contrast ?? 1.2)}}\n    colorA="${String(props.colorA ?? '#1E40AF')}"\n    colorB="${String(props.colorB ?? '#60A5FA')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'grain-mass',
    name: 'GrainMass',
    category: 'backgrounds',
    family: 'Gradients & Fluids',
    engine: 'webgl',
    isNew: true,
    summary:
      'WebGL1 volumetric film-grain plasma mass and self-shadowed monochrome smoke cloud warping smoothly around pointer gravity with Canvas 2D fallback.',
    tags: ['webgl', 'glsl', 'grain', 'smoke', 'plasma', 'volumetric'],
    supportsReplay: false,
    defaults: {
      density: 1.0,
      speed: 0.6,
      grainAmount: 0.08,
      turbulence: 1.3,
      massColor: '#9499A6',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Silver Halide Plume',
        values: {
          density: 1.0,
          speed: 0.6,
          grainAmount: 0.08,
          turbulence: 1.3,
          massColor: '#9499A6',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Dense Nebula Core',
        values: {
          density: 1.4,
          speed: 1.1,
          grainAmount: 0.13,
          turbulence: 1.9,
          massColor: '#B8C0D0',
          accentColor: '#60A5FA',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Subtle Graphite Haze',
        values: {
          density: 0.7,
          speed: 0.3,
          grainAmount: 0.04,
          turbulence: 0.8,
          massColor: '#636875',
          accentColor: '#9499A6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'density', label: 'Cloud Density', type: 'range', min: 0.4, max: 1.8, step: 0.1 },
      { key: 'speed', label: 'Drift Speed', type: 'range', min: 0.1, max: 2.0, step: 0.1, unit: 'x' },
      { key: 'grainAmount', label: 'Film Grain', type: 'range', min: 0.0, max: 0.2, step: 0.01 },
      { key: 'turbulence', label: 'Turbulence', type: 'range', min: 0.3, max: 2.5, step: 0.1 },
      { key: 'interactive', label: 'Pointer Gravity', type: 'boolean' },
      { key: 'massColor', label: 'Smoke Mass', type: 'color' },
      { key: 'accentColor', label: 'Gravity Rim', type: 'color' },
      { key: 'backgroundColor', label: 'Void Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'density', type: 'number', defaultValue: '1.0', description: 'Volumetric mass fill opacity and expanse (0.4 to 1.8).' },
      { name: 'speed', type: 'number', defaultValue: '0.6', description: 'Smoke evolution and grain flicker speed multiplier.' },
      { name: 'grainAmount', type: 'number', defaultValue: '0.08', description: 'Temporal analog film grain amplitude (0.0 to 0.2).' },
      { name: 'turbulence', type: 'number', defaultValue: '1.3', description: 'Domain-warped FBM curl folding intensity.' },
      { name: 'massColor', type: 'string', defaultValue: "'#9499A6'", description: 'Primary monochrome smoke volume tint.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Ionized rim and gravitational core highlight color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque dark void substrate fill.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Applies pointer gravitational pinching and orbital swirl.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: GrainMassSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <GrainMass
          density={Number(props.density ?? 1.0)}
          speed={Number(props.speed ?? 0.6)}
          grainAmount={Number(props.grainAmount ?? 0.08)}
          turbulence={Number(props.turbulence ?? 1.3)}
          massColor={String(props.massColor ?? '#9499A6')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <GrainMass\n    density={${Number(props.density ?? 1.0)}}\n    speed={${Number(props.speed ?? 0.6)}}\n    grainAmount={${Number(props.grainAmount ?? 0.08)}}\n    turbulence={${Number(props.turbulence ?? 1.3)}}\n    massColor="${String(props.massColor ?? '#9499A6')}"\n    accentColor="${String(props.accentColor ?? '#3B82F6')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'spectral-tiles',
    name: 'SpectralTiles',
    category: 'backgrounds',
    family: 'Glass & Chrome',
    engine: 'webgl',
    isNew: true,
    summary:
      'WebGL1 beveled refractive glass tile lattice with prismatic RGB dispersion, sweeping Fresnel highlights, cursor spotlight tracking, and Canvas 2D fallback.',
    tags: ['webgl', 'glsl', 'glass', 'tiles', 'refraction', 'fresnel'],
    supportsReplay: false,
    defaults: {
      tileCount: 8,
      bevelWidth: 0.14,
      dispersion: 0.75,
      speed: 0.7,
      baseColor: '#161D2E',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Optical Prism Grid',
        values: {
          tileCount: 8,
          bevelWidth: 0.14,
          dispersion: 0.75,
          speed: 0.7,
          baseColor: '#161D2E',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Fine Architectural Matrix',
        values: {
          tileCount: 12,
          bevelWidth: 0.22,
          dispersion: 1.25,
          speed: 1.2,
          baseColor: '#121826',
          accentColor: '#60A5FA',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Smoked Chrome Blocks',
        values: {
          tileCount: 5,
          bevelWidth: 0.08,
          dispersion: 0.35,
          speed: 0.4,
          baseColor: '#1C202B',
          accentColor: '#ECEEF2',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'tileCount', label: 'Tile Rows', type: 'range', min: 4, max: 16, step: 1 },
      { key: 'bevelWidth', label: 'Bevel Width', type: 'range', min: 0.04, max: 0.3, step: 0.02 },
      { key: 'dispersion', label: 'RGB Dispersion', type: 'range', min: 0.0, max: 1.5, step: 0.05 },
      { key: 'speed', label: 'Sweep Speed', type: 'range', min: 0.1, max: 2.0, step: 0.1, unit: 'x' },
      { key: 'interactive', label: 'Pointer Optics', type: 'boolean' },
      { key: 'baseColor', label: 'Glass Tint', type: 'color' },
      { key: 'accentColor', label: 'Fresnel Accent', type: 'color' },
      { key: 'backgroundColor', label: 'Grout Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'tileCount', type: 'number', defaultValue: '8', description: 'Number of refractive glass tiles along the vertical axis (4 to 16).' },
      { name: 'bevelWidth', type: 'number', defaultValue: '0.14', description: 'Normalized chamfer bevel width on each tile edge.' },
      { name: 'dispersion', type: 'number', defaultValue: '0.75', description: 'Prismatic RGB channel separation strength across beveled facets.' },
      { name: 'speed', type: 'number', defaultValue: '0.7', description: 'Specular caustic wave sweep speed multiplier.' },
      { name: 'baseColor', type: 'string', defaultValue: "'#161D2E'", description: 'Base smoked glass tile interior color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Primary Fresnel rim and caustic highlight color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Grout seam and substrate fill color.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Tracks cursor spotlight and imparts subtle per-tile facet tilt.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: SpectralTilesSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <SpectralTiles
          tileCount={Number(props.tileCount ?? 8)}
          bevelWidth={Number(props.bevelWidth ?? 0.14)}
          dispersion={Number(props.dispersion ?? 0.75)}
          speed={Number(props.speed ?? 0.7)}
          baseColor={String(props.baseColor ?? '#161D2E')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <SpectralTiles\n    tileCount={${Number(props.tileCount ?? 8)}}\n    bevelWidth={${Number(props.bevelWidth ?? 0.14)}}\n    dispersion={${Number(props.dispersion ?? 0.75)}}\n    speed={${Number(props.speed ?? 0.7)}}\n    baseColor="${String(props.baseColor ?? '#161D2E')}"\n    accentColor="${String(props.accentColor ?? '#3B82F6')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'black-hole',
    name: 'BlackHole',
    category: 'tactile',
    family: 'Orbs & Shapes',
    engine: 'webgl',
    isNew: true,
    summary:
      'WebGL1 ray-bent gravitational lensing singularity with swirling relativistic accretion disc, Doppler beaming, lensed starfield, and Canvas 2D fallback.',
    tags: ['webgl', 'glsl', 'black-hole', 'lensing', 'accretion', '3d'],
    supportsReplay: false,
    defaults: {
      horizonRadius: 0.24,
      discIntensity: 1.1,
      spinSpeed: 0.8,
      lensing: 1.0,
      discColor: '#3B82F6',
      accentColor: '#93C5FD',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Event Horizon',
        values: {
          horizonRadius: 0.24,
          discIntensity: 1.1,
          spinSpeed: 0.8,
          lensing: 1.0,
          discColor: '#3B82F6',
          accentColor: '#93C5FD',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Quasar Overdrive',
        values: {
          horizonRadius: 0.18,
          discIntensity: 1.6,
          spinSpeed: 1.7,
          lensing: 1.6,
          discColor: '#2563EB',
          accentColor: '#ECEEF2',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Quiet Singularity',
        values: {
          horizonRadius: 0.3,
          discIntensity: 0.7,
          spinSpeed: 0.4,
          lensing: 0.5,
          discColor: '#475569',
          accentColor: '#9499A6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'horizonRadius', label: 'Horizon Radius', type: 'range', min: 0.12, max: 0.38, step: 0.02 },
      { key: 'discIntensity', label: 'Disc Luminance', type: 'range', min: 0.3, max: 2.0, step: 0.1 },
      { key: 'spinSpeed', label: 'Spin Speed', type: 'range', min: 0.1, max: 2.5, step: 0.1, unit: 'x' },
      { key: 'lensing', label: 'Gravitational Lensing', type: 'range', min: 0.2, max: 2.0, step: 0.1 },
      { key: 'interactive', label: 'Orbital Pointer Tilt', type: 'boolean' },
      { key: 'discColor', label: 'Plasma Disc Color', type: 'color' },
      { key: 'accentColor', label: 'Photon Ring Accent', type: 'color' },
      { key: 'backgroundColor', label: 'Deep Space Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'horizonRadius', type: 'number', defaultValue: '0.24', description: 'Normalized radius of the central event horizon shadow (0.12 to 0.38).' },
      { name: 'discIntensity', type: 'number', defaultValue: '1.1', description: 'Luminance multiplier for the accretion plasma and photon sphere.' },
      { name: 'spinSpeed', type: 'number', defaultValue: '0.8', description: 'Keplerian orbital plasma swirl speed multiplier.' },
      { name: 'lensing', type: 'number', defaultValue: '1.0', description: 'Spacetime ray-bending curvature around the singularity.' },
      { name: 'discColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Primary relativistic accretion plasma color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#93C5FD'", description: 'Hot photon-ring and Doppler-boosted crest accent.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Deep space void backdrop fill.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Tilts observer pitch and yaw smoothly with pointer coordinates.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: BlackHoleSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
          <BlackHole
            horizonRadius={Number(props.horizonRadius ?? 0.24)}
            discIntensity={Number(props.discIntensity ?? 1.1)}
            spinSpeed={Number(props.spinSpeed ?? 0.8)}
            lensing={Number(props.lensing ?? 1.0)}
            discColor={String(props.discColor ?? '#3B82F6')}
            accentColor={String(props.accentColor ?? '#93C5FD')}
            backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
            interactive={Boolean(props.interactive ?? true)}
          />
        </div>
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <BlackHole\n    horizonRadius={${Number(props.horizonRadius ?? 0.24)}}\n    discIntensity={${Number(props.discIntensity ?? 1.1)}}\n    spinSpeed={${Number(props.spinSpeed ?? 0.8)}}\n    lensing={${Number(props.lensing ?? 1.0)}}\n    discColor="${String(props.discColor ?? '#3B82F6')}"\n    accentColor="${String(props.accentColor ?? '#93C5FD')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'lightspeed-field',
    name: 'LightspeedField',
    category: 'backgrounds',
    family: 'Horizons & Tunnels',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D 3D warp-speed starfield tunnel with perspective velocity streaks, pointer heading steering, and pointer-down hyperdrive surge.',
    tags: ['canvas', 'stars', 'warp', 'tunnel', 'lightspeed', 'hyperspace'],
    supportsReplay: false,
    defaults: {
      starCount: 260,
      warpSpeed: 1.0,
      streakLength: 1.2,
      starColor: '#ECEEF2',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Sublight Cruise',
        values: {
          starCount: 260,
          warpSpeed: 1.0,
          streakLength: 1.2,
          starColor: '#ECEEF2',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Hyperdrive Jump',
        values: {
          starCount: 460,
          warpSpeed: 2.2,
          streakLength: 2.0,
          starColor: '#F8FAFC',
          accentColor: '#60A5FA',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Deep Void Drift',
        values: {
          starCount: 140,
          warpSpeed: 0.5,
          streakLength: 0.6,
          starColor: '#9499A6',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'starCount', label: 'Star Count', type: 'range', min: 80, max: 600, step: 20 },
      { key: 'warpSpeed', label: 'Warp Speed', type: 'range', min: 0.2, max: 3.0, step: 0.1, unit: 'x' },
      { key: 'streakLength', label: 'Streak Length', type: 'range', min: 0.3, max: 2.5, step: 0.1 },
      { key: 'interactive', label: 'Steer & Surge', type: 'boolean' },
      { key: 'starColor', label: 'Star Core', type: 'color' },
      { key: 'accentColor', label: 'Hyperspace Tail', type: 'color' },
      { key: 'backgroundColor', label: 'Space Void', type: 'color' },
    ],
    propDocs: [
      { name: 'starCount', type: 'number', defaultValue: '260', description: 'Number of active 3D stars projected through the tunnel (80 to 600).' },
      { name: 'warpSpeed', type: 'number', defaultValue: '1.0', description: 'Baseline forward travel velocity multiplier.' },
      { name: 'streakLength', type: 'number', defaultValue: '1.2', description: 'Perspective velocity streak trail length multiplier.' },
      { name: 'starColor', type: 'string', defaultValue: "'#ECEEF2'", description: 'Leading photon star head color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Blue-shifted streak tail and core tunnel glow color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque deep-space backdrop fill color.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Enables pointer heading steering and hold-to-surge hyperdrive boost.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: LightspeedFieldSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <LightspeedField
          starCount={Number(props.starCount ?? 260)}
          warpSpeed={Number(props.warpSpeed ?? 1.0)}
          streakLength={Number(props.streakLength ?? 1.2)}
          starColor={String(props.starColor ?? '#ECEEF2')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <LightspeedField\n    starCount={${Number(props.starCount ?? 260)}}\n    warpSpeed={${Number(props.warpSpeed ?? 1.0)}}\n    streakLength={${Number(props.streakLength ?? 1.2)}}\n    starColor="${String(props.starColor ?? '#ECEEF2')}"\n    accentColor="${String(props.accentColor ?? '#3B82F6')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'glass-coins',
    name: 'GlassCoins',
    category: 'backgrounds',
    family: 'Glass & Chrome',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D floating 3D translucent frosted glass discs tumbling slowly with beveled cylinder thickness, metallic specular rim glints, and pointer repulsion.',
    tags: ['canvas', 'glass', '3d', 'coins', 'specular', 'translucent'],
    supportsReplay: false,
    defaults: {
      coinCount: 14,
      coinSize: 48,
      driftSpeed: 0.7,
      rimColor: '#ECEEF2',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Optical Discs',
        values: {
          coinCount: 14,
          coinSize: 48,
          driftSpeed: 0.7,
          rimColor: '#ECEEF2',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Dense Prism Drift',
        values: {
          coinCount: 24,
          coinSize: 36,
          driftSpeed: 1.3,
          rimColor: '#F8FAFC',
          accentColor: '#60A5FA',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Large Monolith Lenses',
        values: {
          coinCount: 8,
          coinSize: 68,
          driftSpeed: 0.4,
          rimColor: '#CBD5E1',
          accentColor: '#9499A6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'coinCount', label: 'Disc Count', type: 'range', min: 4, max: 32, step: 2 },
      { key: 'coinSize', label: 'Disc Diameter', type: 'range', min: 24, max: 88, step: 4, unit: 'px' },
      { key: 'driftSpeed', label: 'Tumble Speed', type: 'range', min: 0.1, max: 2.0, step: 0.1, unit: 'x' },
      { key: 'interactive', label: 'Pointer Repulsion', type: 'boolean' },
      { key: 'rimColor', label: 'Specular Rim', type: 'color' },
      { key: 'accentColor', label: 'Caustic Accent', type: 'color' },
      { key: 'backgroundColor', label: 'Substrate Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'coinCount', type: 'number', defaultValue: '14', description: 'Number of depth-sorted 3D frosted glass discs (4 to 32).' },
      { name: 'coinSize', type: 'number', defaultValue: '48', description: 'Nominal disc diameter in CSS pixels before depth perspective scaling.' },
      { name: 'driftSpeed', type: 'number', defaultValue: '0.7', description: 'Ambient drift and 3D tumble angular velocity multiplier.' },
      { name: 'rimColor', type: 'string', defaultValue: "'#ECEEF2'", description: 'Metallic specular rim highlight and glint flare color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Translucent optical refraction and backdrop bloom tint.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque dark substrate background fill.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Applies soft radial pointer repulsion and specular glint tracking.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: GlassCoinsSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <GlassCoins
          coinCount={Number(props.coinCount ?? 14)}
          coinSize={Number(props.coinSize ?? 48)}
          driftSpeed={Number(props.driftSpeed ?? 0.7)}
          rimColor={String(props.rimColor ?? '#ECEEF2')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <GlassCoins\n    coinCount={${Number(props.coinCount ?? 14)}}\n    coinSize={${Number(props.coinSize ?? 48)}}\n    driftSpeed={${Number(props.driftSpeed ?? 0.7)}}\n    rimColor="${String(props.rimColor ?? '#ECEEF2')}"\n    accentColor="${String(props.accentColor ?? '#3B82F6')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },
];
