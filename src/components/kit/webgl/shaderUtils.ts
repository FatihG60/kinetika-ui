export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
export type ShaderUniformValue = number | Vec2 | Vec3;
export type ShaderUniformMap = Record<string, ShaderUniformValue>;

export interface QuadShaderProgram {
  program: WebGLProgram;
  vertexShader: WebGLShader;
  fragmentShader: WebGLShader;
  buffer: WebGLBuffer;
  positionLocation: number;
  getUniformLocation: (name: string) => WebGLUniformLocation | null;
  dispose: () => void;
}

export interface ShaderFrameContext {
  time: number;
  dt: number;
  width: number;
  height: number;
  dpr: number;
  /** Smoothed normalized pointer X in [0, 1] (DOM top-left origin) */
  pointerX: number;
  /** Smoothed normalized pointer Y in [0, 1] (DOM top-left origin) */
  pointerY: number;
  /** Smoothed normalized pointer X in [0, 1] (WebGL bottom-left UV origin) */
  uvMouseX: number;
  /** Smoothed normalized pointer Y in [0, 1] (WebGL bottom-left UV origin) */
  uvMouseY: number;
  /** Smoothed pointer presence energy in [0, 1] */
  pointerEnergy: number;
  isReducedMotion: boolean;
}

export interface SetupShaderCanvasOptions {
  canvas: HTMLCanvasElement;
  container?: HTMLElement | null;
  fragmentShader: string;
  vertexShader?: string;
  /** Initial phase offset in seconds so static reduced-motion frames render composed */
  initialTime?: number;
  /** Dynamic playback speed multiplier evaluated each frame */
  getSpeed?: () => number;
  /** Dynamic interactive toggle evaluated each frame */
  isInteractive?: () => boolean;
  /** Dynamic custom uniforms evaluated each frame prior to drawing */
  getUniforms?: (frame: ShaderFrameContext) => ShaderUniformMap;
  /** Canvas 2D fallback renderer invoked if WebGL is unavailable or context is lost */
  renderFallback?: (ctx: CanvasRenderingContext2D, frame: ShaderFrameContext) => void;
  /** Notifies caller when rendering mode changes between WebGL and Canvas 2D fallback */
  onEngineChange?: (mode: 'webgl' | 'fallback') => void;
}

export interface ShaderCanvasController {
  requestRender: () => void;
  getMode: () => 'webgl' | 'fallback';
  destroy: () => void;
}

