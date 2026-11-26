import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, RotateCcw, Sparkles } from 'lucide-react';

export type ScratchFoilStyle = 'graphite' | 'titanium' | 'cobalt';

export interface ScratchCardProps {
  /** Circular eraser stroke diameter in CSS pixels */
  brushSize?: number;
  /** Percentage of area scratched (15-90) required to auto-reveal full card */
  revealThreshold?: number;
  /** Anodized metallic foil finish */
  foilStyle?: ScratchFoilStyle;
  /** Accent color for progress bar and underlying highlight */
  accentColor?: string;
  /** Show live scratched percentage readout and Reset Foil button */
  showProgress?: boolean;
  /** Custom underlying content revealed as foil is erased */
  children?: React.ReactNode;
  /** Optional callback invoked when card reaches revealThreshold */
  onReveal?: () => void;
  /** Incrementing key to restore foil coating */
  replayKey?: number;
  /** Optional outer className */
  className?: string;
}

const FOIL_PALETTES: Record<ScratchFoilStyle, [string, string, string]> = {
  graphite: ['#2A2F3D', '#1E222E', '#252A37'],
  titanium: ['#485063', '#303645', '#3D4455'],
  cobalt: ['#1E335A', '#14223D', '#1A2B4C'],
};

const DefaultRevealLayer: React.FC<{ accentColor: string; revealed: boolean }> = ({
  accentColor,
  revealed,
}) => (
  <div className="flex h-full w-full flex-col items-center justify-center bg-[#11141D] p-6 text-center select-none">
    <div
      className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#2A2F40] bg-[#161922] transition-transform duration-300"
      style={{
        color: accentColor,
        transform: revealed ? 'scale(1.06)' : 'scale(1)',
      }}
    >
      <Award className="h-5 w-5" strokeWidth={1.75} />
    </div>
    <div className="mt-3 font-mono text-[10.5px] tracking-widest uppercase text-[#636875]">
      ACCESS TOKEN VERIFIED
    </div>
    <div className="mt-1.5 font-mono text-2xl font-semibold tracking-wider text-[#ECEEF2]">
      KNTK-8492-X9
    </div>
    <p className="mt-2 max-w-[260px] text-[12px] text-[#9499A6]">
      Anodized surface cleared cleanly. Use Reset Foil below to recoat the scratch mask.
    </p>
  </div>
);

