import type { ComponentEntry } from '../types/studio';

import { LightsOutGrid } from '../components/kit/arcade/LightsOutGrid';
import {
  SandPhysicsSandbox,
  type SandSeedPreset,
  type SandTool,
} from '../components/kit/arcade/SandPhysicsSandbox';
import {
  CircuitLogicSandbox,
  type CircuitPresetId,
} from '../components/kit/arcade/CircuitLogicSandbox';
import {
  MiniSynthRhythmTap,
  type RhythmDensity,
} from '../components/kit/arcade/MiniSynthRhythmTap';
import {
  MagnetMarbleMaze,
  type MazeLayoutId,
} from '../components/kit/arcade/MagnetMarbleMaze';
import {
  TypingVelocityArena,
  type TypingSnippetId,
} from '../components/kit/arcade/TypingVelocityArena';
import {
  HexTilePathfinder,
  type PathAlgorithm,
} from '../components/kit/arcade/HexTilePathfinder';
import {
  ElasticStringHarp,
  type HarpTuningId,
} from '../components/kit/arcade/ElasticStringHarp';

import LightsOutGridSource from '../components/kit/arcade/LightsOutGrid.tsx?raw';
import SandPhysicsSandboxSource from '../components/kit/arcade/SandPhysicsSandbox.tsx?raw';
import CircuitLogicSandboxSource from '../components/kit/arcade/CircuitLogicSandbox.tsx?raw';
import MiniSynthRhythmTapSource from '../components/kit/arcade/MiniSynthRhythmTap.tsx?raw';
import MagnetMarbleMazeSource from '../components/kit/arcade/MagnetMarbleMaze.tsx?raw';
import TypingVelocityArenaSource from '../components/kit/arcade/TypingVelocityArena.tsx?raw';
import HexTilePathfinderSource from '../components/kit/arcade/HexTilePathfinder.tsx?raw';
import ElasticStringHarpSource from '../components/kit/arcade/ElasticStringHarp.tsx?raw';

