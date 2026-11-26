import React, { useRef } from 'react';
import {
  ArrowUpRight,
  Compass,
  Crosshair,
  Grid,
  Orbit,
  Ruler,
  Scan,
  Sparkles,
} from 'lucide-react';
import type { ComponentEntry } from '../types/studio';

import { TextCube } from '../components/kit/text/TextCube';
import { BlurHighlight, type BlurHighlightMode } from '../components/kit/text/BlurHighlight';
import { SpringLettering } from '../components/kit/text/SpringLettering';
import { AsciiRippleText } from '../components/kit/text/AsciiRippleText';
import { DitherCursor } from '../components/kit/cursors/DitherCursor';
import { DraftingCursor } from '../components/kit/cursors/DraftingCursor';
import { LabelOrbitCursor } from '../components/kit/cursors/LabelOrbitCursor';
import { GyroscopeCursor } from '../components/kit/cursors/GyroscopeCursor';

import TextCubeSource from '../components/kit/text/TextCube.tsx?raw';
import BlurHighlightSource from '../components/kit/text/BlurHighlight.tsx?raw';
import SpringLetteringSource from '../components/kit/text/SpringLettering.tsx?raw';
import AsciiRippleTextSource from '../components/kit/text/AsciiRippleText.tsx?raw';
import DitherCursorSource from '../components/kit/cursors/DitherCursor.tsx?raw';
import DraftingCursorSource from '../components/kit/cursors/DraftingCursor.tsx?raw';
import LabelOrbitCursorSource from '../components/kit/cursors/LabelOrbitCursor.tsx?raw';
import GyroscopeCursorSource from '../components/kit/cursors/GyroscopeCursor.tsx?raw';

