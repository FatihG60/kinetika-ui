import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, Lock, Unlock, Volume2, VolumeX } from 'lucide-react';

export interface SynthPadXYProps {
  /** Initial / controlled filter cutoff frequency in Hz (120 to 8000) */
  cutoffHz?: number;
  /** Initial / controlled filter resonance Q (0.5 to 15.0) */
  resonance?: number;
  /** Locks pad coordinate on pointer release when enabled */
  hold?: boolean;
  /** Phosphor trail persistence factor (0.5 to 1.5) */
  trailDecay?: number;
  /** Primary accent color for cursor reticle, phosphor trail, and filter curve */
  accentColor?: string;
  /** Incrementing key that clears trail history and resets coordinates */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

interface TrailPoint {
  x: number;
  y: number;
  age: number;
}

interface RippleWave {
  x: number;
  y: number;
  radius: number;
  alpha: number;
}

interface PadAudioVoice {
  ctx: AudioContext;
  masterGain: GainNode;
  filter: BiquadFilterNode;
  oscA: OscillatorNode;
  oscB: OscillatorNode;
}

const MIN_HZ = 120;
const MAX_HZ = 8000;
const MIN_Q = 0.5;
const MAX_Q = 15.0;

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

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function xToCutoff(nx: number): number {
  const t = clamp01(nx);
  return MIN_HZ * Math.pow(MAX_HZ / MIN_HZ, t);
}

function cutoffToX(hz: number): number {
  const clamped = Math.max(MIN_HZ, Math.min(MAX_HZ, hz));
  return clamp01(Math.log(clamped / MIN_HZ) / Math.log(MAX_HZ / MIN_HZ));
}

function yToResonance(ny: number): number {
  const t = 1 - clamp01(ny);
  return MIN_Q + t * (MAX_Q - MIN_Q);
}

function resonanceToY(q: number): number {
  const clamped = Math.max(MIN_Q, Math.min(MAX_Q, q));
  return clamp01(1 - (clamped - MIN_Q) / (MAX_Q - MIN_Q));
}

function formatCutoff(hz: number): string {
  if (hz >= 1000) return `${(hz / 1000).toFixed(2)} kHz`;
  return `${Math.round(hz)} Hz`;
}

export const SynthPadXY: React.FC<SynthPadXYProps> = ({
  cutoffHz = 1200,
  resonance = 4.5,
  hold = false,
  trailDecay = 0.9,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [holdEnabled, setHoldEnabled] = useState<boolean>(hold);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [isPressed, setIsPressed] = useState<boolean>(false);
  const [coords, setCoords] = useState<{ nx: number; ny: number }>(() => ({
    nx: cutoffToX(cutoffHz),
    ny: resonanceToY(resonance),
  }));

  useEffect(() => {
    setHoldEnabled(hold);
  }, [hold]);

  useEffect(() => {
    setCoords({
      nx: cutoffToX(cutoffHz),
      ny: resonanceToY(resonance),
    });
  }, [cutoffHz, resonance, replayKey]);

  const safeTrailDecay = Number.isFinite(trailDecay)
    ? Math.max(0.5, Math.min(1.5, trailDecay))
    : 0.9;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const coordsRef = useRef<{ nx: number; ny: number }>(coords);
  const pressedRef = useRef<boolean>(false);
  const holdRef = useRef<boolean>(holdEnabled);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  const trailRef = useRef<TrailPoint[]>([]);
  const ripplesRef = useRef<RippleWave[]>([]);
  const audioRef = useRef<PadAudioVoice | null>(null);

  const configRef = useRef<{
    trailDecay: number;
    accentRgb: HexRgb;
    accentHex: string;
  }>({
    trailDecay: safeTrailDecay,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
    accentHex: accentColor,
  });

  useEffect(() => {
    coordsRef.current = coords;
  }, [coords]);

  useEffect(() => {
    holdRef.current = holdEnabled;
  }, [holdEnabled]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    configRef.current = {
      trailDecay: safeTrailDecay,
      accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
      accentHex: accentColor,
    };
  }, [safeTrailDecay, accentColor]);

  useEffect(() => {
    trailRef.current = [];
    ripplesRef.current = [];
  }, [replayKey]);

  const stopAndCloseAudio = useCallback(() => {
    const voice = audioRef.current;
    if (!voice) return;
    audioRef.current = null;
    try {
      const now = voice.ctx.currentTime;
      voice.masterGain.gain.cancelScheduledValues(now);
      voice.masterGain.gain.setTargetAtTime(0, now, 0.025);
      window.setTimeout(() => {
        try {
          voice.oscA.stop();
          voice.oscB.stop();
        } catch {
          // Already stopped
        }
        voice.ctx.close().catch(() => {});
      }, 80);
    } catch {
      voice.ctx.close().catch(() => {});
    }
  }, []);

  useEffect(() => {
    return () => {
      stopAndCloseAudio();
    };
  }, [stopAndCloseAudio]);

  const startOrResumeVoiceFromGesture = (nx: number, ny: number) => {
    const hz = xToCutoff(nx);
    const q = yToResonance(ny);

    if (audioRef.current) {
      const voice = audioRef.current;
      if (voice.ctx.state === 'suspended') {
        void voice.ctx.resume();
      }
      const now = voice.ctx.currentTime;
      voice.filter.frequency.setTargetAtTime(hz, now, 0.015);
      voice.filter.Q.setTargetAtTime(q, now, 0.015);
      voice.masterGain.gain.setTargetAtTime(0.11, now, 0.02);
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0, ctx.currentTime);
      masterGain.gain.setTargetAtTime(0.1, ctx.currentTime, 0.025);

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.setValueAtTime(-12, ctx.currentTime);
      limiter.knee.setValueAtTime(6, ctx.currentTime);
      limiter.ratio.setValueAtTime(14, ctx.currentTime);
      limiter.attack.setValueAtTime(0.002, ctx.currentTime);
      limiter.release.setValueAtTime(0.08, ctx.currentTime);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(hz, ctx.currentTime);
      filter.Q.setValueAtTime(q, ctx.currentTime);

      const oscA = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.setValueAtTime(110, ctx.currentTime);

      const oscB = ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.setValueAtTime(110.65, ctx.currentTime);

      const preMix = ctx.createGain();
      preMix.gain.setValueAtTime(0.5, ctx.currentTime);

      oscA.connect(preMix);
      oscB.connect(preMix);
      preMix.connect(filter);
      filter.connect(limiter);
      limiter.connect(masterGain);
      masterGain.connect(ctx.destination);

      oscA.start();
      oscB.start();

      audioRef.current = { ctx, masterGain, filter, oscA, oscB };
    } catch {
      // Audio initialization blocked or unavailable
    }
  };

