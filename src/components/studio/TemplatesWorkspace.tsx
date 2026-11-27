import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Cpu,
  Download,
  Layers,
  LayoutTemplate,
  Minimize2,
  Monitor,
  Music2,
  Palette,
  Radar,
  Smartphone,
  Sparkles,
  Tablet,
  TrendingUp,
} from 'lucide-react';
import type { ComponentEntry, TemplateCategory, TemplateEntry } from '../../types/studio';
import { highlightTsxLine } from './codeHighlight';

export type TemplateTab = 'preview' | 'source';
export type TemplateFrameWidth = 'full' | 'tablet' | 'mobile';

export interface TemplatesWorkspaceProps {
  templates: TemplateEntry[];
  components: ComponentEntry[];
  selectedTemplateId: string;
  onSelectTemplate: (id: string) => void;
  onOpenComponent: (componentId: string) => void;
  isZenMode: boolean;
  onToggleZen: () => void;
}

const TEMPLATE_CATEGORY_META: Record<
  TemplateCategory,
  { label: string; Icon: React.FC<{ className?: string; strokeWidth?: number }> }
> = {
  ai: { label: 'AI & Agents', Icon: Cpu },
  saas: { label: 'SaaS Landing', Icon: Sparkles },
  fintech: { label: 'Fintech', Icon: TrendingUp },
  devtools: { label: 'DevTools', Icon: Code2 },
  audio: { label: 'Audio DAW', Icon: Music2 },
  telemetry: { label: 'Mission HUD', Icon: Radar },
  creative: { label: 'Design Lab', Icon: Palette },
};

