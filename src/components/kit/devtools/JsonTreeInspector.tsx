import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Braces,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ChevronsDownUp,
  ChevronsUpDown,
  Search,
  X,
} from 'lucide-react';

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export interface JsonTreeInspectorProps {
  /** JSON value to inspect */
  data?: JsonValue;
  /** Root path symbol displayed at the start of the JSONPath breadcrumb */
  rootName?: string;
  /** Initial / controlled expansion depth for nested branches */
  expandDepth?: number;
  /** Display semantic type badges on leaf and branch nodes */
  showTypes?: boolean;
  /** Display item/key count badges on collapsed or open containers */
  showItemCounts?: boolean;
  /** Accent color for active path selections and search highlights */
  accentColor?: string;
  /** Optional outer utility classes */
  className?: string;
}

export const DEFAULT_INSPECTOR_JSON: JsonValue = {
  service: 'kinetika-edge-router',
  version: '2.14.0',
  healthy: true,
  cluster: {
    id: 'iad-prod-04',
    nodes: [
      {
        host: 'edge-01.internal',
        zone: 'us-east-1a',
        cpuPct: 38.4,
        metrics: { p50Ms: 11, p99Ms: 42, activeConns: 1420 },
      },
      {
        host: 'edge-02.internal',
        zone: 'us-east-1b',
        cpuPct: 41.2,
        metrics: { p50Ms: 12, p99Ms: 47, activeConns: 1388 },
      },
    ],
    routingPolicy: {
      strategy: 'weighted-canary',
      canaryWeight: 0.15,
      strictTls: true,
      fallbackPool: null,
    },
  },
  features: ['http3-quic', 'zero-copy-stream', 'brotli-level-5'],
};

type JsonKind = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';

function getJsonKind(value: JsonValue): JsonKind {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  const t = typeof value;
  if (t === 'string') return 'string';
  if (t === 'number') return 'number';
  if (t === 'boolean') return 'boolean';
  return 'object';
}

function formatChildPath(parentPath: string, key: string | number): string {
  if (typeof key === 'number') {
    return `${parentPath}[${key}]`;
  }
  if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key)) {
    return `${parentPath}.${key}`;
  }
  return `${parentPath}["${key.replace(/"/g, '\\"')}"]`;
}

function collectInitialExpanded(
  value: JsonValue,
  path: string,
  depth: number,
  maxDepth: number,
  out: Record<string, boolean>,
) {
  const kind = getJsonKind(value);
  if (kind !== 'object' && kind !== 'array') return;
  if (depth < maxDepth) {
    out[path] = true;
    if (Array.isArray(value)) {
      value.forEach((item, idx) => {
        collectInitialExpanded(item, formatChildPath(path, idx), depth + 1, maxDepth, out);
      });
    } else if (value && typeof value === 'object') {
      Object.entries(value).forEach(([k, v]) => {
        collectInitialExpanded(v, formatChildPath(path, k), depth + 1, maxDepth, out);
      });
    }
  }
}

function collectAllExpandable(value: JsonValue, path: string, out: Record<string, boolean>) {
  const kind = getJsonKind(value);
  if (kind !== 'object' && kind !== 'array') return;
  out[path] = true;
  if (Array.isArray(value)) {
    value.forEach((item, idx) => collectAllExpandable(item, formatChildPath(path, idx), out));
  } else if (value && typeof value === 'object') {
    Object.entries(value).forEach(([k, v]) =>
      collectAllExpandable(v, formatChildPath(path, k), out),
    );
  }
}

