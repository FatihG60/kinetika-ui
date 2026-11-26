import React, { useEffect, useRef } from 'react';
import { hexToRgbBytes } from '../webgl/shaderUtils';

export interface LightspeedFieldProps {
  /** Total active stars streaking through the 3D tunnel */
  starCount?: number;
  /** Forward hyperspace travel velocity multiplier */
  warpSpeed?: number;
  /** Velocity trail elongation factor */
  streakLength?: number;
  /** Core luminous star head color */
  starColor?: string;
  /** Hyperspace blue-shift tail and core tunnel glow color */
  accentColor?: string;
  /** Deep void canvas background fill */
  backgroundColor?: string;
  /** Enable pointer heading steering and pointer-down hyperdrive surge */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

interface WarpStar {
  x: number;
  y: number;
  z: number;
  prevZ: number;
  brightness: number;
  hueMix: number;
  size: number;
}

interface ShockwaveRing {
  radius: number;
  maxRadius: number;
  alpha: number;
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function spawnStar(initialDepthSpread: boolean): WarpStar {
  const angle = Math.random() * Math.PI * 2;
  const dist = 0.06 + Math.pow(Math.random(), 0.72) * 1.15;
  const z = initialDepthSpread ? 0.08 + Math.random() * 0.92 : 0.88 + Math.random() * 0.14;
  return {
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist,
    z,
    prevZ: Math.min(1.05, z + 0.03),
    brightness: 0.45 + Math.random() * 0.55,
    hueMix: Math.random(),
    size: 0.7 + Math.random() * 0.9,
  };
}

export const LightspeedField: React.FC<LightspeedFieldProps> = ({
  starCount = 260,
  warpSpeed = 1.0,
  streakLength = 1.2,
  starColor = '#ECEEF2',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTriggerRef = useRef<(() => void) | null>(null);

  const propsRef = useRef({
    starCount,
    warpSpeed,
    streakLength,
    starColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    starCount,
    warpSpeed,
    streakLength,
    starColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    renderTriggerRef.current?.();
  }, [
    starCount,
    warpSpeed,
    streakLength,
    starColor,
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

    const safeStarCount = () =>
      Math.max(40, Math.min(800, Math.round(finiteOr(propsRef.current.starCount, 260))));

    const stars: WarpStar[] = [];
    const initialCount = safeStarCount();
    for (let i = 0; i < initialCount; i += 1) {
      stars.push(spawnStar(true));
    }

    const shockwaves: ShockwaveRing[] = [];
    const pointer = {
      targetNx: 0,
      targetNy: 0,
      nx: 0,
      ny: 0,
      inside: false,
      energy: 0,
      surgeDown: false,
      surgeEnergy: 0,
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
      const targetCount = safeStarCount();
      while (stars.length < targetCount) {
        stars.push(spawnStar(true));
      }
      if (stars.length > targetCount) {
        stars.length = targetCount;
      }

      const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
      const [stR, stG, stB] = hexToRgbBytes(cur.starColor, [236, 238, 242]);
      const [acR, acG, acB] = hexToRgbBytes(cur.accentColor, [59, 130, 246]);

      const speed = Math.max(0.05, Math.min(5.0, finiteOr(cur.warpSpeed, 1.0)));
      const streak = Math.max(0.1, Math.min(4.0, finiteOr(cur.streakLength, 1.2)));

      if (!isReducedMotion) {
        const activeInteractive = Boolean(cur.interactive);
        const energyTarget = activeInteractive && pointer.inside ? 1 : 0;
        const smooth = 1 - Math.exp(-7 * Math.max(dt, 0.001));
        pointer.energy += (energyTarget - pointer.energy) * smooth;

        const aimX = activeInteractive && pointer.inside ? pointer.targetNx : 0;
        const aimY = activeInteractive && pointer.inside ? pointer.targetNy : 0;
        pointer.nx += (aimX - pointer.nx) * smooth;
        pointer.ny += (aimY - pointer.ny) * smooth;

        const surgeTarget = activeInteractive && pointer.surgeDown ? 1 : 0;
        const surgeSmooth = 1 - Math.exp((surgeTarget > pointer.surgeEnergy ? -9 : -5) * Math.max(dt, 0.001));
        pointer.surgeEnergy += (surgeTarget - pointer.surgeEnergy) * surgeSmooth;
      } else {
        pointer.energy = 0;
        pointer.surgeEnergy = 0;
      }

      const surgeMult = 1 + pointer.surgeEnergy * 2.55;
      const effectiveSpeed = speed * surgeMult;

      const vpX = width * 0.5 + pointer.nx * width * 0.22;
      const vpY = height * 0.5 + pointer.ny * height * 0.22;
      const fov = Math.min(width, height) * (0.76 - pointer.surgeEnergy * 0.14);

      // Substrate void fill
      ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
      ctx.fillRect(0, 0, width, height);

      // Subtle atmospheric tunnel core glow centered at vanishing heading
      const coreGlowR = Math.max(width, height) * (0.42 + pointer.surgeEnergy * 0.18);
      const coreGlow = ctx.createRadialGradient(vpX, vpY, 0, vpX, vpY, coreGlowR);
      coreGlow.addColorStop(
        0,
        `rgba(${acR}, ${acG}, ${acB}, ${(0.12 + pointer.surgeEnergy * 0.22).toFixed(3)})`,
      );
      coreGlow.addColorStop(
        0.4,
        `rgba(${acR}, ${acG}, ${acB}, ${(0.04 + pointer.surgeEnergy * 0.08).toFixed(3)})`,
      );
      coreGlow.addColorStop(1, `rgba(${acR}, ${acG}, ${acB}, 0)`);
      ctx.fillStyle = coreGlow;
      ctx.fillRect(0, 0, width, height);

      // Advance 3D stars and project perspective velocity streaks
      const zStepBase = isReducedMotion ? 0 : dt * 0.58 * effectiveSpeed;
      const trailScale = (0.045 + effectiveSpeed * 0.045) * streak;

      ctx.lineCap = 'round';
      for (let i = 0; i < stars.length; i += 1) {
        const s = stars[i];
        if (!isReducedMotion) {
          s.prevZ = s.z;
          // Accelerate slightly as stars rush past the observer plane
          const accel = 0.55 + (1.0 - s.z) * 1.15;
          s.z -= zStepBase * accel;

          // Subtle lateral banking while steering heading
          s.x -= pointer.nx * dt * 0.28 * (1.1 - s.z);
          s.y -= pointer.ny * dt * 0.28 * (1.1 - s.z);

          if (s.z <= 0.03 || Math.abs(s.x) > 1.8 || Math.abs(s.y) > 1.8) {
            const fresh = spawnStar(false);
            s.x = fresh.x;
            s.y = fresh.y;
            s.z = fresh.z;
            s.prevZ = fresh.z + 0.015;
            s.brightness = fresh.brightness;
            s.hueMix = fresh.hueMix;
            s.size = fresh.size;
          }
        }

        const headX = vpX + (s.x / s.z) * fov;
        const headY = vpY + (s.y / s.z) * fov;

        // Margin check
        if (headX < -80 || headX > width + 80 || headY < -80 || headY > height + 80) {
          if (!isReducedMotion && s.z < 0.25) {
            const fresh = spawnStar(false);
            s.x = fresh.x;
            s.y = fresh.y;
            s.z = fresh.z;
            s.prevZ = fresh.z + 0.015;
          }
          continue;
        }

        const tailZ = Math.min(1.08, Math.max(s.prevZ, s.z + trailScale * (1.08 - s.z * 0.5)));
        const tailX = vpX + (s.x / tailZ) * fov;
        const tailY = vpY + (s.y / tailZ) * fov;

        const depthAlpha = Math.max(0, Math.min(1, (1.02 - s.z) * 1.18)) * s.brightness;
        if (depthAlpha < 0.02) continue;

        const mixAmt = Math.min(1, s.hueMix * 0.65 + pointer.surgeEnergy * 0.35);
        const r = Math.round(stR + (acR - stR) * mixAmt);
        const g = Math.round(stG + (acG - stG) * mixAmt);
        const b = Math.round(stB + (acB - stB) * mixAmt);

        const thickness = s.size * (0.65 + (1.0 - s.z) * (1.45 + pointer.surgeEnergy * 0.9));

        const grad = ctx.createLinearGradient(tailX, tailY, headX, headY);
        grad.addColorStop(0, `rgba(${acR}, ${acG}, ${acB}, 0)`);
        grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${(depthAlpha * 0.58).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${stR}, ${stG}, ${stB}, ${Math.min(1, depthAlpha * 0.96).toFixed(3)})`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = thickness;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(headX, headY);
        ctx.stroke();

        // Crisp pinpoint leading photon head on closer stars
        if (s.z < 0.52) {
          ctx.fillStyle = `rgba(${stR}, ${stG}, ${stB}, ${Math.min(1, depthAlpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(headX, headY, Math.max(0.7, thickness * 0.45), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Hyperdrive engagement shockwave rings
      for (let i = shockwaves.length - 1; i >= 0; i -= 1) {
        const wave = shockwaves[i];
        if (!isReducedMotion) {
          wave.radius += dt * Math.max(width, height) * 1.15;
          wave.alpha = Math.max(0, 1 - wave.radius / wave.maxRadius);
        }
        if (wave.alpha <= 0.01) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(${acR}, ${acG}, ${acB}, ${(wave.alpha * 0.48).toFixed(3)})`;
        ctx.lineWidth = 1.5 + wave.alpha * 1.5;
        ctx.beginPath();
        ctx.arc(vpX, vpY, wave.radius, 0, Math.PI * 2);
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
      const nx = ((clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((clientY - rect.top) / rect.height - 0.5) * 2;
      if (!Number.isFinite(nx) || !Number.isFinite(ny)) return;
      pointer.targetNx = Math.max(-1, Math.min(1, nx));
      pointer.targetNy = Math.max(-1, Math.min(1, ny));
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
      pointer.surgeDown = true;
      if (!isReducedMotion) {
        shockwaves.push({
          radius: 8,
          maxRadius: Math.hypot(width, height) * 0.65,
          alpha: 1,
        });
      }
      requestDraw();
    };

    const onPointerUp = () => {
      pointer.surgeDown = false;
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      pointer.surgeDown = false;
      if (isReducedMotion) requestDraw();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        pointer.surgeDown = false;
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
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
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
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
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
