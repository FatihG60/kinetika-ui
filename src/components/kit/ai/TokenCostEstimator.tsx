import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Coins,
  Database,
  TrendingDown,
} from 'lucide-react';

export type ModelTierId = 'edge-9b' | 'flash-mini' | 'pro-37' | 'frontier-ultra';

export interface TokenCostEstimatorProps {
  /** Average input prompt tokens per request (500 to 16000, step 500) */
  inputTokens?: number;
  /** Average generated output tokens per request (200 to 4000, step 200) */
  outputTokens?: number;
  /** Prompt cache hit ratio percentage (0 to 95, step 5) */
  cacheHitPct?: number;
  /** Daily request volume (1000 to 100000, step 1000) */
  dailyRequests?: number;
  /** Primary highlight color for uncached input bars and sliders */
  accentColor?: string;
  /** Optional utility classes applied to the outer estimator card */
  className?: string;
}

interface TierSpec {
  id: ModelTierId;
  name: string;
  subtitle: string;
  inputPer1M: number;
  cachedPer1M: number;
  outputPer1M: number;
}

const MODEL_TIERS: TierSpec[] = [
  {
    id: 'edge-9b',
    name: 'Edge 9B',
    subtitle: 'Local / Distilled',
    inputPer1M: 0.08,
    cachedPer1M: 0.02,
    outputPer1M: 0.24,
  },
  {
    id: 'flash-mini',
    name: 'Flash Mini',
    subtitle: 'Low-Latency Cloud',
    inputPer1M: 0.3,
    cachedPer1M: 0.06,
    outputPer1M: 1.2,
  },
  {
    id: 'pro-37',
    name: 'Pro 3.7',
    subtitle: 'Workhorse Coding',
    inputPer1M: 3.0,
    cachedPer1M: 0.3,
    outputPer1M: 15.0,
  },
  {
    id: 'frontier-ultra',
    name: 'Frontier Ultra',
    subtitle: 'Deep Reasoning',
    inputPer1M: 15.0,
    cachedPer1M: 1.5,
    outputPer1M: 75.0,
  },
];

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function snapStep(val: number, min: number, max: number, step: number): number {
  const clamped = clamp(val, min, max);
  const k = Math.round((clamped - min) / step);
  return clamp(min + k * step, min, max);
}

function formatUsd(val: number): string {
  if (val >= 10000) return `$${Math.round(val).toLocaleString('en-US')}`;
  if (val >= 100) return `$${val.toFixed(0)}`;
  return `$${val.toFixed(2)}`;
}

