import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Columns3,
  Columns4,
  Copy,
  Cpu,
  Layers,
  LayoutGrid,
  Search,
  Shuffle,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import type { CategoryId, CategoryMeta, ComponentEntry, EngineKind } from '../../types/studio';
import { CATEGORY_GROUPS, CATEGORY_ICONS, ENGINE_META } from './categoryMeta';

export type GallerySortMode = 'featured' | 'az' | 'za' | 'new';
export type EngineFilter = 'all' | EngineKind;
export type QuickFilterMode = 'all' | 'favorites' | 'new';
export type GridDensity = 'comfortable' | 'compact';

export interface GalleryOverviewProps {
  categories: CategoryMeta[];
  components: ComponentEntry[];
  selectedId: string;
  onSelectComponent: (id: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  selectedCategory: 'all' | CategoryId;
  onSelectCategory: (cat: 'all' | CategoryId) => void;
  favoriteIds: Set<string>;
  onToggleFavorite: (id: string) => void;
  onSelectRandom: () => void;
}

const SPOTLIGHT_NAMES = [
  'PrismDispersionLab',
  'RaymarchSdfSculptor',
  'SplitFlapBoard',
  'SandPhysicsSandbox',
  'NodeGraphEditor',
  'OrbitalGlobeTracker',
];

const ENGINE_FILTERS: { id: EngineFilter; label: string; dotColor?: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'webgl', label: ENGINE_META.webgl.label, dotColor: ENGINE_META.webgl.dotColor },
  { id: 'canvas', label: ENGINE_META.canvas.label, dotColor: ENGINE_META.canvas.dotColor },
  { id: 'physics', label: ENGINE_META.physics.label, dotColor: ENGINE_META.physics.dotColor },
  { id: 'css-3d', label: ENGINE_META['css-3d'].label, dotColor: ENGINE_META['css-3d'].dotColor },
  { id: 'svg', label: ENGINE_META.svg.label, dotColor: ENGINE_META.svg.dotColor },
];

const SORT_OPTIONS: { id: GallerySortMode; label: string }[] = [
  { id: 'featured', label: 'Featured' },
  { id: 'new', label: 'Newest' },
  { id: 'az', label: 'A-Z' },
  { id: 'za', label: 'Z-A' },
];

function getDefaultStr(defaults: Record<string, unknown>, key: string, fallback: string): string {
  const value = defaults[key];
  return typeof value === 'string' && value.trim().length > 0 ? value : fallback;
}

