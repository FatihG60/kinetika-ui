import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Network, RotateCcw, ShieldAlert } from 'lucide-react';

export type TopologyNodeId =
  | 'edge-west'
  | 'edge-east'
  | 'gw-alpha'
  | 'gw-beta'
  | 'shard-us'
  | 'shard-eu'
  | 'shard-ap'
  | 'db-primary'
  | 'db-replica';

export type TopologyNodeStatus = 'healthy' | 'degraded';

export interface SystemTopologyMapProps {
  /** Animated packet flow speed and traffic multiplier (0.5 to 2.5) */
  trafficRate?: number;
  /** Automatically reroutes cluster traffic around degraded nodes */
  autoFailover?: boolean;
  /** Displays per-node live latency and RPS telemetry tags */
  showLatencies?: boolean;
  /** Primary healthy packet flow and link accent color */
  accentColor?: string;
  /** Optional utility classes applied to the outer cluster panel */
  className?: string;
}

interface NodeDef {
  id: TopologyNodeId;
  label: string;
  tier: string;
  x: number;
  y: number;
  baseLatencyMs: number;
}

interface LinkSpec {
  id: string;
  from: TopologyNodeId;
  to: TopologyNodeId;
  state: 'primary' | 'rerouted' | 'severed';
  loadFactor: number;
}

interface PacketPulse {
  linkId: string;
  progress: number;
  speed: number;
  rerouted: boolean;
}

const TOPOLOGY_NODES: NodeDef[] = [
  { id: 'edge-west', label: 'Edge US-W', tier: 'CDN', x: 78, y: 102, baseLatencyMs: 6 },
  { id: 'edge-east', label: 'Edge EU-C', tier: 'CDN', x: 78, y: 222, baseLatencyMs: 8 },
  { id: 'gw-alpha', label: 'GW Alpha', tier: 'GATEWAY', x: 248, y: 102, baseLatencyMs: 11 },
  { id: 'gw-beta', label: 'GW Beta', tier: 'GATEWAY', x: 248, y: 222, baseLatencyMs: 12 },
  { id: 'shard-us', label: 'Shard US', tier: 'SHARD', x: 426, y: 64, baseLatencyMs: 16 },
  { id: 'shard-eu', label: 'Shard EU', tier: 'SHARD', x: 426, y: 162, baseLatencyMs: 18 },
  { id: 'shard-ap', label: 'Shard AP', tier: 'SHARD', x: 426, y: 260, baseLatencyMs: 22 },
  { id: 'db-primary', label: 'Primary DB', tier: 'STORAGE', x: 600, y: 102, baseLatencyMs: 9 },
  { id: 'db-replica', label: 'Replica DB', tier: 'STORAGE', x: 600, y: 222, baseLatencyMs: 12 },
];

const NODE_MAP: Record<TopologyNodeId, NodeDef> = TOPOLOGY_NODES.reduce(
  (acc, node) => {
    acc[node.id] = node;
    return acc;
  },
  {} as Record<TopologyNodeId, NodeDef>,
);

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function evalCubicBezier(
  x0: number,
  y0: number,
  cx1: number,
  cy1: number,
  cx2: number,
  cy2: number,
  x1: number,
  y1: number,
  t: number,
): { x: number; y: number } {
  const u = 1 - t;
  const u2 = u * u;
  const t2 = t * t;
  return {
    x: u2 * u * x0 + 3 * u2 * t * cx1 + 3 * u * t2 * cx2 + t2 * t * x1,
    y: u2 * u * y0 + 3 * u2 * t * cy1 + 3 * u * t2 * cy2 + t2 * t * y1,
  };
}

