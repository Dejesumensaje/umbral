import { describe, expect, it } from "vitest";
import danielAtlas from "../../../assets/atlas/daniel.json";
import display from "../../../content/balance/display.json";
import playerJson from "../../../content/balance/player.json";
import rigJson from "../../../content/balance/animacion-daniel.json";
import { cyclePhase, cyclePxFor, cyclePxFromCadence, danielFrame, danielFrameNames, walkFrameIndex, type DanielAnimParams } from "../../../src/Game/Presentation/danielAnim.ts";
import { pose, rigBounds, walkPhase, type RigParams } from "../../../src/Game/Presentation/rig.ts";
import { samplePath } from "../../../src/Game/Presentation/scriptedPath.ts";

const rig = rigJson.rigSustituto as unknown as RigParams;
const speedPxPerS = playerJson.speedTilesPerSecond * display.tileSize;
/** Avance por ciclo derivado de la cadencia, como lo monta app.ts. */
const cyclePx = cyclePxFromCadence(speedPxPerS, rigJson.cadenceStepsPerS);
const animJson = { ...rigJson, cyclePx } as unknown as DanielAnimParams;
/** Sin `startCell`: la celda del ciclo es la de la fase (tests de selección de celda). */
const anim: DanielAnimParams = { ...animJson, startCell: {} };
const [sw, sh] = rigJson.spriteSize as [number, number];
const [ax, ay] = rigJson.anchor as [number, number];

describe("scriptedPath", () => {
  const spec = { waypoints: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 50 }], speedPxPerS: 50, pauseS: 0.5, loop: false };
  it("es determinista y sigue los tramos", () => {
    expect(samplePath(spec, 1)).toMatchObject({ x: 50, y: 0, facing: "E", moving: true });
    expect(samplePath(spec, 2.2)).toMatchObject({ x: 100, y: 0, moving: false });
    expect(samplePath(spec, 3)).toMatchObject({ x: 100, y: 25, facing: "S", moving: true });
    expect(samplePath(spec, 99)).toMatchObject({ x: 100, y: 50, moving: false, distance: 0 });
  });
  it("la distancia se cuenta desde la última parada: al arrancar, fase 0", () => {
    // Primer tramo: 2 s andando + 0,5 s de pausa. El segundo arranca en t = 2,5 con distancia 0.
    expect(samplePath(spec, 1).distance).toBeCloseTo(50, 9);
    expect(samplePath(spec, 2.2).distance).toBe(0);
    expect(samplePath(spec, 2.5).distance).toBeCloseTo(0, 9);
    expect(samplePath(spec, 2.6).distance).toBeCloseTo(5, 9);
    expect(danielFrame("S", true, samplePath(spec, 2.5).distance, false, anim).index).toBe(0);
  });
  it("sin pausas no hay paradas y la distancia se acumula (también entre vueltas)", () => {
    const l = { ...spec, pauseS: 0, loop: true };
    const lap = 100 + 50 + Math.hypot(100, 50);
    expect(samplePath(l, 2.5).distance).toBeCloseTo(125, 9);
    expect(samplePath(l, lap / 50 + 1).distance).toBeCloseTo(lap + 50, 6);
  });
  it("en bucle vuelve al inicio", () => {
    const l = { ...spec, loop: true };
    const total = (100 + 50 + Math.hypot(100, 50)) / 50 + 3 * 0.5;
    expect(samplePath(l, total + 1).x).toBeCloseTo(samplePath(l, 1).x, 6);
  });
});

