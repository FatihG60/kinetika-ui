import React, { useMemo, useState } from 'react';
import {
  Activity,
  Compass,
  Flame,
  Globe,
  Radar,
  Radio,
  RotateCcw,
  Satellite,
  ShieldAlert,
} from 'lucide-react';
import {
  FlightAttitudeHud,
  OrbitalGlobeTracker,
  RadarSweepScope,
  SatelliteLinkTelemetry,
  SeismographDrum,
  SplitFlapBoard,
  SystemTopologyMap,
  ThermalHeatmapMatrix,
} from '../kit';

type MissionTabId = 'orbital-radar' | 'downlink-sensors';
type FlightPostureId = 'nominal' | 'entry-pass' | 'fade-drill';

interface PostureConfig {
  id: FlightPostureId;
  label: string;
  flapText: string;
  statusLabel: string;
  statusColor: string;
  inclinationDeg: number;
  radarRpm: number;
  pitchDeg: number;
  rollDeg: number;
  turbulence: boolean;
  snrDb: number;
  atmosphericFade: boolean;
  trafficRate: number;
}

const POSTURE_CONFIGS: Record<FlightPostureId, PostureConfig> = {
  nominal: {
    id: 'nominal',
    label: 'Nominal Orbit',
    flapText: 'ORBIT 412 KM|VEL 7.66KM/S',
    statusLabel: 'GO FOR TRACKING',
    statusColor: '#22C55E',
    inclinationDeg: 51.6,
    radarRpm: 16,
    pitchDeg: 4,
    rollDeg: -6,
    turbulence: false,
    snrDb: 19,
    atmosphericFade: false,
    trafficRate: 1.0,
  },
  'entry-pass': {
    id: 'entry-pass',
    label: 'AOS Station Pass',
    flapText: 'PASS KSC-04 |INC 51.6 DEG',
    statusLabel: 'STATION LOCK ACTIVE',
    statusColor: '#3B82F6',
    inclinationDeg: 64,
    radarRpm: 24,
    pitchDeg: -6,
    rollDeg: 14,
    turbulence: true,
    snrDb: 16,
    atmosphericFade: false,
    trafficRate: 1.6,
  },
  'fade-drill': {
    id: 'fade-drill',
    label: 'RF Fade Drill',
    flapText: 'FADE +9.2 DB|CHECK SNR DB',
    statusLabel: 'ATTENUATION TEST',
    statusColor: '#F59E0B',
    inclinationDeg: 48,
    radarRpm: 20,
    pitchDeg: 8,
    rollDeg: -14,
    turbulence: true,
    snrDb: 12,
    atmosphericFade: true,
    trafficRate: 1.35,
  },
};

const MISSION_TABS: {
  id: MissionTabId;
  label: string;
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'orbital-radar', label: 'Orbital & Radar', Icon: Radar },
  { id: 'downlink-sensors', label: 'Downlink & Sensors', Icon: Satellite },
];

