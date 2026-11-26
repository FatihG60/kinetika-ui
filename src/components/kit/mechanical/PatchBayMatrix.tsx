import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Cable, RotateCcw, Trash2 } from 'lucide-react';

export type OutputJackId = 'LFO' | 'VCO' | 'NOISE' | 'ENV';
export type InputJackId = 'PITCH' | 'CUTOFF' | 'AMP' | 'PAN';
export type PatchPresetId = 'harmonic' | 'filter-sweep' | 'chaos-drift';

export interface PatchCable {
  source: OutputJackId;
  target: InputJackId;
}

export interface PatchBayMatrixProps {
  /** Initial Eurorack patch cord routing preset */
  presetPatch?: PatchPresetId;
  /** Gravity sag tension controlling Bezier cable droop in pixels */
  cableSag?: number;
  /** Master modulation clock rate multiplier */
  modSpeed?: number;
  /** Primary highlight color for armed jacks and waveform core */
  accentColor?: string;
  /** Incrementing key that restores the active preset cable routing */
  replayKey?: number;
  /** Optional utility classes applied to the outer Eurorack module */
  className?: string;
}

interface JackMeta<T extends string> {
  id: T;
  x: number;
  y: number;
  subLabel: string;
  color: string;
}

const OUTPUT_JACKS: JackMeta<OutputJackId>[] = [
  { id: 'LFO', x: 96, y: 120, subLabel: '0.8 HZ SINE', color: '#3B82F6' },
  { id: 'VCO', x: 232, y: 120, subLabel: 'FM TRIANGLE', color: '#60A5FA' },
  { id: 'NOISE', x: 368, y: 120, subLabel: 'S&H STEPPED', color: '#F59E0B' },
  { id: 'ENV', x: 504, y: 120, subLabel: 'AD PULSE', color: '#22C55E' },
];

const INPUT_JACKS: JackMeta<InputJackId>[] = [
  { id: 'PITCH', x: 96, y: 222, subLabel: '1V / OCT', color: '#ECEEF2' },
  { id: 'CUTOFF', x: 232, y: 222, subLabel: 'LPF RES', color: '#ECEEF2' },
  { id: 'AMP', x: 368, y: 222, subLabel: 'VCA GAIN', color: '#ECEEF2' },
  { id: 'PAN', x: 504, y: 222, subLabel: 'STEREO CV', color: '#ECEEF2' },
];

const PRESET_ROUTINGS: Record<PatchPresetId, { label: string; cables: PatchCable[] }> = {
  harmonic: {
    label: 'Lead FM',
    cables: [
      { source: 'LFO', target: 'PITCH' },
      { source: 'ENV', target: 'CUTOFF' },
    ],
  },
  'filter-sweep': {
    label: 'Wobble LPF',
    cables: [
      { source: 'LFO', target: 'CUTOFF' },
      { source: 'VCO', target: 'AMP' },
      { source: 'ENV', target: 'PAN' },
    ],
  },
  'chaos-drift': {
    label: 'Chaos S&H',
    cables: [
      { source: 'NOISE', target: 'PITCH' },
      { source: 'VCO', target: 'CUTOFF' },
      { source: 'NOISE', target: 'PAN' },
    ],
  },
};

function hexPolygonPoints(cx: number, cy: number, r: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    return `${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`;
  }).join(' ');
}

function sampleSourceVoltage(source: OutputJackId, t: number): number {
  if (source === 'LFO') {
    return Math.sin(t * 2.1);
  }
  if (source === 'VCO') {
    return Math.sin(t * 14.0) * 0.75 + Math.sin(t * 28.0) * 0.25;
  }
  if (source === 'NOISE') {
    const step = Math.floor(t * 4.5);
    const hash = Math.sin(step * 12.9898) * 43758.5453;
    return (hash - Math.floor(hash)) * 2 - 1;
  }
  // ENV: snappy periodic attack-decay pulse
  const cycle = (t * 1.15) % 1;
  if (cycle < 0.08) return cycle / 0.08;
  return Math.exp(-(cycle - 0.08) * 5.2);
}

