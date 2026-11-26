import React, { useEffect, useRef } from 'react';
import { Orbit } from 'lucide-react';

export interface ChromeOrbitProps {
  /** Number of metallic satellite spheres orbiting the central core (2 to 10) */
  satelliteCount?: number;
  /** Angular orbit speed multiplier in rad/sec */
  orbitSpeed?: number;
  /** Base orbital plane tilt angle in degrees (-60 to 60) */
  ringTilt?: number;
  /** Metallic chrome surface highlight base color */
  chromeColor?: string;
  /** Luminous rim and orbital beacon accent color */
  accentColor?: string;
  /** Opaque canvas background fill */
  backgroundColor?: string;
  /** Enable pointer drag-to-tilt 3D ring orientation */
  interactive?: boolean;
  /** Optional outer className */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

type DrawItem =
  | {
      kind: 'core';
      z: number;
      sx: number;
      sy: number;
      radius: number;
    }
  | {
      kind: 'ring';
      z: number;
      x0: number;
      y0: number;
      x1: number;
      y1: number;
      nx: number;
      ny: number;
      nz: number;
      persp: number;
      phase: number;
    }
  | {
      kind: 'satellite';
      z: number;
      sx: number;
      sy: number;
      radius: number;
      index: number;
      isBeacon: boolean;
    };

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

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function mixRgb(a: HexRgb, b: HexRgb, t: number): HexRgb {
  const u = Math.max(0, Math.min(1, t));
  return {
    r: clampByte(a.r + (b.r - a.r) * u),
    g: clampByte(a.g + (b.g - a.g) * u),
    b: clampByte(a.b + (b.b - a.b) * u),
  };
}

function rgbCss(c: HexRgb, alpha = 1): string {
  if (alpha >= 0.999) {
    return `rgb(${c.r}, ${c.g}, ${c.b})`;
  }
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

export const ChromeOrbit: React.FC<ChromeOrbitProps> = ({
  satelliteCount = 5,
  orbitSpeed = 0.75,
  ringTilt = 22,
  chromeColor = '#C8D0DC',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const readoutRef = useRef<HTMLSpanElement | null>(null);

  const safeCount = Number.isFinite(satelliteCount)
    ? Math.max(1, Math.min(12, Math.round(satelliteCount)))
    : 5;
  const safeSpeed = Number.isFinite(orbitSpeed) ? Math.max(0, Math.min(4, orbitSpeed)) : 0.75;
  const safeTiltDeg = Number.isFinite(ringTilt) ? Math.max(-75, Math.min(75, ringTilt)) : 22;

  const propsRef = useRef({
    satelliteCount: safeCount,
    orbitSpeed: safeSpeed,
    ringTiltDeg: safeTiltDeg,
    chromeColor,
    accentColor,
    backgroundColor,
    interactive,
  });
  propsRef.current = {
    satelliteCount: safeCount,
    orbitSpeed: safeSpeed,
    ringTiltDeg: safeTiltDeg,
    chromeColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  const renderDirtyRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    renderDirtyRef.current?.();
  }, [
    safeCount,
    safeSpeed,
    safeTiltDeg,
    chromeColor,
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

    let width = Math.max(1, container.clientWidth || 600);
    let height = Math.max(1, container.clientHeight || 380);
    let dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width || container.clientWidth || 600));
      height = Math.max(1, Math.floor(rect.height || container.clientHeight || 380));
      dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReduced = Boolean(reducedMotionMq?.matches);

    const state = {
      orbitPhase: 0.45,
      yaw: 0.36,
      pitchOffset: 0,
      rollOffset: 0,
      velYaw: 0,
      velPitch: 0,
      dragging: false,
      lastX: 0,
      lastY: 0,
    };

    const RING_SEGMENTS = 96;
    const FOV = 4.2;

    const drawChromeSphere = (
      sx: number,
      sy: number,
      r: number,
      chrome: HexRgb,
      accent: HexRgb,
      bg: HexRgb,
      isCore: boolean,
      isBeacon: boolean,
    ) => {
      if (r <= 0.5) return;

      // Ambient shadow halo beneath sphere
      const shadowGrad = ctx.createRadialGradient(
        sx + r * 0.16,
        sy + r * 0.22,
        r * 0.45,
        sx + r * 0.1,
        sy + r * 0.14,
        r * 1.42,
      );
      shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
      shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.arc(sx + r * 0.08, sy + r * 0.1, r * 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Primary anisotropic brushed chrome gradient
      const darkMetal = mixRgb(bg, chrome, 0.18);
      const midMetal = mixRgb(chrome, { r: 72, g: 82, b: 102 }, 0.35);
      const brightSpec = mixRgb(chrome, { r: 255, g: 255, b: 255 }, 0.72);
      const bounceMetal = mixRgb(midMetal, accent, isBeacon ? 0.55 : isCore ? 0.24 : 0.18);

      const sphereGrad = ctx.createRadialGradient(
        sx - r * 0.34,
        sy - r * 0.36,
        r * 0.05,
        sx,
        sy,
        r * 1.05,
      );
      sphereGrad.addColorStop(0, rgbCss(brightSpec));
      sphereGrad.addColorStop(0.24, rgbCss(chrome));
      sphereGrad.addColorStop(0.58, rgbCss(midMetal));
      sphereGrad.addColorStop(0.84, rgbCss(darkMetal));
      sphereGrad.addColorStop(1, rgbCss(bounceMetal));

      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fillStyle = sphereGrad;
      ctx.fill();

      if (isCore) {
        ctx.clip();

        // Studio horizon reflection band across brushed chrome equator
        const horizonGrad = ctx.createLinearGradient(sx, sy - r, sx, sy + r);
        horizonGrad.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
        horizonGrad.addColorStop(0.42, 'rgba(255, 255, 255, 0.02)');
        horizonGrad.addColorStop(0.49, 'rgba(10, 11, 14, 0.52)');
        horizonGrad.addColorStop(0.56, rgbCss(accent, 0.22));
        horizonGrad.addColorStop(0.75, 'rgba(20, 24, 34, 0.28)');
        horizonGrad.addColorStop(1, rgbCss(chrome, 0.2));
        ctx.fillStyle = horizonGrad;
        ctx.fillRect(sx - r, sy - r, r * 2, r * 2);

        // Brushed lathe micro-grooves
        ctx.lineWidth = 0.75;
        for (let i = -7; i <= 7; i += 1) {
          const ly = sy + (i / 8) * r * 0.92;
          const halfChord = Math.sqrt(Math.max(0, r * r - (ly - sy) * (ly - sy)));
          ctx.strokeStyle =
            i % 2 === 0 ? 'rgba(255, 255, 255, 0.055)' : 'rgba(10, 11, 14, 0.16)';
          ctx.beginPath();
          ctx.moveTo(sx - halfChord, ly);
          ctx.lineTo(sx + halfChord, ly);
          ctx.stroke();
        }

        // Crisp specular catchlight ellipse
        const catchGrad = ctx.createRadialGradient(
          sx - r * 0.36,
          sy - r * 0.38,
          0,
          sx - r * 0.36,
          sy - r * 0.38,
          r * 0.42,
        );
        catchGrad.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
        catchGrad.addColorStop(0.4, 'rgba(255, 255, 255, 0.24)');
        catchGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = catchGrad;
        ctx.beginPath();
        ctx.arc(sx - r * 0.36, sy - r * 0.38, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Sharp satellite pin-point catchlight + optional accent ring
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(sx - r * 0.32, sy - r * 0.32, Math.max(1.1, r * 0.22), 0, Math.PI * 2);
        ctx.fill();

        if (isBeacon) {
          ctx.strokeStyle = rgbCss(accent, 0.75);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(sx, sy, r * 1.32, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.restore();

      // Precision Fresnel rim edge
      ctx.strokeStyle = isBeacon
        ? rgbCss(accent, 0.85)
        : rgbCss(mixRgb(chrome, { r: 236, g: 238, b: 242 }, 0.4), isCore ? 0.42 : 0.55);
      ctx.lineWidth = isCore ? 1.25 : 0.9;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.stroke();
    };

    const drawScene = () => {
      const cfg = propsRef.current;
      const chromeRgb = parseHexRgb(cfg.chromeColor, { r: 200, g: 208, b: 220 });
      const accentRgb = parseHexRgb(cfg.accentColor, { r: 59, g: 130, b: 246 });
      const bgRgb = parseHexRgb(cfg.backgroundColor, { r: 10, g: 11, b: 14 });

      ctx.fillStyle = cfg.backgroundColor;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const modelScale = Math.min(width, height) * 0.36;

      // Subtle studio radial vignette + calibration reticle
      const studioGlow = ctx.createRadialGradient(
        cx,
        cy,
        modelScale * 0.1,
        cx,
        cy,
        modelScale * 1.65,
      );
      studioGlow.addColorStop(0, rgbCss(accentRgb, 0.09));
      studioGlow.addColorStop(0.55, rgbCss(chromeRgb, 0.03));
      studioGlow.addColorStop(1, rgbCss(bgRgb, 0));
      ctx.fillStyle = studioGlow;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.strokeStyle = '#191E2B';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, modelScale * 1.18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, modelScale * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const totalPitchRad = ((cfg.ringTiltDeg * Math.PI) / 180) + state.pitchOffset;
      const cosP = Math.cos(totalPitchRad);
      const sinP = Math.sin(totalPitchRad);
      const cosY = Math.cos(state.yaw);
      const sinY = Math.sin(state.yaw);
      const cosR = Math.cos(state.rollOffset);
      const sinR = Math.sin(state.rollOffset);

      const projectPoint = (px: number, py: number, pz: number) => {
        // Apply roll (Z), pitch (X), then yaw (Y)
        const rx = px * cosR - py * sinR;
        const ry = px * sinR + py * cosR;
        const rz = pz;

        const py1 = ry * cosP - rz * sinP;
        const pz1 = ry * sinP + rz * cosP;

        const x2 = rx * cosY + pz1 * sinY;
        const y2 = py1;
        const z2 = -rx * sinY + pz1 * cosY;

        const denom = Math.max(0.8, FOV - z2);
        const persp = FOV / denom;
        return {
          sx: cx + x2 * modelScale * persp,
          sy: cy + y2 * modelScale * persp,
          x: x2,
          y: y2,
          z: z2,
          persp,
        };
      };

      const drawList: DrawItem[] = [];

      // Central brushed sphere
      drawList.push({
        kind: 'core',
        z: 0,
        sx: cx,
        sy: cy,
        radius: modelScale * 0.355,
      });

      // Chrome orbital ring segments
      const ringRadius = 0.94;
      const ringPts: ReturnType<typeof projectPoint>[] = [];
      for (let i = 0; i < RING_SEGMENTS; i += 1) {
        const theta = (i / RING_SEGMENTS) * Math.PI * 2;
        ringPts.push(
          projectPoint(Math.cos(theta) * ringRadius, 0, Math.sin(theta) * ringRadius),
        );
      }

      for (let i = 0; i < RING_SEGMENTS; i += 1) {
        const a = ringPts[i];
        const b = ringPts[(i + 1) % RING_SEGMENTS];
        const tx = b.x - a.x;
        const ty = b.y - a.y;
        const tz = b.z - a.z;
        const tLen = Math.hypot(tx, ty, tz) || 1;
        drawList.push({
          kind: 'ring',
          z: 0.5 * (a.z + b.z),
          x0: a.sx,
          y0: a.sy,
          x1: b.sx,
          y1: b.sy,
          nx: tx / tLen,
          ny: ty / tLen,
          nz: tz / tLen,
          persp: 0.5 * (a.persp + b.persp),
          phase: i / RING_SEGMENTS,
        });
      }

      // Satellite spheres orbiting along the tilted chrome track
      const satCount = cfg.satelliteCount;
      for (let i = 0; i < satCount; i += 1) {
        const theta = state.orbitPhase + (i / satCount) * Math.PI * 2;
        const radialTrack = ringRadius;
        const bobY = Math.sin(theta * 2 + i) * 0.015;
        const p = projectPoint(
          Math.cos(theta) * radialTrack,
          bobY,
          Math.sin(theta) * radialTrack,
        );
        const satBaseR = i === 0 ? 10.5 : 6.5 + (i % 2) * 2.2;
        drawList.push({
          kind: 'satellite',
          z: p.z,
          sx: p.sx,
          sy: p.sy,
          radius: satBaseR * p.persp * (modelScale / 136),
          index: i,
          isBeacon: i === 0,
        });
      }

      // Back-to-front painter's sort
      drawList.sort((a, b) => a.z - b.z);

      const darkChrome = mixRgb(bgRgb, chromeRgb, 0.22);
      const specChrome = mixRgb(chromeRgb, { r: 255, g: 255, b: 255 }, 0.85);
      const lightDirX = -0.58;
      const lightDirY = -0.62;
      const lightDirZ = 0.52;

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 0; i < drawList.length; i += 1) {
        const item = drawList[i];
        if (item.kind === 'core') {
          drawChromeSphere(
            item.sx,
            item.sy,
            item.radius,
            chromeRgb,
            accentRgb,
            bgRgb,
            true,
            false,
          );
        } else if (item.kind === 'ring') {
          const depthNorm = Math.max(0, Math.min(1, (item.z + 1.1) / 2.2));
          const bandWidth = Math.max(3.5, 8.2 * item.persp * (modelScale / 136));

          // Anisotropic metallic sheen computed from tangent vector vs studio key light
          const align = Math.abs(item.nx * lightDirX + item.ny * lightDirY + item.nz * lightDirZ);
          const sheen = Math.pow(1 - Math.min(1, align), 2.4);

          // Traveling accent highlight wave around chrome ring
          const wave = Math.max(
            0,
            Math.cos((item.phase * Math.PI * 2) - state.orbitPhase),
          );
          const accentMix = Math.pow(wave, 5) * 0.65;

          const baseSegColor = mixRgb(darkChrome, chromeRgb, 0.35 + depthNorm * 0.55);
          const litSegColor = mixRgb(baseSegColor, specChrome, sheen * 0.72);
          const finalSegColor = mixRgb(litSegColor, accentRgb, accentMix);

          // Subtle dark bevel casing
          ctx.strokeStyle = rgbCss(bgRgb, 0.92);
          ctx.lineWidth = bandWidth + 2.4;
          ctx.beginPath();
          ctx.moveTo(item.x0, item.y0);
          ctx.lineTo(item.x1, item.y1);
          ctx.stroke();

          // Metallic chrome tube body
          ctx.strokeStyle = rgbCss(finalSegColor, 0.55 + depthNorm * 0.45);
          ctx.lineWidth = bandWidth;
          ctx.beginPath();
          ctx.moveTo(item.x0, item.y0);
          ctx.lineTo(item.x1, item.y1);
          ctx.stroke();

          // Sharp specular crest filament
          ctx.strokeStyle = rgbCss(
            mixRgb(specChrome, accentRgb, accentMix * 0.6),
            0.2 + sheen * 0.65 * depthNorm,
          );
          ctx.lineWidth = Math.max(1, bandWidth * 0.24);
          ctx.beginPath();
          ctx.moveTo(item.x0, item.y0);
          ctx.lineTo(item.x1, item.y1);
          ctx.stroke();
        } else {
          drawChromeSphere(
            item.sx,
            item.sy,
            Math.max(3, item.radius),
            chromeRgb,
            accentRgb,
            bgRgb,
            false,
            item.isBeacon,
          );
        }
      }

      if (readoutRef.current) {
        const effTilt = Math.round(((totalPitchRad * 180) / Math.PI) % 360);
        const effYaw = Math.round((((state.yaw * 180) / Math.PI) % 360 + 360) % 360);
        readoutRef.current.textContent = `TILT ${effTilt >= 0 ? '+' : ''}${effTilt}deg  YAW ${String(
          effYaw,
        ).padStart(3, '0')}deg`;
      }
    };

    renderDirtyRef.current = drawScene;

    const ro = new ResizeObserver(() => {
      syncSize();
      drawScene();
    });
    ro.observe(container);

    const onPointerDown = (e: PointerEvent) => {
      if (!propsRef.current.interactive) return;
      if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
      state.dragging = true;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      state.velYaw = 0;
      state.velPitch = 0;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on unsupported targets
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!state.dragging) return;
      if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      state.yaw += dx * 0.0085;
      state.pitchOffset = Math.max(-1.15, Math.min(1.15, state.pitchOffset + dy * 0.0065));
      state.velYaw = dx * 0.24;
      state.velPitch = dy * 0.14;
      if (isReduced) {
        drawScene();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!state.dragging) return;
      state.dragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    };

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden) return;

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));

      if (!isReduced) {
        state.orbitPhase = (state.orbitPhase + propsRef.current.orbitSpeed * dt) % (Math.PI * 2);
        if (!state.dragging) {
          state.yaw += state.velYaw * dt;
          state.pitchOffset = Math.max(
            -1.15,
            Math.min(1.15, state.pitchOffset + state.velPitch * dt),
          );
          const damping = Math.exp(-3.8 * dt);
          state.velYaw *= damping;
          state.velPitch *= damping;
          // Gentle settling toward base ringTilt pitch offset
          state.pitchOffset *= Math.exp(-0.55 * dt);
        }
      }

      drawScene();

      if (!isReduced && !document.hidden && !disposed) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const scheduleFrame = () => {
      if (disposed || document.hidden || rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        lastTime = performance.now();
        if (isReduced) {
          drawScene();
        } else {
          scheduleFrame();
        }
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReduced = e.matches;
      if (isReduced) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        drawScene();
      } else {
        scheduleFrame();
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedMotionMq?.addEventListener('change', onMotionChange);

    drawScene();
    if (!isReduced && !document.hidden) {
      scheduleFrame();
    }

    return () => {
      disposed = true;
      renderDirtyRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotionMq?.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative h-[380px] w-full overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] select-none touch-none ${
        interactive ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
      } ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />

      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between font-mono text-[10px]">
        <div className="flex items-center gap-1.5 rounded border border-[#1E2230] bg-[#0F1117]/90 px-2 py-0.5 text-[#9499A6]">
          <Orbit className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
          <span>CHROME ORBIT // {safeCount} SATS</span>
        </div>
        <span
          ref={readoutRef}
          className="rounded border border-[#1E2230] bg-[#0F1117]/90 px-2 py-0.5 tabular-nums text-[#ECEEF2]"
        >
          TILT +{Math.round(safeTiltDeg)}deg YAW 021deg
        </span>
      </div>

      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between font-mono text-[10px] text-[#636875]">
        <span>{interactive ? 'DRAG TO TILT ORBITAL PLANE' : 'ORBIT LOCKED'}</span>
        <span style={{ color: accentColor }}>RATE {safeSpeed.toFixed(2)} RAD/S</span>
      </div>
    </div>
  );
};
