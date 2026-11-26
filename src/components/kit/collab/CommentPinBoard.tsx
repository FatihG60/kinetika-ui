import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  MessageSquarePlus,
  RotateCcw,
  Send,
  Trash2,
  X,
} from 'lucide-react';

export interface CommentReply {
  id: string;
  author: string;
  initials: string;
  color: string;
  text: string;
  timestamp: string;
}

export interface CommentPin {
  id: string;
  number: number;
  xPct: number;
  yPct: number;
  resolved: boolean;
  replies: CommentReply[];
}

export interface CommentPinBoardProps {
  /** Initial set of spatial annotation pins */
  initialPins?: CommentPin[];
  /** Includes resolved pins in the active board view */
  showResolved?: boolean;
  /** Allows clicking empty canvas space to drop new numbered pins */
  allowPinDrop?: boolean;
  /** Pin marker scale factor (0.8 to 1.4) */
  pinScale?: number;
  /** Primary accent hex color for active pins and reply actions */
  accentColor?: string;
  /** Optional utility classes applied to the outer board frame */
  className?: string;
}

type PinFilter = 'open' | 'resolved' | 'all';

export const DEFAULT_COMMENT_PINS: CommentPin[] = [
  {
    id: 'pin-1',
    number: 1,
    xPct: 28,
    yPct: 30,
    resolved: false,
    replies: [
      {
        id: 'r-101',
        author: 'Maya Kim',
        initials: 'MK',
        color: '#3B82F6',
        text: 'Increase secondary metric label contrast to #9499A6 on dark tiles.',
        timestamp: '10m ago',
      },
      {
        id: 'r-102',
        author: 'Tariq Rahman',
        initials: 'TR',
        color: '#22C55E',
        text: 'Updated token map in theme.css, verifying AA threshold.',
        timestamp: '4m ago',
      },
    ],
  },
  {
    id: 'pin-2',
    number: 2,
    xPct: 68,
    yPct: 56,
    resolved: false,
    replies: [
      {
        id: 'r-201',
        author: 'Sora Sato',
        initials: 'SR',
        color: '#A855F7',
        text: 'Clamp sparkline SVG width inside mobile split pane to avoid clipping.',
        timestamp: '7m ago',
      },
    ],
  },
  {
    id: 'pin-3',
    number: 3,
    xPct: 48,
    yPct: 77,
    resolved: true,
    replies: [
      {
        id: 'r-301',
        author: 'Tariq Rahman',
        initials: 'TR',
        color: '#22C55E',
        text: 'Normalized 16px column gutters across summary cards and drawer.',
        timestamp: '26m ago',
      },
    ],
  },
];

