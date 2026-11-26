import type { ComponentEntry } from '../types/studio';

import { ChatBranchNavigator } from '../components/kit/ai/ChatBranchNavigator';
import { MultimodalAttachmentBar } from '../components/kit/ai/MultimodalAttachmentBar';
import {
  PromptTemplateLibrary,
  type PromptDomain,
} from '../components/kit/ai/PromptTemplateLibrary';
import {
  TokenSpeedTelemetry,
  type SpeedTierId,
} from '../components/kit/ai/TokenSpeedTelemetry';
import { RagRetrievalInspector } from '../components/kit/ai/RagRetrievalInspector';
import { AiSuggestionChips } from '../components/kit/ai/AiSuggestionChips';
import { StructuredOutputSchema } from '../components/kit/ai/StructuredOutputSchema';
import {
  VoiceConversationDock,
  type VoiceDockState,
} from '../components/kit/ai/VoiceConversationDock';

import ChatBranchNavigatorSource from '../components/kit/ai/ChatBranchNavigator.tsx?raw';
import MultimodalAttachmentBarSource from '../components/kit/ai/MultimodalAttachmentBar.tsx?raw';
import PromptTemplateLibrarySource from '../components/kit/ai/PromptTemplateLibrary.tsx?raw';
import TokenSpeedTelemetrySource from '../components/kit/ai/TokenSpeedTelemetry.tsx?raw';
import RagRetrievalInspectorSource from '../components/kit/ai/RagRetrievalInspector.tsx?raw';
import AiSuggestionChipsSource from '../components/kit/ai/AiSuggestionChips.tsx?raw';
import StructuredOutputSchemaSource from '../components/kit/ai/StructuredOutputSchema.tsx?raw';
import VoiceConversationDockSource from '../components/kit/ai/VoiceConversationDock.tsx?raw';

