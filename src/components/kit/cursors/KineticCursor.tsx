import React, { useEffect, useRef, useState } from 'react';

export type KineticCursorMode = 'spring-ring' | 'ribbon-trail' | 'stardust';

export interface KineticCursorProps {
  /** Cursor behavior mode */
  mode?: KineticCursorMode;
  /** Primary accent color for cursor ring, ribbon, or particles */
  accentColor?: string;
  /** Base ring/reticle diameter in pixels */
  size?: number;
  /** Spring stiffness (0.05 to 0.45) controlling follower responsiveness */
  stiffness?: number;
  /** Trail buffer length for ribbon and stardust modes */
  trailLength?: number;
  /** Magnetic snap pull strength (0 to 0.7) toward [data-cursor-magnetic] elements */
  magneticStrength?: number;
  /** Show live X/Y pixel coordinates near the reticle */
  showCoordinates?: boolean;
  /** Optional container ref to scope the cursor inside a stage instead of full window */
  containerRef?: React.RefObject<HTMLElement | null>;
}

interface TrailPoint {
  x: number;
  y: number;
  life: number;
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
}

export const KineticCursor: React.FC<KineticCursorProps> = ({
  mode = 'spring-ring',
  accentColor = '#3B82F6',
  size = 32,
  stiffness = 0.18,
  trailLength = 22,
  magneticStrength = 0.35,
  showCoordinates = false,
  containerRef,
}) => {
  const [coarsePointer, setCoarsePointer] = useState<boolean>(false);
  const [hoverLabel, setHoverLabel] = useState<string>('');
  const [coords, setCoords] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [visible, setVisible] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    setCoarsePointer(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setCoarsePointer(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (coarsePointer) return undefined;

    const targetContainer = containerRef?.current ?? null;
    const listenTarget: HTMLElement | Window = targetContainer ?? window;

    let width = targetContainer ? targetContainer.clientWidth : window.innerWidth;
    let height = targetContainer ? targetContainer.clientHeight : window.innerHeight;

    const canvas = canvasRef.current;
    const ctx = canvas ? canvas.getContext('2d') : null;

    const syncCanvasSize = () => {
      if (!canvas || !ctx) return;
      if (targetContainer) {
        const rect = targetContainer.getBoundingClientRect();
        width = Math.max(1, Math.floor(rect.width));
        height = Math.max(1, Math.floor(rect.height));
      } else {
        width = window.innerWidth;
        height = window.innerHeight;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncCanvasSize();
    const ro = targetContainer ? new ResizeObserver(syncCanvasSize) : null;
    if (ro && targetContainer) ro.observe(targetContainer);
    if (!targetContainer) window.addEventListener('resize', syncCanvasSize);

    const state = {
      px: width * 0.5,
      py: height * 0.5,
      rx: width * 0.5,
      ry: height * 0.5,
      rw: size,
      rh: size,
      targetRw: size,
      targetRh: size,
      radius: size * 0.5,
      targetRadius: size * 0.5,
      pressed: false,
      active: false,
      lastEmitX: width * 0.5,
      lastEmitY: height * 0.5,
    };

    const ribbon: TrailPoint[] = [];
    const particles: DustParticle[] = [];

    const toLocalCoords = (clientX: number, clientY: number) => {
      if (!targetContainer) return { x: clientX, y: clientY };
      const rect = targetContainer.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const onPointerMove = (e: Event) => {
      const pe = e as PointerEvent;
      const pos = toLocalCoords(pe.clientX, pe.clientY);
      let targetX = pos.x;
      let targetY = pos.y;
      let nextW = size;
      let nextH = size;
      let nextRadius = size * 0.5;
      let nextLabel = '';

      const targetEl = pe.target as HTMLElement | null;
      const magneticEl = targetEl?.closest?.('[data-cursor-magnetic]') as HTMLElement | null;
      const labelEl = targetEl?.closest?.('[data-cursor-label]') as HTMLElement | null;

      if (labelEl) {
        nextLabel = labelEl.getAttribute('data-cursor-label') ?? '';
      }

      if (magneticEl && mode === 'spring-ring') {
        const mRect = magneticEl.getBoundingClientRect();
        const cRect = targetContainer ? targetContainer.getBoundingClientRect() : { left: 0, top: 0 };
        const centerX = mRect.left - cRect.left + mRect.width * 0.5;
        const centerY = mRect.top - cRect.top + mRect.height * 0.5;
        targetX = pos.x + (centerX - pos.x) * magneticStrength;
        targetY = pos.y + (centerY - pos.y) * magneticStrength;
        nextW = mRect.width + 12;
        nextH = mRect.height + 12;
        nextRadius = 10;
      }

      state.px = targetX;
      state.py = targetY;
      state.targetRw = nextW;
      state.targetRh = nextH;
      state.targetRadius = nextRadius;
      state.active = true;
      setVisible(true);
      setHoverLabel(nextLabel);
      if (showCoordinates) {
        setCoords({ x: Math.round(pos.x), y: Math.round(pos.y) });
      }

      if (mode === 'ribbon-trail') {
        ribbon.push({ x: pos.x, y: pos.y, life: 1 });
        if (ribbon.length > Math.max(6, trailLength)) {
          ribbon.shift();
        }
      } else if (mode === 'stardust') {
        const dist = Math.hypot(pos.x - state.lastEmitX, pos.y - state.lastEmitY);
        if (dist >= 7) {
          state.lastEmitX = pos.x;
          state.lastEmitY = pos.y;
          const angle = Math.random() * Math.PI * 2;
          const speed = 0.4 + Math.random() * 1.4;
          particles.push({
            x: pos.x,
            y: pos.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.3,
            size: 1.8 + Math.random() * 2.6,
            life: 1,
            maxLife: 0.025 + Math.random() * 0.02,
          });
          if (particles.length > trailLength * 4) {
            particles.splice(0, particles.length - trailLength * 4);
          }
        }
      }
    };

    const onPointerDown = (e: Event) => {
      state.pressed = true;
      if (mode === 'stardust') {
        const pe = e as PointerEvent;
        const pos = toLocalCoords(pe.clientX, pe.clientY);
        for (let i = 0; i < 14; i += 1) {
          const a = (i / 14) * Math.PI * 2;
          const sp = 1.6 + Math.random() * 2.2;
          particles.push({
            x: pos.x,
            y: pos.y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            size: 2.2 + Math.random() * 2.2,
            life: 1,
            maxLife: 0.026,
          });
        }
      }
    };

    const onPointerUp = () => {
      state.pressed = false;
    };

    const onPointerLeave = () => {
      state.active = false;
      setVisible(false);
      setHoverLabel('');
    };

    listenTarget.addEventListener('pointermove', onPointerMove);
    listenTarget.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    if (targetContainer) {
      targetContainer.addEventListener('pointerleave', onPointerLeave);
    }

    let rafId = 0;
    const k = Math.max(0.05, Math.min(0.45, stiffness));

    const tick = () => {
      state.rx += (state.px - state.rx) * k;
      state.ry += (state.py - state.ry) * k;
      state.rw += (state.targetRw - state.rw) * 0.22;
      state.rh += (state.targetRh - state.rh) * 0.22;
      state.radius += (state.targetRadius - state.radius) * 0.22;

      if (dotRef.current) {
        const dotScale = state.pressed ? 0.72 : 1;
        dotRef.current.style.transform = `translate3d(${state.px}px, ${state.py}px, 0) translate(-50%, -50%) scale(${dotScale})`;
      }

      if (ringRef.current) {
        const pressScale = state.pressed ? 0.88 : 1;
        ringRef.current.style.width = `${state.rw.toFixed(1)}px`;
        ringRef.current.style.height = `${state.rh.toFixed(1)}px`;
        ringRef.current.style.borderRadius = `${state.radius.toFixed(1)}px`;
        ringRef.current.style.transform = `translate3d(${state.rx}px, ${state.ry}px, 0) translate(-50%, -50%) scale(${pressScale})`;
      }

      if (labelRef.current) {
        labelRef.current.style.transform = `translate3d(${(state.px + 16).toFixed(1)}px, ${(
          state.py + 16
        ).toFixed(1)}px, 0)`;
      }

      if (ctx && canvas) {
        ctx.clearRect(0, 0, width, height);

        if (mode === 'ribbon-trail' && ribbon.length > 1) {
          for (let i = ribbon.length - 1; i >= 0; i -= 1) {
            ribbon[i].life -= 0.045;
            if (ribbon[i].life <= 0) {
              ribbon.splice(i, 1);
            }
          }

          if (ribbon.length > 1) {
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            for (let i = 1; i < ribbon.length; i += 1) {
              const p0 = ribbon[i - 1];
              const p1 = ribbon[i];
              const t = i / ribbon.length;
              ctx.strokeStyle = accentColor;
              ctx.globalAlpha = Math.max(0, Math.min(0.85, t * p1.life));
              ctx.lineWidth = Math.max(1.5, t * (size * 0.32));
              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.lineTo(p1.x, p1.y);
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
          }
        } else if (mode === 'stardust' && particles.length > 0) {
          for (let i = particles.length - 1; i >= 0; i -= 1) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.96;
            p.vy *= 0.96;
            p.life -= p.maxLife;
            if (p.life <= 0) {
              particles.splice(i, 1);
              continue;
            }
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((1 - p.life) * Math.PI);
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = accentColor;
            const s = p.size * p.life;
            ctx.fillRect(-s * 0.5, -s * 0.5, s, s);
            ctx.restore();
          }
          ctx.globalAlpha = 1;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      if (!targetContainer) window.removeEventListener('resize', syncCanvasSize);
      listenTarget.removeEventListener('pointermove', onPointerMove);
      listenTarget.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      if (targetContainer) {
        targetContainer.removeEventListener('pointerleave', onPointerLeave);
      }
    };
  }, [
    coarsePointer,
    containerRef,
    mode,
    accentColor,
    size,
    stiffness,
    trailLength,
    magneticStrength,
    showCoordinates,
  ]);

  if (coarsePointer) return null;

  const positioningClass = containerRef ? 'absolute inset-0' : 'fixed inset-0';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none z-40 overflow-hidden transition-opacity duration-150 ${positioningClass} ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {(mode === 'ribbon-trail' || mode === 'stardust') && (
        <canvas ref={canvasRef} className="block h-full w-full" />
      )}

      {mode === 'spring-ring' && (
        <div
          ref={ringRef}
          className="absolute top-0 left-0 border transition-colors duration-150"
          style={{
            borderColor: accentColor,
            backgroundColor: `${accentColor}12`,
          }}
        />
      )}

      <div
        ref={dotRef}
        className="absolute top-0 left-0 h-2 w-2 rounded-full"
        style={{ backgroundColor: accentColor }}
      />

      {(hoverLabel || showCoordinates) && (
        <div
          ref={labelRef}
          className="absolute top-0 left-0 flex items-center gap-1.5 rounded border border-[#2A2F40] bg-[#0F1117]/95 px-2 py-0.5 font-mono text-[10px] font-medium text-[#ECEEF2] shadow-md backdrop-blur-sm"
        >
          {hoverLabel && <span style={{ color: accentColor }}>{hoverLabel}</span>}
          {showCoordinates && (
            <span className="tabular-nums text-[#9499A6]">
              {coords.x},{coords.y}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
