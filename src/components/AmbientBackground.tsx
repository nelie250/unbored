"use client";

import { useEffect, useRef } from "react";

const RIPPLE_COUNT = 3;
const RIPPLE_LIFETIME = 2.2;
const STATIC_TIME = 24;
/** The artwork is soft, so rendering below native resolution is plenty. */
const RENDER_SCALE = 0.7;

const VERTEX_SHADER = `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision mediump float;

uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uPointer;
uniform vec3 uRipples[${RIPPLE_COUNT}];

const vec3 TEAL = vec3(0.078, 0.722, 0.651);
const vec3 AMBER = vec3(0.984, 0.749, 0.141);
const vec3 SKY = vec3(0.220, 0.741, 0.973);
const vec3 VIOLET = vec3(0.655, 0.545, 0.980);

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float blob(vec2 p, vec2 center, float radius) {
  vec2 d = p - center;
  return exp(-dot(d, d) / (radius * radius));
}

float sparkleLayer(vec2 p, float time, float cell, float seed, out float tone) {
  vec2 g = p / cell;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = hash(id + seed);
  float h2 = hash(id + seed + 19.19);
  float h3 = hash(id + seed + 7.31);
  vec2 offset = (vec2(h, h2) - 0.5) * 0.55;
  float twinkle = 0.5 + 0.5 * sin(time * (0.45 + h3 * 1.25) + h * 6.2831);
  twinkle = twinkle * twinkle;
  twinkle = twinkle * twinkle;
  vec2 q = f - offset;
  float d = length(q);
  float core = exp(-d * d / 0.002);
  vec2 aq = abs(q);
  float rays = exp(-aq.x * 46.0) * exp(-aq.y * 9.0)
             + exp(-aq.y * 46.0) * exp(-aq.x * 9.0);
  tone = h2;
  return (core + rays * 0.35) * twinkle * step(0.62, h);
}

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  float aspect = res.x / res.y;
  vec2 p = (gl_FragCoord.xy - 0.5 * res) / res.y;
  float t = uTime;
  vec2 pointer = (uPointer - 0.5) * vec2(aspect, 1.0);

  // Slow aurora blobs drifting on long, out-of-sync loops.
  float w1 = blob(p, vec2(0.55 * aspect + 0.12 * sin(t * 0.12), 0.40 + 0.08 * cos(t * 0.10)), 0.62) * 1.1;
  float w2 = blob(p, vec2(-0.55 * aspect + 0.12 * cos(t * 0.09), 0.30 + 0.09 * sin(t * 0.13)), 0.58) * 1.0;
  float w3 = blob(p, vec2(0.22 * aspect * sin(t * 0.07), -0.50 + 0.10 * cos(t * 0.09)), 0.60) * 1.0;
  float w4 = blob(p, vec2(-0.30 * aspect * cos(t * 0.06) - 0.1 * aspect, -0.18 + 0.14 * sin(t * 0.12)), 0.42) * 0.8;
  float wp = blob(p, pointer, 0.30) * 0.7;

  float total = w1 + w2 + w3 + w4 + wp + 1e-5;
  vec3 auroraCol =
    (w1 * TEAL + w2 * AMBER + w3 * SKY + w4 * VIOLET + wp * TEAL) / total;
  float auroraA = (1.0 - exp(-total * 0.85)) * 0.36;

  // Fireflies: sparse cells that twinkle, brighter near the pointer.
  float boost = 1.0 + 0.9 * blob(p, pointer, 0.24);
  float toneA = 0.0;
  float toneB = 0.0;
  float sA = sparkleLayer(p, t, 0.14, 3.7, toneA) * boost;
  float sB = sparkleLayer(p, t + 4.0, 0.21, 11.3, toneB) * boost * 0.8;
  vec3 sparkCol =
    mix(vec3(0.05, 0.52, 0.47), vec3(0.80, 0.47, 0.06), step(0.72, toneA)) * sA +
    mix(vec3(0.05, 0.52, 0.47), vec3(0.80, 0.47, 0.06), step(0.72, toneB)) * sB;
  float sparkA = sA + sB;

  // Ripples expanding and fading from recent clicks or taps.
  float rippleA = 0.0;
  vec3 rippleCol = vec3(0.0);
  for (int i = 0; i < ${RIPPLE_COUNT}; i++) {
    float age = t - uRipples[i].z;
    if (age > 0.0 && age < ${RIPPLE_LIFETIME.toFixed(1)}) {
      vec2 center = (uRipples[i].xy - 0.5) * vec2(aspect, 1.0);
      float d = length(p - center);
      float radius = 0.05 + age * 0.34;
      float off = d - radius;
      float ring = exp(-(off * off) / 0.0009);
      float fade = 1.0 - age / ${RIPPLE_LIFETIME.toFixed(1)};
      float amount = ring * fade * fade * 0.48;
      rippleA += amount;
      rippleCol += mix(vec3(0.05, 0.52, 0.47), vec3(0.85, 0.52, 0.08), smoothstep(0.0, 2.2, age)) * amount;
    }
  }

  float lightA = clamp(sparkA + rippleA, 0.0, 1.0);
  vec3 lightCol = (sparkCol + rippleCol) / max(sparkA + rippleA, 1e-4);
  float outA = clamp(auroraA + lightA * 0.8, 0.0, 0.92);
  vec3 outCol = mix(auroraCol, lightCol, clamp(lightA / max(outA, 1e-4), 0.0, 1.0));
  gl_FragColor = vec4(outCol, outA);
}
`;

type PointerPoint = { x: number; y: number };

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) {
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vertex || !fragment) {
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    return null;
  }
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

