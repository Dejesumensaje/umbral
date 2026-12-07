// ES-203: la lente de la lámpara sale de las celdas de Daniel con lámpara (los W3 cerca del
// origen del cono), no de otros píxeles W3 de la celda, y se espeja con el sprite.
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import danielAtlas from "../../../assets/atlas/daniel.json";
import light from "../../../content/balance/light.json";
import { lampLensPixels, lensCandidates } from "../../../src/Render/lampLens.ts";
import { colorRgb01 } from "../../../src/Render/palette.ts";

type Facing = "N" | "E" | "S" | "W";
const ANCHOR: [number, number] = [16, 46];
const rgb = colorRgb01(light.lampLens.albedo).map((c) => Math.round(c * 255)) as [number, number, number];
const origin = (f: Facing): [number, number] => light.cone.originOffsetPx[f] as [number, number];

async function cell(name: string): Promise<{ rgba: Uint8Array; w: number; h: number }> {
  const fr = (danielAtlas.frames as Record<string, { frame: { x: number; y: number; w: number; h: number } }>)[name];
  if (!fr) throw new Error(`sin celda ${name}`);
  const png = readFileSync(new URL("../../../assets/atlas/daniel.png", import.meta.url));
  const { data } = await sharp(png).extract({ left: fr.frame.x, top: fr.frame.y, width: fr.frame.w, height: fr.frame.h }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { rgba: new Uint8Array(data), w: fr.frame.w, h: fr.frame.h };
}

describe("lente de la lámpara (ES-203)", () => {
  const names = Object.keys(danielAtlas.frames).filter((n) => n.includes("lampara"));

  // En daniel_caminar_lampara_n_2 y _n_5 el único W3 está en la mano izquierda, lejos del origen
  // del cono (que sigue la mano derecha, light.json › _cone): ahí no hay lente que encender. Es del
  // kit (seguimiento de ES-203).
  const SIN_LENTE_EN_EL_ORIGEN = new Set(["daniel_caminar_lampara_n_2", "daniel_caminar_lampara_n_5"]);

  it("toda celda con lámpara (salvo N 2 y 5) tiene al menos un píxel de lente cerca del origen del cono", async () => {
    expect(names.length).toBeGreaterThan(20);
    for (const n of names) {
      const f: Facing = n.endsWith("_o") ? "W" : (n.match(/_(n|e|s)(_\d)?$/)?.[1]?.toUpperCase() as Facing);
      const c = await cell(n);
      const px = lampLensPixels(lensCandidates(c.rgba, c.w, c.h, rgb), ANCHOR, 100, 200, false, [100 + origin(f)[0], 200 + origin(f)[1]], light.lampLens.radiusPx);
      if (SIN_LENTE_EN_EL_ORIGEN.has(n)) expect(px.length, n).toBe(0);
      else expect(px.length, n).toBeGreaterThan(0);
    }
  });

  it("deja fuera los W3 lejos de la lente (N: mano izquierda; S: hebilla)", async () => {
    for (const [n, f] of [["daniel_caminar_lampara_n_1", "N"], ["daniel_caminar_lampara_s_3", "S"]] as const) {
      const c = await cell(n);
      const cand = lensCandidates(c.rgba, c.w, c.h, rgb);
      const px = lampLensPixels(cand, ANCHOR, 0, 0, false, origin(f), light.lampLens.radiusPx);
      expect(px.length, n).toBeLessThan(cand.length);
    }
  });

  it("espejado: la columna lx va a x + ax − lx − 1", () => {
    const cand: [number, number][] = [[29, 25]];
    expect(lampLensPixels(cand, ANCHOR, 0, 0, false, [13, -21], 2)).toEqual([[13, -21]]);
    expect(lampLensPixels(cand, ANCHOR, 0, 0, true, [-13, -21], 2)).toEqual([[-14, -21]]);
    expect(lampLensPixels(cand, ANCHOR, 0, 0, true, [13, -21], 2)).toEqual([]);
  });
});
