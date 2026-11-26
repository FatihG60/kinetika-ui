import React, { useEffect, useRef, useState } from 'react';
import { Box, Compass, Layers, RotateCcw } from 'lucide-react';

export interface SpinViewerProps {
  /** Idle turntable azimuth spin rate in degrees per second (0 disables auto-spin) */
  autoSpinSpeed?: number;
  /** Toggle technical CAD wireframe topology overlay */
  wireframeOverlay?: boolean;
  /** Base camera elevation angle in degrees (-40 to 50) */
  elevationDeg?: number;
  /** Luminous highlight, beacon, and wireframe edge accent color */
  accentColor?: string;
  /** Opaque canvas background fill */
  backgroundColor?: string;
  /** Optional outer className */
  className?: string;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

type MaterialRole = 'chassis' | 'dark' | 'collar' | 'accent';

interface CadFace {
  verts: Vec3[];
  normal: Vec3;
  role: MaterialRole;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

function parseHexRgb(hex: string, fallback: HexRgb): HexRgb {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3 || clean.length === 4) {
    const r = Number.parseInt(clean[0] + clean[0], 16);
    const g = Number.parseInt(clean[1] + clean[1], 16);
    const b = Number.parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  } else if (clean.length === 6 || clean.length === 8) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  }
  return fallback;
}

function addBox(
  faces: CadFace[],
  cx: number,
  cy: number,
  cz: number,
  hw: number,
  hh: number,
  hd: number,
  role: MaterialRole,
): void {
  const x0 = cx - hw;
  const x1 = cx + hw;
  const y0 = cy - hh;
  const y1 = cy + hh;
  const z0 = cz - hd;
  const z1 = cz + hd;

  faces.push(
    {
      verts: [
        { x: x0, y: y0, z: z1 },
        { x: x1, y: y0, z: z1 },
        { x: x1, y: y1, z: z1 },
        { x: x0, y: y1, z: z1 },
      ],
      normal: { x: 0, y: 0, z: 1 },
      role,
    },
    {
      verts: [
        { x: x1, y: y0, z: z0 },
        { x: x0, y: y0, z: z0 },
        { x: x0, y: y1, z: z0 },
        { x: x1, y: y1, z: z0 },
      ],
      normal: { x: 0, y: 0, z: -1 },
      role,
    },
    {
      verts: [
        { x: x1, y: y0, z: z1 },
        { x: x1, y: y0, z: z0 },
        { x: x1, y: y1, z: z0 },
        { x: x1, y: y1, z: z1 },
      ],
      normal: { x: 1, y: 0, z: 0 },
      role,
    },
    {
      verts: [
        { x: x0, y: y0, z: z0 },
        { x: x0, y: y0, z: z1 },
        { x: x0, y: y1, z: z1 },
        { x: x0, y: y1, z: z0 },
      ],
      normal: { x: -1, y: 0, z: 0 },
      role,
    },
    {
      verts: [
        { x: x0, y: y0, z: z0 },
        { x: x1, y: y0, z: z0 },
        { x: x1, y: y0, z: z1 },
        { x: x0, y: y0, z: z1 },
      ],
      normal: { x: 0, y: -1, z: 0 },
      role,
    },
    {
      verts: [
        { x: x0, y: y1, z: z1 },
        { x: x1, y: y1, z: z1 },
        { x: x1, y: y1, z: z0 },
        { x: x0, y: y1, z: z0 },
      ],
      normal: { x: 0, y: 1, z: 0 },
      role,
    },
  );
}

function addPrism(
  faces: CadFace[],
  cy: number,
  halfH: number,
  radiusTop: number,
  radiusBot: number,
  sides: number,
  role: MaterialRole,
  capRole: MaterialRole = role,
  angleOffset = 0,
): void {
  const yTop = cy - halfH;
  const yBot = cy + halfH;
  const topRing: Vec3[] = [];
  const botRing: Vec3[] = [];

  for (let i = 0; i < sides; i += 1) {
    const a = angleOffset + (i / sides) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    topRing.push({ x: ca * radiusTop, y: yTop, z: sa * radiusTop });
    botRing.push({ x: ca * radiusBot, y: yBot, z: sa * radiusBot });
  }

  // Top & Bottom caps
  faces.push({
    verts: [...topRing].reverse(),
    normal: { x: 0, y: -1, z: 0 },
    role: capRole,
  });
  faces.push({
    verts: botRing,
    normal: { x: 0, y: 1, z: 0 },
    role: capRole,
  });

  // Side quads with explicit outward normals
  const dr = radiusBot - radiusTop;
  const h = halfH * 2;
  const slopeLen = Math.hypot(h, dr) || 1;
  const ny = dr / slopeLen;
  const nr = h / slopeLen;

  for (let i = 0; i < sides; i += 1) {
    const next = (i + 1) % sides;
    const midAngle = angleOffset + ((i + 0.5) / sides) * Math.PI * 2;
    faces.push({
      verts: [topRing[i], topRing[next], botRing[next], botRing[i]],
      normal: {
        x: Math.cos(midAngle) * nr,
        y: ny,
        z: Math.sin(midAngle) * nr,
      },
      role,
    });
  }
}

