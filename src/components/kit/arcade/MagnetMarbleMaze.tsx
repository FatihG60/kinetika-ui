import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Compass, Flag, RotateCcw } from 'lucide-react';

export type MazeLayoutId = 'circuit' | 'slalom' | 'spiral';

export interface MagnetMarbleMazeProps {
  /** Playable labyrinth obstacle configuration */
  layout?: MazeLayoutId;
  /** Pointer tilt gravitational acceleration multiplier (0.5 to 2.0) */
  gravityScale?: number;
  /** Elastic wall bounce restitution coefficient (0.2 to 0.9) */
  restitution?: number;
  /** Primary accent color for magnetic reticle, marble core, and goal beacon */
  accentColor?: string;
  /** Incrementing key to reset marble position and timer */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface WallRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface MazeSpec {
  id: MazeLayoutId;
  label: string;
  start: { x: number; y: number };
  goal: { x: number; y: number; r: number };
  walls: ReadonlyArray<WallRect>;
}

interface ImpactSpark {
  x: number;
  y: number;
  radius: number;
  alpha: number;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

const WORLD_W = 540;
const WORLD_H = 270;
const BORDER = 10;
const MARBLE_R = 9;

const MAZE_LAYOUTS: Record<MazeLayoutId, MazeSpec> = {
  circuit: {
    id: 'circuit',
    label: 'Baffle Circuit',
    start: { x: 48, y: 48 },
    goal: { x: 488, y: 222, r: 16 },
    walls: [
      { x: 102, y: 10, w: 12, h: 175 },
      { x: 204, y: 85, w: 12, h: 175 },
      { x: 316, y: 10, w: 12, h: 175 },
      { x: 420, y: 85, w: 12, h: 175 },
    ],
  },
  slalom: {
    id: 'slalom',
    label: 'Split Chambers',
    start: { x: 46, y: 135 },
    goal: { x: 492, y: 135, r: 16 },
    walls: [
      { x: 120, y: 66, w: 14, h: 138 },
      { x: 224, y: 10, w: 14, h: 84 },
      { x: 224, y: 176, w: 14, h: 84 },
      { x: 334, y: 74, w: 14, h: 122 },
      { x: 430, y: 10, w: 14, h: 74 },
      { x: 430, y: 186, w: 14, h: 74 },
    ],
  },
  spiral: {
    id: 'spiral',
    label: 'Inward Spiral',
    start: { x: 46, y: 46 },
    goal: { x: 304, y: 135, r: 16 },
    walls: [
      { x: 84, y: 10, w: 12, h: 194 },
      { x: 84, y: 194, w: 372, h: 12 },
      { x: 444, y: 66, w: 12, h: 140 },
      { x: 156, y: 66, w: 300, h: 12 },
      { x: 156, y: 66, w: 12, h: 86 },
    ],
  },
};

const LAYOUT_TABS: ReadonlyArray<{ id: MazeLayoutId; label: string }> = [
  { id: 'circuit', label: 'Circuit' },
  { id: 'slalom', label: 'Slalom' },
  { id: 'spiral', label: 'Spiral' },
];

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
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

export const MagnetMarbleMaze: React.FC<MagnetMarbleMazeProps> = ({
  layout = 'circuit',
  gravityScale = 1.25,
  restitution = 0.5,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [activeLayout, setActiveLayout] = useState<MazeLayoutId>(layout);
  const [won, setWon] = useState<boolean>(false);
  const [bestTimes, setBestTimes] = useState<Partial<Record<MazeLayoutId, number>>>({});

  useEffect(() => {
    setActiveLayout(layout);
  }, [layout]);

  const safeGravity = clamp(finiteOr(gravityScale, 1.25), 0.5, 2.0);
  const safeRestitution = clamp(finiteOr(restitution, 0.5), 0.2, 0.9);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timerTextRef = useRef<HTMLSpanElement | null>(null);
  const tiltTextRef = useRef<HTMLSpanElement | null>(null);

  const simRef = useRef({
    x: MAZE_LAYOUTS[layout].start.x,
    y: MAZE_LAYOUTS[layout].start.y,
    vx: 0,
    vy: 0,
    tiltX: 0,
    tiltY: 0,
    targetTiltX: 0,
    targetTiltY: 0,
    pointerActive: false,
    started: false,
    won: false,
    elapsed: 0,
    trail: [] as Array<{ x: number; y: number }>,
    sparks: [] as ImpactSpark[],
    keys: { up: false, down: false, left: false, right: false },
  });

  const renderNowRef = useRef<(() => void) | null>(null);

  const configRef = useRef({
    layout: activeLayout,
    gravityScale: safeGravity,
    restitution: safeRestitution,
    accentHex: accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  });

  configRef.current = {
    layout: activeLayout,
    gravityScale: safeGravity,
    restitution: safeRestitution,
    accentHex: accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  };

  const resetMaze = useCallback((targetLayout: MazeLayoutId) => {
    const spec = MAZE_LAYOUTS[targetLayout];
    const s = simRef.current;
    s.x = spec.start.x;
    s.y = spec.start.y;
    s.vx = 0;
    s.vy = 0;
    s.tiltX = 0;
    s.tiltY = 0;
    s.targetTiltX = 0;
    s.targetTiltY = 0;
    s.started = false;
    s.won = false;
    s.elapsed = 0;
    s.trail = [];
    s.sparks = [];
    setWon(false);
    if (timerTextRef.current) {
      timerTextRef.current.textContent = '0.00s';
    }
    renderNowRef.current?.();
  }, []);

  useEffect(() => {
    resetMaze(activeLayout);
  }, [activeLayout, replayKey, resetMaze]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 600);
    let height = Math.max(1, container.clientHeight || 300);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReducedMotion = Boolean(motionMq?.matches);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width || container.clientWidth || 600));
      height = Math.max(1, Math.floor(rect.height || container.clientHeight || 300));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    const getTransform = () => {
      const pad = 10;
      const scale = Math.min((width - pad * 2) / WORLD_W, (height - pad * 2) / WORLD_H);
      const offsetX = (width - WORLD_W * scale) * 0.5;
      const offsetY = (height - WORLD_H * scale) * 0.5;
      return { scale, offsetX, offsetY };
    };

