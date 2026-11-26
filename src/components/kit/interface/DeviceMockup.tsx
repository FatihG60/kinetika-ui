import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  BatteryCharging,
  CheckCircle2,
  Cpu,
  Radio,
  Server,
  Terminal,
  Wifi,
} from 'lucide-react';

export type DeviceMockupType = 'phone' | 'tablet';
export type DeviceMockupView = 'Dashboard' | 'Metrics' | 'Terminal';

export interface DeviceMockupProps {
  /** Hardware chassis form factor */
  deviceType?: DeviceMockupType;
  /** Enable pointer-driven 3D perspective tilt and specular glass sheen */
  tiltEnabled?: boolean;
  /** Accent highlight color for active views, indicators, and telemetry curves */
  accentColor?: string;
  /** Initial embedded view rendered inside the device screen */
  initialView?: DeviceMockupView;
  /** Optional outer container className */
  className?: string;
}

interface ClusterNode {
  id: string;
  region: string;
  latency: string;
  load: number;
  rps: string;
}

const CLUSTER_NODES: ClusterNode[] = [
  { id: 'us-east', region: 'us-east-1', latency: '12ms', load: 68, rps: '8.4k' },
  { id: 'eu-central', region: 'eu-central-1', latency: '19ms', load: 54, rps: '5.1k' },
  { id: 'ap-tokyo', region: 'ap-tokyo-1', latency: '27ms', load: 41, rps: '3.7k' },
];

type MetricsRange = '1H' | '6H' | '24H';

const METRICS_SERIES: Record<
  MetricsRange,
  { labels: string[]; values: number[]; p99: string; throughput: string; success: string }
> = {
  '1H': {
    labels: ['10m', '20m', '30m', '40m', '50m', '60m'],
    values: [54, 68, 62, 84, 79, 91],
    p99: '16.4ms',
    throughput: '17.2k/s',
    success: '99.98%',
  },
  '6H': {
    labels: ['1h', '2h', '3h', '4h', '5h', '6h'],
    values: [46, 58, 72, 65, 81, 76],
    p99: '19.1ms',
    throughput: '15.8k/s',
    success: '99.96%',
  },
  '24H': {
    labels: ['04h', '08h', '12h', '16h', '20h', '24h'],
    values: [38, 61, 86, 92, 74, 67],
    p99: '21.8ms',
    throughput: '14.1k/s',
    success: '99.95%',
  },
};

interface TerminalLogLine {
  id: number;
  kind: 'cmd' | 'ok' | 'info';
  text: string;
}

const INITIAL_TERMINAL_LOGS: TerminalLogLine[] = [
  { id: 1, kind: 'cmd', text: '$ kinetika probe --cluster prod-edge' },
  { id: 2, kind: 'ok', text: '[ok] 3 regional pools healthy (p99 16.4ms)' },
  { id: 3, kind: 'info', text: '[sync] mesh heartbeat 120Hz locked' },
];

const COMMAND_PRESETS: { id: 'status' | 'deploy' | 'flush'; label: string; output: string }[] = [
  { id: 'status', label: 'status', output: '[ok] all 12 edge workers nominal · 0 dropped frames' },
  { id: 'deploy', label: 'deploy', output: '[ok] canary v4.2.1 promoted to 100% traffic' },
  { id: 'flush', label: 'flush', output: '[info] ring buffer flushed · 412 KB reclaimed' },
];

