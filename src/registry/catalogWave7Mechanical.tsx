import type { ComponentEntry } from '../types/studio';

import {
  SplitFlapBoard,
  type SplitFlapPresetId,
} from '../components/kit/mechanical/SplitFlapBoard';
import {
  NixieTubeClock,
  type NixieMode,
  type NixieTone,
} from '../components/kit/mechanical/NixieTubeClock';
import { RotarySafeDial } from '../components/kit/mechanical/RotarySafeDial';
import {
  AnalogVuConsole,
  type VuWaveformId,
} from '../components/kit/mechanical/AnalogVuConsole';
import { ChronographWatch } from '../components/kit/mechanical/ChronographWatch';
import {
  PatchBayMatrix,
  type PatchPresetId,
} from '../components/kit/mechanical/PatchBayMatrix';
import { MechanicalCounterWheel } from '../components/kit/mechanical/MechanicalCounterWheel';
import {
  FlipDotMatrix,
  type FlipDotFaceTheme,
  type FlipDotMode,
} from '../components/kit/mechanical/FlipDotMatrix';

import SplitFlapBoardSource from '../components/kit/mechanical/SplitFlapBoard.tsx?raw';
import NixieTubeClockSource from '../components/kit/mechanical/NixieTubeClock.tsx?raw';
import RotarySafeDialSource from '../components/kit/mechanical/RotarySafeDial.tsx?raw';
import AnalogVuConsoleSource from '../components/kit/mechanical/AnalogVuConsole.tsx?raw';
import ChronographWatchSource from '../components/kit/mechanical/ChronographWatch.tsx?raw';
import PatchBayMatrixSource from '../components/kit/mechanical/PatchBayMatrix.tsx?raw';
import MechanicalCounterWheelSource from '../components/kit/mechanical/MechanicalCounterWheel.tsx?raw';
import FlipDotMatrixSource from '../components/kit/mechanical/FlipDotMatrix.tsx?raw';

