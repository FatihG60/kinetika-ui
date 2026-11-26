import React, { useEffect, useRef, useState } from 'react';
import { Activity, Pause, Play, RotateCcw, Zap } from 'lucide-react';

export interface SeismographDrumProps {
  /** Signal amplification gain multiplier (0.4 to 3.0) */
  gain?: number;
  /** Drum horizontal scroll speed multiplier (0.4 to 2.0) */
  scrollSpeed?: number;
  /** Renders RMS P/S envelope shading behind each trace */
  showEnvelope?: boolean;
  /** Primary trace accent color applied to X-axis channel */
  accentColor?: string;
  /** Incrementing key to clear peak hold and re-seed seismic history */
  replayKey?: number;
  /** Optional utility classes applied to the outer monitor bezel */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

interface QuakeBurst {
  startTime: number;
  intensity: number;
  sWaveLag: number;
}

interface SeismicSample {
  x: number;
  y: number;
  z: number;
  env: number;
}

interface SeismographHud {
  liveMag: number;
  peakMag: number;
  status: 'NOMINAL' | 'P-WAVE' | 'S-WAVE';
}

const HISTORY_LEN = 320;
const BASE_SAMPLE_RATE = 60;

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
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

function sampleWaveforms(
  t: number,
  bursts: QuakeBurst[],
  gain: number,
): SeismicSample {
  // Microseismic background tremor
  const tremorX =
    0.04 * Math.sin(t * 9.2) + 0.025 * Math.sin(t * 21.7 + 1.1) + 0.015 * Math.cos(t * 37.3);
  const tremorY =
    0.038 * Math.cos(t * 8.4 + 0.5) + 0.024 * Math.sin(t * 19.3 + 2.2) + 0.015 * Math.sin(t * 34.1);
  const tremorZ =
    0.032 * Math.sin(t * 10.6 + 1.7) + 0.02 * Math.cos(t * 24.5) + 0.014 * Math.sin(t * 41.2);

  let dx = tremorX;
  let dy = tremorY;
  let dz = tremorZ;
  let maxEnv = 0.05;

  for (let i = 0; i < bursts.length; i++) {
    const b = bursts[i];
    const age = t - b.startTime;
    if (age < 0 || age > 6.5) continue;

    // P-wave: fast arrival, higher frequency, vertical dominant
    let pEnv = 0;
    if (age < 2.2) {
      pEnv = (1 - Math.exp(-age * 16)) * Math.exp(-age * 2.4) * 0.42 * b.intensity;
      const pCarrier = Math.sin(age * 64) + 0.35 * Math.sin(age * 97 + 0.8);
      dz += pEnv * 1.15 * pCarrier;
      dx += pEnv * 0.55 * Math.sin(age * 61 + 0.4);
      dy += pEnv * 0.5 * Math.cos(age * 59 + 1.2);
    }

    // S-wave: delayed shear envelope, larger amplitude, horizontal dominant
    let sEnv = 0;
    if (age >= b.sWaveLag) {
      const sAge = age - b.sWaveLag;
      sEnv = (1 - Math.exp(-sAge * 9)) * Math.exp(-sAge * 1.05) * 0.95 * b.intensity;
      const sCarrierX = Math.sin(sAge * 27) + 0.45 * Math.sin(sAge * 43 + 0.9);
      const sCarrierY = Math.cos(sAge * 25 + 0.7) + 0.4 * Math.sin(sAge * 39 + 1.8);
      const sCarrierZ = Math.sin(sAge * 29 + 1.4) + 0.35 * Math.cos(sAge * 46);
      dx += sEnv * 1.08 * sCarrierX;
      dy += sEnv * 0.98 * sCarrierY;
      dz += sEnv * 0.62 * sCarrierZ;
    }

    maxEnv = Math.max(maxEnv, pEnv + sEnv);
  }

  return {
    x: clamp(dx * gain, -1.35, 1.35),
    y: clamp(dy * gain, -1.35, 1.35),
    z: clamp(dz * gain, -1.35, 1.35),
    env: clamp(maxEnv * gain, 0.04, 1.25),
  };
}

function buildInitialHistory(gain: number): {
  samples: SeismicSample[];
  bursts: QuakeBurst[];
  simTime: number;
  peakMag: number;
} {
  const simTime = 5.4;
  const bursts: QuakeBurst[] = [
    { startTime: 2.8, intensity: 0.72, sWaveLag: 0.72 },
  ];
  const samples: SeismicSample[] = [];
  const stepSec = 1 / BASE_SAMPLE_RATE;

  for (let i = HISTORY_LEN - 1; i >= 0; i--) {
    const t = simTime - i * stepSec;
    samples.push(sampleWaveforms(t, bursts, gain));
  }

  return { samples, bursts, simTime, peakMag: 4.3 };
}

function amplitudeToMagnitude(amp: number): number {
  return clamp(1.1 + Math.log10(1 + amp * 15) * 4.2, 1.1, 7.6);
}

export const SeismographDrum: React.FC<SeismographDrumProps> = ({
  gain = 1.2,
  scrollSpeed = 1.0,
  showEnvelope = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [localGain, setLocalGain] = useState<number>(() => clamp(gain, 0.4, 3.0));
  const [paused, setPaused] = useState<boolean>(false);
  const [hud, setHud] = useState<SeismographHud>({
    liveMag: 1.8,
    peakMag: 4.3,
    status: 'NOMINAL',
  });

  useEffect(() => {
    setLocalGain(clamp(gain, 0.4, 3.0));
  }, [gain]);

  const safeScrollSpeed = clamp(scrollSpeed, 0.4, 2.0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const initialRef = useRef(buildInitialHistory(localGain));
  const samplesRef = useRef<SeismicSample[]>(initialRef.current.samples);
  const burstsRef = useRef<QuakeBurst[]>(initialRef.current.bursts);
  const simTimeRef = useRef<number>(initialRef.current.simTime);
  const sampleAccumRef = useRef<number>(0);
  const peakMagRef = useRef<number>(initialRef.current.peakMag);
  const lastUiSyncRef = useRef<number>(0);

  const configRef = useRef<{
    gain: number;
    scrollSpeed: number;
    showEnvelope: boolean;
    paused: boolean;
    accentHex: string;
    accentRgb: HexRgb;
  }>({
    gain: localGain,
    scrollSpeed: safeScrollSpeed,
    showEnvelope,
    paused,
    accentHex: accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  });

  useEffect(() => {
    configRef.current = {
      gain: localGain,
      scrollSpeed: safeScrollSpeed,
      showEnvelope,
      paused,
      accentHex: accentColor,
      accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
    };
  }, [localGain, safeScrollSpeed, showEnvelope, paused, accentColor]);

  useEffect(() => {
    const fresh = buildInitialHistory(configRef.current.gain);
    samplesRef.current = fresh.samples;
    burstsRef.current = fresh.bursts;
    simTimeRef.current = fresh.simTime;
    sampleAccumRef.current = 0;
    peakMagRef.current = fresh.peakMag;
    setHud({ liveMag: 1.8, peakMag: fresh.peakMag, status: 'NOMINAL' });
  }, [replayKey]);

  const triggerQuake = (intensity = 1.05) => {
    const t = simTimeRef.current;
    burstsRef.current = [
      ...burstsRef.current.filter((b) => t - b.startTime < 6.5),
      {
        startTime: t,
        intensity,
        sWaveLag: 0.72,
      },
    ];
    if (paused) setPaused(false);
  };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 560);
    let height = Math.max(1, container.clientHeight || 280);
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

      const cfg = configRef.current;
      const reduced = Boolean(reducedMotionMq?.matches);

      if (!cfg.paused && !reduced) {
        const stepSec = 1 / BASE_SAMPLE_RATE;
        sampleAccumRef.current += dt * cfg.scrollSpeed;
        let steps = 0;
        while (sampleAccumRef.current >= stepSec && steps < 6) {
          sampleAccumRef.current -= stepSec;
          simTimeRef.current += stepSec;
          const next = sampleWaveforms(simTimeRef.current, burstsRef.current, cfg.gain);
          samplesRef.current.push(next);
          if (samplesRef.current.length > HISTORY_LEN) {
            samplesRef.current.shift();
          }
          steps++;
        }
        burstsRef.current = burstsRef.current.filter((b) => simTimeRef.current - b.startTime < 6.5);
      }

      const samples = samplesRef.current;
      const { r, g, b } = cfg.accentRgb;

      // Dark Paper / Drum Backdrop
      ctx.fillStyle = '#07090D';
      ctx.fillRect(0, 0, width, height);

      // Vertical timing grid lines
      const cols = 12;
      ctx.strokeStyle = 'rgba(30, 34, 48, 0.72)';
      ctx.lineWidth = 1;
      for (let c = 1; c < cols; c++) {
        const x = (c / cols) * width;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      const laneHeight = height / 3;
      const padLeft = 58;
      const padRight = 14;
      const plotW = Math.max(40, width - padLeft - padRight);
      const channels: Array<{
        key: 'x' | 'y' | 'z';
        label: string;
        sub: string;
        stroke: string;
        rgb: HexRgb;
      }> = [
        { key: 'x', label: 'CH-X', sub: 'E-W', stroke: cfg.accentHex, rgb: { r, g, b } },
        { key: 'y', label: 'CH-Y', sub: 'N-S', stroke: '#60A5FA', rgb: { r: 96, g: 165, b: 250 } },
        { key: 'z', label: 'CH-Z', sub: 'VERT', stroke: '#22C55E', rgb: { r: 34, g: 197, b: 94 } },
      ];

      let instantMaxAmp = 0;

      for (let ch = 0; ch < 3; ch++) {
        const channel = channels[ch];
        const midY = laneHeight * ch + laneHeight * 0.5;
        const ampScale = laneHeight * 0.38;

        // Lane separator & center zero datum line
        if (ch > 0) {
          ctx.strokeStyle = 'rgba(30, 34, 48, 0.95)';
          ctx.beginPath();
          ctx.moveTo(0, laneHeight * ch);
          ctx.lineTo(width, laneHeight * ch);
          ctx.stroke();
        }

        ctx.strokeStyle = 'rgba(42, 47, 64, 0.55)';
        ctx.beginPath();
        ctx.moveTo(padLeft, midY);
        ctx.lineTo(width - padRight, midY);
        ctx.stroke();

        // Channel Tag
        ctx.font = '600 10.5px "JetBrains Mono", monospace';
        ctx.fillStyle = channel.stroke;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(channel.label, 12, midY - 7);
        ctx.font = '9px "JetBrains Mono", monospace';
        ctx.fillStyle = '#636875';
        ctx.fillText(channel.sub, 12, midY + 7);

        if (samples.length < 2) continue;

        // Optional RMS Envelope Ribbon
        if (cfg.showEnvelope) {
          ctx.beginPath();
          for (let i = 0; i < samples.length; i++) {
            const px = padLeft + (i / (samples.length - 1)) * plotW;
            const py = midY - samples[i].env * ampScale * 0.72;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          for (let i = samples.length - 1; i >= 0; i--) {
            const px = padLeft + (i / (samples.length - 1)) * plotW;
            const py = midY + samples[i].env * ampScale * 0.72;
            ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fillStyle = `rgba(${channel.rgb.r}, ${channel.rgb.g}, ${channel.rgb.b}, 0.08)`;
          ctx.fill();
        }

        // Waveform Trace
        ctx.beginPath();
        for (let i = 0; i < samples.length; i++) {
          const val = samples[i][channel.key];
          if (i >= samples.length - 18) {
            instantMaxAmp = Math.max(instantMaxAmp, Math.abs(val));
          }
          const px = padLeft + (i / (samples.length - 1)) * plotW;
          const py = midY - clamp(val, -1.15, 1.15) * ampScale;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = channel.stroke;
        ctx.lineWidth = 1.45;
        ctx.stroke();

        // Active Stylus Needle Dot at right edge
        const lastVal = samples[samples.length - 1][channel.key];
        const tipX = padLeft + plotW;
        const tipY = midY - clamp(lastVal, -1.15, 1.15) * ampScale;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ECEEF2';
        ctx.fill();
      }

      // Compute live magnitude & sync UI at ~10 Hz
      const liveMag = amplitudeToMagnitude(instantMaxAmp);
      if (liveMag > peakMagRef.current) {
        peakMagRef.current = liveMag;
      }

      if (now - lastUiSyncRef.current > 95) {
        lastUiSyncRef.current = now;
        const t = simTimeRef.current;
        let status: SeismographHud['status'] = 'NOMINAL';
        for (const b of burstsRef.current) {
          const age = t - b.startTime;
          if (age >= b.sWaveLag && age < 4.2) {
            status = 'S-WAVE';
            break;
          }
          if (age >= 0 && age < b.sWaveLag) {
            status = 'P-WAVE';
          }
        }
        setHud({
          liveMag: Math.round(liveMag * 10) / 10,
          peakMag: Math.round(peakMagRef.current * 10) / 10,
          status,
        });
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

  const statusStyle =
    hud.status === 'S-WAVE'
      ? {
          borderColor: 'rgba(239, 68, 68, 0.45)',
          backgroundColor: 'rgba(239, 68, 68, 0.14)',
          color: '#F87171',
        }
      : hud.status === 'P-WAVE'
        ? {
            borderColor: 'rgba(245, 158, 11, 0.45)',
            backgroundColor: 'rgba(245, 158, 11, 0.14)',
            color: '#FBBF24',
          }
        : {
            borderColor: 'rgba(34, 197, 94, 0.35)',
            backgroundColor: 'rgba(34, 197, 94, 0.1)',
            color: '#22C55E',
          };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Seismograph Telemetry Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Activity className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Triaxial Seismograph // STA-04
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
          <span className="text-[#9499A6]">
            LIVE <strong className="font-semibold text-[#ECEEF2]">M {hud.liveMag.toFixed(1)}</strong>
          </span>
          <span className="text-[#9499A6]">
            PEAK <strong className="font-semibold text-[#F59E0B]">M {hud.peakMag.toFixed(1)}</strong>
          </span>
          <span className="rounded border px-1.5 py-0.5 text-[10px]" style={statusStyle}>
            {hud.status}
          </span>
        </div>
      </div>

      {/* 3-Channel Drum Canvas */}
      <div ref={containerRef} className="relative h-[260px] sm:h-[290px] w-full bg-[#07090D] select-none">
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          aria-label="Three-channel X Y Z scrolling seismograph waveform monitor"
        />
        <div className="pointer-events-none absolute right-3 bottom-2 font-mono text-[9.5px] text-[#636875]">
          60 SPS · GAIN {localGain.toFixed(1)}x · SPEED {safeScrollSpeed.toFixed(1)}x
        </div>
      </div>

      {/* Bottom Gain, Quake Trigger & Freeze Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => triggerQuake(1.05)}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#3B82F6]/60 bg-[#3B82F6]/15 px-3 font-mono text-[11px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#3B82F6]/25 cursor-pointer"
          >
            <Zap className="h-3 w-3 text-[#60A5FA]" strokeWidth={1.6} />
            <span>Trigger Quake</span>
          </button>

          <label className="flex items-center gap-2 font-mono text-[11px] text-[#9499A6]">
            <span>GAIN</span>
            <input
              type="range"
              min={0.4}
              max={3.0}
              step={0.2}
              value={localGain}
              onChange={(e) => setLocalGain(Number(e.target.value))}
              className="studio-range w-24"
              aria-label="Seismograph gain sensitivity"
            />
            <span className="w-10 tabular-nums text-[#ECEEF2]">{localGain.toFixed(1)}x</span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              peakMagRef.current = hud.liveMag;
              setHud((prev) => ({ ...prev, peakMag: prev.liveMag }));
            }}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#3A4258] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
            <span>Reset Peak</span>
          </button>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#3A4258] cursor-pointer"
          >
            {paused ? (
              <Play className="h-3 w-3" strokeWidth={1.5} />
            ) : (
              <Pause className="h-3 w-3" strokeWidth={1.5} />
            )}
            <span>{paused ? 'Live' : 'Freeze'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
