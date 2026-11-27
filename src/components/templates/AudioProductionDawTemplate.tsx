import React, { useState } from 'react';
import {
  Activity,
  Cable,
  Disc3,
  Film,
  Gauge,
  Music2,
  RotateCcw,
  Sliders,
  Waves,
} from 'lucide-react';
import {
  AnalogVuConsole,
  AudioMixerRack,
  EqualizerCurve,
  OscilloscopeMonitor,
  PatchBayMatrix,
  SpectrumAnalyzer,
  StepSequencer,
  SynthPadXY,
  VideoTimelineScrubber,
} from '../kit';
import type { EqPresetId, SequencerPresetId } from '../kit';

type DawTabId = 'groove-mixer' | 'synth-patch' | 'mastering-timeline';

const DAW_TABS: {
  id: DawTabId;
  label: string;
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'groove-mixer', label: 'Groove & Mixer', Icon: Music2 },
  { id: 'synth-patch', label: 'Synth & Patch Bay', Icon: Cable },
  { id: 'mastering-timeline', label: 'Mastering & Timeline', Icon: Film },
];

const BPM_OPTIONS = [116, 124, 132] as const;
const DRIVE_PRESETS: { label: string; value: number }[] = [
  { label: 'Clean', value: 0.75 },
  { label: 'Nominal', value: 1.0 },
  { label: 'Hot', value: 1.3 },
];

