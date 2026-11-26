import React, { useEffect, useRef, useState } from 'react';
import { Activity, Pause, Play, Radio, Waves, Zap } from 'lucide-react';

export type VuWaveformId = 'program' | 'sine-1khz' | 'pulse-burst' | 'pink-noise';

export interface AnalogVuConsoleProps {
  /** Synthetic test signal waveform driving L/R VU ballistics */
  waveform?: VuWaveformId;
  /** Input trim gain multiplier driving needle excursion */
  inputDrive?: number;
  /** Second-order spring needle damping ratio (lower = bouncier overshoot) */
  damping?: number;
  /** Warm tungsten dial backlight lamp intensity */
  backlight?: number;
  /** Primary highlight color for active waveform selector */
  accentColor?: string;
  /** Incrementing key that resets peak LED hold and phase */
  replayKey?: number;
  /** Optional utility classes applied to the outer rack unit */
  className?: string;
}

interface ChannelPhysics {
  pos: number; // normalized [0..1.18] along arc (-20 dB .. +3 dB)
  vel: number;
  peakLed: number; // [0..1]
  dbDisplay: number;
}

const WAVEFORM_OPTIONS: {
  id: VuWaveformId;
  label: string;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'program', label: 'Program', icon: Activity },
  { id: 'sine-1khz', label: '1kHz Cal', icon: Radio },
  { id: 'pulse-burst', label: 'Transients', icon: Zap },
  { id: 'pink-noise', label: 'Tape Noise', icon: Waves },
];

const DB_MARKS: { db: number; label: string; norm: number }[] = [
  { db: -20, label: '-20', norm: 0.04 },
  { db: -10, label: '-10', norm: 0.22 },
  { db: -7, label: '-7', norm: 0.34 },
  { db: -5, label: '-5', norm: 0.45 },
  { db: -3, label: '-3', norm: 0.57 },
  { db: -2, label: '-2', norm: 0.64 },
  { db: -1, label: '-1', norm: 0.71 },
  { db: 0, label: '0', norm: 0.78 },
  { db: 1, label: '+1', norm: 0.85 },
  { db: 2, label: '+2', norm: 0.92 },
  { db: 3, label: '+3', norm: 1.0 },
];

function computeSignalDb(waveform: VuWaveformId, timeSec: number, channel: 0 | 1): number {
  const phaseOffset = channel === 0 ? 0 : 1.15;
  const t = timeSec + phaseOffset;

  if (waveform === 'sine-1khz') {
    const drift = Math.sin(timeSec * 1.4 + channel * 0.6) * 0.35;
    return 0.0 + drift;
  }

  if (waveform === 'pulse-burst') {
    const period = 1.65;
    const localT = (timeSec + channel * 0.22) % period;
    const hit = localT < 0.18 ? Math.sin((localT / 0.18) * Math.PI) : 0;
    const decay = Math.exp(-localT * 3.1) * 0.45;
    const level = Math.min(1.15, 0.18 + hit * 0.92 + decay * 0.35);
    return -18 + level * 21.5;
  }

  if (waveform === 'pink-noise') {
    const a = Math.sin(t * 7.3) * 0.35;
    const b = Math.sin(t * 17.9 + 1.2) * 0.25;
    const c = Math.sin(t * 31.1 + 2.4) * 0.15;
    return -6.5 + (a + b + c) * 4.2;
  }

  // 'program': dynamic stereo mix envelope
  const beat = Math.pow(Math.max(0, Math.sin(t * 3.2)), 4);
  const swell = Math.sin(t * 1.15) * 0.5 + 0.5;
  const detail = Math.sin(t * 8.7 + channel * 1.7) * 0.22;
  const linear = 0.25 + beat * 0.52 + swell * 0.24 + detail;
  return -16 + Math.max(0, Math.min(1.15, linear)) * 18.8;
}

function dbToNorm(db: number): number {
  const clamped = Math.max(-22, Math.min(4.2, db));
  // Smooth piecewise curve matching classic VU log compression (-20..0 = 0..0.78, 0..+3 = 0.78..1.0)
  if (clamped <= 0) {
    const u = Math.max(0, (clamped + 20) / 20);
    return 0.04 + Math.pow(u, 1.38) * 0.74;
  }
  return 0.78 + (clamped / 3) * 0.22;
}

