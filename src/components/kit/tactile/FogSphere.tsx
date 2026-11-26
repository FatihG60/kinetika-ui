import React, { useEffect, useRef } from 'react';
import {
  hexToRgbBytes,
  hexToVec3,
  setupShaderCanvas,
  type ShaderCanvasController,
  type ShaderFrameContext,
} from '../webgl/shaderUtils';

export interface FogSphereProps {
  /** Normalized 3D volumetric sphere radius scale (0.5 to 1.4) */
  sphereScale?: number;
  /** Internal FBM volumetric cloud optical density (0.4 to 2.0) */
  cloudDensity?: number;
  /** Internal 3D cloud swirl evolution speed multiplier */
  speed?: number;
  /** Volumetric interior mist and cloud tint color */
  fogColor?: string;
  /** Directional key-light scattering and Fresnel limb color */
  accentColor?: string;
  /** Dark studio backdrop fill color */
  backgroundColor?: string;
  /** Enable pointer directional key lighting */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

const FOG_SPHERE_FRAGMENT_SHADER = `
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
uniform float u_sphereScale;
uniform float u_cloudDensity;
uniform vec3 u_fogColor;
uniform vec3 u_accentColor;
uniform vec3 u_backgroundColor;
uniform float u_interactive;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);

  float n000 = hash13(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash13(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash13(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash13(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash13(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash13(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash13(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash13(i + vec3(1.0, 1.0, 1.0));

  float nx00 = mix(n000, n100, u.x);
  float nx10 = mix(n010, n110, u.x);
  float nx01 = mix(n001, n101, u.x);
  float nx11 = mix(n011, n111, u.x);

  float nxy0 = mix(nx00, nx10, u.y);
  float nxy1 = mix(nx01, nx11, u.y);

  return mix(nxy0, nxy1, u.z);
}

float fbm3(vec3 p) {
  float value = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 3; i++) {
    value += amp * valueNoise3(p);
    p = p * 2.06 + vec3(7.3, 13.1, 5.7);
    amp *= 0.5;
  }
  return value;
}

vec3 swirlPoint(vec3 p, float t, float rNorm) {
  float a = t * 0.42 + (1.0 - rNorm) * 1.25;
  float ca = cos(a);
  float sa = sin(a);
  mat2 rotY = mat2(ca, -sa, sa, ca);
  p.xz = rotY * p.xz;

  float b = t * 0.24;
  float cb = cos(b);
  float sb = sin(b);
  p.yz = mat2(cb, -sb, sb, cb) * p.yz;
  return p;
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 uv = (v_uv - 0.5) * vec2(aspect, 1.0) * 2.0;

  float t = u_time * 0.72;
  vec2 mouseOffset = (u_mouse - 0.5) * 2.0 * u_mouse_energy * u_interactive;

  // Directional key light tracks pointer smoothly, falling back to upper-right studio angle
  vec3 idleLight = normalize(vec3(0.55 + sin(t * 0.25) * 0.2, 0.62, 0.78));
  vec3 pointerLight = normalize(vec3(mouseOffset.x * 1.55, mouseOffset.y * 1.55, 0.85));
  vec3 lightDir = normalize(mix(idleLight, pointerLight, u_mouse_energy * u_interactive));

  vec3 ro = vec3(0.0, 0.0, 2.75);
  vec3 rd = normalize(vec3(uv, -1.85));

  float R = clamp(u_sphereScale, 0.4, 1.5) * 0.88;

  // Analytical ray-sphere intersection
  float b = dot(ro, rd);
  float c = dot(ro, ro) - R * R;
  float disc = b * b - c;

  vec3 col = u_backgroundColor;

  // Soft outer atmospheric limb halo around the sphere
  vec3 closestPt = ro - rd * (-b);
  float closestApproach = length(closestPt);
  float outerDist = max(closestApproach - R, 0.0);
  vec3 rimDir = closestApproach > 0.0001 ? closestPt / closestApproach : vec3(0.0, 0.0, 1.0);
  float outerKeyAlign = 0.45 + 0.55 * max(dot(rimDir, lightDir), 0.0);
  float outerHalo = exp(-outerDist * 6.8) * 0.26 * outerKeyAlign * clamp(u_cloudDensity * 0.75, 0.3, 1.4);
  col += mix(u_fogColor, u_accentColor, 0.65) * outerHalo;

  if (disc > 0.0) {
    float sqrtDisc = sqrt(disc);
    float tNear = max(0.0, -b - sqrtDisc);
    float tFar = -b + sqrtDisc;
    float chordLen = max(tFar - tNear, 0.001);

    const int STEPS = 20;
    float stepLen = chordLen / float(STEPS);

    vec3 hitPos = ro + rd * tNear;
    vec3 surfaceNormal = normalize(hitPos);
    float nDotV = max(dot(surfaceNormal, -rd), 0.0);
    float fresnel = pow(max(1.0 - nDotV, 0.0001), 2.5);
    float keyFresnel = 0.35 + 0.65 * max(dot(surfaceNormal, lightDir), 0.0);

    vec3 accum = vec3(0.0);
    float transmittance = 1.0;

    for (int i = 0; i < STEPS; i++) {
      float fi = (float(i) + 0.5) / float(STEPS);
      vec3 pos = ro + rd * (tNear + fi * chordLen);
      float rNorm = length(pos) / max(R, 0.01);

      // Soft translucent boundary envelope
      float envelope = smoothstep(1.0, 0.44, rNorm);
      vec3 sp = swirlPoint(pos / max(R, 0.01), t, rNorm);

      float dBase = fbm3(sp * 2.25 + vec3(0.0, -t * 0.24, t * 0.16));
      float dShadow = fbm3((sp + lightDir * 0.26) * 2.25 + vec3(0.0, -t * 0.24, t * 0.16));

      float cloud = smoothstep(0.24, 0.84, dBase) * envelope;
      float selfShadow = clamp(1.0 - (dShadow - dBase) * 2.1, 0.2, 1.0);
      float wrapDiffuse = clamp(dot(normalize(pos + vec3(0.0001)), lightDir) * 0.5 + 0.62, 0.18, 1.0);

      // Forward-scattering sheen when pointer light back-illuminates mist
      float fdScatter = max(dot(rd, lightDir), 0.0);
      float forwardScatter = fdScatter * fdScatter * fdScatter * 0.35;

      vec3 deepFog = u_fogColor * 0.58;
      vec3 litFog = mix(u_fogColor, u_accentColor, 0.58 * wrapDiffuse + forwardScatter);
      vec3 sampleColor = mix(deepFog, litFog, selfShadow * wrapDiffuse);

      float sampleAlpha = 1.0 - exp(-cloud * stepLen * u_cloudDensity * 2.55);
      accum += transmittance * sampleAlpha * sampleColor;
      transmittance *= (1.0 - sampleAlpha);
      if (transmittance < 0.02) break;
    }

    // Translucent composite over backdrop + Fresnel limb scattering
    col = col * transmittance + accum * 1.18;
    vec3 limbTint = mix(u_fogColor, u_accentColor, 0.82);
    col += limbTint * fresnel * keyFresnel * 0.72;
  }

  float dither = (hash12(gl_FragCoord.xy + fract(t * 7.9) * 84.0) - 0.5) * 0.007;
  col += dither;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const FogSphere: React.FC<FogSphereProps> = ({
  sphereScale = 0.9,
  cloudDensity = 1.1,
  speed = 0.6,
  fogColor = '#60A5FA',
  accentColor = '#ECEEF2',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ShaderCanvasController | null>(null);

  const propsRef = useRef({
    sphereScale,
    cloudDensity,
    speed,
    fogColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    sphereScale,
    cloudDensity,
    speed,
    fogColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    controllerRef.current?.requestRender();
  }, [sphereScale, cloudDensity, speed, fogColor, accentColor, backgroundColor, interactive]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const controller = setupShaderCanvas({
      canvas,
      container,
      fragmentShader: FOG_SPHERE_FRAGMENT_SHADER,
      initialTime: 2.0,
      getSpeed: () => {
        const s = propsRef.current.speed;
        return Number.isFinite(s) ? Math.max(0, s) : 0.6;
      },
      isInteractive: () => propsRef.current.interactive,
      getUniforms: () => {
        const cur = propsRef.current;
        return {
          u_sphereScale: Number.isFinite(cur.sphereScale)
            ? Math.max(0.4, Math.min(1.5, cur.sphereScale))
            : 0.9,
          u_cloudDensity: Number.isFinite(cur.cloudDensity)
            ? Math.max(0.3, Math.min(2.4, cur.cloudDensity))
            : 1.1,
          u_fogColor: hexToVec3(cur.fogColor, [96 / 255, 165 / 255, 250 / 255]),
          u_accentColor: hexToVec3(cur.accentColor, [236 / 255, 238 / 255, 242 / 255]),
          u_backgroundColor: hexToVec3(cur.backgroundColor, [10 / 255, 11 / 255, 14 / 255]),
          u_interactive: cur.interactive ? 1 : 0,
        };
      },
      renderFallback: (ctx: CanvasRenderingContext2D, frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
        const [fR, fG, fB] = hexToRgbBytes(cur.fogColor, [96, 165, 250]);
        const [aR, aG, aB] = hexToRgbBytes(cur.accentColor, [236, 238, 242]);

        ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
        ctx.fillRect(0, 0, frame.width, frame.height);

        const safeScale = Number.isFinite(cur.sphereScale)
          ? Math.max(0.5, Math.min(1.4, cur.sphereScale))
          : 0.9;
        const safeDensity = Number.isFinite(cur.cloudDensity)
          ? Math.max(0.4, Math.min(2.0, cur.cloudDensity))
          : 1.1;

        const cx = frame.width * 0.5;
        const cy = frame.height * 0.5;
        const radius = Math.min(frame.width, frame.height) * 0.34 * safeScale;
        const t = frame.time * 0.8;

        const lightX = cur.interactive && frame.pointerEnergy > 0.02
          ? cx + (frame.pointerX - 0.5) * radius * 1.4
          : cx + radius * 0.42;
        const lightY = cur.interactive && frame.pointerEnergy > 0.02
          ? cy + (frame.pointerY - 0.5) * radius * 1.4
          : cy - radius * 0.42;

        // Soft outer atmosphere halo
        const outer = ctx.createRadialGradient(cx, cy, radius * 0.85, cx, cy, radius * 1.38);
        outer.addColorStop(0, `rgba(${fR}, ${fG}, ${fB}, ${(0.22 * safeDensity).toFixed(3)})`);
        outer.addColorStop(1, `rgba(${bgR}, ${bgG}, ${bgB}, 0)`);
        ctx.fillStyle = outer;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 1.38, 0, Math.PI * 2);
        ctx.fill();

        // Clipped volumetric mist puffs
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.clip();

        ctx.globalCompositeOperation = 'lighter';
        const puffCount = 9;
        for (let i = 0; i < puffCount; i += 1) {
          const ang = (i / puffCount) * Math.PI * 2 + t * (0.28 + (i % 3) * 0.09);
          const dist = radius * (0.24 + 0.28 * Math.sin(i * 1.9 + t * 0.5));
          const px = cx + Math.cos(ang) * dist;
          const py = cy + Math.sin(ang) * dist;
          const pr = radius * (0.48 + 0.16 * Math.cos(i * 2.3 - t * 0.4));
          const puffGrad = ctx.createRadialGradient(px, py, 2, px, py, pr);
          const alpha = Math.min(0.4, 0.16 * safeDensity);
          puffGrad.addColorStop(0, `rgba(${fR}, ${fG}, ${fB}, ${alpha.toFixed(3)})`);
          puffGrad.addColorStop(1, `rgba(${fR}, ${fG}, ${fB}, 0)`);
          ctx.fillStyle = puffGrad;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }

        // Directional key scattering highlight
        const keyGrad = ctx.createRadialGradient(lightX, lightY, 4, lightX, lightY, radius * 1.35);
        keyGrad.addColorStop(0, `rgba(${aR}, ${aG}, ${aB}, 0.34)`);
        keyGrad.addColorStop(0.5, `rgba(${fR}, ${fG}, ${fB}, 0.14)`);
        keyGrad.addColorStop(1, `rgba(${bgR}, ${bgG}, ${bgB}, 0)`);
        ctx.fillStyle = keyGrad;
        ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
        ctx.restore();

        // Soft Fresnel limb rim
        ctx.strokeStyle = `rgba(${aR}, ${aG}, ${aB}, 0.42)`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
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
