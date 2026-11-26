import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AudioLines, Play, Volume2, VolumeX } from 'lucide-react';

export type HarpTuningId = 'pentatonic' | 'lydian' | 'minor9';

export interface ElasticStringHarpProps {
  /** Harmonic tuning scale mapped across the 8 strings */
  tuning?: HarpTuningId;
  /** String tension multiplier shaping oscillation speed (0.5 to 2.0) */
  tension?: number;
  /** Energy damping rate controlling sustain decay (0.2 to 1.6) */
  damping?: number;
  /** Primary accent color for vibrating standing waves and bridge glows */
  accentColor?: string;
  /** Incrementing key to re-excite visual strings */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface StringMeta {
  note: string;
  freq: number;
}

interface StringState {
  amp: number;
  phase: number;
  pluckU: number;
  glow: number;
}

interface HarpAudioEngine {
  ctx: AudioContext;
  limiter: DynamicsCompressorNode;
  masterGain: GainNode;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

const STRING_COUNT = 8;

const TUNINGS: Record<HarpTuningId, ReadonlyArray<StringMeta>> = {
  pentatonic: [
    { note: 'G4', freq: 392.0 },
    { note: 'Eb4', freq: 311.13 },
    { note: 'C4', freq: 261.63 },
    { note: 'Bb3', freq: 233.08 },
    { note: 'G3', freq: 196.0 },
    { note: 'F3', freq: 174.61 },
    { note: 'Eb3', freq: 155.56 },
    { note: 'C3', freq: 130.81 },
  ],
  lydian: [
    { note: 'D4', freq: 293.66 },
    { note: 'B3', freq: 246.94 },
    { note: 'A3', freq: 220.0 },
    { note: 'G3', freq: 196.0 },
    { note: 'F#3', freq: 185.0 },
    { note: 'E3', freq: 164.81 },
    { note: 'D3', freq: 146.83 },
    { note: 'C3', freq: 130.81 },
  ],
  minor9: [
    { note: 'B4', freq: 493.88 },
    { note: 'G4', freq: 392.0 },
    { note: 'E4', freq: 329.63 },
    { note: 'C4', freq: 261.63 },
    { note: 'B3', freq: 246.94 },
    { note: 'G3', freq: 196.0 },
    { note: 'E3', freq: 164.81 },
    { note: 'A2', freq: 110.0 },
  ],
};

const TUNING_TABS: ReadonlyArray<{ id: HarpTuningId; label: string }> = [
  { id: 'pentatonic', label: 'Pentatonic' },
  { id: 'lydian', label: 'Lydian' },
  { id: 'minor9', label: 'Minor 9' },
];

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function parseHexRgb(hex: string, fallback: HexRgb): HexRgb {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3 || clean.length === 4) {
    const r = Number.parseInt(clean[0] + clean[0], 16);
    const g = Number.parseInt(clean[1] + clean[1], 16);
    const b = Number.parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  } else if (clean.length === 6 || clean.length === 8) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  }
  return fallback;
}

