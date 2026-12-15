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
import { exitSign, selectionMark } from "../../Render/legibility.ts";
import type { PixelTarget } from "../../Render/Pipeline.ts";
import simulation from "../../../content/balance/simulation.json";
import { renderConfig, STEP_S, type App } from "../app.ts";
import { probeEnvFromApp, runPerf, type ProbeOptions } from "./perfProbe.ts";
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
  /** Sólo albedo, sin luz ni emisivos. */
  flat: boolean;
  /** Daniel sigue el recorrido de demostración desde t = 0. */
  followPath: boolean;
  /** Veto al parpadeo activo (como durante una transición de sala). */
  flickerVeto: boolean;
  /** Emisores: los de la sala (por defecto) o también las fuentes `mundo` (RD-104). */
  particulas?: "sala" | "completo";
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

type Rect = { x: number; y: number; w: number; h: number };

export function installCaptureHook(app: App, canvas: HTMLCanvasElement, loop: FixedLoop, counter: DrawCallCounter, stats: FrameStats, firstFrameMs: number): void {
  const T = renderConfig.display.tileSize;
  const W = renderConfig.display.minLogicalWidth;
  const H = renderConfig.display.logicalHeight;
  let lastDrawCalls = 0;
  /** Ajustes fijados con set(): se mantienen sobre los del escenario en cada load(). */
  let sticky: Partial<Settings> = {};
  // Una sola definición de «llamadas de dibujo»: DrawCallCounter.countDuring (sólo app.render).
  const renderNow = (): void => {
    lastDrawCalls = counter.countDuring(() => app.render(1));
    counter.endFrame();
  };

  /** Recorta una capa al búfer interno (W × H) quitando el margen. */
  const internal = (which: PixelTarget): { width: number; height: number; pixels: Uint8ClampedArray } => {
    const p = app.pipeline.pixels(which);
    const m = app.pipeline.margin;
    if (p.width < W + m || p.height < H + m) return p;
    const out = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) out.set(p.pixels.subarray(((y + m) * p.width + m) * 4, ((y + m) * p.width + m + W) * 4), y * W * 4);
    return { width: W, height: H, pixels: out };
  };

  const describe = () => {
    const f = app.frame(1);
    const room = app.room;
    const view = app.pipeline.roomView;
    // Búfer interno: origen en la cámara entera (la fracción sólo se aplica al presentar).
    const toScreen = (r: Rect): Rect => ({ x: r.x - f.cam.intX, y: r.y - f.cam.intY, w: r.w, h: r.h });
    const onScreen = (r: Rect): boolean => r.x + r.w > 0 && r.y + r.h > 0 && r.x < W && r.y < H;
    const solid: string[] = [];
    for (let y = 0; y < room.height; y++) {
      let row = "";
      for (let x = 0; x < room.width; x++) row += room.solid[y * room.width + x] ? "#" : ".";
      solid.push(row);
    }
    const d = view?.daniel ?? null;
    const player = d ? toScreen(d.box) : toScreen({ x: Math.round(f.player.x) - renderConfig.daniel.anchor[0], y: Math.round(f.player.y) - renderConfig.daniel.anchor[1], w: renderConfig.daniel.spriteSize[0], h: renderConfig.daniel.spriteSize[1] });
    const sel = view?.placed.find((p) => p.id === f.selectedInteractable) ?? null;
    const interactable = sel ? toScreen({ x: sel.x, y: sel.y, w: sel.frame.w, h: sel.frame.h }) : null;
    // Marca de selección y señal de salida: mismas medidas que dibuja la composición (ui.json).
    const mark = sel ? selectionMark({ x: sel.x, y: sel.y, w: sel.frame.w, h: sel.frame.h }, renderConfig.ui, f.settings.highContrastInteractables) : null;
    const anchor = view?.exitSign ?? null;
    const sign = anchor ? exitSign(anchor, renderConfig.ui) : null;
    const exit = sign ? toScreen(sign.frame) : null;
    // Muros visibles: caras de muro norte + celdas de tapa (laterales y sur).
    const muros: Rect[] = [];
    for (const r of view?.wallFaces ?? []) muros.push(toScreen(r));
    for (let y = 0; y < room.height; y++)
      for (let x = 0; x < room.width; x++)
        if (room.tileIds[y * room.width + x] === "muro" && !room.northWall[y * room.width + x]) muros.push(toScreen({ x: x * T, y: y * T, w: T, h: T }));
    return {
      view: { width: W, height: H, margin: app.pipeline.margin },
      camera: { x: f.cam.intX + f.cam.fracX, y: f.cam.intY + f.cam.fracY, ...f.cam },
      tile: T,
      solid,
      player,
      interactable,
      marca: mark ? { anillos: mark.rings.map(toScreen), corchetes: toScreen(mark.brackets), caja: toScreen(mark.bounds) } : null,
      exit,
      senalSalida: sign ? { marco: toScreen(sign.frame), panel: toScreen(sign.panel), pictograma: sign.pictogram.map(toScreen), abierta: anchor?.open ?? false } : null,
      muros: muros.filter(onScreen),
      /** Luces de sala en px del búfer interno (AC-102: la captura mide el parpadeo en su región). */
      luces: room.data.lights.map((l) => ({ id: l.id, kind: l.kind, x: Math.round(l.x * T - f.cam.intX), y: Math.round(l.y * T - f.cam.intY) })),
      daniel: d ? { frame: d.name, flipX: d.flipX, covered: d.covered, outline: app.pipeline.composite.outlineVisible, lens: app.pipeline.composite.lensPixels, feet: { x: d.x - f.cam.intX, y: d.y - f.cam.intY } } : null,
      kit: { ...app.kit.status, sustitutos: [...app.kit.substituted], danielDesdeAtlas: view?.danielFromAtlas ?? false },
      timeS: f.timeS,
      settings: f.settings,
      floorGrade: f.floorGrade,
      flat: f.flat,
    };
  };

  const api = {
    ready: false,
    info: () => ({
      sha: __BUILD_SHA__,
      ...rendererInfo(app.renderer, VERSION),
      buffer: { width: canvas.width, height: canvas.height },
      internal: { width: W, height: H },
      rt: { width: app.pipeline.rtW, height: app.pipeline.rtH },
      drawCalls: lastDrawCalls,
      /** Coste del último frame: pases, fragmentos de luz, niebla, partículas y píxeles presentados. */
      frame: { ...app.pipeline.lastFrame },
      dt: STEP_S,
      firstFrameMs,
      kit: app.kit.status,
      textureBytesEstimate: app.kit.textureBytes() + app.pipeline.rtBytes(),
    }),
    load: (id: string) => {
      loop.stop();
      const s = scenario(id);
      app.loadRoom(s.room, false);
      app.settings = { ...s.settings, ...sticky };
      app.flat = s.flat;
      const sp = app.room.data.spawn;
      const player = s.followPath
        ? { x: sp.x * T, y: sp.y * T, facing: sp.facing, moving: false, distance: 0 }
        : { x: s.player.x * T, y: s.player.y * T, facing: s.player.facing, moving: false, distance: 0 };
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
        followPath: s.followPath,
      };
      app.prev = app.curr;
      app.flickerVetoRequested = s.flickerVeto;
      app.particleMode = s.particulas ?? "sala";
      app.resetParticles();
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
    set: (patch: Partial<Settings> & { floorGrade?: number; lampOn?: boolean; halo?: boolean; flat?: boolean }) => {
      const { floorGrade, lampOn, halo, flat, ...settings } = patch;
      sticky = { ...sticky, ...settings };
      app.settings = { ...app.settings, ...settings };
      if (flat !== undefined) app.flat = flat;
      app.curr = { ...app.curr, ...(floorGrade !== undefined ? { floorGrade } : {}), ...(lampOn !== undefined ? { lampOn } : {}), ...(halo !== undefined ? { halo } : {}) };
      app.prev = app.curr;
      if (floorGrade !== undefined) app.resetParticles();
      renderNow();
      return app.settings;
    },
    /** Coloca a Daniel (px de mundo) sin pasos de simulación; la cámara lo encuadra. */
    pose: (p: { x: number; y: number; facing: Facing; moving: boolean; distance: number }) => {
      app.curr = { ...app.curr, player: { ...p }, camera: cameraAt(p.x, p.y, app.ctx.view, app.ctx.room), followPath: false };
      app.prev = app.curr;
      renderNow();
      return describe();
    },
    input: (cmds: DemoCommand[]) => {
      for (const c of cmds) app.command(c);
    },
    step: (n = 1) => {
      for (let i = 0; i < n; i++) app.step(STEP_S);
      renderNow();
      return app.curr.t;
    },
    /** n pasos de simulación: cámara y Daniel tras cada paso (sin dibujar). */
    trace: (n: number) => {
      const out: { t: number; camera: { x: number; y: number }; player: { x: number; y: number; facing: Facing; moving: boolean; distance: number } }[] = [];
      for (let i = 0; i < n; i++) {
        app.step(STEP_S);
        out.push({ t: app.curr.t, camera: { x: app.curr.camera.x, y: app.curr.camera.y }, player: { ...app.curr.player } });
      }
      renderNow();
      return out;
    },
    /**
     * RGBA en base64. `final` = búfer interno 640×360 de la escena (sin margen, sin la
     * fracción de cámara del escalado); `albedo`/`base`/`scene` recortados igual;
     * `light` tal cual (con su margen inferior; mitad de resolución en calidad baja).
     */
    pixels: (which: PixelTarget | "final") => {
      if (which === "final") {
        renderNow();
        const p = internal("scene");
        return { width: p.width, height: p.height, data: toBase64(p.pixels) };
      }
      const p = which === "light" ? app.pipeline.pixels("light") : internal(which);
      return { width: p.width, height: p.height, data: toBase64(p.pixels) };
    },
    /** PNG del canvas presentado (con escalado y fracción de cámara). */
    canvasPng: () => {
      renderNow();
      return canvas.toDataURL("image/png");
    },
    /**
     * Luma (Rec. 709 sobre sRGB sin linealizar, como en laminas-analisis) del búfer interno;
     * bloques 3 × 2. `regiones` (AC-102): luminancia relativa WCAG (sRGB linealizado) media de
     * cada rectángulo del búfer interno, sin los píxeles de `excluir`.
     */
    luma: (regiones: (Rect & { excluir?: Rect })[] = []) => {
      const p = internal("scene");
      const lin = (c: number): number => {
        const v = c / 255;
        return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      };
      const reg = regiones.map((r) => {
        let s = 0;
        let n = 0;
        const x0 = Math.max(0, Math.floor(r.x));
        const y0 = Math.max(0, Math.floor(r.y));
        const x1 = Math.min(p.width, Math.ceil(r.x + r.w));
        const y1 = Math.min(p.height, Math.ceil(r.y + r.h));
        const e = r.excluir;
        for (let y = y0; y < y1; y++)
          for (let x = x0; x < x1; x++) {
            if (e && x >= e.x && y >= e.y && x < e.x + e.w && y < e.y + e.h) continue;
            const i = (y * p.width + x) * 4;
            s += 0.2126 * lin(p.pixels[i] as number) + 0.7152 * lin(p.pixels[i + 1] as number) + 0.0722 * lin(p.pixels[i + 2] as number);
            n++;
          }
        return n ? s / n : 0;
      });
      const BX = 3;
      const BY = 2;
      const bs = new Array<number>(BX * BY).fill(0);
      const bn = new Array<number>(BX * BY).fill(0);
      let sum = 0;
      let dark = 0;
      const n = p.width * p.height;
      for (let y = 0; y < p.height; y++)
        for (let x = 0; x < p.width; x++) {
          const i = (y * p.width + x) * 4;
          const l = (0.2126 * (p.pixels[i] as number) + 0.7152 * (p.pixels[i + 1] as number) + 0.0722 * (p.pixels[i + 2] as number)) / 255;
          sum += l;
          if (l < 0.12) dark++;
          const b = Math.min(BY - 1, Math.floor((y * BY) / p.height)) * BX + Math.min(BX - 1, Math.floor((x * BX) / p.width));
          bs[b] = (bs[b] as number) + l;
          bn[b] = (bn[b] as number) + 1;
        }
      return { mean: sum / n, global: sum / n, darkFraction: dark / n, bloques: bs.map((v, i) => v / Math.max(1, bn[i] as number)), regiones: reg };
    },
    describe,
    /** Sonda de coste (perfProbe.ts): CPU, GPU y bucle sin vsync. Llamar tras load(). */
    perf: (o: ProbeOptions) => runPerf(probeEnvFromApp(app, canvas, (fn) => counter.countDuring(fn), STEP_S, simulation.maxFrameDtSeconds, () => rendererInfo(app.renderer, VERSION).gpu), o),
    startPerf: () => {
      stats.reset();
      loop.start();
    },
    stopPerf: () => {
      loop.stop();
      return { ...stats.summary(), frameTimes: [...stats.frameTimes], drawCalls: counter.lastFrame };
    },
  };
  (window as unknown as { __capture: typeof api }).__capture = api;
  renderNow();
  api.ready = true;
}
