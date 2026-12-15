import { describe, expect, it } from "vitest";
import light from "../../../content/balance/light.json";
import { abruptTransitions, flickerEpisodes, flickerIntensity, flickerVetoUntil, NO_FLICKER_VETO, reducedWindow, stepFlickerVeto, vetoedFlickerIntensity, episodeInCycle, type FlickerParams, type FlickerVeto } from "../../../src/Game/Systems/flicker.ts";

const p = light.flicker as unknown as FlickerParams; // el JSON tipa offFraction como number[], no como tupla
const DT = 1 / 240;
const SECONDS = 60;
const SEEDS = [1, 7331, 42, 99991, 123456];

function sample(seed: number, reduce: boolean): number[] {
  const out: number[] = [];
  for (let i = 0; i < SECONDS / DT; i++) out.push(flickerIntensity(i * DT, seed, p, reduce));
  return out;
}

/**
 * Los barridos de cientos de semillas tardan 1–3 s en un portátil y hasta 9 s en el runner de CI,
 * por encima de los 5 s por defecto de Vitest. Se les da margen sin recortar casos.
 */
const BARRIDO_TIMEOUT_MS = 30_000;

describe("parpadeo (AC-03, AC-04)", () => {
  it("los parámetros de light.json respetan los topes", () => {
    expect(p.maxEpisodeS).toBeLessThanOrEqual(2);
    expect(p.episodeMaxS).toBeLessThanOrEqual(p.maxEpisodeS);
    expect(p.maxFlashesPerS).toBeLessThanOrEqual(3);
    expect(p.slotS).toBeGreaterThanOrEqual(1 / p.maxFlashesPerS);
  });

  for (const seed of SEEDS) {
    it(`semilla ${seed}: episodios ≤ 2 s y base fuera de ellos`, () => {
      const eps = flickerEpisodes(seed, p, 0, SECONDS);
      expect(eps.length).toBeGreaterThan(0);
      for (const e of eps) expect(e.end - e.start).toBeLessThanOrEqual(p.maxEpisodeS + 1e-9);
      const s = sample(seed, false);
      s.forEach((v, i) => {
        const t = i * DT;
        if (!eps.some((e) => t >= e.start && t < e.end)) expect(v).toBe(p.baseIntensity);
      });
    });

    it(`semilla ${seed}: ≤ 3 destellos en cualquier ventana de 1 s`, () => {
      const s = sample(seed, false);
      const changes: number[] = [];
      for (let i = 1; i < s.length; i++) if (Math.abs((s[i] as number) - (s[i - 1] as number)) >= p.limits.flashDelta) changes.push(i * DT);
      expect(changes.length).toBeGreaterThan(0);
      // Un destello = par de cambios opuestos: ≤ 3 destellos/s ⇔ ≤ 6 cambios por ventana de 1 s.
      for (let a = 0; a < changes.length; a++) {
        let n = 0;
        for (let b = a; b < changes.length && (changes[b] as number) - (changes[a] as number) < 1; b++) n++;
        expect(n).toBeLessThanOrEqual(2 * p.maxFlashesPerS);
      }
    });

    it(`semilla ${seed}: con reduceFlicker no hay cambios bruscos y la luz sí varía`, () => {
      const s = sample(seed, true);
      expect(abruptTransitions(s, DT, p.limits)).toEqual([]);
      expect(Math.min(...s)).toBeLessThan(p.baseIntensity - 0.1);
      for (let i = 1; i < s.length; i++) expect(Math.abs((s[i] as number) - (s[i - 1] as number))).toBeLessThan(0.01);
    });
  }

  it("es determinista", () => {
    expect(sample(5, false)).toEqual(sample(5, false));
  });
});

/** Instantes de cambio ≥ flashDelta entre muestras consecutivas. */
function changes(s: readonly number[], dt: number, q: FlickerParams): number[] {
  const out: number[] = [];
  for (let i = 1; i < s.length; i++) if (Math.abs((s[i] as number) - (s[i - 1] as number)) >= q.limits.flashDelta) out.push(i * dt);
  return out;
}

/** Máximo de destellos (pares de cambios opuestos, WCAG 2.3.1) en cualquier ventana de 1 s. */
function maxFlashesIn1s(ch: readonly number[]): number {
  let worst = 0;
  for (let a = 0; a < ch.length; a++) {
    let n = 0;
    for (let b = a; b < ch.length && (ch[b] as number) - (ch[a] as number) < 1; b++) n++;
    worst = Math.max(worst, Math.floor(n / 2));
  }
  return worst;
}

