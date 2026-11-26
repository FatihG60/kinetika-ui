import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, Cpu, Power, Volume2, VolumeX, Zap } from 'lucide-react';

export type MagneticSwitchStyle = 'toggle' | 'rocker' | 'breaker';

export interface MagneticSwitchProps {
  /** Hardware actuator architecture ('toggle' | 'rocker' | 'breaker') */
  switchStyle?: MagneticSwitchStyle;
  /** Enable synthesized Web Audio mechanical detent click on user gesture */
  soundEnabled?: boolean;
  /** Luminous LED, bezel highlight, and telemetry accent color */
  accentColor?: string;
  /** Initial energized state when uncontrolled */
  defaultActive?: boolean;
  /** Optional callback fired when switch state snaps across detent */
  onToggle?: (active: boolean) => void;
  /** Optional outer className */
  className?: string;
}

const STYLE_LABELS: Record<MagneticSwitchStyle, string> = {
  toggle: 'BAT TOGGLE // SPDT',
  rocker: 'CONTOUR ROCKER // DPST',
  breaker: 'LOAD BREAKER // 24VDC',
};

const ScrewHead: React.FC = () => (
  <span
    aria-hidden="true"
    className="flex h-3 w-3 items-center justify-center rounded-full border border-[#2A2F40] bg-[#141720] shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]"
  >
    <span className="h-[1px] w-1.5 rotate-45 bg-[#3B4256]" />
  </span>
);

