import React, { useEffect, useRef, useState } from 'react';
import { ScanEye } from 'lucide-react';
import {
  hexToRgbBytes,
  hexToVec3,
  setupShaderCanvas,
  type ShaderCanvasController,
  type ShaderFrameContext,
} from '../webgl/shaderUtils';

export interface ChromaticLensCardProps {
  /** Normalized optical lens radius relative to viewport height */
  lensRadius?: number;
  /** Center magnification factor inside the refractive lens */
  magnification?: number;
  /** Radial RGB chromatic aberration dispersion split */
  aberration?: number;
  /** Spatial frequency of the underlying technical blueprint grid */
  gridDensity?: number;
  /** Accent color for calibration arcs, focal ticks, and signal traces */
  accentColor?: string;
  /** Track pointer coordinates with refractive glass lens */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

const CHROMATIC_LENS_FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec2 v_uv;

uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_mouse;
uniform float u_mouse_energy;
uniform float u_lensRadius;
uniform float u_magnification;
uniform float u_aberration;
uniform float u_gridDensity;
uniform vec3 u_accentColor;
uniform float u_interactive;
uniform float u_reduced;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Evaluates monochrome luminance intensity of the technical blueprint pattern at aspect-space p
float evalBlueprintIntensity(vec2 p, float density, float px, float t) {
  float val = 0.0;

  // Fine minor grid
  vec2 fMinor = abs(fract(p * density * 2.0 - 0.5) - 0.5) / max(density * 2.0, 0.01);
  float dMinor = min(fMinor.x, fMinor.y);
  val += (1.0 - smoothstep(px * 0.4, px * 1.4, dMinor)) * 0.11;

  // Major blueprint grid
  vec2 fMajor = abs(fract(p * density * 0.5 - 0.5) - 0.5) / max(density * 0.5, 0.01);
  float dMajor = min(fMajor.x, fMajor.y);
  val += (1.0 - smoothstep(px * 0.5, px * 1.6, dMajor)) * 0.28;

  // Major intersection cross-ticks
  float crossDot = max(
    1.0 - smoothstep(0.0, px * 2.2, fMajor.x),
    0.0
  ) * max(
    1.0 - smoothstep(0.0, px * 2.2, fMajor.y),
    0.0
  );
  val += crossDot * 0.35;

  // Central optical axis lines
  float axisX = 1.0 - smoothstep(px * 0.6, px * 1.8, abs(p.y));
  float axisY = 1.0 - smoothstep(px * 0.6, px * 1.8, abs(p.x));
  val += max(axisX, axisY) * 0.32;

  // Concentric calibration reticle rings
  float r = length(p);
  float r1 = 1.0 - smoothstep(px * 0.6, px * 1.8, abs(r - 0.18));
  float r2 = 1.0 - smoothstep(px * 0.6, px * 1.8, abs(r - 0.32));
  float r3 = 1.0 - smoothstep(px * 0.6, px * 1.8, abs(r - 0.44));
  val += (r1 * 0.65 + r2 * 0.85 + r3 * 0.55);

  // Diagonal 45-degree fiducial guides inside outer ring
  float diagA = 1.0 - smoothstep(px * 0.6, px * 1.8, abs(p.x - p.y) * 0.7071);
  float diagB = 1.0 - smoothstep(px * 0.6, px * 1.8, abs(p.x + p.y) * 0.7071);
  float ringMask = smoothstep(0.14, 0.18, r) * (1.0 - smoothstep(0.43, 0.45, r));
  val += max(diagA, diagB) * ringMask * 0.38;

  // Precision calibration harmonic waveform across centerline
  float waveY = 0.085 * sin(p.x * 18.0 + t * 0.5) * cos(p.x * 5.0);
  float waveLine = 1.0 - smoothstep(px * 0.8, px * 2.4, abs(p.y - waveY));
  float waveEnvelope = 1.0 - smoothstep(0.55, 0.72, abs(p.x));
  val += waveLine * waveEnvelope * 0.92;

  // Secondary envelope trace
  float wave2Y = -0.065 * sin(p.x * 11.0 - t * 0.35);
  float wave2Line = 1.0 - smoothstep(px * 0.6, px * 1.9, abs(p.y - wave2Y));
  val += wave2Line * waveEnvelope * 0.42;

  // Corner fiducial L-brackets
  vec2 ap = abs(p);
  float cornerBox = abs(max(ap.x - 0.62, ap.y - 0.39));
  float cornerTrim = step(0.48, ap.x) + step(0.28, ap.y);
  val += (1.0 - smoothstep(px * 0.7, px * 2.0, cornerBox)) * min(cornerTrim, 1.0) * 0.55;

  return clamp(val, 0.0, 1.35);
}

vec3 shadeBlueprint(vec2 p, float density, float px, float t) {
  float intensity = evalBlueprintIntensity(p, density, px, t);
  vec3 base = vec3(0.039, 0.043, 0.055);
  vec3 gridTint = mix(vec3(0.14, 0.17, 0.25), u_accentColor, 0.45);
  vec3 bright = mix(u_accentColor, vec3(0.925, 0.933, 0.949), 0.58);
  vec3 col = mix(base, gridTint, clamp(intensity, 0.0, 0.7));
  col = mix(col, bright, clamp(intensity - 0.35, 0.0, 1.0));
  return col;
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = (v_uv - 0.5) * vec2(aspect, 1.0);
  float px = 1.4 / max(min(u_resolution.x, u_resolution.y), 1.0);

  // Idle figure-eight sweep blended smoothly with pointer coordinates
  float animT = u_reduced > 0.5 ? 0.0 : u_time * 0.55;
  vec2 idleCenter = u_reduced > 0.5
    ? vec2(0.0, 0.0)
    : vec2(sin(animT) * 0.24 * aspect, sin(animT * 2.0) * 0.11);
  vec2 mouseCenter = (u_mouse - 0.5) * vec2(aspect, 1.0);
  vec2 lensCenter = mix(idleCenter, mouseCenter, u_mouse_energy * u_interactive);

  vec2 delta = p - lensCenter;
  float dist = length(delta);
  float R = max(u_lensRadius, 0.06);
  float rNorm = dist / R;

  vec3 col = shadeBlueprint(p, u_gridDensity, px, animT);

  // Soft optical shadow ring outside lens rim
  float outerRimDist = max(dist - R, 0.0);
  float outerShadow = exp(-outerRimDist * 38.0) * 0.48;
  col *= (1.0 - outerShadow);

  if (rNorm < 1.0) {
    float r2 = rNorm * rNorm;
    float r4 = r2 * r2;
    float invMag = 1.0 / max(u_magnification, 1.01);

    // Spherical barrel curvature: higher magnification in center, radial bend toward rim
    float radialScale = mix(invMag, 1.08, pow(rNorm, 2.35));
    float chromaShift = u_aberration * 0.042 * (0.28 + 0.72 * r2);

    vec2 dir = dist > 1e-5 ? delta / dist : vec2(0.0);
    vec2 pR = lensCenter + delta * radialScale - dir * chromaShift;
    vec2 pG = lensCenter + delta * radialScale;
    vec2 pB = lensCenter + delta * radialScale + dir * chromaShift;

    float pxLens = px * max(radialScale, 0.45);
    float valR = evalBlueprintIntensity(pR, u_gridDensity, pxLens, animT);
    float valG = evalBlueprintIntensity(pG, u_gridDensity, pxLens, animT);
    float valB = evalBlueprintIntensity(pB, u_gridDensity, pxLens, animT);

    // Chromatic RGB split composition over dark glass interior
    vec3 glassBase = vec3(0.045, 0.052, 0.072);
    vec3 tintR = vec3(1.0, 0.28, 0.25) * valR;
    vec3 tintG = mix(u_accentColor, vec3(0.38, 0.94, 0.65), 0.35) * valG;
    vec3 tintB = mix(u_accentColor, vec3(0.32, 0.62, 1.0), 0.7) * valB;

    vec3 lensCol = glassBase + (tintR * 0.62 + tintG * 0.78 + tintB * 0.78);
    float coreWhite = min(valR, min(valG, valB));
    lensCol += vec3(0.88, 0.92, 0.98) * smoothstep(0.35, 1.15, coreWhite) * 0.55;

    // Convex glass spherical highlight & Fresnel rim
    float z = sqrt(max(1.0 - r2, 0.0));
    vec3 normal = normalize(vec3(delta / R, z));
    vec3 lightDir = normalize(vec3(-0.45, 0.58, 0.75));
    float spec = pow(max(dot(normal, lightDir), 0.0), 42.0);
    float fresnel = pow(max(1.0 - z, 0.0), 3.0);

    lensCol += vec3(0.92, 0.96, 1.0) * spec * 0.22;
    lensCol += mix(u_accentColor, vec3(0.92, 0.95, 1.0), 0.4) * fresnel * 0.45;
    lensCol += u_accentColor * r4 * 0.14;

    float innerMask = 1.0 - smoothstep(1.0 - px * 2.5 / R, 1.0, rNorm);
    col = mix(col, lensCol, innerMask);
  }

  // Machined caliper bezel ring around lens perimeter
  float bezel = 1.0 - smoothstep(px * 0.8, px * 2.4, abs(dist - R));
  float outerBezel = 1.0 - smoothstep(px * 0.7, px * 2.0, abs(dist - (R + px * 4.5)));
  col = mix(col, mix(u_accentColor, vec3(0.92, 0.93, 0.95), 0.55), bezel * 0.9);
  col = mix(col, vec3(0.25, 0.30, 0.40), outerBezel * 0.5);

  col += (hash12(gl_FragCoord.xy) - 0.5) * 0.005;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function finiteOr(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

export const ChromaticLensCard: React.FC<ChromaticLensCardProps> = ({
  lensRadius = 0.26,
  magnification = 1.6,
  aberration = 0.65,
  gridDensity = 16,
  accentColor = '#3B82F6',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ShaderCanvasController | null>(null);
  const [engineMode, setEngineMode] = useState<'webgl' | 'fallback'>('webgl');

  const propsRef = useRef({
    lensRadius,
    magnification,
    aberration,
    gridDensity,
    accentColor,
    interactive,
  });

  propsRef.current = {
    lensRadius: clamp(finiteOr(lensRadius, 0.26), 0.1, 0.46),
    magnification: clamp(finiteOr(magnification, 1.6), 1.05, 3.0),
    aberration: clamp(finiteOr(aberration, 0.65), 0, 2.0),
    gridDensity: clamp(finiteOr(gridDensity, 16), 6, 40),
    accentColor,
    interactive,
  };

  useEffect(() => {
    controllerRef.current?.requestRender();
  }, [lensRadius, magnification, aberration, gridDensity, accentColor, interactive]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const controller = setupShaderCanvas({
      canvas,
      container,
      fragmentShader: CHROMATIC_LENS_FRAGMENT_SHADER,
      initialTime: 0.8,
      getSpeed: () => 1.0,
      isInteractive: () => propsRef.current.interactive,
      onEngineChange: (nextMode) => {
        setEngineMode(nextMode);
      },
      getUniforms: (frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        return {
          u_lensRadius: cur.lensRadius,
          u_magnification: cur.magnification,
          u_aberration: cur.aberration,
          u_gridDensity: cur.gridDensity,
          u_accentColor: hexToVec3(cur.accentColor, [59 / 255, 130 / 255, 246 / 255]),
          u_interactive: cur.interactive ? 1 : 0,
          u_reduced: frame.isReducedMotion ? 1 : 0,
        };
      },
      renderFallback: (ctx: CanvasRenderingContext2D, frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const [ar, ag, ab] = hexToRgbBytes(cur.accentColor, [59, 130, 246]);
        const w = frame.width;
        const h = frame.height;
        const cx = w * 0.5;
        const cy = h * 0.5;
        const t = frame.isReducedMotion ? 0 : frame.time * 0.55;

        const drawBlueprint = (tintColor: string, alphaMult: number) => {
          ctx.save();
          ctx.globalAlpha = alphaMult;

          const spacing = Math.max(12, (h * 2) / cur.gridDensity);
          ctx.strokeStyle = 'rgba(42, 47, 64, 0.55)';
          ctx.lineWidth = 1;
          for (let x = cx % spacing; x < w; x += spacing) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
          }
          for (let y = cy % spacing; y < h; y += spacing) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }

          // Center axes
          ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, 0.35)`;
          ctx.beginPath();
          ctx.moveTo(0, cy);
          ctx.lineTo(w, cy);
          ctx.moveTo(cx, 0);
          ctx.lineTo(cx, h);
          ctx.stroke();

          // Concentric reticle rings
          ctx.strokeStyle = tintColor;
          [0.18, 0.32, 0.44].forEach((rFrac) => {
            ctx.beginPath();
            ctx.arc(cx, cy, h * rFrac, 0, Math.PI * 2);
            ctx.stroke();
          });

          // Calibration harmonic wave
          ctx.beginPath();
          const span = Math.min(w * 0.72, h * 1.15);
          for (let i = 0; i <= 80; i += 1) {
            const u = i / 80 - 0.5;
            const px = cx + u * span;
            const py = cy + Math.sin(u * 18 + t) * Math.cos(u * 5) * h * 0.085;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        };

        ctx.fillStyle = '#0A0B0E';
        ctx.fillRect(0, 0, w, h);
        drawBlueprint(`rgba(${ar}, ${ag}, ${ab}, 0.75)`, 0.9);

        // Lens coordinates
        const idleX = frame.isReducedMotion ? cx : cx + Math.sin(t) * w * 0.22;
        const idleY = frame.isReducedMotion ? cy : cy + Math.sin(t * 2) * h * 0.11;
        const mixFactor = cur.interactive ? frame.pointerEnergy : 0;
        const lx = idleX + (frame.pointerX * w - idleX) * mixFactor;
        const ly = idleY + (frame.pointerY * h - idleY) * mixFactor;
        const rad = h * cur.lensRadius;

        ctx.save();
        ctx.beginPath();
        ctx.arc(lx, ly, rad, 0, Math.PI * 2);
        ctx.clip();

        ctx.fillStyle = '#0C0F18';
        ctx.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);

        const shiftPx = cur.aberration * 6.5;
        const channels: Array<{ color: string; dx: number }> = [
          { color: 'rgba(248, 113, 113, 0.75)', dx: -shiftPx },
          { color: `rgba(${ar}, ${ag}, ${ab}, 0.85)`, dx: 0 },
          { color: 'rgba(96, 165, 250, 0.8)', dx: shiftPx },
        ];

        for (let i = 0; i < channels.length; i += 1) {
          const ch = channels[i];
          ctx.save();
          ctx.translate(lx + ch.dx, ly);
          ctx.scale(cur.magnification, cur.magnification);
          ctx.translate(-lx, -ly);
          ctx.globalCompositeOperation = 'lighter';
          drawBlueprint(ch.color, 0.85);
          ctx.restore();
        }

        const glare = ctx.createRadialGradient(
          lx - rad * 0.35,
          ly - rad * 0.35,
          rad * 0.05,
          lx,
          ly,
          rad,
        );
        glare.addColorStop(0, 'rgba(236, 238, 242, 0.16)');
        glare.addColorStop(0.6, 'rgba(59, 130, 246, 0.05)');
        glare.addColorStop(1, `rgba(${ar}, ${ag}, ${ab}, 0.28)`);
        ctx.fillStyle = glare;
        ctx.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);
        ctx.restore();

        ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, 0.9)`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(lx, ly, rad, 0, Math.PI * 2);
        ctx.stroke();
      },
    });

    controllerRef.current = controller;
    return () => {
      controller.destroy();
      controllerRef.current = null;
    };
  }, []);

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <ScanEye className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.7} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            Chromatic Refractive Lens
          </span>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-[#9499A6]">
          {engineMode === 'webgl' ? 'GLSL ES 1.00' : 'CANVAS 2D'} · {magnification.toFixed(1)}x · RGB {aberration.toFixed(2)}
        </span>
      </div>

      <div
        ref={containerRef}
        className="relative h-[300px] sm:h-[340px] w-full select-none overflow-hidden bg-[#0A0B0E] cursor-crosshair"
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          aria-label="Interactive WebGL refractive chromatic aberration lens"
        />
        <div className="pointer-events-none absolute right-3 bottom-2.5 font-mono text-[10px] text-[#636875]">
          {interactive ? 'Sweep pointer to inspect blueprint grid' : 'Auto-sweep inspection active'}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2 text-[10.5px] font-mono text-[#636875]">
        <span>Barrel Curvature + Radial R/G/B Dispersion</span>
        <span className="tabular-nums">Grid {gridDensity} div/h</span>
      </div>
    </div>
  );
};
