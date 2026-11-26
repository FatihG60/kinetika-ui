import React, { useEffect, useRef } from 'react';
import {
  hexToRgbBytes,
  hexToVec3,
  setupShaderCanvas,
  type ShaderCanvasController,
  type ShaderFrameContext,
} from '../webgl/shaderUtils';

export interface AuroraVeilProps {
  /** Number of overlapping volumetric aurora curtains (1 to 6) */
  curtainCount?: number;
  /** Aurora sway and vertical ray shimmer speed multiplier */
  speed?: number;
  /** Vertical curtain baseline elevation (0.2 to 0.8) */
  elevation?: number;
  /** Lower curtain emission edge color */
  colorA?: string;
  /** Upper veil atmospheric dispersion color */
  colorB?: string;
  /** Night sky substrate fill color */
  backgroundColor?: string;
  /** Enable pointer-driven camera horizon tilt and parallax */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

const AURORA_VEIL_FRAGMENT_SHADER = `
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
uniform float u_curtainCount;
uniform float u_elevation;
uniform vec3 u_colorA;
uniform vec3 u_colorB;
uniform vec3 u_backgroundColor;
uniform float u_interactive;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    value += amp * valueNoise(p);
    p = rot * p * 2.03 + vec2(7.3, 11.9);
    amp *= 0.5;
  }
  return value;
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  float t = u_time * 0.52;

  vec2 tilt = (u_mouse - 0.5) * 2.0 * u_mouse_energy * u_interactive;
  vec2 uv = v_uv;

  // Deep atmospheric sky gradient with faint starfield
  vec3 horizonGlow = mix(u_backgroundColor, u_colorB * 0.22 + u_colorA * 0.08, 0.28);
  float horizonDelta = max(uv.y - (u_elevation - 0.25), 0.0) * 2.2;
  float horizonMix = exp(-(horizonDelta * horizonDelta));
  vec3 col = mix(u_backgroundColor, horizonGlow, horizonMix * 0.55);

  vec2 starGrid = vec2(uv.x * aspect, uv.y) * 52.0 + tilt * 0.35;
  vec2 starId = floor(starGrid);
  vec2 starF = fract(starGrid) - 0.5;
  float starHash = hash12(starId);
  if (starHash > 0.935 && uv.y > 0.14) {
    vec2 jitter = vec2(hash12(starId + 19.1), hash12(starId + 41.7)) - 0.5;
    float dStar = length(starF - jitter * 0.52);
    float twinkle = 0.65 + 0.35 * sin(t * 2.4 + starHash * 40.0);
    float star = exp(-dStar * dStar * 95.0) * twinkle * smoothstep(0.14, 0.45, uv.y);
    col += mix(vec3(0.85, 0.9, 1.0), u_colorB, 0.3) * star * 0.65;
  }

  // Multi-curtain volumetric integration
  vec3 auroraAccum = vec3(0.0);
  float countNorm = max(u_curtainCount, 1.0);
  float shearSlope = tilt.x * 0.18;

  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    if (fi >= u_curtainCount) break;

    float depth = 0.72 + fi * 0.34;
    float px = (uv.x - 0.5) * aspect * depth + tilt.x * (0.24 / depth) + (uv.y - 0.5) * shearSlope;
    float phase = fi * 2.17;

    // Organic ribbon meander across the sky
    float waveA = sin(px * 1.45 + t * (0.38 + fi * 0.05) + phase) * 0.11;
    float waveB = cos(px * 2.65 - t * 0.29 + phase * 1.4) * 0.055;
    float nFold = (fbm(vec2(px * 0.68 + t * 0.09, fi * 3.1 - t * 0.04)) - 0.5) * 0.22;

    float baseY = clamp(u_elevation + (fi / max(countNorm - 1.0, 1.0) - 0.5) * 0.14 + tilt.y * 0.08, 0.12, 0.88);
    float spineY = baseY + (waveA + waveB + nFold) / depth;
    float dy = uv.y - spineY;

    // Crisp lower excitation border + tall upward geomagnetic fade
    float lowerEdge = smoothstep(-0.045, 0.025, dy);
    float upperDecay = exp(-max(dy, 0.0) * (3.1 + fi * 0.42));
    float verticalProfile = lowerEdge * upperDecay;

    // Fine vertical ray striations aligned along tilted field lines
    float rayX = px * (5.2 + fi * 1.35) + nFold * 3.4;
    float rayNoiseA = valueNoise(vec2(rayX, uv.y * 1.1 - t * 0.42 + phase));
    float rayNoiseB = valueNoise(vec2(rayX * 2.15 + 4.3, uv.y * 0.85 - t * 0.61));
    float rays = 0.36 + 0.64 * pow(clamp(rayNoiseA * 0.62 + rayNoiseB * 0.38, 0.0, 1.0), 1.35);

    // Subtle horizontal curtain fold brightness modulation
    float foldDensity = 0.45 + 0.55 * fbm(vec2(px * 1.3 - t * 0.14, phase + 8.2));
    float curtainAlpha = verticalProfile * rays * foldDensity;

    // Chromatic altitude shift: bright lower excitation edge -> upper dispersion veil
    float heightBlend = smoothstep(0.0, 0.36, max(dy, 0.0));
    vec3 coreCrest = mix(u_colorA, vec3(0.92, 0.98, 1.0), 0.34);
    vec3 lowerBand = mix(coreCrest, u_colorA, smoothstep(0.0, 0.05, max(dy, 0.0)));
    vec3 curtainColor = mix(lowerBand, u_colorB, heightBlend);

    // Back curtains contribute softly for volumetric atmospheric depth
    float depthWeight = mix(1.0, 0.52, fi / 5.0);
    auroraAccum += curtainColor * curtainAlpha * depthWeight;
  }

  float normFactor = 1.15 / sqrt(max(countNorm * 0.62, 1.0));
  auroraAccum *= normFactor;

  // Soft tone compression so overlapping curtains stay crisp and luminous
  vec3 mappedAurora = auroraAccum / (1.0 + auroraAccum * 0.48);
  col += mappedAurora;

  // Gentle ground reflection haze along lower edge
  float groundReflection = smoothstep(0.24, 0.0, uv.y) * 0.14;
  col += mix(u_colorA, u_colorB, 0.5) * groundReflection * clamp(length(mappedAurora), 0.0, 1.0);

  // Subtle dark-mode anti-banding dither
  float dither = (hash12(gl_FragCoord.xy + fract(t * 9.1) * 64.0) - 0.5) * 0.007;
  col += dither;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const AuroraVeil: React.FC<AuroraVeilProps> = ({
  curtainCount = 3,
  speed = 0.7,
  elevation = 0.45,
  colorA = '#2DD4BF',
  colorB = '#3B82F6',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ShaderCanvasController | null>(null);

  const propsRef = useRef({
    curtainCount,
    speed,
    elevation,
    colorA,
    colorB,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    curtainCount,
    speed,
    elevation,
    colorA,
    colorB,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    controllerRef.current?.requestRender();
  }, [curtainCount, speed, elevation, colorA, colorB, backgroundColor, interactive]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const controller = setupShaderCanvas({
      canvas,
      container,
      fragmentShader: AURORA_VEIL_FRAGMENT_SHADER,
      initialTime: 2.6,
      getSpeed: () => {
        const s = propsRef.current.speed;
        return Number.isFinite(s) ? Math.max(0, s) : 0.7;
      },
      isInteractive: () => propsRef.current.interactive,
      getUniforms: () => {
        const cur = propsRef.current;
        return {
          u_curtainCount: Number.isFinite(cur.curtainCount)
            ? Math.max(1, Math.min(6, Math.round(cur.curtainCount)))
            : 3,
          u_elevation: Number.isFinite(cur.elevation)
            ? Math.max(0.15, Math.min(0.85, cur.elevation))
            : 0.45,
          u_colorA: hexToVec3(cur.colorA, [45 / 255, 212 / 255, 191 / 255]),
          u_colorB: hexToVec3(cur.colorB, [59 / 255, 130 / 255, 246 / 255]),
          u_backgroundColor: hexToVec3(cur.backgroundColor, [10 / 255, 11 / 255, 14 / 255]),
          u_interactive: cur.interactive ? 1 : 0,
        };
      },
      renderFallback: (ctx: CanvasRenderingContext2D, frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
        const [aR, aG, aB] = hexToRgbBytes(cur.colorA, [45, 212, 191]);
        const [bR, bG, bB] = hexToRgbBytes(cur.colorB, [59, 130, 246]);

        ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
        ctx.fillRect(0, 0, frame.width, frame.height);

        const count = Number.isFinite(cur.curtainCount)
          ? Math.max(1, Math.min(6, Math.round(cur.curtainCount)))
          : 3;
        const elev = Number.isFinite(cur.elevation)
          ? Math.max(0.15, Math.min(0.85, cur.elevation))
          : 0.45;
        const t = frame.time * 0.55;
        const tiltX = cur.interactive
          ? (frame.pointerX - 0.5) * frame.pointerEnergy * 48
          : 0;
        const tiltY = cur.interactive
          ? (frame.pointerY - 0.5) * frame.pointerEnergy * 24
          : 0;

        // Faint procedural stars
        for (let i = 0; i < 42; i += 1) {
          const sx = Math.abs(Math.sin(i * 19.31 + 1.7) * 43758.5453) % 1;
          const sy = Math.abs(Math.cos(i * 47.13 + 3.1) * 19341.213) % 0.72;
          const alpha = 0.18 + 0.18 * Math.sin(t * 2 + i);
          ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
          ctx.fillRect(sx * frame.width, sy * frame.height, 1.4, 1.4);
        }

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const cols = 44;
        const stepX = frame.width / cols;

        for (let c = 0; c < count; c += 1) {
          const depthFactor = 1 - c * 0.13;
          const baseY = frame.height * (1 - elev) + (c - (count - 1) * 0.5) * 22 + tiltY * depthFactor;
          const ribbonH = frame.height * (0.28 + c * 0.04);

          for (let i = 0; i <= cols; i += 1) {
            const nx = i / cols;
            const x = nx * frame.width + tiltX * depthFactor * 0.45;
            const wave =
              Math.sin(nx * 5.2 + t * (0.7 + c * 0.12) + c * 1.9) * 26 +
              Math.cos(nx * 9.4 - t * 0.5 + c) * 12;
            const yBottom = baseY + wave;
            const rayPulse =
              0.42 +
              0.58 *
                Math.pow(
                  0.5 + 0.5 * Math.sin(nx * 24 + t * 1.3 + c * 2.4 + Math.cos(nx * 11 - t)),
                  1.5,
                );
            const alpha = Math.min(0.45, (0.22 / Math.sqrt(count)) * rayPulse * depthFactor);

            const grad = ctx.createLinearGradient(x, yBottom, x, yBottom - ribbonH);
            grad.addColorStop(0, `rgba(${aR}, ${aG}, ${aB}, 0)`);
            grad.addColorStop(0.14, `rgba(${aR}, ${aG}, ${aB}, ${alpha.toFixed(3)})`);
            grad.addColorStop(0.55, `rgba(${bR}, ${bG}, ${bB}, ${(alpha * 0.65).toFixed(3)})`);
            grad.addColorStop(1, `rgba(${bR}, ${bG}, ${bB}, 0)`);

            ctx.fillStyle = grad;
            ctx.fillRect(x - stepX * 0.6, yBottom - ribbonH, stepX * 1.25, ribbonH);
          }
        }
        ctx.restore();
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
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden bg-[#0A0B0E] ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};
