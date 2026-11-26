import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Eye,
  FileDiff,
  Gauge,
  Layers,
  MapPin,
  MessageSquare,
  Send,
  ShieldCheck,
} from 'lucide-react';

export type ArtifactViewMode = 'preview' | 'source' | 'diff';
export type ArtifactRevisionId = 'v1' | 'v2' | 'v3';

export interface ArtifactRevision {
  id: ArtifactRevisionId;
  label: string;
  timestamp: string;
  summary: string;
  source: string;
  diffFromPrev: { kind: 'context' | 'add' | 'remove'; text: string }[];
}

export interface ArtifactSplitPreviewProps {
  /** Initial panel view mode */
  defaultView?: ArtifactViewMode;
  /** Initial artifact revision tab */
  defaultRevision?: ArtifactRevisionId;
  /** Show the inline feedback pin note anchor inside the artifact surface */
  showFeedbackPin?: boolean;
  /** Primary highlight color for active mode tabs and gauge accent */
  accentColor?: string;
  /** Optional outer utility classes */
  className?: string;
}

const REVISIONS: ArtifactRevision[] = [
  {
    id: 'v1',
    label: 'v1 Draft',
    timestamp: '14:02',
    summary: 'Initial static token quota bar',
    source: `export function TokenQuotaWidget({ used = 6400, limit = 16000 }) {
  const pct = Math.min(100, Math.round((used / limit) * 100));
  return (
    <div className="rounded-lg border border-[#1E2230] bg-[#0B0D13] p-4">
      <div className="flex justify-between text-xs text-[#9499A6]">
        <span>Token Quota</span>
        <span>{pct}%</span>
      </div>
      <div className="mt-2 h-2 rounded bg-[#161922]">
        <div className="h-full rounded bg-[#3B82F6]" style={{ width: \`\${pct}%\` }} />
      </div>
    </div>
  );
}`,
    diffFromPrev: [
      { kind: 'context', text: '// Initial artifact generation (v1)' },
      { kind: 'add', text: 'export function TokenQuotaWidget({ used = 6400, limit = 16000 }) {' },
      { kind: 'add', text: '  const pct = Math.min(100, Math.round((used / limit) * 100));' },
      { kind: 'add', text: '  return <QuotaBar pct={pct} />;' },
      { kind: 'add', text: '}' },
    ],
  },
  {
    id: 'v2',
    label: 'v2 Segments',
    timestamp: '14:06',
    summary: 'Added System / RAG / Output breakdown & warning badge',
    source: `export function TokenQuotaWidget({ system = 1800, rag = 3400, out = 2900, limit = 16000 }) {
  const used = system + rag + out;
  const pct = Math.min(100, Math.round((used / limit) * 100));
  const warn = pct >= 80;
  return (
    <div className="rounded-lg border border-[#1E2230] bg-[#0B0D13] p-4">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#ECEEF2]">Token Budget Breakdown</span>
        <span className={warn ? 'text-[#F59E0B]' : 'text-[#22C55E]'}>{pct}% USED</span>
      </div>
      <div className="mt-2 flex h-2 gap-0.5 overflow-hidden rounded bg-[#161922]">
        <div style={{ width: \`\${(system / limit) * 100}%\` }} className="bg-[#3B82F6]" />
        <div style={{ width: \`\${(rag / limit) * 100}%\` }} className="bg-[#A78BFA]" />
        <div style={{ width: \`\${(out / limit) * 100}%\` }} className="bg-[#22C55E]" />
      </div>
    </div>
  );
}`,
    diffFromPrev: [
      { kind: 'remove', text: 'export function TokenQuotaWidget({ used = 6400, limit = 16000 }) {' },
      { kind: 'add', text: 'export function TokenQuotaWidget({ system = 1800, rag = 3400, out = 2900, limit = 16000 }) {' },
      { kind: 'add', text: '  const used = system + rag + out;' },
      { kind: 'context', text: '  const pct = Math.min(100, Math.round((used / limit) * 100));' },
      { kind: 'add', text: '  const warn = pct >= 80;' },
      { kind: 'remove', text: '  <div className="h-full rounded bg-[#3B82F6]" />' },
      { kind: 'add', text: '  {/* Segmented System + RAG + Output bars */}' },
    ],
  },
  {
    id: 'v3',
    label: 'v3 Guardrails',
    timestamp: '14:11',
    summary: 'Added interactive burst ceiling & finite clamp guard',
    source: `export function TokenQuotaWidget({ limit = 16000, burstCap = 12000 }) {
  const safeLimit = Number.isFinite(limit) ? Math.max(1000, limit) : 16000;
  const safeCap = Math.min(safeLimit, Math.max(1000, burstCap));
  const used = 10840;
  const pct = Math.min(100, Math.round((used / safeLimit) * 100));
  const overCap = used > safeCap;
  return (
    <div className="rounded-lg border border-[#1E2230] bg-[#0B0D13] p-4">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs text-[#ECEEF2]">Guarded Token Budget</span>
        <span className="font-mono text-[11px] tabular-nums">{used} / {safeLimit}</span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded bg-[#161922]">
        <div
          className={overCap ? 'h-full bg-[#F59E0B]' : 'h-full bg-[#3B82F6]'}
          style={{ width: \`\${pct}%\` }}
        />
      </div>
    </div>
  );
}`,
    diffFromPrev: [
      { kind: 'remove', text: 'export function TokenQuotaWidget({ system = 1800, rag = 3400, out = 2900, limit = 16000 }) {' },
      { kind: 'add', text: 'export function TokenQuotaWidget({ limit = 16000, burstCap = 12000 }) {' },
      { kind: 'add', text: '  const safeLimit = Number.isFinite(limit) ? Math.max(1000, limit) : 16000;' },
      { kind: 'add', text: '  const safeCap = Math.min(safeLimit, Math.max(1000, burstCap));' },
      { kind: 'add', text: '  const overCap = used > safeCap;' },
      { kind: 'context', text: '  return <GuardedBar pct={pct} overCap={overCap} />;' },
    ],
  },
];

