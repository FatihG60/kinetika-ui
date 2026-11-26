import type { ComponentEntry } from '../types/studio';

import {
  SpectrumAnalyzer,
  type SpectrumDisplayMode,
} from '../components/kit/audio/SpectrumAnalyzer';
import {
  StepSequencer,
  type SequencerPresetId,
} from '../components/kit/audio/StepSequencer';
import { SynthPadXY } from '../components/kit/audio/SynthPadXY';
import { AudioMixerRack } from '../components/kit/audio/AudioMixerRack';
import { VideoTimelineScrubber } from '../components/kit/audio/VideoTimelineScrubber';
import {
  EqualizerCurve,
  type EqPresetId,
} from '../components/kit/audio/EqualizerCurve';
import { VinylTurntable } from '../components/kit/audio/VinylTurntable';
import {
  OscilloscopeMonitor,
  type HarmonicRatio,
  type ScopeDisplayMode,
} from '../components/kit/audio/OscilloscopeMonitor';

import SpectrumAnalyzerSource from '../components/kit/audio/SpectrumAnalyzer.tsx?raw';
import StepSequencerSource from '../components/kit/audio/StepSequencer.tsx?raw';
import SynthPadXYSource from '../components/kit/audio/SynthPadXY.tsx?raw';
import AudioMixerRackSource from '../components/kit/audio/AudioMixerRack.tsx?raw';
import VideoTimelineScrubberSource from '../components/kit/audio/VideoTimelineScrubber.tsx?raw';
import EqualizerCurveSource from '../components/kit/audio/EqualizerCurve.tsx?raw';
import VinylTurntableSource from '../components/kit/audio/VinylTurntable.tsx?raw';
import OscilloscopeMonitorSource from '../components/kit/audio/OscilloscopeMonitor.tsx?raw';

