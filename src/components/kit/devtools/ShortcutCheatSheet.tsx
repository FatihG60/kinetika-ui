import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Laptop, Monitor } from 'lucide-react';

export type ShortcutOS = 'macos' | 'windows';
export type ShortcutCategory = 'navigation' | 'editing' | 'debug' | 'terminal';

export interface ShortcutSpec {
  id: string;
  title: string;
  description: string;
  category: ShortcutCategory;
  /** Canonical key tokens: 'mod', 'shift', 'alt', 'ctrl', or key character/label */
  keys: string[];
}

export interface ShortcutCheatSheetProps {
  /** Initial / controlled operating system legend mapping */
  defaultOs?: ShortcutOS;
  /** Initial / controlled active shortcut category filter */
  defaultCategory?: ShortcutCategory | 'all';
  /** Highlight matching 3D keycaps live from physical window keydown events */
  listenKeyboard?: boolean;
  /** Render denser 2-column matrix cards */
  compact?: boolean;
  /** Accent color for active keycaps and selected filters */
  accentColor?: string;
  /** Optional outer utility classes */
  className?: string;
}

export const DEFAULT_SHORTCUTS: ShortcutSpec[] = [
  {
    id: 'cmd-palette',
    title: 'Command Palette',
    description: 'Jump to files, symbols, or studio actions',
    category: 'navigation',
    keys: ['mod', 'K'],
  },
  {
    id: 'quick-open',
    title: 'Quick File Open',
    description: 'Fuzzy search workspace files by path',
    category: 'navigation',
    keys: ['mod', 'P'],
  },
  {
    id: 'toggle-sidebar',
    title: 'Toggle Explorer',
    description: 'Collapse or expand left project tree',
    category: 'navigation',
    keys: ['mod', 'B'],
  },
  {
    id: 'multi-cursor',
    title: 'Select Next Match',
    description: 'Add next occurrence to active multi-cursor',
    category: 'editing',
    keys: ['mod', 'D'],
  },
  {
    id: 'format-doc',
    title: 'Format Document',
    description: 'Apply deterministic AST code formatter',
    category: 'editing',
    keys: ['shift', 'alt', 'F'],
  },
  {
    id: 'toggle-comment',
    title: 'Toggle Line Comment',
    description: 'Comment or uncomment selected block',
    category: 'editing',
    keys: ['mod', '/'],
  },
  {
    id: 'start-debug',
    title: 'Continue / Start Debug',
    description: 'Launch attached runtime or resume breakpoint',
    category: 'debug',
    keys: ['F5'],
  },
  {
    id: 'step-over',
    title: 'Step Over Call',
    description: 'Advance execution across current stack frame',
    category: 'debug',
    keys: ['F10'],
  },
  {
    id: 'toggle-terminal',
    title: 'Toggle Integrated Shell',
    description: 'Show or hide bottom interactive terminal drawer',
    category: 'terminal',
    keys: ['ctrl', '`'],
  },
  {
    id: 'clear-terminal',
    title: 'Clear Terminal Buffer',
    description: 'Flush active PTY output scrollback',
    category: 'terminal',
    keys: ['mod', 'L'],
  },
];

const CATEGORIES: { id: ShortcutCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'navigation', label: 'Navigation' },
  { id: 'editing', label: 'Editing' },
  { id: 'debug', label: 'Debug' },
  { id: 'terminal', label: 'Terminal' },
];

function mapKeyboardEventTokens(e: KeyboardEvent, os: ShortcutOS): string[] {
  const tokens: string[] = [];
  if (os === 'macos') {
    if (e.metaKey || e.key === 'Meta') tokens.push('mod');
    if (e.ctrlKey || e.key === 'Control') tokens.push('ctrl');
  } else {
    if (e.ctrlKey || e.key === 'Control') {
      tokens.push('mod');
      tokens.push('ctrl');
    }
  }
  if (e.shiftKey || e.key === 'Shift') tokens.push('shift');
  if (e.altKey || e.key === 'Alt') tokens.push('alt');

  const key = e.key;
  if (key === '/' || e.code === 'Slash') tokens.push('/');
  else if (key === '`' || e.code === 'Backquote') tokens.push('`');
  else if (/^F\d{1,2}$/i.test(key)) tokens.push(key.toUpperCase());
  else if (/^[a-zA-Z]$/.test(key)) tokens.push(key.toUpperCase());
  else if (key === 'Enter') tokens.push('Enter');
  else if (key === 'Escape') tokens.push('Esc');

  return tokens;
}

