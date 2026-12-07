import { describe, expect, it } from "vitest";
import cameraJson from "../../../content/balance/camera.json";
import display from "../../../content/balance/display.json";
import { advance } from "../../../src/Client/loop.ts";
import { fitPhysical } from "../../../src/Client/viewport.ts";
import { worldRects } from "../../../src/Client/worldRect.ts";
import { initDemo, stepDemo, type DemoContext } from "../../../src/Game/Presentation/demo.ts";

/** Regla de R-01 sobre px físicos + rectángulo del render (640×360) dentro del búfer. */
const rects = (w: number, h: number) => {
  const fit = fitPhysical(w, h, display);
  return { fit, ...worldRects(fit, display) };
};

describe("worldRects (regla de escala de R-01, render a 640×360)", () => {
  it("16:9 a ×2 exacta: el render llena el búfer", () => {
    const { fit, main, integer } = rects(1280, 720);
    expect(fit).toMatchObject({ scale: 2, integer: true, bufferWidth: 1280, bufferHeight: 720, offsetX: 0, offsetY: 0 });
    expect(main).toEqual({ x: 0, y: 0, w: 1280, h: 720, scale: 2 });
    expect(integer).toBe(main);
  });
  it("iPhone 2532×1170: K = 3,25 pierde 7,7 % → ×3; ancho lógico 800 y el render centrado en él", () => {
    const { fit, main } = rects(2532, 1170);
    expect(fit).toMatchObject({ scale: 3, integer: true, logicalWidth: 800, bufferWidth: 2400, bufferHeight: 1080 });
    expect(main).toEqual({ x: 240, y: 0, w: 1920, h: 1080, scale: 3 });
    // En la página cae donde lo ponía el letterbox del puente: centrado en el área.
    expect(fit.offsetX + main.x).toBe(Math.floor((2532 - 1920) / 2));
    expect(fit.offsetY + main.y).toBe(Math.floor((1170 - 1080) / 2));
  });
  it("Android con barra 2400×900: ×2,5 fraccionario; calidad baja a ×2 entera", () => {
    const { fit, main, integer } = rects(2400, 900);
    expect(fit.integer).toBe(false);
    expect(fit.scale).toBeCloseTo(2.5, 9);
    expect(main).toMatchObject({ w: 1600, h: 900, y: 0 });
    expect(integer).toEqual({ x: Math.floor((fit.bufferWidth - 1280) / 2), y: Math.floor((900 - 720) / 2), w: 1280, h: 720, scale: 2 });
  });
  it("por debajo de ×1 el rectángulo entero es el normal", () => {
    const { main, integer } = rects(500, 300);
    expect(main.scale).toBeLessThan(1);
    expect(integer).toBe(main);
  });
  it("centra y nunca desborda el búfer", () => {
    for (const [w, h] of [[2400, 1080], [1366, 768], [700, 300], [3000, 2000], [0, 0]] as const) {
      const { fit, main, integer } = rects(w, h);
      for (const r of [main, integer]) {
        expect(r.x).toBeGreaterThanOrEqual(0);
        expect(r.y).toBeGreaterThanOrEqual(0);
        expect(r.x + r.w).toBeLessThanOrEqual(fit.bufferWidth);
        expect(r.y + r.h).toBeLessThanOrEqual(fit.bufferHeight);
      }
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
    view: { width: display.minLogicalWidth, height: display.logicalHeight },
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