const WebGLRestThumbnail: React.FC<{ entry: ComponentEntry }> = ({ entry }) => {
  const d = entry.defaults;
  const bg = getDefaultStr(d, 'backgroundColor', '#0A0B0E');
  const c1 = getDefaultStr(
    d,
    'colorA',
    getDefaultStr(
      d,
      'baseColor',
      getDefaultStr(
        d,
        'beamColor',
        getDefaultStr(
          d,
          'massColor',
          getDefaultStr(
            d,
            'discColor',
            getDefaultStr(
              d,
              'waterColor',
              getDefaultStr(
                d,
                'tunnelColor',
                getDefaultStr(
                  d,
                  'gridColor',
                  getDefaultStr(
                    d,
                    'ringColor',
                    getDefaultStr(d, 'fogColor', getDefaultStr(d, 'coreColor', '#3B82F6')),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
  const c2 = getDefaultStr(d, 'colorB', getDefaultStr(d, 'accentColor', '#60A5FA'));
  const c3 = getDefaultStr(d, 'colorC', getDefaultStr(d, 'coreColor', '#1E293B'));
  const idLower = entry.id.toLowerCase();

  const isBlackHole = idLower.includes('black-hole') || idLower.includes('blackhole');
  const isPortal = idLower.includes('portal');
  const isTunnel = idLower.includes('tunnel');
  const isChromaGrid = idLower.includes('chroma-grid') || idLower.includes('chromagrid');
  const isAurora = idLower.includes('aurora');
  const isCaustic = idLower.includes('caustic');
  const isFogSphere = idLower.includes('fog-sphere') || idLower.includes('fogsphere');
  const isTiles = idLower.includes('tile');
  const isStipple = idLower.includes('stipple');
  const isOrb = !isBlackHole && !isPortal && (idLower.includes('orb') || isFogSphere || entry.category === 'tactile');
  const isBeams = idLower.includes('beam');
  const isWaves = idLower.includes('wave') || idLower.includes('silk') || idLower.includes('ribbon');

  return (
    <div
      className="relative h-full w-full overflow-hidden select-none"
      style={{ backgroundColor: bg }}
    >
      {isBlackHole ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="kinetika-thumb-anim absolute h-32 w-44 rounded-full opacity-55 blur-xl"
            style={{
              background: `radial-gradient(ellipse at center, ${c2} 0%, ${c1} 45%, transparent 74%)`,
              transform: 'rotate(-14deg)',
              animation: 'kinetika-orb-pulse 5.5s ease-in-out infinite',
            }}
          />
          <div
            className="absolute h-10 w-44 rounded-full border opacity-65"
            style={{
              borderColor: c2,
              transform: 'rotate(-14deg)',
              boxShadow: `0 0 18px ${c2}66`,
            }}
          />
          <div
            className="relative h-16 w-16 rounded-full bg-[#040508]"
            style={{
              boxShadow: `0 0 0 1.5px ${c2}99, 0 0 24px ${c1}88`,
            }}
          />
        </div>
      ) : isPortal ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="kinetika-thumb-anim absolute h-32 w-32 rounded-full opacity-55 blur-lg"
            style={{
              background: `conic-gradient(from 40deg, ${c1}, ${c2}, transparent, ${c1})`,
              animation: 'kinetika-orb-pulse 4.5s ease-in-out infinite',
            }}
          />
          <div
            className="relative flex h-24 w-24 items-center justify-center rounded-full border-2"
            style={{
              borderColor: `${c2}AA`,
              boxShadow: `0 0 24px ${c2}55, inset 0 0 18px ${c1}88`,
            }}
          >
            <div className="h-12 w-12 rounded-full bg-[#05060B] ring-1 ring-white/15" />
          </div>
        </div>
      ) : isTunnel ? (
        <div className="absolute inset-0 flex items-center justify-center">
          {[156, 120, 88, 58, 32].map((sz, idx) => (
            <div
              key={sz}
              className="absolute rounded-full border"
              style={{
                width: `${sz}px`,
                height: `${sz}px`,
                borderColor: idx % 2 === 0 ? `${c2}66` : `${c1}88`,
                boxShadow: idx === 4 ? `0 0 20px ${c2}66` : undefined,
              }}
            />
          ))}
          <div
            className="h-3 w-3 rounded-full"
            style={{ backgroundColor: c2, boxShadow: `0 0 16px ${c2}` }}
          />
        </div>
      ) : isChromaGrid ? (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(to right, ${c1}55 1px, transparent 1px), linear-gradient(to bottom, ${c1}55 1px, transparent 1px)`,
            backgroundSize: '24px 24px',
          }}
        >
          <div
            className="kinetika-thumb-anim absolute top-1/2 left-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-55 blur-xl"
            style={{
              background: `radial-gradient(circle, ${c2} 0%, ${c1} 50%, transparent 74%)`,
              animation: 'kinetika-orb-pulse 5s ease-in-out infinite',
            }}
          />
        </div>
      ) : isAurora ? (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="kinetika-thumb-anim absolute -top-6 left-1/4 h-36 w-52 rounded-full opacity-55 blur-2xl"
            style={{
              background: `linear-gradient(180deg, ${c2} 0%, ${c1}88 55%, transparent 100%)`,
              transform: 'skewX(-18deg)',
              animation: 'kinetika-shader-drift 7s ease-in-out infinite',
            }}
          />
          <div
            className="kinetika-thumb-anim absolute top-2 right-1/4 h-32 w-40 rounded-full opacity-45 blur-xl"
            style={{
              background: `linear-gradient(180deg, ${c1} 0%, ${c2}66 60%, transparent 100%)`,
              transform: 'skewX(14deg)',
              animation: 'kinetika-shader-drift 8.5s ease-in-out infinite reverse',
            }}
          />
        </div>
      ) : isCaustic ? (
        <svg
          viewBox="0 0 400 176"
          preserveAspectRatio="none"
          className="h-full w-full opacity-75"
          aria-hidden="true"
        >
          <rect width="400" height="176" fill={c1} fillOpacity="0.35" />
          <path
            d="M20,40 Q95,12 165,64 T310,48 T390,88 M10,128 Q90,82 180,122 T340,104 T400,140"
            fill="none"
            stroke={c2}
            strokeOpacity="0.6"
            strokeWidth="2"
          />
          <path
            d="M40,16 Q120,96 220,36 T380,118"
            fill="none"
            stroke={c2}
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />
        </svg>
      ) : isTiles ? (
        <div className="absolute inset-0 grid grid-cols-6 grid-rows-3 gap-1.5 p-3 opacity-85">
          {Array.from({ length: 18 }, (_, i) => {
            const lit = i === 7 || i === 8 || i === 13;
            return (
              <div
                key={i}
                className="rounded border transition-colors"
                style={{
                  borderColor: lit ? `${c2}99` : '#262D40',
                  background: lit
                    ? `linear-gradient(135deg, ${c2}33 0%, ${c1}22 100%)`
                    : 'linear-gradient(135deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.01) 100%)',
                }}
              />
            );
          })}
        </div>
      ) : isStipple ? (
        <div
          className="absolute inset-0 opacity-85"
          style={{
            backgroundImage: `radial-gradient(${c2} 1.4px, transparent 1.4px), radial-gradient(${c1} 1.1px, transparent 1.1px)`,
            backgroundSize: '10px 10px, 10px 10px',
            backgroundPosition: '0 0, 5px 5px',
            maskImage: 'radial-gradient(ellipse at 55% 50%, #000 35%, transparent 92%)',
            WebkitMaskImage: 'radial-gradient(ellipse at 55% 50%, #000 35%, transparent 92%)',
          }}
        />
      ) : isOrb ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="kinetika-thumb-anim h-32 w-32 rounded-full opacity-35 blur-2xl"
            style={{
              background: `radial-gradient(circle, ${c2} 0%, ${c1} 55%, transparent 75%)`,
              animation: 'kinetika-orb-pulse 5.5s ease-in-out infinite',
            }}
          />
          <div
            className="kinetika-thumb-anim relative h-24 w-24 rounded-full border border-white/15"
            style={{
              background: `radial-gradient(circle at 32% 28%, rgba(236,238,242,0.55) 0%, ${c2} 28%, ${c1} 65%, #07090E 100%)`,
              boxShadow: `inset -8px -10px 22px rgba(0,0,0,0.75), 0 0 28px ${c2}33`,
              animation: 'kinetika-orb-pulse 5.5s ease-in-out infinite',
            }}
          >
            <div
              className="absolute inset-2 rounded-full border border-white/10"
              style={{ transform: 'rotate(-24deg) scaleY(0.55)' }}
            />
          </div>
        </div>
      ) : isBeams ? (
        <>
          <div
            className="kinetika-thumb-anim absolute -top-12 left-1/4 h-64 w-20 origin-top opacity-45 blur-md"
            style={{
              background: `linear-gradient(180deg, ${c1} 0%, ${c2}44 45%, transparent 100%)`,
              transform: 'rotate(22deg)',
              animation: 'kinetika-beam-sweep 6.5s ease-in-out infinite',
            }}
          />
          <div
            className="kinetika-thumb-anim absolute -top-12 left-1/2 h-64 w-14 origin-top opacity-35 blur-md"
            style={{
              background: `linear-gradient(180deg, ${c2} 0%, ${c1}33 50%, transparent 100%)`,
              transform: 'rotate(14deg)',
              animation: 'kinetika-beam-sweep 8s ease-in-out infinite reverse',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: 'radial-gradient(circle at 55% 0%, rgba(236,238,242,0.08), transparent 65%)',
            }}
          />
        </>
      ) : isWaves ? (
        <svg
          viewBox="0 0 400 176"
          preserveAspectRatio="none"
          className="h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`kw-${entry.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={c1} stopOpacity="0.1" />
              <stop offset="50%" stopColor={c2} stopOpacity="0.75" />
              <stop offset="100%" stopColor={c1} stopOpacity="0.1" />
            </linearGradient>
          </defs>
          <path
            d="M0,104 C90,52 165,146 250,92 C315,50 360,96 400,76"
            fill="none"
            stroke={`url(#kw-${entry.id})`}
            strokeWidth="2.5"
            className="kinetika-thumb-anim"
            style={{ animation: 'kinetika-wave-flow 6s ease-in-out infinite' }}
          />
          <path
            d="M0,118 C110,148 180,62 270,104 C330,132 370,84 400,98"
            fill="none"
            stroke={c1}
            strokeOpacity="0.45"
            strokeWidth="1.75"
            className="kinetika-thumb-anim"
            style={{ animation: 'kinetika-wave-flow 7.5s ease-in-out infinite reverse' }}
          />
          <path
            d="M0,84 C85,112 195,46 290,82 C345,104 380,64 400,68"
            fill="none"
            stroke={c2}
            strokeOpacity="0.35"
            strokeWidth="1.25"
          />
        </svg>
      ) : (
        <>
          <div
            className="kinetika-thumb-anim absolute -top-10 -left-8 h-44 w-56 rounded-full opacity-55 blur-2xl"
            style={{
              background: `radial-gradient(circle, ${c1} 0%, transparent 72%)`,
              animation: 'kinetika-shader-drift 7s ease-in-out infinite',
            }}
          />
          <div
            className="kinetika-thumb-anim absolute -right-8 -bottom-10 h-44 w-56 rounded-full opacity-50 blur-2xl"
            style={{
              background: `radial-gradient(circle, ${c2} 0%, transparent 72%)`,
              animation: 'kinetika-shader-drift 8.5s ease-in-out infinite reverse',
            }}
          />
          <div
            className="absolute inset-0 opacity-40"
            style={{
              background: `radial-gradient(ellipse at 52% 48%, ${c3} 0%, transparent 68%)`,
            }}
          />
        </>
      )}

      {/* Subtle technical dot texture */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: 'radial-gradient(rgba(236, 238, 242, 0.25) 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      />

      {/* Hover trigger micro-pill */}
      <div className="pointer-events-none absolute top-2.5 right-2.5 flex items-center gap-1.5 rounded border border-[#2A2F40] bg-[#0F1117]/90 px-2 py-0.5 font-mono text-[9.5px] tracking-wider text-[#9499A6]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#3B82F6]" />
        <span>GL · HOVER TO RUN</span>
      </div>
    </div>
  );
};

interface GalleryCardProps {
  entry: ComponentEntry;
  categoryLabel: string;
  isSelected: boolean;
  isFavorite: boolean;
  onSelect: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}

const GalleryCard: React.FC<GalleryCardProps> = ({
  entry,
  categoryLabel,
  isSelected,
  isFavorite,
  onSelect,
  onToggleFavorite,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [previewScale, setPreviewScale] = useState<number>(0.4);
  const [copiedCard, setCopiedCard] = useState<boolean>(false);

  const isWebGL = entry.engine === 'webgl';
  const isBackground = entry.category === 'backgrounds';

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first) {
          setIsVisible(first.isIntersecting);
        }
      },
      { rootMargin: '80px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === 'undefined') return;

    const updateScale = (width: number, height: number) => {
      if (width <= 0 || height <= 0) return;
      const targetW = isBackground ? 780 : 740;
      const targetH = 420;
      const next = isBackground
        ? Math.max(width / targetW, height / targetH)
        : Math.min((width - 12) / targetW, (height - 8) / targetH, 0.52);
      setPreviewScale((prev) => (Math.abs(prev - next) > 0.01 ? next : prev));
    };

    const rect = stage.getBoundingClientRect();
    updateScale(rect.width, rect.height);

    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box) updateScale(box.width, box.height);
    });

    ro.observe(stage);
    return () => ro.disconnect();
  }, [isBackground]);

  const handleQuickCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(entry.sourceCode);
      setCopiedCard(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedCard(false), 1500);
    } catch {
      // Clipboard API unavailable
    }
  };

  const shouldMountLive = isVisible && (!isWebGL || isHovered);
  const engineInfo = entry.engine ? ENGINE_META[entry.engine] : undefined;

  return (
    <div
      ref={cardRef}
      role="button"
      tabIndex={0}
      aria-label={`Open ${entry.name} in Studio`}
      onClick={() => onSelect(entry.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(entry.id);
        }
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`group flex flex-col overflow-hidden rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#3B82F6] ${
        isSelected
          ? 'border-[#3B82F6]/70 bg-[#121622]'
          : 'border-[#1E2230] bg-[#0F1117] hover:border-[#2A2F40] hover:bg-[#12151E]'
      }`}
    >
      {/* Clipped Interactive Thumbnail Stage */}
      <div
        ref={stageRef}
        className="relative h-44 w-full overflow-hidden border-b border-[#1E2230] bg-[#0A0B0E]"
      >
        {shouldMountLive ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
            <div
              className={
                isBackground
                  ? 'h-[420px] w-[780px] shrink-0 [&>div]:!h-full [&>div]:!rounded-none [&>div]:!border-0'
                  : 'flex min-h-[340px] w-[740px] shrink-0 items-center justify-center p-4'
              }
              style={{
                transform: `scale(${previewScale})`,
                transformOrigin: 'center center',
              }}
            >
              {entry.renderPreview(entry.defaults, 0)}
            </div>
          </div>
        ) : isWebGL ? (
          <WebGLRestThumbnail entry={entry} />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#0A0B0E]">
            <div className="h-2 w-2 rounded-full bg-[#1E2230]" />
          </div>
        )}

        {/* Quick Card Action Pill Overlay */}
        <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <button
            type="button"
            aria-label={isFavorite ? `Remove ${entry.name} from favorites` : `Favorite ${entry.name}`}
            aria-pressed={isFavorite}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(entry.id);
            }}
            className="flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#0F1117]/90 text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
            title={isFavorite ? 'Remove favorite' : 'Favorite'}
          >
            <Star
              className={`h-3 w-3 ${isFavorite ? 'fill-[#F59E0B] text-[#F59E0B]' : ''}`}
              strokeWidth={1.6}
            />
          </button>

          <button
            type="button"
            aria-label={`Copy ${entry.name} source code`}
            onClick={handleQuickCopy}
            className="flex h-6 items-center gap-1 rounded border border-[#2A2F40] bg-[#0F1117]/90 px-1.5 font-mono text-[9.5px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
            title="Copy TSX source"
          >
            {copiedCard ? (
              <>
                <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.75} />
                <span className="text-[#ECEEF2]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" strokeWidth={1.5} />
                <span>TSX</span>
              </>
            )}
          </button>
        </div>

        {/* Always-visible compact star badge if already favorited */}
        {isFavorite && (
          <div className="pointer-events-none absolute top-2.5 left-2.5 flex h-6 w-6 items-center justify-center rounded border border-[#F59E0B]/40 bg-[#0F1117]/90 opacity-100 transition-opacity group-hover:opacity-0">
            <Star className="h-3 w-3 fill-[#F59E0B] text-[#F59E0B]" strokeWidth={1.6} />
          </div>
        )}

        {/* Subtle bottom inner edge */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-[#0A0B0E]/60 to-transparent" />
      </div>

      {/* Card Footer */}
      <div className="flex flex-1 flex-col justify-between px-4 py-3.5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="truncate text-[13.5px] font-semibold text-[#ECEEF2] transition-colors group-hover:text-white">
                  {entry.name}
                </h3>
                {entry.isNew && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded border border-[#3B82F6]/30 bg-[#3B82F6]/12 px-1.5 py-0.5 text-[10px] font-medium text-[#60A5FA]">
                    <Sparkles className="h-2.5 w-2.5" strokeWidth={1.6} />
                    <span>New</span>
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-[11px] text-[#636875]">
                {categoryLabel}
                {entry.family ? ` · ${entry.family}` : ''}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
              {engineInfo && (
                <span className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[9.5px] tracking-wider text-[#9499A6]">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: engineInfo.dotColor }}
                  />
                  <span>{engineInfo.shortLabel}</span>
                </span>
              )}
              <ArrowUpRight
                className="h-3.5 w-3.5 text-[#636875] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#ECEEF2]"
                strokeWidth={1.5}
              />
            </div>
          </div>

          <p className="mt-2 truncate text-[12px] text-[#9499A6]">{entry.summary}</p>
        </div>
      </div>
    </div>
  );
};

export const GalleryOverview: React.FC<GalleryOverviewProps> = ({
  categories,
  components,
  selectedId,
  onSelectComponent,
  searchQuery,
  onSearchChange,
  searchInputRef,
  selectedCategory,
  onSelectCategory,
  favoriteIds,
  onToggleFavorite,
  onSelectRandom,
}) => {
  const [selectedFamily, setSelectedFamily] = useState<'all' | string>('all');
  const [selectedEngine, setSelectedEngine] = useState<EngineFilter>('all');
  const [quickFilter, setQuickFilter] = useState<QuickFilterMode>('all');
  const [sortMode, setSortMode] = useState<GallerySortMode>('featured');
  const [gridDensity, setGridDensity] = useState<GridDensity>('comfortable');

  useEffect(() => {
    setSelectedFamily('all');
  }, [selectedCategory]);

  const handleSelectCategory = (cat: 'all' | CategoryId) => {
    setQuickFilter('all');
    onSelectCategory(cat);
    setSelectedFamily('all');
  };

  const handleSelectQuickFilter = (mode: QuickFilterMode) => {
    setQuickFilter(mode);
    onSelectCategory('all');
    setSelectedFamily('all');
  };

  const categoryMetaMap = useMemo(() => {
    const map: Record<string, CategoryMeta> = {};
    for (const cat of categories) {
      map[cat.id] = cat;
    }
    return map;
  }, [categories]);

  const newCount = useMemo(
    () => components.reduce((acc, c) => acc + (c.isNew ? 1 : 0), 0),
    [components],
  );

  const spotlightEntries = useMemo(() => {
    return SPOTLIGHT_NAMES.map((name) => components.find((c) => c.name === name)).filter(
      (c): c is ComponentEntry => Boolean(c),
    );
  }, [components]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Base matches from search + engine + quickFilter
  const baseFiltered = useMemo(() => {
    return components.filter((c) => {
      if (quickFilter === 'favorites' && !favoriteIds.has(c.id)) return false;
      if (quickFilter === 'new' && !c.isNew) return false;
      if (selectedEngine !== 'all' && c.engine !== selectedEngine) return false;
      if (!normalizedQuery) return true;
      return (
        c.name.toLowerCase().includes(normalizedQuery) ||
        c.summary.toLowerCase().includes(normalizedQuery) ||
        c.category.toLowerCase().includes(normalizedQuery) ||
        (c.family?.toLowerCase().includes(normalizedQuery) ?? false) ||
        (c.engine?.toLowerCase().includes(normalizedQuery) ?? false) ||
        c.tags.some((t) => t.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [components, favoriteIds, normalizedQuery, quickFilter, selectedEngine]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: baseFiltered.length };
    for (const cat of categories) {
      counts[cat.id] = 0;
    }
    for (const item of baseFiltered) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [baseFiltered, categories]);

  const categoryMatched = useMemo(() => {
    return selectedCategory === 'all'
      ? baseFiltered
      : baseFiltered.filter((c) => c.category === selectedCategory);
  }, [baseFiltered, selectedCategory]);

  const familyOptions = useMemo(() => {
    if (selectedCategory === 'all') return [];
    const counts = new Map<string, number>();
    for (const item of categoryMatched) {
      if (!item.family) continue;
      counts.set(item.family, (counts.get(item.family) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([family, count]) => ({ family, count }));
  }, [categoryMatched, selectedCategory]);

  const visibleComponents = useMemo(() => {
    const byFamily =
      selectedCategory !== 'all' && selectedFamily !== 'all'
        ? categoryMatched.filter((c) => c.family === selectedFamily)
        : categoryMatched;

    if (sortMode === 'az') {
      return [...byFamily].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortMode === 'za') {
      return [...byFamily].sort((a, b) => b.name.localeCompare(a.name));
    }
    if (sortMode === 'new') {
      return [...byFamily].sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));
    }
    return byFamily;
  }, [categoryMatched, selectedCategory, selectedFamily, sortMode]);

  const hasActiveFilters =
    normalizedQuery.length > 0 ||
    selectedCategory !== 'all' ||
    selectedFamily !== 'all' ||
    selectedEngine !== 'all' ||
    quickFilter !== 'all';

  const handleClearFilters = () => {
    onSearchChange('');
    setQuickFilter('all');
    onSelectCategory('all');
    setSelectedFamily('all');
    setSelectedEngine('all');
  };

  const showEditorialHero = !hasActiveFilters;

  return (
    <div className="flex min-w-0 flex-1 overflow-hidden bg-[#0A0B0E]">
      <style>{`
        @keyframes kinetika-shader-drift {
          0%, 100% { transform: translate3d(0px, 0px, 0) scale(1); }
          50% { transform: translate3d(22px, 12px, 0) scale(1.08); }
        }
        @keyframes kinetika-beam-sweep {
          0%, 100% { transform: rotate(18deg) translateX(0px); opacity: 0.35; }
          50% { transform: rotate(24deg) translateX(18px); opacity: 0.55; }
        }
        @keyframes kinetika-wave-flow {
          0%, 100% { transform: translateX(0px) scaleY(1); }
          50% { transform: translateX(-10px) scaleY(1.05); }
        }
        @keyframes kinetika-orb-pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }
        @media (prefers-reduced-motion: reduce) {
          .kinetika-thumb-anim { animation: none !important; }
        }
      `}</style>

      {/* Desktop Left Category Rail (replaces crowded 22-pill sticky header wall) */}
      <aside className="hidden lg:flex w-[240px] shrink-0 flex-col border-r border-[#1E2230] bg-[#0F1117] select-none">
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {/* Quick Views */}
          <div className="space-y-1">
            <div className="px-2 pb-1 text-[10.5px] font-medium uppercase tracking-wider text-[#636875]">
              Library
            </div>
            <button
              type="button"
              onClick={() => handleSelectQuickFilter('all')}
              className={`flex h-8 w-full items-center justify-between rounded-md px-2.5 text-[12px] font-medium transition-colors cursor-pointer ${
                selectedCategory === 'all' && quickFilter === 'all'
                  ? 'bg-[#192338] text-[#ECEEF2]'
                  : 'text-[#9499A6] hover:bg-[#161922] hover:text-[#ECEEF2]'
              }`}
            >
              <span className="flex items-center gap-2">
                <LayoutGrid className="h-3.5 w-3.5 text-[#60A5FA]" strokeWidth={1.5} />
                <span>All Components</span>
              </span>
              <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
                {components.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectQuickFilter('favorites')}
              className={`flex h-8 w-full items-center justify-between rounded-md px-2.5 text-[12px] font-medium transition-colors cursor-pointer ${
                quickFilter === 'favorites'
                  ? 'bg-[#192338] text-[#ECEEF2]'
                  : 'text-[#9499A6] hover:bg-[#161922] hover:text-[#ECEEF2]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Star
                  className={`h-3.5 w-3.5 ${
                    quickFilter === 'favorites' ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-[#9499A6]'
                  }`}
                  strokeWidth={1.5}
                />
                <span>Favorites</span>
              </span>
              <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
                {favoriteIds.size}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectQuickFilter('new')}
              className={`flex h-8 w-full items-center justify-between rounded-md px-2.5 text-[12px] font-medium transition-colors cursor-pointer ${
                quickFilter === 'new'
                  ? 'bg-[#192338] text-[#ECEEF2]'
                  : 'text-[#9499A6] hover:bg-[#161922] hover:text-[#ECEEF2]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[#60A5FA]" strokeWidth={1.5} />
                <span>Latest Releases</span>
              </span>
              <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
                {newCount}
              </span>
            </button>
          </div>

          {/* Domain-Grouped 22 Categories */}
          {CATEGORY_GROUPS.map((group) => (
            <div key={group.id} className="space-y-1">
              <div className="px-2 pb-0.5 text-[10.5px] font-medium uppercase tracking-wider text-[#636875]">
                {group.label}
              </div>
              {group.categoryIds.map((catId) => {
                const meta = categoryMetaMap[catId];
                if (!meta) return null;
                const CatIcon = CATEGORY_ICONS[catId];
                const active = selectedCategory === catId;
                const count = categoryCounts[catId] ?? 0;

                return (
                  <button
                    key={catId}
                    type="button"
                    onClick={() => handleSelectCategory(catId)}
                    className={`relative flex h-7 w-full items-center justify-between rounded-md px-2.5 text-[12px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#192338] font-medium text-[#ECEEF2]'
                        : 'text-[#9499A6] hover:bg-[#161922] hover:text-[#ECEEF2]'
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 bottom-1.5 left-0 w-[2px] rounded-r bg-[#3B82F6]"
                      />
                    )}
                    <span className="flex min-w-0 items-center gap-2">
                      <CatIcon
                        className={`h-3.5 w-3.5 shrink-0 ${
                          active ? 'text-[#60A5FA]' : 'text-[#636875]'
                        }`}
                        strokeWidth={1.5}
                      />
                      <span className="truncate">{meta.label}</span>
                    </span>
                    <span
                      className={`ml-2 shrink-0 font-mono text-[10px] tabular-nums ${
                        active ? 'text-[#60A5FA]' : 'text-[#636875]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Sticky Bottom Engine Filter Matrix */}
        <div className="shrink-0 border-t border-[#1E2230] p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-wider text-[#636875]">
            <Cpu className="h-3 w-3" strokeWidth={1.5} />
            <span>Render Engine</span>
          </div>
          <div role="group" aria-label="Filter by rendering engine" className="grid grid-cols-2 gap-1.5">
            {ENGINE_FILTERS.map((eng) => {
              const active = selectedEngine === eng.id;
              return (
                <button
                  key={eng.id}
                  type="button"
                  onClick={() => setSelectedEngine(eng.id)}
                  className={`flex h-7 items-center gap-1.5 rounded border px-2 font-mono text-[10.5px] transition-colors cursor-pointer ${
                    active
                      ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                      : 'border-[#1E2230] bg-[#0A0B0E] text-[#9499A6] hover:border-[#2A2F40] hover:text-[#ECEEF2]'
                  }`}
                >
                  {eng.dotColor && (
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: eng.dotColor }}
                    />
                  )}
                  <span className="truncate">{eng.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Main Gallery Scroll Surface */}
      <section className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-[#0A0B0E]">
        {/* Slim Single-Row Sticky Toolbar */}
        <div className="sticky top-0 z-20 border-b border-[#1E2230] bg-[#0F1117]/95 backdrop-blur-sm">
          <div className="mx-auto flex h-12 max-w-7xl items-center justify-between gap-3 px-6">
            <div className="relative flex-1 sm:max-w-md">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#636875]"
                strokeWidth={1.5}
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search 252 components, families, tags, engines..."
                aria-label="Search catalog components"
                className="h-8 w-full rounded-md border border-[#2A2F40] bg-[#161922] pr-8 pl-8 text-[12.5px] text-[#ECEEF2] placeholder-[#636875] outline-none transition-colors focus:border-[#3B82F6]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-[#636875] hover:text-[#ECEEF2] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <span className="hidden sm:inline font-mono text-[11px] tabular-nums text-[#636875]">
                <span className="text-[#ECEEF2]">{visibleComponents.length}</span> /{' '}
                {components.length} shown
              </span>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 text-[11px] font-medium text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
                >
                  Clear
                </button>
              )}

              <div
                role="group"
                aria-label="Sort components"
                className="flex items-center rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5"
              >
                {SORT_OPTIONS.map((opt) => {
                  const active = sortMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSortMode(opt.id)}
                      className={`rounded px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#192338] text-[#ECEEF2]'
                          : 'text-[#9499A6] hover:text-[#ECEEF2]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div
                role="group"
                aria-label="Grid density"
                className="hidden xl:flex items-center rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setGridDensity('comfortable')}
                  aria-pressed={gridDensity === 'comfortable'}
                  title="3-column grid"
                  className={`rounded p-1 transition-colors cursor-pointer ${
                    gridDensity === 'comfortable'
                      ? 'bg-[#192338] text-[#ECEEF2]'
                      : 'text-[#636875] hover:text-[#ECEEF2]'
                  }`}
                >
                  <Columns3 className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => setGridDensity('compact')}
                  aria-pressed={gridDensity === 'compact'}
                  title="4-column compact grid"
                  className={`rounded p-1 transition-colors cursor-pointer ${
                    gridDensity === 'compact'
                      ? 'bg-[#192338] text-[#ECEEF2]'
                      : 'text-[#636875] hover:text-[#ECEEF2]'
                  }`}
                >
                  <Columns4 className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </div>

          {/* Mobile / Tablet Single-Row Scrollable Category Bar */}
          <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto border-t border-[#1E2230] px-4 py-2">
            <button
              type="button"
              onClick={() => handleSelectCategory('all')}
              className={`shrink-0 rounded-md border px-2.5 py-1 text-[11.5px] font-medium cursor-pointer ${
                selectedCategory === 'all' && quickFilter === 'all'
                  ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                  : 'border-[#1E2230] bg-[#161922] text-[#9499A6]'
              }`}
            >
              All ({categoryCounts.all ?? 0})
            </button>
            {categories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`shrink-0 rounded-md border px-2.5 py-1 text-[11.5px] font-medium cursor-pointer ${
                    active
                      ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                      : 'border-[#1E2230] bg-[#161922] text-[#9499A6]'
                  }`}
                >
                  {cat.label} ({categoryCounts[cat.id] ?? 0})
                </button>
              );
            })}
          </div>
        </div>

        {/* Non-Sticky Editorial Studio Hero (Only on Default Clean Gallery View) */}
        {showEditorialHero && (
          <div className="border-b border-[#1E2230] bg-[#0B0D12]">
            <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-5 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-wider text-[#60A5FA]">
                  <Layers className="h-3 w-3" strokeWidth={1.6} />
                  <span>Interactive React 19 Studio</span>
                </div>
                <h1 className="text-[18px] font-semibold tracking-tight text-[#ECEEF2]">
                  {components.length} Production Primitives Across {categories.length} Categories
                </h1>
                <p className="text-[12.5px] text-[#9499A6]">
                  WebGL2 raymarchers, analog horology, falling-sand physics, design tools, node
                  graphs, and real-time Canvas labs with zero external runtime dependencies.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 md:justify-end">
                {spotlightEntries.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectComponent(item.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 hover:bg-[#192338] cursor-pointer"
                  >
                    <span>{item.name}</span>
                    <ArrowUpRight className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onSelectRandom}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#3B82F6] px-3 py-1 text-[11.5px] font-medium text-white transition-colors hover:bg-[#2563EB] cursor-pointer"
                >
                  <Shuffle className="h-3 w-3" strokeWidth={1.6} />
                  <span>Surprise Me</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Contextual Family Sub-Filter Strip */}
        {selectedCategory !== 'all' && familyOptions.length > 0 && (
          <div className="border-b border-[#1E2230] bg-[#0B0D12]">
            <div
              role="group"
              aria-label={`Filter ${categoryMetaMap[selectedCategory]?.label ?? selectedCategory} by family`}
              className="mx-auto flex max-w-7xl flex-wrap items-center gap-1.5 px-6 py-2.5"
            >
              <span className="mr-1 text-[11px] font-medium text-[#636875]">Family</span>
              <button
                type="button"
                onClick={() => setSelectedFamily('all')}
                className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  selectedFamily === 'all'
                    ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                    : 'border-[#1E2230] bg-[#0A0B0E] text-[#9499A6] hover:border-[#2A2F40] hover:text-[#ECEEF2]'
                }`}
              >
                <span>All Families</span>
                <span className="font-mono text-[10px] tabular-nums text-[#636875]">
                  {categoryMatched.length}
                </span>
              </button>
              {familyOptions.map(({ family, count }) => {
                const active = selectedFamily === family;
                return (
                  <button
                    key={family}
                    type="button"
                    onClick={() => setSelectedFamily(family)}
                    className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                        : 'border-[#1E2230] bg-[#0A0B0E] text-[#9499A6] hover:border-[#2A2F40] hover:text-[#ECEEF2]'
                    }`}
                  >
                    <span>{family}</span>
                    <span
                      className={`font-mono text-[10px] tabular-nums ${
                        active ? 'text-[#60A5FA]' : 'text-[#636875]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Card Grid */}
        <div className="mx-auto w-full max-w-7xl flex-1 px-6 py-6">
          {visibleComponents.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-[#1E2230] bg-[#0F1117] px-6 py-16 text-center">
              <p className="text-[13.5px] font-medium text-[#ECEEF2]">
                {quickFilter === 'favorites' && favoriteIds.size === 0
                  ? 'No favorited components yet'
                  : 'No matching components in catalog'}
              </p>
              <p className="mt-1 text-[12px] text-[#636875]">
                {quickFilter === 'favorites' && favoriteIds.size === 0
                  ? 'Click the star icon on any component card or Studio header to bookmark it.'
                  : 'Adjust your search query, category filter, or engine selection.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-4 rounded-md border border-[#2A2F40] bg-[#161922] px-3 py-1.5 text-[12px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 gap-4 md:grid-cols-2 ${
                gridDensity === 'compact' ? 'xl:grid-cols-4' : 'xl:grid-cols-3'
              }`}
            >
              {visibleComponents.map((entry) => (
                <GalleryCard
                  key={entry.id}
                  entry={entry}
                  categoryLabel={categoryMetaMap[entry.category]?.label ?? entry.category}
                  isSelected={entry.id === selectedId}
                  isFavorite={favoriteIds.has(entry.id)}
                  onSelect={onSelectComponent}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
