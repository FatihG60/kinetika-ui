import React, { useEffect, useRef } from 'react';
import { Globe, Radio } from 'lucide-react';

export interface SignalMapProps {
  /** Speed multiplier for pulsing latency rings and traveling signal packets */
  pulseSpeed?: number;
  /** Number of active great-circle link tiers (1 = backbone, 2 = regional, 3 = full mesh) */
  arcDensity?: number;
  /** Toggle monospace region identifiers beside beacons */
  showLabels?: boolean;
  /** Color of the continental dot-matrix lattice */
  dotColor?: string;
  /** Accent color for beacons, pulsing sonar ripples, and signal arcs */
  accentColor?: string;
  /** Opaque canvas fill background color */
  backgroundColor?: string;
  /** Optional outer container className */
  className?: string;
}

interface RegionBeacon {
  id: 'us-east' | 'eu-central' | 'ap-tokyo' | 'sa-east' | 'eu-west' | 'us-west';
  city: string;
  lat: number;
  lon: number;
  rttMs: number;
  jitterMs: number;
  loadPct: number;
  phaseOffset: number;
}

const REGION_BEACONS: RegionBeacon[] = [
  {
    id: 'us-west',
    city: 'Oregon // PDX',
    lat: 43.2,
    lon: -120.5,
    rttMs: 24,
    jitterMs: 0.7,
    loadPct: 68,
    phaseOffset: 0.0,
  },
  {
    id: 'us-east',
    city: 'Virginia // IAD',
    lat: 38.9,
    lon: -77.4,
    rttMs: 14,
    jitterMs: 0.4,
    loadPct: 84,
    phaseOffset: 0.9,
  },
  {
    id: 'sa-east',
    city: 'Sao Paulo // GRU',
    lat: -23.5,
    lon: -46.6,
    rttMs: 62,
    jitterMs: 1.4,
    loadPct: 49,
    phaseOffset: 1.7,
  },
  {
    id: 'eu-west',
    city: 'London // LHR',
    lat: 51.5,
    lon: -0.4,
    rttMs: 18,
    jitterMs: 0.5,
    loadPct: 76,
    phaseOffset: 2.5,
  },
  {
    id: 'eu-central',
    city: 'Frankfurt // FRA',
    lat: 50.1,
    lon: 8.7,
    rttMs: 21,
    jitterMs: 0.6,
    loadPct: 81,
    phaseOffset: 3.3,
  },
  {
    id: 'ap-tokyo',
    city: 'Tokyo // NRT',
    lat: 35.7,
    lon: 139.2,
    rttMs: 46,
    jitterMs: 1.1,
    loadPct: 72,
    phaseOffset: 4.1,
  },
];

interface SignalRoute {
  from: RegionBeacon['id'];
  to: RegionBeacon['id'];
  tier: 1 | 2 | 3;
  speedScale: number;
}

const SIGNAL_ROUTES: SignalRoute[] = [
  { from: 'us-west', to: 'us-east', tier: 1, speedScale: 1.05 },
  { from: 'us-east', to: 'eu-west', tier: 1, speedScale: 0.92 },
  { from: 'eu-west', to: 'eu-central', tier: 1, speedScale: 1.35 },
  { from: 'eu-central', to: 'ap-tokyo', tier: 1, speedScale: 0.8 },
  { from: 'us-east', to: 'sa-east', tier: 1, speedScale: 0.95 },
  { from: 'us-west', to: 'sa-east', tier: 2, speedScale: 0.78 },
  { from: 'eu-central', to: 'sa-east', tier: 2, speedScale: 0.72 },
  { from: 'eu-west', to: 'ap-tokyo', tier: 2, speedScale: 0.84 },
  { from: 'us-east', to: 'ap-tokyo', tier: 3, speedScale: 0.68 },
  { from: 'us-west', to: 'eu-central', tier: 3, speedScale: 0.76 },
  { from: 'sa-east', to: 'ap-tokyo', tier: 3, speedScale: 0.64 },
];