export const TemplatesWorkspace: React.FC<TemplatesWorkspaceProps> = ({
  templates,
  components,
  selectedTemplateId,
  onSelectTemplate,
  onOpenComponent,
  isZenMode,
  onToggleZen,
}) => {
  const [activeTab, setActiveTab] = useState<TemplateTab>('preview');
  const [frameWidth, setFrameWidth] = useState<TemplateFrameWidth>('full');
  const [filterCat, setFilterCat] = useState<'all' | TemplateCategory>('all');
  const [copiedSource, setCopiedSource] = useState<boolean>(false);
  const copyTimerRef = useRef<number | null>(null);

  const componentByName = useMemo(() => {
    const map = new Map<string, ComponentEntry>();
    for (const c of components) {
      map.set(c.name, c);
    }
    return map;
  }, [components]);

  const activeIdx = useMemo(() => {
    const idx = templates.findIndex((t) => t.id === selectedTemplateId);
    return idx >= 0 ? idx : 0;
  }, [selectedTemplateId, templates]);

  const activeTemplate = templates[activeIdx] ?? templates[0];

  const visibleTemplates = useMemo(() => {
    if (filterCat === 'all') return templates;
    return templates.filter((t) => t.category === filterCat);
  }, [filterCat, templates]);

  const codeLines = useMemo(
    () => (activeTemplate ? activeTemplate.sourceCode.split('\n') : []),
    [activeTemplate],
  );

  const handleCopySource = async () => {
    if (!activeTemplate) return;
    try {
      await navigator.clipboard.writeText(activeTemplate.sourceCode);
      setCopiedSource(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedSource(false), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleDownloadSource = () => {
    if (!activeTemplate) return;
    try {
      const safeFile = activeTemplate.name.replace(/[^A-Za-z0-9_-]/g, '');
      const blob = new Blob([activeTemplate.sourceCode], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeFile || activeTemplate.id}.tsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // Ignore download errors
    }
  };

  const handleStep = (delta: -1 | 1) => {
    if (templates.length === 0) return;
    const nextIdx = (activeIdx + delta + templates.length) % templates.length;
    onSelectTemplate(templates[nextIdx].id);
  };

  if (!activeTemplate) {
    return (
      <div className="flex flex-1 items-center justify-center bg-[#0A0B0E] text-[13px] text-[#636875]">
        No page templates registered yet.
      </div>
    );
  }

  const frameClass =
    frameWidth === 'mobile'
      ? 'mx-auto w-full max-w-[420px] rounded-xl border border-[#2A2F40] bg-[#0A0B0E] shadow-2xl overflow-hidden'
      : frameWidth === 'tablet'
        ? 'mx-auto w-full max-w-[860px] rounded-xl border border-[#222736] bg-[#0A0B0E] shadow-2xl overflow-hidden'
        : 'mx-auto w-full max-w-[1440px] rounded-xl border border-[#1E2230] bg-[#0A0B0E] shadow-2xl overflow-hidden';

  return (
    <div className="flex min-w-0 flex-1 overflow-hidden bg-[#0A0B0E]">
      {/* Desktop Left Templates Rail */}
      {!isZenMode && (
        <aside className="hidden lg:flex w-[264px] shrink-0 flex-col border-r border-[#1E2230] bg-[#0F1117] select-none">
          <div className="border-b border-[#1E2230] p-3 space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2 text-[12px] font-medium text-[#ECEEF2]">
                <LayoutTemplate className="h-3.5 w-3.5 text-[#3B82F6]" strokeWidth={1.6} />
                <span>Page Templates</span>
              </div>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[10px] tabular-nums text-[#60A5FA]">
                {templates.length} Ready
              </span>
            </div>

            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setFilterCat('all')}
                className={`rounded px-2 py-0.5 text-[10.5px] font-medium transition-colors cursor-pointer ${
                  filterCat === 'all'
                    ? 'bg-[#192338] text-[#ECEEF2]'
                    : 'bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                All
              </button>
              {(Object.keys(TEMPLATE_CATEGORY_META) as TemplateCategory[]).map((cat) => {
                const count = templates.filter((t) => t.category === cat).length;
                if (count === 0) return null;
                const active = filterCat === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilterCat(cat)}
                    className={`rounded px-2 py-0.5 text-[10.5px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#192338] text-[#ECEEF2]'
                        : 'bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                    }`}
                  >
                    {TEMPLATE_CATEGORY_META[cat].label}
                  </button>
                );
              })}
            </div>
          </div>

          <nav aria-label="Page templates" className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
            {visibleTemplates.map((tpl) => {
              const active = tpl.id === activeTemplate.id;
              const catInfo = TEMPLATE_CATEGORY_META[tpl.category];
              const CatIcon = catInfo.Icon;

              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onSelectTemplate(tpl.id)}
                  className={`relative flex w-full flex-col gap-1.5 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#3B82F6]/60 bg-[#141B2D]'
                      : 'border-[#1E2230] bg-[#12151E] hover:border-[#2A2F40] hover:bg-[#161A25]'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2.5 bottom-2.5 left-0 w-[2px] rounded-r bg-[#3B82F6]"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-[#9499A6]">
                      <CatIcon
                        className="h-3 w-3"
                        strokeWidth={1.6}
                      />
                      <span>{catInfo.label}</span>
                    </span>
                    <span className="rounded border border-[#2A2F40] bg-[#0F1117] px-1.5 py-[1px] font-mono text-[9.5px] tabular-nums text-[#636875]">
                      {tpl.usedComponents.length} blocks
                    </span>
                  </div>

                  <div className="text-[12.5px] font-semibold text-[#ECEEF2]">{tpl.name}</div>
                  <div className="line-clamp-2 text-[11px] leading-snug text-[#9499A6]">
                    {tpl.tagline}
                  </div>
                </button>
              );
            })}
          </nav>
        </aside>
      )}

      {/* Main Template Preview / Source Surface */}
      <main className="flex min-w-0 flex-1 flex-col bg-[#0A0B0E]">
        {/* Top Bar: Preview | Source Tabs + Width Frame + Stepper */}
        <div className="flex h-10 shrink-0 items-center justify-between border-b border-[#1E2230] bg-[#0F1117] px-5 select-none">
          <div className="flex h-full items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`relative flex h-full items-center text-[12.5px] font-medium transition-colors cursor-pointer ${
                activeTab === 'preview' ? 'text-[#ECEEF2]' : 'text-[#9499A6] hover:text-[#ECEEF2]'
              }`}
            >
              <span>Live Page Preview</span>
              {activeTab === 'preview' && (
                <span
                  aria-hidden="true"
                  className="absolute right-0 bottom-0 left-0 h-[2px] bg-[#3B82F6]"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('source')}
              className={`relative flex h-full items-center text-[12.5px] font-medium transition-colors cursor-pointer ${
                activeTab === 'source' ? 'text-[#ECEEF2]' : 'text-[#9499A6] hover:text-[#ECEEF2]'
              }`}
            >
              <span>Template TSX ({codeLines.length} lines)</span>
              {activeTab === 'source' && (
                <span
                  aria-hidden="true"
                  className="absolute right-0 bottom-0 left-0 h-[2px] bg-[#3B82F6]"
                />
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'preview' && (
              <div
                role="group"
                aria-label="Template frame width"
                className="hidden sm:flex items-center rounded border border-[#1E2230] bg-[#0A0B0E] p-0.5"
              >
                {(
                  [
                    { id: 'full', label: 'Full', Icon: Monitor },
                    { id: 'tablet', label: 'Tablet', Icon: Tablet },
                    { id: 'mobile', label: 'Mobile', Icon: Smartphone },
                  ] as const
                ).map(({ id, label, Icon }) => {
                  const active = frameWidth === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setFrameWidth(id)}
                      className={`flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#192338] text-[#ECEEF2]'
                          : 'text-[#636875] hover:text-[#ECEEF2]'
                      }`}
                    >
                      <Icon className="h-3 w-3" strokeWidth={1.5} />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center rounded border border-[#1E2230] bg-[#0A0B0E] p-0.5">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Previous template"
                className="rounded p-1 text-[#9499A6] hover:bg-[#161922] hover:text-[#ECEEF2] cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
              <span className="px-1.5 font-mono text-[10px] tabular-nums text-[#636875]">
                {activeIdx + 1}/{templates.length}
              </span>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Next template"
                className="rounded p-1 text-[#9499A6] hover:bg-[#161922] hover:text-[#ECEEF2] cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
            </div>

            {isZenMode && (
              <button
                type="button"
                onClick={onToggleZen}
                className="flex h-7 items-center gap-1 rounded border border-[#3B82F6]/50 bg-[#192338] px-2 text-[11px] font-medium text-[#ECEEF2] cursor-pointer"
              >
                <Minimize2 className="h-3 w-3 text-[#60A5FA]" strokeWidth={1.6} />
                <span>Exit Focus</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile/Tablet Template Horizontal Selector Strip */}
        {!isZenMode && (
          <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto border-b border-[#1E2230] bg-[#0C0E14] px-4 py-2">
            {templates.map((tpl) => {
              const active = tpl.id === activeTemplate.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onSelectTemplate(tpl.id)}
                  className={`shrink-0 rounded-md border px-2.5 py-1 text-[11.5px] font-medium cursor-pointer ${
                    active
                      ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                      : 'border-[#1E2230] bg-[#161922] text-[#9499A6]'
                  }`}
                >
                  {tpl.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Template Info + Interactive Clickable Component Stack Manifest */}
        <div className="shrink-0 border-b border-[#1E2230] bg-[#0C0E14] px-5 py-3 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[14.5px] font-semibold text-[#ECEEF2]">{activeTemplate.name}</h1>
                <span className="rounded border border-[#3B82F6]/30 bg-[#3B82F6]/12 px-1.5 py-[1px] font-mono text-[9.5px] text-[#60A5FA]">
                  {activeTemplate.badge}
                </span>
              </div>
              <p className="mt-0.5 text-[12px] text-[#9499A6]">{activeTemplate.description}</p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadSource}
                className="flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#9499A6] transition-colors hover:bg-[#1C202B] hover:text-[#ECEEF2] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>.tsx</span>
              </button>
              <button
                type="button"
                onClick={handleCopySource}
                className="flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#1C202B] cursor-pointer"
              >
                {copiedSource ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.75} />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.6} />
                    <span>Copy Template</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 pr-1 font-mono text-[10px] uppercase tracking-wider text-[#636875]">
              <Layers className="h-3 w-3 text-[#60A5FA]" strokeWidth={1.6} />
              <span>Composed Primitives:</span>
            </span>
            {activeTemplate.usedComponents.map((compName) => {
              const entry = componentByName.get(compName);
              return (
                <button
                  key={compName}
                  type="button"
                  disabled={!entry}
                  onClick={() => entry && onOpenComponent(entry.id)}
                  title={entry ? `Inspect ${compName} in Component Studio` : compName}
                  className="inline-flex items-center gap-1 rounded border border-[#1E2230] bg-[#141720] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6] transition-colors hover:border-[#3B82F6]/60 hover:text-[#ECEEF2] disabled:opacity-60 cursor-pointer"
                >
                  <Activity className="h-2.5 w-2.5 text-[#60A5FA]" strokeWidth={1.5} />
                  <span>{compName}</span>
                  <ArrowUpRight className="h-2.5 w-2.5 text-[#636875]" strokeWidth={1.5} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Viewport */}
        {activeTab === 'preview' ? (
          <div className="studio-dot-grid flex-1 overflow-y-auto p-4 sm:p-6">
            <div key={activeTemplate.id} className={frameClass}>
              {activeTemplate.renderTemplate()}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-auto bg-[#0A0B0E] p-5 font-mono text-[12px] leading-relaxed">
            <div className="rounded-lg border border-[#1E2230] bg-[#0D0F16] py-3">
              {codeLines.map((line, idx) => (
                <div key={`tpl-line-${idx}`} className="flex px-4 hover:bg-[#161922]/60">
                  <span className="w-10 shrink-0 select-none pr-4 text-right tabular-nums text-[#4E5463]">
                    {idx + 1}
                  </span>
                  <pre className="whitespace-pre text-[#D8DCE6]">{highlightTsxLine(line)}</pre>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
