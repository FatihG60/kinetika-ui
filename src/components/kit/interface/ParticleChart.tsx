import React, { useEffect, useRef, useState } from 'react';
import { Activity, Gauge, Radio } from 'lucide-react';

export type ParticleChartDatasetKey = 'Throughput' | 'Latency' | 'Bandwidth';

export interface ParticleChartProps {
  /** Initial dataset tab active on mount */
  initialDataset?: ParticleChartDatasetKey;
  /** Controls particle column lattice density (1 to 3) */
  particleDensity?: number;
  /** Hooke spring stiffness governing particle morph speed (0.04 to 0.2) */
  springStiffness?: number;
  /** Toggle smooth cubic-bezier trend contour overlay across column peaks */
  showTrendline?: boolean;
  /** Accent color for active columns, trend contour, and energized particles */
  accentColor?: string;
  /** Opaque canvas background fill color */
  backgroundColor?: string;
  /** Incrementing key to retrigger particle spring assembly */
  replayKey?: number;
  /** Optional outer container className */
  className?: string;
}

interface DatasetSeries {
  key: ParticleChartDatasetKey;
  unit: string;
  maxVal: number;
  headline: string;
  delta: string;
  values: number[];
}

const TIME_BUCKETS = [
  '00:00',
  '02:00',
  '04:00',
  '06:00',
  '08:00',
  '10:00',
  '12:00',
  '14:00',
  '16:00',
  '18:00',
  '20:00',
  '22:00',
];

const DATASETS: Record<ParticleChartDatasetKey, DatasetSeries> = {
  Throughput: {
    key: 'Throughput',
    unit: 'req/s',
    maxVal: 1500,
    headline: '1,360 req/s',
    delta: '+18.4%',
    values: [410, 560, 495, 720, 880, 815, 975, 1140, 1060, 1290, 1210, 1360],
  },
  Latency: {
    key: 'Latency',
    unit: 'ms',
    maxVal: 50,
    headline: '14 ms',
    delta: '-28.2%',
    values: [39, 35, 43, 30, 25, 32, 22, 19, 23, 17, 15, 14],
  },
  Bandwidth: {
    key: 'Bandwidth',
    unit: 'Mbps',
    maxVal: 1100,
    headline: '1,010 Mbps',
    delta: '+14.1%',
    values: [270, 325, 480, 635, 605, 725, 690, 850, 935, 810, 885, 1010],
  },
};

const DATASET_ORDER: ParticleChartDatasetKey[] = ['Throughput', 'Latency', 'Bandwidth'];

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

interface ChartParticle {
  x: number;
  y: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  colIdx: number;
  normY: number;
  seed: number;
}

interface ChartTarget {
  tx: number;
  ty: number;
  colIdx: number;
  normY: number;
}

interface ColumnLayout {
  centerX: number;
  barLeft: number;
  barWidth: number;
  barTop: number;
  barHeight: number;
  value: number;
}

