import type { ComponentEntry } from '../types/studio';

import {
  BoidsFlockCanvas,
  type BoidPointerMode,
} from '../components/kit/spatial/BoidsFlockCanvas';
import { GravityWellSim } from '../components/kit/spatial/GravityWellSim';
import {
  PendulumWave,
  type PendulumViewMode,
} from '../components/kit/spatial/PendulumWave';
import { VoronoiTessellation } from '../components/kit/spatial/VoronoiTessellation';
import {
  GameOfLifeGrid,
  type LifePreset,
} from '../components/kit/spatial/GameOfLifeGrid';
import {
  MagneticCompassField,
  type MagneticFieldMode,
} from '../components/kit/spatial/MagneticCompassField';
import {
  LSystemBotany,
  type LSystemSpecies,
} from '../components/kit/spatial/LSystemBotany';
import {
  IsometricVoxelPad,
  type VoxelPreset,
} from '../components/kit/spatial/IsometricVoxelPad';

import BoidsFlockCanvasSource from '../components/kit/spatial/BoidsFlockCanvas.tsx?raw';
import GravityWellSimSource from '../components/kit/spatial/GravityWellSim.tsx?raw';
import PendulumWaveSource from '../components/kit/spatial/PendulumWave.tsx?raw';
import VoronoiTessellationSource from '../components/kit/spatial/VoronoiTessellation.tsx?raw';
import GameOfLifeGridSource from '../components/kit/spatial/GameOfLifeGrid.tsx?raw';
import MagneticCompassFieldSource from '../components/kit/spatial/MagneticCompassField.tsx?raw';
import LSystemBotanySource from '../components/kit/spatial/LSystemBotany.tsx?raw';
import IsometricVoxelPadSource from '../components/kit/spatial/IsometricVoxelPad.tsx?raw';

