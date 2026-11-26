import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Grid2x2, RotateCcw } from 'lucide-react';

export type PixelRevealPattern = 'radial' | 'diagonal' | 'random';

export interface PixelRevealProps {
  /** Number of mosaic columns along the horizontal axis */
  gridSize?: number;
  /** Deterministic tile reveal ordering algorithm */
  pattern?: PixelRevealPattern;
  /** Total mosaic reveal assembly duration in milliseconds */
  durationMs?: number;
  /** Accent color for active reveal borders, glow, and plate vector lines */
  accentColor?: string;
  /** Incrementing key that replays the mosaic assembly from scratch */
  replayKey?: number;
  /** Optional outer className */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

const PLATE_LABELS = [
  { code: 'PLT // 01', name: 'Cantilever Spire' },
  { code: 'PLT // 02', name: 'Orbital Dome' },
  { code: 'PLT // 03', name: 'Isometric Vault' },
];

function parseHexRgb(hex: string, fallback: HexRgb): HexRgb {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  }
  return fallback;
}

function hash2D(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function drawProceduralPlate(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  plateIndex: number,
  accentColor: string,
  accentRgb: HexRgb,
): void {
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#090B10');
  bg.addColorStop(0.5, '#0E1320');
  bg.addColorStop(1, '#090C14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.5;
  const cy = height * 0.5;
  const minDim = Math.min(width, height);

  // Ambient central radial glow
  const halo = ctx.createRadialGradient(cx, cy, minDim * 0.04, cx, cy, minDim * 0.68);
  halo.addColorStop(0, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.34)`);
  halo.addColorStop(0.45, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.09)`);
  halo.addColorStop(1, 'rgba(9, 11, 16, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);

  // Blueprint background lattice
  const step = Math.max(24, Math.round(minDim / 9));
  ctx.strokeStyle = '#171E2E';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = (width % step) * 0.5; x < width; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = (height % step) * 0.5; y < height; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  const variant = ((plateIndex % 3) + 3) % 3;

  if (variant === 0) {
    // Cantilever Spire & Truss Pyramid
    const span = minDim * 0.62;
    const h = minDim * 0.34;
    ctx.fillStyle = '#121827';
    ctx.beginPath();
    ctx.moveTo(cx, cy - h);
    ctx.lineTo(cx + span * 0.65, cy + h * 0.85);
    ctx.lineTo(cx - span * 0.65, cy + h * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#4B5A7D';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - span * 0.36, cy + h * 0.85);
    ctx.lineTo(cx, cy - h * 0.18);
    ctx.lineTo(cx + span * 0.36, cy + h * 0.85);
    ctx.stroke();

    ctx.strokeStyle = '#6B7CA0';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - span * 0.48, cy + h * 0.25);
    ctx.lineTo(cx + span * 0.48, cy + h * 0.25);
    ctx.stroke();

    ctx.fillStyle = '#090B10';
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy - h * 0.18, minDim * 0.065, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(cx, cy - h * 0.18, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 1) {
    // Orbital Dome & Vernier Concentric Array
    const radii = [0.42, 0.32, 0.22, 0.12];
    radii.forEach((factor, idx) => {
      ctx.strokeStyle = idx === 1 ? accentColor : '#3B4866';
      ctx.lineWidth = idx === 1 ? 2 : 1.2;
      if (idx % 2 === 1) {
        ctx.setLineDash([6, 5]);
      } else {
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      ctx.arc(cx, cy, minDim * factor, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * Math.PI * 2;
      const r0 = minDim * 0.35;
      const r1 = i % 3 === 0 ? minDim * 0.395 : minDim * 0.375;
      ctx.strokeStyle = i % 6 === 0 ? '#ECEEF2' : '#4E5D80';
      ctx.lineWidth = i % 6 === 0 ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Isometric Vaulted Monolith
    const w = minDim * 0.44;
    const h = minDim * 0.22;

    ctx.fillStyle = '#192236';
    ctx.beginPath();
    ctx.moveTo(cx, cy - h * 1.18);
    ctx.lineTo(cx + w * 0.8, cy - h * 0.35);
    ctx.lineTo(cx, cy + h * 0.48);
    ctx.lineTo(cx - w * 0.8, cy - h * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5B6D94';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#111625';
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.8, cy - h * 0.35);
    ctx.lineTo(cx, cy + h * 0.48);
    ctx.lineTo(cx, cy + h * 1.32);
    ctx.lineTo(cx - w * 0.8, cy + h * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#364360';
    ctx.stroke();

    ctx.fillStyle = '#161D2F';
    ctx.beginPath();
    ctx.moveTo(cx + w * 0.8, cy - h * 0.35);
    ctx.lineTo(cx, cy + h * 0.48);
    ctx.lineTo(cx, cy + h * 1.32);
    ctx.lineTo(cx + w * 0.8, cy + h * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#445376';
    ctx.stroke();

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - h * 0.72);
    ctx.lineTo(cx + w * 0.5, cy - h * 0.22);
    ctx.lineTo(cx, cy + h * 0.28);
    ctx.lineTo(cx - w * 0.5, cy - h * 0.22);
    ctx.closePath();
    ctx.stroke();
  }

  // Corner registration ticks & specimen readout
  ctx.strokeStyle = '#4D5873';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(18, 30);
  ctx.lineTo(18, 18);
  ctx.lineTo(30, 18);
  ctx.moveTo(width - 30, 18);
  ctx.lineTo(width - 18, 18);
  ctx.lineTo(width - 18, 30);
  ctx.moveTo(18, height - 30);
  ctx.lineTo(18, height - 18);
  ctx.lineTo(30, height - 18);
  ctx.moveTo(width - 30, height - 18);
  ctx.lineTo(width - 18, height - 18);
  ctx.lineTo(width - 18, height - 30);
  ctx.stroke();

  ctx.fillStyle = '#9499A6';
  ctx.font = '10px "JetBrains Mono", Consolas, monospace';
  const meta = PLATE_LABELS[variant] ?? PLATE_LABELS[0];
  ctx.fillText(`${meta.code} // ${meta.name.toUpperCase()}`, 26, 36);
  ctx.fillStyle = '#ECEEF2';
  ctx.fillText('RES // VECTOR-2X', 26, height - 26);
}

export const PixelReveal: React.FC<PixelRevealProps> = ({
  gridSize = 16,
  pattern = 'radial',
  durationMs = 1400,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeGridSize = Number.isFinite(gridSize)
    ? Math.max(4, Math.min(48, Math.round(gridSize)))
    : 16;
  const safeDurationMs = Number.isFinite(durationMs)
    ? Math.max(250, Math.min(5000, durationMs))
    : 1400;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const statusRef = useRef<HTMLSpanElement | null>(null);

  const [plateIdx, setPlateIdx] = useState<number>(0);
  const [localReplay, setLocalReplay] = useState<number>(0);

  const triggerReplay = useCallback(() => {
    setLocalReplay((k) => k + 1);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    const offCanvas = document.createElement('canvas');
    const offCtx = offCanvas.getContext('2d', { alpha: false });
    const sampleCanvas = document.createElement('canvas');
    const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    if (!offCtx || !sampleCtx) return undefined;

    const accentRgb = parseHexRgb(accentColor, { r: 59, g: 130, b: 246 });

    let width = Math.max(1, container.clientWidth || 640);
    let height = Math.max(1, container.clientHeight || 340);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let cols = safeGridSize;
    let rows = 1;
    let cellW = 1;
    let cellH = 1;
    let tileDelays = new Float32Array(1);
    let sampleColors: string[] = ['rgb(15,17,23)'];

    let elapsedSec = 0;
    const durationSec = safeDurationMs / 1000;
    let completed = false;
    let rafId = 0;
    let lastTime = performance.now();
    let hidden = document.hidden;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mq.matches;

    const buildTileSchedule = () => {
      tileDelays = new Float32Array(cols * rows);
      const halfC = (cols - 1) * 0.5;
      const halfR = (rows - 1) * 0.5;
      const maxDist = Math.max(1, Math.hypot(halfC, halfR));
      const maxDiag = Math.max(1, cols - 1 + (rows - 1));

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const idx = r * cols + c;
          let base = 0;
          if (pattern === 'radial') {
            base = Math.hypot(c - halfC, r - halfR) / maxDist;
          } else if (pattern === 'diagonal') {
            base = (c + r) / maxDiag;
          } else {
            base = hash2D(c, r, 17 + plateIdx * 31);
          }
          const jitter = hash2D(c, r, 97) * 0.08;
          tileDelays[idx] = Math.max(0, Math.min(0.72, base * 0.64 + jitter));
        }
      }
    };

    const rebuildBuffers = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      offCanvas.width = Math.floor(width * dpr);
      offCanvas.height = Math.floor(height * dpr);
      offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawProceduralPlate(offCtx, width, height, plateIdx, accentColor, accentRgb);

      cols = safeGridSize;
      cellW = width / cols;
      rows = Math.max(1, Math.ceil(height / Math.max(12, cellW)));
      cellH = height / rows;

      sampleCanvas.width = cols;
      sampleCanvas.height = rows;
      sampleCtx.imageSmoothingEnabled = true;
      sampleCtx.drawImage(offCanvas, 0, 0, cols, rows);
      const data = sampleCtx.getImageData(0, 0, cols, rows).data;

      sampleColors = new Array(cols * rows);
      for (let i = 0; i < cols * rows; i += 1) {
        const o = i * 4;
        sampleColors[i] = `rgb(${data[o]}, ${data[o + 1]}, ${data[o + 2]})`;
      }

      buildTileSchedule();
    };

    const renderFrame = (globalProgress: number) => {
      if (globalProgress >= 1 || reducedMotion) {
        ctx.drawImage(offCanvas, 0, 0, offCanvas.width, offCanvas.height, 0, 0, width, height);
        if (statusRef.current) {
          statusRef.current.textContent = '100% RESOLVED';
        }
        return;
      }

      ctx.fillStyle = '#090B10';
      ctx.fillRect(0, 0, width, height);

      const span = 0.28;
      let resolvedCount = 0;

      for (let r = 0; r < rows; r += 1) {
        const y = r * cellH;
        const sy = (y / height) * offCanvas.height;
        const sh = (cellH / height) * offCanvas.height;

        for (let c = 0; c < cols; c += 1) {
          const idx = r * cols + c;
          const x = c * cellW;
          const delay = tileDelays[idx];
          const localT = Math.max(0, Math.min(1, (globalProgress - delay) / span));

          if (localT <= 0.001) {
            ctx.fillStyle = '#0C0F18';
            ctx.fillRect(x, y, cellW + 0.5, cellH + 0.5);
            ctx.strokeStyle = '#181F30';
            ctx.lineWidth = 0.8;
            ctx.strokeRect(x + 0.5, y + 0.5, Math.max(1, cellW - 1), Math.max(1, cellH - 1));
            ctx.fillStyle = '#26304A';
            ctx.fillRect(x + cellW * 0.5 - 1, y + cellH * 0.5 - 1, 2, 2);
            continue;
          }

          if (localT >= 0.999) {
            resolvedCount += 1;
            const sx = (x / width) * offCanvas.width;
            const sw = (cellW / width) * offCanvas.width;
            ctx.drawImage(offCanvas, sx, sy, sw, sh, x, y, cellW + 0.4, cellH + 0.4);
            continue;
          }

          const eased = 1 - Math.pow(1 - localT, 3);
          ctx.fillStyle = sampleColors[idx] ?? '#141926';
          ctx.fillRect(x, y, cellW + 0.5, cellH + 0.5);

          if (localT > 0.22) {
            const revealAlpha = Math.min(1, (localT - 0.22) / 0.65);
            const scale = 0.68 + 0.32 * eased;
            const dw = cellW * scale;
            const dh = cellH * scale;
            const dx = x + (cellW - dw) * 0.5;
            const dy = y + (cellH - dh) * 0.5;

            const sx = (x / width) * offCanvas.width;
            const sw = (cellW / width) * offCanvas.width;
            ctx.save();
            ctx.globalAlpha = revealAlpha;
            ctx.drawImage(offCanvas, sx, sy, sw, sh, dx, dy, dw + 0.4, dh + 0.4);
            ctx.restore();
          }

          // Subtle accent perimeter pulse during tile settle
          const pulse = Math.sin(localT * Math.PI);
          if (pulse > 0.04) {
            ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${(pulse * 0.68).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 0.5, Math.max(1, cellW - 1), Math.max(1, cellH - 1));
          }
        }
      }

      if (statusRef.current) {
        const pct = Math.round((resolvedCount / Math.max(1, cols * rows)) * 100);
        statusRef.current.textContent = `${String(pct).padStart(2, '0')}% ASSEMBLING`;
      }
    };

    const startOrRun = () => {
      if (reducedMotion) {
        completed = true;
        renderFrame(1);
        return;
      }
      if (!completed && rafId === 0) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (hidden || completed) return;

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;
      elapsedSec = Math.min(durationSec, elapsedSec + dt);

      const progress = durationSec > 0 ? elapsedSec / durationSec : 1;
      renderFrame(progress);

      if (progress >= 1) {
        completed = true;
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rebuildBuffers();
    if (reducedMotion) {
      completed = true;
      renderFrame(1);
    } else {
      renderFrame(0);
      startOrRun();
    }

    const ro = new ResizeObserver(() => {
      rebuildBuffers();
      renderFrame(completed ? 1 : elapsedSec / Math.max(0.01, durationSec));
    });
    ro.observe(container);

    const onVisChange = () => {
      hidden = document.hidden;
      if (!hidden) {
        lastTime = performance.now();
        if (!completed) startOrRun();
      }
    };
    document.addEventListener('visibilitychange', onVisChange);

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (reducedMotion) {
        completed = true;
        renderFrame(1);
      }
    };
    mq.addEventListener('change', onMotionChange);

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisChange);
      mq.removeEventListener('change', onMotionChange);
    };
  }, [accentColor, localReplay, pattern, plateIdx, replayKey, safeDurationMs, safeGridSize]);

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] select-none ${className}`}
    >
      {/* Top Frame Chrome */}
      <div className="flex items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0F1117] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Grid2x2 className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-medium text-[#ECEEF2]">
            MOSAIC // {pattern.toUpperCase()} ({safeGridSize} COLS)
          </span>
        </div>
        <span
          ref={statusRef}
          className="font-mono text-[10.5px] tabular-nums text-[#9499A6]"
        >
          00% ASSEMBLING
        </span>
      </div>

      {/* Canvas Viewport */}
      <div
        ref={containerRef}
        onClick={triggerReplay}
        role="button"
        tabIndex={0}
        aria-label="Replay mosaic pixel reveal"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerReplay();
          }
        }}
        className="relative h-[320px] w-full cursor-pointer bg-[#090B10] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#3B82F6]"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      {/* Bottom Controls Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0F1117] px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          {PLATE_LABELS.map((plate, idx) => {
            const active = idx === plateIdx;
            return (
              <button
                key={plate.code}
                type="button"
                onClick={() => {
                  setPlateIdx(idx);
                  setLocalReplay((k) => k + 1);
                }}
                className={`rounded border px-2 py-1 font-mono text-[10px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#192338] text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
                style={active ? { borderColor: accentColor } : undefined}
              >
                0{idx + 1}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={triggerReplay}
          className="flex items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
          <span>Replay Mosaic</span>
        </button>
      </div>
    </div>
  );
};
