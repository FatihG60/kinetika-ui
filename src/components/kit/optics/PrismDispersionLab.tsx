import React, { useEffect, useRef, useState } from 'react';
import { Eye, RotateCcw, Triangle } from 'lucide-react';

export interface PrismDispersionLabProps {
  /** Base refractive index (IOR) of the optical crown glass prism */
  ior?: number;
  /** Cauchy spectral dispersion spread between 400nm and 700nm */
  dispersion?: number;
  /** Incident collimated beam pitch angle in degrees */
  beamAngleDeg?: number;
  /** Render dashed surface normals and Snell incidence markers */
  showNormals?: boolean;
  /** Number of discrete spectral wavelength rays fanned across 400-700nm */
  rayCount?: number;
  /** Primary UI accent color for emitter handle and telemetry */
  accentColor?: string;
  /** Incrementing key to reset interactive prism rotation and beam aim */
  replayKey?: number;
  /** Optional wrapper className */
  className?: string;
}

interface Vec2 {
  x: number;
  y: number;
}

interface Edge {
  a: Vec2;
  b: Vec2;
  outwardNormal: Vec2;
}

interface RayHit {
  t: number;
  point: Vec2;
  outwardNormal: Vec2;
  edgeIndex: number;
}

interface TracedSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  alpha: number;
  width: number;
  isInternal: boolean;
}

interface NormalMarker {
  point: Vec2;
  normal: Vec2;
  color: string;
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

function normalize(v: Vec2): Vec2 {
  const len = Math.hypot(v.x, v.y);
  if (len <= 1e-8 || !Number.isFinite(len)) return { x: 1, y: 0 };
  return { x: v.x / len, y: v.y / len };
}

/**
 * Converts a visible optical wavelength in [400..700]nm into saturated sRGB bytes.
 */
function wavelengthToRgb(nm: number): [number, number, number] {
  const w = clamp(nm, 400, 700);
  let r = 0;
  let g = 0;
  let b = 0;

  if (w < 440) {
    r = -(w - 440) / (440 - 400);
    g = 0;
    b = 1;
  } else if (w < 490) {
    r = 0;
    g = (w - 440) / (490 - 440);
    b = 1;
  } else if (w < 510) {
    r = 0;
    g = 1;
    b = -(w - 510) / (510 - 490);
  } else if (w < 580) {
    r = (w - 510) / (580 - 510);
    g = 1;
    b = 0;
  } else if (w < 645) {
    r = 1;
    g = -(w - 645) / (645 - 580);
    b = 0;
  } else {
    r = 1;
    g = 0;
    b = 0;
  }

  let factor = 1;
  if (w < 420) {
    factor = 0.45 + 0.55 * ((w - 400) / 20);
  } else if (w > 665) {
    factor = 0.55 + 0.45 * ((700 - w) / 35);
  }

  const gamma = 0.82;
  const toByte = (c: number) =>
    c <= 0 ? 0 : Math.round(255 * Math.pow(clamp(c * factor, 0, 1), gamma));

  return [toByte(r), toByte(g), toByte(b)];
}

function buildPrismEdges(center: Vec2, radius: number, angleRad: number): {
  vertices: [Vec2, Vec2, Vec2];
  edges: [Edge, Edge, Edge];
} {
  // Equilateral triangle: apex pointing up when angleRad == 0
  const baseAngles = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6];
  const vertices: [Vec2, Vec2, Vec2] = [
    {
      x: center.x + Math.cos(baseAngles[0] + angleRad) * radius,
      y: center.y + Math.sin(baseAngles[0] + angleRad) * radius,
    },
    {
      x: center.x + Math.cos(baseAngles[1] + angleRad) * radius,
      y: center.y + Math.sin(baseAngles[1] + angleRad) * radius,
    },
    {
      x: center.x + Math.cos(baseAngles[2] + angleRad) * radius,
      y: center.y + Math.sin(baseAngles[2] + angleRad) * radius,
    },
  ];

