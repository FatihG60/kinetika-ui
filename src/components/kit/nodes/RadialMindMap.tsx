import React, { useEffect, useId, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, GitFork, Plus, RotateCcw } from 'lucide-react';

export interface MindMapNode {
  id: string;
  label: string;
  subLabel: string;
  parentId: string | null;
  color: string;
  collapsed?: boolean;
}

export interface RadialMindMapProps {
  /** Radial orbit spacing between root, primary branches, and leaf nodes */
  radialSpread?: number;
  /** Displays secondary technical descriptors under primary branch labels */
  showSubLabels?: boolean;
  /** Organic Bezier branch curvature multiplier */
  curviness?: number;
  /** Primary accent hex color applied to the central Kinetika Core hub */
  accentColor?: string;
  /** Incrementing key that restores default tree structure and expanded state */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

const VIEW_W = 680;
const VIEW_H = 400;
const CENTER_X = VIEW_W / 2;
const CENTER_Y = VIEW_H / 2;

const CHILD_LABEL_POOL = [
  'Signal Bus',
  'Edge Cache',
  'Delta Sync',
  'Port Snap',
  'Kernel Pass',
  'Vector Index',
  'Hash Grid',
  'State Hook',
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function finiteOr(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

function createInitialNodes(accentColor: string): MindMapNode[] {
  return [
    {
      id: 'core',
      label: 'Kinetika Core',
      subLabel: 'v2.4 kernel',
      parentId: null,
      color: accentColor,
      collapsed: false,
    },
    // Branch 1: Motion
    {
      id: 'motion',
      label: 'Motion Engine',
      subLabel: 'physics.rk4',
      parentId: 'core',
      color: '#3B82F6',
      collapsed: false,
    },
    { id: 'motion-1', label: 'Spring RK4', subLabel: 'solver', parentId: 'motion', color: '#60A5FA' },
    { id: 'motion-2', label: 'Cubic Bezier', subLabel: 'easing', parentId: 'motion', color: '#60A5FA' },
    { id: 'motion-3', label: 'Clamp dt', subLabel: 'safety', parentId: 'motion', color: '#60A5FA' },

    // Branch 2: Shaders
    {
      id: 'shaders',
      label: 'Shader Ops',
      subLabel: 'gpu.pass',
      parentId: 'core',
      color: '#22C55E',
      collapsed: false,
    },
    { id: 'shaders-1', label: 'SDF Blend', subLabel: 'smooth-min', parentId: 'shaders', color: '#4ADE80' },
    { id: 'shaders-2', label: 'Wave Warp', subLabel: 'domain', parentId: 'shaders', color: '#4ADE80' },
    { id: 'shaders-3', label: 'Hue Cosine', subLabel: 'palette', parentId: 'shaders', color: '#4ADE80' },

    // Branch 3: Graphs
    {
      id: 'graphs',
      label: 'Visual Flows',
      subLabel: 'svg.dag',
      parentId: 'core',
      color: '#A78BFA',
      collapsed: false,
    },
    { id: 'graphs-1', label: 'Bezier Ports', subLabel: 'wires', parentId: 'graphs', color: '#C4B5FD' },
    { id: 'graphs-2', label: 'Merge Lanes', subLabel: 'commits', parentId: 'graphs', color: '#C4B5FD' },
    { id: 'graphs-3', label: 'Sankey Stream', subLabel: 'weights', parentId: 'graphs', color: '#C4B5FD' },

    // Branch 4: Operate UI
    {
      id: 'tokens',
      label: 'Operate UI',
      subLabel: 'tokens.dark',
      parentId: 'core',
      color: '#F59E0B',
      collapsed: false,
    },
    { id: 'tokens-1', label: 'Tabular Nums', subLabel: 'mono', parentId: 'tokens', color: '#FBBF24' },
    { id: 'tokens-2', label: 'DPR Cap 2x', subLabel: 'canvas', parentId: 'tokens', color: '#FBBF24' },
    { id: 'tokens-3', label: 'Reduced Motion', subLabel: 'a11y', parentId: 'tokens', color: '#FBBF24' },
  ];
}

interface PositionedNode {
  node: MindMapNode;
  x: number;
  y: number;
  angle: number;
  depth: number;
  childCount: number;
}

const PRIMARY_ANGLES = [
  (-148 * Math.PI) / 180,
  (-32 * Math.PI) / 180,
  (32 * Math.PI) / 180,
  (148 * Math.PI) / 180,
  (-90 * Math.PI) / 180,
  (90 * Math.PI) / 180,
];

export const RadialMindMap: React.FC<RadialMindMapProps> = ({
  radialSpread = 120,
  showSubLabels = true,
  curviness = 0.6,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const initSpread = clamp(finiteOr(radialSpread, 120), 80, 155);
  const safeCurviness = clamp(finiteOr(curviness, 0.6), 0.1, 1.2);

  const [nodes, setNodes] = useState<MindMapNode[]>(() => createInitialNodes(accentColor));
  const [spread, setSpread] = useState<number>(initSpread);
  const [selectedId, setSelectedId] = useState<string>('motion');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [childCounter, setChildCounter] = useState<number>(0);

  useEffect(() => {
    setSpread(initSpread);
  }, [initSpread]);

  useEffect(() => {
    setNodes((prev) =>
      prev.map((n) => (n.id === 'core' ? { ...n, color: accentColor } : n)),
    );
  }, [accentColor]);

  useEffect(() => {
    if (replayKey > 0) {
      setNodes(createInitialNodes(accentColor));
      setSpread(initSpread);
      setSelectedId('motion');
      setHoveredId(null);
      setChildCounter(0);
    }
  }, [replayKey, accentColor, initSpread]);

  const layout = useMemo(() => {
    const map = new Map<string, MindMapNode>();
    const childrenByParent = new Map<string, MindMapNode[]>();
    for (let i = 0; i < nodes.length; i += 1) {
      const n = nodes[i];
      map.set(n.id, n);
      if (n.parentId) {
        const list = childrenByParent.get(n.parentId) ?? [];
        list.push(n);
        childrenByParent.set(n.parentId, list);
      }
    }

    const placed = new Map<string, PositionedNode>();
    const core = map.get('core');
    if (!core) return { placed, edges: [] as Array<{ from: PositionedNode; to: PositionedNode }>, childrenByParent };

    const primaryList = childrenByParent.get('core') ?? [];
    const corePos: PositionedNode = {
      node: core,
      x: CENTER_X,
      y: CENTER_Y,
      angle: 0,
      depth: 0,
      childCount: primaryList.length,
    };
    placed.set(core.id, corePos);

    const r1 = spread * 0.86;
    const r2 = spread * 1.56;

    for (let i = 0; i < primaryList.length; i += 1) {
      const branch = primaryList[i];
      const baseAngle =
        i < PRIMARY_ANGLES.length
          ? PRIMARY_ANGLES[i]
          : ((i / Math.max(1, primaryList.length)) * Math.PI * 2 - Math.PI);

      const bx = CENTER_X + Math.cos(baseAngle) * r1 * 1.15;
      const by = CENTER_Y + Math.sin(baseAngle) * r1 * 0.82;
      const branchChildren = childrenByParent.get(branch.id) ?? [];

      const bPos: PositionedNode = {
        node: branch,
        x: bx,
        y: by,
        angle: baseAngle,
        depth: 1,
        childCount: branchChildren.length,
      };
      placed.set(branch.id, bPos);

      if (!branch.collapsed && branchChildren.length > 0) {
        const count = branchChildren.length;
        const arcSpan = Math.min(0.92, (count - 1) * 0.34);
        for (let c = 0; c < count; c += 1) {
          const child = branchChildren[c];
          const offset = count === 1 ? 0 : -arcSpan / 2 + (c / (count - 1)) * arcSpan;
          const childAngle = baseAngle + offset;
          const cx = clamp(CENTER_X + Math.cos(childAngle) * r2 * 1.14, 60, VIEW_W - 60);
          const cy = clamp(CENTER_Y + Math.sin(childAngle) * r2 * 0.78, 30, VIEW_H - 30);

          const grandChildren = childrenByParent.get(child.id) ?? [];
          placed.set(child.id, {
            node: child,
            x: cx,
            y: cy,
            angle: childAngle,
            depth: 2,
            childCount: grandChildren.length,
          });
        }
      }
    }

    const edges: Array<{ from: PositionedNode; to: PositionedNode }> = [];
    placed.forEach((pNode) => {
      if (pNode.node.parentId) {
        const parentPos = placed.get(pNode.node.parentId);
        if (parentPos) {
          edges.push({ from: parentPos, to: pNode });
        }
      }
    });

    return { placed, edges, childrenByParent };
  }, [nodes, spread]);

  // Compute hovered focus set (ancestors + descendants of hovered node)
  const focusSet = useMemo(() => {
    if (!hoveredId) return null;
    const set = new Set<string>();
    const nodeLookup = new Map(nodes.map((n) => [n.id, n]));

    let curr: MindMapNode | undefined = nodeLookup.get(hoveredId);
    while (curr) {
      set.add(curr.id);
      curr = curr.parentId ? nodeLookup.get(curr.parentId) : undefined;
    }

    const queue = [hoveredId];
    while (queue.length > 0) {
      const id = queue.shift()!;
      set.add(id);
      for (let i = 0; i < nodes.length; i += 1) {
        if (nodes[i].parentId === id) {
          queue.push(nodes[i].id);
        }
      }
    }
    return set;
  }, [hoveredId, nodes]);

  const toggleCollapse = (id: string) => {
    setNodes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, collapsed: !n.collapsed } : n)),
    );
  };

