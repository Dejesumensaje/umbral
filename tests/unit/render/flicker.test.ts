import { describe, expect, it } from "vitest";
import light from "../../../content/balance/light.json";
import { abruptTransitions, flickerEpisodes, flickerIntensity, type FlickerParams } from "../../../src/Game/Systems/flicker.ts";

const p = light.flicker as unknown as FlickerParams; // el JSON tipa offFraction como number[], no como tupla
const DT = 1 / 240;
const SECONDS = 60;
const SEEDS = [1, 7331, 42, 99991, 123456];

function sample(seed: number, reduce: boolean): number[] {
  const out: number[] = [];
  for (let i = 0; i < SECONDS / DT; i++) out.push(flickerIntensity(i * DT, seed, p, reduce));
  return out;
}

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
