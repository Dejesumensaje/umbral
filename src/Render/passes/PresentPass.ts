// Pasada 5: sceneRT → canvas con sharp-bilinear y la fracción de cámara.
import { Container, UniformGroup, type Renderer, type RenderTexture } from "pixi.js";
import presentFrag from "../shaders/present.frag?raw";
import { quadGeometry, quadMesh, setQuad } from "./quad.ts";

export interface PresentRect {
  x: number;
  y: number;
  w: number;
  h: number;
  scale: number;
}

export class PresentPass {
  private readonly root = new Container();
  private readonly uniforms: UniformGroup;
  private readonly geometry = quadGeometry(0, 0, 1, 1);
  private readonly mesh;

  private readonly renderer: Renderer;

  constructor(renderer: Renderer, scene: RenderTexture, viewW: number, viewH: number, margin: number) {
    this.renderer = renderer;
    this.uniforms = new UniformGroup({
      uViewSize: { value: new Float32Array([viewW, viewH]), type: "vec2<f32>" },
      uSrcSize: { value: new Float32Array([scene.width, scene.height]), type: "vec2<f32>" },
      uFrac: { value: new Float32Array(2), type: "vec2<f32>" },
      uMargin: { value: margin, type: "f32" },
      uScale: { value: 1, type: "f32" },
      uNearest: { value: 0, type: "f32" },
    });
    this.mesh = quadMesh("umbral-present", presentFrag, { uScene: scene.source, presentUniforms: this.uniforms }, this.geometry);
    this.root.addChild(this.mesh);
  }

  render(rect: PresentRect, fracX: number, fracY: number, clear: [number, number, number, number], nearest = false): void {
    setQuad(this.geometry, rect.x, rect.y, rect.w, rect.h);
    const u = this.uniforms.uniforms as Record<string, unknown>;
    (u["uFrac"] as Float32Array).set([fracX, fracY]);
    u["uScale"] = rect.scale;
    u["uNearest"] = nearest ? 1 : 0;
    this.uniforms.update();
    this.renderer.render({ container: this.root, clear: true, clearColor: clear });
  }
}
