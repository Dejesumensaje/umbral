import { describe, expect, it } from "vitest";
import { addOutline, removeIslands } from "../../../scripts/assets/lib/clean.ts";
import { finalizeAlpha, removeBackground, removeMagenta } from "../../../scripts/assets/lib/alpha.ts";
import { hexToRgb, oklabToSrgb, Palette, relLuminance, rgbToHex, srgbToOklab } from "../../../scripts/assets/lib/color.ts";
import { estimatePixelSize } from "../../../scripts/assets/lib/grid.ts";
import { loadPaletteFile, paletteFromFile } from "../../../scripts/assets/lib/palette.ts";
import { quantizeToPalette, reduceVote } from "../../../scripts/assets/lib/reduce.ts";
import { getPx, newImg, setPx } from "../../../scripts/assets/lib/types.ts";
import { rng, solid, upscale } from "./helpers.ts";

describe("OKLab", () => {
  it("blanco y negro", () => {
    expect(srgbToOklab(255, 255, 255)[0]).toBeCloseTo(1, 3);
    expect(srgbToOklab(0, 0, 0)[0]).toBeCloseTo(0, 5);
  });
  it("ida y vuelta sRGB -> OKLab -> sRGB", () => {
    for (const c of [[11, 13, 18], [200, 50, 60], [63, 191, 127], [230, 226, 216]] as [number, number, number][]) {
      const [L, a, b] = srgbToOklab(...c);
      expect(oklabToSrgb(L, a, b)).toEqual([...c]);
    }
  });
  it("hex y luminancia", () => {
    expect(hexToRgb("#0B0D12")).toEqual([11, 13, 18]);
    expect(rgbToHex(11, 13, 18)).toBe("#0B0D12");
    expect(relLuminance(255, 255, 255)).toBeCloseTo(1, 5);
  });
});

