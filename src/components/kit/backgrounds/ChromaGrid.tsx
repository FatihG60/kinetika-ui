import React, { useEffect, useRef } from 'react';
import {
  hexToRgbBytes,
  hexToVec3,
  setupShaderCanvas,
  type ShaderCanvasController,
  type ShaderFrameContext,
} from '../webgl/shaderUtils';

export interface ChromaGridProps {
  /** Number of vertical grid cells across the viewport (6 to 24) */
  cellCount?: number;
  /** Normalized coordinate laser line width (0.02 to 0.14) */
  lineWidth?: number;
  /** Chromatic RGB channel separation intensity (0.0 to 1.5) */
  dispersion?: number;
  /** Telemetry scan wave and grid drift speed multiplier */
  speed?: number;
  /** Primary coordinate lattice line color */
  gridColor?: string;
  /** Intersection node and radial lens flare color */
  accentColor?: string;
  /** Dark substrate backdrop fill color */
  backgroundColor?: string;
  /** Enable radial pointer lens flare and optical dispersion */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

const CHROMA_GRID_FRAGMENT_SHADER = `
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
uniform float u_cellCount;
uniform float u_lineWidth;
uniform float u_dispersion;
uniform vec3 u_gridColor;
uniform vec3 u_accentColor;
uniform vec3 u_backgroundColor;
uniform float u_interactive;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 evalGridChannel(vec2 p, float cells, float lw, float t) {
  vec2 g = p * cells;
  vec2 cellId = floor(g);
  vec2 f = abs(fract(g) - 0.5);

  float edgeDist = 0.5 - max(f.x, f.y);
  float aa = max(0.012, cells / max(min(u_resolution.x, u_resolution.y), 1.0));
  float halfW = max(lw, aa * 0.85);

  float lineCore = 1.0 - smoothstep(halfW * 0.25, halfW + aa, edgeDist);
  float lineGlow = exp(-edgeDist * (10.0 / max(lw * 18.0, 0.35))) * 0.34;

  // Intersection vertex fiducial nodes
  float nodeDist = length(0.5 - f);
  float nodeGlow = exp(-nodeDist * nodeDist * (38.0 / max(lw * 12.0, 0.25)));

  // Traveling telemetry scan sweeps across axes
  float scanX = 0.5 + 0.5 * sin(g.x * 0.42 - t * 1.6);
  float scanY = 0.5 + 0.5 * cos(g.y * 0.38 + t * 1.25);
  float cellPulse = 0.42 + 0.58 * pow(max(scanX * scanY, 0.0001), 1.3);
  float nodeFlicker = 0.55 + 0.45 * sin(t * 2.2 + hash12(cellId) * 28.0);

  float gridEnergy = (lineCore * 0.88 + lineGlow) * cellPulse;
  float nodeEnergy = nodeGlow * nodeFlicker * 0.85;
  return vec2(gridEnergy, nodeEnergy);
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = (v_uv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0);
  float t = u_time * 0.85;

  // Subtle slow planar camera drift
  vec2 drift = vec2(sin(t * 0.22) * 0.04, cos(t * 0.18) * 0.03);
  vec2 deltaM = p - m;
  float distM = length(deltaM);
  vec2 radialDir = distM > 0.0001 ? deltaM / distM : vec2(0.0);

  // Pointer optical lens magnification & radial flare envelope
  float flareEnv = exp(-distM * distM * 5.8) * u_mouse_energy * u_interactive;
  vec2 warpedP = p + drift - deltaM * flareEnv * 0.11;

  // Chromatic RGB dispersion stronger at periphery and near pointer lens
  float radialFromCenter = length(p);
  vec2 centerDir = radialFromCenter > 0.0001 ? p / radialFromCenter : vec2(1.0, 0.0);
  vec2 shift = (centerDir * radialFromCenter * 0.0075 + radialDir * flareEnv * 0.022) * u_dispersion;

  vec2 chR = evalGridChannel(warpedP + shift, u_cellCount, u_lineWidth, t);
  vec2 chG = evalGridChannel(warpedP, u_cellCount, u_lineWidth, t);
  vec2 chB = evalGridChannel(warpedP - shift, u_cellCount, u_lineWidth, t);

  vec3 gridRgb = vec3(chR.x, chG.x, chB.x);
  vec3 nodeRgb = vec3(chR.y, chG.y, chB.y);

  // Subtle chromatic prism fringes mixed cleanly with gridColor & accentColor
  vec3 prismTintR = mix(u_gridColor, vec3(0.95, 0.35, 0.55), clamp(u_dispersion * 0.35, 0.0, 0.55));
  vec3 prismTintB = mix(u_gridColor, vec3(0.28, 0.72, 1.0), clamp(u_dispersion * 0.35, 0.0, 0.55));

  vec3 lineColor =
    prismTintR * vec3(gridRgb.r, 0.0, 0.0) +
    u_gridColor * vec3(0.0, gridRgb.g, 0.0) +
    prismTintB * vec3(0.0, 0.0, gridRgb.b);

  // Also ensure single-channel base brightness preserves intended gridColor hue
  float avgGrid = (gridRgb.r + gridRgb.g + gridRgb.b) * 0.3333;
  lineColor = mix(u_gridColor * avgGrid, lineColor * 1.45, clamp(u_dispersion * 0.68, 0.0, 1.0));

  vec3 nodeColor = u_accentColor * ((nodeRgb.r + nodeRgb.g + nodeRgb.b) * 0.36);

  // Anamorphic radial pointer lens flare
  float coreFlare = exp(-distM * 9.0) * 0.65 * u_mouse_energy * u_interactive;
  float haloFlare = exp(-abs(distM - 0.14) * 26.0) * 0.24 * u_mouse_energy * u_interactive;
  float streakX = exp(-abs(deltaM.y) * 58.0) * exp(-abs(deltaM.x) * 3.8) * 0.42 * u_mouse_energy * u_interactive;
  vec3 flareLight = mix(u_accentColor, vec3(0.94, 0.97, 1.0), 0.42) * (coreFlare + haloFlare + streakX);

  vec3 col = u_backgroundColor + lineColor * (0.95 + flareEnv * 0.65) + nodeColor * (0.85 + flareEnv * 0.8) + flareLight;

  // Soft corner vignette
  vec2 vigUv = v_uv - 0.5;
  float vig = 1.0 - dot(vigUv, vigUv) * 0.52;
  col *= clamp(vig, 0.48, 1.0);

  float dither = (hash12(gl_FragCoord.xy + fract(t * 8.3) * 72.0) - 0.5) * 0.007;
  col += dither;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const ChromaGrid: React.FC<ChromaGridProps> = ({
  cellCount = 12,
  lineWidth = 0.05,
  dispersion = 0.7,
  speed = 0.8,
  gridColor = '#3B82F6',
  accentColor = '#93C5FD',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ShaderCanvasController | null>(null);

  const propsRef = useRef({
    cellCount,
    lineWidth,
    dispersion,
    speed,
    gridColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    cellCount,
    lineWidth,
    dispersion,
    speed,
    gridColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    controllerRef.current?.requestRender();
  }, [cellCount, lineWidth, dispersion, speed, gridColor, accentColor, backgroundColor, interactive]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const controller = setupShaderCanvas({
      canvas,
      container,
      fragmentShader: CHROMA_GRID_FRAGMENT_SHADER,
      initialTime: 1.5,
      getSpeed: () => {
        const s = propsRef.current.speed;
        return Number.isFinite(s) ? Math.max(0, s) : 0.8;
      },
      isInteractive: () => propsRef.current.interactive,
      getUniforms: () => {
        const cur = propsRef.current;
        return {
          u_cellCount: Number.isFinite(cur.cellCount)
            ? Math.max(4, Math.min(30, cur.cellCount))
            : 12,
          u_lineWidth: Number.isFinite(cur.lineWidth)
            ? Math.max(0.01, Math.min(0.2, cur.lineWidth))
            : 0.05,
          u_dispersion: Number.isFinite(cur.dispersion)
            ? Math.max(0, Math.min(2.0, cur.dispersion))
            : 0.7,
          u_gridColor: hexToVec3(cur.gridColor, [59 / 255, 130 / 255, 246 / 255]),
          u_accentColor: hexToVec3(cur.accentColor, [147 / 255, 197 / 255, 253 / 255]),
          u_backgroundColor: hexToVec3(cur.backgroundColor, [10 / 255, 11 / 255, 14 / 255]),
          u_interactive: cur.interactive ? 1 : 0,
        };
      },
      renderFallback: (ctx: CanvasRenderingContext2D, frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
        const [gR, gG, gB] = hexToRgbBytes(cur.gridColor, [59, 130, 246]);
        const [aR, aG, aB] = hexToRgbBytes(cur.accentColor, [147, 197, 253]);

        ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
        ctx.fillRect(0, 0, frame.width, frame.height);

        const cells = Number.isFinite(cur.cellCount) ? Math.max(4, Math.min(24, cur.cellCount)) : 12;
        const safeLw = Number.isFinite(cur.lineWidth) ? Math.max(0.02, Math.min(0.14, cur.lineWidth)) : 0.05;
        const safeDisp = Number.isFinite(cur.dispersion) ? Math.max(0, Math.min(1.5, cur.dispersion)) : 0.7;
        const step = frame.height / cells;
        const strokeW = Math.max(0.75, safeLw * step * 0.45);
        const mx = frame.pointerX * frame.width;
        const my = frame.pointerY * frame.height;
        const mEnergy = cur.interactive ? frame.pointerEnergy : 0;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        const drawGridPass = (ox: number, oy: number, color: string) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = strokeW;
          ctx.beginPath();
          for (let x = ((frame.width * 0.5) % step) + ox; x < frame.width; x += step) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, frame.height);
          }
          for (let y = ((frame.height * 0.5) % step) + oy; y < frame.height; y += step) {
            ctx.moveTo(0, y);
            ctx.lineTo(frame.width, y);
          }
          ctx.stroke();
        };

        const shiftPx = safeDisp * 3.2;
        if (shiftPx > 0.2) {
          drawGridPass(-shiftPx, 0, `rgba(235, 95, 130, 0.28)`);
          drawGridPass(shiftPx, 0, `rgba(${aR}, ${aG}, ${aB}, 0.28)`);
        }
        drawGridPass(0, 0, `rgba(${gR}, ${gG}, ${gB}, 0.46)`);

        if (mEnergy > 0.02) {
          const flare = ctx.createRadialGradient(mx, my, 2, mx, my, 120);
          flare.addColorStop(0, `rgba(${aR}, ${aG}, ${aB}, ${(0.45 * mEnergy).toFixed(3)})`);
          flare.addColorStop(0.45, `rgba(${gR}, ${gG}, ${gB}, ${(0.18 * mEnergy).toFixed(3)})`);
          flare.addColorStop(1, `rgba(${gR}, ${gG}, ${gB}, 0)`);
          ctx.fillStyle = flare;
          ctx.beginPath();
          ctx.arc(mx, my, 120, 0, Math.PI * 2);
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
