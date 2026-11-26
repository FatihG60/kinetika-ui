import React, { useEffect, useRef } from 'react';
import {
  hexToRgbBytes,
  hexToVec3,
  setupShaderCanvas,
  type ShaderCanvasController,
  type ShaderFrameContext,
} from '../webgl/shaderUtils';

export interface SpectralTilesProps {
  /** Glass lattice tile count along the vertical span */
  tileCount?: number;
  /** Normalized bevel chamfer width along each tile border */
  bevelWidth?: number;
  /** Chromatic RGB dispersion strength across glass bevels */
  dispersion?: number;
  /** Specular sweep and refractive wave speed multiplier */
  speed?: number;
  /** Deep smoked glass tile base tint */
  baseColor?: string;
  /** Primary Fresnel highlight and refraction accent color */
  accentColor?: string;
  /** Opaque grout and substrate background fill */
  backgroundColor?: string;
  /** Enable cursor spotlight tracking and facet tilt */
  interactive?: boolean;
  /** Optional wrapper className */
  className?: string;
}

const SPECTRAL_TILES_FRAGMENT_SHADER = `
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
uniform float u_tileCount;
uniform float u_bevelWidth;
uniform float u_dispersion;
uniform vec3 u_baseColor;
uniform vec3 u_accentColor;
uniform vec3 u_backgroundColor;
uniform float u_interactive;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

float sampleLightField(vec2 p, float t, vec2 mousePos, float mouseEnergy) {
  float d1 = p.x * 0.72 + p.y * 0.45 - sin(t * 0.55) * 0.95;
  float d2 = p.x * -0.42 + p.y * 0.85 + cos(t * 0.42 + 1.1) * 0.75;
  float wave1 = exp(-(d1 * d1) * 4.2);
  float wave2 = exp(-(d2 * d2) * 5.0);
  float caustic = 0.5 + 0.5 * sin(p.x * 3.1 - t * 0.9 + sin(p.y * 2.4 + t * 0.6));
  float spot = exp(-dot(p - mousePos, p - mousePos) * 2.3) * mouseEnergy;
  return wave1 * 0.78 + wave2 * 0.52 + caustic * 0.14 + spot * 0.95;
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 world = (v_uv - 0.5) * vec2(aspect, 1.0) * 2.0;
  vec2 mouseWorld = (u_mouse - 0.5) * vec2(aspect, 1.0) * 2.0;
  float pointerEnergy = u_mouse_energy * u_interactive;

  vec2 grid = (v_uv - 0.5) * vec2(aspect, 1.0) * u_tileCount;
  vec2 cellId = floor(grid);
  vec2 cellCenterWorld = ((cellId + 0.5) / u_tileCount) * 2.0;
  vec2 f = fract(grid) - 0.5;

  vec2 halfSize = vec2(0.468);
  float cornerR = 0.068;
  float sd = sdRoundedBox(f, halfSize, cornerR);

  float tileMask = 1.0 - smoothstep(-0.014, 0.014, sd);
  float depthIn = max(-sd, 0.0);

  // Analytical finite-difference normal along rounded bevel
  const float eps = 0.005;
  float gx = sdRoundedBox(f + vec2(eps, 0.0), halfSize, cornerR) - sdRoundedBox(f - vec2(eps, 0.0), halfSize, cornerR);
  float gy = sdRoundedBox(f + vec2(0.0, eps), halfSize, cornerR) - sdRoundedBox(f - vec2(0.0, eps), halfSize, cornerR);
  vec2 edgeDir = vec2(gx, gy);
  float edgeLen = length(edgeDir);
  edgeDir = edgeLen > 0.0001 ? edgeDir / edgeLen : vec2(0.0);

  float bevel = max(0.02, u_bevelWidth);
  float bevelRamp = smoothstep(bevel, 0.0, depthIn);

  float cellSeedA = hash12(cellId) - 0.5;
  float cellSeedB = hash12(cellId + vec2(17.3, 9.1)) - 0.5;
  float t = u_time * 0.8;

  vec2 microTilt = vec2(
    cellSeedA * 0.14 + sin(t * 0.7 + cellId.x * 0.6 + cellId.y * 0.35) * 0.05,
    cellSeedB * 0.14 + cos(t * 0.6 + cellId.y * 0.55 - cellId.x * 0.25) * 0.05
  );
  vec2 toMouse = mouseWorld - cellCenterWorld;
  float mouseDist = length(toMouse);
  vec2 cursorTilt = toMouse * exp(-mouseDist * mouseDist * 1.45) * pointerEnergy * 0.24;

  vec2 slope = edgeDir * bevelRamp * 1.18 + microTilt - cursorTilt;
  vec3 N = normalize(vec3(-slope.x, -slope.y, 1.0));
  vec3 V = vec3(0.0, 0.0, 1.0);

  float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 2.55);

  // Chromatic RGB refraction through the glass surface and beveled facets
  float dispOffset = u_dispersion * 0.068;
  vec2 refrBase = world + N.xy * (0.16 + bevelRamp * 0.18);
  float fR = sampleLightField(refrBase - N.xy * dispOffset, t, mouseWorld, pointerEnergy);
  float fG = sampleLightField(refrBase, t, mouseWorld, pointerEnergy);
  float fB = sampleLightField(refrBase + N.xy * dispOffset, t, mouseWorld, pointerEnergy);

  vec3 refracted = vec3(fR, fG, fB);
  vec3 prismTint = mix(vec3(dot(refracted, vec3(0.333))), refracted, 0.85);
  vec3 glassLight = prismTint * mix(u_accentColor, vec3(0.92, 0.96, 1.0), 0.38);

  // Dynamic sweeping key light + cursor specular highlight
  vec3 sweepLightDir = normalize(vec3(cos(t * 0.55) * 0.75, sin(t * 0.42) * 0.65 + 0.35, 1.15));
  vec3 cursorLightDir = normalize(vec3(toMouse.x * 1.2 + 0.15, toMouse.y * 1.2 + 0.2, 1.1));
  vec3 L = normalize(mix(sweepLightDir, cursorLightDir, pointerEnergy * 0.78));
  vec3 H = normalize(L + V);

  float specSharp = pow(max(dot(N, H), 0.0001), 44.0);
  float specBroad = pow(max(dot(N, H), 0.0001), 10.0);

  // Prismatic edge dispersion glint along top-left & bottom-right bevel rims
  vec3 dispAccent = vec3(
    mix(u_accentColor.r, 0.96, clamp(fR * u_dispersion, 0.0, 1.0)),
    mix(u_accentColor.g, 0.98, clamp(fG * u_dispersion, 0.0, 1.0)),
    mix(u_accentColor.b, 1.0, clamp(fB * u_dispersion, 0.0, 1.0))
  );

  vec3 tileCol = u_baseColor * (0.76 + 0.32 * (1.0 - bevelRamp));
  tileCol += glassLight * (0.34 + 0.48 * bevelRamp);
  tileCol += dispAccent * fresnel * (0.48 + 0.45 * u_dispersion);
  tileCol += mix(u_accentColor, vec3(0.94, 0.97, 1.0), 0.55) * specBroad * 0.28;
  tileCol += vec3(0.96, 0.98, 1.0) * specSharp * 0.85;

  // Subtle internal shadow near grout border
  float innerShade = smoothstep(0.0, 0.045, depthIn);
  tileCol *= mix(0.68, 1.0, innerShade);

  vec3 col = mix(u_backgroundColor, tileCol, tileMask);

  // Subtle vignette
  vec2 vigUv = v_uv - 0.5;
  col *= clamp(1.0 - dot(vigUv, vigUv) * 0.34, 0.66, 1.0);

  float dither = (hash12(gl_FragCoord.xy) - 0.5) * 0.006;
  col += dither;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const SpectralTiles: React.FC<SpectralTilesProps> = ({
  tileCount = 8,
  bevelWidth = 0.14,
  dispersion = 0.75,
  speed = 0.7,
  baseColor = '#161D2E',
  accentColor = '#3B82F6',
  backgroundColor = '#0A0B0E',
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ShaderCanvasController | null>(null);

  const propsRef = useRef({
    tileCount,
    bevelWidth,
    dispersion,
    speed,
    baseColor,
    accentColor,
    backgroundColor,
    interactive,
  });

  propsRef.current = {
    tileCount,
    bevelWidth,
    dispersion,
    speed,
    baseColor,
    accentColor,
    backgroundColor,
    interactive,
  };

  useEffect(() => {
    controllerRef.current?.requestRender();
  }, [
    tileCount,
    bevelWidth,
    dispersion,
    speed,
    baseColor,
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
      fragmentShader: SPECTRAL_TILES_FRAGMENT_SHADER,
      initialTime: 1.8,
      getSpeed: () => {
        const s = propsRef.current.speed;
        return Number.isFinite(s) ? Math.max(0, s) : 0.7;
      },
      isInteractive: () => propsRef.current.interactive,
      getUniforms: () => {
        const cur = propsRef.current;
        return {
          u_tileCount: Number.isFinite(cur.tileCount)
            ? Math.max(3, Math.min(20, cur.tileCount))
            : 8,
          u_bevelWidth: Number.isFinite(cur.bevelWidth)
            ? Math.max(0.02, Math.min(0.35, cur.bevelWidth))
            : 0.14,
          u_dispersion: Number.isFinite(cur.dispersion)
            ? Math.max(0, Math.min(2.0, cur.dispersion))
            : 0.75,
          u_baseColor: hexToVec3(cur.baseColor, [22 / 255, 29 / 255, 46 / 255]),
          u_accentColor: hexToVec3(cur.accentColor, [59 / 255, 130 / 255, 246 / 255]),
          u_backgroundColor: hexToVec3(cur.backgroundColor, [10 / 255, 11 / 255, 14 / 255]),
          u_interactive: cur.interactive ? 1 : 0,
        };
      },
      renderFallback: (ctx: CanvasRenderingContext2D, frame: ShaderFrameContext) => {
        const cur = propsRef.current;
        const [bgR, bgG, bgB] = hexToRgbBytes(cur.backgroundColor, [10, 11, 14]);
        const [bR, bG, bB] = hexToRgbBytes(cur.baseColor, [22, 29, 46]);
        const [aR, aG, aB] = hexToRgbBytes(cur.accentColor, [59, 130, 246]);

        ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
        ctx.fillRect(0, 0, frame.width, frame.height);

        const rows = Math.max(3, Math.round(cur.tileCount));
        const tileSize = frame.height / rows;
        const cols = Math.ceil(frame.width / tileSize) + 1;
        const ox = (frame.width - cols * tileSize) * 0.5;
        const gap = Math.max(2, tileSize * 0.065);
        const radius = Math.max(3, tileSize * 0.09);
        const t = frame.time * 0.85;

        const sweepX = frame.width * (0.5 + Math.sin(t * 0.65) * 0.38);
        const sweepY = frame.height * (0.5 + Math.cos(t * 0.5) * 0.32);
        const lightX =
          cur.interactive && frame.pointerEnergy > 0.02
            ? sweepX + (frame.pointerX * frame.width - sweepX) * frame.pointerEnergy
            : sweepX;
        const lightY =
          cur.interactive && frame.pointerEnergy > 0.02
            ? sweepY + (frame.pointerY * frame.height - sweepY) * frame.pointerEnergy
            : sweepY;

        for (let r = 0; r < rows; r += 1) {
          for (let c = 0; c < cols; c += 1) {
            const x = ox + c * tileSize + gap * 0.5;
            const y = r * tileSize + gap * 0.5;
            const w = tileSize - gap;
            const h = tileSize - gap;
            const cx = x + w * 0.5;
            const cy = y + h * 0.5;

            const dist = Math.hypot(cx - lightX, cy - lightY);
            const normDist = dist / Math.max(frame.width, frame.height);
            const glow = Math.exp(-normDist * normDist * 7.5);

            const grad = ctx.createLinearGradient(x, y, x + w, y + h);
            grad.addColorStop(
              0,
              `rgba(${Math.round(bR + (aR - bR) * glow * 0.65)}, ${Math.round(
                bG + (aG - bG) * glow * 0.65,
              )}, ${Math.round(bB + (aB - bB) * glow * 0.65)}, 0.96)`,
            );
            grad.addColorStop(1, `rgba(${bR}, ${bG}, ${bB}, 0.88)`);

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.roundRect(x, y, w, h, radius);
            ctx.fill();

            const borderAlpha = 0.14 + glow * (0.48 + cur.dispersion * 0.2);
            ctx.strokeStyle = `rgba(${aR}, ${aG}, ${aB}, ${Math.min(0.9, borderAlpha).toFixed(3)})`;
            ctx.lineWidth = Math.max(1, cur.bevelWidth * 8);
            ctx.stroke();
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
