import React, { useEffect, useRef, useState } from 'react';

export interface PixelMagnetCursorProps {
  /** Lattice cell pitch in CSS pixels */
  cellSize?: number;
  /** Radius around pointer where pixel cells magnetically attract and illuminate */
  magnetRadius?: number;
  /** Magnetic pull strength pulling cells toward the pointer (0.05 to 0.65) */
  pullStrength?: number;
  /** Thermal wake decay speed per frame (0.02 to 0.25) */
  decaySpeed?: number;
  /** Trigger an expanding quantized lattice ripple when clicking */
  clickRipple?: boolean;
  /** Dormant pixel cell color */
  baseColor?: string;
  /** Active illuminated cell and reticle color */
  accentColor?: string;
  /** Draw crisp crosshair reticle directly at pointer location */
  showReticle?: boolean;
  /** Optional container ref scoping the lattice to a stage element */
  containerRef?: React.RefObject<HTMLElement | null>;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

interface RippleWave {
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
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return { r, g, b };
  }
  return fallback;
}

export const PixelMagnetCursor: React.FC<PixelMagnetCursorProps> = ({
  cellSize = 20,
  magnetRadius = 110,
  pullStrength = 0.28,
  decaySpeed = 0.08,
  clickRipple = true,
  baseColor = '#1E2433',
  accentColor = '#3B82F6',
  showReticle = true,
  containerRef,
}) => {
  const [coarsePointer, setCoarsePointer] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    setCoarsePointer(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setCoarsePointer(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (coarsePointer) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const targetContainer = containerRef?.current ?? null;
    const listenTarget: HTMLElement | Window = targetContainer ?? window;

    const baseRgb = parseHexRgb(baseColor, { r: 30, g: 36, b: 51 });
    const accentRgb = parseHexRgb(accentColor, { r: 59, g: 130, b: 246 });

    const pitch = Math.max(12, Math.round(cellSize));
    let width = targetContainer ? targetContainer.clientWidth : window.innerWidth;
    let height = targetContainer ? targetContainer.clientHeight : window.innerHeight;
    let cols = 1;
    let rows = 1;
    let heat = new Float32Array(1);

    const syncSize = () => {
      if (targetContainer) {
        const rect = targetContainer.getBoundingClientRect();
        width = Math.max(1, Math.floor(rect.width));
        height = Math.max(1, Math.floor(rect.height));
      } else {
        width = window.innerWidth;
        height = window.innerHeight;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.max(1, Math.ceil(width / pitch));
      rows = Math.max(1, Math.ceil(height / pitch));
      heat = new Float32Array(cols * rows);
    };

    syncSize();
    const ro = targetContainer ? new ResizeObserver(syncSize) : null;
    if (ro && targetContainer) ro.observe(targetContainer);
    if (!targetContainer) window.addEventListener('resize', syncSize);

    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      inside: false,
    };
    const ripples: RippleWave[] = [];

    const toLocal = (clientX: number, clientY: number) => {
      if (!targetContainer) return { x: clientX, y: clientY };
      const rect = targetContainer.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const onPointerMove = (e: Event) => {
      const pe = e as PointerEvent;
      const pt = toLocal(pe.clientX, pe.clientY);
      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.inside = true;
    };

    const onPointerDown = (e: Event) => {
      if (!clickRipple) return;
      const pe = e as PointerEvent;
      const pt = toLocal(pe.clientX, pe.clientY);
      ripples.push({ x: pt.x, y: pt.y, radius: 6, alpha: 1 });
    };

    const onPointerLeave = () => {
      pointer.inside = false;
    };

    listenTarget.addEventListener('pointermove', onPointerMove);
    listenTarget.addEventListener('pointerdown', onPointerDown);
    if (targetContainer) {
      targetContainer.addEventListener('pointerleave', onPointerLeave);
    }

    let rafId = 0;
    const radius = Math.max(24, magnetRadius);

    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);

      // Advance click ripple rings
      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        ripples[i].radius += 5.5;
        ripples[i].alpha -= 0.032;
        if (ripples[i].alpha <= 0) {
          ripples.splice(i, 1);
        }
      }

      const baseSquare = Math.max(2, pitch * 0.22);

      for (let row = 0; row < rows; row += 1) {
        const cy = row * pitch + pitch * 0.5;
        for (let col = 0; col < cols; col += 1) {
          const cx = col * pitch + pitch * 0.5;
          const idx = row * cols + col;

          let targetHeat = 0;
          let shiftX = 0;
          let shiftY = 0;

          if (pointer.inside) {
            const dx = pointer.x - cx;
            const dy = pointer.y - cy;
            const dist = Math.hypot(dx, dy);
            if (dist < radius) {
              const norm = 1 - dist / radius;
              const eased = norm * norm;
              targetHeat = Math.max(targetHeat, eased);
              shiftX = dx * eased * pullStrength;
              shiftY = dy * eased * pullStrength;
            }
          }

          for (let w = 0; w < ripples.length; w += 1) {
            const rp = ripples[w];
            const dist = Math.hypot(cx - rp.x, cy - rp.y);
            const band = Math.abs(dist - rp.radius);
            if (band < 26) {
              const waveEnergy = (1 - band / 26) * rp.alpha;
              targetHeat = Math.max(targetHeat, waveEnergy);
            }
          }

          if (targetHeat > heat[idx]) {
            heat[idx] = targetHeat;
          } else {
            heat[idx] = Math.max(0, heat[idx] - decaySpeed);
          }

          const h = heat[idx];
          const size = baseSquare + h * (pitch * 0.34);
          const r = Math.round(baseRgb.r + (accentRgb.r - baseRgb.r) * h);
          const g = Math.round(baseRgb.g + (accentRgb.g - baseRgb.g) * h);
          const b = Math.round(baseRgb.b + (accentRgb.b - baseRgb.b) * h);
          const alpha = 0.25 + h * 0.72;

          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
          ctx.fillRect(cx + shiftX - size * 0.5, cy + shiftY - size * 0.5, size, size);
        }
      }

      if (showReticle && pointer.inside) {
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pointer.x - 8, pointer.y);
        ctx.lineTo(pointer.x - 3, pointer.y);
        ctx.moveTo(pointer.x + 3, pointer.y);
        ctx.lineTo(pointer.x + 8, pointer.y);
        ctx.moveTo(pointer.x, pointer.y - 8);
        ctx.lineTo(pointer.x, pointer.y - 3);
        ctx.moveTo(pointer.x, pointer.y + 3);
        ctx.lineTo(pointer.x, pointer.y + 8);
        ctx.stroke();

        ctx.fillStyle = '#ECEEF2';
        ctx.fillRect(pointer.x - 1.5, pointer.y - 1.5, 3, 3);
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      if (!targetContainer) window.removeEventListener('resize', syncSize);
      listenTarget.removeEventListener('pointermove', onPointerMove);
      listenTarget.removeEventListener('pointerdown', onPointerDown);
      if (targetContainer) {
        targetContainer.removeEventListener('pointerleave', onPointerLeave);
      }
    };
  }, [
    coarsePointer,
    containerRef,
    cellSize,
    magnetRadius,
    pullStrength,
    decaySpeed,
    clickRipple,
    baseColor,
    accentColor,
    showReticle,
  ]);

  if (coarsePointer) return null;

  const positioningClass = containerRef ? 'absolute inset-0' : 'fixed inset-0';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none z-30 overflow-hidden ${positioningClass}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};