function escapeAttr(val: string): string {
  return val.replace(/"/g, '\\"');
}

function parseCubePhrases(raw: unknown): string[] {
  const str = String(raw ?? 'PRECISION | KINETIC | TACTILE | MODULAR');
  const list = str
    .split('|')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return list.length > 0 ? list : ['PRECISION', 'KINETIC', 'TACTILE', 'MODULAR'];
}

const DitherCursorPlayground: React.FC<{ props: Record<string, unknown> }> = ({ props }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const accent = String(props.accentColor ?? '#3B82F6');
  const pixelSize = Number(props.pixelSize ?? 4);
  const brushRadius = Number(props.brushRadius ?? 44);

  return (
    <div
      ref={stageRef}
      className="relative flex h-[420px] w-full flex-col justify-between overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-6 select-none"
      style={{ cursor: 'none' }}
    >
      <DitherCursor
        containerRef={stageRef}
        brushRadius={brushRadius}
        pixelSize={pixelSize}
        decaySpeed={Number(props.decaySpeed ?? 0.06)}
        accentColor={accent}
        showReticle={Boolean(props.showReticle ?? true)}
      />

      <div className="relative z-10 flex items-center justify-between font-mono text-[11px] text-[#636875]">
        <span>BAYER 4X4 ORDERED DITHER // CANVAS 2D</span>
        <span>SWEEP &amp; CLICK INSIDE FRAME</span>
      </div>

      <div className="relative z-10 flex flex-wrap items-center justify-center gap-4 py-6">
        <div className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#0F1117]/85 px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] backdrop-blur-sm">
          <Grid className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
          <span>4x4 Threshold Matrix</span>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#0F1117]/85 px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] backdrop-blur-sm">
          <Sparkles className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
          <span>Click Halftone Pulse</span>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#0F1117]/85 px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] backdrop-blur-sm">
          <Scan className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
          <span>Quantized Fade</span>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-[#1E2230] pt-3 font-mono text-[11px] text-[#636875]">
        <span>Ordered Bayer thresholding dissolves cursor trails into crisp cobalt pixels</span>
        <span className="tabular-nums" style={{ color: accent }}>
          cell={pixelSize}px r={brushRadius}px
        </span>
      </div>
    </div>
  );
};

const DraftingCursorPlayground: React.FC<{ props: Record<string, unknown> }> = ({ props }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const accent = String(props.accentColor ?? '#3B82F6');

  return (
    <div
      ref={stageRef}
      className="relative flex h-[420px] w-full flex-col justify-between overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-6 select-none"
      style={{ cursor: 'none' }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(30,34,48,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(30,34,48,0.6) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      <DraftingCursor
        containerRef={stageRef}
        lineOpacity={Number(props.lineOpacity ?? 0.35)}
        showRulerTicks={Boolean(props.showRulerTicks ?? true)}
        measureOnDrag={Boolean(props.measureOnDrag ?? true)}
        accentColor={accent}
      />

      <div className="relative z-10 flex items-center justify-between font-mono text-[11px] text-[#636875]">
        <span>CAD PRECISION RETICLE // SVG STAGE</span>
        <span>CLICK &amp; DRAG TO MEASURE DELTA</span>
      </div>

      <div className="relative z-10 flex flex-wrap items-center justify-center gap-6 py-6">
        <div className="flex h-24 w-36 flex-col justify-between rounded border border-[#2A2F40] bg-[#0F1117]/80 p-3">
          <div className="flex items-center justify-between font-mono text-[10px] text-[#636875]">
            <span>NODE A</span>
            <Ruler className="h-3 w-3" style={{ color: accent }} strokeWidth={1.5} />
          </div>
          <div className="font-mono text-[11px] text-[#ECEEF2]">144 x 96 px</div>
        </div>

        <div className="flex h-24 w-36 flex-col justify-between rounded border border-dashed border-[#2A2F40] bg-[#0F1117]/80 p-3">
          <div className="flex items-center justify-between font-mono text-[10px] text-[#636875]">
            <span>DATUM B</span>
            <Crosshair className="h-3 w-3" style={{ color: accent }} strokeWidth={1.5} />
          </div>
          <div className="font-mono text-[11px] text-[#9499A6]">Drag span target</div>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-[#1E2230] pt-3 font-mono text-[11px] text-[#636875]">
        <span>Full-stage X/Y guide axes with live drag delta telemetry (dx, dy, dist px)</span>
        <span className="tabular-nums" style={{ color: accent }}>
          drag={Boolean(props.measureOnDrag ?? true) ? 'on' : 'off'}
        </span>
      </div>
    </div>
  );
};

const LabelOrbitCursorPlayground: React.FC<{ props: Record<string, unknown> }> = ({ props }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const accent = String(props.accentColor ?? '#3B82F6');

  return (
    <div
      ref={stageRef}
      className="relative flex h-[420px] w-full flex-col justify-between overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-6 select-none"
      style={{ cursor: 'none' }}
    >
      <LabelOrbitCursor
        containerRef={stageRef}
        label={String(props.label ?? 'EXPLORE • INSPECT •')}
        orbitRadius={Number(props.orbitRadius ?? 38)}
        spinSpeed={Number(props.spinSpeed ?? 1.0)}
        stiffness={Number(props.stiffness ?? 0.18)}
        accentColor={accent}
      />

      <div className="relative z-10 flex items-center justify-between font-mono text-[11px] text-[#636875]">
        <span>ORBITAL TEXTPATH // SPRING BADGE</span>
        <span>HOVER MAGNETIC TARGETS</span>
      </div>

      <div className="relative z-10 flex flex-wrap items-center justify-center gap-4 py-6">
        <button
          type="button"
          data-cursor-magnetic
          data-cursor-label="DEPLOY"
          className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#161922] px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]"
        >
          <Orbit className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
          <span>Launch Orbital</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          data-cursor-magnetic
          data-cursor-label="INSPECT"
          className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#161922] px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]"
        >
          <Scan className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
          <span>Inspect Spec</span>
        </button>

        <div
          data-cursor-label="LOCK TARGET"
          className="flex items-center gap-2 rounded-md border border-dashed border-[#2A2F40] bg-[#0F1117] px-4 py-2.5 font-mono text-[11.5px] text-[#9499A6]"
        >
          <span>Label Override Zone</span>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-[#1E2230] pt-3 font-mono text-[11px] text-[#636875]">
        <span>Orbit expands &amp; accelerates over [data-cursor-magnetic] elements</span>
        <span className="tabular-nums" style={{ color: accent }}>
          r={Number(props.orbitRadius ?? 38)}px
        </span>
      </div>
    </div>
  );
};

const GyroscopeCursorPlayground: React.FC<{ props: Record<string, unknown> }> = ({ props }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const accent = String(props.accentColor ?? '#3B82F6');

  return (
    <div
      ref={stageRef}
      className="relative flex h-[420px] w-full flex-col justify-between overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-6 select-none"
      style={{ cursor: 'none' }}
    >
      <GyroscopeCursor
        containerRef={stageRef}
        size={Number(props.size ?? 52)}
        stiffness={Number(props.stiffness ?? 0.18)}
        tiltSensitivity={Number(props.tiltSensitivity ?? 1.0)}
        accentColor={accent}
        showTelemetry={Boolean(props.showTelemetry ?? true)}
      />

      <div className="relative z-10 flex items-center justify-between font-mono text-[11px] text-[#636875]">
        <span>DUAL-GIMBAL INERTIAL // 3D PHYSICS</span>
        <span>WHIP POINTER TO BANK RINGS</span>
      </div>

      <div className="relative z-10 flex flex-wrap items-center justify-center gap-4 py-6">
        <button
          type="button"
          data-cursor-magnetic
          className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#161922] px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]"
        >
          <Compass className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
          <span>Stabilize Gimbal</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          data-cursor-magnetic
          className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#161922] px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]"
        >
          <Crosshair className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
          <span>Lock Telemetry</span>
        </button>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-[#1E2230] pt-3 font-mono text-[11px] text-[#636875]">
        <span>Counter-coupled 3D rings pitch &amp; roll continuously from cursor velocity</span>
        <span className="tabular-nums" style={{ color: accent }}>
          tilt={Number(props.tiltSensitivity ?? 1.0).toFixed(1)}x
        </span>
      </div>
    </div>
  );
};

export const WAVE3_TEXT_CURSORS_CATALOG: ComponentEntry[] = [
  {
    id: 'text-cube',
    name: 'TextCube',
    category: 'text',
    family: 'Kinetic & 3D',
    engine: 'css-3d',
    isNew: true,
    summary:
      '3D CSS perspective 4-face rotating typography cube flipping smoothly between phrases on timed interval, click, hover, or replay.',
    tags: ['text', 'cube', '3d', 'perspective', 'flip'],
    supportsReplay: true,
    defaults: {
      phrasesText: 'PRECISION | KINETIC | TACTILE | MODULAR',
      intervalMs: 2400,
      flipDurationMs: 650,
      pauseOnHover: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Kinetic Prism',
        values: {
          phrasesText: 'PRECISION | KINETIC | TACTILE | MODULAR',
          intervalMs: 2400,
          flipDurationMs: 650,
          pauseOnHover: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Rapid Telemetry',
        values: {
          phrasesText: 'BUILD OK | 60 FPS | ZERO DEPS | STRICT TS',
          intervalMs: 1400,
          flipDurationMs: 400,
          pauseOnHover: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Editorial Slow',
        values: {
          phrasesText: 'ARCHITECTURE | PERSPECTIVE | DEPTH | MOTION',
          intervalMs: 3600,
          flipDurationMs: 900,
          pauseOnHover: true,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'phrasesText', label: 'Cube Faces (|)', type: 'text', placeholder: 'ONE | TWO | THREE | FOUR' },
      {
        key: 'intervalMs',
        label: 'Flip Interval',
        type: 'range',
        min: 1000,
        max: 5000,
        step: 200,
        unit: 'ms',
      },
      {
        key: 'flipDurationMs',
        label: 'Flip Duration',
        type: 'range',
        min: 250,
        max: 1150,
        step: 50,
        unit: 'ms',
      },
      { key: 'pauseOnHover', label: 'Pause on Hover', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'phrases',
        type: 'string[]',
        defaultValue: "['PRECISION', 'KINETIC', 'TACTILE', 'MODULAR']",
        description: 'Array of phrases mapped seamlessly onto the 4-face 3D rotating cube.',
      },
      {
        name: 'intervalMs',
        type: 'number',
        defaultValue: '2400',
        description: 'Interval in milliseconds between automatic 90-degree flips (0 disables auto-flip).',
      },
      {
        name: 'flipDurationMs',
        type: 'number',
        defaultValue: '650',
        description: 'CSS 3D perspective transition duration in milliseconds.',
      },
      {
        name: 'pauseOnHover',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Pauses interval flips on hover; when false, hovering immediately triggers a flip.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color for active indicator pip, hover border, and progress bar.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to immediately trigger a 3D face rotation.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer prism wrapper.',
      },
    ],
    sourceCode: TextCubeSource,
    renderPreview: (props, replayKey) => (
      <div className="flex min-h-[320px] w-full flex-col items-center justify-center rounded-lg border border-[#1E2230] bg-[#0A0B0E] px-6 py-12 text-center">
        <TextCube
          phrases={parseCubePhrases(props.phrasesText)}
          intervalMs={Number(props.intervalMs ?? 2400)}
          flipDurationMs={Number(props.flipDurationMs ?? 650)}
          pauseOnHover={Boolean(props.pauseOnHover ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-6 font-mono text-[11px] text-[#636875]">
          Click cube face, click pips, or press Replay (R) to flip 90 deg
        </p>
      </div>
    ),
    generateUsage: (props) => {
      const list = parseCubePhrases(props.phrasesText)
        .map((p) => `'${p.replace(/'/g, "\\'")}'`)
        .join(', ');
      return `<TextCube\n  phrases={[${list}]}\n  intervalMs={${Number(props.intervalMs ?? 2400)}}\n  flipDurationMs={${Number(props.flipDurationMs ?? 650)}}\n  pauseOnHover={${Boolean(props.pauseOnHover ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`;
    },
  },

  {
    id: 'blur-highlight',
    name: 'BlurHighlight',
    category: 'text',
    family: 'Reveal & Decode',
    engine: 'css-3d',
    isNew: true,
    summary:
      'Editorial word-by-word typography emerging from soft optical blur and muted contrast into illuminated sharp focus on stagger or hover.',
    tags: ['text', 'blur', 'highlight', 'editorial', 'focus'],
    supportsReplay: true,
    defaults: {
      text: 'Precision motion turns static interface text into tactile physical signal.',
      mode: 'stagger',
      blurPx: 10,
      staggerMs: 90,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Editorial Reveal',
        values: {
          text: 'Precision motion turns static interface text into tactile physical signal.',
          mode: 'stagger',
          blurPx: 10,
          staggerMs: 90,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Optical Hover Rack',
        values: {
          text: 'Sweep across any phrase to pull sharp typography out of soft optical depth.',
          mode: 'hover',
          blurPx: 12,
          staggerMs: 75,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Crisp Typewriter Pulse',
        values: {
          text: 'Zero runtime overhead with hardware composited filter transitions.',
          mode: 'stagger',
          blurPx: 6,
          staggerMs: 45,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'text', label: 'Headline Text', type: 'text', placeholder: 'Editorial phrase...' },
      {
        key: 'mode',
        label: 'Focus Mode',
        type: 'select',
        options: [
          { label: 'Sequential Stagger', value: 'stagger' },
          { label: 'Hover Depth Focus', value: 'hover' },
        ],
      },
      { key: 'blurPx', label: 'Blur Radius', type: 'range', min: 4, max: 20, step: 1, unit: 'px' },
      {
        key: 'staggerMs',
        label: 'Word Stagger',
        type: 'range',
        min: 30,
        max: 210,
        step: 15,
        unit: 'ms',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'text',
        type: 'string',
        defaultValue: "'Precision motion turns...'",
        description: 'Editorial sentence split into individual word focus tokens.',
      },
      {
        name: 'mode',
        type: "'stagger' | 'hover'",
        defaultValue: "'stagger'",
        description: 'Reveals words sequentially on mount/replay or pulls individual words into focus on hover.',
      },
      {
        name: 'blurPx',
        type: 'number',
        defaultValue: '10',
        description: 'Maximum optical Gaussian blur radius for unfocused words in CSS pixels.',
      },
      {
        name: 'staggerMs',
        type: 'number',
        defaultValue: '90',
        description: 'Per-word transition delay in milliseconds during stagger mode.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent glow and active underline color on focused words.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to replay the sequential focus reveal.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional typography scale, weight, and spacing classes.',
      },
    ],
    sourceCode: BlurHighlightSource,
    renderPreview: (props, replayKey) => (
      <div className="flex min-h-[320px] w-full flex-col items-center justify-center rounded-lg border border-[#1E2230] bg-[#0A0B0E] px-8 py-12 text-center">
        <div className="max-w-2xl">
          <BlurHighlight
            text={String(
              props.text ??
                'Precision motion turns static interface text into tactile physical signal.',
            )}
            mode={(props.mode as BlurHighlightMode) ?? 'stagger'}
            blurPx={Number(props.blurPx ?? 10)}
            staggerMs={Number(props.staggerMs ?? 90)}
            accentColor={String(props.accentColor ?? '#3B82F6')}
            replayKey={replayKey}
            className="text-2xl leading-snug font-semibold tracking-tight text-[#ECEEF2] sm:text-3xl"
          />
        </div>
        <p className="mt-6 font-mono text-[11px] text-[#636875]">
          {props.mode === 'hover'
            ? 'Hover words to pull sharp optical rack focus across neighboring tokens'
            : 'Press Replay (R) to re-run stagger reveal, or hover words to highlight'}
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<BlurHighlight\n  text="${escapeAttr(String(props.text ?? 'Precision motion turns static interface text into tactile physical signal.'))}"\n  mode="${String(props.mode ?? 'stagger')}"\n  blurPx={${Number(props.blurPx ?? 10)}}\n  staggerMs={${Number(props.staggerMs ?? 90)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  className="text-3xl font-semibold tracking-tight text-[#ECEEF2]"\n/>`,
  },

  {
    id: 'spring-lettering',
    name: 'SpringLettering',
    category: 'text',
    family: 'Interactive & Physics',
    engine: 'physics',
    isNew: true,
    summary:
      'Zero-rerender RAF spring-physics lettering with per-character hover lift, volume-preserving squash & stretch, and click wave impulses.',
    tags: ['text', 'spring', 'physics', 'bounce', 'squash'],
    supportsReplay: true,
    defaults: {
      text: 'SPRING LETTERING',
      stiffness: 280,
      damping: 14,
      liftHeight: 24,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Elastic Bounce',
        values: {
          text: 'SPRING LETTERING',
          stiffness: 280,
          damping: 14,
          liftHeight: 24,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Underdamped Snap',
        values: {
          text: 'KINETIC IMPULSE',
          stiffness: 420,
          damping: 8,
          liftHeight: 34,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Heavy Viscous',
        values: {
          text: 'TACTILE WEIGHT',
          stiffness: 160,
          damping: 22,
          liftHeight: 16,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'text', label: 'Headline Text', type: 'text', placeholder: 'SPRING LETTERING' },
      { key: 'stiffness', label: 'Spring Stiffness', type: 'range', min: 100, max: 480, step: 20 },
      { key: 'damping', label: 'Damping', type: 'range', min: 6, max: 30, step: 2 },
      { key: 'liftHeight', label: 'Lift Height', type: 'range', min: 8, max: 44, step: 2, unit: 'px' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'text',
        type: 'string',
        defaultValue: "'SPRING LETTERING'",
        description: 'Headline rendered into independent spring-simulated character spans.',
      },
      {
        name: 'stiffness',
        type: 'number',
        defaultValue: '280',
        description: 'Hooke restoring spring constant controlling oscillation speed.',
      },
      {
        name: 'damping',
        type: 'number',
        defaultValue: '14',
        description: 'Velocity damping coefficient controlling bounce decay.',
      },
      {
        name: 'liftHeight',
        type: 'number',
        defaultValue: '24',
        description: 'Peak vertical upward lift in CSS pixels under pointer hover.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color blended onto energized characters during peak excursion.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to launch a staggered wave impulse across the headline.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional typography utility classes.',
      },
    ],
    sourceCode: SpringLetteringSource,
    renderPreview: (props, replayKey) => (
      <div className="flex min-h-[320px] w-full flex-col items-center justify-center rounded-lg border border-[#1E2230] bg-[#0A0B0E] px-8 py-12 text-center">
        <SpringLettering
          text={String(props.text ?? 'SPRING LETTERING')}
          stiffness={Number(props.stiffness ?? 280)}
          damping={Number(props.damping ?? 14)}
          liftHeight={Number(props.liftHeight ?? 24)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
          className="justify-center font-mono text-3xl font-bold tracking-tight text-[#ECEEF2] sm:text-5xl"
        />
        <p className="mt-6 font-mono text-[11px] text-[#636875]">
          Hover letters for elastic lift or click any letter to fire a spring wave impulse
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<SpringLettering\n  text="${escapeAttr(String(props.text ?? 'SPRING LETTERING'))}"\n  stiffness={${Number(props.stiffness ?? 280)}}\n  damping={${Number(props.damping ?? 14)}}\n  liftHeight={${Number(props.liftHeight ?? 24)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  className="font-mono text-4xl font-bold tracking-tight text-[#ECEEF2]"\n/>`,
  },

  {
    id: 'ascii-ripple-text',
    name: 'AsciiRippleText',
    category: 'text',
    family: 'Interactive & Physics',
    engine: 'physics',
    isNew: true,
    summary:
      'Pointer-reactive typography where hovering or clicking any letter triggers concentric waves of transient ASCII glyphs rippling across neighbors.',
    tags: ['text', 'ascii', 'ripple', 'wave', 'typography'],
    supportsReplay: true,
    defaults: {
      text: 'CONCENTRIC GLYPH WAVE',
      charset: '#@%*+=~:;',
      rippleRadius: 6,
      waveSpeed: 1.0,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Harmonic Glyph Ripple',
        values: {
          text: 'CONCENTRIC GLYPH WAVE',
          charset: '#@%*+=~:;',
          rippleRadius: 6,
          waveSpeed: 1.0,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Binary Shockwave',
        values: {
          text: 'SIGNAL PROPAGATION',
          charset: '01/\\|[]{}',
          rippleRadius: 10,
          waveSpeed: 1.6,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Minimal Wireframe',
        values: {
          text: 'VECTOR TELEMETRY',
          charset: '+x.:-=',
          rippleRadius: 4,
          waveSpeed: 0.6,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      { key: 'text', label: 'Display Text', type: 'text', placeholder: 'CONCENTRIC GLYPH WAVE' },
      { key: 'charset', label: 'ASCII Pool', type: 'text', placeholder: '#@%*+=~:;' },
      {
        key: 'rippleRadius',
        label: 'Ripple Span',
        type: 'range',
        min: 2,
        max: 14,
        step: 1,
        unit: 'ch',
      },
      {
        key: 'waveSpeed',
        label: 'Wave Speed',
        type: 'range',
        min: 0.4,
        max: 2.4,
        step: 0.2,
        unit: 'x',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'text',
        type: 'string',
        defaultValue: "'CONCENTRIC GLYPH WAVE'",
        description: 'Typography string mutated in place during transient ASCII wave propagation.',
      },
      {
        name: 'charset',
        type: 'string',
        defaultValue: "'#@%*+=~:;' ",
        description: 'ASCII character pool sampled by passing concentric wave crests.',
      },
      {
        name: 'rippleRadius',
        type: 'number',
        defaultValue: '6',
        description: 'Propagation span in neighboring characters around the triggered origin.',
      },
      {
        name: 'waveSpeed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Wavefront expansion velocity multiplier.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color and subtle glow applied to energized transient glyphs.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to fire a full-headline ASCII ripple wave.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional typography utility classes.',
      },
    ],
    sourceCode: AsciiRippleTextSource,
    renderPreview: (props, replayKey) => (
      <div className="flex min-h-[320px] w-full flex-col items-center justify-center rounded-lg border border-[#1E2230] bg-[#0A0B0E] px-8 py-12 text-center">
        <AsciiRippleText
          text={String(props.text ?? 'CONCENTRIC GLYPH WAVE')}
          charset={String(props.charset ?? '#@%*+=~:;' )}
          rippleRadius={Number(props.rippleRadius ?? 6)}
          waveSpeed={Number(props.waveSpeed ?? 1.0)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
          className="justify-center font-mono text-2xl font-bold tracking-tight text-[#ECEEF2] sm:text-4xl"
        />
        <p className="mt-6 font-mono text-[11px] text-[#636875]">
          Sweep across characters or click a glyph to send an outward ASCII shockwave
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<AsciiRippleText\n  text="${escapeAttr(String(props.text ?? 'CONCENTRIC GLYPH WAVE'))}"\n  charset="${escapeAttr(String(props.charset ?? '#@%*+=~:;' ))}"\n  rippleRadius={${Number(props.rippleRadius ?? 6)}}\n  waveSpeed={${Number(props.waveSpeed ?? 1.0)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  className="font-mono text-3xl font-bold tracking-tight text-[#ECEEF2]"\n/>`,
  },

  {
    id: 'dither-cursor',
    name: 'DitherCursor',
    category: 'cursors',
    family: 'Custom Cursors',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D ordered Bayer 4x4 dither brush stamping crisp monochrome-cobalt halftone fade behind pointer trajectories.',
    tags: ['cursor', 'dither', 'bayer', 'halftone', 'canvas'],
    supportsReplay: false,
    defaults: {
      brushRadius: 44,
      pixelSize: 4,
      decaySpeed: 0.06,
      showReticle: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Cobalt Halftone',
        values: {
          brushRadius: 44,
          pixelSize: 4,
          decaySpeed: 0.06,
          showReticle: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Fine 2px Matrix',
        values: {
          brushRadius: 36,
          pixelSize: 2,
          decaySpeed: 0.04,
          showReticle: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Chunky Retro Brush',
        values: {
          brushRadius: 68,
          pixelSize: 8,
          decaySpeed: 0.1,
          showReticle: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'brushRadius', label: 'Brush Radius', type: 'range', min: 20, max: 88, step: 4, unit: 'px' },
      { key: 'pixelSize', label: 'Pixel Pitch', type: 'range', min: 2, max: 10, step: 1, unit: 'px' },
      { key: 'decaySpeed', label: 'Halftone Decay', type: 'range', min: 0.02, max: 0.16, step: 0.01 },
      { key: 'showReticle', label: 'Corner Reticle', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'brushRadius',
        type: 'number',
        defaultValue: '44',
        description: 'Radial influence radius of the halftone dither brush in CSS pixels.',
      },
      {
        name: 'pixelSize',
        type: 'number',
        defaultValue: '4',
        description: 'Quantized pixel grid pitch in CSS pixels.',
      },
      {
        name: 'decaySpeed',
        type: 'number',
        defaultValue: '0.06',
        description: 'Energy decay rate per frame (normalized to 60Hz) driving Bayer dropout.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Mid-tone cobalt/accent color for quantized dither cells and reticle.',
      },
      {
        name: 'showReticle',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Draws crisp pixel-aligned corner brackets at the active cursor position.',
      },
      {
        name: 'containerRef',
        type: 'RefObject<HTMLElement | null>',
        defaultValue: 'undefined',
        description: 'Optional container ref scoping the dither canvas to a stage box.',
      },
    ],
    sourceCode: DitherCursorSource,
    renderPreview: (props) => <DitherCursorPlayground props={props} />,
    generateUsage: (props) =>
      `<DitherCursor\n  brushRadius={${Number(props.brushRadius ?? 44)}}\n  pixelSize={${Number(props.pixelSize ?? 4)}}\n  decaySpeed={${Number(props.decaySpeed ?? 0.06)}}\n  showReticle={${Boolean(props.showReticle ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'drafting-cursor',
    name: 'DraftingCursor',
    category: 'cursors',
    family: 'Custom Cursors',
    engine: 'svg',
    isNew: true,
    summary:
      'CAD precision crosshair spanning full-stage hairline X/Y guide axes, perimeter ruler ticks, live coordinate badge, and drag-to-measure vector readout.',
    tags: ['cursor', 'cad', 'drafting', 'crosshair', 'measure', 'svg'],
    supportsReplay: false,
    defaults: {
      lineOpacity: 0.35,
      showRulerTicks: true,
      measureOnDrag: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'CAD Precision',
        values: {
          lineOpacity: 0.35,
          showRulerTicks: true,
          measureOnDrag: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Contrast Blueprint',
        values: {
          lineOpacity: 0.6,
          showRulerTicks: true,
          measureOnDrag: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Whisper Hairlines',
        values: {
          lineOpacity: 0.2,
          showRulerTicks: false,
          measureOnDrag: true,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'lineOpacity', label: 'Axis Opacity', type: 'range', min: 0.1, max: 0.8, step: 0.05 },
      { key: 'showRulerTicks', label: 'Ruler Ticks', type: 'boolean' },
      { key: 'measureOnDrag', label: 'Measure on Drag', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'lineOpacity',
        type: 'number',
        defaultValue: '0.35',
        description: 'Opacity of full-stage horizontal and vertical hairline guide axes.',
      },
      {
        name: 'showRulerTicks',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays edge graduation rulers and local vernier axis ticks around the cursor.',
      },
      {
        name: 'measureOnDrag',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Enables interactive click-and-drag delta distance measurement (dx, dy, dist px).',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color for active reticle, edge needle markers, and delta measurement vector.',
      },
      {
        name: 'containerRef',
        type: 'RefObject<HTMLElement | null>',
        defaultValue: 'undefined',
        description: 'Optional container ref scoping drafting guides to a stage container.',
      },
    ],
    sourceCode: DraftingCursorSource,
    renderPreview: (props) => <DraftingCursorPlayground props={props} />,
    generateUsage: (props) =>
      `<DraftingCursor\n  lineOpacity={${Number(props.lineOpacity ?? 0.35)}}\n  showRulerTicks={${Boolean(props.showRulerTicks ?? true)}}\n  measureOnDrag={${Boolean(props.measureOnDrag ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'label-orbit-cursor',
    name: 'LabelOrbitCursor',
    category: 'cursors',
    family: 'Cursor Trails',
    engine: 'physics',
    isNew: true,
    summary:
      'Spring-lagged circular SVG textPath badge orbiting smoothly around the pointer and expanding/accelerating over [data-cursor-magnetic] elements.',
    tags: ['cursor', 'orbit', 'svg', 'textpath', 'magnetic'],
    supportsReplay: false,
    defaults: {
      label: 'EXPLORE • INSPECT •',
      orbitRadius: 38,
      spinSpeed: 1.0,
      stiffness: 0.18,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Orbital Telemetry',
        values: {
          label: 'EXPLORE • INSPECT •',
          orbitRadius: 38,
          spinSpeed: 1.0,
          stiffness: 0.18,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Tight Studio Ring',
        values: {
          label: 'KINETIKA • UI •',
          orbitRadius: 30,
          spinSpeed: 1.6,
          stiffness: 0.28,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Monumental Seal',
        values: {
          label: 'INTERACTIVE MOTION LAB •',
          orbitRadius: 54,
          spinSpeed: 0.6,
          stiffness: 0.12,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'label', label: 'Orbit Phrase', type: 'text', placeholder: 'EXPLORE • INSPECT •' },
      { key: 'orbitRadius', label: 'Orbit Radius', type: 'range', min: 24, max: 68, step: 2, unit: 'px' },
      { key: 'spinSpeed', label: 'Spin Speed', type: 'range', min: 0.2, max: 2.6, step: 0.2, unit: 'x' },
      { key: 'stiffness', label: 'Spring Stiffness', type: 'range', min: 0.06, max: 0.42, step: 0.02 },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'label',
        type: 'string',
        defaultValue: "'EXPLORE • INSPECT •'",
        description: 'Phrase tiled continuously along the circular SVG textPath ring.',
      },
      {
        name: 'orbitRadius',
        type: 'number',
        defaultValue: '38',
        description: 'Base circular orbital radius in CSS pixels.',
      },
      {
        name: 'spinSpeed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Orbital angular rotation speed multiplier.',
      },
      {
        name: 'stiffness',
        type: 'number',
        defaultValue: '0.18',
        description: 'Frame-rate-independent spring lag stiffness (0.04 to 0.48).',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color for center tracking dot, cardinal pips, and magnetic ring highlight.',
      },
      {
        name: 'containerRef',
        type: 'RefObject<HTMLElement | null>',
        defaultValue: 'undefined',
        description: 'Optional container ref scoping cursor tracking to a stage element.',
      },
    ],
    sourceCode: LabelOrbitCursorSource,
    renderPreview: (props) => <LabelOrbitCursorPlayground props={props} />,
    generateUsage: (props) =>
      `<LabelOrbitCursor\n  label="${escapeAttr(String(props.label ?? 'EXPLORE • INSPECT •'))}"\n  orbitRadius={${Number(props.orbitRadius ?? 38)}}\n  spinSpeed={${Number(props.spinSpeed ?? 1.0)}}\n  stiffness={${Number(props.stiffness ?? 0.18)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'gyroscope-cursor',
    name: 'GyroscopeCursor',
    category: 'cursors',
    family: 'Cursor Trails',
    engine: 'physics',
    isNew: true,
    summary:
      'Dual-gimbal 3D CSS/SVG ring cursor whose outer and inner rings pitch and roll smoothly in response to cursor velocity vector.',
    tags: ['cursor', 'gyroscope', 'gimbal', '3d', 'physics', 'telemetry'],
    supportsReplay: false,
    defaults: {
      size: 52,
      stiffness: 0.18,
      tiltSensitivity: 1.0,
      showTelemetry: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Dual-Axis Gimbal',
        values: {
          size: 52,
          stiffness: 0.18,
          tiltSensitivity: 1.0,
          showTelemetry: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Agile Interceptor',
        values: {
          size: 44,
          stiffness: 0.3,
          tiltSensitivity: 1.6,
          showTelemetry: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Heavy Stabilizer',
        values: {
          size: 68,
          stiffness: 0.1,
          tiltSensitivity: 0.6,
          showTelemetry: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'size', label: 'Gimbal Diameter', type: 'range', min: 32, max: 84, step: 4, unit: 'px' },
      { key: 'stiffness', label: 'Spring Stiffness', type: 'range', min: 0.06, max: 0.42, step: 0.02 },
      {
        key: 'tiltSensitivity',
        label: '3D Tilt Sensitivity',
        type: 'range',
        min: 0.2,
        max: 2.0,
        step: 0.1,
      },
      { key: 'showTelemetry', label: 'Pitch/Roll HUD', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'size',
        type: 'number',
        defaultValue: '52',
        description: 'Outer gimbal ring diameter in CSS pixels.',
      },
      {
        name: 'stiffness',
        type: 'number',
        defaultValue: '0.18',
        description: 'Frame-rate-independent spring tracking stiffness.',
      },
      {
        name: 'tiltSensitivity',
        type: 'number',
        defaultValue: '1.0',
        description: 'Multiplier mapping cursor velocity vector into 3D pitch and roll angles.',
      },
      {
        name: 'showTelemetry',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays live pitch, roll, and speed telemetry badge beside the gimbal.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color for active quadrant gimbal arcs, jewel nodes, and focus center.',
      },
      {
        name: 'containerRef',
        type: 'RefObject<HTMLElement | null>',
        defaultValue: 'undefined',
        description: 'Optional container ref scoping the cursor to a stage box.',
      },
    ],
    sourceCode: GyroscopeCursorSource,
    renderPreview: (props) => <GyroscopeCursorPlayground props={props} />,
    generateUsage: (props) =>
      `<GyroscopeCursor\n  size={${Number(props.size ?? 52)}}\n  stiffness={${Number(props.stiffness ?? 0.18)}}\n  tiltSensitivity={${Number(props.tiltSensitivity ?? 1.0)}}\n  showTelemetry={${Boolean(props.showTelemetry ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
