// Uso: node scripts/assets/pixelize.ts recortes.json [--out assets/src] [--palette assets/palette.json] [--k N]
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs, flagStr } from "../lib/args.ts";
import { addOutline, removeIslands } from "./lib/clean.ts";
import { finalizeAlpha, removeBackground, removeMagenta } from "./lib/alpha.ts";
import { hexToRgb } from "./lib/color.ts";
import { estimatePixelSize } from "./lib/grid.ts";
import { loadPaletteFile, paletteFromFile } from "./lib/palette.ts";
import { readImage, writePng } from "./lib/png.ts";
import { reduceVote } from "./lib/reduce.ts";
import { crop } from "./lib/types.ts";

export interface Salida {
  id: string;
  rect: [number, number, number, number];
  celda: [number, number];
  ancla?: [number, number];
  /** `"magenta"`: clave de croma global (hojas sobre #FF00FF); objeto: relleno desde las esquinas. */
  fondo?: { tolerancia?: number; color?: string } | boolean | "magenta";
  contorno?: string | boolean;
  /** Tamaño de píxel de la fuente; anula la estimación. */
  k?: number;
  /** Islas de ≤ N píxeles a eliminar (por defecto 1). */
  limpiar?: number;
}

export interface Recortes {
  fuente: string;
  salidas: Salida[];
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const cfgPath = args._[0];
  if (!cfgPath) throw new Error("falta el JSON de recortes");
  const cfg = JSON.parse(readFileSync(cfgPath, "utf8")) as Recortes;
  const outDir = resolve(flagStr(args, "out", "assets/src") as string);
  const palFile = loadPaletteFile(flagStr(args, "palette", "assets/palette.json") as string);
  const palette = paletteFromFile(palFile);
  const outlineDefault = palFile.colores.find((c) => c.id === "N0")?.hex ?? "#0B0D12";
  const src = await readImage(resolve(dirname(cfgPath), cfg.fuente));
  mkdirSync(outDir, { recursive: true });
  for (const s of cfg.salidas) {
    let img = crop(src, s.rect[0], s.rect[1], s.rect[2], s.rect[3]);
    if (s.fondo === "magenta") {
      img = removeMagenta(img);
    } else if (s.fondo !== false) {
      const f = typeof s.fondo === "object" ? s.fondo : {};
      img = removeBackground(img, { tolerancia: f.tolerancia, fondo: f.color ? hexToRgb(f.color) : undefined });
    }
    const est = estimatePixelSize(img, { override: s.k ?? (args.flags["k"] ? Number(args.flags["k"]) : undefined) });
    let out = reduceVote(img, s.celda[0], s.celda[1], palette);
    out = removeIslands(finalizeAlpha(out), s.limpiar ?? 1);
    if (s.contorno) out = addOutline(out, hexToRgb(typeof s.contorno === "string" ? s.contorno : outlineDefault));
    const path = join(outDir, `${s.id}.png`);
    await writePng(path, out);
    console.log(`${s.id}: ${s.celda[0]}x${s.celda[1]} (píxel de fuente estimado k=${est.k}, confianza ${est.confianza.toFixed(2)}) -> ${path}`);
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
