import type { Palette } from "./color.ts";
import { type Img, newImg, setPx } from "./types.ts";

export interface ReduceOpts {
  /** Fracción central de cada celda que vota (por defecto 0,6). */
  centro?: number;
  /** Alfa mínimo para contar como opaco. */
  alfaMin?: number;
}

/**
 * Reduce `src` a `outW`×`outH` por cuantizar y votar: cada celda de origen se mide en su 60 %
 * central, cada píxel opaco se lleva al color de paleta más cercano y gana el color mayoritario.
 * Nunca se promedian colores. Empates: menor índice de paleta; la transparencia sólo gana si
 * tiene estrictamente más votos que cualquier color.
 */
export function reduceVote(src: Img, outW: number, outH: number, palette: Palette, opts: ReduceOpts = {}): Img {
  const centro = opts.centro ?? 0.6;
  const alfaMin = opts.alfaMin ?? 128;
  const out = newImg(outW, outH);
  const cw = src.w / outW;
  const ch = src.h / outH;
  const margin = (1 - centro) / 2;
  for (let oy = 0; oy < outH; oy++) {
    for (let ox = 0; ox < outW; ox++) {
      const x0 = Math.floor(ox * cw + margin * cw);
      const x1 = Math.max(x0 + 1, Math.ceil(ox * cw + (1 - margin) * cw));
      const y0 = Math.floor(oy * ch + margin * ch);
      const y1 = Math.max(y0 + 1, Math.ceil(oy * ch + (1 - margin) * ch));
      const votes = new Map<number, number>();
      let transp = 0;
      for (let y = y0; y < Math.min(y1, src.h); y++) {
        for (let x = x0; x < Math.min(x1, src.w); x++) {
          const i = (y * src.w + x) * 4;
          if ((src.data[i + 3] ?? 0) < alfaMin) {
            transp++;
            continue;
          }
          const idx = palette.nearestIndex(src.data[i] ?? 0, src.data[i + 1] ?? 0, src.data[i + 2] ?? 0);
          votes.set(idx, (votes.get(idx) ?? 0) + 1);
        }
      }
      let bestIdx = -1;
      let bestN = 0;
      for (const [idx, n] of [...votes.entries()].sort((a, b) => a[0] - b[0])) {
        if (n > bestN) {
          bestN = n;
          bestIdx = idx;
        }
      }
      if (bestIdx >= 0 && bestN >= transp) {
        const c = palette.colors[bestIdx];
        if (c) setPx(out, ox, oy, c[0], c[1], c[2], 255);
      }
    }
  }
  return out;
}

/** Lleva cada píxel opaco al color más cercano de la paleta (sin tramado ni difusión). */
export function quantizeToPalette(img: Img, palette: Palette, alfaMin = 128): Img {
  const out = newImg(img.w, img.h);
  for (let i = 0; i < img.w * img.h; i++) {
    if ((img.data[i * 4 + 3] ?? 0) < alfaMin) continue;
    const c = palette.nearest(img.data[i * 4] ?? 0, img.data[i * 4 + 1] ?? 0, img.data[i * 4 + 2] ?? 0);
    out.data[i * 4] = c[0];
    out.data[i * 4 + 1] = c[1];
    out.data[i * 4 + 2] = c[2];
    out.data[i * 4 + 3] = 255;
  }
  return out;
}
