import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

export type MagneticButtonVariant = 'primary' | 'surface' | 'outline';

export interface MagneticButtonProps {
  /** Button label text */
  label?: string;
  /** Visual surface variant ('primary' | 'surface' | 'outline') */
  variant?: MagneticButtonVariant;
  /** Magnetic pointer attraction multiplier (0 to 0.8) */
  pullStrength?: number;
  /** Peak radial spotlight opacity on hover (0 to 0.6) */
  spotlightOpacity?: number;
  /** Accent highlight color for primary fill, spotlight tint, and ripple */
  accentColor?: string;
  /** Optional leading or trailing custom icon node */
  icon?: React.ReactNode;
  /** Disables interaction and pointer pull */
  disabled?: boolean;
  /** Native button type */
  type?: 'button' | 'submit' | 'reset';
  /** Click callback */
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  /** Optional outer utility className */
  className?: string;
}

interface RippleWave {
  id: number;
  x: number;
  y: number;
  size: number;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return `rgba(59, 130, 246, ${alpha})`;
}

function getReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  label = 'Deploy Release',
  variant = 'primary',
  pullStrength = 0.4,
  spotlightOpacity = 0.3,
  accentColor = '#3B82F6',
  icon,
  disabled = false,
  type = 'button',
  onClick,
  className = '',
}) => {
  const [hovered, setHovered] = useState<boolean>(false);
  const [ripples, setRipples] = useState<RippleWave[]>([]);

  const zoneRef = useRef<HTMLDivElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const innerRef = useRef<HTMLSpanElement | null>(null);
  const spotRef = useRef<HTMLSpanElement | null>(null);

  const rippleIdRef = useRef<number>(0);
  const timersRef = useRef<Set<number>>(new Set());
  const rafIdRef = useRef<number>(0);
  const isReducedRef = useRef<boolean>(getReducedMotion());

  const boundsRef = useRef<{ width: number; height: number }>({ width: 170, height: 42 });

  const springRef = useRef<{
    x: number;
    y: number;
    vx: number;
    yVel: number;
    tx: number;
    ty: number;
    scale: number;
    vScale: number;
    tScale: number;
    spotX: number;
    spotY: number;
    spotAlpha: number;
    tSpotAlpha: number;
  }>({
    x: 0,
    y: 0,
    vx: 0,
    yVel: 0,
    tx: 0,
    ty: 0,
    scale: 1,
    vScale: 0,
    tScale: 1,
    spotX: 85,
    spotY: 21,
    spotAlpha: 0,
    tSpotAlpha: 0,
  });

  const propsRef = useRef({
    pullStrength,
    spotlightOpacity,
    accentColor,
    variant,
    disabled,
  });
  propsRef.current = {
    pullStrength,
    spotlightOpacity,
    accentColor,
    variant,
    disabled,
  };

  const applyDomTransforms = useCallback(() => {
    const s = springRef.current;
    const btn = btnRef.current;
    const inner = innerRef.current;
    const spot = spotRef.current;

    if (btn) {
      btn.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0) scale(${s.scale.toFixed(4)})`;
    }
    if (inner) {
      const cx = -s.x * 0.24;
      const cy = -s.y * 0.24;
      inner.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
    }
    if (spot) {
      const { variant: curVariant, accentColor: curAccent } = propsRef.current;
      const glowColor =
        curVariant === 'primary'
          ? `rgba(255, 255, 255, ${s.spotAlpha.toFixed(3)})`
          : hexToRgba(curAccent, s.spotAlpha);
      spot.style.background = `radial-gradient(120px circle at ${s.spotX.toFixed(1)}px ${s.spotY.toFixed(1)}px, ${glowColor}, transparent 72%)`;
    }
  }, []);

  const ensureLoop = useCallback(() => {
    if (rafIdRef.current !== 0) return;
    let lastTime = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafIdRef.current = window.requestAnimationFrame(tick);
        return;
      }

      if (lastTime === 0) lastTime = now;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const s = springRef.current;
      const reduced = isReducedRef.current;

      if (reduced || !Number.isFinite(dt) || dt === 0) {
        if (reduced) {
          s.x = 0;
          s.y = 0;
          s.vx = 0;
          s.yVel = 0;
          s.scale = s.tScale;
          s.vScale = 0;
          s.spotAlpha = s.tSpotAlpha;
          applyDomTransforms();
          rafIdRef.current = 0;
          return;
        }
        rafIdRef.current = window.requestAnimationFrame(tick);
        return;
      }

      const k = 270;
      const c = 24;
      const subSteps = 2;
      const h = dt / subSteps;

      for (let i = 0; i < subSteps; i++) {
        const ax = (s.tx - s.x) * k - s.vx * c;
        const ay = (s.ty - s.y) * k - s.yVel * c;
        s.vx += ax * h;
        s.yVel += ay * h;
        s.x += s.vx * h;
        s.y += s.yVel * h;

        const aScale = (s.tScale - s.scale) * 340 - s.vScale * 28;
        s.vScale += aScale * h;
        s.scale += s.vScale * h;
      }

      const alphaRate = 1 - Math.exp(-16 * dt);
      s.spotAlpha += (s.tSpotAlpha - s.spotAlpha) * alphaRate;

      applyDomTransforms();

      const settled =
        Math.abs(s.tx - s.x) < 0.04 &&
        Math.abs(s.ty - s.y) < 0.04 &&
        Math.abs(s.vx) < 0.15 &&
        Math.abs(s.yVel) < 0.15 &&
        Math.abs(s.tScale - s.scale) < 0.0005 &&
        Math.abs(s.vScale) < 0.005 &&
        Math.abs(s.tSpotAlpha - s.spotAlpha) < 0.004;

      if (settled) {
        s.x = s.tx;
        s.y = s.ty;
        s.vx = 0;
        s.yVel = 0;
        s.scale = s.tScale;
        s.vScale = 0;
        s.spotAlpha = s.tSpotAlpha;
        applyDomTransforms();
        rafIdRef.current = 0;
        return;
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [applyDomTransforms]);

  useEffect(() => {
    const btn = btnRef.current;
    if (!btn) return undefined;

    const measure = () => {
      const rect = btn.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        boundsRef.current = { width: rect.width, height: rect.height };
      }
    };
    measure();

    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(btn);
    return () => ro.disconnect();
  }, [label, variant]);

  useEffect(() => {
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (mql) {
      isReducedRef.current = mql.matches;
      const onChange = (e: MediaQueryListEvent) => {
        isReducedRef.current = e.matches;
        if (e.matches) {
          springRef.current.tx = 0;
          springRef.current.ty = 0;
          ensureLoop();
        }
      };
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    return undefined;
  }, [ensureLoop]);

  useEffect(() => {
    if (disabled) {
      springRef.current.tx = 0;
      springRef.current.ty = 0;
      springRef.current.tScale = 1;
      springRef.current.tSpotAlpha = 0;
      ensureLoop();
    }
  }, [disabled, ensureLoop]);

  useEffect(() => {
    const activeTimers = timersRef.current;
    return () => {
      if (rafIdRef.current !== 0) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
      activeTimers.forEach((id) => window.clearTimeout(id));
      activeTimers.clear();
    };
  }, []);

  const handleZonePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    const btn = btnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const s = springRef.current;

    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;

    const strength = Math.max(0, Math.min(1, propsRef.current.pullStrength));
    const maxOffset = Math.max(0, strength * 34);
    const normX = Math.max(-1, Math.min(1, dx / Math.max(40, rect.width * 0.65)));
    const normY = Math.max(-1, Math.min(1, dy / Math.max(30, rect.height * 0.85)));

    s.tx = normX * maxOffset;
    s.ty = normY * maxOffset;
    s.spotX = e.clientX - rect.left;
    s.spotY = e.clientY - rect.top;
    s.tSpotAlpha = Math.max(0, Math.min(0.85, propsRef.current.spotlightOpacity));
    s.tScale = 1.02;

    ensureLoop();
  };

  const handleZonePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    setHovered(true);
    handleZonePointerMove(e);
  };

  const handleZonePointerLeave = () => {
    setHovered(false);
    const s = springRef.current;
    s.tx = 0;
    s.ty = 0;
    s.tScale = 1;
    s.tSpotAlpha = 0;
    ensureLoop();
  };

  const spawnRipple = (clientX: number | null, clientY: number | null) => {
    if (isReducedRef.current || disabled) return;
    const btn = btnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const x = clientX !== null ? clientX - rect.left : rect.width / 2;
    const y = clientY !== null ? clientY - rect.top : rect.height / 2;
    const size = Math.max(rect.width, rect.height) * 2.3;
    const id = ++rippleIdRef.current;

    setRipples((prev) => [...prev.slice(-3), { id, x, y, size }]);
    const tid = window.setTimeout(() => {
      timersRef.current.delete(tid);
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 560);
    timersRef.current.add(tid);
  };

  const handlePointerDown = () => {
    if (disabled) return;
    springRef.current.tScale = 0.96;
    ensureLoop();
  };

  const handlePointerUp = () => {
    if (disabled) return;
    springRef.current.tScale = hovered ? 1.02 : 1;
    ensureLoop();
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const isKeyboard = e.detail === 0;
    spawnRipple(isKeyboard ? null : e.clientX, isKeyboard ? null : e.clientY);
    onClick?.(e);
  };

  const buttonStyle: React.CSSProperties =
    variant === 'primary'
      ? {
          backgroundColor: accentColor,
          borderColor: hexToRgba('#FFFFFF', 0.22),
          color: '#FFFFFF',
          boxShadow: hovered
            ? `0 12px 28px -10px ${hexToRgba(accentColor, 0.58)}, inset 0 1px 0 rgba(255,255,255,0.28)`
            : `0 6px 18px -8px ${hexToRgba(accentColor, 0.42)}, inset 0 1px 0 rgba(255,255,255,0.2)`,
        }
      : variant === 'surface'
        ? {
            backgroundColor: '#161922',
            borderColor: hovered ? hexToRgba(accentColor, 0.72) : '#2A2F40',
            color: '#ECEEF2',
            boxShadow: hovered
              ? `0 10px 24px -12px ${hexToRgba(accentColor, 0.35)}, inset 0 1px 0 rgba(255,255,255,0.06)`
              : 'inset 0 1px 0 rgba(255,255,255,0.04)',
          }
        : {
            backgroundColor: hovered ? hexToRgba(accentColor, 0.08) : 'rgba(15, 17, 23, 0.65)',
            borderColor: hovered ? accentColor : '#2A2F40',
            color: '#ECEEF2',
            boxShadow: hovered ? `0 0 0 1px ${hexToRgba(accentColor, 0.25)}` : 'none',
          };

  const rippleColor =
    variant === 'primary' ? 'rgba(255, 255, 255, 0.38)' : hexToRgba(accentColor, 0.42);

  return (
    <div
      ref={zoneRef}
      onPointerEnter={handleZonePointerEnter}
      onPointerMove={handleZonePointerMove}
      onPointerLeave={handleZonePointerLeave}
      className={`relative -m-3 inline-flex items-center justify-center p-3 select-none ${className}`}
    >
      <style>{`
        @keyframes kinetika-magnetic-ripple {
          0% {
            transform: translate(-50%, -50%) scale(0);
            opacity: 0.75;
          }
          100% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0;
          }
        }
      `}</style>
      <button
        ref={btnRef}
        type={type}
        disabled={disabled}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onClick={handleClick}
        style={buttonStyle}
        className={`group relative inline-flex items-center justify-center overflow-hidden rounded-lg border px-5 py-2.5 text-[13px] font-medium tracking-tight transition-[border-color,background-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 ${
          disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer'
        }`}
      >
        <span
          ref={spotRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        />

        {ripples.map((ripple) => (
          <span
            key={ripple.id}
            aria-hidden="true"
            style={{
              left: ripple.x,
              top: ripple.y,
              width: ripple.size,
              height: ripple.size,
              backgroundColor: rippleColor,
              animation: 'kinetika-magnetic-ripple 540ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
            }}
            className="pointer-events-none absolute rounded-full"
          />
        ))}

        <span
          ref={innerRef}
          className="relative z-10 inline-flex items-center gap-2 will-change-transform"
        >
          <span>{label}</span>
          {icon ?? (
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              strokeWidth={1.5}
            />
          )}
        </span>
      </button>
    </div>
  );
};
