import type { ComponentEntry } from '../types/studio';

import { AgentReasoningTrace } from '../components/kit/ai/AgentReasoningTrace';
import { PromptComposer } from '../components/kit/ai/PromptComposer';
import { StreamingMarkdown } from '../components/kit/ai/StreamingMarkdown';
import {
  VoiceWaveformOrb,
  type VoiceOrbState,
} from '../components/kit/ai/VoiceWaveformOrb';
import { ToolCallTimeline } from '../components/kit/ai/ToolCallTimeline';
import { ModelCompareMatrix } from '../components/kit/ai/ModelCompareMatrix';
import { ContextWindowMeter } from '../components/kit/ai/ContextWindowMeter';
import { CitationSpotlight } from '../components/kit/ai/CitationSpotlight';

import AgentReasoningTraceSource from '../components/kit/ai/AgentReasoningTrace.tsx?raw';
import PromptComposerSource from '../components/kit/ai/PromptComposer.tsx?raw';
import StreamingMarkdownSource from '../components/kit/ai/StreamingMarkdown.tsx?raw';
import VoiceWaveformOrbSource from '../components/kit/ai/VoiceWaveformOrb.tsx?raw';
import ToolCallTimelineSource from '../components/kit/ai/ToolCallTimeline.tsx?raw';
import ModelCompareMatrixSource from '../components/kit/ai/ModelCompareMatrix.tsx?raw';
import ContextWindowMeterSource from '../components/kit/ai/ContextWindowMeter.tsx?raw';
import CitationSpotlightSource from '../components/kit/ai/CitationSpotlight.tsx?raw';

