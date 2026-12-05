// Página de medición en dispositivo (medicion.html). Herramienta de QA, no es el juego.
// Corre el escenario de peor caso en cada piso y calidad con la sonda de perfProbe.ts y enseña
// las cifras con el JSON copiable y descargable. No decide AC-06: da los datos a quien mide.
// Parámetros y textos: content/capture/medicion.json. Para pruebas cortas admite en la URL
// ?s=<segundos>&n=<fotogramas sin vsync>&pisos=1,5&calidades=alta&auto=1.
import { VERSION } from "pixi.js";
import medicionJson from "../../../content/capture/medicion.json";
import simulation from "../../../content/balance/simulation.json";
import { createRenderer, rendererInfo } from "../../Render/createRenderer.ts";
import { App, loadAppKit, STEP_S } from "../app.ts";
import { FixedLoop } from "../loop.ts";
import { bindViewport } from "../viewportDom.ts";
import { installCaptureHook } from "./captureHook.ts";
import type { ProbeOptions } from "./perfProbe.ts";
import { aggregateLevel, buildReport, fill, isSoftware, parseMedicionConfig, type Calidad, type Medida, type PerfRaw, type Report } from "./perfReport.ts";
import { DrawCallCounter, FrameStats } from "./stats.ts";

interface CaptureApi {
  load: (id: string) => unknown;
  set: (patch: { floorGrade: number }) => unknown;
  perf: (o: ProbeOptions) => Promise<PerfRaw>;
}

type Estado = "cargando" | "listo" | "midiendo" | "terminado" | "error";
interface Expuesto {
  estado: Estado;
  resultado: Report | null;
  error: string | null;
}

const cfg = parseMedicionConfig(medicionJson);
const T = cfg.textos;
const t = (k: string, vars?: Record<string, string | number>): string => fill(T[k] ?? k, vars);

const canvas = document.getElementById("game") as HTMLCanvasElement;
const panel = document.getElementById("panel") as HTMLElement;
const rotate = document.getElementById("rotate") as HTMLElement;
const noWebgl = document.getElementById("no-webgl") as HTMLElement;
rotate.textContent = t("gira");
noWebgl.textContent = t("sinWebgl");
document.title = t("titulo");

const expuesto: Expuesto = { estado: "cargando", resultado: null, error: null };
(window as unknown as { __medicion: Expuesto }).__medicion = expuesto;

const params = new URLSearchParams(location.search);
const numParam = (k: string, def: number): number => {
  const v = Number(params.get(k));
  return params.has(k) && Number.isFinite(v) && v > 0 ? v : def;
};
const listParam = <V>(k: string, def: V[], parse: (s: string) => V | null): V[] => {
  const out = (params.get(k) ?? "").split(",").map((s) => parse(s.trim())).filter((v): v is V => v !== null);
  return out.length ? out : def;
};

const fmt = (v: number, d = 1): string => (Number.isFinite(v) ? v.toFixed(d).replace(".", ",") : t("noDisponible"));

function el<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, cls?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

