import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Braces,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileCode2,
  Plug,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  XCircle,
} from 'lucide-react';

export type ToolRiskTier = 'low' | 'medium' | 'high';
export type ToolKind = 'bash' | 'write_file' | 'mcp_call';
export type ApprovalDecision = 'allow_once' | 'allow_session' | 'deny';

export interface ToolApprovalRequest {
  id: string;
  toolKind: ToolKind;
  toolName: string;
  riskTier: ToolRiskTier;
  summary: string;
  commandPreview: string;
  workingDir: string;
  blastRadius: string;
  payload: Record<string, unknown>;
}

export interface ApprovalAuditEntry {
  id: string;
  toolKind: ToolKind;
  toolName: string;
  riskTier: ToolRiskTier;
  decision: ApprovalDecision;
  timestamp: string;
}

export interface ToolApprovalCardProps {
  /** Initial risk tier gate highlighted when the card mounts */
  riskTier?: ToolRiskTier;
  /** Expand the raw JSON arguments drawer by default */
  showPayloadByDefault?: boolean;
  /** Show compact single-line audit history rows */
  compactLog?: boolean;
  /** Primary highlight color for interactive focus states */
  accentColor?: string;
  /** Incrementing key to reset pending approval queue */
  replayKey?: number;
  /** Optional outer utility classes */
  className?: string;
}

const DEFAULT_REQUESTS: ToolApprovalRequest[] = [
  {
    id: 'gate-bash-01',
    toolKind: 'bash',
    toolName: 'run_command',
    riskTier: 'high',
    summary: 'Clean production artifact directory and run full TypeScript + Vite build',
    commandPreview: 'rm -rf dist && npx tsc --noEmit && npm run build',
    workingDir: '/srv/kinetika-ui',
    blastRadius: 'Deletes ./dist build cache and writes compiled bundle',
    payload: {
      tool: 'bash',
      callId: 'call_98a1f4',
      command: 'rm -rf dist && npx tsc --noEmit && npm run build',
      timeoutMs: 30000,
      sandbox: 'workspace-write',
      requiresShell: true,
    },
  },
  {
    id: 'gate-write-02',
    toolKind: 'write_file',
    toolName: 'write_file',
    riskTier: 'medium',
    summary: 'Update token rotation TTL and revocation hook in auth middleware',
    commandPreview: 'src/runtime/sessionGuard.ts (+18 / -4 lines)',
    workingDir: '/srv/kinetika-ui',
    blastRadius: 'Modifies 1 workspace source file; reversible via git checkout',
    payload: {
      tool: 'write_file',
      callId: 'call_98a2c9',
      path: 'src/runtime/sessionGuard.ts',
      mode: 'patch',
      additions: 18,
      deletions: 4,
      checksRequired: ['vitest', 'tsc'],
    },
  },
  {
    id: 'gate-mcp-03',
    toolKind: 'mcp_call',
    toolName: 'mcp_call :: postgres.describe_table',
    riskTier: 'low',
    summary: 'Inspect read-only column metadata for agent checkpoint table',
    commandPreview: 'mcp://telemetry-pg/describe_table?table=agent_checkpoints',
    workingDir: 'mcp-postgres (read-only)',
    blastRadius: 'Zero side effects; read-only schema introspection',
    payload: {
      tool: 'mcp_call',
      callId: 'call_98a3e1',
      server: 'mcp-postgres',
      method: 'tools/call',
      params: { name: 'describe_table', arguments: { table: 'agent_checkpoints' } },
      readOnlyHint: true,
    },
  },
];

function riskMeta(tier: ToolRiskTier) {
  switch (tier) {
    case 'high':
      return {
        label: 'HIGH RISK',
        color: '#EF4444',
        bg: 'rgba(239, 68, 68, 0.14)',
        border: 'rgba(239, 68, 68, 0.42)',
        Icon: ShieldAlert,
      };
    case 'medium':
      return {
        label: 'MEDIUM RISK',
        color: '#F59E0B',
        bg: 'rgba(245, 158, 11, 0.14)',
        border: 'rgba(245, 158, 11, 0.4)',
        Icon: AlertTriangle,
      };
    case 'low':
      return {
        label: 'LOW RISK',
        color: '#22C55E',
        bg: 'rgba(34, 197, 94, 0.14)',
        border: 'rgba(34, 197, 94, 0.38)',
        Icon: ShieldCheck,
      };
  }
}

function toolKindIcon(kind: ToolKind, color: string) {
  const cls = 'h-3.5 w-3.5 shrink-0';
  switch (kind) {
    case 'bash':
      return <Terminal className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'write_file':
      return <FileCode2 className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'mcp_call':
      return <Plug className={cls} style={{ color }} strokeWidth={1.6} />;
  }
}

