import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eraser,
  FlipHorizontal,
  FlipVertical,
  Grid3x3,
  PaintBucket,
  Pencil,
  RotateCcw,
  Trash2,
  Undo2,
} from 'lucide-react';

export type SpritePresetId = 'rocket' | 'chip' | 'heart' | 'blank';
export type SpriteToolId = 'pencil' | 'eraser' | 'bucket';

export interface PixelSpriteEditorProps {
  /** Initial 16x16 pixel-art sprite template */
  preset?: SpritePresetId;
  /** Displays crisp grid lines across the 16x16 editor canvas */
  showGrid?: boolean;
  /** Mirrors drawing and flood-fill strokes horizontally across X axis */
  symmetryX?: boolean;
  /** Mirrors drawing and flood-fill strokes vertically across Y axis */
  symmetryY?: boolean;
  /** Primary accent color included as default active ink swatch */
  accentColor?: string;
  /** Incrementing key that restores the active preset canvas */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

const GRID_SIZE = 16;
const CELL_COUNT = GRID_SIZE * GRID_SIZE;
const MAX_UNDO = 40;

const STUDIO_SWATCHES = [
  '#3B82F6',
  '#60A5FA',
  '#ECEEF2',
  '#22C55E',
  '#F59E0B',
  '#EF4444',
  '#A855F7',
  '#636875',
];

const PRESET_MAPS: Record<SpritePresetId, string[]> = {
  rocket: [
    '.......WW.......',
    '......WBBW......',
    '......WBBW......',
    '.....WBBBBW.....',
    '.....WBCCBW.....',
    '....WBBBBBBW....',
    '....WBBCCBBW....',
    '....WBBBBBBW....',
    '...WWBBBBBBWW...',
    '..WRWBBBBBBWRW..',
    '..WRRBBBBBBBRW..',
    '..WR.BBBBBB.RW..',
    '.....WAAAAW.....',
    '......AAAA......',
    '......A..A......',
    '.......AA.......',
  ],
  chip: [
    '................',
    '...G..G..G..G...',
    '...G..G..G..G...',
    '..WWWWWWWWWWWW..',
    '.GWBBBBBBBBBBWG.',
    '..WBBCCCCCCBBW..',
    '.GWBCWWWWWWCBWG.',
    '..WBCWBBBBWCBW..',
    '..WBCWBBBBWCBW..',
    '.GWBCWWWWWWCBWG.',
    '..WBBCCCCCCBBW..',
    '.GWBBBBBBBBBBWG.',
    '..WWWWWWWWWWWW..',
    '...G..G..G..G...',
    '...G..G..G..G...',
    '................',
  ],
  heart: [
    '................',
    '................',
    '...RRR....RRR...',
    '..RRRRR..RRRRR..',
    '.RRWWWRRRRRRRRR.',
    '.RRWWRRRRRRRRRR.',
    '.RRRRRRRRRRRRRR.',
    '.RRRRRRRRRRRRRR.',
    '..RRRRRRRRRRRR..',
    '...RRRRRRRRRR...',
    '....RRRRRRRR....',
    '.....RRRRRR.....',
    '......RRRR......',
    '.......RR.......',
    '................',
    '................',
  ],
  blank: Array.from({ length: GRID_SIZE }, () => '.'.repeat(GRID_SIZE)),
};

function decodePreset(presetId: SpritePresetId, accent: string): (string | null)[] {
  const rows = PRESET_MAPS[presetId] ?? PRESET_MAPS.blank;
  const map: Record<string, string> = {
    B: accent,
    C: '#60A5FA',
    W: '#ECEEF2',
    G: '#22C55E',
    A: '#F59E0B',
    R: '#EF4444',
  };
  const cells: (string | null)[] = new Array(CELL_COUNT).fill(null);
  for (let y = 0; y < GRID_SIZE; y += 1) {
    const row = rows[y] ?? '';
    for (let x = 0; x < GRID_SIZE; x += 1) {
      const ch = row[x] ?? '.';
      cells[y * GRID_SIZE + x] = map[ch] ?? null;
    }
  }
  return cells;
}

function mirrorCoords(x: number, y: number, symX: boolean, symY: boolean): Array<[number, number]> {
  const pts: Array<[number, number]> = [[x, y]];
  if (symX) pts.push([GRID_SIZE - 1 - x, y]);
  if (symY) pts.push([x, GRID_SIZE - 1 - y]);
  if (symX && symY) pts.push([GRID_SIZE - 1 - x, GRID_SIZE - 1 - y]);

  const seen = new Set<number>();
  const unique: Array<[number, number]> = [];
  for (const [px, py] of pts) {
    if (px < 0 || px >= GRID_SIZE || py < 0 || py >= GRID_SIZE) continue;
    const idx = py * GRID_SIZE + px;
    if (!seen.has(idx)) {
      seen.add(idx);
      unique.push([px, py]);
    }
  }
  return unique;
}

function bresenhamLine(x0: number, y0: number, x1: number, y1: number): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  let cx = x0;
  let cy = y0;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  for (let step = 0; step < 64; step += 1) {
    pts.push([cx, cy]);
    if (cx === x1 && cy === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      cx += sx;
    }
    if (e2 < dx) {
      err += dx;
      cy += sy;
    }
  }
  return pts;
}

