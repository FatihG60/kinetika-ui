import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Cpu, RotateCcw, Zap } from 'lucide-react';

export type CircuitPresetId = 'half-adder' | 'xor-latch' | 'parity-check';
export type LogicGateKind = 'AND' | 'OR' | 'XOR' | 'NOT';

export interface CircuitLogicSandboxProps {
  /** Prebuilt logic circuit topology */
  preset?: CircuitPresetId;
  /** Animated current pulse speed along active HIGH wires (0.5 to 2.5) */
  pulseSpeed?: number;
  /** Displays compact live logic equation & pin readout bar */
  showTruthReadout?: boolean;
  /** Primary highlight color for active HIGH wires and gates */
  accentColor?: string;
  /** Incrementing key to reset switch states and reload preset */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface GateVisual {
  id: string;
  kind: LogicGateKind;
  x: number;
  y: number;
  active: boolean;
  label?: string;
}

interface WireVisual {
  id: string;
  d: string;
  active: boolean;
}

interface OutputVisual {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  active: boolean;
}

const PRESET_TABS: ReadonlyArray<{ id: CircuitPresetId; label: string }> = [
  { id: 'half-adder', label: 'Half Adder' },
  { id: 'xor-latch', label: 'XOR Latch' },
  { id: 'parity-check', label: 'Parity Check' },
];

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function renderGateShape(kind: LogicGateKind): React.ReactNode {
  if (kind === 'AND') {
    return <path d="M-24,-18 L-2,-18 A18,18 0 0,1 -2,18 L-24,18 Z" />;
  }
  if (kind === 'OR') {
    return (
      <path d="M-25,-18 Q-14,0 -25,18 L-6,18 Q12,18 24,0 Q12,-18 -6,-18 Z" />
    );
  }
  if (kind === 'XOR') {
    return (
      <>
        <path d="M-29,-18 Q-18,0 -29,18" fill="none" />
        <path d="M-23,-18 Q-12,0 -23,18 L-5,18 Q12,18 24,0 Q12,-18 -5,-18 Z" />
      </>
    );
  }
  // NOT gate
  return (
    <>
      <path d="M-20,-15 L14,0 L-20,15 Z" />
      <circle cx={19} cy={0} r={4.5} />
    </>
  );
}

export const CircuitLogicSandbox: React.FC<CircuitLogicSandboxProps> = ({
  preset = 'half-adder',
  pulseSpeed = 1.5,
  showTruthReadout = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [activePreset, setActivePreset] = useState<CircuitPresetId>(preset);
  const [inputA, setInputA] = useState<boolean>(true);
  const [inputB, setInputB] = useState<boolean>(false);
  const [inputC, setInputC] = useState<boolean>(false);
  const [latchQ, setLatchQ] = useState<boolean>(true);

  useEffect(() => {
    setActivePreset(preset);
    if (preset === 'half-adder') {
      setInputA(true);
      setInputB(true);
      setInputC(false);
    } else if (preset === 'xor-latch') {
      setInputA(true);
      setInputB(false);
      setInputC(false);
      setLatchQ(true);
    } else {
      setInputA(true);
      setInputB(false);
      setInputC(true);
    }
  }, [preset, replayKey]);

  const safeSpeed = clamp(finiteOr(pulseSpeed, 1.5), 0.5, 2.5);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const speedRef = useRef<number>(safeSpeed);
  speedRef.current = safeSpeed;

  const updateInputs = (nextA: boolean, nextB: boolean, nextC: boolean) => {
    setInputA(nextA);
    setInputB(nextB);
    setInputC(nextC);
    if (activePreset === 'xor-latch') {
      const xorDrive = nextA !== nextB;
      const nextQ = (xorDrive || latchQ) && !nextC;
      setLatchQ(nextQ);
    }
  };

  const handleSwitchPreset = (next: CircuitPresetId) => {
    setActivePreset(next);
    if (next === 'half-adder') {
      setInputA(true);
      setInputB(true);
      setInputC(false);
    } else if (next === 'xor-latch') {
      setInputA(true);
      setInputB(false);
      setInputC(false);
      setLatchQ(true);
    } else {
      setInputA(true);
      setInputB(false);
      setInputC(true);
    }
  };

  const handleReset = () => {
    setInputA(false);
    setInputB(false);
    setInputC(false);
    setLatchQ(false);
  };

  const circuit = useMemo(() => {
    const a = inputA;
    const b = inputB;
    const c = inputC;

    if (activePreset === 'half-adder') {
      const sum = a !== b;
      const carry = a && b;
      const invC = !c;

      const gates: GateVisual[] = [
        { id: 'g-xor', kind: 'XOR', x: 290, y: 84, active: sum, label: 'SUM' },
        { id: 'g-and', kind: 'AND', x: 290, y: 166, active: carry, label: 'CRY' },
        { id: 'g-not', kind: 'NOT', x: 290, y: 238, active: invC, label: 'AUX' },
      ];

      const wires: WireVisual[] = [
        { id: 'w-a-xor', d: 'M 94 72 L 195 72 L 266 72', active: a },
        { id: 'w-a-and', d: 'M 155 72 L 155 154 L 266 154', active: a },
        { id: 'w-b-xor', d: 'M 94 150 L 180 150 L 180 96 L 266 96', active: b },
        { id: 'w-b-and', d: 'M 180 150 L 180 178 L 266 178', active: b },
        { id: 'w-c-not', d: 'M 94 238 L 270 238', active: c },
        { id: 'w-sum-out', d: 'M 314 84 L 548 84', active: sum },
        { id: 'w-carry-out', d: 'M 312 166 L 548 166', active: carry },
        { id: 'w-inv-out', d: 'M 314 238 L 548 238', active: invC },
      ];

      const outputs: OutputVisual[] = [
        { id: 'o-sum', label: 'SUM', sublabel: 'A ^ B', x: 560, y: 84, active: sum },
        { id: 'o-cry', label: 'CARRY', sublabel: 'A & B', x: 560, y: 166, active: carry },
        { id: 'o-aux', label: '~C', sublabel: 'NOT C', x: 560, y: 238, active: invC },
      ];

      const equation = `SUM = ${a ? 1 : 0} ^ ${b ? 1 : 0} = ${sum ? 1 : 0}   ·   CARRY = ${a ? 1 : 0} & ${b ? 1 : 0} = ${carry ? 1 : 0}`;
      return {
        gates,
        wires,
        outputs,
        equation,
        switchLabels: ['A (BIT 0)', 'B (BIT 1)', 'C (AUX)'],
      };
    }

    if (activePreset === 'xor-latch') {
      const xorOut = a !== b;
      const notReset = !c;
      const orOut = xorOut || latchQ;
      const qOut = latchQ;

      const gates: GateVisual[] = [
        { id: 'g-xor', kind: 'XOR', x: 205, y: 92, active: xorOut, label: 'TRIG' },
        { id: 'g-not', kind: 'NOT', x: 205, y: 228, active: notReset, label: 'RST-N' },
        { id: 'g-or', kind: 'OR', x: 345, y: 112, active: orOut, label: 'HOLD' },
        { id: 'g-and', kind: 'AND', x: 472, y: 146, active: qOut, label: 'LATCH' },
      ];

      const wires: WireVisual[] = [
        { id: 'w-a-xor', d: 'M 94 72 L 138 72 L 138 80 L 180 80', active: a },
        { id: 'w-b-xor', d: 'M 94 150 L 146 150 L 146 104 L 180 104', active: b },
        { id: 'w-c-not', d: 'M 94 228 L 185 228', active: c },
        { id: 'w-xor-or', d: 'M 229 92 L 285 92 L 285 100 L 322 100', active: xorOut },
        { id: 'w-or-and', d: 'M 369 112 L 412 112 L 412 134 L 448 134', active: orOut },
        { id: 'w-not-and', d: 'M 229 228 L 412 228 L 412 158 L 448 158', active: notReset },
        { id: 'w-q-out', d: 'M 494 146 L 548 146', active: qOut },
        {
          id: 'w-q-fb',
          d: 'M 518 146 L 518 188 L 285 188 L 285 124 L 322 124',
          active: qOut,
        },
        { id: 'w-rst-out', d: 'M 412 228 L 548 228', active: notReset },
      ];

      const outputs: OutputVisual[] = [
        { id: 'o-q', label: 'Q', sublabel: 'MEM OUT', x: 560, y: 146, active: qOut },
        { id: 'o-arm', label: 'ARMED', sublabel: '!RESET', x: 560, y: 228, active: notReset },
      ];

      const equation = `Q = ((${a ? 1 : 0} ^ ${b ? 1 : 0}) | Q) & !${c ? 1 : 0} = ${qOut ? 1 : 0}   ·   PULSE C TO CLEAR`;
      return {
        gates,
        wires,
        outputs,
        equation,
        switchLabels: ['A (SET)', 'B (GATE)', 'C (CLR)'],
      };
    }

    // Parity Check preset
    const pAb = a !== b;
    const odd = pAb !== c;
    const even = !odd;

    const gates: GateVisual[] = [
      { id: 'g-xor1', kind: 'XOR', x: 225, y: 98, active: pAb, label: 'A^B' },
      { id: 'g-xor2', kind: 'XOR', x: 375, y: 128, active: odd, label: 'ODD' },
      { id: 'g-not', kind: 'NOT', x: 472, y: 214, active: even, label: 'EVEN' },
    ];

    const wires: WireVisual[] = [
      { id: 'w-a-x1', d: 'M 94 72 L 152 72 L 152 86 L 200 86', active: a },
      { id: 'w-b-x1', d: 'M 94 150 L 152 150 L 152 110 L 200 110', active: b },
      { id: 'w-x1-x2', d: 'M 249 98 L 308 98 L 308 116 L 350 116', active: pAb },
      { id: 'w-c-x2', d: 'M 94 228 L 296 228 L 296 140 L 350 140', active: c },
      { id: 'w-odd-out', d: 'M 399 128 L 548 128', active: odd },
      { id: 'w-odd-not', d: 'M 424 128 L 424 214 L 452 214', active: odd },
      { id: 'w-even-out', d: 'M 496 214 L 548 214', active: even },
    ];

    const outputs: OutputVisual[] = [
      { id: 'o-odd', label: 'ODD', sublabel: 'A^B^C', x: 560, y: 128, active: odd },
      { id: 'o-even', label: 'EVEN', sublabel: '!(A^B^C)', x: 560, y: 214, active: even },
    ];

    const onesCount = (a ? 1 : 0) + (b ? 1 : 0) + (c ? 1 : 0);
    const equation = `POPCOUNT = ${onesCount}   ·   ODD = ${odd ? 1 : 0}   ·   EVEN = ${even ? 1 : 0}`;
    return {
      gates,
      wires,
      outputs,
      equation,
      switchLabels: ['A (IN 0)', 'B (IN 1)', 'C (IN 2)'],
    };
  }, [activePreset, inputA, inputB, inputC, latchQ]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReducedMotion = Boolean(motionMq?.matches);

    let rafId = 0;
    let lastTime = performance.now();
    let offset = 0;

    const applyDashOffset = () => {
      const pulses = svg.querySelectorAll<SVGPathElement>('[data-pulse-wire="1"]');
      for (let i = 0; i < pulses.length; i += 1) {
        pulses[i].style.strokeDashoffset = `${-offset.toFixed(2)}`;
      }
    };

    const loop = (now: number) => {
      if (document.hidden || isReducedMotion) {
        rafId = 0;
        return;
      }
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
      lastTime = now;
      if (Number.isFinite(dt)) {
        offset = (offset + dt * 52 * speedRef.current) % 240;
        applyDashOffset();
      }
      rafId = window.requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (!isReducedMotion && !document.hidden && rafId === 0) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startLoop();
      }
    };

    const onMotionChange = () => {
      isReducedMotion = Boolean(motionMq?.matches);
      if (isReducedMotion) {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        offset = 0;
        applyDashOffset();
      } else {
        startLoop();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    motionMq?.addEventListener('change', onMotionChange);
    startLoop();

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionMq?.removeEventListener('change', onMotionChange);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [activePreset]);

  const inputs = [
    { key: 'A', label: circuit.switchLabels[0], value: inputA, y: 72, toggle: () => updateInputs(!inputA, inputB, inputC) },
    { key: 'B', label: circuit.switchLabels[1], value: inputB, y: 150, toggle: () => updateInputs(inputA, !inputB, inputC) },
    { key: 'C', label: circuit.switchLabels[2], value: inputC, y: 228, toggle: () => updateInputs(inputA, inputB, !inputC) },
  ];

  return (
    <div
      className={`w-full max-w-[680px] rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-2xl select-none overflow-hidden ${className}`}
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#161922]/90 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded border border-[#2A2F40] bg-[#0F1117]">
            <Cpu className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
          </span>
          <span className="text-[12.5px] font-semibold text-[#ECEEF2]">
            Digital Logic Workbench
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {PRESET_TABS.map((tab) => {
            const active = activePreset === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSwitchPreset(tab.id)}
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
            onClick={handleReset}
            aria-label="Reset all inputs to zero"
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#2A2F40] bg-[#0F1117] text-[#9499A6] transition-colors hover:border-[#3B82F6]/60 hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {/* SVG Schematic Canvas */}
      <div className="bg-[#0A0B0E] px-2 py-3">
        <svg
          ref={svgRef}
          viewBox="0 0 656 286"
          className="h-auto w-full"
          role="img"
          aria-label="Interactive digital logic circuit schematic"
        >
          {/* Subtle schematic dot/grid */}
          <defs>
            <pattern id="circuit-grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="10" cy="10" r="0.8" fill="#1E2230" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="656" height="286" fill="url(#circuit-grid)" />

          {/* Base Signal Wires */}
          {circuit.wires.map((wire) => (
            <g key={wire.id}>
              <path
                d={wire.d}
                fill="none"
                stroke={wire.active ? accentColor : '#252B3B'}
                strokeWidth={wire.active ? 2.4 : 1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={wire.active ? 0.55 : 0.9}
              />
              {wire.active && (
                <path
                  data-pulse-wire="1"
                  d={wire.d}
                  fill="none"
                  stroke="#93C5FD"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="7 17"
                  opacity={0.95}
                />
              )}
            </g>
          ))}

          {/* Clickable Input Switches (A / B / C) */}
          {inputs.map((sw) => (
            <g
              key={sw.key}
              role="button"
              tabIndex={0}
              aria-label={`Toggle switch ${sw.label}, currently ${sw.value ? 'HIGH' : 'LOW'}`}
              onClick={sw.toggle}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  sw.toggle();
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <rect
                x={16}
                y={sw.y - 22}
                width={78}
                height={44}
                rx={8}
                fill={sw.value ? '#142038' : '#13161F'}
                stroke={sw.value ? accentColor : '#2A2F40'}
                strokeWidth={1.5}
              />
              <circle
                cx={94}
                cy={sw.y}
                r={3.5}
                fill={sw.value ? accentColor : '#2A2F40'}
              />
              <text
                x={30}
                y={sw.y - 4}
                fill="#ECEEF2"
                fontSize={10.5}
                fontWeight={600}
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {sw.label}
              </text>
              <text
                x={30}
                y={sw.y + 12}
                fill={sw.value ? '#60A5FA' : '#636875'}
                fontSize={10}
                fontWeight={600}
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {sw.value ? 'HIGH 1' : 'LOW 0'}
              </text>
            </g>
          ))}

          {/* Logic Gates */}
          {circuit.gates.map((gate) => (
            <g
              key={gate.id}
              transform={`translate(${gate.x}, ${gate.y})`}
              fill={gate.active ? '#16233B' : '#13161F'}
              stroke={gate.active ? accentColor : '#3A4158'}
              strokeWidth={1.7}
              strokeLinejoin="round"
            >
              {renderGateShape(gate.kind)}
              <text
                x={gate.kind === 'NOT' ? -6 : -3}
                y={3.5}
                textAnchor="middle"
                fill={gate.active ? '#ECEEF2' : '#9499A6'}
                stroke="none"
                fontSize={9.5}
                fontWeight={700}
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {gate.kind}
              </text>
              {gate.label && (
                <text
                  x={0}
                  y={30}
                  textAnchor="middle"
                  fill="#636875"
                  stroke="none"
                  fontSize={8.5}
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {gate.label}
                </text>
              )}
            </g>
          ))}

          {/* Output Probes */}
          {circuit.outputs.map((out) => (
            <g key={out.id} transform={`translate(${out.x}, ${out.y})`}>
              <circle cx={-12} cy={0} r={3.5} fill={out.active ? '#22C55E' : '#2A2F40'} />
              <rect
                x={-8}
                y={-20}
                width={84}
                height={40}
                rx={8}
                fill={out.active ? 'rgba(34, 197, 94, 0.14)' : '#13161F'}
                stroke={out.active ? '#22C55E' : '#2A2F40'}
                strokeWidth={1.5}
              />
              <circle
                cx={8}
                cy={0}
                r={5}
                fill={out.active ? '#22C55E' : '#1E2230'}
              />
              <text
                x={20}
                y={-3}
                fill="#ECEEF2"
                fontSize={10.5}
                fontWeight={700}
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {out.label}
              </text>
              <text
                x={20}
                y={11}
                fill={out.active ? '#22C55E' : '#636875'}
                fontSize={9}
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {out.sublabel}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* Truth Readout Footer */}
      {showTruthReadout && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#161922]/70 px-4 py-2 font-mono text-[11px] text-[#9499A6]">
          <div className="flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
            <span>{circuit.equation}</span>
          </div>
          <span className="text-[10px] text-[#636875]">CLICK A / B / C PADS TO TOGGLE</span>
        </div>
      )}
    </div>
  );
};
