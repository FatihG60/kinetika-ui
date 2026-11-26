import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Pause, Play, RotateCcw, Terminal } from 'lucide-react';

export interface TerminalStep {
  /** Shell command text typed character-by-character */
  command: string;
  /** Output lines streamed after command execution */
  output: string[];
  /** Optional simulated build/progress bar phase after command output */
  progressLabel?: string;
  /** Pause before advancing to the next step (ms) */
  pauseMs?: number;
}

export interface TerminalReplayProps {
  /** Window header title */
  title?: string;
  /** Prompt prefix rendered before each command */
  prompt?: string;
  /** Ordered sequence of commands and streamed stdout */
  steps?: TerminalStep[];
  /** Characters per second for command typing */
  typingSpeed?: number;
  /** Automatically begin playback on mount or replay */
  autoPlay?: boolean;
  /** Loop back to step 0 after completion */
  loop?: boolean;
  /** Render interactive Play/Pause, Restart, and Copy toolbar buttons */
  showControls?: boolean;
  /** Accent color for active cursor, progress fill, and active badges */
  accentColor?: string;
  /** Incrementing key to reset and restart playback */
  replayKey?: number;
  /** Optional outer className */
  className?: string;
}

export const DEFAULT_TERMINAL_STEPS: TerminalStep[] = [
  {
    command: 'npx kinetika init --ts --tailwind',
    output: [
      'Detected React 19.0 + Vite 6.2 (TypeScript)',
      'Writing design tokens -> src/index.css',
      'Configured path aliases in tsconfig.json',
    ],
    pauseMs: 550,
  },
  {
    command: 'npx kinetika add dotted-wave-field terminal-replay',
    output: [
      'Resolving modules (2 components, 0 external runtime deps)',
      'Verified type safety: strict mode clean',
    ],
    progressLabel: 'Bundling local registry primitives',
    pauseMs: 650,
  },
  {
    command: 'npm run build',
    output: [
      'vite v6.2.0 building for production...',
      'dist/assets/index.js    48.20 kB | gzip: 15.14 kB',
      'Build finished cleanly in 412 ms',
    ],
    pauseMs: 1400,
  },
];

interface RenderedHistoryStep {
  command: string;
  lines: string[];
  progress?: number;
  progressLabel?: string;
}