  const makeEdge = (a: Vec2, b: Vec2): Edge => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.max(1e-6, Math.hypot(dx, dy));
    // Clockwise vertex ordering in screen Y-down coords gives outward normal (dy, -dx)
    let nx = dy / len;
    let ny = -dx / len;
    const midX = (a.x + b.x) * 0.5 - center.x;
    const midY = (a.y + b.y) * 0.5 - center.y;
    if (nx * midX + ny * midY < 0) {
      nx = -nx;
      ny = -ny;
    }
    return { a, b, outwardNormal: { x: nx, y: ny } };
  };

  return {
    vertices,
    edges: [
      makeEdge(vertices[0], vertices[1]),
      makeEdge(vertices[1], vertices[2]),
      makeEdge(vertices[2], vertices[0]),
    ],
  };
}

function intersectPrism(
  origin: Vec2,
  dir: Vec2,
  edges: Edge[],
  ignoreEdge: number,
): RayHit | null {
  let closest: RayHit | null = null;
  for (let i = 0; i < edges.length; i += 1) {
    if (i === ignoreEdge) continue;
    const e = edges[i];
    const ex = e.b.x - e.a.x;
    const ey = e.b.y - e.a.y;
    const denom = dir.x * ey - dir.y * ex;
    if (Math.abs(denom) < 1e-6) continue;

    const qpx = e.a.x - origin.x;
    const qpy = e.a.y - origin.y;
    const t = (qpx * ey - qpy * ex) / denom;
    const u = (qpx * dir.y - qpy * dir.x) / denom;

    if (t > 0.25 && u >= -1e-4 && u <= 1 + 1e-4) {
      if (!closest || t < closest.t) {
        closest = {
          t,
          point: { x: origin.x + dir.x * t, y: origin.y + dir.y * t },
          outwardNormal: e.outwardNormal,
          edgeIndex: i,
        };
      }
    }
  }
  return closest;
}

function intersectViewportBounds(origin: Vec2, dir: Vec2, width: number, height: number): Vec2 {
  let bestT = Math.max(width, height) * 1.5;
  if (dir.x > 1e-6) bestT = Math.min(bestT, (width - origin.x) / dir.x);
  else if (dir.x < -1e-6) bestT = Math.min(bestT, -origin.x / dir.x);
  if (dir.y > 1e-6) bestT = Math.min(bestT, (height - origin.y) / dir.y);
  else if (dir.y < -1e-6) bestT = Math.min(bestT, -origin.y / dir.y);
  bestT = Math.max(4, bestT);
  return { x: origin.x + dir.x * bestT, y: origin.y + dir.y * bestT };
}

function pointInTriangle(p: Vec2, v0: Vec2, v1: Vec2, v2: Vec2): boolean {
  const s = (v0.x - v2.x) * (p.y - v2.y) - (v0.y - v2.y) * (p.x - v2.x);
  const t = (v1.x - v0.x) * (p.y - v0.y) - (v1.y - v0.y) * (p.x - v0.x);
  if ((s < 0) !== (t < 0) && s !== 0 && t !== 0) return false;
  const d = (v2.x - v1.x) * (p.y - v1.y) - (v2.y - v1.y) * (p.x - v1.x);
  return d === 0 || (d < 0) === (s + t <= 0);
}

