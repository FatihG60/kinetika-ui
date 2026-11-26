import React, { useEffect, useRef } from 'react';
import { ArrowDownToLine, Boxes, Zap } from 'lucide-react';

export interface TumbleWallProps {
  /** Downward gravitational acceleration in pixels per second squared */
  gravity?: number;
  /** Coefficient of restitution controlling collision bounce (0.15 to 0.90) */
  bounciness?: number;
  /** Number of rigid architectural pills and blocks dropped into the chamber */
  itemCount?: number;
  /** Highlight accent color for focal blocks, grab tether, and icons */
  accentColor?: string;
  /** Opaque canvas background fill */
  backgroundColor?: string;
  /** Optional outer className */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

interface RigidBody {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  omega: number;
  halfW: number;
  halfH: number;
  cornerR: number;
  invMass: number;
  invInertia: number;
  code: string;
  label: string;
  accent: boolean;
}

interface Vec2 {
  x: number;
  y: number;
}

const BODY_SPECS: { code: string; label: string; isPill: boolean; accent?: boolean }[] = [
  { code: 'A1', label: 'CANTILEVER', isPill: true, accent: true },
  { code: 'B2', label: 'TRUSS-04', isPill: false },
  { code: 'C3', label: 'SPRING K', isPill: true },
  { code: 'D4', label: 'MODULAR', isPill: false, accent: true },
  { code: 'E5', label: 'LATTICE', isPill: true },
  { code: 'F6', label: '60 HZ', isPill: true },
  { code: 'G7', label: 'DATUM-X', isPill: false },
  { code: 'H8', label: 'ORBITAL', isPill: true, accent: true },
  { code: 'J1', label: 'MATRIX', isPill: false },
  { code: 'K2', label: 'VECTOR', isPill: true },
  { code: 'L3', label: 'SHELL-R', isPill: false },
  { code: 'M4', label: 'DPR 2.0', isPill: true },
  { code: 'N5', label: 'VAULT', isPill: false, accent: true },
  { code: 'P6', label: 'SHADER', isPill: true },
  { code: 'Q7', label: 'CHORD', isPill: false },
  { code: 'R8', label: 'AXIS-Z', isPill: true },
  { code: 'S1', label: 'SYNTH', isPill: false },
  { code: 'T2', label: 'PRISM', isPill: true, accent: true },
  { code: 'U3', label: 'NODE-9', isPill: false },
  { code: 'V4', label: 'PIER', isPill: true },
  { code: 'W5', label: 'ENVELOPE', isPill: false },
  { code: 'X6', label: 'CANVAS', isPill: true },
  { code: 'Y7', label: 'GRID-02', isPill: false, accent: true },
  { code: 'Z8', label: 'RIGID', isPill: true },
];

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

function createBody(index: number, stageW: number, settled = false, stageH = 380): RigidBody {
  const spec = BODY_SPECS[index % BODY_SPECS.length];
  const halfH = spec.isPill ? 14 : 17;
  const charCount = spec.label.length;
  const halfW = Math.max(32, Math.min(62, 18 + charCount * 4.2));
  const cornerR = spec.isPill ? halfH : 7;

  const area = halfW * 2 * (halfH * 2);
  const mass = Math.max(1, area / 2400);
  const inertia = (mass * (4 * halfW * halfW + 4 * halfH * halfH)) / 12;

  const cols = Math.max(3, Math.floor((stageW - 60) / 118));
  const col = index % cols;
  const row = Math.floor(index / cols);
  const spanX = Math.max(80, stageW - 140);
  const xJitter = Math.sin(index * 2.37) * 18;
  const x = Math.max(
    halfW + 24,
    Math.min(stageW - halfW - 24, 70 + (col + 0.5) * (spanX / cols) + xJitter),
  );

  const y = settled
    ? Math.max(60, stageH - 36 - row * 40)
    : -34 - row * 56 - ((index * 17) % 28);

  return {
    id: index,
    x,
    y,
    vx: settled ? 0 : Math.cos(index * 1.9) * 38,
    vy: settled ? 0 : 40 + (index % 3) * 24,
    angle: settled ? 0 : Math.sin(index * 1.3) * 0.45,
    omega: settled ? 0 : Math.cos(index * 2.1) * 1.4,
    halfW,
    halfH,
    cornerR,
    invMass: 1 / mass,
    invInertia: 1 / inertia,
    code: spec.code,
    label: spec.label,
    accent: Boolean(spec.accent),
  };
}

function getObbCorners(b: RigidBody): Vec2[] {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  const wx = b.halfW;
  const wy = b.halfH;
  return [
    { x: b.x + wx * c - wy * s, y: b.y + wx * s + wy * c },
    { x: b.x - wx * c - wy * s, y: b.y - wx * s + wy * c },
    { x: b.x - wx * c + wy * s, y: b.y - wx * s - wy * c },
    { x: b.x + wx * c + wy * s, y: b.y + wx * s - wy * c },
  ];
}

function getExtremeFacePoints(
  corners: Vec2[],
  center: Vec2,
  axisX: number,
  axisY: number,
  pickMax: boolean,
): Vec2[] {
  let bestProj = pickMax ? -Infinity : Infinity;
  const projs: number[] = [];

  for (let i = 0; i < 4; i += 1) {
    const p = (corners[i].x - center.x) * axisX + (corners[i].y - center.y) * axisY;
    projs.push(p);
    if (pickMax ? p > bestProj : p < bestProj) {
      bestProj = p;
    }
  }

  const out: Vec2[] = [];
  for (let i = 0; i < 4; i += 1) {
    if (Math.abs(projs[i] - bestProj) <= 1.2) {
      out.push(corners[i]);
    }
  }
  return out;
}

function resolveBodyPair(a: RigidBody, b: RigidBody, restitution: number): void {
  const ca = Math.cos(a.angle);
  const sa = Math.sin(a.angle);
  const cb = Math.cos(b.angle);
  const sb = Math.sin(b.angle);

  const uax = ca;
  const uay = sa;
  const vax = -sa;
  const vay = ca;

  const ubx = cb;
  const uby = sb;
  const vbx = -sb;
  const vby = cb;

  const dx = b.x - a.x;
  const dy = b.y - a.y;

  const axes: [number, number][] = [
    [uax, uay],
    [vax, vay],
    [ubx, uby],
    [vbx, vby],
  ];

  let minOverlap = Infinity;
  let nx = 0;
  let ny = 1;

  for (let i = 0; i < 4; i += 1) {
    const ax = axes[i][0];
    const ay = axes[i][1];
    const dist = Math.abs(dx * ax + dy * ay);
    const ra =
      a.halfW * Math.abs(uax * ax + uay * ay) + a.halfH * Math.abs(vax * ax + vay * ay);
    const rb =
      b.halfW * Math.abs(ubx * ax + uby * ay) + b.halfH * Math.abs(vbx * ax + vby * ay);
    const overlap = ra + rb - dist;
    if (overlap <= 0) return;

    if (overlap < minOverlap) {
      minOverlap = overlap;
      const sign = dx * ax + dy * ay < 0 ? -1 : 1;
      nx = ax * sign;
      ny = ay * sign;
    }
  }

  // Baumgarte positional correction
  const slop = 0.25;
  const percent = 0.42;
  const invMassSum = a.invMass + b.invMass;
  if (invMassSum <= 0) return;

  const corrMag = (Math.max(0, minOverlap - slop) / invMassSum) * percent;
  a.x -= nx * corrMag * a.invMass;
  a.y -= ny * corrMag * a.invMass;
  b.x += nx * corrMag * b.invMass;
  b.y += ny * corrMag * b.invMass;

  // Compute 1 or 2 contact manifold points
  const cornersA = getObbCorners(a);
  const cornersB = getObbCorners(b);
  const faceA = getExtremeFacePoints(cornersA, a, nx, ny, true);
  const faceB = getExtremeFacePoints(cornersB, b, nx, ny, false);

  const tx = -ny;
  const ty = nx;
  const contacts: Vec2[] = [];

  if (faceA.length === 1) {
    contacts.push(faceA[0]);
  } else if (faceB.length === 1) {
    contacts.push(faceB[0]);
  } else if (faceA.length >= 2 && faceB.length >= 2) {
    const ta0 = faceA[0].x * tx + faceA[0].y * ty;
    const ta1 = faceA[1].x * tx + faceA[1].y * ty;
    const tb0 = faceB[0].x * tx + faceB[0].y * ty;
    const tb1 = faceB[1].x * tx + faceB[1].y * ty;

    const minT = Math.max(Math.min(ta0, ta1), Math.min(tb0, tb1));
    const maxT = Math.min(Math.max(ta0, ta1), Math.max(tb0, tb1));

    const nProjA = faceA[0].x * nx + faceA[0].y * ny;
    const nProjB = faceB[0].x * nx + faceB[0].y * ny;
    const avgN = 0.5 * (nProjA + nProjB);

    if (maxT >= minT) {
      contacts.push({ x: nx * avgN + tx * minT, y: ny * avgN + ty * minT });
      if (maxT - minT > 1.0) {
        contacts.push({ x: nx * avgN + tx * maxT, y: ny * avgN + ty * maxT });
      }
    } else {
      contacts.push({
        x: 0.5 * (faceA[0].x + faceB[0].x),
        y: 0.5 * (faceA[0].y + faceB[0].y),
      });
    }
  } else {
    contacts.push({ x: 0.5 * (a.x + b.x), y: 0.5 * (a.y + b.y) });
  }

  const count = contacts.length;
  const friction = 0.42;

  for (let i = 0; i < count; i += 1) {
    const cp = contacts[i];
    const rax = cp.x - a.x;
    const ray = cp.y - a.y;
    const rbx = cp.x - b.x;
    const rby = cp.y - b.y;

    const vaxAt = a.vx - a.omega * ray;
    const vayAt = a.vy + a.omega * rax;
    const vbxAt = b.vx - b.omega * rby;
    const vbyAt = b.vy + b.omega * rbx;

    const rvx = vbxAt - vaxAt;
    const rvy = vbyAt - vayAt;
    const velAlongNormal = rvx * nx + rvy * ny;
    if (velAlongNormal > 0) continue;

    const e = velAlongNormal < -45 ? restitution : 0;
    const raCrossN = rax * ny - ray * nx;
    const rbCrossN = rbx * ny - rby * nx;
    const denomN =
      invMassSum + raCrossN * raCrossN * a.invInertia + rbCrossN * rbCrossN * b.invInertia;
    if (denomN <= 0) continue;

    const jn = (-(1 + e) * velAlongNormal) / (denomN * count);
    const jnx = jn * nx;
    const jny = jn * ny;

    a.vx -= jnx * a.invMass;
    a.vy -= jny * a.invMass;
    a.omega -= (rax * jny - ray * jnx) * a.invInertia;

    b.vx += jnx * b.invMass;
    b.vy += jny * b.invMass;
    b.omega += (rbx * jny - rby * jnx) * b.invInertia;

    // Tangential Coulomb friction
    const rvxAfter = b.vx - b.omega * rby - (a.vx - a.omega * ray);
    const rvyAfter = b.vy + b.omega * rbx - (a.vy + a.omega * rax);
    const velAlongTan = rvxAfter * tx + rvyAfter * ty;
    const raCrossT = rax * ty - ray * tx;
    const rbCrossT = rbx * ty - rby * tx;
    const denomT =
      invMassSum + raCrossT * raCrossT * a.invInertia + rbCrossT * rbCrossT * b.invInertia;

    if (denomT > 0) {
      let jt = -velAlongTan / (denomT * count);
      const maxFriction = jn * friction;
      if (jt > maxFriction) jt = maxFriction;
      if (jt < -maxFriction) jt = -maxFriction;

      const jtx = jt * tx;
      const jty = jt * ty;

      a.vx -= jtx * a.invMass;
      a.vy -= jty * a.invMass;
      a.omega -= (rax * jty - ray * jtx) * a.invInertia;

      b.vx += jtx * b.invMass;
      b.vy += jty * b.invMass;
      b.omega += (rbx * jty - rby * jtx) * b.invInertia;
    }
  }
}

function resolvePlaneBoundary(
  b: RigidBody,
  nx: number,
  ny: number,
  planeOffset: number,
  restitution: number,
): void {
  const corners = getObbCorners(b);
  const penCorners: { corner: Vec2; pen: number }[] = [];
  let maxPen = 0;

  for (let i = 0; i < 4; i += 1) {
    const c = corners[i];
    const dist = c.x * nx + c.y * ny - planeOffset;
    if (dist < 0) {
      const pen = -dist;
      penCorners.push({ corner: c, pen });
      if (pen > maxPen) maxPen = pen;
    }
  }

  if (penCorners.length === 0) return;

  b.x += nx * maxPen;
  b.y += ny * maxPen;

  const tx = -ny;
  const ty = nx;
  const count = penCorners.length;
  const friction = 0.45;

  for (let i = 0; i < count; i += 1) {
    const cp = penCorners[i].corner;
    const rx = cp.x - b.x;
    const ry = cp.y - b.y;
    const vxAt = b.vx - b.omega * ry;
    const vyAt = b.vy + b.omega * rx;
    const velAlongN = vxAt * nx + vyAt * ny;
    if (velAlongN >= 0) continue;

    const e = velAlongN < -45 ? restitution : 0;
    const rCrossN = rx * ny - ry * nx;
    const denomN = b.invMass + rCrossN * rCrossN * b.invInertia;
    if (denomN <= 0) continue;

    const jn = (-(1 + e) * velAlongN) / (denomN * count);
    b.vx += jn * nx * b.invMass;
    b.vy += jn * ny * b.invMass;
    b.omega += (rx * (jn * ny) - ry * (jn * nx)) * b.invInertia;

    const vxAfter = b.vx - b.omega * ry;
    const vyAfter = b.vy + b.omega * rx;
    const velAlongT = vxAfter * tx + vyAfter * ty;
    const rCrossT = rx * ty - ry * tx;
    const denomT = b.invMass + rCrossT * rCrossT * b.invInertia;
    if (denomT > 0) {
      let jt = -velAlongT / (denomT * count);
      const maxF = jn * friction;
      if (jt > maxF) jt = maxF;
      if (jt < -maxF) jt = -maxF;

      b.vx += jt * tx * b.invMass;
      b.vy += jt * ty * b.invMass;
      b.omega += (rx * (jt * ty) - ry * (jt * tx)) * b.invInertia;
    }
  }
}

export const TumbleWall: React.FC<TumbleWallProps> = ({
  gravity = 950,
  bounciness = 0.55,
  itemCount = 14,
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const safeGravity = Number.isFinite(gravity) ? Math.max(50, Math.min(2600, gravity)) : 950;
  const safeBounce = Number.isFinite(bounciness)
    ? Math.max(0.05, Math.min(0.95, bounciness))
    : 0.55;
  const safeCount = Number.isFinite(itemCount) ? Math.max(4, Math.min(30, Math.round(itemCount))) : 14;

  const simRef = useRef<{
    bodies: RigidBody[];
    width: number;
    height: number;
    grabId: number | null;
    localGrabX: number;
    localGrabY: number;
    ptrX: number;
    ptrY: number;
    lastReduced: boolean;
  }>({
    bodies: [],
    width: 640,
    height: 380,
    grabId: null,
    localGrabX: 0,
    localGrabY: 0,
    ptrX: 0,
    ptrY: 0,
    lastReduced: false,
  });

  const respawnDrop = () => {
    const sim = simRef.current;
    sim.grabId = null;
    sim.bodies = Array.from({ length: safeCount }, (_, i) =>
      createBody(i, sim.width, sim.lastReduced, sim.height),
    );
  };

  const triggerShake = () => {
    const sim = simRef.current;
    for (let i = 0; i < sim.bodies.length; i += 1) {
      const b = sim.bodies[i];
      const lateral = (Math.sin(i * 3.17 + performance.now() * 0.01) * 0.5 + (i % 2 === 0 ? 0.35 : -0.35)) * 420;
      const upward = -(380 + ((i * 53) % 240));
      b.vx += lateral;
      b.vy += upward;
      b.omega += ((i % 2 === 0 ? 1 : -1) * (3.5 + (i % 4) * 1.4));
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    const accentRgb = parseHexRgb(accentColor, { r: 59, g: 130, b: 246 });
    const sim = simRef.current;

    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    sim.lastReduced = Boolean(reducedMotionMq?.matches);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      sim.width = Math.max(1, Math.floor(rect.width));
      sim.height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(sim.width * dpr);
      canvas.height = Math.floor(sim.height * dpr);
      canvas.style.width = `${sim.width}px`;
      canvas.style.height = `${sim.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    // Sync body list count cleanly without destroying existing dropped positions when resizing
    if (sim.bodies.length === 0) {
      sim.bodies = Array.from({ length: safeCount }, (_, i) =>
        createBody(i, sim.width, sim.lastReduced, sim.height),
      );
    } else if (sim.bodies.length < safeCount) {
      for (let i = sim.bodies.length; i < safeCount; i += 1) {
        sim.bodies.push(createBody(i, sim.width, sim.lastReduced, sim.height));
      }
    } else if (sim.bodies.length > safeCount) {
      sim.bodies = sim.bodies.slice(0, safeCount);
      if (sim.grabId !== null && sim.grabId >= safeCount) {
        sim.grabId = null;
      }
    }

    const getLocalCoords = (clientX: number, clientY: number): Vec2 => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      const pt = getLocalCoords(e.clientX, e.clientY);
      sim.ptrX = pt.x;
      sim.ptrY = pt.y;

      for (let i = sim.bodies.length - 1; i >= 0; i -= 1) {
        const b = sim.bodies[i];
        const dx = pt.x - b.x;
        const dy = pt.y - b.y;
        const cos = Math.cos(-b.angle);
        const sin = Math.sin(-b.angle);
        const lx = dx * cos - dy * sin;
        const ly = dx * sin + dy * cos;

        if (Math.abs(lx) <= b.halfW + 6 && Math.abs(ly) <= b.halfH + 6) {
          sim.grabId = b.id;
          sim.localGrabX = lx;
          sim.localGrabY = ly;
          try {
            canvas.setPointerCapture(e.pointerId);
          } catch {
            // Pointer capture unavailable
          }
          break;
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const pt = getLocalCoords(e.clientX, e.clientY);
      sim.ptrX = pt.x;
      sim.ptrY = pt.y;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (sim.grabId !== null) {
        sim.grabId = null;
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const wallPadX = 14;
    const ceilingY = 44;
    const floorPadY = 14;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const reduced = Boolean(reducedMotionMq?.matches);
      sim.lastReduced = reduced;

      const bodies = sim.bodies;
      const n = bodies.length;
      const leftWall = wallPadX;
      const rightWall = Math.max(leftWall + 80, sim.width - wallPadX);
      const floorY = Math.max(ceilingY + 80, sim.height - floorPadY);

      if (!reduced) {
        const subSteps = 4;
        const subDt = dt / subSteps;

        for (let step = 0; step < subSteps; step += 1) {
          for (let i = 0; i < n; i += 1) {
            const b = bodies[i];
            b.vy += safeGravity * subDt;

            if (sim.grabId === b.id) {
              const c = Math.cos(b.angle);
              const s = Math.sin(b.angle);
              const rx = sim.localGrabX * c - sim.localGrabY * s;
              const ry = sim.localGrabX * s + sim.localGrabY * c;
              const wx = b.x + rx;
              const wy = b.y + ry;
              const anchorVx = b.vx - b.omega * ry;
              const anchorVy = b.vy + b.omega * rx;

              const fx = (sim.ptrX - wx) * 290 - anchorVx * 22;
              const fy = (sim.ptrY - wy) * 290 - anchorVy * 22;

              b.vx += fx * b.invMass * subDt;
              b.vy += fy * b.invMass * subDt;
              b.omega += (rx * fy - ry * fx) * b.invInertia * subDt;
            }

            b.vx *= Math.exp(-0.35 * subDt);
            b.vy *= Math.exp(-0.35 * subDt);
            b.omega *= Math.exp(-1.1 * subDt);

            b.x += b.vx * subDt;
            b.y += b.vy * subDt;
            b.angle += b.omega * subDt;
          }

          for (let iter = 0; iter < 2; iter += 1) {
            for (let i = 0; i < n; i += 1) {
              for (let j = i + 1; j < n; j += 1) {
                resolveBodyPair(bodies[i], bodies[j], safeBounce);
              }
            }

            for (let i = 0; i < n; i += 1) {
              const b = bodies[i];
              // Floor, left wall, right wall, and ceiling (only once body has entered chamber)
              resolvePlaneBoundary(b, 0, -1, -floorY, safeBounce);
              resolvePlaneBoundary(b, 1, 0, leftWall, safeBounce);
              resolvePlaneBoundary(b, -1, 0, -rightWall, safeBounce);
              if (b.y > ceilingY + b.halfH + 4) {
                resolvePlaneBoundary(b, 0, 1, ceilingY, safeBounce * 0.5);
              }
            }
          }

          // Clamp velocity spikes & tiny jitter threshold
          for (let i = 0; i < n; i += 1) {
            const b = bodies[i];
            if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) {
              b.x = sim.width * 0.5;
              b.y = ceilingY + 40;
              b.vx = 0;
              b.vy = 0;
              b.omega = 0;
            }
            b.vx = Math.max(-1600, Math.min(1600, b.vx));
            b.vy = Math.max(-1600, Math.min(1600, b.vy));
            b.omega = Math.max(-16, Math.min(16, b.omega));
          }
        }
      }

      // Render chamber background and datum floor
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, sim.width, sim.height);

      // Subtle architectural backdrop grid
      ctx.strokeStyle = '#141824';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = 40; gx < sim.width; gx += 40) {
        ctx.moveTo(gx, ceilingY);
        ctx.lineTo(gx, floorY);
      }
      for (let gy = ceilingY + 40; gy < floorY; gy += 40) {
        ctx.moveTo(leftWall, gy);
        ctx.lineTo(rightWall, gy);
      }
      ctx.stroke();

      // Inner chamber boundary box
      ctx.strokeStyle = '#1E2230';
      ctx.lineWidth = 1;
      ctx.strokeRect(leftWall, ceilingY, rightWall - leftWall, floorY - ceilingY);

      // Draw each rigid architectural pill / block
      ctx.textBaseline = 'middle';
      for (let i = 0; i < n; i += 1) {
        const b = bodies[i];
        const isGrabbed = sim.grabId === b.id;

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);

        // Drop shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.roundRect(-b.halfW + 2, -b.halfH + 4, b.halfW * 2, b.halfH * 2, b.cornerR);
        ctx.fill();

        // Body plate fill
        ctx.fillStyle = b.accent ? '#151C2C' : '#121622';
        ctx.strokeStyle = isGrabbed
          ? accentColor
          : b.accent
            ? `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.65)`
            : '#2A3145';
        ctx.lineWidth = isGrabbed ? 1.8 : 1.2;

        ctx.beginPath();
        ctx.roundRect(-b.halfW, -b.halfH, b.halfW * 2, b.halfH * 2, b.cornerR);
        ctx.fill();
        ctx.stroke();

        // Subtle inner top bevel sheen
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-b.halfW + b.cornerR, -b.halfH + 1.5);
        ctx.lineTo(b.halfW - b.cornerR, -b.halfH + 1.5);
        ctx.stroke();

        // Accent indicator dot + label
        const dotX = -b.halfW + 12;
        ctx.fillStyle = b.accent || isGrabbed ? accentColor : '#636875';
        ctx.beginPath();
        ctx.arc(dotX, 0, 2.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = b.accent || isGrabbed ? '#ECEEF2' : '#B8BECB';
        ctx.font = '600 10.5px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(b.label, dotX + 7, 0.5);

        ctx.restore();
      }

      // Draw spring grab tether if user is currently holding a block
      if (sim.grabId !== null) {
        const grabbed = bodies.find((b) => b.id === sim.grabId);
        if (grabbed) {
          const c = Math.cos(grabbed.angle);
          const s = Math.sin(grabbed.angle);
          const wx = grabbed.x + sim.localGrabX * c - sim.localGrabY * s;
          const wy = grabbed.y + sim.localGrabX * s + sim.localGrabY * c;

          ctx.save();
          ctx.strokeStyle = accentColor;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(sim.ptrX, sim.ptrY);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = accentColor;
          ctx.beginPath();
          ctx.arc(wx, wy, 3.2, 0, Math.PI * 2);
          ctx.arc(sim.ptrX, sim.ptrY, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [accentColor, backgroundColor, safeBounce, safeCount, safeGravity]);

  return (
    <div
      ref={containerRef}
      className={`relative h-[400px] w-full overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] select-none touch-none ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Top Toolbar Bar */}
      <div className="pointer-events-none absolute inset-x-3 top-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 rounded border border-[#1E2230] bg-[#0F1117]/90 px-2.5 py-1 font-mono text-[10px] text-[#9499A6]">
          <Boxes className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
          <span>RIGID BODIES ({safeCount})</span>
          <span className="hidden sm:inline text-[#2A2F40]">|</span>
          <span className="hidden sm:inline text-[#636875]">GRAB &amp; THROW</span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={respawnDrop}
            className="flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] cursor-pointer"
          >
            <ArrowDownToLine className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
            <span>Drop</span>
          </button>
          <button
            type="button"
            onClick={triggerShake}
            className="flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] hover:bg-[#1C202B] cursor-pointer"
          >
            <Zap className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
            <span>Shake</span>
          </button>
        </div>
      </div>

      {/* Bottom Telemetry Strip */}
      <div className="pointer-events-none absolute inset-x-4 bottom-3 flex items-center justify-between font-mono text-[9.5px] text-[#636875]">
        <span>2D OBB COLLISION SOLVER</span>
        <span style={{ color: accentColor }}>
          G={safeGravity}PX/S2 // E={safeBounce.toFixed(2)}
        </span>
      </div>
    </div>
  );
};
