import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpFromLine, Disc3, Pause, Play, RotateCcw } from 'lucide-react';

export type TurntableRpm = 33 | 45;

export interface VinylTurntableProps {
  /** Base platter rotational speed (33 or 45 RPM) */
  rpm?: TurntableRpm;
  /** Pitch fader percentage (-8.0 to +8.0%) */
  pitchPercent?: number;
  /** Starts platter drive rotation and engages tonearm tracking */
  playing?: boolean;
  /** Primary accent color for strobe LED, stylus indicator, and active buttons */
  accentColor?: string;
  /** Incrementing key that resets platter angle and tonearm groove tracking */
  replayKey?: number;
  /** Optional utility classes applied to the outer deck container */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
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

export const VinylTurntable: React.FC<VinylTurntableProps> = ({
  rpm = 33,
  pitchPercent = 0,
  playing = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [activeRpm, setActiveRpm] = useState<TurntableRpm>(rpm === 45 ? 45 : 33);
  const [localPitch, setLocalPitch] = useState<number>(pitchPercent);
  const [isPlaying, setIsPlaying] = useState<boolean>(playing);
  const [isCued, setIsCued] = useState<boolean>(false);

  useEffect(() => {
    setActiveRpm(rpm === 45 ? 45 : 33);
  }, [rpm]);

  useEffect(() => {
    setLocalPitch(Math.max(-8, Math.min(8, pitchPercent)));
  }, [pitchPercent]);

  useEffect(() => {
    setIsPlaying(playing);
  }, [playing, replayKey]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const angleRef = useRef<number>(0);
  const speedRef = useRef<number>(0);
  const armProgressRef = useRef<number>(playing ? 1 : 0);
  const grooveTrackRef = useRef<number>(0);

  const configRef = useRef<{
    rpm: TurntableRpm;
    pitch: number;
    playing: boolean;
    cued: boolean;
    accentRgb: HexRgb;
    accentHex: string;
  }>({
    rpm: activeRpm,
    pitch: localPitch,
    playing: isPlaying,
    cued: isCued,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
    accentHex: accentColor,
  });

  useEffect(() => {
    configRef.current = {
      rpm: activeRpm,
      pitch: localPitch,
      playing: isPlaying,
      cued: isCued,
      accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
      accentHex: accentColor,
    };
  }, [activeRpm, localPitch, isPlaying, isCued, accentColor]);

  useEffect(() => {
    angleRef.current = 0;
    grooveTrackRef.current = 0;
  }, [replayKey]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 540);
    let height = Math.max(1, container.clientHeight || 290);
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

    const renderFrame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const reduced = Boolean(reducedMotionMq?.matches);
      const cfg = configRef.current;
      const { r, g, b } = cfg.accentRgb;

      // Exact angular speed from 33.33 / 45 RPM + pitch percentage
      const baseRpm = cfg.rpm === 45 ? 45 : 33.3333;
      const effectiveRpm = baseRpm * (1 + cfg.pitch / 100);
      const targetOmega = cfg.playing ? (effectiveRpm / 60) * Math.PI * 2 : 0;

      if (reduced) {
        speedRef.current = targetOmega;
        armProgressRef.current = cfg.playing && !cfg.cued ? 1 : cfg.cued ? 0.42 : 0;
      } else {
        const accel = cfg.playing ? 4.2 : 2.8;
        speedRef.current += (targetOmega - speedRef.current) * (1 - Math.exp(-accel * dt));
        angleRef.current = (angleRef.current + speedRef.current * dt) % (Math.PI * 2);

        const targetArm = cfg.playing && !cfg.cued ? 1 : cfg.cued ? 0.45 : 0;
        armProgressRef.current += (targetArm - armProgressRef.current) * (1 - Math.exp(-6.5 * dt));

        if (cfg.playing && !cfg.cued) {
          grooveTrackRef.current = (grooveTrackRef.current + dt * 0.012) % 1;
        }
      }

      // Deck backdrop
      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);

      // Subtle machined deck surface frame
      ctx.fillStyle = '#0E1016';
      ctx.strokeStyle = '#1E2230';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(10, 10, width - 20, height - 20, 10);
      ctx.fill();
      ctx.stroke();

      const minDim = Math.min(width, height);
      const platterR = Math.max(66, Math.min(height * 0.42, width * 0.34));
      const cx = width * 0.39;
      const cy = height * 0.5;
      const rot = angleRef.current;

      // Platter under-shadow
      const shadowGrad = ctx.createRadialGradient(cx, cy, platterR * 0.85, cx, cy, platterR * 1.12);
      shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
      shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, platterR * 1.12, 0, Math.PI * 2);
      ctx.fill();

      // Brushed aluminum platter outer rim
      const rimGrad = ctx.createLinearGradient(cx - platterR, cy - platterR, cx + platterR, cy + platterR);
      rimGrad.addColorStop(0, '#2C3244');
      rimGrad.addColorStop(0.5, '#191D28');
      rimGrad.addColorStop(1, '#32384C');
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, platterR, 0, Math.PI * 2);
      ctx.fill();

