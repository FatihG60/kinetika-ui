import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  Eye,
  FileCode2,
  FileText,
  Image as ImageIcon,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';

export type AttachmentModality = 'code' | 'image' | 'pdf' | 'audio';

export interface MultimodalAttachment {
  /** Unique identifier for this context item */
  id: string;
  /** Filename or context label */
  name: string;
  /** Synthetic attachment modality */
  kind: AttachmentModality;
  /** Estimated context token cost */
  tokens: number;
  /** Human-readable size or duration badge */
  sizeLabel: string;
  /** Secondary modality specification */
  metaLabel: string;
  /** Synthetic code or PDF lines for inline preview */
  previewLines?: string[];
  /** Synthetic blueprint nodes for image modality */
  blueprintNodes?: string[];
  /** Normalized amplitude bars for audio waveform modality */
  audioBars?: number[];
  /** Optional synthetic speech caption for audio preview */
  transcript?: string;
}

export interface MultimodalAttachmentBarProps {
  /** Total prompt token budget used for utilization calculation */
  maxTokens?: number;
  /** Show animated token cost budget bar and modality breakdown */
  showBudgetMeter?: boolean;
  /** Primary accent color for active preview border and budget fill */
  accentColor?: string;
  /** Optional callback fired when attachments list changes */
  onChange?: (items: MultimodalAttachment[]) => void;
  /** Optional outer utility classes */
  className?: string;
}

const DEFAULT_ATTACHMENTS: MultimodalAttachment[] = [
  {
    id: 'ctx-code-router',
    name: 'backpressureGuard.ts',
    kind: 'code',
    tokens: 640,
    sizeLabel: '3.8 KB',
    metaLabel: 'TypeScript · 92 lines',
    previewLines: [
      'export function enforceSocketWatermark(sock: SocketState, bytes: number): boolean {',
      '  if (sock.bufferedBytes + bytes > HIGH_WATER_MARK) {',
      '    sock.paused = true;',
      '    return false; // defer producer until drain event',
      '  }',
      '  return true;',
      '}',
    ],
  },
  {
    id: 'ctx-img-blueprint',
    name: 'edge-topology-blueprint.svg',
    kind: 'image',
    tokens: 1024,
    sizeLabel: '1280x720',
    metaLabel: 'Vision High-Res · Blueprint',
    blueprintNodes: ['Edge Ingress', 'Router Cache', 'Planner Agent', 'Schema Guard'],
  },
  {
    id: 'ctx-pdf-spec',
    name: 'latency-sla-spec-v2.pdf',
    kind: 'pdf',
    tokens: 1480,
    sizeLabel: '14 pages',
    metaLabel: 'PDF OCR · Indexed',
    previewLines: [
      'Section 3.2 - Streaming Time-To-First-Token Budget',
      'P95 TTFT must remain <= 220ms under 4,000 req/s regional burst.',
      'KV-cache prefix pinning is mandatory for system prompts > 1,024 tokens.',
    ],
  },
  {
    id: 'ctx-audio-note',
    name: 'standup-architecture-note.wav',
    kind: 'audio',
    tokens: 520,
    sizeLabel: '00:38',
    metaLabel: '16 kHz Mono · PCM',
    audioBars: [
      0.24, 0.42, 0.78, 0.61, 0.35, 0.88, 0.94, 0.56, 0.32, 0.69, 0.82, 0.48,
      0.28, 0.64, 0.91, 0.73, 0.41, 0.57, 0.84, 0.52, 0.31, 0.44, 0.25, 0.18,
    ],
    transcript:
      '"Keep the speculative draft window capped at 5 tokens so verification stays under 18ms per step."',
  },
];