// Clean-room continental outlines in (lon, lat) degrees
const LANDMASS_POLYGONS: [number, number][][] = [
  // North & Central America
  [
    [-166, 65],
    [-152, 71],
    [-132, 69],
    [-112, 72],
    [-94, 70],
    [-80, 63],
    [-64, 60],
    [-55, 52],
    [-66, 45],
    [-74, 41],
    [-81, 31],
    [-81, 25],
    [-89, 21],
    [-97, 26],
    [-97, 19],
    [-88, 15],
    [-83, 9],
    [-79, 9],
    [-85, 11],
    [-93, 15],
    [-105, 20],
    [-112, 24],
    [-117, 32],
    [-123.5, 38],
    [-125, 48],
    [-136, 58],
    [-150, 60],
    [-162, 58],
    [-166, 62],
  ],
  // Greenland
  [
    [-52, 60],
    [-56, 68],
    [-68, 76],
    [-42, 82],
    [-20, 81],
    [-18, 72],
    [-34, 66],
    [-44, 60],
  ],
  // South America
  [
    [-79, 9],
    [-72, 12],
    [-62, 10],
    [-50, 1],
    [-35, -6],
    [-38, -14],
    [-41, -22],
    [-48, -26],
    [-53, -34],
    [-62, -41],
    [-67, -53],
    [-72, -54],
    [-75, -46],
    [-72, -33],
    [-71, -18],
    [-81, -5],
    [-79, 2],
  ],
  // Great Britain & Ireland
  [
    [-8, 51],
    [-7, 58],
    [-1, 58],
    [2, 53],
    [1.5, 50.5],
    [-5, 50],
  ],
  // Continental Europe
  [
    [-9.5, 37],
    [-9.5, 43],
    [-2, 43.5],
    [-4, 48],
    [2, 51],
    [8, 54],
    [9, 58],
    [5, 61],
    [14, 68],
    [28, 71],
    [44, 68],
    [52, 66],
    [48, 52],
    [38, 46],
    [29, 41],
    [24, 38],
    [18, 40],
    [15, 38],
    [12, 43],
    [8, 44],
    [3, 43],
    [-1, 37],
    [-6, 36],
  ],
  // Africa
  [
    [-17, 15],
    [-16, 22],
    [-6, 36],
    [10, 37],
    [15, 32],
    [32, 31],
    [38, 22],
    [43, 12],
    [51, 12],
    [46, 2],
    [40, -10],
    [35, -24],
    [28, -33],
    [18, -35],
    [14, -22],
    [12, -10],
    [9, 4],
    [2, 6],
    [-8, 5],
    [-14, 10],
  ],
  // Eurasia / Asia Mainland
  [
    [38, 46],
    [48, 52],
    [52, 66],
    [68, 70],
    [95, 75],
    [128, 72],
    [162, 67],
    [174, 65],
    [164, 58],
    [156, 51],
    [142, 53],
    [136, 44],
    [129, 36],
    [126, 38],
    [122, 39],
    [122, 31],
    [116, 23],
    [108, 20],
    [109, 12],
    [103, 2],
    [99, 10],
    [96, 17],
    [88, 22],
    [80, 10],
    [77, 8],
    [72, 20],
    [66, 25],
    [56, 26],
    [51, 25],
    [48, 30],
    [56, 17],
    [44, 13],
    [36, 28],
    [35, 36],
    [27, 37],
    [29, 41],
  ],
  // Japan Archipelago
  [
    [129.5, 32],
    [136.5, 33],
    [141.5, 35.5],
    [145.5, 44],
    [140, 45],
    [138, 39],
    [134, 36],
    [129.5, 34],
  ],
  // Australia
  [
    [114, -22],
    [122, -17],
    [131, -12],
    [136, -12],
    [137, -15],
    [142, -11],
    [146, -18],
    [153, -27],
    [150, -37],
    [140, -38],
    [131, -32],
    [121, -34],
    [115, -34],
    [113, -27],
  ],
];

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

interface LandDot {
  x: number;
  y: number;
  seed: number;
}

interface ProjectedBeacon extends RegionBeacon {
  x: number;
  y: number;
}

