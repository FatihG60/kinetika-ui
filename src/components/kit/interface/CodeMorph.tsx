import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Code2, Copy } from 'lucide-react';

export interface CodeSnapshot {
  id: string;
  label: string;
  code: string;
}

export interface CodeMorphProps {
  /** Filename shown in the editor tab header */
  filename?: string;
  /** Ordered code evolution snapshots */
  snapshots?: CodeSnapshot[];
  /** Starting snapshot index */
  initialIndex?: number;
  /** Display + diff markers in the line gutter */
  showDiffMarkers?: boolean;
  /** Automatically cycle through snapshots at cycleIntervalMs */
  autoCycle?: boolean;
  /** Interval in milliseconds when autoCycle is enabled */
  cycleIntervalMs?: number;
  /** Accent color for active snapshot indicator and syntax keywords */
  accentColor?: string;
  /** Incrementing key to reset active snapshot to initialIndex */
  replayKey?: number;
  /** Optional outer className */
  className?: string;
}

export const DEFAULT_CODE_SNAPSHOTS: CodeSnapshot[] = [
  {
    id: 'v1',
    label: 'v1 State',
    code: `function TiltCard() {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const onMove = (e: PointerEvent) => {
    setTilt({ x: e.clientX, y: e.clientY });
  };

  return <div onPointerMove={onMove} />;
}`,
  },
  {
    id: 'v2',
    label: 'v2 Ref Cache',
    code: `function TiltCard() {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const target = useRef({ x: 0, y: 0 });

  const onMove = (e: PointerEvent) => {
    target.current = { x: e.clientX, y: e.clientY };
  };

  return <div ref={cardRef} onPointerMove={onMove} />;
}`,
  },
  {
    id: 'v3',
    label: 'v3 RAF Spring',
    code: `function TiltCard() {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const spring = useSpringLoop(cardRef, { stiffness: 0.14 });

  const onMove = (e: PointerEvent) => {
    spring.setTarget(e.clientX, e.clientY);
  };

  return <div ref={cardRef} onPointerMove={onMove} />;
}`,
  },
];

const KEYWORDS = new Set([
  'function',
  'const',
  'let',
  'return',
  'import',
  'export',
  'from',
  'if',
  'else',
  'type',
  'interface',
  'null',
  'true',
  'false',
]);

interface SyntaxToken {
  text: string;
  kind: 'keyword' | 'string' | 'number' | 'comment' | 'plain';
}

function tokenizeLine(line: string): SyntaxToken[] {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('//')) {
    return [{ text: line, kind: 'comment' }];
  }

  const tokens: SyntaxToken[] = [];
  const pattern = /('[^']*'|"[^"]*"|`[^`]*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null = pattern.exec(line);

  while (match !== null) {
    if (match.index > lastIdx) {
      tokens.push({ text: line.slice(lastIdx, match.index), kind: 'plain' });
    }
    const word = match[0];
    if (word.startsWith("'") || word.startsWith('"') || word.startsWith('`')) {
      tokens.push({ text: word, kind: 'string' });
    } else if (/^\d/.test(word)) {
      tokens.push({ text: word, kind: 'number' });
    } else if (KEYWORDS.has(word)) {
      tokens.push({ text: word, kind: 'keyword' });
    } else {
      tokens.push({ text: word, kind: 'plain' });
    }
    lastIdx = pattern.lastIndex;
    match = pattern.exec(line);
  }

  if (lastIdx < line.length) {
    tokens.push({ text: line.slice(lastIdx), kind: 'plain' });
  }
  return tokens.length > 0 ? tokens : [{ text: ' ', kind: 'plain' }];
}