/**
 * Decorative animated background (raw WebGL, no dependencies):
 * - slow aurora blobs that drift behind the page
 * - twinkling fireflies that brighten near the pointer
 * - soft ripples wherever the visitor clicks or taps
 *
 * Purely decorative: it ignores pointer events and is hidden from assistive
 * tech. With `prefers-reduced-motion` it draws one still frame, and it pauses
 * while the tab is hidden. If WebGL is unavailable the CSS background in
 * `globals.css` is the static fallback.
 */
export function AmbientBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }

    const context = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: "low-power",
    });
    if (!context) {
      canvas.style.display = "none";
      return undefined;
    }
    // Non-null aliases so TypeScript keeps their types inside the helpers below.
    const gl: WebGLRenderingContext = context;
    const surface: HTMLCanvasElement = canvas;

    const program = createProgram(gl);
    const buffer = gl.createBuffer();
    if (!program || !buffer) {
      surface.style.display = "none";
      return undefined;
    }

    const positionLocation = gl.getAttribLocation(program, "aPosition");
    const resolutionLocation = gl.getUniformLocation(program, "uResolution");
    const timeLocation = gl.getUniformLocation(program, "uTime");
    const pointerLocation = gl.getUniformLocation(program, "uPointer");
    const ripplesLocation = gl.getUniformLocation(program, "uRipples[0]");

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);

    const motionQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    let reducedMotion = motionQuery?.matches ?? false;
    let disposed = false;
    let rafId = 0;
    let lastFrame = 0;
    let elapsed = 0;

    const pointer: PointerPoint = { x: 0.5, y: 0.6 };
    const targetPointer: PointerPoint = { x: 0.5, y: 0.6 };

    // xy = normalized position (y up), z = start time in seconds.
    const ripples = new Float32Array(RIPPLE_COUNT * 3);
    for (let index = 0; index < RIPPLE_COUNT; index += 1) {
      ripples[index * 3 + 2] = -1000;
    }
    let nextRipple = 0;

    function resizeCanvas() {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5) * RENDER_SCALE;
      const width = Math.max(1, Math.round(window.innerWidth * ratio));
      const height = Math.max(1, Math.round(window.innerHeight * ratio));
      if (surface.width !== width || surface.height !== height) {
        surface.width = width;
        surface.height = height;
        gl.viewport(0, 0, width, height);
      }
    }

    function draw(time: number) {
      gl.useProgram(program);
      gl.uniform2f(resolutionLocation, surface.width, surface.height);
      gl.uniform1f(timeLocation, time);
      gl.uniform2f(pointerLocation, pointer.x, pointer.y);
      gl.uniform3fv(ripplesLocation, ripples);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function frame(now: number) {
      rafId = 0;
      if (disposed) {
        return;
      }
      const delta =
        lastFrame === 0 ? 0 : Math.min((now - lastFrame) / 1000, 0.1);
      lastFrame = now;
      elapsed += delta;
      const ease = 1 - Math.exp(-delta * 3.5);
      pointer.x += (targetPointer.x - pointer.x) * ease;
      pointer.y += (targetPointer.y - pointer.y) * ease;
      draw(elapsed);
      if (!reducedMotion && !document.hidden) {
        rafId = requestAnimationFrame(frame);
      }
    }

    function stopLoop() {
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastFrame = 0;
    }

    function syncAnimation() {
      stopLoop();
      if (disposed) {
        return;
      }
      resizeCanvas();
      if (reducedMotion) {
        // Same artwork as one calm, still frame.
        pointer.x = targetPointer.x;
        pointer.y = targetPointer.y;
        draw(STATIC_TIME);
        return;
      }
      if (document.hidden) {
        return;
      }
      rafId = requestAnimationFrame(frame);
    }

    function handleResize() {
      resizeCanvas();
      if (reducedMotion) {
        draw(STATIC_TIME);
      }
    }

    function handlePointerMove(event: PointerEvent) {
      if (reducedMotion) {
        return;
      }
      targetPointer.x = event.clientX / Math.max(window.innerWidth, 1);
      targetPointer.y = 1 - event.clientY / Math.max(window.innerHeight, 1);
    }

    function handlePointerDown(event: PointerEvent) {
      if (reducedMotion) {
        return;
      }
      const slot = nextRipple;
      nextRipple = (nextRipple + 1) % RIPPLE_COUNT;
      ripples[slot * 3] = event.clientX / Math.max(window.innerWidth, 1);
      ripples[slot * 3 + 1] =
        1 - event.clientY / Math.max(window.innerHeight, 1);
      ripples[slot * 3 + 2] = elapsed;
    }

    function handleVisibility() {
      if (document.hidden) {
        stopLoop();
      } else {
        syncAnimation();
      }
    }

    function handleMotionChange() {
      reducedMotion = motionQuery?.matches ?? false;
      syncAnimation();
    }

    function handleContextLost(event: Event) {
      event.preventDefault();
      disposed = true;
      stopLoop();
      surface.style.display = "none";
    }

    surface.addEventListener("webglcontextlost", handleContextLost);
    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    window.addEventListener("pointerdown", handlePointerDown, {
      passive: true,
    });
    document.addEventListener("visibilitychange", handleVisibility);
    motionQuery?.addEventListener("change", handleMotionChange);

    syncAnimation();

    return () => {
      disposed = true;
      stopLoop();
      surface.removeEventListener("webglcontextlost", handleContextLost);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("visibilitychange", handleVisibility);
      motionQuery?.removeEventListener("change", handleMotionChange);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ zIndex: -2 }}
      className="pointer-events-none fixed inset-0 h-full w-full"
    />
  );
}
