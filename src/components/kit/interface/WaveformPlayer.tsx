import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioLines, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';

export interface WaveformPlayerProps {
  /** Track or telemetry stream title */
  title?: string;
  /** Subtitle or audio format metadata */
  subtitle?: string;
  /** Total track duration in seconds */
  durationSec?: number;
  /** Number of rendered vertical waveform bars */
  barCount?: number;
  /** Gap between bars in pixels */
  barGap?: number;
  /** Synthesize subtle harmonic Web Audio playback tone on user play */
  soundEnabled?: boolean;
  /** Show 1x / 1.5x / 2x playback speed cycle button */
  showSpeedControl?: boolean;
  /** Accent color for played waveform bars and active controls */
  accentColor?: string;
  /** Optional outer className */
  className?: string;
}

function formatTime(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const mins = Math.floor(clamped / 60);
  const rem = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const WaveformPlayer: React.FC<WaveformPlayerProps> = ({
  title = 'Sub-Harmonic Pulse 04',
  subtitle = '48 kHz // Synthesized Telemetry',
  durationSec = 48,
  barCount = 56,
  barGap = 3,
  soundEnabled = true,
  showSpeedControl = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0.24);
  const [hoverProgress, setHoverProgress] = useState<number | null>(null);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [muted, setMuted] = useState<boolean>(false);
  const [phaseTick, setPhaseTick] = useState<number>(0);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<boolean>(false);

  const audioRef = useRef<{
    ctx: AudioContext | null;
    oscA: OscillatorNode | null;
    oscB: OscillatorNode | null;
    gain: GainNode | null;
  }>({ ctx: null, oscA: null, oscB: null, gain: null });

  // Deterministic sculpted waveform peaks
  const bars = useMemo(() => {
    const count = Math.max(16, Math.round(barCount));
    return Array.from({ length: count }, (_, i) => {
      const t = i / count;
      const env = Math.sin(t * Math.PI) * 0.45 + 0.55;
      const harmonic =
        Math.abs(Math.sin(i * 0.42)) * 0.48 +
        Math.abs(Math.cos(i * 0.87 + 1.1)) * 0.34 +
        0.18;
      return Math.max(0.16, Math.min(1, env * harmonic));
    });
  }, [barCount]);

  const stopAudioEngine = useCallback(() => {
    const a = audioRef.current;
    try {
      if (a.gain && a.ctx) {
        a.gain.gain.setTargetAtTime(0.0001, a.ctx.currentTime, 0.03);
      }
      if (a.oscA) {
        a.oscA.stop(a.ctx ? a.ctx.currentTime + 0.06 : 0);
        a.oscA.disconnect();
      }
      if (a.oscB) {
        a.oscB.stop(a.ctx ? a.ctx.currentTime + 0.06 : 0);
        a.oscB.disconnect();
      }
      if (a.gain) a.gain.disconnect();
    } catch {
      // Ignore cleanup errors on already-stopped nodes
    }
    a.oscA = null;
    a.oscB = null;
    a.gain = null;
  }, []);

  const startAudioEngine = useCallback(() => {
    if (!soundEnabled || muted || typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      if (!audioRef.current.ctx) {
        audioRef.current.ctx = new AudioCtx();
      }
      const ctx = audioRef.current.ctx;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      stopAudioEngine();

      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 520;

      const oscA = ctx.createOscillator();
      oscA.type = 'sine';
      oscA.frequency.value = 110;

      const oscB = ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.value = 165;

      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 0.14);

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      oscA.start();
      oscB.start();

      audioRef.current.oscA = oscA;
      audioRef.current.oscB = oscB;
      audioRef.current.gain = gain;
    } catch {
      // Web Audio blocked or unavailable
    }
  }, [soundEnabled, muted, stopAudioEngine]);

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      stopAudioEngine();
      if (audioRef.current.ctx) {
        void audioRef.current.ctx.close().catch(() => {});
        audioRef.current.ctx = null;
      }
    };
  }, [stopAudioEngine]);

  // Keep audio state aligned when muting or disabling sound during playback
  useEffect(() => {
    if (!isPlaying || muted || !soundEnabled) {
      stopAudioEngine();
    }
  }, [isPlaying, muted, soundEnabled, stopAudioEngine]);

  // Playback progress animation loop
  useEffect(() => {
    if (!isPlaying) return undefined;

    let rafId = 0;
    let lastTime = performance.now();
    const totalDuration = Math.max(4, durationSec);

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      setPhaseTick((t) => t + dt * 5.2 * speedMultiplier);
      setProgress((prev) => {
        const next = prev + (dt * speedMultiplier) / totalDuration;
        return next >= 1 ? 1 : next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, durationSec, speedMultiplier]);

  useEffect(() => {
    if (isPlaying && progress >= 1) {
      setIsPlaying(false);
    }
  }, [isPlaying, progress]);

  const togglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      stopAudioEngine();
    } else {
      if (progress >= 0.995) setProgress(0);
      setIsPlaying(true);
      startAudioEngine();
    }
  };

  const handleRestart = () => {
    setProgress(0);
    if (isPlaying) {
      startAudioEngine();
    }
  };

  const cycleSpeed = () => {
    setSpeedMultiplier((prev) => (prev === 1 ? 1.5 : prev === 1.5 ? 2 : 1));
  };

  const seekFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setProgress(ratio);
  };

  const currentSec = progress * durationSec;

  return (
    <div
      className={`w-full max-w-2xl rounded-xl border border-[#1E2230] bg-[#0F1117] p-5 shadow-xl select-none ${className}`}
    >
      {/* Top Track Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <AudioLines className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-[13.5px] font-semibold text-[#ECEEF2]">{title}</h3>
            <p className="truncate font-mono text-[11px] text-[#636875]">{subtitle}</p>
          </div>
        </div>

        <div className="shrink-0 font-mono text-[12px] tabular-nums text-[#9499A6]">
          <span className="text-[#ECEEF2]">{formatTime(currentSec)}</span>
          <span className="mx-1 text-[#4E5463]">/</span>
          <span>{formatTime(durationSec)}</span>
        </div>
      </div>

      {/* Interactive Waveform Scrub Surface */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Audio playback timeline"
        aria-valuemin={0}
        aria-valuemax={Math.round(durationSec)}
        aria-valuenow={Math.round(currentSec)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          draggingRef.current = true;
          seekFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          if (rect.width > 0) {
            setHoverProgress(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)));
          }
          if (draggingRef.current) {
            seekFromClientX(e.clientX);
          }
        }}
        onPointerUp={(e) => {
          draggingRef.current = false;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        onPointerLeave={() => setHoverProgress(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            setProgress((p) => Math.max(0, p - 0.05));
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            setProgress((p) => Math.min(1, p + 0.05));
          }
        }}
        className="relative my-5 flex h-24 w-full cursor-pointer items-center rounded-lg border border-[#1E2230] bg-[#0A0B0E] px-3 outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] touch-none"
      >
        <div className="flex h-16 w-full items-center" style={{ gap: `${barGap}px` }}>
          {bars.map((amp, idx) => {
            const barPos = (idx + 0.5) / bars.length;
            const isPlayed = barPos <= progress;
            const isPreviewed = hoverProgress !== null && barPos <= hoverProgress && !isPlayed;
            const pulse = isPlaying ? Math.sin(phaseTick + idx * 0.45) * 0.14 : 0;
            const heightPct = Math.max(12, Math.min(100, (amp + pulse) * 100));

            return (
              <div
                key={`wf-bar-${idx}`}
                className="flex-1 rounded-full transition-[background-color,height] duration-75"
                style={{
                  height: `${heightPct.toFixed(1)}%`,
                  backgroundColor: isPlayed
                    ? accentColor
                    : isPreviewed
                      ? `${accentColor}66`
                      : '#252B3B',
                }}
              />
            );
          })}
        </div>

        {/* Playhead Marker */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-2 bottom-2 w-px"
          style={{
            left: `calc(${(progress * 100).toFixed(2)}%)`,
            backgroundColor: '#ECEEF2',
            opacity: 0.7,
          }}
        />
      </div>

      {/* Bottom Transport Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause playback' : 'Play waveform'}
            className="flex h-8 items-center gap-1.5 rounded-md px-3 text-[12px] font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: accentColor }}
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Play</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleRestart}
            aria-label="Restart track"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:bg-[#1C202B] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {showSpeedControl && (
            <button
              type="button"
              onClick={cycleSpeed}
              aria-label="Cycle playback speed"
              className="flex h-8 min-w-[42px] items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[11px] tabular-nums text-[#ECEEF2] transition-colors hover:bg-[#1C202B] cursor-pointer"
            >
              {speedMultiplier}x
            </button>
          )}

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:bg-[#1C202B] hover:text-[#ECEEF2] cursor-pointer"
          >
            {muted || !soundEnabled ? (
              <VolumeX className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
