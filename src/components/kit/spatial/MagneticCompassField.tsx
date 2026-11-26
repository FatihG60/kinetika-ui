import React, { useEffect, useRef, useState } from 'react';
import { Compass, RotateCcw } from 'lucide-react';

export type MagneticFieldMode = 'pointer' | 'dipole' | 'vortex';

export interface MagneticCompassFieldProps {
  /** Vector field topology driving needle alignment */
  fieldMode?: MagneticFieldMode;
  /** Horizontal needle column count (rows scale proportionally to aspect ratio) */
  density?: number;
  /** Angular spring stiffness governing snap responsiveness */
  stiffness?: number;
  /** Angular velocity damping coefficient preventing excessive oscillation */
  damping?: number;
  /** Primary accent color used for high-magnitude magnetic needle tinting */
  accentColor?: string;
  /** Incrementing key to reset needle angular velocities and impulse field */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface NeedleState {
  angle: number;
  angVel: number;
  mag: number;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

const MODE_OPTIONS: Array<{ id: MagneticFieldMode; label: string }> = [
  { id: 'pointer', label: 'Pointer' },
  { id: 'dipole', label: 'Dipole Poles' },
  { id: 'vortex', label: 'Curl Vortex' },
];

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function parseHexRgb(hex: string, fallback: HexRgb): HexRgb {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3 || clean.length === 4) {
    const r = Number.parseInt(clean[0] + clean[0], 16);
    const g = Number.parseInt(clean[1] + clean[1], 16);
    const b = Number.parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  } else if (clean.length === 6 || clean.length === 8) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  }
  return fallback;
}

