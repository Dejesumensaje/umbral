// Origen de celdas del kit de arte. Primero el atlas (TexturePacker JSON-hash, empaquetado
// por scripts/assets/pack-atlas); si una celda falta o el atlas no carga, un sustituto
// procedural plano. El pipeline sólo conoce esta interfaz.
import { Assets, BufferImageSource, Spritesheet, Texture, type Renderer, type SpritesheetData } from "pixi.js";
import { ProceduralKit } from "./ProceduralKit.ts";

export interface KitFrame {
  name: string;
  texture: Texture;
  /** Ancla en px dentro de la celda (pies de un sprite, esquina superior izquierda de un tile). */
  anchorX: number;
  anchorY: number;
  w: number;
  h: number;
  /** true si sale del sustituto procedural. */
  substitute: boolean;
}

export interface KitStatus {
  kind: "atlas" | "procedural";
  atlases: string[];
  errors: string[];
}

interface Sheet {
  name: string;
  sheet: Spritesheet;
  /** RGBA de la imagen completa (para siluetas y contornos). */
  rgba: Uint8Array;
  width: number;
}

export interface AtlasInput {
  name: string;
  pngUrl: string;
  data: unknown;
}

export class KitSource {
  readonly status: KitStatus;
  /** Celdas pedidas que no estaban en el atlas (servidas por el sustituto). */
  readonly substituted = new Set<string>();
  private readonly sheets: Sheet[];
  private readonly proc: ProceduralKit;
  private readonly frames = new Map<string, KitFrame | null>();
  private readonly silhouettes = new Map<string, Texture>();
  private readonly outlines = new Map<string, Texture>();

  constructor(sheets: Sheet[], proc: ProceduralKit, status: KitStatus) {
    this.sheets = sheets;
    this.proc = proc;
    this.status = status;
  }

  /** Celda del atlas, o null si no existe en ninguno. */
  atlasFrame(name: string): KitFrame | null {
    if (this.frames.has(name)) return this.frames.get(name) ?? null;
    let out: KitFrame | null = null;
    for (const s of this.sheets) {
      const t = s.sheet.textures[name];
      if (!t) continue;
      const w = t.frame.width;
      const h = t.frame.height;
      const a = t.defaultAnchor;
      out = { name, texture: t, anchorX: Math.round((a?.x ?? 0) * w), anchorY: Math.round((a?.y ?? 0) * h), w, h, substitute: false };
      break;
    }
    this.frames.set(name, out);
    return out;
  }

  /**
   * Celda del atlas o, si falta, el sustituto procedural. `hint` da el tamaño y el ancla
   * del sustituto cuando no se deduce del nombre (props sin celda en el kit).
   */
  frame(name: string, hint?: { w: number; h: number; anchorX: number; anchorY: number }): KitFrame {
    const f = this.atlasFrame(name);
    if (f) return f;
    this.substituted.add(name);
    return this.proc.frame(name, hint);
  }

  /** Versión blanca opaca de la celda (alfa binario): se tiñe para codificar datos o contornos. */
  silhouette(f: KitFrame): Texture {
    return this.derived(this.silhouettes, f, (rgba, w, h) => {
      const out = new Uint8Array(w * h * 4);
      for (let i = 0; i < w * h; i++) {
        const on = (rgba[i * 4 + 3] ?? 0) >= 128 ? 255 : 0;
        out.fill(on, i * 4, i * 4 + 4);
      }
      return out;
    });
  }

