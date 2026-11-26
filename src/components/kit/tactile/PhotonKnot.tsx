import React, { useEffect, useRef } from 'react';
import { Orbit } from 'lucide-react';

export interface PhotonKnotProps {
  /** Longitudinal winding number p of the (p, q) torus knot */
  pLoops?: number;
  /** Meridional winding number q of the (p, q) torus knot */
  qLoops?: number;
  /** Traveling photon pulse speed in cycles per second */
  pulseSpeed?: number;
  /** Base ribbon stroke thickness in CSS pixels */
  ribbonWidth?: number;
  /** Unlit metallic ribbon base color */
  baseColor?: string;
  /** Traveling luminous photon pulse and rim accent color */
  accentColor?: string;
  /** Opaque canvas background fill */
  backgroundColor?: string;
  /** Enable pointer drag-to-orbit angular inertia */
  interactive?: boolean;
  /** Optional outer className */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

interface KnotVertex {
  sx: number;
  sy: number;
  rz: number;
  persp: number;
}

interface RibbonSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  midZ: number;
  persp: number;
  u: number;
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

export const PhotonKnot: React.FC<PhotonKnotProps> = ({
  pLoops = 2,
  qLoops = 3,
  pulseSpeed = 0.45,
  ribbonWidth = 12,
  baseColor = '#4A5368',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const orbitReadoutRef = useRef<HTMLSpanElement | null>(null);

  const safeP = Number.isFinite(pLoops) ? Math.max(1, Math.min(8, Math.round(pLoops))) : 2;
  const safeQ = Number.isFinite(qLoops) ? Math.max(1, Math.min(11, Math.round(qLoops))) : 3;
  const safePulseSpeed = Number.isFinite(pulseSpeed) ? Math.max(0, pulseSpeed) : 0.45;
  const safeRibbonWidth = Number.isFinite(ribbonWidth)
    ? Math.max(3, Math.min(32, ribbonWidth))
    : 12;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    const baseRgb = parseHexRgb(baseColor, { r: 74, g: 83, b: 104 });
    const accentRgb = parseHexRgb(accentColor, { r: 59, g: 130, b: 246 });

    let width = Math.max(1, container.clientWidth || 600);
    let height = Math.max(1, container.clientHeight || 380);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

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

    const SEGMENTS = 300;
    const vertices: KnotVertex[] = Array.from({ length: SEGMENTS }, () => ({
      sx: 0,
      sy: 0,
      rz: 0,
      persp: 1,
    }));
    const segments: RibbonSegment[] = Array.from({ length: SEGMENTS }, () => ({
      x0: 0,
      y0: 0,
      x1: 0,
      y1: 0,
      midZ: 0,
      persp: 1,
      u: 0,
    }));

    const orbit = {
      rotX: 0.42,
      rotY: 0.35,
      velX: 0,
      velY: 0.28,
      dragging: false,
      lastX: 0,
      lastY: 0,
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!interactive) return;
      orbit.dragging = true;
      orbit.lastX = e.clientX;
      orbit.lastY = e.clientY;
      orbit.velX = 0;
      orbit.velY = 0;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Pointer capture unavailable
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!orbit.dragging) return;
      const dx = e.clientX - orbit.lastX;
      const dy = e.clientY - orbit.lastY;
      orbit.lastX = e.clientX;
      orbit.lastY = e.clientY;
      orbit.velY = dx * 0.24;
      orbit.velX = -dy * 0.24;
      orbit.rotY += dx * 0.008;
      orbit.rotX += -dy * 0.008;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!orbit.dragging) return;
      orbit.dragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const PULSE_COUNT = 3;
    const majorR = 1.0;
    const minorR = 0.42;
    const fov = 3.6;

    const renderFrame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const reduced = Boolean(reducedMotionMq?.matches);

      if (!reduced) {
        elapsed += dt;
        if (!orbit.dragging) {
          orbit.rotX += orbit.velX * dt;
          orbit.rotY += orbit.velY * dt;
          orbit.velX *= Math.exp(-3.4 * dt);
          orbit.velY += (0.28 - orbit.velY) * (1 - Math.exp(-1.8 * dt));
        }
      }

      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.52;
      const modelScale = Math.min(width, height) * 0.255;

      // Subtle calibration backdrop reticle
      ctx.save();
      ctx.strokeStyle = '#171C29';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, modelScale * 1.48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, modelScale * 1.12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(cx - modelScale * 1.6, cy);
      ctx.lineTo(cx + modelScale * 1.6, cy);
      ctx.moveTo(cx, cy - modelScale * 1.6);
      ctx.lineTo(cx, cy + modelScale * 1.6);
      ctx.stroke();
      ctx.restore();

      const cosX = Math.cos(orbit.rotX);
      const sinX = Math.sin(orbit.rotX);
      const cosY = Math.cos(orbit.rotY);
      const sinY = Math.sin(orbit.rotY);

      for (let i = 0; i < SEGMENTS; i += 1) {
        const t = (i / SEGMENTS) * Math.PI * 2;
        const ringR = majorR + minorR * Math.cos(safeQ * t);
        const x = ringR * Math.cos(safeP * t);
        const y = ringR * Math.sin(safeP * t);
        const z = minorR * Math.sin(safeQ * t);

        // Rotate around Y then X
        const x1 = x * cosY + z * sinY;
        const z1 = -x * sinY + z * cosY;
        const y2 = y * cosX - z1 * sinX;
        const z2 = y * sinX + z1 * cosX;

        const denom = Math.max(0.6, fov - z2);
        const persp = fov / denom;
        vertices[i].sx = cx + x1 * modelScale * persp;
        vertices[i].sy = cy + y2 * modelScale * persp;
        vertices[i].rz = z2;
        vertices[i].persp = persp;
      }

