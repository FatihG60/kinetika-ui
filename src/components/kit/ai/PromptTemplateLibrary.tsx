import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Code2,
  Copy,
  FileSearch,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

export type PromptDomain = 'code' | 'review' | 'extract' | 'agent';

export interface PromptTemplateSpec {
  /** Domain tab identifier */
  domain: PromptDomain;
  /** Human-readable template title */
  title: string;
  /** Template string containing {{variable}} placeholders */
  template: string;
  /** Default values for each {{variable}} slot */
  defaults: Record<string, string>;
  /** Target token soft ceiling for this template */
  budgetTokens: number;
}

export interface PromptTemplateLibraryProps {
  /** Active domain tab selected initially or controlled externally */
  initialDomain?: PromptDomain;
  /** Highlight interpolated variable spans inside the compiled preview */
  highlightVariables?: boolean;
  /** Display animated live token budget counter */
  showTokenMeter?: boolean;
  /** Primary highlight color for active domain tab and interpolated slots */
  accentColor?: string;
  /** Callback fired when compiled prompt is copied */
  onCopy?: (compiledPrompt: string, domain: PromptDomain) => void;
  /** Optional outer utility classes */
  className?: string;
}

const TEMPLATES: Record<PromptDomain, PromptTemplateSpec> = {
  code: {
    domain: 'code',
    title: 'Zero-Alloc Pipeline Refactor',
    template:
      'Refactor {{module}} to eliminate {{bottleneck}} while preserving {{contract}}. Keep frame budget <= {{budget_ms}}ms and avoid dynamic heap allocations inside hot loops.',
    defaults: {
      module: 'src/audio/spectrumRenderer.ts',
      bottleneck: 'per-frame Float32Array reallocations',
      contract: 'RenderFrameProps strict TS signature',
      budget_ms: '4.5',
    },
    budgetTokens: 160,
  },
  review: {
    domain: 'review',
    title: 'Strict Concurrency & Security Audit',
    template:
      'Audit {{pull_request}} focusing on {{focus_area}} and {{severity_floor}} regressions. Emit inline patch diffs targeting {{runtime}} with deterministic reproduction steps.',
    defaults: {
      pull_request: 'PR #418 (edge-cache-reconciler)',
      focus_area: 'RAF lifecycle cleanup & stale closures',
      severity_floor: 'P1 / high-impact',
      runtime: 'React 19 StrictMode',
    },
    budgetTokens: 160,
  },
  extract: {
    domain: 'extract',
    title: 'Typed Entity & Schema Extraction',
    template:
      'Extract structured {{schema_name}} records from {{source_type}} using {{null_policy}} validation. Normalize timestamps to UTC and preserve {{locale}} numeric formatting.',
    defaults: {
      schema_name: 'InvoiceLineItem[]',
      source_type: 'multi-page OCR tables',
      null_policy: 'strict-required',
      locale: 'en-US',
    },
    budgetTokens: 160,
  },
  agent: {
    domain: 'agent',
    title: 'Autonomous Tool Planner Contract',
    template:
      'Execute {{goal_name}} within {{max_steps}} reasoning turns using MCP servers {{mcp_servers}}. Pause for human sign-off whenever confidence drops below {{min_confidence}}.',
    defaults: {
      goal_name: 'canary-rollback-triage',
      max_steps: '8',
      mcp_servers: 'telemetry, git-diff, sandbox',
      min_confidence: '0.88',
    },
    budgetTokens: 160,
  },
};

const DOMAIN_TABS: {
  id: PromptDomain;
  label: string;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'code', label: 'Code', icon: Code2 },
  { id: 'review', label: 'Review', icon: ShieldCheck },
  { id: 'extract', label: 'Extract', icon: FileSearch },
  { id: 'agent', label: 'Agent', icon: Bot },
];

