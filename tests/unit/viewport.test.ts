import { describe, expect, it } from "vitest";
import display from "../../content/balance/display.json";
import { fitLetterbox, isPortrait } from "../../src/Client/viewport.ts";

const design = { width: display.internalWidth, height: display.internalHeight };

describe("fitLetterbox", () => {
  it("ajusta por alto en una ventana más ancha que 16:9", () => {
    const f = fitLetterbox({ width: 2000, height: 720 }, design);
    expect(f.height).toBe(720);
    expect(f.width).toBe(1280);
    expect(f.offsetX).toBe(360);
    expect(f.offsetY).toBe(0);
  });
  it("ajusta por ancho en una ventana más estrecha que 16:9", () => {
    const f = fitLetterbox({ width: 1280, height: 1000 }, design);
    expect(f.width).toBe(1280);
    expect(f.height).toBe(720);
    expect(f.offsetY).toBe(140);
  });
  it("conserva 16:9 y nunca desborda", () => {
    for (const [w, h] of [[844, 390], [915, 412], [1920, 1080], [333, 777], [0, 0]] as const) {
      const f = fitLetterbox({ width: w, height: h }, design);
      expect(f.width).toBeLessThanOrEqual(w + 1e-9);
      expect(f.height).toBeLessThanOrEqual(h + 1e-9);
      if (f.width > 0) expect(f.width / f.height).toBeCloseTo(16 / 9, 9);
    }
  });
});

describe("isPortrait", () => {
  it("detecta vertical", () => {
    expect(isPortrait({ width: 390, height: 844 })).toBe(true);
    expect(isPortrait({ width: 844, height: 390 })).toBe(false);
  });
});
