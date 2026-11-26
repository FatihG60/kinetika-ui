import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Hash, Plus, RotateCcw, Tag, X } from 'lucide-react';

export interface TagTokenInputProps {
  /** Maximum permitted tag tokens */
  maxTags?: number;
  /** Permits identical tag tokens to be added more than once */
  allowDuplicates?: boolean;
  /** Accent color for active chip border, suggestion highlight, and focus glow */
  accentColor?: string;
  /** Initial tag tokens populated on mount */
  initialTags?: string[];
  /** Autocomplete suggestion pool */
  suggestions?: string[];
  /** Optional callback fired whenever the tag list mutates */
  onChange?: (tags: string[]) => void;
  /** Optional outer container className */
  className?: string;
}

interface TagEntry {
  id: number;
  label: string;
}

export const DEFAULT_TAG_SUGGESTIONS: string[] = [
  'typescript',
  'react-19',
  'physics',
  'webgl',
  'zero-deps',
  'tailwind',
  'telemetry',
  'accessibility',
  'svg-vector',
  'strict-mode',
  'edge-cache',
  'composited',
];

const QUICK_PRESET_TAGS = ['webgl', 'telemetry', 'zero-deps', 'strict-mode'];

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

export const TagTokenInput: React.FC<TagTokenInputProps> = ({
  maxTags = 6,
  allowDuplicates = false,
  accentColor = '#3B82F6',
  initialTags = ['react-19', 'physics', 'typescript'],
  suggestions = DEFAULT_TAG_SUGGESTIONS,
  onChange,
  className = '',
}) => {
  const safeMaxTags = Math.max(1, Math.round(Number.isFinite(maxTags) ? maxTags : 6));
  const nextIdRef = useRef<number>(1);

  const [tags, setTags] = useState<TagEntry[]>(() =>
    initialTags.slice(0, safeMaxTags).map((label) => ({
      id: nextIdRef.current++,
      label,
    })),
  );

  useEffect(() => {
    setTags((prev) => (prev.length > safeMaxTags ? prev.slice(0, safeMaxTags) : prev));
  }, [safeMaxTags]);
  const [inputValue, setInputValue] = useState<string>('');
  const [focused, setFocused] = useState<boolean>(false);
  const [highlightIdx, setHighlightIdx] = useState<number>(0);
  const [conflictTag, setConflictTag] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const rafIdRef = useRef<number>(0);
  const timersRef = useRef<Set<number>>(new Set());
  const isReducedRef = useRef<boolean>(getReducedMotion());

  const shakeRef = useRef<{ x: number; vx: number }>({ x: 0, vx: 0 });

  const ensureShakeLoop = useCallback(() => {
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

      const s = shakeRef.current;
      if (isReducedRef.current) {
        s.x = 0;
        s.vx = 0;
        if (shellRef.current) shellRef.current.style.transform = 'translate3d(0, 0, 0)';
        rafIdRef.current = 0;
        return;
      }

      if (!Number.isFinite(dt) || dt === 0) {
        rafIdRef.current = window.requestAnimationFrame(tick);
        return;
      }

      const subSteps = 2;
      const h = dt / subSteps;
      for (let i = 0; i < subSteps; i++) {
        s.vx += ((0 - s.x) * 760 - s.vx * 16) * h;
        s.x += s.vx * h;
      }

      if (shellRef.current) {
        shellRef.current.style.transform = `translate3d(${s.x.toFixed(2)}px, 0, 0)`;
      }

      if (Math.abs(s.x) < 0.08 && Math.abs(s.vx) < 0.4) {
        s.x = 0;
        s.vx = 0;
        if (shellRef.current) shellRef.current.style.transform = 'translate3d(0, 0, 0)';
        rafIdRef.current = 0;
        return;
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, []);

  const triggerRejection = useCallback(
    (msg: string, duplicateValue: string | null) => {
      setFeedbackMsg(msg);
      setConflictTag(duplicateValue);
      if (!isReducedRef.current) {
        shakeRef.current.vx = 480;
        ensureShakeLoop();
      }
      const tid = window.setTimeout(() => {
        timersRef.current.delete(tid);
        setConflictTag(null);
        setFeedbackMsg(null);
      }, 1500);
      timersRef.current.add(tid);
    },
    [ensureShakeLoop],
  );

  useEffect(() => {
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (mql) {
      isReducedRef.current = mql.matches;
      const onChange = (e: MediaQueryListEvent) => {
        isReducedRef.current = e.matches;
      };
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    return undefined;
  }, []);

  useEffect(() => {
    const activeTimers = timersRef.current;
    return () => {
      if (rafIdRef.current !== 0) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
      activeTimers.forEach((id) => window.clearTimeout(id));
      activeTimers.clear();
    };
  }, []);

  const filteredSuggestions = useMemo(() => {
    const q = inputValue.trim().toLowerCase();
    const existingSet = new Set(tags.map((t) => t.label.toLowerCase()));

    return suggestions
      .filter((s) => {
        const lower = s.toLowerCase();
        if (!allowDuplicates && existingSet.has(lower)) return false;
        if (!q) return true;
        return lower.includes(q);
      })
      .slice(0, 5);
  }, [inputValue, suggestions, tags, allowDuplicates]);

  useEffect(() => {
    setHighlightIdx(0);
  }, [filteredSuggestions.length, inputValue]);

  const addToken = useCallback(
    (raw: string) => {
      const normalized = raw.trim().replace(/,$/, '').toLowerCase();
      if (!normalized) return;

      if (tags.length >= safeMaxTags) {
        triggerRejection(`Max tag cap reached (${safeMaxTags}/${safeMaxTags})`, null);
        return;
      }

      if (!allowDuplicates && tags.some((t) => t.label.toLowerCase() === normalized)) {
        triggerRejection(`Duplicate blocked: "${normalized}"`, normalized);
        return;
      }

      const next = [...tags, { id: nextIdRef.current++, label: normalized }];
      setTags(next);
      setInputValue('');
      setConflictTag(null);
      setFeedbackMsg(null);
      onChange?.(next.map((t) => t.label));
    },
    [tags, safeMaxTags, allowDuplicates, triggerRejection, onChange],
  );

  const removeToken = useCallback(
    (id: number) => {
      const next = tags.filter((t) => t.id !== id);
      setTags(next);
      setConflictTag(null);
      setFeedbackMsg(null);
      onChange?.(next.map((t) => t.label));
    },
    [tags, onChange],
  );

  const clearAllTokens = () => {
    setTags([]);
    setInputValue('');
    setConflictTag(null);
    setFeedbackMsg(null);
    onChange?.([]);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && inputValue === '' && tags.length > 0) {
      e.preventDefault();
      const last = tags[tags.length - 1];
      removeToken(last.id);
      return;
    }

    if (e.key === 'ArrowDown' && filteredSuggestions.length > 0) {
      e.preventDefault();
      setHighlightIdx((prev) => (prev + 1) % filteredSuggestions.length);
      return;
    }

    if (e.key === 'ArrowUp' && filteredSuggestions.length > 0) {
      e.preventDefault();
      setHighlightIdx((prev) => (prev - 1 + filteredSuggestions.length) % filteredSuggestions.length);
      return;
    }

    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (inputValue.trim().length > 0) {
        addToken(inputValue);
      } else if (focused && filteredSuggestions[highlightIdx]) {
        addToken(filteredSuggestions[highlightIdx]);
      }
      return;
    }

    if (e.key === 'Escape') {
      setFocused(false);
      inputRef.current?.blur();
    }
  };

  const atCapacity = tags.length >= safeMaxTags;

  return (
    <div
      className={`w-full max-w-xl rounded-xl border border-[#1E2230] bg-[#0F1117] p-5 shadow-2xl ${className}`}
    >
      <style>{`
        @keyframes kinetika-tag-pop {
          0% { transform: scale(0.84); opacity: 0.25; }
          100% { transform: scale(1); opacity: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          .kinetika-tag-chip { animation: none !important; }
        }
      `}</style>

      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]">
            <Tag className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
          </span>
          <div>
            <div className="text-[12.5px] font-medium text-[#ECEEF2]">Capability Tags</div>
            <div className="font-mono text-[10px] text-[#636875]">
              {allowDuplicates ? 'DUPLICATES ALLOWED' : 'UNIQUE GUARD ACTIVE'}
            </div>
          </div>
        </div>

        <span
          style={
            atCapacity
              ? { borderColor: 'rgba(239, 68, 68, 0.5)', color: '#EF4444' }
              : undefined
          }
          className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#9499A6]"
        >
          {tags.length} / {safeMaxTags}
        </span>
      </div>

      {/* Token Input Box */}
      <div className="relative mt-3.5">
        <div
          ref={shellRef}
          onClick={() => inputRef.current?.focus()}
          style={{
            borderColor: conflictTag || feedbackMsg
              ? 'rgba(239, 68, 68, 0.7)'
              : focused
                ? accentColor
                : '#2A2F40',
            boxShadow: focused ? `0 0 0 3px ${hexToRgba(accentColor, 0.16)}` : 'none',
          }}
          className="flex min-h-[48px] flex-wrap items-center gap-1.5 rounded-lg border bg-[#0A0B0E] px-2.5 py-2 transition-[border-color,box-shadow] duration-150 cursor-text"
        >
          {tags.map((tag) => {
            const isConflict =
              conflictTag !== null && tag.label.toLowerCase() === conflictTag.toLowerCase();
            return (
              <span
                key={tag.id}
                style={{
                  borderColor: isConflict
                    ? '#EF4444'
                    : hexToRgba(accentColor, 0.4),
                  backgroundColor: isConflict
                    ? 'rgba(239, 68, 68, 0.14)'
                    : '#161922',
                  animation: 'kinetika-tag-pop 200ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                }}
                className="kinetika-tag-chip inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] text-[#ECEEF2]"
              >
                <Hash
                  className="h-3 w-3 shrink-0"
                  style={{ color: isConflict ? '#EF4444' : accentColor }}
                  strokeWidth={1.5}
                />
                <span>{tag.label}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeToken(tag.id);
                  }}
                  aria-label={`Remove tag ${tag.label}`}
                  className="rounded p-0.5 text-[#636875] transition-colors hover:bg-[#2A2F40] hover:text-[#ECEEF2] cursor-pointer"
                >
                  <X className="h-3 w-3" strokeWidth={1.75} />
                </button>
              </span>
            );
          })}

          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              atCapacity
                ? `Limit ${safeMaxTags} reached (Backspace removes)`
                : 'Add tag or pick suggestion...'
            }
            aria-label="Add capability tag"
            className="min-w-[130px] flex-1 bg-transparent px-1 py-1 text-[12.5px] text-[#ECEEF2] placeholder-[#636875] outline-none"
          />
        </div>

        {/* Autocomplete Dropdown */}
        {focused && filteredSuggestions.length > 0 && !atCapacity && (
          <div
            role="listbox"
            aria-label="Suggested tags"
            className="mt-1.5 overflow-hidden rounded-lg border border-[#2A2F40] bg-[#12151E] p-1 shadow-xl"
          >
            {filteredSuggestions.map((sug, idx) => {
              const isHighlighted = idx === highlightIdx;
              return (
                <button
                  key={sug}
                  type="button"
                  role="option"
                  aria-selected={isHighlighted}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    addToken(sug);
                  }}
                  onMouseEnter={() => setHighlightIdx(idx)}
                  style={
                    isHighlighted
                      ? { backgroundColor: hexToRgba(accentColor, 0.16) }
                      : undefined
                  }
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left font-mono text-[11.5px] text-[#ECEEF2] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Hash className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
                    <span>{sug}</span>
                  </span>
                  <span className="text-[10px] text-[#636875]">Insert</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Validation Status or Quick Preset Chips */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {QUICK_PRESET_TAGS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => addToken(preset)}
              className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#3B82F6]/60 hover:text-[#ECEEF2] cursor-pointer"
            >
              <Plus className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
              <span>{preset}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={clearAllTokens}
          aria-label="Clear all tags"
          className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 text-[11px] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
          <span>Clear</span>
        </button>
      </div>

      {feedbackMsg && (
        <div className="mt-2.5 flex items-center gap-1.5 text-[11.5px] text-[#EF4444]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
          <span>{feedbackMsg}</span>
        </div>
      )}
    </div>
  );
};
