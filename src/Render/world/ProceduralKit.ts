// Sustituto PROCEDURAL del kit: celdas planas con IDs de assets/palette.json, del mismo
// tamaño y ancla que las del atlas. Sólo se usa si una celda falta o el atlas no carga;
// se nota a simple vista (sin textura pintada) y el overlay de depuración lo dice.
import { BufferImageSource, Texture } from "pixi.js";
import { pal } from "../palette.ts";
import type { KitFrame } from "./KitSource.ts";

class Pix {
  readonly data: Uint8Array;
  readonly w: number;
  readonly h: number;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Uint8Array(w * h * 4);
  }
  px(x: number, y: number, id: string): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const c = pal(id);
    const i = (y * this.w + x) * 4;
    this.data[i] = (c >> 16) & 255;
    this.data[i + 1] = (c >> 8) & 255;
    this.data[i + 2] = c & 255;
    this.data[i + 3] = 255;
  }
  rect(x: number, y: number, w: number, h: number, id: string): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.px(i, j, id);
  }
}

export interface ProceduralKitSizes {
  tile: number;
  floorBlockTiles: number;
  northWallBlockTiles: number;
  wallCapPx: number;
  wallFacePx: number;
}

export class ProceduralKit {
  private readonly cache = new Map<string, { frame: KitFrame; pix: Pix }>();
  private readonly s: ProceduralKitSizes;

  constructor(sizes: ProceduralKitSizes) {
    this.s = sizes;
  }

  frame(name: string, hint?: { w: number; h: number; anchorX: number; anchorY: number }): KitFrame {
    const hit = this.cache.get(name);
    if (hit) return hit.frame;
    const { pix, ax, ay } = this.make(name, hint);
    const source = new BufferImageSource({ resource: pix.data, width: pix.w, height: pix.h, scaleMode: "nearest", label: `sustituto:${name}` });
    const texture = new Texture({ source, label: `sustituto:${name}` });
    const frame: KitFrame = { name, texture, anchorX: ax, anchorY: ay, w: pix.w, h: pix.h, substitute: true };
    this.cache.set(name, { frame, pix });
    return frame;
  }

  rgba(name: string): Uint8Array | null {
    return this.cache.get(name)?.pix.data ?? null;
  }

  textureBytes(): number {
    let n = 0;
    for (const { pix } of this.cache.values()) n += pix.w * pix.h * 4;
    return n;
  }

  private make(name: string, hint?: { w: number; h: number; anchorX: number; anchorY: number }): { pix: Pix; ax: number; ay: number } {
    const T = this.s.tile;
    if (name.startsWith("suelo_")) return { pix: this.floor(name, this.s.floorBlockTiles * T), ax: 0, ay: 0 };
    if (name === "muro_tapa") {
      const p = new Pix(T, T);
      p.rect(0, 0, T, T, "N5");
      p.rect(0, 0, T, 1, "N6");
      return { pix: p, ax: 0, ay: 0 };
    }
    if (name.startsWith("muro_n_")) return { pix: this.northWall(name), ax: 0, ay: 0 };
    if (name === "llave") {
      const p = new Pix(16, 16);
      const body: [number, number, number, number][] = [
        [2, 5, 5, 6],
        [7, 7, 7, 2],
        [11, 9, 1, 2],
        [13, 9, 1, 3],
      ];
      for (const [x, y, w, h] of body) p.rect(x - 1, y - 1, w + 2, h + 2, "N0");
      for (const [x, y, w, h] of body) p.rect(x, y, w, h, "W2");
      p.rect(4, 7, 1, 2, "N0");
      p.rect(3, 6, 1, 1, "N7");
      p.rect(8, 7, 4, 1, "N7");
      return { pix: p, ax: 8, ay: 12 };
    }
    // Prop sin celda: caja con contorno, del tamaño de la pista (o de un tile).
    const w = hint?.w ?? T / 2;
    const h = hint?.h ?? T / 2;
    const p = new Pix(w, h);
    p.rect(0, 0, w, h, "N0");
    p.rect(1, 1, w - 2, h - 2, "N4");
    p.rect(1, 1, w - 2, Math.max(1, Math.floor(h / 3)), "N5");
    return { pix: p, ax: hint?.anchorX ?? Math.floor(w / 2), ay: hint?.anchorY ?? h - 1 };
  }

  private floor(name: string, B: number): Pix {
    const p = new Pix(B, B);
    const half = this.s.tile / 2;
    if (name === "suelo_moqueta") {
      p.rect(0, 0, B, B, "N4");
      for (let y = 0; y < B; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < B; x += 4) p.px(x, y, "N3");
    } else if (name === "suelo_madera") {
      p.rect(0, 0, B, B, "M2");
      for (let y = 0; y < B; y += half / 2) p.rect(0, y, B, 1, "M1");
    } else {
      p.rect(0, 0, B, B, "N5");
      for (let i = 0; i < B; i++)
        for (let k = 0; k < B; k += half) {
          p.px(i, k, "N4");
          p.px(k, i, "N4");
        }
      if (name.endsWith("_felpudo")) p.rect(half / 2, half, B - half, B - 2 * half, "W1");
      if (name.endsWith("_grieta")) for (let i = 0; i < half; i++) p.px(half + i, half + (i >> 1), "N3");
      if (name.endsWith("_mancha")) p.rect(half + 2, half + 2, half - 4, half - 6, "N4");
      if (name.endsWith("_papeles")) p.rect(half + 3, half + 5, 6, 4, "N7");
    }
    return p;
  }

  private northWall(name: string): Pix {
    const W = this.s.northWallBlockTiles * this.s.tile;
    const cap = this.s.wallCapPx;
    const H = cap + this.s.wallFacePx;
    const p = new Pix(W, H);
    p.rect(0, 0, W, cap, "N6");
    p.rect(0, 0, W, 1, "N7");
    p.rect(0, cap - 1, W, 1, "N4");
    p.rect(0, cap, W, H - cap, "N3");
    for (let y = cap + 7; y < H - 4; y += 8) p.rect(0, y, W, 1, "N2");
    p.rect(0, H - 4, W, 3, "N2");
    const ow = W / 2;
    const ox = (W - ow) / 2;
    if (name.includes("escalera") || name.includes("puerta")) {
      p.rect(ox - 1, cap + 1, ow + 2, H - cap - 1, "N2");
      p.rect(ox, cap + 2, ow, H - cap - 2, name.includes("cerrada") ? "W1" : "N0");
    } else if (name.includes("ventana")) p.rect(ox, cap + 6, ow, ow / 2, "N1");
    else if (name.includes("emergencia")) p.rect(W / 2 - 3, cap + 3, 6, 3, "W2");
    p.rect(0, H - 1, W, 1, "N0");
    return p;
  }
}
