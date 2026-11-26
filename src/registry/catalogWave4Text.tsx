import {
  Activity,
  LockKeyhole,
  PlaneTakeoff,
  RotateCw,
  Terminal,
  Waves,
} from 'lucide-react';
import type { ComponentEntry } from '../types/studio';

import { LetterSwap3D, type LetterSwapDirection } from '../components/kit/text/LetterSwap3D';
import { TextScatter } from '../components/kit/text/TextScatter';
import { SignalType } from '../components/kit/text/SignalType';
import { SplitFlipText } from '../components/kit/text/SplitFlipText';
import { WaveType } from '../components/kit/text/WaveType';
import { RedactedReveal, type RedactedRevealMode } from '../components/kit/text/RedactedReveal';

import LetterSwap3DSource from '../components/kit/text/LetterSwap3D.tsx?raw';
import TextScatterSource from '../components/kit/text/TextScatter.tsx?raw';
import SignalTypeSource from '../components/kit/text/SignalType.tsx?raw';
import SplitFlipTextSource from '../components/kit/text/SplitFlipText.tsx?raw';
import WaveTypeSource from '../components/kit/text/WaveType.tsx?raw';
import RedactedRevealSource from '../components/kit/text/RedactedReveal.tsx?raw';

function escapeAttr(val: string): string {
  return val.replace(/"/g, '\\"');
}

function parseSignalPhrases(raw: unknown): string[] {
  const str = String(
    raw ??
      'TELEMETRY LINK ESTABLISHED | CALIBRATING SPRING DAMPING | LATENCY 0.42 MS // LOCKED | READY FOR DEPLOYMENT',
  );
  const list = str
    .split('|')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return list.length > 0
    ? list
    : [
        'TELEMETRY LINK ESTABLISHED',
        'CALIBRATING SPRING DAMPING',
        'LATENCY 0.42 MS // LOCKED',
        'READY FOR DEPLOYMENT',
      ];
}

export const WAVE4_TEXT_CATALOG: ComponentEntry[] = [
  {
    id: 'letter-swap-3d',
    name: 'LetterSwap3D',
    category: 'text',
    family: 'Kinetic & 3D',
    engine: 'css-3d',
    isNew: true,
    summary:
      'Hover and replay headline where each glyph executes a staggered 3D orthogonal roll-swap revealing an accented clone letter.',
    tags: ['text', '3d', 'swap', 'roll', 'hover', 'typography'],
    supportsReplay: true,
    defaults: {
      text: 'KINETIC SWAP',
      staggerMs: 30,
      durationMs: 420,
      direction: 'up',
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Upward Cobalt Roll',
        values: {
          text: 'KINETIC SWAP',
          staggerMs: 30,
          durationMs: 420,
          direction: 'up',
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Rapid Downshift',
        values: {
          text: 'OPTICAL PRECISION',
          staggerMs: 15,
          durationMs: 270,
          direction: 'down',
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Editorial Cascade',
        values: {
          text: 'MODULAR SURFACES',
          staggerMs: 55,
          durationMs: 660,
          direction: 'up',
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      { key: 'text', label: 'Headline Text', type: 'text', placeholder: 'KINETIC SWAP' },
      {
        key: 'direction',
        label: 'Roll Direction',
        type: 'select',
        options: [
          { label: 'Roll Up', value: 'up' },
          { label: 'Roll Down', value: 'down' },
        ],
      },
      {
        key: 'staggerMs',
        label: 'Letter Stagger',
        type: 'range',
        min: 10,
        max: 90,
        step: 5,
        unit: 'ms',
      },
      {
        key: 'durationMs',
        label: 'Roll Duration',
        type: 'range',
        min: 180,
        max: 900,
        step: 30,
        unit: 'ms',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'text',
        type: 'string',
        defaultValue: "'KINETIC SWAP'",
        description: 'Headline string split into individual 3D orthogonal prism character drums.',
      },
      {
        name: 'staggerMs',
        type: 'number',
        defaultValue: '30',
        description: 'Per-character CSS transition delay in milliseconds across the headline.',
      },
      {
        name: 'durationMs',
        type: 'number',
        defaultValue: '420',
        description: 'Duration of each 90-degree 3D letter roll transition in milliseconds.',
      },
      {
        name: 'direction',
        type: "'up' | 'down'",
        defaultValue: "'up'",
        description: 'Vertical axis direction the 3D drum rotates to reveal the accented clone.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent color and subtle optical glow on the swapped clone face.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to programmatically fire a staggered roll-swap wave.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional typography scale, weight, and tracking classes.',
      },
    ],
    sourceCode: LetterSwap3DSource,
    renderPreview: (props, replayKey) => {
      const accent = String(props.accentColor ?? '#3B82F6');
      return (
        <div className="flex min-h-[320px] w-full flex-col justify-between rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-6">
          <div className="flex items-center justify-between font-mono text-[11px] text-[#636875]">
            <span className="inline-flex items-center gap-1.5">
              <RotateCw className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
              <span>3D PRISM DRUM // CSS-3D</span>
            </span>
            <span>DIR: {String(props.direction ?? 'up').toUpperCase()}</span>
          </div>

          <div className="flex flex-1 items-center justify-center py-8 text-center">
            <LetterSwap3D
              text={String(props.text ?? 'KINETIC SWAP')}
              staggerMs={Number(props.staggerMs ?? 30)}
              durationMs={Number(props.durationMs ?? 420)}
              direction={(props.direction as LetterSwapDirection) ?? 'up'}
              accentColor={accent}
              replayKey={replayKey}
              className="font-mono text-3xl font-bold tracking-tight text-[#ECEEF2] sm:text-5xl"
            />
          </div>

          <div className="flex items-center justify-between border-t border-[#1E2230] pt-3 font-mono text-[11px] text-[#636875]">
            <span>Hover headline to hold accented face, click or press Replay (R) to pulse</span>
            <span className="tabular-nums" style={{ color: accent }}>
              {Number(props.staggerMs ?? 30)}ms / {Number(props.durationMs ?? 420)}ms
            </span>
          </div>
        </div>
      );
    },
    generateUsage: (props) =>
      `<LetterSwap3D\n  text="${escapeAttr(String(props.text ?? 'KINETIC SWAP'))}"\n  staggerMs={${Number(props.staggerMs ?? 30)}}\n  durationMs={${Number(props.durationMs ?? 420)}}\n  direction="${String(props.direction ?? 'up')}"\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  className="font-mono text-4xl font-bold tracking-tight text-[#ECEEF2]"\n/>`,
  },

  {
    id: 'text-scatter',
    name: 'TextScatter',
    category: 'text',
    family: 'Interactive & Physics',
    engine: 'physics',
    isNew: true,
    summary:
      'Interactive physics headline whose characters scatter with rotational torque on pointer swipe or click before springing cleanly back into alignment.',
    tags: ['text', 'scatter', 'physics', 'spring', 'rotation', 'burst'],
    supportsReplay: true,
    defaults: {
      text: 'SCATTER PHYSICS',
      scatterForce: 240,
      stiffness: 220,
      damping: 14,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Impulse',
        values: {
          text: 'SCATTER PHYSICS',
          scatterForce: 240,
          stiffness: 220,
          damping: 14,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Energy Burst',
        values: {
          text: 'KINETIC SHATTER',
          scatterForce: 380,
          stiffness: 320,
          damping: 8,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Damped Drift',
        values: {
          text: 'ORBITAL RECOVERY',
          scatterForce: 140,
          stiffness: 120,
          damping: 22,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'text', label: 'Headline Text', type: 'text', placeholder: 'SCATTER PHYSICS' },
      {
        key: 'scatterForce',
        label: 'Scatter Force',
        type: 'range',
        min: 80,
        max: 480,
        step: 20,
      },
      {
        key: 'stiffness',
        label: 'Spring Stiffness',
        type: 'range',
        min: 80,
        max: 440,
        step: 20,
      },
      {
        key: 'damping',
        label: 'Damping',
        type: 'range',
        min: 4,
        max: 30,
        step: 2,
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'text',
        type: 'string',
        defaultValue: "'SCATTER PHYSICS'",
        description: 'Headline rendered into independent 2D + angular spring character bodies.',
      },
      {
        name: 'scatterForce',
        type: 'number',
        defaultValue: '240',
        description: 'Impulse magnitude applied during pointer brushing or radial click bursts.',
      },
      {
        name: 'stiffness',
        type: 'number',
        defaultValue: '220',
        description: 'Hooke restoring constant pulling scattered glyphs back to their origin.',
      },
      {
        name: 'damping',
        type: 'number',
        defaultValue: '14',
        description: 'Velocity and rotational damping factor controlling overshoot decay.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight tint applied to glyphs during high-displacement scatter.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to fire a radial center scatter burst.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional typography scale, weight, and spacing classes.',
      },
    ],
    sourceCode: TextScatterSource,
    renderPreview: (props, replayKey) => {
      const accent = String(props.accentColor ?? '#3B82F6');
      return (
        <div className="flex min-h-[320px] w-full flex-col justify-between overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-6">
          <div className="flex items-center justify-between font-mono text-[11px] text-[#636875]">
            <span className="inline-flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
              <span>2D + TORQUE SPRING // PHYSICS</span>
            </span>
            <span>BRUSH OR CLICK TO SCATTER</span>
          </div>

          <div className="flex flex-1 items-center justify-center py-8 text-center">
            <TextScatter
              text={String(props.text ?? 'SCATTER PHYSICS')}
              scatterForce={Number(props.scatterForce ?? 240)}
              stiffness={Number(props.stiffness ?? 220)}
              damping={Number(props.damping ?? 14)}
              accentColor={accent}
              replayKey={replayKey}
              className="font-mono text-3xl font-bold tracking-tight text-[#ECEEF2] sm:text-5xl"
            />
          </div>

          <div className="flex items-center justify-between border-t border-[#1E2230] pt-3 font-mono text-[11px] text-[#636875]">
            <span>Zero-rerender Float32Array solver recovers exact baseline alignment</span>
            <span className="tabular-nums" style={{ color: accent }}>
              F={Number(props.scatterForce ?? 240)} k={Number(props.stiffness ?? 220)}
            </span>
          </div>
        </div>
      );
    },
    generateUsage: (props) =>
      `<TextScatter\n  text="${escapeAttr(String(props.text ?? 'SCATTER PHYSICS'))}"\n  scatterForce={${Number(props.scatterForce ?? 240)}}\n  stiffness={${Number(props.stiffness ?? 220)}}\n  damping={${Number(props.damping ?? 14)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  className="font-mono text-4xl font-bold tracking-tight text-[#ECEEF2]"\n/>`,
  },

  {
    id: 'signal-type',
    name: 'SignalType',
    category: 'text',
    family: 'Reveal & Decode',
    engine: 'physics',
    isNew: true,
    summary:
      'Multi-phrase telemetry typewriter cycling continuously through technical headlines with blinking solid block caret and delete/retype cadence.',
    tags: ['text', 'typewriter', 'telemetry', 'caret', 'signal', 'terminal'],
    supportsReplay: true,
    defaults: {
      phrasesText:
        'TELEMETRY LINK ESTABLISHED | CALIBRATING SPRING DAMPING | LATENCY 0.42 MS // LOCKED | READY FOR DEPLOYMENT',
      typeSpeedMs: 50,
      deleteSpeedMs: 25,
      pauseMs: 1600,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Telemetry Stream',
        values: {
          phrasesText:
            'TELEMETRY LINK ESTABLISHED | CALIBRATING SPRING DAMPING | LATENCY 0.42 MS // LOCKED | READY FOR DEPLOYMENT',
          typeSpeedMs: 50,
          deleteSpeedMs: 25,
          pauseMs: 1600,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Rapid Kernel Log',
        values: {
          phrasesText:
            'ALLOCATING GPU PIPELINE | SHADER COMPILED IN 1.8 MS | FRAME BUDGET NOMINAL | 120 HZ SYNC ACTIVE',
          typeSpeedMs: 30,
          deleteSpeedMs: 15,
          pauseMs: 1000,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Editorial Cadence',
        values: {
          phrasesText:
            'PRECISION MOTION INTERFACES | ZERO RUNTIME DEPENDENCIES | STRICT TYPESCRIPT ARCHITECTURE',
          typeSpeedMs: 90,
          deleteSpeedMs: 45,
          pauseMs: 2400,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      {
        key: 'phrasesText',
        label: 'Signal Phrases (|)',
        type: 'text',
        placeholder: 'PHRASE ONE | PHRASE TWO | PHRASE THREE',
      },
      {
        key: 'typeSpeedMs',
        label: 'Type Speed',
        type: 'range',
        min: 20,
        max: 140,
        step: 10,
        unit: 'ms',
      },
      {
        key: 'deleteSpeedMs',
        label: 'Delete Speed',
        type: 'range',
        min: 10,
        max: 90,
        step: 5,
        unit: 'ms',
      },
      {
        key: 'pauseMs',
        label: 'Phrase Dwell',
        type: 'range',
        min: 600,
        max: 3200,
        step: 200,
        unit: 'ms',
      },
      { key: 'accentColor', label: 'Caret Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'phrases',
        type: 'string[]',
        defaultValue: "['TELEMETRY LINK ESTABLISHED', ...]",
        description: 'Ordered array of technical headlines typed, dwelled, and deleted in sequence.',
      },
      {
        name: 'typeSpeedMs',
        type: 'number',
        defaultValue: '50',
        description: 'Nominal character insertion cadence in milliseconds.',
      },
      {
        name: 'deleteSpeedMs',
        type: 'number',
        defaultValue: '25',
        description: 'Character deletion interval in milliseconds before cycling to the next phrase.',
      },
      {
        name: 'pauseMs',
        type: 'number',
        defaultValue: '1600',
        description: 'Dwell duration in milliseconds while holding a completed headline.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Solid block caret fill and subtle optical glow color.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restart typing immediately from the first phrase.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional typography utility classes.',
      },
    ],
    sourceCode: SignalTypeSource,
    renderPreview: (props, replayKey) => {
      const accent = String(props.accentColor ?? '#3B82F6');
      const phraseList = parseSignalPhrases(props.phrasesText);
      return (
        <div className="flex min-h-[320px] w-full flex-col justify-between rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-6">
          <div className="flex items-center justify-between font-mono text-[11px] text-[#636875]">
            <span className="inline-flex items-center gap-1.5">
              <Terminal className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
              <span>SIGNAL TYPEWRITER // STREAM</span>
            </span>
            <span>{phraseList.length} QUEUED PHRASES</span>
          </div>

          <div className="flex flex-1 items-center justify-center px-2 py-8 text-center">
            <div className="w-full max-w-2xl rounded-lg border border-[#1E2230] bg-[#0F1117] px-6 py-8">
              <SignalType
                phrases={phraseList}
                typeSpeedMs={Number(props.typeSpeedMs ?? 50)}
                deleteSpeedMs={Number(props.deleteSpeedMs ?? 25)}
                pauseMs={Number(props.pauseMs ?? 1600)}
                accentColor={accent}
                replayKey={replayKey}
                className="font-mono text-xl font-semibold tracking-tight text-[#ECEEF2] sm:text-3xl"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#1E2230] pt-3 font-mono text-[11px] text-[#636875]">
            <span>Click headline to skip to next phrase, or press Replay (R) to reset</span>
            <span className="tabular-nums" style={{ color: accent }}>
              in={Number(props.typeSpeedMs ?? 50)}ms del={Number(props.deleteSpeedMs ?? 25)}ms
            </span>
          </div>
        </div>
      );
    },
    generateUsage: (props) => {
      const list = parseSignalPhrases(props.phrasesText)
        .map((p) => `'${p.replace(/'/g, "\\'")}'`)
        .join(', ');
      return `<SignalType\n  phrases={[${list}]}\n  typeSpeedMs={${Number(props.typeSpeedMs ?? 50)}}\n  deleteSpeedMs={${Number(props.deleteSpeedMs ?? 25)}}\n  pauseMs={${Number(props.pauseMs ?? 1600)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  className="font-mono text-2xl font-semibold tracking-tight text-[#ECEEF2]"\n/>`;
    },
  },

  {
    id: 'split-flip-text',
    name: 'SplitFlipText',
    category: 'text',
    family: 'Kinetic & 3D',
    engine: 'css-3d',
    isNew: true,
    summary:
      'Mechanical Solari airport split-flap departure board flipping hinged monospace half-plates sequentially until locking onto the target phrase.',
    tags: ['text', 'split-flap', 'solari', 'departure', 'board', '3d'],
    supportsReplay: true,
    defaults: {
      text: 'KINETIKA FL-04',
      flipSteps: 8,
      stepMs: 70,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Gate Cobalt Board',
        values: {
          text: 'KINETIKA FL-04',
          flipSteps: 8,
          stepMs: 70,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Rapid Schedule Drum',
        values: {
          text: 'GATE A12 ON TIME',
          flipSteps: 14,
          stepMs: 50,
          accentColor: '#F59E0B',
        },
      },
      {
        label: 'Heavy Mechanical',
        values: {
          text: 'SYSTEMS NOMINAL',
          flipSteps: 5,
          stepMs: 110,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      { key: 'text', label: 'Board Display', type: 'text', placeholder: 'KINETIKA FL-04' },
      {
        key: 'flipSteps',
        label: 'Flip Cycles',
        type: 'range',
        min: 2,
        max: 18,
        step: 1,
      },
      {
        key: 'stepMs',
        label: 'Flap Step Time',
        type: 'range',
        min: 40,
        max: 160,
        step: 10,
        unit: 'ms',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'text',
        type: 'string',
        defaultValue: "'KINETIKA FL-04'",
        description: 'Target headline rendered across hinged mechanical split-flap tile plates.',
      },
      {
        name: 'flipSteps',
        type: 'number',
        defaultValue: '8',
        description: 'Base number of intermediate drum flips each tile executes before settling.',
      },
      {
        name: 'stepMs',
        type: 'number',
        defaultValue: '70',
        description: 'Duration of a single split-flap top-and-bottom fold cycle in milliseconds.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight tint applied to rotating drum glyphs and active hinge pins.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to trigger a full left-to-right mechanical board cascade.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional tile sizing and spacing utility classes.',
      },
    ],
    sourceCode: SplitFlipTextSource,
    renderPreview: (props, replayKey) => {
      const accent = String(props.accentColor ?? '#3B82F6');
      return (
        <div className="flex min-h-[320px] w-full flex-col justify-between rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-6">
          <div className="flex items-center justify-between font-mono text-[11px] text-[#636875]">
            <span className="inline-flex items-center gap-1.5">
              <PlaneTakeoff className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
              <span>SOLARI SPLIT-FLAP // CSS-3D</span>
            </span>
            <span>CLICK ANY TILE OR BOARD</span>
          </div>

          <div className="flex flex-1 items-center justify-center py-8 text-center">
            <div className="rounded-xl border border-[#1E2230] bg-[#08090C] px-5 py-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <SplitFlipText
                text={String(props.text ?? 'KINETIKA FL-04')}
                flipSteps={Number(props.flipSteps ?? 8)}
                stepMs={Number(props.stepMs ?? 70)}
                accentColor={accent}
                replayKey={replayKey}
                className="text-xl sm:text-3xl"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#1E2230] pt-3 font-mono text-[11px] text-[#636875]">
            <span>Click an individual tile to cascade from it, or Replay (R) for full drum</span>
            <span className="tabular-nums" style={{ color: accent }}>
              {Number(props.flipSteps ?? 8)} steps @ {Number(props.stepMs ?? 70)}ms
            </span>
          </div>
        </div>
      );
    },
    generateUsage: (props) =>
      `<SplitFlipText\n  text="${escapeAttr(String(props.text ?? 'KINETIKA FL-04'))}"\n  flipSteps={${Number(props.flipSteps ?? 8)}}\n  stepMs={${Number(props.stepMs ?? 70)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  className="text-2xl sm:text-3xl"\n/>`,
  },

  {
    id: 'wave-type',
    name: 'WaveType',
    category: 'text',
    family: 'Kinetic & 3D',
    engine: 'physics',
    isNew: true,
    summary:
      'Continuous RAF sinusoidal typography wave with configurable amplitude, spatial frequency, angular speed, and smooth Gaussian pointer amplification.',
    tags: ['text', 'wave', 'sine', 'raf', 'continuous', 'interactive'],
    supportsReplay: false,
    defaults: {
      text: 'HARMONIC WAVEFORM',
      amplitude: 14,
      frequency: 0.45,
      speed: 2.5,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Harmonic Sine',
        values: {
          text: 'HARMONIC WAVEFORM',
          amplitude: 14,
          frequency: 0.45,
          speed: 2.5,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Frequency Ripple',
        values: {
          text: 'RESONANT CARRIER',
          amplitude: 24,
          frequency: 0.75,
          speed: 4.5,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Low Editorial Swell',
        values: {
          text: 'PHASE COHERENCE',
          amplitude: 8,
          frequency: 0.25,
          speed: 1.5,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'text', label: 'Headline Text', type: 'text', placeholder: 'HARMONIC WAVEFORM' },
      {
        key: 'amplitude',
        label: 'Wave Amplitude',
        type: 'range',
        min: 4,
        max: 36,
        step: 2,
        unit: 'px',
      },
      {
        key: 'frequency',
        label: 'Spatial Frequency',
        type: 'range',
        min: 0.1,
        max: 1.0,
        step: 0.05,
        unit: 'rad',
      },
      {
        key: 'speed',
        label: 'Phase Speed',
        type: 'range',
        min: 0.5,
        max: 6.0,
        step: 0.5,
        unit: 'x',
      },
      { key: 'accentColor', label: 'Crest Accent', type: 'color' },
    ],
    propDocs: [
      {
        name: 'text',
        type: 'string',
        defaultValue: "'HARMONIC WAVEFORM'",
        description: 'Headline characters driven continuously by a sinusoidal RAF phase accumulator.',
      },
      {
        name: 'amplitude',
        type: 'number',
        defaultValue: '14',
        description: 'Base vertical oscillation excursion in CSS pixels.',
      },
      {
        name: 'frequency',
        type: 'number',
        defaultValue: '0.45',
        description: 'Spatial phase step in radians between adjacent characters.',
      },
      {
        name: 'speed',
        type: 'number',
        defaultValue: '2.5',
        description: 'Angular wave propagation speed in radians per second.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent color applied on wave crests and pointer proximity amplification.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional typography scale, weight, and spacing classes.',
      },
    ],
    sourceCode: WaveTypeSource,
    renderPreview: (props) => {
      const accent = String(props.accentColor ?? '#3B82F6');
      return (
        <div className="flex min-h-[320px] w-full flex-col justify-between rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-6">
          <div className="flex items-center justify-between font-mono text-[11px] text-[#636875]">
            <span className="inline-flex items-center gap-1.5">
              <Waves className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
              <span>SINUSOIDAL PHASE // RAF</span>
            </span>
            <span>HOVER TO AMPLIFY CREST</span>
          </div>

          <div className="flex flex-1 items-center justify-center py-10 text-center">
            <WaveType
              text={String(props.text ?? 'HARMONIC WAVEFORM')}
              amplitude={Number(props.amplitude ?? 14)}
              frequency={Number(props.frequency ?? 0.45)}
              speed={Number(props.speed ?? 2.5)}
              accentColor={accent}
              className="font-mono text-3xl font-bold tracking-tight text-[#ECEEF2] sm:text-5xl"
            />
          </div>

          <div className="flex items-center justify-between border-t border-[#1E2230] pt-3 font-mono text-[11px] text-[#636875]">
            <span>Sweep pointer across wave to amplify local crest &amp; click for pulse</span>
            <span className="tabular-nums" style={{ color: accent }}>
              A={Number(props.amplitude ?? 14)}px f={Number(props.frequency ?? 0.45).toFixed(2)}
            </span>
          </div>
        </div>
      );
    },
    generateUsage: (props) =>
      `<WaveType\n  text="${escapeAttr(String(props.text ?? 'HARMONIC WAVEFORM'))}"\n  amplitude={${Number(props.amplitude ?? 14)}}\n  frequency={${Number(props.frequency ?? 0.45)}}\n  speed={${Number(props.speed ?? 2.5)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  className="font-mono text-4xl font-bold tracking-tight text-[#ECEEF2]"\n/>`,
  },

  {
    id: 'redacted-reveal',
    name: 'RedactedReveal',
    category: 'text',
    family: 'Reveal & Decode',
    engine: 'css-3d',
    isNew: true,
    summary:
      'Technical document headline where solid monochrome censor bars smoothly retract to declassify highlighted phrases on hover, click, or staggered replay.',
    tags: ['text', 'redacted', 'censor', 'declassify', 'reveal', 'editorial'],
    supportsReplay: true,
    defaults: {
      text: 'SYSTEM [TELEMETRY] VERIFIED AT [0.42 MS] UNDER [ZERO TRUST] LOCK',
      mode: 'stagger',
      barDurationMs: 420,
      staggerMs: 140,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Staggered Briefing',
        values: {
          text: 'SYSTEM [TELEMETRY] VERIFIED AT [0.42 MS] UNDER [ZERO TRUST] LOCK',
          mode: 'stagger',
          barDurationMs: 420,
          staggerMs: 140,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Interactive Declassify',
        values: {
          text: 'HOVER OR CLICK [CLASSIFIED TOKENS] TO REVEAL [PAYLOAD KEYS] SAFELY',
          mode: 'hover',
          barDurationMs: 300,
          staggerMs: 80,
          accentColor: '#F59E0B',
        },
      },
      {
        label: 'Full-Line Sweep',
        values: {
          text: 'Deterministic kinetic pipelines execute cleanly inside strict frame budgets.',
          mode: 'stagger',
          barDurationMs: 600,
          staggerMs: 220,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'text',
        label: 'Briefing Text ([bracket])',
        type: 'text',
        placeholder: 'SYSTEM [TELEMETRY] VERIFIED...',
      },
      {
        key: 'mode',
        label: 'Reveal Mode',
        type: 'select',
        options: [
          { label: 'Staggered Sweep', value: 'stagger' },
          { label: 'Hover & Click Pin', value: 'hover' },
        ],
      },
      {
        key: 'barDurationMs',
        label: 'Bar Retract Time',
        type: 'range',
        min: 180,
        max: 900,
        step: 30,
        unit: 'ms',
      },
      {
        key: 'staggerMs',
        label: 'Token Stagger',
        type: 'range',
        min: 40,
        max: 320,
        step: 20,
        unit: 'ms',
      },
      { key: 'accentColor', label: 'Highlight Accent', type: 'color' },
    ],
    propDocs: [
      {
        name: 'text',
        type: 'string',
        defaultValue: "'SYSTEM [TELEMETRY] VERIFIED...'",
        description:
          'Headline text; phrases inside [brackets] become redacted tokens, or every word redacts when no brackets are used.',
      },
      {
        name: 'mode',
        type: "'stagger' | 'hover'",
        defaultValue: "'stagger'",
        description:
          'Sequentially retracts censor bars on mount/replay or lets users inspect and pin individual bars on hover/click.',
      },
      {
        name: 'barDurationMs',
        type: 'number',
        defaultValue: '420',
        description: 'Duration in milliseconds for each monochrome censor bar to retract.',
      },
      {
        name: 'staggerMs',
        type: 'number',
        defaultValue: '140',
        description: 'Per-token delay in milliseconds during sequential declassification.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent tint applied to revealed highlights and the bar scanner edge.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to re-arm and replay the censor bar retraction sequence.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional typography scale, weight, and spacing utility classes.',
      },
    ],
    sourceCode: RedactedRevealSource,
    renderPreview: (props, replayKey) => {
      const accent = String(props.accentColor ?? '#3B82F6');
      const mode = (props.mode as RedactedRevealMode) ?? 'stagger';
      return (
        <div className="flex min-h-[320px] w-full flex-col justify-between rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-6">
          <div className="flex items-center justify-between font-mono text-[11px] text-[#636875]">
            <span className="inline-flex items-center gap-1.5">
              <LockKeyhole className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
              <span>DOCUMENT CLEARANCE // {mode.toUpperCase()}</span>
            </span>
            <span>WRAP PHRASES IN [BRACKETS]</span>
          </div>

          <div className="flex flex-1 items-center justify-center px-2 py-8 text-center">
            <div className="max-w-2xl rounded-lg border border-[#1E2230] bg-[#0F1117] px-6 py-7">
              <RedactedReveal
                text={String(
                  props.text ??
                    'SYSTEM [TELEMETRY] VERIFIED AT [0.42 MS] UNDER [ZERO TRUST] LOCK',
                )}
                mode={mode}
                barDurationMs={Number(props.barDurationMs ?? 420)}
                staggerMs={Number(props.staggerMs ?? 140)}
                accentColor={accent}
                replayKey={replayKey}
                className="font-mono text-lg font-semibold tracking-tight text-[#ECEEF2] sm:text-2xl"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#1E2230] pt-3 font-mono text-[11px] text-[#636875]">
            <span>
              {mode === 'hover'
                ? 'Hover censored bars to inspect, click to pin open, or Replay (R) to lock'
                : 'Click headline or press Replay (R) to re-run staggered censor sweep'}
            </span>
            <span className="tabular-nums" style={{ color: accent }}>
              {Number(props.barDurationMs ?? 420)}ms / {Number(props.staggerMs ?? 140)}ms
            </span>
          </div>
        </div>
      );
    },
    generateUsage: (props) =>
      `<RedactedReveal\n  text="${escapeAttr(String(props.text ?? 'SYSTEM [TELEMETRY] VERIFIED AT [0.42 MS] UNDER [ZERO TRUST] LOCK'))}"\n  mode="${String(props.mode ?? 'stagger')}"\n  barDurationMs={${Number(props.barDurationMs ?? 420)}}\n  staggerMs={${Number(props.staggerMs ?? 140)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  className="font-mono text-2xl font-semibold tracking-tight text-[#ECEEF2]"\n/>`,
  },
];