export const AudioProductionDawTemplate: React.FC = () => {
  const [activeTab, setActiveTab] = useState<DawTabId>('groove-mixer');
  const [bpm, setBpm] = useState<number>(124);
  const [swing, setSwing] = useState<number>(14);
  const [drive, setDrive] = useState<number>(1.0);
  const [seqPreset, setSeqPreset] = useState<SequencerPresetId>('four-on-floor');
  const [eqPreset, setEqPreset] = useState<EqPresetId>('warm');
  const [sessionReplayKey, setSessionReplayKey] = useState<number>(0);

  const handleResetSession = () => {
    setBpm(124);
    setSwing(14);
    setDrive(1.0);
    setSeqPreset('four-on-floor');
    setEqPreset('warm');
    setSessionReplayKey((k) => k + 1);
  };

  return (
    <div className="@container flex min-w-0 w-full flex-col bg-[#0A0B0E] text-[#ECEEF2]">
      {/* DAW Master Transport Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] bg-[#0F1117] px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#2A2F40] bg-[#161922] text-[#3B82F6]">
            <Disc3 className="h-4 w-4" strokeWidth={1.7} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-[13.5px] font-semibold tracking-tight text-[#ECEEF2]">
                Kinetika Studio DAW
              </span>
              <span className="rounded border border-[#3B82F6]/30 bg-[#3B82F6]/12 px-1.5 py-0.5 font-mono text-[9.5px] text-[#60A5FA]">
                24-BIT / 48KHZ
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-[#636875]">
              <span className="inline-flex items-center gap-1 text-[#22C55E]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                <span>CLOCK SYNC</span>
              </span>
              <span>·</span>
              <span className="tabular-nums">{bpm} BPM</span>
              <span>·</span>
              <span className="tabular-nums">SWING {swing}%</span>
              <span>·</span>
              <span className="tabular-nums">DRIVE {Math.round(drive * 100)}%</span>
            </div>
          </div>
        </div>

        {/* Transport Tempo, Swing & Console Drive Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Session tempo BPM"
            className="flex items-center rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5"
          >
            {BPM_OPTIONS.map((opt) => {
              const active = bpm === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setBpm(opt)}
                  className={`rounded px-2 py-1 font-mono text-[10.5px] tabular-nums transition-colors cursor-pointer ${
                    active ? 'bg-[#192338] text-[#ECEEF2]' : 'text-[#636875] hover:text-[#ECEEF2]'
                  }`}
                >
                  {opt} BPM
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Console drive stage"
            className="flex items-center rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5"
          >
            {DRIVE_PRESETS.map((d) => {
              const active = Math.abs(drive - d.value) < 0.01;
              return (
                <button
                  key={d.label}
                  type="button"
                  onClick={() => setDrive(d.value)}
                  className={`rounded px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
                    active ? 'bg-[#192338] text-[#ECEEF2]' : 'text-[#636875] hover:text-[#ECEEF2]'
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setSwing((s) => (s === 0 ? 14 : s === 14 ? 28 : 0))}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#3B82F6]/60 hover:text-[#ECEEF2] cursor-pointer"
          >
            <Sliders className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.6} />
            <span className="tabular-nums">Swing {swing}%</span>
          </button>

          <button
            type="button"
            onClick={handleResetSession}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.7} />
            <span>Reset Rack</span>
          </button>
        </div>
      </header>

      {/* DAW Workspace Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0C0E14] px-4 sm:px-5">
        <div role="tablist" aria-label="DAW rack views" className="flex flex-wrap items-center gap-5">
          {DAW_TABS.map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.Icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex h-10 items-center gap-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                  active ? 'text-[#ECEEF2]' : 'text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${active ? 'text-[#3B82F6]' : 'text-[#636875]'}`}
                  strokeWidth={1.6}
                />
                <span>{tab.label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 bottom-0 left-0 h-[2px] bg-[#3B82F6]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="hidden @[640px]:flex items-center gap-3 py-1.5 font-mono text-[10px] text-[#636875]">
          <span className="inline-flex items-center gap-1">
            <Activity className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.6} />
            <span>MASTER BUS -1.4 dBFS</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Gauge className="h-3 w-3 text-[#22C55E]" strokeWidth={1.6} />
            <span>0.0 ms JITTER</span>
          </span>
        </div>
      </div>

      {/* Rack Workspace Body */}
      <main className="min-w-0 flex-1 p-4 sm:p-5">
        {activeTab === 'groove-mixer' && (
          <div className="grid grid-cols-1 @[900px]:grid-cols-2 gap-4">
            <div className="min-w-0 w-full">
              <StepSequencer
                bpm={bpm}
                swing={swing}
                preset={seqPreset}
                autoPlay
                accentColor="#3B82F6"
                replayKey={sessionReplayKey}
                className="max-w-none!"
              />
            </div>

            <div className="min-w-0 w-full">
              <AudioMixerRack
                masterLevel={82}
                drive={drive}
                showPeakHold
                accentColor="#3B82F6"
                replayKey={sessionReplayKey}
                className="max-w-none!"
              />
            </div>

            <div className="min-w-0 w-full">
              <SpectrumAnalyzer
                mode="bars"
                sensitivity={drive}
                peakDecay={0.4}
                showPeakHold
                accentColor="#3B82F6"
                replayKey={sessionReplayKey}
                className="max-w-none!"
              />
            </div>

            <div className="min-w-0 w-full">
              <AnalogVuConsole
                waveform="program"
                inputDrive={drive}
                damping={0.7}
                backlight={0.85}
                accentColor="#3B82F6"
                replayKey={sessionReplayKey}
                className="max-w-none!"
              />
            </div>
          </div>
        )}

        {activeTab === 'synth-patch' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 @[900px]:grid-cols-2 gap-4">
              <div className="min-w-0 w-full">
                <SynthPadXY
                  cutoffHz={1400}
                  resonance={5.2}
                  hold={false}
                  trailDecay={0.95}
                  accentColor="#3B82F6"
                  replayKey={sessionReplayKey}
                  className="max-w-none!"
                />
              </div>

              <div className="min-w-0 w-full">
                <PatchBayMatrix
                  presetPatch="harmonic"
                  cableSag={60}
                  modSpeed={1.1}
                  accentColor="#3B82F6"
                  replayKey={sessionReplayKey}
                  className="max-w-none!"
                />
              </div>
            </div>

            <div className="min-w-0 w-full">
              <OscilloscopeMonitor
                mode="lissajous"
                ratio="3:2"
                amplitude={0.8}
                phaseDeg={45}
                persistence={0.82}
                accentColor="#3B82F6"
                replayKey={sessionReplayKey}
                className="max-w-none!"
              />
            </div>
          </div>
        )}

        {activeTab === 'mastering-timeline' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1E2230] bg-[#0F1117] px-3.5 py-2.5">
              <div className="flex items-center gap-2 font-mono text-[11px] text-[#9499A6]">
                <Waves className="h-3.5 w-3.5 text-[#3B82F6]" strokeWidth={1.6} />
                <span>Master Bus Chain // 5-Band Parametric EQ + 30 FPS Stem Timeline</span>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {(['flat', 'warm', 'vocal', 'air'] as EqPresetId[]).map((pid) => {
                  const active = eqPreset === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => setEqPreset(pid)}
                      className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase transition-colors cursor-pointer ${
                        active
                          ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                          : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                      }`}
                    >
                      {pid}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="min-w-0 w-full">
              <EqualizerCurve
                preset={eqPreset}
                bandQ={1.4}
                showGrid
                accentColor="#3B82F6"
                replayKey={sessionReplayKey}
                className="max-w-none!"
              />
            </div>

            <div className="min-w-0 w-full">
              <VideoTimelineScrubber
                zoom={1.1}
                durationSec={30}
                showWaveforms
                accentColor="#3B82F6"
                replayKey={sessionReplayKey}
                className="max-w-none!"
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AudioProductionDawTemplate;
