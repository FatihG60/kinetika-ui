import React, { useEffect, useRef } from 'react';

export interface AsciiFlowFieldProps {
  /** Ordered character density ramp from faintest to brightest */
  charset?: string;
  /** Grid cell pitch in CSS pixels */
  cellSize?: number;
  /** Flow field evolution speed */
  speed?: number;
  /** Spatial frequency of the vector noise field */
  noiseScale?: number;
  /** Base glyph color */
  baseColor?: string;
  /** Highlight glyph color near high-energy crests and pointer vortex */
  accentColor?: string;
  /** Background surface fill */
  backgroundColor?: string;
  /** Radius in CSS pixels around pointer where vortex illumination activates */
  mouseRadius?: number;
  /** Gamma/contrast shaping exponent for character density distribution */
  contrast?: number;
  /** Optional className */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

function parseHex(hex: string, fallback: HexRgb): HexRgb {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return { r, g, b };
  }
  return fallback;
}

/**
 * Smooth multi-octave trigonometric flow field producing organic swirling bands
 * with zero per-frame object allocations.
 */
function sampleFlowField(nx: number, ny: number, t: number): number {
  const a = Math.sin(nx * 2.1 + t * 0.9) * Math.cos(ny * 1.9 - t * 0.6);
  const b = Math.sin((nx * 1.4 - ny * 1.7) + Math.cos(nx * 1.1 + t * 0.5) * 1.6);
  const c = Math.cos(Math.hypot(nx - 0.5, ny - 0.5) * 3.1 - t * 1.15) * 0.65;
  return (a + b + c + 2.65) / 5.3;
}

export const AsciiFlowField: React.FC<AsciiFlowFieldProps> = ({
  charset = ' .:-=+*#%@',
  cellSize = 15,
  speed = 1.0,
  noiseScale = 1.35,
  baseColor = '#495062',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  mouseRadius = 150,
  contrast = 1.25,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    const baseRgb = parseHex(baseColor, { r: 73, g: 80, b: 98 });
    const accentRgb = parseHex(accentColor, { r: 59, g: 130, b: 246 });
    const glyphs = charset.length >= 2 ? charset : ' .:-=+*#%@';

    let width = container.clientWidth || 640;
    let height = container.clientHeight || 360;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      energy: 0,
      inside: false,
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.inside = true;
      pointer.energy = 1;
    };

    const onPointerLeave = () => {
      pointer.inside = false;
    };

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let elapsed = 0;
    let lastTime = performance.now();

    const step = Math.max(10, Math.round(cellSize));
    const radius = Math.max(32, mouseRadius);
    const radiusSq = radius * radius;

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!document.hidden && !reducedMotion) {
        elapsed += dt * speed;
      }

      pointer.energy += ((pointer.inside ? 1 : 0) - pointer.energy) * 0.1;

      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);

      ctx.font = `500 ${Math.round(step * 0.78)}px "JetBrains Mono", "Cascadia Mono", Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const cols = Math.ceil(width / step);
      const rows = Math.ceil(height / step);
      const invW = 1 / Math.max(width, 1);
      const invH = 1 / Math.max(height, 1);
      const maxGlyphIdx = glyphs.length - 1;

      for (let row = 0; row < rows; row += 1) {
        const py = row * step + step * 0.5;
        const ny = py * invH * noiseScale * 2.2;

        for (let col = 0; col < cols; col += 1) {
          const px = col * step + step * 0.5;
          const nx = px * invW * noiseScale * 3.0;

          let value = sampleFlowField(nx, ny, elapsed);
          let pointerMix = 0;

          if (pointer.energy > 0.01) {
            const dx = px - pointer.x;
            const dy = py - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < radiusSq) {
              const dist = Math.sqrt(distSq);
              const falloff = (1 - dist / radius) * pointer.energy;
              const swirl = Math.sin(dist * 0.075 - elapsed * 4.5) * 0.28 + 0.36;
              value = Math.min(1, value + swirl * falloff);
              pointerMix = falloff;
            }
          }

          const shaped = Math.pow(Math.max(0, Math.min(1, value)), contrast);
          const charIndex = Math.min(maxGlyphIdx, Math.max(0, Math.floor(shaped * glyphs.length)));
          const ch = glyphs[charIndex];
          if (ch === ' ') continue;

          const accentMix = Math.min(1, Math.max(0, (shaped - 0.58) * 1.45 + pointerMix * 0.9));
          const r = Math.round(baseRgb.r + (accentRgb.r - baseRgb.r) * accentMix);
          const g = Math.round(baseRgb.g + (accentRgb.g - baseRgb.g) * accentMix);
          const b = Math.round(baseRgb.b + (accentRgb.b - baseRgb.b) * accentMix);
          const alpha = 0.25 + shaped * 0.58 + pointerMix * 0.17;

          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(1, alpha).toFixed(3)})`;
          ctx.fillText(ch, px, py);
        }
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [
    charset,
    cellSize,
    speed,
    noiseScale,
    baseColor,
    accentColor,
    backgroundColor,
    mouseRadius,
    contrast,
  ]);

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden ${className}`}
      style={{ backgroundColor }}
    >
      <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />
    </div>
  );
};
