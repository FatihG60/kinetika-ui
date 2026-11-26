import React, { useEffect, useRef, useState } from 'react';
import { Activity, Pause, Play, Sparkles } from 'lucide-react';

export type ScopeDisplayMode = 'waveform' | 'lissajous';
export type HarmonicRatio = '1:1' | '3:2' | '4:3' | '5:4';

export interface OscilloscopeMonitorProps {
  /** Dual-channel oscilloscope visualization mode */
  mode?: ScopeDisplayMode;
  /** Harmonic frequency ratio between CH1 (X) and CH2 (Y) */
  ratio?: HarmonicRatio;
  /** Signal amplitude scaling factor (0.25 to 1.0) */
  amplitude?: number;
  /** Inter-channel phase offset in degrees (0 to 360) */
  phaseDeg?: number;
  /** Phosphor persistence trail length factor (0.3 to 1.0) */
  persistence?: number;
  /** Primary phosphor trace color */
  accentColor?: string;
  /** Incrementing key that resets trace phase and triggers fresh sweep */
  replayKey?: number;
  /** Optional utility classes applied to the outer monitor bezel */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

const RATIOS: { id: HarmonicRatio; f1: number; f2: number }[] = [
  { id: '1:1', f1: 1, f2: 1 },
  { id: '3:2', f1: 3, f2: 2 },
  { id: '4:3', f1: 4, f2: 3 },
  { id: '5:4', f1: 5, f2: 4 },
];

const RATIO_MAP: Record<HarmonicRatio, { f1: number; f2: number }> = {
  '1:1': { f1: 1, f2: 1 },
  '3:2': { f1: 3, f2: 2 },
  '4:3': { f1: 4, f2: 3 },
  '5:4': { f1: 5, f2: 4 },
};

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

export const OscilloscopeMonitor: React.FC<OscilloscopeMonitorProps> = ({
  mode = 'waveform',
  ratio = '3:2',
  amplitude = 0.75,
  phaseDeg = 45,
  persistence = 0.8,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [activeMode, setActiveMode] = useState<ScopeDisplayMode>(mode);
  const [activeRatio, setActiveRatio] = useState<HarmonicRatio>(ratio);
  const [localAmp, setLocalAmp] = useState<number>(amplitude);
  const [localPhaseDeg, setLocalPhaseDeg] = useState<number>(phaseDeg);
  const [frozen, setFrozen] = useState<boolean>(false);

  useEffect(() => {
    setActiveMode(mode);
  }, [mode]);

  useEffect(() => {
    setActiveRatio(ratio);
  }, [ratio]);

  useEffect(() => {
    setLocalAmp(Math.max(0.25, Math.min(1.0, amplitude)));
  }, [amplitude]);

  useEffect(() => {
    setLocalPhaseDeg(Math.max(0, Math.min(360, phaseDeg)));
  }, [phaseDeg]);

  const safePersistence = Number.isFinite(persistence)
    ? Math.max(0.3, Math.min(1.0, persistence))
    : 0.8;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseTimeRef = useRef<number>(0);

  const configRef = useRef<{
    mode: ScopeDisplayMode;
    ratio: HarmonicRatio;
    amplitude: number;
    phaseDeg: number;
    persistence: number;
    frozen: boolean;
    accentRgb: HexRgb;
    accentHex: string;
  }>({
    mode: activeMode,
    ratio: activeRatio,
    amplitude: localAmp,
    phaseDeg: localPhaseDeg,
    persistence: safePersistence,
    frozen,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
    accentHex: accentColor,
  });

  useEffect(() => {
    configRef.current = {
      mode: activeMode,
      ratio: activeRatio,
      amplitude: localAmp,
      phaseDeg: localPhaseDeg,
      persistence: safePersistence,
      frozen,
      accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
      accentHex: accentColor,
    };
  }, [activeMode, activeRatio, localAmp, localPhaseDeg, safePersistence, frozen, accentColor]);

  useEffect(() => {
    phaseTimeRef.current = 0;
  }, [replayKey]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 560);
    let height = Math.max(1, container.clientHeight || 260);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const renderFrame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const reduced = Boolean(reducedMotionMq?.matches);
      const cfg = configRef.current;
      const { r, g, b } = cfg.accentRgb;

      if (!reduced && !cfg.frozen) {
        phaseTimeRef.current += dt;
      }
      const t = phaseTimeRef.current;

      // CRT Phosphor Glass Background
      ctx.fillStyle = '#07090D';
      ctx.fillRect(0, 0, width, height);

      // Subtle radial CRT screen illumination
      const crtGlow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        12,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.6,
      );
      crtGlow.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.06)`);
      crtGlow.addColorStop(1, 'rgba(7, 9, 13, 0)');
      ctx.fillStyle = crtGlow;
      ctx.fillRect(0, 0, width, height);

      // 10x8 Graticule Grid
      const cols = 10;
      const rows = 8;
      const midX = width * 0.5;
      const midY = height * 0.5;

      ctx.strokeStyle = 'rgba(30, 34, 48, 0.75)';
      ctx.lineWidth = 1;
      for (let c = 1; c < cols; c++) {
        const x = (c / cols) * width;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let rw = 1; rw < rows; rw++) {
        const y = (rw / rows) * height;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Center axes + subdivision ticks
      ctx.strokeStyle = 'rgba(42, 47, 64, 0.9)';
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(width, midY);
      ctx.moveTo(midX, 0);
      ctx.lineTo(midX, height);
      ctx.stroke();

      for (let i = 0; i <= 50; i++) {
        const tx = (i / 50) * width;
        ctx.beginPath();
        ctx.moveTo(tx, midY - 3);
        ctx.lineTo(tx, midY + 3);
        ctx.stroke();
      }
      for (let i = 0; i <= 40; i++) {
        const ty = (i / 40) * height;
        ctx.beginPath();
        ctx.moveTo(midX - 3, ty);
        ctx.lineTo(midX + 3, ty);
        ctx.stroke();
      }

      const { f1, f2 } = RATIO_MAP[cfg.ratio];
      const phaseRad = (cfg.phaseDeg * Math.PI) / 180;
      const trails = Math.max(1, Math.round(cfg.persistence * 5));

      if (cfg.mode === 'waveform') {
        const padX = 16;
        const plotW = Math.max(40, width - padX * 2);
        const ampPx = (height * 0.36) * cfg.amplitude;
        const ptsCount = 240;

        // Draw phosphor persistence echo passes + live trace
        for (let pass = trails - 1; pass >= 0; pass--) {
          const lagTime = t - pass * 0.045;
          const isHead = pass === 0;
          const fade = isHead ? 1 : ((trails - pass) / trails) * 0.34 * cfg.persistence;

          // CH1 Trace (Accent phosphor)
          ctx.beginPath();
          for (let i = 0; i <= ptsCount; i++) {
            const u = i / ptsCount;
            const x = padX + u * plotW;
            const theta = u * Math.PI * 4 * f1 + lagTime * 3.1;
            const harmonic = 0.14 * Math.sin(theta * 2 + lagTime * 1.4);
            const y = midY - (Math.sin(theta) + harmonic) * ampPx * 0.88;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }

          if (isHead) {
            ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.38)`;
            ctx.lineWidth = 5.5;
            ctx.stroke();

