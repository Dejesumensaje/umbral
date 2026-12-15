/** Imagen RGBA cruda de 8 bits por canal. */
export interface Img {
  w: number;
  h: number;
  data: Uint8Array | Uint8ClampedArray;
}

export type RGB = readonly [number, number, number];

export function newImg(w: number, h: number): Img {
  return { w, h, data: new Uint8Array(w * h * 4) };
}

export function cloneImg(img: Img): Img {
  return { w: img.w, h: img.h, data: new Uint8Array(img.data) };
}

export function getPx(img: Img, x: number, y: number): [number, number, number, number] {
  const i = (y * img.w + x) * 4;
  const d = img.data;
  return [d[i] ?? 0, d[i + 1] ?? 0, d[i + 2] ?? 0, d[i + 3] ?? 0];
}

export function setPx(img: Img, x: number, y: number, r: number, g: number, b: number, a: number): void {
  const i = (y * img.w + x) * 4;
  img.data[i] = r;
  img.data[i + 1] = g;
  img.data[i + 2] = b;
  img.data[i + 3] = a;
}

export function crop(img: Img, x: number, y: number, w: number, h: number): Img {
  const out = newImg(w, h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const sx = x + i;
      const sy = y + j;
      if (sx < 0 || sy < 0 || sx >= img.w || sy >= img.h) continue;
      const [r, g, b, a] = getPx(img, sx, sy);
      setPx(out, i, j, r, g, b, a);
    }
  }
  return out;
}
