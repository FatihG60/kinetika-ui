import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, GitCommit, Minus, Plus, Sparkles, Wrench, Zap } from 'lucide-react';

export type ChangelogCategory = 'Feature' | 'Perf' | 'Fix';
export type ChangelogFilter = 'All' | ChangelogCategory;

export interface ChangelogDiffLine {
  type: 'add' | 'remove' | 'meta';
  text: string;
}

export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  summary: string;
  category: ChangelogCategory;
  commitSha: string;
  highlights: string[];
  diffLines: ChangelogDiffLine[];
}

export interface ChangelogTimelineProps {
  /** Ordered product release records displayed along the vertical timeline rail */
  entries?: ChangelogEntry[];
  /** Toggles visibility of the category filter pill bar */
  showFilters?: boolean;
  /** Controls whether release detail diffs expand initially on mount/change */
  defaultExpanded?: boolean;
  /** Primary accent color used for version nodes, active pill, and rail highlights */
  accentColor?: string;
  /** Optional outer container className */
  className?: string;
}

export const DEFAULT_CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    version: 'v5.0',
    date: '2026-11-18',
    title: 'Operate-Mode Engine & Zero-Copy Spring Runtime',
    summary:
      'Introduced the deterministic Hooke spring kernel with automatic document-visibility suspension and React 19 strict ref invariants.',
    category: 'Feature',
    commitSha: '9f4c2a1',
    highlights: [
      'Deterministic dt clamping capped at 50ms per frame tick',
      'Unified cursor spotlight tracking without per-frame React renders',
      'Container-query responsive marketing and dataviz blocks',
    ],
    diffLines: [
      { type: 'meta', text: '@@ -18,4 +18,6 @@ src/runtime/springKernel.ts' },
      { type: 'remove', text: 'const dt = (now - prev) / 1000;' },
      { type: 'add', text: 'const dt = Math.max(0, Math.min((now - prev) / 1000, 0.05));' },
      { type: 'add', text: 'if (document.hidden || !Number.isFinite(dt)) return;' },
    ],
  },
  {
    version: 'v4.0',
    date: '2026-09-29',
    title: 'GPU Composited Shader Passes & DPR Budget Cap',
    summary:
      'Reduced offscreen canvas overdraw by 64% on high-DPI Retina displays and migrated border sheens to pure transform/opacity compositing.',
    category: 'Perf',
    commitSha: '4d81e7b',
    highlights: [
      'Enforced Math.min(window.devicePixelRatio, 2) ceiling on all surfaces',
      'Replaced layout-thrashing width transitions with GPU translate3d',
      'Added Canvas 2D fallback path when WebGL context allocation fails',
    ],
    diffLines: [
      { type: 'meta', text: '@@ -42,3 +42,4 @@ src/webgl/shaderUtils.ts' },
      { type: 'remove', text: 'const dpr = window.devicePixelRatio || 1;' },
      { type: 'add', text: 'const dpr = Math.min(window.devicePixelRatio || 1, 2);' },
    ],
  },
  {
    version: 'v3.2',
    date: '2026-08-12',
    title: 'StrictMode Purity & Pointer Capture Boundary Guard',
    summary:
      'Resolved duplicate timer scheduling under React StrictMode double-invocation and guarded pointer capture loss across nested containers.',
    category: 'Fix',
    commitSha: 'c209b3e',
    highlights: [
      'Eliminated side effects inside functional setState updaters',
      'Fixed ResizeObserver disconnect race on rapid route transitions',
      'Normalized reduced-motion media listener cleanup on unmount',
    ],
    diffLines: [
      { type: 'meta', text: '@@ -74,4 +74,5 @@ src/hooks/useViewportMeasure.ts' },
      { type: 'remove', text: 'window.addEventListener("resize", updateBounds);' },
      { type: 'add', text: 'const observer = new ResizeObserver(updateBounds);' },
      { type: 'add', text: 'return () => observer.disconnect();' },
    ],
  },
];

