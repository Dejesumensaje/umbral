// Texturas PROVISIONALES generadas en tiempo de ejecución: color plano de la paleta, sin
// luz pintada, con el mínimo detalle de píxel (juntas, tapa, línea de contacto).
// Se sustituye por AtlasTileSource cuando exista el kit de arte.
import { BufferImageSource, Texture } from "pixi.js";
import { hash32 } from "../../Game/Systems/rng.ts";
import { pal } from "../palette.ts";
import { OPEN_E, OPEN_N, OPEN_S, OPEN_W, type TileTextureSource } from "./TileTextureSource.ts";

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
  texture(label: string): Texture {
    const source = new BufferImageSource({ resource: this.data, width: this.w, height: this.h, scaleMode: "nearest", label });
    return new Texture({ source, label });
  }
}

interface Material {
  cap: string;
  capEdge: string;
  capLip: string;
  face: string;
  faceLine: string;
  faceDark: string;
}

const MATERIALS: Record<string, Material> = {
  muro: { cap: "N6", capEdge: "N7", capLip: "N4", face: "N3", faceLine: "N2", faceDark: "N2" },
  "puerta-salida": { cap: "N6", capEdge: "N7", capLip: "N4", face: "N3", faceLine: "N2", faceDark: "N2" },
  columna: { cap: "N6", capEdge: "N7", capLip: "N4", face: "N4", faceLine: "N3", faceDark: "N2" },
  mostrador: { cap: "M3", capEdge: "W2", capLip: "M1", face: "M2", faceLine: "M1", faceDark: "M1" },
};

function material(tileId: string): Material {
  return MATERIALS[tileId] ?? (MATERIALS["muro"] as Material);
}

export class ProceduralTileSource implements TileTextureSource {
  private readonly cache = new Map<string, Texture>();
  private readonly tile: number;
  private readonly sideCap: number;
  constructor(tile: number, sideCap: number) {
    this.tile = tile;
    this.sideCap = sideCap;
  }

  private memo(key: string, make: () => Texture): Texture {
    let t = this.cache.get(key);
    if (!t) {
      t = make();
      this.cache.set(key, t);
    }
    return t;
  }

  floor(tileId: string, cx: number, cy: number): Texture {
    const v = hash32(cx * 73856093, cy * 19349663) % 4;
    return this.memo(`floor:${tileId}:${v}`, () => {
      const T = this.tile;
      const p = new Pix(T, T);
      if (tileId === "suelo-moqueta") {
        p.rect(0, 0, T, T, "N4");
        for (let y = 0; y < T; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < T; x += 4) p.px(x, y, "N3");
        for (let k = 0; k < 3; k++) {
          const h = hash32(v * 31 + k, 977);
          p.px(h % T, (h >>> 8) % T, "M1");
        }
      } else {
        // Baldosa pequeña de 16 px con junta N4 y alguna mota N6.
        p.rect(0, 0, T, T, "N5");
        const half = T / 2;
        for (let i = 0; i < T; i++) {
          p.px(i, 0, "N4");
          p.px(0, i, "N4");
          p.px(i, half, "N4");
          p.px(half, i, "N4");
        }
        for (let k = 0; k < 4; k++) {
          const h = hash32(v * 131 + k, 4241);
          const x = 2 + (h % (T - 4));
          const y = 2 + ((h >>> 8) % (T - 4));
          if (x % half !== 0 && y % half !== 0) p.px(x, y, k % 2 ? "N6" : "N4");
        }
      }
      return p.texture(`proc:${tileId}:${v}`);
    });
  }

