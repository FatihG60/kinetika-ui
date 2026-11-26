import React, { useEffect, useRef, useState } from 'react';
import { Eye, Sparkles, Trash2 } from 'lucide-react';

export interface KaleidoscopeMirrorProps {
  /** Number of even dihedral mirror symmetry sectors (4 to 16, step 2) */
  symmetry?: number;
  /** Angular drift velocity of procedural crystal ribbons */
  driftSpeed?: number;
  /** Stroke thickness of drawn and procedural ribbons */
  ribbonWidth?: number;
  /** Render radial dihedral mirror fold lines inside the aperture */
  showMirrorAxes?: boolean;
  /** Primary accent color for crystalline ribbon highlights */
  accentColor?: string;
  /** Incrementing key to clear user strokes and reset phase */
  replayKey?: number;
  /** Optional wrapper className */
  className?: string;
}

interface StrokeSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  hueShift: number;
}

function finiteOr(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeSymmetry(n: number): number {
  const clamped = clamp(Math.round(finiteOr(n, 8)), 4, 16);
  return clamped % 2 === 0 ? clamped : clamped + 1 <= 16 ? clamped + 1 : clamped - 1;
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

export const KaleidoscopeMirror: React.FC<KaleidoscopeMirrorProps> = ({
  symmetry = 8,
  driftSpeed = 0.6,
  ribbonWidth = 2.5,
  showMirrorAxes = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [localAxes, setLocalAxes] = useState<boolean>(showMirrorAxes);
  const [strokeCount, setStrokeCount] = useState<number>(0);

  useEffect(() => {
    setLocalAxes(showMirrorAxes);
  }, [showMirrorAxes]);

  const safeSymmetry = normalizeSymmetry(symmetry);

  const propsRef = useRef({
    symmetry: safeSymmetry,
    driftSpeed,
    ribbonWidth,
    showMirrorAxes: localAxes,
    accentColor,
  });

  propsRef.current = {
    symmetry: safeSymmetry,
    driftSpeed: clamp(finiteOr(driftSpeed, 0.6), 0, 2.4),
    ribbonWidth: clamp(finiteOr(ribbonWidth, 2.5), 0.8, 6.0),
    showMirrorAxes: localAxes,
    accentColor,
  };

  const simRef = useRef<{
    phase: number;
    strokes: StrokeSegment[];
    drawing: boolean;
    prevX: number;
    prevY: number;
    width: number;
    height: number;
  }>({
    phase: 0.75,
    strokes: [],
    drawing: false,
    prevX: 0,
    prevY: 0,
    width: 640,
    height: 320,
  });

  const drawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    simRef.current.strokes = [];
    simRef.current.phase = 0.75;
    setStrokeCount(0);
    drawRef.current?.();
  }, [replayKey]);

  useEffect(() => {
    drawRef.current?.();
  }, [safeSymmetry, driftSpeed, ribbonWidth, localAxes, accentColor]);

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
      simRef.current.width = w;
      simRef.current.height = h;
    };

    const drawWedgeGeometry = (radius: number, phase: number, widthPx: number, rgb: [number, number, number]) => {
      const [ar, ag, ab] = rgb;
      const strokes = simRef.current.strokes;

      // 1) Auto-drifting geometric ribbons inside fundamental domain
      const ribbonCount = 3;
      for (let rIdx = 0; rIdx < ribbonCount; rIdx += 1) {
        const pOffset = phase + rIdx * 1.45;
        ctx.beginPath();
        const steps = 22;
        for (let s = 0; s <= steps; s += 1) {
          const u = s / steps;
          const rad = radius * (0.14 + 0.78 * u);
          const ang =
            0.22 * Math.sin(u * 4.2 + pOffset) +
            0.12 * Math.cos(u * 7.5 - pOffset * 0.75) +
            0.16;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle =
          rIdx === 0
            ? `rgba(${ar}, ${ag}, ${ab}, 0.82)`
            : rIdx === 1
              ? 'rgba(147, 197, 253, 0.58)'
              : 'rgba(236, 238, 242, 0.42)';
        ctx.lineWidth = widthPx * (rIdx === 0 ? 1.1 : 0.78);
        ctx.lineCap = 'round';
        ctx.stroke();

        // Faceted crystalline polygon nodes along ribbon crest
        const nodeR = radius * (0.34 + 0.24 * Math.sin(pOffset * 0.8 + rIdx));
        const nodeA = 0.2 + 0.14 * Math.cos(pOffset * 1.1 + rIdx);
        const nx = Math.cos(nodeA) * nodeR;
        const ny = Math.sin(nodeA) * nodeR;
        const diamond = 4.5 + rIdx * 1.6;
        ctx.beginPath();
        ctx.moveTo(nx + diamond, ny);
        ctx.lineTo(nx, ny + diamond * 0.65);
        ctx.lineTo(nx - diamond, ny);
        ctx.lineTo(nx, ny - diamond * 0.65);
        ctx.closePath();
        ctx.fillStyle =
          rIdx % 2 === 0
            ? `rgba(${ar}, ${ag}, ${ab}, 0.34)`
            : 'rgba(236, 238, 242, 0.22)';
        ctx.fill();
      }

      // 2) User hand-drawn ink strokes mirrored identically across every dihedral sector
      if (strokes.length > 0) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 0; i < strokes.length; i += 1) {
          const seg = strokes[i];
          const mix = seg.hueShift;
          const cr = Math.round(ar + (236 - ar) * mix);
          const cg = Math.round(ag + (238 - ag) * mix);
          const cb = Math.round(ab + (242 - ab) * mix);
          ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, 0.85)`;
          ctx.lineWidth = widthPx * 1.15;
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.stroke();
        }
      }
    };

    const renderScene = () => {
      const cur = propsRef.current;
      const st = simRef.current;
      const w = st.width;
      const h = st.height;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const radius = Math.min(w, h) * 0.45;
      const rgb = parseHexRgb(cur.accentColor);
      const [ar, ag, ab] = rgb;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, w, h);

      // Subtle optical chamber backdrop glow
      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 1.15);
      glow.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0.12)`);
      glow.addColorStop(0.7, 'rgba(15, 17, 23, 0.35)');
      glow.addColorStop(1, 'rgba(10, 11, 14, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Clip into circular mirror aperture
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = '#080A0F';
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      // Dihedral N-fold mirror reflection sectors
      const n = cur.symmetry;
      const wedge = (Math.PI * 2) / n;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < n; k += 1) {
        ctx.save();
        ctx.translate(cx, cy);
        if (k % 2 === 0) {
          ctx.rotate(k * wedge);
        } else {
          ctx.rotate((k + 1) * wedge);
          ctx.scale(1, -1);
        }
        drawWedgeGeometry(radius, st.phase, cur.ribbonWidth, rgb);
        ctx.restore();
      }
      ctx.restore();

      // Radial dihedral mirror axis guides
      if (cur.showMirrorAxes) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = 'rgba(148, 153, 166, 0.18)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        for (let k = 0; k < n; k += 1) {
          const a = k * wedge;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();

      // Crisp optical brass/anodized bezel ring
      ctx.save();
      ctx.strokeStyle = '#2A2F40';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, 0.45)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    drawRef.current = renderScene;
    syncSize();
    renderScene();

    const tick = (now: number) => {
      rafId = 0;
      if (document.hidden) return;
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0, Math.min(finiteOr(rawDt, 0.016), 0.05));

      if (!isReduced && propsRef.current.driftSpeed > 0) {
        simRef.current.phase += dt * propsRef.current.driftSpeed;
      }

      renderScene();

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
        renderScene();
        startLoop();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReduced = e.matches;
      if (isReduced && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      renderScene();
      startLoop();
    };

    const ro = new ResizeObserver(() => {
      syncSize();
      renderScene();
    });
    ro.observe(container);

    const localCoords = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left - simRef.current.width * 0.5,
        y: e.clientY - rect.top - simRef.current.height * 0.5,
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      const pt = localCoords(e);
      if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return;
      simRef.current.drawing = true;
      simRef.current.prevX = pt.x;
      simRef.current.prevY = pt.y;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const st = simRef.current;
      if (!st.drawing) return;
      const pt = localCoords(e);
      if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return;
      const dist = Math.hypot(pt.x - st.prevX, pt.y - st.prevY);
      if (dist < 2.2) return;

      const radius = Math.min(st.width, st.height) * 0.45;
      const rNorm = clamp(Math.hypot(pt.x, pt.y) / Math.max(radius, 1), 0, 1);

      st.strokes.push({
        x1: st.prevX,
        y1: st.prevY,
        x2: pt.x,
        y2: pt.y,
        hueShift: rNorm * 0.75,
      });
      if (st.strokes.length > 260) {
        st.strokes.shift();
      }
      st.prevX = pt.x;
      st.prevY = pt.y;
      setStrokeCount(st.strokes.length);
      renderScene();
    };

    const onPointerUp = (e: PointerEvent) => {
      simRef.current.drawing = false;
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

  const handleClear = () => {
    simRef.current.strokes = [];
    setStrokeCount(0);
    drawRef.current?.();
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.7} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Kaleidoscope Dihedral Mirror
          </span>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-[#9499A6]">
          D{safeSymmetry / 2} · {safeSymmetry}-Fold · {strokeCount} ink segs
        </span>
      </div>

      <div
        ref={containerRef}
        className="relative h-[280px] sm:h-[320px] w-full select-none overflow-hidden bg-[#0A0B0E]"
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full cursor-crosshair touch-none"
          aria-label="Interactive N-fold dihedral symmetry kaleidoscope canvas"
        />
        <div className="pointer-events-none absolute right-3 bottom-2.5 font-mono text-[10px] text-[#636875]">
          Draw inside aperture to mirror across {safeSymmetry} facets
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
          Drift {driftSpeed.toFixed(1)}x · Ribbon {ribbonWidth.toFixed(1)}px
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLocalAxes((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer"
            style={{
              borderColor: localAxes ? accentColor : '#2A2F40',
              backgroundColor: localAxes ? `${accentColor}22` : '#161922',
              color: localAxes ? '#ECEEF2' : '#9499A6',
            }}
          >
            <Eye className="h-3 w-3" strokeWidth={1.6} />
            <span>Mirror Axes</span>
          </button>

          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <Trash2 className="h-3 w-3" strokeWidth={1.6} />
            <span>Clear Ink</span>
          </button>
        </div>
      </div>
    </div>
  );
};