export const DEFAULT_QUAD_VERTEX_SHADER = `
attribute vec2 a_position;
varying vec2 v_uv;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

/**
 * Parses a CSS hex color (#RGB, #RRGGBB, or #RRGGBBAA) into [0..255] byte RGB.
 */
export function hexToRgbBytes(
  hex: string,
  fallback: [number, number, number] = [59, 130, 246],
): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3 || clean.length === 4) {
    const r = Number.parseInt(clean[0] + clean[0], 16);
    const g = Number.parseInt(clean[1] + clean[1], 16);
    const b = Number.parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [r, g, b];
    }
  } else if (clean.length === 6 || clean.length === 8) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [r, g, b];
    }
  }
  return fallback;
}

/**
 * Converts a CSS hex color string into normalized linear-range [0..1] vec3 RGB.
 */
export function hexToVec3(
  hex: string,
  fallback: Vec3 = [59 / 255, 130 / 255, 246 / 255],
): Vec3 {
  const [r, g, b] = hexToRgbBytes(hex, [
    Math.round(fallback[0] * 255),
    Math.round(fallback[1] * 255),
    Math.round(fallback[2] * 255),
  ]);
  return [r / 255, g / 255, b / 255];
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error('Failed to allocate WebGL shader object.');
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  const compiled = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
  if (!compiled) {
    const info = gl.getShaderInfoLog(shader) || 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(`WebGL shader compilation failed: ${info}`);
  }
  return shader;
}

/**
 * Compiles a WebGL1 vertex + fragment shader pair and binds a fullscreen quad buffer.
 */
export function createQuadShaderProgram(
  gl: WebGLRenderingContext,
  fragmentSource: string,
  vertexSource: string = DEFAULT_QUAD_VERTEX_SHADER,
): QuadShaderProgram {
  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
  let fragmentShader: WebGLShader;
  try {
    fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  } catch (err) {
    gl.deleteShader(vertexShader);
    throw err;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    throw new Error('Failed to allocate WebGL program.');
  }

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program) || 'Unknown program link error';
    gl.detachShader(program, vertexShader);
    gl.detachShader(program, fragmentShader);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    gl.deleteProgram(program);
    throw new Error(`WebGL program link failed: ${info}`);
  }

  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.detachShader(program, vertexShader);
    gl.detachShader(program, fragmentShader);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    gl.deleteProgram(program);
    throw new Error('Failed to allocate fullscreen quad buffer.');
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );

  const positionLocation = gl.getAttribLocation(program, 'a_position');
  const uniformLocations = new Map<string, WebGLUniformLocation | null>();

  const getUniformLocation = (name: string): WebGLUniformLocation | null => {
    if (uniformLocations.has(name)) {
      return uniformLocations.get(name) ?? null;
    }
    const loc = gl.getUniformLocation(program, name);
    uniformLocations.set(name, loc);
    return loc;
  };

  const dispose = () => {
    uniformLocations.clear();
    if (!gl.isContextLost()) {
      gl.useProgram(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      gl.deleteBuffer(buffer);
      gl.detachShader(program, vertexShader);
      gl.detachShader(program, fragmentShader);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      gl.deleteProgram(program);
    }
  };

  return {
    program,
    vertexShader,
    fragmentShader,
    buffer,
    positionLocation,
    getUniformLocation,
    dispose,
  };
}

function applyUniform(
  gl: WebGLRenderingContext,
  loc: WebGLUniformLocation | null,
  value: ShaderUniformValue,
): void {
  if (!loc) return;
  if (typeof value === 'number') {
    gl.uniform1f(loc, finiteOr(value, 0));
  } else if (value.length === 2) {
    gl.uniform2f(loc, finiteOr(value[0], 0), finiteOr(value[1], 0));
  } else if (value.length === 3) {
    gl.uniform3f(
      loc,
      finiteOr(value[0], 0),
      finiteOr(value[1], 0),
      finiteOr(value[2], 0),
    );
  }
}

/**
 * Sets up a managed fullscreen WebGL1 shader pipeline with DPR clamping, ResizeObserver,
 * pointer smoothing, visibility pause, reduced-motion handling, context loss recovery,
 * and automatic Canvas 2D fallback if WebGL is unavailable.
 */
export function setupShaderCanvas(
  options: SetupShaderCanvasOptions,
): ShaderCanvasController {
  const {
    canvas,
    container = canvas.parentElement,
    fragmentShader,
    vertexShader = DEFAULT_QUAD_VERTEX_SHADER,
    initialTime = 2.4,
    getSpeed,
    isInteractive,
    getUniforms,
    renderFallback,
    onEngineChange,
  } = options;

  let disposed = false;
  let rafId = 0;
  let mode: 'webgl' | 'fallback' = 'webgl';
  let contextLost = false;

  let width = Math.max(1, container?.clientWidth || canvas.clientWidth || 640);
  let height = Math.max(1, container?.clientHeight || canvas.clientHeight || 360);
  let dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);

  let gl: WebGLRenderingContext | null = null;
  let quadProgram: QuadShaderProgram | null = null;
  let ctx2d: CanvasRenderingContext2D | null = null;
  let overlayCanvas: HTMLCanvasElement | null = null;

  const pointer = {
    targetX: 0.5,
    targetY: 0.5,
    x: 0.5,
    y: 0.5,
    inside: false,
    energy: 0,
  };

  const motionQuery =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  let isReducedMotion = Boolean(motionQuery?.matches);

  let elapsed = finiteOr(initialTime, 0);
  let lastTime = typeof performance !== 'undefined' ? performance.now() : 0;

  const removeOverlayCanvas = () => {
    if (overlayCanvas && overlayCanvas.parentElement) {
      overlayCanvas.parentElement.removeChild(overlayCanvas);
    }
    overlayCanvas = null;
  };

  const acquire2DFallback = (): CanvasRenderingContext2D | null => {
    if (ctx2d) return ctx2d;
    const direct = !gl ? canvas.getContext('2d', { alpha: false }) : null;
    if (direct) {
      ctx2d = direct;
      return ctx2d;
    }
    const host = container ?? canvas.parentElement;
    if (!host) return null;
    if (!overlayCanvas) {
      overlayCanvas = document.createElement('canvas');
      overlayCanvas.setAttribute('aria-hidden', 'true');
      overlayCanvas.style.position = 'absolute';
      overlayCanvas.style.inset = '0';
      overlayCanvas.style.width = '100%';
      overlayCanvas.style.height = '100%';
      overlayCanvas.style.display = 'block';
      overlayCanvas.style.pointerEvents = 'none';
      host.appendChild(overlayCanvas);
    }
    ctx2d = overlayCanvas.getContext('2d', { alpha: false });
    return ctx2d;
  };

  const syncCanvasDimensions = () => {
    const measureEl = container ?? canvas;
    const rect = measureEl.getBoundingClientRect();
    const nextW = rect.width > 0 ? Math.floor(rect.width) : measureEl.clientWidth || 640;
    const nextH = rect.height > 0 ? Math.floor(rect.height) : measureEl.clientHeight || 360;
    width = Math.max(1, finiteOr(nextW, 640));
    height = Math.max(1, finiteOr(nextH, 360));
    dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);

    const pixelW = Math.max(1, Math.floor(width * dpr));
    const pixelH = Math.max(1, Math.floor(height * dpr));

    if (canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.width = pixelW;
      canvas.height = pixelH;
    }
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    if (overlayCanvas) {
      if (overlayCanvas.width !== pixelW || overlayCanvas.height !== pixelH) {
        overlayCanvas.width = pixelW;
        overlayCanvas.height = pixelH;
      }
      overlayCanvas.style.width = `${width}px`;
      overlayCanvas.style.height = `${height}px`;
    }

    if (gl && !gl.isContextLost() && mode === 'webgl') {
      gl.viewport(0, 0, pixelW, pixelH);
    }
    if (ctx2d && mode === 'fallback') {
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  };

  const initWebGL = (): boolean => {
    try {
      const contextOpts: WebGLContextAttributes = {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      };
      const nextGl =
        (canvas.getContext('webgl', contextOpts) as WebGLRenderingContext | null) ||
        (canvas.getContext('experimental-webgl', contextOpts) as WebGLRenderingContext | null);

      if (!nextGl || nextGl.isContextLost()) {
        return false;
      }

      quadProgram?.dispose();
      quadProgram = createQuadShaderProgram(nextGl, fragmentShader, vertexShader);
      gl = nextGl;
      mode = 'webgl';
      contextLost = false;
      removeOverlayCanvas();
      if (ctx2d && overlayCanvas === null && gl) {
        ctx2d = null;
      }
      syncCanvasDimensions();
      onEngineChange?.('webgl');
      return true;
    } catch {
      quadProgram?.dispose();
      quadProgram = null;
      return false;
    }
  };

  const engageFallback = () => {
    mode = 'fallback';
    ctx2d = acquire2DFallback();
    syncCanvasDimensions();
    onEngineChange?.('fallback');
  };

  if (!initWebGL()) {
    engageFallback();
  }

  const drawFrame = (dt: number) => {
    if (disposed) return;

    const interactive = isInteractive ? isInteractive() : true;
    const speed = finiteOr(getSpeed ? getSpeed() : 1, 1);

    if (isReducedMotion) {
      pointer.x = interactive && pointer.inside ? pointer.targetX : 0.5;
      pointer.y = interactive && pointer.inside ? pointer.targetY : 0.5;
      pointer.energy = interactive && pointer.inside ? 1 : 0;
    } else {
      elapsed += dt * speed;
      const targetEnergy = interactive && pointer.inside ? 1 : 0;
      const targetX = interactive && pointer.inside ? pointer.targetX : 0.5;
      const targetY = interactive && pointer.inside ? pointer.targetY : 0.5;
      const smooth = 1 - Math.exp(-8 * Math.max(dt, 0.001));
      pointer.x += (targetX - pointer.x) * smooth;
      pointer.y += (targetY - pointer.y) * smooth;
      pointer.energy += (targetEnergy - pointer.energy) * smooth;
    }

    const frame: ShaderFrameContext = {
      time: elapsed,
      dt,
      width,
      height,
      dpr,
      pointerX: clamp01(pointer.x),
      pointerY: clamp01(pointer.y),
      uvMouseX: clamp01(pointer.x),
      uvMouseY: clamp01(1 - pointer.y),
      pointerEnergy: clamp01(pointer.energy),
      isReducedMotion,
    };

    if (mode === 'webgl' && gl && quadProgram && !contextLost && !gl.isContextLost()) {
      gl.useProgram(quadProgram.program);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadProgram.buffer);
      if (quadProgram.positionLocation >= 0) {
        gl.enableVertexAttribArray(quadProgram.positionLocation);
        gl.vertexAttribPointer(quadProgram.positionLocation, 2, gl.FLOAT, false, 0, 0);
      }

      applyUniform(gl, quadProgram.getUniformLocation('u_time'), frame.time);
      applyUniform(gl, quadProgram.getUniformLocation('u_resolution'), [
        canvas.width,
        canvas.height,
      ]);
      applyUniform(gl, quadProgram.getUniformLocation('u_mouse'), [
        frame.uvMouseX,
        frame.uvMouseY,
      ]);
      applyUniform(
        gl,
        quadProgram.getUniformLocation('u_mouse_energy'),
        frame.pointerEnergy,
      );

      if (getUniforms) {
        const customUniforms = getUniforms(frame);
        for (const [name, value] of Object.entries(customUniforms)) {
          applyUniform(gl, quadProgram.getUniformLocation(name), value);
        }
      }

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return;
    }

    if (renderFallback) {
      const context2d = acquire2DFallback();
      if (context2d) {
        context2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderFallback(context2d, frame);
      }
    }
  };

  const cancelScheduled = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const tick = (now: number) => {
    rafId = 0;
    if (disposed || document.hidden) return;

    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = isReducedMotion ? 0 : Math.max(0, Math.min(finiteOr(rawDt, 0.016), 0.05));

    drawFrame(dt);

    if (!isReducedMotion && !document.hidden && !disposed) {
      rafId = requestAnimationFrame(tick);
    }
  };

  const scheduleFrame = () => {
    if (disposed || document.hidden || rafId) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  };

  const requestRender = () => {
    if (disposed || document.hidden) return;
    if (isReducedMotion) {
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    } else {
      scheduleFrame();
    }
  };

  const pointerTarget = container ?? canvas;

  const onPointerMove = (e: PointerEvent) => {
    const interactive = isInteractive ? isInteractive() : true;
    if (!interactive) return;
    const rect = pointerTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) return;
    pointer.targetX = clamp01(nx);
    pointer.targetY = clamp01(ny);
    pointer.inside = true;
    if (isReducedMotion) {
      requestRender();
    }
  };

  const onPointerLeave = () => {
    pointer.inside = false;
    if (isReducedMotion) {
      requestRender();
    }
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      cancelScheduled();
    } else {
      lastTime = performance.now();
      requestRender();
    }
  };

  const onMotionChange = (e: MediaQueryListEvent) => {
    isReducedMotion = e.matches;
    cancelScheduled();
    requestRender();
  };

  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    quadProgram = null;
    if (renderFallback) {
      engageFallback();
      requestRender();
    } else {
      cancelScheduled();
    }
  };

  const onContextRestored = () => {
    contextLost = false;
    if (initWebGL()) {
      requestRender();
    }
  };

  const observeTarget = container ?? canvas.parentElement ?? canvas;
  const resizeObserver = new ResizeObserver(() => {
    syncCanvasDimensions();
    if (isReducedMotion) {
      requestRender();
    }
  });
  resizeObserver.observe(observeTarget);

  pointerTarget.addEventListener('pointermove', onPointerMove);
  pointerTarget.addEventListener('pointerleave', onPointerLeave);
  document.addEventListener('visibilitychange', onVisibilityChange);
  motionQuery?.addEventListener('change', onMotionChange);
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  // Initial draw
  drawFrame(0);
  if (!isReducedMotion && !document.hidden) {
    scheduleFrame();
  }

  const destroy = () => {
    if (disposed) return;
    disposed = true;
    cancelScheduled();
    resizeObserver.disconnect();
    pointerTarget.removeEventListener('pointermove', onPointerMove);
    pointerTarget.removeEventListener('pointerleave', onPointerLeave);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    motionQuery?.removeEventListener('change', onMotionChange);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    quadProgram?.dispose();
    quadProgram = null;
    removeOverlayCanvas();
    ctx2d = null;
    gl = null;
  };

  return {
    requestRender,
    getMode: () => mode,
    destroy,
  };
}
