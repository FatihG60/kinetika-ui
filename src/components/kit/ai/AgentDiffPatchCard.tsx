import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  Copy,
  Eye,
  FileDiff,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';

export type HunkDecision = 'pending' | 'accepted' | 'rejected';

export interface DiffLineItem {
  kind: 'context' | 'add' | 'remove';
  oldLine?: number;
  newLine?: number;
  text: string;
}

export interface DiffHunkItem {
  id: string;
  header: string;
  rationale: string;
  collapsedContextCount: number;
  contextBefore: DiffLineItem[];
  lines: DiffLineItem[];
}

export interface AgentDiffPatchCardProps {
  /** Expand unchanged context lines between diff hunks */
  showContext?: boolean;
  /** Display old/new gutter line numbers beside diff rows */
  showLineNumbers?: boolean;
  /** Primary highlight color for active badges and telemetry accent */
  accentColor?: string;
  /** Incrementing key to reset all hunk decisions to pending */
  replayKey?: number;
  /** Optional outer utility classes */
  className?: string;
}

const DEFAULT_HUNKS: DiffHunkItem[] = [
  {
    id: 'hunk-1',
    header: '@@ -14,7 +14,9 @@ export function refillTokens(bucket, nowMs)',
    rationale: 'Clamp delta time so clock jumps never yield NaN or negative tokens.',
    collapsedContextCount: 4,
    contextBefore: [
      { kind: 'context', oldLine: 10, newLine: 10, text: 'export interface BucketState {' },
      { kind: 'context', oldLine: 11, newLine: 11, text: '  tokens: number;' },
      { kind: 'context', oldLine: 12, newLine: 12, text: '  lastRefillMs: number;' },
      { kind: 'context', oldLine: 13, newLine: 13, text: '}' },
    ],
    lines: [
      { kind: 'context', oldLine: 14, newLine: 14, text: 'export function refillTokens(bucket: BucketState, nowMs: number) {' },
      { kind: 'remove', oldLine: 15, text: '  const elapsed = (nowMs - bucket.lastRefillMs) / 1000;' },
      { kind: 'add', newLine: 15, text: '  const rawDelta = Number.isFinite(nowMs) ? nowMs - bucket.lastRefillMs : 0;' },
      { kind: 'add', newLine: 16, text: '  const elapsed = Math.max(0, Math.min(rawDelta / 1000, 60));' },
      { kind: 'context', oldLine: 16, newLine: 17, text: '  const replenished = bucket.tokens + elapsed * REFILL_RATE;' },
    ],
  },
  {
    id: 'hunk-2',
    header: '@@ -28,6 +30,8 @@ export function consumeQuota(bucket, cost)',
    rationale: 'Enforce strict ceiling on burst capacity and return remaining tokens.',
    collapsedContextCount: 6,
    contextBefore: [
      { kind: 'context', oldLine: 24, newLine: 25, text: 'const MAX_BURST = 120;' },
      { kind: 'context', oldLine: 25, newLine: 26, text: 'const REFILL_RATE = 24;' },
    ],
    lines: [
      { kind: 'remove', oldLine: 29, text: '  if (bucket.tokens < cost) return false;' },
      { kind: 'remove', oldLine: 30, text: '  bucket.tokens -= cost;' },
      { kind: 'add', newLine: 31, text: '  const bounded = Math.min(MAX_BURST, bucket.tokens);' },
      { kind: 'add', newLine: 32, text: '  if (bounded < cost) return { allowed: false, remaining: bounded };' },
      { kind: 'add', newLine: 33, text: '  bucket.tokens = bounded - cost;' },
      { kind: 'context', oldLine: 31, newLine: 34, text: '  return { allowed: true, remaining: bucket.tokens };' },
    ],
  },
  {
    id: 'hunk-3',
    header: '@@ -44,4 +48,6 @@ export function formatQuotaHeader(remaining)',
    rationale: 'Attach deterministic integer Retry-After seconds header.',
    collapsedContextCount: 5,
    contextBefore: [
      { kind: 'context', oldLine: 41, newLine: 45, text: 'export function buildRateHeaders(remaining: number) {' },
    ],
    lines: [
      { kind: 'remove', oldLine: 45, text: '  return { "X-RateLimit-Remaining": String(remaining) };' },
      { kind: 'add', newLine: 49, text: '  const safe = Math.max(0, Math.floor(remaining));' },
      { kind: 'add', newLine: 50, text: '  return { "X-RateLimit-Remaining": String(safe), "Retry-After": safe === 0 ? "1" : "0" };' },
    ],
  },
];

