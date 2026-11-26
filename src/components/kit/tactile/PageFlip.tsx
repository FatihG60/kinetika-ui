import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';

export interface FolioPageContent {
  pageNumber: string;
  section: string;
  title: string;
  body: string;
  diagramVariant?: number;
  metrics?: { label: string; value: string }[];
}

export interface PageFlipLeaf {
  id: string;
  front: FolioPageContent;
  back: FolioPageContent;
}

export interface PageFlipProps {
  /** Hinged folio leaves forming double-page spreads */
  leaves?: PageFlipLeaf[];
  /** Turn animation duration in milliseconds */
  flipDurationMs?: number;
  /** CSS 3D perspective distance in pixels */
  perspective?: number;
  /** Accent color for active page numbers, schematics, and borders */
  accentColor?: string;
  /** Show bottom Prev / Next and folio pagination controls */
  showControls?: boolean;
  /** Optional outer wrapper className */
  className?: string;
}

const INSIDE_LEFT_COVER: FolioPageContent = {
  pageNumber: '00',
  section: 'MONOGRAPH // INDEX',
  title: 'Kinetika Spatial Folio',
  body: 'Architectural field studies on tactile mechanics, damped harmonic motion, and calibrated surface geometry.',
  diagramVariant: 0,
  metrics: [
    { label: 'EDITION', value: 'REV 4.2' },
    { label: 'BINDING', value: 'FOLIO 3D' },
  ],
};

const INSIDE_RIGHT_BACK: FolioPageContent = {
  pageNumber: '09',
  section: 'COLOPHON // END',
  title: 'Calibration Standard',
  body: 'All kinetic plates conform to Operate-mode luminance contrast ratios and 60 Hz deterministic spring integration.',
  diagramVariant: 4,
  metrics: [
    { label: 'FRAME', value: '16.6ms' },
    { label: 'GAMMA', value: 'SRGB' },
  ],
};

export const DEFAULT_FOLIO_LEAVES: PageFlipLeaf[] = [
  {
    id: 'leaf-1',
    front: {
      pageNumber: '01',
      section: 'PLATE I // STRUCTURE',
      title: 'Cantilever Equilibrium',
      body: 'Asymmetric load paths balance torsional shear across the primary steel tension spine.',
      diagramVariant: 1,
      metrics: [
        { label: 'SPAN', value: '42.0m' },
        { label: 'LOAD', value: '1.8 kN' },
      ],
    },
    back: {
      pageNumber: '02',
      section: 'PLATE II // OPTICS',
      title: 'Refractive Aperture',
      body: 'Concentric louvre baffles calibrate daylight incidence through stepped elevation planes.',
      diagramVariant: 2,
      metrics: [
        { label: 'ANGLE', value: '28 DEG' },
        { label: 'LUMEN', value: '640 LX' },
      ],
    },
  },
  {
    id: 'leaf-2',
    front: {
      pageNumber: '03',
      section: 'PLATE III // ACOUSTICS',
      title: 'Resonant Diffusion',
      body: 'Parabolic ribs disperse standing wavefronts across orthogonal concrete gallery bays.',
      diagramVariant: 3,
      metrics: [
        { label: 'DECAY', value: '0.72s' },
        { label: 'BAND', value: '480 Hz' },
      ],
    },
    back: {
      pageNumber: '04',
      section: 'PLATE IV // LATTICE',
      title: 'Geodesic Partition',
      body: 'Modular triangulated struts assemble into a self-supporting double-curvature dome.',
      diagramVariant: 4,
      metrics: [
        { label: 'NODES', value: '144' },
        { label: 'STRUTS', value: '410' },
      ],
    },
  },
  {
    id: 'leaf-3',
    front: {
      pageNumber: '05',
      section: 'PLATE V // KINEMATICS',
      title: 'Spring Dampening',
      body: 'Critically damped oscillation restores physical surfaces without ringing or overshoot.',
      diagramVariant: 5,
      metrics: [
        { label: 'ZETA', value: '0.88' },
        { label: 'TAU', value: '140ms' },
      ],
    },
    back: {
      pageNumber: '06',
      section: 'PLATE VI // FIELD',
      title: 'Vector Topology',
      body: 'Continuous directional gradients map pointer momentum across discrete pixel cells.',
      diagramVariant: 1,
      metrics: [
        { label: 'PITCH', value: '18px' },
        { label: 'GAIN', value: '0.45' },
      ],
    },
  },
  {
    id: 'leaf-4',
    front: {
      pageNumber: '07',
      section: 'PLATE VII // SHELL',
      title: 'Machined Enclosure',
      body: 'Hairline chamfered tolerances join anodized chassis panels into an unbroken plane.',
      diagramVariant: 2,
      metrics: [
        { label: 'BEVEL', value: '1.5mm' },
        { label: 'ALLOY', value: '6061' },
      ],
    },
    back: {
      pageNumber: '08',
      section: 'PLATE VIII // ARCHIVE',
      title: 'Index Verification',
      body: 'Every component plate ships self-contained with zero external runtime asset dependencies.',
      diagramVariant: 3,
      metrics: [
        { label: 'DEPS', value: 'ZERO' },
        { label: 'DPR', value: '2.0x' },
      ],
    },
  },
];

