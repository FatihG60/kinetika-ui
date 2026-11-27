import React, { useMemo, useState } from 'react';
import {
  Bell,
  ChevronDown,
  GitBranch,
  Layers,
  MousePointer2,
  Palette,
  RotateCcw,
  Sparkles,
  Users,
  Workflow,
} from 'lucide-react';
import {
  ActivityFeedStream,
  ColorHarmonyWheel,
  CommentPinBoard,
  CubicBezierEditor,
  DEFAULT_ACTIVITY_EVENTS,
  DEFAULT_COMMENT_PINS,
  DEFAULT_CURSOR_PEERS,
  DEFAULT_NOTIFICATIONS,
  DEFAULT_PRESENCE_MEMBERS,
  DEFAULT_REACTIONS,
  LiveCursorPresence,
  MeshGradientStudio,
  NodeGraphEditor,
  NotificationCenter,
  PresenceAvatarStack,
  ReactionPickerBar,
  TypographyScaleLab,
  VersionHistoryRail,
  DEFAULT_VERSION_CHECKPOINTS,
} from '../kit';
import type {
  BezierPresetId,
  HarmonyMode,
  MeshPaletteId,
  TypeScaleRatioId,
} from '../kit';

type StudioTabId = 'multiplayer-review' | 'color-motion' | 'node-flows';
type DesignTokenThemeId = 'cobalt' | 'emerald' | 'violet';

interface DesignTokenTheme {
  id: DesignTokenThemeId;
  label: string;
  harmony: HarmonyMode;
  baseHue: number;
  bezier: BezierPresetId;
  typeRatio: TypeScaleRatioId;
  meshPalette: MeshPaletteId;
}

const TOKEN_THEMES: Record<DesignTokenThemeId, DesignTokenTheme> = {
  cobalt: {
    id: 'cobalt',
    label: 'Cobalt System',
    harmony: 'split-complementary',
    baseHue: 217,
    bezier: 'spring-pop',
    typeRatio: 'perfect-fourth',
    meshPalette: 'obsidian-cobalt',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald Drift',
    harmony: 'analogous',
    baseHue: 158,
    bezier: 'smooth-glide',
    typeRatio: 'minor-third',
    meshPalette: 'emerald-abyss',
  },
  violet: {
    id: 'violet',
    label: 'Violet Lab',
    harmony: 'triadic',
    baseHue: 256,
    bezier: 'sharp-snappy',
    typeRatio: 'golden',
    meshPalette: 'violet-slate',
  },
};

const STUDIO_TABS: {
  id: StudioTabId;
  label: string;
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'multiplayer-review', label: 'Multiplayer Review', Icon: MousePointer2 },
  { id: 'color-motion', label: 'Color & Motion', Icon: Palette },
  { id: 'node-flows', label: 'Node Flows', Icon: Workflow },
];