interface ProjectedArc {
  from: RegionBeacon['id'];
  to: RegionBeacon['id'];
  tier: 1 | 2 | 3;
  speedScale: number;
  points: { x: number; y: number }[];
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

function pointInPolygon(lon: number, lat: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isLand(lon: number, lat: number): boolean {
  for (let p = 0; p < LANDMASS_POLYGONS.length; p += 1) {
    if (pointInPolygon(lon, lat, LANDMASS_POLYGONS[p])) return true;
  }
  return false;
}

interface MapViewport {
  left: number;
  top: number;
  width: number;
  height: number;
}

function computeMapViewport(canvasW: number, canvasH: number): MapViewport {
  const padX = Math.max(16, canvasW * 0.035);
  const padTop = 22;
  const padBottom = 28;
  const availW = Math.max(160, canvasW - padX * 2);
  const availH = Math.max(120, canvasH - padTop - padBottom);
  const targetRatio = 2.15;

  let drawW = availW;
  let drawH = drawW / targetRatio;
  if (drawH > availH) {
    drawH = availH;
    drawW = drawH * targetRatio;
  }
  return {
    left: (canvasW - drawW) * 0.5,
    top: padTop + (availH - drawH) * 0.5,
    width: drawW,
    height: drawH,
  };
}

function projectLonLat(lon: number, lat: number, vp: MapViewport): { x: number; y: number } {
  const u = (lon + 170) / 348;
  const v = (82 - lat) / 138;
  return {
    x: vp.left + u * vp.width,
    y: vp.top + v * vp.height,
  };
}

function unprojectToLonLat(x: number, y: number, vp: MapViewport): { lon: number; lat: number } {
  const u = (x - vp.left) / vp.width;
  const v = (y - vp.top) / vp.height;
  return {
    lon: u * 348 - 170,
    lat: 82 - v * 138,
  };
}

function buildGreatCirclePoints(
  a: RegionBeacon,
  b: RegionBeacon,
  vp: MapViewport,
  segments = 28,
): { x: number; y: number }[] {
  const deg2rad = Math.PI / 180;
  const rad2deg = 180 / Math.PI;

  const lat1 = a.lat * deg2rad;
  const lon1 = a.lon * deg2rad;
  const lat2 = b.lat * deg2rad;
  const lon2 = b.lon * deg2rad;

  const x1 = Math.cos(lat1) * Math.cos(lon1);
  const y1 = Math.cos(lat1) * Math.sin(lon1);
  const z1 = Math.sin(lat1);

  const x2 = Math.cos(lat2) * Math.cos(lon2);
  const y2 = Math.cos(lat2) * Math.sin(lon2);
  const z2 = Math.sin(lat2);

  const dot = Math.max(-0.9999, Math.min(0.9999, x1 * x2 + y1 * y2 + z1 * z2));
  const omega = Math.acos(dot);
  const sinOmega = Math.sin(omega);

  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    let vx: number;
    let vy: number;
    let vz: number;
    if (sinOmega < 1e-4) {
      vx = x1 + (x2 - x1) * t;
      vy = y1 + (y2 - y1) * t;
      vz = z1 + (z2 - z1) * t;
    } else {
      const k1 = Math.sin((1 - t) * omega) / sinOmega;
      const k2 = Math.sin(t * omega) / sinOmega;
      vx = k1 * x1 + k2 * x2;
      vy = k1 * y1 + k2 * y2;
      vz = k1 * z1 + k2 * z2;
    }

    const len = Math.hypot(vx, vy, vz) || 1;
    const lat = Math.asin(Math.max(-1, Math.min(1, vz / len))) * rad2deg;
    const lon = Math.atan2(vy, vx) * rad2deg;
    pts.push(projectLonLat(lon, lat, vp));
  }
  return pts;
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

export const SignalMap: React.FC<SignalMapProps> = ({
  pulseSpeed = 1.0,
  arcDensity = 2,
  showLabels = true,
  dotColor = '#636875',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const pulseSpeedRef = useRef<number>(pulseSpeed);
  const arcDensityRef = useRef<number>(arcDensity);
  const showLabelsRef = useRef<boolean>(showLabels);
  const dotColorRef = useRef<string>(dotColor);
  const accentColorRef = useRef<string>(accentColor);
  const bgColorRef = useRef<string>(backgroundColor);

  useEffect(() => {
    pulseSpeedRef.current = pulseSpeed;
    arcDensityRef.current = arcDensity;
    showLabelsRef.current = showLabels;
    dotColorRef.current = dotColor;
    accentColorRef.current = accentColor;
    bgColorRef.current = backgroundColor;
  }, [pulseSpeed, arcDensity, showLabels, dotColor, accentColor, backgroundColor]);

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

    let viewport: MapViewport = computeMapViewport(680, 320);
    let landDots: LandDot[] = [];
    let beacons: ProjectedBeacon[] = [];
    let arcs: ProjectedArc[] = [];

    const pointer = {
      x: -9999,
      y: -9999,
      hoveredId: null as RegionBeacon['id'] | null,
      pinnedId: null as RegionBeacon['id'] | null,
    };

    const rebuildMapGeometry = (w: number, h: number) => {
      if (w < 60 || h < 60) return;
      width = w;
      height = h;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      viewport = computeMapViewport(width, height);
      const step = width < 440 ? 6.5 : 8.2;
      const nextDots: LandDot[] = [];

      let rowIdx = 0;
      for (let py = viewport.top; py <= viewport.top + viewport.height; py += step) {
        const xOffset = rowIdx % 2 === 1 ? step * 0.5 : 0;
        for (let px = viewport.left + xOffset; px <= viewport.left + viewport.width; px += step) {
          const { lon, lat } = unprojectToLonLat(px, py, viewport);
          if (isLand(lon, lat)) {
            const seed = Math.abs(Math.sin(px * 0.13 + py * 0.27));
            nextDots.push({ x: px, y: py, seed });
          }
        }
        rowIdx += 1;
      }
      landDots = nextDots;

      const beaconMap = new Map<RegionBeacon['id'], ProjectedBeacon>();
      beacons = REGION_BEACONS.map((b) => {
        const pt = projectLonLat(b.lon, b.lat, viewport);
        const projected: ProjectedBeacon = { ...b, x: pt.x, y: pt.y };
        beaconMap.set(b.id, projected);
        return projected;
      });

      arcs = SIGNAL_ROUTES.map((route) => {
        const fromB = beaconMap.get(route.from);
        const toB = beaconMap.get(route.to);
        const points =
          fromB && toB ? buildGreatCirclePoints(fromB, toB, viewport, 28) : [];
        return { ...route, points };
      });

      hasMeasured = true;
    };

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.floor(entry.contentRect.width);
        const h = Math.floor(entry.contentRect.height);
        if (w >= 60 && h >= 60 && (w !== width || h !== height)) {
          rebuildMapGeometry(w, h);
        }
      }
    });
    ro.observe(container);

