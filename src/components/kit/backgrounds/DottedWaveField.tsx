import React, { useEffect, useRef } from 'react';

export interface DottedWaveFieldProps {
  /** Base dot color in hex format */
  dotColor?: string;
  /** Highlight dot color near crests and interactive ripples */
  accentColor?: string;
  /** Canvas background fill color */
  backgroundColor?: string;
  /** Number of columns in the projected dot lattice */
  gridCols?: number;
  /** Number of rows in depth in the projected dot lattice */
  gridRows?: number;
  /** Vertical sinusoidal wave amplitude in world units */
  waveAmplitude?: number;
  /** Animation speed multiplier */
  waveSpeed?: number;
  /** Base dot radius before perspective scaling */
  dotSize?: number;
  /** Camera focal distance controlling perspective compression */
  perspective?: number;
  /** Enable pointer ripple disturbance across the mesh */
  interactive?: boolean;
  /** Optional className on outer wrapper */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

function parseHexRgb(hex: string, fallback: HexRgb): HexRgb {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = Number.parseInt(clean[0] + clean[0], 16);
    const g = Number.parseInt(clean[1] + clean[1], 16);
    const b = Number.parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return { r, g, b };
  }
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return { r, g, b };
  }
  return fallback;
}

export const DottedWaveField: React.FC<DottedWaveFieldProps> = ({
  dotColor = '#636875',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  gridCols = 44,
  gridRows = 28,
  waveAmplitude = 26,
  waveSpeed = 1.0,
  dotSize = 2.4,
  perspective = 460,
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

    const baseRgb = parseHexRgb(dotColor, { r: 99, g: 104, b: 117 });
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

    const pointer = {
      nx: 0.5,
      ny: 0.5,
      energy: 0,
      inside: false,
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.nx = (e.clientX - rect.left) / rect.width;
      pointer.ny = (e.clientY - rect.top) / rect.height;
      pointer.inside = true;
      pointer.energy = 1;
    };

    const onPointerLeave = () => {
      pointer.inside = false;
    };

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let phase = 0;
    let lastTime = performance.now();

    const cols = Math.max(8, Math.round(gridCols));
    const rows = Math.max(6, Math.round(gridRows));
    const colSpacing = 36;
    const rowSpacing = 36;

    const renderFrame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      const dt = Number.isFinite(rawDt) ? Math.max(0, Math.min(rawDt, 0.05)) : 0;
      lastTime = now;

      if (!document.hidden && !reducedMotion) {
        phase += dt * waveSpeed * 1.45;
      }

      // Smoothly decay pointer ripple energy when idle
      const targetEnergy = pointer.inside && interactive ? 1 : 0;
      pointer.energy += (targetEnergy - pointer.energy) * 0.08;

      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);

      // Subtle atmospheric zenith radial gradient glow above the wave horizon
      const zenithX = width * 0.5;
      const zenithY = height * 0.32;
      const zenithRadius = Math.max(width, height) * 0.68;
      const zenithGlow = ctx.createRadialGradient(
        zenithX,
        zenithY,
        0,
        zenithX,
        zenithY,
        zenithRadius,
      );
      zenithGlow.addColorStop(0, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.14)`);
      zenithGlow.addColorStop(0.42, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.045)`);
      zenithGlow.addColorStop(1, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0)`);
      ctx.fillStyle = zenithGlow;
      ctx.fillRect(0, 0, width, height);

      const focal = Math.max(180, perspective);
      const centerX = width * 0.5;
      const horizonY = height * 0.54;
      const cameraHeight = 138;
      const tiltPitch = 0.24;
      const cosPitch = Math.cos(tiltPitch);
      const sinPitch = Math.sin(tiltPitch);

      const pointerWorldX = (pointer.nx - 0.5) * cols * colSpacing * 0.85;
      const pointerWorldZ = (1 - pointer.ny) * rows * rowSpacing;

      // Draw far rows first so nearer dots naturally overlap farther ones
      for (let r = rows - 1; r >= 0; r -= 1) {
        const zWorld = (r + 1.5) * rowSpacing;
        const depthNorm = 1 - r / Math.max(rows - 1, 1);

        for (let c = 0; c < cols; c += 1) {
          const xWorld = (c - (cols - 1) * 0.5) * colSpacing;

          // Dual harmonic wave field
          const w1 = Math.sin(c * 0.28 + phase) * Math.cos(r * 0.24 - phase * 0.75);
          const w2 = Math.sin((c + r) * 0.16 - phase * 1.15) * 0.5;
          let yWave = (w1 + w2) * waveAmplitude;

          let rippleBoost = 0;
          if (interactive && pointer.energy > 0.01) {
            const dx = xWorld - pointerWorldX;
            const dz = zWorld - pointerWorldZ;
            const distSq = dx * dx + dz * dz;
            const sigmaSq = 28000;
            if (distSq < sigmaSq * 4) {
              const dist = Math.sqrt(distSq);
              const envelope = Math.exp(-distSq / sigmaSq) * pointer.energy;
              const ring = Math.sin(dist * 0.045 - phase * 5.2);
              yWave += ring * waveAmplitude * 1.15 * envelope;
              rippleBoost = envelope;
            }
          }

          // Camera transform (pitch + elevation)
          const yRel = yWave - cameraHeight;
          const yCam = yRel * cosPitch - zWorld * sinPitch;
          const zCam = yRel * sinPitch + zWorld * cosPitch + 120;

          if (zCam <= 20) continue;
          const projScale = focal / zCam;
          const screenX = centerX + xWorld * projScale;
          const screenY = horizonY - yCam * projScale;

          if (screenX < -16 || screenX > width + 16 || screenY < -16 || screenY > height + 16) {
            continue;
          }

          const crest = Math.max(0, Math.min(1, (yWave / Math.max(waveAmplitude, 1) + 1) * 0.5));
          const mix = Math.min(1, crest * 0.55 + rippleBoost * 0.85);

          const cr = Math.round(baseRgb.r + (accentRgb.r - baseRgb.r) * mix);
          const cg = Math.round(baseRgb.g + (accentRgb.g - baseRgb.g) * mix);
          const cb = Math.round(baseRgb.b + (accentRgb.b - baseRgb.b) * mix);

          const alpha = Math.max(0.08, Math.min(0.95, depthNorm * 0.82 + mix * 0.25));
          const radius = Math.max(0.65, dotSize * projScale * (0.75 + crest * 0.45 + rippleBoost * 0.4));

          ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(screenX, screenY, radius, 0, Math.PI * 2);
          ctx.fill();

          // Crisp luminous inner-core highlight dot on wave crests and interactive ripples
          const highlightStrength = Math.min(
            1,
            Math.max(0, (crest - 0.56) / 0.44) * 0.72 + rippleBoost * 0.95,
          );
          if (highlightStrength > 0.2 && radius >= 0.9) {
            const coreR = Math.round(accentRgb.r + (244 - accentRgb.r) * 0.65);
            const coreG = Math.round(accentRgb.g + (247 - accentRgb.g) * 0.65);
            const coreB = Math.round(accentRgb.b + (255 - accentRgb.b) * 0.65);
            const coreAlpha = Math.min(
              0.96,
              highlightStrength * (0.35 + depthNorm * 0.65) * 0.88,
            );
            const coreRadius = Math.max(0.45, radius * (0.34 + highlightStrength * 0.16));

            ctx.fillStyle = `rgba(${coreR}, ${coreG}, ${coreB}, ${coreAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(screenX, screenY, coreRadius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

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
  }, [
    dotColor,
    accentColor,
    backgroundColor,
    gridCols,
    gridRows,
    waveAmplitude,
    waveSpeed,
    dotSize,
    perspective,
    interactive,
  ]);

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
