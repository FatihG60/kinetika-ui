import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarClock, Check, Copy, Globe, RefreshCw } from 'lucide-react';

export interface CronPreset {
  label: string;
  expression: string;
}

export interface CronScheduleBuilderProps {
  /** Initial / controlled 5-field cron expression */
  defaultExpression?: string;
  /** Compute and display execution timestamps in UTC (false uses local browser time) */
  useUtc?: boolean;
  /** Number of upcoming execution timestamps to compute */
  showNextCount?: number;
  /** Accent color for active field tiles and timestamp markers */
  accentColor?: string;
  /** Optional outer utility classes */
  className?: string;
}

export const DEFAULT_CRON_PRESETS: CronPreset[] = [
  { label: 'Every 15 min', expression: '*/15 * * * *' },
  { label: 'Hourly :00', expression: '0 * * * *' },
  { label: 'Daily 02:30', expression: '30 2 * * *' },
  { label: 'Weekdays 09:00', expression: '0 9 * * 1-5' },
  { label: 'Sunday 04:00', expression: '0 4 * * 0' },
];

type FieldIndex = 0 | 1 | 2 | 3 | 4;

interface FieldConfig {
  name: string;
  short: string;
  min: number;
  max: number;
  quickChips: { label: string; value: string }[];
}

const FIELD_CONFIGS: FieldConfig[] = [
  {
    name: 'Minute',
    short: 'MIN',
    min: 0,
    max: 59,
    quickChips: [
      { label: 'Every min (*)', value: '*' },
      { label: 'Every 5m (*/5)', value: '*/5' },
      { label: 'Every 15m (*/15)', value: '*/15' },
      { label: 'At :00 (0)', value: '0' },
      { label: 'At :30 (30)', value: '30' },
    ],
  },
  {
    name: 'Hour',
    short: 'HOUR',
    min: 0,
    max: 23,
    quickChips: [
      { label: 'Every hr (*)', value: '*' },
      { label: 'Every 2h (*/2)', value: '*/2' },
      { label: '02:00 (2)', value: '2' },
      { label: '09:00 (9)', value: '9' },
      { label: 'Work 9-17', value: '9-17' },
    ],
  },
  {
    name: 'Day (Month)',
    short: 'DOM',
    min: 1,
    max: 31,
    quickChips: [
      { label: 'Every day (*)', value: '*' },
      { label: '1st (1)', value: '1' },
      { label: '1st & 15th', value: '1,15' },
      { label: 'Last Week (24-31)', value: '24-31' },
    ],
  },
  {
    name: 'Month',
    short: 'MON',
    min: 1,
    max: 12,
    quickChips: [
      { label: 'Every mo (*)', value: '*' },
      { label: 'Quarterly (*/3)', value: '*/3' },
      { label: 'Jan (1)', value: '1' },
      { label: 'H1 (1-6)', value: '1-6' },
    ],
  },
  {
    name: 'Weekday',
    short: 'DOW',
    min: 0,
    max: 6,
    quickChips: [
      { label: 'Every day (*)', value: '*' },
      { label: 'Mon-Fri (1-5)', value: '1-5' },
      { label: 'Sun (0)', value: '0' },
      { label: 'Sat-Sun (0,6)', value: '0,6' },
    ],
  },
];

const MONTH_ALIASES: Record<string, number> = {
  JAN: 1,
  FEB: 2,
  MAR: 3,
  APR: 4,
  MAY: 5,
  JUN: 6,
  JUL: 7,
  AUG: 8,
  SEP: 9,
  OCT: 10,
  NOV: 11,
  DEC: 12,
};

const DOW_ALIASES: Record<string, number> = {
  SUN: 0,
  MON: 1,
  TUE: 2,
  WED: 3,
  THU: 4,
  FRI: 5,
  SAT: 6,
};

const DOW_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseCronTokenValue(raw: string, min: number, max: number, isDow: boolean): number | null {
  const upper = raw.trim().toUpperCase();
  if (!upper) return null;
  if (isDow && upper in DOW_ALIASES) return DOW_ALIASES[upper];
  if (!isDow && min === 1 && max === 12 && upper in MONTH_ALIASES) return MONTH_ALIASES[upper];
  if (!/^\d+$/.test(upper)) return null;
  let num = Number(upper);
  if (isDow && num === 7) num = 0;
  if (num < min || num > max) return null;
  return num;
}

