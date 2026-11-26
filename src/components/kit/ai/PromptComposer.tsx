import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  AtSign,
  Check,
  ChevronDown,
  Command,
  Cpu,
  FileCode2,
  FileText,
  Image as ImageIcon,
  Paperclip,
  Slash,
  Square,
  Trash2,
  X,
} from 'lucide-react';

export interface ComposerAttachment {
  id: string;
  name: string;
  kind: 'image' | 'code' | 'log';
  tokens: number;
}

export interface PromptComposerProps {
  /** Maximum prompt token budget shown in the meter */
  maxTokens?: number;
  /** Allow and display multimodal attachment chips */
  showAttachments?: boolean;
  /** Enable /command quick-insert menu trigger and popover */
  showSlashMenu?: boolean;
  /** Primary accent color for focus rings, active chips, and submit button */
  accentColor?: string;
  /** Placeholder copy inside the prompt editor */
  placeholder?: string;
  /** Optional callback fired when user submits a prompt */
  onSubmit?: (payload: { prompt: string; model: string; attachments: ComposerAttachment[] }) => void;
  /** Optional outer utility classes */
  className?: string;
}

interface QuickInsertItem {
  id: string;
  trigger: '/' | '@';
  token: string;
  description: string;
  badge: string;
}

interface ModelSpec {
  id: string;
  label: string;
  contextLabel: string;
  speedTag: string;
}

const MODELS: ModelSpec[] = [
  { id: 'claude-3-7', label: 'Claude 3.7 Sonnet', contextLabel: '200K', speedTag: 'Balanced' },
  { id: 'gpt-4-1', label: 'GPT-4.1', contextLabel: '128K', speedTag: 'Precision' },
  { id: 'gemini-2-5', label: 'Gemini 2.5 Pro', contextLabel: '1M', speedTag: 'Long Ctx' },
  { id: 'llama-3-3', label: 'Llama 3.3 70B', contextLabel: '128K', speedTag: 'Local' },
];

const QUICK_ITEMS: QuickInsertItem[] = [
  {
    id: 'cmd-refactor',
    trigger: '/',
    token: '/refactor',
    description: 'Extract pure helper & preserve strict TypeScript types',
    badge: 'command',
  },
  {
    id: 'cmd-audit',
    trigger: '/',
    token: '/audit-perf',
    description: 'Inspect RAF loops, allocations, and DPR scaling',
    badge: 'command',
  },
  {
    id: 'cmd-explain',
    trigger: '/',
    token: '/explain-diff',
    description: 'Summarize architectural delta with causal trace',
    badge: 'command',
  },
  {
    id: 'cmd-tests',
    trigger: '/',
    token: '/gen-tests',
    description: 'Draft deterministic unit specs for edge conditions',
    badge: 'command',
  },
  {
    id: 'ctx-catalog',
    trigger: '@',
    token: '@src/registry/catalog.tsx',
    description: 'Component registry definitions (218 tok)',
    badge: 'file',
  },
  {
    id: 'ctx-telemetry',
    trigger: '@',
    token: '@docs/latency-budget.md',
    description: 'p99 SLA & ingress rules (164 tok)',
    badge: 'doc',
  },
  {
    id: 'ctx-schema',
    trigger: '@',
    token: '@schema/spans.sql',
    description: 'Telemetry table DDL & indices (142 tok)',
    badge: 'schema',
  },
];

const SAMPLE_ATTACHMENTS: ComposerAttachment[] = [
  { id: 'att-1', name: 'pipeline-topology.png', kind: 'image', tokens: 256 },
  { id: 'att-2', name: 'ingress-error.log', kind: 'log', tokens: 340 },
  { id: 'att-3', name: 'useStreamSync.ts', kind: 'code', tokens: 190 },
];

