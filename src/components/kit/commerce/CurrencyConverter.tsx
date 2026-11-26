import React, { useEffect, useId, useMemo, useState } from 'react';
import { ArrowLeftRight, Globe, TrendingDown, TrendingUp } from 'lucide-react';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'TRY' | 'CHF';

export interface FxPairHistory {
  day: string;
  rate: number;
}

export interface CurrencyConverterProps {
  /** Base source currency code */
  baseCurrency?: CurrencyCode;
  /** Target quote currency code */
  quoteCurrency?: CurrencyCode;
  /** Institutional desk spread in basis points (100 bps = 1.00%) */
  spreadBps?: number;
  /** Applies desk spread deduction to the converted output */
  applySpread?: boolean;
  /** Primary accent hex color for sparkline curve and active highlights */
  accentColor?: string;
  /** Initial notional base amount */
  defaultAmount?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface CurrencyMeta {
  code: CurrencyCode;
  name: string;
  usdPerUnit: number;
  decimals: number;
  trendBias: number[];
}

const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  USD: {
    code: 'USD',
    name: 'US Dollar',
    usdPerUnit: 1.0,
    decimals: 2,
    trendBias: [0, 0, 0, 0, 0, 0, 0],
  },
  EUR: {
    code: 'EUR',
    name: 'Euro',
    usdPerUnit: 1.0842,
    decimals: 2,
    trendBias: [-0.008, -0.005, -0.006, -0.002, 0.001, -0.001, 0],
  },
  GBP: {
    code: 'GBP',
    name: 'British Pound',
    usdPerUnit: 1.2715,
    decimals: 2,
    trendBias: [-0.011, -0.009, -0.004, -0.005, -0.002, 0.002, 0],
  },
  JPY: {
    code: 'JPY',
    name: 'Japanese Yen',
    usdPerUnit: 0.00658,
    decimals: 0,
    trendBias: [0.009, 0.007, 0.008, 0.004, 0.002, 0.001, 0],
  },
  TRY: {
    code: 'TRY',
    name: 'Turkish Lira',
    usdPerUnit: 0.02915,
    decimals: 2,
    trendBias: [0.014, 0.011, 0.009, 0.007, 0.004, 0.002, 0],
  },
  CHF: {
    code: 'CHF',
    name: 'Swiss Franc',
    usdPerUnit: 1.132,
    decimals: 2,
    trendBias: [-0.004, -0.003, -0.001, 0.001, 0.002, 0.001, 0],
  },
};

const CURRENCY_LIST: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'JPY', 'TRY', 'CHF'];
const DAY_LABELS = ['D-6', 'D-5', 'D-4', 'D-3', 'D-2', 'Yest', 'Spot'];
const QUICK_AMOUNTS = [500, 1000, 10000, 50000];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function formatRate(rate: number): string {
  if (rate >= 100) return rate.toFixed(2);
  if (rate >= 10) return rate.toFixed(4);
  return rate.toFixed(5);
}

