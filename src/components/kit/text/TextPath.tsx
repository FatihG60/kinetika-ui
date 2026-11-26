import React, { useEffect, useId, useMemo, useRef, useState } from 'react';

export type TextPathShape = 'wave' | 'orbit' | 'arch';

export interface TextPathProps {
  /** Phrase repeated and animated along the vector curve */
  text?: string;
  /** Geometric SVG spline preset */
  pathShape?: TextPathShape;
  /** Kinetic glide speed multiplier along the path */
  speed?: number;
  /** Typography size in SVG user units */
  fontSize?: number;
  /** Number of phrase instances distributed along the curve */
  repeatCount?: number;
  /** Smoothly decelerate glide speed while pointer hovers the stage */
  slowOnHover?: boolean;
  /** Accent color for spline anchor nodes, separators, and highlights */
  accentColor?: string;
  /** Optional container className */
  className?: string;
}

const PATH_DEFINITIONS: Record<
  TextPathShape,
  { d: string; viewBox: string; guideD: string; anchors: [number, number][] }
> = {
  wave: {
    viewBox: '0 0 800 260',
    d: 'M -400 130 C -300 45, -200 45, -100 130 C 0 215, 100 215, 200 130 C 300 45, 400 45, 500 130 C 600 215, 700 215, 800 130 C 900 45, 1000 45, 1100 130 C 1200 215, 1300 215, 1400 130',
    guideD:
      'M -400 130 C -300 45, -200 45, -100 130 C 0 215, 100 215, 200 130 C 300 45, 400 45, 500 130 C 600 215, 700 215, 800 130 C 900 45, 1000 45, 1100 130 C 1200 215, 1300 215, 1400 130',
    anchors: [
      [50, 194],
      [350, 66],
      [650, 194],
    ],
  },
  orbit: {
    viewBox: '0 0 800 260',
    // Double-lap ellipse so textPath offsets in [0, C) wrap past C into [C, 2C) without clipping
    d: 'M 90 130 A 310 88 0 1 1 710 130 A 310 88 0 1 1 90 130 A 310 88 0 1 1 710 130 A 310 88 0 1 1 90 130',
    guideD: 'M 90 130 A 310 88 0 1 1 710 130 A 310 88 0 1 1 90 130',
    anchors: [
      [90, 130],
      [400, 42],
      [710, 130],
      [400, 218],
    ],
  },
  arch: {
    viewBox: '0 0 800 260',
    d: 'M -360 440 C 60 -20, 740 -20, 1160 440',
    guideD: 'M -360 440 C 60 -20, 740 -20, 1160 440',
    anchors: [
      [140, 136],
      [400, 95],
      [660, 136],
    ],
  },
};

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const TextPath: React.FC<TextPathProps> = ({
  text = 'KINETIC VECTOR TYPOGRAPHY',
  pathShape = 'wave',
  speed = 1.0,
  fontSize = 22,
  repeatCount = 3,
  slowOnHover = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const rawId = useId();
  const safePathId = useMemo(
    () => `kinetika-textpath-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`,
    [rawId],
  );

  const pathRef = useRef<SVGPathElement | null>(null);
  const measureTextRef = useRef<SVGTextElement | null>(null);
  const textPathRefs = useRef<(SVGTextPathElement | null)[]>([]);
  const hoveredRef = useRef<boolean>(false);

  const [hovered, setHovered] = useState<boolean>(false);

  const shapeDef = PATH_DEFINITIONS[pathShape] ?? PATH_DEFINITIONS.wave;
  const displayLabel = text.trim().length > 0 ? text.trim() : 'KINETIC VECTOR TYPOGRAPHY';
  const count = Math.max(1, Math.min(8, Math.round(repeatCount)));
  const clampedFontSize = Math.max(12, Math.min(40, fontSize));

  // Prevent collision on closed orbit paths by adjusting font size slightly if needed
  const approxPhrasePx = displayLabel.length * clampedFontSize * 0.68 + 44;
  const orbitCircumference = 1360;
  const effectiveFontSize =
    pathShape === 'orbit' && count * approxPhrasePx > orbitCircumference
      ? Math.max(11, Math.floor((clampedFontSize * orbitCircumference) / (count * approxPhrasePx)))
      : clampedFontSize;

  useEffect(() => {
    hoveredRef.current = hovered;
  }, [hovered]);

  useEffect(() => {
    const pathEl = pathRef.current;
    if (!pathEl) return undefined;

    const totalLen = Math.max(100, pathEl.getTotalLength());
    const measuredPhrase = measureTextRef.current
      ? measureTextRef.current.getComputedTextLength()
      : displayLabel.length * effectiveFontSize * 0.65;
    const phraseLen = Math.max(60, measuredPhrase);

    const isOrbit = pathShape === 'orbit';
    const lapLen = isOrbit ? totalLen * 0.5 : totalLen;
    const cycleLen = isOrbit ? lapLen : Math.max(totalLen, count * (phraseLen + 56));
    const slotSpacing = cycleLen / count;

    let phase = isOrbit ? 0 : totalLen * 0.28;
    let velocityMul = 1;
    let rafId = 0;
    let lastTime = performance.now();
    let reduced = prefersReducedMotion();

    const applyOffsets = (pos: number) => {
      for (let i = 0; i < count; i += 1) {
        const tp = textPathRefs.current[i];
        if (!tp) continue;
        const offset = ((pos + i * slotSpacing) % cycleLen + cycleLen) % cycleLen;
        tp.setAttribute('startOffset', `${offset.toFixed(2)}`);
      }
    };

    applyOffsets(phase);

    const tick = (now: number) => {
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (document.hidden || reduced) {
        rafId = 0;
        return;
      }

      const targetMul = slowOnHover && hoveredRef.current ? 0.22 : 1;
      velocityMul += (targetMul - velocityMul) * Math.min(1, dt * 8);

      const pxPerSec = 92 * speed * velocityMul;
      phase = (phase + pxPerSec * dt) % cycleLen;
      applyOffsets(phase);

      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId || document.hidden || reduced) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const mediaQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onMotionChange = () => {
      reduced = prefersReducedMotion();
      if (reduced) {
        stopLoop();
        applyOffsets(isOrbit ? 0 : totalLen * 0.28);
      } else {
        startLoop();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    mediaQuery?.addEventListener('change', onMotionChange);

    if (!reduced && !document.hidden) {
      startLoop();
    }

    return () => {
      stopLoop();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      mediaQuery?.removeEventListener('change', onMotionChange);
    };
  }, [pathShape, displayLabel, effectiveFontSize, count, speed, slowOnHover]);

  const items = useMemo(() => Array.from({ length: count }, (_, idx) => idx), [count]);

  return (
    <div
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      aria-label={displayLabel}
      className={`relative w-full overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E] select-none ${className}`}
    >
      <svg
        viewBox={shapeDef.viewBox}
        className="block h-auto w-full"
        role="img"
        aria-label={`${displayLabel} along ${pathShape} curve`}
      >
        <defs>
          <path ref={pathRef} id={safePathId} d={shapeDef.d} fill="none" />
          <linearGradient id={`${safePathId}-fade`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0A0B0E" stopOpacity="1" />
            <stop offset="10%" stopColor="#0A0B0E" stopOpacity="0" />
            <stop offset="90%" stopColor="#0A0B0E" stopOpacity="0" />
            <stop offset="100%" stopColor="#0A0B0E" stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* Hidden text measurement element */}
        <text
          ref={measureTextRef}
          x="-9999"
          y="-9999"
          aria-hidden="true"
          fontSize={effectiveFontSize}
          fontWeight={600}
          letterSpacing="0.11em"
          className="font-mono uppercase"
        >
          {`${displayLabel} //`}
        </text>

        {/* Precision technical baseline grid */}
        <g stroke="#141824" strokeWidth={1}>
          <line x1="0" y1="130" x2="800" y2="130" strokeDasharray="3 6" />
          <line x1="400" y1="20" x2="400" y2="240" strokeDasharray="3 6" />
        </g>

        {/* Visible vector spline guide */}
        <path
          d={shapeDef.guideD}
          fill="none"
          stroke="#1E2230"
          strokeWidth={1.25}
          strokeDasharray="4 6"
        />

        {/* Anchor control points */}
        {shapeDef.anchors.map(([ax, ay], idx) => (
          <g key={`anchor-${idx}`}>
            <circle cx={ax} cy={ay} r={5} fill="none" stroke={accentColor} strokeOpacity={0.35} />
            <circle cx={ax} cy={ay} r={2.2} fill={accentColor} fillOpacity={0.85} />
          </g>
        ))}

        {/* Kinetic textPath instances */}
        {items.map((idx) => (
          <text
            key={`tp-${idx}`}
            aria-hidden={idx > 0}
            fontSize={effectiveFontSize}
            fontWeight={600}
            letterSpacing="0.11em"
            dominantBaseline="central"
            fill="#ECEEF2"
            className="font-mono uppercase"
          >
            <textPath
              ref={(el) => {
                textPathRefs.current[idx] = el;
              }}
              href={`#${safePathId}`}
              startOffset="0"
            >
              {displayLabel}
              <tspan fill={accentColor}> //</tspan>
            </textPath>
          </text>
        ))}

        {/* Edge fade vignette for open curves */}
        {pathShape !== 'orbit' && (
          <rect
            x="0"
            y="0"
            width="800"
            height="260"
            fill={`url(#${safePathId}-fade)`}
            pointerEvents="none"
          />
        )}
      </svg>
    </div>
  );
};
