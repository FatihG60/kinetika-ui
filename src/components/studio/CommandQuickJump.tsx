import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CornerDownLeft,
  LayoutGrid,
  LayoutTemplate,
  Maximize2,
  Minimize2,
  Search,
  Shuffle,
  Star,
  X,
} from 'lucide-react';
import type { CategoryMeta, ComponentEntry, TemplateEntry } from '../../types/studio';
import { CATEGORY_ICONS, ENGINE_META } from './categoryMeta';

export interface CommandQuickJumpProps {
  isOpen: boolean;
  onClose: () => void;
  components: ComponentEntry[];
  templates: TemplateEntry[];
  categories: CategoryMeta[];
  favoriteIds: Set<string>;
  onToggleFavorite: (id: string) => void;
  onSelectComponent: (id: string) => void;
  onSelectTemplate: (id: string) => void;
  onOpenGallery: () => void;
  onOpenTemplates: () => void;
  onSelectRandom: () => void;
  isZenMode: boolean;
  onToggleZen: () => void;
}

interface PaletteItem {
  kind: 'action' | 'template' | 'component';
  id: string;
  label: string;
  subtitle: string;
  entry?: ComponentEntry;
  template?: TemplateEntry;
  score: number;
}

function scoreMatch(query: string, entry: ComponentEntry, catLabel: string): number {
  if (!query) return 1;
  const name = entry.name.toLowerCase();
  const id = entry.id.toLowerCase();
  const cat = catLabel.toLowerCase();
  const family = (entry.family ?? '').toLowerCase();
  const engine = (entry.engine ?? '').toLowerCase();

  if (name === query) return 120;
  if (name.startsWith(query)) return 100;
  if (id.startsWith(query)) return 90;
  if (name.includes(query)) return 75;
  if (family.includes(query) || cat.includes(query)) return 55;
  if (engine.includes(query)) return 45;
  if (entry.tags.some((t) => t.toLowerCase().includes(query))) return 40;
  if (entry.summary.toLowerCase().includes(query)) return 25;

  let qi = 0;
  for (let i = 0; i < name.length && qi < query.length; i += 1) {
    if (name[i] === query[qi]) qi += 1;
  }
  return qi === query.length ? 15 : 0;
}

function scoreTemplateMatch(query: string, tpl: TemplateEntry): number {
  if (!query) return 60;
  const name = tpl.name.toLowerCase();
  const id = tpl.id.toLowerCase();
  const badge = tpl.badge.toLowerCase();
  if (name === query) return 125;
  if (name.startsWith(query) || id.startsWith(query)) return 105;
  if (name.includes(query) || badge.includes(query) || tpl.tagline.toLowerCase().includes(query)) return 80;
  if (tpl.usedComponents.some((u) => u.toLowerCase().includes(query))) return 55;
  if ('template'.includes(query)) return 45;
  return 0;
}