export const TerminalReplay: React.FC<TerminalReplayProps> = ({
  title = 'kinetika-cli — zsh',
  prompt = '~/workspace $',
  steps = DEFAULT_TERMINAL_STEPS,
  typingSpeed = 38,
  autoPlay = true,
  loop = false,
  showControls = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeSteps = useMemo(
    () => (steps.length > 0 ? steps : DEFAULT_TERMINAL_STEPS),
    [steps],
  );

  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [phase, setPhase] = useState<'typing' | 'output' | 'progress' | 'pause' | 'done'>('typing');
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [typedLen, setTypedLen] = useState<number>(0);
  const [visibleLines, setVisibleLines] = useState<number>(0);
  const [progress, setProgress] = useState<number>(0);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [finished, setFinished] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const bodyRef = useRef<HTMLDivElement | null>(null);

  const resetPlayback = useCallback(
    (startPlaying: boolean) => {
      setPhase('typing');
      setStepIdx(0);
      setTypedLen(0);
      setVisibleLines(0);
      setProgress(0);
      setElapsedMs(0);
      setFinished(false);
      setIsPlaying(startPlaying);
    },
    [],
  );

  // Sync external replayKey or autoPlay changes
  useEffect(() => {
    resetPlayback(autoPlay);
  }, [replayKey, autoPlay, safeSteps, resetPlayback]);

  // Playback state machine timer
  useEffect(() => {
    if (!isPlaying || finished || phase === 'done') return undefined;

    const currentStep = safeSteps[stepIdx];
    if (!currentStep) {
      setPhase('done');
      setFinished(true);
      setIsPlaying(false);
      return undefined;
    }

    let timerId: number | undefined;
    const charDelay = Math.max(12, Math.round(1000 / Math.max(typingSpeed, 8)));

    if (phase === 'typing') {
      if (typedLen < currentStep.command.length) {
        timerId = window.setTimeout(() => {
          setTypedLen((prev) => prev + 1);
          setElapsedMs((e) => e + charDelay);
        }, charDelay);
      } else {
        const nextPhase =
          currentStep.output.length > 0
            ? 'output'
            : currentStep.progressLabel
              ? 'progress'
              : 'pause';
        timerId = window.setTimeout(() => {
          setPhase(nextPhase);
          setElapsedMs((e) => e + 120);
        }, 120);
      }
    } else if (phase === 'output') {
      if (visibleLines < currentStep.output.length) {
        timerId = window.setTimeout(() => {
          setVisibleLines((prev) => prev + 1);
          setElapsedMs((e) => e + 150);
        }, 150);
      } else {
        const nextPhase = currentStep.progressLabel ? 'progress' : 'pause';
        timerId = window.setTimeout(() => {
          setPhase(nextPhase);
          setElapsedMs((e) => e + 90);
        }, 90);
      }
    } else if (phase === 'progress') {
      if (progress < 100) {
        timerId = window.setTimeout(() => {
          setProgress((prev) => Math.min(100, prev + 8));
          setElapsedMs((e) => e + 55);
        }, 55);
      } else {
        timerId = window.setTimeout(() => {
          setPhase('pause');
          setElapsedMs((e) => e + 140);
        }, 140);
      }
    } else if (phase === 'pause') {
      const wait = currentStep.pauseMs ?? 550;
      timerId = window.setTimeout(() => {
        if (stepIdx + 1 < safeSteps.length) {
          setPhase('typing');
          setStepIdx((prev) => prev + 1);
          setTypedLen(0);
          setVisibleLines(0);
          setProgress(0);
          setElapsedMs((e) => e + wait);
        } else if (loop) {
          resetPlayback(true);
        } else {
          setPhase('done');
          setFinished(true);
          setIsPlaying(false);
        }
      }, wait);
    }

    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [isPlaying, finished, phase, stepIdx, typedLen, visibleLines, progress, safeSteps, typingSpeed, loop, resetPlayback]);

  // Keep output scrolled into view cleanly
  useEffect(() => {
    const el = bodyRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [stepIdx, typedLen, visibleLines, progress]);

  const handleCopyCommands = async () => {
    const text = safeSteps.map((s) => s.command).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  const renderedSteps: RenderedHistoryStep[] = useMemo(() => {
    return safeSteps.slice(0, stepIdx + 1).map((step, idx) => {
      if (idx < stepIdx) {
        return {
          command: step.command,
          lines: step.output,
          progress: step.progressLabel ? 100 : undefined,
          progressLabel: step.progressLabel,
        };
      }
      return {
        command: step.command.slice(0, typedLen),
        lines: step.output.slice(0, visibleLines),
        progress:
          step.progressLabel && visibleLines >= step.output.length && typedLen >= step.command.length
            ? progress
            : undefined,
        progressLabel: step.progressLabel,
      };
    });
  }, [safeSteps, stepIdx, typedLen, visibleLines, progress]);

  return (
    <div
      className={`flex w-full flex-col overflow-hidden rounded-lg border border-[#1E2230] bg-[#0B0D13] font-mono text-[12px] shadow-xl ${className}`}
    >
      {/* Window Header */}
      <div className="flex h-9 items-center justify-between border-b border-[#1E2230] bg-[#0F1117] px-3">
        <div className="flex items-center gap-2 text-[#9499A6]">
          <Terminal className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.75} />
          <span className="text-[11px] font-medium tracking-tight text-[#ECEEF2]">{title}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="tabular-nums text-[11px] text-[#636875]">
            {(elapsedMs / 1000).toFixed(1)}s
          </span>

          {showControls && (
            <div className="flex items-center gap-1 border-l border-[#1E2230] pl-2">
              <button
                type="button"
                onClick={() => {
                  if (finished) {
                    resetPlayback(true);
                  } else {
                    setIsPlaying((p) => !p);
                  }
                }}
                aria-label={isPlaying ? 'Pause terminal replay' : 'Play terminal replay'}
                className="flex h-6 w-6 items-center justify-center rounded border border-transparent text-[#9499A6] transition-colors hover:border-[#2A2F40] hover:bg-[#161922] hover:text-[#ECEEF2]"
              >
                {isPlaying ? (
                  <Pause className="h-3 w-3" strokeWidth={1.75} />
                ) : (
                  <Play className="h-3 w-3" strokeWidth={1.75} />
                )}
              </button>
              <button
                type="button"
                onClick={() => resetPlayback(true)}
                aria-label="Restart terminal replay"
                className="flex h-6 w-6 items-center justify-center rounded border border-transparent text-[#9499A6] transition-colors hover:border-[#2A2F40] hover:bg-[#161922] hover:text-[#ECEEF2]"
              >
                <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={handleCopyCommands}
                aria-label="Copy terminal commands"
                className="flex h-6 items-center gap-1 rounded border border-transparent px-1.5 text-[11px] text-[#9499A6] transition-colors hover:border-[#2A2F40] hover:bg-[#161922] hover:text-[#ECEEF2]"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.75} />
                    <span className="text-[#ECEEF2]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" strokeWidth={1.75} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Output Body */}
      <div
        ref={bodyRef}
        className="h-[290px] space-y-3 overflow-y-auto px-4 py-3.5 leading-relaxed text-[#D4D8E3]"
      >
        {renderedSteps.map((entry, idx) => {
          const isCurrent = idx === stepIdx && !finished;
          const stepSource = safeSteps[idx];
          const isTypingCommand = isCurrent && typedLen < (stepSource?.command.length ?? 0);

          return (
            <div key={`term-step-${idx}`} className="space-y-1.5">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="select-none text-[#636875]" style={{ color: accentColor }}>
                  {prompt}
                </span>
                <span className="text-[#ECEEF2]">
                  {entry.command}
                  {isTypingCommand && (
                    <span
                      aria-hidden="true"
                      className="ml-0.5 inline-block h-[13px] w-[7px] translate-y-[2px] animate-pulse"
                      style={{ backgroundColor: accentColor }}
                    />
                  )}
                </span>
              </div>

              {entry.lines.length > 0 && (
                <div className="space-y-0.5 pl-3 text-[#9499A6]">
                  {entry.lines.map((line, lineIdx) => (
                    <div key={`line-${idx}-${lineIdx}`} className="flex items-start gap-2">
                      <span className="select-none text-[#474D5C]">|</span>
                      <span>{line}</span>
                    </div>
                  ))}
                </div>
              )}

              {entry.progress !== undefined && entry.progressLabel && (
                <div className="mt-1.5 space-y-1 pl-3">
                  <div className="flex items-center justify-between text-[11px] text-[#9499A6]">
                    <span>{entry.progressLabel}</span>
                    <span className="tabular-nums text-[#ECEEF2]">{entry.progress}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#181B24]">
                    <div
                      className="h-full rounded-full transition-[width] duration-75"
                      style={{
                        width: `${entry.progress}%`,
                        backgroundColor: accentColor,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {finished && (
          <div className="flex items-center gap-2 pt-1">
            <span style={{ color: accentColor }}>{prompt}</span>
            <span
              aria-hidden="true"
              className="inline-block h-[13px] w-[7px] animate-pulse"
              style={{ backgroundColor: accentColor }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
