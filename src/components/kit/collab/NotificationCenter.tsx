import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  AtSign,
  Bell,
  Check,
  CheckCheck,
  GitPullRequest,
  MessageSquare,
  Plus,
  Rocket,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';

export type NotificationCategory =
  | 'mention'
  | 'review'
  | 'deploy'
  | 'security'
  | 'comment';

export type NotificationTab = 'all' | 'unread' | 'mentions';

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  actorName: string;
  actorInitials: string;
  actorColor: string;
  title: string;
  detail: string;
  contextTag: string;
  timestamp: string;
  unread: boolean;
}

export interface NotificationCenterProps {
  /** Initial list of workspace notifications */
  initialNotifications?: NotificationItem[];
  /** Initial active inbox filter tab ('all' | 'unread' | 'mentions') */
  defaultTab?: NotificationTab;
  /** Displays individual archive/dismiss action buttons on notification rows */
  showArchiveAction?: boolean;
  /** Reduces vertical spacing across notification list items */
  compact?: boolean;
  /** Primary accent hex color for unread badges and active controls */
  accentColor?: string;
  /** Incrementing key to reset inbox items back to initial state */
  replayKey?: number;
  /** Optional utility classes applied to the outer inbox frame */
  className?: string;
}

export const DEFAULT_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    category: 'mention',
    actorName: 'Maya Kim',
    actorInitials: 'MK',
    actorColor: '#3B82F6',
    title: 'mentioned you in Design System Review',
    detail: 'Can you verify the contrast token for #9499A6 inside dark popover frames?',
    contextTag: 'Pin #14',
    timestamp: '2m ago',
    unread: true,
  },
  {
    id: 'notif-2',
    category: 'review',
    actorName: 'Tariq Rahman',
    actorInitials: 'TR',
    actorColor: '#22C55E',
    title: 'requested approval on PR #418',
    detail: 'Clamp requestAnimationFrame delta time and guard ResizeObserver NaN.',
    contextTag: 'PR #418',
    timestamp: '11m ago',
    unread: true,
  },
  {
    id: 'notif-3',
    category: 'security',
    actorName: 'Policy Guard',
    actorInitials: 'PG',
    actorColor: '#F59E0B',
    title: 'RBAC token rotation reminder',
    detail: 'Edge deployment token for us-east-1 expires in 48 hours.',
    contextTag: 'Security',
    timestamp: '28m ago',
    unread: true,
  },
  {
    id: 'notif-4',
    category: 'mention',
    actorName: 'Sora Sato',
    actorInitials: 'SR',
    actorColor: '#A855F7',
    title: 'mentioned you in Release v2.4.6',
    detail: 'Ready to promote canary build after final visual regression check.',
    contextTag: 'v2.4.6',
    timestamp: '1h ago',
    unread: false,
  },
  {
    id: 'notif-5',
    category: 'deploy',
    actorName: 'Devon Park',
    actorInitials: 'DP',
    actorColor: '#06B6D4',
    title: 'completed production edge rollout',
    detail: '24/24 regional nodes serving rev-8c4a91f with 0.00% error rate.',
    contextTag: 'prod-iad',
    timestamp: '3h ago',
    unread: false,
  },
];

const SIMULATED_ALERTS: Omit<NotificationItem, 'id' | 'timestamp'>[] = [
  {
    category: 'mention',
    actorName: 'Elena Novak',
    actorInitials: 'EN',
    actorColor: '#F59E0B',
    title: 'mentioned you in Token Audit',
    detail: 'Confirmed zero external image assets across all Wave 6 collaboration primitives.',
    contextTag: 'Audit',
    unread: true,
  },
  {
    category: 'comment',
    actorName: 'Maya Kim',
    actorInitials: 'MK',
    actorColor: '#3B82F6',
    title: 'replied to Spatial Review Pin #2',
    detail: 'Verified popover alignment flips cleanly on narrow mobile frames.',
    contextTag: 'Pin #2',
    unread: true,
  },
];

