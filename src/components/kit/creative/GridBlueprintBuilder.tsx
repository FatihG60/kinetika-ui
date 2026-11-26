import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, LayoutGrid, Plus, RotateCcw, Ruler } from 'lucide-react';

export type GridPresetId = 'bento-studio' | 'editorial' | 'dashboard' | 'gallery';

export interface GridTileSpec {
  id: string;
  label: string;
  role: string;
  colSpan: number;
  rowSpan: number;
}

export interface GridBlueprintBuilderProps {
  /** Built-in Bento / CSS Grid layout preset */
  preset?: GridPresetId;
  /** Number of equal-width grid columns (2 to 6) */
  columns?: number;
  /** Grid track gap spacing in pixels */
  gapPx?: number;
  /** Corner border-radius applied to each grid tile in pixels */
  radiusPx?: number;
  /** Displays live wireframe pixel dimensions and span badges on tiles */
  showDimensions?: boolean;
  /** Primary accent color for active tile selection and blueprint guides */
  accentColor?: string;
  /** Incrementing key that restores the active layout preset */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

const PRESET_TILES: Record<GridPresetId, GridTileSpec[]> = {
  'bento-studio': [
    { id: 't1', label: 'Hero Stage', role: 'PRIMARY', colSpan: 2, rowSpan: 2 },
    { id: 't2', label: 'Inspector', role: 'RAIL', colSpan: 1, rowSpan: 2 },
    { id: 't3', label: 'Telemetry', role: 'KPI', colSpan: 1, rowSpan: 1 },
    { id: 't4', label: 'Status', role: 'META', colSpan: 1, rowSpan: 1 },
    { id: 't5', label: 'Timeline', role: 'STREAM', colSpan: 3, rowSpan: 1 },
    { id: 't6', label: 'Export', role: 'ACTION', colSpan: 1, rowSpan: 1 },
  ],
  editorial: [
    { id: 't1', label: 'Lead Feature', role: 'HERO', colSpan: 3, rowSpan: 2 },
    { id: 't2', label: 'Index Rail', role: 'NAV', colSpan: 1, rowSpan: 2 },
    { id: 't3', label: 'Pull Quote', role: 'NOTE', colSpan: 2, rowSpan: 1 },
    { id: 't4', label: 'Author Bio', role: 'META', colSpan: 2, rowSpan: 1 },
    { id: 't5', label: 'Archive', role: 'LIST', colSpan: 4, rowSpan: 1 },
  ],
  dashboard: [
    { id: 't1', label: 'Throughput', role: 'KPI-01', colSpan: 1, rowSpan: 1 },
    { id: 't2', label: 'Latency p99', role: 'KPI-02', colSpan: 1, rowSpan: 1 },
    { id: 't3', label: 'Error Budget', role: 'KPI-03', colSpan: 1, rowSpan: 1 },
    { id: 't4', label: 'Active Nodes', role: 'KPI-04', colSpan: 1, rowSpan: 1 },
    { id: 't5', label: 'Cluster Graph', role: 'CHART', colSpan: 3, rowSpan: 2 },
    { id: 't6', label: 'Event Log', role: 'FEED', colSpan: 1, rowSpan: 2 },
  ],
  gallery: [
    { id: 't1', label: 'Canvas 01', role: 'FRAME', colSpan: 2, rowSpan: 2 },
    { id: 't2', label: 'Canvas 02', role: 'PORTRAIT', colSpan: 1, rowSpan: 2 },
    { id: 't3', label: 'Canvas 03', role: 'SQUARE', colSpan: 1, rowSpan: 1 },
    { id: 't4', label: 'Canvas 04', role: 'WIDE', colSpan: 2, rowSpan: 1 },
    { id: 't5', label: 'Canvas 05', role: 'TILE', colSpan: 1, rowSpan: 1 },
    { id: 't6', label: 'Canvas 06', role: 'TILE', colSpan: 2, rowSpan: 1 },
  ],
};

const PRESET_ORDER: Array<{ id: GridPresetId; label: string }> = [
  { id: 'bento-studio', label: 'Bento' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'gallery', label: 'Gallery' },
];

const SPAN_CYCLE: Array<[number, number]> = [
  [1, 1],
  [2, 1],
  [2, 2],
  [1, 2],
  [3, 1],
];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clonePresetTiles(id: GridPresetId, cols: number): GridTileSpec[] {
  const source = PRESET_TILES[id] ?? PRESET_TILES['bento-studio'];
  return source.map((t) => ({
    ...t,
    colSpan: clamp(t.colSpan, 1, cols),
    rowSpan: clamp(t.rowSpan, 1, 3),
  }));
}

export const GridBlueprintBuilder: React.FC<GridBlueprintBuilderProps> = ({
  preset = 'bento-studio',
  columns = 4,
  gapPx = 10,
  radiusPx = 10,
  showDimensions = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safePreset: GridPresetId = PRESET_TILES[preset] ? preset : 'bento-studio';
  const safeCols = clamp(Math.round(finiteOr(columns, 4)), 2, 6);
  const safeGap = clamp(Math.round(finiteOr(gapPx, 10)), 4, 24);
  const safeRadius = clamp(Math.round(finiteOr(radiusPx, 10)), 0, 20);

  const [activePreset, setActivePreset] = useState<GridPresetId>(safePreset);
  const [localCols, setLocalCols] = useState<number>(safeCols);
  const [localGap, setLocalGap] = useState<number>(safeGap);
  const [localRadius, setLocalRadius] = useState<number>(safeRadius);
  const [dimsVisible, setDimsVisible] = useState<boolean>(showDimensions);
  const [tiles, setTiles] = useState<GridTileSpec[]>(() =>
    clonePresetTiles(safePreset, safeCols),
  );
  const [selectedId, setSelectedId] = useState<string>('t1');
  const [tileSizes, setTileSizes] = useState<Record<string, { w: number; h: number }>>({});
  const [gridWidth, setGridWidth] = useState<number>(0);
  const [copiedCss, setCopiedCss] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const gridRef = useRef<HTMLDivElement | null>(null);
  const tileElsRef = useRef<Record<string, HTMLButtonElement | null>>({});
  const colsRef = useRef<number>(safeCols);
  const copyTimerRef = useRef<number | null>(null);

  colsRef.current = safeCols;

  useEffect(() => {
    setActivePreset(safePreset);
    setTiles(clonePresetTiles(safePreset, colsRef.current));
    setSelectedId('t1');
  }, [safePreset, replayKey]);

  useEffect(() => {
    setLocalCols(safeCols);
    setTiles((prev) =>
      prev.map((t) => ({ ...t, colSpan: clamp(t.colSpan, 1, safeCols) })),
    );
  }, [safeCols]);

  useEffect(() => {
    setLocalGap(safeGap);
  }, [safeGap]);

  useEffect(() => {
    setLocalRadius(safeRadius);
  }, [safeRadius]);

  useEffect(() => {
    setDimsVisible(showDimensions);
  }, [showDimensions]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (!mq) return undefined;
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Measure live wireframe pixel dimensions using ResizeObserver
  useEffect(() => {
    const gridEl = gridRef.current;
    if (!gridEl) return undefined;

    const measure = () => {
      const gRect = gridEl.getBoundingClientRect();
      setGridWidth(Math.round(gRect.width));
      const next: Record<string, { w: number; h: number }> = {};
      for (const tile of tiles) {
        const el = tileElsRef.current[tile.id];
        if (el) {
          const r = el.getBoundingClientRect();
          next[tile.id] = { w: Math.round(r.width), h: Math.round(r.height) };
        }
      }
      setTileSizes(next);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(gridEl);
    for (const tile of tiles) {
      const el = tileElsRef.current[tile.id];
      if (el) ro.observe(el);
    }

    return () => ro.disconnect();
  }, [tiles, localCols, localGap, localRadius]);

  const handleTileClick = (tileId: string) => {
    setSelectedId(tileId);
    setTiles((prev) =>
      prev.map((t) => {
        if (t.id !== tileId) return t;
        const idx = SPAN_CYCLE.findIndex(
          ([c, r]) => clamp(c, 1, localCols) === t.colSpan && r === t.rowSpan,
        );
        const nextPair = SPAN_CYCLE[(idx + 1) % SPAN_CYCLE.length];
        return {
          ...t,
          colSpan: clamp(nextPair[0], 1, localCols),
          rowSpan: clamp(nextPair[1], 1, 3),
        };
      }),
    );
  };

  const adjustSelectedSpan = (axis: 'col' | 'row') => {
    setTiles((prev) =>
      prev.map((t) => {
        if (t.id !== selectedId) return t;
        if (axis === 'col') {
          const nextCol = t.colSpan >= localCols ? 1 : t.colSpan + 1;
          return { ...t, colSpan: nextCol };
        }
        const nextRow = t.rowSpan >= 3 ? 1 : t.rowSpan + 1;
        return { ...t, rowSpan: nextRow };
      }),
    );
  };

  const handleSelectPreset = (id: GridPresetId) => {
    setActivePreset(id);
    setTiles(clonePresetTiles(id, localCols));
    setSelectedId('t1');
  };

  const handleAddTile = () => {
    if (tiles.length >= 8) return;
    const nextIdx = tiles.length + 1;
    const newId = `t${nextIdx}`;
    setTiles((prev) => [
      ...prev,
      {
        id: newId,
        label: `Module 0${nextIdx}`,
        role: 'BLOCK',
        colSpan: 1,
        rowSpan: 1,
      },
    ]);
    setSelectedId(newId);
  };

  const selectedTile = tiles.find((t) => t.id === selectedId) ?? tiles[0];

  const cssSnippet = useMemo(() => {
    const lines = [
      '.bento-grid {',
      '  display: grid;',
      `  grid-template-columns: repeat(${localCols}, minmax(0, 1fr));`,
      '  grid-auto-flow: dense;',
      `  gap: ${localGap}px;`,
      '}',
      `.bento-tile { border-radius: ${localRadius}px; }`,
      ...tiles.map(
        (t, idx) =>
          `.tile-${idx + 1} { grid-column: span ${t.colSpan}; grid-row: span ${t.rowSpan}; }`,
      ),
    ];
    return lines.join('\n');
  }, [localCols, localGap, localRadius, tiles]);

  const handleCopyCss = async () => {
    try {
      await navigator.clipboard.writeText(cssSnippet);
      setCopiedCss(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedCss(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header & Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <LayoutGrid className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.7} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Grid Blueprint Builder
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {PRESET_ORDER.map((p) => {
            const active = activePreset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPreset(p.id)}
                className={`rounded border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer ${
                  active
                    ? 'text-[#ECEEF2]'
                    : 'border-[#1E2230] bg-[#161922] text-[#9499A6] hover:border-[#2A2F40] hover:text-[#ECEEF2]'
                }`}
                style={
                  active
                    ? { borderColor: accentColor, backgroundColor: `${accentColor}22` }
                    : undefined
                }
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Controls Strip */}
      <div className="grid grid-cols-1 gap-3 border-b border-[#1E2230] bg-[#0C0E14] px-4 py-2.5 sm:grid-cols-3">
        <div className="space-y-1">
          <div className="flex items-center justify-between font-mono text-[10.5px]">
            <span className="text-[#9499A6]">Columns</span>
            <span className="tabular-nums text-[#ECEEF2]">{localCols} cols</span>
          </div>
          <input
            type="range"
            aria-label="Grid columns"
            min={2}
            max={6}
            step={1}
            value={localCols}
            onChange={(e) => {
              const nextCols = Number(e.target.value);
              setLocalCols(nextCols);
              setTiles((prev) =>
                prev.map((t) => ({ ...t, colSpan: clamp(t.colSpan, 1, nextCols) })),
              );
            }}
            className="studio-range w-full"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between font-mono text-[10.5px]">
            <span className="text-[#9499A6]">Track Gap</span>
            <span className="tabular-nums text-[#ECEEF2]">{localGap} px</span>
          </div>
          <input
            type="range"
            aria-label="Grid gap"
            min={4}
            max={24}
            step={2}
            value={localGap}
            onChange={(e) => setLocalGap(Number(e.target.value))}
            className="studio-range w-full"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between font-mono text-[10.5px]">
            <span className="text-[#9499A6]">Tile Radius</span>
            <span className="tabular-nums text-[#ECEEF2]">{localRadius} px</span>
          </div>
          <input
            type="range"
            aria-label="Corner radius"
            min={0}
            max={20}
            step={2}
            value={localRadius}
            onChange={(e) => setLocalRadius(Number(e.target.value))}
            className="studio-range w-full"
          />
        </div>
      </div>

      {/* Interactive Blueprint Canvas */}
      <div className="bg-[#0A0B0E] p-4">
        {/* Column Track Ruler */}
        {dimsVisible && (
          <div
            className="mb-2 grid font-mono text-[9.5px] tabular-nums text-[#636875]"
            style={{
              gridTemplateColumns: `repeat(${localCols}, minmax(0, 1fr))`,
              gap: `${localGap}px`,
            }}
          >
            {Array.from({ length: localCols }, (_, idx) => (
              <div
                key={`ruler-${idx}`}
                className="flex items-center justify-between border-b border-dashed border-[#1E2230] px-1.5 pb-1"
              >
                <span>C{idx + 1}</span>
                <span>1fr</span>
              </div>
            ))}
          </div>
        )}

        {/* Live Dense CSS Grid */}
        <div
          ref={gridRef}
          className="grid auto-rows-[68px]"
          style={{
            gridTemplateColumns: `repeat(${localCols}, minmax(0, 1fr))`,
            gridAutoFlow: 'dense',
            gap: `${localGap}px`,
          }}
        >
          {tiles.map((tile) => {
            const isSelected = tile.id === selectedId;
            const dims = tileSizes[tile.id];
            return (
              <button
                key={tile.id}
                ref={(el) => {
                  tileElsRef.current[tile.id] = el;
                }}
                type="button"
                onClick={() => handleTileClick(tile.id)}
                className={`group relative flex min-w-0 flex-col justify-between overflow-hidden border p-2.5 text-left cursor-pointer ${
                  reducedMotion
                    ? ''
                    : 'transition-[border-color,background-color,box-shadow] duration-200'
                }`}
                style={{
                  gridColumn: `span ${clamp(tile.colSpan, 1, localCols)}`,
                  gridRow: `span ${clamp(tile.rowSpan, 1, 3)}`,
                  borderRadius: `${localRadius}px`,
                  borderColor: isSelected ? accentColor : '#1E2230',
                  backgroundColor: isSelected ? `${accentColor}16` : '#12151E',
                  boxShadow: isSelected ? `0 0 0 1px ${accentColor}44` : undefined,
                }}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="truncate font-mono text-[10px] font-medium text-[#ECEEF2]">
                    {tile.label}
                  </span>
                  <span
                    className="shrink-0 rounded px-1 py-0.5 font-mono text-[9px] tabular-nums"
                    style={{
                      backgroundColor: isSelected ? `${accentColor}30` : '#1A1E2B',
                      color: isSelected ? '#ECEEF2' : '#9499A6',
                    }}
                  >
                    {tile.colSpan}C x {tile.rowSpan}R
                  </span>
                </div>

                {dimsVisible && (
                  <div className="flex w-full items-center justify-between gap-1 font-mono text-[9px] tabular-nums text-[#636875]">
                    <span className="truncate">{tile.role}</span>
                    {dims && (
                      <span className="shrink-0 text-[#9499A6]">
                        {dims.w}x{dims.h}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Tile Fine-Tuning Bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1E2230] bg-[#0B0D13] px-3 py-2">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
            <span className="text-[#636875]">
              SELECTED: <strong className="text-[#ECEEF2]">{selectedTile?.label}</strong>
            </span>
            <button
              type="button"
              onClick={() => adjustSelectedSpan('col')}
              className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 text-[#ECEEF2] hover:border-[#363C50] cursor-pointer"
            >
              Col +1 ({selectedTile?.colSpan})
            </button>
            <button
              type="button"
              onClick={() => adjustSelectedSpan('row')}
              className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 text-[#ECEEF2] hover:border-[#363C50] cursor-pointer"
            >
              Row +1 ({selectedTile?.rowSpan})
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDimsVisible((d) => !d)}
              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] cursor-pointer ${
                dimsVisible
                  ? 'text-[#ECEEF2]'
                  : 'border-[#2A2F40] bg-[#161922] text-[#9499A6]'
              }`}
              style={
                dimsVisible
                  ? { borderColor: accentColor, backgroundColor: `${accentColor}22` }
                  : undefined
              }
            >
              <Ruler className="h-3 w-3" strokeWidth={1.6} />
              <span>Dims</span>
            </button>

            <button
              type="button"
              onClick={handleAddTile}
              disabled={tiles.length >= 8}
              className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] text-[#ECEEF2] hover:border-[#363C50] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <Plus className="h-3 w-3" strokeWidth={1.6} />
              <span>Tile</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectPreset(activePreset)}
              className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Generated CSS Grid Code Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <code className="min-w-0 flex-1 truncate font-mono text-[10.5px] text-[#9499A6]">
          grid-template-columns: repeat(<span style={{ color: accentColor }}>{localCols}</span>,
          1fr); gap: <span className="text-[#ECEEF2]">{localGap}px</span>;{' '}
          <span className="text-[#636875]">({gridWidth}px stage)</span>
        </code>

        <button
          type="button"
          onClick={handleCopyCss}
          className="inline-flex shrink-0 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
        >
          {copiedCss ? (
            <>
              <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.8} />
              <span>Copied CSS</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
              <span>Copy Grid CSS</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