function decisionMeta(decision: ApprovalDecision) {
  switch (decision) {
    case 'allow_once':
      return { label: 'ALLOWED ONCE', color: '#22C55E' };
    case 'allow_session':
      return { label: 'ALLOW SESSION', color: '#3B82F6' };
    case 'deny':
      return { label: 'DENIED', color: '#EF4444' };
  }
}

export const ToolApprovalCard: React.FC<ToolApprovalCardProps> = ({
  riskTier = 'high',
  showPayloadByDefault = false,
  compactLog = false,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const orderedRequests = useMemo(() => {
    const match = DEFAULT_REQUESTS.find((r) => r.riskTier === riskTier);
    if (!match) return DEFAULT_REQUESTS;
    return [match, ...DEFAULT_REQUESTS.filter((r) => r.id !== match.id)];
  }, [riskTier]);

  const [pendingIds, setPendingIds] = useState<string[]>(() => orderedRequests.map((r) => r.id));
  const [selectedId, setSelectedId] = useState<string>(orderedRequests[0]?.id ?? '');
  const [payloadOpen, setPayloadOpen] = useState<boolean>(showPayloadByDefault);
  const [auditLog, setAuditLog] = useState<ApprovalAuditEntry[]>([]);
  const [pulseDecision, setPulseDecision] = useState<ApprovalDecision | null>(null);

  useEffect(() => {
    setPayloadOpen(showPayloadByDefault);
  }, [showPayloadByDefault]);

  useEffect(() => {
    const ids = orderedRequests.map((r) => r.id);
    setPendingIds(ids);
    setSelectedId(ids[0] ?? '');
    setAuditLog([]);
    setPulseDecision(null);
  }, [orderedRequests, replayKey]);

  const activeRequest = useMemo(() => {
    return (
      orderedRequests.find((r) => r.id === selectedId) ??
      orderedRequests.find((r) => pendingIds.includes(r.id)) ??
      orderedRequests[0]
    );
  }, [orderedRequests, selectedId, pendingIds]);

  const handleDecision = (decision: ApprovalDecision) => {
    if (!activeRequest) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');

    const entry: ApprovalAuditEntry = {
      id: `${activeRequest.id}-${auditLog.length + 1}`,
      toolKind: activeRequest.toolKind,
      toolName: activeRequest.toolName,
      riskTier: activeRequest.riskTier,
      decision,
      timestamp: `${hh}:${mm}:${ss}`,
    };

    const nextPending = pendingIds.filter((id) => id !== activeRequest.id);
    setPendingIds(nextPending);
    setAuditLog((prev) => [entry, ...prev]);
    setPulseDecision(decision);
    if (nextPending[0]) {
      setSelectedId(nextPending[0]);
    }
  };

  const handleReset = () => {
    const ids = orderedRequests.map((r) => r.id);
    setPendingIds(ids);
    setSelectedId(ids[0] ?? '');
    setAuditLog([]);
    setPulseDecision(null);
  };

  const isQueueDone = pendingIds.length === 0;
  const risk = riskMeta(activeRequest.riskTier);
  const RiskIcon = risk.Icon;

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: risk.color }}
          >
            <RiskIcon className="h-3.5 w-3.5" strokeWidth={1.6} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Human-in-the-Loop Tool Gate
              </span>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[10px] text-[#9499A6] tabular-nums">
                {pendingIds.length} pending
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Inspect risk tier and JSON payload before authorizing execution
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {orderedRequests.map((req) => {
            const isPending = pendingIds.includes(req.id);
            const isCurrent = activeRequest.id === req.id && !isQueueDone;
            return (
              <button
                key={req.id}
                type="button"
                onClick={() => setSelectedId(req.id)}
                className={`rounded border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer ${
                  isCurrent
                    ? 'border-[#3B82F6] bg-[#192338] text-[#ECEEF2]'
                    : isPending
                      ? 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                      : 'border-[#1E2230] bg-[#0A0B0E] text-[#636875] line-through'
                }`}
              >
                {req.toolKind}
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset approval queue"
            className="ml-1 flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Active Gate Body */}
      {!isQueueDone ? (
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#161922]">
                {toolKindIcon(activeRequest.toolKind, accentColor)}
              </span>
              <span className="font-mono text-[12px] font-semibold text-[#ECEEF2]">
                {activeRequest.toolName}
              </span>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[9.5px] text-[#9499A6]">
                {activeRequest.toolKind}
              </span>
            </div>

            <span
              className="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold"
              style={{
                backgroundColor: risk.bg,
                borderColor: risk.border,
                color: risk.color,
              }}
            >
              <RiskIcon className="h-3 w-3" strokeWidth={1.7} />
              <span>{risk.label}</span>
            </span>
          </div>

          <p className="text-[12.5px] leading-relaxed text-[#9499A6]">{activeRequest.summary}</p>

          {/* Command / Target Preview */}
          <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3">
            <div className="flex items-center justify-between font-mono text-[9.5px] text-[#636875]">
              <span>COMMAND / TARGET PREVIEW</span>
              <span>{activeRequest.workingDir}</span>
            </div>
            <pre className="mt-1.5 overflow-x-auto font-mono text-[11.5px] text-[#ECEEF2]">
              <code>{activeRequest.commandPreview}</code>
            </pre>
            <div className="mt-2 border-t border-[#1E2230] pt-1.5 font-mono text-[10px] text-[#9499A6]">
              Impact: <span className="text-[#ECEEF2]">{activeRequest.blastRadius}</span>
            </div>
          </div>

          {/* Expandable JSON Payload Drawer */}
          <div className="overflow-hidden rounded-lg border border-[#1E2230] bg-[#0B0D13]">
            <button
              type="button"
              onClick={() => setPayloadOpen((o) => !o)}
              aria-expanded={payloadOpen}
              className="flex w-full items-center justify-between px-3 py-2 text-left font-mono text-[11px] text-[#9499A6] transition-colors hover:bg-[#161922] hover:text-[#ECEEF2] cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <Braces className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
                <span>JSON Tool Payload</span>
              </span>
              {payloadOpen ? (
                <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              )}
            </button>

            {payloadOpen && (
              <pre className="max-h-44 overflow-auto border-t border-[#1E2230] bg-[#0A0B0E] p-3 font-mono text-[10.5px] leading-relaxed text-[#9499A6]">
                {JSON.stringify(activeRequest.payload, null, 2)}
              </pre>
            )}
          </div>

          {/* Interactive Decisions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleDecision('deny')}
              className="flex h-8 items-center gap-1.5 rounded-md border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 font-mono text-[11px] font-medium text-[#FCA5A5] transition-colors hover:bg-[#EF4444]/20 cursor-pointer"
            >
              <XCircle className="h-3.5 w-3.5 text-[#EF4444]" strokeWidth={1.6} />
              <span>Deny</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleDecision('allow_session')}
                className="flex h-8 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-3 font-mono text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
                <span>Allow Session</span>
              </button>

              <button
                type="button"
                onClick={() => handleDecision('allow_once')}
                className="flex h-8 items-center gap-1.5 rounded-md px-3.5 font-mono text-[11px] font-semibold text-[#0A0B0E] transition-opacity hover:opacity-90 cursor-pointer"
                style={{ backgroundColor: '#22C55E' }}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span>Allow Once</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center px-6 py-7 text-center">
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#22C55E]/40 bg-[#22C55E]/15 text-[#22C55E]">
            <CheckCircle2 className="h-4.5 w-4.5" strokeWidth={1.7} />
          </div>
          <p className="mt-2.5 text-[13px] font-semibold text-[#ECEEF2]">
            All Tool Gates Resolved
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#636875]">
            Last decision: {pulseDecision ? decisionMeta(pulseDecision).label : 'COMPLETED'}
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-3.5 flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-3 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
            <span>Replay Gate Queue</span>
          </button>
        </div>
      )}

      {/* Decision Audit Log */}
      <div className="border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
          <span>Decision Audit Log</span>
          <span className="tabular-nums">{auditLog.length} recorded</span>
        </div>

        {auditLog.length === 0 ? (
          <p className="mt-1.5 font-mono text-[10.5px] text-[#636875]">
            Awaiting operator decision...
          </p>
        ) : (
          <div className="mt-1.5 space-y-1">
            {auditLog.slice(0, compactLog ? 2 : 4).map((item) => {
              const dec = decisionMeta(item.decision);
              const rMeta = riskMeta(item.riskTier);
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#1E2230] bg-[#0A0B0E] px-2.5 py-1 font-mono text-[10.5px]"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[#636875] tabular-nums">{item.timestamp}</span>
                    <span className="text-[#ECEEF2]">{item.toolName}</span>
                    <span style={{ color: rMeta.color }} className="text-[9.5px]">
                      [{item.riskTier.toUpperCase()}]
                    </span>
                  </div>
                  <span style={{ color: dec.color }} className="font-semibold">
                    {dec.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