describe("color más cercano", () => {
  const p = new Palette([[0, 0, 0], [255, 255, 255], [200, 50, 60]]);
  it("elige el más próximo", () => {
    expect(p.nearest(10, 10, 10)).toEqual([0, 0, 0]);
    expect(p.nearest(250, 240, 245)).toEqual([255, 255, 255]);
    expect(p.nearest(190, 60, 70)).toEqual([200, 50, 60]);
  });
  it("has() sólo acepta exactos", () => {
    expect(p.has(0, 0, 0)).toBe(true);
    expect(p.has(1, 0, 0)).toBe(false);
  });
  it("assets/palette.json se transcribe completo y sin ids repetidos", () => {
    const f = loadPaletteFile("assets/palette.json");
    expect(new Set(f.colores.map((c) => c.id)).size).toBe(f.colores.length);
    for (const c of f.colores) expect(c.hex).toMatch(/^#[0-9A-F]{6}$/);
    expect(f.colores.find((c) => c.id === "N0")?.hex).toBe("#0B0D12");
    expect(f.colores.find((c) => c.id === "W4")?.grupo).toBe("reservado");
    const pal = paletteFromFile(f);
    expect(pal.has(...hexToRgb("#0B0D12"))).toBe(true);
    expect(pal.has(...hexToRgb("#F3A11C"))).toBe(false); // lámpara: sólo motor
    expect(pal.has(...hexToRgb("#C24E4D"))).toBe(false); // descartado (VS-07)
  });
});

describe("reduceVote (cuantizar y votar)", () => {
  const pal = new Palette([[0, 0, 0], [255, 255, 255]]);
  it("gana el color mayoritario del 60 % central y nunca se promedia", () => {
    // Celda 10×10: borde (fuera del 60 % central) en blanco; centro negro con unos píxeles blancos.
    const img = solid(10, 10, [255, 255, 255]);
    for (let y = 2; y < 8; y++) for (let x = 2; x < 8; x++) setPx(img, x, y, 0, 0, 0, 255);
    setPx(img, 4, 4, 255, 255, 255, 255);
    const out = reduceVote(img, 1, 1, pal);
    expect(getPx(out, 0, 0)).toEqual([0, 0, 0, 255]);
  });
  it("la salida sólo contiene colores de la paleta", () => {
    const r = rng(7);
    const img = newImg(32, 32);
    for (let i = 0; i < 32 * 32; i++) {
      const v = Math.floor(r() * 256);
      img.data.set([v, v, v, 255], i * 4);
    }
    const out = reduceVote(img, 8, 8, pal);
    for (let i = 0; i < 64; i++) expect(pal.has(out.data[i * 4] ?? 0, out.data[i * 4 + 1] ?? 0, out.data[i * 4 + 2] ?? 0)).toBe(true);
  });
  it("celdas transparentes siguen transparentes", () => {
    const out = reduceVote(solid(8, 8, [9, 9, 9], 0), 2, 2, pal);
    expect(out.data.every((v) => v === 0)).toBe(true);
  });
  it("reduce una réplica ×4 a su original exacto", () => {
    const base = newImg(8, 8);
    const r = rng(3);
    for (let i = 0; i < 64; i++) base.data.set(r() > 0.5 ? [255, 255, 255, 255] : [0, 0, 0, 255], i * 4);
    expect(reduceVote(upscale(base, 4), 8, 8, pal).data).toEqual(base.data);
  });
  it("quantizeToPalette lleva todo a la paleta sin tramado", () => {
    const q = quantizeToPalette(solid(2, 2, [200, 200, 200]), pal);
    expect(getPx(q, 1, 1)).toEqual([255, 255, 255, 255]);
  });
});

describe("alfa y limpieza", () => {
  it("elimina el fondo por relleno desde las esquinas pero respeta islas interiores del mismo color", () => {
    const img = solid(9, 9, [10, 200, 10]);
    // anillo rojo cerrado que encierra un hueco verde del color del fondo
    for (let y = 2; y <= 6; y++) for (let x = 2; x <= 6; x++) setPx(img, x, y, 200, 0, 0, 255);
    setPx(img, 4, 4, 10, 200, 10, 255);
    const out = removeBackground(img, { tolerancia: 10 });
    expect(getPx(out, 0, 0)[3]).toBe(0);
    expect(getPx(out, 8, 8)[3]).toBe(0);
    expect(getPx(out, 3, 3)[3]).toBe(255);
    expect(getPx(out, 4, 4)[3]).toBe(255); // hueco interior conservado
  });
  it("la clave de croma magenta quita también huecos cerrados y sombras magenta, y respeta rojos y violetas", () => {
    const img = solid(9, 9, [255, 0, 255]);
    for (let y = 2; y <= 6; y++) for (let x = 2; x <= 6; x++) setPx(img, x, y, 90, 26, 34, 255); // rojo oscuro (R1)
    setPx(img, 4, 4, 255, 0, 255, 255); // hueco cerrado
    setPx(img, 3, 3, 190, 0, 190, 255); // sombra magenta
    setPx(img, 5, 5, 107, 90, 134, 255); // violeta de la Sombra (S2)
    const out = removeMagenta(img);
    expect(getPx(out, 0, 0)[3]).toBe(0);
    expect(getPx(out, 4, 4)[3]).toBe(0);
    expect(getPx(out, 3, 3)[3]).toBe(0);
    expect(getPx(out, 2, 2)[3]).toBe(255);
    expect(getPx(out, 5, 5)[3]).toBe(255);
  });
  it("la tolerancia es configurable", () => {
    const img = solid(4, 4, [100, 100, 100]);
    setPx(img, 1, 1, 110, 100, 100, 255);
    expect(getPx(removeBackground(img, { tolerancia: 5 }), 1, 1)[3]).toBe(255);
    expect(getPx(removeBackground(img, { tolerancia: 20 }), 1, 1)[3]).toBe(0);
  });
  it("finalizeAlpha deja alfa en {0,255} y RGB a cero en transparentes", () => {
    const img = newImg(3, 1);
    img.data.set([50, 60, 70, 10, 50, 60, 70, 200, 1, 2, 3, 128]);
    const o = finalizeAlpha(img);
    expect([...o.data]).toEqual([0, 0, 0, 0, 50, 60, 70, 255, 1, 2, 3, 255]);
  });
  it("quita píxeles huérfanos e islas mínimas", () => {
    const img = newImg(8, 8);
    for (let y = 2; y < 5; y++) for (let x = 2; x < 5; x++) setPx(img, x, y, 1, 2, 3, 255);
    setPx(img, 7, 7, 1, 2, 3, 255);
    const o = removeIslands(img, 1);
    expect(getPx(o, 7, 7)[3]).toBe(0);
    expect(getPx(o, 3, 3)[3]).toBe(255);
    expect(getPx(removeIslands(img, 9), 3, 3)[3]).toBe(0);
  });
  it("contorno exterior de 1 px", () => {
    const img = newImg(5, 5);
    setPx(img, 2, 2, 9, 9, 9, 255);
    const o = addOutline(img, [1, 1, 1]);
    expect(getPx(o, 2, 1)).toEqual([1, 1, 1, 255]);
    expect(getPx(o, 1, 1)[3]).toBe(0); // diagonal: sin contorno
    expect(getPx(o, 2, 2)).toEqual([9, 9, 9, 255]);
  });
});

describe("estimación de tamaño de píxel", () => {
  it("recupera k de arte ampliado", () => {
    const r = rng(11);
    const base = newImg(24, 24);
    for (let i = 0; i < 24 * 24; i++) {
      const v = Math.floor(r() * 4) * 70;
      base.data.set([v, 255 - v, (v * 3) % 256, 255], i * 4);
    }
    for (const k of [3, 4, 6]) expect(estimatePixelSize(upscale(base, k)).k).toBe(k);
  });
  it("admite override manual", () => {
    expect(estimatePixelSize(solid(8, 8, [1, 1, 1]), { override: 5 }).k).toBe(5);
  });
});