  const handleAddChild = () => {
    if (nodes.length >= 26) return;
    const targetParent = nodes.find((n) => n.id === selectedId);
    if (!targetParent) return;

    // Attach to primary branch or core; if a leaf is selected, attach to its parent branch
    const parentId =
      targetParent.parentId && targetParent.parentId !== 'core'
        ? targetParent.parentId
        : targetParent.id;
    const parentNode = nodes.find((n) => n.id === parentId) ?? nodes[0];
    const nextIdx = childCounter;
    const label = CHILD_LABEL_POOL[nextIdx % CHILD_LABEL_POOL.length];
    const newId = `custom-${nextIdx + 1}`;
    const newColor =
      parentNode.id === 'core'
        ? ['#38BDF8', '#34D399', '#F472B6'][nextIdx % 3]
        : parentNode.color;

    setChildCounter(nextIdx + 1);
    setNodes((prev) => [
      ...prev.map((n) => (n.id === parentId ? { ...n, collapsed: false } : n)),
      {
        id: newId,
        label,
        subLabel: 'custom.node',
        parentId,
        color: newColor,
        collapsed: false,
      },
    ]);
  };

  const handleReset = () => {
    setNodes(createInitialNodes(accentColor));
    setSpread(initSpread);
    setSelectedId('motion');
    setHoveredId(null);
    setChildCounter(0);
  };

