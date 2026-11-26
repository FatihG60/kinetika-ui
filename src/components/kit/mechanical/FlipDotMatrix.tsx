import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Brush, Eraser, RefreshCw, Sparkles, Type, Waves } from 'lucide-react';

export type FlipDotMode = 'marquee' | 'wave' | 'brush';
export type FlipDotFaceTheme = 'amber' | 'cobalt';

export interface FlipDotMatrixProps {
  /** Active pattern generator or interactive brush canvas mode */
  mode?: FlipDotMode;
  /** Magnetic disc lit face color theme */
  faceTheme?: FlipDotFaceTheme;
  /** Mechanical disc flip snap speed multiplier */
  flipSpeed?: number;
  /** Marquee scrolling rate in columns per second */
  scrollSpeed?: number;
  /** Text rendered across the 28x12 matrix in marquee mode */
  marqueeText?: string;
  /** Incrementing key that resets dot angles and pattern scroll phase */
  replayKey?: number;
  /** Optional utility classes applied to the outer flip-dot housing */
  className?: string;
}

const COLS = 28;
const ROWS = 12;
const TOTAL_DOTS = COLS * ROWS;

// Crisp 5x7 bitmap glyphs (each row is 5-bit MSB-left mask)
const FONT_5X7: Record<string, number[]> = {
  ' ': [0, 0, 0, 0, 0, 0, 0],
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 18, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  '0': [14, 17, 19, 21, 25, 17, 14],
  '1': [4, 12, 4, 4, 4, 4, 14],
  '2': [14, 17, 1, 6, 8, 16, 31],
  '3': [30, 1, 1, 14, 1, 1, 30],
  '4': [2, 6, 10, 18, 31, 2, 2],
  '5': [31, 16, 30, 1, 1, 17, 14],
  '6': [14, 16, 16, 30, 17, 17, 14],
  '7': [31, 1, 2, 4, 8, 8, 8],
  '8': [14, 17, 17, 14, 17, 17, 14],
  '9': [14, 17, 17, 15, 1, 1, 14],
  ':': [0, 4, 4, 0, 4, 4, 0],
  '/': [1, 2, 2, 4, 8, 8, 16],
  '-': [0, 0, 0, 31, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 4, 4],
  '+': [0, 4, 4, 31, 4, 4, 0],
};

function buildMarqueeColumns(text: string): number[] {
  const clean = (text.trim() || 'KINETIKA').toUpperCase();
  const cols: number[] = Array(8).fill(0);
  for (let i = 0; i < clean.length; i++) {
    const glyph = FONT_5X7[clean[i]] ?? FONT_5X7[' '];
    for (let x = 0; x < 5; x++) {
      let colMask = 0;
      for (let y = 0; y < 7; y++) {
        if ((glyph[y] >> (4 - x)) & 1) {
          colMask |= 1 << y;
        }
      }
      cols.push(colMask);
    }
    cols.push(0); // 1-column kerning gap
  }
  return cols;
}

function seedBrushEmblem(target: Uint8Array) {
  target.fill(0);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const dx = Math.abs(c - 13.5);
      const dy = Math.abs(r - 5.5);
      if (Math.abs(dx - dy * 1.4) < 1.25 || (dx < 2 && dy < 2)) {
        target[r * COLS + c] = 1;
      }
    }
  }
}

