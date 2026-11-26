import React, { useEffect, useRef } from 'react';
import { hexToRgbBytes } from '../webgl/shaderUtils';

export interface TopographicLinesProps {
  /** Number of elevation contour levels across the heightfield */
  levels?: number;
  /** Heightfield undulation speed multiplier */
  speed?: number;
  /** Terrain spatial scale multiplier */
  lineScale?: number;
  /** Base topographic contour stroke color */
  lineColor?: string;
  /** Index contour, summit, and pointer peak accent color */
  accentColor?: string;
  /** Opaque canvas background substrate color */
  backgroundColor?: string;
  /** Enable interactive pointer elevation dome and click ridge pulse */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function interpT(v1: number, v2: number, threshold: number): number {
  const denom = v2 - v1;
  if (Math.abs(denom) < 1e-6) return 0.5;
  const t = (threshold - v1) / denom;
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

export const TopographicLines: React.FC<TopographicLinesProps> = ({
  levels = 12,
  speed = 0.6,
  lineScale = 1.0,
  lineColor = '#2A2F40',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTriggerRef = useRef<(() => void) | null>(null);

  const propsRef = useRef({
    levels,
    speed,
    lineScale,
    lineColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    levels,
    speed,
    lineScale,
    lineColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    renderTriggerRef.current?.();
  }, [
    levels,
    speed,
    lineScale,
    lineColor,
    accentColor,
    backgroundColor,
    interactive,
  ]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let disposed = false;
    let rafId = 0;
    let width = Math.max(1, container.clientWidth || 640);
    let height = Math.max(1, container.clientHeight || 360);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let elapsed = 1.8;

    let fieldBuffer = new Float32Array(0);

    const pointer = {
      targetX: width * 0.5,
      targetY: height * 0.5,
      x: width * 0.5,
      y: height * 0.5,
      inside: false,
      energy: 0,
      pulseActive: false,
      pulseRadius: 0,
      pulseStrength: 0,
      pulseX: width * 0.5,
      pulseY: height * 0.5,
    };

    const motionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReducedMotion = Boolean(motionQuery?.matches);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const nextW = rect.width > 0 ? Math.floor(rect.width) : container.clientWidth || 640;
      const nextH = rect.height > 0 ? Math.floor(rect.height) : container.clientHeight || 360;
      width = Math.max(1, finiteOr(nextW, 640));
      height = Math.max(1, finiteOr(nextH, 360));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    let lastTime = performance.now();

    const renderFrame = (dt: number) => {
      const cur = propsRef.current;
      const levelCount = Math.max(4, Math.min(28, Math.round(finiteOr(cur.levels, 12))));
      const spd = Math.max(0, Math.min(4, finiteOr(cur.speed, 0.6)));
      const scale = Math.max(0.35, Math.min(3, finiteOr(cur.lineScale, 1.0)));
      const activeInteractive = Boolean(cur.interactive);

      const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
      const [lnR, lnG, lnB] = hexToRgbBytes(cur.lineColor, [42, 47, 64]);
      const [acR, acG, acB] = hexToRgbBytes(cur.accentColor, [59, 130, 246]);

      if (!isReducedMotion) {
        elapsed += dt * spd;
        const smooth = 1 - Math.exp(-8 * Math.max(dt, 0.001));
        const targetEnergy = activeInteractive && pointer.inside ? 1 : 0;
        pointer.energy += (targetEnergy - pointer.energy) * smooth;
        if (activeInteractive && pointer.inside) {
          pointer.x += (pointer.targetX - pointer.x) * smooth;
          pointer.y += (pointer.targetY - pointer.y) * smooth;
        }
        if (pointer.pulseActive) {
          pointer.pulseRadius += dt * 280;
          pointer.pulseStrength *= Math.exp(-2.6 * dt);
          if (pointer.pulseStrength < 0.015) {
            pointer.pulseActive = false;
            pointer.pulseStrength = 0;
          }
        }
      } else {
        pointer.energy = activeInteractive && pointer.inside ? 1 : 0;
        if (activeInteractive && pointer.inside) {
          pointer.x = pointer.targetX;
          pointer.y = pointer.targetY;
        }
        pointer.pulseActive = false;
        pointer.pulseStrength = 0;
      }

      // 1. Opaque backdrop
      ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
      ctx.fillRect(0, 0, width, height);

      // Subtle atmospheric peak glow under pointer dome
      if (activeInteractive && pointer.energy > 0.02) {
        const domeGlow = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          170,
        );
        domeGlow.addColorStop(0, `rgba(${acR}, ${acG}, ${acB}, ${(pointer.energy * 0.1).toFixed(3)})`);
        domeGlow.addColorStop(0.5, `rgba(${acR}, ${acG}, ${acB}, ${(pointer.energy * 0.03).toFixed(3)})`);
        domeGlow.addColorStop(1, `rgba(${acR}, ${acG}, ${acB}, 0)`);
        ctx.fillStyle = domeGlow;
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Sample procedural 2D heightfield onto marching-squares grid
      const cellSize = 11;
      const cols = Math.max(2, Math.ceil(width / cellSize));
      const rows = Math.max(2, Math.ceil(height / cellSize));
      const stride = cols + 1;
      const needed = stride * (rows + 1);
      if (fieldBuffer.length < needed) {
        fieldBuffer = new Float32Array(needed);
      }

      const invSpan = scale / 260;
      const t = elapsed;
      const hasDome = activeInteractive && pointer.energy > 0.01;
      const domeSigmaSq2 = 2 * 86 * 86;
      const domeAmp = 0.44 * pointer.energy;
      const hasPulse = pointer.pulseActive && pointer.pulseStrength > 0.015;

      for (let r = 0; r <= rows; r += 1) {
        const py = r * cellSize;
        const ny = py * invSpan;
        const rowOffset = r * stride;

        for (let c = 0; c <= cols; c += 1) {
          const px = c * cellSize;
          const nx = px * invSpan;

          const wx = nx + 0.36 * Math.sin(ny * 1.45 + t * 0.44);
          const wy = ny + 0.36 * Math.cos(nx * 1.32 - t * 0.37);

          const v1 = Math.sin(wx * 2.05 + t * 0.34) * Math.cos(wy * 1.88 - t * 0.28);
          const v2 = 0.56 * Math.sin(wx * 3.15 - wy * 2.55 + t * 0.52);
          const v3 = 0.32 * Math.cos(Math.hypot(wx - 1.15, wy - 0.85) * 3.1 - t * 0.42);
          let h = (v1 + v2 + v3 + 1.88) / 3.76;

          if (hasDome) {
            const dx = px - pointer.x;
            const dy = py - pointer.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < 68000) {
              h += domeAmp * Math.exp(-dSq / domeSigmaSq2);
            }
          }

          if (hasPulse) {
            const pdx = px - pointer.pulseX;
            const pdy = py - pointer.pulseY;
            const dist = Math.hypot(pdx, pdy);
            const ringDelta = dist - pointer.pulseRadius;
            if (Math.abs(ringDelta) < 58) {
              h += Math.cos((ringDelta / 58) * Math.PI * 0.5) * 0.2 * pointer.pulseStrength;
            }
          }

          fieldBuffer[rowOffset + c] = h;
        }
      }

      // 3. Extract and stroke contour isolines via Marching Squares
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const minVal = 0.14;
      const maxVal = 1.24;
      const extraSummitLevels = hasDome ? 4 : 0;
      const totalDraws = levelCount + extraSummitLevels;

      for (let lvl = 0; lvl < totalDraws; lvl += 1) {
        const isSummitRing = lvl >= levelCount;
        const normT = isSummitRing
          ? 0.88 + ((lvl - levelCount + 1) / (extraSummitLevels + 1)) * 0.34
          : (lvl + 0.5) / levelCount;
        const threshold = isSummitRing ? 0.84 + (lvl - levelCount) * 0.08 : minVal + normT * 0.72;
        if (threshold > maxVal) continue;

        const isIndexContour = !isSummitRing && lvl % 4 === 0;
        const accentMix = isSummitRing
          ? 0.92
          : isIndexContour
            ? 0.48
            : Math.max(0, (normT - 0.55) * 0.55);

        const rCol = Math.round(lnR + (acR - lnR) * accentMix);
        const gCol = Math.round(lnG + (acG - lnG) * accentMix);
        const bCol = Math.round(lnB + (acB - lnB) * accentMix);

        const alpha = isSummitRing
          ? Math.min(0.92, pointer.energy * 0.88)
          : isIndexContour
            ? 0.72
            : 0.34 + normT * 0.24;
        if (alpha < 0.02) continue;

        ctx.strokeStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = isSummitRing ? 1.35 : isIndexContour ? 1.3 : 0.82;
        ctx.beginPath();

        for (let r = 0; r < rows; r += 1) {
          const y0 = r * cellSize;
          const y1 = y0 + cellSize;
          const row0 = r * stride;
          const row1 = row0 + stride;

          for (let c = 0; c < cols; c += 1) {
            const va = fieldBuffer[row0 + c];
            const vb = fieldBuffer[row0 + c + 1];
            const vc = fieldBuffer[row1 + c + 1];
            const vd = fieldBuffer[row1 + c];

            const mask =
              (va >= threshold ? 8 : 0) |
              (vb >= threshold ? 4 : 0) |
              (vc >= threshold ? 2 : 0) |
              (vd >= threshold ? 1 : 0);

            if (mask === 0 || mask === 15) continue;

            const x0 = c * cellSize;
            const x1 = x0 + cellSize;

            // Edge coordinates computed lazily per active cell
            const topX = x0 + cellSize * interpT(va, vb, threshold);
            const rightY = y0 + cellSize * interpT(vb, vc, threshold);
            const bottomX = x0 + cellSize * interpT(vd, vc, threshold);
            const leftY = y0 + cellSize * interpT(va, vd, threshold);

            switch (mask) {
              case 1:
              case 14:
                ctx.moveTo(x0, leftY);
                ctx.lineTo(bottomX, y1);
                break;
              case 2:
              case 13:
                ctx.moveTo(bottomX, y1);
                ctx.lineTo(x1, rightY);
                break;
              case 3:
              case 12:
                ctx.moveTo(x0, leftY);
                ctx.lineTo(x1, rightY);
                break;
              case 4:
              case 11:
                ctx.moveTo(topX, y0);
                ctx.lineTo(x1, rightY);
                break;
              case 5: {
                const center = (va + vb + vc + vd) * 0.25;
                if (center >= threshold) {
                  ctx.moveTo(x0, leftY);
                  ctx.lineTo(topX, y0);
                  ctx.moveTo(bottomX, y1);
                  ctx.lineTo(x1, rightY);
                } else {
                  ctx.moveTo(topX, y0);
                  ctx.lineTo(x1, rightY);
                  ctx.moveTo(x0, leftY);
                  ctx.lineTo(bottomX, y1);
                }
                break;
              }
              case 6:
              case 9:
                ctx.moveTo(topX, y0);
                ctx.lineTo(bottomX, y1);
                break;
              case 7:
              case 8:
                ctx.moveTo(x0, leftY);
                ctx.lineTo(topX, y0);
                break;
              case 10: {
                const center = (va + vb + vc + vd) * 0.25;
                if (center >= threshold) {
                  ctx.moveTo(topX, y0);
                  ctx.lineTo(x1, rightY);
                  ctx.moveTo(x0, leftY);
                  ctx.lineTo(bottomX, y1);
                } else {
                  ctx.moveTo(x0, leftY);
                  ctx.lineTo(topX, y0);
                  ctx.moveTo(bottomX, y1);
                  ctx.lineTo(x1, rightY);
                }
                break;
              }
              default:
                break;
            }
          }
        }

        ctx.stroke();
      }

      // 4. Precision survey datum crosshair at pointer peak
      if (activeInteractive && pointer.energy > 0.05) {
        const a = pointer.energy * 0.72;
        ctx.strokeStyle = `rgba(${acR}, ${acG}, ${acB}, ${a.toFixed(3)})`;
        ctx.lineWidth = 1;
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
      }
    };

    const cancelLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden) return;
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = isReducedMotion
        ? 0
        : Math.max(0, Math.min(finiteOr(rawDt, 0.016), 0.05));

      renderFrame(dt);

      if (!isReducedMotion && !document.hidden && !disposed) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const requestDraw = () => {
      if (disposed || document.hidden) return;
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    renderTriggerRef.current = requestDraw;

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      if (!Number.isFinite(px) || !Number.isFinite(py)) return;
      pointer.targetX = px;
      pointer.targetY = py;
      if (!pointer.inside) {
        pointer.x = px;
        pointer.y = py;
      }
      pointer.inside = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!propsRef.current.interactive) return;
      updatePointer(e.clientX, e.clientY);
      if (isReducedMotion) requestDraw();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!propsRef.current.interactive) return;
      updatePointer(e.clientX, e.clientY);
      if (!isReducedMotion) {
        pointer.pulseActive = true;
        pointer.pulseRadius = 6;
        pointer.pulseStrength = 1;
        pointer.pulseX = pointer.targetX;
        pointer.pulseY = pointer.targetY;
      }
      requestDraw();
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      if (isReducedMotion) requestDraw();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        cancelLoop();
      } else {
        lastTime = performance.now();
        requestDraw();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReducedMotion = e.matches;
      cancelLoop();
      requestDraw();
    };

    const ro = new ResizeObserver(() => {
      syncSize();
      if (isReducedMotion) requestDraw();
    });
    ro.observe(container);

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery?.addEventListener('change', onMotionChange);

    renderFrame(0);
    if (!isReducedMotion && !document.hidden) {
      requestDraw();
    }

    return () => {
      disposed = true;
      renderTriggerRef.current = null;
      cancelLoop();
      ro.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery?.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden bg-[#0A0B0E] select-none ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};
