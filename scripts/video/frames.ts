// Uso: node scripts/video/frames.ts clip.mp4 --out dir [--fps 12] [--crop x,y,w,h] [--desde 0] [--dur 5] [--scale N]
import { mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { parseArgs, flagNum, flagStr } from "../lib/args.ts";

/** Construye los argumentos de ffmpeg (exportado para pruebas). */
export function buildFfmpegArgs(input: string, outDir: string, o: { fps: number; crop?: string; desde?: number; dur?: number; scale?: number }): string[] {
  const a = ["-hide_banner", "-loglevel", "error", "-y"];
  if (o.desde) a.push("-ss", String(o.desde));
  a.push("-i", input);
  if (o.dur) a.push("-t", String(o.dur));
  const vf: string[] = [`fps=${o.fps}`];
  if (o.crop) {
    const [x, y, w, h] = o.crop.split(",");
    vf.push(`crop=${w}:${h}:${x}:${y}`);
  }
  if (o.scale && o.scale !== 1) vf.push(`scale=iw*${o.scale}:ih*${o.scale}:flags=neighbor`);
  a.push("-vf", vf.join(","), "-start_number", "0", resolve(outDir, "f_%04d.png"));
  return a;
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  const input = args._[0];
  const out = flagStr(args, "out");
  if (!input || !out) throw new Error("uso: frames.ts <clip> --out <dir> [--fps N] [--crop x,y,w,h]");
  mkdirSync(out, { recursive: true });
  const ffArgs = buildFfmpegArgs(input, out, {
    fps: flagNum(args, "fps", 12),
    crop: flagStr(args, "crop"),
    desde: flagNum(args, "desde", 0),
    dur: flagNum(args, "dur", 0) || undefined,
    scale: flagNum(args, "scale", 1),
  });
  const r = spawnSync("ffmpeg", ffArgs, { stdio: "inherit" });
  if (r.error) throw new Error(`no se pudo ejecutar ffmpeg: ${r.error.message}`);
  if (r.status !== 0) process.exit(r.status ?? 1);
  console.log(`fotogramas escritos en ${out}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    main();
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  }
}
