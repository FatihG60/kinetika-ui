import React, { useEffect, useRef } from 'react';

export interface ParticleTextProps {
  /** Text string rasterized offscreen into the spring-driven particle cloud */
  text?: string;
  /** Base radius of each rendered particle dot in CSS pixels */
  particleSize?: number;
  /** Sampling stride in CSS pixels when rasterizing the offscreen glyph mask */
  densityGap?: number;
  /** Radius in CSS pixels around the pointer where particles scatter */
  repelRadius?: number;
  /** Hooke spring stiffness pulling displaced particles back to home targets */
  springStiffness?: number;
  /** Settled particle fill color in hex format */
  baseColor?: string;
  /** Highlight particle color when energized or displaced */
  accentColor?: string;
  /** Opaque canvas fill background color */
  backgroundColor?: string;
  /** Incrementing key to re-scatter particles into a fresh spring assembly */
  replayKey?: number;
  /** Optional outer container className */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

interface Particle {
  x: number;
  y: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  sizeFactor: number;
  seed: number;
}

function parseHexRgb(hex: string, fallback: HexRgb): HexRgb {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = Number.parseInt(clean[0] + clean[0], 16);
    const g = Number.parseInt(clean[1] + clean[1], 16);
    const b = Number.parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return { r, g, b };
  }
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return { r, g, b };
  }
  return fallback;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function pseudoHash(index: number): number {
  const s = Math.sin(index * 12.9898 + 4.1414) * 43758.5453;
  return s - Math.floor(s);
}

function sampleParticlesFromText(
  label: string,
  width: number,
  height: number,
  densityGap: number,
  scatterOnSpawn: boolean,
): Particle[] {
  if (width < 16 || height < 16) return [];

  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const octx = offscreen.getContext('2d', { willReadFrequently: true });
  if (!octx) return [];

  const display = label.trim().length > 0 ? label : 'KINETIKA';
  let fontSize = Math.max(28, Math.min(height * 0.48, 136));
  const fontFamily = '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

  octx.font = `700 ${fontSize}px ${fontFamily}`;
  const metrics = octx.measureText(display);
  const maxAllowedWidth = width * 0.86;
  if (metrics.width > maxAllowedWidth && metrics.width > 0) {
    fontSize = Math.max(18, Math.floor(fontSize * (maxAllowedWidth / metrics.width)));
  }

  octx.clearRect(0, 0, width, height);
  octx.font = `700 ${fontSize}px ${fontFamily}`;
  octx.textAlign = 'center';
  octx.textBaseline = 'middle';
  octx.fillStyle = '#FFFFFF';
  octx.fillText(display, width * 0.5, height * 0.5);

  const imageData = octx.getImageData(0, 0, width, height).data;
  const baseStep = Math.max(2, Math.round(densityGap));
  const candidates: { x: number; y: number }[] = [];

  for (let y = 0; y < height; y += baseStep) {
    for (let x = 0; x < width; x += baseStep) {
      const alpha = imageData[(y * width + x) * 4 + 3] ?? 0;
      if (alpha > 110) {
        candidates.push({ x, y });
      }
    }
  }

  // Keep particle count bounded for smooth 60fps across very large viewports
  const maxParticles = 3400;
  const stride = candidates.length > maxParticles ? Math.ceil(candidates.length / maxParticles) : 1;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const particles: Particle[] = [];

  for (let i = 0; i < candidates.length; i += stride) {
    const target = candidates[i];
    const h1 = pseudoHash(i * 3 + 1);
    const h2 = pseudoHash(i * 3 + 2);
    const h3 = pseudoHash(i * 3 + 3);
    const angle = h1 * Math.PI * 2;
    const radial = scatterOnSpawn ? 28 + h2 * Math.min(width, height) * 0.34 : 0;

    particles.push({
      x: scatterOnSpawn ? cx + Math.cos(angle) * radial : target.x,
      y: scatterOnSpawn ? cy + Math.sin(angle) * radial : target.y,
      tx: target.x,
      ty: target.y,
      vx: scatterOnSpawn ? Math.cos(angle) * (2.5 + h3 * 5) : 0,
      vy: scatterOnSpawn ? Math.sin(angle) * (2.5 + h3 * 5) : 0,
      sizeFactor: 0.78 + h3 * 0.42,
      seed: h1,
    });
  }

  return particles;
}