async function start(): Promise<void> {
  let renderer;
  try {
    renderer = await createRenderer(canvas, canvas.clientWidth || 640, canvas.clientHeight || 360);
  } catch (e) {
    console.warn(e);
    canvas.style.display = "none";
    panel.hidden = true;
    noWebgl.hidden = false;
    expuesto.estado = "error";
    expuesto.error = t("sinWebgl");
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
  const cap = (window as unknown as { __capture: CaptureApi }).__capture;
  const info = rendererInfo(renderer, VERSION);
  const software = isSoftware("dispositivo", info.gpu);

  const segundos = numParam("s", cfg.segundos);
  const sinVsync = numParam("n", software ? cfg.fotogramasSinVsyncSoftware : cfg.fotogramasSinVsync);
  const pisos = listParam<number>("pisos", cfg.pisos, (s) => (cfg.pisos.includes(Number(s)) ? Number(s) : null));
  const calidades = listParam<Calidad>("calidades", cfg.calidades, (s) => (s === "alta" || s === "baja" ? s : null));
  const total = pisos.length * calidades.length;

  let dispositivo = "";
  let primario = false;
  let json = "";
  let jsonUrl = "";

  const actions = (again: boolean): HTMLElement => {
    const row = el("div", undefined, "acciones");
    const go = el("button", again ? t("repetir") : t("iniciar"));
    go.id = "go";
    go.onclick = () => void run();
    row.append(go);
    if (again) {
      const copy = el("button", t("copiar"));
      copy.id = "copy";
      copy.onclick = () => void copyJson(copy);
      const a = el("a", t("descargar"), "boton");
      a.id = "download";
      a.href = jsonUrl;
      a.download = `medicion-${(expuesto.resultado?.fecha ?? "").replace(/[:.]/g, "-")}.json`;
      row.append(copy, a);
    }
    return row;
  };

  const showIdle = (): void => {
    panel.className = "";
    panel.replaceChildren();
    panel.append(
      el("h1", t("titulo")),
      el("div", t("descripcion", { medidas: total, segundos, pisos: pisos.join(", "), calidades: calidades.join(", "), minutos: Math.ceil((total * (segundos + cfg.calentamientoS + 2)) / 60) })),
      el("div", t("instrucciones")),
      el("div", t("noDecide"), "aviso"),
      el("div", t("gpu", { gpu: info.gpu }), "gpu"),
      el("div", t("pantalla", { w: canvas.width, h: canvas.height, dpr: fmt(window.devicePixelRatio, 3) }), "gpu"),
    );
    const lab = el("label", t("etiquetaDispositivo"));
    const input = el("input");
    input.id = "dispositivo";
    input.type = "text";
    input.value = dispositivo;
    input.oninput = () => {
      dispositivo = input.value;
    };
    lab.append(input);
    const lab2 = el("label");
    const check = el("input");
    check.id = "primario";
    check.type = "checkbox";
    check.checked = primario;
    check.onchange = () => {
      primario = check.checked;
    };
    lab2.append(check, document.createTextNode(` ${t("etiquetaPrimario")}`));
    panel.append(lab, lab2, actions(expuesto.resultado !== null));
    if (expuesto.resultado) panel.append(resultTable(expuesto.resultado));
    if (expuesto.error) panel.append(el("div", t("error", { mensaje: expuesto.error }), "aviso"));
  };

  const resultTable = (r: Report): HTMLElement => {
    const box = el("div", undefined, "resultados");
    box.append(el("h1", t("resultados")));
    const table = el("table");
    const head = el("tr");
    for (const k of ["colPiso", "colCalidad", "colFps", "colPeor", "colCpu", "colGpu", "colSinVsync", "colLargos", "colDibujos"]) head.append(el("th", t(k, { umbral: fmt(r.umbralFotogramaLargoMs) })));
    table.append(head);
    for (const m of r.medidas) {
      const row = el("tr");
      const cells = [
        String(m.piso),
        m.calidad,
        fmt(m.fpsMedio),
        fmt(m.peorSegundo.fps, 0),
        `${fmt(m.cpuMs.p50, 2)} / ${fmt(m.cpuMs.p95, 2)}`,
        "p50" in m.gpuMs ? `${fmt(m.gpuMs.p50, 2)} / ${fmt(m.gpuMs.p95, 2)}` : t("noDisponible"),
        fmt(m.sinVsyncMs.porFotograma.p50, 2),
        fmt(m.intervaloRaf.pctLargos),
        `${m.llamadasDeDibujo.mediana} / ${m.llamadasDeDibujo.maximo}`,
      ];
      for (const c of cells) row.append(el("td", c));
      table.append(row);
    }
    box.append(table);
    const mem = r.medidas[0]?.memoria;
    if (mem) box.append(el("div", t("memoria", { tex: fmt(mem.texturasYRenderTargets.mb, 2), w: mem.canvasFisico.ancho, h: mem.canvasFisico.alto, buf: fmt(mem.canvasFisico.mbPorBufer, 2) }), "gpu"));
    for (const a of r.avisos) box.append(el("div", a, "aviso"));
    box.append(el("div", r.validez.AC06, "aviso"), el("div", t("gpu", { gpu: r.renderer.cadena }), "gpu"));
    return box;
  };

  const copyJson = async (btn: HTMLButtonElement): Promise<void> => {
    try {
      await navigator.clipboard.writeText(json);
      btn.textContent = t("copiado");
    } catch {
      const ta = el("textarea");
      ta.value = json;
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      btn.textContent = ok ? t("copiado") : t("noCopiado");
    }
  };

  const run = async (): Promise<void> => {
    expuesto.estado = "midiendo";
    expuesto.resultado = null;
    expuesto.error = null;
    const medidas: Medida[] = [];
    let lock: { release: () => Promise<void> } | null = null;
    try {
      lock = (await (navigator as unknown as { wakeLock?: { request: (k: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen")) ?? null;
    } catch {
      lock = null;
    }
    panel.className = "run";
    const line1 = el("div");
    const line2 = el("div", undefined, "big");
    panel.replaceChildren(line1, line2);
    try {
      let i = 0;
      for (const piso of pisos) {
        for (const calidad of calidades) {
          i++;
          cap.load(cfg.escenario);
          cap.set({ floorGrade: piso });
          line1.textContent = t("progreso", { piso, calidad, i, n: total });
          line2.textContent = t("progresoTiempo", { s: 0, total: segundos });
          const raw = await cap.perf({
            calidad,
            segundos,
            calentamientoS: cfg.calentamientoS,
            fotogramasSinVsync: sinVsync,
            onProgress: (s) => {
              line2.textContent = t("progresoTiempo", { s: Math.round(s), total: segundos });
            },
          });
          medidas.push({ piso, ...aggregateLevel(raw, cfg) });
        }
      }
      const report = buildReport(
        cfg,
        {
          fecha: new Date().toISOString(),
          perfil: "dispositivo",
          build: __BUILD_SHA__,
          segundosPedidos: segundos,
          renderer: { cadena: info.gpu, vendor: info.vendor, pixi: VERSION, webgl: info.webglVersion, userAgent: navigator.userAgent },
          pantalla: { dpr: window.devicePixelRatio, pantallaCss: { ancho: screen.width, alto: screen.height }, canvasFisico: { width: canvas.width, height: canvas.height } },
          dispositivo,
          declaradoPrimario: primario,
        },
        medidas,
      );
      json = JSON.stringify(report, null, 2);
      if (jsonUrl) URL.revokeObjectURL(jsonUrl);
      jsonUrl = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      expuesto.resultado = report;
      expuesto.estado = "terminado";
    } catch (e) {
      console.warn(e);
      expuesto.error = e instanceof Error ? e.message : String(e);
      expuesto.estado = "error";
    } finally {
      await lock?.release().catch(() => undefined);
    }
    showIdle();
  };

  expuesto.estado = "listo";
  showIdle();
  if (params.get("auto") === "1") void run();
}

start().catch((e: unknown) => {
  console.warn(e);
  expuesto.estado = "error";
  expuesto.error = e instanceof Error ? e.message : String(e);
  panel.textContent = t("error", { mensaje: expuesto.error });
});