describe("Daniel desde el atlas", () => {
  const frames = new Set(Object.keys(danielAtlas.frames));
  const has = (n: string): boolean => frames.has(n);
  const names = danielFrameNames(anim);

  it("todas las celdas obligatorias existen en el atlas real; las opcionales, todas o ninguna por dirección", () => {
    expect(names.obligatorias.filter((n) => !has(n))).toEqual([]);
    // Lo que el atlas real traiga de las opcionales se usa; lo que no, cae a la reserva.
    for (const facing of ["N", "E", "S", "W"] as const) {
      for (const moving of [true, false]) {
        for (const lamp of [true, false]) {
          for (let i = 0; i < 8; i++) {
            const f = danielFrame(facing, moving, (i * cyclePx) / 8 + 0.01, lamp, anim, has);
            expect(has(f.name), `${facing} ${moving} ${lamp} ${i} → ${f.name}`).toBe(true);
          }
        }
      }
    }
  });
  it("el ancla de datos coincide con la del atlas", () => {
    const f = danielAtlas.frames.daniel_reposo_s;
    expect(Math.round(f.anchor.x * f.sourceSize.w)).toBe(rigJson.anchor[0]);
    expect(Math.round(f.anchor.y * f.sourceSize.h)).toBe(rigJson.anchor[1]);
  });
  it("8 celdas por ciclo: la celda sale de la distancia, no del tiempo", () => {
    const step = cyclePx / rigJson.framesPerCycle;
    for (let i = 0; i < 16; i++) expect(walkFrameIndex(i * step + 0.01, anim)).toBe(i % 8);
    expect(cyclePhase(cyclePx, cyclePx)).toBe(0);
    expect(danielFrame("E", true, 3 * step + 0.1, false, anim)).toEqual({ name: "daniel_caminar_e_3", flipX: false, index: 3 });
  });
  it("cyclePx = 2 · velocidad / cadencia, igual en todas las direcciones (una sola cadencia)", () => {
    expect(cyclePxFromCadence(128, 2)).toBe(128);
    expect(cyclePxFromCadence(80, 4)).toBe(40);
    expect(() => cyclePxFromCadence(128, 0)).toThrow();
    expect(() => cyclePxFromCadence(0, 2)).toThrow();
    expect(cyclePx).toBeCloseTo((2 * speedPxPerS) / rigJson.cadenceStepsPerS, 9);
    expect("cyclePx" in rigJson || "cyclePxBy" in rigJson).toBe(false);
    for (const f of ["N", "E", "S", "W"] as const) for (const lamp of [false, true]) expect(cyclePxFor(f, lamp, anim)).toBe(cyclePx);
    // Un valor propio por dirección sigue siendo posible si un día se pone.
    const propio = { ...anim, cyclePxBy: { walkLamp: { E: 42 } } };
    expect(cyclePxFor("E", true, propio)).toBe(42);
    expect(cyclePxFor("E", false, propio)).toBe(cyclePx);
  });
  it("MV-103: al arrancar al E y al O el ciclo empieza en la celda de paso (startCell 2); N y S en 0", () => {
    expect(animJson.startCell).toEqual({ E: 2, W: 2 });
    expect(danielFrame("E", true, 0, false, animJson).name).toBe("daniel_caminar_e_2");
    expect(danielFrame("W", true, 0, false, animJson)).toMatchObject({ name: "daniel_caminar_e_2", flipX: true });
    expect(danielFrame("E", true, 0, true, animJson).name).toBe("daniel_caminar_lampara_e_2");
    expect(danielFrame("N", true, 0, false, animJson).index).toBe(0);
    expect(danielFrame("S", true, 0, false, animJson).index).toBe(0);
    // El ciclo sigue completo y en orden desde la celda de arranque.
    const step = animJson.cyclePx / animJson.framesPerCycle;
    for (let i = 0; i < 16; i++) expect(danielFrame("E", true, i * step + 0.01, false, animJson).index).toBe((i + 2) % 8);
  });
  it("velocidad de Daniel: 4 tiles/s de player.json (decisión de Mario, MV-3 cerrada)", () => {
    expect(playerJson.speedTilesPerSecond).toBe(4);
    expect(speedPxPerS).toBe(4 * display.tileSize);
    expect("walkSpeedPxPerS" in rigJson).toBe(false);
  });
  it("oeste = este en espejo; reposo con y sin lámpara", () => {
    expect(danielFrame("W", true, 0, false, anim)).toMatchObject({ name: "daniel_caminar_e_0", flipX: true });
    expect(danielFrame("S", false, 99, false, anim)).toMatchObject({ name: "daniel_reposo_s", index: -1 });
    expect(danielFrame("W", false, 0, true, anim)).toMatchObject({ name: "daniel_lampara_o", flipX: false });
    expect(danielFrame("E", false, 0, false, anim)).toMatchObject({ name: "daniel_reposo_e", flipX: false });
    expect(danielFrame("W", false, 0, false, anim)).toMatchObject({ name: "daniel_reposo_e", flipX: true });
  });
  it("caminar con lámpara usa sus celdas cuando el atlas las trae", () => {
    expect(danielFrame("E", true, 0, true, anim)).toEqual({ name: "daniel_caminar_lampara_e_0", flipX: false, index: 0 });
    expect(danielFrame("W", true, 0, true, anim)).toMatchObject({ name: "daniel_caminar_lampara_e_0", flipX: true });
    expect(danielFrame("S", true, 0, true, anim).name).toBe("daniel_caminar_lampara_s_0");
    expect(danielFrame("N", true, 0, true, anim).name).toBe("daniel_caminar_lampara_n_0");
    expect(danielFrame("E", true, 0, false, anim).name).toBe("daniel_caminar_e_0");
  });
  it("con el atlas real de la ronda 2 usa las celdas nuevas en todas las direcciones (ninguna reserva)", () => {
    // MV-4 y MV-5: el kit fusionado trae caminar con lámpara y reposo lateral; si una sola
    // celda faltara, danielFrame caería en silencio a la reserva y este test lo detecta.
    expect(names.opcionales.filter((n) => !has(n))).toEqual([]);
    for (const facing of ["N", "E", "S", "W"] as const) {
      const lampTpl = anim.frames.walkLamp?.[facing] ?? "";
      for (let i = 0; i < anim.framesPerCycle; i++) {
        const d = (i * cyclePxFor(facing, true, anim)) / anim.framesPerCycle + 0.01;
        expect(danielFrame(facing, true, d, true, anim, has).name).toBe(lampTpl.replace("{i}", String(i)));
      }
      expect(danielFrame(facing, false, 0, false, anim, has).name).toBe(anim.frames.idle[facing]);
    }
    expect(danielFrame("E", false, 0, false, anim, has).name).toBe("daniel_reposo_e");
    expect(danielFrame("W", false, 0, false, anim, has)).toMatchObject({ name: "daniel_reposo_e", flipX: true });
  });

  it("con el atlas anterior (sin celdas nuevas) cae a caminar sin lámpara y al reposo de reserva", () => {
    const viejo = (n: string): boolean => !n.includes("caminar_lampara") && n !== "daniel_reposo_e";
    expect(danielFrame("E", true, 0, true, anim, viejo).name).toBe("daniel_caminar_e_0");
    expect(danielFrame("E", false, 0, false, anim, viejo).name).toBe("daniel_caminar_e_3");
    expect(danielFrame("W", false, 0, false, anim, viejo)).toMatchObject({ name: "daniel_caminar_e_3", flipX: true });
    // Si falta una sola celda del ciclo con lámpara, no se mezcla: se usa el ciclo sin lámpara entero.
    const incompleto = (n: string): boolean => n !== "daniel_caminar_lampara_s_5";
    expect(danielFrame("S", true, 0, true, anim, incompleto).name).toBe("daniel_caminar_s_0");
    expect(names.opcionales).toContain("daniel_reposo_e");
    expect(names.opcionales).toContain("daniel_caminar_lampara_n_7");
    expect(names.obligatorias).toContain("daniel_caminar_e_3");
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
