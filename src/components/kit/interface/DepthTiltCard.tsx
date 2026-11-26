import React, { useEffect, useRef } from 'react';

export interface DepthTiltCardProps {
  /** Maximum tilt angle in degrees along X and Y axes */
  maxTilt?: number;
  /** CSS 3D perspective distance in pixels */
  perspective?: number;
  /** Specular cursor sheen intensity (0 to 0.5) */
  glareOpacity?: number;
  /** Base Z-axis lift multiplier used by child DepthLayer components */
  parallaxDepth?: number;
  /** Accent tint used by border spotlight and specular highlights */
  accentColor?: string;
  /** Subtle scale factor when pointer hovers over the card */
  scaleOnHover?: number;
  /** Enable radial border spotlight tracking pointer coordinates */
  borderSpotlight?: boolean;
  /** Card content (use <DepthLayer> children for multi-plane parallax) */
  children?: React.ReactNode;
  /** Optional outer wrapper classes */
  className?: string;
}

export interface DepthLayerProps {
  /** Relative Z-depth multiplier (0 = base plane, 1 = standard lift, 2 = foreground lift) */
  depth?: number;
  children: React.ReactNode;
  className?: string;
}

export const DepthLayer: React.FC<DepthLayerProps> = ({
  depth = 1,
  children,
  className = '',
}) => (
  <div
    className={className}
    style={{
      transform: `translateZ(calc(var(--k-depth, 24px) * ${depth}))`,
      transformStyle: 'preserve-3d',
    }}
  >
    {children}
  </div>
);

export const DepthTiltCard: React.FC<DepthTiltCardProps> = ({
  maxTilt = 14,
  perspective = 920,
  glareOpacity = 0.22,
  parallaxDepth = 24,
  accentColor = '#3B82F6',
  scaleOnHover = 1.02,
  borderSpotlight = true,
  children,
  className = '',
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return undefined;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const state = {
      rx: 0,
      ry: 0,
      vx: 0,
      vy: 0,
      targetRx: 0,
      targetRy: 0,
      px: 50,
      py: 50,
      targetPx: 50,
      targetPy: 50,
      glare: 0,
      targetGlare: 0,
      scale: 1,
      targetScale: 1,
      hover: 0,
      targetHover: 0,
    };

    const applyVars = () => {
      // Cast directional elevation shadow opposite the pointer/tilt light source
      const shadowX = -state.ry * 1.65;
      const shadowY = 14 + state.hover * 10 + state.rx * 1.45;
      const shadowBlur = 30 + state.hover * 22;
      const shadowAlpha = 0.62 + state.hover * 0.24;

      el.style.setProperty('--k-rx', `${state.rx.toFixed(3)}deg`);
      el.style.setProperty('--k-ry', `${state.ry.toFixed(3)}deg`);
      el.style.setProperty('--k-px', `${state.px.toFixed(2)}%`);
      el.style.setProperty('--k-py', `${state.py.toFixed(2)}%`);
      el.style.setProperty('--k-glare', state.glare.toFixed(3));
      el.style.setProperty('--k-scale', state.scale.toFixed(4));
      el.style.setProperty('--k-depth', `${parallaxDepth}px`);
      el.style.setProperty('--k-sx', `${shadowX.toFixed(2)}px`);
      el.style.setProperty('--k-sy', `${shadowY.toFixed(2)}px`);
      el.style.setProperty('--k-sblur', `${shadowBlur.toFixed(2)}px`);
      el.style.setProperty('--k-salpha', shadowAlpha.toFixed(3));
      el.style.setProperty('--k-saccent-x', `${(shadowX * 0.38).toFixed(2)}px`);
      el.style.setProperty('--k-saccent-y', `${(shadowY * 0.38).toFixed(2)}px`);
    };

    applyVars();

    const onPointerMove = (e: PointerEvent) => {
      if (reducedMotion) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

      state.targetRy = (nx - 0.5) * 2 * maxTilt;
      state.targetRx = (0.5 - ny) * 2 * maxTilt;
      state.targetPx = nx * 100;
      state.targetPy = ny * 100;
      state.targetGlare = glareOpacity;
      state.targetScale = scaleOnHover;
      state.targetHover = 1;
    };

    const onPointerEnter = () => {
      if (reducedMotion) return;
      state.targetGlare = glareOpacity;
      state.targetScale = scaleOnHover;
      state.targetHover = 1;
    };

    const onPointerLeave = () => {
      state.targetRx = 0;
      state.targetRy = 0;
      state.targetPx = 50;
      state.targetPy = 50;
      state.targetGlare = 0;
      state.targetScale = 1;
      state.targetHover = 0;
    };

    el.addEventListener('pointerenter', onPointerEnter);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerleave', onPointerLeave);

    let rafId = 0;
    const stiffness = 0.14;
    const damping = 0.76;

    const tick = () => {
      if (!document.hidden) {
        state.vx = (state.vx + (state.targetRx - state.rx) * stiffness) * damping;
        state.vy = (state.vy + (state.targetRy - state.ry) * stiffness) * damping;
        state.rx += state.vx;
        state.ry += state.vy;

        state.px += (state.targetPx - state.px) * 0.18;
        state.py += (state.targetPy - state.py) * 0.18;
        state.glare += (state.targetGlare - state.glare) * 0.14;
        state.scale += (state.targetScale - state.scale) * 0.14;
        state.hover += (state.targetHover - state.hover) * 0.14;

        applyVars();
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      el.removeEventListener('pointerenter', onPointerEnter);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [maxTilt, glareOpacity, parallaxDepth, scaleOnHover]);

  return (
    <div style={{ perspective: `${perspective}px` }} className="inline-block w-full">
      <div
        ref={cardRef}
        className={`relative rounded-xl border border-[#222736] bg-[#11141D] p-5 will-change-transform ${className}`}
        style={{
          transformStyle: 'preserve-3d',
          transform:
            'rotateX(var(--k-rx, 0deg)) rotateY(var(--k-ry, 0deg)) scale(var(--k-scale, 1))',
          boxShadow: [
            'var(--k-sx, 0px) var(--k-sy, 14px) var(--k-sblur, 30px) -4px rgba(2, 4, 10, var(--k-salpha, 0.62))',
            '0 8px 20px -8px rgba(2, 4, 10, 0.55)',
            `var(--k-saccent-x, 0px) var(--k-saccent-y, 5px) 26px -12px ${accentColor}2E`,
          ].join(', '),
        }}
      >
        {/* Radial border spotlight */}
        {borderSpotlight && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-px rounded-xl transition-opacity duration-200"
            style={{
              opacity: 'calc(var(--k-glare, 0) * 3.5)',
              background: `radial-gradient(360px circle at var(--k-px, 50%) var(--k-py, 50%), ${accentColor}44, transparent 58%)`,
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              padding: '1px',
            }}
          />
        )}

        {/* Specular surface glare */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl"
          style={{
            opacity: 'var(--k-glare, 0)',
            background: `radial-gradient(420px circle at var(--k-px, 50%) var(--k-py, 50%), rgba(255, 255, 255, 0.28), ${accentColor}20 35%, transparent 70%)`,
            mixBlendMode: 'screen',
          }}
        />

        <div className="relative z-10" style={{ transformStyle: 'preserve-3d' }}>
          {children}
        </div>
      </div>
    </div>
  );
};
