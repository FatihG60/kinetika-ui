import React, { useEffect, useRef } from 'react';
import {
  hexToRgbBytes,
  hexToVec3,
  setupShaderCanvas,
  type ShaderCanvasController,
  type ShaderFrameContext,
} from '../webgl/shaderUtils';

export interface LightBeamsProps {
  /** Number of volumetric architectural light shafts (2 to 10) */
  beamCount?: number;
  /** Angular cone spread of the light beams */
  spread?: number;
  /** Sweep and haze drift speed multiplier */
  speed?: number;
  /** Light shaft tint color */
  beamColor?: string;
  /** Dark studio backdrop fill color */
  backgroundColor?: string;
  /** Volumetric luminance multiplier */
  intensity?: number;
  /** Enable pointer-driven emitter tilt */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

const LIGHT_BEAMS_FRAGMENT_SHADER = `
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
uniform float u_beamCount;
uniform float u_spread;
uniform float u_intensity;
uniform vec3 u_beamColor;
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
  float val = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 3; i++) {
    val += amp * valueNoise(p);
    p = rot * p * 2.04 + vec2(9.2, 4.7);
    amp *= 0.5;
  }
  return val;
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  float t = u_time * 0.72;

  float tiltInput = (u_mouse.x - 0.5) * 2.0 * u_mouse_energy * u_interactive;
  float pitchInput = (u_mouse.y - 0.5) * u_mouse_energy * u_interactive;

  vec2 p = vec2(v_uv.x * aspect, v_uv.y);
  vec2 origin = vec2((0.5 + tiltInput * 0.22) * aspect, 1.18 + pitchInput * 0.08);
  vec2 dir = p - origin;
  float dist = length(dir);
  float angle = atan(dir.x, max(-dir.y, 0.001));

  float beamAccum = 0.0;
  float coreAccum = 0.0;
  float countDenom = max(u_beamCount - 1.0, 1.0);

  for (int i = 0; i < 10; i++) {
    float fi = float(i);
    if (fi >= u_beamCount) break;

    float cIdx = (fi / countDenom) - 0.5;
    float baseAngle = cIdx * u_spread * 1.45;
    float sweep = sin(t * (0.42 + fi * 0.08) + fi * 1.85) * 0.14 * u_spread - tiltInput * 0.16;
    float width = 0.042 + u_spread * 0.068 + 0.012 * sin(fi * 2.3 + t * 0.35);

    float angDiff = angle - (baseAngle + sweep);
    float outerCone = exp(-(angDiff * angDiff) / max(width * width * 0.72, 0.0001));
    float coreRay = exp(-(angDiff * angDiff) / max(width * width * 0.06, 0.00005)) * 0.45;
    float shimmer = 0.78 + 0.22 * sin(t * 0.65 + fi * 2.1);

    beamAccum += (outerCone * 0.58 + coreRay) * shimmer;
    coreAccum += coreRay * shimmer;
  }

  float n1 = fbm(vec2(p.x * 2.4 - t * 0.08, p.y * 2.0 + t * 0.05));
  float n2 = fbm(vec2(p.x * 5.0 + t * 0.11, p.y * 3.6 - t * 0.06));
  float haze = 0.52 + 0.48 * (n1 * 0.68 + n2 * 0.32);

  float distAtt = exp(-dist * 0.78) * smoothstep(0.0, 0.26, v_uv.y + 0.05);
  float fixtureGlow = exp(-length(p - vec2(origin.x, 1.02)) * 3.1) * 0.42;

  float totalLight = (beamAccum * haze * distAtt + fixtureGlow * 0.55) * u_intensity;
  float mapped = totalLight / (1.0 + totalLight * 0.35);

  vec3 shaftTint = mix(u_beamColor, vec3(0.92, 0.96, 1.0), clamp(coreAccum * 0.55 * distAtt, 0.0, 0.85));
  vec3 col = u_backgroundColor + shaftTint * mapped;

  float dither = (hash12(gl_FragCoord.xy) - 0.5) * 0.008;
  col += dither;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const LightBeams: React.FC<LightBeamsProps> = ({
  beamCount = 5,
  spread = 0.42,
  speed = 0.7,
  beamColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  intensity = 0.85,
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ShaderCanvasController | null>(null);

  const propsRef = useRef({
    beamCount,
    spread,
    speed,
    beamColor,
    backgroundColor,
    intensity,
    interactive,
  });

  propsRef.current = {
    beamCount,
    spread,
    speed,
    beamColor,
    backgroundColor,
    intensity,
    interactive,
  };

  useEffect(() => {
    controllerRef.current?.requestRender();
  }, [beamCount, spread, speed, beamColor, backgroundColor, intensity, interactive]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const controller = setupShaderCanvas({
      canvas,
      container,
      fragmentShader: LIGHT_BEAMS_FRAGMENT_SHADER,
      initialTime: 1.8,
      getSpeed: () => {
        const s = propsRef.current.speed;
        return Number.isFinite(s) ? Math.max(0, s) : 0.7;
      },
      isInteractive: () => propsRef.current.interactive,
      getUniforms: () => {
        const cur = propsRef.current;
        return {
          u_beamCount: Number.isFinite(cur.beamCount)
            ? Math.max(2, Math.min(10, Math.round(cur.beamCount)))
            : 5,
          u_spread: Number.isFinite(cur.spread)
            ? Math.max(0.1, Math.min(1.0, cur.spread))
            : 0.42,
          u_intensity: Number.isFinite(cur.intensity)
            ? Math.max(0.1, Math.min(2.0, cur.intensity))
            : 0.85,
          u_beamColor: hexToVec3(cur.beamColor, [59 / 255, 130 / 255, 246 / 255]),
          u_backgroundColor: hexToVec3(cur.backgroundColor, [10 / 255, 11 / 255, 14 / 255]),
          u_interactive: cur.interactive ? 1 : 0,
        };
      },
      renderFallback: (ctx: CanvasRenderingContext2D, frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const [bgr, bgg, bgb] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
        const [lr, lg, lb] = hexToRgbBytes(cur.beamColor, [59, 130, 246]);

        ctx.fillStyle = `rgb(${bgr}, ${bgg}, ${bgb})`;
        ctx.fillRect(0, 0, frame.width, frame.height);

        const count = Math.max(2, Math.min(10, Math.round(cur.beamCount)));
        const t = frame.time * 0.72;
        const tilt = cur.interactive
          ? (frame.pointerX - 0.5) * 2 * frame.pointerEnergy
          : 0;

        const originX = frame.width * (0.5 + tilt * 0.22);
        const originY = -frame.height * 0.14;
        const len = frame.height * 1.25;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        for (let i = 0; i < count; i += 1) {
          const cIdx = i / Math.max(count - 1, 1) - 0.5;
          const baseAng = cIdx * cur.spread * 1.4;
          const sweep =
            Math.sin(t * (0.42 + i * 0.08) + i * 1.85) * 0.14 * cur.spread - tilt * 0.15;
          const centerAng = Math.PI * 0.5 - (baseAng + sweep);
          const halfSpan = 0.05 + cur.spread * 0.08;

          const x1 = originX + Math.cos(centerAng - halfSpan) * len;
          const y1 = originY + Math.sin(centerAng - halfSpan) * len;
          const x2 = originX + Math.cos(centerAng + halfSpan) * len;
          const y2 = originY + Math.sin(centerAng + halfSpan) * len;

          const grad = ctx.createLinearGradient(originX, 0, originX, frame.height);
          const alpha = Math.min(0.45, 0.2 * cur.intensity);
          grad.addColorStop(0, `rgba(${lr}, ${lg}, ${lb}, ${alpha})`);
          grad.addColorStop(0.55, `rgba(${lr}, ${lg}, ${lb}, ${alpha * 0.42})`);
          grad.addColorStop(1, `rgba(${lr}, ${lg}, ${lb}, 0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(originX, originY);
          ctx.lineTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.closePath();
          ctx.fill();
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