export const MissionControlTelemetryTemplate: React.FC = () => {
  const [activeTab, setActiveTab] = useState<MissionTabId>('orbital-radar');
  const [postureId, setPostureId] = useState<FlightPostureId>('nominal');
  const [missionReplayKey, setMissionReplayKey] = useState<number>(0);

  const posture = useMemo(() => POSTURE_CONFIGS[postureId], [postureId]);

  const handleSwitchPosture = (id: FlightPostureId) => {
    setPostureId(id);
    setMissionReplayKey((k) => k + 1);
  };

  return (
    <div className="@container flex min-w-0 w-full flex-col bg-[#0A0B0E] text-[#ECEEF2]">
      {/* Top Aerospace Mission Status Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] bg-[#0F1117] px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#2A2F40] bg-[#161922] text-[#3B82F6]">
            <Globe className="h-4 w-4" strokeWidth={1.7} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-[13.5px] font-semibold tracking-tight text-[#ECEEF2]">
                AEGIS-LEO-07 Flight Operations
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-medium"
                style={{
                  borderColor: `${posture.statusColor}55`,
                  backgroundColor: `${posture.statusColor}1A`,
                  color: posture.statusColor,
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: posture.statusColor }}
                />
                <span>{posture.statusLabel}</span>
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2.5 font-mono text-[10.5px] text-[#636875]">
              <span>MET 04:18:22 UTC</span>
              <span>·</span>
              <span>DSN KSC / SVL / MAD</span>
              <span>·</span>
              <span className="tabular-nums">INC {posture.inclinationDeg.toFixed(1)} deg</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Mission flight posture"
            className="flex flex-wrap items-center rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5"
          >
            {(Object.keys(POSTURE_CONFIGS) as FlightPostureId[]).map((pid) => {
              const active = postureId === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => handleSwitchPosture(pid)}
                  className={`rounded px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
                    active ? 'bg-[#192338] text-[#ECEEF2]' : 'text-[#636875] hover:text-[#ECEEF2]'
                  }`}
                >
                  {POSTURE_CONFIGS[pid].label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setMissionReplayKey((k) => k + 1)}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.7} />
            <span>Resync</span>
          </button>
        </div>
      </header>

      {/* Top SplitFlapBoard + Live Flight Director Telemetry Strip */}
      <section className="border-b border-[#1E2230] bg-[#0B0D13] p-4 sm:p-5">
        <div className="grid grid-cols-1 @[920px]:grid-cols-[1.45fr_1fr] gap-4 items-stretch">
          <div className="min-w-0 w-full">
            <SplitFlapBoard
              text={posture.flapText}
              preset="telemetry"
              flipSpeedMs={65}
              staggerMs={38}
              accentColor="#3B82F6"
              replayKey={missionReplayKey}
              className="max-w-none!"
            />
          </div>

          <div className="min-w-0 flex flex-col justify-between rounded-xl border border-[#1E2230] bg-[#0F1117] p-4">
            <div className="flex items-center justify-between border-b border-[#1E2230] pb-2.5">
              <div className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
                <Radio className="h-3.5 w-3.5 text-[#3B82F6]" strokeWidth={1.6} />
                <span>Flight Director Console</span>
              </div>
              <span className="font-mono text-[10px] text-[#636875]">S-BAND + KU-BAND</span>
            </div>

            <div className="my-3 grid grid-cols-2 gap-2.5 font-mono">
              <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-2.5">
                <div className="text-[9.5px] uppercase text-[#636875]">Downlink SNR</div>
                <div className="mt-1 text-[14px] font-semibold tabular-nums text-[#ECEEF2]">
                  {posture.snrDb}.0 dB
                </div>
                <div className="mt-0.5 text-[9.5px] text-[#9499A6]">
                  {posture.atmosphericFade ? 'Rain Fade Active' : 'QPSK Lock 99.8%'}
                </div>
              </div>

              <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-2.5">
                <div className="text-[9.5px] uppercase text-[#636875]">Sweep Rate</div>
                <div className="mt-1 text-[14px] font-semibold tabular-nums text-[#60A5FA]">
                  {posture.radarRpm} RPM
                </div>
                <div className="mt-0.5 text-[9.5px] text-[#9499A6]">X-Band 160 KM</div>
              </div>

              <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-2.5">
                <div className="text-[9.5px] uppercase text-[#636875]">Attitude Delta</div>
                <div className="mt-1 text-[14px] font-semibold tabular-nums text-[#ECEEF2]">
                  {posture.pitchDeg >= 0 ? `+${posture.pitchDeg}` : posture.pitchDeg} / {posture.rollDeg} deg
                </div>
                <div className="mt-0.5 text-[9.5px] text-[#9499A6]">
                  {posture.turbulence ? 'Dynamic Shear' : '3-Axis Stabilized'}
                </div>
              </div>

              <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-2.5">
                <div className="text-[9.5px] uppercase text-[#636875]">Mesh Routing</div>
                <div className="mt-1 text-[14px] font-semibold tabular-nums text-[#22C55E]">
                  {posture.trafficRate.toFixed(1)}x RPS
                </div>
                <div className="mt-0.5 text-[9.5px] text-[#9499A6]">Auto Failover Ready</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] pt-2.5 font-mono text-[10px] text-[#636875]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldAlert className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.6} />
                <span>Telemetry Nominal · Clamped 60Hz Loop</span>
              </span>
              <span className="text-[#9499A6]">CH-A / CH-B</span>
            </div>
          </div>
        </div>
      </section>

      {/* Operations Tab Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0F1117] px-4 sm:px-5">
        <div role="tablist" aria-label="Mission telemetry panels" className="flex flex-wrap items-center gap-6">
          {MISSION_TABS.map((tab) => {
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
            <Compass className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.6} />
            <span>HDG 285 deg</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Flame className="h-3 w-3 text-[#F59E0B]" strokeWidth={1.6} />
            <span>THRML ARRAY ONLINE</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Activity className="h-3 w-3 text-[#22C55E]" strokeWidth={1.6} />
            <span>SEISMIC BASELINE</span>
          </span>
        </div>
      </div>

      {/* Active Telemetry Workspace */}
      <main className="min-w-0 flex-1 p-4 sm:p-5">
        {activeTab === 'orbital-radar' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 @[896px]:grid-cols-2 gap-4">
              <div className="min-w-0 w-full">
                <OrbitalGlobeTracker
                  spinSpeed={0.35}
                  autoSpin
                  showGraticule
                  orbitInclinationDeg={posture.inclinationDeg}
                  accentColor="#3B82F6"
                  replayKey={missionReplayKey}
                  className="max-w-none!"
                />
              </div>

              <div className="min-w-0 w-full">
                <RadarSweepScope
                  rpm={posture.radarRpm}
                  rangeKm={160}
                  sweepSectorDeg={48}
                  showGrid
                  accentColor="#3B82F6"
                  replayKey={missionReplayKey}
                  className="max-w-none!"
                />
              </div>
            </div>

            <div className="min-w-0 w-full">
              <FlightAttitudeHud
                pitchDeg={posture.pitchDeg}
                rollDeg={posture.rollDeg}
                airspeedKts={310}
                altitudeFt={24500}
                turbulence={posture.turbulence}
                accentColor="#3B82F6"
                className="max-w-none!"
              />
            </div>
          </div>
        )}

        {activeTab === 'downlink-sensors' && (
          <div className="grid grid-cols-1 @[896px]:grid-cols-2 gap-4">
            <div className="min-w-0 w-full">
              <SatelliteLinkTelemetry
                snrDb={posture.snrDb}
                atmosphericFade={posture.atmosphericFade}
                baudMsps={24}
                accentColor="#3B82F6"
                className="max-w-none!"
              />
            </div>

            <div className="min-w-0 w-full">
              <SystemTopologyMap
                trafficRate={posture.trafficRate}
                autoFailover
                showLatencies
                accentColor="#3B82F6"
                className="max-w-none!"
              />
            </div>

            <div className="min-w-0 w-full">
              <SeismographDrum
                gain={1.2}
                scrollSpeed={1.0}
                showEnvelope
                accentColor="#3B82F6"
                replayKey={missionReplayKey}
                className="max-w-none!"
              />
            </div>

            <div className="min-w-0 w-full">
              <ThermalHeatmapMatrix
                palette="cobalt"
                coolingRate={0.35}
                ambientTempC={22}
                showContours
                replayKey={missionReplayKey}
                className="max-w-none!"
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default MissionControlTelemetryTemplate;
