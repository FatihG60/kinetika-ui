import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Waves } from 'lucide-react';

export interface LiquidSwapPlate {
  id: string;
  code: string;
  title: string;
  spec: string;
}

export interface LiquidSwapProps {
  /** Maximum horizontal sinusoidal liquid wave displacement in CSS pixels */
  displacement?: number;
  /** Transition duration between plates in milliseconds */
  durationMs?: number;
  /** Accent color for active plate borders, ripple highlights, and vector accents */
  accentColor?: string;
  /** Optional outer className */
  className?: string;
}

const PLATES: LiquidSwapPlate[] = [
  { id: 'liq-01', code: 'PLT // 01', title: 'Cantilever Observatory', spec: '46.0M TRUSS' },
  { id: 'liq-02', code: 'PLT // 02', title: 'Acoustic Wave Vault', spec: 'HARMONIC 0.6S' },
  { id: 'liq-03', code: 'PLT // 03', title: 'Helical Lattice Core', spec: '144 NODES' },
];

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

function drawLiquidPlate(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  plateIndex: number,
  accentColor: string,
  accentRgb: HexRgb,
): void {
  const palettes = [
    ['#080B12', '#101829', '#090C14'],
    ['#0A0B10', '#141726', '#090B11'],
    ['#070A10', '#0F1B2B', '#080B13'],
  ];
  const stops = palettes[plateIndex % palettes.length];
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, stops[0]);
  bg.addColorStop(0.55, stops[1]);
  bg.addColorStop(1, stops[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.5;
  const cy = height * 0.5;
  const minDim = Math.min(width, height);

  // Ambient optical glow
  const glow = ctx.createRadialGradient(cx, cy, minDim * 0.04, cx, cy, minDim * 0.66);
  glow.addColorStop(0, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.3)`);
  glow.addColorStop(0.5, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.08)`);
  glow.addColorStop(1, 'rgba(8, 11, 18, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Precision CAD grid
  const grid = Math.max(26, Math.round(minDim / 9));
  ctx.strokeStyle = '#182032';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = (width % grid) * 0.5; x < width; x += grid) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = (height % grid) * 0.5; y < height; y += grid) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  if (plateIndex === 0) {
    // Cantilever Observatory Pavilion
    const w = minDim * 0.52;
    const h = minDim * 0.24;

    ctx.fillStyle = '#151D30';
    ctx.beginPath();
    ctx.moveTo(cx, cy - h * 1.15);
    ctx.lineTo(cx + w * 0.85, cy - h * 0.3);
    ctx.lineTo(cx, cy + h * 0.52);
    ctx.lineTo(cx - w * 0.85, cy - h * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#53658D';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#0F1524';
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.85, cy - h * 0.3);
    ctx.lineTo(cx, cy + h * 0.52);
    ctx.lineTo(cx, cy + h * 1.25);
    ctx.lineTo(cx - w * 0.85, cy + h * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#364463';
    ctx.stroke();

    ctx.fillStyle = '#131A2D';
    ctx.beginPath();
    ctx.moveTo(cx + w * 0.85, cy - h * 0.3);
    ctx.lineTo(cx, cy + h * 0.52);
    ctx.lineTo(cx, cy + h * 1.25);
    ctx.lineTo(cx + w * 0.85, cy + h * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#425175';
    ctx.stroke();

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(cx, cy - h * 0.68);
    ctx.lineTo(cx + w * 0.5, cy - h * 0.16);
    ctx.lineTo(cx, cy + h * 0.34);
    ctx.lineTo(cx - w * 0.5, cy - h * 0.16);
    ctx.closePath();
    ctx.stroke();
  } else if (plateIndex === 1) {
    // Acoustic Wave Vault
    for (let i = 0; i < 6; i += 1) {
      const r = minDim * (0.14 + i * 0.065);
      ctx.strokeStyle = i === 2 ? accentColor : '#384665';
      ctx.lineWidth = i === 2 ? 2.1 : 1.15;
      if (i % 2 === 1) ctx.setLineDash([5, 5]);
      else ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(cx, cy + minDim * 0.08, r, Math.PI, 0);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    ctx.strokeStyle = '#4D5C80';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - minDim * 0.52, cy + minDim * 0.08);
    ctx.lineTo(cx + minDim * 0.52, cy + minDim * 0.08);
    ctx.stroke();

    // Harmonic waveform beneath datum
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    const span = minDim * 0.88;
    for (let i = 0; i <= 80; i += 1) {
      const t = i / 80;
      const wx = cx - span * 0.5 + t * span;
      const env = Math.sin(t * Math.PI);
      const wy = cy + minDim * 0.24 + Math.sin(t * Math.PI * 6) * minDim * 0.06 * env;
      if (i === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();
  } else {
    // Helical Lattice Core
    const rx = minDim * 0.38;
    const ry = minDim * 0.38;
    const pts: [number, number][] = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    ctx.fillStyle = '#111727';
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#4E5E84';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.strokeStyle = '#333F5C';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(pts[i][0], pts[i][1]);
      ctx.lineTo(pts[i + 3][0], pts[i + 3][1]);
      ctx.stroke();
    }

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
      const px = cx + Math.cos(a) * (rx * 0.64);
      const py = cy + Math.sin(a) * (ry * 0.64);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Framing brackets & labels
  ctx.strokeStyle = '#4B5672';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(18, 30);
  ctx.lineTo(18, 18);
  ctx.lineTo(30, 18);
  ctx.moveTo(width - 30, 18);
  ctx.lineTo(width - 18, 18);
  ctx.lineTo(width - 18, 30);
  ctx.moveTo(18, height - 30);
  ctx.lineTo(18, height - 18);
  ctx.lineTo(30, height - 18);
  ctx.moveTo(width - 30, height - 18);
  ctx.lineTo(width - 18, height - 18);
  ctx.lineTo(width - 18, height - 30);
  ctx.stroke();

  const plate = PLATES[plateIndex % PLATES.length];
  ctx.fillStyle = '#9499A6';
  ctx.font = '10px "JetBrains Mono", Consolas, monospace';
  ctx.fillText(`${plate.code} // ${plate.title.toUpperCase()}`, 28, 36);
  ctx.fillStyle = '#ECEEF2';
  ctx.fillText(plate.spec, 28, height - 26);
}

export const LiquidSwap: React.FC<LiquidSwapProps> = ({
  displacement = 36,
  durationMs = 950,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeDisp = Number.isFinite(displacement) ? Math.max(0, Math.min(120, displacement)) : 36;
  const safeDurationMs = Number.isFinite(durationMs)
    ? Math.max(200, Math.min(4000, durationMs))
    : 950;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseLabelRef = useRef<HTMLSpanElement | null>(null);

  const [activeIndex, setActiveIndex] = useState<number>(0);

  const animRef = useRef<{
    fromIdx: number;
    toIdx: number;
    progress: number;
    transitioning: boolean;
    durationSec: number;
    displacement: number;
    reducedMotion: boolean;
    wakeRender: (() => void) | null;
  }>({
    fromIdx: 0,
    toIdx: 0,
    progress: 1,
    transitioning: false,
    durationSec: safeDurationMs / 1000,
    displacement: safeDisp,
    reducedMotion: false,
    wakeRender: null,
  });

  useEffect(() => {
    animRef.current.durationSec = safeDurationMs / 1000;
  }, [safeDurationMs]);

  useEffect(() => {
    animRef.current.displacement = safeDisp;
  }, [safeDisp]);

  const swapToPlate = useCallback((nextIdx: number) => {
    const anim = animRef.current;
    const normalized = ((nextIdx % PLATES.length) + PLATES.length) % PLATES.length;
    if (normalized === anim.toIdx && !anim.transitioning) {
      // Clicking active plate advances to next plate
      const advanced = (normalized + 1) % PLATES.length;
      anim.fromIdx = anim.toIdx;
      anim.toIdx = advanced;
      anim.progress = anim.reducedMotion ? 1 : 0;
      anim.transitioning = !anim.reducedMotion;
      setActiveIndex(advanced);
      anim.wakeRender?.();
      return;
    }

    if (normalized === anim.toIdx) return;
    anim.fromIdx = anim.transitioning ? anim.toIdx : anim.toIdx;
    anim.toIdx = normalized;
    anim.progress = anim.reducedMotion ? 1 : 0;
    anim.transitioning = !anim.reducedMotion;
    setActiveIndex(normalized);
    anim.wakeRender?.();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    const buffers = PLATES.map(() => {
      const c = document.createElement('canvas');
      const cctx = c.getContext('2d', { alpha: false });
      return { canvas: c, ctx: cctx };
    });

    const accentRgb = parseHexRgb(accentColor, { r: 59, g: 130, b: 246 });

    let width = Math.max(1, container.clientWidth || 640);
    let height = Math.max(1, container.clientHeight || 320);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let rafId = 0;
    let lastTime = performance.now();
    let hidden = document.hidden;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    animRef.current.reducedMotion = mq.matches;

    const rebuildBuffers = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      buffers.forEach((buf, idx) => {
        if (!buf.ctx) return;
        buf.canvas.width = Math.floor(width * dpr);
        buf.canvas.height = Math.floor(height * dpr);
        buf.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawLiquidPlate(buf.ctx, width, height, idx, accentColor, accentRgb);
      });
    };

    const drawCurrentFrame = () => {
      const anim = animRef.current;
      const toBuf = buffers[anim.toIdx]?.canvas;
      const fromBuf = buffers[anim.fromIdx]?.canvas;
      if (!toBuf || !fromBuf) return;

      if (!anim.transitioning || anim.progress >= 1 || anim.reducedMotion) {
        ctx.drawImage(toBuf, 0, 0, toBuf.width, toBuf.height, 0, 0, width, height);
        if (phaseLabelRef.current) {
          phaseLabelRef.current.textContent = 'SETTLED // 1.00';
        }
        return;
      }

      const p = Math.max(0, Math.min(1, anim.progress));
      const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      const envelope = Math.sin(Math.PI * p);
      const amp = anim.displacement * envelope;

      ctx.fillStyle = '#080A0F';
      ctx.fillRect(0, 0, width, height);

      // Slight horizontal overscan prevents blank border tearing during peak ripple
      const overscan = (Math.abs(amp) * 2.3) / Math.max(1, width);
      const drawW = width * (1 + overscan);
      const baseLeft = -width * overscan * 0.5;

      const stripH = 2;
      for (let y = 0; y < height; y += stripH) {
        const h = Math.min(stripH, height - y);
        const yNorm = y / Math.max(1, height);
        const sy = (y / height) * fromBuf.height;
        const sh = (h / height) * fromBuf.height;

        const waveA =
          Math.sin(yNorm * 11 + p * 10) * amp +
          Math.cos(yNorm * 23 - p * 6.5) * amp * 0.28;
        const waveB =
          -Math.sin(yNorm * 11 + p * 10 + 1.05) * amp * 0.92 -
          Math.cos(yNorm * 19 + p * 7.2) * amp * 0.24;

        ctx.globalAlpha = 1 - ease;
        ctx.drawImage(
          fromBuf,
          0,
          sy,
          fromBuf.width,
          sh,
          baseLeft + waveA,
          y,
          drawW,
          h + 0.35,
        );

        ctx.globalAlpha = ease;
        ctx.drawImage(
          toBuf,
          0,
          sy,
          toBuf.width,
          sh,
          baseLeft + waveB,
          y,
          drawW,
          h + 0.35,
        );
      }
      ctx.globalAlpha = 1;

      // Subtle luminous fluid crest scan band
      const crestY = p * height;
      const bandGrad = ctx.createLinearGradient(0, crestY - 36, 0, crestY + 36);
      bandGrad.addColorStop(0, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0)`);
      bandGrad.addColorStop(
        0.5,
        `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${(envelope * 0.22).toFixed(3)})`,
      );
      bandGrad.addColorStop(1, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0)`);
      ctx.fillStyle = bandGrad;
      ctx.fillRect(0, crestY - 36, width, 72);

      if (phaseLabelRef.current) {
        phaseLabelRef.current.textContent = `RIPPLE // ${p.toFixed(2)}`;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (hidden) return;

      const anim = animRef.current;
      if (!anim.transitioning) {
        drawCurrentFrame();
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;
      anim.progress = Math.min(1, anim.progress + dt / Math.max(0.15, anim.durationSec));

      drawCurrentFrame();

      if (anim.progress >= 1) {
        anim.transitioning = false;
        anim.fromIdx = anim.toIdx;
        drawCurrentFrame();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const wakeRender = () => {
      if (rafId === 0 && !hidden) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };
    animRef.current.wakeRender = wakeRender;

    rebuildBuffers();
    drawCurrentFrame();

    const ro = new ResizeObserver(() => {
      rebuildBuffers();
      drawCurrentFrame();
    });
    ro.observe(container);

    const onVisChange = () => {
      hidden = document.hidden;
      if (!hidden && animRef.current.transitioning) {
        wakeRender();
      }
    };
    document.addEventListener('visibilitychange', onVisChange);

    const onMotionChange = (e: MediaQueryListEvent) => {
      animRef.current.reducedMotion = e.matches;
      if (e.matches && animRef.current.transitioning) {
        animRef.current.progress = 1;
        animRef.current.transitioning = false;
        drawCurrentFrame();
      }
    };
    mq.addEventListener('change', onMotionChange);

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      animRef.current.wakeRender = null;
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisChange);
      mq.removeEventListener('change', onMotionChange);
    };
  }, [accentColor]);

  const activePlate = PLATES[activeIndex] ?? PLATES[0];

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] select-none ${className}`}
    >
      {/* Top Operate Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0F1117] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <Waves className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="truncate font-mono text-[11px] font-medium text-[#ECEEF2]">
            {activePlate.code} · {activePlate.title}
          </span>
        </div>
        <span
          ref={phaseLabelRef}
          className="shrink-0 font-mono text-[10.5px] tabular-nums text-[#9499A6]"
        >
          SETTLED // 1.00
        </span>
      </div>

      {/* Canvas Viewport */}
      <div
        ref={containerRef}
        onClick={() => swapToPlate(activeIndex + 1)}
        role="button"
        tabIndex={0}
        aria-label="Swap to next architectural plate with liquid ripple"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            swapToPlate(activeIndex + 1);
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            swapToPlate(activeIndex + 1);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            swapToPlate(activeIndex - 1);
          }
        }}
        className="relative h-[320px] w-full cursor-pointer bg-[#080A0F] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#3B82F6]"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      {/* Bottom Plate Switcher Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0F1117] px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          {PLATES.map((plate, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={plate.id}
                type="button"
                onClick={() => swapToPlate(idx)}
                className={`rounded border px-2.5 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#192338] text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
                style={active ? { borderColor: accentColor } : undefined}
              >
                0{idx + 1} · {plate.title.split(' ')[0]}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => swapToPlate(activeIndex + 1)}
          className="flex items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] cursor-pointer"
        >
          <ArrowLeftRight className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
          <span>Swap Plate</span>
        </button>
      </div>
    </div>
  );
};