  const updateAudioFilterParams = (nx: number, ny: number) => {
    const voice = audioRef.current;
    if (!voice || !soundEnabledRef.current) return;
    const now = voice.ctx.currentTime;
    voice.filter.frequency.setTargetAtTime(xToCutoff(nx), now, 0.015);
    voice.filter.Q.setTargetAtTime(yToResonance(ny), now, 0.015);
  };

  const silenceVoiceGain = () => {
    const voice = audioRef.current;
    if (!voice) return;
    voice.masterGain.gain.setTargetAtTime(0, voice.ctx.currentTime, 0.03);
  };

  const handleToggleSound = () => {
    if (soundEnabled) {
      setSoundEnabled(false);
      stopAndCloseAudio();
      return;
    }
    setSoundEnabled(true);
    if (holdEnabled) {
      startOrResumeVoiceFromGesture(coordsRef.current.nx, coordsRef.current.ny);
    }
  };

  const handleToggleHold = () => {
    const next = !holdEnabled;
    setHoldEnabled(next);
    if (!next && !pressedRef.current) {
      silenceVoiceGain();
    }
  };

  const updateFromPointerEvent = (e: React.PointerEvent<HTMLCanvasElement>, addRipple: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = clamp01((e.clientX - rect.left) / rect.width);
    const ny = clamp01((e.clientY - rect.top) / rect.height);

    coordsRef.current = { nx, ny };
    setCoords({ nx, ny });

    trailRef.current.push({ x: nx, y: ny, age: 0 });
    if (trailRef.current.length > 90) {
      trailRef.current.shift();
    }

    if (addRipple) {
      ripplesRef.current.push({ x: nx, y: ny, radius: 4, alpha: 0.9 });
      if (ripplesRef.current.length > 8) {
        ripplesRef.current.shift();
      }
    }

    if (soundEnabledRef.current) {
      updateAudioFilterParams(nx, ny);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pressedRef.current = true;
    setIsPressed(true);
    updateFromPointerEvent(e, true);
    if (soundEnabledRef.current) {
      startOrResumeVoiceFromGesture(coordsRef.current.nx, coordsRef.current.ny);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pressedRef.current) return;
    updateFromPointerEvent(e, false);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    pressedRef.current = false;
    setIsPressed(false);
    if (!holdRef.current) {
      silenceVoiceGain();
    }
  };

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
    let pulsePhase = 0;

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
      const { nx, ny } = coordsRef.current;
      const active = pressedRef.current || holdRef.current;

      if (!reduced) {
        pulsePhase += dt * 2.8;
      }

      // Advance trail ages & ripple expansion
      const maxAge = 0.85 * cfg.trailDecay;
      const trail = trailRef.current;
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].age += reduced ? dt * 3 : dt;
        if (trail[i].age > maxAge) {
          trail.splice(i, 1);
        }
      }

      const ripples = ripplesRef.current;
      for (let i = ripples.length - 1; i >= 0; i--) {
        if (reduced) {
          ripples.splice(i, 1);
        } else {
          ripples[i].radius += dt * 135;
          ripples[i].alpha -= dt * 1.45;
          if (ripples[i].alpha <= 0) {
            ripples.splice(i, 1);
          }
        }
      }

      // Clear background
      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);

      // Calibration grid (logarithmic octaves X, linear Q ticks Y)
      ctx.save();
      ctx.font = '10px "JetBrains Mono", monospace';
      const octaveFreqs = [125, 250, 500, 1000, 2000, 4000];
      for (const hz of octaveFreqs) {
        const x = cutoffToX(hz) * width;
        ctx.strokeStyle = 'rgba(30, 34, 48, 0.9)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();

        ctx.fillStyle = '#636875';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(hz >= 1000 ? `${hz / 1000}k` : `${hz}`, x + 4, 6);
      }

      const qTicks = [3, 6, 9, 12];
      for (const qVal of qTicks) {
        const y = resonanceToY(qVal) * height;
        ctx.strokeStyle = 'rgba(30, 34, 48, 0.75)';
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();

        ctx.fillStyle = '#636875';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`Q${qVal}`, width - 6, y - 3);
      }
      ctx.restore();

      // Subtle lowpass filter frequency response silhouette
      const cutoffX = nx;
      const qVal = yToResonance(ny);
      ctx.save();
      ctx.beginPath();
      const baseLineY = height * 0.88;
      const passLevelY = height * 0.72;
      const peakLift = Math.min(height * 0.24, (qVal / MAX_Q) * height * 0.22);
      const samples = 80;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const px = u * width;
        const ratio = Math.pow(MAX_HZ / MIN_HZ, u - cutoffX);
        const rSq = ratio * ratio;
        const denom = Math.sqrt(Math.pow(1 - rSq, 2) + Math.pow(ratio / Math.max(0.5, qVal * 0.45), 2));
        const mag = 1 / Math.max(0.18, denom);
        const clampedMag = Math.min(2.2, mag);
        const py = baseLineY - Math.min(height * 0.45, (clampedMag - 0.1) * (baseLineY - passLevelY + peakLift * 0.45));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.26)`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();

      // Phosphor trail polyline
      if (trail.length > 1) {
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          const life = Math.max(0, 1 - p1.age / maxAge);
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(life * 0.72).toFixed(3)})`;
          ctx.lineWidth = 1.5 + life * 3.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p0.x * width, p0.y * height);
          ctx.lineTo(p1.x * width, p1.y * height);
          ctx.stroke();
        }
      }

      // Pointer ripples
      for (const rip of ripples) {
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${Math.max(0, rip.alpha).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(rip.x * width, rip.y * height, rip.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Active cursor crosshairs and luminous reticle
      const cx = nx * width;
      const cy = ny * height;

      ctx.save();
      ctx.strokeStyle = active
        ? `rgba(${r}, ${g}, ${b}, 0.42)`
        : 'rgba(148, 153, 166, 0.22)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, height);
      ctx.moveTo(0, cy);
      ctx.lineTo(width, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      const glowRadius = active ? 44 : 30;
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, glowRadius);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${active ? 0.48 : 0.24})`);
      grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.08)`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      const ringR = active ? 13 + (reduced ? 0 : Math.sin(pulsePhase) * 1.6) : 10;
      ctx.strokeStyle = active ? '#ECEEF2' : `rgba(${r}, ${g}, ${b}, 0.85)`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = cfg.accentHex;
      ctx.beginPath();
      ctx.arc(cx, cy, active ? 4.2 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const currentHz = xToCutoff(coords.nx);
  const currentQ = yToResonance(coords.ny);

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Filter Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Crosshair className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            LPF XY Matrix
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
          <span className="text-[#9499A6]">
            CUTOFF <span className="text-[#ECEEF2]">{formatCutoff(currentHz)}</span>
          </span>
          <span className="text-[#9499A6]">
            Q <span className="text-[#ECEEF2]">{currentQ.toFixed(1)}</span>
          </span>
        </div>
      </div>

      {/* High-DPI XY Surface */}
      <div ref={containerRef} className="relative h-[240px] sm:h-[268px] w-full bg-[#0A0B0E] select-none">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block h-full w-full cursor-crosshair touch-none"
          aria-label="XY filter modulation pad"
        />
        <div className="pointer-events-none absolute left-3 bottom-2 font-mono text-[10px] text-[#636875]">
          {isPressed
            ? 'MODULATING FILTER'
            : holdEnabled
              ? 'COORDINATE LOCKED (HOLD)'
              : 'DRAG PAD TO MODULATE CUTOFF & Q'}
        </div>
      </div>

      {/* Bottom Controls Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleHold}
            aria-pressed={holdEnabled}
            className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer"
            style={
              holdEnabled
                ? {
                    borderColor: accentColor,
                    backgroundColor: `${accentColor}22`,
                    color: '#ECEEF2',
                  }
                : {
                    borderColor: '#2A2F40',
                    backgroundColor: '#161922',
                    color: '#9499A6',
                  }
            }
          >
            {holdEnabled ? (
              <Lock className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : (
              <Unlock className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
            <span>Hold {holdEnabled ? 'Locked' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleSound}
            aria-pressed={soundEnabled}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
              soundEnabled
                ? 'border-[#22C55E] bg-[#22C55E]/15 text-[#ECEEF2]'
                : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:border-[#363C50] hover:text-[#ECEEF2]'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.5} />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.5} />
            )}
            <span>{soundEnabled ? 'Synth On' : 'Tone Off'}</span>
          </button>
        </div>

        <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
          X: {(coords.nx * 100).toFixed(0)}% · Y: {((1 - coords.ny) * 100).toFixed(0)}%
        </span>
      </div>
    </div>
  );
};
