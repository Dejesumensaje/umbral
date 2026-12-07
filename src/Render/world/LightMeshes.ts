// Mallas de luz: abanico de triángulos sobre el polígono de visibilidad, con un shader
// de caída radial (y angular para el cono). Buffers reservados: sin asignaciones por frame.
import { Buffer, BufferUsage, Geometry, GlProgram, Mesh, Shader, UniformGroup } from "pixi.js";
import type { Point } from "../../Game/Systems/visibility.ts";
import lightFrag from "../shaders/light.frag?raw";
import worldVert from "../shaders/world.vert?raw";

let program: GlProgram | null = null;
function lightProgram(): GlProgram {
  program ??= GlProgram.from({ vertex: worldVert, fragment: lightFrag, name: "umbral-light" });
  return program;
}

const MAX_VERTS = 2048;

export interface LightParams {
  cx: number;
  cy: number;
  radius: number;
  color: [number, number, number];
  outerColor?: [number, number, number];
  squashY?: number;
  intensity: number;
  falloffExp: number;
  headroom: number;
  cone?: { dirX: number; dirY: number; cosInner: number; cosOuter: number; nearFadePx: number };
}

export class LightMesh {
  readonly mesh: Mesh<Geometry, Shader>;
  private readonly positions = new Float32Array(MAX_VERTS * 2);
  private readonly indices = new Uint32Array(MAX_VERTS * 3);
  private readonly posBuffer: Buffer;
  private readonly idxBuffer: Buffer;
  private readonly geometry: Geometry;
  readonly uniforms: UniformGroup;

  constructor(label: string) {
    this.posBuffer = new Buffer({ data: this.positions, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST, label: `${label}-pos` });
    this.idxBuffer = new Buffer({ data: this.indices, usage: BufferUsage.INDEX | BufferUsage.COPY_DST, label: `${label}-idx` });
    this.geometry = new Geometry({ attributes: { aPosition: { buffer: this.posBuffer, format: "float32x2" } }, indexBuffer: this.idxBuffer });
    this.uniforms = new UniformGroup({
      uCenter: { value: new Float32Array(2), type: "vec2<f32>" },
      uRadius: { value: 1, type: "f32" },
      uLightColor: { value: new Float32Array(3), type: "vec3<f32>" },
      uOuterColor: { value: new Float32Array(3), type: "vec3<f32>" },
      uSquashY: { value: 1, type: "f32" },
      uIntensity: { value: 1, type: "f32" },
      uFalloffExp: { value: 1, type: "f32" },
      uDir: { value: new Float32Array([1, 0]), type: "vec2<f32>" },
      uCosInner: { value: 1, type: "f32" },
      uCosOuter: { value: 0, type: "f32" },
      uCone: { value: 0, type: "f32" },
      uHeadroom: { value: 1, type: "f32" },
      uNearFade: { value: 1, type: "f32" },
    });
    const shader = new Shader({ glProgram: lightProgram(), resources: { lightUniforms: this.uniforms } });
    this.mesh = new Mesh({ geometry: this.geometry, shader, label });
    this.mesh.blendMode = "add";
  }

  /** Abanico desde el centro sobre el polígono (cerrado). */
  setPolygon(cx: number, cy: number, poly: readonly Point[]): void {
    const n = Math.min(poly.length, MAX_VERTS - 2);
    const pos = this.positions;
    pos[0] = cx;
    pos[1] = cy;
    for (let i = 0; i < n; i++) {
      const p = poly[i] as Point;
      pos[2 + i * 2] = p.x;
      pos[3 + i * 2] = p.y;
    }
    const idx = this.indices;
    for (let i = 0; i < n; i++) {
      idx[i * 3] = 0;
      idx[i * 3 + 1] = 1 + i;
      idx[i * 3 + 2] = 1 + ((i + 1) % n);
    }
    this.posBuffer.update((n + 1) * 2 * 4);
    this.idxBuffer.update(n * 3 * 4);
    this.geometry.indexCount = n * 3;
    this.mesh.visible = n >= 3;
  }

  setParams(p: LightParams): void {
    const u = this.uniforms.uniforms as Record<string, unknown>;
    const c = u["uCenter"] as Float32Array;
    c[0] = p.cx;
    c[1] = p.cy;
    u["uRadius"] = p.radius;
    (u["uLightColor"] as Float32Array).set(p.color);
    (u["uOuterColor"] as Float32Array).set(p.outerColor ?? p.color);
    u["uSquashY"] = p.squashY ?? 1;
    u["uIntensity"] = p.intensity;
    u["uFalloffExp"] = p.falloffExp;
    u["uHeadroom"] = p.headroom;
    if (p.cone) {
      const d = u["uDir"] as Float32Array;
      d[0] = p.cone.dirX;
      d[1] = p.cone.dirY;
      u["uCosInner"] = p.cone.cosInner;
      u["uCosOuter"] = p.cone.cosOuter;
      u["uNearFade"] = Math.max(1e-3, p.cone.nearFadePx);
      u["uCone"] = 1;
    } else u["uCone"] = 0;
    this.uniforms.update();
  }
}
