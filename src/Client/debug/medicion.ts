// Página de medición en dispositivo (medicion.html). Herramienta de QA, no es el juego.
// Corre el escenario de peor caso en cada piso y calidad con la sonda de perfProbe.ts y enseña
// las cifras con el JSON copiable y descargable. No decide AC-06: da los datos a quien mide.
// Parámetros y textos: content/capture/medicion.json. Para pruebas cortas admite en la URL
// ?s=<segundos>&n=<fotogramas sin vsync>&pisos=1,5&calidades=alta&auto=1.
// RD-110: cada medida se guarda en localStorage según acaba y se recupera al recargar (si el
// navegador no deja guardar, la página funciona igual); «Iniciar» pide pantalla completa; al
// terminar, la tabla va arriba.
// RD-204: una medida cortada (recarga, pestaña cerrada) se puede seguir: «Seguir» mide sólo lo que
// falta y lo añade al mismo guardado. «Repetir» pide confirmación antes de borrar lo guardado.
import { VERSION } from "pixi.js";
import medicionJson from "../../../content/capture/medicion.json";
import simulation from "../../../content/balance/simulation.json";
import { createRenderer, rendererInfo } from "../../Render/createRenderer.ts";
import { App, loadAppKit, STEP_S } from "../app.ts";
import { FixedLoop } from "../loop.ts";
import display from "../../../content/balance/display.json";
import { bindWorldCanvas } from "../layout.ts";
import { installCaptureHook } from "./captureHook.ts";
import type { ProbeOptions } from "./perfProbe.ts";
import { aggregateLevel, buildReport, fill, isSoftware, parseGuardado, parseMedicionConfig, reportFromGuardado, type Calidad, type Guardado, type PerfRaw, type Report, type ReportMeta } from "./perfReport.ts";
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
  /** Medidas guardadas en localStorage en la ejecución en curso o recuperada. */
  guardadas: number;
  /** Lo recuperado al cargar la página; null si no había nada. */
  recuperado: { medidas: number; total: number; terminado: boolean } | null;
  /** Medida cortada que se puede seguir con «Seguir» (RD-204); null si no hay. */
  continuable: { hechas: number; total: number } | null;
  /** La última ejecución siguió una medida cortada en vez de empezar de cero. */
  continuada: boolean;
  /** Resultado de requestFullscreen en el último «Iniciar»; null si no se pidió. */
  pantallaCompleta: boolean | null;
  puedeGuardar: boolean;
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

const expuesto: Expuesto = { estado: "cargando", resultado: null, error: null, guardadas: 0, recuperado: null, continuable: null, continuada: false, pantallaCompleta: null, puedeGuardar: false };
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

// Admite null: JSON.stringify convierte NaN en null y lo recuperado de localStorage lo trae así.
const fmt = (v: number | null | undefined, d = 1): string => (typeof v === "number" && Number.isFinite(v) ? v.toFixed(d).replace(".", ",") : t("noDisponible"));

// Adaptador de almacenamiento: nunca lanza; si localStorage no existe o está lleno, no guarda.
const store = {
  read(): string | null {
    try {
      return window.localStorage.getItem(cfg.claveGuardado);
    } catch {
      return null;
    }
  },
  write(v: string): boolean {
    try {
      window.localStorage.setItem(cfg.claveGuardado, v);
      return true;
    } catch {
      return false;
    }
  },
  clear(): void {
    try {
      window.localStorage.removeItem(cfg.claveGuardado);
    } catch {
      /* nada que borrar */
    }
  },
  works(): boolean {
    try {
      const k = `${cfg.claveGuardado}.prueba`;
      window.localStorage.setItem(k, "1");
      window.localStorage.removeItem(k);
      return true;
    } catch {
      return false;
    }
  },
};

