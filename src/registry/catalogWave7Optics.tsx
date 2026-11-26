import type { ComponentEntry } from '../types/studio';

import { PrismDispersionLab } from '../components/kit/optics/PrismDispersionLab';
import { RaymarchSdfSculptor } from '../components/kit/optics/RaymarchSdfSculptor';
import {
  LaserMirrorBench,
  type LaserBenchPreset,
} from '../components/kit/optics/LaserMirrorBench';
import { ChromaticLensCard } from '../components/kit/optics/ChromaticLensCard';
import {
  MoireInterferenceStudio,
  type MoirePatternMode,
} from '../components/kit/optics/MoireInterferenceStudio';
import { KaleidoscopeMirror } from '../components/kit/optics/KaleidoscopeMirror';
import {
  ReactionDiffusionPad,
  type ReactionDiffusionPreset,
} from '../components/kit/optics/ReactionDiffusionPad';
import {
  HolographicFoilBadge,
  type FoilPalette,
} from '../components/kit/optics/HolographicFoilBadge';

import PrismDispersionLabSource from '../components/kit/optics/PrismDispersionLab.tsx?raw';
import RaymarchSdfSculptorSource from '../components/kit/optics/RaymarchSdfSculptor.tsx?raw';
import LaserMirrorBenchSource from '../components/kit/optics/LaserMirrorBench.tsx?raw';
import ChromaticLensCardSource from '../components/kit/optics/ChromaticLensCard.tsx?raw';
import MoireInterferenceStudioSource from '../components/kit/optics/MoireInterferenceStudio.tsx?raw';
import KaleidoscopeMirrorSource from '../components/kit/optics/KaleidoscopeMirror.tsx?raw';
import ReactionDiffusionPadSource from '../components/kit/optics/ReactionDiffusionPad.tsx?raw';
import HolographicFoilBadgeSource from '../components/kit/optics/HolographicFoilBadge.tsx?raw';