export const ScratchCard: React.FC<ScratchCardProps> = ({
  brushSize = 32,
  revealThreshold = 55,
  foilStyle = 'graphite',
  accentColor = '#3B82F6',
  showProgress = true,
  children,
  onReveal,
  replayKey = 0,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef<boolean>(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const lastSampleTsRef = useRef<number>(0);
  const revealedRef = useRef<boolean>(false);

  const [revealedPct, setRevealedPct] = useState<number>(0);
  const [isRevealed, setIsRevealed] = useState<boolean>(false);
  const [coatVersion, setCoatVersion] = useState<number>(0);

  // Sync refs for dynamic props inside stable paint/sample callbacks
  const thresholdRef = useRef<number>(revealThreshold);
  thresholdRef.current = revealThreshold;
  const onRevealRef = useRef(onReveal);
  onRevealRef.current = onReveal;

  const paintFoil = useCallback(
    (style: ScratchFoilStyle) => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';

      const [c0, c1, c2] = FOIL_PALETTES[style];
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, c0);
      grad.addColorStop(0.5, c1);
      grad.addColorStop(1, c2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Subtle diagonal brushed metallic sheen lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      for (let x = -height; x < width + height; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + height * 0.65, height);
        ctx.stroke();
      }

      // Subtle geometric corner markings
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(14, 14, width - 28, height - 28);

      // Embossed center cue
      ctx.fillStyle = 'rgba(236, 238, 242, 0.72)';
      ctx.font = '600 11px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SCRATCH TO REVEAL', width * 0.5, height * 0.5);

      revealedRef.current = false;
      setRevealedPct(0);
      setIsRevealed(false);
    },
    [],
  );

  // Paint initial foil and re-paint only when foilStyle, replayKey, coatVersion, or card size changes
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let lastW = 0;
    let lastH = 0;

    const applyInitial = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (w > 0 && h > 0 && (Math.abs(w - lastW) > 2 || Math.abs(h - lastH) > 2)) {
        lastW = w;
        lastH = h;
        paintFoil(foilStyle);
      }
    };

    applyInitial();
    const ro = new ResizeObserver(applyInitial);
    ro.observe(container);
    return () => ro.disconnect();
  }, [foilStyle, replayKey, coatVersion, paintFoil]);

  const sampleRevealedPercentage = useCallback((force = false) => {
    const now = performance.now();
    if (!force && now - lastSampleTsRef.current < 75) return;
    lastSampleTsRef.current = now;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const { width, height } = canvas;
    if (width <= 0 || height <= 0) return;

    const data = ctx.getImageData(0, 0, width, height).data;
    const stride = 8;
    let cleared = 0;
    let sampled = 0;

    for (let y = 0; y < height; y += stride) {
      for (let x = 0; x < width; x += stride) {
        const alpha = data[(y * width + x) * 4 + 3];
        if (alpha < 48) cleared += 1;
        sampled += 1;
      }
    }

    const pct = sampled > 0 ? Math.round((cleared / sampled) * 100) : 0;
    setRevealedPct(pct);

    if (pct >= thresholdRef.current && !revealedRef.current) {
      revealedRef.current = true;
      setIsRevealed(true);
      onRevealRef.current?.();
    }
  }, []);

  const eraseAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || revealedRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = '#000000';
    ctx.fillStyle = '#000000';
    ctx.lineWidth = Math.max(10, brushSize);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const prev = lastPointRef.current;
    ctx.beginPath();
    if (prev) {
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else {
      ctx.arc(x, y, Math.max(5, brushSize * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }

    lastPointRef.current = { x, y };
    sampleRevealedPercentage(false);
  };

  return (
    <div className={`mx-auto flex w-full max-w-md flex-col gap-3 select-none ${className}`}>
      <div
        ref={containerRef}
        className="relative h-[240px] w-full overflow-hidden rounded-xl border border-[#222736] bg-[#11141D] shadow-2xl"
      >
        {/* Underlying Reward Layer */}
        <div className="h-full w-full">
          {children ?? <DefaultRevealLayer accentColor={accentColor} revealed={isRevealed} />}
        </div>

        {/* Interactive Metallic Foil Canvas */}
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (isRevealed) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drawingRef.current = true;
            lastPointRef.current = null;
            eraseAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current) return;
            eraseAt(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (!drawingRef.current) return;
            drawingRef.current = false;
            lastPointRef.current = null;
            sampleRevealedPercentage(true);
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          }}
          onPointerCancel={() => {
            drawingRef.current = false;
            lastPointRef.current = null;
          }}
          className={`absolute inset-0 block h-full w-full touch-none transition-opacity duration-500 ${
            isRevealed ? 'pointer-events-none opacity-0' : 'cursor-crosshair opacity-100'
          }`}
        />
      </div>

      {showProgress && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-[#1E2230] bg-[#0F1117] px-3 py-2">
          <div className="flex flex-1 items-center gap-2.5">
            <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.75} />
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#1A1E29]">
              <div
                className="h-full rounded-full transition-[width] duration-100"
                style={{
                  width: `${isRevealed ? 100 : revealedPct}%`,
                  backgroundColor: accentColor,
                }}
              />
            </div>
            <span className="w-10 text-right font-mono text-[11px] tabular-nums text-[#ECEEF2]">
              {isRevealed ? '100%' : `${revealedPct}%`}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setCoatVersion((v) => v + 1)}
            className="flex h-6 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 text-[11px] font-medium text-[#9499A6] transition-colors hover:bg-[#1C202B] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
            <span>Reset Foil</span>
          </button>
        </div>
      )}
    </div>
  );
};