export const PatchBayMatrix: React.FC<PatchBayMatrixProps> = ({
  presetPatch = 'harmonic',
  cableSag = 60,
  modSpeed = 1.0,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeSag = Number.isFinite(cableSag) ? Math.max(15, Math.min(120, cableSag)) : 60;
  const safeSpeed = Number.isFinite(modSpeed) ? Math.max(0.3, Math.min(3.0, modSpeed)) : 1.0;

  const [cables, setCables] = useState<PatchCable[]>(() => PRESET_ROUTINGS[presetPatch].cables);
  const [armedSource, setArmedSource] = useState<OutputJackId | null>(null);
  const [activePreset, setActivePreset] = useState<PatchPresetId>(presetPatch);

  const wavePathRef = useRef<SVGPathElement | null>(null);
  const carrierPathRef = useRef<SVGPathElement | null>(null);
  const meterRefs = useRef<Record<InputJackId, HTMLDivElement | null>>({
    PITCH: null,
    CUTOFF: null,
    AMP: null,
    PAN: null,
  });
  const cablesRef = useRef<PatchCable[]>(cables);
  const speedRef = useRef<number>(safeSpeed);
  const phaseRef = useRef<number>(0);

  useEffect(() => {
    cablesRef.current = cables;
  }, [cables]);

  useEffect(() => {
    speedRef.current = safeSpeed;
  }, [safeSpeed]);

  useEffect(() => {
    setActivePreset(presetPatch);
    setCables(PRESET_ROUTINGS[presetPatch].cables);
    setArmedSource(null);
  }, [presetPatch]);

  const prevReplayRef = useRef<number>(replayKey);
  useEffect(() => {
    if (replayKey !== prevReplayRef.current) {
      prevReplayRef.current = replayKey;
      setCables(PRESET_ROUTINGS[activePreset].cables);
      setArmedSource(null);
      phaseRef.current = 0;
    }
  }, [replayKey, activePreset]);

  // Live SVG Modulation Oscilloscope & CV Meter Driver
  useEffect(() => {
    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const drawWave = (tBase: number) => {
      const routing = cablesRef.current;
      const map: Partial<Record<InputJackId, OutputJackId>> = {};
      for (const c of routing) {
        map[c.target] = c.source;
      }

      // Compute instantaneous CV values for each input meter
      const instCv: Record<InputJackId, number> = {
        PITCH: map.PITCH ? sampleSourceVoltage(map.PITCH, tBase) : 0,
        CUTOFF: map.CUTOFF ? sampleSourceVoltage(map.CUTOFF, tBase) : 0,
        AMP: map.AMP ? sampleSourceVoltage(map.AMP, tBase) : 0,
        PAN: map.PAN ? sampleSourceVoltage(map.PAN, tBase) : 0,
      };

      (Object.keys(instCv) as InputJackId[]).forEach((id) => {
        const el = meterRefs.current[id];
        if (el) {
          const pct = map[id] ? Math.round(((instCv[id] + 1) * 0.5) * 100) : 8;
          el.style.width = `${Math.max(4, Math.min(100, pct))}%`;
        }
      });

      // Build live SVG modulation wave across x = 28..572, center y = 48
      const xStart = 28;
      const xWidth = 544;
      const yMid = 48;
      const samples = 96;
      const modPoints: string[] = [];
      const refPoints: string[] = [];

      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const x = xStart + u * xWidth;
        const sampleT = tBase + u * 2.2;

        const pitchMod = map.PITCH ? sampleSourceVoltage(map.PITCH, sampleT) : 0;
        const cutoffMod = map.CUTOFF ? sampleSourceVoltage(map.CUTOFF, sampleT) : 0;
        const ampMod = map.AMP ? sampleSourceVoltage(map.AMP, sampleT) : 0;
        const panMod = map.PAN ? sampleSourceVoltage(map.PAN, sampleT) : 0;

        const baseFreq = 3.2 + pitchMod * 2.1;
        const ampScale = map.AMP ? 0.55 + ampMod * 0.42 : 0.78;
        const harm = map.CUTOFF ? Math.max(0, cutoffMod) * 0.35 : 0.1;

        const carrier =
          Math.sin(u * Math.PI * 2 * baseFreq + tBase * 4.5) +
          harm * Math.sin(u * Math.PI * 4 * baseFreq + tBase * 7.2) +
          panMod * 0.14 * Math.cos(u * Math.PI * 3);

        const y = yMid - carrier * 19 * ampScale;
        const yRef = yMid - Math.sin(u * Math.PI * 2 * 3.2 + tBase * 4.5) * 14;

        modPoints.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
        refPoints.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${yRef.toFixed(1)}`);
      }

      if (wavePathRef.current) {
        wavePathRef.current.setAttribute('d', modPoints.join(' '));
      }
      if (carrierPathRef.current) {
        carrierPathRef.current.setAttribute('d', refPoints.join(' '));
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

      const reduced = Boolean(reducedMotionMq?.matches);
      if (!reduced) {
        phaseRef.current += dt * speedRef.current;
      }
      drawWave(phaseRef.current);

      rafId = window.requestAnimationFrame(tick);
    };

    drawWave(0);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const handleOutputClick = useCallback((id: OutputJackId) => {
    setArmedSource((prev) => (prev === id ? null : id));
  }, []);

  const handleInputClick = useCallback(
    (targetId: InputJackId) => {
      if (armedSource) {
        setCables((prev) => {
          const withoutTarget = prev.filter((c) => c.target !== targetId);
          return [...withoutTarget, { source: armedSource, target: targetId }];
        });
        setArmedSource(null);
      } else {
        // Clicking an occupied input unplugs its patch cord
        setCables((prev) => prev.filter((c) => c.target !== targetId));
      }
    },
    [armedSource]
  );

  const handleSelectPreset = (presetId: PatchPresetId) => {
    setActivePreset(presetId);
    setCables(PRESET_ROUTINGS[presetId].cables);
    setArmedSource(null);
  };

  const outputById = useMemo(
    () =>
      Object.fromEntries(OUTPUT_JACKS.map((j) => [j.id, j])) as Record<
        OutputJackId,
        JackMeta<OutputJackId>
      >,
    []
  );

  const inputById = useMemo(
    () =>
      Object.fromEntries(INPUT_JACKS.map((j) => [j.id, j])) as Record<
        InputJackId,
        JackMeta<InputJackId>
      >,
    []
  );

  return (
    <div
      className={`w-full max-w-[660px] mx-auto rounded-xl border border-[#2A2F40] bg-[#0F1117] shadow-2xl overflow-hidden select-none ${className}`}
    >
      {/* Eurorack Faceplate Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#131620] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Cable className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.75} />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[#ECEEF2] uppercase">
            Eurorack CV Patch Matrix // 28HP
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {(Object.keys(PRESET_ROUTINGS) as PatchPresetId[]).map((pid) => {
            const active = activePreset === pid;
            return (
              <button
                key={pid}
                type="button"
                onClick={() => handleSelectPreset(pid)}
                className={`rounded px-2 py-1 font-mono text-[10px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border border-[#3B82F6]/60 bg-[#192338] text-[#ECEEF2]'
                    : 'border border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                {PRESET_ROUTINGS[pid].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive SVG Rack Bay + Live Waveform Scope */}
      <div className="bg-[#0A0B0E] p-3 sm:p-4">
        <svg
          viewBox="0 0 600 264"
          className="w-full h-auto overflow-visible"
          role="group"
          aria-label="Modular synthesizer patch bay"
        >
          {/* Rack Mounting Screws */}
          {[
            [14, 12],
            [586, 12],
            [14, 252],
            [586, 252],
          ].map(([sx, sy], idx) => (
            <g key={`screw-${idx}`}>
              <circle cx={sx} cy={sy} r="4.5" fill="#1C202E" stroke="#363D52" strokeWidth="1" />
              <line x1={sx - 2.5} y1={sy - 1.5} x2={sx + 2.5} y2={sy + 1.5} stroke="#0B0D13" strokeWidth="1.2" />
            </g>
          ))}

          {/* Live Mini OLED Modulation Waveform Screen */}
          <rect
            x="22"
            y="14"
            width="556"
            height="68"
            rx="6"
            fill="#07090D"
            stroke="#262C3D"
            strokeWidth="1.4"
          />
          <line x1="28" y1="48" x2="572" y2="48" stroke="#181D2B" strokeDasharray="3 3" strokeWidth="1" />
          <text x="34" y="27" fill="#636875" fontSize="8" fontFamily="var(--font-mono)">
            MODULATION WAVEFORM ({cables.length} PATCHED)
          </text>
          <text x="566" y="27" textAnchor="end" fill="#9499A6" fontSize="8" fontFamily="var(--font-mono)">
            {armedSource ? `ARMED: ${armedSource} -> SELECT INPUT` : 'CLICK OUTPUT THEN INPUT TO PATCH'}
          </text>

          {/* Reference Unmodulated Carrier Trace */}
          <path
            ref={carrierPathRef}
            d="M 28 48 L 572 48"
            fill="none"
            stroke="#22283A"
            strokeWidth="1.2"
          />

          {/* Live Composite Modulated Waveform */}
          <path
            ref={wavePathRef}
            d="M 28 48 L 572 48"
            fill="none"
            stroke={accentColor}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Section Dividers */}
          <text x="26" y="99" fill="#636875" fontSize="8.5" fontWeight="600" fontFamily="var(--font-mono)">
            CV / AUDIO OUTPUTS
          </text>
          <text x="26" y="196" fill="#636875" fontSize="8.5" fontWeight="600" fontFamily="var(--font-mono)">
            MODULATION INPUTS
          </text>

          {/* Output Jacks */}
          {OUTPUT_JACKS.map((jack) => {
            const isArmed = armedSource === jack.id;
            const isConnected = cables.some((c) => c.source === jack.id);
            return (
              <g
                key={jack.id}
                onClick={() => handleOutputClick(jack.id)}
                className="cursor-pointer"
                role="button"
                aria-label={`Select ${jack.id} output jack`}
              >
                <rect
                  x={jack.x - 42}
                  y={jack.y - 18}
                  width="84"
                  height="64"
                  rx="6"
                  fill="#10131C"
                  stroke={isArmed ? accentColor : isConnected ? jack.color : '#222838'}
                  strokeWidth={isArmed ? 1.8 : 1.1}
                />
                <text
                  x={jack.x}
                  y={jack.y - 4}
                  textAnchor="middle"
                  fill="#ECEEF2"
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="var(--font-mono)"
                >
                  {jack.id}
                </text>
                <text
                  x={jack.x}
                  y={jack.y + 39}
                  textAnchor="middle"
                  fill="#636875"
                  fontSize="7"
                  fontFamily="var(--font-mono)"
                >
                  {jack.subLabel}
                </text>
                {/* Hex Nut & Socket */}
                <polygon
                  points={hexPolygonPoints(jack.x, jack.y + 16, 15)}
                  fill="#262C3D"
                  stroke={isArmed ? accentColor : '#454F6B'}
                  strokeWidth="1.2"
                />
                <circle cx={jack.x} cy={jack.y + 16} r="9.5" fill="#141824" stroke="#5D6785" strokeWidth="1" />
                <circle cx={jack.x} cy={jack.y + 16} r="5.5" fill="#050608" />
                <circle
                  cx={jack.x + 28}
                  cy={jack.y - 6}
                  r="2.6"
                  fill={isArmed || isConnected ? jack.color : '#262C3D'}
                />
              </g>
            );
          })}

          {/* Input Jacks */}
          {INPUT_JACKS.map((jack) => {
            const connectedCable = cables.find((c) => c.target === jack.id);
            const cableColor = connectedCable ? outputById[connectedCable.source].color : undefined;
            return (
              <g
                key={jack.id}
                onClick={() => handleInputClick(jack.id)}
                className="cursor-pointer"
                role="button"
                aria-label={
                  connectedCable
                    ? `Unplug ${connectedCable.source} from ${jack.id}`
                    : `Patch to ${jack.id} input`
                }
              >
                <rect
                  x={jack.x - 42}
                  y={jack.y - 18}
                  width="84"
                  height="56"
                  rx="6"
                  fill="#10131C"
                  stroke={armedSource ? accentColor : cableColor ?? '#222838'}
                  strokeDasharray={armedSource ? '3 2' : undefined}
                  strokeWidth={armedSource ? 1.5 : 1.1}
                />
                <text
                  x={jack.x}
                  y={jack.y - 4}
                  textAnchor="middle"
                  fill="#ECEEF2"
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="var(--font-mono)"
                >
                  {jack.id}
                </text>
                <text
                  x={jack.x}
                  y={jack.y + 32}
                  textAnchor="middle"
                  fill="#636875"
                  fontSize="7"
                  fontFamily="var(--font-mono)"
                >
                  {jack.subLabel}
                </text>
                <polygon
                  points={hexPolygonPoints(jack.x, jack.y + 12, 14)}
                  fill="#262C3D"
                  stroke={cableColor ?? '#454F6B'}
                  strokeWidth="1.2"
                />
                <circle cx={jack.x} cy={jack.y + 12} r="9" fill="#141824" stroke="#5D6785" strokeWidth="1" />
                <circle cx={jack.x} cy={jack.y + 12} r="5.2" fill="#050608" />
              </g>
            );
          })}

          {/* Sagged Gravity-Curved Bezier Patch Cables (Rendered On Top) */}
          {cables.map((cable) => {
            const src = outputById[cable.source];
            const dst = inputById[cable.target];
            const x1 = src.x;
            const y1 = src.y + 16;
            const x2 = dst.x;
            const y2 = dst.y + 12;
            const spanFactor = Math.abs(x2 - x1) / 408;
            const droop = safeSag * (0.65 + 0.45 * spanFactor);
            const pathD = `M ${x1} ${y1} C ${x1} ${(y1 + droop).toFixed(1)}, ${x2} ${(
              y2 +
              droop * 0.85
            ).toFixed(1)}, ${x2} ${y2}`;

            return (
              <g
                key={`${cable.source}->${cable.target}`}
                onClick={() => handleInputClick(cable.target)}
                className="cursor-pointer"
              >
                {/* Drop Shadow under Cord */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="rgba(0,0,0,0.6)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  transform="translate(0, 4)"
                />
                {/* Braided Colored Cord */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={src.color}
                  strokeWidth="5.2"
                  strokeLinecap="round"
                  opacity="0.92"
                />
                {/* Specular Ridge */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                {/* Barrel Plugs at Both Jacks */}
                <circle cx={x1} cy={y1} r="7.5" fill="#181C26" stroke={src.color} strokeWidth="2.2" />
                <circle cx={x2} cy={y2} r="7.5" fill="#181C26" stroke={src.color} strokeWidth="2.2" />
              </g>
            );
          })}
        </svg>

        {/* Live CV Meter Strip per Input */}
        <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {INPUT_JACKS.map((inp) => {
            const patched = cables.find((c) => c.target === inp.id);
            const barColor = patched ? outputById[patched.source].color : '#2A2F40';
            return (
              <div
                key={`meter-${inp.id}`}
                className="rounded border border-[#1E2230] bg-[#0F1117] px-2.5 py-1.5"
              >
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="text-[#9499A6]">{inp.id}</span>
                  <span style={{ color: patched ? barColor : '#636875' }}>
                    {patched ? patched.source : 'UNPATCHED'}
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#07090D]">
                  <div
                    ref={(el) => {
                      meterRefs.current[inp.id] = el;
                    }}
                    className="h-full rounded-full transition-[background-color] duration-150"
                    style={{ width: '8%', backgroundColor: barColor }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Patch Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0F1117] px-4 py-2.5">
        <div className="font-mono text-[10.5px] text-[#9499A6]">
          {armedSource
            ? `Routing ${armedSource} -> click any Input jack to connect`
            : 'Click Output then Input to patch · Click cable or Input to unplug'}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleSelectPreset(activePreset)}
            className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] font-medium text-[#ECEEF2] hover:bg-[#1E2230] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
            <span>Restore</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCables([]);
              setArmedSource(null);
            }}
            className="inline-flex h-7 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] font-medium text-[#ECEEF2] hover:bg-[#1E2230] cursor-pointer"
          >
            <Trash2 className="h-3 w-3 text-[#9499A6]" strokeWidth={1.75} />
            <span>Clear</span>
          </button>
        </div>
      </div>
    </div>
  );
};