function escapeAttr(val: string): string {
  return val.replace(/"/g, '\\"');
}

export const WAVE7_OPTICS_CATALOG: ComponentEntry[] = [
  {
    id: 'prism-dispersion-lab',
    name: 'PrismDispersionLab',
    category: 'optics',
    family: 'Refraction & Raytracing',
    engine: 'canvas',
    isNew: true,
    summary:
      'Interactive Canvas 2D Snell-law glass prism raytracer fanning 400-700nm spectral wavelengths with Cauchy dispersion, internal total reflection bounces, surface normals, and pointer drag aiming.',
    tags: ['prism', 'snell', 'refraction', 'dispersion', 'raytracer', 'optics'],
    supportsReplay: true,
    defaults: {
      ior: 1.52,
      dispersion: 0.18,
      beamAngleDeg: -12,
      showNormals: true,
      rayCount: 11,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Crown Glass (BK7)',
        values: {
          ior: 1.52,
          dispersion: 0.18,
          beamAngleDeg: -12,
          showNormals: true,
          rayCount: 11,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Flint Wide Spectrum',
        values: {
          ior: 1.84,
          dispersion: 0.36,
          beamAngleDeg: -4,
          showNormals: true,
          rayCount: 17,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Cryolite Narrow Beam',
        values: {
          ior: 1.34,
          dispersion: 0.08,
          beamAngleDeg: 12,
          showNormals: false,
          rayCount: 7,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'ior',
        label: 'Refractive Index (IOR)',
        type: 'range',
        min: 1.2,
        max: 2.4,
        step: 0.02,
      },
      {
        key: 'dispersion',
        label: 'Cauchy Dispersion',
        type: 'range',
        min: 0.04,
        max: 0.4,
        step: 0.02,
      },
      {
        key: 'beamAngleDeg',
        label: 'Beam Pitch',
        type: 'range',
        min: -30,
        max: 30,
        step: 2,
        unit: 'deg',
      },
      {
        key: 'rayCount',
        label: 'Spectral Rays',
        type: 'range',
        min: 5,
        max: 19,
        step: 2,
      },
      { key: 'showNormals', label: 'Surface Normals', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'ior',
        type: 'number',
        defaultValue: '1.52',
        description: 'Base refractive index of the equilateral optical prism.',
      },
      {
        name: 'dispersion',
        type: 'number',
        defaultValue: '0.18',
        description: 'Cauchy chromatic dispersion spread across 400nm to 700nm rays.',
      },
      {
        name: 'beamAngleDeg',
        type: 'number',
        defaultValue: '-12',
        description: 'Incident collimated white beam angle in degrees.',
      },
      {
        name: 'showNormals',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Toggles dashed surface normal guides at entry and exit boundaries.',
      },
      {
        name: 'rayCount',
        type: 'number',
        defaultValue: '11',
        description: 'Number of discrete wavelength rays sampled across the visible spectrum.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent color for emitter bezel and active toggle controls.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset prism rotation and emitter aim.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: PrismDispersionLabSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <PrismDispersionLab
          ior={Number(props.ior ?? 1.52)}
          dispersion={Number(props.dispersion ?? 0.18)}
          beamAngleDeg={Number(props.beamAngleDeg ?? -12)}
          showNormals={Boolean(props.showNormals ?? true)}
          rayCount={Number(props.rayCount ?? 11)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Drag prism to rotate · Drag left emitter to aim beam incidence
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<PrismDispersionLab\n  ior={${Number(props.ior ?? 1.52)}}\n  dispersion={${Number(props.dispersion ?? 0.18)}}\n  beamAngleDeg={${Number(props.beamAngleDeg ?? -12)}}\n  showNormals={${Boolean(props.showNormals ?? true)}}\n  rayCount={${Number(props.rayCount ?? 11)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'raymarch-sdf-sculptor',
    name: 'RaymarchSdfSculptor',
    category: 'optics',
    family: 'Real-Time Shaders',
    engine: 'webgl',
    isNew: true,
    summary:
      'Real-time WebGL1 fragment raymarcher via setupShaderCanvas with deterministic Canvas 2D fallback blending a torus, rounded cube, and orbital metaballs using polynomial smooth-min (smin) and Fresnel rim lighting.',
    tags: ['webgl', 'glsl', 'raymarch', 'sdf', 'smin', 'metaballs'],
    supportsReplay: true,
    defaults: {
      smoothness: 0.45,
      speed: 0.8,
      fresnelPower: 2.6,
      primitiveScale: 1.0,
      coreColor: '#162244',
      accentColor: '#3B82F6',
      interactive: true,
    },
    presets: [
      {
        label: 'Liquid Cobalt Blend',
        values: {
          smoothness: 0.45,
          speed: 0.8,
          fresnelPower: 2.6,
          primitiveScale: 1.0,
          coreColor: '#162244',
          accentColor: '#3B82F6',
          interactive: true,
        },
      },
      {
        label: 'Crisp Boolean Glass',
        values: {
          smoothness: 0.15,
          speed: 1.4,
          fresnelPower: 1.6,
          primitiveScale: 1.1,
          coreColor: '#1E293B',
          accentColor: '#60A5FA',
          interactive: true,
        },
      },
      {
        label: 'Viscous Mercury',
        values: {
          smoothness: 0.75,
          speed: 0.4,
          fresnelPower: 4.0,
          primitiveScale: 0.9,
          coreColor: '#0F172A',
          accentColor: '#2DD4BF',
          interactive: true,
        },
      },
    ],
    controls: [
      {
        key: 'smoothness',
        label: 'smin Blend (k)',
        type: 'range',
        min: 0.05,
        max: 0.85,
        step: 0.05,
      },
      {
        key: 'speed',
        label: 'Orbit Speed',
        type: 'range',
        min: 0.0,
        max: 2.0,
        step: 0.1,
        unit: 'x',
      },
      {
        key: 'fresnelPower',
        label: 'Fresnel Rim',
        type: 'range',
        min: 1.0,
        max: 5.0,
        step: 0.2,
      },
      {
        key: 'primitiveScale',
        label: 'Sculpture Scale',
        type: 'range',
        min: 0.6,
        max: 1.4,
        step: 0.1,
        unit: 'x',
      },
      { key: 'interactive', label: 'Pointer Orbit', type: 'boolean' },
      { key: 'coreColor', label: 'Core Shade', type: 'color' },
      { key: 'accentColor', label: 'Fresnel Accent', type: 'color' },
    ],
    propDocs: [
      {
        name: 'smoothness',
        type: 'number',
        defaultValue: '0.45',
        description: 'Polynomial smooth-minimum (smin) blending radius across SDF primitives.',
      },
      {
        name: 'speed',
        type: 'number',
        defaultValue: '0.8',
        description: 'Orbital animation rate for metaballs, cube, and torus.',
      },
      {
        name: 'fresnelPower',
        type: 'number',
        defaultValue: '2.6',
        description: 'Grazing-angle Fresnel rim falloff exponent.',
      },
      {
        name: 'primitiveScale',
        type: 'number',
        defaultValue: '1.0',
        description: 'Uniform scale multiplier for the raymarched SDF assembly.',
      },
      {
        name: 'coreColor',
        type: 'string',
        defaultValue: "'#162244'",
        description: 'Base interior diffuse shading color.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Fresnel edge glow and specular rim tint.',
      },
      {
        name: 'interactive',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Enables drag-to-orbit camera rotation and subtle hover parallax.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset camera orbit yaw and pitch.',
      },
    ],
    sourceCode: RaymarchSdfSculptorSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <RaymarchSdfSculptor
          smoothness={Number(props.smoothness ?? 0.45)}
          speed={Number(props.speed ?? 0.8)}
          fresnelPower={Number(props.fresnelPower ?? 2.6)}
          primitiveScale={Number(props.primitiveScale ?? 1.0)}
          coreColor={String(props.coreColor ?? '#162244')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          interactive={Boolean(props.interactive ?? true)}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Drag canvas to orbit 3D camera · Tune smin blend k in Inspector
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<RaymarchSdfSculptor\n  smoothness={${Number(props.smoothness ?? 0.45)}}\n  speed={${Number(props.speed ?? 0.8)}}\n  fresnelPower={${Number(props.fresnelPower ?? 2.6)}}\n  primitiveScale={${Number(props.primitiveScale ?? 1.0)}}\n  coreColor="${String(props.coreColor ?? '#162244')}"\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  interactive={${Boolean(props.interactive ?? true)}}\n/>`,
  },

  {
    id: 'laser-mirror-bench',
    name: 'LaserMirrorBench',
    category: 'optics',
    family: 'Optical Bench & Routing',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive SVG optical bench featuring rotatable dielectric mirrors and a 50/50 beam splitter steering coherent laser paths toward target photodetector apertures with real-time lock & power telemetry.',
    tags: ['laser', 'mirror', 'beam-splitter', 'svg', 'raytrace', 'detector'],
    supportsReplay: true,
    defaults: {
      preset: 'dual-bounce',
      beamColor: '#3B82F6',
      showAngles: true,
      showGrid: true,
    },
    presets: [
      {
        label: 'Dual Detector Fold',
        values: {
          preset: 'dual-bounce',
          beamColor: '#3B82F6',
          showAngles: true,
          showGrid: true,
        },
      },
      {
        label: '50/50 Splitter Fork',
        values: {
          preset: 'splitter-fork',
          beamColor: '#22C55E',
          showAngles: true,
          showGrid: true,
        },
      },
      {
        label: 'Periscope Fold',
        values: {
          preset: 'periscope',
          beamColor: '#60A5FA',
          showAngles: false,
          showGrid: true,
        },
      },
    ],
    controls: [
      {
        key: 'preset',
        label: 'Bench Layout',
        type: 'select',
        options: [
          { label: 'Dual Bounce', value: 'dual-bounce' },
          { label: 'Splitter Fork', value: 'splitter-fork' },
          { label: 'Periscope', value: 'periscope' },
        ],
      },
      { key: 'showAngles', label: 'Incidence Normals', type: 'boolean' },
      { key: 'showGrid', label: 'M6 Optical Breadboard', type: 'boolean' },
      { key: 'beamColor', label: 'Laser Wavelength', type: 'color' },
    ],
    propDocs: [
      {
        name: 'preset',
        type: "'dual-bounce' | 'splitter-fork' | 'periscope'",
        defaultValue: "'dual-bounce'",
        description: 'Initial bench arrangement of mirrors, 50/50 splitter, and detectors.',
      },
      {
        name: 'beamColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary spectral emission color for laser beams and active rings.',
      },
      {
        name: 'showAngles',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays dashed surface normals and incidence angle readouts.',
      },
      {
        name: 'showGrid',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders machined M6 tapped optical breadboard mounting dots.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to re-align optical components to preset calibration.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: LaserMirrorBenchSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <LaserMirrorBench
          preset={(props.preset as LaserBenchPreset) ?? 'dual-bounce'}
          beamColor={String(props.beamColor ?? '#3B82F6')}
          showAngles={Boolean(props.showAngles ?? true)}
          showGrid={Boolean(props.showGrid ?? true)}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Drag mirror rings to steer beams · Use -/+ step buttons for 1-degree fine trim
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<LaserMirrorBench\n  preset="${String(props.preset ?? 'dual-bounce')}"\n  beamColor="${String(props.beamColor ?? '#3B82F6')}"\n  showAngles={${Boolean(props.showAngles ?? true)}}\n  showGrid={${Boolean(props.showGrid ?? true)}}\n/>`,
  },

  {
    id: 'chromatic-lens-card',
    name: 'ChromaticLensCard',
    category: 'optics',
    family: 'Real-Time Shaders',
    engine: 'webgl',
    isNew: true,
    summary:
      'WebGL1 shader via setupShaderCanvas with Canvas 2D fallback creating an interactive cursor-tracked convex magnifying lens with radial barrel distortion and RGB chromatic aberration over a precision blueprint grid.',
    tags: ['webgl', 'lens', 'chromatic-aberration', 'barrel-distortion', 'shader'],
    supportsReplay: false,
    defaults: {
      lensRadius: 0.26,
      magnification: 1.6,
      aberration: 0.65,
      gridDensity: 16,
      accentColor: '#3B82F6',
      interactive: true,
    },
    presets: [
      {
        label: 'Optical Loupe 1.6x',
        values: {
          lensRadius: 0.26,
          magnification: 1.6,
          aberration: 0.65,
          gridDensity: 16,
          accentColor: '#3B82F6',
          interactive: true,
        },
      },
      {
        label: 'High-Dispersion Fisheye',
        values: {
          lensRadius: 0.34,
          magnification: 2.2,
          aberration: 1.25,
          gridDensity: 24,
          accentColor: '#60A5FA',
          interactive: true,
        },
      },
      {
        label: 'Achromatic Precision',
        values: {
          lensRadius: 0.2,
          magnification: 1.3,
          aberration: 0.2,
          gridDensity: 12,
          accentColor: '#22C55E',
          interactive: true,
        },
      },
    ],
    controls: [
      {
        key: 'lensRadius',
        label: 'Lens Aperture',
        type: 'range',
        min: 0.14,
        max: 0.4,
        step: 0.02,
      },
      {
        key: 'magnification',
        label: 'Magnification',
        type: 'range',
        min: 1.1,
        max: 2.5,
        step: 0.1,
        unit: 'x',
      },
      {
        key: 'aberration',
        label: 'RGB Aberration',
        type: 'range',
        min: 0.0,
        max: 1.5,
        step: 0.05,
      },
      {
        key: 'gridDensity',
        label: 'Blueprint Grid',
        type: 'range',
        min: 8,
        max: 32,
        step: 2,
      },
      { key: 'interactive', label: 'Pointer Tracking', type: 'boolean' },
      { key: 'accentColor', label: 'Blueprint Tint', type: 'color' },
    ],
    propDocs: [
      {
        name: 'lensRadius',
        type: 'number',
        defaultValue: '0.26',
        description: 'Normalized lens aperture radius relative to stage height.',
      },
      {
        name: 'magnification',
        type: 'number',
        defaultValue: '1.6',
        description: 'Center refractive magnification factor inside the glass optic.',
      },
      {
        name: 'aberration',
        type: 'number',
        defaultValue: '0.65',
        description: 'Radial RGB channel separation intensity toward the lens perimeter.',
      },
      {
        name: 'gridDensity',
        type: 'number',
        defaultValue: '16',
        description: 'Spatial frequency of the underlying schematic calibration grid.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for blueprint grid lines and caliper bezel.',
      },
      {
        name: 'interactive',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Tracks cursor coordinates with smooth damped lens motion.',
      },
    ],
    sourceCode: ChromaticLensCardSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ChromaticLensCard
          lensRadius={Number(props.lensRadius ?? 0.26)}
          magnification={Number(props.magnification ?? 1.6)}
          aberration={Number(props.aberration ?? 0.65)}
          gridDensity={Number(props.gridDensity ?? 16)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          interactive={Boolean(props.interactive ?? true)}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Move pointer over technical grid to inspect barrel refraction and RGB fringe
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ChromaticLensCard\n  lensRadius={${Number(props.lensRadius ?? 0.26)}}\n  magnification={${Number(props.magnification ?? 1.6)}}\n  aberration={${Number(props.aberration ?? 0.65)}}\n  gridDensity={${Number(props.gridDensity ?? 16)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  interactive={${Boolean(props.interactive ?? true)}}\n/>`,
  },

  {
    id: 'moire-interference-studio',
    name: 'MoireInterferenceStudio',
    category: 'optics',
    family: 'Interference & Wave Optics',
    engine: 'canvas',
    isNew: true,
    summary:
      'Canvas 2D real-time Moire optical interference pattern laboratory with Concentric Rings, Radial Spokes, Hex Lattice, and Ronchi Bars gratings, interactive layer drag translation, rotation angle, and frequency ratio controls.',
    tags: ['moire', 'interference', 'grating', 'canvas', 'waves', 'optics'],
    supportsReplay: true,
    defaults: {
      pattern: 'concentric',
      rotationDeg: 6,
      frequencyRatio: 1.06,
      lineDensity: 28,
      autoDrift: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Zone Plate Rings',
        values: {
          pattern: 'concentric',
          rotationDeg: 6,
          frequencyRatio: 1.06,
          lineDensity: 28,
          autoDrift: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Hexagonal Superlattice',
        values: {
          pattern: 'hex',
          rotationDeg: 18,
          frequencyRatio: 1.14,
          lineDensity: 32,
          autoDrift: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Ronchi Beat Bars',
        values: {
          pattern: 'bars',
          rotationDeg: -14,
          frequencyRatio: 0.94,
          lineDensity: 24,
          autoDrift: true,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'pattern',
        label: 'Grating Topology',
        type: 'select',
        options: [
          { label: 'Concentric Rings', value: 'concentric' },
          { label: 'Radial Spokes', value: 'radial' },
          { label: 'Hex Lattice', value: 'hex' },
          { label: 'Ronchi Bars', value: 'bars' },
        ],
      },
      {
        key: 'rotationDeg',
        label: 'Layer Angle',
        type: 'range',
        min: -45,
        max: 45,
        step: 1,
        unit: 'deg',
      },
      {
        key: 'frequencyRatio',
        label: 'Frequency Ratio',
        type: 'range',
        min: 0.8,
        max: 1.2,
        step: 0.02,
        unit: 'x',
      },
      {
        key: 'lineDensity',
        label: 'Grating Density',
        type: 'range',
        min: 14,
        max: 48,
        step: 2,
      },
      { key: 'autoDrift', label: 'Harmonic Drift', type: 'boolean' },
      { key: 'accentColor', label: 'Layer B Tint', type: 'color' },
    ],
    propDocs: [
      {
        name: 'pattern',
        type: "'concentric' | 'radial' | 'hex' | 'bars'",
        defaultValue: "'concentric'",
        description: 'Grating geometry shared across primary and shifted plates.',
      },
      {
        name: 'rotationDeg',
        type: 'number',
        defaultValue: '6',
        description: 'Angular rotation offset in degrees applied to Layer B.',
      },
      {
        name: 'frequencyRatio',
        type: 'number',
        defaultValue: '1.06',
        description: 'Spatial scale pitch multiplier between the two gratings.',
      },
      {
        name: 'lineDensity',
        type: 'number',
        defaultValue: '28',
        description: 'Base ruling frequency across the viewport span.',
      },
      {
        name: 'autoDrift',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Applies slow continuous harmonic phase drift when not dragging.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Chromatic accent color applied to Layer B lines and center vector.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restore initial layer alignment offset.',
      },
    ],
    sourceCode: MoireInterferenceStudioSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <MoireInterferenceStudio
          pattern={(props.pattern as MoirePatternMode) ?? 'concentric'}
          rotationDeg={Number(props.rotationDeg ?? 6)}
          frequencyRatio={Number(props.frequencyRatio ?? 1.06)}
          lineDensity={Number(props.lineDensity ?? 28)}
          autoDrift={Boolean(props.autoDrift ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Drag canvas to offset Layer B · Switch grating topology in footer or Inspector
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<MoireInterferenceStudio\n  pattern="${String(props.pattern ?? 'concentric')}"\n  rotationDeg={${Number(props.rotationDeg ?? 6)}}\n  frequencyRatio={${Number(props.frequencyRatio ?? 1.06)}}\n  lineDensity={${Number(props.lineDensity ?? 28)}}\n  autoDrift={${Boolean(props.autoDrift ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'kaleidoscope-mirror',
    name: 'KaleidoscopeMirror',
    category: 'optics',
    family: 'Symmetry & Morphogenesis',
    engine: 'canvas',
    isNew: true,
    summary:
      'Canvas 2D N-fold dihedral symmetry kaleidoscope mirror combining live interactive pointer ribbon drawing across 4 to 16 mirror planes with auto-drifting faceted crystal geometry.',
    tags: ['kaleidoscope', 'symmetry', 'dihedral', 'mirror', 'canvas', 'drawing'],
    supportsReplay: true,
    defaults: {
      symmetry: 8,
      driftSpeed: 0.6,
      ribbonWidth: 2.5,
      showMirrorAxes: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Octagonal Crystal (8)',
        values: {
          symmetry: 8,
          driftSpeed: 0.6,
          ribbonWidth: 2.5,
          showMirrorAxes: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Dodecagon Mandala (12)',
        values: {
          symmetry: 12,
          driftSpeed: 1.2,
          ribbonWidth: 2.0,
          showMirrorAxes: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Hexagonal Facets (6)',
        values: {
          symmetry: 6,
          driftSpeed: 0.2,
          ribbonWidth: 3.5,
          showMirrorAxes: false,
          accentColor: '#2DD4BF',
        },
      },
    ],
    controls: [
      {
        key: 'symmetry',
        label: 'Mirror Facets (N)',
        type: 'range',
        min: 4,
        max: 16,
        step: 2,
      },
      {
        key: 'driftSpeed',
        label: 'Drift Velocity',
        type: 'range',
        min: 0.0,
        max: 1.8,
        step: 0.2,
        unit: 'x',
      },
      {
        key: 'ribbonWidth',
        label: 'Ribbon Width',
        type: 'range',
        min: 1.0,
        max: 5.0,
        step: 0.5,
        unit: 'px',
      },
      { key: 'showMirrorAxes', label: 'Mirror Fold Axes', type: 'boolean' },
      { key: 'accentColor', label: 'Crystal Accent', type: 'color' },
    ],
    propDocs: [
      {
        name: 'symmetry',
        type: 'number',
        defaultValue: '8',
        description: 'Even dihedral mirror fold count between 4 and 16.',
      },
      {
        name: 'driftSpeed',
        type: 'number',
        defaultValue: '0.6',
        description: 'Phase angular speed of the procedural geometric crystal ribbons.',
      },
      {
        name: 'ribbonWidth',
        type: 'number',
        defaultValue: '2.5',
        description: 'Stroke width in CSS pixels for drawn and drifting curves.',
      },
      {
        name: 'showMirrorAxes',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Toggles subtle dashed dihedral reflection lines inside the chamber.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight tint for ribbons and outer bezel ring.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to clear drawn ink and reset animation phase.',
      },
    ],
    sourceCode: KaleidoscopeMirrorSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <KaleidoscopeMirror
          symmetry={Number(props.symmetry ?? 8)}
          driftSpeed={Number(props.driftSpeed ?? 0.6)}
          ribbonWidth={Number(props.ribbonWidth ?? 2.5)}
          showMirrorAxes={Boolean(props.showMirrorAxes ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Draw inside optical chamber to mirror live strokes · Clear Ink in footer
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<KaleidoscopeMirror\n  symmetry={${Number(props.symmetry ?? 8)}}\n  driftSpeed={${Number(props.driftSpeed ?? 0.6)}}\n  ribbonWidth={${Number(props.ribbonWidth ?? 2.5)}}\n  showMirrorAxes={${Boolean(props.showMirrorAxes ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'reaction-diffusion-pad',
    name: 'ReactionDiffusionPad',
    category: 'optics',
    family: 'Symmetry & Morphogenesis',
    engine: 'canvas',
    isNew: true,
    summary:
      'Real-time Canvas 2D Gray-Scott reaction-diffusion PDE pixel buffer featuring Coral, Mitosis, Fingerprint, and Maze Turing pattern presets with interactive paint-on-drag reagent seeding and Reseed/Clear controls.',
    tags: ['reaction-diffusion', 'gray-scott', 'turing', 'morphogenesis', 'canvas'],
    supportsReplay: true,
    defaults: {
      preset: 'coral',
      simSpeed: 8,
      brushRadius: 6,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Branching Coral',
        values: {
          preset: 'coral',
          simSpeed: 8,
          brushRadius: 6,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Cellular Mitosis',
        values: {
          preset: 'mitosis',
          simSpeed: 12,
          brushRadius: 8,
          accentColor: '#2DD4BF',
        },
      },
      {
        label: 'Fingerprint Maze',
        values: {
          preset: 'fingerprint',
          simSpeed: 10,
          brushRadius: 4,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'preset',
        label: 'Chemical Regime',
        type: 'select',
        options: [
          { label: 'Coral', value: 'coral' },
          { label: 'Mitosis', value: 'mitosis' },
          { label: 'Fingerprint', value: 'fingerprint' },
          { label: 'Maze', value: 'maze' },
        ],
      },
      {
        key: 'simSpeed',
        label: 'Steps / Frame',
        type: 'range',
        min: 2,
        max: 16,
        step: 2,
      },
      {
        key: 'brushRadius',
        label: 'Seed Brush',
        type: 'range',
        min: 2,
        max: 14,
        step: 2,
        unit: 'px',
      },
      { key: 'accentColor', label: 'Reagent Tint', type: 'color' },
    ],
    propDocs: [
      {
        name: 'preset',
        type: "'coral' | 'mitosis' | 'fingerprint' | 'maze'",
        defaultValue: "'coral'",
        description: 'Gray-Scott feed (f) and kill (k) parameter regime.',
      },
      {
        name: 'simSpeed',
        type: 'number',
        defaultValue: '8',
        description: 'Number of PDE integration sub-steps computed per animation frame.',
      },
      {
        name: 'brushRadius',
        type: 'number',
        defaultValue: '6',
        description: 'Radius in grid cells when painting chemical reagent V onto the substrate.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color ramp peak used to render active chemical concentration fronts.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reseed the Gray-Scott substrate.',
      },
    ],
    sourceCode: ReactionDiffusionPadSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ReactionDiffusionPad
          preset={(props.preset as ReactionDiffusionPreset) ?? 'coral'}
          simSpeed={Number(props.simSpeed ?? 8)}
          brushRadius={Number(props.brushRadius ?? 6)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Paint across the substrate to inject reagent V · Switch regimes below
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ReactionDiffusionPad\n  preset="${String(props.preset ?? 'coral')}"\n  simSpeed={${Number(props.simSpeed ?? 8)}}\n  brushRadius={${Number(props.brushRadius ?? 6)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'holographic-foil-badge',
    name: 'HolographicFoilBadge',
    category: 'optics',
    family: 'Diffraction & Foil Optics',
    engine: 'css-3d',
    isNew: true,
    summary:
      'Tactile CSS 3D security collector pass card with cursor-driven diffraction grating rainbow sheen, procedural micro-guilloche SVG engraving, specular glare, and 180-degree flip-to-back hologram stripe.',
    tags: ['hologram', 'foil', 'css-3d', 'diffraction', 'guilloche', 'card'],
    supportsReplay: false,
    defaults: {
      title: 'OPTIC // 07',
      holderName: 'KINETIKA LABS',
      serialCode: 'KTK-7049-DIFF',
      foilPalette: 'prismatic',
      tiltMaxDeg: 16,
      foilIntensity: 0.85,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Prismatic Spectrum',
        values: {
          title: 'OPTIC // 07',
          holderName: 'KINETIKA LABS',
          serialCode: 'KTK-7049-DIFF',
          foilPalette: 'prismatic',
          tiltMaxDeg: 16,
          foilIntensity: 0.85,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Cobalt Laser Foil',
        values: {
          title: 'DIFFRACT // 01',
          holderName: 'PHOTON FOUNDRY',
          serialCode: 'PHF-4102-COBT',
          foilPalette: 'cobalt',
          tiltMaxDeg: 22,
          foilIntensity: 1.0,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Emerald Security Seal',
        values: {
          title: 'CLEARANCE // A',
          holderName: 'OPTICAL METROLOGY',
          serialCode: 'OML-9920-EMRD',
          foilPalette: 'emerald',
          tiltMaxDeg: 10,
          foilIntensity: 0.55,
          accentColor: '#10B981',
        },
      },
    ],
    controls: [
      { key: 'title', label: 'Badge Header', type: 'text', placeholder: 'OPTIC // 07' },
      { key: 'holderName', label: 'Holder Imprint', type: 'text', placeholder: 'KINETIKA LABS' },
      { key: 'serialCode', label: 'Serial Code', type: 'text', placeholder: 'KTK-7049-DIFF' },
      {
        key: 'foilPalette',
        label: 'Diffraction Foil',
        type: 'select',
        options: [
          { label: 'Prismatic', value: 'prismatic' },
          { label: 'Cobalt', value: 'cobalt' },
          { label: 'Emerald', value: 'emerald' },
        ],
      },
      {
        key: 'tiltMaxDeg',
        label: '3D Tilt Range',
        type: 'range',
        min: 4,
        max: 24,
        step: 2,
        unit: 'deg',
      },
      {
        key: 'foilIntensity',
        label: 'Foil Sheen',
        type: 'range',
        min: 0.25,
        max: 1.0,
        step: 0.05,
      },
      { key: 'accentColor', label: 'Engraving Accent', type: 'color' },
    ],
    propDocs: [
      {
        name: 'title',
        type: 'string',
        defaultValue: "'OPTIC // 07'",
        description: 'Monospace header label printed at top-left of the pass.',
      },
      {
        name: 'holderName',
        type: 'string',
        defaultValue: "'KINETIKA LABS'",
        description: 'Primary imprint title displayed on the front face.',
      },
      {
        name: 'serialCode',
        type: 'string',
        defaultValue: "'KTK-7049-DIFF'",
        description: 'Engraved serial identifier duplicated across front and back checksum.',
      },
      {
        name: 'foilPalette',
        type: "'prismatic' | 'cobalt' | 'emerald'",
        defaultValue: "'prismatic'",
        description: 'Diffraction grating spectral sheen palette.',
      },
      {
        name: 'tiltMaxDeg',
        type: 'number',
        defaultValue: '16',
        description: 'Maximum CSS 3D pointer tilt angle in degrees.',
      },
      {
        name: 'foilIntensity',
        type: 'number',
        defaultValue: '0.85',
        description: 'Opacity and glare strength of the diffraction grating overlay.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent stroke color for guilloche rosette rings and emblem.',
      },
    ],
    sourceCode: HolographicFoilBadgeSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-4">
        <HolographicFoilBadge
          title={String(props.title ?? 'OPTIC // 07')}
          holderName={String(props.holderName ?? 'KINETIKA LABS')}
          serialCode={String(props.serialCode ?? 'KTK-7049-DIFF')}
          foilPalette={(props.foilPalette as FoilPalette) ?? 'prismatic'}
          tiltMaxDeg={Number(props.tiltMaxDeg ?? 16)}
          foilIntensity={Number(props.foilIntensity ?? 0.85)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Hover card for diffraction tilt · Click card to flip to security hologram stripe
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<HolographicFoilBadge\n  title="${escapeAttr(String(props.title ?? 'OPTIC // 07'))}"\n  holderName="${escapeAttr(String(props.holderName ?? 'KINETIKA LABS'))}"\n  serialCode="${escapeAttr(String(props.serialCode ?? 'KTK-7049-DIFF'))}"\n  foilPalette="${String(props.foilPalette ?? 'prismatic')}"\n  tiltMaxDeg={${Number(props.tiltMaxDeg ?? 16)}}\n  foilIntensity={${Number(props.foilIntensity ?? 0.85)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
