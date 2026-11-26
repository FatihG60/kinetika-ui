import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface GlitchTextProps {
  /** Text displayed across the multi-layer glitch stack */
  text?: string;
  /** Interval in milliseconds between automatic glitch bursts when hoverOnly is false */
  burstIntervalMs?: number;
  /** Glitch displacement, skew, and slice intensity multiplier */
  intensity?: number;
  /** Restrict bursts to pointer hover and focus instead of timed cadence */
  hoverOnly?: boolean;
  /** Render crisp horizontal CRT scanlines over the typography */
  scanlines?: boolean;
  /** Primary chromatic accent channel color */
  accentColor?: string;
  /** Incrementing key to programmatically trigger a fresh glitch burst */
  replayKey?: number;
  /** Optional typography and layout classes */
  className?: string;
}

interface SliceFrame {
  active: boolean;
  baseX: number;
  baseY: number;
  rotX: number;
  rotY: number;
  sliceATop: number;
  sliceABottom: number;
  sliceAX: number;
  sliceAY: number;
  sliceASkew: number;
  sliceBTop: number;
  sliceBBottom: number;
  sliceBX: number;
  sliceBY: number;
  sliceBSkew: number;
  sliceCTop: number;
  sliceCBottom: number;
  sliceCX: number;
  barTop: number;
  barOpacity: number;
}

const REST_FRAME: SliceFrame = {
  active: false,
  baseX: 0,
  baseY: 0,
  rotX: 0,
  rotY: 0,
  sliceATop: 0,
  sliceABottom: 100,
  sliceAX: 0,
  sliceAY: 0,
  sliceASkew: 0,
  sliceBTop: 0,
  sliceBBottom: 100,
  sliceBX: 0,
  sliceBY: 0,
  sliceBSkew: 0,
  sliceCTop: 0,
  sliceCBottom: 100,
  sliceCX: 0,
  barTop: 48,
  barOpacity: 0,
};

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Deterministic stepped hash so slice geometry changes crisply per sub-frame
 * without random layout flicker or GC allocations.
 */
function hashUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function sampleBurstFrame(tick: number, intensity: number): SliceFrame {
  const amp = Math.max(0.15, Math.min(2, intensity));
  const aStart = Math.round(hashUnit(tick * 3 + 1) * 62);
  const aHeight = 10 + Math.round(hashUnit(tick * 3 + 2) * 24);
  const bStart = Math.round(hashUnit(tick * 5 + 3) * 68);
  const bHeight = 8 + Math.round(hashUnit(tick * 5 + 4) * 22);
  const cStart = Math.round(hashUnit(tick * 7 + 5) * 76);
  const cHeight = 6 + Math.round(hashUnit(tick * 7 + 6) * 16);

  return {
    active: true,
    baseX: (hashUnit(tick + 11) - 0.5) * 3.5 * amp,
    baseY: (hashUnit(tick + 12) - 0.5) * 2.0 * amp,
    rotX: (hashUnit(tick + 13) - 0.5) * 10 * amp,
    rotY: (hashUnit(tick + 14) - 0.5) * 14 * amp,
    sliceATop: aStart,
    sliceABottom: Math.max(0, 100 - Math.min(98, aStart + aHeight)),
    sliceAX: (hashUnit(tick + 21) - 0.5) * 22 * amp,
    sliceAY: (hashUnit(tick + 22) - 0.5) * 4 * amp,
    sliceASkew: (hashUnit(tick + 23) - 0.5) * 14 * amp,
    sliceBTop: bStart,
    sliceBBottom: Math.max(0, 100 - Math.min(98, bStart + bHeight)),
    sliceBX: (hashUnit(tick + 31) - 0.5) * 24 * amp,
    sliceBY: (hashUnit(tick + 32) - 0.5) * 4 * amp,
    sliceBSkew: (hashUnit(tick + 33) - 0.5) * 16 * amp,
    sliceCTop: cStart,
    sliceCBottom: Math.max(0, 100 - Math.min(98, cStart + cHeight)),
    sliceCX: (hashUnit(tick + 41) - 0.5) * 16 * amp,
    barTop: Math.round(hashUnit(tick + 51) * 86),
    barOpacity: 0.25 + hashUnit(tick + 52) * 0.45,
  };
}

