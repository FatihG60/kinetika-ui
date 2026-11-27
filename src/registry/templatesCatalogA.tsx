import type { TemplateEntry } from '../types/studio';

import { AiAgentIdeTemplate } from '../components/templates/AiAgentIdeTemplate';
import { AiEvalOpsHubTemplate } from '../components/templates/AiEvalOpsHubTemplate';
import { SaasFlagshipLandingTemplate } from '../components/templates/SaasFlagshipLandingTemplate';
import { FintechTradingDeskTemplate } from '../components/templates/FintechTradingDeskTemplate';

import AiAgentIdeTemplateSource from '../components/templates/AiAgentIdeTemplate.tsx?raw';
import AiEvalOpsHubTemplateSource from '../components/templates/AiEvalOpsHubTemplate.tsx?raw';
import SaasFlagshipLandingTemplateSource from '../components/templates/SaasFlagshipLandingTemplate.tsx?raw';
import FintechTradingDeskTemplateSource from '../components/templates/FintechTradingDeskTemplate.tsx?raw';

export const TEMPLATES_CATALOG_A: TemplateEntry[] = [
  {
    id: 'ai-agent-ide',
    name: 'AI Agent IDE & Swarm Control',
    tagline:
      'Autonomous multi-agent coding IDE with live swarm topology, diff hunks, HITL approvals, MCP inspector, and memory graph.',
    description:
      'Full-page autonomous coding workbench combining a persistent workspace topbar, three live operational tabs (Swarm & Plan, Code & Approvals, MCP & Memory), a magnetic navigation rail routed across workspace views, and a docked command composer.',
    category: 'ai',
    badge: 'WORKSPACE',
    accentColor: '#3B82F6',
    usedComponents: [
      'MagneticNavRail',
      'AgentSwarmBoard',
      'AgentPlanChecklist',
      'AgentDiffPatchCard',
      'ToolApprovalCard',
      'TerminalAgentStream',
      'ContextWindowMeter',
      'TokenSpeedTelemetry',
      'PromptComposer',
      'McpServerInspector',
      'AgentMemoryGraph',
    ],
    highlights: [
      'Three-tab IDE layout linking Swarm & Plan, Code & Approvals, and MCP & Memory',
      'MagneticNavRail wired to switch workspace views and update active IDE routes',
      'Docked PromptComposer broadcasting tasks and replaying swarm telemetry cycles',
      'Responsive min-w-0 layout across desktop, tablet, and mobile viewports',
    ],
    sourceCode: AiAgentIdeTemplateSource,
    renderTemplate: () => <AiAgentIdeTemplate />,
  },
  {
    id: 'ai-eval-ops',
    name: 'AI EvalOps & Safety Hub',
    tagline:
      'Enterprise LLMOps control plane for blind Elo battles, benchmark heatmaps, semantic routing, guardrails, and LoRA training.',
    description:
      'Production AI evaluation and safety hub featuring a global pass-gate selector and PII policy toggle across three operational tabs covering Arena & Benchmarks, Routing, Safety & Spend, and RAG & Training.',
    category: 'ai',
    badge: 'CONTROL PLANE',
    accentColor: '#3B82F6',
    usedComponents: [
      'LlmArenaBattle',
      'EvalBenchmarkMatrix',
      'ModelRouterFlow',
      'GuardrailShieldPanel',
      'TokenCostEstimator',
      'RagRetrievalInspector',
      'EmbeddingClusterMap',
      'FineTuneLossCurve',
    ],
    highlights: [
      'Live pass-gate threshold selector synchronized with EvalBenchmarkMatrix',
      'Global PII blocking toggle wired directly into GuardrailShieldPanel',
      'Blind A/B Elo arena paired with cost-aware SVG semantic query routing',
      'Hybrid RAG reranker, k-NN embedding cluster scatter, and LoRA loss curves',
    ],
    sourceCode: AiEvalOpsHubTemplateSource,
    renderTemplate: () => <AiEvalOpsHubTemplate />,
  },
  {
    id: 'saas-flagship-landing',
    name: 'SaaS Flagship Developer Landing',
    tagline:
      'Scrollable developer platform flagship page with WebGL aurora hero, live telemetry proof, bento showcase, pricing, and changelog.',
    description:
      'Complete product marketing and infrastructure launch template with a sticky section header, AuroraVeil shader backdrop, kinetic scramble typography, magnetic CTAs, interactive runtime showcases, comparison matrix, tiered pricing, and searchable FAQ.',
    category: 'saas',
    badge: 'MARKETING',
    accentColor: '#3B82F6',
    usedComponents: [
      'AuroraVeil',
      'KineticDecodeText',
      'MagneticButton',
      'MetricTickerBand',
      'HeroSplitShowcase',
      'BentoFeatureGrid',
      'ComparisonTable',
      'PricingMatrix',
      'TestimonialWall',
      'ChangelogTimeline',
      'FaqAccordion',
    ],
    highlights: [
      'Sticky navigation header with smooth section scrolling across 7 flagship bands',
      'Full-bleed AuroraVeil hero with KineticDecodeText and dual MagneticButton CTAs',
      'Interactive PricingMatrix selection reflected directly in the licensing banner',
      'Zero external links with unified Operate Mode dark surface hierarchy',
    ],
    sourceCode: SaasFlagshipLandingTemplateSource,
    renderTemplate: () => <SaasFlagshipLandingTemplate />,
  },
  {
    id: 'fintech-trading-desk',
    name: 'Fintech Exchange & Billing Desk',
    tagline:
      'Institutional trading and clearing terminal pairing live ticker tape, L2 depth, FX spread desk, and metered billing checkout.',
    description:
      'Multi-tab institutional exchange and settlement workspace with live CryptoTickerTape synchronized to L2 OrderBookDepth pairs, FX conversion with desk spread, venue latency sparklines, 3D card checkout, invoice ledger, and metered quota telemetry.',
    category: 'fintech',
    badge: 'EXCHANGE',
    accentColor: '#3B82F6',
    usedComponents: [
      'CryptoTickerTape',
      'OrderBookDepth',
      'CurrencyConverter',
      'SparklineTable',
      'CheckoutCardForm',
      'InvoiceLedgerCard',
      'SubscriptionUsageMeter',
      'CartDrawerMini',
    ],
    highlights: [
      'Clicking BTC, ETH, or SOL on CryptoTickerTape switches the live L2 order book pair',
      'Interactive OrderBookDepth limit price selection stages live order tickets',
      'CartDrawerMini checkout totals sync into CheckoutCardForm and settle InvoiceLedgerCard',
      'Institutional venue latency table and metered billing quota projection bars',
    ],
    sourceCode: FintechTradingDeskTemplateSource,
    renderTemplate: () => <FintechTradingDeskTemplate />,
  },
];