export const WAVE5_AI_CATALOG: ComponentEntry[] = [
  {
    id: 'agent-reasoning-trace',
    name: 'AgentReasoningTrace',
    category: 'ai',
    family: 'Agentic Flows',
    engine: 'physics',
    isNew: true,
    summary:
      'Expandable Chain-of-Thought and tool-call execution trace streaming agent reasoning steps with tabular elapsed latency, cumulative token telemetry, collapsible notes, and Play/Pause controls.',
    tags: ['agent', 'reasoning', 'chain-of-thought', 'trace', 'tokens'],
    supportsReplay: true,
    defaults: {
      stepDelayMs: 700,
      autoPlay: true,
      showTokens: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Trace',
        values: {
          stepDelayMs: 700,
          autoPlay: true,
          showTokens: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Rapid Execution',
        values: {
          stepDelayMs: 300,
          autoPlay: true,
          showTokens: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Deep Inspection',
        values: {
          stepDelayMs: 1200,
          autoPlay: true,
          showTokens: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'stepDelayMs',
        label: 'Step Interval',
        type: 'range',
        min: 300,
        max: 1500,
        step: 100,
        unit: 'ms',
      },
      { key: 'autoPlay', label: 'Auto Play', type: 'boolean' },
      { key: 'showTokens', label: 'Show Token Counts', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'steps',
        type: 'ReasoningStep[]',
        defaultValue: 'DEFAULT_REASONING_STEPS',
        description: 'Ordered sequence of reasoning, tool invocation, verification, and synthesis steps.',
      },
      {
        name: 'stepDelayMs',
        type: 'number',
        defaultValue: '700',
        description: 'Base interval in milliseconds before completing each active trace step.',
      },
      {
        name: 'autoPlay',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Automatically begins streaming the reasoning timeline on mount and replay.',
      },
      {
        name: 'showTokens',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays cumulative token telemetry in the header and per-step token chips.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for active reasoning indicators and step progress.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset and replay the execution trace from step 0.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer trace container.',
      },
    ],
    sourceCode: AgentReasoningTraceSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <AgentReasoningTrace
          stepDelayMs={Number(props.stepDelayMs ?? 700)}
          autoPlay={Boolean(props.autoPlay ?? true)}
          showTokens={Boolean(props.showTokens ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click any step row to expand reasoning notes · Use Play/Pause or Replay
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<AgentReasoningTrace\n  stepDelayMs={${Number(props.stepDelayMs ?? 700)}}\n  autoPlay={${Boolean(props.autoPlay ?? true)}}\n  showTokens={${Boolean(props.showTokens ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'prompt-composer',
    name: 'PromptComposer',
    category: 'ai',
    family: 'Chat & Input',
    engine: 'physics',
    isNew: true,
    summary:
      'Multi-modal AI prompt composer featuring /command and @context quick-insert popovers, model selector pill, live token budget gauge, removable attachment chips, and simulated reply stream.',
    tags: ['prompt', 'composer', 'chat', 'slash-command', 'tokens'],
    supportsReplay: false,
    defaults: {
      maxTokens: 4096,
      showAttachments: true,
      showSlashMenu: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Standard Workspace',
        values: {
          maxTokens: 4096,
          showAttachments: true,
          showSlashMenu: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Compact Chat',
        values: {
          maxTokens: 2048,
          showAttachments: false,
          showSlashMenu: false,
          accentColor: '#ECEEF2',
        },
      },
      {
        label: 'Extended Context',
        values: {
          maxTokens: 8192,
          showAttachments: true,
          showSlashMenu: true,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'maxTokens',
        label: 'Max Token Budget',
        type: 'range',
        min: 1024,
        max: 8192,
        step: 1024,
        unit: 'tok',
      },
      { key: 'showAttachments', label: 'Show Attachments', type: 'boolean' },
      { key: 'showSlashMenu', label: 'Enable Slash Menu', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'maxTokens',
        type: 'number',
        defaultValue: '4096',
        description: 'Maximum prompt token capacity used to compute live budget utilization.',
      },
      {
        name: 'showAttachments',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays removable multimodal file chips and the Attach File trigger.',
      },
      {
        name: 'showSlashMenu',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Enables the /command trigger button and slash quick-insert popover.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active model dot, command badges, and Run button.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer composer wrapper.',
      },
    ],
    sourceCode: PromptComposerSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <PromptComposer
          maxTokens={Number(props.maxTokens ?? 4096)}
          showAttachments={Boolean(props.showAttachments ?? true)}
          showSlashMenu={Boolean(props.showSlashMenu ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Type / or @ (or use toolbar buttons) to insert commands · Press Run or Cmd+Enter
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<PromptComposer\n  maxTokens={${Number(props.maxTokens ?? 4096)}}\n  showAttachments={${Boolean(props.showAttachments ?? true)}}\n  showSlashMenu={${Boolean(props.showSlashMenu ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'streaming-markdown',
    name: 'StreamingMarkdown',
    category: 'ai',
    family: 'Chat & Input',
    engine: 'physics',
    isNew: true,
    summary:
      'Token-by-token streaming markdown renderer parsing headings, bold text, inline code, bullet/numbered lists, blockquotes, and syntax-styled code blocks with Copy button and speed controls.',
    tags: ['markdown', 'streaming', 'tokens', 'code-block', 'chat'],
    supportsReplay: true,
    defaults: {
      tokensPerSec: 55,
      autoPlay: true,
      showStats: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Natural Stream',
        values: {
          tokensPerSec: 55,
          autoPlay: true,
          showStats: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Speculative Turbo',
        values: {
          tokensPerSec: 110,
          autoPlay: true,
          showStats: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Measured Read',
        values: {
          tokensPerSec: 25,
          autoPlay: true,
          showStats: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'tokensPerSec',
        label: 'Stream Speed',
        type: 'range',
        min: 15,
        max: 120,
        step: 5,
        unit: 'tok/s',
      },
      { key: 'autoPlay', label: 'Auto Play', type: 'boolean' },
      { key: 'showStats', label: 'Show Telemetry Footer', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'content',
        type: 'string',
        defaultValue: 'undefined',
        description: 'Optional custom markdown string overriding the built-in sample documents.',
      },
      {
        name: 'tokensPerSec',
        type: 'number',
        defaultValue: '55',
        description: 'Target streaming throughput in tokens per second.',
      },
      {
        name: 'autoPlay',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Automatically starts streaming tokens on mount and replay.',
      },
      {
        name: 'showStats',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays live token count, speed readout, and completion bar in the footer.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for inline code tags, list markers, syntax keywords, and caret.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restart streaming from token zero.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the markdown container.',
      },
    ],
    sourceCode: StreamingMarkdownSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <StreamingMarkdown
          tokensPerSec={Number(props.tokensPerSec ?? 55)}
          autoPlay={Boolean(props.autoPlay ?? true)}
          showStats={Boolean(props.showStats ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Adjust streaming rate inline · Switch sample docs or copy fenced code blocks
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<StreamingMarkdown\n  tokensPerSec={${Number(props.tokensPerSec ?? 55)}}\n  autoPlay={${Boolean(props.autoPlay ?? true)}}\n  showStats={${Boolean(props.showStats ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'voice-waveform-orb',
    name: 'VoiceWaveformOrb',
    category: 'ai',
    family: 'Voice & Multimodal',
    engine: 'canvas',
    isNew: true,
    summary:
      'High-DPI Canvas 2D acoustic voice-assistant visualizer smoothly interpolating across idle, listening, thinking, and speaking modes with multi-harmonic luminous rings and radial dB ticks.',
    tags: ['voice', 'orb', 'canvas', 'waveform', 'multimodal'],
    supportsReplay: false,
    defaults: {
      state: 'listening',
      sensitivity: 1.0,
      ringCount: 4,
      accentColor: '#3B82F6',
      backgroundColor: '#0A0B0E',
    },
    presets: [
      {
        label: 'Active Listening',
        values: {
          state: 'listening',
          sensitivity: 1.0,
          ringCount: 4,
          accentColor: '#3B82F6',
          backgroundColor: '#0A0B0E',
        },
      },
      {
        label: 'Vocal Synthesis',
        values: {
          state: 'speaking',
          sensitivity: 1.6,
          ringCount: 6,
          accentColor: '#22C55E',
          backgroundColor: '#0A0B0E',
        },
      },
      {
        label: 'Cognitive Orbit',
        values: {
          state: 'thinking',
          sensitivity: 0.8,
          ringCount: 5,
          accentColor: '#60A5FA',
          backgroundColor: '#0A0B0E',
        },
      },
    ],
    controls: [
      {
        key: 'state',
        label: 'Assistant State',
        type: 'select',
        options: [
          { label: 'Idle', value: 'idle' },
          { label: 'Listening', value: 'listening' },
          { label: 'Thinking', value: 'thinking' },
          { label: 'Speaking', value: 'speaking' },
        ],
      },
      {
        key: 'sensitivity',
        label: 'Harmonic Sensitivity',
        type: 'range',
        min: 0.4,
        max: 2.0,
        step: 0.2,
      },
      {
        key: 'ringCount',
        label: 'Harmonic Rings',
        type: 'range',
        min: 2,
        max: 7,
        step: 1,
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
      { key: 'backgroundColor', label: 'Canvas Background', type: 'color' },
    ],
    propDocs: [
      {
        name: 'state',
        type: "'idle' | 'listening' | 'thinking' | 'speaking'",
        defaultValue: "'listening'",
        description: 'Target acoustic engine state governing ring frequency, amplitude, and orbital arcs.',
      },
      {
        name: 'sensitivity',
        type: 'number',
        defaultValue: '1.0',
        description: 'Amplitude multiplier applied to multi-harmonic radial wave displacement.',
      },
      {
        name: 'ringCount',
        type: 'number',
        defaultValue: '4',
        description: 'Number of concentric luminous harmonic waveform rings rendered on canvas.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary luminous tint for rings, core glow halo, and active pill border.',
      },
      {
        name: 'backgroundColor',
        type: 'string',
        defaultValue: "'#0A0B0E'",
        description: 'Opaque background fill color for the Canvas 2D stage.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer orb wrapper.',
      },
    ],
    sourceCode: VoiceWaveformOrbSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <VoiceWaveformOrb
          state={(props.state as VoiceOrbState) ?? 'listening'}
          sensitivity={Number(props.sensitivity ?? 1.0)}
          ringCount={Number(props.ringCount ?? 4)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          backgroundColor={String(props.backgroundColor ?? '#0A0B0E')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Switch Idle, Listening, Thinking, or Speaking pills · Click canvas to pulse orb
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<VoiceWaveformOrb\n  state="${String(props.state ?? 'listening')}"\n  sensitivity={${Number(props.sensitivity ?? 1.0)}}\n  ringCount={${Number(props.ringCount ?? 4)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  backgroundColor="${String(props.backgroundColor ?? '#0A0B0E')}"\n/>`,
  },

  {
    id: 'tool-call-timeline',
    name: 'ToolCallTimeline',
    category: 'ai',
    family: 'Agentic Flows',
    engine: 'svg',
    isNew: true,
    summary:
      'Parallel and sequential MCP agent tool invocation waterfall displaying animated SVG Gantt duration bars, semantic status badges, lane filters, and clickable JSON input/output inspection drawer.',
    tags: ['mcp', 'tools', 'waterfall', 'gantt', 'svg'],
    supportsReplay: true,
    defaults: {
      showPayload: true,
      animateBars: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Full Waterfall',
        values: {
          showPayload: true,
          animateBars: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Compact Timeline',
        values: {
          showPayload: false,
          animateBars: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Static Audit',
        values: {
          showPayload: true,
          animateBars: false,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'showPayload', label: 'Show JSON Drawer', type: 'boolean' },
      { key: 'animateBars', label: 'Animate Gantt Bars', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'calls',
        type: 'ToolCallItem[]',
        defaultValue: 'DEFAULT_TOOL_CALLS',
        description: 'Ordered MCP/agent tool invocation spans with timing offsets and JSON payloads.',
      },
      {
        name: 'showPayload',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders the clickable Input/Output JSON payload inspector beneath the chart.',
      },
      {
        name: 'animateBars',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Sweeps an animated playhead across spans on mount and replay.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for cached spans, playhead sweep, and active toolbar controls.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to replay the waterfall playhead sweep.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer waterfall panel.',
      },
    ],
    sourceCode: ToolCallTimelineSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ToolCallTimeline
          showPayload={Boolean(props.showPayload ?? true)}
          animateBars={Boolean(props.animateBars ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Select any SVG span bar to toggle Input/Output JSON · Filter All, Parallel, or Retry
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ToolCallTimeline\n  showPayload={${Boolean(props.showPayload ?? true)}}\n  animateBars={${Boolean(props.animateBars ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'model-compare-matrix',
    name: 'ModelCompareMatrix',
    category: 'ai',
    family: 'Evaluation',
    engine: 'physics',
    isNew: true,
    summary:
      'Side-by-side LLM benchmark arena streaming concurrent completions with live TTFT and tokens-per-second telemetry bars, switchable prompt scenarios, and interactive Vote A / Tie / Vote B tally.',
    tags: ['eval', 'benchmark', 'llm', 'compare', 'telemetry'],
    supportsReplay: true,
    defaults: {
      streamSpeed: 1.0,
      showMetrics: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Standard Arena',
        values: {
          streamSpeed: 1.0,
          showMetrics: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Turbo Benchmark',
        values: {
          streamSpeed: 2.0,
          showMetrics: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Clean Side-by-Side',
        values: {
          streamSpeed: 1.25,
          showMetrics: false,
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
      { key: 'showMetrics', label: 'Show TTFT & TPS Bars', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'streamSpeed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Playback velocity multiplier for the concurrent side-by-side response race.',
      },
      {
        name: 'showMetrics',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays TTFT latency, tokens/sec readout, and throughput comparison bars.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight tint for active prompt tabs, carets, and baseline bar.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to retrigger the benchmark race for the active prompt.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the arena card.',
      },
    ],
    sourceCode: ModelCompareMatrixSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ModelCompareMatrix
          streamSpeed={Number(props.streamSpeed ?? 1.0)}
          showMetrics={Boolean(props.showMetrics ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Switch evaluation prompts above · Cast Vote A, Tie, or Vote B to update tally
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ModelCompareMatrix\n  streamSpeed={${Number(props.streamSpeed ?? 1.0)}}\n  showMetrics={${Boolean(props.showMetrics ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'context-window-meter',
    name: 'ContextWindowMeter',
    category: 'ai',
    family: 'Evaluation',
    engine: 'svg',
    isNew: true,
    summary:
      'Tactile SVG segmented token budget visualizer breaking down System Prompt, Retrieved Context, History, and Free Capacity with hover segment inspection and Compact Context simulation.',
    tags: ['context', 'tokens', 'budget', 'svg', 'compact'],
    supportsReplay: false,
    defaults: {
      maxTokens: 128000,
      showBreakdown: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: '128K Standard',
        values: {
          maxTokens: 128000,
          showBreakdown: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: '64K Tight Budget',
        values: {
          maxTokens: 64000,
          showBreakdown: true,
          accentColor: '#ECEEF2',
        },
      },
      {
        label: '256K Long Context',
        values: {
          maxTokens: 256000,
          showBreakdown: false,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'maxTokens',
        label: 'Context Capacity',
        type: 'range',
        min: 32000,
        max: 256000,
        step: 32000,
        unit: 'tok',
      },
      { key: 'showBreakdown', label: 'Show Segment Cards', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'maxTokens',
        type: 'number',
        defaultValue: '128000',
        description: 'Total model context window capacity in tokens.',
      },
      {
        name: 'showBreakdown',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays the four interactive allocation breakdown cards beneath the gauge.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary tint for the System Prompt segment and Compact Context action.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the meter container.',
      },
    ],
    sourceCode: ContextWindowMeterSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ContextWindowMeter
          maxTokens={Number(props.maxTokens ?? 128000)}
          showBreakdown={Boolean(props.showBreakdown ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Hover or click segments to inspect · Click + Turn or Compact Context to simulate pruning
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ContextWindowMeter\n  maxTokens={${Number(props.maxTokens ?? 128000)}}\n  showBreakdown={${Boolean(props.showBreakdown ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'citation-spotlight',
    name: 'CitationSpotlight',
    category: 'ai',
    family: 'Chat & Input',
    engine: 'physics',
    isNew: true,
    summary:
      'Grounded AI response panel featuring inline numbered citation badges that bidirectionally cross-highlight claim spans and verified source excerpt cards with confidence telemetry.',
    tags: ['citations', 'rag', 'grounding', 'sources', 'spotlight'],
    supportsReplay: false,
    defaults: {
      showConfidence: true,
      highlightOnHover: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Grounded Spotlight',
        values: {
          showConfidence: true,
          highlightOnHover: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Click-Only Focus',
        values: {
          showConfidence: true,
          highlightOnHover: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Minimal Citations',
        values: {
          showConfidence: false,
          highlightOnHover: true,
          accentColor: '#ECEEF2',
        },
      },
    ],
    controls: [
      { key: 'showConfidence', label: 'Show Confidence Scores', type: 'boolean' },
      { key: 'highlightOnHover', label: 'Highlight on Hover', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'showConfidence',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays numerical grounding confidence percentages on evidence cards.',
      },
      {
        name: 'highlightOnHover',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Enables hover cross-highlighting in addition to click pinning.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active inline citation badges, underlines, and source borders.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the spotlight container.',
      },
    ],
    sourceCode: CitationSpotlightSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <CitationSpotlight
          showConfidence={Boolean(props.showConfidence ?? true)}
          highlightOnHover={Boolean(props.highlightOnHover ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Hover or click [1]-[4] badges or source cards to cross-highlight verified claims
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<CitationSpotlight\n  showConfidence={${Boolean(props.showConfidence ?? true)}}\n  highlightOnHover={${Boolean(props.highlightOnHover ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
