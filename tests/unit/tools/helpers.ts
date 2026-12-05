import { newImg, setPx, type Img } from "../../../scripts/assets/lib/types.ts";

export function solid(w: number, h: number, c: [number, number, number], a = 255): Img {
  const img = newImg(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) setPx(img, x, y, c[0], c[1], c[2], a);
  return img;
}

/** PRNG determinista (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function upscale(img: Img, k: number): Img {
  const out = newImg(img.w * k, img.h * k);
  for (let y = 0; y < out.h; y++) {
    for (let x = 0; x < out.w; x++) {
      const i = ((Math.floor(y / k)) * img.w + Math.floor(x / k)) * 4;
      setPx(out, x, y, img.data[i] ?? 0, img.data[i + 1] ?? 0, img.data[i + 2] ?? 0, img.data[i + 3] ?? 0);
    }
  }
  return out;
}
