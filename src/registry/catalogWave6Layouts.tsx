import type { ComponentEntry } from '../types/studio';

import {
  SkeletonShimmerCard,
  type SkeletonVariant,
} from '../components/kit/layouts/SkeletonShimmerCard';
import {
  KineticSpinnerSet,
  type SpinnerId,
  type SpinnerViewMode,
} from '../components/kit/layouts/KineticSpinnerSet';
import { ProgressRingStepper } from '../components/kit/layouts/ProgressRingStepper';
import {
  MorphingModalDialog,
  type MorphModalVariant,
} from '../components/kit/layouts/MorphingModalDialog';
import { ContextMenuSurface } from '../components/kit/layouts/ContextMenuSurface';
import {
  SpotlightSearchOverlay,
  type SpotlightScope,
} from '../components/kit/layouts/SpotlightSearchOverlay';
import { MagneticNavRail } from '../components/kit/layouts/MagneticNavRail';
import {
  EmptyStateCanvas,
  type EmptyScenarioId,
} from '../components/kit/layouts/EmptyStateCanvas';

import SkeletonShimmerCardSource from '../components/kit/layouts/SkeletonShimmerCard.tsx?raw';
import KineticSpinnerSetSource from '../components/kit/layouts/KineticSpinnerSet.tsx?raw';
import ProgressRingStepperSource from '../components/kit/layouts/ProgressRingStepper.tsx?raw';
import MorphingModalDialogSource from '../components/kit/layouts/MorphingModalDialog.tsx?raw';
import ContextMenuSurfaceSource from '../components/kit/layouts/ContextMenuSurface.tsx?raw';
import SpotlightSearchOverlaySource from '../components/kit/layouts/SpotlightSearchOverlay.tsx?raw';
import MagneticNavRailSource from '../components/kit/layouts/MagneticNavRail.tsx?raw';
import EmptyStateCanvasSource from '../components/kit/layouts/EmptyStateCanvas.tsx?raw';