function computeSearchMatches(
  value: JsonValue,
  path: string,
  keyLabel: string,
  query: string,
  directMatches: Set<string>,
  ancestorPaths: Set<string>,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return false;

  const kind = getJsonKind(value);
  const keyHit = keyLabel.toLowerCase().includes(q);
  let valueHit = false;

  if (kind !== 'object' && kind !== 'array') {
    const valStr = value === null ? 'null' : String(value);
    valueHit = valStr.toLowerCase().includes(q);
  }

  let childMatched = false;
  if (Array.isArray(value)) {
    value.forEach((item, idx) => {
      const childPath = formatChildPath(path, idx);
      if (computeSearchMatches(item, childPath, `[${idx}]`, q, directMatches, ancestorPaths)) {
        childMatched = true;
      }
    });
  } else if (value && typeof value === 'object') {
    Object.entries(value).forEach(([k, v]) => {
      const childPath = formatChildPath(path, k);
      if (computeSearchMatches(v, childPath, k, q, directMatches, ancestorPaths)) {
        childMatched = true;
      }
    });
  }

  if (keyHit || valueHit) {
    directMatches.add(path);
  }
  if (childMatched) {
    ancestorPaths.add(path);
  }
  return keyHit || valueHit || childMatched;
}

function parseBreadcrumbSegments(path: string): { label: string; fullPath: string }[] {
  const segments: { label: string; fullPath: string }[] = [];
  const tokenRegex = /^(\$)|\.([A-Za-z_$][A-Za-z0-9_$]*)|\[(\d+)\]|\[("[^"]*")\]/g;
  let cursor = 0;
  let acc = '';
  let match: RegExpExecArray | null = tokenRegex.exec(path);

  while (match !== null) {
    if (match.index !== cursor) break;
    acc += match[0];
    const label = match[1] ?? match[2] ?? (match[3] ? `[${match[3]}]` : match[4] ?? match[0]);
    segments.push({ label, fullPath: acc });
    cursor = tokenRegex.lastIndex;
    match = tokenRegex.exec(path);
  }

  if (segments.length === 0) {
    return [{ label: path, fullPath: path }];
  }
  return segments;
}

function highlightQuery(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) return text;
  const lowerText = text.toLowerCase();
  const lowerQ = q.toLowerCase();
  const idx = lowerText.indexOf(lowerQ);
  if (idx === -1) return text;

  const before = text.slice(0, idx);
  const hit = text.slice(idx, idx + q.length);
  const after = text.slice(idx + q.length);

  return (
    <>
      {before}
      <mark className="rounded-[2px] bg-[#3B82F6]/35 px-0.5 text-[#ECEEF2]">{hit}</mark>
      {after}
    </>
  );
}

const TYPE_BADGE_STYLES: Record<JsonKind, string> = {
  object: 'border-[#2A2F40] bg-[#161922] text-[#9499A6]',
  array: 'border-[#2A2F40] bg-[#161922] text-[#9499A6]',
  string: 'border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]',
  number: 'border-[#60A5FA]/30 bg-[#60A5FA]/10 text-[#60A5FA]',
  boolean: 'border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#FBBF24]',
  null: 'border-[#2A2F40] bg-[#161922] text-[#636875]',
};

const VALUE_COLOR_CLASSES: Record<JsonKind, string> = {
  object: 'text-[#9499A6]',
  array: 'text-[#9499A6]',
  string: 'text-[#4ADE80]',
  number: 'text-[#60A5FA]',
  boolean: 'text-[#FBBF24]',
  null: 'text-[#636875] italic',
};