export const CollaborativeDesignStudioTemplate: React.FC = () => {
  const [activeTab, setActiveTab] = useState<StudioTabId>('multiplayer-review');
  const [collabOpen, setCollabOpen] = useState<boolean>(true);
  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(false);
  const [themeId, setThemeId] = useState<DesignTokenThemeId>('cobalt');
  const [studioReplayKey, setStudioReplayKey] = useState<number>(0);

  const activeTheme = useMemo(() => TOKEN_THEMES[themeId], [themeId]);
  const unreadCount = useMemo(
    () => DEFAULT_NOTIFICATIONS.filter((n) => n.unread).length,
    [],
  );

  const handleThemeChange = (nextTheme: DesignTokenThemeId) => {
    setThemeId(nextTheme);
    setStudioReplayKey((k) => k + 1);
  };

  return (
    <div className="@container flex min-w-0 w-full flex-col bg-[#0A0B0E] text-[#ECEEF2]">
      {/* Top Multiplayer Studio Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] bg-[#0F1117] px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#2A2F40] bg-[#161922] text-[#3B82F6]">
            <Layers className="h-4 w-4" strokeWidth={1.7} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-[13.5px] font-semibold tracking-tight text-[#ECEEF2]">
                Kinetika Design Studio
              </span>
              <span className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6]">
                <GitBranch className="h-2.5 w-2.5 text-[#3B82F6]" strokeWidth={1.7} />
                <span>feat/mesh-presence · v2.4.6</span>
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-[#636875]">
              <span className="inline-flex items-center gap-1 text-[#22C55E]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                <span>CRDT Sync Live</span>
              </span>
              <span>·</span>
              <span>8 Collaborators</span>
              <span>·</span>
              <span>{activeTheme.label}</span>
            </div>
          </div>
        </div>

        {/* Collaboration Bar + NotificationCenter Trigger Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCollabOpen((o) => !o)}
            aria-expanded={collabOpen}
            className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
              collabOpen
                ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
          >
            <Users className="h-3.5 w-3.5 text-[#3B82F6]" strokeWidth={1.6} />
            <span>Collab Bar</span>
            <ChevronDown
              className={`h-3 w-3 text-[#9499A6] transition-transform ${
                collabOpen ? 'rotate-180' : ''
              }`}
              strokeWidth={1.6}
            />
          </button>

          <button
            type="button"
            onClick={() => setNotificationsOpen((o) => !o)}
            aria-expanded={notificationsOpen}
            className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
              notificationsOpen
                ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#ECEEF2]'
                : 'border-[#2A2F40] bg-[#161922] text-[#ECEEF2] hover:border-[#3B82F6]/60'
            }`}
          >
            <Bell className="h-3.5 w-3.5 text-[#3B82F6]" strokeWidth={1.6} />
            <span>Inbox</span>
            <span className="rounded-full border border-[#3B82F6]/40 bg-[#3B82F6]/20 px-1.5 py-0.5 font-mono text-[9.5px] leading-none tabular-nums text-[#60A5FA]">
              {unreadCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStudioReplayKey((k) => k + 1)}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.7} />
            <span>Resync</span>
          </button>
        </div>
      </header>

      {/* Collapsible NotificationCenter Panel */}
      {notificationsOpen && (
        <section
          aria-label="Workspace notifications panel"
          className="border-b border-[#1E2230] bg-[#0C0E14] p-4 sm:p-5"
        >
          <div className="mb-2.5 flex items-center justify-between">
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#9499A6]">
              Notification Inbox Drawer
            </span>
            <button
              type="button"
              onClick={() => setNotificationsOpen(false)}
              className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
            >
              Close Inbox
            </button>
          </div>
          <div className="min-w-0 w-full">
            <NotificationCenter
              initialNotifications={DEFAULT_NOTIFICATIONS}
              defaultTab="all"
              showArchiveAction
              compact={false}
              accentColor="#3B82F6"
              replayKey={studioReplayKey}
              className="max-w-none!"
            />
          </div>
        </section>
      )}

      {/* Top Collaboration Bar: PresenceAvatarStack + ReactionPickerBar */}
      {collabOpen && (
        <section
          aria-label="Active session collaboration bar"
          className="border-b border-[#1E2230] bg-[#0B0D13] p-4 sm:p-5"
        >
          <div className="grid grid-cols-1 @[900px]:grid-cols-2 gap-4 items-start">
            <div className="min-w-0 w-full">
              <PresenceAvatarStack
                members={DEFAULT_PRESENCE_MEMBERS}
                maxVisible={5}
                overlapPx={10}
                fanOnHover
                showStatusPulse
                size="md"
                accentColor="#3B82F6"
                className="max-w-none!"
              />
            </div>
            <div className="min-w-0 w-full">
              <ReactionPickerBar
                initialReactions={DEFAULT_REACTIONS}
                allowMultiReact
                showTotalCount
                showPickerOnStart={false}
                pillSpacing={6}
                accentColor="#3B82F6"
                className="max-w-none!"
              />
            </div>
          </div>
        </section>
      )}

      {/* Workspace Tabs Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0F1117] px-4 sm:px-5">
        <div role="tablist" aria-label="Design studio sections" className="flex flex-wrap items-center gap-5 sm:gap-6">
          {STUDIO_TABS.map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.Icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex h-10 items-center gap-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                  active ? 'text-[#ECEEF2]' : 'text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${active ? 'text-[#3B82F6]' : 'text-[#636875]'}`}
                  strokeWidth={1.6}
                />
                <span>{tab.label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 bottom-0 left-0 h-[2px] bg-[#3B82F6]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="hidden @[640px]:flex items-center gap-2 py-1.5 font-mono text-[10px] text-[#636875]">
          <Sparkles className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.6} />
          <span>Token Spec Locked · AA/AAA Audited</span>
        </div>
      </div>

      {/* Main Studio Content */}
      <main className="min-w-0 flex-1 p-4 sm:p-5">
        {activeTab === 'multiplayer-review' && (
          <div className="grid grid-cols-1 @[900px]:grid-cols-2 gap-4">
            <div className="min-w-0 w-full">
              <LiveCursorPresence
                peers={DEFAULT_CURSOR_PEERS}
                peerCount={3}
                speed={1.0}
                showTrails
                showStatusTags
                accentColor="#3B82F6"
                replayKey={studioReplayKey}
                className="max-w-none!"
              />
            </div>

            <div className="min-w-0 w-full">
              <CommentPinBoard
                initialPins={DEFAULT_COMMENT_PINS}
                showResolved={false}
                allowPinDrop
                pinScale={1.0}
                accentColor="#3B82F6"
                className="max-w-none!"
              />
            </div>

            <div className="min-w-0 w-full">
              <VersionHistoryRail
                checkpoints={DEFAULT_VERSION_CHECKPOINTS}
                defaultVersion="v2.4.6"
                showDiffStats
                compact={false}
                accentColor="#3B82F6"
                className="max-w-none!"
              />
            </div>

            <div className="min-w-0 w-full">
              <ActivityFeedStream
                events={DEFAULT_ACTIVITY_EVENTS}
                defaultFilter="all"
                autoStream
                showMetadata
                maxItems={6}
                accentColor="#3B82F6"
                className="max-w-none!"
              />
            </div>
          </div>
        )}

        {activeTab === 'color-motion' && (
          <div className="space-y-4">
            {/* Token Preset Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1E2230] bg-[#0F1117] px-3.5 py-2.5">
              <div className="flex items-center gap-2 font-mono text-[11px] text-[#9499A6]">
                <Palette className="h-3.5 w-3.5 text-[#3B82F6]" strokeWidth={1.6} />
                <span>Design System Token Preset</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(Object.keys(TOKEN_THEMES) as DesignTokenThemeId[]).map((tid) => {
                  const active = themeId === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => handleThemeChange(tid)}
                      className={`rounded border px-2.5 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
                        active
                          ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                          : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                      }`}
                    >
                      {TOKEN_THEMES[tid].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 @[920px]:grid-cols-[1.18fr_0.82fr] gap-4">
              <div className="min-w-0 w-full">
                <ColorHarmonyWheel
                  harmony={activeTheme.harmony}
                  baseHue={activeTheme.baseHue}
                  saturation={82}
                  lightness={58}
                  spreadDeg={30}
                  className="max-w-none!"
                />
              </div>

              <div className="min-w-0 w-full">
                <CubicBezierEditor
                  preset={activeTheme.bezier}
                  durationMs={900}
                  snapToGrid={false}
                  showRunner
                  accentColor="#3B82F6"
                  replayKey={studioReplayKey}
                  className="max-w-none!"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 @[920px]:grid-cols-2 gap-4">
              <div className="min-w-0 w-full">
                <TypographyScaleLab
                  ratio={activeTheme.typeRatio}
                  basePx={16}
                  trackingEm={-0.02}
                  lineHeight={1.25}
                  accentColor="#3B82F6"
                  className="max-w-none!"
                />
              </div>

              <div className="min-w-0 w-full">
                <MeshGradientStudio
                  palette={activeTheme.meshPalette}
                  nodeCount={5}
                  diffusion={65}
                  grainIntensity={18}
                  autoDrift
                  accentColor="#3B82F6"
                  replayKey={studioReplayKey}
                  className="max-w-none!"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'node-flows' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1E2230] bg-[#0F1117] px-3.5 py-2.5">
              <div className="flex items-center gap-2 font-mono text-[11px] text-[#9499A6]">
                <Workflow className="h-3.5 w-3.5 text-[#3B82F6]" strokeWidth={1.6} />
                <span>Procedural Shader &amp; Token Compute Pipeline</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-[#636875]">
                <span className="rounded border border-[#1E2230] bg-[#0A0B0E] px-2 py-0.5 text-[#9499A6]">
                  Drag Nodes to Reposition
                </span>
                <span className="rounded border border-[#1E2230] bg-[#0A0B0E] px-2 py-0.5 text-[#60A5FA]">
                  Click Inputs / ALU to Mutate
                </span>
              </div>
            </div>

            <div className="min-w-0 w-full">
              <NodeGraphEditor
                initialX={6}
                initialY={4}
                pulseSpeed={1.2}
                showPackets
                showGrid
                accentColor="#3B82F6"
                replayKey={studioReplayKey}
                className="max-w-none!"
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default CollaborativeDesignStudioTemplate;
