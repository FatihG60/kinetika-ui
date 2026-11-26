import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Check,
  Copy,
  FileText,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';

export interface StreamingMarkdownProps {
  /** Custom markdown document to stream token-by-token */
  content?: string;
  /** Target streaming throughput in tokens per second */
  tokensPerSec?: number;
  /** Automatically start streaming on mount or replay */
  autoPlay?: boolean;
  /** Display live throughput, token counter, and completion bar */
  showStats?: boolean;
  /** Primary accent color for headings markers, links, and active caret */
  accentColor?: string;
  /** Incrementing key to reset and replay the markdown stream */
  replayKey?: number;
  /** Optional outer utility classes */
  className?: string;
}

const SAMPLE_DOCS: { id: string; label: string; markdown: string }[] = [
  {
    id: 'arch',
    label: 'Architecture',
    markdown: `## Streaming Execution Pipeline

The **deterministic scheduler** separates token framing from DOM layout commits so high-frequency streams remain locked at **60 FPS**.

- Normalize frame deltas with \`Math.min(dt, 0.05)\`
- Pause animation loops cleanly when \`document.hidden\` is true
- Preserve **React 19 StrictMode** purity outside state updaters

\`\`\`ts
export function clampDelta(now: number, prev: number): number {
  const raw = (now - prev) / 1000;
  return Number.isFinite(raw) ? Math.max(0, Math.min(raw, 0.05)) : 0;
}
\`\`\`

> Tip: Copy individual fenced blocks while streaming remains active.`,
  },
  {
    id: 'incident',
    label: 'Incident Note',
    markdown: `### Blue-Green Drain Diagnosis

Root cause traced to missing \`preStop\` drain hook during **rev-4821** rollout across \`iad-edge-04\`.

1. Ingress proxies closed keep-alive sockets before readiness probes flipped
2. Added **1,500ms** graceful socket drain window
3. Verified **0 dropped requests** under 4,000 RPS dry-run load

\`\`\`yaml
lifecycle:
  preStop:
    exec:
      command: ["sh", "-c", "sleep 1.5"]
terminationGracePeriodSeconds: 20
\`\`\``,
  },
];

type MdBlock =
  | { type: 'h1'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'code'; lang: string; code: string }
  | { type: 'paragraph'; text: string };

const KEYWORDS = new Set([
  'export',
  'function',
  'const',
  'let',
  'return',
  'if',
  'else',
  'import',
  'from',
  'type',
  'interface',
  'number',
  'string',
  'boolean',
  'true',
  'false',
]);

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function parseMarkdownBlocks(raw: string): MdBlock[] {
  const lines = raw.split('\n');
  const blocks: MdBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith('```')) {
      const lang = line.slice(3).trim() || 'text';
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && lines[i].startsWith('```')) {
        i += 1;
      }
      blocks.push({ type: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    if (!line.trim()) {
      i += 1;
      continue;
    }

    if (line.startsWith('### ')) {
      blocks.push({ type: 'h3', text: line.slice(4) });
      i += 1;
      continue;
    }
    if (line.startsWith('## ')) {
      blocks.push({ type: 'h2', text: line.slice(3) });
      i += 1;
      continue;
    }
    if (line.startsWith('# ')) {
      blocks.push({ type: 'h1', text: line.slice(2) });
      i += 1;
      continue;
    }

    if (line.startsWith('> ')) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].startsWith('> ')) {
        qLines.push(lines[i].slice(2));
        i += 1;
      }
      blocks.push({ type: 'quote', text: qLines.join(' ') });
      continue;
    }

    if (/^[-*] /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*] /.test(lines[i])) {
        items.push(lines[i].slice(2));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    if (/^\d+\. /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\. /.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\. /, ''));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    const pLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].startsWith('#') &&
      !lines[i].startsWith('```') &&
      !lines[i].startsWith('> ') &&
      !/^[-*] /.test(lines[i]) &&
      !/^\d+\. /.test(lines[i])
    ) {
      pLines.push(lines[i]);
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: pLines.join(' ') });
  }

  return blocks;
}

