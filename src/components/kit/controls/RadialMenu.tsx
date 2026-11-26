import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Copy,
  Layers,
  Move,
  PenTool,
  Plus,
  Settings,
  Zap,
} from 'lucide-react';

export interface RadialMenuItem {
  id: string;
  label: string;
  command: string;
  icon: 'move' | 'pen' | 'layers' | 'copy' | 'zap' | 'settings';
}

export interface RadialMenuProps {
  /** Outer radial wheel radius in pixels (76 to 140) */
  radius?: number;
  /** Opens the radial wheel automatically on mount / control update */
  openByDefault?: boolean;
  /** Accent highlight color for active sector arc, hub ring, and confirmation */
  accentColor?: string;
  /** Custom 6-item action wedges */
  items?: RadialMenuItem[];
  /** Optional callback invoked when a radial wedge is selected */
  onSelect?: (item: RadialMenuItem) => void;
  /** Optional outer container className */
  className?: string;
}

export const DEFAULT_RADIAL_ITEMS: RadialMenuItem[] = [
  { id: 'rad-move', label: 'Transform', command: 'tool.transform', icon: 'move' },
  { id: 'rad-pen', label: 'Vector Pen', command: 'tool.bezier', icon: 'pen' },
  { id: 'rad-layers', label: 'Stack Order', command: 'layer.arrange', icon: 'layers' },
  { id: 'rad-copy', label: 'Duplicate', command: 'node.clone', icon: 'copy' },
  { id: 'rad-zap', label: 'Quick Run', command: 'runtime.trigger', icon: 'zap' },
  { id: 'rad-settings', label: 'Properties', command: 'inspector.open', icon: 'settings' },
];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return `rgba(59, 130, 246, ${alpha})`;
}

function getReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function describeAnnularWedge(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number,
): string {
  const x0 = cx + outerR * Math.cos(startAngle);
  const y0 = cy + outerR * Math.sin(startAngle);
  const x1 = cx + outerR * Math.cos(endAngle);
  const y1 = cy + outerR * Math.sin(endAngle);
  const x2 = cx + innerR * Math.cos(endAngle);
  const y2 = cy + innerR * Math.sin(endAngle);
  const x3 = cx + innerR * Math.cos(startAngle);
  const y3 = cy + innerR * Math.sin(startAngle);

  return [
    `M ${x0.toFixed(2)} ${y0.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `L ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 0 0 ${x3.toFixed(2)} ${y3.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
): string {
  const x0 = cx + r * Math.cos(startAngle);
  const y0 = cy + r * Math.sin(startAngle);
  const x1 = cx + r * Math.cos(endAngle);
  const y1 = cy + r * Math.sin(endAngle);
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

function renderSvgWedgeIcon(
  icon: RadialMenuItem['icon'],
  x: number,
  y: number,
  active: boolean,
  accentColor: string,
) {
  const size = 18;
  const props = {
    x: x - size / 2,
    y: y - size / 2,
    width: size,
    height: size,
    strokeWidth: 1.5,
    style: { color: active ? '#FFFFFF' : '#9499A6', transition: 'color 150ms ease' },
  };
  void accentColor;
  switch (icon) {
    case 'move':
      return <Move {...props} />;
    case 'pen':
      return <PenTool {...props} />;
    case 'layers':
      return <Layers {...props} />;
    case 'copy':
      return <Copy {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'settings':
      return <Settings {...props} />;
  }
}

export const RadialMenu: React.FC<RadialMenuProps> = ({
  radius = 108,
  openByDefault = true,
  accentColor = '#3B82F6',
  items = DEFAULT_RADIAL_ITEMS,
  onSelect,
  className = '',
}) => {
  const safeItems = useMemo(() => {
    const base = items.length >= 6 ? items.slice(0, 6) : DEFAULT_RADIAL_ITEMS;
    return base;
  }, [items]);

  const safeRadius = Math.max(72, Math.min(148, Number.isFinite(radius) ? radius : 108));
  const innerR = Math.round(safeRadius * 0.36);
  const outerR = safeRadius;
  const pad = 24;
  const svgSize = (outerR + pad) * 2;
  const center = svgSize / 2;

  const [isOpen, setIsOpen] = useState<boolean>(openByDefault);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [pointerDeg, setPointerDeg] = useState<number | null>(null);
  const [selectedInfo, setSelectedInfo] = useState<{
    item: RadialMenuItem;
    deg: number;
    seq: number;
  } | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(360);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const wedgesGroupRef = useRef<SVGGElement | null>(null);
  const wedgeRefs = useRef<(SVGGElement | null)[]>([]);

  const rafIdRef = useRef<number>(0);
  const holdTimerRef = useRef<number>(0);
  const isHoldingRef = useRef<boolean>(false);
  const openedByHoldRef = useRef<boolean>(false);
  const isReducedRef = useRef<boolean>(getReducedMotion());

  const springRef = useRef<{
    open: number;
    vOpen: number;
    tOpen: number;
    pop: number[];
    vPop: number[];
    tPop: number[];
  }>({
    open: openByDefault ? 1 : 0,
    vOpen: 0,
    tOpen: openByDefault ? 1 : 0,
    pop: Array(6).fill(0),
    vPop: Array(6).fill(0),
    tPop: Array(6).fill(0),
  });

  useEffect(() => {
    setIsOpen(openByDefault);
    if (!openByDefault) setHoveredIdx(null);
  }, [openByDefault]);

  const sectors = useMemo(() => {
    const sectorSpan = (Math.PI * 2) / 6;
    const gap = 0.055;
    return safeItems.map((item, idx) => {
      const midAngle = -Math.PI / 2 + idx * sectorSpan;
      const startAngle = midAngle - sectorSpan / 2 + gap / 2;
      const endAngle = midAngle + sectorSpan / 2 - gap / 2;
      const iconR = (innerR + outerR) / 2;
      const ix = center + iconR * Math.cos(midAngle);
      const iy = center + iconR * Math.sin(midAngle);
      const deg = Math.round((((midAngle + Math.PI / 2) * 180) / Math.PI + 360) % 360);
      return {
        item,
        idx,
        midAngle,
        deg,
        ix,
        iy,
        ux: Math.cos(midAngle),
        uy: Math.sin(midAngle),
        wedgePath: describeAnnularWedge(center, center, innerR, outerR, startAngle, endAngle),
        rimPath: describeArc(center, center, outerR - 1, startAngle, endAngle),
      };
    });
  }, [safeItems, innerR, outerR, center]);

  const sectorsRef = useRef(sectors);
  sectorsRef.current = sectors;

  const applyDom = useCallback(() => {
    const s = springRef.current;
    const group = wedgesGroupRef.current;
    if (group) {
      const scale = 0.42 + s.open * 0.58;
      group.style.transformOrigin = `${center}px ${center}px`;
      group.style.transform = `scale(${scale.toFixed(4)})`;
      group.style.opacity = Math.max(0, Math.min(1, s.open)).toFixed(3);
    }

    for (let i = 0; i < 6; i++) {
      const wedgeEl = wedgeRefs.current[i];
      const sec = sectorsRef.current[i];
      if (!wedgeEl || !sec) continue;
      const dist = s.pop[i] * 7;
      wedgeEl.style.transform = `translate(${(sec.ux * dist).toFixed(2)}px, ${(sec.uy * dist).toFixed(2)}px)`;
    }
  }, [center]);

  const ensureLoop = useCallback(() => {
    if (rafIdRef.current !== 0) return;
    let lastTime = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafIdRef.current = window.requestAnimationFrame(tick);
        return;
      }

      if (lastTime === 0) lastTime = now;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const s = springRef.current;
      if (isReducedRef.current) {
        s.open = s.tOpen;
        s.vOpen = 0;
        for (let i = 0; i < 6; i++) {
          s.pop[i] = s.tPop[i];
          s.vPop[i] = 0;
        }
        applyDom();
        rafIdRef.current = 0;
        return;
      }

      if (!Number.isFinite(dt) || dt === 0) {
        rafIdRef.current = window.requestAnimationFrame(tick);
        return;
      }

      const subSteps = 2;
      const h = dt / subSteps;

      for (let step = 0; step < subSteps; step++) {
        s.vOpen += ((s.tOpen - s.open) * 320 - s.vOpen * 24) * h;
        s.open += s.vOpen * h;

        for (let i = 0; i < 6; i++) {
          s.vPop[i] += ((s.tPop[i] - s.pop[i]) * 400 - s.vPop[i] * 28) * h;
          s.pop[i] += s.vPop[i] * h;
        }
      }

      applyDom();

      let allSettled =
        Math.abs(s.tOpen - s.open) < 0.002 && Math.abs(s.vOpen) < 0.01;
      if (allSettled) {
        for (let i = 0; i < 6; i++) {
          if (Math.abs(s.tPop[i] - s.pop[i]) > 0.002 || Math.abs(s.vPop[i]) > 0.01) {
            allSettled = false;
            break;
          }
        }
      }

      if (allSettled) {
        s.open = s.tOpen;
        s.vOpen = 0;
        for (let i = 0; i < 6; i++) {
          s.pop[i] = s.tPop[i];
          s.vPop[i] = 0;
        }
        applyDom();
        rafIdRef.current = 0;
        return;
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [applyDom]);

  useEffect(() => {
    springRef.current.tOpen = isOpen ? 1 : 0;
    ensureLoop();
  }, [isOpen, ensureLoop]);

  useEffect(() => {
    for (let i = 0; i < 6; i++) {
      springRef.current.tPop[i] = isOpen && hoveredIdx === i ? 1 : 0;
    }
    ensureLoop();
  }, [hoveredIdx, isOpen, ensureLoop]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    const updateSize = () => {
      const rect = stage.getBoundingClientRect();
      if (rect.width > 0) setContainerWidth(Math.round(rect.width));
    };
    updateSize();

    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(updateSize);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (mql) {
      isReducedRef.current = mql.matches;
      const onChange = (e: MediaQueryListEvent) => {
        isReducedRef.current = e.matches;
        ensureLoop();
      };
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    return undefined;
  }, [ensureLoop]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== 0) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
      if (holdTimerRef.current !== 0) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = 0;
      }
    };
  }, []);

  const resolveSectorFromClient = useCallback(
    (clientX: number, clientY: number): { sectorIdx: number | null; deg: number | null } => {
      const svg = svgRef.current;
      if (!svg) return { sectorIdx: null, deg: null };
      const rect = svg.getBoundingClientRect();
      if (rect.width <= 0) return { sectorIdx: null, deg: null };

      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;

      const scaleFactor = svgSize / rect.width;
      const svgDist = Math.hypot(dx, dy) * scaleFactor;
      const rawAngle = Math.atan2(dy, dx);
      const deg = Math.round((((rawAngle + Math.PI / 2) * 180) / Math.PI + 360) % 360);

      if (svgDist < innerR * 0.7 || svgDist > outerR + 22) {
        return { sectorIdx: null, deg };
      }

      const startOffset = -Math.PI / 2 - Math.PI / 6;
      const normalized = (((rawAngle - startOffset) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const sectorIdx = Math.floor(normalized / (Math.PI / 3)) % 6;

      return { sectorIdx, deg };
    },
    [svgSize, innerR, outerR],
  );

  const commitSelection = useCallback(
    (idx: number, deg: number) => {
      const item = safeItems[idx];
      if (!item) return;
      setSelectedInfo((prev) => ({
        item,
        deg,
        seq: (prev?.seq ?? 0) + 1,
      }));
      onSelect?.(item);
    },
    [safeItems, onSelect],
  );

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isOpen && !isHoldingRef.current) return;
    const { sectorIdx, deg } = resolveSectorFromClient(e.clientX, e.clientY);

    if (isHoldingRef.current && !isOpen && sectorIdx !== null) {
      openedByHoldRef.current = true;
      setIsOpen(true);
    }

    setHoveredIdx(sectorIdx);
    setPointerDeg(deg);
  };

  const handleStagePointerLeave = () => {
    setHoveredIdx(null);
    setPointerDeg(null);
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (holdTimerRef.current !== 0) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = 0;
    }

    if (isHoldingRef.current) {
      isHoldingRef.current = false;
      if (openedByHoldRef.current) {
        const { sectorIdx, deg } = resolveSectorFromClient(e.clientX, e.clientY);
        if (sectorIdx !== null) {
          commitSelection(sectorIdx, deg ?? sectors[sectorIdx].deg);
        }
        setIsOpen(false);
        setHoveredIdx(null);
        openedByHoldRef.current = false;
        return;
      }
    }
  };

  const handleHubPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!isOpen) {
      isHoldingRef.current = true;
      openedByHoldRef.current = false;
      if (holdTimerRef.current !== 0) window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = window.setTimeout(() => {
        holdTimerRef.current = 0;
        if (isHoldingRef.current) {
          openedByHoldRef.current = true;
          setIsOpen(true);
        }
      }, 150);
    }
  };

  const handleHubClick = () => {
    if (openedByHoldRef.current) {
      openedByHoldRef.current = false;
      return;
    }
    if (isOpen) {
      setHoveredIdx(null);
    }
    setIsOpen((prev) => !prev);
  };

  const renderedSize = Math.min(svgSize, Math.max(220, containerWidth - 36));
  const hoveredSector = hoveredIdx !== null ? sectors[hoveredIdx] : null;

  return (
    <div
      ref={stageRef}
      onPointerMove={handleStagePointerMove}
      onPointerLeave={handleStagePointerLeave}
      onPointerUp={handleStagePointerUp}
      className={`flex w-full max-w-md flex-col items-center rounded-xl border border-[#1E2230] bg-[#0F1117] p-4 shadow-2xl select-none ${className}`}
    >
      {/* Header Readout */}
      <div className="flex w-full items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 text-[#9499A6]">
          <Compass className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[10.5px] uppercase tracking-wider">
            Radial Selector
          </span>
        </div>
        <span className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[#ECEEF2]">
          {pointerDeg !== null && isOpen
            ? `${String(pointerDeg).padStart(3, '0')} deg`
            : isOpen
              ? 'ARMED'
              : 'IDLE'}
        </span>
      </div>

      {/* Precision SVG Wheel */}
      <div
        className="relative my-2 flex items-center justify-center"
        style={{ width: renderedSize, height: renderedSize }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${svgSize} ${svgSize}`}
          width={renderedSize}
          height={renderedSize}
          role="menu"
          aria-label="Radial tool menu"
          className="overflow-visible"
        >
          {/* Reference Outer Calibration Circle */}
          <circle
            cx={center}
            cy={center}
            r={outerR + 8}
            fill="none"
            stroke="#1E2230"
            strokeWidth={1}
            strokeDasharray="3 5"
          />

          <g ref={wedgesGroupRef} style={{ pointerEvents: isOpen ? 'auto' : 'none' }}>
            {sectors.map((sec) => {
              const isHovered = isOpen && hoveredIdx === sec.idx;
              const isLastSelected = selectedInfo?.item.id === sec.item.id;
              return (
                <g
                  key={sec.item.id}
                  ref={(el) => {
                    wedgeRefs.current[sec.idx] = el;
                  }}
                  role="menuitem"
                  tabIndex={isOpen ? 0 : -1}
                  aria-label={sec.item.label}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isOpen) return;
                    commitSelection(sec.idx, pointerDeg ?? sec.deg);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      commitSelection(sec.idx, sec.deg);
                    }
                  }}
                  className="cursor-pointer outline-none"
                >
                  <path
                    d={sec.wedgePath}
                    fill={
                      isHovered
                        ? hexToRgba(accentColor, 0.28)
                        : isLastSelected
                          ? hexToRgba(accentColor, 0.12)
                          : '#161922'
                    }
                    stroke={
                      isHovered
                        ? accentColor
                        : isLastSelected
                          ? hexToRgba(accentColor, 0.55)
                          : '#2A2F40'
                    }
                    strokeWidth={isHovered ? 1.5 : 1}
                    style={{ transition: 'fill 140ms ease, stroke 140ms ease' }}
                  />

                  {/* Illuminated Outer Sector Rim */}
                  {isHovered && (
                    <path
                      d={sec.rimPath}
                      fill="none"
                      stroke={accentColor}
                      strokeWidth={2.5}
                      strokeLinecap="round"
                    />
                  )}

                  {renderSvgWedgeIcon(sec.item.icon, sec.ix, sec.iy, isHovered, accentColor)}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Central Hub Trigger Button */}
        <button
          type="button"
          onPointerDown={handleHubPointerDown}
          onClick={handleHubClick}
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Close radial menu' : 'Open or hold radial menu'}
          style={{
            borderColor: isOpen ? accentColor : '#2A2F40',
            boxShadow: isOpen
              ? `0 0 0 4px ${hexToRgba(accentColor, 0.2)}, 0 10px 24px rgba(0,0,0,0.6)`
              : '0 8px 20px rgba(0,0,0,0.55)',
          }}
          className="absolute top-1/2 left-1/2 z-20 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-[#161922] text-[#ECEEF2] transition-all duration-200 hover:bg-[#1C212D] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
        >
          <Plus
            className="h-5 w-5 transition-transform duration-200"
            style={{
              transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)',
              color: isOpen ? accentColor : '#ECEEF2',
            }}
            strokeWidth={1.5}
          />
        </button>
      </div>

      {/* Live Sector / Confirmation Strip */}
      <div className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#1E2230] bg-[#0A0B0E] px-3 py-2">
        {hoveredSector ? (
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: accentColor }}
            />
            <span className="truncate text-[12px] font-medium text-[#ECEEF2]">
              {hoveredSector.item.label}
            </span>
            <span className="hidden sm:inline font-mono text-[10.5px] text-[#636875]">
              {hoveredSector.item.command}
            </span>
          </div>
        ) : selectedInfo ? (
          <div className="flex min-w-0 items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#22C55E]" strokeWidth={1.5} />
            <span className="truncate text-[12px] text-[#ECEEF2]">
              Confirmed:{' '}
              <span className="font-medium">{selectedInfo.item.label}</span>
            </span>
          </div>
        ) : (
          <span className="truncate text-[11.5px] text-[#636875]">
            Click or hold hub and release on a tool wedge
          </span>
        )}

        <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#636875]">
          {selectedInfo ? `#${selectedInfo.seq} · ${selectedInfo.deg} deg` : '6 SECTORS'}
        </span>
      </div>
    </div>
  );
};
