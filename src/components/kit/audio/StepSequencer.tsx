import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Sliders, Square, Volume2, VolumeX } from 'lucide-react';

export type SequencerPresetId = 'four-on-floor' | 'breakbeat' | 'minimal';
export type SequencerTrackId = 'kick' | 'snare' | 'hihat' | 'sub';

export interface StepSequencerProps {
  /** Tempo in beats per minute (BPM) */
  bpm?: number;
  /** Off-beat sixteenth-note swing amount (0 to 50%) */
  swing?: number;
  /** Built-in drum & sub pattern preset */
  preset?: SequencerPresetId;
  /** Starts visual playhead sweep automatically on mount (audio remains off until clicked) */
  autoPlay?: boolean;
  /** Primary highlight color for active pads and playhead */
  accentColor?: string;
  /** Incrementing key to reset playhead and reload the current preset */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface TrackMeta {
  id: SequencerTrackId;
  label: string;
  subFreqs: number[];
}

const TRACKS: TrackMeta[] = [
  { id: 'kick', label: 'KICK', subFreqs: [] },
  { id: 'snare', label: 'SNARE', subFreqs: [] },
  { id: 'hihat', label: 'HIHAT', subFreqs: [] },
  {
    id: 'sub',
    label: 'SUB',
    subFreqs: [55, 55, 65.41, 55, 49, 49, 55, 61.74, 55, 55, 73.42, 65.41, 49, 55, 61.74, 49],
  },
];

const STEPS = 16;

type PatternMatrix = Record<SequencerTrackId, boolean[]>;

const PRESET_PATTERNS: Record<SequencerPresetId, PatternMatrix> = {
  'four-on-floor': {
    kick:  [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
    snare: [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, true],
    hihat: [false, false, true, false, false, false, true, false, false, false, true, false, false, true, true, false],
    sub:   [true, false, false, true, false, false, true, false, false, false, true, false, false, true, false, false],
  },
  breakbeat: {
    kick:  [true, false, false, true, false, false, true, false, false, false, true, false, false, true, false, false],
    snare: [false, false, false, false, true, false, false, true, false, true, false, false, true, false, false, false],
    hihat: [true, true, false, true, true, false, true, true, true, false, true, true, false, true, true, false],
    sub:   [true, false, false, false, false, false, true, false, false, true, false, false, false, false, true, false],
  },
  minimal: {
    kick:  [true, false, false, false, false, false, false, true, true, false, false, false, false, false, true, false],
    snare: [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
    hihat: [false, false, true, false, false, true, false, false, false, false, true, false, false, false, true, true],
    sub:   [true, false, false, false, false, false, false, false, false, false, true, false, false, false, false, false],
  },
};

const PRESET_LABELS: { id: SequencerPresetId; label: string }[] = [
  { id: 'four-on-floor', label: 'Four on Floor' },
  { id: 'breakbeat', label: 'Breakbeat' },
  { id: 'minimal', label: 'Minimal' },
];

function clonePattern(id: SequencerPresetId): PatternMatrix {
  const src = PRESET_PATTERNS[id];
  return {
    kick: [...src.kick],
    snare: [...src.snare],
    hihat: [...src.hihat],
    sub: [...src.sub],
  };
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function triggerDrumVoice(
  ctx: AudioContext,
  master: GainNode,
  noiseBuf: AudioBuffer,
  track: SequencerTrackId,
  stepIdx: number,
  subFreqs: number[],
) {
  const now = ctx.currentTime;
  if (track === 'kick') {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.11);
    g.gain.setValueAtTime(0.85, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.2);
    return;
  }

  if (track === 'snare') {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1100, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.42, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(master);
    noise.start(now);
    noise.stop(now + 0.14);

    const tone = ctx.createOscillator();
    const tg = ctx.createGain();
    tone.type = 'triangle';
    tone.frequency.setValueAtTime(185, now);
    tone.frequency.exponentialRampToValueAtTime(95, now + 0.07);
    tg.gain.setValueAtTime(0.32, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    tone.connect(tg);
    tg.connect(master);
    tone.start(now);
    tone.stop(now + 0.1);
    return;
  }

  if (track === 'hihat') {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6800, now);
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.24, now);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    noise.connect(hp);
    hp.connect(hg);
    hg.connect(master);
    noise.start(now);
    noise.stop(now + 0.055);
    return;
  }

  // SUB bass voice
  const osc = ctx.createOscillator();
  const lp = ctx.createBiquadFilter();
  const sg = ctx.createGain();
  const freq = subFreqs[stepIdx % subFreqs.length] ?? 55;
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(240, now);
  sg.gain.setValueAtTime(0.001, now);
  sg.gain.linearRampToValueAtTime(0.48, now + 0.012);
  sg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  osc.connect(lp);
  lp.connect(sg);
  sg.connect(master);
  osc.start(now);
  osc.stop(now + 0.24);
}

export const StepSequencer: React.FC<StepSequencerProps> = ({
  bpm = 124,
  swing = 15,
  preset = 'four-on-floor',
  autoPlay = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [localBpm, setLocalBpm] = useState<number>(bpm);
  const [localSwing, setLocalSwing] = useState<number>(swing);
  const [activePreset, setActivePreset] = useState<SequencerPresetId>(preset);
  const [pattern, setPattern] = useState<PatternMatrix>(() => clonePattern(preset));
  const [muted, setMuted] = useState<Record<SequencerTrackId, boolean>>({
    kick: false,
    snare: false,
    hihat: false,
    sub: false,
  });
  const [isPlaying, setIsPlaying] = useState<boolean>(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return autoPlay && !reduced;
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(0);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setIsPlaying(autoPlay && !reduced);
  }, [autoPlay]);

  useEffect(() => {
    setLocalBpm(Math.max(80, Math.min(160, Math.round(bpm))));
  }, [bpm]);

  useEffect(() => {
    setLocalSwing(Math.max(0, Math.min(50, Math.round(swing))));
  }, [swing]);

  useEffect(() => {
    setActivePreset(preset);
    setPattern(clonePattern(preset));
  }, [preset, replayKey]);

  useEffect(() => {
    setCurrentStep(0);
  }, [replayKey]);

  const patternRef = useRef<PatternMatrix>(pattern);
  const mutedRef = useRef<Record<SequencerTrackId, boolean>>(muted);
  const bpmRef = useRef<number>(localBpm);
  const swingRef = useRef<number>(localSwing);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  const stepRef = useRef<number>(currentStep);

  useEffect(() => {
    stepRef.current = currentStep;
  }, [currentStep]);

  useEffect(() => {
    patternRef.current = pattern;
  }, [pattern]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    bpmRef.current = localBpm;
  }, [localBpm]);

  useEffect(() => {
    swingRef.current = localSwing;
  }, [localSwing]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const audioRef = useRef<{
    ctx: AudioContext;
    master: GainNode;
    noiseBuf: AudioBuffer;
  } | null>(null);

  const closeAudio = useCallback(() => {
    const engine = audioRef.current;
    if (!engine) return;
    audioRef.current = null;
    try {
      engine.master.gain.setValueAtTime(0, engine.ctx.currentTime);
    } catch {
      // Ignore gain mute failure during shutdown
    }
    engine.ctx.close().catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      closeAudio();
    };
  }, [closeAudio]);

  const ensureAudioContextFromUserGesture = (): boolean => {
    if (audioRef.current) {
      if (audioRef.current.ctx.state === 'suspended') {
        void audioRef.current.ctx.resume();
      }
      return true;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.12, ctx.currentTime);
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.setValueAtTime(-10, ctx.currentTime);
      limiter.knee.setValueAtTime(6, ctx.currentTime);
      limiter.ratio.setValueAtTime(12, ctx.currentTime);
      limiter.attack.setValueAtTime(0.002, ctx.currentTime);
      limiter.release.setValueAtTime(0.08, ctx.currentTime);
      limiter.connect(master);
      master.connect(ctx.destination);
      const noiseBuf = createNoiseBuffer(ctx, 0.25);
      audioRef.current = { ctx, master: limiter as unknown as GainNode, noiseBuf };
      return true;
    } catch {
      return false;
    }
  };