function solveClusterRouting(
  faulted: Set<TopologyNodeId>,
  autoFailover: boolean,
  trafficRate: number,
): {
  links: LinkSpec[];
  nodeLoadRps: Record<TopologyNodeId, number>;
  nodeLatencyMs: Record<TopologyNodeId, number>;
  reroutedCount: number;
  partitioned: boolean;
  totalRps: number;
  avgLatencyMs: number;
} {
  const isUp = (id: TopologyNodeId) => !faulted.has(id);
  const links: LinkSpec[] = [];
  const load: Record<TopologyNodeId, number> = {
    'edge-west': 0,
    'edge-east': 0,
    'gw-alpha': 0,
    'gw-beta': 0,
    'shard-us': 0,
    'shard-eu': 0,
    'shard-ap': 0,
    'db-primary': 0,
    'db-replica': 0,
  };

  let reroutedCount = 0;
  let partitioned = false;
  const baseEdgeRps = Math.round(1200 * trafficRate);

  // Tier 1 -> Tier 2 (Edge CDN -> API Gateway)
  const edgeTargets: Array<{ edge: TopologyNodeId; primaryGw: TopologyNodeId; backupGw: TopologyNodeId }> = [
    { edge: 'edge-west', primaryGw: 'gw-alpha', backupGw: 'gw-beta' },
    { edge: 'edge-east', primaryGw: 'gw-beta', backupGw: 'gw-alpha' },
  ];

  for (const et of edgeTargets) {
    if (!isUp(et.edge)) {
      links.push({ id: `${et.edge}->${et.primaryGw}`, from: et.edge, to: et.primaryGw, state: 'severed', loadFactor: 0 });
      continue;
    }
    load[et.edge] = baseEdgeRps;

    if (isUp(et.primaryGw)) {
      load[et.primaryGw] += baseEdgeRps;
      links.push({ id: `${et.edge}->${et.primaryGw}`, from: et.edge, to: et.primaryGw, state: 'primary', loadFactor: 1 });
    } else if (autoFailover && isUp(et.backupGw)) {
      load[et.backupGw] += baseEdgeRps;
      reroutedCount += 1;
      links.push({ id: `${et.edge}->${et.primaryGw}`, from: et.edge, to: et.primaryGw, state: 'severed', loadFactor: 0 });
      links.push({ id: `${et.edge}->${et.backupGw}`, from: et.edge, to: et.backupGw, state: 'rerouted', loadFactor: 1.2 });
    } else {
      partitioned = true;
      links.push({ id: `${et.edge}->${et.primaryGw}`, from: et.edge, to: et.primaryGw, state: 'severed', loadFactor: 0 });
    }
  }

  // Tier 2 -> Tier 3 (API Gateway -> Region Shards)
  const shardOrder: TopologyNodeId[] = ['shard-us', 'shard-eu', 'shard-ap'];
  const gwPlans: Array<{ gw: TopologyNodeId; preferred: TopologyNodeId[] }> = [
    { gw: 'gw-alpha', preferred: ['shard-us', 'shard-eu'] },
    { gw: 'gw-beta', preferred: ['shard-eu', 'shard-ap'] },
  ];

  for (const plan of gwPlans) {
    const gwLoad = load[plan.gw];
    if (!isUp(plan.gw) || gwLoad <= 0) {
      for (const sh of plan.preferred) {
        links.push({ id: `${plan.gw}->${sh}`, from: plan.gw, to: sh, state: 'severed', loadFactor: 0 });
      }
      continue;
    }

    const healthyPreferred = plan.preferred.filter((sh) => isUp(sh));
    if (healthyPreferred.length === plan.preferred.length) {
      const share = Math.round(gwLoad / healthyPreferred.length);
      for (const sh of healthyPreferred) {
        load[sh] += share;
        links.push({ id: `${plan.gw}->${sh}`, from: plan.gw, to: sh, state: 'primary', loadFactor: 0.9 });
      }
    } else if (autoFailover) {
      const healthyAny = shardOrder.filter((sh) => isUp(sh));
      for (const sh of plan.preferred) {
        if (!isUp(sh)) {
          links.push({ id: `${plan.gw}->${sh}`, from: plan.gw, to: sh, state: 'severed', loadFactor: 0 });
        }
      }
      if (healthyAny.length === 0) {
        partitioned = true;
      } else {
        const share = Math.round(gwLoad / healthyAny.length);
        for (const sh of healthyAny) {
          const isFallback = !plan.preferred.includes(sh) || healthyPreferred.length < plan.preferred.length;
          load[sh] += share;
          if (isFallback) reroutedCount += 1;
          links.push({
            id: `${plan.gw}->${sh}`,
            from: plan.gw,
            to: sh,
            state: isFallback ? 'rerouted' : 'primary',
            loadFactor: isFallback ? 1.15 : 0.9,
          });
        }
      }
    } else {
      partitioned = true;
      for (const sh of plan.preferred) {
        if (isUp(sh)) {
          const share = Math.round(gwLoad / plan.preferred.length);
          load[sh] += share;
          links.push({ id: `${plan.gw}->${sh}`, from: plan.gw, to: sh, state: 'primary', loadFactor: 0.8 });
        } else {
          links.push({ id: `${plan.gw}->${sh}`, from: plan.gw, to: sh, state: 'severed', loadFactor: 0 });
        }
      }
    }
  }

  // Tier 3 -> Tier 4 (Region Shards -> Primary / Replica DB)
  for (const sh of shardOrder) {
    const shLoad = load[sh];
    if (!isUp(sh) || shLoad <= 0) {
      links.push({ id: `${sh}->db-primary`, from: sh, to: 'db-primary', state: 'severed', loadFactor: 0 });
      continue;
    }

    if (isUp('db-primary') && isUp('db-replica')) {
      load['db-primary'] += Math.round(shLoad * 0.7);
      load['db-replica'] += Math.round(shLoad * 0.3);
      links.push({ id: `${sh}->db-primary`, from: sh, to: 'db-primary', state: 'primary', loadFactor: 1 });
      links.push({ id: `${sh}->db-replica`, from: sh, to: 'db-replica', state: 'primary', loadFactor: 0.55 });
    } else if (!isUp('db-primary') && autoFailover && isUp('db-replica')) {
      load['db-replica'] += shLoad;
      reroutedCount += 1;
      links.push({ id: `${sh}->db-primary`, from: sh, to: 'db-primary', state: 'severed', loadFactor: 0 });
      links.push({ id: `${sh}->db-replica`, from: sh, to: 'db-replica', state: 'rerouted', loadFactor: 1.3 });
    } else if (!isUp('db-replica') && autoFailover && isUp('db-primary')) {
      load['db-primary'] += shLoad;
      reroutedCount += 1;
      links.push({ id: `${sh}->db-primary`, from: sh, to: 'db-primary', state: 'rerouted', loadFactor: 1.25 });
      links.push({ id: `${sh}->db-replica`, from: sh, to: 'db-replica', state: 'severed', loadFactor: 0 });
    } else {
      partitioned = true;
      links.push({ id: `${sh}->db-primary`, from: sh, to: 'db-primary', state: 'severed', loadFactor: 0 });
    }
  }

  const nodeLatencyMs = {} as Record<TopologyNodeId, number>;
  for (const node of TOPOLOGY_NODES) {
    const extraLoadPenalty = Math.round((load[node.id] / 1200) * 3.5);
    nodeLatencyMs[node.id] = isUp(node.id) ? node.baseLatencyMs + extraLoadPenalty : 0;
  }

  const totalRps = load['db-primary'] + load['db-replica'];
  const avgLatencyMs = partitioned
    ? 0
    : Math.round(
        38 + reroutedCount * 4.5 + (totalRps / 2400) * 6,
      );

  return {
    links,
    nodeLoadRps: load,
    nodeLatencyMs,
    reroutedCount,
    partitioned,
    totalRps,
    avgLatencyMs,
  };
}

