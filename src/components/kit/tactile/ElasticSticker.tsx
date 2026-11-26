import React, { useEffect, useRef, useState } from 'react';
import { GripHorizontal, ShieldCheck } from 'lucide-react';

export interface ElasticStickerProps {
  /** Primary display title printed on the die-cut badge */
  label?: string;
  /** Technical serial code displayed in header strip */
  code?: string;
  /** Spring stiffness coefficient controlling snap-back speed (0.06 to 0.36) */
  stiffness?: number;
  /** Velocity retention per 60Hz frame (0.60 to 0.92) */
  damping?: number;
  /** Intensity of corner peel curl and metallic foil sheen (0.20 to 1.20) */
  peelIntensity?: number;
  /** Accent color for foil rim, registration markers, and icon */
  accentColor?: string;
  /** Optional outer wrapper className */
  className?: string;
}

export const ElasticSticker: React.FC<ElasticStickerProps> = ({
  label = 'KINETIKA LABS',
  code = 'SPEC // 09',
  stiffness = 0.18,
  damping = 0.78,
  peelIntensity = 0.75,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const stickerRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);
  const peelCornerRef = useRef<HTMLDivElement | null>(null);
  const tetherPathRef = useRef<SVGLineElement | null>(null);
  const telemetryRef = useRef<HTMLSpanElement | null>(null);

  const [grabbing, setGrabbing] = useState<boolean>(false);

  const physRef = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    isDown: false,
    isHovering: false,
    startPtrX: 0,
    startPtrY: 0,
    startOffsetX: 0,
    startOffsetY: 0,
    hoverNx: 0.5,
    hoverNy: 0.5,
    peel: 0,
    targetPeel: 0,
  });

  useEffect(() => {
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

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const p = physRef.current;
      const reduced = Boolean(reducedMotionMq?.matches);
      const dt60 = dt * 60;

      if (!p.isDown) {
        if (reduced) {
          p.x = 0;
          p.y = 0;
          p.vx = 0;
          p.vy = 0;
        } else {
          const ax = -p.x * stiffness;
          const ay = -p.y * stiffness;
          const dampFactor = Math.pow(damping, dt60);
          p.vx = (p.vx + ax * dt60) * dampFactor;
          p.vy = (p.vy + ay * dt60) * dampFactor;
          p.x += p.vx * dt60;
          p.y += p.vy * dt60;

          if (
            Math.abs(p.x) < 0.05 &&
            Math.abs(p.y) < 0.05 &&
            Math.abs(p.vx) < 0.05 &&
            Math.abs(p.vy) < 0.05
          ) {
            p.x = 0;
            p.y = 0;
            p.vx = 0;
            p.vy = 0;
          }
        }
      }

      // Compute peel amount from hover proximity to upper-right corner or active drag
      let desiredPeel = 0;
      if (p.isDown) {
        desiredPeel = Math.min(1, 0.55 + Math.hypot(p.x, p.y) / 140);
      } else if (p.isHovering) {
        const cornerDist = Math.hypot(1 - p.hoverNx, p.hoverNy);
        desiredPeel = Math.max(0.28, 1 - cornerDist * 0.72);
      }
      p.targetPeel = desiredPeel * peelIntensity;
      p.peel += (p.targetPeel - p.peel) * (reduced ? 1 : 1 - Math.exp(-14 * dt));

      // Velocity-driven squash & stretch along travel vector
      const speed = Math.hypot(p.vx, p.vy);
      const disp = Math.hypot(p.x, p.y);
      const stretchAmt = reduced
        ? 0
        : Math.min(0.14, speed * 0.008 + disp * 0.0005);
      const motionAngleRad =
        speed > 0.25 ? Math.atan2(p.vy, p.vx) : Math.atan2(p.y, p.x);
      const motionAngleDeg = (motionAngleRad * 180) / Math.PI;
      const sx = 1 + stretchAmt;
      const sy = 1 - stretchAmt * 0.52;

      const tiltY = reduced ? 0 : Math.max(-14, Math.min(14, p.x * 0.09 + p.vx * 0.28));
      const tiltX = reduced ? 0 : Math.max(-14, Math.min(14, -p.y * 0.09 - p.vy * 0.28));
      const liftScale = 1 + p.peel * 0.035;

      if (stickerRef.current) {
        stickerRef.current.style.transform =
          `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) ` +
          `rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) ` +
          `rotate(${motionAngleDeg.toFixed(2)}deg) scale(${(sx * liftScale).toFixed(4)}, ${(
            sy * liftScale
          ).toFixed(4)}) rotate(${(-motionAngleDeg).toFixed(2)}deg)`;
      }

      if (shadowRef.current) {
        const liftShadowY = 12 + p.peel * 18 + disp * 0.14;
        const shadowScale = 1 - Math.min(0.12, p.peel * 0.06);
        shadowRef.current.style.transform = `translate3d(${(p.x * 1.05).toFixed(2)}px, ${(
          p.y + liftShadowY
        ).toFixed(2)}px, 0) scale(${shadowScale.toFixed(3)})`;
        shadowRef.current.style.opacity = (0.38 + p.peel * 0.35).toFixed(3);
      }

      if (sheenRef.current) {
        const angle = 115 + (p.hoverNx - 0.5) * 48 + p.x * 0.25;
        const pos = 30 + p.hoverNy * 40;
        sheenRef.current.style.background = `linear-gradient(${angle.toFixed(
          1,
        )}deg, transparent ${Math.max(5, pos - 24)}%, rgba(255,255,255,0.22) ${pos}%, ${accentColor}38 ${
          pos + 8
        }%, transparent ${Math.min(96, pos + 28)}%)`;
        sheenRef.current.style.opacity = Math.min(1, 0.15 + p.peel * 0.85).toFixed(3);
      }

      if (peelCornerRef.current) {
        const foldSize = Math.max(0, Math.min(34, p.peel * 28));
        peelCornerRef.current.style.width = `${foldSize.toFixed(1)}px`;
        peelCornerRef.current.style.height = `${foldSize.toFixed(1)}px`;
        peelCornerRef.current.style.opacity = p.peel > 0.03 ? '1' : '0';
      }

      if (tetherPathRef.current) {
        tetherPathRef.current.setAttribute('x2', p.x.toFixed(1));
        tetherPathRef.current.setAttribute('y2', p.y.toFixed(1));
        tetherPathRef.current.style.opacity = disp > 4 ? '0.65' : '0';
      }

      if (telemetryRef.current) {
        telemetryRef.current.textContent = `OFFSET ${Math.round(p.x)},${Math.round(p.y)}`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [accentColor, damping, peelIntensity, stiffness]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physRef.current;
    p.isDown = true;
    p.startPtrX = e.clientX;
    p.startPtrY = e.clientY;
    p.startOffsetX = p.x;
    p.startOffsetY = p.y;
    p.vx = 0;
    p.vy = 0;
    setGrabbing(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Pointer capture unavailable
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physRef.current;
    const sticker = stickerRef.current;
    if (sticker) {
      const rect = sticker.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        p.hoverNx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        p.hoverNy = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      }
    }

    if (!p.isDown) return;

    const rawDx = e.clientX - p.startPtrX + p.startOffsetX;
    const rawDy = e.clientY - p.startPtrY + p.startOffsetY;
    // Soft rubber tether limit around calibration pad
    const dist = Math.hypot(rawDx, rawDy);
    const maxPull = 128;
    const dampedDist = dist > maxPull ? maxPull + (dist - maxPull) * 0.25 : dist;
    const scale = dist > 0.001 ? dampedDist / dist : 1;

    const nextX = rawDx * scale;
    const nextY = rawDy * scale;
    p.vx = (nextX - p.x) * 0.65;
    p.vy = (nextY - p.y) * 0.65;
    p.x = nextX;
    p.y = nextY;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physRef.current;
    if (!p.isDown) return;
    p.isDown = false;
    setGrabbing(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div
      ref={padRef}
      style={{ perspective: '900px' }}
      className={`relative flex h-[340px] w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] studio-dot-grid select-none ${className}`}
    >
      {/* Top Calibration Bar */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between font-mono text-[10px] text-[#636875]">
        <span>DIE-CUT ELASTIC BADGE</span>
        <span ref={telemetryRef} className="tabular-nums text-[#9499A6]">
          OFFSET 0,0
        </span>
      </div>

      {/* Anchor Seat Outline Underneath Sticker */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute flex h-[156px] w-[252px] items-center justify-center rounded-2xl border border-dashed border-[#2A2F40] bg-[#0C0E14]/70"
      >
        <div className="h-3 w-3 rounded-full border border-[#2A2F40]" />
      </div>

      {/* Elastic Spring Tether Vector */}
      <svg
        viewBox="-220 -160 440 320"
        className="pointer-events-none absolute h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <line
          ref={tetherPathRef}
          x1="0"
          y1="0"
          x2="0"
          y2="0"
          stroke={accentColor}
          strokeWidth="1.5"
          strokeDasharray="4 4"
          style={{ opacity: 0 }}
        />
      </svg>

      {/* Dynamic Lift Shadow */}
      <div
        ref={shadowRef}
        aria-hidden="true"
        className="pointer-events-none absolute h-[156px] w-[252px] rounded-2xl bg-black/80 blur-lg will-change-transform"
        style={{ opacity: 0.38 }}
      />

      {/* Interactive Die-Cut Sticker */}
      <div
        ref={stickerRef}
        onPointerEnter={() => {
          physRef.current.isHovering = true;
        }}
        onPointerLeave={() => {
          physRef.current.isHovering = false;
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative z-10 flex h-[156px] w-[252px] flex-col justify-between overflow-hidden rounded-2xl border-2 bg-[#131722] p-4 shadow-xl will-change-transform touch-none ${
          grabbing ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          borderColor: '#2E364D',
          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.12), 0 0 0 1px #0A0B0E`,
        }}
      >
        {/* Die-cut Foil Sheen Overlay */}
        <div
          ref={sheenRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ opacity: 0.15 }}
        />

        {/* Top-Right Peel Corner Flap */}
        <div
          ref={peelCornerRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 z-20 overflow-hidden"
          style={{
            width: '0px',
            height: '0px',
            opacity: 0,
            background: `linear-gradient(225deg, #0A0B0E 48%, #2E364D 50%, ${accentColor}AA 54%, #ECEEF2 100%)`,
            boxShadow: '-3px 3px 8px rgba(0, 0, 0, 0.65)',
            borderBottomLeftRadius: '6px',
          }}
        />

        {/* Sticker Header */}
        <div className="relative z-10 flex items-center justify-between">
          <span
            className="rounded border border-[#2A2F40] bg-[#0B0D13] px-2 py-0.5 font-mono text-[10px]"
            style={{ color: accentColor }}
          >
            {code}
          </span>
          <ShieldCheck className="h-4 w-4 text-[#ECEEF2]" strokeWidth={1.5} />
        </div>

        {/* Sticker Center Title */}
        <div className="relative z-10">
          <div className="truncate text-[16px] font-semibold tracking-tight text-[#ECEEF2]">
            {label}
          </div>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-[9.5px] text-[#9499A6]">
            <span>ELASTIC SEAL</span>
            <span className="text-[#2A2F40]">/</span>
            <span>PEEL &amp; FLICK</span>
          </div>
        </div>

        {/* Micro Barcode & Grip Strip */}
        <div className="relative z-10 flex items-center justify-between border-t border-[#23293B] pt-2">
          <div className="flex items-center gap-0.5" aria-hidden="true">
            {[3, 1, 2, 1, 4, 1, 2, 2, 1, 3, 1, 2].map((w, i) => (
              <span
                key={i}
                className="h-2.5 rounded-[1px]"
                style={{
                  width: `${w * 1.8}px`,
                  backgroundColor: i % 4 === 0 ? accentColor : '#4F5973',
                }}
              />
            ))}
          </div>
          <GripHorizontal className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.5} />
        </div>
      </div>

      {/* Footer Hint */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between font-mono text-[10px] text-[#636875]">
        <span>GRAB, DRAG &amp; RELEASE TO SNAP</span>
        <span style={{ color: accentColor }}>k={stiffness.toFixed(2)}</span>
      </div>
    </div>
  );
};