export const CodeMorph: React.FC<CodeMorphProps> = ({
  filename = 'TiltCard.tsx',
  snapshots = DEFAULT_CODE_SNAPSHOTS,
  initialIndex = 0,
  showDiffMarkers = true,
  autoCycle = false,
  cycleIntervalMs = 3200,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeSnapshots = useMemo(
    () => (snapshots.length > 0 ? snapshots : DEFAULT_CODE_SNAPSHOTS),
    [snapshots],
  );

  const clampedStart = Math.max(0, Math.min(safeSnapshots.length - 1, initialIndex));
  const [activeIdx, setActiveIdx] = useState<number>(clampedStart);
  const [prevIdx, setPrevIdx] = useState<number>(clampedStart);
  const [animating, setAnimating] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const animTimerRef = useRef<number | null>(null);

  const selectSnapshot = (nextIdx: number) => {
    if (nextIdx === activeIdx) return;
    setPrevIdx(activeIdx);
    setActiveIdx(nextIdx);
    setAnimating(true);
    if (animTimerRef.current !== null) {
      window.clearTimeout(animTimerRef.current);
    }
    animTimerRef.current = window.setTimeout(() => {
      setAnimating(false);
    }, 340);
  };

  useEffect(() => {
    setPrevIdx(clampedStart);
    setActiveIdx(clampedStart);
    setAnimating(false);
  }, [replayKey, clampedStart]);

  useEffect(() => {
    return () => {
      if (animTimerRef.current !== null) {
        window.clearTimeout(animTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!autoCycle || safeSnapshots.length <= 1) return undefined;
    const id = window.setTimeout(() => {
      setPrevIdx(activeIdx);
      setAnimating(true);
      if (animTimerRef.current !== null) {
        window.clearTimeout(animTimerRef.current);
      }
      animTimerRef.current = window.setTimeout(() => setAnimating(false), 340);
      setActiveIdx((activeIdx + 1) % safeSnapshots.length);
    }, Math.max(1200, cycleIntervalMs));
    return () => window.clearTimeout(id);
  }, [autoCycle, cycleIntervalMs, activeIdx, safeSnapshots.length]);

  const activeSnap = safeSnapshots[activeIdx] ?? safeSnapshots[0];
  const previousSnap = safeSnapshots[prevIdx] ?? activeSnap;

  const prevLineSet = useMemo(
    () => new Set(previousSnap.code.split('\n').map((l) => l.trim())),
    [previousSnap.code],
  );

  const lines = useMemo(() => activeSnap.code.split('\n'), [activeSnap.code]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeSnap.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0B0D13] shadow-xl ${className}`}
    >
      {/* Top File & Snapshot Selector Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0F1117] px-3.5 py-2">
        <div className="flex items-center gap-2">
          <Code2 className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.75} />
          <span className="font-mono text-[11.5px] font-medium text-[#ECEEF2]">{filename}</span>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="tablist"
            aria-label="Code snapshots"
            className="flex items-center rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5"
          >
            {safeSnapshots.map((snap, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={snap.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectSnapshot(idx)}
                  className={`rounded px-2 py-0.5 font-mono text-[10.5px] transition-colors cursor-pointer ${
                    active ? 'text-[#ECEEF2]' : 'text-[#9499A6] hover:text-[#ECEEF2]'
                  }`}
                  style={
                    active
                      ? { backgroundColor: `${accentColor}26`, color: '#ECEEF2' }
                      : undefined
                  }
                >
                  {snap.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy current code snapshot"
            className="flex h-6 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={2} />
                <span className="text-[#ECEEF2]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" strokeWidth={1.75} />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Animated Diff Code Frame */}
      <div className="overflow-x-auto py-3.5 font-mono text-[12px] leading-relaxed">
        {lines.map((line, idx) => {
          const isAdded =
            activeIdx !== prevIdx && line.trim().length > 0 && !prevLineSet.has(line.trim());
          const tokens = tokenizeLine(line);

          return (
            <div
              key={`${activeSnap.id}-line-${idx}`}
              className="flex items-center px-3 transition-all duration-300"
              style={{
                backgroundColor: isAdded ? `${accentColor}14` : 'transparent',
                borderLeft: isAdded ? `2px solid ${accentColor}` : '2px solid transparent',
                transform: animating && isAdded ? 'translateX(4px)' : 'translateX(0)',
                transitionDelay: `${idx * 18}ms`,
              }}
            >
              <span className="w-7 shrink-0 select-none text-right pr-2 tabular-nums text-[#4E5463]">
                {idx + 1}
              </span>
              {showDiffMarkers && (
                <span
                  className="w-4 shrink-0 select-none text-center font-semibold"
                  style={{ color: isAdded ? accentColor : 'transparent' }}
                >
                  {isAdded ? '+' : ' '}
                </span>
              )}
              <pre className="whitespace-pre">
                {tokens.map((tok, tIdx) => {
                  let color = '#D8DCE6';
                  if (tok.kind === 'keyword') color = accentColor;
                  else if (tok.kind === 'string') color = '#94A3B8';
                  else if (tok.kind === 'number') color = '#E2E8F0';
                  else if (tok.kind === 'comment') color = '#636875';

                  return (
                    <span key={`tok-${idx}-${tIdx}`} style={{ color }}>
                      {tok.text}
                    </span>
                  );
                })}
              </pre>
            </div>
          );
        })}
      </div>
    </div>
  );
};
