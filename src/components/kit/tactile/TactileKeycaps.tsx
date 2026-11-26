import React, { useCallback, useEffect, useRef, useState } from 'react';

export type KeycapSurfaceStyle = 'obsidian' | 'slate' | 'ivory';

export interface KeycapSpec {
  id: string;
  label: string;
  sublabel?: string;
  /** KeyboardEvent.code or key string to sync live physical typing */
  keyCode: string;
  /** Relative width multiplier (1 = 1u standard key, 1.5 = wide modifier) */
  widthUnits?: number;
  /** Highlight keycap legend/rim with accent color */
  accent?: boolean;
}

export interface TactileKeycapsProps {
  /** Keycap cluster layout */
  keys?: KeycapSpec[];
  /** Visual material palette for keycaps */
  keycapStyle?: KeycapSurfaceStyle;
  /** Physical downward travel distance in pixels */
  travelDepth?: number;
  /** Isometric tilt angle in degrees */
  tiltAngle?: number;
  /** Enable synthesized Web Audio tactile switch thock */
  soundEnabled?: boolean;
  /** Accent highlight color */
  accentColor?: string;
  /** Display live keystroke telemetry strip beneath the cluster */
  showLiveKeylog?: boolean;
  /** Optional callback fired when any keycap activates */
  onKeyTrigger?: (key: KeycapSpec) => void;
  /** Optional outer className */
  className?: string;
}

export const DEFAULT_KEYCAP_CLUSTER: KeycapSpec[] = [
  { id: 'ctrl', label: 'CTRL', sublabel: 'MOD', keyCode: 'ControlLeft', widthUnits: 1.35 },
  { id: 'cmd', label: 'CMD', sublabel: 'META', keyCode: 'MetaLeft', widthUnits: 1.25 },
  { id: 'k', label: 'K', sublabel: 'PALETTE', keyCode: 'KeyK', widthUnits: 1.0, accent: true },
  { id: 'r', label: 'R', sublabel: 'REPLAY', keyCode: 'KeyR', widthUnits: 1.0 },
  { id: 'enter', label: 'EXEC', sublabel: 'RETURN', keyCode: 'Enter', widthUnits: 1.65, accent: true },
];

interface PaletteStyle {
  topBg: string;
  topDish: string;
  skirtBg: string;
  border: string;
  text: string;
  subText: string;
}

const STYLE_MAP: Record<KeycapSurfaceStyle, PaletteStyle> = {
  obsidian: {
    topBg: 'linear-gradient(180deg, #1E222E 0%, #151822 100%)',
    topDish: 'linear-gradient(180deg, #171A25 0%, #1E2331 100%)',
    skirtBg: '#0B0D13',
    border: '#2E3446',
    text: '#ECEEF2',
    subText: '#7D8496',
  },
  slate: {
    topBg: 'linear-gradient(180deg, #2D3344 0%, #222736 100%)',
    topDish: 'linear-gradient(180deg, #212634 0%, #2B3142 100%)',
    skirtBg: '#131620',
    border: '#3E475E',
    text: '#F3F5F8',
    subText: '#9DA5B8',
  },
  ivory: {
    topBg: 'linear-gradient(180deg, #EAECEF 0%, #D8DCE3 100%)',
    topDish: 'linear-gradient(180deg, #D9DDE5 0%, #ECEEF2 100%)',
    skirtBg: '#99A1B0',
    border: '#C4C9D4',
    text: '#11141D',
    subText: '#5C6475',
  },
};

