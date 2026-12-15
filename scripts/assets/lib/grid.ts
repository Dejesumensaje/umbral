import type { Img } from "./types.ts";

export interface GridEstimate {
  /** Tamaño de píxel de arte estimado (px de fuente por píxel de arte). */
  k: number;
  kx: number;
  ky: number;
  /** Fase (desplazamiento) del primer borde de celda, por eje. */
  phaseX: number;
  phaseY: number;
  /** Concentración de energía de bordes en la fase ganadora (0..1). */
  confianza: number;
}

function lumaOf(img: Img): Float64Array {
  const out = new Float64Array(img.w * img.h);
  for (let i = 0; i < out.length; i++) {
    const a = (img.data[i * 4 + 3] ?? 0) / 255;
    out[i] = (0.299 * (img.data[i * 4] ?? 0) + 0.587 * (img.data[i * 4 + 1] ?? 0) + 0.114 * (img.data[i * 4 + 2] ?? 0)) * a;
  }
  return out;
}

/** Energía de bordes por posición: e[i] = suma sobre el otro eje de |L[i] - L[i-1]|. */
export function edgeEnergy(img: Img, axis: "x" | "y"): Float64Array {
  const l = lumaOf(img);
  const n = axis === "x" ? img.w : img.h;
  const m = axis === "x" ? img.h : img.w;
  const e = new Float64Array(n);
  for (let i = 1; i < n; i++) {
    let s = 0;
    for (let j = 0; j < m; j++) {
      const a = axis === "x" ? l[j * img.w + i] : l[i * img.w + j];
      const b = axis === "x" ? l[j * img.w + i - 1] : l[(i - 1) * img.w + j];
      s += Math.abs((a ?? 0) - (b ?? 0));
    }
    e[i] = s;
  }
  return e;
}

/** Autocorrelación normalizada de la serie de energía para el retardo `lag`. */
export function autocorr(e: Float64Array, lag: number): number {
  let num = 0;
  let den = 0;
  for (let i = 0; i < e.length; i++) {
    den += (e[i] ?? 0) ** 2;
    if (i + lag < e.length) num += (e[i] ?? 0) * (e[i + lag] ?? 0);
  }
  return den === 0 ? 0 : num / den;
}

interface AxisFit {
  k: number;
  phase: number;
  conf: number;
}

/**
 * Para cada candidato k, concentración de la energía en una fase módulo k, normalizada
 * contra la dispersión uniforme. Se elige el mayor k que supera el umbral (los múltiplos
 * del tamaño real también concentran, pero los divisores superiores no).
 */
export function fitAxis(e: Float64Array, maxK: number, threshold: number): AxisFit {
  let total = 0;
  for (let i = 0; i < e.length; i++) total += e[i] ?? 0;
  if (total === 0) return { k: 1, phase: 0, conf: 0 };
  let best: AxisFit = { k: 1, phase: 0, conf: 1 };
  for (let k = 2; k <= maxK; k++) {
    const bins = new Float64Array(k);
    for (let i = 0; i < e.length; i++) bins[i % k] = (bins[i % k] ?? 0) + (e[i] ?? 0);
    let bi = 0;
    for (let p = 1; p < k; p++) if ((bins[p] ?? 0) > (bins[bi] ?? 0)) bi = p;
    const share = (bins[bi] ?? 0) / total;
    const conf = (share - 1 / k) / (1 - 1 / k);
    if (conf >= threshold) best = { k, phase: bi, conf };
  }
  return best;
}

export interface EstimateOpts {
  maxK?: number;
  threshold?: number;
  /** Anula la estimación. */
  override?: number;
}

export function estimatePixelSize(img: Img, opts: EstimateOpts = {}): GridEstimate {
  if (opts.override !== undefined) {
    return { k: opts.override, kx: opts.override, ky: opts.override, phaseX: 0, phaseY: 0, confianza: 1 };
  }
  const maxK = opts.maxK ?? 32;
  const th = opts.threshold ?? 0.85;
  const fx = fitAxis(edgeEnergy(img, "x"), maxK, th);
  const fy = fitAxis(edgeEnergy(img, "y"), maxK, th);
  const k = fx.k === fy.k ? fx.k : Math.min(fx.k, fy.k);
  return { k, kx: fx.k, ky: fy.k, phaseX: fx.phase, phaseY: fy.phase, confianza: Math.min(fx.conf, fy.conf) };
}
