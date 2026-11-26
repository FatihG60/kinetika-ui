import React, { useEffect, useRef } from 'react';
import { hexToRgbBytes } from '../webgl/shaderUtils';

export interface NeonRainProps {
  /** Number of active atmospheric rain streaks */
  dropCount?: number;
  /** Fall speed multiplier */
  fallSpeed?: number;
  /** Prevailing diagonal wind angle in degrees (-30 to 30) */
  windAngle?: number;
  /** Base droplet filament color */
  dropColor?: string;
  /** Luminous tip, horizon ripple, and deflected wake accent color */
  accentColor?: string;
  /** Dark stage substrate background color */
  backgroundColor?: string;
  /** Enable pointer wind deflection umbrella and gust pulses */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

interface RainDrop {
  x: number;
  y: number;
  depth: number;
  length: number;
  speedMul: number;
  accentMix: number;
  deflectX: number;
}

interface HorizonRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  accent: number;
}

interface SplashSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  accent: number;
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function spawnDrop(width: number, height: number, spreadY: boolean, windTan: number): RainDrop {
  const depth = 0.32 + Math.random() * 0.68;
  const horizontalSweep = Math.abs(windTan) * height + 80;
  const x = -horizontalSweep * 0.5 + Math.random() * (width + horizontalSweep);
  const y = spreadY ? Math.random() * (height * 0.92) : -20 - Math.random() * 140;
  return {
    x,
    y,
    depth,
    length: 18 + depth * 44,
    speedMul: 0.78 + Math.random() * 0.44,
    accentMix: Math.random() < 0.34 ? 0.65 + Math.random() * 0.35 : Math.random() * 0.35,
    deflectX: 0,
  };
}

