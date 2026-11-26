import React, { useEffect, useRef } from 'react';
import {
  hexToRgbBytes,
  hexToVec3,
  setupShaderCanvas,
  type ShaderCanvasController,
  type ShaderFrameContext,
} from '../webgl/shaderUtils';

export interface StippleGradientProps {
  /** Ordered Bayer stipple cell size in CSS pixels */
  pixelScale?: number;
  /** Organic gradient flow speed multiplier */
  speed?: number;
  /** Tonal contrast curve across stippled bands */
  contrast?: number;
  /** Primary deep mid-tone stipple color */
  colorA?: string;
  /** Luminous highlight crest stipple color */
  colorB?: string;
  /** Opaque substrate background color */
  backgroundColor?: string;
  /** Enable pointer warmth bloom and field bending */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

const STIPPLE_FRAGMENT_SHADER = `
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
uniform float u_pixelScale;
uniform float u_contrast;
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
  return mix(
    mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    value += amp * valueNoise(p);
    p = rot * p * 2.01 + vec2(11.3, 5.7);
    amp *= 0.5;
  }
  return value;
}

float bayer2(vec2 p) {
  return 2.0 * p.x + 3.0 * p.y - 4.0 * p.x * p.y;
}

float bayer4x4(vec2 cell) {
  vec2 p = mod(cell, 4.0);
  vec2 low = mod(p, 2.0);
  vec2 high = floor(p * 0.5);
  float index = 4.0 * bayer2(low) + bayer2(high);
  return (index + 0.5) / 16.0;
}

void main() {
  float cellPx = max(2.0, u_pixelScale);
  vec2 cell = floor(gl_FragCoord.xy / cellPx);
  vec2 cellUv = (cell + 0.5) * cellPx / max(u_resolution, vec2(1.0));

  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = (cellUv - 0.5) * vec2(aspect, 1.0) * 2.15;

  vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0) * 2.15;
  vec2 deltaM = p - m;
  float distM = length(deltaM);
  float pointerInfluence = exp(-distM * distM * 2.4) * u_mouse_energy * u_interactive;
  p -= deltaM * pointerInfluence * 0.16;

  float t = u_time * 0.36;
  vec2 warp = vec2(
    fbm(p * 0.95 + vec2(t * 0.42, -t * 0.25)),
    fbm(p * 0.95 + vec2(4.7 - t * 0.31, 2.3 + t * 0.37))
  );

  float field = fbm(p * 1.15 + warp * 1.45 + vec2(t * 0.18, -t * 0.14));
  float ridge = 0.5 + 0.5 * sin(p.x * 1.45 - p.y * 0.85 + warp.x * 4.2 + t * 1.1);
  float luma = mix(field, ridge, 0.36);

  // Subtle vignette falloff balanced with pointer warmth bloom
  vec2 vigUv = cellUv - 0.5;
  float vig = 1.0 - dot(vigUv, vigUv) * 0.55;
  luma = luma * clamp(vig, 0.45, 1.0) + pointerInfluence * 0.34;
  luma = clamp((luma - 0.42) * u_contrast + 0.48, 0.0, 1.0);

  // Ordered Bayer 4x4 stipple quantization across 3 tonal stops
  float threshold = bayer4x4(cell);
  float scaled = luma * 2.0;
  vec3 col;
  if (scaled < 1.0) {
    float ditherBit = step(threshold, scaled);
    col = mix(u_backgroundColor, u_colorA, ditherBit);
  } else {
    float ditherBit = step(threshold, scaled - 1.0);
    col = mix(u_colorA, u_colorB, ditherBit);
  }

  // Slight warm highlight lift around active pointer halo
  vec3 warmCrest = mix(u_colorB, vec3(0.93, 0.95, 0.98), 0.45);
  float warmMask = step(threshold, pointerInfluence * 1.35);
  col = mix(col, warmCrest, warmMask * pointerInfluence * 0.42);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const BAYER_4X4 = [
  [0.5 / 16, 8.5 / 16, 2.5 / 16, 10.5 / 16],
  [12.5 / 16, 4.5 / 16, 14.5 / 16, 6.5 / 16],
  [3.5 / 16, 11.5 / 16, 1.5 / 16, 9.5 / 16],
  [15.5 / 16, 7.5 / 16, 13.5 / 16, 5.5 / 16],
];

export const StippleGradient: React.FC<StippleGradientProps> = ({
  pixelScale = 4,
  speed = 0.7,
  contrast = 1.2,
  colorA = '#1E40AF',
  colorB = '#60A5FA',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ShaderCanvasController | null>(null);

  const propsRef = useRef({
    pixelScale,
    speed,
    contrast,
    colorA,
    colorB,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    pixelScale,
    speed,
    contrast,
    colorA,
    colorB,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    controllerRef.current?.requestRender();
  }, [pixelScale, speed, contrast, colorA, colorB, backgroundColor, interactive]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const controller = setupShaderCanvas({
      canvas,
      container,
      fragmentShader: STIPPLE_FRAGMENT_SHADER,
      initialTime: 2.2,
      getSpeed: () => {
        const s = propsRef.current.speed;
        return Number.isFinite(s) ? Math.max(0, s) : 0.7;
      },
      isInteractive: () => propsRef.current.interactive,
      getUniforms: (frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const safeScale = Number.isFinite(cur.pixelScale)
          ? Math.max(2, Math.min(16, cur.pixelScale))
          : 4;
        const safeContrast = Number.isFinite(cur.contrast)
          ? Math.max(0.4, Math.min(2.5, cur.contrast))
          : 1.2;

        return {
          u_pixelScale: safeScale * frame.dpr,
          u_contrast: safeContrast,
          u_colorA: hexToVec3(cur.colorA, [30 / 255, 64 / 255, 175 / 255]),
          u_colorB: hexToVec3(cur.colorB, [96 / 255, 165 / 255, 250 / 255]),
          u_backgroundColor: hexToVec3(cur.backgroundColor, [10 / 255, 11 / 255, 14 / 255]),
          u_interactive: cur.interactive ? 1 : 0,
        };
      },
      renderFallback: (ctx: CanvasRenderingContext2D, frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
        const [aR, aG, aB] = hexToRgbBytes(cur.colorA, [30, 64, 175]);
        const [bR, bG, bB] = hexToRgbBytes(cur.colorB, [96, 165, 250]);

        const bgFill = `rgb(${bgR}, ${bgG}, ${bgB})`;
        const fillA = `rgb(${aR}, ${aG}, ${aB})`;
        const fillB = `rgb(${bR}, ${bG}, ${bB})`;

        ctx.fillStyle = bgFill;
        ctx.fillRect(0, 0, frame.width, frame.height);

        const step = Number.isFinite(cur.pixelScale)
          ? Math.max(4, Math.min(16, Math.round(cur.pixelScale)))
          : 4;
        const safeContrast = Number.isFinite(cur.contrast)
          ? Math.max(0.4, Math.min(2.5, cur.contrast))
          : 1.2;
        const t = frame.time * 0.55;
        const cols = Math.ceil(frame.width / step);
        const rows = Math.ceil(frame.height / step);
        const mx = frame.pointerX;
        const my = frame.pointerY;
        const mEnergy = cur.interactive ? frame.pointerEnergy : 0;

        for (let r = 0; r < rows; r += 1) {
          const ny = (r + 0.5) / Math.max(1, rows);
          const bayerRow = BAYER_4X4[r & 3];
          for (let c = 0; c < cols; c += 1) {
            const nx = (c + 0.5) / Math.max(1, cols);
            const dx = nx - mx;
            const dy = ny - my;
            const d2 = dx * dx + dy * dy;
            const pGlow = Math.exp(-d2 * 9.0) * mEnergy * 0.36;

            const wave =
              0.5 +
              0.24 * Math.sin(nx * 4.5 + t + Math.cos(ny * 3.2 - t * 0.7)) +
              0.21 * Math.cos(ny * 4.1 - t * 0.8 + nx * 2.2);
            const raw = Math.max(0, Math.min(1, (wave - 0.42) * safeContrast + 0.48 + pGlow));
            const threshold = bayerRow[c & 3];
            const scaled = raw * 2;

            if (scaled < 1) {
              if (scaled > threshold) {
                ctx.fillStyle = fillA;
                ctx.fillRect(c * step, r * step, step, step);
              }
            } else {
              ctx.fillStyle = scaled - 1 > threshold ? fillB : fillA;
              ctx.fillRect(c * step, r * step, step, step);
            }
          }
        }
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
