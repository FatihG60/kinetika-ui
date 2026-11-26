import React, { useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  BrainCircuit,
  Hand,
  Mic,
  MicOff,
  Radio,
} from 'lucide-react';

export type VoiceDockState = 'listening' | 'thinking' | 'speaking';

export interface VoiceConversationDockProps {
  /** Active voice session phase */
  state?: VoiceDockState;
  /** Simulated roundtrip voice pipeline latency in milliseconds (60..400) */
  roundtripMs?: number;
  /** Waveform harmonic gain multiplier (0.4..2.0) */
  sensitivity?: number;
  /** Initial microphone mute state */
  defaultMuted?: boolean;
  /** Primary highlight color for the Agent waveform and active state pill */
  accentColor?: string;
  /** Optional callback fired when session state changes */
  onStateChange?: (next: VoiceDockState) => void;
  /** Optional outer utility classes */
  className?: string;
}

interface CaptionTurn {
  id: string;
  speaker: 'USER' | 'AGENT';
  text: string;
}

const CONVERSATION_SCRIPT: CaptionTurn[] = [
  {
    id: 'turn-1',
    speaker: 'USER',
    text: 'Check why regional p99 latency climbed after the 14:20 deploy.',
  },
  {
    id: 'turn-2',
    speaker: 'AGENT',
    text: 'Correlating edge ingress spans now. I see 19 socket resets during pod shutdown before drain completion.',
  },
  {
    id: 'turn-3',
    speaker: 'USER',
    text: 'Hold on, apply the 1500ms preStop drain guard and verify.',
  },
  {
    id: 'turn-4',
    speaker: 'AGENT',
    text: 'Patching Helm canary values with a 1.5s preStop hook and confirming zero dropped HTTP/2 streams.',
  },
];

const STATE_OPTIONS: {
  id: VoiceDockState;
  label: string;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'listening', label: 'Listening', icon: Mic },
  { id: 'thinking', label: 'Thinking', icon: BrainCircuit },
  { id: 'speaking', label: 'Speaking', icon: AudioLines },
];

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

function parseHexRgb(hex: string, fallback: HexRgb): HexRgb {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  }
  return fallback;
}

