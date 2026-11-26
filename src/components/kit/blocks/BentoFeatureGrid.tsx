import React, { useEffect, useId, useRef, useState } from 'react';
import { Activity, Check, Code2, Copy, Cpu, Radio, Sliders } from 'lucide-react';

export interface BentoFeatureGridProps {
  /** Radius in pixels for the unified cursor border-spotlight across tiles */
  spotlightRadius?: number;
  /** Reduces inner padding and vertical rhythm for denser layouts */
  compact?: boolean;
  /** Primary accent color used across spotlight border glow and micro-visuals */
  accentColor?: string;
  /** Optional outer container className */
  className?: string;
}

interface RadarBlip {
  id: string;
  label: string;
  angleDeg: number;
  radiusPct: number;
  rtt: string;
}

const RADAR_BLIPS: RadarBlip[] = [
  { id: 'iad', label: 'iad-01', angleDeg: 42, radiusPct: 58, rtt: '1.2ms' },
  { id: 'fra', label: 'fra-02', angleDeg: 158, radiusPct: 72, rtt: '3.4ms' },
  { id: 'nrt', label: 'nrt-04', angleDeg: 274, radiusPct: 48, rtt: '5.1ms' },
];

const LATENCY_POINTS = [24, 22, 27, 19, 17, 21, 15, 14, 16, 12, 11, 13, 10, 12];

interface ClusterNode {
  id: string;
  region: string;
  load: number;
  rtt: string;
}

const CLUSTER_NODES: ClusterNode[] = [
  { id: 'us-east', region: 'US-EAST', load: 42, rtt: '1.2 ms' },
  { id: 'eu-west', region: 'EU-WEST', load: 58, rtt: '2.8 ms' },
  { id: 'ap-tokyo', region: 'AP-TOKYO', load: 34, rtt: '4.6 ms' },
  { id: 'sa-east', region: 'SA-EAST', load: 29, rtt: '6.1 ms' },
];

