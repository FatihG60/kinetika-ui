import React, { useEffect, useRef, useState } from 'react';
import { hexToRgbBytes } from '../webgl/shaderUtils';

export interface DitherCursorProps {
  /** Radial influence radius of the halftone dither brush in CSS pixels */
  brushRadius?: number;
  /** Quantized Bayer pixel block size in CSS pixels */
  pixelSize?: number;
  /** Per-frame decay rate at 60Hz baseline (0.02 to 0.20) */
  decaySpeed?: number;
  /** Cobalt/accent color for mid-energy ordered dither pixels and reticle */
  accentColor?: string;
  /** Draw precision crosshair reticle directly at pointer position */
  showReticle?: boolean;
  /** Optional container ref scoping the cursor to a stage box */
  containerRef?: React.RefObject<HTMLElement | null>;
}

// Canonical 4x4 Bayer ordered dithering threshold matrix
const BAYER_4X4 = new Uint8Array([
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
]);

export const DitherCursor: React.FC<DitherCursorProps> = ({
  brushRadius = 44,
  pixelSize = 4,
  decaySpeed = 0.06,
  accentColor = '#3B82F6',
  showReticle = true,
  containerRef,
}) => {
  const [coarsePointer, setCoarsePointer] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const propsRef = useRef({
    brushRadius,
    decaySpeed,
    accentColor,
    showReticle,
  });
  propsRef.current = { brushRadius, decaySpeed, accentColor, showReticle };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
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
    const cell = Math.max(2, Math.min(14, Math.round(Number.isFinite(pixelSize) ? pixelSize : 4)));

    const motionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReduced = Boolean(motionQuery?.matches);

    let width = targetContainer ? Math.max(1, targetContainer.clientWidth) : window.innerWidth;
    let height = targetContainer ? Math.max(1, targetContainer.clientHeight) : window.innerHeight;
    let cols = 1;
    let rows = 1;
    let field = new Float32Array(1);
    let hasEnergy = false;

    const syncSize = () => {
      if (targetContainer) {
        const rect = targetContainer.getBoundingClientRect();
        width = Math.max(1, Math.floor(rect.width));
        height = Math.max(1, Math.floor(rect.height));
      } else {
        width = Math.max(1, window.innerWidth);
        height = Math.max(1, window.innerHeight);
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.max(1, Math.ceil(width / cell));
      rows = Math.max(1, Math.ceil(height / cell));
      field = new Float32Array(cols * rows);
      hasEnergy = false;
    };

    syncSize();
    const ro = targetContainer ? new ResizeObserver(syncSize) : null;
    if (ro && targetContainer) ro.observe(targetContainer);
    if (!targetContainer) window.addEventListener('resize', syncSize);

    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      lastX: width * 0.5,
      lastY: height * 0.5,
      inside: false,
      initialized: false,
    };

    const toLocal = (clientX: number, clientY: number) => {
      if (!targetContainer) return { x: clientX, y: clientY };
      const rect = targetContainer.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const stampBrush = (cx: number, cy: number, radiusPx: number, boost = 1) => {
      if (isReduced) return;
      const r = Math.max(12, radiusPx);
      const minCol = Math.max(0, Math.floor((cx - r) / cell));
      const maxCol = Math.min(cols - 1, Math.ceil((cx + r) / cell));
      const minRow = Math.max(0, Math.floor((cy - r) / cell));
      const maxRow = Math.min(rows - 1, Math.ceil((cy + r) / cell));

      for (let row = minRow; row <= maxRow; row += 1) {
        const py = row * cell + cell * 0.5;
        for (let col = minCol; col <= maxCol; col += 1) {
          const px = col * cell + cell * 0.5;
          const dist = Math.hypot(px - cx, py - cy);
          if (dist < r) {
            const norm = 1 - dist / r;
            const energy = Math.min(1, norm * norm * boost);
            const idx = row * cols + col;
            if (energy > field[idx]) {
              field[idx] = energy;
              hasEnergy = true;
            }
          }
        }
      }
    };

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden) return;

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));

      ctx.clearRect(0, 0, width, height);

      const safeDecay = Number.isFinite(propsRef.current.decaySpeed)
        ? Math.max(0.01, Math.min(0.35, propsRef.current.decaySpeed))
        : 0.06;
      const decayPerSec = safeDecay * 60;
      const [ar, ag, ab] = hexToRgbBytes(propsRef.current.accentColor, [59, 130, 246]);

      let activeCells = false;
      const block = cell >= 4 ? cell - 0.5 : cell;

      if (!isReduced && hasEnergy) {
        for (let row = 0; row < rows; row += 1) {
          const bRow = (row & 3) << 2;
          const y = row * cell;
          for (let col = 0; col < cols; col += 1) {
            const idx = row * cols + col;
            const prev = field[idx];
            if (prev <= 0) continue;

            const next = Math.max(0, prev - decayPerSec * dt);
            field[idx] = next;
            if (next <= 0.005) {
              field[idx] = 0;
              continue;
            }
            activeCells = true;

            const threshold = (BAYER_4X4[bRow | (col & 3)] + 0.5) / 16;
            if (next <= threshold) continue;

            if (next > 0.72) {
              const t = (next - 0.72) / 0.28;
              const r = Math.round(ar + (236 - ar) * t * 0.85);
              const g = Math.round(ag + (238 - ag) * t * 0.85);
              const b = Math.round(ab + (242 - ab) * t * 0.85);
              ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
            } else if (next > 0.34) {
              ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, 0.92)`;
            } else {
              const mr = Math.round(32 + (ar - 32) * 0.45);
              const mg = Math.round(38 + (ag - 38) * 0.45);
              const mb = Math.round(54 + (ab - 54) * 0.45);
              ctx.fillStyle = `rgba(${mr}, ${mg}, ${mb}, 0.82)`;
            }

            ctx.fillRect(col * cell, y, block, block);
          }
        }
        hasEnergy = activeCells;
      }

      if (propsRef.current.showReticle && pointer.inside) {
        const px = Math.round(pointer.x);
        const py = Math.round(pointer.y);
        const half = 6;
        const arm = 3;

        ctx.strokeStyle = propsRef.current.accentColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        // Top-left corner bracket
        ctx.moveTo(px - half, py - half + arm);
        ctx.lineTo(px - half, py - half);
        ctx.lineTo(px - half + arm, py - half);
        // Top-right corner bracket
        ctx.moveTo(px + half - arm, py - half);
        ctx.lineTo(px + half, py - half);
        ctx.lineTo(px + half, py - half + arm);
        // Bottom-right corner bracket
        ctx.moveTo(px + half, py + half - arm);
        ctx.lineTo(px + half, py + half);
        ctx.lineTo(px + half - arm, py + half);
        // Bottom-left corner bracket
        ctx.moveTo(px - half + arm, py + half);
        ctx.lineTo(px - half, py + half);
        ctx.lineTo(px - half, py + half - arm);
        ctx.stroke();

        ctx.fillStyle = '#ECEEF2';
        ctx.fillRect(px - 1, py - 1, 2, 2);
      }

      if ((hasEnergy || pointer.inside) && !document.hidden && !disposed) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const scheduleFrame = () => {
      if (disposed || document.hidden || rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(renderFrame);
    };

    const onPointerMove = (e: Event) => {
      const pe = e as PointerEvent;
      if (!Number.isFinite(pe.clientX) || !Number.isFinite(pe.clientY)) return;
      const pt = toLocal(pe.clientX, pe.clientY);
      const r = Number.isFinite(propsRef.current.brushRadius) ? propsRef.current.brushRadius : 44;

      if (!pointer.initialized) {
        pointer.x = pt.x;
        pointer.y = pt.y;
        pointer.lastX = pt.x;
        pointer.lastY = pt.y;
        pointer.initialized = true;
        pointer.inside = true;
        stampBrush(pt.x, pt.y, r, 0.9);
        scheduleFrame();
        return;
      }

      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.inside = true;

      if (!isReduced) {
        const dx = pt.x - pointer.lastX;
        const dy = pt.y - pointer.lastY;
        const dist = Math.hypot(dx, dy);
        const stride = Math.max(cell * 0.75, 4);
        const steps = Math.max(1, Math.min(18, Math.ceil(dist / stride)));
        for (let s = 1; s <= steps; s += 1) {
          const t = s / steps;
          stampBrush(pointer.lastX + dx * t, pointer.lastY + dy * t, r, 0.96);
        }
      }

      pointer.lastX = pt.x;
      pointer.lastY = pt.y;
      scheduleFrame();
    };

    const onPointerDown = (e: Event) => {
      const pe = e as PointerEvent;
      if (!Number.isFinite(pe.clientX) || !Number.isFinite(pe.clientY)) return;
      const pt = toLocal(pe.clientX, pe.clientY);
      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.inside = true;
      const r = Number.isFinite(propsRef.current.brushRadius) ? propsRef.current.brushRadius : 44;
      stampBrush(pt.x, pt.y, r * 1.4, 1.0);
      scheduleFrame();
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      pointer.initialized = false;
      scheduleFrame();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (hasEnergy || pointer.inside) {
        scheduleFrame();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReduced = e.matches;
      if (isReduced) {
        field.fill(0);
        hasEnergy = false;
        scheduleFrame();
      }
    };

    listenTarget.addEventListener('pointermove', onPointerMove);
    listenTarget.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery?.addEventListener('change', onMotionChange);
    if (targetContainer) {
      targetContainer.addEventListener('pointerleave', onPointerLeave);
    }

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro?.disconnect();
      if (!targetContainer) window.removeEventListener('resize', syncSize);
      listenTarget.removeEventListener('pointermove', onPointerMove);
      listenTarget.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery?.removeEventListener('change', onMotionChange);
      if (targetContainer) {
        targetContainer.removeEventListener('pointerleave', onPointerLeave);
      }
    };
  }, [coarsePointer, containerRef, pixelSize]);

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
