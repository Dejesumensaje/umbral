// AC-101: el ajuste `Reducir parpadeo` y el veto llegan a la intensidad de luz que se dibuja.
// `roomLightIntensity` es la función que usa LightPass en las dos calidades; el test de App
// recorre el cableado step() → veto → frame() → intensidad sin GPU.
import { describe, expect, it } from "vitest";
import display from "../../../content/balance/display.json";
import light from "../../../content/balance/light.json";
import lobby from "../../../content/rooms/muestra-lobby.json";
import { App } from "../../../src/Client/app.ts";
import { parseRoom } from "../../../src/Game/Content/room.ts";
import { initDemo } from "../../../src/Game/Presentation/demo.ts";
import { DEFAULT_SETTINGS } from "../../../src/Game/Settings.ts";
import { flickerEpisodes, flickerIntensity, NO_FLICKER_VETO, reducedWindow, type FlickerParams, type FlickerVeto } from "../../../src/Game/Systems/flicker.ts";
import { roomLightIntensity, type LightIntensityFrame } from "../../../src/Render/lightIntensity.ts";

const p = light.flicker as unknown as FlickerParams;
const room = parseRoom(lobby, display.northWallBlockTiles);
const emergency = room.data.lights.find((l) => l.kind === "emergency")!;
const point = room.data.lights.find((l) => l.kind === "point")!;
const seed = emergency.flickerSeed ?? 0;
const ep = flickerEpisodes(seed, p, 0, 120)[0]!;
const w = reducedWindow(ep, Math.floor(ep.start / p.cycleS), p);
// Un instante en lo más hondo de la caída en cada modo.
const tLowNormal = (() => {
  for (let t = ep.start; t < ep.end; t += 1 / 240) if (flickerIntensity(t, seed, p, false) === p.lowIntensity) return t;
  throw new Error("sin apagón");
})();
const tLowReduced = (w.start + w.end) / 2;

const frame = (timeS: number, reduceFlicker: boolean, veto: FlickerVeto = NO_FLICKER_VETO, lightsOff: Record<string, boolean> = {}): LightIntensityFrame => ({ timeS, lightsOff, settings: { reduceFlicker }, flickerVeto: veto });

describe("roomLightIntensity (AC-101)", () => {
  it("sin Reducir parpadeo, la luz de emergencia se apaga a lowIntensity durante el episodio", () => {
    expect(roomLightIntensity(emergency, frame(tLowNormal, false), p)).toBeCloseTo(emergency.intensity * p.lowIntensity, 12);
  });

  it("con Reducir parpadeo, en el mismo instante no hay apagón: la caída es suave y poco profunda", () => {
    const v = roomLightIntensity(emergency, frame(tLowNormal, true), p);
    expect(v).toBeGreaterThanOrEqual(emergency.intensity * (p.baseIntensity - p.reduced.depth) - 1e-9);
    expect(roomLightIntensity(emergency, frame(tLowReduced, true), p)).toBeCloseTo(emergency.intensity * (p.baseIntensity - p.reduced.depth), 6);
  });

  it("con veto, la luz queda en su base en modo normal", () => {
    const veto: FlickerVeto = { active: true, holdUntil: ep.end, since: tLowNormal };
    expect(roomLightIntensity(emergency, frame(tLowNormal, false, veto), p)).toBe(emergency.intensity * p.baseIntensity);
  });

  it("con veto y Reducir parpadeo, parte de donde estaba y vuelve a la base por la rampa", () => {
    const veto: FlickerVeto = { active: true, holdUntil: w.end, since: tLowReduced };
    const at = (dt: number): number => roomLightIntensity(emergency, frame(tLowReduced + dt, true, veto), p);
    expect(at(0)).toBeCloseTo(emergency.intensity * (p.baseIntensity - p.reduced.depth), 6);
    expect(at(0.1)).toBeGreaterThan(at(0));
    expect(at(p.reduced.depth / p.reduced.vetoRampPerS + 1e-6)).toBe(emergency.intensity * p.baseIntensity);
  });

  it("las luces sin parpadeo no dependen de los ajustes ni del veto; una luz apagada da 0", () => {
    for (const r of [false, true]) expect(roomLightIntensity(point, frame(tLowNormal, r), p)).toBe(point.intensity);
    expect(roomLightIntensity(emergency, frame(tLowNormal, false, NO_FLICKER_VETO, { [emergency.id]: true }), p)).toBe(0);
  });
});

