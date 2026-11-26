import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Cpu,
  DollarSign,
  GitFork,
  SlidersHorizontal,
  Sparkles,
  Zap,
} from 'lucide-react';

export type RouterLaneId = 'local-9b' | 'fast-cloud' | 'frontier';

export interface RouterTestQuery {
  id: string;
  chip: string;
  query: string;
  intent: string;
  complexity: number;
  baseLane: RouterLaneId;
  confidence: number;
  avgTokens: number;
}

export interface ModelRouterFlowProps {
  /** Minimum classifier confidence (0.50 to 0.95, step 0.05) before escalating tier */
  confidenceThreshold?: number;
  /** Animated packet speed along active SVG routing lanes (0.5 to 2.0) */
  flowSpeed?: number;
  /** Displays cost-savings breakdown cards below the SVG diagram */
  showCostBreakdown?: boolean;
  /** Primary highlight color for classifier gate and fast-cloud lane */
  accentColor?: string;
  /** Optional utility classes applied to the outer router panel */
  className?: string;
}

interface LaneMeta {
  id: RouterLaneId;
  label: string;
  model: string;
  costPer1M: number;
  ttftMs: number;
  y: number;
  color: string;
}

const TEST_QUERIES: RouterTestQuery[] = [
  {
    id: 'json-fmt',
    chip: 'Format JSON',
    query: 'Convert CSV latency export into typed JSON schema array',
    intent: 'STRUCTURED_EXTRACT',
    complexity: 0.18,
    baseLane: 'local-9b',
    confidence: 0.93,
    avgTokens: 640,
  },
  {
    id: 'log-triage',
    chip: 'Log Triage',
    query: 'Extract HTTP 502 error codes from 45 ingress log lines',
    intent: 'LOG_CLASSIFY',
    complexity: 0.34,
    baseLane: 'local-9b',
    confidence: 0.76,
    avgTokens: 1120,
  },
  {
    id: 'sql-window',
    chip: 'SQL Retention',
    query: 'Write Postgres windowed query for 7-day cohort retention',
    intent: 'CODE_SYNTHESIS',
    complexity: 0.56,
    baseLane: 'fast-cloud',
    confidence: 0.87,
    avgTokens: 1450,
  },
  {
    id: 'auth-audit',
    chip: 'JWT Race Audit',
    query: 'Audit refresh-token rotation race across 3 Go handlers',
    intent: 'SECURITY_AUDIT',
    complexity: 0.72,
    baseLane: 'fast-cloud',
    confidence: 0.71,
    avgTokens: 2300,
  },
  {
    id: 'lockfree-proof',
    chip: 'Memory Proof',
    query: 'Verify Acquire/Release memory ordering invariant for SPSC ring',
    intent: 'FORMAL_REASONING',
    complexity: 0.94,
    baseLane: 'frontier',
    confidence: 0.92,
    avgTokens: 3400,
  },
];

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function evalBezierPoint(
  x0: number,
  y0: number,
  cx1: number,
  cy1: number,
  cx2: number,
  cy2: number,
  x1: number,
  y1: number,
  t: number,
): { x: number; y: number } {
  const u = 1 - t;
  const u2 = u * u;
  const t2 = t * t;
  return {
    x: u2 * u * x0 + 3 * u2 * t * cx1 + 3 * u * t2 * cx2 + t2 * t * x1,
    y: u2 * u * y0 + 3 * u2 * t * cy1 + 3 * u * t2 * cy2 + t2 * t * y1,
  };
}

function routeQuery(
  q: RouterTestQuery,
  threshold: number,
): { targetLane: RouterLaneId; escalated: boolean } {
  if (q.baseLane === 'local-9b') {
    if (q.confidence < threshold) {
      return {
        targetLane: q.confidence < threshold - 0.18 ? 'frontier' : 'fast-cloud',
        escalated: true,
      };
    }
    return { targetLane: 'local-9b', escalated: false };
  }
  if (q.baseLane === 'fast-cloud') {
    if (q.confidence < threshold) {
      return { targetLane: 'frontier', escalated: true };
    }
    return { targetLane: 'fast-cloud', escalated: false };
  }
  return { targetLane: 'frontier', escalated: false };
}

