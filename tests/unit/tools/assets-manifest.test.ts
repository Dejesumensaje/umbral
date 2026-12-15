// AC-07 / AC-08 dentro de `npm test`: valida el manifiesto REAL de assets (no una maqueta)
// con la misma verificación que `npm run assets:check`.
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { verifyAssets } from "../../../scripts/assets/lib/verify.ts";

const ROOT = resolve(import.meta.dirname, "../../..");

describe("manifiesto real de assets (AC-07, AC-08)", () => {
  it("existe, casa con los archivos, y cada asset cumple paleta, alfa y celda", async () => {
    const r = await verifyAssets(resolve(ROOT, "assets/manifest.json"), resolve(ROOT, "assets/palette.json"));
    expect(r.avisos).toEqual([]);
    expect(r.errores).toEqual([]);
    expect(r.entradas.length).toBeGreaterThan(0);
    expect(r.assets.length).toBe(r.entradas.length);
  }, 60000);

  it("cada entrada declara autor, licencia y placeholder: true (kit temporal)", async () => {
    const r = await verifyAssets(resolve(ROOT, "assets/manifest.json"), resolve(ROOT, "assets/palette.json"));
    for (const e of r.entradas) {
      expect(e.author, e.id).toBeTruthy();
      expect(e.license, e.id).toBeTruthy();
      expect(e.placeholder, e.id).toBe(true);
    }
  }, 60000);

  it("sin manifiesto avisa en vez de pasar en silencio", async () => {
    const r = await verifyAssets(resolve(ROOT, "assets/no-existe.json"), resolve(ROOT, "assets/palette.json"));
    expect(r.avisos.length).toBe(1);
    expect(r.entradas).toEqual([]);
  });
});
