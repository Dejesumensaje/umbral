// Página de medición en dispositivo (medicion.html). Herramienta de QA, no es el juego.
// Corre el escenario `perf-peor-caso` 60 s en calidad alta y baja con la sonda de perfProbe.ts
// y muestra FPS medio, peor segundo y la cadena del renderer, con el JSON copiable.
import { VERSION } from "pixi.js";
import simulation from "../../../content/balance/simulation.json";
import { createRenderer, rendererInfo } from "../../Render/createRenderer.ts";
import { App, loadAppKit, STEP_S } from "../app.ts";
import { FixedLoop } from "../loop.ts";
import { bindViewport } from "../viewportDom.ts";
import { installCaptureHook } from "./captureHook.ts";
import { aggregateLevel, DEFINICIONES, LONG_FRAME_MS, validez, type LevelReport, type PerfRaw, type ProbeOptions } from "./perfProbe.ts";
import { DrawCallCounter, FrameStats } from "./stats.ts";

const SEGUNDOS = 60;
const FOTOGRAMAS_SIN_VSYNC = 600;
const CALIDADES = ["alta", "baja"] as const;

const canvas = document.getElementById("game") as HTMLCanvasElement;
const panel = document.getElementById("panel") as HTMLElement;
const rotate = document.getElementById("rotate") as HTMLElement;
const noWebgl = document.getElementById("no-webgl") as HTMLElement;

const fmt = (v: number, d = 1): string => (Number.isFinite(v) ? v.toFixed(d).replace(".", ",") : "—");
const esc = (s: string): string => s.replace(/[&<>]/g, (c) => (c === "&" ? "&amp;" : c === "<" ? "&lt;" : "&gt;"));

async function start(): Promise<void> {
  let renderer;
  try {
    renderer = await createRenderer(canvas, canvas.clientWidth || 640, canvas.clientHeight || 360);
  } catch (e) {
    console.error(e);
    canvas.style.display = "none";
    panel.hidden = true;
    noWebgl.hidden = false;
    return;
  }
  const kit = await loadAppKit(renderer, false);
  const app = new App(renderer, kit);
  const counter = new DrawCallCounter(renderer.gl as WebGL2RenderingContext);
  const loop = new FixedLoop(STEP_S, simulation.maxFrameS, () => {}, () => {});
  installCaptureHook(app, canvas, loop, counter, new FrameStats(), performance.now());
  bindViewport(canvas, rotate, (dev) => {
    app.resize(dev);
    app.render(1);
  });
  const cap = (window as unknown as { __capture: { load: (id: string) => unknown; perf: (o: ProbeOptions) => Promise<PerfRaw> } }).__capture;
  const gpuString = rendererInfo(renderer, VERSION).gpu;

  let result: Record<string, unknown> | null = null;
  const levels: Record<string, LevelReport> = {};

  const showIdle = (): void => {
    panel.className = "";
    panel.innerHTML = `<h1>Medición de rendimiento (herramienta de QA)</h1>
      <div>Escenario peor caso, ${SEGUNDOS} s por nivel de calidad (alta y baja). Mantén la pantalla encendida, sin otras pestañas.</div>
      <div class="gpu">${esc(gpuString)}</div>
      <label><input type="checkbox" id="primario" /> Este es el dispositivo Primario</label>
      <button id="go">Iniciar (${SEGUNDOS * CALIDADES.length} s)</button>
      ${result ? `<button id="copy">Copiar JSON</button>` : ""}`;
    (document.getElementById("go") as HTMLButtonElement).onclick = () => void run();
    const copy = document.getElementById("copy");
    if (copy) copy.onclick = () => void copyJson(copy as HTMLButtonElement);
    if (result) panel.insertAdjacentHTML("beforeend", resultHtml());
  };

  const resultHtml = (): string =>
    CALIDADES.map((q) => levels[q])
      .filter((l): l is LevelReport => !!l)
      .map(
        (l) => `<div class="nivel"><div>Calidad <b>${l.calidad}</b></div>
          <div class="big">FPS medio ${fmt(l.fpsMedio)}</div>
          <div class="big">Peor segundo ${fmt(l.peorSegundo.fps, 0)} fps</div>
          <div>CPU p95 ${fmt(l.cpu.p95, 2)} ms · GPU ${"p95" in l.gpu ? `p95 ${fmt(l.gpu.p95, 2)} ms` : "no disponible"} · sin vsync p50 ${fmt(l.sinVsync.porFotograma.p50, 2)} ms</div>
          <div>&gt; ${LONG_FRAME_MS} ms: ${fmt(l.intervaloRaf.pctSobre18_2ms)} % · dibujos ${l.llamadasDeDibujo.mediana}/${l.llamadasDeDibujo.maximo}</div></div>`,
      )
      .join("") + `<div class="gpu">${esc(gpuString)}</div>`;

  const copyJson = async (btn: HTMLButtonElement): Promise<void> => {
    const text = JSON.stringify(result, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "Copiado";
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      btn.textContent = ok ? "Copiado" : "No se pudo copiar";
    }
  };

  const run = async (): Promise<void> => {
    const primario = (document.getElementById("primario") as HTMLInputElement | null)?.checked ?? false;
    result = null;
    for (const k of Object.keys(levels)) delete levels[k];
    for (const [i, calidad] of CALIDADES.entries()) {
      cap.load("perf-peor-caso");
      panel.className = "run";
      const raw = await cap.perf({
        calidad,
        segundos: SEGUNDOS,
        calentamientoS: 3,
        fotogramasSinVsync: FOTOGRAMAS_SIN_VSYNC,
        onProgress: (s) => {
          panel.innerHTML = `<div>Midiendo calidad <b>${calidad}</b> (${i + 1}/${CALIDADES.length})</div><div class="big">${fmt(s, 0)} / ${SEGUNDOS} s</div>`;
        },
      });
      levels[calidad] = aggregateLevel(raw);
    }
    const anyGpu = Object.values(levels).some((l) => l.gpuTimer.resueltas > 0);
    result = {
      fecha: new Date().toISOString(),
      perfil: "dispositivo",
      build: __BUILD_SHA__,
      escenario: "perf-peor-caso",
      segundosPedidos: SEGUNDOS,
      umbralFotogramaLargoMs: LONG_FRAME_MS,
      renderer: { cadena: gpuString, pixi: VERSION, userAgent: navigator.userAgent },
      pantalla: { dpr: window.devicePixelRatio, ancho: screen.width, alto: screen.height, canvas: { ancho: canvas.width, alto: canvas.height } },
      validez: validez({ perfil: "dispositivo", renderer: gpuString, dispositivoPrimario: primario, gpuTimerDisponible: anyGpu }),
      definiciones: DEFINICIONES,
      niveles: levels,
      avisos: ["La temperatura y el estrangulamiento térmico se notan a los 3-5 min; 60 s por nivel no bastan para decir «sostenido»."],
    };
    showIdle();
  };

  showIdle();
}

void start();
