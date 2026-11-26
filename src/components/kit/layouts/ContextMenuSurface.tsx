import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  ChevronRight,
  Copy,
  Download,
  FileCode2,
  FileImage,
  Grid,
  Layers,
  Lock,
  MoreHorizontal,
  MousePointerClick,
  RefreshCw,
  Search,
  Sliders,
  Trash2,
} from 'lucide-react';

export interface ContextMenuSubItem {
  id: string;
  label: string;
  shortcut?: string;
  icon: 'image' | 'code' | 'json' | 'align' | 'grid' | 'lock';
}

export interface ContextMenuItem {
  id: string;
  label: string;
  shortcut?: string;
  icon: 'search' | 'copy' | 'download' | 'sliders' | 'link' | 'refresh' | 'trash';
  danger?: boolean;
  dividerBefore?: boolean;
  children?: ContextMenuSubItem[];
}

export interface ContextMenuSurfaceProps {
  /** Show keyboard shortcut keycap hints beside menu actions */
  showShortcuts?: boolean;
  /** Width of the primary floating context menu in pixels (180 to 260) */
  menuWidth?: number;
  /** Hover delay in milliseconds before opening nested submenus (0 to 300) */
  submenuDelayMs?: number;
  /** Primary accent color for active highlights and focus ring */
  accentColor?: string;
  /** Optional callback fired whenever an item or sub-item is executed */
  onAction?: (actionId: string, label: string) => void;
  /** Optional outer container className */
  className?: string;
}

const CANVAS_NODES = [
  { id: 'node-hero', label: 'HeroContainer', type: 'Frame · 1280x640', status: 'Synced' },
  { id: 'node-plot', label: 'TelemetryPlot', type: 'Canvas · 60fps', status: 'Live' },
  { id: 'node-rail', label: 'NavRail', type: 'Layout · 216px', status: 'Pinned' },
];

