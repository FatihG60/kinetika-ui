import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES, COMPONENT_CATALOG } from './registry/catalog';
import { TEMPLATES_CATALOG } from './registry/templatesCatalog';
import { TopBar } from './components/studio/TopBar';
import type { StudioViewMode } from './components/studio/TopBar';
import { Sidebar } from './components/studio/Sidebar';
import { GalleryOverview } from './components/studio/GalleryOverview';
import { StageWorkspace } from './components/studio/StageWorkspace';
import type { StageSurface, WorkspaceTab } from './components/studio/StageWorkspace';
import { InspectorPanel } from './components/studio/InspectorPanel';
import { CommandQuickJump } from './components/studio/CommandQuickJump';
import { TemplatesWorkspace } from './components/studio/TemplatesWorkspace';
import type { CategoryId, ViewportMode } from './types/studio';

const FAVORITES_STORAGE_KEY = 'kinetika-ui:favorites';

function loadInitialFavorites(): Set<string> {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    const validIds = new Set(COMPONENT_CATALOG.map((c) => c.id));
    return new Set(parsed.filter((id): id is string => typeof id === 'string' && validIds.has(id)));
  } catch {
    return new Set();
  }
}

interface InitialRoute {
  viewMode: StudioViewMode;
  selectedId: string;
  selectedTemplateId: string;
  galleryCategory: 'all' | CategoryId;
}

function parseHashRoute(): InitialRoute {
  const defaultTemplateId = TEMPLATES_CATALOG[0]?.id ?? 'ai-agent-ide';
  const fallback: InitialRoute = {
    viewMode: 'gallery',
    selectedId: COMPONENT_CATALOG[0].id,
    selectedTemplateId: defaultTemplateId,
    galleryCategory: 'all',
  };
  if (typeof window === 'undefined') return fallback;
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash) return fallback;

  if (hash === 'templates') {
    return { ...fallback, viewMode: 'templates' };
  }
  if (hash.startsWith('templates/')) {
    const tid = decodeURIComponent(hash.slice('templates/'.length));
    const match = TEMPLATES_CATALOG.find((t) => t.id === tid);
    return {
      ...fallback,
      viewMode: 'templates',
      selectedTemplateId: match ? match.id : defaultTemplateId,
    };
  }
  if (hash.startsWith('studio/')) {
    const id = decodeURIComponent(hash.slice('studio/'.length));
    const match = COMPONENT_CATALOG.find((c) => c.id === id);
    if (match) {
      return { ...fallback, viewMode: 'studio', selectedId: match.id };
    }
  } else if (hash.startsWith('gallery/')) {
    const cat = decodeURIComponent(hash.slice('gallery/'.length)) as CategoryId;
    if (CATEGORIES.some((c) => c.id === cat)) {
      return { ...fallback, viewMode: 'gallery', galleryCategory: cat };
    }
  }
  return fallback;
}

