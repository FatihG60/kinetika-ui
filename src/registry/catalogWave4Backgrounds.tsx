import type { ComponentEntry } from '../types/studio';

import { ConstellationNet } from '../components/kit/backgrounds/ConstellationNet';
import { NeonRain } from '../components/kit/backgrounds/NeonRain';
import { TopographicLines } from '../components/kit/backgrounds/TopographicLines';
import { MatrixRain } from '../components/kit/backgrounds/MatrixRain';
import { GlassKeys } from '../components/kit/backgrounds/GlassKeys';
import { GlitterWarp } from '../components/kit/backgrounds/GlitterWarp';

import ConstellationNetSource from '../components/kit/backgrounds/ConstellationNet.tsx?raw';
import NeonRainSource from '../components/kit/backgrounds/NeonRain.tsx?raw';
import TopographicLinesSource from '../components/kit/backgrounds/TopographicLines.tsx?raw';
import MatrixRainSource from '../components/kit/backgrounds/MatrixRain.tsx?raw';
import GlassKeysSource from '../components/kit/backgrounds/GlassKeys.tsx?raw';
import GlitterWarpSource from '../components/kit/backgrounds/GlitterWarp.tsx?raw';

function escapeAttr(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export const WAVE4_BACKGROUNDS_CATALOG: ComponentEntry[] = [
  {
    id: 'constellation-net',
    name: 'ConstellationNet',
    category: 'backgrounds',
    family: 'Particles & Space',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D spatial node constellation network connecting proximate drifting nodes with distance-faded filaments and magnetic pointer tether links.',
    tags: ['canvas', 'constellation', 'network', 'nodes', 'particles', 'tether'],
    supportsReplay: false,
    defaults: {
      nodeCount: 72,
      linkDistance: 135,
      driftSpeed: 0.7,
      nodeColor: '#9499A6',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Orbital Lattice',
        values: {
          nodeCount: 72,
          linkDistance: 135,
          driftSpeed: 0.7,
          nodeColor: '#9499A6',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Dense Telemetry Mesh',
        values: {
          nodeCount: 120,
          linkDistance: 165,
          driftSpeed: 1.3,
          nodeColor: '#CBD5E1',
          accentColor: '#60A5FA',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Sparse Deep Space',
        values: {
          nodeCount: 36,
          linkDistance: 100,
          driftSpeed: 0.3,
          nodeColor: '#636875',
          accentColor: '#ECEEF2',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'nodeCount', label: 'Node Count', type: 'range', min: 20, max: 140, step: 4 },
      { key: 'linkDistance', label: 'Link Distance', type: 'range', min: 60, max: 220, step: 5, unit: 'px' },
      { key: 'driftSpeed', label: 'Drift Speed', type: 'range', min: 0.1, max: 2.0, step: 0.1, unit: 'x' },
      { key: 'interactive', label: 'Pointer Tether', type: 'boolean' },
      { key: 'nodeColor', label: 'Node Fill', type: 'color' },
      { key: 'accentColor', label: 'Tether Accent', type: 'color' },
      { key: 'backgroundColor', label: 'Space Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'nodeCount', type: 'number', defaultValue: '72', description: 'Number of spatial drifting nodes in the network (20 to 140).' },
      { name: 'linkDistance', type: 'number', defaultValue: '135', description: 'Maximum Euclidean connection distance between nodes in CSS pixels.' },
      { name: 'driftSpeed', type: 'number', defaultValue: '0.7', description: 'Ambient spatial node drift velocity multiplier.' },
      { name: 'nodeColor', type: 'string', defaultValue: "'#9499A6'", description: 'Quiescent node core and filament stroke color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Energized filament, node halo, and magnetic pointer tether color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque dark substrate background fill.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Enables magnetic pointer tether links and click shockwave impulses.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: ConstellationNetSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <ConstellationNet
          nodeCount={Number(props.nodeCount ?? 72)}
          linkDistance={Number(props.linkDistance ?? 135)}
          driftSpeed={Number(props.driftSpeed ?? 0.7)}
          nodeColor={String(props.nodeColor ?? '#9499A6')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <ConstellationNet\n    nodeCount={${Number(props.nodeCount ?? 72)}}\n    linkDistance={${Number(props.linkDistance ?? 135)}}\n    driftSpeed={${Number(props.driftSpeed ?? 0.7)}}\n    nodeColor="${escapeAttr(String(props.nodeColor ?? '#9499A6'))}"\n    accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n    backgroundColor="${escapeAttr(String(props.backgroundColor ?? '#0A0B0E'))}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'neon-rain',
    name: 'NeonRain',
    category: 'backgrounds',
    family: 'Lines & Filaments',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D diagonal atmospheric rain streaks with elliptical horizon plane splashes, rebound micro-sparks, and aerodynamic pointer deflection.',
    tags: ['canvas', 'rain', 'lines', 'atmosphere', 'horizon', 'ripples'],
    supportsReplay: false,
    defaults: {
      dropCount: 90,
      fallSpeed: 1.0,
      windAngle: 12,
      dropColor: '#9499A6',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Cobalt Downpour',
        values: {
          dropCount: 90,
          fallSpeed: 1.0,
          windAngle: 12,
          dropColor: '#9499A6',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Monsoon Surge',
        values: {
          dropCount: 150,
          fallSpeed: 1.8,
          windAngle: 22,
          dropColor: '#CBD5E1',
          accentColor: '#60A5FA',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Quiet Drizzle',
        values: {
          dropCount: 40,
          fallSpeed: 0.5,
          windAngle: -6,
          dropColor: '#636875',
          accentColor: '#ECEEF2',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'dropCount', label: 'Streak Count', type: 'range', min: 30, max: 180, step: 10 },
      { key: 'fallSpeed', label: 'Fall Speed', type: 'range', min: 0.3, max: 2.5, step: 0.1, unit: 'x' },
      { key: 'windAngle', label: 'Wind Angle', type: 'range', min: -30, max: 30, step: 2, unit: 'deg' },
      { key: 'interactive', label: 'Wind Deflection', type: 'boolean' },
      { key: 'dropColor', label: 'Streak Fill', type: 'color' },
      { key: 'accentColor', label: 'Ripple Accent', type: 'color' },
      { key: 'backgroundColor', label: 'Void Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'dropCount', type: 'number', defaultValue: '90', description: 'Number of active atmospheric rain streaks (30 to 180).' },
      { name: 'fallSpeed', type: 'number', defaultValue: '1.0', description: 'Terminal streak fall velocity multiplier.' },
      { name: 'windAngle', type: 'number', defaultValue: '12', description: 'Diagonal wind shear angle in degrees (-30 to 30).' },
      { name: 'dropColor', type: 'string', defaultValue: "'#9499A6'", description: 'Primary rain streak filament color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Horizon mist, splash ripple, and deflected wake highlight color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque dark substrate background fill.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Enables aerodynamic pointer wind deflection and click gust ripples.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: NeonRainSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <NeonRain
          dropCount={Number(props.dropCount ?? 90)}
          fallSpeed={Number(props.fallSpeed ?? 1.0)}
          windAngle={Number(props.windAngle ?? 12)}
          dropColor={String(props.dropColor ?? '#9499A6')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <NeonRain\n    dropCount={${Number(props.dropCount ?? 90)}}\n    fallSpeed={${Number(props.fallSpeed ?? 1.0)}}\n    windAngle={${Number(props.windAngle ?? 12)}}\n    dropColor="${escapeAttr(String(props.dropColor ?? '#9499A6'))}"\n    accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n    backgroundColor="${escapeAttr(String(props.backgroundColor ?? '#0A0B0E'))}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'topographic-lines',
    name: 'TopographicLines',
    category: 'backgrounds',
    family: 'Lines & Filaments',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D marching-squares contour elevation lines undulating over procedural domain-warped heightfields with pointer summit dome.',
    tags: ['canvas', 'topography', 'contours', 'isolines', 'terrain', 'map'],
    supportsReplay: false,
    defaults: {
      levels: 12,
      speed: 0.6,
      lineScale: 1.0,
      lineColor: '#2A2F40',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Survey Datum',
        values: {
          levels: 12,
          speed: 0.6,
          lineScale: 1.0,
          lineColor: '#2A2F40',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Dense Cartography',
        values: {
          levels: 20,
          speed: 1.1,
          lineScale: 1.5,
          lineColor: '#333A4F',
          accentColor: '#60A5FA',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Minimal Ridges',
        values: {
          levels: 8,
          speed: 0.3,
          lineScale: 0.7,
          lineColor: '#262B3A',
          accentColor: '#ECEEF2',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'levels', label: 'Contour Levels', type: 'range', min: 6, max: 22, step: 2 },
      { key: 'speed', label: 'Undulation Speed', type: 'range', min: 0.1, max: 2.0, step: 0.1, unit: 'x' },
      { key: 'lineScale', label: 'Terrain Scale', type: 'range', min: 0.5, max: 2.0, step: 0.1 },
      { key: 'interactive', label: 'Pointer Elevation', type: 'boolean' },
      { key: 'lineColor', label: 'Contour Line', type: 'color' },
      { key: 'accentColor', label: 'Index & Summit', type: 'color' },
      { key: 'backgroundColor', label: 'Datum Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'levels', type: 'number', defaultValue: '12', description: 'Number of marching-squares elevation contour intervals (6 to 22).' },
      { name: 'speed', type: 'number', defaultValue: '0.6', description: 'Procedural heightfield undulation speed multiplier.' },
      { name: 'lineScale', type: 'number', defaultValue: '1.0', description: 'Spatial frequency scale of the procedural terrain.' },
      { name: 'lineColor', type: 'string', defaultValue: "'#2A2F40'", description: 'Minor elevation contour stroke color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Primary index contour and pointer summit highlight color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque dark substrate background fill.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Raises a smooth Gaussian summit dome under the pointer with click ridge pulses.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: TopographicLinesSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <TopographicLines
          levels={Number(props.levels ?? 12)}
          speed={Number(props.speed ?? 0.6)}
          lineScale={Number(props.lineScale ?? 1.0)}
          lineColor={String(props.lineColor ?? '#2A2F40')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <TopographicLines\n    levels={${Number(props.levels ?? 12)}}\n    speed={${Number(props.speed ?? 0.6)}}\n    lineScale={${Number(props.lineScale ?? 1.0)}}\n    lineColor="${escapeAttr(String(props.lineColor ?? '#2A2F40'))}"\n    accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n    backgroundColor="${escapeAttr(String(props.backgroundColor ?? '#0A0B0E'))}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'matrix-rain',
    name: 'MatrixRain',
    category: 'backgrounds',
    family: 'ASCII & Glyphs',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D vertical telemetry glyph streams with luminous head glyphs, crisp per-column trails, and interactive pointer wake scrambling.',
    tags: ['canvas', 'matrix', 'ascii', 'glyphs', 'telemetry', 'stream'],
    supportsReplay: false,
    defaults: {
      fontSize: 14,
      fallSpeed: 1.0,
      density: 0.75,
      charset: '0123456789ABCDEF+-/*:=<>{}[]',
      trailColor: '#3B82F6',
      accentColor: '#ECEEF2',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Cobalt Telemetry',
        values: {
          fontSize: 14,
          fallSpeed: 1.0,
          density: 0.75,
          charset: '0123456789ABCDEF+-/*:=<>{}[]',
          trailColor: '#3B82F6',
          accentColor: '#ECEEF2',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Dense Hex Stream',
        values: {
          fontSize: 12,
          fallSpeed: 1.7,
          density: 0.95,
          charset: '0123456789ABCDEF',
          trailColor: '#60A5FA',
          accentColor: '#ECEEF2',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Large Signal Matrix',
        values: {
          fontSize: 20,
          fallSpeed: 0.6,
          density: 0.45,
          charset: '01.:+=*#',
          trailColor: '#636875',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'charset', label: 'Glyph Pool', type: 'text' },
      { key: 'fontSize', label: 'Glyph Size', type: 'range', min: 10, max: 24, step: 2, unit: 'px' },
      { key: 'fallSpeed', label: 'Stream Speed', type: 'range', min: 0.3, max: 2.5, step: 0.1, unit: 'x' },
      { key: 'density', label: 'Column Density', type: 'range', min: 0.25, max: 1.0, step: 0.05 },
      { key: 'interactive', label: 'Pointer Wake', type: 'boolean' },
      { key: 'trailColor', label: 'Trail Color', type: 'color' },
      { key: 'accentColor', label: 'Head & Wake', type: 'color' },
      { key: 'backgroundColor', label: 'Substrate Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'fontSize', type: 'number', defaultValue: '14', description: 'Monospace glyph size in CSS pixels (10 to 24).' },
      { name: 'fallSpeed', type: 'number', defaultValue: '1.0', description: 'Vertical stream cascade speed multiplier.' },
      { name: 'density', type: 'number', defaultValue: '0.75', description: 'Fraction of vertical columns actively streaming (0.25 to 1.0).' },
      { name: 'charset', type: 'string', defaultValue: "'0123456789ABCDEF+-/*:=<>{}[]'", description: 'Character set pool sampled across vertical telemetry streams.' },
      { name: 'trailColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Stream trail glyph body color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#ECEEF2'", description: 'Luminous leading head glyph and wake highlight color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque dark substrate background fill.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Enables pointer wake illumination, local glyph scramble, and click speed pulse.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: MatrixRainSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <MatrixRain
          fontSize={Number(props.fontSize ?? 14)}
          fallSpeed={Number(props.fallSpeed ?? 1.0)}
          density={Number(props.density ?? 0.75)}
          charset={String(props.charset ?? '0123456789ABCDEF+-/*:=<>{}[]')}
          trailColor={String(props.trailColor ?? '#3B82F6')}
          accentColor={String(props.accentColor ?? '#ECEEF2')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <MatrixRain\n    fontSize={${Number(props.fontSize ?? 14)}}\n    fallSpeed={${Number(props.fallSpeed ?? 1.0)}}\n    density={${Number(props.density ?? 0.75)}}\n    charset="${escapeAttr(String(props.charset ?? '0123456789ABCDEF+-/*:=<>{}[]'))}"\n    trailColor="${escapeAttr(String(props.trailColor ?? '#3B82F6'))}"\n    accentColor="${escapeAttr(String(props.accentColor ?? '#ECEEF2'))}"\n    backgroundColor="${escapeAttr(String(props.backgroundColor ?? '#0A0B0E'))}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'glass-keys',
    name: 'GlassKeys',
    category: 'backgrounds',
    family: 'Glass & Chrome',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D isometric tiled translucent obsidian keyboard matrix whose beveled keycaps depress smoothly under ambient waves and pointer tracking.',
    tags: ['canvas', 'glass', 'isometric', 'keys', 'matrix', 'tactile'],
    supportsReplay: false,
    defaults: {
      cols: 8,
      rows: 6,
      rippleSpeed: 1.0,
      tileColor: '#161922',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Obsidian Tactile Matrix',
        values: {
          cols: 8,
          rows: 6,
          rippleSpeed: 1.0,
          tileColor: '#161922',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Dense Switch Array',
        values: {
          cols: 12,
          rows: 9,
          rippleSpeed: 1.8,
          tileColor: '#141824',
          accentColor: '#60A5FA',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Monolith Macro Pad',
        values: {
          cols: 5,
          rows: 4,
          rippleSpeed: 0.5,
          tileColor: '#1C202B',
          accentColor: '#ECEEF2',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'cols', label: 'Key Columns', type: 'range', min: 4, max: 14, step: 1 },
      { key: 'rows', label: 'Key Rows', type: 'range', min: 3, max: 10, step: 1 },
      { key: 'rippleSpeed', label: 'Wave Speed', type: 'range', min: 0.2, max: 2.5, step: 0.1, unit: 'x' },
      { key: 'interactive', label: 'Pointer Actuation', type: 'boolean' },
      { key: 'tileColor', label: 'Obsidian Glass', type: 'color' },
      { key: 'accentColor', label: 'Switch Backlight', type: 'color' },
      { key: 'backgroundColor', label: 'Chassis Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'cols', type: 'number', defaultValue: '8', description: 'Number of isometric key columns (4 to 14).' },
      { name: 'rows', type: 'number', defaultValue: '6', description: 'Number of isometric key rows (3 to 10).' },
      { name: 'rippleSpeed', type: 'number', defaultValue: '1.0', description: 'Ambient wave depression propagation speed multiplier.' },
      { name: 'tileColor', type: 'string', defaultValue: "'#161922'", description: 'Translucent smoked glass keycap body fill color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Active switch underlight and bevel rim glow color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque dark substrate chassis fill color.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Depresses hovered keycaps with spring physics and triggers click ripples.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: GlassKeysSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <GlassKeys
          cols={Number(props.cols ?? 8)}
          rows={Number(props.rows ?? 6)}
          rippleSpeed={Number(props.rippleSpeed ?? 1.0)}
          tileColor={String(props.tileColor ?? '#161922')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <GlassKeys\n    cols={${Number(props.cols ?? 8)}}\n    rows={${Number(props.rows ?? 6)}}\n    rippleSpeed={${Number(props.rippleSpeed ?? 1.0)}}\n    tileColor="${escapeAttr(String(props.tileColor ?? '#161922'))}"\n    accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n    backgroundColor="${escapeAttr(String(props.backgroundColor ?? '#0A0B0E'))}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },

  {
    id: 'glitter-warp',
    name: 'GlitterWarp',
    category: 'backgrounds',
    family: 'Particles & Space',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D shimmering deep-space crystalline micro-facet starfield that twinkles harmonically and warps radially outward around pointer gravity.',
    tags: ['canvas', 'stars', 'glitter', 'warp', 'particles', 'facets'],
    supportsReplay: false,
    defaults: {
      particleCount: 240,
      twinkleSpeed: 1.0,
      warpRadius: 160,
      baseColor: '#ECEEF2',
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
      interactive: true,
    },
    presets: [
      {
        label: 'Celestial Dust',
        values: {
          particleCount: 240,
          twinkleSpeed: 1.0,
          warpRadius: 160,
          baseColor: '#ECEEF2',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
      {
        label: 'Supernova Shimmer',
        values: {
          particleCount: 420,
          twinkleSpeed: 1.9,
          warpRadius: 240,
          baseColor: '#ECEEF2',
          accentColor: '#60A5FA',
          backgroundColor: '#07090D',
          interactive: true,
        },
      },
      {
        label: 'Deep Quiet Field',
        values: {
          particleCount: 120,
          twinkleSpeed: 0.4,
          warpRadius: 100,
          baseColor: '#9499A6',
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
          interactive: true,
        },
      },
    ],
    controls: [
      { key: 'particleCount', label: 'Facet Count', type: 'range', min: 80, max: 480, step: 20 },
      { key: 'twinkleSpeed', label: 'Twinkle Speed', type: 'range', min: 0.2, max: 2.5, step: 0.1, unit: 'x' },
      { key: 'warpRadius', label: 'Warp Radius', type: 'range', min: 60, max: 300, step: 10, unit: 'px' },
      { key: 'interactive', label: 'Gravity Warp', type: 'boolean' },
      { key: 'baseColor', label: 'Star Micro-Facet', type: 'color' },
      { key: 'accentColor', label: 'Lens Caustic', type: 'color' },
      { key: 'backgroundColor', label: 'Void Fill', type: 'color' },
    ],
    propDocs: [
      { name: 'particleCount', type: 'number', defaultValue: '240', description: 'Number of deep-space micro-facet stars (80 to 480).' },
      { name: 'twinkleSpeed', type: 'number', defaultValue: '1.0', description: 'Harmonic crystalline glint speed multiplier.' },
      { name: 'warpRadius', type: 'number', defaultValue: '160', description: 'Pointer radial gravity displacement radius in CSS pixels.' },
      { name: 'baseColor', type: 'string', defaultValue: "'#ECEEF2'", description: 'Primary starfield micro-facet color.' },
      { name: 'accentColor', type: 'string', defaultValue: "'#3B82F6'", description: 'Gravitational caustic rim and energized flare accent color.' },
      { name: 'backgroundColor', type: 'string', defaultValue: "'#0A0B0E'", description: 'Opaque deep-space substrate background fill.' },
      { name: 'interactive', type: 'boolean', defaultValue: 'true', description: 'Enables spring-damped radial gravity warp around pointer and click shimmer waves.' },
      { name: 'className', type: 'string', defaultValue: "''", description: 'Optional CSS class for the outer wrapper container.' },
    ],
    sourceCode: GlitterWarpSource,
    renderPreview: (props) => (
      <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-[#1E2230]">
        <GlitterWarp
          particleCount={Number(props.particleCount ?? 240)}
          twinkleSpeed={Number(props.twinkleSpeed ?? 1.0)}
          warpRadius={Number(props.warpRadius ?? 160)}
          baseColor={String(props.baseColor ?? '#ECEEF2')}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
          interactive={Boolean(props.interactive ?? true)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<div className="relative h-[420px] w-full overflow-hidden rounded-lg">\n  <GlitterWarp\n    particleCount={${Number(props.particleCount ?? 240)}}\n    twinkleSpeed={${Number(props.twinkleSpeed ?? 1.0)}}\n    warpRadius={${Number(props.warpRadius ?? 160)}}\n    baseColor="${escapeAttr(String(props.baseColor ?? '#ECEEF2'))}"\n    accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n    backgroundColor="${escapeAttr(String(props.backgroundColor ?? '#0A0B0E'))}"\n    interactive={${Boolean(props.interactive ?? true)}}\n  />\n</div>`,
  },
];
