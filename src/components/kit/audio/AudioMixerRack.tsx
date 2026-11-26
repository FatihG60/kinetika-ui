import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, SlidersVertical } from 'lucide-react';

export interface MixerChannelConfig {
  id: string;
  label: string;
  fader: number;
  pan: number;
  muted: boolean;
  solo: boolean;
}

export interface AudioMixerRackProps {
  /** Initial / controlled Master bus fader level (0 to 100) */
  masterLevel?: number;
  /** Signal generator excitation drive scaling meter activity (0.2 to 1.4) */
  drive?: number;
  /** Displays floating peak hold markers on channel and master meters */
  showPeakHold?: boolean;
  /** Primary accent color for fader caps, pan arcs, and active status badges */
  accentColor?: string;
  /** Incrementing key that resets faders, pan, solo/mute, and clip latches */
  replayKey?: number;
  /** Optional utility classes applied to the outer rack container */
  className?: string;
}

interface ChannelMeter {
  rms: number;
  peak: number;
  clip: boolean;
}

const DEFAULT_CHANNELS: MixerChannelConfig[] = [
  { id: 'ch1', label: 'DRUMS', fader: 82, pan: -6, muted: false, solo: false },
  { id: 'ch2', label: 'BASS', fader: 76, pan: 0, muted: false, solo: false },
  { id: 'ch3', label: 'SYNTH', fader: 72, pan: 18, muted: false, solo: false },
  { id: 'ch4', label: 'FX', fader: 64, pan: -22, muted: false, solo: false },
];

const METER_SEGMENTS = 14;

function faderToDb(level: number): string {
  if (level <= 1) return '-inf';
  const db = (level / 78) * 36 - 36;
  const clamped = Math.max(-48, Math.min(6, db));
  return `${clamped >= 0 ? '+' : ''}${clamped.toFixed(1)}`;
}

function formatPan(pan: number): string {
  if (Math.abs(pan) < 2) return 'C';
  return pan < 0 ? `L${Math.abs(Math.round(pan))}` : `R${Math.round(pan)}`;
}

const RotaryPanKnob: React.FC<{
  value: number;
  accentColor: string;
  label: string;
  onChange: (next: number) => void;
}> = ({ value, accentColor, label, onChange }) => {
  const dragRef = useRef<{ startY: number; startVal: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startY: e.clientY, startVal: value };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dy = dragRef.current.startY - e.clientY;
    const next = Math.max(-50, Math.min(50, Math.round(dragRef.current.startVal + dy * 0.7)));
    onChange(next);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
  };

  const angleDeg = (value / 50) * 135;

  return (
    <div className="flex flex-col items-center gap-0.5 select-none">
      <div
        role="slider"
        tabIndex={0}
        aria-label={`${label} pan`}
        aria-valuemin={-50}
        aria-valuemax={50}
        aria-valuenow={value}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => onChange(0)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            onChange(Math.max(-50, value - 5));
          } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            onChange(Math.min(50, value + 5));
          }
        }}
        title="Drag vertically to pan · Double-click to center"
        className="relative flex h-7 w-7 cursor-ns-resize items-center justify-center rounded-full border border-[#2A2F40] bg-[#161922] shadow-inner focus:outline-none focus:ring-1 focus:ring-[#3B82F6] touch-none"
      >
        <div
          className="relative h-5 w-5 rounded-full bg-[#1C202C] border border-[#2A2F40]"
          style={{ transform: `rotate(${angleDeg}deg)` }}
        >
          <span
            className="absolute top-0.5 left-1/2 h-2 w-0.5 -translate-x-1/2 rounded-full"
            style={{ backgroundColor: Math.abs(value) < 2 ? '#ECEEF2' : accentColor }}
          />
        </div>
      </div>
      <span className="font-mono text-[9px] tabular-nums text-[#9499A6]">
        {formatPan(value)}
      </span>
    </div>
  );
};

