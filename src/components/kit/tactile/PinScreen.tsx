import React, { useEffect, useRef } from 'react';
import { Grid3X3 } from 'lucide-react';

export interface PinScreenProps {
  /** Number of horizontal pin columns */
  cols?: number;
  /** Number of vertical pin rows */
  rows?: number;
  /** Base radius of each metallic cylindrical pin in CSS pixels */
  pinRadius?: number;
  /** Maximum 3D vertical extrusion height in CSS pixels */
  extrudeDepth?: number;
  /** Spring rebound speed controlling stiffness and settling rate */
  reboundSpeed?: number;
  /** Resting metallic pin cap color */
  pinColor?: string;
  /** Peak extrusion highlight accent color */
  accentColor?: string;
  /** Canvas background fill */
  backgroundColor?: string;
  /** Animate ambient traveling harmonic relief wave when idle */
  autoWave?: boolean;
  /** Optional outer className */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

interface StampWave {
  x: number;
  y: number;
  radius: number;
  alpha: number;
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

export const PinScreen: React.FC<PinScreenProps> = ({
  cols = 28,
  rows = 18,
  pinRadius = 4.5,
  extrudeDepth = 24,
  reboundSpeed = 0.14,
  pinColor = '#8E96A8',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  autoWave = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const peakRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    const baseRgb = parseHexRgb(pinColor, { r: 142, g: 150, b: 168 });
    const accentRgb = parseHexRgb(accentColor, { r: 59, g: 130, b: 246 });

    const safeCols = Math.max(8, Math.round(cols));
    const safeRows = Math.max(6, Math.round(rows));
    const total = safeCols * safeRows;

    const heights = new Float32Array(total);
    const velocities = new Float32Array(total);
    const waves: StampWave[] = [];

    let width = Math.max(1, container.clientWidth || 640);
    let height = Math.max(1, container.clientHeight || 380);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      inside: false,
      down: false,
    };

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

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      pointer.x = clientX - rect.left;
      pointer.y = clientY - rect.top;
      pointer.inside = true;
    };