      // Quartz strobe dots ring (outer bevel)
      const strobeDots = 72;
      const strobeR = platterR * 0.945;
      for (let i = 0; i < strobeDots; i++) {
        const theta = (i / strobeDots) * Math.PI * 2 + rot;
        const dx = cx + Math.cos(theta) * strobeR;
        const dy = cy + Math.sin(theta) * strobeR;
        const nearTower = Math.abs(Math.atan2(Math.sin(theta - Math.PI * 0.72), Math.cos(theta - Math.PI * 0.72))) < 0.25;
        ctx.fillStyle =
          nearTower && cfg.playing
            ? `rgba(${r}, ${g}, ${b}, 0.95)`
            : i % 2 === 0
              ? 'rgba(236, 238, 242, 0.42)'
              : 'rgba(148, 153, 166, 0.18)';
        ctx.beginPath();
        ctx.arc(dx, dy, i % 3 === 0 ? 1.7 : 1.15, 0, Math.PI * 2);
        ctx.fill();
      }

      // Strobe illuminator tower (bottom-left of platter)
      const towerAngle = Math.PI * 0.74;
      const towerX = cx + Math.cos(towerAngle) * (platterR + 12);
      const towerY = cy + Math.sin(towerAngle) * (platterR + 12);
      if (cfg.playing) {
        const towerGlow = ctx.createRadialGradient(towerX, towerY, 1, towerX, towerY, 24);
        towerGlow.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.65)`);
        towerGlow.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = towerGlow;
        ctx.beginPath();
        ctx.arc(towerX, towerY, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#161922';
      ctx.strokeStyle = cfg.playing ? cfg.accentHex : '#2A2F40';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(towerX, towerY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Vinyl disc body
      const vinylR = platterR * 0.885;
      ctx.fillStyle = '#090B0F';
      ctx.beginPath();
      ctx.arc(cx, cy, vinylR, 0, Math.PI * 2);
      ctx.fill();

      // Concentric micro-grooves
      const labelR = vinylR * 0.34;
      for (let gr = labelR + 6; gr < vinylR - 3; gr += 3.5) {
        ctx.strokeStyle =
          Math.round(gr) % 7 === 0 ? 'rgba(42, 47, 64, 0.45)' : 'rgba(26, 30, 42, 0.6)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(cx, cy, gr, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Rotating anisotropic specular sheen wedges on vinyl
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot * 0.35 + 0.4);
      for (const wedgeAngle of [0, Math.PI]) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, vinylR - 2, wedgeAngle - 0.28, wedgeAngle + 0.28);
        ctx.closePath();
        const sheen = ctx.createRadialGradient(0, 0, labelR, 0, 0, vinylR);
        sheen.addColorStop(0, 'rgba(236, 238, 242, 0)');
        sheen.addColorStop(0.5, 'rgba(236, 238, 242, 0.065)');
        sheen.addColorStop(1, 'rgba(236, 238, 242, 0)');
        ctx.fillStyle = sheen;
        ctx.fill();
      }
      ctx.restore();

      // Rotating center record label
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);

      ctx.fillStyle = '#141824';
      ctx.strokeStyle = cfg.accentHex;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, labelR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Label architectural ring & index bar
      ctx.strokeStyle = 'rgba(236, 238, 242, 0.25)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(0, 0, labelR * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = cfg.accentHex;
      ctx.fillRect(-labelR * 0.56, -1.5, labelR * 0.32, 3);

      ctx.fillStyle = '#ECEEF2';
      ctx.font = `600 ${Math.max(7, Math.round(minDim * 0.03))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('KINETIKA', 0, -labelR * 0.34);

      ctx.fillStyle = '#9499A6';
      ctx.font = `${Math.max(6, Math.round(minDim * 0.024))}px "JetBrains Mono", monospace`;
      ctx.fillText(`${cfg.rpm} RPM`, 0, labelR * 0.38);

      // Center steel spindle
      ctx.fillStyle = '#ECEEF2';
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0A0B0E';
      ctx.beginPath();
      ctx.arc(0, 0, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Articulated S-Shaped Tonearm Assembly
      const pivotX = Math.min(width - 42, cx + platterR + Math.max(36, width * 0.11));
      const pivotY = cy - platterR * 0.62;
      const armLen = Math.hypot(cx - pivotX, cy - pivotY) * 0.95;

      // Rest cradle post
      const restAngle = Math.PI * 0.49;
      const restX = pivotX + Math.cos(restAngle) * armLen * 0.64;
      const restY = pivotY + Math.sin(restAngle) * armLen * 0.64;
      ctx.strokeStyle = '#2A2F40';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(restX - 5, restY);
      ctx.lineTo(restX + 5, restY);
      ctx.stroke();

      // Target arm angle: outer groove to inner groove as track progresses
      const outerGrooveAngle = Math.atan2(cy + platterR * 0.25 - pivotY, cx + vinylR * 0.85 - pivotX);
      const innerGrooveAngle = outerGrooveAngle + 0.24;
      const trackingAngle = outerGrooveAngle + grooveTrackRef.current * (innerGrooveAngle - outerGrooveAngle);
      const armAngle = restAngle + (trackingAngle - restAngle) * armProgressRef.current;

      const isDropped = cfg.playing && !cfg.cued && armProgressRef.current > 0.85;

      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(armAngle);

      // Arm drop shadow when tracking
      const liftOffset = isDropped ? 2 : 7;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, liftOffset);
      ctx.bezierCurveTo(armLen * 0.35, -14 + liftOffset, armLen * 0.65, 16 + liftOffset, armLen, 6 + liftOffset);
      ctx.stroke();

      // Counterweight tail
      ctx.fillStyle = '#262B3A';
      ctx.strokeStyle = '#3B4257';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-24, -6, 18, 12, 2);
      ctx.fill();
      ctx.stroke();