export const SystemTopologyMap: React.FC<SystemTopologyMapProps> = ({
  trafficRate = 1.0,
  autoFailover = true,
  showLatencies = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeRate = clamp(trafficRate, 0.5, 2.5);
  const [faultedNodes, setFaultedNodes] = useState<TopologyNodeId[]>([]);
  const [packetTicks, setPacketTicks] = useState<PacketPulse[]>([]);

  const faultedSet = useMemo(() => new Set<TopologyNodeId>(faultedNodes), [faultedNodes]);

  const routing = useMemo(
    () => solveClusterRouting(faultedSet, autoFailover, safeRate),
    [faultedSet, autoFailover, safeRate],
  );

  const activeLinks = useMemo(
    () => routing.links.filter((l) => l.state !== 'severed'),
    [routing.links],
  );

  const activeLinksRef = useRef<LinkSpec[]>(activeLinks);
  const rateRef = useRef<number>(safeRate);

  useEffect(() => {
    activeLinksRef.current = activeLinks;
  }, [activeLinks]);

  useEffect(() => {
    rateRef.current = safeRate;
  }, [safeRate]);

  // Build deterministic animated packets across active links
  const packetsRef = useRef<PacketPulse[]>([]);
  useEffect(() => {
    const pulses: PacketPulse[] = [];
    for (let i = 0; i < activeLinks.length; i++) {
      const link = activeLinks[i];
      pulses.push({
        linkId: link.id,
        progress: (i * 0.27) % 1,
        speed: 0.42 + link.loadFactor * 0.14,
        rerouted: link.state === 'rerouted',
      });
      pulses.push({
        linkId: link.id,
        progress: (i * 0.27 + 0.5) % 1,
        speed: 0.42 + link.loadFactor * 0.14,
        rerouted: link.state === 'rerouted',
      });
    }
    packetsRef.current = pulses;
    setPacketTicks(pulses);
  }, [activeLinks]);

  useEffect(() => {
    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    if (reducedMotionMq?.matches) {
      return undefined;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let accum = 0;

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;
      accum += dt;

      const list = packetsRef.current;
      for (let i = 0; i < list.length; i++) {
        list[i].progress = (list[i].progress + dt * list[i].speed * rateRef.current) % 1;
      }

      if (accum >= 0.032) {
        accum = 0;
        setPacketTicks(list.map((p) => ({ ...p })));
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const toggleNodeFault = (id: TopologyNodeId) => {
    setFaultedNodes((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const injectSampleFault = () => {
    setFaultedNodes((prev) => {
      if (!prev.includes('gw-alpha')) return [...prev, 'gw-alpha'];
      if (!prev.includes('db-primary')) return [...prev, 'db-primary'];
      return [];
    });
  };

  const clusterBadge = routing.partitioned
    ? { label: 'PARTITIONED', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.14)' }
    : routing.reroutedCount > 0 || faultedNodes.length > 0
      ? { label: 'FAILOVER REROUTED', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.14)' }
      : { label: 'CLUSTER OPTIMAL', color: '#22C55E', bg: 'rgba(34, 197, 94, 0.12)' };

  const linkGeomMap = useMemo(() => {
    const map = new Map<
      string,
      { x0: number; y0: number; cx1: number; cy1: number; cx2: number; cy2: number; x1: number; y1: number; path: string }
    >();
    for (const l of routing.links) {
      const a = NODE_MAP[l.from];
      const b = NODE_MAP[l.to];
      const x0 = a.x + 48;
      const y0 = a.y;
      const x1 = b.x - 48;
      const y1 = b.y;
      const midX = (x0 + x1) * 0.5;
      map.set(l.id, {
        x0,
        y0,
        cx1: midX,
        cy1: y0,
        cx2: midX,
        cy2: y1,
        x1,
        y1,
        path: `M ${x0} ${y0} C ${midX} ${y0}, ${midX} ${y1}, ${x1} ${y1}`,
      });
    }
    return map;
  }, [routing.links]);

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Cluster Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Network className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Mesh Topology // Fault Rerouting
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
          <span className="text-[#9499A6]">
            RPS <strong className="font-semibold text-[#ECEEF2]">{routing.totalRps}</strong>
          </span>
          <span className="text-[#9499A6]">
            P95{' '}
            <strong className="font-semibold text-[#ECEEF2]">
              {routing.partitioned ? '--' : `${routing.avgLatencyMs} ms`}
            </strong>
          </span>
          <span
            className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px]"
            style={{
              borderColor: `${clusterBadge.color}55`,
              backgroundColor: clusterBadge.bg,
              color: clusterBadge.color,
            }}
          >
            {routing.partitioned ? (
              <ShieldAlert className="h-3 w-3" strokeWidth={1.6} />
            ) : routing.reroutedCount > 0 ? (
              <AlertTriangle className="h-3 w-3" strokeWidth={1.6} />
            ) : (
              <CheckCircle2 className="h-3 w-3" strokeWidth={1.6} />
            )}
            <span>{clusterBadge.label}</span>
          </span>
        </div>
      </div>

      {/* Interactive SVG Cluster Mesh */}
      <div className="relative w-full bg-[#07090D] px-2 py-2 select-none">
        <svg
          viewBox="0 0 680 324"
          className="block h-auto w-full"
          role="img"
          aria-label="Interactive distributed cluster topology with fault injection"
        >
          {/* Tier Column Labels */}
          <text x="78" y="22" textAnchor="middle" fill="#636875" fontSize="9.5" fontFamily='"JetBrains Mono", monospace'>
            EDGE CDN
          </text>
          <text x="248" y="22" textAnchor="middle" fill="#636875" fontSize="9.5" fontFamily='"JetBrains Mono", monospace'>
            API GATEWAY
          </text>
          <text x="426" y="22" textAnchor="middle" fill="#636875" fontSize="9.5" fontFamily='"JetBrains Mono", monospace'>
            REGION SHARDS
          </text>
          <text x="600" y="22" textAnchor="middle" fill="#636875" fontSize="9.5" fontFamily='"JetBrains Mono", monospace'>
            STORAGE TIER
          </text>

          {/* Mesh Connections */}
          {routing.links.map((link) => {
            const geom = linkGeomMap.get(link.id);
            if (!geom) return null;
            const stroke =
              link.state === 'severed'
                ? 'rgba(239, 68, 68, 0.25)'
                : link.state === 'rerouted'
                  ? '#F59E0B'
                  : accentColor;

            return (
              <path
                key={link.id}
                d={geom.path}
                fill="none"
                stroke={stroke}
                strokeWidth={link.state === 'rerouted' ? 2.1 : link.state === 'primary' ? 1.6 : 1.1}
                strokeOpacity={link.state === 'severed' ? 0.45 : link.state === 'rerouted' ? 0.85 : 0.48}
                strokeDasharray={link.state === 'severed' ? '4 4' : link.state === 'rerouted' ? '6 4' : undefined}
              />
            );
          })}

          {/* Animated Packet Pulses */}
          {packetTicks.map((pulse, idx) => {
            const geom = linkGeomMap.get(pulse.linkId);
            if (!geom) return null;
            const pt = evalCubicBezier(
              geom.x0,
              geom.y0,
              geom.cx1,
              geom.cy1,
              geom.cx2,
              geom.cy2,
              geom.x1,
              geom.y1,
              pulse.progress,
            );
            return (
              <circle
                key={`pkt-${pulse.linkId}-${idx}`}
                cx={pt.x}
                cy={pt.y}
                r={pulse.rerouted ? 3.2 : 2.7}
                fill={pulse.rerouted ? '#FCD34D' : '#ECEEF2'}
              />
            );
          })}

          {/* Clickable Cluster Nodes */}
          {TOPOLOGY_NODES.map((node) => {
            const degraded = faultedSet.has(node.id);
            const rps = routing.nodeLoadRps[node.id];
            const latency = routing.nodeLatencyMs[node.id];
            const isPromotedReplica =
              node.id === 'db-replica' && !degraded && faultedSet.has('db-primary') && autoFailover;

            const borderColor = degraded
              ? '#EF4444'
              : isPromotedReplica
                ? '#F59E0B'
                : rps > 0
                  ? '#2A2F40'
                  : '#1E2230';

            const statusDot = degraded
              ? '#EF4444'
              : isPromotedReplica
                ? '#F59E0B'
                : rps > 0
                  ? '#22C55E'
                  : '#636875';

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                onClick={() => toggleNodeFault(node.id)}
                role="button"
                tabIndex={0}
                aria-label={`Toggle fault on ${node.label}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleNodeFault(node.id);
                  }
                }}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x="-48"
                  y="-24"
                  width="96"
                  height="48"
                  rx="7"
                  fill={degraded ? '#1A1014' : '#12151E'}
                  stroke={borderColor}
                  strokeWidth={degraded || isPromotedReplica ? 1.5 : 1.1}
                />

                {/* Top status dot & tier badge */}
                <circle cx="-36" cy="-11" r="3" fill={statusDot} />
                <text
                  x="-29"
                  y="-8.5"
                  fill={degraded ? '#F87171' : isPromotedReplica ? '#FBBF24' : '#636875'}
                  fontSize="8"
                  fontFamily='"JetBrains Mono", monospace'
                >
                  {degraded ? 'FAULT' : isPromotedReplica ? 'PROMOTED' : node.tier}
                </text>

                {/* Node Name */}
                <text
                  x="-38"
                  y="5"
                  fill={degraded ? '#9499A6' : '#ECEEF2'}
                  fontSize="10.5"
                  fontWeight="600"
                  fontFamily='"Inter", sans-serif'
                >
                  {node.label}
                </text>

                {/* Live Latency & Load */}
                {showLatencies && (
                  <text
                    x="-38"
                    y="17.5"
                    fill={degraded ? '#F87171' : '#9499A6'}
                    fontSize="8.5"
                    fontFamily='"JetBrains Mono", monospace'
                  >
                    {degraded ? 'OFFLINE 0 rps' : `${latency}ms · ${rps} rps`}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Bottom Fault-Injection Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <span className="font-mono text-[10.5px] text-[#636875]">
          CLICK ANY NODE TO INJECT OR CLEAR FAULT · AUTO-FAILOVER {autoFailover ? 'ON' : 'OFF'}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={injectSampleFault}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#F59E0B]/45 bg-[#F59E0B]/12 px-2.5 font-mono text-[10.5px] text-[#FCD34D] transition-colors hover:bg-[#F59E0B]/20 cursor-pointer"
          >
            <AlertTriangle className="h-3 w-3" strokeWidth={1.5} />
            <span>Test Failover</span>
          </button>

          {faultedNodes.length > 0 && (
            <button
              type="button"
              onClick={() => setFaultedNodes([])}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#3A4258] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3 text-[#22C55E]" strokeWidth={1.5} />
              <span>Restore All</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
