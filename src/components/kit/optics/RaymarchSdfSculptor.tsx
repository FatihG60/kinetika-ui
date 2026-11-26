import React, { useEffect, useRef, useState } from 'react';
import { Box, RotateCcw } from 'lucide-react';
import {
  hexToRgbBytes,
  hexToVec3,
  setupShaderCanvas,
  type ShaderCanvasController,
  type ShaderFrameContext,
} from '../webgl/shaderUtils';

export interface RaymarchSdfSculptorProps {
  /** Polynomial smooth-minimum (smin) blend radius between SDF primitives */
  smoothness?: number;
  /** Animation speed multiplier for orbital metaballs and rotation */
  speed?: number;
  /** Exponent controlling Fresnel grazing-angle rim illumination */
  fresnelPower?: number;
  /** Uniform scale factor for the SDF sculpture */
  primitiveScale?: number;
  /** Interior base shading color */
  coreColor?: string;
  /** Fresnel rim and specular highlight accent color */
  accentColor?: string;
  /** Enable pointer drag camera orbit and subtle hover parallax */
  interactive?: boolean;
  /** Incrementing key to reset camera orbit angles */
  replayKey?: number;
  /** Optional wrapper className */
  className?: string;
}

const RAYMARCH_SDF_FRAGMENT_SHADER = `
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
uniform vec2 u_orbit;
uniform float u_smoothness;
uniform float u_fresnelPower;
uniform float u_scale;
uniform vec3 u_coreColor;
uniform vec3 u_accentColor;
uniform float u_interactive;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
  float kk = max(k, 0.001);
  float h = clamp(0.5 + 0.5 * (b - a) / kk, 0.0, 1.0);
  return mix(b, a, h) - kk * h * (1.0 - h);
}

float sdSphere(vec3 p, float r) {
  return length(p) - r;
}

float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

float sdRoundBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

float mapScene(vec3 p) {
  float s = u_scale;
  float t = u_time * 0.7;

  // Primary tilted torus
  vec3 tp = p;
  tp.xz = rot2(t * 0.42) * tp.xz;
  tp.yz = rot2(0.58 + sin(t * 0.5) * 0.28) * tp.yz;
  float dTorus = sdTorus(tp, vec2(0.56, 0.16) * s);

  // Orbiting rounded cube
  vec3 bp = p - vec3(sin(t * 0.85) * 0.36, cos(t * 0.65) * 0.24, cos(t * 0.85) * 0.28) * s;
  bp.xy = rot2(t * 0.65) * bp.xy;
  bp.xz = rot2(t * 0.45) * bp.xz;
  float dBox = sdRoundBox(bp, vec3(0.20) * s, 0.055 * s);

  // Twin metaball spheres weaving through torus aperture
  vec3 m1 = p - vec3(cos(t * 1.15) * 0.52, sin(t * 0.92) * 0.42, sin(t * 1.15) * 0.32) * s;
  float dBall1 = sdSphere(m1, 0.21 * s);

  vec3 m2 = p - vec3(-cos(t * 0.88) * 0.44, -sin(t * 1.08) * 0.34, cos(t * 0.72) * 0.36) * s;
  float dBall2 = sdSphere(m2, 0.17 * s);

  float k = u_smoothness * s;
  float d = smin(dTorus, dBox, k);
  d = smin(d, dBall1, k);
  d = smin(d, dBall2, k);
  return d;
}

vec3 calcNormal(vec3 p) {
  const float eps = 0.0022;
  vec2 k = vec2(1.0, -1.0);
  vec3 n =
    k.xyy * mapScene(p + k.xyy * eps) +
    k.yyx * mapScene(p + k.yyx * eps) +
    k.yxy * mapScene(p + k.yxy * eps) +
    k.xxx * mapScene(p + k.xxx * eps);
  return n / max(length(n), 0.0001);
}

float calcAO(vec3 pos, vec3 nor) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 3; i++) {
    float h = 0.03 + 0.11 * float(i);
    float d = mapScene(pos + h * nor);
    occ += (h - d) * sca;
    sca *= 0.65;
  }
  return clamp(1.0 - 1.8 * occ, 0.15, 1.0);
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 uv = (v_uv - 0.5) * vec2(aspect, 1.0) * 2.0;

  vec2 mouseShift = (u_mouse - 0.5) * u_mouse_energy * u_interactive * 0.42;
  float yaw = u_orbit.x + mouseShift.x;
  float pitch = clamp(u_orbit.y - mouseShift.y, -1.15, 1.15);

  float camDist = 2.65;
  vec3 ro = vec3(0.0, 0.0, camDist);
  vec3 rd = normalize(vec3(uv, -1.85));

  // Orbit rotation around sculpture origin
  ro.yz = rot2(pitch) * ro.yz;
  rd.yz = rot2(pitch) * rd.yz;
  ro.xz = rot2(yaw) * ro.xz;
  rd.xz = rot2(yaw) * rd.xz;

  // Dark studio stage gradient
  float bgRad = length(uv);
  vec3 bg = vec3(0.039, 0.043, 0.055) + u_accentColor * exp(-bgRad * 2.1) * 0.075;
  vec3 col = bg;

  float tMarch = 0.5;
  bool hit = false;
  float minDist = 999.0;

  for (int i = 0; i < 48; i++) {
    vec3 p = ro + rd * tMarch;
    float d = mapScene(p);
    minDist = min(minDist, d);
    if (d < 0.0022) {
      hit = true;
      break;
    }
    tMarch += d * 0.88;
    if (tMarch > 5.2) break;
  }

  // Subtle volumetric optical glow around SDF silhouette
  float halo = exp(-max(minDist, 0.0) * 10.5) * 0.24;
  col += u_accentColor * halo;

  if (hit) {
    vec3 pos = ro + rd * tMarch;
    vec3 N = calcNormal(pos);
    vec3 V = -rd;
    float ao = calcAO(pos, N);

    vec3 keyDir = normalize(vec3(0.7, 0.85, 0.95));
    vec3 rimDir = normalize(vec3(-0.85, -0.35, -0.7));
    vec3 H = normalize(keyDir + V);

    float diff = clamp(dot(N, keyDir) * 0.5 + 0.5, 0.0, 1.0);
    float spec = pow(max(dot(N, H), 0.0001), 54.0);
    float specBroad = pow(max(dot(N, H), 0.0001), 14.0);

    float nDotV = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(max(1.0 - nDotV, 0.0001), u_fresnelPower);
    float backRim = clamp(dot(N, rimDir) * 0.5 + 0.5, 0.0, 1.0) * fresnel;

    vec3 irid = 0.5 + 0.5 * cos(vec3(0.0, 1.2, 2.4) + nDotV * 2.8 + pos.y * 1.9);
    vec3 rimCol = mix(u_accentColor, irid * 0.65 + u_accentColor * 0.65, 0.38);

    vec3 surface = mix(u_coreColor * 0.55, u_coreColor * 1.45, diff);
    surface = mix(surface, u_accentColor * 0.72, diff * 0.28);
    surface *= ao;
    surface += rimCol * fresnel * 0.92;
    surface += u_accentColor * backRim * 0.42;
    surface += mix(u_accentColor, vec3(0.95, 0.97, 1.0), 0.6) * specBroad * 0.28;
    surface += vec3(0.96, 0.98, 1.0) * spec * 0.88;

    float fog = clamp((tMarch - 1.9) / 2.9, 0.0, 1.0);
    col = mix(surface, bg, fog * 0.35);
  }

  col += (hash12(gl_FragCoord.xy) - 0.5) * 0.006;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function finiteOr(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

export const RaymarchSdfSculptor: React.FC<RaymarchSdfSculptorProps> = ({
  smoothness = 0.45,
  speed = 0.8,
  fresnelPower = 2.6,
  primitiveScale = 1.0,
  coreColor = '#162244',
  accentColor = '#3B82F6',
  interactive = true,
  replayKey = 0,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ShaderCanvasController | null>(null);
  const [engineMode, setEngineMode] = useState<'webgl' | 'fallback'>('webgl');

  const propsRef = useRef({
    smoothness,
    speed,
    fresnelPower,
    primitiveScale,
    coreColor,
    accentColor,
    interactive,
  });

  propsRef.current = {
    smoothness: clamp(finiteOr(smoothness, 0.45), 0.02, 1.0),
    speed: clamp(finiteOr(speed, 0.8), 0, 3),
    fresnelPower: clamp(finiteOr(fresnelPower, 2.6), 0.8, 6.0),
    primitiveScale: clamp(finiteOr(primitiveScale, 1.0), 0.4, 1.6),
    coreColor,
    accentColor,
    interactive,
  };

  const orbitRef = useRef({
    yaw: 0.42,
    pitch: 0.24,
    targetYaw: 0.42,
    targetPitch: 0.24,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    orbitRef.current.targetYaw = 0.42;
    orbitRef.current.targetPitch = 0.24;
    orbitRef.current.yaw = 0.42;
    orbitRef.current.pitch = 0.24;
    controllerRef.current?.requestRender();
  }, [replayKey]);

  useEffect(() => {
    controllerRef.current?.requestRender();
  }, [smoothness, speed, fresnelPower, primitiveScale, coreColor, accentColor, interactive]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const controller = setupShaderCanvas({
      canvas,
      container,
      fragmentShader: RAYMARCH_SDF_FRAGMENT_SHADER,
      initialTime: 1.6,
      getSpeed: () => propsRef.current.speed,
      isInteractive: () => propsRef.current.interactive,
      onEngineChange: (nextMode) => {
        setEngineMode(nextMode);
      },
      getUniforms: (frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const orb = orbitRef.current;
        if (frame.isReducedMotion) {
          orb.yaw = orb.targetYaw;
          orb.pitch = orb.targetPitch;
        } else {
          const damp = 1 - Math.exp(-12 * Math.max(frame.dt, 0.001));
          orb.yaw += (orb.targetYaw - orb.yaw) * damp;
          orb.pitch += (orb.targetPitch - orb.pitch) * damp;
        }

        return {
          u_orbit: [orb.yaw, orb.pitch],
          u_smoothness: cur.smoothness,
          u_fresnelPower: cur.fresnelPower,
          u_scale: cur.primitiveScale,
          u_coreColor: hexToVec3(cur.coreColor, [22 / 255, 34 / 255, 68 / 255]),
          u_accentColor: hexToVec3(cur.accentColor, [59 / 255, 130 / 255, 246 / 255]),
          u_interactive: cur.interactive ? 1 : 0,
        };
      },
      renderFallback: (ctx: CanvasRenderingContext2D, frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const orb = orbitRef.current;
        const [cr, cg, cb] = hexToRgbBytes(cur.coreColor, [22, 34, 68]);
        const [ar, ag, ab] = hexToRgbBytes(cur.accentColor, [59, 130, 246]);

        ctx.fillStyle = '#0A0B0E';
        ctx.fillRect(0, 0, frame.width, frame.height);

        const cx = frame.width * 0.5;
        const cy = frame.height * 0.5;
        const unit = Math.min(frame.width, frame.height) * 0.28 * cur.primitiveScale;
        const t = frame.time * 0.7;

        const yaw = orb.yaw + (cur.interactive ? (frame.pointerX - 0.5) * frame.pointerEnergy * 0.45 : 0);
        const pitch = orb.pitch + (cur.interactive ? (frame.pointerY - 0.5) * frame.pointerEnergy * 0.35 : 0);
        const cyaw = Math.cos(yaw);
        const syaw = Math.sin(yaw);
        const cpitch = Math.cos(pitch);
        const spitch = Math.sin(pitch);

        const project = (x: number, y: number, z: number) => {
          const rx = x * cyaw - z * syaw;
          const rz = x * syaw + z * cyaw;
          const ry = y * cpitch - rz * spitch;
          const rz2 = y * spitch + rz * cpitch;
          const persp = 2.6 / Math.max(0.8, 2.6 - rz2);
          return { sx: cx + rx * unit * persp, sy: cy - ry * unit * persp, z: rz2, scale: persp };
        };

        // Backdrop aura
        const aura = ctx.createRadialGradient(cx, cy, unit * 0.2, cx, cy, unit * 1.9);
        aura.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0.22)`);
        aura.addColorStop(1, `rgba(${ar}, ${ag}, ${ab}, 0)`);
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(cx, cy, unit * 1.9, 0, Math.PI * 2);
        ctx.fill();

        const nodes = [
          {
            ...project(0, 0, 0),
            r: unit * 0.62,
            isRing: true,
          },
          {
            ...project(Math.sin(t * 0.85) * 0.48, Math.cos(t * 0.65) * 0.32, Math.cos(t * 0.85) * 0.38),
            r: unit * 0.36,
            isRing: false,
          },
          {
            ...project(Math.cos(t * 1.15) * 0.68, Math.sin(t * 0.92) * 0.52, Math.sin(t * 1.15) * 0.42),
            r: unit * 0.28,
            isRing: false,
          },
          {
            ...project(-Math.cos(t * 0.88) * 0.56, -Math.sin(t * 1.08) * 0.44, Math.cos(t * 0.72) * 0.46),
            r: unit * 0.24,
            isRing: false,
          },
        ].sort((a, b) => a.z - b.z);

        // Soft smin bridge filaments when smoothness is high
        if (cur.smoothness > 0.15) {
          ctx.save();
          ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, ${clamp(cur.smoothness * 0.4, 0.08, 0.35)})`;
          ctx.lineWidth = Math.max(4, unit * cur.smoothness * 0.35);
          ctx.lineCap = 'round';
          for (let i = 1; i < nodes.length; i += 1) {
            ctx.beginPath();
            ctx.moveTo(nodes[0].sx, nodes[0].sy);
            ctx.lineTo(nodes[i].sx, nodes[i].sy);
            ctx.stroke();
          }
          ctx.restore();
        }

        for (let i = 0; i < nodes.length; i += 1) {
          const n = nodes[i];
          const rad = n.r * n.scale;
          if (n.isRing) {
            ctx.save();
            ctx.translate(n.sx, n.sy);
            ctx.rotate(t * 0.22);
            ctx.scale(1, Math.max(0.42, Math.abs(cpitch) * 0.72));
            ctx.beginPath();
            ctx.arc(0, 0, rad, 0, Math.PI * 2);
            ctx.strokeStyle = `rgb(${cr}, ${cg}, ${cb})`;
            ctx.lineWidth = unit * 0.34;
            ctx.stroke();
            ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, 0.75)`;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
          } else {
            const g = ctx.createRadialGradient(
              n.sx - rad * 0.28,
              n.sy - rad * 0.28,
              rad * 0.08,
              n.sx,
              n.sy,
              rad,
            );
            g.addColorStop(0, 'rgba(236, 238, 242, 0.85)');
            g.addColorStop(0.32, `rgb(${ar}, ${ag}, ${ab})`);
            g.addColorStop(0.85, `rgb(${cr}, ${cg}, ${cb})`);
            g.addColorStop(1, `rgba(${ar}, ${ag}, ${ab}, 0.85)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(n.sx, n.sy, rad, 0, Math.PI * 2);
            ctx.fill();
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

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!propsRef.current.interactive) return;
    orbitRef.current.dragging = true;
    orbitRef.current.lastX = e.clientX;
    orbitRef.current.lastY = e.clientY;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture error
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const orb = orbitRef.current;
    if (!orb.dragging || !propsRef.current.interactive) return;
    const dx = e.clientX - orb.lastX;
    const dy = e.clientY - orb.lastY;
    orb.lastX = e.clientX;
    orb.lastY = e.clientY;
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    orb.targetYaw += dx * 0.008;
    orb.targetPitch = clamp(orb.targetPitch + dy * 0.007, -1.1, 1.1);
    controllerRef.current?.requestRender();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    orbitRef.current.dragging = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore capture release error
    }
  };

  const handleResetOrbit = () => {
    orbitRef.current.targetYaw = 0.42;
    orbitRef.current.targetPitch = 0.24;
    controllerRef.current?.requestRender();
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Box className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.7} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            SDF Raymarch Sculptor
          </span>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-[#9499A6]">
          {engineMode === 'webgl' ? 'GLSL ES 1.00' : 'CANVAS 2D'} · smin k={smoothness.toFixed(2)}
        </span>
      </div>

      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative h-[300px] sm:h-[340px] w-full select-none overflow-hidden bg-[#0A0B0E] cursor-grab active:cursor-grabbing touch-none"
      >
        <canvas ref={canvasRef} className="block h-full w-full" aria-label="Real-time WebGL SDF raymarcher" />
        <div className="pointer-events-none absolute right-3 bottom-2.5 font-mono text-[10px] text-[#636875]">
          Drag to orbit · 48-step smin raymarch
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
          Torus + Cube + 2 Metaballs · Fresnel {fresnelPower.toFixed(1)}
        </span>
        <button
          type="button"
          onClick={handleResetOrbit}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#363C50] hover:text-[#ECEEF2] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
          <span>Reset Orbit</span>
        </button>
      </div>
    </div>
  );
};
