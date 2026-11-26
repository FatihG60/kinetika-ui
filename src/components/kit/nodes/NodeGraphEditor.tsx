import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { GitCommitHorizontal, Minus, Plus, RotateCcw, Sparkles, Workflow } from 'lucide-react';

export type GraphOp = 'MUL' | 'ADD' | 'SUB';

export interface GraphNode {
  id: string;
  label: string;
  subtitle: string;
  kind: 'input' | 'op' | 'output';
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GraphEdge {
  id: string;
  from: string;
  fromPort: number;
  to: string;
  toPort: number;
}

export interface NodeGraphEditorProps {
  /** Initial integer value for Input Node A */
  initialX?: number;
  /** Initial integer value for Input Node B */
  initialY?: number;
  /** Packet pulse travel speed multiplier along Bezier wires */
  pulseSpeed?: number;
  /** Renders animated data packet pulses traveling across connected wires */
  showPackets?: boolean;
  /** Displays subtle coordinate dot grid behind the node canvas */
  showGrid?: boolean;
  /** Primary accent hex color for active wires, ports, and packet pulses */
  accentColor?: string;
  /** Incrementing key that resets node positions and input values */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

const VIEW_W = 680;
const VIEW_H = 340;

const INITIAL_NODES: GraphNode[] = [
  {
    id: 'in-a',
    label: 'Scalar A',
    subtitle: 'input.float',
    kind: 'input',
    x: 34,
    y: 54,
    width: 146,
    height: 82,
  },
  {
    id: 'in-b',
    label: 'Scalar B',
    subtitle: 'input.float',
    kind: 'input',
    x: 34,
    y: 198,
    width: 146,
    height: 82,
  },
  {
    id: 'op-combine',
    label: 'Combine ALU',
    subtitle: 'math.kernel',
    kind: 'op',
    x: 248,
    y: 120,
    width: 162,
    height: 92,
  },
  {
    id: 'out-res',
    label: 'Signal Out',
    subtitle: 'bus.telemetry',
    kind: 'output',
    x: 482,
    y: 120,
    width: 164,
    height: 92,
  },
];

const EDGES: GraphEdge[] = [
  { id: 'e-a-op', from: 'in-a', fromPort: 0, to: 'op-combine', toPort: 0 },
  { id: 'e-b-op', from: 'in-b', fromPort: 0, to: 'op-combine', toPort: 1 },
  { id: 'e-op-out', from: 'op-combine', fromPort: 0, to: 'out-res', toPort: 0 },
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function finiteOr(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

function getPortPos(
  node: GraphNode,
  side: 'in' | 'out',
  portIdx: number,
  portCount: number,
): { x: number; y: number } {
  const x = side === 'out' ? node.x + node.width : node.x;
  const frac = portCount === 1 ? 0.56 : portIdx === 0 ? 0.44 : 0.74;
  return { x, y: node.y + node.height * frac };
}

function evalCubicBezier(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number },
  t: number,
): { x: number; y: number } {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

function buildEdgeCurve(
  fromNode: GraphNode,
  toNode: GraphNode,
  fromPort: number,
  toPort: number,
) {
  const p0 = getPortPos(fromNode, 'out', fromPort, 1);
  const toCount = toNode.id === 'op-combine' ? 2 : 1;
  const p3 = getPortPos(toNode, 'in', toPort, toCount);
  const dx = Math.max(46, Math.abs(p3.x - p0.x) * 0.52);
  const p1 = { x: p0.x + dx, y: p0.y };
  const p2 = { x: p3.x - dx, y: p3.y };
  const path = `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}, ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`;
  return { p0, p1, p2, p3, path };
}

export const NodeGraphEditor: React.FC<NodeGraphEditorProps> = ({
  initialX = 6,
  initialY = 4,
  pulseSpeed = 1.25,
  showPackets = true,
  showGrid = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const safeInitX = Math.round(clamp(finiteOr(initialX, 6), -99, 99));
  const safeInitY = Math.round(clamp(finiteOr(initialY, 4), -99, 99));
  const safePulseSpeed = clamp(finiteOr(pulseSpeed, 1.25), 0.25, 4);

  const [nodes, setNodes] = useState<GraphNode[]>(() => INITIAL_NODES.map((n) => ({ ...n })));
  const [valA, setValA] = useState<number>(safeInitX);
  const [valB, setValB] = useState<number>(safeInitY);
  const [op, setOp] = useState<GraphOp>('MUL');
  const [gain, setGain] = useState<number>(2);
  const [selectedId, setSelectedId] = useState<string | null>('op-combine');
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const packetRefs = useRef<(SVGCircleElement | null)[]>([]);
  const packetPhaseRef = useRef<number>(0);
  const dragOffsetRef = useRef<{ id: string; dx: number; dy: number } | null>(null);

  const combinedVal = useMemo(() => {
    if (op === 'MUL') return valA * valB;
    if (op === 'ADD') return valA + valB;
    return valA - valB;
  }, [op, valA, valB]);

  const finalOutput = useMemo(() => combinedVal * gain, [combinedVal, gain]);

  useEffect(() => {
    setValA(safeInitX);
  }, [safeInitX]);

  useEffect(() => {
    setValB(safeInitY);
  }, [safeInitY]);

  useEffect(() => {
    if (replayKey > 0) {
      setNodes(INITIAL_NODES.map((n) => ({ ...n })));
      setValA(safeInitX);
      setValB(safeInitY);
      setOp('MUL');
      setGain(2);
      setSelectedId('op-combine');
    }
  }, [replayKey, safeInitX, safeInitY]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, GraphNode>();
    for (let i = 0; i < nodes.length; i += 1) {
      map.set(nodes[i].id, nodes[i]);
    }
    return map;
  }, [nodes]);

  const edgeCurves = useMemo(() => {
    return EDGES.map((edge) => {
      const fromNode = nodeMap.get(edge.from);
      const toNode = nodeMap.get(edge.to);
      if (!fromNode || !toNode) return null;
      return {
        edge,
        ...buildEdgeCurve(fromNode, toNode, edge.fromPort, edge.toPort),
      };
    }).filter((item): item is NonNullable<typeof item> => item !== null);
  }, [nodeMap]);

  const edgeCurvesRef = useRef(edgeCurves);
  edgeCurvesRef.current = edgeCurves;

  const configRef = useRef({ showPackets, pulseSpeed: safePulseSpeed });
  configRef.current = { showPackets, pulseSpeed: safePulseSpeed };

  useEffect(() => {
    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReduced = Boolean(motionMq?.matches);

    const positionPackets = (phase: number) => {
      const curves = edgeCurvesRef.current;
      for (let i = 0; i < curves.length; i += 1) {
        const el = packetRefs.current[i];
        if (!el) continue;
        const t = isReduced ? 0.5 : (phase + i * 0.28) % 1;
        const pt = evalCubicBezier(curves[i].p0, curves[i].p1, curves[i].p2, curves[i].p3, t);
        el.setAttribute('cx', pt.x.toFixed(2));
        el.setAttribute('cy', pt.y.toFixed(2));
      }
    };

    positionPackets(packetPhaseRef.current);

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (!isReduced && configRef.current.showPackets) {
        packetPhaseRef.current =
          (packetPhaseRef.current + dt * 0.42 * configRef.current.pulseSpeed) % 1;
        positionPackets(packetPhaseRef.current);
      }

      if (!isReduced) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onMotionChange = () => {
      isReduced = Boolean(motionMq?.matches);
      if (isReduced) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        positionPackets(0.5);
      } else if (rafId === 0) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onVisChange = () => {
      if (!document.hidden) lastTime = performance.now();
    };

    document.addEventListener('visibilitychange', onVisChange);
    motionMq?.addEventListener('change', onMotionChange);

    if (!isReduced) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisChange);
      motionMq?.removeEventListener('change', onMotionChange);
    };
  }, [edgeCurves]);

  const toSvgCoords = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const scaleX = rect.width > 0 ? VIEW_W / rect.width : 1;
    const scaleY = rect.height > 0 ? VIEW_H / rect.height : 1;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }, []);

