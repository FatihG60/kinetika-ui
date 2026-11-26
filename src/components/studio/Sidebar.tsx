import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  Search,
  Star,
  X,
} from 'lucide-react';
import type { CategoryId, CategoryMeta, ComponentEntry } from '../../types/studio';
import { CATEGORY_ICONS, ENGINE_META } from './categoryMeta';

export interface SidebarProps {
  categories: CategoryMeta[];
  components: ComponentEntry[];
  selectedId: string;
  onSelect: (id: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onOpenGallery?: () => void;
  isGalleryActive?: boolean;
  favoriteIds: Set<string>;
  onToggleFavorite: (id: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  categories,
  components,
  selectedId,
  onSelect,
  searchQuery,
  onSearchChange,
  searchInputRef,
  onOpenGallery,
  isGalleryActive = false,
  favoriteIds,
  onToggleFavorite,
}) => {
  const [onlyFavorites, setOnlyFavorites] = useState<boolean>(false);
  const activeItemRef = useRef<HTMLButtonElement | null>(null);
  const lastScrolledIdRef = useRef<string | null>(null);

  const selectedCategory = useMemo(
    () => components.find((c) => c.id === selectedId)?.category ?? categories[0]?.id,
    [categories, components, selectedId],
  );

  const [expandedCategories, setExpandedCategories] = useState<Set<CategoryId>>(
    () => new Set(selectedCategory ? [selectedCategory] : []),
  );

  useEffect(() => {
    if (!selectedCategory) return;
    setExpandedCategories((prev) => {
      if (prev.has(selectedCategory)) return prev;
      const next = new Set(prev);
      next.add(selectedCategory);
      return next;
    });
  }, [selectedCategory]);

  useEffect(() => {
    if (isGalleryActive) return;
    const el = activeItemRef.current;
    if (!el || lastScrolledIdRef.current === selectedId) return;
    lastScrolledIdRef.current = selectedId;
    el.scrollIntoView({ block: 'center' });
  }, [selectedId, expandedCategories, isGalleryActive]);

  const normalized = searchQuery.trim().toLowerCase();

  const filtered = useMemo(() => {
    return components.filter((c) => {
      if (onlyFavorites && !favoriteIds.has(c.id)) return false;
      if (!normalized) return true;
      return (
        c.name.toLowerCase().includes(normalized) ||
        c.summary.toLowerCase().includes(normalized) ||
        c.category.toLowerCase().includes(normalized) ||
        (c.family?.toLowerCase().includes(normalized) ?? false) ||
        (c.engine?.toLowerCase().includes(normalized) ?? false) ||
        c.tags.some((t) => t.toLowerCase().includes(normalized))
      );
    });
  }, [components, favoriteIds, normalized, onlyFavorites]);

  const allExpanded = categories.every((cat) => expandedCategories.has(cat.id));

  const toggleCategory = (catId: CategoryId) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId);
      else next.add(catId);
      return next;
    });
  };

  const handleToggleAllCategories = () => {
    if (allExpanded) {
      setExpandedCategories(new Set(selectedCategory ? [selectedCategory] : []));
    } else {
      setExpandedCategories(new Set(categories.map((c) => c.id)));
    }
  };

  return (
    <aside className="flex w-full md:w-[232px] lg:w-[258px] shrink-0 flex-col border-b md:border-b-0 md:border-r border-[#1E2230] bg-[#0F1117] select-none">
      {/* Top Shortcuts + Search Box */}
      <div className="border-b border-[#1E2230] p-3 space-y-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onOpenGallery?.()}
            aria-pressed={isGalleryActive}
            className={`relative flex h-8 flex-1 items-center justify-between rounded-md border px-2.5 text-[12px] font-medium transition-colors cursor-pointer ${
              isGalleryActive
                ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:bg-[#1C202B] hover:text-[#ECEEF2]'
            }`}
          >
            <span className="flex items-center gap-1.5 truncate">
              <LayoutGrid
                className={`h-3.5 w-3.5 shrink-0 ${isGalleryActive ? 'text-[#3B82F6]' : 'text-[#9499A6]'}`}
                strokeWidth={1.5}
              />
              <span className="truncate">Catalog</span>
            </span>
            <span
              className={`rounded border px-1.5 py-[1px] font-mono text-[10px] tabular-nums ${
                isGalleryActive
                  ? 'border-[#3B82F6]/40 bg-[#0F1117] text-[#60A5FA]'
                  : 'border-[#1E2230] bg-[#0F1117] text-[#636875]'
              }`}
            >
              {components.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setOnlyFavorites((prev) => !prev)}
            aria-pressed={onlyFavorites}
            aria-label="Filter favorites"
            title="Show favorites only"
            className={`flex h-8 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors cursor-pointer ${
              onlyFavorites
                ? 'border-[#F59E0B]/50 bg-[#F59E0B]/12 text-[#ECEEF2]'
                : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:bg-[#1C202B] hover:text-[#ECEEF2]'
            }`}
          >
            <Star
              className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-[#F59E0B] text-[#F59E0B]' : ''}`}
              strokeWidth={1.5}
            />
            <span className="font-mono text-[10px] tabular-nums">{favoriteIds.size}</span>
          </button>
        </div>

        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#636875]"
            strokeWidth={1.5}
          />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter components..."
            aria-label="Filter components"
            className="h-8 w-full rounded-md border border-[#2A2F40] bg-[#161922] pr-7 pl-8 text-[12px] text-[#ECEEF2] placeholder-[#636875] outline-none transition-colors focus:border-[#3B82F6]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear filter"
              className="absolute right-2 rounded p-0.5 text-[#636875] hover:text-[#ECEEF2] cursor-pointer"
            >
              <X className="h-3 w-3" strokeWidth={1.5} />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between px-0.5 text-[11px] text-[#636875]">
          <span className="tabular-nums font-mono text-[#9499A6]">
            {filtered.length} / {components.length}
          </span>
          <button
            type="button"
            onClick={handleToggleAllCategories}
            className="font-mono text-[10.5px] text-[#636875] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            {allExpanded ? 'Collapse' : 'Expand All'}
          </button>
        </div>
      </div>

      {/* Category Accordions & Component List */}
      <nav aria-label="Component catalog" className="flex-1 overflow-y-auto px-2 py-2.5 space-y-1.5">
        {filtered.length === 0 ? (
          <div className="px-2 py-8 text-center text-[12px] text-[#636875]">
            {onlyFavorites && favoriteIds.size === 0
              ? 'No favorited components yet.'
              : `No components match "${searchQuery}".`}
          </div>
        ) : (
          categories.map((cat) => {
            const items = filtered.filter((c) => c.category === cat.id);
            if (items.length === 0) return null;
            const CatIcon = CATEGORY_ICONS[cat.id];
            const isOpen = Boolean(normalized) || onlyFavorites || expandedCategories.has(cat.id);
            const hasSelected = items.some((i) => i.id === selectedId);

            return (
              <div key={cat.id} className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  aria-expanded={isOpen}
                  className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                    hasSelected
                      ? 'text-[#ECEEF2] hover:bg-[#161922]'
                      : 'text-[#636875] hover:bg-[#161922] hover:text-[#9499A6]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    {isOpen ? (
                      <ChevronDown className="h-3 w-3 shrink-0 text-[#636875]" strokeWidth={1.6} />
                    ) : (
                      <ChevronRight className="h-3 w-3 shrink-0 text-[#636875]" strokeWidth={1.6} />
                    )}
                    <CatIcon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        hasSelected ? 'text-[#60A5FA]' : 'text-[#636875]'
                      }`}
                      strokeWidth={1.5}
                    />
                    <span className="truncate">{cat.label}</span>
                  </span>
                  <span className="ml-1 shrink-0 tabular-nums font-mono text-[10px]">
                    {items.length}
                  </span>
                </button>

                {isOpen && (
                  <div className="space-y-0.5 pl-2">
                    {items.map((item) => {
                      const active = !isGalleryActive && item.id === selectedId;
                      const isFav = favoriteIds.has(item.id);
                      const dotColor = item.engine ? ENGINE_META[item.engine].dotColor : undefined;

                      return (
                        <div key={item.id} className="group relative flex items-center">
                          <button
                            ref={active ? activeItemRef : undefined}
                            type="button"
                            onClick={() => onSelect(item.id)}
                            className={`relative flex h-7 w-full items-center justify-between rounded-md pr-7 pl-2.5 text-left text-[12px] transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#192338] font-medium text-[#ECEEF2]'
                                : 'text-[#9499A6] hover:bg-[#1C202B] hover:text-[#ECEEF2]'
                            }`}
                          >
                            {active && (
                              <span
                                aria-hidden="true"
                                className="absolute top-1.5 bottom-1.5 left-0 w-[2px] rounded-r bg-[#3B82F6]"
                              />
                            )}
                            <span className="flex min-w-0 items-center gap-1.5 pl-0.5">
                              {dotColor && (
                                <span
                                  className="h-1.5 w-1.5 shrink-0 rounded-full opacity-75"
                                  style={{ backgroundColor: dotColor }}
                                />
                              )}
                              <span className="truncate">{item.name}</span>
                            </span>
                            {item.engine === 'webgl' && (
                              <span className="ml-1 shrink-0 rounded border border-[#2A2F40] bg-[#141720] px-1 py-[0.5px] font-mono text-[8.5px] tracking-wider text-[#9499A6]">
                                GL
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            aria-label={isFav ? `Remove ${item.name} from favorites` : `Favorite ${item.name}`}
                            onClick={() => onToggleFavorite(item.id)}
                            className={`absolute right-1 rounded p-1 transition-opacity cursor-pointer ${
                              isFav
                                ? 'opacity-100 text-[#F59E0B]'
                                : 'opacity-0 text-[#636875] hover:text-[#ECEEF2] group-hover:opacity-100'
                            }`}
                          >
                            <Star
                              className={`h-3 w-3 ${isFav ? 'fill-[#F59E0B]' : ''}`}
                              strokeWidth={1.5}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </nav>
    </aside>
  );
};