  wallTop(tileId: string, mask: number): Texture {
    return this.memo(`top:${tileId}:${mask}`, () => {
      const T = this.tile;
      const S = this.sideCap;
      const m = material(tileId);
      const p = new Pix(T, T);
      p.rect(0, 0, T, T, "N1");
      // Tapa de 16 px (grosor visual de muro lateral o sur) en cada lado que da al suelo.
      if (mask & OPEN_W) {
        p.rect(0, 0, S, T, m.cap);
        p.rect(0, 0, 1, T, m.capEdge);
        p.rect(S - 1, 0, 1, T, m.capLip);
      }
      if (mask & OPEN_E) {
        p.rect(T - S, 0, S, T, m.cap);
        p.rect(T - 1, 0, 1, T, m.capEdge);
        p.rect(T - S, 0, 1, T, m.capLip);
      }
      if (mask & OPEN_N) {
        p.rect(0, 0, T, S, m.cap);
        p.rect(0, 0, T, 1, m.capEdge);
        p.rect(0, S - 1, T, 1, m.capLip);
      }
      if (mask & OPEN_S) {
        p.rect(0, T - S, T, S, m.cap);
        p.rect(0, T - 1, T, 1, m.capEdge);
      }
      return p.texture(`proc:top:${tileId}:${mask}`);
    });
  }

  wallFace(tileId: string, faceH: number, capH: number): Texture {
    return this.memo(`face:${tileId}:${faceH}:${capH}`, () => {
      const T = this.tile;
      const H = faceH + capH;
      const m = material(tileId);
      const p = new Pix(T, H);
      // Tapa.
      p.rect(0, 0, T, capH, m.cap);
      p.rect(0, 0, T, 1, m.capEdge);
      p.rect(0, capH - 1, T, 1, m.capLip);
      // Cara.
      const f0 = capH;
      p.rect(0, f0, T, faceH, m.face);
      if (tileId === "columna") {
        p.rect(0, f0, 2, faceH, m.faceDark);
        p.rect(T - 2, f0, 2, faceH, m.faceDark);
        p.rect(T / 2 - 1, f0 + 2, 2, faceH - 6, m.faceLine);
      } else if (tileId === "mostrador") {
        p.rect(0, f0 + 2, T, 1, "W2");
        for (let x = 7; x < T; x += 8) p.rect(x, f0 + 4, 1, faceH - 6, m.faceLine);
      } else {
        // Paneles horizontales cada 8 px, juntas verticales alternas.
        for (let y = f0 + 7; y < f0 + faceH - 4; y += 8) p.rect(0, y, T, 1, m.faceLine);
        for (let y = f0, row = 0; y < f0 + faceH - 4; y += 8, row++) p.rect(row % 2 ? 8 : 24, y, 1, 7, m.faceLine);
        p.rect(0, f0, T, 1, m.faceDark);
        // Zócalo.
        p.rect(0, f0 + faceH - 4, T, 3, "N2");
      }
      if (tileId === "puerta-salida") {
        // Puerta de tile × faceH dentro de la cara: marco N2, hoja W1, tirador W2.
        const dw = T;
        const dh = Math.min(faceH, T + T / 2);
        const dy = f0 + faceH - dh;
        p.rect(0, dy, dw, dh, "N2");
        p.rect(2, dy + 2, dw - 4, dh - 2, "W1");
        p.rect(4, dy + 4, dw - 8, 1, "M1");
        p.rect(4, dy + 4, 1, dh - 6, "M1");
        p.rect(dw - 5, dy + 4, 1, dh - 6, "M1");
        p.rect(dw - 8, dy + Math.floor(dh / 2), 2, 3, "W2");
      }
      // Línea de contacto con el suelo.
      p.rect(0, H - 1, T, 1, "N0");
      return p.texture(`proc:face:${tileId}:${faceH}`);
    });
  }

  sprite(id: string): Texture {
    return this.memo(`sprite:${id}`, () => {
      if (id === "llave") {
        const p = new Pix(16, 16);
        // Llave de latón: anillo, caña, dientes; contorno N0.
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
        return p.texture("proc:llave");
      }
      const p = new Pix(8, 8);
      p.rect(0, 0, 8, 8, "N7");
      return p.texture(`proc:${id}`);
    });
  }
}