/** Racha más larga (s) con la luz fuera de su base. */
function longestOffBase(s: readonly number[], dt: number, base: number): number {
  let run = 0;
  let worst = 0;
  for (const v of s) {
    run = v !== base ? run + 1 : 0;
    worst = Math.max(worst, run);
  }
  return worst * dt;
}

describe("parpadeo: barrido de semillas (MV-11)", () => {
  const dt = 1 / 120;
  const secs = 36; // 6 ciclos
  const N = 240;
  const series = (seed: number, q: FlickerParams, reduce: boolean): number[] => {
    const out: number[] = [];
    for (let i = 0; i < secs / dt; i++) out.push(flickerIntensity(i * dt, seed, q, reduce));
    return out;
  };

  it(`${N} semillas, modo normal: episodios ≤ 2 s y ≤ 3 destellos en cualquier ventana de 1 s`, { timeout: BARRIDO_TIMEOUT_MS }, () => {
    let conEpisodio = 0;
    for (let k = 0; k < N; k++) {
      const seed = 1000 + k * 7919;
      for (const e of flickerEpisodes(seed, p, 0, secs)) expect(e.end - e.start).toBeLessThanOrEqual(p.maxEpisodeS + 1e-9);
      const s = series(seed, p, false);
      const ch = changes(s, dt, p);
      if (ch.length) conEpisodio++;
      expect(maxFlashesIn1s(ch), `semilla ${seed}`).toBeLessThanOrEqual(p.maxFlashesPerS);
      expect(longestOffBase(s, dt, p.baseIntensity), `semilla ${seed}`).toBeLessThanOrEqual(p.maxEpisodeS + dt);
    }
    expect(conEpisodio).toBeGreaterThan(N * 0.9);
  });

  it(`${N} semillas, Reducir parpadeo: ninguna transición brusca, variación ≤ 2 s y visible`, { timeout: BARRIDO_TIMEOUT_MS }, () => {
    const pendienteMax = (Math.PI * p.reduced.depth * p.baseIntensity) / p.reduced.durationS;
    expect(pendienteMax).toBeLessThan(p.limits.flashDelta / p.limits.abruptS);
    for (let k = 0; k < N; k++) {
      const seed = 1000 + k * 7919;
      const s = series(seed, p, true);
      expect(abruptTransitions(s, dt, p.limits), `semilla ${seed}`).toEqual([]);
      expect(longestOffBase(s, dt, p.baseIntensity), `semilla ${seed}`).toBeLessThanOrEqual(p.maxEpisodeS + dt);
      for (let i = 1; i < s.length; i++) expect(Math.abs((s[i] as number) - (s[i - 1] as number))).toBeLessThanOrEqual(pendienteMax * dt + 1e-9);
      expect(Math.min(...s)).toBeGreaterThanOrEqual(p.baseIntensity * (1 - p.reduced.depth) - 1e-9);
    }
  });

  it("MV-9: la variación reducida dura 2,0 s con profundidad 0,2", () => {
    expect(p.reduced.durationS).toBe(2);
    expect(p.reduced.depth).toBe(0.2);
    const e = episodeInCycle(0, 1, p) ?? episodeInCycle(1, 1, p);
    if (!e) throw new Error("sin episodio");
    const c = Math.floor(e.start / p.cycleS);
    const w = reducedWindow(e, c, p);
    expect(w.end - w.start).toBeCloseTo(2, 9);
  });
});

