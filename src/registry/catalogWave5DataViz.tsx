import type { ComponentEntry } from '../types/studio';

import { HeatmapCalendar } from '../components/kit/dataviz/HeatmapCalendar';
import { RadialGaugeCluster } from '../components/kit/dataviz/RadialGaugeCluster';
import { SparklineTable } from '../components/kit/dataviz/SparklineTable';
import { ToastStack } from '../components/kit/dataviz/ToastStack';
import {
  SplitResizablePane,
  type SplitOrientation,
} from '../components/kit/dataviz/SplitResizablePane';
import { FileTreeExplorer } from '../components/kit/dataviz/FileTreeExplorer';
import {
  StepperFlow,
  type StepperOrientation,
} from '../components/kit/dataviz/StepperFlow';
import { KanbanMiniBoard } from '../components/kit/dataviz/KanbanMiniBoard';

import HeatmapCalendarSource from '../components/kit/dataviz/HeatmapCalendar.tsx?raw';
import RadialGaugeClusterSource from '../components/kit/dataviz/RadialGaugeCluster.tsx?raw';
import SparklineTableSource from '../components/kit/dataviz/SparklineTable.tsx?raw';
import ToastStackSource from '../components/kit/dataviz/ToastStack.tsx?raw';
import SplitResizablePaneSource from '../components/kit/dataviz/SplitResizablePane.tsx?raw';
import FileTreeExplorerSource from '../components/kit/dataviz/FileTreeExplorer.tsx?raw';
import StepperFlowSource from '../components/kit/dataviz/StepperFlow.tsx?raw';
import KanbanMiniBoardSource from '../components/kit/dataviz/KanbanMiniBoard.tsx?raw';

