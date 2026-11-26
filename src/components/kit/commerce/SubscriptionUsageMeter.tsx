import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Calendar, Flame, Gauge, RotateCcw } from 'lucide-react';

export type BillingCycle = 'monthly' | 'annual';

export interface UsageQuotaMetric {
  id: string;
  label: string;
  used: number;
  limit: number;
  unit: string;
  overageRatePerUnit: number;
}

export interface SubscriptionUsageMeterProps {
  /** Active billing cadence controlling plan base rate and cycle display */
  billingCycle?: BillingCycle;
  /** Elapsed cycle percentage (10-95) used to project end-of-cycle consumption */
  cycleDayProgress?: number;
  /** Shows projected end-of-cycle markers and forecast percentages */
  showProjection?: boolean;
  /** Primary accent hex color for healthy quota segments */
  accentColor?: string;
  /** Subscription tier title */
  planName?: string;
  /** Optional custom metered usage rows */
  metrics?: UsageQuotaMetric[];
  /** Optional utility classes applied to the outer container */
  className?: string;
}

export const DEFAULT_USAGE_METRICS: UsageQuotaMetric[] = [
  {
    id: 'api-calls',
    label: 'Edge API Requests',
    used: 4.1,
    limit: 5.0,
    unit: 'M req',
    overageRatePerUnit: 12,
  },
  {
    id: 'bandwidth',
    label: 'Global Egress Bandwidth',
    used: 860,
    limit: 1000,
    unit: 'GB',
    overageRatePerUnit: 0.09,
  },
  {
    id: 'vectors',
    label: 'Vector Index Storage',
    used: 112,
    limit: 100,
    unit: 'GB',
    overageRatePerUnit: 1.4,
  },
  {
    id: 'builds',
    label: 'Compute Build Minutes',
    used: 1840,
    limit: 3000,
    unit: 'min',
    overageRatePerUnit: 0.015,
  },
];

const SEGMENT_COUNT = 24;

function formatMetricVal(val: number): string {
  if (val >= 100) return Math.round(val).toLocaleString('en-US');
  return val.toFixed(1);
}