const VIEWS: DeviceMockupView[] = ['Dashboard', 'Metrics', 'Terminal'];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const DeviceMockup: React.FC<DeviceMockupProps> = ({
  deviceType = 'phone',
  tiltEnabled = true,
  accentColor = '#3B82F6',
  initialView = 'Dashboard',
  className = '',
}) => {
  const [activeView, setActiveView] = useState<DeviceMockupView>(initialView);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('us-east');
  const [turboBoost, setTurboBoost] = useState<boolean>(false);
  const [metricsRange, setMetricsRange] = useState<MetricsRange>('1H');
  const [activeBarIdx, setActiveBarIdx] = useState<number>(5);
  const [terminalLines, setTerminalLines] = useState<TerminalLogLine[]>(INITIAL_TERMINAL_LOGS);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const chassisRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);
  const terminalBoxRef = useRef<HTMLDivElement | null>(null);
  const nextLogIdRef = useRef<number>(4);

  const tiltEnabledRef = useRef<boolean>(tiltEnabled);
  const deviceTypeRef = useRef<DeviceMockupType>(deviceType);

  useEffect(() => {
    tiltEnabledRef.current = tiltEnabled;
  }, [tiltEnabled]);

  useEffect(() => {
    deviceTypeRef.current = deviceType;
  }, [deviceType]);

  useEffect(() => {
    setActiveView(initialView);
  }, [initialView]);

  useEffect(() => {
    const stage = stageRef.current;
    const chassis = chassisRef.current;
    if (!stage || !chassis) return undefined;

    let reduced = prefersReducedMotion();
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
    };
    mql?.addEventListener('change', onMotionChange);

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
      glare: 0.08,
      targetGlare: 0.08,
    };

    const applyTransform = () => {
      chassis.style.transform = `rotateX(${state.rx.toFixed(3)}deg) rotateY(${state.ry.toFixed(3)}deg)`;
      if (glareRef.current) {
        glareRef.current.style.background = `radial-gradient(circle at ${state.px.toFixed(1)}% ${state.py.toFixed(1)}%, rgba(236, 238, 242, ${state.glare.toFixed(3)}) 0%, transparent 64%)`;
      }
    };

    applyTransform();

    const onPointerMove = (e: PointerEvent) => {
      if (!tiltEnabledRef.current || reduced) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const maxAngle = deviceTypeRef.current === 'tablet' ? 10 : 13;

      state.targetRy = (nx - 0.5) * 2 * maxAngle;
      state.targetRx = (0.5 - ny) * 2 * maxAngle;
      state.targetPx = nx * 100;
      state.targetPy = ny * 100;
      state.targetGlare = 0.16;
    };

    const onPointerLeave = () => {
      state.targetRx = 0;
      state.targetRy = 0;
      state.targetPx = 50;
      state.targetPy = 50;
      state.targetGlare = 0.08;
    };

    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerleave', onPointerLeave);

    let rafId = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      if (lastTime === 0) lastTime = now;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (!tiltEnabledRef.current || reduced) {
        state.targetRx = 0;
        state.targetRy = 0;
        state.targetPx = 50;
        state.targetPy = 50;
        state.targetGlare = 0.06;
      }

      const stepScale = Number.isFinite(dt) && dt > 0 ? Math.min(2, dt * 60) : 1;
      const stiffness = 0.14 * stepScale;
      const damping = Math.pow(0.76, stepScale);

      state.vx = (state.vx + (state.targetRx - state.rx) * stiffness) * damping;
      state.vy = (state.vy + (state.targetRy - state.ry) * stiffness) * damping;
      state.rx += state.vx;
      state.ry += state.vy;

      const lerp = 1 - Math.pow(0.84, stepScale);
      state.px += (state.targetPx - state.px) * lerp;
      state.py += (state.targetPy - state.py) * lerp;
      state.glare += (state.targetGlare - state.glare) * lerp;

      applyTransform();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      mql?.removeEventListener('change', onMotionChange);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  const handleRunCommand = (preset: (typeof COMMAND_PRESETS)[number]) => {
    const cmdId = nextLogIdRef.current++;
    const outId = nextLogIdRef.current++;
    setTerminalLines((prev) => [
      ...prev.slice(-8),
      { id: cmdId, kind: 'cmd', text: `$ kinetika ${preset.label}` },
      { id: outId, kind: preset.id === 'flush' ? 'info' : 'ok', text: preset.output },
    ]);
    window.requestAnimationFrame(() => {
      const box = terminalBoxRef.current;
      if (box) {
        box.scrollTop = box.scrollHeight;
      }
    });
  };

  const isPhone = deviceType === 'phone';
  const selectedNode = CLUSTER_NODES.find((n) => n.id === selectedNodeId) ?? CLUSTER_NODES[0];
  const metricSeries = METRICS_SERIES[metricsRange];
  const activeBarValue = metricSeries.values[activeBarIdx] ?? metricSeries.values[0];
  const activeBarLabel = metricSeries.labels[activeBarIdx] ?? metricSeries.labels[0];

  return (
    <div
      ref={stageRef}
      className={`flex w-full items-center justify-center py-2 select-none ${className}`}
      style={{ perspective: '1100px' }}
    >
      <div
        ref={chassisRef}
        className={`relative flex flex-col border border-[#2A2F40] bg-[#11141C] shadow-[0_24px_60px_rgba(0,0,0,0.72)] transition-[width,height,border-radius] duration-300 ease-out ${
          isPhone
            ? 'h-[418px] w-[252px] rounded-[34px] p-[9px]'
            : 'h-[348px] w-full max-w-[508px] rounded-[24px] p-[11px]'
        }`}
        style={{
          transformStyle: 'preserve-3d',
          boxShadow: `0 24px 60px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(236, 238, 242, 0.14), 0 0 0 1px #1E2230`,
        }}
      >
        {/* Side Hardware Buttons */}
        {isPhone ? (
          <>
            <span
              aria-hidden="true"
              className="absolute top-20 -left-[3px] h-7 w-[2.5px] rounded-l bg-[#2A2F40]"
            />
            <span
              aria-hidden="true"
              className="absolute top-30 -left-[3px] h-10 w-[2.5px] rounded-l bg-[#2A2F40]"
            />
            <span
              aria-hidden="true"
              className="absolute top-24 -right-[3px] h-12 w-[2.5px] rounded-r bg-[#2A2F40]"
            />
          </>
        ) : (
          <>
            <span
              aria-hidden="true"
              className="absolute -top-[3px] right-14 h-[2.5px] w-10 rounded-t bg-[#2A2F40]"
            />
            <span
              aria-hidden="true"
              className="absolute -top-[3px] right-28 h-[2.5px] w-7 rounded-t bg-[#2A2F40]"
            />
          </>
        )}

        {/* Inner OLED Screen */}
        <div
          className={`relative flex min-h-0 flex-1 flex-col overflow-hidden border border-[#1E2230] bg-[#0A0B0E] ${
            isPhone ? 'rounded-[26px]' : 'rounded-[15px]'
          }`}
        >
          {/* Specular Glass Glare Overlay */}
          <div
            ref={glareRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20"
          />

          {/* Hardware Top Status Bar */}
          <div className="relative z-10 flex shrink-0 items-center justify-between border-b border-[#1E2230] bg-[#0F1117]/95 px-3.5 py-2">
            <span className="font-mono text-[10px] font-medium tabular-nums text-[#9499A6]">
              09:41
            </span>

            {isPhone ? (
              <div className="flex items-center gap-1.5 rounded-full border border-[#2A2F40] bg-[#0A0B0E] px-2.5 py-0.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1E2230] ring-1 ring-[#2A2F40]" />
                <span className="h-1 w-6 rounded-full bg-[#161922]" />
              </div>
            ) : (
              <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-[#636875]">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
                <span>KINETIKA WORKSTATION // PRO-11</span>
              </div>
            )}

            <div className="flex items-center gap-1.5 text-[#9499A6]">
              <Wifi className="h-3 w-3" strokeWidth={1.5} />
              <BatteryCharging className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.5} />
            </div>
          </div>

          {/* Embedded App Header & View Switcher */}
          <div className="relative z-10 flex shrink-0 items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0D0F15] px-3 py-2">
            {!isPhone && (
              <div className="flex items-center gap-1.5">
                <Server className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
                <span className="text-[11px] font-semibold tracking-tight text-[#ECEEF2]">
                  EdgeOS
                </span>
              </div>
            )}

            <div
              role="tablist"
              aria-label="Mockup screen views"
              className={`grid grid-cols-3 gap-1 rounded-md border border-[#1E2230] bg-[#0A0B0E] p-0.5 ${
                isPhone ? 'w-full' : 'w-[240px]'
              }`}
            >
              {VIEWS.map((view) => {
                const active = activeView === view;
                return (
                  <button
                    key={view}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveView(view)}
                    className={`rounded px-2 py-1 text-[10.5px] font-medium transition-colors cursor-pointer ${
                      active ? 'text-[#ECEEF2]' : 'text-[#636875] hover:text-[#9499A6]'
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: '#161922',
                            boxShadow: `inset 0 0 0 1px ${accentColor}66`,
                          }
                        : undefined
                    }
                  >
                    {view}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Screen View Content */}
          <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden p-3">
            {activeView === 'Dashboard' && (
              <div className="flex h-full flex-col justify-between gap-2.5">
                {/* Summary KPI Grid */}
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="rounded-md border border-[#1E2230] bg-[#0F1117] px-2 py-1.5">
                    <div className="font-mono text-[9px] text-[#636875]">RPS</div>
                    <div className="mt-0.5 font-mono text-[12px] font-semibold tabular-nums text-[#ECEEF2]">
                      {turboBoost ? '24.8k' : '17.2k'}
                    </div>
                  </div>
                  <div className="rounded-md border border-[#1E2230] bg-[#0F1117] px-2 py-1.5">
                    <div className="font-mono text-[9px] text-[#636875]">P99</div>
                    <div className="mt-0.5 font-mono text-[12px] font-semibold tabular-nums text-[#ECEEF2]">
                      {turboBoost ? '11.8ms' : selectedNode.latency}
                    </div>
                  </div>
                  <div className="rounded-md border border-[#1E2230] bg-[#0F1117] px-2 py-1.5">
                    <div className="font-mono text-[9px] text-[#636875]">SYNC</div>
                    <div className="mt-0.5 font-mono text-[12px] font-semibold tabular-nums text-[#22C55E]">
                      99.98%
                    </div>
                  </div>
                </div>

                {/* Regional Node Selector */}
                <div className="flex flex-1 flex-col justify-center gap-1.5">
                  <div className="flex items-center justify-between text-[10px] font-mono text-[#636875]">
                    <span>ACTIVE POOLS</span>
                    <span style={{ color: accentColor }}>{selectedNode.region}</span>
                  </div>
                  {CLUSTER_NODES.map((node) => {
                    const selected = node.id === selectedNode.id;
                    const loadPct = turboBoost ? Math.min(96, node.load + 14) : node.load;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => setSelectedNodeId(node.id)}
                        className="flex flex-col gap-1 rounded-md border px-2.5 py-1.5 text-left transition-colors cursor-pointer"
                        style={{
                          borderColor: selected ? `${accentColor}88` : '#1E2230',
                          backgroundColor: selected ? '#161922' : '#0F1117',
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 font-mono text-[10.5px] text-[#ECEEF2]">
                            <Radio
                              className="h-3 w-3"
                              style={{ color: selected ? accentColor : '#636875' }}
                              strokeWidth={1.5}
                            />
                            {node.region}
                          </span>
                          <span className="font-mono text-[10px] tabular-nums text-[#9499A6]">
                            {node.rps} · {node.latency}
                          </span>
                        </div>
                        <div className="h-1 w-full overflow-hidden rounded-full bg-[#1E2230]">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${loadPct}%`,
                              backgroundColor: selected ? accentColor : '#4B5568',
                            }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Turbo Capacity Toggle */}
                <button
                  type="button"
                  onClick={() => setTurboBoost((v) => !v)}
                  className="flex items-center justify-between rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1.5 text-[11px] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 font-medium text-[#ECEEF2]">
                    <Cpu className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.5} />
                    <span>Auto-Scale Burst</span>
                  </span>
                  <span
                    className="rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold"
                    style={{
                      backgroundColor: turboBoost ? `${accentColor}26` : '#0F1117',
                      color: turboBoost ? accentColor : '#636875',
                    }}
                  >
                    {turboBoost ? 'ACTIVE' : 'STANDBY'}
                  </span>
                </button>
              </div>
            )}

            {activeView === 'Metrics' && (
              <div className="flex h-full flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Activity
                      className="h-3.5 w-3.5"
                      style={{ color: accentColor }}
                      strokeWidth={1.5}
                    />
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-[#ECEEF2]">
                      {activeBarValue}% LOAD · {activeBarLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 rounded border border-[#1E2230] bg-[#0F1117] p-0.5">
                    {(['1H', '6H', '24H'] as MetricsRange[]).map((range) => (
                      <button
                        key={range}
                        type="button"
                        onClick={() => setMetricsRange(range)}
                        className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] cursor-pointer ${
                          metricsRange === range
                            ? 'bg-[#161922] text-[#ECEEF2]'
                            : 'text-[#636875] hover:text-[#9499A6]'
                        }`}
                      >
                        {range}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Interactive Telemetry Bar Chart */}
                <div className="flex flex-1 flex-col justify-end rounded-md border border-[#1E2230] bg-[#0F1117] p-3">
                  <div className="flex h-28 items-end gap-2">
                    {metricSeries.values.map((val, idx) => {
                      const active = idx === activeBarIdx;
                      return (
                        <button
                          key={metricSeries.labels[idx]}
                          type="button"
                          onClick={() => setActiveBarIdx(idx)}
                          onMouseEnter={() => setActiveBarIdx(idx)}
                          className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5 cursor-pointer"
                        >
                          <div className="flex w-full flex-1 items-end">
                            <div
                              className="w-full rounded-t-sm transition-all duration-200"
                              style={{
                                height: `${val}%`,
                                backgroundColor: active ? accentColor : '#252B3B',
                                boxShadow: active ? `0 0 12px ${accentColor}55` : 'none',
                              }}
                            />
                          </div>
                          <span
                            className={`font-mono text-[9px] tabular-nums ${
                              active ? 'text-[#ECEEF2]' : 'text-[#636875]'
                            }`}
                          >
                            {metricSeries.labels[idx]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-center">
                  <div className="rounded border border-[#1E2230] bg-[#0F1117] py-1.5">
                    <div className="font-mono text-[9px] text-[#636875]">P99</div>
                    <div className="font-mono text-[11px] font-semibold tabular-nums text-[#ECEEF2]">
                      {metricSeries.p99}
                    </div>
                  </div>
                  <div className="rounded border border-[#1E2230] bg-[#0F1117] py-1.5">
                    <div className="font-mono text-[9px] text-[#636875]">RATE</div>
                    <div className="font-mono text-[11px] font-semibold tabular-nums text-[#ECEEF2]">
                      {metricSeries.throughput}
                    </div>
                  </div>
                  <div className="rounded border border-[#1E2230] bg-[#0F1117] py-1.5">
                    <div className="font-mono text-[9px] text-[#636875]">OK</div>
                    <div className="font-mono text-[11px] font-semibold tabular-nums text-[#22C55E]">
                      {metricSeries.success}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeView === 'Terminal' && (
              <div className="flex h-full flex-col justify-between gap-2">
                <div className="flex items-center justify-between text-[10px] font-mono text-[#636875]">
                  <span className="flex items-center gap-1.5 text-[#9499A6]">
                    <Terminal
                      className="h-3 w-3"
                      style={{ color: accentColor }}
                      strokeWidth={1.5}
                    />
                    <span>tty0 · edge-shell</span>
                  </span>
                  <span className="flex items-center gap-1 text-[#22C55E]">
                    <CheckCircle2 className="h-3 w-3" strokeWidth={1.5} />
                    <span>LIVE</span>
                  </span>
                </div>

                <div
                  ref={terminalBoxRef}
                  className="flex-1 space-y-1 overflow-y-auto rounded-md border border-[#1E2230] bg-[#07080B] p-2.5 font-mono text-[10px] leading-relaxed"
                >
                  {terminalLines.map((line) => (
                    <div
                      key={line.id}
                      className={
                        line.kind === 'cmd'
                          ? 'text-[#ECEEF2]'
                          : line.kind === 'ok'
                            ? 'text-[#22C55E]'
                            : 'text-[#9499A6]'
                      }
                    >
                      {line.text}
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  {COMMAND_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleRunCommand(preset)}
                      className="flex-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Hardware Home Indicator */}
          <div className="relative z-10 flex shrink-0 items-center justify-center py-2">
            <span
              className="h-[3px] rounded-full bg-[#2A2F40]"
              style={{ width: isPhone ? '76px' : '116px' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
