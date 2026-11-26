import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Regex } from 'lucide-react';

export interface RegexPreset {
  label: string;
  pattern: string;
  flags: string;
  sampleText: string;
}

export interface RegexMatchInfo {
  index: number;
  start: number;
  end: number;
  fullMatch: string;
  groups: string[];
}

export interface RegexTesterLabProps {
  /** Initial / controlled regular expression pattern */
  defaultPattern?: string;
  /** Initial / controlled flag combination (subset of g, i, m) */
  defaultFlags?: string;
  /** Maximum number of matches collected to prevent runaway loops */
  maxMatches?: number;
  /** Show capture group breakdown pills below the test corpus */
  showGroups?: boolean;
  /** Accent color for active match spans and toggles */
  accentColor?: string;
  /** Optional outer utility classes */
  className?: string;
}

const MAX_PATTERN_LENGTH = 180;
const MAX_CORPUS_LENGTH = 2400;

export const DEFAULT_REGEX_PRESETS: RegexPreset[] = [
  {
    label: 'SemVer Tag',
    pattern: '([a-z]+)-v(\\d+\\.\\d+\\.\\d+)',
    flags: 'gm',
    sampleText:
      'release edge-v2.14.0 promoted to iad-prod\nrollback gateway-v1.9.4 archived\ncanary router-v3.0.2 active at 15%',
  },
  {
    label: 'ISO Timestamp',
    pattern: '(\\d{4}-\\d{2}-\\d{2})T(\\d{2}:\\d{2}:\\d{2})Z',
    flags: 'g',
    sampleText:
      '[2026-11-25T18:30:12Z] boot worker-01\n[2026-11-25T18:31:45Z] health check passed\n[2026-11-25T18:32:04Z] snapshot sealed',
  },
  {
    label: 'Env Assignment',
    pattern: '^([A-Z][A-Z0-9_]+)=["\']?([^"\'\\n]+)["\']?$',
    flags: 'gm',
    sampleText:
      'NODE_ENV=production\nPORT="8080"\nPOOL_REGION=us-east-1\n# disabled_flag=false',
  },
  {
    label: 'IPv4 Endpoint',
    pattern: '(\\d{1,3}(?:\\.\\d{1,3}){3}):(\\d{2,5})',
    flags: 'g',
    sampleText:
      'upstream 10.24.0.18:8443 healthy\nfallback 127.0.0.1:9000 standby\ningress 192.168.10.4:443 active',
  },
];

function sanitizeFlags(raw: string): string {
  const allowed = ['g', 'i', 'm'];
  return allowed.filter((f) => raw.includes(f)).join('');
}