export const TokenCostEstimator: React.FC<TokenCostEstimatorProps> = ({
  inputTokens = 4000,
  outputTokens = 800,
  cacheHitPct = 60,
  dailyRequests = 15000,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const [localInput, setLocalInput] = useState<number>(() =>
    snapStep(inputTokens, 500, 16000, 500),
  );
  const [localOutput, setLocalOutput] = useState<number>(() =>
    snapStep(outputTokens, 200, 4000, 200),
  );
  const [localCache, setLocalCache] = useState<number>(() =>
    snapStep(cacheHitPct, 0, 95, 5),
  );
  const [localRequests, setLocalRequests] = useState<number>(() =>
    snapStep(dailyRequests, 1000, 100000, 1000),
  );
  const [selectedTier, setSelectedTier] = useState<ModelTierId>('pro-37');

  useEffect(() => {
    setLocalInput(snapStep(inputTokens, 500, 16000, 500));
  }, [inputTokens]);

  useEffect(() => {
    setLocalOutput(snapStep(outputTokens, 200, 4000, 200));
  }, [outputTokens]);

  useEffect(() => {
    setLocalCache(snapStep(cacheHitPct, 0, 95, 5));
  }, [cacheHitPct]);

  useEffect(() => {
    setLocalRequests(snapStep(dailyRequests, 1000, 100000, 1000));
  }, [dailyRequests]);

  const breakdown = useMemo(() => {
    const monthlyReq = localRequests * 30;
    const monthlyInputM = (monthlyReq * localInput) / 1_000_000;
    const monthlyOutputM = (monthlyReq * localOutput) / 1_000_000;
    const cacheRatio = localCache / 100;
    const uncachedInputM = monthlyInputM * (1 - cacheRatio);
    const cachedInputM = monthlyInputM * cacheRatio;

    const rows = MODEL_TIERS.map((tier) => {
      const uncachedCost = uncachedInputM * tier.inputPer1M;
      const cachedCost = cachedInputM * tier.cachedPer1M;
      const outputCost = monthlyOutputM * tier.outputPer1M;
      const totalNet = uncachedCost + cachedCost + outputCost;
      const baselineNoCache = monthlyInputM * tier.inputPer1M + outputCost;
      const saved = Math.max(0, baselineNoCache - totalNet);
      return {
        tier,
        uncachedCost,
        cachedCost,
        outputCost,
        totalNet,
        baselineNoCache,
        saved,
      };
    });

    const maxScale = Math.max(...rows.map((r) => r.baselineNoCache), 1);

    return {
      rows,
      maxScale,
      monthlyReq,
      totalTokensB: (monthlyReq * (localInput + localOutput)) / 1_000_000_000,
    };
  }, [localInput, localOutput, localCache, localRequests]);

  const activeRow =
    breakdown.rows.find((r) => r.tier.id === selectedTier) ?? breakdown.rows[2];

  const sliders = [
    {
      label: 'Input Tokens / Req',
      value: localInput,
      min: 500,
      max: 16000,
      step: 500,
      display: `${localInput.toLocaleString('en-US')} tok`,
      onChange: setLocalInput,
    },
    {
      label: 'Output Tokens / Req',
      value: localOutput,
      min: 200,
      max: 4000,
      step: 200,
      display: `${localOutput.toLocaleString('en-US')} tok`,
      onChange: setLocalOutput,
    },
    {
      label: 'Prompt Cache Hit',
      value: localCache,
      min: 0,
      max: 95,
      step: 5,
      display: `${localCache}%`,
      onChange: setLocalCache,
    },
    {
      label: 'Daily Requests',
      value: localRequests,
      min: 1000,
      max: 100000,
      step: 1000,
      display: `${(localRequests / 1000).toFixed(0)}k / day`,
      onChange: setLocalRequests,
    },
  ];

  // SVG stacked bar geometry
  const barX = 148;
  const barMaxW = 438;
  const rowH = 44;
  const topY = 26;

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
            <Calculator className="h-3.5 w-3.5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Token Cost &amp; Cache Estimator
              </span>
              <span className="rounded border border-[#22C55E]/40 bg-[#22C55E]/15 px-1.5 py-[1px] font-mono text-[10px] font-medium text-[#22C55E] tabular-nums">
                Saving {formatUsd(activeRow.saved)}/mo on {activeRow.tier.name}
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              30-day projection · {breakdown.totalTokensB.toFixed(2)}B monthly tokens across {(breakdown.monthlyReq / 1000).toFixed(0)}k requests
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 font-mono text-[10px] text-[#9499A6]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: accentColor }} />
            Uncached In
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-[#22C55E]" />
            Cached In
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-[#F59E0B]" />
            Output
          </span>
        </div>
      </div>

      {/* 4 Parameter Sliders */}
      <div className="grid grid-cols-1 gap-3 border-b border-[#1E2230] bg-[#0A0B0E] p-4 sm:grid-cols-2">
        {sliders.map((s) => {
          const pct = ((s.value - s.min) / (s.max - s.min)) * 100;
          return (
            <div
              key={s.label}
              className="rounded-lg border border-[#1E2230] bg-[#161922]/60 px-3 py-2"
            >
              <div className="mb-1.5 flex items-center justify-between font-mono text-[10.5px]">
                <span className="text-[#9499A6]">{s.label}</span>
                <span className="font-semibold text-[#ECEEF2] tabular-nums">{s.display}</span>
              </div>
              <input
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={s.value}
                onChange={(e) => s.onChange(Number(e.target.value))}
                aria-label={s.label}
                className="studio-range w-full"
                style={{ '--range-pct': `${pct}%` } as React.CSSProperties}
              />
            </div>
          );
        })}
      </div>

      {/* Stacked SVG Bar Chart */}
      <div className="bg-[#0B0D13] px-3 py-3">
        <svg
          viewBox="0 0 720 212"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Stacked monthly cost comparison across four LLM tiers"
        >
          {/* Baseline X-axis guidance */}
          <text
            x={barX}
            y={14}
            fill="#636875"
            fontSize={9.5}
            fontFamily="var(--font-mono)"
          >
            MONTHLY NET SPEND (DASHED CAP = 0% CACHE BASELINE)
          </text>
          <text
            x={708}
            y={14}
            textAnchor="end"
            fill="#636875"
            fontSize={9.5}
            fontFamily="var(--font-mono)"
          >
            NET / SAVED
          </text>

          {breakdown.rows.map((row, idx) => {
            const y = topY + idx * rowH;
            const isSelected = row.tier.id === selectedTier;
            const wUncached = Math.max(
              row.uncachedCost > 0 ? 2 : 0,
              (row.uncachedCost / breakdown.maxScale) * barMaxW,
            );
            const wCached = Math.max(
              row.cachedCost > 0 ? 2 : 0,
              (row.cachedCost / breakdown.maxScale) * barMaxW,
            );
            const wOutput = Math.max(
              row.outputCost > 0 ? 2 : 0,
              (row.outputCost / breakdown.maxScale) * barMaxW,
            );
            const wBaseline = Math.max(4, (row.baselineNoCache / breakdown.maxScale) * barMaxW);

            return (
              <g
                key={row.tier.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedTier(row.tier.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedTier(row.tier.id);
                  }
                }}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={6}
                  y={y}
                  width={708}
                  height={38}
                  rx={7}
                  fill={isSelected ? '#161922' : 'transparent'}
                  stroke={isSelected ? accentColor : 'transparent'}
                  strokeOpacity={0.65}
                  strokeWidth={1}
                />

                <text
                  x={14}
                  y={y + 16}
                  fill={isSelected ? '#ECEEF2' : '#C8CCD6'}
                  fontSize={11.5}
                  fontWeight={600}
                  fontFamily="var(--font-sans)"
                >
                  {row.tier.name}
                </text>
                <text
                  x={14}
                  y={y + 30}
                  fill="#636875"
                  fontSize={9.5}
                  fontFamily="var(--font-mono)"
                >
                  {row.tier.subtitle}
                </text>

                {/* Baseline Ghost Outline */}
                <rect
                  x={barX}
                  y={y + 11}
                  width={wBaseline}
                  height={16}
                  rx={3}
                  fill="none"
                  stroke="#2A2F40"
                  strokeDasharray="3 3"
                  strokeWidth={1}
                />

                {/* Stacked Cost Segments */}
                <rect
                  x={barX}
                  y={y + 11}
                  width={wUncached}
                  height={16}
                  rx={2}
                  fill={accentColor}
                />
                <rect
                  x={barX + wUncached}
                  y={y + 11}
                  width={wCached}
                  height={16}
                  fill="#22C55E"
                />
                <rect
                  x={barX + wUncached + wCached}
                  y={y + 11}
                  width={wOutput}
                  height={16}
                  rx={2}
                  fill="#F59E0B"
                />

                {/* Net Cost & Savings */}
                <text
                  x={704}
                  y={y + 16}
                  textAnchor="end"
                  fill="#ECEEF2"
                  fontSize={11.5}
                  fontWeight={600}
                  fontFamily="var(--font-mono)"
                >
                  {formatUsd(row.totalNet)}/mo
                </text>
                <text
                  x={704}
                  y={y + 30}
                  textAnchor="end"
                  fill="#22C55E"
                  fontSize={9.5}
                  fontFamily="var(--font-mono)"
                >
                  -{formatUsd(row.saved)} cached
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Tier Unit Economics Strip */}
      <div className="grid grid-cols-1 gap-2.5 border-t border-[#1E2230] bg-[#0F1117] p-4 sm:grid-cols-3">
        <div className="rounded-lg border border-[#1E2230] bg-[#0B0D13] p-2.5">
          <div className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
            <Coins className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
            <span>{activeRow.tier.name} Net Spend</span>
          </div>
          <div className="mt-1 font-mono text-[15px] font-semibold text-[#ECEEF2] tabular-nums">
            {formatUsd(activeRow.totalNet)}
            <span className="ml-1.5 text-[10px] font-normal text-[#636875]">
              / mo ({formatUsd(activeRow.baselineNoCache)} uncached)
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-[#1E2230] bg-[#0B0D13] p-2.5">
          <div className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
            <TrendingDown className="h-3 w-3 text-[#22C55E]" strokeWidth={1.5} />
            <span>Monthly Cache Savings</span>
          </div>
          <div className="mt-1 font-mono text-[15px] font-semibold text-[#22C55E] tabular-nums">
            {formatUsd(activeRow.saved)}
            <span className="ml-1.5 text-[10px] font-normal text-[#9499A6]">
              ({activeRow.baselineNoCache > 0
                ? ((activeRow.saved / activeRow.baselineNoCache) * 100).toFixed(1)
                : '0.0'}
              % reduction)
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-[#1E2230] bg-[#0B0D13] p-2.5">
          <div className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
            <Database className="h-3 w-3 text-[#F59E0B]" strokeWidth={1.5} />
            <span>Segment Breakdown</span>
          </div>
          <div className="mt-1 font-mono text-[10.5px] text-[#C8CCD6] tabular-nums">
            In {formatUsd(activeRow.uncachedCost)} · Cache {formatUsd(activeRow.cachedCost)} · Out{' '}
            {formatUsd(activeRow.outputCost)}
          </div>
        </div>
      </div>
    </div>
  );
};
