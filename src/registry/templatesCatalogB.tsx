import type { TemplateEntry } from '../types/studio';

import { DevToolsObservabilityTemplate } from '../components/templates/DevToolsObservabilityTemplate';
import { AudioProductionDawTemplate } from '../components/templates/AudioProductionDawTemplate';
import { MissionControlTelemetryTemplate } from '../components/templates/MissionControlTelemetryTemplate';
import { CollaborativeDesignStudioTemplate } from '../components/templates/CollaborativeDesignStudioTemplate';

import DevToolsObservabilityTemplateSource from '../components/templates/DevToolsObservabilityTemplate.tsx?raw';
import AudioProductionDawTemplateSource from '../components/templates/AudioProductionDawTemplate.tsx?raw';
import MissionControlTelemetryTemplateSource from '../components/templates/MissionControlTelemetryTemplate.tsx?raw';
import CollaborativeDesignStudioTemplateSource from '../components/templates/CollaborativeDesignStudioTemplate.tsx?raw';

export const TEMPLATES_CATALOG_B: TemplateEntry[] = [
  {
    id: 'devtools-observability',
    name: 'Cloud DevTools & Observability',
    tagline:
      'Multi-cluster engineering workbench uniting file exploration, API probing, live logs, diffs, cron, secrets, and regex.',
    description:
      'Production cloud engineering cockpit featuring a collapsible FileTreeExplorer repository sidebar and four focused tabs (API & Logs, Diff & JSON, Cron & Secrets, Regex & Keys) synchronized to the active cluster target.',
    category: 'devtools',
    badge: '9 Primitives',
    accentColor: '#3B82F6',
    usedComponents: [
      'FileTreeExplorer',
      'ApiRequestPlayground',
      'LogStreamConsole',
      'DiffViewer',
      'JsonTreeInspector',
      'CronScheduleBuilder',
      'EnvVaultEditor',
      'RegexTesterLab',
      'ShortcutCheatSheet',
    ],
    highlights: [
      'Cluster switcher (iad-prod-04, eu-staging-02, ap-canary-01) driving API target, JSON telemetry, and cron schedule',
      'Compact FileTreeExplorer sidebar on wide screens that stacks cleanly below on Tablet and Mobile frames',
      'Live LogStreamConsole, split/unified DiffViewer, masked EnvVaultEditor, and keyboard-reactive ShortcutCheatSheet',
    ],
    sourceCode: DevToolsObservabilityTemplateSource,
    renderTemplate: () => <DevToolsObservabilityTemplate />,
  },
  {
    id: 'audio-production-daw',
    name: 'Audio Production DAW Rack',
    tagline:
      'Browser synthesis, 16-step drum sequencing, console mixing, Eurorack patching, EQ mastering, and stem timeline.',
    description:
      'Complete dark-mode audio workstation with a master BPM/swing/drive transport header driving a 16-step sequencer, 5-strip console mixer, 64-band spectrum analyzer, dual analog VU meters, XY synth pad, Eurorack patch bay, and NLE scrubber.',
    category: 'audio',
    badge: '9 Primitives',
    accentColor: '#3B82F6',
    usedComponents: [
      'StepSequencer',
      'AudioMixerRack',
      'SpectrumAnalyzer',
      'AnalogVuConsole',
      'SynthPadXY',
      'PatchBayMatrix',
      'OscilloscopeMonitor',
      'EqualizerCurve',
      'VideoTimelineScrubber',
    ],
    highlights: [
      'Master transport header controls BPM (116/124/132), swing %, and drive stage across Groove & Mixer racks',
      'Lazy user-gesture Web Audio synthesis scoped strictly inside child primitives with clipped gain protection',
      '5-band interactive parametric EqualizerCurve and 30 FPS multi-track VideoTimelineScrubber in Mastering & Timeline',
    ],
    sourceCode: AudioProductionDawTemplateSource,
    renderTemplate: () => <AudioProductionDawTemplate />,
  },
  {
    id: 'mission-control-hud',
    name: 'Mission Control & Telemetry HUD',
    tagline:
      'Aerospace operations deck pairing a mechanical split-flap board with 3D orbital tracking, radar, HUD, and RF downlink.',
    description:
      'Aerospace flight operations console led by a live SplitFlapBoard and Flight Director readout, splitting Orbital & Radar instrumentation from RF Downlink, seismic waveform, thermal IR array, and failover topology.',
    category: 'telemetry',
    badge: '8 Primitives',
    accentColor: '#3B82F6',
    usedComponents: [
      'SplitFlapBoard',
      'OrbitalGlobeTracker',
      'RadarSweepScope',
      'FlightAttitudeHud',
      'SatelliteLinkTelemetry',
      'SeismographDrum',
      'ThermalHeatmapMatrix',
      'SystemTopologyMap',
    ],
    highlights: [
      'Flight posture switcher (Nominal Orbit, AOS Station Pass, RF Fade Drill) cascading across SplitFlapBoard and telemetry instruments',
      'Interactive 3D wireframe OrbitalGlobeTracker, X-band RadarSweepScope lock-on, and draggable FlightAttitudeHud horizon',
      'QPSK SatelliteLinkTelemetry constellation, auto-failover SystemTopologyMap, 3-axis SeismographDrum, and interactive IR ThermalHeatmapMatrix',
    ],
    sourceCode: MissionControlTelemetryTemplateSource,
    renderTemplate: () => <MissionControlTelemetryTemplate />,
  },
  {
    id: 'collab-design-studio',
    name: 'Collaborative Design Studio',
    tagline:
      'Multiplayer design review, spatial annotations, version diffs, color & motion token labs, and compute node flows.',
    description:
      'Full-stack multiplayer design workspace combining a live PresenceAvatarStack, ReactionPickerBar, and toggleable NotificationCenter inbox drawer above Multiplayer Review, Color & Motion token labs, and procedural Node Flows.',
    category: 'creative',
    badge: '12 Primitives',
    accentColor: '#3B82F6',
    usedComponents: [
      'PresenceAvatarStack',
      'ReactionPickerBar',
      'NotificationCenter',
      'LiveCursorPresence',
      'CommentPinBoard',
      'VersionHistoryRail',
      'ActivityFeedStream',
      'CubicBezierEditor',
      'ColorHarmonyWheel',
      'TypographyScaleLab',
      'MeshGradientStudio',
      'NodeGraphEditor',
    ],
    highlights: [
      'Collapsible top collaboration deck with PresenceAvatarStack, ReactionPickerBar, and unread-badged NotificationCenter inbox trigger',
      'Synchronized Design System Token presets driving ColorHarmonyWheel WCAG ratios, CubicBezierEditor springs, TypographyScaleLab, and MeshGradientStudio',
      'Interactive multiplayer LiveCursorPresence, spatial CommentPinBoard, VersionHistoryRail, ActivityFeedStream, and draggable NodeGraphEditor',
    ],
    sourceCode: CollaborativeDesignStudioTemplateSource,
    renderTemplate: () => <CollaborativeDesignStudioTemplate />,
  },
];
