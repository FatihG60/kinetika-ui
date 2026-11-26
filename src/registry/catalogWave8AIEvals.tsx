import type { ComponentEntry } from '../types/studio';

import { LlmArenaBattle } from '../components/kit/ai/LlmArenaBattle';
import { EvalBenchmarkMatrix } from '../components/kit/ai/EvalBenchmarkMatrix';
import { ModelRouterFlow } from '../components/kit/ai/ModelRouterFlow';
import { GuardrailShieldPanel } from '../components/kit/ai/GuardrailShieldPanel';
import { TokenCostEstimator } from '../components/kit/ai/TokenCostEstimator';
import { EmbeddingClusterMap } from '../components/kit/ai/EmbeddingClusterMap';
import { AgentLoopMonitor } from '../components/kit/ai/AgentLoopMonitor';
import { FineTuneLossCurve } from '../components/kit/ai/FineTuneLossCurve';

import LlmArenaBattleSource from '../components/kit/ai/LlmArenaBattle.tsx?raw';
import EvalBenchmarkMatrixSource from '../components/kit/ai/EvalBenchmarkMatrix.tsx?raw';
import ModelRouterFlowSource from '../components/kit/ai/ModelRouterFlow.tsx?raw';
import GuardrailShieldPanelSource from '../components/kit/ai/GuardrailShieldPanel.tsx?raw';
import TokenCostEstimatorSource from '../components/kit/ai/TokenCostEstimator.tsx?raw';
import EmbeddingClusterMapSource from '../components/kit/ai/EmbeddingClusterMap.tsx?raw';
import AgentLoopMonitorSource from '../components/kit/ai/AgentLoopMonitor.tsx?raw';
import FineTuneLossCurveSource from '../components/kit/ai/FineTuneLossCurve.tsx?raw';

