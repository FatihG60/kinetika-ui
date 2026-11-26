import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, BarChart3, Volume2, VolumeX, Waves } from 'lucide-react';

export type SpectrumDisplayMode = 'bars' | 'curve' | 'mirror';

export interface SpectrumAnalyzerProps {
  /** Visualization style for the 64 logarithmic frequency bands */
  mode?: SpectrumDisplayMode;
  /** Spectral input gain multiplier driving band excursion */
  sensitivity?: number;
  /** Gravity decay rate for peak-hold caps (higher drops faster) */
  peakDecay?: number;
  /** Toggles floating peak-hold caps / envelope lines */
  showPeakHold?: boolean;
  /** Primary accent color for spectral bars, curve glow, and active controls */
  accentColor?: string;
  /** Incrementing key that resets peak hold levels and phase */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

interface AudioEngine {
  ctx: AudioContext;
  masterGain: GainNode;
  oscA: OscillatorNode;
  oscB: OscillatorNode;
  subOsc: OscillatorNode;
  lfo: OscillatorNode;
  filter: BiquadFilterNode;
  analyser: AnalyserNode;
  freqData: Uint8Array<ArrayBuffer>;
}

const BAND_COUNT = 64;
const FREQ_LABELS = [
  { label: '20', t: 0.0 },
  { label: '50', t: 0.13 },
  { label: '100', t: 0.23 },
  { label: '250', t: 0.37 },
  { label: '500', t: 0.47 },
  { label: '1k', t: 0.57 },
  { label: '2k', t: 0.67 },
  { label: '5k', t: 0.8 },
  { label: '10k', t: 0.9 },
  { label: '20k', t: 0.985 },
];

const MODE_OPTIONS: {
  id: SpectrumDisplayMode;
  label: string;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'bars', label: 'Bars', icon: BarChart3 },
  { id: 'curve', label: 'Curve', icon: Activity },
  { id: 'mirror', label: 'Mirror', icon: Waves },
];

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

function bandIndexToHz(index: number, count: number): number {
  const t = count > 1 ? index / (count - 1) : 0;
  return 20 * Math.pow(1000, t);
}

function formatHz(hz: number): string {
  if (hz >= 1000) {
    return `${(hz / 1000).toFixed(hz >= 10000 ? 1 : 2)} kHz`;
  }
  return `${Math.round(hz)} Hz`;
}

