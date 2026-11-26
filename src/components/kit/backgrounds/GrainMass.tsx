import React, { useEffect, useRef } from 'react';
import {
  hexToRgbBytes,
  hexToVec3,
  setupShaderCanvas,
  type ShaderCanvasController,
  type ShaderFrameContext,
} from '../webgl/shaderUtils';

export interface GrainMassProps {
  /** Volumetric cloud coverage and density scale */
  density?: number;
  /** Plasma cloud evolution speed multiplier */
  speed?: number;
  /** Analog photographic film grain amplitude */
  grainAmount?: number;
  /** FBM billow folding and curl turbulence */
  turbulence?: number;
  /** Primary smoke / plasma volume color */
  massColor?: string;
  /** Gravitational rim & ionized core accent color */
  accentColor?: string;
  /** Opaque void background fill color */
  backgroundColor?: string;
  /** Enable pointer gravitational well and mass attraction */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

const GRAIN_MASS_FRAGMENT_SHADER = `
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
uniform float u_density;
uniform float u_grain;
uniform float u_turbulence;
uniform vec3 u_massColor;
uniform vec3 u_accentColor;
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
  for (int i = 0; i < 5; i++) {
    value += amp * valueNoise(p);
    p = rot * p * 2.04 + vec2(9.2, 14.3);
    amp *= 0.5;
  }
  return value;
}

float sampleMass(vec2 p, float t, float turb) {
  vec2 q = vec2(
    fbm(p * 1.05 + vec2(t * 0.14, -t * 0.11)),
    fbm(p * 1.05 + vec2(3.4 - t * 0.12, 7.1 + t * 0.15))
  );
  vec2 warped = p + (q - 0.5) * turb * 1.35;
  float core = fbm(warped * 1.3 + vec2(-t * 0.09, t * 0.07));
  float radial = exp(-dot(p, p) * 0.42);
  return clamp(core * 0.78 + radial * 0.36 - 0.18, 0.0, 1.0);
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = (v_uv - 0.5) * vec2(aspect, 1.0) * 2.2;

  vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0) * 2.2;
  vec2 toMouse = p - m;
  float distM = length(toMouse);

  // Gravitational pinch and gentle orbital swirl around pointer
  float grav = exp(-distM * distM * 1.85) * u_mouse_energy * u_interactive;
  float swirlAngle = grav * 0.95;
  float cs = cos(swirlAngle);
  float sn = sin(swirlAngle);
  p = m + mat2(cs, -sn, sn, cs) * (toMouse * (1.0 - grav * 0.28));

  float t = u_time * 0.55;
  float d0 = sampleMass(p, t, u_turbulence);
  // Directional finite-difference self-shadowing for volumetric smoke folds
  float dLight = sampleMass(p + vec2(0.085, 0.105), t, u_turbulence);
  float relief = clamp((d0 - dLight) * 3.2 + 0.48, 0.0, 1.0);

  float mass = clamp(pow(max(d0, 0.0001), max(0.35, 1.25 / max(u_density, 0.25))) * u_density * 1.12, 0.0, 1.0);
  float rim = smoothstep(0.18, 0.58, d0) * (1.0 - smoothstep(0.58, 0.92, d0));

  vec3 deepSmoke = mix(u_backgroundColor, u_massColor * 0.55, 0.65);
  vec3 litSmoke = mix(u_massColor, vec3(0.92, 0.94, 0.97), 0.28);
  vec3 smokeCol = mix(deepSmoke, litSmoke, relief);

  // Ionized accent glow concentrated along smoke crevices and pointer gravity ring
  smokeCol += u_accentColor * (rim * 0.32 + grav * (0.28 + 0.32 * d0));

  vec3 col = mix(u_backgroundColor, smokeCol, clamp(mass, 0.0, 1.0));

  // Soft vignette
  vec2 vigUv = v_uv - 0.5;
  col *= clamp(1.0 - dot(vigUv, vigUv) * 0.42, 0.58, 1.0);

  // Filmic analog silver-halide grain (higher presence in mid-tone smoke mass)
  float temporalSeed = fract(u_time * 23.17) * 97.0;
  float g1 = hash12(gl_FragCoord.xy + temporalSeed);
  float g2 = hash12(gl_FragCoord.xy * 0.5 + temporalSeed * 1.7);
  float filmGrain = (g1 * 0.65 + g2 * 0.35) - 0.5;
  col += filmGrain * u_grain * (0.45 + 0.85 * mass);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const GrainMass: React.FC<GrainMassProps> = ({
  density = 1.0,
  speed = 0.6,
  grainAmount = 0.08,
  turbulence = 1.3,
  massColor = '#9499A6',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ShaderCanvasController | null>(null);

  const propsRef = useRef({
    density,
    speed,
    grainAmount,
    turbulence,
    massColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    density,
    speed,
    grainAmount,
    turbulence,
    massColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    controllerRef.current?.requestRender();
  }, [
    density,
    speed,
    grainAmount,
    turbulence,
    massColor,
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
      fragmentShader: GRAIN_MASS_FRAGMENT_SHADER,
      initialTime: 2.8,
      getSpeed: () => {
        const s = propsRef.current.speed;
        return Number.isFinite(s) ? Math.max(0, s) : 0.6;
      },
      isInteractive: () => propsRef.current.interactive,
      getUniforms: () => {
        const cur = propsRef.current;
        return {
          u_density: Number.isFinite(cur.density)
            ? Math.max(0.25, Math.min(2.2, cur.density))
            : 1.0,
          u_grain: Number.isFinite(cur.grainAmount)
            ? Math.max(0, Math.min(0.25, cur.grainAmount))
            : 0.08,
          u_turbulence: Number.isFinite(cur.turbulence)
            ? Math.max(0.1, Math.min(3.0, cur.turbulence))
            : 1.3,
          u_massColor: hexToVec3(cur.massColor, [148 / 255, 153 / 255, 166 / 255]),
          u_accentColor: hexToVec3(cur.accentColor, [59 / 255, 130 / 255, 246 / 255]),
          u_backgroundColor: hexToVec3(cur.backgroundColor, [10 / 255, 11 / 255, 14 / 255]),
          u_interactive: cur.interactive ? 1 : 0,
        };
      },
      renderFallback: (ctx: CanvasRenderingContext2D, frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
        const [mR, mG, mB] = hexToRgbBytes(cur.massColor, [148, 153, 166]);
        const [aR, aG, aB] = hexToRgbBytes(cur.accentColor, [59, 130, 246]);

        ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
        ctx.fillRect(0, 0, frame.width, frame.height);

        const t = frame.time * 0.5;
        const dens = Number.isFinite(cur.density) ? Math.max(0.4, Math.min(1.8, cur.density)) : 1.0;
        const turb = Number.isFinite(cur.turbulence) ? Math.max(0.3, Math.min(2.5, cur.turbulence)) : 1.3;
        const pullX = cur.interactive ? (frame.pointerX - 0.5) * frame.pointerEnergy * frame.width * 0.22 : 0;
        const pullY = cur.interactive ? (frame.pointerY - 0.5) * frame.pointerEnergy * frame.height * 0.22 : 0;

        const lobes = [
          {
            x: frame.width * 0.45 + Math.sin(t * 0.7) * 32 * turb + pullX,
            y: frame.height * 0.48 + Math.cos(t * 0.6) * 24 * turb + pullY,
            r: Math.min(frame.width, frame.height) * 0.56 * Math.sqrt(dens),
            alpha: 0.42,
          },
          {
            x: frame.width * 0.58 + Math.cos(t * 0.85 + 1.1) * 36 * turb + pullX * 0.7,
            y: frame.height * 0.44 + Math.sin(t * 0.75 + 0.5) * 28 * turb + pullY * 0.7,
            r: Math.min(frame.width, frame.height) * 0.44 * Math.sqrt(dens),
            alpha: 0.34,
          },
          {
            x: frame.width * 0.36 + Math.sin(t * 0.9 + 2.2) * 28 * turb + pullX * 0.9,
            y: frame.height * 0.58 + Math.cos(t * 0.8 + 1.4) * 26 * turb + pullY * 0.9,
            r: Math.min(frame.width, frame.height) * 0.38 * Math.sqrt(dens),
            alpha: 0.28,
          },
        ];

        for (const lobe of lobes) {
          const g = ctx.createRadialGradient(lobe.x, lobe.y, 0, lobe.x, lobe.y, lobe.r);
          g.addColorStop(0, `rgba(${mR}, ${mG}, ${mB}, ${lobe.alpha})`);
          g.addColorStop(0.55, `rgba(${mR}, ${mG}, ${mB}, ${lobe.alpha * 0.38})`);
          g.addColorStop(1, `rgba(${mR}, ${mG}, ${mB}, 0)`);
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, frame.width, frame.height);
        }

        if (cur.interactive && frame.pointerEnergy > 0.02) {
          const px = frame.pointerX * frame.width;
          const py = frame.pointerY * frame.height;
          const pR = Math.min(frame.width, frame.height) * 0.34;
          const pg = ctx.createRadialGradient(px, py, 0, px, py, pR);
          pg.addColorStop(0, `rgba(${aR}, ${aG}, ${aB}, ${(0.28 * frame.pointerEnergy).toFixed(3)})`);
          pg.addColorStop(1, `rgba(${aR}, ${aG}, ${aB}, 0)`);
          ctx.fillStyle = pg;
          ctx.fillRect(0, 0, frame.width, frame.height);
        }

        if (cur.grainAmount > 0.005) {
          const grainDots = Math.min(360, Math.round(cur.grainAmount * 2000));
          ctx.fillStyle = `rgba(236, 238, 242, ${Math.min(0.18, cur.grainAmount * 1.1).toFixed(3)})`;
          for (let i = 0; i < grainDots; i += 1) {
            const gx = Math.abs(Math.sin((i + 1) * 12.9898 + t * 17.3) * 43758.5453) % 1;
            const gy = Math.abs(Math.cos((i + 1) * 78.233 + t * 11.1) * 19341.213) % 1;
            ctx.fillRect(gx * frame.width, gy * frame.height, 1.2, 1.2);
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
