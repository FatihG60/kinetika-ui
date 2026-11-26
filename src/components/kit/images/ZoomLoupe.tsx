import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Lock, Search, Unlock } from 'lucide-react';

export interface ZoomLoupeProps {
  /** Optical magnification inside the circular loupe lens */
  zoomFactor?: number;
  /** Circular loupe diameter in CSS pixels */
  loupeSize?: number;
  /** Render precision vernier crosshair reticle inside the lens */
  showCrosshair?: boolean;
  /** Accent color for lens bezel highlight, vectors, and focal annotations */
  accentColor?: string;
  /** Optional outer className */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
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

function drawTechnicalBlueprint(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  accentColor: string,
  accentRgb: HexRgb,
  magnified: boolean,
): void {
  ctx.fillStyle = '#070A12';
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.5;
  const cy = height * 0.5;
  const minDim = Math.min(width, height);

  // Ambient focal glow
  const glow = ctx.createRadialGradient(cx, cy, minDim * 0.04, cx, cy, minDim * 0.68);
  glow.addColorStop(0, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.22)`);
  glow.addColorStop(0.55, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.05)`);
  glow.addColorStop(1, 'rgba(7, 10, 18, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Minor and major CAD grid
  const majorStep = Math.max(40, Math.round(minDim / 6));
  const minorStep = majorStep / 4;

  if (magnified) {
    ctx.strokeStyle = '#0E1525';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let x = (width % minorStep) * 0.5; x < width; x += minorStep) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = (height % minorStep) * 0.5; y < height; y += minorStep) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  }

  ctx.strokeStyle = '#151E33';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (let x = (width % majorStep) * 0.5; x < width; x += majorStep) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = (height % majorStep) * 0.5; y < height; y += majorStep) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  // Concentric Vernier Azimuth Dial
  const outerR = minDim * 0.4;
  const innerR = minDim * 0.25;
  ctx.strokeStyle = '#2B3A5C';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.55)`;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(cx, cy, minDim * 0.33, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = '#43557E';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.stroke();

  // 72 vernier degree ticks around azimuth dial
  const tickCount = 72;
  for (let i = 0; i < tickCount; i += 1) {
    const isMajor = i % 6 === 0;
    if (!magnified && i % 2 !== 0) continue;
    const angle = (i / tickCount) * Math.PI * 2;
    const r0 = outerR - (isMajor ? 9 : 4.5);
    const r1 = outerR;
    ctx.strokeStyle = isMajor ? '#9499A6' : '#314166';
    ctx.lineWidth = isMajor ? 1.1 : 0.65;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
    ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
    ctx.stroke();
  }

  // Structural Suspension Cantilever Bridge / Truss Section
  const span = minDim * 0.92;
  const deckY = cy + minDim * 0.14;
  const leftX = cx - span * 0.5;
  const rightX = cx + span * 0.5;

  // Main deck beam
  ctx.fillStyle = '#11182A';
  ctx.fillRect(leftX, deckY - 5, span, 10);
  ctx.strokeStyle = '#5B709E';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(leftX, deckY - 5, span, 10);

  // Twin vertical pylons
  const pylonOffsets = [-0.24, 0.24];
  pylonOffsets.forEach((factor) => {
    const px = cx + span * factor;
    const topY = cy - minDim * 0.32;
    ctx.fillStyle = '#151E33';
    ctx.fillRect(px - 6, topY, 12, deckY - topY + 26);
    ctx.strokeStyle = '#6D84B8';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(px - 6, topY, 12, deckY - topY + 26);

    // Stay cables fanning from pylon saddle
    ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.72)`;
    ctx.lineWidth = 1;
    for (let c = -3; c <= 3; c += 1) {
      if (c === 0) continue;
      const targetX = px + c * (span * 0.068);
      ctx.beginPath();
      ctx.moveTo(px, topY + 6);
      ctx.lineTo(targetX, deckY - 5);
      ctx.stroke();

      // Gusset anchor rivet
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(targetX, deckY - 5, magnified ? 2.1 : 1.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Saddle bearing ring
    ctx.fillStyle = '#070A12';
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, topY + 6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Central Gusset Node & Precision Micro-Callouts
  ctx.fillStyle = '#0D1322';
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, minDim * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Micro bolt ring inside central gusset (ultra-crisp under 2.5x-4x loupe)
  for (let b = 0; b < 8; b += 1) {
    const a = (b / 8) * Math.PI * 2;
    const br = minDim * 0.062;
    ctx.fillStyle = '#ECEEF2';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * br, cy + Math.sin(a) * br, magnified ? 1.5 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Dimension Callouts & Fine Micro-Typography
  ctx.strokeStyle = '#3B4B6E';
  ctx.lineWidth = 0.85;
  const dimY = deckY + 26;
  ctx.beginPath();
  ctx.moveTo(leftX, dimY);
  ctx.lineTo(rightX, dimY);
  ctx.moveTo(leftX, dimY - 5);
  ctx.lineTo(leftX, dimY + 5);
  ctx.moveTo(rightX, dimY - 5);
  ctx.lineTo(rightX, dimY + 5);
  ctx.stroke();

  ctx.fillStyle = '#9499A6';
  ctx.font = '8.5px "JetBrains Mono", Consolas, monospace';
  ctx.fillText('SPAN 64.00M // CLEARANCE 18.40M', cx - 78, dimY + 13);

  ctx.fillStyle = '#68789E';
  ctx.font = '7.5px "JetBrains Mono", Consolas, monospace';
  ctx.fillText('NODE A-01 // TENSION 420 KN', cx + minDim * 0.11, cy - minDim * 0.06);
  ctx.fillText('TOL +/- 0.02MM // ISO-2768-F', cx + minDim * 0.11, cy - minDim * 0.01);

  if (magnified) {
    ctx.fillStyle = accentColor;
    ctx.font = '6px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('000 DEG', cx - 12, cy - outerR - 5);
    ctx.fillText('180 DEG', cx - 12, cy + outerR + 10);
    ctx.fillText('MICRO-DATUM CAL: 0.25MM', cx - minDim * 0.28, cy + minDim * 0.04);
  }

  // Outer drafting frame & corner crosshairs
  ctx.strokeStyle = '#3E4C6B';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(16, 28);
  ctx.lineTo(16, 16);
  ctx.lineTo(28, 16);
  ctx.moveTo(width - 28, 16);
  ctx.lineTo(width - 16, 16);
  ctx.lineTo(width - 16, 28);
  ctx.moveTo(16, height - 28);
  ctx.lineTo(16, height - 16);
  ctx.lineTo(28, height - 16);
  ctx.moveTo(width - 28, height - 16);
  ctx.lineTo(width - 16, height - 16);
  ctx.lineTo(width - 16, height - 28);
  ctx.stroke();

  ctx.fillStyle = '#9499A6';
  ctx.font = '9.5px "JetBrains Mono", Consolas, monospace';
  ctx.fillText('BLUEPRINT // CAD-ARCH-08', 24, 32);
}

export const ZoomLoupe: React.FC<ZoomLoupeProps> = ({
  zoomFactor = 2.5,
  loupeSize = 150,
  showCrosshair = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeZoom = Number.isFinite(zoomFactor) ? Math.max(1.2, Math.min(6, zoomFactor)) : 2.5;
  const safeSize = Number.isFinite(loupeSize) ? Math.max(70, Math.min(280, loupeSize)) : 150;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const telemetryRef = useRef<HTMLSpanElement | null>(null);

  const [pinned, setPinned] = useState<boolean>(false);

  const engineRef = useRef<{
    x: number;
    y: number;
    tx: number;
    ty: number;
    vx: number;
    vy: number;
    inside: boolean;
    pinned: boolean;
    zoom: number;
    size: number;
    showCrosshair: boolean;
    reducedMotion: boolean;
    width: number;
    height: number;
    wake: (() => void) | null;
  }>({
    x: 320,
    y: 160,
    tx: 320,
    ty: 160,
    vx: 0,
    vy: 0,
    inside: false,
    pinned: false,
    zoom: safeZoom,
    size: safeSize,
    showCrosshair,
    reducedMotion: false,
    width: 640,
    height: 330,
    wake: null,
  });

  useEffect(() => {
    engineRef.current.zoom = safeZoom;
    engineRef.current.wake?.();
  }, [safeZoom]);

  useEffect(() => {
    engineRef.current.size = safeSize;
    engineRef.current.wake?.();
  }, [safeSize]);

  useEffect(() => {
    engineRef.current.showCrosshair = showCrosshair;
    engineRef.current.wake?.();
  }, [showCrosshair]);

  useEffect(() => {
    engineRef.current.pinned = pinned;
    engineRef.current.wake?.();
  }, [pinned]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    const baseCanvas = document.createElement('canvas');
    const baseCtx = baseCanvas.getContext('2d', { alpha: false });
    if (!baseCtx) return undefined;

    const accentRgb = parseHexRgb(accentColor, { r: 59, g: 130, b: 246 });

    let width = Math.max(1, container.clientWidth || 640);
    let height = Math.max(1, container.clientHeight || 330);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let rafId = 0;
    let lastTime = performance.now();
    let hidden = document.hidden;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    engineRef.current.reducedMotion = mq.matches;

    const rebuildBase = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      const eng = engineRef.current;
      const firstInit = eng.width === 640 && eng.height === 330 && !eng.inside;
      eng.width = width;
      eng.height = height;
      if (firstInit || (!eng.inside && !eng.pinned)) {
        eng.tx = width * 0.5;
        eng.ty = height * 0.5;
        eng.x = eng.tx;
        eng.y = eng.ty;
      }

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      baseCanvas.width = Math.floor(width * dpr);
      baseCanvas.height = Math.floor(height * dpr);
      baseCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawTechnicalBlueprint(baseCtx, width, height, accentColor, accentRgb, false);
    };

    const drawFrame = () => {
      const eng = engineRef.current;
      ctx.drawImage(baseCanvas, 0, 0, baseCanvas.width, baseCanvas.height, 0, 0, width, height);

      const radius = eng.size * 0.5;
      const lx = Math.max(radius * 0.35, Math.min(width - radius * 0.35, eng.x));
      const ly = Math.max(radius * 0.35, Math.min(height - radius * 0.35, eng.y));

      // Outer lens drop shadow
      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, ly + 4, radius + 3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.fill();
      ctx.restore();

      // Clipped circular vector-magnified blueprint interior
      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, ly, radius, 0, Math.PI * 2);
      ctx.clip();

      ctx.save();
      ctx.translate(lx, ly);
      ctx.scale(eng.zoom, eng.zoom);
      ctx.translate(-lx, -ly);
      drawTechnicalBlueprint(ctx, width, height, accentColor, accentRgb, true);
      ctx.restore();

      // Optical glass vignette & subtle top-left specular flare
      const edgeVig = ctx.createRadialGradient(lx, ly, radius * 0.58, lx, ly, radius);
      edgeVig.addColorStop(0, 'rgba(7, 10, 18, 0)');
      edgeVig.addColorStop(1, 'rgba(5, 7, 12, 0.45)');
      ctx.fillStyle = edgeVig;
      ctx.fillRect(lx - radius, ly - radius, radius * 2, radius * 2);

      const glassHighlight = ctx.createLinearGradient(
        lx - radius * 0.7,
        ly - radius * 0.7,
        lx + radius * 0.3,
        ly + radius * 0.3,
      );
      glassHighlight.addColorStop(0, 'rgba(236, 238, 242, 0.14)');
      glassHighlight.addColorStop(0.4, 'rgba(236, 238, 242, 0)');
      ctx.fillStyle = glassHighlight;
      ctx.beginPath();
      ctx.arc(lx, ly, radius, 0, Math.PI * 2);
      ctx.fill();

      // Precision reticle crosshair inside lens
      if (eng.showCrosshair) {
        const gap = 8;
        ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.78)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lx - radius + 8, ly);
        ctx.lineTo(lx - gap, ly);
        ctx.moveTo(lx + gap, ly);
        ctx.lineTo(lx + radius - 8, ly);
        ctx.moveTo(lx, ly - radius + 8);
        ctx.lineTo(lx, ly - gap);
        ctx.moveTo(lx, ly + gap);
        ctx.lineTo(lx, ly + radius - 8);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(236, 238, 242, 0.55)';
        ctx.beginPath();
        ctx.arc(lx, ly, gap, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.arc(lx, ly, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Machined aluminum lens bezel
      ctx.strokeStyle = '#2A3145';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(lx, ly, radius + 1.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(lx, ly, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Cardinal rim ticks
      ctx.strokeStyle = '#ECEEF2';
      ctx.lineWidth = 1.2;
      for (let k = 0; k < 4; k += 1) {
        const a = (k * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(lx + Math.cos(a) * (radius - 4), ly + Math.sin(a) * (radius - 4));
        ctx.lineTo(lx + Math.cos(a) * (radius + 4), ly + Math.sin(a) * (radius + 4));
        ctx.stroke();
      }

      if (telemetryRef.current) {
        telemetryRef.current.textContent = `${eng.zoom.toFixed(2)}X · X:${Math.round(lx)} Y:${Math.round(ly)}`;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (hidden) return;

      const eng = engineRef.current;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (eng.reducedMotion) {
        eng.x = eng.tx;
        eng.y = eng.ty;
        eng.vx = 0;
        eng.vy = 0;
        drawFrame();
        return;
      }

      const stiffness = 240;
      const damping = 26;
      const ax = (eng.tx - eng.x) * stiffness - eng.vx * damping;
      const ay = (eng.ty - eng.y) * stiffness - eng.vy * damping;
      eng.vx += ax * dt;
      eng.vy += ay * dt;
      eng.x += eng.vx * dt;
      eng.y += eng.vy * dt;

      drawFrame();

      const settled =
        Math.hypot(eng.tx - eng.x, eng.ty - eng.y) < 0.15 &&
        Math.hypot(eng.vx, eng.vy) < 0.35;
      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        eng.x = eng.tx;
        eng.y = eng.ty;
        eng.vx = 0;
        eng.vy = 0;
        drawFrame();
      }
    };

    const wake = () => {
      if (rafId === 0 && !hidden) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };
    engineRef.current.wake = wake;

    rebuildBase();
    drawFrame();

    const ro = new ResizeObserver(() => {
      rebuildBase();
      drawFrame();
    });
    ro.observe(container);

    const onVisChange = () => {
      hidden = document.hidden;
      if (!hidden) wake();
    };
    document.addEventListener('visibilitychange', onVisChange);

    const onMotionChange = (e: MediaQueryListEvent) => {
      engineRef.current.reducedMotion = e.matches;
      if (e.matches) {
        engineRef.current.x = engineRef.current.tx;
        engineRef.current.y = engineRef.current.ty;
        drawFrame();
      }
    };
    mq.addEventListener('change', onMotionChange);

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      engineRef.current.wake = null;
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisChange);
      mq.removeEventListener('change', onMotionChange);
    };
  }, [accentColor]);

  const updatePointerTarget = (clientX: number, clientY: number) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const eng = engineRef.current;
    if (eng.pinned) return;
    eng.tx = Math.max(0, Math.min(rect.width, clientX - rect.left));
    eng.ty = Math.max(0, Math.min(rect.height, clientY - rect.top));
    eng.wake?.();
  };

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] select-none ${className}`}
    >
      {/* Top Operate Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0F1117] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Search className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-medium text-[#ECEEF2]">
            OPTICAL LOUPE // PRECISION BLUEPRINT
          </span>
        </div>
        <span
          ref={telemetryRef}
          className="font-mono text-[10.5px] tabular-nums text-[#9499A6]"
        >
          {safeZoom.toFixed(2)}X · X:320 Y:160
        </span>
      </div>

      {/* Loupe Canvas Viewport */}
      <div
        ref={containerRef}
        onPointerEnter={(e) => {
          engineRef.current.inside = true;
          updatePointerTarget(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          engineRef.current.inside = true;
          updatePointerTarget(e.clientX, e.clientY);
        }}
        onPointerLeave={() => {
          const eng = engineRef.current;
          eng.inside = false;
          if (!eng.pinned) {
            eng.tx = eng.width * 0.5;
            eng.ty = eng.height * 0.5;
            eng.wake?.();
          }
        }}
        onClick={(e) => {
          const container = containerRef.current;
          if (container && !pinned) {
            const rect = container.getBoundingClientRect();
            engineRef.current.tx = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
            engineRef.current.ty = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
          }
          setPinned((prev) => !prev);
        }}
        role="button"
        tabIndex={0}
        aria-label="Inspect technical blueprint with optical magnifying loupe"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setPinned((prev) => !prev);
          }
        }}
        className="relative h-[330px] w-full cursor-crosshair bg-[#070A12] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#3B82F6]"
        style={{ touchAction: 'none' }}
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      {/* Footer Status Strip */}
      <div className="flex items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0F1117] px-4 py-2.5">
        <div className="flex items-center gap-2 font-mono text-[10.5px] text-[#636875]">
          <Crosshair className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
          <span>{pinned ? 'LENS LOCKED AT COORDINATE' : 'MOVE POINTER TO INSPECT · CLICK TO LOCK'}</span>
        </div>

        <button
          type="button"
          onClick={() => setPinned((prev) => !prev)}
          className="flex items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] cursor-pointer"
        >
          {pinned ? (
            <Unlock className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
          ) : (
            <Lock className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
          )}
          <span>{pinned ? 'Unlock Lens' : 'Pin Lens'}</span>
        </button>
      </div>
    </div>
  );
};