  /**
   * Contorno exterior doble de la silueta (Daniel tapado, DL-103): el anillo pegado a ella en
   * `inner` y el siguiente en `outer` (colores 0xRRGGBB). La celda crece 2 px por lado.
   */
  outline(f: KitFrame, inner: number, outer: number): Texture {
    return this.derived(
      this.outlines,
      f,
      (rgba, w, h) => {
        const G = 2;
        const W = w + 2 * G;
        const H = h + 2 * G;
        const on = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < w && y < h && (rgba[(y * w + x) * 4 + 3] ?? 0) >= 128;
        const ring1 = new Uint8Array(W * H);
        const at = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < W && y < H && ring1[y * W + x] === 1;
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            const sx = x - G;
            const sy = y - G;
            if (!on(sx, sy) && (on(sx - 1, sy) || on(sx + 1, sy) || on(sx, sy - 1) || on(sx, sy + 1))) ring1[y * W + x] = 1;
          }
        const out = new Uint8Array(W * H * 4);
        const put = (i: number, c: number): void => {
          out[i * 4] = (c >> 16) & 255;
          out[i * 4 + 1] = (c >> 8) & 255;
          out[i * 4 + 2] = c & 255;
          out[i * 4 + 3] = 255;
        };
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            const i = y * W + x;
            if (ring1[i]) put(i, inner);
            else if (!on(x - G, y - G) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) put(i, outer);
          }
        return out;
      },
      2,
      `${inner}-${outer}`,
    );
  }

  private derived(cache: Map<string, Texture>, f: KitFrame, make: (rgba: Uint8Array, w: number, h: number) => Uint8Array, grow = 0, variant = ""): Texture {
    const key = variant ? `${f.name}|${variant}` : f.name;
    let t = cache.get(key);
    if (t) return t;
    const rgba = this.rgbaOf(f);
    const data = make(rgba, f.w, f.h);
    const source = new BufferImageSource({ resource: data, width: f.w + 2 * grow, height: f.h + 2 * grow, scaleMode: "nearest", label: `derivada:${key}` });
    t = new Texture({ source, label: `derivada:${key}` });
    cache.set(key, t);
    return t;
  }

  /** RGBA de una celda (del atlas o del sustituto). */
  rgbaOf(f: KitFrame): Uint8Array {
    if (f.substitute) return this.proc.rgba(f.name) ?? new Uint8Array(f.w * f.h * 4);
    for (const s of this.sheets) {
      const t = s.sheet.textures[f.name];
      if (!t) continue;
      const out = new Uint8Array(f.w * f.h * 4);
      const fx = t.frame.x;
      const fy = t.frame.y;
      for (let y = 0; y < f.h; y++) out.set(s.rgba.subarray(((fy + y) * s.width + fx) * 4, ((fy + y) * s.width + fx + f.w) * 4), y * f.w * 4);
      return out;
    }
    return new Uint8Array(f.w * f.h * 4);
  }

  /** Bytes de textura estimados (atlas + derivadas + sustitutos), RGBA8. */
  textureBytes(): number {
    let n = 0;
    for (const s of this.sheets) n += s.sheet.textureSource.width * s.sheet.textureSource.height * 4;
    for (const m of [this.silhouettes, this.outlines]) for (const t of m.values()) n += t.source.width * t.source.height * 4;
    return n + this.proc.textureBytes();
  }
}

/** Carga los atlas; si alguno falla, el kit queda procedural para todo lo que falte. */
export async function loadKit(renderer: Renderer, atlases: AtlasInput[], proc: ProceduralKit): Promise<KitSource> {
  const sheets: Sheet[] = [];
  const errors: string[] = [];
  for (const a of atlases) {
    try {
      const texture = await Assets.load<Texture>(a.pngUrl);
      texture.source.scaleMode = "nearest";
      const sheet = new Spritesheet(texture, a.data as SpritesheetData);
      await sheet.parse();
      const px = renderer.extract.pixels(texture);
      sheets.push({ name: a.name, sheet, rgba: new Uint8Array(px.pixels.buffer, px.pixels.byteOffset, px.pixels.byteLength), width: px.width });
    } catch (error) {
      errors.push(`${a.name}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  const kind = sheets.length === atlases.length && atlases.length > 0 ? "atlas" : "procedural";
  return new KitSource(sheets, proc, { kind, atlases: sheets.map((s) => s.name), errors });
}

/** Kit sin atlas (fallo de carga o pruebas). */
export function proceduralKit(proc: ProceduralKit, error?: string): KitSource {
  return new KitSource([], proc, { kind: "procedural", atlases: [], errors: error ? [error] : [] });
}
