import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Music2, Play, RotateCcw, Square, Volume2, VolumeX } from 'lucide-react';

export type RhythmDensity = 'chill' | 'groove' | 'hyper';

export interface MiniSynthRhythmTapProps {
  /** Chart tempo in beats per minute (80 to 160) */
  bpm?: number;
  /** Note scroll velocity multiplier (1.0 to 2.5) */
  noteSpeed?: number;
  /** Note pattern density preset */
  density?: RhythmDensity;
  /** Primary highlight color for hit receptors, bursts, and combo badge */
  accentColor?: string;
  /** Incrementing key to reset score, combo, and note chart */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

type JudgmentKind = 'PERFECT' | 'GOOD' | 'MISS';

interface LaneNote {
  id: number;
  lane: number;
  targetTime: number;
  hit: boolean;
  missed: boolean;
}

interface HitEffect {
  lane: number;
  kind: JudgmentKind;
  age: number;
}

interface SynthAudioEngine {
  ctx: AudioContext;
  limiter: DynamicsCompressorNode;
  masterGain: GainNode;
}

const LANE_KEYS = ['D', 'F', 'J', 'K'] as const;
const LANE_FREQS = [261.63, 311.13, 392.0, 466.16] as const;

// Deterministic 16-beat rhythmic bar charts
const CHARTS: Record<RhythmDensity, ReadonlyArray<[number, number]>> = {
  chill: [
    [0, 0],
    [1, 1],
    [2, 2],
    [3, 3],
    [4, 0],
    [5, 2],
    [6, 1],
    [7, 3],
    [8, 0],
    [9, 1],
    [10, 2],
    [11, 3],
    [12, 2],
    [13, 1],
    [14, 0],
    [15, 3],
  ],
  groove: [
    [0, 0],
    [0.5, 2],
    [1.5, 1],
    [2, 3],
    [3, 0],
    [3.5, 1],
    [4, 2],
    [5, 3],
    [5.5, 1],
    [6.5, 0],
    [7, 2],
    [8, 0],
    [8.5, 3],
    [9.5, 1],
    [10, 2],
    [11, 0],
    [12, 1],
    [12.5, 3],
    [13.5, 2],
    [14, 0],
    [15, 3],
  ],
  hyper: [
    [0, 0],
    [0.5, 1],
    [1, 2],
    [1.5, 3],
    [2, 2],
    [2.5, 1],
    [3, 0],
    [3.5, 2],
    [4, 3],
    [4.5, 1],
    [5, 0],
    [5.5, 2],
    [6, 3],
    [6.5, 1],
    [7, 2],
    [7.5, 0],
    [8, 1],
    [8.5, 3],
    [9, 2],
    [9.5, 0],
    [10, 1],
    [10.5, 3],
    [11, 2],
    [11.5, 0],
    [12, 0],
    [12.5, 2],
    [13, 1],
    [13.5, 3],
    [14, 2],
    [14.5, 0],
    [15, 1],
    [15.5, 3],
  ],
};

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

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

function buildInitialNotes(density: RhythmDensity, bpm: number): LaneNote[] {
  const beatSec = 60 / bpm;
  const chart = CHARTS[density];
  const notes: LaneNote[] = [];
  let id = 1;
  // Seed 2 cycles ahead for immediate visual layout and continuous play
  for (let cycle = 0; cycle < 3; cycle += 1) {
    for (let i = 0; i < chart.length; i += 1) {
      const [beat, lane] = chart[i];
      notes.push({
        id: id++,
        lane,
        targetTime: (cycle * 16 + beat + 2.2) * beatSec,
        hit: false,
        missed: false,
      });
    }
  }
  return notes;
}

export const MiniSynthRhythmTap: React.FC<MiniSynthRhythmTapProps> = ({
  bpm = 110,
  noteSpeed = 1.5,
  density = 'groove',
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeBpm = clamp(Math.round(finiteOr(bpm, 110)), 80, 160);
  const safeSpeed = clamp(finiteOr(noteSpeed, 1.5), 1.0, 2.5);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [lastJudgment, setLastJudgment] = useState<JudgmentKind | null>(null);
  const [accuracy, setAccuracy] = useState<number>(100);
  const [activePad, setActivePad] = useState<number | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<SynthAudioEngine | null>(null);

  const songTimeRef = useRef<number>(0.45);
  const notesRef = useRef<LaneNote[]>(buildInitialNotes(density, safeBpm));
  const effectsRef = useRef<HitEffect[]>([]);
  const padFlashRef = useRef<Float32Array>(new Float32Array(4));
  const nextCycleRef = useRef<number>(3);
  const nextNoteIdRef = useRef<number>(notesRef.current.length + 1);
  const statsRef = useRef({ score: 0, combo: 0, perfect: 0, good: 0, miss: 0 });
  const renderNowRef = useRef<(() => void) | null>(null);

  const configRef = useRef({
    bpm: safeBpm,
    noteSpeed: safeSpeed,
    density,
    isPlaying,
    soundEnabled,
    accentHex: accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  });

  configRef.current = {
    bpm: safeBpm,
    noteSpeed: safeSpeed,
    density,
    isPlaying,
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

  const ensureAudioFromGesture = (): SynthAudioEngine | null => {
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
      limiter.threshold.setValueAtTime(-12, ctx.currentTime);
      limiter.knee.setValueAtTime(6, ctx.currentTime);
      limiter.ratio.setValueAtTime(12, ctx.currentTime);
      limiter.attack.setValueAtTime(0.002, ctx.currentTime);
      limiter.release.setValueAtTime(0.08, ctx.currentTime);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.11, ctx.currentTime);

      limiter.connect(masterGain);
      masterGain.connect(ctx.destination);

      const engine = { ctx, limiter, masterGain };
      audioRef.current = engine;
      return engine;
    } catch {
      return null;
    }
  };

  const triggerSynthNote = (lane: number, quality: JudgmentKind) => {
    if (!configRef.current.soundEnabled) return;
    const engine = ensureAudioFromGesture();
    if (!engine) return;
    const { ctx, limiter } = engine;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const baseFreq = LANE_FREQS[lane % LANE_FREQS.length];
    osc.type = quality === 'MISS' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(quality === 'MISS' ? baseFreq * 0.5 : baseFreq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(quality === 'PERFECT' ? 2400 : 1200, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.18);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(quality === 'MISS' ? 0.18 : 0.65, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(limiter);
    osc.start(now);
    osc.stop(now + 0.24);
  };

  const resetGame = useCallback(
    (autoStart: boolean) => {
      songTimeRef.current = 0.45;
      notesRef.current = buildInitialNotes(density, safeBpm);
      effectsRef.current = [];
      padFlashRef.current.fill(0);
      nextCycleRef.current = 3;
      nextNoteIdRef.current = notesRef.current.length + 1;
      statsRef.current = { score: 0, combo: 0, perfect: 0, good: 0, miss: 0 };
      setScore(0);
      setCombo(0);
      setAccuracy(100);
      setLastJudgment(null);
      setIsPlaying(autoStart);
      renderNowRef.current?.();
    },
    [density, safeBpm],
  );

  useEffect(() => {
    resetGame(false);
  }, [density, safeBpm, replayKey, resetGame]);

  const syncStatsToReact = (kind: JudgmentKind | null) => {
    const st = statsRef.current;
    const judged = st.perfect + st.good + st.miss;
    const acc = judged > 0 ? Math.round(((st.perfect + st.good * 0.6) / judged) * 100) : 100;
    setScore(st.score);
    setCombo(st.combo);
    setAccuracy(acc);
    if (kind) setLastJudgment(kind);
  };

  const triggerLaneHit = useCallback(
    (lane: number) => {
      if (lane < 0 || lane > 3) return;
      padFlashRef.current[lane] = 1;
      setActivePad(lane);
      window.setTimeout(() => {
        setActivePad((curr) => (curr === lane ? null : curr));
      }, 90);

      // Start playback automatically if user taps a pad directly
      if (!configRef.current.isPlaying) {
        setIsPlaying(true);
      }

      const nowTime = songTimeRef.current;
      let bestNote: LaneNote | null = null;
      let bestDiff = Infinity;

      const notes = notesRef.current;
      for (let i = 0; i < notes.length; i += 1) {
        const n = notes[i];
        if (n.lane !== lane || n.hit || n.missed) continue;
        const diff = Math.abs(n.targetTime - nowTime);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestNote = n;
        }
      }

      let judgment: JudgmentKind | null = null;
      if (bestNote && bestDiff <= 0.065) {
        bestNote.hit = true;
        judgment = 'PERFECT';
        statsRef.current.perfect += 1;
        statsRef.current.combo += 1;
        const mult = Math.min(4, 1 + Math.floor(statsRef.current.combo / 5));
        statsRef.current.score += 100 * mult;
      } else if (bestNote && bestDiff <= 0.145) {
        bestNote.hit = true;
        judgment = 'GOOD';
        statsRef.current.good += 1;
        statsRef.current.combo += 1;
        const mult = Math.min(4, 1 + Math.floor(statsRef.current.combo / 5));
        statsRef.current.score += 50 * mult;
      } else if (bestNote && bestDiff <= 0.24) {
        bestNote.missed = true;
        judgment = 'MISS';
        statsRef.current.miss += 1;
        statsRef.current.combo = 0;
      }

      if (judgment) {
        effectsRef.current.push({ lane, kind: judgment, age: 0 });
        syncStatsToReact(judgment);
        triggerSynthNote(lane, judgment);
      } else {
        triggerSynthNote(lane, 'GOOD');
      }

      renderNowRef.current?.();
    },
    [],
  );

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (soundEnabled) {
      ensureAudioFromGesture();
    }
    setIsPlaying(true);
    rootRef.current?.focus();
  };

  const handleToggleSound = () => {
    if (soundEnabled) {
      setSoundEnabled(false);
      closeAudio();
      return;
    }
    setSoundEnabled(true);
    ensureAudioFromGesture();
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

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReducedMotion = Boolean(motionMq?.matches);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width || container.clientWidth || 560));
      height = Math.max(1, Math.floor(rect.height || container.clientHeight || 260));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    const drawFrame = () => {
      const cfg = configRef.current;
      const { r, g, b } = cfg.accentRgb;

      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);

