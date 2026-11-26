import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Code2,
  Command,
  CornerDownLeft,
  FileCode2,
  Search,
  Sparkles,
  Terminal,
  X,
  Zap,
} from 'lucide-react';

export type SpotlightScope = 'all' | 'files' | 'symbols' | 'actions';

export interface SpotlightItem {
  id: string;
  title: string;
  subtitle: string;
  scope: Exclude<SpotlightScope, 'all'>;
  shortcut?: string;
}

export interface SpotlightSearchOverlayProps {
  /** Active category scope filter ('all' | 'files' | 'symbols' | 'actions') */
  defaultScope?: SpotlightScope;
  /** Shows recent items strip when query is empty */
  showRecent?: boolean;
  /** Maximum visible result rows (4 to 10) */
  maxResults?: number;
  /** Primary accent color for fuzzy match highlights and focus border */
  accentColor?: string;
  /** Initial open state inside the bounded stage */
  defaultOpen?: boolean;
  /** Optional custom spotlight item dataset */
  items?: SpotlightItem[];
  /** Optional callback fired when a result is executed */
  onSelectItem?: (item: SpotlightItem) => void;
  /** Optional outer container className */
  className?: string;
}

const DEFAULT_SPOTLIGHT_ITEMS: SpotlightItem[] = [
  { id: 'f-sched', title: 'src/runtime/scheduler.ts', subtitle: 'Frame loop & clamped delta', scope: 'files', shortcut: 'Cmd+1' },
  { id: 'f-spring', title: 'src/physics/springSolver.ts', subtitle: 'Critically damped Hooke solver', scope: 'files', shortcut: 'Cmd+2' },
  { id: 'f-tokens', title: 'src/tokens/operatePalette.json', subtitle: 'Monochrome surface tokens', scope: 'files' },
  { id: 'f-catalog', title: 'src/registry/catalogWave6Layouts.tsx', subtitle: 'Wave 6 component registry', scope: 'files' },
  { id: 's-spring', title: 'useSpringValue', subtitle: 'src/physics/springSolver.ts:42', scope: 'symbols' },
  { id: 's-clamp', title: 'clampDeltaTime', subtitle: 'src/runtime/scheduler.ts:18', scope: 'symbols' },
  { id: 's-entry', title: 'ComponentEntry', subtitle: 'src/types/studio.ts:91', scope: 'symbols' },
  { id: 's-pipeline', title: 'ProgressRingStepper', subtitle: 'src/components/kit/layouts/ProgressRingStepper.tsx', scope: 'symbols' },
  { id: 'a-tsc', title: 'Run TypeScript Check', subtitle: 'Execute tsc --noEmit verification', scope: 'actions', shortcut: 'Cmd+B' },
  { id: 'a-motion', title: 'Toggle Reduced Motion Preview', subtitle: 'Simulate prefers-reduced-motion', scope: 'actions', shortcut: 'Cmd+M' },
  { id: 'a-flush', title: 'Flush Render Cache', subtitle: 'Clear stale offscreen buffers', scope: 'actions', shortcut: 'Cmd+Shift+R' },
  { id: 'a-bundle', title: 'Analyze Bundle Footprint', subtitle: 'Inspect chunk tree & gzip size', scope: 'actions' },
];

const SCOPE_CHIPS: { id: SpotlightScope; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'files', label: 'Files' },
  { id: 'symbols', label: 'Symbols' },
  { id: 'actions', label: 'Actions' },
];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return `rgba(59, 130, 246, ${alpha})`;
}

interface FuzzyMatch {
  matched: boolean;
  score: number;
  indices: Set<number>;
}

function fuzzyMatchTitle(query: string, text: string): FuzzyMatch {
  const q = query.trim().toLowerCase();
  if (!q) return { matched: true, score: 1, indices: new Set() };

  const target = text.toLowerCase();
  const indices = new Set<number>();
  let qi = 0;
  let score = 0;
  let streak = 0;

  for (let ti = 0; ti < target.length && qi < q.length; ti++) {
    if (target[ti] === q[qi]) {
      indices.add(ti);
      streak += 1;
      score += 10 + streak * 4 + (ti === 0 || target[ti - 1] === '/' || target[ti - 1] === ' ' ? 6 : 0);
      qi += 1;
    } else {
      streak = 0;
    }
  }

  return {
    matched: qi === q.length,
    score,
    indices,
  };
}

function renderScopeIcon(scope: SpotlightItem['scope'], active: boolean, accentColor: string) {
  const cls = 'h-3.5 w-3.5 shrink-0';
  const color = active ? accentColor : '#9499A6';
  switch (scope) {
    case 'files':
      return <FileCode2 className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'symbols':
      return <Code2 className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'actions':
      return <Zap className={cls} style={{ color }} strokeWidth={1.6} />;
  }
}