    const resolveCollisions = (spec: MazeSpec, rest: number) => {
      const s = simRef.current;

      // Outer arena boundary collisions
      if (s.x - MARBLE_R < BORDER) {
        s.x = BORDER + MARBLE_R;
        if (s.vx < 0) {
          if (Math.abs(s.vx) > 65) s.sparks.push({ x: BORDER, y: s.y, radius: 4, alpha: 0.7 });
          s.vx = -s.vx * rest;
        }
      } else if (s.x + MARBLE_R > WORLD_W - BORDER) {
        s.x = WORLD_W - BORDER - MARBLE_R;
        if (s.vx > 0) {
          if (Math.abs(s.vx) > 65) s.sparks.push({ x: WORLD_W - BORDER, y: s.y, radius: 4, alpha: 0.7 });
          s.vx = -s.vx * rest;
        }
      }

      if (s.y - MARBLE_R < BORDER) {
        s.y = BORDER + MARBLE_R;
        if (s.vy < 0) {
          if (Math.abs(s.vy) > 65) s.sparks.push({ x: s.x, y: BORDER, radius: 4, alpha: 0.7 });
          s.vy = -s.vy * rest;
        }
      } else if (s.y + MARBLE_R > WORLD_H - BORDER) {
        s.y = WORLD_H - BORDER - MARBLE_R;
        if (s.vy > 0) {
          if (Math.abs(s.vy) > 65) s.sparks.push({ x: s.x, y: WORLD_H - BORDER, radius: 4, alpha: 0.7 });
          s.vy = -s.vy * rest;
        }
      }

      // Internal AABB maze wall collisions
      for (let i = 0; i < spec.walls.length; i += 1) {
        const w = spec.walls[i];
        const closestX = clamp(s.x, w.x, w.x + w.w);
        const closestY = clamp(s.y, w.y, w.y + w.h);
        const dx = s.x - closestX;
        const dy = s.y - closestY;
        const dist2 = dx * dx + dy * dy;
        if (dist2 < MARBLE_R * MARBLE_R) {
          const dist = Math.sqrt(dist2);
          let nx = 0;
          let ny = -1;
          if (dist > 0.0001) {
            nx = dx / dist;
            ny = dy / dist;
          } else {
            const leftPen = Math.abs(s.x - w.x);
            const rightPen = Math.abs(w.x + w.w - s.x);
            const topPen = Math.abs(s.y - w.y);
            const botPen = Math.abs(w.y + w.h - s.y);
            const minPen = Math.min(leftPen, rightPen, topPen, botPen);
            if (minPen === leftPen) {
              nx = -1;
              ny = 0;
            } else if (minPen === rightPen) {
              nx = 1;
              ny = 0;
            } else if (minPen === topPen) {
              nx = 0;
              ny = -1;
            } else {
              nx = 0;
              ny = 1;
            }
          }

          const push = MARBLE_R - dist;
          s.x += nx * push;
          s.y += ny * push;

          const vn = s.vx * nx + s.vy * ny;
          if (vn < 0) {
            if (Math.abs(vn) > 55) {
              s.sparks.push({ x: closestX, y: closestY, radius: 4, alpha: 0.75 });
            }
            s.vx -= (1 + rest) * vn * nx;
            s.vy -= (1 + rest) * vn * ny;
          }
        }
      }
    };

