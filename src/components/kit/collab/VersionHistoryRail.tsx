import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCode2,
  GitCommitHorizontal,
  History,
  RotateCcw,
} from 'lucide-react';

export interface VersionFileChange {
  path: string;
  additions: number;
  deletions: number;
  kind: 'modified' | 'added';
}

export interface VersionCheckpoint {
  version: string;
  label: string;
  author: string;
  initials: string;
  authorColor: string;
  timestamp: string;
  sha: string;
  additions: number;
  deletions: number;
  notes: string;
  files: VersionFileChange[];
}

export interface VersionHistoryRailProps {
  /** Ordered list of revision checkpoints (newest first) */
  checkpoints?: VersionCheckpoint[];
  /** Initially inspected checkpoint version tag */
  defaultVersion?: string;
  /** Displays +add / -del diff stat pills on rail items and file rows */
  showDiffStats?: boolean;
  /** Uses tighter padding across the checkpoint timeline */
  compact?: boolean;
  /** Primary accent hex color for active checkpoint and restore actions */
  accentColor?: string;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

export const DEFAULT_VERSION_CHECKPOINTS: VersionCheckpoint[] = [
  {
    version: 'v2.4.6',
    label: 'Stabilize multiplayer cursor interpolation',
    author: 'Maya Kim',
    initials: 'MK',
    authorColor: '#3B82F6',
    timestamp: 'Today · 14:30',
    sha: '8c4a91f',
    additions: 148,
    deletions: 32,
    notes:
      'Added critical-damped frame interpolation for peer cursor trajectories and clamped dt <= 50ms.',
    files: [
      { path: 'collab/LiveCursorPresence.tsx', additions: 96, deletions: 18, kind: 'modified' },
      { path: 'collab/PresenceAvatarStack.tsx', additions: 52, deletions: 14, kind: 'modified' },
    ],
  },
  {
    version: 'v2.4.5',
    label: 'Add cascading RBAC hierarchy locks',
    author: 'Elena Novak',
    initials: 'EN',
    authorColor: '#F59E0B',
    timestamp: 'Today · 12:14',
    sha: '3d11b0c',
    additions: 112,
    deletions: 24,
    notes:
      'Enforced upward permission inheritance across Owner, Maintainer, Editor, and Viewer policies.',
    files: [
      { path: 'collab/PermissionMatrix.tsx', additions: 88, deletions: 24, kind: 'modified' },
      { path: 'policy/rbacSchema.ts', additions: 24, deletions: 0, kind: 'added' },
    ],
  },
  {
    version: 'v2.4.4',
    label: 'Bound spatial pin thread popovers',
    author: 'Sora Sato',
    initials: 'SR',
    authorColor: '#A855F7',
    timestamp: 'Yesterday · 19:05',
    sha: 'a90e53d',
    additions: 74,
    deletions: 19,
    notes:
      'Anchored comment pin threads to flip dynamically near right and bottom board boundaries.',
    files: [
      { path: 'collab/CommentPinBoard.tsx', additions: 74, deletions: 19, kind: 'modified' },
    ],
  },
  {
    version: 'v2.4.3',
    label: 'Wire collapsible stream metadata chips',
    author: 'Tariq Rahman',
    initials: 'TR',
    authorColor: '#22C55E',
    timestamp: 'Yesterday · 15:42',
    sha: '5f21c8e',
    additions: 63,
    deletions: 11,
    notes:
      'Introduced expandable payload drawers for commit SHAs, deployment POP regions, and reply threads.',
    files: [
      { path: 'collab/ActivityFeedStream.tsx', additions: 63, deletions: 11, kind: 'modified' },
    ],
  },
  {
    version: 'v2.4.2',
    label: 'Add unread and mention inbox filters',
    author: 'Devon Park',
    initials: 'DP',
    authorColor: '#06B6D4',
    timestamp: '2d ago · 11:20',
    sha: 'c47b19a',
    additions: 91,
    deletions: 28,
    notes:
      'Added segmented inbox filtering, one-click mark-all-read, and per-row archive actions.',
    files: [
      { path: 'collab/NotificationCenter.tsx', additions: 91, deletions: 28, kind: 'modified' },
    ],
  },
  {
    version: 'v2.4.1',
    label: 'Initial Wave 6 collaboration tokens',
    author: 'Maya Kim',
    initials: 'MK',
    authorColor: '#3B82F6',
    timestamp: '3d ago · 09:45',
    sha: '11a8d40',
    additions: 210,
    deletions: 0,
    notes:
      'Established dark operate-mode surface hierarchy, tabular counters, and monogram avatar specs.',
    files: [
      { path: 'tokens/collabPalette.ts', additions: 120, deletions: 0, kind: 'added' },
      { path: 'collab/ReactionPickerBar.tsx', additions: 90, deletions: 0, kind: 'added' },
    ],
  },
];

export const VersionHistoryRail: React.FC<VersionHistoryRailProps> = ({
  checkpoints = DEFAULT_VERSION_CHECKPOINTS,
  defaultVersion = 'v2.4.6',
  showDiffStats = true,
  compact = false,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const list = useMemo(
    () => (checkpoints.length > 0 ? checkpoints : DEFAULT_VERSION_CHECKPOINTS),
    [checkpoints],
  );
  const latestVersion = list[0]?.version ?? 'v2.4.6';

  const [selectedVersion, setSelectedVersion] = useState<string>(() =>
    list.some((c) => c.version === defaultVersion) ? defaultVersion : latestVersion,
  );
  const [activeVersion, setActiveVersion] = useState<string>(latestVersion);
  const [confirmRestoreFor, setConfirmRestoreFor] = useState<string | null>(null);
  const [restoredNotice, setRestoredNotice] = useState<string | null>(null);

  useEffect(() => {
    if (list.some((c) => c.version === defaultVersion)) {
      setSelectedVersion(defaultVersion);
      setConfirmRestoreFor(null);
    }
  }, [defaultVersion, list]);

  const selectedCheckpoint = useMemo(
    () => list.find((c) => c.version === selectedVersion) ?? list[0],
    [list, selectedVersion],
  );

  const handleSelectVersion = (version: string) => {
    setSelectedVersion(version);
    setConfirmRestoreFor(null);
  };

  const handleConfirmRestore = () => {
    if (!confirmRestoreFor) return;
    setActiveVersion(confirmRestoreFor);
    setRestoredNotice(`Workspace restored to ${confirmRestoreFor}`);
    setConfirmRestoreFor(null);
  };

  const handleResetToLatest = () => {
    setActiveVersion(latestVersion);
    setSelectedVersion(latestVersion);
    setConfirmRestoreFor(null);
    setRestoredNotice(null);
  };

  const isSelectedActive = selectedCheckpoint.version === activeVersion;

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-6 w-6 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <History className="h-3.5 w-3.5" strokeWidth={1.5} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] font-semibold tracking-tight text-[#ECEEF2]">
                Version Checkpoints
              </span>
              <span
                style={{
                  borderColor: `${accentColor}55`,
                  backgroundColor: `${accentColor}1A`,
                  color: accentColor,
                }}
                className="rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium"
              >
                HEAD: {activeVersion}
              </span>
            </div>
            <p className="font-mono text-[10px] text-[#636875]">
              Select any revision snapshot to inspect file diffs or roll back state
            </p>
          </div>
        </div>

        {activeVersion !== latestVersion && (
          <button
            type="button"
            onClick={handleResetToLatest}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
            <span>Return to {latestVersion}</span>
          </button>
        )}
      </div>

      {/* Restored Confirmation Banner */}
      {restoredNotice && (
        <div className="flex items-center justify-between gap-2 border-b border-[#22C55E]/30 bg-[#22C55E]/10 px-4 py-2 text-[11.5px] text-[#22C55E]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            <span className="font-medium">{restoredNotice}</span>
          </div>
          <span className="font-mono text-[10px] opacity-85">Snapshot active</span>
        </div>
      )}

      {/* Split Layout: Left Rail + Right Snapshot Inspector */}
      <div className="grid grid-cols-1 divide-y divide-[#1E2230] md:grid-cols-12 md:divide-x md:divide-y-0">
        {/* Revision Rail */}
        <div className="max-h-[340px] overflow-y-auto bg-[#0B0D12] p-3 md:col-span-5">
          <div className="relative space-y-1.5">
            {list.map((cp, idx) => {
              const isSelected = cp.version === selectedCheckpoint.version;
              const isLive = cp.version === activeVersion;
              const isLast = idx === list.length - 1;

              return (
                <div key={cp.version} className="relative flex gap-2.5">
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className="absolute left-[11px] top-6 -bottom-2.5 w-px bg-[#1E2230]"
                    />
                  )}

                  {/* Timeline Node Dot */}
                  <div className="relative z-10 mt-2.5 flex h-6 w-6 shrink-0 items-center justify-center">
                    <span
                      style={{
                        borderColor: isSelected || isLive ? accentColor : '#2A2F40',
                        backgroundColor: isLive ? accentColor : '#0F1117',
                      }}
                      className="h-2.5 w-2.5 rounded-full border-2 transition-colors"
                    />
                  </div>

                  {/* Checkpoint Row Button */}
                  <button
                    type="button"
                    onClick={() => handleSelectVersion(cp.version)}
                    style={
                      isSelected
                        ? { borderColor: `${accentColor}77`, backgroundColor: '#161922' }
                        : undefined
                    }
                    className={`min-w-0 flex-1 rounded-lg border text-left transition-colors cursor-pointer ${
                      compact ? 'px-2.5 py-2' : 'px-3 py-2.5'
                    } ${
                      isSelected
                        ? 'border-[#3B82F6]/60'
                        : 'border-[#1E2230] bg-[#0F1117] hover:border-[#2A2F40]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11.5px] font-semibold text-[#ECEEF2]">
                          {cp.version}
                        </span>
                        {isLive && (
                          <span className="rounded bg-[#22C55E]/15 px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase text-[#22C55E]">
                            Active
                          </span>
                        )}
                      </div>

                      {showDiffStats && (
                        <span className="inline-flex items-center gap-1 font-mono text-[9.5px] tabular-nums">
                          <span className="text-[#22C55E]">+{cp.additions}</span>
                          <span className="text-[#EF4444]">-{cp.deletions}</span>
                        </span>
                      )}
                    </div>

                    <p className="mt-1 truncate text-[11.5px] font-medium text-[#9499A6]">
                      {cp.label}
                    </p>

                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[10px] text-[#636875]">
                        <span
                          style={{ borderColor: `${cp.authorColor}55`, color: cp.authorColor }}
                          className="inline-flex h-4 w-4 items-center justify-center rounded-full border bg-[#161922] font-mono text-[8px] font-semibold"
                        >
                          {cp.initials}
                        </span>
                        <span>{cp.author}</span>
                      </span>
                      <span className="font-mono text-[9.5px] text-[#636875]">
                        {cp.timestamp}
                      </span>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Snapshot Inspector */}
        <div className="flex flex-col justify-between bg-[#0A0B0E] p-4 md:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[13px] font-semibold text-[#ECEEF2]">
                    {selectedCheckpoint.version}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[9.5px] text-[#9499A6]">
                    <GitCommitHorizontal className="h-3 w-3" strokeWidth={1.5} />
                    {selectedCheckpoint.sha}
                  </span>
                </div>
                <h4 className="mt-1 text-[13px] font-semibold text-[#ECEEF2]">
                  {selectedCheckpoint.label}
                </h4>
              </div>

              {showDiffStats && (
                <div className="flex items-center gap-1.5 font-mono text-[10.5px] tabular-nums">
                  <span className="rounded border border-[#22C55E]/30 bg-[#22C55E]/10 px-2 py-0.5 text-[#22C55E]">
                    +{selectedCheckpoint.additions}
                  </span>
                  <span className="rounded border border-[#EF4444]/30 bg-[#EF4444]/10 px-2 py-0.5 text-[#EF4444]">
                    -{selectedCheckpoint.deletions}
                  </span>
                </div>
              )}
            </div>

            <p className="mt-3 text-[12px] leading-relaxed text-[#9499A6]">
              {selectedCheckpoint.notes}
            </p>

            {/* Author & Time Row */}
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-[#1E2230] bg-[#0F1117] px-3 py-2 text-[11px]">
              <span
                style={{
                  borderColor: `${selectedCheckpoint.authorColor}55`,
                  color: selectedCheckpoint.authorColor,
                }}
                className="flex h-5 w-5 items-center justify-center rounded-full border bg-[#161922] font-mono text-[9px] font-semibold"
              >
                {selectedCheckpoint.initials}
              </span>
              <span className="font-medium text-[#ECEEF2]">{selectedCheckpoint.author}</span>
              <span className="text-[#636875]">committed snapshot</span>
              <span className="ml-auto font-mono text-[10px] text-[#636875]">
                {selectedCheckpoint.timestamp}
              </span>
            </div>

            {/* Changed Modules List */}
            <div className="mt-3 space-y-1.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#636875]">
                Snapshot Files ({selectedCheckpoint.files.length})
              </div>
              {selectedCheckpoint.files.map((file) => (
                <div
                  key={file.path}
                  className="flex items-center justify-between gap-2 rounded border border-[#1E2230] bg-[#0F1117] px-2.5 py-1.5"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <FileCode2 className="h-3.5 w-3.5 shrink-0 text-[#636875]" strokeWidth={1.5} />
                    <span className="truncate font-mono text-[11px] text-[#ECEEF2]">
                      {file.path}
                    </span>
                  </div>
                  {showDiffStats && (
                    <span className="shrink-0 font-mono text-[10px] tabular-nums">
                      <span className="text-[#22C55E]">+{file.additions}</span>
                      <span className="mx-1 text-[#636875]">/</span>
                      <span className="text-[#EF4444]">-{file.deletions}</span>
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Restore Action & Two-Step Confirmation */}
          <div className="mt-4 border-t border-[#1E2230] pt-3">
            {isSelectedActive ? (
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="inline-flex items-center gap-1.5 text-[#22C55E]">
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Currently mounted checkpoint</span>
                </span>
                <span className="font-mono text-[10px] text-[#636875]">
                  Select an older node to roll back
                </span>
              </div>
            ) : confirmRestoreFor === selectedCheckpoint.version ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3 py-2">
                <div className="flex items-center gap-2 text-[11.5px] text-[#ECEEF2]">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[#F59E0B]" strokeWidth={1.6} />
                  <span>
                    Restore workspace state to <strong>{selectedCheckpoint.version}</strong>?
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmRestoreFor(null)}
                    className="rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmRestore}
                    style={{ backgroundColor: accentColor }}
                    className="rounded px-2.5 py-1 text-[11px] font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
                  >
                    Confirm Restore
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] text-[#636875]">
                  Compare against {activeVersion}
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmRestoreFor(selectedCheckpoint.version)}
                  style={{ borderColor: `${accentColor}66` }}
                  className="inline-flex items-center gap-1.5 rounded-md border bg-[#161922] px-3 py-1.5 text-[11.5px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#1E2230] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
                  <span>Restore {selectedCheckpoint.version}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