      const boardW = Math.min(width - 28, 420);
      const leftX = (width - boardW) * 0.5;
      const laneW = boardW / 4;
      const targetY = height - 40;
      const pixelsPerSec = 135 * cfg.noteSpeed;

      // Lane backgrounds and separators
      for (let i = 0; i < 4; i += 1) {
        const lx = leftX + i * laneW;
        const flash = padFlashRef.current[i];

        ctx.fillStyle = i % 2 === 0 ? '#0D1017' : '#0B0D13';
        ctx.fillRect(lx, 0, laneW, height);

        if (flash > 0.02) {
          const grad = ctx.createLinearGradient(0, targetY - 120, 0, height);
          grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
          grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${(flash * 0.28).toFixed(3)})`);
          ctx.fillStyle = grad;
          ctx.fillRect(lx, targetY - 120, laneW, height - (targetY - 120));
        }

        ctx.strokeStyle = '#1E2230';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, height);
        ctx.stroke();
      }
      ctx.strokeStyle = '#1E2230';
      ctx.beginPath();
      ctx.moveTo(leftX + boardW, 0);
      ctx.lineTo(leftX + boardW, height);
      ctx.stroke();

      // Beat grid lines
      const beatSec = 60 / cfg.bpm;
      const songTime = songTimeRef.current;
      const firstBeat = Math.floor(songTime / beatSec);
      ctx.strokeStyle = 'rgba(42, 47, 64, 0.45)';
      ctx.lineWidth = 1;
      for (let bt = firstBeat; bt < firstBeat + 10; bt += 1) {
        const y = targetY - (bt * beatSec - songTime) * pixelsPerSec;
        if (y < 0 || y > targetY) continue;
        ctx.beginPath();
        ctx.moveTo(leftX, y);
        ctx.lineTo(leftX + boardW, y);
        ctx.stroke();
      }

      // Hit receptor bar
      ctx.fillStyle = 'rgba(22, 25, 34, 0.85)';
      ctx.fillRect(leftX, targetY - 8, boardW, 16);
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.55)`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(leftX, targetY);
      ctx.lineTo(leftX + boardW, targetY);
      ctx.stroke();

      for (let i = 0; i < 4; i += 1) {
        const cx = leftX + (i + 0.5) * laneW;
        const flash = padFlashRef.current[i];
        ctx.fillStyle = flash > 0.1 ? cfg.accentHex : '#161922';
        ctx.strokeStyle = flash > 0.1 ? '#ECEEF2' : '#2A2F40';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(cx - laneW * 0.34, targetY - 7, laneW * 0.68, 14, 5);
        ctx.fill();
        ctx.stroke();

        // Key label inside receptor
        ctx.fillStyle = flash > 0.1 ? '#0A0B0E' : '#9499A6';
        ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(LANE_KEYS[i], cx, targetY + 0.5);
      }

      // Falling notes
      const notes = notesRef.current;
      for (let i = 0; i < notes.length; i += 1) {
        const n = notes[i];
        if (n.hit) continue;
        const y = targetY - (n.targetTime - songTime) * pixelsPerSec;
        if (y < -20 || y > height + 16) continue;

        const nx = leftX + n.lane * laneW + laneW * 0.14;
        const nw = laneW * 0.72;
        const nh = 12;

        ctx.fillStyle = n.missed ? 'rgba(239, 68, 68, 0.4)' : cfg.accentHex;
        ctx.strokeStyle = n.missed ? '#EF4444' : '#ECEEF2';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(nx, y - nh * 0.5, nw, nh, 4);
        ctx.fill();
        ctx.stroke();
      }

      // Hit burst feedback
      const effects = effectsRef.current;
      for (let i = 0; i < effects.length; i += 1) {
        const ef = effects[i];
        const alpha = clamp(1 - ef.age / 0.45, 0, 1);
        const cx = leftX + (ef.lane + 0.5) * laneW;
        const col =
          ef.kind === 'PERFECT'
            ? `rgba(96, 165, 250, ${alpha.toFixed(2)})`
            : ef.kind === 'GOOD'
              ? `rgba(34, 197, 94, ${alpha.toFixed(2)})`
              : `rgba(239, 68, 68, ${alpha.toFixed(2)})`;

        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, targetY, 10 + ef.age * 70, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = col;
        ctx.font = '700 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(ef.kind, cx, targetY - 18 - ef.age * 36);
      }
    };

