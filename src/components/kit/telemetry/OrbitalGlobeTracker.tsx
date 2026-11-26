import React, { useEffect, useRef, useState } from 'react';
import { Globe, Pause, Play, Radio, RotateCcw } from 'lucide-react';

export interface OrbitalGlobeTrackerProps {
  /** Auto-rotation angular speed multiplier (0.1 to 1.2) */
  spinSpeed?: number;
  /** Enables continuous orbital Earth rotation when idle */
  autoSpin?: boolean;
  /** Shows 30-degree latitude/longitude wireframe graticule grid */
  showGraticule?: boolean;
  /** Primary tracked satellite orbital inclination in degrees (20 to 80) */
  orbitInclinationDeg?: number;
  /** Primary orbital arc and telemetry highlight color */
  accentColor?: string;
  /** Incrementing key to reset orientation and orbital phase */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

interface GroundStation {
  code: string;
  name: string;
  latDeg: number;
  lonDeg: number;
}

interface OrbitSpec {
  id: string;
  inclOffsetDeg: number;
  raanDeg: number;
  speedRadPerSec: number;
  phaseOffset: number;
  color: string;
}

interface ProjectedPoint {
  x: number;
  y: number;
  z: number;
}

interface GlobeHudState {
  latDeg: number;
  lonDeg: number;
  linkedStations: string[];
  visibleStations: number;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const TWO_PI = Math.PI * 2;

const GROUND_STATIONS: GroundStation[] = [
  { code: 'KSC', name: 'Cape Canaveral', latDeg: 28.5, lonDeg: -80.6 },
  { code: 'SVL', name: 'Svalbard', latDeg: 78.2, lonDeg: 15.4 },
  { code: 'MAD', name: 'Madrid DSN', latDeg: 40.4, lonDeg: -4.2 },
  { code: 'CAN', name: 'Canberra DSN', latDeg: -35.4, lonDeg: 149.0 },
  { code: 'TKO', name: 'Tokyo Telemetry', latDeg: 35.7, lonDeg: 139.7 },
];

const ORBIT_SPECS: OrbitSpec[] = [
  {
    id: 'ISS-01',
    inclOffsetDeg: 0,
    raanDeg: 18,
    speedRadPerSec: 0.38,
    phaseOffset: 0.4,
    color: '#ECEEF2',
  },
  {
    id: 'LEO-K2',
    inclOffsetDeg: 22,
    raanDeg: 140,
    speedRadPerSec: 0.31,
    phaseOffset: 2.3,
    color: '#60A5FA',
  },
  {
    id: 'POLAR-7',
    inclOffsetDeg: -26,
    raanDeg: 255,
    speedRadPerSec: 0.25,
    phaseOffset: 4.1,
    color: '#22C55E',
  },
];

// Clean-room low-poly coastline loops [lat, lon]
const CONTINENT_LOOPS: Array<Array<[number, number]>> = [
  // North America
  [
    [68, -162], [70, -135], [62, -94], [54, -78], [46, -62], [32, -80], [25, -81],
    [29, -95], [19, -96], [10, -84], [15, -92], [23, -106], [32, -117], [48, -125], [60, -148],
  ],
  // Greenland
  [
    [60, -44], [68, -52], [78, -68], [82, -32], [72, -22], [63, -40],
  ],
  // South America
  [
    [11, -74], [9, -62], [-3, -50], [-8, -35], [-23, -42], [-38, -58], [-54, -68],
    [-44, -74], [-18, -71], [-4, -81], [6, -77],
  ],
  // Europe
  [
    [36, -9], [43, -9], [44, -2], [49, -4], [54, 8], [58, 6], [66, 14], [70, 28],
    [60, 30], [52, 24], [45, 29], [40, 24], [38, 15], [43, 12], [41, 2], [37, -5],
  ],
  // Africa
  [
    [35, -6], [37, 10], [31, 32], [20, 38], [11, 50], [-2, 41], [-15, 40], [-34, 24],
    [-33, 18], [-17, 12], [4, 9], [5, -8], [14, -17], [28, -13],
  ],
  // Asia
  [
    [41, 29], [46, 42], [58, 56], [70, 68], [74, 104], [70, 145], [65, 174], [54, 160],
    [42, 134], [34, 129], [30, 122], [21, 108], [12, 109], [3, 103], [14, 97], [22, 90],
    [8, 77], [23, 68], [26, 56], [13, 45], [29, 34], [36, 36],
  ],
  // Australia
  [
    [-12, 131], [-12, 142], [-20, 149], [-33, 152], [-38, 144], [-34, 135], [-32, 125],
    [-34, 115], [-22, 114], [-15, 124],
  ],
];

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function wrapLonRad(rad: number): number {
  let out = rad;
  while (out > Math.PI) out -= TWO_PI;
  while (out < -Math.PI) out += TWO_PI;
  return out;
}

function parseHexRgb(hex: string, fallback: HexRgb): HexRgb {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  }
  return fallback;
}

function projectSphere(
  latRad: number,
  lonRad: number,
  centerLatRad: number,
  centerLonRad: number,
  cx: number,
  cy: number,
  radius: number,
  scaleFactor = 1,
): ProjectedPoint {
  const cosLat = Math.cos(latRad);
  const sinLat = Math.sin(latRad);
  const dLon = lonRad - centerLonRad;

  const x1 = cosLat * Math.sin(dLon);
  const zHoriz = cosLat * Math.cos(dLon);
  const y2 = sinLat * Math.cos(centerLatRad) - zHoriz * Math.sin(centerLatRad);
  const z2 = sinLat * Math.sin(centerLatRad) + zHoriz * Math.cos(centerLatRad);

  return {
    x: cx + x1 * radius * scaleFactor,
    y: cy - y2 * radius * scaleFactor,
    z: z2,
  };
}

function greatCircleDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = lat2 - lat1;
  const dLon = lon2 - lon1;
  const a =
    Math.sin(dLat * 0.5) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon * 0.5) ** 2;
  return 2 * Math.asin(Math.min(1, Math.sqrt(Math.max(0, a)))) * RAD_TO_DEG;
}