export const WAVE6_AUDIO_CATALOG: ComponentEntry[] = [
  {
    id: 'spectrum-analyzer',
    name: 'SpectrumAnalyzer',
    category: 'audio',
    family: 'Spectral & Metering',
    engine: 'canvas',
    isNew: true,
    summary:
      '64-band logarithmic FFT spectrum analyzer on High-DPI Canvas featuring gravity peak-hold caps, Bars/Curve/Mirror modes, hover Hz/dB crosshair inspection, and optional user-toggled Web Audio test tone.',
    tags: ['fft', 'spectrum', 'audio', 'canvas', 'metering'],
    supportsReplay: true,
    defaults: {
      mode: 'bars',
      sensitivity: 1.0,
      peakDecay: 0.4,
      showPeakHold: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Studio Bars',
        values: {
          mode: 'bars',
          sensitivity: 1.0,
          peakDecay: 0.4,
          showPeakHold: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Mastering Curve',
        values: {
          mode: 'curve',
          sensitivity: 1.4,
          peakDecay: 0.2,
          showPeakHold: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Dual Mirror',
        values: {
          mode: 'mirror',
          sensitivity: 0.8,
          peakDecay: 0.7,
          showPeakHold: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'mode',
        label: 'Display Mode',
        type: 'select',
        options: [
          { label: 'Bars', value: 'bars' },
          { label: 'Curve', value: 'curve' },
          { label: 'Mirror', value: 'mirror' },
        ],
      },
      {
        key: 'sensitivity',
        label: 'Input Sensitivity',
        type: 'range',
        min: 0.4,
        max: 1.8,
        step: 0.2,
        unit: 'x',
      },
      {
        key: 'peakDecay',
        label: 'Peak Decay Rate',
        type: 'range',
        min: 0.1,
        max: 0.9,
        step: 0.1,
      },
      { key: 'showPeakHold', label: 'Peak Hold Caps', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'mode',
        type: "'bars' | 'curve' | 'mirror'",
        defaultValue: "'bars'",
        description: 'Visualization geometry for the 64 logarithmic frequency bands.',
      },
      {
        name: 'sensitivity',
        type: 'number',
        defaultValue: '1.0',
        description: 'Input gain multiplier scaling spectral bar/curve excursion.',
      },
      {
        name: 'peakDecay',
        type: 'number',
        defaultValue: '0.4',
        description: 'Gravity falloff speed for peak-hold indicator caps.',
      },
      {
        name: 'showPeakHold',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays floating peak-hold markers above decaying bands.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary luminous accent color for bars, curve glow, and toggles.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to clear peak hold registers and reset phase.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer card.',
      },
    ],
    sourceCode: SpectrumAnalyzerSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <SpectrumAnalyzer
          mode={(props.mode as SpectrumDisplayMode) ?? 'bars'}
          sensitivity={Number(props.sensitivity ?? 1.0)}
          peakDecay={Number(props.peakDecay ?? 0.4)}
          showPeakHold={Boolean(props.showPeakHold ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Hover spectrum for Hz/dB crosshair · Switch Bars/Curve/Mirror or toggle Test Tone
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<SpectrumAnalyzer\n  mode="${String(props.mode ?? 'bars')}"\n  sensitivity={${Number(props.sensitivity ?? 1.0)}}\n  peakDecay={${Number(props.peakDecay ?? 0.4)}}\n  showPeakHold={${Boolean(props.showPeakHold ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'step-sequencer',
    name: 'StepSequencer',
    category: 'audio',
    family: 'Synthesis & Groove',
    engine: 'physics',
    isNew: true,
    summary:
      '4-track x 16-step pattern sequencer (KICK/SNARE/HIHAT/SUB) with BPM & swing controls, track mutes, pattern presets, sweeping playhead, and optional user-triggered Web Audio drum synth.',
    tags: ['sequencer', 'drums', 'bpm', 'swing', 'synth'],
    supportsReplay: true,
    defaults: {
      preset: 'four-on-floor',
      bpm: 124,
      swing: 15,
      autoPlay: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Four on Floor',
        values: {
          preset: 'four-on-floor',
          bpm: 124,
          swing: 15,
          autoPlay: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Crisp Breakbeat',
        values: {
          preset: 'breakbeat',
          bpm: 136,
          swing: 25,
          autoPlay: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Minimal Pulse',
        values: {
          preset: 'minimal',
          bpm: 118,
          swing: 10,
          autoPlay: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'preset',
        label: 'Pattern Preset',
        type: 'select',
        options: [
          { label: 'Four on Floor', value: 'four-on-floor' },
          { label: 'Breakbeat', value: 'breakbeat' },
          { label: 'Minimal', value: 'minimal' },
        ],
      },
      {
        key: 'bpm',
        label: 'Tempo (BPM)',
        type: 'range',
        min: 80,
        max: 160,
        step: 2,
        unit: 'bpm',
      },
      {
        key: 'swing',
        label: 'Sixteenth Swing',
        type: 'range',
        min: 0,
        max: 50,
        step: 5,
        unit: '%',
      },
      { key: 'autoPlay', label: 'Auto Visual Sweep', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'preset',
        type: "'four-on-floor' | 'breakbeat' | 'minimal'",
        defaultValue: "'four-on-floor'",
        description: 'Built-in 4x16 rhythm and sub-bass pattern matrix.',
      },
      {
        name: 'bpm',
        type: 'number',
        defaultValue: '124',
        description: 'Sequencer tempo in beats per minute.',
      },
      {
        name: 'swing',
        type: 'number',
        defaultValue: '15',
        description: 'Even/odd sixteenth-note groove timing offset percentage.',
      },
      {
        name: 'autoPlay',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Starts visual playhead sweep on mount without initializing Web Audio.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active step pads and transport state.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset playhead to step 1 and reload the preset.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer frame.',
      },
    ],
    sourceCode: StepSequencerSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <StepSequencer
          preset={(props.preset as SequencerPresetId) ?? 'four-on-floor'}
          bpm={Number(props.bpm ?? 124)}
          swing={Number(props.swing ?? 15)}
          autoPlay={Boolean(props.autoPlay ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click pads to program steps · Click track badges to mute · Toggle Synth On for Web Audio
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<StepSequencer\n  preset="${String(props.preset ?? 'four-on-floor')}"\n  bpm={${Number(props.bpm ?? 124)}}\n  swing={${Number(props.swing ?? 15)}}\n  autoPlay={${Boolean(props.autoPlay ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'synth-pad-xy',
    name: 'SynthPadXY',
    category: 'audio',
    family: 'Synthesis & Groove',
    engine: 'canvas',
    isNew: true,
    summary:
      'XY lowpass filter modulation pad on High-DPI Canvas featuring persistent phosphor trajectory trails, pointerdown ripples, live Biquad frequency silhouette, Hold lock toggle, and optional user-triggered filter tone.',
    tags: ['synth', 'xy-pad', 'filter', 'canvas', 'modulation'],
    supportsReplay: true,
    defaults: {
      cutoffHz: 1200,
      resonance: 4.5,
      trailDecay: 0.9,
      hold: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Warm Sweep',
        values: {
          cutoffHz: 1200,
          resonance: 4.5,
          trailDecay: 0.9,
          hold: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Resonant Lead',
        values: {
          cutoffHz: 3600,
          resonance: 9.5,
          trailDecay: 1.3,
          hold: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Submerged Dub',
        values: {
          cutoffHz: 480,
          resonance: 2.0,
          trailDecay: 0.6,
          hold: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'cutoffHz',
        label: 'Filter Cutoff',
        type: 'range',
        min: 120,
        max: 8000,
        step: 40,
        unit: 'Hz',
      },
      {
        key: 'resonance',
        label: 'Resonance (Q)',
        type: 'range',
        min: 0.5,
        max: 15.0,
        step: 0.5,
        unit: 'Q',
      },
      {
        key: 'trailDecay',
        label: 'Trail Persistence',
        type: 'range',
        min: 0.5,
        max: 1.5,
        step: 0.1,
        unit: 'x',
      },
      { key: 'hold', label: 'Hold Coordinate', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'cutoffHz',
        type: 'number',
        defaultValue: '1200',
        description: 'Logarithmic lowpass filter cutoff frequency along the horizontal X axis.',
      },
      {
        name: 'resonance',
        type: 'number',
        defaultValue: '4.5',
        description: 'Filter resonance Q factor mapped along the vertical Y axis.',
      },
      {
        name: 'trailDecay',
        type: 'number',
        defaultValue: '0.9',
        description: 'Multiplier controlling phosphor cursor trail persistence duration.',
      },
      {
        name: 'hold',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Locks active modulation coordinate and sustained voice on pointer release.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Luminous tint for phosphor trail, ripple rings, and reticle.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to clear trails and reset cursor coordinates.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer card.',
      },
    ],
    sourceCode: SynthPadXYSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <SynthPadXY
          cutoffHz={Number(props.cutoffHz ?? 1200)}
          resonance={Number(props.resonance ?? 4.5)}
          trailDecay={Number(props.trailDecay ?? 0.9)}
          hold={Boolean(props.hold ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Drag pad to sweep Cutoff &amp; Q · Toggle Hold to latch · Toggle Tone for live Web Audio synth
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<SynthPadXY\n  cutoffHz={${Number(props.cutoffHz ?? 1200)}}\n  resonance={${Number(props.resonance ?? 4.5)}}\n  trailDecay={${Number(props.trailDecay ?? 0.9)}}\n  hold={${Boolean(props.hold ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'audio-mixer-rack',
    name: 'AudioMixerRack',
    category: 'audio',
    family: 'Spectral & Metering',
    engine: 'physics',
    isNew: true,
    summary:
      '4-channel strip mixing console plus Master bus with pointer-draggable vertical faders, rotary pan knobs, authentic Mute/Solo-in-Place routing, and animated RMS + Peak clip LED meters.',
    tags: ['mixer', 'faders', 'meters', 'console', 'audio'],
    supportsReplay: true,
    defaults: {
      masterLevel: 80,
      drive: 0.6,
      showPeakHold: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Studio',
        values: {
          masterLevel: 80,
          drive: 0.6,
          showPeakHold: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Hot Bus Drive',
        values: {
          masterLevel: 92,
          drive: 1.1,
          showPeakHold: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Headroom Safe',
        values: {
          masterLevel: 64,
          drive: 0.4,
          showPeakHold: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'masterLevel',
        label: 'Master Bus Fader',
        type: 'range',
        min: 0,
        max: 100,
        step: 2,
        unit: '%',
      },
      {
        key: 'drive',
        label: 'Signal Drive',
        type: 'range',
        min: 0.2,
        max: 1.4,
        step: 0.1,
        unit: 'x',
      },
      { key: 'showPeakHold', label: 'Peak Hold LEDs', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'masterLevel',
        type: 'number',
        defaultValue: '80',
        description: 'Master bus fader position from 0 to 100.',
      },
      {
        name: 'drive',
        type: 'number',
        defaultValue: '0.6',
        description: 'Input signal excitation multiplier driving RMS and peak meters.',
      },
      {
        name: 'showPeakHold',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders floating peak-hold segments on all five LED meter columns.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent highlight for fader rails, pan indicators, and Master bus badge.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset all channel faders, pan, mutes, and clip latches.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the console rack wrapper.',
      },
    ],
    sourceCode: AudioMixerRackSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <AudioMixerRack
          masterLevel={Number(props.masterLevel ?? 80)}
          drive={Number(props.drive ?? 0.6)}
          showPeakHold={Boolean(props.showPeakHold ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Drag faders &amp; pan knobs (double-click to reset) · Toggle M/S · Click top LED to clear Clip
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<AudioMixerRack\n  masterLevel={${Number(props.masterLevel ?? 80)}}\n  drive={${Number(props.drive ?? 0.6)}}\n  showPeakHold={${Boolean(props.showPeakHold ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'video-timeline-scrubber',
    name: 'VideoTimelineScrubber',
    category: 'audio',
    family: 'Timeline & Mastering',
    engine: 'canvas',
    isNew: true,
    summary:
      'Multi-track NLE timeline (V1/A1/FX) with High-DPI Canvas audio waveform envelopes, draggable scrubber playhead, zoomable ruler, Split-at-Playhead clip cutting, and 30fps SMPTE timecode readout.',
    tags: ['timeline', 'nle', 'scrubber', 'waveform', 'smpte'],
    supportsReplay: true,
    defaults: {
      zoom: 1.0,
      durationSec: 30,
      showWaveforms: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Edit Bay Standard',
        values: {
          zoom: 1.0,
          durationSec: 30,
          showWaveforms: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Precision Zoom',
        values: {
          zoom: 1.75,
          durationSec: 45,
          showWaveforms: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Compact Overview',
        values: {
          zoom: 0.75,
          durationSec: 20,
          showWaveforms: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'zoom',
        label: 'Timeline Zoom',
        type: 'range',
        min: 0.5,
        max: 2.5,
        step: 0.25,
        unit: 'x',
      },
      {
        key: 'durationSec',
        label: 'Sequence Span',
        type: 'range',
        min: 15,
        max: 60,
        step: 5,
        unit: 's',
      },
      { key: 'showWaveforms', label: 'A1 Audio Waveforms', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'zoom',
        type: 'number',
        defaultValue: '1.0',
        description: 'Horizontal timeline magnification multiplier (0.5x to 2.5x).',
      },
      {
        name: 'durationSec',
        type: 'number',
        defaultValue: '30',
        description: 'Total sequence span in seconds mapped to the 30fps SMPTE ruler.',
      },
      {
        name: 'showWaveforms',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders crisp Canvas waveform envelopes inside A1 audio clips.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for scrubber playhead, timecode badge, and V1 accents.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restore initial clips and rewind playhead.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer NLE container.',
      },
    ],
    sourceCode: VideoTimelineScrubberSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <VideoTimelineScrubber
          zoom={Number(props.zoom ?? 1.0)}
          durationSec={Number(props.durationSec ?? 30)}
          showWaveforms={Boolean(props.showWaveforms ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Drag playhead across ruler · Select a clip &amp; click Split · Adjust timeline zoom
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<VideoTimelineScrubber\n  zoom={${Number(props.zoom ?? 1.0)}}\n  durationSec={${Number(props.durationSec ?? 30)}}\n  showWaveforms={${Boolean(props.showWaveforms ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'equalizer-curve',
    name: 'EqualizerCurve',
    category: 'audio',
    family: 'Timeline & Mastering',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive 5-band parametric equalizer SVG magnitude response curve with draggable frequency/gain nodes, shaded gain fill, -12 to +12 dB grid, and Flat/Warm/Vocal/Air mastering presets.',
    tags: ['eq', 'equalizer', 'svg', 'mastering', 'parametric'],
    supportsReplay: true,
    defaults: {
      preset: 'warm',
      bandQ: 1.4,
      showGrid: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Analog Warm',
        values: {
          preset: 'warm',
          bandQ: 1.4,
          showGrid: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Vocal Presence',
        values: {
          preset: 'vocal',
          bandQ: 2.2,
          showGrid: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Open Air Shelf',
        values: {
          preset: 'air',
          bandQ: 1.0,
          showGrid: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'preset',
        label: 'EQ Curve Preset',
        type: 'select',
        options: [
          { label: 'Flat', value: 'flat' },
          { label: 'Warm', value: 'warm' },
          { label: 'Vocal', value: 'vocal' },
          { label: 'Air', value: 'air' },
        ],
      },
      {
        key: 'bandQ',
        label: 'Band Bandwidth (Q)',
        type: 'range',
        min: 0.6,
        max: 3.0,
        step: 0.2,
        unit: 'Q',
      },
      { key: 'showGrid', label: 'dB / Octave Grid', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'preset',
        type: "'flat' | 'warm' | 'vocal' | 'air'",
        defaultValue: "'warm'",
        description: 'Mastering curve preset initializing the 5 parametric EQ bands.',
      },
      {
        name: 'bandQ',
        type: 'number',
        defaultValue: '1.4',
        description: 'Parametric bell sharpness Q applied across active bands.',
      },
      {
        name: 'showGrid',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays -12 to +12 dB and logarithmic frequency grid lines.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary accent color for curve glow, area fill, and node rings.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restore the current preset curve.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: EqualizerCurveSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <EqualizerCurve
          preset={(props.preset as EqPresetId) ?? 'warm'}
          bandQ={Number(props.bandQ ?? 1.4)}
          showGrid={Boolean(props.showGrid ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Drag nodes to sculpt frequency &amp; dB · Double-click any node to flatten to 0 dB
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<EqualizerCurve\n  preset="${String(props.preset ?? 'warm')}"\n  bandQ={${Number(props.bandQ ?? 1.4)}}\n  showGrid={${Boolean(props.showGrid ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'vinyl-turntable',
    name: 'VinylTurntable',
    category: 'audio',
    family: 'Decks & Oscilloscopes',
    engine: 'canvas',
    isNew: true,
    summary:
      'Direct-drive turntable deck on High-DPI Canvas featuring rotating micro-grooved vinyl platter, quartz strobe dots ring, 33/45 RPM selector, +/-8% pitch fader, articulated S-tonearm, and Play/Cue transport.',
    tags: ['turntable', 'vinyl', 'dj', 'canvas', 'tonearm'],
    supportsReplay: true,
    defaults: {
      rpm: '33',
      pitchPercent: 0,
      playing: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: '33 RPM Quartz',
        values: {
          rpm: '33',
          pitchPercent: 0,
          playing: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: '45 RPM Club Push',
        values: {
          rpm: '45',
          pitchPercent: 3.5,
          playing: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Dub Slowdown',
        values: {
          rpm: '33',
          pitchPercent: -2.5,
          playing: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'rpm',
        label: 'Platter Speed',
        type: 'select',
        options: [
          { label: '33 RPM', value: '33' },
          { label: '45 RPM', value: '45' },
        ],
      },
      {
        key: 'pitchPercent',
        label: 'Pitch Offset',
        type: 'range',
        min: -8,
        max: 8,
        step: 0.5,
        unit: '%',
      },
      { key: 'playing', label: 'Motor Drive Active', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'rpm',
        type: '33 | 45',
        defaultValue: '33',
        description: 'Base direct-drive platter angular speed.',
      },
      {
        name: 'pitchPercent',
        type: 'number',
        defaultValue: '0',
        description: 'Fine pitch tempo offset from -8.0% to +8.0%.',
      },
      {
        name: 'playing',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Controls platter motor spin-up/brake and automatic tonearm drop.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent tint for strobe illuminator LED, record label ring, and stylus indicator.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset platter phase and outer groove tracking.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer deck frame.',
      },
    ],
    sourceCode: VinylTurntableSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <VinylTurntable
          rpm={Number(props.rpm ?? 33) === 45 ? 45 : 33}
          pitchPercent={Number(props.pitchPercent ?? 0)}
          playing={Boolean(props.playing ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Toggle Start/Stop or Cue to lift tonearm · Switch 33/45 RPM &amp; sweep pitch fader
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<VinylTurntable\n  rpm={${Number(props.rpm ?? 33) === 45 ? 45 : 33}}\n  pitchPercent={${Number(props.pitchPercent ?? 0)}}\n  playing={${Boolean(props.playing ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'oscilloscope-monitor',
    name: 'OscilloscopeMonitor',
    category: 'audio',
    family: 'Decks & Oscilloscopes',
    engine: 'canvas',
    isNew: true,
    summary:
      'Dual-channel phosphor CRT oscilloscope on High-DPI Canvas supporting time-domain waveforms and XY Lissajous figures across harmonic ratios (1:1, 3:2, 4:3, 5:4) with amplitude, phase, and persistence controls.',
    tags: ['oscilloscope', 'lissajous', 'waveform', 'canvas', 'crt'],
    supportsReplay: true,
    defaults: {
      mode: 'waveform',
      ratio: '3:2',
      amplitude: 0.75,
      phaseDeg: 45,
      persistence: 0.8,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Dual Time Domain',
        values: {
          mode: 'waveform',
          ratio: '3:2',
          amplitude: 0.75,
          phaseDeg: 45,
          persistence: 0.8,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Lissajous Knot 4:3',
        values: {
          mode: 'lissajous',
          ratio: '4:3',
          amplitude: 0.9,
          phaseDeg: 90,
          persistence: 0.95,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Harmonic Fifth 5:4',
        values: {
          mode: 'lissajous',
          ratio: '5:4',
          amplitude: 0.55,
          phaseDeg: 30,
          persistence: 0.45,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'mode',
        label: 'Scope Mode',
        type: 'select',
        options: [
          { label: 'Time Domain', value: 'waveform' },
          { label: 'XY Lissajous', value: 'lissajous' },
        ],
      },
      {
        key: 'ratio',
        label: 'Harmonic Ratio',
        type: 'select',
        options: [
          { label: '1:1 Unison', value: '1:1' },
          { label: '3:2 Fifth', value: '3:2' },
          { label: '4:3 Fourth', value: '4:3' },
          { label: '5:4 Major Third', value: '5:4' },
        ],
      },
      {
        key: 'amplitude',
        label: 'Gain Amplitude',
        type: 'range',
        min: 0.25,
        max: 1.0,
        step: 0.05,
        unit: 'x',
      },
      {
        key: 'phaseDeg',
        label: 'Phase Shift',
        type: 'range',
        min: 0,
        max: 360,
        step: 15,
        unit: 'deg',
      },
      {
        key: 'persistence',
        label: 'Phosphor Trail',
        type: 'range',
        min: 0.3,
        max: 1.0,
        step: 0.05,
      },
      { key: 'accentColor', label: 'Phosphor Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'mode',
        type: "'waveform' | 'lissajous'",
        defaultValue: "'waveform'",
        description: 'Switches between dual-channel time-domain and XY phase-scope rendering.',
      },
      {
        name: 'ratio',
        type: "'1:1' | '3:2' | '4:3' | '5:4'",
        defaultValue: "'3:2'",
        description: 'Frequency ratio between CH1 and CH2 oscillators.',
      },
      {
        name: 'amplitude',
        type: 'number',
        defaultValue: '0.75',
        description: 'Vertical and XY deflection scale factor (0.25 to 1.0).',
      },
      {
        name: 'phaseDeg',
        type: 'number',
        defaultValue: '45',
        description: 'Inter-channel phase angle offset in degrees (0 to 360).',
      },
      {
        name: 'persistence',
        type: 'number',
        defaultValue: '0.8',
        description: 'Phosphor CRT trace echo and scan-arc persistence factor.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary CRT phosphor trace hue.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset trace phase accumulator.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer bezel.',
      },
    ],
    sourceCode: OscilloscopeMonitorSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <OscilloscopeMonitor
          mode={(props.mode as ScopeDisplayMode) ?? 'waveform'}
          ratio={(props.ratio as HarmonicRatio) ?? '3:2'}
          amplitude={Number(props.amplitude ?? 0.75)}
          phaseDeg={Number(props.phaseDeg ?? 45)}
          persistence={Number(props.persistence ?? 0.8)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Toggle Waveform vs XY Lissajous · Select harmonic ratio or scrub phase offset
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<OscilloscopeMonitor\n  mode="${String(props.mode ?? 'waveform')}"\n  ratio="${String(props.ratio ?? '3:2')}"\n  amplitude={${Number(props.amplitude ?? 0.75)}}\n  phaseDeg={${Number(props.phaseDeg ?? 45)}}\n  persistence={${Number(props.persistence ?? 0.8)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