    const stepPhysics = (dt: number) => {
      const cfg = configRef.current;
      const spec = MAZE_LAYOUTS[cfg.layout];
      const s = simRef.current;

      // Update sparks
      for (let i = s.sparks.length - 1; i >= 0; i -= 1) {
        s.sparks[i].radius += dt * 42;
        s.sparks[i].alpha -= dt * 2.2;
        if (s.sparks[i].alpha <= 0.02) {
          s.sparks.splice(i, 1);
        }
      }

      if (s.won) return;

      // Combine keyboard + pointer tilt
      let keyX = 0;
      let keyY = 0;
      if (s.keys.left) keyX -= 1;
      if (s.keys.right) keyX += 1;
      if (s.keys.up) keyY -= 1;
      if (s.keys.down) keyY += 1;

      const desiredX = keyX !== 0 || keyY !== 0 ? keyX : s.pointerActive ? s.targetTiltX : 0;
      const desiredY = keyX !== 0 || keyY !== 0 ? keyY : s.pointerActive ? s.targetTiltY : 0;
      const mag = Math.hypot(desiredX, desiredY);
      const normX = mag > 1 ? desiredX / mag : desiredX;
      const normY = mag > 1 ? desiredY / mag : desiredY;

      const tiltSmooth = 1 - Math.exp(-10 * dt);
      s.tiltX += (normX - s.tiltX) * tiltSmooth;
      s.tiltY += (normY - s.tiltY) * tiltSmooth;

      if (!s.started && Math.hypot(s.tiltX, s.tiltY) > 0.07) {
        s.started = true;
      }

      if (s.started) {
        s.elapsed += dt;
      }

      const accel = 580 * cfg.gravityScale;
      const substeps = 4;
      const subDt = dt / substeps;

      for (let step = 0; step < substeps; step += 1) {
        s.vx += s.tiltX * accel * subDt;
        s.vy += s.tiltY * accel * subDt;

        // Magnetic pull near goal sensor
        const gdx = spec.goal.x - s.x;
        const gdy = spec.goal.y - s.y;
        const gDist = Math.hypot(gdx, gdy);
        if (gDist > 0.5 && gDist < spec.goal.r * 2.1) {
          const pull = (1 - gDist / (spec.goal.r * 2.1)) * 420;
          s.vx += (gdx / gDist) * pull * subDt;
          s.vy += (gdy / gDist) * pull * subDt;
        }

        // Rolling damping
        const damp = Math.exp(-1.15 * subDt);
        s.vx *= damp;
        s.vy *= damp;

        const speed = Math.hypot(s.vx, s.vy);
        if (speed > 460) {
          s.vx = (s.vx / speed) * 460;
          s.vy = (s.vy / speed) * 460;
        }

        s.x += s.vx * subDt;
        s.y += s.vy * subDt;
        resolveCollisions(spec, cfg.restitution);
      }

      // Trail history
      if (s.started) {
        const lastTrail = s.trail[s.trail.length - 1];
        if (!lastTrail || Math.hypot(s.x - lastTrail.x, s.y - lastTrail.y) > 3.5) {
          s.trail.push({ x: s.x, y: s.y });
          if (s.trail.length > 26) s.trail.shift();
        }
      }

      // Check goal capture
      const goalDist = Math.hypot(s.x - spec.goal.x, s.y - spec.goal.y);
      if (goalDist <= spec.goal.r * 0.72) {
        s.won = true;
        s.x = spec.goal.x;
        s.y = spec.goal.y;
        s.vx = 0;
        s.vy = 0;
        const clearTime = s.elapsed;
        setWon(true);
        setBestTimes((prev) => {
          const existing = prev[cfg.layout];
          if (existing === undefined || clearTime < existing) {
            return { ...prev, [cfg.layout]: clearTime };
          }
          return prev;
        });
      }

      if (timerTextRef.current) {
        timerTextRef.current.textContent = `${s.elapsed.toFixed(2)}s`;
      }
      if (tiltTextRef.current) {
        const gx = (s.tiltX * cfg.gravityScale).toFixed(2);
        const gy = (s.tiltY * cfg.gravityScale).toFixed(2);
        tiltTextRef.current.textContent = `G(${gx}, ${gy})`;
      }
    };

