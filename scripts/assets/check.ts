// Uso: node scripts/assets/check.ts [--manifest assets/manifest.json] [--palette assets/palette.json] [--json informe.json] [--prod]
// --prod: además falla si algún asset conserva `placeholder: true`.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { parseArgs, flagStr } from "../lib/args.ts";
import { checkAtlas, checkImage, checkManifestEntry, crossCheck, parseSize, type ManifestEntry } from "./lib/checker.ts";
import type { AtlasJson } from "./lib/atlas.ts";
import { loadPaletteFile, paletteFromFile } from "./lib/palette.ts";
import { readImage } from "./lib/png.ts";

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

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2), ["prod"]);
  const manifestPath = resolve(flagStr(args, "manifest", "assets/manifest.json") as string);
  const palettePath = resolve(flagStr(args, "palette", "assets/palette.json") as string);
  const jsonOut = flagStr(args, "json");
  const errores: string[] = [];
  const avisos: string[] = [];
  const assets: unknown[] = [];

  if (!existsSync(manifestPath)) {
    avisos.push(`no existe ${manifestPath}: nada que verificar todavía`);
  } else if (!existsSync(palettePath)) {
    errores.push(`falta la paleta ${palettePath}`);
  } else {
    const palette = paletteFromFile(loadPaletteFile(palettePath));
    const raw = JSON.parse(readFileSync(manifestPath, "utf8")) as ManifestEntry[] | { assets: ManifestEntry[] };
    const entries = Array.isArray(raw) ? raw : raw.assets;
    const root = dirname(manifestPath);
    const seen = new Set<string>();
    const declared: string[] = [];
    for (const e of entries) {
      errores.push(...checkManifestEntry(e));
      if (seen.has(e.id)) errores.push(`id duplicado: ${e.id}`);
      seen.add(e.id);
      if (args.flags["prod"] && e.placeholder) errores.push(`${e.id}: placeholder en producción`);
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

  const informe = { ok: errores.length === 0, errores, avisos, assets };
  if (jsonOut) {
    mkdirSync(dirname(resolve(jsonOut)), { recursive: true });
    writeFileSync(jsonOut, JSON.stringify(informe, null, 2) + "\n");
  }
  for (const a of avisos) console.log(`aviso: ${a}`);
  for (const e of errores) console.error(`error: ${e}`);
  console.log(informe.ok ? `assets:check OK (${assets.length} assets)` : `assets:check FALLA (${errores.length} errores)`);
  process.exit(informe.ok ? 0 : 1);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(2);
});
