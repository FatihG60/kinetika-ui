import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, Eye, Layers, LocateFixed, Sparkles } from 'lucide-react';

export type EmbeddingClusterId = 'auth' | 'shaders' | 'billing' | 'agents';

export interface EmbeddingNode {
  id: string;
  cluster: EmbeddingClusterId;
  title: string;
  tokens: number;
  x: number;
  y: number;
}

export interface EmbeddingClusterMapProps {
  /** Number of nearest neighbor vectors linked to the dropped query point (2 to 8, step 1) */
  kNeighbors?: number;
  /** Draws soft shaded elliptical cluster halos and boundary outlines */
  showHalos?: boolean;
  /** Radius multiplier for rendered document vector nodes (0.75 to 1.5, step 0.25) */
  pointScale?: number;
  /** Primary highlight color for query vector rings and similarity edges */
  accentColor?: string;
  /** Incrementing key to reset the dropped query vector to the default bridge probe */
  replayKey?: number;
  /** Optional utility classes applied to the outer scatter map frame */
  className?: string;
}

interface ClusterMeta {
  id: EmbeddingClusterId;
  label: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  color: string;
  rgb: { r: number; g: number; b: number };
}

const CLUSTERS: ClusterMeta[] = [
  {
    id: 'auth',
    label: 'AUTH',
    cx: -0.48,
    cy: -0.36,
    rx: 0.34,
    ry: 0.31,
    color: '#3B82F6',
    rgb: { r: 59, g: 130, b: 246 },
  },
  {
    id: 'shaders',
    label: 'SHADERS',
    cx: 0.48,
    cy: -0.37,
    rx: 0.34,
    ry: 0.31,
    color: '#22C55E',
    rgb: { r: 34, g: 197, b: 94 },
  },
  {
    id: 'billing',
    label: 'BILLING',
    cx: -0.45,
    cy: 0.42,
    rx: 0.33,
    ry: 0.29,
    color: '#F59E0B',
    rgb: { r: 245, g: 158, b: 11 },
  },
  {
    id: 'agents',
    label: 'AGENTS',
    cx: 0.46,
    cy: 0.4,
    rx: 0.35,
    ry: 0.31,
    color: '#A855F7',
    rgb: { r: 168, g: 85, b: 247 },
  },
];

const CLUSTER_TITLES: Record<EmbeddingClusterId, string[]> = {
  auth: [
    'oauth2-pkce-verifier.ts',
    'jwt-rotation-guard.go',
    'rbac-policy-eval.rs',
    'webauthn-attestation.ts',
    'session-revocation-crl.sql',
    'mtls-client-ca-chain.pem',
    'oidc-discovery-cache.ts',
    'saml-assertion-parser.go',
    'api-key-hmac-prefix.rs',
    'csrf-double-submit.ts',
    'tenant-isolation-rls.sql',
    'passkey-challenge-ttl.ts',
  ],
  shaders: [
    'wgsl-tiled-blur.wgsl',
    'sdf-raymarch-ao.glsl',
    'pbr-ggx-brdf.frag',
    'shadow-cascade-pcf.wgsl',
    'compute-prefix-sum.wgsl',
    'bloom-downsample-mip.glsl',
    'instanced-mesh-cull.wgsl',
    'anisotropic-sampler.frag',
    'ssao-hemisphere-kernel.glsl',
    'taa-reprojection-clamp.wgsl',
    'volumetric-fog-froxel.wgsl',
    'msdf-glyph-atlas.frag',
  ],
  billing: [
    'stripe-webhook-hmac.ts',
    'usage-meter-rollup.sql',
    'proration-ledger-entry.go',
    'idempotency-key-store.rs',
    'seat-overage-invoice.ts',
    'dunning-retry-backoff.ts',
    'tax-nexus-vat-rates.json',
    'credit-grant-expiry.sql',
    'ach-settlement-reconcile.go',
    'tier-entitlement-sync.ts',
    'chargeback-evidence-pack.ts',
    'multi-currency-fx-lock.rs',
  ],
  agents: [
    'react-loop-planner.ts',
    'tool-schema-validator.ts',
    'context-compactor.py',
    'sandbox-exec-policy.rs',
    'semantic-cache-lookup.ts',
    'eval-judge-rubric.py',
    'memory-episodic-index.ts',
    'retry-circuit-breaker.go',
    'guardrail-pii-redactor.py',
    'parallel-subagent-dag.ts',
    'citation-grounding-check.py',
    'streaming-json-repair.ts',
  ],
};

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function buildEmbeddingNodes(): EmbeddingNode[] {
  const rng = seededRandom(48291);
  const nodes: EmbeddingNode[] = [];

  for (const cluster of CLUSTERS) {
    const titles = CLUSTER_TITLES[cluster.id];
    for (let i = 0; i < titles.length; i++) {
      const angle = (i / titles.length) * Math.PI * 2 + (rng() - 0.5) * 0.45;
      const rad = 0.25 + Math.sqrt(rng()) * 0.72;
      const x = Math.max(-0.92, Math.min(0.92, cluster.cx + Math.cos(angle) * cluster.rx * rad));
      const y = Math.max(-0.9, Math.min(0.9, cluster.cy + Math.sin(angle) * cluster.ry * rad));
      nodes.push({
        id: `${cluster.id}-${i + 1}`,
        cluster: cluster.id,
        title: titles[i],
        tokens: 240 + Math.round(rng() * 680),
        x,
        y,
      });
    }
  }
  return nodes;
}