    const onPointerEnter = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
    };
    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
    };
    const onPointerDown = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
      pointer.down = true;
      waves.push({
        x: pointer.x,
        y: pointer.y,
        radius: 6,
        alpha: 1,
      });
    };
    const onPointerUp = () => {
      pointer.down = false;
    };
    const onPointerLeave = () => {
      pointer.inside = false;
      pointer.down = false;
    };

    container.addEventListener('pointerenter', onPointerEnter);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    container.addEventListener('pointerleave', onPointerLeave);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const darkShaftStyle = `rgb(${Math.round(baseRgb.r * 0.34)}, ${Math.round(
      baseRgb.g * 0.34,
    )}, ${Math.round(baseRgb.b * 0.36)})`;
    const highlightShaftStyle = `rgba(236, 238, 242, 0.32)`;

    const renderFrame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;
      elapsed += dt;

      const reduced = Boolean(reducedMotionMq?.matches);

      // Clear background and draw machined perforated frame
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);

      const padX = Math.max(22, width * 0.06);
      const padTop = Math.max(38, height * 0.12);
      const padBottom = Math.max(34, height * 0.1);
      const boardW = Math.max(40, width - padX * 2);
      const boardH = Math.max(40, height - padTop - padBottom);

      const stepX = boardW / Math.max(1, safeCols - 1);
      const stepY = boardH / Math.max(1, safeRows - 1);
      const pitch = Math.min(stepX, stepY);
      const effRadius = Math.max(1.8, Math.min(pinRadius, pitch * 0.42));

      // Plate base chassis
      ctx.fillStyle = '#0F1117';
      ctx.strokeStyle = '#1E2230';
      ctx.lineWidth = 1;
      const plateMargin = Math.max(10, effRadius * 2.2);
      ctx.beginPath();
      ctx.roundRect(
        padX - plateMargin,
        padTop - plateMargin,
        boardW + plateMargin * 2,
        boardH + plateMargin * 2,
        10,
      );
      ctx.fill();
      ctx.stroke();

      // Advance click shockwaves
      for (let i = waves.length - 1; i >= 0; i -= 1) {
        waves[i].radius += 260 * dt;
        waves[i].alpha -= 1.45 * dt;
        if (waves[i].alpha <= 0) {
          waves.splice(i, 1);
        }
      }

      const stiffness = 68 + reboundSpeed * 440;
      const damping = 5.5 + reboundSpeed * 22;
      const domeRadius = Math.max(52, Math.min(width, height) * 0.24);
      const cxBoard = width * 0.5;
      const cyBoard = padTop + boardH * 0.5;

      let maxRelief = 0;

      // Update physics and draw back-to-front (painter's order)
      for (let r = 0; r < safeRows; r += 1) {
        const by = padTop + r * stepY;
        for (let c = 0; c < safeCols; c += 1) {
          const bx = padX + c * stepX;
          const idx = r * safeCols + c;

          let target = 0;
          if (autoWave && !reduced) {
            const w1 = Math.sin(c * 0.34 + r * 0.24 - elapsed * 2.2);
            const w2 = Math.cos(c * 0.2 - r * 0.3 + elapsed * 1.35);
            target = Math.max(0, 0.14 + (w1 * 0.55 + w2 * 0.45) * 0.2);
          }

          if (pointer.inside) {
            const dist = Math.hypot(bx - pointer.x, by - pointer.y);
            if (dist < domeRadius) {
              const norm = 1 - dist / domeRadius;
              const profile = norm * norm * (pointer.down ? 1.0 : 0.78);
              target = Math.max(target, profile);
            }
          }

          for (let w = 0; w < waves.length; w += 1) {
            const wave = waves[w];
            const dist = Math.hypot(bx - wave.x, by - wave.y);
            const band = Math.abs(dist - wave.radius);
            if (band < 34) {
              const pulse = (1 - band / 34) * wave.alpha * 0.92;
              target = Math.max(target, pulse);
            }
          }

          if (reduced) {
            heights[idx] = target;
            velocities[idx] = 0;
          } else {
            const force = (target - heights[idx]) * stiffness;
            velocities[idx] += (force - velocities[idx] * damping) * dt;
            heights[idx] = Math.max(0, Math.min(1.12, heights[idx] + velocities[idx] * dt));
          }

          const h = heights[idx];
          if (h > maxRelief) maxRelief = h;

          // Socket recess
          ctx.fillStyle = '#07080B';
          ctx.beginPath();
          ctx.arc(bx, by, effRadius * 1.04, 0, Math.PI * 2);
          ctx.fill();

          const px = bx + (bx - cxBoard) * h * 0.04;
          const py = by - h * extrudeDepth + (by - cyBoard) * h * 0.015;

          // Draw 3D cylindrical shaft when extruded
          if (h > 0.02 && extrudeDepth > 1) {
            ctx.strokeStyle = darkShaftStyle;
            ctx.lineWidth = effRadius * 1.9;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(px, py);
            ctx.stroke();

            // Specular metallic flank along left-top of cylinder
            ctx.strokeStyle = highlightShaftStyle;
            ctx.lineWidth = Math.max(1, effRadius * 0.65);
            ctx.beginPath();
            ctx.moveTo(bx - effRadius * 0.25, by);
            ctx.lineTo(px - effRadius * 0.25, py);
            ctx.stroke();
          }

          // Pin head color blending from resting metallic gray into accent glow
          const mix = Math.max(0, Math.min(1, h * 1.15));
          const cr = Math.round(baseRgb.r + (accentRgb.r - baseRgb.r) * mix);
          const cg = Math.round(baseRgb.g + (accentRgb.g - baseRgb.g) * mix);
          const cb = Math.round(baseRgb.b + (accentRgb.b - baseRgb.b) * mix);

          const headR = effRadius * (0.94 + h * 0.14);
          ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
          ctx.beginPath();
          ctx.arc(px, py, headR, 0, Math.PI * 2);
          ctx.fill();

          // Top specular crescent
          ctx.fillStyle = `rgba(255, 255, 255, ${(0.18 + mix * 0.42).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(px - headR * 0.28, py - headR * 0.28, Math.max(0.8, headR * 0.28), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (peakRef.current) {
        const mm = (maxRelief * extrudeDepth).toFixed(1);
        peakRef.current.textContent = `RELIEF ${mm}px`;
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
      window.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [
    accentColor,
    autoWave,
    backgroundColor,
    cols,
    extrudeDepth,
    pinColor,
    pinRadius,
    reboundSpeed,
    rows,
  ]);

  return (
    <div
      ref={containerRef}
      className={`relative h-[380px] w-full overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] cursor-crosshair select-none touch-none ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      <div className="pointer-events-none absolute inset-x-3 top-2.5 flex items-center justify-between font-mono text-[10px]">
        <div className="flex items-center gap-1.5 rounded border border-[#1E2230] bg-[#0F1117]/90 px-2 py-0.5 text-[#9499A6]">
          <Grid3X3 className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
          <span>PIN MATRIX {cols}x{rows}</span>
        </div>
        <span
          ref={peakRef}
          className="rounded border border-[#1E2230] bg-[#0F1117]/90 px-2 py-0.5 tabular-nums"
          style={{ color: accentColor }}
        >
          RELIEF 0.0px
        </span>
      </div>

      <div className="pointer-events-none absolute inset-x-3 bottom-2.5 flex items-center justify-between font-mono text-[10px] text-[#636875]">
        <span>HOVER TO IMPRESS / CLICK TO STAMP</span>
        <span>3D CYLINDER ARRAY</span>
      </div>
    </div>
  );
};