function parseCronField(expr: string, min: number, max: number, isDow: boolean): number[] | null {
  const cleaned = expr.trim();
  if (!cleaned) return null;
  const result = new Set<number>();

  const parts = cleaned.split(',');
  for (const part of parts) {
    const slashSplit = part.split('/');
    if (slashSplit.length > 2) return null;
    const rangePart = slashSplit[0];
    const step = slashSplit.length === 2 ? Number(slashSplit[1]) : 1;
    if (!Number.isInteger(step) || step <= 0 || step > max + 1) return null;

    if (rangePart === '*') {
      for (let v = min; v <= max; v += step) result.add(v);
    } else if (rangePart.includes('-')) {
      const bounds = rangePart.split('-');
      if (bounds.length !== 2) return null;
      const start = parseCronTokenValue(bounds[0], min, max, isDow);
      const end = parseCronTokenValue(bounds[1], min, max, isDow);
      if (start === null || end === null || start > end) return null;
      for (let v = start; v <= end; v += step) result.add(v);
    } else {
      const single = parseCronTokenValue(rangePart, min, max, isDow);
      if (single === null) return null;
      if (slashSplit.length === 2) {
        for (let v = single; v <= max; v += step) result.add(v);
      } else {
        result.add(single);
      }
    }
  }

  if (result.size === 0) return null;
  return Array.from(result).sort((a, b) => a - b);
}

interface ParsedCron {
  minutes: number[];
  hours: number[];
  doms: number[];
  months: number[];
  dows: number[];
  domWildcard: boolean;
  dowWildcard: boolean;
}

function parseCronExpression(expr: string): ParsedCron | null {
  const fields = expr.trim().split(/\s+/);
  if (fields.length !== 5) return null;

  const minutes = parseCronField(fields[0], 0, 59, false);
  const hours = parseCronField(fields[1], 0, 23, false);
  const doms = parseCronField(fields[2], 1, 31, false);
  const months = parseCronField(fields[3], 1, 12, false);
  const dows = parseCronField(fields[4], 0, 6, true);

  if (!minutes || !hours || !doms || !months || !dows) return null;

  return {
    minutes,
    hours,
    doms,
    months,
    dows,
    domWildcard: fields[2].trim() === '*',
    dowWildcard: fields[4].trim() === '*',
  };
}

function describeCron(expr: string, utc: boolean): string {
  const fields = expr.trim().split(/\s+/);
  if (fields.length !== 5) return 'Enter a valid 5-field cron expression (min hour dom mon dow)';
  const [min, hr, dom, mon, dow] = fields;
  const tz = utc ? 'UTC' : 'local time';

  const pad2 = (v: string) => (/^\d+$/.test(v) ? v.padStart(2, '0') : v);

  let timeClause = '';
  if (min === '*' && hr === '*') {
    timeClause = 'Every minute';
  } else if (min.startsWith('*/') && hr === '*') {
    timeClause = `Every ${min.slice(2)} minutes`;
  } else if (/^\d+$/.test(min) && hr === '*') {
    timeClause = `Every hour at minute :${pad2(min)}`;
  } else if (/^\d+$/.test(min) && hr.startsWith('*/')) {
    timeClause = `Every ${hr.slice(2)} hours at :${pad2(min)}`;
  } else if (/^\d+$/.test(min) && /^\d+$/.test(hr)) {
    timeClause = `At ${pad2(hr)}:${pad2(min)} ${tz}`;
  } else {
    timeClause = `Minute [${min}], hour [${hr}] (${tz})`;
  }

  let dateClause = '';
  if (dom === '*' && dow === '*') {
    dateClause = 'every day';
  } else if (dom === '*' && dow === '1-5') {
    dateClause = 'on weekdays (Mon-Fri)';
  } else if (dom === '*' && dow === '0,6') {
    dateClause = 'on weekends (Sat-Sun)';
  } else if (dom === '*' && /^\d$/.test(dow)) {
    const idx = Number(dow) === 7 ? 0 : Number(dow);
    dateClause = `every ${DOW_NAMES[idx] ?? dow}`;
  } else {
    const parts: string[] = [];
    if (dom !== '*') parts.push(`day ${dom} of month`);
    if (dow !== '*') parts.push(`weekday ${dow}`);
    dateClause = parts.join(' or ');
  }

  const monthClause = mon === '*' ? '' : ` in month ${mon}`;
  return `${timeClause}, ${dateClause}${monthClause}`;
}

