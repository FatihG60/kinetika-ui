import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Printer, RotateCcw, Scissors } from 'lucide-react';

export interface ReceiptLineItem {
  label: string;
  value: string;
  accent?: boolean;
}

export interface ReceiptPrinterProps {
  /** Merchant or build pipeline header title printed on the thermal receipt */
  merchant?: string;
  /** Feed interval per receipt row in milliseconds */
  printSpeed?: number;
  /** Automatically feed out the receipt on mount or replay */
  autoPrint?: boolean;
  /** Accent color for thermal status LED, stamps, and verification badge */
  accentColor?: string;
  /** Incrementing key to reset and reprint the receipt */
  replayKey?: number;
  /** Optional custom receipt line items */
  lineItems?: ReceiptLineItem[];
  /** Optional outer className */
  className?: string;
}

export const DEFAULT_RECEIPT_LINES: ReceiptLineItem[] = [
  { label: 'core/runtime.ts', value: '14.2 KB' },
  { label: 'kit/physics.ts', value: '22.4 KB' },
  { label: 'webgl/shaders.glsl', value: '6.8 KB' },
  { label: 'typecheck --strict', value: '0 ERR', accent: true },
  { label: 'bundle gzipped', value: '43.4 KB' },
  { label: 'edge nodes synced', value: '12 / 12', accent: true },
];

const BARCODE_BARS = [2, 1, 3, 1, 2, 2, 1, 1, 3, 2, 1, 2, 1, 3, 1, 1, 2, 2, 1, 3, 1, 2, 1, 2];

const SerratedEdgeSvg: React.FC<{ direction: 'up' | 'down' }> = ({ direction }) => {
  const teeth = 24;
  const w = 288;
  const h = 8;
  const step = w / teeth;
  const points: string[] = [];

  if (direction === 'up') {
    points.push(`0,${h}`);
    for (let i = 0; i < teeth; i += 1) {
      const xMid = i * step + step * 0.5;
      const xEnd = (i + 1) * step;
      points.push(`${xMid.toFixed(1)},0`);
      points.push(`${xEnd.toFixed(1)},${h}`);
    }
  } else {
    points.push(`0,0`);
    for (let i = 0; i < teeth; i += 1) {
      const xMid = i * step + step * 0.5;
      const xEnd = (i + 1) * step;
      points.push(`${xMid.toFixed(1)},${h}`);
      points.push(`${xEnd.toFixed(1)},0`);
    }
  }

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className="block h-[8px] w-full"
      aria-hidden="true"
    >
      <polygon points={points.join(' ')} fill="#151926" />
      <polyline
        points={points.slice(1).join(' ')}
        fill="none"
        stroke="#2B3246"
        strokeWidth="1"
      />
    </svg>
  );
};

