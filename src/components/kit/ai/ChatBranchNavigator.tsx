import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  GitFork,
  RotateCcw,
  Sparkles,
  User,
} from 'lucide-react';

export interface ChatBranchNode {
  /** Unique identifier for this message node */
  id: string;
  /** Parent message ID, or null for the root prompt */
  parentId: string | null;
  /** Speaker role for this turn */
  role: 'user' | 'assistant';
  /** Short title shown in the topology minimap tooltip */
  label: string;
  /** Optional model identifier for assistant turns */
  model?: string;
  /** Token count associated with this turn */
  tokens: number;
  /** Optional response latency in milliseconds */
  latencyMs?: number;
  /** Full message content */
  content: string;
  /** Ordered child node IDs branching from this message */
  childrenIds: string[];
}

export interface ChatBranchNavigatorProps {
  /** Initial branch index (1-based) at the root fork point */
  initialBranch?: number;
  /** Show the interactive SVG branch topology minimap */
  showMinimap?: boolean;
  /** Use condensed vertical padding inside message cards */
  compactMode?: boolean;
  /** Primary highlight color for active branch path and selection */
  accentColor?: string;
  /** Callback fired when the active branch path changes */
  onBranchSelect?: (nodeId: string, pathIds: string[]) => void;
  /** Callback fired when the user forks an assistant response */
  onFork?: (parentId: string, newNodeId: string) => void;
  /** Optional outer utility classes */
  className?: string;
}

const INITIAL_TREE: Record<string, ChatBranchNode> = {
  'u-root': {
    id: 'u-root',
    parentId: null,
    role: 'user',
    label: 'Backpressure Prompt',
    tokens: 34,
    content:
      'Design a WebSocket backpressure guard that prevents unbounded heap growth when slow consumers stall.',
    childrenIds: ['a-ring', 'a-watermark', 'a-coalesce'],
  },
  'a-ring': {
    id: 'a-ring',
    parentId: 'u-root',
    role: 'assistant',
    label: 'Ring Buffer Drop',
    model: 'Claude 3.7 Sonnet',
    tokens: 148,
    latencyMs: 410,
    content:
      'Use a fixed-capacity ring buffer per socket (cap = 256 frames). When bufferedAmount exceeds 64 KB, overwrite the oldest telemetry frame and emit a sequence gap header so clients resync cleanly.',
    childrenIds: ['u-ring-follow'],
  },
  'a-watermark': {
    id: 'a-watermark',
    parentId: 'u-root',
    role: 'assistant',
    label: 'High-Water Pause',
    model: 'GPT-4.1',
    tokens: 162,
    latencyMs: 385,
    content:
      'Enforce dual-threshold high/low watermarks on socket.bufferedAmount (128 KB / 32 KB). Pause upstream producer subscriptions on breach and resume only once drain lowers queue depth below the low watermark.',
    childrenIds: ['u-water-follow'],
  },
  'a-coalesce': {
    id: 'a-coalesce',
    parentId: 'u-root',
    role: 'assistant',
    label: 'Priority Coalesce',
    model: 'Gemini 2.5 Pro',
    tokens: 174,
    latencyMs: 340,
    content:
      'Partition outbound messages into state-snapshot and delta lanes. Under congestion, coalesce intermediate state updates by key while preserving ordered control frames.',
    childrenIds: [],
  },
  'u-ring-follow': {
    id: 'u-ring-follow',
    parentId: 'a-ring',
    role: 'user',
    label: 'Verify Gap Header',
    tokens: 22,
    content: 'How should the client detect dropped frames from the sequence gap header?',
    childrenIds: ['a-ring-seq', 'a-ring-ack'],
  },
  'a-ring-seq': {
    id: 'a-ring-seq',
    parentId: 'u-ring-follow',
    role: 'assistant',
    label: 'Monotonic Seq Check',
    model: 'Claude 3.7 Sonnet',
    tokens: 118,
    latencyMs: 295,
    content:
      'Compare incoming frame.seq against lastSeq + 1. Any delta > 1 triggers a lightweight snapshot pull while discarding stale intermediate deltas.',
    childrenIds: [],
  },
  'a-ring-ack': {
    id: 'a-ring-ack',
    parentId: 'u-ring-follow',
    role: 'assistant',
    label: 'Windowed Credit Ack',
    model: 'Claude 3.7 Sonnet',
    tokens: 126,
    latencyMs: 320,
    content:
      'Attach explicit credit grants inside client heartbeats so the server adjusts burst window size dynamically without dropping keyframes.',
    childrenIds: [],
  },
  'u-water-follow': {
    id: 'u-water-follow',
    parentId: 'a-watermark',
    role: 'user',
    label: 'Drain Timeout',
    tokens: 26,
    content: 'Add a graceful close timeout if a stalled socket stays above high-water for over 8s.',
    childrenIds: ['a-water-close'],
  },
  'a-water-close': {
    id: 'a-water-close',
    parentId: 'u-water-follow',
    role: 'assistant',
    label: 'Graceful Close 1008',
    model: 'GPT-4.1',
    tokens: 138,
    latencyMs: 310,
    content:
      'Start an 8,000ms watchdog timer when highWaterEnteredAt is set. Clear it on drain; on expiry, send close code 1008 (Policy Violation: slow consumer) and destroy the transport.',
    childrenIds: [],
  },
};

