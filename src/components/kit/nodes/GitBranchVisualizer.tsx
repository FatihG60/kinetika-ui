import React, { useEffect, useMemo, useState } from 'react';
import { GitBranch, GitCommitHorizontal, GitMerge, RotateCcw } from 'lucide-react';

export interface GitCommitNode {
  id: string;
  hash: string;
  message: string;
  parents: string[];
  lane: number;
  branchHint: string;
  col: number;
}

export interface GitBranchRef {
  name: string;
  tipId: string;
  lane: number;
  color: string;
  merged?: boolean;
}

export interface GitBranchVisualizerProps {
  /** Vertical pixel spacing between parallel branch lanes */
  laneSpacing?: number;
  /** Displays short 7-character commit hashes beneath commit nodes */
  showHashes?: boolean;
  /** Uses tighter node radii and compact metadata badges */
  compactMode?: boolean;
  /** Primary accent hex color applied to the main lane and active HEAD badge */
  accentColor?: string;
  /** Incrementing key that resets the repository DAG to its initial branches */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

const LANE_COLORS = ['#3B82F6', '#22C55E', '#A78BFA', '#F59E0B'];
const BRANCH_NAMES = ['feat/hud', 'fix/dag', 'exp/flow', 'chore/cache'];
const COMMIT_MESSAGES = [
  'feat: wire port snap',
  'fix: clamp bezier tangent',
  'perf: memoize edge paths',
  'refactor: pure state step',
  'feat: add pulse shader',
  'test: verify dag merge',
  'chore: tighten token scale',
  'fix: guard finite coords',
];

function deterministicHash(index: number): string {
  let h = (index + 1) * 2654435761;
  h = ((h ^ (h >>> 15)) * 2246822519) >>> 0;
  return h.toString(16).padStart(7, '0').slice(0, 7);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function createInitialState(accentColor: string): {
  commits: GitCommitNode[];
  branches: GitBranchRef[];
  headBranch: string;
  selectedId: string;
} {
  return {
    commits: [
      {
        id: 'c0',
        hash: '7a1c04d',
        message: 'init: core graph runtime',
        parents: [],
        lane: 0,
        branchHint: 'main',
        col: 0,
      },
      {
        id: 'c1',
        hash: '3e8b91a',
        message: 'feat: cubic bezier wires',
        parents: ['c0'],
        lane: 0,
        branchHint: 'main',
        col: 1,
      },
      {
        id: 'c2',
        hash: '9f4d20e',
        message: 'feat: split node lanes',
        parents: ['c1'],
        lane: 1,
        branchHint: 'feat/nodes',
        col: 2,
      },
      {
        id: 'c3',
        hash: 'c12a88f',
        message: 'perf: cache layout rects',
        parents: ['c1'],
        lane: 0,
        branchHint: 'main',
        col: 3,
      },
      {
        id: 'c4',
        hash: 'e50b37c',
        message: 'feat: live pulse packets',
        parents: ['c2'],
        lane: 1,
        branchHint: 'feat/nodes',
        col: 4,
      },
    ],
    branches: [
      { name: 'main', tipId: 'c3', lane: 0, color: accentColor },
      { name: 'feat/nodes', tipId: 'c4', lane: 1, color: '#22C55E', merged: false },
    ],
    headBranch: 'feat/nodes',
    selectedId: 'c4',
  };
}

export const GitBranchVisualizer: React.FC<GitBranchVisualizerProps> = ({
  laneSpacing = 44,
  showHashes = true,
  compactMode = false,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeLaneSpacing = clamp(Number.isFinite(laneSpacing) ? laneSpacing : 44, 28, 60);

  const [repo, setRepo] = useState(() => createInitialState(accentColor));

  useEffect(() => {
    setRepo((prev) => ({
      ...prev,
      branches: prev.branches.map((b) => (b.lane === 0 ? { ...b, color: accentColor } : b)),
    }));
  }, [accentColor]);

  useEffect(() => {
    if (replayKey > 0) {
      setRepo(createInitialState(accentColor));
    }
  }, [replayKey, accentColor]);

  const maxLane = useMemo(
    () => Math.max(1, ...repo.commits.map((c) => c.lane), ...repo.branches.map((b) => b.lane)),
    [repo.commits, repo.branches],
  );

  const viewW = 680;
  const topPad = 74;
  const bottomPad = 54;
  const viewH = Math.max(200, topPad + maxLane * safeLaneSpacing + bottomPad);
  const leftPad = 52;
  const rightPad = 68;

  const commitPositions = useMemo(() => {
    const totalCols = Math.max(1, repo.commits.length - 1);
    const usableW = viewW - leftPad - rightPad;
    const stepX = Math.min(72, usableW / totalCols);
    const map = new Map<string, { x: number; y: number; color: string }>();

    for (let i = 0; i < repo.commits.length; i += 1) {
      const c = repo.commits[i];
      const x = leftPad + c.col * stepX;
      const y = topPad + c.lane * safeLaneSpacing;
      const color = c.lane === 0 ? accentColor : LANE_COLORS[c.lane % LANE_COLORS.length];
      map.set(c.id, { x, y, color });
    }
    return map;
  }, [repo.commits, safeLaneSpacing, accentColor]);

  const headRef = useMemo(
    () => repo.branches.find((b) => b.name === repo.headBranch) ?? repo.branches[0],
    [repo.branches, repo.headBranch],
  );

  const unmergedFeature = useMemo(() => {
    if (headRef && headRef.name !== 'main' && !headRef.merged) {
      return headRef;
    }
    return repo.branches.find((b) => b.name !== 'main' && !b.merged) ?? null;
  }, [headRef, repo.branches]);

  const canCommit = repo.commits.length < 13;
  const canBranch = repo.branches.length < 4 && repo.commits.length < 13;
  const canMerge = Boolean(unmergedFeature) && repo.commits.length < 13;

  const handleCommit = () => {
    if (!canCommit) return;
    setRepo((prev) => {
      const activeBranch =
        prev.branches.find((b) => b.name === prev.headBranch) ?? prev.branches[0];
      const nextIdx = prev.commits.length;
      const newId = `c${nextIdx}`;
      const newCommit: GitCommitNode = {
        id: newId,
        hash: deterministicHash(nextIdx + 17),
        message: COMMIT_MESSAGES[nextIdx % COMMIT_MESSAGES.length],
        parents: [activeBranch.tipId],
        lane: activeBranch.lane,
        branchHint: activeBranch.name,
        col: nextIdx,
      };
      return {
        ...prev,
        commits: [...prev.commits, newCommit],
        branches: prev.branches.map((b) =>
          b.name === activeBranch.name ? { ...b, tipId: newId, merged: false } : b,
        ),
        selectedId: newId,
      };
    });
  };

  const handleBranch = () => {
    if (!canBranch) return;
    setRepo((prev) => {
      const activeBranch =
        prev.branches.find((b) => b.name === prev.headBranch) ?? prev.branches[0];
      const usedLanes = new Set(prev.branches.map((b) => b.lane));
      let nextLane = 1;
      while (usedLanes.has(nextLane) && nextLane < 4) {
        nextLane += 1;
      }
      if (nextLane >= 4) return prev;

      const existingNames = new Set(prev.branches.map((b) => b.name));
      const newName =
        BRANCH_NAMES.find((n) => !existingNames.has(n)) ?? `feat/v${prev.branches.length + 1}`;
      const nextIdx = prev.commits.length;
      const newId = `c${nextIdx}`;

      const newCommit: GitCommitNode = {
        id: newId,
        hash: deterministicHash(nextIdx + 41),
        message: `branch: checkout ${newName}`,
        parents: [activeBranch.tipId],
        lane: nextLane,
        branchHint: newName,
        col: nextIdx,
      };

      const newBranch: GitBranchRef = {
        name: newName,
        tipId: newId,
        lane: nextLane,
        color: LANE_COLORS[nextLane % LANE_COLORS.length],
        merged: false,
      };

      return {
        ...prev,
        commits: [...prev.commits, newCommit],
        branches: [...prev.branches, newBranch],
        headBranch: newName,
        selectedId: newId,
      };
    });
  };

  const handleMerge = () => {
    if (!canMerge) return;
    setRepo((prev) => {
      const mainBranch = prev.branches.find((b) => b.name === 'main');
      const current = prev.branches.find((b) => b.name === prev.headBranch);
      const source =
        current && current.name !== 'main' && !current.merged
          ? current
          : prev.branches.find((b) => b.name !== 'main' && !b.merged);
      if (!mainBranch || !source) return prev;

      const nextIdx = prev.commits.length;
      const newId = `c${nextIdx}`;
      const mergeCommit: GitCommitNode = {
        id: newId,
        hash: deterministicHash(nextIdx + 89),
        message: `merge: ${source.name} into main`,
        parents: [mainBranch.tipId, source.tipId],
        lane: 0,
        branchHint: 'main',
        col: nextIdx,
      };

      return {
        ...prev,
        commits: [...prev.commits, mergeCommit],
        branches: prev.branches.map((b) => {
          if (b.name === 'main') return { ...b, tipId: newId };
          if (b.name === source.name) return { ...b, merged: true };
          return b;
        }),
        headBranch: 'main',
        selectedId: newId,
      };
    });
  };

  const handleReset = () => {
    setRepo(createInitialState(accentColor));
  };

  const selectedCommit =
    repo.commits.find((c) => c.id === repo.selectedId) ??
    repo.commits[repo.commits.length - 1];

  const nodeRadius = compactMode ? 6.5 : 8.5;

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <GitBranch className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Git Graph // Commit DAG
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!canCommit}
            onClick={handleCommit}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#363C50] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <GitCommitHorizontal className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.7} />
            <span>Commit</span>
          </button>

          <button
            type="button"
            disabled={!canBranch}
            onClick={handleBranch}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#363C50] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <GitBranch className="h-3 w-3 text-[#22C55E]" strokeWidth={1.7} />
            <span>Branch</span>
          </button>

          <button
            type="button"
            disabled={!canMerge}
            onClick={handleMerge}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#363C50] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <GitMerge className="h-3 w-3 text-[#A78BFA]" strokeWidth={1.7} />
            <span>Merge</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* SVG DAG Canvas */}
      <div className="w-full bg-[#0A0B0E] select-none">
        <svg
          viewBox={`0 0 ${viewW} ${viewH}`}
          className="block h-auto w-full"
          role="img"
          aria-label="Interactive Git commit branch and merge DAG"
        >
          <rect width={viewW} height={viewH} fill="#0A0B0E" />

          {/* Subtle Lane Guide Rails */}
          {Array.from({ length: maxLane + 1 }).map((_, laneIdx) => {
            const y = topPad + laneIdx * safeLaneSpacing;
            return (
              <line
                key={`rail-${laneIdx}`}
                x1={26}
                y1={y}
                x2={viewW - 22}
                y2={y}
                stroke="#141824"
                strokeWidth={1}
                strokeDasharray="3 5"
              />
            );
          })}

          {/* Parent -> Child Smooth Bezier Edges */}
          {repo.commits.map((commit) => {
            const childPos = commitPositions.get(commit.id);
            if (!childPos) return null;

            return commit.parents.map((pid, pIdx) => {
              const parentPos = commitPositions.get(pid);
              if (!parentPos) return null;

              const dx = Math.max(18, Math.abs(childPos.x - parentPos.x) * 0.52);
              const d =
                Math.abs(childPos.y - parentPos.y) < 0.5
                  ? `M ${parentPos.x} ${parentPos.y} L ${childPos.x} ${childPos.y}`
                  : `M ${parentPos.x} ${parentPos.y} C ${parentPos.x + dx} ${parentPos.y}, ${childPos.x - dx} ${childPos.y}, ${childPos.x} ${childPos.y}`;

              const edgeColor = pIdx === 1 ? parentPos.color : childPos.color;
              const isMergeEdge = pIdx === 1;

              return (
                <path
                  key={`${pid}->${commit.id}`}
                  d={d}
                  fill="none"
                  stroke={edgeColor}
                  strokeWidth={compactMode ? 2 : 2.4}
                  strokeOpacity={isMergeEdge ? 0.85 : 0.9}
                  strokeDasharray={isMergeEdge ? '4 3' : undefined}
                  strokeLinecap="round"
                />
              );
            });
          })}

          {/* Commit Nodes + Branch Pills */}
          {repo.commits.map((commit) => {
            const pos = commitPositions.get(commit.id);
            if (!pos) return null;

            const isSelected = commit.id === selectedCommit?.id;
            const isMerge = commit.parents.length > 1;
            const tipBranches = repo.branches.filter((b) => b.tipId === commit.id);

            return (
              <g
                key={commit.id}
                onClick={() => setRepo((prev) => ({ ...prev, selectedId: commit.id }))}
                style={{ cursor: 'pointer' }}
              >
                {isSelected && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={nodeRadius + 5}
                    fill="none"
                    stroke={pos.color}
                    strokeOpacity={0.45}
                    strokeWidth={1.5}
                  />
                )}

                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={nodeRadius}
                  fill="#0A0B0E"
                  stroke={pos.color}
                  strokeWidth={isSelected ? 2.8 : 2.2}
                />

                {isMerge ? (
                  <circle cx={pos.x} cy={pos.y} r={nodeRadius * 0.42} fill="#ECEEF2" />
                ) : (
                  <circle cx={pos.x} cy={pos.y} r={nodeRadius * 0.34} fill={pos.color} />
                )}

                {showHashes && (
                  <text
                    x={pos.x}
                    y={pos.y + nodeRadius + 14}
                    textAnchor="middle"
                    fill={isSelected ? '#ECEEF2' : '#636875'}
                    fontSize={compactMode ? '8' : '8.8'}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {commit.hash.slice(0, 5)}
                  </text>
                )}

                {/* Branch Pills & HEAD Badge above tip commits */}
                {tipBranches.map((br, bIdx) => {
                  const isHead = br.name === repo.headBranch;
                  const pillW = Math.max(54, br.name.length * 6.4 + (isHead ? 40 : 14));
                  const pillY = pos.y - nodeRadius - 26 - bIdx * 20;
                  const pillX = clamp(pos.x - pillW / 2, 10, viewW - pillW - 10);

                  return (
                    <g
                      key={br.name}
                      transform={`translate(${pillX}, ${pillY})`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setRepo((prev) => ({
                          ...prev,
                          headBranch: br.name,
                          selectedId: br.tipId,
                        }));
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <line
                        x1={clamp(pos.x - pillX, 8, pillW - 8)}
                        y1={17}
                        x2={clamp(pos.x - pillX, 8, pillW - 8)}
                        y2={25}
                        stroke={br.color}
                        strokeOpacity={0.65}
                        strokeWidth={1}
                      />
                      <rect
                        width={pillW}
                        height={17}
                        rx={4}
                        fill="#161922"
                        stroke={isHead ? br.color : '#2A2F40'}
                        strokeWidth={isHead ? 1.3 : 1}
                      />
                      {isHead && (
                        <>
                          <rect x={2} y={2} width={30} height={13} rx={2.5} fill={br.color} />
                          <text
                            x={17}
                            y={11.5}
                            textAnchor="middle"
                            fill="#0A0B0E"
                            fontSize="7.5"
                            fontWeight="800"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            HEAD
                          </text>
                        </>
                      )}
                      <text
                        x={isHead ? 37 : pillW / 2}
                        y={11.5}
                        textAnchor={isHead ? 'start' : 'middle'}
                        fill="#ECEEF2"
                        fontSize="8.5"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {br.name}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Commit Inspector & Branch Checkout Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2 font-mono text-[10.5px]">
          <span
            className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 tabular-nums"
            style={{
              color:
                selectedCommit.lane === 0
                  ? accentColor
                  : LANE_COLORS[selectedCommit.lane % LANE_COLORS.length],
            }}
          >
            {selectedCommit.hash}
          </span>
          <span className="truncate text-[#ECEEF2]">{selectedCommit.message}</span>
          {selectedCommit.parents.length > 1 && (
            <span className="rounded bg-[#A78BFA]/15 px-1.5 py-0.5 text-[9.5px] text-[#C4B5FD]">
              MERGE
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {repo.branches.map((br) => {
            const active = br.name === repo.headBranch;
            return (
              <button
                key={br.name}
                type="button"
                onClick={() =>
                  setRepo((prev) => ({
                    ...prev,
                    headBranch: br.name,
                    selectedId: br.tipId,
                  }))
                }
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#363C50] bg-[#161922] text-[#ECEEF2]'
                    : 'border-[#1E2230] bg-[#0F1117] text-[#636875] hover:text-[#9499A6]'
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: br.color }}
                />
                <span>{br.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
