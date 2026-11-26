import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Scan } from 'lucide-react';

export interface ShaderRevealCardProps {
  /** Spatial frequency of the procedural 2D FBM dissolve field */
  noiseScale?: number;
  /** Normalized width of the luminous dissolve edge frontier (0.04 - 0.28) */
  edgeWidth?: number;
  /** Dissolve sweep speed multiplier */
  revealSpeed?: number;
  /** Accent color for frontier burn glow and architectural highlights */
  accentColor?: string;
  /** Incrementing key to reset and sweep from CAD wireframe to rendered plate */
  replayKey?: number;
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

function hash2(ix: number, iy: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);

  const n00 = hash2(ix, iy);
  const n10 = hash2(ix + 1, iy);
  const n01 = hash2(ix, iy + 1);
  const n11 = hash2(ix + 1, iy + 1);

  const nx0 = n00 + (n10 - n00) * u;
  const nx1 = n01 + (n11 - n01) * u;
  return nx0 + (nx1 - nx0) * v;
}

function fbm2D(x: number, y: number): number {
  let sum = 0;
  let amp = 0.54;
  let freq = 1;
  let norm = 0;
  for (let o = 0; o < 3; o += 1) {
    sum += valueNoise2D(x * freq + o * 19.7, y * freq + o * 31.3) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.05;
  }
  return sum / norm;
}

