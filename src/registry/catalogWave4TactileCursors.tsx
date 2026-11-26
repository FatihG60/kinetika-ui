import React, { useRef } from 'react';
import {
  Activity,
  ArrowUpRight,
  Compass,
  Crosshair,
  Grid,
  Layers,
  Sparkles,
  Waves,
} from 'lucide-react';
import type { ComponentEntry } from '../types/studio';

import { ChromeOrbit } from '../components/kit/tactile/ChromeOrbit';
import {
  MagneticSwitch,
  type MagneticSwitchStyle,
} from '../components/kit/tactile/MagneticSwitch';
import { SpinViewer } from '../components/kit/tactile/SpinViewer';
import { ArcCursor } from '../components/kit/cursors/ArcCursor';
import { TesseraTrail } from '../components/kit/cursors/TesseraTrail';
import { RibbonPulseCursor } from '../components/kit/cursors/RibbonPulseCursor';

import ChromeOrbitSource from '../components/kit/tactile/ChromeOrbit.tsx?raw';
import MagneticSwitchSource from '../components/kit/tactile/MagneticSwitch.tsx?raw';
import SpinViewerSource from '../components/kit/tactile/SpinViewer.tsx?raw';
import ArcCursorSource from '../components/kit/cursors/ArcCursor.tsx?raw';
import TesseraTrailSource from '../components/kit/cursors/TesseraTrail.tsx?raw';
import RibbonPulseCursorSource from '../components/kit/cursors/RibbonPulseCursor.tsx?raw';