describe("parpadeo: parámetros del JSON estropeados (el código recorta, no confía)", () => {
  const dt = 1 / 240;
  const secs = 36;
  const roto: FlickerParams = { ...p, episodeMinS: 4, episodeMaxS: 5, slotS: 0.1, reduced: { ...p.reduced, durationS: 5 } };
  const series = (seed: number, reduce: boolean): number[] => {
    const out: number[] = [];
    for (let i = 0; i < secs / dt; i++) out.push(flickerIntensity(i * dt, seed, roto, reduce));
    return out;
  };

  it("episodeMaxS 5 → ningún episodio pasa de maxEpisodeS (2 s)", () => {
    for (let k = 0; k < 200; k++) {
      const eps = flickerEpisodes(k * 31 + 5, roto, 0, secs);
      for (const e of eps) expect(e.end - e.start).toBeLessThanOrEqual(roto.maxEpisodeS + 1e-9);
    }
    for (const seed of SEEDS) expect(longestOffBase(series(seed, false), dt, roto.baseIntensity)).toBeLessThanOrEqual(roto.maxEpisodeS + dt);
  });

  it("slotS 0,1 → la ranura se recorta a 1/maxFlashesPerS: ≤ 3 destellos por segundo", () => {
    for (const seed of [...SEEDS, 2, 3, 4, 5, 6, 8, 9, 10]) {
      const ch = changes(series(seed, false), dt, roto);
      expect(ch.length).toBeGreaterThan(0);
      expect(maxFlashesIn1s(ch), `semilla ${seed}`).toBeLessThanOrEqual(roto.maxFlashesPerS);
      // Dos apagados consecutivos nunca distan menos de una ranura recortada.
      const s = series(seed, false);
      const offs: number[] = [];
      for (let i = 1; i < s.length; i++) if ((s[i] as number) < (s[i - 1] as number)) offs.push(i * dt);
      for (let i = 1; i < offs.length; i++) expect((offs[i] as number) - (offs[i - 1] as number)).toBeGreaterThanOrEqual(1 / roto.maxFlashesPerS - 2 * dt);
    }
  });

  it("reduced.durationS 5 → la caída suave tampoco pasa de 2 s", () => {
    for (const seed of SEEDS) expect(longestOffBase(series(seed, true), dt, roto.baseIntensity)).toBeLessThanOrEqual(roto.maxEpisodeS + dt);
  });
});