export const OrbitalGlobeTracker: React.FC<OrbitalGlobeTrackerProps> = ({
  spinSpeed = 0.4,
  autoSpin = true,
  showGraticule = true,
  orbitInclinationDeg = 52,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [spinning, setSpinning] = useState<boolean>(autoSpin);
  const [dragging, setDragging] = useState<boolean>(false);
  const [hud, setHud] = useState<GlobeHudState>({
    latDeg: 22,
    lonDeg: -38,
    linkedStations: ['KSC'],
    visibleStations: 3,
  });

  useEffect(() => {
    setSpinning(autoSpin);
  }, [autoSpin]);

  const safeSpeed = clamp(spinSpeed, 0.1, 1.2);
  const safeInclDeg = clamp(orbitInclinationDeg, 20, 80);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const centerLatRef = useRef<number>(22 * DEG_TO_RAD);
  const centerLonRef = useRef<number>(-38 * DEG_TO_RAD);
  const velLatRef = useRef<number>(0);
  const velLonRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const simTimeRef = useRef<number>(0);
  const lastUiSyncRef = useRef<number>(0);

  const configRef = useRef<{
    spinSpeed: number;
    autoSpin: boolean;
    showGraticule: boolean;
    inclinationDeg: number;
    accentHex: string;
    accentRgb: HexRgb;
  }>({
    spinSpeed: safeSpeed,
    autoSpin: spinning,
    showGraticule,
    inclinationDeg: safeInclDeg,
    accentHex: accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  });

  useEffect(() => {
    configRef.current = {
      spinSpeed: safeSpeed,
      autoSpin: spinning,
      showGraticule,
      inclinationDeg: safeInclDeg,
      accentHex: accentColor,
      accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
    };
  }, [safeSpeed, spinning, showGraticule, safeInclDeg, accentColor]);

  useEffect(() => {
    centerLatRef.current = 22 * DEG_TO_RAD;
    centerLonRef.current = -38 * DEG_TO_RAD;
    velLatRef.current = 0;
    velLonRef.current = 0;
    simTimeRef.current = 0;
  }, [replayKey]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 560);
    let height = Math.max(1, container.clientHeight || 320);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncSize = () => {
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

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const drawSphericalSegments = (
      points: Array<[number, number]>,
      closed: boolean,
      cLat: number,
      cLon: number,
      cx: number,
      cy: number,
      radius: number,
      frontStyle: string,
      backStyle: string | null,
      lineWidth: number,
      scaleFactor = 1,
    ) => {
      const count = closed ? points.length : points.length - 1;
      for (let i = 0; i < count; i++) {
        const [latA, lonA] = points[i];
        const [latB, lonB] = points[(i + 1) % points.length];
        const pA = projectSphere(latA * DEG_TO_RAD, lonA * DEG_TO_RAD, cLat, cLon, cx, cy, radius, scaleFactor);
        const pB = projectSphere(latB * DEG_TO_RAD, lonB * DEG_TO_RAD, cLat, cLon, cx, cy, radius, scaleFactor);

        if (pA.z > 0 && pB.z > 0) {
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.lineTo(pB.x, pB.y);
          ctx.strokeStyle = frontStyle;
          ctx.lineWidth = lineWidth;
          ctx.stroke();
        } else if (pA.z <= 0 && pB.z <= 0) {
          if (backStyle) {
            ctx.beginPath();
            ctx.moveTo(pA.x, pA.y);
            ctx.lineTo(pB.x, pB.y);
            ctx.strokeStyle = backStyle;
            ctx.lineWidth = Math.max(0.8, lineWidth * 0.8);
            ctx.stroke();
          }
        } else {
          // Interpolate horizon crossing where z == 0
          const denom = pA.z - pB.z;
          const t = Math.abs(denom) > 1e-5 ? clamp(pA.z / denom, 0, 1) : 0.5;
          const hx = pA.x + (pB.x - pA.x) * t;
          const hy = pA.y + (pB.y - pA.y) * t;
          if (pA.z > 0) {
            ctx.beginPath();
            ctx.moveTo(pA.x, pA.y);
            ctx.lineTo(hx, hy);
            ctx.strokeStyle = frontStyle;
            ctx.lineWidth = lineWidth;
            ctx.stroke();
            if (backStyle) {
              ctx.beginPath();
              ctx.moveTo(hx, hy);
              ctx.lineTo(pB.x, pB.y);
              ctx.strokeStyle = backStyle;
              ctx.lineWidth = Math.max(0.8, lineWidth * 0.8);
              ctx.stroke();
            }
          } else {
            ctx.beginPath();
            ctx.moveTo(hx, hy);
            ctx.lineTo(pB.x, pB.y);
            ctx.strokeStyle = frontStyle;
            ctx.lineWidth = lineWidth;
            ctx.stroke();
            if (backStyle) {
              ctx.beginPath();
              ctx.moveTo(pA.x, pA.y);
              ctx.lineTo(hx, hy);
              ctx.strokeStyle = backStyle;
              ctx.lineWidth = Math.max(0.8, lineWidth * 0.8);
              ctx.stroke();
            }
          }
        }
      }
    };

    const renderFrame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const cfg = configRef.current;
      const reduced = Boolean(reducedMotionMq?.matches);
      const { r, g, b } = cfg.accentRgb;

      if (!reduced) {
        simTimeRef.current += dt;
        if (!isDraggingRef.current) {
          centerLonRef.current = wrapLonRad(centerLonRef.current + velLonRef.current * dt);
          centerLatRef.current = clamp(centerLatRef.current + velLatRef.current * dt, -1.25, 1.25);
          velLonRef.current *= Math.pow(0.06, dt);
          velLatRef.current *= Math.pow(0.06, dt);

          if (cfg.autoSpin) {
            centerLonRef.current = wrapLonRad(centerLonRef.current + cfg.spinSpeed * 0.42 * dt);
          }
        }
      }

      const cLat = centerLatRef.current;
      const cLon = centerLonRef.current;
      const t = simTimeRef.current;

      const cx = width * 0.5;
      const cy = height * 0.5;
      const radius = Math.max(66, Math.min(width, height) * 0.43 - 10);

      // Deep space backdrop
      ctx.fillStyle = '#07090D';
      ctx.fillRect(0, 0, width, height);

      // Atmospheric outer limb aura
      const limbGlow = ctx.createRadialGradient(cx, cy, radius * 0.78, cx, cy, radius * 1.24);
      limbGlow.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.14)`);
      limbGlow.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.04)`);
      limbGlow.addColorStop(1, 'rgba(7, 9, 13, 0)');
      ctx.fillStyle = limbGlow;
      ctx.fillRect(0, 0, width, height);

      // Subtle planet sphere shading
      const sphereGrad = ctx.createRadialGradient(
        cx - radius * 0.3,
        cy - radius * 0.3,
        radius * 0.12,
        cx,
        cy,
        radius,
      );
      sphereGrad.addColorStop(0, '#131A29');
      sphereGrad.addColorStop(0.68, '#0B0F18');
      sphereGrad.addColorStop(1, '#07090E');
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, TWO_PI);
      ctx.fillStyle = sphereGrad;
      ctx.fill();

      // Graticule parallels & meridians
      if (cfg.showGraticule) {
        for (let lat = -60; lat <= 60; lat += 30) {
          const pts: Array<[number, number]> = [];
          for (let lon = -180; lon <= 180; lon += 10) {
            pts.push([lat, lon]);
          }
          const isEq = lat === 0;
          drawSphericalSegments(
            pts,
            false,
            cLat,
            cLon,
            cx,
            cy,
            radius,
            isEq ? 'rgba(59, 130, 246, 0.28)' : 'rgba(30, 34, 48, 0.85)',
            null,
            isEq ? 1.1 : 0.85,
          );
        }

        for (let lon = -180; lon < 180; lon += 30) {
          const pts: Array<[number, number]> = [];
          for (let lat = -80; lat <= 80; lat += 10) {
            pts.push([lat, lon]);
          }
          drawSphericalSegments(
            pts,
            false,
            cLat,
            cLon,
            cx,
            cy,
            radius,
            lon === 0 ? 'rgba(59, 130, 246, 0.28)' : 'rgba(30, 34, 48, 0.85)',
            null,
            lon === 0 ? 1.1 : 0.85,
          );
        }
      }

      // Stylized wireframe continents
      for (let i = 0; i < CONTINENT_LOOPS.length; i++) {
        drawSphericalSegments(
          CONTINENT_LOOPS[i],
          true,
          cLat,
          cLon,
          cx,
          cy,
          radius,
          'rgba(148, 153, 166, 0.56)',
          'rgba(42, 47, 64, 0.16)',
          1.15,
        );
      }

      // Sphere outer horizon ring
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, TWO_PI);
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Compute satellite positions & draw great-circle orbital ground tracks
      const satCoords: Array<{
        id: string;
        latRad: number;
        lonRad: number;
        proj: ProjectedPoint;
        color: string;
      }> = [];

      for (let o = 0; o < ORBIT_SPECS.length; o++) {
        const spec = ORBIT_SPECS[o];
        const inclRad = clamp(cfg.inclinationDeg + spec.inclOffsetDeg, 12, 86) * DEG_TO_RAD;
        const raanRad = spec.raanDeg * DEG_TO_RAD;
        const orbitColor = o === 0 ? cfg.accentHex : spec.color;

        const trackPts: Array<[number, number]> = [];
        const samples = 72;
        for (let s = 0; s <= samples; s++) {
          const u = (s / samples) * TWO_PI;
          const oLat = Math.asin(Math.sin(inclRad) * Math.sin(u));
          const oLon = raanRad + Math.atan2(Math.cos(inclRad) * Math.sin(u), Math.cos(u));
          trackPts.push([oLat * RAD_TO_DEG, oLon * RAD_TO_DEG]);
        }

        // Ground track on Earth surface
        drawSphericalSegments(
          trackPts,
          false,
          cLat,
          cLon,
          cx,
          cy,
          radius,
          o === 0 ? `rgba(${r}, ${g}, ${b}, 0.78)` : `${orbitColor}77`,
          'rgba(42, 47, 64, 0.22)',
          o === 0 ? 1.45 : 1.05,
        );

        // Live satellite position elevated slightly above surface
        const uSat = spec.phaseOffset + t * spec.speedRadPerSec;
        const satLat = Math.asin(Math.sin(inclRad) * Math.sin(uSat));
        const satLon = wrapLonRad(raanRad + Math.atan2(Math.cos(inclRad) * Math.sin(uSat), Math.cos(uSat)));
        const satProj = projectSphere(satLat, satLon, cLat, cLon, cx, cy, radius, 1.07);
        satCoords.push({
          id: spec.id,
          latRad: satLat,
          lonRad: satLon,
          proj: satProj,
          color: orbitColor,
        });
      }

      // Draw Ground Station Beacons + RF Downlinks
      const linkedStations: string[] = [];
      let visibleStations = 0;

      for (let i = 0; i < GROUND_STATIONS.length; i++) {
        const st = GROUND_STATIONS[i];
        const stLat = st.latDeg * DEG_TO_RAD;
        const stLon = st.lonDeg * DEG_TO_RAD;
        const stProj = projectSphere(stLat, stLon, cLat, cLon, cx, cy, radius, 1);

        if (stProj.z <= 0.04) continue;
        visibleStations += 1;

        // Check line-of-sight RF link with any visible satellite within 42 deg great-circle
        let linkedSat: (typeof satCoords)[number] | null = null;
        let bestDist = 42;
        for (let s = 0; s < satCoords.length; s++) {
          const sat = satCoords[s];
          if (sat.proj.z <= 0) continue;
          const gc = greatCircleDeg(stLat, stLon, sat.latRad, sat.lonRad);
          if (gc < bestDist) {
            bestDist = gc;
            linkedSat = sat;
          }
        }

        if (linkedSat) {
          linkedStations.push(st.code);
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(stProj.x, stProj.y);
          ctx.lineTo(linkedSat.proj.x, linkedSat.proj.y);
          ctx.strokeStyle = 'rgba(34, 197, 94, 0.78)';
          ctx.lineWidth = 1.25;
          ctx.stroke();
          ctx.restore();
        }

        const pulsePhase = reduced ? 0.35 : (t * 0.9 + i * 0.23) % 1;
        const pulseR = 4 + pulsePhase * 11;
        const pulseAlpha = (1 - pulsePhase) * 0.65;

        ctx.beginPath();
        ctx.arc(stProj.x, stProj.y, pulseR, 0, TWO_PI);
        ctx.strokeStyle = linkedSat
          ? `rgba(34, 197, 94, ${pulseAlpha.toFixed(3)})`
          : `rgba(${r}, ${g}, ${b}, ${pulseAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(stProj.x, stProj.y, 2.8, 0, TWO_PI);
        ctx.fillStyle = linkedSat ? '#22C55E' : '#ECEEF2';
        ctx.fill();

        ctx.font = '9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = linkedSat ? '#22C55E' : '#9499A6';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(st.code, stProj.x + 6, stProj.y - 4);
      }

      // Draw Visible Satellites on top
      for (let s = 0; s < satCoords.length; s++) {
        const sat = satCoords[s];
        if (sat.proj.z <= -0.05) continue;
        const { x, y } = sat.proj;

        // Diamond marker
        ctx.beginPath();
        ctx.moveTo(x, y - 4.5);
        ctx.lineTo(x + 4.5, y);
        ctx.lineTo(x, y + 4.5);
        ctx.lineTo(x - 4.5, y);
        ctx.closePath();
        ctx.fillStyle = sat.color;
        ctx.fill();
        ctx.strokeStyle = '#07090D';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.font = '9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#ECEEF2';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(sat.id, x + 7, y);
      }

      // Throttled HUD sync
      if (now - lastUiSyncRef.current > 110) {
        lastUiSyncRef.current = now;
        setHud({
          latDeg: Math.round(cLat * RAD_TO_DEG),
          lonDeg: Math.round(cLon * RAD_TO_DEG),
          linkedStations,
          visibleStations,
        });
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    isDraggingRef.current = true;
    velLatRef.current = 0;
    velLonRef.current = 0;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };

    const dLon = -dx * 0.0075;
    const dLat = dy * 0.0075;
    centerLonRef.current = wrapLonRad(centerLonRef.current + dLon);
    centerLatRef.current = clamp(centerLatRef.current + dLat, -1.25, 1.25);
    velLonRef.current = dLon * 18;
    velLatRef.current = dLat * 18;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    isDraggingRef.current = false;
    setDragging(false);
  };

  const handleResetView = () => {
    centerLatRef.current = 22 * DEG_TO_RAD;
    centerLonRef.current = -38 * DEG_TO_RAD;
    velLatRef.current = 0;
    velLonRef.current = 0;
  };

  const latLabel = `${Math.abs(hud.latDeg)}°${hud.latDeg >= 0 ? 'N' : 'S'}`;
  const lonLabel = `${Math.abs(hud.lonDeg)}°${hud.lonDeg >= 0 ? 'E' : 'W'}`;

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Globe className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Orbital Ground-Track // Orthographic 3D
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-[#9499A6]">
          <span>
            CTR {latLabel} {lonLabel}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#ECEEF2]">
            <Radio
              className="h-3 w-3"
              style={{ color: hud.linkedStations.length > 0 ? '#22C55E' : '#636875' }}
              strokeWidth={1.5}
            />
            {hud.linkedStations.length > 0
              ? `LINK: ${hud.linkedStations.join('/')}`
              : 'SCANNING LOS'}
          </span>
        </div>
      </div>

      {/* Orthographic Globe Canvas */}
      <div ref={containerRef} className="relative h-[300px] sm:h-[330px] w-full bg-[#07090D] select-none">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`block h-full w-full touch-none ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          aria-label="Interactive orthographic 3D Earth orbital tracker"
        />

        <div className="pointer-events-none absolute top-3 left-3 rounded border border-[#1E2230] bg-[#0F1117]/85 px-2.5 py-1.5 font-mono text-[10px]">
          <div className="text-[#9499A6]">ACTIVE CONSTELLATION</div>
          <div className="mt-0.5 tabular-nums text-[#ECEEF2]">
            3 LEO/POLAR PLANES · {safeInclDeg}° INCL
          </div>
          <div className="mt-0.5 text-[9.5px] text-[#636875]">
            {hud.visibleStations} DSN STATIONS IN HEMISPHERE
          </div>
        </div>

        <div className="pointer-events-none absolute right-3 bottom-2.5 font-mono text-[9.5px] text-[#636875]">
          DRAG GLOBE TO ROTATE LAT / LON
        </div>
      </div>

      {/* Bottom Controls Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-3 font-mono text-[10.5px] tabular-nums text-[#9499A6]">
          <span>ALT 540 KM</span>
          <span>VEL 7.66 KM/S</span>
          <span>SPIN {safeSpeed.toFixed(1)}x</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetView}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#3A4258] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
            <span>Reset View</span>
          </button>

          <button
            type="button"
            onClick={() => setSpinning((s) => !s)}
            aria-pressed={spinning}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#3A4258] cursor-pointer"
          >
            {spinning ? (
              <Pause className="h-3 w-3" strokeWidth={1.5} />
            ) : (
              <Play className="h-3 w-3" strokeWidth={1.5} />
            )}
            <span>{spinning ? 'Pause Spin' : 'Auto-Spin'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