const CODE_LINES = [
  "import { createSpring } from '@kinetika/core';",
  '',
  'export const runtime = createSpring({',
  "  mode: 'operate',",
  '  dtClampSec: 0.05,',
  '  stiffness: 240,',
  '});',
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return `rgba(59, 130, 246, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const BentoFeatureGrid: React.FC<BentoFeatureGridProps> = ({
  spotlightRadius = 240,
  compact = false,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const sparkGradId = `bento-spark-${uid}`;
  const radarGradId = `bento-radar-${uid}`;
  const gridRef = useRef<HTMLDivElement | null>(null);
  const tileRefs = useRef<(HTMLDivElement | null)[]>([null, null, null, null, null]);
  const borderGlowRefs = useRef<(HTMLDivElement | null)[]>([null, null, null, null, null]);
  const surfaceGlowRefs = useRef<(HTMLDivElement | null)[]>([null, null, null, null, null]);
  const radarArmRef = useRef<SVGGElement | null>(null);

  const radiusRef = useRef<number>(spotlightRadius);
  const accentRef = useRef<string>(accentColor);
  useEffect(() => {
    radiusRef.current = Number.isFinite(spotlightRadius) ? spotlightRadius : 240;
    accentRef.current = accentColor;
  }, [spotlightRadius, accentColor]);

  // Interactive states inside Bento micro-visuals
  const [toggleStates, setToggleStates] = useState<{
    zeroCopy: boolean;
    edgeCache: boolean;
    strictGuard: boolean;
  }>({
    zeroCopy: true,
    edgeCache: true,
    strictGuard: false,
  });
  const [activeNodeId, setActiveNodeId] = useState<string>('us-east');
  const [copiedSnippet, setCopiedSnippet] = useState<boolean>(false);
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Unified cursor border-spotlight + radar sweep loop
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return undefined;

    let reduced = prefersReducedMotion();
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
    };
    mql?.addEventListener('change', onMotionChange);

    const pointer = {
      active: false,
      clientX: -9999,
      clientY: -9999,
      smoothX: -9999,
      smoothY: -9999,
      strength: 0,
      radarAngle: 35,
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointer.active) {
        pointer.smoothX = e.clientX;
        pointer.smoothY = e.clientY;
      }
      pointer.active = true;
      pointer.clientX = e.clientX;
      pointer.clientY = e.clientY;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    grid.addEventListener('pointermove', onPointerMove);
    grid.addEventListener('pointerleave', onPointerLeave);

    let rafId = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
        return;
      }

      if (lastTime === 0) {
        lastTime = now;
      }
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      // Smooth radar sweep
      if (!reduced) {
        pointer.radarAngle = (pointer.radarAngle + dt * 72) % 360;
      }
      if (radarArmRef.current) {
        radarArmRef.current.setAttribute(
          'transform',
          `rotate(${pointer.radarAngle.toFixed(2)} 60 60)`,
        );
      }

      // Unified cursor border-spotlight tracking across all 5 tiles
      const targetStrength = pointer.active ? 1 : 0;
      const damp = reduced ? 1 : 1 - Math.exp(-16 * dt);
      pointer.strength += (targetStrength - pointer.strength) * damp;
      pointer.smoothX += (pointer.clientX - pointer.smoothX) * damp;
      pointer.smoothY += (pointer.clientY - pointer.smoothY) * damp;

      const rad = Math.max(80, radiusRef.current);
      const accent = accentRef.current;

      for (let i = 0; i < 5; i++) {
        const tile = tileRefs.current[i];
        const borderEl = borderGlowRefs.current[i];
        const surfaceEl = surfaceGlowRefs.current[i];
        if (!tile || !borderEl || !surfaceEl) continue;

        if (pointer.strength < 0.005) {
          borderEl.style.opacity = '0';
          surfaceEl.style.opacity = '0';
          continue;
        }

        const rect = tile.getBoundingClientRect();
        const lx = pointer.smoothX - rect.left;
        const ly = pointer.smoothY - rect.top;

        borderEl.style.opacity = pointer.strength.toFixed(3);
        borderEl.style.background = `radial-gradient(${rad}px circle at ${lx.toFixed(1)}px ${ly.toFixed(1)}px, ${hexToRgba(accent, 0.92)}, ${hexToRgba('#ECEEF2', 0.35)} 45%, transparent 78%)`;

        surfaceEl.style.opacity = (pointer.strength * 0.95).toFixed(3);
        surfaceEl.style.background = `radial-gradient(${(rad * 1.15).toFixed(0)}px circle at ${lx.toFixed(1)}px ${ly.toFixed(1)}px, ${hexToRgba(accent, 0.09)}, transparent 72%)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    const onVisibility = () => {
      if (!document.hidden) lastTime = 0;
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(rafId);
      grid.removeEventListener('pointermove', onPointerMove);
      grid.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      mql?.removeEventListener('change', onMotionChange);
    };
  }, []);

  const sparkW = 360;
  const sparkH = 88;
  const sparkPoints = LATENCY_POINTS.map((val, idx) => {
    const x = (idx / (LATENCY_POINTS.length - 1)) * (sparkW - 16) + 8;
    const y = sparkH - 12 - ((val - 8) / 24) * (sparkH - 24);
    return { x, y, val };
  });
  const sparkLinePath = sparkPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const sparkAreaPath = `${sparkLinePath} L ${sparkPoints[sparkPoints.length - 1].x.toFixed(1)} ${sparkH - 6} L ${sparkPoints[0].x.toFixed(1)} ${sparkH - 6} Z`;

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(CODE_LINES.join('\n'));
      setCopiedSnippet(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedSnippet(false), 1400);
    } catch {
      // Clipboard unavailable
    }
  };

  const tilePad = compact ? 'p-3.5' : 'p-5';
  const gridGap = compact ? 'gap-2.5' : 'gap-3.5';
  const enabledCount = Object.values(toggleStates).filter(Boolean).length;
  const activePoint =
    hoveredPointIdx !== null && sparkPoints[hoveredPointIdx]
      ? sparkPoints[hoveredPointIdx]
      : sparkPoints[sparkPoints.length - 1];

  return (
    <section
      className={`@container w-full rounded-xl border border-[#1E2230] bg-[#0A0B0E] ${compact ? 'p-3.5' : 'p-5'} ${className}`}
    >
      <div
        ref={gridRef}
        className={`grid grid-cols-1 @[640px]:grid-cols-6 ${gridGap}`}
      >
        {/* TILE 1: Latency Sparkline (4 cols) */}
        <div
          ref={(el) => {
            tileRefs.current[0] = el;
          }}
          className="relative overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] @[640px]:col-span-4"
        >
          <div
            ref={(el) => {
              borderGlowRefs.current[0] = el;
            }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-xl p-[1px]"
            style={{
              WebkitMask:
                'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              opacity: 0,
            }}
          />
          <div
            ref={(el) => {
              surfaceGlowRefs.current[0] = el;
            }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ opacity: 0 }}
          />
          <div className={`relative z-10 flex h-full flex-col justify-between ${tilePad}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.5} />
                  <span className="text-[13.5px] font-semibold text-[#ECEEF2]">
                    Sub-Millisecond Frame Dispatch
                  </span>
                </div>
                <p className="mt-1 text-[12px] text-[#9499A6]">
                  Deterministic render loop clamped against tab-background spikes.
                </p>
              </div>
              <div className="text-right font-mono tabular-nums">
                <div className="text-[15px] font-semibold text-[#ECEEF2]">
                  {(activePoint.val * 0.12).toFixed(2)} ms
                </div>
                <div className="text-[10px] text-[#636875]">
                  {hoveredPointIdx !== null ? `SAMPLE #${hoveredPointIdx + 1}` : 'P99 BUDGET'}
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-2.5">
              <svg
                viewBox={`0 0 ${sparkW} ${sparkH}`}
                className="h-[88px] w-full overflow-visible"
                onPointerLeave={() => setHoveredPointIdx(null)}
              >
                <defs>
                  <linearGradient id={sparkGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
                    <stop offset="100%" stopColor={accentColor} stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <line
                  x1="8"
                  y1={sparkH * 0.35}
                  x2={sparkW - 8}
                  y2={sparkH * 0.35}
                  stroke="#1E2230"
                  strokeDasharray="3 3"
                />
                <line
                  x1="8"
                  y1={sparkH * 0.7}
                  x2={sparkW - 8}
                  y2={sparkH * 0.7}
                  stroke="#1E2230"
                  strokeDasharray="3 3"
                />
                <path d={sparkAreaPath} fill={`url(#${sparkGradId})`} />
                <path
                  d={sparkLinePath}
                  fill="none"
                  stroke={accentColor}
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {sparkPoints.map((pt, idx) => (
                  <g key={`sp-${idx}`}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={hoveredPointIdx === idx ? 4 : 2}
                      fill={hoveredPointIdx === idx ? '#ECEEF2' : accentColor}
                      opacity={hoveredPointIdx === idx ? 1 : 0.65}
                    />
                    <rect
                      x={pt.x - 10}
                      y={0}
                      width={20}
                      height={sparkH}
                      fill="transparent"
                      className="cursor-crosshair"
                      onPointerEnter={() => setHoveredPointIdx(idx)}
                    />
                  </g>
                ))}
              </svg>
            </div>
          </div>
        </div>

        {/* TILE 2: Live Toggle Cluster (2 cols) */}
        <div
          ref={(el) => {
            tileRefs.current[1] = el;
          }}
          className="relative overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] @[640px]:col-span-2"
        >
          <div
            ref={(el) => {
              borderGlowRefs.current[1] = el;
            }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-xl p-[1px]"
            style={{
              WebkitMask:
                'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              opacity: 0,
            }}
          />
          <div
            ref={(el) => {
              surfaceGlowRefs.current[1] = el;
            }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ opacity: 0 }}
          />
          <div className={`relative z-10 flex h-full flex-col justify-between ${tilePad}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.5} />
                <span className="text-[13.5px] font-semibold text-[#ECEEF2]">Runtime Flags</span>
              </div>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
                {enabledCount}/3 ON
              </span>
            </div>

            <div className="mt-3.5 space-y-2">
              {(
                [
                  { key: 'zeroCopy', label: 'Zero-Copy IPC' },
                  { key: 'edgeCache', label: 'Edge Cache' },
                  { key: 'strictGuard', label: 'Strict Guard' },
                ] as const
              ).map((item) => {
                const on = toggleStates[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="switch"
                    aria-checked={on}
                    onClick={() =>
                      setToggleStates((prev) => ({
                        ...prev,
                        [item.key]: !prev[item.key],
                      }))
                    }
                    className="flex w-full items-center justify-between rounded-lg border border-[#1E2230] bg-[#0A0B0E] px-3 py-2 text-left transition-colors hover:border-[#2A2F40] cursor-pointer"
                  >
                    <span className="font-mono text-[11.5px] text-[#ECEEF2]">{item.label}</span>
                    <span
                      className="relative inline-flex h-4 w-7 items-center rounded-full border transition-colors"
                      style={{
                        backgroundColor: on ? accentColor : '#161922',
                        borderColor: on ? accentColor : '#2A2F40',
                      }}
                    >
                      <span
                        className={`inline-block h-2.5 w-2.5 rounded-full bg-[#ECEEF2] transition-transform duration-150 ${
                          on ? 'translate-x-[14px]' : 'translate-x-[2px]'
                        }`}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* TILE 3: Radial Radar (2 cols) */}
        <div
          ref={(el) => {
            tileRefs.current[2] = el;
          }}
          className="relative overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] @[640px]:col-span-2"
        >
          <div
            ref={(el) => {
              borderGlowRefs.current[2] = el;
            }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-xl p-[1px]"
            style={{
              WebkitMask:
                'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              opacity: 0,
            }}
          />
          <div
            ref={(el) => {
              surfaceGlowRefs.current[2] = el;
            }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ opacity: 0 }}
          />
          <div className={`relative z-10 flex h-full flex-col justify-between ${tilePad}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Radio className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.5} />
                <span className="text-[13.5px] font-semibold text-[#ECEEF2]">Mesh Radar</span>
              </div>
              <span className="font-mono text-[10px] text-[#636875]">3 NODES</span>
            </div>

            <div className="my-2 flex items-center justify-center">
              <svg viewBox="0 0 120 120" className="h-[116px] w-[116px]">
                <defs>
                  <linearGradient id={radarGradId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={accentColor} stopOpacity="0.45" />
                    <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
                  </linearGradient>
                </defs>
                <circle cx="60" cy="60" r="50" fill="#0A0B0E" stroke="#1E2230" />
                <circle cx="60" cy="60" r="34" fill="none" stroke="#1E2230" strokeDasharray="2 3" />
                <circle cx="60" cy="60" r="18" fill="none" stroke="#1E2230" />
                <line x1="10" y1="60" x2="110" y2="60" stroke="#1E2230" />
                <line x1="60" y1="10" x2="60" y2="110" stroke="#1E2230" />

                <g ref={radarArmRef} transform="rotate(35 60 60)">
                  <path
                    d="M 60 60 L 60 10 A 50 50 0 0 1 99 29 Z"
                    fill={`url(#${radarGradId})`}
                  />
                  <line x1="60" y1="60" x2="60" y2="10" stroke={accentColor} strokeWidth="1.5" />
                </g>

                {RADAR_BLIPS.map((blip) => {
                  const rad = (blip.angleDeg * Math.PI) / 180;
                  const dist = (blip.radiusPct / 100) * 48;
                  const bx = 60 + Math.cos(rad) * dist;
                  const by = 60 + Math.sin(rad) * dist;
                  return (
                    <g key={blip.id}>
                      <circle cx={bx} cy={by} r="3" fill={accentColor} />
                      <circle
                        cx={bx}
                        cy={by}
                        r="6"
                        fill="none"
                        stroke={accentColor}
                        strokeOpacity="0.35"
                      />
                    </g>
                  );
                })}
                <circle cx="60" cy="60" r="2.5" fill="#ECEEF2" />
              </svg>
            </div>

            <div className="flex items-center justify-between font-mono text-[10px] text-[#9499A6]">
              {RADAR_BLIPS.map((b) => (
                <span key={b.id} className="tabular-nums">
                  {b.label} {b.rtt}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* TILE 4: Mini Code Card (2 cols) */}
        <div
          ref={(el) => {
            tileRefs.current[3] = el;
          }}
          className="relative overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] @[640px]:col-span-2"
        >
          <div
            ref={(el) => {
              borderGlowRefs.current[3] = el;
            }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-xl p-[1px]"
            style={{
              WebkitMask:
                'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              opacity: 0,
            }}
          />
          <div
            ref={(el) => {
              surfaceGlowRefs.current[3] = el;
            }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ opacity: 0 }}
          />
          <div className={`relative z-10 flex h-full flex-col justify-between ${tilePad}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code2 className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.5} />
                <span className="text-[13.5px] font-semibold text-[#ECEEF2]">Typed Kernel</span>
              </div>
              <button
                type="button"
                onClick={handleCopySnippet}
                aria-label="Copy snippet"
                className="flex h-6 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
              >
                {copiedSnippet ? (
                  <>
                    <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.75} />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3 text-[#9499A6]" strokeWidth={1.5} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-3 overflow-x-auto rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-2.5 font-mono text-[10.5px] leading-relaxed">
              {CODE_LINES.map((line, i) => (
                <div key={`code-${i}`} className="flex gap-2.5 whitespace-pre">
                  <span className="w-3 shrink-0 select-none text-right tabular-nums text-[#636875]">
                    {i + 1}
                  </span>
                  <span className={i === 0 ? 'text-[#60A5FA]' : 'text-[#ECEEF2]'}>
                    {line || ' '}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* TILE 5: Node Status (2 cols) */}
        <div
          ref={(el) => {
            tileRefs.current[4] = el;
          }}
          className="relative overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] @[640px]:col-span-2"
        >
          <div
            ref={(el) => {
              borderGlowRefs.current[4] = el;
            }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-xl p-[1px]"
            style={{
              WebkitMask:
                'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              opacity: 0,
            }}
          />
          <div
            ref={(el) => {
              surfaceGlowRefs.current[4] = el;
            }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ opacity: 0 }}
          />
          <div className={`relative z-10 flex h-full flex-col justify-between ${tilePad}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.5} />
                <span className="text-[13.5px] font-semibold text-[#ECEEF2]">Node Status</span>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#22C55E]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                ONLINE
              </span>
            </div>

            <div className="mt-3 space-y-1.5">
              {CLUSTER_NODES.map((node) => {
                const selected = node.id === activeNodeId;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setActiveNodeId(node.id)}
                    className="flex w-full items-center justify-between rounded-md border px-2.5 py-1.5 text-left transition-colors cursor-pointer"
                    style={{
                      backgroundColor: selected ? '#161922' : '#0A0B0E',
                      borderColor: selected ? hexToRgba(accentColor, 0.55) : '#1E2230',
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: selected ? accentColor : '#22C55E' }}
                      />
                      <span className="font-mono text-[11px] text-[#ECEEF2]">{node.region}</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[10.5px] tabular-nums">
                      <span className="text-[#636875]">{node.load}%</span>
                      <span className="text-[#9499A6]">{node.rtt}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
