import React, { useEffect, useMemo, useRef, useState } from 'react';
import { HelpCircle, Plus, Search, X } from 'lucide-react';

export interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export interface FaqAccordionProps {
  /** Editorial FAQ entries displayed inside the accordion */
  items?: FaqItem[];
  /** Permits expanding multiple FAQ panels simultaneously */
  allowMultiple?: boolean;
  /** Displays the live keyword filter input above the accordion stack */
  showSearch?: boolean;
  /** Accent color applied to active borders, indicator rings, and search focus */
  accentColor?: string;
  /** Optional outer container className */
  className?: string;
}

export const DEFAULT_FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-zero-deps',
    category: 'ARCHITECTURE',
    question: 'Do Kinetika UI blocks require Framer Motion or external animation runtimes?',
    answer:
      'No. Every component ships as standalone TypeScript + React 19 TSX powered by deterministic requestAnimationFrame physics, WebGL, or SVG pipelines with zero third-party motion dependencies.',
  },
  {
    id: 'faq-strict-mode',
    category: 'REACT 19',
    question: 'Are timers and physics integrators safe under React 19 StrictMode?',
    answer:
      'Yes. All animation loops initialize refs explicitly, clamp frame deltas to 50ms maximum, pause automatically when document.hidden is true, and dispose every listener and RAF handle on unmount.',
  },
  {
    id: 'faq-reduced-motion',
    category: 'ACCESSIBILITY',
    question: 'How is prefers-reduced-motion handled across interactive blocks?',
    answer:
      'Components subscribe to the prefers-reduced-motion media query. When enabled, spring transitions and continuous tickers snap cleanly to their resting states while preserving full functional state.',
  },
  {
    id: 'faq-tokens',
    category: 'THEMING',
    question: 'Can I override the Operate-mode dark palette with custom brand accents?',
    answer:
      'Every block accepts an accentColor prop and optional className override. Surface layers follow neutral #0A0B0E through #161922 tokens so any saturated hex accent maintains crisp contrast.',
  },
  {
    id: 'faq-keyboard',
    category: 'ACCESSIBILITY',
    question: 'What keyboard navigation shortcuts work inside the accordion list?',
    answer:
      'Use ArrowUp and ArrowDown to step between triggers, Home and End to jump to the first or last entry, and Enter or Space to toggle expansion with full aria-expanded synchronization.',
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return `rgba(59, 130, 246, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface AccordionBodyProps {
  id: string;
  labelledBy: string;
  isOpen: boolean;
  answer: string;
}

const AccordionBody: React.FC<AccordionBodyProps> = ({ id, labelledBy, isOpen, answer }) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<{ h: number; v: number }>({ h: 0, v: 0 });
  const mountedRef = useRef<boolean>(false);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return undefined;

    const getTarget = () => (isOpen ? inner.scrollHeight : 0);

    if (!mountedRef.current) {
      mountedRef.current = true;
      const initH = getTarget();
      animRef.current = { h: initH, v: 0 };
      outer.style.height = isOpen ? 'auto' : '0px';
      outer.style.opacity = isOpen ? '1' : '0';
      return undefined;
    }

    if (prefersReducedMotion()) {
      const targetH = getTarget();
      animRef.current = { h: targetH, v: 0 };
      outer.style.height = isOpen ? 'auto' : '0px';
      outer.style.opacity = isOpen ? '1' : '0';
      return undefined;
    }

    if (outer.style.height === 'auto') {
      animRef.current.h = outer.getBoundingClientRect().height;
    }

    let rafId = 0;
    let lastTime = 0;
    const stiffness = 280;
    const damping = 28;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
        return;
      }
      if (lastTime === 0) {
        lastTime = now;
        rafId = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const targetH = getTarget();
      const s = animRef.current;
      const accel = (targetH - s.h) * stiffness;
      s.v = (s.v + accel * dt) * Math.exp(-damping * dt * 0.45);
      s.h = Math.max(0, s.h + s.v * dt);

      outer.style.height = `${s.h.toFixed(2)}px`;
      const progress = targetH > 0 ? Math.min(1, s.h / targetH) : s.h > 4 ? 0.5 : 0;
      outer.style.opacity = (isOpen ? Math.max(0.15, progress) : progress).toFixed(3);

      if (Math.abs(targetH - s.h) < 0.5 && Math.abs(s.v) < 1) {
        s.h = targetH;
        s.v = 0;
        outer.style.height = isOpen ? 'auto' : '0px';
        outer.style.opacity = isOpen ? '1' : '0';
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, answer]);

  return (
    <div
      id={id}
      role="region"
      aria-labelledby={labelledBy}
      ref={outerRef}
      className="overflow-hidden"
    >
      <div ref={innerRef} className="px-4 pb-4 pt-0.5 text-[12.5px] leading-relaxed text-[#9499A6]">
        {answer}
      </div>
    </div>
  );
};

export const FaqAccordion: React.FC<FaqAccordionProps> = ({
  items = DEFAULT_FAQ_ITEMS,
  allowMultiple = false,
  showSearch = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeItems = useMemo(
    () => (items.length > 0 ? items : DEFAULT_FAQ_ITEMS),
    [items],
  );

  const [query, setQuery] = useState<string>('');
  const [openIds, setOpenIds] = useState<string[]>(() =>
    safeItems[0] ? [safeItems[0].id] : [],
  );
  const triggerRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Collapse extra items when allowMultiple switches off
  useEffect(() => {
    if (!allowMultiple) {
      setOpenIds((prev) => (prev.length > 1 ? [prev[prev.length - 1]] : prev));
    }
  }, [allowMultiple]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!showSearch || q === '') return safeItems;
    return safeItems.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q),
    );
  }, [safeItems, query, showSearch]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) => {
      const isOpen = prev.includes(id);
      if (allowMultiple) {
        return isOpen ? prev.filter((item) => item !== id) : [...prev, id];
      }
      return isOpen ? [] : [id];
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const total = filteredItems.length;
    if (total === 0) return;

    let nextIdx: number | null = null;
    if (e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % total;
    } else if (e.key === 'ArrowUp') {
      nextIdx = (idx - 1 + total) % total;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = total - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      triggerRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <section
      className={`@container w-full rounded-xl border border-[#1E2230] bg-[#0A0B0E] p-5 @[640px]:p-6 ${className}`}
    >
      {/* Editorial Header & Search */}
      <div className="flex flex-col gap-3.5 border-b border-[#1E2230] pb-4 @[640px]:flex-row @[640px]:items-end @[640px]:justify-between">
        <div>
          <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-[#636875]">
            <HelpCircle className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
            <span>Technical FAQ</span>
          </div>
          <h2 className="mt-1 text-[19px] font-semibold tracking-tight text-[#ECEEF2]">
            Architecture &amp; Integration Answers
          </h2>
        </div>

        {showSearch && (
          <div className="relative w-full @[640px]:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#636875]"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter questions..."
              aria-label="Filter FAQ items"
              className="h-9 w-full rounded-lg border border-[#2A2F40] bg-[#161922] pr-14 pl-8 text-[12.5px] text-[#ECEEF2] placeholder-[#636875] outline-none transition-colors focus:border-[#3B82F6]"
            />
            <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center gap-1.5">
              <span className="font-mono text-[10px] tabular-nums text-[#636875]">
                {filteredItems.length}/{safeItems.length}
              </span>
              {query.length > 0 && (
                <button
                  type="button"
                  aria-label="Clear filter"
                  onClick={() => setQuery('')}
                  className="rounded p-0.5 text-[#9499A6] hover:bg-[#1E2230] hover:text-[#ECEEF2] cursor-pointer"
                >
                  <X className="h-3 w-3" strokeWidth={1.75} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Accordion List */}
      <div className="mt-4 space-y-2.5">
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#2A2F40] bg-[#0F1117] px-4 py-8 text-center">
            <p className="text-[13px] font-medium text-[#ECEEF2]">
              No entries match "{query.trim()}"
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mt-3 rounded-md border border-[#2A2F40] bg-[#161922] px-3 py-1.5 text-[11.5px] font-medium text-[#ECEEF2] hover:border-[#3B82F6] cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          filteredItems.map((item, idx) => {
            const isOpen = openIds.includes(item.id);
            const triggerId = `faq-trigger-${item.id}`;
            const panelId = `faq-panel-${item.id}`;

            return (
              <div
                key={item.id}
                className="rounded-xl border transition-colors"
                style={{
                  backgroundColor: isOpen ? '#0F1117' : '#0C0E14',
                  borderColor: isOpen ? hexToRgba(accentColor, 0.5) : '#1E2230',
                }}
              >
                <button
                  ref={(el) => {
                    triggerRefs.current[idx] = el;
                  }}
                  id={triggerId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleItem(item.id)}
                  onKeyDown={(e) => handleKeyDown(e, idx)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left outline-none focus-visible:ring-1 focus-visible:ring-[#3B82F6] rounded-xl cursor-pointer"
                >
                  <div className="min-w-0">
                    <span
                      className="font-mono text-[9.5px] tracking-wider uppercase"
                      style={{ color: isOpen ? accentColor : '#636875' }}
                    >
                      {item.category}
                    </span>
                    <div className="mt-0.5 text-[13.5px] font-medium text-[#ECEEF2]">
                      {item.question}
                    </div>
                  </div>

                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-colors"
                    style={{
                      borderColor: isOpen ? hexToRgba(accentColor, 0.6) : '#2A2F40',
                      backgroundColor: isOpen ? hexToRgba(accentColor, 0.14) : '#161922',
                      color: isOpen ? accentColor : '#9499A6',
                    }}
                  >
                    <Plus
                      className="h-3.5 w-3.5 transition-transform duration-200"
                      style={{
                        transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)',
                      }}
                      strokeWidth={1.75}
                    />
                  </span>
                </button>

                <AccordionBody
                  id={panelId}
                  labelledBy={triggerId}
                  isOpen={isOpen}
                  answer={item.answer}
                />
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