export const TactileKeycaps: React.FC<TactileKeycapsProps> = ({
  keys = DEFAULT_KEYCAP_CLUSTER,
  keycapStyle = 'obsidian',
  travelDepth = 8,
  tiltAngle = 18,
  soundEnabled = true,
  accentColor = '#3B82F6',
  showLiveKeylog = true,
  onKeyTrigger,
  className = '',
}) => {
  const [pressedIds, setPressedIds] = useState<Record<string, boolean>>({});
  const [recentLog, setRecentLog] = useState<string[]>([]);
  const pressedSetRef = useRef<Set<string>>(new Set());
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playThockSound = useCallback(
    (isDown: boolean) => {
      if (!soundEnabled || typeof window === 'undefined') return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;

        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }

        const now = ctx.currentTime;

        // Low-frequency resonant switch housing thock
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isDown ? 155 : 210, now);
        osc.frequency.exponentialRampToValueAtTime(isDown ? 58 : 88, now + 0.045);

        oscGain.gain.setValueAtTime(isDown ? 0.14 : 0.07, now);
        oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

        osc.connect(oscGain);
        oscGain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.06);

        // Short crisp stem click transient
        const bufferSize = Math.floor(ctx.sampleRate * 0.015);
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i += 1) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        }

        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = isDown ? 1450 : 2100;
        filter.Q.value = 1.6;

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(isDown ? 0.1 : 0.045, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        noise.start(now);
      } catch {
        // Ignore audio errors if restricted by browser policy
      }
    },
    [soundEnabled],
  );

  const pressKey = useCallback(
    (spec: KeycapSpec) => {
      if (pressedSetRef.current.has(spec.id)) return;
      pressedSetRef.current.add(spec.id);
      playThockSound(true);
      setPressedIds((prev) => ({ ...prev, [spec.id]: true }));
      setRecentLog((log) => [spec.label, ...log].slice(0, 8));
      onKeyTrigger?.(spec);
    },
    [playThockSound, onKeyTrigger],
  );

  const releaseKey = useCallback(
    (id: string) => {
      if (!pressedSetRef.current.has(id)) return;
      pressedSetRef.current.delete(id);
      playThockSound(false);
      setPressedIds((prev) => {
        if (!prev[id]) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
    },
    [playThockSound],
  );

  // Sync physical keyboard presses while avoiding interference inside inputs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const match = keys.find(
        (k) =>
          k.keyCode.toLowerCase() === e.code.toLowerCase() ||
          k.label.toLowerCase() === e.key.toLowerCase(),
      );
      if (match && !e.repeat) {
        pressKey(match);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const match = keys.find(
        (k) =>
          k.keyCode.toLowerCase() === e.code.toLowerCase() ||
          k.label.toLowerCase() === e.key.toLowerCase(),
      );
      if (match) {
        releaseKey(match.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [keys, pressKey, releaseKey]);

  const palette = STYLE_MAP[keycapStyle];
  const skirtDepth = Math.max(4, travelDepth);

  return (
    <div className={`flex flex-col items-center gap-5 select-none ${className}`}>
      <div
        className="rounded-2xl border border-[#1E2230] bg-[#0B0D13] p-5 shadow-2xl"
        style={{ perspective: '900px' }}
      >
        <div
          className="flex flex-wrap items-center justify-center gap-2.5 rounded-xl border border-[#1A1D28] bg-[#07080C] p-3.5"
          style={{
            transform: `rotateX(${tiltAngle}deg)`,
            transformStyle: 'preserve-3d',
          }}
        >
          {keys.map((spec) => {
            const isPressed = Boolean(pressedIds[spec.id]);
            const widthPx = Math.round((spec.widthUnits ?? 1) * 68);
            const drop = isPressed ? skirtDepth - 1 : 0;

            return (
              <button
                key={spec.id}
                type="button"
                aria-pressed={isPressed}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  pressKey(spec);
                }}
                onPointerUp={() => releaseKey(spec.id)}
                onPointerCancel={() => releaseKey(spec.id)}
                onLostPointerCapture={() => releaseKey(spec.id)}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    pressKey(spec);
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    releaseKey(spec.id);
                  }
                }}
                className="group relative h-[64px] cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                style={{
                  width: `${widthPx}px`,
                  marginBottom: `${skirtDepth}px`,
                }}
              >
                {/* Keycap 3D extruded skirt base */}
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-lg border"
                  style={{
                    backgroundColor: palette.skirtBg,
                    borderColor: spec.accent ? `${accentColor}66` : palette.border,
                    transform: `translateY(${skirtDepth}px)`,
                    boxShadow: '0 8px 16px rgba(0,0,0,0.55)',
                  }}
                />

                {/* Keycap sculpted top face */}
                <span
                  className="relative flex h-full w-full flex-col items-start justify-between rounded-lg border p-2 transition-transform duration-75 ease-out"
                  style={{
                    background: palette.topBg,
                    borderColor: isPressed
                      ? accentColor
                      : spec.accent
                        ? `${accentColor}88`
                        : palette.border,
                    transform: `translateY(${drop}px)`,
                    boxShadow: isPressed
                      ? `inset 0 1px 4px rgba(0,0,0,0.4)`
                      : `inset 0 1px 0 rgba(255,255,255,0.08)`,
                  }}
                >
                  {/* Concave sculpted inner dish */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-[5px] rounded-[5px] border border-white/5"
                    style={{ background: palette.topDish }}
                  />
                  <span
                    className="relative z-10 font-mono text-[12px] font-semibold tracking-tight"
                    style={{ color: spec.accent ? accentColor : palette.text }}
                  >
                    {spec.label}
                  </span>
                  {spec.sublabel && (
                    <span
                      className="relative z-10 font-mono text-[9px] tracking-wider uppercase"
                      style={{ color: palette.subText }}
                    >
                      {spec.sublabel}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {showLiveKeylog && (
        <div className="flex min-h-[28px] items-center gap-2 rounded border border-[#1E2230] bg-[#0F1117] px-3 py-1 font-mono text-[11px] text-[#9499A6]">
          <span className="text-[#636875]">KEYLOG</span>
          {recentLog.length === 0 ? (
            <span className="text-[#636875]">Click keycaps or press Ctrl / Cmd / K / R / Enter</span>
          ) : (
            <div className="flex items-center gap-1.5">
              {recentLog.map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 text-[10px] text-[#ECEEF2]"
                  style={idx === 0 ? { borderColor: accentColor, color: accentColor } : undefined}
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