export const SpotlightSearchOverlay: React.FC<SpotlightSearchOverlayProps> = ({
  defaultScope = 'all',
  showRecent = true,
  maxResults = 6,
  accentColor = '#3B82F6',
  defaultOpen = true,
  items = DEFAULT_SPOTLIGHT_ITEMS,
  onSelectItem,
  className = '',
}) => {
  const safeMax = Math.max(4, Math.min(10, Number.isFinite(maxResults) ? maxResults : 6));
  const safeItems = items.length > 0 ? items : DEFAULT_SPOTLIGHT_ITEMS;

  const [isOpen, setIsOpen] = useState<boolean>(defaultOpen);
  const [scope, setScope] = useState<SpotlightScope>(defaultScope);
  const [query, setQuery] = useState<string>('');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [recentIds, setRecentIds] = useState<string[]>(['f-spring', 'a-tsc', 's-clamp']);
  const [lastExecuted, setLastExecuted] = useState<string>('Ready · Search files, symbols, or actions');

  const inputRef = useRef<HTMLInputElement | null>(null);
  const focusTimerRef = useRef<number>(0);

  useEffect(() => {
    setScope(defaultScope);
  }, [defaultScope]);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current) {
        window.clearTimeout(focusTimerRef.current);
        focusTimerRef.current = 0;
      }
    };
  }, []);

  const scopedCounts = useMemo(() => {
    const counts: Record<SpotlightScope, number> = { all: 0, files: 0, symbols: 0, actions: 0 };
    for (const item of safeItems) {
      if (fuzzyMatchTitle(query, item.title).matched) {
        counts.all += 1;
        counts[item.scope] += 1;
      }
    }
    return counts;
  }, [query, safeItems]);

  const results = useMemo(() => {
    const recentSet = new Set(recentIds);
    const list: { item: SpotlightItem; indices: Set<number>; score: number; isRecent: boolean }[] = [];

    for (const item of safeItems) {
      if (scope !== 'all' && item.scope !== scope) continue;
      const match = fuzzyMatchTitle(query, item.title);
      if (!match.matched) continue;
      const isRecent = recentSet.has(item.id);
      const recentBoost = !query.trim() && showRecent && isRecent ? 100 - recentIds.indexOf(item.id) * 10 : 0;
      list.push({
        item,
        indices: match.indices,
        score: match.score + recentBoost,
        isRecent,
      });
    }

    list.sort((a, b) => b.score - a.score);
    return list.slice(0, safeMax);
  }, [query, recentIds, safeItems, safeMax, scope, showRecent]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, scope]);

  const handleSelect = useCallback(
    (item: SpotlightItem) => {
      setRecentIds((prev) => [item.id, ...prev.filter((id) => id !== item.id)].slice(0, 4));
      setLastExecuted(`Executed [${item.scope.toUpperCase()}] ${item.title}`);
      onSelectItem?.(item);
      setQuery('');
    },
    [onSelectItem],
  );

  const handleOpen = useCallback(() => {
    setIsOpen(true);
    if (focusTimerRef.current) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 20);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setIsOpen(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((i) => (i + 1) % results.length);
      }
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((i) => (i - 1 + results.length) % results.length);
      }
      return;
    }
    if (e.key === 'Enter') {
      if (results[activeIndex]) {
        e.preventDefault();
        handleSelect(results[activeIndex].item);
      }
    }
  };

  return (
    <div
      className={`relative flex min-h-[420px] w-full max-w-[660px] flex-col justify-between overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Underlying Studio Shell */}
      <div className="flex items-center justify-between border-b border-[#1E2230] bg-[#12151E] px-4 py-2.5 select-none">
        <div className="flex items-center gap-2 font-mono text-[11px] text-[#9499A6]">
          <Terminal className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span>WORKSPACE // KINETIKA-STUDIO</span>
        </div>

        <button
          type="button"
          onClick={handleOpen}
          className="inline-flex h-7 items-center gap-2 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
        >
          <Search className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
          <span>Open Spotlight</span>
          <span className="inline-flex items-center gap-0.5 rounded border border-[#2A2F40] bg-[#0A0B0E] px-1.5 py-0.5 font-mono text-[9.5px] text-[#636875]">
            <Command className="h-2.5 w-2.5" strokeWidth={1.6} />K
          </span>
        </button>
      </div>

      {/* Background Workspace Placeholder Content */}
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center bg-[#0A0B0E]/60">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#2A2F40] bg-[#161922]">
          <Sparkles className="h-5 w-5" style={{ color: accentColor }} strokeWidth={1.5} />
        </div>
        <div>
          <div className="text-[13.5px] font-semibold text-[#ECEEF2]">
            Bounded Spotlight Launcher
          </div>
          <p className="mt-1 max-w-sm text-[12px] text-[#9499A6]">
            Press Open Spotlight above to toggle the scoped fuzzy command palette inside this frame.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpen}
          style={{ backgroundColor: accentColor }}
          className="mt-1 inline-flex h-8 items-center gap-2 rounded-md px-3.5 text-[12px] font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
        >
          <Search className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Launch Spotlight Overlay</span>
        </button>
      </div>

      {/* Bottom Readout Strip */}
      <div className="flex items-center justify-between border-t border-[#1E2230] bg-[#12151E] px-4 py-2 font-mono text-[10.5px] text-[#9499A6]">
        <span className="truncate">{lastExecuted}</span>
        <span className="shrink-0 text-[#636875]">SCOPE: {scope.toUpperCase()}</span>
      </div>

      {/* Bounded Spotlight Palette Overlay */}
      {isOpen && (
        <div
          onKeyDown={handleKeyDown}
          className="absolute inset-0 z-20 flex items-center justify-center p-4"
        >
          {/* Bounded Backdrop */}
          <div
            onClick={() => setIsOpen(false)}
            className="absolute inset-0 bg-[#0A0B0E]/75 backdrop-blur-[3px] cursor-pointer"
          />

          {/* Palette Window */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Spotlight search palette"
            className="relative z-10 flex w-full max-w-[540px] flex-col overflow-hidden rounded-xl border border-[#2A2F40] bg-[#12151E] shadow-2xl"
          >
            {/* Input Row */}
            <div className="flex items-center gap-2.5 border-b border-[#1E2230] px-3.5 py-2.5">
              <Search className="h-4 w-4 shrink-0" style={{ color: accentColor }} strokeWidth={1.75} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type to fuzzy search files, symbols, actions..."
                aria-label="Spotlight search input"
                className="flex-1 bg-transparent text-[13px] text-[#ECEEF2] placeholder-[#636875] outline-none"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear query"
                  onClick={() => setQuery('')}
                  className="rounded p-0.5 text-[#636875] hover:text-[#ECEEF2] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.6} />
                </button>
              )}
              <button
                type="button"
                aria-label="Close spotlight"
                onClick={() => setIsOpen(false)}
                className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
              >
                ESC
              </button>
            </div>

            {/* Scope Filter Chips */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0F1117] px-3.5 py-2 select-none">
              <div className="flex items-center gap-1.5">
                {SCOPE_CHIPS.map((chip) => {
                  const active = scope === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setScope(chip.id)}
                      style={
                        active
                          ? {
                              borderColor: hexToRgba(accentColor, 0.55),
                              backgroundColor: hexToRgba(accentColor, 0.14),
                            }
                          : undefined
                      }
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'text-[#ECEEF2]'
                          : 'border-[#1E2230] bg-[#161922] text-[#9499A6] hover:border-[#2A2F40] hover:text-[#ECEEF2]'
                      }`}
                    >
                      <span>{chip.label}</span>
                      <span className="font-mono text-[9.5px] tabular-nums text-[#636875]">
                        {scopedCounts[chip.id]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {showRecent && !query.trim() && (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#636875]">
                  <Clock className="h-3 w-3" strokeWidth={1.5} />
                  <span>RECENT PRIORITY</span>
                </span>
              )}
            </div>

            {/* Fuzzy Result Rows */}
            <div className="max-h-[236px] overflow-y-auto p-1.5">
              {results.length === 0 ? (
                <div className="py-8 text-center text-[12px] text-[#636875]">
                  No matching entries in <span className="font-mono text-[#9499A6]">{scope}</span> scope
                </div>
              ) : (
                results.map(({ item, indices, isRecent }, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelect(item)}
                      style={{
                        backgroundColor: active ? hexToRgba(accentColor, 0.14) : 'transparent',
                        borderColor: active ? hexToRgba(accentColor, 0.45) : 'transparent',
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {renderScopeIcon(item.scope, active, accentColor)}
                        <div className="min-w-0">
                          <div className="truncate font-mono text-[12px] text-[#ECEEF2]">
                            {item.title.split('').map((ch, charIdx) =>
                              indices.has(charIdx) ? (
                                <span
                                  key={`${item.id}-c-${charIdx}`}
                                  style={{ color: accentColor }}
                                  className="font-semibold underline decoration-1 underline-offset-2"
                                >
                                  {ch}
                                </span>
                              ) : (
                                <span key={`${item.id}-c-${charIdx}`}>{ch}</span>
                              ),
                            )}
                          </div>
                          <div className="truncate text-[11px] text-[#636875]">{item.subtitle}</div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {showRecent && isRecent && !query.trim() && (
                          <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[9.5px] text-[#9499A6]">
                            RECENT
                          </span>
                        )}
                        {item.shortcut && (
                          <span className="rounded border border-[#1E2230] bg-[#0A0B0E] px-1.5 py-0.5 font-mono text-[9.5px] text-[#636875]">
                            {item.shortcut}
                          </span>
                        )}
                        {active && (
                          <CornerDownLeft className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.75} />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer Hints */}
            <div className="flex items-center justify-between border-t border-[#1E2230] bg-[#0F1117] px-3.5 py-1.5 font-mono text-[10px] text-[#636875] select-none">
              <span>UP/DOWN NAV · ENTER RUN · ESC DISMISS</span>
              <span className="tabular-nums">{results.length} SHOWN</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
