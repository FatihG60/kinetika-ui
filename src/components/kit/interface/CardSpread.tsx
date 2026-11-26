import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ChevronLeft, ChevronRight, Cpu, Layers, Radar, ShieldCheck } from 'lucide-react';

export interface CardSpreadItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  metric: string;
  unit: string;
  icon: 'layers' | 'cpu' | 'radar' | 'activity' | 'shield';
  variant: number;
}

export interface CardSpreadProps {
  /** Deck items arranged in a 3D fanned spatial stack */
  cards?: CardSpreadItem[];
  /** Rotation angle step per card slot in degrees */
  spreadAngle?: number;
  /** Horizontal fan offset per card slot in pixels */
  spreadOffset?: number;
  /** Expand fan spread wider on hover or focus */
  hoverExpand?: boolean;
  /** Accent color for active card highlight, borders, and diagrams */
  accentColor?: string;
  /** Optional outer wrapper className */
  className?: string;
}

export const DEFAULT_SPREAD_CARDS: CardSpreadItem[] = [
  {
    id: 'spec-01',
    code: 'MOD // 01',
    title: 'Spatial Matrix',
    subtitle: 'Triangulated mesh topology',
    metric: '99.4',
    unit: 'SYNC',
    icon: 'layers',
    variant: 0,
  },
  {
    id: 'spec-02',
    code: 'MOD // 02',
    title: 'Compute Kernel',
    subtitle: 'Deterministic shader pipeline',
    metric: '0.42',
    unit: 'MS',
    icon: 'cpu',
    variant: 1,
  },
  {
    id: 'spec-03',
    code: 'MOD // 03',
    title: 'Telemetry Scan',
    subtitle: 'Coherent phase vectoring',
    metric: '128',
    unit: 'CH',
    icon: 'radar',
    variant: 2,
  },
  {
    id: 'spec-04',
    code: 'MOD // 04',
    title: 'Harmonic Bus',
    subtitle: 'Sub-millisecond spring loop',
    metric: '60.0',
    unit: 'HZ',
    icon: 'activity',
    variant: 3,
  },
  {
    id: 'spec-05',
    code: 'MOD // 05',
    title: 'Vault Seal',
    subtitle: 'Isolated sandbox boundary',
    metric: '256',
    unit: 'BIT',
    icon: 'shield',
    variant: 4,
  },
];

