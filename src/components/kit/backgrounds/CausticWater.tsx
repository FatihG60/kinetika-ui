import React, { useEffect, useRef } from 'react';
import {
  hexToRgbBytes,
  hexToVec3,
  setupShaderCanvas,
  type ShaderCanvasController,
  type ShaderFrameContext,
} from '../webgl/shaderUtils';

export interface CausticWaterProps {
  /** Refractive caustic lattice scale factor (1.5 to 6.0) */
  scale?: number;
  /** Caustic phase propagation speed multiplier */
  speed?: number;
  /** Filament focus and edge sharpness exponent (1.0 to 5.0) */
  sharpness?: number;
  /** Deep refractive slate-water ambient tone */
  waterColor?: string;
  /** Luminous caustic crest highlight color */
  accentColor?: string;
  /** Deep abyssal substrate fill color */
  backgroundColor?: string;
  /** Enable pointer radial wave ripple disturbance */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

const CAUSTIC_WATER_FRAGMENT_SHADER = `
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
uniform float u_scale;
uniform float u_sharpness;
uniform vec3 u_waterColor;
uniform vec3 u_accentColor;
uniform vec3 u_backgroundColor;
uniform float u_interactive;

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Voronoi edge ridge distance (F2 - F1) produces sharp refractive caustic webs
float voronoiEdge(vec2 x, float t) {
  vec2 n = floor(x);
  vec2 f = fract(x);

  float md = 8.0;
  float md2 = 8.0;

  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = hash22(n + g);
      vec2 animated = 0.5 + 0.42 * sin(t + 6.28318 * o);
      vec2 r = g + animated - f;
      float d = dot(r, r);
      if (d < md) {
        md2 = md;
        md = d;
      } else if (d < md2) {
        md2 = d;
      }
    }
  }

  float edge = sqrt(max(md2, 0.0)) - sqrt(max(md, 0.0));
  return clamp(1.0 - edge * 1.45, 0.0, 1.0);
}

float evalCausticField(vec2 p, float t, float sharp) {
  mat2 rotA = mat2(0.86, -0.51, 0.51, 0.86);
  float c1 = voronoiEdge(p, t * 1.05);
  float c2 = voronoiEdge(rotA * p * 1.34 + vec2(3.7, -2.1), -t * 0.85);
  float ridge = clamp(c1 * 0.58 + c2 * 0.52, 0.0, 1.0);
  float focused = pow(max(ridge, 0.0001), sharp);
  float hotNodes = pow(max(c1 * c2 * 1.35, 0.0001), sharp * 0.85);
  return clamp(focused + hotNodes * 0.7, 0.0, 1.5);
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 uv = (v_uv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0);

  float t = u_time * 0.72;
  vec2 deltaM = uv - m;
  float distM = length(deltaM);
  vec2 radialDir = distM > 0.0001 ? deltaM / distM : vec2(0.0);

  // Concentric surface wave ripple radiating around pointer
  float rippleEnv = exp(-distM * 3.4) * u_mouse_energy * u_interactive;
  float rippleWave = sin(distM * 26.0 - t * 6.2) * rippleEnv;
  vec2 disturbedUv = uv + radialDir * rippleWave * 0.028;

  // Subtle organic fluid swell across water surface
  vec2 swell = vec2(
    sin(disturbedUv.y * 3.2 + t * 0.85) * 0.035,
    cos(disturbedUv.x * 2.9 - t * 0.75) * 0.035
  );
  vec2 sampleCoord = (disturbedUv + swell) * u_scale;

  // Chromatic refractive dispersion across R/G/B channels
  vec2 chromaOffset = (radialDir * rippleEnv * 0.055 + vec2(0.012, -0.008)) * 0.85;
  float caustR = evalCausticField(sampleCoord + chromaOffset, t, u_sharpness);
  float caustG = evalCausticField(sampleCoord, t, u_sharpness);
  float caustB = evalCausticField(sampleCoord - chromaOffset, t, u_sharpness);

  // Ambient underwater depth gradient
  float depthWave = 0.5 + 0.5 * sin(uv.x * 2.4 + uv.y * 1.8 - t * 0.45);
  vec3 waterBase = mix(u_backgroundColor, u_waterColor, 0.24 + depthWave * 0.28);

  vec3 causticColor = vec3(
    caustR * u_accentColor.r,
    caustG * u_accentColor.g,
    caustB * u_accentColor.b
  );
  vec3 crestWhite = mix(u_accentColor, vec3(0.92, 0.96, 1.0), 0.55);
  float causticCore = clamp((caustR + caustG + caustB) * 0.33, 0.0, 1.0);

  vec3 col = waterBase;
  col += causticColor * 0.78;
  col += crestWhite * pow(max(causticCore, 0.0001), 2.2) * 0.46;

  // Luminous pointer ripple crest
  float rippleCrest = max(rippleWave, 0.0) * 0.42 + rippleEnv * 0.18;
  col += mix(u_waterColor, u_accentColor, 0.7) * rippleCrest;

  // Soft peripheral depth falloff
  vec2 vigUv = v_uv - 0.5;
  float vig = 1.0 - dot(vigUv, vigUv) * 0.58;
  col *= clamp(vig, 0.42, 1.0);

  float dither = (hash12(gl_FragCoord.xy + fract(t * 7.7) * 96.0) - 0.5) * 0.007;
  col += dither;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const CausticWater: React.FC<CausticWaterProps> = ({
  scale = 3.0,
  speed = 0.7,
  sharpness = 2.5,
  waterColor = '#1E40AF',
  accentColor = '#60A5FA',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ShaderCanvasController | null>(null);

  const propsRef = useRef({
    scale,
    speed,
    sharpness,
    waterColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    scale,
    speed,
    sharpness,
    waterColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    controllerRef.current?.requestRender();
  }, [scale, speed, sharpness, waterColor, accentColor, backgroundColor, interactive]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const controller = setupShaderCanvas({
      canvas,
      container,
      fragmentShader: CAUSTIC_WATER_FRAGMENT_SHADER,
      initialTime: 2.0,
      getSpeed: () => {
        const s = propsRef.current.speed;
        return Number.isFinite(s) ? Math.max(0, s) : 0.7;
      },
      isInteractive: () => propsRef.current.interactive,
      getUniforms: () => {
        const cur = propsRef.current;
        return {
          u_scale: Number.isFinite(cur.scale)
            ? Math.max(1.0, Math.min(8.0, cur.scale))
            : 3.0,
          u_sharpness: Number.isFinite(cur.sharpness)
            ? Math.max(0.8, Math.min(6.0, cur.sharpness))
            : 2.5,
          u_waterColor: hexToVec3(cur.waterColor, [30 / 255, 64 / 255, 175 / 255]),
          u_accentColor: hexToVec3(cur.accentColor, [96 / 255, 165 / 255, 250 / 255]),
          u_backgroundColor: hexToVec3(cur.backgroundColor, [10 / 255, 11 / 255, 14 / 255]),
          u_interactive: cur.interactive ? 1 : 0,
        };
      },
      renderFallback: (ctx: CanvasRenderingContext2D, frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
        const [wR, wG, wB] = hexToRgbBytes(cur.waterColor, [30, 64, 175]);
        const [aR, aG, aB] = hexToRgbBytes(cur.accentColor, [96, 165, 250]);

        ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
        ctx.fillRect(0, 0, frame.width, frame.height);

        const bgGrad = ctx.createRadialGradient(
          frame.width * 0.5,
          frame.height * 0.5,
          10,
          frame.width * 0.5,
          frame.height * 0.5,
          Math.max(frame.width, frame.height) * 0.75,
        );
        bgGrad.addColorStop(0, `rgba(${wR}, ${wG}, ${wB}, 0.34)`);
        bgGrad.addColorStop(1, `rgba(${bgR}, ${bgG}, ${bgB}, 0)`);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, frame.width, frame.height);

        const safeScale = Number.isFinite(cur.scale) ? Math.max(1.5, Math.min(6.0, cur.scale)) : 3.0;
        const safeSharp = Number.isFinite(cur.sharpness) ? Math.max(1.0, Math.min(5.0, cur.sharpness)) : 2.5;
        const t = frame.time * 0.85;
        const cellCount = Math.round(safeScale * 4);
        const mx = frame.pointerX * frame.width;
        const my = frame.pointerY * frame.height;
        const mEnergy = cur.interactive ? frame.pointerEnergy : 0;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const lineAlpha = Math.min(0.45, 0.16 + safeSharp * 0.045);
        ctx.strokeStyle = `rgba(${aR}, ${aG}, ${aB}, ${lineAlpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.8, 2.2 - safeSharp * 0.25);

        for (let r = 0; r <= cellCount; r += 1) {
          ctx.beginPath();
          const baseY = (r / cellCount) * frame.height;
          for (let c = 0; c <= 24; c += 1) {
            const x = (c / 24) * frame.width;
            const wave =
              Math.sin(x * 0.015 * safeScale + t + r * 0.9) * 18 +
              Math.cos(baseY * 0.014 - t * 0.8 + c * 0.5) * 14;
            const y = baseY + wave;
            if (c === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }

        for (let c = 0; c <= cellCount; c += 1) {
          ctx.beginPath();
          const baseX = (c / cellCount) * frame.width;
          for (let r = 0; r <= 18; r += 1) {
            const y = (r / 18) * frame.height;
            const wave =
              Math.cos(y * 0.016 * safeScale - t * 0.9 + c * 0.8) * 18 +
              Math.sin(baseX * 0.012 + t + r * 0.6) * 14;
            const x = baseX + wave;
            if (r === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }

        if (mEnergy > 0.02) {
          for (let k = 0; k < 3; k += 1) {
            const phase = (t * 0.9 + k * 0.33) % 1;
            const radius = phase * 110 + 12;
            const alpha = (1 - phase) * 0.36 * mEnergy;
            ctx.strokeStyle = `rgba(${aR}, ${aG}, ${aB}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(mx, my, radius, 0, Math.PI * 2);
            ctx.stroke();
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