const QUICK_PROMPTS = [
  '/audit-perf @src/registry/catalog.tsx check RAF cleanup',
  '/refactor @schema/spans.sql optimize hot query filter',
  '/explain-diff summarize preStop drain behavior',
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function renderAttachmentIcon(kind: ComposerAttachment['kind'], color: string) {
  const cls = 'h-3 w-3 shrink-0';
  if (kind === 'image') return <ImageIcon className={cls} style={{ color }} strokeWidth={1.5} />;
  if (kind === 'code') return <FileCode2 className={cls} style={{ color }} strokeWidth={1.5} />;
  return <FileText className={cls} style={{ color }} strokeWidth={1.5} />;
}

function buildSimulatedReply(prompt: string, modelLabel: string, attachments: ComposerAttachment[]): string {
  const hasRefactor = prompt.includes('/refactor');
  const hasAudit = prompt.includes('/audit-perf');
  const hasExplain = prompt.includes('/explain-diff');
  const fileNote =
    attachments.length > 0
      ? `Indexed ${attachments.length} attachment${attachments.length > 1 ? 's' : ''} (${attachments.map((a) => a.name).join(', ')}).`
      : 'Evaluated inline prompt context with zero external file attachments.';

  if (hasAudit) {
    return `[${modelLabel}] ${fileNote}\n\n1. Verified ResizeObserver cleanup and clamped dt <= 0.05s across active loops.\n2. Recommended capping canvas DPR at 2x and pausing timers when document.hidden is true.\n3. Zero stale closure writes detected in effect lifecycles.`;
  }
  if (hasRefactor) {
    return `[${modelLabel}] ${fileNote}\n\nExtracted deterministic helper pipeline with strict TypeScript guards:\n- Eliminated duplicate state branches into a single pure reducer.\n- Enforced Number.isFinite validation on incoming numeric thresholds.`;
  }
  if (hasExplain) {
    return `[${modelLabel}] ${fileNote}\n\nSummary: preStop drain now holds endpoints active for 1,500ms while readiness transitions to unhealthy, letting keep-alive HTTP/2 streams drain with 0 dropped requests.`;
  }
  return `[${modelLabel}] ${fileNote}\n\nReady to execute plan against "${prompt.slice(0, 72)}${prompt.length > 72 ? '...' : ''}". All local constraints validated and within token budget.`;
}

export const PromptComposer: React.FC<PromptComposerProps> = ({
  maxTokens = 4096,
  showAttachments = true,
  showSlashMenu = true,
  accentColor = '#3B82F6',
  placeholder = 'Ask agent, type / for commands or @ to pin context...',
  onSubmit,
  className = '',
}) => {
  const safeMaxTokens = Number.isFinite(maxTokens) ? Math.max(512, maxTokens) : 4096;

  const [text, setText] = useState<string>(
    'Inspect @src/registry/catalog.tsx and /audit-perf for strict timer cleanup',
  );
  const [attachments, setAttachments] = useState<ComposerAttachment[]>(
    SAMPLE_ATTACHMENTS.slice(0, 2),
  );
  const [selectedModelId, setSelectedModelId] = useState<string>(MODELS[0].id);
  const [modelOpen, setModelOpen] = useState<boolean>(false);
  const [popoverTrigger, setPopoverTrigger] = useState<'/' | '@' | null>(null);
  const [popoverFilter, setPopoverFilter] = useState<string>('');
  const [activeOptionIdx, setActiveOptionIdx] = useState<number>(0);

  const [replyTarget, setReplyTarget] = useState<string>('');
  const [replyVisibleLen, setReplyVisibleLen] = useState<number>(0);
  const [isStreamingReply, setIsStreamingReply] = useState<boolean>(false);
  const [lastSubmittedPrompt, setLastSubmittedPrompt] = useState<string>('');
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const streamRef = useRef<{ len: number; target: string }>({ len: 0, target: '' });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const selectedModel = useMemo(
    () => MODELS.find((m) => m.id === selectedModelId) ?? MODELS[0],
    [selectedModelId],
  );

  // Close slash popover automatically if disabled via prop
  useEffect(() => {
    if (!showSlashMenu && popoverTrigger === '/') {
      setPopoverTrigger(null);
    }
  }, [showSlashMenu, popoverTrigger]);

  // Token estimation
  const estimatedTokens = useMemo(() => {
    const textTokens = text.trim().length === 0 ? 0 : Math.ceil(text.trim().length / 3.5);
    const attTokens = showAttachments
      ? attachments.reduce((sum, a) => sum + a.tokens, 0)
      : 0;
    const ctxMentions = (text.match(/@[\w./-]+/g) ?? []).length * 140;
    return textTokens + attTokens + ctxMentions;
  }, [text, attachments, showAttachments]);

  const budgetRatio = Math.min(1, estimatedTokens / safeMaxTokens);
  const budgetPct = (estimatedTokens / safeMaxTokens) * 100;
  const budgetColor =
    budgetPct > 92 ? '#EF4444' : budgetPct > 75 ? '#F59E0B' : accentColor;

  const filteredPopoverItems = useMemo(() => {
    if (!popoverTrigger) return [];
    const q = popoverFilter.toLowerCase();
    return QUICK_ITEMS.filter(
      (item) =>
        item.trigger === popoverTrigger &&
        (item.token.toLowerCase().includes(q) || item.description.toLowerCase().includes(q)),
    );
  }, [popoverTrigger, popoverFilter]);

  useEffect(() => {
    setActiveOptionIdx(0);
  }, [popoverTrigger, popoverFilter]);

  // Simulated reply streaming loop
  useEffect(() => {
    if (!isStreamingReply) return undefined;

    if (reducedMotion) {
      setReplyVisibleLen(replyTarget.length);
      setIsStreamingReply(false);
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

      const s = streamRef.current;
      s.len = Math.min(s.target.length, s.len + dt * 210);
      const nextCount = Math.floor(s.len);
      setReplyVisibleLen(nextCount);

      if (nextCount >= s.target.length) {
        setIsStreamingReply(false);
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isStreamingReply, replyTarget, reducedMotion]);

  const insertToken = useCallback(
    (token: string) => {
      setText((prev) => {
        const match = prev.match(/(^|\s)([/@][\w./-]*)$/);
        if (match) {
          const idx = prev.length - match[2].length;
          return `${prev.slice(0, idx)}${token} `;
        }
        const spacer = prev.length > 0 && !prev.endsWith(' ') ? ' ' : '';
        return `${prev}${spacer}${token} `;
      });
      setPopoverTrigger(null);
      setPopoverFilter('');
      textareaRef.current?.focus();
    },
    [],
  );

  const handleTextChange = (val: string) => {
    setText(val);
    const match = val.match(/(^|\s)([/@])([\w./-]*)$/);
    if (match) {
      const trig = match[2] as '/' | '@';
      if (trig === '/' && !showSlashMenu) {
        setPopoverTrigger(null);
        return;
      }
      setPopoverTrigger(trig);
      setPopoverFilter(match[3] ?? '');
    } else {
      setPopoverTrigger(null);
      setPopoverFilter('');
    }
  };

  const handleSubmit = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const activeAttachments = showAttachments ? attachments : [];
    const generated = buildSimulatedReply(trimmed, selectedModel.label, activeAttachments);

    setLastSubmittedPrompt(trimmed);
    setPopoverTrigger(null);
    setModelOpen(false);

    streamRef.current = { len: reducedMotion ? generated.length : 0, target: generated };
    setReplyTarget(generated);
    setReplyVisibleLen(reducedMotion ? generated.length : 0);
    setIsStreamingReply(!reducedMotion);

    onSubmit?.({
      prompt: trimmed,
      model: selectedModel.id,
      attachments: activeAttachments,
    });
  }, [text, showAttachments, attachments, selectedModel, reducedMotion, onSubmit]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (popoverTrigger && filteredPopoverItems.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveOptionIdx((i) => (i + 1) % filteredPopoverItems.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveOptionIdx(
          (i) => (i - 1 + filteredPopoverItems.length) % filteredPopoverItems.length,
        );
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        const chosen = filteredPopoverItems[activeOptionIdx];
        if (chosen) insertToken(chosen.token);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setPopoverTrigger(null);
        return;
      }
    }

    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const addNextAttachment = () => {
    const nextSample = SAMPLE_ATTACHMENTS.find(
      (s) => !attachments.some((a) => a.id === s.id),
    );
    if (nextSample) {
      setAttachments((prev) => [...prev, nextSample]);
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div className={`w-full max-w-2xl space-y-3 text-[#ECEEF2] ${className}`}>
      {/* Simulated Assistant Reply Preview */}
      {replyTarget && (
        <div className="overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-lg">
          <div className="flex items-center justify-between border-b border-[#1E2230] bg-[#0B0D13] px-3.5 py-2">
            <div className="flex items-center gap-2 min-w-0">
              <Cpu className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
              <span className="truncate font-mono text-[11px] font-medium text-[#ECEEF2]">
                {selectedModel.label}
              </span>
              <span className="hidden sm:inline truncate font-mono text-[10px] text-[#636875]">
                re: &ldquo;{lastSubmittedPrompt}&rdquo;
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span
                className="font-mono text-[10px]"
                style={{ color: isStreamingReply ? accentColor : '#22C55E' }}
              >
                {isStreamingReply ? 'Streaming' : 'Done'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsStreamingReply(false);
                  setReplyTarget('');
                  setReplyVisibleLen(0);
                }}
                aria-label="Clear reply preview"
                className="rounded p-1 text-[#636875] transition-colors hover:bg-[#161922] hover:text-[#ECEEF2] cursor-pointer"
              >
                <Trash2 className="h-3 w-3" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <pre className="whitespace-pre-wrap px-3.5 py-3 font-mono text-[11.5px] leading-relaxed text-[#C8CCD6]">
            {replyTarget.slice(0, replyVisibleLen)}
            {isStreamingReply && (
              <span
                className="ml-0.5 inline-block h-3.5 w-1.5 align-middle"
                style={{ backgroundColor: accentColor }}
              />
            )}
          </pre>
        </div>
      )}

      {/* Main Composer Card */}
      <div className="relative rounded-xl border border-[#2A2F40] bg-[#0F1117] shadow-xl">
        {/* Slash / Context Quick-Insert Popover */}
        {popoverTrigger && filteredPopoverItems.length > 0 && (
          <div className="absolute right-3 bottom-full left-3 z-20 mb-2 overflow-hidden rounded-lg border border-[#2A2F40] bg-[#161922] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#1E2230] bg-[#0F1117] px-3 py-1.5 font-mono text-[10px] text-[#636875]">
              <span>
                {popoverTrigger === '/' ? 'SLASH COMMANDS' : 'CONTEXT REFERENCES'}
              </span>
              <span>UP/DOWN · ENTER TO INSERT</span>
            </div>
            <div className="max-h-44 overflow-y-auto p-1">
              {filteredPopoverItems.map((item, idx) => {
                const active = idx === activeOptionIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => insertToken(item.token)}
                    onMouseEnter={() => setActiveOptionIdx(idx)}
                    className={`flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                      active ? 'bg-[#1E2436] text-[#ECEEF2]' : 'text-[#9499A6]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[11.5px] font-medium" style={{ color: active ? accentColor : '#ECEEF2' }}>
                        {item.token}
                      </div>
                      <div className="truncate text-[11px] text-[#636875]">
                        {item.description}
                      </div>
                    </div>
                    <span className="shrink-0 rounded border border-[#2A2F40] bg-[#0F1117] px-1.5 py-0.5 font-mono text-[9.5px] text-[#9499A6]">
                      {item.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Attachment Chips Row */}
        {showAttachments && (
          <div className="flex flex-wrap items-center gap-1.5 border-b border-[#1E2230] px-3.5 py-2.5">
            {attachments.map((att) => (
              <span
                key={att.id}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10.5px] text-[#ECEEF2]"
              >
                {renderAttachmentIcon(att.kind, accentColor)}
                <span>{att.name}</span>
                <span className="text-[#636875] tabular-nums">{att.tokens}t</span>
                <button
                  type="button"
                  onClick={() => removeAttachment(att.id)}
                  aria-label={`Remove ${att.name}`}
                  className="ml-0.5 rounded p-0.5 text-[#636875] transition-colors hover:text-[#ECEEF2] cursor-pointer"
                >
                  <X className="h-3 w-3" strokeWidth={1.5} />
                </button>
              </span>
            ))}

            {attachments.length < SAMPLE_ATTACHMENTS.length && (
              <button
                type="button"
                onClick={addNextAttachment}
                className="inline-flex items-center gap-1 rounded-md border border-dashed border-[#2A2F40] bg-[#0B0D13] px-2 py-1 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
              >
                <Paperclip className="h-3 w-3" strokeWidth={1.5} />
                <span>Attach file</span>
              </button>
            )}
          </div>
        )}

        {/* Textarea Editor */}
        <div className="px-3.5 pt-3 pb-2">
          <textarea
            ref={textareaRef}
            rows={3}
            value={text}
            onChange={(e) => handleTextChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-label="AI prompt input"
            className="w-full resize-none bg-transparent text-[13px] leading-relaxed text-[#ECEEF2] placeholder-[#636875] outline-none"
          />

          {/* Quick Prompt Sample Pills */}
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] text-[#636875]">Presets:</span>
            {QUICK_PROMPTS.map((qp, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setText(qp);
                  setPopoverTrigger(null);
                  textareaRef.current?.focus();
                }}
                className="truncate max-w-[210px] rounded border border-[#1E2230] bg-[#0B0D13] px-2 py-0.5 font-mono text-[10px] text-[#9499A6] transition-colors hover:border-[#2A2F40] hover:text-[#ECEEF2] cursor-pointer"
              >
                {qp}
              </button>
            ))}
          </div>
        </div>

        {/* Token Budget Bar */}
        <div className="px-3.5 pb-2">
          <div className="flex items-center justify-between font-mono text-[10px] text-[#636875] tabular-nums pb-1">
            <span>Token Budget</span>
            <span style={{ color: budgetPct > 75 ? budgetColor : '#9499A6' }}>
              {estimatedTokens.toLocaleString('en-US')} / {safeMaxTokens.toLocaleString('en-US')} tok (
              {budgetPct.toFixed(0)}%)
            </span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-[#161922]">
            <div
              className="h-full rounded-full transition-[width,background-color] duration-200"
              style={{
                width: `${Math.round(budgetRatio * 100)}%`,
                backgroundColor: budgetColor,
              }}
            />
          </div>
        </div>

        {/* Bottom Control Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-3.5 py-2.5 rounded-b-xl">
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Model Selector Pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setModelOpen((o) => !o)}
                className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
                <span>{selectedModel.label}</span>
                <ChevronDown className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
              </button>

              {modelOpen && (
                <div className="absolute bottom-full left-0 z-30 mb-1.5 w-60 overflow-hidden rounded-lg border border-[#2A2F40] bg-[#161922] p-1 shadow-2xl">
                  {MODELS.map((m) => {
                    const active = m.id === selectedModel.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setSelectedModelId(m.id);
                          setModelOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left font-mono text-[11px] transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1E2436] text-[#ECEEF2]'
                            : 'text-[#9499A6] hover:bg-[#1A1F2E] hover:text-[#ECEEF2]'
                        }`}
                      >
                        <div>
                          <div>{m.label}</div>
                          <div className="text-[9.5px] text-[#636875]">
                            {m.contextLabel} · {m.speedTag}
                          </div>
                        </div>
                        {active && (
                          <Check className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {showSlashMenu && (
              <button
                type="button"
                onClick={() =>
                  setPopoverTrigger((p) => (p === '/' ? null : '/'))
                }
                aria-pressed={popoverTrigger === '/'}
                className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 font-mono text-[11px] transition-colors cursor-pointer ${
                  popoverTrigger === '/'
                    ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                <Slash className="h-3 w-3" strokeWidth={1.5} />
                <span className="hidden sm:inline">Commands</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setPopoverTrigger((p) => (p === '@' ? null : '@'))}
              aria-pressed={popoverTrigger === '@'}
              className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 font-mono text-[11px] transition-colors cursor-pointer ${
                popoverTrigger === '@'
                  ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                  : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
              }`}
            >
              <AtSign className="h-3 w-3" strokeWidth={1.5} />
              <span className="hidden sm:inline">Context</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1 font-mono text-[10px] text-[#636875]">
              <Command className="h-2.5 w-2.5" strokeWidth={1.5} />
              <span>Enter</span>
            </span>

            {isStreamingReply ? (
              <button
                type="button"
                onClick={() => setIsStreamingReply(false)}
                className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#EF4444]/50 bg-[#EF4444]/15 px-3 font-mono text-[11px] font-medium text-[#EF4444] transition-colors cursor-pointer"
              >
                <Square className="h-3 w-3 fill-current" strokeWidth={1.5} />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!text.trim()}
                className="inline-flex h-7 items-center gap-1.5 rounded-md px-3 font-mono text-[11px] font-medium text-white transition-opacity disabled:opacity-40 cursor-pointer"
                style={{ backgroundColor: accentColor }}
              >
                <span>Run</span>
                <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
