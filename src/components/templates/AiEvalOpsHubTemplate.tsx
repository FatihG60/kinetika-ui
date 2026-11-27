import React, { useState } from 'react';
import {
  Activity,
  Cpu,
  Database,
  GitFork,
  Grid3X3,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  EmbeddingClusterMap,
  EvalBenchmarkMatrix,
  FineTuneLossCurve,
  GuardrailShieldPanel,
  LlmArenaBattle,
  ModelRouterFlow,
  RagRetrievalInspector,
  TokenCostEstimator,
} from '../kit';

type EvalOpsTabId = 'arena' | 'routing' | 'rag';

const EVALOPS_TABS: {
  id: EvalOpsTabId;
  label: string;
  badge: string;
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'arena', label: 'Arena & Benchmarks', badge: '4 suites', Icon: Grid3X3 },
  { id: 'routing', label: 'Routing, Safety & Spend', badge: '3 tiers', Icon: GitFork },
  { id: 'rag', label: 'RAG & Training', badge: 'LoRA + kNN', Icon: Database },
];

const PASS_GATES = [75, 80, 85, 90] as const;

export const AiEvalOpsHubTemplate: React.FC = () => {
  const [activeTab, setActiveTab] = useState<EvalOpsTabId>('arena');
  const [passGate, setPassGate] = useState<number>(80);
  const [strictGuardrails, setStrictGuardrails] = useState<boolean>(false);
  const [replayKey, setReplayKey] = useState<number>(0);

  return (
    <div className="flex w-full flex-col overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] text-[#ECEEF2] shadow-2xl">
      {/* Top Workspace Control Plane Bar */}
      <header className="sticky top-0 z-20 flex flex-col border-b border-[#1E2230] bg-[#0F1117]/95 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#3B82F6]/40 bg-[#161922] text-[#3B82F6]">
              <Cpu className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-[13.5px] font-semibold tracking-tight text-[#ECEEF2]">
                  Kinetika EvalOps Control Plane
                </span>
                <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6]">
                  cluster: prod-us-east
                </span>
              </div>
              <p className="truncate font-mono text-[10.5px] text-[#636875]">
                Blind Elo arena · semantic routing · PII/injection shield · LoRA telemetry
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Live Pass Gate Selector */}
            <div className="flex items-center gap-1 rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5">
              <span className="px-2 font-mono text-[10px] text-[#636875]">Gate</span>
              {PASS_GATES.map((gate) => {
                const active = passGate === gate;
                return (
                  <button
                    key={gate}
                    type="button"
                    onClick={() => setPassGate(gate)}
                    className={`rounded px-2 py-0.5 font-mono text-[10.5px] tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#192338] text-[#ECEEF2]'
                        : 'text-[#9499A6] hover:text-[#ECEEF2]'
                    }`}
                  >
                    {gate}%
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setStrictGuardrails((prev) => !prev)}
              aria-pressed={strictGuardrails}
              className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[10.5px] transition-colors cursor-pointer ${
                strictGuardrails
                  ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                  : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#3B82F6]" strokeWidth={1.6} />
              <span>{strictGuardrails ? 'Block PII: ON' : 'Redact PII'}</span>
            </button>

            <button
              type="button"
              onClick={() => setReplayKey((prev) => prev + 1)}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 hover:bg-[#192338] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.6} />
              <span>Re-run</span>
            </button>
          </div>
        </div>

        {/* Workspace Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0C0E14] px-4 sm:px-6">
          <div
            role="tablist"
            aria-label="EvalOps Control Plane tabs"
            className="flex min-w-0 items-center gap-1 overflow-x-auto py-1.5"
          >
            {EVALOPS_TABS.map(({ id, label, badge, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border border-[#3B82F6]/45 bg-[#192338] text-[#ECEEF2]'
                      : 'border border-transparent text-[#9499A6] hover:bg-[#161922] hover:text-[#ECEEF2]'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${active ? 'text-[#60A5FA]' : 'text-[#636875]'}`}
                    strokeWidth={1.7}
                  />
                  <span>{label}</span>
                  <span className="rounded border border-[#2A2F40] bg-[#0A0B0E] px-1.5 py-[1px] font-mono text-[9.5px] text-[#9499A6]">
                    {badge}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hidden lg:flex items-center gap-3 py-1.5 font-mono text-[10.5px] text-[#636875]">
            <span className="inline-flex items-center gap-1.5">
              <Activity className="h-3 w-3 text-[#22C55E]" strokeWidth={1.6} />
              <span>All Detectors Online</span>
            </span>
            <span className="text-[#2A2F40]">|</span>
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.6} />
              <span>Pass Threshold {passGate}%</span>
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Stage */}
      <div className="flex-1 space-y-5 p-4 sm:p-6">
        {activeTab === 'arena' && (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="min-w-0 xl:col-span-6">
              <LlmArenaBattle
                streamSpeed={1.2}
                blindMode
                showTelemetry
                accentColor="#3B82F6"
                replayKey={replayKey}
                className="!max-w-none h-full"
              />
            </div>
            <div className="min-w-0 xl:col-span-6">
              <EvalBenchmarkMatrix
                passThreshold={passGate}
                failuresOnly={false}
                showScores
                accentColor="#3B82F6"
                className="!max-w-none h-full"
              />
            </div>
          </div>
        )}

        {activeTab === 'routing' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="min-w-0 xl:col-span-7">
                <ModelRouterFlow
                  confidenceThreshold={0.8}
                  flowSpeed={1.0}
                  showCostBreakdown
                  accentColor="#3B82F6"
                  className="!max-w-none h-full"
                />
              </div>
              <div className="min-w-0 xl:col-span-5">
                <TokenCostEstimator
                  inputTokens={4000}
                  outputTokens={800}
                  cacheHitPct={60}
                  dailyRequests={15000}
                  accentColor="#3B82F6"
                  className="!max-w-none h-full"
                />
              </div>
            </div>

            <div className="min-w-0">
              <GuardrailShieldPanel
                strictness={strictGuardrails ? 0.8 : 0.6}
                autoBlockPii={strictGuardrails}
                showDiff
                accentColor="#3B82F6"
                replayKey={replayKey}
                className="!max-w-none"
              />
            </div>
          </div>
        )}

        {activeTab === 'rag' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="min-w-0 xl:col-span-6">
                <RagRetrievalInspector
                  topK={4}
                  rerankEnabled
                  showExpansion
                  accentColor="#3B82F6"
                  className="!max-w-none h-full"
                />
              </div>
              <div className="min-w-0 xl:col-span-6">
                <EmbeddingClusterMap
                  kNeighbors={5}
                  showHalos
                  pointScale={1.0}
                  accentColor="#3B82F6"
                  replayKey={replayKey}
                  className="!max-w-none h-full"
                />
              </div>
            </div>

            <div className="min-w-0">
              <FineTuneLossCurve
                smoothing={0.5}
                showLrOverlay
                showRawNoise
                accentColor="#3B82F6"
                replayKey={replayKey}
                className="!max-w-none"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
