import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronRight, GitBranch, RotateCcw, ShieldCheck } from 'lucide-react';

export type DiagnosticScenario = 'latency' | 'rendering' | 'security';

export interface DecisionNode {
  id: string;
  parentId: string | null;
  choiceFromParent: 'YES' | 'NO' | null;
  title: string;
  detail: string;
  probability: number;
  confidence: number;
  x: number;
  y: number;
  yesId?: string;
  noId?: string;
  resolution?: string;
}

export interface DecisionTreeExplorerProps {
  /** Diagnostic domain scenario tree to explore */
  scenario?: DiagnosticScenario;
  /** Animates subtle dash flow along the active illuminated decision path */
  animatePath?: boolean;
  /** Displays branch likelihood percentages alongside Yes/No decision edges */
  showProbabilities?: boolean;
  /** Primary accent hex color applied to the illuminated path and confidence bar */
  accentColor?: string;
  /** Incrementing key that resets traversal back to the root node */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

const TREES: Record<DiagnosticScenario, { label: string; nodes: Record<string, DecisionNode> }> = {
  latency: {
    label: 'Latency Triage',
    nodes: {
      root: {
        id: 'root',
        parentId: null,
        choiceFromParent: null,
        title: 'Edge Cache Hit?',
        detail: 'Check x-cache response header',
        probability: 100,
        confidence: 42,
        x: 340,
        y: 52,
        yesId: 'y1',
        noId: 'n1',
      },
      y1: {
        id: 'y1',
        parentId: 'root',
        choiceFromParent: 'YES',
        title: 'TLS Handshake > 90ms?',
        detail: 'Inspect connection reuse',
        probability: 64,
        confidence: 74,
        x: 176,
        y: 152,
        yesId: 'yy',
        noId: 'yn',
      },
      n1: {
        id: 'n1',
        parentId: 'root',
        choiceFromParent: 'NO',
        title: 'DB Query > 120ms?',
        detail: 'Inspect SQL span duration',
        probability: 36,
        confidence: 71,
        x: 504,
        y: 152,
        yesId: 'ny',
        noId: 'nn',
      },
      yy: {
        id: 'yy',
        parentId: 'y1',
        choiceFromParent: 'YES',
        title: 'Enable 0-RTT Session',
        detail: 'Keep-alive + session ticket',
        probability: 72,
        confidence: 95,
        x: 92,
        y: 260,
        resolution: 'Enable HTTP/3 + TLS 1.3 session resumption at edge PoP.',
      },
      yn: {
        id: 'yn',
        parentId: 'y1',
        choiceFromParent: 'NO',
        title: 'Trim Payload Bundle',
        detail: 'Enable Brotli level 5',
        probability: 28,
        confidence: 91,
        x: 260,
        y: 260,
        resolution: 'Split heavy JSON responses and enable streaming compression.',
      },
      ny: {
        id: 'ny',
        parentId: 'n1',
        choiceFromParent: 'YES',
        title: 'Add Covering Index',
        detail: 'Eliminate seq table scan',
        probability: 78,
        confidence: 97,
        x: 420,
        y: 260,
        resolution: 'Create composite index on (tenant_id, created_at DESC).',
      },
      nn: {
        id: 'nn',
        parentId: 'n1',
        choiceFromParent: 'NO',
        title: 'Warm Read Replica',
        detail: 'Pin Stale-While-Revalidate',
        probability: 22,
        confidence: 89,
        x: 588,
        y: 260,
        resolution: 'Serve SWR edge cache for 30s with background revalidation.',
      },
    },
  },
  rendering: {
    label: 'Frame Drop Debug',
    nodes: {
      root: {
        id: 'root',
        parentId: null,
        choiceFromParent: null,
        title: 'Main Thread > 16ms?',
        detail: 'Inspect RAF frame budget',
        probability: 100,
        confidence: 45,
        x: 340,
        y: 52,
        yesId: 'y1',
        noId: 'n1',
      },
      y1: {
        id: 'y1',
        parentId: 'root',
        choiceFromParent: 'YES',
        title: 'Layout Thrash?',
        detail: 'Read/write DOM interleaved',
        probability: 68,
        confidence: 76,
        x: 176,
        y: 152,
        yesId: 'yy',
        noId: 'yn',
      },
      n1: {
        id: 'n1',
        parentId: 'root',
        choiceFromParent: 'NO',
        title: 'GPU Overdraw > 3x?',
        detail: 'Large backdrop blur layers',
        probability: 32,
        confidence: 72,
        x: 504,
        y: 152,
        yesId: 'ny',
        noId: 'nn',
      },
      yy: {
        id: 'yy',
        parentId: 'y1',
        choiceFromParent: 'YES',
        title: 'Batch Rect Reads',
        detail: 'Cache ResizeObserver size',
        probability: 76,
        confidence: 96,
        x: 92,
        y: 260,
        resolution: 'Move getBoundingClientRect() into ResizeObserver callback.',
      },
      yn: {
        id: 'yn',
        parentId: 'y1',
        choiceFromParent: 'NO',
        title: 'Offload to Canvas/RAF',
        detail: 'Avoid React setState loop',
        probability: 24,
        confidence: 92,
        x: 260,
        y: 260,
        resolution: 'Mutate SVG/Canvas refs directly per frame instead of state ticks.',
      },
      ny: {
        id: 'ny',
        parentId: 'n1',
        choiceFromParent: 'YES',
        title: 'Cap DPR <= 2.0',
        detail: 'Reduce fill-rate pressure',
        probability: 81,
        confidence: 94,
        x: 420,
        y: 260,
        resolution: 'Clamp devicePixelRatio to 2 and limit offscreen blur passes.',
      },
      nn: {
        id: 'nn',
        parentId: 'n1',
        choiceFromParent: 'NO',
        title: 'Promote Transform',
        detail: 'Use translate3d compositing',
        probability: 19,
        confidence: 88,
        x: 588,
        y: 260,
        resolution: 'Animate transform/opacity only to bypass paint invalidation.',
      },
    },
  },
  security: {
    label: 'Auth Policy Check',
    nodes: {
      root: {
        id: 'root',
        parentId: null,
        choiceFromParent: null,
        title: 'JWT Signature Valid?',
        detail: 'Verify EdDSA public key',
        probability: 100,
        confidence: 48,
        x: 340,
        y: 52,
        yesId: 'y1',
        noId: 'n1',
      },
      y1: {
        id: 'y1',
        parentId: 'root',
        choiceFromParent: 'YES',
        title: 'Tenant Scope Match?',
        detail: 'Check org_id claim vs route',
        probability: 88,
        confidence: 78,
        x: 176,
        y: 152,
        yesId: 'yy',
        noId: 'yn',
      },
      n1: {
        id: 'n1',
        parentId: 'root',
        choiceFromParent: 'NO',
        title: 'Refresh Token Active?',
        detail: 'Check rotation family state',
        probability: 12,
        confidence: 73,
        x: 504,
        y: 152,
        yesId: 'ny',
        noId: 'nn',
      },
      yy: {
        id: 'yy',
        parentId: 'y1',
        choiceFromParent: 'YES',
        title: 'Grant Ephemeral Key',
        detail: 'Short 5m scoped credential',
        probability: 91,
        confidence: 98,
        x: 92,
        y: 260,
        resolution: 'Allow request and attach trace-signed audit token.',
      },
      yn: {
        id: 'yn',
        parentId: 'y1',
        choiceFromParent: 'NO',
        title: 'Deny 403 Policy',
        detail: 'Log cross-tenant mismatch',
        probability: 9,
        confidence: 96,
        x: 260,
        y: 260,
        resolution: 'Reject request immediately and emit tenant boundary alert.',
      },
      ny: {
        id: 'ny',
        parentId: 'n1',
        choiceFromParent: 'YES',
        title: 'Rotate Access Pair',
        detail: 'Issue fresh JWT + invalidate old',
        probability: 65,
        confidence: 93,
        x: 420,
        y: 260,
        resolution: 'Rotate refresh token family and return new short-lived access JWT.',
      },
      nn: {
        id: 'nn',
        parentId: 'n1',
        choiceFromParent: 'NO',
        title: 'Require Re-Auth',
        detail: '401 + clear session cookie',
        probability: 35,
        confidence: 95,
        x: 588,
        y: 260,
        resolution: 'Revoke stale session and redirect client to OIDC login.',
      },
    },
  },
};

const VIEW_W = 680;
const VIEW_H = 315;

export const DecisionTreeExplorer: React.FC<DecisionTreeExplorerProps> = ({
  scenario = 'latency',
  animatePath = true,
  showProbabilities = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [activeScenario, setActiveScenario] = useState<DiagnosticScenario>(scenario);
  const [activeId, setActiveId] = useState<string>('y1');
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    setActiveScenario(scenario);
    setActiveId('y1');
  }, [scenario]);

