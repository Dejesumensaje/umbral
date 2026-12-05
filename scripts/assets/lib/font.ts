import { type Img, setPx } from "./types.ts";

// Fuente bitmap 3×5. Cada glifo son 5 filas de 3 caracteres ('#' = píxel).
// Se define por filas legibles para evitar errores de conteo.
const rows = (s: string): string[] => s.split("/");
const GLYPHS: Record<string, string[]> = {
  "0": rows("###/#.#/#.#/#.#/###"), "1": rows(".#./##./.#./.#./###"), "2": rows("###/..#/###/#../###"),
  "3": rows("###/..#/###/..#/###"), "4": rows("#.#/#.#/###/..#/..#"), "5": rows("###/#../###/..#/###"),
  "6": rows("###/#../###/#.#/###"), "7": rows("###/..#/..#/..#/..#"), "8": rows("###/#.#/###/#.#/###"),
  "9": rows("###/#.#/###/..#/###"),
  A: rows(".#./#.#/###/#.#/#.#"), B: rows("##./#.#/##./#.#/##."), C: rows(".##/#../#../#../.##"),
  D: rows("##./#.#/#.#/#.#/##."), E: rows("###/#../##./#../###"), F: rows("###/#../##./#../#.."),
  G: rows(".##/#../#.#/#.#/.##"), H: rows("#.#/#.#/###/#.#/#.#"), I: rows("###/.#./.#./.#./###"),
  J: rows("..#/..#/..#/#.#/.#."), K: rows("#.#/#.#/##./#.#/#.#"), L: rows("#../#../#../#../###"),
  M: rows("#.#/###/###/#.#/#.#"), N: rows("##./#.#/#.#/#.#/#.#"), O: rows(".#./#.#/#.#/#.#/.#."),
  P: rows("##./#.#/##./#../#.."), Q: rows(".#./#.#/#.#/##./.##"), R: rows("##./#.#/##./#.#/#.#"),
  S: rows(".##/#../.#./..#/##."), T: rows("###/.#./.#./.#./.#."), U: rows("#.#/#.#/#.#/#.#/###"),
  V: rows("#.#/#.#/#.#/#.#/.#."), W: rows("#.#/#.#/###/###/#.#"), X: rows("#.#/#.#/.#./#.#/#.#"),
  Y: rows("#.#/#.#/.#./.#./.#."), Z: rows("###/..#/.#./#../###"),
  ".": rows(".../.../.../.../.#."), ":": rows(".../.#./.../.#./..."), "-": rows(".../.../###/.../..."),
  _: rows(".../.../.../.../###"), "/": rows("..#/..#/.#./#../#.."), "%": rows("#.#/..#/.#./#../#.#"),
  "(": rows(".#./#../#../#../.#."), ")": rows(".#./..#/..#/..#/.#."), "×": rows(".../#.#/.#./#.#/..."),
  "@": rows(".#./#.#/###/#../.##"), ",": rows(".../.../.../.#./#.."), "=": rows(".../###/.../###/..."),
  "+": rows(".../.#./###/.#./..."), " ": rows(".../.../.../.../..."),
};
export const GLYPH_W = 3;
export const GLYPH_H = 5;

export function textWidth(text: string, scale = 1): number {
  return text.length === 0 ? 0 : (text.length * (GLYPH_W + 1) - 1) * scale;
}

/** Dibuja `text` con la fuente 3×5 (mayúsculas; desconocidos como «?» vacío). */
export function drawText(img: Img, x: number, y: number, text: string, color: readonly [number, number, number], scale = 1): void {
  let cx = x;
  for (const ch of text.toUpperCase()) {
    const g = GLYPHS[ch] ?? GLYPHS[" "];
    for (let gy = 0; gy < GLYPH_H; gy++) {
      for (let gx = 0; gx < GLYPH_W; gx++) {
        if (g?.[gy]?.[gx] !== "#") continue;
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            const px = cx + gx * scale + sx;
            const py = y + gy * scale + sy;
            if (px >= 0 && py >= 0 && px < img.w && py < img.h) setPx(img, px, py, color[0], color[1], color[2], 255);
          }
        }
      }
    }
    cx += (GLYPH_W + 1) * scale;
  }
}
