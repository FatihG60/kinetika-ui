import React, { useEffect, useId, useRef, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  RefreshCw,
  SearchX,
  ShieldAlert,
  WifiOff,
} from 'lucide-react';

export type EmptyScenarioId = 'no-results' | 'offline-sync' | 'clean-inbox' | 'access-denied';

export interface EmptyStateCanvasProps {
  /** Architectural empty-state scenario preset */
  scenario?: EmptyScenarioId;
  /** Maximum 3D parallax tilt angle in degrees (0 to 12) */
  tiltIntensity?: number;
  /** Procedural blueprint SVG grid cell size in pixels (16 to 40) */
  gridDensity?: number;
  /** Displays diagnostic error/status code badge above headline */
  showTelemetryTag?: boolean;
  /** Primary accent color for SVG blueprint lines and primary CTA */
  accentColor?: string;
  /** Optional callback fired when primary CTA is pressed */
  onPrimaryAction?: (scenario: EmptyScenarioId) => void;
  /** Optional callback fired when secondary CTA is pressed */
  onSecondaryAction?: (scenario: EmptyScenarioId) => void;
  /** Optional outer container className */
  className?: string;
}

interface ScenarioConfig {
  id: EmptyScenarioId;
  tabLabel: string;
  code: string;
  title: string;
  description: string;
  primaryCta: string;
  secondaryCta: string;
}

const SCENARIOS: ScenarioConfig[] = [
  {
    id: 'no-results',
    tabLabel: 'No Results',
    code: 'ERR_EMPTY_QUERY',
    title: 'No Matching Traces Found',
    description:
      'Your active query filter excluded all indexed spans in the current 24h retention window.',
    primaryCta: 'Clear Query Filters',
    secondaryCta: 'Expand Time Window',
  },
  {
    id: 'offline-sync',
    tabLabel: 'Offline Sync',
    code: 'SYNC_LINK_PAUSED',
    title: 'Edge Telemetry Disconnected',
    description:
      'Local mutation queue is buffering cleanly offline until upstream websocket handshake resumes.',
    primaryCta: 'Retry Connection',
    secondaryCta: 'Inspect Local Queue',
  },
  {
    id: 'clean-inbox',
    tabLabel: 'Clean Inbox',
    code: 'QUEUE_ZERO_NOMINAL',
    title: 'All Incident Alerts Resolved',
    description:
      'Zero pending review threads or anomalous cluster alerts require operator acknowledgment.',
    primaryCta: 'Create Alert Rule',
    secondaryCta: 'View Resolved Log',
  },
  {
    id: 'access-denied',
    tabLabel: 'Access Denied',
    code: 'RBAC_POLICY_DENY',
    title: 'Enclave Scope Restricted',
    description:
      'Current session certificate lacks Maintainer capability for production hardware key rotation.',
    primaryCta: 'Request Elevation',
    secondaryCta: 'Review Policy',
  },
];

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

function renderScenarioIcon(id: EmptyScenarioId, color: string) {
  const cls = 'h-5 w-5';
  switch (id) {
    case 'no-results':
      return <SearchX className={cls} style={{ color }} strokeWidth={1.6} />;
    case 'offline-sync':
      return <WifiOff className={cls} style={{ color: '#F59E0B' }} strokeWidth={1.6} />;
    case 'clean-inbox':
      return <CheckCircle2 className={cls} style={{ color: '#22C55E' }} strokeWidth={1.6} />;
    case 'access-denied':
      return <Lock className={cls} style={{ color: '#EF4444' }} strokeWidth={1.6} />;
  }
}