const VerticalFader: React.FC<{
  value: number;
  accentColor: string;
  label: string;
  isMaster?: boolean;
  onChange: (next: number) => void;
}> = ({ value, accentColor, label, isMaster = false, onChange }) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<boolean>(false);

  const updateFromClientY = (clientY: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.height <= 0) return;
    const ratio = 1 - (clientY - rect.top) / rect.height;
    const clamped = Math.max(0, Math.min(100, Math.round(ratio * 100)));
    onChange(clamped);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    updateFromClientY(e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientY(e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    draggingRef.current = false;
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={`${label} fader`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={() => onChange(78)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
          e.preventDefault();
          onChange(Math.min(100, value + 2));
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
          e.preventDefault();
          onChange(Math.max(0, value - 2));
        }
      }}
      title="Drag vertically to adjust gain · Double-click for 0.0 dB"
      className="relative flex h-[132px] w-7 cursor-ns-resize items-center justify-center rounded bg-[#0A0B0E] border border-[#1E2230] select-none focus:outline-none focus:ring-1 focus:ring-[#3B82F6] touch-none"
    >
      {/* Unity 0dB Reference Tick */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0.5 left-0.5 h-px bg-[#2A2F40]"
        style={{ bottom: '78%' }}
      />

      {/* Recessed Center Slot */}
      <div className="pointer-events-none h-[112px] w-1 rounded-full bg-[#161922] border border-[#1E2230]" />

      {/* Active Fill */}
      <div
        className="pointer-events-none absolute bottom-[10px] w-1 rounded-full"
        style={{
          height: `${(value / 100) * 112}px`,
          backgroundColor: isMaster ? accentColor : `${accentColor}AA`,
        }}
      />

      {/* Machined Fader Cap */}
      <div
        className="pointer-events-none absolute left-1/2 flex h-5 w-6 -translate-x-1/2 translate-y-1/2 items-center justify-center rounded-[3px] border border-[#3B4257] bg-[#222634] shadow-md"
        style={{
          bottom: `${10 + (value / 100) * 112}px`,
        }}
      >
        <span
          className="h-[2px] w-4 rounded-full"
          style={{ backgroundColor: isMaster ? accentColor : '#ECEEF2' }}
        />
      </div>
    </div>
  );
};

const SegmentedLedMeter: React.FC<{
  rms: number;
  peak: number;
  showPeakHold: boolean;
}> = ({ rms, peak, showPeakHold }) => {
  const activeCount = Math.round(rms * METER_SEGMENTS);
  const peakIdx = Math.min(METER_SEGMENTS - 1, Math.max(0, Math.round(peak * METER_SEGMENTS) - 1));

  return (
    <div className="flex h-[132px] w-2.5 flex-col-reverse justify-between rounded bg-[#08090C] p-[2px] border border-[#1E2230]">
      {Array.from({ length: METER_SEGMENTS }, (_, idx) => {
        const lit = idx < activeCount;
        const isPeak = showPeakHold && peak > 0.04 && idx === peakIdx;
        const color =
          idx >= 12 ? '#EF4444' : idx >= 9 ? '#F59E0B' : '#22C55E';
        return (
          <div
            key={idx}
            className="h-[6px] w-full rounded-[1px]"
            style={{
              backgroundColor: lit || isPeak ? color : '#141720',
              opacity: isPeak && !lit ? 0.95 : lit ? 1 : 0.65,
            }}
          />
        );
      })}
    </div>
  );
};

export const AudioMixerRack: React.FC<AudioMixerRackProps> = ({
  masterLevel = 80,
  drive = 0.6,
  showPeakHold = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [channels, setChannels] = useState<MixerChannelConfig[]>(() =>
    DEFAULT_CHANNELS.map((c) => ({ ...c })),
  );
  const [masterFader, setMasterFader] = useState<number>(masterLevel);
  const [meters, setMeters] = useState<ChannelMeter[]>(() =>
    Array.from({ length: 5 }, () => ({ rms: 0, peak: 0, clip: false })),
  );

  useEffect(() => {
    setMasterFader(Math.max(0, Math.min(100, Math.round(masterLevel))));
  }, [masterLevel]);

  useEffect(() => {
    setChannels(DEFAULT_CHANNELS.map((c) => ({ ...c })));
    setMasterFader(Math.max(0, Math.min(100, Math.round(masterLevel))));
    setMeters(Array.from({ length: 5 }, () => ({ rms: 0, peak: 0, clip: false })));
  }, [replayKey, masterLevel]);

  const safeDrive = Number.isFinite(drive) ? Math.max(0.2, Math.min(1.4, drive)) : 0.6;

  const channelsRef = useRef<MixerChannelConfig[]>(channels);
  const masterRef = useRef<number>(masterFader);
  const driveRef = useRef<number>(safeDrive);
  const clipLatchRef = useRef<boolean[]>([false, false, false, false, false]);

  useEffect(() => {
    channelsRef.current = channels;
  }, [channels]);

  useEffect(() => {
    masterRef.current = masterFader;
  }, [masterFader]);

  useEffect(() => {
    driveRef.current = safeDrive;
  }, [safeDrive]);

  useEffect(() => {
    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    const rmsVals = [0, 0, 0, 0, 0];
    const peakVals = [0, 0, 0, 0, 0];
    const holdTimers = [0, 0, 0, 0, 0];

    let rafId = 0;
    let lastTime = performance.now();
    let phase = 0;
    let syncTimer = 0;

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

      const reduced = Boolean(reducedMotionMq?.matches);
      if (!reduced) {
        phase += dt;
      }
      const t = reduced ? 0.9 : phase;

      const chs = channelsRef.current;
      const anySolo = chs.some((c) => c.solo);
      const drv = driveRef.current;

      // Deterministic multi-voice audio envelope patterns per channel
      const kickPulse = Math.pow(Math.max(0, Math.sin(t * 4.2)), 5);
      const bassPulse = 0.45 + 0.55 * Math.pow(Math.max(0, Math.sin(t * 4.2 - 0.7)), 2);
      const synthPad = 0.52 + 0.32 * Math.sin(t * 1.9) + 0.16 * Math.cos(t * 3.7);
      const fxBurst = 0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(t * 2.1 + 1.1)), 3);

      const sources = [
        0.35 + 0.62 * kickPulse,
        0.3 + 0.56 * bassPulse,
        0.28 + 0.58 * synthPad,
        0.22 + 0.55 * fxBurst,
      ];

      let busSum = 0;
      let activeCount = 0;

      for (let i = 0; i < 4; i++) {
        const ch = chs[i];
        const audible = !ch.muted && (!anySolo || ch.solo);
        const faderGain = ch.fader / 78;
        const target = audible ? Math.min(1.08, sources[i] * faderGain * (0.65 + drv * 0.52)) : 0;

        const lerp = reduced ? 1 : target > rmsVals[i] ? 1 - Math.exp(-24 * dt) : 1 - Math.exp(-8 * dt);
        rmsVals[i] += (target - rmsVals[i]) * lerp;

        if (rmsVals[i] >= peakVals[i]) {
          peakVals[i] = rmsVals[i];
          holdTimers[i] = 0.5;
        } else if (!reduced) {
          if (holdTimers[i] > 0) holdTimers[i] -= dt;
          else peakVals[i] = Math.max(rmsVals[i], peakVals[i] - 0.55 * dt);
        } else {
          peakVals[i] = rmsVals[i];
        }

        if (rmsVals[i] > 0.94) {
          clipLatchRef.current[i] = true;
        }

        if (audible) {
          busSum += rmsVals[i];
          activeCount += 1;
        }
      }

      const masterGain = masterRef.current / 78;
      const masterTarget = activeCount > 0 ? Math.min(1.08, (busSum / Math.max(1.8, activeCount * 0.72)) * masterGain) : 0;
      const mLerp = reduced ? 1 : masterTarget > rmsVals[4] ? 1 - Math.exp(-22 * dt) : 1 - Math.exp(-8 * dt);
      rmsVals[4] += (masterTarget - rmsVals[4]) * mLerp;

      if (rmsVals[4] >= peakVals[4]) {
        peakVals[4] = rmsVals[4];
        holdTimers[4] = 0.5;
      } else if (!reduced) {
        if (holdTimers[4] > 0) holdTimers[4] -= dt;
        else peakVals[4] = Math.max(rmsVals[4], peakVals[4] - 0.55 * dt);
      } else {
        peakVals[4] = rmsVals[4];
      }

      if (rmsVals[4] > 0.94) {
        clipLatchRef.current[4] = true;
      }

      syncTimer += dt;
      if (syncTimer >= 0.033 || reduced) {
        syncTimer = 0;
        setMeters(
          rmsVals.map((rVal, idx) => ({
            rms: Math.min(1, rVal),
            peak: Math.min(1, peakVals[idx]),
            clip: clipLatchRef.current[idx],
          })),
        );
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const anySolo = channels.some((c) => c.solo);

  const updateChannel = (idx: number, patch: Partial<MixerChannelConfig>) => {
    setChannels((prev) =>
      prev.map((ch, i) => (i === idx ? { ...ch, ...patch } : ch)),
    );
  };

  const clearClip = (idx: number) => {
    clipLatchRef.current[idx] = false;
    setMeters((prev) => prev.map((m, i) => (i === idx ? { ...m, clip: false } : m)));
  };

  const handleResetMix = () => {
    setChannels(DEFAULT_CHANNELS.map((c) => ({ ...c })));
    setMasterFader(Math.max(0, Math.min(100, Math.round(masterLevel))));
    clipLatchRef.current = [false, false, false, false, false];
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Console Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <SlidersVertical
            className="h-3.5 w-3.5 shrink-0"
            style={{ color: accentColor }}
            strokeWidth={1.5}
          />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Console Rack // 4CH + Master
          </span>
        </div>

        <div className="flex items-center gap-2">
          {anySolo && (
            <span className="rounded border border-[#F59E0B]/60 bg-[#F59E0B]/15 px-1.5 py-0.5 font-mono text-[9.5px] uppercase text-[#F59E0B]">
              Solo Active
            </span>
          )}
          <button
            type="button"
            onClick={handleResetMix}
            className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* 5-Strip Console Bay */}
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5 bg-[#0A0B0E] p-2.5 sm:p-4">
        {channels.map((ch, idx) => {
          const meter = meters[idx] ?? { rms: 0, peak: 0, clip: false };
          const dimmed = ch.muted || (anySolo && !ch.solo);
          return (
            <div
              key={ch.id}
              className={`flex min-w-0 flex-col items-center justify-between gap-2 rounded-lg border border-[#1E2230] bg-[#0F1117] px-1.5 py-2.5 sm:px-2.5 transition-opacity ${
                dimmed ? 'opacity-65' : 'opacity-100'
              }`}
            >
              {/* Channel Label + Clip LED */}
              <div className="flex w-full flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={() => clearClip(idx)}
                  title="Click to clear clip LED"
                  className={`h-2 w-full max-w-[44px] rounded-[2px] border transition-colors cursor-pointer ${
                    meter.clip
                      ? 'border-[#EF4444] bg-[#EF4444] shadow-[0_0_8px_#EF4444AA]'
                      : 'border-[#1E2230] bg-[#161922]'
                  }`}
                  aria-label={`${ch.label} clip indicator`}
                />
                <span className="truncate font-mono text-[10px] font-semibold tracking-wider text-[#ECEEF2]">
                  {ch.label}
                </span>
              </div>

              {/* Pan Knob */}
              <RotaryPanKnob
                value={ch.pan}
                accentColor={accentColor}
                label={ch.label}
                onChange={(pan) => updateChannel(idx, { pan })}
              />

              {/* Mute / Solo Buttons */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => updateChannel(idx, { muted: !ch.muted })}
                  aria-pressed={ch.muted}
                  aria-label={`Mute ${ch.label}`}
                  className={`h-5 w-6 rounded border font-mono text-[10px] font-semibold transition-colors cursor-pointer ${
                    ch.muted
                      ? 'border-[#EF4444] bg-[#EF4444]/25 text-[#EF4444]'
                      : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                  }`}
                >
                  M
                </button>
                <button
                  type="button"
                  onClick={() => updateChannel(idx, { solo: !ch.solo })}
                  aria-pressed={ch.solo}
                  aria-label={`Solo ${ch.label}`}
                  className={`h-5 w-6 rounded border font-mono text-[10px] font-semibold transition-colors cursor-pointer ${
                    ch.solo
                      ? 'border-[#F59E0B] bg-[#F59E0B]/25 text-[#F59E0B]'
                      : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                  }`}
                >
                  S
                </button>
              </div>

              {/* Vertical Fader + LED Meter */}
              <div className="flex items-center gap-1.5">
                <VerticalFader
                  value={ch.fader}
                  accentColor={accentColor}
                  label={ch.label}
                  onChange={(fader) => updateChannel(idx, { fader })}
                />
                <SegmentedLedMeter
                  rms={meter.rms}
                  peak={meter.peak}
                  showPeakHold={showPeakHold}
                />
              </div>

              {/* dB Telemetry */}
              <span className="font-mono text-[9.5px] tabular-nums text-[#9499A6]">
                {faderToDb(ch.fader)} dB
              </span>
            </div>
          );
        })}

        {/* Master Bus Strip */}
        <div className="flex min-w-0 flex-col items-center justify-between gap-2 rounded-lg border border-[#2A2F40] bg-[#121622] px-1.5 py-2.5 sm:px-2.5">
          <div className="flex w-full flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => clearClip(4)}
              title="Click to clear Master clip LED"
              className={`h-2 w-full max-w-[44px] rounded-[2px] border transition-colors cursor-pointer ${
                meters[4]?.clip
                  ? 'border-[#EF4444] bg-[#EF4444] shadow-[0_0_8px_#EF4444AA]'
                  : 'border-[#2A2F40] bg-[#161922]'
              }`}
              aria-label="Master clip indicator"
            />
            <span
              className="truncate font-mono text-[10px] font-semibold tracking-wider"
              style={{ color: accentColor }}
            >
              MASTER
            </span>
          </div>

          <div className="flex flex-col items-center justify-center py-1 text-center">
            <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[9px] text-[#9499A6]">
              ST L/R
            </span>
            <span className="mt-1 font-mono text-[9px] tabular-nums text-[#636875]">
              {Math.round(safeDrive * 100)}% DRV
            </span>
          </div>

          <div className="flex h-5 items-center justify-center font-mono text-[9.5px] text-[#636875]">
            BUS OUT
          </div>

          <div className="flex items-center gap-1.5">
            <VerticalFader
              value={masterFader}
              accentColor={accentColor}
              label="MASTER"
              isMaster
              onChange={(val) => setMasterFader(val)}
            />
            <SegmentedLedMeter
              rms={meters[4]?.rms ?? 0}
              peak={meters[4]?.peak ?? 0}
              showPeakHold={showPeakHold}
            />
          </div>

          <span className="font-mono text-[9.5px] tabular-nums text-[#ECEEF2]">
            {faderToDb(masterFader)} dB
          </span>
        </div>
      </div>
    </div>
  );
};