const FORK_SYNTHESIS_POOL = [
  {
    label: 'Token Bucket Pacer',
    model: 'DeepSeek R1',
    tokens: 154,
    latencyMs: 365,
    content:
      'Attach a per-connection token bucket (burst 32 KB, refill 16 KB/s) ahead of ws.send(). Slow readers naturally throttle upstream batch generation without abrupt disconnects.',
  },
  {
    label: 'Shared Slab Pool',
    model: 'Claude 3.7 Sonnet',
    tokens: 142,
    latencyMs: 330,
    content:
      'Reference-count serialized Uint8Array slabs across fan-out sockets and cap per-peer queue slots at 64 references, bounding total server memory to O(slabs) instead of O(clients * frames).',
  },
  {
    label: 'Adaptive Compression',
    model: 'GPT-4.1',
    tokens: 168,
    latencyMs: 390,
    content:
      'Switch slow peers to LZ4 batch framing when RTT exceeds 250ms, trading 1.2ms CPU per batch to cut wire queue pressure by 62% during transient spikes.',
  },
];

interface PositionedNode {
  node: ChatBranchNode;
  depth: number;
  x: number;
  y: number;
}

interface LayoutEdge {
  fromId: string;
  toId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function buildInitialActiveMap(branchNumber: number): Record<string, string> {
  const rootChildren = INITIAL_TREE['u-root'].childrenIds;
  const idx = Math.max(0, Math.min(rootChildren.length - 1, Math.round(branchNumber) - 1));
  return {
    'u-root': rootChildren[idx],
    'u-ring-follow': 'a-ring-seq',
    'u-water-follow': 'a-water-close',
  };
}

function getActivePath(
  nodes: Record<string, ChatBranchNode>,
  activeChildMap: Record<string, string>,
  rootId: string,
): ChatBranchNode[] {
  const path: ChatBranchNode[] = [];
  const visited = new Set<string>();
  let current: ChatBranchNode | undefined = nodes[rootId];

  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    path.push(current);
    if (current.childrenIds.length === 0) break;
    const preferred: string | undefined = activeChildMap[current.id];
    const nextId: string =
      preferred && current.childrenIds.includes(preferred) ? preferred : current.childrenIds[0];
    current = nodes[nextId];
  }
  return path;
}

function layoutTopology(
  nodes: Record<string, ChatBranchNode>,
  rootId: string,
): {
  positioned: Record<string, PositionedNode>;
  edges: LayoutEdge[];
  width: number;
  height: number;
} {
  const leafCounts: Record<string, number> = {};
  const depths: Record<string, number> = {};

  const countLeaves = (id: string, depth: number): number => {
    depths[id] = depth;
    const node = nodes[id];
    if (!node || node.childrenIds.length === 0) {
      leafCounts[id] = 1;
      return 1;
    }
    let sum = 0;
    for (const cid of node.childrenIds) {
      sum += countLeaves(cid, depth + 1);
    }
    leafCounts[id] = Math.max(1, sum);
    return leafCounts[id];
  };

  countLeaves(rootId, 0);

  const colGap = 112;
  const rowGap = 36;
  const padX = 36;
  const padY = 24;

  const positioned: Record<string, PositionedNode> = {};
  const edges: LayoutEdge[] = [];
  let maxDepth = 0;

  const place = (id: string, rowStart: number) => {
    const node = nodes[id];
    if (!node) return;
    const depth = depths[id] ?? 0;
    maxDepth = Math.max(maxDepth, depth);
    const span = leafCounts[id] ?? 1;
    const rowCenter = rowStart + (span - 1) / 2;
    const x = padX + depth * colGap;
    const y = padY + rowCenter * rowGap;
    positioned[id] = { node, depth, x, y };

    let cursor = rowStart;
    for (const cid of node.childrenIds) {
      place(cid, cursor);
      const childPos = positioned[cid];
      if (childPos) {
        edges.push({
          fromId: id,
          toId: cid,
          x1: x,
          y1: y,
          x2: childPos.x,
          y2: childPos.y,
        });
      }
      cursor += leafCounts[cid] ?? 1;
    }
  };

  place(rootId, 0);

  const totalLeaves = leafCounts[rootId] ?? 1;
  const width = Math.max(360, padX * 2 + maxDepth * colGap + 36);
  const height = Math.max(108, padY * 2 + (totalLeaves - 1) * rowGap);

  return { positioned, edges, width, height };
}

