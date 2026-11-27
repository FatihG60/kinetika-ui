import type { TemplateEntry } from '../types/studio';
import { TEMPLATES_CATALOG_A } from './templatesCatalogA';
import { TEMPLATES_CATALOG_B } from './templatesCatalogB';

export const TEMPLATES_CATALOG: TemplateEntry[] = [
  ...TEMPLATES_CATALOG_A,
  ...TEMPLATES_CATALOG_B,
];