export const ModelRouterFlow: React.FC<ModelRouterFlowProps> = ({
  confidenceThreshold = 0.75,
  flowSpeed = 1.0,
  showCostBreakdown = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const [threshold, setThreshold] = useState<number>(() =>
    clamp(Math.round(confidenceThreshold / 0.05) * 0.05, 0.5, 0.95),
  );
  const [selectedQueryId, setSelectedQueryId] = useState<string>(TEST_QUERIES[1].id);
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);
  const [pulsePhase, setPulsePhase] = useState<number>(0.35);

  const phaseRef = useRef<number>(0.35);
  const safeSpeed = clamp(flowSpeed, 0.5, 2.0);

  useEffect(() => {
    setThreshold(clamp(Math.round(confidenceThreshold / 0.05) * 0.05, 0.5, 0.95));
  }, [confidenceThreshold]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return undefined;

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      phaseRef.current = (phaseRef.current + dt * 0.65 * safeSpeed) % 1;
      setPulsePhase(phaseRef.current);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [safeSpeed, reducedMotion]);

  const lanes: LaneMeta[] = useMemo(
    () => [
      {
        id: 'local-9b',
        label: 'Local 9B',
        model: 'Qwen-2.5 9B Q4',
        costPer1M: 0.02,
        ttftMs: 28,
        y: 44,
        color: '#22C55E',
      },
      {
        id: 'fast-cloud',
        label: 'Fast Cloud',
        model: 'Haiku-3.5 / Flash',
        costPer1M: 0.4,
        ttftMs: 110,
        y: 114,
        color: accentColor,
      },
      {
        id: 'frontier',
        label: 'Frontier Reasoning',
        model: 'Reasoner-R1 / Opus',
        costPer1M: 9.0,
        ttftMs: 420,
        y: 184,
        color: '#F59E0B',
      },
    ],
    [accentColor],
  );

  const activeQuery = useMemo(
    () => TEST_QUERIES.find((q) => q.id === selectedQueryId) ?? TEST_QUERIES[0],
    [selectedQueryId],
  );

  const routing = useMemo(() => routeQuery(activeQuery, threshold), [activeQuery, threshold]);
  const activeLaneMeta = lanes.find((l) => l.id === routing.targetLane) ?? lanes[1];

  // Calculate savings for active query and blended fleet (10M req/mo baseline)
  const economics = useMemo(() => {
    const frontierRate = 9.0;
    const querySavingsPct = ((frontierRate - activeLaneMeta.costPer1M) / frontierRate) * 100;

    let routedTotalCost = 0;
    let frontierTotalCost = 0;
    const weights = [0.35, 0.25, 0.2, 0.12, 0.08];

    TEST_QUERIES.forEach((q, idx) => {
      const r = routeQuery(q, threshold);
      const lane = lanes.find((l) => l.id === r.targetLane) ?? lanes[2];
      const volM = weights[idx] * 120; // 120M tokens/month simulated fleet
      routedTotalCost += volM * lane.costPer1M;
      frontierTotalCost += volM * frontierRate;
    });

    const monthlySavedUsd = Math.max(0, frontierTotalCost - routedTotalCost);
    const fleetSavingsPct =
      frontierTotalCost > 0 ? (monthlySavedUsd / frontierTotalCost) * 100 : 0;

    return {
      querySavingsPct,
      routedTotalCost,
      monthlySavedUsd,
      fleetSavingsPct,
    };
  }, [activeLaneMeta.costPer1M, lanes, threshold]);

  // SVG coordinates
  const srcX = 148;
  const srcY = 114;
  const gateX = 278;
  const gateY = 114;
  const targetX = 486;
  const rangePct = ((threshold - 0.5) / 0.45) * 100;

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <GitFork className="h-3.5 w-3.5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Cost-Aware Model Router
              </span>
              <span
                className="rounded border px-1.5 py-[1px] font-mono text-[10px] font-medium tabular-nums"
                style={{
                  borderColor: `${activeLaneMeta.color}55`,
                  backgroundColor: `${activeLaneMeta.color}18`,
                  color: activeLaneMeta.color,
                }}
              >
                {activeLaneMeta.label}
              </span>
              {routing.escalated && (
                <span className="inline-flex items-center gap-1 rounded border border-[#F59E0B]/50 bg-[#F59E0B]/15 px-1.5 py-[1px] font-mono text-[10px] text-[#FCD34D]">
                  <ArrowUpRight className="h-2.5 w-2.5" strokeWidth={1.5} />
                  Escalated
                </span>
              )}
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Semantic confidence gate routing queries across cost &amp; latency tiers
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[#1E2230] bg-[#161922] px-2.5 py-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
          <span className="font-mono text-[10.5px] text-[#9499A6]">Gate</span>
          <input
            type="range"
            min={0.5}
            max={0.95}
            step={0.05}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            aria-label="Confidence threshold"
            className="studio-range w-24"
            style={{ '--range-pct': `${rangePct}%` } as React.CSSProperties}
          />
          <span className="w-10 text-right font-mono text-[11px] font-medium text-[#ECEEF2] tabular-nums">
            {threshold.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Clickable Test Query Chips */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#1E2230] bg-[#0A0B0E] px-4 py-2.5">
        <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#636875]">
          Test Query:
        </span>
        {TEST_QUERIES.map((q) => {
          const active = q.id === activeQuery.id;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setSelectedQueryId(q.id)}
              className={`rounded-md border px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
                active
                  ? 'text-[#ECEEF2]'
                  : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
              }`}
              style={
                active
                  ? {
                      borderColor: accentColor,
                      backgroundColor: `${accentColor}1E`,
                    }
                  : undefined
              }
            >
              {q.chip}
            </button>
          );
        })}
      </div>

      {/* Animated SVG Routing Topology */}
      <div className="bg-[#0B0D13] px-3 py-3">
        <svg
          viewBox="0 0 720 228"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Animated LLM intent router lanes"
        >
          <defs>
            <filter id={`glow-${uid}`} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle Blueprint Grid Lines */}
          <g stroke="#161922" strokeWidth={1}>
            <line x1={0} y1={57} x2={720} y2={57} />
            <line x1={0} y1={114} x2={720} y2={114} />
            <line x1={0} y1={171} x2={720} y2={171} />
          </g>

          {/* Ingress Link: Query -> Classifier */}
          <path
            d={`M ${srcX} ${srcY} L ${gateX - 58} ${gateY}`}
            fill="none"
            stroke={activeLaneMeta.color}
            strokeOpacity={0.7}
            strokeWidth={2}
          />
          {!reducedMotion && (
            <circle
              cx={srcX + ((gateX - 58 - srcX) * ((pulsePhase * 1.8) % 1))}
              cy={srcY}
              r={3}
              fill={activeLaneMeta.color}
              filter={`url(#glow-${uid})`}
            />
          )}

          {/* Routing Bezier Lanes */}
          {lanes.map((lane) => {
            const isActive = lane.id === routing.targetLane;
            const startX = gateX + 58;
            const startY = gateY;
            const cx1 = startX + 74;
            const cy1 = startY;
            const cx2 = targetX - 74;
            const cy2 = lane.y;
            const d = `M ${startX} ${startY} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${targetX} ${lane.y}`;

            const pkt1 = evalBezierPoint(startX, startY, cx1, cy1, cx2, cy2, targetX, lane.y, pulsePhase);
            const pkt2 = evalBezierPoint(
              startX,
              startY,
              cx1,
              cy1,
              cx2,
              cy2,
              targetX,
              lane.y,
              (pulsePhase + 0.5) % 1,
            );

            return (
              <g key={lane.id}>
                <path
                  d={d}
                  fill="none"
                  stroke={isActive ? lane.color : '#1E2230'}
                  strokeWidth={isActive ? 2.5 : 1.25}
                  strokeOpacity={isActive ? 0.9 : 0.75}
                  strokeDasharray={isActive && routing.escalated ? '6 4' : undefined}
                />

                {isActive && !reducedMotion && (
                  <>
                    <circle
                      cx={pkt1.x}
                      cy={pkt1.y}
                      r={4}
                      fill={lane.color}
                      filter={`url(#glow-${uid})`}
                    />
                    <circle
                      cx={pkt2.x}
                      cy={pkt2.y}
                      r={2.8}
                      fill="#ECEEF2"
                      fillOpacity={0.9}
                    />
                  </>
                )}

                {/* Lane Target Card */}
                <g transform={`translate(${targetX}, ${lane.y - 26})`}>
                  <rect
                    x={0}
                    y={0}
                    width={220}
                    height={52}
                    rx={8}
                    fill={isActive ? '#161922' : '#0F1117'}
                    stroke={isActive ? lane.color : '#1E2230'}
                    strokeWidth={isActive ? 1.75 : 1}
                  />
                  <circle cx={15} cy={19} r={4} fill={lane.color} opacity={isActive ? 1 : 0.35} />
                  <text
                    x={26}
                    y={23}
                    fill={isActive ? '#ECEEF2' : '#9499A6'}
                    fontSize={12}
                    fontWeight={600}
                    fontFamily="var(--font-sans)"
                  >
                    {lane.label}
                  </text>
                  <text
                    x={26}
                    y={39}
                    fill="#636875"
                    fontSize={10}
                    fontFamily="var(--font-mono)"
                  >
                    {lane.model}
                  </text>
                  <text
                    x={208}
                    y={22}
                    textAnchor="end"
                    fill={isActive ? lane.color : '#636875'}
                    fontSize={10.5}
                    fontWeight={600}
                    fontFamily="var(--font-mono)"
                  >
                    ${lane.costPer1M.toFixed(2)}/1M
                  </text>
                  <text
                    x={208}
                    y={39}
                    textAnchor="end"
                    fill="#9499A6"
                    fontSize={9.5}
                    fontFamily="var(--font-mono)"
                  >
                    {lane.ttftMs}ms TTFT
                  </text>
                </g>
              </g>
            );
          })}

          {/* Left: Incoming Query Node */}
          <g transform={`translate(14, ${srcY - 34})`}>
            <rect
              x={0}
              y={0}
              width={134}
              height={68}
              rx={8}
              fill="#161922"
              stroke="#2A2F40"
              strokeWidth={1}
            />
            <text
              x={10}
              y={18}
              fill="#636875"
              fontSize={9.5}
              fontFamily="var(--font-mono)"
            >
              INGRESS PROMPT
            </text>
            <text
              x={10}
              y={35}
              fill="#ECEEF2"
              fontSize={11}
              fontWeight={600}
              fontFamily="var(--font-sans)"
            >
              {activeQuery.chip}
            </text>
            <text
              x={10}
              y={53}
              fill={accentColor}
              fontSize={9.5}
              fontFamily="var(--font-mono)"
            >
              {activeQuery.avgTokens} est tok
            </text>
          </g>

          {/* Center: Intent Classifier Gate */}
          <g transform={`translate(${gateX - 58}, ${gateY - 40})`}>
            <rect
              x={0}
              y={0}
              width={116}
              height={80}
              rx={10}
              fill="#161922"
              stroke={routing.escalated ? '#F59E0B' : activeLaneMeta.color}
              strokeWidth={1.5}
            />
            <text
              x={58}
              y={18}
              textAnchor="middle"
              fill="#9499A6"
              fontSize={9.5}
              fontFamily="var(--font-mono)"
            >
              INTENT GATE
            </text>
            <text
              x={58}
              y={36}
              textAnchor="middle"
              fill="#ECEEF2"
              fontSize={10.5}
              fontWeight={600}
              fontFamily="var(--font-mono)"
            >
              conf {activeQuery.confidence.toFixed(2)}
            </text>
            <text
              x={58}
              y={52}
              textAnchor="middle"
              fill={routing.escalated ? '#F59E0B' : '#22C55E'}
              fontSize={9.5}
              fontFamily="var(--font-mono)"
            >
              {routing.escalated ? `< ${threshold.toFixed(2)} ESCALATE` : `>= ${threshold.toFixed(2)} PASS`}
            </text>
            <text
              x={58}
              y={68}
              textAnchor="middle"
              fill="#636875"
              fontSize={8.5}
              fontFamily="var(--font-mono)"
            >
              {activeQuery.intent}
            </text>
          </g>
        </svg>

        {/* Active Prompt Caption */}
        <div className="mt-1 flex items-center justify-between gap-2 rounded-lg border border-[#1E2230] bg-[#0A0B0E] px-3 py-1.5 font-mono text-[10.5px]">
          <span className="truncate text-[#C8CCD6]">
            &ldquo;{activeQuery.query}&rdquo;
          </span>
          <span className="shrink-0 text-[#636875] tabular-nums">
            complexity {(activeQuery.complexity * 100).toFixed(0)}%
          </span>
        </div>
      </div>

      {/* Cost Savings Readout */}
      {showCostBreakdown && (
        <div className="grid grid-cols-1 gap-2.5 border-t border-[#1E2230] bg-[#0F1117] p-4 sm:grid-cols-3">
          <div className="rounded-lg border border-[#1E2230] bg-[#0B0D13] p-2.5">
            <div className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
              <Zap className="h-3 w-3 text-[#22C55E]" strokeWidth={1.5} />
              <span>Query Cost Savings</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
              <span className="text-[16px] font-semibold text-[#22C55E]">
                {economics.querySavingsPct.toFixed(1)}%
              </span>
              <span className="text-[10.5px] text-[#9499A6]">vs $9.00/1M frontier</span>
            </div>
          </div>

          <div className="rounded-lg border border-[#1E2230] bg-[#0B0D13] p-2.5">
            <div className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
              <DollarSign className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
              <span>Fleet Monthly Saved</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
              <span className="text-[16px] font-semibold text-[#ECEEF2]">
                ${Math.round(economics.monthlySavedUsd).toLocaleString('en-US')}
              </span>
              <span className="text-[10.5px] text-[#22C55E]">
                ({economics.fleetSavingsPct.toFixed(0)}% off)
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-[#1E2230] bg-[#0B0D13] p-2.5">
            <div className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
              <Cpu className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
              <span>Dispatch Decision</span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-[#ECEEF2]">
              <Sparkles className="h-3 w-3 shrink-0" style={{ color: activeLaneMeta.color }} strokeWidth={1.5} />
              <span className="truncate">
                {activeLaneMeta.model} · {activeLaneMeta.ttftMs}ms
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
