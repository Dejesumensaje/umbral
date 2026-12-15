import { Geometry, GlProgram, Mesh, Shader, type UniformGroup } from "pixi.js";
import quadVert from "../shaders/quad.vert?raw";

/** Quad con UV 0..1 que ocupa (x, y, w, h). */
export function quadGeometry(x: number, y: number, w: number, h: number): Geometry {
  return new Geometry({
    attributes: {
      aPosition: [x, y, x + w, y, x + w, y + h, x, y + h],
      aUV: [0, 0, 1, 0, 1, 1, 0, 1],
    },
    indexBuffer: [0, 1, 2, 0, 2, 3],
  });
}

export function setQuad(geometry: Geometry, x: number, y: number, w: number, h: number): void {
  const buf = geometry.getBuffer("aPosition");
  const d = buf.data as Float32Array;
  d.set([x, y, x + w, y, x + w, y + h, x, y + h]);
  buf.update();
}

export function quadMesh(name: string, fragment: string, resources: Record<string, unknown>, geometry: Geometry): Mesh<Geometry, Shader> {
  const glProgram = GlProgram.from({ vertex: quadVert, fragment, name });
  const shader = new Shader({ glProgram, resources });
  return new Mesh({ geometry, shader, label: name });
}

export type { UniformGroup };
