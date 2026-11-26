import type { ComponentEntry } from '../types/studio';

import { AgentSwarmBoard } from '../components/kit/ai/AgentSwarmBoard';
import {
  ToolApprovalCard,
  type ToolRiskTier,
} from '../components/kit/ai/ToolApprovalCard';
import { AgentPlanChecklist } from '../components/kit/ai/AgentPlanChecklist';
import {
  McpServerInspector,
  type McpTransport,
} from '../components/kit/ai/McpServerInspector';
import { AgentDiffPatchCard } from '../components/kit/ai/AgentDiffPatchCard';
import { TerminalAgentStream } from '../components/kit/ai/TerminalAgentStream';
import {
  ArtifactSplitPreview,
  type ArtifactRevisionId,
  type ArtifactViewMode,
} from '../components/kit/ai/ArtifactSplitPreview';
import { AgentMemoryGraph } from '../components/kit/ai/AgentMemoryGraph';

import AgentSwarmBoardSource from '../components/kit/ai/AgentSwarmBoard.tsx?raw';
import ToolApprovalCardSource from '../components/kit/ai/ToolApprovalCard.tsx?raw';
import AgentPlanChecklistSource from '../components/kit/ai/AgentPlanChecklist.tsx?raw';
import McpServerInspectorSource from '../components/kit/ai/McpServerInspector.tsx?raw';
import AgentDiffPatchCardSource from '../components/kit/ai/AgentDiffPatchCard.tsx?raw';
import TerminalAgentStreamSource from '../components/kit/ai/TerminalAgentStream.tsx?raw';
import ArtifactSplitPreviewSource from '../components/kit/ai/ArtifactSplitPreview.tsx?raw';
import AgentMemoryGraphSource from '../components/kit/ai/AgentMemoryGraph.tsx?raw';

