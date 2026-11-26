import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Cpu,
  Layers,
  Minimize2,
  Plus,
  RotateCcw,
  Terminal,
} from 'lucide-react';

export interface ContextWindowMeterProps {
  /** Maximum model context window capacity in tokens */
  maxTokens?: number;
  /** Display detailed per-segment token breakdown cards and inspector */
  showBreakdown?: boolean;
  /** Primary accent color for system segment and interactive highlights */
  accentColor?: string;
  /** Optional outer utility classes */
  className?: string;
}

type SegmentKey = 'system' | 'retrieved' | 'history' | 'free';

interface SegmentValues {
  system: number;
  retrieved: number;
  history: number;
}

const BASE_SEGMENTS: SegmentValues = {
  system: 9600,
  retrieved: 26400,
  history: 48000,
};

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function formatTokens(val: number): string {
  return Math.round(val).toLocaleString('en-US');
}

export const ContextWindowMeter: React.FC<ContextWindowMeterProps> = ({
  maxTokens = 128000,
  showBreakdown = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const safeMax = Number.isFinite(maxTokens) ? Math.max(16000, maxTokens) : 128000;

  const [target, setTarget] = useState<SegmentValues>(BASE_SEGMENTS);
  const [display, setDisplay] = useState<SegmentValues>(BASE_SEGMENTS);
  const [compacted, setCompacted] = useState<boolean>(false);
  const [savedTokens, setSavedTokens] = useState<number>(0);
  const [hoveredKey, setHoveredKey] = useState<SegmentKey | null>(null);
  const [pinnedKey, setPinnedKey] = useState<SegmentKey | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);

  const displayRef = useRef<SegmentValues>(BASE_SEGMENTS);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Smooth exponential animation toward target token segments
  useEffect(() => {
    if (reducedMotion) {
      displayRef.current = target;
      setDisplay(target);
      return undefined;
    }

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

      const cur = displayRef.current;
      const alpha = 1 - Math.exp(-11 * dt);

      const next: SegmentValues = {
        system: cur.system + (target.system - cur.system) * alpha,
        retrieved: cur.retrieved + (target.retrieved - cur.retrieved) * alpha,
        history: cur.history + (target.history - cur.history) * alpha,
      };

      const settled =
        Math.abs(next.system - target.system) < 8 &&
        Math.abs(next.retrieved - target.retrieved) < 8 &&
        Math.abs(next.history - target.history) < 8;

      if (settled) {
        displayRef.current = target;
        setDisplay(target);
        return;
      }

      displayRef.current = next;
      setDisplay(next);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [target, reducedMotion]);

  const handleCompact = () => {
    const nextRetrieved = Math.max(6400, Math.round(target.retrieved * 0.58));
    const nextHistory = Math.max(7200, Math.round(target.history * 0.34));
    const saved =
      target.retrieved - nextRetrieved + (target.history - nextHistory);
    if (saved <= 0) return;

    setTarget((prev) => ({
      system: prev.system,
      retrieved: nextRetrieved,
      history: nextHistory,
    }));
    setSavedTokens((s) => s + saved);
    setCompacted(true);
  };

  const handleAppendTurn = () => {
    setTarget((prev) => ({
      system: prev.system,
      retrieved: prev.retrieved + 4200,
      history: prev.history + 8600,
    }));
    setCompacted(false);
  };

  const handleReset = () => {
    setTarget(BASE_SEGMENTS);
    setCompacted(false);
    setSavedTokens(0);
    setPinnedKey(null);
  };

  const usedTokens = display.system + display.retrieved + display.history;
  const freeTokens = Math.max(0, safeMax - usedTokens);
  const utilizationPct = (usedTokens / safeMax) * 100;
  const isOverflow = usedTokens > safeMax;

  const statusColor =
    utilizationPct > 88 ? '#EF4444' : utilizationPct > 70 ? '#F59E0B' : '#22C55E';
  const statusLabel = isOverflow
    ? 'Over Budget'
    : utilizationPct > 88
      ? 'Near Limit'
      : utilizationPct > 70
        ? 'Elevated'
        : 'Healthy';

  const segments = useMemo(
    () => [
      {
        key: 'system' as const,
        label: 'System Prompt',
        detail: 'Agent policy, tool schemas, safety constraints',
        tokens: display.system,
        color: accentColor,
        icon: Terminal,
      },
      {
        key: 'retrieved' as const,
        label: 'Retrieved Context',
        detail: '14 vector chunks, workspace diffs, AST symbols',
        tokens: display.retrieved,
        color: '#60A5FA',
        icon: BookOpen,
      },
      {
        key: 'history' as const,
        label: 'Conversation History',
        detail: 'Multi-turn reasoning trace and tool results',
        tokens: display.history,
        color: '#9499A6',
        icon: Layers,
      },
      {
        key: 'free' as const,
        label: 'Free Capacity',
        detail: 'Remaining headroom for output & tool loops',
        tokens: freeTokens,
        color: '#232838',
        icon: Cpu,
      },
    ],
    [display, freeTokens, accentColor],
  );

  const activeKey = hoveredKey ?? pinnedKey;
  const activeSegment = segments.find((s) => s.key === activeKey) ?? null;

  // SVG bar coordinates
  const svgW = 640;
  const svgH = 68;
  const barX = 12;
  const barY = 18;
  const barW = svgW - 24;
  const barH = 26;
  const scaleDenom = Math.max(safeMax, usedTokens, 1);

  const barRects = useMemo(() => {
    let cursor = barX;
    return segments.map((seg) => {
      const width = Math.max(0, (seg.tokens / scaleDenom) * barW);
      const rect = {
        ...seg,
        x: cursor,
        w: width,
      };
      cursor += width;
      return rect;
    });
  }, [segments, scaleDenom, barW]);

  const limitX = barX + (safeMax / scaleDenom) * barW;

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Cpu className="h-3.5 w-3.5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Context Window Budget
              </span>
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium"
                style={{
                  borderColor: `${statusColor}44`,
                  backgroundColor: `${statusColor}16`,
                  color: statusColor,
                }}
              >
                {isOverflow && <AlertCircle className="h-2.5 w-2.5" strokeWidth={1.5} />}
                {statusLabel}
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875] tabular-nums">
              {formatTokens(usedTokens)} / {formatTokens(safeMax)} tokens (
              {utilizationPct.toFixed(1)}%)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleAppendTurn}
            className="inline-flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <Plus className="h-3 w-3" strokeWidth={1.5} />
            <span>Turn</span>
          </button>

          <button
            type="button"
            onClick={handleCompact}
            className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[10.5px] font-medium text-[#ECEEF2] transition-colors cursor-pointer"
            style={{
              borderColor: `${accentColor}66`,
              backgroundColor: `${accentColor}1E`,
            }}
          >
            <Minimize2 className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
            <span>Compact Context</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset context snapshot"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* SVG Segmented Gauge */}
      <div className="bg-[#0A0B0E] px-4 pt-3 pb-2">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label="Context window token allocation gauge"
        >
          <defs>
            <clipPath id={`ctx-clip-${uid}`}>
              <rect x={barX} y={barY} width={barW} height={barH} rx={6} />
            </clipPath>
            <pattern
              id={`ctx-hatch-${uid}`}
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line x1="0" y1="0" x2="0" y2="8" stroke="#2A2F40" strokeWidth="2" />
            </pattern>
          </defs>

          {/* Scale Ticks */}
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const tx = barX + frac * (isOverflow ? limitX - barX : barW);
            const labelTok = Math.round((safeMax * frac) / 1000);
            return (
              <g key={frac}>
                <line
                  x1={tx}
                  y1={barY - 5}
                  x2={tx}
                  y2={barY - 1}
                  stroke="#2A2F40"
                  strokeWidth="1"
                />
                <text
                  x={tx}
                  y={10}
                  textAnchor={frac === 0 ? 'start' : frac === 1 ? 'end' : 'middle'}
                  fill="#636875"
                  fontSize="9.5"
                  fontFamily="var(--font-mono)"
                >
                  {labelTok}k
                </text>
              </g>
            );
          })}

          {/* Track Background */}
          <rect
            x={barX}
            y={barY}
            width={barW}
            height={barH}
            rx={6}
            fill="#141824"
            stroke="#1E2230"
            strokeWidth="1"
          />

          {/* Clipped Segments */}
          <g clipPath={`url(#ctx-clip-${uid})`}>
            {barRects.map((seg) => {
              if (seg.w <= 0.4) return null;
              const isSelected = activeKey === seg.key;
              const isDimmed = activeKey !== null && !isSelected;
              return (
                <g
                  key={seg.key}
                  onMouseEnter={() => setHoveredKey(seg.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onClick={() =>
                    setPinnedKey((prev) => (prev === seg.key ? null : seg.key))
                  }
                  className="cursor-pointer"
                >
                  <rect
                    x={seg.x}
                    y={barY}
                    width={seg.w}
                    height={barH}
                    fill={seg.key === 'free' ? `url(#ctx-hatch-${uid})` : seg.color}
                    opacity={isDimmed ? 0.35 : seg.key === 'free' ? 0.65 : 0.92}
                  />
                  {isSelected && (
                    <rect
                      x={seg.x + 1}
                      y={barY + 1}
                      width={Math.max(1, seg.w - 2)}
                      height={barH - 2}
                      fill="none"
                      stroke="#ECEEF2"
                      strokeWidth="1.5"
                    />
                  )}
                  <line
                    x1={seg.x + seg.w}
                    y1={barY}
                    x2={seg.x + seg.w}
                    y2={barY + barH}
                    stroke="#0A0B0E"
                    strokeWidth="1.5"
                  />
                </g>
              );
            })}
          </g>

          {/* Max Limit Marker when over budget */}
          {isOverflow && (
            <g>
              <line
                x1={limitX}
                y1={barY - 4}
                x2={limitX}
                y2={barY + barH + 12}
                stroke="#EF4444"
                strokeWidth="1.5"
                strokeDasharray="3 2"
              />
              <text
                x={Math.min(svgW - 44, limitX + 4)}
                y={barY + barH + 13}
                fill="#EF4444"
                fontSize="9"
                fontFamily="var(--font-mono)"
              >
                LIMIT
              </text>
            </g>
          )}
        </svg>

        {/* Active Hover / Pinned Detail Line */}
        <div className="mt-1 flex min-h-[26px] items-center justify-between rounded-md border border-[#1E2230] bg-[#0F1117] px-3 py-1 font-mono text-[11px]">
          {activeSegment ? (
            <>
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2 w-2 shrink-0 rounded-sm"
                  style={{ backgroundColor: activeSegment.color }}
                />
                <span className="font-semibold text-[#ECEEF2]">{activeSegment.label}</span>
                <span className="hidden sm:inline truncate text-[#636875]">
                  · {activeSegment.detail}
                </span>
              </div>
              <span className="shrink-0 tabular-nums text-[#ECEEF2]">
                {formatTokens(activeSegment.tokens)} tok (
                {((activeSegment.tokens / safeMax) * 100).toFixed(1)}%)
              </span>
            </>
          ) : (
            <>
              <span className="text-[#636875]">
                Hover or click any segment to inspect token allocation
              </span>
              {compacted && savedTokens > 0 && (
                <span className="text-[#22C55E] tabular-nums">
                  Compacted -{formatTokens(savedTokens)} tok
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Segment Breakdown Grid */}
      {showBreakdown && (
        <div className="grid grid-cols-1 gap-2 border-t border-[#1E2230] bg-[#0F1117] p-4 sm:grid-cols-2">
          {segments.map((seg) => {
            const Icon = seg.icon;
            const pct = (seg.tokens / safeMax) * 100;
            const isHighlighted = activeKey === seg.key;
            return (
              <button
                key={seg.key}
                type="button"
                onMouseEnter={() => setHoveredKey(seg.key)}
                onMouseLeave={() => setHoveredKey(null)}
                onClick={() =>
                  setPinnedKey((prev) => (prev === seg.key ? null : seg.key))
                }
                className={`flex items-center justify-between rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                  isHighlighted
                    ? 'border-[#3B82F6]/60 bg-[#161922]'
                    : 'border-[#1E2230] bg-[#0B0D13] hover:border-[#2A2F40]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
                    style={{ color: seg.key === 'free' ? '#636875' : seg.color }}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: seg.key === 'free' ? '#363C50' : seg.color,
                        }}
                      />
                      <span className="truncate text-[12px] font-medium text-[#ECEEF2]">
                        {seg.label}
                      </span>
                    </div>
                    <p className="truncate text-[10.5px] text-[#636875]">{seg.detail}</p>
                  </div>
                </div>

                <div className="ml-2 shrink-0 text-right font-mono tabular-nums">
                  <div className="text-[11.5px] font-semibold text-[#ECEEF2]">
                    {formatTokens(seg.tokens)}
                  </div>
                  <div className="text-[10px] text-[#636875]">{pct.toFixed(1)}%</div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
