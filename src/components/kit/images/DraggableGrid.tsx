import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, RotateCcw, X } from 'lucide-react';

export interface DraggableGridItem {
  id: string;
  code: string;
  title: string;
  category: string;
  imageSrc?: string;
  variant?: number;
}

export interface DraggableGridProps {
  /** Gallery items rendered in the draggable spatial matrix */
  items?: DraggableGridItem[];
  /** Number of columns across the pannable grid */
  columns?: number;
  /** Gap spacing between cards in pixels */
  cardGap?: number;
  /** Momentum decay factor after releasing drag (0.80 to 0.97) */
  inertia?: number;
  /** Apply subtle velocity-driven 3D tilt while panning */
  tiltOnDrag?: boolean;
  /** Accent color for active frame outlines and inspect markers */
  accentColor?: string;
  /** Render coordinate HUD and recenter toolbar */
  showHud?: boolean;
  /** Optional outer className */
  className?: string;
}

export const DEFAULT_GRID_ITEMS: DraggableGridItem[] = [
  { id: 'study-01', code: 'ARC-01', title: 'Cantilever Truss Study', category: 'Structure', variant: 0 },
  { id: 'study-02', code: 'ARC-02', title: 'Radial Acoustic Shell', category: 'Acoustics', variant: 1 },
  { id: 'study-03', code: 'ARC-03', title: 'Modular Facade Lattice', category: 'Envelope', variant: 2 },
  { id: 'study-04', code: 'ARC-04', title: 'Geodesic Dome Ribs', category: 'Topology', variant: 3 },
  { id: 'study-05', code: 'ARC-05', title: 'Parametric Stair Section', category: 'Circulation', variant: 4 },
  { id: 'study-06', code: 'ARC-06', title: 'Brise-Soleil Elevation', category: 'Solar', variant: 5 },
];

const ProceduralStudyArtwork: React.FC<{ variant: number; accentColor: string }> = ({
  variant,
  accentColor,
}) => {
  const mode = variant % 6;
  return (
    <svg
      viewBox="0 0 320 200"
      className="h-full w-full"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="320" height="200" fill="#0D1018" />
      <path d="M0 100H320M160 0V200" stroke="#181D2B" strokeWidth="1" />
      {mode === 0 && (
        <g stroke="#4E5B78" strokeWidth="1.4">
          <polygon points="48,148 160,52 272,148" fill="#151B29" />
          <line x1="160" y1="52" x2="160" y2="148" />
          <line x1="104" y1="100" x2="216" y2="100" stroke={accentColor} strokeWidth="1.6" />
          <circle cx="160" cy="100" r="14" stroke={accentColor} fill="#0D1018" />
        </g>
      )}
      {mode === 1 && (
        <g stroke="#4E5B78" strokeWidth="1.2">
          <circle cx="160" cy="100" r="68" />
          <circle cx="160" cy="100" r="48" />
          <circle cx="160" cy="100" r="28" stroke={accentColor} strokeWidth="1.6" />
          <circle cx="160" cy="100" r="8" fill={accentColor} fillOpacity="0.45" stroke={accentColor} />
        </g>
      )}
      {mode === 2 && (
        <g stroke="#4E5B78" strokeWidth="1.2">
          {[0, 1, 2, 3, 4].map((c) =>
            [0, 1, 2].map((r) => (
              <rect
                key={`${c}-${r}`}
                x={56 + c * 44}
                y={40 + r * 44}
                width="32"
                height="32"
                rx="4"
                fill={c === 2 && r === 1 ? '#192338' : '#131722'}
                stroke={c === 2 && r === 1 ? accentColor : '#2E364D'}
              />
            )),
          )}
        </g>
      )}
      {mode === 3 && (
        <g stroke="#4E5B78" strokeWidth="1.3">
          <polygon points="160,34 226,72 226,128 160,166 94,128 94,72" fill="#131826" />
          <polygon points="160,56 206,83 206,117 160,144 114,117 114,83" stroke={accentColor} />
          <line x1="94" y1="72" x2="226" y2="128" />
          <line x1="226" y1="72" x2="94" y2="128" />
        </g>
      )}
      {mode === 4 && (
        <g stroke="#4E5B78" strokeWidth="1.3">
          {[0, 1, 2, 3, 4, 5].map((step) => (
            <rect
              key={step}
              x={60 + step * 30}
              y={144 - step * 18}
              width="52"
              height="14"
              rx="2"
              fill="#161C2C"
              stroke={step === 5 ? accentColor : '#3E4863'}
            />
          ))}
        </g>
      )}
      {mode === 5 && (
        <g stroke="#4E5B78" strokeWidth="1.2">
          {Array.from({ length: 9 }, (_, i) => (
            <line
              key={i}
              x1={64 + i * 24}
              y1="38"
              x2={48 + i * 24}
              y2="162"
              stroke={i === 4 ? accentColor : '#3A445E'}
              strokeWidth={i === 4 ? 2 : 1.3}
            />
          ))}
          <rect x="44" y="38" width="232" height="124" rx="4" stroke="#2B3347" />
        </g>
      )}
    </svg>
  );
};

