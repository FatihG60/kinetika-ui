import type { ReactNode } from 'react';

export type CategoryId =
  | 'text'
  | 'backgrounds'
  | 'images'
  | 'interface'
  | 'tactile'
  | 'cursors'
  | 'ai'
  | 'controls'
  | 'blocks'
  | 'dataviz'
  | 'devtools'
  | 'commerce'
  | 'audio'
  | 'spatial'
  | 'collab'
  | 'layouts'
  | 'optics'
  | 'mechanical'
  | 'arcade'
  | 'creative'
  | 'nodes'
  | 'telemetry';

export type ViewportMode = 'stage' | 'landing' | 'card' | 'mobile';

export type EngineKind = 'webgl' | 'canvas' | 'css-3d' | 'svg' | 'physics';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
}

export interface RangeControlDef {
  key: string;
  label: string;
  type: 'range';
  min: number;
  max: number;
  step: number;
  unit?: string;
}

export interface ColorControlDef {
  key: string;
  label: string;
  type: 'color';
}

export interface BooleanControlDef {
  key: string;
  label: string;
  type: 'boolean';
  description?: string;
}

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectControlDef {
  key: string;
  label: string;
  type: 'select';
  options: SelectOption[];
}

export interface TextControlDef {
  key: string;
  label: string;
  type: 'text';
  placeholder?: string;
}

export type ControlDef =
  | RangeControlDef
  | ColorControlDef
  | BooleanControlDef
  | SelectControlDef
  | TextControlDef;

export interface PropDoc {
  name: string;
  type: string;
  defaultValue: string;
  description: string;
}

export interface PresetDef {
  label: string;
  values: Record<string, unknown>;
}

export interface ComponentEntry {
  id: string;
  name: string;
  category: CategoryId;
  family?: string;
  engine?: EngineKind;
  isNew?: boolean;
  summary: string;
  tags: string[];
  supportsReplay?: boolean;
  defaults: Record<string, unknown>;
  controls: ControlDef[];
  presets: PresetDef[];
  propDocs: PropDoc[];
  sourceCode: string;
  renderPreview: (props: Record<string, unknown>, replayKey: number) => ReactNode;
  generateUsage: (props: Record<string, unknown>) => string;
}

export type TemplateCategory =
  | 'ai'
  | 'saas'
  | 'fintech'
  | 'devtools'
  | 'audio'
  | 'telemetry'
  | 'creative';

export interface TemplateEntry {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: TemplateCategory;
  badge: string;
  accentColor: string;
  usedComponents: string[];
  highlights: string[];
  sourceCode: string;
  renderTemplate: () => ReactNode;
}
