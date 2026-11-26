import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, MousePointer2, Pause, Play, Radio, Wifi } from 'lucide-react';

export interface CursorPeer {
  id: string;
  name: string;
  initials: string;
  role: string;
  action: string;
  color: string;
  /** Parametric orbit parameters in normalized 0..1 stage space */
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  freqX: number;
  freqY: number;
  phase: number;
}

export interface LiveCursorPresenceProps {
  /** Number of simulated peer cursors visible on the stage (1 to 3) */
  peerCount?: number;
  /** Playback speed multiplier for peer cursor motion (0.4 to 2.0) */
  speed?: number;
  /** Renders fading SVG motion breadcrumbs behind each peer cursor */
  showTrails?: boolean;
  /** Displays live micro-action labels beside each peer cursor badge */
  showStatusTags?: boolean;
  /** Primary accent hex color for local ping ripples and active status highlights */
  accentColor?: string;
  /** Optional custom peer cursor roster */
  peers?: CursorPeer[];
  /** Incrementing key to reset peer trajectories and emit a central sync ping */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface PeerRuntime {
  x: number;
  y: number;
  trail: { x: number; y: number }[];
}

interface PingRipple {
  id: number;
  xPct: number;
  yPct: number;
  progress: number;
  color: string;
}

export const DEFAULT_CURSOR_PEERS: CursorPeer[] = [
  {
    id: 'maya',
    name: 'Maya',
    initials: 'MK',
    role: 'Staff Designer',
    action: 'Inspecting grid',
    color: '#3B82F6',
    cx: 0.44,
    cy: 0.46,
    rx: 0.27,
    ry: 0.24,
    freqX: 0.72,
    freqY: 1.08,
    phase: 0.2,
  },
  {
    id: 'tariq',
    name: 'Tariq',
    initials: 'TR',
    role: 'Systems Eng',
    action: 'Tuning latency',
    color: '#22C55E',
    cx: 0.56,
    cy: 0.5,
    rx: 0.26,
    ry: 0.22,
    freqX: 0.94,
    freqY: 0.66,
    phase: 2.35,
  },
  {
    id: 'sora',
    name: 'Sora',
    initials: 'SR',
    role: 'Product Lead',
    action: 'Reviewing spec',
    color: '#A855F7',
    cx: 0.5,
    cy: 0.52,
    rx: 0.29,
    ry: 0.21,
    freqX: 0.58,
    freqY: 0.88,
    phase: 4.15,
  },
];

const CANVAS_NODES = [
  { id: 'auth', title: 'Auth Gateway', meta: 'v2.4 · 12ms', x: '12%', y: '18%' },
  { id: 'mesh', title: 'CRDT Sync Mesh', meta: '3 peers · lock-free', x: '56%', y: '15%' },
  { id: 'cache', title: 'Edge State Cache', meta: 'hit 99.4%', x: '18%', y: '62%' },
  { id: 'stream', title: 'Delta Broadcaster', meta: '60 Hz tick', x: '58%', y: '60%' },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function samplePeerTarget(peer: CursorPeer, t: number): { x: number; y: number } {
  const angleX = t * peer.freqX + peer.phase;
  const angleY = t * peer.freqY + peer.phase * 0.7;
  const x =
    peer.cx +
    peer.rx * Math.sin(angleX) * 0.74 +
    peer.rx * 0.26 * Math.cos(angleX * 1.85 + 0.6);
  const y =
    peer.cy +
    peer.ry * Math.cos(angleY) * 0.72 +
    peer.ry * 0.28 * Math.sin(angleY * 1.6 - 0.4);
  return {
    x: Math.max(0.08, Math.min(0.88, x)),
    y: Math.max(0.12, Math.min(0.86, y)),
  };
}

export const LiveCursorPresence: React.FC<LiveCursorPresenceProps> = ({
  peerCount = 3,
  speed = 1.0,
  showTrails = true,
  showStatusTags = true,
  accentColor = '#3B82F6',
  peers = DEFAULT_CURSOR_PEERS,
  replayKey = 0,
  className = '',
}) => {
  const safePeerCount = Number.isFinite(peerCount)
    ? Math.max(1, Math.min(3, Math.round(peerCount)))
    : 3;
  const safeSpeed = Number.isFinite(speed) ? Math.max(0.4, Math.min(2.0, speed)) : 1.0;

  const activePeers = useMemo(() => {
    const source = peers.length > 0 ? peers : DEFAULT_CURSOR_PEERS;
    return source.slice(0, safePeerCount);
  }, [peers, safePeerCount]);

  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [pingCount, setPingCount] = useState<number>(0);
  const [lastPingLabel, setLastPingLabel] = useState<string>('Ready');
  const [localPointer, setLocalPointer] = useState<{
    xPct: number;
    yPct: number;
    active: boolean;
  }>({ xPct: 50, yPct: 50, active: false });

  const [renderPeers, setRenderPeers] = useState<Record<string, PeerRuntime>>(() => {
    const init: Record<string, PeerRuntime> = {};
    for (const peer of DEFAULT_CURSOR_PEERS) {
      const pt = samplePeerTarget(peer, 0);
      init[peer.id] = { x: pt.x, y: pt.y, trail: [pt] };
    }
    return init;
  });
  const [ripples, setRipples] = useState<PingRipple[]>([]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const runtimeRef = useRef<Record<string, PeerRuntime>>({});
  const ripplesRef = useRef<PingRipple[]>([]);
  const simTimeRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const rafIdRef = useRef<number>(0);
  const nextRippleIdRef = useRef<number>(1);
  const isHiddenRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const init: Record<string, PeerRuntime> = {};
    for (const peer of activePeers) {
      const existing = runtimeRef.current[peer.id];
      if (existing) {
        init[peer.id] = existing;
      } else {
        const pt = samplePeerTarget(peer, simTimeRef.current);
        init[peer.id] = { x: pt.x, y: pt.y, trail: [pt] };
      }
    }
    runtimeRef.current = init;
    setRenderPeers({ ...init });
  }, [activePeers]);

  const spawnRipple = useCallback(
    (xPct: number, yPct: number, color: string) => {
      const clampedX = Math.max(4, Math.min(96, xPct));
      const clampedY = Math.max(6, Math.min(94, yPct));
      const newRipple: PingRipple = {
        id: nextRippleIdRef.current++,
        xPct: clampedX,
        yPct: clampedY,
        progress: 0,
        color,
      };
      ripplesRef.current = [...ripplesRef.current.slice(-5), newRipple];
      setRipples(ripplesRef.current);
      setPingCount((c) => c + 1);
      setLastPingLabel(`Ping @ ${Math.round(clampedX)}%, ${Math.round(clampedY)}%`);
    },
    [],
  );

  useEffect(() => {
    if (replayKey === 0) return;
    simTimeRef.current = 0;
    const resetMap: Record<string, PeerRuntime> = {};
    for (const peer of activePeers) {
      const pt = samplePeerTarget(peer, 0);
      resetMap[peer.id] = { x: pt.x, y: pt.y, trail: [pt] };
    }
    runtimeRef.current = resetMap;
    setRenderPeers(resetMap);
    spawnRipple(50, 50, accentColor);
  }, [replayKey, activePeers, accentColor, spawnRipple]);

  useEffect(() => {
    const onVisibility = () => {
      isHiddenRef.current = document.hidden;
      if (!document.hidden) {
        lastTimeRef.current = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      return undefined;
    }

    lastTimeRef.current = performance.now();
    let trailTimer = 0;

    const tick = (now: number) => {
      if (isHiddenRef.current) {
        lastTimeRef.current = now;
        rafIdRef.current = requestAnimationFrame(tick);
        return;
      }

      const rawDt = (now - lastTimeRef.current) / 1000;
      const dt = Number.isFinite(rawDt) ? Math.max(0, Math.min(rawDt, 0.05)) : 0;
      lastTimeRef.current = now;

      let shouldUpdateState = false;

      if (isPlaying) {
        simTimeRef.current += dt * safeSpeed;
        trailTimer += dt;
        const smoothing = 1 - Math.exp(-8.5 * dt);
        const recordTrail = trailTimer >= 0.035;
        if (recordTrail) trailTimer = 0;

        for (const peer of activePeers) {
          const target = samplePeerTarget(peer, simTimeRef.current);
          const current = runtimeRef.current[peer.id] ?? {
            x: target.x,
            y: target.y,
            trail: [target],
          };
          const nx = current.x + (target.x - current.x) * smoothing;
          const ny = current.y + (target.y - current.y) * smoothing;
          const nextTrail = recordTrail
            ? [...current.trail.slice(-13), { x: nx, y: ny }]
            : current.trail;

          runtimeRef.current[peer.id] = {
            x: nx,
            y: ny,
            trail: nextTrail,
          };
        }
        shouldUpdateState = true;
      }

      if (ripplesRef.current.length > 0) {
        ripplesRef.current = ripplesRef.current
          .map((r) => ({ ...r, progress: r.progress + dt * 1.15 }))
          .filter((r) => r.progress < 1);
        setRipples([...ripplesRef.current]);
      }

      if (shouldUpdateState) {
        setRenderPeers({ ...runtimeRef.current });
      }

      rafIdRef.current = requestAnimationFrame(tick);
    };

    rafIdRef.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafIdRef.current);
    };
  }, [activePeers, isPlaying, reducedMotion, safeSpeed]);

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    setLocalPointer({
      xPct: Math.max(0, Math.min(100, xPct)),
      yPct: Math.max(0, Math.min(100, yPct)),
      active: true,
    });
  };

  const handleStagePointerLeave = () => {
    setLocalPointer((prev) => ({ ...prev, active: false }));
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    spawnRipple(xPct, yPct, accentColor);
  };

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Top Multiplayer Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0F1117] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-6 w-6 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <MousePointer2 className="h-3.5 w-3.5" strokeWidth={1.5} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] font-semibold tracking-tight text-[#ECEEF2]">
                Multiplayer Canvas
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#22C55E]/30 bg-[#22C55E]/10 px-2 py-0.5 font-mono text-[10px] text-[#22C55E]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                {activePeers.length} live
              </span>
            </div>
            <p className="font-mono text-[10px] text-[#636875]">
              Topology Draft · Click anywhere on stage to ping
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1 rounded border border-[#1E2230] bg-[#161922] px-2 py-1 font-mono text-[10px] tabular-nums text-[#9499A6]">
            <Wifi className="h-3 w-3 text-[#22C55E]" strokeWidth={1.5} />
            14 ms
          </span>

          <button
            type="button"
            onClick={() => spawnRipple(50, 50, accentColor)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 hover:bg-[#1C202B] cursor-pointer"
          >
            <Radio className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
            <span>Ping</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pause peer cursors' : 'Resume peer cursors'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : (
              <Play className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      {/* Interactive Multiplayer Canvas Surface */}
      <div
        ref={stageRef}
        onPointerMove={handleStagePointerMove}
        onPointerLeave={handleStagePointerLeave}
        onClick={handleStageClick}
        className="studio-dot-grid relative h-[320px] w-full select-none overflow-hidden cursor-crosshair"
      >
        {/* Subtle Architectural Wireframe Connection Lines */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 27 28 C 40 28, 44 25, 56 25"
            fill="none"
            stroke="#222738"
            strokeWidth="0.45"
            strokeDasharray="1.5 1.5"
          />
          <path
            d="M 25 34 C 25 48, 28 52, 28 62"
            fill="none"
            stroke="#222738"
            strokeWidth="0.45"
            strokeDasharray="1.5 1.5"
          />
          <path
            d="M 38 72 C 46 72, 50 70, 58 70"
            fill="none"
            stroke="#222738"
            strokeWidth="0.45"
            strokeDasharray="1.5 1.5"
          />
          <path
            d="M 69 32 C 69 44, 70 48, 70 60"
            fill="none"
            stroke="#222738"
            strokeWidth="0.45"
            strokeDasharray="1.5 1.5"
          />
        </svg>

        {/* Collaborative Schematic Nodes */}
        {CANVAS_NODES.map((node) => (
          <div
            key={node.id}
            style={{ left: node.x, top: node.y }}
            className="pointer-events-none absolute w-[158px] rounded-lg border border-[#1E2230] bg-[#0F1117]/90 px-3 py-2.5 shadow-lg backdrop-blur-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[11.5px] font-medium text-[#ECEEF2]">
                {node.title}
              </span>
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#3B82F6]/70" />
            </div>
            <div className="mt-1 flex items-center gap-1.5 font-mono text-[10px] text-[#636875]">
              <Activity className="h-2.5 w-2.5 text-[#636875]" strokeWidth={1.5} />
              <span>{node.meta}</span>
            </div>
          </div>
        ))}

        {/* Fading Motion Trails */}
        {showTrails && (
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {activePeers.map((peer) => {
              const state = renderPeers[peer.id];
              if (!state || state.trail.length < 2) return null;
              return state.trail.slice(1).map((pt, idx) => {
                const prev = state.trail[idx];
                const alpha = ((idx + 1) / state.trail.length) * 0.45;
                return (
                  <line
                    key={`${peer.id}-seg-${idx}`}
                    x1={prev.x * 100}
                    y1={prev.y * 100}
                    x2={pt.x * 100}
                    y2={pt.y * 100}
                    stroke={peer.color}
                    strokeOpacity={alpha}
                    strokeWidth="0.42"
                    strokeLinecap="round"
                  />
                );
              });
            })}
          </svg>
        )}

        {/* Click-to-Ping Expanding Ripples */}
        {ripples.map((ripple) => {
          const scale = 0.25 + ripple.progress * 2.2;
          const opacity = Math.max(0, 1 - ripple.progress);
          return (
            <div
              key={ripple.id}
              style={{
                left: `${ripple.xPct}%`,
                top: `${ripple.yPct}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="pointer-events-none absolute"
            >
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderColor: ripple.color,
                  opacity,
                  transform: `scale(${scale})`,
                }}
                className="rounded-full border-2"
              />
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderColor: ripple.color,
                  opacity: opacity * 0.75,
                  transform: `translate(-50%, -50%) scale(${scale * 0.85})`,
                }}
                className="absolute left-1/2 top-1/2 rounded-full border"
              />
              <span
                style={{ backgroundColor: ripple.color, opacity }}
                className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full"
              />
            </div>
          );
        })}

        {/* Local User Pointer Reticle */}
        {localPointer.active && (
          <div
            style={{
              left: `${localPointer.xPct}%`,
              top: `${localPointer.yPct}%`,
            }}
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
          >
            <div
              style={{ borderColor: accentColor }}
              className="h-4 w-4 rounded-full border border-dashed opacity-75"
            />
            <span
              style={{ backgroundColor: accentColor }}
              className="ml-3 -mt-1 inline-block rounded px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-white shadow"
            >
              You
            </span>
          </div>
        )}

        {/* Interpolated Remote Peer Cursors */}
        {activePeers.map((peer) => {
          const state = renderPeers[peer.id];
          if (!state) return null;
          return (
            <div
              key={peer.id}
              style={{
                left: `${state.x * 100}%`,
                top: `${state.y * 100}%`,
              }}
              className="pointer-events-none absolute z-10 will-change-transform"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                className="-translate-x-[2px] -translate-y-[2px] drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
                aria-hidden="true"
              >
                <path
                  d="M2.5 2L7.2 15.2L9.4 9.8L15 7.7L2.5 2Z"
                  fill={peer.color}
                  stroke="#0A0B0E"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>

              <div
                style={{ borderColor: `${peer.color}66` }}
                className="ml-3.5 -mt-1 inline-flex items-center gap-1.5 rounded-full border bg-[#0F1117]/95 px-2 py-0.5 shadow-lg backdrop-blur-sm"
              >
                <span
                  style={{ backgroundColor: peer.color }}
                  className="h-1.5 w-1.5 rounded-full"
                />
                <span className="text-[10.5px] font-medium text-[#ECEEF2]">{peer.name}</span>
                {showStatusTags && (
                  <span className="border-l border-[#2A2F40] pl-1.5 font-mono text-[9.5px] text-[#9499A6]">
                    {peer.action}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Collaborator Roster & Ping Telemetry */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0F1117] px-4 py-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          {activePeers.map((peer) => (
            <span
              key={peer.id}
              className="inline-flex items-center gap-1.5 rounded border border-[#1E2230] bg-[#161922] px-2 py-0.5 text-[10.5px] text-[#9499A6]"
            >
              <span
                style={{ backgroundColor: peer.color }}
                className="h-1.5 w-1.5 rounded-full"
              />
              <span className="font-medium text-[#ECEEF2]">{peer.name}</span>
              <span className="text-[#636875]">{peer.role}</span>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-3 font-mono text-[10px] tabular-nums text-[#636875]">
          {localPointer.active && (
            <span>
              X:{Math.round(localPointer.xPct)} Y:{Math.round(localPointer.yPct)}
            </span>
          )}
          <span>
            Pings: <strong className="text-[#ECEEF2]">{pingCount}</strong> ({lastPingLabel})
          </span>
        </div>
      </div>
    </div>
  );
};