describe("App: step() → veto → frame() → intensidad (AC-101, sin GPU)", () => {
  /** App sin renderer: frame() y step() no tocan el pipeline. */
  function app(reduceFlicker: boolean, r: typeof room = room): App {
    const a = Object.create(App.prototype) as App;
    const T = display.tileSize;
    const view = { width: display.minLogicalWidth, height: display.logicalHeight };
    Object.assign(a, {
      room: r,
      ctx: { path: { waypoints: [{ x: 0, y: 0 }], speedPxPerS: 1, pauseS: 0, loop: false }, camera: { followRatePerS: 6, maxLagPx: 0 }, view, room: { width: room.width * T, height: room.height * T }, floors: 5 },
      settings: { ...DEFAULT_SETTINGS, reduceFlicker },
      flickerVeto: NO_FLICKER_VETO,
      flickerVetoRequested: false,
      pending: [],
      particles: null,
      particlesFloor: -1,
      particlesT: 0,
      selectedInteractable: null,
      flat: false,
    });
    a.curr = initDemo({ x: 12 * T, y: 4 * T, facing: "N", moving: false, distance: 0 }, a.ctx, false);
    a.prev = a.curr;
    return a;
  }
  const stepTo = (a: App, t: number): void => {
    while (a.curr.t + 1e-9 < t) a.step(1 / 60);
  };

  for (const reduce of [false, true]) {
    it(`reduceFlicker ${reduce}: el veto pedido llega a frame().flickerVeto y apaga el parpadeo que se dibuja`, () => {
      const a = app(reduce);
      const tLow = reduce ? tLowReduced : tLowNormal;
      stepTo(a, tLow - 0.05);
      // Sin veto: la luz que se dibuja varía.
      stepTo(a, tLow);
      const libre = roomLightIntensity(emergency, a.frame(1), p);
      expect(libre).toBeLessThan(emergency.intensity * p.baseIntensity - 0.1);
      // Se pide el veto (transición de sala): el frame lo lleva y la luz vuelve a la base.
      a.flickerVetoRequested = true;
      a.step(1 / 60);
      const f = a.frame(1);
      expect(f.flickerVeto.active).toBe(true);
      expect(f.settings.reduceFlicker).toBe(reduce);
      stepTo(a, a.curr.t + (reduce ? p.reduced.depth / p.reduced.vetoRampPerS + 0.05 : 0));
      expect(roomLightIntensity(emergency, a.frame(1), p)).toBe(emergency.intensity * p.baseIntensity);
    });
  }

  // AC-202: el `reduceFlicker` que App.step pasa a stepFlickerVeto es el del ajuste. Si llegara
  // `false`, el veto se calcularía con el episodio normal y se soltaría a mitad de la caída suave:
  // la luz saltaría en un fotograma con `Reducir parpadeo` activo. Veto corto (0,1 s) pedido al
  // empezar la caída y en su punto más hondo, con muchas semillas; entre pasos la luz que se dibuja
  // no cambia más que la mayor pendiente permitida (rampa del veto o caída suave).
  it("reduceFlicker true: un veto corto pedido en plena caída suave nunca produce un salto de luz", () => {
    const dt = 1 / 60;
    const slope = Math.max(p.reduced.vetoRampPerS, (Math.PI * p.reduced.depth) / p.reduced.durationS);
    const bound = emergency.intensity * slope * dt + 1e-9;
    let probados = 0;
    let maxStep = 0;
    for (let s = 0; s < 60; s++) {
      const fs = 1000 + s * 7919;
      const e = flickerEpisodes(fs, p, 0, 24)[0];
      if (!e) continue;
      const wr = reducedWindow(e, Math.floor(e.start / p.cycleS), p);
      const r = { ...room, data: { ...room.data, lights: room.data.lights.map((l) => (l.kind === "emergency" ? { ...l, flickerSeed: fs } : l)) } };
      const em = { ...emergency, flickerSeed: fs };
      for (const tReq of [e.start, (wr.start + wr.end) / 2]) {
        const a = app(true, r);
        stepTo(a, tReq - 0.1);
        let prev = roomLightIntensity(em, a.frame(1), p);
        while (a.curr.t < wr.end + 0.5) {
          a.flickerVetoRequested = a.curr.t >= tReq - 1e-9 && a.curr.t < tReq + 0.1;
          a.step(dt);
          const v = roomLightIntensity(em, a.frame(1), p);
          const d = Math.abs(v - prev);
          maxStep = Math.max(maxStep, d);
          expect(d, `semilla ${fs}, veto en ${tReq.toFixed(3)} s, t ${a.curr.t.toFixed(3)}`).toBeLessThanOrEqual(bound);
          prev = v;
        }
        probados++;
      }
    }
    expect(probados).toBeGreaterThan(40);
    expect(maxStep).toBeGreaterThan(0);
  });
});

