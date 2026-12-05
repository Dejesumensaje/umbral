// Paleta fijada (assets/palette.json, de Visual). El render sólo la lee.
import paletteJson from "../../assets/palette.json";

interface PaletteEntry {
  id: string;
  hex: string;
}

const MAP = new Map<string, number>();
for (const c of (paletteJson as { colores: PaletteEntry[] }).colores) MAP.set(c.id, parseInt(c.hex.slice(1), 16));

/** Color 0xRRGGBB de un ID de paleta. Lanza si el ID no existe (evita colores inventados). */
export function pal(id: string): number {
  const v = MAP.get(id);
  if (v === undefined) throw new Error(`Color de paleta desconocido: ${id}`);
  return v;
}

export function hexToRgb01(hex: string): [number, number, number] {
  const v = parseInt(hex.replace("#", ""), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

export function intToRgb01(v: number): [number, number, number] {
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

/** ID de paleta o `#RRGGBB` → RGB en [0, 1]. */
export function colorRgb01(idOrHex: string): [number, number, number] {
  return idOrHex.startsWith("#") ? hexToRgb01(idOrHex) : intToRgb01(pal(idOrHex));
}

function luminance(v: number): number {
  const [r, g, b] = intToRgb01(v);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

let darkest: number | null = null;
/** El neutro (IDs N0…N9) de menor luminancia de la paleta: contorno de tapas. */
export function darkestNeutral(): number {
  if (darkest === null) {
    let best = Infinity;
    for (const [id, v] of MAP) {
      if (!/^N\d$/.test(id)) continue;
      const l = luminance(v);
      if (l < best) {
        best = l;
        darkest = v;
      }
    }
    if (darkest === null) throw new Error("La paleta no tiene neutros N*");
  }
  return darkest;
}
