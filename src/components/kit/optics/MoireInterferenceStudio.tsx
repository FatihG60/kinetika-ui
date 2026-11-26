import React, { useEffect, useRef, useState } from 'react';
import { Disc, RotateCcw } from 'lucide-react';

export type MoirePatternMode = 'concentric' | 'radial' | 'hex' | 'bars';

export interface MoireInterferenceStudioProps {
  /** Optical grating topology rendered on the twin interference plates */
  pattern?: MoirePatternMode;
  /** Angular rotation offset between Layer A and Layer B in degrees */
  rotationDeg?: number;
  /** Spatial frequency ratio of Layer B relative to Layer A */
  frequencyRatio?: number;
  /** Base grating line/ring density */
  lineDensity?: number;
  /** Gently oscillate phase alignment over time unless reduced-motion is set */
  autoDrift?: boolean;
  /** Accent tint applied to Layer B grating and telemetry readout */
  accentColor?: string;
  /** Incrementing key to re-center dragged layer offset */
  replayKey?: number;
  /** Optional wrapper className */
  className?: string;
}

const PATTERN_MODES: Array<{ id: MoirePatternMode; label: string }> = [
  { id: 'concentric', label: 'Rings' },
  { id: 'radial', label: 'Radial' },
  { id: 'hex', label: 'Hex Lattice' },
  { id: 'bars', label: 'Ronchi Bars' },
];

function finiteOr(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3 || clean.length === 4) {
    const r = Number.parseInt(clean[0] + clean[0], 16);
    const g = Number.parseInt(clean[1] + clean[1], 16);
    const b = Number.parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
  } else if (clean.length === 6 || clean.length === 8) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
  }
  return [59, 130, 246];
}

function drawGratingLayer(
  ctx: CanvasRenderingContext2D,
  mode: MoirePatternMode,
  cx: number,
  cy: number,
  span: number,
  density: number,
  angleRad: number,
  scaleRatio: number,
  strokeStyle: string,
  lineWidth: number,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;

  const safeRatio = Math.max(0.4, scaleRatio);

  if (mode === 'concentric') {
    const step = Math.max(4, (span * 0.65) / (density * safeRatio));
    const maxR = span * 0.85;
    for (let r = step; r <= maxR; r += step) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (mode === 'radial') {
    const spokes = Math.max(12, Math.round(density * 2.2 * safeRatio));
    const maxR = span * 0.9;
    ctx.beginPath();
    for (let i = 0; i < spokes; i += 1) {
      const a = (i / spokes) * Math.PI * 2;
      ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a) * maxR, Math.sin(a) * maxR);
    }
    ctx.stroke();
  } else if (mode === 'hex') {
    const spacing = Math.max(5, (span * 0.8) / (density * safeRatio));
    const half = span * 0.95;
    const axes = [0, Math.PI / 3, (2 * Math.PI) / 3];
    for (let aIdx = 0; aIdx < axes.length; aIdx += 1) {
      ctx.save();
      ctx.rotate(axes[aIdx]);
      ctx.beginPath();
      for (let y = -half; y <= half; y += spacing) {
        ctx.moveTo(-half, y);
        ctx.lineTo(half, y);
      }
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // Ronchi parallel bars
    const spacing = Math.max(4, (span * 0.72) / (density * safeRatio));
    const half = span * 0.95;
    ctx.beginPath();
    for (let x = -half; x <= half; x += spacing) {
      ctx.moveTo(x, -half);
      ctx.lineTo(x, half);
    }
    ctx.stroke();
  }

  ctx.restore();
}

