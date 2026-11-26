import React, { useEffect, useRef, useState } from 'react';
import { AudioLines, BrainCircuit, CircleDot, Mic, Radio } from 'lucide-react';

export type VoiceOrbState = 'idle' | 'listening' | 'thinking' | 'speaking';

export interface VoiceWaveformOrbProps {
  /** Acoustic assistant state driving harmonic wave dynamics */
  state?: VoiceOrbState;
  /** Amplitude sensitivity multiplier for harmonic ring displacement */
  sensitivity?: number;
  /** Number of layered luminous harmonic rings rendered around the core */
  ringCount?: number;
  /** Primary luminous accent color for rings, halo, and active state pill */
  accentColor?: string;
  /** Opaque canvas fill background color */
  backgroundColor?: string;
  /** Optional callback fired when the user switches state via the pill bar */
  onStateChange?: (nextState: VoiceOrbState) => void;
  /** Optional outer utility classes */
  className?: string;
}

interface StateProfile {
  radiusScale: number;
  amplitude: number;
  freq: number;
  spin: number;
  tickGain: number;
  orbitMix: number;
  vocalMod: number;
}

const STATE_PROFILES: Record<VoiceOrbState, StateProfile> = {
  idle: {
    radiusScale: 0.22,
    amplitude: 0.022,
    freq: 1.1,
    spin: 0.25,
    tickGain: 0.14,
    orbitMix: 0,
    vocalMod: 0.08,
  },
  listening: {
    radiusScale: 0.25,
    amplitude: 0.075,
    freq: 2.6,
    spin: 0.72,
    tickGain: 0.65,
    orbitMix: 0.15,
    vocalMod: 0.35,
  },
  thinking: {
    radiusScale: 0.23,
    amplitude: 0.048,
    freq: 4.1,
    spin: 2.1,
    tickGain: 0.45,
    orbitMix: 1.0,
    vocalMod: 0.22,
  },
  speaking: {
    radiusScale: 0.28,
    amplitude: 0.13,
    freq: 3.6,
    spin: 1.28,
    tickGain: 0.96,
    orbitMix: 0.32,
    vocalMod: 1.0,
  },
};

const STATE_ITEMS: {
  id: VoiceOrbState;
  label: string;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'idle', label: 'Idle', icon: CircleDot },
  { id: 'listening', label: 'Listening', icon: Mic },
  { id: 'thinking', label: 'Thinking', icon: BrainCircuit },
  { id: 'speaking', label: 'Speaking', icon: AudioLines },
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

