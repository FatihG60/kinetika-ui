import React, { useState } from 'react';
import {
  Activity,
  CandlestickChart,
  CheckCircle2,
  CreditCard,
  Landmark,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  CartDrawerMini,
  CheckoutCardForm,
  CryptoTickerTape,
  CurrencyConverter,
  InvoiceLedgerCard,
  OrderBookDepth,
  SparklineTable,
  SubscriptionUsageMeter,
  type CardNetwork,
  type InvoiceStatus,
  type OrderBookSide,
  type SparklineServiceRow,
  type TickerAsset,
} from '../kit';

type DeskTabId = 'markets' | 'billing';
type MarketPair = 'BTC-USD' | 'ETH-USD' | 'SOL-USD';

const DESK_TABS: {
  id: DeskTabId;
  label: string;
  badge: string;
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'markets', label: 'Markets & FX', badge: 'L2 Book', Icon: CandlestickChart },
  { id: 'billing', label: 'Billing & Checkout', badge: 'Clearing', Icon: CreditCard },
];

const VENUE_TELEMETRY_ROWS: SparklineServiceRow[] = [
  {
    id: 'venue-ny4',
    service: 'matching-engine-ny4',
    region: 'us-east-ny4',
    status: 'healthy',
    latencyMs: 1.8,
    p50Ms: 0.9,
    p99Ms: 3.4,
    rps: 42800,
    uptime: 99.99,
    errorRate: '0.00%',
    pods: '16 / 16',
    note: 'FIX 4.4 / SBE multicast feed deterministic within 3.4ms p99.',
    series: [2.1, 1.9, 2.0, 1.8, 1.7, 1.9, 1.8, 1.8, 1.7, 1.9, 1.8, 1.8],
  },
  {
    id: 'venue-ld4',
    service: 'fx-quote-arbiter',
    region: 'eu-west-ld4',
    status: 'healthy',
    latencyMs: 4.2,
    p50Ms: 2.3,
    p99Ms: 8.6,
    rps: 28400,
    uptime: 99.98,
    errorRate: '0.01%',
    pods: '12 / 12',
    note: 'G10 spot liquidity aggregator operating within 15 bps desk spread.',
    series: [4.8, 4.6, 4.5, 4.4, 4.3, 4.5, 4.2, 4.1, 4.3, 4.2, 4.1, 4.2],
  },
  {
    id: 'venue-fra',
    service: 'clearing-ledger-eu',
    region: 'eu-central-1',
    status: 'degraded',
    latencyMs: 26.4,
    p50Ms: 14.1,
    p99Ms: 52.0,
    rps: 9420,
    uptime: 99.86,
    errorRate: '0.14%',
    pods: '11 / 12',
    note: 'End-of-day SEPA batch reconciliation elevated replica lag on node-12.',
    series: [16, 18, 19, 22, 24, 23, 27, 29, 28, 26, 27, 26.4],
  },
  {
    id: 'venue-ty3',
    service: 'custody-hsm-signer',
    region: 'ap-east-ty3',
    status: 'healthy',
    latencyMs: 6.5,
    p50Ms: 3.8,
    p99Ms: 11.9,
    rps: 16300,
    uptime: 100.0,
    errorRate: '0.00%',
    pods: '8 / 8',
    note: 'MPC threshold quorum signatures verified across 3 hardware HSM shards.',
    series: [7.1, 6.9, 6.8, 6.6, 6.7, 6.5, 6.4, 6.6, 6.5, 6.4, 6.5, 6.5],
  },
];

