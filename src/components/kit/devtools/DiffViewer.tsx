import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Columns2,
  Copy,
  FileCode2,
  ListTree,
  Rows2,
} from 'lucide-react';

export type DiffViewMode = 'unified' | 'split';

export type DiffLineType = 'context' | 'add' | 'del';

export interface DiffLine {
  type: DiffLineType;
  oldNumber?: number;
  newNumber?: number;
  content: string;
}

export interface DiffHunk {
  id: string;
  header: string;
  lines: DiffLine[];
}

export interface DiffViewerProps {
  /** Diff hunks to display */
  hunks?: DiffHunk[];
  /** Relative file path displayed in the header */
  fileName?: string;
  /** Base revision identifier */
  oldRevision?: string;
  /** Target revision identifier */
  newRevision?: string;
  /** Layout mode for rendering lines */
  viewMode?: DiffViewMode;
  /** Show old and new line number gutters */
  showLineNumbers?: boolean;
  /** Highlight changed tokens inline between paired removed/added lines */
  highlightInline?: boolean;
  /** Accent color for active toggles and indicators */
  accentColor?: string;
  /** Optional outer utility classes */
  className?: string;
}

export const DEFAULT_DIFF_HUNKS: DiffHunk[] = [
  {
    id: 'hunk-drain-config',
    header: '@@ -18,9 +18,13 @@ export interface UpstreamPoolConfig {',
    lines: [
      { type: 'context', oldNumber: 18, newNumber: 18, content: 'export interface UpstreamPoolConfig {' },
      { type: 'context', oldNumber: 19, newNumber: 19, content: '  region: string;' },
      { type: 'del', oldNumber: 20, content: '  drainTimeoutMs: number;' },
      { type: 'del', oldNumber: 21, content: '  maxIdleConnections: number;' },
      { type: 'add', newNumber: 20, content: '  gracefulDrainMs: number;' },
      { type: 'add', newNumber: 21, content: '  maxIdleSockets: number;' },
      { type: 'add', newNumber: 22, content: '  canaryWeightPct: number;' },
      { type: 'context', oldNumber: 22, newNumber: 23, content: '  strictTlsVerify: boolean;' },
      { type: 'context', oldNumber: 23, newNumber: 24, content: '}' },
    ],
  },
  {
    id: 'hunk-circuit-breaker',
    header: '@@ -44,10 +45,13 @@ export function resolveEdgeRoute(pool: UpstreamPoolConfig) {',
    lines: [
      { type: 'context', oldNumber: 44, newNumber: 45, content: 'export function resolveEdgeRoute(pool: UpstreamPoolConfig) {' },
      { type: 'del', oldNumber: 45, content: '  const timeout = Math.max(250, pool.drainTimeoutMs);' },
      { type: 'add', newNumber: 46, content: '  const timeout = Math.max(500, pool.gracefulDrainMs);' },
      { type: 'context', oldNumber: 46, newNumber: 47, content: '  const tlsMode = pool.strictTlsVerify ? "strict" : "relaxed";' },
      { type: 'del', oldNumber: 47, content: '  return { target: pool.region, timeout, tlsMode, poolSize: pool.maxIdleConnections };' },
      { type: 'add', newNumber: 48, content: '  const canary = Math.min(100, Math.max(0, pool.canaryWeightPct));' },
      { type: 'add', newNumber: 49, content: '  return { target: pool.region, timeout, tlsMode, canary, poolSize: pool.maxIdleSockets };' },
      { type: 'context', oldNumber: 48, newNumber: 50, content: '}' },
    ],
  },
];

interface InlineSegment {
  text: string;
  changed: boolean;
}

function tokenizeForInlineDiff(text: string): string[] {
  const tokens = text.match(/[A-Za-z0-9_]+|\s+|[^\sA-Za-z0-9_]+/g);
  return tokens ?? [text];
}

function computeInlineDiff(
  oldText: string,
  newText: string,
): { oldSegments: InlineSegment[]; newSegments: InlineSegment[] } {
  const a = tokenizeForInlineDiff(oldText);
  const b = tokenizeForInlineDiff(newText);

  if (a.length * b.length > 2500) {
    return {
      oldSegments: [{ text: oldText, changed: true }],
      newSegments: [{ text: newText, changed: true }],
    };
  }

  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const oldSegs: InlineSegment[] = [];
  const newSegs: InlineSegment[] = [];
  let i = 0;
  let j = 0;

  while (i < m && j < n) {
    if (a[i] === b[j]) {
      oldSegs.push({ text: a[i], changed: false });
      newSegs.push({ text: b[j], changed: false });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      oldSegs.push({ text: a[i], changed: true });
      i += 1;
    } else {
      newSegs.push({ text: b[j], changed: true });
      j += 1;
    }
  }

  while (i < m) {
    oldSegs.push({ text: a[i], changed: true });
    i += 1;
  }
  while (j < n) {
    newSegs.push({ text: b[j], changed: true });
    j += 1;
  }

  return { oldSegments: oldSegs, newSegments: newSegs };
}

