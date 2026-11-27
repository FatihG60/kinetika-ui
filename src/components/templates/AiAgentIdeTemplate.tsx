import React, { useMemo, useState } from 'react';
import {
  Activity,
  Bot,
  Cpu,
  FolderGit2,
  GitBranch,
  Layers,
  Network,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import {
  AgentDiffPatchCard,
  AgentMemoryGraph,
  AgentPlanChecklist,
  AgentSwarmBoard,
  ContextWindowMeter,
  MagneticNavRail,
  McpServerInspector,
  PromptComposer,
  TerminalAgentStream,
  TokenSpeedTelemetry,
  ToolApprovalCard,
  type ComposerAttachment,
  type NavRailItem,
} from '../kit';

type IdeTabId = 'swarm' | 'code' | 'mcp';

interface DispatchedPromptLog {
  prompt: string;
  model: string;
  attachmentCount: number;
  tokensEst: number;
  timestamp: string;
}

const IDE_NAV_ITEMS: NavRailItem[] = [
  {
    id: 'swarm',
    label: 'Swarm Topology',
    badge: '5',
    path: '/ide/swarm',
    description: 'Coordinator graph dispatching planner, coder, verifier, and gatekeeper workers.',
    icon: 'activity',
  },
  {
    id: 'plan',
    label: 'Execution Plan',
    badge: 'LIVE',
    path: '/ide/plan',
    description: 'Deterministic multi-step refactor plan with failure recovery and sub-step trace.',
    icon: 'layers',
  },
  {
    id: 'code',
    label: 'Diffs & Patches',
    badge: '3',
    path: '/ide/code/diff',
    description: 'Staged hunk review for src/runtime/tokenMutex.ts with line-level acceptance.',
    icon: 'git',
  },
  {
    id: 'approvals',
    label: 'HITL Gates',
    badge: '3',
    path: '/ide/approvals',
    description: 'Human-in-the-loop risk verification for shell, file patch, and MCP calls.',
    icon: 'shield',
  },
  {
    id: 'terminal',
    label: 'Runner Stream',
    path: '/ide/terminal',
    description: 'Live vitest and TypeScript compiler output synchronized with signal telemetry.',
    icon: 'terminal',
  },
  {
    id: 'mcp',
    label: 'MCP & Memory',
    badge: '3',
    path: '/ide/mcp',
    description: 'Stdio, SSE, and HTTP tool schemas paired with decaying semantic memory graph.',
    icon: 'grid',
  },
  {
    id: 'settings',
    label: 'Runtime Policy',
    path: '/ide/settings',
    description: '128K context compaction thresholds, speculative decode tier, and sandbox lock.',
    icon: 'settings',
  },
];

const IDE_TABS: {
  id: IdeTabId;
  label: string;
  badge: string;
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'swarm', label: 'Swarm & Plan', badge: '5 agents', Icon: Network },
  { id: 'code', label: 'Code & Approvals', badge: '3 gates', Icon: Terminal },
  { id: 'mcp', label: 'MCP & Memory', badge: '3 servers', Icon: Cpu },
];

