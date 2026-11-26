import React, { useEffect, useRef } from 'react';

export interface OrbitalSphereProps {
  /** Number of Fibonacci lattice nodes distributed across the sphere */
  pointCount?: number;
  /** Sphere base radius in CSS pixels */
  radius?: number;
  /** Idle angular rotation speed in radians/sec */
  autoRotateSpeed?: number;
  /** Render wireframe neighbor constellation edges */
  showEdges?: boolean;
  /** Render equatorial orbital guide rings */
  showRings?: boolean;
  /** Back-hemisphere node color */
  nodeColor?: string;
  /** Front-hemisphere highlight accent color */
  accentColor?: string;
  /** Canvas background fill */
  backgroundColor?: string;
  /** Enable pointer drag-to-spin angular momentum */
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

export const OrbitalSphere: React.FC<OrbitalSphereProps> = ({
  pointCount = 120,
  radius = 130,
  autoRotateSpeed = 0.45,
  showEdges = true,
  showRings = true,
  nodeColor = '#9499A6',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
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

    const baseRgb = parseHexRgb(nodeColor, { r: 148, g: 153, b: 166 });
    const accentRgb = parseHexRgb(accentColor, { r: 59, g: 130, b: 246 });

    let width = container.clientWidth || 560;
    let height = container.clientHeight || 380;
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

    // Precompute Fibonacci unit sphere lattice + nearest neighbor indices
    const count = Math.max(24, Math.round(pointCount));
    const points: { x: number; y: number; z: number }[] = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < count; i += 1) {
      const y = 1 - (i / (count - 1)) * 2;
      const rSlice = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      points.push({
        x: Math.cos(theta) * rSlice,
        y,
        z: Math.sin(theta) * rSlice,
      });
    }

    const edges: [number, number][] = [];
    if (showEdges) {
      for (let i = 0; i < count; i += 1) {
        const a = points[i];
        for (let j = i + 1; j < count; j += 1) {
          const b = points[j];
          const d2 =
            (a.x - b.x) * (a.x - b.x) +
            (a.y - b.y) * (a.y - b.y) +
            (a.z - b.z) * (a.z - b.z);
          if (d2 < 0.24) {
            edges.push([i, j]);
          }
        }
      }
    }

    const spin = {
      rotX: 0.28,
      rotY: 0,
      velX: 0,
      velY: autoRotateSpeed * 0.016,
      dragging: false,
      lastX: 0,
      lastY: 0,
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!interactive) return;
      canvas.setPointerCapture(e.pointerId);
      spin.dragging = true;
      spin.lastX = e.clientX;
      spin.lastY = e.clientY;
      spin.velX = 0;
      spin.velY = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!spin.dragging) return;
      const dx = e.clientX - spin.lastX;
      const dy = e.clientY - spin.lastY;
      spin.lastX = e.clientX;
      spin.lastY = e.clientY;
      spin.velY = dx * 0.0065;
      spin.velX = -dy * 0.0065;
      spin.rotY += spin.velY;
      spin.rotX += spin.velX;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!spin.dragging) return;
      spin.dragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const projX = new Float32Array(count);
    const projY = new Float32Array(count);
    const projZ = new Float32Array(count);
    const order = new Int32Array(count);

    let rafId = 0;
    let pulsePhase = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      const dt = Number.isFinite(rawDt) ? Math.max(0, Math.min(rawDt, 0.05)) : 0;
      lastTime = now;

      if (!document.hidden && !reducedMotion) {
        pulsePhase += dt * 1.6;
      }

      if (!spin.dragging && !document.hidden && !reducedMotion) {
        spin.velX *= 0.94;
        const idleVelY = autoRotateSpeed * dt;
        spin.velY = spin.velY * 0.94 + idleVelY * 0.06;
        spin.rotX += spin.velX;
        spin.rotY += spin.velY;
      }

      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const effectiveRadius = Math.min(radius, Math.min(width, height) * 0.37);
      const focal = effectiveRadius * 3.4;

      const cosY = Math.cos(spin.rotY);
      const sinY = Math.sin(spin.rotY);
      const cosX = Math.cos(spin.rotX);
      const sinX = Math.sin(spin.rotX);

      // Outer atmospheric halo
      const halo = ctx.createRadialGradient(
        cx,
        cy,
        effectiveRadius * 0.1,
        cx,
        cy,
        effectiveRadius * 1.5,
      );
      halo.addColorStop(0, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.11)`);
      halo.addColorStop(1, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0)`);
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);

      // Pulsing atmospheric inner core gradient for volumetric 3D depth
      const pulse = 0.5 + 0.5 * Math.sin(pulsePhase);
      const coreAlpha = 0.15 + pulse * 0.11;
      const coreMidAlpha = 0.055 + pulse * 0.04;
      const innerCore = ctx.createRadialGradient(
        cx - effectiveRadius * 0.14,
        cy - effectiveRadius * 0.14,
        effectiveRadius * 0.04,
        cx,
        cy,
        effectiveRadius * 0.98,
      );
      innerCore.addColorStop(
        0,
        `rgba(${Math.min(255, accentRgb.r + 52)}, ${Math.min(255, accentRgb.g + 52)}, ${Math.min(255, accentRgb.b + 52)}, ${coreAlpha.toFixed(3)})`,
      );
      innerCore.addColorStop(
        0.48,
        `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${coreMidAlpha.toFixed(3)})`,
      );
      innerCore.addColorStop(0.88, `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, 0.04)`);
      innerCore.addColorStop(1, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0)`);
      ctx.fillStyle = innerCore;
      ctx.beginPath();
      ctx.arc(cx, cy, effectiveRadius * 0.98, 0, Math.PI * 2);
      ctx.fill();

      // Optional orbital meridian rings
      if (showRings) {
        // Primary equatorial orbital guide ring
        ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.24)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let s = 0; s <= 64; s += 1) {
          const a = (s / 64) * Math.PI * 2;
          const rx = Math.cos(a) * 1.18;
          const ry = Math.sin(a) * 0.36;
          const rz = Math.sin(a) * 1.12;
          const x1 = rx * cosY - rz * sinY;
          const z1 = rx * sinY + rz * cosY;
          const y2 = ry * cosX - z1 * sinX;
          const z2 = ry * sinX + z1 * cosX;
          const scale = focal / (focal - z2 * effectiveRadius);
          const sx = cx + x1 * effectiveRadius * scale;
          const sy = cy + y2 * effectiveRadius * scale;
          if (s === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        // Secondary perpendicular faint meridian arc ring
        ctx.strokeStyle = `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, 0.16)`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        const arcStart = -0.35 * Math.PI;
        const arcEnd = 1.25 * Math.PI;
        const arcSteps = 56;
        let endSx = 0;
        let endSy = 0;
        let startSx = 0;
        let startSy = 0;
        for (let s = 0; s <= arcSteps; s += 1) {
          const a = arcStart + (s / arcSteps) * (arcEnd - arcStart);
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          // Orthogonal meridian plane perpendicular to primary orbital plane
          const rx = sa * 0.643;
          const ry = ca * -1.066 + sa * 0.281;
          const rz = ca * 0.343 + sa * 0.874;
          const x1 = rx * cosY - rz * sinY;
          const z1 = rx * sinY + rz * cosY;
          const y2 = ry * cosX - z1 * sinX;
          const z2 = ry * sinX + z1 * cosX;
          const scale = focal / (focal - z2 * effectiveRadius);
          const sx = cx + x1 * effectiveRadius * scale;
          const sy = cy + y2 * effectiveRadius * scale;
          if (s === 0) {
            startSx = sx;
            startSy = sy;
            ctx.moveTo(sx, sy);
          } else {
            ctx.lineTo(sx, sy);
          }
          if (s === arcSteps) {
            endSx = sx;
            endSy = sy;
          }
        }
        ctx.stroke();

        // Subtle arc terminus ticks
        ctx.fillStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.34)`;
        ctx.beginPath();
        ctx.arc(startSx, startSy, 1.5, 0, Math.PI * 2);
        ctx.arc(endSx, endSy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Project all sphere nodes
      for (let i = 0; i < count; i += 1) {
        const pt = points[i];
        const x1 = pt.x * cosY - pt.z * sinY;
        const z1 = pt.x * sinY + pt.z * cosY;
        const y2 = pt.y * cosX - z1 * sinX;
        const z2 = pt.y * sinX + z1 * cosX;

        const scale = focal / (focal - z2 * effectiveRadius);
        projX[i] = cx + x1 * effectiveRadius * scale;
        projY[i] = cy + y2 * effectiveRadius * scale;
        projZ[i] = z2;
        order[i] = i;
      }

      // Draw constellation wireframe edges
      if (showEdges && edges.length > 0) {
        ctx.lineWidth = 0.85;
        for (let e = 0; e < edges.length; e += 1) {
          const i = edges[e][0];
          const j = edges[e][1];
          const avgZ = (projZ[i] + projZ[j]) * 0.5;
          const depth = (avgZ + 1) * 0.5;
          const alpha = 0.05 + depth * 0.24;
          const r = Math.round(baseRgb.r + (accentRgb.r - baseRgb.r) * depth * 0.7);
          const g = Math.round(baseRgb.g + (accentRgb.g - baseRgb.g) * depth * 0.7);
          const b = Math.round(baseRgb.b + (accentRgb.b - baseRgb.b) * depth * 0.7);
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(projX[i], projY[i]);
          ctx.lineTo(projX[j], projY[j]);
          ctx.stroke();
        }
      }

      // Back-to-front depth sort nodes
      order.sort((a, b) => projZ[a] - projZ[b]);

      for (let idx = 0; idx < count; idx += 1) {
        const i = order[idx];
        const depth = (projZ[i] + 1) * 0.5;
        const dotR = 1.4 + depth * 2.4;
        const mix = Math.max(0, (depth - 0.35) / 0.65);

        const r = Math.round(baseRgb.r + (accentRgb.r - baseRgb.r) * mix);
        const g = Math.round(baseRgb.g + (accentRgb.g - baseRgb.g) * mix);
        const b = Math.round(baseRgb.b + (accentRgb.b - baseRgb.b) * mix);
        const alpha = 0.22 + depth * 0.78;

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(projX[i], projY[i], dotR, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
    };
  }, [
    pointCount,
    radius,
    autoRotateSpeed,
    showEdges,
    showRings,
    nodeColor,
    accentColor,
    backgroundColor,
    interactive,
  ]);

  return (
    <div
      ref={containerRef}
      className={`relative h-[380px] w-full overflow-hidden rounded-xl border border-[#1E2230] ${
        interactive ? 'cursor-grab active:cursor-grabbing' : ''
      } ${className}`}
      style={{ backgroundColor }}
    >
      <canvas ref={canvasRef} className="block h-full w-full touch-none" aria-hidden="true" />
    </div>
  );
};