export const WAVE7_ARCADE_CATALOG: ComponentEntry[] = [
  {
    id: 'lights-out-grid',
    name: 'LightsOutGrid',
    category: 'arcade',
    family: 'Logic & Puzzle Games',
    engine: 'physics',
    isNew: true,
    summary:
      'Tactical 5x5 lights-out matrix puzzle generated via reverse moves from the solved state with exact GF(2) optimal hints, move/par telemetry, scramble reset, and radial solved wave animation.',
    tags: ['puzzle', 'lights-out', 'gf2', 'tactical', 'matrix'],
    supportsReplay: true,
    defaults: {
      scrambleDepth: 7,
      showCoordinates: true,
      hintEnabled: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Tactical 7-Move',
        values: {
          scrambleDepth: 7,
          showCoordinates: true,
          hintEnabled: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Quick Warmup',
        values: {
          scrambleDepth: 5,
          showCoordinates: true,
          hintEnabled: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Deep Cipher',
        values: {
          scrambleDepth: 13,
          showCoordinates: false,
          hintEnabled: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'scrambleDepth',
        label: 'Scramble Depth',
        type: 'range',
        min: 3,
        max: 15,
        step: 2,
      },
      { key: 'showCoordinates', label: 'Coordinates (A1-E5)', type: 'boolean' },
      { key: 'hintEnabled', label: 'Optimal GF(2) Hints', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'scrambleDepth',
        type: 'number',
        defaultValue: '7',
        description: 'Number of reverse toggle moves applied from the solved state (3 to 15).',
      },
      {
        name: 'showCoordinates',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays tactical column letters (A-E) and row numbers (1-5).',
      },
      {
        name: 'hintEnabled',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Enables the Hint button computing an optimal next toggle via GF(2) elimination.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active LED tiles and matrix accents.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key that generates a fresh solvable board scramble.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: LightsOutGridSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <LightsOutGrid
          scrambleDepth={Number(props.scrambleDepth ?? 7)}
          showCoordinates={Boolean(props.showCoordinates ?? true)}
          hintEnabled={Boolean(props.hintEnabled ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Click any tile to invert cross neighbors · Use Hint for optimal GF(2) move
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<LightsOutGrid\n  scrambleDepth={${Number(props.scrambleDepth ?? 7)}}\n  showCoordinates={${Boolean(props.showCoordinates ?? true)}}\n  hintEnabled={${Boolean(props.hintEnabled ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'sand-physics-sandbox',
    name: 'SandPhysicsSandbox',
    category: 'arcade',
    family: 'Cellular & Physics Toys',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D falling-sand cellular automata playground featuring Sand, Water, Stone, Spark, and Eraser brushes, adjustable brush radius, Pause/Play control, and Hourglass & Cascade seeds.',
    tags: ['falling-sand', 'cellular-automata', 'physics', 'canvas', 'sandbox'],
    supportsReplay: true,
    defaults: {
      brushTool: 'sand',
      brushRadius: 3,
      simSpeed: 2,
      seedPreset: 'hourglass',
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Hourglass Flow',
        values: {
          brushTool: 'sand',
          brushRadius: 3,
          simSpeed: 2,
          seedPreset: 'hourglass',
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Hydro Cascade',
        values: {
          brushTool: 'water',
          brushRadius: 4,
          simSpeed: 3,
          seedPreset: 'cascade',
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Spark Sketchpad',
        values: {
          brushTool: 'spark',
          brushRadius: 2,
          simSpeed: 1,
          seedPreset: 'empty',
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'brushTool',
        label: 'Brush Material',
        type: 'select',
        options: [
          { label: 'Sand', value: 'sand' },
          { label: 'Water', value: 'water' },
          { label: 'Stone', value: 'stone' },
          { label: 'Spark', value: 'spark' },
          { label: 'Eraser', value: 'eraser' },
        ],
      },
      {
        key: 'brushRadius',
        label: 'Brush Radius',
        type: 'range',
        min: 1,
        max: 8,
        step: 1,
        unit: 'px',
      },
      {
        key: 'simSpeed',
        label: 'Simulation Speed',
        type: 'range',
        min: 1,
        max: 4,
        step: 1,
        unit: 'x',
      },
      {
        key: 'seedPreset',
        label: 'Seed Layout',
        type: 'select',
        options: [
          { label: 'Hourglass', value: 'hourglass' },
          { label: 'Cascade', value: 'cascade' },
          { label: 'Empty', value: 'empty' },
        ],
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'brushTool',
        type: "'sand' | 'water' | 'stone' | 'spark' | 'eraser'",
        defaultValue: "'sand'",
        description: 'Active cellular material or eraser painted onto the simulation grid.',
      },
      {
        name: 'brushRadius',
        type: 'number',
        defaultValue: '3',
        description: 'Circular brush radius in simulation cells (1 to 8).',
      },
      {
        name: 'simSpeed',
        type: 'number',
        defaultValue: '2',
        description: 'Cellular automata tick multiplier per frame (1 to 4).',
      },
      {
        name: 'seedPreset',
        type: "'hourglass' | 'cascade' | 'empty'",
        defaultValue: "'hourglass'",
        description: 'Prebuilt initial structure loaded on mount and replay.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Brush cursor reticle and toolbar accent color.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reseed the active sandbox layout.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: SandPhysicsSandboxSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <SandPhysicsSandbox
          brushTool={(props.brushTool as SandTool) ?? 'sand'}
          brushRadius={Number(props.brushRadius ?? 3)}
          simSpeed={Number(props.simSpeed ?? 2)}
          seedPreset={(props.seedPreset as SandSeedPreset) ?? 'hourglass'}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Drag inside canvas to paint particles · Switch Sand, Water, Stone, Spark, or Hourglass seed
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<SandPhysicsSandbox\n  brushTool="${String(props.brushTool ?? 'sand')}"\n  brushRadius={${Number(props.brushRadius ?? 3)}}\n  simSpeed={${Number(props.simSpeed ?? 2)}}\n  seedPreset="${String(props.seedPreset ?? 'hourglass')}"\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'circuit-logic-sandbox',
    name: 'CircuitLogicSandbox',
    category: 'arcade',
    family: 'Logic & Puzzle Games',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive SVG digital logic gate workbench with AND, OR, XOR, and NOT symbols, clickable A/B/C input toggles, animated signal current pulses, and Half Adder, XOR Latch, and Parity Check topologies.',
    tags: ['logic-gates', 'circuit', 'svg', 'half-adder', 'workbench'],
    supportsReplay: true,
    defaults: {
      preset: 'half-adder',
      pulseSpeed: 1.5,
      showTruthReadout: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Half Adder',
        values: {
          preset: 'half-adder',
          pulseSpeed: 1.5,
          showTruthReadout: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'XOR Memory Latch',
        values: {
          preset: 'xor-latch',
          pulseSpeed: 2.0,
          showTruthReadout: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: '3-Bit Parity Check',
        values: {
          preset: 'parity-check',
          pulseSpeed: 1.0,
          showTruthReadout: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'preset',
        label: 'Circuit Topology',
        type: 'select',
        options: [
          { label: 'Half Adder', value: 'half-adder' },
          { label: 'XOR Latch', value: 'xor-latch' },
          { label: 'Parity Check', value: 'parity-check' },
        ],
      },
      {
        key: 'pulseSpeed',
        label: 'Signal Pulse Speed',
        type: 'range',
        min: 0.5,
        max: 2.5,
        step: 0.5,
        unit: 'x',
      },
      { key: 'showTruthReadout', label: 'Truth Readout Bar', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'preset',
        type: "'half-adder' | 'xor-latch' | 'parity-check'",
        defaultValue: "'half-adder'",
        description: 'Selects one of three interactive multi-gate digital circuits.',
      },
      {
        name: 'pulseSpeed',
        type: 'number',
        defaultValue: '1.5',
        description: 'Velocity multiplier for animated signal packets along HIGH wires.',
      },
      {
        name: 'showTruthReadout',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Shows the bottom boolean equation and live pin telemetry footer.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for energized wires and active gates.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restore default switch states for the active preset.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: CircuitLogicSandboxSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <CircuitLogicSandbox
          preset={(props.preset as CircuitPresetId) ?? 'half-adder'}
          pulseSpeed={Number(props.pulseSpeed ?? 1.5)}
          showTruthReadout={Boolean(props.showTruthReadout ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Click A / B / C input switches to propagate live logic pulses across gates
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<CircuitLogicSandbox\n  preset="${String(props.preset ?? 'half-adder')}"\n  pulseSpeed={${Number(props.pulseSpeed ?? 1.5)}}\n  showTruthReadout={${Boolean(props.showTruthReadout ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'mini-synth-rhythm-tap',
    name: 'MiniSynthRhythmTap',
    category: 'arcade',
    family: 'Rhythm & Audio Toys',
    engine: 'canvas',
    isNew: true,
    summary:
      'Canvas 2D 4-lane rhythm timing game supporting keyboard (D/F/J/K) and direct pad clicks with PERFECT/GOOD/MISS hit judgments, combo multiplier, accuracy telemetry, and optional Web Audio synth hits.',
    tags: ['rhythm', 'music', 'arcade', 'canvas', 'synth'],
    supportsReplay: true,
    defaults: {
      bpm: 110,
      noteSpeed: 1.5,
      density: 'groove',
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Groove 110 BPM',
        values: {
          bpm: 110,
          noteSpeed: 1.5,
          density: 'groove',
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Chill Pocket',
        values: {
          bpm: 90,
          noteSpeed: 1.25,
          density: 'chill',
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Hyper Arcade',
        values: {
          bpm: 140,
          noteSpeed: 2.25,
          density: 'hyper',
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'bpm',
        label: 'Chart Tempo',
        type: 'range',
        min: 80,
        max: 160,
        step: 10,
        unit: 'BPM',
      },
      {
        key: 'noteSpeed',
        label: 'Scroll Speed',
        type: 'range',
        min: 1.0,
        max: 2.5,
        step: 0.25,
        unit: 'x',
      },
      {
        key: 'density',
        label: 'Note Density',
        type: 'select',
        options: [
          { label: 'Chill', value: 'chill' },
          { label: 'Groove', value: 'groove' },
          { label: 'Hyper', value: 'hyper' },
        ],
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'bpm',
        type: 'number',
        defaultValue: '110',
        description: 'Musical chart tempo in beats per minute (80 to 160).',
      },
      {
        name: 'noteSpeed',
        type: 'number',
        defaultValue: '1.5',
        description: 'Scroll speed multiplier controlling note descent velocity.',
      },
      {
        name: 'density',
        type: "'chill' | 'groove' | 'hyper'",
        defaultValue: "'groove'",
        description: 'Selects rhythmic note density across the 4 lanes.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for falling bars, receptors, and combo bursts.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset score, combo, and note chart.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: MiniSynthRhythmTapSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <MiniSynthRhythmTap
          bpm={Number(props.bpm ?? 110)}
          noteSpeed={Number(props.noteSpeed ?? 1.5)}
          density={(props.density as RhythmDensity) ?? 'groove'}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Click Start then press D / F / J / K or tap pads · Optional Audio toggle starts muted
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<MiniSynthRhythmTap\n  bpm={${Number(props.bpm ?? 110)}}\n  noteSpeed={${Number(props.noteSpeed ?? 1.5)}}\n  density="${String(props.density ?? 'groove')}"\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'magnet-marble-maze',
    name: 'MagnetMarbleMaze',
    category: 'arcade',
    family: 'Cellular & Physics Toys',
    engine: 'physics',
    isNew: true,
    summary:
      'Sub-stepped Canvas 2D pointer-tilted marble labyrinth featuring magnetic tilt vector gimbals, elastic AABB wall collisions, target capture sensor, elapsed & best timers, and 3 playable maze layouts.',
    tags: ['marble', 'maze', 'physics', 'collision', 'labyrinth'],
    supportsReplay: true,
    defaults: {
      layout: 'circuit',
      gravityScale: 1.25,
      restitution: 0.5,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Baffle Circuit',
        values: {
          layout: 'circuit',
          gravityScale: 1.25,
          restitution: 0.5,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Pinball Slalom',
        values: {
          layout: 'slalom',
          gravityScale: 1.5,
          restitution: 0.7,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Heavy Spiral',
        values: {
          layout: 'spiral',
          gravityScale: 1.0,
          restitution: 0.3,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'layout',
        label: 'Maze Layout',
        type: 'select',
        options: [
          { label: 'Baffle Circuit', value: 'circuit' },
          { label: 'Split Slalom', value: 'slalom' },
          { label: 'Inward Spiral', value: 'spiral' },
        ],
      },
      {
        key: 'gravityScale',
        label: 'Gravity Tilt Force',
        type: 'range',
        min: 0.5,
        max: 2.0,
        step: 0.25,
        unit: 'x',
      },
      {
        key: 'restitution',
        label: 'Wall Bounce',
        type: 'range',
        min: 0.2,
        max: 0.9,
        step: 0.1,
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'layout',
        type: "'circuit' | 'slalom' | 'spiral'",
        defaultValue: "'circuit'",
        description: 'Selects one of three playable obstacle labyrinth geometries.',
      },
      {
        name: 'gravityScale',
        type: 'number',
        defaultValue: '1.25',
        description: 'Pointer-tilt gravitational acceleration multiplier (0.5 to 2.0).',
      },
      {
        name: 'restitution',
        type: 'number',
        defaultValue: '0.5',
        description: 'Elastic bounce coefficient applied during marble-wall impacts (0.2 to 0.9).',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for tilt reticle, marble core, and goal beacon.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to return the marble to Start and zero the timer.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: MagnetMarbleMazeSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <MagnetMarbleMaze
          layout={(props.layout as MazeLayoutId) ?? 'circuit'}
          gravityScale={Number(props.gravityScale ?? 1.25)}
          restitution={Number(props.restitution ?? 0.5)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Move pointer across board (or use WASD/Arrows) to tilt gravity into the goal sensor
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<MagnetMarbleMaze\n  layout="${String(props.layout ?? 'circuit')}"\n  gravityScale={${Number(props.gravityScale ?? 1.25)}}\n  restitution={${Number(props.restitution ?? 0.5)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'typing-velocity-arena',
    name: 'TypingVelocityArena',
    category: 'arcade',
    family: 'Developer Skill Toys',
    engine: 'physics',
    isNew: true,
    summary:
      'Interactive developer typing speed arena tracking live WPM, average inter-keystroke latency in ms, character-by-character error highlights, inline SVG WPM velocity sparkline, and code snippet presets.',
    tags: ['typing', 'wpm', 'sparkline', 'code', 'arena'],
    supportsReplay: true,
    defaults: {
      preset: 'react',
      targetWpm: 80,
      showSparkline: true,
      stopOnError: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'React Spring (80 WPM)',
        values: {
          preset: 'react',
          targetWpm: 80,
          showSparkline: true,
          stopOnError: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'GLSL Strict Run',
        values: {
          preset: 'shader',
          targetWpm: 70,
          showSparkline: true,
          stopOnError: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Pro Async Sprint',
        values: {
          preset: 'stream',
          targetWpm: 110,
          showSparkline: true,
          stopOnError: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'preset',
        label: 'Snippet Preset',
        type: 'select',
        options: [
          { label: 'React Spring', value: 'react' },
          { label: 'GLSL UV', value: 'shader' },
          { label: 'Async Stream', value: 'stream' },
        ],
      },
      {
        key: 'targetWpm',
        label: 'Target Reference',
        type: 'range',
        min: 40,
        max: 140,
        step: 10,
        unit: 'WPM',
      },
      { key: 'showSparkline', label: 'WPM Sparkline', type: 'boolean' },
      { key: 'stopOnError', label: 'Stop On Error', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'preset',
        type: "'react' | 'shader' | 'stream'",
        defaultValue: "'react'",
        description: 'Selects one of three real-world TypeScript or GLSL code snippets.',
      },
      {
        name: 'targetWpm',
        type: 'number',
        defaultValue: '80',
        description: 'Dashed reference goal line displayed across the WPM SVG sparkline.',
      },
      {
        name: 'showSparkline',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders the real-time inline WPM telemetry SVG curve below the code surface.',
      },
      {
        name: 'stopOnError',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Prevents advancing past mismatched characters until corrected.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for the active typing caret and live WPM curve.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to clear typed characters and reset telemetry.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: TypingVelocityArenaSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <TypingVelocityArena
          preset={(props.preset as TypingSnippetId) ?? 'react'}
          targetWpm={Number(props.targetWpm ?? 80)}
          showSparkline={Boolean(props.showSparkline ?? true)}
          stopOnError={Boolean(props.stopOnError ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Click inside the code surface and type to stream live WPM, latency ms, and sparkline
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<TypingVelocityArena\n  preset="${String(props.preset ?? 'react')}"\n  targetWpm={${Number(props.targetWpm ?? 80)}}\n  showSparkline={${Boolean(props.showSparkline ?? true)}}\n  stopOnError={${Boolean(props.stopOnError ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'hex-tile-pathfinder',
    name: 'HexTilePathfinder',
    category: 'arcade',
    family: 'Pathfinding & Graphs',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive SVG hexagonal grid pathfinding visualizer supporting A*, Dijkstra, and BFS with drag-to-move Start/Goal nodes, click-and-drag obstacle hex painting, and animated wavefront expansion.',
    tags: ['pathfinding', 'hex-grid', 'astar', 'dijkstra', 'svg'],
    supportsReplay: true,
    defaults: {
      algorithm: 'astar',
      stepRate: 30,
      showCoords: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'A* Heuristic',
        values: {
          algorithm: 'astar',
          stepRate: 30,
          showCoords: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Dijkstra Flood',
        values: {
          algorithm: 'dijkstra',
          stepRate: 50,
          showCoords: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'BFS Wavefront',
        values: {
          algorithm: 'bfs',
          stepRate: 20,
          showCoords: false,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'algorithm',
        label: 'Search Algorithm',
        type: 'select',
        options: [
          { label: 'A* Search', value: 'astar' },
          { label: 'Dijkstra', value: 'dijkstra' },
          { label: 'Breadth-First (BFS)', value: 'bfs' },
        ],
      },
      {
        key: 'stepRate',
        label: 'Wave Speed',
        type: 'range',
        min: 10,
        max: 80,
        step: 10,
        unit: 'hex/s',
      },
      { key: 'showCoords', label: 'Hex Coordinates', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'algorithm',
        type: "'astar' | 'dijkstra' | 'bfs'",
        defaultValue: "'astar'",
        description: 'Graph search strategy used to traverse the odd-r hexagonal lattice.',
      },
      {
        name: 'stepRate',
        type: 'number',
        defaultValue: '30',
        description: 'Animated exploration rate in hexagons per second (10 to 80).',
      },
      {
        name: 'showCoords',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Renders col,row coordinates inside unoccupied hex tiles.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for frontier hexes and the optimal shortest path.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restore the default obstacle canyon and rerun the wave.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: HexTilePathfinderSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <HexTilePathfinder
          algorithm={(props.algorithm as PathAlgorithm) ?? 'astar'}
          stepRate={Number(props.stepRate ?? 30)}
          showCoords={Boolean(props.showCoords ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Drag S/G nodes or paint obstacle hexes · Switch A*, Dijkstra, or BFS and click Run Wave
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<HexTilePathfinder\n  algorithm="${String(props.algorithm ?? 'astar')}"\n  stepRate={${Number(props.stepRate ?? 30)}}\n  showCoords={${Boolean(props.showCoords ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'elastic-string-harp',
    name: 'ElasticStringHarp',
    category: 'arcade',
    family: 'Rhythm & Audio Toys',
    engine: 'physics',
    isNew: true,
    summary:
      'Canvas 2D physical instrument of 8 taut glowing synth strings plucked by pointer crossing velocity, rendering damped standing-wave harmonics with Pentatonic/Lydian/Minor 9 tunings and optional Web Audio.',
    tags: ['harp', 'strings', 'standing-wave', 'instrument', 'physics'],
    supportsReplay: true,
    defaults: {
      tuning: 'pentatonic',
      tension: 1.25,
      damping: 0.6,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'C Minor Pentatonic',
        values: {
          tuning: 'pentatonic',
          tension: 1.25,
          damping: 0.6,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Lydian Sustain',
        values: {
          tuning: 'lydian',
          tension: 1.5,
          damping: 0.4,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Damped Minor 9',
        values: {
          tuning: 'minor9',
          tension: 1.0,
          damping: 1.0,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'tuning',
        label: 'Scale Tuning',
        type: 'select',
        options: [
          { label: 'Pentatonic', value: 'pentatonic' },
          { label: 'Lydian', value: 'lydian' },
          { label: 'Minor 9', value: 'minor9' },
        ],
      },
      {
        key: 'tension',
        label: 'String Tension',
        type: 'range',
        min: 0.5,
        max: 2.0,
        step: 0.25,
        unit: 'x',
      },
      {
        key: 'damping',
        label: 'Sustain Damping',
        type: 'range',
        min: 0.2,
        max: 1.6,
        step: 0.2,
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'tuning',
        type: "'pentatonic' | 'lydian' | 'minor9'",
        defaultValue: "'pentatonic'",
        description: 'Harmonic pitch scale assigned across the 8 strings from treble to bass.',
      },
      {
        name: 'tension',
        type: 'number',
        defaultValue: '1.25',
        description: 'String tension multiplier scaling visual standing-wave frequency (0.5 to 2.0).',
      },
      {
        name: 'damping',
        type: 'number',
        defaultValue: '0.6',
        description: 'Energy decay rate controlling standing-wave envelope and audio sustain.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Glow color applied to harmonic standing-wave envelopes and bridge pegs.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to re-excite visual string shimmer.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: ElasticStringHarpSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ElasticStringHarp
          tuning={(props.tuning as HarpTuningId) ?? 'pentatonic'}
          tension={Number(props.tension ?? 1.25)}
          damping={Number(props.damping ?? 0.6)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Swipe pointer vertically across strings to pluck · Toggle Audio On for Web Audio notes
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ElasticStringHarp\n  tuning="${String(props.tuning ?? 'pentatonic')}"\n  tension={${Number(props.tension ?? 1.25)}}\n  damping={${Number(props.damping ?? 0.6)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
