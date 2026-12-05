// Verificación del manifiesto real de assets (AC-07, AC-08): manifiesto ↔ archivos, celdas,
// paleta, alfa y atlas. La usan `npm run assets:check` y el test tests/unit/tools/assets-manifest.test.ts.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { checkAtlas, checkImage, checkManifestEntry, crossCheck, parseSize, type ManifestEntry } from "./checker.ts";
import type { AtlasJson } from "./atlas.ts";
import { loadPaletteFile, paletteFromFile } from "./palette.ts";
import { readImage } from "./png.ts";

const IMG_EXT = /\.(png|webp|jpe?g|gif)$/i;
/** Carpetas bajo assets/ que no son assets de juego (fuentes, referencias, salidas de proceso). */
const IGNORED_DIRS = ["source", "src", "refs"];

function walk(dir: string, root: string, out: string[]): void {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const rel = relative(root, p).split("\\").join("/");
    if (statSync(p).isDirectory()) {
      if (IGNORED_DIRS.includes(name)) continue;
      walk(p, root, out);
    } else if (IMG_EXT.test(name)) out.push(rel);
  }
}

export interface VerifyResult {
  errores: string[];
  avisos: string[];
  assets: { id: string; opacos: number; fueraDePaleta: number; atlas?: boolean; conformidad?: number }[];
  /** Entradas del manifiesto (vacío si no existe). */
  entradas: ManifestEntry[];
}

export async function verifyAssets(manifestPath: string, palettePath: string, prod = false): Promise<VerifyResult> {
  const errores: string[] = [];
  const avisos: string[] = [];
  const assets: VerifyResult["assets"] = [];
  let entradas: ManifestEntry[] = [];
  if (!existsSync(manifestPath)) {
    avisos.push(`no existe ${manifestPath}: nada que verificar todavía`);
  } else if (!existsSync(palettePath)) {
    errores.push(`falta la paleta ${palettePath}`);
  } else {
    const palette = paletteFromFile(loadPaletteFile(palettePath));
    const raw = JSON.parse(readFileSync(manifestPath, "utf8")) as ManifestEntry[] | { assets: ManifestEntry[] };
    const entries = Array.isArray(raw) ? raw : raw.assets;
    entradas = entries;
    const root = dirname(manifestPath);
    const seen = new Set<string>();
    const declared: string[] = [];
    for (const e of entries) {
      errores.push(...checkManifestEntry(e));
      if (seen.has(e.id)) errores.push(`id duplicado: ${e.id}`);
      seen.add(e.id);
      if (prod && e.placeholder) errores.push(`${e.id}: placeholder en producción`);
      declared.push(e.path);
      if (e.atlas) declared.push(e.atlas);
    }
    const files: string[] = [];
    walk(root, root, files);
    // Los JSON de atlas también son archivos de asset.
    const jsons: string[] = [];
    const walkJson = (d: string): void => {
      for (const n of readdirSync(d)) {
        const p = join(d, n);
        if (statSync(p).isDirectory()) {
          if (!IGNORED_DIRS.includes(n)) walkJson(p);
        } else if (n.endsWith(".json") && relative(root, p) !== relative(root, manifestPath) && n !== "palette.json") jsons.push(relative(root, p).split("\\").join("/"));
      }
    };
    walkJson(root);
    errores.push(...crossCheck(declared, [...files, ...jsons.filter((j) => declared.includes(j))]));
    for (const e of entries) {
      const abs = resolve(root, e.path);
      if (!existsSync(abs)) continue;
      const img = await readImage(abs);
      const celda = parseSize(e.size);
      if (e.atlas) {
        const ap = resolve(root, e.atlas);
        if (existsSync(ap)) {
          const j = JSON.parse(readFileSync(ap, "utf8")) as AtlasJson;
          for (const m of checkAtlas(j, img, celda)) errores.push(`${e.id}: ${m}`);
        }
        const r = checkImage(img, palette);
        for (const m of r.errores) errores.push(`${e.id}: ${m}`);
        assets.push({ id: e.id, opacos: r.opacos, fueraDePaleta: r.fueraDePaleta, atlas: true });
      } else {
        const r = checkImage(img, palette, celda);
        for (const m of r.errores) errores.push(`${e.id}: ${m}`);
        assets.push({ id: e.id, opacos: r.opacos, fueraDePaleta: r.fueraDePaleta, conformidad: r.opacos ? 100 * (1 - r.fueraDePaleta / r.opacos) : 100 });
      }
    }
  }

  return { errores, avisos, assets, entradas };
}
