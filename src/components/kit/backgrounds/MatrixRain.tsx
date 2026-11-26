import React, { useEffect, useRef } from 'react';
import { hexToRgbBytes } from '../webgl/shaderUtils';

export interface MatrixRainProps {
  /** Monospace telemetry glyph size in CSS pixels */
  fontSize?: number;
  /** Vertical stream fall speed multiplier */
  fallSpeed?: number;
  /** Active column density ratio (0.25 to 1.0) */
  density?: number;
  /** Glyph character pool used across vertical streams */
  charset?: string;
  /** Trailing stream body glyph color */
  trailColor?: string;
  /** Luminous leading head glyph and wake highlight color */
  accentColor?: string;
  /** Deep canvas background fill color */
  backgroundColor?: string;
  /** Enable pointer wake illumination and local glyph scrambling */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

interface GlyphColumn {
  rank: number;
  headRow: number;
  speed: number;
  trailLen: number;
  cooldown: number;
  phaseOffset: number;
  glyphSeed: number;
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function createColumn(rowCount: number, index: number): GlyphColumn {
  // Deterministic stratified rank spread so density changes toggle columns evenly
  const rank = ((index * 0.61803398875) % 1 + Math.random() * 0.14) % 1;
  const trailLen = 8 + Math.floor(Math.random() * 14);
  return {
    rank,
    headRow: Math.random() * (rowCount + trailLen) - trailLen * 0.4,
    speed: 6.5 + Math.random() * 10.5,
    trailLen,
    cooldown: 0,
    phaseOffset: Math.random() * 100,
    glyphSeed: Math.floor(Math.random() * 65535),
  };
}

export const MatrixRain: React.FC<MatrixRainProps> = ({
  fontSize = 14,
  fallSpeed = 1.0,
  density = 0.75,
  charset = '0123456789ABCDEF+-/*:=<>{}[]',
  trailColor = '#3B82F6',
  accentColor = '#ECEEF2',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTriggerRef = useRef<(() => void) | null>(null);

  const propsRef = useRef({
    fontSize,
    fallSpeed,
    density,
    charset,
    trailColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    fontSize,
    fallSpeed,
    density,
    charset,
    trailColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    renderTriggerRef.current?.();
  }, [
    fontSize,
    fallSpeed,
    density,
    charset,
    trailColor,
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
    let elapsed = 0;

    const columns: GlyphColumn[] = [];

    const pointer = {
      targetX: width * 0.5,
      targetY: height * 0.5,
      x: width * 0.5,
      y: height * 0.5,
      inside: false,
      energy: 0,
      pulse: 0,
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
      const fSize = Math.max(8, Math.min(32, Math.round(finiteOr(cur.fontSize, 14))));
      const speedMul = Math.max(0.1, Math.min(4, finiteOr(cur.fallSpeed, 1.0)));
      const activeDensity = Math.max(0.1, Math.min(1, finiteOr(cur.density, 0.75)));
      const rawPool = typeof cur.charset === 'string' && cur.charset.trim().length >= 2
        ? cur.charset.trim()
        : '0123456789ABCDEF+-/*:=<>{}[]';
      const activeInteractive = Boolean(cur.interactive);

      const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
      const [trR, trG, trB] = hexToRgbBytes(cur.trailColor, [59, 130, 246]);
      const [acR, acG, acB] = hexToRgbBytes(cur.accentColor, [236, 238, 242]);

      if (!isReducedMotion) {
        elapsed += dt;
        const smooth = 1 - Math.exp(-9 * Math.max(dt, 0.001));
        const targetEnergy = activeInteractive && pointer.inside ? 1 : 0;
        pointer.energy += (targetEnergy - pointer.energy) * smooth;
        if (activeInteractive && pointer.inside) {
          pointer.x += (pointer.targetX - pointer.x) * smooth;
          pointer.y += (pointer.targetY - pointer.y) * smooth;
        }
        pointer.pulse *= Math.exp(-3.5 * Math.max(dt, 0.001));
      } else {
        pointer.energy = activeInteractive && pointer.inside ? 1 : 0;
        if (activeInteractive && pointer.inside) {
          pointer.x = pointer.targetX;
          pointer.y = pointer.targetY;
        }
        pointer.pulse = 0;
      }

      const colPitch = Math.max(9, Math.round(fSize * 1.08));
      const rowPitch = Math.max(10, Math.round(fSize * 1.24));
      const colCount = Math.max(2, Math.ceil(width / colPitch));
      const rowCount = Math.max(2, Math.ceil(height / rowPitch));

      while (columns.length < colCount) {
        columns.push(createColumn(rowCount, columns.length));
      }
      if (columns.length > colCount) {
        columns.length = colCount;
      }

      // 1. Crisp opaque backdrop
      ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
      ctx.fillRect(0, 0, width, height);

      // Subtle atmospheric pointer wake halo
      const wakeRadius = Math.max(95, fSize * 8);
      if (activeInteractive && pointer.energy > 0.02) {
        const wakeGrad = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          2,
          pointer.x,
          pointer.y,
          wakeRadius,
        );
        wakeGrad.addColorStop(0, `rgba(${trR}, ${trG}, ${trB}, ${(pointer.energy * 0.14).toFixed(3)})`);
        wakeGrad.addColorStop(0.55, `rgba(${trR}, ${trG}, ${trB}, ${(pointer.energy * 0.04).toFixed(3)})`);
        wakeGrad.addColorStop(1, `rgba(${trR}, ${trG}, ${trB}, 0)`);
        ctx.fillStyle = wakeGrad;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, wakeRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.font = `500 ${fSize}px "JetBrains Mono", "Cascadia Mono", Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const poolLen = rawPool.length;
      const wakeRadSq = wakeRadius * wakeRadius;

      for (let c = 0; c < colCount; c += 1) {
        const col = columns[c];
        const px = c * colPitch + colPitch * 0.5;
        const isColEnabled = col.rank <= activeDensity;

        if (!isReducedMotion) {
          if (col.cooldown > 0) {
            col.cooldown -= dt;
          } else {
            const colDx = Math.abs(px - pointer.x);
            const nearWake = activeInteractive && pointer.energy > 0.05 && colDx < wakeRadius
              ? (1 - colDx / wakeRadius) * pointer.energy
              : 0;
            const localBoost = 1 + nearWake * 0.45 + pointer.pulse * 0.85;
            col.headRow += col.speed * speedMul * localBoost * dt;

            if (col.headRow - col.trailLen > rowCount + 1) {
              col.headRow = -1 - Math.random() * 4;
              col.speed = 6.5 + Math.random() * 10.5;
              col.trailLen = 8 + Math.floor(Math.random() * 14);
              col.cooldown = isColEnabled ? Math.random() * 0.45 : 1.5;
            }
          }
        }

        if (!isColEnabled || col.cooldown > 0) continue;

        const headIdx = Math.floor(col.headRow);
        const minRow = Math.max(0, headIdx - col.trailLen);
        const maxRow = Math.min(rowCount - 1, headIdx);

        for (let r = minRow; r <= maxRow; r += 1) {
          const py = r * rowPitch + rowPitch * 0.5;
          const distFromHead = headIdx - r;
          const tailProgress = distFromHead / Math.max(1, col.trailLen);
          const fade = Math.pow(Math.max(0, 1 - tailProgress), 1.45);
          if (fade < 0.03) continue;

          let wakeMix = 0;
          if (activeInteractive && pointer.energy > 0.01) {
            const dx = px - pointer.x;
            const dy = py - pointer.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < wakeRadSq) {
              wakeMix = (1 - Math.sqrt(dSq) / wakeRadius) * pointer.energy;
            }
          }

          // Deterministic glyph selection per cell with slow temporal shimmer & wake scramble
          const scrambleRate = isReducedMotion ? 0 : Math.floor(elapsed * (2.2 + wakeMix * 11));
          const cellHash =
            (c * 73856093) ^ (r * 19349663) ^ col.glyphSeed ^ (distFromHead <= 1 ? scrambleRate : Math.floor(scrambleRate * 0.25));
          const charIdx = Math.abs(cellHash) % poolLen;
          const ch = rawPool[charIdx];

          const isHead = distFromHead === 0;
          const isSubHead = distFromHead === 1;

          if (isHead) {
            ctx.fillStyle = `rgba(${trR}, ${trG}, ${trB}, 0.16)`;
            ctx.beginPath();
            ctx.arc(px, py, fSize * 0.58, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(${acR}, ${acG}, ${acB}, 0.98)`;
            ctx.fillText(ch, px, py);
          } else {
            const mix = Math.min(1, (isSubHead ? 0.48 : 0) + wakeMix * 0.72);
            const rCol = Math.round(trR + (acR - trR) * mix);
            const gCol = Math.round(trG + (acG - trG) * mix);
            const bCol = Math.round(trB + (acB - trB) * mix);
            const alpha = Math.min(0.95, fade * (0.78 + wakeMix * 0.35));

            ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha.toFixed(3)})`;
            ctx.fillText(ch, px, py);
          }
        }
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
        pointer.pulse = 1;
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
