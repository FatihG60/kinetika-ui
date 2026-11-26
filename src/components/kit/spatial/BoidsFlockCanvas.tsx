import React, { useEffect, useRef, useState } from 'react';
import { Magnet, Pause, Play, RotateCcw, Wind } from 'lucide-react';

export type BoidPointerMode = 'attract' | 'repel';

export interface BoidsFlockCanvasProps {
  /** Number of directional chevron agents active in the simulation */
  boidCount?: number;
  /** Weight pulling boids toward the center of mass of nearby neighbors */
  cohesion?: number;
  /** Weight matching boid headings to local neighbor average velocity */
  alignment?: number;
  /** Trail decay factor from 0.1 (long persistent trails) to 0.9 (short tails) */
  trailDecay?: number;
  /** Interactive pointer field behavior when hovering inside the canvas */
  pointerMode?: BoidPointerMode;
  /** Primary accent color for directional chevrons, field reticle, and highlights */
  accentColor?: string;
  /** Incrementing key to reseed and restart the flock formation */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface Boid {
  x: number;
  y: number;
  vx: number;
  vy: number;
  trail: Array<{ x: number; y: number }>;
  energy: number;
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

function createRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createFlock(count: number, width: number, height: number, seed: number): Boid[] {
  const rand = createRng(seed);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const ringR = Math.min(width, height) * 0.28;
  const list: Boid[] = [];

  for (let i = 0; i < count; i += 1) {
    const baseAngle = (i / Math.max(1, count)) * Math.PI * 2 + rand() * 0.35;
    const rad = ringR * (0.35 + rand() * 0.85);
    const x = clamp(cx + Math.cos(baseAngle) * rad, 24, Math.max(25, width - 24));
    const y = clamp(cy + Math.sin(baseAngle) * rad, 24, Math.max(25, height - 24));
    const tangent = baseAngle + Math.PI * 0.5 + (rand() - 0.5) * 0.45;
    const speed = 75 + rand() * 45;
    const vx = Math.cos(tangent) * speed;
    const vy = Math.sin(tangent) * speed;

    const trail: Array<{ x: number; y: number }> = [];
    for (let t = 6; t >= 1; t -= 1) {
      trail.push({
        x: x - vx * 0.016 * t,
        y: y - vy * 0.016 * t,
      });
    }

    list.push({
      x,
      y,
      vx,
      vy,
      trail,
      energy: 0.2 + rand() * 0.3,
    });
  }
  return list;
}

export const BoidsFlockCanvas: React.FC<BoidsFlockCanvasProps> = ({
  boidCount = 56,
  cohesion = 1.0,
  alignment = 1.0,
  trailDecay = 0.3,
  pointerMode = 'attract',
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [activeMode, setActiveMode] = useState<BoidPointerMode>(pointerMode);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [localSeed, setLocalSeed] = useState<number>(1);

  useEffect(() => {
    setActiveMode(pointerMode);
  }, [pointerMode]);

  const safeCount = Math.round(clamp(finiteOr(boidCount, 56), 12, 160));
  const safeCohesion = clamp(finiteOr(cohesion, 1.0), 0.1, 3.0);
  const safeAlignment = clamp(finiteOr(alignment, 1.0), 0.1, 3.0);
  const safeDecay = clamp(finiteOr(trailDecay, 0.3), 0.05, 0.95);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const telemetryRef = useRef<HTMLSpanElement | null>(null);
  const renderNowRef = useRef<(() => void) | null>(null);
  const reseedRef = useRef<((seed: number) => void) | null>(null);

  const configRef = useRef({
    boidCount: safeCount,
    cohesion: safeCohesion,
    alignment: safeAlignment,
    trailDecay: safeDecay,
    pointerMode: activeMode,
    isPaused,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  });

  configRef.current = {
    boidCount: safeCount,
    cohesion: safeCohesion,
    alignment: safeAlignment,
    trailDecay: safeDecay,
    pointerMode: activeMode,
    isPaused,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  };

  useEffect(() => {
    reseedRef.current?.(101 + replayKey * 37 + localSeed * 19);
  }, [replayKey, localSeed]);

  useEffect(() => {
    renderNowRef.current?.();
  }, [safeCount, safeCohesion, safeAlignment, safeDecay, activeMode, isPaused, accentColor]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 600);
    let height = Math.max(1, container.clientHeight || 320);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let boids: Boid[] = createFlock(configRef.current.boidCount, width, height, 101);
    let pulseRing = { active: false, x: width * 0.5, y: height * 0.5, radius: 0, alpha: 0 };

    const pointer = {
      active: false,
      x: width * 0.5,
      y: height * 0.5,
      smoothX: width * 0.5,
      smoothY: height * 0.5,
      strength: 0,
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
        const sx = width / prevW;
        const sy = height / prevH;
        for (let i = 0; i < boids.length; i += 1) {
          boids[i].x *= sx;
          boids[i].y *= sy;
          for (let j = 0; j < boids[i].trail.length; j += 1) {
            boids[i].trail[j].x *= sx;
            boids[i].trail[j].y *= sy;
          }
        }
        pointer.x *= sx;
        pointer.y *= sy;
        pointer.smoothX *= sx;
        pointer.smoothY *= sy;
      }

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    const stepPhysics = (dt: number) => {
      const cfg = configRef.current;
      const count = cfg.boidCount;

      if (boids.length < count) {
        const extra = createFlock(count - boids.length, width, height, 307 + boids.length);
        boids.push(...extra);
      } else if (boids.length > count) {
        boids.length = count;
      }

      const separationRadius = 26;
      const alignRadius = 64;
      const cohesionRadius = 76;
      const maxSpeed = 148;
      const minSpeed = 52;
      const maxForce = 240;

      const pointerRadius = Math.min(width, height) * 0.44;
      const pointerStrengthTarget = pointer.active ? 1 : 0;
      const smooth = 1 - Math.exp(-10 * Math.max(dt, 0.001));
      pointer.strength += (pointerStrengthTarget - pointer.strength) * smooth;
      if (pointer.active) {
        pointer.smoothX += (pointer.x - pointer.smoothX) * smooth;
        pointer.smoothY += (pointer.y - pointer.smoothY) * smooth;
      }

      const margin = 34;
      const maxTrailLen = Math.max(3, Math.round(16 * (1 - cfg.trailDecay * 0.8)));

      for (let i = 0; i < boids.length; i += 1) {
        const b = boids[i];
        let sepX = 0;
        let sepY = 0;
        let sepCount = 0;

        let aliX = 0;
        let aliY = 0;
        let aliCount = 0;

        let cohX = 0;
        let cohY = 0;
        let cohCount = 0;

        for (let j = 0; j < boids.length; j += 1) {
          if (i === j) continue;
          const other = boids[j];
          const dx = other.x - b.x;
          const dy = other.y - b.y;
          const d2 = dx * dx + dy * dy;

          if (d2 > 0.01 && d2 < separationRadius * separationRadius) {
            const dist = Math.sqrt(d2);
            const push = (separationRadius - dist) / separationRadius;
            sepX -= (dx / dist) * push;
            sepY -= (dy / dist) * push;
            sepCount += 1;
          }

          if (d2 < alignRadius * alignRadius) {
            aliX += other.vx;
            aliY += other.vy;
            aliCount += 1;
          }

          if (d2 < cohesionRadius * cohesionRadius) {
            cohX += other.x;
            cohY += other.y;
            cohCount += 1;
          }
        }

        let ax = 0;
        let ay = 0;

        if (sepCount > 0) {
          ax += (sepX / sepCount) * 265;
          ay += (sepY / sepCount) * 265;
        }

        if (aliCount > 0) {
          const avgVx = aliX / aliCount;
          const avgVy = aliY / aliCount;
          ax += (avgVx - b.vx) * 1.9 * cfg.alignment;
          ay += (avgVy - b.vy) * 1.9 * cfg.alignment;
        }

        if (cohCount > 0) {
          const centerX = cohX / cohCount;
          const centerY = cohY / cohCount;
          ax += (centerX - b.x) * 2.1 * cfg.cohesion;
          ay += (centerY - b.y) * 2.1 * cfg.cohesion;
        }

        // Soft containment inside canvas bounds
        if (b.x < margin) ax += ((margin - b.x) / margin) * 280;
        else if (b.x > width - margin) ax -= ((b.x - (width - margin)) / margin) * 280;
        if (b.y < margin) ay += ((margin - b.y) / margin) * 280;
        else if (b.y > height - margin) ay -= ((b.y - (height - margin)) / margin) * 280;

        // Pointer attract / repel force
        let targetEnergy = clamp(aliCount / 8, 0.15, 0.75);
        if (pointer.strength > 0.02) {
          const pdx = pointer.smoothX - b.x;
          const pdy = pointer.smoothY - b.y;
          const pDist = Math.hypot(pdx, pdy);
          if (pDist > 1 && pDist < pointerRadius) {
            const falloff = 1 - pDist / pointerRadius;
            const nx = pdx / pDist;
            const ny = pdy / pDist;
            if (cfg.pointerMode === 'attract') {
              // Orbital swirl + attraction prevents boids collapsing onto one point
              const radial = pDist > 38 ? 270 * falloff : -180 * (1 - pDist / 38);
              const swirl = 120 * falloff;
              ax += (nx * radial - ny * swirl) * pointer.strength;
              ay += (ny * radial + nx * swirl) * pointer.strength;
            } else {
              const blast = 420 * falloff * falloff + 120 * falloff;
              ax -= nx * blast * pointer.strength;
              ay -= ny * blast * pointer.strength;
            }
            targetEnergy = Math.max(targetEnergy, 0.45 + 0.55 * falloff);
          }
        }

        // Clamp steering acceleration
        const aMag = Math.hypot(ax, ay);
        if (aMag > maxForce) {
          ax = (ax / aMag) * maxForce;
          ay = (ay / aMag) * maxForce;
        }

        b.vx += ax * dt;
        b.vy += ay * dt;

        const speed = Math.hypot(b.vx, b.vy);
        if (speed > maxSpeed) {
          b.vx = (b.vx / speed) * maxSpeed;
          b.vy = (b.vy / speed) * maxSpeed;
        } else if (speed < minSpeed && speed > 0.001) {
          b.vx = (b.vx / speed) * minSpeed;
          b.vy = (b.vy / speed) * minSpeed;
        } else if (speed <= 0.001) {
          b.vx = minSpeed;
          b.vy = 0;
        }

        b.trail.push({ x: b.x, y: b.y });
        while (b.trail.length > maxTrailLen) {
          b.trail.shift();
        }

        b.x = clamp(b.x + b.vx * dt, 4, Math.max(5, width - 4));
        b.y = clamp(b.y + b.vy * dt, 4, Math.max(5, height - 4));
        b.energy += (targetEnergy - b.energy) * (1 - Math.exp(-8 * dt));
      }

      if (pulseRing.active) {
        pulseRing.radius += dt * 340;
        pulseRing.alpha *= Math.exp(-4.2 * dt);
        if (pulseRing.alpha < 0.02) {
          pulseRing.active = false;
        }
      }
    };

    const drawFrame = () => {
      const cfg = configRef.current;
      const { r, g, b: bl } = cfg.accentRgb;

      // Deep operate-mode backdrop
      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);

      // Subtle calibration dot grid
      ctx.fillStyle = '#161A25';
      const step = 28;
      for (let gx = step; gx < width; gx += step) {
        for (let gy = step; gy < height; gy += step) {
          ctx.fillRect(gx - 0.5, gy - 0.5, 1, 1);
        }
      }

      // Pointer force field halo
      if (pointer.strength > 0.02) {
        const fieldR = Math.min(width, height) * 0.36;
        const grad = ctx.createRadialGradient(
          pointer.smoothX,
          pointer.smoothY,
          4,
          pointer.smoothX,
          pointer.smoothY,
          fieldR,
        );
        const modeR = cfg.pointerMode === 'attract' ? r : 239;
        const modeG = cfg.pointerMode === 'attract' ? g : 68;
        const modeB = cfg.pointerMode === 'attract' ? bl : 68;
        grad.addColorStop(0, `rgba(${modeR}, ${modeG}, ${modeB}, ${(0.16 * pointer.strength).toFixed(3)})`);
        grad.addColorStop(0.5, `rgba(${modeR}, ${modeG}, ${modeB}, ${(0.045 * pointer.strength).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${modeR}, ${modeG}, ${modeB}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pointer.smoothX, pointer.smoothY, fieldR, 0, Math.PI * 2);
        ctx.fill();

        // Precision reticle
        ctx.strokeStyle = `rgba(${modeR}, ${modeG}, ${modeB}, ${(0.55 * pointer.strength).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(pointer.smoothX, pointer.smoothY, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = `rgba(236, 238, 242, ${(0.8 * pointer.strength).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pointer.smoothX, pointer.smoothY, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (pulseRing.active) {
        ctx.strokeStyle = `rgba(${r}, ${g}, ${bl}, ${pulseRing.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pulseRing.x, pulseRing.y, pulseRing.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw motion trails + directional chevrons
      let totalSpeed = 0;
      const visibleTrailMax = Math.max(2, Math.round(16 * (1 - cfg.trailDecay * 0.85)));

      for (let i = 0; i < boids.length; i += 1) {
        const boid = boids[i];
        const speed = Math.hypot(boid.vx, boid.vy);
        totalSpeed += speed;

        const trail = boid.trail;
        const startIdx = Math.max(0, trail.length - visibleTrailMax);
        const span = Math.max(1, trail.length - startIdx);

        ctx.lineCap = 'round';
        for (let t = startIdx; t < trail.length; t += 1) {
          const p0 = trail[t];
          const p1 = t + 1 < trail.length ? trail[t + 1] : boid;
          const norm = (t - startIdx + 1) / span;
          const decayPow = Math.pow(norm, 1.3 + cfg.trailDecay * 1.8);
          const alpha = decayPow * (0.34 + boid.energy * 0.38);
          if (alpha < 0.02) continue;

          ctx.strokeStyle = `rgba(${r}, ${g}, ${bl}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 0.8 + norm * 1.1;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }

        // Directional chevron oriented along velocity vector
        const angle = Math.atan2(boid.vy, boid.vx);
        const speedRatio = clamp((speed - 50) / 100, 0, 1);
        const mix = clamp(boid.energy * 0.72 + speedRatio * 0.28, 0, 1);

        const fillR = Math.round(148 + (236 - 148) * mix);
        const fillG = Math.round(153 + (238 - 153) * mix);
        const fillB = Math.round(166 + (242 - 166) * mix);

        const strokeR = Math.round(99 + (r - 99) * mix);
        const strokeG = Math.round(104 + (g - 104) * mix);
        const strokeB = Math.round(117 + (bl - 117) * mix);

        ctx.save();
        ctx.translate(boid.x, boid.y);
        ctx.rotate(angle);

        ctx.beginPath();
        ctx.moveTo(7.2, 0);
        ctx.lineTo(-5.2, -4.1);
        ctx.lineTo(-2.6, 0);
        ctx.lineTo(-5.2, 4.1);
        ctx.closePath();

        ctx.fillStyle = `rgb(${fillR}, ${fillG}, ${fillB})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(${strokeR}, ${strokeG}, ${strokeB}, 0.9)`;
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();
      }

      if (telemetryRef.current) {
        const avgVel = boids.length > 0 ? Math.round(totalSpeed / boids.length) : 0;
        telemetryRef.current.textContent = `${boids.length} boids · ${avgVel} px/s`;
      }
    };

    reseedRef.current = (seed: number) => {
      boids = createFlock(configRef.current.boidCount, width, height, seed);
      if (isReducedMotion) {
        for (let k = 0; k < 10; k += 1) {
          stepPhysics(0.016);
        }
      }
      drawFrame();
    };

    renderNowRef.current = () => {
      const target = configRef.current.boidCount;
      if (boids.length < target) {
        boids.push(...createFlock(target - boids.length, width, height, 411 + boids.length));
      } else if (boids.length > target) {
        boids.length = target;
      }
      drawFrame();
    };

    // Warm up a few frames in reduced motion so initial composition looks dynamic
    if (isReducedMotion) {
      for (let k = 0; k < 12; k += 1) {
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

    const updatePointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.active = true;
      pointer.x = clamp(e.clientX - rect.left, 0, width);
      pointer.y = clamp(e.clientY - rect.top, 0, height);
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      updatePointer(e);
      pulseRing = {
        active: true,
        x: pointer.x,
        y: pointer.y,
        radius: 6,
        alpha: 0.75,
      };
      // Apply subtle radial impulse at click site
      const pushDir = configRef.current.pointerMode === 'attract' ? -1 : 1;
      for (let i = 0; i < boids.length; i += 1) {
        const b = boids[i];
        const dx = b.x - pointer.x;
        const dy = b.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < 140) {
          const strength = (1 - dist / 140) * 95 * pushDir;
          b.vx += (dx / dist) * strength;
          b.vy += (dy / dist) * strength;
        }
      }
      if (isReducedMotion) drawFrame();
    };

    canvas.addEventListener('pointermove', updatePointer);
    canvas.addEventListener('pointerenter', updatePointer);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('pointerdown', onPointerDown);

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
      canvas.removeEventListener('pointermove', updatePointer);
      canvas.removeEventListener('pointerenter', updatePointer);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Wind className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Boids Flock // {activeMode}
          </span>
        </div>
        <span
          ref={telemetryRef}
          className="font-mono text-[11px] tabular-nums text-[#9499A6]"
        >
          {safeCount} boids · 96 px/s
        </span>
      </div>

      <div
        ref={containerRef}
        className="relative h-[280px] sm:h-[320px] w-full select-none overflow-hidden bg-[#0A0B0E]"
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full cursor-crosshair"
          aria-label="Craig Reynolds boids flocking simulation"
        />
        <div className="pointer-events-none absolute right-3 bottom-2.5 font-mono text-[10px] text-[#636875]">
          Hover to steer · Click to pulse flock
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['attract', 'repel'] as const).map((mode) => {
            const active = activeMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setActiveMode(mode)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] capitalize transition-colors cursor-pointer ${
                  active
                    ? 'text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:border-[#363C50] hover:text-[#ECEEF2]'
                }`}
                style={
                  active
                    ? {
                        borderColor: mode === 'attract' ? accentColor : '#EF4444',
                        backgroundColor: mode === 'attract' ? `${accentColor}22` : 'rgba(239, 68, 68, 0.14)',
                      }
                    : undefined
                }
              >
                <Magnet className="h-3 w-3" strokeWidth={1.6} />
                <span>{mode}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
          >
            {isPaused ? (
              <>
                <Play className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.75} />
                <span>Resume</span>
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
            onClick={() => setLocalSeed((s) => s + 1)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            <span>Reseed</span>
          </button>
        </div>
      </div>
    </div>
  );
};
