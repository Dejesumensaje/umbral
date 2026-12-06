import display from "../../content/balance/display.json";
import sistema from "../../content/text/sistema.json";
import simulation from "../../content/balance/simulation.json";
import type { DemoCommand } from "../Game/Presentation/demo.ts";
import { createRenderer } from "../Render/createRenderer.ts";
import { App, loadAppKit, STEP_S } from "./app.ts";
import { installCaptureHook } from "./debug/captureHook.ts";
import { DrawCallCounter, FrameStats } from "./debug/stats.ts";
import { watchContextLoss } from "./contextLoss.ts";
import { FixedLoop } from "./loop.ts";
import { bootRenderer } from "./boot.ts";
import { applyUrlOverrides, SettingsStore } from "./storage/settingsStore.ts";
import { detectWebgl, shouldForceNoWebgl } from "./webglSupport.ts";
import { bindViewport } from "./viewportDom.ts";

console.info(`Umbral build ${__BUILD_SHA__}`);

const params = new URLSearchParams(location.search);
const debug = params.has("debug");
const capture = debug && params.get("capture") === "1";

const canvas = document.getElementById("game") as HTMLCanvasElement;
const rotateNotice = document.getElementById("rotate") as HTMLElement;
// AC-9: el texto vive en content/text/sistema.json, no en el HTML.
rotateNotice.textContent = sistema.girarDispositivo;
const stage = document.getElementById("stage") as HTMLElement;
const store = new SettingsStore();

/** Teclas de depuración → comandos (sólo ?debug). No es el mapa de controles del juego. */
const DEBUG_KEYS: Record<string, DemoCommand | "quality" | "reduceFlicker" | "highContrast" | "flat" | number> = {
  KeyL: { type: "lamp.toggle" },
  KeyG: { type: "grade.next" },
  KeyP: { type: "path.toggle" },
  // Dígito n → n-ésima luz de la sala.
  Digit1: 0,
  Digit2: 1,
  Digit3: 2,
  KeyK: "quality",
  KeyR: "reduceFlicker",
  KeyH: "highContrast",
  KeyF: "flat",
};

async function start(): Promise<void> {
  // AC-11: sin WebGL (o forzado con ?debug&sinwebgl=1) se muestra el aviso, no un canvas vacío.
  const boot = await bootRenderer({
    forceNoWebgl: shouldForceNoWebgl(params),
    detectWebgl: () => detectWebgl(),
    createRenderer: () => createRenderer(canvas, canvas.clientWidth || display.internalWidth, canvas.clientHeight || display.internalHeight),
    stage,
    canvas,
    onError: (error) => console.error(error),
  });
  if (boot.kind !== "ok") return;
  const renderer = boot.renderer;
  const kit = await loadAppKit(renderer, params.get("kit") === "procedural");
  if (kit.status.kind !== "atlas") console.warn("Kit procedural:", kit.status.errors.join("; "));
  const app = new App(renderer, kit);
  // Ajustes persistentes (localStorage). Los parámetros de URL sólo valen con ?debug.
  app.settings = debug ? applyUrlOverrides(store.load(), params) : store.load();
  app.render(1);
  // Desde el inicio de la navegación hasta el primer frame dibujado (atlas incluidos).
  const firstFrameMs = performance.now();
  const counter = debug ? new DrawCallCounter(renderer.gl as WebGL2RenderingContext) : null;
  const stats = new FrameStats();
  const overlay = debug && !capture ? document.createElement("pre") : null;
  if (overlay) {
    overlay.id = "debug";
    document.body.appendChild(overlay);
  }

  let resumeAfterRestore = false;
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
          const k = app.kit.status;
          const kitLine =
            k.kind === "atlas"
              ? `kit: atlas (${k.atlases.join(", ")})${app.kit.substituted.size ? ` · sustitutos: ${[...app.kit.substituted].join(", ")}` : ""}`
              : `kit: PROCEDURAL (atlas no cargado: ${k.errors.join("; ") || "sin atlas"})`;
          overlay.textContent =
            `${kitLine}\n` +
            `${fps.toFixed(1)} fps · ${counter?.lastFrame ?? 0} draw calls · cpu ${cpu.toFixed(2)} ms\n` +
            `calidad ${s.quality} · reducir parpadeo ${s.reduceFlicker ? "sí" : "no"} · contraste ${s.highContrastInteractables ? "sí" : "no"} · piso ${app.curr.floorGrade}\n` +
            `L lámpara · 1-3 luces de sala · K calidad · R parpadeo · H contraste · G piso · P recorrido · F albedo plano`;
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
      if (k === "quality" || k === "reduceFlicker" || k === "highContrast") {
        const s = app.settings;
        if (k === "quality") app.settings = { ...s, quality: s.quality === "alta" ? "baja" : "alta" };
        else if (k === "reduceFlicker") app.settings = { ...s, reduceFlicker: !s.reduceFlicker };
        else app.settings = { ...s, highContrastInteractables: !s.highContrastInteractables };
        store.save(app.settings);
      } else if (k === "flat") app.flat = !app.flat;
      else if (typeof k === "number") {
        const light = app.room.data.lights[k];
        if (light) app.command({ type: "light.toggle", id: light.id });
      } else app.command(k);
    });
  }

  // Pérdida de contexto WebGL: pausa; al recuperarlo, rehace los recursos y sigue.
  watchContextLoss(canvas, {
    onLost: () => {
      resumeAfterRestore = loop.running;
      loop.stop();
    },
    onRestored: () => {
      app.rebuildResources();
      if (resumeAfterRestore) loop.start();
    },
  });

  if (capture && counter) installCaptureHook(app, canvas, loop, counter, stats, firstFrameMs);
  else loop.start();
}

void start();
