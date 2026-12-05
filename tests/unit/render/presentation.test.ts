import { describe, expect, it } from "vitest";
import danielAtlas from "../../../assets/atlas/daniel.json";
import rigJson from "../../../content/balance/animacion-daniel.json";
import { cyclePhase, danielFrame, danielFrameNames, walkFrameIndex, type DanielAnimParams } from "../../../src/Game/Presentation/danielAnim.ts";
import { pose, rigBounds, walkPhase, type RigParams } from "../../../src/Game/Presentation/rig.ts";
import { samplePath } from "../../../src/Game/Presentation/scriptedPath.ts";

const rig = rigJson.rigSustituto as unknown as RigParams;
const anim = rigJson as unknown as DanielAnimParams;
const [sw, sh] = rigJson.spriteSize as [number, number];
const [ax, ay] = rigJson.anchor as [number, number];

describe("scriptedPath", () => {
  const spec = { waypoints: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 50 }], speedPxPerS: 50, pauseS: 0.5, loop: false };
  it("es determinista y sigue los tramos", () => {
    expect(samplePath(spec, 1)).toMatchObject({ x: 50, y: 0, facing: "E", moving: true });
    expect(samplePath(spec, 2.2)).toMatchObject({ x: 100, y: 0, moving: false });
    expect(samplePath(spec, 3)).toMatchObject({ x: 100, y: 25, facing: "S", moving: true });
    expect(samplePath(spec, 99)).toMatchObject({ x: 100, y: 50, moving: false, distance: 150 });
  });
  it("en bucle vuelve al inicio", () => {
    const l = { ...spec, loop: true };
    const total = (100 + 50 + Math.hypot(100, 50)) / 50 + 3 * 0.5;
    expect(samplePath(l, total + 1).x).toBeCloseTo(samplePath(l, 1).x, 6);
  });
});

describe("Daniel desde el atlas", () => {
  it("todas las celdas que puede pedir la animación existen en el atlas", () => {
    const frames = new Set(Object.keys(danielAtlas.frames));
    expect(danielFrameNames(anim).filter((n) => !frames.has(n))).toEqual([]);
  });
  it("el ancla de datos coincide con la del atlas", () => {
    const f = danielAtlas.frames.daniel_reposo_s;
    expect(Math.round(f.anchor.x * f.sourceSize.w)).toBe(rigJson.anchor[0]);
    expect(Math.round(f.anchor.y * f.sourceSize.h)).toBe(rigJson.anchor[1]);
  });
  it("8 celdas por ciclo de 47 px: la celda sale de la distancia, no del tiempo", () => {
    const step = rigJson.cyclePx / rigJson.framesPerCycle;
    for (let i = 0; i < 16; i++) expect(walkFrameIndex(i * step + 0.01, anim)).toBe(i % 8);
    expect(cyclePhase(rigJson.cyclePx, rigJson.cyclePx)).toBe(0);
    expect(danielFrame("E", true, 3 * step + 0.1, false, anim)).toEqual({ name: "daniel_caminar_e_3", flipX: false, index: 3 });
  });
  it("oeste = este en espejo; reposo con y sin lámpara", () => {
    expect(danielFrame("W", true, 0, false, anim)).toMatchObject({ name: "daniel_caminar_e_0", flipX: true });
    expect(danielFrame("S", false, 99, false, anim)).toMatchObject({ name: "daniel_reposo_s", index: -1 });
    expect(danielFrame("W", false, 0, true, anim)).toMatchObject({ name: "daniel_lampara_o", flipX: false });
    // Hueco del kit: reposo lateral sin lámpara = celda 3 de caminar.
    expect(danielFrame("E", false, 0, false, anim).name).toBe("daniel_caminar_e_3");
  });
});

describe("rig sustituto de Daniel (sólo si el atlas no carga)", () => {
  for (const facing of ["N", "E", "S", "W"] as const) {
    it(`${facing}: cabe en ${sw}×${sh} con ancla (${ax}, ${ay}) en todas las fases`, () => {
      for (let i = 0; i < 16; i++) {
        const parts = pose({ phase: i / 16, facing, moving: true, timeS: i * 0.1, lampOn: true }, rig);
        const b = rigBounds(parts);
        // +1 por el contorno.
        expect(b.minX - 1).toBeGreaterThanOrEqual(-ax);
        expect(b.maxX + 1).toBeLessThanOrEqual(sw - ax);
        expect(b.minY - 1).toBeGreaterThanOrEqual(-ay);
        expect(b.maxY + 1).toBeLessThanOrEqual(sh - ay);
        expect(parts.every((q) => q.w > 0 && q.h > 0 && [q.x, q.y, q.w, q.h].every(Number.isInteger))).toBe(true);
      }
    });
  }
  it("las piernas alternan al caminar y la mochila se ve de espaldas", () => {
    const a = pose({ phase: 0.25, facing: "S", moving: true, timeS: 0, lampOn: false }, rig);
    const b = pose({ phase: 0.75, facing: "S", moving: true, timeS: 0, lampOn: false }, rig);
    const h = (ps: typeof a, id: string): number => ps.find((q) => q.id === id)?.h ?? -1;
    expect(h(a, "pierna-izq")).toBeLessThan(h(a, "pierna-der"));
    expect(h(b, "pierna-izq")).toBeGreaterThan(h(b, "pierna-der"));
    expect(pose({ phase: 0, facing: "N", moving: false, timeS: 0, lampOn: false }, rig).some((q) => q.id === "mochila")).toBe(true);
  });
  it("la lente sólo es emisiva con la lámpara encendida", () => {
    const on = pose({ phase: 0, facing: "S", moving: false, timeS: 0, lampOn: true }, rig).find((q) => q.id === "lente");
    const off = pose({ phase: 0, facing: "S", moving: false, timeS: 0, lampOn: false }, rig).find((q) => q.id === "lente");
    expect(on?.emissive).toBe(true);
    expect(off?.emissive).toBe(false);
  });
  it("walkPhase está en [0, 1)", () => {
    for (const d of [0, 1, 27.9, 28, 1000.5]) {
      const ph = walkPhase(d, rig);
      expect(ph).toBeGreaterThanOrEqual(0);
      expect(ph).toBeLessThan(1);
    }
  });
});
