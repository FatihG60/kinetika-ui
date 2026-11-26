import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, Copy, Lock, Palette } from 'lucide-react';

export type HarmonyMode = 'complementary' | 'triadic' | 'analogous' | 'split-complementary';

export interface ColorHarmonyWheelProps {
  /** Geometric color wheel harmony rule locking secondary angles */
  harmony?: HarmonyMode;
  /** Primary hue angle on the 0-360 degree chromatic circle */
  baseHue?: number;
  /** Saturation percentage from center (desaturated) to rim (vivid) */
  saturation?: number;
  /** HSL lightness percentage evaluated across all harmony swatches */
  lightness?: number;
  /** Angular spread in degrees for analogous and split-complementary locks */
  spreadDeg?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface HarmonyMeta {
  id: HarmonyMode;
  label: string;
  shortLabel: string;
}

const HARMONY_MODES: HarmonyMeta[] = [
  { id: 'complementary', label: 'Complementary', shortLabel: 'Comp 180' },
  { id: 'triadic', label: 'Triadic', shortLabel: 'Tri 120' },
  { id: 'analogous', label: 'Analogous', shortLabel: 'Analog' },
  { id: 'split-complementary', label: 'Split-Comp', shortLabel: 'Split' },
];

const SVG_SIZE = 264;
const CENTER = SVG_SIZE / 2;
const WHEEL_R = 96;
const SLICE_COUNT = 72;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function normalizeHue(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function hslToRgb(hDeg: number, sPct: number, lPct: number): { r: number; g: number; b: number } {
  const h = normalizeHue(hDeg) / 360;
  const s = clamp(sPct, 0, 100) / 100;
  const l = clamp(lPct, 0, 100) / 100;

  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }

  const hue2rgb = (p: number, q: number, tInput: number) => {
    let t = tInput;
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return {
    r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, h) * 255),
    b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function relativeLuminance(r: number, g: number, b: number): number {
  const lin = (channel: number) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrastRatio(lumA: number, lumB: number): number {
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

function wcagLevel(ratio: number): { label: string; pass: boolean; tier: 'aaa' | 'aa' | 'lg' | 'fail' } {
  if (ratio >= 7.0) return { label: 'AAA', pass: true, tier: 'aaa' };
  if (ratio >= 4.5) return { label: 'AA', pass: true, tier: 'aa' };
  if (ratio >= 3.0) return { label: 'AA-Lg', pass: true, tier: 'lg' };
  return { label: 'FAIL', pass: false, tier: 'fail' };
}

const LUM_DARK_BG = relativeLuminance(10, 11, 14); // #0A0B0E
const LUM_LIGHT_FG = relativeLuminance(236, 238, 242); // #ECEEF2

function wedgePath(cx: number, cy: number, r: number, a0Deg: number, a1Deg: number): string {
  const rad0 = ((a0Deg - 90) * Math.PI) / 180;
  const rad1 = ((a1Deg - 90) * Math.PI) / 180;
  const x0 = cx + Math.cos(rad0) * r;
  const y0 = cy + Math.sin(rad0) * r;
  const x1 = cx + Math.cos(rad1) * r;
  const y1 = cy + Math.sin(rad1) * r;
  return `M ${cx} ${cy} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 0 1 ${x1.toFixed(
    2,
  )} ${y1.toFixed(2)} Z`;
}

function polarToSvg(hueDeg: number, satPct: number): { x: number; y: number } {
  const rad = ((hueDeg - 90) * Math.PI) / 180;
  const r = (clamp(satPct, 0, 100) / 100) * WHEEL_R;
  return {
    x: CENTER + Math.cos(rad) * r,
    y: CENTER + Math.sin(rad) * r,
  };
}

export const ColorHarmonyWheel: React.FC<ColorHarmonyWheelProps> = ({
  harmony = 'triadic',
  baseHue = 217,
  saturation = 85,
  lightness = 60,
  spreadDeg = 30,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const satGradId = `harmony-sat-${uid}`;
  const clipId = `harmony-clip-${uid}`;

  const safeHarmony: HarmonyMode = HARMONY_MODES.some((m) => m.id === harmony) ? harmony : 'triadic';
  const [activeHarmony, setActiveHarmony] = useState<HarmonyMode>(safeHarmony);
  const [hue, setHue] = useState<number>(() => Math.round(normalizeHue(finiteOr(baseHue, 217))));
  const [sat, setSat] = useState<number>(() => Math.round(clamp(finiteOr(saturation, 85), 20, 100)));
  const [light, setLight] = useState<number>(() => Math.round(clamp(finiteOr(lightness, 60), 25, 80)));
  const [spread, setSpread] = useState<number>(() => Math.round(clamp(finiteOr(spreadDeg, 30), 15, 60)));
  const [dragging, setDragging] = useState<boolean>(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragActiveRef = useRef<boolean>(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setActiveHarmony(safeHarmony);
  }, [safeHarmony]);

  useEffect(() => {
    setHue(Math.round(normalizeHue(finiteOr(baseHue, 217))));
  }, [baseHue]);

  useEffect(() => {
    setSat(Math.round(clamp(finiteOr(saturation, 85), 20, 100)));
  }, [saturation]);

  useEffect(() => {
    setLight(Math.round(clamp(finiteOr(lightness, 60), 25, 80)));
  }, [lightness]);

  useEffect(() => {
    setSpread(Math.round(clamp(finiteOr(spreadDeg, 30), 15, 60)));
  }, [spreadDeg]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const wheelSlices = useMemo(() => {
    const step = 360 / SLICE_COUNT;
    return Array.from({ length: SLICE_COUNT }, (_, i) => {
      const a0 = i * step;
      const a1 = a0 + step + 0.6;
      const midHue = a0 + step * 0.5;
      return {
        key: i,
        d: wedgePath(CENTER, CENTER, WHEEL_R, a0, a1),
        fill: `hsl(${midHue.toFixed(1)} 100% ${light}%)`,
      };
    });
  }, [light]);

  const swatches = useMemo(() => {
    let roles: Array<{ role: string; hue: number; isPrimary: boolean }> = [];
    if (activeHarmony === 'complementary') {
      roles = [
        { role: 'Primary', hue, isPrimary: true },
        { role: 'Complement', hue: normalizeHue(hue + 180), isPrimary: false },
      ];
    } else if (activeHarmony === 'triadic') {
      roles = [
        { role: 'Primary', hue, isPrimary: true },
        { role: 'Triad +120', hue: normalizeHue(hue + 120), isPrimary: false },
        { role: 'Triad +240', hue: normalizeHue(hue + 240), isPrimary: false },
      ];
    } else if (activeHarmony === 'analogous') {
      roles = [
        { role: 'Primary', hue, isPrimary: true },
        { role: `Analog -${spread}`, hue: normalizeHue(hue - spread), isPrimary: false },
        { role: `Analog +${spread}`, hue: normalizeHue(hue + spread), isPrimary: false },
      ];
    } else {
      roles = [
        { role: 'Primary', hue, isPrimary: true },
        { role: `Split -${spread}`, hue: normalizeHue(hue + 180 - spread), isPrimary: false },
        { role: `Split +${spread}`, hue: normalizeHue(hue + 180 + spread), isPrimary: false },
      ];
    }

    return roles.map((item) => {
      const rgb = hslToRgb(item.hue, sat, light);
      const hex = rgbToHex(rgb.r, rgb.g, rgb.b);
      const lum = relativeLuminance(rgb.r, rgb.g, rgb.b);
      const crDark = contrastRatio(lum, LUM_DARK_BG);
      const crLight = contrastRatio(lum, LUM_LIGHT_FG);
      const pos = polarToSvg(item.hue, sat);
      return {
        ...item,
        hex,
        pos,
        crDark,
        crLight,
        badgeDark: wcagLevel(crDark),
        badgeLight: wcagLevel(crLight),
      };
    });
  }, [activeHarmony, hue, sat, light, spread]);

  const primaryHex = swatches[0]?.hex ?? '#3B82F6';

  const updateWheelFromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const sx = ((clientX - rect.left) / rect.width) * SVG_SIZE;
    const sy = ((clientY - rect.top) / rect.height) * SVG_SIZE;
    const dx = sx - CENTER;
    const dy = sy - CENTER;

    const angleRad = Math.atan2(dy, dx);
    const deg = normalizeHue((angleRad * 180) / Math.PI + 90);
    const dist = Math.hypot(dx, dy);
    const nextSat = clamp(Math.round((dist / WHEEL_R) * 100), 20, 100);

    setHue(Math.round(deg));
    setSat(nextSat);
  };

  const handleWheelPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragActiveRef.current = true;
    setDragging(true);
    updateWheelFromPointer(e.clientX, e.clientY);
  };

  const handleWheelPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragActiveRef.current) return;
    updateWheelFromPointer(e.clientX, e.clientY);
  };

  const handleWheelPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragActiveRef.current = false;
    setDragging(false);
  };

  const handleCopySwatch = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedHex(null), 1400);
    } catch {
      // Clipboard unavailable
    }
  };

  const polyPoints = swatches.map((s) => `${s.pos.x.toFixed(1)},${s.pos.y.toFixed(1)}`).join(' ');
  const degreeTicks = [0, 60, 120, 180, 240, 300];

  const badgeTone = (tier: 'aaa' | 'aa' | 'lg' | 'fail') => {
    if (tier === 'aaa') return 'border-[#22C55E]/50 bg-[#22C55E]/15 text-[#4ADE80]';
    if (tier === 'aa') return 'border-[#3B82F6]/50 bg-[#3B82F6]/15 text-[#60A5FA]';
    if (tier === 'lg') return 'border-[#F59E0B]/50 bg-[#F59E0B]/15 text-[#FBBF24]';
    return 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#F87171]';
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Palette className="h-3.5 w-3.5 shrink-0" style={{ color: primaryHex }} strokeWidth={1.7} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Color Harmony Wheel
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {HARMONY_MODES.map((mode) => {
            const active = activeHarmony === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setActiveHarmony(mode.id)}
                className={`rounded border px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
                  active
                    ? 'text-[#ECEEF2]'
                    : 'border-[#1E2230] bg-[#161922] text-[#9499A6] hover:border-[#2A2F40] hover:text-[#ECEEF2]'
                }`}
                style={
                  active
                    ? { borderColor: primaryHex, backgroundColor: `${primaryHex}22` }
                    : undefined
                }
              >
                {mode.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Layout: Wheel + Swatch & WCAG Strip */}
      <div className="grid grid-cols-1 md:grid-cols-[270px_1fr]">
        {/* Interactive SVG Chromatic Wheel */}
        <div className="flex flex-col items-center justify-center border-b border-[#1E2230] bg-[#0A0B0E] p-3 md:border-r md:border-b-0">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
            className="h-auto w-full max-w-[248px] cursor-crosshair select-none touch-none"
            onPointerDown={handleWheelPointerDown}
            onPointerMove={handleWheelPointerMove}
            onPointerUp={handleWheelPointerUp}
            onPointerCancel={handleWheelPointerUp}
            role="img"
            aria-label="Interactive hue and saturation color harmony wheel"
          >
            <defs>
              <clipPath id={clipId}>
                <circle cx={CENTER} cy={CENTER} r={WHEEL_R} />
              </clipPath>
              <radialGradient id={satGradId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={`hsl(0 0% ${light}%)`} stopOpacity="1" />
                <stop offset="100%" stopColor={`hsl(0 0% ${light}%)`} stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Outer Degree Ticks */}
            <circle
              cx={CENTER}
              cy={CENTER}
              r={WHEEL_R + 10}
              fill="none"
              stroke="#1E2230"
              strokeWidth={1}
            />
            {degreeTicks.map((deg) => {
              const rad = ((deg - 90) * Math.PI) / 180;
              const tx = CENTER + Math.cos(rad) * (WHEEL_R + 21);
              const ty = CENTER + Math.sin(rad) * (WHEEL_R + 21) + 3;
              const x0 = CENTER + Math.cos(rad) * (WHEEL_R + 5);
              const y0 = CENTER + Math.sin(rad) * (WHEEL_R + 5);
              const x1 = CENTER + Math.cos(rad) * (WHEEL_R + 11);
              const y1 = CENTER + Math.sin(rad) * (WHEEL_R + 11);
              return (
                <g key={deg}>
                  <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="#2A2F40" strokeWidth={1} />
                  <text
                    x={tx}
                    y={ty}
                    fill="#636875"
                    fontSize="8.5"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    {deg}
                  </text>
                </g>
              );
            })}

            {/* Hue Slices + Center Saturation Blend */}
            <g clipPath={`url(#${clipId})`}>
              {wheelSlices.map((slice) => (
                <path key={slice.key} d={slice.d} fill={slice.fill} />
              ))}
              <circle cx={CENTER} cy={CENTER} r={WHEEL_R} fill={`url(#${satGradId})`} />
            </g>

            {/* Inner Ring Guides */}
            <circle
              cx={CENTER}
              cy={CENTER}
              r={WHEEL_R}
              fill="none"
              stroke="#2A2F40"
              strokeWidth={1.2}
            />
            <circle
              cx={CENTER}
              cy={CENTER}
              r={WHEEL_R * 0.5}
              fill="none"
              stroke="#ECEEF2"
              strokeOpacity={0.14}
              strokeWidth={1}
              strokeDasharray="2 3"
            />

            {/* Harmony Angle Lock Geometry */}
            {swatches.length === 2 ? (
              <line
                x1={swatches[0].pos.x}
                y1={swatches[0].pos.y}
                x2={swatches[1].pos.x}
                y2={swatches[1].pos.y}
                stroke="#ECEEF2"
                strokeOpacity={0.7}
                strokeWidth={1.5}
              />
            ) : (
              <polygon
                points={polyPoints}
                fill="#0A0B0E"
                fillOpacity={0.18}
                stroke="#ECEEF2"
                strokeOpacity={0.68}
                strokeWidth={1.4}
              />
            )}

            {/* Center Anchor Dot */}
            <circle cx={CENTER} cy={CENTER} r={2.5} fill="#ECEEF2" fillOpacity={0.6} />

            {/* Spokes & Swatch Nodes */}
            {swatches.map((s) => (
              <g key={s.role}>
                <line
                  x1={CENTER}
                  y1={CENTER}
                  x2={s.pos.x}
                  y2={s.pos.y}
                  stroke="#ECEEF2"
                  strokeOpacity={s.isPrimary ? 0.5 : 0.28}
                  strokeWidth={1}
                  strokeDasharray={s.isPrimary ? undefined : '2 2'}
                />
                {s.isPrimary && dragging && (
                  <circle cx={s.pos.x} cy={s.pos.y} r={13} fill="#ECEEF2" fillOpacity={0.18} />
                )}
                <circle
                  cx={s.pos.x}
                  cy={s.pos.y}
                  r={s.isPrimary ? 8 : 6}
                  fill={s.hex}
                  stroke="#ECEEF2"
                  strokeWidth={s.isPrimary ? 2.4 : 1.6}
                />
              </g>
            ))}
          </svg>

          <div className="mt-1 flex items-center gap-3 font-mono text-[10px] tabular-nums text-[#636875]">
            <span>H {hue} deg</span>
            <span>S {sat}%</span>
            <span>L {light}%</span>
          </div>
        </div>

        {/* Right Side: Lightness Slider + Live Swatch & WCAG Badges */}
        <div className="flex flex-col justify-between gap-3 bg-[#0F1117] p-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-[#9499A6]">
                <Lock className="h-3 w-3" strokeWidth={1.6} />
                <span>{HARMONY_MODES.find((m) => m.id === activeHarmony)?.label} Lock</span>
              </span>
              <span className="font-mono text-[10px] text-[#636875]">
                Click hex to copy
              </span>
            </div>

            {/* Live Swatch Cards */}
            <div className="space-y-2">
              {swatches.map((s) => {
                const isCopied = copiedHex === s.hex;
                return (
                  <div
                    key={s.role}
                    className="rounded-lg border border-[#1E2230] bg-[#0B0D13] p-2.5 transition-colors hover:border-[#2A2F40]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-7 w-7 shrink-0 rounded-md border border-white/15 shadow-inner"
                          style={{ backgroundColor: s.hex }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11.5px] font-medium text-[#ECEEF2]">
                              {s.role}
                            </span>
                            <span className="font-mono text-[10px] tabular-nums text-[#636875]">
                              {Math.round(s.hue)} deg
                            </span>
                          </div>
                          <div className="font-mono text-[10px] tabular-nums text-[#9499A6]">
                            hsl({Math.round(s.hue)}, {sat}%, {light}%)
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopySwatch(s.hex)}
                        className="inline-flex shrink-0 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10.5px] text-[#ECEEF2] transition-colors hover:border-[#363C50] cursor-pointer"
                      >
                        {isCopied ? (
                          <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.8} />
                        ) : (
                          <Copy className="h-3 w-3 text-[#9499A6]" strokeWidth={1.6} />
                        )}
                        <span>{s.hex}</span>
                      </button>
                    </div>

                    {/* WCAG AA/AAA Contrast Badges */}
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[9.5px] tabular-nums">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 ${badgeTone(
                          s.badgeDark.tier,
                        )}`}
                      >
                        <span className="h-2 w-2 rounded-full border border-white/20 bg-[#0A0B0E]" />
                        <span>vs #0A0B0E · {s.crDark.toFixed(2)}:1 · {s.badgeDark.label}</span>
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 ${badgeTone(
                          s.badgeLight.tier,
                        )}`}
                      >
                        <span className="h-2 w-2 rounded-full border border-black/20 bg-[#ECEEF2]" />
                        <span>vs #ECEEF2 · {s.crLight.toFixed(2)}:1 · {s.badgeLight.label}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Inline Lightness Fine-Tuner */}
          <div className="space-y-1 rounded-lg border border-[#1E2230] bg-[#0B0D13] px-3 py-2">
            <div className="flex items-center justify-between font-mono text-[10.5px]">
              <span className="text-[#9499A6]">Tone Lightness</span>
              <span className="tabular-nums text-[#ECEEF2]">{light}%</span>
            </div>
            <input
              type="range"
              aria-label="HSL Lightness"
              min={25}
              max={80}
              step={5}
              value={light}
              onChange={(e) => setLight(Number(e.target.value))}
              className="studio-range w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