    const drawFrame = () => {
      const cfg = configRef.current;
      const spec = MAZE_LAYOUTS[cfg.layout];
      const s = simRef.current;
      const { r, g, b } = cfg.accentRgb;

      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);

      const { scale, offsetX, offsetY } = getTransform();
      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      // Labyrinth floor plate
      ctx.fillStyle = '#0D1017';
      ctx.strokeStyle = '#2A2F40';
      ctx.lineWidth = 2;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Calibration dots on floor
      ctx.fillStyle = '#181C28';
      for (let gx = 30; gx < WORLD_W - 15; gx += 30) {
        for (let gy = 30; gy < WORLD_H - 15; gy += 30) {
          ctx.fillRect(gx - 0.75, gy - 0.75, 1.5, 1.5);
        }
      }

      // Outer border walls
      ctx.fillStyle = '#1E2333';
      ctx.fillRect(0, 0, WORLD_W, BORDER);
      ctx.fillRect(0, WORLD_H - BORDER, WORLD_W, BORDER);
      ctx.fillRect(0, 0, BORDER, WORLD_H);
      ctx.fillRect(WORLD_W - BORDER, 0, BORDER, WORLD_H);

      // Internal obstacle walls
      for (let i = 0; i < spec.walls.length; i += 1) {
        const w = spec.walls[i];
        ctx.fillStyle = '#1A1E2B';
        ctx.strokeStyle = '#2E3548';
        ctx.lineWidth = 1.2;
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeRect(w.x, w.y, w.w, w.h);
      }

