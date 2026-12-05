import { describe, expect, it } from "vitest";
import cameraJson from "../../../content/balance/camera.json";
import display from "../../../content/balance/display.json";
import { advance } from "../../../src/Client/loop.ts";
import { fitPixel } from "../../../src/Client/viewport.ts";
import { initDemo, stepDemo, type DemoContext } from "../../../src/Game/Presentation/demo.ts";

const design = { width: display.internalWidth, height: display.internalHeight };

describe("fitPixel (visual-style §2)", () => {
  it("escala entera exacta", () => {
    expect(fitPixel({ width: 1280, height: 720 }, design, 0.08)).toMatchObject({ scale: 2, integer: true, w: 1280, h: 720, x: 0, y: 0 });
    expect(fitPixel({ width: 1920, height: 1080 }, design, 0.08)).toMatchObject({ scale: 3, integer: true });
  });
  it("iPhone 2532×1170: K = 3,25 pierde 7,7 % → ×3", () => {
    expect(fitPixel({ width: 2532, height: 1170 }, design, 0.08)).toMatchObject({ scale: 3, integer: true });
  });
  it("Android con barra 2400×900: ×2,5 fraccionario", () => {
    const f = fitPixel({ width: 2400, height: 900 }, design, 0.08);
    expect(f.integer).toBe(false);
    expect(f.scale).toBeCloseTo(2.5, 9);
    expect(f.h).toBe(900);
  });
  it("centra y nunca desborda", () => {
    for (const [w, h] of [[2400, 1080], [1366, 768], [700, 300], [3000, 2000]] as const) {
      const f = fitPixel({ width: w, height: h }, design, display.integerScaleMaxLoss);
      expect(f.x).toBeGreaterThanOrEqual(0);
      expect(f.y).toBeGreaterThanOrEqual(0);
      expect(f.x + f.w).toBeLessThanOrEqual(w);
      expect(f.y + f.h).toBeLessThanOrEqual(h);
    }
  });
});

describe("advance (paso fijo)", () => {
  it("acumula y da alpha en [0, 1)", () => {
    let acc = 0;
    let steps = 0;
    for (let i = 0; i < 100; i++) {
      const r = advance(acc, 1 / 144, 1 / 60, 0.25);
      acc = r.acc;
      steps += r.steps;
      expect(r.alpha).toBeGreaterThanOrEqual(0);
      expect(r.alpha).toBeLessThan(1);
    }
    expect(steps).toBe(Math.floor((100 / 144) * 60 + 1e-9));
  });
  it("limita los frames largos", () => {
    expect(advance(0, 5, 1 / 60, 0.25).steps).toBe(15);
  });
});

describe("demo (núcleo de la escena de muestra)", () => {
  const ctx: DemoContext = {
    path: { waypoints: [{ x: 100, y: 100 }, { x: 400, y: 100 }], speedPxPerS: 80, pauseS: 0, loop: true },
    camera: cameraJson,
    view: design,
    room: { width: 768, height: 448 },
    floors: 5,
  };
  it("procesa comandos y avanza el tiempo", () => {
    let s = initDemo({ x: 100, y: 100, facing: "S", moving: false, distance: 0 }, ctx, true);
    s = stepDemo(s, [{ type: "lamp.toggle" }, { type: "grade.next" }, { type: "light.toggle", id: "a" }], 1 / 60, ctx);
    expect(s.lampOn).toBe(true);
    expect(s.floorGrade).toBe(2);
    expect(s.lightsOff["a"]).toBe(true);
    expect(s.t).toBeCloseTo(1 / 60, 12);
    expect(s.player.moving).toBe(true);
    expect(s.player.facing).toBe("E");
  });
  it("sin recorrido, Daniel queda quieto", () => {
    let s = initDemo({ x: 100, y: 100, facing: "S", moving: false, distance: 0 }, ctx, false);
    for (let i = 0; i < 30; i++) s = stepDemo(s, [], 1 / 60, ctx);
    expect(s.player).toMatchObject({ x: 100, y: 100, moving: false });
  });
});
