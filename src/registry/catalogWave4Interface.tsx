import type { ComponentEntry } from '../types/studio';

import {
  DeviceMockup,
  type DeviceMockupType,
} from '../components/kit/interface/DeviceMockup';
import { ClickStack } from '../components/kit/interface/ClickStack';
import { ChromaCard } from '../components/kit/interface/ChromaCard';
import { FrameBorder } from '../components/kit/interface/FrameBorder';
import { StoryPlayer } from '../components/kit/interface/StoryPlayer';
import { SimpleGraph } from '../components/kit/interface/SimpleGraph';
import { CommandDock } from '../components/kit/interface/CommandDock';

import DeviceMockupSource from '../components/kit/interface/DeviceMockup.tsx?raw';
import ClickStackSource from '../components/kit/interface/ClickStack.tsx?raw';
import ChromaCardSource from '../components/kit/interface/ChromaCard.tsx?raw';
import FrameBorderSource from '../components/kit/interface/FrameBorder.tsx?raw';
import StoryPlayerSource from '../components/kit/interface/StoryPlayer.tsx?raw';
import SimpleGraphSource from '../components/kit/interface/SimpleGraph.tsx?raw';
import CommandDockSource from '../components/kit/interface/CommandDock.tsx?raw';

export const WAVE4_INTERFACE_CATALOG: ComponentEntry[] = [
  {
    id: 'device-mockup',
    name: 'DeviceMockup',
    category: 'interface',
    family: 'Product Mockups',
    engine: 'css-3d',
    isNew: true,
    summary:
      'Interactive 3D perspective smartphone and tablet hardware chassis with pointer-driven tilt, OLED specular glare, and switchable Dashboard, Metrics, and Terminal embedded views.',
    tags: ['device', 'phone', 'tablet', 'mockup', 'css-3d'],
    supportsReplay: false,
    defaults: {
      deviceType: 'phone',
      tiltEnabled: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Mobile Console',
        values: {
          deviceType: 'phone',
          tiltEnabled: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Tablet Workstation',
        values: {
          deviceType: 'tablet',
          tiltEnabled: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Flat Slate',
        values: {
          deviceType: 'tablet',
          tiltEnabled: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'deviceType',
        label: 'Device Form Factor',
        type: 'select',
        options: [
          { label: 'Phone', value: 'phone' },
          { label: 'Tablet', value: 'tablet' },
        ],
      },
      { key: 'tiltEnabled', label: 'Enable 3D Tilt', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'deviceType',
        type: "'phone' | 'tablet'",
        defaultValue: "'phone'",
        description: 'Switches chassis dimensions, camera housing, and responsive layout density.',
      },
      {
        name: 'tiltEnabled',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Enables spring-damped 3D perspective tilt and specular glass reflection.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active screen views, indicators, and telemetry bars.',
      },
      {
        name: 'initialView',
        type: "'Dashboard' | 'Metrics' | 'Terminal'",
        defaultValue: "'Dashboard'",
        description: 'Embedded screen view displayed on initial mount.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer perspective stage.',
      },
    ],
    sourceCode: DeviceMockupSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <DeviceMockup
          deviceType={(props.deviceType as DeviceMockupType) ?? 'phone'}
          tiltEnabled={Boolean(props.tiltEnabled ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Switch Dashboard, Metrics, or Terminal inside the screen · Move pointer to tilt
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<DeviceMockup\n  deviceType="${String(props.deviceType ?? 'phone')}"\n  tiltEnabled={${Boolean(props.tiltEnabled ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'click-stack',
    name: 'ClickStack',
    category: 'interface',
    family: 'Cards & Widgets',
    engine: 'physics',
    isNew: true,
    summary:
      'Tactile click-to-cycle layered card deck driven by a critically damped spring toss-and-restack loop with Prev/Next controls, keyboard arrow navigation, and live deck counter.',
    tags: ['cards', 'stack', 'deck', 'spring', 'physics'],
    supportsReplay: false,
    defaults: {
      offsetY: 12,
      scaleStep: 0.05,
      rotationSpread: 3,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Stack',
        values: {
          offsetY: 12,
          scaleStep: 0.05,
          rotationSpread: 3,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Tight Precision',
        values: {
          offsetY: 8,
          scaleStep: 0.03,
          rotationSpread: 0,
          accentColor: '#ECEEF2',
        },
      },
      {
        label: 'Expressive Fan',
        values: {
          offsetY: 18,
          scaleStep: 0.08,
          rotationSpread: 6,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'offsetY',
        label: 'Layer Offset Y',
        type: 'range',
        min: 4,
        max: 24,
        step: 2,
        unit: 'px',
      },
      {
        key: 'scaleStep',
        label: 'Scale Step',
        type: 'range',
        min: 0.02,
        max: 0.1,
        step: 0.01,
      },
      {
        key: 'rotationSpread',
        label: 'Rotation Spread',
        type: 'range',
        min: 0,
        max: 8,
        step: 1,
        unit: 'deg',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'items',
        type: 'ClickStackItem[]',
        defaultValue: 'DEFAULT_CLICK_STACK_ITEMS',
        description: 'Ordered deck items rendered with hardware badges and telemetry values.',
      },
      {
        name: 'offsetY',
        type: 'number',
        defaultValue: '12',
        description: 'Vertical pixel offset applied per stacked card depth slot.',
      },
      {
        name: 'scaleStep',
        type: 'number',
        defaultValue: '0.05',
        description: 'Scale reduction applied per deeper card layer in the deck.',
      },
      {
        name: 'rotationSpread',
        type: 'number',
        defaultValue: '3',
        description: 'Alternating angular tilt in degrees applied to background cards.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active front card border, icon, and slot indicator.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer deck wrapper.',
      },
    ],
    sourceCode: ClickStackSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ClickStack
          offsetY={Number(props.offsetY ?? 12)}
          scaleStep={Number(props.scaleStep ?? 0.05)}
          rotationSpread={Number(props.rotationSpread ?? 3)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-3 font-mono text-[10.5px] text-[#636875]">
          Click front card, use Prev/Next, or press Arrow keys to cycle stack
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ClickStack\n  offsetY={${Number(props.offsetY ?? 12)}}\n  scaleStep={${Number(props.scaleStep ?? 0.05)}}\n  rotationSpread={${Number(props.rotationSpread ?? 3)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'chroma-card',
    name: 'ChromaCard',
    category: 'interface',
    family: 'Cards & Widgets',
    engine: 'css-3d',
    isNew: true,
    summary:
      'Sleek anodized hardware card combining a rotating conic edge highlight with pointer-reactive iridescent border sheen, subtle 3D tilt, and switchable telemetry power profiles.',
    tags: ['card', 'conic', 'border', 'sheen', 'css-3d'],
    supportsReplay: false,
    defaults: {
      borderSpeed: 1.0,
      glowIntensity: 0.6,
      borderRadius: 14,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Anodized Core',
        values: {
          borderSpeed: 1.0,
          glowIntensity: 0.6,
          borderRadius: 14,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Overdrive Beam',
        values: {
          borderSpeed: 2.2,
          glowIntensity: 0.9,
          borderRadius: 22,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Stealth Chassis',
        values: {
          borderSpeed: 0.6,
          glowIntensity: 0.3,
          borderRadius: 8,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'borderSpeed',
        label: 'Border Speed',
        type: 'range',
        min: 0.2,
        max: 3.0,
        step: 0.2,
        unit: 'x',
      },
      {
        key: 'glowIntensity',
        label: 'Glow Intensity',
        type: 'range',
        min: 0.1,
        max: 1.0,
        step: 0.1,
      },
      {
        key: 'borderRadius',
        label: 'Border Radius',
        type: 'range',
        min: 6,
        max: 24,
        step: 2,
        unit: 'px',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'borderSpeed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Rotational velocity multiplier for the conic perimeter highlight.',
      },
      {
        name: 'glowIntensity',
        type: 'number',
        defaultValue: '0.6',
        description: 'Opacity and intensity scaling for the iridescent edge sheen and aura.',
      },
      {
        name: 'borderRadius',
        type: 'number',
        defaultValue: '14',
        description: 'Outer corner radius in pixels applied across border and inner shell.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight tint mixed into the conic and radial border sheen.',
      },
      {
        name: 'children',
        type: 'ReactNode',
        defaultValue: 'undefined',
        description: 'Optional custom inner content replacing the default hardware telemetry view.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer perspective wrapper.',
      },
    ],
    sourceCode: ChromaCardSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ChromaCard
          borderSpeed={Number(props.borderSpeed ?? 1.0)}
          glowIntensity={Number(props.glowIntensity ?? 0.6)}
          borderRadius={Number(props.borderRadius ?? 14)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Move pointer across rim for iridescent sheen · Switch Standard, Turbo, or Eco profile
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ChromaCard\n  borderSpeed={${Number(props.borderSpeed ?? 1.0)}}\n  glowIntensity={${Number(props.glowIntensity ?? 0.6)}}\n  borderRadius={${Number(props.borderRadius ?? 14)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'frame-border',
    name: 'FrameBorder',
    category: 'interface',
    family: 'Cards & Widgets',
    engine: 'svg',
    isNew: true,
    summary:
      'Architectural SVG perimeter frame powered by ResizeObserver with dual opposing traveling laser trace segments, corner registration brackets, and smooth hover velocity boost.',
    tags: ['frame', 'svg', 'laser', 'brackets', 'border'],
    supportsReplay: false,
    defaults: {
      traceLength: 120,
      speed: 1.0,
      cornerSize: 16,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'CAD Reticle',
        values: {
          traceLength: 120,
          speed: 1.0,
          cornerSize: 16,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Speed Pulse',
        values: {
          traceLength: 200,
          speed: 2.4,
          cornerSize: 24,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Micro Caliper',
        values: {
          traceLength: 60,
          speed: 0.6,
          cornerSize: 10,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      {
        key: 'traceLength',
        label: 'Trace Length',
        type: 'range',
        min: 40,
        max: 240,
        step: 20,
        unit: 'px',
      },
      {
        key: 'speed',
        label: 'Trace Speed',
        type: 'range',
        min: 0.2,
        max: 3.0,
        step: 0.2,
        unit: 'x',
      },
      {
        key: 'cornerSize',
        label: 'Corner Bracket Size',
        type: 'range',
        min: 8,
        max: 28,
        step: 2,
        unit: 'px',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'traceLength',
        type: 'number',
        defaultValue: '120',
        description: 'Arc length in pixels of each traveling SVG laser trace segment.',
      },
      {
        name: 'speed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Perimeter velocity multiplier for the dual opposing trace beams.',
      },
      {
        name: 'cornerSize',
        type: 'number',
        defaultValue: '16',
        description: 'Length in pixels of each precision L-shaped corner registration bracket.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color of the traveling laser trace, glow pass, and energized brackets.',
      },
      {
        name: 'children',
        type: 'ReactNode',
        defaultValue: 'undefined',
        description: 'Optional custom panel content rendered inside the measured SVG frame.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer frame container.',
      },
    ],
    sourceCode: FrameBorderSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-4">
        <FrameBorder
          traceLength={Number(props.traceLength ?? 120)}
          speed={Number(props.speed ?? 1.0)}
          cornerSize={Number(props.cornerSize ?? 16)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<FrameBorder\n  traceLength={${Number(props.traceLength ?? 120)}}\n  speed={${Number(props.speed ?? 1.0)}}\n  cornerSize={${Number(props.cornerSize ?? 16)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'story-player',
    name: 'StoryPlayer',
    category: 'interface',
    family: 'Data & Media',
    engine: 'physics',
    isNew: true,
    summary:
      'Multi-segment timed visual story player with 60fps RAF segmented progress bars, tap left/right zones, hold-to-pause, Play/Pause controls, and procedural geometric editorial slides.',
    tags: ['story', 'player', 'progress', 'timeline', 'media'],
    supportsReplay: true,
    defaults: {
      slideDurationMs: 4000,
      autoPlay: true,
      loop: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Editorial Pace',
        values: {
          slideDurationMs: 4000,
          autoPlay: true,
          loop: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Rapid Showcase',
        values: {
          slideDurationMs: 2500,
          autoPlay: true,
          loop: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Single Run',
        values: {
          slideDurationMs: 6500,
          autoPlay: true,
          loop: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'slideDurationMs',
        label: 'Slide Duration',
        type: 'range',
        min: 2000,
        max: 8000,
        step: 500,
        unit: 'ms',
      },
      { key: 'autoPlay', label: 'Auto Play', type: 'boolean' },
      { key: 'loop', label: 'Loop Sequence', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'slides',
        type: 'StorySlide[]',
        defaultValue: 'DEFAULT_STORY_SLIDES',
        description: 'Ordered list of procedural editorial slides rendered inside the player.',
      },
      {
        name: 'slideDurationMs',
        type: 'number',
        defaultValue: '4000',
        description: 'Duration in milliseconds each segment plays before advancing.',
      },
      {
        name: 'autoPlay',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Automatically runs the RAF segment timer on mount.',
      },
      {
        name: 'loop',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Wraps playback back to segment 1 after the final slide completes.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active progress bar, badge dot, and SVG accents.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset playback cleanly to the first slide.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the player frame.',
      },
    ],
    sourceCode: StoryPlayerSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <StoryPlayer
          slideDurationMs={Number(props.slideDurationMs ?? 4000)}
          autoPlay={Boolean(props.autoPlay ?? true)}
          loop={Boolean(props.loop ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Tap left/right to navigate · Hold stage or click Pause to freeze timer
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<StoryPlayer\n  slideDurationMs={${Number(props.slideDurationMs ?? 4000)}}\n  autoPlay={${Boolean(props.autoPlay ?? true)}}\n  loop={${Boolean(props.loop ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'simple-graph',
    name: 'SimpleGraph',
    category: 'interface',
    family: 'Data & Media',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive SVG smooth spline telemetry line chart with pointer vertical crosshair scrubbing, animated path draw-in on Replay, live hovered value readout, and dataset tabs.',
    tags: ['chart', 'graph', 'svg', 'spline', 'telemetry'],
    supportsReplay: true,
    defaults: {
      showArea: true,
      showGrid: true,
      smoothCurve: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Smooth Telemetry',
        values: {
          showArea: true,
          showGrid: true,
          smoothCurve: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Crisp Polyline',
        values: {
          showArea: false,
          showGrid: true,
          smoothCurve: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Minimal Horizon',
        values: {
          showArea: true,
          showGrid: false,
          smoothCurve: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      { key: 'showArea', label: 'Show Area Gradient', type: 'boolean' },
      { key: 'showGrid', label: 'Show Reference Grid', type: 'boolean' },
      { key: 'smoothCurve', label: 'Smooth Spline Curve', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'showArea',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Toggles the vertical linear gradient fill beneath the telemetry curve.',
      },
      {
        name: 'showGrid',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Controls visibility of horizontal and vertical reference grid lines.',
      },
      {
        name: 'smoothCurve',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Interpolates points as a Catmull-Rom cubic Bezier spline vs straight segments.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Stroke color for the spline curve, gradient tint, and active crosshair node.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to retrigger the animated SVG path draw-in.',
      },
      {
        name: 'initialDataset',
        type: "'Requests' | 'Latency' | 'Memory'",
        defaultValue: "'Requests'",
        description: 'Initial telemetry series selected on mount.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer chart container.',
      },
    ],
    sourceCode: SimpleGraphSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <SimpleGraph
          showArea={Boolean(props.showArea ?? true)}
          showGrid={Boolean(props.showGrid ?? true)}
          smoothCurve={Boolean(props.smoothCurve ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Scrub pointer across plot for crosshair readout · Switch datasets or click Replay
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<SimpleGraph\n  showArea={${Boolean(props.showArea ?? true)}}\n  showGrid={${Boolean(props.showGrid ?? true)}}\n  smoothCurve={${Boolean(props.smoothCurve ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'command-dock',
    name: 'CommandDock',
    category: 'interface',
    family: 'Cards & Widgets',
    engine: 'physics',
    isNew: true,
    summary:
      'Spring-physics horizontal magnification dock where monochrome Lucide icon buttons swell smoothly in Gaussian proximity to pointer X position with floating keyboard-shortcut tooltips.',
    tags: ['dock', 'magnification', 'gaussian', 'spring', 'physics'],
    supportsReplay: false,
    defaults: {
      baseSize: 44,
      magnification: 1.6,
      influenceRadius: 140,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Precision Rail',
        values: {
          baseSize: 44,
          magnification: 1.6,
          influenceRadius: 140,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Subtle Compact',
        values: {
          baseSize: 38,
          magnification: 1.3,
          influenceRadius: 100,
          accentColor: '#ECEEF2',
        },
      },
      {
        label: 'Wide Studio Wave',
        values: {
          baseSize: 52,
          magnification: 2.0,
          influenceRadius: 200,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'baseSize',
        label: 'Base Icon Size',
        type: 'range',
        min: 36,
        max: 56,
        step: 2,
        unit: 'px',
      },
      {
        key: 'magnification',
        label: 'Peak Magnification',
        type: 'range',
        min: 1.2,
        max: 2.2,
        step: 0.1,
        unit: 'x',
      },
      {
        key: 'influenceRadius',
        label: 'Influence Radius',
        type: 'range',
        min: 80,
        max: 220,
        step: 20,
        unit: 'px',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'items',
        type: 'CommandDockItem[]',
        defaultValue: 'DEFAULT_COMMAND_DOCK_ITEMS',
        description: 'Monochrome command items rendered along the horizontal dock rail.',
      },
      {
        name: 'baseSize',
        type: 'number',
        defaultValue: '44',
        description: 'Resting square button width and height in pixels.',
      },
      {
        name: 'magnification',
        type: 'number',
        defaultValue: '1.6',
        description: 'Peak scale multiplier applied at the pointer focal center.',
      },
      {
        name: 'influenceRadius',
        type: 'number',
        defaultValue: '140',
        description: 'Horizontal Gaussian proximity spread in pixels affecting adjacent icons.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent color for active indicator dot, border highlight, and command echo.',
      },
      {
        name: 'onSelect',
        type: '(item: CommandDockItem) => void',
        defaultValue: 'undefined',
        description: 'Optional callback invoked when a dock button is clicked.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer dock stage.',
      },
    ],
    sourceCode: CommandDockSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-4">
        <CommandDock
          baseSize={Number(props.baseSize ?? 44)}
          magnification={Number(props.magnification ?? 1.6)}
          influenceRadius={Number(props.influenceRadius ?? 140)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-1 font-mono text-[10.5px] text-[#636875]">
          Sweep pointer horizontally across dock · Click any tile to dispatch command
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<CommandDock\n  baseSize={${Number(props.baseSize ?? 44)}}\n  magnification={${Number(props.magnification ?? 1.6)}}\n  influenceRadius={${Number(props.influenceRadius ?? 140)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