function formatKeyLabel(token: string, os: ShortcutOS): string {
  switch (token) {
    case 'mod':
      return os === 'macos' ? 'Cmd' : 'Ctrl';
    case 'alt':
      return os === 'macos' ? 'Opt' : 'Alt';
    case 'shift':
      return 'Shift';
    case 'ctrl':
      return 'Ctrl';
    case 'Enter':
      return os === 'macos' ? 'Return' : 'Enter';
    default:
      return token;
  }
}

export const ShortcutCheatSheet: React.FC<ShortcutCheatSheetProps> = ({
  defaultOs = 'macos',
  defaultCategory = 'all',
  listenKeyboard = true,
  compact = false,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const [os, setOs] = useState<ShortcutOS>(defaultOs);
  const [category, setCategory] = useState<ShortcutCategory | 'all'>(defaultCategory);
  const [liveTokens, setLiveTokens] = useState<string[]>([]);
  const [simulatedTokens, setSimulatedTokens] = useState<string[]>([]);
  const [lastTriggeredId, setLastTriggeredId] = useState<string | null>(null);
  const simTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setOs(defaultOs);
  }, [defaultOs]);

  useEffect(() => {
    setCategory(defaultCategory);
  }, [defaultCategory]);

  useEffect(() => {
    return () => {
      if (simTimerRef.current !== null) {
        window.clearTimeout(simTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!listenKeyboard || typeof window === 'undefined') {
      setLiveTokens([]);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const next = mapKeyboardEventTokens(e, os);
      setLiveTokens(next);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const next = mapKeyboardEventTokens(e, os);
      // Keep modifier keys if still held; clear released character keys
      const heldOnly = next.filter((t) => t === 'mod' || t === 'ctrl' || t === 'shift' || t === 'alt');
      setLiveTokens(heldOnly);
    };

    const handleBlur = () => setLiveTokens([]);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [listenKeyboard, os]);

  const activeTokenSet = useMemo(
    () => new Set([...liveTokens, ...simulatedTokens]),
    [liveTokens, simulatedTokens],
  );

  const visibleShortcuts = useMemo(() => {
    if (category === 'all') return DEFAULT_SHORTCUTS;
    return DEFAULT_SHORTCUTS.filter((s) => s.category === category);
  }, [category]);

  const triggerShortcutPreview = useCallback((spec: ShortcutSpec) => {
    setSimulatedTokens(spec.keys);
    setLastTriggeredId(spec.id);
    if (simTimerRef.current !== null) {
      window.clearTimeout(simTimerRef.current);
    }
    simTimerRef.current = window.setTimeout(() => {
      setSimulatedTokens([]);
    }, 320);
  }, []);

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Header + OS Switch */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1E2230] bg-[#161922] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Keyboard className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="text-[12.5px] font-semibold text-[#ECEEF2]">Shortcut Keycap Matrix</span>
        </div>

        <div className="flex items-center gap-2">
          {listenKeyboard && (
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded border border-[#2A2F40] bg-[#0F1117] px-2 py-0.5 font-mono text-[10px] text-[#9499A6]">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: liveTokens.length > 0 ? accentColor : '#22C55E' }}
              />
              <span>{liveTokens.length > 0 ? `LIVE: ${liveTokens.join('+')}` : 'KEY LISTENER ON'}</span>
            </span>
          )}

          {/* macOS / Windows Toggle */}
          <div className="inline-flex h-7 items-center rounded border border-[#2A2F40] bg-[#0A0B0E] p-0.5">
            <button
              type="button"
              onClick={() => setOs('macos')}
              className={`inline-flex h-full items-center gap-1 rounded-[4px] px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                os === 'macos'
                  ? 'bg-[#1E2230] text-[#ECEEF2]'
                  : 'text-[#636875] hover:text-[#9499A6]'
              }`}
            >
              <Laptop className="h-3 w-3" strokeWidth={1.6} />
              <span>macOS</span>
            </button>
            <button
              type="button"
              onClick={() => setOs('windows')}
              className={`inline-flex h-full items-center gap-1 rounded-[4px] px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                os === 'windows'
                  ? 'bg-[#1E2230] text-[#ECEEF2]'
                  : 'text-[#636875] hover:text-[#9499A6]'
              }`}
            >
              <Monitor className="h-3 w-3" strokeWidth={1.6} />
              <span>Windows</span>
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0C0E14] px-4 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
        <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
          {visibleShortcuts.length} bindings
        </span>
      </div>

      {/* Tactile 3D Keycap Matrix */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          compact ? 'gap-2 p-3' : 'gap-2.5 p-4'
        } bg-[#0A0B0E]`}
      >
        {visibleShortcuts.map((spec) => {
          const allMatched = spec.keys.every((k) => activeTokenSet.has(k));
          const anyMatched = spec.keys.some((k) => activeTokenSet.has(k));
          const isTriggered = lastTriggeredId === spec.id && simulatedTokens.length > 0;

          return (
            <button
              key={spec.id}
              type="button"
              onClick={() => triggerShortcutPreview(spec)}
              className={`group flex items-center justify-between gap-3 rounded-lg border text-left transition-all cursor-pointer ${
                compact ? 'px-3 py-2' : 'px-3.5 py-2.5'
              } ${
                allMatched || isTriggered
                  ? 'bg-[#161922]'
                  : anyMatched
                    ? 'border-[#2A2F40] bg-[#12151E]'
                    : 'border-[#1E2230] bg-[#0F1117] hover:border-[#2A2F40] hover:bg-[#131620]'
              }`}
              style={{
                borderColor: allMatched || isTriggered ? accentColor : undefined,
                boxShadow: allMatched || isTriggered ? `0 0 0 1px ${accentColor}33` : undefined,
              }}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[12px] font-medium text-[#ECEEF2]">
                    {spec.title}
                  </span>
                </div>
                {!compact && (
                  <p className="mt-0.5 truncate text-[10.5px] text-[#636875]">{spec.description}</p>
                )}
              </div>

              {/* 3D Tactile Keycaps */}
              <div className="flex shrink-0 items-center gap-1.5">
                {spec.keys.map((token, idx) => {
                  const pressed = activeTokenSet.has(token);
                  const label = formatKeyLabel(token, os);
                  return (
                    <React.Fragment key={`${spec.id}-${token}-${idx}`}>
                      {idx > 0 && <span className="font-mono text-[10px] text-[#636875]">+</span>}
                      <kbd
                        className="relative inline-flex min-w-[28px] items-center justify-center rounded-[6px] border px-2 py-1 font-mono text-[10.5px] font-semibold select-none transition-transform duration-100"
                        style={{
                          transform: pressed ? 'translateY(2px)' : 'translateY(0px)',
                          background: pressed
                            ? `linear-gradient(180deg, ${accentColor}35 0%, #161922 100%)`
                            : 'linear-gradient(180deg, #212636 0%, #161922 100%)',
                          borderColor: pressed ? accentColor : '#2E3448',
                          color: pressed ? '#FFFFFF' : '#ECEEF2',
                          boxShadow: pressed
                            ? `0 1px 0 #08090D, inset 0 1px 0 ${accentColor}55`
                            : '0 3px 0 #090B10, 0 4px 6px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
                        }}
                      >
                        {label}
                      </kbd>
                    </React.Fragment>
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
