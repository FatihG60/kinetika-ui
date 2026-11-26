import type { ComponentEntry } from '../types/studio';

import { NodeGraphEditor } from '../components/kit/nodes/NodeGraphEditor';
import {
  StateMachineCanvas,
  type FsmStateId,
} from '../components/kit/nodes/StateMachineCanvas';
import { GitBranchVisualizer } from '../components/kit/nodes/GitBranchVisualizer';
import { ShaderNodePipeline } from '../components/kit/nodes/ShaderNodePipeline';
import { RadialMindMap } from '../components/kit/nodes/RadialMindMap';
import {
  DataFlowSankey,
  type SankeyDatasetId,
} from '../components/kit/nodes/DataFlowSankey';
import { DependencyOrbitGraph } from '../components/kit/nodes/DependencyOrbitGraph';
import {
  DecisionTreeExplorer,
  type DiagnosticScenario,
} from '../components/kit/nodes/DecisionTreeExplorer';

import NodeGraphEditorSource from '../components/kit/nodes/NodeGraphEditor.tsx?raw';
import StateMachineCanvasSource from '../components/kit/nodes/StateMachineCanvas.tsx?raw';
import GitBranchVisualizerSource from '../components/kit/nodes/GitBranchVisualizer.tsx?raw';
import ShaderNodePipelineSource from '../components/kit/nodes/ShaderNodePipeline.tsx?raw';
import RadialMindMapSource from '../components/kit/nodes/RadialMindMap.tsx?raw';
import DataFlowSankeySource from '../components/kit/nodes/DataFlowSankey.tsx?raw';
import DependencyOrbitGraphSource from '../components/kit/nodes/DependencyOrbitGraph.tsx?raw';
import DecisionTreeExplorerSource from '../components/kit/nodes/DecisionTreeExplorer.tsx?raw';