function floodFillCells(
  source: (string | null)[],
  startX: number,
  startY: number,
  fillColor: string | null,
): (string | null)[] {
  const startIdx = startY * GRID_SIZE + startX;
  const targetColor = source[startIdx];
  if (targetColor === fillColor) return source;

  const next = [...source];
  const queue: number[] = [startIdx];
  const visited = new Uint8Array(CELL_COUNT);
  visited[startIdx] = 1;

  while (queue.length > 0) {
    const idx = queue.shift() as number;
    next[idx] = fillColor;
    const cx = idx % GRID_SIZE;
    const cy = Math.floor(idx / GRID_SIZE);

    const neighbors: Array<[number, number]> = [
      [cx - 1, cy],
      [cx + 1, cy],
      [cx, cy - 1],
      [cx, cy + 1],
    ];

    for (const [nx, ny] of neighbors) {
      if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) continue;
      const nIdx = ny * GRID_SIZE + nx;
      if (!visited[nIdx] && next[nIdx] === targetColor) {
        visited[nIdx] = 1;
        queue.push(nIdx);
      }
    }
  }
  return next;
}

export const PixelSpriteEditor: React.FC<PixelSpriteEditorProps> = ({
  preset = 'rocket',
  showGrid = true,
  symmetryX = false,
  symmetryY = false,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safePreset: SpritePresetId = PRESET_MAPS[preset] ? preset : 'rocket';

  const [activePreset, setActivePreset] = useState<SpritePresetId>(safePreset);
  const [pixels, setPixels] = useState<(string | null)[]>(() =>
    decodePreset(safePreset, accentColor),
  );
  const [undoStack, setUndoStack] = useState<(string | null)[][]>([]);
  const [tool, setTool] = useState<SpriteToolId>('pencil');
  const [activeColor, setActiveColor] = useState<string>(accentColor);
  const [gridVisible, setGridVisible] = useState<boolean>(showGrid);
  const [symX, setSymX] = useState<boolean>(symmetryX);
  const [symY, setSymY] = useState<boolean>(symmetryY);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);
  const [copiedSvg, setCopiedSvg] = useState<boolean>(false);

  const editorWrapRef = useRef<HTMLDivElement | null>(null);
  const editorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const preview1xRef = useRef<HTMLCanvasElement | null>(null);
  const preview4xRef = useRef<HTMLCanvasElement | null>(null);
  const pixelsRef = useRef<(string | null)[]>(pixels);
  const accentColorRef = useRef<string>(accentColor);
  const drawingRef = useRef<boolean>(false);
  const lastCellRef = useRef<[number, number] | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  pixelsRef.current = pixels;
  accentColorRef.current = accentColor;

  useEffect(() => {
    setActivePreset(safePreset);
    setPixels(decodePreset(safePreset, accentColorRef.current));
    setUndoStack([]);
  }, [safePreset, replayKey]);

  useEffect(() => {
    setGridVisible(showGrid);
  }, [showGrid]);

  useEffect(() => {
    setSymX(symmetryX);
  }, [symmetryX]);

  useEffect(() => {
    setSymY(symmetryY);
  }, [symmetryY]);

  useEffect(() => {
    setActiveColor(accentColor);
  }, [accentColor]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const swatches = useMemo(() => {
    const upperAccent = accentColor.toUpperCase();
    const rest = STUDIO_SWATCHES.filter((c) => c.toUpperCase() !== upperAccent);
    return [accentColor, ...rest.slice(0, 7)];
  }, [accentColor]);

  // Draw crisp 1x and 4x preview canvases
  useEffect(() => {
    const renderMini = (canvas: HTMLCanvasElement | null, scale: number) => {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = GRID_SIZE * scale;
      canvas.height = GRID_SIZE * scale;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let y = 0; y < GRID_SIZE; y += 1) {
        for (let x = 0; x < GRID_SIZE; x += 1) {
          const color = pixels[y * GRID_SIZE + x];
          if (color) {
            ctx.fillStyle = color;
            ctx.fillRect(x * scale, y * scale, scale, scale);
          }
        }
      }
    };

    renderMini(preview1xRef.current, 1);
    renderMini(preview4xRef.current, 4);
  }, [pixels]);

  // Draw main interactive 16x16 editor canvas with ResizeObserver & DPR cap
  useEffect(() => {
    const wrap = editorWrapRef.current;
    const canvas = editorCanvasRef.current;
    if (!wrap || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    const paint = () => {
      const rect = wrap.getBoundingClientRect();
      const size = Math.max(160, Math.floor(Math.min(rect.width || 288, rect.height || 288)));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(size * dpr);
      canvas.height = Math.floor(size * dpr);
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cellPx = size / GRID_SIZE;

      // Subtle checkerboard background
      for (let y = 0; y < GRID_SIZE; y += 1) {
        for (let x = 0; x < GRID_SIZE; x += 1) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#0B0D13' : '#10131C';
          ctx.fillRect(x * cellPx, y * cellPx, Math.ceil(cellPx), Math.ceil(cellPx));
        }
      }

      // Filled pixel cells
      for (let y = 0; y < GRID_SIZE; y += 1) {
        for (let x = 0; x < GRID_SIZE; x += 1) {
          const color = pixels[y * GRID_SIZE + x];
          if (color) {
            ctx.fillStyle = color;
            ctx.fillRect(x * cellPx, y * cellPx, Math.ceil(cellPx), Math.ceil(cellPx));
          }
        }
      }

      // Hover & symmetry ghost preview
      if (hoverCell) {
        const mirrors = mirrorCoords(hoverCell[0], hoverCell[1], symX, symY);
        for (const [mx, my] of mirrors) {
          ctx.strokeStyle = tool === 'eraser' ? '#EF4444' : '#ECEEF2';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(mx * cellPx + 1, my * cellPx + 1, cellPx - 2, cellPx - 2);
        }
      }

      // Grid lines
      if (gridVisible) {
        ctx.strokeStyle = 'rgba(42, 47, 64, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 1; i < GRID_SIZE; i += 1) {
          const pos = Math.round(i * cellPx) + 0.5;
          ctx.moveTo(pos, 0);
          ctx.lineTo(pos, size);
          ctx.moveTo(0, pos);
          ctx.lineTo(size, pos);
        }
        ctx.stroke();
      }

      // Symmetry axis guide lines
      if (symX) {
        const midX = Math.round(size * 0.5) + 0.5;
        ctx.save();
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(midX, 0);
        ctx.lineTo(midX, size);
        ctx.stroke();
        ctx.restore();
      }
      if (symY) {
        const midY = Math.round(size * 0.5) + 0.5;
        ctx.save();
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(0, midY);
        ctx.lineTo(size, midY);
        ctx.stroke();
        ctx.restore();
      }
    };

    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [pixels, gridVisible, symX, symY, hoverCell, tool, accentColor]);

  const getCellFromPointer = (clientX: number, clientY: number): [number, number] | null => {
    const canvas = editorCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const gx = Math.floor(((clientX - rect.left) / rect.width) * GRID_SIZE);
    const gy = Math.floor(((clientY - rect.top) / rect.height) * GRID_SIZE);
    if (gx < 0 || gx >= GRID_SIZE || gy < 0 || gy >= GRID_SIZE) return null;
    return [gx, gy];
  };

  const commitUndoSnapshot = (snapshot: (string | null)[]) => {
    setUndoStack((prev) => [...prev.slice(-(MAX_UNDO - 1)), snapshot]);
  };

  const paintLine = (from: [number, number], to: [number, number], ink: string | null) => {
    const linePts = bresenhamLine(from[0], from[1], to[0], to[1]);
    setPixels((prev) => {
      let changed = false;
      const next = [...prev];
      for (const [lx, ly] of linePts) {
        const targets = mirrorCoords(lx, ly, symX, symY);
        for (const [tx, ty] of targets) {
          const idx = ty * GRID_SIZE + tx;
          if (next[idx] !== ink) {
            next[idx] = ink;
            changed = true;
          }
        }
      }
      return changed ? next : prev;
    });
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cell = getCellFromPointer(e.clientX, e.clientY);
    if (!cell) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setHoverCell(cell);

    if (tool === 'bucket') {
      const current = pixelsRef.current;
      const mirrors = mirrorCoords(cell[0], cell[1], symX, symY);
      let next = current;
      for (const [mx, my] of mirrors) {
        next = floodFillCells(next, mx, my, activeColor);
      }
      if (next !== current) {
        commitUndoSnapshot(current);
        setPixels(next);
      }
      return;
    }

    commitUndoSnapshot(pixelsRef.current);
    drawingRef.current = true;
    lastCellRef.current = cell;
    const ink = tool === 'eraser' ? null : activeColor;
    paintLine(cell, cell, ink);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cell = getCellFromPointer(e.clientX, e.clientY);
    setHoverCell(cell);
    if (!drawingRef.current || !cell) return;
    const prevCell = lastCellRef.current ?? cell;
    const ink = tool === 'eraser' ? null : activeColor;
    paintLine(prevCell, cell, ink);
    lastCellRef.current = cell;
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    drawingRef.current = false;
    lastCellRef.current = null;
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setPixels(previous);
  };

  const handleClear = () => {
    const hasPixels = pixels.some((p) => p !== null);
    if (!hasPixels) return;
    commitUndoSnapshot(pixels);
    setPixels(new Array(CELL_COUNT).fill(null));
  };

  const handleLoadPreset = (id: SpritePresetId) => {
    commitUndoSnapshot(pixels);
    setActivePreset(id);
    setPixels(decodePreset(id, accentColor));
  };

  // Run-length-encoded SVG <path> generation grouped by color
  const { svgPaths, combinedPathPreview, filledCount, svgMarkup } = useMemo(() => {
    const byColor = new Map<string, string[]>();
    let count = 0;

    for (let y = 0; y < GRID_SIZE; y += 1) {
      let x = 0;
      while (x < GRID_SIZE) {
        const c = pixels[y * GRID_SIZE + x];
        if (!c) {
          x += 1;
          continue;
        }
        let run = 1;
        while (x + run < GRID_SIZE && pixels[y * GRID_SIZE + x + run] === c) {
          run += 1;
        }
        count += run;
        const bucket = byColor.get(c) ?? [];
        bucket.push(`M${x} ${y}h${run}v1h-${run}z`);
        byColor.set(c, bucket);
        x += run;
      }
    }

    const entries = Array.from(byColor.entries()).map(([color, cmds]) => ({
      color,
      d: cmds.join(''),
    }));

    const markup =
      `<svg viewBox="0 0 ${GRID_SIZE} ${GRID_SIZE}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">\n` +
      entries.map((e) => `  <path fill="${e.color}" d="${e.d}" />`).join('\n') +
      `\n</svg>`;

    const firstD = entries[0]?.d ?? 'M0 0';
    return {
      svgPaths: entries,
      combinedPathPreview: firstD,
      filledCount: count,
      svgMarkup: markup,
    };
  }, [pixels]);

  const handleCopySvg = async () => {
    try {
      await navigator.clipboard.writeText(svgMarkup);
      setCopiedSvg(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedSvg(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Grid3x3 className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.7} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Pixel Sprite Editor · 16x16
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {(['rocket', 'chip', 'heart', 'blank'] as SpritePresetId[]).map((id) => {
            const active = activePreset === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleLoadPreset(id)}
                className={`rounded border px-2 py-0.5 font-mono text-[10px] capitalize transition-colors cursor-pointer ${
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
                {id}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Workspace */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_230px]">
        {/* Interactive 16x16 Pixel Canvas */}
        <div className="flex flex-col items-center justify-center border-b border-[#1E2230] bg-[#0A0B0E] p-4 md:border-r md:border-b-0">
          <div
            ref={editorWrapRef}
            className="flex aspect-square w-full max-w-[288px] items-center justify-center overflow-hidden rounded-lg border border-[#2A2F40] bg-[#0B0D13] shadow-inner"
          >
            <canvas
              ref={editorCanvasRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerUp}
              onPointerLeave={() => setHoverCell(null)}
              className="block cursor-crosshair touch-none"
              aria-label="16 by 16 pixel sprite editor grid"
            />
          </div>

          <div className="mt-2.5 flex w-full max-w-[288px] items-center justify-between font-mono text-[10px] tabular-nums text-[#636875]">
            <span>
              {hoverCell ? `XY (${hoverCell[0]}, ${hoverCell[1]})` : 'XY (-, -)'}
            </span>
            <span>{filledCount} / 256 px</span>
          </div>
        </div>

        {/* Right Side Tools, Palette & 1x/4x Previews */}
        <div className="flex flex-col justify-between gap-3.5 bg-[#0F1117] p-4">
          <div className="space-y-3">
            {/* Drawing Tools */}
            <div className="space-y-1.5">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#636875]">
                Tools
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setTool('pencil')}
                  className={`flex items-center justify-center gap-1 rounded border px-2 py-1.5 font-mono text-[10.5px] transition-colors cursor-pointer ${
                    tool === 'pencil'
                      ? 'text-[#ECEEF2]'
                      : 'border-[#1E2230] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                  }`}
                  style={
                    tool === 'pencil'
                      ? { borderColor: accentColor, backgroundColor: `${accentColor}22` }
                      : undefined
                  }
                >
                  <Pencil className="h-3 w-3" strokeWidth={1.7} />
                  <span>Draw</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTool('eraser')}
                  className={`flex items-center justify-center gap-1 rounded border px-2 py-1.5 font-mono text-[10.5px] transition-colors cursor-pointer ${
                    tool === 'eraser'
                      ? 'text-[#ECEEF2]'
                      : 'border-[#1E2230] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                  }`}
                  style={
                    tool === 'eraser'
                      ? { borderColor: accentColor, backgroundColor: `${accentColor}22` }
                      : undefined
                  }
                >
                  <Eraser className="h-3 w-3" strokeWidth={1.7} />
                  <span>Erase</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTool('bucket')}
                  className={`flex items-center justify-center gap-1 rounded border px-2 py-1.5 font-mono text-[10.5px] transition-colors cursor-pointer ${
                    tool === 'bucket'
                      ? 'text-[#ECEEF2]'
                      : 'border-[#1E2230] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                  }`}
                  style={
                    tool === 'bucket'
                      ? { borderColor: accentColor, backgroundColor: `${accentColor}22` }
                      : undefined
                  }
                >
                  <PaintBucket className="h-3 w-3" strokeWidth={1.7} />
                  <span>Fill</span>
                </button>
              </div>
            </div>

            {/* Symmetry & Grid Actions */}
            <div className="space-y-1.5">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#636875]">
                Symmetry &amp; Canvas
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setSymX((v) => !v)}
                  className={`flex items-center justify-center gap-1 rounded border px-1.5 py-1 font-mono text-[10px] transition-colors cursor-pointer ${
                    symX
                      ? 'text-[#ECEEF2]'
                      : 'border-[#1E2230] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                  }`}
                  style={
                    symX
                      ? { borderColor: accentColor, backgroundColor: `${accentColor}22` }
                      : undefined
                  }
                >
                  <FlipHorizontal className="h-3 w-3" strokeWidth={1.6} />
                  <span>Sym X</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSymY((v) => !v)}
                  className={`flex items-center justify-center gap-1 rounded border px-1.5 py-1 font-mono text-[10px] transition-colors cursor-pointer ${
                    symY
                      ? 'text-[#ECEEF2]'
                      : 'border-[#1E2230] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                  }`}
                  style={
                    symY
                      ? { borderColor: accentColor, backgroundColor: `${accentColor}22` }
                      : undefined
                  }
                >
                  <FlipVertical className="h-3 w-3" strokeWidth={1.6} />
                  <span>Sym Y</span>
                </button>

                <button
                  type="button"
                  onClick={() => setGridVisible((g) => !g)}
                  className={`flex items-center justify-center gap-1 rounded border px-1.5 py-1 font-mono text-[10px] transition-colors cursor-pointer ${
                    gridVisible
                      ? 'border-[#2A2F40] bg-[#1E2230] text-[#ECEEF2]'
                      : 'border-[#1E2230] bg-[#161922] text-[#9499A6]'
                  }`}
                >
                  <span>Grid</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={undoStack.length === 0}
                  className="flex items-center justify-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-1 font-mono text-[10px] text-[#ECEEF2] transition-colors hover:border-[#363C50] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Undo2 className="h-3 w-3" strokeWidth={1.6} />
                  <span>Undo ({undoStack.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleLoadPreset(activePreset)}
                  className="flex items-center justify-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-1 font-mono text-[10px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
                  <span>Reset</span>
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  className="flex items-center justify-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-1 font-mono text-[10px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" strokeWidth={1.6} />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            {/* Palette Swatches */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="uppercase tracking-wider text-[#636875]">Palette</span>
                <span className="uppercase text-[#9499A6]">{activeColor}</span>
              </div>
              <div className="grid grid-cols-8 gap-1.5">
                {swatches.map((hex) => {
                  const selected = activeColor.toUpperCase() === hex.toUpperCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Select color ${hex}`}
                      onClick={() => {
                        setActiveColor(hex);
                        if (tool === 'eraser') setTool('pencil');
                      }}
                      className={`h-6 w-full rounded border transition-transform hover:scale-105 cursor-pointer ${
                        selected ? 'border-[#ECEEF2] ring-1 ring-[#ECEEF2]/60' : 'border-[#2A2F40]'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* 1x & 4x Crisp Preview Swatches */}
          <div className="rounded-lg border border-[#1E2230] bg-[#0B0D13] p-2.5">
            <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-[#636875]">
              <span>LIVE PREVIEW</span>
              <span>{svgPaths.length} PATHS</span>
            </div>
            <div className="flex items-end justify-around gap-3">
              <div className="flex flex-col items-center gap-1">
                <div className="flex h-10 w-10 items-center justify-center rounded border border-[#1E2230] bg-[#0A0B0E]">
                  <canvas
                    ref={preview1xRef}
                    width={16}
                    height={16}
                    style={{ imageRendering: 'pixelated', width: '16px', height: '16px' }}
                    aria-label="1x sprite preview"
                  />
                </div>
                <span className="font-mono text-[9.5px] text-[#636875]">1x (16px)</span>
              </div>

              <div className="flex flex-col items-center gap-1">
                <div className="flex h-[72px] w-[72px] items-center justify-center rounded border border-[#1E2230] bg-[#0A0B0E]">
                  <canvas
                    ref={preview4xRef}
                    width={64}
                    height={64}
                    style={{ imageRendering: 'pixelated', width: '64px', height: '64px' }}
                    aria-label="4x sprite preview"
                  />
                </div>
                <span className="font-mono text-[9.5px] text-[#636875]">4x (64px)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live SVG Path Export Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <code className="min-w-0 flex-1 truncate font-mono text-[10px] text-[#9499A6]">
          &lt;path d=&quot;<span style={{ color: accentColor }}>{combinedPathPreview}</span>&quot; /&gt;
        </code>

        <button
          type="button"
          onClick={handleCopySvg}
          className="inline-flex shrink-0 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
        >
          {copiedSvg ? (
            <>
              <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.8} />
              <span>Copied SVG</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
              <span>Copy SVG</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
