import { type Img, cloneImg } from "./types.ts";

export interface BgOpts {
  /** Tolerancia euclídea RGB respecto al color de fondo semilla. */
  tolerancia?: number;
  /** Color de fondo fijo; si falta, se toma de cada esquina. */
  fondo?: readonly [number, number, number];
}

/** Elimina el fondo por relleno (4-conexo) desde las cuatro esquinas. Devuelve una copia. */
export function removeBackground(img: Img, opts: BgOpts = {}): Img {
  const tol = opts.tolerancia ?? 24;
  const out = cloneImg(img);
  const { w, h } = out;
  const seen = new Uint8Array(w * h);
  const corners: [number, number][] = [
    [0, 0],
    [w - 1, 0],
    [0, h - 1],
    [w - 1, h - 1],
  ];
  for (const [cx, cy] of corners) {
    const si = (cy * w + cx) * 4;
    const seed = opts.fondo ?? [out.data[si] ?? 0, out.data[si + 1] ?? 0, out.data[si + 2] ?? 0];
    const stack: number[] = [cy * w + cx];
    while (stack.length) {
      const p = stack.pop() as number;
      if (seen[p]) continue;
      const x = p % w;
      const y = (p - x) / w;
      const i = p * 4;
      const a = out.data[i + 3] ?? 0;
      const dr = (out.data[i] ?? 0) - seed[0];
      const dg = (out.data[i + 1] ?? 0) - seed[1];
      const db = (out.data[i + 2] ?? 0) - seed[2];
      if (a !== 0 && Math.sqrt(dr * dr + dg * dg + db * db) > tol) continue;
      seen[p] = 1;
      out.data[i + 3] = 0;
      if (x > 0) stack.push(p - 1);
      if (x < w - 1) stack.push(p + 1);
      if (y > 0) stack.push(p - w);
      if (y < h - 1) stack.push(p + w);
    }
  }
  return finalizeAlpha(out);
}

/** Alfa a {0,255} por umbral y RGB a cero en transparentes. Devuelve una copia. */
export function finalizeAlpha(img: Img, umbral = 128): Img {
  const out = cloneImg(img);
  for (let i = 0; i < out.w * out.h; i++) {
    if ((out.data[i * 4 + 3] ?? 0) >= umbral) {
      out.data[i * 4 + 3] = 255;
    } else {
      out.data[i * 4] = 0;
      out.data[i * 4 + 1] = 0;
      out.data[i * 4 + 2] = 0;
      out.data[i * 4 + 3] = 0;
    }
  }
  return out;
}

/**
 * Clave de croma magenta: vuelve transparente todo píxel de la familia del magenta (también el
 * magenta oscurecido de una sombra), esté o no conectado al borde. Para hojas generadas sobre #FF00FF,
 * donde el relleno desde las esquinas deja huecos cerrados (entre patas, barrotes, asas).
 */
export function removeMagenta(img: Img, minDominio = 1.5): Img {
  const out = cloneImg(img);
  for (let i = 0; i < out.w * out.h; i++) {
    const r = out.data[i * 4] ?? 0;
    const g = out.data[i * 4 + 1] ?? 0;
    const b = out.data[i * 4 + 2] ?? 0;
    const esMagenta = r > 80 && b > 80 && r > g * minDominio && b > g * minDominio && Math.abs(r - b) < 70;
    if (esMagenta) out.data[i * 4 + 3] = 0;
  }
  return finalizeAlpha(out);
}