export const CurrencyConverter: React.FC<CurrencyConverterProps> = ({
  baseCurrency = 'USD',
  quoteCurrency = 'EUR',
  spreadBps = 20,
  applySpread = true,
  accentColor = '#3B82F6',
  defaultAmount = 1000,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const [base, setBase] = useState<CurrencyCode>(baseCurrency);
  const [quote, setQuote] = useState<CurrencyCode>(quoteCurrency);
  const [amountInput, setAmountInput] = useState<string>(String(defaultAmount));
  const [deskSpreadEnabled, setDeskSpreadEnabled] = useState<boolean>(applySpread);
  const [swapCount, setSwapCount] = useState<number>(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);

  useEffect(() => {
    setBase(baseCurrency);
  }, [baseCurrency]);

  useEffect(() => {
    setQuote(quoteCurrency);
  }, [quoteCurrency]);

  useEffect(() => {
    setDeskSpreadEnabled(applySpread);
  }, [applySpread]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const safeBps = Number.isFinite(spreadBps) ? Math.max(0, Math.min(200, spreadBps)) : 20;
  const parsedAmount = Number(amountInput.replace(/,/g, ''));
  const cleanAmount = Number.isFinite(parsedAmount) && parsedAmount >= 0 ? parsedAmount : 0;

  const fx = useMemo(() => {
    const baseMeta = CURRENCIES[base];
    const quoteMeta = CURRENCIES[quote];
    const interbankRate = baseMeta.usdPerUnit / quoteMeta.usdPerUnit;
    const spreadMultiplier = deskSpreadEnabled && base !== quote ? 1 - safeBps / 10000 : 1;
    const executionRate = interbankRate * spreadMultiplier;
    const inverseRate = executionRate > 0 ? 1 / executionRate : 0;
    const converted = cleanAmount * executionRate;
    const interbankOutput = cleanAmount * interbankRate;
    const spreadCostQuote = Math.max(0, interbankOutput - converted);

    const history: FxPairHistory[] = DAY_LABELS.map((day, i) => {
      const bRate = baseMeta.usdPerUnit * (1 + baseMeta.trendBias[i]);
      const qRate = quoteMeta.usdPerUnit * (1 + quoteMeta.trendBias[i]);
      return { day, rate: bRate / qRate };
    });

    const first = history[0]?.rate ?? interbankRate;
    const last = history[history.length - 1]?.rate ?? interbankRate;
    const change7dPct = first > 0 ? ((last - first) / first) * 100 : 0;

    return {
      interbankRate,
      executionRate,
      inverseRate,
      converted,
      spreadCostQuote,
      history,
      change7dPct,
      quoteDecimals: quoteMeta.decimals,
    };
  }, [base, quote, cleanAmount, deskSpreadEnabled, safeBps]);

  const handleSwap = () => {
    setBase(quote);
    setQuote(base);
    setSwapCount((c) => c + 1);
  };

  // Build 7-day SVG chart coordinates
  const chart = useMemo(() => {
    const w = 360;
    const h = 84;
    const padX = 12;
    const padY = 12;
    const values = fx.history.map((d) => d.rate);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || min * 0.002 || 0.001;

    const points = fx.history.map((item, idx) => {
      const x = padX + (idx / (fx.history.length - 1)) * (w - padX * 2);
      const y = h - padY - ((item.rate - min) / span) * (h - padY * 2);
      return { ...item, x, y };
    });

    const linePath = points
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L${points[points.length - 1].x.toFixed(1)},${h - 4} L${points[0].x.toFixed(1)},${h - 4} Z`;

    return { w, h, points, linePath, areaPath, min, max };
  }, [fx.history]);

  const activePoint = hoveredIdx !== null ? chart.points[hoveredIdx] : chart.points[chart.points.length - 1];
  const isGain7d = fx.change7dPct >= 0;

  return (
    <div
      className={`w-full max-w-[540px] rounded-xl border border-[#1E2230] bg-[#0F1117] p-4 sm:p-5 text-[#ECEEF2] shadow-2xl ${className}`}
    >
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] pb-3">
        <div className="flex items-center gap-2">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Globe className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
          <div>
            <div className="text-[13px] font-semibold text-[#ECEEF2]">FX Treasury Desk</div>
            <div className="font-mono text-[10.5px] text-[#636875]">
              {base}/{quote} Cross Settlement
            </div>
          </div>
        </div>

        {/* Spread BPS Toggle */}
        <button
          type="button"
          onClick={() => setDeskSpreadEnabled((s) => !s)}
          className="inline-flex items-center gap-2 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: deskSpreadEnabled ? accentColor : '#22C55E' }}
          />
          <span className="text-[#ECEEF2]">
            {deskSpreadEnabled ? `Desk Spread (${safeBps} bps)` : 'Interbank (0 bps)'}
          </span>
        </button>
      </div>

      {/* Conversion Boxes + Swap */}
      <div className="space-y-2">
        {/* Base Input */}
        <div className="rounded-lg border border-[#2A2F40] bg-[#161922] p-3">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-[#636875]">
            <span>SELL ({CURRENCIES[base].name.toUpperCase()})</span>
            <div className="flex items-center gap-1">
              {QUICK_AMOUNTS.map((presetAmt) => (
                <button
                  key={presetAmt}
                  type="button"
                  onClick={() => setAmountInput(String(presetAmt))}
                  className="rounded border border-[#2A2F40] bg-[#0F1117] px-1.5 py-0.5 text-[9.5px] text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
                >
                  {presetAmt >= 1000 ? `${presetAmt / 1000}k` : presetAmt}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <input
              type="number"
              min={0}
              step="any"
              aria-label="Base currency amount"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              className="min-w-0 flex-1 bg-transparent font-mono text-[22px] font-semibold tabular-nums text-[#ECEEF2] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <select
              aria-label="Base currency"
              value={base}
              onChange={(e) => setBase(e.target.value as CurrencyCode)}
              className="h-9 rounded-md border border-[#2A2F40] bg-[#0F1117] px-2.5 font-mono text-[12px] font-semibold text-[#ECEEF2] outline-none focus:border-[#3B82F6] cursor-pointer"
            >
              {CURRENCY_LIST.map((code) => (
                <option key={code} value={code} className="bg-[#0F1117]">
                  {code}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Center Swap Button */}
        <div className="relative flex justify-center -my-3 z-10">
          <button
            type="button"
            aria-label="Swap base and quote currencies"
            onClick={handleSwap}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#2A2F40] bg-[#0A0B0E] text-[#ECEEF2] shadow-md transition-colors hover:border-[#3B82F6] cursor-pointer"
            style={{
              transform: `rotate(${swapCount * 180}deg)`,
              transition: reducedMotion ? 'none' : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.75} />
          </button>
        </div>

        {/* Quote Output */}
        <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-[#636875]">
            <span>RECEIVE ({CURRENCIES[quote].name.toUpperCase()})</span>
            {deskSpreadEnabled && safeBps > 0 && base !== quote && (
              <span className="tabular-nums text-[#9499A6]">
                Spread cost: {fx.spreadCostQuote.toFixed(2)} {quote}
              </span>
            )}
          </div>
          <div className="flex items-center justify-between gap-3">
            <div
              className="min-w-0 flex-1 truncate font-mono text-[22px] font-semibold tabular-nums"
              style={{ color: accentColor }}
            >
              {fx.converted.toLocaleString('en-US', {
                minimumFractionDigits: fx.quoteDecimals,
                maximumFractionDigits: fx.quoteDecimals,
              })}
            </div>
            <select
              aria-label="Quote currency"
              value={quote}
              onChange={(e) => setQuote(e.target.value as CurrencyCode)}
              className="h-9 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[12px] font-semibold text-[#ECEEF2] outline-none focus:border-[#3B82F6] cursor-pointer"
            >
              {CURRENCY_LIST.map((code) => (
                <option key={code} value={code} className="bg-[#161922]">
                  {code}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Inverse & Execution Rate Readout */}
      <div className="mt-3 grid grid-cols-1 gap-2 rounded-lg border border-[#1E2230] bg-[#161922] px-3 py-2 font-mono text-[11px] tabular-nums sm:grid-cols-2">
        <div className="flex items-center justify-between sm:justify-start sm:gap-2">
          <span className="text-[#636875]">EXEC:</span>
          <span className="text-[#ECEEF2]">
            1 {base} = {formatRate(fx.executionRate)} {quote}
          </span>
        </div>
        <div className="flex items-center justify-between sm:justify-end sm:gap-2">
          <span className="text-[#636875]">INV:</span>
          <span className="text-[#9499A6]">
            1 {quote} = {formatRate(fx.inverseRate)} {base}
          </span>
        </div>
      </div>

      {/* 7-Day Rate Sparkline */}
      <div className="mt-3 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3">
        <div className="mb-1.5 flex items-center justify-between font-mono text-[10.5px]">
          <div className="flex items-center gap-2">
            <span className="text-[#9499A6]">7D SPOT TREND</span>
            <span
              className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                isGain7d
                  ? 'bg-[#22C55E]/10 text-[#22C55E]'
                  : 'bg-[#EF4444]/10 text-[#EF4444]'
              }`}
            >
              {isGain7d ? (
                <TrendingUp className="h-2.5 w-2.5" strokeWidth={2} />
              ) : (
                <TrendingDown className="h-2.5 w-2.5" strokeWidth={2} />
              )}
              <span>
                {isGain7d ? '+' : ''}
                {fx.change7dPct.toFixed(2)}%
              </span>
            </span>
          </div>

          {activePoint && (
            <span className="tabular-nums text-[#ECEEF2]">
              {activePoint.day}: {formatRate(activePoint.rate)}
            </span>
          )}
        </div>

        <svg
          viewBox={`0 0 ${chart.w} ${chart.h}`}
          className="h-[84px] w-full select-none"
          onPointerLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id={`fx-grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          <path d={chart.areaPath} fill={`url(#fx-grad-${uid})`} />
          <path
            d={chart.linePath}
            fill="none"
            stroke={accentColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {chart.points.map((pt, idx) => {
            const active =
              hoveredIdx === idx || (hoveredIdx === null && idx === chart.points.length - 1);
            return (
              <g key={pt.day}>
                {active && (
                  <line
                    x1={pt.x}
                    y1={4}
                    x2={pt.x}
                    y2={chart.h - 4}
                    stroke="#2A2F40"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={active ? 4 : 2.5}
                  fill={active ? '#ECEEF2' : accentColor}
                  stroke="#0A0B0E"
                  strokeWidth="1.5"
                />
                <rect
                  x={pt.x - 22}
                  y={0}
                  width={44}
                  height={chart.h}
                  fill="transparent"
                  className="cursor-crosshair"
                  onPointerEnter={() => setHoveredIdx(idx)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