export const WAVE5_DATAVIZ_CATALOG: ComponentEntry[] = [
  {
    id: 'heatmap-calendar',
    name: 'HeatmapCalendar',
    category: 'dataviz',
    family: 'Charts & Telemetry',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive 26-week by 7-day SVG activity density heatmap with hover cell inspection tooltips, density threshold filtering, and click-to-pin week telemetry breakdowns.',
    tags: ['heatmap', 'calendar', 'svg', 'telemetry', 'activity'],
    supportsReplay: false,
    defaults: {
      weeks: 26,
      cellSize: 13,
      showLegend: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Half-Year Telemetry',
        values: {
          weeks: 26,
          cellSize: 13,
          showLegend: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Focused Sprint Window',
        values: {
          weeks: 20,
          cellSize: 15,
          showLegend: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Compact Quarter',
        values: {
          weeks: 12,
          cellSize: 11,
          showLegend: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'weeks',
        label: 'Week Columns',
        type: 'range',
        min: 12,
        max: 26,
        step: 2,
        unit: 'wk',
      },
      {
        key: 'cellSize',
        label: 'Cell Size',
        type: 'range',
        min: 10,
        max: 18,
        step: 1,
        unit: 'px',
      },
      { key: 'showLegend', label: 'Show Intensity Legend', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'weeks',
        type: 'number',
        defaultValue: '26',
        description: 'Number of 7-day week columns displayed across the horizontal timeline.',
      },
      {
        name: 'cellSize',
        type: 'number',
        defaultValue: '13',
        description: 'Base SVG square dimension in pixels for each daily activity cell.',
      },
      {
        name: 'showLegend',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders the clickable 5-tier intensity legend below the grid.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Base accent hex color quantized across the four active activity tiers.',
      },
      {
        name: 'data',
        type: 'HeatmapDay[]',
        defaultValue: 'generated',
        description: 'Optional chronological array of daily date and event count records.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer heatmap card.',
      },
    ],
    sourceCode: HeatmapCalendarSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <HeatmapCalendar
          weeks={Number(props.weeks ?? 26)}
          cellSize={Number(props.cellSize ?? 13)}
          showLegend={Boolean(props.showLegend ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Hover cells for daily counts · Click any cell to pin week breakdown · Filter by tier
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<HeatmapCalendar\n  weeks={${Number(props.weeks ?? 26)}}\n  cellSize={${Number(props.cellSize ?? 13)}}\n  showLegend={${Boolean(props.showLegend ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'radial-gauge-cluster',
    name: 'RadialGaugeCluster',
    category: 'dataviz',
    family: 'Charts & Telemetry',
    engine: 'svg',
    isNew: true,
    summary:
      'Multi-ring concentric SVG telemetry cluster for Compute, VRAM, and I/O with spring-animated stroke-dashoffset sweeps, live tick simulation, and tabular-nums inspection.',
    tags: ['gauge', 'radial', 'svg', 'telemetry', 'metrics'],
    supportsReplay: true,
    defaults: {
      liveTick: true,
      ringWidth: 12,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Node Telemetry',
        values: {
          liveTick: true,
          ringWidth: 12,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Heavy Gauge Rings',
        values: {
          liveTick: true,
          ringWidth: 16,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Static Hairline',
        values: {
          liveTick: false,
          ringWidth: 8,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      { key: 'liveTick', label: 'Live Telemetry Tick', type: 'boolean' },
      {
        key: 'ringWidth',
        label: 'Ring Stroke Width',
        type: 'range',
        min: 6,
        max: 18,
        step: 2,
        unit: 'px',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'liveTick',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Streams periodic simulated telemetry updates into the concentric spring loop.',
      },
      {
        name: 'ringWidth',
        type: 'number',
        defaultValue: '12',
        description: 'Stroke width in pixels for each concentric radial gauge ring.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color applied to the outer Compute ring and burst button.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to retrigger the spring sweep animation from zero.',
      },
      {
        name: 'metrics',
        type: 'RadialMetric[]',
        defaultValue: 'DEFAULT_METRICS',
        description: 'Optional 3-item metric override for Compute, VRAM, and I/O rings.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer cluster container.',
      },
    ],
    sourceCode: RadialGaugeClusterSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <RadialGaugeCluster
          liveTick={Boolean(props.liveTick ?? true)}
          ringWidth={Number(props.ringWidth ?? 12)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Click any ring or metric card to isolate hub readout · Trigger Load Burst or Replay
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<RadialGaugeCluster\n  liveTick={${Boolean(props.liveTick ?? true)}}\n  ringWidth={${Number(props.ringWidth ?? 12)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'sparkline-table',
    name: 'SparklineTable',
    category: 'dataviz',
    family: 'Data Grids',
    engine: 'svg',
    isNew: true,
    summary:
      'Dense Operate-mode service telemetry table featuring sortable columns, live search and status filters, inline SVG trend sparklines, and expandable row diagnostic drawers.',
    tags: ['table', 'grid', 'sparkline', 'svg', 'sorting'],
    supportsReplay: false,
    defaults: {
      showSparklines: true,
      dense: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Live Grid',
        values: {
          showSparklines: true,
          dense: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Dense NOC',
        values: {
          showSparklines: true,
          dense: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Tabular Only',
        values: {
          showSparklines: false,
          dense: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      { key: 'showSparklines', label: 'Show Inline Sparklines', type: 'boolean' },
      { key: 'dense', label: 'Dense Row Spacing', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'showSparklines',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Toggles inline SVG trend sparklines inside the table column and detail drawer.',
      },
      {
        name: 'dense',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Reduces vertical row padding and hides secondary region sub-labels.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active sort arrows, filter badges, and healthy sparklines.',
      },
      {
        name: 'rows',
        type: 'SparklineServiceRow[]',
        defaultValue: 'DEFAULT_ROWS',
        description: 'Optional custom array of microservice latency, RPS, and sparkline series rows.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer table card.',
      },
    ],
    sourceCode: SparklineTableSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <SparklineTable
          showSparklines={Boolean(props.showSparklines ?? true)}
          dense={Boolean(props.dense ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Click column headers to sort · Click any service row to inspect p50/p99 detail strip
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<SparklineTable\n  showSparklines={${Boolean(props.showSparklines ?? true)}}\n  dense={${Boolean(props.dense ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'toast-stack',
    name: 'ToastStack',
    category: 'dataviz',
    family: 'Overlays & Feedback',
    engine: 'physics',
    isNew: true,
    summary:
      'Sonner-inspired spring-physics notification deck that stacks cleanly at rest, fans open smoothly on hover, and supports instant dismiss and severity dispatch.',
    tags: ['toast', 'notifications', 'stack', 'spring', 'physics'],
    supportsReplay: false,
    defaults: {
      maxVisible: 3,
      expandOnHover: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Sonner Deck',
        values: {
          maxVisible: 3,
          expandOnHover: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High Throughput',
        values: {
          maxVisible: 5,
          expandOnHover: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Pinned Compact',
        values: {
          maxVisible: 2,
          expandOnHover: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'maxVisible',
        label: 'Max Visible Toasts',
        type: 'range',
        min: 2,
        max: 5,
        step: 1,
      },
      { key: 'expandOnHover', label: 'Fan Open On Hover', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'maxVisible',
        type: 'number',
        defaultValue: '3',
        description: 'Maximum number of notification cards rendered simultaneously in the deck.',
      },
      {
        name: 'expandOnHover',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Fans stacked notification cards apart smoothly when hovering the deck.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for Info notifications and active deck controls.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer deck wrapper.',
      },
    ],
    sourceCode: ToastStackSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <ToastStack
          maxVisible={Number(props.maxVisible ?? 3)}
          expandOnHover={Boolean(props.expandOnHover ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Dispatch Info/Success/Warning/Error events · Hover deck to fan open · Click X to dismiss
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ToastStack\n  maxVisible={${Number(props.maxVisible ?? 3)}}\n  expandOnHover={${Boolean(props.expandOnHover ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'split-resizable-pane',
    name: 'SplitResizablePane',
    category: 'dataviz',
    family: 'App Chrome',
    engine: 'physics',
    isNew: true,
    summary:
      'Pointer-capture resizable split-pane layout with horizontal or vertical orientation, live divider ratio badge, double-click 50% reset, and spring-animated pane collapse.',
    tags: ['split', 'pane', 'resizable', 'chrome', 'physics'],
    supportsReplay: false,
    defaults: {
      orientation: 'horizontal',
      initialSplit: 40,
      minSplit: 20,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Inspector Split',
        values: {
          orientation: 'horizontal',
          initialSplit: 40,
          minSplit: 20,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Wide Trace Log',
        values: {
          orientation: 'horizontal',
          initialSplit: 30,
          minSplit: 15,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Stacked Console',
        values: {
          orientation: 'vertical',
          initialSplit: 55,
          minSplit: 25,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'orientation',
        label: 'Split Axis',
        type: 'select',
        options: [
          { label: 'Horizontal', value: 'horizontal' },
          { label: 'Vertical', value: 'vertical' },
        ],
      },
      {
        key: 'initialSplit',
        label: 'Initial Split',
        type: 'range',
        min: 25,
        max: 75,
        step: 5,
        unit: '%',
      },
      {
        key: 'minSplit',
        label: 'Minimum Pane Size',
        type: 'range',
        min: 15,
        max: 35,
        step: 5,
        unit: '%',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'orientation',
        type: "'horizontal' | 'vertical'",
        defaultValue: "'horizontal'",
        description: 'Sets side-by-side horizontal columns or top-to-bottom vertical rows.',
      },
      {
        name: 'initialSplit',
        type: 'number',
        defaultValue: '40',
        description: 'Initial percentage allocation assigned to the primary pane.',
      },
      {
        name: 'minSplit',
        type: 'number',
        defaultValue: '20',
        description: 'Minimum percentage clamp before snapping a pane fully collapsed.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Active divider handle, focus outline, and selected pipeline node accent.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer chrome container.',
      },
    ],
    sourceCode: SplitResizablePaneSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <SplitResizablePane
          orientation={(props.orientation as SplitOrientation) ?? 'horizontal'}
          initialSplit={Number(props.initialSplit ?? 40)}
          minSplit={Number(props.minSplit ?? 20)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Drag divider handle or use Arrow keys · Double-click divider for 50/50 · Collapse L/R
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<SplitResizablePane\n  orientation="${String(props.orientation ?? 'horizontal')}"\n  initialSplit={${Number(props.initialSplit ?? 40)}}\n  minSplit={${Number(props.minSplit ?? 20)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'file-tree-explorer',
    name: 'FileTreeExplorer',
    category: 'dataviz',
    family: 'App Chrome',
    engine: 'physics',
    isNew: true,
    summary:
      'IDE-grade collapsible directory explorer with spring-tracked selection rail, full Up/Down/Left/Right keyboard navigation, clickable breadcrumbs, and inline code preview.',
    tags: ['tree', 'files', 'ide', 'explorer', 'keyboard'],
    supportsReplay: false,
    defaults: {
      showLineCounts: true,
      defaultExpandAll: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'IDE Workspace',
        values: {
          showLineCounts: true,
          defaultExpandAll: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Clean Hierarchy',
        values: {
          showLineCounts: false,
          defaultExpandAll: true,
          accentColor: '#ECEEF2',
        },
      },
      {
        label: 'Collapsed Root',
        values: {
          showLineCounts: true,
          defaultExpandAll: false,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      { key: 'showLineCounts', label: 'Show File Line Counts', type: 'boolean' },
      { key: 'defaultExpandAll', label: 'Expand All By Default', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'showLineCounts',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays monospace line count badges beside each file entry.',
      },
      {
        name: 'defaultExpandAll',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Expands all nested folders automatically when mounted or toggled.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color applied to open folder glyphs, sliding selection rail, and active breadcrumb.',
      },
      {
        name: 'tree',
        type: 'FileTreeNode[]',
        defaultValue: 'DEFAULT_TREE',
        description: 'Optional custom nested directory and file preview structure.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer IDE explorer frame.',
      },
    ],
    sourceCode: FileTreeExplorerSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <FileTreeExplorer
          showLineCounts={Boolean(props.showLineCounts ?? true)}
          defaultExpandAll={Boolean(props.defaultExpandAll ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<FileTreeExplorer\n  showLineCounts={${Boolean(props.showLineCounts ?? true)}}\n  defaultExpandAll={${Boolean(props.defaultExpandAll ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'stepper-flow',
    name: 'StepperFlow',
    category: 'dataviz',
    family: 'App Chrome',
    engine: 'physics',
    isNew: true,
    summary:
      'Multi-stage deployment progress stepper with spring-animated connector bars, completed step rewind, sequential gate locking, and live command verification checklists.',
    tags: ['stepper', 'wizard', 'pipeline', 'navigation', 'physics'],
    supportsReplay: false,
    defaults: {
      orientation: 'horizontal',
      allowJump: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Horizontal Gate',
        values: {
          orientation: 'horizontal',
          allowJump: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Strict Sequential',
        values: {
          orientation: 'horizontal',
          allowJump: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Vertical Runbook',
        values: {
          orientation: 'vertical',
          allowJump: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'orientation',
        label: 'Stepper Orientation',
        type: 'select',
        options: [
          { label: 'Horizontal', value: 'horizontal' },
          { label: 'Vertical', value: 'vertical' },
        ],
      },
      { key: 'allowJump', label: 'Allow Step Jump', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'orientation',
        type: "'horizontal' | 'vertical'",
        defaultValue: "'horizontal'",
        description: 'Renders either a top horizontal rail or a side vertical runbook column.',
      },
      {
        name: 'allowJump',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Permits jumping directly to future unvisited steps; completed rewind is always enabled.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active step halo, animated connector fill, and Next button.',
      },
      {
        name: 'steps',
        type: 'StepperStepDef[]',
        defaultValue: 'DEFAULT_STEPS',
        description: 'Optional custom array of pipeline stages, commands, and validation checks.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer stepper frame.',
      },
    ],
    sourceCode: StepperFlowSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <StepperFlow
          orientation={(props.orientation as StepperOrientation) ?? 'horizontal'}
          allowJump={Boolean(props.allowJump ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<StepperFlow\n  orientation="${String(props.orientation ?? 'horizontal')}"\n  allowJump={${Boolean(props.allowJump ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'kanban-mini-board',
    name: 'KanbanMiniBoard',
    category: 'dataviz',
    family: 'App Chrome',
    engine: 'physics',
    isNew: true,
    summary:
      'Tactile three-column sprint board supporting HTML5 and pointer-capture drag-and-drop, directional quick-move controls, tabular-nums column counters, and inline task creation.',
    tags: ['kanban', 'board', 'drag', 'sprint', 'workflow'],
    supportsReplay: false,
    defaults: {
      allowAdd: true,
      compact: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Sprint Dispatch',
        values: {
          allowAdd: true,
          compact: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Compact Triage',
        values: {
          allowAdd: true,
          compact: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Read-Only Board',
        values: {
          allowAdd: false,
          compact: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      { key: 'allowAdd', label: 'Enable Quick Add', type: 'boolean' },
      { key: 'compact', label: 'Compact Card Density', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'allowAdd',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Shows the inline task creator input with priority toggle above the board.',
      },
      {
        name: 'compact',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Tightens card padding and hides tag chips for higher vertical density.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active drag-drop target borders, In Progress dot, and Add button.',
      },
      {
        name: 'initialTasks',
        type: 'KanbanTask[]',
        defaultValue: 'DEFAULT_TASKS',
        description: 'Optional initial array of sprint cards distributed across the three columns.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer sprint board container.',
      },
    ],
    sourceCode: KanbanMiniBoardSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <KanbanMiniBoard
          allowAdd={Boolean(props.allowAdd ?? true)}
          compact={Boolean(props.compact ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2 font-mono text-[10.5px] text-[#636875]">
          Drag cards or grip handle between columns · Click arrows to move · Add new tasks above
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<KanbanMiniBoard\n  allowAdd={${Boolean(props.allowAdd ?? true)}}\n  compact={${Boolean(props.compact ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
