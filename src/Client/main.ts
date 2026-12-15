import display from "../../content/balance/display.json";
import simulation from "../../content/balance/simulation.json";
import uiText from "../../content/text/ui.json";
import type { DemoCommand } from "../Game/Presentation/demo.ts";
import { createRenderer } from "../Render/createRenderer.ts";
import { App, loadAppKit, STEP_S } from "./app.ts";
import { installCaptureHook } from "./debug/captureHook.ts";
import { DrawCallCounter, FrameStats } from "./debug/stats.ts";
import { watchContextLoss } from "./contextLoss.ts";
import { FixedLoop } from "./loop.ts";
import { bootRenderer } from "./boot.ts";
import { bindWorldCanvas, type MeasuredViewport } from "./layout.ts";
import { applyUrlOverrides, SettingsStore } from "./storage/settingsStore.ts";
import { applyUiText, formatDebugInfo, isDebugEnabled, showDebugOverlay } from "./ui.ts";
import { assertValidDisplayConfig, type ViewportFit } from "./viewport.ts";
import { observeCanvasDeviceSize } from "./viewportDom.ts";
import { detectWebgl, shouldForceNoWebgl } from "./webglSupport.ts";
import "./styles.css";

/**
 * Arranque web (harness §8, src/Client). De R-01: regla de escala y ajuste del canvas, textos de UI,
 * overlay `?debug` y sha en consola. De R-03: render con luz, ajustes, bucle fijo, pérdida de
 * contexto, aviso sin WebGL y gancho de captura (`?debug&capture=1`).
 */
console.info(`[umbral] build ${__BUILD_SHA__}`);

const params = new URLSearchParams(location.search);
const debug = isDebugEnabled(location.search);
const capture = debug && params.get("capture") === "1";

assertValidDisplayConfig(display);
applyUiText(uiText);

const canvas = document.getElementById("world");
if (!(canvas instanceof HTMLCanvasElement)) throw new Error("index.html: falta el canvas #world");
const stage = document.getElementById("stage") as HTMLElement;
// La captura (R-03) fotografía sólo el mundo: sin título ni overlay de la capa de UI.
if (capture) (document.getElementById("ui") as HTMLElement).hidden = true;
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
  const world = canvas as HTMLCanvasElement;
  // AC-11: sin WebGL (o forzado con ?debug&sinwebgl=1) se muestra el aviso, no un canvas vacío.
  const boot = await bootRenderer({
    forceNoWebgl: shouldForceNoWebgl(params),
    detectWebgl: () => detectWebgl(),
    createRenderer: () => createRenderer(world, display.minLogicalWidth, display.logicalHeight),
    stage,
    canvas: world,
    onError: (error) => console.error(error),
  });
  if (boot.kind !== "ok") return;
  const renderer = boot.renderer;
  const kit = await loadAppKit(renderer, params.get("kit") === "procedural");
  if (kit.status.kind !== "atlas") console.warn("Kit procedural:", kit.status.errors.join("; "));
  const app = new App(renderer, kit);
  // Ajustes persistentes (localStorage). Los parámetros de URL sólo valen con ?debug.
  app.settings = debug ? applyUrlOverrides(store.load(), params) : store.load();

  // Overlay ?debug: las líneas de R-01 (viewport y escala) y, debajo, las del render.
  const overlay = debug && !capture;
  let lastFit: ViewportFit | null = null;
  let lastViewport: MeasuredViewport | null = null;
  let canvasDeviceSize: { width: number; height: number } | null = null;
  let renderLines = "";
  const backend = `webgl${renderer.context.webGLVersion}`;
  const refreshDebug = (): void => {
    if (!overlay || !lastFit || !lastViewport) return;
    const base = formatDebugInfo({
      sha: __BUILD_SHA__,
      viewport: lastViewport,
      fit: lastFit,
      canvasDeviceSize,
      renderer: backend,
      userAgent: navigator.userAgent,
    });
    showDebugOverlay(renderLines ? `${base}\n${renderLines}` : base);
  };
  if (overlay) {
    observeCanvasDeviceSize(world, (size) => {
      canvasDeviceSize = size;
      refreshDebug();
    });
  }

  let loopRunning = (): boolean => false;
  bindWorldCanvas(world, display, (fit, viewport) => {
    app.resize(fit);
    if (!loopRunning()) app.render(1);
    lastFit = fit;
    lastViewport = viewport;
    refreshDebug();
  });

  // Desde el inicio de la navegación hasta el primer frame dibujado (atlas incluidos).
  const firstFrameMs = performance.now();
  const counter = debug ? new DrawCallCounter(renderer.gl as WebGL2RenderingContext) : null;
  const stats = new FrameStats();

  let resumeAfterRestore = false;
  let fpsAcc = 0;
  let fpsN = 0;
  const loop = new FixedLoop(
    STEP_S,
    simulation.maxFrameDtSeconds,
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
          renderLines =
            `${kitLine}\n` +
            `${fps.toFixed(1)} fps · ${counter?.lastFrame ?? 0} draw calls · cpu ${cpu.toFixed(2)} ms\n` +
            `calidad ${s.quality} · reducir parpadeo ${s.reduceFlicker ? "sí" : "no"} · contraste ${s.highContrastInteractables ? "sí" : "no"} · piso ${app.curr.floorGrade}\n` +
            `L lámpara · 1-3 luces de sala · K calidad · R parpadeo · H contraste · G piso · P recorrido · F albedo plano`;
          refreshDebug();
        }
      }
    },
  );
  loopRunning = () => loop.running;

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
  watchContextLoss(world, {
    onLost: () => {
      resumeAfterRestore = loop.running;
      loop.stop();
    },
    onRestored: () => {
      app.rebuildResources();
      if (resumeAfterRestore) loop.start();
    },
  });

  if (capture && counter) installCaptureHook(app, world, loop, counter, stats, firstFrameMs);
  else loop.start();
}

start().catch((error: unknown) => {
  console.error("[umbral] no se pudo arrancar", error);
});