function parseHexRgb(hex: string, fallback: HexRgb): HexRgb {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = Number.parseInt(clean[0] + clean[0], 16);
    const g = Number.parseInt(clean[1] + clean[1], 16);
    const b = Number.parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return { r, g, b };
  }
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return { r, g, b };
  }
  return fallback;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function pseudoHash(idx: number): number {
  const v = Math.sin(idx * 12.9898 + 4.1414) * 43758.5453;
  return v - Math.floor(v);
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function computeChartTargets(
  width: number,
  height: number,
  series: DatasetSeries,
  density: number,
): {
  targets: ChartTarget[];
  columns: ColumnLayout[];
  plotLeft: number;
  plotRight: number;
  plotTop: number;
  baselineY: number;
} {
  const plotLeft = 48;
  const plotRight = Math.max(plotLeft + 120, width - 20);
  const plotTop = 26;
  const baselineY = Math.max(plotTop + 80, height - 34);
  const plotW = plotRight - plotLeft;
  const plotH = baselineY - plotTop;
  const colCount = series.values.length;
  const slotW = plotW / colCount;
  const barWidth = Math.max(10, Math.min(44, slotW * 0.62));

  const columns: ColumnLayout[] = series.values.map((val, idx) => {
    const norm = Math.max(0.06, Math.min(1, val / series.maxVal));
    const barHeight = Math.max(10, norm * plotH);
    const barLeft = plotLeft + idx * slotW + (slotW - barWidth) * 0.5;
    const barTop = baselineY - barHeight;
    return {
      centerX: barLeft + barWidth * 0.5,
      barLeft,
      barWidth,
      barTop,
      barHeight,
      value: val,
    };
  });

  const subCols = Math.max(2, Math.round(2 + density * 2));
  const poolTarget = Math.max(colCount * subCols, Math.round(density * 280));
  const desiredTotalRows = Math.max(colCount, Math.floor(poolTarget / subCols));

  const totalBarH = columns.reduce((acc, c) => acc + c.barHeight, 0);
  const rawRows = columns.map((c) =>
    Math.max(1, Math.floor((c.barHeight / Math.max(1, totalBarH)) * desiredTotalRows)),
  );
  let rowSum = rawRows.reduce((acc, r) => acc + r, 0);

  // Distribute remaining rows to tallest columns so total target count stays exact
  const orderByHeight = columns
    .map((c, idx) => ({ idx, h: c.barHeight }))
    .sort((a, b) => b.h - a.h);
  let cursor = 0;
  while (rowSum < desiredTotalRows && orderByHeight.length > 0) {
    const targetCol = orderByHeight[cursor % orderByHeight.length].idx;
    rawRows[targetCol] += 1;
    rowSum += 1;
    cursor += 1;
  }

  const targets: ChartTarget[] = [];
  for (let c = 0; c < colCount; c += 1) {
    const col = columns[c];
    const rows = rawRows[c];
    const cellW = col.barWidth / subCols;
    const cellH = col.barHeight / rows;

    for (let r = 0; r < rows; r += 1) {
      const normY = rows > 1 ? r / (rows - 1) : 1;
      const ty = baselineY - (r + 0.5) * cellH;
      for (let sc = 0; sc < subCols; sc += 1) {
        const tx = col.barLeft + (sc + 0.5) * cellW;
        targets.push({ tx, ty, colIdx: c, normY });
      }
    }
  }

  return { targets, columns, plotLeft, plotRight, plotTop, baselineY };
}

export const ParticleChart: React.FC<ParticleChartProps> = ({
  initialDataset = 'Throughput',
  particleDensity = 2,
  springStiffness = 0.1,
  showTrendline = true,
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  replayKey = 0,
  className = '',
}) => {
  const [activeDataset, setActiveDataset] = useState<ParticleChartDatasetKey>(initialDataset);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const datasetRef = useRef<ParticleChartDatasetKey>(activeDataset);
  const densityRef = useRef<number>(particleDensity);
  const stiffnessRef = useRef<number>(springStiffness);
  const showTrendRef = useRef<boolean>(showTrendline);
  const accentRef = useRef<string>(accentColor);
  const bgRef = useRef<string>(backgroundColor);
  const retriggerFnRef = useRef<((scatter: boolean) => void) | null>(null);

  useEffect(() => {
    datasetRef.current = activeDataset;
    retriggerFnRef.current?.(false);
  }, [activeDataset]);

  useEffect(() => {
    densityRef.current = particleDensity;
    retriggerFnRef.current?.(false);
  }, [particleDensity]);

  useEffect(() => {
    stiffnessRef.current = springStiffness;
    showTrendRef.current = showTrendline;
    accentRef.current = accentColor;
    bgRef.current = backgroundColor;
  }, [springStiffness, showTrendline, accentColor, backgroundColor]);

  useEffect(() => {
    if (replayKey > 0) {
      retriggerFnRef.current?.(true);
    }
  }, [replayKey]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let hasMeasured = false;
    let reduced = prefersReducedMotion();

    let particles: ChartParticle[] = [];
    let columns: ColumnLayout[] = [];
    let trendY: number[] = [];
    let trendVy: number[] = [];
    let plotBounds = { left: 48, right: 400, top: 26, baselineY: 260 };

    const pointer = { x: -9999, y: -9999, active: false, hoverCol: -1 };

    const syncTargets = (scatter: boolean) => {
      if (width < 40 || height < 40) return;
      const series = DATASETS[datasetRef.current];
      const layout = computeChartTargets(width, height, series, densityRef.current);
      columns = layout.columns;
      plotBounds = {
        left: layout.plotLeft,
        right: layout.plotRight,
        top: layout.plotTop,
        baselineY: layout.baselineY,
      };

      if (trendY.length !== columns.length) {
        trendY = columns.map((c) => (scatter ? layout.baselineY : c.barTop));
        trendVy = columns.map(() => 0);
      }

      const targets = layout.targets;
      if (particles.length !== targets.length) {
        const nextParticles: ChartParticle[] = new Array(targets.length);
        for (let i = 0; i < targets.length; i += 1) {
          const t = targets[i];
          const prev = particles[i % Math.max(1, particles.length)];
          const h1 = pseudoHash(i * 3 + 1);
          const h2 = pseudoHash(i * 3 + 2);
          const spawnScatter = scatter && !reduced;
          nextParticles[i] = {
            x: spawnScatter
              ? t.tx + (h1 - 0.5) * 70
              : prev
                ? prev.x
                : t.tx,
            y: spawnScatter
              ? layout.baselineY - h2 * 40
              : prev
                ? prev.y
                : layout.baselineY,
            tx: t.tx,
            ty: t.ty,
            vx: spawnScatter ? (h1 - 0.5) * 4 : 0,
            vy: spawnScatter ? -(2 + h2 * 6) : 0,
            colIdx: t.colIdx,
            normY: t.normY,
            seed: h1,
          };
        }
        particles = nextParticles;
      } else {
        for (let i = 0; i < targets.length; i += 1) {
          const t = targets[i];
          const p = particles[i];
          p.tx = t.tx;
          p.ty = t.ty;
          p.colIdx = t.colIdx;
          p.normY = t.normY;
          if (scatter && !reduced) {
            const h1 = pseudoHash(i * 5 + 7);
            const h2 = pseudoHash(i * 5 + 11);
            p.x = t.tx + (h1 - 0.5) * 60;
            p.y = layout.baselineY - h2 * 28;
            p.vx = (h1 - 0.5) * 4.5;
            p.vy = -(2 + h2 * 5.5);
          } else if (!reduced) {
            p.vx += (p.seed - 0.5) * 1.4;
            p.vy -= 1.2 + p.seed * 1.6;
          } else {
            p.x = t.tx;
            p.y = t.ty;
            p.vx = 0;
            p.vy = 0;
          }
        }
      }
    };

    retriggerFnRef.current = syncTargets;

    const resizeCanvas = (w: number, h: number) => {
      if (w < 40 || h < 40) return;
      const isInitial = !hasMeasured;
      width = w;
      height = h;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      hasMeasured = true;
      syncTargets(isInitial);
    };

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.floor(entry.contentRect.width);
        const h = Math.floor(entry.contentRect.height);
        if (w >= 40 && h >= 40 && (w !== width || h !== height)) {
          resizeCanvas(w, h);
        }
      }
    });
    ro.observe(container);

    const initialRect = container.getBoundingClientRect();
    if (initialRect.width >= 40 && initialRect.height >= 40) {
      resizeCanvas(Math.floor(initialRect.width), Math.floor(initialRect.height));
    }

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const lx = clientX - rect.left;
      const ly = clientY - rect.top;
      if (!Number.isFinite(lx) || !Number.isFinite(ly)) return;
      pointer.x = lx;
      pointer.y = ly;
      pointer.active = true;

      let bestIdx = -1;
      let bestDist = Infinity;
      for (let i = 0; i < columns.length; i += 1) {
        const dist = Math.abs(lx - columns[i].centerX);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      pointer.hoverCol = lx >= plotBounds.left - 8 && lx <= plotBounds.right + 8 ? bestIdx : -1;
    };

    const onPointerMove = (e: PointerEvent) => updatePointer(e.clientX, e.clientY);
    const onPointerDown = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
      if (!reduced) {
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          if (p.colIdx === pointer.hoverCol) {
            p.vy -= 2.2 + p.seed * 2.4;
          }
        }
      }
    };
    const onPointerLeave = () => {
      pointer.active = false;
      pointer.hoverCol = -1;
    };

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointerleave', onPointerLeave);

    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onMotionChange = () => {
      reduced = prefersReducedMotion();
      if (reduced) {
        for (let i = 0; i < particles.length; i += 1) {
          particles[i].x = particles[i].tx;
          particles[i].y = particles[i].ty;
          particles[i].vx = 0;
          particles[i].vy = 0;
        }
        for (let c = 0; c < columns.length; c += 1) {
          trendY[c] = columns[c].barTop;
          trendVy[c] = 0;
        }
      }
    };
    mq?.addEventListener('change', onMotionChange);

    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (document.hidden) {
        rafId = 0;
        return;
      }

      if (!hasMeasured || width < 40 || height < 40) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const dt60 = dt * 60;
      const stiffness = Math.max(0.03, Math.min(0.28, stiffnessRef.current));
      const damping = Math.pow(0.8, dt60);
      const accentRgb = parseHexRgb(accentRef.current, { r: 59, g: 130, b: 246 });
      const series = DATASETS[datasetRef.current];

      ctx.fillStyle = bgRef.current;
      ctx.fillRect(0, 0, width, height);

      // Horizontal reference gridlines & Y-axis labels
      ctx.font = '500 10px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      const gridSteps = 4;
      for (let g = 0; g <= gridSteps; g += 1) {
        const frac = g / gridSteps;
        const gy = plotBounds.baselineY - frac * (plotBounds.baselineY - plotBounds.top);
        const val = Math.round(frac * series.maxVal);

        ctx.strokeStyle = g === 0 ? '#2A2F40' : '#171B26';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(plotBounds.left, Math.round(gy) + 0.5);
        ctx.lineTo(plotBounds.right, Math.round(gy) + 0.5);
        ctx.stroke();

        ctx.fillStyle = '#636875';
        ctx.fillText(String(val), plotBounds.left - 8, gy);
      }

      // Hovered column vertical guide band
      if (pointer.hoverCol >= 0 && pointer.hoverCol < columns.length) {
        const hCol = columns[pointer.hoverCol];
        ctx.fillStyle = 'rgba(236, 238, 242, 0.03)';
        ctx.fillRect(hCol.barLeft - 4, plotBounds.top, hCol.barWidth + 8, plotBounds.baselineY - plotBounds.top);

        ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.35)`;
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(hCol.centerX, plotBounds.top);
        ctx.lineTo(hCol.centerX, plotBounds.baselineY);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // X-axis bucket labels
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let c = 0; c < columns.length; c += 1) {
        const showTick = width >= 460 || c % 2 === 0;
        if (!showTick) continue;
        ctx.fillStyle = c === pointer.hoverCol ? '#ECEEF2' : '#636875';
        ctx.fillText(TIME_BUCKETS[c] ?? '', columns[c].centerX, plotBounds.baselineY + 10);
      }

      // Update particle springs & pointer wake
      const wakeRadius = 46;
      const wakeRadiusSq = wakeRadius * wakeRadius;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        if (!reduced) {
          p.vx += (p.tx - p.x) * stiffness * dt60;
          p.vy += (p.ty - p.y) * stiffness * dt60;

          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < wakeRadiusSq && dSq > 0.01) {
              const dist = Math.sqrt(dSq);
              const force = (1 - dist / wakeRadius) * 1.45 * dt60;
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            }
          }

          p.vx *= damping;
          p.vy *= damping;
          p.x += p.vx * dt60;
          p.y += p.vy * dt60;

          if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) {
            p.x = p.tx;
            p.y = p.ty;
            p.vx = 0;
            p.vy = 0;
          }
        }
      }

      // Draw lower-half muted particles and upper-crown accented particles in clean batches
      const dotRadius = densityRef.current >= 2.5 ? 1.55 : densityRef.current <= 1.5 ? 2.15 : 1.8;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const isHoveredCol = p.colIdx === pointer.hoverCol;
        const mix = Math.min(1, p.normY * 0.85 + (isHoveredCol ? 0.35 : 0));

        const cr = Math.round(99 + (accentRgb.r - 99) * mix);
        const cg = Math.round(104 + (accentRgb.g - 104) * mix);
        const cb = Math.round(117 + (accentRgb.b - 117) * mix);
        const alpha = isHoveredCol ? 0.96 : 0.42 + p.normY * 0.52;

        ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, isHoveredCol ? dotRadius * 1.16 : dotRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Update and render smooth trend contour across column peaks
      for (let c = 0; c < columns.length; c += 1) {
        const targetY = columns[c].barTop;
        if (reduced) {
          trendY[c] = targetY;
          trendVy[c] = 0;
        } else {
          trendVy[c] = (trendVy[c] + (targetY - trendY[c]) * stiffness * dt60) * damping;
          trendY[c] += trendVy[c] * dt60;
          if (!Number.isFinite(trendY[c])) {
            trendY[c] = targetY;
            trendVy[c] = 0;
          }
        }
      }

      if (showTrendRef.current && columns.length > 1) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(columns[0].centerX, trendY[0]);
        for (let c = 0; c < columns.length - 1; c += 1) {
          const x0 = columns[c].centerX;
          const y0 = trendY[c];
          const x1 = columns[c + 1].centerX;
          const y1 = trendY[c + 1];
          const midX = (x0 + x1) * 0.5;
          ctx.bezierCurveTo(midX, y0, midX, y1, x1, y1);
        }

        // Translucent fill under trend contour
        ctx.save();
        ctx.lineTo(columns[columns.length - 1].centerX, plotBounds.baselineY);
        ctx.lineTo(columns[0].centerX, plotBounds.baselineY);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, plotBounds.top, 0, plotBounds.baselineY);
        grad.addColorStop(0, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.16)`);
        grad.addColorStop(1, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.01)`);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();

        // Stroke trend curve
        ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.92)`;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Crisp vertex nodes
        for (let c = 0; c < columns.length; c += 1) {
          const isHover = c === pointer.hoverCol;
          ctx.fillStyle = bgRef.current;
          ctx.strokeStyle = isHover ? '#ECEEF2' : accentRef.current;
          ctx.lineWidth = isHover ? 2 : 1.5;
          ctx.beginPath();
          ctx.arc(columns[c].centerX, trendY[c], isHover ? 4 : 2.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Floating column tooltip inside canvas
      if (pointer.hoverCol >= 0 && pointer.hoverCol < columns.length) {
        const col = columns[pointer.hoverCol];
        const bucket = TIME_BUCKETS[pointer.hoverCol] ?? '';
        const textLabel = `${bucket}  ·  ${col.value.toLocaleString()} ${series.unit}`;
        ctx.font = '600 11px "JetBrains Mono", Consolas, monospace';
        const textW = ctx.measureText(textLabel).width;
        const boxW = textW + 18;
        const boxH = 26;
        const tipX = Math.max(plotBounds.left, Math.min(width - boxW - 10, col.centerX - boxW * 0.5));
        const tipY = Math.max(8, Math.min(plotBounds.baselineY - boxH - 8, col.barTop - boxH - 10));

        ctx.fillStyle = '#0F1117';
        ctx.strokeStyle = '#2A2F40';
        ctx.lineWidth = 1;
        drawRoundedRectPath(ctx, tipX, tipY, boxW, boxH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ECEEF2';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(textLabel, tipX + boxW * 0.5, tipY + boxH * 0.5);
      }

      rafId = requestAnimationFrame(render);
    };

    const startLoop = () => {
      if (rafId || document.hidden) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(render);
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };

    document.addEventListener('visibilitychange', onVisibility);
    mq?.addEventListener('change', onMotionChange);
    startLoop();

    return () => {
      stopLoop();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      mq?.removeEventListener('change', onMotionChange);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointerleave', onPointerLeave);
      retriggerFnRef.current = null;
    };
  }, []);

  const currentSeries = DATASETS[activeDataset];

  const renderDatasetIcon = (key: ParticleChartDatasetKey, isActive: boolean) => {
    const color = isActive ? accentColor : '#636875';
    if (key === 'Throughput') return <Activity className="h-3.5 w-3.5" style={{ color }} strokeWidth={1.5} />;
    if (key === 'Latency') return <Gauge className="h-3.5 w-3.5" style={{ color }} strokeWidth={1.5} />;
    return <Radio className="h-3.5 w-3.5" style={{ color }} strokeWidth={1.5} />;
  };

  return (
    <div
      className={`w-full overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl select-none ${className}`}
    >
      {/* Dataset Tab Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0F1117] px-3.5 py-2.5">
        <div role="tablist" aria-label="Telemetry chart datasets" className="flex items-center gap-1 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-1">
          {DATASET_ORDER.map((key) => {
            const isActive = activeDataset === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveDataset(key)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#161922] text-[#ECEEF2] border border-[#2A2F40]'
                    : 'border border-transparent text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                {renderDatasetIcon(key, isActive)}
                <span>{key}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
          <span className="text-[#9499A6]">{currentSeries.headline}</span>
          <span
            className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 text-[10px]"
            style={{ color: accentColor }}
          >
            {currentSeries.delta}
          </span>
        </div>
      </div>

      {/* High-DPI Canvas Plot */}
      <div
        ref={containerRef}
        aria-label={`${activeDataset} particle chart`}
        className="relative h-[300px] w-full"
        style={{ backgroundColor }}
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>
    </div>
  );
};
