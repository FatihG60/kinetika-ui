import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Minimize2,
  RotateCcw,
  Star,
  Terminal,
} from 'lucide-react';
import type { ComponentEntry, ViewportMode } from '../../types/studio';
import { ENGINE_META } from './categoryMeta';
import { highlightTsxLine } from './codeHighlight';

export type WorkspaceTab = 'preview' | 'source' | 'props';
export type StageSurface = 'dot' | 'blueprint' | 'pure' | 'check';

export interface StageWorkspaceProps {
  entry: ComponentEntry;
  propsState: Record<string, unknown>;
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  viewport: ViewportMode;
  replayKey: number;
  onReplay: () => void;
  stageSurface: StageSurface;
  onStageSurfaceChange: (surface: StageSurface) => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onStepComponent: (delta: -1 | 1) => void;
  componentIndex: number;
  totalCount: number;
  isZenMode: boolean;
  onToggleZen: () => void;
}

const SURFACE_OPTIONS: { id: StageSurface; label: string; className: string }[] = [
  { id: 'dot', label: 'Dots', className: 'studio-dot-grid' },
  { id: 'blueprint', label: 'Grid', className: 'studio-blueprint-grid' },
  { id: 'pure', label: 'Dark', className: 'studio-surface-pure' },
  { id: 'check', label: 'Check', className: 'studio-surface-check' },
];