export const CommentPinBoard: React.FC<CommentPinBoardProps> = ({
  initialPins = DEFAULT_COMMENT_PINS,
  showResolved = false,
  allowPinDrop = true,
  pinScale = 1.0,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeScale = Number.isFinite(pinScale) ? Math.max(0.8, Math.min(1.4, pinScale)) : 1.0;

  const [pins, setPins] = useState<CommentPin[]>(() =>
    initialPins.length > 0 ? initialPins : DEFAULT_COMMENT_PINS,
  );
  const [filter, setFilter] = useState<PinFilter>(showResolved ? 'all' : 'open');
  const [selectedPinId, setSelectedPinId] = useState<string | null>('pin-1');
  const [draftReply, setDraftReply] = useState<string>('');

  const boardRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const nextNumberRef = useRef<number>(
    Math.max(3, ...initialPins.map((p) => p.number)) + 1,
  );
  const nextReplyIdRef = useRef<number>(400);

  useEffect(() => {
    setFilter(showResolved ? 'all' : 'open');
  }, [showResolved]);

  const counts = useMemo(() => {
    let open = 0;
    let resolved = 0;
    for (const p of pins) {
      if (p.resolved) resolved += 1;
      else open += 1;
    }
    return { open, resolved, all: pins.length };
  }, [pins]);

  const visiblePins = useMemo(() => {
    if (filter === 'open') return pins.filter((p) => !p.resolved);
    if (filter === 'resolved') return pins.filter((p) => p.resolved);
    return pins;
  }, [pins, filter]);

  const selectedPin = useMemo(
    () => visiblePins.find((p) => p.id === selectedPinId) ?? null,
    [visiblePins, selectedPinId],
  );

  const handleBoardClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!allowPinDrop) {
      setSelectedPinId(null);
      return;
    }
    const el = boardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const xPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(10, Math.min(88, ((e.clientY - rect.top) / rect.height) * 100));

    const num = nextNumberRef.current++;
    const newId = `pin-${num}-${Date.now()}`;
    const newPin: CommentPin = {
      id: newId,
      number: num,
      xPct,
      yPct,
      resolved: false,
      replies: [],
    };

    setPins((prev) => [...prev, newPin]);
    if (filter === 'resolved') {
      setFilter('open');
    }
    setSelectedPinId(newId);
    setDraftReply('');
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const handleAddReply = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftReply.trim();
    if (!trimmed || !selectedPin) return;

    const replyId = `r-${nextReplyIdRef.current++}`;
    setPins((prev) =>
      prev.map((pin) =>
        pin.id === selectedPin.id
          ? {
              ...pin,
              replies: [
                ...pin.replies,
                {
                  id: replyId,
                  author: 'You',
                  initials: 'YO',
                  color: accentColor,
                  text: trimmed,
                  timestamp: 'Just now',
                },
              ],
            }
          : pin,
      ),
    );
    setDraftReply('');
  };

  const handleToggleResolve = (pinId: string) => {
    setPins((prev) =>
      prev.map((pin) => (pin.id === pinId ? { ...pin, resolved: !pin.resolved } : pin)),
    );
  };

  const handleDeletePin = (pinId: string) => {
    setPins((prev) => prev.filter((pin) => pin.id !== pinId));
    if (selectedPinId === pinId) {
      setSelectedPinId(null);
    }
  };

  const handleReset = () => {
    const base = initialPins.length > 0 ? initialPins : DEFAULT_COMMENT_PINS;
    setPins(base);
    nextNumberRef.current = Math.max(3, ...base.map((p) => p.number)) + 1;
    setSelectedPinId(base[0]?.id ?? null);
    setDraftReply('');
  };

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0F1117] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-6 w-6 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] font-semibold tracking-tight text-[#ECEEF2]">
                Spatial Review Canvas
              </span>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
                {counts.open} open
              </span>
            </div>
            <p className="font-mono text-[10px] text-[#636875]">
              {allowPinDrop
                ? 'Click anywhere on blueprint to drop pin · Click pin to reply'
                : 'Read-only review mode · Click pin to inspect thread'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-md border border-[#2A2F40] bg-[#161922] p-0.5">
            {(['open', 'resolved', 'all'] as PinFilter[]).map((mode) => {
              const active = filter === mode;
              const count = counts[mode];
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setFilter(mode)}
                  className={`rounded px-2 py-0.5 text-[10.5px] font-medium capitalize transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#232838] text-[#ECEEF2]'
                      : 'text-[#9499A6] hover:text-[#ECEEF2]'
                  }`}
                >
                  {mode} ({count})
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleReset}
            title="Reset demo pins"
            aria-label="Reset demo pins"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Spatial Wireframe Stage */}
      <div
        ref={boardRef}
        onClick={handleBoardClick}
        className={`studio-dot-grid relative h-[360px] w-full select-none overflow-hidden ${
          allowPinDrop ? 'cursor-crosshair' : 'cursor-default'
        }`}
      >
        {/* Architectural UI Mock Blueprint Surface */}
        <div className="pointer-events-none absolute inset-4 flex flex-col gap-3 rounded-lg border border-[#1E2230] bg-[#0D0F15]/90 p-4">
          {/* Mock Topbar */}
          <div className="flex items-center justify-between border-b border-[#1E2230] pb-2.5">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-[#2A2F40]" />
              <span className="h-2.5 w-24 rounded bg-[#1E2230]" />
            </div>
            <div className="flex items-center gap-2">
              <span className="h-5 w-14 rounded border border-[#1E2230] bg-[#161922]" />
              <span className="h-5 w-14 rounded bg-[#1E2230]" />
            </div>
          </div>

          {/* Mock Main Grid */}
          <div className="grid flex-1 grid-cols-12 gap-3">
            <div className="col-span-4 flex flex-col gap-2 rounded border border-[#1E2230] bg-[#0F1117] p-3">
              <div className="h-2.5 w-16 rounded bg-[#232838]" />
              <div className="mt-1 h-5 w-20 rounded bg-[#1E2230]" />
              <div className="mt-auto space-y-1.5">
                <div className="h-2 w-full rounded bg-[#161922]" />
                <div className="h-2 w-4/5 rounded bg-[#161922]" />
              </div>
            </div>

            <div className="col-span-8 flex flex-col justify-between rounded border border-[#1E2230] bg-[#0F1117] p-3">
              <div className="flex items-center justify-between">
                <div className="h-2.5 w-28 rounded bg-[#232838]" />
                <div className="h-2.5 w-12 rounded bg-[#1E2230]" />
              </div>
              <svg
                className="h-20 w-full"
                viewBox="0 0 240 60"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M0 48 L34 42 L68 45 L102 26 L136 31 L170 16 L204 22 L240 10"
                  fill="none"
                  stroke="#2A2F40"
                  strokeWidth="2"
                />
                <path
                  d="M0 52 L48 50 L96 44 L144 46 L192 34 L240 36"
                  fill="none"
                  stroke="#1E2230"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
              </svg>
              <div className="grid grid-cols-3 gap-2">
                <div className="h-6 rounded border border-[#1E2230] bg-[#161922]" />
                <div className="h-6 rounded border border-[#1E2230] bg-[#161922]" />
                <div className="h-6 rounded border border-[#1E2230] bg-[#161922]" />
              </div>
            </div>
          </div>

          {/* Mock Footer Row */}
          <div className="flex items-center justify-between rounded border border-[#1E2230] bg-[#0F1117] px-3 py-2">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#2A2F40]" />
              <span className="h-2 w-32 rounded bg-[#1E2230]" />
            </div>
            <div className="h-4 w-16 rounded border border-[#1E2230] bg-[#161922]" />
          </div>
        </div>

        {/* Numbered Spatial Pins */}
        {visiblePins.map((pin) => {
          const isSelected = selectedPin?.id === pin.id;
          const pinColor = pin.resolved ? '#22C55E' : accentColor;

          return (
            <button
              key={pin.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedPinId((prev) => (prev === pin.id ? null : pin.id));
                setDraftReply('');
              }}
              style={{
                left: `${pin.xPct}%`,
                top: `${pin.yPct}%`,
                transform: `translate(-50%, -100%) scale(${
                  isSelected ? safeScale * 1.12 : safeScale
                })`,
                backgroundColor: isSelected ? pinColor : '#161922',
                borderColor: pinColor,
              }}
              aria-label={`Annotation pin ${pin.number}${pin.resolved ? ' (resolved)' : ''}`}
              className={`group absolute z-10 flex h-7 min-w-7 items-center justify-center rounded-full rounded-bl-none border-2 px-1.5 font-mono text-[11px] font-semibold tabular-nums shadow-lg transition-transform cursor-pointer ${
                isSelected ? 'z-20 text-white' : 'text-[#ECEEF2] hover:scale-105'
              }`}
            >
              {pin.resolved ? (
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                pin.number
              )}
            </button>
          );
        })}

        {/* Active Thread Popover Bounded Inside Board */}
        {selectedPin && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              left: selectedPin.xPct > 54 ? undefined : `calc(${selectedPin.xPct}% + 14px)`,
              right: selectedPin.xPct > 54 ? `calc(${100 - selectedPin.xPct}% + 14px)` : undefined,
              top: selectedPin.yPct > 55 ? undefined : `max(12px, calc(${selectedPin.yPct}% - 18px))`,
              bottom:
                selectedPin.yPct > 55 ? `max(12px, calc(${100 - selectedPin.yPct}% - 6px))` : undefined,
            }}
            className="absolute z-30 w-[268px] max-w-[calc(100%-24px)] rounded-lg border border-[#2A2F40] bg-[#0F1117]/98 shadow-2xl backdrop-blur-md"
          >
            {/* Thread Header */}
            <div className="flex items-center justify-between border-b border-[#1E2230] px-3 py-2">
              <div className="flex items-center gap-1.5">
                <span
                  style={{
                    backgroundColor: selectedPin.resolved ? '#22C55E' : accentColor,
                  }}
                  className="flex h-4 w-4 items-center justify-center rounded-full font-mono text-[9.5px] font-semibold text-white"
                >
                  {selectedPin.number}
                </span>
                <span className="text-[11.5px] font-semibold text-[#ECEEF2]">
                  Pin #{selectedPin.number}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[9px] uppercase ${
                    selectedPin.resolved
                      ? 'bg-[#22C55E]/15 text-[#22C55E]'
                      : 'bg-[#161922] text-[#9499A6]'
                  }`}
                >
                  {selectedPin.resolved ? 'Resolved' : 'Open'}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleToggleResolve(selectedPin.id)}
                  title={selectedPin.resolved ? 'Reopen pin' : 'Resolve pin'}
                  aria-label={selectedPin.resolved ? 'Reopen pin' : 'Resolve pin'}
                  className={`inline-flex h-6 items-center gap-1 rounded border px-1.5 text-[10px] font-medium transition-colors cursor-pointer ${
                    selectedPin.resolved
                      ? 'border-[#2A2F40] bg-[#161922] text-[#ECEEF2] hover:border-[#3B82F6]/60'
                      : 'border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E] hover:bg-[#22C55E]/20'
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" strokeWidth={1.6} />
                  <span>{selectedPin.resolved ? 'Reopen' : 'Resolve'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeletePin(selectedPin.id)}
                  title="Delete pin"
                  aria-label="Delete pin"
                  className="inline-flex h-6 w-6 items-center justify-center rounded text-[#636875] transition-colors hover:bg-[#161922] hover:text-[#EF4444] cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPinId(null)}
                  aria-label="Close thread"
                  className="inline-flex h-6 w-6 items-center justify-center rounded text-[#636875] transition-colors hover:bg-[#161922] hover:text-[#ECEEF2] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Thread Replies */}
            <div className="max-h-[144px] space-y-2.5 overflow-y-auto px-3 py-2.5">
              {selectedPin.replies.length === 0 ? (
                <div className="flex items-center gap-2 rounded border border-dashed border-[#2A2F40] bg-[#161922]/60 px-2.5 py-2 text-[11px] text-[#636875]">
                  <MessageSquarePlus className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                  <span>Add a review note for this coordinate.</span>
                </div>
              ) : (
                selectedPin.replies.map((reply) => (
                  <div key={reply.id} className="flex items-start gap-2">
                    <span
                      style={{ borderColor: `${reply.color}66`, color: reply.color }}
                      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border bg-[#161922] font-mono text-[9px] font-semibold"
                    >
                      {reply.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[11px] font-medium text-[#ECEEF2]">
                          {reply.author}
                        </span>
                        <span className="shrink-0 font-mono text-[9.5px] text-[#636875]">
                          {reply.timestamp}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[#9499A6]">
                        {reply.text}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Reply Composer */}
            <form
              onSubmit={handleAddReply}
              className="flex items-center gap-1.5 border-t border-[#1E2230] bg-[#0B0D12] px-2.5 py-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={draftReply}
                onChange={(e) => setDraftReply(e.target.value)}
                placeholder={
                  selectedPin.replies.length === 0 ? 'Add annotation note...' : 'Reply to thread...'
                }
                className="h-7 min-w-0 flex-1 rounded border border-[#2A2F40] bg-[#161922] px-2 text-[11px] text-[#ECEEF2] placeholder-[#636875] outline-none focus:border-[#3B82F6]"
              />
              <button
                type="submit"
                disabled={!draftReply.trim()}
                aria-label="Send reply"
                style={{ backgroundColor: draftReply.trim() ? accentColor : undefined }}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] text-white transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <Send className="h-3 w-3" strokeWidth={1.6} />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
