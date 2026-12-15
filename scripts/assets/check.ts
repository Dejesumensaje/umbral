// Uso: node scripts/assets/check.ts [--manifest assets/manifest.json] [--palette assets/palette.json] [--json informe.json] [--prod]
// --prod: además falla si algún asset conserva `placeholder: true`.
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseArgs, flagStr } from "../lib/args.ts";
import { verifyAssets } from "./lib/verify.ts";

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2), ["prod"]);
  const manifestPath = resolve(flagStr(args, "manifest", "assets/manifest.json") as string);
  const palettePath = resolve(flagStr(args, "palette", "assets/palette.json") as string);
  const jsonOut = flagStr(args, "json");
  const { errores, avisos, assets } = await verifyAssets(manifestPath, palettePath, Boolean(args.flags["prod"]));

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