const ArcCursorPlayground: React.FC<{ props: Record<string, unknown> }> = ({ props }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const accent = String(props.accentColor ?? '#3B82F6');
  const radius = Number(props.radius ?? 22);
  const arcSpanDeg = Number(props.arcSpanDeg ?? 108);

  return (
    <div
      ref={stageRef}
      className="relative flex h-[420px] w-full flex-col justify-between overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-6 select-none"
      style={{ cursor: 'none' }}
    >
      <ArcCursor
        containerRef={stageRef}
        radius={radius}
        arcSpanDeg={arcSpanDeg}
        stiffness={Number(props.stiffness ?? 0.2)}
        accentColor={accent}
        showVelocity={Boolean(props.showVelocity ?? true)}
      />

      <div className="relative z-10 flex items-center justify-between font-mono text-[11px] text-[#636875]">
        <span>SEGMENTED RADIAL ARC // SVG RETICLE</span>
        <span>WHIP POINTER &amp; CLICK TO TIGHTEN</span>
      </div>

      <div className="relative z-10 flex flex-wrap items-center justify-center gap-4 py-6">
        <button
          type="button"
          data-cursor-magnetic
          className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#161922] px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]"
        >
          <Compass className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
          <span>Engage Lock</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          data-cursor-magnetic
          className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#161922] px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]"
        >
          <Crosshair className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
          <span>Calibrate Span</span>
        </button>

        <div className="flex items-center gap-2 rounded-md border border-dashed border-[#2A2F40] bg-[#0F1117] px-4 py-2.5 font-mono text-[11.5px] text-[#9499A6]">
          <Activity className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
          <span>Hold Click to Contract</span>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-[#1E2230] pt-3 font-mono text-[11px] text-[#636875]">
        <span>Dual opposing SVG arcs spin from velocity and cinch inward on pointer press</span>
        <span className="tabular-nums" style={{ color: accent }}>
          r={radius}px span={arcSpanDeg}deg
        </span>
      </div>
    </div>
  );
};

const TesseraTrailPlayground: React.FC<{ props: Record<string, unknown> }> = ({ props }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const accent = String(props.accentColor ?? '#3B82F6');
  const tileSize = Number(props.tileSize ?? 14);
  const spawnDistance = Number(props.spawnDistance ?? 18);

  return (
    <div
      ref={stageRef}
      className="relative flex h-[420px] w-full flex-col justify-between overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-6 select-none"
      style={{ cursor: 'none' }}
    >
      <TesseraTrail
        containerRef={stageRef}
        tileSize={tileSize}
        spawnDistance={spawnDistance}
        fadeSpeed={Number(props.fadeSpeed ?? 1.2)}
        rotateTiles={Boolean(props.rotateTiles ?? true)}
        accentColor={accent}
      />

      <div className="relative z-10 flex items-center justify-between font-mono text-[11px] text-[#636875]">
        <span>ARCHITECTURAL TESSERA STAMP // CANVAS 2D</span>
        <span>TRACE &amp; CLICK FOR MOSAIC BURST</span>
      </div>

      <div className="relative z-10 flex flex-wrap items-center justify-center gap-4 py-6">
        <div className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#0F1117]/85 px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] backdrop-blur-sm">
          <Grid className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
          <span>Distance-Quantized Stamp</span>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#0F1117]/85 px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] backdrop-blur-sm">
          <Layers className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
          <span>3-Variant Tesserae</span>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#0F1117]/85 px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] backdrop-blur-sm">
          <Sparkles className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
          <span>Radial Click Burst</span>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-[#1E2230] pt-3 font-mono text-[11px] text-[#636875]">
        <span>Crisp geometric tessera tiles stamp evenly along high-speed pointer paths</span>
        <span className="tabular-nums" style={{ color: accent }}>
          tile={tileSize}px step={spawnDistance}px
        </span>
      </div>
    </div>
  );
};

const RibbonPulsePlayground: React.FC<{ props: Record<string, unknown> }> = ({ props }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const accent = String(props.accentColor ?? '#3B82F6');
  const strandCount = Number(props.strandCount ?? 3);
  const waveAmplitude = Number(props.waveAmplitude ?? 12);

  return (
    <div
      ref={stageRef}
      className="relative flex h-[420px] w-full flex-col justify-between overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-6 select-none"
      style={{ cursor: 'none' }}
    >
      <RibbonPulseCursor
        containerRef={stageRef}
        strandCount={strandCount}
        trailPoints={Number(props.trailPoints ?? 28)}
        waveAmplitude={waveAmplitude}
        accentColor={accent}
      />

      <div className="relative z-10 flex items-center justify-between font-mono text-[11px] text-[#636875]">
        <span>HARMONIC SINE RIBBON // CANVAS 2D</span>
        <span>SWEEP &amp; CLICK FOR SHOCKWAVES</span>
      </div>

      <div className="relative z-10 flex flex-wrap items-center justify-center gap-4 py-6">
        <div className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#0F1117]/85 px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] backdrop-blur-sm">
          <Waves className="h-3.5 w-3.5" style={{ color: accent }} strokeWidth={1.5} />
          <span>Phase-Shifted Strands</span>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#0F1117]/85 px-4 py-2.5 text-[12.5px] font-medium text-[#ECEEF2] backdrop-blur-sm">
          <Activity className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
          <span>Velocity Modulation</span>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-[#1E2230] pt-3 font-mono text-[11px] text-[#636875]">
        <span>Multi-strand sine waves ripple along a spring spine with click shockwave rings</span>
        <span className="tabular-nums" style={{ color: accent }}>
          strands={strandCount} amp={waveAmplitude}px
        </span>
      </div>
    </div>
  );
};

export const WAVE4_TACTILE_CURSORS_CATALOG: ComponentEntry[] = [
  {
    id: 'chrome-orbit',
    name: 'ChromeOrbit',
    category: 'tactile',
    family: 'Orbs & Shapes',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D brushed specular metallic sphere encircled by a depth-sorted 3D chrome ring and orbiting satellite spheres with drag-to-tilt inertia.',
    tags: ['3d', 'chrome', 'orbit', 'sphere', 'metallic', 'canvas'],
    supportsReplay: false,
    defaults: {
      satelliteCount: 5,
      orbitSpeed: 0.75,
      ringTilt: 22,
      chromeColor: '#C8D0DC',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Anodized Studio Chrome',
        values: {
          satelliteCount: 5,
          orbitSpeed: 0.75,
          ringTilt: 22,
          chromeColor: '#C8D0DC',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'High-Velocity Constellation',
        values: {
          satelliteCount: 8,
          orbitSpeed: 1.45,
          ringTilt: -24,
          chromeColor: '#DDE4F0',
          accentColor: '#60A5FA',
          backgroundColor: '#08090C',
          interactive: true,
        },
      },
      {
        label: 'Monolith Slow Eclipse',
        values: {
          satelliteCount: 3,
          orbitSpeed: 0.35,
          ringTilt: 38,
          chromeColor: '#B8C0CE',
          accentColor: '#ECEEF2',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'satelliteCount', label: 'Satellite Count', type: 'range', min: 2, max: 10, step: 1 },
      {
        key: 'orbitSpeed',
        label: 'Orbit Speed',
        type: 'range',
        min: 0,
        max: 2.5,
        step: 0.05,
        unit: 'rad/s',
      },
      {
        key: 'ringTilt',
        label: 'Ring Tilt',
        type: 'range',
        min: -60,
        max: 60,
        step: 2,
        unit: 'deg',
      },
      { key: 'interactive', label: 'Drag to Tilt', type: 'boolean' },
      { key: 'chromeColor', label: 'Chrome Tint', type: 'color' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
      { key: 'backgroundColor', label: 'Canvas Fill', type: 'color' },
    ],
    propDocs: [
      {
        name: 'satelliteCount',
        type: 'number',
        defaultValue: '5',
        description: 'Number of chrome satellite spheres orbiting along the 3D ring.',
      },
      {
        name: 'orbitSpeed',
        type: 'number',
        defaultValue: '0.75',
        description: 'Orbital angular speed of satellites in radians per second.',
      },
      {
        name: 'ringTilt',
        type: 'number',
        defaultValue: '22',
        description: 'Base pitch inclination angle of the orbital plane in degrees.',
      },
      {
        name: 'chromeColor',
        type: 'string',
        defaultValue: "'#C8D0DC'",
        description: 'Metallic specular base tint for the brushed core sphere, ring, and satellites.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Luminous bounce reflection, ring wave glint, and beacon rim color.',
      },
      {
        name: 'backgroundColor',
        type: 'string',
        defaultValue: "'#0A0B0E'",
        description: 'Opaque background fill behind the 3D chrome assembly.',
      },
      {
        name: 'interactive',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Enables pointer drag-to-tilt and yaw inertia across the 3D scene.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional wrapper className.',
      },
    ],
    sourceCode: ChromeOrbitSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <ChromeOrbit
          satelliteCount={Number(props.satelliteCount ?? 5)}
          orbitSpeed={Number(props.orbitSpeed ?? 0.75)}
          ringTilt={Number(props.ringTilt ?? 22)}
          chromeColor={String(props.chromeColor ?? '#C8D0DC')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<ChromeOrbit\n  satelliteCount={${Number(props.satelliteCount ?? 5)}}\n  orbitSpeed={${Number(props.orbitSpeed ?? 0.75)}}\n  ringTilt={${Number(props.ringTilt ?? 22)}}\n  chromeColor="${String(props.chromeColor ?? '#C8D0DC')}"\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  interactive={${Boolean(props.interactive ?? true)}}\n/>`,
  },

  {
    id: 'magnetic-switch',
    name: 'MagneticSwitch',
    category: 'tactile',
    family: 'Tactile & Physics',
    engine: 'physics',
    isNew: true,
    summary:
      'Industrial anodized hardware switch panel supporting bat toggle, illuminated rocker, and load breaker actuators with spring detent snap, LED state jewel, and synthesized Web Audio click.',
    tags: ['switch', 'toggle', 'breaker', 'hardware', 'physics', 'audio'],
    supportsReplay: false,
    defaults: {
      switchStyle: 'toggle',
      soundEnabled: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Bat Toggle SPDT',
        values: {
          switchStyle: 'toggle',
          soundEnabled: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Illuminated Rocker',
        values: {
          switchStyle: 'rocker',
          soundEnabled: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Load Breaker 24VDC',
        values: {
          switchStyle: 'breaker',
          soundEnabled: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'switchStyle',
        label: 'Switch Mechanism',
        type: 'select',
        options: [
          { label: 'Bat Toggle', value: 'toggle' },
          { label: 'Contour Rocker', value: 'rocker' },
          { label: 'Load Breaker', value: 'breaker' },
        ],
      },
      { key: 'soundEnabled', label: 'Web Audio Click', type: 'boolean' },
      { key: 'accentColor', label: 'LED Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'switchStyle',
        type: "'toggle' | 'rocker' | 'breaker'",
        defaultValue: "'toggle'",
        description: 'Selects between machined bat toggle, contoured rocker, or industrial breaker.',
      },
      {
        name: 'soundEnabled',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Synthesizes a zero-asset Web Audio mechanical click on user gesture.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color for active LED bezel indicator, energized voltage readout, and meter.',
      },
      {
        name: 'defaultActive',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Initial engaged state of the switch panel.',
      },
      {
        name: 'onToggle',
        type: '(active: boolean) => void',
        defaultValue: 'undefined',
        description: 'Optional callback invoked when the actuator snaps across its detent.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional outer container className.',
      },
    ],
    sourceCode: MagneticSwitchSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-xl">
        <MagneticSwitch
          switchStyle={(props.switchStyle as MagneticSwitchStyle) ?? 'toggle'}
          soundEnabled={Boolean(props.soundEnabled ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<MagneticSwitch\n  switchStyle="${String(props.switchStyle ?? 'toggle')}"\n  soundEnabled={${Boolean(props.soundEnabled ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'spin-viewer',
    name: 'SpinViewer',
    category: 'tactile',
    family: 'Tactile & Physics',
    engine: 'canvas',
    isNew: true,
    summary:
      'Interactive 360-degree drag-to-orbit procedural 3D industrial CAD assembly turntable rendered in Canvas 2D with live azimuth degree gauge, wireframe topology toggle, and camera elevation control.',
    tags: ['3d', 'cad', 'turntable', 'wireframe', 'orbit', 'canvas'],
    supportsReplay: false,
    defaults: {
      autoSpinSpeed: 24,
      wireframeOverlay: true,
      elevationDeg: 24,
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
    },
    presets: [
      {
        label: 'CAD Blueprint Orbit',
        values: {
          autoSpinSpeed: 24,
          wireframeOverlay: true,
          elevationDeg: 24,
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
        },
      },
      {
        label: 'High-Speed Turntable',
        values: {
          autoSpinSpeed: 54,
          wireframeOverlay: false,
          elevationDeg: 36,
          accentColor: '#60A5FA',
          backgroundColor: '#08090C',
        },
      },
      {
        label: 'Static Manual Inspect',
        values: {
          autoSpinSpeed: 0,
          wireframeOverlay: true,
          elevationDeg: 12,
          accentColor: '#ECEEF2',
          backgroundColor: '#0A0B0E',
        },
      },
    ],
    controls: [
      {
        key: 'autoSpinSpeed',
        label: 'Auto Spin',
        type: 'range',
        min: 0,
        max: 90,
        step: 6,
        unit: 'deg/s',
      },
      {
        key: 'elevationDeg',
        label: 'Elevation Angle',
        type: 'range',
        min: -40,
        max: 50,
        step: 2,
        unit: 'deg',
      },
      { key: 'wireframeOverlay', label: 'Wireframe Overlay', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
      { key: 'backgroundColor', label: 'Canvas Fill', type: 'color' },
    ],
    propDocs: [
      {
        name: 'autoSpinSpeed',
        type: 'number',
        defaultValue: '24',
        description: 'Automatic turntable rotation velocity in degrees per second (0 pauses spin).',
      },
      {
        name: 'wireframeOverlay',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Overlays crisp deduplicated CAD wireframe edges over shaded geometry.',
      },
      {
        name: 'elevationDeg',
        type: 'number',
        defaultValue: '24',
        description: 'Vertical camera pitch angle above the turntable datum in degrees.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color for luminous CAD accents, wireframe edges, and azimuth meter.',
      },
      {
        name: 'backgroundColor',
        type: 'string',
        defaultValue: "'#0A0B0E'",
        description: 'Opaque background fill behind the 3D CAD assembly.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional wrapper className.',
      },
    ],
    sourceCode: SpinViewerSource,
    renderPreview: (props) => (
      <div className="mx-auto w-full max-w-2xl">
        <SpinViewer
          autoSpinSpeed={Number(props.autoSpinSpeed ?? 24)}
          wireframeOverlay={Boolean(props.wireframeOverlay ?? true)}
          elevationDeg={Number(props.elevationDeg ?? 24)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<SpinViewer\n  autoSpinSpeed={${Number(props.autoSpinSpeed ?? 24)}}\n  wireframeOverlay={${Boolean(props.wireframeOverlay ?? true)}}\n  elevationDeg={${Number(props.elevationDeg ?? 24)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'arc-cursor',
    name: 'ArcCursor',
    category: 'cursors',
    family: 'Cursor Trails',
    engine: 'svg',
    isNew: true,
    summary:
      'Container-scoped precision segmented radial arc cursor whose dual counter-rotating SVG arcs spin from pointer velocity and contract inward on click.',
    tags: ['cursor', 'arc', 'svg', 'radial', 'velocity'],
    supportsReplay: false,
    defaults: {
      radius: 22,
      arcSpanDeg: 108,
      stiffness: 0.2,
      showVelocity: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Segmented Calibration',
        values: {
          radius: 22,
          arcSpanDeg: 108,
          stiffness: 0.2,
          showVelocity: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Tight Interceptor',
        values: {
          radius: 18,
          arcSpanDeg: 72,
          stiffness: 0.32,
          showVelocity: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Wide Orbital Brackets',
        values: {
          radius: 34,
          arcSpanDeg: 136,
          stiffness: 0.12,
          showVelocity: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'radius', label: 'Arc Radius', type: 'range', min: 14, max: 42, step: 2, unit: 'px' },
      {
        key: 'arcSpanDeg',
        label: 'Arc Span',
        type: 'range',
        min: 40,
        max: 152,
        step: 4,
        unit: 'deg',
      },
      { key: 'stiffness', label: 'Spring Stiffness', type: 'range', min: 0.06, max: 0.44, step: 0.02 },
      { key: 'showVelocity', label: 'Velocity HUD', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'radius',
        type: 'number',
        defaultValue: '22',
        description: 'Base radial distance of the outer segmented arcs in CSS pixels.',
      },
      {
        name: 'arcSpanDeg',
        type: 'number',
        defaultValue: '108',
        description: 'Angular sweep of each opposing SVG arc in degrees.',
      },
      {
        name: 'stiffness',
        type: 'number',
        defaultValue: '0.2',
        description: 'Frame-rate-independent spring following responsiveness.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Stroke and glow color for primary radial arcs and tracking core.',
      },
      {
        name: 'showVelocity',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders live px/s velocity and click-lock telemetry next to the cursor.',
      },
      {
        name: 'containerRef',
        type: 'RefObject<HTMLElement | null>',
        defaultValue: 'undefined',
        description: 'Optional container ref scoping cursor tracking to a stage element.',
      },
    ],
    sourceCode: ArcCursorSource,
    renderPreview: (props) => <ArcCursorPlayground props={props} />,
    generateUsage: (props) =>
      `<ArcCursor\n  radius={${Number(props.radius ?? 22)}}\n  arcSpanDeg={${Number(props.arcSpanDeg ?? 108)}}\n  stiffness={${Number(props.stiffness ?? 0.2)}}\n  showVelocity={${Boolean(props.showVelocity ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'tessera-trail',
    name: 'TesseraTrail',
    category: 'cursors',
    family: 'Cursor Trails',
    engine: 'canvas',
    isNew: true,
    summary:
      'Container-scoped Canvas 2D mosaic tile-stamp cursor emitting crisp rotated architectural square tesserae along pointer trajectories with radial click bursts.',
    tags: ['cursor', 'tessera', 'mosaic', 'trail', 'canvas'],
    supportsReplay: false,
    defaults: {
      tileSize: 14,
      spawnDistance: 18,
      fadeSpeed: 1.2,
      rotateTiles: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Architectural Mosaic',
        values: {
          tileSize: 14,
          spawnDistance: 18,
          fadeSpeed: 1.2,
          rotateTiles: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Dense Micro-Grid',
        values: {
          tileSize: 10,
          spawnDistance: 12,
          fadeSpeed: 1.8,
          rotateTiles: false,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Bold Monolith Tiles',
        values: {
          tileSize: 22,
          spawnDistance: 28,
          fadeSpeed: 0.8,
          rotateTiles: true,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'tileSize', label: 'Tile Size', type: 'range', min: 6, max: 28, step: 2, unit: 'px' },
      {
        key: 'spawnDistance',
        label: 'Stamp Pitch',
        type: 'range',
        min: 8,
        max: 40,
        step: 2,
        unit: 'px',
      },
      { key: 'fadeSpeed', label: 'Fade Rate', type: 'range', min: 0.4, max: 2.8, step: 0.2 },
      { key: 'rotateTiles', label: 'Rotate Along Path', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'tileSize',
        type: 'number',
        defaultValue: '14',
        description: 'Base square side length of stamped mosaic tesserae in CSS pixels.',
      },
      {
        name: 'spawnDistance',
        type: 'number',
        defaultValue: '18',
        description: 'Distance traveled between consecutive interpolated tile stamps in CSS pixels.',
      },
      {
        name: 'fadeSpeed',
        type: 'number',
        defaultValue: '1.2',
        description: 'Decay rate of stamped tiles in normalized life units per second.',
      },
      {
        name: 'rotateTiles',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Aligns and gently spins tiles along path tangent rather than locking upright.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Tint for primary tile borders, mosaic cells, and tip reticle.',
      },
      {
        name: 'containerRef',
        type: 'RefObject<HTMLElement | null>',
        defaultValue: 'undefined',
        description: 'Optional container ref scoping the Canvas 2D trail to a stage container.',
      },
    ],
    sourceCode: TesseraTrailSource,
    renderPreview: (props) => <TesseraTrailPlayground props={props} />,
    generateUsage: (props) =>
      `<TesseraTrail\n  tileSize={${Number(props.tileSize ?? 14)}}\n  spawnDistance={${Number(props.spawnDistance ?? 18)}}\n  fadeSpeed={${Number(props.fadeSpeed ?? 1.2)}}\n  rotateTiles={${Boolean(props.rotateTiles ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'ribbon-pulse-cursor',
    name: 'RibbonPulseCursor',
    category: 'cursors',
    family: 'Cursor Trails',
    engine: 'canvas',
    isNew: true,
    summary:
      'Container-scoped Canvas 2D multi-strand harmonic sine ribbon cursor modulating wave amplitude from pointer velocity and firing concentric shockwave rings on click.',
    tags: ['cursor', 'ribbon', 'sine', 'shockwave', 'canvas'],
    supportsReplay: false,
    defaults: {
      strandCount: 3,
      trailPoints: 28,
      waveAmplitude: 12,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Harmonic Triad',
        values: {
          strandCount: 3,
          trailPoints: 28,
          waveAmplitude: 12,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Resonant 5-Strand Surge',
        values: {
          strandCount: 5,
          trailPoints: 36,
          waveAmplitude: 18,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Tight Dual Filament',
        values: {
          strandCount: 2,
          trailPoints: 20,
          waveAmplitude: 6,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'strandCount', label: 'Harmonic Strands', type: 'range', min: 1, max: 6, step: 1 },
      { key: 'trailPoints', label: 'Spine Length', type: 'range', min: 12, max: 48, step: 4 },
      {
        key: 'waveAmplitude',
        label: 'Wave Amplitude',
        type: 'range',
        min: 2,
        max: 26,
        step: 2,
        unit: 'px',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'strandCount',
        type: 'number',
        defaultValue: '3',
        description: 'Number of phase-shifted harmonic sine strands woven along the cursor spine.',
      },
      {
        name: 'trailPoints',
        type: 'number',
        defaultValue: '28',
        description: 'Number of spring-coupled spine nodes controlling ribbon trailing length.',
      },
      {
        name: 'waveAmplitude',
        type: 'number',
        defaultValue: '12',
        description: 'Base transverse harmonic oscillation amplitude in CSS pixels.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color for the lead luminous ribbon strand, shockwaves, and pointer ring.',
      },
      {
        name: 'containerRef',
        type: 'RefObject<HTMLElement | null>',
        defaultValue: 'undefined',
        description: 'Optional container ref scoping the Canvas 2D ribbon to a stage box.',
      },
    ],
    sourceCode: RibbonPulseCursorSource,
    renderPreview: (props) => <RibbonPulsePlayground props={props} />,
    generateUsage: (props) =>
      `<RibbonPulseCursor\n  strandCount={${Number(props.strandCount ?? 3)}}\n  trailPoints={${Number(props.trailPoints ?? 28)}}\n  waveAmplitude={${Number(props.waveAmplitude ?? 12)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
