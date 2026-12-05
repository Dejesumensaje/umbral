// Uso: node scripts/assets/metrics.ts captura.png [--ref ref.png [--ref-rect x,y,w,h]] [--k 4] [--palette assets/palette.json] [--json salida.json]
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseArgs, flagNum, flagStr } from "../lib/args.ts";
import { loadPaletteFile, paletteFromFile } from "./lib/palette.ts";
import { computeMetrics } from "./lib/metrics.ts";
import { readImage } from "./lib/png.ts";
import { crop } from "./lib/types.ts";

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const file = args._[0];
  if (!file) throw new Error("falta la captura PNG");
  const img = await readImage(file);
  const palPath = flagStr(args, "palette", "assets/palette.json") as string;
  let palette;
  try {
    palette = paletteFromFile(loadPaletteFile(palPath));
  } catch {
    palette = undefined;
  }
  let ref = flagStr(args, "ref") ? await readImage(flagStr(args, "ref") as string) : undefined;
  const rr = flagStr(args, "ref-rect");
  if (ref && rr) {
    const [x, y, w, h] = rr.split(",").map(Number) as [number, number, number, number];
    ref = crop(ref, x, y, w, h);
  }
  const k = flagNum(args, "k", 0) || undefined;
  const rep = computeMetrics(img, { palette, ref, k });
  const json = JSON.stringify(rep, null, 2);
  const out = flagStr(args, "json");
  if (out) {
    mkdirSync(dirname(resolve(out)), { recursive: true });
    writeFileSync(out, json + "\n");
  }
  console.log(json);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
