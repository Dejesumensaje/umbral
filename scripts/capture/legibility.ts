import { relLuminance, contrastRatio } from "../assets/lib/color.ts";
import type { Img } from "../assets/lib/types.ts";

export type Rect = [number, number, number, number];

export function toRect(v: unknown): Rect | null {
  if (Array.isArray(v) && v.length >= 4 && v.slice(0, 4).every((n) => typeof n === "number")) return [v[0], v[1], v[2], v[3]] as Rect;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    const g = (a: string, b: string): unknown => o[a] ?? o[b];
    const x = g("x", "left");
    const y = g("y", "top");
    const w = g("w", "width");
    const h = g("h", "height");
    if ([x, y, w, h].every((n) => typeof n === "number")) return [x, y, w, h] as Rect;
  }
  return null;
}

function meanLum(img: Img, inside: (x: number, y: number) => boolean, box: Rect): { lum: number; n: number } {
  let s = 0;
  let n = 0;
  const x0 = Math.max(0, Math.floor(box[0]));
  const y0 = Math.max(0, Math.floor(box[1]));
  const x1 = Math.min(img.w, Math.ceil(box[0] + box[2]));
  const y1 = Math.min(img.h, Math.ceil(box[1] + box[3]));
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (!inside(x, y)) continue;
      const i = (y * img.w + x) * 4;
      s += relLuminance(img.data[i] ?? 0, img.data[i + 1] ?? 0, img.data[i + 2] ?? 0);
      n++;
    }
  }
  return { lum: n ? s / n : 0, n };
}

export interface ContrastResult {
  ratio: number;
  luminanciaObjeto: number;
  luminanciaFondo: number;
  pixelesObjeto: number;
  pixelesFondo: number;
}

/**
 * Contraste WCAG entre la luminancia media dentro de `rect` y la del anillo de `anillo` px
 * alrededor (sin el rectángulo). Aproximación: usa medias, no la silueta exacta.
 */
export function contrastOfRect(img: Img, rect: Rect, anillo: number): ContrastResult | null {
  const inRect = (x: number, y: number): boolean => x >= rect[0] && x < rect[0] + rect[2] && y >= rect[1] && y < rect[1] + rect[3];
  const obj = meanLum(img, inRect, rect);
  const outer: Rect = [rect[0] - anillo, rect[1] - anillo, rect[2] + 2 * anillo, rect[3] + 2 * anillo];
  const bg = meanLum(img, (x, y) => !inRect(x, y), outer);
  if (obj.n === 0 || bg.n === 0) return null;
  return { ratio: contrastRatio(obj.lum, bg.lum), luminanciaObjeto: obj.lum, luminanciaFondo: bg.lum, pixelesObjeto: obj.n, pixelesFondo: bg.n };
}

/**
 * Contraste WCAG entre una silueta (`inside`) y su fondo contiguo: los píxeles que no son
 * silueta y quedan a más de `hueco` y hasta `anillo` px de ella (DL-9: silueta frente a
 * anillo contiguo, no medias de rectángulo). `box` acota la búsqueda.
 */
export function contrastOfSilhouette(img: Img, inside: (x: number, y: number) => boolean, box: Rect, hueco = 1, anillo = 6): ContrastResult | null {
  const near = (x: number, y: number, k: number): boolean => {
    for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) if (inside(x + dx, y + dy)) return true;
    return false;
  };
  const obj = meanLum(img, inside, box);
  const outer: Rect = [box[0] - anillo, box[1] - anillo, box[2] + 2 * anillo, box[3] + 2 * anillo];
  const bg = meanLum(img, (x, y) => !inside(x, y) && !near(x, y, hueco) && near(x, y, anillo), outer);
  if (obj.n === 0 || bg.n === 0) return null;
  return { ratio: contrastRatio(obj.lum, bg.lum), luminanciaObjeto: obj.lum, luminanciaFondo: bg.lum, pixelesObjeto: obj.n, pixelesFondo: bg.n };
}