      for (let i = 0; i < SEGMENTS; i += 1) {
        const a = vertices[i];
        const b = vertices[(i + 1) % SEGMENTS];
        const seg = segments[i];
        seg.x0 = a.sx;
        seg.y0 = a.sy;
        seg.x1 = b.sx;
        seg.y1 = b.sy;
        seg.midZ = 0.5 * (a.rz + b.rz);
        seg.persp = 0.5 * (a.persp + b.persp);
        seg.u = i / SEGMENTS;
      }

      // Painter's order sort back-to-front so over/under knot crossings occlude accurately
      segments.sort((s1, s2) => s1.midZ - s2.midZ);

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const phaseBase = reduced ? 0.15 : (elapsed * safePulseSpeed) % 1;

      for (let i = 0; i < SEGMENTS; i += 1) {
        const seg = segments[i];
        const w = Math.max(1.5, safeRibbonWidth * seg.persp);
        const depthNorm = Math.max(0, Math.min(1, (seg.midZ + 1.45) / 2.9));

        // Compute directional comet-tail photon energy across PULSE_COUNT packets
        let pulse = 0;
        for (let k = 0; k < PULSE_COUNT; k += 1) {
          const packetPhase = (phaseBase + k / PULSE_COUNT) % 1;
          const tailDelta = ((packetPhase - seg.u) % 1 + 1) % 1;
          if (tailDelta < 0.24) {
            const pVal = Math.exp(-tailDelta * 15.5);
            if (pVal > pulse) pulse = pVal;
          } else if (tailDelta > 0.965) {
            const leadVal = Math.exp(-(1 - tailDelta) * 75);
            if (leadVal > pulse) pulse = leadVal;
          }
        }

        // 1. Dark occlusion casing separates front/back crossings crisply
        ctx.strokeStyle = backgroundColor;
        ctx.lineWidth = w + 4.5;
        ctx.beginPath();
        ctx.moveTo(seg.x0, seg.y0);
        ctx.lineTo(seg.x1, seg.y1);
        ctx.stroke();

        // 2. Machined metallic ribbon body with depth lighting + accent photon blend
        const shade = 0.36 + depthNorm * 0.56;
        const mix = Math.min(1, pulse * 0.92);
        const mr = Math.round((baseRgb.r * shade) * (1 - mix) + accentRgb.r * mix);
        const mg = Math.round((baseRgb.g * shade) * (1 - mix) + accentRgb.g * mix);
        const mb = Math.round((baseRgb.b * shade) * (1 - mix) + accentRgb.b * mix);

        ctx.strokeStyle = `rgb(${mr}, ${mg}, ${mb})`;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(seg.x0, seg.y0);
        ctx.lineTo(seg.x1, seg.y1);
        ctx.stroke();

        // 3. Subtle specular metallic center rail
        ctx.strokeStyle = `rgba(236, 238, 242, ${(0.08 + depthNorm * 0.14).toFixed(3)})`;
        ctx.lineWidth = Math.max(1, w * 0.22);
        ctx.beginPath();
        ctx.moveTo(seg.x0, seg.y0);
        ctx.lineTo(seg.x1, seg.y1);
        ctx.stroke();

        // 4. Luminous traveling photon aura and white-hot core filament
        if (pulse > 0.05) {
          ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${(
            pulse * 0.34
          ).toFixed(3)})`;
          ctx.lineWidth = w * (1.25 + pulse * 0.95);
          ctx.beginPath();
          ctx.moveTo(seg.x0, seg.y0);
          ctx.lineTo(seg.x1, seg.y1);
          ctx.stroke();

          ctx.strokeStyle = `rgba(244, 247, 255, ${Math.min(1, pulse * 1.1).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.1, w * (0.24 + pulse * 0.28));
          ctx.beginPath();
          ctx.moveTo(seg.x0, seg.y0);
          ctx.lineTo(seg.x1, seg.y1);
          ctx.stroke();
        }
      }

      if (orbitReadoutRef.current) {
        const degY = Math.round((((orbit.rotY * 180) / Math.PI) % 360 + 360) % 360);
        const degX = Math.round((((orbit.rotX * 180) / Math.PI) % 360 + 360) % 360);
        orbitReadoutRef.current.textContent = `AZ ${String(degY).padStart(3, '0')} EL ${String(
          degX,
        ).padStart(3, '0')}`;
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [
    accentColor,
    backgroundColor,
    baseColor,
    interactive,
    safeP,
    safePulseSpeed,
    safeQ,
    safeRibbonWidth,
  ]);

  return (
    <div
      ref={containerRef}
      className={`relative h-[380px] w-full overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] select-none touch-none ${
        interactive ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
      } ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between font-mono text-[10px]">
        <div className="flex items-center gap-1.5 rounded border border-[#1E2230] bg-[#0F1117]/90 px-2 py-0.5 text-[#9499A6]">
          <Orbit className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
          <span>
            TORUS KNOT ({safeP},{safeQ})
          </span>
        </div>
        <span
          ref={orbitReadoutRef}
          className="rounded border border-[#1E2230] bg-[#0F1117]/90 px-2 py-0.5 tabular-nums text-[#ECEEF2]"
        >
          AZ 020 EL 024
        </span>
      </div>

      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between font-mono text-[10px] text-[#636875]">
        <span>{interactive ? 'DRAG TO ORBIT RIBBON' : 'ORBIT LOCKED'}</span>
        <span style={{ color: accentColor }}>PHOTON PULSE {safePulseSpeed.toFixed(2)} HZ</span>
      </div>
    </div>
  );
};
