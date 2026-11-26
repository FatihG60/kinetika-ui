import React, { useState } from 'react';
import type { ComponentEntry } from '../types/studio';

import {
  MagneticButton,
  type MagneticButtonVariant,
} from '../components/kit/controls/MagneticButton';
import {
  SpringTabs,
  type SpringTabsIndicatorStyle,
} from '../components/kit/controls/SpringTabs';
import { SegmentedSlider } from '../components/kit/controls/SegmentedSlider';
import { OtpCodeInput } from '../components/kit/controls/OtpCodeInput';
import { CommandPalette } from '../components/kit/controls/CommandPalette';
import { TagTokenInput } from '../components/kit/controls/TagTokenInput';
import { RadialMenu } from '../components/kit/controls/RadialMenu';
import { DateRangeStrip } from '../components/kit/controls/DateRangeStrip';

import MagneticButtonSource from '../components/kit/controls/MagneticButton.tsx?raw';
import SpringTabsSource from '../components/kit/controls/SpringTabs.tsx?raw';
import SegmentedSliderSource from '../components/kit/controls/SegmentedSlider.tsx?raw';
import OtpCodeInputSource from '../components/kit/controls/OtpCodeInput.tsx?raw';
import CommandPaletteSource from '../components/kit/controls/CommandPalette.tsx?raw';
import TagTokenInputSource from '../components/kit/controls/TagTokenInput.tsx?raw';
import RadialMenuSource from '../components/kit/controls/RadialMenu.tsx?raw';
import DateRangeStripSource from '../components/kit/controls/DateRangeStrip.tsx?raw';

