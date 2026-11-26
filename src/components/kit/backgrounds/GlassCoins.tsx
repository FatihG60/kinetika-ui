import React, { useEffect, useRef } from 'react';
import { hexToRgbBytes } from '../webgl/shaderUtils';

export interface GlassCoinsProps {
  /** Number of floating 3D translucent frosted glass discs */
  coinCount?: number;
  /** Nominal diameter of each glass coin in CSS pixels */
  coinSize?: number;
  /** Ambient drift and 3D tumble velocity multiplier */
  driftSpeed?: number;
  /** Metallic specular rim glint color */
  rimColor?: string;
  /** Optical caustic refraction and Fresnel accent color */
  accentColor?: string;
  /** Opaque dark stage substrate color */
  backgroundColor?: string;
  /** Enable soft pointer repulsion and specular glint tracking */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

interface GlassCoinParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  tiltX: number;
  tiltY: number;
  spin: number;
  tiltVelX: number;
  tiltVelY: number;
  spinVel: number;
  seed: number;
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function createCoin(width: number, height: number, index: number, total: number): GlassCoinParticle {
  const cols = Math.max(1, Math.ceil(Math.sqrt((total * width) / Math.max(1, height))));
  const rows = Math.max(1, Math.ceil(total / cols));
  const cellX = ((index % cols) + 0.5) / cols;
  const cellY = (Math.floor(index / cols) + 0.5) / rows;
  const jitterX = (Math.random() - 0.5) * (width / cols) * 0.72;
  const jitterY = (Math.random() - 0.5) * (height / rows) * 0.72;

  const angle = Math.random() * Math.PI * 2;
  const baseSpeed = 12 + Math.random() * 18;

  return {
    x: Math.max(0, Math.min(width, cellX * width + jitterX)),
    y: Math.max(0, Math.min(height, cellY * height + jitterY)),
    vx: Math.cos(angle) * baseSpeed,
    vy: Math.sin(angle) * baseSpeed,
    z: 0.68 + Math.random() * 0.54,
    tiltX: (Math.random() - 0.5) * 1.4,
    tiltY: (Math.random() - 0.5) * 1.4,
    spin: Math.random() * Math.PI * 2,
    tiltVelX: (Math.random() - 0.5) * 0.95,
    tiltVelY: (Math.random() - 0.5) * 0.95,
    spinVel: (Math.random() - 0.5) * 0.65,
    seed: Math.random(),
  };
}

export const GlassCoins: React.FC<GlassCoinsProps> = ({
  coinCount = 14,
  coinSize = 48,
  driftSpeed = 0.7,
  rimColor = '#ECEEF2',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTriggerRef = useRef<(() => void) | null>(null);

  const propsRef = useRef({
    coinCount,
    coinSize,
    driftSpeed,
    rimColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    coinCount,
    coinSize,
    driftSpeed,
    rimColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    renderTriggerRef.current?.();
  }, [
    coinCount,
    coinSize,
    driftSpeed,
    rimColor,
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

    const safeCount = () =>
      Math.max(2, Math.min(48, Math.round(finiteOr(propsRef.current.coinCount, 14))));

    const coins: GlassCoinParticle[] = [];
    const syncCoinCount = () => {
      const target = safeCount();
      while (coins.length < target) {
        coins.push(createCoin(width, height, coins.length, target));
      }
      if (coins.length > target) {
        coins.length = target;
      }
    };

    const pointer = {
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
      const prevW = width;
      const prevH = height;
      width = Math.max(1, finiteOr(nextW, 640));
      height = Math.max(1, finiteOr(nextH, 360));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (coins.length > 0 && prevW > 0 && prevH > 0) {
        const sx = width / prevW;
        const sy = height / prevH;
        for (const coin of coins) {
          coin.x *= sx;
          coin.y *= sy;
        }
      }
    };

    syncSize();
    syncCoinCount();

    let lastTime = performance.now();

    const drawGlassCoin = (
      coin: GlassCoinParticle,
      baseSize: number,
      rimRgb: [number, number, number],
      accRgb: [number, number, number],
      lightAngle: number,
    ) => {
      const [rR, rG, rB] = rimRgb;
      const [aR, aG, aB] = accRgb;

      const R = baseSize * 0.5 * coin.z;
      const cosX = Math.cos(coin.tiltX);
      const sinX = Math.sin(coin.tiltX);
      const cosY = Math.cos(coin.tiltY);
      const sinY = Math.sin(coin.tiltY);

      const nx = sinY * cosX;
      const ny = -sinX;
      const nz = cosY * cosX;
      const absNz = Math.abs(nz);

      const ry = R * Math.max(0.22, absNz);
      const rot = Math.atan2(ny, nx);
      const edgeThickness = R * 0.28 * (1 - absNz);
      const depthAlpha = 0.52 + 0.48 * Math.min(1, (coin.z - 0.65) / 0.55);

      ctx.save();
      ctx.translate(coin.x, coin.y);
      ctx.rotate(rot);

      // Soft ambient drop shadow beneath the floating disc
      ctx.fillStyle = `rgba(0, 0, 0, ${(0.24 * depthAlpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(3, 6, R * 1.02, ry * 1.02, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3D beveled cylinder edge extrusion when coin tilts edge-on
      if (edgeThickness > 0.6) {
        const backOffsetX = -Math.sign(nx || 1) * edgeThickness;
        const backOffsetY = 0;

        const edgeGrad = ctx.createLinearGradient(0, -ry, 0, ry);
        edgeGrad.addColorStop(0, `rgba(${rR}, ${rG}, ${rB}, ${(0.26 * depthAlpha).toFixed(3)})`);
        edgeGrad.addColorStop(0.5, `rgba(${aR}, ${aG}, ${aB}, ${(0.22 * depthAlpha).toFixed(3)})`);
        edgeGrad.addColorStop(1, `rgba(22, 25, 34, ${(0.65 * depthAlpha).toFixed(3)})`);

        ctx.fillStyle = edgeGrad;
        ctx.beginPath();
        ctx.ellipse(backOffsetX, backOffsetY, R, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(${aR}, ${aG}, ${aB}, ${(0.35 * depthAlpha).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Frosted translucent glass disc face
      const localLight = lightAngle - rot;
      const lx = Math.cos(localLight) * R * 0.75;
      const ly = Math.sin(localLight) * ry * 0.75;

      const faceGrad = ctx.createRadialGradient(-lx * 0.35, -ly * 0.35, R * 0.1, lx * 0.2, ly * 0.2, R * 1.25);
      faceGrad.addColorStop(0, `rgba(${rR}, ${rG}, ${rB}, ${(0.17 * depthAlpha).toFixed(3)})`);
      faceGrad.addColorStop(0.45, `rgba(${aR}, ${aG}, ${aB}, ${(0.13 * depthAlpha).toFixed(3)})`);
      faceGrad.addColorStop(0.85, `rgba(24, 30, 44, ${(0.42 * depthAlpha).toFixed(3)})`);
      faceGrad.addColorStop(1, `rgba(${aR}, ${aG}, ${aB}, ${(0.22 * depthAlpha).toFixed(3)})`);

      ctx.fillStyle = faceGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, R, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Clipped diagonal frosted specular streak across glass surface
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, R * 0.98, ry * 0.98, 0, 0, Math.PI * 2);
      ctx.clip();

      const sheenOffset = Math.sin(coin.spin + coin.seed * 6.28) * R * 0.42;
      ctx.rotate(-0.55);
      const sheenGrad = ctx.createLinearGradient(sheenOffset - R * 0.32, 0, sheenOffset + R * 0.32, 0);
      sheenGrad.addColorStop(0, `rgba(${rR}, ${rG}, ${rB}, 0)`);
      sheenGrad.addColorStop(0.5, `rgba(${rR}, ${rG}, ${rB}, ${(0.18 * depthAlpha).toFixed(3)})`);
      sheenGrad.addColorStop(1, `rgba(${rR}, ${rG}, ${rB}, 0)`);
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(sheenOffset - R * 0.35, -R * 1.3, R * 0.7, R * 2.6);
      ctx.restore();

      // Inner chamfer groove ring
      ctx.strokeStyle = `rgba(${rR}, ${rG}, ${rB}, ${(0.14 * depthAlpha).toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.ellipse(0, 0, R * 0.82, ry * 0.82, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Metallic specular outer rim gradient
      const rimGrad = ctx.createLinearGradient(lx, ly, -lx, -ly);
      rimGrad.addColorStop(0, `rgba(${rR}, ${rG}, ${rB}, ${(0.9 * depthAlpha).toFixed(3)})`);
      rimGrad.addColorStop(0.38, `rgba(${aR}, ${aG}, ${aB}, ${(0.58 * depthAlpha).toFixed(3)})`);
      rimGrad.addColorStop(0.75, `rgba(42, 47, 64, ${(0.75 * depthAlpha).toFixed(3)})`);
      rimGrad.addColorStop(1, `rgba(${aR}, ${aG}, ${aB}, ${(0.38 * depthAlpha).toFixed(3)})`);

      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.ellipse(0, 0, R, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Sharp metallic rim glint flare
      const glintX = Math.cos(localLight) * R;
      const glintY = Math.sin(localLight) * ry;
      const glint = ctx.createRadialGradient(glintX, glintY, 0, glintX, glintY, Math.max(4, R * 0.28));
      glint.addColorStop(0, `rgba(${rR}, ${rG}, ${rB}, ${(0.88 * depthAlpha).toFixed(3)})`);
      glint.addColorStop(0.45, `rgba(${aR}, ${aG}, ${aB}, ${(0.35 * depthAlpha).toFixed(3)})`);
      glint.addColorStop(1, `rgba(${aR}, ${aG}, ${aB}, 0)`);
      ctx.fillStyle = glint;
      ctx.beginPath();
      ctx.arc(glintX, glintY, Math.max(4, R * 0.28), 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const renderFrame = (dt: number) => {
      syncCoinCount();
      const cur = propsRef.current;

      const bgRgb = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
      const rimRgb = hexToRgbBytes(cur.rimColor, [236, 238, 242]);
      const accRgb = hexToRgbBytes(cur.accentColor, [59, 130, 246]);

      const safeSize = Math.max(18, Math.min(120, finiteOr(cur.coinSize, 48)));
      const speedMult = Math.max(0.05, Math.min(3.5, finiteOr(cur.driftSpeed, 0.7)));

      if (!isReducedMotion) {
        const targetEnergy = cur.interactive && pointer.inside ? 1 : 0;
        pointer.energy += (targetEnergy - pointer.energy) * (1 - Math.exp(-8 * Math.max(dt, 0.001)));

        const repelRadius = Math.max(125, safeSize * 2.8);
        const pad = safeSize * 0.85;

        for (let i = 0; i < coins.length; i += 1) {
          const coin = coins[i];

          // Gentle pointer repulsion and spin impulse
          if (cur.interactive && pointer.energy > 0.02) {
            const dx = coin.x - pointer.x;
            const dy = coin.y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < repelRadius && dist > 0.5) {
              const force = (1 - dist / repelRadius) * pointer.energy;
              const accel = force * 340 * coin.z;
              coin.vx += (dx / dist) * accel * dt;
              coin.vy += (dy / dist) * accel * dt;
              coin.tiltVelX += (dy / dist) * force * 2.1 * dt;
              coin.tiltVelY += (-dx / dist) * force * 2.1 * dt;
            }
          }

          // Smooth speed damping back toward baseline drift velocity
          const speedLen = Math.hypot(coin.vx, coin.vy);
          const targetSpeed = (16 + coin.seed * 16) * coin.z;
          if (speedLen > targetSpeed) {
            const damp = Math.exp(-2.4 * dt);
            coin.vx *= damp;
            coin.vy *= damp;
          }

          coin.x += coin.vx * speedMult * dt;
          coin.y += coin.vy * speedMult * dt;

          coin.tiltX += coin.tiltVelX * speedMult * dt;
          coin.tiltY += coin.tiltVelY * speedMult * dt;
          coin.spin += coin.spinVel * speedMult * dt;

          // Damp high tumble spin induced by pointer repulsion
          coin.tiltVelX *= Math.exp(-0.35 * dt);
          coin.tiltVelY *= Math.exp(-0.35 * dt);
          if (Math.abs(coin.tiltVelX) < 0.25) {
            coin.tiltVelX += (coin.seed - 0.5) * 0.35 * dt;
          }
          if (Math.abs(coin.tiltVelY) < 0.25) {
            coin.tiltVelY += (0.5 - coin.seed) * 0.35 * dt;
          }

          if (coin.x < -pad) coin.x = width + pad;
          else if (coin.x > width + pad) coin.x = -pad;

          if (coin.y < -pad) coin.y = height + pad;
          else if (coin.y > height + pad) coin.y = -pad;
        }
      }

      // Substrate fill
      ctx.fillStyle = `rgb(${bgRgb[0]}, ${bgRgb[1]}, ${bgRgb[2]})`;
      ctx.fillRect(0, 0, width, height);

      // Subtle optical backdrop caustic blooms so frosted translucency reads clearly
      const bloomA = ctx.createRadialGradient(
        width * 0.28,
        height * 0.3,
        0,
        width * 0.28,
        height * 0.3,
        Math.max(width, height) * 0.52,
      );
      bloomA.addColorStop(0, `rgba(${accRgb[0]}, ${accRgb[1]}, ${accRgb[2]}, 0.09)`);
      bloomA.addColorStop(1, `rgba(${accRgb[0]}, ${accRgb[1]}, ${accRgb[2]}, 0)`);
      ctx.fillStyle = bloomA;
      ctx.fillRect(0, 0, width, height);

      const bloomB = ctx.createRadialGradient(
        width * 0.74,
        height * 0.72,
        0,
        width * 0.74,
        height * 0.72,
        Math.max(width, height) * 0.46,
      );
      bloomB.addColorStop(0, `rgba(${rimRgb[0]}, ${rimRgb[1]}, ${rimRgb[2]}, 0.05)`);
      bloomB.addColorStop(1, `rgba(${rimRgb[0]}, ${rimRgb[1]}, ${rimRgb[2]}, 0)`);
      ctx.fillStyle = bloomB;
      ctx.fillRect(0, 0, width, height);

      // Depth-sort back-to-front before painting translucent discs
      const sorted = [...coins].sort((a, b) => a.z - b.z);
      for (const coin of sorted) {
        let lightAngle = -Math.PI * 0.72;
        if (cur.interactive && pointer.energy > 0.02) {
          const pAngle = Math.atan2(pointer.y - coin.y, pointer.x - coin.x);
          const diff = Math.atan2(Math.sin(pAngle - lightAngle), Math.cos(pAngle - lightAngle));
          lightAngle += diff * pointer.energy * 0.65;
        }
        drawGlassCoin(coin, safeSize, rimRgb, accRgb, lightAngle);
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

    const onPointerMove = (e: PointerEvent) => {
      if (!propsRef.current.interactive) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      if (!Number.isFinite(px) || !Number.isFinite(py)) return;
      pointer.x = px;
      pointer.y = py;
      pointer.inside = true;
      if (isReducedMotion) requestDraw();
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
