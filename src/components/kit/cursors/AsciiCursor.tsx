import React, { useEffect, useRef, useState } from 'react';

export interface AsciiCursorProps {
  /** Monospace glyph sequence emitted along pointer trajectory */
  charset?: string;
  /** Minimum pointer travel in CSS pixels between emitted glyphs */
  spawnDistance?: number;
  /** Per-frame decay rate of emitted glyph opacity (at 60Hz baseline) */
  fadeSpeed?: number;
  /** Glyph font size in CSS pixels */
  fontSize?: number;
  /** Accent color for fresh glyphs and precision crosshair */
  accentColor?: string;
  /** Draw precision monospace crosshair and coordinate tag at pointer */
  showCrosshair?: boolean;
  /** Optional container ref scoping the cursor trail inside a stage element */
  containerRef?: React.RefObject<HTMLElement | null>;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

interface GlyphParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  char: string;
  life: number;
  isAccent: boolean;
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

export const AsciiCursor: React.FC<AsciiCursorProps> = ({
  charset = '01+*:;.',
  spawnDistance = 14,
  fadeSpeed = 0.03,
  fontSize = 14,
  accentColor = '#3B82F6',
  showCrosshair = true,
  containerRef,
}) => {
  const [coarsePointer, setCoarsePointer] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(pointer: coarse)');
    setCoarsePointer(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setCoarsePointer(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (coarsePointer) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const targetContainer = containerRef?.current ?? null;
    const listenTarget: HTMLElement | Window = targetContainer ?? window;

    const chars = charset.trim().length > 0 ? Array.from(charset) : ['0', '1', '+', '*', ':'];
    const accentRgb = parseHexRgb(accentColor, { r: 59, g: 130, b: 246 });
    const baseRgb: HexRgb = { r: 236, g: 238, b: 242 };

    let width = targetContainer ? Math.max(1, targetContainer.clientWidth) : window.innerWidth;
    let height = targetContainer ? Math.max(1, targetContainer.clientHeight) : window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncSize = () => {
      if (targetContainer) {
        const rect = targetContainer.getBoundingClientRect();
        width = Math.max(1, Math.floor(rect.width));
        height = Math.max(1, Math.floor(rect.height));
      } else {
        width = Math.max(1, window.innerWidth);
        height = Math.max(1, window.innerHeight);
      }
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const ro = targetContainer ? new ResizeObserver(syncSize) : null;
    if (ro && targetContainer) ro.observe(targetContainer);
    if (!targetContainer) window.addEventListener('resize', syncSize);

    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      lastSpawnX: width * 0.5,
      lastSpawnY: height * 0.5,
      inside: false,
      initialized: false,
      charCursor: 0,
    };

    const particles: GlyphParticle[] = [];
    const safeSpawnDist = Math.max(4, spawnDistance);
    const maxParticles = 140;

    const toLocal = (clientX: number, clientY: number) => {
      if (!targetContainer) return { x: clientX, y: clientY };
      const rect = targetContainer.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const emitParticle = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      angle: number,
      isAccent: boolean,
    ) => {
      const char = chars[pointer.charCursor % chars.length];
      pointer.charCursor += 1;
      particles.push({
        x,
        y,
        vx,
        vy,
        angle,
        char,
        life: 1,
        isAccent,
      });
      if (particles.length > maxParticles) {
        particles.shift();
      }
    };

    const onPointerMove = (e: Event) => {
      const pe = e as PointerEvent;
      const pt = toLocal(pe.clientX, pe.clientY);

      if (!pointer.initialized) {
        pointer.x = pt.x;
        pointer.y = pt.y;
        pointer.lastSpawnX = pt.x;
        pointer.lastSpawnY = pt.y;
        pointer.initialized = true;
        pointer.inside = true;
        return;
      }

      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.inside = true;

      if (reducedMotionMq?.matches) return;

      const dx = pt.x - pointer.lastSpawnX;
      const dy = pt.y - pointer.lastSpawnY;
      const dist = Math.hypot(dx, dy);

      if (dist >= safeSpawnDist) {
        const angle = Math.atan2(dy, dx);
        // Clamp glyph rotation cleanly to readable +/- 45deg alignment along trajectory
        const alignedAngle = Math.sin(angle) * 0.42;
        const speedNorm = Math.min(1, dist / 60);
        const dirX = dx / dist;
        const dirY = dy / dist;
        const steps = Math.min(4, Math.floor(dist / safeSpawnDist));

        for (let s = 1; s <= steps; s += 1) {
          const t = s / steps;
          const sx = pointer.lastSpawnX + dx * t;
          const sy = pointer.lastSpawnY + dy * t;
          const drift = 16 + speedNorm * 32;
          emitParticle(
            sx,
            sy,
            dirX * drift + (s % 2 === 0 ? -dirY : dirY) * 8,
            dirY * drift + (s % 2 === 0 ? dirX : -dirX) * 8,
            alignedAngle,
            pointer.charCursor % 3 === 0,
          );
        }

        pointer.lastSpawnX = pt.x;
        pointer.lastSpawnY = pt.y;
      }
    };

    const onPointerDown = (e: Event) => {
      if (reducedMotionMq?.matches) return;
      const pe = e as PointerEvent;
      const pt = toLocal(pe.clientX, pe.clientY);
      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.inside = true;

      for (let i = 0; i < 8; i += 1) {
        const theta = (i / 8) * Math.PI * 2;
        emitParticle(
          pt.x + Math.cos(theta) * 6,
          pt.y + Math.sin(theta) * 6,
          Math.cos(theta) * 64,
          Math.sin(theta) * 64,
          0,
          i % 2 === 0,
        );
      }
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      pointer.initialized = false;
    };

    listenTarget.addEventListener('pointermove', onPointerMove);
    listenTarget.addEventListener('pointerdown', onPointerDown);
    if (targetContainer) {
      targetContainer.addEventListener('pointerleave', onPointerLeave);
    }

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const safeFont = Math.max(9, Math.round(fontSize));

    const renderFrame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      ctx.font = `500 ${safeFont}px "JetBrains Mono", "Cascadia Mono", Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const decayPerSec = Math.max(0.25, fadeSpeed * 60);

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.92, dt * 60);
        p.vy *= Math.pow(0.92, dt * 60);
        p.life -= decayPerSec * dt;

        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        const rgb = p.isAccent ? accentRgb : baseRgb;
        const alpha = Math.max(0, Math.min(1, p.life * p.life));
        const scale = 0.72 + p.life * 0.34;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.scale(scale, scale);
        ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha.toFixed(3)})`;
        ctx.fillText(p.char, 0, 0);
        ctx.restore();
      }

      if (showCrosshair && pointer.inside) {
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pointer.x - 9, pointer.y);
        ctx.lineTo(pointer.x - 3, pointer.y);
        ctx.moveTo(pointer.x + 3, pointer.y);
        ctx.lineTo(pointer.x + 9, pointer.y);
        ctx.moveTo(pointer.x, pointer.y - 9);
        ctx.lineTo(pointer.x, pointer.y - 3);
        ctx.moveTo(pointer.x, pointer.y + 3);
        ctx.lineTo(pointer.x, pointer.y + 9);
        ctx.stroke();

        ctx.fillStyle = '#ECEEF2';
        ctx.fillRect(pointer.x - 1.5, pointer.y - 1.5, 3, 3);

        ctx.font = '10px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#9499A6';
        ctx.fillText(
          `${Math.round(pointer.x)},${Math.round(pointer.y)}`,
          pointer.x + 12,
          pointer.y + 10,
        );
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      if (!targetContainer) window.removeEventListener('resize', syncSize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      listenTarget.removeEventListener('pointermove', onPointerMove);
      listenTarget.removeEventListener('pointerdown', onPointerDown);
      if (targetContainer) {
        targetContainer.removeEventListener('pointerleave', onPointerLeave);
      }
    };
  }, [accentColor, charset, coarsePointer, containerRef, fadeSpeed, fontSize, showCrosshair, spawnDistance]);

  if (coarsePointer) return null;

  const positioningClass = containerRef ? 'absolute inset-0' : 'fixed inset-0';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none z-30 overflow-hidden ${positioningClass}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};