    const initialRect = container.getBoundingClientRect();
    if (initialRect.width >= 60 && initialRect.height >= 60) {
      rebuildMapGeometry(Math.floor(initialRect.width), Math.floor(initialRect.height));
    }

    const findNearestBeacon = (lx: number, ly: number): RegionBeacon['id'] | null => {
      let bestId: RegionBeacon['id'] | null = null;
      let bestDist = 28;
      for (let i = 0; i < beacons.length; i += 1) {
        const b = beacons[i];
        const dist = Math.hypot(lx - b.x, ly - b.y);
        if (dist < bestDist) {
          bestDist = dist;
          bestId = b.id;
        }
      }
      return bestId;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      if (!Number.isFinite(lx) || !Number.isFinite(ly)) return;
      pointer.x = lx;
      pointer.y = ly;
      pointer.hoveredId = findNearestBeacon(lx, ly);
      container.style.cursor = pointer.hoveredId ? 'pointer' : 'default';
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      if (!Number.isFinite(lx) || !Number.isFinite(ly)) return;
      const hit = findNearestBeacon(lx, ly);
      pointer.hoveredId = hit;
      pointer.pinnedId = hit === pointer.pinnedId ? null : hit;
    };

    const onPointerLeave = () => {
      pointer.hoveredId = null;
      container.style.cursor = 'default';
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
    };
    mq?.addEventListener('change', onMotionChange);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsedSec = 0;

    const render = (now: number) => {
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (document.hidden) {
        rafId = 0;
        return;
      }

      if (!hasMeasured || width < 60 || height < 60) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const speed = Math.max(0.2, Math.min(3, pulseSpeedRef.current));
      if (!reduced) {
        elapsedSec += dt * speed;
      }
      if (!Number.isFinite(elapsedSec)) elapsedSec = 0;

      const dotRgb = parseHexRgb(dotColorRef.current, { r: 99, g: 104, b: 117 });
      const accentRgb = parseHexRgb(accentColorRef.current, { r: 59, g: 130, b: 246 });
      const densityTier = Math.max(1, Math.min(3, Math.round(arcDensityRef.current)));
      const focusBeaconId = pointer.hoveredId ?? pointer.pinnedId;

      // Clear background
      ctx.fillStyle = bgColorRef.current;
      ctx.fillRect(0, 0, width, height);

      // Subtle latitude & longitude crosshair grid
      ctx.strokeStyle = 'rgba(30, 34, 48, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let g = 1; g <= 3; g += 1) {
        const gy = viewport.top + (viewport.height * g) / 4;
        ctx.moveTo(viewport.left, gy);
        ctx.lineTo(viewport.left + viewport.width, gy);
      }
      for (let g = 1; g <= 5; g += 1) {
        const gx = viewport.left + (viewport.width * g) / 6;
        ctx.moveTo(gx, viewport.top);
        ctx.lineTo(gx, viewport.top + viewport.height);
      }
      ctx.stroke();

