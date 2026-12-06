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
    /**
     * Pendiente (intensidad/s) con la que la luz vuelve a su base cuando se pide el veto en
     * mitad de una caída suave (MV-106): sin escalón y en ≤ depth / vetoRampPerS segundos.
     */
    vetoRampPerS: number;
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
  // Tope duro también en reducido: una caída nunca dura más que maxEpisodeS (GDD: ≤ 2 s).
  const half = Math.min(p.reduced.durationS, p.maxEpisodeS, p.cycleS - 2 * p.marginS) / 2;
  const lo = c * p.cycleS + p.marginS;
  const hi = (c + 1) * p.cycleS - p.marginS;
  const start = Math.max(lo, Math.min(mid - half, hi - 2 * half));
  return { start, end: start + 2 * half };
}

/**
 * Intensidad de una luz con parpadeo en el instante t (segundos de simulación).
 * `suppress` es el veto del GDD §4.4 («nunca coincide con un input crítico o una
 * transición»): mientras sea true la luz queda en su intensidad base, en modo normal y en
 * reducido. Quien llama decide cuándo vetar (transición de sala, input crítico); el veto
 * debe cubrir todo el episodio en curso para no cortar un destello a medias (ver
 * `flickerVetoUntil`).
 */
export function flickerIntensity(t: number, seed: number, p: FlickerParams, reduceFlicker: boolean, suppress = false): number {
  if (suppress) return p.baseIntensity;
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
 * Instante hasta el que debe mantenerse un veto que termina en `t` para no soltar la luz
 * en mitad de un episodio (lo que produciría un escalón): el final de la variación en
 * curso, o `t` si la luz ya está en su base. Así, al levantar el veto no hay cambio.
 */
export function flickerVetoUntil(t: number, seed: number, p: FlickerParams, reduceFlicker: boolean): number {
  const c = Math.floor(t / p.cycleS);
  const e = episodeInCycle(c, seed, p);
  if (!e) return t;
  const w = reduceFlicker ? reducedWindow(e, c, p) : e;
  return t >= w.start && t < w.end ? w.end : t;
}

export interface FlickerVeto {
  /** true mientras las luces deben quedar en su base (o volviendo a ella, en modo reducido). */
  active: boolean;
  /** Instante en que acaba la última variación en curso vista (informativo). */
  holdUntil: number;
  /** Instante en que se activó el veto (inicio de la rampa en modo reducido). */
  since: number;
}

export const NO_FLICKER_VETO: Readonly<FlickerVeto> = { active: false, holdUntil: -Infinity, since: -Infinity };

/**
 * Avanza el veto un paso. `requested` = hay transición de sala o input crítico en `t`.
 * Mientras se pide, el veto está activo; al dejar de pedirse sigue activo mientras alguna
 * de las luces (`seeds`) esté en mitad de un episodio: sólo se suelta en un instante en el
 * que todas están en su base, así que soltarlo nunca produce un cambio.
 *
 * Entrada del veto: inmediata en los dos modos. En modo normal la luz vuelve a su base de
 * golpe (una transición, y el destello se acaba). En modo reducido no se corta la caída
 * suave —sería justo el cambio brusco que ese modo prohíbe—: la luz sube a su base por una
 * rampa (`vetoedFlickerIntensity`, MV-106 / AC-106) en vez de esperar a que la caída acabe.
 */
export function stepFlickerVeto(prev: FlickerVeto, requested: boolean, t: number, seeds: readonly number[], p: FlickerParams, reduceFlicker: boolean): FlickerVeto {
  let hold = t;
  for (const s of seeds) hold = Math.max(hold, flickerVetoUntil(t, s, p, reduceFlicker));
  const midEpisode = hold > t;
  const active = requested || (prev.active && midEpisode);
  return { active, holdUntil: hold, since: active ? (prev.active ? prev.since : t) : -Infinity };
}

/**
 * Intensidad de una luz con parpadeo bajo el veto (`veto` de `stepFlickerVeto`). Sin veto,
 * `flickerIntensity`. Con veto en modo normal, la base. Con veto en modo reducido, la caída
 * suave queda acotada por debajo por una rampa que parte de la intensidad que tenía la luz
 * al activarse el veto y sube a `reduced.vetoRampPerS`: la luz llega a su base en
 * ≤ depth / vetoRampPerS s y su pendiente nunca pasa de la mayor de las dos.
 */
export function vetoedFlickerIntensity(t: number, seed: number, p: FlickerParams, reduceFlicker: boolean, veto: Readonly<FlickerVeto>): number {
  if (!veto.active) return flickerIntensity(t, seed, p, reduceFlicker);
  if (!reduceFlicker) return p.baseIntensity;
  const since = Math.min(veto.since, t);
  const ramp = flickerIntensity(since, seed, p, true) + p.reduced.vetoRampPerS * (t - since);
  return Math.min(p.baseIntensity, Math.max(flickerIntensity(t, seed, p, true), ramp));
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
