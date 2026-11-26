import React, { useEffect, useRef } from 'react';
import { hexToRgbBytes } from '../webgl/shaderUtils';

export interface CircuitFlashProps {
  /** Lattice pitch in CSS pixels between PCB routing tracks */
  gridPitch?: number;
  /** Signal packet travel speed in CSS pixels per second */
  packetSpeed?: number;
  /** Average automatic electric signal pulses emitted per second */
  pulseRate?: number;
  /** Dormant copper PCB trace hex color */
  traceColor?: string;
  /** Electric signal packet and energized via accent color */
  accentColor?: string;
  /** Opaque PCB substrate background color */
  backgroundColor?: string;
  /** Enable hover illumination and click burst injection */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

interface Point2D {
  x: number;
  y: number;
}

interface PcbNode {
  x: number;
  y: number;
  isIcPin: boolean;
  heat: number;
  traceIndices: number[];
}

interface PcbTrace {
  points: Point2D[];
  cumLens: number[];
  totalLen: number;
  startNode: number;
  endNode: number;
  busGroup: number;
}

interface IcPackage {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface SignalPacket {
  traceIdx: number;
  dist: number;
  dir: 1 | -1;
  speedScale: number;
  trailLen: number;
  hopsLeft: number;
}

interface ClickPulse {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface PcbNetwork {
  nodes: PcbNode[];
  traces: PcbTrace[];
  ics: IcPackage[];
}

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function samplePolyline(
  trace: PcbTrace,
  dist: number,
): { x: number; y: number } {
  const { points, cumLens, totalLen } = trace;
  if (points.length === 0) return { x: 0, y: 0 };
  if (dist <= 0) return points[0];
  if (dist >= totalLen) return points[points.length - 1];

  for (let i = 1; i < cumLens.length; i += 1) {
    if (dist <= cumLens[i]) {
      const segStart = cumLens[i - 1];
      const segLen = Math.max(0.0001, cumLens[i] - segStart);
      const t = (dist - segStart) / segLen;
      const a = points[i - 1];
      const b = points[i];
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      };
    }
  }
  return points[points.length - 1];
}

function buildChamferedRoute(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  pitch: number,
  horizontalFirst: boolean,
): Point2D[] {
  const dx = bx - ax;
  const dy = by - ay;
  const adx = Math.abs(dx);
  const ady = Math.abs(dy);
  const sx = dx >= 0 ? 1 : -1;
  const sy = dy >= 0 ? 1 : -1;

  if (adx < 1 || ady < 1 || Math.abs(adx - ady) < 1) {
    return [
      { x: ax, y: ay },
      { x: bx, y: by },
    ];
  }

  const diag = Math.min(adx, ady, pitch * (adx > pitch * 2 && ady > pitch * 2 ? 1.5 : 0.9));

  if (horizontalFirst) {
    if (adx >= ady) {
      const midX1 = ax + (adx - diag) * sx * 0.5;
      const midX2 = midX1 + diag * sx;
      const midY = ay + diag * sy;
      if (Math.abs(midY - by) < 1) {
        return [
          { x: ax, y: ay },
          { x: midX1, y: ay },
          { x: midX2, y: by },
          { x: bx, y: by },
        ];
      }
      return [
        { x: ax, y: ay },
        { x: bx - diag * sx, y: ay },
        { x: bx, y: ay + diag * sy },
        { x: bx, y: by },
      ];
    }
    return [
      { x: ax, y: ay },
      { x: ax + diag * sx, y: ay + diag * sy },
      { x: bx, y: by - (ady - diag) * sy * 0.1 },
      { x: bx, y: by },
    ].filter((p, idx, arr) => idx === 0 || Math.hypot(p.x - arr[idx - 1].x, p.y - arr[idx - 1].y) > 0.5);
  }

  // Vertical-first 45-degree mitered routing
  const chamfer = Math.min(adx, ady);
  if (ady >= adx) {
    const legY = (ady - chamfer) * 0.5;
    return [
      { x: ax, y: ay },
      { x: ax, y: ay + legY * sy },
      { x: bx, y: ay + (legY + chamfer) * sy },
      { x: bx, y: by },
    ];
  }
  const legX = (adx - chamfer) * 0.5;
  return [
    { x: ax, y: ay },
    { x: ax + legX * sx, y: ay },
    { x: ax + (legX + chamfer) * sx, y: by },
    { x: bx, y: by },
  ];
}

function generatePcbNetwork(width: number, height: number, pitch: number): PcbNetwork {
  const rng = createRng(48271);
  const cols = Math.max(6, Math.floor(width / pitch));
  const rows = Math.max(5, Math.floor(height / pitch));
  const ox = (width - (cols - 1) * pitch) * 0.5;
  const oy = (height - (rows - 1) * pitch) * 0.5;

  const toPx = (c: number, r: number): Point2D => ({
    x: ox + c * pitch,
    y: oy + r * pitch,
  });

  const nodes: PcbNode[] = [];
  const nodeMap = new Map<string, number>();

  const getOrCreateNode = (c: number, r: number, isIcPin = false): number => {
    const key = `${c}:${r}`;
    const existing = nodeMap.get(key);
    if (existing !== undefined) {
      if (isIcPin) nodes[existing].isIcPin = true;
      return existing;
    }
    const pos = toPx(c, r);
    const idx = nodes.length;
    nodes.push({
      x: pos.x,
      y: pos.y,
      isIcPin,
      heat: 0,
      traceIndices: [],
    });
    nodeMap.set(key, idx);
    return idx;
  };

  const traces: PcbTrace[] = [];
  const addTrace = (
    c1: number,
    r1: number,
    c2: number,
    r2: number,
    horizontalFirst: boolean,
    busGroup: number,
    pinStart = false,
    pinEnd = false,
  ) => {
    if (c1 === c2 && r1 === r2) return;
    const p1 = toPx(c1, r1);
    const p2 = toPx(c2, r2);
    const pts = buildChamferedRoute(p1.x, p1.y, p2.x, p2.y, pitch, horizontalFirst);
    if (pts.length < 2) return;

    const cumLens: number[] = [0];
    let totalLen = 0;
    for (let i = 1; i < pts.length; i += 1) {
      totalLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      cumLens.push(totalLen);
    }
    if (totalLen < 4) return;

    const startNode = getOrCreateNode(c1, r1, pinStart);
    const endNode = getOrCreateNode(c2, r2, pinEnd);
    const traceIdx = traces.length;
    traces.push({
      points: pts,
      cumLens,
      totalLen,
      startNode,
      endNode,
      busGroup,
    });
    nodes[startNode].traceIndices.push(traceIdx);
    nodes[endNode].traceIndices.push(traceIdx);
  };

  // Place 2-3 clean IC packages inside interior grid
  const ics: IcPackage[] = [];
  const icCenters = [
    { c: Math.round(cols * 0.34), r: Math.round(rows * 0.45) },
    { c: Math.round(cols * 0.68), r: Math.round(rows * 0.56) },
  ];

  icCenters.forEach((icCenter, icIdx) => {
    const icWCells = Math.min(3, Math.max(2, Math.floor(cols * 0.14)));
    const icHCells = Math.min(3, Math.max(2, Math.floor(rows * 0.18)));
    const leftC = Math.max(2, Math.min(cols - icWCells - 3, icCenter.c - Math.floor(icWCells / 2)));
    const topR = Math.max(2, Math.min(rows - icHCells - 3, icCenter.r - Math.floor(icHCells / 2)));
    const topLeft = toPx(leftC, topR);
    ics.push({
      x: topLeft.x - pitch * 0.35,
      y: topLeft.y - pitch * 0.35,
      w: icWCells * pitch + pitch * 0.7,
      h: icHCells * pitch + pitch * 0.7,
    });

    // Fan-out parallel bus traces from IC edges
    for (let k = 0; k <= icWCells; k += 1) {
      const pinC = leftC + k;
      const topPinR = topR - 1;
      const botPinR = topR + icHCells + 1;

      if (topPinR >= 1) {
        const targetR = Math.max(0, topPinR - (2 + Math.floor(rng() * Math.max(2, rows * 0.25))));
        const targetC = Math.max(
          0,
          Math.min(cols - 1, pinC + (k - Math.floor(icWCells / 2)) * 2),
        );
        addTrace(pinC, topPinR, targetC, targetR, false, icIdx, true, false);
      }

      if (botPinR <= rows - 2) {
        const targetR = Math.min(
          rows - 1,
          botPinR + (2 + Math.floor(rng() * Math.max(2, rows * 0.25))),
        );
        const targetC = Math.max(
          0,
          Math.min(cols - 1, pinC + (k - Math.floor(icWCells / 2)) * 2),
        );
        addTrace(pinC, botPinR, targetC, targetR, false, icIdx, true, false);
      }
    }

    for (let k = 0; k <= icHCells; k += 1) {
      const pinR = topR + k;
      const leftPinC = leftC - 1;
      const rightPinC = leftC + icWCells + 1;

      if (leftPinC >= 1) {
        const targetC = Math.max(0, leftPinC - (2 + Math.floor(rng() * Math.max(2, cols * 0.24))));
        const targetR = Math.max(0, Math.min(rows - 1, pinR + (k - 1)));
        addTrace(leftPinC, pinR, targetC, targetR, true, icIdx + 2, true, false);
      }

      if (rightPinC <= cols - 2) {
        const targetC = Math.min(
          cols - 1,
          rightPinC + (2 + Math.floor(rng() * Math.max(2, cols * 0.24))),
        );
        const targetR = Math.max(0, Math.min(rows - 1, pinR + (k - 1)));
        addTrace(rightPinC, pinR, targetC, targetR, true, icIdx + 2, true, false);
      }
    }
  });

  // Add trunk bus highways spanning across board sectors with 45-deg miters
  const trunkCount = Math.max(6, Math.floor((cols + rows) * 0.48));
  for (let i = 0; i < trunkCount; i += 1) {
    const c1 = Math.floor(rng() * (cols - 1));
    const r1 = Math.floor(rng() * (rows - 1));
    const spanC = Math.round((rng() - 0.5) * cols * 0.55);
    const spanR = Math.round((rng() - 0.5) * rows * 0.55);
    const c2 = Math.max(0, Math.min(cols - 1, c1 + spanC));
    const r2 = Math.max(0, Math.min(rows - 1, r1 + spanR));
    if (Math.abs(c2 - c1) + Math.abs(r2 - r1) < 2) continue;

    const horiz = rng() > 0.45;
    addTrace(c1, r1, c2, r2, horiz, i % 4, false, false);

    // Parallel companion bus line for authentic differential pair look
    if (rng() > 0.52) {
      const dc = horiz ? 0 : 1;
      const dr = horiz ? 1 : 0;
      const pc1 = Math.min(cols - 1, c1 + dc);
      const pr1 = Math.min(rows - 1, r1 + dr);
      const pc2 = Math.min(cols - 1, c2 + dc);
      const pr2 = Math.min(rows - 1, r2 + dr);
      addTrace(pc1, pr1, pc2, pr2, horiz, i % 4, false, false);
    }
  }

  return { nodes, traces, ics };
}

export const CircuitFlash: React.FC<CircuitFlashProps> = ({
  gridPitch = 28,
  packetSpeed = 180,
  pulseRate = 3.5,
  traceColor = '#1C2333',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTriggerRef = useRef<(() => void) | null>(null);

  const propsRef = useRef({
    gridPitch,
    packetSpeed,
    pulseRate,
    traceColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    gridPitch,
    packetSpeed,
    pulseRate,
    traceColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    renderTriggerRef.current?.();
  }, [
    gridPitch,
    packetSpeed,
    pulseRate,
    traceColor,
    accentColor,
    backgroundColor,
    interactive,
  ]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let disposed = false;
    let rafId = 0;
    let width = Math.max(1, container.clientWidth || 640);
    let height = Math.max(1, container.clientHeight || 360);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const safePitch = () =>
      Number.isFinite(propsRef.current.gridPitch)
        ? Math.max(14, Math.min(64, Math.round(propsRef.current.gridPitch)))
        : 28;

    let builtPitch = safePitch();
    let network = generatePcbNetwork(width, height, builtPitch);
    const packets: SignalPacket[] = [];
    const pulses: ClickPulse[] = [];

    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      inside: false,
      energy: 0,
    };

    const motionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReducedMotion = Boolean(motionQuery?.matches);

    const spawnPacketOnTrace = (
      traceIdx: number,
      dir: 1 | -1,
      hopsLeft = 1,
      speedScale = 0.85 + Math.random() * 0.45,
    ) => {
      const trace = network.traces[traceIdx];
      if (!trace) return;
      packets.push({
        traceIdx,
        dist: dir === 1 ? 0 : trace.totalLen,
        dir,
        speedScale,
        trailLen: Math.min(trace.totalLen * 0.65, 36 + Math.random() * 34),
        hopsLeft,
      });
      if (packets.length > 64) {
        packets.shift();
      }
    };

    const seedInitialPackets = () => {
      packets.length = 0;
      const count = Math.min(8, network.traces.length);
      for (let i = 0; i < count; i += 1) {
        const idx = Math.floor((i / Math.max(1, count)) * network.traces.length);
        const trace = network.traces[idx];
        if (!trace) continue;
        packets.push({
          traceIdx: idx,
          dist: trace.totalLen * ((i * 0.27) % 0.8),
          dir: i % 2 === 0 ? 1 : -1,
          speedScale: 0.9 + (i % 3) * 0.12,
          trailLen: Math.min(trace.totalLen * 0.6, 44),
          hopsLeft: 1,
        });
      }
    };

    seedInitialPackets();

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const nextW = rect.width > 0 ? Math.floor(rect.width) : container.clientWidth || 640;
      const nextH = rect.height > 0 ? Math.floor(rect.height) : container.clientHeight || 360;
      const changed = nextW !== width || nextH !== height;
      width = Math.max(1, Number.isFinite(nextW) ? nextW : 640);
      height = Math.max(1, Number.isFinite(nextH) ? nextH : 360);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (changed) {
        builtPitch = safePitch();
        network = generatePcbNetwork(width, height, builtPitch);
        seedInitialPackets();
      }
    };

    syncSize();

    let spawnAccumulator = 0;
    let lastTime = performance.now();

    const renderFrame = (dt: number) => {
      const cur = propsRef.current;
      const targetPitch = safePitch();
      if (targetPitch !== builtPitch) {
        builtPitch = targetPitch;
        network = generatePcbNetwork(width, height, builtPitch);
        seedInitialPackets();
      }

      const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
      const [trR, trG, trB] = hexToRgbBytes(cur.traceColor, [28, 35, 51]);
      const [acR, acG, acB] = hexToRgbBytes(cur.accentColor, [59, 130, 246]);

      const speedPx = Number.isFinite(cur.packetSpeed) ? Math.max(20, cur.packetSpeed) : 180;
      const rate = Number.isFinite(cur.pulseRate) ? Math.max(0, cur.pulseRate) : 3.5;

      if (!isReducedMotion) {
        const energyTarget = cur.interactive && pointer.inside ? 1 : 0;
        pointer.energy += (energyTarget - pointer.energy) * Math.min(1, dt * 10);

        spawnAccumulator += dt * rate;
        while (spawnAccumulator >= 1 && network.traces.length > 0) {
          spawnAccumulator -= 1;
          const idx = Math.floor(Math.random() * network.traces.length);
          const dir: 1 | -1 = Math.random() > 0.5 ? 1 : -1;
          const startNode =
            dir === 1 ? network.traces[idx].startNode : network.traces[idx].endNode;
          if (network.nodes[startNode]) {
            network.nodes[startNode].heat = Math.max(network.nodes[startNode].heat, 0.75);
          }
          spawnPacketOnTrace(idx, dir, 1);
        }

        for (let i = network.nodes.length - 1; i >= 0; i -= 1) {
          if (network.nodes[i].heat > 0) {
            network.nodes[i].heat = Math.max(0, network.nodes[i].heat - dt * 1.9);
          }
        }

        for (let i = packets.length - 1; i >= 0; i -= 1) {
          const pkt = packets[i];
          const trace = network.traces[pkt.traceIdx];
          if (!trace) {
            packets.splice(i, 1);
            continue;
          }
          pkt.dist += pkt.dir * speedPx * pkt.speedScale * dt;

          if ((pkt.dir === 1 && pkt.dist >= trace.totalLen) || (pkt.dir === -1 && pkt.dist <= 0)) {
            const hitNodeIdx = pkt.dir === 1 ? trace.endNode : trace.startNode;
            const hitNode = network.nodes[hitNodeIdx];
            if (hitNode) {
              hitNode.heat = 1;
              if (pkt.hopsLeft > 0 && hitNode.traceIndices.length > 1) {
                const candidates = hitNode.traceIndices.filter((t) => t !== pkt.traceIdx);
                const nextTraceIdx =
                  candidates[Math.floor(Math.random() * candidates.length)];
                const nextTrace = network.traces[nextTraceIdx];
                if (nextTrace) {
                  const nextDir: 1 | -1 = nextTrace.startNode === hitNodeIdx ? 1 : -1;
                  spawnPacketOnTrace(nextTraceIdx, nextDir, pkt.hopsLeft - 1, pkt.speedScale);
                }
              }
            }
            packets.splice(i, 1);
          }
        }

        for (let i = pulses.length - 1; i >= 0; i -= 1) {
          const p = pulses[i];
          p.radius += dt * Math.max(160, speedPx * 1.1);
          p.alpha = Math.max(0, 1 - p.radius / p.maxRadius);
          if (p.alpha <= 0.01) {
            pulses.splice(i, 1);
          }
        }
      }

      // 1. Substrate fill
      ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
      ctx.fillRect(0, 0, width, height);

      // 2. Subtle IC footprint silhouettes
      for (const ic of network.ics) {
        ctx.fillStyle = `rgba(${trR}, ${trG}, ${trB}, 0.28)`;
        ctx.strokeStyle = `rgba(${trR}, ${trG}, ${trB}, 0.85)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(ic.x, ic.y, ic.w, ic.h, 4);
        ctx.fill();
        ctx.stroke();

        // Corner pin-1 registration mark
        ctx.fillStyle = `rgba(${acR}, ${acG}, ${acB}, 0.35)`;
        ctx.beginPath();
        ctx.arc(ic.x + 7, ic.y + 7, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Base copper PCB traces
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const hoverRadius = builtPitch * 4.2;

      for (const trace of network.traces) {
        ctx.beginPath();
        for (let k = 0; k < trace.points.length; k += 1) {
          const pt = trace.points[k];
          if (k === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = `rgb(${trR}, ${trG}, ${trB})`;
        ctx.lineWidth = 1.35;
        ctx.stroke();

        // Subtle proximity illumination near cursor
        if (cur.interactive && pointer.energy > 0.02) {
          const mid = samplePolyline(trace, trace.totalLen * 0.5);
          const dist = Math.hypot(mid.x - pointer.x, mid.y - pointer.y);
          if (dist < hoverRadius) {
            const prox = (1 - dist / hoverRadius) * pointer.energy;
            ctx.strokeStyle = `rgba(${acR}, ${acG}, ${acB}, ${(prox * 0.38).toFixed(3)})`;
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }
        }
      }

      // 4. Via pads & IC solder pads
      for (const node of network.nodes) {
        let proximity = 0;
        if (cur.interactive && pointer.energy > 0.02) {
          const d = Math.hypot(node.x - pointer.x, node.y - pointer.y);
          if (d < hoverRadius) {
            proximity = (1 - d / hoverRadius) * pointer.energy * 0.55;
          }
        }
        const glow = Math.max(node.heat, proximity);

        if (glow > 0.05) {
          ctx.fillStyle = `rgba(${acR}, ${acG}, ${acB}, ${(glow * 0.25).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(node.x, node.y, 4.5 + glow * 4.5, 0, Math.PI * 2);
          ctx.fill();
        }

        const r = node.isIcPin ? 2.8 : 2.3;
        ctx.fillStyle =
          glow > 0.08
            ? `rgba(${Math.round(trR + (acR - trR) * glow)}, ${Math.round(
                trG + (acG - trG) * glow,
              )}, ${Math.round(trB + (acB - trB) * glow)}, 1)`
            : `rgb(${trR}, ${trG}, ${trB})`;
        ctx.beginPath();
        ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
        ctx.fill();

        if (!node.isIcPin) {
          ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
          ctx.beginPath();
          ctx.arc(node.x, node.y, 1.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 5. Electric signal packets (polyline-aligned luminous streaks)
      if (packets.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const steps = 10;

        for (const pkt of packets) {
          const trace = network.traces[pkt.traceIdx];
          if (!trace) continue;
          const headDist = Math.max(0, Math.min(trace.totalLen, pkt.dist));
          const tailDist = Math.max(
            0,
            Math.min(trace.totalLen, headDist - pkt.dir * pkt.trailLen),
          );

          for (let s = 0; s < steps; s += 1) {
            const t0 = s / steps;
            const t1 = (s + 1) / steps;
            const d0 = tailDist + (headDist - tailDist) * t0;
            const d1 = tailDist + (headDist - tailDist) * t1;
            const p0 = samplePolyline(trace, d0);
            const p1 = samplePolyline(trace, d1);

            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.strokeStyle = `rgba(${acR}, ${acG}, ${acB}, ${(t1 * t1 * 0.85).toFixed(3)})`;
            ctx.lineWidth = 1.2 + t1 * 1.4;
            ctx.stroke();
          }

          const headPt = samplePolyline(trace, headDist);
          const headGlow = ctx.createRadialGradient(
            headPt.x,
            headPt.y,
            0,
            headPt.x,
            headPt.y,
            8,
          );
          headGlow.addColorStop(0, 'rgba(236, 238, 242, 0.95)');
          headGlow.addColorStop(0.35, `rgba(${acR}, ${acG}, ${acB}, 0.75)`);
          headGlow.addColorStop(1, `rgba(${acR}, ${acG}, ${acB}, 0)`);
          ctx.fillStyle = headGlow;
          ctx.beginPath();
          ctx.arc(headPt.x, headPt.y, 8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 6. Click discharge rings
      for (const pulse of pulses) {
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, pulse.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${acR}, ${acG}, ${acB}, ${(pulse.alpha * 0.55).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
    };

    const cancelLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden) return;
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = isReducedMotion
        ? 0
        : Math.max(0, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));

      renderFrame(dt);

      if (!isReducedMotion && !document.hidden && !disposed) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const requestDraw = () => {
      if (disposed || document.hidden) return;
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    renderTriggerRef.current = requestDraw;

    const onPointerMove = (e: PointerEvent) => {
      if (!propsRef.current.interactive) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      if (!Number.isFinite(px) || !Number.isFinite(py)) return;
      pointer.x = px;
      pointer.y = py;
      pointer.inside = true;
      if (isReducedMotion) requestDraw();
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      if (isReducedMotion) requestDraw();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!propsRef.current.interactive) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      if (!Number.isFinite(px) || !Number.isFinite(py)) return;

      // Find nearest node to inject signal burst
      let bestNodeIdx = -1;
      let bestDistSq = Infinity;
      for (let i = 0; i < network.nodes.length; i += 1) {
        const n = network.nodes[i];
        const dx = n.x - px;
        const dy = n.y - py;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestNodeIdx = i;
        }
      }

      const originX = bestNodeIdx >= 0 ? network.nodes[bestNodeIdx].x : px;
      const originY = bestNodeIdx >= 0 ? network.nodes[bestNodeIdx].y : py;

      pulses.push({
        x: originX,
        y: originY,
        radius: 4,
        maxRadius: Math.max(90, builtPitch * 4.5),
        alpha: 1,
      });

      if (bestNodeIdx >= 0) {
        const hit = network.nodes[bestNodeIdx];
        hit.heat = 1;
        for (const tIdx of hit.traceIndices) {
          const trace = network.traces[tIdx];
          if (!trace) continue;
          const dir: 1 | -1 = trace.startNode === bestNodeIdx ? 1 : -1;
          spawnPacketOnTrace(tIdx, dir, 2, 1.25);
        }
      }

      // Also excite up to 4 nearest traces around the click
      const nearestTraces = network.traces
        .map((trace, idx) => {
          const mid = samplePolyline(trace, trace.totalLen * 0.5);
          const d2 = (mid.x - px) * (mid.x - px) + (mid.y - py) * (mid.y - py);
          return { idx, d2, trace };
        })
        .sort((a, b) => a.d2 - b.d2)
        .slice(0, 4);

      for (const item of nearestTraces) {
        const pStart = item.trace.points[0];
        const pEnd = item.trace.points[item.trace.points.length - 1];
        const dStart = Math.hypot(pStart.x - px, pStart.y - py);
        const dEnd = Math.hypot(pEnd.x - px, pEnd.y - py);
        spawnPacketOnTrace(item.idx, dStart <= dEnd ? 1 : -1, 1, 1.2);
      }

      if (isReducedMotion) requestDraw();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        cancelLoop();
      } else {
        lastTime = performance.now();
        requestDraw();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReducedMotion = e.matches;
      cancelLoop();
      requestDraw();
    };

    const ro = new ResizeObserver(() => {
      syncSize();
      if (isReducedMotion) requestDraw();
    });
    ro.observe(container);

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);
    container.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery?.addEventListener('change', onMotionChange);

    renderFrame(0);
    if (!isReducedMotion && !document.hidden) {
      requestDraw();
    }

    return () => {
      disposed = true;
      renderTriggerRef.current = null;
      cancelLoop();
      ro.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery?.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden bg-[#0A0B0E] ${
        interactive ? 'cursor-crosshair' : ''
      } ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};