interface CompiledSegment {
  text: string;
  varName?: string;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function estimateTokens(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return Math.max(1, Math.ceil(trimmed.length / 3.6));
}

function compileTemplateSegments(
  template: string,
  values: Record<string, string>,
): { segments: CompiledSegment[]; plainText: string; variables: string[] } {
  const pattern = /\{\{([a-zA-Z0-9_]+)\}\}/g;
  const segments: CompiledSegment[] = [];
  const variables: string[] = [];
  const seen = new Set<string>();

  let lastIdx = 0;
  let match: RegExpExecArray | null = pattern.exec(template);

  while (match !== null) {
    if (match.index > lastIdx) {
      segments.push({ text: template.slice(lastIdx, match.index) });
    }
    const varName = match[1];
    if (!seen.has(varName)) {
      seen.add(varName);
      variables.push(varName);
    }
    const resolved = values[varName] ?? '';
    segments.push({
      text: resolved.length > 0 ? resolved : `{{${varName}}}`,
      varName,
    });
    lastIdx = match.index + match[0].length;
    match = pattern.exec(template);
  }

  if (lastIdx < template.length) {
    segments.push({ text: template.slice(lastIdx) });
  }

  const plainText = segments.map((s) => s.text).join('');
  return { segments, plainText, variables };
}

export const PromptTemplateLibrary: React.FC<PromptTemplateLibraryProps> = ({
  initialDomain = 'code',
  highlightVariables = true,
  showTokenMeter = true,
  accentColor = '#3B82F6',
  onCopy,
  className = '',
}) => {
  const [domain, setDomain] = useState<PromptDomain>(initialDomain);
  const [slotValuesByDomain, setSlotValuesByDomain] = useState<
    Record<PromptDomain, Record<string, string>>
  >(() => ({
    code: { ...TEMPLATES.code.defaults },
    review: { ...TEMPLATES.review.defaults },
    extract: { ...TEMPLATES.extract.defaults },
    agent: { ...TEMPLATES.agent.defaults },
  }));
  const [copied, setCopied] = useState<boolean>(false);
  const [focusedVar, setFocusedVar] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);

  const copyTimerRef = useRef<number | null>(null);
  const prevInitialDomainRef = useRef<PromptDomain>(initialDomain);