function renderInlineNodes(text: string, accentColor: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#ECEEF2]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[11.5px]"
          style={{ color: accentColor }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderCodeLine(line: string, accentColor: string): React.ReactNode[] {
  const tokens = line.split(/(\s+|"[^"]*"|'[^']*'|[()[\]{}:.,;=<>+-]+)/g);
  return tokens.map((tok, idx) => {
    if (!tok) return null;
    if (
      (tok.startsWith('"') && tok.endsWith('"')) ||
      (tok.startsWith("'") && tok.endsWith("'"))
    ) {
      return (
        <span key={idx} className="text-[#9499A6]">
          {tok}
        </span>
      );
    }
    if (KEYWORDS.has(tok)) {
      return (
        <span key={idx} style={{ color: accentColor }}>
          {tok}
        </span>
      );
    }
    if (/^\d+(\.\d+)?$/.test(tok)) {
      return (
        <span key={idx} className="text-[#ECEEF2] font-medium">
          {tok}
        </span>
      );
    }
    return <React.Fragment key={idx}>{tok}</React.Fragment>;
  });
}

export const StreamingMarkdown: React.FC<StreamingMarkdownProps> = ({
  content,
  tokensPerSec = 55,
  autoPlay = true,
  showStats = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeSpeedProp = Number.isFinite(tokensPerSec)
    ? Math.max(10, Math.min(200, tokensPerSec))
    : 55;

  const [docId, setDocId] = useState<string>(SAMPLE_DOCS[0].id);
  const [speed, setSpeed] = useState<number>(safeSpeedProp);
  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [visibleChars, setVisibleChars] = useState<number>(0);
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<number | null>(null);
  const [localReplay, setLocalReplay] = useState<number>(0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);

  useEffect(() => {
    setSpeed(safeSpeedProp);
  }, [safeSpeedProp]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const fullMarkdown = useMemo(() => {
    if (content && content.trim().length > 0) return content;
    return (SAMPLE_DOCS.find((d) => d.id === docId) ?? SAMPLE_DOCS[0]).markdown;
  }, [content, docId]);

  const charProgressRef = useRef<number>(0);

  const resetStream = useCallback(
    (startPlaying: boolean) => {
      if (reducedMotion && startPlaying) {
        charProgressRef.current = fullMarkdown.length;
        setVisibleChars(fullMarkdown.length);
        setIsPlaying(false);
        return;
      }
      charProgressRef.current = 0;
      setVisibleChars(0);
      setIsPlaying(startPlaying);
    },
    [reducedMotion, fullMarkdown],
  );

  useEffect(() => {
    resetStream(autoPlay);
  }, [replayKey, localReplay, autoPlay, fullMarkdown, resetStream]);

  useEffect(() => {
    if (!isPlaying || visibleChars >= fullMarkdown.length) return undefined;

    if (reducedMotion) {
      charProgressRef.current = fullMarkdown.length;
      setVisibleChars(fullMarkdown.length);
      setIsPlaying(false);
      return undefined;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      // ~3.8 chars per token
      const charsPerSec = speed * 3.8;
      charProgressRef.current = Math.min(
        fullMarkdown.length,
        charProgressRef.current + dt * charsPerSec,
      );
      const nextChars = Math.floor(charProgressRef.current);
      setVisibleChars(nextChars);

      if (nextChars >= fullMarkdown.length) {
        setIsPlaying(false);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isPlaying, visibleChars, fullMarkdown, speed, reducedMotion]);

  const isDone = visibleChars >= fullMarkdown.length;
  const streamedSlice = fullMarkdown.slice(0, visibleChars);
  const blocks = useMemo(() => parseMarkdownBlocks(streamedSlice), [streamedSlice]);

  const totalTokens = Math.max(1, Math.ceil(fullMarkdown.length / 3.8));
  const emittedTokens = Math.min(totalTokens, Math.ceil(visibleChars / 3.8));
  const pct = Math.round((visibleChars / Math.max(1, fullMarkdown.length)) * 100);

  const handleCopyCode = async (code: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeIdx(idx);
      window.setTimeout(() => {
        setCopiedCodeIdx((curr) => (curr === idx ? null : curr));
      }, 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <FileText className="h-3.5 w-3.5" strokeWidth={1.5} />
          </div>

          {!content && (
            <div className="inline-flex rounded-md border border-[#2A2F40] bg-[#161922] p-0.5 font-mono text-[10.5px]">
              {SAMPLE_DOCS.map((doc) => {
                const active = doc.id === docId;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => setDocId(doc.id)}
                    className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0F1117] text-[#ECEEF2]'
                        : 'text-[#636875] hover:text-[#9499A6]'
                    }`}
                  >
                    {doc.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {/* Speed Slider */}
          <label className="hidden sm:flex items-center gap-2 font-mono text-[10.5px] text-[#9499A6]">
            <span>Speed</span>
            <input
              type="range"
              min={15}
              max={120}
              step={5}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              aria-label="Streaming tokens per second"
              className="studio-range w-20"
            />
            <span className="w-12 text-right tabular-nums text-[#ECEEF2]">{speed} t/s</span>
          </label>

          <button
            type="button"
            onClick={() => {
              if (isDone) {
                setLocalReplay((r) => r + 1);
              } else {
                setIsPlaying((p) => !p);
              }
            }}
            aria-label={isPlaying ? 'Pause stream' : isDone ? 'Replay stream' : 'Resume stream'}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : (
              <Play className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
          </button>

          <button
            type="button"
            onClick={() => setLocalReplay((r) => r + 1)}
            aria-label="Restart markdown stream"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Rendered Markdown Stage */}
      <div className="min-h-[250px] space-y-3 bg-[#0A0B0E] px-5 py-4 text-[13px] leading-relaxed text-[#C8CCD6]">
        {blocks.map((block, idx) => {
          const isLast = idx === blocks.length - 1;
          const caret =
            !isDone && isLast ? (
              <span
                className="ml-1 inline-block h-3.5 w-1.5 align-middle"
                style={{ backgroundColor: accentColor }}
              />
            ) : null;

          if (block.type === 'h1') {
            return (
              <h1 key={idx} className="text-[18px] font-semibold tracking-tight text-[#ECEEF2]">
                {renderInlineNodes(block.text, accentColor)}
                {caret}
              </h1>
            );
          }
          if (block.type === 'h2') {
            return (
              <h2 key={idx} className="text-[15.5px] font-semibold tracking-tight text-[#ECEEF2]">
                {renderInlineNodes(block.text, accentColor)}
                {caret}
              </h2>
            );
          }
          if (block.type === 'h3') {
            return (
              <h3 key={idx} className="text-[14px] font-semibold text-[#ECEEF2]">
                {renderInlineNodes(block.text, accentColor)}
                {caret}
              </h3>
            );
          }
          if (block.type === 'quote') {
            return (
              <blockquote
                key={idx}
                className="border-l-2 bg-[#0F1117] py-1.5 pr-3 pl-3 text-[12px] text-[#9499A6]"
                style={{ borderColor: accentColor }}
              >
                {renderInlineNodes(block.text, accentColor)}
                {caret}
              </blockquote>
            );
          }
          if (block.type === 'ul') {
            return (
              <ul key={idx} className="space-y-1.5 pl-1">
                {block.items.map((item, liIdx) => (
                  <li key={liIdx} className="flex items-start gap-2">
                    <span
                      className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: accentColor }}
                    />
                    <span>
                      {renderInlineNodes(item, accentColor)}
                      {liIdx === block.items.length - 1 ? caret : null}
                    </span>
                  </li>
                ))}
              </ul>
            );
          }
          if (block.type === 'ol') {
            return (
              <ol key={idx} className="space-y-1.5 pl-1">
                {block.items.map((item, liIdx) => (
                  <li key={liIdx} className="flex items-start gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[#636875] tabular-nums pt-[2px]">
                      {liIdx + 1}.
                    </span>
                    <span>
                      {renderInlineNodes(item, accentColor)}
                      {liIdx === block.items.length - 1 ? caret : null}
                    </span>
                  </li>
                ))}
              </ol>
            );
          }
          if (block.type === 'code') {
            const isCopied = copiedCodeIdx === idx;
            return (
              <div
                key={idx}
                className="overflow-hidden rounded-lg border border-[#1E2230] bg-[#0F1117]"
              >
                <div className="flex items-center justify-between border-b border-[#1E2230] bg-[#161922] px-3 py-1.5">
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#9499A6]">
                    {block.lang}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(block.code, idx)}
                    className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#0F1117] px-2 py-0.5 font-mono text-[10px] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.5} />
                        <span className="text-[#22C55E]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" strokeWidth={1.5} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="overflow-x-auto p-3 font-mono text-[11.5px] leading-relaxed text-[#ECEEF2]">
                  {block.code.split('\n').map((line, lineIdx, arr) => (
                    <div key={lineIdx}>
                      {renderCodeLine(line, accentColor)}
                      {lineIdx === arr.length - 1 ? caret : null}
                    </div>
                  ))}
                </pre>
              </div>
            );
          }

          return (
            <p key={idx}>
              {renderInlineNodes(block.text, accentColor)}
              {caret}
            </p>
          );
        })}

        {blocks.length === 0 && !isDone && (
          <span
            className="inline-block h-3.5 w-1.5 align-middle"
            style={{ backgroundColor: accentColor }}
          />
        )}
      </div>

      {/* Telemetry Footer */}
      {showStats && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2 font-mono text-[10.5px] text-[#9499A6] tabular-nums">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <Activity
                className="h-3 w-3"
                style={{ color: isDone ? '#22C55E' : isPlaying ? accentColor : '#F59E0B' }}
                strokeWidth={1.5}
              />
              <span className="text-[#ECEEF2]">
                {isDone ? 'Stream complete' : isPlaying ? 'Streaming' : 'Paused'}
              </span>
            </span>
            <span className="text-[#636875]">
              {emittedTokens} / {totalTokens} tok
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span>{speed} tok/s</span>
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#161922]">
              <div
                className="h-full rounded-full transition-[width] duration-75"
                style={{
                  width: `${pct}%`,
                  backgroundColor: isDone ? '#22C55E' : accentColor,
                }}
              />
            </div>
            <span className="w-8 text-right text-[#ECEEF2]">{pct}%</span>
          </div>
        </div>
      )}
    </div>
  );
};