function computeNextRuns(parsed: ParsedCron, fromDate: Date, count: number, utc: boolean): Date[] {
  const results: Date[] = [];
  const monthSet = new Set(parsed.months);
  const domSet = new Set(parsed.doms);
  const dowSet = new Set(parsed.dows);

  const cursor = new Date(fromDate.getTime());
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);

  const startYear = utc ? cursor.getUTCFullYear() : cursor.getFullYear();
  const startMonth = utc ? cursor.getUTCMonth() : cursor.getMonth();
  const startDay = utc ? cursor.getUTCDate() : cursor.getDate();

  for (let dayOffset = 0; dayOffset < 1465 && results.length < count; dayOffset += 1) {
    const dayDate = utc
      ? new Date(Date.UTC(startYear, startMonth, startDay + dayOffset, 0, 0, 0, 0))
      : new Date(startYear, startMonth, startDay + dayOffset, 0, 0, 0, 0);

    const m = (utc ? dayDate.getUTCMonth() : dayDate.getMonth()) + 1;
    if (!monthSet.has(m)) continue;

    const d = utc ? dayDate.getUTCDate() : dayDate.getDate();
    const w = utc ? dayDate.getUTCDay() : dayDate.getDay();

    const domMatch = domSet.has(d);
    const dowMatch = dowSet.has(w);
    const dayAllowed =
      parsed.domWildcard && parsed.dowWildcard
        ? true
        : parsed.domWildcard
          ? dowMatch
          : parsed.dowWildcard
            ? domMatch
            : domMatch || dowMatch;

    if (!dayAllowed) continue;

    for (const h of parsed.hours) {
      for (const min of parsed.minutes) {
        const candidate = new Date(dayDate.getTime());
        if (utc) {
          candidate.setUTCHours(h, min, 0, 0);
        } else {
          candidate.setHours(h, min, 0, 0);
        }
        if (candidate.getTime() >= cursor.getTime()) {
          results.push(candidate);
          if (results.length >= count) return results;
        }
      }
    }
  }

  return results;
}

function formatTimestamp(d: Date, utc: boolean): { dateStr: string; dayStr: string } {
  const y = utc ? d.getUTCFullYear() : d.getFullYear();
  const mo = String((utc ? d.getUTCMonth() : d.getMonth()) + 1).padStart(2, '0');
  const da = String(utc ? d.getUTCDate() : d.getDate()).padStart(2, '0');
  const hh = String(utc ? d.getUTCHours() : d.getHours()).padStart(2, '0');
  const mm = String(utc ? d.getUTCMinutes() : d.getMinutes()).padStart(2, '0');
  const w = DOW_NAMES[utc ? d.getUTCDay() : d.getDay()];
  return {
    dateStr: `${y}-${mo}-${da} ${hh}:${mm}:00 ${utc ? 'UTC' : 'LOC'}`,
    dayStr: w,
  };
}

function formatDelta(target: Date, base: Date): string {
  const diffMin = Math.max(1, Math.round((target.getTime() - base.getTime()) / 60000));
  if (diffMin < 60) return `+${diffMin}m`;
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  if (hrs < 24) return mins > 0 ? `+${hrs}h ${mins}m` : `+${hrs}h`;
  const days = Math.floor(hrs / 24);
  const remHrs = hrs % 24;
  return remHrs > 0 ? `+${days}d ${remHrs}h` : `+${days}d`;
}