const EMBEDDING_NODES = buildEmbeddingNodes();

const QUERY_PROBES: Array<{ label: string; x: number; y: number }> = [
  { label: 'Bridge Probe', x: -0.06, y: -0.04 },
  { label: 'OAuth PKCE', x: -0.44, y: -0.32 },
  { label: 'WGSL Shadows', x: 0.45, y: -0.33 },
  { label: 'Agent Retry', x: 0.43, y: 0.36 },
];

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function parseHexRgb(hex: string, fallback: { r: number; g: number; b: number }) {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  }
  return fallback;
}

function computeCosineSim(ax: number, ay: number, bx: number, by: number): number {
  const az = Math.sqrt(Math.max(0.08, 1 - 0.38 * (ax * ax + ay * ay)));
  const bz = Math.sqrt(Math.max(0.08, 1 - 0.38 * (bx * bx + by * by)));
  const dot = ax * bx + ay * by + az * bz;
  const normA = Math.hypot(ax, ay, az);
  const normB = Math.hypot(bx, by, bz);
  if (normA === 0 || normB === 0) return 0;
  return clamp(dot / (normA * normB), 0.35, 0.999);
}

export const EmbeddingClusterMap: React.FC<EmbeddingClusterMapProps> = ({
  kNeighbors = 4,
  showHalos = true,
  pointScale = 1.0,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeK = clamp(Math.round(kNeighbors), 2, 8);
  const safeScale = clamp(pointScale, 0.75, 1.5);

  const [queryPos, setQueryPos] = useState<{ x: number; y: number }>({
    x: QUERY_PROBES[0].x,
    y: QUERY_PROBES[0].y,
  });
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoverScreen, setHoverScreen] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 0,
    y: 0,
    w: 560,
    h: 300,
  });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pulsePhaseRef = useRef<number>(0);

  useEffect(() => {
    setQueryPos({ x: QUERY_PROBES[0].x, y: QUERY_PROBES[0].y });
  }, [replayKey]);

  const nearestList = useMemo(() => {
    const scored = EMBEDDING_NODES.map((node) => {
      const dist = Math.hypot(node.x - queryPos.x, node.y - queryPos.y);
      const sim = computeCosineSim(queryPos.x, queryPos.y, node.x, node.y);
      return { node, dist, sim };
    });
    scored.sort((a, b) => a.dist - b.dist);
    return scored.slice(0, safeK);
  }, [queryPos, safeK]);

  const neighborMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of nearestList) {
      map.set(item.node.id, item.sim);
    }
    return map;
  }, [nearestList]);

  const stateRef = useRef<{
    queryPos: { x: number; y: number };
    nearestList: Array<{ node: EmbeddingNode; dist: number; sim: number }>;
    hoveredNodeId: string | null;
    showHalos: boolean;
    pointScale: number;
    accentColor: string;
    accentRgb: { r: number; g: number; b: number };
  }>({
    queryPos,
    nearestList,
    hoveredNodeId,
    showHalos,
    pointScale: safeScale,
    accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  });

  useEffect(() => {
    stateRef.current = {
      queryPos,
      nearestList,
      hoveredNodeId,
      showHalos,
      pointScale: safeScale,
      accentColor,
      accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
    };
  }, [queryPos, nearestList, hoveredNodeId, showHalos, safeScale, accentColor]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 560);
    let height = Math.max(1, container.clientHeight || 300);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    const reducedMq =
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

    const toPx = (nx: number, ny: number) => {
      const padX = 28;
      const padY = 24;
      const usableW = Math.max(1, width - padX * 2);
      const usableH = Math.max(1, height - padY * 2);
      return {
        x: padX + ((nx + 1) / 2) * usableW,
        y: padY + ((ny + 1) / 2) * usableH,
      };
    };

    const drawFrame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(drawFrame);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const reduced = Boolean(reducedMq?.matches);
      if (!reduced) {
        pulsePhaseRef.current = (pulsePhaseRef.current + dt * 0.75) % 1;
      }

      const st = stateRef.current;

      // Backdrop
      ctx.fillStyle = '#07090D';
      ctx.fillRect(0, 0, width, height);

      // Subtle embedding coordinate grid
      ctx.strokeStyle = 'rgba(30, 34, 48, 0.45)';
      ctx.lineWidth = 1;
      const gridStep = 40;
      for (let gx = gridStep; gx < width; gx += gridStep) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = gridStep; gy < height; gy += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      // Origin cross axes
      const origin = toPx(0, 0);
      ctx.strokeStyle = 'rgba(42, 47, 64, 0.7)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(origin.x, 10);
      ctx.lineTo(origin.x, height - 10);
      ctx.moveTo(10, origin.y);
      ctx.lineTo(width - 10, origin.y);
      ctx.stroke();
      ctx.setLineDash([]);

      const usableW = Math.max(1, width - 56);
      const usableH = Math.max(1, height - 48);

      // Shaded Cluster Halos
      if (st.showHalos) {
        for (const c of CLUSTERS) {
          const center = toPx(c.cx, c.cy);
          const rxPx = c.rx * (usableW / 2) * 1.18;
          const ryPx = c.ry * (usableH / 2) * 1.18;
          const rad = Math.max(rxPx, ryPx);

          ctx.save();
          ctx.translate(center.x, center.y);
          ctx.scale(rxPx / rad, ryPx / rad);
          const grad = ctx.createRadialGradient(0, 0, rad * 0.1, 0, 0, rad);
          grad.addColorStop(0, `rgba(${c.rgb.r}, ${c.rgb.g}, ${c.rgb.b}, 0.16)`);
          grad.addColorStop(0.7, `rgba(${c.rgb.r}, ${c.rgb.g}, ${c.rgb.b}, 0.06)`);
          grad.addColorStop(1, `rgba(${c.rgb.r}, ${c.rgb.g}, ${c.rgb.b}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Cluster dashed boundary + label
          ctx.save();
          ctx.strokeStyle = `rgba(${c.rgb.r}, ${c.rgb.g}, ${c.rgb.b}, 0.28)`;
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.ellipse(center.x, center.y, rxPx * 0.88, ryPx * 0.88, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.fillStyle = `rgba(${c.rgb.r}, ${c.rgb.g}, ${c.rgb.b}, 0.85)`;
          ctx.textAlign = 'center';
          ctx.fillText(c.label, center.x, center.y - ryPx * 0.72);
        }
      }

      const qPx = toPx(st.queryPos.x, st.queryPos.y);

      // Compute pixel radius for k-th neighbor
      const kDistPx = st.nearestList.reduce((maxD, item) => {
        const p = toPx(item.node.x, item.node.y);
        return Math.max(maxD, Math.hypot(p.x - qPx.x, p.y - qPx.y));
      }, 28);

      // k-NN Concentric Radius Rings
      const { r, g, b } = st.accentRgb;
      ctx.save();
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.38)`;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(qPx.x, qPx.y, kDistPx + 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.16)`;
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.arc(qPx.x, qPx.y, (kDistPx + 6) * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Animated expanding pulse ring
      if (!reduced) {
        const pulseR = 8 + pulsePhaseRef.current * Math.max(28, kDistPx);
        const alpha = (1 - pulsePhaseRef.current) * 0.38;
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(qPx.x, qPx.y, pulseR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // k-NN Similarity Connector Edges
      const kSet = new Set(st.nearestList.map((n) => n.node.id));
      for (const item of st.nearestList) {
        const p = toPx(item.node.x, item.node.y);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.65)`;
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(qPx.x, qPx.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        // Midpoint cosine similarity label
        const mx = (qPx.x + p.x) / 2;
        const my = (qPx.y + p.y) / 2;
        const label = item.sim.toFixed(2);
        ctx.font = '500 9.5px "JetBrains Mono", monospace';
        const tw = ctx.measureText(label).width + 8;
        ctx.fillStyle = 'rgba(11, 13, 19, 0.9)';
        ctx.fillRect(mx - tw / 2, my - 7, tw, 14);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.45)`;
        ctx.lineWidth = 0.75;
        ctx.strokeRect(mx - tw / 2, my - 7, tw, 14);
        ctx.fillStyle = '#ECEEF2';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, mx, my);
      }

      // Document Embedding Nodes
      for (const node of EMBEDDING_NODES) {
        const cluster = CLUSTERS.find((c) => c.id === node.cluster) ?? CLUSTERS[0];
        const p = toPx(node.x, node.y);
        const isNeighbor = kSet.has(node.id);
        const isHovered = st.hoveredNodeId === node.id;

        const baseR = (isNeighbor ? 5.2 : 3.8) * st.pointScale;

        if (isNeighbor || isHovered) {
          ctx.fillStyle = `rgba(${cluster.rgb.r}, ${cluster.rgb.g}, ${cluster.rgb.b}, 0.25)`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, baseR + 5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = cluster.color;
        ctx.globalAlpha = isNeighbor || isHovered || !st.hoveredNodeId ? 1 : 0.45;
        ctx.beginPath();
        ctx.arc(p.x, p.y, baseR, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        if (isHovered || isNeighbor) {
          ctx.strokeStyle = isHovered ? '#FFFFFF' : '#ECEEF2';
          ctx.lineWidth = isHovered ? 1.8 : 1.1;
          ctx.stroke();
        }
      }

      // Query Vector Marker (Q*)
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.25)`;
      ctx.beginPath();
      ctx.arc(qPx.x, qPx.y, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ECEEF2';
      ctx.strokeStyle = st.accentColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(qPx.x, qPx.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#ECEEF2';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('Q*', qPx.x + 10, qPx.y - 8);

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const mapPointerToNorm = (clientX: number, clientY: number) => {
    const container = containerRef.current;
    if (!container) return null;
    const rect = container.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const padX = 28;
    const padY = 24;
    const usableW = Math.max(1, rect.width - padX * 2);
    const usableH = Math.max(1, rect.height - padY * 2);
    const nx = clamp(((px - padX) / usableW) * 2 - 1, -0.95, 0.95);
    const ny = clamp(((py - padY) / usableH) * 2 - 1, -0.95, 0.95);
    return { px, py, nx, ny, w: rect.width, h: rect.height };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const mapped = mapPointerToNorm(e.clientX, e.clientY);
    if (!mapped) return;

    const padX = 28;
    const padY = 24;
    const usableW = Math.max(1, mapped.w - padX * 2);
    const usableH = Math.max(1, mapped.h - padY * 2);

    let bestId: string | null = null;
    let bestDist = 15;
    for (const node of EMBEDDING_NODES) {
      const nodePx = padX + ((node.x + 1) / 2) * usableW;
      const nodePy = padY + ((node.y + 1) / 2) * usableH;
      const d = Math.hypot(nodePx - mapped.px, nodePy - mapped.py);
      if (d < bestDist) {
        bestDist = d;
        bestId = node.id;
      }
    }

    setHoveredNodeId(bestId);
    if (bestId) {
      setHoverScreen({ x: mapped.px, y: mapped.py, w: mapped.w, h: mapped.h });
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const mapped = mapPointerToNorm(e.clientX, e.clientY);
    if (!mapped) return;
    setQueryPos({ x: mapped.nx, y: mapped.ny });
  };

  const hoveredNode = useMemo(
    () => (hoveredNodeId ? EMBEDDING_NODES.find((n) => n.id === hoveredNodeId) ?? null : null),
    [hoveredNodeId],
  );

  const hoveredCluster = hoveredNode
    ? CLUSTERS.find((c) => c.id === hoveredNode.cluster)
    : null;

  const hoveredCosine = hoveredNode
    ? neighborMap.get(hoveredNode.id) ??
      computeCosineSim(queryPos.x, queryPos.y, hoveredNode.x, hoveredNode.y)
    : 0;

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <LocateFixed className="h-3.5 w-3.5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Embedding Cluster Map
              </span>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[10px] text-[#9499A6] tabular-nums">
                k={safeK} NN · {EMBEDDING_NODES.length} chunks
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Click anywhere on the vector space to drop Query Vector Q* · Hover nodes for metadata
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {QUERY_PROBES.map((probe) => {
            const active =
              Math.abs(queryPos.x - probe.x) < 0.02 && Math.abs(queryPos.y - probe.y) < 0.02;
            return (
              <button
                key={probe.label}
                type="button"
                onClick={() => setQueryPos({ x: probe.x, y: probe.y })}
                className={`rounded-md border px-2 py-1 font-mono text-[10px] transition-colors cursor-pointer ${
                  active
                    ? 'text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
                style={
                  active
                    ? {
                        borderColor: accentColor,
                        backgroundColor: `${accentColor}1E`,
                      }
                    : undefined
                }
              >
                {probe.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Canvas 2D Plot Area */}
      <div
        ref={containerRef}
        className="relative h-[300px] w-full select-none bg-[#07090D]"
      >
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setHoveredNodeId(null)}
          onClick={handleCanvasClick}
          className="block h-full w-full cursor-crosshair"
        />

        {/* Cluster Legend Overlay */}
        <div className="pointer-events-none absolute left-3 top-2.5 flex flex-wrap items-center gap-2 rounded-md border border-[#1E2230] bg-[#0B0D13]/85 px-2.5 py-1 font-mono text-[9.5px] backdrop-blur-sm">
          {CLUSTERS.map((c) => (
            <span key={c.id} className="inline-flex items-center gap-1 text-[#C8CCD6]">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
              {c.label}
            </span>
          ))}
        </div>

        {/* Query Coordinates Badge */}
        <div className="pointer-events-none absolute right-3 top-2.5 flex items-center gap-1.5 rounded-md border border-[#1E2230] bg-[#0B0D13]/85 px-2.5 py-1 font-mono text-[10px] text-[#9499A6] tabular-nums backdrop-blur-sm">
          <Crosshair className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
          <span>
            Q* ({queryPos.x.toFixed(2)}, {queryPos.y.toFixed(2)})
          </span>
        </div>

        {/* Hover Metadata Tooltip */}
        {hoveredNode && hoveredCluster && (
          <div
            className="pointer-events-none absolute z-10 w-56 rounded-lg border border-[#2A2F40] bg-[#0F1117]/95 p-2.5 shadow-xl backdrop-blur-sm"
            style={{
              left: `${Math.min(Math.max(10, hoverScreen.x + 12), Math.max(10, hoverScreen.w - 236))}px`,
              top: `${Math.min(Math.max(10, hoverScreen.y - 14), Math.max(10, hoverScreen.h - 92))}px`,
            }}
          >
            <div className="flex items-center justify-between gap-2 font-mono text-[9.5px]">
              <span
                className="rounded border px-1.5 py-[1px] font-semibold"
                style={{
                  color: hoveredCluster.color,
                  borderColor: `${hoveredCluster.color}55`,
                  backgroundColor: `${hoveredCluster.color}18`,
                }}
              >
                {hoveredCluster.label}
              </span>
              <span className="text-[#9499A6] tabular-nums">{hoveredNode.tokens} tok</span>
            </div>
            <div className="mt-1.5 truncate font-mono text-[11px] font-semibold text-[#ECEEF2]">
              {hoveredNode.title}
            </div>
            <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-[#9499A6] tabular-nums">
              <span>{hoveredNode.id}</span>
              <span className="text-[#22C55E]">cos {hoveredCosine.toFixed(3)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Top-k Nearest Neighbors Strip */}
      <div className="border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-[#636875]">
          <span className="inline-flex items-center gap-1.5 uppercase tracking-wider">
            <Layers className="h-3 w-3" strokeWidth={1.5} />
            Top-{safeK} Retrieved Vector Neighbors
          </span>
          <span className="inline-flex items-center gap-1 text-[#9499A6]">
            <Eye className="h-3 w-3" strokeWidth={1.5} />
            {showHalos ? 'Cluster Halos On' : 'Halos Hidden'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {nearestList.map((item) => {
            const c = CLUSTERS.find((cl) => cl.id === item.node.cluster) ?? CLUSTERS[0];
            return (
              <div
                key={item.node.id}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#1E2230] bg-[#161922] px-2 py-1 font-mono text-[10px] tabular-nums"
              >
                <Sparkles className="h-2.5 w-2.5" style={{ color: c.color }} strokeWidth={1.5} />
                <span className="text-[#ECEEF2]">{item.node.title}</span>
                <span className="text-[#22C55E]">{item.sim.toFixed(3)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