  useEffect(() => {
    if (replayKey > 0) {
      setActiveId('root');
    }
  }, [replayKey]);

  const tree = TREES[activeScenario] ?? TREES.latency;

  const { breadcrumbs, pathIds, pathEdgeKeys, activeNode } = useMemo(() => {
    const chain: DecisionNode[] = [];
    const ids = new Set<string>();
    const edgeKeys = new Set<string>();

    let curr: DecisionNode | undefined = tree.nodes[activeId] ?? tree.nodes.root;
    while (curr) {
      chain.unshift(curr);
      ids.add(curr.id);
      if (curr.parentId) {
        edgeKeys.add(`${curr.parentId}->${curr.id}`);
        curr = tree.nodes[curr.parentId];
      } else {
        curr = undefined;
      }
    }

    return {
      breadcrumbs: chain,
      pathIds: ids,
      pathEdgeKeys: edgeKeys,
      activeNode: tree.nodes[activeId] ?? tree.nodes.root,
    };
  }, [tree, activeId]);

  const edges = useMemo(() => {
    const list: Array<{ from: DecisionNode; to: DecisionNode; label: 'YES' | 'NO' }> = [];
    const all = Object.values(tree.nodes);
    for (let i = 0; i < all.length; i += 1) {
      const n = all[i];
      if (n.yesId && tree.nodes[n.yesId]) {
        list.push({ from: n, to: tree.nodes[n.yesId], label: 'YES' });
      }
      if (n.noId && tree.nodes[n.noId]) {
        list.push({ from: n, to: tree.nodes[n.noId], label: 'NO' });
      }
    }
    return list;
  }, [tree]);

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header + Scenario Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <GitBranch className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Decision Tree // {tree.label}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-1 rounded-md border border-[#1E2230] bg-[#0F1117] p-0.5">
            {(['latency', 'rendering', 'security'] as DiagnosticScenario[]).map((sc) => {
              const selected = activeScenario === sc;
              return (
                <button
                  key={sc}
                  type="button"
                  onClick={() => {
                    setActiveScenario(sc);
                    setActiveId('root');
                  }}
                  className={`rounded px-2 py-0.5 font-mono text-[10px] capitalize transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#161922] text-[#ECEEF2]'
                      : 'text-[#636875] hover:text-[#9499A6]'
                  }`}
                  style={selected ? { boxShadow: `inset 0 0 0 1px ${accentColor}66` } : undefined}
                >
                  {sc}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setActiveId('root')}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            <span>Restart</span>
          </button>
        </div>
      </div>

      {/* Ancestor Backtrack Breadcrumbs & Live Confidence Score Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] bg-[#0D1017] px-4 py-2">
        <div className="flex flex-wrap items-center gap-1 font-mono text-[10px]">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <React.Fragment key={crumb.id}>
                {idx > 0 && <ChevronRight className="h-3 w-3 text-[#454A58]" strokeWidth={1.6} />}
                <button
                  type="button"
                  onClick={() => setActiveId(crumb.id)}
                  className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 transition-colors cursor-pointer ${
                    isLast
                      ? 'border-[#363C50] bg-[#161922] text-[#ECEEF2]'
                      : 'border-[#1E2230] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2]'
                  }`}
                >
                  {crumb.choiceFromParent && (
                    <span
                      className={
                        crumb.choiceFromParent === 'YES' ? 'text-[#22C55E]' : 'text-[#F59E0B]'
                      }
                    >
                      {crumb.choiceFromParent}
                    </span>
                  )}
                  <span className="max-w-[110px] truncate">{crumb.title}</span>
                </button>
              </React.Fragment>
            );
          })}
        </div>

        <div className="flex items-center gap-2 font-mono text-[10px]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.6} />
          <span className="text-[#9499A6]">Confidence</span>
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#161922]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${activeNode.confidence}%`,
                backgroundColor: activeNode.confidence >= 85 ? '#22C55E' : accentColor,
              }}
            />
          </div>
          <span className="w-8 text-right tabular-nums font-semibold text-[#ECEEF2]">
            {activeNode.confidence}%
          </span>
        </div>
      </div>

      {/* SVG Decision Tree Diagram */}
      <div className="w-full bg-[#0A0B0E] select-none">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block h-auto w-full"
          role="img"
          aria-label="Interactive diagnostic decision tree"
        >
          <rect width={VIEW_W} height={VIEW_H} fill="#0A0B0E" />

          {/* Edges */}
          {edges.map((e) => {
            const key = `${e.from.id}->${e.to.id}`;
            const isLit = pathEdgeKeys.has(key);
            const isAvailableNext = e.from.id === activeNode.id;
            const y0 = e.from.y + 24;
            const y1 = e.to.y - 24;
            const my = (y0 + y1) * 0.5;
            const d = `M ${e.from.x} ${y0} C ${e.from.x} ${my}, ${e.to.x} ${my}, ${e.to.x} ${y1}`;

            const branchColor = e.label === 'YES' ? '#22C55E' : '#F59E0B';
            const edgeStroke = isLit
              ? accentColor
              : isAvailableNext
                ? branchColor
                : '#232838';

            const midX = (e.from.x + e.to.x) * 0.5;
            const midY = (y0 + y1) * 0.5;

            return (
              <g
                key={key}
                onClick={() => setActiveId(e.to.id)}
                style={{ cursor: 'pointer' }}
              >
                <path
                  d={d}
                  fill="none"
                  stroke={edgeStroke}
                  strokeWidth={isLit ? 2.6 : isAvailableNext ? 1.8 : 1.2}
                  strokeOpacity={isLit ? 0.95 : isAvailableNext ? 0.8 : 0.45}
                  strokeDasharray={isLit && animatePath ? '6 4' : undefined}
                >
                  {isLit && animatePath && !reducedMotion && (
                    <animate
                      attributeName="stroke-dashoffset"
                      from="20"
                      to="0"
                      dur="0.9s"
                      repeatCount="indefinite"
                    />
                  )}
                </path>

                {/* Clickable YES / NO Outcome Pill */}
                <g transform={`translate(${midX}, ${midY})`}>
                  <rect
                    x={showProbabilities ? -31 : -20}
                    y={-9}
                    width={showProbabilities ? 62 : 40}
                    height={18}
                    rx={4}
                    fill={isLit || isAvailableNext ? '#161922' : '#0D0F15'}
                    stroke={isLit ? accentColor : isAvailableNext ? branchColor : '#252A3A'}
                    strokeWidth={1}
                  />
                  <text
                    x={0}
                    y={3}
                    textAnchor="middle"
                    fill={isLit || isAvailableNext ? '#ECEEF2' : '#636875'}
                    fontSize="8.5"
                    fontWeight="600"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {showProbabilities ? `${e.label} ${e.to.probability}%` : e.label}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Decision Nodes */}
          {Object.values(tree.nodes).map((node) => {
            const isActive = node.id === activeNode.id;
            const inPath = pathIds.has(node.id);
            const isLeaf = Boolean(node.resolution);
            const boxW = isLeaf ? 148 : 156;
            const boxH = 48;

            const borderColor = isActive
              ? isLeaf
                ? '#22C55E'
                : accentColor
              : inPath
                ? accentColor
                : '#232838';

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                opacity={inPath || node.parentId === activeNode.id ? 1 : 0.48}
                onClick={() => setActiveId(node.id)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={-boxW / 2}
                  y={-boxH / 2}
                  width={boxW}
                  height={boxH}
                  rx={8}
                  fill={isActive ? '#161922' : '#0F1117'}
                  stroke={borderColor}
                  strokeWidth={isActive ? 1.8 : 1.1}
                />

                <text
                  x={0}
                  y={-4}
                  textAnchor="middle"
                  fill={isActive ? '#ECEEF2' : inPath ? '#D4D8E2' : '#9499A6'}
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="Inter, sans-serif"
                >
                  {node.title}
                </text>
                <text
                  x={0}
                  y={12}
                  textAnchor="middle"
                  fill={isLeaf && isActive ? '#4ADE80' : '#636875'}
                  fontSize="8.3"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {node.detail}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Diagnostic Prompt / Resolution Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        {activeNode.resolution ? (
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#22C55E]" strokeWidth={1.75} />
            <span className="font-mono font-semibold text-[#4ADE80]">RESOLVED:</span>
            <span className="text-[#ECEEF2]">{activeNode.resolution}</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10.5px] text-[#9499A6]">
              Evaluate: <span className="text-[#ECEEF2]">{activeNode.title}</span>
            </span>
            {activeNode.yesId && (
              <button
                type="button"
                onClick={() => setActiveId(activeNode.yesId!)}
                className="rounded border border-[#22C55E]/45 bg-[#22C55E]/10 px-2.5 py-1 font-mono text-[10.5px] font-medium text-[#4ADE80] transition-colors hover:border-[#22C55E] cursor-pointer"
              >
                YES -&gt;
              </button>
            )}
            {activeNode.noId && (
              <button
                type="button"
                onClick={() => setActiveId(activeNode.noId!)}
                className="rounded border border-[#F59E0B]/45 bg-[#F59E0B]/10 px-2.5 py-1 font-mono text-[10.5px] font-medium text-[#FBBF24] transition-colors hover:border-[#F59E0B] cursor-pointer"
              >
                NO -&gt;
              </button>
            )}
          </div>
        )}

        <span className="font-mono text-[10px] text-[#636875]">
          Click breadcrumbs or tree nodes to backtrack
        </span>
      </div>
    </div>
  );
};