const LandingFrame: React.FC<{
  entry: ComponentEntry;
  propsState: Record<string, unknown>;
  replayKey: number;
}> = ({ entry, propsState, replayKey }) => {
  const isBackground = entry.category === 'backgrounds';

  return (
    <div className="m-auto max-w-5xl w-full rounded-xl border border-[#222736] bg-[#0A0B0E] overflow-hidden shadow-2xl">
      {/* Mini SaaS Landing Navbar */}
      <div className="flex h-11 items-center justify-between border-b border-[#1E2230] bg-[#0F1117] px-5 select-none">
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded border border-[#2A2F40] bg-[#161922]">
            <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="5" height="5" rx="1" fill="#ECEEF2" />
              <rect x="9" y="2" width="5" height="5" rx="1" fill="#3B82F6" />
              <rect x="2" y="9" width="5" height="5" rx="1" fill="#636875" />
              <path d="M9 9H14V14H9V9Z" stroke="#ECEEF2" strokeWidth="1.4" />
            </svg>
          </span>
          <span className="text-[12.5px] font-semibold tracking-tight text-[#ECEEF2]">
            Kinetika
          </span>
        </div>

        <div className="flex items-center gap-5 text-[11.5px] text-[#9499A6]">
          <span className="hidden sm:inline hover:text-[#ECEEF2]">Docs</span>
          <span className="hidden sm:inline hover:text-[#ECEEF2]">Changelog</span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-[#ECEEF2]">
            <Terminal className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.5} />
            <span>Deploy</span>
          </span>
        </div>
      </div>

      {isBackground ? (
        <div className="relative min-h-[440px] w-full overflow-hidden bg-[#0A0B0E]">
          <div className="absolute inset-0 [&>div]:!h-full [&>div]:!rounded-none [&>div]:!border-0">
            {entry.renderPreview(propsState, replayKey)}
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0A0B0E]/25 via-[#0A0B0E]/45 to-[#0A0B0E]/85" />
          <div className="pointer-events-none relative z-10 flex min-h-[440px] flex-col items-center justify-center px-8 py-14 text-center">
            <span className="rounded-full border border-[#2A2F40] bg-[#0F1117]/85 px-3 py-1 font-mono text-[10.5px] text-[#9499A6]">
              {entry.family ?? 'Background System'} · {entry.name}
            </span>

            <h2 className="mt-5 max-w-2xl text-3xl sm:text-4xl font-semibold tracking-tight text-[#ECEEF2]">
              Precision Motion for Modern Interfaces
            </h2>

            <p className="mt-3 max-w-lg text-[13.5px] leading-relaxed text-[#9499A6]">
              Deterministic physics, GPU-composited shaders, and zero-dependency visual primitives
              engineered for production React applications.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#ECEEF2] px-4 py-2 text-[12px] font-medium text-[#0A0B0E]">
                <span>Start Building</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
              <span className="inline-flex items-center rounded-md border border-[#2A2F40] bg-[#161922]/90 px-4 py-2 text-[12px] font-medium text-[#ECEEF2]">
                Read Docs
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col">
          <div className="border-b border-[#1E2230] bg-[#0B0D12] px-8 pt-9 pb-7 text-center">
            <span className="inline-flex items-center rounded-full border border-[#2A2F40] bg-[#161922] px-3 py-0.5 font-mono text-[10.5px] text-[#9499A6]">
              {entry.family ?? 'UI Component'} · {entry.name}
            </span>

            <h2 className="mx-auto mt-4 max-w-2xl text-2xl sm:text-3xl font-semibold tracking-tight text-[#ECEEF2]">
              Build Tactile Interfaces Without Runtime Overhead
            </h2>

            <p className="mx-auto mt-2.5 max-w-xl text-[13px] leading-relaxed text-[#9499A6]">
              {entry.summary}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 select-none">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#3B82F6] px-3.5 py-1.5 text-[12px] font-medium text-white">
                <span>Get Started</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
              <span className="inline-flex items-center rounded-md border border-[#2A2F40] bg-[#161922] px-3.5 py-1.5 text-[12px] font-medium text-[#ECEEF2]">
                Inspect API
              </span>
            </div>
          </div>

          <div className="studio-dot-grid px-6 py-8 sm:px-8">
            <div className="mx-auto w-full max-w-4xl">{entry.renderPreview(propsState, replayKey)}</div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[#1E2230] border-t border-[#1E2230] bg-[#0F1117] text-center select-none">
            <div className="px-4 py-3">
              <div className="font-mono text-[11px] font-medium text-[#ECEEF2]">Zero Runtime Deps</div>
              <div className="mt-0.5 text-[10.5px] text-[#636875]">Copy-paste TSX primitive</div>
            </div>
            <div className="px-4 py-3">
              <div className="font-mono text-[11px] font-medium text-[#ECEEF2]">60 FPS Composited</div>
              <div className="mt-0.5 text-[10.5px] text-[#636875]">Clamped dt &amp; DPR cap</div>
            </div>
            <div className="px-4 py-3">
              <div className="font-mono text-[11px] font-medium text-[#ECEEF2]">TypeScript Strict</div>
              <div className="mt-0.5 text-[10.5px] text-[#636875]">React 19 compatible</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const StageWorkspace: React.FC<StageWorkspaceProps> = ({
  entry,
  propsState,
  activeTab,
  onTabChange,
  viewport,
  replayKey,
  onReplay,
  stageSurface,
  onStageSurfaceChange,
  isFavorite,
  onToggleFavorite,
  onStepComponent,
  componentIndex,
  totalCount,
  isZenMode,
  onToggleZen,
}) => {
  const [sourceMode, setSourceMode] = useState<'usage' | 'component'>('usage');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const usageCode = entry.generateUsage(propsState);
  const displayedCode = sourceMode === 'usage' ? usageCode : entry.sourceCode;
  const codeLines = displayedCode.split('\n');

  const handleCopyDisplayed = async () => {
    try {
      await navigator.clipboard.writeText(displayedCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  const handleDownloadTsx = () => {
    try {
      const blob = new Blob([entry.sourceCode], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${entry.name}.tsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // Download fallback ignored
    }
  };

  const tabs: { id: WorkspaceTab; label: string }[] = [
    { id: 'preview', label: 'Preview' },
    { id: 'source', label: 'Source' },
    { id: 'props', label: 'Props' },
  ];

  const viewportWrapperClass =
    viewport === 'mobile'
      ? 'm-auto w-full max-w-[390px] rounded-xl border border-[#2A2F40] bg-[#0A0B0E] p-4 shadow-2xl'
      : viewport === 'card'
        ? 'm-auto w-full max-w-[740px] rounded-xl border border-[#1E2230] bg-[#0F1117]/70 p-6 shadow-xl'
        : 'm-auto w-full';

  const engineInfo = entry.engine ? ENGINE_META[entry.engine] : undefined;
  const surfaceClass =
    SURFACE_OPTIONS.find((s) => s.id === stageSurface)?.className ?? 'studio-dot-grid';

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-[#0A0B0E]">
      {/* Horizontal Underline Tab Bar + Surface Controls */}
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-[#1E2230] bg-[#0F1117] px-5 select-none">
        <div role="tablist" aria-label="Component workspace tabs" className="flex h-full items-center gap-6">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(tab.id)}
                className={`relative flex h-full items-center text-[12.5px] font-medium transition-colors cursor-pointer ${
                  active ? 'text-[#ECEEF2]' : 'text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                <span>{tab.label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 bottom-0 left-0 h-[2px] bg-[#3B82F6]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'preview' && viewport !== 'landing' && (
            <div
              role="group"
              aria-label="Stage canvas background"
              className="hidden sm:flex items-center rounded border border-[#1E2230] bg-[#0A0B0E] p-0.5"
            >
              {SURFACE_OPTIONS.map((opt) => {
                const active = stageSurface === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onStageSurfaceChange(opt.id)}
                    className={`rounded px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#192338] text-[#ECEEF2]'
                        : 'text-[#636875] hover:text-[#ECEEF2]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}

          {entry.supportsReplay && activeTab === 'preview' && (
            <button
              type="button"
              onClick={onReplay}
              className="flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 text-[11.5px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#1C202B] cursor-pointer"
              title="Replay animation (R)"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
              <span>Replay</span>
            </button>
          )}

          {isZenMode && (
            <button
              type="button"
              onClick={onToggleZen}
              className="flex h-7 items-center gap-1 rounded border border-[#3B82F6]/50 bg-[#192338] px-2 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#212E49] cursor-pointer"
              title="Exit Focus Mode (F / Esc)"
            >
              <Minimize2 className="h-3 w-3 text-[#60A5FA]" strokeWidth={1.6} />
              <span>Exit Focus</span>
            </button>
          )}
        </div>
      </div>

      {/* Component Header Strip */}
      <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[#1E2230] bg-[#0C0E14] px-5 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-[14px] font-semibold text-[#ECEEF2]">{entry.name}</h1>
            {entry.isNew && (
              <span className="shrink-0 rounded border border-[#3B82F6]/30 bg-[#3B82F6]/12 px-1.5 py-[1px] font-mono text-[9.5px] text-[#60A5FA]">
                NEW
              </span>
            )}
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              title={isFavorite ? 'Remove favorite' : 'Bookmark component'}
              className="shrink-0 rounded p-1 text-[#636875] transition-colors hover:bg-[#161922] hover:text-[#ECEEF2] cursor-pointer"
            >
              <Star
                className={`h-3.5 w-3.5 ${isFavorite ? 'fill-[#F59E0B] text-[#F59E0B]' : ''}`}
                strokeWidth={1.5}
              />
            </button>
          </div>
          <p className="mt-0.5 truncate text-[12px] text-[#9499A6]">{entry.summary}</p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden xl:flex items-center gap-1.5">
            {entry.family && (
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 text-[10.5px] font-medium text-[#ECEEF2]">
                {entry.family}
              </span>
            )}
            {engineInfo && (
              <span className="inline-flex items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] tracking-wider text-[#9499A6]">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: engineInfo.dotColor }}
                />
                <span>{engineInfo.shortLabel}</span>
              </span>
            )}
          </div>

          <div className="flex items-center rounded border border-[#1E2230] bg-[#0A0B0E] p-0.5 select-none">
            <button
              type="button"
              onClick={() => onStepComponent(-1)}
              aria-label="Previous component"
              title="Previous component ([)"
              className="rounded p-1 text-[#9499A6] transition-colors hover:bg-[#161922] hover:text-[#ECEEF2] cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
            <span className="px-1.5 font-mono text-[10px] tabular-nums text-[#636875]">
              {componentIndex}/{totalCount}
            </span>
            <button
              type="button"
              onClick={() => onStepComponent(1)}
              aria-label="Next component"
              title="Next component (])"
              className="rounded p-1 text-[#9499A6] transition-colors hover:bg-[#161922] hover:text-[#ECEEF2] cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'preview' && (
        <div className={`${viewport === 'landing' ? 'studio-dot-grid' : surfaceClass} flex flex-1 overflow-y-auto p-6`}>
          {viewport === 'landing' ? (
            <LandingFrame entry={entry} propsState={propsState} replayKey={replayKey} />
          ) : (
            <div className={viewportWrapperClass}>{entry.renderPreview(propsState, replayKey)}</div>
          )}
        </div>
      )}

      {activeTab === 'source' && (
        <div className="flex flex-1 flex-col overflow-hidden bg-[#0A0B0E]">
          <div className="flex h-10 shrink-0 items-center justify-between border-b border-[#1E2230] bg-[#0F1117] px-5">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5">
                <button
                  type="button"
                  onClick={() => setSourceMode('usage')}
                  className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    sourceMode === 'usage'
                      ? 'bg-[#192338] text-[#ECEEF2]'
                      : 'text-[#9499A6] hover:text-[#ECEEF2]'
                  }`}
                >
                  Usage (Live Props)
                </button>
                <button
                  type="button"
                  onClick={() => setSourceMode('component')}
                  className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    sourceMode === 'component'
                      ? 'bg-[#192338] text-[#ECEEF2]'
                      : 'text-[#9499A6] hover:text-[#ECEEF2]'
                  }`}
                >
                  Full Component (.tsx)
                </button>
              </div>
              <span className="hidden sm:inline font-mono text-[10.5px] tabular-nums text-[#636875]">
                {codeLines.length} lines
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadTsx}
                className="flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#9499A6] transition-colors hover:bg-[#1C202B] hover:text-[#ECEEF2] cursor-pointer"
                title={`Download ${entry.name}.tsx`}
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span className="hidden sm:inline">.tsx</span>
              </button>

              <button
                type="button"
                onClick={handleCopyDisplayed}
                className="flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#1C202B] cursor-pointer"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.75} />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.75} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-5 font-mono text-[12px] leading-relaxed">
            <div className="rounded-lg border border-[#1E2230] bg-[#0D0F16] py-3">
              {codeLines.map((line, idx) => (
                <div
                  key={`src-line-${idx}`}
                  className="flex px-4 hover:bg-[#161922]/60"
                >
                  <span className="w-10 shrink-0 select-none text-right pr-4 tabular-nums text-[#4E5463]">
                    {idx + 1}
                  </span>
                  <pre className="whitespace-pre text-[#D8DCE6]">{highlightTsxLine(line)}</pre>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'props' && (
        <div className="flex-1 overflow-y-auto bg-[#0A0B0E] p-5">
          <div className="overflow-hidden rounded-lg border border-[#1E2230] bg-[#0F1117]">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#1E2230] bg-[#131620] text-[11px] font-medium text-[#9499A6]">
                  <th className="px-4 py-2.5">Prop</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Default</th>
                  <th className="px-4 py-2.5">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#161922] text-[12px]">
                {entry.propDocs.map((doc) => (
                  <tr key={doc.name} className="hover:bg-[#161922]/50">
                    <td className="px-4 py-2.5 font-mono text-[11.5px] font-medium text-[#ECEEF2] whitespace-nowrap">
                      {doc.name}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-[#60A5FA] whitespace-nowrap">
                      {doc.type}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-[#9499A6] whitespace-nowrap">
                      {doc.defaultValue}
                    </td>
                    <td className="px-4 py-2.5 text-[#9499A6]">{doc.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
};