export const RegexTesterLab: React.FC<RegexTesterLabProps> = ({
  defaultPattern = DEFAULT_REGEX_PRESETS[0].pattern,
  defaultFlags = DEFAULT_REGEX_PRESETS[0].flags,
  maxMatches = 50,
  showGroups = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeMaxMatches = Math.max(5, Math.min(200, Math.round(Number.isFinite(maxMatches) ? maxMatches : 50)));
  const [pattern, setPattern] = useState<string>(defaultPattern);
  const [flags, setFlags] = useState<string>(sanitizeFlags(defaultFlags));
  const [corpus, setCorpus] = useState<string>(DEFAULT_REGEX_PRESETS[0].sampleText);
  const [activeMatchIdx, setActiveMatchIdx] = useState<number | null>(null);

  useEffect(() => {
    setPattern(defaultPattern.slice(0, MAX_PATTERN_LENGTH));
  }, [defaultPattern]);

  useEffect(() => {
    setFlags(sanitizeFlags(defaultFlags));
  }, [defaultFlags]);

  const toggleFlag = useCallback((flagChar: 'g' | 'i' | 'm') => {
    setFlags((prev) => {
      const next = prev.includes(flagChar)
        ? prev.replace(flagChar, '')
        : `${prev}${flagChar}`;
      return sanitizeFlags(next);
    });
  }, []);

  const evaluation = useMemo(() => {
    if (!pattern) {
      return {
        error: null as string | null,
        matches: [] as RegexMatchInfo[],
        capped: false,
      };
    }
    if (pattern.length > MAX_PATTERN_LENGTH) {
      return {
        error: `Pattern exceeds safety cap (${MAX_PATTERN_LENGTH} chars).`,
        matches: [] as RegexMatchInfo[],
        capped: false,
      };
    }

    const boundedCorpus = corpus.slice(0, MAX_CORPUS_LENGTH);
    let compiled: RegExp;
    try {
      compiled = new RegExp(pattern, flags);
    } catch (err) {
      return {
        error: err instanceof Error ? err.message : 'Invalid regular expression',
        matches: [] as RegexMatchInfo[],
        capped: false,
      };
    }

    const matches: RegexMatchInfo[] = [];
    let capped = false;
    const isGlobal = flags.includes('g');
    const startMs = typeof performance !== 'undefined' ? performance.now() : 0;

    if (!isGlobal) {
      const m = compiled.exec(boundedCorpus);
      if (m) {
        matches.push({
          index: 0,
          start: m.index,
          end: m.index + m[0].length,
          fullMatch: m[0],
          groups: m.slice(1).map((g) => (g === undefined ? '' : g)),
        });
      }
    } else {
      let m = compiled.exec(boundedCorpus);
      while (m !== null) {
        matches.push({
          index: matches.length,
          start: m.index,
          end: m.index + m[0].length,
          fullMatch: m[0],
          groups: m.slice(1).map((g) => (g === undefined ? '' : g)),
        });

        if (matches.length >= safeMaxMatches) {
          capped = true;
          break;
        }
        if (typeof performance !== 'undefined' && performance.now() - startMs > 25) {
          capped = true;
          break;
        }
        if (m[0].length === 0) {
          if (compiled.lastIndex >= boundedCorpus.length) break;
          compiled.lastIndex += 1;
        }
        m = compiled.exec(boundedCorpus);
      }
    }

    return { error: null as string | null, matches, capped };
  }, [pattern, flags, corpus, safeMaxMatches]);

  const highlightedNodes = useMemo(() => {
    const text = corpus.slice(0, MAX_CORPUS_LENGTH);
    if (evaluation.error || evaluation.matches.length === 0) {
      return <span>{text}</span>;
    }

    const parts: React.ReactNode[] = [];
    let cursor = 0;

    evaluation.matches.forEach((m, idx) => {
      if (m.start > cursor) {
        parts.push(<span key={`plain-${idx}`}>{text.slice(cursor, m.start)}</span>);
      }
      if (m.end > m.start) {
        const isActive = activeMatchIdx === idx;
        parts.push(
          <mark
            key={`match-${idx}`}
            onMouseEnter={() => setActiveMatchIdx(idx)}
            onMouseLeave={() => setActiveMatchIdx(null)}
            className="rounded-[3px] px-0.5 text-[#ECEEF2] transition-colors cursor-pointer"
            style={{
              backgroundColor: isActive ? `${accentColor}55` : `${accentColor}30`,
              boxShadow: isActive ? `0 0 0 1px ${accentColor}` : `0 0 0 1px ${accentColor}66`,
            }}
          >
            {text.slice(m.start, m.end)}
          </mark>,
        );
      }
      cursor = Math.max(cursor, m.end);
    });

    if (cursor < text.length) {
      parts.push(<span key="tail">{text.slice(cursor)}</span>);
    }

    return <>{parts}</>;
  }, [corpus, evaluation.error, evaluation.matches, activeMatchIdx, accentColor]);

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Header + Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#161922] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Regex className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="text-[12.5px] font-semibold text-[#ECEEF2]">Regex Tester Lab</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {DEFAULT_REGEX_PRESETS.map((preset) => {
            const active = preset.pattern === pattern && preset.flags === flags;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setPattern(preset.pattern);
                  setFlags(sanitizeFlags(preset.flags));
                  setCorpus(preset.sampleText);
                  setActiveMatchIdx(null);
                }}
                className={`rounded border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pattern Input + Flag Toggles */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#1E2230] bg-[#0C0E14] px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 focus-within:border-[#3B82F6]">
          <span className="select-none font-mono text-[13px] text-[#636875]">/</span>
          <input
            type="text"
            value={pattern}
            maxLength={MAX_PATTERN_LENGTH}
            onChange={(e) => setPattern(e.target.value)}
            aria-label="Regular expression pattern"
            placeholder="Enter regex pattern..."
            className="h-8 min-w-0 flex-1 bg-transparent px-1.5 font-mono text-[12px] text-[#ECEEF2] outline-none"
          />
          <span className="select-none font-mono text-[13px] text-[#636875]">/{flags}</span>
        </div>

        {/* Flag Pills */}
        <div className="flex items-center gap-1">
          {(['g', 'i', 'm'] as const).map((flagChar) => {
            const enabled = flags.includes(flagChar);
            return (
              <button
                key={flagChar}
                type="button"
                aria-pressed={enabled}
                onClick={() => toggleFlag(flagChar)}
                className={`h-8 w-8 rounded-md border font-mono text-[12px] font-semibold transition-colors cursor-pointer ${
                  enabled
                    ? 'border-[#3B82F6] bg-[#3B82F6]/20 text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#636875] hover:text-[#9499A6]'
                }`}
                title={
                  flagChar === 'g'
                    ? 'Global match (g)'
                    : flagChar === 'i'
                      ? 'Case-insensitive (i)'
                      : 'Multiline anchors (m)'
                }
              >
                {flagChar}
              </button>
            );
          })}
        </div>

        {/* Status Telemetry Badge */}
        {evaluation.error ? (
          <span className="inline-flex items-center gap-1 rounded border border-[#EF4444]/40 bg-[#EF4444]/10 px-2.5 py-1 font-mono text-[10.5px] text-[#F87171]">
            <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Syntax Error</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] tabular-nums text-[#ECEEF2]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.6} />
            <span>
              {evaluation.matches.length} {evaluation.matches.length === 1 ? 'match' : 'matches'}
              {evaluation.capped ? ` (cap ${safeMaxMatches})` : ''}
            </span>
          </span>
        )}
      </div>

      {evaluation.error && (
        <div className="border-b border-[#EF4444]/25 bg-[#EF4444]/10 px-4 py-2 font-mono text-[11px] text-[#FCA5A5]">
          {evaluation.error}
        </div>
      )}

      {/* Test Corpus + Inline Highlighted View */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#1E2230] bg-[#0A0B0E]">
        <div className="p-3">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#636875]">
            <span>Test Input</span>
            <span className="tabular-nums">
              {corpus.length}/{MAX_CORPUS_LENGTH}
            </span>
          </div>
          <textarea
            value={corpus}
            maxLength={MAX_CORPUS_LENGTH}
            onChange={(e) => setCorpus(e.target.value)}
            spellCheck={false}
            aria-label="Test input corpus"
            className="h-36 w-full resize-none rounded-lg border border-[#1E2230] bg-[#0F1117] p-2.5 font-mono text-[11.5px] leading-relaxed text-[#ECEEF2] outline-none focus:border-[#3B82F6]"
          />
        </div>

        <div className="p-3">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#636875]">
            <span>Inline Match Highlights</span>
            <span>Hover match to inspect</span>
          </div>
          <pre className="m-0 h-36 w-full overflow-auto whitespace-pre-wrap break-words rounded-lg border border-[#1E2230] bg-[#0F1117] p-2.5 font-mono text-[11.5px] leading-relaxed text-[#9499A6]">
            {highlightedNodes}
          </pre>
        </div>
      </div>

      {/* Capture Groups Strip */}
      {showGroups && (
        <div className="border-t border-[#1E2230] bg-[#0C0E14] px-4 py-3">
          <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#636875]">
            <span>Capture Groups &amp; Match Spans</span>
            <span className="tabular-nums">{evaluation.matches.length} captured</span>
          </div>

          {evaluation.matches.length === 0 ? (
            <div className="font-mono text-[11px] text-[#636875]">
              No matches found in current test input.
            </div>
          ) : (
            <div className="flex max-h-32 flex-col gap-1.5 overflow-y-auto">
              {evaluation.matches.map((m) => {
                const isActive = activeMatchIdx === m.index;
                return (
                  <div
                    key={`grp-${m.index}`}
                    onMouseEnter={() => setActiveMatchIdx(m.index)}
                    onMouseLeave={() => setActiveMatchIdx(null)}
                    className={`flex flex-wrap items-center gap-2 rounded-md border px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                      isActive
                        ? 'border-[#3B82F6] bg-[#161922]'
                        : 'border-[#1E2230] bg-[#0F1117]'
                    }`}
                  >
                    <span className="rounded bg-[#1E2230] px-1.5 py-0.5 text-[10px] tabular-nums text-[#9499A6]">
                      #{m.index} [{m.start}..{m.end}]
                    </span>
                    <span className="font-medium text-[#ECEEF2]">&quot;{m.fullMatch}&quot;</span>
                    {m.groups.map((grp, gIdx) => (
                      <span
                        key={`g-${m.index}-${gIdx}`}
                        className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 text-[10px] text-[#60A5FA]"
                      >
                        ${gIdx + 1}: &quot;{grp}&quot;
                      </span>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
