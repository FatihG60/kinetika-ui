import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  FileCode2,
  FileJson,
  FileText,
  Folder,
  FolderOpen,
} from 'lucide-react';

export interface FileTreeNode {
  id: string;
  name: string;
  kind: 'folder' | 'file';
  language?: string;
  sizeBytes?: number;
  lines?: string[];
  children?: FileTreeNode[];
}

export interface FileTreeExplorerProps {
  /** Displays file line count badges next to file entries in the tree */
  showLineCounts?: boolean;
  /** Expands all directory folders initially on mount */
  defaultExpandAll?: boolean;
  /** Accent hex color applied to the active node highlight and breadcrumb */
  accentColor?: string;
  /** Optional custom directory tree data */
  tree?: FileTreeNode[];
  /** Optional utility classes applied to the outer IDE panel */
  className?: string;
}

interface FlatTreeItem {
  node: FileTreeNode;
  depth: number;
  parentId: string | null;
  path: FileTreeNode[];
}

const DEFAULT_TREE: FileTreeNode[] = [
  {
    id: 'root-src',
    name: 'src',
    kind: 'folder',
    children: [
      {
        id: 'folder-engine',
        name: 'engine',
        kind: 'folder',
        children: [
          {
            id: 'file-spring',
            name: 'spring.ts',
            kind: 'file',
            language: 'TypeScript',
            sizeBytes: 1840,
            lines: [
              'export interface SpringConfig {',
              '  stiffness: number;',
              '  damping: number;',
              '  precision?: number;',
              '}',
              '',
              'export function stepSpring(',
              '  value: number,',
              '  velocity: number,',
              '  target: number,',
              '  dt: number,',
              '  cfg: SpringConfig,',
              '): [number, number] {',
              '  const safeDt = Math.max(0, Math.min(dt, 0.05));',
              '  const force = (target - value) * cfg.stiffness;',
              '  const nextVel = (velocity + force * safeDt) * Math.exp(-cfg.damping * safeDt);',
              '  const nextVal = value + nextVel * safeDt;',
              '  return [nextVal, nextVel];',
              '}',
            ],
          },
          {
            id: 'file-scheduler',
            name: 'scheduler.ts',
            kind: 'file',
            language: 'TypeScript',
            sizeBytes: 1290,
            lines: [
              'export function createVisibilityGate(onTick: (dt: number) => void) {',
              '  let rafId = 0;',
              '  let last = 0;',
              '  const loop = (now: number) => {',
              '    if (document.hidden) {',
              '      last = 0;',
              '      rafId = requestAnimationFrame(loop);',
              '      return;',
              '    }',
              '    if (last === 0) last = now;',
              '    const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));',
              '    last = now;',
              '    onTick(dt);',
              '    rafId = requestAnimationFrame(loop);',
              '  };',
              '  rafId = requestAnimationFrame(loop);',
              '  return () => cancelAnimationFrame(rafId);',
              '}',
            ],
          },
        ],
      },
      {
        id: 'folder-telemetry',
        name: 'telemetry',
        kind: 'folder',
        children: [
          {
            id: 'file-ringbuffer',
            name: 'ringBuffer.ts',
            kind: 'file',
            language: 'TypeScript',
            sizeBytes: 980,
            lines: [
              'export class RingBuffer {',
              '  private readonly buf: Float32Array;',
              '  private head = 0;',
              '',
              '  constructor(capacity = 64) {',
              '    this.buf = new Float32Array(capacity);',
              '  }',
              '',
              '  push(sample: number): void {',
              '    if (!Number.isFinite(sample)) return;',
              '    this.buf[this.head % this.buf.length] = sample;',
              '    this.head += 1;',
              '  }',
              '}',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'file-manifest',
    name: 'manifest.json',
    kind: 'file',
    language: 'JSON',
    sizeBytes: 540,
    lines: [
      '{',
      '  "name": "@kinetika/runtime",',
      '  "version": "2.8.4",',
      '  "strict": true,',
      '  "targets": ["es2022", "react-19"],',
      '  "telemetry": {',
      '    "sampleWindowMs": 1200,',
      '    "reducedMotionAware": true',
      '  }',
      '}',
    ],
  },
  {
    id: 'file-readme',
    name: 'README.md',
    kind: 'file',
    language: 'Markdown',
    sizeBytes: 620,
    lines: [
      '# Kinetika Runtime Core',
      '',
      'Zero-dependency motion and telemetry primitives:',
      '- Deterministic spring solver with clamped delta time',
      '- Page-visibility pause and prefers-reduced-motion guards',
      '- Strict React 19 TypeScript exports',
    ],
  },
];

function collectAllFolderIds(nodes: FileTreeNode[]): string[] {
  const ids: string[] = [];
  for (const n of nodes) {
    if (n.kind === 'folder') {
      ids.push(n.id);
      if (n.children) ids.push(...collectAllFolderIds(n.children));
    }
  }
  return ids;
}

function findFirstFileId(nodes: FileTreeNode[]): string {
  for (const n of nodes) {
    if (n.kind === 'file') return n.id;
    if (n.children) {
      const found = findFirstFileId(n.children);
      if (found) return found;
    }
  }
  return nodes[0]?.id ?? '';
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function renderNodeIcon(node: FileTreeNode, isOpen: boolean, accentColor: string) {
  const props = { className: 'h-3.5 w-3.5 shrink-0', strokeWidth: 1.5 };
  if (node.kind === 'folder') {
    return isOpen ? (
      <FolderOpen {...props} style={{ color: accentColor }} />
    ) : (
      <Folder {...props} className="h-3.5 w-3.5 shrink-0 text-[#9499A6]" />
    );
  }
  if (node.name.endsWith('.json')) {
    return <FileJson {...props} className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />;
  }
  if (node.name.endsWith('.md')) {
    return <FileText {...props} className="h-3.5 w-3.5 shrink-0 text-[#9499A6]" />;
  }
  return <FileCode2 {...props} style={{ color: '#60A5FA' }} />;
}

export const FileTreeExplorer: React.FC<FileTreeExplorerProps> = ({
  showLineCounts = true,
  defaultExpandAll = true,
  accentColor = '#3B82F6',
  tree,
  className = '',
}) => {
  const rootNodes = useMemo(() => (tree && tree.length > 0 ? tree : DEFAULT_TREE), [tree]);

  const [expandedIds, setExpandedIds] = useState<Set<string>>(() =>
    defaultExpandAll ? new Set(collectAllFolderIds(rootNodes)) : new Set([rootNodes[0]?.id ?? '']),
  );
  const [selectedId, setSelectedId] = useState<string>(() => findFirstFileId(rootNodes));
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(680);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const indicatorRef = useRef<HTMLDivElement | null>(null);
  const targetIndicatorYRef = useRef<number>(0);
  const currentIndicatorYRef = useRef<number>(0);
  const velIndicatorRef = useRef<number>(0);

  // Sync expand-all toggle from inspector
  useEffect(() => {
    setExpandedIds(
      defaultExpandAll
        ? new Set(collectAllFolderIds(rootNodes))
        : new Set([rootNodes[0]?.id ?? '']),
    );
  }, [defaultExpandAll, rootNodes]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const updateWidth = (w: number) => {
      if (Number.isFinite(w) && w > 0) setContainerWidth(Math.round(w));
    };

    const rect = el.getBoundingClientRect();
    if (rect.width > 0) updateWidth(rect.width);

    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box) updateWidth(box.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const flatItems = useMemo<FlatTreeItem[]>(() => {
    const result: FlatTreeItem[] = [];
    const walk = (
      nodes: FileTreeNode[],
      depth: number,
      parentId: string | null,
      ancestors: FileTreeNode[],
    ) => {
      for (const node of nodes) {
        const path = [...ancestors, node];
        result.push({ node, depth, parentId, path });
        if (node.kind === 'folder' && expandedIds.has(node.id) && node.children) {
          walk(node.children, depth + 1, node.id, path);
        }
      }
    };
    walk(rootNodes, 0, null, []);
    return result;
  }, [expandedIds, rootNodes]);

  const selectedEntry = useMemo(
    () => flatItems.find((item) => item.node.id === selectedId) ?? flatItems[0],
    [flatItems, selectedId],
  );

  // Update spring target when selected item row position changes
  useEffect(() => {
    const activeId = selectedEntry?.node.id ?? selectedId;
    const rowEl = rowRefs.current.get(activeId);
    if (rowEl) {
      targetIndicatorYRef.current = rowEl.offsetTop;
    }
  }, [selectedEntry, selectedId, flatItems]);

  // Spring physics RAF loop for sliding active tree selection rail
  useEffect(() => {
    let reduced = prefersReducedMotion();
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
    };
    mql?.addEventListener('change', onMotionChange);

    let rafId = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      if (lastTime === 0) lastTime = now;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const target = targetIndicatorYRef.current;
      if (reduced) {
        currentIndicatorYRef.current = target;
        velIndicatorRef.current = 0;
      } else {
        const stepScale = Number.isFinite(dt) && dt > 0 ? Math.min(2, dt * 60) : 1;
        const stiffness = 0.28 * stepScale;
        const damping = Math.pow(0.7, stepScale);
        velIndicatorRef.current =
          (velIndicatorRef.current + (target - currentIndicatorYRef.current) * stiffness) * damping;
        currentIndicatorYRef.current += velIndicatorRef.current * stepScale;
      }

      const ind = indicatorRef.current;
      if (ind) {
        ind.style.transform = `translate3d(0, ${currentIndicatorYRef.current.toFixed(1)}px, 0)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      mql?.removeEventListener('change', onMotionChange);
    };
  }, []);

  const toggleFolder = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleTreeKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (flatItems.length === 0) return;
    const curIndex = Math.max(
      0,
      flatItems.findIndex((item) => item.node.id === selectedId),
    );
    const curItem = flatItems[curIndex];
    if (!curItem) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = flatItems[Math.min(flatItems.length - 1, curIndex + 1)];
      if (next) {
        setSelectedId(next.node.id);
        setActiveLine(null);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = flatItems[Math.max(0, curIndex - 1)];
      if (prev) {
        setSelectedId(prev.node.id);
        setActiveLine(null);
      }
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (curItem.node.kind === 'folder') {
        if (!expandedIds.has(curItem.node.id)) {
          toggleFolder(curItem.node.id);
        } else if (curItem.node.children && curItem.node.children.length > 0) {
          setSelectedId(curItem.node.children[0].id);
        }
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (curItem.node.kind === 'folder' && expandedIds.has(curItem.node.id)) {
        toggleFolder(curItem.node.id);
      } else if (curItem.parentId) {
        setSelectedId(curItem.parentId);
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (curItem.node.kind === 'folder') {
        toggleFolder(curItem.node.id);
      }
    }
  };

  const previewNode = useMemo<FileTreeNode | undefined>(() => {
    if (selectedEntry?.node.kind === 'file') return selectedEntry.node;
    // Find first file inside selected folder or fall back to first file in tree
    if (selectedEntry?.node.children) {
      const childFileId = findFirstFileId(selectedEntry.node.children);
      const match = flatItems.find((i) => i.node.id === childFileId);
      if (match) return match.node;
    }
    return undefined;
  }, [flatItems, selectedEntry]);

  const stacked = containerWidth < 530;
  const activeLines = previewNode?.lines ?? [
    `// Directory: ${selectedEntry?.node.name ?? 'workspace'}`,
    `// Contains ${selectedEntry?.node.children?.length ?? 0} direct entries`,
  ];

  return (
    <div
      ref={containerRef}
      className={`w-full max-w-[700px] overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl select-none ${className}`}
    >
      {/* Top IDE Breadcrumb & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0F1117] px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-1 font-mono text-[11px]">
          <span className="text-[#636875]">kinetika-runtime</span>
          {selectedEntry?.path.map((segment, idx) => {
            const isLast = idx === selectedEntry.path.length - 1;
            return (
              <React.Fragment key={segment.id}>
                <ChevronRight className="h-3 w-3 shrink-0 text-[#636875]" strokeWidth={1.5} />
                <button
                  type="button"
                  onClick={() => {
                    if (segment.kind === 'folder') {
                      setExpandedIds((prev) => new Set([...prev, segment.id]));
                    }
                    setSelectedId(segment.id);
                  }}
                  className={`truncate rounded px-1 py-0.5 transition-colors cursor-pointer ${
                    isLast ? 'font-semibold text-[#ECEEF2]' : 'text-[#9499A6] hover:text-[#ECEEF2]'
                  }`}
                  style={isLast ? { color: accentColor } : undefined}
                >
                  {segment.name}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setExpandedIds(new Set(collectAllFolderIds(rootNodes)))}
            aria-label="Expand all folders"
            title="Expand all folders"
            className="rounded border border-[#2A2F40] bg-[#161922] p-1 text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            <ChevronsUpDown className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => setExpandedIds(new Set())}
            aria-label="Collapse all folders"
            title="Collapse all folders"
            className="rounded border border-[#2A2F40] bg-[#161922] p-1 text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            <ChevronsDownUp className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Main Split Explorer + Code Preview */}
      <div className={`flex ${stacked ? 'flex-col' : 'h-[310px] flex-row'}`}>
        {/* Left Directory Tree */}
        <div
          role="tree"
          tabIndex={0}
          aria-label="Project file explorer"
          onKeyDown={handleTreeKeyDown}
          className={`relative overflow-y-auto bg-[#0B0D13] p-2 outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#3B82F6] ${
            stacked ? 'max-h-[175px] border-b border-[#1E2230]' : 'w-[42%] shrink-0 border-r border-[#1E2230]'
          }`}
        >
          {/* Spring-animated active selection rail */}
          <div
            ref={indicatorRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1 h-7 w-[2.5px] rounded-full"
            style={{ backgroundColor: accentColor }}
          />

          <div className="space-y-0.5">
            {flatItems.map((item) => {
              const { node, depth } = item;
              const isOpen = node.kind === 'folder' && expandedIds.has(node.id);
              const isSelected = node.id === selectedId;
              const lineCount = node.lines?.length ?? 0;

              return (
                <button
                  key={node.id}
                  ref={(el) => {
                    if (el) rowRefs.current.set(node.id, el);
                    else rowRefs.current.delete(node.id);
                  }}
                  type="button"
                  role="treeitem"
                  aria-selected={isSelected}
                  aria-expanded={node.kind === 'folder' ? isOpen : undefined}
                  onClick={() => {
                    setSelectedId(node.id);
                    setActiveLine(null);
                    if (node.kind === 'folder') {
                      toggleFolder(node.id);
                    }
                  }}
                  style={{ paddingLeft: `${8 + depth * 14}px` }}
                  className={`flex h-7 w-full items-center justify-between gap-2 rounded pr-2 text-left text-[12px] transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#161922] text-[#ECEEF2]'
                      : 'text-[#9499A6] hover:bg-[#12151E] hover:text-[#ECEEF2]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    {node.kind === 'folder' ? (
                      isOpen ? (
                        <ChevronDown className="h-3 w-3 shrink-0 text-[#636875]" strokeWidth={1.5} />
                      ) : (
                        <ChevronRight className="h-3 w-3 shrink-0 text-[#636875]" strokeWidth={1.5} />
                      )
                    ) : (
                      <span className="inline-block w-3 shrink-0" />
                    )}
                    {renderNodeIcon(node, isOpen, accentColor)}
                    <span className="truncate font-mono text-[11.5px]">{node.name}</span>
                  </div>

                  {showLineCounts && node.kind === 'file' && (
                    <span className="shrink-0 rounded border border-[#1E2230] bg-[#0F1117] px-1.5 py-0.5 font-mono text-[9.5px] tabular-nums text-[#636875]">
                      {lineCount}L
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Code & Metadata Preview */}
        <div className="flex min-w-0 flex-1 flex-col bg-[#0A0B0E]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#12151E] px-3 py-1.5 font-mono text-[10.5px]">
            <span className="font-medium text-[#ECEEF2]">
              {previewNode ? previewNode.name : selectedEntry?.node.name}
            </span>
            <div className="flex items-center gap-2 tabular-nums text-[#636875]">
              <span>{previewNode?.language ?? 'Directory'}</span>
              {previewNode?.sizeBytes !== undefined && (
                <>
                  <span>·</span>
                  <span>{previewNode.sizeBytes} B</span>
                </>
              )}
              <span>·</span>
              <span>{activeLines.length} lines</span>
            </div>
          </div>

          <div className="flex-1 overflow-auto py-2 font-mono text-[11px] leading-[1.6] select-text">
            {activeLines.map((line, i) => {
              const highlighted = activeLine === i;
              return (
                <div
                  key={i}
                  onClick={() => setActiveLine((prev) => (prev === i ? null : i))}
                  className={`flex cursor-pointer px-3 transition-colors ${
                    highlighted ? 'bg-[#161922]' : 'hover:bg-[#11131B]'
                  }`}
                >
                  <span className="w-7 shrink-0 pr-3 text-right tabular-nums text-[#636875] select-none">
                    {i + 1}
                  </span>
                  <span className="whitespace-pre text-[#ECEEF2]">{line || ' '}</span>
                </div>
              );
            })}
          </div>

          <div className="border-t border-[#1E2230] bg-[#0F1117] px-3 py-1.5 font-mono text-[10px] text-[#636875]">
            Focus tree and press Arrow Up/Down/Left/Right to navigate · Click breadcrumb to jump
          </div>
        </div>
      </div>
    </div>
  );
};