const FolioSchematicSvg: React.FC<{ variant: number; accentColor: string }> = ({
  variant,
  accentColor,
}) => {
  const mode = ((variant % 6) + 6) % 6;
  return (
    <svg
      viewBox="0 0 220 96"
      className="h-full w-full"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="220" height="96" rx="4" fill="#0B0E15" />
      <path d="M0 48H220M110 0V96" stroke="#181E2D" strokeWidth="1" />
      {mode === 0 && (
        <g stroke="#445170" strokeWidth="1.2">
          <rect x="34" y="20" width="152" height="56" rx="2" strokeDasharray="3 3" />
          <circle cx="110" cy="48" r="20" stroke={accentColor} strokeWidth="1.5" />
          <circle cx="110" cy="48" r="4" fill={accentColor} />
        </g>
      )}
      {mode === 1 && (
        <g stroke="#445170" strokeWidth="1.2">
          <polygon points="36,74 110,18 184,74" fill="#111726" />
          <line x1="110" y1="18" x2="110" y2="74" stroke={accentColor} strokeWidth="1.5" />
          <line x1="72" y1="46" x2="148" y2="46" />
        </g>
      )}
      {mode === 2 && (
        <g stroke="#445170" strokeWidth="1.2">
          {[36, 26, 16].map((r, i) => (
            <circle key={r} cx="110" cy="48" r={r} stroke={i === 1 ? accentColor : '#3B4662'} />
          ))}
          <circle cx="110" cy="48" r="4" fill={accentColor} />
        </g>
      )}
      {mode === 3 && (
        <path
          d="M24 68 Q68 18 110 48 T196 28"
          stroke={accentColor}
          strokeWidth="1.75"
          fill="none"
        />
      )}
      {mode === 4 && (
        <g stroke="#445170" strokeWidth="1.2">
          <polygon points="110,14 152,32 152,64 110,82 68,64 68,32" fill="#111726" />
          <polygon points="110,26 138,38 138,58 110,70 82,58 82,38" stroke={accentColor} />
        </g>
      )}
      {mode === 5 && (
        <path
          d="M20 72 C55 72, 65 20, 95 20 C125 20, 128 58, 152 58 C174 58, 180 44, 200 48"
          stroke={accentColor}
          strokeWidth="1.75"
        />
      )}
    </svg>
  );
};

