import { describe, expect, it } from "vitest";
import { packAtlas, validateAtlas } from "../../../scripts/assets/lib/atlas.ts";
import { checkAtlas, checkImage, checkManifestEntry, crossCheck, parseSize } from "../../../scripts/assets/lib/checker.ts";
import { Palette } from "../../../scripts/assets/lib/color.ts";
import { getPx, setPx } from "../../../scripts/assets/lib/types.ts";
import { rng, solid } from "./helpers.ts";

function frames(n: number, seed: number) {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => ({ name: `f_${String(i).padStart(2, "0")}`, img: solid(8 + Math.floor(r() * 40), 8 + Math.floor(r() * 40), [i * 5, 10, 20]) }));
}

describe("atlas", () => {
  it("no solapa, queda dentro de límites y respeta 2048", () => {
    const a = packAtlas(frames(60, 1));
    expect(validateAtlas(a.json, a.image.w, a.image.h, 1)).toEqual([]);
    expect(a.image.w).toBeLessThanOrEqual(2048);
    expect(a.image.h).toBeLessThanOrEqual(2048);
    expect(Object.keys(a.json.frames)).toHaveLength(60);
  });
  it("es determinista y no depende del orden de entrada", () => {
    const f = frames(30, 2);
    const a = packAtlas(f);
    const b = packAtlas([...f].reverse());
    expect(JSON.stringify(a.json)).toBe(JSON.stringify(b.json));
    expect(Buffer.from(a.image.data).equals(Buffer.from(b.image.data))).toBe(true);
  });
  it("extruye 1 px y separa 2 px", () => {
    const img = solid(4, 4, [9, 9, 9]);
    setPx(img, 0, 0, 200, 0, 0, 255);
    const a = packAtlas([{ name: "a", img }, { name: "b", img: solid(4, 4, [1, 1, 1]) }]);
    const f = a.json.frames["a"]?.frame;
    if (!f) throw new Error("falta frame");
    expect(getPx(a.image, f.x - 1, f.y - 1)).toEqual([200, 0, 0, 255]); // esquina extruida
    const b = a.json.frames["b"]?.frame;
    if (!b) throw new Error("falta frame");
    const gapX = f.x < b.x ? b.x - (f.x + f.w) : f.x - (b.x + b.w);
    const gapY = f.y < b.y ? b.y - (f.y + f.h) : f.y - (b.y + b.h);
    expect(Math.max(gapX, gapY)).toBeGreaterThanOrEqual(2 + 2); // 1 de extrusión por lado + 2 de separación
  });
  it("formato TexturePacker hash con animations y meta", () => {
    const a = packAtlas(frames(3, 4), { image: "x.png" });
    expect(a.json.animations["f"]).toEqual(["f_00", "f_01", "f_02"]);
    expect(a.json.meta.image).toBe("x.png");
    expect(a.json.meta.size).toEqual({ w: a.image.w, h: a.image.h });
  });
  it("falla si no caben", () => {
    expect(() => packAtlas([{ name: "g", img: solid(100, 100, [1, 1, 1]) }], { maxSize: 64 })).toThrow();
  });
  it("detecta solapes y salidas de límite", () => {
    const base = packAtlas(frames(2, 5));
    const j = structuredClone(base.json);
    const [n0, n1] = Object.keys(j.frames);
    const f0 = n0 ? j.frames[n0] : undefined;
    const f1 = n1 ? j.frames[n1] : undefined;
    if (!f0 || !f1) throw new Error("frames");
    f1.frame = { ...f0.frame };
    expect(validateAtlas(j, base.image.w, base.image.h).some((e) => e.includes("solapados"))).toBe(true);
    expect(validateAtlas(base.json, 1, 1).some((e) => e.includes("fuera de límites"))).toBe(true);
  });
});

describe("verificador", () => {
  const pal = new Palette([[11, 13, 18], [98, 96, 90]]);
  it("pasa con píxeles en paleta, alfa binario y celda correcta", () => {
    const img = solid(4, 4, [11, 13, 18]);
    setPx(img, 0, 0, 0, 0, 0, 0);
    const r = checkImage(img, pal, [4, 4]);
    expect(r.errores).toEqual([]);
    expect(r.opacos).toBe(15);
  });
  it("falla por color fuera de la paleta", () => {
    const img = solid(4, 4, [11, 13, 18]);
    setPx(img, 1, 1, 12, 13, 18, 255);
    const r = checkImage(img, pal);
    expect(r.fueraDePaleta).toBe(1);
    expect(r.errores[0]).toContain("fuera de la paleta");
  });
  it("falla por alfa intermedio", () => {
    const img = solid(2, 2, [11, 13, 18]);
    setPx(img, 0, 0, 11, 13, 18, 128);
    expect(checkImage(img, pal).errores.join()).toContain("alfa");
  });
  it("falla por celda de tamaño distinto", () => {
    expect(checkImage(solid(4, 4, [11, 13, 18]), pal, [32, 48]).errores.join()).toContain("32x48");
  });
  it("cruce manifiesto-archivos en ambos sentidos", () => {
    const e = crossCheck(["a.png", "b.png"], ["b.png", "c.png"]);
    expect(e).toHaveLength(2);
    expect(crossCheck(["a.png"], ["a.png"])).toEqual([]);
  });
  it("entradas de manifiesto incompletas", () => {
    expect(checkManifestEntry({ id: "x", path: "x.png", author: "a", license: "l", source: "s", placeholder: true, size: "32x48" })).toEqual([]);
    expect(checkManifestEntry({ id: "x", path: "x.png" }).length).toBeGreaterThanOrEqual(4);
    expect(parseSize("32 × 48")).toEqual([32, 48]);
    expect(parseSize({ w: 3, h: 4 })).toEqual([3, 4]);
  });
  it("atlas: frames con celda distinta de la declarada", () => {
    const a = packAtlas([{ name: "a", img: solid(8, 8, [11, 13, 18]) }]);
    expect(checkAtlas(a.json, a.image, [8, 8])).toEqual([]);
    expect(checkAtlas(a.json, a.image, [16, 16]).length).toBe(1);
  });
});