export const SubscriptionUsageMeter: React.FC<SubscriptionUsageMeterProps> = ({
  billingCycle = 'monthly',
  cycleDayProgress = 65,
  showProjection = true,
  accentColor = '#3B82F6',
  planName = 'Scale Telemetry',
  metrics = DEFAULT_USAGE_METRICS,
  className = '',
}) => {
  const safeProgress = Number.isFinite(cycleDayProgress)
    ? Math.max(10, Math.min(95, cycleDayProgress))
    : 65;

  const [cycle, setCycle] = useState<BillingCycle>(billingCycle);
  const [rows, setRows] = useState<UsageQuotaMetric[]>(metrics);

  useEffect(() => {
    setCycle(billingCycle);
  }, [billingCycle]);

  useEffect(() => {
    setRows(metrics);
  }, [metrics]);

  const computed = useMemo(() => {
    const progressRatio = safeProgress / 100;
    let totalOverageCost = 0;
    let overageCount = 0;

    const enriched = rows.map((row) => {
      const safeLimit = Math.max(0.001, row.limit);
      const usageRatio = row.used / safeLimit;
      const usagePct = usageRatio * 100;
      const projectedTotal = row.used / progressRatio;
      const projectedRatio = projectedTotal / safeLimit;
      const projectedPct = projectedRatio * 100;
      const overageUnits = Math.max(0, row.used - safeLimit);
      const overageCost = overageUnits * row.overageRatePerUnit;

      if (overageUnits > 0) {
        totalOverageCost += overageCost;
        overageCount += 1;
      }

      const statusColor =
        usagePct >= 100 ? '#EF4444' : usagePct >= 75 ? '#F59E0B' : accentColor;

      return {
        ...row,
        usagePct,
        projectedPct,
        overageUnits,
        overageCost,
        statusColor,
      };
    });

    const baseMonthly = cycle === 'annual' ? 199 : 249;
    return {
      enriched,
      totalOverageCost,
      overageCount,
      baseMonthly,
      estimatedInvoice: baseMonthly + totalOverageCost,
    };
  }, [rows, safeProgress, accentColor, cycle]);

  const handleSimulateSpike = () => {
    setRows((prev) =>
      prev.map((m, idx) => ({
        ...m,
        used: Number((m.used * (idx % 2 === 0 ? 1.18 : 1.12)).toFixed(2)),
      }))
    );
  };

  const handleReset = () => {
    setRows(metrics);
  };

  const elapsedDays = Math.round((safeProgress / 100) * 30);

  return (
    <div
      className={`w-full max-w-[660px] rounded-xl border border-[#1E2230] bg-[#0F1117] p-4 sm:p-5 text-[#ECEEF2] shadow-2xl ${className}`}
    >
      {/* Top Plan Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] pb-3.5">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Gauge className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13.5px] font-semibold text-[#ECEEF2]">{planName}</span>
              {computed.overageCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded border border-[#EF4444]/40 bg-[#EF4444]/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#EF4444]">
                  <AlertTriangle className="h-2.5 w-2.5" strokeWidth={2} />
                  <span>{computed.overageCount} OVERAGE</span>
                </span>
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-2 font-mono text-[10.5px] tabular-nums text-[#636875]">
              <Calendar className="h-3 w-3" strokeWidth={1.6} />
              <span>
                Day {elapsedDays} of 30 ({safeProgress}% cycle elapsed)
              </span>
            </div>
          </div>
        </div>

        {/* Billing Cycle Toggle */}
        <div className="flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#0A0B0E] p-0.5">
          <button
            type="button"
            onClick={() => setCycle('monthly')}
            className={`rounded px-2.5 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
              cycle === 'monthly'
                ? 'bg-[#161922] text-[#ECEEF2]'
                : 'text-[#636875] hover:text-[#9499A6]'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setCycle('annual')}
            className={`flex items-center gap-1 rounded px-2.5 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
              cycle === 'annual'
                ? 'bg-[#161922] text-[#ECEEF2]'
                : 'text-[#636875] hover:text-[#9499A6]'
            }`}
          >
            <span>Annual</span>
            <span className="text-[#22C55E]">-20%</span>
          </button>
        </div>
      </div>

      {/* Quota Rows with Segmented SVG Gauges */}
      <div className="space-y-3">
        {computed.enriched.map((item) => {
          const filledSegments = Math.min(
            SEGMENT_COUNT,
            Math.round((Math.min(100, item.usagePct) / 100) * SEGMENT_COUNT)
          );
          const projClamped = Math.min(100, item.projectedPct);
          const isOver = item.usagePct >= 100;
          const isWarn = !isOver && item.usagePct >= 75;

          const gaugeW = 420;
          const gaugeH = 26;
          const segGap = 3;
          const segW = (gaugeW - segGap * (SEGMENT_COUNT - 1)) / SEGMENT_COUNT;
          const projX = Math.min(gaugeW - 1, Math.max(1, (projClamped / 100) * gaugeW));
          const cycleX = (safeProgress / 100) * gaugeW;

          return (
            <div
              key={item.id}
              className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[12.5px] font-medium text-[#ECEEF2]">{item.label}</span>
                  {isOver && (
                    <span className="rounded border border-[#EF4444]/40 bg-[#EF4444]/10 px-1.5 py-0.5 font-mono text-[9.5px] text-[#EF4444]">
                      +${item.overageCost.toFixed(2)} overage
                    </span>
                  )}
                  {isWarn && (
                    <span className="rounded border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-1.5 py-0.5 font-mono text-[9.5px] text-[#F59E0B]">
                      NEAR LIMIT
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
                  <span className="text-[#ECEEF2]">
                    {formatMetricVal(item.used)}{' '}
                    <span className="text-[#636875]">
                      / {formatMetricVal(item.limit)} {item.unit}
                    </span>
                  </span>
                  <span className="font-semibold" style={{ color: item.statusColor }}>
                    {Math.round(item.usagePct)}%
                  </span>
                </div>
              </div>

              {/* Segmented SVG Gauge */}
              <svg
                viewBox={`0 0 ${gaugeW} ${gaugeH}`}
                className="h-6 w-full overflow-visible"
                role="img"
                aria-label={`${item.label} at ${Math.round(item.usagePct)} percent`}
              >
                {Array.from({ length: SEGMENT_COUNT }).map((_, segIdx) => {
                  const x = segIdx * (segW + segGap);
                  const active = segIdx < filledSegments;
                  const segPct = ((segIdx + 1) / SEGMENT_COUNT) * 100;
                  const projectedLit =
                    showProjection && !active && segPct <= item.projectedPct;

                  let fill = '#161922';
                  let opacity = 1;
                  if (active) {
                    fill = item.statusColor;
                  } else if (projectedLit) {
                    fill = item.projectedPct >= 100 ? '#EF4444' : item.statusColor;
                    opacity = 0.25;
                  }

                  return (
                    <rect
                      key={`${item.id}-seg-${segIdx}`}
                      x={x}
                      y={5}
                      width={segW}
                      height={14}
                      rx={2}
                      fill={fill}
                      fillOpacity={opacity}
                    />
                  );
                })}

                {/* Cycle Elapsed Marker */}
                <line
                  x1={cycleX}
                  y1={2}
                  x2={cycleX}
                  y2={22}
                  stroke="#636875"
                  strokeWidth={1.2}
                  strokeDasharray="2 2"
                />

                {/* Projected End-of-Cycle Marker */}
                {showProjection && (
                  <g>
                    <line
                      x1={projX}
                      y1={1}
                      x2={projX}
                      y2={23}
                      stroke={item.projectedPct >= 100 ? '#EF4444' : '#ECEEF2'}
                      strokeWidth={1.75}
                    />
                    <polygon
                      points={`${projX - 3.5},0 ${projX + 3.5},0 ${projX},4`}
                      fill={item.projectedPct >= 100 ? '#EF4444' : '#ECEEF2'}
                    />
                  </g>
                )}
              </svg>

              {showProjection && (
                <div className="mt-1 flex items-center justify-between font-mono text-[10px] tabular-nums text-[#636875]">
                  <span>Cycle pace marker: {safeProgress}%</span>
                  <span
                    className={
                      item.projectedPct >= 100 ? 'text-[#EF4444]' : 'text-[#9499A6]'
                    }
                  >
                    Projected cycle end: {Math.round(item.projectedPct)}%
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Simulation & Invoice Readout */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2230] pt-3.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSimulateSpike}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1.5 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
          >
            <Flame className="h-3.5 w-3.5 text-[#F59E0B]" strokeWidth={1.75} />
            <span>Simulate Traffic Burst</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-md border border-[#1E2230] bg-[#0A0B0E] px-2.5 py-1.5 font-mono text-[11px] text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
            <span>Reset</span>
          </button>
        </div>

        <div className="flex items-center gap-4 font-mono text-[11.5px] tabular-nums">
          <div className="text-right">
            <div className="text-[9.5px] uppercase text-[#636875]">Base + Overage</div>
            <div className="text-[#9499A6]">
              ${computed.baseMonthly.toFixed(0)} + ${computed.totalOverageCost.toFixed(2)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[9.5px] uppercase text-[#636875]">Est. Cycle Bill</div>
            <div className="text-[15px] font-semibold" style={{ color: accentColor }}>
              ${computed.estimatedInvoice.toFixed(2)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
