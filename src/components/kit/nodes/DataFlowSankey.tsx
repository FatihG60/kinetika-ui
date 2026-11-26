import React, { useEffect, useId, useMemo, useState } from 'react';
import { ArrowRightLeft, Layers } from 'lucide-react';

export type SankeyDatasetId = 'traffic' | 'compute' | 'revenue';

export interface DataFlowSankeyProps {
  /** Active multi-stage flow dataset */
  dataset?: SankeyDatasetId;
  /** Base opacity applied to resting gradient stream ribbons */
  ribbonOpacity?: number;
  /** Width in pixels of each vertical stage column bar */
  nodeWidth?: number;
  /** Renders numeric volume labels alongside source and outcome nodes */
  showValues?: boolean;
  /** Primary accent hex color applied to the active stage highlight */
  accentColor?: string;
  /** Incrementing key that clears hover selection and syncs dataset state */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface RawNode {
  id: string;
  label: string;
  stage: 0 | 1 | 2;
  color: string;
}

interface RawLink {
  id: string;
  from: string;
  to: string;
  value: number;
}

interface DatasetSpec {
  id: SankeyDatasetId;
  label: string;
  unit: string;
  totalLabel: string;
  nodes: RawNode[];
  links: RawLink[];
}

const DATASETS: Record<SankeyDatasetId, DatasetSpec> = {
  traffic: {
    id: 'traffic',
    label: 'Traffic',
    unit: 'k req/s',
    totalLabel: '100k req/s',
    nodes: [
      { id: 'org', label: 'Organic', stage: 0, color: '#3B82F6' },
      { id: 'dir', label: 'Direct', stage: 0, color: '#60A5FA' },
      { id: 'sdk', label: 'API SDK', stage: 0, color: '#22C55E' },
      { id: 'cdn', label: 'Edge CDN', stage: 1, color: '#38BDF8' },
      { id: 'ssr', label: 'SSR App', stage: 1, color: '#A78BFA' },
      { id: 'wrk', label: 'Worker', stage: 1, color: '#34D399' },
      { id: 'hit', label: 'Cache Hit', stage: 2, color: '#22C55E' },
      { id: 'ori', label: 'Origin', stage: 2, color: '#F59E0B' },
      { id: 'stm', label: 'Stream', stage: 2, color: '#60A5FA' },
    ],
    links: [
      { id: 'l1', from: 'org', to: 'cdn', value: 28 },
      { id: 'l2', from: 'org', to: 'ssr', value: 14 },
      { id: 'l3', from: 'dir', to: 'cdn', value: 18 },
      { id: 'l4', from: 'dir', to: 'ssr', value: 10 },
      { id: 'l5', from: 'dir', to: 'wrk', value: 4 },
      { id: 'l6', from: 'sdk', to: 'cdn', value: 6 },
      { id: 'l7', from: 'sdk', to: 'wrk', value: 20 },
      { id: 'l8', from: 'cdn', to: 'hit', value: 44 },
      { id: 'l9', from: 'cdn', to: 'ori', value: 8 },
      { id: 'l10', from: 'ssr', to: 'hit', value: 8 },
      { id: 'l11', from: 'ssr', to: 'ori', value: 12 },
      { id: 'l12', from: 'ssr', to: 'stm', value: 4 },
      { id: 'l13', from: 'wrk', to: 'ori', value: 6 },
      { id: 'l14', from: 'wrk', to: 'stm', value: 18 },
    ],
  },
  compute: {
    id: 'compute',
    label: 'Compute',
    unit: 'TFLOPS',
    totalLabel: '240 TFLOPS',
    nodes: [
      { id: 'ing', label: 'Ingest', stage: 0, color: '#3B82F6' },
      { id: 'sch', label: 'Scheduler', stage: 0, color: '#38BDF8' },
      { id: 'trn', label: 'Training', stage: 0, color: '#A78BFA' },
      { id: 'vec', label: 'Vectorize', stage: 1, color: '#60A5FA' },
      { id: 'shd', label: 'Shard Bus', stage: 1, color: '#22C55E' },
      { id: 'tns', label: 'Tensor Core', stage: 1, color: '#F59E0B' },
      { id: 'out', label: 'Inference', stage: 2, color: '#22C55E' },
      { id: 'chk', label: 'Checkpoint', stage: 2, color: '#A78BFA' },
      { id: 'tel', label: 'Telemetry', stage: 2, color: '#38BDF8' },
    ],
    links: [
      { id: 'c1', from: 'ing', to: 'vec', value: 60 },
      { id: 'c2', from: 'ing', to: 'shd', value: 30 },
      { id: 'c3', from: 'sch', to: 'shd', value: 50 },
      { id: 'c4', from: 'sch', to: 'tns', value: 35 },
      { id: 'c5', from: 'trn', to: 'vec', value: 10 },
      { id: 'c6', from: 'trn', to: 'tns', value: 55 },
      { id: 'c7', from: 'vec', to: 'out', value: 48 },
      { id: 'c8', from: 'vec', to: 'tel', value: 22 },
      { id: 'c9', from: 'shd', to: 'out', value: 42 },
      { id: 'c10', from: 'shd', to: 'chk', value: 38 },
      { id: 'c11', from: 'tns', to: 'chk', value: 54 },
      { id: 'c12', from: 'tns', to: 'tel', value: 36 },
    ],
  },
  revenue: {
    id: 'revenue',
    label: 'Revenue',
    unit: 'k MRR',
    totalLabel: '$160k MRR',
    nodes: [
      { id: 'slf', label: 'Self-Serve', stage: 0, color: '#60A5FA' },
      { id: 'pro', label: 'Team Pro', stage: 0, color: '#3B82F6' },
      { id: 'ent', label: 'Enterprise', stage: 0, color: '#A78BFA' },
      { id: 'cor', label: 'Core Plan', stage: 1, color: '#38BDF8' },
      { id: 'exp', label: 'Expansion', stage: 1, color: '#22C55E' },
      { id: 'add', label: 'Add-ons', stage: 1, color: '#F59E0B' },
      { id: 'net', label: 'Net Retained', stage: 2, color: '#22C55E' },
      { id: 'inf', label: 'Infra Cost', stage: 2, color: '#F59E0B' },
      { id: 'sup', label: 'Support', stage: 2, color: '#9499A6' },
    ],
    links: [
      { id: 'r1', from: 'slf', to: 'cor', value: 52 },
      { id: 'r2', from: 'slf', to: 'add', value: 16 },
      { id: 'r3', from: 'pro', to: 'cor', value: 28 },
      { id: 'r4', from: 'pro', to: 'exp', value: 28 },
      { id: 'r5', from: 'ent', to: 'exp', value: 22 },
      { id: 'r6', from: 'ent', to: 'add', value: 14 },
      { id: 'r7', from: 'cor', to: 'net', value: 64 },
      { id: 'r8', from: 'cor', to: 'inf', value: 16 },
      { id: 'r9', from: 'exp', to: 'net', value: 42 },
      { id: 'r10', from: 'exp', to: 'sup', value: 8 },
      { id: 'r11', from: 'add', to: 'net', value: 18 },
      { id: 'r12', from: 'add', to: 'inf', value: 12 },
    ],
  },
};

const VIEW_W = 680;
const VIEW_H = 310;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export const DataFlowSankey: React.FC<DataFlowSankeyProps> = ({
  dataset = 'traffic',
  ribbonOpacity = 0.45,
  nodeWidth = 14,
  showValues = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const safeOpacity = clamp(Number.isFinite(ribbonOpacity) ? ribbonOpacity : 0.45, 0.15, 0.9);
  const safeNodeW = Math.round(clamp(Number.isFinite(nodeWidth) ? nodeWidth : 14, 8, 26));

  const [activeDataset, setActiveDataset] = useState<SankeyDatasetId>(dataset);
  const [hoveredLinkId, setHoveredLinkId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  useEffect(() => {
    setActiveDataset(dataset);
    setHoveredLinkId(null);
    setHoveredNodeId(null);
  }, [dataset, replayKey]);

  const spec = DATASETS[activeDataset] ?? DATASETS.traffic;

  const computed = useMemo(() => {
    const nodeTotals = new Map<string, number>();
    for (let i = 0; i < spec.nodes.length; i += 1) {
      nodeTotals.set(spec.nodes[i].id, 0);
    }

    const outTotals = new Map<string, number>();
    const inTotals = new Map<string, number>();
    for (let i = 0; i < spec.links.length; i += 1) {
      const l = spec.links[i];
      outTotals.set(l.from, (outTotals.get(l.from) ?? 0) + l.value);
      inTotals.set(l.to, (inTotals.get(l.to) ?? 0) + l.value);
    }

    for (let i = 0; i < spec.nodes.length; i += 1) {
      const n = spec.nodes[i];
      nodeTotals.set(n.id, Math.max(outTotals.get(n.id) ?? 0, inTotals.get(n.id) ?? 0));
    }

    const stages: Array<Array<RawNode & { total: number }>> = [[], [], []];
    for (let i = 0; i < spec.nodes.length; i += 1) {
      const n = spec.nodes[i];
      const total = nodeTotals.get(n.id) ?? 0;
      const color = i === 0 ? accentColor : n.color;
      stages[n.stage].push({ ...n, color, total });
    }

    const topPad = 36;
    const bottomPad = 24;
    const gapY = 18;
    const stageTotalValue = stages[0].reduce((acc, n) => acc + n.total, 0);
    const maxStageNodes = Math.max(stages[0].length, stages[1].length, stages[2].length);
    const availH = VIEW_H - topPad - bottomPad - gapY * (maxStageNodes - 1);
    const scaleY = availH / Math.max(1, stageTotalValue);

    const stageX = [118, Math.round(VIEW_W / 2 - safeNodeW / 2), VIEW_W - 118 - safeNodeW];

    const placedNodes = new Map<
      string,
      {
        id: string;
        label: string;
        stage: 0 | 1 | 2;
        color: string;
        total: number;
        x: number;
        y: number;
        h: number;
      }
    >();

    for (let s = 0; s < 3; s += 1) {
      const list = stages[s];
      const contentH =
        list.reduce((acc, n) => acc + n.total * scaleY, 0) + gapY * Math.max(0, list.length - 1);
      let cursorY = topPad + (VIEW_H - topPad - bottomPad - contentH) / 2;

      for (let i = 0; i < list.length; i += 1) {
        const n = list[i];
        const h = Math.max(10, n.total * scaleY);
        placedNodes.set(n.id, {
          ...n,
          x: stageX[s],
          y: cursorY,
          h,
        });
        cursorY += h + gapY;
      }
    }

    const outOffset = new Map<string, number>();
    const inOffset = new Map<string, number>();

    const ribbons = spec.links
      .map((l) => {
        const src = placedNodes.get(l.from);
        const dst = placedNodes.get(l.to);
        if (!src || !dst) return null;

        const srcScale = src.h / Math.max(1, src.total);
        const dstScale = dst.h / Math.max(1, dst.total);
        const hSrc = l.value * srcScale;
        const hDst = l.value * dstScale;

        const y0t = src.y + (outOffset.get(src.id) ?? 0);
        const y0b = y0t + hSrc;
        outOffset.set(src.id, (outOffset.get(src.id) ?? 0) + hSrc);

        const y1t = dst.y + (inOffset.get(dst.id) ?? 0);
        const y1b = y1t + hDst;
        inOffset.set(dst.id, (inOffset.get(dst.id) ?? 0) + hDst);

        const x0 = src.x + safeNodeW;
        const x1 = dst.x;
        const mx = (x0 + x1) * 0.5;
        const path = `M ${x0.toFixed(1)} ${y0t.toFixed(1)} C ${mx.toFixed(1)} ${y0t.toFixed(1)}, ${mx.toFixed(1)} ${y1t.toFixed(1)}, ${x1.toFixed(1)} ${y1t.toFixed(1)} L ${x1.toFixed(1)} ${y1b.toFixed(1)} C ${mx.toFixed(1)} ${y1b.toFixed(1)}, ${mx.toFixed(1)} ${y0b.toFixed(1)}, ${x0.toFixed(1)} ${y0b.toFixed(1)} Z`;

        return {
          link: l,
          src,
          dst,
          path,
          midX: mx,
          midY: (y0t + y0b + y1t + y1b) * 0.25,
          shareOfSource: (l.value / Math.max(1, src.total)) * 100,
          shareOfTotal: (l.value / Math.max(1, stageTotalValue)) * 100,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    return {
      nodes: Array.from(placedNodes.values()),
      nodeMap: placedNodes,
      ribbons,
      stageTotalValue,
    };
  }, [spec, safeNodeW, accentColor]);

  // Isolated link IDs when hovering a link or a node
  const activeLinkSet = useMemo(() => {
    if (hoveredLinkId) {
      return new Set([hoveredLinkId]);
    }
    if (hoveredNodeId) {
      const direct = computed.ribbons.filter(
        (r) => r.link.from === hoveredNodeId || r.link.to === hoveredNodeId,
      );
      return new Set(direct.map((r) => r.link.id));
    }
    return null;
  }, [hoveredLinkId, hoveredNodeId, computed.ribbons]);

  const hoveredRibbon = useMemo(
    () => computed.ribbons.find((r) => r.link.id === hoveredLinkId) ?? null,
    [computed.ribbons, hoveredLinkId],
  );

  const hoveredNode = useMemo(
    () => (hoveredNodeId ? computed.nodeMap.get(hoveredNodeId) ?? null : null),
    [computed.nodeMap, hoveredNodeId],
  );

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header + Dataset Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <ArrowRightLeft className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Sankey Stream // {spec.totalLabel}
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-md border border-[#1E2230] bg-[#0F1117] p-0.5">
          {(['traffic', 'compute', 'revenue'] as SankeyDatasetId[]).map((id) => {
            const active = activeDataset === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveDataset(id);
                  setHoveredLinkId(null);
                  setHoveredNodeId(null);
                }}
                className={`rounded px-2.5 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#161922] text-[#ECEEF2]'
                    : 'text-[#636875] hover:text-[#9499A6]'
                }`}
                style={active ? { boxShadow: `inset 0 0 0 1px ${accentColor}66` } : undefined}
              >
                {DATASETS[id].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* SVG Sankey Canvas */}
      <div className="relative w-full bg-[#0A0B0E] select-none">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block h-auto w-full"
          role="img"
          aria-label="Multi-stage Sankey flow diagram"
        >
          <defs>
            {computed.ribbons.map((r) => (
              <linearGradient
                key={`grad-${r.link.id}`}
                id={`sankey-${uid}-${r.link.id}`}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor={r.src.color} />
                <stop offset="100%" stopColor={r.dst.color} />
              </linearGradient>
            ))}
          </defs>

          <rect width={VIEW_W} height={VIEW_H} fill="#0A0B0E" />

          {/* Stage Headings */}
          <text
            x={118}
            y={18}
            textAnchor="end"
            fill="#636875"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
          >
            SOURCES
          </text>
          <text
            x={VIEW_W / 2}
            y={18}
            textAnchor="middle"
            fill="#636875"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
          >
            PROCESSING
          </text>
          <text
            x={VIEW_W - 118}
            y={18}
            textAnchor="start"
            fill="#636875"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
          >
            OUTCOMES
          </text>

          {/* Stream Ribbons */}
          {computed.ribbons.map((r) => {
            const isHighlighted = !activeLinkSet || activeLinkSet.has(r.link.id);
            const fillOp = activeLinkSet
              ? isHighlighted
                ? Math.min(0.85, safeOpacity + 0.32)
                : 0.08
              : safeOpacity;

            return (
              <path
                key={r.link.id}
                d={r.path}
                fill={`url(#sankey-${uid}-${r.link.id})`}
                fillOpacity={fillOp}
                stroke={isHighlighted && activeLinkSet ? '#ECEEF2' : 'none'}
                strokeOpacity={0.28}
                strokeWidth={0.8}
                onMouseEnter={() => {
                  setHoveredNodeId(null);
                  setHoveredLinkId(r.link.id);
                }}
                onMouseLeave={() => setHoveredLinkId(null)}
                style={{ cursor: 'pointer', transition: 'fill-opacity 140ms ease' }}
              />
            );
          })}

          {/* Nodes & Labels */}
          {computed.nodes.map((n) => {
            const isNodeDimmed =
              Boolean(activeLinkSet) &&
              hoveredNodeId !== n.id &&
              !computed.ribbons.some(
                (r) =>
                  activeLinkSet?.has(r.link.id) &&
                  (r.link.from === n.id || r.link.to === n.id),
              );

            const sharePct = ((n.total / Math.max(1, computed.stageTotalValue)) * 100).toFixed(0);
            const valueStr =
              activeDataset === 'revenue'
                ? `$${n.total}k`
                : `${n.total}${activeDataset === 'traffic' ? 'k' : ''}`;

            return (
              <g
                key={n.id}
                opacity={isNodeDimmed ? 0.35 : 1}
                onMouseEnter={() => {
                  setHoveredLinkId(null);
                  setHoveredNodeId(n.id);
                }}
                onMouseLeave={() => setHoveredNodeId(null)}
                style={{ cursor: 'pointer', transition: 'opacity 140ms ease' }}
              >
                <rect
                  x={n.x}
                  y={n.y}
                  width={safeNodeW}
                  height={n.h}
                  rx={3}
                  fill={n.color}
                  stroke="#0A0B0E"
                  strokeWidth={1}
                />

                {n.stage === 0 && (
                  <g>
                    <text
                      x={n.x - 10}
                      y={n.y + n.h / 2 - (showValues ? 2 : -3.5)}
                      textAnchor="end"
                      fill="#ECEEF2"
                      fontSize="10.5"
                      fontWeight="600"
                      fontFamily="Inter, sans-serif"
                    >
                      {n.label}
                    </text>
                    {showValues && (
                      <text
                        x={n.x - 10}
                        y={n.y + n.h / 2 + 10}
                        textAnchor="end"
                        fill="#9499A6"
                        fontSize="9"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {valueStr} ({sharePct}%)
                      </text>
                    )}
                  </g>
                )}

                {n.stage === 1 && (
                  <g transform={`translate(${n.x + safeNodeW / 2}, ${n.y + n.h / 2})`}>
                    <rect
                      x={-42}
                      y={-11}
                      width={84}
                      height={22}
                      rx={5}
                      fill="#0A0B0E"
                      fillOpacity={0.88}
                      stroke="#2A2F40"
                      strokeWidth={0.9}
                    />
                    <text
                      x={0}
                      y={3}
                      textAnchor="middle"
                      fill="#ECEEF2"
                      fontSize="9.2"
                      fontWeight="600"
                      fontFamily="Inter, sans-serif"
                    >
                      {n.label}
                    </text>
                  </g>
                )}

                {n.stage === 2 && (
                  <g>
                    <text
                      x={n.x + safeNodeW + 10}
                      y={n.y + n.h / 2 - (showValues ? 2 : -3.5)}
                      textAnchor="start"
                      fill="#ECEEF2"
                      fontSize="10.5"
                      fontWeight="600"
                      fontFamily="Inter, sans-serif"
                    >
                      {n.label}
                    </text>
                    {showValues && (
                      <text
                        x={n.x + safeNodeW + 10}
                        y={n.y + n.h / 2 + 10}
                        textAnchor="start"
                        fill="#9499A6"
                        fontSize="9"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {valueStr} ({sharePct}%)
                      </text>
                    )}
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Tabular Share Readout Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5 font-mono text-[10.5px]">
        {hoveredRibbon ? (
          <div className="flex flex-wrap items-center gap-2 text-[#ECEEF2]">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: hoveredRibbon.src.color }}
            />
            <span>
              {hoveredRibbon.src.label} -&gt; {hoveredRibbon.dst.label}
            </span>
            <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 tabular-nums text-[#ECEEF2]">
              {activeDataset === 'revenue'
                ? `$${hoveredRibbon.link.value}k`
                : `${hoveredRibbon.link.value} ${spec.unit}`}
            </span>
            <span className="tabular-nums text-[#9499A6]">
              {hoveredRibbon.shareOfSource.toFixed(1)}% of {hoveredRibbon.src.label} ·{' '}
              {hoveredRibbon.shareOfTotal.toFixed(1)}% total
            </span>
          </div>
        ) : hoveredNode ? (
          <div className="flex flex-wrap items-center gap-2 text-[#ECEEF2]">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: hoveredNode.color }} />
            <span>{hoveredNode.label}</span>
            <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 tabular-nums">
              {activeDataset === 'revenue'
                ? `$${hoveredNode.total}k`
                : `${hoveredNode.total} ${spec.unit}`}
            </span>
            <span className="tabular-nums text-[#9499A6]">
              {((hoveredNode.total / Math.max(1, computed.stageTotalValue)) * 100).toFixed(1)}%
              total throughput
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-[#636875]">
            <Layers className="h-3 w-3" strokeWidth={1.6} />
            <span>Hover any stream ribbon or stage node to isolate flow share</span>
          </div>
        )}

        <span className="tabular-nums text-[#636875]">3 stages · {spec.links.length} streams</span>
      </div>
    </div>
  );
};