const FolioPageFace: React.FC<{
  content: FolioPageContent;
  side: 'left' | 'right';
  accentColor: string;
}> = ({ content, side, accentColor }) => (
  <div
    className={`flex h-full w-full flex-col justify-between bg-[#10131C] p-3.5 sm:p-5 ${
      side === 'left'
        ? 'border-r border-[#1C2130]'
        : 'border-l border-[#1C2130]'
    }`}
  >
    {/* Top folio header */}
    <div className="flex items-center justify-between gap-2 font-mono text-[9.5px] sm:text-[10px]">
      <span className="truncate text-[#636875]">{content.section}</span>
      <span className="shrink-0 tabular-nums" style={{ color: accentColor }}>
        P.{content.pageNumber}
      </span>
    </div>

    {/* Schematic illustration */}
    <div className="my-2 h-[72px] sm:h-[96px] w-full overflow-hidden rounded border border-[#1E2230]">
      <FolioSchematicSvg variant={content.diagramVariant ?? 0} accentColor={accentColor} />
    </div>

    {/* Editorial body */}
    <div className="space-y-1.5">
      <h3 className="truncate text-[12.5px] sm:text-[14px] font-semibold text-[#ECEEF2]">
        {content.title}
      </h3>
      <p className="line-clamp-3 text-[10.5px] sm:text-[11.5px] leading-relaxed text-[#9499A6]">
        {content.body}
      </p>
    </div>

    {/* Bottom spec metrics */}
    <div className="mt-2 flex items-center justify-between border-t border-[#1E2230] pt-2 font-mono text-[9.5px] sm:text-[10px]">
      {(content.metrics ?? []).map((m) => (
        <div key={m.label} className="flex items-center gap-1.5">
          <span className="text-[#636875]">{m.label}</span>
          <span className="tabular-nums text-[#ECEEF2]">{m.value}</span>
        </div>
      ))}
    </div>
  </div>
);

