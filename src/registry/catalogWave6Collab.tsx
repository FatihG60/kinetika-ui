import type { ComponentEntry } from '../types/studio';

import { LiveCursorPresence } from '../components/kit/collab/LiveCursorPresence';
import { CommentPinBoard } from '../components/kit/collab/CommentPinBoard';
import {
  PresenceAvatarStack,
  type AvatarSize,
} from '../components/kit/collab/PresenceAvatarStack';
import {
  ActivityFeedStream,
  type ActivityFilter,
} from '../components/kit/collab/ActivityFeedStream';
import { PermissionMatrix } from '../components/kit/collab/PermissionMatrix';
import {
  NotificationCenter,
  type NotificationTab,
} from '../components/kit/collab/NotificationCenter';
import { VersionHistoryRail } from '../components/kit/collab/VersionHistoryRail';
import { ReactionPickerBar } from '../components/kit/collab/ReactionPickerBar';

import LiveCursorPresenceSource from '../components/kit/collab/LiveCursorPresence.tsx?raw';
import CommentPinBoardSource from '../components/kit/collab/CommentPinBoard.tsx?raw';
import PresenceAvatarStackSource from '../components/kit/collab/PresenceAvatarStack.tsx?raw';
import ActivityFeedStreamSource from '../components/kit/collab/ActivityFeedStream.tsx?raw';
import PermissionMatrixSource from '../components/kit/collab/PermissionMatrix.tsx?raw';
import NotificationCenterSource from '../components/kit/collab/NotificationCenter.tsx?raw';
import VersionHistoryRailSource from '../components/kit/collab/VersionHistoryRail.tsx?raw';
import ReactionPickerBarSource from '../components/kit/collab/ReactionPickerBar.tsx?raw';

