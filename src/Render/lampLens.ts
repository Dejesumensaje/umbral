// Lente de la lámpara emisiva (ES-203). Pura: sin Pixi. Con la lámpara encendida, los píxeles
// de la celda de Daniel con el color de la lente (light.json › lampLens.albedo) que quedan a
// ≤ radiusPx del origen del cono se dibujan en la capa emisiva, sin iluminar y a valor pleno.
// El radio separa la lente de otros píxeles del mismo color en la celda (en N y en S los hay).

export interface LampLensConfig {
  /** Color de la lente en el arte (ID de paleta o #RRGGBB). */
  albedo: string;
  /** Color con el que se dibuja en la capa emisiva (ID de paleta). */
  color: string;
  /** Distancia máxima (Chebyshev, px lógicos) al origen del cono. */
  radiusPx: number;
}

/** Píxeles opacos de la celda (w × h, RGBA) con el color `rgb` (0–255), en coordenadas de celda. */
export function lensCandidates(rgba: Uint8Array, w: number, h: number, rgb: readonly [number, number, number]): [number, number][] {
  const out: [number, number][] = [];
  for (let ly = 0; ly < h; ly++)
    for (let lx = 0; lx < w; lx++) {
      const i = (ly * w + lx) * 4;
      if ((rgba[i + 3] ?? 0) >= 128 && rgba[i] === rgb[0] && rgba[i + 1] === rgb[1] && rgba[i + 2] === rgb[2]) out.push([lx, ly]);
    }
  return out;
}

/**
 * Píxeles de la lente en px de mundo: los candidatos de la celda dibujada con su ancla en
 * (`x`, `y`), espejada si `flipX`, que quedan a ≤ `radiusPx` del origen del cono (px de mundo).
 */
export function lampLensPixels(
  candidates: readonly (readonly [number, number])[],
  anchor: readonly [number, number],
  x: number,
  y: number,
  flipX: boolean,
  origin: readonly [number, number],
  radiusPx: number,
): [number, number][] {
  const [ax, ay] = anchor;
  const out: [number, number][] = [];
  for (const [lx, ly] of candidates) {
    // Columna lx de un sprite con ancla ax: x − ax + lx; espejado, x + ax − lx − 1.
    const wx = flipX ? x + ax - lx - 1 : x - ax + lx;
    const wy = y - ay + ly;
    if (Math.max(Math.abs(wx - origin[0]), Math.abs(wy - origin[1])) <= radiusPx) out.push([wx, wy]);
  }
  return out;
}
