import type { ComponentEntry } from '../types/studio';

import { DiffViewer, type DiffViewMode } from '../components/kit/devtools/DiffViewer';
import { JsonTreeInspector } from '../components/kit/devtools/JsonTreeInspector';
import {
  ApiRequestPlayground,
  type HttpMethod,
} from '../components/kit/devtools/ApiRequestPlayground';
import { RegexTesterLab } from '../components/kit/devtools/RegexTesterLab';
import { LogStreamConsole } from '../components/kit/devtools/LogStreamConsole';
import {
  ShortcutCheatSheet,
  type ShortcutCategory,
  type ShortcutOS,
} from '../components/kit/devtools/ShortcutCheatSheet';
import { CronScheduleBuilder } from '../components/kit/devtools/CronScheduleBuilder';
import { EnvVaultEditor } from '../components/kit/devtools/EnvVaultEditor';

import DiffViewerSource from '../components/kit/devtools/DiffViewer.tsx?raw';
import JsonTreeInspectorSource from '../components/kit/devtools/JsonTreeInspector.tsx?raw';
import ApiRequestPlaygroundSource from '../components/kit/devtools/ApiRequestPlayground.tsx?raw';
import RegexTesterLabSource from '../components/kit/devtools/RegexTesterLab.tsx?raw';
import LogStreamConsoleSource from '../components/kit/devtools/LogStreamConsole.tsx?raw';
import ShortcutCheatSheetSource from '../components/kit/devtools/ShortcutCheatSheet.tsx?raw';
import CronScheduleBuilderSource from '../components/kit/devtools/CronScheduleBuilder.tsx?raw';
import EnvVaultEditorSource from '../components/kit/devtools/EnvVaultEditor.tsx?raw';

