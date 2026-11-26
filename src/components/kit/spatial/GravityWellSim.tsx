import React, { useEffect, useRef, useState } from 'react';
import { Orbit, Pause, Play, RotateCcw, Trash2 } from 'lucide-react';

export interface GravityWellSimProps {
  /** Gravitational coupling strength multiplier */
  gravityStrength?: number;
  /** Number of retained orbital path points per satellite body */
  trailLength?: number;
  /** Toggle equipotential contour rings around the primary gravity well */
  showContours?: boolean;
  /** Toggle instantaneous velocity vectors and trajectory preview */
  showVectors?: boolean;
  /** Primary accent color for gravity core, rings, and active vectors */
  accentColor?: string;
  /** Incrementing key to reset the orbital system to seeded orbits */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface OrbitBody {
  x: number;
  y: number;
  vx: number;
  vy: number;
  mass: number;
  radius: number;
  tint: string;
  trail: Array<{ x: number; y: number }>;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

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

const BODY_TINTS = ['#ECEEF2', '#60A5FA', '#9499A6', '#22C55E', '#38BDF8'];

function createInitialBodies(width: number, height: number, gravityStrength: number): OrbitBody[] {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const minDim = Math.max(180, Math.min(width, height));
  const mu = 520000 * gravityStrength;

  const seeds = [
    { angle: -0.4, distFrac: 0.21, ecc: 1.02, mass: 12, radius: 3.6, tint: '#ECEEF2' },
    { angle: 1.7, distFrac: 0.31, ecc: 0.92, mass: 18, radius: 4.4, tint: '#60A5FA' },
    { angle: 3.6, distFrac: 0.4, ecc: 1.06, mass: 26, radius: 5.0, tint: '#38BDF8' },
    { angle: 5.1, distFrac: 0.26, ecc: 0.85, mass: 9, radius: 3.1, tint: '#22C55E' },
  ];

  return seeds.map((s) => {
    const r = minDim * s.distFrac;
    const x = cx + Math.cos(s.angle) * r;
    const y = cy + Math.sin(s.angle) * r;
    const vOrb = Math.sqrt(mu / Math.max(24, r)) * s.ecc;
    const vx = -Math.sin(s.angle) * vOrb;
    const vy = Math.cos(s.angle) * vOrb;
    return {
      x,
      y,
      vx,
      vy,
      mass: s.mass,
      radius: s.radius,
      tint: s.tint,
      trail: [{ x, y }],
    };
  });
}

export const GravityWellSim: React.FC<GravityWellSimProps> = ({
  gravityStrength = 1.2,
  trailLength = 60,
  showContours = true,
  showVectors = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [localReset, setLocalReset] = useState<number>(0);

  const safeGravity = clamp(finiteOr(gravityStrength, 1.2), 0.2, 4.0);
  const safeTrailLen = Math.round(clamp(finiteOr(trailLength, 60), 10, 140));

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const telemetryRef = useRef<HTMLSpanElement | null>(null);
  const resetActionRef = useRef<((clearAll: boolean) => void) | null>(null);
  const renderNowRef = useRef<(() => void) | null>(null);

  const configRef = useRef({
    gravityStrength: safeGravity,
    trailLength: safeTrailLen,
    showContours,
    showVectors,
    isPaused,
    accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  });

  configRef.current = {
    gravityStrength: safeGravity,
    trailLength: safeTrailLen,
    showContours,
    showVectors,
    isPaused,
    accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  };

  useEffect(() => {
    resetActionRef.current?.(false);
  }, [replayKey, localReset]);

  useEffect(() => {
    renderNowRef.current?.();
  }, [safeGravity, safeTrailLen, showContours, showVectors, isPaused, accentColor]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 600);
    let height = Math.max(1, container.clientHeight || 320);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let bodies: OrbitBody[] = createInitialBodies(width, height, configRef.current.gravityStrength);
    let spawnCount = 0;

    const dragState = {
      active: false,
      startX: 0,
      startY: 0,
      currX: 0,
      currY: 0,
    };

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReducedMotion = Boolean(motionMq?.matches);

    const syncSize = () => {
      const prevW = width;
      const prevH = height;
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width || container.clientWidth || 600));
      height = Math.max(1, Math.floor(rect.height || container.clientHeight || 320));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (prevW > 1 && prevH > 1 && (prevW !== width || prevH !== height)) {
        const dxCenter = width * 0.5 - prevW * 0.5;
        const dyCenter = height * 0.5 - prevH * 0.5;
        for (let i = 0; i < bodies.length; i += 1) {
          bodies[i].x += dxCenter;
          bodies[i].y += dyCenter;
          for (let j = 0; j < bodies[i].trail.length; j += 1) {
            bodies[i].trail[j].x += dxCenter;
            bodies[i].trail[j].y += dyCenter;
          }
        }
      }

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    const computeAcceleration = (
      px: number,
      py: number,
      selfIndex: number,
      muPrimary: number,
      gCouple: number,
    ): { ax: number; ay: number } => {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const dxC = cx - px;
      const dyC = cy - py;
      const rSqC = dxC * dxC + dyC * dyC + 240;
      const invR3C = 1 / (rSqC * Math.sqrt(rSqC));
      let ax = dxC * muPrimary * invR3C;
      let ay = dyC * muPrimary * invR3C;

      for (let j = 0; j < bodies.length; j += 1) {
        if (j === selfIndex) continue;
        const other = bodies[j];
        const dx = other.x - px;
        const dy = other.y - py;
        const rSq = dx * dx + dy * dy + 160;
        const invR3 = 1 / (rSq * Math.sqrt(rSq));
        const factor = other.mass * gCouple * invR3;
        ax += dx * factor;
        ay += dy * factor;
      }
      return { ax, ay };
    };

    const stepPhysics = (dt: number) => {
      const cfg = configRef.current;
      const muPrimary = 520000 * cfg.gravityStrength;
      const gCouple = 28 * cfg.gravityStrength;
      const subSteps = 3;
      const subDt = dt / subSteps;
      const maxExtent = Math.max(width, height) * 1.8;
      const cx = width * 0.5;
      const cy = height * 0.5;

      for (let step = 0; step < subSteps; step += 1) {
        for (let i = 0; i < bodies.length; i += 1) {
          const b = bodies[i];
          const { ax, ay } = computeAcceleration(b.x, b.y, i, muPrimary, gCouple);
          b.vx += ax * subDt;
          b.vy += ay * subDt;

          // Safety velocity cap against extreme close encounters
          const spd = Math.hypot(b.vx, b.vy);
          if (!Number.isFinite(spd) || spd > 650) {
            const safeSpd = Number.isFinite(spd) && spd > 0 ? 650 / spd : 0;
            b.vx *= safeSpd;
            b.vy *= safeSpd;
          }

          b.x += b.vx * subDt;
          b.y += b.vy * subDt;
        }
      }

      // Update trails and prune absorbed or escaped bodies
      const alive: OrbitBody[] = [];
      for (let i = 0; i < bodies.length; i += 1) {
        const b = bodies[i];
        const distCenter = Math.hypot(b.x - cx, b.y - cy);
        if (!Number.isFinite(distCenter) || distCenter < 11 || distCenter > maxExtent) {
          continue;
        }

        const lastPt = b.trail[b.trail.length - 1];
        if (!lastPt || Math.hypot(b.x - lastPt.x, b.y - lastPt.y) >= 2.2) {
          b.trail.push({ x: b.x, y: b.y });
        }
        while (b.trail.length > cfg.trailLength) {
          b.trail.shift();
        }
        alive.push(b);
      }
      bodies = alive;
    };

    const drawFrame = () => {
      const cfg = configRef.current;
      const { r, g, b: bl } = cfg.accentRgb;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const minDim = Math.max(160, Math.min(width, height));

      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);

      // Equipotential gravity contour rings and coordinate axes
      if (cfg.showContours) {
        ctx.save();
        ctx.strokeStyle = 'rgba(30, 34, 48, 0.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, 12);
        ctx.lineTo(cx, height - 12);
        ctx.moveTo(12, cy);
        ctx.lineTo(width - 12, cy);
        ctx.stroke();

        const ringRadii = [0.11, 0.18, 0.26, 0.35, 0.45];
        for (let i = 0; i < ringRadii.length; i += 1) {
          const rad = minDim * ringRadii[i];
          const alpha = 0.28 - i * 0.04;
          ctx.strokeStyle =
            i % 2 === 0
              ? `rgba(${r}, ${g}, ${bl}, ${alpha.toFixed(3)})`
              : 'rgba(42, 47, 64, 0.55)';
          ctx.setLineDash(i % 2 === 1 ? [3, 5] : []);
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Central gravity well glow & core
      const wellGlowR = minDim * (0.14 + cfg.gravityStrength * 0.03);
      const wellGrad = ctx.createRadialGradient(cx, cy, 3, cx, cy, wellGlowR);
      wellGrad.addColorStop(0, `rgba(${r}, ${g}, ${bl}, 0.55)`);
      wellGrad.addColorStop(0.35, `rgba(${r}, ${g}, ${bl}, 0.16)`);
      wellGrad.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 0)`);
      ctx.fillStyle = wellGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, wellGlowR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0A0B0E';
      ctx.strokeStyle = cfg.accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ECEEF2';
      ctx.beginPath();
      ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Draw orbit trails and orbiting bodies
      for (let i = 0; i < bodies.length; i += 1) {
        const body = bodies[i];
        const bodyRgb = parseHexRgb(body.tint, { r, g, b: bl });

        if (body.trail.length > 1) {
          ctx.lineCap = 'round';
          for (let t = 1; t < body.trail.length; t += 1) {
            const p0 = body.trail[t - 1];
            const p1 = body.trail[t];
            const frac = t / body.trail.length;
            ctx.strokeStyle = `rgba(${bodyRgb.r}, ${bodyRgb.g}, ${bodyRgb.b}, ${(frac * 0.58).toFixed(3)})`;
            ctx.lineWidth = 0.75 + frac * 1.15;
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }
        }

        // Velocity vector arrow
        if (cfg.showVectors) {
          const vecScale = 0.22;
          const vxEnd = body.x + body.vx * vecScale;
          const vyEnd = body.y + body.vy * vecScale;
          const ang = Math.atan2(body.vy, body.vx);
          ctx.strokeStyle = `rgba(${r}, ${g}, ${bl}, 0.72)`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(body.x, body.y);
          ctx.lineTo(vxEnd, vyEnd);
          ctx.stroke();

          ctx.fillStyle = `rgba(${r}, ${g}, ${bl}, 0.85)`;
          ctx.beginPath();
          ctx.moveTo(vxEnd, vyEnd);
          ctx.lineTo(vxEnd - Math.cos(ang - 0.45) * 5, vyEnd - Math.sin(ang - 0.45) * 5);
          ctx.lineTo(vxEnd - Math.cos(ang + 0.45) * 5, vyEnd - Math.sin(ang + 0.45) * 5);
          ctx.closePath();
          ctx.fill();
        }

        // Body sphere
        ctx.fillStyle = body.tint;
        ctx.beginPath();
        ctx.arc(body.x, body.y, body.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#0A0B0E';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Live launch slingshot / vector aim + predicted trajectory preview
      if (dragState.active) {
        const dx = dragState.currX - dragState.startX;
        const dy = dragState.currY - dragState.startY;
        const dragDist = Math.hypot(dx, dy);

        let launchVx = 0;
        let launchVy = 0;
        if (dragDist >= 6) {
          launchVx = clamp(dx * 2.1, -340, 340);
          launchVy = clamp(dy * 2.1, -340, 340);
        } else {
          const rdx = dragState.startX - cx;
          const rdy = dragState.startY - cy;
          const rDist = Math.max(24, Math.hypot(rdx, rdy));
          const vCirc = Math.sqrt((520000 * cfg.gravityStrength) / rDist);
          launchVx = (-rdy / rDist) * vCirc;
          launchVy = (rdx / rDist) * vCirc;
        }

        // Predicted 26-step orbit arc
        let px = dragState.startX;
        let py = dragState.startY;
        let pvx = launchVx;
        let pvy = launchVy;
        const muPrimary = 520000 * cfg.gravityStrength;

        ctx.save();
        ctx.strokeStyle = 'rgba(236, 238, 242, 0.45)';
        ctx.lineWidth = 1.1;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(px, py);
        for (let k = 0; k < 28; k += 1) {
          const dCx = cx - px;
          const dCy = cy - py;
          const rSq = dCx * dCx + dCy * dCy + 240;
          const invR3 = 1 / (rSq * Math.sqrt(rSq));
          pvx += dCx * muPrimary * invR3 * 0.025;
          pvy += dCy * muPrimary * invR3 * 0.025;
          px += pvx * 0.025;
          py += pvy * 0.025;
          ctx.lineTo(px, py);
          if (Math.hypot(px - cx, py - cy) < 12) break;
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Launch vector handle
        if (dragDist >= 6) {
          ctx.strokeStyle = cfg.accentColor;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(dragState.startX, dragState.startY);
          ctx.lineTo(dragState.currX, dragState.currY);
          ctx.stroke();

          ctx.fillStyle = '#ECEEF2';
          ctx.font = '10px "JetBrains Mono", monospace';
          ctx.fillText(
            `v=${Math.round(Math.hypot(launchVx, launchVy))} px/s`,
            dragState.currX + 8,
            dragState.currY - 6,
          );
        }

        ctx.fillStyle = cfg.accentColor;
        ctx.beginPath();
        ctx.arc(dragState.startX, dragState.startY, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (telemetryRef.current) {
        telemetryRef.current.textContent = `${bodies.length} bodies · G=${cfg.gravityStrength.toFixed(1)}x`;
      }
    };

    resetActionRef.current = (clearAll: boolean) => {
      bodies = clearAll
        ? []
        : createInitialBodies(width, height, configRef.current.gravityStrength);
      if (!clearAll && isReducedMotion) {
        for (let k = 0; k < 24; k += 1) {
          stepPhysics(0.016);
        }
      }
      drawFrame();
    };

    renderNowRef.current = () => {
      drawFrame();
    };

    if (isReducedMotion) {
      for (let k = 0; k < 24; k += 1) {
        stepPhysics(0.016);
      }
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

      if (!isReducedMotion && !configRef.current.isPaused) {
        stepPhysics(dt);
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
        drawFrame();
      } else if (rafId === 0) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };
    motionMq?.addEventListener('change', onMotionChange);

    const getCanvasPos = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: clamp(e.clientX - rect.left, 8, Math.max(9, width - 8)),
        y: clamp(e.clientY - rect.top, 8, Math.max(9, height - 8)),
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      const pos = getCanvasPos(e);
      dragState.active = true;
      dragState.startX = pos.x;
      dragState.startY = pos.y;
      dragState.currX = pos.x;
      dragState.currY = pos.y;
      canvas.setPointerCapture?.(e.pointerId);
      if (isReducedMotion) drawFrame();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragState.active) return;
      const pos = getCanvasPos(e);
      dragState.currX = pos.x;
      dragState.currY = pos.y;
      if (isReducedMotion) drawFrame();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!dragState.active) return;
      const pos = getCanvasPos(e);
      dragState.currX = pos.x;
      dragState.currY = pos.y;
      dragState.active = false;

      const cx = width * 0.5;
      const cy = height * 0.5;
      const dx = dragState.currX - dragState.startX;
      const dy = dragState.currY - dragState.startY;
      const dist = Math.hypot(dx, dy);

      let vx = 0;
      let vy = 0;
      if (dist >= 6) {
        vx = clamp(dx * 2.1, -340, 340);
        vy = clamp(dy * 2.1, -340, 340);
      } else {
        const rdx = dragState.startX - cx;
        const rdy = dragState.startY - cy;
        const rDist = Math.max(24, Math.hypot(rdx, rdy));
        const vCirc = Math.sqrt((520000 * configRef.current.gravityStrength) / rDist);
        vx = (-rdy / rDist) * vCirc;
        vy = (rdx / rDist) * vCirc;
      }

      if (Math.hypot(dragState.startX - cx, dragState.startY - cy) >= 14) {
        if (bodies.length >= 28) {
          bodies.shift();
        }
        const tint = BODY_TINTS[spawnCount % BODY_TINTS.length];
        spawnCount += 1;
        bodies.push({
          x: dragState.startX,
          y: dragState.startY,
          vx,
          vy,
          mass: 14,
          radius: 3.8,
          tint,
          trail: [{ x: dragState.startX, y: dragState.startY }],
        });
      }

      if (canvas.hasPointerCapture?.(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
      drawFrame();
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    const ro = new ResizeObserver(() => {
      syncSize();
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
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Orbit className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Gravity Well // N-Body Sandbox
          </span>
        </div>
        <span
          ref={telemetryRef}
          className="font-mono text-[11px] tabular-nums text-[#9499A6]"
        >
          4 bodies · G={safeGravity.toFixed(1)}x
        </span>
      </div>

      <div
        ref={containerRef}
        className="relative h-[280px] sm:h-[320px] w-full select-none overflow-hidden bg-[#0A0B0E]"
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full cursor-crosshair"
          aria-label="N-body orbital gravity simulation"
        />
        <div className="pointer-events-none absolute right-3 bottom-2.5 font-mono text-[10px] text-[#636875]">
          Click for circular orbit · Drag to aim launch vector
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <span className="font-mono text-[10.5px] text-[#636875]">
          {showContours ? 'Contours ON' : 'Contours OFF'} · {showVectors ? 'Vectors ON' : 'Vectors OFF'}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
          >
            {isPaused ? (
              <>
                <Play className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.75} />
                <span>Play</span>
              </>
            ) : (
              <>
                <Pause className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
                <span>Pause</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => resetActionRef.current?.(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <Trash2 className="h-3 w-3" strokeWidth={1.6} />
            <span>Clear</span>
          </button>

          <button
            type="button"
            onClick={() => setLocalReset((n) => n + 1)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
};
