// Uso: node scripts/assets/contact-sheet.ts a.png b.png ... --out hoja.png [--cols 4] [--cell 64x64]
import { basename, extname } from "node:path";
import { parseArgs, flagNum, flagStr } from "../lib/args.ts";
import { readImage, writePng } from "./lib/png.ts";
import { composeSheet } from "./lib/sheet.ts";

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const out = flagStr(args, "out");
  if (!out || args._.length === 0) throw new Error("uso: contact-sheet.ts <png...> --out hoja.png [--cols N] [--cell WxH]");
  const items = [];
  for (const f of args._) items.push({ label: basename(f, extname(f)), img: await readImage(f) });
  const cell = flagStr(args, "cell")?.split("x").map(Number);
  const sheet = composeSheet(items, { columnas: flagNum(args, "cols", 4), celda: cell && cell.length === 2 ? [cell[0] as number, cell[1] as number] : undefined });
  await writePng(out, sheet);
  console.log(`${items.length} imágenes -> ${out} (${sheet.w}x${sheet.h})`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
