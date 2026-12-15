import { describe, expect, it } from "vitest";
import cameraJson from "../../../content/balance/camera.json";
import { cameraAt, cameraStep, splitCamera } from "../../../src/Game/Presentation/camera.ts";

const view = { width: 640, height: 360 };
const room = { width: 768, height: 448 };
const DT = 1 / 60;

describe("cámara (AC-02)", () => {
  it("nunca muestra el exterior de la sala", () => {
    let prev = { x: 16, y: 16 };
    let s = cameraAt(prev.x, prev.y, view, room);
    for (let i = 0; i < 2000; i++) {
      const t = i * DT;
      const target = { x: 384 + 380 * Math.sin(t * 1.3), y: 224 + 220 * Math.cos(t * 0.9) };
      s = cameraStep(s, prev, target, DT, cameraJson, view, room);
      prev = target;
      const c = splitCamera(s, view);
      expect(c.intX + c.fracX).toBeGreaterThanOrEqual(-1e-9);
      expect(c.intY + c.fracY).toBeGreaterThanOrEqual(-1e-9);
      expect(c.intX + c.fracX + view.width).toBeLessThanOrEqual(room.width + 1e-9);
      expect(c.intY + c.fracY + view.height).toBeLessThanOrEqual(room.height + 1e-9);
    }
  });

  it("converge al jugador en reposo y el retraso es entero", () => {
    let prev = { x: 300, y: 200 };
    let s = cameraAt(300, 200, view, room);
    const target = { x: 400.25, y: 230.5 };
    for (let i = 0; i < 600; i++) {
      s = cameraStep(s, prev, target, DT, cameraJson, view, room);
      prev = target;
      expect(Number.isInteger(s.x - target.x)).toBe(true);
    }
    expect(s.x).toBe(target.x);
    expect(s.y).toBe(target.y);
  });

  it("sigue con retraso acotado", () => {
    let prev = { x: 300, y: 200 };
    let s = cameraAt(300, 200, view, room);
    const target = { x: 420, y: 200 };
    s = cameraStep(s, prev, target, DT, cameraJson, view, room);
    expect(Math.abs(s.x - target.x)).toBeLessThanOrEqual(cameraJson.maxLagPx);
    expect(s.x).toBeLessThan(target.x);
  });

  it("centra la sala si es más pequeña que el encuadre", () => {
    const s = cameraAt(10, 10, view, { width: 320, height: 200 });
    expect(s.x).toBe(160);
    expect(s.y).toBe(100);
  });

  it("splitCamera: fracción en [-0.5, 0.5)", () => {
    for (const x of [320, 320.49, 320.5, 320.51, 400.999]) {
      const c = splitCamera({ x, y: 180, lagX: 0, lagY: 0 }, view);
      expect(c.fracX).toBeGreaterThanOrEqual(-0.5);
      expect(c.fracX).toBeLessThan(0.5);
      expect(c.intX + c.fracX).toBeCloseTo(x - 320, 9);
    }
  });
});