function renderCategoryBadge(category: NotificationCategory, accentColor: string) {
  const iconProps = { className: 'h-3.5 w-3.5', strokeWidth: 1.6 };
  switch (category) {
    case 'mention':
      return <AtSign {...iconProps} style={{ color: accentColor }} />;
    case 'review':
      return <GitPullRequest {...iconProps} className="h-3.5 w-3.5 text-[#22C55E]" />;
    case 'deploy':
      return <Rocket {...iconProps} className="h-3.5 w-3.5 text-[#06B6D4]" />;
    case 'security':
      return <ShieldAlert {...iconProps} className="h-3.5 w-3.5 text-[#F59E0B]" />;
    case 'comment':
      return <MessageSquare {...iconProps} className="h-3.5 w-3.5 text-[#A855F7]" />;
  }
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  initialNotifications = DEFAULT_NOTIFICATIONS,
  defaultTab = 'all',
  showArchiveAction = true,
  compact = false,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const baseList = useMemo(
    () => (initialNotifications.length > 0 ? initialNotifications : DEFAULT_NOTIFICATIONS),
    [initialNotifications],
  );

  const [items, setItems] = useState<NotificationItem[]>(baseList);
  const [activeTab, setActiveTab] = useState<NotificationTab>(defaultTab);
  const nextAlertRef = useRef<number>(100);
  const simCursorRef = useRef<number>(0);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    if (replayKey === 0) return;
    setItems(baseList);
    setActiveTab(defaultTab);
  }, [replayKey, baseList, defaultTab]);

  const counts = useMemo(() => {
    let unread = 0;
    let mentions = 0;
    for (const item of items) {
      if (item.unread) unread += 1;
      if (item.category === 'mention') mentions += 1;
    }
    return { all: items.length, unread, mentions };
  }, [items]);

  const filteredItems = useMemo(() => {
    if (activeTab === 'unread') return items.filter((n) => n.unread);
    if (activeTab === 'mentions') return items.filter((n) => n.category === 'mention');
    return items;
  }, [items, activeTab]);

  const handleMarkAllRead = () => {
    setItems((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const handleToggleRead = (id: string) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, unread: !n.unread } : n)));
  };

  const handleArchive = (id: string) => {
    setItems((prev) => prev.filter((n) => n.id !== id));
  };

  const handleSimulateAlert = () => {
    const tpl = SIMULATED_ALERTS[simCursorRef.current % SIMULATED_ALERTS.length];
    simCursorRef.current += 1;
    const item: NotificationItem = {
      ...tpl,
      id: `notif-sim-${nextAlertRef.current++}`,
      timestamp: 'Just now',
    };
    setItems((prev) => [item, ...prev]);
  };

  const handleRestoreInbox = () => {
    setItems(baseList);
  };

  return (
    <div
      className={`w-full max-w-xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Inbox Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-6 w-6 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Bell className="h-3.5 w-3.5" strokeWidth={1.5} />
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[12.5px] font-semibold tracking-tight text-[#ECEEF2]">
              Notifications
            </span>
            <span
              style={
                counts.unread > 0
                  ? {
                      borderColor: `${accentColor}55`,
                      backgroundColor: `${accentColor}1A`,
                      color: accentColor,
                    }
                  : undefined
              }
              className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums ${
                counts.unread === 0 ? 'border-[#2A2F40] bg-[#161922] text-[#636875]' : ''
              }`}
            >
              {counts.unread} unread
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSimulateAlert}
            className="inline-flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2 py-1 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
          >
            <Plus className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.75} />
            <span>Alert</span>
          </button>

          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={counts.unread === 0}
            className="inline-flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#1E2230] disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
          >
            <CheckCheck className="h-3 w-3 text-[#22C55E]" strokeWidth={1.75} />
            <span>Mark all read</span>
          </button>

          <button
            type="button"
            onClick={handleRestoreInbox}
            title="Restore default inbox"
            aria-label="Restore default inbox"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="flex items-center justify-between border-b border-[#1E2230] bg-[#0B0D12] px-4 py-2">
        <div className="inline-flex items-center gap-1">
          {(
            [
              { id: 'all', label: 'All', count: counts.all },
              { id: 'unread', label: 'Unread', count: counts.unread },
              { id: 'mentions', label: 'Mentions', count: counts.mentions },
            ] as { id: NotificationTab; label: string; count: number }[]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={
                  active
                    ? { borderColor: `${accentColor}66`, backgroundColor: '#161922', color: '#ECEEF2' }
                    : undefined
                }
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3B82F6]/60'
                    : 'border-transparent text-[#9499A6] hover:bg-[#161922]/60 hover:text-[#ECEEF2]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[10px] tabular-nums text-[#636875]">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Notification List */}
      <div className="max-h-[340px] divide-y divide-[#1E2230]/80 overflow-y-auto bg-[#0A0B0E]">
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#1E2230] bg-[#161922] text-[#636875]">
              <CheckCheck className="h-4 w-4" strokeWidth={1.5} />
            </span>
            <p className="text-[12.5px] font-medium text-[#ECEEF2]">
              {activeTab === 'unread' ? 'All caught up' : 'Inbox clear'}
            </p>
            <p className="font-mono text-[10.5px] text-[#636875]">
              {activeTab === 'unread'
                ? 'Zero unread notifications remaining.'
                : 'No items in this view.'}
            </p>
            {items.length === 0 && (
              <button
                type="button"
                onClick={handleRestoreInbox}
                className="mt-1 inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-3 py-1 text-[11px] font-medium text-[#ECEEF2] hover:border-[#3B82F6]/60 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
                <span>Restore Inbox</span>
              </button>
            )}
          </div>
        ) : (
          filteredItems.map((item) => (
            <div
              key={item.id}
              onClick={() => handleToggleRead(item.id)}
              className={`group flex items-start gap-3 px-4 transition-colors hover:bg-[#12151E] cursor-pointer ${
                compact ? 'py-2.5' : 'py-3'
              } ${item.unread ? 'bg-[#0F1117]' : 'bg-[#0A0B0E]/70'}`}
            >
              {/* Category Icon */}
              <div className="relative mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#2A2F40] bg-[#161922]">
                {renderCategoryBadge(item.category, accentColor)}
                {item.unread && (
                  <span
                    style={{ backgroundColor: accentColor }}
                    className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[#0F1117]"
                  />
                )}
              </div>

              {/* Body */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex min-w-0 items-center gap-1.5 text-[12px]">
                    <span
                      style={{ borderColor: `${item.actorColor}55`, color: item.actorColor }}
                      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border bg-[#161922] font-mono text-[8px] font-semibold"
                    >
                      {item.actorInitials}
                    </span>
                    <span className="font-semibold text-[#ECEEF2]">{item.actorName}</span>
                    <span className="truncate text-[#9499A6]">{item.title}</span>
                  </div>

                  <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#636875]">
                    {item.timestamp}
                  </span>
                </div>

                {!compact && (
                  <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-[#9499A6]">
                    {item.detail}
                  </p>
                )}

                <div className="mt-1.5 flex items-center gap-2">
                  <span className="rounded border border-[#1E2230] bg-[#161922] px-1.5 py-0.5 font-mono text-[9.5px] text-[#9499A6]">
                    {item.contextTag}
                  </span>
                  {item.unread && (
                    <span
                      style={{ color: accentColor }}
                      className="font-mono text-[9.5px] font-medium"
                    >
                      Unread
                    </span>
                  )}
                </div>
              </div>

              {/* Row Actions */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex shrink-0 items-center gap-1 pt-0.5"
              >
                <button
                  type="button"
                  onClick={() => handleToggleRead(item.id)}
                  title={item.unread ? 'Mark as read' : 'Mark as unread'}
                  aria-label={item.unread ? 'Mark as read' : 'Mark as unread'}
                  className={`inline-flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] transition-colors cursor-pointer ${
                    item.unread
                      ? 'text-[#ECEEF2] hover:border-[#22C55E]/60 hover:text-[#22C55E]'
                      : 'text-[#636875] hover:text-[#ECEEF2]'
                  }`}
                >
                  <Check className="h-3 w-3" strokeWidth={1.75} />
                </button>

                {showArchiveAction && (
                  <button
                    type="button"
                    onClick={() => handleArchive(item.id)}
                    title="Archive notification"
                    aria-label="Archive notification"
                    className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] text-[#636875] transition-colors hover:border-[#EF4444]/50 hover:text-[#EF4444] cursor-pointer"
                  >
                    <Archive className="h-3 w-3" strokeWidth={1.5} />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
