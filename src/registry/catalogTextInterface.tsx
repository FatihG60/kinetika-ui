import type { ComponentEntry } from '../types/studio';

import { GlitchText } from '../components/kit/text/GlitchText';
import { ParticleText } from '../components/kit/text/ParticleText';
import { TextPath } from '../components/kit/text/TextPath';
import type { TextPathShape } from '../components/kit/text/TextPath';
import { AnimatedList } from '../components/kit/interface/AnimatedList';
import { SignaturePad } from '../components/kit/interface/SignaturePad';
import { PipelineFlow } from '../components/kit/interface/PipelineFlow';
import { InstrumentDial } from '../components/kit/interface/InstrumentDial';

import GlitchTextSource from '../components/kit/text/GlitchText.tsx?raw';
import ParticleTextSource from '../components/kit/text/ParticleText.tsx?raw';
import TextPathSource from '../components/kit/text/TextPath.tsx?raw';
import AnimatedListSource from '../components/kit/interface/AnimatedList.tsx?raw';
import SignaturePadSource from '../components/kit/interface/SignaturePad.tsx?raw';
import PipelineFlowSource from '../components/kit/interface/PipelineFlow.tsx?raw';
import InstrumentDialSource from '../components/kit/interface/InstrumentDial.tsx?raw';

