import React, { useEffect, useRef } from 'react';
import { hexToRgbBytes } from '../webgl/shaderUtils';

export interface ConstellationNetProps {
  /** Number of spatial nodes drifting inside the network */
  nodeCount?: number;
  /** Maximum Euclidean link distance in CSS pixels */
  linkDistance?: number;
  /** Ambient node drift speed multiplier */
  driftSpeed?: number;
  /** Base node and quiescent filament color */
  nodeColor?: string;
  /** Energized filament, node core, and pointer tether accent color */
  accentColor?: string;
  /** Deep canvas background fill color */
  backgroundColor?: string;
  /** Enable magnetic pointer tether links and click shockwave */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

interface NetNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  depth: number;
  radius: number;
  phase: number;
  energy: number;
}

interface PulseRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function spawnNode(width: number, height: number): NetNode {
  const depth = 0.35 + Math.random() * 0.65;
  const angle = Math.random() * Math.PI * 2;
  const baseVel = (10 + Math.random() * 18) * (0.55 + depth * 0.65);
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: Math.cos(angle) * baseVel,
    vy: Math.sin(angle) * baseVel,
    depth,
    radius: 1.1 + depth * 1.45,
    phase: Math.random() * Math.PI * 2,
    energy: 0,
  };
}

export const ConstellationNet: React.FC<ConstellationNetProps> = ({
  nodeCount = 72,
  linkDistance = 135,
  driftSpeed = 0.7,
  nodeColor = '#9499A6',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTriggerRef = useRef<(() => void) | null>(null);

  const propsRef = useRef({
    nodeCount,
    linkDistance,
    driftSpeed,
    nodeColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    nodeCount,
    linkDistance,
    driftSpeed,
    nodeColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    renderTriggerRef.current?.();
  }, [
    nodeCount,
    linkDistance,
    driftSpeed,
    nodeColor,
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

    const safeNodeCount = () =>
      Math.max(12, Math.min(180, Math.round(finiteOr(propsRef.current.nodeCount, 72))));

    const nodes: NetNode[] = [];
    const initialCount = safeNodeCount();
    for (let i = 0; i < initialCount; i += 1) {
      nodes.push(spawnNode(width, height));
    }

    const pulses: PulseRing[] = [];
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
        for (let i = 0; i < nodes.length; i += 1) {
          nodes[i].x *= sx;
          nodes[i].y *= sy;
        }
        pointer.x *= sx;
        pointer.y *= sy;
        pointer.targetX *= sx;
        pointer.targetY *= sy;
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
      const targetCount = safeNodeCount();
      while (nodes.length < targetCount) {
        nodes.push(spawnNode(width, height));
      }
      if (nodes.length > targetCount) {
        nodes.length = targetCount;
      }

      const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
      const [ndR, ndG, ndB] = hexToRgbBytes(cur.nodeColor, [148, 153, 166]);
      const [acR, acG, acB] = hexToRgbBytes(cur.accentColor, [59, 130, 246]);

      const linkDist = Math.max(30, Math.min(320, finiteOr(cur.linkDistance, 135)));
      const speed = Math.max(0, Math.min(4, finiteOr(cur.driftSpeed, 0.7)));
      const activeInteractive = Boolean(cur.interactive);

      if (!isReducedMotion) {
        elapsed += dt;
        const energyTarget = activeInteractive && pointer.inside ? 1 : 0;
        const smooth = 1 - Math.exp(-9 * Math.max(dt, 0.001));
        pointer.energy += (energyTarget - pointer.energy) * smooth;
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

      // Substrate fill
      ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
      ctx.fillRect(0, 0, width, height);

      // Subtle deep-space atmospheric radial halo
      const glowX = pointer.energy > 0.02 ? pointer.x : width * 0.5;
      const glowY = pointer.energy > 0.02 ? pointer.y : height * 0.5;
      const glowR = Math.max(width, height) * (0.45 + pointer.energy * 0.12);
      const ambientGrad = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowR);
      ambientGrad.addColorStop(
        0,
        `rgba(${acR}, ${acG}, ${acB}, ${(0.045 + pointer.energy * 0.075).toFixed(3)})`,
      );
      ambientGrad.addColorStop(0.55, `rgba(${acR}, ${acG}, ${acB}, 0.015)`);
      ambientGrad.addColorStop(1, `rgba(${acR}, ${acG}, ${acB}, 0)`);
      ctx.fillStyle = ambientGrad;
      ctx.fillRect(0, 0, width, height);

      const tetherDist = linkDist * 1.42;
      const tetherDistSq = tetherDist * tetherDist;
      const pad = 22;

      // Update node positions and magnetic pointer attraction
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        let targetNodeEnergy = 0;

        if (activeInteractive && pointer.energy > 0.01) {
          const dx = pointer.x - n.x;
          const dy = pointer.y - n.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < tetherDistSq) {
            const dist = Math.sqrt(Math.max(1, distSq));
            const proximity = 1 - dist / tetherDist;
            targetNodeEnergy = proximity * pointer.energy;

            if (!isReducedMotion) {
              // Maintain an elegant magnetic orbital band rather than collapsing onto cursor
              const idealRing = 42;
              const radialForce = dist > idealRing ? proximity * 26 : -(1 - dist / idealRing) * 44;
              const invD = 1 / dist;
              n.x += dx * invD * radialForce * dt * pointer.energy;
              n.y += dy * invD * radialForce * dt * pointer.energy;
            }
          }
        }

        if (!isReducedMotion) {
          const swayX = Math.sin(elapsed * 0.7 * speed + n.phase) * 4.5 * n.depth;
          const swayY = Math.cos(elapsed * 0.55 * speed + n.phase * 1.3) * 4.5 * n.depth;
          n.x += (n.vx * speed + swayX) * dt;
          n.y += (n.vy * speed + swayY) * dt;

          // Damp excess impulse velocity smoothly back toward baseline
          const curSpd = Math.hypot(n.vx, n.vy);
          const maxBaseSpd = 32;
          if (curSpd > maxBaseSpd) {
            const damp = Math.exp(-3.2 * dt);
            const targetSpd = maxBaseSpd + (curSpd - maxBaseSpd) * damp;
            const scale = targetSpd / curSpd;
            n.vx *= scale;
            n.vy *= scale;
          }

          if (n.x < -pad) n.x = width + pad;
          else if (n.x > width + pad) n.x = -pad;
          if (n.y < -pad) n.y = height + pad;
          else if (n.y > height + pad) n.y = -pad;

          n.energy += (targetNodeEnergy - n.energy) * (1 - Math.exp(-10 * Math.max(dt, 0.001)));
        } else {
          n.energy = targetNodeEnergy;
        }
      }

      // Draw inter-node filaments
      const maxDistSq = linkDist * linkDist;
      ctx.lineCap = 'round';
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distSq = dx * dx + dy * dy;
          if (distSq >= maxDistSq) continue;

          const dist = Math.sqrt(distSq);
          const t = 1 - dist / linkDist;
          const depthFactor = (a.depth + b.depth) * 0.5;
          const edgeEnergy = Math.max(a.energy, b.energy);
          const mix = Math.min(1, edgeEnergy * 0.85 + Math.pow(t, 2.2) * 0.35);

          const r = Math.round(ndR + (acR - ndR) * mix);
          const g = Math.round(ndG + (acG - ndG) * mix);
          const bCol = Math.round(ndB + (acB - ndB) * mix);
          const alpha = Math.min(0.82, t * t * (0.42 * depthFactor + edgeEnergy * 0.45));
          if (alpha < 0.015) continue;

          ctx.strokeStyle = `rgba(${r}, ${g}, ${bCol}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 0.55 + t * 0.7 + edgeEnergy * 0.55;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      // Draw magnetic pointer tether links and subtle pointer reticle
      if (activeInteractive && pointer.energy > 0.01) {
        for (let i = 0; i < nodes.length; i += 1) {
          const n = nodes[i];
          if (n.energy <= 0.02) continue;
          const grad = ctx.createLinearGradient(pointer.x, pointer.y, n.x, n.y);
          grad.addColorStop(0, `rgba(${acR}, ${acG}, ${acB}, ${(n.energy * 0.72).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${acR}, ${acG}, ${acB}, ${(n.energy * 0.16).toFixed(3)})`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 0.65 + n.energy * 0.85;
          ctx.beginPath();
          ctx.moveTo(pointer.x, pointer.y);
          ctx.lineTo(n.x, n.y);
          ctx.stroke();
        }

        // Precision pointer tether focal node
        ctx.strokeStyle = `rgba(${acR}, ${acG}, ${acB}, ${(pointer.energy * 0.42).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 7 + (1 - pointer.energy) * 5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = `rgba(236, 238, 242, ${(pointer.energy * 0.85).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw spatial nodes (halos + crisp cores)
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        const mix = Math.min(1, n.energy * 0.9 + Math.max(0, n.depth - 0.75) * 0.75);
        const r = Math.round(ndR + (acR - ndR) * mix);
        const g = Math.round(ndG + (acG - ndG) * mix);
        const bCol = Math.round(ndB + (acB - ndB) * mix);
        const coreAlpha = Math.min(1, 0.38 + n.depth * 0.48 + n.energy * 0.35);

        if (n.energy > 0.15 || n.depth > 0.78) {
          const haloAlpha = 0.08 * n.depth + n.energy * 0.24;
          const haloRadius = n.radius * (2.6 + n.energy * 1.4);
          ctx.fillStyle = `rgba(${acR}, ${acG}, ${acB}, ${haloAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, haloRadius, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = `rgba(${r}, ${g}, ${bCol}, ${coreAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius * (1 + n.energy * 0.35), 0, Math.PI * 2);
        ctx.fill();

        if (n.energy > 0.35 || n.depth > 0.88) {
          ctx.fillStyle = `rgba(236, 238, 242, ${(0.45 + n.energy * 0.5).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, Math.max(0.75, n.radius * 0.45), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Click radial pulse rings
      for (let i = pulses.length - 1; i >= 0; i -= 1) {
        const p = pulses[i];
        if (!isReducedMotion) {
          p.radius += dt * 360;
          p.alpha = Math.max(0, 1 - p.radius / p.maxRadius);
        }
        if (p.alpha <= 0.01) {
          pulses.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(${acR}, ${acG}, ${acB}, ${(p.alpha * 0.45).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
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
        const maxR = Math.max(120, finiteOr(propsRef.current.linkDistance, 135) * 1.65);
        pulses.push({ x: pointer.targetX, y: pointer.targetY, radius: 4, maxRadius: maxR, alpha: 1 });
        for (let i = 0; i < nodes.length; i += 1) {
          const n = nodes[i];
          const dx = n.x - pointer.targetX;
          const dy = n.y - pointer.targetY;
          const d = Math.hypot(dx, dy);
          if (d > 1 && d < maxR) {
            const kick = (1 - d / maxR) * 110;
            n.vx += (dx / d) * kick;
            n.vy += (dy / d) * kick;
          }
        }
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