      // Brushed S-curve metallic tonearm wand
      ctx.strokeStyle = '#C5CBD8';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.bezierCurveTo(armLen * 0.35, -14, armLen * 0.65, 16, armLen - 8, 5);
      ctx.stroke();

      // Specular highlight along tonearm tube
      ctx.strokeStyle = '#ECEEF2';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-8, -0.8);
      ctx.bezierCurveTo(armLen * 0.35, -14.8, armLen * 0.65, 15.2, armLen - 8, 4.2);
      ctx.stroke();

      // Headshell + cartridge + stylus target LED
      ctx.save();
      ctx.translate(armLen - 8, 5);
      ctx.rotate(0.26);
      ctx.fillStyle = '#1E2230';
      ctx.strokeStyle = '#636875';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(0, -4.5, 22, 9, 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isDropped ? cfg.accentHex : '#636875';
      ctx.beginPath();
      ctx.arc(17, 0, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();

      // Gimbal bearing base housing
      ctx.fillStyle = '#161922';
      ctx.strokeStyle = '#2A2F40';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#2A2F40';
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ECEEF2';
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 2.5, 0, Math.PI * 2);
      ctx.fill();

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const baseRpmExact = activeRpm === 45 ? 45.0 : 33.33;
  const effectiveRpm = baseRpmExact * (1 + localPitch / 100);
  const armStatus = isPlaying ? (isCued ? 'CUED' : 'TRACKING') : 'PARKED';

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Deck Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Disc3 className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Direct Drive // Quartz Lock
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
          <span className="text-[#9499A6]">{effectiveRpm.toFixed(2)} RPM</span>
          <span
            className="rounded border px-1.5 py-0.5 text-[9.5px]"
            style={{
              borderColor: armStatus === 'TRACKING' ? accentColor : '#2A2F40',
              color: armStatus === 'TRACKING' ? '#ECEEF2' : '#9499A6',
            }}
          >
            {armStatus}
          </span>
        </div>
      </div>

      {/* High-DPI Platter & Tonearm Stage */}
      <div ref={containerRef} className="relative h-[250px] sm:h-[288px] w-full bg-[#0A0B0E] select-none">
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          aria-label="Direct-drive vinyl turntable deck"
        />
      </div>

      {/* Bottom Transport, RPM & Pitch Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-pressed={isPlaying}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[11px] font-medium transition-colors cursor-pointer"
            style={
              isPlaying
                ? {
                    borderColor: accentColor,
                    backgroundColor: `${accentColor}26`,
                    color: '#ECEEF2',
                  }
                : {
                    borderColor: '#2A2F40',
                    backgroundColor: '#161922',
                    color: '#ECEEF2',
                  }
            }
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : (
              <Play className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
            <span>{isPlaying ? 'Stop' : 'Start'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCued((c) => !c)}
            aria-pressed={isCued}
            className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[11px] transition-colors cursor-pointer ${
              isCued
                ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B]'
                : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
          >
            <ArrowUpFromLine className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Cue</span>
          </button>

          <div className="flex items-center overflow-hidden rounded-md border border-[#2A2F40] bg-[#161922]">
            {([33, 45] as const).map((speed) => {
              const active = activeRpm === speed;
              return (
                <button
                  key={speed}
                  type="button"
                  onClick={() => setActiveRpm(speed)}
                  className={`px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
                    active ? 'text-[#ECEEF2]' : 'text-[#9499A6] hover:text-[#ECEEF2]'
                  }`}
                  style={active ? { backgroundColor: `${accentColor}30` } : undefined}
                >
                  {speed}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 font-mono text-[11px] text-[#9499A6]">
            <span>PITCH</span>
            <input
              type="range"
              min={-8}
              max={8}
              step={0.5}
              value={localPitch}
              onChange={(e) => setLocalPitch(Number(e.target.value))}
              className="studio-range w-24"
              aria-label="Turntable pitch fader"
            />
            <span className="w-12 text-right tabular-nums text-[#ECEEF2]">
              {localPitch > 0 ? `+${localPitch.toFixed(1)}` : localPitch.toFixed(1)}%
            </span>
          </label>
          <button
            type="button"
            onClick={() => setLocalPitch(0)}
            title="Reset pitch to quartz 0.0%"
            className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
};
