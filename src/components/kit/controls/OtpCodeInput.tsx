import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, KeyRound, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';

export interface OtpCodeInputProps {
  /** Number of verification character slots (4 to 8) */
  length?: number;
  /** Masks entered characters with centered dots */
  maskInput?: boolean;
  /** Accent highlight color for focus spring ring and action controls */
  accentColor?: string;
  /** Expected verification key used by Demo Fill and validation feedback */
  demoCode?: string;
  /** Optional callback fired when all slots are filled and evaluated */
  onVerify?: (valid: boolean, code: string) => void;
  /** Optional outer container className */
  className?: string;
}

type VerificationStatus = 'idle' | 'verified' | 'invalid';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return `rgba(59, 130, 246, ${alpha})`;
}

function getReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const OtpCodeInput: React.FC<OtpCodeInputProps> = ({
  length = 6,
  maskInput = false,
  accentColor = '#3B82F6',
  demoCode = '48291037',
  onVerify,
  className = '',
}) => {
  const safeLength = Math.max(4, Math.min(8, Math.round(Number.isFinite(length) ? length : 6)));

  const expectedCode = useMemo(() => {
    const normalized = demoCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const padded = (normalized + '48291037').slice(0, safeLength);
    return padded;
  }, [demoCode, safeLength]);

  const [slots, setSlots] = useState<string[]>(() => Array(safeLength).fill(''));
  const [focusedIdx, setFocusedIdx] = useState<number | null>(null);
  const [status, setStatus] = useState<VerificationStatus>('idle');

  const rowRef = useRef<HTMLDivElement | null>(null);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const ringRef = useRef<HTMLDivElement | null>(null);

  const rafIdRef = useRef<number>(0);
  const timersRef = useRef<Set<number>>(new Set());
  const isReducedRef = useRef<boolean>(getReducedMotion());

  const springRef = useRef<{
    x: number;
    vx: number;
    tx: number;
    y: number;
    vy: number;
    ty: number;
    w: number;
    vw: number;
    tw: number;
    h: number;
    vh: number;
    th: number;
    shakeX: number;
    vShake: number;
    visible: boolean;
  }>({
    x: 0,
    vx: 0,
    tx: 0,
    y: 0,
    vy: 0,
    ty: 0,
    w: 44,
    vw: 0,
    tw: 44,
    h: 52,
    vh: 0,
    th: 52,
    shakeX: 0,
    vShake: 0,
    visible: false,
  });

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current.clear();
  }, []);

  useEffect(() => {
    clearScheduledTimers();
    setSlots(Array(safeLength).fill(''));
    setStatus('idle');
    setFocusedIdx((prev) => (prev !== null && prev < safeLength ? prev : null));
  }, [safeLength, clearScheduledTimers]);

  const applyDom = useCallback(() => {
    const s = springRef.current;
    if (ringRef.current) {
      ringRef.current.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0)`;
      ringRef.current.style.width = `${Math.max(0, s.w).toFixed(2)}px`;
      ringRef.current.style.height = `${Math.max(0, s.h).toFixed(2)}px`;
      ringRef.current.style.opacity = s.visible ? '1' : '0';
    }
    if (rowRef.current) {
      rowRef.current.style.transform = `translate3d(${s.shakeX.toFixed(2)}px, 0, 0)`;
    }
  }, []);

  const ensureLoop = useCallback(() => {
    if (rafIdRef.current !== 0) return;
    let lastTime = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = 0;
        rafIdRef.current = window.requestAnimationFrame(tick);
        return;
      }

      if (lastTime === 0) lastTime = now;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const s = springRef.current;
      if (isReducedRef.current) {
        s.x = s.tx;
        s.y = s.ty;
        s.w = s.tw;
        s.h = s.th;
        s.vx = 0;
        s.vy = 0;
        s.vw = 0;
        s.vh = 0;
        s.shakeX = 0;
        s.vShake = 0;
        applyDom();
        rafIdRef.current = 0;
        return;
      }

      if (!Number.isFinite(dt) || dt === 0) {
        rafIdRef.current = window.requestAnimationFrame(tick);
        return;
      }

      const subSteps = 3;
      const h = dt / subSteps;

      for (let i = 0; i < subSteps; i++) {
        s.vx += ((s.tx - s.x) * 360 - s.vx * 30) * h;
        s.x += s.vx * h;

        s.vy += ((s.ty - s.y) * 360 - s.vy * 30) * h;
        s.y += s.vy * h;

        s.vw += ((s.tw - s.w) * 360 - s.vw * 30) * h;
        s.w += s.vw * h;

        s.vh += ((s.th - s.h) * 360 - s.vh * 30) * h;
        s.h += s.vh * h;

        // Crisp underdamped error shake oscillator
        s.vShake += ((0 - s.shakeX) * 760 - s.vShake * 16) * h;
        s.shakeX += s.vShake * h;
      }

      applyDom();

      const settled =
        Math.abs(s.tx - s.x) < 0.08 &&
        Math.abs(s.ty - s.y) < 0.08 &&
        Math.abs(s.tw - s.w) < 0.08 &&
        Math.abs(s.th - s.h) < 0.08 &&
        Math.abs(s.vx) < 0.25 &&
        Math.abs(s.shakeX) < 0.08 &&
        Math.abs(s.vShake) < 0.4;

      if (settled) {
        s.x = s.tx;
        s.y = s.ty;
        s.w = s.tw;
        s.h = s.th;
        s.vx = 0;
        s.vy = 0;
        s.vw = 0;
        s.vh = 0;
        s.shakeX = 0;
        s.vShake = 0;
        applyDom();
        rafIdRef.current = 0;
        return;
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [applyDom]);

  const measureRingTarget = useCallback(
    (idx: number | null, snap: boolean) => {
      const s = springRef.current;
      if (idx === null) {
        s.visible = false;
        applyDom();
        return;
      }
      const el = cellRefs.current[idx];
      if (!el) return;

      s.tx = el.offsetLeft;
      s.ty = el.offsetTop;
      s.tw = el.offsetWidth;
      s.th = el.offsetHeight;
      if (!s.visible || snap || isReducedRef.current) {
        s.x = s.tx;
        s.y = s.ty;
        s.w = s.tw;
        s.h = s.th;
        s.vx = 0;
        s.vy = 0;
        s.vw = 0;
        s.vh = 0;
      }
      s.visible = true;
      applyDom();
      ensureLoop();
    },
    [applyDom, ensureLoop],
  );

  useEffect(() => {
    measureRingTarget(focusedIdx, false);
  }, [focusedIdx, measureRingTarget]);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return undefined;

    const refresh = () => {
      if (focusedIdx !== null) measureRingTarget(focusedIdx, true);
    };
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(refresh);
    ro.observe(row);
    return () => ro.disconnect();
  }, [focusedIdx, measureRingTarget]);

  useEffect(() => {
    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (mql) {
      isReducedRef.current = mql.matches;
      const onChange = (e: MediaQueryListEvent) => {
        isReducedRef.current = e.matches;
        ensureLoop();
      };
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    return undefined;
  }, [ensureLoop]);

  useEffect(() => {
    return () => {
      clearScheduledTimers();
      if (rafIdRef.current !== 0) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
    };
  }, [clearScheduledTimers]);

  const triggerShake = useCallback(() => {
    if (isReducedRef.current) return;
    springRef.current.vShake = 540;
    ensureLoop();
  }, [ensureLoop]);

  const evaluateSlots = useCallback(
    (nextSlots: string[]) => {
      const filled = nextSlots.every((c) => c.length === 1);
      if (!filled) {
        setStatus('idle');
        return;
      }
      const joined = nextSlots.join('');
      const isValid = joined === expectedCode;
      setStatus(isValid ? 'verified' : 'invalid');
      if (!isValid) triggerShake();
      onVerify?.(isValid, joined);
    },
    [expectedCode, onVerify, triggerShake],
  );

  const handleCellChange = (idx: number, raw: string) => {
    clearScheduledTimers();
    const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!cleaned) {
      const next = [...slots];
      next[idx] = '';
      setSlots(next);
      evaluateSlots(next);
      return;
    }

    const next = [...slots];
    const chars = cleaned.split('');
    if (chars.length > 1) {
      for (let i = 0; i < chars.length && idx + i < safeLength; i++) {
        next[idx + i] = chars[i];
      }
      const focusNext = Math.min(safeLength - 1, idx + chars.length);
      setSlots(next);
      evaluateSlots(next);
      inputRefs.current[focusNext]?.focus();
      return;
    }

    next[idx] = chars[0];
    setSlots(next);
    evaluateSlots(next);
    if (idx < safeLength - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      clearScheduledTimers();
      const next = [...slots];
      if (next[idx]) {
        next[idx] = '';
        setSlots(next);
        evaluateSlots(next);
      } else if (idx > 0) {
        next[idx - 1] = '';
        setSlots(next);
        evaluateSlots(next);
        inputRefs.current[idx - 1]?.focus();
      }
      return;
    }

    if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      inputRefs.current[idx - 1]?.focus();
      return;
    }
    if (e.key === 'ArrowRight' && idx < safeLength - 1) {
      e.preventDefault();
      inputRefs.current[idx + 1]?.focus();
      return;
    }

    // Overwrite single slot smoothly even if a character is already present
    if (/^[a-zA-Z0-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      handleCellChange(idx, e.key);
    }
  };

  const handlePaste = (idx: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    clearScheduledTimers();
    const raw = e.clipboardData.getData('text').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!raw) return;

    const startIdx = raw.length >= safeLength ? 0 : idx;
    const next = [...slots];
    for (let i = 0; i < raw.length && startIdx + i < safeLength; i++) {
      next[startIdx + i] = raw[i];
    }
    setSlots(next);
    evaluateSlots(next);
    const targetFocus = Math.min(safeLength - 1, startIdx + raw.length - 1);
    inputRefs.current[targetFocus]?.focus();
  };

  const handleDemoFill = () => {
    clearScheduledTimers();
    if (isReducedRef.current) {
      const filled = expectedCode.split('');
      setSlots(filled);
      setStatus('verified');
      onVerify?.(true, expectedCode);
      inputRefs.current[safeLength - 1]?.focus();
      return;
    }

    setSlots(Array(safeLength).fill(''));
    setStatus('idle');
    const codeChars = expectedCode.split('');

    codeChars.forEach((char, i) => {
      const tid = window.setTimeout(() => {
        timersRef.current.delete(tid);
        setSlots((prev) => {
          const next = [...prev];
          next[i] = char;
          return next;
        });
        inputRefs.current[i]?.focus();

        if (i === codeChars.length - 1) {
          setStatus('verified');
          onVerify?.(true, expectedCode);
        }
      }, i * 52);
      timersRef.current.add(tid);
    });
  };

  const handleTestInvalid = () => {
    clearScheduledTimers();
    const lastChar = expectedCode[safeLength - 1];
    const altChar = lastChar === '9' ? '0' : '9';
    const badCode = expectedCode.slice(0, safeLength - 1) + altChar;
    setSlots(badCode.split(''));
    setStatus('invalid');
    triggerShake();
    onVerify?.(false, badCode);
    inputRefs.current[safeLength - 1]?.focus();
  };

  const handleClear = () => {
    clearScheduledTimers();
    setSlots(Array(safeLength).fill(''));
    setStatus('idle');
    inputRefs.current[0]?.focus();
  };

  const filledCount = slots.filter((c) => c.length === 1).length;

  const statusColor =
    status === 'verified' ? '#22C55E' : status === 'invalid' ? '#EF4444' : accentColor;

  return (
    <div
      className={`w-full max-w-lg rounded-xl border border-[#1E2230] bg-[#0F1117] p-5 shadow-2xl ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]">
            <KeyRound className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
          </span>
          <div>
            <div className="text-[12.5px] font-medium text-[#ECEEF2]">
              Hardware Key Verification
            </div>
            <div className="font-mono text-[10px] text-[#636875]">
              DEMO KEY: <span className="text-[#9499A6]">{expectedCode}</span>
            </div>
          </div>
        </div>

        <span className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[#9499A6]">
          {filledCount} / {safeLength}
        </span>
      </div>

      {/* OTP Character Slots + Spring Focus Ring */}
      <div className="mt-5 flex justify-center">
        <div ref={rowRef} className="relative flex w-full max-w-md items-center justify-center gap-1.5 sm:gap-2.5">
          {/* Floating Spring Ring */}
          <div
            ref={ringRef}
            aria-hidden="true"
            style={{
              top: 0,
              left: 0,
              borderColor: statusColor,
              boxShadow: `0 0 0 3px ${hexToRgba(statusColor, 0.22)}, 0 0 18px ${hexToRgba(statusColor, 0.2)}`,
            }}
            className="pointer-events-none absolute z-20 rounded-lg border-2 transition-[border-color,box-shadow,opacity] duration-150"
          />

          {slots.map((val, idx) => {
            const isFilled = val.length === 1;
            const isFocused = focusedIdx === idx;
            const borderColor =
              status === 'verified'
                ? 'rgba(34, 197, 94, 0.55)'
                : status === 'invalid'
                  ? 'rgba(239, 68, 68, 0.55)'
                  : isFilled
                    ? hexToRgba(accentColor, 0.45)
                    : '#2A2F40';

            return (
              <div
                key={idx}
                ref={(el) => {
                  cellRefs.current[idx] = el;
                }}
                className="relative flex-1 max-w-[48px]"
              >
                <input
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="text"
                  autoComplete="one-time-code"
                  maxLength={safeLength}
                  value={val}
                  aria-label={`Code character ${idx + 1} of ${safeLength}`}
                  onFocus={(e) => {
                    setFocusedIdx(idx);
                    e.currentTarget.select();
                  }}
                  onBlur={() => setFocusedIdx((prev) => (prev === idx ? null : prev))}
                  onChange={(e) => handleCellChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  onPaste={(e) => handlePaste(idx, e)}
                  style={{
                    borderColor,
                    caretColor: maskInput ? 'transparent' : accentColor,
                  }}
                  className={`h-12 w-full rounded-lg border bg-[#161922] text-center font-mono text-[18px] font-semibold tabular-nums outline-none transition-colors duration-150 ${
                    maskInput ? 'text-transparent selection:bg-transparent' : 'text-[#ECEEF2]'
                  }`}
                />
                {maskInput && isFilled && (
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 flex items-center justify-center`}
                  >
                    <span
                      style={{
                        backgroundColor: isFocused ? accentColor : '#ECEEF2',
                      }}
                      className="h-2.5 w-2.5 rounded-full transition-transform duration-150"
                    />
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Feedback Banner & Action Triggers */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#1E2230] pt-3.5">
        <div className="flex items-center gap-1.5 text-[11.5px]">
          {status === 'verified' ? (
            <>
              <ShieldCheck className="h-4 w-4 text-[#22C55E]" strokeWidth={1.5} />
              <span className="font-medium text-[#22C55E]">Attestation Verified</span>
            </>
          ) : status === 'invalid' ? (
            <>
              <AlertCircle className="h-4 w-4 text-[#EF4444]" strokeWidth={1.5} />
              <span className="font-medium text-[#EF4444]">Invalid Key Signature</span>
            </>
          ) : (
            <span className="font-mono text-[10.5px] text-[#636875]">
              Type, paste full token, or Demo Fill
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleDemoFill}
            style={{ borderColor: hexToRgba(accentColor, 0.45) }}
            className="inline-flex items-center gap-1 rounded-md border bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#1C212E] cursor-pointer"
          >
            <Sparkles className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
            <span>Demo Fill</span>
          </button>

          <button
            type="button"
            onClick={handleTestInvalid}
            className="rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-[#9499A6] transition-colors hover:border-[#EF4444]/60 hover:text-[#ECEEF2] cursor-pointer"
          >
            Test Error
          </button>

          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear code"
            className="inline-flex items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] p-1 text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
};