export const VoiceConversationDock: React.FC<VoiceConversationDockProps> = ({
  state = 'listening',
  roundtripMs = 140,
  sensitivity = 1.0,
  defaultMuted = false,
  accentColor = '#3B82F6',
  onStateChange,
  className = '',
}) => {
  const safeRtt = Number.isFinite(roundtripMs)
    ? Math.max(60, Math.min(400, Math.round(roundtripMs)))
    : 140;
  const safeSensitivity = Number.isFinite(sensitivity)
    ? Math.max(0.4, Math.min(2.0, sensitivity))
    : 1.0;

  const [dockState, setDockState] = useState<VoiceDockState>(state);
  const [muted, setMuted] = useState<boolean>(defaultMuted);
  const [turnIndex, setTurnIndex] = useState<number>(1);
  const [bargeCount, setBargeCount] = useState<number>(0);
  const [interruptedBanner, setInterruptedBanner] = useState<boolean>(false);

  useEffect(() => {
    setDockState(state);
  }, [state]);

  useEffect(() => {
    setMuted(defaultMuted);
  }, [defaultMuted]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bargeImpulseRef = useRef<number>(0);
  const redrawReducedRef = useRef<(() => void) | null>(null);

  const configRef = useRef<{
    dockState: VoiceDockState;
    muted: boolean;
    sensitivity: number;
    accentRgb: HexRgb;
  }>({
    dockState,
    muted,
    sensitivity: safeSensitivity,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  });

  useEffect(() => {
    configRef.current = {
      dockState,
      muted,
      sensitivity: safeSensitivity,
      accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
    };
  }, [dockState, muted, safeSensitivity, accentColor]);

  // Pure visual Canvas 2D dual-wave visualizer (zero audio hardware hooks)
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 560);
    let height = Math.max(1, container.clientHeight || 132);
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

    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let rafId = 0;
    let lastTime = performance.now();
    let phase = 0;
    let userGain = configRef.current.dockState === 'listening' && !configRef.current.muted ? 1 : 0.18;
    let agentGain = configRef.current.dockState === 'speaking' ? 1 : 0.22;
    let captionAccum = 0;

    const onVisibility = () => {
      if (!document.hidden) lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const drawDualWaves = (reduced: boolean) => {
      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);

      const midY = height / 2;
      const cfg = configRef.current;
      const { r, g, b } = cfg.accentRgb;

      // Subtle centerline & horizontal amplitude bands
      ctx.strokeStyle = '#181C28';
      ctx.lineWidth = 1;
      for (const offset of [-0.28, 0, 0.28]) {
        const y = midY + height * offset;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      const SAMPLES = 96;
      const maxAmp = Math.max(6, height * 0.34 * cfg.sensitivity);

      const drawWave = (
        gain: number,
        freqA: number,
        freqB: number,
        phaseShift: number,
        strokeColor: string,
        fillColor: string,
        invertDir: number,
      ) => {
        const pts: { x: number; y: number }[] = [];
        for (let i = 0; i <= SAMPLES; i++) {
          const u = i / SAMPLES;
          const x = u * width;
          const windowEnv = Math.sin(Math.PI * u);
          const wave =
            Math.sin(u * Math.PI * freqA + phase * freqA * 0.45 + phaseShift) * 0.62 +
            Math.cos(u * Math.PI * freqB - phase * freqB * 0.32) * 0.38;
          const rawY = midY + invertDir * wave * windowEnv * maxAmp * gain;
          const y = Number.isFinite(rawY) ? rawY : midY;
          pts.push({ x, y });
        }

        if (pts.length < 2) return;

        ctx.beginPath();
        ctx.moveTo(0, midY);
        for (let i = 0; i < pts.length; i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.lineTo(width, midY);
        ctx.closePath();
        ctx.fillStyle = fillColor;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          const prev = pts[i - 1];
          const cur = pts[i];
          const cx = (prev.x + cur.x) / 2;
          ctx.bezierCurveTo(cx, prev.y, cx, cur.y, cur.x, cur.y);
        }
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 2;
        ctx.stroke();
      };

      // User waveform (sky cyan #38BDF8)
      const effectiveUserGain = cfg.muted ? 0.04 : userGain;
      drawWave(
        effectiveUserGain,
        4.2,
        7.5,
        0,
        cfg.muted ? '#475569' : '#38BDF8',
        cfg.muted ? 'rgba(71, 85, 105, 0.08)' : 'rgba(56, 189, 248, 0.16)',
        -1,
      );

      // Agent waveform (accentColor)
      drawWave(
        agentGain,
        3.4,
        6.2,
        1.4,
        `rgb(${r}, ${g}, ${b})`,
        `rgba(${r}, ${g}, ${b}, 0.18)`,
        1,
      );

      // Thinking carrier packet when in thinking state
      if (cfg.dockState === 'thinking') {
        const scanU = reduced ? 0.5 : (Math.sin(phase * 1.4) + 1) * 0.5;
        const scanX = Math.max(12, Math.min(width - 12, scanU * width));
        const grad = ctx.createRadialGradient(scanX, midY, 1, scanX, midY, 26);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.85)`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(scanX, midY, 26, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const reduced = Boolean(mq?.matches);
      const cfg = configRef.current;

      const targetUser =
        cfg.muted
          ? 0.04
          : cfg.dockState === 'listening'
            ? 0.92 + bargeImpulseRef.current * 0.35
            : cfg.dockState === 'thinking'
              ? 0.24
              : 0.18;
      const targetAgent =
        cfg.dockState === 'speaking'
          ? 0.95
          : cfg.dockState === 'thinking'
            ? 0.34
            : 0.14;

      if (reduced) {
        userGain = targetUser;
        agentGain = targetAgent;
        phase = 0.85;
        bargeImpulseRef.current = 0;
        drawDualWaves(true);
        return;
      }

      const blend = 1 - Math.exp(-8 * dt);
      userGain += (targetUser - userGain) * blend;
      agentGain += (targetAgent - agentGain) * blend;
      bargeImpulseRef.current = Math.max(0, bargeImpulseRef.current - dt * 2.4);

      const rate =
        cfg.dockState === 'speaking' ? 3.8 : cfg.dockState === 'thinking' ? 2.6 : 2.9;
      phase += dt * rate;

      captionAccum += dt;
      if (captionAccum >= 4.2) {
        captionAccum = 0;
        setTurnIndex((prev) => (prev + 1) % CONVERSATION_SCRIPT.length);
      }

      drawDualWaves(false);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    const onReducedChange = () => {
      if (mq?.matches) {
        drawDualWaves(true);
      } else {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };
    redrawReducedRef.current = () => {
      if (!mq?.matches) return;
      const cfg = configRef.current;
      userGain = cfg.muted ? 0.04 : cfg.dockState === 'listening' ? 0.92 : cfg.dockState === 'thinking' ? 0.24 : 0.18;
      agentGain = cfg.dockState === 'speaking' ? 0.95 : cfg.dockState === 'thinking' ? 0.34 : 0.14;
      phase = 0.85;
      drawDualWaves(true);
    };
    mq?.addEventListener('change', onReducedChange);

    return () => {
      redrawReducedRef.current = null;
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      mq?.removeEventListener('change', onReducedChange);
    };
  }, []);

  useEffect(() => {
    redrawReducedRef.current?.();
  }, [dockState, muted, safeSensitivity, accentColor]);

  const handleStateSwitch = (next: VoiceDockState) => {
    setDockState(next);
    setInterruptedBanner(false);
    onStateChange?.(next);
  };

  const handleInterrupt = () => {
    bargeImpulseRef.current = 1.0;
    setMuted(false);
    setDockState('listening');
    setInterruptedBanner(true);
    setBargeCount((c) => c + 1);
    setTurnIndex(2);
    onStateChange?.('listening');
  };

  const rttColor = safeRtt <= 170 ? '#22C55E' : safeRtt <= 260 ? accentColor : '#F59E0B';
  const visibleTurns = [
    CONVERSATION_SCRIPT[(turnIndex - 1 + CONVERSATION_SCRIPT.length) % CONVERSATION_SCRIPT.length],
    CONVERSATION_SCRIPT[turnIndex % CONVERSATION_SCRIPT.length],
  ];

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Dock Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Radio className="h-3.5 w-3.5" strokeWidth={1.6} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Voice Conversation Dock
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-full border border-[#2A2F40] bg-[#161922] px-2 py-0.5 font-mono text-[10px] tabular-nums"
                style={{ color: rttColor }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: rttColor }}
                />
                {safeRtt} ms RTT
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Dual-wave User vs Agent visualizer · Mute or trigger Barge-in interrupt
            </p>
          </div>
        </div>

        {/* State Switcher Pills */}
        <div className="inline-flex rounded-md border border-[#2A2F40] bg-[#161922] p-0.5 font-mono text-[10.5px]">
          {STATE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = dockState === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleStateSwitch(opt.id)}
                className="inline-flex items-center gap-1 rounded px-2 py-1 transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? accentColor : 'transparent',
                  color: active ? '#FFFFFF' : '#9499A6',
                }}
              >
                <Icon className="h-3 w-3" strokeWidth={1.6} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dual-Wave Canvas 2D Visualizer */}
      <div className="border-b border-[#1E2230] bg-[#0A0B0E] px-4 py-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-[#38BDF8]">
              <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
              User {muted ? '(Muted)' : 'Mic'}
            </span>
            <span className="inline-flex items-center gap-1.5" style={{ color: accentColor }}>
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: accentColor }}
              />
              Agent Voice
            </span>
          </div>

          {interruptedBanner && (
            <span className="rounded border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-1.5 py-0.5 text-[9.5px] text-[#F59E0B] tabular-nums">
              Barge-in #{bargeCount} · Switched to Listening
            </span>
          )}
        </div>

        <div
          ref={containerRef}
          className="relative h-32 w-full overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E]"
        >
          <canvas ref={canvasRef} className="block h-full w-full" />
        </div>
      </div>

      {/* Live Transcript Captions + Dock Controls */}
      <div className="bg-[#0F1117] px-4 py-3">
        <div className="space-y-1.5 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3">
          <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-wider text-[#636875]">
            <span>Rolling Live Captions</span>
            <span className="tabular-nums">
              Turn {(turnIndex % CONVERSATION_SCRIPT.length) + 1}/{CONVERSATION_SCRIPT.length}
            </span>
          </div>

          {visibleTurns.map((turn, idx) => {
            const isLatest = idx === visibleTurns.length - 1;
            const speakerColor = turn.speaker === 'USER' ? '#38BDF8' : accentColor;
            return (
              <div
                key={`${turn.id}-${idx}`}
                className={`flex items-start gap-2 text-[12px] leading-relaxed ${
                  isLatest ? 'text-[#ECEEF2]' : 'text-[#636875]'
                }`}
              >
                <span
                  className="mt-0.5 shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold"
                  style={{
                    backgroundColor: `${speakerColor}20`,
                    color: speakerColor,
                  }}
                >
                  {turn.speaker}
                </span>
                <span>
                  {turn.text}
                  {isLatest && interruptedBanner && turn.speaker === 'USER' && (
                    <span className="ml-1.5 font-mono text-[10px] text-[#F59E0B]">
                      [barge-in]
                    </span>
                  )}
                </span>
              </div>
            );
          })}
        </div>

        {/* Call Action Controls */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border px-3 font-mono text-[11px] transition-colors cursor-pointer"
              style={{
                borderColor: muted ? '#EF4444' : '#2A2F40',
                backgroundColor: muted ? 'rgba(239, 68, 68, 0.16)' : '#161922',
                color: muted ? '#EF4444' : '#ECEEF2',
              }}
            >
              {muted ? (
                <MicOff className="h-3.5 w-3.5" strokeWidth={1.7} />
              ) : (
                <Mic className="h-3.5 w-3.5 text-[#38BDF8]" strokeWidth={1.7} />
              )}
              <span>{muted ? 'Unmute Mic' : 'Mute Mic'}</span>
            </button>

            <button
              type="button"
              onClick={handleInterrupt}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#F59E0B]/50 bg-[#F59E0B]/15 px-3 font-mono text-[11px] font-medium text-[#F59E0B] transition-colors hover:bg-[#F59E0B]/25 cursor-pointer"
            >
              <Hand className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>Interrupt (Barge-in)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setTurnIndex((prev) => (prev + 1) % CONVERSATION_SCRIPT.length)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <span>Next Caption</span>
          </button>
        </div>
      </div>
    </div>
  );
};