function buildCadAssembly(): { faces: CadFace[]; edges: [Vec3, Vec3][] } {
  const faces: CadFace[] = [];

  // 1. Machined lower octagonal plinth base
  addPrism(faces, 0.38, 0.1, 0.72, 0.78, 8, 'dark', 'dark', Math.PI / 8);

  // 2. Main stepped chamfered chassis body
  addBox(faces, 0, 0.14, 0, 0.52, 0.15, 0.52, 'chassis');

  // 3. Asymmetric front-facing directional manifold & status visor (makes 360 rotation immediately readable)
  addBox(faces, 0, 0.12, 0.56, 0.28, 0.08, 0.07, 'accent');
  addBox(faces, 0, 0.12, -0.55, 0.34, 0.09, 0.06, 'dark');

  // 4. Symmetric side cooling heatsink fins
  for (let f = -1; f <= 1; f += 1) {
    addBox(faces, -0.58, 0.13, f * 0.19, 0.06, 0.1, 0.055, 'collar');
    addBox(faces, 0.58, 0.13, f * 0.19, 0.06, 0.1, 0.055, 'collar');
  }

  // 5. Stepped 12-sided cylindrical rotor housing collar
  addPrism(faces, -0.09, 0.08, 0.41, 0.46, 12, 'collar', 'dark', 0);

  // 6. Luminous inner actuator core cylinder
  addPrism(faces, -0.22, 0.07, 0.25, 0.27, 12, 'accent', 'accent', 0);

  // 7. Precision overhead gantry bridge & optical sensor turret
  addBox(faces, -0.34, -0.26, 0, 0.07, 0.17, 0.12, 'dark');
  addBox(faces, 0.34, -0.26, 0, 0.07, 0.17, 0.12, 'dark');
  addBox(faces, 0, -0.45, 0, 0.41, 0.06, 0.13, 'chassis');
  addBox(faces, 0, -0.45, 0.15, 0.11, 0.045, 0.04, 'accent');

  // Collect deduplicated unique edge segments for clean wireframe rendering
  const edges: [Vec3, Vec3][] = [];
  const seen = new Set<string>();
  const keyOf = (v: Vec3) =>
    `${Math.round(v.x * 1000)},${Math.round(v.y * 1000)},${Math.round(v.z * 1000)}`;

  for (let f = 0; f < faces.length; f += 1) {
    const verts = faces[f].verts;
    for (let i = 0; i < verts.length; i += 1) {
      const a = verts[i];
      const b = verts[(i + 1) % verts.length];
      const ka = keyOf(a);
      const kb = keyOf(b);
      const pairKey = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      if (!seen.has(pairKey)) {
        seen.add(pairKey);
        edges.push([a, b]);
      }
    }
  }

  return { faces, edges };
}