export const GlitchText: React.FC<GlitchTextProps> = ({
  text = 'SIGNAL // OVERRIDE',
  burstIntervalMs = 2800,
  intensity = 0.8,
  hoverOnly = false,
  scanlines = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [frame, setFrame] = useState<SliceFrame>(REST_FRAME);
  const [hovered, setHovered] = useState<boolean>(false);

  const rafRef = useRef<number>(0);
  const timerRef = useRef<number>(0);
  const seedRef = useRef<number>(1);
  const isMountedRef = useRef<boolean>(true);

  const stopBurst = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (isMountedRef.current) {
      setFrame(REST_FRAME);
    }
  }, []);

  const triggerBurst = useCallback(
    (durationMs = 340) => {
      if (prefersReducedMotion() || document.hidden) {
        setFrame(REST_FRAME);
        return;
      }

      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }

      const burstSeed = seedRef.current;
      seedRef.current += 17;

      let elapsed = 0;
      let lastTime = performance.now();
      let lastStep = -1;

      const stepBurst = (now: number) => {
        if (!isMountedRef.current) return;
        const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
        lastTime = now;

        if (document.hidden) {
          stopBurst();
          return;
        }

        elapsed += dt * 1000;
        if (elapsed >= durationMs) {
          stopBurst();
          return;
        }

        const stepIdx = Math.floor(elapsed / 36);
        if (stepIdx !== lastStep) {
          lastStep = stepIdx;
          const fade = 1 - (elapsed / durationMs) * 0.45;
          setFrame(sampleBurstFrame(burstSeed + stepIdx, intensity * fade));
        }

        rafRef.current = requestAnimationFrame(stepBurst);
      };

      setFrame(sampleBurstFrame(burstSeed, intensity));
      rafRef.current = requestAnimationFrame(stepBurst);
    },
    [intensity, stopBurst],
  );

  // Trigger burst when replayKey updates
  useEffect(() => {
    if (replayKey > 0) {
      triggerBurst(380);
    }
  }, [replayKey, triggerBurst]);

  // Cadence scheduler for periodic bursts or hover-active micro-bursts
  useEffect(() => {
    isMountedRef.current = true;
    const interval = Math.max(600, burstIntervalMs);

    const scheduleNext = (delay: number) => {
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        if (!isMountedRef.current) return;
        if (!document.hidden && !prefersReducedMotion()) {
          if (!hoverOnly || hovered) {
            triggerBurst(hovered ? 320 : 340);
          }
        }
        const nextDelay = hovered ? Math.min(interval, 1100) : interval;
        scheduleNext(nextDelay);
      }, delay);
    };

    if (!hoverOnly) {
      scheduleNext(420);
    } else if (hovered) {
      triggerBurst(340);
      scheduleNext(900);
    } else {
      stopBurst();
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopBurst();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearTimeout(timerRef.current);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [burstIntervalMs, hoverOnly, hovered, triggerBurst, stopBurst]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      window.clearTimeout(timerRef.current);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, []);

  const displayText = text.length > 0 ? text : 'SIGNAL // OVERRIDE';

  return (
    <span
      aria-label={displayText}
      tabIndex={0}
      onPointerEnter={() => {
        setHovered(true);
        triggerBurst(320);
      }}
      onPointerLeave={() => {
        setHovered(false);
        if (hoverOnly) stopBurst();
      }}
      onFocus={() => triggerBurst(280)}
      className={`relative inline-grid place-items-center outline-none select-none cursor-default ${className}`}
      style={{ perspective: '680px' }}
    >
      {/* Primary crisp base layer */}
      <span
        aria-hidden="true"
        className="col-start-1 row-start-1 block transition-transform duration-75"
        style={{
          transform: frame.active
            ? `translate3d(${frame.baseX.toFixed(2)}px, ${frame.baseY.toFixed(2)}px, 0) rotateX(${frame.rotX.toFixed(2)}deg) rotateY(${frame.rotY.toFixed(2)}deg)`
            : 'translate3d(0, 0, 0)',
        }}
      >
        {displayText}
      </span>

      {/* Chromatic Accent Slice A */}
      <span
        aria-hidden="true"
        className="pointer-events-none col-start-1 row-start-1 block"
        style={{
          color: accentColor,
          opacity: frame.active ? 0.92 : 0,
          clipPath: `inset(${frame.sliceATop}% 0 ${frame.sliceABottom}% 0)`,
          transform: frame.active
            ? `translate3d(${frame.sliceAX.toFixed(2)}px, ${frame.sliceAY.toFixed(2)}px, 10px) skewX(${frame.sliceASkew.toFixed(2)}deg)`
            : 'translate3d(0, 0, 0)',
          mixBlendMode: 'screen',
        }}
      >
        {displayText}
      </span>

      {/* Chromatic Counter-Channel Slice B */}
      <span
        aria-hidden="true"
        className="pointer-events-none col-start-1 row-start-1 block"
        style={{
          color: '#F43F5E',
          opacity: frame.active ? 0.84 : 0,
          clipPath: `inset(${frame.sliceBTop}% 0 ${frame.sliceBBottom}% 0)`,
          transform: frame.active
            ? `translate3d(${frame.sliceBX.toFixed(2)}px, ${frame.sliceBY.toFixed(2)}px, 6px) skewX(${frame.sliceBSkew.toFixed(2)}deg)`
            : 'translate3d(0, 0, 0)',
          mixBlendMode: 'screen',
        }}
      >
        {displayText}
      </span>

      {/* High-Luminance White Shear Slice C */}
      <span
        aria-hidden="true"
        className="pointer-events-none col-start-1 row-start-1 block text-[#ECEEF2]"
        style={{
          opacity: frame.active ? 0.78 : 0,
          clipPath: `inset(${frame.sliceCTop}% 0 ${frame.sliceCBottom}% 0)`,
          transform: frame.active
            ? `translate3d(${frame.sliceCX.toFixed(2)}px, 0, 14px)`
            : 'translate3d(0, 0, 0)',
        }}
      >
        {displayText}
      </span>

      {/* Transient horizontal tear bar during active burst */}
      {frame.active && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-[-4%] left-[-4%] h-[2px]"
          style={{
            top: `${frame.barTop}%`,
            opacity: frame.barOpacity,
            backgroundColor: accentColor,
            boxShadow: `0 0 8px ${accentColor}`,
          }}
        />
      )}

      {/* Optional crisp CRT micro-scanline overlay */}
      {scanlines && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to bottom, rgba(10, 11, 14, 0) 0px, rgba(10, 11, 14, 0) 2px, rgba(10, 11, 14, 0.34) 2px, rgba(10, 11, 14, 0.34) 4px)',
          }}
        />
      )}
    </span>
  );
};