  useEffect(() => {
    if (prevInitialDomainRef.current !== initialDomain) {
      prevInitialDomainRef.current = initialDomain;
      setDomain(initialDomain);
      setFocusedVar(null);
    }
  }, [initialDomain]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const spec = TEMPLATES[domain];
  const currentValues = slotValuesByDomain[domain];

  const compiled = useMemo(
    () => compileTemplateSegments(spec.template, currentValues),
    [spec.template, currentValues],
  );

  const liveTokens = useMemo(
    () => estimateTokens(compiled.plainText),
    [compiled.plainText],
  );

  const [displayTokens, setDisplayTokens] = useState<number>(liveTokens);
  const displayTokensRef = useRef<number>(liveTokens);

  useEffect(() => {
    if (reducedMotion) {
      displayTokensRef.current = liveTokens;
      setDisplayTokens(liveTokens);
      return undefined;
    }

    let rafId = 0;
    let lastTime = performance.now();
    const onVisibility = () => {
      if (!document.hidden) lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;
      const cur = displayTokensRef.current;
      const next = cur + (liveTokens - cur) * (1 - Math.exp(-14 * dt));
      if (Math.abs(next - liveTokens) < 0.25) {
        displayTokensRef.current = liveTokens;
        setDisplayTokens(liveTokens);
        return;
      }
      displayTokensRef.current = next;
      setDisplayTokens(next);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [liveTokens, reducedMotion]);

  const handleSlotChange = (varName: string, value: string) => {
    setSlotValuesByDomain((prev) => ({
      ...prev,
      [domain]: {
        ...prev[domain],
        [varName]: value,
      },
    }));
  };

  const handleResetDomain = () => {
    setSlotValuesByDomain((prev) => ({
      ...prev,
      [domain]: { ...TEMPLATES[domain].defaults },
    }));
  };

  const handleCopyCompiled = async () => {
    try {
      await navigator.clipboard.writeText(compiled.plainText);
      setCopied(true);
      onCopy?.(compiled.plainText, domain);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      onCopy?.(compiled.plainText, domain);
    }
  };

  const unfilledCount = compiled.variables.filter(
    (v) => (currentValues[v] ?? '').trim().length === 0,
  ).length;
  const budgetPct = Math.min(100, (displayTokens / spec.budgetTokens) * 100);

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header + Domain Tabs */}
      <div className="border-b border-[#1E2230] bg-[#0B0D13] px-4 pt-3 pb-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
              style={{ color: accentColor }}
            >
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-semibold text-[#ECEEF2]">
                  Prompt Template Workbench
                </span>
                <span className="rounded-full border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] text-[#9499A6]">
                  {spec.title}
                </span>
              </div>
              <p className="font-mono text-[10.5px] text-[#636875]">
                Edit {'{{variable}}'} slots below for live prompt compilation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleResetDomain}
              aria-label="Reset domain variables"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={handleCopyCompiled}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.7} />
                  <span className="text-[#22C55E]">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
                  <span>Copy Compiled</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Domain Tab Bar */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {DOMAIN_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = domain === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setDomain(tab.id);
                  setFocusedVar(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer"
                style={{
                  borderColor: active ? accentColor : '#1E2230',
                  backgroundColor: active ? `${accentColor}20` : '#161922',
                  color: active ? '#ECEEF2' : '#9499A6',
                }}
              >
                <Icon className="h-3 w-3" strokeWidth={1.6} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Editable {{variable}} Slots */}
      <div className="grid grid-cols-1 gap-2.5 border-b border-[#1E2230] bg-[#0A0B0E] p-4 sm:grid-cols-2">
        {compiled.variables.map((varName) => {
          const val = currentValues[varName] ?? '';
          const isFocused = focusedVar === varName;
          return (
            <label key={varName} className="block space-y-1">
              <div className="flex items-center justify-between">
                <span
                  className="font-mono text-[10.5px] font-medium"
                  style={{ color: isFocused ? accentColor : '#9499A6' }}
                >
                  {`{{${varName}}}`}
                </span>
                <span className="font-mono text-[9.5px] text-[#636875] tabular-nums">
                  {val.length} chars
                </span>
              </div>
              <input
                type="text"
                value={val}
                onFocus={() => setFocusedVar(varName)}
                onBlur={() => setFocusedVar(null)}
                onChange={(e) => handleSlotChange(varName, e.target.value)}
                placeholder={`Enter ${varName}...`}
                className="h-8 w-full rounded-md border bg-[#161922] px-2.5 font-mono text-[11.5px] text-[#ECEEF2] placeholder-[#636875] outline-none transition-colors"
                style={{
                  borderColor: isFocused ? accentColor : '#2A2F40',
                }}
              />
            </label>
          );
        })}
      </div>

      {/* Compiled Output Preview */}
      <div className="bg-[#0F1117] px-4 py-3.5">
        <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#636875]">
          <span>Compiled Prompt Preview</span>
          <span className="tabular-nums">
            {unfilledCount === 0 ? '4/4 slots bound' : `${unfilledCount} unbound`}
          </span>
        </div>

        <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3 text-[13px] leading-[1.7] text-[#C8CCD6]">
          {compiled.segments.map((seg, idx) => {
            if (!seg.varName) {
              return <span key={idx}>{seg.text}</span>;
            }
            const isMissing = (currentValues[seg.varName] ?? '').trim().length === 0;
            const isFocused = focusedVar === seg.varName;
            if (!highlightVariables) {
              return (
                <span key={idx} className={isMissing ? 'text-[#F59E0B]' : 'text-[#ECEEF2]'}>
                  {seg.text}
                </span>
              );
            }
            return (
              <span
                key={idx}
                className="mx-0.5 inline rounded px-1.5 py-0.5 font-mono text-[12px] transition-colors"
                style={{
                  backgroundColor: isMissing
                    ? 'rgba(245, 158, 11, 0.16)'
                    : isFocused
                      ? `${accentColor}36`
                      : `${accentColor}1C`,
                  color: isMissing ? '#F59E0B' : '#ECEEF2',
                  boxShadow: isFocused ? `0 0 0 1px ${accentColor}` : undefined,
                }}
              >
                {seg.text}
              </span>
            );
          })}
        </div>

        {/* Live Token Counter Footer */}
        {showTokenMeter && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
              <span className="text-[#9499A6]">
                Tokens:{' '}
                <span className="font-semibold text-[#ECEEF2]">
                  {Math.round(displayTokens)}
                </span>{' '}
                / {spec.budgetTokens}
              </span>
              <span className="text-[#636875]">
                {compiled.plainText.length} chars
              </span>
            </div>
            <div className="h-1.5 w-36 overflow-hidden rounded-full bg-[#161922]">
              <div
                className="h-full rounded-full transition-colors"
                style={{
                  width: `${budgetPct.toFixed(1)}%`,
                  backgroundColor: budgetPct > 90 ? '#F59E0B' : accentColor,
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