export const PageFlip: React.FC<PageFlipProps> = ({
  leaves = DEFAULT_FOLIO_LEAVES,
  flipDurationMs = 650,
  perspective = 1400,
  accentColor = '#3B82F6',
  showControls = true,
  className = '',
}) => {
  const safeLeaves = useMemo(
    () => (leaves.length > 0 ? leaves : DEFAULT_FOLIO_LEAVES),
    [leaves],
  );
  const leafCount = safeLeaves.length;

  const [currentStep, setCurrentStep] = useState<number>(1);
  const stepRef = useRef<number>(1);

  const leafOuterRefs = useRef<(HTMLDivElement | null)[]>([]);
  const innerHalfRefs = useRef<(HTMLDivElement | null)[]>([]);
  const outerHalfRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sheenRefs = useRef<(HTMLDivElement | null)[]>([]);

  const animRef = useRef<{
    angles: number[];
    targets: number[];
  }>({
    angles: safeLeaves.map((_, idx) => (idx < 1 ? -180 : 0)),
    targets: safeLeaves.map((_, idx) => (idx < 1 ? -180 : 0)),
  });

  // Sync array lengths cleanly if leaves prop changes
  useEffect(() => {
    const a = animRef.current;
    if (a.angles.length !== leafCount) {
      a.angles = safeLeaves.map((_, idx) => (idx < stepRef.current ? -180 : 0));
      a.targets = safeLeaves.map((_, idx) => (idx < stepRef.current ? -180 : 0));
    }
  }, [leafCount, safeLeaves]);

  useEffect(() => {
    stepRef.current = currentStep;
    animRef.current.targets = safeLeaves.map((_, idx) => (idx < currentStep ? -180 : 0));
  }, [currentStep, safeLeaves]);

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

      const reduced = Boolean(reducedMotionMq?.matches);
      const speedDegPerSec = 180 / Math.max(0.18, flipDurationMs / 1000);
      const a = animRef.current;

      for (let i = 0; i < leafCount; i += 1) {
        const target = a.targets[i] ?? 0;
        let current = a.angles[i] ?? 0;
        const diff = target - current;

        let velocitySign = 0;
        if (reduced || Math.abs(diff) < 0.15) {
          current = target;
        } else {
          // Smooth speed curve that eases gently near endpoints
          const progressSin = Math.sin((Math.abs(current) / 180) * Math.PI);
          const stepRate = speedDegPerSec * (0.68 + progressSin * 0.72);
          const maxStep = stepRate * dt;
          if (Math.abs(diff) <= maxStep) {
            current = target;
          } else {
            current += Math.sign(diff) * maxStep;
          }
          velocitySign = Math.sign(diff);
        }

        a.angles[i] = current;

        const leafEl = leafOuterRefs.current[i];
        const innerEl = innerHalfRefs.current[i];
        const outerEl = outerHalfRefs.current[i];
        const sheenEl = sheenRefs.current[i];

        const rad = (Math.abs(current) * Math.PI) / 180;
        const midCurl = Math.sin(rad);
        // Outer segment trails slightly behind spine rotation to create realistic page arch
        const flexAngle =
          Math.abs(diff) > 0.2 ? -velocitySign * midCurl * 24 : 0;

        if (leafEl) {
          leafEl.style.zIndex = String(current > -90 ? leafCount - i : i + 1);
        }
        if (innerEl) {
          innerEl.style.transform = `rotateY(${current.toFixed(2)}deg)`;
        }
        if (outerEl) {
          outerEl.style.transform = `rotateY(${flexAngle.toFixed(2)}deg)`;
        }
        if (sheenEl) {
          sheenEl.style.opacity = (midCurl * 0.48).toFixed(3);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [flipDurationMs, leafCount]);

  const flipPrev = useCallback(() => {
    setCurrentStep((prev) => Math.max(0, prev - 1));
  }, []);

  const flipNext = useCallback(() => {
    setCurrentStep((prev) => Math.min(leafCount, prev + 1));
  }, [leafCount]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      flipPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      flipNext();
    }
  };

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={`flex w-full flex-col items-center gap-3.5 rounded-xl border border-[#1E2230] bg-[#0A0B0E] p-4 outline-none focus-visible:border-[#3B82F6] select-none ${className}`}
    >
      {/* Top status bar */}
      <div className="flex w-full max-w-[660px] items-center justify-between font-mono text-[10.5px] text-[#636875]">
        <div className="flex items-center gap-2">
          <BookOpen className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="text-[#9499A6]">3D ARCHITECTURAL FOLIO</span>
        </div>
        <span className="tabular-nums text-[#ECEEF2]">
          SPREAD {String(currentStep + 1).padStart(2, '0')} /{' '}
          {String(leafCount + 1).padStart(2, '0')}
        </span>
      </div>

      {/* 3D Book Stage */}
      <div
        className="relative w-full max-w-[660px] aspect-[1.58/1] min-h-[220px]"
        style={{ perspective: `${perspective}px` }}
      >
        <div
          className="relative h-full w-full rounded-xl border border-[#252B3D] bg-[#0B0D14] shadow-2xl"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Left base cover spread (visible at step 0) */}
          <div
            onClick={flipPrev}
            role="button"
            tabIndex={-1}
            aria-label="Previous spread"
            className="absolute inset-y-0 left-0 w-1/2 overflow-hidden rounded-l-xl cursor-pointer"
          >
            <FolioPageFace
              content={INSIDE_LEFT_COVER}
              side="left"
              accentColor={accentColor}
            />
          </div>

          {/* Right base cover spread (visible at final step) */}
          <div
            onClick={flipNext}
            role="button"
            tabIndex={-1}
            aria-label="Next spread"
            className="absolute inset-y-0 right-0 w-1/2 overflow-hidden rounded-r-xl cursor-pointer"
          >
            <FolioPageFace
              content={INSIDE_RIGHT_BACK}
              side="right"
              accentColor={accentColor}
            />
          </div>

          {/* Hinged Two-Segment Curved Leaves */}
          {safeLeaves.map((leaf, idx) => (
            <div
              key={leaf.id}
              ref={(el) => {
                leafOuterRefs.current[idx] = el;
              }}
              style={{
                transformStyle: 'preserve-3d',
                zIndex: idx < currentStep ? idx + 1 : leafCount - idx,
              }}
              className="pointer-events-none absolute inset-y-0 left-1/2 w-1/2"
            >
              {/* Inner spine segment (50% of page width, anchored at center spine) */}
              <div
                ref={(el) => {
                  innerHalfRefs.current[idx] = el;
                }}
                style={{
                  transformStyle: 'preserve-3d',
                  transformOrigin: '0% 50%',
                }}
                className="relative h-full w-1/2 will-change-transform"
              >
                {/* Inner Front Half (left 0..50% of front page) */}
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    flipNext();
                  }}
                  style={{ backfaceVisibility: 'hidden' }}
                  className="pointer-events-auto absolute inset-0 overflow-hidden cursor-pointer"
                >
                  <div className="h-full w-[200%]">
                    <FolioPageFace
                      content={leaf.front}
                      side="right"
                      accentColor={accentColor}
                    />
                  </div>
                </div>

                {/* Inner Back Half (right 50..100% of back page) */}
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    flipPrev();
                  }}
                  style={{
                    backfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                  }}
                  className="pointer-events-auto absolute inset-0 overflow-hidden cursor-pointer"
                >
                  <div className="h-full w-[200%] -translate-x-1/2">
                    <FolioPageFace
                      content={leaf.back}
                      side="left"
                      accentColor={accentColor}
                    />
                  </div>
                </div>

                {/* Outer fore-edge curved segment (nested at left: 100% of inner half) */}
                <div
                  ref={(el) => {
                    outerHalfRefs.current[idx] = el;
                  }}
                  style={{
                    transformStyle: 'preserve-3d',
                    transformOrigin: '0% 50%',
                  }}
                  className="absolute inset-y-0 left-full w-full will-change-transform"
                >
                  {/* Outer Front Half (right 50..100% of front page) */}
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      flipNext();
                    }}
                    style={{ backfaceVisibility: 'hidden' }}
                    className="pointer-events-auto absolute inset-0 overflow-hidden rounded-r-xl cursor-pointer"
                  >
                    <div className="h-full w-[200%] -translate-x-1/2">
                      <FolioPageFace
                        content={leaf.front}
                        side="right"
                        accentColor={accentColor}
                      />
                    </div>
                  </div>

                  {/* Outer Back Half (left 0..50% of back page) */}
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      flipPrev();
                    }}
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                    className="pointer-events-auto absolute inset-0 overflow-hidden rounded-l-xl cursor-pointer"
                  >
                    <div className="h-full w-[200%]">
                      <FolioPageFace
                        content={leaf.back}
                        side="left"
                        accentColor={accentColor}
                      />
                    </div>
                  </div>

                  {/* Dynamic curl specular highlight */}
                  <div
                    ref={(el) => {
                      sheenRefs.current[idx] = el;
                    }}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-black/25 opacity-0"
                  />
                </div>
              </div>
            </div>
          ))}

          {/* Central spine crease shadow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 z-40 w-8 -translate-x-1/2 bg-gradient-to-r from-black/35 via-black/60 to-black/35 opacity-60"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 z-40 w-px -translate-x-1/2 bg-[#2A2F40]"
          />
        </div>
      </div>

      {/* Pagination Controls */}
      {showControls && (
        <div className="flex w-full max-w-[660px] items-center justify-between gap-2">
          <button
            type="button"
            onClick={flipPrev}
            disabled={currentStep <= 0}
            className="flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11.5px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Prev</span>
          </button>

          <div className="flex items-center gap-1.5">
            {Array.from({ length: leafCount + 1 }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Jump to spread ${i + 1}`}
                onClick={() => setCurrentStep(i)}
                className="h-1.5 rounded-full transition-all cursor-pointer"
                style={{
                  width: i === currentStep ? '18px' : '6px',
                  backgroundColor: i === currentStep ? accentColor : '#2A2F40',
                }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={flipNext}
            disabled={currentStep >= leafCount}
            className="flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[11.5px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      )}
    </div>
  );
};