export const JsonTreeInspector: React.FC<JsonTreeInspectorProps> = ({
  data = DEFAULT_INSPECTOR_JSON,
  rootName = '$',
  expandDepth = 2,
  showTypes = true,
  showItemCounts = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeDepth = Math.max(0, Math.min(8, Math.round(Number.isFinite(expandDepth) ? expandDepth : 2)));
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    collectInitialExpanded(data, rootName, 0, safeDepth, initial);
    return initial;
  });
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedPath, setSelectedPath] = useState<string>(rootName);
  const [copiedState, setCopiedState] = useState<'none' | 'path' | 'json'>('none');
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const next: Record<string, boolean> = {};
    collectInitialExpanded(data, rootName, 0, safeDepth, next);
    setExpandedMap(next);
  }, [data, rootName, safeDepth]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const searchAnalysis = useMemo(() => {
    const directMatches = new Set<string>();
    const ancestorPaths = new Set<string>();
    if (searchQuery.trim()) {
      computeSearchMatches(data, rootName, rootName, searchQuery, directMatches, ancestorPaths);
    }
    return { directMatches, ancestorPaths };
  }, [data, rootName, searchQuery]);

  const copyText = useCallback(async (text: string, mode: 'path' | 'json') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard API unavailable
    }
    setCopiedState(mode);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedState('none');
    }, 1400);
  }, []);

  const handleSelectPath = useCallback(
    (path: string) => {
      setSelectedPath(path);
      void copyText(path, 'path');
    },
    [copyText],
  );

  const toggleExpand = useCallback((path: string) => {
    setExpandedMap((prev) => ({ ...prev, [path]: !prev[path] }));
  }, []);

  const handleExpandAll = useCallback(() => {
    const next: Record<string, boolean> = {};
    collectAllExpandable(data, rootName, next);
    setExpandedMap(next);
  }, [data, rootName]);

  const handleCollapseAll = useCallback(() => {
    setExpandedMap({ [rootName]: true });
  }, [rootName]);

  const breadcrumbs = useMemo(() => parseBreadcrumbSegments(selectedPath), [selectedPath]);

  const renderNode = (
    value: JsonValue,
    keyLabel: string,
    path: string,
    depth: number,
    isArrayItem: boolean,
  ): React.ReactNode => {
    const kind = getJsonKind(value);
    const isContainer = kind === 'object' || kind === 'array';
    const isMatch = searchAnalysis.directMatches.has(path);
    const hasChildMatch = searchAnalysis.ancestorPaths.has(path);
    const isExpanded = searchQuery.trim()
      ? Boolean(expandedMap[path] || hasChildMatch)
      : Boolean(expandedMap[path]);
    const isSelected = selectedPath === path;

    const childCount = isContainer
      ? Array.isArray(value)
        ? value.length
        : Object.keys(value as Record<string, JsonValue>).length
      : 0;

    return (
      <div key={path}>
        <div
          onClick={() => handleSelectPath(path)}
          className={`group flex items-center justify-between gap-2 rounded-[5px] px-2 py-1 font-mono text-[11.5px] transition-colors cursor-pointer ${
            isSelected
              ? 'bg-[#1E2230]'
              : isMatch
                ? 'bg-[#3B82F6]/10 hover:bg-[#161922]'
                : 'hover:bg-[#161922]/80'
          }`}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            {isContainer ? (
              <button
                type="button"
                aria-label={isExpanded ? `Collapse ${keyLabel}` : `Expand ${keyLabel}`}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleExpand(path);
                }}
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-[#9499A6] hover:bg-[#2A2F40] hover:text-[#ECEEF2] cursor-pointer"
              >
                {isExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.6} />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                )}
              </button>
            ) : (
              <span className="inline-block h-4 w-4 shrink-0" />
            )}

            <span
              className={`shrink-0 ${
                isArrayItem ? 'text-[#636875]' : 'text-[#ECEEF2] font-medium'
              }`}
            >
              {highlightQuery(keyLabel, searchQuery)}
            </span>
            <span className="text-[#636875]">:</span>

            {isContainer ? (
              <span className="truncate text-[#9499A6]">
                {kind === 'array' ? '[' : '{'}
                {!isExpanded && (
                  <span className="px-1 text-[#636875]">
                    {childCount === 0 ? '' : '...'}
                  </span>
                )}
                {!isExpanded && (kind === 'array' ? ']' : '}')}
              </span>
            ) : (
              <span className={`truncate ${VALUE_COLOR_CLASSES[kind]}`}>
                {kind === 'string' ? (
                  <>
                    &quot;{highlightQuery(String(value), searchQuery)}&quot;
                  </>
                ) : (
                  highlightQuery(value === null ? 'null' : String(value), searchQuery)
                )}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {isContainer && showItemCounts && (
              <span className="rounded border border-[#2A2F40] bg-[#0F1117] px-1.5 py-0.2 font-mono text-[9.5px] tabular-nums text-[#636875]">
                {kind === 'array' ? `${childCount} items` : `${childCount} keys`}
              </span>
            )}
            {showTypes && (
              <span
                className={`rounded border px-1.5 py-0.2 font-mono text-[9px] uppercase tracking-wider ${TYPE_BADGE_STYLES[kind]}`}
              >
                {kind === 'object' ? 'obj' : kind === 'array' ? 'arr' : kind}
              </span>
            )}
          </div>
        </div>

        {isContainer && isExpanded && (
          <div>
            {Array.isArray(value)
              ? value.map((item, idx) =>
                  renderNode(item, `[${idx}]`, formatChildPath(path, idx), depth + 1, true),
                )
              : Object.entries(value as Record<string, JsonValue>).map(([k, v]) =>
                  renderNode(v, k, formatChildPath(path, k), depth + 1, false),
                )}
            <div
              className="py-0.5 font-mono text-[11.5px] text-[#636875]"
              style={{ paddingLeft: `${depth * 16 + 28}px` }}
            >
              {kind === 'array' ? ']' : '}'}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1E2230] bg-[#161922] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Braces className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="text-[12.5px] font-semibold text-[#ECEEF2]">JSON AST Inspector</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Search Input */}
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#636875]"
              strokeWidth={1.6}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter keys or values..."
              aria-label="Search JSON keys and values"
              className="h-7 w-44 sm:w-52 rounded-md border border-[#2A2F40] bg-[#0F1117] pr-7 pl-8 font-mono text-[11px] text-[#ECEEF2] placeholder-[#636875] outline-none transition-colors focus:border-[#3B82F6]"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 text-[#636875] hover:text-[#ECEEF2] cursor-pointer"
              >
                <X className="h-3 w-3" strokeWidth={1.75} />
              </button>
            )}
          </div>

          {searchQuery.trim() && (
            <span className="rounded border border-[#2A2F40] bg-[#0F1117] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[#9499A6]">
              {searchAnalysis.directMatches.size} matches
            </span>
          )}

          <button
            type="button"
            onClick={handleExpandAll}
            title="Expand All"
            className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#0F1117] px-2 text-[11px] text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <ChevronsUpDown className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span className="hidden sm:inline">Expand</span>
          </button>

          <button
            type="button"
            onClick={handleCollapseAll}
            title="Collapse All"
            className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#0F1117] px-2 text-[11px] text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <ChevronsDownUp className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span className="hidden sm:inline">Collapse</span>
          </button>
        </div>
      </div>

      {/* JSONPath Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0C0E14] px-4 py-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1 font-mono text-[11px]">
          <span className="mr-1 text-[10px] uppercase tracking-wider text-[#636875]">PATH</span>
          {breadcrumbs.map((seg, idx) => (
            <React.Fragment key={seg.fullPath}>
              {idx > 0 && <ChevronRight className="h-3 w-3 shrink-0 text-[#636875]" strokeWidth={1.6} />}
              <button
                type="button"
                onClick={() => handleSelectPath(seg.fullPath)}
                className={`rounded px-1.5 py-0.5 transition-colors cursor-pointer ${
                  idx === breadcrumbs.length - 1
                    ? 'bg-[#1E2230] text-[#ECEEF2]'
                    : 'text-[#9499A6] hover:bg-[#161922] hover:text-[#ECEEF2]'
                }`}
              >
                {seg.label}
              </button>
            </React.Fragment>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => void copyText(selectedPath, 'path')}
            className="inline-flex h-6 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
          >
            {copiedState === 'path' ? (
              <>
                <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.75} />
                <span className="text-[#22C55E]">Path Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
                <span>Copy Path</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void copyText(JSON.stringify(data, null, 2), 'json')}
            className="inline-flex h-6 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10px] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            {copiedState === 'json' ? (
              <>
                <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.75} />
                <span className="text-[#22C55E]">JSON Copied</span>
              </>
            ) : (
              <span>Copy JSON</span>
            )}
          </button>
        </div>
      </div>

      {/* Tree Canvas */}
      <div className="max-h-[340px] overflow-y-auto bg-[#0A0B0E] p-2.5">
        {renderNode(data, rootName, rootName, 0, false)}
      </div>
    </div>
  );
};