/** Pide pantalla completa dentro del gesto; tolera navegadores sin la API o que la rechacen. */
function pedirPantallaCompleta(): Promise<boolean> {
  try {
    const de = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
    if (document.fullscreenElement) return Promise.resolve(true);
    if (typeof de.requestFullscreen === "function") {
      return de.requestFullscreen({ navigationUI: "hide" }).then(
        () => true,
        () => false,
      );
    }
    if (typeof de.webkitRequestFullscreen === "function") {
      de.webkitRequestFullscreen();
      return Promise.resolve(true);
    }
  } catch {
    /* sin pantalla completa */
  }
  return Promise.resolve(false);
}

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
  const loop = new FixedLoop(STEP_S, simulation.maxFrameDtSeconds, () => {}, () => {});
  installCaptureHook(app, canvas, loop, counter, new FrameStats(), performance.now());
  // Mismo ajuste del canvas que el juego (regla de escala de R-01).
  bindWorldCanvas(canvas, display, (fit) => {
    app.resize(fit);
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
  /** Orden de las medidas: por piso y, dentro de cada piso, por calidad. */
  const plan: { piso: number; calidad: Calidad }[] = pisos.flatMap((piso) => calidades.map((calidad) => ({ piso, calidad })));
  const clave = (m: { piso: number; calidad: string }): string => `${m.piso}|${m.calidad}`;

  let dispositivo = "";
  let primario = false;
  let json = "";
  let jsonUrl = "";
  expuesto.puedeGuardar = store.works();

  const publish = (report: Report): void => {
    json = JSON.stringify(report, null, 2);
    if (jsonUrl) URL.revokeObjectURL(jsonUrl);
    jsonUrl = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    expuesto.resultado = report;
  };

  /**
   * Una medida guardada sin terminar se puede seguir si es del mismo plan (pisos, calidades y
   * segundos de esta URL) y el navegador deja guardar: si no, sólo cabe repetirla.
   */
  const continuable = (g: Guardado | null): Guardado | null => {
    if (!g || g.terminado || !expuesto.puedeGuardar || g.total !== total || g.meta.segundosPedidos !== segundos) return null;
    const enPlan = new Set(plan.map(clave));
    const hechas = new Set(g.medidas.map(clave));
    if (g.medidas.some((m) => !enPlan.has(clave(m))) || hechas.size !== g.medidas.length || hechas.size >= total) return null;
    return g;
  };
  let pendiente: Guardado | null = null;
  const marcarPendiente = (g: Guardado | null): void => {
    pendiente = continuable(g);
    expuesto.continuable = pendiente ? { hechas: pendiente.medidas.length, total } : null;
  };

  // Recuperar lo guardado por una ejecución anterior (terminada o cortada por una recarga).
  const previo = parseGuardado(store.read());
  if (previo && previo.medidas.length) {
    dispositivo = previo.meta.dispositivo ?? "";
    primario = previo.meta.declaradoPrimario;
    publish(reportFromGuardado(cfg, previo));
    expuesto.recuperado = { medidas: previo.medidas.length, total: previo.total, terminado: previo.terminado };
    expuesto.guardadas = previo.medidas.length;
    marcarPendiente(previo);
  }

  const metaNow = (avisos: NonNullable<ReportMeta["avisos"]>): ReportMeta => ({
    fecha: new Date().toISOString(),
    perfil: "dispositivo",
    build: __BUILD_SHA__,
    segundosPedidos: segundos,
    renderer: { cadena: info.gpu, vendor: info.vendor, pixi: VERSION, webgl: info.webglVersion, userAgent: navigator.userAgent },
    pantalla: { dpr: window.devicePixelRatio, pantallaCss: { ancho: screen.width, alto: screen.height }, canvasFisico: { width: canvas.width, height: canvas.height }, pantallaCompleta: expuesto.pantallaCompleta },
    dispositivo,
    declaradoPrimario: primario,
    avisos,
  });

  // run() pide la pantalla completa antes de su primer await: los botones lo llaman dentro del gesto.
  const goButton = (again: boolean): HTMLElement => {
    const box = el("div", undefined, "acciones");
    const go = el("button", again ? t("repetir") : t("iniciar"));
    go.id = "go";
    go.onclick = () => {
      // RD-204: con medidas guardadas, «Repetir» las borraría: primero se confirma.
      if (expuesto.guardadas === 0) {
        void run(false);
        return;
      }
      const aviso = el("div", t("confirmarRepetir", { k: expuesto.guardadas }), "aviso");
      const si = el("button", t("borrarYRepetir"));
      si.id = "go-confirmar";
      si.onclick = () => void run(false);
      const no = el("button", t("cancelar"));
      no.id = "go-cancelar";
      no.onclick = () => box.replaceChildren(go);
      box.replaceChildren(aviso, si, no);
    };
    box.append(go);
    return box;
  };

  const exportActions = (): HTMLElement => {
    const row = el("div", undefined, "acciones");
    if (pendiente) {
      // Arriba, junto a la tabla: es lo primero que hay que poder pulsar tras una recarga (RD-204).
      const seguir = el("button", t("seguir", { i: pendiente.medidas.length + 1, n: total }));
      seguir.id = "seguir";
      seguir.onclick = () => void run(true);
      row.append(seguir);
    }
    const copy = el("button", t("copiar"));
    copy.id = "copy";
    copy.onclick = () => void copyJson(copy);
    const a = el("a", t("descargar"), "boton");
    a.id = "download";
    a.href = jsonUrl;
    a.download = `medicion-${(expuesto.resultado?.fecha ?? "").replace(/[:.]/g, "-")}.json`;
    row.append(copy, a);
    if (expuesto.guardadas > 0) {
      const del = el("button", t("borrar"));
      del.id = "borrar";
      del.onclick = () => {
        store.clear();
        expuesto.guardadas = 0;
        expuesto.recuperado = null;
        marcarPendiente(null);
        document.getElementById("seguir")?.remove();
        del.textContent = t("borrado");
        del.disabled = true;
      };
      row.append(del);
    }
    return row;
  };

  const showIdle = (): void => {
    panel.className = "";
    panel.replaceChildren();
    // Con resultado, la tabla va primero: es lo que hay que ver al acabar (RD-110).
    if (expuesto.resultado) panel.append(resultTable(expuesto.resultado), exportActions(), resultNotes(expuesto.resultado));
    if (expuesto.error) panel.append(el("div", t("error", { mensaje: expuesto.error }), "aviso"));
    panel.append(
      el("h1", t("titulo")),
      el("div", t("descripcion", { medidas: total, segundos, pisos: pisos.join(", "), calidades: calidades.join(", "), minutos: Math.ceil((total * (segundos + cfg.calentamientoS + 2 + (cfg.ablacion.elementos.length * 2 * cfg.ablacion.alternancias * cfg.ablacion.fotogramasPorBloque) / 60)) / 60) })),
      el("div", t("instrucciones")),
      el("div", t("noDecide"), "aviso"),
    );
    if (!expuesto.puedeGuardar) panel.append(el("div", t("guardadoSinAcceso"), "aviso"));
    panel.append(el("div", t("gpu", { gpu: info.gpu }), "gpu"), el("div", t("pantalla", { w: canvas.width, h: canvas.height, dpr: fmt(window.devicePixelRatio, 3) }), "gpu"));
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
    panel.append(lab, lab2, goButton(expuesto.resultado !== null));
    panel.scrollTop = 0;
  };

  const resultTable = (r: Report): HTMLElement => {
    const box = el("div", undefined, "resultados");
    box.id = "resultados";
    box.append(el("h1", t("resultados")));
    const table = el("table");
    const head = el("tr");
    const lote = r.medidas[0]?.sinVsyncMs.tamanoLote ?? 0;
    const vars = { umbral: fmt(r.umbralFotogramaLargoMs), factor: fmt(r.factorIntervaloLargo), n: lote };
    for (const k of ["colPiso", "colCalidad", "colFps", "colPeor", "colCpu", "colGpu", "colSinVsync", "colLargos", "colPerdidos", "colEscena", "colDibujos"]) head.append(el("th", t(k, vars)));
    table.append(head);
    for (const m of r.medidas) {
      const row = el("tr");
      const gpu = m.gpuMs as { p50?: number | null; p95?: number | null };
      const pq = m.escena?.cuadrosDeParticula;
      const cells = [
        String(m.piso),
        m.calidad,
        fmt(m.fpsMedio),
        fmt(m.peorSegundo.fps, 0),
        `${fmt(m.cpuMs.p50, 2)} / ${fmt(m.cpuMs.p95, 2)}`,
        "p50" in gpu ? `${fmt(gpu.p50, 2)} / ${fmt(gpu.p95, 2)}` : t("noDisponible"),
        fmt(m.sinVsyncMs.loteMsPorFotograma, 2),
        fmt(m.largos.pct),
        String(m.largos.perdidos),
        m.escena ? `${pq ? fmt(pq.mediana, 0) : t("noDisponible")} / ${m.escena.niebla ? t("si") : t("no")}` : t("noDisponible"),
        `${m.llamadasDeDibujo.mediana} / ${m.llamadasDeDibujo.maximo}`,
      ];
      for (const c of cells) row.append(el("td", c));
      table.append(row);
    }
    box.append(table);
    const mem = r.medidas[0]?.memoria;
    if (mem) box.append(el("div", t("memoria", { tex: fmt(mem.texturasYRenderTargets.mb, 2), w: mem.canvasFisico.ancho, h: mem.canvasFisico.alto, buf: fmt(mem.canvasFisico.mbPorBufer, 2) }), "gpu"));
    return box;
  };

  const resultNotes = (r: Report): HTMLElement => {
    const box = el("div", undefined, "notas");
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

  /** Mide el plan. Con `seguir`, sólo lo que falta de la medida cortada, en el mismo guardado. */
  const run = async (seguir: boolean): Promise<void> => {
    // Antes de cualquier await, para seguir dentro del gesto de «Iniciar».
    const fullscreen = pedirPantallaCompleta();
    const base = seguir ? pendiente : null;
    expuesto.estado = "midiendo";
    expuesto.resultado = null;
    expuesto.error = null;
    expuesto.recuperado = null;
    expuesto.continuada = base !== null;
    expuesto.guardadas = base ? base.medidas.length : 0;
    marcarPendiente(null);
    let lock: { release: () => Promise<void> } | null = null;
    try {
      lock = (await (navigator as unknown as { wakeLock?: { request: (k: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen")) ?? null;
    } catch {
      lock = null;
    }
    expuesto.pantallaCompleta = await fullscreen;
    // Al seguir, se conservan los avisos de la primera parte y se añade el de continuada.
    const avisos: NonNullable<ReportMeta["avisos"]> = base ? [...(base.meta.avisos ?? [])] : [{ clave: "panel" }];
    if (!expuesto.pantallaCompleta && !avisos.some((a) => a.clave === "sinPantallaCompleta")) avisos.push({ clave: "sinPantallaCompleta" });
    if (base) avisos.push({ clave: "continuada", vars: { desde: base.medidas.length + 1, n: total, fecha: new Date().toISOString() } });
    const g: Guardado = base ?? { version: 1, inicio: new Date().toISOString(), total, terminado: false, meta: metaNow(avisos), medidas: [] };
    const hechas = new Set(g.medidas.map(clave));
    // Una ejecución nueva sustituye a la guardada; al seguir, se escribe encima de la misma.
    if (!base) store.clear();
    const save = (): void => {
      g.meta = metaNow(avisos);
      if (store.write(JSON.stringify(g))) expuesto.guardadas = g.medidas.length;
    };
    panel.className = "run";
    const line1 = el("div");
    const line2 = el("div", undefined, "big");
    panel.replaceChildren(line1, line2);
    try {
      let i = 0;
      for (const { piso, calidad } of plan) {
        i++;
        if (hechas.has(clave({ piso, calidad }))) continue;
        cap.load(cfg.escenario);
        cap.set({ floorGrade: piso });
        line1.textContent = t("progreso", { piso, calidad, i, n: total });
        line2.textContent = t("progresoTiempo", { s: 0, total: segundos });
        const raw = await cap.perf({
          calidad,
          segundos,
          calentamientoS: cfg.calentamientoS,
          fotogramasSinVsync: sinVsync,
          ablacion: cfg.ablacion,
          onAblacion: (k, n) => {
            line2.textContent = t("progresoAblacion", { k, n });
          },
          onProgress: (s) => {
            line2.textContent = t("progresoTiempo", { s: Math.round(s), total: segundos });
          },
        });
        g.medidas.push({ piso, ...aggregateLevel(raw, cfg) });
        save();
      }
      // Tabla y JSON en el orden del plan, aunque parte de las medidas venga de antes de recargar.
      const orden = new Map(plan.map((m, k) => [clave(m), k]));
      g.medidas.sort((a, b) => (orden.get(clave(a)) ?? 0) - (orden.get(clave(b)) ?? 0));
      g.terminado = true;
      save();
      publish(buildReport(cfg, g.meta, g.medidas));
      expuesto.estado = "terminado";
    } catch (e) {
      console.warn(e);
      expuesto.error = e instanceof Error ? e.message : String(e);
      expuesto.estado = "error";
      if (g.medidas.length) publish(buildReport(cfg, { ...g.meta, avisos: [...avisos, { clave: "incompleta", vars: { k: g.medidas.length, n: total } }] }, g.medidas));
      // Lo medido sigue guardado: se puede seguir desde ahí.
      marcarPendiente(g);
    } finally {
      await lock?.release().catch(() => undefined);
    }
    showIdle();
  };

  expuesto.estado = "listo";
  showIdle();
  if (params.get("auto") === "1") void run(false);
}

start().catch((e: unknown) => {
  console.warn(e);
  expuesto.estado = "error";
  expuesto.error = e instanceof Error ? e.message : String(e);
  panel.textContent = t("error", { mensaje: expuesto.error });
});
