import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Plane, Radio, RotateCcw, Sliders } from 'lucide-react';

export type SplitFlapPresetId = 'departure' | 'telemetry' | 'studio';

export interface SplitFlapBoardProps {
  /** Text shown across the 2x12 split-flap cell matrix (use '|' to split rows) */
  text?: string;
  /** Quick preset mode selecting initial Solari board message */
  preset?: SplitFlapPresetId;
  /** Duration of a single flap transition in milliseconds */
  flipSpeedMs?: number;
  /** Column-to-column cascade delay in milliseconds */
  staggerMs?: number;
  /** Primary highlight color for active board indicator and triggers */
  accentColor?: string;
  /** Incrementing key that triggers a full mechanical cascade flip */
  replayKey?: number;
  /** Optional utility classes applied to the outer chassis container */
  className?: string;
}

const ROWS = 2;
const COLS = 12;
const TOTAL_CELLS = ROWS * COLS;
const FLAP_DRUM = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.:-/+*';

const PRESET_MESSAGES: Record<SplitFlapPresetId, { label: string; text: string; tag: string }> = {
  departure: {
    label: 'Flight Board',
    text: 'ZRH 14:35 A4|ON TIME  EXP',
    tag: 'GATE 04',
  },
  telemetry: {
    label: 'Orbital Telemetry',
    text: 'ORBIT 412 KM|VEL 7.66 KM/S',
    tag: 'LEO SYNC',
  },
  studio: {
    label: 'Tape Transport',
    text: 'REEL 02 15IP|SYNC +0.02 DB',
    tag: 'MASTER',
  },
};

interface CellState {
  current: string;
  next: string;
  target: string;
  flipping: boolean;
  flipId: number;
}

function normalizeChar(ch: string): string {
  const upper = ch.toUpperCase();
  return FLAP_DRUM.includes(upper) ? upper : ' ';
}

function formatBoardString(raw: string): string[] {
  const parts = raw.split('|');
  const row0 = (parts[0] ?? '').slice(0, COLS).padEnd(COLS, ' ');
  const row1Raw =
    parts.length > 1 ? parts.slice(1).join(' ') : raw.length > COLS ? raw.slice(COLS) : '';
  const row1 = row1Raw.slice(0, COLS).padEnd(COLS, ' ');
  const combined = `${row0}${row1}`;
  return Array.from({ length: TOTAL_CELLS }, (_, idx) => normalizeChar(combined[idx] ?? ' '));
}

function nextDrumChar(current: string): string {
  const idx = FLAP_DRUM.indexOf(current);
  if (idx < 0) return FLAP_DRUM[0];
  return FLAP_DRUM[(idx + 1) % FLAP_DRUM.length];
}

function stepDistance(from: string, to: string): number {
  const a = Math.max(0, FLAP_DRUM.indexOf(from));
  const b = Math.max(0, FLAP_DRUM.indexOf(to));
  return (b - a + FLAP_DRUM.length) % FLAP_DRUM.length;
}

const KEYFRAMES_CSS = `
@keyframes kinetikaSplitFlapTop {
  0% {
    transform: rotateX(0deg);
    filter: brightness(1);
  }
  100% {
    transform: rotateX(-90deg);
    filter: brightness(0.45);
  }
}
@keyframes kinetikaSplitFlapBottom {
  0% {
    transform: rotateX(90deg);
    filter: brightness(0.45);
  }
  100% {
    transform: rotateX(0deg);
    filter: brightness(1);
  }
}
`;