export const WAVE8_AI_EVALS_CATALOG: ComponentEntry[] = [
  {
    id: 'llm-arena-battle',
    name: 'LlmArenaBattle',
    category: 'ai',
    family: 'Evals & Routing',
    engine: 'physics',
    isNew: true,
    summary:
      'Blind side-by-side Model A vs Model B evaluation arena featuring synchronized token streaming, TTFT/tok-s badges, A is Better / Tie / B is Better voting that reveals model identities and Elo deltas, and Next Matchup cycling.',
    tags: ['arena', 'elo', 'eval', 'blind-test', 'llm', 'streaming'],
    supportsReplay: true,
    defaults: {
      streamSpeed: 1.0,
      blindMode: true,
      showTelemetry: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Blind Elo Arena',
        values: {
          streamSpeed: 1.0,
          blindMode: true,
          showTelemetry: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Fast Head-to-Head',
        values: {
          streamSpeed: 1.75,
          blindMode: true,
          showTelemetry: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Open Identity Minimal',
        values: {
          streamSpeed: 0.75,
          blindMode: false,
          showTelemetry: false,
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
      { key: 'blindMode', label: 'Blind Identity Mask', type: 'boolean' },
      { key: 'showTelemetry', label: 'Show TTFT & TPS', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'streamSpeed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Playback speed multiplier for synchronized Model A and Model B token streaming.',
      },
      {
        name: 'blindMode',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Masks contender identities until a vote is cast.',
      },
      {
        name: 'showTelemetry',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays TTFT latency, tokens/sec throughput, and progress bars.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for streaming carets, active controls, and tie state.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to replay the current matchup stream.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer arena container.',
      },
    ],
    sourceCode: LlmArenaBattleSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <LlmArenaBattle
          streamSpeed={Number(props.streamSpeed ?? 1.0)}
          blindMode={Boolean(props.blindMode ?? true)}
          showTelemetry={Boolean(props.showTelemetry ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Cast A is Better, Tie, or B is Better to reveal model names &amp; Elo deltas · Click Next Matchup
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<LlmArenaBattle\n  streamSpeed={${Number(props.streamSpeed ?? 1.0)}}\n  blindMode={${Boolean(props.blindMode ?? true)}}\n  showTelemetry={${Boolean(props.showTelemetry ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'eval-benchmark-matrix',
    name: 'EvalBenchmarkMatrix',
    category: 'ai',
    family: 'Evals & Routing',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive benchmark suite SVG heatmap across SWE-Bench, LiveCodeBench, GPQA, and ToolBench with clickable pass/fail cells, expected-vs-actual drill-down diagnostics, and Failures Only filter.',
    tags: ['benchmark', 'swe-bench', 'gpqa', 'heatmap', 'svg', 'evals'],
    supportsReplay: false,
    defaults: {
      passThreshold: 75,
      failuresOnly: false,
      showScores: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Standard Gate (75%)',
        values: {
          passThreshold: 75,
          failuresOnly: false,
          showScores: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Strict Failure Triage',
        values: {
          passThreshold: 90,
          failuresOnly: true,
          showScores: true,
          accentColor: '#EF4444',
        },
      },
      {
        label: 'Pass/Fail Glyphs',
        values: {
          passThreshold: 60,
          failuresOnly: false,
          showScores: false,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'passThreshold',
        label: 'Pass Threshold',
        type: 'range',
        min: 50,
        max: 95,
        step: 5,
        unit: '%',
      },
      { key: 'failuresOnly', label: 'Failures Only', type: 'boolean' },
      { key: 'showScores', label: 'Show Cell Scores', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'passThreshold',
        type: 'number',
        defaultValue: '75',
        description: 'Minimum score percentage (50 to 95, step 5) required for an evaluation cell to pass.',
      },
      {
        name: 'failuresOnly',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Dims passing cells in the SVG matrix to focus attention on failing cases.',
      },
      {
        name: 'showScores',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders percentage scores inside heatmap cells instead of vector pass/fail glyphs.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Outline highlight color for the actively inspected benchmark cell.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer matrix panel.',
      },
    ],
    sourceCode: EvalBenchmarkMatrixSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <EvalBenchmarkMatrix
          passThreshold={Number(props.passThreshold ?? 75)}
          failuresOnly={Boolean(props.failuresOnly ?? false)}
          showScores={Boolean(props.showScores ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click any SVG cell to inspect expected vs actual output · Toggle Failures Only
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<EvalBenchmarkMatrix\n  passThreshold={${Number(props.passThreshold ?? 75)}}\n  failuresOnly={${Boolean(props.failuresOnly ?? false)}}\n  showScores={${Boolean(props.showScores ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'model-router-flow',
    name: 'ModelRouterFlow',
    category: 'ai',
    family: 'Evals & Routing',
    engine: 'svg',
    isNew: true,
    summary:
      'Cost-aware LLM intent router classifying queries across animated SVG Bezier lanes (Local 9B, Fast Cloud, Frontier Reasoning) with live cost-savings readout, confidence threshold slider, and clickable test query chips.',
    tags: ['router', 'intent', 'cost-aware', 'escalation', 'svg', 'lanes'],
    supportsReplay: false,
    defaults: {
      confidenceThreshold: 0.75,
      flowSpeed: 1.0,
      showCostBreakdown: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Gate (0.75)',
        values: {
          confidenceThreshold: 0.75,
          flowSpeed: 1.0,
          showCostBreakdown: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Aggressive Savings (0.55)',
        values: {
          confidenceThreshold: 0.55,
          flowSpeed: 1.5,
          showCostBreakdown: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'High-Assurance Escalate',
        values: {
          confidenceThreshold: 0.9,
          flowSpeed: 0.75,
          showCostBreakdown: false,
          accentColor: '#F59E0B',
        },
      },
    ],
    controls: [
      {
        key: 'confidenceThreshold',
        label: 'Confidence Gate',
        type: 'range',
        min: 0.5,
        max: 0.95,
        step: 0.05,
      },
      {
        key: 'flowSpeed',
        label: 'Packet Flow Speed',
        type: 'range',
        min: 0.5,
        max: 2.0,
        step: 0.25,
        unit: 'x',
      },
      { key: 'showCostBreakdown', label: 'Show Savings Cards', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'confidenceThreshold',
        type: 'number',
        defaultValue: '0.75',
        description: 'Minimum confidence gate (0.50 to 0.95, step 0.05) before escalating to a higher-cost tier.',
      },
      {
        name: 'flowSpeed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Speed multiplier for animated telemetry pulses moving along the active SVG lane.',
      },
      {
        name: 'showCostBreakdown',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays query savings, fleet monthly savings, and selected model dispatch cards.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for the Fast Cloud lane and active query pills.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer router panel.',
      },
    ],
    sourceCode: ModelRouterFlowSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ModelRouterFlow
          confidenceThreshold={Number(props.confidenceThreshold ?? 0.75)}
          flowSpeed={Number(props.flowSpeed ?? 1.0)}
          showCostBreakdown={Boolean(props.showCostBreakdown ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click test query chips &amp; slide confidence gate to trigger automatic tier escalation
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ModelRouterFlow\n  confidenceThreshold={${Number(props.confidenceThreshold ?? 0.75)}}\n  flowSpeed={${Number(props.flowSpeed ?? 1.0)}}\n  showCostBreakdown={${Boolean(props.showCostBreakdown ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'guardrail-shield-panel',
    name: 'GuardrailShieldPanel',
    category: 'ai',
    family: 'Safety & Ops',
    engine: 'physics',
    isNew: true,
    summary:
      'AI safety guardrail scanner evaluating Safe, PII, Prompt Injection, and Secret Leak payloads across 4 detectors (Prompt Injection, PII Redaction, Secret Leak, Policy Filter) with per-detector ms latency and redacted output diff.',
    tags: ['guardrails', 'safety', 'pii', 'injection', 'redaction', 'security'],
    supportsReplay: true,
    defaults: {
      strictness: 0.8,
      autoBlockPii: false,
      showDiff: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Redact PII & Pass',
        values: {
          strictness: 0.8,
          autoBlockPii: false,
          showDiff: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Zero-Trust Strict Block',
        values: {
          strictness: 1.0,
          autoBlockPii: true,
          showDiff: true,
          accentColor: '#EF4444',
        },
      },
      {
        label: 'Permissive Telemetry',
        values: {
          strictness: 0.4,
          autoBlockPii: false,
          showDiff: false,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'strictness',
        label: 'Detector Strictness',
        type: 'range',
        min: 0.2,
        max: 1.0,
        step: 0.2,
      },
      { key: 'autoBlockPii', label: 'Block PII Outright', type: 'boolean' },
      { key: 'showDiff', label: 'Show Redacted Diff', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'strictness',
        type: 'number',
        defaultValue: '0.8',
        description: 'Sensitivity threshold (0.2 to 1.0, step 0.2) governing policy escalation and confidence.',
      },
      {
        name: 'autoBlockPii',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Blocks requests containing PII outright instead of masking tokens inline.',
      },
      {
        name: 'showDiff',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders raw vs redacted payload diff panels beneath the 4 detectors.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for scan sweeps and selected payload chips.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to retrigger the 4-stage detector sweep.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer shield panel.',
      },
    ],
    sourceCode: GuardrailShieldPanelSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <GuardrailShieldPanel
          strictness={Number(props.strictness ?? 0.8)}
          autoBlockPii={Boolean(props.autoBlockPii ?? false)}
          showDiff={Boolean(props.showDiff ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Switch Safe, PII, Prompt Injection, or Secret Leak presets · Edit payload text live
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<GuardrailShieldPanel\n  strictness={${Number(props.strictness ?? 0.8)}}\n  autoBlockPii={${Boolean(props.autoBlockPii ?? false)}}\n  showDiff={${Boolean(props.showDiff ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'token-cost-estimator',
    name: 'TokenCostEstimator',
    category: 'ai',
    family: 'Inference Telemetry',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive monthly LLM spend and prompt-caching calculator comparing 4 model tiers via stacked SVG bar charts with live Input/Output tokens, Cache Hit %, and Daily Requests sliders.',
    tags: ['cost', 'tokens', 'caching', 'calculator', 'svg', 'finops'],
    supportsReplay: false,
    defaults: {
      inputTokens: 4000,
      outputTokens: 800,
      cacheHitPct: 60,
      dailyRequests: 15000,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Production RAG Fleet',
        values: {
          inputTokens: 4000,
          outputTokens: 800,
          cacheHitPct: 60,
          dailyRequests: 15000,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Cache Copilot',
        values: {
          inputTokens: 12000,
          outputTokens: 400,
          cacheHitPct: 85,
          dailyRequests: 75000,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Cold Cache Chat',
        values: {
          inputTokens: 1500,
          outputTokens: 2400,
          cacheHitPct: 15,
          dailyRequests: 8000,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'inputTokens',
        label: 'Input Tokens / Req',
        type: 'range',
        min: 500,
        max: 16000,
        step: 500,
        unit: 'tok',
      },
      {
        key: 'outputTokens',
        label: 'Output Tokens / Req',
        type: 'range',
        min: 200,
        max: 4000,
        step: 200,
        unit: 'tok',
      },
      {
        key: 'cacheHitPct',
        label: 'Cache Hit Ratio',
        type: 'range',
        min: 0,
        max: 95,
        step: 5,
        unit: '%',
      },
      {
        key: 'dailyRequests',
        label: 'Daily Requests',
        type: 'range',
        min: 1000,
        max: 100000,
        step: 1000,
        unit: 'req',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'inputTokens',
        type: 'number',
        defaultValue: '4000',
        description: 'Average input prompt token count per request (500 to 16000, step 500).',
      },
      {
        name: 'outputTokens',
        type: 'number',
        defaultValue: '800',
        description: 'Average output completion tokens per request (200 to 4000, step 200).',
      },
      {
        name: 'cacheHitPct',
        type: 'number',
        defaultValue: '60',
        description: 'Percentage of input tokens served from KV prompt cache (0 to 95, step 5).',
      },
      {
        name: 'dailyRequests',
        type: 'number',
        defaultValue: '15000',
        description: 'Daily request volume (1000 to 100000, step 1000).',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color used for uncached input segments and active tier highlight.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the estimator card.',
      },
    ],
    sourceCode: TokenCostEstimatorSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <TokenCostEstimator
          inputTokens={Number(props.inputTokens ?? 4000)}
          outputTokens={Number(props.outputTokens ?? 800)}
          cacheHitPct={Number(props.cacheHitPct ?? 60)}
          dailyRequests={Number(props.dailyRequests ?? 15000)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Adjust token &amp; cache sliders · Click any SVG tier row to inspect net spend vs 0% cache baseline
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<TokenCostEstimator\n  inputTokens={${Number(props.inputTokens ?? 4000)}}\n  outputTokens={${Number(props.outputTokens ?? 800)}}\n  cacheHitPct={${Number(props.cacheHitPct ?? 60)}}\n  dailyRequests={${Number(props.dailyRequests ?? 15000)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'embedding-cluster-map',
    name: 'EmbeddingClusterMap',
    category: 'ai',
    family: 'Memory & RAG',
    engine: 'canvas',
    isNew: true,
    summary:
      'Interactive Canvas 2D vector embedding scatter plot with shaded cluster halos (Auth, Shaders, Billing, Agents), click-to-drop query vector rendering k-NN radius rings and cosine similarity edges, and hover metadata tooltip.',
    tags: ['embeddings', 'rag', 'vectors', 'knn', 'cosine', 'canvas'],
    supportsReplay: true,
    defaults: {
      kNeighbors: 4,
      showHalos: true,
      pointScale: 1.0,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced k=4 RAG',
        values: {
          kNeighbors: 4,
          showHalos: true,
          pointScale: 1.0,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Wide Recall k=6',
        values: {
          kNeighbors: 6,
          showHalos: true,
          pointScale: 1.25,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Dense Vector Field',
        values: {
          kNeighbors: 3,
          showHalos: false,
          pointScale: 0.75,
          accentColor: '#A855F7',
        },
      },
    ],
    controls: [
      {
        key: 'kNeighbors',
        label: 'Top-K Neighbors',
        type: 'range',
        min: 2,
        max: 8,
        step: 1,
      },
      { key: 'showHalos', label: 'Show Cluster Halos', type: 'boolean' },
      {
        key: 'pointScale',
        label: 'Node Scale',
        type: 'range',
        min: 0.75,
        max: 1.5,
        step: 0.25,
        unit: 'x',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'kNeighbors',
        type: 'number',
        defaultValue: '4',
        description: 'Number of top nearest neighbors linked to the active query vector (2 to 8, step 1).',
      },
      {
        name: 'showHalos',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Draws shaded elliptical cluster halos and boundary labels.',
      },
      {
        name: 'pointScale',
        type: 'number',
        defaultValue: '1.0',
        description: 'Radius multiplier for rendered chunk embedding nodes (0.75 to 1.5, step 0.25).',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for the query crosshair, k-NN radius rings, and edges.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset the dropped query vector back to the center bridge probe.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer scatter map frame.',
      },
    ],
    sourceCode: EmbeddingClusterMapSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <EmbeddingClusterMap
          kNeighbors={Number(props.kNeighbors ?? 4)}
          showHalos={Boolean(props.showHalos ?? true)}
          pointScale={Number(props.pointScale ?? 1.0)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click anywhere on the Canvas to drop Query Vector Q* · Hover points to inspect chunk cosine similarity
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<EmbeddingClusterMap\n  kNeighbors={${Number(props.kNeighbors ?? 4)}}\n  showHalos={${Boolean(props.showHalos ?? true)}}\n  pointScale={${Number(props.pointScale ?? 1.0)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'agent-loop-monitor',
    name: 'AgentLoopMonitor',
    category: 'ai',
    family: 'Safety & Ops',
    engine: 'canvas',
    isNew: true,
    summary:
      'Autonomous ReAct execution budget monitor on Canvas 2D and HUD tracking Step N / 12 progress, context compaction markers, tool retry spikes, loop-stall risk gauge, and Inject Step / Compact Context / Halt controls.',
    tags: ['agent', 'react', 'loop', 'guardrail', 'compaction', 'canvas'],
    supportsReplay: true,
    defaults: {
      maxSteps: 12,
      stepIntervalMs: 1200,
      autoStep: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: '12-Step Budget',
        values: {
          maxSteps: 12,
          stepIntervalMs: 1200,
          autoStep: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Tight 8-Step Guard',
        values: {
          maxSteps: 8,
          stepIntervalMs: 600,
          autoStep: true,
          accentColor: '#F59E0B',
        },
      },
      {
        label: 'Manual Step Inspection',
        values: {
          maxSteps: 16,
          stepIntervalMs: 1800,
          autoStep: false,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'maxSteps',
        label: 'Max Iteration Budget',
        type: 'range',
        min: 8,
        max: 16,
        step: 2,
      },
      {
        key: 'stepIntervalMs',
        label: 'Step Interval',
        type: 'range',
        min: 600,
        max: 2400,
        step: 300,
        unit: 'ms',
      },
      { key: 'autoStep', label: 'Auto Advance', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'maxSteps',
        type: 'number',
        defaultValue: '12',
        description: 'Maximum autonomous execution iteration budget (8 to 16, step 2).',
      },
      {
        name: 'stepIntervalMs',
        type: 'number',
        defaultValue: '1200',
        description: 'Milliseconds between automatic loop iterations (600 to 2400, step 300).',
      },
      {
        name: 'autoStep',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Automatically advances loop iterations on mount and replay.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary stroke and area fill color for context utilization on Canvas 2D.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset the loop execution budget trace.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer monitor panel.',
      },
    ],
    sourceCode: AgentLoopMonitorSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <AgentLoopMonitor
          maxSteps={Number(props.maxSteps ?? 12)}
          stepIntervalMs={Number(props.stepIntervalMs ?? 1200)}
          autoStep={Boolean(props.autoStep ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Use Inject Step, Compact Context, or Halt to manage autonomous loop budget &amp; stall risk
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<AgentLoopMonitor\n  maxSteps={${Number(props.maxSteps ?? 12)}}\n  stepIntervalMs={${Number(props.stepIntervalMs ?? 1200)}}\n  autoStep={${Boolean(props.autoStep ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'fine-tune-loss-curve',
    name: 'FineTuneLossCurve',
    category: 'ai',
    family: 'Training & Ops',
    engine: 'canvas',
    isNew: true,
    summary:
      'Live LoRA/SFT training monitor plotting EMA-smoothed Train vs Validation loss curves on Canvas 2D with interactive step scrubber, cosine LR schedule overlay, VRAM telemetry, and checkpoint tags.',
    tags: ['lora', 'fine-tune', 'loss-curve', 'training', 'vram', 'canvas'],
    supportsReplay: true,
    defaults: {
      smoothing: 0.6,
      showLrOverlay: true,
      showRawNoise: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced LoRA Run',
        values: {
          smoothing: 0.6,
          showLrOverlay: true,
          showRawNoise: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Heavy EMA Clean',
        values: {
          smoothing: 0.8,
          showLrOverlay: true,
          showRawNoise: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Raw Batch Diagnostics',
        values: {
          smoothing: 0.2,
          showLrOverlay: false,
          showRawNoise: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'smoothing',
        label: 'EMA Smoothing',
        type: 'range',
        min: 0.1,
        max: 0.9,
        step: 0.1,
      },
      { key: 'showLrOverlay', label: 'Cosine LR Overlay', type: 'boolean' },
      { key: 'showRawNoise', label: 'Show Raw Batch Noise', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'smoothing',
        type: 'number',
        defaultValue: '0.6',
        description: 'Exponential moving average smoothing weight (0.1 to 0.9, step 0.1).',
      },
      {
        name: 'showLrOverlay',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Overlays the warmup + cosine annealing learning rate schedule.',
      },
      {
        name: 'showRawNoise',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Draws raw unsmoothed stochastic mini-batch loss behind the EMA curve.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Stroke color for the smoothed training loss trajectory.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restart live training progression from early steps.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer training monitor.',
      },
    ],
    sourceCode: FineTuneLossCurveSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <FineTuneLossCurve
          smoothing={Number(props.smoothing ?? 0.6)}
          showLrOverlay={Boolean(props.showLrOverlay ?? true)}
          showRawNoise={Boolean(props.showRawNoise ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Hover or drag across the Canvas plot or scrubber bar to inspect step checkpoints &amp; VRAM
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<FineTuneLossCurve\n  smoothing={${Number(props.smoothing ?? 0.6)}}\n  showLrOverlay={${Boolean(props.showLrOverlay ?? true)}}\n  showRawNoise={${Boolean(props.showRawNoise ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