    renderNowRef.current = drawFrame;
    drawFrame();

    let rafId = 0;
    let lastTime = performance.now();

    const stepSimulation = (dt: number) => {
      const cfg = configRef.current;
      for (let i = 0; i < 4; i += 1) {
        padFlashRef.current[i] = Math.max(0, padFlashRef.current[i] - dt * 5.2);
      }

      const effects = effectsRef.current;
      for (let i = effects.length - 1; i >= 0; i -= 1) {
        effects[i].age += dt;
        if (effects[i].age > 0.45) {
          effects.splice(i, 1);
        }
      }

      if (!cfg.isPlaying) return;

      songTimeRef.current += dt;
      const nowTime = songTimeRef.current;
      const beatSec = 60 / cfg.bpm;
      const chart = CHARTS[cfg.density];

      // Append future chart cycles seamlessly
      const horizonTime = nowTime + 6 * beatSec;
      while ((nextCycleRef.current * 16 + 2.2) * beatSec < horizonTime) {
        const cycle = nextCycleRef.current;
        for (let i = 0; i < chart.length; i += 1) {
          const [beat, lane] = chart[i];
          notesRef.current.push({
            id: nextNoteIdRef.current++,
            lane,
            targetTime: (cycle * 16 + beat + 2.2) * beatSec,
            hit: false,
            missed: false,
          });
        }
        nextCycleRef.current += 1;
      }

      // Detect passed missed notes
      let newMiss = false;
      const notes = notesRef.current;
      for (let i = 0; i < notes.length; i += 1) {
        const n = notes[i];
        if (!n.hit && !n.missed && nowTime - n.targetTime > 0.16) {
          n.missed = true;
          statsRef.current.miss += 1;
          statsRef.current.combo = 0;
          effectsRef.current.push({ lane: n.lane, kind: 'MISS', age: 0 });
          newMiss = true;
        }
      }

      if (notes.length > 90) {
        notesRef.current = notes.filter((n) => n.targetTime > nowTime - 1.2);
      }

      if (newMiss) {
        syncStatsToReact('MISS');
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
      if (Number.isFinite(dt)) {
        stepSimulation(dt);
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

    const onPointerDownCanvas = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0) return;
      const boardW = Math.min(width - 28, 420);
      const leftX = (width - boardW) * 0.5;
      const laneW = boardW / 4;
      const localX = e.clientX - rect.left;
      const lane = Math.floor((localX - leftX) / laneW);
      if (lane >= 0 && lane < 4) {
        triggerLaneHit(lane);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    motionMq?.addEventListener('change', onMotionChange);
    canvas.addEventListener('pointerdown', onPointerDownCanvas);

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
      canvas.removeEventListener('pointerdown', onPointerDownCanvas);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [triggerLaneHit]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.repeat) return;
    const key = e.key.toUpperCase();
    const laneIdx = LANE_KEYS.indexOf(key as (typeof LANE_KEYS)[number]);
    if (laneIdx !== -1) {
      e.preventDefault();
      triggerLaneHit(laneIdx);
    }
  };

  const multiplier = Math.min(4, 1 + Math.floor(combo / 5));

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={`w-full max-w-[600px] rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-2xl select-none overflow-hidden focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#3B82F6] ${className}`}
    >
      {/* Telemetry Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#161922]/90 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#0F1117]">
            <Music2 className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          </span>
          <div>
            <div className="text-[12.5px] font-semibold text-[#ECEEF2]">
              Mini Synth Rhythm Tap
            </div>
            <div className="font-mono text-[10px] text-[#636875]">
              {safeBpm} BPM · KEYS D / F / J / K
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-[#1E2230] bg-[#0A0B0E] px-2.5 py-1 font-mono text-[11px] tabular-nums">
          <span className="text-[#ECEEF2]">{score}</span>
          <span className="text-[#2A2F40]">|</span>
          <span style={{ color: combo >= 5 ? accentColor : '#9499A6' }}>
            {combo}x ({multiplier}X)
          </span>
          <span className="text-[#2A2F40]">|</span>
          <span className="text-[#22C55E]">{accuracy}%</span>
          {lastJudgment && (
            <>
              <span className="text-[#2A2F40]">|</span>
              <span
                className={
                  lastJudgment === 'PERFECT'
                    ? 'text-[#60A5FA]'
                    : lastJudgment === 'GOOD'
                      ? 'text-[#22C55E]'
                      : 'text-[#EF4444]'
                }
              >
                {lastJudgment}
              </span>
            </>
          )}
        </div>
      </div>

      {/* 4-Lane Rhythm Canvas */}
      <div ref={containerRef} className="relative h-[230px] w-full bg-[#0A0B0E]">
        <canvas
          ref={canvasRef}
          aria-label="4-lane rhythm timing canvas"
          className="block h-full w-full cursor-pointer"
        />
      </div>

      {/* Direct Tactile Pads + Transport */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#161922]/75 px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          {LANE_KEYS.map((k, idx) => (
            <button
              key={k}
              type="button"
              onPointerDown={() => triggerLaneHit(idx)}
              className={`h-8 w-10 rounded-md border font-mono text-[12px] font-semibold transition-transform cursor-pointer ${
                activePad === idx
                  ? 'scale-95 border-[#3B82F6] bg-[#192338] text-[#ECEEF2]'
                  : 'border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:border-[#3B82F6]/60 hover:text-[#ECEEF2]'
              }`}
            >
              {k}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={soundEnabled ? 'Mute synth audio' : 'Enable synth audio'}
            className={`inline-flex h-8 items-center gap-1.5 rounded border px-2.5 text-[11.5px] font-medium transition-colors cursor-pointer ${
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
            onClick={handleTogglePlay}
            className="inline-flex h-8 items-center gap-1.5 rounded border border-[#3B82F6]/50 bg-[#192338] px-3 text-[11.5px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#22304D] cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Square className="h-3 w-3 text-[#EF4444]" strokeWidth={2} />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 text-[#22C55E]" strokeWidth={2} />
                <span>Start</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => resetGame(false)}
            aria-label="Reset rhythm chart"
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#2A2F40] bg-[#0F1117] text-[#9499A6] transition-colors hover:border-[#3B82F6]/60 hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </div>
  );
};