export const ReceiptPrinter: React.FC<ReceiptPrinterProps> = ({
  merchant = 'KINETIKA BUILD LABS',
  printSpeed = 180,
  autoPrint = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  lineItems = DEFAULT_RECEIPT_LINES,
  className = '',
}) => {
  const safeLines = useMemo(
    () => (lineItems.length > 0 ? lineItems : DEFAULT_RECEIPT_LINES),
    [lineItems],
  );
  const safeSpeed = Number.isFinite(printSpeed) ? Math.max(50, Math.min(600, printSpeed)) : 180;
  // Logical print steps: header (1) + lineItems + summary (1) + barcode footer (1)
  const totalSteps = safeLines.length + 3;

  const [printedSteps, setPrintedSteps] = useState<number>(0);
  const [isPrinting, setIsPrinting] = useState<boolean>(autoPrint);
  const [isTorn, setIsTorn] = useState<boolean>(false);

  const paperRef = useRef<HTMLDivElement | null>(null);
  const offsetYRef = useRef<number>(0);

  const startFeed = useCallback(() => {
    setIsTorn(false);
    setPrintedSteps(0);
    setIsPrinting(true);
    offsetYRef.current = 0;
  }, []);

  // Respond to external replayKey or autoPrint changes
  useEffect(() => {
    if (autoPrint) {
      setIsTorn(false);
      setPrintedSteps(0);
      setIsPrinting(true);
    } else {
      setIsTorn(false);
      setPrintedSteps(0);
      setIsPrinting(false);
    }
  }, [autoPrint, replayKey]);

  // Stepper-motor line-by-line print cadence
  useEffect(() => {
    if (!isPrinting || isTorn) return undefined;

    if (printedSteps >= totalSteps) {
      setIsPrinting(false);
      return undefined;
    }

    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    if (reducedMotionMq?.matches) {
      setPrintedSteps(totalSteps);
      setIsPrinting(false);
      return undefined;
    }

    let cancelled = false;
    let timerId: number | null = null;

    const scheduleNext = () => {
      timerId = window.setTimeout(() => {
        if (cancelled || document.hidden) {
          if (!cancelled) scheduleNext();
          return;
        }
        setPrintedSteps((prev) => Math.min(totalSteps, prev + 1));
      }, safeSpeed);
    };

    scheduleNext();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [isPrinting, isTorn, printedSteps, safeSpeed, totalSteps]);

  const isComplete = printedSteps >= totalSteps;
  const canTear = printedSteps >= 2 && !isTorn;

  // Calculate visible emergence height from printed step progress
  const stepHeightPx = 28;
  const headerBasePx = 42;
  const revealedPx =
    printedSteps === 0
      ? 14
      : Math.min(308, headerBasePx + (printedSteps - 1) * stepHeightPx + (isComplete ? 36 : 0));

  const handleTear = () => {
    if (!canTear) return;
    setIsPrinting(false);
    setIsTorn(true);
  };

  return (
    <div
      className={`relative flex h-[440px] w-full flex-col items-center justify-end overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] studio-dot-grid px-4 pt-4 pb-5 select-none ${className}`}
    >
      {/* Top Telemetry Bar */}
      <div className="pointer-events-none absolute inset-x-4 top-3 flex items-center justify-between font-mono text-[10px] text-[#636875]">
        <span>THERMAL DISPATCH // LINE FEED</span>
        <span className="tabular-nums" style={{ color: isPrinting ? accentColor : '#9499A6' }}>
          {isTorn
            ? 'DETACHED'
            : isPrinting
              ? `FEED ${printedSteps}/${totalSteps}`
              : isComplete
                ? 'READY TO TEAR'
                : 'IDLE'}
        </span>
      </div>

      {/* Paper Emergence Clipping Chamber (Anchored directly at printer top slot) */}
      <div className="relative flex w-full max-w-[320px] flex-1 items-end justify-center overflow-hidden">
        <div
          ref={paperRef}
          role={canTear ? 'button' : undefined}
          tabIndex={canTear ? 0 : undefined}
          aria-label={canTear ? 'Click to tear off receipt' : undefined}
          onClick={handleTear}
          onKeyDown={(e) => {
            if (canTear && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              handleTear();
            }
          }}
          className={`relative w-[288px] transition-all duration-300 ease-out will-change-transform ${
            canTear ? 'cursor-pointer' : 'cursor-default'
          }`}
          style={{
            transform: isTorn
              ? 'translate3d(10px, -46px, 0) rotate(-4deg)'
              : `translate3d(0, calc(100% - ${revealedPx}px), 0)`,
            opacity: isTorn ? 0 : 1,
          }}
        >
          {/* Top Serrated Edge */}
          <SerratedEdgeSvg direction="up" />

          {/* Receipt Paper Body */}
          <div className="border-x border-[#2B3246] bg-[#151926] px-4 pt-3 pb-4 font-mono text-[#ECEEF2] shadow-[0_-12px_32px_rgba(0,0,0,0.65)]">
            {/* Step 1: Merchant & Build Header */}
            <div className="border-b border-dashed border-[#2C3347] pb-2.5 text-center">
              <div className="text-[12px] font-semibold tracking-wider text-[#ECEEF2]">
                {merchant || 'KINETIKA BUILD LABS'}
              </div>
              <div className="mt-0.5 text-[9.5px] text-[#636875]">
                DEPLOY LEDGER // SHA 8F4A2C1E
              </div>
            </div>

            {/* Steps 2..N+1: Line-by-line build rows */}
            <div className="my-2.5 space-y-1.5">
              {safeLines.map((line, idx) => {
                const visible = printedSteps >= idx + 2;
                const isLatest = printedSteps === idx + 2 && isPrinting;
                return (
                  <div
                    key={line.label}
                    className="flex items-center justify-between gap-2 text-[10.5px] transition-opacity duration-150"
                    style={{
                      opacity: visible ? 1 : 0.08,
                      color: isLatest ? accentColor : undefined,
                    }}
                  >
                    <span className="truncate text-[#9499A6]">{line.label}</span>
                    <span className="h-[1px] flex-1 border-b border-dotted border-[#2A2F40]" />
                    <span
                      className="shrink-0 tabular-nums font-medium"
                      style={{ color: line.accent ? accentColor : '#ECEEF2' }}
                    >
                      {line.value}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Step N+2: Summary & Verified Stamp */}
            <div
              className="flex items-center justify-between border-t border-dashed border-[#2C3347] pt-2.5 text-[10.5px] transition-opacity duration-200"
              style={{ opacity: printedSteps >= safeLines.length + 2 ? 1 : 0.08 }}
            >
              <div className="flex items-center gap-1.5">
                <CheckCircle2
                  className="h-3.5 w-3.5"
                  style={{ color: accentColor }}
                  strokeWidth={1.5}
                />
                <span className="font-semibold text-[#ECEEF2]">ARTIFACT VERIFIED</span>
              </div>
              <span className="tabular-nums text-[#9499A6]">0.41s</span>
            </div>

            {/* Step N+3: Barcode & Tear Prompt */}
            <div
              className="mt-3 flex flex-col items-center gap-1.5 border-t border-[#23293B] pt-2.5 transition-opacity duration-200"
              style={{ opacity: isComplete ? 1 : 0.08 }}
            >
              <div className="flex h-6 items-stretch gap-[2px]" aria-hidden="true">
                {BARCODE_BARS.map((w, idx) => (
                  <span
                    key={idx}
                    className="rounded-[0.5px]"
                    style={{
                      width: `${w * 1.8}px`,
                      backgroundColor: idx % 5 === 0 ? accentColor : '#9499A6',
                    }}
                  />
                ))}
              </div>
              <div className="flex w-full items-center justify-between text-[9px] text-[#636875]">
                <span>SN-2026-0419</span>
                <span style={{ color: canTear ? accentColor : '#636875' }}>
                  {canTear ? 'CLICK PAPER TO TEAR' : 'THERMAL PAPER'}
                </span>
              </div>
            </div>
          </div>

          {/* Perforated Bottom Cut Seam */}
          <div className="h-[6px] border-x border-b border-dashed border-[#2B3246] bg-[#131722]" />
        </div>
      </div>

      {/* Tactile Thermal Printer Chassis Base */}
      <div className="relative z-10 w-full max-w-[336px] rounded-xl border border-[#2A2F40] bg-[#12151F] p-3.5 shadow-[0_18px_40px_rgba(0,0,0,0.75)]">
        {/* Recessed Paper Output Slot */}
        <div className="relative mb-3 flex h-3 w-full items-center justify-center rounded-full border border-[#1E2230] bg-[#06070B] shadow-[inset_0_2px_6px_rgba(0,0,0,0.95)]">
          <div
            className="h-[2px] w-[284px] rounded-full transition-opacity duration-200"
            style={{
              backgroundColor: accentColor,
              opacity: isPrinting ? 0.85 : 0.14,
              boxShadow: isPrinting ? `0 0 12px ${accentColor}` : 'none',
            }}
          />
        </div>

        {/* Printer Deck Controls */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#252A3A] bg-[#0F1117]">
              <Printer className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full transition-colors"
                  style={{
                    backgroundColor: isPrinting
                      ? accentColor
                      : isComplete && !isTorn
                        ? '#22C55E'
                        : '#636875',
                  }}
                />
                <span className="truncate font-mono text-[10px] font-medium text-[#ECEEF2]">
                  {isTorn
                    ? 'TORN // REPRINT READY'
                    : isPrinting
                      ? 'PRINTING LEDGER...'
                      : isComplete
                        ? 'FEED COMPLETE'
                        : 'STAND-BY'}
                </span>
              </div>
              <div className="font-mono text-[9.5px] text-[#636875]">
                {safeSpeed} MS/LINE
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {canTear && (
              <button
                type="button"
                onClick={handleTear}
                className="flex h-7 items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] cursor-pointer"
              >
                <Scissors className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
                <span>Tear</span>
              </button>
            )}
            <button
              type="button"
              onClick={startFeed}
              className="flex h-7 items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
              <span>{printedSteps === 0 && !isPrinting ? 'Print' : 'Reprint'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
