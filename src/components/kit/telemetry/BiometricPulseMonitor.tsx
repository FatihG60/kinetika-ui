import React, { useEffect, useRef, useState } from 'react';
import { HeartPulse, Pause, Play } from 'lucide-react';

export type BiometricPresetId = 'resting' | 'recovery' | 'sprint';

export interface BiometricPulseMonitorProps {
  /** Heart rate in beats per minute (50 to 160, step 5) */
  bpm?: number;
  /** Horizontal trace sweep speed multiplier (0.5 to 2.0) */
  sweepSpeed?: number;
  /** Displays clinical millimeter calibration grid lines */
  showGrid?: boolean;
  /** Primary Lead II ECG phosphor waveform color */
  accentColor?: string;
  /** Incrementing key to reset and pre-fill waveform sweep buffer */
  replayKey?: number;
  /** Optional utility classes applied to the outer clinical monitor */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

interface BioSample {
  ecg: number;
  pleth: number;
}

interface BioHudState {
  spo2: number;
  prMs: number;
  qrsMs: number;
  beatActive: boolean;
}

const BUFFER_LEN = 340;
const ERASE_GAP_SLOTS = 14;

const BIO_PRESETS: Array<{ id: BiometricPresetId; label: string; bpm: number }> = [
  { id: 'resting', label: 'Resting', bpm: 65 },
  { id: 'recovery', label: 'Recovery', bpm: 95 },
  { id: 'sprint', label: 'Sprint', bpm: 145 },
];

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

function sampleCardiacCycle(phase: number, bpm: number, timeSec: number): BioSample {
  const u = ((phase % 1) + 1) % 1;
  const rateScale = Math.sqrt(clamp(70 / Math.max(45, bpm), 0.42, 1.4));

  // Synthetic P-QRS-T clinical morphology
  const pWave = 0.14 * Math.exp(-(((u - 0.16) / (0.032 * rateScale)) ** 2));
  const qDip = -0.14 * Math.exp(-(((u - 0.258) / (0.009 * rateScale)) ** 2));
  const rSpike = 1.02 * Math.exp(-(((u - 0.285) / (0.011 * rateScale)) ** 2));
  const sDip = -0.29 * Math.exp(-(((u - 0.312) / (0.012 * rateScale)) ** 2));
  const tWave = 0.28 * Math.exp(-(((u - 0.475) / (0.046 * rateScale)) ** 2));
  const microDrift = 0.018 * Math.sin(timeSec * 1.9) + 0.01 * Math.cos(timeSec * 7.4);

  const ecg = pWave + qDip + rSpike + sDip + tWave + microDrift;

  // SpO2 Plethysmograph arterial wave with systolic peak & dicrotic notch
  const systolic = 0.88 * Math.exp(-(((u - 0.41) / (0.068 * rateScale)) ** 2));
  const dicrotic = 0.34 * Math.exp(-(((u - 0.58) / (0.055 * rateScale)) ** 2));
  const pleth = systolic + dicrotic - 0.28;

  return { ecg, pleth };
}

function buildSeededBuffer(bpm: number, sweepSpeed: number): {
  buffer: BioSample[];
  headIdx: number;
  phase: number;
  simTime: number;
} {
  const buffer: BioSample[] = [];
  const headIdx = Math.floor(BUFFER_LEN * 0.72);
  const totalSweepSec = 4.2 / Math.max(0.5, sweepSpeed);
  const dtPerSlot = totalSweepSec / BUFFER_LEN;
  const beatsPerSec = bpm / 60;

  let t = 0;
  for (let i = 0; i < BUFFER_LEN; i++) {
    t = i * dtPerSlot;
    buffer.push(sampleCardiacCycle(t * beatsPerSec, bpm, t));
  }

  const headTime = headIdx * dtPerSlot;
  return {
    buffer,
    headIdx,
    phase: (headTime * beatsPerSec) % 1,
    simTime: headTime,
  };
}

export const BiometricPulseMonitor: React.FC<BiometricPulseMonitorProps> = ({
  bpm = 70,
  sweepSpeed = 1.0,
  showGrid = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [localBpm, setLocalBpm] = useState<number>(() => clamp(Math.round(bpm / 5) * 5, 50, 160));
  const [paused, setPaused] = useState<boolean>(false);
  const [hud, setHud] = useState<BioHudState>({
    spo2: 98,
    prMs: 158,
    qrsMs: 84,
    beatActive: false,
  });

  useEffect(() => {
    setLocalBpm(clamp(Math.round(bpm / 5) * 5, 50, 160));
  }, [bpm]);

  const safeSweepSpeed = clamp(sweepSpeed, 0.5, 2.0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const seedInitRef = useRef(buildSeededBuffer(localBpm, safeSweepSpeed));
  const bufferRef = useRef<BioSample[]>(seedInitRef.current.buffer);
  const headPosRef = useRef<number>(seedInitRef.current.headIdx);
  const phaseRef = useRef<number>(seedInitRef.current.phase);
  const simTimeRef = useRef<number>(seedInitRef.current.simTime);
  const beatFlashRef = useRef<number>(0);
  const lastUiSyncRef = useRef<number>(0);

  const configRef = useRef<{
    bpm: number;
    sweepSpeed: number;
    showGrid: boolean;
    paused: boolean;
    accentHex: string;
    accentRgb: HexRgb;
  }>({
    bpm: localBpm,
    sweepSpeed: safeSweepSpeed,
    showGrid,
    paused,
    accentHex: accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  });

  useEffect(() => {
    configRef.current = {
      bpm: localBpm,
      sweepSpeed: safeSweepSpeed,
      showGrid,
      paused,
      accentHex: accentColor,
      accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
    };
  }, [localBpm, safeSweepSpeed, showGrid, paused, accentColor]);

  useEffect(() => {
    const fresh = buildSeededBuffer(configRef.current.bpm, configRef.current.sweepSpeed);
    bufferRef.current = fresh.buffer;
    headPosRef.current = fresh.headIdx;
    phaseRef.current = fresh.phase;
    simTimeRef.current = fresh.simTime;
    beatFlashRef.current = 0;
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

      const cfg = configRef.current;
      const reduced = Boolean(reducedMotionMq?.matches);
      const { r, g, b } = cfg.accentRgb;
      const buf = bufferRef.current;

      if (!cfg.paused && !reduced) {
        const slotsPerSec = (BUFFER_LEN / 4.2) * cfg.sweepSpeed;
        const prevHeadFloat = headPosRef.current;
        const nextHeadFloat = prevHeadFloat + slotsPerSec * dt;
        const prevSlot = Math.floor(prevHeadFloat) % BUFFER_LEN;
        const nextSlot = Math.floor(nextHeadFloat) % BUFFER_LEN;
        const steps = (nextSlot - prevSlot + BUFFER_LEN) % BUFFER_LEN;

        if (steps > 0) {
          const dtSlot = dt / steps;
          const phaseDeltaSlot = (cfg.bpm / 60) * dtSlot;
          for (let s = 1; s <= steps; s++) {
            const slotIdx = (prevSlot + s) % BUFFER_LEN;
            const prevPhase = phaseRef.current;
            const newPhase = (prevPhase + phaseDeltaSlot) % 1;
            phaseRef.current = newPhase;
            simTimeRef.current += dtSlot;

            // Detect R-peak crossing at 0.285
            if (prevPhase < 0.285 && newPhase >= 0.285) {
              beatFlashRef.current = 1.0;
            }
            buf[slotIdx] = sampleCardiacCycle(newPhase, cfg.bpm, simTimeRef.current);
          }
        }
        headPosRef.current = nextHeadFloat % BUFFER_LEN;
        beatFlashRef.current = Math.max(0, beatFlashRef.current - dt * 3.8);
      }

      const headSlot = Math.floor(headPosRef.current) % BUFFER_LEN;

      // Clinical dark screen backdrop
      ctx.fillStyle = '#07090D';
      ctx.fillRect(0, 0, width, height);

      // Clinical calibration grid
      if (cfg.showGrid) {
        const minor = 18;
        ctx.strokeStyle = 'rgba(22, 25, 34, 0.9)';
        ctx.lineWidth = 1;
        for (let x = minor; x < width; x += minor) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }
        for (let y = minor; y < height; y += minor) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }

        const major = minor * 4;
        ctx.strokeStyle = 'rgba(30, 34, 48, 0.85)';
        for (let x = major; x < width; x += major) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }
        for (let y = major; y < height; y += major) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
      }

      const ecgMidY = height * 0.36;
      const ecgScale = height * 0.25;
      const plethMidY = height * 0.77;
      const plethScale = height * 0.16;

      // Channel divider
      ctx.strokeStyle = '#1E2230';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.58);
      ctx.lineTo(width, height * 0.58);
      ctx.stroke();

      const drawTraceChannel = (
        midY: number,
        ampScale: number,
        extractor: (s: BioSample) => number,
        strokeColor: string,
        glowRgb: HexRgb,
      ) => {
        const isInEraseGap = (idx: number): boolean => {
          const forwardDist = (idx - headSlot + BUFFER_LEN) % BUFFER_LEN;
          return forwardDist > 0 && forwardDist <= ERASE_GAP_SLOTS;
        };

        // Draw segmented path skipping erase gap
        let drawing = false;
        ctx.beginPath();
        for (let i = 0; i < BUFFER_LEN; i++) {
          if (isInEraseGap(i)) {
            drawing = false;
            continue;
          }
          const x = (i / (BUFFER_LEN - 1)) * width;
          const y = midY - extractor(buf[i]) * ampScale;
          if (!drawing) {
            ctx.moveTo(x, y);
            drawing = true;
          } else {
            ctx.lineTo(x, y);
          }
        }

        // Subtle phosphor glow pass
        ctx.strokeStyle = `rgba(${glowRgb.r}, ${glowRgb.g}, ${glowRgb.b}, 0.25)`;
        ctx.lineWidth = 4.5;
        ctx.stroke();

        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.65;
        ctx.stroke();

        // Active sweep beam dot at headSlot
        const hx = (headSlot / (BUFFER_LEN - 1)) * width;
        const hy = midY - extractor(buf[headSlot]) * ampScale;
        const dotGlow = ctx.createRadialGradient(hx, hy, 0, hx, hy, 10);
        dotGlow.addColorStop(0, 'rgba(236, 238, 242, 0.95)');
        dotGlow.addColorStop(0.45, `rgba(${glowRgb.r}, ${glowRgb.g}, ${glowRgb.b}, 0.55)`);
        dotGlow.addColorStop(1, `rgba(${glowRgb.r}, ${glowRgb.g}, ${glowRgb.b}, 0)`);
        ctx.fillStyle = dotGlow;
        ctx.beginPath();
        ctx.arc(hx, hy, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(hx, hy, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = '#ECEEF2';
        ctx.fill();
      };

      drawTraceChannel(ecgMidY, ecgScale, (s) => s.ecg, cfg.accentHex, { r, g, b });
      drawTraceChannel(
        plethMidY,
        plethScale,
        (s) => s.pleth,
        '#60A5FA',
        { r: 96, g: 165, b: 250 },
      );

      // Vertical sweep erase bar guide
      const sweepX = (headSlot / (BUFFER_LEN - 1)) * width;
      ctx.strokeStyle = 'rgba(236, 238, 242, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sweepX, 0);
      ctx.lineTo(sweepX, height);
      ctx.stroke();

      // Throttled clinical metrics sync
      if (now - lastUiSyncRef.current > 80) {
        lastUiSyncRef.current = now;
        const spo2 = cfg.bpm > 130 ? 97 : cfg.bpm > 100 ? 98 : 99;
        const prMs = Math.round(166 - (cfg.bpm - 50) * 0.24);
        const qrsMs = Math.round(88 - (cfg.bpm - 50) * 0.08);
        setHud({
          spo2,
          prMs,
          qrsMs,
          beatActive: beatFlashRef.current > 0.35,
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

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Clinical Monitor Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <HeartPulse
            className="h-4 w-4 shrink-0 transition-transform"
            style={{
              color: hud.beatActive ? '#EF4444' : accentColor,
              transform: hud.beatActive ? 'scale(1.18)' : 'scale(1)',
            }}
            strokeWidth={1.6}
          />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Biometric Telemetry // ICU-02
          </span>
        </div>

        {/* Preset Pills */}
        <div className="flex items-center gap-1">
          {BIO_PRESETS.map((preset) => {
            const active = localBpm === preset.bpm;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setLocalBpm(preset.bpm)}
                className={`rounded border px-2 py-0.5 font-mono text-[10.5px] transition-colors cursor-pointer ${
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
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Monitor Area: Waveforms + Vital Readouts */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_144px] divide-y sm:divide-y-0 sm:divide-x divide-[#1E2230] bg-[#07090D]">
        <div ref={containerRef} className="relative h-[230px] sm:h-[250px] w-full select-none">
          <canvas
            ref={canvasRef}
            className="block h-full w-full"
            aria-label="Multi-lead ECG and SpO2 plethysmograph clinical monitor"
          />

          <div className="pointer-events-none absolute top-2 left-3 font-mono text-[9.5px] text-[#9499A6]">
            LEAD II · 25 mm/s
          </div>
          <div className="pointer-events-none absolute top-[61%] left-3 font-mono text-[9.5px] text-[#60A5FA]">
            PLETH · SpO2
          </div>
        </div>

        {/* Side Clinical Numeric Readouts */}
        <div className="flex sm:flex-col justify-between gap-2 bg-[#0B0D13] p-3 font-mono">
          <div>
            <div className="text-[9.5px] text-[#636875]">HEART RATE</div>
            <div
              className="mt-0.5 text-[24px] leading-none font-semibold tabular-nums"
              style={{ color: accentColor }}
            >
              {localBpm}
            </div>
            <div className="mt-0.5 text-[9.5px] text-[#9499A6]">BPM SINUS</div>
          </div>

          <div>
            <div className="text-[9.5px] text-[#636875]">OXYGEN SAT</div>
            <div className="mt-0.5 text-[20px] leading-none font-semibold tabular-nums text-[#60A5FA]">
              {hud.spo2}%
            </div>
            <div className="mt-0.5 text-[9.5px] text-[#9499A6]">PERFUSION 4.2</div>
          </div>

          <div className="hidden sm:grid grid-cols-2 gap-1.5 border-t border-[#1E2230] pt-2 text-[10px]">
            <div>
              <div className="text-[#636875]">PR</div>
              <div className="tabular-nums text-[#ECEEF2]">{hud.prMs}ms</div>
            </div>
            <div>
              <div className="text-[#636875]">QRS</div>
              <div className="tabular-nums text-[#ECEEF2]">{hud.qrsMs}ms</div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom BPM Slider & Freeze Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <label className="flex items-center gap-2 font-mono text-[11px] text-[#9499A6]">
          <span>RATE (BPM)</span>
          <input
            type="range"
            min={50}
            max={160}
            step={5}
            value={localBpm}
            onChange={(e) => setLocalBpm(Number(e.target.value))}
            className="studio-range w-28"
            aria-label="Heart rate beats per minute"
          />
          <span className="w-14 tabular-nums text-[#ECEEF2]">{localBpm} BPM</span>
        </label>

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
          <span>{paused ? 'Resume' : 'Freeze'}</span>
        </button>
      </div>
    </div>
  );
};
