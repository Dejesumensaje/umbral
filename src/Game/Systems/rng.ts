// PRNG determinista. Sin estado global: cada consumidor guarda su semilla.

/** Mezcla de 32 bits (variante de splitmix/murmur). Determinista y sin estado. */
export function hash32(a: number, b = 0): number {
  let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca77)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

/** Valor en [0, 1) a partir de (semilla, índice). */
export function hashUnit(seed: number, index: number): number {
  return hash32(seed, index) / 4294967296;
}

export type Rng = () => number;

/** mulberry32: generador secuencial en [0, 1). */
export function mulberry32(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
