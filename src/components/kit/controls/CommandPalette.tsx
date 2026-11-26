import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Command,
  CornerDownLeft,
  Cpu,
  Database,
  GitBranch,
  Layers,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Sliders,
  Terminal,
  X,
  Zap,
} from 'lucide-react';

export interface CommandPaletteItem {
  id: string;
  label: string;
  category: 'Workspace' | 'Deployment' | 'Telemetry' | 'System';
  shortcut: string[];
  keywords: string[];
  icon:
    | 'terminal'
    | 'git'
    | 'zap'
    | 'cpu'
    | 'layers'
    | 'sliders'
    | 'database'
    | 'shield'
    | 'lock'
    | 'refresh';
}

export interface CommandPaletteProps {
  /** Search input placeholder text */
  placeholder?: string;
  /** Shows keyboard shortcut keycap hints beside commands */
  showShortcuts?: boolean;
  /** Accent highlight color for matched characters, active border, and recent indicator */
  accentColor?: string;
  /** Optional custom command registry */
  commands?: CommandPaletteItem[];
  /** Optional callback fired when a command is executed */
  onExecute?: (command: CommandPaletteItem) => void;
  /** Optional outer container className */
  className?: string;
}

export const DEFAULT_COMMANDS: CommandPaletteItem[] = [
  {
    id: 'cmd-deploy-edge',
    label: 'Deploy Edge Cluster',
    category: 'Deployment',
    shortcut: ['Cmd', 'D'],
    keywords: ['release', 'ship', 'production', 'rollout'],
    icon: 'zap',
  },
  {
    id: 'cmd-promote-canary',
    label: 'Promote Canary Build',
    category: 'Deployment',
    shortcut: ['Cmd', 'Shift', 'P'],
    keywords: ['canary', 'git', 'promote', 'pipeline'],
    icon: 'git',
  },
  {
    id: 'cmd-open-shell',
    label: 'Attach Runtime Shell',
    category: 'Workspace',
    shortcut: ['Cmd', 'J'],
    keywords: ['terminal', 'tty', 'console', 'cli'],
    icon: 'terminal',
  },
  {
    id: 'cmd-inspect-layers',
    label: 'Inspect Compositor Layers',
    category: 'Workspace',
    shortcut: ['Cmd', 'L'],
    keywords: ['scene', 'dom', 'render', 'tree'],
    icon: 'layers',
  },
  {
    id: 'cmd-tune-springs',
    label: 'Calibrate Spring Constants',
    category: 'Workspace',
    shortcut: ['Cmd', 'K'],
    keywords: ['physics', 'stiffness', 'damping', 'sliders'],
    icon: 'sliders',
  },
  {
    id: 'cmd-profile-kernel',
    label: 'Trace Kernel Frame Budget',
    category: 'Telemetry',
    shortcut: ['Cmd', 'P'],
    keywords: ['cpu', 'fps', 'profiler', 'latency'],
    icon: 'cpu',
  },
  {
    id: 'cmd-flush-cache',
    label: 'Purge Ring Buffer Cache',
    category: 'Telemetry',
    shortcut: ['Cmd', 'R'],
    keywords: ['reset', 'reload', 'flush', 'metrics'],
    icon: 'refresh',
  },
  {
    id: 'cmd-query-store',
    label: 'Inspect Snapshot Store',
    category: 'Telemetry',
    shortcut: ['Cmd', 'B'],
    keywords: ['database', 'state', 'storage'],
    icon: 'database',
  },
  {
    id: 'cmd-verify-enclave',
    label: 'Verify Enclave Attestation',
    category: 'System',
    shortcut: ['Cmd', 'E'],
    keywords: ['security', 'checksum', 'audit'],
    icon: 'shield',
  },
  {
    id: 'cmd-rotate-keys',
    label: 'Rotate Session Tokens',
    category: 'System',
    shortcut: ['Cmd', 'Shift', 'K'],
    keywords: ['auth', 'keys', 'lock', 'credentials'],
    icon: 'lock',
  },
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

function getReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function renderCommandIcon(icon: CommandPaletteItem['icon'], active: boolean, accentColor: string) {
  const props = {
    className: 'h-4 w-4 shrink-0 transition-colors duration-150',
    style: { color: active ? accentColor : '#9499A6' },
    strokeWidth: 1.5,
  };
  switch (icon) {
    case 'terminal':
      return <Terminal {...props} />;
    case 'git':
      return <GitBranch {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'cpu':
      return <Cpu {...props} />;
    case 'layers':
      return <Layers {...props} />;
    case 'sliders':
      return <Sliders {...props} />;
    case 'database':
      return <Database {...props} />;
    case 'shield':
      return <ShieldCheck {...props} />;
    case 'lock':
      return <Lock {...props} />;
    case 'refresh':
      return <RefreshCw {...props} />;
  }
}

interface FuzzyResult {
  matched: boolean;
  score: number;
  indices: Set<number>;
}

function fuzzyMatch(query: string, item: CommandPaletteItem): FuzzyResult {
  const q = query.trim().toLowerCase();
  if (!q) return { matched: true, score: 1, indices: new Set() };

  const labelLower = item.label.toLowerCase();
  const indices = new Set<number>();
  let qi = 0;
  let score = 0;
  let consecutive = 0;

  for (let i = 0; i < labelLower.length && qi < q.length; i++) {
    if (labelLower[i] === q[qi]) {
      indices.add(i);
      consecutive += 1;
      const isWordStart = i === 0 || labelLower[i - 1] === ' ';
      score += 10 + consecutive * 6 + (isWordStart ? 12 : 0);
      qi += 1;
    } else {
      consecutive = 0;
    }
  }

  if (qi === q.length) {
    return { matched: true, score, indices };
  }

  const hay = `${item.category} ${item.keywords.join(' ')}`.toLowerCase();
  if (hay.includes(q)) {
    return { matched: true, score: 5, indices: new Set() };
  }

  return { matched: false, score: 0, indices: new Set() };
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  placeholder = 'Search commands, workflows, or telemetry...',
  showShortcuts = true,
  accentColor = '#3B82F6',
  commands = DEFAULT_COMMANDS,
  onExecute,
  className = '',
}) => {
  const safeCommands = useMemo(
    () => (commands.length > 0 ? commands : DEFAULT_COMMANDS),
    [commands],
  );

  const [query, setQuery] = useState<string>('');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [recentExec, setRecentExec] = useState<{
    command: CommandPaletteItem;
    count: number;
    seq: number;
  } | null>(null);

  const listRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const highlightRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const rafIdRef = useRef<number>(0);
  const isReducedRef = useRef<boolean>(getReducedMotion());
  const hasMeasuredRef = useRef<boolean>(false);

  const springRef = useRef<{
    y: number;
    vy: number;
    ty: number;
    h: number;
    vh: number;
    th: number;
    visible: boolean;
  }>({
    y: 0,
    vy: 0,
    ty: 0,
    h: 38,
    vh: 0,
    th: 38,
    visible: false,
  });

  const filteredEntries = useMemo(() => {
    const scored = safeCommands
      .map((item) => ({ item, match: fuzzyMatch(query, item) }))
      .filter((entry) => entry.match.matched);

    if (query.trim().length > 0) {
      scored.sort((a, b) => b.match.score - a.match.score);
    }

    const grouped = new Map<string, { item: CommandPaletteItem; indices: Set<number> }[]>();
    for (const entry of scored) {
      const cat = entry.item.category;
      const bucket = grouped.get(cat);
      if (bucket) {
        bucket.push({ item: entry.item, indices: entry.match.indices });
      } else {
        grouped.set(cat, [{ item: entry.item, indices: entry.match.indices }]);
      }
    }

    const groups: {
      category: string;
      entries: { item: CommandPaletteItem; indices: Set<number>; flatIdx: number }[];
    }[] = [];
    const flat: CommandPaletteItem[] = [];

    grouped.forEach((entries, category) => {
      const mapped = entries.map((entry) => {
        const flatIdx = flat.length;
        flat.push(entry.item);
        return { ...entry, flatIdx };
      });
      groups.push({ category, entries: mapped });
    });

    return { groups, flat };
  }, [safeCommands, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const applyHighlightDom = useCallback(() => {
    const el = highlightRef.current;
    if (!el) return;
    const s = springRef.current;
    el.style.transform = `translate3d(0, ${s.y.toFixed(2)}px, 0)`;
    el.style.height = `${Math.max(0, s.h).toFixed(2)}px`;
    el.style.opacity = s.visible ? '1' : '0';
  }, []);

  const ensureLoop = useCallback(() => {
    if (rafIdRef.current !== 0) return;
    let lastTime = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafIdRef.current = window.requestAnimationFrame(tick);
        return;
      }

      if (lastTime === 0) lastTime = now;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const s = springRef.current;
      if (isReducedRef.current) {
        s.y = s.ty;
        s.h = s.th;
        s.vy = 0;
        s.vh = 0;
        applyHighlightDom();
        rafIdRef.current = 0;
        return;
      }

      if (!Number.isFinite(dt) || dt === 0) {
        rafIdRef.current = window.requestAnimationFrame(tick);
        return;
      }

      const subSteps = 2;
      const stepDt = dt / subSteps;

      for (let i = 0; i < subSteps; i++) {
        s.vy += ((s.ty - s.y) * 380 - s.vy * 32) * stepDt;
        s.y += s.vy * stepDt;

        s.vh += ((s.th - s.h) * 380 - s.vh * 32) * stepDt;
        s.h += s.vh * stepDt;
      }

      applyHighlightDom();

      const settled =
        Math.abs(s.ty - s.y) < 0.08 &&
        Math.abs(s.th - s.h) < 0.08 &&
        Math.abs(s.vy) < 0.25 &&
        Math.abs(s.vh) < 0.25;

      if (settled) {
        s.y = s.ty;
        s.h = s.th;
        s.vy = 0;
        s.vh = 0;
        applyHighlightDom();
        rafIdRef.current = 0;
        return;
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [applyHighlightDom]);

  const syncHighlightTarget = useCallback(
    (snap: boolean) => {
      const list = listRef.current;
      const btn = itemRefs.current[activeIndex];
      const s = springRef.current;

      if (!list || !btn || filteredEntries.flat.length === 0) {
        s.visible = false;
        applyHighlightDom();
        return;
      }

      const listRect = list.getBoundingClientRect();
      const btnRect = btn.getBoundingClientRect();
      s.ty = btnRect.top - listRect.top + list.scrollTop;
      s.th = btnRect.height;
      s.visible = true;

      if (snap || !hasMeasuredRef.current || isReducedRef.current) {
        hasMeasuredRef.current = true;
        s.y = s.ty;
        s.h = s.th;
        s.vy = 0;
        s.vh = 0;
        applyHighlightDom();
      } else {
        ensureLoop();
      }
    },
    [activeIndex, filteredEntries.flat.length, applyHighlightDom, ensureLoop],
  );

  useEffect(() => {
    syncHighlightTarget(false);
  }, [syncHighlightTarget, filteredEntries]);

  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => syncHighlightTarget(true));
    ro.observe(list);
    return () => ro.disconnect();
  }, [syncHighlightTarget]);

  useEffect(() => {
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (mql) {
      isReducedRef.current = mql.matches;
      const onChange = (e: MediaQueryListEvent) => {
        isReducedRef.current = e.matches;
        if (e.matches) syncHighlightTarget(true);
      };
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    return undefined;
  }, [syncHighlightTarget]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== 0) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
    };
  }, []);

  const executeCommand = useCallback(
    (cmd: CommandPaletteItem) => {
      setRecentExec((prev) => ({
        command: cmd,
        count: prev && prev.command.id === cmd.id ? prev.count + 1 : 1,
        seq: (prev?.seq ?? 0) + 1,
      }));
      onExecute?.(cmd);
    },
    [onExecute],
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const total = filteredEntries.flat.length;
    if (total === 0) {
      if (e.key === 'Escape') {
        setQuery('');
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (activeIndex + 1) % total;
      setActiveIndex(next);
      itemRefs.current[next]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const next = (activeIndex - 1 + total) % total;
      setActiveIndex(next);
      itemRefs.current[next]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredEntries.flat[activeIndex];
      if (target) executeCommand(target);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setQuery('');
      setActiveIndex(0);
    }
  };

  return (
    <div
      className={`w-full max-w-xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Search Input Header */}
      <div className="flex items-center gap-2.5 border-b border-[#1E2230] bg-[#12151E] px-3.5 py-2.5">
        <Search className="h-4 w-4 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="Command palette search"
          className="h-7 min-w-0 flex-1 bg-transparent text-[13px] text-[#ECEEF2] placeholder-[#636875] outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search query"
            className="rounded p-1 text-[#636875] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        )}
        <span className="hidden sm:inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6]">
          <Command className="h-2.5 w-2.5" strokeWidth={1.5} />
          <span>K</span>
        </span>
      </div>

      {/* Recent Command Banner */}
      <div className="flex items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0A0B0E] px-3.5 py-1.5">
        {recentExec ? (
          <div className="flex min-w-0 items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#22C55E]" strokeWidth={1.5} />
            <span className="truncate text-[11px] text-[#9499A6]">
              Dispatched{' '}
              <span className="font-medium text-[#ECEEF2]">{recentExec.command.label}</span>
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-[11px] text-[#636875]">
            <Terminal className="h-3 w-3" strokeWidth={1.5} />
            <span>Select a command or type to fuzzy filter</span>
          </div>
        )}

        <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#636875]">
          {recentExec
            ? `RUN #${recentExec.seq} (${recentExec.count}x)`
            : `${filteredEntries.flat.length} ACTIONS`}
        </span>
      </div>

      {/* Command Groups + Spring Active Highlight */}
      <div
        ref={listRef}
        role="listbox"
        aria-label="Available commands"
        className="relative max-h-[268px] overflow-y-auto p-2"
      >
        <div
          ref={highlightRef}
          aria-hidden="true"
          style={{
            top: 0,
            left: '8px',
            right: '8px',
            backgroundColor: '#161922',
            borderColor: hexToRgba(accentColor, 0.45),
            boxShadow: `inset 0 1px 0 rgba(255,255,255,0.04), 0 0 0 1px ${hexToRgba(accentColor, 0.14)}`,
          }}
          className="pointer-events-none absolute rounded-lg border"
        />

        {filteredEntries.groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <p className="text-[12.5px] font-medium text-[#ECEEF2]">No matching commands</p>
            <p className="mt-1 text-[11px] text-[#636875]">
              Press Escape or clear query to view all actions.
            </p>
          </div>
        ) : (
          filteredEntries.groups.map((group) => (
            <div key={group.category} className="mb-2 last:mb-0">
              <div className="px-2.5 pt-1 pb-1 font-mono text-[9.5px] font-medium tracking-wider text-[#636875] uppercase">
                {group.category}
              </div>

              {group.entries.map(({ item, indices, flatIdx }) => {
                const isActive = flatIdx === activeIndex;
                return (
                  <button
                    key={item.id}
                    ref={(el) => {
                      itemRefs.current[flatIdx] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveIndex(flatIdx)}
                    onClick={() => {
                      setActiveIndex(flatIdx);
                      executeCommand(item);
                    }}
                    className="relative z-10 flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left cursor-pointer"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {renderCommandIcon(item.icon, isActive, accentColor)}
                      <span
                        className={`truncate text-[12.5px] font-medium transition-colors ${
                          isActive ? 'text-[#ECEEF2]' : 'text-[#9499A6]'
                        }`}
                      >
                        {item.label.split('').map((ch, idx) =>
                          indices.has(idx) ? (
                            <span key={idx} style={{ color: accentColor }} className="font-semibold">
                              {ch}
                            </span>
                          ) : (
                            <React.Fragment key={idx}>{ch}</React.Fragment>
                          ),
                        )}
                      </span>
                    </div>

                    {showShortcuts && (
                      <div className="flex shrink-0 items-center gap-1">
                        {item.shortcut.map((key) => (
                          <kbd
                            key={key}
                            className="rounded border border-[#2A2F40] bg-[#0A0B0E] px-1.5 py-0.5 font-mono text-[9.5px] text-[#9499A6]"
                          >
                            {key}
                          </kbd>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ))
        )}
      </div>

      {/* Footer Hints */}
      <div className="flex items-center justify-between border-t border-[#1E2230] bg-[#0A0B0E] px-3.5 py-2 text-[10.5px] text-[#636875]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border border-[#2A2F40] bg-[#161922] px-1 font-mono text-[9.5px] text-[#9499A6]">
              Up/Dn
            </kbd>
            <span>Navigate</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <CornerDownLeft className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
            <span>Execute</span>
          </span>
        </div>
        <span className="font-mono text-[10px]">ESC Clear</span>
      </div>
    </div>
  );
};