export const ChatBranchNavigator: React.FC<ChatBranchNavigatorProps> = ({
  initialBranch = 2,
  showMinimap = true,
  compactMode = false,
  accentColor = '#3B82F6',
  onBranchSelect,
  onFork,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const safeInitialBranch = Number.isFinite(initialBranch)
    ? Math.max(1, Math.min(3, Math.round(initialBranch)))
    : 2;

  const [nodes, setNodes] = useState<Record<string, ChatBranchNode>>(INITIAL_TREE);
  const [activeChildMap, setActiveChildMap] = useState<Record<string, string>>(() =>
    buildInitialActiveMap(safeInitialBranch),
  );
  const [focusedId, setFocusedId] = useState<string>(
    () => INITIAL_TREE['u-root'].childrenIds[safeInitialBranch - 1] ?? 'a-watermark',
  );
  const [hoveredSvgId, setHoveredSvgId] = useState<string | null>(null);
  const [forkCounter, setForkCounter] = useState<number>(0);

  const prevInitialBranchRef = useRef<number>(safeInitialBranch);
  useEffect(() => {
    if (prevInitialBranchRef.current !== safeInitialBranch) {
      prevInitialBranchRef.current = safeInitialBranch;
      const rootChildren = nodes['u-root']?.childrenIds ?? INITIAL_TREE['u-root'].childrenIds;
      const targetId = rootChildren[safeInitialBranch - 1] ?? rootChildren[0];
      if (targetId) {
        setActiveChildMap((prev) => ({ ...prev, 'u-root': targetId }));
        setFocusedId(targetId);
      }
    }
  }, [safeInitialBranch, nodes]);

  const activePath = useMemo(
    () => getActivePath(nodes, activeChildMap, 'u-root'),
    [nodes, activeChildMap],
  );

  const activePathSet = useMemo(() => new Set(activePath.map((n) => n.id)), [activePath]);

  const activeEdgeSet = useMemo(() => {
    const set = new Set<string>();
    for (let i = 0; i < activePath.length - 1; i++) {
      set.add(`${activePath[i].id}->${activePath[i + 1].id}`);
    }
    return set;
  }, [activePath]);

  const topology = useMemo(() => layoutTopology(nodes, 'u-root'), [nodes]);

  const totalNodes = Object.keys(nodes).length;
  const totalLeaves = useMemo(
    () => Object.values(nodes).filter((n) => n.childrenIds.length === 0).length,
    [nodes],
  );

  const selectNodeAndPath = (targetId: string) => {
    const nextMap = { ...activeChildMap };
    let curr: ChatBranchNode | undefined = nodes[targetId];
    while (curr && curr.parentId) {
      nextMap[curr.parentId] = curr.id;
      curr = nodes[curr.parentId];
    }
    setActiveChildMap(nextMap);
    setFocusedId(targetId);
    const nextPath = getActivePath(nodes, nextMap, 'u-root').map((n) => n.id);
    onBranchSelect?.(targetId, nextPath);
  };

  const stepSibling = (node: ChatBranchNode, delta: -1 | 1) => {
    if (!node.parentId) return;
    const parent = nodes[node.parentId];
    if (!parent || parent.childrenIds.length <= 1) return;
    const idx = parent.childrenIds.indexOf(node.id);
    if (idx === -1) return;
    const nextIdx = (idx + delta + parent.childrenIds.length) % parent.childrenIds.length;
    const nextSiblingId = parent.childrenIds[nextIdx];
    const nextMap = { ...activeChildMap, [parent.id]: nextSiblingId };
    setActiveChildMap(nextMap);
    setFocusedId(nextSiblingId);
    const nextPath = getActivePath(nodes, nextMap, 'u-root').map((n) => n.id);
    onBranchSelect?.(nextSiblingId, nextPath);
  };

  const handleForkResponse = (node: ChatBranchNode) => {
    if (!node.parentId) return;
    const parent = nodes[node.parentId];
    if (!parent) return;

    const template = FORK_SYNTHESIS_POOL[forkCounter % FORK_SYNTHESIS_POOL.length];
    const newId = `fork-${forkCounter + 1}`;
    const nextNode: ChatBranchNode = {
      id: newId,
      parentId: parent.id,
      role: 'assistant',
      label: template.label,
      model: template.model,
      tokens: template.tokens,
      latencyMs: template.latencyMs,
      content: template.content,
      childrenIds: [],
    };

    const nextNodes: Record<string, ChatBranchNode> = {
      ...nodes,
      [parent.id]: {
        ...parent,
        childrenIds: [...parent.childrenIds, newId],
      },
      [newId]: nextNode,
    };
    const nextMap: Record<string, string> = {
      ...activeChildMap,
      [parent.id]: newId,
    };

    setNodes(nextNodes);
    setActiveChildMap(nextMap);
    setFocusedId(newId);
    setForkCounter(forkCounter + 1);
    onFork?.(parent.id, newId);
    const nextPath = getActivePath(nextNodes, nextMap, 'u-root').map((n) => n.id);
    onBranchSelect?.(newId, nextPath);
  };

  const handleReset = () => {
    setNodes(INITIAL_TREE);
    const baseMap = buildInitialActiveMap(safeInitialBranch);
    setActiveChildMap(baseMap);
    const rootChildren = INITIAL_TREE['u-root'].childrenIds;
    setFocusedId(rootChildren[safeInitialBranch - 1] ?? 'a-watermark');
    setForkCounter(0);
  };

  const inspectedNode = nodes[hoveredSvgId ?? focusedId] ?? activePath[activePath.length - 1];

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <GitBranch className="h-3.5 w-3.5" strokeWidth={1.6} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Chat Branch Navigator
              </span>
              <span className="rounded-full border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] text-[#9499A6] tabular-nums">
                {totalLeaves} branches · {totalNodes} nodes
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Switch sibling responses or fork any assistant turn into a new tree branch
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          disabled={forkCounter === 0}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
          <span>Reset Tree</span>
        </button>
      </div>

      {/* Interactive SVG Topology Minimap */}
      {showMinimap && (
        <div className="border-b border-[#1E2230] bg-[#0A0B0E] px-4 py-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#636875]">
              Branch Topology Minimap
            </span>
            {inspectedNode && (
              <div className="flex items-center gap-2 font-mono text-[10.5px] text-[#9499A6] tabular-nums">
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
                <span className="text-[#ECEEF2]">{inspectedNode.label}</span>
                <span>· {inspectedNode.tokens} tok</span>
              </div>
            )}
          </div>

          <div className="overflow-x-auto rounded-lg border border-[#1E2230] bg-[#0F1117]/90">
            <svg
              viewBox={`0 0 ${topology.width} ${topology.height}`}
              className="h-28 w-full min-w-[340px] select-none"
              role="img"
              aria-label="Conversation branch topology graph"
            >
              <defs>
                <filter id={`glow-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Edges */}
              {topology.edges.map((edge) => {
                const isEdgeActive = activeEdgeSet.has(`${edge.fromId}->${edge.toId}`);
                const mx = (edge.x1 + edge.x2) / 2;
                const d = `M ${edge.x1} ${edge.y1} C ${mx} ${edge.y1}, ${mx} ${edge.y2}, ${edge.x2} ${edge.y2}`;
                return (
                  <path
                    key={`${edge.fromId}-${edge.toId}`}
                    d={d}
                    fill="none"
                    stroke={isEdgeActive ? accentColor : '#2A2F40'}
                    strokeWidth={isEdgeActive ? 2.2 : 1.3}
                    strokeOpacity={isEdgeActive ? 0.95 : 0.7}
                  />
                );
              })}

              {/* Nodes */}
              {Object.values(topology.positioned).map(({ node, x, y }) => {
                const inPath = activePathSet.has(node.id);
                const isFocused = focusedId === node.id;
                const isHovered = hoveredSvgId === node.id;
                const isUser = node.role === 'user';

                return (
                  <g
                    key={node.id}
                    transform={`translate(${x}, ${y})`}
                    onClick={() => selectNodeAndPath(node.id)}
                    onMouseEnter={() => setHoveredSvgId(node.id)}
                    onMouseLeave={() => setHoveredSvgId(null)}
                    className="cursor-pointer"
                  >
                    <circle r={14} fill="transparent" />
                    {(isFocused || isHovered) && (
                      <circle
                        r={10.5}
                        fill="none"
                        stroke={accentColor}
                        strokeOpacity={isFocused ? 0.85 : 0.45}
                        strokeWidth={1.4}
                        filter={isFocused ? `url(#glow-${uid})` : undefined}
                      />
                    )}
                    {isUser ? (
                      <rect
                        x={-6}
                        y={-6}
                        width={12}
                        height={12}
                        rx={3}
                        fill={inPath ? '#1E293B' : '#161922'}
                        stroke={inPath ? accentColor : '#2A2F40'}
                        strokeWidth={1.6}
                      />
                    ) : (
                      <circle
                        r={6}
                        fill={isFocused ? accentColor : inPath ? '#1E293B' : '#161922'}
                        stroke={inPath ? accentColor : '#2A2F40'}
                        strokeWidth={1.6}
                      />
                    )}
                    <text
                      x={11}
                      y={3}
                      fontSize="9"
                      fontFamily="var(--font-mono)"
                      fill={inPath ? '#ECEEF2' : '#636875'}
                    >
                      {node.label.length > 15 ? `${node.label.slice(0, 14)}..` : node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}

      {/* Active Linear Conversation Thread */}
      <div className="divide-y divide-[#1E2230] bg-[#0A0B0E]">
        {activePath.map((node) => {
          const parent = node.parentId ? nodes[node.parentId] : undefined;
          const siblings = parent?.childrenIds ?? [];
          const siblingIndex = siblings.indexOf(node.id);
          const hasBranches = siblings.length > 1;
          const isFocused = focusedId === node.id;

          return (
            <div
              key={node.id}
              onClick={() => setFocusedId(node.id)}
              className={`transition-colors cursor-pointer ${
                compactMode ? 'px-4 py-2.5' : 'px-4 py-3.5'
              } ${isFocused ? 'bg-[#121622]' : 'bg-[#0A0B0E] hover:bg-[#0F1117]'}`}
              style={{
                boxShadow: isFocused ? `inset 3px 0 0 ${accentColor}` : undefined,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-5 w-5 items-center justify-center rounded border border-[#2A2F40] bg-[#161922]"
                    style={{ color: node.role === 'assistant' ? accentColor : '#9499A6' }}
                  >
                    {node.role === 'assistant' ? (
                      <Bot className="h-3 w-3" strokeWidth={1.6} />
                    ) : (
                      <User className="h-3 w-3" strokeWidth={1.6} />
                    )}
                  </span>
                  <span className="text-[12px] font-medium text-[#ECEEF2]">
                    {node.role === 'assistant' ? node.model ?? 'Assistant' : 'User'}
                  </span>
                  <span className="rounded border border-[#1E2230] bg-[#161922] px-1.5 py-0.5 font-mono text-[9.5px] text-[#9499A6]">
                    {node.label}
                  </span>
                  {node.id.startsWith('fork-') && (
                    <span
                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9.5px] font-medium"
                      style={{
                        backgroundColor: `${accentColor}22`,
                        color: accentColor,
                      }}
                    >
                      <Sparkles className="h-2.5 w-2.5" strokeWidth={1.6} />
                      Forked
                    </span>
                  )}
                </div>

                {/* Branch Switcher + Fork Controls */}
                <div
                  className="flex items-center gap-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {hasBranches && (
                    <div className="inline-flex items-center rounded-md border border-[#2A2F40] bg-[#161922] font-mono text-[10.5px] tabular-nums">
                      <button
                        type="button"
                        onClick={() => stepSibling(node, -1)}
                        aria-label="Previous branch"
                        className="flex h-6 w-6 items-center justify-center text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
                      >
                        <ChevronLeft className="h-3 w-3" strokeWidth={1.7} />
                      </button>
                      <span className="px-1.5 text-[#ECEEF2]">
                        Branch {siblingIndex + 1} / {siblings.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => stepSibling(node, 1)}
                        aria-label="Next branch"
                        className="flex h-6 w-6 items-center justify-center text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
                      >
                        <ChevronRight className="h-3 w-3" strokeWidth={1.7} />
                      </button>
                    </div>
                  )}

                  {node.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => handleForkResponse(node)}
                      className="inline-flex h-6 items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10px] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
                    >
                      <GitFork className="h-2.5 w-2.5" strokeWidth={1.6} />
                      <span>Fork Response</span>
                    </button>
                  )}
                </div>
              </div>

              <p
                className={`mt-2 text-[12.5px] leading-relaxed ${
                  isFocused ? 'text-[#ECEEF2]' : 'text-[#C4C9D4]'
                }`}
              >
                {node.content}
              </p>

              <div className="mt-2 flex items-center gap-3 font-mono text-[10px] text-[#636875] tabular-nums">
                <span>id: {node.id}</span>
                <span>{node.tokens} tokens</span>
                {node.latencyMs !== undefined && <span>{node.latencyMs} ms</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