describe("veto de parpadeo (GDD §4.4: nunca coincide con una transición ni con un input crítico)", () => {
  const dt = 1 / 120;
  const secs = 36;
  const seedsDe = (k: number): number[] => [77 + k * 13, 9001 + k * 101];

  /** Simula como app.ts: avanza el veto y emite la intensidad de cada luz. */
  function run(seeds: readonly number[], reduce: boolean, pedir: (t: number) => boolean): { veto: boolean[]; luz: number[][] } {
    let v: FlickerVeto = NO_FLICKER_VETO;
    const veto: boolean[] = [];
    const luz: number[][] = seeds.map(() => []);
    for (let i = 0; i < secs / dt; i++) {
      const t = i * dt;
      v = stepFlickerVeto(v, pedir(t), t, seeds, p, reduce);
      veto.push(v.active);
      seeds.forEach((s, j) => (luz[j] as number[]).push(vetoedFlickerIntensity(t, s, p, reduce, v)));
    }
    return { veto, luz };
  }

  it("suppress deja la luz en su base, en modo normal y en reducido", () => {
    for (const seed of SEEDS) {
      for (const reduce of [false, true]) {
        for (let i = 0; i < 60 / DT; i += 7) expect(flickerIntensity(i * DT, seed, p, reduce, true)).toBe(p.baseIntensity);
      }
    }
  });

  it("flickerVetoUntil: fin del episodio en curso, o el propio instante si la luz está en su base", () => {
    const seed = 7331;
    const e = flickerEpisodes(seed, p, 0, 60)[0];
    if (!e) throw new Error("sin episodio");
    const mid = (e.start + e.end) / 2;
    expect(flickerVetoUntil(mid, seed, p, false)).toBe(e.end);
    expect(flickerVetoUntil(e.end + 0.01, seed, p, false)).toBe(e.end + 0.01);
    const w = reducedWindow(e, Math.floor(e.start / p.cycleS), p);
    expect(flickerVetoUntil((w.start + w.end) / 2, seed, p, true)).toBe(w.end);
  });

  it("modo normal: durante la transición no hay parpadeo y al soltar no se entra a medio episodio", () => {
    for (let k = 0; k < 200; k++) {
      const seeds = seedsDe(k);
      // Transición de 0,6 s que empieza en mitad del primer episodio de la primera luz.
      const e = flickerEpisodes(seeds[0] as number, p, 0, secs)[0];
      if (!e) continue;
      const t0 = (e.start + e.end) / 2;
      const t1 = t0 + 0.6;
      const { veto, luz } = run(seeds, false, (t) => t >= t0 && t < t1);
      for (let i = 0; i < veto.length; i++) {
        const t = i * dt;
        if (t >= t0 && t < t1) expect(veto[i], `k ${k} t ${t}`).toBe(true);
        if (veto[i]) for (const l of luz) expect(l[i]).toBe(p.baseIntensity);
      }
      // Al levantarse el veto, todas las luces están en su base (no se suelta a media variación).
      for (let i = 1; i < veto.length; i++) {
        if (veto[i - 1] && !veto[i]) for (const l of luz) expect(l[i], `k ${k}`).toBe(p.baseIntensity);
      }
      // El veto no añade destellos: sigue habiendo ≤ 3 por segundo.
      for (const l of luz) expect(maxFlashesIn1s(changes(l, dt, p))).toBeLessThanOrEqual(p.maxFlashesPerS);
    }
  });

  it("Reducir parpadeo (MV-106 / AC-106): el veto entra al pedirse y la luz vuelve a su base por una rampa más lenta que el umbral de cambio brusco", { timeout: BARRIDO_TIMEOUT_MS }, () => {
    const rate = p.reduced.vetoRampPerS;
    // MV-201 / AC-201: estrictamente por debajo del umbral (no en él) y no más empinada que
    // la propia caída suave del modo reducido.
    expect(rate).toBeLessThan(p.limits.flashDelta / p.limits.abruptS);
    expect(rate).toBeLessThanOrEqual((Math.PI * p.reduced.depth) / p.reduced.durationS + 1e-12);
    let rampas = 0;
    for (let k = 0; k < 200; k++) {
      const seeds = seedsDe(k);
      const e = flickerEpisodes(seeds[0] as number, p, 0, secs)[0];
      if (!e) continue;
      const w = reducedWindow(e, Math.floor(e.start / p.cycleS), p);
      const t0 = (w.start + w.end) / 2; // en lo más hondo de la caída suave
      const t1 = t0 + 9; // transición larga: abarca al menos un ciclo entero
      const { veto, luz } = run(seeds, true, (t) => t >= t0 && t < t1);
      const i0 = Math.ceil(t0 / dt - 1e-9);
      // Entra en el mismo paso en que se pide y no se suelta hasta t1.
      expect(veto.indexOf(true), `k ${k}`).toBe(i0);
      for (let i = i0; i * dt < t1; i++) expect(veto[i]).toBe(true);
      for (const l of luz) {
        // Pendiente acotada en todo momento: ningún escalón (ni al entrar ni al soltar).
        for (let i = 1; i < l.length; i++) expect(Math.abs((l[i] as number) - (l[i - 1] as number)), `k ${k} i ${i}`).toBeLessThanOrEqual(Math.max(rate, 0.32) * dt + 1e-9);
        // Con los límites reales, sin relajar abruptS (AC-201).
        expect(abruptTransitions(l, dt, p.limits), `k ${k}`).toEqual([]);
        // En base como muy tarde depth / rate después de pedir el veto, y hasta t1.
        for (let i = Math.ceil((t0 + p.reduced.depth / rate) / dt) + 1; i * dt < t1; i++) expect(l[i], `k ${k}`).toBe(p.baseIntensity);
        if ((l[i0] as number) < p.baseIntensity - 0.1) rampas++;
      }
    }
    // Se ha probado de verdad la rampa (veto pedido en plena caída).
    expect(rampas).toBeGreaterThan(50);
  });

  it("veto en modo reducido: la luz parte de donde estaba (sin salto) y sube con la rampa", () => {
    const seed = 7331;
    const e = flickerEpisodes(seed, p, 0, 60)[0];
    if (!e) throw new Error("sin episodio");
    const w = reducedWindow(e, Math.floor(e.start / p.cycleS), p);
    const t0 = (w.start + w.end) / 2;
    const veto: FlickerVeto = { active: true, holdUntil: w.end, since: t0 };
    const before = flickerIntensity(t0, seed, p, true);
    expect(before).toBeCloseTo(p.baseIntensity - p.reduced.depth, 6);
    expect(vetoedFlickerIntensity(t0, seed, p, true, veto)).toBeCloseTo(before, 12);
    expect(vetoedFlickerIntensity(t0 + 0.25, seed, p, true, veto)).toBeCloseTo(before + 0.25 * p.reduced.vetoRampPerS, 9);
    expect(vetoedFlickerIntensity(t0 + p.reduced.depth / p.reduced.vetoRampPerS + 1e-6, seed, p, true, veto)).toBe(p.baseIntensity);
    // Modo normal: base inmediata. Sin veto: la envolvente.
    expect(vetoedFlickerIntensity(t0, seed, p, false, veto)).toBe(p.baseIntensity);
    expect(vetoedFlickerIntensity(t0, seed, p, true, NO_FLICKER_VETO)).toBe(before);
  });

  it("sin petición, el veto no altera nada", () => {
    const { veto, luz } = run([42], false, () => false);
    expect(veto.some(Boolean)).toBe(false);
    expect(luz[0]).toEqual(Array.from({ length: secs / dt }, (_, i) => flickerIntensity(i * dt, 42, p, false)));
  });
});
