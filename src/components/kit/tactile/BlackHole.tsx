import React, { useEffect, useRef } from 'react';
import {
  hexToRgbBytes,
  hexToVec3,
  setupShaderCanvas,
  type ShaderCanvasController,
  type ShaderFrameContext,
} from '../webgl/shaderUtils';

export interface BlackHoleProps {
  /** Normalized radius of the central event horizon shadow */
  horizonRadius?: number;
  /** Relativistic accretion disc and photon sphere luminance */
  discIntensity?: number;
  /** Orbital plasma swirl speed multiplier */
  spinSpeed?: number;
  /** Gravitational spacetime bending and Einstein ring strength */
  lensing?: number;
  /** Primary accretion plasma band color */
  discColor?: string;
  /** Hot photon-ring and Doppler-boosted crest accent color */
  accentColor?: string;
  /** Deep space background void color */
  backgroundColor?: string;
  /** Enable orbital tilt tracking around the pointer */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

const BLACK_HOLE_FRAGMENT_SHADER = `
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
uniform float u_horizonRadius;
uniform float u_discIntensity;
uniform float u_lensing;
uniform vec3 u_discColor;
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

float valueNoise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm2(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * valueNoise2(p);
    p = rot * p * 2.03 + vec2(7.1, 13.7);
    a *= 0.5;
  }
  return v;
}

vec3 sampleLensedBackground(vec3 dir, vec3 bgCol, vec3 discCol, vec3 accentCol) {
  float lon = (abs(dir.x) + abs(dir.z)) > 0.0001 ? atan(dir.z, dir.x) : 0.0;
  vec2 skyUv = vec2(lon, asin(clamp(dir.y, -0.999, 0.999)));
  vec3 col = bgCol;

  // Faint deep-space dust band
  float dust = fbm2(skyUv * 2.4 + vec2(1.7, -0.9));
  col += mix(discCol, accentCol, 0.4) * pow(max(dust, 0.0001), 2.8) * 0.12;

  // Two crisp procedural star strata warped by bent ray directions
  vec2 starGridA = skyUv * 36.0;
  vec2 idA = floor(starGridA);
  vec2 fA = fract(starGridA) - 0.5;
  float hA = hash12(idA);
  if (hA > 0.885) {
    vec2 jitter = vec2(hash12(idA + 13.1), hash12(idA + 29.7)) - 0.5;
    float d = length(fA - jitter * 0.55);
    float star = exp(-d * d * 85.0) * (0.45 + 0.55 * fract(hA * 31.7));
    vec3 starTint = mix(vec3(0.92, 0.95, 1.0), accentCol, fract(hA * 17.3) * 0.45);
    col += starTint * star * 1.15;
  }

  vec2 starGridB = skyUv * 74.0 + vec2(11.3, 4.7);
  vec2 idB = floor(starGridB);
  vec2 fB = fract(starGridB) - 0.5;
  float hB = hash12(idB);
  if (hB > 0.92) {
    vec2 jitter = vec2(hash12(idB + 5.1), hash12(idB + 19.3)) - 0.5;
    float d = length(fB - jitter * 0.5);
    float star = exp(-d * d * 110.0) * 0.55;
    col += vec3(0.85, 0.9, 1.0) * star;
  }

  return col;
}

vec3 evalAccretionDisc(vec3 hitP, vec3 rayDir, float rs, float t) {
  float r = length(hitP.xz);
  float rInner = rs * 1.46;
  float rOuter = rs * 4.45;
  if (r < rInner || r > rOuter) return vec3(0.0);

  float radialNorm = clamp((r - rInner) / max(rOuter - rInner, 0.001), 0.0, 1.0);
  float innerFade = smoothstep(rInner, rInner + rs * 0.28, r);
  float outerFade = pow(max(1.0 - radialNorm, 0.0001), 1.65);

  float angle = atan(hitP.z, hitP.x);
  // Differential Keplerian orbital velocity
  float kepler = t * 1.18 / pow(max(r / max(rs, 0.05), 0.7), 0.9);
  float spiralPhase = angle + kepler + log(max(r, 0.05)) * 3.8;

  vec2 swirlCoord = vec2(cos(spiralPhase), sin(spiralPhase)) * (1.2 + radialNorm * 2.2);
  float filaments = fbm2(swirlCoord * 1.8 + vec2(radialNorm * 5.2, -t * 0.25));
  float rings = 0.55 + 0.45 * sin(r * 24.0 - t * 1.4 + filaments * 2.8);
  float density = innerFade * outerFade * (0.35 + 0.65 * filaments) * (0.58 + 0.42 * rings);

  // Relativistic Doppler beaming: approaching plasma brightens and blue-shifts
  vec3 tangentVel = normalize(vec3(-hitP.z, 0.0, hitP.x));
  float doppler = dot(tangentVel, -rayDir);
  float beam = clamp(1.0 + doppler * 0.62, 0.36, 1.78);

  float heat = clamp((1.0 - radialNorm) * 0.85 + max(doppler, 0.0) * 0.35, 0.0, 1.0);
  vec3 hotWhite = mix(u_accentColor, vec3(0.95, 0.97, 1.0), 0.68);
  vec3 plasmaCol = mix(u_discColor, u_accentColor, smoothstep(0.15, 0.72, heat));
  plasmaCol = mix(plasmaCol, hotWhite, smoothstep(0.68, 1.0, heat) * 0.72);

  return plasmaCol * density * beam * u_discIntensity * 1.45;
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 uv = (v_uv - 0.5) * vec2(aspect, 1.0) * 2.0;

  float t = u_time;
  vec2 mouseOffset = (u_mouse - 0.5) * 2.0 * u_mouse_energy * u_interactive;

  float rs = clamp(u_horizonRadius, 0.08, 0.45) * 1.48;

  // Tilted observer camera framing the equatorial accretion plane
  float yaw = mouseOffset.x * 0.68 + sin(t * 0.16) * 0.07;
  float pitch = clamp(0.24 - mouseOffset.y * 0.42, -0.58, 0.78);
  float camDist = 3.25;

  vec3 ro = vec3(
    sin(yaw) * cos(pitch) * camDist,
    sin(pitch) * camDist,
    cos(yaw) * cos(pitch) * camDist
  );
  vec3 forward = normalize(-ro);
  vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, forward);

  vec3 dir = normalize(forward * 1.85 + right * uv.x + up * uv.y);
  vec3 pos = ro;

  vec3 accum = vec3(0.0);
  float minR = 100.0;
  bool captured = false;

  for (int i = 0; i < 38; i++) {
    float r = length(pos);
    minR = min(minR, r);

    if (r <= rs) {
      captured = true;
      break;
    }

    float dtStep = clamp((r - rs * 0.92) * 0.42, 0.052, 0.24);

    // Schwarzschild-style gravitational ray deflection toward singularity
    float gravPull = (rs * rs * u_lensing * 1.48) / max(r * r * r, 0.015);
    vec3 nextDir = normalize(dir - pos * gravPull * dtStep);
    vec3 nextPos = pos + nextDir * dtStep;

    // Exact crossing check against equatorial accretion plane (y = 0)
    if (pos.y * nextPos.y <= 0.0) {
      float frac = abs(pos.y) / max(abs(pos.y - nextPos.y), 0.0001);
      vec3 hitP = mix(pos, nextPos, clamp(frac, 0.0, 1.0));
      accum += evalAccretionDisc(hitP, nextDir, rs, t);
    }

    // Subtle volumetric corona near photon sphere and inner disc
    float rXZ = length(pos.xz);
    float corona = exp(-abs(pos.y) * 14.0) * smoothstep(rs * 1.35, rs * 2.1, rXZ) * exp(-(rXZ - rs * 1.4) * 1.25);
    accum += u_discColor * corona * 0.045 * u_discIntensity;

    pos = nextPos;
    dir = nextDir;

    if (r > 5.4 && dot(pos, dir) > 0.0) {
      break;
    }
  }

  // Sharp luminous Einstein photon ring hugging the event horizon shadow
  float photonSphere = rs * 1.36;
  float ringDelta = (minR - photonSphere) / max(rs * 0.14, 0.01);
  float photonRing = exp(-(ringDelta * ringDelta));
  vec3 ringTint = mix(u_discColor, mix(u_accentColor, vec3(0.96, 0.98, 1.0), 0.55), 0.65);

  vec3 col = vec3(0.0);
  if (!captured) {
    col = sampleLensedBackground(dir, u_backgroundColor, u_discColor, u_accentColor);
    col += ringTint * photonRing * 0.72 * u_discIntensity;
  } else {
    // Deep event horizon void with ultra-crisp inner grazing rim
    col = vec3(0.008, 0.01, 0.015);
    col += ringTint * photonRing * 0.35 * u_discIntensity;
  }

  // Tone-mapped relativistic plasma over background / shadow
  vec3 mappedPlasma = accum / (1.0 + accum * 0.42);
  col += mappedPlasma;

  // Soft outer gravitational halo glow
  float screenR = length(uv);
  float outerHalo = exp(-max(screenR - rs * 1.4, 0.0) * 2.8) * 0.16 * u_discIntensity;
  col += u_discColor * outerHalo * (captured ? 0.15 : 1.0);

  float dither = (hash13(vec3(gl_FragCoord.xy, fract(t * 7.3))) - 0.5) * 0.006;
  col += dither;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const BlackHole: React.FC<BlackHoleProps> = ({
  horizonRadius = 0.24,
  discIntensity = 1.1,
  spinSpeed = 0.8,
  lensing = 1.0,
  discColor = '#3B82F6',
  accentColor = '#93C5FD',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ShaderCanvasController | null>(null);

  const propsRef = useRef({
    horizonRadius,
    discIntensity,
    spinSpeed,
    lensing,
    discColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    horizonRadius,
    discIntensity,
    spinSpeed,
    lensing,
    discColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    controllerRef.current?.requestRender();
  }, [
    horizonRadius,
    discIntensity,
    spinSpeed,
    lensing,
    discColor,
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
      fragmentShader: BLACK_HOLE_FRAGMENT_SHADER,
      initialTime: 2.1,
      getSpeed: () => {
        const s = propsRef.current.spinSpeed;
        return Number.isFinite(s) ? Math.max(0, s) : 0.8;
      },
      isInteractive: () => propsRef.current.interactive,
      getUniforms: () => {
        const cur = propsRef.current;
        return {
          u_horizonRadius: Number.isFinite(cur.horizonRadius)
            ? Math.max(0.08, Math.min(0.42, cur.horizonRadius))
            : 0.24,
          u_discIntensity: Number.isFinite(cur.discIntensity)
            ? Math.max(0.1, Math.min(2.5, cur.discIntensity))
            : 1.1,
          u_lensing: Number.isFinite(cur.lensing)
            ? Math.max(0.1, Math.min(2.4, cur.lensing))
            : 1.0,
          u_discColor: hexToVec3(cur.discColor, [59 / 255, 130 / 255, 246 / 255]),
          u_accentColor: hexToVec3(cur.accentColor, [147 / 255, 197 / 255, 253 / 255]),
          u_backgroundColor: hexToVec3(cur.backgroundColor, [10 / 255, 11 / 255, 14 / 255]),
          u_interactive: cur.interactive ? 1 : 0,
        };
      },
      renderFallback: (ctx: CanvasRenderingContext2D, frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
        const [dR, dG, dB] = hexToRgbBytes(cur.discColor, [59, 130, 246]);
        const [aR, aG, aB] = hexToRgbBytes(cur.accentColor, [147, 197, 253]);

        ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
        ctx.fillRect(0, 0, frame.width, frame.height);

        const cx = frame.width * 0.5;
        const cy = frame.height * 0.5;
        const minDim = Math.min(frame.width, frame.height);
        const rShadow = minDim * Math.max(0.1, Math.min(0.38, cur.horizonRadius)) * 0.85;
        const tilt =
          cur.interactive && frame.pointerEnergy > 0.02
            ? (frame.pointerY - 0.5) * 0.45 * frame.pointerEnergy
            : 0.22;
        const yaw =
          cur.interactive && frame.pointerEnergy > 0.02
            ? (frame.pointerX - 0.5) * 0.35 * frame.pointerEnergy
            : 0;

        // Lensed background starfield
        const starCount = 90;
        for (let i = 0; i < starCount; i += 1) {
          const sx0 = (Math.sin(i * 12.9898) * 43758.5453) % 1;
          const sy0 = (Math.cos(i * 78.233) * 19341.213) % 1;
          let sx = Math.abs(sx0) * frame.width;
          let sy = Math.abs(sy0) * frame.height;
          const dx = sx - cx;
          const dy = sy - cy;
          const dist = Math.hypot(dx, dy);
          if (dist < rShadow * 1.15) continue;
          const push = (rShadow * rShadow * cur.lensing * 0.9) / Math.max(dist, 12);
          sx += (dx / dist) * push;
          sy += (dy / dist) * push;
          ctx.fillStyle = `rgba(${aR}, ${aG}, ${aB}, ${(0.25 + (i % 4) * 0.14).toFixed(2)})`;
          ctx.fillRect(sx, sy, 1.5, 1.5);
        }

        // Outer relativistic Einstein halo
        const halo = ctx.createRadialGradient(cx, cy, rShadow * 0.92, cx, cy, rShadow * 2.5);
        halo.addColorStop(0, `rgba(${aR}, ${aG}, ${aB}, ${Math.min(0.65, 0.38 * cur.discIntensity)})`);
        halo.addColorStop(0.35, `rgba(${dR}, ${dG}, ${dB}, ${Math.min(0.45, 0.25 * cur.discIntensity)})`);
        halo.addColorStop(1, `rgba(${dR}, ${dG}, ${dB}, 0)`);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, rShadow * 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Back lensed accretion arc
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(yaw * 0.45);
        ctx.strokeStyle = `rgba(${dR}, ${dG}, ${dB}, ${Math.min(0.8, 0.55 * cur.discIntensity)})`;
        ctx.lineWidth = rShadow * 0.24;
        ctx.beginPath();
        ctx.ellipse(0, 0, rShadow * 2.35, rShadow * (0.48 + Math.abs(tilt)), 0, Math.PI, Math.PI * 2);
        ctx.stroke();

        // Event horizon shadow + sharp photon ring
        ctx.fillStyle = '#040507';
        ctx.beginPath();
        ctx.arc(0, 0, rShadow, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(${aR}, ${aG}, ${aB}, ${Math.min(0.95, 0.72 * cur.discIntensity)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, rShadow * 1.04, 0, Math.PI * 2);
        ctx.stroke();

        // Front relativistic plasma band
        ctx.strokeStyle = `rgba(${aR}, ${aG}, ${aB}, ${Math.min(0.95, 0.78 * cur.discIntensity)})`;
        ctx.lineWidth = rShadow * 0.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, rShadow * 2.4, rShadow * (0.48 + Math.abs(tilt)), 0, 0, Math.PI);
        ctx.stroke();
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