export const WAVE6_COLLAB_CATALOG: ComponentEntry[] = [
  {
    id: 'live-cursor-presence',
    name: 'LiveCursorPresence',
    category: 'collab',
    family: 'Multiplayer Presence',
    engine: 'physics',
    isNew: true,
    summary:
      'Interactive multiplayer canvas stage with smoothly interpolated peer cursors (Maya, Tariq, Sora) gliding along curves, fading SVG trails, and click-to-ping ripple rings.',
    tags: ['cursors', 'multiplayer', 'presence', 'realtime', 'ping'],
    supportsReplay: true,
    defaults: {
      peerCount: 3,
      speed: 1.0,
      showTrails: true,
      showStatusTags: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Full Mesh (3 Peers)',
        values: {
          peerCount: 3,
          speed: 1.0,
          showTrails: true,
          showStatusTags: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Velocity Pair',
        values: {
          peerCount: 2,
          speed: 1.6,
          showTrails: true,
          showStatusTags: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Minimal Solo Focus',
        values: {
          peerCount: 1,
          speed: 0.6,
          showTrails: false,
          showStatusTags: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'peerCount',
        label: 'Active Peers',
        type: 'range',
        min: 1,
        max: 3,
        step: 1,
      },
      {
        key: 'speed',
        label: 'Motion Speed',
        type: 'range',
        min: 0.4,
        max: 2.0,
        step: 0.2,
        unit: 'x',
      },
      { key: 'showTrails', label: 'Motion Trails', type: 'boolean' },
      { key: 'showStatusTags', label: 'Action Badges', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'peerCount',
        type: 'number',
        defaultValue: '3',
        description: 'Number of simulated remote peer cursors displayed on the stage (1 to 3).',
      },
      {
        name: 'speed',
        type: 'number',
        defaultValue: '1.0',
        description: 'Motion speed multiplier for peer cursor path traversal.',
      },
      {
        name: 'showTrails',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders fading SVG breadcrumb motion trails behind each cursor.',
      },
      {
        name: 'showStatusTags',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays live action descriptions beside each collaborator badge.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for local ping ripples and reticle.',
      },
      {
        name: 'peers',
        type: 'CursorPeer[]',
        defaultValue: 'DEFAULT_CURSOR_PEERS',
        description: 'Optional custom collaborator roster and parametric trajectories.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to reset cursor phases and emit a center sync ping.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer stage container.',
      },
    ],
    sourceCode: LiveCursorPresenceSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <LiveCursorPresence
          peerCount={Number(props.peerCount ?? 3)}
          speed={Number(props.speed ?? 1.0)}
          showTrails={Boolean(props.showTrails ?? true)}
          showStatusTags={Boolean(props.showStatusTags ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click anywhere inside the multiplayer canvas to emit a broadcast ping ripple
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<LiveCursorPresence\n  peerCount={${Number(props.peerCount ?? 3)}}\n  speed={${Number(props.speed ?? 1.0)}}\n  showTrails={${Boolean(props.showTrails ?? true)}}\n  showStatusTags={${Boolean(props.showStatusTags ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'comment-pin-board',
    name: 'CommentPinBoard',
    category: 'collab',
    family: 'Spatial Annotations',
    engine: 'physics',
    isNew: true,
    summary:
      'Spatial review canvas with numbered annotation pins: click anywhere on the wireframe blueprint to drop a pin, open bounded reply threads, and resolve or reopen feedback.',
    tags: ['comments', 'pins', 'annotations', 'review', 'spatial'],
    supportsReplay: false,
    defaults: {
      showResolved: false,
      allowPinDrop: true,
      pinScale: 1.0,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Active Review Mode',
        values: {
          showResolved: false,
          allowPinDrop: true,
          pinScale: 1.0,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Full Audit History',
        values: {
          showResolved: true,
          allowPinDrop: true,
          pinScale: 1.2,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Locked Inspection',
        values: {
          showResolved: true,
          allowPinDrop: false,
          pinScale: 0.9,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      { key: 'showResolved', label: 'Show Resolved Pins', type: 'boolean' },
      { key: 'allowPinDrop', label: 'Allow Pin Drop', type: 'boolean' },
      {
        key: 'pinScale',
        label: 'Pin Scale',
        type: 'range',
        min: 0.8,
        max: 1.4,
        step: 0.1,
        unit: 'x',
      },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'initialPins',
        type: 'CommentPin[]',
        defaultValue: 'DEFAULT_COMMENT_PINS',
        description: 'Initial set of numbered spatial annotation pins and replies.',
      },
      {
        name: 'showResolved',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Includes resolved pins in the default board filter.',
      },
      {
        name: 'allowPinDrop',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Enables dropping new numbered pins when clicking empty canvas space.',
      },
      {
        name: 'pinScale',
        type: 'number',
        defaultValue: '1.0',
        description: 'Visual scale multiplier for pin markers (0.8 to 1.4).',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary accent color for open pin markers and submit actions.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer board container.',
      },
    ],
    sourceCode: CommentPinBoardSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <CommentPinBoard
          showResolved={Boolean(props.showResolved ?? false)}
          allowPinDrop={Boolean(props.allowPinDrop ?? true)}
          pinScale={Number(props.pinScale ?? 1.0)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click blueprint surface to drop a pin · Click any numbered pin to reply or resolve
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<CommentPinBoard\n  showResolved={${Boolean(props.showResolved ?? false)}}\n  allowPinDrop={${Boolean(props.allowPinDrop ?? true)}}\n  pinScale={${Number(props.pinScale ?? 1.0)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'presence-avatar-stack',
    name: 'PresenceAvatarStack',
    category: 'collab',
    family: 'Multiplayer Presence',
    engine: 'svg',
    isNew: true,
    summary:
      'Overlapping SVG monogram avatar cluster with live status rings (active, typing, idle), hover fan spread, overlap tightness control, and filterable +N overflow roster popover.',
    tags: ['avatars', 'presence', 'svg', 'monogram', 'status'],
    supportsReplay: false,
    defaults: {
      maxVisible: 4,
      overlapPx: 10,
      fanOnHover: true,
      showStatusPulse: true,
      size: 'md',
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Studio Header Stack',
        values: {
          maxVisible: 4,
          overlapPx: 10,
          fanOnHover: true,
          showStatusPulse: true,
          size: 'md',
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Wide Fan Cluster',
        values: {
          maxVisible: 6,
          overlapPx: 6,
          fanOnHover: true,
          showStatusPulse: true,
          size: 'lg',
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Dense Compact Dock',
        values: {
          maxVisible: 3,
          overlapPx: 14,
          fanOnHover: false,
          showStatusPulse: false,
          size: 'sm',
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'maxVisible',
        label: 'Visible Avatars',
        type: 'range',
        min: 3,
        max: 7,
        step: 1,
      },
      {
        key: 'overlapPx',
        label: 'Overlap Tightness',
        type: 'range',
        min: 4,
        max: 20,
        step: 2,
        unit: 'px',
      },
      {
        key: 'size',
        label: 'Avatar Size',
        type: 'select',
        options: [
          { label: 'Small (32px)', value: 'sm' },
          { label: 'Medium (40px)', value: 'md' },
          { label: 'Large (48px)', value: 'lg' },
        ],
      },
      { key: 'fanOnHover', label: 'Fan On Hover', type: 'boolean' },
      { key: 'showStatusPulse', label: 'Live Status Pulse', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'members',
        type: 'PresenceMember[]',
        defaultValue: 'DEFAULT_PRESENCE_MEMBERS',
        description: 'Collaborator records with geometric initials, roles, and live status.',
      },
      {
        name: 'maxVisible',
        type: 'number',
        defaultValue: '4',
        description: 'Maximum visible avatars before collapsing remaining members into +N.',
      },
      {
        name: 'overlapPx',
        type: 'number',
        defaultValue: '10',
        description: 'Horizontal overlap tightness in pixels between adjacent avatars.',
      },
      {
        name: 'fanOnHover',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Spreads stacked avatars outward smoothly when hovered.',
      },
      {
        name: 'showStatusPulse',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Animates live activity pulse and typing dots on active members.',
      },
      {
        name: 'size',
        type: "'sm' | 'md' | 'lg'",
        defaultValue: "'md'",
        description: 'Avatar diameter preset across the cluster.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent color applied to typing status rings and active controls.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer presence card.',
      },
    ],
    sourceCode: PresenceAvatarStackSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <PresenceAvatarStack
          maxVisible={Number(props.maxVisible ?? 4)}
          overlapPx={Number(props.overlapPx ?? 10)}
          fanOnHover={Boolean(props.fanOnHover ?? true)}
          showStatusPulse={Boolean(props.showStatusPulse ?? true)}
          size={(props.size as AvatarSize) ?? 'md'}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Hover stack to spread avatars · Click +N pill to filter full session roster
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<PresenceAvatarStack\n  maxVisible={${Number(props.maxVisible ?? 4)}}\n  overlapPx={${Number(props.overlapPx ?? 10)}}\n  fanOnHover={${Boolean(props.fanOnHover ?? true)}}\n  showStatusPulse={${Boolean(props.showStatusPulse ?? true)}}\n  size="${String(props.size ?? 'md')}"\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'activity-feed-stream',
    name: 'ActivityFeedStream',
    category: 'collab',
    family: 'Activity & Feeds',
    engine: 'physics',
    isNew: true,
    summary:
      'Real-time workspace event timeline featuring category filters (All, Commits, Comments, Deploys), live event simulation, tabular timestamps, and collapsible metadata drawers.',
    tags: ['activity', 'feed', 'timeline', 'commits', 'deploys'],
    supportsReplay: false,
    defaults: {
      defaultFilter: 'all',
      autoStream: false,
      showMetadata: true,
      maxItems: 8,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'All Workspace Events',
        values: {
          defaultFilter: 'all',
          autoStream: false,
          showMetadata: true,
          maxItems: 8,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Live Streaming Feed',
        values: {
          defaultFilter: 'all',
          autoStream: true,
          showMetadata: true,
          maxItems: 10,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Deployments Only',
        values: {
          defaultFilter: 'deploy',
          autoStream: false,
          showMetadata: false,
          maxItems: 6,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'defaultFilter',
        label: 'Category Filter',
        type: 'select',
        options: [
          { label: 'All Events', value: 'all' },
          { label: 'Commits', value: 'commit' },
          { label: 'Comments', value: 'comment' },
          { label: 'Deploys', value: 'deploy' },
        ],
      },
      {
        key: 'maxItems',
        label: 'Feed Capacity',
        type: 'range',
        min: 4,
        max: 12,
        step: 2,
      },
      { key: 'autoStream', label: 'Auto Stream Events', type: 'boolean' },
      { key: 'showMetadata', label: 'Metadata Chips', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'events',
        type: 'ActivityEvent[]',
        defaultValue: 'DEFAULT_ACTIVITY_EVENTS',
        description: 'Initial chronological feed events across commits, comments, and deploys.',
      },
      {
        name: 'defaultFilter',
        type: "'all' | 'commit' | 'comment' | 'deploy'",
        defaultValue: "'all'",
        description: 'Initial active event category filter tab.',
      },
      {
        name: 'autoStream',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Periodically appends simulated live workspace events when visible.',
      },
      {
        name: 'showMetadata',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays clickable metadata chips that expand structured payload rows.',
      },
      {
        name: 'maxItems',
        type: 'number',
        defaultValue: '8',
        description: 'Maximum number of events retained in the active stream list (4 to 12).',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for active filters and simulated arrivals.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the feed container.',
      },
    ],
    sourceCode: ActivityFeedStreamSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <ActivityFeedStream
          defaultFilter={(props.defaultFilter as ActivityFilter) ?? 'all'}
          autoStream={Boolean(props.autoStream ?? false)}
          showMetadata={Boolean(props.showMetadata ?? true)}
          maxItems={Number(props.maxItems ?? 8)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click Simulate Event to push live telemetry · Expand metadata chips to inspect payloads
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ActivityFeedStream\n  defaultFilter="${String(props.defaultFilter ?? 'all')}"\n  autoStream={${Boolean(props.autoStream ?? false)}}\n  showMetadata={${Boolean(props.showMetadata ?? true)}}\n  maxItems={${Number(props.maxItems ?? 8)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'permission-matrix',
    name: 'PermissionMatrix',
    category: 'collab',
    family: 'Access Control',
    engine: 'physics',
    isNew: true,
    summary:
      'RBAC role-capability matrix across Owner, Maintainer, Editor, and Viewer roles with cascading hierarchy switches, lock indicators for inherited and policy-locked permissions, search filter, and JSON export preview.',
    tags: ['rbac', 'permissions', 'roles', 'security', 'matrix'],
    supportsReplay: false,
    defaults: {
      enforceHierarchy: true,
      showJsonPreview: false,
      compact: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Strict Cascading RBAC',
        values: {
          enforceHierarchy: true,
          showJsonPreview: false,
          compact: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'JSON Policy Inspector',
        values: {
          enforceHierarchy: true,
          showJsonPreview: true,
          compact: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Compact Independent Grid',
        values: {
          enforceHierarchy: false,
          showJsonPreview: false,
          compact: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      { key: 'enforceHierarchy', label: 'Cascade Hierarchy', type: 'boolean' },
      { key: 'showJsonPreview', label: 'JSON Preview Mode', type: 'boolean' },
      { key: 'compact', label: 'Compact Rows', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'enforceHierarchy',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Cascades capability grants upward and revocations downward across roles.',
      },
      {
        name: 'showJsonPreview',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Switches the matrix view to a copyable JSON RBAC policy document.',
      },
      {
        name: 'compact',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Hides capability descriptions for denser matrix scanning.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for enabled RBAC switches and active mode pills.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer matrix panel.',
      },
    ],
    sourceCode: PermissionMatrixSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <PermissionMatrix
          enforceHierarchy={Boolean(props.enforceHierarchy ?? true)}
          showJsonPreview={Boolean(props.showJsonPreview ?? false)}
          compact={Boolean(props.compact ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Toggle Editor/Viewer switches to observe cascading inheritance · Switch to JSON Policy
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<PermissionMatrix\n  enforceHierarchy={${Boolean(props.enforceHierarchy ?? true)}}\n  showJsonPreview={${Boolean(props.showJsonPreview ?? false)}}\n  compact={${Boolean(props.compact ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'notification-center',
    name: 'NotificationCenter',
    category: 'collab',
    family: 'Activity & Feeds',
    engine: 'physics',
    isNew: true,
    summary:
      'Structured notification inbox with All, Unread, and Mentions tabs, live unread counter pill, mark-all-read action, individual archive controls, and crisp Lucide category badges.',
    tags: ['notifications', 'inbox', 'mentions', 'unread', 'alerts'],
    supportsReplay: true,
    defaults: {
      defaultTab: 'all',
      showArchiveAction: true,
      compact: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Full Workspace Inbox',
        values: {
          defaultTab: 'all',
          showArchiveAction: true,
          compact: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Unread Triage Queue',
        values: {
          defaultTab: 'unread',
          showArchiveAction: true,
          compact: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Compact Mentions',
        values: {
          defaultTab: 'mentions',
          showArchiveAction: false,
          compact: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'defaultTab',
        label: 'Active Tab',
        type: 'select',
        options: [
          { label: 'All', value: 'all' },
          { label: 'Unread', value: 'unread' },
          { label: 'Mentions', value: 'mentions' },
        ],
      },
      { key: 'showArchiveAction', label: 'Archive Buttons', type: 'boolean' },
      { key: 'compact', label: 'Compact Density', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'initialNotifications',
        type: 'NotificationItem[]',
        defaultValue: 'DEFAULT_NOTIFICATIONS',
        description: 'Initial array of mention, review, security, and deploy notifications.',
      },
      {
        name: 'defaultTab',
        type: "'all' | 'unread' | 'mentions'",
        defaultValue: "'all'",
        description: 'Active inbox filter tab.',
      },
      {
        name: 'showArchiveAction',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays individual dismiss/archive controls on notification rows.',
      },
      {
        name: 'compact',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Hides preview body lines for compact notification rows.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for unread pills and mention icons.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key to restore the default inbox state.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer inbox card.',
      },
    ],
    sourceCode: NotificationCenterSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <NotificationCenter
          defaultTab={(props.defaultTab as NotificationTab) ?? 'all'}
          showArchiveAction={Boolean(props.showArchiveAction ?? true)}
          compact={Boolean(props.compact ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click rows to toggle read state · Use Alert button to test incoming notifications
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<NotificationCenter\n  defaultTab="${String(props.defaultTab ?? 'all')}"\n  showArchiveAction={${Boolean(props.showArchiveAction ?? true)}}\n  compact={${Boolean(props.compact ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'version-history-rail',
    name: 'VersionHistoryRail',
    category: 'collab',
    family: 'History & Feedback',
    engine: 'physics',
    isNew: true,
    summary:
      'Checkpoint revision rail (v2.4.1 to v2.4.6) paired with author chips, +add/-del diff stat pills, selectable snapshot file inspection, and a two-step checkpoint restore confirmation flow.',
    tags: ['versioning', 'history', 'checkpoints', 'diffs', 'restore'],
    supportsReplay: false,
    defaults: {
      defaultVersion: 'v2.4.6',
      showDiffStats: true,
      compact: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Latest Release Inspector',
        values: {
          defaultVersion: 'v2.4.6',
          showDiffStats: true,
          compact: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Rollback Candidate (v2.4.4)',
        values: {
          defaultVersion: 'v2.4.4',
          showDiffStats: true,
          compact: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Compact Timeline Rail',
        values: {
          defaultVersion: 'v2.4.5',
          showDiffStats: false,
          compact: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'defaultVersion',
        label: 'Selected Snapshot',
        type: 'select',
        options: [
          { label: 'v2.4.6 (Latest)', value: 'v2.4.6' },
          { label: 'v2.4.5 (RBAC Locks)', value: 'v2.4.5' },
          { label: 'v2.4.4 (Pin Bounds)', value: 'v2.4.4' },
          { label: 'v2.4.3 (Stream Chips)', value: 'v2.4.3' },
          { label: 'v2.4.2 (Inbox Tabs)', value: 'v2.4.2' },
          { label: 'v2.4.1 (Base Tokens)', value: 'v2.4.1' },
        ],
      },
      { key: 'showDiffStats', label: 'Diff Stat Pills', type: 'boolean' },
      { key: 'compact', label: 'Compact Rail', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'checkpoints',
        type: 'VersionCheckpoint[]',
        defaultValue: 'DEFAULT_VERSION_CHECKPOINTS',
        description: 'Ordered revision checkpoints with author metadata and file diffs.',
      },
      {
        name: 'defaultVersion',
        type: 'string',
        defaultValue: "'v2.4.6'",
        description: 'Initially selected checkpoint version inspected on the right panel.',
      },
      {
        name: 'showDiffStats',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays +add/-del diff counters on rail nodes and file rows.',
      },
      {
        name: 'compact',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Applies tighter vertical spacing to revision rail entries.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for active rail indicators and restore CTA.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer timeline panel.',
      },
    ],
    sourceCode: VersionHistoryRailSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-1">
        <VersionHistoryRail
          defaultVersion={String(props.defaultVersion ?? 'v2.4.6')}
          showDiffStats={Boolean(props.showDiffStats ?? true)}
          compact={Boolean(props.compact ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click older checkpoints (v2.4.1..v2.4.5) to inspect diffs and confirm rollback
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<VersionHistoryRail\n  defaultVersion="${String(props.defaultVersion ?? 'v2.4.6')}"\n  showDiffStats={${Boolean(props.showDiffStats ?? true)}}\n  compact={${Boolean(props.compact ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'reaction-picker-bar',
    name: 'ReactionPickerBar',
    category: 'collab',
    family: 'History & Feedback',
    engine: 'svg',
    isNew: true,
    summary:
      'Floating reaction bar with animated tabular counters, toggleable reaction pills, and an expandable quick-add Lucide SVG icon picker with zero Unicode emojis.',
    tags: ['reactions', 'feedback', 'lucide', 'svg', 'counters'],
    supportsReplay: false,
    defaults: {
      allowMultiReact: true,
      showTotalCount: true,
      showPickerOnStart: false,
      pillSpacing: 6,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Multi-Reaction Bar',
        values: {
          allowMultiReact: true,
          showTotalCount: true,
          showPickerOnStart: false,
          pillSpacing: 6,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Expanded Picker Dock',
        values: {
          allowMultiReact: true,
          showTotalCount: true,
          showPickerOnStart: true,
          pillSpacing: 8,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Single-Vote Compact',
        values: {
          allowMultiReact: false,
          showTotalCount: false,
          showPickerOnStart: false,
          pillSpacing: 4,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'pillSpacing',
        label: 'Pill Spacing',
        type: 'range',
        min: 4,
        max: 12,
        step: 2,
        unit: 'px',
      },
      { key: 'allowMultiReact', label: 'Allow Multi-React', type: 'boolean' },
      { key: 'showTotalCount', label: 'Show Total Count', type: 'boolean' },
      { key: 'showPickerOnStart', label: 'Open Icon Picker', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'initialReactions',
        type: 'ReactionEntry[]',
        defaultValue: 'DEFAULT_REACTIONS',
        description: 'Initial array of Lucide icon reaction pills, counts, and reactor lists.',
      },
      {
        name: 'allowMultiReact',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Allows selecting multiple reactions or enforces single-vote exclusivity.',
      },
      {
        name: 'showTotalCount',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays the cumulative reaction tally on the right edge of the bar.',
      },
      {
        name: 'showPickerOnStart',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Opens the quick-add Lucide icon grid popover on initial render.',
      },
      {
        name: 'pillSpacing',
        type: 'number',
        defaultValue: '6',
        description: 'Horizontal gap spacing in pixels between reaction pills (4 to 12).',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for active reaction pill borders and icons.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer review frame.',
      },
    ],
    sourceCode: ReactionPickerBarSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ReactionPickerBar
          allowMultiReact={Boolean(props.allowMultiReact ?? true)}
          showTotalCount={Boolean(props.showTotalCount ?? true)}
          showPickerOnStart={Boolean(props.showPickerOnStart ?? false)}
          pillSpacing={Number(props.pillSpacing ?? 6)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click pills to toggle counts · Click + to open the crisp Lucide SVG reaction picker
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ReactionPickerBar\n  allowMultiReact={${Boolean(props.allowMultiReact ?? true)}}\n  showTotalCount={${Boolean(props.showTotalCount ?? true)}}\n  showPickerOnStart={${Boolean(props.showPickerOnStart ?? false)}}\n  pillSpacing={${Number(props.pillSpacing ?? 6)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
