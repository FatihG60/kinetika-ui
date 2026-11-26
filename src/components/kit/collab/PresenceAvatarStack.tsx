import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, Radio, Users } from 'lucide-react';

export type PresenceStatus = 'active' | 'typing' | 'idle';
export type AvatarSize = 'sm' | 'md' | 'lg';

export interface PresenceMember {
  id: string;
  name: string;
  initials: string;
  role: string;
  activity: string;
  status: PresenceStatus;
  color: string;
}

export interface PresenceAvatarStackProps {
  /** Collaborator roster rendered in the avatar cluster */
  members?: PresenceMember[];
  /** Maximum avatars displayed before collapsing into the +N overflow pill (3 to 7) */
  maxVisible?: number;
  /** Overlap tightness between stacked avatars in pixels (4 to 20) */
  overlapPx?: number;
  /** Spreads stacked avatars outward smoothly on hover */
  fanOnHover?: boolean;
  /** Displays live animated status rings and typing indicators */
  showStatusPulse?: boolean;
  /** Avatar diameter preset ('sm' | 'md' | 'lg') */
  size?: AvatarSize;
  /** Primary accent hex color for typing status and active highlights */
  accentColor?: string;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

export const DEFAULT_PRESENCE_MEMBERS: PresenceMember[] = [
  {
    id: 'maya',
    name: 'Maya Kim',
    initials: 'MK',
    role: 'Staff Designer',
    activity: 'Editing layout grid',
    status: 'typing',
    color: '#3B82F6',
  },
  {
    id: 'tariq',
    name: 'Tariq Rahman',
    initials: 'TR',
    role: 'Systems Eng',
    activity: 'Inspecting delta sync',
    status: 'active',
    color: '#22C55E',
  },
  {
    id: 'sora',
    name: 'Sora Sato',
    initials: 'SR',
    role: 'Product Lead',
    activity: 'Reviewing spec #14',
    status: 'active',
    color: '#A855F7',
  },
  {
    id: 'elena',
    name: 'Elena Novak',
    initials: 'EN',
    role: 'Frontend Arch',
    activity: 'Auditing tokens',
    status: 'typing',
    color: '#F59E0B',
  },
  {
    id: 'devon',
    name: 'Devon Park',
    initials: 'DP',
    role: 'Infra Lead',
    activity: 'Monitoring edge POP',
    status: 'active',
    color: '#06B6D4',
  },
  {
    id: 'zane',
    name: 'Zane Patel',
    initials: 'ZP',
    role: 'Design Ops',
    activity: 'Away 6m',
    status: 'idle',
    color: '#64748B',
  },
  {
    id: 'astrid',
    name: 'Astrid Lind',
    initials: 'AL',
    role: 'QA Engineer',
    activity: 'Validating snapshots',
    status: 'active',
    color: '#EC4899',
  },
  {
    id: 'kenji',
    name: 'Kenji Mori',
    initials: 'KM',
    role: 'Motion Eng',
    activity: 'Away 12m',
    status: 'idle',
    color: '#8B5CF6',
  },
];

const SIZE_PX: Record<AvatarSize, number> = {
  sm: 32,
  md: 40,
  lg: 48,
};

const NEXT_STATUS: Record<PresenceStatus, PresenceStatus> = {
  active: 'typing',
  typing: 'idle',
  idle: 'active',
};

function statusLabel(status: PresenceStatus): string {
  switch (status) {
    case 'active':
      return 'Active';
    case 'typing':
      return 'Typing';
    case 'idle':
      return 'Idle';
  }
}

function statusRingColor(status: PresenceStatus, accentColor: string): string {
  if (status === 'active') return '#22C55E';
  if (status === 'typing') return accentColor;
  return '#636875';
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const PresenceAvatarStack: React.FC<PresenceAvatarStackProps> = ({
  members = DEFAULT_PRESENCE_MEMBERS,
  maxVisible = 4,
  overlapPx = 10,
  fanOnHover = true,
  showStatusPulse = true,
  size = 'md',
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeMaxVisible = Number.isFinite(maxVisible)
    ? Math.max(3, Math.min(7, Math.round(maxVisible)))
    : 4;
  const safeOverlap = Number.isFinite(overlapPx)
    ? Math.max(4, Math.min(20, overlapPx))
    : 10;
  const avatarPx = SIZE_PX[size] ?? 40;

  const [roster, setRoster] = useState<PresenceMember[]>(() =>
    members.length > 0 ? members : DEFAULT_PRESENCE_MEMBERS,
  );
  const [stackHovered, setStackHovered] = useState<boolean>(false);
  const [hoveredMemberId, setHoveredMemberId] = useState<string | null>(null);
  const [popoverOpen, setPopoverOpen] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<'all' | PresenceStatus>('all');
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);

  const instanceId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setRoster(members.length > 0 ? members : DEFAULT_PRESENCE_MEMBERS);
  }, [members]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!popoverOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPopoverOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [popoverOpen]);

