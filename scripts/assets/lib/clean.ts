import { type Img, cloneImg, getPx, setPx } from "./types.ts";

/** Elimina islas opacas (8-conexas) de tamaño ≤ `maxIsla` (1 = píxeles huérfanos). Copia. */
export function removeIslands(img: Img, maxIsla = 1): Img {
  const out = cloneImg(img);
  const { w, h } = out;
  const seen = new Uint8Array(w * h);
  const opaque = (p: number): boolean => (out.data[p * 4 + 3] ?? 0) !== 0;
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || !opaque(s)) continue;
    const comp: number[] = [];
    const stack = [s];
    seen[s] = 1;
    while (stack.length) {
      const p = stack.pop() as number;
      comp.push(p);
      const x = p % w;
      const y = (p - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx;
          if (!seen[q] && opaque(q)) {
            seen[q] = 1;
            stack.push(q);
          }
        }
      }
    }
    if (comp.length <= maxIsla) {
      for (const p of comp) out.data.fill(0, p * 4, p * 4 + 4);
    }
  }
  return out;
}

/** Contorno exterior de 1 px (4-vecinos) sobre los píxeles transparentes. Copia. */
export function addOutline(img: Img, color: readonly [number, number, number]): Img {
  const out = cloneImg(img);
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      if (getPx(img, x, y)[3] !== 0) continue;
      const n =
        (y > 0 && getPx(img, x, y - 1)[3] !== 0) ||
        (y < img.h - 1 && getPx(img, x, y + 1)[3] !== 0) ||
        (x > 0 && getPx(img, x - 1, y)[3] !== 0) ||
        (x < img.w - 1 && getPx(img, x + 1, y)[3] !== 0);
      if (n) setPx(out, x, y, color[0], color[1], color[2], 255);
    }
  }
  return out;
}