function escapeAttr(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export const WAVE6_DEVTOOLS_CATALOG: ComponentEntry[] = [
  {
    id: 'diff-viewer',
    name: 'DiffViewer',
    category: 'devtools',
    family: 'Code & Diff',
    engine: 'physics',
    isNew: true,
    summary:
      'Unified and split code diff inspector featuring token-level LCS inline change highlights, collapsible hunks, one-click hunk copy, dual line-number gutters, and +N/-M statistics.',
    tags: ['diff', 'code', 'git', 'hunk', 'inline-diff'],
    supportsReplay: false,
    defaults: {
      viewMode: 'unified',
      showLineNumbers: true,
      highlightInline: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Unified Inline Diff',
        values: {
          viewMode: 'unified',
          showLineNumbers: true,
          highlightInline: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Side-by-Side Split',
        values: {
          viewMode: 'split',
          showLineNumbers: true,
          highlightInline: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Minimal Line Diff',
        values: {
          viewMode: 'unified',
          showLineNumbers: false,
          highlightInline: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'viewMode',
        label: 'View Mode',
        type: 'select',
        options: [
          { label: 'Unified', value: 'unified' },
          { label: 'Split', value: 'split' },
        ],
      },
      { key: 'showLineNumbers', label: 'Line Numbers', type: 'boolean' },
      { key: 'highlightInline', label: 'Inline Token Diff', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'hunks',
        type: 'DiffHunk[]',
        defaultValue: 'DEFAULT_DIFF_HUNKS',
        description: 'Structured list of diff hunks with header metadata and typed lines.',
      },
      {
        name: 'fileName',
        type: 'string',
        defaultValue: "'src/runtime/edgeRouter.ts'",
        description: 'File path shown in the diff viewer header strip.',
      },
      {
        name: 'oldRevision',
        type: 'string',
        defaultValue: "'rev-4820'",
        description: 'Base revision label for the left/old comparison target.',
      },
      {
        name: 'newRevision',
        type: 'string',
        defaultValue: "'rev-4821'",
        description: 'Target revision label for the right/new comparison target.',
      },
      {
        name: 'viewMode',
        type: "'unified' | 'split'",
        defaultValue: "'unified'",
        description: 'Renders lines in a single stacked column or side-by-side split view.',
      },
      {
        name: 'showLineNumbers',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Shows old and new line number gutters in tabular monospace.',
      },
      {
        name: 'highlightInline',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Computes token-level LCS highlights on paired modified lines.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent tint applied to file icon and active toolbar controls.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer diff container.',
      },
    ],
    sourceCode: DiffViewerSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <DiffViewer
          viewMode={(props.viewMode as DiffViewMode) ?? 'unified'}
          showLineNumbers={Boolean(props.showLineNumbers ?? true)}
          highlightInline={Boolean(props.highlightInline ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click any hunk header to collapse / Switch Unified or Split / Copy individual hunks
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<DiffViewer\n  viewMode="${String(props.viewMode ?? 'unified')}"\n  showLineNumbers={${Boolean(props.showLineNumbers ?? true)}}\n  highlightInline={${Boolean(props.highlightInline ?? true)}}\n  accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n/>`,
  },

  {
    id: 'json-tree-inspector',
    name: 'JsonTreeInspector',
    category: 'devtools',
    family: 'Data & Schemas',
    engine: 'physics',
    isNew: true,
    summary:
      'Collapsible JSON AST inspector with real-time key/value search highlighting, semantic type badges, controllable expandDepth, and click-to-copy JSONPath breadcrumb trail.',
    tags: ['json', 'ast', 'tree', 'jsonpath', 'inspector'],
    supportsReplay: false,
    defaults: {
      expandDepth: 2,
      showTypes: true,
      showItemCounts: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Balanced Tree (Depth 2)',
        values: {
          expandDepth: 2,
          showTypes: true,
          showItemCounts: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Full Expansion (Depth 4)',
        values: {
          expandDepth: 4,
          showTypes: true,
          showItemCounts: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Compact Summary (Depth 1)',
        values: {
          expandDepth: 1,
          showTypes: false,
          showItemCounts: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'expandDepth',
        label: 'Expand Depth',
        type: 'range',
        min: 0,
        max: 4,
        step: 1,
      },
      { key: 'showTypes', label: 'Type Badges', type: 'boolean' },
      { key: 'showItemCounts', label: 'Item Counts', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'data',
        type: 'JsonValue',
        defaultValue: 'DEFAULT_INSPECTOR_JSON',
        description: 'Arbitrary JSON object, array, or primitive tree to inspect.',
      },
      {
        name: 'rootName',
        type: 'string',
        defaultValue: "'$'",
        description: 'Root symbol prefixed to every JSONPath breadcrumb.',
      },
      {
        name: 'expandDepth',
        type: 'number',
        defaultValue: '2',
        description: 'Nesting depth expanded automatically on initialization or update.',
      },
      {
        name: 'showTypes',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders semantic type badges (obj, arr, string, number, boolean, null).',
      },
      {
        name: 'showItemCounts',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays key or element counts beside object and array containers.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for inspector header and active accents.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the inspector card.',
      },
    ],
    sourceCode: JsonTreeInspectorSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <JsonTreeInspector
          expandDepth={Number(props.expandDepth ?? 2)}
          showTypes={Boolean(props.showTypes ?? true)}
          showItemCounts={Boolean(props.showItemCounts ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click any row to copy its JSONPath / Filter keys or values in the search box
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<JsonTreeInspector\n  expandDepth={${Number(props.expandDepth ?? 2)}}\n  showTypes={${Boolean(props.showTypes ?? true)}}\n  showItemCounts={${Boolean(props.showItemCounts ?? true)}}\n  accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n/>`,
  },

  {
    id: 'api-request-playground',
    name: 'ApiRequestPlayground',
    category: 'devtools',
    family: 'Network & APIs',
    engine: 'physics',
    isNew: true,
    summary:
      'Offline REST request bar and deterministic simulated response console featuring method selector, JSON body validation, status badge, tabular latency ms, headers inspection, and replayKey trigger.',
    tags: ['api', 'rest', 'http', 'playground', 'response'],
    supportsReplay: true,
    defaults: {
      defaultMethod: 'POST',
      simulatedLatencyMs: 140,
      showHeaders: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Canary POST (140ms)',
        values: {
          defaultMethod: 'POST',
          simulatedLatencyMs: 140,
          showHeaders: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Fast GET Probe (80ms)',
        values: {
          defaultMethod: 'GET',
          simulatedLatencyMs: 80,
          showHeaders: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Slow PATCH (320ms)',
        values: {
          defaultMethod: 'PATCH',
          simulatedLatencyMs: 320,
          showHeaders: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'defaultMethod',
        label: 'HTTP Method',
        type: 'select',
        options: [
          { label: 'GET', value: 'GET' },
          { label: 'POST', value: 'POST' },
          { label: 'PATCH', value: 'PATCH' },
          { label: 'PUT', value: 'PUT' },
          { label: 'DELETE', value: 'DELETE' },
        ],
      },
      {
        key: 'simulatedLatencyMs',
        label: 'Simulated Latency',
        type: 'range',
        min: 40,
        max: 600,
        step: 20,
        unit: 'ms',
      },
      { key: 'showHeaders', label: 'Response Headers Tab', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'defaultMethod',
        type: "'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'",
        defaultValue: "'POST'",
        description: 'Initial HTTP verb selected in the request bar.',
      },
      {
        name: 'defaultPath',
        type: 'string',
        defaultValue: "'/v1/deployments/canary'",
        description: 'Initial relative endpoint path for simulated dispatch.',
      },
      {
        name: 'simulatedLatencyMs',
        type: 'number',
        defaultValue: '140',
        description: 'Base deterministic response latency in milliseconds.',
      },
      {
        name: 'showHeaders',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Exposes the HTTP response headers inspection tab.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color for the Send button and playground icon.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key that re-dispatches the active request.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the playground container.',
      },
    ],
    sourceCode: ApiRequestPlaygroundSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <ApiRequestPlayground
          defaultMethod={(props.defaultMethod as HttpMethod) ?? 'POST'}
          simulatedLatencyMs={Number(props.simulatedLatencyMs ?? 140)}
          showHeaders={Boolean(props.showHeaders ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Edit JSON payload or pick endpoint chips / Click Send or press R to replay
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ApiRequestPlayground\n  defaultMethod="${String(props.defaultMethod ?? 'POST')}"\n  simulatedLatencyMs={${Number(props.simulatedLatencyMs ?? 140)}}\n  showHeaders={${Boolean(props.showHeaders ?? true)}}\n  accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n/>`,
  },

  {
    id: 'regex-tester-lab',
    name: 'RegexTesterLab',
    category: 'devtools',
    family: 'Code & Diff',
    engine: 'physics',
    isNew: true,
    summary:
      'Safe bounded regular expression lab with try/catch compilation, zero-width loop protection, g/i/m flag toggles, inline highlighted test corpus, capture group pills, and preset patterns.',
    tags: ['regex', 'pattern', 'capture-groups', 'matcher', 'testing'],
    supportsReplay: false,
    defaults: {
      defaultFlags: 'gm',
      maxMatches: 50,
      showGroups: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Global Multiline (gm)',
        values: {
          defaultFlags: 'gm',
          maxMatches: 50,
          showGroups: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Case-Insensitive (gim)',
        values: {
          defaultFlags: 'gim',
          maxMatches: 100,
          showGroups: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Compact Cap (20)',
        values: {
          defaultFlags: 'g',
          maxMatches: 20,
          showGroups: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'defaultFlags',
        label: 'Default Flags',
        type: 'select',
        options: [
          { label: 'gm (Global + Multiline)', value: 'gm' },
          { label: 'g (Global)', value: 'g' },
          { label: 'gi (Global + Ignore Case)', value: 'gi' },
          { label: 'gim (All Three)', value: 'gim' },
        ],
      },
      {
        key: 'maxMatches',
        label: 'Match Safety Cap',
        type: 'range',
        min: 10,
        max: 200,
        step: 10,
      },
      { key: 'showGroups', label: 'Capture Group Strip', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'defaultPattern',
        type: 'string',
        defaultValue: "'([a-z]+)-v(\\\\d+\\\\.\\\\d+\\\\.\\\\d+)'",
        description: 'Initial regular expression pattern source.',
      },
      {
        name: 'defaultFlags',
        type: 'string',
        defaultValue: "'gm'",
        description: 'Initial subset of g, i, and m flags.',
      },
      {
        name: 'maxMatches',
        type: 'number',
        defaultValue: '50',
        description: 'Upper bound on collected matches to prevent runaway evaluation.',
      },
      {
        name: 'showGroups',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays extracted capture group pills and span indices.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for inline match spans and active hover states.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the lab card.',
      },
    ],
    sourceCode: RegexTesterLabSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <RegexTesterLab
          defaultFlags={String(props.defaultFlags ?? 'gm')}
          maxMatches={Number(props.maxMatches ?? 50)}
          showGroups={Boolean(props.showGroups ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Hover highlighted matches or capture rows / Toggle g, i, m flags or switch preset patterns
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<RegexTesterLab\n  defaultFlags="${escapeAttr(String(props.defaultFlags ?? 'gm'))}"\n  maxMatches={${Number(props.maxMatches ?? 50)}}\n  showGroups={${Boolean(props.showGroups ?? true)}}\n  accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n/>`,
  },

  {
    id: 'log-stream-console',
    name: 'LogStreamConsole',
    category: 'devtools',
    family: 'Telemetry & Logs',
    engine: 'physics',
    isNew: true,
    summary:
      'Deterministic streaming structured log console featuring INFO/WARN/ERROR/DEBUG count filter pills, live query search, pause/resume controls, burst injection, wrap toggle, and expandable JSON metadata.',
    tags: ['logs', 'console', 'telemetry', 'stream', 'debugging'],
    supportsReplay: true,
    defaults: {
      streamIntervalMs: 1200,
      autoStream: true,
      wrapLines: false,
      showTimestamps: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Live Stream (1.2s)',
        values: {
          streamIntervalMs: 1200,
          autoStream: true,
          wrapLines: false,
          showTimestamps: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High Throughput (600ms)',
        values: {
          streamIntervalMs: 600,
          autoStream: true,
          wrapLines: true,
          showTimestamps: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Static Snapshot',
        values: {
          streamIntervalMs: 2400,
          autoStream: false,
          wrapLines: false,
          showTimestamps: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'streamIntervalMs',
        label: 'Stream Interval',
        type: 'range',
        min: 400,
        max: 3000,
        step: 200,
        unit: 'ms',
      },
      { key: 'autoStream', label: 'Auto Stream', type: 'boolean' },
      { key: 'wrapLines', label: 'Wrap Lines', type: 'boolean' },
      { key: 'showTimestamps', label: 'UTC Timestamps', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'streamIntervalMs',
        type: 'number',
        defaultValue: '1200',
        description: 'Milliseconds between simulated structured log events.',
      },
      {
        name: 'autoStream',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Begins streaming deterministic events automatically while visible.',
      },
      {
        name: 'wrapLines',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Wraps long log messages instead of truncating to a single row.',
      },
      {
        name: 'showTimestamps',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays tabular UTC millisecond timestamps for each event.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent color applied to console header icon.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to clear and restart the deterministic stream.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the log console container.',
      },
    ],
    sourceCode: LogStreamConsoleSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <LogStreamConsole
          streamIntervalMs={Number(props.streamIntervalMs ?? 1200)}
          autoStream={Boolean(props.autoStream ?? true)}
          wrapLines={Boolean(props.wrapLines ?? false)}
          showTimestamps={Boolean(props.showTimestamps ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click any log row to inspect JSON metadata / Toggle level pills or click Burst +5
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<LogStreamConsole\n  streamIntervalMs={${Number(props.streamIntervalMs ?? 1200)}}\n  autoStream={${Boolean(props.autoStream ?? true)}}\n  wrapLines={${Boolean(props.wrapLines ?? false)}}\n  showTimestamps={${Boolean(props.showTimestamps ?? true)}}\n  accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n/>`,
  },

  {
    id: 'shortcut-cheat-sheet',
    name: 'ShortcutCheatSheet',
    category: 'devtools',
    family: 'Input & Keys',
    engine: 'css-3d',
    isNew: true,
    summary:
      'Tactile 3D sculpted keycap shortcut matrix supporting macOS/Windows legend translation, category filter pills, click pulse feedback, and live physical keyboard keydown highlighting.',
    tags: ['shortcuts', 'keycaps', 'keyboard', '3d', 'cheatsheet'],
    supportsReplay: false,
    defaults: {
      defaultOs: 'macos',
      defaultCategory: 'all',
      listenKeyboard: true,
      compact: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'macOS Full Matrix',
        values: {
          defaultOs: 'macos',
          defaultCategory: 'all',
          listenKeyboard: true,
          compact: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Windows Compact',
        values: {
          defaultOs: 'windows',
          defaultCategory: 'all',
          listenKeyboard: true,
          compact: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Debug Focus',
        values: {
          defaultOs: 'macos',
          defaultCategory: 'debug',
          listenKeyboard: true,
          compact: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'defaultOs',
        label: 'OS Keymap',
        type: 'select',
        options: [
          { label: 'macOS (Cmd / Opt)', value: 'macos' },
          { label: 'Windows (Ctrl / Alt)', value: 'windows' },
        ],
      },
      {
        key: 'defaultCategory',
        label: 'Category Filter',
        type: 'select',
        options: [
          { label: 'All Shortcuts', value: 'all' },
          { label: 'Navigation', value: 'navigation' },
          { label: 'Editing', value: 'editing' },
          { label: 'Debug', value: 'debug' },
          { label: 'Terminal', value: 'terminal' },
        ],
      },
      { key: 'listenKeyboard', label: 'Live Window Keydown', type: 'boolean' },
      { key: 'compact', label: 'Compact Density', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'defaultOs',
        type: "'macos' | 'windows'",
        defaultValue: "'macos'",
        description: 'Selects macOS or Windows modifier legends across keycaps.',
      },
      {
        name: 'defaultCategory',
        type: "'all' | 'navigation' | 'editing' | 'debug' | 'terminal'",
        defaultValue: "'all'",
        description: 'Initial category tab selected in the matrix header.',
      },
      {
        name: 'listenKeyboard',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Listens to window keydown/keyup events to depress matching 3D keycaps live.',
      },
      {
        name: 'compact',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Hides secondary descriptions for denser card grid spacing.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight glow applied when keycaps are depressed or matched.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the shortcut sheet container.',
      },
    ],
    sourceCode: ShortcutCheatSheetSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <ShortcutCheatSheet
          defaultOs={(props.defaultOs as ShortcutOS) ?? 'macos'}
          defaultCategory={(props.defaultCategory as ShortcutCategory | 'all') ?? 'all'}
          listenKeyboard={Boolean(props.listenKeyboard ?? true)}
          compact={Boolean(props.compact ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Press physical keys (D, P, B, F5, F10) or click any card to depress tactile 3D keycaps
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ShortcutCheatSheet\n  defaultOs="${String(props.defaultOs ?? 'macos')}"\n  defaultCategory="${String(props.defaultCategory ?? 'all')}"\n  listenKeyboard={${Boolean(props.listenKeyboard ?? true)}}\n  compact={${Boolean(props.compact ?? false)}}\n  accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n/>`,
  },

  {
    id: 'cron-schedule-builder',
    name: 'CronScheduleBuilder',
    category: 'devtools',
    family: 'Scheduling & Config',
    engine: 'physics',
    isNew: true,
    summary:
      'Visual 5-field cron expression builder featuring preset schedule chips, interactive field-level quick selectors, natural-language summary, and next-N computed timestamps in tabular monospace.',
    tags: ['cron', 'schedule', 'timestamps', 'parser', 'utc'],
    supportsReplay: false,
    defaults: {
      defaultExpression: '*/15 * * * *',
      useUtc: true,
      showNextCount: 5,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Quarter-Hour (*/15)',
        values: {
          defaultExpression: '*/15 * * * *',
          useUtc: true,
          showNextCount: 5,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Workday Standup (8 Runs)',
        values: {
          defaultExpression: '0 9 * * 1-5',
          useUtc: true,
          showNextCount: 8,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Nightly Backup (Local)',
        values: {
          defaultExpression: '30 2 * * *',
          useUtc: false,
          showNextCount: 3,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'defaultExpression',
        label: 'Base Expression',
        type: 'select',
        options: [
          { label: 'Every 15m (*/15 * * * *)', value: '*/15 * * * *' },
          { label: 'Hourly (0 * * * *)', value: '0 * * * *' },
          { label: 'Daily 02:30 (30 2 * * *)', value: '30 2 * * *' },
          { label: 'Weekdays 09:00 (0 9 * * 1-5)', value: '0 9 * * 1-5' },
        ],
      },
      {
        key: 'showNextCount',
        label: 'Upcoming Timestamps',
        type: 'range',
        min: 3,
        max: 8,
        step: 1,
      },
      { key: 'useUtc', label: 'UTC Timezone', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'defaultExpression',
        type: 'string',
        defaultValue: "'*/15 * * * *'",
        description: 'Initial 5-field cron schedule expression.',
      },
      {
        name: 'useUtc',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Evaluates upcoming run timestamps in UTC instead of local browser time.',
      },
      {
        name: 'showNextCount',
        type: 'number',
        defaultValue: '5',
        description: 'Number of upcoming matching run timestamps to compute and list.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent color applied to selected field cards and numbered run badges.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the schedule builder container.',
      },
    ],
    sourceCode: CronScheduleBuilderSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <CronScheduleBuilder
          defaultExpression={String(props.defaultExpression ?? '*/15 * * * *')}
          useUtc={Boolean(props.useUtc ?? true)}
          showNextCount={Number(props.showNextCount ?? 5)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click MIN/HOUR/DOM/MON/DOW tiles to customize fields or pick a preset chip above
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<CronScheduleBuilder\n  defaultExpression="${escapeAttr(String(props.defaultExpression ?? '*/15 * * * *'))}"\n  useUtc={${Boolean(props.useUtc ?? true)}}\n  showNextCount={${Number(props.showNextCount ?? 5)}}\n  accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n/>`,
  },

  {
    id: 'env-vault-editor',
    name: 'EnvVaultEditor',
    category: 'devtools',
    family: 'Scheduling & Config',
    engine: 'physics',
    isNew: true,
    summary:
      'Interactive .env secrets editor featuring Form vs Raw bidirectional view switching, global and per-row secret masking toggles, inline key/empty/duplicate validation badges, row management, and masked export copy.',
    tags: ['env', 'secrets', 'config', 'validation', 'vault'],
    supportsReplay: false,
    defaults: {
      defaultView: 'form',
      defaultMasked: true,
      allowAddRemove: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Masked Vault Form',
        values: {
          defaultView: 'form',
          defaultMasked: true,
          allowAddRemove: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Raw Plaintext Edit',
        values: {
          defaultView: 'raw',
          defaultMasked: false,
          allowAddRemove: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Locked Read-Only Rows',
        values: {
          defaultView: 'form',
          defaultMasked: true,
          allowAddRemove: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'defaultView',
        label: 'Editor Mode',
        type: 'select',
        options: [
          { label: 'Structured Form', value: 'form' },
          { label: 'Raw .env Text', value: 'raw' },
        ],
      },
      { key: 'defaultMasked', label: 'Mask Secrets', type: 'boolean' },
      { key: 'allowAddRemove', label: 'Allow Add / Delete', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'initialVars',
        type: 'EnvVariable[]',
        defaultValue: 'DEFAULT_ENV_VARS',
        description: 'Initial array of key, value, and secret classification records.',
      },
      {
        name: 'defaultMasked',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Hides secret-classified values behind masked inputs until revealed.',
      },
      {
        name: 'defaultView',
        type: "'form' | 'raw'",
        defaultValue: "'form'",
        description: 'Initial editing surface between structured Form rows and Raw .env text.',
      },
      {
        name: 'allowAddRemove',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Enables adding new variable rows and deleting existing ones.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent color applied to the vault shield icon.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the vault editor container.',
      },
    ],
    sourceCode: EnvVaultEditorSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <EnvVaultEditor
          defaultView={(props.defaultView as 'form' | 'raw') ?? 'form'}
          defaultMasked={Boolean(props.defaultMasked ?? true)}
          allowAddRemove={Boolean(props.allowAddRemove ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Toggle Form vs Raw / Click eye icons to inspect secrets / Click Copy Masked .env
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<EnvVaultEditor\n  defaultView="${String(props.defaultView ?? 'form')}"\n  defaultMasked={${Boolean(props.defaultMasked ?? true)}}\n  allowAddRemove={${Boolean(props.allowAddRemove ?? true)}}\n  accentColor="${escapeAttr(String(props.accentColor ?? '#3B82F6'))}"\n/>`,
  },
];
