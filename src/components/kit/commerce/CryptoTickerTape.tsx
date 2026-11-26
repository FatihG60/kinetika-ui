import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Pause, Play, TrendingDown, TrendingUp, X } from 'lucide-react';

export interface TickerAsset {
  symbol: string;
  name: string;
  price: number;
  changePct: number;
  high24h: number;
  low24h: number;
  volume24h: string;
  marketCap: string;
  series: number[];
}

export interface CryptoTickerTapeProps {
  /** Horizontal scroll velocity in pixels per second */
  speedPx?: number;
  /** Pauses marquee drift while pointer hovers the ticker strip */
  pauseOnHover?: boolean;
  /** Renders crisp inline SVG sparkline curves inside each ticker pill */
  showSparklines?: boolean;
  /** Primary accent hex color for active inspection rings and highlights */
  accentColor?: string;
  /** Optional custom asset quote list */
  assets?: TickerAsset[];
  /** Optional callback fired when an asset pill is clicked for inspection */
  onSelectAsset?: (asset: TickerAsset) => void;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

export const DEFAULT_TICKER_ASSETS: TickerAsset[] = [
  {
    symbol: 'BTC',
    name: 'Bitcoin',
    price: 68420.5,
    changePct: 3.42,
    high24h: 69110.0,
    low24h: 65940.0,
    volume24h: '$34.2B',
    marketCap: '$1.35T',
    series: [65.9, 66.2, 66.0, 66.8, 67.3, 67.1, 67.8, 68.1, 67.9, 68.4],
  },
  {
    symbol: 'ETH',
    name: 'Ethereum',
    price: 3482.15,
    changePct: 2.18,
    high24h: 3525.0,
    low24h: 3392.4,
    volume24h: '$18.7B',
    marketCap: '$418.4B',
    series: [3.39, 3.41, 3.40, 3.43, 3.44, 3.42, 3.46, 3.47, 3.46, 3.48],
  },
  {
    symbol: 'SOL',
    name: 'Solana',
    price: 184.42,
    changePct: -1.64,
    high24h: 191.2,
    low24h: 181.9,
    volume24h: '$4.9B',
    marketCap: '$86.2B',
    series: [190.4, 189.8, 188.6, 189.1, 187.3, 186.5, 185.9, 184.8, 185.1, 184.4],
  },
  {
    symbol: 'AVAX',
    name: 'Avalanche',
    price: 41.86,
    changePct: 5.12,
    high24h: 42.4,
    low24h: 39.1,
    volume24h: '$840M',
    marketCap: '$17.1B',
    series: [39.2, 39.5, 39.8, 40.1, 40.0, 40.7, 41.1, 41.4, 41.6, 41.9],
  },
  {
    symbol: 'LINK',
    name: 'Chainlink',
    price: 18.74,
    changePct: -0.82,
    high24h: 19.35,
    low24h: 18.4,
    volume24h: '$612M',
    marketCap: '$11.8B',
    series: [19.1, 19.0, 19.2, 18.9, 18.8, 18.95, 18.85, 18.7, 18.8, 18.74],
  },
  {
    symbol: 'ARB',
    name: 'Arbitrum',
    price: 1.24,
    changePct: 4.05,
    high24h: 1.27,
    low24h: 1.18,
    volume24h: '$490M',
    marketCap: '$4.9B',
    series: [1.18, 1.19, 1.19, 1.21, 1.2, 1.22, 1.23, 1.22, 1.24, 1.24],
  },
  {
    symbol: 'AAVE',
    name: 'Aave',
    price: 274.9,
    changePct: 1.93,
    high24h: 278.5,
    low24h: 266.2,
    volume24h: '$415M',
    marketCap: '$4.1B',
    series: [267, 268, 269, 268, 271, 272, 271, 273, 274, 274.9],
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function formatPrice(val: number): string {
  if (val >= 1000) {
    return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (val >= 10) return `$${val.toFixed(2)}`;
  return `$${val.toFixed(3)}`;
}

const MiniSparkline: React.FC<{
  values: number[];
  positive: boolean;
  width?: number;
  height?: number;
}> = ({ values, positive, width = 52, height = 18 }) => {
  const path = useMemo(() => {
    if (values.length < 2) return '';
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    return values
      .map((v, i) => {
        const x = (i / (values.length - 1)) * (width - 2) + 1;
        const y = height - 2 - ((v - min) / span) * (height - 4);
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [values, width, height]);

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none" aria-hidden="true">
      <path
        d={path}
        stroke={positive ? '#22C55E' : '#EF4444'}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

const AssetGlyph: React.FC<{ symbol: string; positive: boolean }> = ({ symbol, positive }) => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <rect
      x="0.5"
      y="0.5"
      width="19"
      height="19"
      rx="5"
      fill="#0F1117"
      stroke={positive ? '#22C55E' : '#EF4444'}
      strokeOpacity="0.45"
    />
    <text
      x="10"
      y="12.5"
      textAnchor="middle"
      fill="#ECEEF2"
      fontSize="7"
      fontWeight="700"
      fontFamily="monospace"
    >
      {symbol.slice(0, 2)}
    </text>
  </svg>
);

export const CryptoTickerTape: React.FC<CryptoTickerTapeProps> = ({
  speedPx = 50,
  pauseOnHover = true,
  showSparklines = true,
  accentColor = '#3B82F6',
  assets = DEFAULT_TICKER_ASSETS,
  onSelectAsset,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const safeSpeed = Number.isFinite(speedPx) ? Math.max(10, Math.min(200, speedPx)) : 50;
  const list = assets.length > 0 ? assets : DEFAULT_TICKER_ASSETS;

  const [hovered, setHovered] = useState<boolean>(false);
  const [manualPaused, setManualPaused] = useState<boolean>(false);
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(list[0]?.symbol ?? null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const singleSetRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef<number>(0);
  const setWidthRef = useRef<number>(0);
  const onSelectAssetRef = useRef(onSelectAsset);

  useEffect(() => {
    onSelectAssetRef.current = onSelectAsset;
  }, [onSelectAsset]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const el = singleSetRef.current;
    if (!el) return undefined;

    const measure = () => {
      setWidthRef.current = el.scrollWidth;
    };
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [list, showSparklines]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;

    if (reducedMotion) {
      offsetRef.current = 0;
      track.style.transform = 'translate3d(0px, 0px, 0px)';
      return undefined;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibility = () => {
      if (!document.hidden) lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const paused = manualPaused || (pauseOnHover && hovered);
      const setWidth = setWidthRef.current;

      if (!paused && setWidth > 0) {
        let next = offsetRef.current - safeSpeed * dt;
        if (next <= -setWidth) {
          next += setWidth;
        }
        offsetRef.current = next;
        track.style.transform = `translate3d(${next.toFixed(2)}px, 0px, 0px)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [safeSpeed, pauseOnHover, hovered, manualPaused, reducedMotion]);

  const inspectedAsset = useMemo(
    () => list.find((a) => a.symbol === selectedSymbol) ?? null,
    [list, selectedSymbol]
  );

  const handleInspect = (asset: TickerAsset) => {
    setSelectedSymbol((prev) => (prev === asset.symbol ? null : asset.symbol));
    onSelectAssetRef.current?.(asset);
  };

  const renderTrackGroup = (dupPrefix: string, isHiddenDup: boolean) => (
    <div
      ref={isHiddenDup ? undefined : singleSetRef}
      aria-hidden={isHiddenDup || undefined}
      className="flex shrink-0 items-center gap-2.5 pr-2.5"
    >
      {list.map((asset) => {
        const positive = asset.changePct >= 0;
        const isActive = selectedSymbol === asset.symbol;
        return (
          <button
            key={`${dupPrefix}-${asset.symbol}`}
            type="button"
            tabIndex={isHiddenDup ? -1 : 0}
            onClick={() => handleInspect(asset)}
            className="flex shrink-0 items-center gap-2.5 rounded-lg border bg-[#161922] px-3 py-1.5 text-left transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
            style={{
              borderColor: isActive ? accentColor : '#2A2F40',
            }}
          >
            <AssetGlyph symbol={asset.symbol} positive={positive} />

            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[11.5px] font-semibold text-[#ECEEF2]">
                  {asset.symbol}
                </span>
                <span className="font-mono text-[11.5px] tabular-nums text-[#ECEEF2]">
                  {formatPrice(asset.price)}
                </span>
              </div>
              <div className="flex items-center gap-1 font-mono text-[10px] tabular-nums">
                {positive ? (
                  <TrendingUp className="h-2.5 w-2.5 text-[#22C55E]" strokeWidth={2} />
                ) : (
                  <TrendingDown className="h-2.5 w-2.5 text-[#EF4444]" strokeWidth={2} />
                )}
                <span className={positive ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                  {positive ? '+' : ''}
                  {asset.changePct.toFixed(2)}%
                </span>
              </div>
            </div>

            {showSparklines && <MiniSparkline values={asset.series} positive={positive} />}
          </button>
        );
      })}
    </div>
  );

  const inspectedPath = useMemo(() => {
    if (!inspectedAsset || inspectedAsset.series.length < 2) return { line: '', area: '' };
    const w = 180;
    const h = 42;
    const min = Math.min(...inspectedAsset.series);
    const max = Math.max(...inspectedAsset.series);
    const span = max - min || 1;
    const pts = inspectedAsset.series.map((v, i) => {
      const x = (i / (inspectedAsset.series.length - 1)) * (w - 4) + 2;
      const y = h - 4 - ((v - min) / span) * (h - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const line = `M${pts.join(' L')}`;
    const area = `${line} L${(w - 2).toFixed(1)},${h} L2,${h} Z`;
    return { line, area };
  }, [inspectedAsset]);

  return (
    <div
      className={`w-full max-w-[740px] rounded-xl border border-[#1E2230] bg-[#0F1117] p-3.5 text-[#ECEEF2] shadow-2xl ${className}`}
    >
      {/* Marquee Control Strip */}
      <div className="mb-2.5 flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2 font-mono text-[10.5px] text-[#9499A6]">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: manualPaused || reducedMotion ? '#636875' : '#22C55E' }}
          />
          <span>SPOT STREAM · {list.length} PAIRS</span>
        </div>

        <button
          type="button"
          onClick={() => setManualPaused((p) => !p)}
          className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
        >
          {manualPaused ? (
            <>
              <Play className="h-2.5 w-2.5" strokeWidth={1.75} />
              <span>Resume</span>
            </>
          ) : (
            <>
              <Pause className="h-2.5 w-2.5" strokeWidth={1.75} />
              <span>Pause</span>
            </>
          )}
        </button>
      </div>

      {/* Continuous Marquee Viewport */}
      <div
        className={`relative overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E] py-2 ${
          reducedMotion ? 'overflow-x-auto px-2' : ''
        }`}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      >
        {!reducedMotion && (
          <>
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-[#0A0B0E] to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-[#0A0B0E] to-transparent" />
          </>
        )}

        <div
          ref={trackRef}
          className="flex w-max items-center will-change-transform"
        >
          {renderTrackGroup('primary', false)}
          {!reducedMotion && renderTrackGroup('clone', true)}
        </div>
      </div>

      {/* Click-to-Inspect Mini Bar */}
      {inspectedAsset && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#2A2F40] bg-[#161922] px-3.5 py-2.5">
          <div className="flex items-center gap-3">
            <AssetGlyph symbol={inspectedAsset.symbol} positive={inspectedAsset.changePct >= 0} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[12.5px] font-semibold text-[#ECEEF2]">
                  {inspectedAsset.name}
                </span>
                <span className="font-mono text-[10.5px] text-[#636875]">
                  {inspectedAsset.symbol}-USD
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-3 font-mono text-[10.5px] tabular-nums text-[#9499A6]">
                <span>24h H: {formatPrice(inspectedAsset.high24h)}</span>
                <span>24h L: {formatPrice(inspectedAsset.low24h)}</span>
                <span>Vol: {inspectedAsset.volume24h}</span>
                <span>MCap: {inspectedAsset.marketCap}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <svg width="180" height="42" viewBox="0 0 180 42" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id={`grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={inspectedAsset.changePct >= 0 ? '#22C55E' : '#EF4444'}
                    stopOpacity="0.28"
                  />
                  <stop
                    offset="100%"
                    stopColor={inspectedAsset.changePct >= 0 ? '#22C55E' : '#EF4444'}
                    stopOpacity="0"
                  />
                </linearGradient>
              </defs>
              <path d={inspectedPath.area} fill={`url(#grad-${uid})`} />
              <path
                d={inspectedPath.line}
                stroke={inspectedAsset.changePct >= 0 ? '#22C55E' : '#EF4444'}
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <button
              type="button"
              aria-label="Close asset inspector"
              onClick={() => setSelectedSymbol(null)}
              className="flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