const EXTRA_CONTEXT_POOL: MultimodalAttachment[] = [
  {
    id: 'ctx-code-eval',
    name: 'cosineSimilarity.ts',
    kind: 'code',
    tokens: 410,
    sizeLabel: '2.1 KB',
    metaLabel: 'TypeScript · SIMD Ready',
    previewLines: [
      'export function cosineSim(a: Float32Array, b: Float32Array): number {',
      '  let dot = 0, na = 0, nb = 0;',
      '  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] ** 2; nb += b[i] ** 2; }',
      '  return dot / Math.max(1e-9, Math.sqrt(na) * Math.sqrt(nb));',
      '}',
    ],
  },
  {
    id: 'ctx-img-wireframe',
    name: 'voice-dock-wireframe.png',
    kind: 'image',
    tokens: 768,
    sizeLabel: '960x540',
    metaLabel: 'Vision Standard · UI Spec',
    blueprintNodes: ['Mic Capture', 'VAD Gate', 'Dual Wave', 'TTS Stream'],
  },
  {
    id: 'ctx-pdf-compliance',
    name: 'pii-redaction-policy.pdf',
    kind: 'pdf',
    tokens: 920,
    sizeLabel: '8 pages',
    metaLabel: 'PDF Table · Policy',
    previewLines: [
      'Rule 4.1 - Deterministic Token Scrubbing',
      'Bearer tokens, SSNs, and private keys must be masked prior to vector indexing.',
    ],
  },
  {
    id: 'ctx-audio-trace',
    name: 'incident-postmortem-clip.wav',
    kind: 'audio',
    tokens: 390,
    sizeLabel: '00:24',
    metaLabel: '16 kHz Mono · Whisper',
    audioBars: [
      0.18, 0.36, 0.65, 0.85, 0.52, 0.44, 0.77, 0.92, 0.68, 0.39, 0.51, 0.74,
      0.61, 0.34, 0.49, 0.81, 0.58, 0.32, 0.43, 0.29, 0.21, 0.37, 0.26, 0.16,
    ],
    transcript:
      '"After enabling prefix caching on the system prompt, cache hit rate jumped from 41% to 88%."',
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function modalityStyle(kind: AttachmentModality): {
  label: string;
  color: string;
  bg: string;
} {
  switch (kind) {
    case 'code':
      return { label: 'CODE', color: '#60A5FA', bg: 'rgba(96, 165, 250, 0.14)' };
    case 'image':
      return { label: 'BLUEPRINT', color: '#A78BFA', bg: 'rgba(167, 139, 250, 0.14)' };
    case 'pdf':
      return { label: 'SPEC PDF', color: '#34D399', bg: 'rgba(52, 211, 153, 0.14)' };
    case 'audio':
      return { label: 'AUDIO', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.14)' };
  }
}

function renderModalityIcon(kind: AttachmentModality, color: string) {
  const cls = 'h-3.5 w-3.5 shrink-0';
  switch (kind) {
    case 'code':
      return <FileCode2 className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'image':
      return <ImageIcon className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'pdf':
      return <FileText className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'audio':
      return <AudioLines className={cls} style={{ color }} strokeWidth={1.6} />;
  }
}

export const MultimodalAttachmentBar: React.FC<MultimodalAttachmentBarProps> = ({
  maxTokens = 8192,
  showBudgetMeter = true,
  accentColor = '#3B82F6',
  onChange,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const safeMaxTokens = Number.isFinite(maxTokens) ? Math.max(2048, maxTokens) : 8192;

  const [items, setItems] = useState<MultimodalAttachment[]>(DEFAULT_ATTACHMENTS);
  const [previewId, setPreviewId] = useState<string | null>(DEFAULT_ATTACHMENTS[0].id);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [audioPlaying, setAudioPlaying] = useState<boolean>(false);
  const [audioProgress, setAudioProgress] = useState<number>(0.35);
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);

  const totalTokens = useMemo(
    () => items.reduce((sum, item) => sum + item.tokens, 0),
    [items],
  );
  const [displayTokens, setDisplayTokens] = useState<number>(totalTokens);
  const displayTokensRef = useRef<number>(totalTokens);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChangeMq = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChangeMq);
    return () => mq.removeEventListener('change', onChangeMq);
  }, []);

  // Smooth spring-like interpolation for token budget bar
  useEffect(() => {
    if (reducedMotion) {
      displayTokensRef.current = totalTokens;
      setDisplayTokens(totalTokens);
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
      const alpha = 1 - Math.exp(-12 * dt);
      const next = cur + (totalTokens - cur) * alpha;
      if (Math.abs(next - totalTokens) < 1) {
        displayTokensRef.current = totalTokens;
        setDisplayTokens(totalTokens);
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
  }, [totalTokens, reducedMotion]);

  // Synthetic audio playhead sweep when audio preview is playing (pure visual timer)
  useEffect(() => {
    if (!audioPlaying || reducedMotion) return undefined;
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
      setAudioProgress((prev) => (prev + dt * 0.18) % 1);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [audioPlaying, reducedMotion]);

  const availablePool = useMemo(() => {
    const activeIds = new Set(items.map((i) => i.id));
    return [...DEFAULT_ATTACHMENTS, ...EXTRA_CONTEXT_POOL].filter(
      (candidate) => !activeIds.has(candidate.id),
    );
  }, [items]);

  const handleRemove = (id: string) => {
    const next = items.filter((item) => item.id !== id);
    setItems(next);
    if (previewId === id) {
      setPreviewId(next[0]?.id ?? null);
      setAudioPlaying(false);
    }
    onChange?.(next);
  };

  const handleAdd = (item: MultimodalAttachment) => {
    if (items.some((existing) => existing.id === item.id)) return;
    const next = [...items, item];
    setItems(next);
    setPreviewId(item.id);
    setMenuOpen(false);
    setAudioPlaying(false);
    onChange?.(next);
  };

  const handleRestoreDefaults = () => {
    setItems(DEFAULT_ATTACHMENTS);
    setPreviewId(DEFAULT_ATTACHMENTS[0].id);
    setMenuOpen(false);
    setAudioPlaying(false);
    onChange?.(DEFAULT_ATTACHMENTS);
  };

  const activePreview = items.find((i) => i.id === previewId) ?? null;
  const budgetPct = Math.min(100, (displayTokens / safeMaxTokens) * 100);
  const rawPct = (totalTokens / safeMaxTokens) * 100;
  const meterColor = rawPct > 92 ? '#EF4444' : rawPct > 75 ? '#F59E0B' : accentColor;

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Layers className="h-3.5 w-3.5" strokeWidth={1.6} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Multimodal Context Tray
              </span>
              <span className="rounded-full border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] text-[#9499A6] tabular-nums">
                {items.length} attached
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Click any context chip to inspect payload · Remove or add synthetic modalities
            </p>
          </div>
        </div>

        <div className="relative flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleRestoreDefaults}
            aria-label="Reset attachments"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[10.5px] font-medium text-[#ECEEF2] transition-colors cursor-pointer"
            style={{
              borderColor: menuOpen ? accentColor : '#2A2F40',
              backgroundColor: menuOpen ? `${accentColor}22` : '#161922',
            }}
          >
            <Plus className="h-3 w-3" strokeWidth={1.7} />
            <span>Add Context</span>
          </button>

          {menuOpen && (
            <div className="absolute top-9 right-0 z-20 w-72 rounded-lg border border-[#2A2F40] bg-[#0F1117] p-1.5 shadow-2xl">
              <div className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[#636875]">
                Synthetic Context Assets
              </div>
              {availablePool.length === 0 ? (
                <div className="px-2 py-3 text-center font-mono text-[11px] text-[#636875]">
                  All synthetic assets attached
                </div>
              ) : (
                <div className="max-h-56 space-y-1 overflow-y-auto">
                  {availablePool.map((candidate) => {
                    const style = modalityStyle(candidate.kind);
                    return (
                      <button
                        key={candidate.id}
                        type="button"
                        onClick={() => handleAdd(candidate)}
                        className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-[#161922] cursor-pointer"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          {renderModalityIcon(candidate.kind, style.color)}
                          <div className="min-w-0">
                            <div className="truncate text-[11.5px] font-medium text-[#ECEEF2]">
                              {candidate.name}
                            </div>
                            <div className="font-mono text-[9.5px] text-[#636875]">
                              {style.label} · {candidate.sizeLabel}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-[#9499A6] tabular-nums">
                          +{candidate.tokens} tok
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Token Cost Budget Meter */}
      {showBudgetMeter && (
        <div className="border-b border-[#1E2230] bg-[#0C0E14] px-4 py-2.5">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[10.5px] tabular-nums">
            <span className="text-[#9499A6]">
              Context Token Budget ·{' '}
              <span className="text-[#ECEEF2]">{Math.round(displayTokens).toLocaleString('en-US')}</span>{' '}
              / {safeMaxTokens.toLocaleString('en-US')} tok
            </span>
            <span style={{ color: meterColor }}>{rawPct.toFixed(1)}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#161922]">
            <div
              className="h-full rounded-full transition-colors duration-150"
              style={{
                width: `${budgetPct.toFixed(2)}%`,
                backgroundColor: meterColor,
              }}
            />
          </div>
        </div>
      )}

      {/* Attachment Chips Tray */}
      <div className="flex flex-wrap gap-2 bg-[#0A0B0E] px-4 py-3">
        {items.length === 0 ? (
          <div className="flex w-full items-center justify-between rounded-lg border border-dashed border-[#2A2F40] bg-[#0F1117] px-3 py-3 font-mono text-[11px] text-[#636875]">
            <span>No multimodal context attached to prompt.</span>
            <button
              type="button"
              onClick={handleRestoreDefaults}
              className="text-[#3B82F6] hover:underline cursor-pointer"
            >
              Restore 4 modalities
            </button>
          </div>
        ) : (
          items.map((item) => {
            const style = modalityStyle(item.kind);
            const isSelected = previewId === item.id;
            return (
              <div
                key={item.id}
                onClick={() => {
                  setPreviewId((prev) => (prev === item.id ? null : item.id));
                  setAudioPlaying(false);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setPreviewId((prev) => (prev === item.id ? null : item.id));
                    setAudioPlaying(false);
                  }
                }}
                className="group flex items-center gap-2 rounded-lg border px-2.5 py-1.5 transition-colors cursor-pointer"
                style={{
                  borderColor: isSelected ? accentColor : '#2A2F40',
                  backgroundColor: isSelected ? '#161B29' : '#161922',
                }}
              >
                {renderModalityIcon(item.kind, style.color)}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="max-w-[160px] truncate text-[11.5px] font-medium text-[#ECEEF2]">
                      {item.name}
                    </span>
                    <span
                      className="rounded px-1 py-0.2 font-mono text-[9px] font-medium"
                      style={{ backgroundColor: style.bg, color: style.color }}
                    >
                      {style.label}
                    </span>
                  </div>
                  <div className="font-mono text-[9.5px] text-[#636875] tabular-nums">
                    {item.tokens} tok · {item.sizeLabel}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(item.id);
                  }}
                  aria-label={`Remove ${item.name}`}
                  className="ml-1 flex h-5 w-5 items-center justify-center rounded text-[#636875] transition-colors hover:bg-[#1E2230] hover:text-[#ECEEF2] cursor-pointer"
                >
                  <X className="h-3 w-3" strokeWidth={1.7} />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Inline Preview Drawer */}
      {activePreview && (
        <div className="border-t border-[#1E2230] bg-[#0F1117] px-4 py-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Eye className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.6} />
              <span className="font-mono text-[11px] font-medium text-[#ECEEF2]">
                {activePreview.name}
              </span>
              <span className="font-mono text-[10px] text-[#636875]">
                {activePreview.metaLabel}
              </span>
            </div>
            <span className="font-mono text-[10px] text-[#9499A6] tabular-nums">
              {activePreview.tokens} tokens
            </span>
          </div>

          {activePreview.kind === 'code' && (
            <div className="overflow-x-auto rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-2.5 font-mono text-[11px] leading-relaxed">
              {(activePreview.previewLines ?? []).map((line, idx) => (
                <div key={idx} className="flex gap-3">
                  <span className="w-4 select-none text-right text-[#636875] tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="whitespace-pre text-[#C8CCD6]">{line}</span>
                </div>
              ))}
            </div>
          )}

          {activePreview.kind === 'image' && (
            <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-2.5">
              <svg
                viewBox="0 0 460 92"
                className="h-24 w-full select-none"
                role="img"
                aria-label="Synthetic architectural blueprint preview"
              >
                <defs>
                  <pattern
                    id={`bp-grid-${uid}`}
                    width="16"
                    height="16"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 16 0 L 0 0 0 16"
                      fill="none"
                      stroke="#1E2230"
                      strokeWidth="0.7"
                    />
                  </pattern>
                </defs>
                <rect width="460" height="92" rx="6" fill={`url(#bp-grid-${uid})`} />
                {(activePreview.blueprintNodes ?? []).map((label, idx, arr) => {
                  const boxX = 18 + idx * 112;
                  return (
                    <g key={label}>
                      <rect
                        x={boxX}
                        y={28}
                        width={88}
                        height={34}
                        rx={5}
                        fill="#161922"
                        stroke={idx === 2 ? accentColor : '#2A2F40'}
                        strokeWidth={1.3}
                      />
                      <text
                        x={boxX + 44}
                        y={48}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontFamily="var(--font-mono)"
                        fill="#ECEEF2"
                      >
                        {label}
                      </text>
                      {idx < arr.length - 1 && (
                        <line
                          x1={boxX + 88}
                          y1={45}
                          x2={boxX + 112}
                          y2={45}
                          stroke={accentColor}
                          strokeWidth={1.4}
                          strokeDasharray="3 2"
                        />
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          )}

          {activePreview.kind === 'pdf' && (
            <div className="space-y-1.5 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3">
              {(activePreview.previewLines ?? []).map((line, idx) => (
                <p
                  key={idx}
                  className={
                    idx === 0
                      ? 'font-mono text-[11px] font-semibold text-[#34D399]'
                      : 'text-[11.5px] leading-relaxed text-[#C4C9D4]'
                  }
                >
                  {line}
                </p>
              ))}
            </div>
          )}

          {activePreview.kind === 'audio' && (
            <div className="space-y-2 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setAudioPlaying((prev) => !prev)}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#ECEEF2] transition-colors hover:border-[#F59E0B] cursor-pointer"
                  aria-label={audioPlaying ? 'Pause audio preview' : 'Play audio preview'}
                >
                  {audioPlaying ? (
                    <Pause className="h-3.5 w-3.5 text-[#F59E0B]" strokeWidth={1.7} />
                  ) : (
                    <Play className="h-3.5 w-3.5 text-[#F59E0B]" strokeWidth={1.7} />
                  )}
                </button>

                <div className="flex h-8 flex-1 items-center gap-1">
                  {(activePreview.audioBars ?? []).map((amp, idx, arr) => {
                    const ratio = idx / Math.max(1, arr.length - 1);
                    const active = ratio <= audioProgress;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setAudioProgress(ratio)}
                        aria-label={`Seek waveform bar ${idx + 1}`}
                        className="flex h-full flex-1 items-center justify-center cursor-pointer"
                      >
                        <span
                          className="w-full rounded-full transition-colors"
                          style={{
                            height: `${Math.max(18, Math.round(amp * 100))}%`,
                            backgroundColor: active ? '#F59E0B' : '#2A2F40',
                          }}
                        />
                      </button>
                    );
                  })}
                </div>

                <span className="font-mono text-[10px] text-[#9499A6] tabular-nums">
                  {activePreview.sizeLabel}
                </span>
              </div>

              {activePreview.transcript && (
                <p className="font-mono text-[11px] text-[#9499A6]">
                  Transcript: <span className="text-[#C8CCD6]">{activePreview.transcript}</span>
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
