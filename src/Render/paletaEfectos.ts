// Colores de los efectos por ID. Primero assets/palette.json (de Visual); después los
// acentos en borrador de content/atmosphere/efectos.json (ART-L4) que aún no están en la
// paleta. Lanza con un ID desconocido: ningún color se inventa en el código.
import paletteJson from "../../assets/palette.json";
import efectosJson from "../../content/atmosphere/efectos.json";

const MAP = new Map<string, [number, number, number]>();

function rgb01(hex: string): [number, number, number] {
  const v = parseInt(hex.replace("#", ""), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

for (const c of (paletteJson as { colores: { id: string; hex: string }[] }).colores) MAP.set(c.id, rgb01(c.hex));
for (const [id, hex] of Object.entries(efectosJson.acentosBorrador)) if (!id.startsWith("_") && !MAP.has(id)) MAP.set(id, rgb01(hex));

/** Color RGB en [0, 1] de un ID de paleta o de acento en borrador. */
export function colorEfecto(id: string): [number, number, number] {
  const v = MAP.get(id);
  if (!v) throw new Error(`Color de efecto desconocido: ${id}`);
  return v;
}

/** true si el ID no está en assets/palette.json (acento en borrador). */
export function esBorrador(id: string): boolean {
  return !(paletteJson as { colores: { id: string }[] }).colores.some((c) => c.id === id);
}