export const AiAgentIdeTemplate: React.FC = () => {
  const [activeTab, setActiveTab] = useState<IdeTabId>('swarm');
  const [replayKey, setReplayKey] = useState<number>(0);
  const [railCollapsed, setRailCollapsed] = useState<boolean>(false);
  const [activeRouteLabel, setActiveRouteLabel] = useState<string>('/ide/swarm');
  const [lastDispatch, setLastDispatch] = useState<DispatchedPromptLog | null>(null);

  const handleRailNavigate = (itemId: string) => {
    const matched = IDE_NAV_ITEMS.find((item) => item.id === itemId);
    if (matched) {
      setActiveRouteLabel(matched.path);
    }
    if (itemId === 'code' || itemId === 'approvals' || itemId === 'terminal') {
      setActiveTab('code');
    } else if (itemId === 'mcp' || itemId === 'settings') {
      setActiveTab('mcp');
    } else {
      setActiveTab('swarm');
    }
  };

  const handlePromptSubmit = (payload: {
    prompt: string;
    model: string;
    attachments: ComposerAttachment[];
  }) => {
    const attachmentTokens = payload.attachments.reduce((acc, item) => acc + item.tokens, 0);
    const wordTokens = Math.max(12, Math.round(payload.prompt.trim().split(/\s+/).length * 1.4));
    setLastDispatch({
      prompt: payload.prompt.trim() || 'Run autonomous verification across active swarm',
      model: payload.model,
      attachmentCount: payload.attachments.length,
      tokensEst: attachmentTokens + wordTokens,
      timestamp: 'just now',
    });
    setReplayKey((prev) => prev + 1);
  };

  const activeTabMeta = useMemo(
    () => IDE_TABS.find((tab) => tab.id === activeTab) ?? IDE_TABS[0],
    [activeTab],
  );

  return (
    <div className="flex w-full flex-col overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] text-[#ECEEF2] shadow-2xl">
      {/* Sleek IDE Application Topbar */}
      <header className="sticky top-0 z-20 flex flex-col border-b border-[#1E2230] bg-[#0F1117]/95 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#3B82F6]/40 bg-[#161922] text-[#3B82F6]">
              <Bot className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-[13.5px] font-semibold tracking-tight text-[#ECEEF2]">
                  Kinetika Studio IDE
                </span>
                <span className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6]">
                  <FolderGit2 className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.6} />
                  <span>auth-mutex-core</span>
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#0A0B0E] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6]">
                  <GitBranch className="h-3 w-3 text-[#22C55E]" strokeWidth={1.6} />
                  <span>feat/token-mutex</span>
                </span>
              </div>
              <p className="truncate font-mono text-[10.5px] text-[#636875]">
                route {activeRouteLabel} · sandbox workspace-write · strict tsc gate
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#22C55E]/35 bg-[#22C55E]/10 px-2.5 py-1 font-mono text-[10.5px] text-[#22C55E]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
              <span>SWARM ACTIVE</span>
            </span>

            <span className="hidden md:inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#9499A6]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#3B82F6]" strokeWidth={1.6} />
              <span>HITL: Strict</span>
            </span>

            <button
              type="button"
              onClick={() => setReplayKey((prev) => prev + 1)}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 hover:bg-[#192338] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.6} />
              <span>Replay Run</span>
            </button>
          </div>
        </div>

        {/* Workspace Tab Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0C0E14] px-4 sm:px-6">
          <div
            role="tablist"
            aria-label="AI Agent IDE workspace sections"
            className="flex min-w-0 items-center gap-1 overflow-x-auto py-1.5"
          >
            {IDE_TABS.map(({ id, label, badge, Icon }) => {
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
              <Activity className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.6} />
              <span>View: {activeTabMeta.label}</span>
            </span>
            <span className="text-[#2A2F40]">|</span>
            <span>Cycle #{replayKey + 1}</span>
          </div>
        </div>
      </header>

      {/* Main Workspace Stage */}
      <div className="flex-1 space-y-5 p-4 sm:p-6">
        {lastDispatch && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#3B82F6]/35 bg-[#192338]/40 px-3.5 py-2 text-[12px]">
            <div className="flex min-w-0 items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#60A5FA]" strokeWidth={1.7} />
              <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#60A5FA]">
                Dispatched
              </span>
              <span className="truncate text-[#ECEEF2]">{lastDispatch.prompt}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2 font-mono text-[10.5px] text-[#9499A6]">
              <span>{lastDispatch.model}</span>
              <span>·</span>
              <span>{lastDispatch.attachmentCount} files</span>
              <span>·</span>
              <span>~{lastDispatch.tokensEst} tok</span>
            </div>
          </div>
        )}

        {activeTab === 'swarm' && (
          <div className="space-y-5">
            {/* Swarm Topology + Plan Execution */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="min-w-0 xl:col-span-7">
                <AgentSwarmBoard
                  pulseSpeed={1.1}
                  autoCycle
                  showEdgeLabels
                  accentColor="#3B82F6"
                  replayKey={replayKey}
                  className="!max-w-none h-full"
                />
              </div>
              <div className="min-w-0 xl:col-span-5">
                <AgentPlanChecklist
                  stepDurationMs={1200}
                  autoExecute
                  accentColor="#3B82F6"
                  replayKey={replayKey}
                  className="!max-w-none h-full"
                />
              </div>
            </div>

            {/* Navigation Rail + Inference Telemetry */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-6">
                <div className="mb-2 flex items-center justify-between px-0.5">
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#636875]">
                    Workspace Route Rail
                  </span>
                  <button
                    type="button"
                    onClick={() => setRailCollapsed((prev) => !prev)}
                    className="font-mono text-[10.5px] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
                  >
                    {railCollapsed ? 'Expand Rail' : 'Compact Rail'}
                  </button>
                </div>
                <div className="min-w-0 overflow-x-auto rounded-xl">
                  <MagneticNavRail
                    collapsed={railCollapsed}
                    springStiffness={260}
                    magneticPull={6}
                    showBadges
                    accentColor="#3B82F6"
                    items={IDE_NAV_ITEMS}
                    onNavigate={handleRailNavigate}
                    className="!max-w-none min-w-[330px]"
                  />
                </div>
              </div>

              <div className="flex min-w-0 flex-col gap-5 lg:col-span-6">
                <ContextWindowMeter
                  maxTokens={128000}
                  showBreakdown
                  accentColor="#3B82F6"
                  className="!max-w-none"
                />
                <TokenSpeedTelemetry
                  speedTier="speculative"
                  kvCacheHitPct={85}
                  speculativeAcceptPct={80}
                  autoPlay
                  accentColor="#3B82F6"
                  replayKey={replayKey}
                  className="!max-w-none"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'code' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1E2230] bg-[#0F1117] px-4 py-2.5 text-[11.5px]">
              <div className="flex min-w-0 items-center gap-2">
                <Layers className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]" strokeWidth={1.7} />
                <span className="font-medium text-[#ECEEF2]">Patch &amp; Execution Gate</span>
                <span className="hidden sm:inline font-mono text-[10.5px] text-[#636875]">
                  3 hunks staged · HITL approval queue synchronized with runner stream
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('mcp')}
                className="font-mono text-[10.5px] text-[#60A5FA] transition-colors hover:text-[#ECEEF2] cursor-pointer"
              >
                Inspect MCP Tools -&gt;
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="flex min-w-0 flex-col gap-5 xl:col-span-7">
                <AgentDiffPatchCard
                  showContext={false}
                  showLineNumbers
                  accentColor="#3B82F6"
                  replayKey={replayKey}
                  className="!max-w-none"
                />
                <TerminalAgentStream
                  streamSpeed={1.1}
                  autoStart
                  showSignalStrip
                  accentColor="#3B82F6"
                  replayKey={replayKey}
                  className="!max-w-none"
                />
              </div>

              <div className="flex min-w-0 flex-col gap-5 xl:col-span-5">
                <ToolApprovalCard
                  riskTier="high"
                  showPayloadByDefault={false}
                  compactLog={false}
                  accentColor="#3B82F6"
                  replayKey={replayKey}
                  className="!max-w-none"
                />
                <div className="rounded-xl border border-[#1E2230] bg-[#0F1117] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#636875]">
                      Sandbox Envelope
                    </span>
                    <span className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] text-[#9499A6]">
                      workspace-write
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-[11.5px]">
                    <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3">
                      <div className="text-[10.5px] text-[#636875]">Strict Typecheck</div>
                      <div className="mt-1 font-mono font-semibold text-[#22C55E]">0 Errors</div>
                    </div>
                    <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3">
                      <div className="text-[10.5px] text-[#636875]">Network Policy</div>
                      <div className="mt-1 font-mono font-semibold text-[#ECEEF2]">Offline Local</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'mcp' && (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="min-w-0 xl:col-span-6">
              <McpServerInspector
                activeTransport="stdio"
                showRawSchema
                animatePulse
                accentColor="#3B82F6"
                className="!max-w-none h-full"
              />
            </div>
            <div className="min-w-0 xl:col-span-6">
              <AgentMemoryGraph
                decayRate={0.8}
                minConfidence={0.4}
                showLinks
                accentColor="#3B82F6"
                replayKey={replayKey}
                className="!max-w-none h-full"
              />
            </div>
          </div>
        )}
      </div>

      {/* Persistent Docked Prompt Composer */}
      <footer className="border-t border-[#1E2230] bg-[#0C0E14] p-4 sm:px-6 sm:py-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#636875]">
            Swarm Command Input · /commands &amp; @context
          </span>
          <span className="font-mono text-[10.5px] text-[#636875]">
            Submits broadcast to coordinator
          </span>
        </div>
        <div className="min-w-0">
          <PromptComposer
            maxTokens={32000}
            showAttachments
            showSlashMenu
            accentColor="#3B82F6"
            placeholder="Assign next patch, request /audit-perf, or attach @src/registry/catalog.tsx..."
            onSubmit={handlePromptSubmit}
            className="!max-w-none"
          />
        </div>
      </footer>
    </div>
  );
};
