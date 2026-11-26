import React, { useEffect, useMemo, useRef, useState } from 'react';

export interface SignalTypeProps {
  /** Array of telemetry headlines cycled with type, pause, and delete cadence */
  phrases?: string[];
  /** Nominal character typing interval in milliseconds */
  typeSpeedMs?: number;
  /** Nominal character deletion interval in milliseconds */
  deleteSpeedMs?: number;
  /** Dwell time in milliseconds after a headline completes typing */
  pauseMs?: number;
  /** Color of the blinking block caret and subtle glow */
  accentColor?: string;
  /** Incrementing key to restart the typewriter sequence from the first phrase */
  replayKey?: number;
  /** Optional typography and layout utility classes */
  className?: string;
}

type TypePhase = 'typing' | 'pausing' | 'deleting' | 'gap';

const DEFAULT_PHRASES = [
  'TELEMETRY LINK ESTABLISHED',
  'CALIBRATING SPRING DAMPING',
  'LATENCY 0.42 MS // LOCKED',
  'READY FOR DEPLOYMENT',
];

function normalizePhrases(phrases?: string[]): string[] {
  if (!phrases || phrases.length === 0) return DEFAULT_PHRASES;
  const cleaned = phrases.map((p) => p.trim()).filter((p) => p.length > 0);
  return cleaned.length > 0 ? cleaned : DEFAULT_PHRASES;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function charCadenceFactor(char: string, index: number): number {
  if (char === ' ' || char === '/' || char === '.') return 1.25;
  const hash = ((index * 17 + char.charCodeAt(0) * 13) % 7) - 3; // -3..3
  return 1 + hash * 0.045;
}

export const SignalType: React.FC<SignalTypeProps> = ({
  phrases = DEFAULT_PHRASES,
  typeSpeedMs = 50,
  deleteSpeedMs = 25,
  pauseMs = 1600,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safePhrases = useMemo(() => normalizePhrases(phrases), [phrases]);

  const [phraseIdx, setPhraseIdx] = useState<number>(0);
  const [charCount, setCharCount] = useState<number>(0);
  const [phase, setPhase] = useState<TypePhase>('typing');
  const [caretVisible, setCaretVisible] = useState<boolean>(true);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => prefersReducedMotion());

  const skipTriggerRef = useRef<(() => void) | null>(null);
  const restartTriggerRef = useRef<(() => void) | null>(null);

  const propsRef = useRef({
    typeSpeedMs,
    deleteSpeedMs,
    pauseMs,
  });
  propsRef.current = { typeSpeedMs, deleteSpeedMs, pauseMs };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      let curReducedIdx = 0;
      const firstLen = safePhrases[0]?.length ?? 0;
      setPhraseIdx(0);
      setCharCount(firstLen);
      setPhase('pausing');
      setCaretVisible(true);

      skipTriggerRef.current = () => {
        curReducedIdx = (curReducedIdx + 1) % safePhrases.length;
        setPhraseIdx(curReducedIdx);
        setCharCount(safePhrases[curReducedIdx]?.length ?? 0);
      };
      restartTriggerRef.current = () => {
        curReducedIdx = 0;
        setPhraseIdx(0);
        setCharCount(safePhrases[0]?.length ?? 0);
      };

      return () => {
        skipTriggerRef.current = null;
        restartTriggerRef.current = null;
      };
    }

    let curPhraseIdx = 0;
    let curCharCount = 0;
    let curPhase: TypePhase = 'typing';
    let stepAccumMs = 0;
    let blinkAccumMs = 0;
    let curCaretOn = true;

    setPhraseIdx(0);
    setCharCount(0);
    setPhase('typing');
    setCaretVisible(true);

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const stepLoop = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden) return;

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));
      const dtMs = dt * 1000;

      const safeTypeMs = Number.isFinite(propsRef.current.typeSpeedMs)
        ? Math.max(12, Math.min(300, propsRef.current.typeSpeedMs))
        : 50;
      const safeDeleteMs = Number.isFinite(propsRef.current.deleteSpeedMs)
        ? Math.max(8, Math.min(200, propsRef.current.deleteSpeedMs))
        : 25;
      const safePauseMs = Number.isFinite(propsRef.current.pauseMs)
        ? Math.max(200, Math.min(6000, propsRef.current.pauseMs))
        : 1600;

      const currentText = safePhrases[curPhraseIdx] ?? '';
      stepAccumMs += dtMs;

      if (curPhase === 'typing') {
        const nextChar = currentText[curCharCount] ?? ' ';
        const threshold = safeTypeMs * charCadenceFactor(nextChar, curCharCount);
        if (stepAccumMs >= threshold) {
          stepAccumMs -= threshold;
          if (curCharCount < currentText.length) {
            curCharCount += 1;
            setCharCount(curCharCount);
          }
          if (curCharCount >= currentText.length) {
            curPhase = 'pausing';
            stepAccumMs = 0;
            blinkAccumMs = 0;
            curCaretOn = true;
            setPhase('pausing');
            setCaretVisible(true);
          }
        }
        if (!curCaretOn) {
          curCaretOn = true;
          setCaretVisible(true);
        }
      } else if (curPhase === 'pausing') {
        blinkAccumMs += dtMs;
        if (blinkAccumMs >= 520) {
          blinkAccumMs -= 520;
          curCaretOn = !curCaretOn;
          setCaretVisible(curCaretOn);
        }
        if (stepAccumMs >= safePauseMs) {
          curPhase = 'deleting';
          stepAccumMs = 0;
          curCaretOn = true;
          setPhase('deleting');
          setCaretVisible(true);
        }
      } else if (curPhase === 'deleting') {
        if (stepAccumMs >= safeDeleteMs) {
          stepAccumMs -= safeDeleteMs;
          if (curCharCount > 0) {
            curCharCount -= 1;
            setCharCount(curCharCount);
          }
          if (curCharCount <= 0) {
            curPhase = 'gap';
            stepAccumMs = 0;
            blinkAccumMs = 0;
            setPhase('gap');
          }
        }
        if (!curCaretOn) {
          curCaretOn = true;
          setCaretVisible(true);
        }
      } else if (curPhase === 'gap') {
        blinkAccumMs += dtMs;
        if (blinkAccumMs >= 420) {
          blinkAccumMs -= 420;
          curCaretOn = !curCaretOn;
          setCaretVisible(curCaretOn);
        }
        if (stepAccumMs >= 260) {
          curPhraseIdx = (curPhraseIdx + 1) % safePhrases.length;
          curCharCount = 0;
          curPhase = 'typing';
          stepAccumMs = 0;
          curCaretOn = true;
          setPhraseIdx(curPhraseIdx);
          setCharCount(0);
          setPhase('typing');
          setCaretVisible(true);
        }
      }

      if (!disposed && !document.hidden) {
        rafId = requestAnimationFrame(stepLoop);
      }
    };

    const startLoop = () => {
      if (disposed || document.hidden || rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(stepLoop);
    };

    skipTriggerRef.current = () => {
      curPhraseIdx = (curPhraseIdx + 1) % safePhrases.length;
      curCharCount = 0;
      curPhase = 'typing';
      stepAccumMs = 0;
      curCaretOn = true;
      setPhraseIdx(curPhraseIdx);
      setCharCount(0);
      setPhase('typing');
      setCaretVisible(true);
      startLoop();
    };

    restartTriggerRef.current = () => {
      curPhraseIdx = 0;
      curCharCount = 0;
      curPhase = 'typing';
      stepAccumMs = 0;
      curCaretOn = true;
      setPhraseIdx(0);
      setCharCount(0);
      setPhase('typing');
      setCaretVisible(true);
      startLoop();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startLoop();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    if (!document.hidden) {
      startLoop();
    }

    return () => {
      disposed = true;
      skipTriggerRef.current = null;
      restartTriggerRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [safePhrases, reducedMotion]);

  useEffect(() => {
    if (replayKey > 0) {
      restartTriggerRef.current?.();
    }
  }, [replayKey]);

  const activePhrase = safePhrases[phraseIdx] ?? safePhrases[0] ?? '';
  const visibleSlice = activePhrase.slice(0, Math.min(charCount, activePhrase.length));
  const isActivelyMoving = phase === 'typing' || phase === 'deleting';

  return (
    <span
      role="button"
      tabIndex={0}
      aria-label={`${activePhrase}. Click to advance to next telemetry phrase.`}
      onClick={() => skipTriggerRef.current?.()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          skipTriggerRef.current?.();
        }
      }}
      className={`inline-flex min-h-[1.25em] cursor-pointer items-center justify-center outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${className}`}
    >
      <span className="whitespace-pre-wrap">
        {visibleSlice.length > 0 ? visibleSlice : '\u200B'}
        <span
          aria-hidden="true"
          className="ml-[0.14em] inline-block h-[1.02em] w-[0.54em] align-[-0.12em]"
          style={{
            backgroundColor: accentColor,
            opacity: isActivelyMoving || caretVisible ? 1 : 0.08,
            boxShadow: isActivelyMoving || caretVisible ? `0 0 12px ${accentColor}77` : 'none',
            transition: 'opacity 90ms linear',
          }}
        />
      </span>
    </span>
  );
};
