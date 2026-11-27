import React from 'react';
import {
  AppWindow,
  Check,
  Copy,
  LayoutGrid,
  LayoutTemplate,
  Maximize2,
  Minimize2,
  Monitor,
  Search,
  Shuffle,
  SlidersHorizontal,
  Smartphone,
  Square,
} from 'lucide-react';
import type { CategoryId, ViewportMode } from '../../types/studio';

export type StudioViewMode = 'gallery' | 'studio' | 'templates';

export interface TopBarProps {
  categoryId: CategoryId;
  categoryLabel: string;
  componentName: string;
  templateName?: string;
  viewport: ViewportMode;
  onViewportChange: (mode: ViewportMode) => void;
  copied: boolean;
  onCopyTsx: () => void;
  viewMode: StudioViewMode;
  onViewModeChange: (mode: StudioViewMode) => void;
  totalCount: number;
  templateCount?: number;
  onOpenCommand: () => void;
  onSelectRandom: () => void;
  onBrowseCategory: (catId: CategoryId) => void;
  isZenMode: boolean;
  onToggleZen: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  categoryId,
  categoryLabel,
  componentName,
  templateName = '',
  viewport,
  onViewportChange,
  copied,
  onCopyTsx,
  viewMode,
  onViewModeChange,
  totalCount,
  templateCount = 8,
  onOpenCommand,
  onSelectRandom,
  onBrowseCategory,
  isZenMode,
  onToggleZen,
}) => {
  const viewports: {
    id: ViewportMode;
    label: string;
    Icon: React.FC<{ className?: string; strokeWidth?: number }>;
  }[] = [
    { id: 'stage', label: 'Stage', Icon: Monitor },
    { id: 'landing', label: 'Landing', Icon: AppWindow },
    { id: 'card', label: 'Card', Icon: Square },
    { id: 'mobile', label: 'Mobile', Icon: Smartphone },
  ];

  const isGallery = viewMode === 'gallery';
  const isStudio = viewMode === 'studio';
  const isTemplates = viewMode === 'templates';

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[#1E2230] bg-[#0F1117] px-4 select-none">
      {/* Left: Brand Logo + Clickable Breadcrumb */}
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={() => onViewModeChange('gallery')}
          className="flex shrink-0 items-center gap-2 rounded px-1 py-0.5 text-left transition-colors hover:bg-[#161922] cursor-pointer"
          title="Return to Component Gallery"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#161922]">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="5" height="5" rx="1" fill="#ECEEF2" />
              <rect x="9" y="2" width="5" height="5" rx="1" fill="#3B82F6" />
              <rect x="2" y="9" width="5" height="5" rx="1" fill="#636875" />
              <path d="M9 9H14V14H9V9Z" stroke="#ECEEF2" strokeWidth="1.4" />
            </svg>
          </span>
          <span className="text-[13px] font-semibold tracking-tight text-[#ECEEF2]">
            Kinetika UI
          </span>
        </button>

        <span className="text-[#2A2F40]" aria-hidden="true">
          /
        </span>

        {isGallery ? (
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px] truncate">
            <span className="font-medium text-[#ECEEF2] truncate">Catalog</span>
          </nav>
        ) : isTemplates ? (
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[12px]">
            <span className="shrink-0 text-[#9499A6]">Templates</span>
            {templateName && (
              <>
                <span className="text-[#636875]" aria-hidden="true">
                  /
                </span>
                <span className="truncate font-medium text-[#ECEEF2]">{templateName}</span>
              </>
            )}
          </nav>
        ) : (
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[12px]">
            <button
              type="button"
              onClick={() => onBrowseCategory(categoryId)}
              className="shrink-0 truncate text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
              title={`Browse ${categoryLabel} in Gallery`}
            >
              {categoryLabel}
            </button>
            <span className="text-[#636875]" aria-hidden="true">
              /
            </span>
            <span className="truncate font-medium text-[#ECEEF2]">{componentName}</span>
          </nav>
        )}
      </div>

      {/* Right: View Switcher + Viewport + Command Jump + Surprise Me + Focus/Copy */}
      <div className="flex shrink-0 items-center gap-2">
        <div
          role="group"
          aria-label="Workspace view mode"
          className="flex items-center rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5"
        >
          <button
            type="button"
            onClick={() => onViewModeChange('gallery')}
            aria-pressed={isGallery}
            className={`flex items-center gap-1.5 rounded px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
              isGallery ? 'bg-[#192338] text-[#ECEEF2]' : 'text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Gallery</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('studio')}
            aria-pressed={isStudio}
            className={`flex items-center gap-1.5 rounded px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
              isStudio ? 'bg-[#192338] text-[#ECEEF2]' : 'text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Studio</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('templates')}
            aria-pressed={isTemplates}
            className={`flex items-center gap-1.5 rounded px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
              isTemplates ? 'bg-[#192338] text-[#ECEEF2]' : 'text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
          >
            <LayoutTemplate className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Templates</span>
            <span className="rounded bg-[#161922] px-1 py-[0.5px] font-mono text-[9.5px] tabular-nums text-[#60A5FA]">
              {templateCount}
            </span>
          </button>
        </div>

        {isStudio && (
          <div
            role="group"
            aria-label="Preview viewport width"
            className="hidden xl:flex items-center rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5"
          >
            {viewports.map(({ id, label, Icon }) => {
              const active = viewport === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onViewportChange(id)}
                  className={`flex items-center gap-1.5 rounded px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    active ? 'bg-[#192338] text-[#ECEEF2]' : 'text-[#9499A6] hover:text-[#ECEEF2]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={onOpenCommand}
          className="hidden md:flex h-7 items-center gap-2 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          title="Quick jump search (Ctrl+K)"
        >
          <Search className="h-3 w-3 text-[#636875]" strokeWidth={1.6} />
          <span>Search</span>
          <kbd className="rounded border border-[#2A2F40] bg-[#0F1117] px-1 py-[1px] font-mono text-[9.5px] text-[#636875]">
            Ctrl+K
          </kbd>
        </button>

        <button
          type="button"
          onClick={onSelectRandom}
          aria-label="Random component"
          title="Surprise Me — Jump to random component"
          className="flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2 text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
        >
          <Shuffle className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span className="hidden 2xl:inline">Random</span>
        </button>

        {isGallery ? (
          <div className="flex h-7 items-center rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[11px] tabular-nums text-[#9499A6]">
            <span>{totalCount} Components</span>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={onToggleZen}
              aria-pressed={isZenMode}
              aria-label={isZenMode ? 'Exit focus mode' : 'Enter focus mode'}
              title={isZenMode ? 'Exit Focus Mode (F)' : 'Focus Mode — Hide Sidebars (F)'}
              className={`flex h-7 items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium transition-colors cursor-pointer ${
                isZenMode
                  ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                  : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:border-[#363C50] hover:text-[#ECEEF2]'
              }`}
            >
              {isZenMode ? (
                <Minimize2 className="h-3.5 w-3.5 text-[#60A5FA]" strokeWidth={1.5} />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              )}
              <span className="hidden lg:inline">{isZenMode ? 'Focused' : 'Focus'}</span>
            </button>

            <button
              type="button"
              onClick={onCopyTsx}
              className="flex h-7 items-center gap-1.5 rounded-md bg-[#3B82F6] px-2.5 text-[12px] font-medium text-white transition-colors hover:bg-[#2563EB] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Copied TSX</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Copy TSX</span>
                </>
              )}
            </button>
          </>
        )}
      </div>
    </header>
  );
};
