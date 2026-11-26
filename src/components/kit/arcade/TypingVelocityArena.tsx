import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Keyboard, RotateCcw } from 'lucide-react';

export type TypingSnippetId = 'react' | 'shader' | 'stream';

export interface TypingVelocityArenaProps {
  /** Built-in developer code snippet preset */
  preset?: TypingSnippetId;
  /** Target reference WPM baseline rendered on the velocity sparkline (40 to 140) */
  targetWpm?: number;
  /** Displays the live inline SVG WPM sparkline telemetry chart */
  showSparkline?: boolean;
  /** Blocks advancing past incorrect characters until fixed */
  stopOnError?: boolean;
  /** Primary highlight color for active caret, WPM line, and active preset */
  accentColor?: string;
  /** Incrementing key to reset typing metrics and cursor */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

const SNIPPETS: Record<TypingSnippetId, { label: string; code: string }> = {
  react: {
    label: 'React Spring',
    code: 'const spring = (target: number, vel: number) => (target - pos) * 0.18 + vel * 0.82;',
  },
  shader: {
    label: 'GLSL UV',
    code: 'vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);',
  },
  stream: {
    label: 'Async Pipe',
    code: 'for await (const chunk of stream.pipeThrough(decoder)) emit(chunk.trim());',
  },
};

const PRESET_TABS: ReadonlyArray<{ id: TypingSnippetId; label: string }> = [
  { id: 'react', label: 'React' },
  { id: 'shader', label: 'Shader' },
  { id: 'stream', label: 'Stream' },
];

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export const TypingVelocityArena: React.FC<TypingVelocityArenaProps> = ({
  preset = 'react',
  targetWpm = 80,
  showSparkline = true,
  stopOnError = false,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeTargetWpm = clamp(Math.round(finiteOr(targetWpm, 80)), 40, 140);

  const [activePreset, setActivePreset] = useState<TypingSnippetId>(preset);
  const [typed, setTyped] = useState<string>('');
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);
  const [latencies, setLatencies] = useState<number[]>([]);
  const [wpmHistory, setWpmHistory] = useState<number[]>([]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastKeyTimeRef = useRef<number | null>(null);

  const targetText = SNIPPETS[activePreset].code;
  const isFinished = finishedAt !== null;

  const resetRun = useCallback((nextPreset?: TypingSnippetId) => {
    if (nextPreset) setActivePreset(nextPreset);
    setTyped('');
    setStartedAt(null);
    setFinishedAt(null);
    setNowMs(0);
    setLatencies([]);
    setWpmHistory([]);
    lastKeyTimeRef.current = null;
  }, []);

  useEffect(() => {
    resetRun(preset);
  }, [preset, replayKey, resetRun]);

  // Live clock tick while run is in progress
  useEffect(() => {
    if (startedAt === null || finishedAt !== null) return undefined;
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setNowMs(performance.now());
      }
    }, 180);
    return () => window.clearInterval(id);
  }, [startedAt, finishedAt]);

  const metrics = useMemo(() => {
    let correctChars = 0;
    for (let i = 0; i < typed.length; i += 1) {
      if (typed[i] === targetText[i]) {
        correctChars += 1;
      }
    }
    const accuracy = typed.length > 0 ? Math.round((correctChars / typed.length) * 100) : 100;
    const endTime = finishedAt ?? nowMs;
    const elapsedSec =
      startedAt !== null && endTime > startedAt ? Math.max(0.45, (endTime - startedAt) / 1000) : 0;
    const wpm =
      elapsedSec > 0 ? Math.round(((correctChars / 5) / elapsedSec) * 60) : 0;

    let avgLatency = 0;
    if (latencies.length > 0) {
      let sum = 0;
      for (let i = 0; i < latencies.length; i += 1) {
        sum += latencies[i];
      }
      avgLatency = Math.round(sum / latencies.length);
    }

    let peakWpm = wpm;
    for (let i = 0; i < wpmHistory.length; i += 1) {
      if (wpmHistory[i] > peakWpm) peakWpm = wpmHistory[i];
    }

    return { correctChars, accuracy, elapsedSec, wpm, avgLatency, peakWpm };
  }, [typed, targetText, startedAt, finishedAt, nowMs, latencies, wpmHistory]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isFinished) return;
    const rawNext = e.target.value;
    const nextVal = rawNext.slice(0, targetText.length);

    if (stopOnError && nextVal.length > typed.length) {
      const idx = nextVal.length - 1;
      if (nextVal[idx] !== targetText[idx]) {
        return;
      }
    }

    const now = performance.now();
    const effectiveStart = startedAt ?? now;
    if (startedAt === null && nextVal.length > 0) {
      setStartedAt(now);
    }
    setNowMs(now);

    if (nextVal.length > typed.length && lastKeyTimeRef.current !== null) {
      const delta = Math.round(clamp(now - lastKeyTimeRef.current, 15, 1800));
      setLatencies((prev) => [...prev.slice(-49), delta]);
    }
    lastKeyTimeRef.current = now;

    // Sample instantaneous WPM curve point
    if (nextVal.length > 0) {
      let ok = 0;
      for (let i = 0; i < nextVal.length; i += 1) {
        if (nextVal[i] === targetText[i]) ok += 1;
      }
      const elSec = Math.max(0.55, (now - effectiveStart) / 1000);
      const sampleWpm = clamp(Math.round(((ok / 5) / elSec) * 60), 0, 220);
      setWpmHistory((prev) => {
        if (prev.length === 0 || nextVal.length % 2 === 0 || nextVal.length === targetText.length) {
          return [...prev.slice(-39), sampleWpm];
        }
        return prev;
      });
    }

    setTyped(nextVal);

    if (nextVal.length >= targetText.length) {
      setFinishedAt(now);
    }
  };

  const sparkSvg = useMemo(() => {
    const w = 580;
    const h = 64;
    const padX = 6;
    const padY = 8;
    const points = wpmHistory.length > 0 ? wpmHistory : [0];
    const maxVal = Math.max(safeTargetWpm * 1.25, ...points, 80);

    const coords = points.map((val, idx) => {
      const x =
        points.length <= 1
          ? padX
          : padX + (idx / (points.length - 1)) * (w - padX * 2);
      const y = h - padY - (clamp(val, 0, maxVal) / maxVal) * (h - padY * 2);
      return { x, y };
    });

    const linePath = coords
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const lastPt = coords[coords.length - 1];
    const areaPath =
      coords.length > 1
        ? `${linePath} L ${lastPt.x.toFixed(1)} ${h - padY} L ${coords[0].x.toFixed(1)} ${h - padY} Z`
        : '';
    const targetY =
      h - padY - (clamp(safeTargetWpm, 0, maxVal) / maxVal) * (h - padY * 2);

    return { w, h, linePath, areaPath, lastPt, targetY, hasPoints: wpmHistory.length > 1 };
  }, [wpmHistory, safeTargetWpm]);

  const progressPct = Math.round((typed.length / targetText.length) * 100);

  return (
    <div
      className={`w-full max-w-[660px] rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-2xl overflow-hidden ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#161922]/90 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#0F1117]">
            <Keyboard className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          </span>
          <div>
            <div className="text-[12.5px] font-semibold text-[#ECEEF2]">
              Typing Velocity Arena
            </div>
            <div className="font-mono text-[10px] text-[#636875]">
              {SNIPPETS[activePreset].label.toUpperCase()} · {progressPct}% COMPLETE
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {PRESET_TABS.map((tab) => {
            const active = activePreset === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  resetRun(tab.id);
                  inputRef.current?.focus();
                }}
                className={`h-7 rounded border px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3B82F6]/65 bg-[#192338] text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              resetRun();
              inputRef.current?.focus();
            }}
            aria-label="Reset typing test"
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#2A2F40] bg-[#0F1117] text-[#9499A6] transition-colors hover:border-[#3B82F6]/60 hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {/* Live Metrics Strip */}
      <div className="grid grid-cols-4 divide-x divide-[#1E2230] border-b border-[#1E2230] bg-[#0B0D12] text-center select-none">
        <div className="px-2 py-2.5">
          <div className="font-mono text-[10px] text-[#636875]">LIVE WPM</div>
          <div
            className="mt-0.5 font-mono text-[17px] font-semibold tabular-nums"
            style={{ color: accentColor }}
          >
            {metrics.wpm}
          </div>
        </div>
        <div className="px-2 py-2.5">
          <div className="font-mono text-[10px] text-[#636875]">ACCURACY</div>
          <div className="mt-0.5 font-mono text-[17px] font-semibold tabular-nums text-[#22C55E]">
            {metrics.accuracy}%
          </div>
        </div>
        <div className="px-2 py-2.5">
          <div className="font-mono text-[10px] text-[#636875]">AVG LATENCY</div>
          <div className="mt-0.5 font-mono text-[17px] font-semibold tabular-nums text-[#ECEEF2]">
            {metrics.avgLatency > 0 ? `${metrics.avgLatency}ms` : '--'}
          </div>
        </div>
        <div className="px-2 py-2.5">
          <div className="font-mono text-[10px] text-[#636875]">PEAK WPM</div>
          <div className="mt-0.5 font-mono text-[17px] font-semibold tabular-nums text-[#9499A6]">
            {metrics.peakWpm}
          </div>
        </div>
      </div>

      {/* Interactive Code Typing Surface */}
      <div
        onClick={() => inputRef.current?.focus()}
        className={`relative cursor-text bg-[#0A0B0E] px-5 py-5 transition-colors ${
          isFocused ? 'ring-1 ring-inset ring-[#3B82F6]/40' : ''
        }`}
      >
        <input
          ref={inputRef}
          type="text"
          value={typed}
          onChange={handleInputChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          aria-label="Typing arena code input"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className="sr-only"
        />

        <div className="font-mono text-[15px] leading-relaxed tracking-wide break-words">
          {targetText.split('').map((ch, idx) => {
            const isTyped = idx < typed.length;
            const isCorrect = isTyped && typed[idx] === ch;
            const isWrong = isTyped && typed[idx] !== ch;
            const isCaret = idx === typed.length && !isFinished;

            return (
              <span
                key={idx}
                className={`relative rounded-[2px] ${
                  isCorrect
                    ? 'text-[#ECEEF2]'
                    : isWrong
                      ? 'bg-[#EF4444]/25 text-[#FCA5A5] underline decoration-[#EF4444]'
                      : 'text-[#636875]'
                }`}
              >
                {isCaret && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0.5 bottom-0.5 -left-[1px] w-[2px]"
                    style={{
                      backgroundColor: accentColor,
                      boxShadow: `0 0 8px ${accentColor}`,
                    }}
                  />
                )}
                {ch}
              </span>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] font-mono">
          {isFinished ? (
            <span className="text-[#22C55E]">
              RUN COMPLETE · {metrics.wpm} WPM AT {metrics.accuracy}% ACCURACY
            </span>
          ) : isFocused ? (
            <span className="text-[#60A5FA]">STREAMING KEYSTROKES...</span>
          ) : (
            <span className="text-[#636875]">CLICK CODE SURFACE &amp; TYPE TO MEASURE VELOCITY</span>
          )}

          {isFinished && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                resetRun();
                inputRef.current?.focus();
              }}
              className="rounded border border-[#22C55E]/40 bg-[#22C55E]/15 px-2.5 py-0.5 text-[10.5px] font-medium text-[#ECEEF2] hover:bg-[#22C55E]/25 cursor-pointer"
            >
              Run Again
            </button>
          )}
        </div>
      </div>

      {/* Inline Real-Time WPM SVG Sparkline */}
      {showSparkline && (
        <div className="border-t border-[#1E2230] bg-[#161922]/55 px-4 py-2.5">
          <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-[#636875]">
            <span className="inline-flex items-center gap-1.5">
              <Activity className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.6} />
              <span>WPM VELOCITY TELEMETRY</span>
            </span>
            <span>TARGET {safeTargetWpm} WPM</span>
          </div>

          <svg
            viewBox={`0 0 ${sparkSvg.w} ${sparkSvg.h}`}
            className="h-14 w-full overflow-visible"
            role="img"
            aria-label="Live words per minute sparkline"
          >
            <defs>
              <linearGradient id="typing-spark-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
                <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Target WPM reference line */}
            <line
              x1={6}
              y1={sparkSvg.targetY}
              x2={sparkSvg.w - 6}
              y2={sparkSvg.targetY}
              stroke="#2A2F40"
              strokeWidth={1}
              strokeDasharray="4 4"
            />

            {sparkSvg.hasPoints ? (
              <>
                <path d={sparkSvg.areaPath} fill="url(#typing-spark-fill)" />
                <path
                  d={sparkSvg.linePath}
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle
                  cx={sparkSvg.lastPt.x}
                  cy={sparkSvg.lastPt.y}
                  r={3.5}
                  fill="#ECEEF2"
                  stroke={accentColor}
                  strokeWidth={1.5}
                />
              </>
            ) : (
              <line
                x1={6}
                y1={sparkSvg.h - 10}
                x2={sparkSvg.w - 6}
                y2={sparkSvg.h - 10}
                stroke="#1E2230"
                strokeWidth={1.5}
              />
            )}
          </svg>
        </div>
      )}
    </div>
  );
};
