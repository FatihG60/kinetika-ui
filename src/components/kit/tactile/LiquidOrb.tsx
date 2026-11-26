import React, { useEffect, useRef } from 'react';
import {
  hexToRgbBytes,
  hexToVec3,
  setupShaderCanvas,
  type ShaderCanvasController,
  type ShaderFrameContext,
} from '../webgl/shaderUtils';

export interface LiquidOrbProps {
  /** Relative diameter scale of the 3D orb (0.5 to 1.5) */
  orbScale?: number;
  /** Organic 3D surface displacement amplitude */
  distort?: number;
  /** Surface undulation speed multiplier */
  speed?: number;
  /** Atmospheric Fresnel rim and outer halo intensity */
  glowIntensity?: number;
  /** Deep interior core color */
  coreColor?: string;
  /** Iridescent rim and subsurface accent color */
  accentColor?: string;
  /** Opaque stage background color */
  backgroundColor?: string;
  /** Enable pointer-tracked specular light and subtle tilt */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

const LIQUID_ORB_FRAGMENT_SHADER = `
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
uniform float u_orbScale;
uniform float u_distort;
uniform float u_glowIntensity;
uniform vec3 u_coreColor;
uniform vec3 u_accentColor;
uniform vec3 u_backgroundColor;
uniform float u_interactive;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float gyroid(vec3 p) {
  return dot(sin(p), cos(p.yzx));
}

float mapOrb(vec3 p, float R, float t, vec3 pointerBias) {
  vec3 q = p + pointerBias;
  float d1 = gyroid(q * 3.1 + vec3(t * 0.82, -t * 0.64, t * 0.44));
  float d2 = gyroid(q * 5.9 + vec3(-t * 1.05, t * 0.88, -t * 0.72)) * 0.44;
  float d3 = gyroid(q * 10.2 + vec3(t * 1.25, t * 0.56, t * 1.05)) * 0.16;
  float disp = (d1 + d2 + d3) * 0.056 * u_distort * R;
  return length(p) - R + disp;
}

vec3 calcNormal(vec3 p, float R, float t, vec3 pointerBias) {
  const float eps = 0.0025;
  vec2 k = vec2(1.0, -1.0);
  vec3 n =
    k.xyy * mapOrb(p + k.xyy * eps, R, t, pointerBias) +
    k.yyx * mapOrb(p + k.yyx * eps, R, t, pointerBias) +
    k.yxy * mapOrb(p + k.yxy * eps, R, t, pointerBias) +
    k.xxx * mapOrb(p + k.xxx * eps, R, t, pointerBias);
  return n / max(length(n), 0.0001);
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 uv = (v_uv - 0.5) * vec2(aspect, 1.0) * 2.0;

  float t = u_time * 0.85;
  vec2 mouseOffset = (u_mouse - 0.5) * 2.0 * u_mouse_energy * u_interactive;

  float R = 0.56 * u_orbScale;
  vec3 ro = vec3(0.0, 0.0, 2.35);
  vec3 rd = normalize(vec3(uv, -1.95));
  vec3 pointerBias = vec3(-mouseOffset.x * 0.24, -mouseOffset.y * 0.24, 0.0);

  // Bounding sphere intersection for fast analytical halo and ray start
  float boundR = R * (1.0 + 0.34 * u_distort) + 0.08;
  float b = dot(ro, rd);
  float c = dot(ro, ro) - boundR * boundR;
  float disc = b * b - c;

  float screenDist = length(uv);
  float rimRadial = max(screenDist - R * 0.72, 0.0);
  float halo = exp(-rimRadial * 4.4) * 0.38 * u_glowIntensity;

  vec3 col = u_backgroundColor + u_accentColor * halo;

  if (disc >= 0.0) {
    float tMarch = max(0.0, -b - sqrt(max(disc, 0.0)));
    float tMax = -b + sqrt(max(disc, 0.0));
    bool hit = false;

    for (int i = 0; i < 36; i++) {
      vec3 pos = ro + rd * tMarch;
      float d = mapOrb(pos, R, t, pointerBias);
      if (d < 0.0018) {
        hit = true;
        break;
      }
      tMarch += d * 0.72;
      if (tMarch > tMax) break;
    }

    if (hit) {
      vec3 pos = ro + rd * tMarch;
      vec3 N = calcNormal(pos, R, t, pointerBias);
      vec3 V = -rd;

      float nDotV = clamp(dot(N, V), 0.0, 1.0);
      float fresnel = pow(max(1.0 - nDotV, 0.0001), 2.65);

      vec3 lightDir = normalize(vec3(mouseOffset.x * 1.45 + 0.38, mouseOffset.y * 1.45 + 0.48, 1.25));
      vec3 fillDir = normalize(vec3(-0.85, -0.65, 0.55));
      vec3 H = normalize(lightDir + V);

      float wrapDiff = clamp((dot(N, lightDir) + 0.45) / 1.45, 0.0, 1.0);
      float specTight = pow(max(dot(N, H), 0.0001), 76.0);
      float specBroad = pow(max(dot(N, H), 0.0001), 16.0);
      float fillRim = pow(max(dot(N, fillDir), 0.0001), 2.5) * fresnel;

      float iridPhase = nDotV * 2.5 + gyroid(pos * 4.2 + vec3(t * 0.5)) * 0.65 + fresnel * 1.85;
      vec3 spectrum = 0.5 + 0.5 * cos(vec3(0.0, 1.25, 2.5) + iridPhase);
      vec3 iridTint = mix(u_accentColor, spectrum * u_accentColor + vec3(0.18, 0.32, 0.55) * spectrum, 0.45);

      vec3 bodyCol = mix(u_coreColor * 0.55, u_coreColor * 1.25, wrapDiff);
      bodyCol = mix(bodyCol, u_accentColor * 0.85, clamp(wrapDiff * 0.45 + fresnel * 0.55, 0.0, 1.0));
      bodyCol += iridTint * fresnel * (0.65 + 0.55 * u_glowIntensity);
      bodyCol += u_accentColor * fillRim * 0.48 * u_glowIntensity;
      bodyCol += mix(u_accentColor, vec3(0.95, 0.98, 1.0), 0.65) * specBroad * 0.36;
      bodyCol += vec3(0.97, 0.99, 1.0) * specTight * 1.05;

      // Subtle anti-aliased edge transition into outer bloom
      float edgeAlpha = smoothstep(0.0, 0.24, nDotV + 0.08);
      col = mix(col, bodyCol, edgeAlpha);
    }
  }

  float dither = (hash12(gl_FragCoord.xy) - 0.5) * 0.007;
  col += dither;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const LiquidOrb: React.FC<LiquidOrbProps> = ({
  orbScale = 1.0,
  distort = 0.35,
  speed = 1.0,
  glowIntensity = 0.9,
  coreColor = '#111C3D',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ShaderCanvasController | null>(null);

  const propsRef = useRef({
    orbScale,
    distort,
    speed,
    glowIntensity,
    coreColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    orbScale,
    distort,
    speed,
    glowIntensity,
    coreColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    controllerRef.current?.requestRender();
  }, [
    orbScale,
    distort,
    speed,
    glowIntensity,
    coreColor,
    accentColor,
    backgroundColor,
    interactive,
  ]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const controller = setupShaderCanvas({
      canvas,
      container,
      fragmentShader: LIQUID_ORB_FRAGMENT_SHADER,
      initialTime: 1.4,
      getSpeed: () => {
        const s = propsRef.current.speed;
        return Number.isFinite(s) ? Math.max(0, s) : 1.0;
      },
      isInteractive: () => propsRef.current.interactive,
      getUniforms: () => {
        const cur = propsRef.current;
        return {
          u_orbScale: Number.isFinite(cur.orbScale)
            ? Math.max(0.35, Math.min(1.6, cur.orbScale))
            : 1.0,
          u_distort: Number.isFinite(cur.distort)
            ? Math.max(0, Math.min(1.0, cur.distort))
            : 0.35,
          u_glowIntensity: Number.isFinite(cur.glowIntensity)
            ? Math.max(0, Math.min(2.0, cur.glowIntensity))
            : 0.9,
          u_coreColor: hexToVec3(cur.coreColor, [17 / 255, 28 / 255, 61 / 255]),
          u_accentColor: hexToVec3(cur.accentColor, [59 / 255, 130 / 255, 246 / 255]),
          u_backgroundColor: hexToVec3(cur.backgroundColor, [10 / 255, 11 / 255, 14 / 255]),
          u_interactive: cur.interactive ? 1 : 0,
        };
      },
      renderFallback: (ctx: CanvasRenderingContext2D, frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const [bgr, bgg, bgb] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
        const [cr, cg, cb] = hexToRgbBytes(cur.coreColor, [17, 28, 61]);
        const [ar, ag, ab] = hexToRgbBytes(cur.accentColor, [59, 130, 246]);

        ctx.fillStyle = `rgb(${bgr}, ${bgg}, ${bgb})`;
        ctx.fillRect(0, 0, frame.width, frame.height);

        const cx = frame.width * 0.5;
        const cy = frame.height * 0.5;
        const baseR = Math.min(frame.width, frame.height) * 0.27 * cur.orbScale;
        const t = frame.time * 1.1;

        // Outer halo
        const halo = ctx.createRadialGradient(cx, cy, baseR * 0.65, cx, cy, baseR * 1.85);
        halo.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, ${Math.min(0.45, 0.25 * cur.glowIntensity)})`);
        halo.addColorStop(1, `rgba(${ar}, ${ag}, ${ab}, 0)`);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 1.85, 0, Math.PI * 2);
        ctx.fill();

        // Organic radial silhouette
        const segs = 72;
        ctx.beginPath();
        for (let i = 0; i <= segs; i += 1) {
          const ang = (i / segs) * Math.PI * 2;
          const wobble =
            Math.sin(ang * 3 + t * 1.1) * 0.08 +
            Math.cos(ang * 5 - t * 0.85) * 0.045;
          const r = baseR * (1 + wobble * cur.distort * 1.5);
          const x = cx + Math.cos(ang) * r;
          const y = cy + Math.sin(ang) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();

        const lightX =
          cx +
          (cur.interactive ? (frame.pointerX - 0.5) * frame.pointerEnergy * baseR * 0.9 : 0) -
          baseR * 0.25;
        const lightY =
          cy +
          (cur.interactive ? (frame.pointerY - 0.5) * frame.pointerEnergy * baseR * 0.9 : 0) -
          baseR * 0.28;

        const bodyGrad = ctx.createRadialGradient(
          lightX,
          lightY,
          baseR * 0.08,
          cx,
          cy,
          baseR * 1.15,
        );
        bodyGrad.addColorStop(0, 'rgba(236, 238, 242, 0.92)');
        bodyGrad.addColorStop(0.28, `rgb(${ar}, ${ag}, ${ab})`);
        bodyGrad.addColorStop(0.75, `rgb(${cr}, ${cg}, ${cb})`);
        bodyGrad.addColorStop(1, `rgba(${ar}, ${ag}, ${ab}, 0.85)`);

        ctx.fillStyle = bodyGrad;
        ctx.fill();

        ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, ${Math.min(0.8, 0.45 * cur.glowIntensity)})`;
        ctx.lineWidth = 2;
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
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden bg-[#0A0B0E] ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};
