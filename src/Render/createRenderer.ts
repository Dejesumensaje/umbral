// Arranque del renderer: sólo WebGL 2 (la forma de array de `preference` excluye WebGPU y
// Canvas; render-notas-tecnicas, hallazgo 2). Si no hay WebGL 2, lanza: el cliente muestra
// el aviso de «no compatible» (spec R-03, AC-11).
import { autoDetectRenderer, RendererType, TextureSource, type WebGLRenderer } from "pixi.js";

export interface RendererInfo {
  pixiVersion: string;
  webglVersion: number;
  /** Cadena de WEBGL_debug_renderer_info (o RENDERER si no está disponible). */
  gpu: string;
  vendor: string;
}

export async function createRenderer(canvas: HTMLCanvasElement, width: number, height: number): Promise<WebGLRenderer> {
  TextureSource.defaultOptions.scaleMode = "nearest";
  const renderer = await autoDetectRenderer({
    canvas,
    width,
    height,
    preference: ["webgl"],
    preferWebGLVersion: 2,
    resolution: 1,
    autoDensity: false,
    antialias: false,
    roundPixels: true,
    powerPreference: "high-performance",
    backgroundColor: 0x0b0d12,
    clearBeforeRender: true,
  });
  if (renderer.type !== RendererType.WEBGL) {
    renderer.destroy();
    throw new Error("WebGL no disponible");
  }
  const gl = renderer as WebGLRenderer;
  if (gl.context.webGLVersion !== 2) {
    renderer.destroy();
    throw new Error("WebGL 2 no disponible");
  }
  return gl;
}

export function rendererInfo(r: WebGLRenderer, pixiVersion: string): RendererInfo {
  const gl = r.gl;
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  const vendor = String(ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR));
  return { pixiVersion, webglVersion: r.context.webGLVersion, gpu, vendor };
}