export const FlipDotMatrix: React.FC<FlipDotMatrixProps> = ({
  mode = 'marquee',
  faceTheme = 'amber',
  flipSpeed = 1.0,
  scrollSpeed = 8,
  marqueeText = 'KINETIKA LAB 07',
  replayKey = 0,
  className = '',
}) => {
  const safeFlipSpeed = Number.isFinite(flipSpeed) ? Math.max(0.4, Math.min(2.5, flipSpeed)) : 1.0;
  const safeScrollSpeed = Number.isFinite(scrollSpeed)
    ? Math.max(2, Math.min(20, scrollSpeed))
    : 8;

  const [activeMode, setActiveMode] = useState<FlipDotMode>(mode);
  const [brushAction, setBrushAction] = useState<'draw' | 'erase'>('draw');
  const [litCount, setLitCount] = useState<number>(0);

  useEffect(() => {
    setActiveMode(mode);
  }, [mode]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const anglesRef = useRef<Float32Array>(new Float32Array(TOTAL_DOTS));
  const velsRef = useRef<Float32Array>(new Float32Array(TOTAL_DOTS));
  const targetGridRef = useRef<Uint8Array>(new Uint8Array(TOTAL_DOTS));
  const brushGridRef = useRef<Uint8Array>(new Uint8Array(TOTAL_DOTS));
  const disturbanceRef = useRef<Float32Array>(new Float32Array(TOTAL_DOTS));
  const scrollTimeRef = useRef<number>(0);
  const pointerDownRef = useRef<boolean>(false);

  const configRef = useRef<{
    mode: FlipDotMode;
    faceTheme: FlipDotFaceTheme;
    flipSpeed: number;
    scrollSpeed: number;
    brushAction: 'draw' | 'erase';
    marqueeCols: number[];
  }>({
    mode: activeMode,
    faceTheme,
    flipSpeed: safeFlipSpeed,
    scrollSpeed: safeScrollSpeed,
    brushAction,
    marqueeCols: buildMarqueeColumns(marqueeText),
  });

  useEffect(() => {
    seedBrushEmblem(brushGridRef.current);
  }, []);

  useEffect(() => {
    configRef.current = {
      mode: activeMode,
      faceTheme,
      flipSpeed: safeFlipSpeed,
      scrollSpeed: safeScrollSpeed,
      brushAction,
      marqueeCols: buildMarqueeColumns(marqueeText),
    };
  }, [activeMode, faceTheme, safeFlipSpeed, safeScrollSpeed, brushAction, marqueeText]);

  const prevReplayRef = useRef<number>(replayKey);
  useEffect(() => {
    if (replayKey !== prevReplayRef.current) {
      prevReplayRef.current = replayKey;
      scrollTimeRef.current = 0;
      anglesRef.current.fill(0);
      velsRef.current.fill(0);
      disturbanceRef.current.fill(0);
      seedBrushEmblem(brushGridRef.current);
    }
  }, [replayKey]);

  const paintAtClientPos = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const padX = 14;
    const padY = 12;
    const gridW = rect.width - padX * 2;
    const gridH = rect.height - padY * 2;
    const cellSize = Math.min(gridW / COLS, gridH / ROWS);
    const originX = (rect.width - cellSize * COLS) * 0.5;
    const originY = (rect.height - cellSize * ROWS) * 0.5;

    const col = Math.floor((clientX - rect.left - originX) / cellSize);
    const row = Math.floor((clientY - rect.top - originY) / cellSize);

    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return;

    const cfg = configRef.current;
    if (cfg.mode === 'brush') {
      const val = cfg.brushAction === 'draw' ? 1 : 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (Math.abs(dr) + Math.abs(dc) > 1) continue;
          const rr = row + dr;
          const cc = col + dc;
          if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) {
            brushGridRef.current[rr * COLS + cc] = val;
          }
        }
      }
    } else {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const rr = row + dr;
          const cc = col + dc;
          if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) {
            disturbanceRef.current[rr * COLS + cc] = 1.25;
          }
        }
      }
    }
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 620);
    let height = Math.max(1, container.clientHeight || 260);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let rafId = 0;
    let lastTime = performance.now();
    let lastCountUpdate = 0;

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const renderFrame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const reduced = Boolean(reducedMotionMq?.matches);
      const cfg = configRef.current;

      if (!reduced) {
        scrollTimeRef.current += dt;
      }

      const t = scrollTimeRef.current;
      const targets = targetGridRef.current;
      const angles = anglesRef.current;
      const vels = velsRef.current;
      const disturb = disturbanceRef.current;

      // Update target states across the 28x12 grid
      let activeSum = 0;
      if (cfg.mode === 'marquee') {
        const colsData = cfg.marqueeCols;
        const offsetCol = Math.floor(t * cfg.scrollSpeed);
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const idx = r * COLS + c;
            let on = 0;
            if (r >= 2 && r <= 8 && colsData.length > 0) {
              const sampleCol = (c + offsetCol) % colsData.length;
              on = (colsData[sampleCol] >> (r - 2)) & 1;
            } else if ((r === 0 || r === ROWS - 1) && c % 2 === 0) {
              on = 0;
            }
            if (disturb[idx] > 0.15) {
              on = on ? 0 : 1;
            }
            targets[idx] = on;
          }
        }
      } else if (cfg.mode === 'wave') {
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const idx = r * COLS + c;
            const waveVal =
              Math.sin(c * 0.34 + r * 0.42 - t * 3.6) +
              Math.cos(c * 0.22 - r * 0.52 + t * 2.1);
            let on = waveVal > 0.2 ? 1 : 0;
            if (disturb[idx] > 0.15) {
              on = 1;
            }
            targets[idx] = on;
          }
        }
      } else {
        for (let i = 0; i < TOTAL_DOTS; i++) {
          targets[i] = brushGridRef.current[i];
        }
      }

      // Spring-actuated diagonal disc rotation physics
      const stiffness = 175 * cfg.flipSpeed * cfg.flipSpeed;
      const damp = 18 * cfg.flipSpeed;

      for (let i = 0; i < TOTAL_DOTS; i++) {
        if (disturb[i] > 0) {
          disturb[i] = Math.max(0, disturb[i] - dt * 1.4);
        }
        const desiredAngle = targets[i] ? Math.PI : 0;
        if (reduced) {
          angles[i] = desiredAngle;
          vels[i] = 0;
        } else {
          const accel = stiffness * (desiredAngle - angles[i]) - damp * vels[i];
          vels[i] += accel * dt;
          angles[i] = Math.max(-0.15, Math.min(Math.PI + 0.15, angles[i] + vels[i] * dt));
        }
        if (targets[i]) activeSum += 1;
      }

      if (now - lastCountUpdate > 160) {
        lastCountUpdate = now;
        setLitCount(activeSum);
      }

      // Draw Flip-Dot Grille & 336 Rotating Magnetic Discs
      ctx.fillStyle = '#090B10';
      ctx.fillRect(0, 0, width, height);

      const padX = 14;
      const padY = 12;
      const cellSize = Math.min((width - padX * 2) / COLS, (height - padY * 2) / ROWS);
      const originX = (width - cellSize * COLS) * 0.5;
      const originY = (height - cellSize * ROWS) * 0.5;
      const discR = cellSize * 0.39;

      const litBase = cfg.faceTheme === 'amber' ? '#F59E0B' : '#3B82F6';
      const litEdge = cfg.faceTheme === 'amber' ? '#FDE68A' : '#93C5FD';
      const litGlow =
        cfg.faceTheme === 'amber' ? 'rgba(245, 158, 11, 0.22)' : 'rgba(59, 130, 246, 0.24)';

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const idx = r * COLS + c;
          const cx = originX + (c + 0.5) * cellSize;
          const cy = originY + (r + 0.5) * cellSize;
          const theta = angles[idx];
          const cosT = Math.cos(theta);
          const isLitFace = theta > Math.PI * 0.5;
          const scalePerp = Math.max(0.09, Math.abs(cosT));

          // Recessed Magnetic Cell Cavity
          ctx.fillStyle = '#050609';
          ctx.beginPath();
          ctx.arc(cx, cy, discR + 1.2, 0, Math.PI * 2);
          ctx.fill();

          if (isLitFace && scalePerp > 0.35) {
            ctx.fillStyle = litGlow;
            ctx.beginPath();
            ctx.arc(cx, cy, discR + 3.0, 0, Math.PI * 2);
            ctx.fill();
          }

          // Flipping Disc along -45 deg Diagonal Hinge Axis
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(-Math.PI / 4);
          ctx.scale(1, scalePerp);

          ctx.fillStyle = isLitFace ? litBase : '#181C28';
          ctx.beginPath();
          ctx.arc(0, 0, discR, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = isLitFace ? litEdge : '#272D3F';
          ctx.lineWidth = 0.9;
          ctx.stroke();

          ctx.restore();

          // Tiny Diagonal Hinge Pin Anchors
          const pinOffset = discR * 0.78;
          ctx.fillStyle = '#2A3042';
          ctx.fillRect(cx - pinOffset - 0.8, cy - pinOffset - 0.8, 1.6, 1.6);
          ctx.fillRect(cx + pinOffset - 0.8, cy + pinOffset - 0.8, 1.6, 1.6);
        }
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const handleInvertBrush = () => {
    for (let i = 0; i < TOTAL_DOTS; i++) {
      brushGridRef.current[i] = brushGridRef.current[i] ? 0 : 1;
    }
  };

  const handleClearBrush = () => {
    brushGridRef.current.fill(0);
  };

  return (
    <div
      className={`w-full max-w-[660px] mx-auto rounded-xl border border-[#2A2F40] bg-[#0F1117] shadow-2xl overflow-hidden select-none ${className}`}
    >
      {/* Top Electromechanical Header & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#131620] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: faceTheme === 'amber' ? '#F59E0B' : '#3B82F6',
              boxShadow:
                faceTheme === 'amber'
                  ? '0 0 8px rgba(245, 158, 11, 0.7)'
                  : '0 0 8px rgba(59, 130, 246, 0.7)',
            }}
          />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[#ECEEF2] uppercase">
            Ferranti Flip-Dot // 28x12
          </span>
        </div>

        <div className="flex items-center gap-1">
          {[
            { id: 'marquee' as const, label: 'Marquee', icon: Type },
            { id: 'wave' as const, label: 'Wave', icon: Waves },
            { id: 'brush' as const, label: 'Brush', icon: Brush },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveMode(item.id)}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 font-mono text-[10px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                    : 'border border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                <Icon className="h-3 w-3" strokeWidth={1.6} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Canvas Display */}
      <div ref={containerRef} className="w-full h-[210px] sm:h-[245px] bg-[#090B10]">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            pointerDownRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            paintAtClientPos(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!pointerDownRef.current) return;
            paintAtClientPos(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            pointerDownRef.current = false;
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {
              // Ignore if released
            }
          }}
          onPointerCancel={() => {
            pointerDownRef.current = false;
          }}
          className="block w-full h-full touch-none cursor-crosshair"
        />
      </div>

      {/* Footer Brush & Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0F1117] px-4 py-2.5">
        <div className="font-mono text-[10.5px] tabular-nums text-[#9499A6]">
          DISCS LIT: <strong className="text-[#ECEEF2]">{litCount}</strong> / {TOTAL_DOTS} · SWIPE
          CANVAS TO FLIP
        </div>

        {activeMode === 'brush' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setBrushAction('draw')}
              className={`inline-flex h-7 items-center gap-1 rounded border px-2 font-mono text-[10.5px] cursor-pointer ${
                brushAction === 'draw'
                  ? 'border-[#3B82F6] bg-[#192338] text-[#ECEEF2]'
                  : 'border-[#2A2F40] bg-[#161922] text-[#9499A6]'
              }`}
            >
              <Brush className="h-3 w-3" strokeWidth={1.6} />
              <span>Flip On</span>
            </button>
            <button
              type="button"
              onClick={() => setBrushAction('erase')}
              className={`inline-flex h-7 items-center gap-1 rounded border px-2 font-mono text-[10.5px] cursor-pointer ${
                brushAction === 'erase'
                  ? 'border-[#3B82F6] bg-[#192338] text-[#ECEEF2]'
                  : 'border-[#2A2F40] bg-[#161922] text-[#9499A6]'
              }`}
            >
              <Eraser className="h-3 w-3" strokeWidth={1.6} />
              <span>Flip Off</span>
            </button>
            <button
              type="button"
              onClick={handleInvertBrush}
              className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10.5px] text-[#ECEEF2] hover:bg-[#1E2230] cursor-pointer"
            >
              <Sparkles className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
              <span>Invert</span>
            </button>
            <button
              type="button"
              onClick={handleClearBrush}
              className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10.5px] text-[#ECEEF2] hover:bg-[#1E2230] cursor-pointer"
            >
              <RefreshCw className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
              <span>Clear</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
