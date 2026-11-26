import React, { useEffect, useRef } from 'react';
import {
  hexToRgbBytes,
  hexToVec3,
  setupShaderCanvas,
  type ShaderCanvasController,
  type ShaderFrameContext,
} from '../webgl/shaderUtils';

export interface WarpTunnelProps {
  /** Helical angular twist rate along tunnel depth (-2.0 to 2.0) */
  twist?: number;
  /** Frequency of luminous structural ring ribs along depth (4 to 20) */
  ringDensity?: number;
  /** Forward traversal speed multiplier */
  speed?: number;
  /** Structural cylindrical wall and rib color */
  tunnelColor?: string;
  /** Helical energy filament and ring crest accent color */
  accentColor?: string;
  /** Deep void vanishing core and backdrop color */
  backgroundColor?: string;
  /** Enable pointer steering of the curved tunnel vanishing axis */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

const WARP_TUNNEL_FRAGMENT_SHADER = `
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
uniform float u_twist;
uniform float u_ringDensity;
uniform vec3 u_tunnelColor;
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
    p = rot * p * 2.02 + vec2(5.9, 13.3);
    amp *= 0.5;
  }
  return value;
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 uv = (v_uv - 0.5) * vec2(aspect, 1.0) * 2.0;

  float t = u_time * 1.15;
  vec2 steer = (u_mouse - 0.5) * 2.0 * u_mouse_energy * u_interactive;

  // Progressive depth-coupled centerline bend for organic 3D steering
  float rawR = max(length(uv), 0.04);
  float approxDepth = clamp(0.9 / rawR, 0.0, 12.0);
  vec2 bendOffset = steer * 0.44 * (1.0 - 1.0 / (1.0 + approxDepth * 0.36));
  vec2 p = uv - bendOffset;

  float r = length(p);
  float safeR = max(r, 0.032);
  float z = 1.15 / safeR + t * 1.65;
  float angle = (abs(p.x) + abs(p.y)) > 0.0001 ? atan(p.y, p.x) : 0.0;

  // Seamless periodic cylindrical twist
  float twistedAngle = angle + z * u_twist * 0.28 + sin(z * 0.35 - t * 0.8) * 0.16;
  vec2 cylDir = vec2(cos(twistedAngle), sin(twistedAngle));

  // Periodic FBM wall strata without atan branch seam
  float wallNoise = fbm(cylDir * 2.1 + vec2(z * 0.42, -t * 0.35));
  float fineNoise = valueNoise(cylDir * 5.2 + vec2(z * 0.85, t * 0.2));

  // Luminous structural ring ribs along depth
  float ringPhase = z * (u_ringDensity * 0.38);
  float ringWave = 0.5 + 0.5 * cos(ringPhase);
  float sharpRing = pow(max(ringWave, 0.0001), 14.0);
  float softRing = pow(max(ringWave, 0.0001), 3.0) * 0.35;

  // Helical longitudinal filaments and conduit struts
  float filamentA = pow(max(0.5 + 0.5 * cos(twistedAngle * 8.0 + wallNoise * 1.6), 0.0001), 16.0);
  float filamentB = pow(max(0.5 + 0.5 * cos(twistedAngle * 16.0 - fineNoise * 1.2 + z * 0.2), 0.0001), 22.0);
  float filaments = filamentA * 0.85 + filamentB * 0.48;

  // Traveling energy pulses racing down the conduit
  float pulse = 0.62 + 0.38 * sin(z * 1.4 - t * 3.8 + wallNoise * 2.5);
  float wallGlow = (0.18 + 0.48 * wallNoise) * pulse;

  // Depth fog & core aperture smoothing
  float depthAtten = smoothstep(0.035, 0.26, r);
  float nearFade = smoothstep(2.4, 0.22, r);
  float coreBloom = exp(-r * 5.2) * 0.72;

  vec3 baseWall = mix(u_backgroundColor, u_tunnelColor, clamp(wallGlow * 0.82 + softRing * 0.65, 0.0, 1.0));
  vec3 hotAccent = mix(u_accentColor, vec3(0.93, 0.96, 1.0), 0.45);

  vec3 col = mix(u_backgroundColor, baseWall, depthAtten);
  col += u_tunnelColor * sharpRing * 0.92 * depthAtten;
  col += u_accentColor * filaments * (0.65 + 0.55 * sharpRing) * depthAtten;
  col += hotAccent * (sharpRing * filaments * 1.35 + coreBloom * 0.45);
  col += u_tunnelColor * coreBloom * 0.55;

  // Subtle rim vignette preserving center tunnel focus
  col = mix(u_backgroundColor, col, clamp(nearFade + 0.32, 0.0, 1.0));

  float dither = (hash12(gl_FragCoord.xy + fract(t * 7.3) * 80.0) - 0.5) * 0.007;
  col += dither;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const WarpTunnel: React.FC<WarpTunnelProps> = ({
  twist = 0.8,
  ringDensity = 10,
  speed = 1.0,
  tunnelColor = '#2563EB',
  accentColor = '#60A5FA',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ShaderCanvasController | null>(null);

  const propsRef = useRef({
    twist,
    ringDensity,
    speed,
    tunnelColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    twist,
    ringDensity,
    speed,
    tunnelColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    controllerRef.current?.requestRender();
  }, [twist, ringDensity, speed, tunnelColor, accentColor, backgroundColor, interactive]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const controller = setupShaderCanvas({
      canvas,
      container,
      fragmentShader: WARP_TUNNEL_FRAGMENT_SHADER,
      initialTime: 1.9,
      getSpeed: () => {
        const s = propsRef.current.speed;
        return Number.isFinite(s) ? Math.max(0, s) : 1.0;
      },
      isInteractive: () => propsRef.current.interactive,
      getUniforms: () => {
        const cur = propsRef.current;
        return {
          u_twist: Number.isFinite(cur.twist)
            ? Math.max(-2.5, Math.min(2.5, cur.twist))
            : 0.8,
          u_ringDensity: Number.isFinite(cur.ringDensity)
            ? Math.max(4, Math.min(24, cur.ringDensity))
            : 10,
          u_tunnelColor: hexToVec3(cur.tunnelColor, [37 / 255, 99 / 255, 235 / 255]),
          u_accentColor: hexToVec3(cur.accentColor, [96 / 255, 165 / 255, 250 / 255]),
          u_backgroundColor: hexToVec3(cur.backgroundColor, [10 / 255, 11 / 255, 14 / 255]),
          u_interactive: cur.interactive ? 1 : 0,
        };
      },
      renderFallback: (ctx: CanvasRenderingContext2D, frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
        const [tR, tG, tB] = hexToRgbBytes(cur.tunnelColor, [37, 99, 235]);
        const [aR, aG, aB] = hexToRgbBytes(cur.accentColor, [96, 165, 250]);

        ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
        ctx.fillRect(0, 0, frame.width, frame.height);

        const safeTwist = Number.isFinite(cur.twist) ? Math.max(-2.5, Math.min(2.5, cur.twist)) : 0.8;
        const safeRings = Number.isFinite(cur.ringDensity) ? Math.max(4, Math.min(20, Math.round(cur.ringDensity))) : 10;
        const t = frame.time * 0.9;
        const steerX = cur.interactive ? (frame.pointerX - 0.5) * frame.pointerEnergy * frame.width * 0.24 : 0;
        const steerY = cur.interactive ? (frame.pointerY - 0.5) * frame.pointerEnergy * frame.height * 0.24 : 0;

        const baseCx = frame.width * 0.5;
        const baseCy = frame.height * 0.5;
        const maxR = Math.hypot(frame.width, frame.height) * 0.62;

        // Core bloom
        const coreGrad = ctx.createRadialGradient(
          baseCx + steerX,
          baseCy + steerY,
          2,
          baseCx + steerX,
          baseCy + steerY,
          maxR * 0.45,
        );
        coreGrad.addColorStop(0, `rgba(${aR}, ${aG}, ${aB}, 0.42)`);
        coreGrad.addColorStop(0.35, `rgba(${tR}, ${tG}, ${tB}, 0.16)`);
        coreGrad.addColorStop(1, `rgba(${bgR}, ${bgG}, ${bgB}, 0)`);
        ctx.fillStyle = coreGrad;
        ctx.fillRect(0, 0, frame.width, frame.height);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // Twisting radial filaments
        const strandCount = 12;
        for (let s = 0; s < strandCount; s += 1) {
          const baseAng = (s / strandCount) * Math.PI * 2;
          ctx.strokeStyle = `rgba(${aR}, ${aG}, ${aB}, 0.28)`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          for (let step = 0; step <= 18; step += 1) {
            const pNorm = step / 18;
            const depthR = Math.pow(pNorm, 1.85) * maxR;
            const bend = 1 - pNorm;
            const cx = baseCx + steerX * bend;
            const cy = baseCy + steerY * bend;
            const ang = baseAng + (1 - pNorm) * safeTwist * 2.2 + t * 0.25;
            const px = cx + Math.cos(ang) * depthR;
            const py = cy + Math.sin(ang) * depthR;
            if (step === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }

        // Perspective receding rings
        for (let i = 0; i < safeRings; i += 1) {
          const phase = (i / safeRings + t * 0.45) % 1;
          const radius = Math.pow(phase, 2.2) * maxR;
          const bend = 1 - phase;
          const cx = baseCx + steerX * bend;
          const cy = baseCy + steerY * bend;
          const alpha = Math.sin(phase * Math.PI) * 0.65;

          ctx.strokeStyle = `rgba(${tR}, ${tG}, ${tB}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1 + phase * 2.2;
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(2, radius), 0, Math.PI * 2);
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
