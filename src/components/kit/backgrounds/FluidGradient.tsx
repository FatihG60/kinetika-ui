import React, { useEffect, useRef } from 'react';
import {
  hexToRgbBytes,
  hexToVec3,
  setupShaderCanvas,
  type ShaderCanvasController,
  type ShaderFrameContext,
} from '../webgl/shaderUtils';

export interface FluidGradientProps {
  /** Deep base mesh gradient color */
  colorA?: string;
  /** Primary mid-tone liquid color */
  colorB?: string;
  /** Luminous highlight fold color */
  colorC?: string;
  /** Flow time multiplier */
  speed?: number;
  /** Domain-warp FBM distortion intensity */
  warpIntensity?: number;
  /** Filmic spatial micro-grain amplitude */
  grainAmount?: number;
  /** Enable pointer vortex swirl interaction */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

const FLUID_FRAGMENT_SHADER = `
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
uniform vec3 u_colorA;
uniform vec3 u_colorB;
uniform vec3 u_colorC;
uniform float u_warp;
uniform float u_grain;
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
    p = rot * p * 2.02 + vec2(13.1, 7.7);
    amp *= 0.5;
  }
  return value;
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = (v_uv - 0.5) * vec2(aspect, 1.0) * 1.65;

  vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0) * 1.65;
  vec2 d = p - m;
  float dist = length(d);
  float influence = exp(-dist * dist * 1.65) * u_mouse_energy * u_interactive;
  float swirl = influence * (1.35 + u_warp * 0.35);
  float cs = cos(swirl);
  float sn = sin(swirl);
  p = m + mat2(cs, -sn, sn, cs) * d * (1.0 - influence * 0.14);

  float t = u_time * 0.42;

  vec2 q = vec2(
    fbm(p + vec2(0.0, 0.0) + t * 0.18),
    fbm(p + vec2(5.2, 1.3) - t * 0.14)
  );

  vec2 r = vec2(
    fbm(p + u_warp * q + vec2(1.7, 9.2) + t * 0.22),
    fbm(p + u_warp * q + vec2(8.3, 2.8) - t * 0.16)
  );

  float f = fbm(p + u_warp * r);

  vec3 col = mix(u_colorA, u_colorB, clamp(f * f * 1.85, 0.0, 1.0));
  float foldMix = clamp(smoothstep(0.30, 0.92, length(q) * 0.72 + r.x * 0.35), 0.0, 1.0);
  col = mix(col, u_colorC, foldMix * 0.84);

  float crest = smoothstep(0.60, 0.96, f);
  col = mix(col, mix(u_colorB, u_colorC, 0.65), crest * 0.45);
  col += u_colorC * influence * 0.12;

  vec2 vigUv = v_uv - 0.5;
  float vig = 1.0 - dot(vigUv, vigUv) * 0.48;
  col *= clamp(vig, 0.55, 1.0);

  float grain = hash12(gl_FragCoord.xy + fract(u_time * 19.73) * 128.0) - 0.5;
  col += grain * u_grain;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const FluidGradient: React.FC<FluidGradientProps> = ({
  colorA = '#0B1021',
  colorB = '#2563EB',
  colorC = '#60A5FA',
  speed = 0.6,
  warpIntensity = 1.4,
  grainAmount = 0.04,
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ShaderCanvasController | null>(null);

  const propsRef = useRef({
    colorA,
    colorB,
    colorC,
    speed,
    warpIntensity,
    grainAmount,
    interactive,
  });

  propsRef.current = {
    colorA,
    colorB,
    colorC,
    speed,
    warpIntensity,
    grainAmount,
    interactive,
  };

  useEffect(() => {
    controllerRef.current?.requestRender();
  }, [colorA, colorB, colorC, speed, warpIntensity, grainAmount, interactive]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const controller = setupShaderCanvas({
      canvas,
      container,
      fragmentShader: FLUID_FRAGMENT_SHADER,
      initialTime: 3.1,
      getSpeed: () => {
        const s = propsRef.current.speed;
        return Number.isFinite(s) ? Math.max(0, s) : 0.6;
      },
      isInteractive: () => propsRef.current.interactive,
      getUniforms: () => {
        const cur = propsRef.current;
        return {
          u_colorA: hexToVec3(cur.colorA, [11 / 255, 16 / 255, 33 / 255]),
          u_colorB: hexToVec3(cur.colorB, [37 / 255, 99 / 255, 235 / 255]),
          u_colorC: hexToVec3(cur.colorC, [96 / 255, 165 / 255, 250 / 255]),
          u_warp: Number.isFinite(cur.warpIntensity) ? Math.max(0.1, cur.warpIntensity) : 1.4,
          u_grain: Number.isFinite(cur.grainAmount) ? Math.max(0, cur.grainAmount) : 0.04,
          u_interactive: cur.interactive ? 1 : 0,
        };
      },
      renderFallback: (ctx: CanvasRenderingContext2D, frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const [ar, ag, ab] = hexToRgbBytes(cur.colorA, [11, 16, 33]);
        const [br, bg, bb] = hexToRgbBytes(cur.colorB, [37, 99, 235]);
        const [cr, cg, cb] = hexToRgbBytes(cur.colorC, [96, 165, 250]);

        ctx.fillStyle = `rgb(${ar}, ${ag}, ${ab})`;
        ctx.fillRect(0, 0, frame.width, frame.height);

        const t = frame.time * 0.55;
        const warp = Math.min(2.2, Math.max(0.2, cur.warpIntensity));
        const mx = (frame.pointerX - 0.5) * frame.pointerEnergy * 0.18 * frame.width;
        const my = (frame.pointerY - 0.5) * frame.pointerEnergy * 0.18 * frame.height;

        const blobs = [
          {
            x: frame.width * (0.34 + Math.sin(t * 0.8) * 0.16 * warp * 0.6) + mx,
            y: frame.height * (0.42 + Math.cos(t * 0.7) * 0.18 * warp * 0.6) + my,
            r: Math.max(frame.width, frame.height) * 0.62,
            rgb: `${br}, ${bg}, ${bb}`,
            alpha: 0.75,
          },
          {
            x: frame.width * (0.68 + Math.cos(t * 0.65 + 1.2) * 0.18 * warp * 0.5) - mx * 0.6,
            y: frame.height * (0.56 + Math.sin(t * 0.9 + 0.8) * 0.16 * warp * 0.5) - my * 0.6,
            r: Math.max(frame.width, frame.height) * 0.52,
            rgb: `${cr}, ${cg}, ${cb}`,
            alpha: 0.48,
          },
          {
            x: frame.width * (0.5 + Math.sin(t * 1.1 + 2.4) * 0.2) + mx * 1.1,
            y: frame.height * (0.35 + Math.cos(t * 0.95 + 1.9) * 0.15) + my * 1.1,
            r: Math.max(frame.width, frame.height) * 0.44,
            rgb: `${br}, ${bg}, ${bb}`,
            alpha: 0.4,
          },
        ];

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (const blob of blobs) {
          const grad = ctx.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.r);
          grad.addColorStop(0, `rgba(${blob.rgb}, ${blob.alpha})`);
          grad.addColorStop(0.55, `rgba(${blob.rgb}, ${blob.alpha * 0.35})`);
          grad.addColorStop(1, `rgba(${blob.rgb}, 0)`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, frame.width, frame.height);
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