export const CronScheduleBuilder: React.FC<CronScheduleBuilderProps> = ({
  defaultExpression = '*/15 * * * *',
  useUtc = true,
  showNextCount = 5,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeCount = Math.max(1, Math.min(10, Math.round(Number.isFinite(showNextCount) ? showNextCount : 5)));
  const [expression, setExpression] = useState<string>(defaultExpression);
  const [selectedField, setSelectedField] = useState<FieldIndex>(0);
  const [utcMode, setUtcMode] = useState<boolean>(useUtc);
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [copied, setCopied] = useState<boolean>(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setExpression(defaultExpression);
  }, [defaultExpression]);

  useEffect(() => {
    setUtcMode(useUtc);
  }, [useUtc]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const fieldTokens = useMemo(() => {
    const parts = expression.trim().split(/\s+/);
    if (parts.length === 5) return parts;
    return [
      parts[0] ?? '*',
      parts[1] ?? '*',
      parts[2] ?? '*',
      parts[3] ?? '*',
      parts[4] ?? '*',
    ];
  }, [expression]);

  const parsedCron = useMemo(() => parseCronExpression(expression), [expression]);
  const summary = useMemo(() => describeCron(expression, utcMode), [expression, utcMode]);
  const nextRuns = useMemo(() => {
    if (!parsedCron) return [];
    return computeNextRuns(parsedCron, anchorDate, safeCount, utcMode);
  }, [parsedCron, anchorDate, safeCount, utcMode]);

  const updateField = useCallback(
    (index: FieldIndex, nextValue: string) => {
      const next = [...fieldTokens];
      next[index] = nextValue.trim() || '*';
      setExpression(next.join(' '));
    },
    [fieldTokens],
  );

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(expression.trim());
    } catch {
      // Clipboard API unavailable
    }
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1400);
  }, [expression]);

  const activeConfig = FIELD_CONFIGS[selectedField];

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Header + Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#161922] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="text-[12.5px] font-semibold text-[#ECEEF2]">Cron Schedule Builder</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {DEFAULT_CRON_PRESETS.map((preset) => {
            const active = preset.expression === expression.trim();
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => setExpression(preset.expression)}
                className={`rounded border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Expression Bar & Human Summary */}
      <div className="border-b border-[#1E2230] bg-[#0C0E14] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={expression}
            onChange={(e) => setExpression(e.target.value)}
            aria-label="5-field cron expression"
            className="h-9 min-w-0 flex-1 rounded-md border border-[#2A2F40] bg-[#161922] px-3 font-mono text-[14px] font-semibold tracking-wider text-[#ECEEF2] outline-none focus:border-[#3B82F6]"
          />

          <span
            className={`rounded border px-2 py-1 font-mono text-[10.5px] font-medium ${
              parsedCron
                ? 'border-[#22C55E]/35 bg-[#22C55E]/10 text-[#22C55E]'
                : 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#F87171]'
            }`}
          >
            {parsedCron ? 'VALID CRON' : 'INVALID'}
          </span>

          <button
            type="button"
            onClick={() => setUtcMode((u) => !u)}
            className="inline-flex h-8 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[11px] text-[#ECEEF2] hover:border-[#3B82F6] cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.6} />
            <span>{utcMode ? 'UTC' : 'LOCAL'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-8 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[11px] text-[#ECEEF2] hover:border-[#3B82F6] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.75} />
                <span className="text-[#22C55E]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.6} />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        <p className="mt-2 text-[12px] text-[#9499A6]">{summary}</p>
      </div>

      {/* 5-Field Interactive Matrix */}
      <div className="border-b border-[#1E2230] bg-[#0A0B0E] p-4">
        <div className="grid grid-cols-5 gap-2">
          {FIELD_CONFIGS.map((cfg, idx) => {
            const fIdx = idx as FieldIndex;
            const selected = selectedField === fIdx;
            return (
              <button
                key={cfg.short}
                type="button"
                onClick={() => setSelectedField(fIdx)}
                className={`flex flex-col items-center rounded-lg border px-2 py-2.5 transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#161922]'
                    : 'border-[#1E2230] bg-[#0F1117] hover:border-[#2A2F40]'
                }`}
                style={{ borderColor: selected ? accentColor : undefined }}
              >
                <span className="font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
                  {cfg.short}
                </span>
                <span className="mt-1 font-mono text-[14px] font-semibold text-[#ECEEF2]">
                  {fieldTokens[fIdx]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Focused Field Quick Editor */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1E2230] bg-[#0F1117] px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[10.5px] text-[#9499A6]">
              {activeConfig.name}:
            </span>
            {activeConfig.quickChips.map((chip) => {
              const active = fieldTokens[selectedField] === chip.value;
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => updateField(selectedField, chip.value)}
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer ${
                    active
                      ? 'border-[#3B82F6] bg-[#3B82F6]/20 text-[#ECEEF2]'
                      : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={fieldTokens[selectedField]}
            onChange={(e) => updateField(selectedField, e.target.value)}
            aria-label={`Custom ${activeConfig.name} field value`}
            className="h-7 w-24 rounded border border-[#2A2F40] bg-[#161922] px-2 text-center font-mono text-[11.5px] text-[#ECEEF2] outline-none focus:border-[#3B82F6]"
          />
        </div>
      </div>

      {/* Next N Execution Timestamps */}
      <div className="bg-[#0F1117] px-4 py-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#636875]">
            Next {safeCount} Scheduled Executions
          </span>
          <button
            type="button"
            onClick={() => setAnchorDate(new Date())}
            className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" strokeWidth={1.6} />
            <span>Recompute</span>
          </button>
        </div>

        {nextRuns.length === 0 ? (
          <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] px-3 py-2.5 font-mono text-[11px] text-[#F87171]">
            No matching timestamps found within the next 4 years. Check field syntax.
          </div>
        ) : (
          <div className="divide-y divide-[#1E2230] rounded-lg border border-[#1E2230] bg-[#0A0B0E]">
            {nextRuns.map((run, idx) => {
              const formatted = formatTimestamp(run, utcMode);
              return (
                <div
                  key={`${run.getTime()}-${idx}`}
                  className="flex items-center justify-between gap-3 px-3 py-1.5 font-mono text-[11.5px]"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="inline-flex h-4 w-4 items-center justify-center rounded text-[9.5px] font-semibold tabular-nums text-white"
                      style={{ backgroundColor: accentColor }}
                    >
                      {idx + 1}
                    </span>
                    <span className="tabular-nums text-[#ECEEF2]">{formatted.dateStr}</span>
                    <span className="text-[#636875]">{formatted.dayStr}</span>
                  </div>
                  <span className="tabular-nums text-[#9499A6]">
                    {formatDelta(run, anchorDate)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