interface PairedRow {
  left: DiffLine | null;
  right: DiffLine | null;
  leftInline?: InlineSegment[];
  rightInline?: InlineSegment[];
}

function buildHunkPresentation(hunk: DiffHunk, highlightInline: boolean) {
  const inlineMap = new Map<number, InlineSegment[]>();
  const pairedRows: PairedRow[] = [];

  let idx = 0;
  while (idx < hunk.lines.length) {
    const line = hunk.lines[idx];
    if (line.type === 'context') {
      pairedRows.push({ left: line, right: line });
      idx += 1;
      continue;
    }

    const delIndices: number[] = [];
    const addIndices: number[] = [];

    while (idx < hunk.lines.length && hunk.lines[idx].type === 'del') {
      delIndices.push(idx);
      idx += 1;
    }
    while (idx < hunk.lines.length && hunk.lines[idx].type === 'add') {
      addIndices.push(idx);
      idx += 1;
    }

    const maxBlock = Math.max(delIndices.length, addIndices.length);
    for (let k = 0; k < maxBlock; k += 1) {
      const delIdx = delIndices[k];
      const addIdx = addIndices[k];
      const leftLine = delIdx !== undefined ? hunk.lines[delIdx] : null;
      const rightLine = addIdx !== undefined ? hunk.lines[addIdx] : null;

      let leftInline: InlineSegment[] | undefined;
      let rightInline: InlineSegment[] | undefined;

      if (highlightInline && leftLine && rightLine) {
        const computed = computeInlineDiff(leftLine.content, rightLine.content);
        leftInline = computed.oldSegments;
        rightInline = computed.newSegments;
        inlineMap.set(delIdx, leftInline);
        inlineMap.set(addIdx, rightInline);
      }

      pairedRows.push({
        left: leftLine,
        right: rightLine,
        leftInline,
        rightInline,
      });
    }
  }

  return { inlineMap, pairedRows };
}

function renderHighlightedSegments(
  segments: InlineSegment[] | undefined,
  fallbackText: string,
  highlightClass: string,
) {
  if (!segments) {
    return <span>{fallbackText}</span>;
  }
  return (
    <>
      {segments.map((seg, idx) =>
        seg.changed ? (
          <span key={idx} className={`rounded-[2px] ${highlightClass}`}>
            {seg.text}
          </span>
        ) : (
          <span key={idx}>{seg.text}</span>
        ),
      )}
    </>
  );
}

