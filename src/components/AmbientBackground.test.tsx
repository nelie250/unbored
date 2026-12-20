import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AmbientBackground } from "@/components/AmbientBackground";

function createFakeGl() {
  return {
    VERTEX_SHADER: 0x8b31,
    FRAGMENT_SHADER: 0x8b30,
    COMPILE_STATUS: 0x8b81,
    LINK_STATUS: 0x8b82,
    ARRAY_BUFFER: 0x8892,
    STATIC_DRAW: 0x88e4,
    FLOAT: 0x1406,
    COLOR_BUFFER_BIT: 0x4000,
    TRIANGLE_STRIP: 0x0005,
    BLEND: 0x0be2,
    DEPTH_TEST: 0x0b71,
    createShader: vi.fn(() => ({})),
    shaderSource: vi.fn(),
    compileShader: vi.fn(),
    getShaderParameter: vi.fn(() => true),
    deleteShader: vi.fn(),
    createProgram: vi.fn(() => ({})),
    attachShader: vi.fn(),
    linkProgram: vi.fn(),
    getProgramParameter: vi.fn(() => true),
    deleteProgram: vi.fn(),
    getAttribLocation: vi.fn(() => 0),
    getUniformLocation: vi.fn(() => ({})),
    createBuffer: vi.fn(() => ({})),
    bindBuffer: vi.fn(),
    bufferData: vi.fn(),
    enableVertexAttribArray: vi.fn(),
    vertexAttribPointer: vi.fn(),
    disable: vi.fn(),
    clearColor: vi.fn(),
    viewport: vi.fn(),
    useProgram: vi.fn(),
    uniform2f: vi.fn(),
    uniform1f: vi.fn(),
    uniform3fv: vi.fn(),
    clear: vi.fn(),
    drawArrays: vi.fn(),
    deleteBuffer: vi.fn(),
  };
}

function stubCanvasContext(value: WebGLRenderingContext | null) {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    value as never,
  );
}

function stubAnimationFrame() {
  const pending: { callback: FrameRequestCallback | null } = {
    callback: null,
  };
  const request = vi.fn((callback: FrameRequestCallback) => {
    pending.callback = callback;
    return 1;
  });
  const cancel = vi.fn();
  vi.stubGlobal("requestAnimationFrame", request);
  vi.stubGlobal("cancelAnimationFrame", cancel);
  return { pending, request, cancel };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("AmbientBackground", () => {
  it("renders a decorative, non-interactive canvas", () => {
    stubCanvasContext(null);

    render(<AmbientBackground />);

    const canvas = document.querySelector("canvas");
    expect(canvas).not.toBeNull();
    expect(canvas).toHaveAttribute("aria-hidden", "true");
    expect(canvas).toHaveClass("pointer-events-none");
  });

  it("hides itself quietly when WebGL is not available", () => {
    stubCanvasContext(null);
    const { pending, request } = stubAnimationFrame();

    render(<AmbientBackground />);

    const canvas = document.querySelector("canvas");
    expect(canvas).toHaveStyle({ display: "none" });
    expect(request).not.toHaveBeenCalled();
    expect(pending.callback).toBeNull();
  });

  it("draws animated frames, registers ripples and cleans up on unmount", () => {
    const gl = createFakeGl();
    stubCanvasContext(gl as unknown as WebGLRenderingContext);
    const { pending, cancel } = stubAnimationFrame();

    const { unmount } = render(<AmbientBackground />);

    expect(pending.callback).not.toBeNull();
    pending.callback?.(16);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(gl.drawArrays).toHaveBeenCalledWith(gl.TRIANGLE_STRIP, 0, 4);

    window.dispatchEvent(
      new MouseEvent("pointerdown", { clientX: 100, clientY: 120 }),
    );
    pending.callback?.(32);
    expect(gl.uniform3fv).toHaveBeenCalledTimes(2);
    const uniforms = gl.uniform3fv.mock.calls.at(-1)?.[1] as Float32Array;
    expect(uniforms[2]).toBeGreaterThanOrEqual(0);

    unmount();

    expect(cancel).toHaveBeenCalled();
    expect(gl.deleteBuffer).toHaveBeenCalledTimes(1);
    expect(gl.deleteProgram).toHaveBeenCalledTimes(1);
  });

  it("draws a single still frame when reduced motion is requested", () => {
    const gl = createFakeGl();
    stubCanvasContext(gl as unknown as WebGLRenderingContext);
    const { request } = stubAnimationFrame();
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    );

    render(<AmbientBackground />);

    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(request).not.toHaveBeenCalled();

    window.dispatchEvent(
      new MouseEvent("pointerdown", { clientX: 100, clientY: 120 }),
    );
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
  });
});
