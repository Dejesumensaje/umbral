// Envolvente de parpadeo: función pura de (tiempo, semilla, parámetros, reduceFlicker).
// Render sólo lee la intensidad. Límites (spec R-03 AC-03/AC-04, GDD §4.4):
//   - episodios ≤ maxEpisodeS (≤ 2 s); fuera de un episodio la intensidad es la base;
//   - como mucho un destello por ranura de `slotS` ≥ 1/maxFlashesPerS → ≤ 3 destellos/s;
//   - con reduceFlicker no hay escalones: una caída en coseno lenta cuya pendiente
//     nunca supera flashDelta / abruptS.
import { hashUnit } from "./rng.ts";

export interface FlickerParams {
  /** Cada ciclo puede contener como mucho un episodio. */
  cycleS: number;
  episodeChance: number;
  episodeMinS: number;
  episodeMaxS: number;
  /** Tope duro del episodio (GDD: 1–2 s). */
  maxEpisodeS: number;
  maxFlashesPerS: number;
  /** Duración de cada ranura de destello; debe ser ≥ 1 / maxFlashesPerS. */
  slotS: number;
  /** Fracción oscura de cada ranura, [mín, máx]. */
  offFraction: [number, number];
  baseIntensity: number;
  lowIntensity: number;
  /** Margen sin episodio al principio y al final de cada ciclo. */
  marginS: number;
  reduced: {
    /** Profundidad de la caída suave (fracción de la base). */
    depth: number;
    /** Duración de la caída suave, centrada en el episodio. */
    durationS: number;
  };
  limits: {
    /** Cambio de intensidad que cuenta como transición (WCAG: 10 %). */
    flashDelta: number;
    /** Un cambio de flashDelta en menos de abruptS es brusco. */
    abruptS: number;
  };
}

export interface Episode {
  start: number;
  end: number;
}

const SALT_HAS = 0;
const SALT_DUR = 1;
const SALT_START = 2;
const SALT_SLOT = 16;

/** Episodio del ciclo `c`, o null si ese ciclo no tiene. */
export function episodeInCycle(c: number, seed: number, p: FlickerParams): Episode | null {
  if (hashUnit(seed, c * 64 + SALT_HAS) >= p.episodeChance) return null;
  const room = p.cycleS - 2 * p.marginS;
  const maxD = Math.min(p.episodeMaxS, p.maxEpisodeS, room);
  const minD = Math.min(p.episodeMinS, maxD);
  const d = minD + (maxD - minD) * hashUnit(seed, c * 64 + SALT_DUR);
  const start = c * p.cycleS + p.marginS + (room - d) * hashUnit(seed, c * 64 + SALT_START);
  return { start, end: start + d };
}

/** Episodios que se solapan con [t0, t1). */
export function flickerEpisodes(seed: number, p: FlickerParams, t0: number, t1: number): Episode[] {
  const out: Episode[] = [];
  for (let c = Math.floor(t0 / p.cycleS); c * p.cycleS < t1; c++) {
    const e = episodeInCycle(c, seed, p);
    if (e && e.end > t0 && e.start < t1) out.push(e);
  }
  return out;
}

/** Intervalo de la caída suave (modo reducido) asociada a un episodio, recortado al ciclo. */
export function reducedWindow(e: Episode, c: number, p: FlickerParams): Episode {
  const mid = (e.start + e.end) / 2;
  const half = Math.min(p.reduced.durationS / 2, (p.cycleS - 2 * p.marginS) / 2);
  const lo = c * p.cycleS + p.marginS;
  const hi = (c + 1) * p.cycleS - p.marginS;
  const start = Math.max(lo, Math.min(mid - half, hi - 2 * half));
  return { start, end: start + 2 * half };
}

/** Intensidad de una luz con parpadeo en el instante t (segundos de simulación). */
export function flickerIntensity(t: number, seed: number, p: FlickerParams, reduceFlicker: boolean): number {
  const c = Math.floor(t / p.cycleS);
  const e = episodeInCycle(c, seed, p);
  if (!e) return p.baseIntensity;
  if (reduceFlicker) {
    const w = reducedWindow(e, c, p);
    if (t < w.start || t >= w.end) return p.baseIntensity;
    const u = (t - w.start) / (w.end - w.start);
    return p.baseIntensity * (1 - (p.reduced.depth * (1 - Math.cos(2 * Math.PI * u))) / 2);
  }
  if (t < e.start || t >= e.end) return p.baseIntensity;
  const slot = Math.max(p.slotS, 1 / p.maxFlashesPerS);
  const local = t - e.start;
  const k = Math.floor(local / slot);
  const nSlots = Math.max(1, Math.floor((e.end - e.start) / slot));
  if (k >= nSlots) return p.baseIntensity;
  const [fMin, fMax] = p.offFraction;
  const off = (fMin + (fMax - fMin) * hashUnit(seed, c * 64 + SALT_SLOT + k)) * slot;
  return local - k * slot < off ? p.lowIntensity : p.baseIntensity;
}

/**
 * Cuenta transiciones bruscas en una serie muestreada: cambios ≥ flashDelta que ocurren
 * en menos de abruptS. Devuelve los instantes (s) de cada una. Lo usan los tests y la
 * evidencia de parpadeo.
 */
export function abruptTransitions(samples: readonly number[], dt: number, limits: FlickerParams["limits"]): number[] {
  const out: number[] = [];
  const w = Math.max(1, Math.round(limits.abruptS / dt));
  let lastAt = -Infinity;
  for (let i = w; i < samples.length; i++) {
    const a = samples[i - w] ?? 0;
    const b = samples[i] ?? 0;
    if (Math.abs(b - a) >= limits.flashDelta && i - lastAt > w) {
      out.push(i * dt);
      lastAt = i;
    }
  }
  return out;
}