export const DiffViewer: React.FC<DiffViewerProps> = ({
  hunks = DEFAULT_DIFF_HUNKS,
  fileName = 'src/runtime/edgeRouter.ts',
  oldRevision = 'rev-4820',
  newRevision = 'rev-4821',
  viewMode = 'unified',
  showLineNumbers = true,
  highlightInline = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeHunks = useMemo(() => (hunks.length > 0 ? hunks : DEFAULT_DIFF_HUNKS), [hunks]);
  const [activeMode, setActiveMode] = useState<DiffViewMode>(viewMode);
  const [collapsedHunks, setCollapsedHunks] = useState<Record<string, boolean>>({});
  const [copiedHunkId, setCopiedHunkId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setActiveMode(viewMode);
  }, [viewMode]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const stats = useMemo(() => {
    let additions = 0;
    let deletions = 0;
    for (const h of safeHunks) {
      for (const l of h.lines) {
        if (l.type === 'add') additions += 1;
        else if (l.type === 'del') deletions += 1;
      }
    }
    return { additions, deletions };
  }, [safeHunks]);

  const presentations = useMemo(
    () => safeHunks.map((h) => buildHunkPresentation(h, highlightInline)),
    [safeHunks, highlightInline],
  );

  const toggleHunk = useCallback((hunkId: string) => {
    setCollapsedHunks((prev) => ({ ...prev, [hunkId]: !prev[hunkId] }));
  }, []);

  const allCollapsed = safeHunks.every((h) => Boolean(collapsedHunks[h.id]));

  const toggleAllHunks = useCallback(() => {
    const nextValue = !allCollapsed;
    const nextState: Record<string, boolean> = {};
    for (const h of safeHunks) {
      nextState[h.id] = nextValue;
    }
    setCollapsedHunks(nextState);
  }, [allCollapsed, safeHunks]);

  const handleCopyHunk = useCallback(async (hunk: DiffHunk, e: React.MouseEvent) => {
    e.stopPropagation();
    const text = [
      hunk.header,
      ...hunk.lines.map((l) => {
        const prefix = l.type === 'add' ? '+' : l.type === 'del' ? '-' : ' ';
        return `${prefix}${l.content}`;
      }),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }

    setCopiedHunkId(hunk.id);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedHunkId(null);
    }, 1500);
  }, []);

  const totalChanged = Math.max(1, stats.additions + stats.deletions);
  const addBlocks = Math.round((stats.additions / totalChanged) * 5);
  const delBlocks = 5 - addBlocks;

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* File Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] bg-[#161922] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <FileCode2 className="h-4 w-4 shrink-0" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="truncate font-mono text-[12px] font-medium text-[#ECEEF2]">
            {fileName}
          </span>
          <span className="hidden sm:inline-flex items-center rounded border border-[#2A2F40] bg-[#0F1117] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6]">
            {oldRevision} -&gt; {newRevision}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Diff Stats */}
          <div className="flex items-center gap-1.5 rounded border border-[#2A2F40] bg-[#0F1117] px-2 py-1 font-mono text-[11px] tabular-nums">
            <span className="text-[#22C55E]">+{stats.additions}</span>
            <span className="text-[#636875]">/</span>
            <span className="text-[#F87171]">-{stats.deletions}</span>
            <span className="ml-1 hidden sm:inline-flex items-center gap-0.5" aria-hidden="true">
              {Array.from({ length: addBlocks }).map((_, i) => (
                <span key={`a-${i}`} className="h-2 w-2 rounded-[1px] bg-[#22C55E]" />
              ))}
              {Array.from({ length: delBlocks }).map((_, i) => (
                <span key={`d-${i}`} className="h-2 w-2 rounded-[1px] bg-[#EF4444]" />
              ))}
            </span>
          </div>

          {/* Collapse/Expand All */}
          <button
            type="button"
            onClick={toggleAllHunks}
            className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#0F1117] px-2 text-[11px] font-medium text-[#9499A6] transition-colors hover:border-[#3B82F6]/60 hover:text-[#ECEEF2] cursor-pointer"
          >
            <ListTree className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{allCollapsed ? 'Expand' : 'Collapse'}</span>
          </button>

          {/* Unified / Split Toggle */}
          <div className="inline-flex h-7 items-center rounded border border-[#2A2F40] bg-[#0A0B0E] p-0.5">
            <button
              type="button"
              onClick={() => setActiveMode('unified')}
              className={`inline-flex h-full items-center gap-1 rounded-[4px] px-2 text-[11px] font-medium transition-colors cursor-pointer ${
                activeMode === 'unified'
                  ? 'bg-[#1E2230] text-[#ECEEF2]'
                  : 'text-[#636875] hover:text-[#9499A6]'
              }`}
            >
              <Rows2 className="h-3 w-3" strokeWidth={1.6} />
              <span>Unified</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('split')}
              className={`inline-flex h-full items-center gap-1 rounded-[4px] px-2 text-[11px] font-medium transition-colors cursor-pointer ${
                activeMode === 'split'
                  ? 'bg-[#1E2230] text-[#ECEEF2]'
                  : 'text-[#636875] hover:text-[#9499A6]'
              }`}
            >
              <Columns2 className="h-3 w-3" strokeWidth={1.6} />
              <span>Split</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hunks Body */}
      <div className="divide-y divide-[#1E2230]">
        {safeHunks.map((hunk, hunkIndex) => {
          const isCollapsed = Boolean(collapsedHunks[hunk.id]);
          const presentation = presentations[hunkIndex];
          const hunkAdds = hunk.lines.filter((l) => l.type === 'add').length;
          const hunkDels = hunk.lines.filter((l) => l.type === 'del').length;
          const isCopied = copiedHunkId === hunk.id;

          return (
            <div key={hunk.id} className="bg-[#0A0B0E]">
              {/* Collapsible Hunk Header */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => toggleHunk(hunk.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleHunk(hunk.id);
                  }
                }}
                aria-expanded={!isCollapsed}
                className="flex items-center justify-between gap-2 bg-[#12151E] px-3 py-1.5 text-left transition-colors hover:bg-[#161922] cursor-pointer select-none"
              >
                <div className="flex min-w-0 items-center gap-2">
                  {isCollapsed ? (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9499A6]" strokeWidth={1.6} />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#9499A6]" strokeWidth={1.6} />
                  )}
                  <span className="truncate font-mono text-[11px] text-[#9499A6]">
                    {hunk.header}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
                    +{hunkAdds} -{hunkDels}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => handleCopyHunk(hunk, e)}
                    className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.75} />
                        <span className="text-[#22C55E]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
                        <span>Copy Hunk</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {!isCollapsed && (
                <div className="overflow-x-auto font-mono text-[11.5px] leading-[1.65]">
                  {activeMode === 'unified' ? (
                    <div className="min-w-[460px]">
                      {hunk.lines.map((line, lineIdx) => {
                        const rowBg =
                          line.type === 'add'
                            ? 'bg-[#22C55E]/[0.08]'
                            : line.type === 'del'
                              ? 'bg-[#EF4444]/[0.08]'
                              : 'bg-transparent hover:bg-[#161922]/60';
                        const gutterText =
                          line.type === 'add'
                            ? 'text-[#22C55E]'
                            : line.type === 'del'
                              ? 'text-[#F87171]'
                              : 'text-[#636875]';
                        const marker =
                          line.type === 'add' ? '+' : line.type === 'del' ? '-' : ' ';
                        const inlineSegments = presentation.inlineMap.get(lineIdx);
                        const inlineClass =
                          line.type === 'add'
                            ? 'bg-[#22C55E]/25 text-[#DCFCE7]'
                            : 'bg-[#EF4444]/25 text-[#FEE2E2]';

                        return (
                          <div
                            key={`${hunk.id}-u-${lineIdx}`}
                            className={`flex items-stretch ${rowBg}`}
                          >
                            {showLineNumbers && (
                              <div className="flex shrink-0 select-none border-r border-[#1E2230] text-[10.5px] tabular-nums text-[#636875]">
                                <span className="w-9 px-1.5 text-right">
                                  {line.oldNumber ?? ''}
                                </span>
                                <span className="w-9 border-l border-[#1E2230]/70 px-1.5 text-right">
                                  {line.newNumber ?? ''}
                                </span>
                              </div>
                            )}
                            <span
                              className={`w-6 shrink-0 select-none text-center font-semibold ${gutterText}`}
                            >
                              {marker}
                            </span>
                            <pre className="m-0 flex-1 whitespace-pre pr-4 text-[#ECEEF2]">
                              {renderHighlightedSegments(inlineSegments, line.content, inlineClass)}
                            </pre>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="min-w-[580px] divide-y divide-[#1E2230]/40">
                      {presentation.pairedRows.map((pair, pairIdx) => (
                        <div
                          key={`${hunk.id}-s-${pairIdx}`}
                          className="grid grid-cols-2 divide-x divide-[#1E2230]"
                        >
                          {/* Left (Old) */}
                          <div
                            className={`flex min-w-0 items-stretch ${
                              pair.left?.type === 'del'
                                ? 'bg-[#EF4444]/[0.08]'
                                : pair.left === null
                                  ? 'bg-[#0D0F15]'
                                  : 'bg-transparent'
                            }`}
                          >
                            {showLineNumbers && (
                              <span className="w-9 shrink-0 select-none border-r border-[#1E2230] px-1.5 text-right text-[10.5px] tabular-nums text-[#636875]">
                                {pair.left?.oldNumber ?? ''}
                              </span>
                            )}
                            <span
                              className={`w-5 shrink-0 select-none text-center ${
                                pair.left?.type === 'del' ? 'text-[#F87171]' : 'text-[#636875]'
                              }`}
                            >
                              {pair.left?.type === 'del' ? '-' : ' '}
                            </span>
                            <pre className="m-0 min-w-0 flex-1 overflow-x-auto whitespace-pre pr-2 text-[#ECEEF2]">
                              {pair.left
                                ? renderHighlightedSegments(
                                    pair.leftInline,
                                    pair.left.content,
                                    'bg-[#EF4444]/25 text-[#FEE2E2]',
                                  )
                                : ''}
                            </pre>
                          </div>

                          {/* Right (New) */}
                          <div
                            className={`flex min-w-0 items-stretch ${
                              pair.right?.type === 'add'
                                ? 'bg-[#22C55E]/[0.08]'
                                : pair.right === null
                                  ? 'bg-[#0D0F15]'
                                  : 'bg-transparent'
                            }`}
                          >
                            {showLineNumbers && (
                              <span className="w-9 shrink-0 select-none border-r border-[#1E2230] px-1.5 text-right text-[10.5px] tabular-nums text-[#636875]">
                                {pair.right?.newNumber ?? ''}
                              </span>
                            )}
                            <span
                              className={`w-5 shrink-0 select-none text-center ${
                                pair.right?.type === 'add' ? 'text-[#22C55E]' : 'text-[#636875]'
                              }`}
                            >
                              {pair.right?.type === 'add' ? '+' : ' '}
                            </span>
                            <pre className="m-0 min-w-0 flex-1 overflow-x-auto whitespace-pre pr-2 text-[#ECEEF2]">
                              {pair.right
                                ? renderHighlightedSegments(
                                    pair.rightInline,
                                    pair.right.content,
                                    'bg-[#22C55E]/25 text-[#DCFCE7]',
                                  )
                                : ''}
                            </pre>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