const MENU_ITEMS: ContextMenuItem[] = [
  { id: 'inspect', label: 'Inspect Node', shortcut: 'Cmd+I', icon: 'search' },
  { id: 'duplicate', label: 'Duplicate Layer', shortcut: 'Cmd+D', icon: 'copy' },
  {
    id: 'export',
    label: 'Export Snapshot',
    icon: 'download',
    children: [
      { id: 'export-png', label: 'Export PNG (2x)', shortcut: 'Shift+E', icon: 'image' },
      { id: 'export-svg', label: 'Export SVG Vector', icon: 'code' },
      { id: 'export-json', label: 'Copy JSON Spec', icon: 'json' },
    ],
  },
  {
    id: 'transform',
    label: 'Transform',
    icon: 'sliders',
    children: [
      { id: 'align-center', label: 'Align Center', shortcut: 'Alt+H', icon: 'align' },
      { id: 'snap-grid', label: 'Snap to 8px Grid', icon: 'grid' },
      { id: 'lock-aspect', label: 'Lock Aspect Ratio', icon: 'lock' },
    ],
  },
  { id: 'copy-uri', label: 'Copy Resource URI', shortcut: 'Cmd+Shift+C', icon: 'link', dividerBefore: true },
  { id: 'reset-state', label: 'Reset State', shortcut: 'Cmd+R', icon: 'refresh' },
  { id: 'archive', label: 'Archive Node', shortcut: 'Del', icon: 'trash', danger: true, dividerBefore: true },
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

function renderItemIcon(icon: ContextMenuItem['icon'], color: string) {
  const cls = 'h-3.5 w-3.5 shrink-0';
  switch (icon) {
    case 'search':
      return <Search className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'copy':
      return <Copy className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'download':
      return <Download className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'sliders':
      return <Sliders className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'link':
      return <Layers className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'refresh':
      return <RefreshCw className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'trash':
      return <Trash2 className={cls} style={{ color }} strokeWidth={1.6} />;
  }
}

function renderSubIcon(icon: ContextMenuSubItem['icon'], color: string) {
  const cls = 'h-3.5 w-3.5 shrink-0';
  switch (icon) {
    case 'image':
      return <FileImage className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'code':
      return <FileCode2 className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'json':
      return <Copy className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'align':
      return <AlignCenter className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'grid':
      return <Grid className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'lock':
      return <Lock className={cls} style={{ color }} strokeWidth={1.6} />;
  }
}

export const ContextMenuSurface: React.FC<ContextMenuSurfaceProps> = ({
  showShortcuts = true,
  menuWidth = 220,
  submenuDelayMs = 100,
  accentColor = '#3B82F6',
  onAction,
  className = '',
}) => {
  const safeWidth = Math.max(180, Math.min(260, Number.isFinite(menuWidth) ? menuWidth : 220));
  const safeDelay = Math.max(0, Math.min(300, Number.isFinite(submenuDelayMs) ? submenuDelayMs : 100));

  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [menuPos, setMenuPos] = useState<{ x: number; y: number }>({ x: 180, y: 84 });
  const [flipSubLeft, setFlipSubLeft] = useState<boolean>(false);
  const [selectedNode, setSelectedNode] = useState<string>('HeroContainer');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [openSubId, setOpenSubId] = useState<string | null>(null);
  const [activeSubIndex, setActiveSubIndex] = useState<number>(0);
  const [actionCount, setActionCount] = useState<number>(0);
  const [lastAction, setLastAction] = useState<string>('Right-click surface or press Open Menu');

  const stageRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);
  const submenuTimerRef = useRef<number>(0);

  const clearSubTimer = useCallback(() => {
    if (submenuTimerRef.current) {
      window.clearTimeout(submenuTimerRef.current);
      submenuTimerRef.current = 0;
    }
  }, []);

  const closeMenu = useCallback(() => {
    clearSubTimer();
    setIsOpen(false);
    setOpenSubId(null);
  }, [clearSubTimer]);

  const openMenuAt = useCallback(
    (clientX: number, clientY: number, nodeLabel?: string) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const approxHeight = 264;
      const rawX = clientX - rect.left;
      const rawY = clientY - rect.top;

      const clampedX = Math.max(12, Math.min(rawX, Math.max(12, rect.width - safeWidth - 12)));
      const clampedY = Math.max(48, Math.min(rawY, Math.max(48, rect.height - approxHeight - 40)));
      const shouldFlip = clampedX + safeWidth + 178 > rect.width;

      if (nodeLabel) {
        setSelectedNode(nodeLabel);
      }
      setMenuPos({ x: clampedX, y: clampedY });
      setFlipSubLeft(shouldFlip);
      setActiveIndex(0);
      setOpenSubId(null);
      setActiveSubIndex(0);
      setIsOpen(true);
    },
    [safeWidth],
  );

  useEffect(() => {
    if (isOpen && menuRef.current) {
      menuRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (menuRef.current && target && menuRef.current.contains(target)) {
        return;
      }
      if (triggerBtnRef.current && target && triggerBtnRef.current.contains(target)) {
        return;
      }
      closeMenu();
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [isOpen, closeMenu]);

  useEffect(() => {
    return () => clearSubTimer();
  }, [clearSubTimer]);

  const dispatchAction = useCallback(
    (actionId: string, label: string) => {
      setActionCount((c) => c + 1);
      setLastAction(`${label} -> ${selectedNode} (${Math.round(menuPos.x)}, ${Math.round(menuPos.y)})`);
      onAction?.(actionId, label);
      closeMenu();
    },
    [closeMenu, menuPos.x, menuPos.y, onAction, selectedNode],
  );

  const scheduleSubmenu = (item: ContextMenuItem) => {
    clearSubTimer();
    if (!item.children || item.children.length === 0) {
      setOpenSubId(null);
      return;
    }
    if (safeDelay === 0) {
      setOpenSubId(item.id);
      setActiveSubIndex(0);
      return;
    }
    submenuTimerRef.current = window.setTimeout(() => {
      setOpenSubId(item.id);
      setActiveSubIndex(0);
    }, safeDelay);
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const activeItem = MENU_ITEMS[activeIndex];
    const subItems = openSubId
      ? MENU_ITEMS.find((m) => m.id === openSubId)?.children ?? []
      : [];

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (openSubId) {
        setOpenSubId(null);
      } else {
        closeMenu();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (openSubId && subItems.length > 0) {
        setActiveSubIndex((i) => (i + 1) % subItems.length);
      } else {
        setActiveIndex((i) => (i + 1) % MENU_ITEMS.length);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (openSubId && subItems.length > 0) {
        setActiveSubIndex((i) => (i - 1 + subItems.length) % subItems.length);
      } else {
        setActiveIndex((i) => (i - 1 + MENU_ITEMS.length) % MENU_ITEMS.length);
      }
      return;
    }

    if (e.key === 'ArrowRight') {
      if (activeItem?.children && activeItem.children.length > 0) {
        e.preventDefault();
        clearSubTimer();
        setOpenSubId(activeItem.id);
        setActiveSubIndex(0);
      }
      return;
    }

    if (e.key === 'ArrowLeft') {
      if (openSubId) {
        e.preventDefault();
        setOpenSubId(null);
      }
      return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (openSubId && subItems[activeSubIndex]) {
        const sub = subItems[activeSubIndex];
        dispatchAction(sub.id, sub.label);
      } else if (activeItem) {
        if (activeItem.children && activeItem.children.length > 0) {
          setOpenSubId(activeItem.id);
          setActiveSubIndex(0);
        } else {
          dispatchAction(activeItem.id, activeItem.label);
        }
      }
    }
  };

  return (
    <div
      ref={stageRef}
      onContextMenu={(e) => {
        e.preventDefault();
        openMenuAt(e.clientX, e.clientY);
      }}
      className={`relative flex min-h-[390px] w-full max-w-[660px] flex-col justify-between overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl select-none ${className}`}
    >
      {/* Top Bar with Explicit Trigger Button */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#12151E] px-4 py-2.5">
        <div className="flex items-center gap-2 font-mono text-[11px] text-[#9499A6]">
          <MousePointerClick className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          <span>CONTEXT SURFACE // {selectedNode}</span>
        </div>

        <button
          ref={triggerBtnRef}
          type="button"
          onClick={(e) => {
            if (isOpen) {
              closeMenu();
              return;
            }
            const rect = e.currentTarget.getBoundingClientRect();
            openMenuAt(rect.left, rect.bottom + 6, selectedNode);
          }}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 hover:bg-[#1C202B] cursor-pointer"
        >
          <MoreHorizontal className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.6} />
          <span>{isOpen ? 'Close Menu' : 'Open Menu'}</span>
        </button>
      </div>

      {/* Interactive Node Target Surface */}
      <div className="relative flex flex-1 flex-col items-center justify-center gap-4 p-6 bg-[#0A0B0E]/60">
        <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#636875]">
          Right-click any node card or surface area · Use Arrow keys + Enter
        </p>

        <div className="grid w-full max-w-[540px] grid-cols-1 sm:grid-cols-3 gap-3">
          {CANVAS_NODES.map((node) => {
            const selected = selectedNode === node.label;
            return (
              <div
                key={node.id}
                onClick={() => setSelectedNode(node.label)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  openMenuAt(e.clientX, e.clientY, node.label);
                }}
                style={{
                  borderColor: selected ? hexToRgba(accentColor, 0.6) : '#1E2230',
                  backgroundColor: selected ? hexToRgba(accentColor, 0.08) : '#12151E',
                }}
                className="rounded-lg border p-3.5 transition-colors hover:border-[#2A2F40] cursor-context-menu"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-[#636875]">{node.status}</span>
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: selected ? accentColor : '#2A2F40' }}
                  />
                </div>
                <div className="mt-2 text-[12.5px] font-semibold text-[#ECEEF2]">{node.label}</div>
                <div className="mt-0.5 font-mono text-[10.5px] text-[#9499A6]">{node.type}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Action Readout Console Strip */}
      <div className="flex items-center justify-between gap-3 border-t border-[#1E2230] bg-[#12151E] px-4 py-2 font-mono text-[10.5px]">
        <div className="truncate text-[#9499A6]">
          <span className="text-[#636875]">DISPATCH: </span>
          <span className="text-[#ECEEF2]">{lastAction}</span>
        </div>
        <span className="shrink-0 rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 tabular-nums text-[#636875]">
          EXEC #{actionCount}
        </span>
      </div>

      {/* Bounded Context Menu + Nested Submenu */}
      {isOpen && (
        <div
          ref={menuRef}
          role="menu"
          tabIndex={0}
          onKeyDown={handleMenuKeyDown}
          style={{
            left: `${menuPos.x}px`,
            top: `${menuPos.y}px`,
            width: `${safeWidth}px`,
          }}
          className="absolute z-30 rounded-lg border border-[#2A2F40] bg-[#141720] p-1 shadow-2xl outline-none"
        >
          {MENU_ITEMS.map((item, idx) => {
            const isHighlighted = idx === activeIndex;
            const hasChildren = Boolean(item.children && item.children.length > 0);
            const subOpen = openSubId === item.id;
            const iconColor = item.danger
              ? '#EF4444'
              : isHighlighted
                ? accentColor
                : '#9499A6';

            return (
              <React.Fragment key={item.id}>
                {item.dividerBefore && <div className="my-1 h-px bg-[#1E2230]" />}
                <div
                  className="relative"
                  onMouseEnter={() => {
                    setActiveIndex(idx);
                    scheduleSubmenu(item);
                  }}
                >
                  <button
                    type="button"
                    role="menuitem"
                    aria-haspopup={hasChildren ? 'menu' : undefined}
                    aria-expanded={hasChildren ? subOpen : undefined}
                    onClick={() => {
                      if (hasChildren) {
                        clearSubTimer();
                        setOpenSubId(subOpen ? null : item.id);
                        setActiveSubIndex(0);
                      } else {
                        dispatchAction(item.id, item.label);
                      }
                    }}
                    style={{
                      backgroundColor: isHighlighted
                        ? item.danger
                          ? 'rgba(239, 68, 68, 0.14)'
                          : hexToRgba(accentColor, 0.15)
                        : 'transparent',
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-[12px] transition-colors cursor-pointer ${
                      item.danger
                        ? 'text-[#FCA5A5]'
                        : isHighlighted
                          ? 'text-[#ECEEF2]'
                          : 'text-[#9499A6]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {renderItemIcon(item.icon, iconColor)}
                      <span className="truncate">{item.label}</span>
                    </span>

                    {hasChildren ? (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#636875]" strokeWidth={1.6} />
                    ) : (
                      showShortcuts &&
                      item.shortcut && (
                        <span className="shrink-0 rounded border border-[#2A2F40] bg-[#0F1117] px-1.5 py-0.5 font-mono text-[9.5px] text-[#636875]">
                          {item.shortcut}
                        </span>
                      )
                    )}
                  </button>

                  {/* Nested Submenu */}
                  {hasChildren && subOpen && item.children && (
                    <div
                      role="menu"
                      style={{
                        width: '172px',
                        left: flipSubLeft ? '-176px' : `${safeWidth - 4}px`,
                        top: '-4px',
                      }}
                      className="absolute z-40 rounded-lg border border-[#2A2F40] bg-[#141720] p-1 shadow-2xl"
                    >
                      {item.children.map((sub, subIdx) => {
                        const subActive = subIdx === activeSubIndex;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            role="menuitem"
                            onMouseEnter={() => setActiveSubIndex(subIdx)}
                            onClick={(e) => {
                              e.stopPropagation();
                              dispatchAction(sub.id, sub.label);
                            }}
                            style={{
                              backgroundColor: subActive
                                ? hexToRgba(accentColor, 0.16)
                                : 'transparent',
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-[11.5px] cursor-pointer ${
                              subActive ? 'text-[#ECEEF2]' : 'text-[#9499A6]'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              {renderSubIcon(sub.icon, subActive ? accentColor : '#9499A6')}
                              <span className="truncate">{sub.label}</span>
                            </span>
                            {showShortcuts && sub.shortcut && (
                              <span className="shrink-0 font-mono text-[9.5px] text-[#636875]">
                                {sub.shortcut}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </React.Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
};