  const selectedNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <GitFork className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Mind Map // Kinetika Radial Graph
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={nodes.length >= 26}
            onClick={handleAddChild}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.8} />
            <span>Add Child</span>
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

      {/* SVG Radial Graph */}
      <div className="w-full bg-[#0A0B0E] select-none">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block h-auto w-full"
          role="img"
          aria-label="Organic radial mind map centered on Kinetika Core"
        >
          <defs>
            <radialGradient id={`rmm-aura-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.18" />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width={VIEW_W} height={VIEW_H} fill="#0A0B0E" />

          {/* Subtle Concentric Orbit Guides */}
          <ellipse
            cx={CENTER_X}
            cy={CENTER_Y}
            rx={spread * 0.86 * 1.15}
            ry={spread * 0.86 * 0.82}
            fill="none"
            stroke="#151924"
            strokeWidth={1}
            strokeDasharray="3 5"
          />
          <ellipse
            cx={CENTER_X}
            cy={CENTER_Y}
            rx={spread * 1.56 * 1.14}
            ry={spread * 1.56 * 0.78}
            fill="none"
            stroke="#131722"
            strokeWidth={1}
            strokeDasharray="2 6"
          />
          <circle cx={CENTER_X} cy={CENTER_Y} r={115} fill={`url(#rmm-aura-${uid})`} />

          {/* Organic Branch Curves */}
          {layout.edges.map(({ from, to }) => {
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const dist = Math.hypot(dx, dy);
            const bend = dist * 0.36 * safeCurviness;
            const perpX = -dy / Math.max(1, dist);
            const perpY = dx / Math.max(1, dist);
            const sign = from.depth === 0 ? 0.45 : 0.25;
            const c1x = from.x + dx * 0.36 + perpX * bend * sign;
            const c1y = from.y + dy * 0.36 + perpY * bend * sign;
            const c2x = from.x + dx * 0.68 - perpX * bend * 0.18;
            const c2y = from.y + dy * 0.68 - perpY * bend * 0.18;

            const isFocused = !focusSet || (focusSet.has(from.node.id) && focusSet.has(to.node.id));
            return (
              <path
                key={`${from.node.id}-${to.node.id}`}
                d={`M ${from.x.toFixed(1)} ${from.y.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${to.x.toFixed(1)} ${to.y.toFixed(1)}`}
                fill="none"
                stroke={to.node.color}
                strokeWidth={from.depth === 0 ? 2.1 : 1.4}
                strokeOpacity={isFocused ? (from.depth === 0 ? 0.75 : 0.58) : 0.14}
                strokeLinecap="round"
              />
            );
          })}

          {/* Nodes */}
          {Array.from(layout.placed.values()).map((p) => {
            const { node, x, y, depth, childCount } = p;
            const isSelected = node.id === selectedId;
            const isFocused = !focusSet || focusSet.has(node.id);
            const opacity = isFocused ? 1 : 0.22;

            if (depth === 0) {
              return (
                <g
                  key={node.id}
                  transform={`translate(${x}, ${y})`}
                  opacity={opacity}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => setSelectedId(node.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x={-60}
                    y={-22}
                    width={120}
                    height={44}
                    rx={22}
                    fill="#121622"
                    stroke={isSelected ? '#ECEEF2' : accentColor}
                    strokeWidth={isSelected ? 2 : 1.6}
                  />
                  <text
                    x={0}
                    y={-2}
                    textAnchor="middle"
                    fill="#ECEEF2"
                    fontSize="11.5"
                    fontWeight="700"
                    fontFamily="Inter, sans-serif"
                  >
                    {node.label}
                  </text>
                  {showSubLabels && (
                    <text
                      x={0}
                      y={12}
                      textAnchor="middle"
                      fill="#9499A6"
                      fontSize="8.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {node.subLabel}
                    </text>
                  )}
                </g>
              );
            }

            if (depth === 1) {
              const pillW = Math.max(98, node.label.length * 6.8 + 28);
              const pillH = showSubLabels ? 36 : 26;
              return (
                <g
                  key={node.id}
                  transform={`translate(${x}, ${y})`}
                  opacity={opacity}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => setSelectedId(node.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x={-pillW / 2}
                    y={-pillH / 2}
                    width={pillW}
                    height={pillH}
                    rx={9}
                    fill="#0F1117"
                    stroke={isSelected ? '#ECEEF2' : node.color}
                    strokeOpacity={isSelected ? 0.95 : 0.65}
                    strokeWidth={isSelected ? 1.7 : 1.2}
                  />
                  <circle cx={-pillW / 2 + 12} cy={showSubLabels ? -5 : 0} r={3.2} fill={node.color} />
                  <text
                    x={-pillW / 2 + 21}
                    y={showSubLabels ? -1.5 : 3.5}
                    fill="#ECEEF2"
                    fontSize="10"
                    fontWeight="600"
                    fontFamily="Inter, sans-serif"
                  >
                    {node.label}
                  </text>
                  {showSubLabels && (
                    <text
                      x={-pillW / 2 + 21}
                      y={11}
                      fill="#636875"
                      fontSize="8"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {node.subLabel}
                    </text>
                  )}

                  {/* Expand / Collapse Badge */}
                  {childCount > 0 && (
                    <g
                      transform={`translate(${pillW / 2 - 2}, 0)`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleCollapse(node.id);
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <circle r={8.5} fill="#161922" stroke="#2A2F40" strokeWidth={1} />
                      <text
                        x={0}
                        y={3}
                        textAnchor="middle"
                        fill="#ECEEF2"
                        fontSize="9"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {node.collapsed ? `+${childCount}` : '-'}
                      </text>
                    </g>
                  )}
                </g>
              );
            }

            // Leaf node (depth === 2)
            const leafW = Math.max(82, node.label.length * 6.2 + 20);
            return (
              <g
                key={node.id}
                transform={`translate(${x}, ${y})`}
                opacity={opacity}
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => setSelectedId(node.id)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={-leafW / 2}
                  y={-12}
                  width={leafW}
                  height={24}
                  rx={6}
                  fill="#0E1118"
                  stroke={isSelected ? node.color : '#232838'}
                  strokeWidth={isSelected ? 1.4 : 1}
                />
                <circle cx={-leafW / 2 + 9} cy={0} r={2.3} fill={node.color} />
                <text
                  x={-leafW / 2 + 16}
                  y={3.2}
                  fill="#D4D8E2"
                  fontSize="9.2"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Footer: Spread Slider + Selection & Collapse Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2 font-mono text-[10.5px] text-[#9499A6]">
          <span className="inline-flex items-center gap-1 text-[#ECEEF2]">
            {selectedNode.collapsed ? (
              <ChevronRight className="h-3 w-3" strokeWidth={1.7} />
            ) : (
              <ChevronDown className="h-3 w-3" strokeWidth={1.7} />
            )}
            <span>{selectedNode.label}</span>
          </span>
          <span className="text-[#454A58]">|</span>
          <span className="tabular-nums text-[#636875]">{nodes.length} nodes</span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10px] text-[#9499A6]">Spread</span>
          <input
            type="range"
            min={80}
            max={155}
            step={5}
            value={spread}
            onChange={(e) => setSpread(Number(e.target.value))}
            className="studio-range w-24 sm:w-28"
            aria-label="Radial spread"
          />
          <span className="w-9 text-right font-mono text-[10.5px] tabular-nums text-[#ECEEF2]">
            {spread}px
          </span>
        </div>
      </div>
    </div>
  );
};