  const fireStepAudio = useCallback((stepIdx: number) => {
    const engine = audioRef.current;
    if (!engine || !soundEnabledRef.current || engine.ctx.state !== 'running') return;
    const mat = patternRef.current;
    const mut = mutedRef.current;
    for (const track of TRACKS) {
      if (!mut[track.id] && mat[track.id][stepIdx]) {
        triggerDrumVoice(engine.ctx, engine.master, engine.noiseBuf, track.id, stepIdx, track.subFreqs);
      }
    }
  }, []);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      if (audioRef.current && audioRef.current.ctx.state === 'running') {
        void audioRef.current.ctx.suspend();
      }
      return;
    }

    // Lazily unlock/start Web Audio inside the Play click handler when audio is armed
    if (soundEnabled) {
      ensureAudioContextFromUserGesture();
    }
    setIsPlaying(true);
    fireStepAudio(currentStep);
  };

  const handleToggleSound = () => {
    if (soundEnabled) {
      setSoundEnabled(false);
      closeAudio();
      return;
    }

    const ok = ensureAudioContextFromUserGesture();
    if (ok) {
      setSoundEnabled(true);
    }
  };

  // Visual + optional-audio step clock (never creates AudioContext inside useEffect)
  useEffect(() => {
    if (!isPlaying) return undefined;

    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let stepCursor = stepRef.current;

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const stepDurationSec = (stepIndex: number): number => {
      const baseSixteenth = 60 / Math.max(60, bpmRef.current) / 4;
      const swingFactor = (swingRef.current / 100) * 0.45;
      return stepIndex % 2 === 0
        ? baseSixteenth * (1 + swingFactor)
        : baseSixteenth * (1 - swingFactor);
    };

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const intervalMultiplier = reducedMotionMq?.matches ? 2.0 : 1.0;
      elapsed += dt;

      const needed = stepDurationSec(stepCursor) * intervalMultiplier;
      if (elapsed >= needed) {
        elapsed -= needed;
        stepCursor = (stepCursor + 1) % STEPS;
        setCurrentStep(stepCursor);
        fireStepAudio(stepCursor);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isPlaying, fireStepAudio]);

  const handleToggleCell = (trackId: SequencerTrackId, stepIdx: number) => {
    setPattern((prev) => {
      const nextTrack = [...prev[trackId]];
      nextTrack[stepIdx] = !nextTrack[stepIdx];
      return { ...prev, [trackId]: nextTrack };
    });
  };

  const handleSelectPreset = (id: SequencerPresetId) => {
    setActivePreset(id);
    setPattern(clonePattern(id));
  };

  const handleClearPattern = () => {
    setPattern({
      kick: Array(STEPS).fill(false),
      snare: Array(STEPS).fill(false),
      hihat: Array(STEPS).fill(false),
      sub: Array(STEPS).fill(false),
    });
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Transport & Preset Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-pressed={isPlaying}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[11px] font-medium transition-colors cursor-pointer"
            style={
              isPlaying
                ? {
                    borderColor: accentColor,
                    backgroundColor: `${accentColor}26`,
                    color: '#ECEEF2',
                  }
                : {
                    borderColor: '#2A2F40',
                    backgroundColor: '#161922',
                    color: '#ECEEF2',
                  }
            }
          >
            {isPlaying ? (
              <Square className="h-3 w-3 fill-current" strokeWidth={1.5} />
            ) : (
              <Play className="h-3 w-3 fill-current" strokeWidth={1.5} />
            )}
            <span>{isPlaying ? 'Stop' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleSound}
            aria-pressed={soundEnabled}
            className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[11px] transition-colors cursor-pointer ${
              soundEnabled
                ? 'border-[#22C55E] bg-[#22C55E]/15 text-[#ECEEF2]'
                : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:border-[#363C50] hover:text-[#ECEEF2]'
            }`}
            title="Enable Web Audio drum synthesis"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.5} />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.5} />
            )}
            <span className="hidden sm:inline">{soundEnabled ? 'Synth On' : 'Synth Off'}</span>
          </button>
        </div>

        {/* Preset Pills */}
        <div className="flex flex-wrap items-center gap-1">
          {PRESET_LABELS.map((p) => {
            const active = activePreset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPreset(p.id)}
                className={`rounded border px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3B82F6]/70 bg-[#192338] text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
                style={
                  active
                    ? { borderColor: accentColor, backgroundColor: `${accentColor}22` }
                    : undefined
                }
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4x16 Sequencer Grid */}
      <div className="bg-[#0A0B0E] px-3 py-3.5 sm:px-4">
        {/* Beat Markers Header */}
        <div className="mb-1.5 flex items-center gap-2">
          <div className="w-14 shrink-0 font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
            STEP {(currentStep + 1).toString().padStart(2, '0')}
          </div>
          <div
            className="grid flex-1 gap-1"
            style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}
          >
            {Array.from({ length: STEPS }, (_, idx) => {
              const isHead = idx === currentStep;
              const isBeatStart = idx % 4 === 0;
              return (
                <div
                  key={idx}
                  className="flex flex-col items-center justify-center font-mono text-[9px] tabular-nums"
                >
                  <span
                    className={
                      isHead
                        ? 'font-semibold text-[#ECEEF2]'
                        : isBeatStart
                          ? 'text-[#9499A6]'
                          : 'text-[#636875]/60'
                    }
                  >
                    {isBeatStart ? Math.floor(idx / 4) + 1 : '·'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Track Rows */}
        <div className="space-y-1.5">
          {TRACKS.map((track) => {
            const isMuted = muted[track.id];
            const row = pattern[track.id];
            return (
              <div key={track.id} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setMuted((prev) => ({ ...prev, [track.id]: !prev[track.id] }))
                  }
                  aria-pressed={isMuted}
                  title={`Toggle ${track.label} mute`}
                  className={`flex h-7 w-14 shrink-0 items-center justify-between rounded border px-1.5 font-mono text-[10px] font-medium transition-colors cursor-pointer ${
                    isMuted
                      ? 'border-[#2A2F40] bg-[#11131B] text-[#636875] line-through'
                      : 'border-[#2A2F40] bg-[#161922] text-[#ECEEF2] hover:border-[#3A4158]'
                  }`}
                >
                  <span>{track.label}</span>
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: isMuted
                        ? '#363C50'
                        : row[currentStep] && isPlaying
                          ? '#22C55E'
                          : accentColor,
                    }}
                  />
                </button>

                <div
            className="grid flex-1 gap-1"
            style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}
          >
                  {row.map((active, stepIdx) => {
                    const isHead = stepIdx === currentStep;
                    const isBeatBlock = Math.floor(stepIdx / 4) % 2 === 0;
                    const triggered = isHead && active && !isMuted && isPlaying;
                    return (
                      <button
                        key={stepIdx}
                        type="button"
                        onClick={() => handleToggleCell(track.id, stepIdx)}
                        aria-label={`${track.label} step ${stepIdx + 1}`}
                        aria-pressed={active}
                        className={`relative h-7 w-full rounded-[4px] border transition-all cursor-pointer ${
                          active
                            ? isMuted
                              ? 'border-[#2A2F40] bg-[#232838]'
                              : 'text-white'
                            : isBeatBlock
                              ? 'border-[#1E2230] bg-[#141720] hover:border-[#2E3548]'
                              : 'border-[#1A1E2A] bg-[#0F1117] hover:border-[#2E3548]'
                        }`}
                        style={{
                          ...(active && !isMuted
                            ? {
                                borderColor: triggered ? '#ECEEF2' : accentColor,
                                backgroundColor: triggered ? accentColor : `${accentColor}99`,
                                boxShadow: triggered ? `0 0 10px ${accentColor}AA` : undefined,
                              }
                            : {}),
                          ...(isHead && !active
                            ? {
                                borderColor: 'rgba(236, 238, 242, 0.32)',
                                backgroundColor: 'rgba(236, 238, 242, 0.06)',
                              }
                            : {}),
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom BPM & Swing Sliders */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-[11px] font-mono text-[#9499A6]">
            <Sliders className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.5} />
            <span>BPM</span>
            <input
              type="range"
              min={80}
              max={160}
              step={2}
              value={localBpm}
              onChange={(e) => setLocalBpm(Number(e.target.value))}
              className="studio-range w-20 sm:w-24"
              aria-label="Sequencer BPM"
            />
            <span className="w-8 tabular-nums text-[#ECEEF2]">{localBpm}</span>
          </label>

          <label className="flex items-center gap-2 text-[11px] font-mono text-[#9499A6]">
            <span>SWING</span>
            <input
              type="range"
              min={0}
              max={50}
              step={5}
              value={localSwing}
              onChange={(e) => setLocalSwing(Number(e.target.value))}
              className="studio-range w-16 sm:w-20"
              aria-label="Sequencer Swing"
            />
            <span className="w-8 tabular-nums text-[#ECEEF2]">{localSwing}%</span>
          </label>
        </div>

        <button
          type="button"
          onClick={handleClearPattern}
          className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
          <span>Clear</span>
        </button>
      </div>
    </div>
  );
};
