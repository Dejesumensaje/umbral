import { type Palette, srgbToOklab } from "./color.ts";
import type { Img } from "./types.ts";

const LIN = new Float64Array(256);
for (let i = 0; i < 256; i++) {
  const v = i / 255;
  LIN[i] = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

export function lumAt(img: Img, i: number): number {
  return 0.2126 * (LIN[img.data[i * 4] ?? 0] ?? 0) + 0.7152 * (LIN[img.data[i * 4 + 1] ?? 0] ?? 0) + 0.0722 * (LIN[img.data[i * 4 + 2] ?? 0] ?? 0);
}

export function uniqueColors(img: Img, soloOpacos = true): number {
  const s = new Set<number>();
  for (let i = 0; i < img.w * img.h; i++) {
    if (soloOpacos && (img.data[i * 4 + 3] ?? 0) < 255) continue;
    s.add(((img.data[i * 4] ?? 0) << 16) | ((img.data[i * 4 + 1] ?? 0) << 8) | (img.data[i * 4 + 2] ?? 0));
  }
  return s.size;
}

/** % de píxeles opacos cuyo color exacto está en la paleta (100 si no hay opacos). */
export function paletteConformity(img: Img, palette: Palette): number {
  let op = 0;
  let ok = 0;
  for (let i = 0; i < img.w * img.h; i++) {
    if ((img.data[i * 4 + 3] ?? 0) < 255) continue;
    op++;
    if (palette.has(img.data[i * 4] ?? 0, img.data[i * 4 + 1] ?? 0, img.data[i * 4 + 2] ?? 0)) ok++;
  }
  return op === 0 ? 100 : (100 * ok) / op;
}

/** Cuota (0..100) de píxeles con luminancia relativa < umbral. */
export function darknessShare(img: Img, umbral = 0.05): number {
  const n = img.w * img.h;
  let c = 0;
  for (let i = 0; i < n; i++) if (lumAt(img, i) < umbral) c++;
  return n === 0 ? 0 : (100 * c) / n;
}

export function meanLuminance(img: Img): number {
  const n = img.w * img.h;
  let s = 0;
  for (let i = 0; i < n; i++) s += lumAt(img, i);
  return n === 0 ? 0 : s / n;
}

/** Histograma de luminancia relativa en `bins` cubos, normalizado a fracción (suma 1). */
export function lumaHistogram(img: Img, bins = 16): number[] {
  const h = new Array<number>(bins).fill(0);
  const n = img.w * img.h;
  for (let i = 0; i < n; i++) {
    const b = Math.min(bins - 1, Math.floor(lumAt(img, i) * bins));
    h[b] = (h[b] ?? 0) + 1;
  }
  return h.map((v) => (n === 0 ? 0 : v / n));
}

/** Histograma de color en OKLab cuantizado: 8 cubos de L × 8 de a × 8 de b, normalizado. */
export function oklabHistogram(img: Img): Float64Array {
  const B = 8;
  const h = new Float64Array(B * B * B);
  const n = img.w * img.h;
  const cache = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    const key = ((img.data[i * 4] ?? 0) << 16) | ((img.data[i * 4 + 1] ?? 0) << 8) | (img.data[i * 4 + 2] ?? 0);
    let idx = cache.get(key);
    if (idx === undefined) {
      const [L, a, b] = srgbToOklab(img.data[i * 4] ?? 0, img.data[i * 4 + 1] ?? 0, img.data[i * 4 + 2] ?? 0);
      const q = (v: number, lo: number, hi: number): number => Math.min(B - 1, Math.max(0, Math.floor(((v - lo) / (hi - lo)) * B)));
      idx = (q(L, 0, 1) * B + q(a, -0.4, 0.4)) * B + q(b, -0.4, 0.4);
      cache.set(key, idx);
    }
    h[idx] = (h[idx] ?? 0) + 1;
  }
  if (n > 0) for (let i = 0; i < h.length; i++) h[i] = (h[i] ?? 0) / n;
  return h;
}

/** Chi-cuadrado simétrico entre dos histogramas normalizados: 0,5·Σ (p−q)²/(p+q). Rango 0..1. */
export function chiSquare(p: ArrayLike<number>, q: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i] ?? 0;
    const b = q[i] ?? 0;
    if (a + b > 0) s += ((a - b) ** 2) / (a + b);
  }
  return 0.5 * s;
}

export function histogramDistance(img: Img, ref: Img): number {
  return chiSquare(oklabHistogram(img), oklabHistogram(ref));
}

/** % de bloques k×k (que caben enteros) cuyos píxeles RGBA son todos idénticos. */
export function gridIntegrity(img: Img, k: number): { porcentaje: number; bloques: number; uniformes: number } {
  if (k < 1 || !Number.isInteger(k)) throw new Error("k debe ser un entero ≥ 1");
  const bw = Math.floor(img.w / k);
  const bh = Math.floor(img.h / k);
  let uni = 0;
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      const i0 = ((by * k) * img.w + bx * k) * 4;
      let ok = true;
      for (let y = 0; y < k && ok; y++) {
        for (let x = 0; x < k; x++) {
          const i = ((by * k + y) * img.w + bx * k + x) * 4;
          if (img.data[i] !== img.data[i0] || img.data[i + 1] !== img.data[i0 + 1] || img.data[i + 2] !== img.data[i0 + 2] || img.data[i + 3] !== img.data[i0 + 3]) {
            ok = false;
            break;
          }
        }
      }
      if (ok) uni++;
    }
  }
  const total = bw * bh;
  return { porcentaje: total ? (100 * uni) / total : 100, bloques: total, uniformes: uni };
}

export interface MetricsReport {
  tamano: [number, number];
  paleta?: { conformidad: number };
  coloresUnicos: number;
  oscuridad: number;
  luminanciaMedia: number;
  histogramaLuminancia: number[];
  distanciaHistograma?: number;
  rejilla?: { k: number; porcentaje: number; bloques: number; uniformes: number };
}

export function computeMetrics(img: Img, o: { palette?: Palette; ref?: Img; k?: number } = {}): MetricsReport {
  const r: MetricsReport = {
    tamano: [img.w, img.h],
    coloresUnicos: uniqueColors(img),
    oscuridad: darknessShare(img),
    luminanciaMedia: meanLuminance(img),
    histogramaLuminancia: lumaHistogram(img, 16),
  };
  if (o.palette) r.paleta = { conformidad: paletteConformity(img, o.palette) };
  if (o.ref) r.distanciaHistograma = histogramDistance(img, o.ref);
  if (o.k) r.rejilla = { k: o.k, ...gridIntegrity(img, o.k) };
  return r;
}
