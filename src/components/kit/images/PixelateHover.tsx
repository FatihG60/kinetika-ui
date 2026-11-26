import React, { useEffect, useRef } from 'react';
import { ScanSearch } from 'lucide-react';

export type PixelateMode = 'lens' | 'full';

export interface PixelateHoverProps {
  /** Reveal behavior: localized proximity lens or full-frame hover resolve */
  mode?: PixelateMode;
  /** Mosaic quantization block size in CSS pixels */
  pixelSize?: number;
  /** Proximity lens radius in CSS pixels (lens mode) */
  lensRadius?: number;
  /** Smoothing factor for mosaic-to-detail resolution */
  revealSpeed?: number;
  /** Accent color used in architectural vector scene and reticle */
  accentColor?: string;
  /** Optional technical frame label */
  label?: string;
  /** Optional outer className */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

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

function drawArchitecturalScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  accent: string,
  accentRgb: HexRgb,
): void {
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#090B10');
  bg.addColorStop(0.55, '#0F1420');
  bg.addColorStop(1, '#0A0D15');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.52;
  const cy = height * 0.5;
  const minDim = Math.min(width, height);

  // Ambient focal luminance halo
  const halo = ctx.createRadialGradient(cx, cy, minDim * 0.04, cx, cy, minDim * 0.65);
  halo.addColorStop(0, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.34)`);
  halo.addColorStop(0.45, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.08)`);
  halo.addColorStop(1, 'rgba(10, 11, 14, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);

  // Fine blueprint coordinate lattice
  ctx.strokeStyle = '#181F30';
  ctx.lineWidth = 1;
  const gridStep = Math.max(24, Math.round(minDim / 10));
  ctx.beginPath();
  for (let x = (width % gridStep) * 0.5; x < width; x += gridStep) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = (height % gridStep) * 0.5; y < height; y += gridStep) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  // Architectural stepped isometric tower + cantilevered roof canopy
  const towerW = minDim * 0.52;
  const towerH = minDim * 0.28;

  ctx.fillStyle = '#171E2E';
  ctx.beginPath();
  ctx.moveTo(cx, cy - towerH * 1.15);
  ctx.lineTo(cx + towerW * 0.72, cy - towerH * 0.36);
  ctx.lineTo(cx, cy + towerH * 0.42);
  ctx.lineTo(cx - towerW * 0.72, cy - towerH * 0.36);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#516184';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Left shaded elevation face
  ctx.fillStyle = '#111622';
  ctx.beginPath();
  ctx.moveTo(cx - towerW * 0.72, cy - towerH * 0.36);
  ctx.lineTo(cx, cy + towerH * 0.42);
  ctx.lineTo(cx, cy + towerH * 1.25);
  ctx.lineTo(cx - towerW * 0.72, cy + towerH * 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2F3A54';
  ctx.stroke();

  // Right lit elevation face
  ctx.fillStyle = '#1B2336';
  ctx.beginPath();
  ctx.moveTo(cx + towerW * 0.72, cy - towerH * 0.36);
  ctx.lineTo(cx, cy + towerH * 0.42);
  ctx.lineTo(cx, cy + towerH * 1.25);
  ctx.lineTo(cx + towerW * 0.72, cy + towerH * 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3D4C6E';
  ctx.stroke();

  // Glowing horizontal datum plane inside pavilion
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - towerH * 0.72);
  ctx.lineTo(cx + towerW * 0.48, cy - towerH * 0.22);
  ctx.lineTo(cx, cy + towerH * 0.28);
  ctx.lineTo(cx - towerW * 0.48, cy - towerH * 0.22);
  ctx.closePath();
  ctx.stroke();

  // Concentric calibration rings & degree ticks
  ctx.strokeStyle = '#3B4866';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, minDim * 0.38, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.55)`;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.arc(cx, cy, minDim * 0.45, -0.4, Math.PI * 1.35);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let i = 0; i < 24; i += 1) {
    const angle = (i / 24) * Math.PI * 2;
    const r0 = minDim * 0.41;
    const r1 = i % 3 === 0 ? minDim * 0.44 : minDim * 0.425;
    ctx.strokeStyle = i % 6 === 0 ? '#ECEEF2' : '#43506E';
    ctx.lineWidth = i % 6 === 0 ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
    ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
    ctx.stroke();
  }

  // Structural column & vertical axis lines
  ctx.strokeStyle = '#ECEEF2';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - minDim * 0.48);
  ctx.lineTo(cx, cy - towerH * 1.15);
  ctx.moveTo(cx, cy + towerH * 1.25);
  ctx.lineTo(cx, cy + minDim * 0.48);
  ctx.stroke();

  // Fine architectural annotations rendered sharply when resolved
  ctx.fillStyle = '#9499A6';
  ctx.font = '10px "JetBrains Mono", Consolas, monospace';
  ctx.fillText('DATUM +42.00m', 24, 34);
  ctx.fillText('AXIAL PROJECTION 30 DEG', 24, 50);
  ctx.fillStyle = '#ECEEF2';
  ctx.fillText('CORE NODE A1', cx + 12, cy - towerH * 0.85);
}

export const PixelateHover: React.FC<PixelateHoverProps> = ({
  mode = 'lens',
  pixelSize = 18,
  lensRadius = 110,
  revealSpeed = 0.18,
  accentColor = '#3B82F6',
  label = 'OPTIC // MOSAIC-04',
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const statusRef = useRef<HTMLSpanElement | null>(null);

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
    const cellPx = Math.max(6, Math.round(pixelSize));

    let width = Math.max(1, container.clientWidth || 640);
    let height = Math.max(1, container.clientHeight || 360);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let cols = 1;
    let rows = 1;
    let clarity = new Float32Array(1);
    let cellColors: string[] = ['rgb(15,17,23)'];

    const pointer = {
      x: width * 0.56,
      y: height * 0.48,
      inside: false,
      hasInteracted: false,
    };

    const rebuildScene = () => {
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
      drawArchitecturalScene(offCtx, width, height, accentColor, accentRgb);

      cols = Math.max(1, Math.ceil(width / cellPx));
      rows = Math.max(1, Math.ceil(height / cellPx));
      clarity = new Float32Array(cols * rows);

      sampleCanvas.width = cols;
      sampleCanvas.height = rows;
      sampleCtx.imageSmoothingEnabled = true;
      sampleCtx.drawImage(offCanvas, 0, 0, cols, rows);
      const data = sampleCtx.getImageData(0, 0, cols, rows).data;

      cellColors = new Array<string>(cols * rows);
      for (let i = 0; i < cols * rows; i += 1) {
        const offset = i * 4;
        cellColors[i] = `rgb(${data[offset]}, ${data[offset + 1]}, ${data[offset + 2]})`;
      }

      if (!pointer.hasInteracted) {
        pointer.x = width * 0.56;
        pointer.y = height * 0.48;
      }
    };

    rebuildScene();
    const ro = new ResizeObserver(rebuildScene);
    ro.observe(container);

    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      pointer.x = clientX - rect.left;
      pointer.y = clientY - rect.top;
      pointer.inside = true;
      pointer.hasInteracted = true;
    };

    const onPointerEnter = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
    };
    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
    };
    const onPointerDown = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
    };
    const onPointerLeave = () => {
      pointer.inside = false;
      pointer.hasInteracted = true;
    };

    container.addEventListener('pointerenter', onPointerEnter);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointerleave', onPointerLeave);

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const renderFrame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const reducedMotion = Boolean(reducedMotionMq?.matches);
      const ease = reducedMotion ? 1 : 1 - Math.exp(-revealSpeed * 60 * dt);
      const showShowcaseLens = mode === 'lens' && !pointer.hasInteracted;
      const lensActive = mode === 'lens' && (pointer.inside || showShowcaseLens);
      const radius = Math.max(24, lensRadius);

      // Draw crisp architectural base
      ctx.globalAlpha = 1;
      ctx.drawImage(offCanvas, 0, 0, width, height);

      let resolvedSum = 0;

      for (let row = 0; row < rows; row += 1) {
        const y = row * cellPx;
        const cy = y + cellPx * 0.5;
        for (let col = 0; col < cols; col += 1) {
          const x = col * cellPx;
          const cx = x + cellPx * 0.5;
          const idx = row * cols + col;

          let target = 0;
          if (mode === 'full') {
            target = pointer.inside ? 1 : 0;
          } else if (lensActive) {
            const dist = Math.hypot(cx - pointer.x, cy - pointer.y);
            if (dist < radius) {
              const norm = 1 - dist / radius;
              target = Math.min(1, norm * 1.45);
            }
          }

          clarity[idx] += (target - clarity[idx]) * ease;
          if (Math.abs(target - clarity[idx]) < 0.005) {
            clarity[idx] = target;
          }

          const c = clarity[idx];
          resolvedSum += c;

          if (c < 0.99) {
            const mosaicAlpha = 1 - c;
            ctx.globalAlpha = mosaicAlpha;
            ctx.fillStyle = cellColors[idx];
            ctx.fillRect(x, y, cellPx - 0.75, cellPx - 0.75);
          }
        }
      }

      ctx.globalAlpha = 1;

      if (mode === 'lens' && lensActive) {
        ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.72)`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, radius * 0.72, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(236, 238, 242, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pointer.x - 10, pointer.y);
        ctx.lineTo(pointer.x - 4, pointer.y);
        ctx.moveTo(pointer.x + 4, pointer.y);
        ctx.lineTo(pointer.x + 10, pointer.y);
        ctx.moveTo(pointer.x, pointer.y - 10);
        ctx.lineTo(pointer.x, pointer.y - 4);
        ctx.moveTo(pointer.x, pointer.y + 4);
        ctx.lineTo(pointer.x, pointer.y + 10);
        ctx.stroke();
      }

      if (statusRef.current) {
        const pct = Math.round((resolvedSum / Math.max(1, cols * rows)) * 100);
        statusRef.current.textContent = `RESOLVED ${String(pct).padStart(2, '0')}%`;
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      container.removeEventListener('pointerenter', onPointerEnter);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [accentColor, lensRadius, mode, pixelSize, revealSpeed]);

  return (
    <div
      ref={containerRef}
      className={`relative h-[360px] w-full overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] select-none ${
        mode === 'lens' ? 'cursor-crosshair' : 'cursor-pointer'
      } ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* Crisp minimal telemetry overlay */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between font-mono text-[10.5px]">
        <div className="flex items-center gap-1.5 rounded border border-[#1E2230] bg-[#0F1117]/88 px-2.5 py-1 text-[#ECEEF2] backdrop-blur-sm">
          <ScanSearch className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          <span>{label}</span>
        </div>
        <span className="rounded border border-[#1E2230] bg-[#0F1117]/88 px-2 py-1 text-[#9499A6] backdrop-blur-sm uppercase">
          {mode} / {Math.max(6, Math.round(pixelSize))}px
        </span>
      </div>

      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between font-mono text-[10.5px]">
        <span className="rounded border border-[#1E2230] bg-[#0F1117]/88 px-2.5 py-1 text-[#636875] backdrop-blur-sm">
          {mode === 'lens' ? 'MOVE POINTER TO RESOLVE DETAIL' : 'HOVER FRAME TO RESOLVE'}
        </span>
        <span
          ref={statusRef}
          className="rounded border border-[#1E2230] bg-[#0F1117]/88 px-2.5 py-1 tabular-nums backdrop-blur-sm"
          style={{ color: accentColor }}
        >
          RESOLVED 00%
        </span>
      </div>
    </div>
  );
};
