import type { ComponentEntry } from '../types/studio';

import { RadarSweepScope } from '../components/kit/telemetry/RadarSweepScope';
import { OrbitalGlobeTracker } from '../components/kit/telemetry/OrbitalGlobeTracker';
import { FlightAttitudeHud } from '../components/kit/telemetry/FlightAttitudeHud';
import { SeismographDrum } from '../components/kit/telemetry/SeismographDrum';
import {
  ThermalHeatmapMatrix,
  type ThermalPalette,
} from '../components/kit/telemetry/ThermalHeatmapMatrix';
import { SatelliteLinkTelemetry } from '../components/kit/telemetry/SatelliteLinkTelemetry';
import { BiometricPulseMonitor } from '../components/kit/telemetry/BiometricPulseMonitor';
import { SystemTopologyMap } from '../components/kit/telemetry/SystemTopologyMap';

import RadarSweepScopeSource from '../components/kit/telemetry/RadarSweepScope.tsx?raw';
import OrbitalGlobeTrackerSource from '../components/kit/telemetry/OrbitalGlobeTracker.tsx?raw';
import FlightAttitudeHudSource from '../components/kit/telemetry/FlightAttitudeHud.tsx?raw';
import SeismographDrumSource from '../components/kit/telemetry/SeismographDrum.tsx?raw';
import ThermalHeatmapMatrixSource from '../components/kit/telemetry/ThermalHeatmapMatrix.tsx?raw';
import SatelliteLinkTelemetrySource from '../components/kit/telemetry/SatelliteLinkTelemetry.tsx?raw';
import BiometricPulseMonitorSource from '../components/kit/telemetry/BiometricPulseMonitor.tsx?raw';
import SystemTopologyMapSource from '../components/kit/telemetry/SystemTopologyMap.tsx?raw';