function escapeAttr(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

const MagneticButtonPreview: React.FC<{ props: Record<string, unknown> }> = ({ props }) => {
  const [clicks, setClicks] = useState<number>(0);

  return (
    <div className="flex w-full flex-col items-center justify-center py-6">
      <div className="flex flex-col items-center justify-center gap-5 rounded-xl border border-[#1E2230] bg-[#0F1117]/80 px-10 py-10">
        <MagneticButton
          label={String(props.label ?? 'Deploy Release')}
          variant={(props.variant as MagneticButtonVariant) ?? 'primary'}
          pullStrength={Number(props.pullStrength ?? 0.4)}
          spotlightOpacity={Number(props.spotlightOpacity ?? 0.3)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          onClick={() => setClicks((c) => c + 1)}
        />
        <span className="rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] tabular-nums text-[#9499A6]">
          DISPATCHED: {clicks}
        </span>
      </div>
      <p className="mt-3 font-mono text-[10.5px] text-[#636875]">
        Orbit pointer near button for damped spring pull · Click for radial ripple
      </p>
    </div>
  );
};

export const WAVE5_CONTROLS_CATALOG: ComponentEntry[] = [
  {
    id: 'magnetic-button',
    name: 'MagneticButton',
    category: 'controls',
    family: 'Buttons & Actions',
    engine: 'physics',
    isNew: true,
    summary:
      'Pointer-attracted tactile action button with damped Hooke spring pull, counter-parallax inner label plane, radial specular spotlight, and concentric click ripple waves.',
    tags: ['button', 'magnetic', 'spring', 'spotlight', 'ripple'],
    supportsReplay: false,
    defaults: {
      label: 'Deploy Release',
      variant: 'primary',
      pullStrength: 0.4,
      spotlightOpacity: 0.3,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Primary Thrust',
        values: {
          label: 'Deploy Release',
          variant: 'primary',
          pullStrength: 0.4,
          spotlightOpacity: 0.3,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Anodized Surface',
        values: {
          label: 'Inspect Kernel',
          variant: 'surface',
          pullStrength: 0.6,
          spotlightOpacity: 0.45,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Crisp Outline',
        values: {
          label: 'Sync Cluster',
          variant: 'outline',
          pullStrength: 0.2,
          spotlightOpacity: 0.2,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'label',
        label: 'Button Label',
        type: 'text',
        placeholder: 'Deploy Release',
      },
      {
        key: 'variant',
        label: 'Surface Variant',
        type: 'select',
        options: [
          { label: 'Primary', value: 'primary' },
          { label: 'Surface', value: 'surface' },
          { label: 'Outline', value: 'outline' },
        ],
      },
      {
        key: 'pullStrength',
        label: 'Pull Strength',
        type: 'range',
        min: 0,
        max: 0.8,
        step: 0.1,
      },
      {
        key: 'spotlightOpacity',
        label: 'Spotlight Opacity',
        type: 'range',
        min: 0,
        max: 0.6,
        step: 0.05,
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'label',
        type: 'string',
        defaultValue: "'Deploy Release'",
        description: 'Visible action text inside the counter-parallax inner container.',
      },
      {
        name: 'variant',
        type: "'primary' | 'surface' | 'outline'",
        defaultValue: "'primary'",
        description: 'Selects solid accent fill, elevated dark surface, or hairline outline shell.',
      },
      {
        name: 'pullStrength',
        type: 'number',
        defaultValue: '0.4',
        description: 'Controls magnetic pointer attraction range and displacement scaling.',
      },
      {
        name: 'spotlightOpacity',
        type: 'number',
        defaultValue: '0.3',
        description: 'Peak opacity for the pointer-tracking radial specular highlight.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent tint applied to primary fill, hover border, spotlight, and ripple.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer magnetic tracking zone.',
      },
    ],
    sourceCode: MagneticButtonSource,
    renderPreview: (props) => <MagneticButtonPreview props={props} />,
    generateUsage: (props) =>
      `<MagneticButton\n  label="${escapeAttr(String(props.label ?? 'Deploy Release'))}"\n  variant="${String(props.variant ?? 'primary')}"\n  pullStrength={${Number(props.pullStrength ?? 0.4)}}\n  spotlightOpacity={${Number(props.spotlightOpacity ?? 0.3)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'spring-tabs',
    name: 'SpringTabs',
    category: 'controls',
    family: 'Navigation Controls',
    engine: 'physics',
    isNew: true,
    summary:
      'Shared-layout tab bar driven by a damped Hooke spring indicator supporting sliding pill and underline modes, ArrowLeft/Right keyboard navigation, and smooth panel crossfades.',
    tags: ['tabs', 'navigation', 'spring', 'indicator', 'keyboard'],
    supportsReplay: false,
    defaults: {
      indicatorStyle: 'pill',
      stiffness: 260,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Snappy Pill',
        values: {
          indicatorStyle: 'pill',
          stiffness: 260,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Underline Rail',
        values: {
          indicatorStyle: 'underline',
          stiffness: 320,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Plush Glide',
        values: {
          indicatorStyle: 'pill',
          stiffness: 160,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'indicatorStyle',
        label: 'Indicator Style',
        type: 'select',
        options: [
          { label: 'Sliding Pill', value: 'pill' },
          { label: 'Bottom Underline', value: 'underline' },
        ],
      },
      {
        key: 'stiffness',
        label: 'Spring Stiffness',
        type: 'range',
        min: 120,
        max: 480,
        step: 20,
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'indicatorStyle',
        type: "'pill' | 'underline'",
        defaultValue: "'pill'",
        description: 'Renders either an elevated pill backdrop or a glowing hairline underline.',
      },
      {
        name: 'stiffness',
        type: 'number',
        defaultValue: '260',
        description: 'Spring stiffness coefficient governing indicator glide velocity.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active tab icons, badge, and sliding indicator.',
      },
      {
        name: 'tabs',
        type: 'SpringTabItem[]',
        defaultValue: 'DEFAULT_SPRING_TABS',
        description: 'Custom array of tab definitions and associated panel telemetry.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer tab container.',
      },
    ],
    sourceCode: SpringTabsSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-3">
        <SpringTabs
          indicatorStyle={(props.indicatorStyle as SpringTabsIndicatorStyle) ?? 'pill'}
          stiffness={Number(props.stiffness ?? 260)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-3 font-mono text-[10.5px] text-[#636875]">
          Click tabs or use Left/Right/Home/End keys to glide shared indicator
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<SpringTabs\n  indicatorStyle="${String(props.indicatorStyle ?? 'pill')}"\n  stiffness={${Number(props.stiffness ?? 260)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'segmented-slider',
    name: 'SegmentedSlider',
    category: 'controls',
    family: 'Inputs & Pickers',
    engine: 'physics',
    isNew: true,
    summary:
      'Tactile precision range slider featuring magnetic tick detents, velocity-tilting floating spring value badges in tabular-nums, optional dual-thumb range mode, and keyboard arrows.',
    tags: ['slider', 'range', 'detent', 'physics', 'dual-thumb'],
    supportsReplay: false,
    defaults: {
      min: 0,
      max: 100,
      step: 10,
      dualRange: false,
      showTicks: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Detent Gain',
        values: {
          min: 0,
          max: 100,
          step: 10,
          dualRange: false,
          showTicks: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Dual Bandwidth',
        values: {
          min: 20,
          max: 180,
          step: 20,
          dualRange: true,
          showTicks: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Fine Throttle',
        values: {
          min: 0,
          max: 120,
          step: 5,
          dualRange: false,
          showTicks: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'min',
        label: 'Min Bound',
        type: 'range',
        min: 0,
        max: 40,
        step: 10,
      },
      {
        key: 'max',
        label: 'Max Bound',
        type: 'range',
        min: 60,
        max: 200,
        step: 20,
      },
      {
        key: 'step',
        label: 'Detent Step',
        type: 'range',
        min: 5,
        max: 25,
        step: 5,
      },
      { key: 'dualRange', label: 'Dual-Thumb Range', type: 'boolean' },
      { key: 'showTicks', label: 'Show Tick Detents', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'min',
        type: 'number',
        defaultValue: '0',
        description: 'Minimum selectable value on the segmented slider rail.',
      },
      {
        name: 'max',
        type: 'number',
        defaultValue: '100',
        description: 'Maximum selectable value on the segmented slider rail.',
      },
      {
        name: 'step',
        type: 'number',
        defaultValue: '10',
        description: 'Increment step governing tick detent positions and snapped values.',
      },
      {
        name: 'dualRange',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Enables low and high range thumbs with collision-safe clamping.',
      },
      {
        name: 'showTicks',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays magnetic detent notches along the slider track.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for active range span, thumb rings, and ticks.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer slider card.',
      },
    ],
    sourceCode: SegmentedSliderSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-4">
        <SegmentedSlider
          min={Number(props.min ?? 0)}
          max={Number(props.max ?? 100)}
          step={Number(props.step ?? 10)}
          dualRange={Boolean(props.dualRange ?? false)}
          showTicks={Boolean(props.showTicks ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-3 font-mono text-[10.5px] text-[#636875]">
          Drag thumb across magnetic detents or focus thumb and use Arrow keys
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<SegmentedSlider\n  min={${Number(props.min ?? 0)}}\n  max={${Number(props.max ?? 100)}}\n  step={${Number(props.step ?? 10)}}\n  dualRange={${Boolean(props.dualRange ?? false)}}\n  showTicks={${Boolean(props.showTicks ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'otp-code-input',
    name: 'OtpCodeInput',
    category: 'controls',
    family: 'Inputs & Pickers',
    engine: 'physics',
    isNew: true,
    summary:
      'Precision multi-slot verification and license key input with a spring-gliding focus ring, clipboard paste distribution, auto-advance, Demo Fill, and damped invalid shake.',
    tags: ['otp', 'verification', 'input', 'spring-ring', 'shake'],
    supportsReplay: false,
    defaults: {
      length: 6,
      maskInput: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: '6-Digit Token',
        values: {
          length: 6,
          maskInput: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: '4-Digit Masked PIN',
        values: {
          length: 4,
          maskInput: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: '8-Char License',
        values: {
          length: 8,
          maskInput: false,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'length',
        label: 'Slot Length',
        type: 'range',
        min: 4,
        max: 8,
        step: 2,
        unit: 'ch',
      },
      { key: 'maskInput', label: 'Mask Input Dots', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'length',
        type: 'number',
        defaultValue: '6',
        description: 'Number of character slots rendered (4 to 8).',
      },
      {
        name: 'maskInput',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Masks typed characters behind crisp centered vector dots.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color for the spring-animated focus ring and Demo Fill button.',
      },
      {
        name: 'demoCode',
        type: 'string',
        defaultValue: "'48291037'",
        description: 'Reference code used for Demo Fill and instant attestation checks.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: OtpCodeInputSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-4">
        <OtpCodeInput
          length={Number(props.length ?? 6)}
          maskInput={Boolean(props.maskInput ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-3 font-mono text-[10.5px] text-[#636875]">
          Type, paste full token, or click Demo Fill / Test Error for feedback
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<OtpCodeInput\n  length={${Number(props.length ?? 6)}}\n  maskInput={${Boolean(props.maskInput ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'command-palette',
    name: 'CommandPalette',
    category: 'controls',
    family: 'Navigation Controls',
    engine: 'physics',
    isNew: true,
    summary:
      'Embedded Raycast-grade fuzzy command palette with scored character highlighting, grouped categories, spring-gliding active row backdrop, shortcut keycaps, and recent run banner.',
    tags: ['command', 'palette', 'fuzzy', 'search', 'keyboard'],
    supportsReplay: false,
    defaults: {
      placeholder: 'Search commands, workflows, or telemetry...',
      showShortcuts: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Studio Launcher',
        values: {
          placeholder: 'Search commands, workflows, or telemetry...',
          showShortcuts: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Minimal Action Bar',
        values: {
          placeholder: 'Filter runtime actions...',
          showShortcuts: false,
          accentColor: '#ECEEF2',
        },
      },
      {
        label: 'Ops Dispatch',
        values: {
          placeholder: 'Run cluster command...',
          showShortcuts: true,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'placeholder',
        label: 'Input Placeholder',
        type: 'text',
        placeholder: 'Search commands...',
      },
      { key: 'showShortcuts', label: 'Show Shortcut Keycaps', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'placeholder',
        type: 'string',
        defaultValue: "'Search commands, workflows, or telemetry...'",
        description: 'Placeholder text rendered in the palette filter input.',
      },
      {
        name: 'showShortcuts',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Toggles visibility of keyboard shortcut keycap hints on command rows.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for fuzzy-matched glyphs, active icon, and border.',
      },
      {
        name: 'commands',
        type: 'CommandPaletteItem[]',
        defaultValue: 'DEFAULT_COMMANDS',
        description: 'Custom command list grouped by Workspace, Deployment, Telemetry, System.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer palette panel.',
      },
    ],
    sourceCode: CommandPaletteSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <CommandPalette
          placeholder={String(props.placeholder ?? 'Search commands, workflows, or telemetry...')}
          showShortcuts={Boolean(props.showShortcuts ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-3 font-mono text-[10.5px] text-[#636875]">
          Type to fuzzy filter · Use Up/Down + Enter or click any action to dispatch
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<CommandPalette\n  placeholder="${escapeAttr(String(props.placeholder ?? 'Search commands, workflows, or telemetry...'))}"\n  showShortcuts={${Boolean(props.showShortcuts ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'tag-token-input',
    name: 'TagTokenInput',
    category: 'controls',
    family: 'Inputs & Pickers',
    engine: 'physics',
    isNew: true,
    summary:
      'Smart chip token input with live autocomplete suggestions, Backspace-to-delete, duplicate shake guard, configurable tag cap, and one-click preset token buttons.',
    tags: ['tags', 'tokens', 'chips', 'autocomplete', 'validation'],
    supportsReplay: false,
    defaults: {
      maxTags: 6,
      allowDuplicates: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Strict Unique Cap',
        values: {
          maxTags: 6,
          allowDuplicates: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Compact 3-Slot',
        values: {
          maxTags: 3,
          allowDuplicates: false,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Open Multi-Tag',
        values: {
          maxTags: 10,
          allowDuplicates: true,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'maxTags',
        label: 'Max Tag Cap',
        type: 'range',
        min: 3,
        max: 12,
        step: 1,
        unit: 'tags',
      },
      { key: 'allowDuplicates', label: 'Allow Duplicates', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'maxTags',
        type: 'number',
        defaultValue: '6',
        description: 'Maximum number of tag chips allowed before triggering the capacity guard.',
      },
      {
        name: 'allowDuplicates',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Permits repeated tag labels when true; triggers shake guard when false.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent color for chip borders, icons, and suggestion highlights.',
      },
      {
        name: 'suggestions',
        type: 'string[]',
        defaultValue: 'DEFAULT_TAG_SUGGESTIONS',
        description: 'Autocomplete candidate pool displayed while typing.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer token panel.',
      },
    ],
    sourceCode: TagTokenInputSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-4">
        <TagTokenInput
          maxTags={Number(props.maxTags ?? 6)}
          allowDuplicates={Boolean(props.allowDuplicates ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-3 font-mono text-[10.5px] text-[#636875]">
          Type or click presets to add · Press Backspace on empty input to delete last chip
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<TagTokenInput\n  maxTags={${Number(props.maxTags ?? 6)}}\n  allowDuplicates={${Boolean(props.allowDuplicates ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'radial-menu',
    name: 'RadialMenu',
    category: 'controls',
    family: 'Buttons & Actions',
    engine: 'svg',
    isNew: true,
    summary:
      'Click-or-hold triggered precision SVG radial tool wheel fanning 6 Lucide action wedges outward with atan2 pointer sector highlighting, spring pop-out, and command confirmation.',
    tags: ['radial', 'wheel', 'svg', 'atan2', 'menu'],
    supportsReplay: false,
    defaults: {
      radius: 108,
      openByDefault: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Standard Wheel',
        values: {
          radius: 108,
          openByDefault: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Compact Trigger',
        values: {
          radius: 84,
          openByDefault: false,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Wide Studio Dial',
        values: {
          radius: 132,
          openByDefault: true,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'radius',
        label: 'Wheel Radius',
        type: 'range',
        min: 76,
        max: 140,
        step: 8,
        unit: 'px',
      },
      { key: 'openByDefault', label: 'Open By Default', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'radius',
        type: 'number',
        defaultValue: '108',
        description: 'Outer wheel radius in SVG coordinate units (76 to 140).',
      },
      {
        name: 'openByDefault',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Starts with all 6 tool wedges fanned open around the central trigger hub.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for hovered sector rim, active fill, and hub glow.',
      },
      {
        name: 'items',
        type: 'RadialMenuItem[]',
        defaultValue: 'DEFAULT_RADIAL_ITEMS',
        description: '6-item action configuration mapped to the circular wedges.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer radial container.',
      },
    ],
    sourceCode: RadialMenuSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-3">
        <RadialMenu
          radius={Number(props.radius ?? 108)}
          openByDefault={Boolean(props.openByDefault ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-3 font-mono text-[10.5px] text-[#636875]">
          Sweep pointer around wheel to highlight atan2 sector · Click or hold-release to select
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<RadialMenu\n  radius={${Number(props.radius ?? 108)}}\n  openByDefault={${Boolean(props.openByDefault ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'date-range-strip',
    name: 'DateRangeStrip',
    category: 'controls',
    family: 'Inputs & Pickers',
    engine: 'physics',
    isNew: true,
    summary:
      'Tactile horizontal calendar date-range picker with a spring-gliding continuous span bar, quick 7D/14D/30D presets, click start-to-end range selection, and tabular-nums day counter.',
    tags: ['date', 'calendar', 'range', 'picker', 'spring'],
    supportsReplay: false,
    defaults: {
      presetDays: 7,
      showPresets: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: '7-Day Sprint',
        values: {
          presetDays: 7,
          showPresets: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: '14-Day Window',
        values: {
          presetDays: 14,
          showPresets: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Full 30-Day Span',
        values: {
          presetDays: 30,
          showPresets: false,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'presetDays',
        label: 'Preset Window',
        type: 'range',
        min: 2,
        max: 30,
        step: 1,
        unit: 'd',
      },
      { key: 'showPresets', label: 'Show Quick Presets', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'presetDays',
        type: 'number',
        defaultValue: '7',
        description: 'Number of trailing days highlighted by the default/preset selection.',
      },
      {
        name: 'showPresets',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Shows the 7D, 14D, and 30D quick range selector pill group.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color applied to endpoint day tiles, continuous span bar, and day counter.',
      },
      {
        name: 'totalDays',
        type: 'number',
        defaultValue: '30',
        description: 'Total consecutive days rendered along the scrollable horizontal rail.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer picker panel.',
      },
    ],
    sourceCode: DateRangeStripSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-4">
        <DateRangeStrip
          presetDays={Number(props.presetDays ?? 7)}
          showPresets={Boolean(props.showPresets ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-3 font-mono text-[10.5px] text-[#636875]">
          Click start &amp; end day on rail or trigger 7D / 14D / 30D quick presets
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<DateRangeStrip\n  presetDays={${Number(props.presetDays ?? 7)}}\n  showPresets={${Boolean(props.showPresets ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