export const ElasticStringHarp: React.FC<ElasticStringHarpProps> = ({
  tuning = 'pentatonic',
  tension = 1.25,
  damping = 0.6,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeTension = clamp(finiteOr(tension, 1.25), 0.5, 2.0);
  const safeDamping = clamp(finiteOr(damping, 0.6), 0.2, 1.6);

  const [activeTuning, setActiveTuning] = useState<HarpTuningId>(tuning);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [lastPluckedNote, setLastPluckedNote] = useState<string>('--');

  useEffect(() => {
    setActiveTuning(tuning);
  }, [tuning]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HarpAudioEngine | null>(null);
  const stringsRef = useRef<StringState[]>(
    Array.from({ length: STRING_COUNT }, (_, idx) => ({
      amp: 4.5 + (STRING_COUNT - idx) * 0.45,
      phase: idx * 0.7,
      pluckU: 0.35 + (idx % 3) * 0.15,
      glow: 0.35,
    })),
  );
  const renderNowRef = useRef<(() => void) | null>(null);

  const configRef = useRef({
    tuning: activeTuning,
    tension: safeTension,
    damping: safeDamping,
    soundEnabled,
    accentHex: accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  });

  configRef.current = {
    tuning: activeTuning,
    tension: safeTension,
    damping: safeDamping,
    soundEnabled,
    accentHex: accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  };

  const closeAudio = useCallback(() => {
    const engine = audioRef.current;
    if (!engine) return;
    audioRef.current = null;
    try {
      engine.masterGain.gain.setValueAtTime(0, engine.ctx.currentTime);
    } catch {
      // Ignore gain mute errors during teardown
    }
    engine.ctx.close().catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      closeAudio();
    };
  }, [closeAudio]);

  const ensureAudioFromGesture = (): HarpAudioEngine | null => {
    if (audioRef.current) {
      if (audioRef.current.ctx.state === 'suspended') {
        void audioRef.current.ctx.resume();
      }
      return audioRef.current;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.setValueAtTime(-14, ctx.currentTime);
      limiter.knee.setValueAtTime(6, ctx.currentTime);
      limiter.ratio.setValueAtTime(12, ctx.currentTime);
      limiter.attack.setValueAtTime(0.002, ctx.currentTime);
      limiter.release.setValueAtTime(0.09, ctx.currentTime);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.1, ctx.currentTime);

      limiter.connect(masterGain);
      masterGain.connect(ctx.destination);

      const engine = { ctx, limiter, masterGain };
      audioRef.current = engine;
      return engine;
    } catch {
      return null;
    }
  };

  const playStringVoice = useCallback((idx: number, velocityNorm: number, delaySec = 0) => {
    const engine = audioRef.current;
    if (!engine || !configRef.current.soundEnabled || engine.ctx.state !== 'running') return;
    const { ctx, limiter } = engine;
    const notes = TUNINGS[configRef.current.tuning];
    const meta = notes[idx] ?? notes[0];
    const now = ctx.currentTime + delaySec;

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(meta.freq, now);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(meta.freq * 2, now);

    const sustain = clamp(1.7 - configRef.current.damping * 0.55, 0.45, 1.65);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(meta.freq * 7, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(180, meta.freq * 1.4), now + sustain * 0.8);

    const peak = 0.25 + velocityNorm * 0.5;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + sustain);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.28, now);

    osc.connect(filter);
    overtone.connect(overGain);
    overGain.connect(filter);
    filter.connect(gain);
    gain.connect(limiter);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + sustain + 0.05);
    overtone.stop(now + sustain + 0.05);
  }, []);

  const pluckString = useCallback(
    (idx: number, pluckU: number, velocityPxSec: number, fromUserGesture: boolean) => {
      if (idx < 0 || idx >= STRING_COUNT) return;
      const st = stringsRef.current[idx];
      const velNorm = clamp(velocityPxSec / 1100, 0.2, 1.0);
      st.amp = clamp(6 + velNorm * 14, 6, 20);
      st.pluckU = clamp(pluckU, 0.08, 0.92);
      st.glow = 1;

      const meta = TUNINGS[configRef.current.tuning][idx];
      setLastPluckedNote(meta.note);

      if (fromUserGesture && configRef.current.soundEnabled) {
        if (!audioRef.current) {
          ensureAudioFromGesture();
        }
        playStringVoice(idx, velNorm, 0);
      }
      renderNowRef.current?.();
    },
    [playStringVoice],
  );

  // Visual-only subtle shimmer on replayKey change
  useEffect(() => {
    for (let i = 0; i < STRING_COUNT; i += 1) {
      stringsRef.current[i].amp = 5 + (STRING_COUNT - i) * 0.55;
      stringsRef.current[i].glow = 0.45;
    }
    renderNowRef.current?.();
  }, [replayKey]);

  const handleToggleSound = () => {
    if (soundEnabled) {
      setSoundEnabled(false);
      closeAudio();
      return;
    }
    setSoundEnabled(true);
    ensureAudioFromGesture();
  };

  const handleStrumAll = () => {
    if (soundEnabled) {
      ensureAudioFromGesture();
    }
    for (let i = 0; i < STRING_COUNT; i += 1) {
      const idx = STRING_COUNT - 1 - i;
      const st = stringsRef.current[idx];
      st.amp = 14;
      st.pluckU = 0.38 + i * 0.03;
      st.glow = 1;
      if (soundEnabled) {
        playStringVoice(idx, 0.72, i * 0.048);
      }
    }
    setLastPluckedNote('STRUM');
    renderNowRef.current?.();
  };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 600);
    let height = Math.max(1, container.clientHeight || 260);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReducedMotion = Boolean(motionMq?.matches);

    const pointer = {
      active: false,
      x: 0,
      y: 0,
      prevY: 0,
      prevTime: performance.now(),
    };

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width || container.clientWidth || 600));
      height = Math.max(1, Math.floor(rect.height || container.clientHeight || 260));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    const getLayout = () => {
      const leftPad = 56;
      const rightPad = 30;
      const topPad = 24;
      const botPad = 24;
      const spanW = Math.max(100, width - leftPad - rightPad);
      const stepY = (height - topPad - botPad) / (STRING_COUNT - 1);
      return { leftPad, rightPad, topPad, spanW, stepY };
    };

    const drawFrame = () => {
      const cfg = configRef.current;
      const { r, g, b } = cfg.accentRgb;
      const { leftPad, topPad, spanW, stepY } = getLayout();
      const notes = TUNINGS[cfg.tuning];

      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);

      // Subtle fret marker columns
      ctx.strokeStyle = '#151924';
      ctx.lineWidth = 1;
      for (let f = 1; f < 5; f += 1) {
        const fx = leftPad + (spanW * f) / 5;
        ctx.beginPath();
        ctx.moveTo(fx, topPad - 10);
        ctx.lineTo(fx, height - topPad + 10);
        ctx.stroke();
      }

      // Bridge rails
      ctx.strokeStyle = '#252B3B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(leftPad, topPad - 10);
      ctx.lineTo(leftPad, height - topPad + 10);
      ctx.moveTo(leftPad + spanW, topPad - 10);
      ctx.lineTo(leftPad + spanW, height - topPad + 10);
      ctx.stroke();

      const segments = 48;

      for (let i = 0; i < STRING_COUNT; i += 1) {
        const st = stringsRef.current[i];
        const baseY = topPad + i * stepY;
        const thickness = 1.1 + (i / (STRING_COUNT - 1)) * 1.1;
        const phaseOsc = Math.sin(st.phase);
        const harmonicShift = (st.pluckU - 0.5) * 0.5;

        // Standing-wave envelope halo
        if (st.amp > 0.25) {
          ctx.beginPath();
          for (let s = 0; s <= segments; s += 1) {
            const u = s / segments;
            const x = leftPad + u * spanW;
            const env =
              Math.sin(Math.PI * u) +
              0.36 * Math.sin(2 * Math.PI * u) * harmonicShift +
              0.18 * Math.sin(3 * Math.PI * u);
            const y = baseY + st.amp * env;
            if (s === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          for (let s = segments; s >= 0; s -= 1) {
            const u = s / segments;
            const x = leftPad + u * spanW;
            const env =
              Math.sin(Math.PI * u) +
              0.36 * Math.sin(2 * Math.PI * u) * harmonicShift +
              0.18 * Math.sin(3 * Math.PI * u);
            const y = baseY - st.amp * env;
            ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(0.08 + st.glow * 0.16).toFixed(3)})`;
          ctx.fill();
        }

        // Primary vibrating string curve
        ctx.beginPath();
        for (let s = 0; s <= segments; s += 1) {
          const u = s / segments;
          const x = leftPad + u * spanW;
          const fundamental = Math.sin(Math.PI * u) * phaseOsc;
          const overtone2 =
            0.36 * Math.sin(2 * Math.PI * u) * Math.sin(st.phase * 2.02) * harmonicShift;
          const overtone3 = 0.18 * Math.sin(3 * Math.PI * u) * Math.sin(st.phase * 3.05);
          const dy = st.amp * (fundamental + overtone2 + overtone3);
          if (s === 0) ctx.moveTo(x, baseY + dy);
          else ctx.lineTo(x, baseY + dy);
        }
        ctx.strokeStyle =
          st.glow > 0.08
            ? `rgba(${Math.round(148 + (236 - 148) * st.glow)}, ${Math.round(153 + (238 - 153) * st.glow)}, ${Math.round(166 + (242 - 166) * st.glow)}, 1)`
            : '#475066';
        ctx.lineWidth = thickness + st.glow * 0.8;
        ctx.stroke();

        // Bridge pegs
        ctx.fillStyle = st.glow > 0.12 ? cfg.accentHex : '#2A2F40';
        ctx.beginPath();
        ctx.arc(leftPad, baseY, 3.2, 0, Math.PI * 2);
        ctx.arc(leftPad + spanW, baseY, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // Note pitch label at left bridge
        ctx.fillStyle = st.glow > 0.15 ? '#ECEEF2' : '#636875';
        ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(notes[i]?.note ?? '', leftPad - 10, baseY);
      }
    };

    renderNowRef.current = drawFrame;
    drawFrame();

    let rafId = 0;
    let lastTime = performance.now();

    const stepPhysics = (dt: number) => {
      const cfg = configRef.current;
      const dampDecay = Math.exp(-cfg.damping * 2.4 * dt);
      const glowDecay = Math.exp(-2.8 * dt);

      for (let i = 0; i < STRING_COUNT; i += 1) {
        const st = stringsRef.current[i];
        const visualOmega = (46 + (STRING_COUNT - i) * 7.5) * cfg.tension;
        st.phase += visualOmega * dt;
        st.amp *= dampDecay;
        if (st.amp < 0.05) st.amp = 0;
        st.glow *= glowDecay;
        if (st.glow < 0.01) st.glow = 0;
      }
    };

    const loop = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = 0;
        return;
      }
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
      lastTime = now;
      if (!isReducedMotion && Number.isFinite(dt)) {
        stepPhysics(dt);
      }
      drawFrame();
      if (!isReducedMotion) {
        rafId = window.requestAnimationFrame(loop);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (!isReducedMotion && !document.hidden && rafId === 0) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startLoop();
      }
    };

    const onMotionChange = () => {
      isReducedMotion = Boolean(motionMq?.matches);
      if (isReducedMotion) {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        drawFrame();
      } else {
        startLoop();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      pointer.active = true;
      pointer.x = x;
      pointer.y = y;
      pointer.prevY = y;
      pointer.prevTime = performance.now();

      if (configRef.current.soundEnabled) {
        ensureAudioFromGesture();
      }

      const { leftPad, topPad, spanW, stepY } = getLayout();
      const idx = Math.round((y - topPad) / stepY);
      if (idx >= 0 && idx < STRING_COUNT && Math.abs(y - (topPad + idx * stepY)) <= stepY * 0.48) {
        pluckString(idx, (x - leftPad) / spanW, 750, true);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const now = performance.now();
      const dt = Math.max(0.006, (now - pointer.prevTime) / 1000);

      if (!pointer.active) {
        pointer.active = true;
        pointer.x = x;
        pointer.y = y;
        pointer.prevY = y;
        pointer.prevTime = now;
        return;
      }

      const vy = Math.abs(y - pointer.prevY) / dt;
      const { leftPad, topPad, spanW, stepY } = getLayout();
      const u = (x - leftPad) / spanW;

      if (u >= -0.02 && u <= 1.02) {
        for (let i = 0; i < STRING_COUNT; i += 1) {
          const sy = topPad + i * stepY;
          const crossed =
            (pointer.prevY <= sy && y >= sy) || (pointer.prevY >= sy && y <= sy);
          if (crossed) {
            pluckString(i, u, vy, true);
          }
        }
      }

      pointer.x = x;
      pointer.y = y;
      pointer.prevY = y;
      pointer.prevTime = now;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    motionMq?.addEventListener('change', onMotionChange);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);

    const ro = new ResizeObserver(() => {
      syncSize();
      drawFrame();
    });
    ro.observe(container);
    startLoop();

    return () => {
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionMq?.removeEventListener('change', onMotionChange);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [pluckString]);

  return (
    <div
      className={`w-full max-w-[660px] rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-2xl select-none overflow-hidden ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#161922]/90 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#0F1117]">
            <AudioLines className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          </span>
          <div>
            <div className="text-[12.5px] font-semibold text-[#ECEEF2]">
              Elastic String Harp
            </div>
            <div className="font-mono text-[10px] text-[#636875]">
              SWIPE ACROSS STRINGS OR CLICK TO PLUCK
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {TUNING_TABS.map((tab) => {
            const active = activeTuning === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTuning(tab.id)}
                className={`h-7 rounded border px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3B82F6]/65 bg-[#192338] text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* String Canvas */}
      <div ref={containerRef} className="relative h-[250px] w-full bg-[#0A0B0E] touch-none">
        <canvas
          ref={canvasRef}
          aria-label="8-string elastic harp standing wave canvas"
          className="block h-full w-full cursor-pointer"
        />
      </div>

      {/* Footer Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#161922]/70 px-4 py-2.5">
        <div className="font-mono text-[11px] tabular-nums text-[#9499A6]">
          LAST NOTE{' '}
          <span className="font-semibold" style={{ color: accentColor }}>
            {lastPluckedNote}
          </span>
          <span className="mx-2 text-[#2A2F40]">|</span>
          <span>8 HARMONIC STRINGS</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={soundEnabled ? 'Mute harp audio' : 'Enable harp audio'}
            className={`inline-flex h-7 items-center gap-1.5 rounded border px-2.5 text-[11.5px] font-medium transition-colors cursor-pointer ${
              soundEnabled
                ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                : 'border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[#60A5FA]" strokeWidth={1.6} />
            ) : (
              <VolumeX className="h-3.5 w-3.5" strokeWidth={1.6} />
            )}
            <span>{soundEnabled ? 'Audio On' : 'Muted'}</span>
          </button>

          <button
            type="button"
            onClick={handleStrumAll}
            className="inline-flex h-7 items-center gap-1.5 rounded border border-[#3B82F6]/50 bg-[#192338] px-3 text-[11.5px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#22304D] cursor-pointer"
          >
            <Play className="h-3 w-3 text-[#22C55E]" strokeWidth={2} />
            <span>Strum All</span>
          </button>
        </div>
      </div>
    </div>
  );
};
