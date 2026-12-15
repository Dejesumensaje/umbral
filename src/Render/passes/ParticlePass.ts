// Partículas (después de la composición con luz): una malla y una llamada de dibujo por
// capa (iluminada, emisiva). Quads en px enteros del RT interno, sin suavizado; las formas
// (trazo, onda, mancha) se rasterizan en el fragmento sobre la rejilla de píxel.
// Entradas: el ParticleSystem (src/Game), la textura de luz (lightRT alto o bajo) y los
// claros (Daniel, seleccionado, salida) donde no se dibuja nada.
import { Buffer, BufferUsage, Container, Geometry, GlProgram, Mesh, Shader, UniformGroup, type Renderer, type RenderTexture, type Texture } from "pixi.js";
import { FORMA_CODIGO, particleSize, type Capa, type ParticleSystem, type PreajusteDef } from "../../Game/Systems/particles.ts";
import { colorEfecto } from "../paletaEfectos.ts";
import particleFrag from "../shaders/particle.frag?raw";
import particleVert from "../shaders/particle.vert?raw";

/** Claro elíptico en px de mundo (centro y radios). */
export interface Claro {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface ParticleRenderParams {
  pasosAlfa: number;
  bandasLuz: number;
  headroom: number;
}

export interface ParticleFrame {
  /** Px de mundo de la esquina del RT (cam.intX - margen). */
  originX: number;
  originY: number;
  /** Hasta 4 claros. */
  claros: readonly Claro[];
}

const CAPAS: readonly Capa[] = ["iluminada", "emisiva"];

let program: GlProgram | null = null;
function particleProgram(): GlProgram {
  program ??= GlProgram.from({ vertex: particleVert, fragment: particleFrag, name: "umbral-particles" });
  return program;
}

class LayerMesh {
  readonly mesh: Mesh<Geometry, Shader>;
  readonly uniforms: UniformGroup;
  readonly pos: Float32Array;
  readonly local: Float32Array;
  readonly tint: Float32Array;
  readonly param: Float32Array;
  readonly lightP: Float32Array;
  private readonly bufs: Buffer[];
  private readonly geometry: Geometry;
  quads = 0;

  constructor(capacity: number, lit: boolean, light: Texture, rtW: number, rtH: number, p: ParticleRenderParams, lightH: number) {
    const v = capacity * 4;
    this.pos = new Float32Array(v * 2);
    this.local = new Float32Array(v * 2);
    this.tint = new Float32Array(v * 4);
    this.param = new Float32Array(v * 4);
    this.lightP = new Float32Array(v * 2);
    const idx = new Uint32Array(capacity * 6);
    for (let i = 0; i < capacity; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
    const mk = (data: Float32Array, label: string) => new Buffer({ data, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST, label });
    this.bufs = [mk(this.pos, "p-pos"), mk(this.local, "p-local"), mk(this.tint, "p-tint"), mk(this.param, "p-param"), mk(this.lightP, "p-light")];
    const [bPos, bLocal, bTint, bParam, bLight] = this.bufs as [Buffer, Buffer, Buffer, Buffer, Buffer];
    this.geometry = new Geometry({
      attributes: {
        aPosition: { buffer: bPos, format: "float32x2" },
        aLocal: { buffer: bLocal, format: "float32x2" },
        aTint: { buffer: bTint, format: "float32x4" },
        aParam: { buffer: bParam, format: "float32x4" },
        aLightP: { buffer: bLight, format: "float32x2" },
      },
      indexBuffer: new Buffer({ data: idx, usage: BufferUsage.INDEX, label: "p-idx" }),
    });
    this.uniforms = new UniformGroup({
      uRtSize: { value: new Float32Array([rtW, rtH]), type: "vec2<f32>" },
      uLightSize: { value: new Float32Array([rtW, lightH]), type: "vec2<f32>" },
      uCam: { value: new Float32Array(2), type: "vec2<f32>" },
      uLit: { value: lit ? 1 : 0, type: "f32" },
      uHeadroom: { value: p.headroom, type: "f32" },
      uAlphaSteps: { value: p.pasosAlfa, type: "f32" },
      uLightBands: { value: p.bandasLuz, type: "f32" },
      uClaro0: { value: new Float32Array(4), type: "vec4<f32>" },
      uClaro1: { value: new Float32Array(4), type: "vec4<f32>" },
      uClaro2: { value: new Float32Array(4), type: "vec4<f32>" },
      uClaro3: { value: new Float32Array(4), type: "vec4<f32>" },
    });
    const shader = new Shader({ glProgram: particleProgram(), resources: { uLight: light.source, particleUniforms: this.uniforms } });
    this.mesh = new Mesh({ geometry: this.geometry, shader, label: lit ? "particulas-iluminadas" : "particulas-emisivas" });
  }

  setLight(light: Texture): void {
    this.mesh.shader!.resources["uLight"] = light.source;
  }

  commit(): void {
    const n = this.quads;
    const sizes = [2, 2, 4, 4, 2];
    this.bufs.forEach((b, k) => b.update(n * 4 * (sizes[k] as number) * 4));
    this.geometry.indexCount = n * 6;
    this.mesh.visible = n > 0;
  }
}

export class ParticlePass {
  private readonly root = new Container();
  private readonly layers: Record<Capa, LayerMesh>;
  private readonly renderer: Renderer;
  /** Por emisor: índice de capa, código de forma, color, alfa, umbral y suelo de luz, achatado. */
  private emisores: { capa: Capa; forma: number; rgb: [number, number, number]; umbral: number; luzMin: number; achatado: number }[] = [];
  private preset: PreajusteDef | null = null;

