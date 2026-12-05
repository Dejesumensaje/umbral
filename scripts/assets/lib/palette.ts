import { readFileSync } from "node:fs";
import { hexToRgb, Palette } from "./color.ts";

export interface PaletteEntry {
  id: string;
  hex: string;
  rol: string;
  grupo: string;
  uso?: "asset" | "motor" | "descartado";
}

export interface PaletteFile {
  version: string;
  colores: PaletteEntry[];
}

export function loadPaletteFile(path: string): PaletteFile {
  return JSON.parse(readFileSync(path, "utf8")) as PaletteFile;
}

/** Paleta válida para assets: excluye colores sólo de motor o descartados. */
export function paletteFromFile(file: PaletteFile): Palette {
  const rgb = file.colores.filter((c) => (c.uso ?? "asset") === "asset").map((c) => hexToRgb(c.hex));
  return new Palette(rgb);
}
