import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  FileCode2,
  FolderTree,
  GitBranch,
  Globe,
  KeyRound,
  PanelLeftClose,
  PanelLeftOpen,
  Regex,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import {
  ApiRequestPlayground,
  CronScheduleBuilder,
  DEFAULT_DIFF_HUNKS,
  DEFAULT_ENV_VARS,
  DiffViewer,
  EnvVaultEditor,
  FileTreeExplorer,
  JsonTreeInspector,
  LogStreamConsole,
  RegexTesterLab,
  ShortcutCheatSheet,
} from '../kit';
import type { FileTreeNode, JsonValue } from '../kit';

type WorkbenchTabId = 'api-logs' | 'diff-json' | 'cron-secrets' | 'regex-keys';
type ClusterEnvId = 'iad-prod-04' | 'eu-staging-02' | 'ap-canary-01';

interface ClusterEnvConfig {
  id: ClusterEnvId;
  label: string;
  region: string;
  apiPath: string;
  latencyMs: number;
  cronExpr: string;
  revision: string;
  telemetryJson: JsonValue;
}

const CLUSTER_ENVS: Record<ClusterEnvId, ClusterEnvConfig> = {
  'iad-prod-04': {
    id: 'iad-prod-04',
    label: 'iad-prod-04',
    region: 'us-east-1',
    apiPath: '/v1/clusters/iad-prod-04/health',
    latencyMs: 42,
    cronExpr: '*/15 * * * *',
    revision: 'rev-4821',
    telemetryJson: {
      service: 'kinetika-edge-router',
      cluster: 'iad-prod-04',
      region: 'us-east-1',
      healthy: true,
      revision: 'rev-4821',
      nodes: [
        { host: 'edge-01.internal', cpuPct: 38.4, p99Ms: 38, activeConns: 1420 },
        { host: 'edge-02.internal', cpuPct: 41.2, p99Ms: 42, activeConns: 1388 },
      ],
      routingPolicy: {
        strategy: 'weighted-canary',
        canaryWeight: 0.15,
        strictTls: true,
        fallbackPool: null,
      },
    },
  },
  'eu-staging-02': {
    id: 'eu-staging-02',
    label: 'eu-staging-02',
    region: 'eu-central-1',
    apiPath: '/v1/routing/weights',
    latencyMs: 78,
    cronExpr: '0 * * * *',
    revision: 'rev-4822-rc1',
    telemetryJson: {
      service: 'kinetika-edge-router',
      cluster: 'eu-staging-02',
      region: 'eu-central-1',
      healthy: true,
      revision: 'rev-4822-rc1',
      nodes: [
        { host: 'fra-01.internal', cpuPct: 24.8, p99Ms: 54, activeConns: 612 },
        { host: 'fra-02.internal', cpuPct: 26.1, p99Ms: 58, activeConns: 590 },
      ],
      routingPolicy: {
        strategy: 'shadow-mirror',
        canaryWeight: 0.5,
        strictTls: true,
        fallbackPool: 'iad-prod-04',
      },
    },
  },
  'ap-canary-01': {
    id: 'ap-canary-01',
    label: 'ap-canary-01',
    region: 'ap-northeast-1',
    apiPath: '/v1/deployments/canary',
    latencyMs: 112,
    cronExpr: '30 2 * * *',
    revision: 'rev-4823-canary',
    telemetryJson: {
      service: 'kinetika-edge-router',
      cluster: 'ap-canary-01',
      region: 'ap-northeast-1',
      healthy: true,
      revision: 'rev-4823-canary',
      nodes: [
        { host: 'tyo-01.internal', cpuPct: 52.6, p99Ms: 91, activeConns: 940 },
      ],
      routingPolicy: {
        strategy: 'progressive-rollout',
        canaryWeight: 0.15,
        strictTls: true,
        fallbackPool: 'eu-staging-02',
      },
    },
  },
};

