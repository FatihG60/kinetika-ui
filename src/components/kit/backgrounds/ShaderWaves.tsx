import React, { useEffect, useRef } from 'react';
import {
  hexToRgbBytes,
  hexToVec3,
  setupShaderCanvas,
  type ShaderCanvasController,
  type ShaderFrameContext,
} from '../webgl/shaderUtils';

export interface ShaderWavesProps {
  /** Number of layered interference silk ribbons (2 to 10) */
  waveCount?: number;
  /** Vertical harmonic wave amplitude */
  amplitude?: number;
  /** Phase velocity multiplier */
  speed?: number;
  /** Secondary deeper silk ribbon color */
  baseColor?: string;
  /** Primary interference ridge accent color */
  accentColor?: string;
  /** Opaque canvas background fill color */
  backgroundColor?: string;
  /** Enable pointer ripple coupling across the wave ribbons */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

const WAVES_FRAGMENT_SHADER = `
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
uniform float u_waveCount;
uniform float u_amplitude;
uniform vec3 u_baseColor;
uniform vec3 u_accentColor;
uniform vec3 u_backgroundColor;
uniform float u_interactive;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  float t = u_time * 0.9;

  vec2 deltaP = (v_uv - u_mouse) * vec2(aspect, 1.0);
  float pDist = length(deltaP);
  float pEnv = exp(-pDist * pDist * 9.0) * u_mouse_energy * u_interactive;

  vec3 accum = vec3(0.0);
  float countNormDenom = max(u_waveCount - 1.0, 1.0);

  for (int i = 0; i < 10; i++) {
    float fi = float(i);
    if (fi >= u_waveCount) break;

    float tIdx = fi / countNormDenom;
    float baseY = 0.5 + (tIdx - 0.5) * 0.24;

    float w1 = sin(v_uv.x * (2.6 + fi * 0.42) + t * (0.85 + fi * 0.12) + fi * 1.37);
    float w2 = 0.48 * cos(v_uv.x * (5.1 - fi * 0.24) - t * (1.12 - fi * 0.04) + fi * 2.15);
    float w3 = 0.22 * sin(v_uv.x * (9.2 + fi * 0.55) + t * 1.65 + fi * 0.72);
    float pRipple = pEnv * sin(pDist * 24.0 - t * 5.0 + fi * 0.55) * 0.45;

    float curveY = baseY + (w1 + w2 + w3 + pRipple) * u_amplitude * 0.42;
    float d = v_uv.y - curveY;
    float ad = abs(d);

    float core = exp(-ad * 115.0);
    float haloAccent = exp(-abs(d - 0.011) * 26.0) * 0.34;
    float haloBase = exp(-abs(d + 0.013) * 20.0) * 0.32;
    float curtain = smoothstep(-0.22, 0.0, d) * smoothstep(0.016, -0.025, d) * 0.14;

    vec3 layerCol = mix(u_baseColor, u_accentColor, clamp(tIdx * 0.78 + pEnv * 0.45, 0.0, 1.0));
    vec3 coreHighlight = mix(layerCol, vec3(0.92, 0.96, 1.0), 0.52);

    accum += coreHighlight * core * 0.85;
    accum += u_accentColor * haloAccent + u_baseColor * haloBase;
    accum += layerCol * curtain;
  }

  accum += u_accentColor * pEnv * 0.18;

  vec3 col = u_backgroundColor + accum / (1.0 + accum * 0.42);
  float dither = (hash12(gl_FragCoord.xy) - 0.5) * 0.008;
  col += dither;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const ShaderWaves: React.FC<ShaderWavesProps> = ({
  waveCount = 5,
  amplitude = 0.24,
  speed = 0.8,
  baseColor = '#1E3A8A',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ShaderCanvasController | null>(null);

  const propsRef = useRef({
    waveCount,
    amplitude,
    speed,
    baseColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    waveCount,
    amplitude,
    speed,
    baseColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    controllerRef.current?.requestRender();
  }, [waveCount, amplitude, speed, baseColor, accentColor, backgroundColor, interactive]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const controller = setupShaderCanvas({
      canvas,
      container,
      fragmentShader: WAVES_FRAGMENT_SHADER,
      initialTime: 2.2,
      getSpeed: () => {
        const s = propsRef.current.speed;
        return Number.isFinite(s) ? Math.max(0, s) : 0.8;
      },
      isInteractive: () => propsRef.current.interactive,
      getUniforms: () => {
        const cur = propsRef.current;
        return {
          u_waveCount: Number.isFinite(cur.waveCount)
            ? Math.max(2, Math.min(10, Math.round(cur.waveCount)))
            : 5,
          u_amplitude: Number.isFinite(cur.amplitude)
            ? Math.max(0.02, Math.min(0.6, cur.amplitude))
            : 0.24,
          u_baseColor: hexToVec3(cur.baseColor, [30 / 255, 58 / 255, 138 / 255]),
          u_accentColor: hexToVec3(cur.accentColor, [59 / 255, 130 / 255, 246 / 255]),
          u_backgroundColor: hexToVec3(cur.backgroundColor, [10 / 255, 11 / 255, 14 / 255]),
          u_interactive: cur.interactive ? 1 : 0,
        };
      },
      renderFallback: (ctx: CanvasRenderingContext2D, frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const [bgr, bgg, bgb] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
        const [br, bg, bb] = hexToRgbBytes(cur.baseColor, [30, 58, 138]);
        const [ar, ag, ab] = hexToRgbBytes(cur.accentColor, [59, 130, 246]);

        ctx.fillStyle = `rgb(${bgr}, ${bgg}, ${bgb})`;
        ctx.fillRect(0, 0, frame.width, frame.height);

        const count = Math.max(2, Math.min(10, Math.round(cur.waveCount)));
        const t = frame.time * 0.9;
        const aspect = frame.width / Math.max(frame.height, 1);
        const samples = 84;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        for (let i = 0; i < count; i += 1) {
          const tIdx = i / Math.max(count - 1, 1);
          const baseY = frame.height * (0.5 - (tIdx - 0.5) * 0.24);
          const r = Math.round(br + (ar - br) * tIdx);
          const g = Math.round(bg + (ag - bg) * tIdx);
          const b = Math.round(bb + (ab - bb) * tIdx);

          ctx.beginPath();
          for (let s = 0; s <= samples; s += 1) {
            const nx = s / samples;
            const px = nx * frame.width;
            const w1 = Math.sin(nx * (2.6 + i * 0.42) + t * (0.85 + i * 0.12) + i * 1.37);
            const w2 = 0.48 * Math.cos(nx * (5.1 - i * 0.24) - t * (1.12 - i * 0.04) + i * 2.15);
            let ripple = 0;
            if (cur.interactive && frame.pointerEnergy > 0.01) {
              const dx = (nx - frame.pointerX) * aspect;
              const dy = (baseY / Math.max(frame.height, 1)) - frame.pointerY;
              const dist = Math.hypot(dx, dy);
              const env = Math.exp(-dist * dist * 9) * frame.pointerEnergy;
              ripple = env * Math.sin(dist * 24 - t * 5 + i * 0.55) * 0.45;
            }
            const py = baseY - (w1 + w2 + ripple) * cur.amplitude * 0.42 * frame.height;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }

          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.24)`;
          ctx.lineWidth = 8;
          ctx.stroke();

          ctx.strokeStyle = `rgba(${Math.min(255, r + 40)}, ${Math.min(255, g + 40)}, ${Math.min(255, b + 40)}, 0.72)`;
          ctx.lineWidth = 1.6;
          ctx.stroke();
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