  const visibleMembers = useMemo(
    () => roster.slice(0, safeMaxVisible),
    [roster, safeMaxVisible],
  );
  const overflowMembers = useMemo(
    () => roster.slice(safeMaxVisible),
    [roster, safeMaxVisible],
  );

  const statusCounts = useMemo(() => {
    const counts = { active: 0, typing: 0, idle: 0 };
    for (const m of roster) {
      counts[m.status] += 1;
    }
    return counts;
  }, [roster]);

  const popoverMembers = useMemo(() => {
    const list = statusFilter === 'all' ? roster : roster.filter((m) => m.status === statusFilter);
    return list;
  }, [roster, statusFilter]);

  const handleCycleStatus = (id: string) => {
    setRoster((prev) =>
      prev.map((m) => (m.id === id ? { ...m, status: NEXT_STATUS[m.status] } : m)),
    );
  };

  const handleCycleTypingLead = () => {
    setRoster((prev) =>
      prev.map((m, i) =>
        i === 0 ? { ...m, status: NEXT_STATUS[m.status] } : m,
      ),
    );
  };

  return (
    <div
      ref={rootRef}
      className={`w-full max-w-2xl rounded-xl border border-[#1E2230] bg-[#0F1117] p-5 shadow-2xl ${className}`}
    >
      {/* Workspace Header Context */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] pb-4">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Users className="h-3.5 w-3.5" strokeWidth={1.5} />
          </span>
          <div>
            <div className="text-[12.5px] font-semibold tracking-tight text-[#ECEEF2]">
              Active Workspace Presence
            </div>
            <div className="flex items-center gap-2 font-mono text-[10px] text-[#636875]">
              <span>{statusCounts.active} active</span>
              <span>·</span>
              <span style={{ color: accentColor }}>{statusCounts.typing} typing</span>
              <span>·</span>
              <span>{statusCounts.idle} idle</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCycleTypingLead}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
        >
          <Radio className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
          <span>Cycle Status</span>
        </button>
      </div>

