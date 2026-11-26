import React, { useEffect, useRef, useState } from 'react';

export interface RibbonPulseCursorProps {
  /** Number of harmonic phase-shifted sine ribbon strands (1 to 6) */
  strandCount?: number;
  /** Spine buffer length controlling trailing ribbon span (12 to 48) */
  trailPoints?: number;
  /** Peak transverse harmonic wave amplitude in CSS pixels (2 to 26) */
  waveAmplitude?: number;
  /** Primary accent color for lead strand, shockwave rings, and cursor core */
  accentColor?: string;
  /** Optional container ref scoping the cursor canvas to a stage box */
  containerRef?: React.RefObject<HTMLElement | null>;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

interface SpineNode {
  x: number;
  y: number;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  lineWidth: number;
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

export const RibbonPulseCursor: React.FC<RibbonPulseCursorProps> = ({
  strandCount = 3,
  trailPoints = 28,
  waveAmplitude = 12,
  accentColor = '#3B82F6',
  containerRef,
}) => {
  const [coarsePointer, setCoarsePointer] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const propsRef = useRef({
    strandCount,
    trailPoints,
    waveAmplitude,
    accentColor,
  });
  propsRef.current = {
    strandCount,
    trailPoints,
    waveAmplitude,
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

    const spine: SpineNode[] = [];
    const shockwaves: ShockwaveRing[] = [];
    const MAX_SHOCKWAVES = 16;

    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      prevX: width * 0.5,
      prevY: height * 0.5,
      speedSmoothed: 0,
      clickSurge: 0,
      inside: false,
      initialized: false,
      pressed: false,
    };

    const toLocal = (clientX: number, clientY: number) => {
      if (!targetContainer) return { x: clientX, y: clientY };
      const rect = targetContainer.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const syncSpineLength = (targetLen: number, seedX: number, seedY: number) => {
      while (spine.length < targetLen) {
        const tail = spine.length > 0 ? spine[spine.length - 1] : { x: seedX, y: seedY };
        spine.push({ x: tail.x, y: tail.y });
      }
      if (spine.length > targetLen) {
        spine.length = targetLen;
      }
    };

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const renderFrame = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden) return;

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      const accentRgb = parseHexRgb(propsRef.current.accentColor, { r: 59, g: 130, b: 246 });
      const targetLen = Number.isFinite(propsRef.current.trailPoints)
        ? Math.max(6, Math.min(64, Math.round(propsRef.current.trailPoints)))
        : 28;
      const strands = Number.isFinite(propsRef.current.strandCount)
        ? Math.max(1, Math.min(8, Math.round(propsRef.current.strandCount)))
        : 3;
      const baseAmp = Number.isFinite(propsRef.current.waveAmplitude)
        ? Math.max(0, Math.min(40, propsRef.current.waveAmplitude))
        : 12;

      if (!isReduced) {
        // Compute instantaneous velocity smoothly
        const safeDt = Math.max(dt, 0.001);
        const instSpeed =
          Math.hypot(pointer.x - pointer.prevX, pointer.y - pointer.prevY) / safeDt;
        pointer.prevX = pointer.x;
        pointer.prevY = pointer.y;

        const velAlpha = 1 - Math.exp(-12 * dt);
        pointer.speedSmoothed += (instSpeed - pointer.speedSmoothed) * velAlpha;
        pointer.clickSurge *= Math.exp(-6.5 * dt);

        if (pointer.initialized) {
          syncSpineLength(targetLen, pointer.x, pointer.y);
          const headAlpha = 1 - Math.exp(-42 * dt);
          const followAlpha = 1 - Math.exp(-26 * dt);
          spine[0].x += (pointer.x - spine[0].x) * headAlpha;
          spine[0].y += (pointer.y - spine[0].y) * headAlpha;
          for (let i = 1; i < spine.length; i += 1) {
            spine[i].x += (spine[i - 1].x - spine[i].x) * followAlpha;
            spine[i].y += (spine[i - 1].y - spine[i].y) * followAlpha;
          }
        }

        // Draw multi-strand harmonic sine ribbon
        if (spine.length >= 3 && (pointer.inside || pointer.speedSmoothed > 1.5)) {
          const spanTotal = Math.hypot(
            spine[0].x - spine[spine.length - 1].x,
            spine[0].y - spine[spine.length - 1].y,
          );
          if (spanTotal > 1.2) {
            const ampScale =
              0.24 + Math.min(1.15, pointer.speedSmoothed / 820) + pointer.clickSurge * 0.85;
            const n = spine.length;
            const ptsX = new Float32Array(n);
            const ptsY = new Float32Array(n);

            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            for (let s = 0; s < strands; s += 1) {
              const phaseShift = (s / Math.max(1, strands)) * Math.PI * 2;
              const harmonicFreq = 9.5 + s * 1.4;
              const waveSpeed = 7.5 + s * 0.9;

              for (let i = 0; i < n; i += 1) {
                const u = i / (n - 1);
                const prev = spine[Math.max(0, i - 1)];
                const next = spine[Math.min(n - 1, i + 1)];
                const tx = next.x - prev.x;
                const ty = next.y - prev.y;
                const tLen = Math.hypot(tx, ty) || 1;
                const nx = -ty / tLen;
                const ny = tx / tLen;

                const envelope = Math.sin(u * Math.PI) * (1 - u * 0.25);
                const disp =
                  Math.sin(u * harmonicFreq - elapsed * waveSpeed + phaseShift) *
                  baseAmp *
                  ampScale *
                  envelope;

                ptsX[i] = spine[i].x + nx * disp;
                ptsY[i] = spine[i].y + ny * disp;
              }

              const drawSplinePath = () => {
                ctx.beginPath();
                ctx.moveTo(ptsX[0], ptsY[0]);
                for (let i = 1; i < n - 1; i += 1) {
                  const mx = (ptsX[i] + ptsX[i + 1]) * 0.5;
                  const my = (ptsY[i] + ptsY[i + 1]) * 0.5;
                  ctx.quadraticCurveTo(ptsX[i], ptsY[i], mx, my);
                }
                ctx.lineTo(ptsX[n - 1], ptsY[n - 1]);
              };

              if (s === 0) {
                // Soft luminous outer aura on lead accent strand
                ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.24)`;
                ctx.lineWidth = 5.5;
                drawSplinePath();
                ctx.stroke();

                ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.95)`;
                ctx.lineWidth = 2.0;
                drawSplinePath();
                ctx.stroke();
              } else if (s % 2 === 1) {
                const alpha = Math.max(0.28, 0.78 - s * 0.1);
                ctx.strokeStyle = `rgba(236, 238, 242, ${alpha.toFixed(3)})`;
                ctx.lineWidth = 1.4;
                drawSplinePath();
                ctx.stroke();
              } else {
                const alpha = Math.max(0.22, 0.65 - s * 0.08);
                ctx.strokeStyle = `rgba(148, 153, 166, ${alpha.toFixed(3)})`;
                ctx.lineWidth = 1.25;
                drawSplinePath();
                ctx.stroke();
              }
            }
          }
        }

        // Update & draw click shockwave rings
        for (let i = shockwaves.length - 1; i >= 0; i -= 1) {
          const sw = shockwaves[i];
          sw.life -= dt * 1.85;
          if (sw.life <= 0) {
            shockwaves.splice(i, 1);
            continue;
          }
          const progress = 1 - sw.life;
          const eased = 1 - Math.pow(1 - progress, 3);
          const curR = 4 + eased * sw.maxRadius;
          const alpha = Math.max(0, sw.life * 0.85);

          ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${alpha.toFixed(
            3,
          )})`;
          ctx.lineWidth = Math.max(0.75, sw.lineWidth * sw.life);
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, curR, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Precision pointer tip reticle
      if (pointer.inside) {
        const outerR = pointer.pressed ? 5.5 : 7.5;
        ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.88)`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, outerR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#ECEEF2';
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      const spineSpan =
        spine.length >= 2
          ? Math.hypot(spine[0].x - spine[spine.length - 1].x, spine[0].y - spine[spine.length - 1].y)
          : 0;

      if (
        (pointer.inside || shockwaves.length > 0 || spineSpan > 0.8) &&
        !document.hidden &&
        !disposed
      ) {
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
        pointer.prevX = pt.x;
        pointer.prevY = pt.y;
        pointer.initialized = true;
        pointer.inside = true;
        const len = Number.isFinite(propsRef.current.trailPoints)
          ? Math.max(6, Math.min(64, Math.round(propsRef.current.trailPoints)))
          : 28;
        spine.length = 0;
        syncSpineLength(len, pt.x, pt.y);
        scheduleFrame();
        return;
      }

      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.inside = true;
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
      pointer.clickSurge = 1;

      if (!isReduced) {
        shockwaves.push(
          {
            x: pt.x,
            y: pt.y,
            radius: 4,
            maxRadius: 56,
            life: 1,
            lineWidth: 2,
          },
          {
            x: pt.x,
            y: pt.y,
            radius: 2,
            maxRadius: 34,
            life: 0.78,
            lineWidth: 1.4,
          },
        );
        if (shockwaves.length > MAX_SHOCKWAVES) {
          shockwaves.splice(0, shockwaves.length - MAX_SHOCKWAVES);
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
      } else if (pointer.inside || shockwaves.length > 0) {
        scheduleFrame();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReduced = e.matches;
      if (isReduced) {
        shockwaves.length = 0;
        spine.length = 0;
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
