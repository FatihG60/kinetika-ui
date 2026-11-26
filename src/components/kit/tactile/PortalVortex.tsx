import React, { useEffect, useRef } from 'react';
import {
  hexToRgbBytes,
  hexToVec3,
  setupShaderCanvas,
  type ShaderCanvasController,
  type ShaderFrameContext,
} from '../webgl/shaderUtils';

export interface PortalVortexProps {
  /** Normalized radius of the central dimensional aperture (0.15 to 0.45) */
  vortexRadius?: number;
  /** Rotational spiral swirl speed multiplier */
  swirlSpeed?: number;
  /** Number of symmetric logarithmic spiral arms (2 to 8) */
  spiralArms?: number;
  /** Primary vortex plasma ring color */
  ringColor?: string;
  /** Spark rim and high-energy filament crest color */
  accentColor?: string;
  /** Void backdrop fill color */
  backgroundColor?: string;
  /** Enable pointer gravitational pull on the portal aperture */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

const PORTAL_VORTEX_FRAGMENT_SHADER = `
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
uniform float u_vortexRadius;
uniform float u_spiralArms;
uniform vec3 u_ringColor;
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
    p = rot * p * 2.04 + vec2(11.3, 6.1);
    amp *= 0.5;
  }
  return value;
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 uv = (v_uv - 0.5) * vec2(aspect, 1.0) * 2.0;
  vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0) * 2.0;

  float t = u_time * 1.15;
  vec2 pull = m * u_mouse_energy * u_interactive;

  // Gravitational pointer pull subtly shifts aperture center and stretches outer field
  vec2 p = uv - pull * 0.24;
  float distRaw = length(p);
  p -= pull * 0.12 * exp(-distRaw * 1.4);

  float r = length(p);
  float safeR = max(r, 0.008);
  float angle = (abs(p.x) + abs(p.y)) > 0.0001 ? atan(p.y, p.x) : 0.0;

  float R = clamp(u_vortexRadius, 0.12, 0.5) * 1.45;

  // Seamless circular noise coordinates (zero atan branch cut)
  vec2 circ = vec2(cos(angle), sin(angle));
  vec2 spiralCoord = vec2(
    cos(angle - log(safeR) * 3.4 - t * 0.9),
    sin(angle - log(safeR) * 3.4 - t * 0.9)
  );

  float turb = fbm(spiralCoord * 2.4 + vec2(r * 2.8 - t * 0.65, t * 0.3));
  float fineSparks = fbm(circ * 5.2 + vec2(r * 6.5 - t * 1.4, -t * 0.85));

  // Logarithmic spiral arms swirling into the dark aperture
  float arms = max(2.0, floor(u_spiralArms + 0.5));
  float spiralPhase = angle * arms - log(safeR) * 5.6 - t * 1.85 + turb * 1.9;
  float armWave = 0.5 + 0.5 * cos(spiralPhase);
  float spiralFilaments = pow(max(armWave, 0.0001), 4.2) * (0.45 + 0.55 * turb);

  // Radial envelope: outer plasma filaments condense sharply onto the spark rim
  float outerEnv = exp(-max(r - R, 0.0) * 3.1) * smoothstep(R * 0.52, R * 0.96, r);
  float innerSwirl = exp(-abs(r - R * 0.62) * 5.5) * smoothstep(R * 0.28, R * 0.78, r) * 0.28;

  // Sharp incandescent spark rim around aperture edge
  float rimDelta = (r - R) / max(R * (0.11 + fineSparks * 0.07), 0.012);
  float sparkRim = exp(-(rimDelta * rimDelta)) * (0.72 + 0.55 * fineSparks);

  // Orbiting spark motes shedding tangentially from the rim
  float sparkGridAngle = angle * 18.0 - t * 2.8;
  float sparkDelta = (r - R * (1.06 + 0.16 * sin(t * 1.3 + angle * 3.0))) / max(R * 0.08, 0.01);
  float sparkRing = exp(-(sparkDelta * sparkDelta));
  float sparkDots = pow(max(0.5 + 0.5 * cos(sparkGridAngle + turb * 3.5), 0.0001), 28.0) * sparkRing;

  // Deep dark dimensional void core
  float voidMask = smoothstep(R * 0.42, R * 0.88, r);
  float subVoidHaze = fbm(spiralCoord * 3.1 + t * 0.4) * (1.0 - voidMask) * smoothstep(R * 0.12, R * 0.72, r);

  vec3 coreVoid = vec3(0.012, 0.015, 0.022);
  vec3 bg = mix(u_backgroundColor, coreVoid, 1.0 - voidMask);

  vec3 filamentCol = mix(u_ringColor, u_accentColor, clamp(spiralFilaments * 0.85, 0.0, 1.0));
  vec3 hotWhite = mix(u_accentColor, vec3(0.95, 0.98, 1.0), 0.65);

  vec3 energy = vec3(0.0);
  energy += filamentCol * (spiralFilaments * outerEnv * 1.35 + innerSwirl * (0.4 + 0.6 * spiralFilaments));
  energy += u_ringColor * exp(-max(r - R * 0.95, 0.0) * 2.6) * 0.34 * voidMask;
  energy += mix(u_ringColor, hotWhite, 0.55) * sparkRim * 1.15;
  energy += hotWhite * sparkDots * 1.35;
  energy += u_ringColor * subVoidHaze * 0.22;

  // Tone-mapped luminous composition over deep void
  vec3 mapped = energy / (1.0 + energy * 0.42);
  vec3 col = bg + mapped;

  // Subtle radial pull highlight toward pointer
  float pullGlow = exp(-length(uv - m) * 3.8) * 0.12 * u_mouse_energy * u_interactive;
  col += u_accentColor * pullGlow;

  float dither = (hash12(gl_FragCoord.xy + fract(t * 9.7) * 64.0) - 0.5) * 0.007;
  col += dither;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const PortalVortex: React.FC<PortalVortexProps> = ({
  vortexRadius = 0.3,
  swirlSpeed = 1.0,
  spiralArms = 4,
  ringColor = '#3B82F6',
  accentColor = '#93C5FD',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ShaderCanvasController | null>(null);

  const propsRef = useRef({
    vortexRadius,
    swirlSpeed,
    spiralArms,
    ringColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    vortexRadius,
    swirlSpeed,
    spiralArms,
    ringColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    controllerRef.current?.requestRender();
  }, [vortexRadius, swirlSpeed, spiralArms, ringColor, accentColor, backgroundColor, interactive]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const controller = setupShaderCanvas({
      canvas,
      container,
      fragmentShader: PORTAL_VORTEX_FRAGMENT_SHADER,
      initialTime: 2.3,
      getSpeed: () => {
        const s = propsRef.current.swirlSpeed;
        return Number.isFinite(s) ? Math.max(0, s) : 1.0;
      },
      isInteractive: () => propsRef.current.interactive,
      getUniforms: () => {
        const cur = propsRef.current;
        return {
          u_vortexRadius: Number.isFinite(cur.vortexRadius)
            ? Math.max(0.12, Math.min(0.48, cur.vortexRadius))
            : 0.3,
          u_spiralArms: Number.isFinite(cur.spiralArms)
            ? Math.max(2, Math.min(8, Math.round(cur.spiralArms)))
            : 4,
          u_ringColor: hexToVec3(cur.ringColor, [59 / 255, 130 / 255, 246 / 255]),
          u_accentColor: hexToVec3(cur.accentColor, [147 / 255, 197 / 255, 253 / 255]),
          u_backgroundColor: hexToVec3(cur.backgroundColor, [10 / 255, 11 / 255, 14 / 255]),
          u_interactive: cur.interactive ? 1 : 0,
        };
      },
      renderFallback: (ctx: CanvasRenderingContext2D, frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
        const [rR, rG, rB] = hexToRgbBytes(cur.ringColor, [59, 130, 246]);
        const [aR, aG, aB] = hexToRgbBytes(cur.accentColor, [147, 197, 253]);

        ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
        ctx.fillRect(0, 0, frame.width, frame.height);

        const safeRadius = Number.isFinite(cur.vortexRadius)
          ? Math.max(0.15, Math.min(0.45, cur.vortexRadius))
          : 0.3;
        const arms = Number.isFinite(cur.spiralArms)
          ? Math.max(2, Math.min(8, Math.round(cur.spiralArms)))
          : 4;

        const pullX = cur.interactive ? (frame.pointerX - 0.5) * frame.pointerEnergy * 42 : 0;
        const pullY = cur.interactive ? (frame.pointerY - 0.5) * frame.pointerEnergy * 42 : 0;
        const cx = frame.width * 0.5 + pullX;
        const cy = frame.height * 0.5 + pullY;
        const portalR = Math.min(frame.width, frame.height) * safeRadius * 0.85;
        const t = frame.time * 1.15;

        // Outer vortex plasma halo
        const halo = ctx.createRadialGradient(cx, cy, portalR * 0.7, cx, cy, portalR * 2.2);
        halo.addColorStop(0, `rgba(${aR}, ${aG}, ${aB}, 0.55)`);
        halo.addColorStop(0.35, `rgba(${rR}, ${rG}, ${rB}, 0.28)`);
        halo.addColorStop(1, `rgba(${bgR}, ${bgG}, ${bgB}, 0)`);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, portalR * 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Spiral energy arms
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let a = 0; a < arms; a += 1) {
          const baseAng = (a / arms) * Math.PI * 2 + t * 0.8;
          ctx.strokeStyle = `rgba(${aR}, ${aG}, ${aB}, 0.42)`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let s = 0; s <= 24; s += 1) {
            const p = s / 24;
            const r = portalR * (0.72 + p * 1.35);
            const ang = baseAng - p * 2.2;
            const x = cx + Math.cos(ang) * r;
            const y = cy + Math.sin(ang) * r;
            if (s === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.restore();

        // Dark core aperture + crisp spark rim
        ctx.fillStyle = '#040507';
        ctx.beginPath();
        ctx.arc(cx, cy, portalR * 0.82, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(${aR}, ${aG}, ${aB}, 0.88)`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, portalR, 0, Math.PI * 2);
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