function escapeAttr(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export const WAVE7_NODES_CATALOG: ComponentEntry[] = [
  {
    id: 'node-graph-editor',
    name: 'NodeGraphEditor',
    category: 'nodes',
    family: 'Compute & Flow Graphs',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive SVG node-graph mini canvas featuring draggable arithmetic nodes, smooth cubic Bezier wires, animated data packet pulses, and editable inputs propagating live output.',
    tags: ['node-graph', 'bezier', 'dag', 'svg', 'wires'],
    supportsReplay: true,
    defaults: {
      initialX: 6,
      initialY: 4,
      pulseSpeed: 1.25,
      showPackets: true,
      showGrid: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Default ALU Pipeline',
        values: {
          initialX: 6,
          initialY: 4,
          pulseSpeed: 1.25,
          showPackets: true,
          showGrid: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Frequency Bus',
        values: {
          initialX: 12,
          initialY: 8,
          pulseSpeed: 2.0,
          showPackets: true,
          showGrid: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Clean Blueprint',
        values: {
          initialX: 3,
          initialY: 10,
          pulseSpeed: 0.75,
          showPackets: false,
          showGrid: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'initialX',
        label: 'Scalar A',
        type: 'range',
        min: 1,
        max: 24,
        step: 1,
      },
      {
        key: 'initialY',
        label: 'Scalar B',
        type: 'range',
        min: 1,
        max: 24,
        step: 1,
      },
      {
        key: 'pulseSpeed',
        label: 'Packet Speed',
        type: 'range',
        min: 0.5,
        max: 2.5,
        step: 0.25,
        unit: 'x',
      },
      { key: 'showPackets', label: 'Show Packet Pulses', type: 'boolean' },
      { key: 'showGrid', label: 'Show Canvas Grid', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'initialX',
        type: 'number',
        defaultValue: '6',
        description: 'Initial numeric value loaded into the Scalar A input node.',
      },
      {
        name: 'initialY',
        type: 'number',
        defaultValue: '4',
        description: 'Initial numeric value loaded into the Scalar B input node.',
      },
      {
        name: 'pulseSpeed',
        type: 'number',
        defaultValue: '1.25',
        description: 'Speed multiplier for animated data packets traveling across Bezier wires.',
      },
      {
        name: 'showPackets',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Toggles animated signal packet dots along active wire paths.',
      },
      {
        name: 'showGrid',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays a subtle SVG dot grid behind draggable graph nodes.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active wires, port rings, and packet pulses.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restore default node coordinates and values.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: NodeGraphEditorSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <NodeGraphEditor
          initialX={Number(props.initialX ?? 6)}
          initialY={Number(props.initialY ?? 4)}
          pulseSpeed={Number(props.pulseSpeed ?? 1.25)}
          showPackets={Boolean(props.showPackets ?? true)}
          showGrid={Boolean(props.showGrid ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Drag any node to rearrange · Adjust A/B steppers or click Op badge to cycle ALU
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<NodeGraphEditor\n  initialX={${Number(props.initialX ?? 6)}}\n  initialY={${Number(props.initialY ?? 4)}}\n  pulseSpeed={${Number(props.pulseSpeed ?? 1.25)}}\n  showPackets={${Boolean(props.showPackets ?? true)}}\n  showGrid={${Boolean(props.showGrid ?? true)}}\n  accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n/>`,
  },

  {
    id: 'state-machine-canvas',
    name: 'StateMachineCanvas',
    category: 'nodes',
    family: 'State & Logic Flows',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive Finite State Machine SVG diagram (IDLE -> FETCHING -> VERIFYING -> READY -> ERROR) with clickable transition event pills, glowing active node, transition log, and auto-demo mode.',
    tags: ['fsm', 'state-machine', 'diagram', 'svg', 'transitions'],
    supportsReplay: true,
    defaults: {
      initialState: 'IDLE',
      autoDemo: false,
      stepIntervalMs: 1200,
      showGuardLabels: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Interactive Manual',
        values: {
          initialState: 'IDLE',
          autoDemo: false,
          stepIntervalMs: 1200,
          showGuardLabels: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Auto Recovery Loop',
        values: {
          initialState: 'FETCHING',
          autoDemo: true,
          stepIntervalMs: 800,
          showGuardLabels: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Slow Fault Audit',
        values: {
          initialState: 'ERROR',
          autoDemo: true,
          stepIntervalMs: 1800,
          showGuardLabels: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'initialState',
        label: 'Initial State',
        type: 'select',
        options: [
          { label: 'IDLE', value: 'IDLE' },
          { label: 'FETCHING', value: 'FETCHING' },
          { label: 'VERIFYING', value: 'VERIFYING' },
          { label: 'READY', value: 'READY' },
          { label: 'ERROR', value: 'ERROR' },
        ],
      },
      { key: 'autoDemo', label: 'Auto Demo Mode', type: 'boolean' },
      {
        key: 'stepIntervalMs',
        label: 'Demo Interval',
        type: 'range',
        min: 600,
        max: 2400,
        step: 200,
        unit: 'ms',
      },
      { key: 'showGuardLabels', label: 'Edge Event Labels', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'initialState',
        type: "'IDLE' | 'FETCHING' | 'VERIFYING' | 'READY' | 'ERROR'",
        defaultValue: "'IDLE'",
        description: 'Starting active state when mounted or reset.',
      },
      {
        name: 'autoDemo',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Automatically cycles through transitions including fault rejection and retry.',
      },
      {
        name: 'stepIntervalMs',
        type: 'number',
        defaultValue: '1200',
        description: 'Delay in milliseconds between automated demo transitions.',
      },
      {
        name: 'showGuardLabels',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders event trigger badges along curved SVG transition edges.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Glow and highlight accent color for active states and valid transitions.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to clear the transition log and return to initialState.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: StateMachineCanvasSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <StateMachineCanvas
          initialState={(props.initialState as FsmStateId) ?? 'IDLE'}
          autoDemo={Boolean(props.autoDemo ?? false)}
          stepIntervalMs={Number(props.stepIntervalMs ?? 1200)}
          showGuardLabels={Boolean(props.showGuardLabels ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click enabled transition pills or SVG edges to step · Toggle Auto Demo for cyclic flow
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<StateMachineCanvas\n  initialState="${escapeAttr(String(props.initialState ?? 'IDLE'))}"\n  autoDemo={${Boolean(props.autoDemo ?? false)}}\n  stepIntervalMs={${Number(props.stepIntervalMs ?? 1200)}}\n  showGuardLabels={${Boolean(props.showGuardLabels ?? true)}}\n  accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n/>`,
  },

  {
    id: 'git-branch-visualizer',
    name: 'GitBranchVisualizer',
    category: 'nodes',
    family: 'Developer Graphs',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive SVG Git commit DAG supporting live Commit, Branch, Merge, and Reset actions with smooth Bezier lane curves, short commit hashes, branch pills, and HEAD badge.',
    tags: ['git', 'dag', 'branch', 'merge', 'svg'],
    supportsReplay: true,
    defaults: {
      laneSpacing: 44,
      showHashes: true,
      compactMode: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Feature Branch DAG',
        values: {
          laneSpacing: 44,
          showHashes: true,
          compactMode: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Wide Release Lanes',
        values: {
          laneSpacing: 52,
          showHashes: true,
          compactMode: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Compact Timeline',
        values: {
          laneSpacing: 36,
          showHashes: false,
          compactMode: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'laneSpacing',
        label: 'Lane Spacing',
        type: 'range',
        min: 32,
        max: 56,
        step: 4,
        unit: 'px',
      },
      { key: 'showHashes', label: 'Show Commit Hashes', type: 'boolean' },
      { key: 'compactMode', label: 'Compact Nodes', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'laneSpacing',
        type: 'number',
        defaultValue: '44',
        description: 'Vertical pixel spacing separating parallel branch lanes.',
      },
      {
        name: 'showHashes',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders abbreviated hexadecimal commit hashes underneath nodes.',
      },
      {
        name: 'compactMode',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Reduces commit node radii and stroke weights for dense timelines.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color assigned to the primary main branch lane and active highlights.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset the repository DAG to its initial commits.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: GitBranchVisualizerSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <GitBranchVisualizer
          laneSpacing={Number(props.laneSpacing ?? 44)}
          showHashes={Boolean(props.showHashes ?? true)}
          compactMode={Boolean(props.compactMode ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Trigger Commit, Branch, or Merge · Click branch pills to checkout HEAD
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<GitBranchVisualizer\n  laneSpacing={${Number(props.laneSpacing ?? 44)}}\n  showHashes={${Boolean(props.showHashes ?? true)}}\n  compactMode={${Boolean(props.compactMode ?? false)}}\n  accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n/>`,
  },

  {
    id: 'shader-node-pipeline',
    name: 'ShaderNodePipeline',
    category: 'nodes',
    family: 'Compute & Flow Graphs',
    engine: 'canvas',
    isNew: true,
    summary:
      'Connected visual shader node pipeline (UV Grid -> Wave Warp -> Hue Gradient -> Canvas Output) where toggling stage bypasses or tuning node sliders updates wires and live pixels immediately.',
    tags: ['shader', 'pipeline', 'nodes', 'canvas', 'procedural'],
    supportsReplay: true,
    defaults: {
      gridScale: 8,
      warpAmplitude: 0.4,
      hueShift: 210,
      animateShader: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Cobalt UV Warp',
        values: {
          gridScale: 8,
          warpAmplitude: 0.4,
          hueShift: 210,
          animateShader: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Emerald Plasma Mesh',
        values: {
          gridScale: 12,
          warpAmplitude: 0.8,
          hueShift: 135,
          animateShader: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Violet Static Lattice',
        values: {
          gridScale: 6,
          warpAmplitude: 0.2,
          hueShift: 285,
          animateShader: false,
          accentColor: '#A78BFA',
        },
      },
    ],
    controls: [
      {
        key: 'gridScale',
        label: 'UV Grid Scale',
        type: 'range',
        min: 4,
        max: 16,
        step: 2,
        unit: 'x',
      },
      {
        key: 'warpAmplitude',
        label: 'Wave Warp',
        type: 'range',
        min: 0,
        max: 1.0,
        step: 0.1,
      },
      {
        key: 'hueShift',
        label: 'Hue Shift',
        type: 'range',
        min: 0,
        max: 360,
        step: 15,
        unit: 'deg',
      },
      { key: 'animateShader', label: 'Animate Shader', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'gridScale',
        type: 'number',
        defaultValue: '8',
        description: 'Frequency multiplier for the UV Grid generator node.',
      },
      {
        name: 'warpAmplitude',
        type: 'number',
        defaultValue: '0.4',
        description: 'Sinusoidal domain warp displacement strength.',
      },
      {
        name: 'hueShift',
        type: 'number',
        defaultValue: '210',
        description: 'Base hue angle in degrees for the Hue Gradient shading node.',
      },
      {
        name: 'animateShader',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Continuously evolves wave phase over time when enabled.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Active signal wire and UI highlight accent color.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to clear node bypasses and reset shader phase.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: ShaderNodePipelineSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <ShaderNodePipeline
          gridScale={Number(props.gridScale ?? 8)}
          warpAmplitude={Number(props.warpAmplitude ?? 0.4)}
          hueShift={Number(props.hueShift ?? 210)}
          animateShader={Boolean(props.animateShader ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Toggle Active/Bypass per node or scrub parameters to inspect each shader stage live
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ShaderNodePipeline\n  gridScale={${Number(props.gridScale ?? 8)}}\n  warpAmplitude={${Number(props.warpAmplitude ?? 0.4)}}\n  hueShift={${Number(props.hueShift ?? 210)}}\n  animateShader={${Boolean(props.animateShader ?? true)}}\n  accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n/>`,
  },

  {
    id: 'radial-mind-map',
    name: 'RadialMindMap',
    category: 'nodes',
    family: 'Hierarchy & Trees',
    engine: 'svg',
    isNew: true,
    summary:
      'Organic SVG radial concept graph centered on Kinetika Core with collapsible branch nodes, hover lineage isolation dimming, + Add Child node creation, and radial spread slider.',
    tags: ['mind-map', 'radial', 'hierarchy', 'svg', 'graph'],
    supportsReplay: true,
    defaults: {
      radialSpread: 120,
      showSubLabels: true,
      curviness: 0.6,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Kernel Map',
        values: {
          radialSpread: 120,
          showSubLabels: true,
          curviness: 0.6,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Wide Organic Canopy',
        values: {
          radialSpread: 145,
          showSubLabels: true,
          curviness: 0.8,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Compact Cluster',
        values: {
          radialSpread: 95,
          showSubLabels: false,
          curviness: 0.4,
          accentColor: '#A78BFA',
        },
      },
    ],
    controls: [
      {
        key: 'radialSpread',
        label: 'Radial Spread',
        type: 'range',
        min: 80,
        max: 155,
        step: 5,
        unit: 'px',
      },
      { key: 'showSubLabels', label: 'Show Sub-Labels', type: 'boolean' },
      {
        key: 'curviness',
        label: 'Branch Curvature',
        type: 'range',
        min: 0.2,
        max: 1.0,
        step: 0.2,
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'radialSpread',
        type: 'number',
        defaultValue: '120',
        description: 'Orbit distance controlling spacing between core, branch, and leaf rings.',
      },
      {
        name: 'showSubLabels',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays monospace module descriptors inside root and primary branch nodes.',
      },
      {
        name: 'curviness',
        type: 'number',
        defaultValue: '0.6',
        description: 'Bezier arc deflection multiplier for organic branch connections.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color applied to the Kinetika Core hub.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restore initial branches and reset custom child nodes.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: RadialMindMapSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <RadialMindMap
          radialSpread={Number(props.radialSpread ?? 120)}
          showSubLabels={Boolean(props.showSubLabels ?? true)}
          curviness={Number(props.curviness ?? 0.6)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Hover to isolate lineage · Click +/- badges to collapse · Select a branch and Add Child
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<RadialMindMap\n  radialSpread={${Number(props.radialSpread ?? 120)}}\n  showSubLabels={${Boolean(props.showSubLabels ?? true)}}\n  curviness={${Number(props.curviness ?? 0.6)}}\n  accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n/>`,
  },

  {
    id: 'data-flow-sankey',
    name: 'DataFlowSankey',
    category: 'nodes',
    family: 'Compute & Flow Graphs',
    engine: 'svg',
    isNew: true,
    summary:
      'Multi-stage SVG Sankey stream diagram with smooth gradient ribbons, hover flow-path isolation, tabular-nums share percentage readout, and Traffic / Compute / Revenue datasets.',
    tags: ['sankey', 'flow', 'svg', 'stream', 'analytics'],
    supportsReplay: true,
    defaults: {
      dataset: 'traffic',
      ribbonOpacity: 0.45,
      nodeWidth: 14,
      showValues: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Edge Traffic Stream',
        values: {
          dataset: 'traffic',
          ribbonOpacity: 0.45,
          nodeWidth: 14,
          showValues: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Cluster Compute TFLOPS',
        values: {
          dataset: 'compute',
          ribbonOpacity: 0.6,
          nodeWidth: 18,
          showValues: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'SaaS Revenue Cohort',
        values: {
          dataset: 'revenue',
          ribbonOpacity: 0.35,
          nodeWidth: 12,
          showValues: false,
          accentColor: '#A78BFA',
        },
      },
    ],
    controls: [
      {
        key: 'dataset',
        label: 'Dataset',
        type: 'select',
        options: [
          { label: 'Traffic', value: 'traffic' },
          { label: 'Compute', value: 'compute' },
          { label: 'Revenue', value: 'revenue' },
        ],
      },
      {
        key: 'ribbonOpacity',
        label: 'Ribbon Opacity',
        type: 'range',
        min: 0.25,
        max: 0.75,
        step: 0.05,
      },
      {
        key: 'nodeWidth',
        label: 'Stage Bar Width',
        type: 'range',
        min: 10,
        max: 22,
        step: 2,
        unit: 'px',
      },
      { key: 'showValues', label: 'Show Stage Totals', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'dataset',
        type: "'traffic' | 'compute' | 'revenue'",
        defaultValue: "'traffic'",
        description: 'Selects which conserved multi-stage flow dataset is visualized.',
      },
      {
        name: 'ribbonOpacity',
        type: 'number',
        defaultValue: '0.45',
        description: 'Base fill opacity for unhighlighted gradient Bezier flow ribbons.',
      },
      {
        name: 'nodeWidth',
        type: 'number',
        defaultValue: '14',
        description: 'Width in pixels of vertical source, processing, and outcome node bars.',
      },
      {
        name: 'showValues',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays numeric volumes and share percentages next to endpoint labels.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for primary source node and active dataset tab.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to clear hover state and resync dataset selection.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: DataFlowSankeySource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <DataFlowSankey
          dataset={(props.dataset as SankeyDatasetId) ?? 'traffic'}
          ribbonOpacity={Number(props.ribbonOpacity ?? 0.45)}
          nodeWidth={Number(props.nodeWidth ?? 14)}
          showValues={Boolean(props.showValues ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Hover ribbons or stage bars to isolate shares · Switch Traffic, Compute, or Revenue
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<DataFlowSankey\n  dataset="${escapeAttr(String(props.dataset ?? 'traffic'))}"\n  ribbonOpacity={${Number(props.ribbonOpacity ?? 0.45)}}\n  nodeWidth={${Number(props.nodeWidth ?? 14)}}\n  showValues={${Boolean(props.showValues ?? true)}}\n  accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n/>`,
  },

  {
    id: 'dependency-orbit-graph',
    name: 'DependencyOrbitGraph',
    category: 'nodes',
    family: 'Developer Graphs',
    engine: 'physics',
    isNew: true,
    summary:
      'Canvas 2D force-directed draggable package dependency network with spring-repulsion simulation, hover transitive dependency spotlighting, and Pause/Reseed controls.',
    tags: ['force-graph', 'dependencies', 'physics', 'canvas', 'network'],
    supportsReplay: true,
    defaults: {
      repulsion: 2400,
      springLength: 88,
      damping: 0.88,
      showEdgeArrows: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Package Mesh',
        values: {
          repulsion: 2400,
          springLength: 88,
          damping: 0.88,
          showEdgeArrows: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Wide Elastic Orbit',
        values: {
          repulsion: 3600,
          springLength: 112,
          damping: 0.92,
          showEdgeArrows: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Tightly Damped Cluster',
        values: {
          repulsion: 1500,
          springLength: 64,
          damping: 0.82,
          showEdgeArrows: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'repulsion',
        label: 'Repulsion Force',
        type: 'range',
        min: 1200,
        max: 4200,
        step: 300,
      },
      {
        key: 'springLength',
        label: 'Spring Length',
        type: 'range',
        min: 56,
        max: 128,
        step: 8,
        unit: 'px',
      },
      {
        key: 'damping',
        label: 'Velocity Damping',
        type: 'range',
        min: 0.8,
        max: 0.94,
        step: 0.02,
      },
      { key: 'showEdgeArrows', label: 'Directional Arrows', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'repulsion',
        type: 'number',
        defaultValue: '2400',
        description: 'Pairwise Coulomb repulsion strength pushing package nodes apart.',
      },
      {
        name: 'springLength',
        type: 'number',
        defaultValue: '88',
        description: 'Rest length in pixels for Hooke spring dependency edges.',
      },
      {
        name: 'damping',
        type: 'number',
        defaultValue: '0.88',
        description: 'Per-step velocity decay factor stabilizing the force layout.',
      },
      {
        name: 'showEdgeArrows',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Draws directional arrowheads indicating dependency direction.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for hovered root packages and active edge paths.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reseed package node positions.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: DependencyOrbitGraphSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <DependencyOrbitGraph
          repulsion={Number(props.repulsion ?? 2400)}
          springLength={Number(props.springLength ?? 88)}
          damping={Number(props.damping ?? 0.88)}
          showEdgeArrows={Boolean(props.showEdgeArrows ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Hover any package to highlight transitive deps · Drag nodes to test spring tension
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<DependencyOrbitGraph\n  repulsion={${Number(props.repulsion ?? 2400)}}\n  springLength={${Number(props.springLength ?? 88)}}\n  damping={${Number(props.damping ?? 0.88)}}\n  showEdgeArrows={${Boolean(props.showEdgeArrows ?? true)}}\n  accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n/>`,
  },

  {
    id: 'decision-tree-explorer',
    name: 'DecisionTreeExplorer',
    category: 'nodes',
    family: 'State & Logic Flows',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive SVG diagnostic decision tree with clickable Yes/No branch outcomes illuminating traversed paths, ancestor backtrack breadcrumbs, and live confidence score bar.',
    tags: ['decision-tree', 'diagnostics', 'svg', 'breadcrumbs', 'triage'],
    supportsReplay: true,
    defaults: {
      scenario: 'latency',
      animatePath: true,
      showProbabilities: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Latency Triage',
        values: {
          scenario: 'latency',
          animatePath: true,
          showProbabilities: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Frame Drop Debug',
        values: {
          scenario: 'rendering',
          animatePath: true,
          showProbabilities: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Auth Policy Audit',
        values: {
          scenario: 'security',
          animatePath: false,
          showProbabilities: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'scenario',
        label: 'Diagnostic Scenario',
        type: 'select',
        options: [
          { label: 'Latency Triage', value: 'latency' },
          { label: 'Frame Drop Debug', value: 'rendering' },
          { label: 'Auth Policy Check', value: 'security' },
        ],
      },
      { key: 'animatePath', label: 'Animate Active Path', type: 'boolean' },
      { key: 'showProbabilities', label: 'Branch Probabilities', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'scenario',
        type: "'latency' | 'rendering' | 'security'",
        defaultValue: "'latency'",
        description: 'Selects the active diagnostic triage decision tree dataset.',
      },
      {
        name: 'animatePath',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Animates dashed traversal flow along illuminated ancestor edges.',
      },
      {
        name: 'showProbabilities',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays historical branch likelihood percentages on Yes/No pills.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for the illuminated diagnostic branch and score bar.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset traversal back to the root question.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: DecisionTreeExplorerSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <DecisionTreeExplorer
          scenario={(props.scenario as DiagnosticScenario) ?? 'latency'}
          animatePath={Boolean(props.animatePath ?? true)}
          showProbabilities={Boolean(props.showProbabilities ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Choose YES/NO branches to trace root cause · Click breadcrumbs to jump back
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<DecisionTreeExplorer\n  scenario="${escapeAttr(String(props.scenario ?? 'latency'))}"\n  animatePath={${Boolean(props.animatePath ?? true)}}\n  showProbabilities={${Boolean(props.showProbabilities ?? true)}}\n  accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n/>`,
  },
];