export const EmptyStateCanvas: React.FC<EmptyStateCanvasProps> = ({
  scenario = 'no-results',
  tiltIntensity = 6,
  gridDensity = 24,
  showTelemetryTag = true,
  accentColor = '#3B82F6',
  onPrimaryAction,
  onSecondaryAction,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const safeTilt = Math.max(0, Math.min(12, Number.isFinite(tiltIntensity) ? tiltIntensity : 6));
  const safeGrid = Math.max(16, Math.min(40, Number.isFinite(gridDensity) ? gridDensity : 24));

  const [activeScenario, setActiveScenario] = useState<EmptyScenarioId>(scenario);
  const [reducedMotion, setReducedMotion] = useState<boolean>(getReducedMotion);
  const [actionFeedback, setActionFeedback] = useState<string>('');

  const cardRef = useRef<HTMLDivElement | null>(null);
  const gridLayerRef = useRef<HTMLDivElement | null>(null);
  const emblemRef = useRef<HTMLDivElement | null>(null);

  const tiltRef = useRef<{ rx: number; ry: number; trx: number; try_: number }>({
    rx: 0,
    ry: 0,
    trx: 0,
    try_: 0,
  });
  const intensityRef = useRef<number>(safeTilt);
  const rafIdRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  intensityRef.current = safeTilt;

  useEffect(() => {
    setActiveScenario(scenario);
  }, [scenario]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion || safeTilt <= 0) {
      tiltRef.current = { rx: 0, ry: 0, trx: 0, try_: 0 };
      if (emblemRef.current) {
        emblemRef.current.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
      }
      if (gridLayerRef.current) {
        gridLayerRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
      }
      return;
    }

    lastTimeRef.current = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = now;
      const t = tiltRef.current;
      const alpha = 1 - Math.exp(-10 * dt);
      t.rx += (t.trx - t.rx) * alpha;
      t.ry += (t.try_ - t.ry) * alpha;

      if (emblemRef.current) {
        emblemRef.current.style.transform = `perspective(900px) rotateX(${t.rx.toFixed(2)}deg) rotateY(${t.ry.toFixed(2)}deg)`;
      }
      if (gridLayerRef.current) {
        const px = -t.ry * 1.1;
        const py = t.rx * 1.1;
        gridLayerRef.current.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0px)`;
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafIdRef.current) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
    };
  }, [reducedMotion, safeTilt]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || intensityRef.current <= 0) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    tiltRef.current.trx = -ny * intensityRef.current;
    tiltRef.current.try_ = nx * intensityRef.current;
  };

  const handlePointerLeave = () => {
    tiltRef.current.trx = 0;
    tiltRef.current.try_ = 0;
  };

  const config = SCENARIOS.find((s) => s.id === activeScenario) ?? SCENARIOS[0];
  const patternId = `blueprint-grid-${uid}`;
  const maskId = `blueprint-mask-${uid}`;
  const motifColor =
    activeScenario === 'offline-sync'
      ? '#F59E0B'
      : activeScenario === 'clean-inbox'
        ? '#22C55E'
        : activeScenario === 'access-denied'
          ? '#EF4444'
          : accentColor;

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative flex min-h-[390px] w-full max-w-[660px] flex-col overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Scenario Selector Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#12151E] px-4 py-2.5 select-none">
        <div className="flex flex-wrap items-center gap-1 rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5">
          {SCENARIOS.map((item) => {
            const active = item.id === activeScenario;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveScenario(item.id);
                  setActionFeedback('');
                }}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#192338] text-[#ECEEF2]'
                    : 'text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                {item.tabLabel}
              </button>
            );
          })}
        </div>

        <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
          GRID {safeGrid}px · TILT {safeTilt}deg
        </span>
      </div>

      {/* Procedural Architectural Canvas */}
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-[#0A0B0E] px-6 py-8 text-center">
        {/* Parallax SVG Blueprint Grid Layer */}
        <div
          ref={gridLayerRef}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-6"
        >
          <svg className="h-full w-full">
            <defs>
              <pattern
                id={patternId}
                width={safeGrid}
                height={safeGrid}
                patternUnits="userSpaceOnUse"
              >
                <path
                  d={`M ${safeGrid} 0 L 0 0 0 ${safeGrid}`}
                  fill="none"
                  stroke="#1C2130"
                  strokeWidth="1"
                />
                <circle cx="0" cy="0" r="1" fill="#2A3044" />
              </pattern>
              <radialGradient id={maskId} cx="50%" cy="46%" r="55%">
                <stop offset="0%" stopColor="white" stopOpacity="1" />
                <stop offset="100%" stopColor="white" stopOpacity="0" />
              </radialGradient>
              <mask id={`${maskId}-m`}>
                <rect width="100%" height="100%" fill={`url(#${maskId})`} />
              </mask>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${patternId})`} mask={`url(#${maskId}-m)`} />
          </svg>
        </div>

        {/* Center Tilt Architectural Vector Emblem */}
        <div ref={emblemRef} className="relative z-10 flex flex-col items-center">
          <div className="relative flex h-28 w-44 items-center justify-center">
            <svg
              width="176"
              height="112"
              viewBox="0 0 176 112"
              fill="none"
              aria-hidden="true"
              className="absolute inset-0"
            >
              {/* Projection Crosshairs */}
              <line x1="8" y1="56" x2="168" y2="56" stroke="#1E2230" strokeDasharray="3 3" />
              <line x1="88" y1="6" x2="88" y2="106" stroke="#1E2230" strokeDasharray="3 3" />
              {/* Isometric Architectural Frame */}
              <rect
                x="44"
                y="18"
                width="88"
                height="76"
                rx="10"
                stroke="#232838"
                strokeDasharray="4 4"
              />
              <circle cx="88" cy="56" r="40" stroke={hexToRgba(motifColor, 0.25)} strokeWidth="1" />
              <circle cx="88" cy="56" r="28" stroke={hexToRgba(motifColor, 0.45)} strokeWidth="1.2" />
              {/* Corner Calibration Ticks */}
              <path d="M38 24 L38 14 L48 14" stroke="#2A2F40" strokeWidth="1.2" />
              <path d="M138 24 L138 14 L128 14" stroke="#2A2F40" strokeWidth="1.2" />
              <path d="M38 88 L38 98 L48 98" stroke="#2A2F40" strokeWidth="1.2" />
              <path d="M138 88 L138 98 L128 98" stroke="#2A2F40" strokeWidth="1.2" />
            </svg>

            <div
              className="relative flex h-12 w-12 items-center justify-center rounded-xl border bg-[#12151E] shadow-lg"
              style={{ borderColor: hexToRgba(motifColor, 0.55) }}
            >
              {renderScenarioIcon(activeScenario, accentColor)}
            </div>
          </div>

          {showTelemetryTag && (
            <span
              className="mt-1 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px]"
              style={{
                borderColor: hexToRgba(motifColor, 0.35),
                backgroundColor: hexToRgba(motifColor, 0.1),
                color: motifColor,
              }}
            >
              <ShieldAlert className="h-2.5 w-2.5" strokeWidth={1.6} />
              <span>{config.code}</span>
            </span>
          )}

          <h3 className="mt-3 text-[16px] font-semibold tracking-tight text-[#ECEEF2]">
            {config.title}
          </h3>
          <p className="mt-1.5 max-w-md text-[12.5px] leading-relaxed text-[#9499A6]">
            {config.description}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setActionFeedback(`Primary: ${config.primaryCta}`);
                onPrimaryAction?.(activeScenario);
              }}
              style={{ backgroundColor: accentColor }}
              className="inline-flex h-8 items-center gap-1.5 rounded-md px-3.5 text-[12px] font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{config.primaryCta}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActionFeedback(`Secondary: ${config.secondaryCta}`);
                onSecondaryAction?.(activeScenario);
              }}
              className="inline-flex h-8 items-center rounded-md border border-[#2A2F40] bg-[#161922] px-3.5 text-[12px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 hover:bg-[#1C202B] cursor-pointer"
            >
              {config.secondaryCta}
            </button>
          </div>

          {actionFeedback && (
            <div className="mt-3 rounded border border-[#2A2F40] bg-[#12151E] px-2.5 py-1 font-mono text-[10.5px] text-[#9499A6]">
              DISPATCHED // {actionFeedback}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