  const handleNodePointerDown = (e: React.PointerEvent<SVGGElement>, node: GraphNode) => {
    if ((e.target as HTMLElement).closest('[data-node-control]')) {
      return;
    }
    e.stopPropagation();
    const pt = toSvgCoords(e.clientX, e.clientY);
    dragOffsetRef.current = {
      id: node.id,
      dx: pt.x - node.x,
      dy: pt.y - node.y,
    };
    setSelectedId(node.id);
    setDraggingId(node.id);
    svgRef.current?.setPointerCapture?.(e.pointerId);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragOffsetRef.current;
    if (!drag) return;
    const pt = toSvgCoords(e.clientX, e.clientY);
    setNodes((prev) =>
      prev.map((n) => {
        if (n.id !== drag.id) return n;
        return {
          ...n,
          x: Math.round(clamp(pt.x - drag.dx, 14, VIEW_W - n.width - 14)),
          y: Math.round(clamp(pt.y - drag.dy, 14, VIEW_H - n.height - 14)),
        };
      }),
    );
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragOffsetRef.current) return;
    dragOffsetRef.current = null;
    setDraggingId(null);
    if (svgRef.current?.hasPointerCapture?.(e.pointerId)) {
      svgRef.current.releasePointerCapture(e.pointerId);
    }
  };

  const handleReset = () => {
    setNodes(INITIAL_NODES.map((n) => ({ ...n })));
    setValA(safeInitX);
    setValB(safeInitY);
    setOp('MUL');
    setGain(2);
    setSelectedId('op-combine');
  };

  const cycleOp = () => {
    setOp((prev) => (prev === 'MUL' ? 'ADD' : prev === 'ADD' ? 'SUB' : 'MUL'));
  };

  const opSymbol = op === 'MUL' ? '*' : op === 'ADD' ? '+' : '-';
  const normalizedOut = clamp((finalOutput + 200) / 400, 0.04, 1);

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Workflow className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Node Graph // Compute DAG
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[#9499A6]">
            ({valA} {opSymbol} {valB}) * {gain} ={' '}
            <span className="font-semibold text-[#ECEEF2]">{finalOutput}</span>
          </span>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
            title="Reset node layout and values"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* SVG Node Canvas */}
      <div className="relative w-full bg-[#0A0B0E] select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block h-auto w-full touch-none"
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onPointerCancel={handleSvgPointerUp}
          onPointerDown={() => setSelectedId(null)}
          role="img"
          aria-label="Interactive arithmetic node graph editor"
        >
          <defs>
            <pattern
              id={`ng-grid-${uid}`}
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="10" cy="10" r="1" fill="#1E2230" />
            </pattern>
            <filter id={`ng-glow-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect width={VIEW_W} height={VIEW_H} fill="#0A0B0E" />
          {showGrid && <rect width={VIEW_W} height={VIEW_H} fill={`url(#ng-grid-${uid})`} />}

          {/* Bezier Wires */}
          {edgeCurves.map(({ edge, path }, idx) => {
            const isHighlighted =
              selectedId === edge.from || selectedId === edge.to || selectedId === null;
            return (
              <g key={edge.id}>
                <path
                  d={path}
                  fill="none"
                  stroke="#1E2230"
                  strokeWidth={4.5}
                  strokeLinecap="round"
                />
                <path
                  d={path}
                  fill="none"
                  stroke={isHighlighted ? accentColor : '#2A2F40'}
                  strokeOpacity={isHighlighted ? 0.85 : 0.65}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
                {showPackets && (
                  <circle
                    ref={(el) => {
                      packetRefs.current[idx] = el;
                    }}
                    r={4}
                    fill="#ECEEF2"
                    stroke={accentColor}
                    strokeWidth={2}
                    filter={`url(#ng-glow-${uid})`}
                    opacity={isHighlighted ? 1 : 0.4}
                  />
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const isSelected = selectedId === node.id;
            const isDragging = draggingId === node.id;
            const headerFill =
              node.kind === 'input'
                ? '#161B26'
                : node.kind === 'op'
                  ? '#171C2A'
                  : '#141D22';
            const badgeColor =
              node.kind === 'input'
                ? '#60A5FA'
                : node.kind === 'op'
                  ? accentColor
                  : '#22C55E';

            const nodeValue =
              node.id === 'in-a'
                ? valA
                : node.id === 'in-b'
                  ? valB
                  : node.id === 'op-combine'
                    ? combinedVal
                    : finalOutput;

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                onPointerDown={(e) => handleNodePointerDown(e, node)}
                style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
              >
                {/* Drop shadow */}
                <rect
                  x={2}
                  y={4}
                  width={node.width}
                  height={node.height}
                  rx={10}
                  fill="#050608"
                  fillOpacity={0.75}
                />

                {/* Card Body */}
                <rect
                  width={node.width}
                  height={node.height}
                  rx={10}
                  fill="#0F1117"
                  stroke={isSelected ? accentColor : '#2A2F40'}
                  strokeWidth={isSelected ? 1.6 : 1.1}
                />

                {/* Header Band */}
                <path
                  d={`M 10 0 H ${node.width - 10} A 10 10 0 0 1 ${node.width} 10 V 26 H 0 V 10 A 10 10 0 0 1 10 0 Z`}
                  fill={headerFill}
                />
                <line x1={0} y1={26} x2={node.width} y2={26} stroke="#1E2230" strokeWidth={1} />

                <circle cx={12} cy={13} r={3.2} fill={badgeColor} />
                <text
                  x={21}
                  y={16.5}
                  fill="#ECEEF2"
                  fontSize="10.5"
                  fontWeight="600"
                  fontFamily="Inter, sans-serif"
                >
                  {node.label}
                </text>

                <text
                  x={12}
                  y={42}
                  fill="#636875"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {node.subtitle}
                </text>

                {/* Input Node Interactive Stepper */}
                {node.kind === 'input' && (
                  <g>
                    <g
                      data-node-control="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (node.id === 'in-a') setValA((v) => clamp(v - 1, -24, 24));
                        else setValB((v) => clamp(v - 1, -24, 24));
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <rect
                        x={12}
                        y={50}
                        width={24}
                        height={22}
                        rx={5}
                        fill="#161922"
                        stroke="#2A2F40"
                      />
                      <text
                        x={24}
                        y={65}
                        textAnchor="middle"
                        fill="#9499A6"
                        fontSize="13"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        -
                      </text>
                    </g>

                    <rect
                      x={41}
                      y={50}
                      width={64}
                      height={22}
                      rx={5}
                      fill="#0A0B0E"
                      stroke="#1E2230"
                    />
                    <text
                      x={73}
                      y={65}
                      textAnchor="middle"
                      fill="#ECEEF2"
                      fontSize="12"
                      fontWeight="600"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {nodeValue}
                    </text>

                    <g
                      data-node-control="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (node.id === 'in-a') setValA((v) => clamp(v + 1, -24, 24));
                        else setValB((v) => clamp(v + 1, -24, 24));
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <rect
                        x={110}
                        y={50}
                        width={24}
                        height={22}
                        rx={5}
                        fill="#161922"
                        stroke="#2A2F40"
                      />
                      <text
                        x={122}
                        y={65}
                        textAnchor="middle"
                        fill="#ECEEF2"
                        fontSize="13"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        +
                      </text>
                    </g>
                  </g>
                )}

                {/* Op Node */}
                {node.kind === 'op' && (
                  <g>
                    <g
                      data-node-control="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        cycleOp();
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <rect
                        x={12}
                        y={52}
                        width={54}
                        height={24}
                        rx={5}
                        fill="#161922"
                        stroke={accentColor}
                        strokeOpacity={0.7}
                      />
                      <text
                        x={39}
                        y={67.5}
                        textAnchor="middle"
                        fill="#ECEEF2"
                        fontSize="10.5"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {op}
                      </text>
                    </g>

                    <text
                      x={148}
                      y={68}
                      textAnchor="end"
                      fill="#9499A6"
                      fontSize="11.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      = {combinedVal}
                    </text>
                  </g>
                )}

                {/* Output Node */}
                {node.kind === 'output' && (
                  <g>
                    <text
                      x={12}
                      y={65}
                      fill="#22C55E"
                      fontSize="16"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {finalOutput}
                    </text>
                    <text
                      x={152}
                      y={64}
                      textAnchor="end"
                      fill="#636875"
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      x{gain} gain
                    </text>
                    <rect x={12} y={74} width={140} height={5} rx={2.5} fill="#161922" />
                    <rect
                      x={12}
                      y={74}
                      width={Math.round(140 * normalizedOut)}
                      height={5}
                      rx={2.5}
                      fill="#22C55E"
                    />
                  </g>
                )}

                {/* Input Ports */}
                {node.kind === 'op' && (
                  <>
                    <circle
                      cx={0}
                      cy={node.height * 0.44}
                      r={4.5}
                      fill="#0F1117"
                      stroke={accentColor}
                      strokeWidth={2}
                    />
                    <circle
                      cx={0}
                      cy={node.height * 0.74}
                      r={4.5}
                      fill="#0F1117"
                      stroke={accentColor}
                      strokeWidth={2}
                    />
                  </>
                )}
                {node.kind === 'output' && (
                  <circle
                    cx={0}
                    cy={node.height * 0.56}
                    r={4.5}
                    fill="#0F1117"
                    stroke="#22C55E"
                    strokeWidth={2}
                  />
                )}

                {/* Output Ports */}
                {node.kind !== 'output' && (
                  <circle
                    cx={node.width}
                    cy={node.height * 0.56}
                    r={4.5}
                    fill={accentColor}
                    stroke="#0A0B0E"
                    strokeWidth={1.8}
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Footer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-md border border-[#1E2230] bg-[#141720] px-2 py-1 font-mono text-[10.5px] text-[#9499A6]">
            <span>A:</span>
            <button
              type="button"
              onClick={() => setValA((v) => clamp(v - 1, -24, 24))}
              className="rounded p-0.5 hover:bg-[#1E2230] hover:text-[#ECEEF2] cursor-pointer"
              aria-label="Decrement Scalar A"
            >
              <Minus className="h-3 w-3" strokeWidth={1.75} />
            </button>
            <span className="min-w-[2ch] text-center tabular-nums text-[#ECEEF2]">{valA}</span>
            <button
              type="button"
              onClick={() => setValA((v) => clamp(v + 1, -24, 24))}
              className="rounded p-0.5 hover:bg-[#1E2230] hover:text-[#ECEEF2] cursor-pointer"
              aria-label="Increment Scalar A"
            >
              <Plus className="h-3 w-3" strokeWidth={1.75} />
            </button>
          </div>

          <div className="inline-flex items-center gap-1 rounded-md border border-[#1E2230] bg-[#141720] px-2 py-1 font-mono text-[10.5px] text-[#9499A6]">
            <span>B:</span>
            <button
              type="button"
              onClick={() => setValB((v) => clamp(v - 1, -24, 24))}
              className="rounded p-0.5 hover:bg-[#1E2230] hover:text-[#ECEEF2] cursor-pointer"
              aria-label="Decrement Scalar B"
            >
              <Minus className="h-3 w-3" strokeWidth={1.75} />
            </button>
            <span className="min-w-[2ch] text-center tabular-nums text-[#ECEEF2]">{valB}</span>
            <button
              type="button"
              onClick={() => setValB((v) => clamp(v + 1, -24, 24))}
              className="rounded p-0.5 hover:bg-[#1E2230] hover:text-[#ECEEF2] cursor-pointer"
              aria-label="Increment Scalar B"
            >
              <Plus className="h-3 w-3" strokeWidth={1.75} />
            </button>
          </div>

          <button
            type="button"
            onClick={cycleOp}
            className="inline-flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
          >
            <GitCommitHorizontal className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.7} />
            <span>Op: {op}</span>
          </button>

          <button
            type="button"
            onClick={() => setGain((g) => (g >= 4 ? 1 : g + 1))}
            className="inline-flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <Sparkles className="h-3 w-3 text-[#22C55E]" strokeWidth={1.6} />
            <span>Gain: x{gain}</span>
          </button>
        </div>

        <span className="font-mono text-[10px] text-[#636875]">
          Drag nodes · Click ALU op to switch
        </span>
      </div>
    </div>
  );
};
