// Gancho de captura (render-notas-tecnicas §4). Sólo con ?debug&capture=1: detiene el
// bucle y expone window.__capture para Playwright.
import { VERSION } from "pixi.js";
import scenariosJson from "../../../content/capture/escenarios.json";
import { flickerIntensity } from "../../Game/Systems/flicker.ts";
import type { DemoCommand } from "../../Game/Presentation/demo.ts";
import { cameraAt } from "../../Game/Presentation/camera.ts";
import type { Facing } from "../../Game/Presentation/scriptedPath.ts";
import type { Settings } from "../../Game/Settings.ts";
import { rendererInfo } from "../../Render/createRenderer.ts";
import type { PixelTarget } from "../../Render/Pipeline.ts";
import { renderConfig, STEP_S, type App } from "../app.ts";
import type { DrawCallCounter, FrameStats } from "./stats.ts";
import type { FixedLoop } from "../loop.ts";

interface Scenario {
  room: string;
  warmupSteps: number;
  timeS: number;
  floorGrade: number;
  player: { x: number; y: number; facing: Facing };
  lampOn: boolean;
  halo: boolean;
  lights: Record<string, boolean>;
  settings: Settings;
  seekFlicker: { light: string; state: "low" | "high" } | null;
}

type ScenarioPatch = Partial<Omit<Scenario, "settings">> & { settings?: Partial<Settings> };

function scenario(id: string): Scenario {
  const all = scenariosJson.escenarios as Record<string, ScenarioPatch>;
  const patch = all[id];
  if (!patch) throw new Error(`Escenario desconocido: ${id}. Hay: ${Object.keys(all).join(", ")}`);
  const d = scenariosJson.defaults as unknown as Scenario;
  return { ...d, ...patch, player: { ...d.player, ...patch.player }, settings: { ...d.settings, ...patch.settings }, lights: { ...d.lights, ...patch.lights } } as Scenario;
}

function toBase64(bytes: Uint8ClampedArray): string {
  let s = "";
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode(...bytes.subarray(i, i + CH));
  return btoa(s);
}

