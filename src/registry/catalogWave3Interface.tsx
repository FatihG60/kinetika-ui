import type { ComponentEntry } from '../types/studio';

import { BrowserWindow } from '../components/kit/interface/BrowserWindow';
import { CreditCard3D, type CreditCardTier } from '../components/kit/interface/CreditCard3D';
import { ArcList } from '../components/kit/interface/ArcList';
import { ParticleChart } from '../components/kit/interface/ParticleChart';
import { SignalMap } from '../components/kit/interface/SignalMap';

import BrowserWindowSource from '../components/kit/interface/BrowserWindow.tsx?raw';
import CreditCard3DSource from '../components/kit/interface/CreditCard3D.tsx?raw';
import ArcListSource from '../components/kit/interface/ArcList.tsx?raw';
import ParticleChartSource from '../components/kit/interface/ParticleChart.tsx?raw';
import SignalMapSource from '../components/kit/interface/SignalMap.tsx?raw';

function escapeAttr(val: string): string {
  return val.replace(/"/g, '\\"');
}

export const WAVE3_INTERFACE_CATALOG: ComponentEntry[] = [
  {
    id: 'browser-window',
    name: 'BrowserWindow',
    category: 'interface',
    family: 'Product Mockups',
    engine: 'css-3d',
    isNew: true,
    summary:
      'Interactive minimalist desktop browser mockup with clickable tabs, Back/Forward history stack, copyable URL bar, reload shimmer bar, and embedded live micro-views.',
    tags: ['browser', 'mockup', 'tabs', 'navigation', 'css-3d'],
    supportsReplay: true,
    defaults: {
      initialUrl: 'https://console.kinetika.dev/overview',
      showTabs: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Control Plane',
        values: {
          initialUrl: 'https://console.kinetika.dev/overview',
          showTabs: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Live Telemetry',
        values: {
          initialUrl: 'https://edge.kinetika.dev/telemetry',
          showTabs: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Chromeless View',
        values: {
          initialUrl: 'https://deploy.kinetika.dev/deployments',
          showTabs: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'initialUrl',
        label: 'Initial URL',
        type: 'text',
        placeholder: 'https://console.kinetika.dev/overview',
      },
      { key: 'showTabs', label: 'Show Browser Tabs', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'initialUrl',
        type: 'string',
        defaultValue: "'https://console.kinetika.dev/overview'",
        description: 'Initial address displayed in the URL bar and mapped to the starting tab.',
      },
      {
        name: 'showTabs',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Controls visibility of the Overview, Telemetry, and Deployments tab strip.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active tab hairline, reload shimmer, and live metrics.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to retrigger the address bar reload shimmer animation.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Additional utility classes applied to the outer perspective frame.',
      },
    ],
    sourceCode: BrowserWindowSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <BrowserWindow
          initialUrl={String(props.initialUrl ?? 'https://console.kinetika.dev/overview')}
          showTabs={Boolean(props.showTabs ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-3 font-mono text-[10.5px] text-[#636875]">
          Switch tabs, navigate Back/Forward history, or copy URL inside frame
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<BrowserWindow\n  initialUrl="${escapeAttr(String(props.initialUrl ?? 'https://console.kinetika.dev/overview'))}"\n  showTabs={${Boolean(props.showTabs ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'credit-card-3d',
    name: 'CreditCard3D',
    category: 'interface',
    family: 'Cards & Widgets',
    engine: 'css-3d',
    isNew: true,
    summary:
      'Interactive 3D anodized metallic card with click-to-flip front/back perspective rotation, damped pointer tilt, holographic specular foil sheen, and CVV back panel.',
    tags: ['card', '3d', 'flip', 'foil', 'css-3d'],
    supportsReplay: false,
    defaults: {
      holderName: 'ELENA VANCE',
      cardTier: 'Obsidian',
      maxTilt: 14,
      foilOpacity: 0.35,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Anodized Obsidian',
        values: {
          holderName: 'ELENA VANCE',
          cardTier: 'Obsidian',
          maxTilt: 14,
          foilOpacity: 0.35,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Brushed Titanium',
        values: {
          holderName: 'MARCUS CHEN',
          cardTier: 'Titanium',
          maxTilt: 18,
          foilOpacity: 0.5,
          accentColor: '#ECEEF2',
        },
      },
      {
        label: 'Cobalt Vault',
        values: {
          holderName: 'SORA TAKAHASHI',
          cardTier: 'Cobalt',
          maxTilt: 8,
          foilOpacity: 0.15,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      { key: 'holderName', label: 'Cardholder Name', type: 'text', placeholder: 'ELENA VANCE' },
      {
        key: 'cardTier',
        label: 'Metallic Tier',
        type: 'select',
        options: [
          { label: 'Obsidian', value: 'Obsidian' },
          { label: 'Titanium', value: 'Titanium' },
          { label: 'Cobalt', value: 'Cobalt' },
        ],
      },
      { key: 'maxTilt', label: 'Max Tilt Angle', type: 'range', min: 4, max: 24, step: 2, unit: 'deg' },
      { key: 'foilOpacity', label: 'Foil Sheen', type: 'range', min: 0, max: 0.6, step: 0.05 },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'holderName',
        type: 'string',
        defaultValue: "'ELENA VANCE'",
        description: 'Cardholder name printed across the front and back signature strips.',
      },
      {
        name: 'cardTier',
        type: "'Obsidian' | 'Titanium' | 'Cobalt'",
        defaultValue: "'Obsidian'",
        description: 'Selects the anodized brushed metal gradient and border finish.',
      },
      {
        name: 'maxTilt',
        type: 'number',
        defaultValue: '14',
        description: 'Maximum pointer-driven 3D rotation angle in degrees along X and Y.',
      },
      {
        name: 'foilOpacity',
        type: 'number',
        defaultValue: '0.35',
        description: 'Intensity of the dynamic holographic specular foil reflection.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent tint for EMV chip etching, foil glare, and card brand mark.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Additional utility classes applied to the outer card wrapper.',
      },
    ],
    sourceCode: CreditCard3DSource,
    renderPreview: (props) => (
      <div className="flex min-h-[340px] w-full flex-col items-center justify-center gap-3 py-4">
        <CreditCard3D
          holderName={String(props.holderName ?? 'ELENA VANCE')}
          cardTier={(props.cardTier as CreditCardTier) ?? 'Obsidian'}
          maxTilt={Number(props.maxTilt ?? 14)}
          foilOpacity={Number(props.foilOpacity ?? 0.35)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="font-mono text-[10.5px] text-[#636875]">
          Move pointer to tilt metallic foil · Click card to flip 180 deg
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<CreditCard3D\n  holderName="${escapeAttr(String(props.holderName ?? 'ELENA VANCE'))}"\n  cardTier="${String(props.cardTier ?? 'Obsidian')}"\n  maxTilt={${Number(props.maxTilt ?? 14)}}\n  foilOpacity={${Number(props.foilOpacity ?? 0.35)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'arc-list',
    name: 'ArcList',
    category: 'interface',
    family: 'Cards & Widgets',
    engine: 'physics',
    isNew: true,
    summary:
      'Curved semicircular radial selector where subsystem cards glide along a mathematical arc via damped spring physics with click-to-focus, Prev/Next, and keyboard navigation.',
    tags: ['arc', 'list', 'radial', 'spring', 'physics'],
    supportsReplay: false,
    defaults: {
      arcRadius: 190,
      visibleSpan: 5,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Console',
        values: {
          arcRadius: 190,
          visibleSpan: 5,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Wide Orbital Sweep',
        values: {
          arcRadius: 240,
          visibleSpan: 7,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Compact Dial',
        values: {
          arcRadius: 150,
          visibleSpan: 3,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      { key: 'arcRadius', label: 'Arc Radius', type: 'range', min: 140, max: 260, step: 10, unit: 'px' },
      { key: 'visibleSpan', label: 'Visible Span', type: 'range', min: 3, max: 7, step: 1 },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'items',
        type: 'ArcListItem[]',
        defaultValue: 'DEFAULT_ARC_ITEMS',
        description: 'Subsystem entries positioned mathematically along the semicircular curve.',
      },
      {
        name: 'arcRadius',
        type: 'number',
        defaultValue: '190',
        description: 'Radius of the layout circle in CSS pixels.',
      },
      {
        name: 'visibleSpan',
        type: 'number',
        defaultValue: '5',
        description: 'Number of radial slots remaining visible around the focal center.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active focal reticle, node indicator, and selected card border.',
      },
      {
        name: 'onSelect',
        type: '(item: ArcListItem, index: number) => void',
        defaultValue: 'undefined',
        description: 'Callback invoked when the centered active selection changes.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: ArcListSource,
    renderPreview: (props) => (
      <div className="flex w-full items-center justify-center py-2">
        <ArcList
          arcRadius={Number(props.arcRadius ?? 190)}
          visibleSpan={Number(props.visibleSpan ?? 5)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<ArcList\n  arcRadius={${Number(props.arcRadius ?? 190)}}\n  visibleSpan={${Number(props.visibleSpan ?? 5)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'particle-chart',
    name: 'ParticleChart',
    category: 'interface',
    family: 'Data & Media',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D interactive chart composed of spring-assembled micro-particle columns and a smoothed cubic trend contour that morphs between datasets on tab switch.',
    tags: ['chart', 'particles', 'canvas', 'telemetry', 'spring'],
    supportsReplay: true,
    defaults: {
      particleDensity: 2,
      springStiffness: 0.1,
      showTrendline: true,
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
    },
    presets: [
      {
        label: 'Precision Lattice',
        values: {
          particleDensity: 2,
          springStiffness: 0.1,
          showTrendline: true,
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
        },
      },
      {
        label: 'Dense Telemetry',
        values: {
          particleDensity: 3,
          springStiffness: 0.16,
          showTrendline: true,
          accentColor: '#22C55E',
          backgroundColor: '#090B10',
        },
      },
      {
        label: 'Minimal Columns',
        values: {
          particleDensity: 1.5,
          springStiffness: 0.06,
          showTrendline: false,
          accentColor: '#60A5FA',
          backgroundColor: '#0A0B0E',
        },
      },
    ],
    controls: [
      {
        key: 'particleDensity',
        label: 'Particle Density',
        type: 'range',
        min: 1,
        max: 3,
        step: 0.5,
      },
      {
        key: 'springStiffness',
        label: 'Spring Stiffness',
        type: 'range',
        min: 0.04,
        max: 0.2,
        step: 0.02,
      },
      { key: 'showTrendline', label: 'Show Trend Contour', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
      { key: 'backgroundColor', label: 'Canvas Background', type: 'color' },
    ],
    propDocs: [
      {
        name: 'initialDataset',
        type: "'Throughput' | 'Latency' | 'Bandwidth'",
        defaultValue: "'Throughput'",
        description: 'Dataset tab initially selected on mount.',
      },
      {
        name: 'particleDensity',
        type: 'number',
        defaultValue: '2',
        description: 'Multiplier controlling column particle count and lattice resolution.',
      },
      {
        name: 'springStiffness',
        type: 'number',
        defaultValue: '0.1',
        description: 'Hooke spring stiffness governing particle morph transitions.',
      },
      {
        name: 'showTrendline',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders a spring-interpolated cubic trend curve and peak nodes.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color for upper column particles, hovered column emphasis, and trend curve.',
      },
      {
        name: 'backgroundColor',
        type: 'string',
        defaultValue: "'#0A0B0E'",
        description: 'Opaque canvas fill color behind the plot grid.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to retrigger particle scatter and spring assembly.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: ParticleChartSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ParticleChart
          particleDensity={Number(props.particleDensity ?? 2)}
          springStiffness={Number(props.springStiffness ?? 0.1)}
          showTrendline={Boolean(props.showTrendline ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          replayKey={replayKey}
        />
        <p className="mt-3 font-mono text-[10.5px] text-[#636875]">
          Switch dataset tabs to morph particles · Hover columns for exact readings
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ParticleChart\n  particleDensity={${Number(props.particleDensity ?? 2)}}\n  springStiffness={${Number(props.springStiffness ?? 0.1)}}\n  showTrendline={${Boolean(props.showTrendline ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n/>`,
  },

  {
    id: 'signal-map',
    name: 'SignalMap',
    category: 'interface',
    family: 'Data & Media',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D dot-matrix regional telemetry map plotting six pulsing latency beacons linked by animated great-circle signal arcs and hover RTT tooltips.',
    tags: ['map', 'telemetry', 'beacons', 'canvas', 'network'],
    supportsReplay: false,
    defaults: {
      pulseSpeed: 1.0,
      arcDensity: 2,
      showLabels: true,
      dotColor: '#636875',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
    },
    presets: [
      {
        label: 'Live Global Mesh',
        values: {
          pulseSpeed: 1.0,
          arcDensity: 2,
          showLabels: true,
          dotColor: '#636875',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
        },
      },
      {
        label: 'High-Frequency Pulse',
        values: {
          pulseSpeed: 1.8,
          arcDensity: 3,
          showLabels: true,
          dotColor: '#636875',
          accentColor: '#22C55E',
          backgroundColor: '#090B10',
        },
      },
      {
        label: 'Calm Backbone',
        values: {
          pulseSpeed: 0.6,
          arcDensity: 1,
          showLabels: false,
          dotColor: '#636875',
          accentColor: '#60A5FA',
          backgroundColor: '#0A0B0E',
        },
      },
    ],
    controls: [
      {
        key: 'pulseSpeed',
        label: 'Pulse Speed',
        type: 'range',
        min: 0.4,
        max: 2.4,
        step: 0.2,
        unit: 'x',
      },
      {
        key: 'arcDensity',
        label: 'Arc Density',
        type: 'range',
        min: 1,
        max: 3,
        step: 1,
      },
      { key: 'showLabels', label: 'Show Region Labels', type: 'boolean' },
      { key: 'dotColor', label: 'Matrix Dot Color', type: 'color' },
      { key: 'accentColor', label: 'Beacon Accent', type: 'color' },
      { key: 'backgroundColor', label: 'Canvas Background', type: 'color' },
    ],
    propDocs: [
      {
        name: 'pulseSpeed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Speed multiplier for concentric sonar rings and signal packets.',
      },
      {
        name: 'arcDensity',
        type: 'number',
        defaultValue: '2',
        description: 'Controls active great-circle link tiers (1 = core, 2 = regional, 3 = full mesh).',
      },
      {
        name: 'showLabels',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays monospace region identifier badges beside each beacon.',
      },
      {
        name: 'dotColor',
        type: 'string',
        defaultValue: "'#636875'",
        description: 'Color used for the background continental dot-matrix grid.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for pulsing beacons, great-circle paths, and active tooltips.',
      },
      {
        name: 'backgroundColor',
        type: 'string',
        defaultValue: "'#0A0B0E'",
        description: 'Opaque canvas fill background color.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: SignalMapSource,
    renderPreview: (props) => (
      <div className="flex w-full items-center justify-center py-2">
        <SignalMap
          pulseSpeed={Number(props.pulseSpeed ?? 1.0)}
          arcDensity={Number(props.arcDensity ?? 2)}
          showLabels={Boolean(props.showLabels ?? true)}
          dotColor={String(props.dotColor ?? '#636875')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<SignalMap\n  pulseSpeed={${Number(props.pulseSpeed ?? 1.0)}}\n  arcDensity={${Number(props.arcDensity ?? 2)}}\n  showLabels={${Boolean(props.showLabels ?? true)}}\n  dotColor="${String(props.dotColor ?? '#636875')}"\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n/>`,
  },
];
