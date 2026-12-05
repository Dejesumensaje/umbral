import simulation from "../../content/balance/simulation.json";
import type { DemoCommand } from "../Game/Presentation/demo.ts";
import { createRenderer } from "../Render/createRenderer.ts";
import { App, STEP_S } from "./app.ts";
import { installCaptureHook } from "./debug/captureHook.ts";
import { DrawCallCounter, FrameStats } from "./debug/stats.ts";
import { FixedLoop } from "./loop.ts";
import { bindViewport } from "./viewportDom.ts";

console.info(`Umbral build ${__BUILD_SHA__}`);

const params = new URLSearchParams(location.search);
const debug = params.has("debug");
const capture = debug && params.get("capture") === "1";

const canvas = document.getElementById("game") as HTMLCanvasElement;
const rotateNotice = document.getElementById("rotate") as HTMLElement;
const noWebgl = document.getElementById("no-webgl") as HTMLElement;

/** Teclas de depuración → comandos (sólo ?debug). No es el mapa de controles del juego. */
const DEBUG_KEYS: Record<string, DemoCommand | "quality" | "reduceFlicker" | "highContrast"> = {
  KeyL: { type: "lamp.toggle" },
  KeyG: { type: "grade.next" },
  KeyP: { type: "path.toggle" },
  Digit1: { type: "light.toggle", id: "aplique-recepcion" },
  Digit2: { type: "light.toggle", id: "emergencia-salida" },
  KeyK: "quality",
  KeyR: "reduceFlicker",
  KeyH: "highContrast",
};

async function start(): Promise<void> {
  let renderer;
  try {
    renderer = await createRenderer(canvas, canvas.clientWidth || 640, canvas.clientHeight || 360);
  } catch (error) {
    console.error(error);
    canvas.style.display = "none";
    noWebgl.hidden = false;
    return;
  }
  const app = new App(renderer);
  const counter = debug ? new DrawCallCounter(renderer.gl as WebGL2RenderingContext) : null;
  const stats = new FrameStats();
  const overlay = debug && !capture ? document.createElement("pre") : null;
  if (overlay) {
    overlay.id = "debug";
    document.body.appendChild(overlay);
  }

  let fpsAcc = 0;
  let fpsN = 0;
  const loop = new FixedLoop(
    STEP_S,
    simulation.maxFrameS,
    (dt) => app.step(dt),
    (alpha, frameMs) => {
      const t0 = performance.now();
      app.render(alpha);
      const cpu = performance.now() - t0;
      stats.push(frameMs, cpu);
      counter?.endFrame();
      if (overlay) {
        fpsAcc += frameMs;
        fpsN++;
        if (fpsAcc >= 500) {
          const fps = (1000 * fpsN) / fpsAcc;
          fpsAcc = 0;
          fpsN = 0;
          const s = app.settings;
          overlay.textContent =
            `${fps.toFixed(1)} fps · ${counter?.lastFrame ?? 0} draw calls · cpu ${cpu.toFixed(2)} ms\n` +
            `calidad ${s.quality} · reducir parpadeo ${s.reduceFlicker ? "sí" : "no"} · contraste ${s.highContrastInteractables ? "sí" : "no"} · piso ${app.curr.floorGrade}\n` +
            `L lámpara · 1 aplique · 2 emergencia · K calidad · R parpadeo · H contraste · G piso · P recorrido`;
        }
      }
    },
  );

  bindViewport(canvas, rotateNotice, (dev) => {
    app.resize(dev);
    if (!loop.running) app.render(1);
  });

  if (debug) {
    window.addEventListener("keydown", (e) => {
      const k = DEBUG_KEYS[e.code];
      if (!k) return;
      if (k === "quality") app.settings = { ...app.settings, quality: app.settings.quality === "alta" ? "baja" : "alta" };
      else if (k === "reduceFlicker") app.settings = { ...app.settings, reduceFlicker: !app.settings.reduceFlicker };
      else if (k === "highContrast") app.settings = { ...app.settings, highContrastInteractables: !app.settings.highContrastInteractables };
      else app.command(k);
    });
  }

  if (capture && counter) installCaptureHook(app, canvas, loop, counter, stats);
  else loop.start();
}

void start();