export const NeonRain: React.FC<NeonRainProps> = ({
  dropCount = 90,
  fallSpeed = 1.0,
  windAngle = 12,
  dropColor = '#9499A6',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTriggerRef = useRef<(() => void) | null>(null);

  const propsRef = useRef({
    dropCount,
    fallSpeed,
    windAngle,
    dropColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    dropCount,
    fallSpeed,
    windAngle,
    dropColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    renderTriggerRef.current?.();
  }, [
    dropCount,
    fallSpeed,
    windAngle,
    dropColor,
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

    const safeDropCount = () =>
      Math.max(16, Math.min(260, Math.round(finiteOr(propsRef.current.dropCount, 90))));

    const initTan = Math.tan((finiteOr(propsRef.current.windAngle, 12) * Math.PI) / 180);
    const drops: RainDrop[] = [];
    const initialCount = safeDropCount();
    for (let i = 0; i < initialCount; i += 1) {
      drops.push(spawnDrop(width, height, true, initTan));
    }

    const ripples: HorizonRipple[] = [];
    const sparks: SplashSpark[] = [];

    const pointer = {
      targetX: width * 0.5,
      targetY: height * 0.45,
      x: width * 0.5,
      y: height * 0.45,
      inside: false,
      energy: 0,
      gust: 0,
    };

    const motionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReducedMotion = Boolean(motionQuery?.matches);

    const syncSize = () => {
      const prevW = width;
      const prevH = height;
      const rect = container.getBoundingClientRect();
      const nextW = rect.width > 0 ? Math.floor(rect.width) : container.clientWidth || 640;
      const nextH = rect.height > 0 ? Math.floor(rect.height) : container.clientHeight || 360;
      width = Math.max(1, finiteOr(nextW, 640));
      height = Math.max(1, finiteOr(nextH, 360));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (prevW > 1 && prevH > 1 && (prevW !== width || prevH !== height)) {
        const sx = width / prevW;
        const sy = height / prevH;
        for (let i = 0; i < drops.length; i += 1) {
          drops[i].x *= sx;
          drops[i].y *= sy;
        }
      }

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
      const baseAngleDeg = Math.max(-40, Math.min(40, finiteOr(cur.windAngle, 12)));
      const speed = Math.max(0.1, Math.min(4, finiteOr(cur.fallSpeed, 1.0)));
      const activeInteractive = Boolean(cur.interactive);

      const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
      const [drR, drG, drB] = hexToRgbBytes(cur.dropColor, [148, 153, 166]);
      const [acR, acG, acB] = hexToRgbBytes(cur.accentColor, [59, 130, 246]);

      if (!isReducedMotion) {
        const smooth = 1 - Math.exp(-8 * Math.max(dt, 0.001));
        const targetEnergy = activeInteractive && pointer.inside ? 1 : 0;
        pointer.energy += (targetEnergy - pointer.energy) * smooth;
        if (activeInteractive && pointer.inside) {
          pointer.x += (pointer.targetX - pointer.x) * smooth;
          pointer.y += (pointer.targetY - pointer.y) * smooth;
        }
        pointer.gust *= Math.exp(-4.5 * Math.max(dt, 0.001));
      } else {
        pointer.energy = activeInteractive && pointer.inside ? 1 : 0;
        if (activeInteractive && pointer.inside) {
          pointer.x = pointer.targetX;
          pointer.y = pointer.targetY;
        }
        pointer.gust = 0;
      }

      const pointerWindOffsetDeg =
        activeInteractive && pointer.energy > 0.01
          ? ((pointer.x / Math.max(1, width)) - 0.5) * 14 * pointer.energy
          : 0;
      const effectiveAngleRad = ((baseAngleDeg + pointerWindOffsetDeg) * Math.PI) / 180;
      const windTan = Math.tan(effectiveAngleRad);

      const targetCount = safeDropCount();
      while (drops.length < targetCount) {
        drops.push(spawnDrop(width, height, true, windTan));
      }
      if (drops.length > targetCount) {
        drops.length = targetCount;
      }

      // 1. Opaque backdrop
      ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
      ctx.fillRect(0, 0, width, height);

      // 2. Atmospheric lower horizon plane & subtle mist gradient
      const horizonTop = height * 0.76;
      const horizonGrad = ctx.createLinearGradient(0, horizonTop, 0, height);
      horizonGrad.addColorStop(0, `rgba(${acR}, ${acG}, ${acB}, 0)`);
      horizonGrad.addColorStop(0.28, `rgba(${acR}, ${acG}, ${acB}, 0.055)`);
      horizonGrad.addColorStop(1, `rgba(${acR}, ${acG}, ${acB}, 0.015)`);
      ctx.fillStyle = horizonGrad;
      ctx.fillRect(0, horizonTop, width, height - horizonTop);

      // Subtle atmospheric perspective horizon line
      const lineGrad = ctx.createLinearGradient(0, 0, width, 0);
      lineGrad.addColorStop(0, `rgba(${acR}, ${acG}, ${acB}, 0)`);
      lineGrad.addColorStop(0.5, `rgba(${acR}, ${acG}, ${acB}, 0.16)`);
      lineGrad.addColorStop(1, `rgba(${acR}, ${acG}, ${acB}, 0)`);
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.8);
      ctx.lineTo(width, height * 0.8);
      ctx.stroke();

      // 3. Subtle pointer aerodynamic umbrella field indicator
      const deflectRadius = 135;
      if (activeInteractive && pointer.energy > 0.02) {
        const wakeGrad = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          4,
          pointer.x,
          pointer.y,
          deflectRadius,
        );
        wakeGrad.addColorStop(0, `rgba(${acR}, ${acG}, ${acB}, ${(pointer.energy * 0.12).toFixed(3)})`);
        wakeGrad.addColorStop(0.6, `rgba(${acR}, ${acG}, ${acB}, ${(pointer.energy * 0.04).toFixed(3)})`);
        wakeGrad.addColorStop(1, `rgba(${acR}, ${acG}, ${acB}, 0)`);
        ctx.fillStyle = wakeGrad;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, deflectRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Advance & draw rain streaks
      const deflectRadSq = deflectRadius * deflectRadius;
      ctx.lineCap = 'round';

      for (let i = 0; i < drops.length; i += 1) {
        const d = drops[i];
        const splashY = height * (0.79 + d.depth * 0.17);
        const vy = (320 + d.depth * 390) * d.speedMul * speed * (1 + pointer.gust * 0.65);
        const vx = vy * windTan;

        let localEnergy = 0;
        if (activeInteractive && pointer.energy > 0.01) {
          const dx = d.x - pointer.x;
          const dy = d.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < deflectRadSq) {
            const dist = Math.sqrt(Math.max(1, distSq));
            const falloff = (1 - dist / deflectRadius) * pointer.energy;
            localEnergy = falloff;
            if (!isReducedMotion) {
              const side = dx >= 0 ? 1 : -1;
              d.deflectX += side * falloff * 520 * dt;
            }
          }
        }

        if (!isReducedMotion) {
          d.deflectX *= Math.exp(-6 * Math.max(dt, 0.001));
          d.x += (vx + d.deflectX) * dt;
          d.y += vy * dt;

          if (d.y >= splashY) {
            if (ripples.length < 75) {
              ripples.push({
                x: d.x,
                y: splashY,
                radius: 1.5,
                maxRadius: 10 + d.depth * 20,
                alpha: 0.45 + d.depth * 0.42,
                accent: Math.min(1, d.accentMix + localEnergy * 0.5),
              });
            }
            if (d.depth > 0.52 && sparks.length < 90) {
              const sparkCount = 2;
              for (let s = 0; s < sparkCount; s += 1) {
                sparks.push({
                  x: d.x,
                  y: splashY,
                  vx: (s === 0 ? -1 : 1) * (24 + Math.random() * 42) + vx * 0.12,
                  vy: -(38 + Math.random() * 54) * d.depth,
                  life: 0,
                  maxLife: 0.22 + Math.random() * 0.16,
                  accent: Math.min(1, d.accentMix + 0.25),
                });
              }
            }
            const fresh = spawnDrop(width, height, false, windTan);
            d.x = fresh.x;
            d.y = fresh.y;
            d.depth = fresh.depth;
            d.length = fresh.length;
            d.speedMul = fresh.speedMul;
            d.accentMix = fresh.accentMix;
            d.deflectX = 0;
          }
        }

        const totalVx = vx + d.deflectX;
        const vLen = Math.hypot(totalVx, vy) || 1;
        const ux = totalVx / vLen;
        const uy = vy / vLen;

        const streakLen = d.length * (0.75 + speed * 0.35);
        const tailX = d.x - ux * streakLen;
        const tailY = d.y - uy * streakLen;

        const mix = Math.min(1, d.accentMix + localEnergy * 0.75);
        const r = Math.round(drR + (acR - drR) * mix);
        const g = Math.round(drG + (acG - drG) * mix);
        const b = Math.round(drB + (acB - drB) * mix);
        const alpha = Math.min(0.95, 0.2 + d.depth * 0.58 + localEnergy * 0.25);

        const grad = ctx.createLinearGradient(tailX, tailY, d.x, d.y);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
        grad.addColorStop(0.7, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.45).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = 0.75 + d.depth * 1.05;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(d.x, d.y);
        ctx.stroke();

        // Luminous droplet head glint
        if (d.depth > 0.55 || localEnergy > 0.2) {
          ctx.fillStyle = `rgba(236, 238, 242, ${(alpha * 0.78).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, 0.75 + d.depth * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 5. Render elliptical ground ripples on horizon plane
      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        const rp = ripples[i];
        if (!isReducedMotion) {
          rp.radius += dt * (28 + rp.maxRadius * 1.45);
        }
        const progress = rp.radius / rp.maxRadius;
        if (progress >= 1) {
          ripples.splice(i, 1);
          continue;
        }

        const fade = (1 - progress) * rp.alpha;
        const r = Math.round(drR + (acR - drR) * rp.accent);
        const g = Math.round(drG + (acG - drG) * rp.accent);
        const b = Math.round(drB + (acB - drB) * rp.accent);

        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(fade * 0.72).toFixed(3)})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.radius, rp.radius * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 6. Render tiny rebound splash sparks
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const sp = sparks[i];
        if (!isReducedMotion) {
          sp.life += dt;
          sp.vy += 260 * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
        }
        if (sp.life >= sp.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        const alpha = (1 - sp.life / sp.maxLife) * 0.85;
        const r = Math.round(drR + (acR - drR) * sp.accent);
        const g = Math.round(drG + (acG - drG) * sp.accent);
        const b = Math.round(drB + (acB - drB) * sp.accent);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 1.0, 0, Math.PI * 2);
        ctx.fill();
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
        pointer.gust = 1;
        ripples.push({
          x: pointer.targetX,
          y: Math.max(height * 0.8, Math.min(height * 0.94, pointer.targetY)),
          radius: 4,
          maxRadius: 68,
          alpha: 0.9,
          accent: 1,
        });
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
