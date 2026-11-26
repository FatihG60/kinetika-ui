import React, { useEffect, useRef } from 'react';

export interface PerspectiveGridProps {
  /** Base perspective grid line hex color */
  gridColor?: string;
  /** Accent color for horizon glow and traveling signal pulses */
  accentColor?: string;
  /** Background surface fill color */
  backgroundColor?: string;
  /** Forward grid scroll velocity multiplier */
  speed?: number;
  /** Number of vertical perspective rails across the width */
  density?: number;
  /** Normalized vertical position of the vanishing horizon (0.25 to 0.7) */
  horizonY?: number;
  /** Number of active traveling signal pulses along grid rails */
  pulseCount?: number;
  /** Mirror ceiling grid above the horizon */
  dualPlane?: boolean;
  /** Enable pointer-driven camera vanishing-point parallax */
  interactive?: boolean;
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
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return { r, g, b };
  }
  return fallback;
}

export const PerspectiveGrid: React.FC<PerspectiveGridProps> = ({
  gridColor = '#262D40',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  speed = 1.0,
  density = 18,
  horizonY = 0.42,
  pulseCount = 6,
  dualPlane = false,
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    const gridRgb = parseHexRgb(gridColor, { r: 38, g: 45, b: 64 });
    const accentRgb = parseHexRgb(accentColor, { r: 59, g: 130, b: 246 });

    let width = container.clientWidth || 640;
    let height = container.clientHeight || 360;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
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

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const camera = {
      nx: 0,
      ny: 0,
      targetNx: 0,
      targetNy: 0,
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      camera.targetNx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      camera.targetNy = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const onPointerLeave = () => {
      camera.targetNx = 0;
      camera.targetNy = 0;
    };

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const pulses = Array.from({ length: Math.max(0, Math.round(pulseCount)) }, (_, idx) => ({
      railOffset: ((idx * 7 + 3) % Math.max(4, density)) - Math.floor(density / 2),
      zPhase: (idx / Math.max(1, pulseCount)) % 1,
      speedScale: 0.7 + ((idx * 3) % 5) * 0.14,
      upper: idx % 2 === 1,
    }));

    let rafId = 0;
    let scrollPhase = 0;
    let lastTime = performance.now();

    const railCount = Math.max(6, Math.round(density));
    const depthLines = 18;

    const drawPlane = (
      vpX: number,
      vpY: number,
      planeHeight: number,
      direction: 1 | -1,
    ) => {
      if (planeHeight <= 4) return;
      const spreadWidth = width * 2.2;

      // Converging radial perspective rails
      for (let i = -railCount; i <= railCount; i += 1) {
        const norm = i / railCount;
        const farX = vpX + norm * width * 0.06;
        const nearX = vpX + norm * spreadWidth;
        const nearY = vpY + direction * planeHeight;

        const edgeAlpha = 1 - Math.min(0.85, Math.abs(norm) * 0.75);
        ctx.strokeStyle = `rgba(${gridRgb.r}, ${gridRgb.g}, ${gridRgb.b}, ${(edgeAlpha * 0.75).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(farX, vpY);
        ctx.lineTo(nearX, nearY);
        ctx.stroke();
      }

      // Scrolling horizontal depth lines using quadratic perspective spacing
      for (let d = 0; d < depthLines; d += 1) {
        const rawT = Math.max(0, Math.min(1, (d / depthLines + scrollPhase) % 1));
        const zFactor = Math.pow(rawT, 2.35);
        const y = vpY + direction * zFactor * planeHeight;
        const alpha = Math.min(0.9, zFactor * 0.95);

        ctx.strokeStyle = `rgba(${gridRgb.r}, ${gridRgb.g}, ${gridRgb.b}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 0.75 + zFactor * 0.75;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Luminous signal pulses gliding along rails toward the camera
      for (let p = 0; p < pulses.length; p += 1) {
        const pulse = pulses[p];
        if (direction === -1 && !pulse.upper) continue;
        if (direction === 1 && dualPlane && pulse.upper) continue;

        const safePhase = Math.max(0, Math.min(1, pulse.zPhase));
        const zHead = Math.pow(safePhase, 2.35);
        const zTail = Math.pow(Math.max(0, safePhase - 0.14), 2.35);
        const norm = pulse.railOffset / railCount;
        const farX = vpX + norm * width * 0.06;
        const nearX = vpX + norm * spreadWidth;

        const x1 = farX + (nearX - farX) * zTail;
        const y1 = vpY + direction * zTail * planeHeight;
        const x2 = farX + (nearX - farX) * zHead;
        const y2 = vpY + direction * zHead * planeHeight;

        if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(x2) || !Number.isFinite(y2)) {
          continue;
        }

        const grad = ctx.createLinearGradient(x1, y1, x2, y2);
        grad.addColorStop(0, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0)`);
        grad.addColorStop(1, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${Math.min(1, zHead * 1.15).toFixed(3)})`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4 + zHead * 1.6;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.fillStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${Math.min(1, zHead * 1.2).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x2, y2, 1.4 + zHead * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const renderFrame = (now: number) => {
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      camera.nx += (camera.targetNx - camera.nx) * 0.08;
      camera.ny += (camera.targetNy - camera.ny) * 0.08;

      if (!document.hidden && !reducedMotion) {
        scrollPhase = (scrollPhase + dt * speed * 0.32) % 1;
        for (let i = 0; i < pulses.length; i += 1) {
          pulses[i].zPhase = (pulses[i].zPhase + dt * speed * 0.42 * pulses[i].speedScale) % 1;
        }
      }

      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);

      const vpX = width * 0.5 + camera.nx * (width * 0.09);
      const vpY = height * horizonY + camera.ny * (height * 0.06);

      // Subtle horizon glow band
      const horizonGlow = ctx.createLinearGradient(0, vpY - 42, 0, vpY + 54);
      horizonGlow.addColorStop(0, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0)`);
      horizonGlow.addColorStop(0.5, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.16)`);
      horizonGlow.addColorStop(1, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0)`);
      ctx.fillStyle = horizonGlow;
      ctx.fillRect(0, vpY - 42, width, 96);

      drawPlane(vpX, vpY, height - vpY, 1);
      if (dualPlane) {
        drawPlane(vpX, vpY, vpY, -1);
      }

      // Crisp horizon hairline
      ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.42)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, vpY);
      ctx.lineTo(width, vpY);
      ctx.stroke();

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [gridColor, accentColor, backgroundColor, speed, density, horizonY, pulseCount, dualPlane, interactive]);

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden ${className}`}
      style={{ backgroundColor }}
    >
      <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />
    </div>
  );
};