export const App: React.FC = () => {
  const initialRoute = useMemo(() => parseHashRoute(), []);

  const [viewMode, setViewMode] = useState<StudioViewMode>(initialRoute.viewMode);
  const [selectedId, setSelectedId] = useState<string>(initialRoute.selectedId);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    initialRoute.selectedTemplateId,
  );
  const [galleryCategory, setGalleryCategory] = useState<'all' | CategoryId>(
    initialRoute.galleryCategory,
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('preview');
  const [viewport, setViewport] = useState<ViewportMode>('stage');
  const [stageSurface, setStageSurface] = useState<StageSurface>('dot');
  const [isZenMode, setIsZenMode] = useState<boolean>(false);
  const [isCommandOpen, setIsCommandOpen] = useState<boolean>(false);
  const [replayKey, setReplayKey] = useState<number>(0);
  const [copiedTop, setCopiedTop] = useState<boolean>(false);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => loadInitialFavorites());

  // Preserve per-component inspector edits when switching across components
  const [propsById, setPropsById] = useState<Record<string, Record<string, unknown>>>(() => {
    const initial: Record<string, Record<string, unknown>> = {};
    for (const item of COMPONENT_CATALOG) {
      initial[item.id] = { ...item.defaults };
    }
    return initial;
  });

  const sidebarSearchRef = useRef<HTMLInputElement | null>(null);
  const gallerySearchRef = useRef<HTMLInputElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(Array.from(favoriteIds)));
    } catch {
      // localStorage unavailable
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      const nextHash =
        viewMode === 'studio'
          ? `#studio/${encodeURIComponent(selectedId)}`
          : viewMode === 'templates'
            ? `#templates/${encodeURIComponent(selectedTemplateId)}`
            : galleryCategory !== 'all'
              ? `#gallery/${encodeURIComponent(galleryCategory)}`
              : '#gallery';
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
    } catch {
      // History API unavailable
    }
  }, [galleryCategory, selectedId, selectedTemplateId, viewMode]);

  const activeIndex = useMemo(() => {
    const idx = COMPONENT_CATALOG.findIndex((c) => c.id === selectedId);
    return idx >= 0 ? idx : 0;
  }, [selectedId]);

  const activeEntry = COMPONENT_CATALOG[activeIndex] ?? COMPONENT_CATALOG[0];

  const activeTemplate = useMemo(
    () => TEMPLATES_CATALOG.find((t) => t.id === selectedTemplateId) ?? TEMPLATES_CATALOG[0],
    [selectedTemplateId],
  );

  const activeCategoryLabel = useMemo(
    () => CATEGORIES.find((cat) => cat.id === activeEntry.category)?.label ?? activeEntry.category,
    [activeEntry.category],
  );

  const activeProps = useMemo(
    () => propsById[activeEntry.id] ?? activeEntry.defaults,
    [propsById, activeEntry],
  );

  const handleToggleFavorite = useCallback((id: string) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleSelectComponent = useCallback((id: string) => {
    setSelectedId(id);
    setViewMode('studio');
    setIsZenMode(false);
    setReplayKey((k) => k + 1);
  }, []);

  const handleSelectTemplate = useCallback((id: string) => {
    setSelectedTemplateId(id);
    setViewMode('templates');
  }, []);

  const handleOpenGallery = useCallback(() => {
    setIsZenMode(false);
    setViewMode('gallery');
  }, []);

  const handleOpenTemplates = useCallback(() => {
    setIsZenMode(false);
    setViewMode('templates');
  }, []);

  const handleBrowseCategory = useCallback((catId: CategoryId) => {
    setIsZenMode(false);
    setGalleryCategory(catId);
    setViewMode('gallery');
  }, []);

  const handleStepComponent = useCallback(
    (delta: -1 | 1) => {
      if (viewMode === 'templates') {
        const totalTpl = TEMPLATES_CATALOG.length;
        if (totalTpl === 0) return;
        const idx = TEMPLATES_CATALOG.findIndex((t) => t.id === selectedTemplateId);
        const cur = idx >= 0 ? idx : 0;
        setSelectedTemplateId(TEMPLATES_CATALOG[(cur + delta + totalTpl) % totalTpl].id);
        return;
      }
      const total = COMPONENT_CATALOG.length;
      if (total === 0) return;
      const nextIdx = (activeIndex + delta + total) % total;
      setSelectedId(COMPONENT_CATALOG[nextIdx].id);
      setReplayKey((k) => k + 1);
    },
    [activeIndex, selectedTemplateId, viewMode],
  );

  const handleSelectRandom = useCallback(() => {
    if (COMPONENT_CATALOG.length === 0) return;
    const candidates = COMPONENT_CATALOG.filter((c) => c.id !== selectedId);
    const pool = candidates.length > 0 ? candidates : COMPONENT_CATALOG;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) {
      setSelectedId(pick.id);
      setViewMode('studio');
      setReplayKey((k) => k + 1);
    }
  }, [selectedId]);

  const handleChangeProp = useCallback(
    (key: string, value: unknown) => {
      setPropsById((prev) => ({
        ...prev,
        [activeEntry.id]: {
          ...(prev[activeEntry.id] ?? activeEntry.defaults),
          [key]: value,
        },
      }));
    },
    [activeEntry.id, activeEntry.defaults],
  );

  const handleApplyPreset = useCallback(
    (values: Record<string, unknown>) => {
      setPropsById((prev) => ({
        ...prev,
        [activeEntry.id]: {
          ...activeEntry.defaults,
          ...(prev[activeEntry.id] ?? {}),
          ...values,
        },
      }));
      setReplayKey((k) => k + 1);
    },
    [activeEntry.id, activeEntry.defaults],
  );

  const handleReset = useCallback(() => {
    setPropsById((prev) => ({
      ...prev,
      [activeEntry.id]: { ...activeEntry.defaults },
    }));
    setReplayKey((k) => k + 1);
  }, [activeEntry.id, activeEntry.defaults]);

  const handleReplay = useCallback(() => {
    setReplayKey((k) => k + 1);
  }, []);

  const handleCopyTsx = useCallback(async () => {
    const code =
      viewMode === 'templates' && activeTemplate ? activeTemplate.sourceCode : activeEntry.sourceCode;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedTop(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedTop(false), 1600);
    } catch {
      // Clipboard API unavailable
    }
  }, [activeEntry.sourceCode, activeTemplate, viewMode]);

  const handleToggleZen = useCallback(() => {
    if (viewMode === 'gallery') {
      setViewMode('studio');
    }
    setIsZenMode((z) => !z);
  }, [viewMode]);

  // Studio keyboard shortcuts: Ctrl+K Quick Jump, / search, R replay, F focus mode, [ ] prev/next
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
        return;
      }

      if (e.key === 'Escape') {
        if (isCommandOpen) {
          e.preventDefault();
          setIsCommandOpen(false);
          return;
        }
        if (isZenMode && !isTyping) {
          e.preventDefault();
          setIsZenMode(false);
          return;
        }
      }

      if (isCommandOpen || isTyping) return;

      if (e.key === '/') {
        e.preventDefault();
        if (viewMode === 'gallery') {
          gallerySearchRef.current?.focus();
        } else if (viewMode === 'studio' && !isZenMode) {
          sidebarSearchRef.current?.focus();
        } else {
          setIsCommandOpen(true);
        }
      } else if ((e.key === 'r' || e.key === 'R') && viewMode === 'studio') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          setReplayKey((k) => k + 1);
        }
      } else if ((e.key === 'f' || e.key === 'F') && viewMode !== 'gallery') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          setIsZenMode((z) => !z);
        }
      } else if (e.key === '[' && viewMode !== 'gallery') {
        e.preventDefault();
        handleStepComponent(-1);
      } else if (e.key === ']' && viewMode !== 'gallery') {
        e.preventDefault();
        handleStepComponent(1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStepComponent, isCommandOpen, isZenMode, viewMode]);

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#0A0B0E] text-[#ECEEF2]">
      <TopBar
        categoryId={activeEntry.category}
        categoryLabel={activeCategoryLabel}
        componentName={activeEntry.name}
        templateName={activeTemplate?.name}
        viewport={viewport}
        onViewportChange={setViewport}
        copied={copiedTop}
        onCopyTsx={handleCopyTsx}
        viewMode={viewMode}
        onViewModeChange={(mode) => {
          if (mode === 'gallery') setIsZenMode(false);
          setViewMode(mode);
        }}
        totalCount={COMPONENT_CATALOG.length}
        templateCount={TEMPLATES_CATALOG.length}
        onOpenCommand={() => setIsCommandOpen(true)}
        onSelectRandom={handleSelectRandom}
        onBrowseCategory={handleBrowseCategory}
        isZenMode={isZenMode}
        onToggleZen={handleToggleZen}
      />

      {viewMode === 'gallery' ? (
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <GalleryOverview
            categories={CATEGORIES}
            components={COMPONENT_CATALOG}
            selectedId={activeEntry.id}
            onSelectComponent={handleSelectComponent}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchInputRef={gallerySearchRef}
            selectedCategory={galleryCategory}
            onSelectCategory={setGalleryCategory}
            favoriteIds={favoriteIds}
            onToggleFavorite={handleToggleFavorite}
            onSelectRandom={handleSelectRandom}
          />
        </div>
      ) : viewMode === 'templates' ? (
        <TemplatesWorkspace
          templates={TEMPLATES_CATALOG}
          components={COMPONENT_CATALOG}
          selectedTemplateId={selectedTemplateId}
          onSelectTemplate={handleSelectTemplate}
          onOpenComponent={handleSelectComponent}
          isZenMode={isZenMode}
          onToggleZen={handleToggleZen}
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col md:flex-row overflow-y-auto md:overflow-hidden">
          {!isZenMode && (
            <Sidebar
              categories={CATEGORIES}
              components={COMPONENT_CATALOG}
              selectedId={activeEntry.id}
              onSelect={handleSelectComponent}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              searchInputRef={sidebarSearchRef}
              onOpenGallery={handleOpenGallery}
              isGalleryActive={false}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
            />
          )}

          <StageWorkspace
            entry={activeEntry}
            propsState={activeProps}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            viewport={viewport}
            replayKey={replayKey}
            onReplay={handleReplay}
            stageSurface={stageSurface}
            onStageSurfaceChange={setStageSurface}
            isFavorite={favoriteIds.has(activeEntry.id)}
            onToggleFavorite={() => handleToggleFavorite(activeEntry.id)}
            onStepComponent={handleStepComponent}
            componentIndex={activeIndex + 1}
            totalCount={COMPONENT_CATALOG.length}
            isZenMode={isZenMode}
            onToggleZen={handleToggleZen}
          />

          {!isZenMode && (
            <InspectorPanel
              entry={activeEntry}
              propsState={activeProps}
              onChangeProp={handleChangeProp}
              onApplyPreset={handleApplyPreset}
              onReset={handleReset}
            />
          )}
        </div>
      )}

      <CommandQuickJump
        isOpen={isCommandOpen}
        onClose={() => setIsCommandOpen(false)}
        components={COMPONENT_CATALOG}
        templates={TEMPLATES_CATALOG}
        categories={CATEGORIES}
        favoriteIds={favoriteIds}
        onToggleFavorite={handleToggleFavorite}
        onSelectComponent={handleSelectComponent}
        onSelectTemplate={handleSelectTemplate}
        onOpenGallery={handleOpenGallery}
        onOpenTemplates={handleOpenTemplates}
        onSelectRandom={handleSelectRandom}
        isZenMode={isZenMode}
        onToggleZen={handleToggleZen}
      />
    </div>
  );
};

export default App;