      {/* Main Avatar Cluster Showcase */}
      <div className="relative mt-5 flex min-h-[120px] flex-col items-center justify-center rounded-lg border border-[#1E2230] bg-[#0A0B0E] px-6 py-8">
        <div
          onMouseEnter={() => setStackHovered(true)}
          onMouseLeave={() => {
            setStackHovered(false);
            setHoveredMemberId(null);
          }}
          className="relative flex items-center"
        >
          {visibleMembers.map((member, index) => {
            const isHovered = hoveredMemberId === member.id;
            const ringColor = statusRingColor(member.status, accentColor);
            const marginLeft =
              index === 0 ? 0 : fanOnHover && stackHovered ? 6 : -safeOverlap;
            const gradId = `${instanceId}-grad-${member.id}`;

            return (
              <div
                key={member.id}
                style={{
                  marginLeft: `${marginLeft}px`,
                  zIndex: isHovered ? 30 : visibleMembers.length - index,
                  transition: reducedMotion
                    ? 'none'
                    : 'margin-left 220ms cubic-bezier(0.22, 1, 0.36, 1), transform 180ms ease',
                }}
                onMouseEnter={() => setHoveredMemberId(member.id)}
                onMouseLeave={() => setHoveredMemberId(null)}
                className={`relative ${isHovered ? '-translate-y-1.5 scale-105' : ''}`}
              >
                {/* Hover Member Callout */}
                {isHovered && (
                  <div className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-2.5 -translate-x-1/2 whitespace-nowrap rounded-md border border-[#2A2F40] bg-[#0F1117] px-2.5 py-1.5 shadow-xl">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#ECEEF2]">
                      <span
                        style={{ backgroundColor: ringColor }}
                        className="h-1.5 w-1.5 rounded-full"
                      />
                      <span>{member.name}</span>
                      <span className="font-mono text-[9.5px] text-[#636875]">
                        ({statusLabel(member.status)})
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono text-[9.5px] text-[#9499A6]">
                      {member.activity}
                    </div>
                  </div>
                )}

                {/* Clickable SVG Monogram Avatar */}
                <button
                  type="button"
                  onClick={() => handleCycleStatus(member.id)}
                  aria-label={`${member.name} (${statusLabel(member.status)}) - click to cycle status`}
                  style={{
                    width: avatarPx,
                    height: avatarPx,
                    boxShadow: `0 0 0 2px #0A0B0E, 0 0 0 3.5px ${ringColor}`,
                  }}
                  className="relative flex items-center justify-center rounded-full bg-[#161922] transition-shadow focus:outline-none cursor-pointer"
                >
                  <svg
                    width={avatarPx}
                    height={avatarPx}
                    viewBox="0 0 40 40"
                    className="rounded-full"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor={member.color} stopOpacity="0.34" />
                        <stop offset="100%" stopColor="#12151E" stopOpacity="0.95" />
                      </linearGradient>
                    </defs>
                    <circle cx="20" cy="20" r="20" fill={`url(#${gradId})`} />
                    <circle
                      cx="20"
                      cy="20"
                      r="17.5"
                      fill="none"
                      stroke={member.color}
                      strokeOpacity="0.32"
                      strokeWidth="0.8"
                    />
                    <path
                      d="M9 14 L14 9 M26 31 L31 26"
                      stroke={member.color}
                      strokeOpacity="0.45"
                      strokeWidth="1"
                      strokeLinecap="round"
                    />
                    <text
                      x="20"
                      y="23.5"
                      textAnchor="middle"
                      fill="#ECEEF2"
                      fontSize="12.5"
                      fontWeight="600"
                      fontFamily="var(--font-mono), monospace"
                    >
                      {member.initials}
                    </text>
                  </svg>

                  {/* Live Status Badge */}
                  {member.status === 'typing' ? (
                    <span
                      style={{ borderColor: '#0A0B0E', backgroundColor: accentColor }}
                      className="absolute -bottom-0.5 -right-0.5 flex h-3.5 items-center gap-[2px] rounded-full border-2 px-1"
                    >
                      <span
                        className={`h-1 w-1 rounded-full bg-white ${
                          showStatusPulse && !reducedMotion ? 'animate-pulse' : ''
                        }`}
                      />
                      <span
                        className={`h-1 w-1 rounded-full bg-white ${
                          showStatusPulse && !reducedMotion ? 'animate-pulse' : ''
                        }`}
                        style={{ animationDelay: '160ms' }}
                      />
                      <span
                        className={`h-1 w-1 rounded-full bg-white ${
                          showStatusPulse && !reducedMotion ? 'animate-pulse' : ''
                        }`}
                        style={{ animationDelay: '320ms' }}
                      />
                    </span>
                  ) : (
                    <span
                      style={{
                        borderColor: '#0A0B0E',
                        backgroundColor: member.status === 'active' ? '#22C55E' : '#3A4052',
                      }}
                      className="absolute bottom-0 right-0 flex h-3 w-3 items-center justify-center rounded-full border-2"
                    >
                      {member.status === 'active' && showStatusPulse && !reducedMotion && (
                        <span className="absolute inset-0 rounded-full bg-[#22C55E] opacity-60 animate-ping" />
                      )}
                    </span>
                  )}
                </button>
              </div>
            );
          })}

          {/* Overflow +N Trigger Pill */}
          <button
            type="button"
            onClick={() => setPopoverOpen((o) => !o)}
            aria-expanded={popoverOpen}
            aria-label="Toggle collaborator roster popover"
            style={{
              height: avatarPx,
              minWidth: avatarPx,
              marginLeft:
                fanOnHover && stackHovered ? 8 : -Math.max(4, Math.round(safeOverlap * 0.8)),
              transition: reducedMotion
                ? 'none'
                : 'margin-left 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="relative z-10 inline-flex items-center justify-center gap-0.5 rounded-full border-2 border-[#0A0B0E] bg-[#161922] px-2.5 font-mono text-[11px] font-semibold tabular-nums text-[#ECEEF2] ring-1 ring-[#2A2F40] transition-colors hover:bg-[#1E2230] cursor-pointer"
          >
            <span>{overflowMembers.length > 0 ? `+${overflowMembers.length}` : 'All'}</span>
            <ChevronDown
              className={`h-3 w-3 text-[#9499A6] transition-transform ${
                popoverOpen ? 'rotate-180' : ''
              }`}
              strokeWidth={1.6}
            />
          </button>
        </div>

        <p className="mt-4 font-mono text-[10px] text-[#636875]">
          Hover stack to fan spread · Click avatar to cycle status · Click +{overflowMembers.length} for roster
        </p>

        {/* Bounded Overflow Roster Popover */}
        {popoverOpen && (
          <div className="mt-4 w-full max-w-md rounded-lg border border-[#2A2F40] bg-[#0F1117] shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] px-3 py-2">
              <span className="text-[11.5px] font-semibold text-[#ECEEF2]">
                Session Roster ({roster.length})
              </span>
              <div className="inline-flex rounded border border-[#2A2F40] bg-[#161922] p-0.5">
                {(['all', 'active', 'typing', 'idle'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`rounded px-2 py-0.5 text-[10px] font-medium capitalize transition-colors cursor-pointer ${
                      statusFilter === tab
                        ? 'bg-[#232838] text-[#ECEEF2]'
                        : 'text-[#9499A6] hover:text-[#ECEEF2]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-[196px] divide-y divide-[#1E2230]/80 overflow-y-auto">
              {popoverMembers.map((member, idx) => {
                const isOverflow = idx >= safeMaxVisible && statusFilter === 'all';
                const ringColor = statusRingColor(member.status, accentColor);
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => handleCycleStatus(member.id)}
                    className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-[#161922]/70 cursor-pointer"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        style={{ borderColor: `${member.color}66`, color: member.color }}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border bg-[#161922] font-mono text-[10px] font-semibold"
                      >
                        {member.initials}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[11.5px] font-medium text-[#ECEEF2]">
                            {member.name}
                          </span>
                          {isOverflow && (
                            <span className="rounded bg-[#161922] px-1 py-0.5 font-mono text-[9px] text-[#636875]">
                              overflow
                            </span>
                          )}
                        </div>
                        <div className="truncate font-mono text-[10px] text-[#636875]">
                          {member.role} · {member.activity}
                        </div>
                      </div>
                    </div>

                    <span
                      style={{
                        borderColor: `${ringColor}44`,
                        color: ringColor,
                      }}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border bg-[#161922] px-2 py-0.5 font-mono text-[9.5px]"
                    >
                      <span
                        style={{ backgroundColor: ringColor }}
                        className="h-1.5 w-1.5 rounded-full"
                      />
                      {statusLabel(member.status)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