      // Render continental dot matrix in batched fill
      ctx.fillStyle = `rgba(${dotRgb.r}, ${dotRgb.g}, ${dotRgb.b}, 0.44)`;
      ctx.beginPath();
      const dotR = width < 440 ? 1.15 : 1.35;
      for (let i = 0; i < landDots.length; i += 1) {
        const d = landDots[i];
        ctx.moveTo(d.x + dotR, d.y);
        ctx.arc(d.x, d.y, dotR, 0, Math.PI * 2);
      }
      ctx.fill();

      // Active great-circle signal arcs
      const activeArcs = arcs.filter((a) => a.tier <= densityTier);
      for (let i = 0; i < activeArcs.length; i += 1) {
        const arc = activeArcs[i];
        if (arc.points.length < 2) continue;

        const isFocusedArc =
          focusBeaconId !== null && (arc.from === focusBeaconId || arc.to === focusBeaconId);
        const arcAlpha = focusBeaconId === null ? 0.3 : isFocusedArc ? 0.85 : 0.12;

        ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${arcAlpha})`;
        ctx.lineWidth = isFocusedArc ? 1.75 : 1.15;
        ctx.beginPath();
        ctx.moveTo(arc.points[0].x, arc.points[0].y);
        for (let p = 1; p < arc.points.length; p += 1) {
          ctx.lineTo(arc.points[p].x, arc.points[p].y);
        }
        ctx.stroke();

        // Animated signal packet along great-circle path
        if (!reduced) {
          const progress = (elapsedSec * 0.42 * arc.speedScale + i * 0.27) % 1;
          const totalSeg = arc.points.length - 1;
          const exactIdx = progress * totalSeg;
          const idx0 = Math.floor(exactIdx);
          const idx1 = Math.min(totalSeg, idx0 + 1);
          const frac = exactIdx - idx0;

          const px = arc.points[idx0].x + (arc.points[idx1].x - arc.points[idx0].x) * frac;
          const py = arc.points[idx0].y + (arc.points[idx1].y - arc.points[idx0].y) * frac;

          // Tapered packet trail
          const trailStart = Math.max(0, exactIdx - 4);
          ctx.strokeStyle = `rgba(236, 238, 242, ${isFocusedArc ? 0.92 : 0.65})`;
          ctx.lineWidth = isFocusedArc ? 2.2 : 1.6;
          ctx.beginPath();
          for (let s = 0; s <= 4; s += 1) {
            const sample = trailStart + ((exactIdx - trailStart) * s) / 4;
            const si0 = Math.floor(sample);
            const si1 = Math.min(totalSeg, si0 + 1);
            const sf = sample - si0;
            const sx = arc.points[si0].x + (arc.points[si1].x - arc.points[si0].x) * sf;
            const sy = arc.points[si0].y + (arc.points[si1].y - arc.points[si0].y) * sf;
            if (s === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();

          ctx.fillStyle = '#ECEEF2';
          ctx.beginPath();
          ctx.arc(px, py, isFocusedArc ? 2.6 : 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw regional beacons & pulsing sonar rings
      for (let i = 0; i < beacons.length; i += 1) {
        const b = beacons[i];
        const isHovered = b.id === focusBeaconId;

        if (!reduced) {
          const ringPhase = (elapsedSec * 0.68 + b.phaseOffset * 0.24) % 1;
          const ringRadius = 5 + ringPhase * (isHovered ? 24 : 18);
          const ringAlpha = (1 - ringPhase) * (isHovered ? 0.65 : 0.42);
          ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${ringAlpha.toFixed(3)})`;
          ctx.lineWidth = isHovered ? 1.5 : 1.1;
          ctx.beginPath();
          ctx.arc(b.x, b.y, ringRadius, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Halo
        ctx.fillStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${isHovered ? 0.35 : 0.18})`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, isHovered ? 9 : 6.5, 0, Math.PI * 2);
        ctx.fill();

        // Core beacon node
        ctx.fillStyle = isHovered ? '#ECEEF2' : accentColorRef.current;
        ctx.strokeStyle = '#0A0B0E';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(b.x, b.y, isHovered ? 4.4 : 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Optional region label badge
        if (showLabelsRef.current) {
          ctx.font = '600 10px "JetBrains Mono", Consolas, monospace';
          const textW = ctx.measureText(b.id).width;
          const pillW = textW + 10;
          const pillH = 17;
          const offsetLeft = b.id === 'ap-tokyo' ? -(pillW + 9) : 9;
          const lx = Math.max(8, Math.min(width - pillW - 8, b.x + offsetLeft));
          const ly = Math.max(8, Math.min(height - pillH - 8, b.y - pillH * 0.5));

          ctx.fillStyle = isHovered ? '#161922' : 'rgba(15, 17, 23, 0.88)';
          ctx.strokeStyle = isHovered ? accentColorRef.current : '#2A2F40';
          ctx.lineWidth = 1;
          drawRoundedRectPath(ctx, lx, ly, pillW, pillH, 4);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isHovered ? '#ECEEF2' : '#9499A6';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.id, lx + pillW * 0.5, ly + pillH * 0.5 + 0.5);
        }
      }

      // Interactive hover latency tooltip
      if (focusBeaconId !== null) {
        const target = beacons.find((b) => b.id === focusBeaconId);
        if (target) {
          const connectedCount = activeArcs.filter(
            (a) => a.from === target.id || a.to === target.id,
          ).length;
          const liveRtt = reduced
            ? target.rttMs
            : Math.round(target.rttMs + Math.sin(elapsedSec * 2 + target.phaseOffset) * 1.4);

          const boxW = 186;
          const boxH = 66;
          let tipX = target.x + 14;
          if (tipX + boxW > width - 10) tipX = target.x - boxW - 14;
          tipX = Math.max(10, Math.min(width - boxW - 10, tipX));
          const tipY = Math.max(10, Math.min(height - boxH - 10, target.y - boxH - 10));

          ctx.fillStyle = '#0F1117';
          ctx.strokeStyle = '#2A2F40';
          ctx.lineWidth = 1;
          drawRoundedRectPath(ctx, tipX, tipY, boxW, boxH, 7);
          ctx.fill();
          ctx.stroke();

          // Accent top hairline
          ctx.fillStyle = accentColorRef.current;
          ctx.fillRect(tipX + 10, tipY, boxW - 20, 1.5);

          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.font = '600 11px "JetBrains Mono", Consolas, monospace';
          ctx.fillStyle = '#ECEEF2';
          ctx.fillText(target.id, tipX + 12, tipY + 10);

          ctx.textAlign = 'right';
          ctx.fillStyle = accentColorRef.current;
          ctx.fillText(`${liveRtt} ms RTT`, tipX + boxW - 12, tipY + 10);

          ctx.textAlign = 'left';
          ctx.font = '500 10px "JetBrains Mono", Consolas, monospace';
          ctx.fillStyle = '#9499A6';
          ctx.fillText(target.city, tipX + 12, tipY + 27);

          ctx.fillStyle = '#636875';
          ctx.fillText(
            `JIT ${target.jitterMs.toFixed(1)}ms · ${connectedCount} LINKS · ${target.loadPct}%`,
            tipX + 12,
            tipY + 44,
          );
        }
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
    };
  }, []);

  return (
    <div
      className={`w-full overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl select-none ${className}`}
    >
      {/* Telemetry Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0C0E14] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[#ECEEF2]">
            GLOBAL EDGE SIGNAL MAP
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[10.5px] tabular-nums text-[#9499A6]">
          <span className="inline-flex items-center gap-1.5">
            <Radio className="h-3 w-3 text-[#22C55E]" strokeWidth={1.5} />
            <span>6 POPS ONLINE</span>
          </span>
          <span className="hidden sm:inline text-[#636875]">MEAN RTT 30.8ms</span>
        </div>
      </div>

      {/* High-DPI Canvas World Map */}
      <div
        ref={containerRef}
        aria-label="Global dot-matrix regional latency telemetry map"
        className="relative h-[320px] sm:h-[340px] w-full"
        style={{ backgroundColor }}
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      {/* Footer Guide */}
      <div className="flex items-center justify-between border-t border-[#1E2230] bg-[#0C0E14] px-4 py-2 font-mono text-[10px] text-[#636875]">
        <span>GREAT-CIRCLE MESH // 6 REGIONS</span>
        <span>HOVER OR CLICK BEACON TO INSPECT RTT</span>
      </div>
    </div>
  );
};