export const SplitFlapBoard: React.FC<SplitFlapBoardProps> = ({
  text,
  preset = 'departure',
  flipSpeedMs = 70,
  staggerMs = 45,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeFlipMs = Number.isFinite(flipSpeedMs) ? Math.max(40, Math.min(180, flipSpeedMs)) : 70;
  const safeStaggerMs = Number.isFinite(staggerMs) ? Math.max(10, Math.min(120, staggerMs)) : 45;

  const initialMessage = text !== undefined ? text : PRESET_MESSAGES[preset].text;

  const [activePreset, setActivePreset] = useState<SplitFlapPresetId>(preset);
  const [boardTargetText, setBoardTargetText] = useState<string>(initialMessage);
  const [draftInput, setDraftInput] = useState<string>(initialMessage);
  const [activeFlips, setActiveFlips] = useState<number>(0);

  const [cells, setCells] = useState<CellState[]>(() =>
    formatBoardString(initialMessage).map((ch) => ({
      current: ch,
      next: ch,
      target: ch,
      flipping: false,
      flipId: 0,
    }))
  );

  const timersRef = useRef<number[]>([]);
  const mountedRef = useRef<boolean>(true);
  const cellsRef = useRef<CellState[]>(cells);

  useEffect(() => {
    cellsRef.current = cells;
  }, [cells]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
      timersRef.current = [];
    };
  }, []);

  const clearScheduledTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const triggerFlipSequence = useCallback(
    (nextRaw: string, forceFullSpin: boolean) => {
      clearScheduledTimers();
      const targetChars = formatBoardString(nextRaw);

      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reduced) {
        setCells((prev) =>
          prev.map((cell, i) => ({
            current: targetChars[i],
            next: targetChars[i],
            target: targetChars[i],
            flipping: false,
            flipId: cell.flipId + 1,
          }))
        );
        setActiveFlips(0);
        return;
      }

      const working: CellState[] = cellsRef.current.map((cell, i) => {
        const target = targetChars[i];
        let current = forceFullSpin ? nextDrumChar(target) : cell.current;
        if (!forceFullSpin && stepDistance(current, target) > 16) {
          const skipIdx =
            (FLAP_DRUM.indexOf(target) - 16 + FLAP_DRUM.length) % FLAP_DRUM.length;
          current = FLAP_DRUM[skipIdx];
        }
        return {
          current,
          next: current,
          target,
          flipping: false,
          flipId: cell.flipId,
        };
      });

      cellsRef.current = working;
      setCells(working);

      let pendingCount = 0;
      const cellSteps: number[] = working.map((cell) => {
        const dist = stepDistance(cell.current, cell.target);
        const steps = forceFullSpin && dist === 0 ? FLAP_DRUM.length : Math.min(dist, 16);
        if (steps > 0) pendingCount += 1;
        return steps;
      });
      setActiveFlips(pendingCount);

      const scheduleStep = (cellIndex: number, remainingSteps: number, delayMs: number) => {
        if (remainingSteps <= 0) return;
        const t1 = window.setTimeout(() => {
          if (!mountedRef.current || document.hidden) {
            // Snap cleanly if tab became hidden mid-cascade
            if (mountedRef.current && document.hidden) {
              setCells((prev) =>
                prev.map((c, idx) =>
                  idx === cellIndex
                    ? { ...c, current: c.target, next: c.target, flipping: false }
                    : c
                )
              );
            }
            return;
          }

          const snapTarget = remainingSteps === 1;
          setCells((prev) =>
            prev.map((cell, idx) => {
              if (idx !== cellIndex) return cell;
              const nextChar = snapTarget ? cell.target : nextDrumChar(cell.current);
              return {
                ...cell,
                next: nextChar,
                flipping: true,
                flipId: cell.flipId + 1,
              };
            })
          );

          const t2 = window.setTimeout(() => {
            if (!mountedRef.current) return;
            setCells((prev) =>
              prev.map((cell, idx) => {
                if (idx !== cellIndex) return cell;
                const landed = snapTarget ? cell.target : cell.next;
                return {
                  ...cell,
                  current: landed,
                  flipping: false,
                };
              })
            );

            if (snapTarget) {
              setActiveFlips((count) => Math.max(0, count - 1));
            } else {
              scheduleStep(cellIndex, remainingSteps - 1, 6);
            }
          }, safeFlipMs);

          timersRef.current.push(t2);
        }, delayMs);

        timersRef.current.push(t1);
      };

      working.forEach((_cell, i) => {
        const steps = cellSteps[i];
        if (steps === 0) return;

        const col = i % COLS;
        const row = Math.floor(i / COLS);
        const startDelay = col * safeStaggerMs + row * (safeStaggerMs * 1.4);
        scheduleStep(i, steps, startDelay);
      });
    },
    [clearScheduledTimers, safeFlipMs, safeStaggerMs]
  );

  // Sync external preset prop
  useEffect(() => {
    setActivePreset(preset);
    if (text === undefined) {
      const nextMsg = PRESET_MESSAGES[preset].text;
      setBoardTargetText(nextMsg);
      setDraftInput(nextMsg);
      triggerFlipSequence(nextMsg, false);
    }
  }, [preset, text, triggerFlipSequence]);

  // Sync external text prop when provided
  useEffect(() => {
    if (text !== undefined) {
      setBoardTargetText(text);
      setDraftInput(text);
      triggerFlipSequence(text, false);
    }
  }, [text, triggerFlipSequence]);

  // Replay trigger cascades every cell
  const prevReplayRef = useRef<number>(replayKey);
  useEffect(() => {
    if (replayKey !== prevReplayRef.current) {
      prevReplayRef.current = replayKey;
      triggerFlipSequence(boardTargetText, true);
    }
  }, [replayKey, boardTargetText, triggerFlipSequence]);

  const handleSelectPreset = (id: SplitFlapPresetId) => {
    const nextMsg = PRESET_MESSAGES[id].text;
    setActivePreset(id);
    setBoardTargetText(nextMsg);
    setDraftInput(nextMsg);
    triggerFlipSequence(nextMsg, false);
  };

  const handleCommitDraft = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftInput.trim() ? draftInput : 'SOLARI 00:00|READY';
    setBoardTargetText(cleaned);
    triggerFlipSequence(cleaned, false);
  };

  const rows = useMemo(() => [cells.slice(0, COLS), cells.slice(COLS, TOTAL_CELLS)], [cells]);

  const PresetIcon =
    activePreset === 'departure' ? Plane : activePreset === 'telemetry' ? Radio : Sliders;

  return (
    <div
      className={`w-full max-w-[660px] mx-auto rounded-xl border border-[#2A2F40] bg-[#0F1117] shadow-2xl overflow-hidden select-none ${className}`}
    >
      <style>{KEYFRAMES_CSS}</style>

      {/* Machined Aluminum Top Bezel & Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#131620] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span
            className="inline-block h-2 w-2 rounded-full transition-colors"
            style={{
              backgroundColor: activeFlips > 0 ? accentColor : '#22C55E',
              boxShadow:
                activeFlips > 0
                  ? `0 0 8px ${accentColor}`
                  : '0 0 6px rgba(34, 197, 94, 0.55)',
            }}
          />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[#ECEEF2] uppercase">
            Solari Teleindicator // 2x12
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#0A0B0E] px-1.5 py-0.5 font-mono text-[10px] text-[#9499A6]">
            <PresetIcon className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
            {PRESET_MESSAGES[activePreset].tag}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {(Object.keys(PRESET_MESSAGES) as SplitFlapPresetId[]).map((pid) => {
            const selected = activePreset === pid;
            return (
              <button
                key={pid}
                type="button"
                onClick={() => handleSelectPreset(pid)}
                className={`rounded px-2 py-1 font-mono text-[10px] font-medium transition-colors cursor-pointer ${
                  selected
                    ? 'border border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                    : 'border border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                {PRESET_MESSAGES[pid].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Recessed Split-Flap Cell Bay */}
      <div className="relative bg-[#0A0B0E] px-3 py-5 sm:px-5 sm:py-6">
        {/* Corner Machined Hex Rivets */}
        <span
          aria-hidden="true"
          className="absolute top-2.5 left-2.5 h-2 w-2 rounded-full border border-[#2A2F40] bg-[#161922]"
        />
        <span
          aria-hidden="true"
          className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full border border-[#2A2F40] bg-[#161922]"
        />
        <span
          aria-hidden="true"
          className="absolute bottom-2.5 left-2.5 h-2 w-2 rounded-full border border-[#2A2F40] bg-[#161922]"
        />
        <span
          aria-hidden="true"
          className="absolute bottom-2.5 right-2.5 h-2 w-2 rounded-full border border-[#2A2F40] bg-[#161922]"
        />

        <div className="flex flex-col gap-2.5 sm:gap-3">
          {rows.map((rowCells, rowIdx) => (
            <div
              key={`row-${rowIdx}`}
              className="grid grid-cols-12 gap-1 sm:gap-1.5 rounded-lg border border-[#1E2230] bg-[#07080B] p-1.5 sm:p-2 shadow-inner"
            >
              {rowCells.map((cell, colIdx) => {
                const topStaticChar = cell.flipping ? cell.next : cell.current;
                const bottomStaticChar = cell.current;
                const halfDuration = Math.max(20, Math.round(safeFlipMs * 0.5));

                return (
                  <div
                    key={`cell-${rowIdx}-${colIdx}`}
                    className="relative aspect-[3/4] w-full rounded-[4px] border border-[#262B3B] bg-[#12151E] overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                    style={{ perspective: '260px' }}
                  >
                    {/* Static Upper Half (shows upcoming glyph behind falling flap) */}
                    <div className="absolute inset-x-0 top-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#1E2332] to-[#171B27]">
                      <div className="flex h-[200%] w-full items-center justify-center font-mono text-[clamp(13px,3.2vw,24px)] font-bold leading-none tracking-tight text-[#ECEEF2]">
                        {topStaticChar}
                      </div>
                    </div>

                    {/* Static Lower Half (shows current glyph until bottom flap lands) */}
                    <div className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#121620] to-[#171B26]">
                      <div className="-mt-[100%] flex h-[200%] w-full items-center justify-center font-mono text-[clamp(13px,3.2vw,24px)] font-bold leading-none tracking-tight text-[#D8DCE6]">
                        {bottomStaticChar}
                      </div>
                    </div>

                    {/* Animated Folding Top Flap */}
                    {cell.flipping && (
                      <div
                        key={`top-flap-${cell.flipId}`}
                        className="absolute inset-x-0 top-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#1F2536] to-[#181C29]"
                        style={{
                          transformOrigin: 'bottom center',
                          backfaceVisibility: 'hidden',
                          animation: `kinetikaSplitFlapTop ${halfDuration}ms cubic-bezier(0.55, 0.05, 0.85, 0.5) forwards`,
                        }}
                      >
                        <div className="flex h-[200%] w-full items-center justify-center font-mono text-[clamp(13px,3.2vw,24px)] font-bold leading-none tracking-tight text-[#ECEEF2]">
                          {cell.current}
                        </div>
                      </div>
                    )}

                    {/* Animated Unfolding Bottom Flap */}
                    {cell.flipping && (
                      <div
                        key={`bot-flap-${cell.flipId}`}
                        className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#141824] to-[#191E2C]"
                        style={{
                          transformOrigin: 'top center',
                          backfaceVisibility: 'hidden',
                          transform: 'rotateX(90deg)',
                          animation: `kinetikaSplitFlapBottom ${halfDuration}ms cubic-bezier(0.15, 0.5, 0.45, 0.95) ${halfDuration}ms forwards`,
                        }}
                      >
                        <div className="-mt-[100%] flex h-[200%] w-full items-center justify-center font-mono text-[clamp(13px,3.2vw,24px)] font-bold leading-none tracking-tight text-[#ECEEF2]">
                          {cell.next}
                        </div>
                      </div>
                    )}

                    {/* Horizontal Hinge Seam + Side Pin Notches */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-1/2 z-10 h-[1.5px] -translate-y-1/2 bg-[#06070A] shadow-[0_1px_0_rgba(255,255,255,0.05)]"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-0 z-20 h-1.5 w-[2px] -translate-y-1/2 bg-[#2D3346]"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 right-0 z-20 h-1.5 w-[2px] -translate-y-1/2 bg-[#2D3346]"
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Interactive Text Input & Manual Cascade Trigger */}
      <form
        onSubmit={handleCommitDraft}
        className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0F1117] px-4 py-2.5"
      >
        <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-md border border-[#2A2F40] bg-[#0A0B0E] px-2.5 py-1 focus-within:border-[#3B82F6]">
          <span className="font-mono text-[10px] text-[#636875]">MSG</span>
          <input
            type="text"
            value={draftInput}
            maxLength={25}
            onChange={(e) => setDraftInput(e.target.value)}
            placeholder="ROW1 12CHR|ROW2 12CHR"
            aria-label="Split flap message text"
            className="w-full bg-transparent font-mono text-[11.5px] uppercase tracking-wider text-[#ECEEF2] outline-none placeholder:text-[#636875]"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="submit"
            className="inline-flex h-7 items-center gap-1.5 rounded-md px-3 font-mono text-[11px] font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: accentColor }}
          >
            <CornerDownLeft className="h-3 w-3" strokeWidth={1.75} />
            <span>Flip Text</span>
          </button>

          <button
            type="button"
            onClick={() => triggerFlipSequence(boardTargetText, true)}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[11px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#1E2230] cursor-pointer"
            title="Cascade all drums"
          >
            <RotateCcw className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
            <span>Cascade</span>
          </button>
        </div>
      </form>
    </div>
  );
};
