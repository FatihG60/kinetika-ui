import React, { useEffect, useRef } from 'react';
import { hexToRgbBytes } from '../webgl/shaderUtils';

export interface GlitterWarpProps {
  /** Number of shimmering deep-space micro-facet particles */
  particleCount?: number;
  /** Harmonic crystalline twinkle speed multiplier */
  twinkleSpeed?: number;
  /** Radial gravity warp radius around pointer in CSS pixels */
  warpRadius?: number;
  /** Primary starfield and micro-facet crystal tint */
  baseColor?: string;
  /** Gravity lens caustic rim and flare accent color */
  accentColor?: string;
  /** Deep space substrate background fill */
  backgroundColor?: string;
  /** Enable pointer radial gravity warp and click shimmer waves */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

interface GlitterParticle {
  nx: number;
  ny: number;
  depth: number;
  size: number;
  twinkleFreq: number;
  twinklePhase: number;
  driftPhase: number;
  facetAngle: number;
  accentBias: number;
  isFacet: boolean;
  dispX: number;
  dispY: number;
  velX: number;
  velY: number;
}

interface ShimmerWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function spawnParticle(): GlitterParticle {
  const depth = 0.25 + Math.random() * 0.75;
  return {
    nx: Math.random(),
    ny: Math.random(),
    depth,
    size: 0.65 + depth * 1.45,
    twinkleFreq: 1.4 + Math.random() * 3.8,
    twinklePhase: Math.random() * Math.PI * 2,
    driftPhase: Math.random() * Math.PI * 2,
    facetAngle: Math.random() * Math.PI,
    accentBias: Math.random() < 0.28 ? 0.5 + Math.random() * 0.5 : Math.random() * 0.35,
    isFacet: Math.random() < 0.34,
    dispX: 0,
    dispY: 0,
    velX: 0,
    velY: 0,
  };
}

export const GlitterWarp: React.FC<GlitterWarpProps> = ({
  particleCount = 240,
  twinkleSpeed = 1.0,
  warpRadius = 160,
  baseColor = '#ECEEF2',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTriggerRef = useRef<(() => void) | null>(null);

  const propsRef = useRef({
    particleCount,
    twinkleSpeed,
    warpRadius,
    baseColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    particleCount,
    twinkleSpeed,
    warpRadius,
    baseColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    renderTriggerRef.current?.();
  }, [
    particleCount,
    twinkleSpeed,
    warpRadius,
    baseColor,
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
    let elapsed = 1.2;

    const safeCount = () =>
      Math.max(40, Math.min(640, Math.round(finiteOr(propsRef.current.particleCount, 240))));

    const particles: GlitterParticle[] = [];
    const initialCount = safeCount();
    for (let i = 0; i < initialCount; i += 1) {
      particles.push(spawnParticle());
    }

    const shimmerWaves: ShimmerWave[] = [];
    const pointer = {
      targetX: width * 0.5,
      targetY: height * 0.5,
      x: width * 0.5,
      y: height * 0.5,
      inside: false,
      energy: 0,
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
      const targetCount = safeCount();
      while (particles.length < targetCount) {
        particles.push(spawnParticle());
      }
      if (particles.length > targetCount) {
        particles.length = targetCount;
      }

      const twinkleSpd = Math.max(0.05, Math.min(5, finiteOr(cur.twinkleSpeed, 1.0)));
      const warpR = Math.max(40, Math.min(380, finiteOr(cur.warpRadius, 160)));
      const activeInteractive = Boolean(cur.interactive);

      const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
      const [bsR, bsG, bsB] = hexToRgbBytes(cur.baseColor, [236, 238, 242]);
      const [acR, acG, acB] = hexToRgbBytes(cur.accentColor, [59, 130, 246]);

      if (!isReducedMotion) {
        elapsed += dt;
        const smooth = 1 - Math.exp(-9 * Math.max(dt, 0.001));
        const targetEnergy = activeInteractive && pointer.inside ? 1 : 0;
        pointer.energy += (targetEnergy - pointer.energy) * smooth;
        if (activeInteractive && pointer.inside) {
          pointer.x += (pointer.targetX - pointer.x) * smooth;
          pointer.y += (pointer.targetY - pointer.y) * smooth;
        }
      } else {
        pointer.energy = activeInteractive && pointer.inside ? 1 : 0;
        if (activeInteractive && pointer.inside) {
          pointer.x = pointer.targetX;
          pointer.y = pointer.targetY;
        }
      }

      // 1. Opaque deep space backdrop
      ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
      ctx.fillRect(0, 0, width, height);

      // Subtle atmospheric deep-space nebula gradient
      const nebula = ctx.createRadialGradient(
        width * 0.5,
        height * 0.48,
        0,
        width * 0.5,
        height * 0.48,
        Math.max(width, height) * 0.6,
      );
      nebula.addColorStop(0, `rgba(${acR}, ${acG}, ${acB}, 0.045)`);
      nebula.addColorStop(1, `rgba(${acR}, ${acG}, ${acB}, 0)`);
      ctx.fillStyle = nebula;
      ctx.fillRect(0, 0, width, height);

      // Subtle gravity warp ring glow around pointer
      if (activeInteractive && pointer.energy > 0.02) {
        const lensGrad = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          warpR * 0.15,
          pointer.x,
          pointer.y,
          warpR * 1.15,
        );
        lensGrad.addColorStop(0, `rgba(${bgR}, ${bgG}, ${bgB}, ${(pointer.energy * 0.35).toFixed(3)})`);
        lensGrad.addColorStop(0.72, `rgba(${acR}, ${acG}, ${acB}, ${(pointer.energy * 0.11).toFixed(3)})`);
        lensGrad.addColorStop(1, `rgba(${acR}, ${acG}, ${acB}, 0)`);
        ctx.fillStyle = lensGrad;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, warpR * 1.15, 0, Math.PI * 2);
        ctx.fill();

        // Faint optical caustic rim
        ctx.strokeStyle = `rgba(${acR}, ${acG}, ${acB}, ${(pointer.energy * 0.18).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, warpR * 0.88, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Advance click shimmer waves
      for (let i = shimmerWaves.length - 1; i >= 0; i -= 1) {
        const sw = shimmerWaves[i];
        if (!isReducedMotion) {
          sw.radius += dt * 420;
          sw.alpha = Math.max(0, 1 - sw.radius / sw.maxRadius);
        }
        if (sw.alpha <= 0.01) {
          shimmerWaves.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(${acR}, ${acG}, ${acB}, ${(sw.alpha * 0.28).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 2. Update & draw micro-facet particles
      const warpRadSq = warpR * warpR;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const driftX = Math.cos(elapsed * 0.38 + p.driftPhase) * 9 * p.depth;
        const driftY = Math.sin(elapsed * 0.31 + p.driftPhase * 1.4) * 7 * p.depth;
        const homeX = p.nx * width + driftX;
        const homeY = p.ny * height + driftY;

        let targetDispX = 0;
        let targetDispY = 0;
        let warpEnergy = 0;

        if (activeInteractive && pointer.energy > 0.01) {
          const dx = homeX - pointer.x;
          const dy = homeY - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < warpRadSq) {
            const dist = Math.sqrt(Math.max(1, distSq));
            const falloff = 1 - dist / warpR;
            const push = Math.pow(falloff, 0.85) * warpR * 0.44 * p.depth * pointer.energy;
            targetDispX = (dx / dist) * push;
            targetDispY = (dy / dist) * push;
            warpEnergy = falloff * pointer.energy;
          }
        }

        // Click shimmer wave excitation
        let waveBoost = 0;
        for (let w = 0; w < shimmerWaves.length; w += 1) {
          const sw = shimmerWaves[w];
          const d = Math.hypot(homeX - sw.x, homeY - sw.y);
          const delta = Math.abs(d - sw.radius);
          if (delta < 44) {
            waveBoost = Math.max(waveBoost, (1 - delta / 44) * sw.alpha);
          }
        }

        if (!isReducedMotion) {
          const stiffness = 68;
          const damping = 11.5;
          const ax = (targetDispX - p.dispX) * stiffness - p.velX * damping;
          const ay = (targetDispY - p.dispY) * stiffness - p.velY * damping;
          p.velX += ax * dt;
          p.velY += ay * dt;
          p.dispX += p.velX * dt;
          p.dispY += p.velY * dt;
        } else {
          p.dispX = targetDispX;
          p.dispY = targetDispY;
          p.velX = 0;
          p.velY = 0;
        }

        const px = homeX + p.dispX;
        const py = homeY + p.dispY;

        const harmonic =
          0.5 + 0.5 * Math.sin(elapsed * p.twinkleFreq * twinkleSpd + p.twinklePhase);
        const glint = Math.pow(harmonic, 2.3);
        const alpha = Math.min(
          1,
          (0.18 + glint * 0.72) * (0.45 + p.depth * 0.55) + warpEnergy * 0.35 + waveBoost * 0.45,
        );
        if (alpha < 0.03) continue;

        const mix = Math.min(1, p.accentBias * 0.7 + warpEnergy * 0.85 + waveBoost * 0.7);
        const rCol = Math.round(bsR + (acR - bsR) * mix);
        const gCol = Math.round(bsG + (acG - bsG) * mix);
        const bCol = Math.round(bsB + (acB - bsB) * mix);

        const radius = p.size * (0.75 + glint * 0.45 + warpEnergy * 0.4 + waveBoost * 0.45);

        // Soft bloom halo on bright or warped facets
        if (glint > 0.65 || warpEnergy > 0.25 || waveBoost > 0.25) {
          ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${(alpha * 0.16).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, radius * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Core star dot
        ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();

        // Crisp 4-point crystalline micro-facet flare
        if ((p.isFacet && glint > 0.48) || warpEnergy > 0.32 || waveBoost > 0.32) {
          const flareLen = radius * (2.6 + glint * 2.4 + warpEnergy * 2.2 + waveBoost * 2.0);
          const angle = p.facetAngle + elapsed * 0.22 * twinkleSpd + warpEnergy * 0.7;
          const cosA = Math.cos(angle);
          const sinA = Math.sin(angle);
          const perpX = -sinA;
          const perpY = cosA;

          ctx.strokeStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${(alpha * 0.82).toFixed(3)})`;
          ctx.lineWidth = 0.7 + p.depth * 0.35;
          ctx.beginPath();
          ctx.moveTo(px - cosA * flareLen, py - sinA * flareLen);
          ctx.lineTo(px + cosA * flareLen, py + sinA * flareLen);
          ctx.moveTo(px - perpX * flareLen * 0.78, py - perpY * flareLen * 0.78);
          ctx.lineTo(px + perpX * flareLen * 0.78, py + perpY * flareLen * 0.78);
          ctx.stroke();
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
        shimmerWaves.push({
          x: pointer.targetX,
          y: pointer.targetY,
          radius: 8,
          maxRadius: Math.max(180, finiteOr(propsRef.current.warpRadius, 160) * 1.85),
          alpha: 1,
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
