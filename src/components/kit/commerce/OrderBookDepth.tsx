import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Crosshair, Layers, Pause, Play } from 'lucide-react';

export type OrderBookSide = 'bid' | 'ask';

export interface OrderBookLevel {
  price: number;
  size: number;
  total: number;
}

export interface OrderBookDepthProps {
  /** Market pair identifier controlling base price scale and tick size */
  symbol?: 'BTC-USD' | 'ETH-USD' | 'SOL-USD';
  /** Number of price levels displayed per side (bids and asks) */
  levels?: number;
  /** Streams deterministic micro-tick order flow updates */
  liveTicks?: boolean;
  /** Displays the interactive Canvas 2D cumulative depth histogram */
  showChart?: boolean;
  /** Primary accent hex color for active selection highlights and focus rings */
  accentColor?: string;
  /** Optional callback fired when a user clicks a price row or depth level */
  onSelectPrice?: (price: number, side: OrderBookSide) => void;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface SymbolConfig {
  mid: number;
  tick: number;
  baseSize: number;
  decimals: number;
  unit: string;
}

const SYMBOL_CONFIG: Record<'BTC-USD' | 'ETH-USD' | 'SOL-USD', SymbolConfig> = {
  'BTC-USD': { mid: 68420, tick: 5, baseSize: 1.45, decimals: 2, unit: 'BTC' },
  'ETH-USD': { mid: 3480, tick: 0.5, baseSize: 14.2, decimals: 2, unit: 'ETH' },
  'SOL-USD': { mid: 184.4, tick: 0.1, baseSize: 165, decimals: 2, unit: 'SOL' },
};

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function buildInitialBook(cfg: SymbolConfig, count: number): {
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
} {
  const bids: OrderBookLevel[] = [];
  const asks: OrderBookLevel[] = [];
  let bidCum = 0;
  let askCum = 0;

  for (let i = 0; i < count; i++) {
    const bidSize = Number((cfg.baseSize * (0.65 + ((i * 37) % 13) * 0.14)).toFixed(3));
    bidCum = Number((bidCum + bidSize).toFixed(3));
    bids.push({
      price: Number((cfg.mid - cfg.tick * (i + 0.5)).toFixed(cfg.decimals)),
      size: bidSize,
      total: bidCum,
    });

    const askSize = Number((cfg.baseSize * (0.6 + ((i * 29 + 5) % 13) * 0.14)).toFixed(3));
    askCum = Number((askCum + askSize).toFixed(3));
    asks.push({
      price: Number((cfg.mid + cfg.tick * (i + 0.5)).toFixed(cfg.decimals)),
      size: askSize,
      total: askCum,
    });
  }

  return { bids, asks };
}

function recalcTotals(levels: OrderBookLevel[]): OrderBookLevel[] {
  let acc = 0;
  return levels.map((lvl) => {
    acc = Number((acc + lvl.size).toFixed(3));
    return { ...lvl, total: acc };
  });
}

export const OrderBookDepth: React.FC<OrderBookDepthProps> = ({
  symbol = 'BTC-USD',
  levels = 8,
  liveTicks = true,
  showChart = true,
  accentColor = '#3B82F6',
  onSelectPrice,
  className = '',
}) => {
  const cfg = SYMBOL_CONFIG[symbol];
  const safeLevels = Number.isFinite(levels) ? Math.max(5, Math.min(12, Math.round(levels))) : 8;

  const [book, setBook] = useState<{ bids: OrderBookLevel[]; asks: OrderBookLevel[] }>(() =>
    buildInitialBook(cfg, safeLevels)
  );
  const [streaming, setStreaming] = useState<boolean>(liveTicks);
  const [selectedLimit, setSelectedLimit] = useState<{
    price: number;
    side: OrderBookSide;
    total: number;
  } | null>(null);
  const [hoverInfo, setHoverInfo] = useState<{
    x: number;
    y: number;
    price: number;
    total: number;
    side: OrderBookSide;
  } | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });
  const bookRef = useRef(book);
  const hoverRef = useRef(hoverInfo);
  const stepPhaseRef = useRef<number>(0);
  const onSelectPriceRef = useRef(onSelectPrice);

  useEffect(() => {
    bookRef.current = book;
    hoverRef.current = hoverInfo;
  }, [book, hoverInfo]);

  useEffect(() => {
    onSelectPriceRef.current = onSelectPrice;
  }, [onSelectPrice]);

  useEffect(() => {
    setStreaming(liveTicks);
  }, [liveTicks]);

  useEffect(() => {
    setBook(buildInitialBook(cfg, safeLevels));
    setSelectedLimit(null);
    setHoverInfo(null);
  }, [cfg, safeLevels]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Deterministic tick updater driven by RAF elapsed time
  useEffect(() => {
    if (!streaming || reducedMotion) return undefined;

    let rafId = 0;
    let lastTime = performance.now();
    let accum = 0;

    const onVisibility = () => {
      if (!document.hidden) lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const loop = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(loop);
        return;
      }
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;
      accum += dt;

      if (accum >= 0.45) {
        accum = 0;
        stepPhaseRef.current += 1;
        const phase = stepPhaseRef.current;

        setBook((prev) => {
          const nextBids = prev.bids.map((lvl, idx) => {
            const wave = Math.sin(phase * 0.7 + idx * 1.1) * 0.22;
            const updatedSize = Math.max(
              cfg.baseSize * 0.25,
              Number((lvl.size * (1 + wave * 0.25)).toFixed(3))
            );
            return { ...lvl, size: updatedSize };
          });
          const nextAsks = prev.asks.map((lvl, idx) => {
            const wave = Math.cos(phase * 0.65 + idx * 1.3) * 0.22;
            const updatedSize = Math.max(
              cfg.baseSize * 0.25,
              Number((lvl.size * (1 + wave * 0.25)).toFixed(3))
            );
            return { ...lvl, size: updatedSize };
          });
          return {
            bids: recalcTotals(nextBids),
            asks: recalcTotals(nextAsks),
          };
        });
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [streaming, reducedMotion, cfg.baseSize]);

  // Canvas ResizeObserver + Depth Histogram Render
  useEffect(() => {
    if (!showChart) return undefined;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;

    const drawChart = () => {
      const { width, height } = sizeRef.current;
      if (width <= 0 || height <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(width * dpr);
      const targetH = Math.round(height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Subtle background grid
      ctx.strokeStyle = '#1E2230';
      ctx.lineWidth = 1;
      for (let g = 1; g <= 3; g++) {
        const gy = Math.round((height / 4) * g) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      const currentBook = bookRef.current;
      const bidsAsc = [...currentBook.bids].reverse(); // lowest price -> highest bid
      const asksAsc = currentBook.asks; // lowest ask -> highest price

      const maxBid = bidsAsc[0]?.total ?? 1;
      const maxAsk = asksAsc[asksAsc.length - 1]?.total ?? 1;
      const maxCum = Math.max(maxBid, maxAsk, 0.001);

      const padTop = 14;
      const padBottom = 18;
      const usableH = Math.max(20, height - padTop - padBottom);
      const midX = width * 0.5;
      const halfW = width * 0.48;

      const mapY = (total: number) =>
        padTop + usableH - (Math.max(0, total) / maxCum) * usableH;

      // Bid Cumulative Stepped Histogram (left half)
      if (bidsAsc.length > 0) {
        ctx.beginPath();
        const bidStepW = halfW / bidsAsc.length;
        ctx.moveTo(0, height - padBottom);
        bidsAsc.forEach((lvl, i) => {
          const x0 = i * bidStepW;
          const x1 = (i + 1) * bidStepW;
          const y = mapY(lvl.total);
          ctx.lineTo(x0, y);
          ctx.lineTo(x1, y);
        });
        ctx.lineTo(midX - width * 0.02, height - padBottom);
        ctx.closePath();

        const bidGrad = ctx.createLinearGradient(0, padTop, 0, height - padBottom);
        bidGrad.addColorStop(0, 'rgba(34, 197, 94, 0.34)');
        bidGrad.addColorStop(1, 'rgba(34, 197, 94, 0.03)');
        ctx.fillStyle = bidGrad;
        ctx.fill();

        ctx.beginPath();
        bidsAsc.forEach((lvl, i) => {
          const x0 = i * bidStepW;
          const x1 = (i + 1) * bidStepW;
          const y = mapY(lvl.total);
          if (i === 0) ctx.moveTo(x0, y);
          else ctx.lineTo(x0, y);
          ctx.lineTo(x1, y);
        });
        ctx.strokeStyle = '#22C55E';
        ctx.lineWidth = 1.75;
        ctx.stroke();
      }

      // Ask Cumulative Stepped Histogram (right half)
      if (asksAsc.length > 0) {
        const startX = midX + width * 0.02;
        const askStepW = (width - startX) / asksAsc.length;

        ctx.beginPath();
        ctx.moveTo(startX, height - padBottom);
        asksAsc.forEach((lvl, i) => {
          const x0 = startX + i * askStepW;
          const x1 = startX + (i + 1) * askStepW;
          const y = mapY(lvl.total);
          ctx.lineTo(x0, y);
          ctx.lineTo(x1, y);
        });
        ctx.lineTo(width, height - padBottom);
        ctx.closePath();

        const askGrad = ctx.createLinearGradient(0, padTop, 0, height - padBottom);
        askGrad.addColorStop(0, 'rgba(239, 68, 68, 0.34)');
        askGrad.addColorStop(1, 'rgba(239, 68, 68, 0.03)');
        ctx.fillStyle = askGrad;
        ctx.fill();

        ctx.beginPath();
        asksAsc.forEach((lvl, i) => {
          const x0 = startX + i * askStepW;
          const x1 = startX + (i + 1) * askStepW;
          const y = mapY(lvl.total);
          if (i === 0) ctx.moveTo(x0, y);
          else ctx.lineTo(x0, y);
          ctx.lineTo(x1, y);
        });
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 1.75;
        ctx.stroke();
      }

      // Mid-price axis line
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = '#2A2F40';
      ctx.beginPath();
      ctx.moveTo(midX, 6);
      ctx.lineTo(midX, height - padBottom);
      ctx.stroke();
      ctx.restore();

      // Hover Crosshair
      const hover = hoverRef.current;
      if (hover && Number.isFinite(hover.x) && Number.isFinite(hover.y)) {
        const cy = mapY(hover.total);
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = '#636875';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hover.x, padTop - 4);
        ctx.lineTo(hover.x, height - padBottom);
        ctx.moveTo(0, cy);
        ctx.lineTo(width, cy);
        ctx.stroke();
        ctx.restore();

        ctx.beginPath();
        ctx.arc(hover.x, cy, 4, 0, Math.PI * 2);
        ctx.fillStyle = hover.side === 'bid' ? '#22C55E' : '#EF4444';
        ctx.fill();
        ctx.strokeStyle = '#ECEEF2';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.restore();
    };

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      sizeRef.current = {
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      };
      drawChart();
    });

    observer.observe(container);
    sizeRef.current = {
      width: container.clientWidth,
      height: container.clientHeight,
    };
    drawChart();

    return () => observer.disconnect();
  }, [book, hoverInfo, showChart]);

  const bestBid = book.bids[0]?.price ?? cfg.mid;
  const bestAsk = book.asks[0]?.price ?? cfg.mid;
  const spread = Math.max(0, bestAsk - bestBid);
  const midPrice = (bestBid + bestAsk) / 2;
  const spreadPct = midPrice > 0 ? (spread / midPrice) * 100 : 0;

  const maxLadderTotal = useMemo(() => {
    const bMax = book.bids[book.bids.length - 1]?.total ?? 1;
    const aMax = book.asks[book.asks.length - 1]?.total ?? 1;
    return Math.max(bMax, aMax, 0.001);
  }, [book]);

  const resolveCanvasPointer = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return null;
    const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const midX = rect.width * 0.5;

    if (x <= midX) {
      const bidsAsc = [...book.bids].reverse();
      const idx = Math.min(
        bidsAsc.length - 1,
        Math.max(0, Math.floor((x / (rect.width * 0.48)) * bidsAsc.length))
      );
      const lvl = bidsAsc[idx];
      if (!lvl) return null;
      return { x, y: rect.height * 0.5, price: lvl.price, total: lvl.total, side: 'bid' as const };
    }

    const startX = midX + rect.width * 0.02;
    const usableRight = Math.max(1, rect.width - startX);
    const idx = Math.min(
      book.asks.length - 1,
      Math.max(0, Math.floor(((x - startX) / usableRight) * book.asks.length))
    );
    const lvl = book.asks[idx];
    if (!lvl) return null;
    return { x, y: rect.height * 0.5, price: lvl.price, total: lvl.total, side: 'ask' as const };
  };

  const handleSelectRow = (price: number, side: OrderBookSide, total: number) => {
    setSelectedLimit({ price, side, total });
    onSelectPriceRef.current?.(price, side);
  };

  return (
    <div
      className={`w-full max-w-[700px] rounded-xl border border-[#1E2230] bg-[#0F1117] p-4 text-[#ECEEF2] shadow-2xl ${className}`}
    >
      {/* Top Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] pb-3">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Layers className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[13px] font-semibold text-[#ECEEF2]">{symbol}</span>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6]">
                L2 BOOK
              </span>
            </div>
            <div className="font-mono text-[11px] tabular-nums text-[#636875]">
              Mid ${midPrice.toLocaleString('en-US', { minimumFractionDigits: cfg.decimals, maximumFractionDigits: cfg.decimals })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] tabular-nums">
            <span className="text-[#636875]">SPREAD</span>
            <span className="font-medium text-[#ECEEF2]">${spread.toFixed(cfg.decimals)}</span>
            <span className="text-[#9499A6]">({spreadPct.toFixed(3)}%)</span>
          </div>

          <button
            type="button"
            onClick={() => setStreaming((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
          >
            {streaming ? (
              <>
                <Pause className="h-3 w-3 text-[#22C55E]" strokeWidth={1.75} />
                <span>LIVE</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
                <span>PAUSED</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Depth Histogram Canvas */}
      {showChart && (
        <div className="mb-3 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-2">
          <div className="mb-1 flex items-center justify-between px-1 font-mono text-[10px] text-[#636875]">
            <span className="flex items-center gap-1 text-[#22C55E]">
              <Activity className="h-3 w-3" strokeWidth={1.75} />
              <span>CUMULATIVE BIDS</span>
            </span>
            <span className="tabular-nums text-[#9499A6]">
              {hoverInfo
                ? `${hoverInfo.side.toUpperCase()} $${hoverInfo.price.toFixed(cfg.decimals)} · ${hoverInfo.total.toFixed(2)} ${cfg.unit}`
                : 'Hover curve for crosshair · Click to pin limit'}
            </span>
            <span className="text-[#EF4444]">CUMULATIVE ASKS</span>
          </div>

          <div ref={containerRef} className="relative h-[132px] w-full">
            <canvas
              ref={canvasRef}
              onPointerMove={(e) => {
                const hit = resolveCanvasPointer(e.clientX);
                setHoverInfo(hit);
              }}
              onPointerLeave={() => setHoverInfo(null)}
              onClick={(e) => {
                const hit = resolveCanvasPointer(e.clientX);
                if (hit) handleSelectRow(hit.price, hit.side, hit.total);
              }}
              className="h-full w-full cursor-crosshair block"
            />
          </div>
        </div>
      )}

      {/* Selected Price Readout Chip */}
      {selectedLimit && (
        <div
          className="mb-3 flex items-center justify-between rounded-md border bg-[#161922] px-3 py-1.5 font-mono text-[11px]"
          style={{ borderColor: `${accentColor}66` }}
        >
          <span className="flex items-center gap-1.5 text-[#ECEEF2]">
            <Crosshair className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.75} />
            <span>
              Pinned {selectedLimit.side.toUpperCase()} Limit:{' '}
              <strong className="tabular-nums">${selectedLimit.price.toFixed(cfg.decimals)}</strong>
            </span>
          </span>
          <div className="flex items-center gap-3">
            <span className="tabular-nums text-[#9499A6]">
              Depth: {selectedLimit.total.toFixed(2)} {cfg.unit}
            </span>
            <button
              type="button"
              onClick={() => setSelectedLimit(null)}
              className="text-[#636875] hover:text-[#ECEEF2] cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Side-by-Side L2 Ladder */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Bids Table */}
        <div className="overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E]">
          <div className="grid grid-cols-3 border-b border-[#1E2230] bg-[#161922] px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#636875]">
            <span>Bid Price</span>
            <span className="text-right">Size ({cfg.unit})</span>
            <span className="text-right">Total</span>
          </div>
          <div className="divide-y divide-[#1E2230]/60">
            {book.bids.map((lvl) => {
              const barPct = Math.min(100, (lvl.total / maxLadderTotal) * 100);
              const isSelected =
                selectedLimit?.side === 'bid' && Math.abs(selectedLimit.price - lvl.price) < 1e-6;
              return (
                <button
                  key={`bid-${lvl.price}`}
                  type="button"
                  onClick={() => handleSelectRow(lvl.price, 'bid', lvl.total)}
                  className="relative grid w-full grid-cols-3 items-center px-2.5 py-1 text-left font-mono text-[11px] tabular-nums transition-colors hover:bg-[#161922]/80 cursor-pointer"
                  style={isSelected ? { outline: `1px solid ${accentColor}`, outlineOffset: '-1px' } : undefined}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 bg-[#22C55E]/12 transition-[width] duration-200"
                    style={{ width: `${barPct}%` }}
                  />
                  <span className="relative z-10 font-medium text-[#22C55E]">
                    ${lvl.price.toFixed(cfg.decimals)}
                  </span>
                  <span className="relative z-10 text-right text-[#ECEEF2]">
                    {lvl.size.toFixed(2)}
                  </span>
                  <span className="relative z-10 text-right text-[#9499A6]">
                    {lvl.total.toFixed(2)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Asks Table */}
        <div className="overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E]">
          <div className="grid grid-cols-3 border-b border-[#1E2230] bg-[#161922] px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#636875]">
            <span>Ask Price</span>
            <span className="text-right">Size ({cfg.unit})</span>
            <span className="text-right">Total</span>
          </div>
          <div className="divide-y divide-[#1E2230]/60">
            {book.asks.map((lvl) => {
              const barPct = Math.min(100, (lvl.total / maxLadderTotal) * 100);
              const isSelected =
                selectedLimit?.side === 'ask' && Math.abs(selectedLimit.price - lvl.price) < 1e-6;
              return (
                <button
                  key={`ask-${lvl.price}`}
                  type="button"
                  onClick={() => handleSelectRow(lvl.price, 'ask', lvl.total)}
                  className="relative grid w-full grid-cols-3 items-center px-2.5 py-1 text-left font-mono text-[11px] tabular-nums transition-colors hover:bg-[#161922]/80 cursor-pointer"
                  style={isSelected ? { outline: `1px solid ${accentColor}`, outlineOffset: '-1px' } : undefined}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 bg-[#EF4444]/12 transition-[width] duration-200"
                    style={{ width: `${barPct}%` }}
                  />
                  <span className="relative z-10 font-medium text-[#EF4444]">
                    ${lvl.price.toFixed(cfg.decimals)}
                  </span>
                  <span className="relative z-10 text-right text-[#ECEEF2]">
                    {lvl.size.toFixed(2)}
                  </span>
                  <span className="relative z-10 text-right text-[#9499A6]">
                    {lvl.total.toFixed(2)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
