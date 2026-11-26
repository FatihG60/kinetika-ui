import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Crosshair, Minus, Plus, RotateCcw, Shuffle, Zap } from 'lucide-react';

export type LaserBenchPreset = 'dual-bounce' | 'splitter-fork' | 'periscope';

export interface LaserMirrorBenchProps {
  /** Optical bench arrangement of mirrors, 50/50 splitter, and detectors */
  preset?: LaserBenchPreset;
  /** Coherent laser beam primary spectral color */
  beamColor?: string;
  /** Render incidence normal ticks and angular annotations */
  showAngles?: boolean;
  /** Render machined M6 optical breadboard grid holes */
  showGrid?: boolean;
  /** Incrementing key to restore preset mirror calibration */
  replayKey?: number;
  /** Optional wrapper className */
  className?: string;
}

interface Vec2 {
  x: number;
  y: number;
}

interface OpticalElement {
  id: string;
  kind: 'mirror' | 'splitter';
  label: string;
  x: number;
  y: number;
  angleDeg: number;
  length: number;
}

interface DetectorTarget {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
}

interface BenchConfig {
  emitter: { x: number; y: number; angleDeg: number };
  elements: OpticalElement[];
  detectors: DetectorTarget[];
}

interface BeamSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  power: number;
  depth: number;
}

interface AngleAnnotation {
  x: number;
  y: number;
  nx: number;
  ny: number;
  incidenceDeg: number;
}

interface DetectorReading {
  id: string;
  label: string;
  locked: boolean;
  powerPct: number;
  offsetPx: number;
}

const BENCH_W = 680;
const BENCH_H = 360;

