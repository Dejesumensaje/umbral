// Uso: node scripts/video/medir-ciclo.ts <carpeta-frames> --fps 12 [--tol 40] [--fondo #RRGGBB] [--json salida.json] [--sin-frames]
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs, flagNum, flagStr } from "../lib/args.ts";
import { hexToRgb } from "../assets/lib/color.ts";
import { readImage } from "../assets/lib/png.ts";
import { medirCiclo } from "./lib/ciclo.ts";

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2), ["sin-frames"]);
  const dir = args._[0];
  if (!dir) throw new Error("falta la carpeta de fotogramas");
  const files = readdirSync(dir).filter((f) => f.toLowerCase().endsWith(".png")).sort();
  const frames = [];
  for (const f of files) frames.push(await readImage(join(dir, f)));
  const fondo = flagStr(args, "fondo");
  const rep = medirCiclo(frames, flagNum(args, "fps", 12), { tolerancia: flagNum(args, "tol", 40), fondo: fondo ? [...hexToRgb(fondo)] as [number, number, number] : undefined });
  const out = args.flags["sin-frames"] ? { ...rep, frames: undefined } : rep;
  const json = JSON.stringify(out, null, 2);
  const o = flagStr(args, "json");
  if (o) {
    mkdirSync(dirname(resolve(o)), { recursive: true });
    writeFileSync(o, json + "\n");
  }
  console.log(json);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