export const WAVE6_SPATIAL_CATALOG: ComponentEntry[] = [
  {
    id: 'boids-flock-canvas',
    name: 'BoidsFlockCanvas',
    category: 'spatial',
    family: 'Swarm & Particle Physics',
    engine: 'canvas',
    isNew: true,
    summary:
      'Craig Reynolds autonomous flocking simulation rendered as directional chevrons on high-DPI canvas with pointer attract/repel steering, cohesion/alignment weights, and ribbon trail decay.',
    tags: ['boids', 'flock', 'canvas', 'steering', 'swarm'],
    supportsReplay: true,
    defaults: {
      boidCount: 56,
      cohesion: 1.0,
      alignment: 1.0,
      trailDecay: 0.3,
      pointerMode: 'attract',
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Coordinated Flock',
        values: {
          boidCount: 56,
          cohesion: 1.0,
          alignment: 1.0,
          trailDecay: 0.3,
          pointerMode: 'attract',
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Dense Murmuration',
        values: {
          boidCount: 96,
          cohesion: 1.6,
          alignment: 1.8,
          trailDecay: 0.1,
          pointerMode: 'attract',
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Dispersive Repulse',
        values: {
          boidCount: 32,
          cohesion: 0.4,
          alignment: 0.4,
          trailDecay: 0.7,
          pointerMode: 'repel',
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'boidCount',
        label: 'Flock Size',
        type: 'range',
        min: 24,
        max: 120,
        step: 8,
      },
      {
        key: 'cohesion',
        label: 'Cohesion',
        type: 'range',
        min: 0.2,
        max: 2.0,
        step: 0.2,
      },
      {
        key: 'alignment',
        label: 'Alignment',
        type: 'range',
        min: 0.2,
        max: 2.0,
        step: 0.2,
      },
      {
        key: 'trailDecay',
        label: 'Trail Decay',
        type: 'range',
        min: 0.1,
        max: 0.9,
        step: 0.1,
      },
      {
        key: 'pointerMode',
        label: 'Pointer Field',
        type: 'select',
        options: [
          { label: 'Attract', value: 'attract' },
          { label: 'Repel', value: 'repel' },
        ],
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'boidCount',
        type: 'number',
        defaultValue: '56',
        description: 'Number of directional chevron agents active inside the canvas simulation.',
      },
      {
        name: 'cohesion',
        type: 'number',
        defaultValue: '1.0',
        description: 'Steering weight drawing agents toward the center of nearby flockmates.',
      },
      {
        name: 'alignment',
        type: 'number',
        defaultValue: '1.0',
        description: 'Steering weight matching each agent velocity to surrounding headings.',
      },
      {
        name: 'trailDecay',
        type: 'number',
        defaultValue: '0.3',
        description: 'Trail attenuation rate where lower values preserve longer motion ribbons.',
      },
      {
        name: 'pointerMode',
        type: "'attract' | 'repel'",
        defaultValue: "'attract'",
        description: 'Defines whether hovering pulls boids into orbit or blasts them away.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent color applied to trail ribbons, pointer reticle, and active controls.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reseed the flock into a fresh formation.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: BoidsFlockCanvasSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <BoidsFlockCanvas
          boidCount={Number(props.boidCount ?? 56)}
          cohesion={Number(props.cohesion ?? 1.0)}
          alignment={Number(props.alignment ?? 1.0)}
          trailDecay={Number(props.trailDecay ?? 0.3)}
          pointerMode={(props.pointerMode as BoidPointerMode) ?? 'attract'}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Hover to steer flock · Click canvas for radial pulse · Toggle Attract/Repel
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<BoidsFlockCanvas\n  boidCount={${Number(props.boidCount ?? 56)}}\n  cohesion={${Number(props.cohesion ?? 1.0)}}\n  alignment={${Number(props.alignment ?? 1.0)}}\n  trailDecay={${Number(props.trailDecay ?? 0.3)}}\n  pointerMode="${String(props.pointerMode ?? 'attract')}"\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'gravity-well-sim',
    name: 'GravityWellSim',
    category: 'spatial',
    family: 'Swarm & Particle Physics',
    engine: 'physics',
    isNew: true,
    summary:
      'Sub-stepped N-body orbital gravity sandbox on canvas featuring click-and-drag velocity vector launching, live Keplerian arc prediction, equipotential contour rings, and orbital trails.',
    tags: ['gravity', 'orbit', 'n-body', 'physics', 'canvas'],
    supportsReplay: true,
    defaults: {
      gravityStrength: 1.2,
      trailLength: 60,
      showContours: true,
      showVectors: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Keplerian Well',
        values: {
          gravityStrength: 1.2,
          trailLength: 60,
          showContours: true,
          showVectors: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Mass Singularity',
        values: {
          gravityStrength: 2.0,
          trailLength: 90,
          showContours: true,
          showVectors: false,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Low-G Drift',
        values: {
          gravityStrength: 0.8,
          trailLength: 30,
          showContours: false,
          showVectors: true,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'gravityStrength',
        label: 'Gravity Strength',
        type: 'range',
        min: 0.4,
        max: 2.4,
        step: 0.2,
        unit: 'x',
      },
      {
        key: 'trailLength',
        label: 'Orbit Trail',
        type: 'range',
        min: 20,
        max: 100,
        step: 10,
        unit: 'pts',
      },
      { key: 'showContours', label: 'Contour Rings', type: 'boolean' },
      { key: 'showVectors', label: 'Velocity Vectors', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'gravityStrength',
        type: 'number',
        defaultValue: '1.2',
        description: 'Scalar gravitational constant multiplier governing central and pairwise attraction.',
      },
      {
        name: 'trailLength',
        type: 'number',
        defaultValue: '60',
        description: 'Number of orbital sample points retained in each body trajectory history.',
      },
      {
        name: 'showContours',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays equipotential concentric rings and cardinal axes around the central well.',
      },
      {
        name: 'showVectors',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders instantaneous tangent velocity vector arrows on orbiting bodies.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for the central singularity, rings, and aim vector.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restore the seeded multi-body orbital configuration.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: GravityWellSimSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <GravityWellSim
          gravityStrength={Number(props.gravityStrength ?? 1.2)}
          trailLength={Number(props.trailLength ?? 60)}
          showContours={Boolean(props.showContours ?? true)}
          showVectors={Boolean(props.showVectors ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Click anywhere for stable circular orbit · Drag to aim custom launch trajectory
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<GravityWellSim\n  gravityStrength={${Number(props.gravityStrength ?? 1.2)}}\n  trailLength={${Number(props.trailLength ?? 60)}}\n  showContours={${Boolean(props.showContours ?? true)}}\n  showVectors={${Boolean(props.showVectors ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'pendulum-wave',
    name: 'PendulumWave',
    category: 'spatial',
    family: 'Swarm & Particle Physics',
    engine: 'physics',
    isNew: true,
    summary:
      '15-pendulum harmonic phase-offset simulation transitioning through traveling waves, double helices, and phase sync across Side elevation and orthographic Top-Down projection modes.',
    tags: ['pendulum', 'harmonic', 'wave', 'physics', 'phase'],
    supportsReplay: true,
    defaults: {
      viewMode: 'side',
      baseFrequency: 0.6,
      trailOpacity: 0.6,
      autoPlay: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Harmonic Side Rig',
        values: {
          viewMode: 'side',
          baseFrequency: 0.6,
          trailOpacity: 0.6,
          autoPlay: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Top-Down Phase Plane',
        values: {
          viewMode: 'top-down',
          baseFrequency: 1.1,
          trailOpacity: 0.9,
          autoPlay: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Slow Calibration',
        values: {
          viewMode: 'side',
          baseFrequency: 0.4,
          trailOpacity: 0.2,
          autoPlay: true,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'viewMode',
        label: 'View Projection',
        type: 'select',
        options: [
          { label: 'Side View', value: 'side' },
          { label: 'Top-Down', value: 'top-down' },
        ],
      },
      {
        key: 'baseFrequency',
        label: 'Base Frequency',
        type: 'range',
        min: 0.3,
        max: 1.5,
        step: 0.1,
        unit: 'Hz',
      },
      {
        key: 'trailOpacity',
        label: 'Trail Opacity',
        type: 'range',
        min: 0.1,
        max: 0.9,
        step: 0.1,
      },
      { key: 'autoPlay', label: 'Auto Play', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'viewMode',
        type: "'side' | 'top-down'",
        defaultValue: "'side'",
        description: 'Switches between physical length gantry side view and top-down phase plane.',
      },
      {
        name: 'baseFrequency',
        type: 'number',
        defaultValue: '0.6',
        description: 'Fundamental oscillation frequency in Hz driving the 15-pendulum harmonic ratio.',
      },
      {
        name: 'trailOpacity',
        type: 'number',
        defaultValue: '0.6',
        description: 'Opacity factor for per-bob phase trails and the connecting harmonic wave spine.',
      },
      {
        name: 'autoPlay',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Starts the harmonic simulation immediately on mount.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent tint applied to bobs, phase trails, and active view toggles.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to synchronize all 15 pendulums back to t = 0.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: PendulumWaveSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <PendulumWave
          viewMode={(props.viewMode as PendulumViewMode) ?? 'side'}
          baseFrequency={Number(props.baseFrequency ?? 0.6)}
          trailOpacity={Number(props.trailOpacity ?? 0.6)}
          autoPlay={Boolean(props.autoPlay ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Toggle Side / Top-Down projection · Watch traveling waves form double-helix braids
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<PendulumWave\n  viewMode="${String(props.viewMode ?? 'side')}"\n  baseFrequency={${Number(props.baseFrequency ?? 0.6)}}\n  trailOpacity={${Number(props.trailOpacity ?? 0.6)}}\n  autoPlay={${Boolean(props.autoPlay ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'voronoi-tessellation',
    name: 'VoronoiTessellation',
    category: 'spatial',
    family: 'Computational Geometry',
    engine: 'canvas',
    isNew: true,
    summary:
      'Real-time half-plane clipped Voronoi diagram where the pointer acts as an active partitioning site, paired with wireframe edge rendering, click-to-plant sites, and Lloyd relaxation steps.',
    tags: ['voronoi', 'geometry', 'lloyd', 'tessellation', 'canvas'],
    supportsReplay: true,
    defaults: {
      seedCount: 24,
      showWireframe: true,
      showSites: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Mesh',
        values: {
          seedCount: 24,
          showWireframe: true,
          showSites: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Dense Cellular Foam',
        values: {
          seedCount: 40,
          showWireframe: true,
          showSites: false,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Minimal Facets',
        values: {
          seedCount: 16,
          showWireframe: false,
          showSites: true,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'seedCount',
        label: 'Seed Sites',
        type: 'range',
        min: 12,
        max: 48,
        step: 4,
      },
      { key: 'showWireframe', label: 'Cell Wireframe', type: 'boolean' },
      { key: 'showSites', label: 'Show Seed Nodes', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'seedCount',
        type: 'number',
        defaultValue: '24',
        description: 'Number of static Voronoi seed generators in addition to the live cursor site.',
      },
      {
        name: 'showWireframe',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Strokes crisp perpendicular bisector boundaries around every clipped cell.',
      },
      {
        name: 'showSites',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Draws generator seed dots and the focal cursor target ring.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for the live cursor cell gradient, border, and controls.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to scatter a fresh distribution of Voronoi sites.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: VoronoiTessellationSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <VoronoiTessellation
          seedCount={Number(props.seedCount ?? 24)}
          showWireframe={Boolean(props.showWireframe ?? true)}
          showSites={Boolean(props.showSites ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Cursor partitions live cell · Click to plant seed · Press Lloyd Step to regularize mesh
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<VoronoiTessellation\n  seedCount={${Number(props.seedCount ?? 24)}}\n  showWireframe={${Boolean(props.showWireframe ?? true)}}\n  showSites={${Boolean(props.showSites ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'game-of-life-grid',
    name: 'GameOfLifeGrid',
    category: 'spatial',
    family: 'Computational Geometry',
    engine: 'canvas',
    isNew: true,
    summary:
      "Conway's Game of Life cellular automaton on interactive canvas with pointer paint-on-drag editing, cell-age heat palette, generation telemetry badge, and classic presets.",
    tags: ['cellular-automata', 'conway', 'grid', 'simulation', 'canvas'],
    supportsReplay: true,
    defaults: {
      preset: 'glider-gun',
      tickSpeed: 10,
      showGrid: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Gosper Glider Gun',
        values: {
          preset: 'glider-gun',
          tickSpeed: 10,
          showGrid: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Speed Acorn',
        values: {
          preset: 'acorn',
          tickSpeed: 18,
          showGrid: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Slow Pulsar',
        values: {
          preset: 'pulsar',
          tickSpeed: 6,
          showGrid: false,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'preset',
        label: 'Seed Pattern',
        type: 'select',
        options: [
          { label: 'Glider Gun', value: 'glider-gun' },
          { label: 'Pulsar', value: 'pulsar' },
          { label: 'Acorn', value: 'acorn' },
          { label: 'Random', value: 'random' },
        ],
      },
      {
        key: 'tickSpeed',
        label: 'Tick Speed',
        type: 'range',
        min: 4,
        max: 24,
        step: 2,
        unit: 'gen/s',
      },
      { key: 'showGrid', label: 'Show Lattice', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'preset',
        type: "'glider-gun' | 'pulsar' | 'acorn' | 'random'",
        defaultValue: "'glider-gun'",
        description: 'Initial pattern loaded into the 48x28 automaton lattice.',
      },
      {
        name: 'tickSpeed',
        type: 'number',
        defaultValue: '10',
        description: 'Target simulation speed in generations per second.',
      },
      {
        name: 'showGrid',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Draws subtle 1px structural lattice lines between cells.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Base palette hue interpolated across cell age tiers and ghost decay.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reseed the grid from the selected pattern.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: GameOfLifeGridSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <GameOfLifeGrid
          preset={(props.preset as LifePreset) ?? 'glider-gun'}
          tickSpeed={Number(props.tickSpeed ?? 10)}
          showGrid={Boolean(props.showGrid ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Paint or erase cells on drag · Switch patterns · Use Step for single-generation inspection
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<GameOfLifeGrid\n  preset="${String(props.preset ?? 'glider-gun')}"\n  tickSpeed={${Number(props.tickSpeed ?? 10)}}\n  showGrid={${Boolean(props.showGrid ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'magnetic-compass-field',
    name: 'MagneticCompassField',
    category: 'spatial',
    family: 'Computational Geometry',
    engine: 'physics',
    isNew: true,
    summary:
      'Spring-damped vector needle field with shortest-angle torque physics, magnitude polarity tinting, and Pointer, Dipole Poles, and Curl Vortex field topologies.',
    tags: ['magnetic', 'vector-field', 'compass', 'spring', 'physics'],
    supportsReplay: true,
    defaults: {
      fieldMode: 'pointer',
      density: 12,
      stiffness: 120,
      damping: 12,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Pointer Attractor',
        values: {
          fieldMode: 'pointer',
          density: 12,
          stiffness: 120,
          damping: 12,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Snappy Dipole Array',
        values: {
          fieldMode: 'dipole',
          density: 16,
          stiffness: 200,
          damping: 8,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Damped Curl Vortex',
        values: {
          fieldMode: 'vortex',
          density: 8,
          stiffness: 60,
          damping: 18,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'fieldMode',
        label: 'Field Topology',
        type: 'select',
        options: [
          { label: 'Pointer', value: 'pointer' },
          { label: 'Dipole Poles', value: 'dipole' },
          { label: 'Curl Vortex', value: 'vortex' },
        ],
      },
      {
        key: 'density',
        label: 'Column Density',
        type: 'range',
        min: 8,
        max: 18,
        step: 2,
      },
      {
        key: 'stiffness',
        label: 'Spring Stiffness',
        type: 'range',
        min: 40,
        max: 240,
        step: 20,
      },
      {
        key: 'damping',
        label: 'Angular Damping',
        type: 'range',
        min: 4,
        max: 24,
        step: 2,
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'fieldMode',
        type: "'pointer' | 'dipole' | 'vortex'",
        defaultValue: "'pointer'",
        description: 'Selects radial pointer alignment, N/S magnetic dipole poles, or rotational curl.',
      },
      {
        name: 'density',
        type: 'number',
        defaultValue: '12',
        description: 'Number of horizontal needle columns across the field grid.',
      },
      {
        name: 'stiffness',
        type: 'number',
        defaultValue: '120',
        description: 'Spring torque coefficient controlling how fast needles align to field lines.',
      },
      {
        name: 'damping',
        type: 'number',
        defaultValue: '12',
        description: 'Angular damping constant reducing spring overshoot.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'North-pole tip highlight color scaled by local magnetic field magnitude.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to inject a rotational perturbation impulse across all needles.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: MagneticCompassFieldSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <MagneticCompassField
          fieldMode={(props.fieldMode as MagneticFieldMode) ?? 'pointer'}
          density={Number(props.density ?? 12)}
          stiffness={Number(props.stiffness ?? 120)}
          damping={Number(props.damping ?? 12)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Move pointer to steer vector field · Click canvas or Perturb to excite spring torque
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<MagneticCompassField\n  fieldMode="${String(props.fieldMode ?? 'pointer')}"\n  density={${Number(props.density ?? 12)}}\n  stiffness={${Number(props.stiffness ?? 120)}}\n  damping={${Number(props.damping ?? 12)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'l-system-botany',
    name: 'LSystemBotany',
    category: 'spatial',
    family: 'Procedural Graphics',
    engine: 'svg',
    isNew: true,
    summary:
      'Generative L-System fractal botany rendered as depth-tapered SVG vector paths with progressive growth reveal, harmonic wind sway, branch angle control, and species presets.',
    tags: ['l-system', 'fractal', 'botany', 'svg', 'procedural'],
    supportsReplay: true,
    defaults: {
      species: 'fern',
      iterations: 4,
      branchAngle: 24,
      windSway: 0.8,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Fractal Fern',
        values: {
          species: 'fern',
          iterations: 4,
          branchAngle: 24,
          windSway: 0.8,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Wind-Swept Binary Tree',
        values: {
          species: 'binary-tree',
          iterations: 5,
          branchAngle: 20,
          windSway: 1.4,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Geometric Koch Bush',
        values: {
          species: 'koch-bush',
          iterations: 3,
          branchAngle: 30,
          windSway: 0.2,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'species',
        label: 'Species Grammar',
        type: 'select',
        options: [
          { label: 'Fractal Fern', value: 'fern' },
          { label: 'Binary Tree', value: 'binary-tree' },
          { label: 'Koch Bush', value: 'koch-bush' },
        ],
      },
      {
        key: 'iterations',
        label: 'Recursion Depth',
        type: 'range',
        min: 2,
        max: 5,
        step: 1,
      },
      {
        key: 'branchAngle',
        label: 'Branch Angle',
        type: 'range',
        min: 14,
        max: 38,
        step: 2,
        unit: 'deg',
      },
      {
        key: 'windSway',
        label: 'Wind Sway',
        type: 'range',
        min: 0,
        max: 2.0,
        step: 0.2,
        unit: 'x',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'species',
        type: "'fern' | 'binary-tree' | 'koch-bush'",
        defaultValue: "'fern'",
        description: 'Selects the deterministic L-System production grammar and initial heading.',
      },
      {
        name: 'iterations',
        type: 'number',
        defaultValue: '4',
        description: 'Number of grammar rewrite passes before turtle geometry evaluation.',
      },
      {
        name: 'branchAngle',
        type: 'number',
        defaultValue: '24',
        description: 'Turning angle in degrees applied at each + and - turtle symbol.',
      },
      {
        name: 'windSway',
        type: 'number',
        defaultValue: '0.8',
        description: 'Amplitude multiplier for depth-cumulative harmonic wind sway.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent color applied to outer branches and terminal foliage buds.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to replay progressive botanical growth from the trunk.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: LSystemBotanySource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <LSystemBotany
          species={(props.species as LSystemSpecies) ?? 'fern'}
          iterations={Number(props.iterations ?? 4)}
          branchAngle={Number(props.branchAngle ?? 24)}
          windSway={Number(props.windSway ?? 0.8)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Switch species grammar · Tune angle and wind sway · Click Regrow to replay sweep
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<LSystemBotany\n  species="${String(props.species ?? 'fern')}"\n  iterations={${Number(props.iterations ?? 4)}}\n  branchAngle={${Number(props.branchAngle ?? 24)}}\n  windSway={${Number(props.windSway ?? 0.8)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'isometric-voxel-pad',
    name: 'IsometricVoxelPad',
    category: 'spatial',
    family: 'Procedural Graphics',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive 6x6 isometric voxel height-field pad rendered with painter-sorted lit SVG blocks, height-shaded cobalt tones, click-to-extrude or carve editing, and sculpture presets.',
    tags: ['isometric', 'voxel', '3d', 'height-field', 'svg'],
    supportsReplay: true,
    defaults: {
      preset: 'pyramid',
      maxHeight: 5,
      tileGap: 2,
      showGrid: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Stepped Ziggurat',
        values: {
          preset: 'pyramid',
          maxHeight: 5,
          tileGap: 2,
          showGrid: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Harmonic Wave Field',
        values: {
          preset: 'wave',
          maxHeight: 6,
          tileGap: 4,
          showGrid: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Brutalist Monolith',
        values: {
          preset: 'monolith',
          maxHeight: 7,
          tileGap: 1,
          showGrid: false,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'preset',
        label: 'Sculpture Preset',
        type: 'select',
        options: [
          { label: 'Pyramid', value: 'pyramid' },
          { label: 'Wave', value: 'wave' },
          { label: 'Monolith', value: 'monolith' },
        ],
      },
      {
        key: 'maxHeight',
        label: 'Max Stack Height',
        type: 'range',
        min: 3,
        max: 7,
        step: 1,
        unit: 'blk',
      },
      {
        key: 'tileGap',
        label: 'Tile Gap',
        type: 'range',
        min: 0,
        max: 6,
        step: 1,
        unit: 'px',
      },
      { key: 'showGrid', label: 'Base Pad Grid', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'preset',
        type: "'pyramid' | 'wave' | 'monolith'",
        defaultValue: "'pyramid'",
        description: 'Initial 6x6 height-field sculpture layout loaded onto the isometric pad.',
      },
      {
        name: 'maxHeight',
        type: 'number',
        defaultValue: '5',
        description: 'Maximum stacked block height allowed per grid coordinate.',
      },
      {
        name: 'tileGap',
        type: 'number',
        defaultValue: '2',
        description: 'Spacing in SVG units separating adjacent isometric voxel columns.',
      },
      {
        name: 'showGrid',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders crisp coordinate tile footprints along the z = 0 ground plane.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Base cobalt/accent hue interpolated across voxel stack elevations.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restore the selected sculpture preset.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: IsometricVoxelPadSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <IsometricVoxelPad
          preset={(props.preset as VoxelPreset) ?? 'pyramid'}
          maxHeight={Number(props.maxHeight ?? 5)}
          tileGap={Number(props.tileGap ?? 2)}
          showGrid={Boolean(props.showGrid ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Click tiles to extrude · Right-click or switch to Carve mode to lower blocks
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<IsometricVoxelPad\n  preset="${String(props.preset ?? 'pyramid')}"\n  maxHeight={${Number(props.maxHeight ?? 5)}}\n  tileGap={${Number(props.tileGap ?? 2)}}\n  showGrid={${Boolean(props.showGrid ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