export const WAVE7_TELEMETRY_CATALOG: ComponentEntry[] = [
  {
    id: 'radar-sweep-scope',
    name: 'RadarSweepScope',
    category: 'telemetry',
    family: 'Tactical & Geospatial',
    engine: 'canvas',
    isNew: true,
    summary:
      'Canvas 2D tactical Plan Position Indicator (PPI) radar scope with phosphor decay sweep sector, fading moving contact echoes, range rings, click-to-lock reticle coordinates, and live RPM control.',
    tags: ['radar', 'ppi', 'tactical', 'canvas', 'telemetry'],
    supportsReplay: true,
    defaults: {
      rpm: 12,
      rangeKm: 120,
      sweepSectorDeg: 50,
      showGrid: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Sector Patrol',
        values: {
          rpm: 12,
          rangeKm: 120,
          sweepSectorDeg: 50,
          showGrid: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Speed Intercept',
        values: {
          rpm: 28,
          rangeKm: 200,
          sweepSectorDeg: 65,
          showGrid: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Close Perimeter',
        values: {
          rpm: 8,
          rangeKm: 80,
          sweepSectorDeg: 35,
          showGrid: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'rpm',
        label: 'Sweep Speed',
        type: 'range',
        min: 4,
        max: 36,
        step: 4,
        unit: 'RPM',
      },
      {
        key: 'rangeKm',
        label: 'Max Range',
        type: 'range',
        min: 40,
        max: 240,
        step: 40,
        unit: 'km',
      },
      {
        key: 'sweepSectorDeg',
        label: 'Phosphor Trail',
        type: 'range',
        min: 20,
        max: 80,
        step: 15,
        unit: 'deg',
      },
      { key: 'showGrid', label: 'Radial Grid', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'rpm',
        type: 'number',
        defaultValue: '12',
        description: 'Antenna sweep rotation speed in revolutions per minute.',
      },
      {
        name: 'rangeKm',
        type: 'number',
        defaultValue: '120',
        description: 'Maximum display range in kilometers across the four concentric rings.',
      },
      {
        name: 'sweepSectorDeg',
        type: 'number',
        defaultValue: '50',
        description: 'Angular span of the trailing phosphor decay sector behind the sweep beam.',
      },
      {
        name: 'showGrid',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays 30-degree radial bearing spokes across the scope disc.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary phosphor sweep and contact echo glow color.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset sweep azimuth and re-seed contact echoes.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer radar bezel.',
      },
    ],
    sourceCode: RadarSweepScopeSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <RadarSweepScope
          rpm={Number(props.rpm ?? 12)}
          rangeKm={Number(props.rangeKm ?? 120)}
          sweepSectorDeg={Number(props.sweepSectorDeg ?? 50)}
          showGrid={Boolean(props.showGrid ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click any contact or coordinate on the radar disc to lock reticle · Adjust RPM below
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<RadarSweepScope\n  rpm={${Number(props.rpm ?? 12)}}\n  rangeKm={${Number(props.rangeKm ?? 120)}}\n  sweepSectorDeg={${Number(props.sweepSectorDeg ?? 50)}}\n  showGrid={${Boolean(props.showGrid ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'orbital-globe-tracker',
    name: 'OrbitalGlobeTracker',
    category: 'telemetry',
    family: 'Tactical & Geospatial',
    engine: 'canvas',
    isNew: true,
    summary:
      'Canvas 2D orthographic 3D wireframe Earth projection featuring drag-to-rotate latitude/longitude with inertia, animated satellite ground-track great-circle arcs, and pulsing ground station RF links.',
    tags: ['globe', 'orbital', 'satellite', '3d', 'canvas'],
    supportsReplay: true,
    defaults: {
      spinSpeed: 0.4,
      orbitInclinationDeg: 52,
      autoSpin: true,
      showGraticule: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'ISS Orbital Plane',
        values: {
          spinSpeed: 0.4,
          orbitInclinationDeg: 52,
          autoSpin: true,
          showGraticule: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Polar Recon Sweep',
        values: {
          spinSpeed: 0.8,
          orbitInclinationDeg: 80,
          autoSpin: true,
          showGraticule: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Equatorial Inspection',
        values: {
          spinSpeed: 0.2,
          orbitInclinationDeg: 28,
          autoSpin: false,
          showGraticule: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'spinSpeed',
        label: 'Rotation Speed',
        type: 'range',
        min: 0.1,
        max: 1.2,
        step: 0.1,
        unit: 'x',
      },
      {
        key: 'orbitInclinationDeg',
        label: 'Inclination',
        type: 'range',
        min: 20,
        max: 80,
        step: 4,
        unit: 'deg',
      },
      { key: 'autoSpin', label: 'Auto Spin', type: 'boolean' },
      { key: 'showGraticule', label: 'Show Graticule', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'spinSpeed',
        type: 'number',
        defaultValue: '0.4',
        description: 'Auto-rotation angular velocity multiplier around the polar axis.',
      },
      {
        name: 'orbitInclinationDeg',
        type: 'number',
        defaultValue: '52',
        description: 'Orbital inclination angle in degrees for the primary tracked plane.',
      },
      {
        name: 'autoSpin',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Enables continuous longitudinal Earth rotation when not dragging.',
      },
      {
        name: 'showGraticule',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders 30-degree meridian and parallel wireframe coordinates.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for the primary orbital plane and atmospheric aura.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset orientation and orbital phase.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: OrbitalGlobeTrackerSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <OrbitalGlobeTracker
          spinSpeed={Number(props.spinSpeed ?? 0.4)}
          orbitInclinationDeg={Number(props.orbitInclinationDeg ?? 52)}
          autoSpin={Boolean(props.autoSpin ?? true)}
          showGraticule={Boolean(props.showGraticule ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Drag the globe to inspect hemispheres · Green dashed beams indicate active DSN downlinks
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<OrbitalGlobeTracker\n  spinSpeed={${Number(props.spinSpeed ?? 0.4)}}\n  orbitInclinationDeg={${Number(props.orbitInclinationDeg ?? 52)}}\n  autoSpin={${Boolean(props.autoSpin ?? true)}}\n  showGraticule={${Boolean(props.showGraticule ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'flight-attitude-hud',
    name: 'FlightAttitudeHud',
    category: 'telemetry',
    family: 'Avionics & Spatial',
    engine: 'svg',
    isNew: true,
    summary:
      'Precision SVG artificial horizon avionics HUD with rotating pitch ladder, bank angle roll scale, sliding airspeed and altitude vertical tapes, heading compass strip, and Turbulence Demo toggle.',
    tags: ['avionics', 'hud', 'horizon', 'svg', 'flight'],
    supportsReplay: false,
    defaults: {
      pitchDeg: 4,
      rollDeg: -8,
      airspeedKts: 285,
      altitudeFt: 14500,
      turbulence: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Cruise Climb',
        values: {
          pitchDeg: 4,
          rollDeg: -8,
          airspeedKts: 285,
          altitudeFt: 14500,
          turbulence: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Supersonic Bank',
        values: {
          pitchDeg: 12,
          rollDeg: 24,
          airspeedKts: 440,
          altitudeFt: 29000,
          turbulence: false,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Storm Approach',
        values: {
          pitchDeg: -6,
          rollDeg: 14,
          airspeedKts: 175,
          altitudeFt: 4500,
          turbulence: true,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'pitchDeg',
        label: 'Pitch Angle',
        type: 'range',
        min: -25,
        max: 25,
        step: 1,
        unit: 'deg',
      },
      {
        key: 'rollDeg',
        label: 'Roll Bank',
        type: 'range',
        min: -45,
        max: 45,
        step: 1,
        unit: 'deg',
      },
      {
        key: 'airspeedKts',
        label: 'Airspeed',
        type: 'range',
        min: 120,
        max: 480,
        step: 5,
        unit: 'kts',
      },
      {
        key: 'altitudeFt',
        label: 'Altitude',
        type: 'range',
        min: 1000,
        max: 35000,
        step: 500,
        unit: 'ft',
      },
      { key: 'turbulence', label: 'Turbulence Demo', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'pitchDeg',
        type: 'number',
        defaultValue: '4',
        description: 'Aircraft pitch attitude angle in degrees (-25 to +25).',
      },
      {
        name: 'rollDeg',
        type: 'number',
        defaultValue: '-8',
        description: 'Aircraft bank/roll angle in degrees (-45 to +45).',
      },
      {
        name: 'airspeedKts',
        type: 'number',
        defaultValue: '285',
        description: 'Indicated airspeed displayed on the sliding left vertical tape.',
      },
      {
        name: 'altitudeFt',
        type: 'number',
        defaultValue: '14500',
        description: 'Barometric altitude displayed on the sliding right vertical tape.',
      },
      {
        name: 'turbulence',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Enables multi-axis atmospheric oscillation across pitch, roll, and tapes.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for readout borders and bank lubber pointer.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer avionics bezel.',
      },
    ],
    sourceCode: FlightAttitudeHudSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <FlightAttitudeHud
          pitchDeg={Number(props.pitchDeg ?? 4)}
          rollDeg={Number(props.rollDeg ?? -8)}
          airspeedKts={Number(props.airspeedKts ?? 285)}
          altitudeFt={Number(props.altitudeFt ?? 14500)}
          turbulence={Boolean(props.turbulence ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Drag inside the artificial horizon to steer pitch/roll · Toggle Turbulence Demo for live motion
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<FlightAttitudeHud\n  pitchDeg={${Number(props.pitchDeg ?? 4)}}\n  rollDeg={${Number(props.rollDeg ?? -8)}}\n  airspeedKts={${Number(props.airspeedKts ?? 285)}}\n  altitudeFt={${Number(props.altitudeFt ?? 14500)}}\n  turbulence={${Boolean(props.turbulence ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'seismograph-drum',
    name: 'SeismographDrum',
    category: 'telemetry',
    family: 'Physical Sensors',
    engine: 'canvas',
    isNew: true,
    summary:
      'Canvas 2D 3-channel X/Y/Z scrolling seismograph waveform monitor with an interactive Trigger Quake burst synthesizer injecting damped P-wave and S-wave envelopes, gain slider, and live magnitude readout.',
    tags: ['seismograph', 'waveform', 'earthquake', 'canvas', 'sensors'],
    supportsReplay: true,
    defaults: {
      gain: 1.2,
      scrollSpeed: 1.0,
      showEnvelope: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Station Baseline',
        values: {
          gain: 1.2,
          scrollSpeed: 1.0,
          showEnvelope: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Gain Telemetry',
        values: {
          gain: 2.4,
          scrollSpeed: 1.6,
          showEnvelope: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Microseism Watch',
        values: {
          gain: 0.8,
          scrollSpeed: 0.6,
          showEnvelope: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'gain',
        label: 'Gain Sensitivity',
        type: 'range',
        min: 0.4,
        max: 3.0,
        step: 0.2,
        unit: 'x',
      },
      {
        key: 'scrollSpeed',
        label: 'Drum Speed',
        type: 'range',
        min: 0.4,
        max: 2.0,
        step: 0.2,
        unit: 'x',
      },
      { key: 'showEnvelope', label: 'RMS Envelope', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'gain',
        type: 'number',
        defaultValue: '1.2',
        description: 'Amplification multiplier applied across X, Y, and Z seismic channels.',
      },
      {
        name: 'scrollSpeed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Horizontal drum chart feed velocity multiplier.',
      },
      {
        name: 'showEnvelope',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders shaded RMS P/S wave energy envelopes behind each trace.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary trace color applied to the CH-X horizontal sensor channel.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to clear peak hold and re-seed seismic history.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer monitor bezel.',
      },
    ],
    sourceCode: SeismographDrumSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <SeismographDrum
          gain={Number(props.gain ?? 1.2)}
          scrollSpeed={Number(props.scrollSpeed ?? 1.0)}
          showEnvelope={Boolean(props.showEnvelope ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click Trigger Quake to inject synthetic P-wave + delayed S-wave seismic bursts
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<SeismographDrum\n  gain={${Number(props.gain ?? 1.2)}}\n  scrollSpeed={${Number(props.scrollSpeed ?? 1.0)}}\n  showEnvelope={${Boolean(props.showEnvelope ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'thermal-heatmap-matrix',
    name: 'ThermalHeatmapMatrix',
    category: 'telemetry',
    family: 'Physical Sensors',
    engine: 'canvas',
    isNew: true,
    summary:
      'Canvas 2D smooth bilinear infrared sensor matrix heatmap where moving the cursor radiates cooling thermal trails, with Ironbow/Cobalt/Mono palettes, Ambient Reset, and spot °C crosshair readout.',
    tags: ['thermal', 'infrared', 'heatmap', 'canvas', 'flir'],
    supportsReplay: true,
    defaults: {
      palette: 'ironbow',
      coolingRate: 0.35,
      ambientTempC: 22,
      showContours: true,
    },
    presets: [
      {
        label: 'Ironbow FLIR',
        values: {
          palette: 'ironbow',
          coolingRate: 0.35,
          ambientTempC: 22,
          showContours: true,
        },
      },
      {
        label: 'Cobalt Cryo',
        values: {
          palette: 'cobalt',
          coolingRate: 0.15,
          ambientTempC: 18,
          showContours: true,
        },
      },
      {
        label: 'Monochrome Lab',
        values: {
          palette: 'mono',
          coolingRate: 0.65,
          ambientTempC: 26,
          showContours: false,
        },
      },
    ],
    controls: [
      {
        key: 'palette',
        label: 'Thermal Palette',
        type: 'select',
        options: [
          { label: 'Ironbow', value: 'ironbow' },
          { label: 'Cobalt', value: 'cobalt' },
          { label: 'Mono', value: 'mono' },
        ],
      },
      {
        key: 'coolingRate',
        label: 'Cooling Rate',
        type: 'range',
        min: 0.1,
        max: 0.85,
        step: 0.05,
      },
      {
        key: 'ambientTempC',
        label: 'Ambient Baseline',
        type: 'range',
        min: 16,
        max: 30,
        step: 2,
        unit: 'C',
      },
      { key: 'showContours', label: 'Sensor Reticle Grid', type: 'boolean' },
    ],
    propDocs: [
      {
        name: 'palette',
        type: "'ironbow' | 'cobalt' | 'mono'",
        defaultValue: "'ironbow'",
        description: 'Pseudocolor lookup table applied to the bilinear thermal matrix.',
      },
      {
        name: 'coolingRate',
        type: 'number',
        defaultValue: '0.35',
        description: 'Exponential dissipation rate returning elevated trails back to ambient.',
      },
      {
        name: 'ambientTempC',
        type: 'number',
        defaultValue: '22',
        description: 'Baseline equilibrium temperature in degrees Celsius.',
      },
      {
        name: 'showContours',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Overlays subtle sensor matrix calibration grid lines.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to re-seed baseline thermal signatures.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer sensor bezel.',
      },
    ],
    sourceCode: ThermalHeatmapMatrixSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ThermalHeatmapMatrix
          palette={(props.palette as ThermalPalette) ?? 'ironbow'}
          coolingRate={Number(props.coolingRate ?? 0.35)}
          ambientTempC={Number(props.ambientTempC ?? 22)}
          showContours={Boolean(props.showContours ?? true)}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Move or press cursor inside frame to radiate thermal trails · Switch palettes or Ambient Reset
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ThermalHeatmapMatrix\n  palette="${String(props.palette ?? 'ironbow')}"\n  coolingRate={${Number(props.coolingRate ?? 0.35)}}\n  ambientTempC={${Number(props.ambientTempC ?? 22)}}\n  showContours={${Boolean(props.showContours ?? true)}}\n/>`,
  },

  {
    id: 'satellite-link-telemetry',
    name: 'SatelliteLinkTelemetry',
    category: 'telemetry',
    family: 'RF & Link Diagnostics',
    engine: 'svg',
    isNew: true,
    summary:
      'SVG deep-space telemetry panel displaying a live noisy QPSK phase constellation scatter plot, segmented SNR dB meter, carrier lock badge, throughput sparkline, and Atmospheric Fade simulation toggle.',
    tags: ['qpsk', 'satellite', 'rf', 'constellation', 'svg'],
    supportsReplay: false,
    defaults: {
      snrDb: 18,
      baudMsps: 24,
      atmosphericFade: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Ka-Band Nominal',
        values: {
          snrDb: 18,
          baudMsps: 24,
          atmosphericFade: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Gain Clear',
        values: {
          snrDb: 26,
          baudMsps: 44,
          atmosphericFade: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Ionospheric Storm',
        values: {
          snrDb: 14,
          baudMsps: 16,
          atmosphericFade: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'snrDb',
        label: 'Nominal SNR',
        type: 'range',
        min: 4,
        max: 28,
        step: 2,
        unit: 'dB',
      },
      {
        key: 'baudMsps',
        label: 'Symbol Rate',
        type: 'range',
        min: 8,
        max: 48,
        step: 4,
        unit: 'Msps',
      },
      { key: 'atmosphericFade', label: 'Atmospheric Fade', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'snrDb',
        type: 'number',
        defaultValue: '18',
        description: 'Nominal signal-to-noise ratio in decibels before atmospheric attenuation.',
      },
      {
        name: 'baudMsps',
        type: 'number',
        defaultValue: '24',
        description: 'Downlink QPSK symbol baud rate in megasymbols per second.',
      },
      {
        name: 'atmosphericFade',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Simulates ~9.5 dB rain/ionospheric attenuation dispersing constellation symbols.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary RF constellation symbol dot and scope highlight color.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer telemetry panel.',
      },
    ],
    sourceCode: SatelliteLinkTelemetrySource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <SatelliteLinkTelemetry
          snrDb={Number(props.snrDb ?? 18)}
          baudMsps={Number(props.baudMsps ?? 24)}
          atmosphericFade={Boolean(props.atmosphericFade ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Toggle Atmospheric Fade to test QPSK symbol dispersion, carrier lock, and throughput drop
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<SatelliteLinkTelemetry\n  snrDb={${Number(props.snrDb ?? 18)}}\n  baudMsps={${Number(props.baudMsps ?? 24)}}\n  atmosphericFade={${Boolean(props.atmosphericFade ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'biometric-pulse-monitor',
    name: 'BiometricPulseMonitor',
    category: 'telemetry',
    family: 'Clinical & Bio-Metrics',
    engine: 'canvas',
    isNew: true,
    summary:
      'Canvas 2D multi-lead ECG and SpO2 plethysmograph clinical monitor featuring synthetic P-QRS-T complex morphology, sweeping erase bar, adjustable BPM (50..160), and Resting/Recovery/Sprint presets.',
    tags: ['ecg', 'biometric', 'pulse', 'spo2', 'canvas'],
    supportsReplay: true,
    defaults: {
      bpm: 70,
      sweepSpeed: 1.0,
      showGrid: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Resting',
        values: {
          bpm: 65,
          sweepSpeed: 1.0,
          showGrid: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Recovery',
        values: {
          bpm: 95,
          sweepSpeed: 1.25,
          showGrid: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Sprint',
        values: {
          bpm: 145,
          sweepSpeed: 1.5,
          showGrid: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'bpm',
        label: 'Heart Rate',
        type: 'range',
        min: 50,
        max: 160,
        step: 5,
        unit: 'BPM',
      },
      {
        key: 'sweepSpeed',
        label: 'Sweep Speed',
        type: 'range',
        min: 0.5,
        max: 2.0,
        step: 0.25,
        unit: 'x',
      },
      { key: 'showGrid', label: 'Clinical Grid', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'bpm',
        type: 'number',
        defaultValue: '70',
        description: 'Target cardiac beat frequency in beats per minute (50 to 160, step 5).',
      },
      {
        name: 'sweepSpeed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Horizontal clinical sweep erase bar speed multiplier.',
      },
      {
        name: 'showGrid',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders major and minor millimeter calibration grid divisions.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary Lead II ECG waveform trace and numeric heart rate color.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to re-seed and reset the sweep cursor.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer clinical monitor.',
      },
    ],
    sourceCode: BiometricPulseMonitorSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <BiometricPulseMonitor
          bpm={Number(props.bpm ?? 70)}
          sweepSpeed={Number(props.sweepSpeed ?? 1.0)}
          showGrid={Boolean(props.showGrid ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Switch Resting / Recovery / Sprint presets or drag BPM slider to adjust cardiac rate
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<BiometricPulseMonitor\n  bpm={${Number(props.bpm ?? 70)}}\n  sweepSpeed={${Number(props.sweepSpeed ?? 1.0)}}\n  showGrid={${Boolean(props.showGrid ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'system-topology-map',
    name: 'SystemTopologyMap',
    category: 'telemetry',
    family: 'Distributed Systems',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive SVG distributed cluster topology (Edge CDN -> API Gateway -> Region Shards -> Primary/Replica DB) with animated packet flow and clickable node fault-injection that dynamically reroutes traffic.',
    tags: ['topology', 'cluster', 'failover', 'svg', 'distributed'],
    supportsReplay: false,
    defaults: {
      trafficRate: 1.0,
      autoFailover: true,
      showLatencies: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Mesh',
        values: {
          trafficRate: 1.0,
          autoFailover: true,
          showLatencies: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Peak Surge',
        values: {
          trafficRate: 2.25,
          autoFailover: true,
          showLatencies: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Strict Partition',
        values: {
          trafficRate: 0.75,
          autoFailover: false,
          showLatencies: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'trafficRate',
        label: 'Traffic Load',
        type: 'range',
        min: 0.5,
        max: 2.5,
        step: 0.25,
        unit: 'x',
      },
      { key: 'autoFailover', label: 'Auto Failover', type: 'boolean' },
      { key: 'showLatencies', label: 'Node Telemetry', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'trafficRate',
        type: 'number',
        defaultValue: '1.0',
        description: 'Cluster throughput multiplier scaling node RPS and packet animation speed.',
      },
      {
        name: 'autoFailover',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Automatically reroutes traffic around faulted gateways, shards, and Primary DB.',
      },
      {
        name: 'showLatencies',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays live per-node latency (ms) and requests-per-second tags.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary healthy link and packet telemetry highlight color.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer topology card.',
      },
    ],
    sourceCode: SystemTopologyMapSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <SystemTopologyMap
          trafficRate={Number(props.trafficRate ?? 1.0)}
          autoFailover={Boolean(props.autoFailover ?? true)}
          showLatencies={Boolean(props.showLatencies ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click any node to inject or recover a fault and observe dynamic failover rerouting
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<SystemTopologyMap\n  trafficRate={${Number(props.trafficRate ?? 1.0)}}\n  autoFailover={${Boolean(props.autoFailover ?? true)}}\n  showLatencies={${Boolean(props.showLatencies ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