export const DraggableGrid: React.FC<DraggableGridProps> = ({
  items = DEFAULT_GRID_ITEMS,
  columns = 3,
  cardGap = 18,
  inertia = 0.92,
  tiltOnDrag = true,
  accentColor = '#3B82F6',
  showHud = true,
  className = '',
}) => {
  const safeItems = useMemo(() => (items.length > 0 ? items : DEFAULT_GRID_ITEMS), [items]);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const planeRef = useRef<HTMLDivElement | null>(null);
  const hudCoordRef = useRef<HTMLSpanElement | null>(null);

  const [dragging, setDragging] = useState<boolean>(false);
  const [selectedItem, setSelectedItem] = useState<DraggableGridItem | null>(null);

  const physicsRef = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    tiltX: 0,
    tiltY: 0,
    isDown: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    travel: 0,
  });

  useEffect(() => {
    let rafId = 0;
    const clampBound = 240;

    const tick = () => {
      const p = physicsRef.current;

      if (!p.isDown) {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= inertia;
        p.vy *= inertia;

        if (Math.abs(p.vx) < 0.05) p.vx = 0;
        if (Math.abs(p.vy) < 0.05) p.vy = 0;

        // Soft boundary spring back
        if (p.x > clampBound) p.x += (clampBound - p.x) * 0.14;
        if (p.x < -clampBound) p.x += (-clampBound - p.x) * 0.14;
        if (p.y > clampBound) p.y += (clampBound - p.y) * 0.14;
        if (p.y < -clampBound) p.y += (-clampBound - p.y) * 0.14;
      }

      const targetTiltY = tiltOnDrag ? Math.max(-7, Math.min(7, p.vx * 0.45)) : 0;
      const targetTiltX = tiltOnDrag ? Math.max(-7, Math.min(7, -p.vy * 0.45)) : 0;
      p.tiltX += (targetTiltX - p.tiltX) * 0.16;
      p.tiltY += (targetTiltY - p.tiltY) * 0.16;

      if (planeRef.current) {
        planeRef.current.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(
          1,
        )}px, 0) rotateX(${p.tiltX.toFixed(2)}deg) rotateY(${p.tiltY.toFixed(2)}deg)`;
      }

      if (hudCoordRef.current) {
        hudCoordRef.current.textContent = `X ${Math.round(p.x)}  Y ${Math.round(p.y)}`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inertia, tiltOnDrag]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (selectedItem) return;
    if ((e.target as HTMLElement).closest('button[data-hud-control]')) return;
    const p = physicsRef.current;
    p.isDown = true;
    p.startX = e.clientX;
    p.startY = e.clientY;
    p.lastX = e.clientX;
    p.lastY = e.clientY;
    p.travel = 0;
    p.vx = 0;
    p.vy = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (!p.isDown) return;
    const dx = e.clientX - p.lastX;
    const dy = e.clientY - p.lastY;
    p.lastX = e.clientX;
    p.lastY = e.clientY;
    p.travel += Math.hypot(dx, dy);

    if (p.travel >= 5) {
      if (!dragging) setDragging(true);
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Pointer capture unavailable
        }
      }
      p.x += dx;
      p.y += dy;
      p.vx = dx * 0.85;
      p.vy = dy * 0.85;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (!p.isDown) return;
    p.isDown = false;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const recenter = () => {
    const p = physicsRef.current;
    p.x = 0;
    p.y = 0;
    p.vx = 0;
    p.vy = 0;
  };

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{ perspective: '1000px' }}
      className={`relative flex h-[430px] w-full items-center justify-center overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E] select-none touch-none ${
        dragging ? 'cursor-grabbing' : 'cursor-grab'
      } ${className}`}
    >
      {/* Draggable 3D Matrix Plane */}
      <div
        ref={planeRef}
        className="grid will-change-transform"
        style={{
          gridTemplateColumns: `repeat(${Math.max(2, Math.min(4, columns))}, minmax(180px, 210px))`,
          gap: `${cardGap}px`,
          transformStyle: 'preserve-3d',
        }}
      >
        {safeItems.map((item, idx) => (
          <div
            key={item.id}
            role="button"
            tabIndex={0}
            onClick={() => {
              if (physicsRef.current.travel < 6) {
                setSelectedItem(item);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedItem(item);
              }
            }}
            className="group overflow-hidden rounded-lg border border-[#1E2230] bg-[#11141D] text-left transition-colors hover:border-[#363E54] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <div className="relative h-28 w-full overflow-hidden border-b border-[#1E2230]">
              {item.imageSrc ? (
                <img
                  src={item.imageSrc}
                  alt={item.title}
                  className="h-full w-full object-cover"
                  draggable={false}
                />
              ) : (
                <ProceduralStudyArtwork variant={item.variant ?? idx} accentColor={accentColor} />
              )}
              <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded border border-[#2A2F40] bg-[#0F1117]/85 text-[#9499A6] opacity-0 transition-opacity group-hover:opacity-100">
                <Maximize2 className="h-3 w-3" strokeWidth={1.75} />
              </span>
            </div>
            <div className="p-2.5">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span style={{ color: accentColor }}>{item.code}</span>
                <span className="text-[#636875]">{item.category}</span>
              </div>
              <div className="mt-1 truncate text-[12px] font-medium text-[#ECEEF2]">
                {item.title}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* HUD Overlay */}
      {showHud && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between">
          <div className="pointer-events-auto flex items-center gap-2 rounded border border-[#1E2230] bg-[#0F1117]/90 px-2.5 py-1 font-mono text-[10.5px] text-[#9499A6] backdrop-blur-sm">
            <span>DRAG TO PAN</span>
            <span className="text-[#2A2F40]">|</span>
            <span ref={hudCoordRef} className="tabular-nums text-[#ECEEF2]">
              X 0 Y 0
            </span>
          </div>
          <button
            type="button"
            data-hud-control
            onClick={recenter}
            className="pointer-events-auto flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#0F1117]/90 px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#161922] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
            <span>Recenter</span>
          </button>
        </div>
      )}

      {/* Inspect Overlay */}
      {selectedItem && (
        <div
          className="absolute inset-0 z-20 flex items-center justify-center bg-[#0A0B0E]/85 p-6 backdrop-blur-sm"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="w-full max-w-sm overflow-hidden rounded-xl border border-[#2A2F40] bg-[#0F1117] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-10 items-center justify-between border-b border-[#1E2230] px-3.5">
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <span style={{ color: accentColor }}>{selectedItem.code}</span>
                <span className="text-[#9499A6]">{selectedItem.category}</span>
              </div>
              <button
                type="button"
                aria-label="Close inspection"
                onClick={() => setSelectedItem(null)}
                className="flex h-6 w-6 items-center justify-center rounded text-[#9499A6] hover:bg-[#1C202B] hover:text-[#ECEEF2] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
            <div className="h-44 w-full border-b border-[#1E2230]">
              {selectedItem.imageSrc ? (
                <img
                  src={selectedItem.imageSrc}
                  alt={selectedItem.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <ProceduralStudyArtwork
                  variant={selectedItem.variant ?? 0}
                  accentColor={accentColor}
                />
              )}
            </div>
            <div className="p-4">
              <h4 className="text-[14px] font-semibold text-[#ECEEF2]">{selectedItem.title}</h4>
              <p className="mt-1 text-[12px] text-[#9499A6]">
                Vector geometry preview captured in spatial viewport. Click outside or close to
                resume grid panning.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