export const ArtifactSplitPreview: React.FC<ArtifactSplitPreviewProps> = ({
  defaultView = 'preview',
  defaultRevision = 'v3',
  showFeedbackPin = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const [viewMode, setViewMode] = useState<ArtifactViewMode>(defaultView);
  const [revisionId, setRevisionId] = useState<ArtifactRevisionId>(defaultRevision);
  const [pinVisible, setPinVisible] = useState<boolean>(showFeedbackPin);
  const [pinOpen, setPinOpen] = useState<boolean>(true);
  const [pinNote, setPinNote] = useState<string>(
    'Clamp burst threshold >= 4,000 tok and pulse amber when usage crosses cap.',
  );
  const [pinDraft, setPinDraft] = useState<string>('');
  const [pinResolved, setPinResolved] = useState<boolean>(false);
  const [simUsedTokens, setSimUsedTokens] = useState<number>(10840);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    setViewMode(defaultView);
  }, [defaultView]);

  useEffect(() => {
    setRevisionId(defaultRevision);
  }, [defaultRevision]);

  useEffect(() => {
    setPinVisible(showFeedbackPin);
  }, [showFeedbackPin]);

  const activeRevision = useMemo(
    () => REVISIONS.find((r) => r.id === revisionId) ?? REVISIONS[2],
    [revisionId],
  );

  const handleCopy = async () => {
    const payload =
      viewMode === 'diff'
        ? activeRevision.diffFromPrev
            .map((l) => `${l.kind === 'add' ? '+' : l.kind === 'remove' ? '-' : ' '} ${l.text}`)
            .join('\n')
        : activeRevision.source;

    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleUpdatePin = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = pinDraft.trim();
    if (!trimmed) return;
    setPinNote(trimmed);
    setPinDraft('');
    setPinResolved(false);
  };

  const quotaLimit = 16000;
  const burstCap = 12000;
  const pct = Math.min(100, Math.round((simUsedTokens / quotaLimit) * 100));
  const overCap = simUsedTokens > burstCap;

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Layers className="h-3.5 w-3.5" strokeWidth={1.6} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[12.5px] font-semibold text-[#ECEEF2]">
                TokenQuotaWidget.tsx
              </span>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[9.5px] text-[#9499A6]">
                {activeRevision.label}
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              {activeRevision.summary} · updated {activeRevision.timestamp}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Tabs */}
          <div className="inline-flex items-center rounded-md border border-[#2A2F40] bg-[#161922] p-0.5 font-mono text-[10.5px]">
            {(
              [
                { id: 'preview', label: 'Preview', Icon: Eye },
                { id: 'source', label: 'Source', Icon: Code2 },
                { id: 'diff', label: 'Diff', Icon: FileDiff },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewMode(id)}
                  className={`flex items-center gap-1 rounded px-2 py-1 transition-colors cursor-pointer ${
                    active ? 'bg-[#0F1117] text-[#ECEEF2]' : 'text-[#636875] hover:text-[#9499A6]'
                  }`}
                >
                  <Icon
                    className="h-3 w-3"
                    style={active ? { color: accentColor } : undefined}
                    strokeWidth={1.6}
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.8} />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Revision Sub-Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0A0B0E] px-4 py-2">
        <div className="flex items-center gap-1.5 font-mono text-[10.5px]">
          <span className="mr-1 text-[#636875]">Revisions:</span>
          {REVISIONS.map((rev) => {
            const active = rev.id === revisionId;
            return (
              <button
                key={rev.id}
                type="button"
                onClick={() => setRevisionId(rev.id)}
                className={`rounded border px-2 py-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                    : 'border-[#1E2230] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                {rev.id}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setPinVisible((v) => !v)}
          className={`flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer ${
            pinVisible
              ? 'border-[#F59E0B]/45 bg-[#F59E0B]/12 text-[#FBBF24]'
              : 'border-[#2A2F40] bg-[#161922] text-[#9499A6]'
          }`}
        >
          <MapPin className="h-3 w-3" strokeWidth={1.6} />
          <span>{pinVisible ? 'Pin Active' : 'Show Pin'}</span>
        </button>
      </div>

      {/* Main Content Surface */}
      <div className="bg-[#0A0B0E] p-4">
        {viewMode === 'preview' && (
          <div className="space-y-3">
            {/* Rendered Artifact Micro-Widget */}
            <div className="relative rounded-xl border border-[#1E2230] bg-[#0F1117] p-4 shadow-inner">
              {pinVisible && (
                <button
                  type="button"
                  onClick={() => setPinOpen((o) => !o)}
                  aria-label="Toggle feedback pin note"
                  className="absolute top-3 right-3 flex items-center gap-1 rounded-full border border-[#F59E0B]/60 bg-[#F59E0B]/18 px-2 py-0.5 font-mono text-[9.5px] font-semibold text-[#FBBF24] transition-transform hover:scale-105 cursor-pointer"
                >
                  <MapPin className="h-2.5 w-2.5" strokeWidth={2} />
                  <span>Pin #1</span>
                </button>
              )}

              <div className="flex items-center gap-2">
                <Gauge className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.6} />
                <span className="font-mono text-[12px] font-semibold text-[#ECEEF2]">
                  {revisionId === 'v1'
                    ? 'Token Quota (Draft)'
                    : revisionId === 'v2'
                      ? 'Token Budget Breakdown'
                      : 'Guarded Token Budget'}
                </span>
              </div>

              {revisionId === 'v1' && (
                <div className="mt-3">
                  <div className="flex justify-between font-mono text-[11px] text-[#9499A6] tabular-nums">
                    <span>Used: 6,400 / 16,000 tok</span>
                    <span>40%</span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#161922]">
                    <div
                      className="h-full rounded-full"
                      style={{ width: '40%', backgroundColor: accentColor }}
                    />
                  </div>
                </div>
              )}

              {revisionId === 'v2' && (
                <div className="mt-3 space-y-2.5">
                  <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                    <span className="text-[#9499A6]">8,100 / 16,000 tok</span>
                    <span className="rounded bg-[#22C55E]/15 px-1.5 py-[1px] text-[10px] text-[#4ADE80]">
                      51% USED
                    </span>
                  </div>
                  <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-[#161922]">
                    <div style={{ width: '14%', backgroundColor: accentColor }} />
                    <div style={{ width: '22%', backgroundColor: '#A78BFA' }} />
                    <div style={{ width: '15%', backgroundColor: '#22C55E' }} />
                  </div>
                  <div className="flex flex-wrap gap-3 font-mono text-[10px] text-[#9499A6]">
                    <span>System 14%</span>
                    <span>RAG 22%</span>
                    <span>Output 15%</span>
                  </div>
                </div>
              )}

              {revisionId === 'v3' && (
                <div className="mt-3 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                    <span className="text-[#ECEEF2]">
                      {simUsedTokens.toLocaleString()} / {quotaLimit.toLocaleString()} tok
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded border px-1.5 py-[1px] text-[10px] font-semibold ${
                        overCap
                          ? 'border-[#F59E0B]/45 bg-[#F59E0B]/15 text-[#FBBF24]'
                          : 'border-[#22C55E]/40 bg-[#22C55E]/15 text-[#4ADE80]'
                      }`}
                    >
                      <ShieldCheck className="h-3 w-3" strokeWidth={1.7} />
                      {overCap ? `BURST ALERT (${pct}%)` : `SAFE (${pct}%)`}
                    </span>
                  </div>

                  <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[#161922]">
                    <div
                      className="h-full rounded-full transition-[width] duration-150"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: overCap ? '#F59E0B' : accentColor,
                      }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-[#ECEEF2]/80"
                      style={{ left: `${(burstCap / quotaLimit) * 100}%` }}
                      title="Burst threshold (12,000)"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <span className="font-mono text-[10px] text-[#636875]">
                      Test Load Simulation
                    </span>
                    <div className="flex items-center gap-1.5 font-mono text-[10px]">
                      {[6400, 10840, 14200].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setSimUsedTokens(val)}
                          className={`rounded border px-2 py-0.5 tabular-nums cursor-pointer ${
                            simUsedTokens === val
                              ? 'border-[#3B82F6] bg-[#192338] text-[#ECEEF2]'
                              : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                          }`}
                        >
                          {Math.round(val / 1000)}k
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Inline Feedback Pin Note Drawer */}
            {pinVisible && pinOpen && (
              <div className="rounded-lg border border-[#F59E0B]/35 bg-[#0F1117] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-[#FBBF24]">
                    <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>Inline Review Pin #1 · {activeRevision.id}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPinResolved((r) => !r)}
                    className={`rounded border px-2 py-0.5 font-mono text-[9.5px] cursor-pointer ${
                      pinResolved
                        ? 'border-[#22C55E]/40 bg-[#22C55E]/15 text-[#4ADE80]'
                        : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                    }`}
                  >
                    {pinResolved ? 'Resolved' : 'Mark Resolved'}
                  </button>
                </div>

                <p
                  className={`mt-1.5 text-[12px] ${
                    pinResolved ? 'text-[#636875] line-through' : 'text-[#ECEEF2]'
                  }`}
                >
                  {pinNote}
                </p>

                <form onSubmit={handleUpdatePin} className="mt-2.5 flex items-center gap-2">
                  <input
                    type="text"
                    value={pinDraft}
                    onChange={(e) => setPinDraft(e.target.value)}
                    placeholder="Update inline feedback note..."
                    aria-label="Update inline feedback note"
                    className="h-7 min-w-0 flex-1 rounded border border-[#1E2230] bg-[#0A0B0E] px-2.5 font-mono text-[11px] text-[#ECEEF2] placeholder-[#636875] outline-none focus:border-[#3B82F6]"
                  />
                  <button
                    type="submit"
                    className="flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#ECEEF2] hover:border-[#3B82F6] cursor-pointer"
                  >
                    <Send className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.6} />
                    <span>Pin</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {viewMode === 'source' && (
          <div className="max-h-72 overflow-auto rounded-lg border border-[#1E2230] bg-[#0F1117] py-2 font-mono text-[11px] leading-5">
            {activeRevision.source.split('\n').map((line, idx) => (
              <div key={idx} className="flex px-3 hover:bg-[#161922]/60">
                <span className="w-8 shrink-0 select-none text-right pr-3 text-[#636875] tabular-nums">
                  {idx + 1}
                </span>
                <span className="whitespace-pre text-[#ECEEF2]">{line}</span>
              </div>
            ))}
          </div>
        )}

        {viewMode === 'diff' && (
          <div className="max-h-72 overflow-auto rounded-lg border border-[#1E2230] bg-[#0F1117] py-2 font-mono text-[11px] leading-5">
            {activeRevision.diffFromPrev.map((line, idx) => {
              const cls =
                line.kind === 'add'
                  ? 'bg-[#22C55E]/12 text-[#86EFAC]'
                  : line.kind === 'remove'
                    ? 'bg-[#EF4444]/12 text-[#FCA5A5]'
                    : 'text-[#9499A6]';
              const prefix = line.kind === 'add' ? '+' : line.kind === 'remove' ? '-' : ' ';
              return (
                <div key={idx} className={`flex px-3 ${cls}`}>
                  <span className="w-5 shrink-0 select-none font-bold">{prefix}</span>
                  <span className="whitespace-pre">{line.text}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