export const MagneticCompassField: React.FC<MagneticCompassFieldProps> = ({
  fieldMode = 'pointer',
  density = 12,
  stiffness = 120,
  damping = 12,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [activeMode, setActiveMode] = useState<MagneticFieldMode>(fieldMode);
  const [localReset, setLocalReset] = useState<number>(0);

  useEffect(() => {
    setActiveMode(fieldMode);
  }, [fieldMode]);

  const safeDensity = Math.round(clamp(finiteOr(density, 12), 5, 24));
  const safeStiffness = clamp(finiteOr(stiffness, 120), 20, 360);
  const safeDamping = clamp(finiteOr(damping, 12), 2, 40);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const readoutRef = useRef<HTMLSpanElement | null>(null);
  const pulseResetRef = useRef<(() => void) | null>(null);
  const renderNowRef = useRef<(() => void) | null>(null);

  const configRef = useRef({
    fieldMode: activeMode,
    density: safeDensity,
    stiffness: safeStiffness,
    damping: safeDamping,
    accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  });

  configRef.current = {
    fieldMode: activeMode,
    density: safeDensity,
    stiffness: safeStiffness,
    damping: safeDamping,
    accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  };

  useEffect(() => {
    pulseResetRef.current?.();
  }, [replayKey, localReset]);

  useEffect(() => {
    renderNowRef.current?.();
  }, [activeMode, safeDensity, safeStiffness, safeDamping, accentColor]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 600);
    let height = Math.max(1, container.clientHeight || 320);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let elapsed = 0;

    let gridCols = configRef.current.density;
    let gridRows = Math.max(4, Math.round(gridCols * (height / width)));
    let needles: NeedleState[] = [];

    const pointer = {
      active: false,
      x: width * 0.5,
      y: height * 0.5,
      smoothX: width * 0.5,
      smoothY: height * 0.5,
    };

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReducedMotion = Boolean(motionMq?.matches);

    const rebuildGrid = () => {
      gridCols = configRef.current.density;
      gridRows = Math.max(4, Math.round(gridCols * (height / Math.max(1, width))));
      const total = gridCols * gridRows;
      const next: NeedleState[] = [];
      for (let i = 0; i < total; i += 1) {
        next.push(needles[i] ?? { angle: 0, angVel: 0, mag: 0.3 });
      }
      needles = next;
    };

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width || container.clientWidth || 600));
      height = Math.max(1, Math.floor(rect.height || container.clientHeight || 320));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rebuildGrid();
    };

    syncSize();

    const sampleField = (
      nx: number,
      ny: number,
      mode: MagneticFieldMode,
      px: number,
      py: number,
    ): { angle: number; mag: number } => {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const minDim = Math.max(120, Math.min(width, height));

      if (mode === 'pointer') {
        const dx = px - nx;
        const dy = py - ny;
        const dist = Math.hypot(dx, dy);
        const mag = clamp(1 - dist / (minDim * 0.95), 0.1, 1);
        return { angle: Math.atan2(dy, dx), mag };
      }

      if (mode === 'dipole') {
        const poleOffset = Math.min(width * 0.24, 150);
        const shiftX = pointer.active ? (px - cx) * 0.28 : 0;
        const shiftY = pointer.active ? (py - cy) * 0.28 : 0;
        const nX = cx - poleOffset + shiftX;
        const nY = cy + shiftY;
        const sX = cx + poleOffset + shiftX;
        const sY = cy + shiftY;

        const rNx = nx - nX;
        const rNy = ny - nY;
        const rN2 = rNx * rNx + rNy * rNy + 420;

        const rSx = nx - sX;
        const rSy = ny - sY;
        const rS2 = rSx * rSx + rSy * rSy + 420;

        let bx = rNx / rN2 - rSx / rS2;
        let by = rNy / rN2 - rSy / rS2;

        if (pointer.active) {
          const pdx = px - nx;
          const pdy = py - ny;
          const p2 = pdx * pdx + pdy * pdy + 900;
          bx += (pdx / p2) * 0.45;
          by += (pdy / p2) * 0.45;
        }

        const strength = Math.hypot(bx, by) * 140;
        return {
          angle: Math.atan2(by, bx),
          mag: clamp(strength, 0.14, 1),
        };
      }

      // Curl vortex mode around pointer (or center when idle)
      const dx = nx - px;
      const dy = ny - py;
      const dist = Math.max(12, Math.hypot(dx, dy));
      const tx = -dy / dist - (dx / dist) * 0.18;
      const ty = dx / dist - (dy / dist) * 0.18;
      const mag = clamp(1 - dist / (minDim * 0.85), 0.16, 1);
      return {
        angle: Math.atan2(ty, tx),
        mag,
      };
    };

    const stepPhysics = (dt: number, snapInstant: boolean) => {
      const cfg = configRef.current;
      if (cfg.density !== gridCols) {
        rebuildGrid();
      }

      if (!snapInstant) {
        elapsed += dt;
        const smooth = 1 - Math.exp(-12 * Math.max(dt, 0.001));
        if (!pointer.active) {
          pointer.x = width * 0.5 + Math.cos(elapsed * 0.85) * width * 0.22;
          pointer.y = height * 0.5 + Math.sin(elapsed * 1.15) * height * 0.2;
        }
        pointer.smoothX += (pointer.x - pointer.smoothX) * smooth;
        pointer.smoothY += (pointer.y - pointer.smoothY) * smooth;
      } else if (pointer.active) {
        pointer.smoothX = pointer.x;
        pointer.smoothY = pointer.y;
      } else {
        pointer.smoothX = width * 0.58;
        pointer.smoothY = height * 0.46;
      }

      const padX = Math.max(22, width / (gridCols * 2));
      const padY = Math.max(20, height / (gridRows * 2));
      const stepX = gridCols > 1 ? (width - padX * 2) / (gridCols - 1) : 0;
      const stepY = gridRows > 1 ? (height - padY * 2) / (gridRows - 1) : 0;

      for (let r = 0; r < gridRows; r += 1) {
        const ny = padY + r * stepY;
        for (let c = 0; c < gridCols; c += 1) {
          const idx = r * gridCols + c;
          const needle = needles[idx];
          if (!needle) continue;
          const nx = padX + c * stepX;
          const target = sampleField(nx, ny, cfg.fieldMode, pointer.smoothX, pointer.smoothY);

          if (snapInstant) {
            needle.angle = target.angle;
            needle.angVel = 0;
            needle.mag = target.mag;
          } else {
            const diff = Math.atan2(
              Math.sin(target.angle - needle.angle),
              Math.cos(target.angle - needle.angle),
            );
            const acc = diff * cfg.stiffness - needle.angVel * cfg.damping;
            needle.angVel = clamp(needle.angVel + acc * dt, -32, 32);
            needle.angle += needle.angVel * dt;
            needle.mag += (target.mag - needle.mag) * (1 - Math.exp(-10 * dt));
          }
        }
      }
    };

    const drawFrame = () => {
      const cfg = configRef.current;
      const { r, g, b: bl } = cfg.accentRgb;

      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);

      const padX = Math.max(22, width / (gridCols * 2));
      const padY = Math.max(20, height / (gridRows * 2));
      const stepX = gridCols > 1 ? (width - padX * 2) / (gridCols - 1) : 0;
      const stepY = gridRows > 1 ? (height - padY * 2) / (gridRows - 1) : 0;
      const cellMin = Math.min(stepX || width, stepY || height);
      const needleLen = clamp(cellMin * 0.36, 6, 16);

      // Dipole pole markers when in dipole mode
      if (cfg.fieldMode === 'dipole') {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const poleOffset = Math.min(width * 0.24, 150);
        const shiftX = pointer.active ? (pointer.smoothX - cx) * 0.28 : 0;
        const shiftY = pointer.active ? (pointer.smoothY - cy) * 0.28 : 0;

        const poles = [
          { x: cx - poleOffset + shiftX, y: cy + shiftY, label: 'N', color: cfg.accentColor },
          { x: cx + poleOffset + shiftX, y: cy + shiftY, label: 'S', color: '#9499A6' },
        ];
        for (let p = 0; p < poles.length; p += 1) {
          const pole = poles[p];
          ctx.strokeStyle = pole.color;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(pole.x, pole.y, 9, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = pole.color;
          ctx.font = '600 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(pole.label, pole.x, pole.y);
        }
      }

      // Draw spring-damped needles
      let avgMag = 0;
      for (let row = 0; row < gridRows; row += 1) {
        const ny = padY + row * stepY;
        for (let col = 0; col < gridCols; col += 1) {
          const needle = needles[row * gridCols + col];
          if (!needle) continue;
          const nx = padX + col * stepX;
          avgMag += needle.mag;

          const mag = needle.mag;
          const tipR = Math.round(99 + (r - 99) * mag);
          const tipG = Math.round(104 + (g - 104) * mag);
          const tipB = Math.round(117 + (bl - 117) * mag);

          ctx.save();
          ctx.translate(nx, ny);
          ctx.rotate(needle.angle);

          // South tail
          ctx.beginPath();
          ctx.moveTo(-needleLen * 0.78, 0);
          ctx.lineTo(0, -1.9);
          ctx.lineTo(0, 1.9);
          ctx.closePath();
          ctx.fillStyle = '#2A2F40';
          ctx.fill();

          // North directional tip
          ctx.beginPath();
          ctx.moveTo(needleLen, 0);
          ctx.lineTo(0, -2.2);
          ctx.lineTo(0, 2.2);
          ctx.closePath();
          ctx.fillStyle = `rgb(${tipR}, ${tipG}, ${tipB})`;
          ctx.fill();

          // Pivot jewel pin
          ctx.fillStyle = mag > 0.72 ? '#ECEEF2' : '#636875';
          ctx.beginPath();
          ctx.arc(0, 0, 1.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      if (readoutRef.current && needles.length > 0) {
        const flux = ((avgMag / needles.length) * 100).toFixed(0);
        readoutRef.current.textContent = `${gridCols}x${gridRows} needles · ${flux}% flux`;
      }
    };

    pulseResetRef.current = () => {
      for (let i = 0; i < needles.length; i += 1) {
        needles[i].angVel = (i % 2 === 0 ? 1 : -1) * 9.5;
      }
      if (isReducedMotion) {
        stepPhysics(0, true);
      }
      drawFrame();
    };

    renderNowRef.current = () => {
      rebuildGrid();
      if (isReducedMotion) {
        stepPhysics(0, true);
      }
      drawFrame();
    };

    if (isReducedMotion) {
      stepPhysics(0, true);
      drawFrame();
    }

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(loop);
        return;
      }
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (!isReducedMotion) {
        stepPhysics(dt, false);
      }
      drawFrame();

      if (!isReducedMotion) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const onMotionChange = () => {
      isReducedMotion = Boolean(motionMq?.matches);
      if (isReducedMotion) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        stepPhysics(0, true);
        drawFrame();
      } else if (rafId === 0) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };
    motionMq?.addEventListener('change', onMotionChange);

    const updatePointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.active = true;
      pointer.x = clamp(e.clientX - rect.left, 0, width);
      pointer.y = clamp(e.clientY - rect.top, 0, height);
      if (isReducedMotion) {
        stepPhysics(0, true);
        drawFrame();
      }
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      updatePointer(e);
      if (!isReducedMotion) {
        for (let i = 0; i < needles.length; i += 1) {
          needles[i].angVel += (i % 2 === 0 ? 1 : -1) * 7.5;
        }
      }
    };

    canvas.addEventListener('pointermove', updatePointer);
    canvas.addEventListener('pointerenter', updatePointer);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('pointerdown', onPointerDown);

    const ro = new ResizeObserver(() => {
      syncSize();
      if (isReducedMotion) stepPhysics(0, true);
      drawFrame();
    });
    ro.observe(container);

    if (!isReducedMotion) {
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionMq?.removeEventListener('change', onMotionChange);
      canvas.removeEventListener('pointermove', updatePointer);
      canvas.removeEventListener('pointerenter', updatePointer);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Compass className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Compass Field // {activeMode}
          </span>
        </div>
        <span
          ref={readoutRef}
          className="font-mono text-[11px] tabular-nums text-[#9499A6]"
        >
          {safeDensity} cols · spring damped
        </span>
      </div>

      <div
        ref={containerRef}
        className="relative h-[260px] sm:h-[310px] w-full select-none overflow-hidden bg-[#0A0B0E]"
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full cursor-crosshair"
          aria-label="Spring-damped magnetic vector needle field"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {MODE_OPTIONS.map((mode) => {
            const active = activeMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setActiveMode(mode.id)}
                aria-pressed={active}
                className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                  active
                    ? 'text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:border-[#363C50] hover:text-[#ECEEF2]'
                }`}
                style={
                  active
                    ? {
                        borderColor: accentColor,
                        backgroundColor: `${accentColor}22`,
                      }
                    : undefined
                }
              >
                {mode.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setLocalReset((n) => n + 1)}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
          <span>Perturb</span>
        </button>
      </div>
    </div>
  );
};