export const SpinViewer: React.FC<SpinViewerProps> = ({
  autoSpinSpeed = 24,
  wireframeOverlay = true,
  elevationDeg = 24,
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const azTextRef = useRef<HTMLSpanElement | null>(null);
  const azNeedleRef = useRef<HTMLDivElement | null>(null);

  const [wireframeLocal, setWireframeLocal] = useState<boolean>(wireframeOverlay);
  useEffect(() => {
    setWireframeLocal(wireframeOverlay);
  }, [wireframeOverlay]);

  const safeAutoSpin = Number.isFinite(autoSpinSpeed)
    ? Math.max(-180, Math.min(180, autoSpinSpeed))
    : 24;
  const safeElevDeg = Number.isFinite(elevationDeg)
    ? Math.max(-65, Math.min(65, elevationDeg))
    : 24;

  const propsRef = useRef({
    autoSpinSpeed: safeAutoSpin,
    wireframeOverlay: wireframeLocal,
    elevationDeg: safeElevDeg,
    accentColor,
    backgroundColor,
  });
  propsRef.current = {
    autoSpinSpeed: safeAutoSpin,
    wireframeOverlay: wireframeLocal,
    elevationDeg: safeElevDeg,
    accentColor,
    backgroundColor,
  };

  const dirtyDrawRef = useRef<(() => void) | null>(null);
  const resetViewRef = useRef<(() => void) | null>(null);
  const lastPropElevRef = useRef<number>(safeElevDeg);
  const orbitStateRef = useRef<{
    azimuthDeg: number;
    elevationDeg: number;
    velAz: number;
    dragging: boolean;
    lastX: number;
    lastY: number;
  }>({
    azimuthDeg: 34,
    elevationDeg: safeElevDeg,
    velAz: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    if (lastPropElevRef.current !== safeElevDeg) {
      lastPropElevRef.current = safeElevDeg;
      orbitStateRef.current.elevationDeg = safeElevDeg;
    }
    dirtyDrawRef.current?.();
  }, [safeAutoSpin, wireframeLocal, safeElevDeg, accentColor, backgroundColor]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    const model = buildCadAssembly();

    let width = Math.max(1, container.clientWidth || 600);
    let height = Math.max(1, container.clientHeight || 380);
    let dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width || container.clientWidth || 600));
      height = Math.max(1, Math.floor(rect.height || container.clientHeight || 380));
      dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReduced = Boolean(reducedMotionMq?.matches);

    const FOV = 4.6;

    const drawScene = () => {
      const cfg = propsRef.current;
      const orbit = orbitStateRef.current;
      const accentRgb = parseHexRgb(cfg.accentColor, { r: 59, g: 130, b: 246 });

      ctx.fillStyle = cfg.backgroundColor;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.54;
      const modelScale = Math.min(width, height) * 0.42;

      const azRad = (orbit.azimuthDeg * Math.PI) / 180;
      const elRad = (orbit.elevationDeg * Math.PI) / 180;
      const cosY = Math.cos(azRad);
      const sinY = Math.sin(azRad);
      const cosX = Math.cos(elRad);
      const sinX = Math.sin(elRad);

      const transformPoint = (v: Vec3) => {
        // Yaw around Y, then elevation pitch around X
        const x1 = v.x * cosY + v.z * sinY;
        const z1 = -v.x * sinY + v.z * cosY;
        const y2 = v.y * cosX - z1 * sinX;
        const z2 = v.y * sinX + z1 * cosX;
        const denom = Math.max(0.8, FOV - z2);
        const persp = FOV / denom;
        return {
          x: x1,
          y: y2,
          z: z2,
          sx: cx + x1 * modelScale * persp,
          sy: cy + y2 * modelScale * persp,
        };
      };

      const transformNormal = (n: Vec3): Vec3 => {
        const x1 = n.x * cosY + n.z * sinY;
        const z1 = -n.x * sinY + n.z * cosY;
        const y2 = n.y * cosX - z1 * sinX;
        const z2 = n.y * sinX + z1 * cosX;
        return { x: x1, y: y2, z: z2 };
      };

      // Subtle turntable stage ring + radial azimuth degree ticks at y = +0.52
      const platterY = 0.52;
      const platterOuterR = 1.06;
      const platterInnerR = 0.88;

      ctx.save();
      ctx.strokeStyle = '#1C2130';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= 72; i += 1) {
        const a = (i / 72) * Math.PI * 2;
        const p = transformPoint({
          x: Math.cos(a) * platterOuterR,
          y: platterY,
          z: Math.sin(a) * platterOuterR,
        });
        if (i === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.stroke();

      ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.25)`;
      ctx.beginPath();
      for (let i = 0; i <= 72; i += 1) {
        const a = (i / 72) * Math.PI * 2;
        const p = transformPoint({
          x: Math.cos(a) * platterInnerR,
          y: platterY,
          z: Math.sin(a) * platterInnerR,
        });
        if (i === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.stroke();

      // Graduated radial turntable ticks rotating with the CAD module
      for (let i = 0; i < 36; i += 1) {
        const a = (i / 36) * Math.PI * 2;
        const major = i % 9 === 0;
        const r0 = major ? 0.9 : 0.96;
        const p0 = transformPoint({ x: Math.cos(a) * r0, y: platterY, z: Math.sin(a) * r0 });
        const p1 = transformPoint({
          x: Math.cos(a) * platterOuterR,
          y: platterY,
          z: Math.sin(a) * platterOuterR,
        });
        ctx.strokeStyle = major
          ? `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.72)`
          : '#252B3D';
        ctx.lineWidth = major ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.sy);
        ctx.lineTo(p1.sx, p1.sy);
        ctx.stroke();
      }
      ctx.restore();

      // Transform and cull CAD faces
      const visibleFaces: {
        pts: { sx: number; sy: number }[];
        avgZ: number;
        light: number;
        rim: number;
        role: MaterialRole;
      }[] = [];

      const keyLx = -0.52;
      const keyLy = -0.68;
      const keyLz = 0.51;
      const rimLx = 0.62;
      const rimLy = -0.15;
      const rimLz = -0.45;

      for (let i = 0; i < model.faces.length; i += 1) {
        const face = model.faces[i];
        const tn = transformNormal(face.normal);
        const tVerts = face.verts.map(transformPoint);

        let cx3 = 0;
        let cy3 = 0;
        let cz3 = 0;
        for (let k = 0; k < tVerts.length; k += 1) {
          cx3 += tVerts[k].x;
          cy3 += tVerts[k].y;
          cz3 += tVerts[k].z;
        }
        const invN = 1 / tVerts.length;
        cx3 *= invN;
        cy3 *= invN;
        cz3 *= invN;

        // Perspective camera ray dot test for exact backface culling
        const vx = -cx3;
        const vy = -cy3;
        const vz = FOV - cz3;
        const facing = tn.x * vx + tn.y * vy + tn.z * vz;
        if (facing <= 0) continue;

        const diff = Math.max(0, tn.x * keyLx + tn.y * keyLy + tn.z * keyLz);
        const rim = Math.max(0, tn.x * rimLx + tn.y * rimLy + tn.z * rimLz);
        visibleFaces.push({
          pts: tVerts,
          avgZ: cz3,
          light: 0.24 + diff * 0.76,
          rim,
          role: face.role,
        });
      }

      // Painter's sort back-to-front
      visibleFaces.sort((a, b) => a.avgZ - b.avgZ);

      for (let i = 0; i < visibleFaces.length; i += 1) {
        const f = visibleFaces[i];
        let r = 40;
        let g = 46;
        let b = 62;

        if (f.role === 'chassis') {
          r = Math.round(28 + f.light * 48 + f.rim * accentRgb.r * 0.14);
          g = Math.round(33 + f.light * 54 + f.rim * accentRgb.g * 0.14);
          b = Math.round(47 + f.light * 68 + f.rim * accentRgb.b * 0.14);
        } else if (f.role === 'collar') {
          r = Math.round(44 + f.light * 62 + f.rim * accentRgb.r * 0.18);
          g = Math.round(50 + f.light * 68 + f.rim * accentRgb.g * 0.18);
          b = Math.round(66 + f.light * 82 + f.rim * accentRgb.b * 0.18);
        } else if (f.role === 'dark') {
          r = Math.round(14 + f.light * 24);
          g = Math.round(17 + f.light * 28);
          b = Math.round(24 + f.light * 38);
        } else {
          const boost = 0.45 + f.light * 0.65;
          r = Math.min(255, Math.round(accentRgb.r * boost));
          g = Math.min(255, Math.round(accentRgb.g * boost));
          b = Math.min(255, Math.round(accentRgb.b * boost));
        }

        ctx.beginPath();
        ctx.moveTo(f.pts[0].sx, f.pts[0].sy);
        for (let k = 1; k < f.pts.length; k += 1) {
          ctx.lineTo(f.pts[k].sx, f.pts[k].sy);
        }
        ctx.closePath();

        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.fill();

        ctx.strokeStyle =
          f.role === 'accent'
            ? `rgba(236, 238, 242, 0.35)`
            : 'rgba(10, 11, 14, 0.65)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      // Optional precision CAD wireframe topology overlay
      if (cfg.wireframeOverlay) {
        ctx.save();
        ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.42)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < model.edges.length; i += 1) {
          const [a, b] = model.edges[i];
          const pa = transformPoint(a);
          const pb = transformPoint(b);
          ctx.moveTo(pa.sx, pa.sy);
          ctx.lineTo(pb.sx, pb.sy);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Sync HUD azimuth readout (0-360 deg)
      const normAz = ((Math.round(orbit.azimuthDeg) % 360) + 360) % 360;
      if (azTextRef.current) {
        azTextRef.current.textContent = `${String(normAz).padStart(3, '0')} deg`;
      }
      if (azNeedleRef.current) {
        azNeedleRef.current.style.width = `${((normAz / 360) * 100).toFixed(1)}%`;
      }
    };

    dirtyDrawRef.current = drawScene;
    resetViewRef.current = () => {
      orbitStateRef.current.azimuthDeg = 34;
      orbitStateRef.current.elevationDeg = propsRef.current.elevationDeg;
      orbitStateRef.current.velAz = 0;
      drawScene();
    };

    const ro = new ResizeObserver(() => {
      syncSize();
      drawScene();
    });
    ro.observe(container);

    const onPointerDown = (e: PointerEvent) => {
      if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
      const orbit = orbitStateRef.current;
      orbit.dragging = true;
      orbit.lastX = e.clientX;
      orbit.lastY = e.clientY;
      orbit.velAz = 0;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const orbit = orbitStateRef.current;
      if (!orbit.dragging) return;
      if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
      const dx = e.clientX - orbit.lastX;
      const dy = e.clientY - orbit.lastY;
      orbit.lastX = e.clientX;
      orbit.lastY = e.clientY;

      orbit.azimuthDeg = (orbit.azimuthDeg + dx * 0.55 + 3600) % 360;
      orbit.elevationDeg = Math.max(-65, Math.min(65, orbit.elevationDeg + dy * 0.35));
      orbit.velAz = dx * 16;

      if (isReduced) {
        drawScene();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const orbit = orbitStateRef.current;
      if (!orbit.dragging) return;
      orbit.dragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    };

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden) return;

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));

      const orbit = orbitStateRef.current;
      if (!isReduced && !orbit.dragging) {
        const targetSpin = propsRef.current.autoSpinSpeed;
        orbit.velAz += (targetSpin - orbit.velAz) * (1 - Math.exp(-3.6 * dt));
        orbit.azimuthDeg = (orbit.azimuthDeg + orbit.velAz * dt + 3600) % 360;
      }

      drawScene();

      if (!isReduced && !document.hidden && !disposed) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const scheduleFrame = () => {
      if (disposed || document.hidden || rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        lastTime = performance.now();
        if (isReduced) {
          drawScene();
        } else {
          scheduleFrame();
        }
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReduced = e.matches;
      if (isReduced) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        drawScene();
      } else {
        scheduleFrame();
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedMotionMq?.addEventListener('change', onMotionChange);

    drawScene();
    if (!isReduced && !document.hidden) {
      scheduleFrame();
    }

    return () => {
      disposed = true;
      dirtyDrawRef.current = null;
      resetViewRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotionMq?.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative h-[380px] w-full overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] select-none touch-none cursor-grab active:cursor-grabbing ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />

      {/* Top CAD Toolbar & Azimuth Telemetry */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2 font-mono text-[10px]">
        <div className="flex items-center gap-1.5 rounded border border-[#1E2230] bg-[#0F1117]/90 px-2 py-1 text-[#9499A6]">
          <Box className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
          <span>CAD ASSEMBLY // 360 TURNTABLE</span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setWireframeLocal((prev) => !prev)}
            className="flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922]/95 px-2 py-1 text-[10px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
          >
            <Layers
              className="h-3 w-3"
              style={{ color: wireframeLocal ? accentColor : '#636875' }}
              strokeWidth={1.5}
            />
            <span>{wireframeLocal ? 'WIRE ON' : 'WIRE OFF'}</span>
          </button>

          <button
            type="button"
            aria-label="Reset turntable orientation"
            onClick={() => resetViewRef.current?.()}
            className="flex items-center justify-center rounded border border-[#2A2F40] bg-[#161922]/95 p-1 text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Bottom Azimuth Gauge & Degree Readout */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-md border border-[#1E2230] bg-[#0F1117]/90 px-3 py-1.5 font-mono text-[10px]">
        <div className="flex items-center gap-1.5 text-[#9499A6]">
          <Compass className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
          <span>AZIMUTH</span>
        </div>

        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full border border-[#1E2230] bg-[#0A0B0E]">
          <div
            ref={azNeedleRef}
            className="h-full rounded-full"
            style={{ width: '9.4%', backgroundColor: accentColor }}
          />
        </div>

        <span ref={azTextRef} className="w-16 text-right tabular-nums text-[#ECEEF2]">
          034 deg
        </span>
      </div>
    </div>
  );
};
