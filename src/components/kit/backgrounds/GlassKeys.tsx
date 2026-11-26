import React, { useEffect, useRef } from 'react';
import { hexToRgbBytes } from '../webgl/shaderUtils';

export interface GlassKeysProps {
  /** Number of isometric key columns across the matrix */
  cols?: number;
  /** Number of isometric key rows across the matrix */
  rows?: number;
  /** Ambient wave pulse propagation speed multiplier */
  rippleSpeed?: number;
  /** Smoked translucent obsidian/glass tile fill color */
  tileColor?: string;
  /** Active bevel glow and keystroke underlight accent color */
  accentColor?: string;
  /** Deep stage substrate background fill */
  backgroundColor?: string;
  /** Enable pointer hover depression and click shockwave ripples */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

interface KeyState {
  press: number;
  vel: number;
  glow: number;
  seed: number;
}

interface KeyWave {
  c: number;
  r: number;
  radius: number;
  maxRadius: number;
  strength: number;
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export const GlassKeys: React.FC<GlassKeysProps> = ({
  cols = 8,
  rows = 6,
  rippleSpeed = 1.0,
  tileColor = '#161922',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTriggerRef = useRef<(() => void) | null>(null);

  const propsRef = useRef({
    cols,
    rows,
    rippleSpeed,
    tileColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    cols,
    rows,
    rippleSpeed,
    tileColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    renderTriggerRef.current?.();
  }, [
    cols,
    rows,
    rippleSpeed,
    tileColor,
    accentColor,
    backgroundColor,
    interactive,
  ]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let disposed = false;
    let rafId = 0;
    let width = Math.max(1, container.clientWidth || 640);
    let height = Math.max(1, container.clientHeight || 360);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let elapsed = 1.4;

    let gridKeys: KeyState[] = [];
    let currentCols = 0;
    let currentRows = 0;
    const clickWaves: KeyWave[] = [];

    const ensureGrid = (nextCols: number, nextRows: number) => {
      if (nextCols === currentCols && nextRows === currentRows) return;
      const nextGrid: KeyState[] = [];
      for (let r = 0; r < nextRows; r += 1) {
        for (let c = 0; c < nextCols; c += 1) {
          const prev =
            r < currentRows && c < currentCols
              ? gridKeys[r * currentCols + c]
              : null;
          nextGrid.push(
            prev ?? {
              press: 0,
              vel: 0,
              glow: 0,
              seed: ((c * 37 + r * 73) % 19) / 19,
            },
          );
        }
      }
      gridKeys = nextGrid;
      currentCols = nextCols;
      currentRows = nextRows;
    };

    const pointer = {
      targetX: width * 0.5,
      targetY: height * 0.5,
      x: width * 0.5,
      y: height * 0.5,
      inside: false,
      energy: 0,
    };

    const motionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReducedMotion = Boolean(motionQuery?.matches);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const nextW = rect.width > 0 ? Math.floor(rect.width) : container.clientWidth || 640;
      const nextH = rect.height > 0 ? Math.floor(rect.height) : container.clientHeight || 360;
      width = Math.max(1, finiteOr(nextW, 640));
      height = Math.max(1, finiteOr(nextH, 360));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    const computeLayout = (colCount: number, rowCount: number) => {
      const spanSum = Math.max(2, colCount + rowCount);
      const halfW = clamp(
        Math.min((width * 0.84) / spanSum, (height * 0.72) / (spanSum * 0.5)),
        12,
        54,
      );
      const halfH = halfW * 0.5;
      const cc = (colCount - 1) * 0.5;
      const rr = (rowCount - 1) * 0.5;
      const originX = width * 0.5 - (cc - rr) * halfW;
      const originY = height * 0.52 - (cc + rr) * halfH;
      const skirtH = halfH * 0.74;
      const travel = halfH * 0.62;
      return { halfW, halfH, originX, originY, skirtH, travel };
    };

    let lastTime = performance.now();

    const renderFrame = (dt: number) => {
      const cur = propsRef.current;
      const colCount = Math.max(3, Math.min(18, Math.round(finiteOr(cur.cols, 8))));
      const rowCount = Math.max(2, Math.min(14, Math.round(finiteOr(cur.rows, 6))));
      const spd = Math.max(0.1, Math.min(4, finiteOr(cur.rippleSpeed, 1.0)));
      const activeInteractive = Boolean(cur.interactive);

      ensureGrid(colCount, rowCount);

      const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
      const [tlR, tlG, tlB] = hexToRgbBytes(cur.tileColor, [22, 25, 34]);
      const [acR, acG, acB] = hexToRgbBytes(cur.accentColor, [59, 130, 246]);

      if (!isReducedMotion) {
        elapsed += dt * spd;
        const smooth = 1 - Math.exp(-10 * Math.max(dt, 0.001));
        const targetEnergy = activeInteractive && pointer.inside ? 1 : 0;
        pointer.energy += (targetEnergy - pointer.energy) * smooth;
        if (activeInteractive && pointer.inside) {
          pointer.x += (pointer.targetX - pointer.x) * smooth;
          pointer.y += (pointer.targetY - pointer.y) * smooth;
        }
        for (let i = clickWaves.length - 1; i >= 0; i -= 1) {
          const w = clickWaves[i];
          w.radius += dt * (4.5 + spd * 3.5);
          w.strength *= Math.exp(-1.7 * dt);
          if (w.radius > w.maxRadius || w.strength < 0.02) {
            clickWaves.splice(i, 1);
          }
        }
      } else {
        pointer.energy = activeInteractive && pointer.inside ? 1 : 0;
        if (activeInteractive && pointer.inside) {
          pointer.x = pointer.targetX;
          pointer.y = pointer.targetY;
        }
        clickWaves.length = 0;
      }

      const layout = computeLayout(colCount, rowCount);

      // Invert screen pointer coordinate into continuous isometric (c, r) cell space
      const adjustedPy = pointer.y + layout.skirtH * 0.45;
      const relX = (pointer.x - layout.originX) / layout.halfW;
      const relY = (adjustedPy - layout.originY) / layout.halfH;
      const pickC = (relX + relY) * 0.5;
      const pickR = (relY - relX) * 0.5;

      // 1. Opaque backdrop
      ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
      ctx.fillRect(0, 0, width, height);

      // Subtle atmospheric lighting under the matrix
      const glowX = activeInteractive && pointer.energy > 0.05 ? pointer.x : width * 0.5;
      const glowY = activeInteractive && pointer.energy > 0.05 ? pointer.y : height * 0.5;
      const stageGlow = ctx.createRadialGradient(
        glowX,
        glowY,
        0,
        glowX,
        glowY,
        Math.max(width, height) * 0.52,
      );
      stageGlow.addColorStop(
        0,
        `rgba(${acR}, ${acG}, ${acB}, ${(0.065 + pointer.energy * 0.075).toFixed(3)})`,
      );
      stageGlow.addColorStop(0.55, `rgba(${acR}, ${acG}, ${acB}, 0.018)`);
      stageGlow.addColorStop(1, `rgba(${acR}, ${acG}, ${acB}, 0)`);
      ctx.fillStyle = stageGlow;
      ctx.fillRect(0, 0, width, height);

      const hw = layout.halfW * 0.87;
      const hh = layout.halfH * 0.87;
      const innerScale = 0.66;
      const ihw = hw * innerScale;
      const ihh = hh * innerScale;
      const skirt = layout.skirtH;

      // 2. Update spring depression and draw back-to-front painter's order
      ctx.lineJoin = 'round';

      for (let r = 0; r < rowCount; r += 1) {
        for (let c = 0; c < colCount; c += 1) {
          const key = gridKeys[r * colCount + c];

          // Smooth organic ambient wave pulse sweeping diagonally across keycap array
          const diagWave = Math.sin(c * 0.55 + r * 0.72 - elapsed * 2.15);
          const crossWave = Math.cos(c * 0.42 - r * 0.65 + elapsed * 1.4);
          const ambientPulse = Math.max(0, (diagWave * 0.62 + crossWave * 0.38 - 0.12) * 0.68);

          // Click shockwave contribution
          let wavePress = 0;
          for (let wIdx = 0; wIdx < clickWaves.length; wIdx += 1) {
            const w = clickWaves[wIdx];
            const dist = Math.hypot(c - w.c, r - w.r);
            const delta = Math.abs(dist - w.radius);
            if (delta < 1.35) {
              wavePress += Math.cos((delta / 1.35) * Math.PI * 0.5) * w.strength;
            }
          }

          // Pointer hover influence
          let pointerPress = 0;
          if (activeInteractive && pointer.energy > 0.01) {
            const dCell = Math.hypot(c - pickC, r - pickR);
            if (dCell < 1.75) {
              pointerPress = Math.pow(Math.max(0, 1 - dCell / 1.75), 1.4) * 0.92 * pointer.energy;
            }
          }

          const targetPress = clamp(ambientPulse + wavePress + pointerPress, 0, 1.15);
          const targetGlow = clamp(ambientPulse * 0.75 + wavePress * 1.1 + pointerPress * 1.15, 0, 1);

          if (!isReducedMotion) {
            const stiffness = 135;
            const damping = 16;
            const accel = (targetPress - key.press) * stiffness - key.vel * damping;
            key.vel += accel * dt;
            key.press = clamp(key.press + key.vel * dt, -0.05, 1.2);
            key.glow += (targetGlow - key.glow) * (1 - Math.exp(-12 * Math.max(dt, 0.001)));
          } else {
            key.press = targetPress;
            key.glow = targetGlow;
            key.vel = 0;
          }

          const cx = layout.originX + (c - r) * layout.halfW;
          const cy = layout.originY + (c + r) * layout.halfH;
          const liftY = key.press * layout.travel;
          const topY = cy - skirt * 0.65 + liftY;
          const botY = topY + skirt;

          // Underglow & base socket shadow on substrate
          const shadowExpand = 1.04 - key.press * 0.05;
          const shW = hw * shadowExpand;
          const shH = hh * shadowExpand;
          const shBaseY = cy + skirt * 0.42;

          ctx.fillStyle = key.glow > 0.04
            ? `rgba(${acR}, ${acG}, ${acB}, ${(key.glow * 0.24).toFixed(3)})`
            : 'rgba(3, 4, 6, 0.55)';
          ctx.beginPath();
          ctx.moveTo(cx, shBaseY - shH);
          ctx.lineTo(cx + shW, shBaseY);
          ctx.lineTo(cx, shBaseY + shH);
          ctx.lineTo(cx - shW, shBaseY);
          ctx.closePath();
          ctx.fill();

          // Key vertices: Top, Right, Bottom, Left
          const tx = cx;
          const ty = topY - hh;
          const rx = cx + hw;
          const ry = topY;
          const bx = cx;
          const by = topY + hh;
          const lx = cx - hw;
          const ly = topY;

          // Left extruded glass wall
          const leftR = Math.round(tlR * 0.85 + (acR - tlR) * key.glow * 0.34);
          const leftG = Math.round(tlG * 0.85 + (acG - tlG) * key.glow * 0.34);
          const leftB = Math.round(tlB * 0.85 + (acB - tlB) * key.glow * 0.34);
          ctx.fillStyle = `rgba(${leftR}, ${leftG}, ${leftB}, 0.88)`;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(bx, by);
          ctx.lineTo(bx, botY + hh);
          ctx.lineTo(lx, botY);
          ctx.closePath();
          ctx.fill();

          // Right extruded glass wall (darker shadow side)
          const rightR = Math.round(tlR * 0.6 + (acR - tlR) * key.glow * 0.26);
          const rightG = Math.round(tlG * 0.6 + (acG - tlG) * key.glow * 0.26);
          const rightB = Math.round(tlB * 0.6 + (acB - tlB) * key.glow * 0.26);
          ctx.fillStyle = `rgba(${rightR}, ${rightG}, ${rightB}, 0.92)`;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(rx, ry);
          ctx.lineTo(rx, botY);
          ctx.lineTo(bx, botY + hh);
          ctx.closePath();
          ctx.fill();

          // Top translucent obsidian cap face
          const capMix = key.glow * 0.42;
          const capTopR = Math.min(255, Math.round(tlR + 14 + (acR - tlR) * capMix));
          const capTopG = Math.min(255, Math.round(tlG + 16 + (acG - tlG) * capMix));
          const capTopB = Math.min(255, Math.round(tlB + 22 + (acB - tlB) * capMix));

          const capBotR = Math.round(tlR * 0.86 + (acR - tlR) * capMix * 0.6);
          const capBotG = Math.round(tlG * 0.86 + (acG - tlG) * capMix * 0.6);
          const capBotB = Math.round(tlB * 0.86 + (acB - tlB) * capMix * 0.6);

          const capGrad = ctx.createLinearGradient(lx, ty, rx, by);
          capGrad.addColorStop(0, `rgba(${capTopR}, ${capTopG}, ${capTopB}, 0.9)`);
          capGrad.addColorStop(1, `rgba(${capBotR}, ${capBotG}, ${capBotB}, 0.88)`);

          ctx.fillStyle = capGrad;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(rx, ry);
          ctx.lineTo(bx, by);
          ctx.lineTo(lx, ly);
          ctx.closePath();
          ctx.fill();

          // Subtle beveled inner frosted keycap facet
          const dishGrad = ctx.createLinearGradient(cx - ihw, topY - ihh, cx + ihw, topY + ihh);
          dishGrad.addColorStop(0, `rgba(236, 238, 242, ${(0.04 + key.glow * 0.08).toFixed(3)})`);
          dishGrad.addColorStop(1, `rgba(${acR}, ${acG}, ${acB}, ${(0.015 + key.glow * 0.14).toFixed(3)})`);
          ctx.fillStyle = dishGrad;
          ctx.beginPath();
          ctx.moveTo(cx, topY - ihh);
          ctx.lineTo(cx + ihw, topY);
          ctx.lineTo(cx, topY + ihh);
          ctx.lineTo(cx - ihw, topY);
          ctx.closePath();
          ctx.fill();

          // Outer edge hairline & specular top-left rim bevel
          ctx.strokeStyle = key.glow > 0.08
            ? `rgba(${acR}, ${acG}, ${acB}, ${(0.24 + key.glow * 0.58).toFixed(3)})`
            : 'rgba(148, 153, 166, 0.14)';
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(rx, ry);
          ctx.lineTo(bx, by);
          ctx.lineTo(lx, ly);
          ctx.closePath();
          ctx.stroke();

          // Crisp leading Fresnel rim highlight on upper-left edge
          ctx.strokeStyle = `rgba(236, 238, 242, ${(0.12 + key.glow * 0.42).toFixed(3)})`;
          ctx.lineWidth = 1.05;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(tx, ty);
          ctx.lineTo(rx, ry);
          ctx.stroke();

          // Micro legend bar on energized or patterned keys
          if (key.glow > 0.14 || key.seed > 0.72) {
            const barAlpha = Math.max(0.12, key.glow * 0.82);
            ctx.strokeStyle = key.glow > 0.25
              ? `rgba(236, 238, 242, ${barAlpha.toFixed(3)})`
              : `rgba(${acR}, ${acG}, ${acB}, ${barAlpha.toFixed(3)})`;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(cx - ihw * 0.28, topY - ihh * 0.28);
            ctx.lineTo(cx + ihw * 0.28, topY + ihh * 0.28);
            ctx.stroke();
          }
        }
      }
    };

    const cancelLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden) return;
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = isReducedMotion
        ? 0
        : Math.max(0, Math.min(finiteOr(rawDt, 0.016), 0.05));

      renderFrame(dt);

      if (!isReducedMotion && !document.hidden && !disposed) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const requestDraw = () => {
      if (disposed || document.hidden) return;
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    renderTriggerRef.current = requestDraw;

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      if (!Number.isFinite(px) || !Number.isFinite(py)) return;
      pointer.targetX = px;
      pointer.targetY = py;
      if (!pointer.inside) {
        pointer.x = px;
        pointer.y = py;
      }
      pointer.inside = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!propsRef.current.interactive) return;
      updatePointer(e.clientX, e.clientY);
      if (isReducedMotion) requestDraw();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!propsRef.current.interactive) return;
      updatePointer(e.clientX, e.clientY);
      if (!isReducedMotion) {
        const colCount = Math.max(3, Math.min(18, Math.round(finiteOr(propsRef.current.cols, 8))));
        const rowCount = Math.max(2, Math.min(14, Math.round(finiteOr(propsRef.current.rows, 6))));
        const layout = computeLayout(colCount, rowCount);
        const adjustedPy = pointer.targetY + layout.skirtH * 0.45;
        const relX = (pointer.targetX - layout.originX) / layout.halfW;
        const relY = (adjustedPy - layout.originY) / layout.halfH;
        const pickC = (relX + relY) * 0.5;
        const pickR = (relY - relX) * 0.5;
        clickWaves.push({
          c: clamp(pickC, -1, colCount),
          r: clamp(pickR, -1, rowCount),
          radius: 0,
          maxRadius: Math.hypot(colCount, rowCount) + 2,
          strength: 1.15,
        });
      }
      requestDraw();
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      if (isReducedMotion) requestDraw();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        cancelLoop();
      } else {
        lastTime = performance.now();
        requestDraw();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReducedMotion = e.matches;
      cancelLoop();
      requestDraw();
    };

    const ro = new ResizeObserver(() => {
      syncSize();
      if (isReducedMotion) requestDraw();
    });
    ro.observe(container);

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery?.addEventListener('change', onMotionChange);

    renderFrame(0);
    if (!isReducedMotion && !document.hidden) {
      requestDraw();
    }

    return () => {
      disposed = true;
      renderTriggerRef.current = null;
      cancelLoop();
      ro.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery?.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden bg-[#0A0B0E] select-none ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};
