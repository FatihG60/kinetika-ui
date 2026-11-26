import React, { useEffect, useRef, useState } from 'react';

export interface TesseraTrailProps {
  /** Base side length of emitted square architectural tessera tiles in CSS pixels */
  tileSize?: number;
  /** Minimum pointer travel distance in CSS pixels before stamping the next tile */
  spawnDistance?: number;
  /** Opacity decay speed in life units per second (0.4 to 2.8) */
  fadeSpeed?: number;
  /** Orient tesserae along pointer path tangent with subtle angular spin */
  rotateTiles?: boolean;
  /** Accent color for active tessera fills, hairline frames, and pointer reticle */
  accentColor?: string;
  /** Optional container ref scoping the cursor canvas to a stage box */
  containerRef?: React.RefObject<HTMLElement | null>;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

interface TesseraTile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  life: number;
  variant: 0 | 1 | 2;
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

export const TesseraTrail: React.FC<TesseraTrailProps> = ({
  tileSize = 14,
  spawnDistance = 18,
  fadeSpeed = 1.2,
  rotateTiles = true,
  accentColor = '#3B82F6',
  containerRef,
}) => {
  const [coarsePointer, setCoarsePointer] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const propsRef = useRef({
    tileSize,
    spawnDistance,
    fadeSpeed,
    rotateTiles,
    accentColor,
  });
  propsRef.current = {
    tileSize,
    spawnDistance,
    fadeSpeed,
    rotateTiles,
    accentColor,
  };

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

    const motionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReduced = Boolean(motionQuery?.matches);

    let width = targetContainer ? Math.max(1, targetContainer.clientWidth) : window.innerWidth;
    let height = targetContainer ? Math.max(1, targetContainer.clientHeight) : window.innerHeight;

    const syncSize = () => {
      if (targetContainer) {
        const rect = targetContainer.getBoundingClientRect();
        width = Math.max(1, Math.floor(rect.width || targetContainer.clientWidth));
        height = Math.max(1, Math.floor(rect.height || targetContainer.clientHeight));
      } else {
        width = Math.max(1, window.innerWidth);
        height = Math.max(1, window.innerHeight);
      }
      const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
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

    const tiles: TesseraTile[] = [];
    const MAX_TILES = 160;
    let stampIndex = 0;

    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      lastSpawnX: width * 0.5,
      lastSpawnY: height * 0.5,
      inside: false,
      initialized: false,
      pressed: false,
    };

    const toLocal = (clientX: number, clientY: number) => {
      if (!targetContainer) return { x: clientX, y: clientY };
      const rect = targetContainer.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const pushTile = (
      x: number,
      y: number,
      tangentAngle: number,
      driftX: number,
      driftY: number,
      scaleFactor = 1,
    ) => {
      if (isReduced) return;
      const baseSize = Number.isFinite(propsRef.current.tileSize)
        ? Math.max(4, Math.min(40, propsRef.current.tileSize))
        : 14;
      const variant = (stampIndex % 3) as 0 | 1 | 2;
      const sizeScale = (variant === 0 ? 1.08 : variant === 1 ? 0.92 : 0.78) * scaleFactor;
      const angle = propsRef.current.rotateTiles
        ? tangentAngle + (stampIndex % 2 === 0 ? 0.22 : -0.22)
        : 0;
      const spin = propsRef.current.rotateTiles ? ((stampIndex % 2 === 0 ? 1 : -1) * 0.55) : 0;

      tiles.push({
        x,
        y,
        vx: driftX,
        vy: driftY,
        size: baseSize * sizeScale,
        angle,
        spin,
        life: 1,
        variant,
      });

      stampIndex += 1;
      if (tiles.length > MAX_TILES) {
        tiles.splice(0, tiles.length - MAX_TILES);
      }
    };

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden) return;

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));

      ctx.clearRect(0, 0, width, height);

      const accentRgb = parseHexRgb(propsRef.current.accentColor, { r: 59, g: 130, b: 246 });
      const fade = Number.isFinite(propsRef.current.fadeSpeed)
        ? Math.max(0.2, Math.min(5, propsRef.current.fadeSpeed))
        : 1.2;

      if (!isReduced && tiles.length > 0) {
        for (let i = tiles.length - 1; i >= 0; i -= 1) {
          const t = tiles[i];
          t.life -= fade * dt;
          if (t.life <= 0) {
            tiles.splice(i, 1);
            continue;
          }
          t.x += t.vx * dt;
          t.y += t.vy * dt;
          t.vx *= Math.exp(-3.5 * dt);
          t.vy *= Math.exp(-3.5 * dt);
          t.angle += t.spin * dt;

          const easeLife = Math.pow(Math.max(0, t.life), 0.75);
          const s = Math.max(1, t.size * (0.45 + easeLife * 0.55));
          const half = s * 0.5;

          ctx.save();
          ctx.translate(t.x, t.y);
          ctx.rotate(t.angle);

          if (t.variant === 0) {
            // Anodized slate tile with luminous accent hairline border
            ctx.fillStyle = `rgba(22, 25, 34, ${(0.88 * easeLife).toFixed(3)})`;
            ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${(
              0.85 * easeLife
            ).toFixed(3)})`;
            ctx.lineWidth = 1.2;
            ctx.fillRect(-half, -half, s, s);
            ctx.strokeRect(-half, -half, s, s);

            // Corner architectural index pip
            ctx.fillStyle = `rgba(236, 238, 242, ${(0.75 * easeLife).toFixed(3)})`;
            ctx.fillRect(-half + 1.5, -half + 1.5, 2, 2);
          } else if (t.variant === 1) {
            // Translucent cobalt/accent architectural mosaic cell
            ctx.fillStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${(
              0.24 * easeLife
            ).toFixed(3)})`;
            ctx.strokeStyle = `rgba(236, 238, 242, ${(0.52 * easeLife).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.fillRect(-half, -half, s, s);
            ctx.strokeRect(-half, -half, s, s);
          } else {
            // Crisp hollow blueprint square with diagonal datum cross
            ctx.strokeStyle = `rgba(148, 153, 166, ${(0.62 * easeLife).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.strokeRect(-half, -half, s, s);
            ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${(
              0.45 * easeLife
            ).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(-half + 2, -half + 2);
            ctx.lineTo(half - 2, half - 2);
            ctx.stroke();
          }

          ctx.restore();
        }
      }

      // Precision diamond/square pointer tip reticle
      if (pointer.inside) {
        const px = pointer.x;
        const py = pointer.y;
        const rSize = pointer.pressed ? 6 : 8;

        ctx.save();
        ctx.translate(px, py);
        if (propsRef.current.rotateTiles) {
          ctx.rotate(Math.PI / 4);
        }
        ctx.strokeStyle = propsRef.current.accentColor;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-rSize * 0.5, -rSize * 0.5, rSize, rSize);
        ctx.restore();

        ctx.fillStyle = '#ECEEF2';
        ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
      }

      if ((tiles.length > 0 || pointer.inside) && !document.hidden && !disposed) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const scheduleFrame = () => {
      if (disposed || document.hidden || rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(renderFrame);
    };

    const onPointerMove = (e: Event) => {
      const pe = e as PointerEvent;
      if (!Number.isFinite(pe.clientX) || !Number.isFinite(pe.clientY)) return;
      const pt = toLocal(pe.clientX, pe.clientY);

      if (!pointer.initialized) {
        pointer.x = pt.x;
        pointer.y = pt.y;
        pointer.lastSpawnX = pt.x;
        pointer.lastSpawnY = pt.y;
        pointer.initialized = true;
        pointer.inside = true;
        pushTile(pt.x, pt.y, 0, 0, 0, 1);
        scheduleFrame();
        return;
      }

      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.inside = true;

      const stepDist = Number.isFinite(propsRef.current.spawnDistance)
        ? Math.max(6, Math.min(64, propsRef.current.spawnDistance))
        : 18;
      const dx = pt.x - pointer.lastSpawnX;
      const dy = pt.y - pointer.lastSpawnY;
      const dist = Math.hypot(dx, dy);

      if (!isReduced && dist >= stepDist) {
        const angle = Math.atan2(dy, dx);
        const nx = -dy / dist;
        const ny = dx / dist;
        const count = Math.min(14, Math.floor(dist / stepDist));
        for (let i = 1; i <= count; i += 1) {
          const frac = (i * stepDist) / dist;
          const sx = pointer.lastSpawnX + dx * frac;
          const sy = pointer.lastSpawnY + dy * frac;
          const lateral = (stampIndex % 2 === 0 ? 1 : -1) * 16;
          pushTile(sx, sy, angle, nx * lateral, ny * lateral, 1);
        }
        const usedFrac = (count * stepDist) / dist;
        pointer.lastSpawnX += dx * usedFrac;
        pointer.lastSpawnY += dy * usedFrac;
      }

      scheduleFrame();
    };

    const onPointerDown = (e: Event) => {
      const pe = e as PointerEvent;
      if (!Number.isFinite(pe.clientX) || !Number.isFinite(pe.clientY)) return;
      const pt = toLocal(pe.clientX, pe.clientY);
      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.inside = true;
      pointer.pressed = true;

      if (!isReduced) {
        const ringCount = 8;
        for (let i = 0; i < ringCount; i += 1) {
          const a = (i / ringCount) * Math.PI * 2;
          const speed = 52 + (i % 2) * 28;
          pushTile(pt.x, pt.y, a, Math.cos(a) * speed, Math.sin(a) * speed, 1.15);
        }
      }
      scheduleFrame();
    };

    const onPointerUp = () => {
      pointer.pressed = false;
      if (pointer.inside) scheduleFrame();
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      pointer.initialized = false;
      pointer.pressed = false;
      scheduleFrame();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (tiles.length > 0 || pointer.inside) {
        scheduleFrame();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReduced = e.matches;
      if (isReduced) {
        tiles.length = 0;
        scheduleFrame();
      }
    };

    listenTarget.addEventListener('pointermove', onPointerMove);
    listenTarget.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery?.addEventListener('change', onMotionChange);
    if (targetContainer) {
      targetContainer.addEventListener('pointerleave', onPointerLeave);
    }

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro?.disconnect();
      if (!targetContainer) window.removeEventListener('resize', syncSize);
      listenTarget.removeEventListener('pointermove', onPointerMove);
      listenTarget.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery?.removeEventListener('change', onMotionChange);
      if (targetContainer) {
        targetContainer.removeEventListener('pointerleave', onPointerLeave);
      }
    };
  }, [coarsePointer, containerRef]);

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
