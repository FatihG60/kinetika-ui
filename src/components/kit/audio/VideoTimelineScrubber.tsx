import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Film, Pause, Play, RotateCcw, Scissors, SkipBack, Sparkles, Volume2 } from 'lucide-react';

export type TimelineTrackId = 'V1' | 'A1' | 'FX';

export interface TimelineClip {
  id: string;
  track: TimelineTrackId;
  label: string;
  startSec: number;
  endSec: number;
  seed: number;
}

export interface VideoTimelineScrubberProps {
  /** Timeline horizontal zoom multiplier (0.5 to 2.5) */
  zoom?: number;
  /** Total timeline span in seconds (15 to 60) */
  durationSec?: number;
  /** Toggles High-DPI Canvas audio waveform envelope inside A1 track clips */
  showWaveforms?: boolean;
  /** Primary accent color for playhead, selection highlights, and active transport */
  accentColor?: string;
  /** Incrementing key that resets playhead and restores default clips */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

const INITIAL_CLIPS: TimelineClip[] = [
  { id: 'v1-a', track: 'V1', label: 'CAM_A_INTRO.MOV', startSec: 0, endSec: 11.5, seed: 11 },
  { id: 'v1-b', track: 'V1', label: 'B_ROLL_STUDIO.MOV', startSec: 12.0, endSec: 23.0, seed: 23 },
  { id: 'v1-c', track: 'V1', label: 'OUTRO_WIDE.MOV', startSec: 23.5, endSec: 29.5, seed: 37 },
  { id: 'a1-a', track: 'A1', label: 'STEM_DRUMS_MIX.WAV', startSec: 0, endSec: 16.5, seed: 5 },
  { id: 'a1-b', track: 'A1', label: 'SYNTH_SCORE_24B.WAV', startSec: 17.0, endSec: 29.5, seed: 19 },
  { id: 'fx-a', track: 'FX', label: 'HALATION_LUT_04', startSec: 2.0, endSec: 14.0, seed: 7 },
  { id: 'fx-b', track: 'FX', label: 'TAPE_SAT_COMP', startSec: 18.0, endSec: 28.0, seed: 29 },
];

const TRACK_META: {
  id: TimelineTrackId;
  name: string;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'V1', name: 'V1', icon: Film },
  { id: 'A1', name: 'A1', icon: Volume2 },
  { id: 'FX', name: 'FX', icon: Sparkles },
];

const FPS = 30;