export const ParticleText: React.FC<ParticleTextProps> = ({
  text = 'KINETIKA',
  particleSize = 2.2,
  densityGap = 4,
  repelRadius = 90,
  springStiffness = 0.08,
  baseColor = '#ECEEF2',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  replayKey = 0,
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

    const baseRgb = parseHexRgb(baseColor, { r: 236, g: 238, b: 242 });
    const accentRgb = parseHexRgb(accentColor, { r: 59, g: 130, b: 246 });

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles: Particle[] = [];
    let hasMeasured = false;
    let reduced = prefersReducedMotion();

    const pointer = {
      x: -9999,
      y: -9999,
      active: false,
      burstEnergy: 0,
    };

    const rebuildCloud = (w: number, h: number, scatter: boolean) => {
      if (w < 16 || h < 16) return;
      width = w;
      height = h;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      particles = sampleParticlesFromText(text, width, height, densityGap, scatter && !reduced);
      hasMeasured = true;
    };

    // Measure via ResizeObserver before rasterizing offscreen text
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.floor(entry.contentRect.width);
        const h = Math.floor(entry.contentRect.height);
        if (w >= 16 && h >= 16) {
          const isInitial = !hasMeasured;
          if (w !== width || h !== height) {
            rebuildCloud(w, h, isInitial || replayKey > 0);
          }
        }
      }
    });
    ro.observe(container);

    const initialRect = container.getBoundingClientRect();
    if (initialRect.width >= 16 && initialRect.height >= 16) {
      rebuildCloud(Math.floor(initialRect.width), Math.floor(initialRect.height), true);
    }

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const lx = clientX - rect.left;
      const ly = clientY - rect.top;
      if (Number.isFinite(lx) && Number.isFinite(ly)) {
        pointer.x = lx;
        pointer.y = ly;
        pointer.active = true;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
      pointer.burstEnergy = 1.0;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointerleave', onPointerLeave);

    const mediaQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onMotionChange = () => {
      reduced = prefersReducedMotion();
      if (reduced) {
        for (let i = 0; i < particles.length; i += 1) {
          particles[i].x = particles[i].tx;
          particles[i].y = particles[i].ty;
          particles[i].vx = 0;
          particles[i].vy = 0;
        }
      }
    };
    mediaQuery?.addEventListener('change', onMotionChange);

    let rafId = 0;
    let lastTime = performance.now();
    const radius = Math.max(20, repelRadius);
    const radiusSq = radius * radius;
    const stiffness = Math.max(0.01, Math.min(0.4, springStiffness));
    const dotBase = Math.max(0.8, particleSize);

    const render = (now: number) => {
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (document.hidden) {
        rafId = 0;
        return;
      }

      if (!hasMeasured || width < 16 || height < 16) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const dt60 = dt * 60;
      const damping = Math.pow(0.84, dt60);
      pointer.burstEnergy = Math.max(0, pointer.burstEnergy - dt * 2.8);

      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural crosshairs in corners
      ctx.strokeStyle = 'rgba(30, 34, 48, 0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(14, 22);
      ctx.lineTo(14, 14);
      ctx.lineTo(22, 14);
      ctx.moveTo(width - 22, height - 14);
      ctx.lineTo(width - 14, height - 14);
      ctx.lineTo(width - 14, height - 22);
      ctx.stroke();

      // Batch settled particles into a single path for sharp 60fps performance
      ctx.fillStyle = `rgb(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b})`;
      ctx.beginPath();

      const activeDots: { x: number; y: number; r: number; mix: number }[] = [];
      const pulseBoost = 1 + pointer.burstEnergy * 1.45;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];

        if (!reduced) {
          // Spring pull back to sampled glyph target
          const ax = (p.tx - p.x) * stiffness * dt60;
          const ay = (p.ty - p.y) * stiffness * dt60;
          p.vx += ax;
          p.vy += ay;

          // Pointer repulsion field with gentle vortex swirl
          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < radiusSq && distSq > 0.001) {
              const dist = Math.sqrt(distSq);
              const force = (1 - dist / radius) * 2.4 * pulseBoost * dt60;
              const nx = dx / dist;
              const ny = dy / dist;
              p.vx += (nx * 1.0 - ny * 0.25) * force * 2.4;
              p.vy += (ny * 1.0 + nx * 0.25) * force * 2.4;
            }
          }

          p.vx *= damping;
          p.vy *= damping;
          p.x += p.vx * dt60;
          p.y += p.vy * dt60;

          if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) {
            p.x = p.tx;
            p.y = p.ty;
            p.vx = 0;
            p.vy = 0;
          }
        }

        const disp = Math.hypot(p.x - p.tx, p.y - p.ty);
        const r = Math.max(0.75, dotBase * 0.5 * p.sizeFactor);

        if (disp < 0.75) {
          ctx.moveTo(p.x + r, p.y);
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        } else {
          const mix = Math.min(1, disp / Math.max(radius * 0.55, 24));
          activeDots.push({
            x: p.x,
            y: p.y,
            r: r * (1 + mix * 0.42),
            mix,
          });
        }
      }

      ctx.fill();

      // Render energized / displaced particles tinted toward accentColor
      for (let i = 0; i < activeDots.length; i += 1) {
        const d = activeDots[i];
        const cr = Math.round(baseRgb.r + (accentRgb.r - baseRgb.r) * d.mix);
        const cg = Math.round(baseRgb.g + (accentRgb.g - baseRgb.g) * d.mix);
        const cb = Math.round(baseRgb.b + (accentRgb.b - baseRgb.b) * d.mix);
        ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Faint pointer field ring when hovering
      if (pointer.active && !reduced) {
        ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${(0.18 + pointer.burstEnergy * 0.32).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, radius * (0.88 + pointer.burstEnergy * 0.14), 0, Math.PI * 2);
        ctx.stroke();
      }

      rafId = requestAnimationFrame(render);
    };

    const startLoop = () => {
      if (rafId || document.hidden) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(render);
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    if (!document.hidden) {
      startLoop();
    }

    return () => {
      stopLoop();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      mediaQuery?.removeEventListener('change', onMotionChange);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [
    text,
    particleSize,
    densityGap,
    repelRadius,
    springStiffness,
    baseColor,
    accentColor,
    backgroundColor,
    replayKey,
  ]);

  return (
    <div
      ref={containerRef}
      aria-label={text}
      className={`relative h-full w-full overflow-hidden select-none ${className}`}
      style={{ backgroundColor }}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};
