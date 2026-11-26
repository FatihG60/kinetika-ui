import type React from 'react';
import {
  Aperture,
  AudioLines,
  BarChart3,
  Box,
  Code2,
  Compass,
  Cpu,
  CreditCard,
  Gamepad2,
  Gauge,
  GitBranch,
  Image,
  Layers,
  LayoutTemplate,
  MousePointer2,
  Palette,
  Radar,
  SlidersHorizontal,
  Sparkles,
  Type,
  Users,
  Waves,
} from 'lucide-react';
import type { CategoryId, EngineKind } from '../../types/studio';

export const CATEGORY_ICONS: Record<
  CategoryId,
  React.FC<{ className?: string; strokeWidth?: number }>
> = {
  text: Type,
  backgrounds: Waves,
  images: Image,
  interface: Layers,
  tactile: Box,
  cursors: MousePointer2,
  ai: Cpu,
  controls: SlidersHorizontal,
  blocks: LayoutTemplate,
  dataviz: BarChart3,
  devtools: Code2,
  commerce: CreditCard,
  audio: AudioLines,
  spatial: Compass,
  collab: Users,
  layouts: Sparkles,
  optics: Aperture,
  mechanical: Gauge,
  arcade: Gamepad2,
  creative: Palette,
  nodes: GitBranch,
  telemetry: Radar,
};

export interface CategoryGroup {
  id: string;
  label: string;
  categoryIds: CategoryId[];
}

export const CATEGORY_GROUPS: CategoryGroup[] = [
  {
    id: 'core-visual',
    label: 'Core & Visual',
    categoryIds: ['text', 'backgrounds', 'images', 'interface', 'tactile', 'cursors'],
  },
  {
    id: 'app-systems',
    label: 'App & Systems',
    categoryIds: ['ai', 'controls', 'blocks', 'dataviz', 'devtools', 'commerce', 'collab', 'layouts'],
  },
  {
    id: 'interactive-labs',
    label: 'Interactive Labs',
    categoryIds: ['audio', 'spatial', 'optics', 'mechanical', 'arcade', 'creative', 'nodes', 'telemetry'],
  },
];

export interface EngineMeta {
  label: string;
  shortLabel: string;
  dotColor: string;
}

export const ENGINE_META: Record<EngineKind, EngineMeta> = {
  webgl: { label: 'WebGL', shortLabel: 'WEBGL', dotColor: '#60A5FA' },
  canvas: { label: 'Canvas', shortLabel: 'CANVAS', dotColor: '#38BDF8' },
  physics: { label: 'Physics', shortLabel: 'PHYSICS', dotColor: '#A78BFA' },
  'css-3d': { label: 'CSS 3D', shortLabel: 'CSS 3D', dotColor: '#34D399' },
  svg: { label: 'SVG', shortLabel: 'SVG', dotColor: '#94A3B8' },
};