function formatSmpte(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const totalFrames = Math.floor(clamped * FPS + 1e-4);
  const frames = totalFrames % FPS;
  const totalSec = Math.floor(totalFrames / FPS);
  const secs = totalSec % 60;
  const mins = Math.floor(totalSec / 60) % 60;
  const hrs = Math.floor(totalSec / 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}:${pad(frames)}`;
}

function buildInitialClips(duration: number): TimelineClip[] {
  const scale = duration / 30;
  return INITIAL_CLIPS.map((c) => ({
    ...c,
    startSec: Number((c.startSec * scale).toFixed(2)),
    endSec: Number((c.endSec * scale).toFixed(2)),
  }));
}

const AudioWaveformCanvas: React.FC<{
  seed: number;
  accentColor: string;
  selected: boolean;
}> = ({ seed, accentColor, selected }) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const draw = () => {
      const rect = wrapper.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.clearRect(0, 0, width, height);

      const midY = height * 0.5;
      ctx.strokeStyle = 'rgba(148, 153, 166, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(width, midY);
      ctx.stroke();

      const step = 3;
      const barW = 1.8;
      ctx.fillStyle = selected ? '#ECEEF2' : accentColor;
      ctx.globalAlpha = selected ? 0.92 : 0.72;

      for (let x = 2; x < width - 2; x += step) {
        const u = x / Math.max(1, width);
        const env =
          0.32 +
          0.45 * Math.abs(Math.sin(u * 14 + seed * 1.3)) * Math.abs(Math.cos(u * 29 - seed * 0.7)) +
          0.22 * Math.pow(Math.abs(Math.sin(u * 48 + seed)), 3);
        const amp = Math.max(2, Math.min(height * 0.44, env * height * 0.44));
        ctx.fillRect(x, midY - amp, barW, amp * 2);
      }
      ctx.globalAlpha = 1;
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(wrapper);

    return () => {
      ro.disconnect();
    };
  }, [seed, accentColor, selected]);

  return (
    <div ref={wrapperRef} className="pointer-events-none absolute inset-x-1 inset-y-1 overflow-hidden">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};

export const VideoTimelineScrubber: React.FC<VideoTimelineScrubberProps> = ({
  zoom = 1.0,
  durationSec = 30,
  showWaveforms = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeDuration = Number.isFinite(durationSec)
    ? Math.max(10, Math.min(120, durationSec))
    : 30;
  const [localZoom, setLocalZoom] = useState<number>(zoom);
  const [clips, setClips] = useState<TimelineClip[]>(() => buildInitialClips(safeDuration));
  const [playheadSec, setPlayheadSec] = useState<number>(safeDuration * 0.28);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [selectedClipId, setSelectedClipId] = useState<string>('a1-a');
  const [cutCount, setCutCount] = useState<number>(0);

  useEffect(() => {
    setLocalZoom(Math.max(0.5, Math.min(2.5, zoom)));
  }, [zoom]);

  useEffect(() => {
    setClips(buildInitialClips(safeDuration));
    setPlayheadSec(Number((safeDuration * 0.28).toFixed(2)));
    setIsPlaying(false);
    setSelectedClipId('a1-a');
    setCutCount(0);
  }, [safeDuration, replayKey]);

  const timelineLaneRef = useRef<HTMLDivElement | null>(null);
  const scrubbingRef = useRef<boolean>(false);
  const durationRef = useRef<number>(safeDuration);

  useEffect(() => {
    durationRef.current = safeDuration;
  }, [safeDuration]);

  useEffect(() => {
    if (!isPlaying) return undefined;

    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (reducedMotionMq?.matches) {
      setIsPlaying(false);
      return undefined;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const frame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(frame);
        return;
      }
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      setPlayheadSec((prev) => {
        const next = prev + dt;
        return next >= durationRef.current ? 0 : next;
      });

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isPlaying]);

  const updatePlayheadFromClientX = (clientX: number) => {
    const lane = timelineLaneRef.current;
    if (!lane) return;
    const rect = lane.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setPlayheadSec(ratio * safeDuration);
  };

  const handleScrubPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    scrubbingRef.current = true;
    setIsPlaying(false);
    updatePlayheadFromClientX(e.clientX);
  };

  const handleScrubPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!scrubbingRef.current) return;
    updatePlayheadFromClientX(e.clientX);
  };

  const handleScrubPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    scrubbingRef.current = false;
  };

  const handleSplitAtPlayhead = () => {
    const minEdge = 0.5;
    let didSplit = false;
    let newlyCreatedId: string | null = null;
    const hasSelectedHit = clips.some(
      (c) =>
        c.id === selectedClipId &&
        playheadSec > c.startSec + minEdge &&
        playheadSec < c.endSec - minEdge,
    );

    const nextClips: TimelineClip[] = [];
    for (const clip of clips) {
      const hitsPlayhead =
        playheadSec > clip.startSec + minEdge && playheadSec < clip.endSec - minEdge;
      const canSplit = hitsPlayhead && (clip.id === selectedClipId || !hasSelectedHit);

      if (canSplit && !didSplit) {
        didSplit = true;
        const splitTime = Number(playheadSec.toFixed(2));
        const rightId = `${clip.id}-s${cutCount + 1}`;
        newlyCreatedId = rightId;
        nextClips.push({ ...clip, endSec: splitTime });
        nextClips.push({
          ...clip,
          id: rightId,
          startSec: splitTime,
          seed: clip.seed + 13,
        });
      } else {
        nextClips.push(clip);
      }
    }

    if (didSplit) {
      setClips(nextClips);
      setCutCount((c) => c + 1);
      if (newlyCreatedId) setSelectedClipId(newlyCreatedId);
    }
  };

  const handleResetClips = () => {
    setClips(buildInitialClips(safeDuration));
    setPlayheadSec(0);
    setIsPlaying(false);
    setCutCount(0);
    setSelectedClipId('a1-a');
  };

  const rulerTicks = useMemo(() => {
    const step = safeDuration <= 20 ? 2 : safeDuration <= 40 ? 5 : 10;
    const items: number[] = [];
    for (let t = 0; t <= safeDuration; t += step) {
      items.push(t);
    }
    return items;
  }, [safeDuration]);

  const playheadPct = (playheadSec / safeDuration) * 100;
  const activeClipAtHead = clips.some(
    (c) => playheadSec > c.startSec + 0.5 && playheadSec < c.endSec - 0.5,
  );

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top NLE Toolbar & SMPTE Timecode */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setPlayheadSec(0);
            }}
            aria-label="Jump to start"
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            <SkipBack className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-pressed={isPlaying}
            className="inline-flex h-7 items-center gap-1.5 rounded border px-2.5 font-mono text-[11px] font-medium transition-colors cursor-pointer"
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
              <Pause className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : (
              <Play className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={handleSplitAtPlayhead}
            disabled={!activeClipAtHead}
            className="inline-flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#3A4258] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            title="Split clip at playhead"
          >
            <Scissors className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
            <span>Split</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span
            className="rounded border border-[#2A2F40] bg-[#0A0B0E] px-2.5 py-1 font-mono text-[12px] font-semibold tracking-wider tabular-nums"
            style={{ color: accentColor }}
          >
            {formatSmpte(playheadSec)}
          </span>
          <button
            type="button"
            onClick={handleResetClips}
            title="Reset timeline clips"
            className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Multi-Track NLE Workspace */}
      <div className="flex bg-[#0A0B0E]">
        {/* Fixed Left Track Header Column */}
        <div className="flex w-12 sm:w-16 shrink-0 flex-col border-r border-[#1E2230] bg-[#0D0F15] select-none">
          <div className="flex h-7 items-center justify-center border-b border-[#1E2230] font-mono text-[9.5px] text-[#636875]">
            30 FPS
          </div>
          {TRACK_META.map((track) => {
            const Icon = track.icon;
            return (
              <div
                key={track.id}
                className="flex h-12 items-center justify-center gap-1 border-b border-[#1E2230] last:border-b-0 font-mono text-[10.5px] font-medium text-[#9499A6]"
              >
                <Icon className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
                <span>{track.name}</span>
              </div>
            );
          })}
        </div>

        {/* Scrollable Zoomable Tracks Lane */}
        <div className="min-w-0 flex-1 overflow-x-auto">
          <div
            ref={timelineLaneRef}
            className="relative select-none"
            style={{ width: `${Math.max(100, localZoom * 100)}%`, minWidth: '100%' }}
          >
            {/* Interactive Timecode Ruler */}
            <div
              role="slider"
              tabIndex={0}
              aria-label="Timeline scrubber playhead"
              aria-valuemin={0}
              aria-valuemax={safeDuration}
              aria-valuenow={Number(playheadSec.toFixed(2))}
              onPointerDown={handleScrubPointerDown}
              onPointerMove={handleScrubPointerMove}
              onPointerUp={handleScrubPointerUp}
              onPointerCancel={handleScrubPointerUp}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  setPlayheadSec((p) => Math.min(safeDuration, p + 0.5));
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  setPlayheadSec((p) => Math.max(0, p - 0.5));
                }
              }}
              className="relative h-7 cursor-ew-resize border-b border-[#1E2230] bg-[#0F1117] touch-none"
            >
              {rulerTicks.map((t) => {
                const leftPct = (t / safeDuration) * 100;
                return (
                  <div
                    key={t}
                    className="pointer-events-none absolute top-0 bottom-0 border-l border-[#2A2F40]/70 pl-1 font-mono text-[9px] tabular-nums text-[#636875]"
                    style={{ left: `${leftPct}%` }}
                  >
                    <span className="leading-7">{t}s</span>
                  </div>
                );
              })}
            </div>

            {/* Track Lanes */}
            {TRACK_META.map((track) => {
              const trackClips = clips.filter((c) => c.track === track.id);
              return (
                <div
                  key={track.id}
                  onPointerDown={handleScrubPointerDown}
                  onPointerMove={handleScrubPointerMove}
                  onPointerUp={handleScrubPointerUp}
                  onPointerCancel={handleScrubPointerUp}
                  className="relative h-12 border-b border-[#1E2230] last:border-b-0 bg-[#0A0B0E] touch-none"
                >
                  {trackClips.map((clip) => {
                    const leftPct = (clip.startSec / safeDuration) * 100;
                    const widthPct = ((clip.endSec - clip.startSec) / safeDuration) * 100;
                    const selected = clip.id === selectedClipId;
                    const baseBg =
                      track.id === 'V1'
                        ? '#152033'
                        : track.id === 'A1'
                          ? '#122422'
                          : '#1E1A2D';
                    const topStrip =
                      track.id === 'V1'
                        ? accentColor
                        : track.id === 'A1'
                          ? '#22C55E'
                          : '#9499A6';

                    return (
                      <button
                        key={clip.id}
                        type="button"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelectedClipId(clip.id);
                        }}
                        style={{
                          left: `${leftPct}%`,
                          width: `${widthPct}%`,
                          backgroundColor: baseBg,
                          borderColor: selected ? '#ECEEF2' : '#2A2F40',
                        }}
                        className="absolute top-1.5 bottom-1.5 overflow-hidden rounded-[4px] border text-left transition-colors cursor-pointer"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 top-0 h-[2px]"
                          style={{ backgroundColor: topStrip }}
                        />
                        {track.id === 'A1' && showWaveforms && (
                          <AudioWaveformCanvas
                            seed={clip.seed}
                            accentColor="#22C55E"
                            selected={selected}
                          />
                        )}
                        <span className="relative z-10 block truncate px-1.5 pt-1 font-mono text-[9.5px] font-medium text-[#ECEEF2]/90">
                          {clip.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })}

            {/* Continuous Scrubber Playhead Overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 z-20"
              style={{ left: `${playheadPct}%` }}
            >
              <div
                className="-ml-[5px] h-0 w-0 border-x-[5px] border-t-[7px] border-x-transparent"
                style={{ borderTopColor: accentColor }}
              />
              <div
                className="-ml-px h-full w-[1.5px]"
                style={{ backgroundColor: accentColor }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Zoom & Cut Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2">
        <label className="flex items-center gap-2 font-mono text-[11px] text-[#9499A6]">
          <span>ZOOM</span>
          <input
            type="range"
            min={0.5}
            max={2.5}
            step={0.25}
            value={localZoom}
            onChange={(e) => setLocalZoom(Number(e.target.value))}
            className="studio-range w-24"
            aria-label="Timeline Zoom"
          />
          <span className="w-10 tabular-nums text-[#ECEEF2]">{localZoom.toFixed(2)}x</span>
        </label>

        <div className="flex items-center gap-3 font-mono text-[10.5px] tabular-nums text-[#636875]">
          <span>CLIPS: {clips.length}</span>
          <span>CUTS: {cutCount}</span>
        </div>
      </div>
    </div>
  );
};