export const AgentDiffPatchCard: React.FC<AgentDiffPatchCardProps> = ({
  showContext = false,
  showLineNumbers = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [decisions, setDecisions] = useState<Record<string, HunkDecision>>({
    'hunk-1': 'accepted',
    'hunk-2': 'pending',
    'hunk-3': 'pending',
  });
  const [contextExpanded, setContextExpanded] = useState<boolean>(showContext);
  const [expandedHunks, setExpandedHunks] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    setContextExpanded(showContext);
  }, [showContext]);

  useEffect(() => {
    setDecisions({
      'hunk-1': 'accepted',
      'hunk-2': 'pending',
      'hunk-3': 'pending',
    });
    setExpandedHunks({});
  }, [replayKey]);

  const setHunkDecision = (id: string, next: HunkDecision) => {
    setDecisions((prev) => ({
      ...prev,
      [id]: prev[id] === next ? 'pending' : next,
    }));
  };

  const handleApplyAll = () => {
    const allAccepted: Record<string, HunkDecision> = {};
    for (const h of DEFAULT_HUNKS) allAccepted[h.id] = 'accepted';
    setDecisions(allAccepted);
  };

  const handleRevertAll = () => {
    const allPending: Record<string, HunkDecision> = {};
    for (const h of DEFAULT_HUNKS) allPending[h.id] = 'pending';
    setDecisions(allPending);
  };

  const telemetry = useMemo(() => {
    let addedAccepted = 0;
    let removedAccepted = 0;
    let totalAdded = 0;
    let totalRemoved = 0;
    let acceptedHunks = 0;
    let rejectedHunks = 0;

    for (const hunk of DEFAULT_HUNKS) {
      const dec = decisions[hunk.id] ?? 'pending';
      if (dec === 'accepted') acceptedHunks += 1;
      if (dec === 'rejected') rejectedHunks += 1;

      for (const line of hunk.lines) {
        if (line.kind === 'add') {
          totalAdded += 1;
          if (dec === 'accepted') addedAccepted += 1;
        } else if (line.kind === 'remove') {
          totalRemoved += 1;
          if (dec === 'accepted') removedAccepted += 1;
        }
      }
    }

    const acceptRatio =
      DEFAULT_HUNKS.length > 0 ? Math.round((acceptedHunks / DEFAULT_HUNKS.length) * 100) : 0;

    return {
      addedAccepted,
      removedAccepted,
      totalAdded,
      totalRemoved,
      acceptedHunks,
      rejectedHunks,
      pendingHunks: DEFAULT_HUNKS.length - acceptedHunks - rejectedHunks,
      acceptRatio,
    };
  }, [decisions]);

  const handleCopyPatched = async () => {
    const lines: string[] = [];
    for (const hunk of DEFAULT_HUNKS) {
      const dec = decisions[hunk.id] ?? 'pending';
      for (const l of hunk.lines) {
        if (dec === 'accepted') {
          if (l.kind !== 'remove') lines.push(l.text);
        } else if (l.kind !== 'add') {
          lines.push(l.text);
        }
      }
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <FileDiff className="h-3.5 w-3.5" strokeWidth={1.6} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[12.5px] font-semibold text-[#ECEEF2]">
                src/runtime/rateLimiter.ts
              </span>
              <span className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[9.5px] text-[#9499A6]">
                <Sparkles className="h-2.5 w-2.5" style={{ color: accentColor }} strokeWidth={1.6} />
                Coder Patch
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875] tabular-nums">
              +{telemetry.addedAccepted}/{telemetry.totalAdded} added · -{telemetry.removedAccepted}/{telemetry.totalRemoved} removed accepted
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setContextExpanded((c) => !c)}
            className={`flex h-7 items-center gap-1 rounded-md border px-2 font-mono text-[10.5px] transition-colors cursor-pointer ${
              contextExpanded
                ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
          >
            <Eye className="h-3 w-3" strokeWidth={1.5} />
            <span>Context</span>
          </button>

          <button
            type="button"
            onClick={handleRevertAll}
            className="flex h-7 items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
            <span>Revert</span>
          </button>

          <button
            type="button"
            onClick={handleApplyAll}
            className="flex h-7 items-center gap-1 rounded-md px-2.5 font-mono text-[10.5px] font-semibold text-[#0A0B0E] transition-opacity hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: '#22C55E' }}
          >
            <CheckCheck className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Apply All</span>
          </button>
        </div>
      </div>

      {/* Accepted Telemetry Meter */}
      <div className="border-b border-[#1E2230] bg-[#0A0B0E] px-4 py-2">
        <div className="flex items-center justify-between font-mono text-[10px] text-[#9499A6] tabular-nums">
          <span>
            {telemetry.acceptedHunks} accepted · {telemetry.rejectedHunks} rejected · {telemetry.pendingHunks} pending
          </span>
          <span className="text-[#ECEEF2]">{telemetry.acceptRatio}% staged</span>
        </div>
        <div className="mt-1.5 flex h-1.5 w-full overflow-hidden rounded-full bg-[#161922]">
          <div
            className="h-full bg-[#22C55E] transition-[width] duration-200"
            style={{ width: `${(telemetry.acceptedHunks / DEFAULT_HUNKS.length) * 100}%` }}
          />
          <div
            className="h-full bg-[#EF4444]/75 transition-[width] duration-200"
            style={{ width: `${(telemetry.rejectedHunks / DEFAULT_HUNKS.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Diff Hunks */}
      <div className="divide-y divide-[#1E2230]">
        {DEFAULT_HUNKS.map((hunk, idx) => {
          const decision = decisions[hunk.id] ?? 'pending';
          const showLocalContext = contextExpanded || Boolean(expandedHunks[hunk.id]);

          return (
            <div key={hunk.id} className="bg-[#0A0B0E]">
              {/* Hunk Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0F1117] px-3.5 py-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10.5px] font-medium text-[#60A5FA]">
                      {hunk.header}
                    </span>
                    <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[9.5px] text-[#9499A6]">
                      Hunk {idx + 1}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#9499A6]">{hunk.rationale}</p>
                </div>

                {/* Hunk Accept / Reject Toggles */}
                <div className="flex shrink-0 items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] p-0.5 font-mono text-[10px]">
                  <button
                    type="button"
                    onClick={() => setHunkDecision(hunk.id, 'accepted')}
                    className={`flex items-center gap-1 rounded px-2 py-0.5 transition-colors cursor-pointer ${
                      decision === 'accepted'
                        ? 'bg-[#22C55E]/20 text-[#4ADE80]'
                        : 'text-[#9499A6] hover:text-[#ECEEF2]'
                    }`}
                  >
                    <Check className="h-3 w-3" strokeWidth={2} />
                    <span>Accept</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHunkDecision(hunk.id, 'rejected')}
                    className={`flex items-center gap-1 rounded px-2 py-0.5 transition-colors cursor-pointer ${
                      decision === 'rejected'
                        ? 'bg-[#EF4444]/20 text-[#FCA5A5]'
                        : 'text-[#9499A6] hover:text-[#ECEEF2]'
                    }`}
                  >
                    <X className="h-3 w-3" strokeWidth={2} />
                    <span>Reject</span>
                  </button>
                </div>
              </div>

              {/* Expandable Context Toggle */}
              {!showLocalContext ? (
                <button
                  type="button"
                  onClick={() => setExpandedHunks((prev) => ({ ...prev, [hunk.id]: true }))}
                  className="w-full border-b border-[#1E2230]/60 bg-[#0B0D13] px-3.5 py-1 text-left font-mono text-[10px] text-[#636875] transition-colors hover:text-[#9499A6] cursor-pointer"
                >
                  ... expand {hunk.collapsedContextCount} unchanged context lines ...
                </button>
              ) : (
                <div className="border-b border-[#1E2230]/60 bg-[#0B0D13]/70">
                  {hunk.contextBefore.map((ctxLine, cIdx) => (
                    <div
                      key={cIdx}
                      className="flex items-center font-mono text-[11px] leading-5 text-[#636875]"
                    >
                      {showLineNumbers && (
                        <span className="w-14 shrink-0 select-none px-2 text-right tabular-nums opacity-60">
                          {ctxLine.oldLine ?? ''} {ctxLine.newLine ?? ''}
                        </span>
                      )}
                      <span className="w-5 shrink-0 select-none text-center"> </span>
                      <span className="overflow-x-auto pr-3 whitespace-pre">{ctxLine.text}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Diff Lines */}
              <div
                className={`py-1 transition-opacity ${
                  decision === 'rejected' ? 'opacity-45' : 'opacity-100'
                }`}
              >
                {hunk.lines.map((line, lIdx) => {
                  const rowBg =
                    line.kind === 'add'
                      ? decision === 'accepted'
                        ? 'bg-[#22C55E]/14'
                        : 'bg-[#22C55E]/8'
                      : line.kind === 'remove'
                        ? 'bg-[#EF4444]/10'
                        : 'bg-transparent';
                  const textColor =
                    line.kind === 'add'
                      ? 'text-[#86EFAC]'
                      : line.kind === 'remove'
                        ? 'text-[#FCA5A5]'
                        : 'text-[#9499A6]';
                  const marker = line.kind === 'add' ? '+' : line.kind === 'remove' ? '-' : ' ';

                  return (
                    <div
                      key={lIdx}
                      className={`flex items-center font-mono text-[11px] leading-5 ${rowBg} ${textColor}`}
                    >
                      {showLineNumbers && (
                        <span className="flex w-14 shrink-0 select-none justify-between px-2 text-[#636875] tabular-nums">
                          <span>{line.oldLine ?? ''}</span>
                          <span>{line.newLine ?? ''}</span>
                        </span>
                      )}
                      <span className="w-5 shrink-0 select-none text-center font-bold">
                        {marker}
                      </span>
                      <span className="overflow-x-auto pr-3 whitespace-pre">{line.text}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <span className="font-mono text-[10.5px] text-[#9499A6]">
          {telemetry.pendingHunks === 0
            ? 'All hunks reviewed and ready to commit'
            : `${telemetry.pendingHunks} hunk(s) awaiting decision`}
        </span>

        <button
          type="button"
          onClick={handleCopyPatched}
          className="flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.8} />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
              <span>Copy Patched Output</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