export const VoiceWaveformOrb: React.FC<VoiceWaveformOrbProps> = ({
  state = 'listening',
  sensitivity = 1.0,
  ringCount = 4,
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  onStateChange,
  className = '',
}) => {
  const [activeState, setActiveState] = useState<VoiceOrbState>(state);

  useEffect(() => {
    setActiveState(state);
  }, [state]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const readoutRef = useRef<HTMLSpanElement | null>(null);

  const safeSensitivity = Number.isFinite(sensitivity)
    ? Math.max(0.2, Math.min(2.5, sensitivity))
    : 1.0;
  const safeRings = Number.isFinite(ringCount)
    ? Math.max(2, Math.min(8, Math.round(ringCount)))
    : 4;

  const targetStateRef = useRef<VoiceOrbState>(activeState);
  useEffect(() => {
    targetStateRef.current = activeState;
  }, [activeState]);

  const configRef = useRef<{
    sensitivity: number;
    ringCount: number;
    accentRgb: HexRgb;
    backgroundColor: string;
  }>({
    sensitivity: safeSensitivity,
    ringCount: safeRings,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
    backgroundColor,
  });

  useEffect(() => {
    configRef.current = {
      sensitivity: safeSensitivity,
      ringCount: safeRings,
      accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
      backgroundColor,
    };
  }, [safeSensitivity, safeRings, accentColor, backgroundColor]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 560);
    let height = Math.max(1, container.clientHeight || 320);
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

    const pointer = {
      active: false,
      x: 0.5,
      y: 0.5,
      energy: 0,
      impulse: 0,
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.active = true;
      pointer.x = (e.clientX - rect.left) / rect.width;
      pointer.y = (e.clientY - rect.top) / rect.height;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onPointerDown = () => {
      pointer.impulse = 1.0;
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('pointerdown', onPointerDown);

    const initialProfile = STATE_PROFILES[targetStateRef.current];
    const current: StateProfile = { ...initialProfile };

    let rafId = 0;
    let lastTime = performance.now();
    let phase = 0;
    let orbitAngle = 0;
    let readoutTimer = 0;

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const SAMPLES = 132;
    const TICKS = 56;

    const renderFrame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const reduced = Boolean(reducedMotionMq?.matches);
      const target = STATE_PROFILES[targetStateRef.current];
      const cfg = configRef.current;

      // Smoothly interpolate state acoustic parameters
      const blend = reduced ? 1 : 1 - Math.exp(-6.2 * dt);
      current.radiusScale += (target.radiusScale - current.radiusScale) * blend;
      current.amplitude += (target.amplitude - current.amplitude) * blend;
      current.freq += (target.freq - current.freq) * blend;
      current.spin += (target.spin - current.spin) * blend;
      current.tickGain += (target.tickGain - current.tickGain) * blend;
      current.orbitMix += (target.orbitMix - current.orbitMix) * blend;
      current.vocalMod += (target.vocalMod - current.vocalMod) * blend;

      if (!reduced) {
        phase += dt * current.freq;
        orbitAngle += dt * current.spin;
        const targetEnergy = pointer.active ? 1 : 0;
        pointer.energy += (targetEnergy - pointer.energy) * (1 - Math.exp(-5 * dt));
        pointer.impulse *= Math.exp(-4.5 * dt);
      } else {
        pointer.energy = 0;
        pointer.impulse = 0;
      }

      // Opaque canvas fill
      ctx.fillStyle = cfg.backgroundColor;
      ctx.fillRect(0, 0, width, height);

      const minDim = Math.max(120, Math.min(width, height));
      const cx =
        width * 0.5 + (pointer.x - 0.5) * pointer.energy * minDim * 0.025;
      const cy =
        height * 0.5 + (pointer.y - 0.5) * pointer.energy * minDim * 0.025;
      const baseR = minDim * current.radiusScale;

      const { r, g, b } = cfg.accentRgb;

      // Vocal cadence envelope modulation
      const speechEnvelope = reduced
        ? 0.65
        : 0.62 +
          0.38 *
            (0.55 * Math.sin(phase * 1.45) + 0.45 * Math.cos(phase * 0.82)) *
            current.vocalMod;
      const totalAmp =
        baseR *
        current.amplitude *
        cfg.sensitivity *
        (0.75 + 0.45 * speechEnvelope + pointer.impulse * 0.65 + pointer.energy * 0.16);

      // Ambient radial core glow
      const haloGrad = ctx.createRadialGradient(cx, cy, baseR * 0.15, cx, cy, baseR * 1.85);
      haloGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.22 + current.tickGain * 0.12})`);
      haloGrad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, 0.07)`);
      haloGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.85, 0, Math.PI * 2);
      ctx.fill();

      // Calibration outer ring & acoustic dB tick marks
      const tickBaseR = baseR * 1.42;
      ctx.save();
      ctx.strokeStyle = 'rgba(42, 47, 64, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, tickBaseR, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < TICKS; i++) {
        const theta = (i / TICKS) * Math.PI * 2 + orbitAngle * 0.18;
        const spec = reduced
          ? 0.4
          : Math.abs(Math.sin(theta * 4 + phase * 1.3)) * 0.65 +
            Math.abs(Math.cos(theta * 7 - phase * 0.9)) * 0.35;
        const tickLen = 3 + spec * 14 * current.tickGain * cfg.sensitivity;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        ctx.strokeStyle =
          i % 4 === 0
            ? `rgba(${r}, ${g}, ${b}, ${0.32 + current.tickGain * 0.45})`
            : 'rgba(148, 153, 166, 0.24)';
        ctx.lineWidth = i % 4 === 0 ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(cx + cosT * (tickBaseR + 2), cy + sinT * (tickBaseR + 2));
        ctx.lineTo(cx + cosT * (tickBaseR + 2 + tickLen), cy + sinT * (tickBaseR + 2 + tickLen));
        ctx.stroke();
      }
      ctx.restore();

      // Multi-harmonic luminous waveform rings
      const count = cfg.ringCount;
      for (let ringIdx = 0; ringIdx < count; ringIdx++) {
        const frac = count > 1 ? ringIdx / (count - 1) : 0;
        const ringRadius = baseR * (0.76 + frac * 0.44);
        const ringPhase = phase * (1 + ringIdx * 0.22) + ringIdx * 1.35;
        const ringSpin = orbitAngle * (ringIdx % 2 === 0 ? 1 : -0.82);
        const ringAmp = totalAmp * (0.68 + frac * 0.48);

        ctx.beginPath();
        for (let s = 0; s <= SAMPLES; s++) {
          const theta = (s / SAMPLES) * Math.PI * 2;
          const w1 = Math.sin(theta * 3 + ringPhase + ringSpin);
          const w2 = Math.cos(theta * 5 - ringPhase * 0.85 + ringSpin * 1.2) * 0.55;
          const w3 = Math.sin(theta * 7 + ringPhase * 1.35) * 0.28;
          const disp = (w1 + w2 + w3) * 0.52 * ringAmp;

          const rad = ringRadius + disp;
          const px = cx + Math.cos(theta) * rad;
          const py = cy + Math.sin(theta) * rad;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();

        // Outer luminous glow pass
        const alpha = Math.max(0.18, 0.86 - frac * 0.46);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(alpha * 0.26).toFixed(3)})`;
        ctx.lineWidth = 5.5 - frac * 1.8;
        ctx.stroke();

        // Crisp core waveform ring
        const whiteMix = Math.max(0, 0.38 - frac * 0.28);
        const cr = Math.round(r + (236 - r) * whiteMix);
        const cg = Math.round(g + (238 - g) * whiteMix);
        const cb = Math.round(b + (242 - b) * whiteMix);
        ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.65 - frac * 0.35;
        ctx.stroke();
      }

      // Cognitive orbit phase arcs (emphasized in 'thinking' state)
      if (current.orbitMix > 0.04) {
        ctx.save();
        ctx.strokeStyle = `rgba(236, 238, 242, ${(0.58 * current.orbitMix).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 0.62, orbitAngle * 1.4, orbitAngle * 1.4 + Math.PI * 0.65);
        ctx.stroke();

        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.82 * current.orbitMix).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(
          cx,
          cy,
          baseR * 0.52,
          -orbitAngle * 1.9,
          -orbitAngle * 1.9 + Math.PI * 0.72,
        );
        ctx.stroke();

        const satAngle = orbitAngle * 1.4 + Math.PI * 0.65;
        ctx.fillStyle = '#ECEEF2';
        ctx.beginPath();
        ctx.arc(
          cx + Math.cos(satAngle) * baseR * 0.62,
          cy + Math.sin(satAngle) * baseR * 0.62,
          2.6,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.restore();
      }

      // Inner luminous core dot
      const coreR = baseR * (0.28 + 0.05 * speechEnvelope);
      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 1.6);
      coreGrad.addColorStop(0, 'rgba(236, 238, 242, 0.88)');
      coreGrad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.52)`);
      coreGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR * 1.6, 0, Math.PI * 2);
      ctx.fill();

      // Update live telemetry readout at ~12Hz to keep DOM quiet
      readoutTimer += dt;
      if (readoutTimer >= 0.08 && readoutRef.current) {
        readoutTimer = 0;
        const db = Math.round(-46 + current.tickGain * 34 * Math.min(1.4, cfg.sensitivity) + speechEnvelope * 4);
        const hz = Math.round(140 + current.freq * 85 + speechEnvelope * 60);
        readoutRef.current.textContent = `${db} dBFS · ${hz} Hz`;
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  const handleSelectState = (next: VoiceOrbState) => {
    setActiveState(next);
    onStateChange?.(next);
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Status Strip */}
      <div className="flex items-center justify-between border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Radio className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Acoustic Orb // {activeState}
          </span>
        </div>

        <span
          ref={readoutRef}
          className="font-mono text-[11px] tabular-nums text-[#9499A6]"
        >
          -24 dBFS · 340 Hz
        </span>
      </div>

      {/* High-DPI Canvas Stage */}
      <div
        ref={containerRef}
        className="relative h-[280px] sm:h-[310px] w-full select-none overflow-hidden"
        style={{ backgroundColor }}
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full cursor-pointer"
          aria-label={`Voice waveform visualizer in ${activeState} state`}
        />
        <div className="pointer-events-none absolute right-3 bottom-2.5 font-mono text-[10px] text-[#636875]">
          Move or click orb to excite harmonics
        </div>
      </div>

      {/* Interactive State Pill Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATE_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeState === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectState(item.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                  active
                    ? 'text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:border-[#363C50] hover:text-[#ECEEF2]'
                }`}
                style={
                  active
                    ? {
                        borderColor: accentColor,
                        backgroundColor: `${accentColor}22`,
                      }
                    : undefined
                }
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
          {safeRings} rings · {safeSensitivity.toFixed(1)}x gain
        </span>
      </div>
    </div>
  );
};