export const MagneticSwitch: React.FC<MagneticSwitchProps> = ({
  switchStyle = 'toggle',
  soundEnabled = true,
  accentColor = '#3B82F6',
  defaultActive = false,
  onToggle,
  className = '',
}) => {
  const [active, setActive] = useState<boolean>(defaultActive);
  const [cycleCount, setCycleCount] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const activeRef = useRef<boolean>(defaultActive);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafIdRef = useRef<number>(0);
  const disposedRef = useRef<boolean>(false);
  const isReducedRef = useRef<boolean>(false);

  // Continuous spring state: pos in [0, 1], vel in units/sec
  const springRef = useRef<{
    pos: number;
    vel: number;
    target: number;
    dragging: boolean;
    dragStartY: number;
    dragStartPos: number;
    dragMoved: boolean;
  }>({
    pos: defaultActive ? 1 : 0,
    vel: 0,
    target: defaultActive ? 1 : 0,
    dragging: false,
    dragStartY: 0,
    dragStartPos: defaultActive ? 1 : 0,
    dragMoved: false,
  });

  // DOM refs updated directly in RAF for zero-rerender 60fps spring detent physics
  const toggleBatRef = useRef<HTMLDivElement | null>(null);
  const toggleShadowRef = useRef<HTMLDivElement | null>(null);
  const rockerPaddleRef = useRef<HTMLDivElement | null>(null);
  const breakerLeverRef = useRef<HTMLDivElement | null>(null);
  const travelBarRef = useRef<HTMLDivElement | null>(null);
  const travelTextRef = useRef<HTMLSpanElement | null>(null);

  const propsRef = useRef({ switchStyle, soundEnabled, onToggle });
  propsRef.current = { switchStyle, soundEnabled, onToggle };

  const playDetentAudio = useCallback((engaged: boolean) => {
    if (!propsRef.current.soundEnabled || typeof window === 'undefined') return;
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtor();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const now = ctx.currentTime;
      const style = propsRef.current.switchStyle;

      // Primary mechanical housing body thump
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = style === 'breaker' ? 'sawtooth' : 'triangle';

      const baseStartFreq =
        style === 'breaker'
          ? engaged
            ? 145
            : 115
          : style === 'rocker'
            ? engaged
              ? 210
              : 175
            : engaged
              ? 260
              : 220;
      const baseEndFreq = style === 'breaker' ? 42 : 68;
      const bodyDuration = style === 'breaker' ? 0.065 : 0.042;

      osc.frequency.setValueAtTime(baseStartFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseEndFreq, now + bodyDuration);

      oscGain.gain.setValueAtTime(style === 'breaker' ? 0.16 : 0.12, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + bodyDuration + 0.012);

      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + bodyDuration + 0.015);

      // Crisp metallic detent latch transient noise burst
      const noiseDuration = style === 'breaker' ? 0.022 : 0.014;
      const bufLen = Math.max(1, Math.floor(ctx.sampleRate * noiseDuration));
      const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufLen; i += 1) {
        const env = 1 - i / bufLen;
        ch[i] = (Math.random() * 2 - 1) * env * env;
      }

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value =
        style === 'breaker'
          ? engaged
            ? 2900
            : 2300
          : style === 'rocker'
            ? engaged
              ? 1850
              : 1550
            : engaged
              ? 2650
              : 2150;
      bp.Q.value = style === 'toggle' ? 2.4 : 1.7;

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(engaged ? 0.14 : 0.1, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + noiseDuration);

      noiseSrc.connect(bp);
      bp.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noiseSrc.start(now);
    } catch {
      // Ignore browser Web Audio policy errors
    }
  }, []);

  const applyVisualPosition = useCallback((rawPos: number) => {
    const pos = Math.max(-0.12, Math.min(1.12, Number.isFinite(rawPos) ? rawPos : 0));
    const centered = pos * 2 - 1; // -1 (OFF / bottom) to +1 (ON / top)

    if (toggleBatRef.current) {
      const tiltDeg = centered * 30;
      const shiftY = -centered * 11;
      toggleBatRef.current.style.transform = `translate3d(0, ${shiftY.toFixed(
        2,
      )}px, 0) rotateX(${tiltDeg.toFixed(2)}deg)`;
    }
    if (toggleShadowRef.current) {
      const shadowY = 10 - centered * 10;
      const shadowScale = 1 - Math.abs(centered) * 0.12;
      toggleShadowRef.current.style.transform = `translate3d(0, ${shadowY.toFixed(
        2,
      )}px, 0) scaleY(${shadowScale.toFixed(3)})`;
    }

    if (rockerPaddleRef.current) {
      const tiltDeg = centered * 13;
      rockerPaddleRef.current.style.transform = `rotateX(${tiltDeg.toFixed(2)}deg)`;
    }

    if (breakerLeverRef.current) {
      const slideY = (1 - pos) * 44;
      const leverTilt = centered * 12;
      breakerLeverRef.current.style.transform = `translate3d(0, ${slideY.toFixed(
        2,
      )}px, 0) rotateX(${leverTilt.toFixed(2)}deg)`;
    }

    const pct = Math.max(0, Math.min(100, Math.round(pos * 100)));
    if (travelBarRef.current) {
      travelBarRef.current.style.width = `${pct}%`;
    }
    if (travelTextRef.current) {
      travelTextRef.current.textContent = `${String(pct).padStart(3, ' ')}%`;
    }
  }, []);

  const startSpringLoop = useCallback(() => {
    if (disposedRef.current || document.hidden || rafIdRef.current) return;

    if (isReducedRef.current) {
      springRef.current.pos = springRef.current.target;
      springRef.current.vel = 0;
      applyVisualPosition(springRef.current.pos);
      return;
    }

    let lastTime = performance.now();

    const tick = (now: number) => {
      rafIdRef.current = 0;
      if (disposedRef.current || document.hidden) return;

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));

      const s = springRef.current;
      if (!s.dragging) {
        // Magnetic detent spring with subtle nonlinear snap pull near target
        const stiffness = 360;
        const damping = 18;
        const disp = s.target - s.pos;
        const accel = disp * stiffness - s.vel * damping;
        s.vel += accel * dt;
        s.pos += s.vel * dt;

        applyVisualPosition(s.pos);

        if (Math.abs(disp) < 0.0015 && Math.abs(s.vel) < 0.004) {
          s.pos = s.target;
          s.vel = 0;
          applyVisualPosition(s.pos);
          return;
        }
      } else {
        applyVisualPosition(s.pos);
      }

      if (!disposedRef.current && !document.hidden) {
        rafIdRef.current = requestAnimationFrame(tick);
      }
    };

    rafIdRef.current = requestAnimationFrame(tick);
  }, [applyVisualPosition]);

  const commitState = useCallback(
    (nextActive: boolean, kickImpulse = 0) => {
      const changed = nextActive !== activeRef.current;
      activeRef.current = nextActive;
      springRef.current.target = nextActive ? 1 : 0;
      if (kickImpulse !== 0 && !isReducedRef.current) {
        springRef.current.vel += kickImpulse;
      }

      if (changed) {
        setActive(nextActive);
        setCycleCount((c) => c + 1);
        playDetentAudio(nextActive);
        propsRef.current.onToggle?.(nextActive);
      }

      if (isReducedRef.current) {
        springRef.current.pos = springRef.current.target;
        springRef.current.vel = 0;
        applyVisualPosition(springRef.current.pos);
      } else {
        startSpringLoop();
      }
    },
    [applyVisualPosition, playDetentAudio, startSpringLoop],
  );

  // Sync visual DOM whenever switchStyle changes
  useEffect(() => {
    applyVisualPosition(springRef.current.pos);
  }, [switchStyle, applyVisualPosition]);

  useEffect(() => {
    disposedRef.current = false;

    const motionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    isReducedRef.current = Boolean(motionQuery?.matches);

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReducedRef.current = e.matches;
      if (e.matches) {
        if (rafIdRef.current) {
          cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = 0;
        }
        springRef.current.pos = springRef.current.target;
        springRef.current.vel = 0;
        applyVisualPosition(springRef.current.pos);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafIdRef.current) {
          cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = 0;
        }
      } else if (Math.abs(springRef.current.target - springRef.current.pos) > 0.002) {
        startSpringLoop();
      }
    };

    motionQuery?.addEventListener('change', onMotionChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    applyVisualPosition(springRef.current.pos);

    return () => {
      disposedRef.current = true;
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
      motionQuery?.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [applyVisualPosition, startSpringLoop]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!Number.isFinite(e.clientY)) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
    const s = springRef.current;
    s.dragging = true;
    s.dragStartY = e.clientY;
    s.dragStartPos = activeRef.current ? 1 : 0;
    s.dragMoved = false;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const s = springRef.current;
    if (!s.dragging || !Number.isFinite(e.clientY)) return;
    const dy = s.dragStartY - e.clientY; // dragging UP increases pos toward 1
    if (Math.abs(dy) > 4) {
      s.dragMoved = true;
    }

    // Apply slight magnetic detent curve resistance around midpoint 0.5
    const rawPos = Math.max(0, Math.min(1, s.dragStartPos + dy / 56));
    const centered = rawPos - 0.5;
    const shaped = 0.5 + Math.sign(centered) * Math.pow(Math.abs(centered) * 2, 0.85) * 0.5;
    s.pos = shaped;
    applyVisualPosition(s.pos);

    // Live snap threshold crossing during drag
    if (s.dragMoved) {
      if (!activeRef.current && s.pos >= 0.56) {
        commitState(true, 3.2);
      } else if (activeRef.current && s.pos <= 0.44) {
        commitState(false, -3.2);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const s = springRef.current;
    if (!s.dragging) return;
    s.dragging = false;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (!s.dragMoved) {
      const next = !activeRef.current;
      commitState(next, next ? 4.4 : -4.4);
    } else {
      const snapped = s.pos >= 0.5;
      commitState(snapped, snapped ? 2.4 : -2.4);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      const next = !activeRef.current;
      commitState(next, next ? 4.4 : -4.4);
    } else if (e.key === 'ArrowUp' && !activeRef.current) {
      e.preventDefault();
      commitState(true, 4.0);
    } else if (e.key === 'ArrowDown' && activeRef.current) {
      e.preventDefault();
      commitState(false, -4.0);
    }
  };

  return (
    <div
      className={`relative flex min-h-[380px] w-full flex-col items-center justify-between overflow-hidden rounded-xl border border-[#1E2230] bg-[#0A0B0E] studio-dot-grid p-5 select-none ${className}`}
    >
      {/* Top Hardware Header */}
      <div className="flex w-full items-center justify-between font-mono text-[10px]">
        <div className="flex items-center gap-1.5 rounded border border-[#1E2230] bg-[#0F1117]/90 px-2 py-0.5 text-[#9499A6]">
          <Cpu className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
          <span>{STYLE_LABELS[switchStyle]}</span>
        </div>

        <div className="flex items-center gap-1.5 rounded border border-[#1E2230] bg-[#0F1117]/90 px-2 py-0.5 text-[#9499A6]">
          {soundEnabled ? (
            <Volume2 className="h-3 w-3" style={{ color: accentColor }} strokeWidth={1.5} />
          ) : (
            <VolumeX className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
          )}
          <span>{soundEnabled ? 'AUDIO DETENT' : 'MUTED'}</span>
        </div>
      </div>

      {/* Anodized Machined Hardware Switch Chassis */}
      <div className="relative my-3 flex w-full max-w-[330px] flex-col rounded-xl border border-[#2A2F40] bg-[#0F1117] p-4 shadow-[0_24px_50px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.05)]">
        {/* Corner Hex Mounting Screws */}
        <div className="mb-3 flex items-center justify-between">
          <ScrewHead />
          <div className="flex items-center gap-2 font-mono text-[9.5px] tracking-widest text-[#636875]">
            <span>PWR-BUS 01</span>
          </div>
          <ScrewHead />
        </div>

        {/* Center Switch Plate + LED Indicator */}
        <div className="flex items-center justify-between gap-4 rounded-lg border border-[#1E2230] bg-[#0A0B0E] px-4 py-5 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)]">
          {/* Left Status Legend & LED Jewel */}
          <div className="flex flex-col items-start gap-3">
            <div className="flex items-center gap-2">
              {/* Physical Bezel LED Indicator */}
              <span className="relative flex h-4 w-4 items-center justify-center rounded-full border border-[#2A2F40] bg-[#161922] shadow-[inset_0_1px_2px_rgba(0,0,0,0.9)]">
                <span
                  className="h-2 w-2 rounded-full transition-all duration-150"
                  style={{
                    backgroundColor: active ? accentColor : '#252938',
                    boxShadow: active
                      ? `0 0 10px ${accentColor}, 0 0 20px ${accentColor}88`
                      : 'none',
                  }}
                />
              </span>
              <span
                className="font-mono text-[11px] font-semibold tracking-wider transition-colors"
                style={{ color: active ? '#ECEEF2' : '#636875' }}
              >
                {active ? 'ON' : 'OFF'}
              </span>
            </div>

            <div className="space-y-0.5 font-mono text-[9.5px]">
              <div className="text-[#9499A6]">COIL STATE</div>
              <div
                className="font-medium tabular-nums"
                style={{ color: active ? accentColor : '#636875' }}
              >
                {active ? '24.0 VDC LIVE' : '00.0 VDC OPEN'}
              </div>
            </div>

            <div className="flex items-center gap-1 rounded border border-[#1E2230] bg-[#161922] px-2 py-0.5 font-mono text-[9px] text-[#9499A6]">
              <Power
                className="h-2.5 w-2.5"
                style={{ color: active ? accentColor : '#636875' }}
                strokeWidth={1.5}
              />
              <span>{active ? 'CLOSED' : 'ISOLATED'}</span>
            </div>
          </div>

          {/* Interactive Actuator Switch Well */}
          <div className="flex flex-col items-center gap-2">
            <span
              className="font-mono text-[9px] tracking-widest"
              style={{ color: active ? accentColor : '#636875' }}
            >
              I // ENGAGE
            </span>

            <button
              type="button"
              role="switch"
              aria-checked={active}
              aria-label={`Industrial ${switchStyle} magnetic switch`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onKeyDown={handleKeyDown}
              className={`relative flex h-[118px] w-[96px] items-center justify-center rounded-lg border border-[#2A2F40] bg-[#131620] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#3B82F6] touch-none ${
                isDragging ? 'cursor-grabbing' : 'cursor-pointer'
              }`}
              style={{
                perspective: '420px',
                boxShadow: active
                  ? `inset 0 2px 10px rgba(0,0,0,0.9), 0 0 18px ${accentColor}1E`
                  : 'inset 0 2px 10px rgba(0,0,0,0.9)',
              }}
            >
              {switchStyle === 'toggle' && (
                <div
                  className="relative flex h-full w-full items-center justify-center"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* Dynamic cast shadow behind toggle bat */}
                  <div
                    ref={toggleShadowRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute h-10 w-6 rounded-full bg-black/75 blur-[3px]"
                  />

                  {/* Hexagonal anodized bushing & lock nut */}
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-[#2F364B] bg-[#1A1F2D] shadow-[0_4px_12px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)]">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#3E465E] bg-[#0B0D13] shadow-[inset_0_2px_5px_rgba(0,0,0,0.95)]">
                      {/* Machined Chrome Toggle Bat */}
                      <div
                        ref={toggleBatRef}
                        className="relative h-14 w-4 origin-center rounded-full border will-change-transform"
                        style={{
                          borderColor: active ? `${accentColor}99` : '#636B82',
                          background:
                            'linear-gradient(90deg, #4E566A 0%, #ECEEF2 38%, #A2AAB9 68%, #2C3242 100%)',
                          boxShadow: active
                            ? `0 6px 14px rgba(0,0,0,0.75), 0 0 10px ${accentColor}55`
                            : '0 6px 14px rgba(0,0,0,0.75)',
                        }}
                      >
                        {/* Knurled tip cap */}
                        <span
                          className="absolute inset-x-[2px] top-[3px] h-2 rounded-full"
                          style={{
                            backgroundColor: active ? accentColor : '#9499A6',
                            opacity: active ? 0.95 : 0.45,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {switchStyle === 'rocker' && (
                <div
                  className="relative flex h-[92px] w-[66px] items-center justify-center rounded-md border border-[#252A3A] bg-[#08090D] p-1.5 shadow-[inset_0_3px_8px_rgba(0,0,0,0.95)]"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <div
                    ref={rockerPaddleRef}
                    className="relative flex h-full w-full flex-col justify-between rounded-[4px] border p-2 will-change-transform"
                    style={{
                      borderColor: active ? `${accentColor}AA` : '#32384C',
                      background:
                        'linear-gradient(180deg, #272D3E 0%, #171B26 48%, #10131C 52%, #1D2230 100%)',
                      boxShadow: active
                        ? `0 6px 14px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.16)`
                        : '0 6px 14px rgba(0,0,0,0.85), inset 0 -1px 0 rgba(255,255,255,0.08)',
                    }}
                  >
                    {/* Illuminated top slit */}
                    <div
                      className="mx-auto h-1.5 w-8 rounded-full transition-all duration-150"
                      style={{
                        backgroundColor: active ? accentColor : '#2B3144',
                        boxShadow: active ? `0 0 10px ${accentColor}` : 'none',
                      }}
                    />
                    {/* Center tactile grip grooves */}
                    <div className="space-y-1 opacity-55">
                      <div className="h-[1px] w-full bg-[#3A4158]" />
                      <div className="h-[1px] w-full bg-[#3A4158]" />
                      <div className="h-[1px] w-full bg-[#3A4158]" />
                    </div>
                    <div className="text-center font-mono text-[9px] font-semibold text-[#9499A6]">
                      {active ? 'I' : 'O'}
                    </div>
                  </div>
                </div>
              )}

              {switchStyle === 'breaker' && (
                <div
                  className="relative flex h-[96px] w-[72px] flex-col items-center justify-between rounded-md border border-[#252A3A] bg-[#08090D] p-1.5 shadow-[inset_0_3px_10px_rgba(0,0,0,0.95)]"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* Breaker internal state window */}
                  <div className="flex w-full items-center justify-between px-1 font-mono text-[8px]">
                    <span style={{ color: active ? accentColor : '#4D5366' }}>LOAD</span>
                    <span style={{ color: !active ? '#9499A6' : '#4D5366' }}>TRIP</span>
                  </div>

                  {/* Vertical Detent Rail Channel */}
                  <div className="relative h-[68px] w-[54px] rounded border border-[#1E2230] bg-[#0E1017]">
                    {/* Rail slot */}
                    <div className="absolute inset-y-2 left-1/2 w-1.5 -translate-x-1/2 rounded-full bg-[#050608] shadow-[inset_0_1px_3px_rgba(0,0,0,0.95)]" />

                    {/* Chunky Industrial Breaker Handle */}
                    <div
                      ref={breakerLeverRef}
                      className="absolute top-1 left-1 right-1 flex h-[22px] flex-col items-center justify-center rounded-[3px] border will-change-transform"
                      style={{
                        borderColor: active ? accentColor : '#3A4156',
                        background:
                          'linear-gradient(180deg, #2D3448 0%, #1A1F2D 65%, #12151F 100%)',
                        boxShadow: active
                          ? `0 4px 10px rgba(0,0,0,0.8), 0 0 12px ${accentColor}44`
                          : '0 4px 10px rgba(0,0,0,0.8)',
                      }}
                    >
                      <span
                        className="h-1 w-7 rounded-full"
                        style={{ backgroundColor: active ? accentColor : '#636875' }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </button>

            <span className="font-mono text-[9px] tracking-widest text-[#636875]">
              O // OPEN
            </span>
          </div>
        </div>

        {/* Bottom Chassis Screws + Detent Travel Meter */}
        <div className="mt-3 flex items-center justify-between gap-3">
          <ScrewHead />
          <div className="flex flex-1 items-center gap-2">
            <span className="font-mono text-[9px] text-[#636875]">DETENT</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full border border-[#1E2230] bg-[#0A0B0E]">
              <div
                ref={travelBarRef}
                className="h-full rounded-full transition-colors duration-150"
                style={{
                  width: active ? '100%' : '0%',
                  backgroundColor: accentColor,
                }}
              />
            </div>
            <span
              ref={travelTextRef}
              className="w-9 text-right font-mono text-[9.5px] tabular-nums text-[#9499A6]"
            >
              {active ? '100%' : '  0%'}
            </span>
          </div>
          <ScrewHead />
        </div>
      </div>

      {/* Live Telemetry Footer Strip */}
      <div className="flex w-full items-center justify-between border-t border-[#1E2230] pt-3 font-mono text-[10px]">
        <div className="flex items-center gap-3 text-[#9499A6]">
          <span className="flex items-center gap-1">
            <Zap
              className="h-3 w-3"
              style={{ color: active ? accentColor : '#636875' }}
              strokeWidth={1.5}
            />
            <span className="tabular-nums">CYCLES {String(cycleCount).padStart(3, '0')}</span>
          </span>
          <span className="hidden items-center gap-1 text-[#636875] sm:flex">
            <Activity className="h-3 w-3" strokeWidth={1.5} />
            <span>SPRING K=360</span>
          </span>
        </div>

        <span style={{ color: active ? accentColor : '#636875' }}>
          {isDragging ? 'SLIDE ACROSS DETENT' : 'CLICK OR DRAG ACTUATOR'}
        </span>
      </div>
    </div>
  );
};
