// Uso: node scripts/assets/pack-atlas.ts <carpeta-png> <nombre> [--out assets/atlas] [--anclas anclas.json]
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { parseArgs, flagStr } from "../lib/args.ts";
import { packAtlas, validateAtlas, type AtlasInput } from "./lib/atlas.ts";
import { readImage, writePng } from "./lib/png.ts";

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const [dir, nombre] = args._;
  if (!dir || !nombre) throw new Error("uso: pack-atlas.ts <carpeta-png> <nombre> [--out dir] [--anclas json]");
  const outDir = resolve(flagStr(args, "out", "assets/atlas") as string);
  const anclasPath = flagStr(args, "anclas");
  const anclas = anclasPath ? (JSON.parse(readFileSync(anclasPath, "utf8")) as Record<string, [number, number]>) : {};
  const files = readdirSync(dir).filter((f) => f.toLowerCase().endsWith(".png")).sort();
  const inputs: AtlasInput[] = [];
  for (const f of files) {
    const name = basename(f, ".png");
    inputs.push({ name, img: await readImage(join(dir, f)), ancla: anclas[name] });
  }
  const res = packAtlas(inputs, { image: `${nombre}.png` });
  const errs = validateAtlas(res.json, res.image.w, res.image.h, 1);
  if (errs.length) throw new Error(errs.join("\n"));
  mkdirSync(outDir, { recursive: true });
  await writePng(join(outDir, `${nombre}.png`), res.image);
  writeFileSync(join(outDir, `${nombre}.json`), JSON.stringify(res.json, null, 2) + "\n");
  console.log(`${nombre}: ${inputs.length} frames, ${res.image.w}x${res.image.h} -> ${outDir}`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