const CardMiniSchematic: React.FC<{ variant: number; accentColor: string; active: boolean }> = ({
  variant,
  accentColor,
  active,
}) => {
  const strokeMain = active ? accentColor : '#4D5875';
  const mode = ((variant % 5) + 5) % 5;

  return (
    <svg
      viewBox="0 0 180 86"
      className="h-full w-full"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="180" height="86" rx="6" fill="#0B0E16" />
      <path d="M0 43H180M90 0V86" stroke="#161C2B" strokeWidth="1" />
      {mode === 0 && (
        <g stroke={strokeMain} strokeWidth="1.3">
          <polygon points="90,14 140,42 90,70 40,42" fill="#121726" />
          <polygon points="90,24 122,42 90,60 58,42" stroke="#9499A6" strokeWidth="1" />
        </g>
      )}
      {mode === 1 && (
        <g stroke={strokeMain} strokeWidth="1.3">
          <rect x="46" y="20" width="88" height="46" rx="4" fill="#121726" />
          <line x1="60" y1="34" x2="120" y2="34" />
          <line x1="60" y1="44" x2="104" y2="44" stroke="#636875" />
          <circle cx="122" cy="52" r="5" fill={strokeMain} />
        </g>
      )}
      {mode === 2 && (
        <g stroke={strokeMain} strokeWidth="1.2">
          <circle cx="90" cy="43" r="28" />
          <circle cx="90" cy="43" r="18" stroke="#636875" strokeDasharray="3 3" />
          <line x1="90" y1="43" x2="112" y2="26" stroke={strokeMain} strokeWidth="1.6" />
          <circle cx="90" cy="43" r="3.5" fill={strokeMain} />
        </g>
      )}
      {mode === 3 && (
        <path
          d="M16 44 L44 44 L56 24 L72 64 L88 18 L104 60 L118 36 L132 44 L164 44"
          stroke={strokeMain}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {mode === 4 && (
        <g stroke={strokeMain} strokeWidth="1.3">
          <polygon points="90,14 126,30 126,56 90,72 54,56 54,30" fill="#121726" />
          <circle cx="90" cy="43" r="10" stroke="#ECEEF2" strokeWidth="1.1" />
        </g>
      )}
    </svg>
  );
};

function renderCardIcon(icon: CardSpreadItem['icon'], color: string) {
  const props = { className: 'h-3.5 w-3.5', style: { color }, strokeWidth: 1.5 };
  switch (icon) {
    case 'layers':
      return <Layers {...props} />;
    case 'cpu':
      return <Cpu {...props} />;
    case 'radar':
      return <Radar {...props} />;
    case 'activity':
      return <Activity {...props} />;
    case 'shield':
      return <ShieldCheck {...props} />;
    default:
      return <Layers {...props} />;
  }
}

export const CardSpread: React.FC<CardSpreadProps> = ({
  cards = DEFAULT_SPREAD_CARDS,
  spreadAngle = 10,
  spreadOffset = 38,
  hoverExpand = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeCards = useMemo(
    () => (cards.length > 0 ? cards : DEFAULT_SPREAD_CARDS),
    [cards],
  );
  const count = safeCards.length;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [pinnedOpen, setPinnedOpen] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [stageWidth, setStageWidth] = useState<number>(640);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const updateSize = () => {
      const rect = stage.getBoundingClientRect();
      if (rect.width > 0) setStageWidth(rect.width);
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  const expanded = hoverExpand ? isHovered || pinnedOpen : true;
  const spreadMult = hoverExpand ? (expanded ? 1.15 : 0.62) : 1;

  const cardWidth = Math.min(216, Math.max(156, Math.round(stageWidth * 0.44)));
  const cardHeight = Math.round(cardWidth * 1.24);
  const maxFitOffset = Math.max(18, (stageWidth - cardWidth - 28) / Math.max(2, count - 1));
  const effectiveOffset = Math.min(spreadOffset * spreadMult, maxFitOffset);
  const effectiveAngle = spreadAngle * spreadMult;

  const stepCard = (delta: number) => {
    setActiveIndex((prev) => ((prev + delta) % count + count) % count);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepCard(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepCard(1);
    }
  };

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={`flex w-full flex-col items-center gap-3 rounded-xl border border-[#1E2230] bg-[#0A0B0E] p-4 outline-none focus-visible:border-[#3B82F6] select-none ${className}`}
    >
      {/* Deck Stage */}
      <div
        ref={stageRef}
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
        style={{ perspective: '1100px', height: `${Math.max(276, cardHeight + 62)}px` }}
        className="relative flex w-full items-center justify-center overflow-hidden rounded-lg border border-[#1E2230] bg-[#090B10]"
      >
        <div
          className="relative h-full w-full"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {safeCards.map((card, idx) => {
            let rel = idx - activeIndex;
            const half = count / 2;
            if (rel > half) rel -= count;
            if (rel < -half) rel += count;

            const isFront = rel === 0;
            const absRel = Math.abs(rel);
            const tx = rel * effectiveOffset;
            const ty = absRel * 9 + (isFront && expanded ? -8 : 0);
            const tz = isFront ? 36 : -absRel * 26;
            const rz = rel * effectiveAngle;
            const ry = -rel * 5;
            const scale = isFront ? 1 : Math.max(0.84, 1 - absRel * 0.045);
            const zIndex = 30 - Math.round(absRel * 4);

            return (
              <button
                key={card.id}
                type="button"
                aria-label={`Select ${card.title}`}
                aria-pressed={isFront}
                onClick={() => {
                  if (isFront) {
                    stepCard(1);
                  } else {
                    setActiveIndex(idx);
                  }
                }}
                style={{
                  width: `${cardWidth}px`,
                  height: `${cardHeight}px`,
                  zIndex,
                  borderColor: isFront ? `${accentColor}AA` : '#252B3D',
                  transform: `translate3d(calc(-50% + ${tx.toFixed(1)}px), calc(-50% + ${ty.toFixed(
                    1,
                  )}px), ${tz.toFixed(1)}px) rotateZ(${rz.toFixed(2)}deg) rotateY(${ry.toFixed(
                    2,
                  )}deg) scale(${scale.toFixed(3)})`,
                  transition: reducedMotion
                    ? 'none'
                    : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), border-color 220ms ease, box-shadow 220ms ease',
                  boxShadow: isFront
                    ? `0 22px 44px -14px rgba(0, 0, 0, 0.78), 0 0 0 1px ${accentColor}33`
                    : '0 14px 28px -12px rgba(0, 0, 0, 0.72)',
                }}
                className="absolute top-1/2 left-1/2 flex flex-col justify-between overflow-hidden rounded-xl border bg-[#10131C] p-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer"
              >
                {/* Card Header */}
                <div className="flex items-center justify-between">
                  <span
                    className="font-mono text-[10px]"
                    style={{ color: isFront ? accentColor : '#7B8294' }}
                  >
                    {card.code}
                  </span>
                  <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#1E2230] bg-[#0B0D13]">
                    {renderCardIcon(card.icon, isFront ? accentColor : '#9499A6')}
                  </span>
                </div>

                {/* Procedural Diagram */}
                <div className="my-2 h-[86px] w-full overflow-hidden rounded-md border border-[#1E2230]">
                  <CardMiniSchematic
                    variant={card.variant}
                    accentColor={accentColor}
                    active={isFront}
                  />
                </div>

                {/* Card Footer Metric */}
                <div>
                  <div className="truncate text-[13px] font-semibold text-[#ECEEF2]">
                    {card.title}
                  </div>
                  <div className="truncate text-[11px] text-[#9499A6]">{card.subtitle}</div>
                  <div className="mt-2 flex items-baseline justify-between border-t border-[#1E2230] pt-2 font-mono">
                    <span className="text-[14px] font-semibold tabular-nums text-[#ECEEF2]">
                      {card.metric}
                    </span>
                    <span className="text-[10px] text-[#636875]">{card.unit}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Deck Controls */}
      <div className="flex w-full items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-1.5">
          {hoverExpand && (
            <button
              type="button"
              onClick={() => setPinnedOpen((p) => !p)}
              className={`rounded border px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
                pinnedOpen
                  ? 'border-[#3B82F6] bg-[#161E31] text-[#ECEEF2]'
                  : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
              }`}
            >
              {pinnedOpen ? 'PINNED FAN' : 'HOVER / PIN'}
            </button>
          )}
          <span className="font-mono text-[11px] tabular-nums text-[#636875]">
            {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Previous card"
            onClick={() => stepCard(-1)}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            aria-label="Next card"
            onClick={() => stepCard(1)}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
};