function drawPavilionBuffer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  mode: 'wireframe' | 'rendered',
  accentColor: string,
  accentRgb: HexRgb,
): void {
  const cx = width * 0.5;
  const cy = height * 0.54;
  const minDim = Math.min(width, height);
  const cos30 = 0.8660254;
  const sin30 = 0.5;
  const scale = minDim / 360;

  const iso = (x: number, y: number, z: number): [number, number] => [
    cx + (x - y) * cos30 * scale,
    cy + (x + y) * sin30 * scale - z * scale,
  ];

  const drawPoly = (pts: [number, number][], fill: string | null, stroke: string, lw = 1.2) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  };

  if (mode === 'wireframe') {
    ctx.fillStyle = '#070A12';
    ctx.fillRect(0, 0, width, height);

    // Fine blueprint grid
    ctx.strokeStyle = '#11192B';
    ctx.lineWidth = 1;
    const step = Math.max(20, Math.round(minDim / 11));
    ctx.beginPath();
    for (let x = (width % step) * 0.5; x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = (height % step) * 0.5; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  } else {
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#090D16');
    bg.addColorStop(0.5, '#121A2B');
    bg.addColorStop(1, '#090C14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const halo = ctx.createRadialGradient(cx, cy - 30 * scale, 10, cx, cy - 20 * scale, minDim * 0.65);
    halo.addColorStop(0, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.34)`);
    halo.addColorStop(0.5, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.08)`);
    halo.addColorStop(1, 'rgba(9, 12, 20, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#192236';
    ctx.lineWidth = 1;
    const step = Math.max(20, Math.round(minDim / 11));
    ctx.beginPath();
    for (let x = (width % step) * 0.5; x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = (height % step) * 0.5; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  }

  // Isometric floor construction lines
  ctx.strokeStyle = mode === 'wireframe' ? '#1A2947' : '#202B42';
  ctx.lineWidth = 0.9;
  for (let g = -160; g <= 160; g += 40) {
    const [a1, a2] = iso(g, -130, 0);
    const [b1, b2] = iso(g, 130, 0);
    ctx.beginPath();
    ctx.moveTo(a1, a2);
    ctx.lineTo(b1, b2);
    ctx.stroke();
  }
  for (let g = -120; g <= 120; g += 40) {
    const [a1, a2] = iso(-160, g, 0);
    const [b1, b2] = iso(160, g, 0);
    ctx.beginPath();
    ctx.moveTo(a1, a2);
    ctx.lineTo(b1, b2);
    ctx.stroke();
  }

  // Tiered architectural pavilion blocks (1:1 matched coordinates across wireframe & rendered)
  const drawIsoBlock = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    topFill: string | null,
    leftFill: string | null,
    rightFill: string | null,
    stroke: string,
    lw = 1.2,
  ) => {
    const top: [number, number][] = [
      iso(x0, y0, z1),
      iso(x1, y0, z1),
      iso(x1, y1, z1),
      iso(x0, y1, z1),
    ];
    const left: [number, number][] = [
      iso(x0, y1, z1),
      iso(x1, y1, z1),
      iso(x1, y1, z0),
      iso(x0, y1, z0),
    ];
    const right: [number, number][] = [
      iso(x1, y1, z1),
      iso(x1, y0, z1),
      iso(x1, y0, z0),
      iso(x1, y1, z0),
    ];

    if (mode === 'wireframe') {
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = '#253B66';
      ctx.lineWidth = 0.85;
      const [hx0, hy0] = iso(x0, y0, z0);
      const [hx1, hy1] = iso(x0, y0, z1);
      const [hx2, hy2] = iso(x0, y1, z0);
      const [hx3, hy3] = iso(x1, y0, z0);
      ctx.beginPath();
      ctx.moveTo(hx0, hy0);
      ctx.lineTo(hx1, hy1);
      ctx.moveTo(hx0, hy0);
      ctx.lineTo(hx2, hy2);
      ctx.moveTo(hx0, hy0);
      ctx.lineTo(hx3, hy3);
      ctx.stroke();
      ctx.restore();
    }

    drawPoly(left, leftFill, stroke, lw);
    drawPoly(right, rightFill, stroke, lw);
    drawPoly(top, topFill, stroke, lw);
  };

  if (mode === 'wireframe') {
    drawIsoBlock(-125, 125, -88, 88, 0, 14, '#0A112066', '#080E1A66', '#09101E66', '#4E6FA8', 1.1);
    drawIsoBlock(-88, 88, -58, 58, 14, 78, '#0B132455', '#09101F55', '#0B122255', '#688EC9', 1.2);
    drawIsoBlock(-112, 112, -76, 76, 78, 92, '#0D172B66', '#0A112066', '#0B132466', '#7BA2E0', 1.25);
    drawIsoBlock(-68, 42, -46, 46, 92, 134, '#0E193066', '#0A122266', '#0C152866', accentColor, 1.3);
  } else {
    drawIsoBlock(-125, 125, -88, 88, 0, 14, '#1B2438', '#111726', '#151D2F', '#465678', 1.25);
    drawIsoBlock(-88, 88, -58, 58, 14, 78, '#1E2840', '#131A2C', '#182136', '#566991', 1.3);
    drawIsoBlock(-112, 112, -76, 76, 78, 92, '#24304C', '#151E32', '#1B253E', '#6E84B5', 1.35);
    drawIsoBlock(-68, 42, -46, 46, 92, 134, '#293757', '#172038', '#1F2B47', accentColor, 1.5);

    // Accent glowing rooftop skylight band
    const skylight: [number, number][] = [
      iso(-48, -28, 135),
      iso(24, -28, 135),
      iso(24, 28, 135),
      iso(-48, 28, 135),
    ];
    drawPoly(
      skylight,
      `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.28)`,
      accentColor,
      1.6,
    );
  }

  // Registration corners & spec caption
  ctx.strokeStyle = mode === 'wireframe' ? '#365184' : '#4E5B7A';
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

  ctx.fillStyle = mode === 'wireframe' ? '#6D8DC7' : '#ECEEF2';
  ctx.font = '10px "JetBrains Mono", Consolas, monospace';
  ctx.fillText(
    mode === 'wireframe' ? 'PASS 01 // CAD WIREFRAME SHELL' : 'PASS 02 // SHADED MONOLITH PLATE',
    28,
    36,
  );
  ctx.fillStyle = '#9499A6';
  ctx.fillText('DATUM +134.00 // AXONOMETRIC', 28, height - 26);
}

export const ShaderRevealCard: React.FC<ShaderRevealCardProps> = ({
  noiseScale = 5.0,
  edgeWidth = 0.12,
  revealSpeed = 1.1,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeNoiseScale = Number.isFinite(noiseScale) ? Math.max(1, Math.min(20, noiseScale)) : 5.0;
  const safeEdgeWidth = Number.isFinite(edgeWidth) ? Math.max(0.02, Math.min(0.4, edgeWidth)) : 0.12;
  const safeRevealSpeed = Number.isFinite(revealSpeed) ? Math.max(0.2, Math.min(5, revealSpeed)) : 1.1;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const statusRef = useRef<HTMLSpanElement | null>(null);

  const [lockedRevealed, setLockedRevealed] = useState<boolean>(false);

  const stateRef = useRef<{
    progress: number;
    hovered: boolean;
    locked: boolean;
    edgeWidth: number;
    revealSpeed: number;
    reducedMotion: boolean;
    wake: (() => void) | null;
  }>({
    progress: 0,
    hovered: false,
    locked: false,
    edgeWidth: safeEdgeWidth,
    revealSpeed: safeRevealSpeed,
    reducedMotion: false,
    wake: null,
  });

  useEffect(() => {
    stateRef.current.edgeWidth = safeEdgeWidth;
    stateRef.current.wake?.();
  }, [safeEdgeWidth]);

  useEffect(() => {
    stateRef.current.revealSpeed = safeRevealSpeed;
  }, [safeRevealSpeed]);

  useEffect(() => {
    stateRef.current.locked = lockedRevealed;
    stateRef.current.wake?.();
  }, [lockedRevealed]);

  // Replay trigger sweeps cleanly from 0 -> 1 whenever replayKey increments (> 0)
  const prevReplayRef = useRef<number>(replayKey);
  useEffect(() => {
    if (replayKey !== prevReplayRef.current) {
      prevReplayRef.current = replayKey;
      stateRef.current.progress = 0;
      setLockedRevealed(true);
      stateRef.current.locked = true;
      stateRef.current.wake?.();
    }
  }, [replayKey]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    const wireCanvas = document.createElement('canvas');
    const wireCtx = wireCanvas.getContext('2d', { alpha: false });
    const renderCanvas = document.createElement('canvas');
    const renderCtx = renderCanvas.getContext('2d', { alpha: false });
    const compCanvas = document.createElement('canvas');
    const compCtx = compCanvas.getContext('2d');
    const maskCanvas = document.createElement('canvas');
    const maskCtx = maskCanvas.getContext('2d');
    const edgeCanvas = document.createElement('canvas');
    const edgeCtx = edgeCanvas.getContext('2d');

    if (!wireCtx || !renderCtx || !compCtx || !maskCtx || !edgeCtx) return undefined;

    const accentRgb = parseHexRgb(accentColor, { r: 59, g: 130, b: 246 });

    let width = Math.max(1, container.clientWidth || 640);
    let height = Math.max(1, container.clientHeight || 330);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let maskW = 280;
    let maskH = 160;
    let noiseMap = new Float32Array(maskW * maskH);
    let maskImgData = maskCtx.createImageData(maskW, maskH);
    let edgeImgData = edgeCtx.createImageData(maskW, maskH);

    let rafId = 0;
    let lastTime = performance.now();
    let hidden = document.hidden;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    stateRef.current.reducedMotion = mq.matches;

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

      wireCanvas.width = Math.floor(width * dpr);
      wireCanvas.height = Math.floor(height * dpr);
      wireCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawPavilionBuffer(wireCtx, width, height, 'wireframe', accentColor, accentRgb);

      renderCanvas.width = Math.floor(width * dpr);
      renderCanvas.height = Math.floor(height * dpr);
      renderCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawPavilionBuffer(renderCtx, width, height, 'rendered', accentColor, accentRgb);

      compCanvas.width = Math.floor(width * dpr);
      compCanvas.height = Math.floor(height * dpr);
      compCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      maskW = Math.min(340, Math.max(120, Math.round(width * 0.55)));
      maskH = Math.min(220, Math.max(80, Math.round(height * 0.55)));
      maskCanvas.width = maskW;
      maskCanvas.height = maskH;
      edgeCanvas.width = maskW;
      edgeCanvas.height = maskH;

      noiseMap = new Float32Array(maskW * maskH);
      const aspect = maskW / Math.max(1, maskH);
      for (let y = 0; y < maskH; y += 1) {
        const ny = y / maskH;
        const dy = ny - 0.5;
        for (let x = 0; x < maskW; x += 1) {
          const nx = x / maskW;
          const dx = nx - 0.5;
          const radial = Math.min(1, Math.hypot(dx * 1.15, dy) * 1.35);
          const f = fbm2D(nx * safeNoiseScale * aspect, ny * safeNoiseScale);
          noiseMap[y * maskW + x] = Math.max(0, Math.min(1, f * 0.8 + radial * 0.2));
        }
      }

      maskImgData = maskCtx.createImageData(maskW, maskH);
      edgeImgData = edgeCtx.createImageData(maskW, maskH);
    };

    const drawComposite = (p: number) => {
      if (p <= 0.002) {
        ctx.drawImage(wireCanvas, 0, 0, wireCanvas.width, wireCanvas.height, 0, 0, width, height);
        if (statusRef.current) statusRef.current.textContent = 'CAD // 00%';
        return;
      }

      if (p >= 0.998) {
        ctx.drawImage(renderCanvas, 0, 0, renderCanvas.width, renderCanvas.height, 0, 0, width, height);
        if (statusRef.current) statusRef.current.textContent = 'PLATE // 100%';
        return;
      }

      const ew = stateRef.current.edgeWidth;
      const halfEw = ew * 0.5;
      const threshold = -ew + p * (1 + ew * 2);

      const mData = maskImgData.data;
      const eData = edgeImgData.data;
      const len = noiseMap.length;

      for (let i = 0; i < len; i += 1) {
        const diff = threshold - noiseMap[i];
        const idx4 = i * 4;

        let alpha = 0;
        if (diff >= halfEw) {
          alpha = 255;
        } else if (diff > -halfEw) {
          const t = (diff + halfEw) / ew;
          const smooth = t * t * (3 - 2 * t);
          alpha = Math.round(smooth * 255);
        }
        mData[idx4 + 3] = alpha;

        const absDiff = Math.abs(diff);
        if (absDiff < ew) {
          const band = 1 - absDiff / ew;
          const glow = band * band;
          const core = Math.max(0, (band - 0.55) / 0.45);
          eData[idx4] = Math.round(accentRgb.r + (236 - accentRgb.r) * core);
          eData[idx4 + 1] = Math.round(accentRgb.g + (238 - accentRgb.g) * core);
          eData[idx4 + 2] = Math.round(accentRgb.b + (242 - accentRgb.b) * core);
          eData[idx4 + 3] = Math.round(glow * 235);
        } else {
          eData[idx4 + 3] = 0;
        }
      }

      maskCtx.putImageData(maskImgData, 0, 0);
      edgeCtx.putImageData(edgeImgData, 0, 0);

      compCtx.globalCompositeOperation = 'source-over';
      compCtx.clearRect(0, 0, width, height);
      compCtx.drawImage(renderCanvas, 0, 0, renderCanvas.width, renderCanvas.height, 0, 0, width, height);
      compCtx.globalCompositeOperation = 'destination-in';
      compCtx.imageSmoothingEnabled = true;
      compCtx.drawImage(maskCanvas, 0, 0, maskW, maskH, 0, 0, width, height);
      compCtx.globalCompositeOperation = 'source-over';

      ctx.drawImage(wireCanvas, 0, 0, wireCanvas.width, wireCanvas.height, 0, 0, width, height);
      ctx.drawImage(compCanvas, 0, 0, compCanvas.width, compCanvas.height, 0, 0, width, height);
      ctx.drawImage(edgeCanvas, 0, 0, maskW, maskH, 0, 0, width, height);

      if (statusRef.current) {
        statusRef.current.textContent = `DISSOLVE // ${String(Math.round(p * 100)).padStart(2, '0')}%`;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (hidden) return;

      const st = stateRef.current;
      const target = st.hovered || st.locked ? 1 : 0;

      if (st.reducedMotion) {
        st.progress = target;
        drawComposite(st.progress);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const delta = target - st.progress;
      if (Math.abs(delta) <= 0.002) {
        st.progress = target;
        drawComposite(st.progress);
        return;
      }

      const stepAmt = Math.sign(delta) * Math.min(Math.abs(delta), dt * st.revealSpeed);
      st.progress = Math.max(0, Math.min(1, st.progress + stepAmt));
      drawComposite(st.progress);

      rafId = window.requestAnimationFrame(tick);
    };

    const wake = () => {
      if (rafId === 0 && !hidden) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };
    stateRef.current.wake = wake;

    rebuildBuffers();
    drawComposite(stateRef.current.progress);
    if (stateRef.current.hovered || stateRef.current.locked) {
      wake();
    }

    const ro = new ResizeObserver(() => {
      rebuildBuffers();
      drawComposite(stateRef.current.progress);
    });
    ro.observe(container);

    const onVisChange = () => {
      hidden = document.hidden;
      if (!hidden) wake();
    };
    document.addEventListener('visibilitychange', onVisChange);

    const onMotionChange = (e: MediaQueryListEvent) => {
      stateRef.current.reducedMotion = e.matches;
      if (e.matches) {
        stateRef.current.progress = stateRef.current.hovered || stateRef.current.locked ? 1 : 0;
        drawComposite(stateRef.current.progress);
      }
    };
    mq.addEventListener('change', onMotionChange);

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      stateRef.current.wake = null;
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisChange);
      mq.removeEventListener('change', onMotionChange);
    };
  }, [accentColor, safeNoiseScale]);

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] select-none ${className}`}
    >
      {/* Top Operate Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0F1117] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-medium text-[#ECEEF2]">
            SHADER DISSOLVE // FBM THRESHOLD
          </span>
        </div>
        <span
          ref={statusRef}
          className="font-mono text-[10.5px] tabular-nums text-[#9499A6]"
        >
          CAD // 00%
        </span>
      </div>

      {/* Dissolve Canvas Stage */}
      <div
        ref={containerRef}
        onPointerEnter={() => {
          stateRef.current.hovered = true;
          stateRef.current.wake?.();
        }}
        onPointerLeave={() => {
          stateRef.current.hovered = false;
          stateRef.current.wake?.();
        }}
        onClick={() => setLockedRevealed((prev) => !prev)}
        role="button"
        tabIndex={0}
        aria-label="Toggle organic noise dissolve between CAD wireframe and rendered plate"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setLockedRevealed((prev) => !prev);
          }
        }}
        className="relative h-[320px] w-full cursor-pointer bg-[#070A12] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#3B82F6]"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      {/* Footer Toggle Bar */}
      <div className="flex items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0F1117] px-4 py-2.5">
        <span className="font-mono text-[10.5px] text-[#636875]">
          HOVER TO PREVIEW · CLICK TO LOCK
        </span>
        <button
          type="button"
          onClick={() => setLockedRevealed((prev) => !prev)}
          className="flex items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] cursor-pointer"
        >
          <Scan className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
          <span>{lockedRevealed ? 'Revert Wireframe' : 'Dissolve Plate'}</span>
        </button>
      </div>
    </div>
  );
};
