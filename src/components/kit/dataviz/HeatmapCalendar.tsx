import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Flame, Layers, X } from 'lucide-react';

export interface HeatmapDay {
  date: string;
  events: number;
}

export type HeatmapThreshold = 0 | 1 | 2 | 3 | 4;

export interface HeatmapCalendarProps {
  /** Number of week columns rendered in the activity grid (12 to 26) */
  weeks?: number;
  /** Base pixel size of each daily cell in the SVG grid */
  cellSize?: number;
  /** Displays the quantized intensity legend and threshold selector */
  showLegend?: boolean;
  /** Accent hex color used for active heatmap tiers and pinned week highlights */
  accentColor?: string;
  /** Optional custom daily activity dataset (most recent day last) */
  data?: HeatmapDay[];
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface GridCell {
  date: string;
  events: number;
  tier: HeatmapThreshold;
  weekIdx: number;
  dayIdx: number;
  monthLabel: string;
}

interface TooltipState {
  cell: GridCell;
  x: number;
  y: number;
  frameWidth: number;
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const THRESHOLD_OPTIONS: { tier: HeatmapThreshold; label: string; minEvents: number }[] = [
  { tier: 0, label: 'All', minEvents: 0 },
  { tier: 1, label: '1+', minEvents: 1 },
  { tier: 2, label: '5+', minEvents: 5 },
  { tier: 3, label: '10+', minEvents: 10 },
  { tier: 4, label: '15+', minEvents: 15 },
];

function parseHexColor(hex: string): { r: number; g: number; b: number } {
  const cleaned = hex.trim().replace('#', '');
  if (cleaned.length === 3) {
    const r = Number.parseInt(cleaned[0] + cleaned[0], 16);
    const g = Number.parseInt(cleaned[1] + cleaned[1], 16);
    const b = Number.parseInt(cleaned[2] + cleaned[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  }
  if (cleaned.length === 6) {
    const r = Number.parseInt(cleaned.slice(0, 2), 16);
    const g = Number.parseInt(cleaned.slice(2, 4), 16);
    const b = Number.parseInt(cleaned.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  }
  return { r: 59, g: 130, b: 246 };
}

function mixWithPanel(hex: string, alpha: number): string {
  const { r, g, b } = parseHexColor(hex);
  const baseR = 22;
  const baseG = 25;
  const baseB = 34;
  const outR = Math.round(baseR + (r - baseR) * alpha);
  const outG = Math.round(baseG + (g - baseG) * alpha);
  const outB = Math.round(baseB + (b - baseB) * alpha);
  return `rgb(${outR}, ${outG}, ${outB})`;
}

function getTier(events: number): HeatmapThreshold {
  if (events <= 0) return 0;
  if (events < 5) return 1;
  if (events < 10) return 2;
  if (events < 15) return 3;
  return 4;
}

function generateDeterministicActivity(totalWeeks: number): HeatmapDay[] {
  const days = totalWeeks * 7;
  // Deterministic anchor: Saturday 2026-11-28 (clean 7-day aligned columns)
  const endUtc = Date.UTC(2026, 10, 28);
  const out: HeatmapDay[] = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(endUtc - i * 86_400_000);
    const iso = d.toISOString().slice(0, 10);
    const dow = d.getUTCDay();
    const idx = days - 1 - i;

    // Deterministic pseudo-random signal with realistic release waves and lighter weekends
    const hash = Math.sin((idx + 17) * 12.9898 + dow * 78.233) * 43758.5453;
    const rand = hash - Math.floor(hash);
    const wave = 0.55 + 0.45 * Math.sin(idx * 0.14 + 0.6);
    const isWeekend = dow === 0 || dow === 6;

    let events = 0;
    if (isWeekend) {
      events = rand > 0.56 ? Math.round(rand * 6 * wave) : 0;
    } else if (rand > 0.14) {
      events = Math.max(1, Math.round((rand * 16 + 2) * wave));
    }

    // Add a couple of deterministic release spikes
    if (idx === Math.floor(days * 0.42) || idx === Math.floor(days * 0.78)) {
      events = 19;
    }

    out.push({ date: iso, events });
  }

  return out;
}

function formatReadableDate(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return iso;
  const label = MONTH_NAMES[month] ?? '';
  return `${label} ${day}, ${year}`;
}

export const HeatmapCalendar: React.FC<HeatmapCalendarProps> = ({
  weeks = 26,
  cellSize = 13,
  showLegend = true,
  accentColor = '#3B82F6',
  data,
  className = '',
}) => {
  const safeWeeks = Math.max(8, Math.min(36, Math.round(Number.isFinite(weeks) ? weeks : 26)));
  const safeCell = Math.max(8, Math.min(20, Math.round(Number.isFinite(cellSize) ? cellSize : 13)));
  const gap = Math.max(2, Math.round(safeCell * 0.24));
  const pitch = safeCell + gap;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const gridFrameRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(640);
  const [minTier, setMinTier] = useState<HeatmapThreshold>(0);
  const [pinnedWeek, setPinnedWeek] = useState<number | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const updateWidth = (w: number) => {
      if (Number.isFinite(w) && w > 0) setContainerWidth(Math.round(w));
    };

    const rect = el.getBoundingClientRect();
    if (rect.width > 0) updateWidth(rect.width);

    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box) updateWidth(box.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const cells = useMemo<GridCell[]>(() => {
    const source =
      data && data.length > 0
        ? data.slice(-safeWeeks * 7)
        : generateDeterministicActivity(safeWeeks);
    const total = safeWeeks * 7;
    const padded =
      source.length >= total
        ? source.slice(source.length - total)
        : [
            ...Array.from({ length: total - source.length }, () => ({
              date: '',
              events: 0,
            })),
            ...source,
          ];

    return padded.map((entry, idx) => {
      const weekIdx = Math.floor(idx / 7);
      const dayIdx = idx % 7;
      const monthNum = entry.date ? Number(entry.date.slice(5, 7)) - 1 : -1;
      return {
        date: entry.date,
        events: Math.max(0, Math.round(entry.events)),
        tier: getTier(entry.events),
        weekIdx,
        dayIdx,
        monthLabel: monthNum >= 0 && monthNum < 12 ? MONTH_NAMES[monthNum] : '',
      };
    });
  }, [data, safeWeeks]);

  // Reset pinned week if weeks count shrinks below pinned index
  useEffect(() => {
    if (pinnedWeek !== null && pinnedWeek >= safeWeeks) {
      setPinnedWeek(null);
    }
  }, [pinnedWeek, safeWeeks]);

  const monthMarkers = useMemo(() => {
    const markers: { weekIdx: number; label: string }[] = [];
    let lastLabel = '';
    for (let w = 0; w < safeWeeks; w++) {
      const firstCell = cells[w * 7];
      if (!firstCell || !firstCell.monthLabel) continue;
      if (firstCell.monthLabel !== lastLabel) {
        if (markers.length === 0 || w - markers[markers.length - 1].weekIdx >= 3) {
          markers.push({ weekIdx: w, label: firstCell.monthLabel });
          lastLabel = firstCell.monthLabel;
        }
      }
    }
    return markers;
  }, [cells, safeWeeks]);

  const stats = useMemo(() => {
    let totalEvents = 0;
    let activeDays = 0;
    let peakDay: GridCell | null = null;
    let currentStreak = 0;
    let maxStreak = 0;

    for (const c of cells) {
      totalEvents += c.events;
      if (c.events > 0) {
        activeDays += 1;
        currentStreak += 1;
        if (currentStreak > maxStreak) maxStreak = currentStreak;
      } else {
        currentStreak = 0;
      }
      if (!peakDay || c.events > peakDay.events) {
        peakDay = c;
      }
    }

    return { totalEvents, activeDays, peakDay, maxStreak };
  }, [cells]);

  const pinnedWeekStats = useMemo(() => {
    if (pinnedWeek === null) return null;
    const weekCells = cells.filter((c) => c.weekIdx === pinnedWeek);
    if (weekCells.length === 0) return null;

    let total = 0;
    let maxVal = 0;
    let peak = weekCells[0];
    for (const c of weekCells) {
      total += c.events;
      if (c.events > maxVal) {
        maxVal = c.events;
        peak = c;
      }
    }

    const start = weekCells[0]?.date ?? '';
    const end = weekCells[weekCells.length - 1]?.date ?? '';
    return {
      weekNumber: pinnedWeek + 1,
      start,
      end,
      total,
      avg: (total / weekCells.length).toFixed(1),
      peak,
      maxVal: Math.max(1, maxVal),
      days: weekCells,
    };
  }, [cells, pinnedWeek]);

  const tierColors = useMemo<Record<HeatmapThreshold, string>>(
    () => ({
      0: '#161922',
      1: mixWithPanel(accentColor, 0.28),
      2: mixWithPanel(accentColor, 0.52),
      3: mixWithPanel(accentColor, 0.76),
      4: accentColor,
    }),
    [accentColor],
  );

  const labelLeft = 28;
  const labelTop = 18;
  const svgNaturalW = labelLeft + safeWeeks * pitch - gap + 4;
  const svgNaturalH = labelTop + 7 * pitch - gap + 4;
  const compactHeader = containerWidth < 500;

  const handleCellEnter = (cell: GridCell, evt: React.MouseEvent<SVGRectElement>) => {
    const frameEl = gridFrameRef.current;
    if (!frameEl) return;
    const frameRect = frameEl.getBoundingClientRect();
    const cellRect = evt.currentTarget.getBoundingClientRect();
    const relX = cellRect.left - frameRect.left + cellRect.width / 2;
    const relY = cellRect.top - frameRect.top;
    setTooltip({ cell, x: relX, y: relY, frameWidth: frameRect.width });
  };

  return (
    <div
      ref={containerRef}
      className={`w-full max-w-[680px] rounded-xl border border-[#1E2230] bg-[#0F1117] p-4 shadow-2xl select-none ${className}`}
    >
      {/* Header Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] pb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
            <h3 className="truncate text-[13px] font-semibold tracking-tight text-[#ECEEF2]">
              Cluster Activity Heatmap
            </h3>
            <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
              {safeWeeks}W
            </span>
          </div>
          <p className="mt-1 font-mono text-[11px] tabular-nums text-[#636875]">
            <span className="text-[#ECEEF2]">{stats.totalEvents.toLocaleString()}</span> events ·{' '}
            <span className="text-[#9499A6]">{stats.activeDays}</span> active days ·{' '}
            <span className="inline-flex items-center gap-1 text-[#9499A6]">
              <Flame className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
              {stats.maxStreak}d streak
            </span>
          </p>
        </div>

        {/* Density Threshold Filter */}
        <div
          role="group"
          aria-label="Density threshold filter"
          className="flex items-center gap-0.5 rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5"
        >
          {THRESHOLD_OPTIONS.map((opt) => {
            const active = minTier === opt.tier;
            return (
              <button
                key={opt.tier}
                type="button"
                onClick={() => setMinTier(opt.tier)}
                className={`rounded px-2 py-1 font-mono text-[10.5px] tabular-nums transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#161922] text-[#ECEEF2]'
                    : 'text-[#636875] hover:text-[#9499A6]'
                }`}
                style={active ? { boxShadow: `inset 0 0 0 1px ${accentColor}55` } : undefined}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* SVG Heatmap Grid */}
      <div
        ref={gridFrameRef}
        className="relative mt-3.5 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3"
        onMouseLeave={() => setTooltip(null)}
      >
        <svg
          viewBox={`0 0 ${svgNaturalW} ${svgNaturalH}`}
          className="block h-auto w-full"
          style={{ maxWidth: `${svgNaturalW}px`, marginInline: 'auto' }}
          role="img"
          aria-label={`${safeWeeks}-week telemetry activity heatmap`}
        >
          {/* Month Markers */}
          {monthMarkers.map((m) => (
            <text
              key={`${m.weekIdx}-${m.label}`}
              x={labelLeft + m.weekIdx * pitch}
              y={11}
              fill="#636875"
              fontSize="9.5"
              fontFamily="var(--font-mono), monospace"
            >
              {m.label}
            </text>
          ))}

          {/* Weekday Labels */}
          {[1, 3, 5].map((dayIdx) => (
            <text
              key={dayIdx}
              x={0}
              y={labelTop + dayIdx * pitch + safeCell * 0.78}
              fill="#636875"
              fontSize="9"
              fontFamily="var(--font-mono), monospace"
            >
              {WEEKDAY_NAMES[dayIdx]}
            </text>
          ))}

          {/* Pinned Week Highlight Column Backdrop */}
          {pinnedWeek !== null && (
            <rect
              x={labelLeft + pinnedWeek * pitch - 2}
              y={labelTop - 2}
              width={safeCell + 4}
              height={7 * pitch - gap + 4}
              rx={4}
              fill="none"
              stroke={accentColor}
              strokeWidth={1.2}
              strokeOpacity={0.85}
            />
          )}

          {/* Cells */}
          {cells.map((cell) => {
            const x = labelLeft + cell.weekIdx * pitch;
            const y = labelTop + cell.dayIdx * pitch;
            const passesThreshold = minTier === 0 || cell.tier >= minTier;
            const isHovered =
              tooltip?.cell.weekIdx === cell.weekIdx && tooltip?.cell.dayIdx === cell.dayIdx;
            const inPinnedWeek = pinnedWeek === null || pinnedWeek === cell.weekIdx;

            const fill = passesThreshold ? tierColors[cell.tier] : '#11131B';
            const cellOpacity = !passesThreshold ? 0.35 : inPinnedWeek ? 1 : 0.42;

            return (
              <rect
                key={`${cell.weekIdx}-${cell.dayIdx}`}
                x={x}
                y={y}
                width={safeCell}
                height={safeCell}
                rx={Math.max(2, Math.round(safeCell * 0.2))}
                fill={fill}
                fillOpacity={cellOpacity}
                stroke={isHovered ? '#ECEEF2' : cell.tier === 0 ? '#1E2230' : 'transparent'}
                strokeWidth={isHovered ? 1.2 : 0.7}
                className="cursor-pointer transition-opacity duration-150"
                onMouseEnter={(e) => handleCellEnter(cell, e)}
                onClick={() =>
                  setPinnedWeek((prev) => (prev === cell.weekIdx ? null : cell.weekIdx))
                }
              />
            );
          })}
        </svg>

        {/* Floating Cell Tooltip */}
        {tooltip && (
          <div
            className="pointer-events-none absolute z-20 rounded-md border border-[#2A2F40] bg-[#161922]/95 px-2.5 py-1.5 shadow-xl backdrop-blur-sm"
            style={{
              left: `${Math.max(88, Math.min(Math.max(96, tooltip.frameWidth - 96), tooltip.x))}px`,
              top:
                tooltip.y < 52
                  ? `${tooltip.y + safeCell + 10}px`
                  : `${tooltip.y - 38}px`,
              transform: 'translateX(-50%)',
            }}
          >
            <div className="flex items-center gap-2 whitespace-nowrap font-mono text-[10.5px] tabular-nums">
              <span
                className="h-2 w-2 rounded-xs"
                style={{ backgroundColor: tierColors[tooltip.cell.tier] }}
              />
              <span className="font-semibold text-[#ECEEF2]">
                {tooltip.cell.events} {tooltip.cell.events === 1 ? 'event' : 'events'}
              </span>
              <span className="text-[#636875]">·</span>
              <span className="text-[#9499A6]">
                {tooltip.cell.date ? formatReadableDate(tooltip.cell.date) : 'N/A'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Footer Legend & Hint */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
        <span className="font-mono text-[#636875]">
          {pinnedWeekStats
            ? `Pinned W${String(pinnedWeekStats.weekNumber).padStart(2, '0')} · Click again to unpin`
            : compactHeader
              ? 'Tap cell to pin week'
              : 'Hover cell for exact count · Click column to pin week telemetry'}
        </span>

        {showLegend && (
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] text-[#636875]">Less</span>
            {([0, 1, 2, 3, 4] as HeatmapThreshold[]).map((tier) => {
              const selected = minTier === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  title={`Filter tier ${tier === 0 ? 'All' : `L${tier}+`}`}
                  aria-label={`Filter density tier ${tier}`}
                  onClick={() => setMinTier((prev) => (prev === tier ? 0 : tier))}
                  className="h-3 w-3 rounded-[2px] border transition-transform hover:scale-110 cursor-pointer"
                  style={{
                    backgroundColor: tierColors[tier],
                    borderColor: selected ? '#ECEEF2' : tier === 0 ? '#2A2F40' : 'transparent',
                  }}
                />
              );
            })}
            <span className="font-mono text-[10px] text-[#636875]">More</span>
          </div>
        )}
      </div>

      {/* Pinned Week Breakdown Strip */}
      {pinnedWeekStats && (
        <div className="mt-3 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
              <span className="font-mono text-[11px] font-semibold tabular-nums text-[#ECEEF2]">
                Week {String(pinnedWeekStats.weekNumber).padStart(2, '0')}
              </span>
              <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
                {pinnedWeekStats.start} — {pinnedWeekStats.end}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPinnedWeek(null)}
              aria-label="Unpin week stats"
              className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 text-[10px] font-medium text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
            >
              <X className="h-3 w-3" strokeWidth={1.5} />
              <span>Unpin</span>
            </button>
          </div>

          <div className="mt-2.5 grid grid-cols-3 gap-2">
            <div className="rounded border border-[#1E2230] bg-[#0F1117] px-2.5 py-1.5">
              <div className="text-[10px] text-[#636875]">Week Total</div>
              <div className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums text-[#ECEEF2]">
                {pinnedWeekStats.total}
              </div>
            </div>
            <div className="rounded border border-[#1E2230] bg-[#0F1117] px-2.5 py-1.5">
              <div className="text-[10px] text-[#636875]">Daily Avg</div>
              <div className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums text-[#ECEEF2]">
                {pinnedWeekStats.avg}
              </div>
            </div>
            <div className="rounded border border-[#1E2230] bg-[#0F1117] px-2.5 py-1.5">
              <div className="text-[10px] text-[#636875]">Peak Day</div>
              <div className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums text-[#ECEEF2]">
                {pinnedWeekStats.peak.events}{' '}
                <span className="text-[10px] font-normal text-[#9499A6]">
                  ({WEEKDAY_NAMES[pinnedWeekStats.peak.dayIdx]})
                </span>
              </div>
            </div>
          </div>

          {/* 7-Day Mini Distribution */}
          <div className="mt-2.5 flex items-end gap-1.5 pt-1">
            {pinnedWeekStats.days.map((d) => {
              const hPct = Math.max(8, Math.round((d.events / pinnedWeekStats.maxVal) * 100));
              return (
                <div key={d.dayIdx} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex h-9 w-full items-end rounded bg-[#161922]/70 p-0.5">
                    <div
                      className="w-full rounded-xs transition-all duration-200"
                      style={{
                        height: `${hPct}%`,
                        backgroundColor: d.events > 0 ? tierColors[d.tier] : '#1E2230',
                      }}
                    />
                  </div>
                  <span className="font-mono text-[9.5px] tabular-nums text-[#636875]">
                    {WEEKDAY_NAMES[d.dayIdx].slice(0, 1)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
