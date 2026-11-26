import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Clock,
  Filter,
  OctagonX,
  RotateCcw,
  Terminal,
} from 'lucide-react';

export type TerminalStreamLineKind = 'cmd' | 'stdout' | 'stderr' | 'meta';

export interface TerminalStreamLine {
  id: string;
  stepIndex: number;
  kind: TerminalStreamLineKind;
  text: string;
  energy: number;
}

export interface TerminalCommandStep {
  id: string;
  command: string;
  exitCode: 0 | 1;
  latencyMs: number;
}

export interface TerminalAgentStreamProps {
  /** Velocity multiplier for line streaming cadence */
  streamSpeed?: number;
  /** Automatically begin streaming command steps on mount and replay */
  autoStart?: boolean;
  /** Render the live Canvas 2D signal meter and activity telemetry strip */
  showSignalStrip?: boolean;
  /** Primary highlight color for active meter spikes and command prompt */
  accentColor?: string;
  /** Incrementing key to reset and replay the terminal stream */
  replayKey?: number;
  /** Optional outer utility classes */
  className?: string;
}

const COMMAND_STEPS: TerminalCommandStep[] = [
  {
    id: 'cmd-1',
    command: 'npx vitest run tests/sessionMutex.spec.ts',
    exitCode: 1,
    latencyMs: 412,
  },
  {
    id: 'cmd-2',
    command: 'npx tsc --noEmit && npx vitest run',
    exitCode: 0,
    latencyMs: 684,
  },
];

const STREAM_LINES: TerminalStreamLine[] = [
  { id: 'l-1', stepIndex: 0, kind: 'cmd', text: '$ npx vitest run tests/sessionMutex.spec.ts', energy: 0.55 },
  { id: 'l-2', stepIndex: 0, kind: 'stdout', text: 'RUN  v3.1.2 /srv/kinetika-ui', energy: 0.42 },
  { id: 'l-3', stepIndex: 0, kind: 'stdout', text: '  [pass] acquires mutex on cold token cache (14ms)', energy: 0.65 },
  { id: 'l-4', stepIndex: 0, kind: 'stderr', text: '  [fail] coalesces concurrent refresh bursts (192ms)', energy: 0.96 },
  { id: 'l-5', stepIndex: 0, kind: 'stderr', text: '  AssertionError: expected status 401 to equal 200', energy: 0.92 },
  { id: 'l-6', stepIndex: 0, kind: 'meta', text: 'Process exited with code 1 (412ms) -> invoking auto-patcher', energy: 0.48 },
  { id: 'l-7', stepIndex: 1, kind: 'cmd', text: '$ npx tsc --noEmit && npx vitest run', energy: 0.6 },
  { id: 'l-8', stepIndex: 1, kind: 'stdout', text: 'tsc: 0 errors across 42 source files (248ms)', energy: 0.72 },
  { id: 'l-9', stepIndex: 1, kind: 'stdout', text: '  [pass] acquires mutex on cold token cache (11ms)', energy: 0.58 },
  { id: 'l-10', stepIndex: 1, kind: 'stdout', text: '  [pass] coalesces concurrent refresh bursts (18ms)', energy: 0.84 },
  { id: 'l-11', stepIndex: 1, kind: 'stdout', text: 'Test Files  6 passed (6) · Tests  28 passed (28)', energy: 0.78 },
  { id: 'l-12', stepIndex: 1, kind: 'meta', text: 'Verification complete -> EXIT 0 (684ms)', energy: 0.36 },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

function parseHex(hex: string): RgbColor {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  }
  return { r: 59, g: 130, b: 246 };
}