export const AnalogVuConsole: React.FC<AnalogVuConsoleProps> = ({
  waveform = 'program',
  inputDrive = 1.0,
  damping = 0.7,
  backlight = 0.8,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [activeWave, setActiveWave] = useState<VuWaveformId>(waveform);
  const [signalActive, setSignalActive] = useState<boolean>(true);
  const [readout, setReadout] = useState<{ left: string; right: string }>({
    left: '-4.2',
    right: '-5.1',
  });

  useEffect(() => {
    setActiveWave(waveform);
  }, [waveform]);

  const safeDrive = Number.isFinite(inputDrive) ? Math.max(0.4, Math.min(1.8, inputDrive)) : 1.0;
  const safeDamping = Number.isFinite(damping) ? Math.max(0.35, Math.min(1.1, damping)) : 0.7;
  const safeBacklight = Number.isFinite(backlight) ? Math.max(0.15, Math.min(1.0, backlight)) : 0.8;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeRef = useRef<number>(0);
  const channelsRef = useRef<[ChannelPhysics, ChannelPhysics]>([
    { pos: 0.2, vel: 0, peakLed: 0, dbDisplay: -10 },
    { pos: 0.2, vel: 0, peakLed: 0, dbDisplay: -10 },
  ]);

  const configRef = useRef<{
    waveform: VuWaveformId;
    drive: number;
    damping: number;
    backlight: number;
    signalActive: boolean;
  }>({
    waveform: activeWave,
    drive: safeDrive,
    damping: safeDamping,
    backlight: safeBacklight,
    signalActive,
  });

  useEffect(() => {
    configRef.current = {
      waveform: activeWave,
      drive: safeDrive,
      damping: safeDamping,
      backlight: safeBacklight,
      signalActive,
    };
  }, [activeWave, safeDrive, safeDamping, safeBacklight, signalActive]);

  const prevReplayRef = useRef<number>(replayKey);
  useEffect(() => {
    if (replayKey !== prevReplayRef.current) {
      prevReplayRef.current = replayKey;
      timeRef.current = 0;
      channelsRef.current[0] = { pos: 0.04, vel: 0, peakLed: 0, dbDisplay: -20 };
      channelsRef.current[1] = { pos: 0.04, vel: 0, peakLed: 0, dbDisplay: -20 };
    }
  }, [replayKey]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 600);
    let height = Math.max(1, container.clientHeight || 220);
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
    let lastUiUpdate = 0;

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const drawMeterWindow = (
      x: number,
      y: number,
      w: number,
      h: number,
      label: string,
      chState: ChannelPhysics,
      lampPower: number
    ) => {
      ctx.save();

      // Recessed Bakelite Bezel
      ctx.fillStyle = '#08090C';
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();
      ctx.strokeStyle = '#2A2F40';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Inner Warm Incandescent Backlit Window
      const pad = 7;
      const ix = x + pad;
      const iy = y + pad;
      const iw = w - pad * 2;
      const ih = h - pad * 2;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(ix, iy, iw, ih, 5);
      ctx.clip();

      const pivotX = ix + iw * 0.5;
      const pivotY = iy + ih * 1.08;

      const bgGrad = ctx.createRadialGradient(
        pivotX,
        iy + ih * 0.62,
        ih * 0.08,
        pivotX,
        iy + ih * 0.55,
        iw * 0.72
      );
      const warmCenterR = Math.round(28 + 38 * lampPower);
      const warmCenterG = Math.round(22 + 25 * lampPower);
      const warmCenterB = Math.round(16 + 10 * lampPower);
      bgGrad.addColorStop(0, `rgb(${warmCenterR}, ${warmCenterG}, ${warmCenterB})`);
      bgGrad.addColorStop(0.65, `rgb(${Math.round(18 + 14 * lampPower)}, ${Math.round(16 + 10 * lampPower)}, 14)`);
      bgGrad.addColorStop(1, '#0D0F14');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(ix, iy, iw, ih);

      // Arc geometry (-44 deg to +44 deg from straight up)
      const arcRadius = Math.min(iw * 0.54, ih * 0.92);
      const startDeg = -132;
      const endDeg = -48;
      const spanDeg = endDeg - startDeg;

      const normToRad = (n: number) => {
        const clamped = Math.max(-0.02, Math.min(1.06, n));
        return ((startDeg + clamped * spanDeg) * Math.PI) / 180;
      };

      // Base VU dB Arc (-20 to 0)
      const zeroRad = normToRad(0.78);
      const minRad = normToRad(0.04);
      const maxRad = normToRad(1.0);

      ctx.strokeStyle = `rgba(235, 200, 145, ${0.42 + 0.35 * lampPower})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, arcRadius, minRad, zeroRad);
      ctx.stroke();

      // Overload Red Arc (0 to +3 dB)
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, arcRadius, zeroRad, maxRad);
      ctx.stroke();

      // Scale Ticks & Labels
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${Math.max(8, Math.round(iw * 0.036))}px var(--font-mono), monospace`;

      for (const mark of DB_MARKS) {
        const rad = normToRad(mark.norm);
        const isRed = mark.db > 0;
        const innerR = arcRadius - 7;
        const outerR = arcRadius + (mark.db === 0 ? 5 : 2.5);

        ctx.strokeStyle = isRed
          ? '#EF4444'
          : `rgba(236, 224, 198, ${0.55 + 0.3 * lampPower})`;
        ctx.lineWidth = mark.db === 0 ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.moveTo(pivotX + Math.cos(rad) * innerR, pivotY + Math.sin(rad) * innerR);
        ctx.lineTo(pivotX + Math.cos(rad) * outerR, pivotY + Math.sin(rad) * outerR);
        ctx.stroke();

        const labelR = arcRadius - 17;
        ctx.fillStyle = isRed
          ? '#F87171'
          : `rgba(236, 224, 198, ${0.65 + 0.3 * lampPower})`;
        ctx.fillText(
          mark.label,
          pivotX + Math.cos(rad) * labelR,
          pivotY + Math.sin(rad) * labelR
        );
      }

      // Channel & "VU" Badge
      ctx.fillStyle = `rgba(236, 224, 198, ${0.48 + 0.32 * lampPower})`;
      ctx.font = `700 ${Math.max(10, Math.round(iw * 0.052))}px var(--font-mono), monospace`;
      ctx.fillText('VU', pivotX, iy + ih * 0.58);

      ctx.fillStyle = '#9499A6';
      ctx.font = `600 ${Math.max(9, Math.round(iw * 0.038))}px var(--font-mono), monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(label, ix + 10, iy + 14);

      // Peak Overload LED in Top-Right Corner
      const ledX = ix + iw - 14;
      const ledY = iy + 14;
      const ledGlow = chState.peakLed;
      if (ledGlow > 0.05) {
        const bloom = ctx.createRadialGradient(ledX, ledY, 1, ledX, ledY, 14);
        bloom.addColorStop(0, `rgba(239, 68, 68, ${0.75 * ledGlow})`);
        bloom.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = bloom;
        ctx.beginPath();
        ctx.arc(ledX, ledY, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = ledGlow > 0.15 ? `rgba(239, 68, 68, ${0.4 + 0.6 * ledGlow})` : '#2A181A';
      ctx.beginPath();
      ctx.arc(ledX, ledY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3B2428';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#636875';
      ctx.textAlign = 'right';
      ctx.font = `600 ${Math.max(8, Math.round(iw * 0.03))}px var(--font-mono), monospace`;
      ctx.fillText('PEAK', ledX - 8, ledY);

      // Ballistic Needle Drop Shadow
      const needleRad = normToRad(chState.pos);
      const needleLen = arcRadius + 4;
      const tipX = pivotX + Math.cos(needleRad) * needleLen;
      const tipY = pivotY + Math.sin(needleRad) * needleLen;

      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pivotX + 2, pivotY + 3);
      ctx.lineTo(tipX + 2, tipY + 3);
      ctx.stroke();

      // Main Tapered Ballistic Needle
      ctx.strokeStyle = '#ECEEF2';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Red Needle Tip Accent
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(
        pivotX + Math.cos(needleRad) * (needleLen - 14),
        pivotY + Math.sin(needleRad) * (needleLen - 14)
      );
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Pivot Cap Housing
      ctx.fillStyle = '#181C26';
      ctx.beginPath();
      ctx.arc(pivotX, iy + ih - 2, 16, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = '#363D52';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Subtle Curved Glass Reflection
      const glassGrad = ctx.createLinearGradient(ix, iy, ix, iy + ih * 0.4);
      glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.07)');
      glassGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
      ctx.fillStyle = glassGrad;
      ctx.fillRect(ix, iy, iw, ih * 0.4);

      ctx.restore();
      ctx.restore();
    };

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

      if (cfg.signalActive && !reduced) {
        timeRef.current += dt;
      }

      // Update L/R second-order ballistic spring physics (sub-stepped for stability)
      const omegaN = 18.5;
      const zeta = cfg.damping;
      const subSteps = 3;
      const subDt = dt / subSteps;

      for (let ch = 0 as 0 | 1; ch < 2; ch = (ch + 1) as 0 | 1) {
        const state = channelsRef.current[ch];
        const rawDb = cfg.signalActive
          ? computeSignalDb(cfg.waveform, timeRef.current, ch) + (cfg.drive - 1.0) * 10
          : -24;
        const targetNorm = cfg.signalActive ? dbToNorm(rawDb) : 0.0;

        if (reduced) {
          state.pos = cfg.signalActive ? dbToNorm((cfg.drive - 1.0) * 6 - 3) : 0.04;
          state.vel = 0;
          state.peakLed = rawDb >= 0.5 && cfg.signalActive ? 1 : 0;
          state.dbDisplay = cfg.signalActive ? (cfg.drive - 1.0) * 6 - 3 : -20;
        } else {
          for (let s = 0; s < subSteps; s++) {
            const accel = omegaN * omegaN * (targetNorm - state.pos) - 2 * zeta * omegaN * state.vel;
            state.vel += accel * subDt;
            state.pos += state.vel * subDt;
            if (state.pos < 0) {
              state.pos = 0;
              state.vel *= -0.25;
            } else if (state.pos > 1.08) {
              state.pos = 1.08;
              state.vel *= -0.25;
            }
          }

          if (rawDb >= 0.3 && cfg.signalActive) {
            state.peakLed = 1.0;
          } else {
            state.peakLed = Math.max(0, state.peakLed - dt * 2.2);
          }
          state.dbDisplay = rawDb;
        }
      }

      if (now - lastUiUpdate > 140) {
        lastUiUpdate = now;
        const lDb = channelsRef.current[0].dbDisplay;
        const rDb = channelsRef.current[1].dbDisplay;
        setReadout({
          left: lDb <= -20 ? '-INF' : `${lDb >= 0 ? '+' : ''}${lDb.toFixed(1)}`,
          right: rDb <= -20 ? '-INF' : `${rDb >= 0 ? '+' : ''}${rDb.toFixed(1)}`,
        });
      }

      // Draw Console Chassis Background
      ctx.fillStyle = '#0B0D12';
      ctx.fillRect(0, 0, width, height);

      const stacked = width < 420;
      const gap = 12;
      const padX = 12;
      const padY = 12;

      if (stacked) {
        const meterW = width - padX * 2;
        const meterH = Math.max(100, (height - padY * 2 - gap) / 2);
        drawMeterWindow(padX, padY, meterW, meterH, 'CH-L', channelsRef.current[0], cfg.backlight);
        drawMeterWindow(
          padX,
          padY + meterH + gap,
          meterW,
          meterH,
          'CH-R',
          channelsRef.current[1],
          cfg.backlight
        );
      } else {
        const meterW = (width - padX * 2 - gap) / 2;
        const meterH = height - padY * 2;
        drawMeterWindow(padX, padY, meterW, meterH, 'CH-L', channelsRef.current[0], cfg.backlight);
        drawMeterWindow(
          padX + meterW + gap,
          padY,
          meterW,
          meterH,
          'CH-R',
          channelsRef.current[1],
          cfg.backlight
        );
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
      className={`w-full max-w-[660px] mx-auto rounded-xl border border-[#2A2F40] bg-[#0F1117] shadow-2xl overflow-hidden select-none ${className}`}
    >
      {/* Rack Header & Waveform Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#131620] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#F59E0B] shadow-[0_0_8px_rgba(245,158,11,0.7)]" />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[#ECEEF2] uppercase">
            Stereo Ballistic VU Bridge
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {WAVEFORM_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = activeWave === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActiveWave(opt.id)}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 font-mono text-[10px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border text-[#ECEEF2]'
                    : 'border border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
                style={
                  active
                    ? { borderColor: accentColor, backgroundColor: 'rgba(59,130,246,0.14)' }
                    : undefined
                }
              >
                <Icon className="h-3 w-3" strokeWidth={1.6} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* High-DPI Canvas Bridge */}
      <div ref={containerRef} className="w-full h-[250px] sm:h-[215px] bg-[#0B0D12]">
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>

      {/* Calibration Telemetry & Signal Mute Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0F1117] px-4 py-2.5">
        <div className="flex items-center gap-4 font-mono text-[11px] tabular-nums text-[#9499A6]">
          <span>
            L: <strong className="text-[#ECEEF2]">{readout.left} dB</strong>
          </span>
          <span>
            R: <strong className="text-[#ECEEF2]">{readout.right} dB</strong>
          </span>
          <span className="hidden sm:inline text-[#636875]">
            0 VU = +4 dBu · ZETA {safeDamping.toFixed(1)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setSignalActive((prev) => !prev)}
          className="inline-flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-3 font-mono text-[10.5px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#1E2230] cursor-pointer"
        >
          {signalActive ? (
            <>
              <Pause className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
              <span>Mute Signal</span>
            </>
          ) : (
            <>
              <Play className="h-3 w-3 text-[#22C55E]" strokeWidth={1.75} />
              <span>Feed Signal</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
