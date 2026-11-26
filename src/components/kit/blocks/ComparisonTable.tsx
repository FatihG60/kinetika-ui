import React, { useEffect, useMemo, useState } from 'react';
import { Check, Layers, Minus } from 'lucide-react';

export type ComparisonCellValue = boolean | string;

export interface ComparisonRow {
  id: string;
  feature: string;
  group: string;
  detail: string;
  kinetika: ComparisonCellValue;
  custom: ComparisonCellValue;
  legacy: ComparisonCellValue;
}

export interface ComparisonTableProps {
  /** Structured rows comparing Kinetika UI against Custom Build and Legacy Kit */
  rows?: ComparisonRow[];
  /** Hides rows where all three options share identical values */
  differencesOnly?: boolean;
  /** Elevates the primary Kinetika UI column with spotlight surface and accent border */
  highlightPrimary?: boolean;
  /** Primary accent color used for column highlights, badges, and filter switch */
  accentColor?: string;
  /** Optional outer container className */
  className?: string;
}

export const DEFAULT_COMPARISON_ROWS: ComparisonRow[] = [
  {
    id: 'zero-deps',
    feature: 'Zero Motion Dependencies',
    group: 'RUNTIME',
    detail: 'Ships pure React + RAF loops without GSAP or Framer bundles',
    kinetika: true,
    custom: true,
    legacy: false,
  },
  {
    id: 'bundle-footprint',
    feature: 'Core Bundle Size',
    group: 'RUNTIME',
    detail: 'Gzipped runtime footprint per block import',
    kinetika: '< 12 KB',
    custom: '~28 KB',
    legacy: '184 KB',
  },
  {
    id: 'dt-clamping',
    feature: 'Clamped dt & Tab Pause',
    group: 'PHYSICS',
    detail: 'Guards against 50ms+ delta spikes when background tabs resume',
    kinetika: true,
    custom: false,
    legacy: false,
  },
  {
    id: 'webgl-fallback',
    feature: 'Canvas 2D Shader Fallback',
    group: 'RENDER',
    detail: 'Graceful context-loss handling when WebGL is unavailable',
    kinetika: true,
    custom: false,
    legacy: false,
  },
  {
    id: 'ts-strict',
    feature: 'TypeScript Strict Types',
    group: 'DX',
    detail: 'Complete exported Prop interfaces and zero implicit any',
    kinetika: true,
    custom: true,
    legacy: true,
  },
  {
    id: 'reduced-motion',
    feature: 'Reduced Motion Compliance',
    group: 'A11Y',
    detail: 'Live matchMedia listener snapping springs cleanly',
    kinetika: true,
    custom: false,
    legacy: true,
  },
  {
    id: 'ship-velocity',
    feature: 'Time to Production',
    group: 'DELIVERY',
    detail: 'Typical integration time for full marketing suite',
    kinetika: '< 1 hour',
    custom: '6-8 weeks',
    legacy: '1-2 days',
  },
  {
    id: 'dark-palette',
    feature: 'Operate-Mode Dark Tokens',
    group: 'THEME',
    detail: 'Calibrated #0A0B0E / #0F1117 surfaces with hairline borders',
    kinetika: true,
    custom: true,
    legacy: true,
  },
];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return `rgba(59, 130, 246, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const ComparisonTable: React.FC<ComparisonTableProps> = ({
  rows = DEFAULT_COMPARISON_ROWS,
  differencesOnly = false,
  highlightPrimary = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeRows = useMemo(
    () => (rows.length > 0 ? rows : DEFAULT_COMPARISON_ROWS),
    [rows],
  );

  const [onlyDiffs, setOnlyDiffs] = useState<boolean>(differencesOnly);

  useEffect(() => {
    setOnlyDiffs(differencesOnly);
  }, [differencesOnly]);

  const diffCount = useMemo(
    () =>
      safeRows.filter(
        (r) => !(r.kinetika === r.custom && r.custom === r.legacy),
      ).length,
    [safeRows],
  );

  const renderCellValue = (val: ComparisonCellValue, isPrimary: boolean) => {
    if (typeof val === 'boolean') {
      if (val) {
        return (
          <span
            className="inline-flex h-6 w-6 items-center justify-center rounded-full border"
            style={{
              borderColor: isPrimary ? hexToRgba(accentColor, 0.5) : 'rgba(34, 197, 94, 0.35)',
              backgroundColor: isPrimary
                ? hexToRgba(accentColor, 0.14)
                : 'rgba(34, 197, 94, 0.1)',
              color: isPrimary ? accentColor : '#22C55E',
            }}
            aria-label="Included"
          >
            <Check className="h-3.5 w-3.5" strokeWidth={2} />
          </span>
        );
      }
      return (
        <span
          className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#1E2230] bg-[#0A0B0E] text-[#636875]"
          aria-label="Not included"
        >
          <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
        </span>
      );
    }

    return (
      <span
        className="font-mono text-[11.5px] font-medium tabular-nums"
        style={{ color: isPrimary ? '#ECEEF2' : '#9499A6' }}
      >
        {val}
      </span>
    );
  };

  return (
    <section
      className={`@container w-full rounded-xl border border-[#1E2230] bg-[#0A0B0E] p-4 @[640px]:p-6 ${className}`}
    >
      {/* Header + Differences Only Toggle */}
      <div className="flex flex-col gap-3.5 border-b border-[#1E2230] pb-4 @[600px]:flex-row @[600px]:items-center @[600px]:justify-between">
        <div>
          <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-[#636875]">
            <Layers className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
            <span>Stack Benchmark</span>
          </div>
          <h2 className="mt-1 text-[18px] font-semibold tracking-tight text-[#ECEEF2]">
            Kinetika UI vs Custom Build vs Legacy Kit
          </h2>
        </div>

        <div className="flex items-center gap-3 self-start @[600px]:self-auto">
          <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
            {onlyDiffs ? diffCount : safeRows.length} / {safeRows.length} rows
          </span>

          <button
            type="button"
            role="switch"
            aria-checked={onlyDiffs}
            onClick={() => setOnlyDiffs((prev) => !prev)}
            className="flex items-center gap-2.5 rounded-lg border border-[#2A2F40] bg-[#161922] px-3 py-1.5 text-[12px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
          >
            <span>Differences Only</span>
            <span
              className="relative inline-flex h-4 w-8 items-center rounded-full border transition-colors duration-200"
              style={{
                backgroundColor: onlyDiffs ? accentColor : '#0F1117',
                borderColor: onlyDiffs ? accentColor : '#2A2F40',
              }}
            >
              <span
                className={`inline-block h-2.5 w-2.5 rounded-full bg-[#ECEEF2] transition-transform duration-200 ${
                  onlyDiffs ? 'translate-x-[17px]' : 'translate-x-[2px]'
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="mt-4 overflow-x-auto rounded-xl border border-[#1E2230] bg-[#0F1117]">
        <div className="min-w-[580px]">
          {/* Column Header Row */}
          <div className="grid grid-cols-[2.1fr_1fr_1fr_1fr] border-b border-[#1E2230] bg-[#131620] text-[12px] font-semibold">
            <div className="px-4 py-3 text-[#9499A6]">Capability</div>
            <div
              className="relative px-3 py-3 text-center"
              style={{
                backgroundColor: highlightPrimary ? hexToRgba(accentColor, 0.1) : 'transparent',
                color: highlightPrimary ? '#ECEEF2' : '#9499A6',
                boxShadow: highlightPrimary ? `inset 0 2px 0 ${accentColor}` : 'none',
              }}
            >
              <span className="block text-[12.5px]">Kinetika UI</span>
              {highlightPrimary && (
                <span
                  className="font-mono text-[9.5px] font-medium tracking-wider"
                  style={{ color: accentColor }}
                >
                  RECOMMENDED
                </span>
              )}
            </div>
            <div className="px-3 py-3 text-center text-[#9499A6]">
              <span className="block text-[12px]">Custom Build</span>
              <span className="font-mono text-[9.5px] font-normal text-[#636875]">IN-HOUSE</span>
            </div>
            <div className="px-3 py-3 text-center text-[#9499A6]">
              <span className="block text-[12px]">Legacy Kit</span>
              <span className="font-mono text-[9.5px] font-normal text-[#636875]">HEAVY LIB</span>
            </div>
          </div>

          {/* Animated Matrix Rows */}
          <div>
            {safeRows.map((row) => {
              const isIdentical = row.kinetika === row.custom && row.custom === row.legacy;
              const isHidden = onlyDiffs && isIdentical;

              return (
                <div
                  key={row.id}
                  aria-hidden={isHidden}
                  className="grid transition-[grid-template-rows,opacity] duration-200 ease-out"
                  style={{
                    gridTemplateRows: isHidden ? '0fr' : '1fr',
                    opacity: isHidden ? 0 : 1,
                  }}
                >
                  <div className="overflow-hidden">
                    <div className="grid grid-cols-[2.1fr_1fr_1fr_1fr] items-center border-b border-[#1E2230] last:border-b-0 hover:bg-[#161922]/45">
                      <div className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[9.5px] text-[#636875]">
                            {row.group}
                          </span>
                          <span className="text-[12.5px] font-medium text-[#ECEEF2]">
                            {row.feature}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#9499A6]">{row.detail}</div>
                      </div>

                      <div
                        className="flex h-full items-center justify-center px-3 py-3"
                        style={{
                          backgroundColor: highlightPrimary
                            ? hexToRgba(accentColor, 0.06)
                            : 'transparent',
                          borderLeft: highlightPrimary
                            ? `1px solid ${hexToRgba(accentColor, 0.25)}`
                            : '1px solid #1E2230',
                          borderRight: highlightPrimary
                            ? `1px solid ${hexToRgba(accentColor, 0.25)}`
                            : '1px solid #1E2230',
                        }}
                      >
                        {renderCellValue(row.kinetika, highlightPrimary)}
                      </div>

                      <div className="flex items-center justify-center px-3 py-3">
                        {renderCellValue(row.custom, false)}
                      </div>

                      <div className="flex items-center justify-center border-l border-[#1E2230] px-3 py-3">
                        {renderCellValue(row.legacy, false)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
