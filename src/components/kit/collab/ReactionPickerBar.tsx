import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Eye,
  Flame,
  Heart,
  Plus,
  Rocket,
  Sparkles,
  Star,
  ThumbsUp,
  Zap,
} from 'lucide-react';

export type ReactionIconKey =
  | 'thumbs-up'
  | 'heart'
  | 'flame'
  | 'rocket'
  | 'sparkles'
  | 'check-circle'
  | 'zap'
  | 'star'
  | 'award'
  | 'eye';

export interface ReactionEntry {
  key: ReactionIconKey;
  count: number;
  reacted: boolean;
  reactors: string[];
}

export interface ReactionPickerBarProps {
  /** Initial list of active reaction pills */
  initialReactions?: ReactionEntry[];
  /** Permits toggling multiple distinct reactions simultaneously */
  allowMultiReact?: boolean;
  /** Shows cumulative total reactions badge alongside the pill bar */
  showTotalCount?: boolean;
  /** Opens the quick-add icon picker popover immediately on mount */
  showPickerOnStart?: boolean;
  /** Horizontal gap spacing between reaction pills in pixels (4 to 12) */
  pillSpacing?: number;
  /** Primary accent hex color for active reaction borders and picker highlights */
  accentColor?: string;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface IconCatalogDef {
  key: ReactionIconKey;
  label: string;
  tint: string;
}

const ICON_CATALOG: IconCatalogDef[] = [
  { key: 'thumbs-up', label: 'Approve', tint: '#3B82F6' },
  { key: 'heart', label: 'Appreciate', tint: '#EC4899' },
  { key: 'rocket', label: 'Ship It', tint: '#22C55E' },
  { key: 'flame', label: 'Momentum', tint: '#F97316' },
  { key: 'sparkles', label: 'Polish', tint: '#A855F7' },
  { key: 'check-circle', label: 'Verified', tint: '#10B981' },
  { key: 'zap', label: 'Fast', tint: '#F59E0B' },
  { key: 'star', label: 'Favorite', tint: '#EAB308' },
  { key: 'award', label: 'Kudos', tint: '#06B6D4' },
  { key: 'eye', label: 'Watching', tint: '#9499A6' },
];

export const DEFAULT_REACTIONS: ReactionEntry[] = [
  {
    key: 'thumbs-up',
    count: 12,
    reacted: true,
    reactors: ['You', 'Maya Kim', 'Tariq Rahman', 'Sora Sato'],
  },
  {
    key: 'rocket',
    count: 8,
    reacted: false,
    reactors: ['Devon Park', 'Elena Novak', 'Kenji Mori'],
  },
  {
    key: 'sparkles',
    count: 5,
    reacted: false,
    reactors: ['Maya Kim', 'Astrid Lind'],
  },
  {
    key: 'check-circle',
    count: 4,
    reacted: false,
    reactors: ['Tariq Rahman', 'Zane Patel'],
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function renderReactionIcon(key: ReactionIconKey, color: string, sizeClass = 'h-3.5 w-3.5') {
  const props = { className: `${sizeClass} shrink-0`, style: { color }, strokeWidth: 1.7 };
  switch (key) {
    case 'thumbs-up':
      return <ThumbsUp {...props} />;
    case 'heart':
      return <Heart {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'rocket':
      return <Rocket {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'check-circle':
      return <CheckCircle2 {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'star':
      return <Star {...props} />;
    case 'award':
      return <Award {...props} />;
    case 'eye':
      return <Eye {...props} />;
  }
}

const AnimatedCounter: React.FC<{ value: number; reducedMotion: boolean }> = ({
  value,
  reducedMotion,
}) => {
  const [pulsePhase, setPulsePhase] = useState<'up' | 'down' | 'idle'>('idle');
  const prevRef = useRef<number>(value);
  const timerRef = useRef<number>(0);

  useEffect(() => {
    const prev = prevRef.current;
    if (prev !== value) {
      prevRef.current = value;
      if (!reducedMotion) {
        setPulsePhase(value > prev ? 'up' : 'down');
        if (timerRef.current) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => setPulsePhase('idle'), 210);
      }
    }
  }, [value, reducedMotion]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const transformStyle =
    pulsePhase === 'up'
      ? 'translateY(-2px) scale(1.12)'
      : pulsePhase === 'down'
        ? 'translateY(2px) scale(0.94)'
        : 'translateY(0) scale(1)';

  return (
    <span
      style={{
        transform: reducedMotion ? undefined : transformStyle,
        transition: reducedMotion ? 'none' : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className="inline-block font-mono text-[11px] font-medium tabular-nums"
    >
      {value}
    </span>
  );
};

export const ReactionPickerBar: React.FC<ReactionPickerBarProps> = ({
  initialReactions = DEFAULT_REACTIONS,
  allowMultiReact = true,
  showTotalCount = true,
  showPickerOnStart = false,
  pillSpacing = 6,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeGap = Number.isFinite(pillSpacing) ? Math.max(4, Math.min(12, pillSpacing)) : 6;

  const [reactions, setReactions] = useState<ReactionEntry[]>(() =>
    initialReactions.length > 0 ? initialReactions : DEFAULT_REACTIONS,
  );
  const [pickerOpen, setPickerOpen] = useState<boolean>(showPickerOnStart);
  const [hoveredKey, setHoveredKey] = useState<ReactionIconKey | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);

  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPickerOpen(showPickerOnStart);
  }, [showPickerOnStart]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!pickerOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    const onMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [pickerOpen]);

  const iconMetaMap = useMemo(() => {
    const map = new Map<ReactionIconKey, IconCatalogDef>();
    for (const item of ICON_CATALOG) {
      map.set(item.key, item);
    }
    return map;
  }, []);

  const totalCount = useMemo(
    () => reactions.reduce((sum, r) => sum + r.count, 0),
    [reactions],
  );

  const toggleReaction = (key: ReactionIconKey) => {
    setReactions((prev) => {
      const exists = prev.some((r) => r.key === key);
      if (exists) {
        const target = prev.find((r) => r.key === key);
        const turningOn = target ? !target.reacted : true;

        return prev
          .map((item) => {
            if (item.key === key) {
              const nextReacted = !item.reacted;
              const nextCount = nextReacted ? item.count + 1 : Math.max(0, item.count - 1);
              const nextReactors = nextReacted
                ? ['You', ...item.reactors.filter((r) => r !== 'You')]
                : item.reactors.filter((r) => r !== 'You');
              return { ...item, reacted: nextReacted, count: nextCount, reactors: nextReactors };
            }
            if (!allowMultiReact && turningOn && item.reacted) {
              return {
                ...item,
                reacted: false,
                count: Math.max(0, item.count - 1),
                reactors: item.reactors.filter((r) => r !== 'You'),
              };
            }
            return item;
          })
          .filter((item) => item.count > 0);
      }

      const cleared = !allowMultiReact
        ? prev
            .map((item) =>
              item.reacted
                ? {
                    ...item,
                    reacted: false,
                    count: Math.max(0, item.count - 1),
                    reactors: item.reactors.filter((r) => r !== 'You'),
                  }
                : item,
            )
            .filter((item) => item.count > 0)
        : prev;

      return [...cleared, { key, count: 1, reacted: true, reactors: ['You'] }];
    });
  };

  return (
    <div
      ref={containerRef}
      className={`w-full max-w-xl rounded-xl border border-[#1E2230] bg-[#0F1117] p-5 shadow-2xl ${className}`}
    >
      {/* Review Comment Context Frame */}
      <div className="rounded-lg border border-[#1E2230] bg-[#0B0D12] p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#3B82F6]/50 bg-[#161922] font-mono text-[9.5px] font-semibold text-[#3B82F6]">
              MK
            </span>
            <span className="text-[12px] font-semibold text-[#ECEEF2]">Maya Kim</span>
            <span className="rounded border border-[#1E2230] bg-[#161922] px-1.5 py-0.5 font-mono text-[9.5px] text-[#636875]">
              Release Note
            </span>
          </div>
          <span className="font-mono text-[10px] text-[#636875]">14:32 UTC</span>
        </div>

        <p className="mt-2.5 text-[12.5px] leading-relaxed text-[#9499A6]">
          Shipped deterministic CRDT cursor interpolation and cascading RBAC matrix locks across the
          Wave 6 collaboration surface.
        </p>

        {/* Quick-Add Expandable Icon Popover Anchor Area */}
        <div className="relative mt-4 pt-1">
          {pickerOpen && (
            <div className="mb-3 rounded-lg border border-[#2A2F40] bg-[#0F1117] p-2.5 shadow-2xl">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#636875]">
                  Add Icon Reaction
                </span>
                <span className="font-mono text-[9.5px] text-[#636875]">
                  {allowMultiReact ? 'Multi-select' : 'Single-select'}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {ICON_CATALOG.map((item) => {
                  const existing = reactions.find((r) => r.key === item.key);
                  const active = Boolean(existing?.reacted);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        toggleReaction(item.key);
                        setPickerOpen(false);
                      }}
                      title={item.label}
                      aria-label={`React with ${item.label}`}
                      style={
                        active
                          ? { borderColor: accentColor, backgroundColor: `${accentColor}1A` }
                          : undefined
                      }
                      className={`flex flex-col items-center justify-center gap-1 rounded-md border px-2 py-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#3B82F6]'
                          : 'border-[#1E2230] bg-[#161922] hover:border-[#2A2F40] hover:bg-[#1C202B]'
                      }`}
                    >
                      {renderReactionIcon(item.key, active ? accentColor : item.tint, 'h-4 w-4')}
                      <span className="text-[9.5px] text-[#9499A6]">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Floating Reaction Pill Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-full border border-[#2A2F40] bg-[#161922]/95 px-2.5 py-1.5 shadow-lg">
            <div
              style={{ gap: `${safeGap}px` }}
              className="flex flex-wrap items-center"
            >
              {reactions.map((entry) => {
                const meta = iconMetaMap.get(entry.key);
                const iconColor = entry.reacted ? accentColor : meta?.tint ?? '#9499A6';
                const isHovered = hoveredKey === entry.key;

                return (
                  <div
                    key={entry.key}
                    onMouseEnter={() => setHoveredKey(entry.key)}
                    onMouseLeave={() => setHoveredKey(null)}
                    className="relative"
                  >
                    {isHovered && (
                      <div className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md border border-[#2A2F40] bg-[#0F1117] px-2.5 py-1 text-[10px] shadow-xl">
                        <span className="font-medium text-[#ECEEF2]">
                          {meta?.label ?? entry.key}:{' '}
                        </span>
                        <span className="text-[#9499A6]">
                          {entry.reactors.slice(0, 3).join(', ')}
                          {entry.count > 3 ? ` +${entry.count - 3}` : ''}
                        </span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleReaction(entry.key)}
                      aria-pressed={entry.reacted}
                      aria-label={`${meta?.label ?? entry.key} (${entry.count})`}
                      style={
                        entry.reacted
                          ? {
                              borderColor: `${accentColor}88`,
                              backgroundColor: `${accentColor}1F`,
                              color: '#ECEEF2',
                            }
                          : undefined
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 transition-all cursor-pointer ${
                        entry.reacted
                          ? 'shadow-sm'
                          : 'border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:border-[#3A4056] hover:text-[#ECEEF2]'
                      }`}
                    >
                      {renderReactionIcon(entry.key, iconColor)}
                      <AnimatedCounter value={entry.count} reducedMotion={reducedMotion} />
                    </button>
                  </div>
                );
              })}

              {/* Quick-Add Trigger */}
              <button
                type="button"
                onClick={() => setPickerOpen((o) => !o)}
                aria-expanded={pickerOpen}
                aria-label="Open reaction icon picker"
                style={
                  pickerOpen
                    ? { borderColor: accentColor, color: accentColor }
                    : undefined
                }
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#2A2F40] bg-[#0F1117] text-[#9499A6] transition-colors hover:border-[#3B82F6]/60 hover:text-[#ECEEF2] cursor-pointer"
              >
                <Plus
                  className={`h-3.5 w-3.5 transition-transform ${
                    pickerOpen ? 'rotate-45' : ''
                  }`}
                  strokeWidth={1.75}
                />
              </button>
            </div>

            {showTotalCount && (
              <span className="pr-1.5 font-mono text-[10px] tabular-nums text-[#636875]">
                {totalCount} total
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
