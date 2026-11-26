import React, { useEffect, useId, useRef, useState } from 'react';
import { Eye, EyeOff, Layers, Pause, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';

export type PipelineNodeId = 'uv-grid' | 'wave-warp' | 'hue-grad';

export interface ShaderNodePipelineProps {
  /** Tile frequency applied by the UV Grid generator node */
  gridScale?: number;
  /** Sinusoidal domain warp amplitude applied by the Wave Warp node */
  warpAmplitude?: number;
  /** Hue rotation offset in degrees applied by the Hue Gradient node */
  hueShift?: number;
  /** Enables continuous real-time shader time evolution */
  animateShader?: boolean;
  /** Primary accent hex color for active pipeline wires and highlights */
  accentColor?: string;
  /** Incrementing key that restores all pipeline nodes to active defaults */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function finiteOr(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

function parseHexRgb(hex: string): HexRgb {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 6 || clean.length === 8) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  }
  return { r: 59, g: 130, b: 246 };
}

function hslToRgb(hDeg: number, s: number, l: number): [number, number, number] {
  const h = (((hDeg % 360) + 360) % 360) / 360;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [
    Math.round(hue2rgb(h + 1 / 3) * 255),
    Math.round(hue2rgb(h) * 255),
    Math.round(hue2rgb(h - 1 / 3) * 255),
  ];
}

export const ShaderNodePipeline: React.FC<ShaderNodePipelineProps> = ({
  gridScale = 8,
  warpAmplitude = 0.4,
  hueShift = 210,
  animateShader = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const initScale = Math.round(clamp(finiteOr(gridScale, 8), 2, 24));
  const initWarp = clamp(finiteOr(warpAmplitude, 0.4), 0, 1);
  const initHue = clamp(finiteOr(hueShift, 210), 0, 360);

  const [scale, setScale] = useState<number>(initScale);
  const [warp, setWarp] = useState<number>(initWarp);
  const [hue, setHue] = useState<number>(initHue);
  const [isAnimating, setIsAnimating] = useState<boolean>(animateShader);
  const [bypassed, setBypassed] = useState<Record<PipelineNodeId, boolean>>({
    'uv-grid': false,
    'wave-warp': false,
    'hue-grad': false,
  });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const readoutRef = useRef<HTMLSpanElement | null>(null);
  const timeRef = useRef<number>(0);
  const renderNowRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setScale(initScale);
  }, [initScale]);

  useEffect(() => {
    setWarp(initWarp);
  }, [initWarp]);

  useEffect(() => {
    setHue(initHue);
  }, [initHue]);

  useEffect(() => {
    setIsAnimating(animateShader);
  }, [animateShader]);

  useEffect(() => {
    if (replayKey > 0) {
      setScale(initScale);
      setWarp(initWarp);
      setHue(initHue);
      setIsAnimating(animateShader);
      setBypassed({
        'uv-grid': false,
        'wave-warp': false,
        'hue-grad': false,
      });
      timeRef.current = 0;
    }
  }, [replayKey, initScale, initWarp, initHue, animateShader]);

  const configRef = useRef({
    scale,
    warp,
    hue,
    isAnimating,
    bypassed,
    accentRgb: parseHexRgb(accentColor),
  });

  configRef.current = {
    scale,
    warp,
    hue,
    isAnimating,
    bypassed,
    accentRgb: parseHexRgb(accentColor),
  };

  useEffect(() => {
    renderNowRef.current?.();
  }, [scale, warp, hue, isAnimating, bypassed, accentColor]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    const bufW = 192;
    const bufH = 144;
    const offscreen = document.createElement('canvas');
    offscreen.width = bufW;
    offscreen.height = bufH;
    const offCtx = offscreen.getContext('2d');
    if (!offCtx) return undefined;
    const imgData = offCtx.createImageData(bufW, bufH);
    const data = imgData.data;

    let width = Math.max(1, container.clientWidth || 280);
    let height = Math.max(1, container.clientHeight || 220);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReduced = Boolean(motionMq?.matches);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width || container.clientWidth || 280));
      height = Math.max(1, Math.floor(rect.height || container.clientHeight || 220));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    const drawShader = (t: number) => {
      const cfg = configRef.current;
      const gridOn = !cfg.bypassed['uv-grid'];
      const warpOn = !cfg.bypassed['wave-warp'];
      const hueOn = !cfg.bypassed['hue-grad'];

      const invW = 1 / bufW;
      const invH = 1 / bufH;
      const aspect = width / Math.max(1, height);

      for (let py = 0; py < bufH; py += 1) {
        const rawV = py * invH;
        for (let px = 0; px < bufW; px += 1) {
          const rawU = px * invW;
          let u = (rawU - 0.5) * aspect + 0.5;
          let v = rawV;

          if (warpOn && cfg.warp > 0.001) {
            const wAmp = cfg.warp * 0.14;
            const du =
              Math.sin(v * 6.283 + t * 1.45) * wAmp +
              Math.cos((u + v) * 9.42 - t * 1.1) * wAmp * 0.45;
            const dv =
              Math.cos(u * 6.283 - t * 1.25) * wAmp +
              Math.sin((u - v) * 8.1 - t * 0.9) * wAmp * 0.45;
            u += du;
            v += dv;
          }

          let energy = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(u * 3.8 + v * 2.9 - t * 0.7));
          let lineFactor = 0;
          let dotFactor = 0;

          if (gridOn) {
            const gx = u * cfg.scale;
            const gy = v * cfg.scale;
            const fx = gx - Math.floor(gx);
            const fy = gy - Math.floor(gy);
            const dx = Math.min(fx, 1 - fx);
            const dy = Math.min(fy, 1 - fy);
            const edgeDist = Math.min(dx, dy);
            lineFactor = edgeDist < 0.065 ? (0.065 - edgeDist) / 0.065 : 0;

            const cx = fx - 0.5;
            const cy = fy - 0.5;
            const dCenter = Math.hypot(cx, cy);
            dotFactor = dCenter < 0.14 ? (0.14 - dCenter) / 0.14 : 0;

            const checker = ((Math.floor(gx) + Math.floor(gy)) & 1) === 0 ? 0.12 : 0.03;
            energy = clamp(energy * 0.65 + checker + lineFactor * 0.55 + dotFactor * 0.5, 0, 1);
          } else {
            const contour = Math.abs(Math.sin((u * 4.2 - v * 3.4) * Math.PI));
            const iso = contour < 0.08 ? (0.08 - contour) / 0.08 : 0;
            energy = clamp(energy * 0.75 + iso * 0.35, 0, 1);
          }

          let r = 0;
          let g = 0;
          let b = 0;

          if (hueOn) {
            const angle = cfg.hue + u * 85 - v * 55 + energy * 42;
            const [hr, hg, hb] = hslToRgb(angle, 0.74, 0.14 + energy * 0.52);
            r = hr;
            g = hg;
            b = hb;
            if (lineFactor > 0.2 || dotFactor > 0.3) {
              const boost = Math.max(lineFactor, dotFactor) * 0.42;
              r = Math.min(255, Math.round(r + (236 - r) * boost));
              g = Math.min(255, Math.round(g + (238 - g) * boost));
              b = Math.min(255, Math.round(b + (242 - b) * boost));
            }
          } else {
            const luma = Math.round(14 + energy * 205);
            r = luma;
            g = Math.round(luma * 1.02);
            b = Math.min(255, Math.round(luma * 1.06));
          }

          const idx = (py * bufW + px) * 4;
          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = 255;
        }
      }

      offCtx.putImageData(imgData, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(offscreen, 0, 0, width, height);

      // Subtle vignette frame
      ctx.strokeStyle = 'rgba(236, 238, 242, 0.06)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, width - 1, height - 1);

      if (readoutRef.current) {
        const activeCount =
          (gridOn ? 1 : 0) + (warpOn ? 1 : 0) + (hueOn ? 1 : 0);
        readoutRef.current.textContent = `${activeCount}/3 active · t=${t.toFixed(1)}s`;
      }
    };

    renderNowRef.current = () => {
      drawShader(timeRef.current);
    };

    drawShader(isReduced ? 0.6 : timeRef.current);

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(loop);
        return;
      }
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (!isReduced && configRef.current.isAnimating) {
        timeRef.current += dt;
      }
      drawShader(timeRef.current);

      if (!isReduced) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const onVis = () => {
      if (!document.hidden) lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVis);

    const onMotion = () => {
      isReduced = Boolean(motionMq?.matches);
      if (isReduced) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        drawShader(0.6);
      } else if (rafId === 0) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };
    motionMq?.addEventListener('change', onMotion);

    const ro = new ResizeObserver(() => {
      syncSize();
      drawShader(timeRef.current);
    });
    ro.observe(container);

    if (!isReduced) {
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      motionMq?.removeEventListener('change', onMotion);
    };
  }, []);

  const toggleBypass = (id: PipelineNodeId) => {
    setBypassed((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleReset = () => {
    setScale(initScale);
    setWarp(initWarp);
    setHue(initHue);
    setIsAnimating(animateShader);
    setBypassed({
      'uv-grid': false,
      'wave-warp': false,
      'hue-grad': false,
    });
    timeRef.current = 0;
  };

  const nodes: Array<{
    id: PipelineNodeId;
    title: string;
    paramLabel: string;
    valueText: string;
    min: number;
    max: number;
    step: number;
    value: number;
    onChange: (val: number) => void;
  }> = [
    {
      id: 'uv-grid',
      title: '1. UV Grid',
      paramLabel: 'Scale',
      valueText: `${scale}x`,
      min: 4,
      max: 16,
      step: 2,
      value: scale,
      onChange: (v) => setScale(Math.round(v)),
    },
    {
      id: 'wave-warp',
      title: '2. Wave Warp',
      paramLabel: 'Amp',
      valueText: warp.toFixed(1),
      min: 0,
      max: 1.0,
      step: 0.1,
      value: warp,
      onChange: (v) => setWarp(Math.round(v * 10) / 10),
    },
    {
      id: 'hue-grad',
      title: '3. Hue Gradient',
      paramLabel: 'Hue',
      valueText: `${Math.round(hue)} deg`,
      min: 0,
      max: 360,
      step: 15,
      value: hue,
      onChange: (v) => setHue(Math.round(v)),
    },
  ];

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Layers className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Shader Pipeline // Procedural Chain
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            ref={readoutRef}
            className="hidden sm:inline font-mono text-[10.5px] tabular-nums text-[#9499A6]"
          >
            3/3 active
          </span>

          <button
            type="button"
            onClick={() => setIsAnimating((p) => !p)}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
          >
            {isAnimating ? (
              <>
                <Pause className="h-3 w-3 text-[#9499A6]" strokeWidth={1.7} />
                <span>Freeze</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.7} />
                <span>Run</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Pipeline + Live Output Grid */}
      <div className="grid grid-cols-1 md:grid-cols-[1.1fr_1fr] divide-y md:divide-y-0 md:divide-x divide-[#1E2230] bg-[#0A0B0E]">
        {/* Connected Node Chain */}
        <div className="relative p-4">
          <div className="mb-2.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#636875]">
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3 w-3" strokeWidth={1.6} />
              <span>Signal Graph</span>
            </span>
            <span>Toggle bypass to inspect stage</span>
          </div>

          <div className="relative flex flex-col gap-3">
            {nodes.map((node, idx) => {
              const isBypassed = bypassed[node.id];
              const nextNode = nodes[idx + 1];
              const nextBypassed = nextNode ? bypassed[nextNode.id] : false;

              return (
                <div key={node.id} className="relative">
                  <div
                    className={`relative z-10 rounded-lg border px-3 py-2.5 transition-colors ${
                      isBypassed
                        ? 'border-dashed border-[#262A38] bg-[#0D0F15] opacity-70'
                        : 'border-[#2A2F40] bg-[#12151E]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            backgroundColor: isBypassed ? '#454A58' : accentColor,
                          }}
                        />
                        <span className="font-mono text-[11px] font-semibold text-[#ECEEF2]">
                          {node.title}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleBypass(node.id)}
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[9.5px] transition-colors cursor-pointer ${
                          isBypassed
                            ? 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                            : 'border-[#22C55E]/40 bg-[#22C55E]/10 text-[#4ADE80]'
                        }`}
                      >
                        {isBypassed ? (
                          <>
                            <EyeOff className="h-2.5 w-2.5" strokeWidth={1.7} />
                            <span>BYPASS</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-2.5 w-2.5" strokeWidth={1.7} />
                            <span>ACTIVE</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="mt-2 flex items-center gap-2.5">
                      <span className="w-10 font-mono text-[10px] text-[#9499A6]">
                        {node.paramLabel}
                      </span>
                      <input
                        type="range"
                        min={node.min}
                        max={node.max}
                        step={node.step}
                        value={node.value}
                        disabled={isBypassed}
                        onChange={(e) => node.onChange(Number(e.target.value))}
                        className="studio-range flex-1 disabled:opacity-40"
                        aria-label={`${node.title} ${node.paramLabel}`}
                      />
                      <span className="w-12 text-right font-mono text-[10.5px] tabular-nums text-[#ECEEF2]">
                        {node.valueText}
                      </span>
                    </div>
                  </div>

                  {/* Connector Wire to next stage */}
                  <div className="flex justify-center">
                    <svg
                      width="140"
                      height="14"
                      viewBox="0 0 140 14"
                      className="-my-0.5 overflow-visible"
                      aria-hidden="true"
                    >
                      <path
                        id={`pipe-${uid}-${idx}`}
                        d="M 70 0 C 70 6, 70 8, 70 14"
                        fill="none"
                        stroke={isBypassed || nextBypassed ? '#2A2F40' : accentColor}
                        strokeWidth={isBypassed || nextBypassed ? 1.4 : 2}
                        strokeDasharray={isBypassed || nextBypassed ? '3 3' : undefined}
                      />
                      <circle
                        cx={70}
                        cy={7}
                        r={2.5}
                        fill={isBypassed || nextBypassed ? '#454A58' : '#ECEEF2'}
                      />
                    </svg>
                  </div>
                </div>
              );
            })}

            {/* Final Output Wire Indicator */}
            <div className="flex items-center justify-between rounded-md border border-[#1E2230] bg-[#0F1117] px-3 py-1.5 font-mono text-[10.5px]">
              <span className="text-[#9499A6]">4. Framebuffer Output</span>
              <span className="text-[#22C55E]">STREAMING</span>
            </div>
          </div>
        </div>

        {/* Live Canvas Output */}
        <div className="flex flex-col justify-between p-4">
          <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#636875]">
            <span>Canvas Preview</span>
            <span className="tabular-nums text-[#9499A6]">192x144 shader buf</span>
          </div>

          <div
            ref={containerRef}
            className="relative h-[210px] sm:h-[246px] w-full overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E]"
          >
            <canvas
              ref={canvasRef}
              className="block h-full w-full"
              aria-label="Live procedural shader pipeline output"
            />
            <div className="pointer-events-none absolute bottom-2 left-2.5 rounded border border-[#2A2F40] bg-[#0A0B0E]/80 px-2 py-0.5 font-mono text-[9.5px] text-[#9499A6]">
              {bypassed['uv-grid'] ? 'Raw UV' : `${scale}x Grid`} ·{' '}
              {bypassed['wave-warp'] ? 'No Warp' : `Warp ${warp.toFixed(1)}`} ·{' '}
              {bypassed['hue-grad'] ? 'Mono' : `${Math.round(hue)} deg`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