export function installCaptureHook(app: App, canvas: HTMLCanvasElement, loop: FixedLoop, counter: DrawCallCounter, stats: FrameStats): void {
  const T = renderConfig.display.tileSize;
  let lastDrawCalls = 0;
  const renderNow = (): void => {
    app.render(1);
    lastDrawCalls = counter.calls;
    counter.endFrame();
  };
  const describe = () => {
    const f = app.frame(1);
    const room = app.room;
    const cam = { x: f.cam.intX + f.cam.fracX, y: f.cam.intY + f.cam.fracY, ...f.cam };
    const toScreen = (x: number, y: number, w: number, h: number) => ({ x: x - cam.x, y: y - cam.y, w, h });
    const solid: string[] = [];
    for (let y = 0; y < room.height; y++) {
      let row = "";
      for (let x = 0; x < room.width; x++) row += room.solid[y * room.width + x] ? "#" : ".";
      solid.push(row);
    }
    const ent = (kind: string) =>
      room.data.entities.filter((e) => e.kind === kind).map((e) => ({ id: e.id, ...toScreen(e.x * T - 10, e.y * T - 8, 20, 16) }));
    return {
      view: { width: renderConfig.display.internalWidth, height: renderConfig.display.internalHeight, margin: app.pipeline.margin },
      camera: cam,
      tile: T,
      solid,
      player: toScreen(Math.round(f.player.x) - 16, Math.round(f.player.y) - 44, 32, 48),
      interactables: ent("interactable"),
      exits: ent("exit"),
      faces: app.pipeline.roomView?.faces.map((r) => toScreen(r.x, r.y, r.w, r.h)) ?? [],
      timeS: f.timeS,
      settings: f.settings,
      floorGrade: f.floorGrade,
    };
  };

  const api = {
    ready: false,
    info: () => ({
      sha: __BUILD_SHA__,
      ...rendererInfo(app.renderer, VERSION),
      buffer: { width: canvas.width, height: canvas.height },
      rt: { width: app.pipeline.rtW, height: app.pipeline.rtH },
      drawCalls: lastDrawCalls,
    }),
    load: (id: string) => {
      loop.stop();
      const s = scenario(id);
      app.loadRoom(s.room, false);
      app.settings = { ...s.settings };
      const player = { x: s.player.x * T, y: s.player.y * T, facing: s.player.facing, moving: false, distance: 0 };
      const lightsOff: Record<string, boolean> = {};
      for (const [k, on] of Object.entries(s.lights)) if (!on) lightsOff[k] = true;
      app.curr = {
        ...app.curr,
        t: s.timeS,
        player,
        camera: cameraAt(player.x, player.y, app.ctx.view, app.ctx.room),
        lampOn: s.lampOn,
        halo: s.halo,
        lightsOff,
        floorGrade: s.floorGrade,
        followPath: false,
      };
      app.prev = app.curr;
      for (let i = 0; i < s.warmupSteps; i++) app.step(STEP_S);
      if (s.seekFlicker) {
        const def = app.room.data.lights.find((l) => l.id === s.seekFlicker?.light);
        const p = renderConfig.light.flicker;
        if (def) {
          const want = s.seekFlicker.state;
          for (let t = app.curr.t; t < app.curr.t + 120; t += STEP_S) {
            const v = flickerIntensity(t, def.flickerSeed ?? 0, p, app.settings.reduceFlicker);
            const hit = want === "low" ? v <= p.baseIntensity - p.reduced.depth * 0.9 || v <= p.lowIntensity : v >= p.baseIntensity;
            if (hit) {
              app.curr = { ...app.curr, t };
              app.prev = app.curr;
              break;
            }
          }
        }
      }
      renderNow();
      return describe();
    },
    set: (patch: Partial<Settings> & { floorGrade?: number; lampOn?: boolean; halo?: boolean }) => {
      const { floorGrade, lampOn, halo, ...settings } = patch;
      app.settings = { ...app.settings, ...settings };
      app.curr = { ...app.curr, ...(floorGrade !== undefined ? { floorGrade } : {}), ...(lampOn !== undefined ? { lampOn } : {}), ...(halo !== undefined ? { halo } : {}) };
      app.prev = app.curr;
      renderNow();
      return app.settings;
    },
    input: (cmds: DemoCommand[]) => {
      for (const c of cmds) app.command(c);
    },
    step: (n = 1) => {
      for (let i = 0; i < n; i++) app.step(STEP_S);
      renderNow();
      return app.curr.t;
    },
    /** RGBA en base64 de un destino interno (642×362 con margen) o PNG del canvas final. */
    pixels: (which: PixelTarget | "final") => {
      if (which === "final") {
        renderNow();
        return { width: canvas.width, height: canvas.height, dataUrl: canvas.toDataURL("image/png") };
      }
      const p = app.pipeline.pixels(which);
      return { width: p.width, height: p.height, rgba: toBase64(p.pixels) };
    },
    /** Luma (Rec. 709 sobre sRGB sin linealizar, como en laminas-analisis) del encuadre de 640×360. */
    luma: () => {
      const p = app.pipeline.pixels("scene");
      const m = app.pipeline.margin;
      let sum = 0;
      let dark = 0;
      let n = 0;
      for (let y = m; y < p.height - m; y++)
        for (let x = m; x < p.width - m; x++) {
          const i = (y * p.width + x) * 4;
          const l = (0.2126 * (p.pixels[i] as number) + 0.7152 * (p.pixels[i + 1] as number) + 0.0722 * (p.pixels[i + 2] as number)) / 255;
          sum += l;
          if (l < 0.12) dark++;
          n++;
        }
      return { mean: sum / n, darkFraction: dark / n };
    },
    describe,
    startPerf: () => {
      stats.reset();
      loop.start();
    },
    stopPerf: () => {
      loop.stop();
      return { ...stats.summary(), drawCalls: counter.lastFrame };
    },
  };
  (window as unknown as { __capture: typeof api }).__capture = api;
  renderNow();
  api.ready = true;
}