export const FintechTradingDeskTemplate: React.FC = () => {
  const [activeTab, setActiveTab] = useState<DeskTabId>('markets');
  const [activePair, setActivePair] = useState<MarketPair>('BTC-USD');
  const [selectedAsset, setSelectedAsset] = useState<TickerAsset | null>(null);
  const [selectedLimit, setSelectedLimit] = useState<{
    price: number;
    side: OrderBookSide;
  } | null>(null);
  const [checkoutAmount, setCheckoutAmount] = useState<number>(151);
  const [invoiceStatus, setInvoiceStatus] = useState<InvoiceStatus>('DUE');
  const [authReceipt, setAuthReceipt] = useState<{
    brand: CardNetwork;
    last4: string;
    authCode: string;
    amount: number;
  } | null>(null);
  const [replayKey, setReplayKey] = useState<number>(0);

  const handleTickerSelect = (asset: TickerAsset) => {
    setSelectedAsset(asset);
    if (asset.symbol === 'BTC') setActivePair('BTC-USD');
    else if (asset.symbol === 'ETH') setActivePair('ETH-USD');
    else if (asset.symbol === 'SOL') setActivePair('SOL-USD');
  };

  const handleAuthorizeCheckout = (payload: {
    brand: CardNetwork;
    last4: string;
    authCode: string;
    amount: number;
  }) => {
    setAuthReceipt(payload);
    setInvoiceStatus('PAID');
  };

  const handleResetDesk = () => {
    setReplayKey((prev) => prev + 1);
    setInvoiceStatus('DUE');
    setAuthReceipt(null);
    setSelectedLimit(null);
  };

  return (
    <div className="flex w-full flex-col overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] text-[#ECEEF2] shadow-2xl">
      {/* Live Market Ticker Strip */}
      <div className="border-b border-[#1E2230] bg-[#0F1117]">
        <CryptoTickerTape
          speedPx={44}
          pauseOnHover
          showSparklines
          accentColor="#3B82F6"
          onSelectAsset={handleTickerSelect}
          className="!max-w-none rounded-none border-0 shadow-none"
        />
      </div>

      {/* Desk Control Header & Tab Switcher */}
      <header className="sticky top-0 z-20 flex flex-col border-b border-[#1E2230] bg-[#0F1117]/95 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#3B82F6]/40 bg-[#161922] text-[#3B82F6]">
              <Landmark className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-[13.5px] font-semibold tracking-tight text-[#ECEEF2]">
                  Kinetika Prime Desk
                </span>
                <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6]">
                  FIX 4.4 · Institutional
                </span>
                {selectedAsset && (
                  <span className="hidden sm:inline-flex rounded border border-[#3B82F6]/35 bg-[#192338] px-1.5 py-0.5 font-mono text-[10px] text-[#60A5FA]">
                    Quote: {selectedAsset.symbol} ({selectedAsset.volume24h} 24h)
                  </span>
                )}
              </div>
              <p className="truncate font-mono text-[10.5px] text-[#636875]">
                L2 matching depth · multi-currency FX desk · clearing &amp; metered billing
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Active Order Book Pair Selector */}
            <div className="flex items-center rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5">
              {(['BTC-USD', 'ETH-USD', 'SOL-USD'] as const).map((pair) => {
                const active = activePair === pair;
                return (
                  <button
                    key={pair}
                    type="button"
                    onClick={() => setActivePair(pair)}
                    className={`rounded px-2 py-0.5 font-mono text-[10.5px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#192338] text-[#ECEEF2]'
                        : 'text-[#9499A6] hover:text-[#ECEEF2]'
                    }`}
                  >
                    {pair}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleResetDesk}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 hover:bg-[#192338] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.6} />
              <span>Reset Desk</span>
            </button>
          </div>
        </div>

        {/* Desk Tab Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0C0E14] px-4 sm:px-6">
          <div
            role="tablist"
            aria-label="Trading and Billing Desk tabs"
            className="flex min-w-0 items-center gap-1 overflow-x-auto py-1.5"
          >
            {DESK_TABS.map(({ id, label, badge, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border border-[#3B82F6]/45 bg-[#192338] text-[#ECEEF2]'
                      : 'border border-transparent text-[#9499A6] hover:bg-[#161922] hover:text-[#ECEEF2]'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${active ? 'text-[#60A5FA]' : 'text-[#636875]'}`}
                    strokeWidth={1.7}
                  />
                  <span>{label}</span>
                  <span className="rounded border border-[#2A2F40] bg-[#0A0B0E] px-1.5 py-[1px] font-mono text-[9.5px] text-[#9499A6]">
                    {badge}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hidden lg:flex items-center gap-3 py-1.5 font-mono text-[10.5px] text-[#636875]">
            <span className="inline-flex items-center gap-1.5">
              <Activity className="h-3 w-3 text-[#22C55E]" strokeWidth={1.6} />
              <span>Matching NY4 1.8ms</span>
            </span>
            <span className="text-[#2A2F40]">|</span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.6} />
              <span>Invoice {invoiceStatus}</span>
            </span>
          </div>
        </div>
      </header>

      {/* Main Desk Content */}
      <div className="flex-1 space-y-5 p-4 sm:p-6">
        {activeTab === 'markets' && (
          <div className="space-y-5">
            {selectedLimit && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#3B82F6]/35 bg-[#192338]/40 px-3.5 py-2 font-mono text-[11px]">
                <span className="text-[#ECEEF2]">
                  Staged Limit Ticket:{' '}
                  <strong
                    className={
                      selectedLimit.side === 'bid' ? 'text-[#22C55E]' : 'text-[#EF4444]'
                    }
                  >
                    {selectedLimit.side.toUpperCase()}
                  </strong>{' '}
                  {activePair} @ ${selectedLimit.price.toLocaleString('en-US')}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedLimit(null)}
                  className="text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
                >
                  Clear Ticket
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="min-w-0 xl:col-span-7">
                <OrderBookDepth
                  symbol={activePair}
                  levels={8}
                  liveTicks
                  showChart
                  accentColor="#3B82F6"
                  onSelectPrice={(price, side) => setSelectedLimit({ price, side })}
                  className="!max-w-none h-full"
                />
              </div>

              <div className="min-w-0 xl:col-span-5">
                <CurrencyConverter
                  baseCurrency="USD"
                  quoteCurrency="EUR"
                  spreadBps={15}
                  applySpread
                  accentColor="#3B82F6"
                  defaultAmount={25000}
                  className="!max-w-none h-full"
                />
              </div>
            </div>

            <div className="min-w-0">
              <SparklineTable
                showSparklines
                dense={false}
                accentColor="#3B82F6"
                rows={VENUE_TELEMETRY_ROWS}
                className="!max-w-none"
              />
            </div>
          </div>
        )}

        {activeTab === 'billing' && (
          <div className="space-y-5">
            {authReceipt && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/10 px-4 py-2.5 text-[12px]">
                <div className="flex min-w-0 items-center gap-2 text-[#22C55E]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                  <span className="truncate font-medium">
                    Authorized ${authReceipt.amount.toLocaleString('en-US')} via{' '}
                    {authReceipt.brand.toUpperCase()} ·••• {authReceipt.last4}
                  </span>
                </div>
                <span className="font-mono text-[10.5px] text-[#ECEEF2]">
                  {authReceipt.authCode} · Ledger Marked PAID
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="flex min-w-0 flex-col gap-5 xl:col-span-7">
                <CheckoutCardForm
                  amount={checkoutAmount}
                  currency="USD"
                  tilt3D
                  accentColor="#3B82F6"
                  merchantName="Kinetika Prime Clearing"
                  onAuthorize={handleAuthorizeCheckout}
                  replayKey={replayKey}
                  className="!max-w-none"
                />
                <SubscriptionUsageMeter
                  billingCycle="monthly"
                  cycleDayProgress={68}
                  showProjection
                  accentColor="#3B82F6"
                  planName="Prime Execution & Clearing"
                  className="!max-w-none"
                />
              </div>

              <div className="flex min-w-0 flex-col gap-5 xl:col-span-5">
                <InvoiceLedgerCard
                  status={invoiceStatus}
                  taxRatePct={8}
                  discountPct={5}
                  showBreakdown
                  accentColor="#3B82F6"
                  invoiceNumber="INV-2026-0841"
                  className="!max-w-none"
                />
                <CartDrawerMini
                  freeShippingThreshold={150}
                  showPromoInput
                  compact={false}
                  accentColor="#3B82F6"
                  onCheckout={(summary) => setCheckoutAmount(Math.max(1, Math.round(summary.total)))}
                  className="!max-w-none"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