const FILTERS: ChangelogFilter[] = ['All', 'Feature', 'Perf', 'Fix'];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return `rgba(59, 130, 246, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface CollapsibleDiffPanelProps {
  expanded: boolean;
  entry: ChangelogEntry;
  accentColor: string;
}

const CollapsibleDiffPanel: React.FC<CollapsibleDiffPanelProps> = ({
  expanded,
  entry,
  accentColor,
}) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const animStateRef = useRef<{ h: number; v: number }>({ h: 0, v: 0 });
  const initializedRef = useRef<boolean>(false);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return undefined;

    const getTargetHeight = () => (expanded ? inner.scrollHeight : 0);

    if (!initializedRef.current) {
      initializedRef.current = true;
      const initialH = getTargetHeight();
      animStateRef.current = { h: initialH, v: 0 };
      outer.style.height = expanded ? 'auto' : '0px';
      outer.style.opacity = expanded ? '1' : '0';
      return undefined;
    }

    if (prefersReducedMotion()) {
      const targetH = getTargetHeight();
      animStateRef.current = { h: targetH, v: 0 };
      outer.style.height = expanded ? 'auto' : '0px';
      outer.style.opacity = expanded ? '1' : '0';
      return undefined;
    }

    // Measure current rendered height before animating from 'auto'
    if (outer.style.height === 'auto') {
      animStateRef.current.h = outer.getBoundingClientRect().height;
    }

    let rafId = 0;
    let lastTime = 0;
    const stiffness = 260;
    const damping = 28;

    const step = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafId = requestAnimationFrame(step);
        return;
      }
      if (lastTime === 0) {
        lastTime = now;
        rafId = requestAnimationFrame(step);
        return;
      }
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const targetH = getTargetHeight();
      const s = animStateRef.current;
      const force = (targetH - s.h) * stiffness;
      s.v = (s.v + force * dt) * Math.exp(-damping * dt * 0.45);
      s.h = Math.max(0, s.h + s.v * dt);

      outer.style.height = `${s.h.toFixed(2)}px`;
      const ratio = targetH > 0 ? Math.min(1, s.h / targetH) : s.h > 4 ? 0.5 : 0;
      outer.style.opacity = (expanded ? Math.max(0.15, ratio) : ratio).toFixed(3);

      if (Math.abs(targetH - s.h) < 0.5 && Math.abs(s.v) < 1) {
        s.h = targetH;
        s.v = 0;
        outer.style.height = expanded ? 'auto' : '0px';
        outer.style.opacity = expanded ? '1' : '0';
        return;
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [expanded]);

  return (
    <div
      ref={outerRef}
      className="overflow-hidden"
      aria-hidden={!expanded}
    >
      <div ref={innerRef} className="pt-3.5">
        {/* Highlights */}
        <ul className="space-y-1.5 border-t border-[#1E2230] pt-3">
          {entry.highlights.map((item) => (
            <li key={item} className="flex items-start gap-2 text-[12px] text-[#9499A6]">
              <span
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: accentColor }}
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        {/* Monospace Release Diff */}
        <div className="mt-3 overflow-x-auto rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-2.5 font-mono text-[11px] leading-relaxed">
          {entry.diffLines.map((line, idx) => {
            if (line.type === 'meta') {
              return (
                <div key={`diff-${idx}`} className="text-[#636875]">
                  {line.text}
                </div>
              );
            }
            const isAdd = line.type === 'add';
            return (
              <div
                key={`diff-${idx}`}
                className={`flex items-center gap-2 rounded px-1.5 py-0.5 ${
                  isAdd ? 'bg-[#22C55E]/10 text-[#ECEEF2]' : 'bg-[#EF4444]/10 text-[#9499A6]'
                }`}
              >
                {isAdd ? (
                  <Plus className="h-3 w-3 shrink-0 text-[#22C55E]" strokeWidth={1.75} />
                ) : (
                  <Minus className="h-3 w-3 shrink-0 text-[#EF4444]" strokeWidth={1.75} />
                )}
                <span className="whitespace-pre">{line.text}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const ChangelogTimeline: React.FC<ChangelogTimelineProps> = ({
  entries = DEFAULT_CHANGELOG_ENTRIES,
  showFilters = true,
  defaultExpanded = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeEntries = useMemo(
    () => (entries.length > 0 ? entries : DEFAULT_CHANGELOG_ENTRIES),
    [entries],
  );

  const [activeFilter, setActiveFilter] = useState<ChangelogFilter>('All');
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    safeEntries.forEach((e, idx) => {
      initial[e.version] = defaultExpanded ? idx === 0 || defaultExpanded : false;
    });
    return initial;
  });

  useEffect(() => {
    setExpandedMap(() => {
      const next: Record<string, boolean> = {};
      safeEntries.forEach((e) => {
        next[e.version] = defaultExpanded;
      });
      return next;
    });
  }, [defaultExpanded, safeEntries]);

  const visibleEntries = useMemo(() => {
    if (!showFilters || activeFilter === 'All') return safeEntries;
    return safeEntries.filter((e) => e.category === activeFilter);
  }, [safeEntries, activeFilter, showFilters]);

  const counts = useMemo(() => {
    const map: Record<ChangelogFilter, number> = {
      All: safeEntries.length,
      Feature: 0,
      Perf: 0,
      Fix: 0,
    };
    safeEntries.forEach((e) => {
      map[e.category] += 1;
    });
    return map;
  }, [safeEntries]);

  const renderCategoryIcon = (cat: ChangelogCategory) => {
    if (cat === 'Feature') {
      return <Sparkles className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />;
    }
    if (cat === 'Perf') {
      return <Zap className="h-3 w-3 text-[#22C55E]" strokeWidth={1.5} />;
    }
    return <Wrench className="h-3 w-3 text-[#F59E0B]" strokeWidth={1.5} />;
  };

  return (
    <section
      className={`@container w-full rounded-xl border border-[#1E2230] bg-[#0A0B0E] p-5 @[640px]:p-6 ${className}`}
    >
      {/* Top Bar */}
      <div className="flex flex-col gap-3.5 border-b border-[#1E2230] pb-4 @[640px]:flex-row @[640px]:items-center @[640px]:justify-between">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-wider text-[#636875]">
            <GitCommit className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
            <span>Release Ledger</span>
          </div>
          <h2 className="mt-1 text-[18px] font-semibold tracking-tight text-[#ECEEF2]">
            Engine Changelog &amp; Diff History
          </h2>
        </div>

        {showFilters && (
          <div
            role="tablist"
            aria-label="Filter changelog releases"
            className="flex flex-wrap items-center gap-1 rounded-lg border border-[#2A2F40] bg-[#0F1117] p-1"
          >
            {FILTERS.map((filter) => {
              const active = activeFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveFilter(filter)}
                  className="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? '#161922' : 'transparent',
                    color: active ? '#ECEEF2' : '#9499A6',
                    boxShadow: active ? `inset 0 0 0 1px ${hexToRgba(accentColor, 0.45)}` : 'none',
                  }}
                >
                  <span>{filter}</span>
                  <span className="font-mono text-[10px] tabular-nums text-[#636875]">
                    {counts[filter]}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Vertical Timeline */}
      <div className="relative mt-5 pl-6 @[600px]:pl-28">
        {/* Continuous Hairline Rail */}
        <div
          aria-hidden="true"
          className="absolute top-2 bottom-2 left-[11px] w-px bg-[#1E2230] @[600px]:left-[99px]"
        />

        <div className="space-y-4">
          {visibleEntries.map((entry, idx) => {
            const isExpanded = Boolean(expandedMap[entry.version]);
            const isLatest = idx === 0 && activeFilter === 'All';

            return (
              <div key={entry.version} className="relative">
                {/* Desktop Left Rail Version Tag */}
                <div className="hidden @[600px]:flex @[600px]:absolute @[600px]:-left-28 @[600px]:top-3 @[600px]:w-20 @[600px]:flex-col @[600px]:items-end @[600px]:text-right">
                  <span
                    className="font-mono text-[12px] font-semibold tabular-nums"
                    style={{ color: isLatest ? accentColor : '#ECEEF2' }}
                  >
                    {entry.version}
                  </span>
                  <span className="mt-0.5 font-mono text-[10px] tabular-nums text-[#636875]">
                    {entry.date}
                  </span>
                </div>

                {/* Rail Node Dot */}
                <span
                  aria-hidden="true"
                  className="absolute -left-[18px] top-4 flex h-3.5 w-3.5 items-center justify-center rounded-full border bg-[#0A0B0E] @[600px]:-left-[20px]"
                  style={{
                    borderColor: isLatest || isExpanded ? accentColor : '#2A2F40',
                  }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: isLatest || isExpanded ? accentColor : '#636875',
                    }}
                  />
                </span>

                {/* Release Card */}
                <div
                  className="rounded-xl border bg-[#0F1117] p-4 transition-colors"
                  style={{
                    borderColor: isExpanded ? hexToRgba(accentColor, 0.4) : '#1E2230',
                  }}
                >
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() =>
                      setExpandedMap((prev) => ({
                        ...prev,
                        [entry.version]: !prev[entry.version],
                      }))
                    }
                    className="flex w-full items-start justify-between gap-3 text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[#ECEEF2] @[600px]:hidden">
                          {entry.version}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] text-[#ECEEF2]">
                          {renderCategoryIcon(entry.category)}
                          <span>{entry.category}</span>
                        </span>
                        <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
                          {entry.commitSha}
                        </span>
                        <span className="font-mono text-[10px] tabular-nums text-[#636875] @[600px]:hidden">
                          {entry.date}
                        </span>
                      </div>

                      <h3 className="mt-2 text-[14px] font-semibold text-[#ECEEF2]">
                        {entry.title}
                      </h3>
                      <p className="mt-1 text-[12px] leading-relaxed text-[#9499A6]">
                        {entry.summary}
                      </p>
                    </div>

                    <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6]">
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : 'rotate-0'
                        }`}
                        strokeWidth={1.5}
                      />
                    </span>
                  </button>

                  <CollapsibleDiffPanel
                    expanded={isExpanded}
                    entry={entry}
                    accentColor={accentColor}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