function escapeAttr(val: string): string {
  return val.replace(/"/g, '\\"');
}

export const TEXT_INTERFACE_CATALOG: ComponentEntry[] = [
  {
    id: 'glitch-text',
    name: 'GlitchText',
    category: 'text',
    family: 'Reveal & Decode',
    engine: 'css-3d',
    isNew: true,
    summary:
      'Multi-layer RGB slice-clip glitch typography with deterministic stepped bursts, 3D tilt jitter, and optional CRT scanline overlay.',
    tags: ['glitch', 'text', 'rgb', 'css-3d', 'scanlines'],
    supportsReplay: true,
    defaults: {
      text: 'SIGNAL // OVERRIDE',
      burstIntervalMs: 2800,
      intensity: 0.8,
      hoverOnly: false,
      scanlines: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Telemetry Burst',
        values: {
          text: 'SIGNAL // OVERRIDE',
          burstIntervalMs: 2800,
          intensity: 0.8,
          hoverOnly: false,
          scanlines: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Voltage Tear',
        values: {
          text: 'KERNEL PANIC 0x04',
          burstIntervalMs: 1400,
          intensity: 1.3,
          hoverOnly: false,
          scanlines: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Hover Triggered',
        values: {
          text: 'HOVER TO CORRUPT',
          burstIntervalMs: 4400,
          intensity: 0.5,
          hoverOnly: true,
          scanlines: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'text', label: 'Headline Text', type: 'text', placeholder: 'Display headline...' },
      {
        key: 'burstIntervalMs',
        label: 'Burst Cadence',
        type: 'range',
        min: 1000,
        max: 6000,
        step: 200,
        unit: 'ms',
      },
      {
        key: 'intensity',
        label: 'Glitch Intensity',
        type: 'range',
        min: 0.2,
        max: 1.4,
        step: 0.1,
      },
      { key: 'hoverOnly', label: 'Hover Trigger Only', type: 'boolean' },
      { key: 'scanlines', label: 'CRT Scanlines', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Channel', type: 'color' },
    ],
    propDocs: [
      {
        name: 'text',
        type: 'string',
        defaultValue: "'SIGNAL // OVERRIDE'",
        description: 'Typography rendered across the synchronized chromatic slice layers.',
      },
      {
        name: 'burstIntervalMs',
        type: 'number',
        defaultValue: '2800',
        description: 'Milliseconds between automatic stepped glitch bursts.',
      },
      {
        name: 'intensity',
        type: 'number',
        defaultValue: '0.8',
        description: 'Multiplier controlling slice offset, skew angle, and 3D jitter.',
      },
      {
        name: 'hoverOnly',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Suppresses timed bursts so glitching triggers only on hover or focus.',
      },
      {
        name: 'scanlines',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Overlays crisp 2px alternating horizontal scanlines over the text box.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color used for the primary chromatic slice and horizontal tear flash.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to immediately trigger a fresh glitch burst.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Additional utility classes applied to the outer typography wrapper.',
      },
    ],
    sourceCode: GlitchTextSource,
    renderPreview: (props, replayKey) => (
      <div className="flex min-h-[320px] w-full flex-col items-center justify-center rounded-lg border border-[#1E2230] bg-[#0B0D13] px-8 py-12 text-center">
        <GlitchText
          text={String(props.text ?? 'SIGNAL // OVERRIDE')}
          burstIntervalMs={Number(props.burstIntervalMs ?? 2800)}
          intensity={Number(props.intensity ?? 0.8)}
          hoverOnly={Boolean(props.hoverOnly ?? false)}
          scanlines={Boolean(props.scanlines ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
          className="font-mono text-3xl font-bold tracking-tight text-[#ECEEF2] sm:text-5xl"
        />
        <p className="mt-5 font-mono text-[11px] text-[#636875]">
          {Boolean(props.hoverOnly ?? false)
            ? 'Hover text or press Replay (R) to fire RGB slice burst'
            : 'Timed RGB slice bursts active — hover or press R to trigger'}
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<GlitchText\n  text="${escapeAttr(String(props.text ?? 'SIGNAL // OVERRIDE'))}"\n  burstIntervalMs={${Number(props.burstIntervalMs ?? 2800)}}\n  intensity={${Number(props.intensity ?? 0.8)}}\n  hoverOnly={${Boolean(props.hoverOnly ?? false)}}\n  scanlines={${Boolean(props.scanlines ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  className="font-mono text-4xl font-bold tracking-tight text-[#ECEEF2]"\n/>`,
  },

  {
    id: 'particle-text',
    name: 'ParticleText',
    category: 'text',
    family: 'Interactive & Physics',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D offscreen-rasterized particle text cloud assembled by Hooke springs that scatter around the pointer and reform dynamically.',
    tags: ['particles', 'text', 'canvas', 'spring', 'physics'],
    supportsReplay: true,
    defaults: {
      text: 'KINETIKA',
      particleSize: 2.2,
      densityGap: 4,
      repelRadius: 90,
      springStiffness: 0.08,
      baseColor: '#ECEEF2',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
    },
    presets: [
      {
        label: 'Precision Lattice',
        values: {
          text: 'KINETIKA',
          particleSize: 2.2,
          densityGap: 4,
          repelRadius: 90,
          springStiffness: 0.08,
          baseColor: '#ECEEF2',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
        },
      },
      {
        label: 'Dense Nebula',
        values: {
          text: 'PHYSICS',
          particleSize: 1.6,
          densityGap: 3,
          repelRadius: 130,
          springStiffness: 0.05,
          baseColor: '#9499A6',
          accentColor: '#60A5FA',
          backgroundColor: '#090B10',
        },
      },
      {
        label: 'Coarse Snap',
        values: {
          text: 'VECTOR',
          particleSize: 3.2,
          densityGap: 6,
          repelRadius: 70,
          springStiffness: 0.14,
          baseColor: '#ECEEF2',
          accentColor: '#22C55E',
          backgroundColor: '#0A0B0E',
        },
      },
    ],
    controls: [
      { key: 'text', label: 'Display Word', type: 'text', placeholder: 'KINETIKA' },
      {
        key: 'particleSize',
        label: 'Particle Size',
        type: 'range',
        min: 1.2,
        max: 4.0,
        step: 0.2,
        unit: 'px',
      },
      { key: 'densityGap', label: 'Sampling Gap', type: 'range', min: 3, max: 9, step: 1, unit: 'px' },
      {
        key: 'repelRadius',
        label: 'Repel Radius',
        type: 'range',
        min: 40,
        max: 180,
        step: 10,
        unit: 'px',
      },
      {
        key: 'springStiffness',
        label: 'Spring Stiffness',
        type: 'range',
        min: 0.03,
        max: 0.2,
        step: 0.01,
      },
      { key: 'baseColor', label: 'Settled Color', type: 'color' },
      { key: 'accentColor', label: 'Displaced Accent', type: 'color' },
      { key: 'backgroundColor', label: 'Canvas Fill', type: 'color' },
    ],
    propDocs: [
      {
        name: 'text',
        type: 'string',
        defaultValue: "'KINETIKA'",
        description: 'Word rasterized on an offscreen canvas to generate particle coordinates.',
      },
      {
        name: 'particleSize',
        type: 'number',
        defaultValue: '2.2',
        description: 'Base diameter of each particle dot in CSS pixels.',
      },
      {
        name: 'densityGap',
        type: 'number',
        defaultValue: '4',
        description: 'Pixel sampling stride across the offscreen glyph alpha mask.',
      },
      {
        name: 'repelRadius',
        type: 'number',
        defaultValue: '90',
        description: 'Pointer interaction radius scattering particles radially.',
      },
      {
        name: 'springStiffness',
        type: 'number',
        defaultValue: '0.08',
        description: 'Restoring spring constant pulling scattered dots back to glyph targets.',
      },
      {
        name: 'baseColor',
        type: 'string',
        defaultValue: "'#ECEEF2'",
        description: 'Hex color for settled particles at rest.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Hex color blended onto displaced particles and pointer field ring.',
      },
      {
        name: 'backgroundColor',
        type: 'string',
        defaultValue: "'#0A0B0E'",
        description: 'Opaque canvas background fill color.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to re-scatter particles into a fresh spring assembly.',
      },
    ],
    sourceCode: ParticleTextSource,
    renderPreview: (props, replayKey) => (
      <div className="relative h-[380px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <ParticleText
          text={String(props.text ?? 'KINETIKA')}
          particleSize={Number(props.particleSize ?? 2.2)}
          densityGap={Number(props.densityGap ?? 4)}
          repelRadius={Number(props.repelRadius ?? 90)}
          springStiffness={Number(props.springStiffness ?? 0.08)}
          baseColor={String(props.baseColor ?? '#ECEEF2')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          replayKey={replayKey}
        />
        <div className="pointer-events-none absolute right-4 bottom-3 left-4 flex items-center justify-between font-mono text-[10.5px] text-[#636875]">
          <span>MOVE OR CLICK INSIDE FRAME TO SCATTER</span>
          <span>REPLAY (R) TO RE-ASSEMBLE</span>
        </div>
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[380px] w-full overflow-hidden rounded-lg">\n  <ParticleText\n    text="${escapeAttr(String(props.text ?? 'KINETIKA'))}"\n    particleSize={${Number(props.particleSize ?? 2.2)}}\n    densityGap={${Number(props.densityGap ?? 4)}}\n    repelRadius={${Number(props.repelRadius ?? 90)}}\n    springStiffness={${Number(props.springStiffness ?? 0.08)}}\n    baseColor="${String(props.baseColor ?? '#ECEEF2')}"\n    accentColor="${String(props.accentColor ?? '#3B82F6')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n  />\n</div>`,
  },

  {
    id: 'text-path',
    name: 'TextPath',
    category: 'text',
    family: 'Kinetic & 3D',
    engine: 'svg',
    isNew: true,
    summary:
      'Curved SVG textPath kinetic typography gliding smoothly along wave, closed orbit, or architectural arch splines with hover deceleration.',
    tags: ['svg', 'textpath', 'curve', 'kinetic', 'spline'],
    supportsReplay: false,
    defaults: {
      text: 'KINETIC VECTOR TYPOGRAPHY',
      pathShape: 'wave',
      speed: 1.0,
      fontSize: 22,
      repeatCount: 3,
      slowOnHover: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Harmonic Wave',
        values: {
          text: 'KINETIC VECTOR TYPOGRAPHY',
          pathShape: 'wave',
          speed: 1.0,
          fontSize: 22,
          repeatCount: 3,
          slowOnHover: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Orbital Telemetry',
        values: {
          text: 'PRECISION MOTION ENGINE',
          pathShape: 'orbit',
          speed: 1.4,
          fontSize: 18,
          repeatCount: 4,
          slowOnHover: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Monumental Arch',
        values: {
          text: 'ARCHITECTURAL SPLINE',
          pathShape: 'arch',
          speed: 0.6,
          fontSize: 26,
          repeatCount: 2,
          slowOnHover: true,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'text', label: 'Path Phrase', type: 'text', placeholder: 'Kinetic phrase...' },
      {
        key: 'pathShape',
        label: 'Spline Shape',
        type: 'select',
        options: [
          { label: 'Harmonic Wave', value: 'wave' },
          { label: 'Closed Orbit', value: 'orbit' },
          { label: 'Arch Span', value: 'arch' },
        ],
      },
      { key: 'speed', label: 'Glide Speed', type: 'range', min: 0.2, max: 2.8, step: 0.2, unit: 'x' },
      { key: 'fontSize', label: 'Type Size', type: 'range', min: 14, max: 32, step: 2, unit: 'px' },
      { key: 'repeatCount', label: 'Phrase Count', type: 'range', min: 1, max: 6, step: 1 },
      { key: 'slowOnHover', label: 'Slow on Hover', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'text',
        type: 'string',
        defaultValue: "'KINETIC VECTOR TYPOGRAPHY'",
        description: 'Phrase tiled and scrolled continuously along the SVG path.',
      },
      {
        name: 'pathShape',
        type: "'wave' | 'orbit' | 'arch'",
        defaultValue: "'wave'",
        description: 'Selects sinusoidal wave, continuous closed ellipse orbit, or arch curve.',
      },
      {
        name: 'speed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Velocity multiplier along the spline arc length.',
      },
      {
        name: 'fontSize',
        type: 'number',
        defaultValue: '22',
        description: 'Typography scale in SVG user units.',
      },
      {
        name: 'repeatCount',
        type: 'number',
        defaultValue: '3',
        description: 'Number of phrase instances distributed cleanly across the curve.',
      },
      {
        name: 'slowOnHover',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Smoothly damps travel speed while the pointer hovers the SVG stage.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color for spline anchor nodes and phrase delimiters.',
      },
    ],
    sourceCode: TextPathSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-3xl py-4">
        <TextPath
          text={String(props.text ?? 'KINETIC VECTOR TYPOGRAPHY')}
          pathShape={(props.pathShape as TextPathShape) ?? 'wave'}
          speed={Number(props.speed ?? 1.0)}
          fontSize={Number(props.fontSize ?? 22)}
          repeatCount={Number(props.repeatCount ?? 3)}
          slowOnHover={Boolean(props.slowOnHover ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<TextPath\n  text="${escapeAttr(String(props.text ?? 'KINETIC VECTOR TYPOGRAPHY'))}"\n  pathShape="${String(props.pathShape ?? 'wave')}"\n  speed={${Number(props.speed ?? 1.0)}}\n  fontSize={${Number(props.fontSize ?? 22)}}\n  repeatCount={${Number(props.repeatCount ?? 3)}}\n  slowOnHover={${Boolean(props.slowOnHover ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'animated-list',
    name: 'AnimatedList',
    category: 'interface',
    family: 'Cards & Widgets',
    engine: 'physics',
    isNew: true,
    summary:
      'Staggered live telemetry event stream with damped spring enter/reflow physics, top/bottom gradient fade masks, and manual event injection.',
    tags: ['list', 'stream', 'telemetry', 'spring', 'physics'],
    supportsReplay: false,
    defaults: {
      maxVisible: 5,
      intervalMs: 1800,
      autoStream: true,
      showControls: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Live Cluster Feed',
        values: {
          maxVisible: 5,
          intervalMs: 1800,
          autoStream: true,
          showControls: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Frequency Log',
        values: {
          maxVisible: 6,
          intervalMs: 1000,
          autoStream: true,
          showControls: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Manual Audit Queue',
        values: {
          maxVisible: 4,
          intervalMs: 2800,
          autoStream: false,
          showControls: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      { key: 'maxVisible', label: 'Visible Rows', type: 'range', min: 3, max: 8, step: 1 },
      {
        key: 'intervalMs',
        label: 'Stream Interval',
        type: 'range',
        min: 600,
        max: 4000,
        step: 200,
        unit: 'ms',
      },
      { key: 'autoStream', label: 'Auto Stream', type: 'boolean' },
      { key: 'showControls', label: 'Show Header Controls', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'items',
        type: 'AnimatedListItem[]',
        defaultValue: 'DEFAULT_LIST_EVENTS',
        description: 'Pool of structured telemetry event templates cycled into the stream.',
      },
      {
        name: 'maxVisible',
        type: 'number',
        defaultValue: '5',
        description: 'Maximum number of active stacked cards visible in the masked viewport.',
      },
      {
        name: 'intervalMs',
        type: 'number',
        defaultValue: '1800',
        description: 'Delay in milliseconds between incoming live stream events.',
      },
      {
        name: 'autoStream',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Starts automatic event ingestion immediately on mount.',
      },
      {
        name: 'showControls',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays Pause/Resume and Add Event controls in the header.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent color for leading row border, live pulse indicator, and metric values.',
      },
    ],
    sourceCode: AnimatedListSource,
    renderPreview: (props) => (
      <div className="flex w-full items-center justify-center py-2">
        <AnimatedList
          maxVisible={Number(props.maxVisible ?? 5)}
          intervalMs={Number(props.intervalMs ?? 1800)}
          autoStream={Boolean(props.autoStream ?? true)}
          showControls={Boolean(props.showControls ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<AnimatedList\n  maxVisible={${Number(props.maxVisible ?? 5)}}\n  intervalMs={${Number(props.intervalMs ?? 1800)}}\n  autoStream={${Boolean(props.autoStream ?? true)}}\n  showControls={${Boolean(props.showControls ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'signature-pad',
    name: 'SignaturePad',
    category: 'interface',
    family: 'Data & Media',
    engine: 'svg',
    isNew: true,
    summary:
      'Velocity-sensitive calligraphic SVG signature pad computing tapered Bezier ink ribbons with Undo, Clear, animated Replay, and Copy SVG Path.',
    tags: ['signature', 'svg', 'calligraphy', 'draw', 'pad'],
    supportsReplay: true,
    defaults: {
      strokeWidth: 3.2,
      smoothing: 0.65,
      penColor: '#ECEEF2',
      accentColor: '#3B82F6',
      showToolbar: true,
    },
    presets: [
      {
        label: 'Fountain Nib',
        values: {
          strokeWidth: 3.2,
          smoothing: 0.65,
          penColor: '#ECEEF2',
          accentColor: '#3B82F6',
          showToolbar: true,
        },
      },
      {
        label: 'Broad Ink Brush',
        values: {
          strokeWidth: 4.6,
          smoothing: 0.85,
          penColor: '#60A5FA',
          accentColor: '#3B82F6',
          showToolbar: true,
        },
      },
      {
        label: 'Fine Technical Pen',
        values: {
          strokeWidth: 2.2,
          smoothing: 0.35,
          penColor: '#ECEEF2',
          accentColor: '#22C55E',
          showToolbar: true,
        },
      },
    ],
    controls: [
      {
        key: 'strokeWidth',
        label: 'Nib Thickness',
        type: 'range',
        min: 1.4,
        max: 6.0,
        step: 0.2,
        unit: 'px',
      },
      {
        key: 'smoothing',
        label: 'Velocity Smoothing',
        type: 'range',
        min: 0.1,
        max: 0.95,
        step: 0.05,
      },
      { key: 'showToolbar', label: 'Show Toolbar', type: 'boolean' },
      { key: 'penColor', label: 'Ink Color', type: 'color' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'strokeWidth',
        type: 'number',
        defaultValue: '3.2',
        description: 'Base calligraphic nib width modulated inversely by pointer velocity.',
      },
      {
        name: 'smoothing',
        type: 'number',
        defaultValue: '0.65',
        description: 'Exponential smoothing factor applied to pointer coordinates and velocity.',
      },
      {
        name: 'penColor',
        type: 'string',
        defaultValue: "'#ECEEF2'",
        description: 'Fill color of generated calligraphic SVG paths.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active replay stroke and toolbar actions.',
      },
      {
        name: 'showToolbar',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders Undo, Clear, Replay, and Copy SVG Path action controls.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to trigger animated stroke-by-stroke replay.',
      },
    ],
    sourceCode: SignaturePadSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full items-center justify-center py-2">
        <SignaturePad
          strokeWidth={Number(props.strokeWidth ?? 3.2)}
          smoothing={Number(props.smoothing ?? 0.65)}
          penColor={String(props.penColor ?? '#ECEEF2')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          showToolbar={Boolean(props.showToolbar ?? true)}
          replayKey={replayKey}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<SignaturePad\n  strokeWidth={${Number(props.strokeWidth ?? 3.2)}}\n  smoothing={${Number(props.smoothing ?? 0.65)}}\n  penColor="${String(props.penColor ?? '#ECEEF2')}"\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  showToolbar={${Boolean(props.showToolbar ?? true)}}\n/>`,
  },

  {
    id: 'pipeline-flow',
    name: 'PipelineFlow',
    category: 'interface',
    family: 'Product Mockups',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive architectural pipeline DAG (Ingest -> Transform -> Index -> Deploy) with cubic Bezier data pulses, Play/Pause, and node inspector.',
    tags: ['pipeline', 'dag', 'svg', 'architecture', 'nodes'],
    supportsReplay: false,
    defaults: {
      pulseSpeed: 1.0,
      paused: false,
      showMetrics: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Nominal Throughput',
        values: {
          pulseSpeed: 1.0,
          paused: false,
          showMetrics: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Burst Ingestion',
        values: {
          pulseSpeed: 1.8,
          paused: false,
          showMetrics: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Clean Blueprint',
        values: {
          pulseSpeed: 0.6,
          paused: false,
          showMetrics: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      {
        key: 'pulseSpeed',
        label: 'Pulse Speed',
        type: 'range',
        min: 0.2,
        max: 2.6,
        step: 0.2,
        unit: 'x',
      },
      { key: 'paused', label: 'Paused', type: 'boolean' },
      { key: 'showMetrics', label: 'Stage Telemetry', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'pulseSpeed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Speed multiplier for packet pulses traveling along cubic Bezier edges.',
      },
      {
        name: 'paused',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Pauses animated packet flow across pipeline connectors.',
      },
      {
        name: 'showMetrics',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays throughput, p95 latency, and buffer load for the selected stage.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color for moving packet trails, selected stage border, and active edges.',
      },
    ],
    sourceCode: PipelineFlowSource,
    renderPreview: (props) => (
      <div className="flex w-full items-center justify-center py-2">
        <PipelineFlow
          pulseSpeed={Number(props.pulseSpeed ?? 1.0)}
          paused={Boolean(props.paused ?? false)}
          showMetrics={Boolean(props.showMetrics ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<PipelineFlow\n  pulseSpeed={${Number(props.pulseSpeed ?? 1.0)}}\n  paused={${Boolean(props.paused ?? false)}}\n  showMetrics={${Boolean(props.showMetrics ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'instrument-dial',
    name: 'InstrumentDial',
    category: 'interface',
    family: 'Data & Media',
    engine: 'svg',
    isNew: true,
    summary:
      'Tactile rotary precision hardware dial with atan2 radial scrubbing, calibrated ticks, spring needle inertia, and ArrowUp/ArrowDown keyboard support.',
    tags: ['dial', 'knob', 'rotary', 'svg', 'hardware'],
    supportsReplay: false,
    defaults: {
      label: 'GAIN',
      unit: 'dB',
      min: 0,
      max: 100,
      initialValue: 64,
      ticks: 24,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Master Gain',
        values: {
          label: 'GAIN',
          unit: 'dB',
          min: 0,
          max: 100,
          initialValue: 64,
          ticks: 24,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Bipolar Pan / Trim',
        values: {
          label: 'TRIM',
          unit: 'st',
          min: -50,
          max: 50,
          initialValue: 0,
          ticks: 32,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Thermal Throttle',
        values: {
          label: 'LIMIT',
          unit: 'C',
          min: 0,
          max: 120,
          initialValue: 84,
          ticks: 16,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      { key: 'label', label: 'Dial Label', type: 'text', placeholder: 'GAIN' },
      { key: 'unit', label: 'Unit', type: 'text', placeholder: 'dB' },
      { key: 'min', label: 'Minimum', type: 'range', min: -100, max: 0, step: 10 },
      { key: 'max', label: 'Maximum', type: 'range', min: 20, max: 200, step: 10 },
      { key: 'initialValue', label: 'Target Value', type: 'range', min: -100, max: 200, step: 2 },
      { key: 'ticks', label: 'Tick Marks', type: 'range', min: 12, max: 48, step: 4 },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'label',
        type: 'string',
        defaultValue: "'GAIN'",
        description: 'Uppercase hardware parameter label shown above the bezel.',
      },
      {
        name: 'unit',
        type: 'string',
        defaultValue: "'dB'",
        description: 'Unit suffix rendered next to the tabular-nums digital readout.',
      },
      {
        name: 'min',
        type: 'number',
        defaultValue: '0',
        description: 'Minimum sweep bound at -135 degrees.',
      },
      {
        name: 'max',
        type: 'number',
        defaultValue: '100',
        description: 'Maximum sweep bound at +135 degrees.',
      },
      {
        name: 'initialValue',
        type: 'number',
        defaultValue: '64',
        description: 'Initial or externally controlled numeric dial value.',
      },
      {
        name: 'ticks',
        type: 'number',
        defaultValue: '24',
        description: 'Number of radial calibration ticks along the 270-degree bezel.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color for active arc fill, illuminated ticks, and needle tip.',
      },
      {
        name: 'onChange',
        type: '(value: number) => void',
        defaultValue: 'undefined',
        description: 'Callback emitted as the user scrubs or nudges the dial.',
      },
    ],
    sourceCode: InstrumentDialSource,
    renderPreview: (props) => (
      <div className="flex min-h-[320px] w-full flex-col items-center justify-center gap-3 py-4">
        <InstrumentDial
          label={String(props.label ?? 'GAIN')}
          unit={String(props.unit ?? 'dB')}
          min={Number(props.min ?? 0)}
          max={Number(props.max ?? 100)}
          initialValue={Number(props.initialValue ?? 64)}
          ticks={Number(props.ticks ?? 24)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="font-mono text-[11px] text-[#636875]">
          Drag radially around dial or focus and use ArrowUp / ArrowDown
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<InstrumentDial\n  label="${escapeAttr(String(props.label ?? 'GAIN'))}"\n  unit="${escapeAttr(String(props.unit ?? 'dB'))}"\n  min={${Number(props.min ?? 0)}}\n  max={${Number(props.max ?? 100)}}\n  initialValue={${Number(props.initialValue ?? 64)}}\n  ticks={${Number(props.ticks ?? 24)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