export const WAVE6_LAYOUTS_CATALOG: ComponentEntry[] = [
  {
    id: 'skeleton-shimmer-card',
    name: 'SkeletonShimmerCard',
    category: 'layouts',
    family: 'Loaders & Skeletons',
    engine: 'physics',
    isNew: true,
    summary:
      'Multi-variant skeleton shimmer loader supporting Card, List, and Analytics layouts with adjustable sweep velocity, angle, bone radius, and smooth crossfade hydration.',
    tags: ['skeleton', 'shimmer', 'loader', 'crossfade', 'placeholder'],
    supportsReplay: true,
    defaults: {
      variant: 'card',
      shimmerSpeed: 1.25,
      shimmerAngle: 15,
      boneRadius: 6,
      hydrated: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Service Card Sweep',
        values: {
          variant: 'card',
          shimmerSpeed: 1.25,
          shimmerAngle: 15,
          boneRadius: 6,
          hydrated: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Rapid Telemetry List',
        values: {
          variant: 'list',
          shimmerSpeed: 2.0,
          shimmerAngle: 30,
          boneRadius: 12,
          hydrated: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Sharp Analytics Grid',
        values: {
          variant: 'analytics',
          shimmerSpeed: 0.75,
          shimmerAngle: -15,
          boneRadius: 2,
          hydrated: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'variant',
        label: 'Layout Variant',
        type: 'select',
        options: [
          { label: 'Card', value: 'card' },
          { label: 'List', value: 'list' },
          { label: 'Analytics', value: 'analytics' },
        ],
      },
      {
        key: 'shimmerSpeed',
        label: 'Shimmer Speed',
        type: 'range',
        min: 0.5,
        max: 2.5,
        step: 0.25,
        unit: 'x',
      },
      {
        key: 'shimmerAngle',
        label: 'Sweep Angle',
        type: 'range',
        min: -45,
        max: 45,
        step: 15,
        unit: 'deg',
      },
      {
        key: 'boneRadius',
        label: 'Bone Radius',
        type: 'range',
        min: 2,
        max: 16,
        step: 2,
        unit: 'px',
      },
      { key: 'hydrated', label: 'Hydrate Content', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'variant',
        type: "'card' | 'list' | 'analytics'",
        defaultValue: "'card'",
        description: 'Structural skeleton and hydrated preview layout.',
      },
      {
        name: 'shimmerSpeed',
        type: 'number',
        defaultValue: '1.25',
        description: 'Sweep speed multiplier between 0.5x and 2.5x.',
      },
      {
        name: 'shimmerAngle',
        type: 'number',
        defaultValue: '15',
        description: 'Diagonal sheen gradient angle in degrees (-45 to 45).',
      },
      {
        name: 'boneRadius',
        type: 'number',
        defaultValue: '6',
        description: 'Corner radius applied to individual skeleton bones in pixels.',
      },
      {
        name: 'hydrated',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Crossfades cleanly between loading bones and live hydrated UI.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent tint used for shimmer highlight and hydrated icons.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset shimmer phase and sync hydration state.',
      },
      {
        name: 'onHydrateChange',
        type: '(hydrated: boolean) => void',
        defaultValue: 'undefined',
        description: 'Optional callback fired when the in-stage hydrate button is clicked.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: SkeletonShimmerCardSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <SkeletonShimmerCard
          variant={(props.variant as SkeletonVariant) ?? 'card'}
          shimmerSpeed={Number(props.shimmerSpeed ?? 1.25)}
          shimmerAngle={Number(props.shimmerAngle ?? 15)}
          boneRadius={Number(props.boneRadius ?? 6)}
          hydrated={Boolean(props.hydrated ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<SkeletonShimmerCard\n  variant="${String(props.variant ?? 'card')}"\n  shimmerSpeed={${Number(props.shimmerSpeed ?? 1.25)}}\n  shimmerAngle={${Number(props.shimmerAngle ?? 15)}}\n  boneRadius={${Number(props.boneRadius ?? 6)}}\n  hydrated={${Boolean(props.hydrated ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'kinetic-spinner-set',
    name: 'KineticSpinnerSet',
    category: 'layouts',
    family: 'Loaders & Skeletons',
    engine: 'svg',
    isNew: true,
    summary:
      'Interactive 6-spinner SVG geometric showcase featuring Orbital Ring, Radar Sweep, Quad Pulse, Gear Sync, Equalizer Bars, and Helix Dots with Grid and Focus inspection.',
    tags: ['spinner', 'svg', 'loader', 'orbital', 'radar', 'helix'],
    supportsReplay: false,
    defaults: {
      viewMode: 'grid',
      selectedSpinner: 'orbital',
      speed: 1.0,
      strokeWidth: 2.5,
      accentColor: '#3B82F6',
      paused: false,
    },
    presets: [
      {
        label: 'All 6 Studio Grid',
        values: {
          viewMode: 'grid',
          selectedSpinner: 'orbital',
          speed: 1.0,
          strokeWidth: 2.5,
          accentColor: '#3B82F6',
          paused: false,
        },
      },
      {
        label: 'High-Speed Radar Focus',
        values: {
          viewMode: 'focus',
          selectedSpinner: 'radar',
          speed: 1.8,
          strokeWidth: 3.5,
          accentColor: '#22C55E',
          paused: false,
        },
      },
      {
        label: 'Fine Precision Helix',
        values: {
          viewMode: 'focus',
          selectedSpinner: 'helix',
          speed: 0.6,
          strokeWidth: 1.5,
          accentColor: '#60A5FA',
          paused: false,
        },
      },
    ],
    controls: [
      {
        key: 'viewMode',
        label: 'View Mode',
        type: 'select',
        options: [
          { label: 'Grid (6)', value: 'grid' },
          { label: 'Single Focus', value: 'focus' },
        ],
      },
      {
        key: 'selectedSpinner',
        label: 'Focus Specimen',
        type: 'select',
        options: [
          { label: 'Orbital Ring', value: 'orbital' },
          { label: 'Radar Sweep', value: 'radar' },
          { label: 'Quad Pulse', value: 'quad' },
          { label: 'Gear Sync', value: 'gear' },
          { label: 'Equalizer Bars', value: 'equalizer' },
          { label: 'Helix Dots', value: 'helix' },
        ],
      },
      {
        key: 'speed',
        label: 'Motion Speed',
        type: 'range',
        min: 0.4,
        max: 2.4,
        step: 0.2,
        unit: 'x',
      },
      {
        key: 'strokeWidth',
        label: 'Stroke Width',
        type: 'range',
        min: 1.5,
        max: 4.5,
        step: 0.5,
        unit: 'px',
      },
      { key: 'paused', label: 'Paused', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'viewMode',
        type: "'grid' | 'focus'",
        defaultValue: "'grid'",
        description: 'Switches between 6-card overview grid and enlarged specimen view.',
      },
      {
        name: 'selectedSpinner',
        type: "'orbital' | 'radar' | 'quad' | 'gear' | 'equalizer' | 'helix'",
        defaultValue: "'orbital'",
        description: 'Active spinner specimen displayed in focus mode.',
      },
      {
        name: 'speed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Angular velocity and oscillation speed multiplier (0.4 to 2.4).',
      },
      {
        name: 'strokeWidth',
        type: 'number',
        defaultValue: '2.5',
        description: 'Vector stroke weight applied to spinner geometry (1.5 to 4.5).',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color across all 6 geometric specimens.',
      },
      {
        name: 'paused',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Freezes animation ticks while keeping crisp vector output.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: KineticSpinnerSetSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <KineticSpinnerSet
          viewMode={(props.viewMode as SpinnerViewMode) ?? 'grid'}
          selectedSpinner={(props.selectedSpinner as SpinnerId) ?? 'orbital'}
          speed={Number(props.speed ?? 1.0)}
          strokeWidth={Number(props.strokeWidth ?? 2.5)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          paused={Boolean(props.paused ?? false)}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<KineticSpinnerSet\n  viewMode="${String(props.viewMode ?? 'grid')}"\n  selectedSpinner="${String(props.selectedSpinner ?? 'orbital')}"\n  speed={${Number(props.speed ?? 1.0)}}\n  strokeWidth={${Number(props.strokeWidth ?? 2.5)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n  paused={${Boolean(props.paused ?? false)}}\n/>`,
  },

  {
    id: 'progress-ring-stepper',
    name: 'ProgressRingStepper',
    category: 'layouts',
    family: 'Loaders & Skeletons',
    engine: 'svg',
    isNew: true,
    summary:
      'SVG radial progress milestone ring synchronized with clickable CI/CD pipeline stages (Build, Lint, Test, Stage, Deploy), auto-step toggle, and live ETA countdown.',
    tags: ['progress', 'ring', 'stepper', 'pipeline', 'eta', 'svg'],
    supportsReplay: true,
    defaults: {
      autoStep: true,
      stepIntervalMs: 1600,
      ringThickness: 10,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Standard Pipeline',
        values: {
          autoStep: true,
          stepIntervalMs: 1600,
          ringThickness: 10,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Fast Canary Runner',
        values: {
          autoStep: true,
          stepIntervalMs: 800,
          ringThickness: 14,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Manual Gate Inspection',
        values: {
          autoStep: false,
          stepIntervalMs: 2800,
          ringThickness: 8,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      { key: 'autoStep', label: 'Auto-Step', type: 'boolean' },
      {
        key: 'stepIntervalMs',
        label: 'Step Interval',
        type: 'range',
        min: 800,
        max: 3200,
        step: 400,
        unit: 'ms',
      },
      {
        key: 'ringThickness',
        label: 'Ring Thickness',
        type: 'range',
        min: 6,
        max: 16,
        step: 2,
        unit: 'px',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'autoStep',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Continuously advances through pipeline stages on the active interval.',
      },
      {
        name: 'stepIntervalMs',
        type: 'number',
        defaultValue: '1600',
        description: 'Duration in milliseconds spent on each pipeline stage (800 to 3200).',
      },
      {
        name: 'ringThickness',
        type: 'number',
        defaultValue: '10',
        description: 'Stroke width of the SVG progress ring in pixels (6 to 16).',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for progress arc, tip beacon, and active stage.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restart pipeline execution from Build.',
      },
      {
        name: 'stages',
        type: 'PipelineStage[]',
        defaultValue: 'DEFAULT_PIPELINE_STAGES',
        description: 'Optional custom pipeline milestone stages.',
      },
      {
        name: 'onStageChange',
        type: '(stageIndex: number, stage: PipelineStage) => void',
        defaultValue: 'undefined',
        description: 'Optional callback fired when user selects a milestone stage.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: ProgressRingStepperSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ProgressRingStepper
          autoStep={Boolean(props.autoStep ?? true)}
          stepIntervalMs={Number(props.stepIntervalMs ?? 1600)}
          ringThickness={Number(props.ringThickness ?? 10)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<ProgressRingStepper\n  autoStep={${Boolean(props.autoStep ?? true)}}\n  stepIntervalMs={${Number(props.stepIntervalMs ?? 1600)}}\n  ringThickness={${Number(props.ringThickness ?? 10)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'morphing-modal-dialog',
    name: 'MorphingModalDialog',
    category: 'layouts',
    family: 'Overlays & Dialogs',
    engine: 'physics',
    isNew: true,
    summary:
      'Trigger surface that geometrically morphs into a stage-bounded dialog overlay with Confirm, Inspector, and Share presets, backdrop blur, and Escape dismissal.',
    tags: ['modal', 'dialog', 'morph', 'flip', 'overlay', 'bounded'],
    supportsReplay: false,
    defaults: {
      variant: 'confirm',
      morphDurationMs: 300,
      backdropBlur: 6,
      defaultOpen: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Rollback Confirm',
        values: {
          variant: 'confirm',
          morphDurationMs: 300,
          backdropBlur: 6,
          defaultOpen: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Snappy Telemetry Inspector',
        values: {
          variant: 'inspector',
          morphDurationMs: 240,
          backdropBlur: 10,
          defaultOpen: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Deliberate Share Sheet',
        values: {
          variant: 'share',
          morphDurationMs: 480,
          backdropBlur: 2,
          defaultOpen: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'variant',
        label: 'Dialog Variant',
        type: 'select',
        options: [
          { label: 'Confirm', value: 'confirm' },
          { label: 'Inspector', value: 'inspector' },
          { label: 'Share', value: 'share' },
        ],
      },
      {
        key: 'morphDurationMs',
        label: 'Morph Duration',
        type: 'range',
        min: 180,
        max: 540,
        step: 60,
        unit: 'ms',
      },
      {
        key: 'backdropBlur',
        label: 'Backdrop Blur',
        type: 'range',
        min: 0,
        max: 12,
        step: 2,
        unit: 'px',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'variant',
        type: "'confirm' | 'inspector' | 'share'",
        defaultValue: "'confirm'",
        description: 'Dialog content preset rendered during and after trigger morph.',
      },
      {
        name: 'morphDurationMs',
        type: 'number',
        defaultValue: '300',
        description: 'Duration of the geometric FLIP transition in milliseconds (180 to 540).',
      },
      {
        name: 'backdropBlur',
        type: 'number',
        defaultValue: '6',
        description: 'Stage-scoped backdrop blur radius in pixels (0 to 12).',
      },
      {
        name: 'defaultOpen',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Sets initial dialog visibility inside the bounded stage.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary accent color for trigger outline and action buttons.',
      },
      {
        name: 'onOpenChange',
        type: '(open: boolean) => void',
        defaultValue: 'undefined',
        description: 'Callback invoked whenever the dialog opens or closes.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the bounded stage frame.',
      },
    ],
    sourceCode: MorphingModalDialogSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <MorphingModalDialog
          variant={(props.variant as MorphModalVariant) ?? 'confirm'}
          morphDurationMs={Number(props.morphDurationMs ?? 300)}
          backdropBlur={Number(props.backdropBlur ?? 6)}
          defaultOpen={Boolean(props.defaultOpen ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<MorphingModalDialog\n  variant="${String(props.variant ?? 'confirm')}"\n  morphDurationMs={${Number(props.morphDurationMs ?? 300)}}\n  backdropBlur={${Number(props.backdropBlur ?? 6)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'context-menu-surface',
    name: 'ContextMenuSurface',
    category: 'layouts',
    family: 'Overlays & Dialogs',
    engine: 'physics',
    isNew: true,
    summary:
      'Bounded right-click and button-triggered context menu stage supporting nested submenus with edge-aware flipping, full keyboard arrow navigation, shortcut hints, and action telemetry.',
    tags: ['context-menu', 'submenu', 'keyboard', 'right-click', 'overlay'],
    supportsReplay: false,
    defaults: {
      showShortcuts: true,
      menuWidth: 220,
      submenuDelayMs: 100,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Standard Studio Menu',
        values: {
          showShortcuts: true,
          menuWidth: 220,
          submenuDelayMs: 100,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Instant Wide Menu',
        values: {
          showShortcuts: true,
          menuWidth: 240,
          submenuDelayMs: 0,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Compact Minimal',
        values: {
          showShortcuts: false,
          menuWidth: 180,
          submenuDelayMs: 200,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      { key: 'showShortcuts', label: 'Show Shortcuts', type: 'boolean' },
      {
        key: 'menuWidth',
        label: 'Menu Width',
        type: 'range',
        min: 180,
        max: 260,
        step: 20,
        unit: 'px',
      },
      {
        key: 'submenuDelayMs',
        label: 'Submenu Delay',
        type: 'range',
        min: 0,
        max: 300,
        step: 50,
        unit: 'ms',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'showShortcuts',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays keyboard shortcut hints alongside menu actions.',
      },
      {
        name: 'menuWidth',
        type: 'number',
        defaultValue: '220',
        description: 'Width of the root context menu panel in pixels (180 to 260).',
      },
      {
        name: 'submenuDelayMs',
        type: 'number',
        defaultValue: '100',
        description: 'Hover delay in milliseconds before opening nested submenus (0 to 300).',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active menu rows and selected surface nodes.',
      },
      {
        name: 'onAction',
        type: '(actionId: string, label: string) => void',
        defaultValue: 'undefined',
        description: 'Optional callback fired when a menu or submenu action is triggered.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the stage surface.',
      },
    ],
    sourceCode: ContextMenuSurfaceSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ContextMenuSurface
          showShortcuts={Boolean(props.showShortcuts ?? true)}
          menuWidth={Number(props.menuWidth ?? 220)}
          submenuDelayMs={Number(props.submenuDelayMs ?? 100)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<ContextMenuSurface\n  showShortcuts={${Boolean(props.showShortcuts ?? true)}}\n  menuWidth={${Number(props.menuWidth ?? 220)}}\n  submenuDelayMs={${Number(props.submenuDelayMs ?? 100)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'spotlight-search-overlay',
    name: 'SpotlightSearchOverlay',
    category: 'layouts',
    family: 'Overlays & Dialogs',
    engine: 'physics',
    isNew: true,
    summary:
      'Bounded command spotlight palette featuring fuzzy character-match highlighting, scope filter chips (All, Files, Symbols, Actions), Up/Down/Enter keyboard nav, and recent history tracking.',
    tags: ['spotlight', 'search', 'fuzzy', 'palette', 'overlay', 'keyboard'],
    supportsReplay: false,
    defaults: {
      defaultScope: 'all',
      showRecent: true,
      maxResults: 6,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'All Scopes + Recents',
        values: {
          defaultScope: 'all',
          showRecent: true,
          maxResults: 6,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Deep File Search',
        values: {
          defaultScope: 'files',
          showRecent: true,
          maxResults: 8,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Compact Action Runner',
        values: {
          defaultScope: 'actions',
          showRecent: false,
          maxResults: 4,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'defaultScope',
        label: 'Scope Filter',
        type: 'select',
        options: [
          { label: 'All', value: 'all' },
          { label: 'Files', value: 'files' },
          { label: 'Symbols', value: 'symbols' },
          { label: 'Actions', value: 'actions' },
        ],
      },
      { key: 'showRecent', label: 'Prioritize Recents', type: 'boolean' },
      {
        key: 'maxResults',
        label: 'Max Results',
        type: 'range',
        min: 4,
        max: 10,
        step: 2,
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'defaultScope',
        type: "'all' | 'files' | 'symbols' | 'actions'",
        defaultValue: "'all'",
        description: 'Initial category scope filter active inside the spotlight bar.',
      },
      {
        name: 'showRecent',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Prioritizes and tags recently executed items when query is empty.',
      },
      {
        name: 'maxResults',
        type: 'number',
        defaultValue: '6',
        description: 'Maximum visible rows rendered in the spotlight list (4 to 10).',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent color for matched character highlights and active selection.',
      },
      {
        name: 'defaultOpen',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Initial visibility of the bounded spotlight overlay.',
      },
      {
        name: 'items',
        type: 'SpotlightItem[]',
        defaultValue: 'DEFAULT_SPOTLIGHT_ITEMS',
        description: 'Optional custom array of files, symbols, and command actions.',
      },
      {
        name: 'onSelectItem',
        type: '(item: SpotlightItem) => void',
        defaultValue: 'undefined',
        description: 'Optional callback fired when a spotlight entry is invoked.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the bounded stage frame.',
      },
    ],
    sourceCode: SpotlightSearchOverlaySource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <SpotlightSearchOverlay
          defaultScope={(props.defaultScope as SpotlightScope) ?? 'all'}
          showRecent={Boolean(props.showRecent ?? true)}
          maxResults={Number(props.maxResults ?? 6)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<SpotlightSearchOverlay\n  defaultScope="${String(props.defaultScope ?? 'all')}"\n  showRecent={${Boolean(props.showRecent ?? true)}}\n  maxResults={${Number(props.maxResults ?? 6)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'magnetic-nav-rail',
    name: 'MagneticNavRail',
    category: 'layouts',
    family: 'Navigation & Layout',
    engine: 'physics',
    isNew: true,
    summary:
      'Collapsible studio sidebar navigation rail featuring a Hooke-spring sliding active indicator pill, hover magnetic icon pull, status badge counters, and paired live route pane.',
    tags: ['navigation', 'sidebar', 'rail', 'spring', 'magnetic', 'collapsible'],
    supportsReplay: false,
    defaults: {
      collapsed: false,
      springStiffness: 280,
      magneticPull: 4,
      showBadges: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Expanded Studio Rail',
        values: {
          collapsed: false,
          springStiffness: 280,
          magneticPull: 4,
          showBadges: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Snappy Magnetic Rail',
        values: {
          collapsed: false,
          springStiffness: 360,
          magneticPull: 8,
          showBadges: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Compact Icon Rail',
        values: {
          collapsed: true,
          springStiffness: 200,
          magneticPull: 0,
          showBadges: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      { key: 'collapsed', label: 'Collapsed Rail', type: 'boolean' },
      {
        key: 'springStiffness',
        label: 'Spring Stiffness',
        type: 'range',
        min: 160,
        max: 400,
        step: 40,
      },
      {
        key: 'magneticPull',
        label: 'Magnetic Pull',
        type: 'range',
        min: 0,
        max: 10,
        step: 2,
        unit: 'px',
      },
      { key: 'showBadges', label: 'Show Badges', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'collapsed',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Switches between expanded 216px rail and compact 64px icon rail.',
      },
      {
        name: 'springStiffness',
        type: 'number',
        defaultValue: '280',
        description: 'Hooke spring constant controlling active indicator pill travel (160 to 400).',
      },
      {
        name: 'magneticPull',
        type: 'number',
        defaultValue: '4',
        description: 'Maximum pointer hover attraction offset in pixels (0 to 10).',
      },
      {
        name: 'showBadges',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays count and LIVE status badges next to rail items.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent highlight color for the spring pill indicator and active icon.',
      },
      {
        name: 'items',
        type: 'NavRailItem[]',
        defaultValue: 'DEFAULT_NAV_ITEMS',
        description: 'Optional custom array of studio navigation entries.',
      },
      {
        name: 'onNavigate',
        type: '(itemId: string) => void',
        defaultValue: 'undefined',
        description: 'Optional callback fired whenever the active navigation item changes.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer shell.',
      },
    ],
    sourceCode: MagneticNavRailSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <MagneticNavRail
          collapsed={Boolean(props.collapsed ?? false)}
          springStiffness={Number(props.springStiffness ?? 280)}
          magneticPull={Number(props.magneticPull ?? 4)}
          showBadges={Boolean(props.showBadges ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<MagneticNavRail\n  collapsed={${Boolean(props.collapsed ?? false)}}\n  springStiffness={${Number(props.springStiffness ?? 280)}}\n  magneticPull={${Number(props.magneticPull ?? 4)}}\n  showBadges={${Boolean(props.showBadges ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'empty-state-canvas',
    name: 'EmptyStateCanvas',
    category: 'layouts',
    family: 'Navigation & Layout',
    engine: 'svg',
    isNew: true,
    summary:
      'Architectural vector empty-state canvas with procedural SVG blueprint grid, interactive scenario switcher (No Results, Offline Sync, Clean Inbox, Access Denied), CTA controls, and 3D parallax tilt.',
    tags: ['empty-state', 'svg', 'blueprint', 'parallax', 'placeholder'],
    supportsReplay: false,
    defaults: {
      scenario: 'no-results',
      tiltIntensity: 6,
      gridDensity: 24,
      showTelemetryTag: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'No Results Blueprint',
        values: {
          scenario: 'no-results',
          tiltIntensity: 6,
          gridDensity: 24,
          showTelemetryTag: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Offline Sync High-Tilt',
        values: {
          scenario: 'offline-sync',
          tiltIntensity: 10,
          gridDensity: 16,
          showTelemetryTag: true,
          accentColor: '#F59E0B',
        },
      },
      {
        label: 'Clean Inbox Static',
        values: {
          scenario: 'clean-inbox',
          tiltIntensity: 0,
          gridDensity: 36,
          showTelemetryTag: false,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'scenario',
        label: 'Scenario',
        type: 'select',
        options: [
          { label: 'No Results', value: 'no-results' },
          { label: 'Offline Sync', value: 'offline-sync' },
          { label: 'Clean Inbox', value: 'clean-inbox' },
          { label: 'Access Denied', value: 'access-denied' },
        ],
      },
      {
        key: 'tiltIntensity',
        label: 'Parallax Tilt',
        type: 'range',
        min: 0,
        max: 12,
        step: 2,
        unit: 'deg',
      },
      {
        key: 'gridDensity',
        label: 'Grid Cell Size',
        type: 'range',
        min: 16,
        max: 40,
        step: 4,
        unit: 'px',
      },
      { key: 'showTelemetryTag', label: 'Show Status Tag', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'scenario',
        type: "'no-results' | 'offline-sync' | 'clean-inbox' | 'access-denied'",
        defaultValue: "'no-results'",
        description: 'Empty-state narrative, telemetry code, and vector motif preset.',
      },
      {
        name: 'tiltIntensity',
        type: 'number',
        defaultValue: '6',
        description: 'Maximum 3D pointer parallax tilt in degrees (0 to 12).',
      },
      {
        name: 'gridDensity',
        type: 'number',
        defaultValue: '24',
        description: 'Cell size of the procedural SVG blueprint pattern in pixels (16 to 40).',
      },
      {
        name: 'showTelemetryTag',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays diagnostic status code badge above the empty-state heading.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary accent color for blueprint highlights and primary CTA button.',
      },
      {
        name: 'onPrimaryAction',
        type: '(scenario: EmptyScenarioId) => void',
        defaultValue: 'undefined',
        description: 'Optional callback fired when the primary CTA button is pressed.',
      },
      {
        name: 'onSecondaryAction',
        type: '(scenario: EmptyScenarioId) => void',
        defaultValue: 'undefined',
        description: 'Optional callback fired when the secondary CTA button is pressed.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: EmptyStateCanvasSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <EmptyStateCanvas
          scenario={(props.scenario as EmptyScenarioId) ?? 'no-results'}
          tiltIntensity={Number(props.tiltIntensity ?? 6)}
          gridDensity={Number(props.gridDensity ?? 24)}
          showTelemetryTag={Boolean(props.showTelemetryTag ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
      </div>
    ),
    generateUsage: (props) =>
      `<EmptyStateCanvas\n  scenario="${String(props.scenario ?? 'no-results')}"\n  tiltIntensity={${Number(props.tiltIntensity ?? 6)}}\n  gridDensity={${Number(props.gridDensity ?? 24)}}\n  showTelemetryTag={${Boolean(props.showTelemetryTag ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