export const WAVE8_AI_AGENTS_CATALOG: ComponentEntry[] = [
  {
    id: 'agent-swarm-board',
    name: 'AgentSwarmBoard',
    category: 'ai',
    family: 'Agentic Flows',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive SVG coordinator and 4 parallel workers (Planner, Coder, Verifier, Reviewer) swarm topology with animated edge message pulses, status pills, worker inspection drawer, and Broadcast Task control.',
    tags: ['swarm', 'multi-agent', 'coordinator', 'topology', 'svg'],
    supportsReplay: true,
    defaults: {
      pulseSpeed: 1.0,
      autoCycle: true,
      showEdgeLabels: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Active Sprint',
        values: {
          pulseSpeed: 1.0,
          autoCycle: true,
          showEdgeLabels: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Rapid Telemetry',
        values: {
          pulseSpeed: 2.0,
          autoCycle: true,
          showEdgeLabels: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Clean Topology',
        values: {
          pulseSpeed: 0.75,
          autoCycle: false,
          showEdgeLabels: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'pulseSpeed',
        label: 'Pulse Speed',
        type: 'range',
        min: 0.5,
        max: 2.5,
        step: 0.25,
        unit: 'x',
      },
      { key: 'autoCycle', label: 'Auto Cycle Stages', type: 'boolean' },
      { key: 'showEdgeLabels', label: 'Show Edge Labels', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'pulseSpeed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Velocity multiplier for animated message packets along topology edges.',
      },
      {
        name: 'autoCycle',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Automatically advances worker status stages across simulated sprint rounds.',
      },
      {
        name: 'showEdgeLabels',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders protocol handoff badges (brief, spec, patch, check) on graph arcs.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight tint for coordinator pulses and selected node borders.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset worker states and trigger a fresh broadcast wave.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer swarm board container.',
      },
    ],
    sourceCode: AgentSwarmBoardSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <AgentSwarmBoard
          pulseSpeed={Number(props.pulseSpeed ?? 1.0)}
          autoCycle={Boolean(props.autoCycle ?? true)}
          showEdgeLabels={Boolean(props.showEdgeLabels ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click Coordinator or any Worker node to inspect · Click Broadcast Task to dispatch @all pulses
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<AgentSwarmBoard\n  pulseSpeed={${Number(props.pulseSpeed ?? 1.0)}}\n  autoCycle={${Boolean(props.autoCycle ?? true)}}\n  showEdgeLabels={${Boolean(props.showEdgeLabels ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'tool-approval-card',
    name: 'ToolApprovalCard',
    category: 'ai',
    family: 'Human-in-the-Loop',
    engine: 'physics',
    isNew: true,
    summary:
      'Human-in-the-loop tool execution gate covering bash, write_file, and mcp_call with risk tier badges (LOW/MEDIUM/HIGH), command preview, expandable JSON payload drawer, and Allow Once / Allow Session / Deny audit logging.',
    tags: ['hitl', 'approval', 'safety', 'tool-gate', 'audit'],
    supportsReplay: true,
    defaults: {
      riskTier: 'high',
      showPayloadByDefault: false,
      compactLog: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'High-Risk Shell Gate',
        values: {
          riskTier: 'high',
          showPayloadByDefault: false,
          compactLog: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Patch Inspection',
        values: {
          riskTier: 'medium',
          showPayloadByDefault: true,
          compactLog: false,
          accentColor: '#F59E0B',
        },
      },
      {
        label: 'Read-Only MCP Call',
        values: {
          riskTier: 'low',
          showPayloadByDefault: true,
          compactLog: true,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'riskTier',
        label: 'Initial Risk Gate',
        type: 'select',
        options: [
          { label: 'High (bash)', value: 'high' },
          { label: 'Medium (write_file)', value: 'medium' },
          { label: 'Low (mcp_call)', value: 'low' },
        ],
      },
      { key: 'showPayloadByDefault', label: 'Expand JSON Payload', type: 'boolean' },
      { key: 'compactLog', label: 'Compact Audit Log', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'riskTier',
        type: "'low' | 'medium' | 'high'",
        defaultValue: "'high'",
        description: 'Prioritizes the matching risk-tier gate first in the pending approval queue.',
      },
      {
        name: 'showPayloadByDefault',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Opens the structured JSON tool arguments drawer on initial render.',
      },
      {
        name: 'compactLog',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Caps visible decision audit log entries to a compact two-row summary.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary tint for tool category icon and Allow Session control.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset all pending tool gates and clear the audit log.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the gate card.',
      },
    ],
    sourceCode: ToolApprovalCardSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ToolApprovalCard
          riskTier={(props.riskTier as ToolRiskTier) ?? 'high'}
          showPayloadByDefault={Boolean(props.showPayloadByDefault ?? false)}
          compactLog={Boolean(props.compactLog ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Expand JSON payload or click Allow Once / Allow Session / Deny to append to the audit log
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ToolApprovalCard\n  riskTier="${String(props.riskTier ?? 'high')}"\n  showPayloadByDefault={${Boolean(props.showPayloadByDefault ?? false)}}\n  compactLog={${Boolean(props.compactLog ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'agent-plan-checklist',
    name: 'AgentPlanChecklist',
    category: 'ai',
    family: 'Agentic Flows',
    engine: 'physics',
    isNew: true,
    summary:
      'Executable multi-step agent plan checklist across pending, in_progress, done, failed, and skipped states with expandable sub-step rationale, tabular elapsed timers, Execute Plan / Pause / Retry Step controls, and animated progress bar.',
    tags: ['plan', 'checklist', 'steps', 'retry', 'agent'],
    supportsReplay: true,
    defaults: {
      stepDurationMs: 1000,
      autoExecute: true,
      simulateFailure: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Verified Rollout (Retry Demo)',
        values: {
          stepDurationMs: 1000,
          autoExecute: true,
          simulateFailure: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Fast Clean Pass',
        values: {
          stepDurationMs: 400,
          autoExecute: true,
          simulateFailure: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Slow Audit Gate',
        values: {
          stepDurationMs: 1400,
          autoExecute: true,
          simulateFailure: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'stepDurationMs',
        label: 'Step Duration',
        type: 'range',
        min: 400,
        max: 2000,
        step: 200,
        unit: 'ms',
      },
      { key: 'autoExecute', label: 'Auto Execute', type: 'boolean' },
      { key: 'simulateFailure', label: 'Simulate Step 3 Failure', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'stepDurationMs',
        type: 'number',
        defaultValue: '1000',
        description: 'Execution duration per step in milliseconds.',
      },
      {
        name: 'autoExecute',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Starts executing the plan automatically on mount and replay.',
      },
      {
        name: 'simulateFailure',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Triggers a deterministic test failure on Step 3 on first pass so Retry Step can be tested.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight tint for active step spinner and progress bar.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset all steps and replay execution.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the checklist container.',
      },
    ],
    sourceCode: AgentPlanChecklistSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <AgentPlanChecklist
          stepDurationMs={Number(props.stepDurationMs ?? 1000)}
          autoExecute={Boolean(props.autoExecute ?? true)}
          simulateFailure={Boolean(props.simulateFailure ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click any step row to inspect rationale · Use Pause / Execute Plan / Retry Step / Skip
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<AgentPlanChecklist\n  stepDurationMs={${Number(props.stepDurationMs ?? 1000)}}\n  autoExecute={${Boolean(props.autoExecute ?? true)}}\n  simulateFailure={${Boolean(props.simulateFailure ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'mcp-server-inspector',
    name: 'McpServerInspector',
    category: 'ai',
    family: 'Tools & MCP',
    engine: 'svg',
    isNew: true,
    summary:
      'MCP server and tool schema inspector with stdio, SSE, and HTTP transport badges, live SVG latency waveform & heartbeat dot, searchable tool list, JSON parameter viewer, and interactive Test Tool Call runner.',
    tags: ['mcp', 'schema', 'stdio', 'sse', 'inspector'],
    supportsReplay: false,
    defaults: {
      activeTransport: 'stdio',
      showRawSchema: true,
      animatePulse: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Workspace Stdio',
        values: {
          activeTransport: 'stdio',
          showRawSchema: true,
          animatePulse: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Telemetry SSE Stream',
        values: {
          activeTransport: 'sse',
          showRawSchema: false,
          animatePulse: true,
          accentColor: '#38BDF8',
        },
      },
      {
        label: 'Repo Ops HTTP RPC',
        values: {
          activeTransport: 'http',
          showRawSchema: true,
          animatePulse: true,
          accentColor: '#A78BFA',
        },
      },
    ],
    controls: [
      {
        key: 'activeTransport',
        label: 'Transport Server',
        type: 'select',
        options: [
          { label: 'stdio (workspace-fs)', value: 'stdio' },
          { label: 'SSE (telemetry-stream)', value: 'sse' },
          { label: 'HTTP (repo-ops-rpc)', value: 'http' },
        ],
      },
      { key: 'showRawSchema', label: 'Raw JSON Schema', type: 'boolean' },
      { key: 'animatePulse', label: 'Animate SVG Link', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'activeTransport',
        type: "'stdio' | 'sse' | 'http'",
        defaultValue: "'stdio'",
        description: 'Selects which MCP transport server is inspected on mount.',
      },
      {
        name: 'showRawSchema',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Toggles between the typed parameter list and raw JSON Schema viewer.',
      },
      {
        name: 'animatePulse',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Enables live SVG heartbeat ping sparkline and call-packet traversal.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight tint for active controls and Test Tool Call action.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the inspector card.',
      },
    ],
    sourceCode: McpServerInspectorSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <McpServerInspector
          activeTransport={(props.activeTransport as McpTransport) ?? 'stdio'}
          showRawSchema={Boolean(props.showRawSchema ?? true)}
          animatePulse={Boolean(props.animatePulse ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Switch STDIO / SSE / HTTP tabs · Search tools and click Test Tool Call to run deterministic RPC
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<McpServerInspector\n  activeTransport="${String(props.activeTransport ?? 'stdio')}"\n  showRawSchema={${Boolean(props.showRawSchema ?? true)}}\n  animatePulse={${Boolean(props.animatePulse ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'agent-diff-patch-card',
    name: 'AgentDiffPatchCard',
    category: 'ai',
    family: 'Coding Agents',
    engine: 'physics',
    isNew: true,
    summary:
      'Inline AI code-edit proposal card with hunk-by-hunk Accept / Reject toggles, accepted lines telemetry meter, expandable context rows, and Apply All / Revert batch actions.',
    tags: ['diff', 'patch', 'code-edit', 'hunk', 'coding-agent'],
    supportsReplay: true,
    defaults: {
      showContext: false,
      showLineNumbers: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Compact Hunk Review',
        values: {
          showContext: false,
          showLineNumbers: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Expanded File Context',
        values: {
          showContext: true,
          showLineNumbers: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Minimal Diff View',
        values: {
          showContext: false,
          showLineNumbers: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      { key: 'showContext', label: 'Expand All Context', type: 'boolean' },
      { key: 'showLineNumbers', label: 'Line Numbers', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'showContext',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Expands collapsed unchanged context lines above every hunk.',
      },
      {
        name: 'showLineNumbers',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders old/new line number gutters along diff rows.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight tint for the patch badge and author telemetry.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset hunk decisions back to initial state.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the diff patch card.',
      },
    ],
    sourceCode: AgentDiffPatchCardSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <AgentDiffPatchCard
          showContext={Boolean(props.showContext ?? false)}
          showLineNumbers={Boolean(props.showLineNumbers ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Toggle Accept / Reject per hunk · Click collapsed lines to expand context or Apply All
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<AgentDiffPatchCard\n  showContext={${Boolean(props.showContext ?? false)}}\n  showLineNumbers={${Boolean(props.showLineNumbers ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'terminal-agent-stream',
    name: 'TerminalAgentStream',
    category: 'ai',
    family: 'Coding Agents',
    engine: 'canvas',
    isNew: true,
    summary:
      'Autonomous CLI agent command execution stream featuring a live Canvas 2D I/O signal meter strip, crisp monospace stdout/stderr lines, EXIT 0 / EXIT 1 pills, Interrupt / Re-run controls, and step latency telemetry.',
    tags: ['terminal', 'cli', 'stdout', 'canvas', 'stream'],
    supportsReplay: true,
    defaults: {
      streamSpeed: 1.0,
      autoStart: true,
      showSignalStrip: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Auto-Heal Test Loop',
        values: {
          streamSpeed: 1.0,
          autoStart: true,
          showSignalStrip: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Turbo CI Stream',
        values: {
          streamSpeed: 2.0,
          autoStart: true,
          showSignalStrip: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Quiet Log Only',
        values: {
          streamSpeed: 0.75,
          autoStart: true,
          showSignalStrip: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'streamSpeed',
        label: 'Stream Speed',
        type: 'range',
        min: 0.5,
        max: 2.5,
        step: 0.25,
        unit: 'x',
      },
      { key: 'autoStart', label: 'Auto Stream', type: 'boolean' },
      { key: 'showSignalStrip', label: 'Canvas Signal Meter', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'streamSpeed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Playback speed multiplier for simulated stdout/stderr line cadence.',
      },
      {
        name: 'autoStart',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Begins streaming CLI execution steps automatically on mount.',
      },
      {
        name: 'showSignalStrip',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays the live Canvas 2D process I/O signal meter above the output stream.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary color for Canvas 2D activity bars and active stream indicator.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to clear and replay the command execution stream.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the terminal stream card.',
      },
    ],
    sourceCode: TerminalAgentStreamSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <TerminalAgentStream
          streamSpeed={Number(props.streamSpeed ?? 1.0)}
          autoStart={Boolean(props.autoStart ?? true)}
          showSignalStrip={Boolean(props.showSignalStrip ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Watch auto-retry transition from EXIT 1 to EXIT 0 · Use Interrupt or Re-run anytime
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<TerminalAgentStream\n  streamSpeed={${Number(props.streamSpeed ?? 1.0)}}\n  autoStart={${Boolean(props.autoStart ?? true)}}\n  showSignalStrip={${Boolean(props.showSignalStrip ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'artifact-split-preview',
    name: 'ArtifactSplitPreview',
    category: 'ai',
    family: 'Agent Surfaces',
    engine: 'physics',
    isNew: true,
    summary:
      'Dual-mode AI Artifact panel switching cleanly between Rendered Preview, Source, and Diff across revision tabs (v1, v2, v3) with an interactive inline feedback pin note and Copy button.',
    tags: ['artifact', 'preview', 'revisions', 'diff', 'feedback-pin'],
    supportsReplay: false,
    defaults: {
      defaultView: 'preview',
      defaultRevision: 'v3',
      showFeedbackPin: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Interactive Preview (v3)',
        values: {
          defaultView: 'preview',
          defaultRevision: 'v3',
          showFeedbackPin: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Revision Diff Review',
        values: {
          defaultView: 'diff',
          defaultRevision: 'v3',
          showFeedbackPin: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Source Code View (v2)',
        values: {
          defaultView: 'source',
          defaultRevision: 'v2',
          showFeedbackPin: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'defaultView',
        label: 'View Mode',
        type: 'select',
        options: [
          { label: 'Preview', value: 'preview' },
          { label: 'Source', value: 'source' },
          { label: 'Diff', value: 'diff' },
        ],
      },
      {
        key: 'defaultRevision',
        label: 'Revision',
        type: 'select',
        options: [
          { label: 'v1 Draft', value: 'v1' },
          { label: 'v2 Segments', value: 'v2' },
          { label: 'v3 Guardrails', value: 'v3' },
        ],
      },
      { key: 'showFeedbackPin', label: 'Show Feedback Pin', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'defaultView',
        type: "'preview' | 'source' | 'diff'",
        defaultValue: "'preview'",
        description: 'Initial artifact panel mode (Preview, Source, or Diff).',
      },
      {
        name: 'defaultRevision',
        type: "'v1' | 'v2' | 'v3'",
        defaultValue: "'v3'",
        description: 'Initial revision selected in the artifact timeline.',
      },
      {
        name: 'showFeedbackPin',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays the interactive inline review pin badge and editable note card.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight tint for active mode icons and rendered artifact gauge.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the artifact preview container.',
      },
    ],
    sourceCode: ArtifactSplitPreviewSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ArtifactSplitPreview
          defaultView={(props.defaultView as ArtifactViewMode) ?? 'preview'}
          defaultRevision={(props.defaultRevision as ArtifactRevisionId) ?? 'v3'}
          showFeedbackPin={Boolean(props.showFeedbackPin ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Switch Preview / Source / Diff across v1-v3 · Edit or resolve the inline feedback pin note
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ArtifactSplitPreview\n  defaultView="${String(props.defaultView ?? 'preview')}"\n  defaultRevision="${String(props.defaultRevision ?? 'v3')}"\n  showFeedbackPin={${Boolean(props.showFeedbackPin ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'agent-memory-graph',
    name: 'AgentMemoryGraph',
    category: 'ai',
    family: 'Memory & RAG',
    engine: 'canvas',
    isNew: true,
    summary:
      'Interactive episodic and semantic memory graph on Canvas 2D spanning Facts, Decisions, Tools, and Preferences: click or drag any node to inspect TTL decay, recall confidence, and linked neighbors, with Recall Query and Prune Stale actions.',
    tags: ['memory', 'rag', 'graph', 'canvas', 'ttl'],
    supportsReplay: true,
    defaults: {
      decayRate: 1.0,
      minConfidence: 0.4,
      showLinks: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Memory Graph',
        values: {
          decayRate: 1.0,
          minConfidence: 0.4,
          showLinks: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Aggressive Prune Threshold',
        values: {
          decayRate: 1.75,
          minConfidence: 0.6,
          showLinks: true,
          accentColor: '#F59E0B',
        },
      },
      {
        label: 'Long-Term Retention',
        values: {
          decayRate: 0.5,
          minConfidence: 0.3,
          showLinks: false,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'decayRate',
        label: 'TTL Decay Rate',
        type: 'range',
        min: 0.25,
        max: 2.0,
        step: 0.25,
        unit: 'x',
      },
      {
        key: 'minConfidence',
        label: 'Stale Threshold',
        type: 'range',
        min: 0.2,
        max: 0.8,
        step: 0.1,
      },
      { key: 'showLinks', label: 'Show Neighbor Edges', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'decayRate',
        type: 'number',
        defaultValue: '1.0',
        description: 'Multiplier controlling continuous TTL and recall confidence decay.',
      },
      {
        name: 'minConfidence',
        type: 'number',
        defaultValue: '0.4',
        description: 'Confidence threshold below which memories are flagged stale for pruning.',
      },
      {
        name: 'showLinks',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Draws semantic relationship edges between linked memory nodes.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight tint for Recall Query wave and confidence badge.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restore pruned memories and reset TTL timers.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the memory graph container.',
      },
    ],
    sourceCode: AgentMemoryGraphSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <AgentMemoryGraph
          decayRate={Number(props.decayRate ?? 1.0)}
          minConfidence={Number(props.minConfidence ?? 0.4)}
          showLinks={Boolean(props.showLinks ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click or drag nodes on Canvas · Trigger Recall Query to boost matches or Prune Stale
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<AgentMemoryGraph\n  decayRate={${Number(props.decayRate ?? 1.0)}}\n  minConfidence={${Number(props.minConfidence ?? 0.4)}}\n  showLinks={${Boolean(props.showLinks ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