export const WAVE8_AI_CHAT_CATALOG: ComponentEntry[] = [
  {
    id: 'chat-branch-navigator',
    name: 'ChatBranchNavigator',
    category: 'ai',
    family: 'Chat & Input',
    engine: 'svg',
    isNew: true,
    summary:
      'Tree-branching LLM conversation viewer with Branch N / M switcher, interactive SVG branch topology minimap, Fork Response sibling creation, and active turn highlighting.',
    tags: ['chat', 'branching', 'tree', 'svg', 'fork'],
    supportsReplay: false,
    defaults: {
      initialBranch: 2,
      showMinimap: true,
      compactMode: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Active Fork (2/3)',
        values: {
          initialBranch: 2,
          showMinimap: true,
          compactMode: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Deep Tree View',
        values: {
          initialBranch: 1,
          showMinimap: true,
          compactMode: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Compact Thread',
        values: {
          initialBranch: 3,
          showMinimap: false,
          compactMode: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'initialBranch',
        label: 'Initial Branch',
        type: 'range',
        min: 1,
        max: 3,
        step: 1,
      },
      { key: 'showMinimap', label: 'Show SVG Minimap', type: 'boolean' },
      { key: 'compactMode', label: 'Compact Cards', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'initialBranch',
        type: 'number',
        defaultValue: '2',
        description: 'Initial 1-based branch selected at the root conversation fork.',
      },
      {
        name: 'showMinimap',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders the interactive SVG branch topology graph above the conversation.',
      },
      {
        name: 'compactMode',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Tightens vertical card padding for denser multi-turn inspection.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active SVG connectors, focused turn rail, and branch nodes.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the navigator container.',
      },
    ],
    sourceCode: ChatBranchNavigatorSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ChatBranchNavigator
          initialBranch={Number(props.initialBranch ?? 2)}
          showMinimap={Boolean(props.showMinimap ?? true)}
          compactMode={Boolean(props.compactMode ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click SVG topology nodes, cycle Branch switcher, or click Fork Response to spawn a sibling
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ChatBranchNavigator\n  initialBranch={${Number(props.initialBranch ?? 2)}}\n  showMinimap={${Boolean(props.showMinimap ?? true)}}\n  compactMode={${Boolean(props.compactMode ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'multimodal-attachment-bar',
    name: 'MultimodalAttachmentBar',
    category: 'ai',
    family: 'Chat & Input',
    engine: 'physics',
    isNew: true,
    summary:
      'Rich multimodal prompt context tray featuring synthetic Code, Image Blueprint, Spec PDF, and Audio Waveform chips with animated token budget meter, inline preview drawer, and + Add Context menu.',
    tags: ['multimodal', 'attachments', 'context', 'tokens', 'preview'],
    supportsReplay: false,
    defaults: {
      maxTokens: 8192,
      showBudgetMeter: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: '8K Multimodal Tray',
        values: {
          maxTokens: 8192,
          showBudgetMeter: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Tight 6K Budget',
        values: {
          maxTokens: 6144,
          showBudgetMeter: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: '16K Extended Context',
        values: {
          maxTokens: 16384,
          showBudgetMeter: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'maxTokens',
        label: 'Token Budget',
        type: 'range',
        min: 4096,
        max: 16384,
        step: 2048,
        unit: 'tok',
      },
      { key: 'showBudgetMeter', label: 'Show Budget Meter', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'maxTokens',
        type: 'number',
        defaultValue: '8192',
        description: 'Prompt context token budget used to compute utilization percentage.',
      },
      {
        name: 'showBudgetMeter',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays the smoothly interpolated token cost progress bar.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for selected context chips and budget fill.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer tray card.',
      },
    ],
    sourceCode: MultimodalAttachmentBarSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <MultimodalAttachmentBar
          maxTokens={Number(props.maxTokens ?? 8192)}
          showBudgetMeter={Boolean(props.showBudgetMeter ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click chips to open inline payload preview · Use + Add Context or X remove pills
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<MultimodalAttachmentBar\n  maxTokens={${Number(props.maxTokens ?? 8192)}}\n  showBudgetMeter={${Boolean(props.showBudgetMeter ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'prompt-template-library',
    name: 'PromptTemplateLibrary',
    category: 'ai',
    family: 'Prompt Engineering',
    engine: 'physics',
    isNew: true,
    summary:
      'Interactive prompt template workbench with editable {{variable}} input slots live-interpolating into compiled prompt output, animated token counter, domain tabs (Code, Review, Extract, Agent), and Copy Compiled button.',
    tags: ['prompt', 'templates', 'variables', 'interpolation', 'tokens'],
    supportsReplay: false,
    defaults: {
      initialDomain: 'code',
      highlightVariables: true,
      showTokenMeter: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Code Refactor',
        values: {
          initialDomain: 'code',
          highlightVariables: true,
          showTokenMeter: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'PR Security Audit',
        values: {
          initialDomain: 'review',
          highlightVariables: true,
          showTokenMeter: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Agent Planner',
        values: {
          initialDomain: 'agent',
          highlightVariables: false,
          showTokenMeter: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'initialDomain',
        label: 'Domain Tab',
        type: 'select',
        options: [
          { label: 'Code', value: 'code' },
          { label: 'Review', value: 'review' },
          { label: 'Extract', value: 'extract' },
          { label: 'Agent', value: 'agent' },
        ],
      },
      { key: 'highlightVariables', label: 'Highlight Slots', type: 'boolean' },
      { key: 'showTokenMeter', label: 'Show Token Meter', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'initialDomain',
        type: "'code' | 'review' | 'extract' | 'agent'",
        defaultValue: "'code'",
        description: 'Selected prompt engineering template category.',
      },
      {
        name: 'highlightVariables',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Highlights interpolated {{variable}} spans inside the compiled preview.',
      },
      {
        name: 'showTokenMeter',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays the live animated compiled token counter and progress bar.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight tint for active domain tab and slot badges.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the workbench container.',
      },
    ],
    sourceCode: PromptTemplateLibrarySource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <PromptTemplateLibrary
          initialDomain={(props.initialDomain as PromptDomain) ?? 'code'}
          highlightVariables={Boolean(props.highlightVariables ?? true)}
          showTokenMeter={Boolean(props.showTokenMeter ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Switch Code / Review / Extract / Agent tabs · Edit variable inputs to watch live interpolation
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<PromptTemplateLibrary\n  initialDomain="${String(props.initialDomain ?? 'code')}"\n  highlightVariables={${Boolean(props.highlightVariables ?? true)}}\n  showTokenMeter={${Boolean(props.showTokenMeter ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'token-speed-telemetry',
    name: 'TokenSpeedTelemetry',
    category: 'ai',
    family: 'Inference Telemetry',
    engine: 'canvas',
    isNew: true,
    summary:
      'Live LLM inference HUD streaming synthetic tokens with TTFT latency, Canvas 2D tok/s rolling sparkline chart, KV-cache hit ratio bar, speculative decode acceptance meter, and speed tier presets.',
    tags: ['inference', 'telemetry', 'sparkline', 'kv-cache', 'speculative'],
    supportsReplay: true,
    defaults: {
      speedTier: 'balanced',
      kvCacheHitPct: 85,
      speculativeAcceptPct: 80,
      autoPlay: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced FP8',
        values: {
          speedTier: 'balanced',
          kvCacheHitPct: 85,
          speculativeAcceptPct: 80,
          autoPlay: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Speculative Turbo',
        values: {
          speedTier: 'speculative',
          kvCacheHitPct: 95,
          speculativeAcceptPct: 90,
          autoPlay: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Eco Baseline',
        values: {
          speedTier: 'eco',
          kvCacheHitPct: 60,
          speculativeAcceptPct: 55,
          autoPlay: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'speedTier',
        label: 'Speed Tier',
        type: 'select',
        options: [
          { label: 'Eco (45 tok/s)', value: 'eco' },
          { label: 'Balanced (95 tok/s)', value: 'balanced' },
          { label: 'Speculative (180 tok/s)', value: 'speculative' },
        ],
      },
      {
        key: 'kvCacheHitPct',
        label: 'KV-Cache Hit',
        type: 'range',
        min: 20,
        max: 95,
        step: 5,
        unit: '%',
      },
      {
        key: 'speculativeAcceptPct',
        label: 'Speculative Accept',
        type: 'range',
        min: 40,
        max: 95,
        step: 5,
        unit: '%',
      },
      { key: 'autoPlay', label: 'Auto Stream', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'speedTier',
        type: "'eco' | 'balanced' | 'speculative'",
        defaultValue: "'balanced'",
        description: 'Inference acceleration tier controlling target tok/s, TTFT, and draft depth.',
      },
      {
        name: 'kvCacheHitPct',
        type: 'number',
        defaultValue: '85',
        description: 'Radix prefix KV-cache hit percentage displayed in the telemetry meter.',
      },
      {
        name: 'speculativeAcceptPct',
        type: 'number',
        defaultValue: '80',
        description: 'Draft token verification acceptance ratio for speculative decoding.',
      },
      {
        name: 'autoPlay',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Continuously updates the Canvas 2D sparkline and token output stream.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight tint for the sparkline curve, active tier, and speculative bar.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restart synthetic token stream playback.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the HUD container.',
      },
    ],
    sourceCode: TokenSpeedTelemetrySource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <TokenSpeedTelemetry
          speedTier={(props.speedTier as SpeedTierId) ?? 'balanced'}
          kvCacheHitPct={Number(props.kvCacheHitPct ?? 85)}
          speculativeAcceptPct={Number(props.speculativeAcceptPct ?? 80)}
          autoPlay={Boolean(props.autoPlay ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Toggle Eco, Balanced, or Speculative tiers to watch Canvas 2D throughput ramp live
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<TokenSpeedTelemetry\n  speedTier="${String(props.speedTier ?? 'balanced')}"\n  kvCacheHitPct={${Number(props.kvCacheHitPct ?? 85)}}\n  speculativeAcceptPct={${Number(props.speculativeAcceptPct ?? 80)}}\n  autoPlay={${Boolean(props.autoPlay ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'rag-retrieval-inspector',
    name: 'RagRetrievalInspector',
    category: 'ai',
    family: 'Memory & RAG',
    engine: 'physics',
    isNew: true,
    summary:
      'Hybrid BM25 and Vector retrieval inspector displaying query expansion chips, ranked passages with cosine similarity bars, Top-K slider, Reranker before/after toggle, and highlighted matched spans.',
    tags: ['rag', 'retrieval', 'bm25', 'reranker', 'cosine'],
    supportsReplay: false,
    defaults: {
      topK: 4,
      rerankEnabled: true,
      showExpansion: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Reranked Top-4',
        values: {
          topK: 4,
          rerankEnabled: true,
          showExpansion: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Full Top-6 Pool',
        values: {
          topK: 6,
          rerankEnabled: true,
          showExpansion: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Raw Hybrid Top-3',
        values: {
          topK: 3,
          rerankEnabled: false,
          showExpansion: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'topK',
        label: 'Top-K Passages',
        type: 'range',
        min: 2,
        max: 6,
        step: 1,
      },
      { key: 'rerankEnabled', label: 'Cross-Encoder Rerank', type: 'boolean' },
      { key: 'showExpansion', label: 'Query Expansion Chips', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'topK',
        type: 'number',
        defaultValue: '4',
        description: 'Maximum number of ranked passages returned by the retrieval stage (2..6).',
      },
      {
        name: 'rerankEnabled',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Switches between initial BM25+Vector RRF ranking and cross-encoder reranking.',
      },
      {
        name: 'showExpansion',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays interactive query expansion term pills beneath the query bar.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for top similarity bars, matched spans, and expansion chips.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the inspector card.',
      },
    ],
    sourceCode: RagRetrievalInspectorSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <RagRetrievalInspector
          topK={Number(props.topK ?? 4)}
          rerankEnabled={Boolean(props.rerankEnabled ?? true)}
          showExpansion={Boolean(props.showExpansion ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Toggle Before / Reranked, slide Top-K, or click expansion pills to highlight matching spans
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<RagRetrievalInspector\n  topK={${Number(props.topK ?? 4)}}\n  rerankEnabled={${Boolean(props.rerankEnabled ?? true)}}\n  showExpansion={${Boolean(props.showExpansion ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'ai-suggestion-chips',
    name: 'AiSuggestionChips',
    category: 'ai',
    family: 'Chat & Input',
    engine: 'physics',
    isNew: true,
    summary:
      'Contextual follow-up action bar with categorized intent pills (Refactor, Explain, Benchmark, Test), numeric shortcut badges (1..4), click-to-dispatch transition telemetry, and Refresh deck switcher.',
    tags: ['suggestions', 'chips', 'shortcuts', 'intents', 'telemetry'],
    supportsReplay: false,
    defaults: {
      showShortcuts: true,
      showTelemetry: true,
      enableKeyboard: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Shortcut Deck',
        values: {
          showShortcuts: true,
          showTelemetry: true,
          enableKeyboard: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Minimal Action Bar',
        values: {
          showShortcuts: false,
          showTelemetry: false,
          enableKeyboard: false,
          accentColor: '#ECEEF2',
        },
      },
      {
        label: 'Telemetry Focus',
        values: {
          showShortcuts: true,
          showTelemetry: true,
          enableKeyboard: true,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      { key: 'showShortcuts', label: 'Show 1..4 Badges', type: 'boolean' },
      { key: 'showTelemetry', label: 'Show Dispatch Telemetry', type: 'boolean' },
      { key: 'enableKeyboard', label: 'Keyboard 1..4 Trigger', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'showShortcuts',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays numeric 1..4 keyboard shortcut badges on each intent pill.',
      },
      {
        name: 'showTelemetry',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders the animated dispatch transition bar and prompt preview footer.',
      },
      {
        name: 'enableKeyboard',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Allows keys 1..4 to trigger chips when the widget has keyboard focus.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active chip border, shortcut badge, and routing meter.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer suggestion deck.',
      },
    ],
    sourceCode: AiSuggestionChipsSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <AiSuggestionChips
          showShortcuts={Boolean(props.showShortcuts ?? true)}
          showTelemetry={Boolean(props.showTelemetry ?? true)}
          enableKeyboard={Boolean(props.enableKeyboard ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click any intent chip or focus widget and press 1..4 · Click Refresh to cycle prompt decks
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<AiSuggestionChips\n  showShortcuts={${Boolean(props.showShortcuts ?? true)}}\n  showTelemetry={${Boolean(props.showTelemetry ?? true)}}\n  enableKeyboard={${Boolean(props.enableKeyboard ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'structured-output-schema',
    name: 'StructuredOutputSchema',
    category: 'ai',
    family: 'Tools & MCP',
    engine: 'svg',
    isNew: true,
    summary:
      'Live JSON Schema and Structured Output validator sequentially streaming object fields with interactive SVG validation tree, schema type badges, Strict Mode enforcement, and Schema vs JSON switcher.',
    tags: ['json-schema', 'structured-output', 'svg', 'validation', 'strict'],
    supportsReplay: true,
    defaults: {
      strictMode: true,
      stepDelayMs: 450,
      autoPlay: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Strict Validator',
        values: {
          strictMode: true,
          stepDelayMs: 450,
          autoPlay: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Rapid Schema Stream',
        values: {
          strictMode: true,
          stepDelayMs: 250,
          autoPlay: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Permissive Draft',
        values: {
          strictMode: false,
          stepDelayMs: 700,
          autoPlay: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'stepDelayMs',
        label: 'Field Interval',
        type: 'range',
        min: 200,
        max: 1000,
        step: 50,
        unit: 'ms',
      },
      { key: 'strictMode', label: 'Strict Mode', type: 'boolean' },
      { key: 'autoPlay', label: 'Auto Stream', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'strictMode',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Enforces additionalProperties: false and strict enum/pattern verification.',
      },
      {
        name: 'stepDelayMs',
        type: 'number',
        defaultValue: '450',
        description: 'Interval in milliseconds between sequential streamed field validations.',
      },
      {
        name: 'autoPlay',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Automatically begins streaming field validation on mount and replay.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active SVG connectors, selected node, and view tabs.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restart the sequential validation stream.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the validator card.',
      },
    ],
    sourceCode: StructuredOutputSchemaSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <StructuredOutputSchema
          strictMode={Boolean(props.strictMode ?? true)}
          stepDelayMs={Number(props.stepDelayMs ?? 450)}
          autoPlay={Boolean(props.autoPlay ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Toggle Strict Mode or Drift Payload · Switch between Schema and JSON views
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<StructuredOutputSchema\n  strictMode={${Boolean(props.strictMode ?? true)}}\n  stepDelayMs={${Number(props.stepDelayMs ?? 450)}}\n  autoPlay={${Boolean(props.autoPlay ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'voice-conversation-dock',
    name: 'VoiceConversationDock',
    category: 'ai',
    family: 'Multimodal & Voice',
    engine: 'canvas',
    isNew: true,
    summary:
      'Real-time voice-agent call dock with dual-wave Canvas 2D waveform visualizer (User vs Agent), Mute and Barge-in Interrupt controls, rolling live captions, RTT latency badge, and state switcher.',
    tags: ['voice', 'waveform', 'canvas', 'barge-in', 'realtime'],
    supportsReplay: false,
    defaults: {
      state: 'listening',
      roundtripMs: 140,
      sensitivity: 1.0,
      defaultMuted: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Active Listening',
        values: {
          state: 'listening',
          roundtripMs: 140,
          sensitivity: 1.0,
          defaultMuted: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Agent Speaking',
        values: {
          state: 'speaking',
          roundtripMs: 100,
          sensitivity: 1.6,
          defaultMuted: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Muted Thinking',
        values: {
          state: 'thinking',
          roundtripMs: 260,
          sensitivity: 0.8,
          defaultMuted: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'state',
        label: 'Session State',
        type: 'select',
        options: [
          { label: 'Listening', value: 'listening' },
          { label: 'Thinking', value: 'thinking' },
          { label: 'Speaking', value: 'speaking' },
        ],
      },
      {
        key: 'roundtripMs',
        label: 'Roundtrip RTT',
        type: 'range',
        min: 60,
        max: 380,
        step: 20,
        unit: 'ms',
      },
      {
        key: 'sensitivity',
        label: 'Wave Gain',
        type: 'range',
        min: 0.4,
        max: 2.0,
        step: 0.2,
      },
      { key: 'defaultMuted', label: 'Start Muted', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'state',
        type: "'listening' | 'thinking' | 'speaking'",
        defaultValue: "'listening'",
        description: 'Voice pipeline phase controlling User vs Agent Canvas waveform energy.',
      },
      {
        name: 'roundtripMs',
        type: 'number',
        defaultValue: '140',
        description: 'Voice roundtrip latency in milliseconds rendered in the header badge.',
      },
      {
        name: 'sensitivity',
        type: 'number',
        defaultValue: '1.0',
        description: 'Harmonic amplitude gain multiplier applied to both waveform envelopes.',
      },
      {
        name: 'defaultMuted',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Initial mute state suppressing the User microphone waveform.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for the Agent waveform ribbon and active state pill.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the voice dock wrapper.',
      },
    ],
    sourceCode: VoiceConversationDockSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <VoiceConversationDock
          state={(props.state as VoiceDockState) ?? 'listening'}
          roundtripMs={Number(props.roundtripMs ?? 140)}
          sensitivity={Number(props.sensitivity ?? 1.0)}
          defaultMuted={Boolean(props.defaultMuted ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Switch Listening / Thinking / Speaking · Click Interrupt (Barge-in) or Mute Mic
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<VoiceConversationDock\n  state="${String(props.state ?? 'listening')}"\n  roundtripMs={${Number(props.roundtripMs ?? 140)}}\n  sensitivity={${Number(props.sensitivity ?? 1.0)}}\n  defaultMuted={${Boolean(props.defaultMuted ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