export const CommandQuickJump: React.FC<CommandQuickJumpProps> = ({
  isOpen,
  onClose,
  components,
  templates,
  categories,
  favoriteIds,
  onToggleFavorite,
  onSelectComponent,
  onSelectTemplate,
  onOpenGallery,
  onOpenTemplates,
  onSelectRandom,
  isZenMode,
  onToggleZen,
}) => {
  const [query, setQuery] = useState<string>('');
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  const catLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of categories) map[c.id] = c.label;
    return map;
  }, [categories]);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveIndex(0);
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 10);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const results: PaletteItem[] = [];

    const actions: PaletteItem[] = [
      {
        kind: 'action',
        id: 'action:templates',
        label: `Open Ready-Made Page Templates (${templates.length})`,
        subtitle: 'Full multi-component AI IDE, SaaS landing, Fintech desk, DAW & HUD pages',
        score: !q ? 115 : 'open ready made page templates'.includes(q) ? 90 : 0,
      },
      {
        kind: 'action',
        id: 'action:gallery',
        label: 'Open Catalog Gallery',
        subtitle: `Browse all ${components.length} components across ${categories.length} categories`,
        score: !q ? 110 : 'open catalog gallery'.includes(q) ? 80 : 0,
      },
      {
        kind: 'action',
        id: 'action:random',
        label: 'Surprise Me (Random Component)',
        subtitle: 'Jump directly to a random interactive component in Studio',
        score: !q ? 105 : 'surprise me random component'.includes(q) ? 80 : 0,
      },
      {
        kind: 'action',
        id: 'action:zen',
        label: isZenMode ? 'Exit Focus Mode' : 'Enter Focus Mode',
        subtitle: 'Toggle distraction-free fullscreen stage workspace (F)',
        score: !q ? 100 : 'focus zen mode fullscreen'.includes(q) ? 80 : 0,
      },
    ];

    for (const act of actions) {
      if (act.score > 0) results.push(act);
    }

    const scoredTemplates: PaletteItem[] = [];
    for (const tpl of templates) {
      const score = scoreTemplateMatch(q, tpl);
      if (score > 0 && (q || scoredTemplates.length < 3)) {
        scoredTemplates.push({
          kind: 'template',
          id: `tpl:${tpl.id}`,
          label: tpl.name,
          subtitle: `${tpl.badge} · ${tpl.usedComponents.length} components`,
          template: tpl,
          score,
        });
      }
    }
    scoredTemplates.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));

    const scoredComponents: PaletteItem[] = [];
    for (const entry of components) {
      const catLabel = catLabelMap[entry.category] ?? entry.category;
      const favBoost = favoriteIds.has(entry.id) && !q ? 5 : 0;
      const score = scoreMatch(q, entry, catLabel);
      if (score > 0) {
        scoredComponents.push({
          kind: 'component',
          id: entry.id,
          label: entry.name,
          subtitle: `${catLabel}${entry.family ? ` / ${entry.family}` : ''}`,
          entry,
          score: score + favBoost,
        });
      }
    }

    scoredComponents.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
    return [...results, ...scoredTemplates.slice(0, 8), ...scoredComponents.slice(0, 28)];
  }, [categories.length, catLabelMap, components, favoriteIds, isZenMode, query, templates]);

  const clampedActiveIndex = items.length > 0 ? Math.min(activeIndex, items.length - 1) : 0;

  useEffect(() => {
    const target = itemRefs.current[clampedActiveIndex];
    target?.scrollIntoView({ block: 'nearest' });
  }, [clampedActiveIndex]);

  const executeItem = (item: PaletteItem) => {
    if (item.kind === 'action') {
      if (item.id === 'action:templates') onOpenTemplates();
      else if (item.id === 'action:gallery') onOpenGallery();
      else if (item.id === 'action:random') onSelectRandom();
      else if (item.id === 'action:zen') onToggleZen();
      onClose();
      return;
    }
    if (item.kind === 'template' && item.template) {
      onSelectTemplate(item.template.id);
      onClose();
      return;
    }
    if (item.entry) {
      onSelectComponent(item.entry.id);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick component jump"
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#06070A]/75 px-4 pt-[10vh] backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[74vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-[#2A2F40] bg-[#0F1117] shadow-2xl">
        {/* Input Row */}
        <div className="flex h-12 shrink-0 items-center gap-2.5 border-b border-[#1E2230] px-4">
          <Search className="h-4 w-4 shrink-0 text-[#60A5FA]" strokeWidth={1.75} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (items.length > 0) {
                  setActiveIndex((clampedActiveIndex + 1) % items.length);
                }
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (items.length > 0) {
                  setActiveIndex((clampedActiveIndex - 1 + items.length) % items.length);
                }
              } else if (e.key === 'Enter' && items[clampedActiveIndex]) {
                e.preventDefault();
                executeItem(items[clampedActiveIndex]);
              }
            }}
            placeholder={`Search ${components.length} components, ${templates.length} page templates, or commands...`}
            aria-label="Quick jump search"
            className="h-full w-full bg-transparent text-[13px] text-[#ECEEF2] placeholder-[#636875] outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              aria-label="Clear quick jump query"
              className="rounded p-1 text-[#636875] hover:bg-[#161922] hover:text-[#ECEEF2] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          )}
          <kbd className="shrink-0 rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6]">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="px-4 py-10 text-center text-[12.5px] text-[#636875]">
              No matching components, templates, or commands for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            items.map((item, idx) => {
              const isSelected = idx === clampedActiveIndex;
              const entry = item.entry;
              const CatIcon = entry ? CATEGORY_ICONS[entry.category] : null;
              const engineInfo = entry?.engine ? ENGINE_META[entry.engine] : null;
              const isFav = entry ? favoriteIds.has(entry.id) : false;

              return (
                <div
                  key={item.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => executeItem(item)}
                  className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#3B82F6]/50 bg-[#192338]'
                      : 'border-transparent hover:bg-[#161922]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6]">
                      {item.id === 'action:templates' || item.kind === 'template' ? (
                        <LayoutTemplate className="h-3.5 w-3.5 text-[#60A5FA]" strokeWidth={1.5} />
                      ) : item.id === 'action:gallery' ? (
                        <LayoutGrid className="h-3.5 w-3.5 text-[#60A5FA]" strokeWidth={1.5} />
                      ) : item.id === 'action:random' ? (
                        <Shuffle className="h-3.5 w-3.5 text-[#60A5FA]" strokeWidth={1.5} />
                      ) : item.id === 'action:zen' ? (
                        isZenMode ? (
                          <Minimize2 className="h-3.5 w-3.5 text-[#60A5FA]" strokeWidth={1.5} />
                        ) : (
                          <Maximize2 className="h-3.5 w-3.5 text-[#60A5FA]" strokeWidth={1.5} />
                        )
                      ) : CatIcon ? (
                        <CatIcon className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
                      ) : null}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[13px] font-medium text-[#ECEEF2]">
                          {item.label}
                        </span>
                        {item.kind === 'template' && (
                          <span className="rounded border border-[#3B82F6]/40 bg-[#3B82F6]/15 px-1 py-[1px] font-mono text-[9px] text-[#60A5FA]">
                            TEMPLATE
                          </span>
                        )}
                        {entry?.isNew && (
                          <span className="rounded border border-[#3B82F6]/30 bg-[#3B82F6]/12 px-1 py-[1px] font-mono text-[9px] text-[#60A5FA]">
                            NEW
                          </span>
                        )}
                      </div>
                      <div className="truncate text-[11px] text-[#636875]">{item.subtitle}</div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {engineInfo && (
                      <span className="inline-flex items-center gap-1.5 rounded border border-[#2A2F40] bg-[#141720] px-1.5 py-0.5 font-mono text-[9.5px] text-[#9499A6]">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: engineInfo.dotColor }}
                        />
                        <span>{engineInfo.shortLabel}</span>
                      </span>
                    )}

                    {entry && (
                      <button
                        type="button"
                        aria-label={isFav ? `Remove ${entry.name} from favorites` : `Favorite ${entry.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(entry.id);
                        }}
                        className="rounded p-1 text-[#636875] hover:bg-[#0F1117] hover:text-[#ECEEF2] cursor-pointer"
                      >
                        <Star
                          className={`h-3.5 w-3.5 ${isFav ? 'fill-[#F59E0B] text-[#F59E0B]' : ''}`}
                          strokeWidth={1.5}
                        />
                      </button>
                    )}

                    {isSelected && (
                      <CornerDownLeft className="h-3.5 w-3.5 text-[#60A5FA]" strokeWidth={1.6} />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Hint Strip */}
        <div className="flex h-8 shrink-0 items-center justify-between border-t border-[#1E2230] bg-[#0B0D12] px-4 font-mono text-[10px] text-[#636875]">
          <div className="flex items-center gap-3">
            <span>Up/Down navigate</span>
            <span>Enter open</span>
          </div>
          <span>{items.length} results</span>
        </div>
      </div>
    </div>
  );
};