            ctx.strokeStyle = '#ECEEF2';
            ctx.lineWidth = 1.65;
            ctx.stroke();
          } else {
            ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${fade.toFixed(3)})`;
            ctx.lineWidth = 1.3;
            ctx.stroke();
          }

          // CH2 Trace (Secondary slate/cyan phosphor)
          ctx.beginPath();
          for (let i = 0; i <= ptsCount; i++) {
            const u = i / ptsCount;
            const x = padX + u * plotW;
            const theta = u * Math.PI * 4 * f2 + phaseRad + lagTime * 3.1;
            const y = midY - Math.sin(theta) * ampPx * 0.82;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }

          ctx.strokeStyle = isHead
            ? 'rgba(148, 153, 166, 0.88)'
            : `rgba(148, 153, 166, ${(fade * 0.7).toFixed(3)})`;
          ctx.lineWidth = isHead ? 1.4 : 1;
          ctx.stroke();
        }
      } else {
        // XY Lissajous Phase Scope Mode
        const radiusX = width * 0.36 * cfg.amplitude;
        const radiusY = height * 0.38 * cfg.amplitude;
        const samples = 420;
        const tailSegments = Math.round(140 + cfg.persistence * 280);
        const sweepBase = t * 1.4;

        // Full base closed Lissajous phosphor silhouette
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const theta = (i / samples) * Math.PI * 2;
          const x = midX + Math.sin(f1 * theta + phaseRad + t * 0.45) * radiusX;
          const y = midY - Math.sin(f2 * theta) * radiusY;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();

        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.22 + cfg.persistence * 0.18).toFixed(3)})`;
        ctx.lineWidth = 5;
        ctx.stroke();

        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.55 + cfg.persistence * 0.35).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // High-intensity electron beam scan arc + phosphor head
        let headX = midX;
        let headY = midY;
        const beamSpan = Math.PI * 0.9 * cfg.persistence;
        for (let i = 0; i < tailSegments; i++) {
          const frac = i / tailSegments;
          const theta0 = sweepBase + frac * beamSpan;
          const theta1 = sweepBase + ((i + 1) / tailSegments) * beamSpan;

          const x0 = midX + Math.sin(f1 * theta0 + phaseRad + t * 0.45) * radiusX;
          const y0 = midY - Math.sin(f2 * theta0) * radiusY;
          const x1 = midX + Math.sin(f1 * theta1 + phaseRad + t * 0.45) * radiusX;
          const y1 = midY - Math.sin(f2 * theta1) * radiusY;

          ctx.strokeStyle = `rgba(236, 238, 242, ${(frac * 0.92).toFixed(3)})`;
          ctx.lineWidth = 1.1 + frac * 1.4;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();

          if (i === tailSegments - 1) {
            headX = x1;
            headY = y1;
          }
        }

        const spotGrad = ctx.createRadialGradient(headX, headY, 0, headX, headY, 14);
        spotGrad.addColorStop(0, 'rgba(236, 238, 242, 0.95)');
        spotGrad.addColorStop(0.4, `rgba(${r}, ${g}, ${b}, 0.65)`);
        spotGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = spotGrad;
        ctx.beginPath();
        ctx.arc(headX, headY, 14, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const ratioSpec = RATIO_MAP[activeRatio];

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Oscilloscope Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Activity className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Dual-CH Scope // {activeMode === 'waveform' ? 'Time Domain' : 'XY Lissajous'}
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-[#9499A6]">
          <span>
            {ratioSpec.f1}:{ratioSpec.f2}
          </span>
          <span>{localPhaseDeg} deg</span>
          <span>{(localAmp * 2).toFixed(2)} Vpp</span>
        </div>
      </div>

      {/* Mode & Ratio Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0D0F15] px-4 py-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveMode('waveform')}
            className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
              activeMode === 'waveform'
                ? 'text-[#ECEEF2]'
                : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
            style={
              activeMode === 'waveform'
                ? { borderColor: accentColor, backgroundColor: `${accentColor}22` }
                : undefined
            }
          >
            <Activity className="h-3 w-3" strokeWidth={1.5} />
            <span>Waveform</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveMode('lissajous')}
            className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
              activeMode === 'lissajous'
                ? 'text-[#ECEEF2]'
                : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
            style={
              activeMode === 'lissajous'
                ? { borderColor: accentColor, backgroundColor: `${accentColor}22` }
                : undefined
            }
          >
            <Sparkles className="h-3 w-3" strokeWidth={1.5} />
            <span>XY Lissajous</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          {RATIOS.map((rItem) => {
            const active = activeRatio === rItem.id;
            return (
              <button
                key={rItem.id}
                type="button"
                onClick={() => setActiveRatio(rItem.id)}
                className={`rounded border px-2 py-0.5 font-mono text-[10.5px] tabular-nums transition-colors cursor-pointer ${
                  active
                    ? 'text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
                style={
                  active
                    ? { borderColor: accentColor, backgroundColor: `${accentColor}22` }
                    : undefined
                }
              >
                {rItem.id}
              </button>
            );
          })}
        </div>
      </div>

      {/* High-DPI CRT Screen */}
      <div ref={containerRef} className="relative h-[230px] sm:h-[260px] w-full bg-[#07090D] select-none">
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          aria-label="Dual channel phosphor oscilloscope"
        />
        <div className="pointer-events-none absolute top-2.5 left-3 flex items-center gap-2 font-mono text-[9.5px] text-[#9499A6]">
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
            CH1
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[#9499A6]" />
            CH2
          </span>
        </div>
        <div className="pointer-events-none absolute right-3 bottom-2 font-mono text-[9.5px] text-[#636875]">
          {frozen ? 'TRIG: HOLD' : 'TRIG: AUTO'}
        </div>
      </div>

      {/* Bottom Amplitude, Phase & Freeze Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 font-mono text-[11px] text-[#9499A6]">
            <span>AMP</span>
            <input
              type="range"
              min={0.25}
              max={1.0}
              step={0.05}
              value={localAmp}
              onChange={(e) => setLocalAmp(Number(e.target.value))}
              className="studio-range w-20"
              aria-label="Oscilloscope amplitude"
            />
            <span className="w-9 tabular-nums text-[#ECEEF2]">{Math.round(localAmp * 100)}%</span>
          </label>

          <label className="flex items-center gap-2 font-mono text-[11px] text-[#9499A6]">
            <span>PHASE</span>
            <input
              type="range"
              min={0}
              max={360}
              step={15}
              value={localPhaseDeg}
              onChange={(e) => setLocalPhaseDeg(Number(e.target.value))}
              className="studio-range w-20"
              aria-label="Oscilloscope phase"
            />
            <span className="w-10 tabular-nums text-[#ECEEF2]">{localPhaseDeg}d</span>
          </label>
        </div>

        <button
          type="button"
          onClick={() => setFrozen((f) => !f)}
          aria-pressed={frozen}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#3A4258] cursor-pointer"
        >
          {frozen ? (
            <Play className="h-3 w-3" strokeWidth={1.5} />
          ) : (
            <Pause className="h-3 w-3" strokeWidth={1.5} />
          )}
          <span>{frozen ? 'Resume' : 'Hold'}</span>
        </button>
      </div>
    </div>
  );
};