export const PrismDispersionLab: React.FC<PrismDispersionLabProps> = ({
  ior = 1.52,
  dispersion = 0.18,
  beamAngleDeg = -12,
  showNormals = true,
  rayCount = 11,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const telemetryRef = useRef<HTMLSpanElement | null>(null);

  const [localNormals, setLocalNormals] = useState<boolean>(showNormals);
  const [dragModeLabel, setDragModeLabel] = useState<string>('Drag prism to rotate · Drag emitter');

  useEffect(() => {
    setLocalNormals(showNormals);
  }, [showNormals]);

  const propsRef = useRef({
    ior,
    dispersion,
    beamAngleDeg,
    showNormals: localNormals,
    rayCount,
    accentColor,
  });

  propsRef.current = {
    ior: clamp(finiteOr(ior, 1.52), 1.15, 2.5),
    dispersion: clamp(finiteOr(dispersion, 0.18), 0.01, 0.5),
    beamAngleDeg: clamp(finiteOr(beamAngleDeg, -12), -45, 45),
    showNormals: localNormals,
    rayCount: Math.max(3, Math.min(25, Math.round(finiteOr(rayCount, 11)))),
    accentColor,
  };

  const simRef = useRef({
    prismAngleRad: 0,
    emitterYNorm: 0.45,
    beamOffsetDeg: 0,
    dragTarget: 'none' as 'none' | 'prism' | 'emitter',
    lastPtrX: 0,
    lastPtrY: 0,
    width: 640,
    height: 320,
  });

  const drawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    simRef.current.prismAngleRad = 0;
    simRef.current.emitterYNorm = 0.45;
    simRef.current.beamOffsetDeg = 0;
    drawRef.current?.();
  }, [replayKey]);

  useEffect(() => {
    drawRef.current?.();
  }, [ior, dispersion, beamAngleDeg, localNormals, rayCount, accentColor]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = Math.max(240, container.clientWidth || 640);
    let height = Math.max(200, container.clientHeight || 320);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(240, Math.floor(rect.width > 0 ? rect.width : container.clientWidth || 640));
      height = Math.max(200, Math.floor(rect.height > 0 ? rect.height : container.clientHeight || 320));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.floor(width * dpr);
      const ph = Math.floor(height * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      simRef.current.width = width;
      simRef.current.height = height;
    };

    const renderScene = () => {
      const cur = propsRef.current;
      const sim = simRef.current;
      const w = sim.width;
      const h = sim.height;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Optical dark stage background
      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, w, h);

      // Subtle optical bench dot matrix
      ctx.fillStyle = '#181C28';
      const pitch = 24;
      for (let gx = pitch; gx < w; gx += pitch) {
        for (let gy = pitch; gy < h; gy += pitch) {
          ctx.fillRect(gx - 0.75, gy - 0.75, 1.5, 1.5);
        }
      }

      const prismCenter: Vec2 = { x: w * 0.49, y: h * 0.54 };
      const prismRadius = Math.min(w * 0.22, h * 0.36);
      const { vertices, edges } = buildPrismEdges(
        prismCenter,
        prismRadius,
        sim.prismAngleRad,
      );

      const emitterOrigin: Vec2 = {
        x: Math.max(28, w * 0.07),
        y: clamp(sim.emitterYNorm * h, 30, h - 30),
      };
      const totalAngleDeg = clamp(cur.beamAngleDeg + sim.beamOffsetDeg, -55, 55);
      const totalAngleRad = (totalAngleDeg * Math.PI) / 180;
      const incidentDir = normalize({
        x: Math.cos(totalAngleRad),
        y: Math.sin(totalAngleRad),
      });

      // Trace white beam to entry face
      const firstHit = intersectPrism(emitterOrigin, incidentDir, edges, -1);
      const segments: TracedSegment[] = [];
      const normalMarkers: NormalMarker[] = [];
      let exitAngles: number[] = [];
      let tirCount = 0;

      if (firstHit) {
        segments.push({
          x1: emitterOrigin.x,
          y1: emitterOrigin.y,
          x2: firstHit.point.x,
          y2: firstHit.point.y,
          color: '#ECEEF2',
          alpha: 0.96,
          width: 3.2,
          isInternal: false,
        });

        // Partial Fresnel surface reflection at first glass boundary
        const nIn = firstHit.outwardNormal;
        const reflDot = dot(incidentDir, nIn);
        const reflDir = normalize({
          x: incidentDir.x - 2 * reflDot * nIn.x,
          y: incidentDir.y - 2 * reflDot * nIn.y,
        });
        const reflEnd = intersectViewportBounds(firstHit.point, reflDir, w, h);
        segments.push({
          x1: firstHit.point.x,
          y1: firstHit.point.y,
          x2: reflEnd.x,
          y2: reflEnd.y,
          color: '#94A3B8',
          alpha: 0.22,
          width: 1.4,
          isInternal: false,
        });

        if (cur.showNormals) {
          normalMarkers.push({
            point: firstHit.point,
            normal: nIn,
            color: '#9499A6',
          });
        }

        // Trace spectral bundle through the glass prism
        const count = cur.rayCount;
        for (let rIdx = 0; rIdx < count; rIdx += 1) {
          const u = count > 1 ? rIdx / (count - 1) : 0.5;
          const nm = 400 + u * 300;
          const [cr, cg, cb] = wavelengthToRgb(nm);
          const colorStr = `rgb(${cr}, ${cg}, ${cb})`;

          // Cauchy approximation: shorter wavelengths (400nm) bend stronger
          const nGlass = clamp(
            cur.ior + cur.dispersion * ((1 - u) - 0.5) * 0.9,
            1.05,
            2.95,
          );

          // Entry refraction (air -> glass)
          const etaEnter = 1.0 / nGlass;
          const nEnter =
            dot(incidentDir, firstHit.outwardNormal) < 0
              ? firstHit.outwardNormal
              : { x: -firstHit.outwardNormal.x, y: -firstHit.outwardNormal.y };
          const cosI = clamp(-dot(incidentDir, nEnter), -1, 1);
          const kEnter = 1 - etaEnter * etaEnter * (1 - cosI * cosI);
          if (kEnter < 0) continue;

          let rayOrigin = { ...firstHit.point };
          let rayDir = normalize({
            x: etaEnter * incidentDir.x + (etaEnter * cosI - Math.sqrt(kEnter)) * nEnter.x,
            y: etaEnter * incidentDir.y + (etaEnter * cosI - Math.sqrt(kEnter)) * nEnter.y,
          });
          let ignoreIdx = firstHit.edgeIndex;
          let inside = true;

          for (let bounce = 0; bounce < 4 && inside; bounce += 1) {
            const hit = intersectPrism(rayOrigin, rayDir, edges, ignoreIdx);
            if (!hit) {
              const endPt = intersectViewportBounds(rayOrigin, rayDir, w, h);
              segments.push({
                x1: rayOrigin.x,
                y1: rayOrigin.y,
                x2: endPt.x,
                y2: endPt.y,
                color: colorStr,
                alpha: 0.72,
                width: 1.9,
                isInternal: false,
              });
              break;
            }

            segments.push({
              x1: rayOrigin.x,
              y1: rayOrigin.y,
              x2: hit.point.x,
              y2: hit.point.y,
              color: colorStr,
              alpha: 0.52,
              width: 1.7,
              isInternal: true,
            });

            // Glass -> air exit check
            const nExit =
              dot(rayDir, hit.outwardNormal) > 0
                ? { x: -hit.outwardNormal.x, y: -hit.outwardNormal.y }
                : hit.outwardNormal;
            const cosExitI = clamp(-dot(rayDir, nExit), -1, 1);
            const etaExit = nGlass;
            const kExit = 1 - etaExit * etaExit * (1 - cosExitI * cosExitI);

            if (kExit < 0) {
              // Total internal reflection inside glass
              if (rIdx === Math.floor(count / 2)) {
                tirCount += 1;
              }
              const dDotN = dot(rayDir, nExit);
              rayDir = normalize({
                x: rayDir.x - 2 * dDotN * nExit.x,
                y: rayDir.y - 2 * dDotN * nExit.y,
              });
              rayOrigin = { ...hit.point };
              ignoreIdx = hit.edgeIndex;
            } else {
              const exitDir = normalize({
                x: etaExit * rayDir.x + (etaExit * cosExitI - Math.sqrt(kExit)) * nExit.x,
                y: etaExit * rayDir.y + (etaExit * cosExitI - Math.sqrt(kExit)) * nExit.y,
              });
              const endPt = intersectViewportBounds(hit.point, exitDir, w, h);
              segments.push({
                x1: hit.point.x,
                y1: hit.point.y,
                x2: endPt.x,
                y2: endPt.y,
                color: colorStr,
                alpha: 0.92,
                width: 2.2,
                isInternal: false,
              });

              exitAngles.push((Math.atan2(exitDir.y, exitDir.x) * 180) / Math.PI);

              if (cur.showNormals && (rIdx === 0 || rIdx === count - 1)) {
                normalMarkers.push({
                  point: hit.point,
                  normal: hit.outwardNormal,
                  color: colorStr,
                });
              }
              inside = false;
            }
          }
        }
      } else {
        const missEnd = intersectViewportBounds(emitterOrigin, incidentDir, w, h);
        segments.push({
          x1: emitterOrigin.x,
          y1: emitterOrigin.y,
          x2: missEnd.x,
          y2: missEnd.y,
          color: '#ECEEF2',
          alpha: 0.85,
          width: 2.8,
          isInternal: false,
        });
      }

      // Draw glass prism substrate fill before additive beams
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(vertices[0].x, vertices[0].y);
      ctx.lineTo(vertices[1].x, vertices[1].y);
      ctx.lineTo(vertices[2].x, vertices[2].y);
      ctx.closePath();

      const glassGrad = ctx.createLinearGradient(
        prismCenter.x - prismRadius,
        prismCenter.y - prismRadius,
        prismCenter.x + prismRadius,
        prismCenter.y + prismRadius,
      );
      glassGrad.addColorStop(0, 'rgba(148, 163, 184, 0.14)');
      glassGrad.addColorStop(0.5, 'rgba(59, 130, 246, 0.08)');
      glassGrad.addColorStop(1, 'rgba(15, 23, 42, 0.22)');
      ctx.fillStyle = glassGrad;
      ctx.fill();

      // Additive spectral rays
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let i = 0; i < segments.length; i += 1) {
        const seg = segments[i];
        ctx.save();
        ctx.strokeStyle = seg.color;
        ctx.globalAlpha = seg.alpha * 0.28;
        ctx.lineWidth = seg.width * 3.1;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();

        ctx.globalAlpha = seg.alpha;
        ctx.lineWidth = seg.width;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Crisp prism bezel outline and corner vertex markers
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(vertices[0].x, vertices[0].y);
      ctx.lineTo(vertices[1].x, vertices[1].y);
      ctx.lineTo(vertices[2].x, vertices[2].y);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(vertices[i].x, vertices[i].y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ECEEF2';
        ctx.fill();
      }
      ctx.restore();

      // Surface normal indicator lines
      if (cur.showNormals) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        for (let i = 0; i < normalMarkers.length; i += 1) {
          const m = normalMarkers[i];
          ctx.strokeStyle = m.color;
          ctx.globalAlpha = 0.65;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(m.point.x - m.normal.x * 26, m.point.y - m.normal.y * 26);
          ctx.lineTo(m.point.x + m.normal.x * 32, m.point.y + m.normal.y * 32);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Collimated beam emitter housing
      ctx.save();
      ctx.translate(emitterOrigin.x, emitterOrigin.y);
      ctx.rotate(totalAngleRad);
      ctx.fillStyle = '#161922';
      ctx.strokeStyle = cur.accentColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-16, -9, 24, 18, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ECEEF2';
      ctx.beginPath();
      ctx.arc(6, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Telemetry text update
      if (telemetryRef.current) {
        const spreadDeg =
          exitAngles.length >= 2
            ? Math.abs(exitAngles[exitAngles.length - 1] - exitAngles[0])
            : 0;
        const rotDeg = Math.round(((sim.prismAngleRad * 180) / Math.PI) % 360);
        const modeTag = tirCount > 0 ? `TIR x${tirCount}` : `Spread ${spreadDeg.toFixed(1)} deg`;
        telemetryRef.current.textContent = `IOR ${cur.ior.toFixed(2)} · Rot ${rotDeg} deg · ${modeTag}`;
      }
    };

    drawRef.current = renderScene;
    syncSize();
    renderScene();

    const ro = new ResizeObserver(() => {
      syncSize();
      renderScene();
    });
    ro.observe(container);

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const sim = simRef.current;

      const emitterX = Math.max(28, sim.width * 0.07);
      const emitterY = clamp(sim.emitterYNorm * sim.height, 30, sim.height - 30);
      const distEmitter = Math.hypot(px - emitterX, py - emitterY);

      const prismCenter: Vec2 = { x: sim.width * 0.49, y: sim.height * 0.54 };
      const prismRadius = Math.min(sim.width * 0.22, sim.height * 0.36);
      const { vertices } = buildPrismEdges(prismCenter, prismRadius * 1.15, sim.prismAngleRad);
      const insidePrism = pointInTriangle({ x: px, y: py }, vertices[0], vertices[1], vertices[2]);

      if (distEmitter <= 26 || px < sim.width * 0.24) {
        sim.dragTarget = 'emitter';
        setDragModeLabel('Aiming collimated emitter');
      } else if (insidePrism || Math.hypot(px - prismCenter.x, py - prismCenter.y) <= prismRadius * 1.15) {
        sim.dragTarget = 'prism';
        setDragModeLabel('Rotating crown glass prism');
      } else {
        sim.dragTarget = 'prism';
        setDragModeLabel('Rotating crown glass prism');
      }

      sim.lastPtrX = px;
      sim.lastPtrY = py;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic events
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const sim = simRef.current;
      if (sim.dragTarget === 'none') return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      if (!Number.isFinite(px) || !Number.isFinite(py)) return;

      if (sim.dragTarget === 'emitter') {
        sim.emitterYNorm = clamp(py / Math.max(1, sim.height), 0.1, 0.9);
        const dx = px - sim.lastPtrX;
        sim.beamOffsetDeg = clamp(sim.beamOffsetDeg + dx * 0.18, -32, 32);
      } else if (sim.dragTarget === 'prism') {
        const cx = sim.width * 0.49;
        const cy = sim.height * 0.54;
        const prevAng = Math.atan2(sim.lastPtrY - cy, sim.lastPtrX - cx);
        const nextAng = Math.atan2(py - cy, px - cx);
        let delta = nextAng - prevAng;
        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;
        sim.prismAngleRad += delta;
      }

      sim.lastPtrX = px;
      sim.lastPtrY = py;
      renderScene();
    };

    const onPointerUp = (e: PointerEvent) => {
      simRef.current.dragTarget = 'none';
      setDragModeLabel('Drag prism to rotate · Drag emitter');
      try {
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release error
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    return () => {
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  const handleReset = () => {
    simRef.current.prismAngleRad = 0;
    simRef.current.emitterYNorm = 0.45;
    simRef.current.beamOffsetDeg = 0;
    drawRef.current?.();
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Triangle className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.7} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Snell Spectral Prism
          </span>
        </div>
        <span
          ref={telemetryRef}
          className="font-mono text-[11px] tabular-nums text-[#9499A6]"
        >
          IOR {ior.toFixed(2)} · 400-700nm
        </span>
      </div>

      <div
        ref={containerRef}
        className="relative h-[280px] sm:h-[320px] w-full select-none overflow-hidden bg-[#0A0B0E]"
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full cursor-grab active:cursor-grabbing touch-none"
          aria-label="Interactive Snell law prism spectral raytracer"
        />
        <div className="pointer-events-none absolute right-3 bottom-2.5 font-mono text-[10px] text-[#636875]">
          {dragModeLabel}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
          {rayCount} Wavelength Rays · Cauchy Dispersion
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLocalNormals((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer"
            style={{
              borderColor: localNormals ? accentColor : '#2A2F40',
              backgroundColor: localNormals ? `${accentColor}22` : '#161922',
              color: localNormals ? '#ECEEF2' : '#9499A6',
            }}
          >
            <Eye className="h-3 w-3" strokeWidth={1.6} />
            <span>Normals</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
};