export const WAVE7_MECHANICAL_CATALOG: ComponentEntry[] = [
  {
    id: 'split-flap-board',
    name: 'SplitFlapBoard',
    category: 'mechanical',
    family: 'Electromechanical Displays',
    engine: 'css-3d',
    isNew: true,
    summary:
      'CSS 3D Solari mechanical split-flap departure board with staggered top/bottom flap folding animations, preset telemetry switches, editable message trigger, and full-drum replay cascade.',
    tags: ['split-flap', 'solari', 'departure', 'css-3d', 'mechanical'],
    supportsReplay: true,
    defaults: {
      preset: 'departure',
      flipSpeedMs: 70,
      staggerMs: 45,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Flight Departure',
        values: {
          preset: 'departure',
          flipSpeedMs: 70,
          staggerMs: 45,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Orbital Telemetry',
        values: {
          preset: 'telemetry',
          flipSpeedMs: 55,
          staggerMs: 30,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Master Tape Sync',
        values: {
          preset: 'studio',
          flipSpeedMs: 100,
          staggerMs: 75,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'preset',
        label: 'Board Preset',
        type: 'select',
        options: [
          { label: 'Flight Board', value: 'departure' },
          { label: 'Orbital Telemetry', value: 'telemetry' },
          { label: 'Tape Transport', value: 'studio' },
        ],
      },
      {
        key: 'flipSpeedMs',
        label: 'Flap Step Duration',
        type: 'range',
        min: 40,
        max: 160,
        step: 15,
        unit: 'ms',
      },
      {
        key: 'staggerMs',
        label: 'Column Stagger',
        type: 'range',
        min: 15,
        max: 90,
        step: 15,
        unit: 'ms',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'text',
        type: 'string',
        defaultValue: 'undefined',
        description: "Optional external string across the 2x12 matrix (use '|' to split rows).",
      },
      {
        name: 'preset',
        type: "'departure' | 'telemetry' | 'studio'",
        defaultValue: "'departure'",
        description: 'Preset message selector for airport, orbital, or studio transport modes.',
      },
      {
        name: 'flipSpeedMs',
        type: 'number',
        defaultValue: '70',
        description: 'Duration in milliseconds for each individual split-flap drum step.',
      },
      {
        name: 'staggerMs',
        type: 'number',
        defaultValue: '45',
        description: 'Cascade offset delay in milliseconds between adjacent columns.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for the active rotor LED and Flip Text trigger.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key triggering a synchronized full-board mechanical cascade.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer chassis container.',
      },
    ],
    sourceCode: SplitFlapBoardSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <SplitFlapBoard
          preset={(props.preset as SplitFlapPresetId) ?? 'departure'}
          flipSpeedMs={Number(props.flipSpeedMs ?? 70)}
          staggerMs={Number(props.staggerMs ?? 45)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Type custom message (use | for row 2) and press Flip Text, or trigger Replay
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<SplitFlapBoard\n  preset="${String(props.preset ?? 'departure')}"\n  flipSpeedMs={${Number(props.flipSpeedMs ?? 70)}}\n  staggerMs={${Number(props.staggerMs ?? 45)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'nixie-tube-clock',
    name: 'NixieTubeClock',
    category: 'mechanical',
    family: 'Vacuum & Cathode',
    engine: 'svg',
    isNew: true,
    summary:
      'Layered SVG vacuum-tube array with borosilicate glass envelopes, hexagonal anode wire mesh, stacked cathode silhouettes, and warm glowing digit filaments across Clock, Countdown, and Tally modes.',
    tags: ['nixie', 'vacuum-tube', 'clock', 'svg', 'glow'],
    supportsReplay: true,
    defaults: {
      mode: 'clock',
      glowIntensity: 1.0,
      showMesh: true,
      tubeTone: 'amber',
    },
    presets: [
      {
        label: 'IN-18 Neon Clock',
        values: {
          mode: 'clock',
          glowIntensity: 1.0,
          showMesh: true,
          tubeTone: 'amber',
        },
      },
      {
        label: 'Lab Countdown',
        values: {
          mode: 'countdown',
          glowIntensity: 1.4,
          showMesh: true,
          tubeTone: 'ochre',
        },
      },
      {
        label: 'Cobalt Cycle Tally',
        values: {
          mode: 'tally',
          glowIntensity: 0.6,
          showMesh: false,
          tubeTone: 'cobalt',
        },
      },
    ],
    controls: [
      {
        key: 'mode',
        label: 'Display Mode',
        type: 'select',
        options: [
          { label: 'Live Clock', value: 'clock' },
          { label: 'Countdown', value: 'countdown' },
          { label: 'Cycle Tally', value: 'tally' },
        ],
      },
      {
        key: 'tubeTone',
        label: 'Phosphor Tone',
        type: 'select',
        options: [
          { label: 'IN-18 Neon Amber', value: 'amber' },
          { label: 'Z568M Warm Ochre', value: 'ochre' },
          { label: 'Argon Cobalt', value: 'cobalt' },
        ],
      },
      {
        key: 'glowIntensity',
        label: 'Phosphor Glow',
        type: 'range',
        min: 0.4,
        max: 1.6,
        step: 0.2,
        unit: 'x',
      },
      { key: 'showMesh', label: 'Anode Mesh & Stack', type: 'boolean' },
    ],
    propDocs: [
      {
        name: 'mode',
        type: "'clock' | 'countdown' | 'tally'",
        defaultValue: "'clock'",
        description: 'Switches between wall clock, 5-minute countdown timer, and pulse tally.',
      },
      {
        name: 'glowIntensity',
        type: 'number',
        defaultValue: '1.0',
        description: 'Multiplies SVG Gaussian bloom intensity around energized cathode filaments.',
      },
      {
        name: 'showMesh',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders the hexagonal anode screen and unlit cathode stack silhouettes.',
      },
      {
        name: 'tubeTone',
        type: "'amber' | 'ochre' | 'cobalt'",
        defaultValue: "'amber'",
        description: 'Gas discharge phosphor palette for the vacuum-tube cathodes.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key resetting countdown and cycle tally registers.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer Nixie deck.',
      },
    ],
    sourceCode: NixieTubeClockSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <NixieTubeClock
          mode={(props.mode as NixieMode) ?? 'clock'}
          glowIntensity={Number(props.glowIntensity ?? 1.0)}
          showMesh={Boolean(props.showMesh ?? true)}
          tubeTone={(props.tubeTone as NixieTone) ?? 'amber'}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Switch between Clock, Timer, and Tally · Adjust phosphor bloom and mesh depth
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<NixieTubeClock\n  mode="${String(props.mode ?? 'clock')}"\n  glowIntensity={${Number(props.glowIntensity ?? 1.0)}}\n  showMesh={${Boolean(props.showMesh ?? true)}}\n  tubeTone="${String(props.tubeTone ?? 'amber')}"\n/>`,
  },

  {
    id: 'rotary-safe-dial',
    name: 'RotarySafeDial',
    category: 'mechanical',
    family: 'Precision Locks',
    engine: 'svg',
    isNew: true,
    summary:
      'Brushed-metal SVG 60-detent rotary combination dial with direct pointer dragging, precision step actuators, 3-stage CW/CCW/CW tumbler gate tracking, and animated steel deadbolt retraction.',
    tags: ['safe-dial', 'rotary', 'combination', 'svg', 'tactile'],
    supportsReplay: true,
    defaults: {
      dialOne: 18,
      dialTwo: 42,
      dialThree: 7,
      showHint: true,
      detentSnap: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Vault Alpha (18-42-07)',
        values: {
          dialOne: 18,
          dialTwo: 42,
          dialThree: 7,
          showHint: true,
          detentSnap: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Cipher Bravo (12-35-50)',
        values: {
          dialOne: 12,
          dialTwo: 35,
          dialThree: 50,
          showHint: true,
          detentSnap: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Blind Challenge (25-10-45)',
        values: {
          dialOne: 25,
          dialTwo: 10,
          dialThree: 45,
          showHint: false,
          detentSnap: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'dialOne',
        label: 'Gate 1 (CW)',
        type: 'range',
        min: 0,
        max: 59,
        step: 1,
      },
      {
        key: 'dialTwo',
        label: 'Gate 2 (CCW)',
        type: 'range',
        min: 0,
        max: 59,
        step: 1,
      },
      {
        key: 'dialThree',
        label: 'Gate 3 (CW)',
        type: 'range',
        min: 0,
        max: 59,
        step: 1,
      },
      { key: 'showHint', label: 'Show Code Hint', type: 'boolean' },
      { key: 'detentSnap', label: '6-Deg Detent Snap', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'combination',
        type: '[number, number, number]',
        defaultValue: '[18, 42, 7]',
        description: 'Three-detent CW-CCW-CW combination tuple required to retract the deadbolt.',
      },
      {
        name: 'showHint',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays the R-L-R combination code badge in the vault header.',
      },
      {
        name: 'detentSnap',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Snaps dial rotation cleanly onto discrete 6-degree mechanical detents.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active tumbler indicator and index pointer.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key resetting tumblers and re-engaging the deadbolt.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer vault frame.',
      },
    ],
    sourceCode: RotarySafeDialSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <RotarySafeDial
          combination={[
            Number(props.dialOne ?? 18),
            Number(props.dialTwo ?? 42),
            Number(props.dialThree ?? 7),
          ]}
          showHint={Boolean(props.showHint ?? true)}
          detentSnap={Boolean(props.detentSnap ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Drag dial CW/CCW or use step buttons · Click Auto Dial to watch 3-tumbler engagement
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<RotarySafeDial\n  combination={[${Number(props.dialOne ?? 18)}, ${Number(
        props.dialTwo ?? 42
      )}, ${Number(props.dialThree ?? 7)}]}\n  showHint={${Boolean(
        props.showHint ?? true
      )}}\n  detentSnap={${Boolean(props.detentSnap ?? true)}}\n  accentColor="${String(
        props.accentColor ?? '#3B82F6'
      )}"\n/>`,
  },

  {
    id: 'analog-vu-console',
    name: 'AnalogVuConsole',
    category: 'mechanical',
    family: 'Analog Metering',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas stereo L/R ballistic needle VU bridge driven by a sub-stepped second-order spring-damper solver, warm tungsten backlit dial scales (-20 to +3 dB), and peak overload LEDs.',
    tags: ['vu-meter', 'ballistic', 'needle', 'canvas', 'analog'],
    supportsReplay: true,
    defaults: {
      waveform: 'program',
      inputDrive: 1.0,
      damping: 0.7,
      backlight: 0.8,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Mastering Console',
        values: {
          waveform: 'program',
          inputDrive: 1.0,
          damping: 0.7,
          backlight: 0.8,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Hot Transient Slam',
        values: {
          waveform: 'pulse-burst',
          inputDrive: 1.3,
          damping: 0.5,
          backlight: 1.0,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Calibrated Tape Floor',
        values: {
          waveform: 'pink-noise',
          inputDrive: 0.8,
          damping: 0.9,
          backlight: 0.4,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'waveform',
        label: 'Test Signal',
        type: 'select',
        options: [
          { label: 'Stereo Program', value: 'program' },
          { label: '1kHz Calibration', value: 'sine-1khz' },
          { label: 'Transient Burst', value: 'pulse-burst' },
          { label: 'Tape Pink Noise', value: 'pink-noise' },
        ],
      },
      {
        key: 'inputDrive',
        label: 'Input Trim Drive',
        type: 'range',
        min: 0.5,
        max: 1.5,
        step: 0.1,
        unit: 'x',
      },
      {
        key: 'damping',
        label: 'Needle Damping (Zeta)',
        type: 'range',
        min: 0.4,
        max: 1.0,
        step: 0.1,
      },
      {
        key: 'backlight',
        label: 'Tungsten Backlight',
        type: 'range',
        min: 0.2,
        max: 1.0,
        step: 0.2,
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'waveform',
        type: "'program' | 'sine-1khz' | 'pulse-burst' | 'pink-noise'",
        defaultValue: "'program'",
        description: 'Synthetic stereo test waveform driving L/R ballistic meters.',
      },
      {
        name: 'inputDrive',
        type: 'number',
        defaultValue: '1.0',
        description: 'Gain trim multiplier shifting needle deflection and peak LED trips.',
      },
      {
        name: 'damping',
        type: 'number',
        defaultValue: '0.7',
        description: 'Second-order spring damping ratio controlling needle overshoot.',
      },
      {
        name: 'backlight',
        type: 'number',
        defaultValue: '0.8',
        description: 'Warm tungsten illumination level across the recessed meter faceplates.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent highlight color for active waveform mode controls.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key resetting signal phase and peak LED holds.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer rack chassis.',
      },
    ],
    sourceCode: AnalogVuConsoleSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <AnalogVuConsole
          waveform={(props.waveform as VuWaveformId) ?? 'program'}
          inputDrive={Number(props.inputDrive ?? 1.0)}
          damping={Number(props.damping ?? 0.7)}
          backlight={Number(props.backlight ?? 0.8)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Switch synthetic signals or tune damping zeta to test needle overshoot and Peak +3 dB LEDs
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<AnalogVuConsole\n  waveform="${String(props.waveform ?? 'program')}"\n  inputDrive={${Number(props.inputDrive ?? 1.0)}}\n  damping={${Number(props.damping ?? 0.7)}}\n  backlight={${Number(props.backlight ?? 0.8)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'chronograph-watch',
    name: 'ChronographWatch',
    category: 'mechanical',
    family: 'Horology & Timepieces',
    engine: 'svg',
    isNew: true,
    summary:
      'Skeletonized SVG mechanical chronograph dial featuring exposed meshing gears, oscillating balance wheel with ruby chatons, 30m/12h sub-dials, clickable case pushers, and lap split telemetry.',
    tags: ['chronograph', 'horology', 'watch', 'svg', 'gears'],
    supportsReplay: true,
    defaults: {
      autoStart: true,
      showSkeleton: true,
      smoothSweep: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'High-Beat Skeleton',
        values: {
          autoStart: true,
          showSkeleton: true,
          smoothSweep: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: '5 Hz Mechanical Tick',
        values: {
          autoStart: true,
          showSkeleton: true,
          smoothSweep: false,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Stealth Matte Dial',
        values: {
          autoStart: false,
          showSkeleton: false,
          smoothSweep: true,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'autoStart', label: 'Auto Start', type: 'boolean' },
      { key: 'showSkeleton', label: 'Skeleton Gear Train', type: 'boolean' },
      { key: 'smoothSweep', label: 'Smooth High-Beat Sweep', type: 'boolean' },
      { key: 'accentColor', label: 'Hand Accent', type: 'color' },
    ],
    propDocs: [
      {
        name: 'autoStart',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Begins chronograph timing sweep automatically on mount and replay.',
      },
      {
        name: 'showSkeleton',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Exposes the rotating barrel, center gear train, and oscillating balance wheel.',
      },
      {
        name: 'smoothSweep',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Uses continuous 60 FPS sweep vs stepped 5 Hz mechanical escapement ticks.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for the central chronograph hand and minute sub-hand.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key resetting elapsed chronometry and recorded lap splits.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer timepiece housing.',
      },
    ],
    sourceCode: ChronographWatchSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ChronographWatch
          autoStart={Boolean(props.autoStart ?? true)}
          showSkeleton={Boolean(props.showSkeleton ?? true)}
          smoothSweep={Boolean(props.smoothSweep ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click the 2h/4h watch case pushers or rail buttons to Start/Stop, log Lap splits, or Reset
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ChronographWatch\n  autoStart={${Boolean(props.autoStart ?? true)}}\n  showSkeleton={${Boolean(props.showSkeleton ?? true)}}\n  smoothSweep={${Boolean(props.smoothSweep ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'patch-bay-matrix',
    name: 'PatchBayMatrix',
    category: 'mechanical',
    family: 'Modular Hardware',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive Eurorack modular synthesizer patch bay (LFO/VCO/NOISE/ENV outputs to PITCH/CUTOFF/AMP/PAN inputs) with clickable jack pairs, gravity-curved Bezier cables, and live SVG modulation scope.',
    tags: ['eurorack', 'patch-bay', 'synth', 'svg', 'cables'],
    supportsReplay: true,
    defaults: {
      presetPatch: 'harmonic',
      cableSag: 60,
      modSpeed: 1.0,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Lead FM',
        values: {
          presetPatch: 'harmonic',
          cableSag: 60,
          modSpeed: 1.0,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Wobble Filter',
        values: {
          presetPatch: 'filter-sweep',
          cableSag: 40,
          modSpeed: 1.5,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Chaos Sample & Hold',
        values: {
          presetPatch: 'chaos-drift',
          cableSag: 90,
          modSpeed: 2.0,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'presetPatch',
        label: 'Patch Routing',
        type: 'select',
        options: [
          { label: 'Lead FM', value: 'harmonic' },
          { label: 'Wobble LPF', value: 'filter-sweep' },
          { label: 'Chaos S&H', value: 'chaos-drift' },
        ],
      },
      {
        key: 'cableSag',
        label: 'Cable Gravity Sag',
        type: 'range',
        min: 20,
        max: 100,
        step: 10,
        unit: 'px',
      },
      {
        key: 'modSpeed',
        label: 'Clock Rate',
        type: 'range',
        min: 0.5,
        max: 2.5,
        step: 0.5,
        unit: 'x',
      },
      { key: 'accentColor', label: 'Scope Accent', type: 'color' },
    ],
    propDocs: [
      {
        name: 'presetPatch',
        type: "'harmonic' | 'filter-sweep' | 'chaos-drift'",
        defaultValue: "'harmonic'",
        description: 'Initial cable routing configuration connecting CV outputs to inputs.',
      },
      {
        name: 'cableSag',
        type: 'number',
        defaultValue: '60',
        description: 'Vertical Bezier droop tension simulating gravity on patch cords.',
      },
      {
        name: 'modSpeed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Master oscillation frequency multiplier for the live modulation scope.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color of the live SVG modulation trace and armed jack highlight.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key restoring the active preset patch cable layout.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer 28HP Eurorack panel.',
      },
    ],
    sourceCode: PatchBayMatrixSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <PatchBayMatrix
          presetPatch={(props.presetPatch as PatchPresetId) ?? 'harmonic'}
          cableSag={Number(props.cableSag ?? 60)}
          modSpeed={Number(props.modSpeed ?? 1.0)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click an Output jack then an Input jack to patch · Click any cord or Input jack to unplug
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<PatchBayMatrix\n  presetPatch="${String(props.presetPatch ?? 'harmonic')}"\n  cableSag={${Number(props.cableSag ?? 60)}}\n  modSpeed={${Number(props.modSpeed ?? 1.0)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'mechanical-counter-wheel',
    name: 'MechanicalCounterWheel',
    category: 'mechanical',
    family: 'Precision Locks',
    engine: 'css-3d',
    isNew: true,
    summary:
      'CSS 3D cylindrical 6-drum rolling odometer counter with monotonic forward carry-over reel physics, cast-steel recessed aperture shading, and +1 / +10 / +100 / Auto-Run / Reset actuators.',
    tags: ['odometer', 'counter', 'drums', 'css-3d', 'mechanical'],
    supportsReplay: true,
    defaults: {
      initialValue: 899,
      autoRun: false,
      drumSpeedMs: 300,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Carry-Over 000899',
        values: {
          initialValue: 899,
          autoRun: false,
          drumSpeedMs: 300,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Speed Auto Run',
        values: {
          initialValue: 1995,
          autoRun: true,
          drumSpeedMs: 200,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Heavy Industrial',
        values: {
          initialValue: 42,
          autoRun: false,
          drumSpeedMs: 450,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'initialValue',
        label: 'Start Register',
        type: 'range',
        min: 0,
        max: 9999,
        step: 1,
      },
      {
        key: 'drumSpeedMs',
        label: 'Drum Roll Speed',
        type: 'range',
        min: 150,
        max: 600,
        step: 50,
        unit: 'ms',
      },
      { key: 'autoRun', label: 'Auto-Run Reels', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'initialValue',
        type: 'number',
        defaultValue: '899',
        description: 'Starting integer counter value placed on the 6 cylindrical drums.',
      },
      {
        name: 'autoRun',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Continuously steps the units wheel to demonstrate carry-over propagation.',
      },
      {
        name: 'drumSpeedMs',
        type: 'number',
        defaultValue: '300',
        description: 'CSS 3D rotational transition duration per detent in milliseconds.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for the Auto-Run button and aperture index pointers.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key resetting the register back to initialValue.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer totalizer frame.',
      },
    ],
    sourceCode: MechanicalCounterWheelSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <MechanicalCounterWheel
          initialValue={Number(props.initialValue ?? 899)}
          autoRun={Boolean(props.autoRun ?? false)}
          drumSpeedMs={Number(props.drumSpeedMs ?? 300)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click +1 from 000899 to watch 3-wheel simultaneous carry-over rotation, or toggle Auto-Run
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<MechanicalCounterWheel\n  initialValue={${Number(props.initialValue ?? 899)}}\n  autoRun={${Boolean(props.autoRun ?? false)}}\n  drumSpeedMs={${Number(props.drumSpeedMs ?? 300)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'flip-dot-matrix',
    name: 'FlipDotMatrix',
    category: 'mechanical',
    family: 'Electromechanical Displays',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 28x12 electromechanical flip-dot panel where 336 circular magnetic discs pivot along 45-degree diagonal hinges between dark matte and glowing amber/cobalt faces on marquee, wave, or pointer brush swipe.',
    tags: ['flip-dot', 'matrix', 'canvas', 'marquee', 'electromechanical'],
    supportsReplay: true,
    defaults: {
      mode: 'marquee',
      faceTheme: 'amber',
      flipSpeed: 1.0,
      scrollSpeed: 8,
      marqueeText: 'KINETIKA LAB 07',
    },
    presets: [
      {
        label: 'Amber Marquee',
        values: {
          mode: 'marquee',
          faceTheme: 'amber',
          flipSpeed: 1.0,
          scrollSpeed: 8,
          marqueeText: 'KINETIKA LAB 07',
        },
      },
      {
        label: 'Cobalt Wave Field',
        values: {
          mode: 'wave',
          faceTheme: 'cobalt',
          flipSpeed: 1.5,
          scrollSpeed: 12,
          marqueeText: 'SYSTEM ONLINE',
        },
      },
      {
        label: 'Interactive Brush Pad',
        values: {
          mode: 'brush',
          faceTheme: 'amber',
          flipSpeed: 0.75,
          scrollSpeed: 6,
          marqueeText: 'DRAW MATRIX',
        },
      },
    ],
    controls: [
      {
        key: 'mode',
        label: 'Display Mode',
        type: 'select',
        options: [
          { label: 'Marquee Scroll', value: 'marquee' },
          { label: 'Diagonal Wave', value: 'wave' },
          { label: 'Pointer Brush', value: 'brush' },
        ],
      },
      {
        key: 'faceTheme',
        label: 'Disc Face Tone',
        type: 'select',
        options: [
          { label: 'Fluorescent Amber', value: 'amber' },
          { label: 'Electric Cobalt', value: 'cobalt' },
        ],
      },
      {
        key: 'flipSpeed',
        label: 'Disc Flip Speed',
        type: 'range',
        min: 0.5,
        max: 2.0,
        step: 0.25,
        unit: 'x',
      },
      {
        key: 'scrollSpeed',
        label: 'Marquee Scroll Rate',
        type: 'range',
        min: 4,
        max: 16,
        step: 2,
        unit: 'col/s',
      },
      {
        key: 'marqueeText',
        label: 'Marquee Message',
        type: 'text',
        placeholder: 'KINETIKA LAB 07',
      },
    ],
    propDocs: [
      {
        name: 'mode',
        type: "'marquee' | 'wave' | 'brush'",
        defaultValue: "'marquee'",
        description: 'Switches between scrolling bitmap text, wave interference, and swipe painting.',
      },
      {
        name: 'faceTheme',
        type: "'amber' | 'cobalt'",
        defaultValue: "'amber'",
        description: 'Color coating of the energized front side of each flip disc.',
      },
      {
        name: 'flipSpeed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Spring-actuated diagonal flip angular velocity multiplier.',
      },
      {
        name: 'scrollSpeed',
        type: 'number',
        defaultValue: '8',
        description: 'Horizontal scroll velocity in columns per second for Marquee mode.',
      },
      {
        name: 'marqueeText',
        type: 'string',
        defaultValue: "'KINETIKA LAB 07'",
        description: 'Alphanumeric text encoded into the 5x7 bitmap marquee.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key resetting disc hinge angles and scroll phase.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer flip-dot housing.',
      },
    ],
    sourceCode: FlipDotMatrixSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <FlipDotMatrix
          mode={(props.mode as FlipDotMode) ?? 'marquee'}
          faceTheme={(props.faceTheme as FlipDotFaceTheme) ?? 'amber'}
          flipSpeed={Number(props.flipSpeed ?? 1.0)}
          scrollSpeed={Number(props.scrollSpeed ?? 8)}
          marqueeText={String(props.marqueeText ?? 'KINETIKA LAB 07')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Swipe across the 28x12 disc grid to flip magnetic tiles, or switch between Marquee, Wave, and Brush
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<FlipDotMatrix\n  mode="${String(props.mode ?? 'marquee')}"\n  faceTheme="${String(props.faceTheme ?? 'amber')}"\n  flipSpeed={${Number(props.flipSpeed ?? 1.0)}}\n  scrollSpeed={${Number(props.scrollSpeed ?? 8)}}\n  marqueeText="${String(props.marqueeText ?? 'KINETIKA LAB 07')}"\n/>`,
  },
];