export const MoireInterferenceStudio: React.FC<MoireInterferenceStudioProps> = ({
  pattern = 'concentric',
  rotationDeg = 6,
  frequencyRatio = 1.06,
  lineDensity = 28,
  autoDrift = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const telemetryRef = useRef<HTMLSpanElement | null>(null);

  const [localPattern, setLocalPattern] = useState<MoirePatternMode>(pattern);

  useEffect(() => {
    setLocalPattern(pattern);
  }, [pattern]);

  const propsRef = useRef({
    pattern: localPattern,
    rotationDeg,
    frequencyRatio,
    lineDensity,
    autoDrift,
    accentColor,
  });

  propsRef.current = {
    pattern: localPattern,
    rotationDeg: clamp(finiteOr(rotationDeg, 6), -60, 60),
    frequencyRatio: clamp(finiteOr(frequencyRatio, 1.06), 0.7, 1.4),
    lineDensity: clamp(Math.round(finiteOr(lineDensity, 28)), 8, 60),
    autoDrift,
    accentColor,
  };

  const stateRef = useRef({
    offsetX: 28,
    offsetY: -12,
    dragging: false,
    lastPtrX: 0,
    lastPtrY: 0,
    phase: 0,
    width: 640,
    height: 320,
  });

  const drawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    stateRef.current.offsetX = 28;
    stateRef.current.offsetY = -12;
    stateRef.current.phase = 0;
    drawRef.current?.();
  }, [replayKey]);

  useEffect(() => {
    drawRef.current?.();
  }, [localPattern, rotationDeg, frequencyRatio, lineDensity, autoDrift, accentColor]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReduced = Boolean(motionMq?.matches);

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;
    let lastTime = performance.now();

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(240, Math.floor(rect.width > 0 ? rect.width : container.clientWidth || 640));
      const h = Math.max(200, Math.floor(rect.height > 0 ? rect.height : container.clientHeight || 320));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.floor(w * dpr);
      const ph = Math.floor(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      stateRef.current.width = w;
      stateRef.current.height = h;
    };

    const renderFrame = () => {
      const cur = propsRef.current;
      const st = stateRef.current;
      const w = st.width;
      const h = st.height;
      const [ar, ag, ab] = parseHexRgb(cur.accentColor);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const span = Math.max(w, h);

      const driftX = !isReduced && cur.autoDrift && !st.dragging ? Math.cos(st.phase * 0.7) * 14 : 0;
      const driftY = !isReduced && cur.autoDrift && !st.dragging ? Math.sin(st.phase * 0.9) * 10 : 0;
      const bx = cx + st.offsetX + driftX;
      const by = cy + st.offsetY + driftY;

      const angleRad = (cur.rotationDeg * Math.PI) / 180;
      const lineW = cur.pattern === 'hex' ? 1.15 : 1.35;

      // Layer A (Reference optical grating)
      drawGratingLayer(
        ctx,
        cur.pattern,
        cx,
        cy,
        span,
        cur.lineDensity,
        0,
        1.0,
        'rgba(236, 238, 242, 0.36)',
        lineW,
      );

      // Layer B (Shifted & rotated interference grating)
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      drawGratingLayer(
        ctx,
        cur.pattern,
        bx,
        by,
        span,
        cur.lineDensity,
        angleRad,
        cur.frequencyRatio,
        `rgba(${ar}, ${ag}, ${ab}, 0.58)`,
        lineW,
      );
      ctx.restore();

      // Subtle radial vignette framing the optical interference plate
      const vig = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.25, cx, cy, Math.max(w, h) * 0.72);
      vig.addColorStop(0, 'rgba(10, 11, 14, 0)');
      vig.addColorStop(1, 'rgba(10, 11, 14, 0.65)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // Displacement vector indicator between Layer A and Layer B centers
      ctx.save();
      ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, 0.65)`;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(bx, by);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = '#ECEEF2';
      ctx.beginPath();
      ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = cur.accentColor;
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (telemetryRef.current) {
        const dx = Math.round(bx - cx);
        const dy = Math.round(by - cy);
        telemetryRef.current.textContent = `dXY (${dx}, ${dy})px · ${cur.rotationDeg}d · x${cur.frequencyRatio.toFixed(2)}`;
      }
    };

    drawRef.current = renderFrame;
    syncSize();
    renderFrame();

    const tick = (now: number) => {
      rafId = 0;
      if (document.hidden) return;
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0, Math.min(finiteOr(rawDt, 0.016), 0.05));

      if (!isReduced && propsRef.current.autoDrift && !stateRef.current.dragging) {
        stateRef.current.phase += dt * 0.9;
      }

      renderFrame();

      if (!isReduced && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (isReduced || document.hidden || rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        lastTime = performance.now();
        renderFrame();
        startLoop();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReduced = e.matches;
      if (isReduced && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      renderFrame();
      startLoop();
    };

    const ro = new ResizeObserver(() => {
      syncSize();
      renderFrame();
    });
    ro.observe(container);

    const onPointerDown = (e: PointerEvent) => {
      stateRef.current.dragging = true;
      stateRef.current.lastPtrX = e.clientX;
      stateRef.current.lastPtrY = e.clientY;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture error
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const st = stateRef.current;
      if (!st.dragging) return;
      const dx = e.clientX - st.lastPtrX;
      const dy = e.clientY - st.lastPtrY;
      st.lastPtrX = e.clientX;
      st.lastPtrY = e.clientY;
      if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
      st.offsetX = clamp(st.offsetX + dx, -st.width * 0.45, st.width * 0.45);
      st.offsetY = clamp(st.offsetY + dy, -st.height * 0.45, st.height * 0.45);
      renderFrame();
    };

    const onPointerUp = (e: PointerEvent) => {
      stateRef.current.dragging = false;
      try {
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore capture release error
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionMq?.addEventListener('change', onMotionChange);

    startLoop();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionMq?.removeEventListener('change', onMotionChange);
    };
  }, []);

  const handleCenter = () => {
    stateRef.current.offsetX = 0;
    stateRef.current.offsetY = 0;
    drawRef.current?.();
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Disc className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.7} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Moire Interference Studio
          </span>
        </div>
        <span
          ref={telemetryRef}
          className="font-mono text-[11px] tabular-nums text-[#9499A6]"
        >
          {rotationDeg}d · x{frequencyRatio.toFixed(2)}
        </span>
      </div>

      <div
        ref={containerRef}
        className="relative h-[280px] sm:h-[320px] w-full select-none overflow-hidden bg-[#0A0B0E]"
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full cursor-grab active:cursor-grabbing touch-none"
          aria-label="Interactive Moire optical interference pattern canvas"
        />
        <div className="pointer-events-none absolute right-3 bottom-2.5 font-mono text-[10px] text-[#636875]">
          Drag to translate Layer B interference plate
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1">
          {PATTERN_MODES.map((opt) => {
            const active = localPattern === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLocalPattern(opt.id)}
                className="rounded-md border px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer"
                style={{
                  borderColor: active ? accentColor : '#2A2F40',
                  backgroundColor: active ? `${accentColor}22` : '#161922',
                  color: active ? '#ECEEF2' : '#9499A6',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleCenter}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
          <span>Center Plates</span>
        </button>
      </div>
    </div>
  );
};
