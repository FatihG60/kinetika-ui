import React, { useRef } from 'react';
import { Aperture, ArrowUpRight, Crosshair, Scan } from 'lucide-react';
import type { ComponentEntry } from '../types/studio';

import { FluidGradient } from '../components/kit/backgrounds/FluidGradient';
import { ShaderWaves } from '../components/kit/backgrounds/ShaderWaves';
import { LightBeams } from '../components/kit/backgrounds/LightBeams';
import { CircuitFlash } from '../components/kit/backgrounds/CircuitFlash';
import { LiquidOrb } from '../components/kit/tactile/LiquidOrb';
import { GlassCursor } from '../components/kit/cursors/GlassCursor';

import FluidGradientSource from '../components/kit/backgrounds/FluidGradient.tsx?raw';
import ShaderWavesSource from '../components/kit/backgrounds/ShaderWaves.tsx?raw';
import LightBeamsSource from '../components/kit/backgrounds/LightBeams.tsx?raw';
import CircuitFlashSource from '../components/kit/backgrounds/CircuitFlash.tsx?raw';
import LiquidOrbSource from '../components/kit/tactile/LiquidOrb.tsx?raw';
import GlassCursorSource from '../components/kit/cursors/GlassCursor.tsx?raw';

const GlassCursorPlaygroundPreview: React.FC<{ props: Record<string, unknown> }> = ({
  props,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const accent = String(props.accentColor ?? '#3B82F6');
  const blurPx = Number(props.blurPx ?? 8);
  const size = Number(props.size ?? 48);

  return (
    <div
      ref={stageRef}
      className="relative flex h-[420px] w-full flex-col justify-between overflow-hidden rounded-lg border border-[#1E2230] bg-[#0B0D13] p-6 select-none"
      style={{ cursor: 'none' }}
    >
      {/* Subtle high-frequency geometric substrate so optical blur & refraction pop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          backgroundImage:
            'radial-gradient(circle at 28% 36%, rgba(59,130,246,0.22), transparent 48%), radial-gradient(circle at 74% 66%, rgba(96,165,250,0.16), transparent 44%), linear-gradient(to right, rgba(30,34,48,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(30,34,48,0.6) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 100% 100%, 28px 28px, 28px 28px',
        }}
      />

      <GlassCursor
        containerRef={stageRef}
        size={size}
        blurPx={blurPx}
        stiffness={Number(props.stiffness ?? 0.2)}
        magneticStrength={Number(props.magneticStrength ?? 0.4)}
        accentColor={accent}
        showCrosshair={Boolean(props.showCrosshair ?? true)}
      />

      <div className="relative z-10 flex items-center justify-between font-mono text-[11px] text-[#636875]">
        <span>OPTICAL REFRACTION // GLASS LENS</span>
        <span>SWEEP ACROSS GRID &amp; TARGETS</span>
      </div>

      <div className="relative z-10 flex flex-col items-center gap-5 py-4 text-center">
        <div className="space-y-1">
          <div className="font-mono text-[10px] tracking-[0.22em] text-[#636875] uppercase">
            Specimen 04 // Backdrop Dispersion
          </div>
          <div className="text-xl font-semibold tracking-tight text-[#ECEEF2] sm:text-2xl">
            Frosted Optical Lens Surface
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            data-cursor-magnetic
            data-cursor-label="DEPLOY"
            className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#161922]/90 px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]"
          >
            <Aperture className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
            <span>Deploy Optics</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            data-cursor-magnetic
            data-cursor-label="CALIBRATE"
            className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#161922]/90 px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]"
          >
            <Scan className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
            <span>Calibrate Lens</span>
          </button>

          <div
            data-cursor-label="REFRACT"
            className="flex items-center gap-2 rounded-md border border-dashed border-[#2A2F40] bg-[#0F1117]/85 px-4 py-2.5 font-mono text-[11.5px] text-[#9499A6]"
          >
            <Crosshair className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
            <span>Free-Field Zone</span>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-[#1E2230] pt-3 text-[11px] text-[#636875]">
        <span>Lens morphs magnetically onto [data-cursor-magnetic] elements</span>
        <span className="font-mono tabular-nums" style={{ color: accent }}>
          blur={blurPx}px size={size}px
        </span>
      </div>
    </div>
  );
};

export const WEBGL_CATALOG: ComponentEntry[] = [
  {
    id: 'fluid-gradient',
    name: 'FluidGradient',
    category: 'backgrounds',
    family: 'Shaders & Fields',
    engine: 'webgl',
    isNew: true,
    summary:
      'WebGL1 domain-warped FBM liquid mesh gradient with filmic micro-grain, 3 customizable color folds, pointer vortex swirl, and Canvas 2D fallback.',
    tags: ['webgl', 'glsl', 'shader', 'gradient', 'fbm', 'fluid'],
    supportsReplay: false,
    defaults: {
      colorA: '#0B1021',
      colorB: '#2563EB',
      colorC: '#60A5FA',
      speed: 0.6,
      warpIntensity: 1.4,
      grainAmount: 0.04,
      interactive: true,
    },
    presets: [
      {
        label: 'Cobalt Silk',
        values: {
          colorA: '#0B1021',
          colorB: '#2563EB',
          colorC: '#60A5FA',
          speed: 0.6,
          warpIntensity: 1.4,
          grainAmount: 0.04,
          interactive: true,
        },
      },
      {
        label: 'Obsidian Mist',
        values: {
          colorA: '#0A0B0E',
          colorB: '#1E293B',
          colorC: '#9499A6',
          speed: 0.3,
          warpIntensity: 0.9,
          grainAmount: 0.02,
          interactive: true,
        },
      },
      {
        label: 'Turbulent Current',
        values: {
          colorA: '#090E1C',
          colorB: '#1D4ED8',
          colorC: '#93C5FD',
          speed: 1.2,
          warpIntensity: 2.3,
          grainAmount: 0.07,
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'speed', label: 'Flow Speed', type: 'range', min: 0.1, max: 2.0, step: 0.1, unit: 'x' },
      { key: 'warpIntensity', label: 'Warp Intensity', type: 'range', min: 0.2, max: 3.0, step: 0.1 },
      { key: 'grainAmount', label: 'Filmic Grain', type: 'range', min: 0.0, max: 0.12, step: 0.01 },
      { key: 'interactive', label: 'Pointer Vortex', type: 'boolean' },
      { key: 'colorA', label: 'Base Color A', type: 'color' },
      { key: 'colorB', label: 'Midtone Color B', type: 'color' },
      { key: 'colorC', label: 'Highlight Color C', type: 'color' },
    ],
    propDocs: [
      { name: 'colorA', type: 'string', defaultValue: "'#0B1021'", description: 'Deep base gradient color.' },
      { name: 'colorB', type: 'string', defaultValue: "'#2563EB'", description: 'Primary liquid midtone fold color.' },
      { name: 'colorC', type: 'string', defaultValue: "'#60A5FA'", description: 'Crest highlight gradient color.' },
      { name: 'speed', type: 'number', defaultValue: '0.6', description: 'Shader time progression multiplier.' },
      { name: 'warpIntensity', type: 'number', defaultValue: '1.4', description: 'Double domain-warp FBM turbulence strength.' },
      { name: 'grainAmount', type: 'number', defaultValue: '0.04', description: 'Temporal filmic micro-grain amplitude.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Applies smooth rotational vortex around the pointer.' },
    ],
    sourceCode: FluidGradientSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <FluidGradient
          colorA={String(props.colorA ?? '#0B1021')}
          colorB={String(props.colorB ?? '#2563EB')}
          colorC={String(props.colorC ?? '#60A5FA')}
          speed={Number(props.speed ?? 0.6)}
          warpIntensity={Number(props.warpIntensity ?? 1.4)}
          grainAmount={Number(props.grainAmount ?? 0.04)}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <FluidGradient\n    colorA="${String(props.colorA ?? '#0B1021')}"\n    colorB="${String(props.colorB ?? '#2563EB')}"\n    colorC="${String(props.colorC ?? '#60A5FA')}"\n    speed={${Number(props.speed ?? 0.6)}}\n    warpIntensity={${Number(props.warpIntensity ?? 1.4)}}\n    grainAmount={${Number(props.grainAmount ?? 0.04)}}\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'shader-waves',
    name: 'ShaderWaves',
    category: 'backgrounds',
    family: 'Shaders & Fields',
    engine: 'webgl',
    isNew: true,
    summary:
      'WebGL1 multi-octave chromatic silk ribbon interference waves with crisp filament cores, pointer ripple coupling, and Canvas 2D fallback.',
    tags: ['webgl', 'glsl', 'waves', 'interference', 'ribbons', 'shader'],
    supportsReplay: false,
    defaults: {
      waveCount: 5,
      amplitude: 0.24,
      speed: 0.8,
      baseColor: '#1E3A8A',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Chromatic Silk',
        values: {
          waveCount: 5,
          amplitude: 0.24,
          speed: 0.8,
          baseColor: '#1E3A8A',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Dense Harmonics',
        values: {
          waveCount: 8,
          amplitude: 0.34,
          speed: 1.4,
          baseColor: '#1D4ED8',
          accentColor: '#60A5FA',
          backgroundColor: '#080A0F',
          interactive: true,
        },
      },
      {
        label: 'Calm Telemetry',
        values: {
          waveCount: 3,
          amplitude: 0.14,
          speed: 0.4,
          baseColor: '#2A2F40',
          accentColor: '#ECEEF2',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'waveCount', label: 'Wave Ribbons', type: 'range', min: 2, max: 10, step: 1 },
      { key: 'amplitude', label: 'Amplitude', type: 'range', min: 0.05, max: 0.5, step: 0.01 },
      { key: 'speed', label: 'Wave Speed', type: 'range', min: 0.1, max: 2.5, step: 0.1, unit: 'x' },
      { key: 'interactive', label: 'Pointer Ripples', type: 'boolean' },
      { key: 'baseColor', label: 'Base Color', type: 'color' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
      { key: 'backgroundColor', label: 'Background Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'waveCount', type: 'number', defaultValue: '5', description: 'Number of overlapping chromatic silk wave layers (2 to 10).' },
      { name: 'amplitude', type: 'number', defaultValue: '0.24', description: 'Normalized vertical excursion of the multi-octave harmonics.' },
      { name: 'speed', type: 'number', defaultValue: '0.8', description: 'Wave phase propagation speed multiplier.' },
      { name: 'baseColor', type: 'string', defaultValue: "'#1E3A8A'", description: 'Deep lower-octave ribbon halo color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Primary luminous ridge and ripple color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque stage substrate fill color.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Couples localized standing wave ripples to pointer coordinates.' },
    ],
    sourceCode: ShaderWavesSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <ShaderWaves
          waveCount={Number(props.waveCount ?? 5)}
          amplitude={Number(props.amplitude ?? 0.24)}
          speed={Number(props.speed ?? 0.8)}
          baseColor={String(props.baseColor ?? '#1E3A8A')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <ShaderWaves\n    waveCount={${Number(props.waveCount ?? 5)}}\n    amplitude={${Number(props.amplitude ?? 0.24)}}\n    speed={${Number(props.speed ?? 0.8)}}\n    baseColor="${String(props.baseColor ?? '#1E3A8A')}"\n    accentColor="${String(props.accentColor ?? '#3B82F6')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'light-beams',
    name: 'LightBeams',
    category: 'backgrounds',
    family: 'Shaders & Fields',
    engine: 'webgl',
    isNew: true,
    summary:
      'WebGL1 volumetric architectural light shafts sweeping through FBM atmospheric haze with pointer emitter tilt and Canvas 2D fallback.',
    tags: ['webgl', 'glsl', 'volumetric', 'beams', 'haze', 'lighting'],
    supportsReplay: false,
    defaults: {
      beamCount: 5,
      spread: 0.42,
      speed: 0.7,
      intensity: 0.85,
      beamColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Gallery Shafts',
        values: {
          beamCount: 5,
          spread: 0.42,
          speed: 0.7,
          intensity: 0.85,
          beamColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Cathedral Wide',
        values: {
          beamCount: 8,
          spread: 0.63,
          speed: 1.1,
          intensity: 1.2,
          beamColor: '#60A5FA',
          backgroundColor: '#07090E',
          interactive: true,
        },
      },
      {
        label: 'Monolith Focus',
        values: {
          beamCount: 3,
          spread: 0.27,
          speed: 0.4,
          intensity: 0.65,
          beamColor: '#ECEEF2',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'beamCount', label: 'Beam Count', type: 'range', min: 2, max: 10, step: 1 },
      { key: 'spread', label: 'Angular Spread', type: 'range', min: 0.15, max: 0.9, step: 0.03 },
      { key: 'speed', label: 'Sweep Speed', type: 'range', min: 0.1, max: 2.0, step: 0.1, unit: 'x' },
      { key: 'intensity', label: 'Luminance', type: 'range', min: 0.2, max: 1.5, step: 0.05 },
      { key: 'interactive', label: 'Pointer Tilt', type: 'boolean' },
      { key: 'beamColor', label: 'Beam Color', type: 'color' },
      { key: 'backgroundColor', label: 'Background Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'beamCount', type: 'number', defaultValue: '5', description: 'Number of volumetric ceiling light cones (2 to 10).' },
      { name: 'spread', type: 'number', defaultValue: '0.42', description: 'Angular fan spread and individual shaft cone width.' },
      { name: 'speed', type: 'number', defaultValue: '0.7', description: 'Shaft oscillation and atmospheric haze drift speed.' },
      { name: 'intensity', type: 'number', defaultValue: '0.85', description: 'Volumetric light brightness multiplier.' },
      { name: 'beamColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Primary tint color of the volumetric light rays.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque gallery backdrop color.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Steers the overhead emitter angle smoothly with pointer movement.' },
    ],
    sourceCode: LightBeamsSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <LightBeams
          beamCount={Number(props.beamCount ?? 5)}
          spread={Number(props.spread ?? 0.42)}
          speed={Number(props.speed ?? 0.7)}
          intensity={Number(props.intensity ?? 0.85)}
          beamColor={String(props.beamColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <LightBeams\n    beamCount={${Number(props.beamCount ?? 5)}}\n    spread={${Number(props.spread ?? 0.42)}}\n    speed={${Number(props.speed ?? 0.7)}}\n    intensity={${Number(props.intensity ?? 0.85)}}\n    beamColor="${String(props.beamColor ?? '#3B82F6')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'circuit-flash',
    name: 'CircuitFlash',
    category: 'backgrounds',
    family: 'Shaders & Fields',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D procedural PCB Manhattan/45-degree trace and via network with electric signal packets firing periodically and on pointer click.',
    tags: ['canvas', 'pcb', 'circuit', 'traces', 'pulses', 'background'],
    supportsReplay: false,
    defaults: {
      gridPitch: 28,
      packetSpeed: 180,
      pulseRate: 3.5,
      traceColor: '#1C2333',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Silicon Bus',
        values: {
          gridPitch: 28,
          packetSpeed: 180,
          pulseRate: 3.5,
          traceColor: '#1C2333',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Overclocked Matrix',
        values: {
          gridPitch: 22,
          packetSpeed: 280,
          pulseRate: 6.0,
          traceColor: '#1E273B',
          accentColor: '#60A5FA',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Schematic Low-Power',
        values: {
          gridPitch: 36,
          packetSpeed: 120,
          pulseRate: 1.5,
          traceColor: '#252B3B',
          accentColor: '#22C55E',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'gridPitch', label: 'Track Pitch', type: 'range', min: 18, max: 48, step: 2, unit: 'px' },
      { key: 'packetSpeed', label: 'Signal Speed', type: 'range', min: 60, max: 420, step: 20, unit: 'px/s' },
      { key: 'pulseRate', label: 'Pulse Rate', type: 'range', min: 0.5, max: 8.0, step: 0.5, unit: '/s' },
      { key: 'interactive', label: 'Click Bursts', type: 'boolean' },
      { key: 'traceColor', label: 'Trace Color', type: 'color' },
      { key: 'accentColor', label: 'Signal Accent', type: 'color' },
      { key: 'backgroundColor', label: 'Substrate Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'gridPitch', type: 'number', defaultValue: '28', description: 'Spacing in CSS pixels between routed PCB grid tracks.' },
      { name: 'packetSpeed', type: 'number', defaultValue: '180', description: 'Velocity of traveling electric signal streaks in pixels/sec.' },
      { name: 'pulseRate', type: 'number', defaultValue: '3.5', description: 'Average autonomous signal packets fired per second.' },
      { name: 'traceColor', type: 'string', defaultValue: "'#1C2333'", description: 'Dormant copper trace and via pad color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Luminous color for signal streaks, node flashes, and click rings.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque PCB substrate fill color.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Enables hover proximity trace glow and click-to-fire radial bursts.' },
    ],
    sourceCode: CircuitFlashSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <CircuitFlash
          gridPitch={Number(props.gridPitch ?? 28)}
          packetSpeed={Number(props.packetSpeed ?? 180)}
          pulseRate={Number(props.pulseRate ?? 3.5)}
          traceColor={String(props.traceColor ?? '#1C2333')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <CircuitFlash\n    gridPitch={${Number(props.gridPitch ?? 28)}}\n    packetSpeed={${Number(props.packetSpeed ?? 180)}}\n    pulseRate={${Number(props.pulseRate ?? 3.5)}}\n    traceColor="${String(props.traceColor ?? '#1C2333')}"\n    accentColor="${String(props.accentColor ?? '#3B82F6')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'liquid-orb',
    name: 'LiquidOrb',
    category: 'tactile',
    family: 'Orbs & Shapes',
    engine: 'webgl',
    isNew: true,
    summary:
      '3D SDF raymarched glossy iridescent liquid orb with Fresnel rim glow, gyroid surface displacement, pointer-tracked specular coat, and Canvas 2D fallback.',
    tags: ['webgl', '3d', 'orb', 'sdf', 'fresnel', 'iridescent', 'ai'],
    supportsReplay: false,
    defaults: {
      orbScale: 1.0,
      distort: 0.35,
      speed: 1.0,
      glowIntensity: 0.9,
      coreColor: '#111C3D',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Iridescent Core',
        values: {
          orbScale: 1.0,
          distort: 0.35,
          speed: 1.0,
          glowIntensity: 0.9,
          coreColor: '#111C3D',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Ferrofluid Surge',
        values: {
          orbScale: 1.2,
          distort: 0.65,
          speed: 1.6,
          glowIntensity: 1.3,
          coreColor: '#0B132B',
          accentColor: '#60A5FA',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Mercury Pearl',
        values: {
          orbScale: 0.85,
          distort: 0.15,
          speed: 0.5,
          glowIntensity: 0.6,
          coreColor: '#1E2433',
          accentColor: '#ECEEF2',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'orbScale', label: 'Orb Scale', type: 'range', min: 0.5, max: 1.5, step: 0.05 },
      { key: 'distort', label: 'Surface Distort', type: 'range', min: 0.0, max: 0.9, step: 0.05 },
      { key: 'speed', label: 'Flow Speed', type: 'range', min: 0.1, max: 2.5, step: 0.1, unit: 'x' },
      { key: 'glowIntensity', label: 'Fresnel Glow', type: 'range', min: 0.2, max: 1.6, step: 0.1 },
      { key: 'interactive', label: 'Specular Track', type: 'boolean' },
      { key: 'coreColor', label: 'Core Color', type: 'color' },
      { key: 'accentColor', label: 'Rim Accent', type: 'color' },
      { key: 'backgroundColor', label: 'Stage Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'orbScale', type: 'number', defaultValue: '1.0', description: 'Relative 3D radius scale of the liquid sphere (0.5 to 1.5).' },
      { name: 'distort', type: 'number', defaultValue: '0.35', description: 'Multi-octave 3D gyroid surface displacement amplitude.' },
      { name: 'speed', type: 'number', defaultValue: '1.0', description: 'Animation speed multiplier for liquid surface motion.' },
      { name: 'glowIntensity', type: 'number', defaultValue: '0.9', description: 'Fresnel rim iridescence and outer atmospheric halo multiplier.' },
      { name: 'coreColor', type: 'string', defaultValue: "'#111C3D'", description: 'Deep interior shading color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Fresnel edge glow and subsurface highlight tint.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque stage backdrop fill color.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Tracks pointer position for dynamic key specular lighting and surface bias.' },
    ],
    sourceCode: LiquidOrbSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
          <LiquidOrb
            orbScale={Number(props.orbScale ?? 1.0)}
            distort={Number(props.distort ?? 0.35)}
            speed={Number(props.speed ?? 1.0)}
            glowIntensity={Number(props.glowIntensity ?? 0.9)}
            coreColor={String(props.coreColor ?? '#111C3D')}
            accentColor={String(props.accentColor ?? '#3B82F6')}
            backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
            interactive={Boolean(props.interactive ?? true)}
          />
        </div>
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <LiquidOrb\n    orbScale={${Number(props.orbScale ?? 1.0)}}\n    distort={${Number(props.distort ?? 0.35)}}\n    speed={${Number(props.speed ?? 1.0)}}\n    glowIntensity={${Number(props.glowIntensity ?? 0.9)}}\n    coreColor="${String(props.coreColor ?? '#111C3D')}"\n    accentColor="${String(props.accentColor ?? '#3B82F6')}"\n    backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'glass-cursor',
    name: 'GlassCursor',
    category: 'cursors',
    family: 'Custom Cursors',
    engine: 'physics',
    isNew: true,
    summary:
      'Container-scoped optical frosted glass lens cursor with backdrop-filter blur, specular refraction rim, chromatic ring, and magnetic morphing on [data-cursor-magnetic].',
    tags: ['cursor', 'glass', 'lens', 'magnetic', 'backdrop-filter', 'optics'],
    supportsReplay: false,
    defaults: {
      size: 48,
      blurPx: 8,
      stiffness: 0.2,
      magneticStrength: 0.4,
      accentColor: '#3B82F6',
      showCrosshair: true,
    },
    presets: [
      {
        label: 'Optical Loupe',
        values: {
          size: 48,
          blurPx: 8,
          stiffness: 0.2,
          magneticStrength: 0.4,
          accentColor: '#3B82F6',
          showCrosshair: true,
        },
      },
      {
        label: 'Heavy Frosted Magnifier',
        values: {
          size: 64,
          blurPx: 14,
          stiffness: 0.14,
          magneticStrength: 0.55,
          accentColor: '#60A5FA',
          showCrosshair: true,
        },
      },
      {
        label: 'Crisp Precision Ring',
        values: {
          size: 36,
          blurPx: 4,
          stiffness: 0.32,
          magneticStrength: 0.25,
          accentColor: '#ECEEF2',
          showCrosshair: false,
        },
      },
    ],
    controls: [
      { key: 'size', label: 'Lens Diameter', type: 'range', min: 24, max: 96, step: 4, unit: 'px' },
      { key: 'blurPx', label: 'Backdrop Blur', type: 'range', min: 0, max: 20, step: 1, unit: 'px' },
      { key: 'stiffness', label: 'Spring Stiffness', type: 'range', min: 0.06, max: 0.42, step: 0.02 },
      { key: 'magneticStrength', label: 'Magnetic Pull', type: 'range', min: 0.0, max: 0.75, step: 0.05 },
      { key: 'showCrosshair', label: 'Optical Crosshair', type: 'boolean' },
      { key: 'accentColor', label: 'Rim Accent', type: 'color' },
    ],
    propDocs: [
      { name: 'size', type: 'number', defaultValue: '48', description: 'Resting circular glass lens diameter in CSS pixels.' },
      { name: 'blurPx', type: 'number', defaultValue: '8', description: 'CSS backdrop-filter Gaussian blur radius inside the lens.' },
      { name: 'stiffness', type: 'number', defaultValue: '0.2', description: 'Frame-rate-independent spring tracking stiffness (0.04 to 0.48).' },
      { name: 'magneticStrength', type: 'number', defaultValue: '0.4', description: 'Magnetic center pull toward [data-cursor-magnetic] elements.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Tint for the chromatic rim highlight and focus dot.' },
      { name: 'showCrosshair', type: 'boolean', defaultValue: 'true', description: 'Renders subtle hairline crosshairs inside the optical lens.' },
      { name: 'containerRef', type: 'RefObject<HTMLElement | null>', defaultValue: 'undefined', description: 'Optional container ref scoping cursor tracking to a stage element.' },
    ],
    sourceCode: GlassCursorSource,
    renderPreview: (props) => <GlassCursorPlaygroundPreview props={props} />,
    generateUsage: (props) =>
      `<GlassCursor\n  size={${Number(props.size ?? 48)}}\n  blurPx={${Number(props.blurPx ?? 8)}}\n  stiffness={${Number(props.stiffness ?? 0.2)}}\n  magneticStrength={${Number(props.magneticStrength ?? 0.4)}}\n  showCrosshair={${Boolean(props.showCrosshair ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