export const SpectrumAnalyzer: React.FC<SpectrumAnalyzerProps> = ({
  mode = 'bars',
  sensitivity = 1.0,
  peakDecay = 0.4,
  showPeakHold = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [activeMode, setActiveMode] = useState<SpectrumDisplayMode>(mode);
  const [toneEnabled, setToneEnabled] = useState<boolean>(false);

  useEffect(() => {
    setActiveMode(mode);
  }, [mode]);

  const safeSensitivity = Number.isFinite(sensitivity)
    ? Math.max(0.4, Math.min(2.0, sensitivity))
    : 1.0;
  const safePeakDecay = Number.isFinite(peakDecay)
    ? Math.max(0.05, Math.min(1.0, peakDecay))
    : 0.4;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const readoutRef = useRef<HTMLSpanElement | null>(null);
  const audioRef = useRef<AudioEngine | null>(null);
  const levelsRef = useRef<Float32Array>(new Float32Array(BAND_COUNT));
  const peaksRef = useRef<Float32Array>(new Float32Array(BAND_COUNT));
  const peakHoldTimersRef = useRef<Float32Array>(new Float32Array(BAND_COUNT));
  const phaseRef = useRef<number>(0);

  const configRef = useRef<{
    mode: SpectrumDisplayMode;
    sensitivity: number;
    peakDecay: number;
    showPeakHold: boolean;
    accentRgb: HexRgb;
    accentHex: string;
  }>({
    mode: activeMode,
    sensitivity: safeSensitivity,
    peakDecay: safePeakDecay,
    showPeakHold,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
    accentHex: accentColor,
  });

  useEffect(() => {
    configRef.current = {
      mode: activeMode,
      sensitivity: safeSensitivity,
      peakDecay: safePeakDecay,
      showPeakHold,
      accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
      accentHex: accentColor,
    };
  }, [activeMode, safeSensitivity, safePeakDecay, showPeakHold, accentColor]);

  // Reset peaks and phase on replayKey change
  useEffect(() => {
    levelsRef.current.fill(0);
    peaksRef.current.fill(0);
    peakHoldTimersRef.current.fill(0);
    phaseRef.current = 0;
  }, [replayKey]);

  const stopAudioEngine = useCallback(() => {
    const engine = audioRef.current;
    if (!engine) return;
    audioRef.current = null;
    try {
      const now = engine.ctx.currentTime;
      engine.masterGain.gain.cancelScheduledValues(now);
      engine.masterGain.gain.setValueAtTime(engine.masterGain.gain.value, now);
      engine.masterGain.gain.linearRampToValueAtTime(0, now + 0.04);
      window.setTimeout(() => {
        try {
          engine.oscA.stop();
          engine.oscB.stop();
          engine.subOsc.stop();
          engine.lfo.stop();
        } catch {
          // Oscillators already stopped
        }
        engine.ctx.close().catch(() => {});
      }, 55);
    } catch {
      engine.ctx.close().catch(() => {});
    }
  }, []);

  useEffect(() => {
    return () => {
      stopAudioEngine();
    };
  }, [stopAudioEngine]);

  const handleToggleTone = () => {
    if (toneEnabled) {
      stopAudioEngine();
      setToneEnabled(false);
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
      masterGain.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.08);

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.setValueAtTime(-12, ctx.currentTime);
      limiter.knee.setValueAtTime(6, ctx.currentTime);
      limiter.ratio.setValueAtTime(12, ctx.currentTime);
      limiter.attack.setValueAtTime(0.003, ctx.currentTime);
      limiter.release.setValueAtTime(0.08, ctx.currentTime);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, ctx.currentTime);
      filter.Q.setValueAtTime(3.2, ctx.currentTime);

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.78;

      const oscA = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.setValueAtTime(110, ctx.currentTime);

      const oscB = ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.setValueAtTime(164.81, ctx.currentTime);

      const subOsc = ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(55, ctx.currentTime);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.28, ctx.currentTime);

      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(750, ctx.currentTime);

      const mixGain = ctx.createGain();
      mixGain.gain.setValueAtTime(0.45, ctx.currentTime);

      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      oscA.connect(mixGain);
      oscB.connect(mixGain);
      subOsc.connect(mixGain);
      mixGain.connect(filter);
      filter.connect(limiter);
      limiter.connect(analyser);
      analyser.connect(masterGain);
      masterGain.connect(ctx.destination);

      oscA.start();
      oscB.start();
      subOsc.start();
      lfo.start();

      audioRef.current = {
        ctx,
        masterGain,
        oscA,
        oscB,
        subOsc,
        lfo,
        filter,
        analyser,
        freqData: new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount)),
      };
      setToneEnabled(true);
    } catch {
      setToneEnabled(false);
    }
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
      x: 0,
      y: 0,
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.active = true;
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);

    let rafId = 0;
    let lastTime = performance.now();
    let readoutTimer = 0;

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
      const levels = levelsRef.current;
      const peaks = peaksRef.current;
      const holdTimers = peakHoldTimersRef.current;

      if (!reduced) {
        phaseRef.current += dt;
      }
      const t = reduced ? 1.25 : phaseRef.current;

      // Read live audio FFT if tone engine is active, else compute rich harmonic synth spectrum
      const engine = audioRef.current;
      let liveBins: Uint8Array<ArrayBuffer> | null = null;
      if (engine && engine.ctx.state === 'running') {
        engine.analyser.getByteFrequencyData(engine.freqData);
        liveBins = engine.freqData;
      }

      const padLeft = 36;
      const padRight = 14;
      const padTop = 16;
      const padBottom = 28;
      const plotW = Math.max(40, width - padLeft - padRight);
      const plotH = Math.max(40, height - padTop - padBottom);

      let maxBandVal = 0;
      let maxBandIdx = 0;

      // Update 64 log-spaced spectral bands
      const kickPulse = Math.pow(Math.max(0, Math.sin(t * 4.18)), 6);
      const snarePulse = Math.pow(Math.max(0, Math.sin(t * 4.18 - 1.55)), 10);
      const formantCenter = 0.42 + 0.16 * Math.sin(t * 0.85);

      for (let i = 0; i < BAND_COUNT; i++) {
        const u = i / (BAND_COUNT - 1);
        let target = 0;

        if (liveBins) {
          const hz = bandIndexToHz(i, BAND_COUNT);
          const nyquist = engine!.ctx.sampleRate * 0.5;
          const binFloat = (hz / nyquist) * liveBins.length;
          const bin0 = Math.min(liveBins.length - 1, Math.max(0, Math.floor(binFloat)));
          const bin1 = Math.min(liveBins.length - 1, bin0 + 1);
          const frac = binFloat - Math.floor(binFloat);
          const raw = (liveBins[bin0] * (1 - frac) + liveBins[bin1] * frac) / 255;
          const subtleMotion = 0.08 * Math.exp(-Math.pow((u - 0.18) / 0.14, 2)) * kickPulse;
          target = Math.min(1, raw * 1.15 * cfg.sensitivity + subtleMotion);
        } else {
          // Pink roll-off baseline + sweeping harmonic formants + transient peaks
          const bassEnv = 0.54 * Math.exp(-Math.pow((u - 0.11) / 0.11, 2)) * (0.45 + 0.55 * kickPulse);
          const subEnv = 0.42 * Math.exp(-Math.pow((u - 0.04) / 0.06, 2)) * (0.65 + 0.35 * Math.sin(t * 2.1));
          const midBody =
            0.46 * Math.exp(-Math.pow((u - formantCenter) / 0.14, 2)) * (0.6 + 0.4 * Math.sin(t * 1.7 + u * 5));
          const snareBody =
            0.38 * Math.exp(-Math.pow((u - 0.56) / 0.16, 2)) * snarePulse;
          const airHarmonic =
            (0.18 + 0.12 * Math.sin(t * 3.1 + i * 0.45)) *
            Math.exp(-Math.pow((u - 0.78) / 0.18, 2));
          const ripple =
            0.09 * Math.sin(u * 26 - t * 4.8) * Math.cos(u * 11 + t * 2.2) +
            0.05 * Math.sin(i * 1.7 + t * 7.2);

          const raw = Math.max(0.03, bassEnv + subEnv + midBody + snareBody + airHarmonic + ripple);
          target = Math.min(1, raw * cfg.sensitivity);
        }

        const riseRate = reduced ? 1 : 1 - Math.exp(-22 * dt);
        const fallRate = reduced ? 1 : 1 - Math.exp(-8.5 * dt);
        const lerp = target > levels[i] ? riseRate : fallRate;
        levels[i] += (target - levels[i]) * lerp;

        if (levels[i] >= peaks[i]) {
          peaks[i] = levels[i];
          holdTimers[i] = 0.36;
        } else if (!reduced) {
          if (holdTimers[i] > 0) {
            holdTimers[i] = Math.max(0, holdTimers[i] - dt);
          } else {
            peaks[i] = Math.max(levels[i], peaks[i] - cfg.peakDecay * 0.65 * dt);
          }
        } else {
          peaks[i] = levels[i];
        }

        if (levels[i] > maxBandVal) {
          maxBandVal = levels[i];
          maxBandIdx = i;
        }
      }

      // Clear stage
      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);

      const { r, g, b } = cfg.accentRgb;

      // Background grid & dB scale
      ctx.save();
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.textBaseline = 'middle';

      const dbTicks = [
        { label: '0', frac: 0.0 },
        { label: '-12', frac: 0.25 },
        { label: '-24', frac: 0.5 },
        { label: '-36', frac: 0.75 },
        { label: '-48', frac: 1.0 },
      ];

      if (cfg.mode === 'mirror') {
        const midY = padTop + plotH * 0.5;
        ctx.strokeStyle = 'rgba(42, 47, 64, 0.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padLeft, midY);
        ctx.lineTo(padLeft + plotW, midY);
        ctx.stroke();

        [-0.5, 0.5].forEach((offset) => {
          const y = midY + offset * plotH * 0.85;
          ctx.strokeStyle = 'rgba(30, 34, 48, 0.85)';
          ctx.beginPath();
          ctx.moveTo(padLeft, y);
          ctx.lineTo(padLeft + plotW, y);
          ctx.stroke();
        });

        ctx.fillStyle = '#636875';
        ctx.textAlign = 'right';
        ctx.fillText('0dB', padLeft - 6, midY);
        ctx.fillText('+L', padLeft - 6, padTop + 10);
        ctx.fillText('-R', padLeft - 6, padTop + plotH - 10);
      } else {
        for (const tick of dbTicks) {
          const y = padTop + tick.frac * plotH;
          ctx.strokeStyle = tick.frac === 1 ? 'rgba(42, 47, 64, 0.9)' : 'rgba(30, 34, 48, 0.85)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(padLeft, y);
          ctx.lineTo(padLeft + plotW, y);
          ctx.stroke();

          ctx.fillStyle = '#636875';
          ctx.textAlign = 'right';
          ctx.fillText(tick.label, padLeft - 6, y);
        }
      }

      // Vertical frequency grid & bottom labels
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (const fl of FREQ_LABELS) {
        const x = padLeft + fl.t * plotW;
        ctx.strokeStyle = 'rgba(30, 34, 48, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, padTop);
        ctx.lineTo(x, padTop + plotH);
        ctx.stroke();

        ctx.fillStyle = '#636875';
        ctx.fillText(fl.label, x, padTop + plotH + 8);
      }
      ctx.restore();

      // Draw spectrum according to selected mode
      if (cfg.mode === 'bars') {
        const slotW = plotW / BAND_COUNT;
        const barW = Math.max(1.5, slotW - Math.max(1.2, slotW * 0.28));
        const baseY = padTop + plotH;

        const barGrad = ctx.createLinearGradient(0, baseY, 0, padTop);
        barGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.26)`);
        barGrad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.82)`);
        barGrad.addColorStop(0.88, `rgba(${Math.min(255, r + 60)}, ${Math.min(255, g + 60)}, 255, 0.95)`);
        barGrad.addColorStop(1, '#ECEEF2');

        for (let i = 0; i < BAND_COUNT; i++) {
          const val = levels[i];
          const bh = Math.max(2, val * plotH);
          const x = padLeft + i * slotW + (slotW - barW) * 0.5;
          const y = baseY - bh;

          ctx.fillStyle = barGrad;
          ctx.fillRect(x, y, barW, bh);

          // Crisp luminous top edge
          ctx.fillStyle = `rgba(236, 238, 242, ${(0.35 + val * 0.55).toFixed(2)})`;
          ctx.fillRect(x, y, barW, Math.min(2, bh));

          if (cfg.showPeakHold) {
            const py = baseY - peaks[i] * plotH;
            ctx.fillStyle = peaks[i] > 0.88 ? '#EF4444' : '#ECEEF2';
            ctx.fillRect(x, Math.max(padTop, py - 2), barW, 1.8);
          }
        }
      } else if (cfg.mode === 'curve') {
        const baseY = padTop + plotH;
        const pts: { x: number; y: number }[] = [];
        for (let i = 0; i < BAND_COUNT; i++) {
          const x = padLeft + (i / (BAND_COUNT - 1)) * plotW;
          const y = baseY - levels[i] * plotH;
          pts.push({ x, y });
        }

        // Fill gradient under curve
        const areaGrad = ctx.createLinearGradient(0, padTop, 0, baseY);
        areaGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.44)`);
        areaGrad.addColorStop(0.65, `rgba(${r}, ${g}, ${b}, 0.14)`);
        areaGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.02)`);

        ctx.beginPath();
        ctx.moveTo(pts[0].x, baseY);
        ctx.lineTo(pts[0].x, pts[0].y);
        for (let i = 0; i < pts.length - 1; i++) {
          const xc = (pts[i].x + pts[i + 1].x) * 0.5;
          const yc = (pts[i].y + pts[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
        }
        const lastPt = pts[pts.length - 1];
        ctx.lineTo(lastPt.x, lastPt.y);
        ctx.lineTo(lastPt.x, baseY);
        ctx.closePath();
        ctx.fillStyle = areaGrad;
        ctx.fill();

        // Peak-hold ghost envelope
        if (cfg.showPeakHold) {
          ctx.beginPath();
          for (let i = 0; i < BAND_COUNT; i++) {
            const x = padLeft + (i / (BAND_COUNT - 1)) * plotW;
            const y = baseY - peaks[i] * plotH;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = 'rgba(236, 238, 242, 0.36)';
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Luminous main spectral curve
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 0; i < pts.length - 1; i++) {
          const xc = (pts[i].x + pts[i + 1].x) * 0.5;
          const yc = (pts[i].y + pts[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
        }
        ctx.lineTo(lastPt.x, lastPt.y);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.32)`;
        ctx.lineWidth = 5;
        ctx.stroke();

        ctx.strokeStyle = '#ECEEF2';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else {
        // Mirror mode
        const slotW = plotW / BAND_COUNT;
        const barW = Math.max(1.5, slotW - Math.max(1.2, slotW * 0.28));
        const midY = padTop + plotH * 0.5;
        const halfH = plotH * 0.47;

        const topGrad = ctx.createLinearGradient(0, midY, 0, midY - halfH);
        topGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.35)`);
        topGrad.addColorStop(0.75, `rgba(${r}, ${g}, ${b}, 0.9)`);
        topGrad.addColorStop(1, '#ECEEF2');

        const botGrad = ctx.createLinearGradient(0, midY, 0, midY + halfH);
        botGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.35)`);
        botGrad.addColorStop(0.75, `rgba(${r}, ${g}, ${b}, 0.72)`);
        botGrad.addColorStop(1, `rgba(148, 153, 166, 0.85)`);

        for (let i = 0; i < BAND_COUNT; i++) {
          const val = levels[i];
          const bh = Math.max(1.5, val * halfH);
          const x = padLeft + i * slotW + (slotW - barW) * 0.5;

          ctx.fillStyle = topGrad;
          ctx.fillRect(x, midY - bh, barW, bh);

          ctx.fillStyle = botGrad;
          ctx.fillRect(x, midY + 1, barW, bh * 0.88);

          if (cfg.showPeakHold) {
            const pOffset = peaks[i] * halfH;
            ctx.fillStyle = peaks[i] > 0.88 ? '#EF4444' : '#ECEEF2';
            ctx.fillRect(x, Math.max(padTop, midY - pOffset - 2), barW, 1.5);
            ctx.fillStyle = 'rgba(148, 153, 166, 0.55)';
            ctx.fillRect(x, Math.min(padTop + plotH - 2, midY + pOffset * 0.88 + 2), barW, 1.5);
          }
        }
      }

      // Interactive pointer crosshair inspector
      if (
        pointer.active &&
        pointer.x >= padLeft &&
        pointer.x <= padLeft + plotW &&
        pointer.y >= padTop &&
        pointer.y <= padTop + plotH
      ) {
        const relX = (pointer.x - padLeft) / plotW;
        const idx = Math.min(BAND_COUNT - 1, Math.max(0, Math.round(relX * (BAND_COUNT - 1))));
        const hoverHz = bandIndexToHz(idx, BAND_COUNT);
        const bandDb = -48 + levels[idx] * 48;

        ctx.save();
        ctx.strokeStyle = 'rgba(236, 238, 242, 0.28)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(pointer.x, padTop);
        ctx.lineTo(pointer.x, padTop + plotH);
        ctx.stroke();
        ctx.setLineDash([]);

        const label = `${formatHz(hoverHz)} · ${bandDb.toFixed(1)} dB`;
        ctx.font = '10px "JetBrains Mono", monospace';
        const tw = ctx.measureText(label).width + 12;
        const bx = Math.min(padLeft + plotW - tw - 4, Math.max(padLeft + 4, pointer.x + 8));
        const by = padTop + 6;
        ctx.fillStyle = '#161922';
        ctx.strokeStyle = '#2A2F40';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, tw, 20, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ECEEF2';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, bx + 6, by + 10);
        ctx.restore();
      }

      // Throttle DOM readout updates (~12Hz)
      readoutTimer += dt;
      if (readoutTimer >= 0.08 && readoutRef.current) {
        readoutTimer = 0;
        const peakDb = (-48 + maxBandVal * 48).toFixed(1);
        const domHz = formatHz(bandIndexToHz(maxBandIdx, BAND_COUNT));
        readoutRef.current.textContent = `${peakDb} dBFS · ${domHz}`;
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
    };
  }, []);

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Activity className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            FFT Spectrum // 64 Bands
          </span>
        </div>
        <span ref={readoutRef} className="font-mono text-[11px] tabular-nums text-[#9499A6]">
          -12.4 dBFS · 142 Hz
        </span>
      </div>

      {/* High-DPI Canvas Spectrum Plot */}
      <div ref={containerRef} className="relative h-[230px] sm:h-[260px] w-full bg-[#0A0B0E] select-none">
        <canvas
          ref={canvasRef}
          className="block h-full w-full cursor-crosshair"
          aria-label="64-band FFT spectrum analyzer"
        />
      </div>

      {/* Bottom Controls Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {MODE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = activeMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActiveMode(opt.id)}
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
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleToggleTone}
          aria-pressed={toneEnabled}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
            toneEnabled
              ? 'border-[#22C55E] bg-[#22C55E]/15 text-[#ECEEF2]'
              : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:border-[#363C50] hover:text-[#ECEEF2]'
          }`}
        >
          {toneEnabled ? (
            <Volume2 className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.5} />
          ) : (
            <VolumeX className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.5} />
          )}
          <span>{toneEnabled ? 'Tone Live' : 'Test Tone'}</span>
        </button>
      </div>
    </div>
  );
};