const REPO_TREE: FileTreeNode[] = [
  {
    id: 'folder-src',
    name: 'src',
    kind: 'folder',
    children: [
      {
        id: 'folder-edge',
        name: 'edge',
        kind: 'folder',
        children: [
          {
            id: 'file-pool-config',
            name: 'poolConfig.ts',
            kind: 'file',
            language: 'TypeScript',
            sizeBytes: 1420,
            lines: [
              'export interface UpstreamPoolConfig {',
              '  region: string;',
              '  gracefulDrainMs: number;',
              '  maxIdleSockets: number;',
              '  canaryWeightPct: number;',
              '  strictTlsVerify: boolean;',
              '}',
              '',
              'export function resolveEdgeRoute(pool: UpstreamPoolConfig) {',
              '  const timeout = Math.max(500, pool.gracefulDrainMs);',
              '  const tlsMode = pool.strictTlsVerify ? "strict" : "relaxed";',
              '  const canary = Math.min(100, Math.max(0, pool.canaryWeightPct));',
              '  return { target: pool.region, timeout, tlsMode, canary };',
              '}',
            ],
          },
          {
            id: 'file-health-probe',
            name: 'healthProbe.ts',
            kind: 'file',
            language: 'TypeScript',
            sizeBytes: 980,
            lines: [
              'export async function checkUpstreamPool(clusterId: string) {',
              '  const startedAt = performance.now();',
              '  return {',
              '    clusterId,',
              '    status: "HEALTHY",',
              '    elapsedMs: Math.round(performance.now() - startedAt),',
              '  };',
              '}',
            ],
          },
        ],
      },
      {
        id: 'folder-ops',
        name: 'ops',
        kind: 'folder',
        children: [
          {
            id: 'file-cron-jobs',
            name: 'schedules.json',
            kind: 'file',
            language: 'JSON',
            sizeBytes: 512,
            lines: [
              '{',
              '  "jobs": [',
              '    { "id": "wal-compact", "cron": "*/15 * * * *", "utc": true },',
              '    { "id": "cert-staple", "cron": "0 * * * *", "utc": true },',
              '    { "id": "canary-audit", "cron": "30 2 * * *", "utc": true }',
              '  ]',
              '}',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'file-env-schema',
    name: '.env.schema',
    kind: 'file',
    language: 'Config',
    sizeBytes: 360,
    lines: [
      'NODE_ENV=staging',
      'PORT=8080',
      'DATABASE_URL=<vault:sealed>',
      'SIGNING_KEY_DEMO=<vault:sealed>',
      'WEBHOOK_SECRET=<required>',
    ],
  },
];

const WORKBENCH_TABS: {
  id: WorkbenchTabId;
  label: string;
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'api-logs', label: 'API & Logs', Icon: Globe },
  { id: 'diff-json', label: 'Diff & JSON', Icon: FileCode2 },
  { id: 'cron-secrets', label: 'Cron & Secrets', Icon: Clock },
  { id: 'regex-keys', label: 'Regex & Keys', Icon: Regex },
];

export const DevToolsObservabilityTemplate: React.FC = () => {
  const [activeTab, setActiveTab] = useState<WorkbenchTabId>('api-logs');
  const [selectedEnvId, setSelectedEnvId] = useState<ClusterEnvId>('iad-prod-04');
  const [showSidebar, setShowSidebar] = useState<boolean>(true);
  const [replayCounter, setReplayCounter] = useState<number>(0);

  const envConfig = useMemo(() => CLUSTER_ENVS[selectedEnvId], [selectedEnvId]);

  const handleEnvironmentChange = (envId: ClusterEnvId) => {
    setSelectedEnvId(envId);
    setReplayCounter((c) => c + 1);
  };

  return (
    <div className="@container flex min-w-0 w-full flex-col bg-[#0A0B0E] text-[#ECEEF2]">
      {/* Top Cloud DevTools & Observability Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] bg-[#0F1117] px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#2A2F40] bg-[#161922] text-[#3B82F6]">
            <Terminal className="h-4 w-4" strokeWidth={1.7} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-[13.5px] font-semibold tracking-tight text-[#ECEEF2]">
                Edge Observability Workbench
              </span>
              <span className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6]">
                <GitBranch className="h-2.5 w-2.5 text-[#3B82F6]" strokeWidth={1.7} />
                <span>main · {envConfig.revision}</span>
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2.5 font-mono text-[10.5px] text-[#636875]">
              <span className="inline-flex items-center gap-1 text-[#22C55E]">
                <CheckCircle2 className="h-3 w-3" strokeWidth={1.7} />
                <span>12/12 Pods Healthy</span>
              </span>
              <span>·</span>
              <span>Region {envConfig.region}</span>
              <span>·</span>
              <span className="tabular-nums">p99 {envConfig.latencyMs} ms</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Cluster Environment Switcher */}
          <div
            role="group"
            aria-label="Target cluster environment"
            className="flex flex-wrap items-center rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5"
          >
            {(Object.keys(CLUSTER_ENVS) as ClusterEnvId[]).map((id) => {
              const active = selectedEnvId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleEnvironmentChange(id)}
                  className={`rounded px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#192338] text-[#ECEEF2]'
                      : 'text-[#636875] hover:text-[#ECEEF2]'
                  }`}
                >
                  {id}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowSidebar((s) => !s)}
            aria-pressed={showSidebar}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#9499A6] transition-colors hover:border-[#3B82F6]/60 hover:text-[#ECEEF2] cursor-pointer"
          >
            {showSidebar ? (
              <PanelLeftClose className="h-3.5 w-3.5 text-[#3B82F6]" strokeWidth={1.6} />
            ) : (
              <PanelLeftOpen className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.6} />
            )}
            <span>Files</span>
          </button>

          <button
            type="button"
            onClick={() => setReplayCounter((c) => c + 1)}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.7} />
            <span>Refresh</span>
          </button>
        </div>
      </header>

      {/* Main Split: Compact FileTreeExplorer Sidebar on lg+ + Tabbed Workbench */}
      <div className="flex min-w-0 flex-1 flex-col @[896px]:flex-row">
        {showSidebar && (
          <aside className="order-2 @[896px]:order-1 flex w-full @[896px]:w-[312px] shrink-0 flex-col border-t @[896px]:border-t-0 @[896px]:border-r border-[#1E2230] bg-[#0C0E14] p-3">
            <div className="mb-2.5 flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-[#9499A6]">
                <FolderTree className="h-3.5 w-3.5 text-[#3B82F6]" strokeWidth={1.6} />
                <span>Repository Tree</span>
              </div>
              <span className="rounded border border-[#1E2230] bg-[#161922] px-1.5 py-0.5 font-mono text-[9.5px] text-[#636875]">
                edge-router
              </span>
            </div>

            <div className="min-w-0 w-full">
              <FileTreeExplorer
                tree={REPO_TREE}
                defaultExpandAll
                showLineCounts
                accentColor="#3B82F6"
                className="max-w-none!"
              />
            </div>

            {/* Compact Runtime Diagnostic Summary */}
            <div className="mt-3 rounded-lg border border-[#1E2230] bg-[#0F1117] p-3 space-y-2">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#636875]">
                <span>Active Targets</span>
                <Activity className="h-3 w-3 text-[#22C55E]" strokeWidth={1.6} />
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono text-[10.5px]">
                <div className="rounded border border-[#1E2230] bg-[#0A0B0E] px-2 py-1.5">
                  <div className="text-[9.5px] text-[#636875]">INGRESS</div>
                  <div className="mt-0.5 truncate text-[#ECEEF2]">{envConfig.id}</div>
                </div>
                <div className="rounded border border-[#1E2230] bg-[#0A0B0E] px-2 py-1.5">
                  <div className="text-[9.5px] text-[#636875]">CANARY</div>
                  <div className="mt-0.5 tabular-nums text-[#60A5FA]">15% Traffic</div>
                </div>
              </div>
            </div>
          </aside>
        )}

        {/* Right Workspace Pane */}
        <section className="order-1 @[896px]:order-2 flex min-w-0 flex-1 flex-col bg-[#0A0B0E]">
          {/* Workbench Tab Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0F1117] px-4">
            <div role="tablist" aria-label="DevTools workbench sections" className="flex flex-wrap items-center gap-4 sm:gap-6">
              {WORKBENCH_TABS.map((tab) => {
                const active = activeTab === tab.id;
                const Icon = tab.Icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex h-10 items-center gap-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                      active ? 'text-[#ECEEF2]' : 'text-[#9499A6] hover:text-[#ECEEF2]'
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 ${active ? 'text-[#3B82F6]' : 'text-[#636875]'}`}
                      strokeWidth={1.6}
                    />
                    <span>{tab.label}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute right-0 bottom-0 left-0 h-[2px] bg-[#3B82F6]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:flex items-center gap-1.5 py-1.5 font-mono text-[10px] text-[#636875]">
              <KeyRound className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.6} />
              <span>Vault Sealed · TLSv1.3</span>
            </div>
          </div>

          {/* Tab Panel Content */}
          <div className="min-w-0 flex-1 p-4 sm:p-5">
            {activeTab === 'api-logs' && (
              <div className="space-y-4">
                <div className="min-w-0 w-full">
                  <ApiRequestPlayground
                    defaultMethod={selectedEnvId === 'ap-canary-01' ? 'POST' : 'GET'}
                    defaultPath={envConfig.apiPath}
                    simulatedLatencyMs={envConfig.latencyMs}
                    showHeaders
                    accentColor="#3B82F6"
                    replayKey={replayCounter}
                    className="max-w-none!"
                  />
                </div>
                <div className="min-w-0 w-full">
                  <LogStreamConsole
                    streamIntervalMs={1400}
                    autoStream
                    showTimestamps
                    accentColor="#3B82F6"
                    replayKey={replayCounter}
                    className="max-w-none!"
                  />
                </div>
              </div>
            )}

            {activeTab === 'diff-json' && (
              <div className="space-y-4">
                <div className="min-w-0 w-full">
                  <DiffViewer
                    hunks={DEFAULT_DIFF_HUNKS}
                    fileName="src/edge/poolConfig.ts"
                    oldRevision="rev-4820"
                    newRevision={envConfig.revision}
                    viewMode="split"
                    showLineNumbers
                    highlightInline
                    accentColor="#3B82F6"
                    className="max-w-none!"
                  />
                </div>
                <div className="min-w-0 w-full">
                  <JsonTreeInspector
                    data={envConfig.telemetryJson}
                    rootName="$"
                    expandDepth={3}
                    showTypes
                    showItemCounts
                    accentColor="#3B82F6"
                    className="max-w-none!"
                  />
                </div>
              </div>
            )}

            {activeTab === 'cron-secrets' && (
              <div className="space-y-4">
                <div className="min-w-0 w-full">
                  <CronScheduleBuilder
                    defaultExpression={envConfig.cronExpr}
                    useUtc
                    showNextCount={5}
                    accentColor="#3B82F6"
                    className="max-w-none!"
                  />
                </div>
                <div className="min-w-0 w-full">
                  <EnvVaultEditor
                    initialVars={DEFAULT_ENV_VARS}
                    defaultMasked
                    defaultView="form"
                    allowAddRemove
                    accentColor="#3B82F6"
                    className="max-w-none!"
                  />
                </div>
              </div>
            )}

            {activeTab === 'regex-keys' && (
              <div className="space-y-4">
                <div className="min-w-0 w-full">
                  <RegexTesterLab
                    showGroups
                    maxMatches={50}
                    accentColor="#3B82F6"
                    className="max-w-none!"
                  />
                </div>
                <div className="min-w-0 w-full">
                  <ShortcutCheatSheet
                    defaultOs="macos"
                    defaultCategory="all"
                    listenKeyboard
                    compact={false}
                    accentColor="#3B82F6"
                    className="max-w-none!"
                  />
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default DevToolsObservabilityTemplate;