      // Start pad marker
      ctx.strokeStyle = 'rgba(148, 153, 166, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(spec.start.x, spec.start.y, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Target magnetic goal sensor
      const goalPulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.005);
      const goalGrad = ctx.createRadialGradient(
        spec.goal.x,
        spec.goal.y,
        2,
        spec.goal.x,
        spec.goal.y,
        spec.goal.r * 1.9,
      );
      const gr = s.won ? 34 : r;
      const gg = s.won ? 197 : g;
      const gb = s.won ? 94 : b;
      goalGrad.addColorStop(0, `rgba(${gr}, ${gg}, ${gb}, 0.45)`);
      goalGrad.addColorStop(1, `rgba(${gr}, ${gg}, ${gb}, 0)`);
      ctx.fillStyle = goalGrad;
      ctx.beginPath();
      ctx.arc(spec.goal.x, spec.goal.y, spec.goal.r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = s.won ? '#22C55E' : cfg.accentHex;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(spec.goal.x, spec.goal.y, spec.goal.r * (0.88 + goalPulse * 0.12), 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = s.won ? 'rgba(34, 197, 94, 0.28)' : `rgba(${r}, ${g}, ${b}, 0.22)`;
      ctx.beginPath();
      ctx.arc(spec.goal.x, spec.goal.y, spec.goal.r * 0.55, 0, Math.PI * 2);
      ctx.fill();

      // Marble motion trail
      for (let i = 0; i < s.trail.length; i += 1) {
        const pt = s.trail[i];
        const norm = (i + 1) / s.trail.length;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(norm * 0.28).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, MARBLE_R * (0.25 + norm * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }

      // Wall impact sparks
      for (let i = 0; i < s.sparks.length; i += 1) {
        const sp = s.sparks[i];
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${sp.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Tilt vector arrow around marble
      const tiltMag = Math.hypot(s.tiltX, s.tiltY);
      if (!s.won && tiltMag > 0.05) {
        const vecLen = 14 + tiltMag * 22;
        const ex = s.x + (s.tiltX / tiltMag) * vecLen;
        const ey = s.y + (s.tiltY / tiltMag) * vecLen;
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.65)`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }

      // Metallic marble sphere
      const sphereGrad = ctx.createRadialGradient(
        s.x - 3,
        s.y - 3,
        1.5,
        s.x,
        s.y,
        MARBLE_R,
      );
      sphereGrad.addColorStop(0, '#FFFFFF');
      sphereGrad.addColorStop(0.45, s.won ? '#86EFAC' : '#D5DCEB');
      sphereGrad.addColorStop(1, s.won ? '#16A34A' : cfg.accentHex);
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(s.x, s.y, MARBLE_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(236, 238, 242, 0.75)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Gimbal tilt reticle in bottom-left corner of arena
      const gimX = 34;
      const gimY = WORLD_H - 30;
      ctx.fillStyle = 'rgba(15, 17, 23, 0.8)';
      ctx.strokeStyle = '#2A2F40';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(gimX, gimY, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = cfg.accentHex;
      ctx.beginPath();
      ctx.arc(gimX + s.tiltX * 9, gimY + s.tiltY * 9, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    renderNowRef.current = drawFrame;
    drawFrame();

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = 0;
        return;
      }
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
      lastTime = now;
      if (!isReducedMotion && Number.isFinite(dt)) {
        stepPhysics(dt);
      }
      drawFrame();
      if (!isReducedMotion) {
        rafId = window.requestAnimationFrame(loop);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (!isReducedMotion && !document.hidden && rafId === 0) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startLoop();
      }
    };

    const onMotionChange = () => {
      isReducedMotion = Boolean(motionMq?.matches);
      if (isReducedMotion) {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        drawFrame();
      } else {
        startLoop();
      }
    };

    const updateTiltFromPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      const mag = Math.hypot(nx, ny);
      simRef.current.pointerActive = true;
      simRef.current.targetTiltX = mag > 1 ? nx / mag : nx;
      simRef.current.targetTiltY = mag > 1 ? ny / mag : ny;
      if (isReducedMotion) {
        stepPhysics(0.032);
        drawFrame();
      }
    };

    const onPointerLeave = () => {
      simRef.current.pointerActive = false;
      simRef.current.targetTiltX = 0;
      simRef.current.targetTiltY = 0;
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    motionMq?.addEventListener('change', onMotionChange);
    canvas.addEventListener('pointermove', updateTiltFromPointer);
    canvas.addEventListener('pointerdown', updateTiltFromPointer);
    canvas.addEventListener('pointerleave', onPointerLeave);

    const ro = new ResizeObserver(() => {
      syncSize();
      drawFrame();
    });
    ro.observe(container);
    startLoop();

    return () => {
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionMq?.removeEventListener('change', onMotionChange);
      canvas.removeEventListener('pointermove', updateTiltFromPointer);
      canvas.removeEventListener('pointerdown', updateTiltFromPointer);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') {
      e.preventDefault();
      simRef.current.keys.left = true;
    } else if (k === 'arrowright' || k === 'd') {
      e.preventDefault();
      simRef.current.keys.right = true;
    } else if (k === 'arrowup' || k === 'w') {
      e.preventDefault();
      simRef.current.keys.up = true;
    } else if (k === 'arrowdown' || k === 's') {
      e.preventDefault();
      simRef.current.keys.down = true;
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') simRef.current.keys.left = false;
    else if (k === 'arrowright' || k === 'd') simRef.current.keys.right = false;
    else if (k === 'arrowup' || k === 'w') simRef.current.keys.up = false;
    else if (k === 'arrowdown' || k === 's') simRef.current.keys.down = false;
  };

  const bestForLayout = bestTimes[activeLayout];

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      className={`w-full max-w-[660px] rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-2xl select-none overflow-hidden focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#3B82F6] ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#161922]/90 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#0F1117]">
            <Compass className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          </span>
          <div>
            <div className="text-[12.5px] font-semibold text-[#ECEEF2]">
              Magnet Marble Maze
            </div>
            <div className="font-mono text-[10px] text-[#636875]">
              MOVE POINTER OR WASD TO TILT GRAVITY
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {LAYOUT_TABS.map((tab) => {
            const active = activeLayout === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveLayout(tab.id)}
                className={`h-7 rounded border px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3B82F6]/65 bg-[#192338] text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => resetMaze(activeLayout)}
            aria-label="Reset marble maze"
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#2A2F40] bg-[#0F1117] text-[#9499A6] transition-colors hover:border-[#3B82F6]/60 hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {/* Maze Canvas */}
      <div ref={containerRef} className="relative h-[270px] w-full bg-[#0A0B0E] touch-none">
        <canvas
          ref={canvasRef}
          aria-label="Magnetic marble labyrinth physics canvas"
          className="block h-full w-full cursor-crosshair"
        />

        {won && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0A0B0E]/45 backdrop-blur-[1px]">
            <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-[#22C55E]/50 bg-[#0F1117]/95 px-4 py-2.5 shadow-xl">
              <Flag className="h-4 w-4 text-[#22C55E]" strokeWidth={1.75} />
              <div className="font-mono text-[12px]">
                <div className="font-semibold text-[#22C55E]">GOAL SENSOR CAPTURED</div>
                <div className="text-[10.5px] text-[#9499A6]">
                  Time {simRef.current.elapsed.toFixed(2)}s
                </div>
              </div>
              <button
                type="button"
                onClick={() => resetMaze(activeLayout)}
                className="ml-2 h-7 rounded border border-[#22C55E]/50 bg-[#22C55E]/15 px-2.5 text-[11px] font-medium text-[#ECEEF2] hover:bg-[#22C55E]/25 cursor-pointer"
              >
                Replay
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Telemetry Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#161922]/70 px-4 py-2 font-mono text-[11px] tabular-nums text-[#9499A6]">
        <div className="flex items-center gap-3">
          <span>
            TIME <span ref={timerTextRef} className="text-[#ECEEF2]">0.00s</span>
          </span>
          <span className="text-[#2A2F40]">|</span>
          <span>
            BEST{' '}
            <span className="text-[#22C55E]">
              {bestForLayout !== undefined ? `${bestForLayout.toFixed(2)}s` : '--'}
            </span>
          </span>
        </div>

        <span ref={tiltTextRef} className="text-[10.5px] text-[#636875]">
          G(0.00, 0.00)
        </span>
      </div>
    </div>
  );
};
