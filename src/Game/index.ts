// Núcleo puro: sin PixiJS ni DOM. Ver tests/unit/boundaries.test.ts.
export const GAME_TITLE = "Umbral";

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