const PRESET_CONFIGS: Record<LaserBenchPreset, BenchConfig> = {
  'dual-bounce': {
    emitter: { x: 56, y: 108, angleDeg: 0 },
    elements: [
      { id: 'M1', kind: 'mirror', label: 'M1', x: 220, y: 108, angleDeg: 45, length: 68 },
      { id: 'BS1', kind: 'splitter', label: 'BS 50/50', x: 220, y: 248, angleDeg: 45, length: 68 },
      { id: 'M2', kind: 'mirror', label: 'M2', x: 450, y: 248, angleDeg: -45, length: 68 },
    ],
    detectors: [
      { id: 'DET-A', label: 'DET-A', x: 450, y: 100, radius: 17 },
      { id: 'DET-B', label: 'DET-B', x: 220, y: 318, radius: 15 },
    ],
  },
  'splitter-fork': {
    emitter: { x: 56, y: 185, angleDeg: 0 },
    elements: [
      { id: 'BS1', kind: 'splitter', label: 'BS 50/50', x: 230, y: 185, angleDeg: -45, length: 70 },
      { id: 'M1', kind: 'mirror', label: 'M1', x: 465, y: 185, angleDeg: 45, length: 68 },
      { id: 'M2', kind: 'mirror', label: 'M2', x: 230, y: 78, angleDeg: -45, length: 68 },
    ],
    detectors: [
      { id: 'DET-A', label: 'DET-A', x: 465, y: 298, radius: 17 },
      { id: 'DET-B', label: 'DET-B', x: 585, y: 78, radius: 17 },
    ],
  },
  periscope: {
    emitter: { x: 56, y: 274, angleDeg: 0 },
    elements: [
      { id: 'M1', kind: 'mirror', label: 'M1', x: 175, y: 274, angleDeg: -45, length: 66 },
      { id: 'M2', kind: 'mirror', label: 'M2', x: 175, y: 94, angleDeg: -45, length: 66 },
      { id: 'BS1', kind: 'splitter', label: 'BS 50/50', x: 375, y: 94, angleDeg: 45, length: 66 },
      { id: 'M3', kind: 'mirror', label: 'M3', x: 550, y: 94, angleDeg: 45, length: 66 },
    ],
    detectors: [
      { id: 'DET-A', label: 'DET-A', x: 550, y: 274, radius: 17 },
      { id: 'DET-B', label: 'DET-B', x: 375, y: 274, radius: 15 },
    ],
  },
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalize(v: Vec2): Vec2 {
  const len = Math.hypot(v.x, v.y);
  if (len <= 1e-8 || !Number.isFinite(len)) return { x: 1, y: 0 };
  return { x: v.x / len, y: v.y / len };
}

function getElementGeometry(el: OpticalElement) {
  const rad = (el.angleDeg * Math.PI) / 180;
  const tx = Math.cos(rad);
  const ty = Math.sin(rad);
  const half = el.length * 0.5;
  return {
    a: { x: el.x - tx * half, y: el.y - ty * half },
    b: { x: el.x + tx * half, y: el.y + ty * half },
    normal: { x: -ty, y: tx },
  };
}

function raySegmentIntersect(
  origin: Vec2,
  dir: Vec2,
  a: Vec2,
  b: Vec2,
): { t: number; point: Vec2 } | null {
  const sx = b.x - a.x;
  const sy = b.y - a.y;
  const denom = dir.x * sy - dir.y * sx;
  if (Math.abs(denom) < 1e-6) return null;

  const qpx = a.x - origin.x;
  const qpy = a.y - origin.y;
  const t = (qpx * sy - qpy * sx) / denom;
  const u = (qpx * dir.y - qpy * dir.x) / denom;

  if (t > 1.2 && u >= -0.005 && u <= 1.005) {
    return {
      t,
      point: { x: origin.x + dir.x * t, y: origin.y + dir.y * t },
    };
  }
  return null;
}

function rayCircleIntersect(
  origin: Vec2,
  dir: Vec2,
  center: Vec2,
  radius: number,
): { t: number; point: Vec2; offsetPx: number } | null {
  const ocx = origin.x - center.x;
  const ocy = origin.y - center.y;
  const b = ocx * dir.x + ocy * dir.y;
  const c = ocx * ocx + ocy * ocy - radius * radius;
  const disc = b * b - c;
  if (disc < 0) return null;
  const t = -b - Math.sqrt(disc);
  if (t <= 1.2) return null;

  // Closest distance from ray line to detector center
  const closestT = Math.max(0, -(ocx * dir.x + ocy * dir.y));
  const cx = origin.x + dir.x * closestT;
  const cy = origin.y + dir.y * closestT;
  const offsetPx = Math.hypot(cx - center.x, cy - center.y);

  return {
    t,
    point: { x: origin.x + dir.x * t, y: origin.y + dir.y * t },
    offsetPx,
  };
}

function rayBoundsIntersect(origin: Vec2, dir: Vec2): Vec2 {
  let bestT = 1200;
  if (dir.x > 1e-6) bestT = Math.min(bestT, (BENCH_W - 10 - origin.x) / dir.x);
  else if (dir.x < -1e-6) bestT = Math.min(bestT, (10 - origin.x) / dir.x);
  if (dir.y > 1e-6) bestT = Math.min(bestT, (BENCH_H - 10 - origin.y) / dir.y);
  else if (dir.y < -1e-6) bestT = Math.min(bestT, (10 - origin.y) / dir.y);
  bestT = Math.max(4, bestT);
  return { x: origin.x + dir.x * bestT, y: origin.y + dir.y * bestT };
}

function traceBench(
  config: BenchConfig,
  elements: OpticalElement[],
): {
  segments: BeamSegment[];
  annotations: AngleAnnotation[];
  readings: DetectorReading[];
  totalPathMm: number;
} {
  const segments: BeamSegment[] = [];
  const annotations: AngleAnnotation[] = [];
  const detectorPower = new Map<string, { power: number; offsetPx: number }>();

  interface RayTask {
    origin: Vec2;
    dir: Vec2;
    power: number;
    depth: number;
    ignoreId: string | null;
  }

  const rad0 = (config.emitter.angleDeg * Math.PI) / 180;
  const queue: RayTask[] = [
    {
      origin: { x: config.emitter.x + 16, y: config.emitter.y },
      dir: normalize({ x: Math.cos(rad0), y: Math.sin(rad0) }),
      power: 1,
      depth: 0,
      ignoreId: null,
    },
  ];

  let totalPathPx = 0;

  while (queue.length > 0 && segments.length < 28) {
    const task = queue.shift();
    if (!task) break;
    if (task.depth > 7 || task.power < 0.08) continue;

    let bestT = Infinity;
    let bestPt: Vec2 | null = null;
    let hitElement: { el: OpticalElement; normal: Vec2 } | null = null;
    let hitDetector: { det: DetectorTarget; offsetPx: number } | null = null;

    for (let i = 0; i < elements.length; i += 1) {
      const el = elements[i];
      if (el.id === task.ignoreId) continue;
      const geom = getElementGeometry(el);
      const hit = raySegmentIntersect(task.origin, task.dir, geom.a, geom.b);
      if (hit && hit.t < bestT) {
        bestT = hit.t;
        bestPt = hit.point;
        hitElement = { el, normal: geom.normal };
        hitDetector = null;
      }
    }

    for (let i = 0; i < config.detectors.length; i += 1) {
      const det = config.detectors[i];
      const hit = rayCircleIntersect(task.origin, task.dir, { x: det.x, y: det.y }, det.radius);
      if (hit && hit.t < bestT) {
        bestT = hit.t;
        bestPt = hit.point;
        hitElement = null;
        hitDetector = { det, offsetPx: hit.offsetPx };
      }
    }

    if (!bestPt) {
      const endPt = rayBoundsIntersect(task.origin, task.dir);
      const len = Math.hypot(endPt.x - task.origin.x, endPt.y - task.origin.y);
      totalPathPx += len;
      segments.push({
        x1: task.origin.x,
        y1: task.origin.y,
        x2: endPt.x,
        y2: endPt.y,
        power: task.power,
        depth: task.depth,
      });
      continue;
    }

    totalPathPx += bestT;
    segments.push({
      x1: task.origin.x,
      y1: task.origin.y,
      x2: bestPt.x,
      y2: bestPt.y,
      power: task.power,
      depth: task.depth,
    });

    if (hitDetector) {
      const prev = detectorPower.get(hitDetector.det.id);
      const nextPower = (prev?.power ?? 0) + task.power;
      const nextOffset = prev ? Math.min(prev.offsetPx, hitDetector.offsetPx) : hitDetector.offsetPx;
      detectorPower.set(hitDetector.det.id, { power: nextPower, offsetPx: nextOffset });
      continue;
    }

    if (hitElement) {
      const { el, normal } = hitElement;
      const dDotN = task.dir.x * normal.x + task.dir.y * normal.y;
      const orientedNormal =
        dDotN < 0 ? normal : { x: -normal.x, y: -normal.y };
      const cosInc = clamp(-(task.dir.x * orientedNormal.x + task.dir.y * orientedNormal.y), 0, 1);
      const incidenceDeg = (Math.acos(cosInc) * 180) / Math.PI;

      annotations.push({
        x: bestPt.x,
        y: bestPt.y,
        nx: orientedNormal.x,
        ny: orientedNormal.y,
        incidenceDeg,
      });

      const reflDir = normalize({
        x: task.dir.x - 2 * dDotN * normal.x,
        y: task.dir.y - 2 * dDotN * normal.y,
      });

      if (el.kind === 'splitter') {
        queue.push({
          origin: bestPt,
          dir: reflDir,
          power: task.power * 0.5,
          depth: task.depth + 1,
          ignoreId: el.id,
        });
        queue.push({
          origin: bestPt,
          dir: task.dir,
          power: task.power * 0.5,
          depth: task.depth + 1,
          ignoreId: el.id,
        });
      } else {
        queue.push({
          origin: bestPt,
          dir: reflDir,
          power: task.power * 0.96,
          depth: task.depth + 1,
          ignoreId: el.id,
        });
      }
    }
  }

  const readings: DetectorReading[] = config.detectors.map((det) => {
    const rec = detectorPower.get(det.id);
    const powerPct = rec ? Math.min(100, Math.round(rec.power * 100)) : 0;
    return {
      id: det.id,
      label: det.label,
      locked: powerPct > 0,
      powerPct,
      offsetPx: rec ? rec.offsetPx : 99,
    };
  });

  return {
    segments,
    annotations,
    readings,
    totalPathMm: Math.round(totalPathPx * 0.5),
  };
}

export const LaserMirrorBench: React.FC<LaserMirrorBenchProps> = ({
  preset = 'dual-bounce',
  beamColor = '#3B82F6',
  showAngles = true,
  showGrid = true,
  replayKey = 0,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const glowFilterId = `laser-glow-${uid}`;
  const holesPatternId = `bench-holes-${uid}`;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [elements, setElements] = useState<OpticalElement[]>(() =>
    PRESET_CONFIGS[preset].elements.map((e) => ({ ...e })),
  );
  const [selectedId, setSelectedId] = useState<string>('M1');
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const dragRef = useRef<{
    elementId: string | null;
    startAngleDeg: number;
    startPtrAngleRad: number;
  }>({
    elementId: null,
    startAngleDeg: 0,
    startPtrAngleRad: 0,
  });

  useEffect(() => {
    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    setReducedMotion(Boolean(mq?.matches));
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq?.addEventListener('change', onChange);
    return () => mq?.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const cfg = PRESET_CONFIGS[preset] ?? PRESET_CONFIGS['dual-bounce'];
    setElements(cfg.elements.map((e) => ({ ...e })));
    setSelectedId(cfg.elements[0]?.id ?? 'M1');
  }, [preset, replayKey]);

  const config = PRESET_CONFIGS[preset] ?? PRESET_CONFIGS['dual-bounce'];

  const traced = useMemo(() => traceBench(config, elements), [config, elements]);
  const lockedCount = traced.readings.filter((r) => r.locked).length;
  const selectedEl = elements.find((e) => e.id === selectedId) ?? elements[0];

  const svgPointFromEvent = (clientX: number, clientY: number): Vec2 | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * BENCH_W,
      y: ((clientY - rect.top) / rect.height) * BENCH_H,
    };
  };

  const startRotate = (e: React.PointerEvent<SVGGElement>, el: OpticalElement) => {
    e.stopPropagation();
    const pt = svgPointFromEvent(e.clientX, e.clientY);
    if (!pt) return;
    setSelectedId(el.id);
    dragRef.current = {
      elementId: el.id,
      startAngleDeg: el.angleDeg,
      startPtrAngleRad: Math.atan2(pt.y - el.y, pt.x - el.x),
    };
    try {
      svgRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture error
    }
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag.elementId) return;
    const pt = svgPointFromEvent(e.clientX, e.clientY);
    if (!pt) return;
    const targetId = drag.elementId;
    const targetStartDeg = drag.startAngleDeg;
    const startRad = drag.startPtrAngleRad;

    setElements((prev) =>
      prev.map((el) => {
        if (el.id !== targetId) return el;
        const currRad = Math.atan2(pt.y - el.y, pt.x - el.x);
        let deltaRad = currRad - startRad;
        if (deltaRad > Math.PI) deltaRad -= Math.PI * 2;
        if (deltaRad < -Math.PI) deltaRad += Math.PI * 2;
        const nextDeg = Math.round(targetStartDeg + (deltaRad * 180) / Math.PI);
        const wrapped = ((nextDeg + 180) % 360 + 360) % 360 - 180;
        return { ...el, angleDeg: wrapped };
      }),
    );
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    dragRef.current.elementId = null;
    try {
      if (svgRef.current?.hasPointerCapture(e.pointerId)) {
        svgRef.current.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore capture release error
    }
  };

  const stepSelectedAngle = (deltaDeg: number) => {
    setElements((prev) =>
      prev.map((el) => {
        if (el.id !== selectedId) return el;
        const next = ((el.angleDeg + deltaDeg + 180) % 360 + 360) % 360 - 180;
        return { ...el, angleDeg: next };
      }),
    );
  };

  const handleDetune = () => {
    setElements((prev) =>
      prev.map((el, idx) => ({
        ...el,
        angleDeg: el.angleDeg + (idx % 2 === 0 ? 11 : -14),
      })),
    );
  };

  const handleReset = () => {
    setElements(config.elements.map((e) => ({ ...e })));
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Zap className="h-3.5 w-3.5" style={{ color: beamColor }} strokeWidth={1.7} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Laser Optical Bench
          </span>
        </div>

        <div className="flex items-center gap-2">
          {traced.readings.map((r) => (
            <span
              key={r.id}
              className="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10.5px] tabular-nums"
              style={{
                borderColor: r.locked ? '#22C55E66' : '#2A2F40',
                backgroundColor: r.locked ? '#22C55E14' : '#161922',
                color: r.locked ? '#4ADE80' : '#9499A6',
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: r.locked ? '#22C55E' : '#636875' }}
              />
              <span>
                {r.label} {r.locked ? `${r.powerPct}%` : 'MISS'}
              </span>
            </span>
          ))}
        </div>
      </div>

      <div className="relative w-full bg-[#0A0B0E] select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${BENCH_W} ${BENCH_H}`}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onPointerCancel={handleSvgPointerUp}
          className="block h-auto w-full touch-none"
          role="img"
          aria-label="Interactive SVG laser optical bench with mirrors and beam splitter"
        >
          <defs>
            <filter id={glowFilterId} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <pattern id={holesPatternId} width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="12" cy="12" r="1.15" fill="#1B2030" />
            </pattern>
          </defs>

          <rect x="0" y="0" width={BENCH_W} height={BENCH_H} fill="#0A0B0E" />
          {showGrid && <rect x="0" y="0" width={BENCH_W} height={BENCH_H} fill={`url(#${holesPatternId})`} />}

          {/* Bench border calibration ticks */}
          <rect
            x="10"
            y="10"
            width={BENCH_W - 20}
            height={BENCH_H - 20}
            rx="8"
            fill="none"
            stroke="#1A1E2B"
            strokeWidth="1"
          />

          {/* Laser Beam Segments */}
          <g filter={`url(#${glowFilterId})`}>
            {traced.segments.map((seg, idx) => (
              <g key={`beam-${idx}`}>
                <line
                  x1={seg.x1}
                  y1={seg.y1}
                  x2={seg.x2}
                  y2={seg.y2}
                  stroke={beamColor}
                  strokeOpacity={clamp(0.28 + seg.power * 0.45, 0.2, 0.85)}
                  strokeWidth={2.5 + seg.power * 3.5}
                  strokeLinecap="round"
                />
                <line
                  x1={seg.x1}
                  y1={seg.y1}
                  x2={seg.x2}
                  y2={seg.y2}
                  stroke="#ECEEF2"
                  strokeOpacity={clamp(0.35 + seg.power * 0.65, 0.25, 1)}
                  strokeWidth={1.1 + seg.power * 0.8}
                  strokeLinecap="round"
                />
                {!reducedMotion && (
                  <line
                    x1={seg.x1}
                    y1={seg.y1}
                    x2={seg.x2}
                    y2={seg.y2}
                    stroke="#FFFFFF"
                    strokeOpacity={0.55 * seg.power}
                    strokeWidth="1.4"
                    strokeDasharray="6 18"
                    strokeLinecap="round"
                  >
                    <animate
                      attributeName="stroke-dashoffset"
                      from="24"
                      to="0"
                      dur="0.75s"
                      repeatCount="indefinite"
                    />
                  </line>
                )}
              </g>
            ))}
          </g>

          {/* Incidence normal & angle annotations */}
          {showAngles &&
            traced.annotations.map((ann, idx) => (
              <g key={`ann-${idx}`} opacity="0.72">
                <line
                  x1={ann.x - ann.nx * 24}
                  y1={ann.y - ann.ny * 24}
                  x2={ann.x + ann.nx * 24}
                  y2={ann.y + ann.ny * 24}
                  stroke="#9499A6"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <text
                  x={ann.x + ann.nx * 26}
                  y={ann.y + ann.ny * 26 + 3}
                  fill="#9499A6"
                  fontSize="9.5"
                  fontFamily="ui-monospace, monospace"
                  textAnchor="middle"
                >
                  {Math.round(ann.incidenceDeg)}d
                </text>
              </g>
            ))}

          {/* Laser Diode Emitter Housing */}
          <g transform={`translate(${config.emitter.x}, ${config.emitter.y})`}>
            <rect
              x="-28"
              y="-14"
              width="44"
              height="28"
              rx="5"
              fill="#161922"
              stroke="#2A2F40"
              strokeWidth="1.5"
            />
            <rect x="-20" y="-6" width="14" height="12" rx="2" fill={beamColor} fillOpacity="0.25" />
            <circle cx="16" cy="0" r="3.5" fill={beamColor} />
            <text
              x="-6"
              y="-20"
              fill="#9499A6"
              fontSize="9.5"
              fontFamily="ui-monospace, monospace"
              textAnchor="middle"
            >
              635nm SRC
            </text>
          </g>

          {/* Photodetector Sensors */}
          {config.detectors.map((det) => {
            const reading = traced.readings.find((r) => r.id === det.id);
            const isLocked = Boolean(reading?.locked);
            const ringColor = isLocked ? '#22C55E' : '#636875';
            return (
              <g key={det.id} transform={`translate(${det.x}, ${det.y})`}>
                <circle
                  r={det.radius + 7}
                  fill="none"
                  stroke={ringColor}
                  strokeOpacity={isLocked ? 0.35 : 0.18}
                  strokeWidth="1.5"
                />
                <circle
                  r={det.radius}
                  fill={isLocked ? '#0E2417' : '#131620'}
                  stroke={ringColor}
                  strokeWidth="1.8"
                />
                <line
                  x1={-det.radius + 4}
                  y1="0"
                  x2={det.radius - 4}
                  y2="0"
                  stroke={ringColor}
                  strokeOpacity="0.55"
                  strokeWidth="1"
                />
                <line
                  x1="0"
                  y1={-det.radius + 4}
                  x2="0"
                  y2={det.radius - 4}
                  stroke={ringColor}
                  strokeOpacity="0.55"
                  strokeWidth="1"
                />
                <circle r="3.2" fill={isLocked ? '#4ADE80' : '#475569'} />
                <text
                  x="0"
                  y={det.radius + 17}
                  fill={isLocked ? '#4ADE80' : '#9499A6'}
                  fontSize="10"
                  fontFamily="ui-monospace, monospace"
                  textAnchor="middle"
                >
                  {det.label}
                </text>
              </g>
            );
          })}

          {/* Rotatable Mirrors & 50/50 Beam Splitters */}
          {elements.map((el) => {
            const selected = el.id === selectedId;
            const isSplitter = el.kind === 'splitter';
            const half = el.length * 0.5;
            return (
              <g
                key={el.id}
                transform={`translate(${el.x}, ${el.y})`}
                onPointerDown={(e) => startRotate(e, el)}
                className="cursor-grab active:cursor-grabbing"
              >
                {/* Invisible generous grab hit halo */}
                <circle r="38" fill="transparent" />

                {/* Selection / rotation ring */}
                <circle
                  r="30"
                  fill="none"
                  stroke={selected ? beamColor : '#2A2F40'}
                  strokeOpacity={selected ? 0.7 : 0.45}
                  strokeWidth={selected ? '1.3' : '1'}
                  strokeDasharray="3 4"
                />

                <g transform={`rotate(${el.angleDeg})`}>
                  {isSplitter ? (
                    <>
                      <rect
                        x={-half}
                        y="-4"
                        width={el.length}
                        height="8"
                        rx="2"
                        fill="rgba(96, 165, 250, 0.24)"
                        stroke="#93C5FD"
                        strokeWidth="1.4"
                      />
                      <line
                        x1={-half + 4}
                        y1="0"
                        x2={half - 4}
                        y2="0"
                        stroke="#ECEEF2"
                        strokeOpacity="0.7"
                        strokeDasharray="5 3"
                        strokeWidth="1.2"
                      />
                    </>
                  ) : (
                    <>
                      <rect
                        x={-half}
                        y="-4"
                        width={el.length}
                        height="8"
                        rx="2"
                        fill="#1E2230"
                        stroke="#475569"
                        strokeWidth="1.2"
                      />
                      <line
                        x1={-half + 2}
                        y1="-2.5"
                        x2={half - 2}
                        y2="-2.5"
                        stroke="#ECEEF2"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                    </>
                  )}

                  {/* End-cap rotation handles */}
                  <circle cx={-half} cy="0" r="3" fill={selected ? beamColor : '#636875'} />
                  <circle cx={half} cy="0" r="3" fill={selected ? beamColor : '#636875'} />
                </g>

                <circle r="3" fill="#0F1117" stroke="#9499A6" strokeWidth="1.2" />

                <text
                  x="0"
                  y="-35"
                  fill={selected ? '#ECEEF2' : '#9499A6'}
                  fontSize="9.5"
                  fontFamily="ui-monospace, monospace"
                  textAnchor="middle"
                >
                  {el.label} ({el.angleDeg}d)
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2 font-mono text-[10.5px] text-[#9499A6]">
          <Crosshair className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.6} />
          <span className="tabular-nums">
            Lock {lockedCount}/{traced.readings.length} · Path {traced.totalPathMm}mm
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {selectedEl && (
            <div className="flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10.5px] text-[#ECEEF2]">
              <span className="px-1 text-[#9499A6]">{selectedEl.id}</span>
              <button
                type="button"
                onClick={() => stepSelectedAngle(-1)}
                aria-label="Rotate selected element minus 1 degree"
                className="rounded p-0.5 text-[#9499A6] hover:bg-[#1E2230] hover:text-[#ECEEF2] cursor-pointer"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="w-10 text-center tabular-nums">{selectedEl.angleDeg}d</span>
              <button
                type="button"
                onClick={() => stepSelectedAngle(1)}
                aria-label="Rotate selected element plus 1 degree"
                className="rounded p-0.5 text-[#9499A6] hover:bg-[#1E2230] hover:text-[#ECEEF2] cursor-pointer"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleDetune}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <Shuffle className="h-3 w-3" strokeWidth={1.6} />
            <span>Detune</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            <span>Align</span>
          </button>
        </div>
      </div>
    </div>
  );
};
