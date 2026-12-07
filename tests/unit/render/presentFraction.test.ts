// ES-103 / MV-6 / AC-09: con escala entera la fracción de cámara cae en píxeles físicos enteros.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isIntegerScale, presentFraction, snapFraction } from "../../../src/Render/presentFraction.ts";

describe("presentFraction (AC-09)", () => {
  it("escala entera: la fracción es múltiplo de 1/k y se presenta por vecino más cercano", () => {
    for (const k of [1, 2, 3, 4]) {
      for (let f = -0.5; f < 0.5; f += 0.013) {
        const r = presentFraction(f, -f, k);
        expect(r.nearest).toBe(true);
        for (const v of [r.fracX, r.fracY]) {
          expect(Math.abs(v * k - Math.round(v * k))).toBeLessThan(1e-9);
          // El error de redondeo nunca pasa de medio píxel físico.
        }
        expect(Math.abs(r.fracX - f)).toBeLessThanOrEqual(0.5 / k + 1e-9);
      }
    }
  });

  it("los casos medidos por los críticos: fracY 0,4 a ×2 y ±1/3 a ×3", () => {
    expect(snapFraction(0.4, 2)).toBe(0.5);
    expect(snapFraction(-0.4, 2)).toBe(-0.5);
    expect(snapFraction(0.2, 2)).toBe(0);
    expect(snapFraction(1 / 3, 3)).toBeCloseTo(1 / 3, 12);
    expect(Object.is(snapFraction(-0.1, 2), -0)).toBe(false);
  });

  it("con escala 1 no hay desplazamiento subpíxel: la fracción se redondea a 0 o ±1", () => {
    for (const f of [-0.49, -0.2, 0, 0.2, 0.49]) expect(presentFraction(f, f, 1).fracX).toBe(Math.round(f) + 0);
  });

  it("escala fraccionaria: se conserva la fracción (sharp-bilinear)", () => {
    expect(isIntegerScale(2.4)).toBe(false);
    expect(presentFraction(0.3, -0.2, 2.4)).toEqual({ fracX: 0.3, fracY: -0.2, nearest: false });
    expect(isIntegerScale(3 + 1e-9)).toBe(true);
    expect(isIntegerScale(0.75)).toBe(false);
  });

  it("ES-104: el canvas se reescala por vecino más cercano en el compositor", () => {
    // Desde R-01 el canvas del juego es #world y su estilo vive en src/Client/styles.css.
    const css = readFileSync("src/Client/styles.css", "utf8");
    expect(css).toMatch(/#world\s*\{[^}]*image-rendering:\s*pixelated/);
  });
});