export const TerminalAgentStream: React.FC<TerminalAgentStreamProps> = ({
  streamSpeed = 1.0,
  autoStart = true,
  showSignalStrip = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeSpeed = Number.isFinite(streamSpeed) ? Math.max(0.25, Math.min(3.0, streamSpeed)) : 1.0;

  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);
  const [visibleCount, setVisibleCount] = useState<number>(() =>
    autoStart && prefersReducedMotion() ? STREAM_LINES.length : autoStart ? 1 : 0,
  );
  const [isStreaming, setIsStreaming] = useState<boolean>(() =>
    autoStart && !prefersReducedMotion(),
  );
  const [interrupted, setInterrupted] = useState<boolean>(false);
  const [stderrOnly, setStderrOnly] = useState<boolean>(false);

  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamTimerRef = useRef<number>(0);
  const visibleCountRef = useRef<number>(visibleCount);
  const spikeEnergyRef = useRef<number>(0.4);
  const isStreamingRef = useRef<boolean>(isStreaming);
  const interruptedRef = useRef<boolean>(interrupted);
  const accentRgbRef = useRef<RgbColor>(parseHex(accentColor));

  useEffect(() => {
    accentRgbRef.current = parseHex(accentColor);
  }, [accentColor]);

  useEffect(() => {
    isStreamingRef.current = isStreaming;
  }, [isStreaming]);

  useEffect(() => {
    interruptedRef.current = interrupted;
  }, [interrupted]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resetStream = useCallback(
    (startNow: boolean) => {
      streamTimerRef.current = 0;
      setInterrupted(false);
      interruptedRef.current = false;

      if (reducedMotion && startNow) {
        visibleCountRef.current = STREAM_LINES.length;
        setVisibleCount(STREAM_LINES.length);
        setIsStreaming(false);
        spikeEnergyRef.current = 0.25;
        return;
      }

      const initialCount = startNow ? 1 : 0;
      visibleCountRef.current = initialCount;
      setVisibleCount(initialCount);
      setIsStreaming(startNow);
      spikeEnergyRef.current = startNow ? 0.65 : 0.1;
    },
    [reducedMotion],
  );

  useEffect(() => {
    resetStream(autoStart);
  }, [replayKey, autoStart, resetStream]);

  // Stream progression loop
  useEffect(() => {
    if (!isStreaming || reducedMotion) return undefined;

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
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      streamTimerRef.current += dt * safeSpeed;
      const intervalSec = 0.34;

      if (streamTimerRef.current >= intervalSec) {
        streamTimerRef.current = 0;
        const nextCount = visibleCountRef.current + 1;
        if (nextCount <= STREAM_LINES.length) {
          visibleCountRef.current = nextCount;
          const emittedLine = STREAM_LINES[nextCount - 1];
          spikeEnergyRef.current = emittedLine ? emittedLine.energy : 0.5;
          setVisibleCount(nextCount);
          if (nextCount >= STREAM_LINES.length) {
            setIsStreaming(false);
            return;
          }
        } else {
          setIsStreaming(false);
          return;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isStreaming, safeSpeed, reducedMotion]);

  // Canvas 2D Background Signal Meter / Activity Strip
  useEffect(() => {
    if (!showSignalStrip) return undefined;
    const container = canvasContainerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 560);
    let height = Math.max(1, container.clientHeight || 54);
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

    const BAR_COUNT = 44;
    const bars = new Float32Array(BAR_COUNT);
    for (let i = 0; i < BAR_COUNT; i++) {
      bars[i] = 0.14 + 0.1 * Math.abs(Math.sin(i * 0.6));
    }

    let rafId = 0;
    let lastTime = performance.now();
    let phase = 0;

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const render = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(render);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      if (!reducedMotion) {
        phase += dt * (isStreamingRef.current ? 4.8 : 1.1);
        spikeEnergyRef.current *= Math.exp(-3.2 * dt);
      }

      const activeEnergy = interruptedRef.current
        ? 0.08
        : isStreamingRef.current
          ? Math.max(0.24, spikeEnergyRef.current)
          : 0.12;

      for (let i = 0; i < BAR_COUNT; i++) {
        const wave =
          0.5 +
          0.5 * Math.sin(i * 0.48 - phase * 1.4) * Math.cos(i * 0.21 + phase * 0.7);
        const targetH = Math.min(1, 0.1 + activeEnergy * (0.35 + wave * 0.75));
        const blend = reducedMotion ? 1 : 1 - Math.exp(-9 * dt);
        bars[i] += (targetH - bars[i]) * blend;
      }

      // Opaque Canvas background
      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);

      // Subtle baseline grid
      ctx.strokeStyle = 'rgba(30, 34, 48, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.5);
      ctx.lineTo(width, height * 0.5);
      ctx.stroke();

      const { r, g, b } = accentRgbRef.current;
      const gap = 3;
      const barW = Math.max(2, (width - 24 - (BAR_COUNT - 1) * gap) / BAR_COUNT);
      const startX = 12;

      for (let i = 0; i < BAR_COUNT; i++) {
        const norm = Number.isFinite(bars[i]) ? bars[i] : 0.15;
        const h = Math.max(3, norm * (height - 14));
        const x = startX + i * (barW + gap);
        const y = height - 6 - h;

        const isAlert = interruptedRef.current || (spikeEnergyRef.current > 0.85 && i % 3 === 0);
        if (isAlert && interruptedRef.current) {
          ctx.fillStyle = 'rgba(245, 158, 11, 0.55)';
        } else if (isAlert) {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.75)';
        } else {
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.28 + norm * 0.58})`;
        }

        ctx.fillRect(x, y, barW, h);
      }

      // Crisp waveform envelope overlay
      ctx.beginPath();
      for (let i = 0; i < BAR_COUNT; i++) {
        const norm = Number.isFinite(bars[i]) ? bars[i] : 0.15;
        const x = startX + i * (barW + gap) + barW * 0.5;
        const y = height - 6 - norm * (height - 14);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = interruptedRef.current
        ? 'rgba(245, 158, 11, 0.85)'
        : `rgba(${r}, ${g}, ${b}, 0.85)`;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [showSignalStrip, reducedMotion]);

  const handleInterrupt = () => {
    if (!isStreaming) return;
    setIsStreaming(false);
    setInterrupted(true);
    interruptedRef.current = true;
  };

  const handleRerun = () => {
    resetStream(true);
  };

  const visibleLines = useMemo(() => {
    const sliced = STREAM_LINES.slice(0, visibleCount);
    if (!stderrOnly) return sliced;
    return sliced.filter((l) => l.kind === 'stderr' || l.kind === 'cmd');
  }, [visibleCount, stderrOnly]);

  const step1Done = visibleCount >= 6;
  const step2Done = visibleCount >= STREAM_LINES.length;
  const totalLatencyMs = useMemo(() => {
    let sum = 0;
    if (step1Done) sum += COMMAND_STEPS[0].latencyMs;
    if (step2Done) sum += COMMAND_STEPS[1].latencyMs;
    return sum;
  }, [step1Done, step2Done]);

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Terminal className="h-3.5 w-3.5" strokeWidth={1.6} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Autonomous Agent Terminal
              </span>
              {step1Done && (
                <span className="rounded border border-[#EF4444]/40 bg-[#EF4444]/14 px-1.5 py-[1px] font-mono text-[9.5px] font-semibold text-[#FCA5A5]">
                  EXIT 1
                </span>
              )}
              {step2Done && !interrupted && (
                <span className="rounded border border-[#22C55E]/40 bg-[#22C55E]/14 px-1.5 py-[1px] font-mono text-[9.5px] font-semibold text-[#4ADE80]">
                  EXIT 0
                </span>
              )}
              {interrupted && (
                <span className="rounded border border-[#F59E0B]/40 bg-[#F59E0B]/14 px-1.5 py-[1px] font-mono text-[9.5px] font-semibold text-[#FBBF24]">
                  SIGINT · 130
                </span>
              )}
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Self-healing CLI runner · Auto-detects stderr and retries verification
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStderrOnly((v) => !v)}
            className={`flex h-7 items-center gap-1 rounded-md border px-2 font-mono text-[10.5px] transition-colors cursor-pointer ${
              stderrOnly
                ? 'border-[#EF4444]/50 bg-[#EF4444]/14 text-[#FCA5A5]'
                : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
            }`}
          >
            <Filter className="h-3 w-3" strokeWidth={1.5} />
            <span>Errors</span>
          </button>

          <button
            type="button"
            onClick={handleInterrupt}
            disabled={!isStreaming}
            className="flex h-7 items-center gap-1 rounded-md border border-[#EF4444]/40 bg-[#EF4444]/12 px-2.5 font-mono text-[10.5px] text-[#FCA5A5] transition-colors hover:bg-[#EF4444]/22 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <OctagonX className="h-3 w-3 text-[#EF4444]" strokeWidth={1.6} />
            <span>Interrupt</span>
          </button>

          <button
            type="button"
            onClick={handleRerun}
            className="flex h-7 items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.6} />
            <span>Re-run</span>
          </button>
        </div>
      </div>

      {/* Canvas 2D Signal Meter / Activity Strip */}
      {showSignalStrip && (
        <div className="relative border-b border-[#1E2230] bg-[#0A0B0E]">
          <div ref={canvasContainerRef} className="h-[54px] w-full">
            <canvas ref={canvasRef} className="block h-full w-full" />
          </div>
          <div className="pointer-events-none absolute top-1.5 right-3 left-3 flex items-center justify-between font-mono text-[9.5px] text-[#9499A6]">
            <span className="flex items-center gap-1.5">
              <Activity className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.6} />
              <span>PROCESS I/O SIGNAL</span>
            </span>
            <span className="tabular-nums text-[#ECEEF2]">
              {isStreaming ? 'STREAMING' : interrupted ? 'HALTED' : 'IDLE'}
            </span>
          </div>
        </div>
      )}

      {/* Monospace Output Stream */}
      <div className="max-h-64 overflow-y-auto bg-[#0A0B0E] px-4 py-3 font-mono text-[11px] leading-5">
        {visibleLines.length === 0 && !interrupted ? (
          <div className="py-6 text-center text-[#636875]">
            Stream paused. Click Re-run to execute agent checks.
          </div>
        ) : (
          <div className="space-y-0.5">
            {visibleLines.map((line) => {
              const colorCls =
                line.kind === 'cmd'
                  ? 'font-semibold text-[#60A5FA]'
                  : line.kind === 'stderr'
                    ? 'bg-[#EF4444]/10 text-[#FCA5A5]'
                    : line.kind === 'meta'
                      ? 'text-[#636875]'
                      : 'text-[#ECEEF2]/90';

              return (
                <div key={line.id} className={`rounded px-1.5 py-[1px] ${colorCls}`}>
                  {line.text}
                </div>
              );
            })}

            {interrupted && (
              <div className="rounded bg-[#F59E0B]/12 px-1.5 py-[1px] text-[#FBBF24]">
                ^C Execution interrupted by operator (SIGINT)
              </div>
            )}

            {isStreaming && (
              <div className="flex items-center gap-1.5 px-1.5 pt-1 text-[#636875]">
                <span
                  className="inline-block h-3 w-1.5 animate-pulse rounded-xs"
                  style={{ backgroundColor: accentColor }}
                />
                <span className="text-[10px]">awaiting stdout...</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Step Latency Telemetry Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2 font-mono text-[10px] text-[#9499A6] tabular-nums">
        <div className="flex flex-wrap items-center gap-3">
          <span>Step 1: {step1Done ? `${COMMAND_STEPS[0].latencyMs}ms (EXIT 1)` : 'pending'}</span>
          <span>Step 2: {step2Done ? `${COMMAND_STEPS[1].latencyMs}ms (EXIT 0)` : 'pending'}</span>
        </div>
        <span className="flex items-center gap-1 text-[#ECEEF2]">
          <Clock className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
          Total {totalLatencyMs}ms
        </span>
      </div>
    </div>
  );
};