  constructor(renderer: Renderer, rtW: number, rtH: number, capacity: number, light: Texture, params: ParticleRenderParams, lightH: number = rtH) {
    this.renderer = renderer;
    this.layers = {
      iluminada: new LayerMesh(capacity, true, light, rtW, rtH, params, lightH),
      emisiva: new LayerMesh(capacity, false, light, rtW, rtH, params, lightH),
    };
    for (const c of CAPAS) this.root.addChild(this.layers[c].mesh);
  }

  setLightSource(light: Texture): void {
    for (const c of CAPAS) this.layers[c].setLight(light);
  }

  private bind(preset: PreajusteDef): void {
    if (this.preset === preset) return;
    this.preset = preset;
    this.emisores = preset.emisores.map((e) => ({
      capa: e.capa,
      forma: FORMA_CODIGO[e.forma],
      rgb: colorEfecto(e.color),
      umbral: e.umbralLuz ?? 0,
      luzMin: e.luzMin ?? 0,
      achatado: e.achatado ?? 1,
    }));
  }

  /** Cuántos quads se dibujaron por capa en el último render. */
  get stats(): Record<Capa, number> {
    return { iluminada: this.layers.iluminada.quads, emisiva: this.layers.emisiva.quads };
  }

  /** Dibuja las partículas sobre `target` (sin limpiar). Una llamada por capa no vacía. */
  render(target: RenderTexture, sys: ParticleSystem, f: ParticleFrame): void {
    this.bind(sys.preset);
    for (const c of CAPAS) this.layers[c].quads = 0;
    const ox = f.originX;
    const oy = f.originY;
    for (let i = 0; i < sys.count; i++) {
      const em = this.emisores[sys.emitter[i] as number];
      if (!em) continue;
      const alpha = sys.alpha[i] as number;
      if (alpha <= 0) continue;
      const L = this.layers[em.capa];
      const q = L.quads;
      const cx = Math.floor((sys.x[i] as number) - ox);
      const cy = Math.floor((sys.y[i] as number) - oy);
      const size = Math.max(0, particleSize(sys, i));
      // Rectángulo del quad (x0, y0, x1, y1) y coordenadas locales de sus esquinas.
      let x0: number, y0: number, x1: number, y1: number, lx: number, ly: number;
      let p1 = 0;
      let p2 = 0;
      if (em.forma === FORMA_CODIGO.trazo) {
        const vx = sys.vx[i] as number;
        const vy = sys.vy[i] as number;
        const vl = Math.hypot(vx, vy) || 1;
        const len = Math.max(0, size - 1);
        const ex = Math.round((vx / vl) * len);
        const ey = Math.round((vy / vl) * len);
        // El trazo termina en la partícula y se extiende hacia atrás.
        const sx = cx - ex;
        const sy = cy - ey;
        x0 = Math.min(sx, cx);
        y0 = Math.min(sy, cy);
        x1 = Math.max(sx, cx) + 1;
        y1 = Math.max(sy, cy) + 1;
        lx = x0 - sx;
        ly = y0 - sy;
        p1 = ex;
        p2 = ey;
      } else if (em.forma === FORMA_CODIGO.onda || em.forma === FORMA_CODIGO.mancha) {
        const rx = Math.max(1, size);
        const ry = Math.max(1, Math.ceil(size * em.achatado));
        x0 = cx - rx;
        y0 = cy - ry;
        x1 = cx + rx + 1;
        y1 = cy + ry + 1;
        lx = -rx;
        ly = -ry;
        p1 = size;
        p2 = em.achatado;
      } else {
        const s = Math.max(1, size);
        x0 = cx;
        y0 = cy;
        x1 = cx + s;
        y1 = cy + s;
        lx = 0;
        ly = 0;
      }
      const w = x1 - x0;
      const h = y1 - y0;
      const v = q * 4;
      L.pos.set([x0, y0, x1, y0, x1, y1, x0, y1], v * 2);
      L.local.set([lx, ly, lx + w, ly, lx + w, ly + h, lx, ly + h], v * 2);
      const [r, g, b] = em.rgb;
      for (let k = 0; k < 4; k++) {
        L.tint.set([r, g, b, alpha], (v + k) * 4);
        L.param.set([em.forma, p1, p2, 0], (v + k) * 4);
        L.lightP.set([em.umbral, em.luzMin], (v + k) * 2);
      }
      L.quads = q + 1;
    }
    for (const c of CAPAS) {
      const L = this.layers[c];
      const u = L.uniforms.uniforms as Record<string, unknown>;
      (u["uCam"] as Float32Array).set([ox, oy]);
      for (let k = 0; k < 4; k++) {
        const cl = f.claros[k];
        (u[`uClaro${k}`] as Float32Array).set(cl ? [cl.x, cl.y, cl.rx, cl.ry] : [0, 0, 0, 0]);
      }
      L.uniforms.update();
      L.commit();
    }
    if (this.layers.iluminada.quads + this.layers.emisiva.quads === 0) return;
    this.renderer.render({ container: this.root, target, clear: false });
  }
}
