// Parte pura de la medición de rendimiento: resúmenes, peor segundo, memoria, validez e informe.
// Sin DOM ni PixiJS: la usan la sonda (perfProbe.ts), medicion.html y scripts/capture, y se prueba
// en Vitest. Los umbrales, los parámetros y los textos vienen de content/capture/medicion.json.
import { percentile } from "./stats.ts";

// ---------------------------------------------------------------------------
// Configuración (content/capture/medicion.json)
// ---------------------------------------------------------------------------

export type Calidad = "alta" | "baja";

export interface MedicionConfig {
  escenario: string;
  pisos: number[];
  calidades: Calidad[];
  segundos: number;
  calentamientoS: number;
  fotogramasSinVsync: number;
  fotogramasSinVsyncSoftware: number;
  umbralFotogramaLargoMs: number;
  ventanaPeorSegundoMs: number;
  proyeccionesCanvas: { w: number; h: number; dpr: number }[];
  definiciones: Record<string, string>;
  validez: Record<"ac06" | "software" | "escritorio" | "dispositivo" | "gpuNoDisponible" | "llamadasDeDibujo" | "memoria", string>;
  avisos: Record<string, string>;
  textos: Record<string, string>;
}

const VALIDEZ_KEYS = ["ac06", "software", "escritorio", "dispositivo", "gpuNoDisponible", "llamadasDeDibujo", "memoria"] as const;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isPos = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;

function strings(v: unknown, campo: string, errores: string[]): Record<string, string> {
  if (!isObj(v) || Object.entries(v).some(([, s]) => typeof s !== "string" || s === "")) {
    errores.push(`${campo}: debe ser un objeto de cadenas no vacías`);
    return {};
  }
  return v as Record<string, string>;
}

/** Valida medicion.json. Lanza con todos los errores juntos. */
export function parseMedicionConfig(raw: unknown): MedicionConfig {
  const e: string[] = [];
  const o = isObj(raw) ? raw : {};
  if (typeof o["escenario"] !== "string" || !o["escenario"]) e.push("escenario: falta");
  const pisos = o["pisos"];
  if (!Array.isArray(pisos) || !pisos.length || pisos.some((p) => !Number.isInteger(p) || p < 1) || new Set(pisos).size !== pisos.length) e.push("pisos: lista no vacía de enteros ≥ 1 sin repetir");
  const calidades = o["calidades"];
  if (!Array.isArray(calidades) || !calidades.length || calidades.some((c) => c !== "alta" && c !== "baja") || new Set(calidades).size !== calidades.length) e.push("calidades: lista no vacía de «alta» | «baja» sin repetir");
  for (const k of ["segundos", "fotogramasSinVsync", "fotogramasSinVsyncSoftware", "umbralFotogramaLargoMs", "ventanaPeorSegundoMs"]) if (!isPos(o[k])) e.push(`${k}: número > 0`);
  if (typeof o["calentamientoS"] !== "number" || !(o["calentamientoS"] >= 0)) e.push("calentamientoS: número ≥ 0");
  const proy = o["proyeccionesCanvas"];
  if (!Array.isArray(proy) || proy.some((p) => !isObj(p) || !isPos(p["w"]) || !isPos(p["h"]) || !isPos(p["dpr"]))) e.push("proyeccionesCanvas: lista de { w, h, dpr } > 0");
  const definiciones = strings(o["definiciones"], "definiciones", e);
  const validezTxt = strings(o["validez"], "validez", e);
  for (const k of VALIDEZ_KEYS) if (!(k in validezTxt)) e.push(`validez.${k}: falta`);
  const avisos = strings(o["avisos"], "avisos", e);
  const textos = strings(o["textos"], "textos", e);
  if (e.length) throw new Error(`medicion.json no es válido:\n- ${e.join("\n- ")}`);
  return { ...(o as unknown as MedicionConfig), definiciones, validez: validezTxt as MedicionConfig["validez"], avisos, textos };
}

export interface EscenarioPeorCaso {
  lampOn?: boolean;
  halo?: boolean;
  followPath?: boolean;
  flat?: boolean;
  lights?: Record<string, boolean>;
  settings?: { reduceFlicker?: boolean; quality?: string };
}

/**
 * Comprueba que el escenario de medida es de verdad el peor caso (RD-2): ninguna luz apagada,
 * lámpara y halo, parpadeo sin reducir, Daniel siguiendo el guion, sin albedo plano.
 * Recibe el escenario ya combinado con los valores por defecto. Devuelve los fallos.
 */
export function peorCasoErrors(s: EscenarioPeorCaso): string[] {
  const out: string[] = [];
  const off = Object.entries(s.lights ?? {}).filter(([, on]) => !on).map(([id]) => id);
  if (off.length) out.push(`luces apagadas: ${off.join(", ")}`);
  if (s.lampOn !== true) out.push("lampOn debe ser true (cono)");
  if (s.halo !== true) out.push("halo debe ser true");
  if (s.followPath !== true) out.push("followPath debe ser true (Daniel caminando con guion)");
  if (s.flat === true) out.push("flat debe ser false");
  if (s.settings?.reduceFlicker !== false) out.push("settings.reduceFlicker debe ser false");
  return out;
}

/** Sustituye `{clave}` en un texto de medicion.json. */
export function fill(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

// ---------------------------------------------------------------------------
// Resúmenes
// ---------------------------------------------------------------------------

export interface Summary {
  n: number;
  mean: number;
  p50: number;
  p95: number;
  p99: number;
  max: number;
  /** % de muestras por encima del umbral de fotograma largo. */
  pctLargos: number;
}

export function summarize(values: readonly number[], umbralLargoMs: number): Summary {
  const n = values.length;
  if (n === 0) return { n: 0, mean: NaN, p50: NaN, p95: NaN, p99: NaN, max: NaN, pctLargos: NaN };
  const s = [...values].sort((a, b) => a - b);
  const sum = s.reduce((a, v) => a + v, 0);
  return {
    n,
    mean: sum / n,
    p50: percentile(s, 50),
    p95: percentile(s, 95),
    p99: percentile(s, 99),
    max: s[n - 1] as number,
    pctLargos: (100 * s.filter((v) => v > umbralLargoMs).length) / n,
  };
}

export function median(values: readonly number[]): number {
  return percentile([...values].sort((a, b) => a - b), 50);
}

export interface WorstSecond {
  /** Fotogramas completados en la peor ventana, llevados a fotogramas por segundo. */
  fps: number;
  /** Inicio de esa ventana (ms desde el primer fotograma). */
  startMs: number;
}

/**
 * Peor ventana deslizante de `windowMs` que empieza en cada fotograma y cabe entera en la
 * grabación. Con menos de una ventana de datos devuelve la media global.
 */
export function worstSecond(timestampsMs: readonly number[], windowMs: number): WorstSecond {
  const n = timestampsMs.length;
  if (n < 2) return { fps: 0, startMs: 0 };
  const t0 = timestampsMs[0] as number;
  const last = timestampsMs[n - 1] as number;
  if (last - t0 < windowMs) return { fps: ((n - 1) * 1000) / (last - t0 || 1), startMs: 0 };
  let best = Infinity;
  let bestStart = 0;
  let j = 0;
  for (let i = 0; i < n; i++) {
    const start = timestampsMs[i] as number;
    if (start + windowMs > last) break;
    if (j < i) j = i;
    while (j < n && (timestampsMs[j] as number) < start + windowMs) j++;
    const count = j - i;
    if (count < best) {
      best = count;
      bestStart = start - t0;
    }
  }
  return { fps: (best * 1000) / windowMs, startMs: bestStart };
}

/** FPS medio a partir de marcas de tiempo (n − 1 intervalos). */
export function meanFps(timestampsMs: readonly number[]): number {
  const n = timestampsMs.length;
  if (n < 2) return 0;
  const span = (timestampsMs[n - 1] as number) - (timestampsMs[0] as number);
  return span > 0 ? ((n - 1) * 1000) / span : 0;
}

// ---------------------------------------------------------------------------
// Memoria (RD-10)
// ---------------------------------------------------------------------------

export interface MemoryInput {
  /** KitSource.textureBytes() + Pipeline.rtBytes() (RGBA8 estimado). */
  estimacionJuego: number;
  /** Suma RGBA8 de las texturas que gestiona Pixi (sin mipmaps); null si no se pudo leer. */
  texturasGestionadasPixi: number | null;
  /** Tamaño físico del canvas (búfer de dibujo), en píxeles. */
  canvasWidth: number;
  canvasHeight: number;
}

export interface MemoryReport {
  texturasYRenderTargets: { bytes: number; mb: number };
  texturasGestionadasPixi: { bytes: number | null; mb: number | null };
  canvasFisico: { ancho: number; alto: number; bytesPorBufer: number; mbPorBufer: number; mbDobleBufer: number; mbTripleBufer: number };
  /** Texturas (la mayor de las dos lecturas) + búfer del canvas, con uno y con tres búferes. */
  totalConUnBufer: { mb: number };
  totalConTripleBufer: { mb: number };
}

const MB = 1024 * 1024;
const r2 = (v: number): number => Math.round(v * 100) / 100;

export function canvasBytes(width: number, height: number): number {
  return width * height * 4;
}

export function memoryReport(m: MemoryInput): MemoryReport {
  const buf = canvasBytes(m.canvasWidth, m.canvasHeight);
  const tex = Math.max(m.estimacionJuego, m.texturasGestionadasPixi ?? 0);
  return {
    texturasYRenderTargets: { bytes: m.estimacionJuego, mb: r2(m.estimacionJuego / MB) },
    texturasGestionadasPixi: { bytes: m.texturasGestionadasPixi, mb: m.texturasGestionadasPixi === null ? null : r2(m.texturasGestionadasPixi / MB) },
    canvasFisico: { ancho: m.canvasWidth, alto: m.canvasHeight, bytesPorBufer: buf, mbPorBufer: r2(buf / MB), mbDobleBufer: r2((2 * buf) / MB), mbTripleBufer: r2((3 * buf) / MB) },
    totalConUnBufer: { mb: r2((tex + buf) / MB) },
    totalConTripleBufer: { mb: r2((tex + 3 * buf) / MB) },
  };
}

/** Búfer del canvas si la presentación fuera a la resolución física de estos viewports. */
export function canvasProjections(vps: readonly { w: number; h: number; dpr: number }[]): { viewportCss: string; dpr: number; canvasFisico: string; mbPorBufer: number; mbTripleBufer: number }[] {
  return vps.map((v) => {
    const w = Math.round(v.w * v.dpr);
    const h = Math.round(v.h * v.dpr);
    return { viewportCss: `${v.w}x${v.h}`, dpr: v.dpr, canvasFisico: `${w}x${h}`, mbPorBufer: r2(canvasBytes(w, h) / MB), mbTripleBufer: r2((3 * canvasBytes(w, h)) / MB) };
  });
}

// ---------------------------------------------------------------------------
// Validez: para qué sirve cada cifra. Nunca dice que AC-06 se cumple.
// ---------------------------------------------------------------------------

export type Perfil = "gpu" | "ci" | "dispositivo";

export interface ValidezInput {
  perfil: Perfil;
  /** Cadena UNMASKED_RENDERER. */
  renderer: string;
  /** Lo que marcó la persona en medicion.html. La herramienta no lo comprueba. */
  declaradoPrimario: boolean;
  gpuTimerDisponible: boolean;
}

const SOFTWARE_RE = /SwiftShader|llvmpipe|Software/i;

export function isSoftware(perfil: Perfil, renderer: string): boolean {
  return perfil === "ci" || SOFTWARE_RE.test(renderer);
}

export interface Validez {
  /** Siempre false: ninguna salida de la herramienta es un veredicto de AC-06. */
  decideAC06: false;
  AC06: string;
  renderPorSoftware: boolean;
  declaradoPrimario: boolean;
  cpuMs: string;
  gpuMs: string;
  sinVsyncMs: string;
  fpsYPeorSegundo: string;
  llamadasDeDibujo: string;
  memoria: string;
}

export function validez(i: ValidezInput, txt: MedicionConfig["validez"]): Validez {
  const software = isSoftware(i.perfil, i.renderer);
  const tiempo = software ? txt.software : i.perfil === "dispositivo" ? txt.dispositivo : txt.escritorio;
  return {
    decideAC06: false,
    AC06: txt.ac06,
    renderPorSoftware: software,
    declaradoPrimario: i.declaradoPrimario,
    cpuMs: tiempo,
    gpuMs: i.gpuTimerDisponible ? tiempo : txt.gpuNoDisponible,
    sinVsyncMs: tiempo,
    fpsYPeorSegundo: tiempo,
    llamadasDeDibujo: txt.llamadasDeDibujo,
    memoria: txt.memoria,
  };
}

// ---------------------------------------------------------------------------
// Datos crudos de la sonda → informe
// ---------------------------------------------------------------------------

export interface PassRaw {
  nombre: string;
  /** Una muestra por fotograma en que la pasada se ejecutó. */
  cpuMs: number[];
  drawCalls: number[];
  /** Sólo fotogramas con consulta por pasada resuelta sin disjoint. */
  gpuMs: number[];
}

export interface FrameRaw {
  /** Marcas de rAF (ms). */
  tsMs: number[];
  cpuMs: number[];
  /** Llamadas de dibujo por fotograma (DrawCallCounter.countDuring sobre app.render). */
  drawCalls: number[];
  /** Fotogramas con consulta de fotograma completo resuelta sin disjoint. */
  gpuMs: number[];
  /** Suma de las consultas por pasada, en los fotogramas alternos. */
  gpuSumaPasadasMs: number[];
}

export interface PerfRaw {
  calidad: string;
  segundos: number;
  renderer: string;
  relojResolucionMs: number;
  /** MAX_TEXTURE_IMAGE_UNITS: Pixi parte los lotes de sprites según este límite. */
  maxUnidadesDeTextura: number;
  gpuTimer: { disponible: boolean; motivo: string; emitidas: number; resueltas: number; descartadasPorDisjoint: number };
  frame: FrameRaw;
  /** En orden de primera aparición dentro del fotograma. */
  pasadas: PassRaw[];
  sinVsync: { n: number; porFotogramaMs: number[]; loteMs: number; lotePorFotogramaMs: number };
  memoria: MemoryInput;
  /** Veces que la página pasó a segundo plano durante la medida. */
  vecesOculta: number;
}

export type GpuSummary = Summary | { disponible: false; motivo: string };

export interface PassReport {
  nombre: string;
  cpuMs: { mean: number; p95: number };
  gpuMs: Summary | null;
  llamadasDeDibujo: { mediana: number; maximo: number };
}

export interface LevelReport {
  calidad: string;
  segundosMedidos: number;
  fotogramas: number;
  fpsMedio: number;
  peorSegundo: WorstSecond;
  intervaloRaf: Summary;
  cpuMs: Summary;
  gpuMs: GpuSummary;
  gpuSumaPasadasMs: Summary | null;
  gpuTimer: PerfRaw["gpuTimer"];
  relojResolucionMs: number;
  sinVsyncMs: { porFotograma: Summary; loteMsPorFotograma: number };
  llamadasDeDibujo: { mediana: number; maximo: number };
  maxUnidadesDeTextura: number;
  pasadas: PassReport[];
  memoria: MemoryReport;
  vecesOculta: number;
}

export interface Umbrales {
  umbralFotogramaLargoMs: number;
  ventanaPeorSegundoMs: number;
}

const drawStats = (dc: readonly number[]): { mediana: number; maximo: number } => ({ mediana: dc.length ? median(dc) : NaN, maximo: dc.length ? dc.reduce((a, v) => Math.max(a, v), -Infinity) : NaN });

export function aggregateLevel(raw: PerfRaw, u: Umbrales): LevelReport {
  const n = raw.frame.tsMs.length;
  const sum = (v: readonly number[]): Summary => summarize(v, u.umbralFotogramaLargoMs);
  const intervals: number[] = [];
  for (let i = 1; i < n; i++) intervals.push((raw.frame.tsMs[i] as number) - (raw.frame.tsMs[i - 1] as number));
  return {
    calidad: raw.calidad,
    segundosMedidos: n > 1 ? ((raw.frame.tsMs[n - 1] as number) - (raw.frame.tsMs[0] as number)) / 1000 : 0,
    fotogramas: n,
    fpsMedio: meanFps(raw.frame.tsMs),
    peorSegundo: worstSecond(raw.frame.tsMs, u.ventanaPeorSegundoMs),
    intervaloRaf: sum(intervals),
    cpuMs: sum(raw.frame.cpuMs),
    gpuMs: raw.frame.gpuMs.length ? sum(raw.frame.gpuMs) : { disponible: false, motivo: raw.gpuTimer.motivo },
    gpuSumaPasadasMs: raw.frame.gpuSumaPasadasMs.length ? sum(raw.frame.gpuSumaPasadasMs) : null,
    gpuTimer: raw.gpuTimer,
    relojResolucionMs: raw.relojResolucionMs,
    sinVsyncMs: { porFotograma: sum(raw.sinVsync.porFotogramaMs), loteMsPorFotograma: raw.sinVsync.lotePorFotogramaMs },
    llamadasDeDibujo: drawStats(raw.frame.drawCalls),
    maxUnidadesDeTextura: raw.maxUnidadesDeTextura,
    pasadas: raw.pasadas.map((p) => {
      const c = sum(p.cpuMs);
      return { nombre: p.nombre, cpuMs: { mean: c.mean, p95: c.p95 }, gpuMs: p.gpuMs.length ? sum(p.gpuMs) : null, llamadasDeDibujo: drawStats(p.drawCalls) };
    }),
    memoria: memoryReport(raw.memoria),
    vecesOculta: raw.vecesOculta,
  };
}

export interface Medida extends LevelReport {
  piso: number;
}

export interface MasCaro {
  calidad: string;
  criterio: "gpuMs.p50" | "sinVsyncMs.p50";
  piso: number;
  valorMs: number;
  porPiso: Record<string, number>;
  /** (máx − mín) / mín entre pisos. */
  diferenciaRelativa: number;
}

/** Piso más caro por calidad (AC-06: «cuál es se sabrá al medir los cinco»). */
export function masCaro(medidas: readonly Medida[]): MasCaro[] {
  const out: MasCaro[] = [];
  for (const calidad of [...new Set(medidas.map((m) => m.calidad))]) {
    const ms = medidas.filter((m) => m.calidad === calidad);
    const conGpu = ms.every((m) => "p50" in m.gpuMs);
    const valor = (m: Medida): number => (conGpu && "p50" in m.gpuMs ? m.gpuMs.p50 : m.sinVsyncMs.porFotograma.p50);
    const vals = ms.map((m) => ({ piso: m.piso, v: valor(m) })).filter((x) => Number.isFinite(x.v));
    if (!vals.length) continue;
    const top = vals.reduce((a, b) => (b.v > a.v ? b : a));
    const min = vals.reduce((a, b) => (b.v < a.v ? b : a));
    out.push({
      calidad,
      criterio: conGpu ? "gpuMs.p50" : "sinVsyncMs.p50",
      piso: top.piso,
      valorMs: top.v,
      porPiso: Object.fromEntries(vals.map((x) => [String(x.piso), x.v])),
      diferenciaRelativa: min.v > 0 ? (top.v - min.v) / min.v : NaN,
    });
  }
  return out;
}

export interface ReportMeta {
  fecha: string;
  perfil: Perfil;
  build: string | null;
  ronda?: number;
  segundosPedidos: number;
  renderer: Record<string, unknown> & { cadena: string };
  pantalla?: Record<string, unknown>;
  dispositivo?: string;
  declaradoPrimario: boolean;
}

export interface Report {
  herramienta: "medicion-rendimiento";
  fecha: string;
  perfil: Perfil;
  build: string | null;
  ronda?: number;
  escenario: string;
  segundosPedidos: number;
  umbralFotogramaLargoMs: number;
  ventanaPeorSegundoMs: number;
  dispositivo?: string;
  renderer: ReportMeta["renderer"];
  pantalla?: Record<string, unknown>;
  validez: Validez;
  definiciones: Record<string, string>;
  medidas: Medida[];
  pisoMasCaro: MasCaro[];
  memoriaProyeccionMovil: ReturnType<typeof canvasProjections>;
  avisos: string[];
}

export function buildReport(cfg: MedicionConfig, meta: ReportMeta, medidas: Medida[]): Report {
  const software = isSoftware(meta.perfil, meta.renderer.cadena);
  const gpuTimer = medidas.some((m) => m.gpuTimer.resueltas > 0);
  const ocultas = medidas.reduce((a, m) => a + m.vecesOculta, 0);
  const a = cfg.avisos;
  const avisos: string[] = [];
  const add = (k: string, vars?: Record<string, string | number>): void => {
    const t = a[k];
    if (t) avisos.push(fill(t, vars));
  };
  if (ocultas > 0) add("oculta", { n: ocultas });
  if (software) add("software");
  if (meta.perfil === "dispositivo") add("termico");
  else {
    add("maquinaCompartida");
    add("sinLimiteCpu");
  }
  add("sinParticulas");
  return {
    herramienta: "medicion-rendimiento",
    fecha: meta.fecha,
    perfil: meta.perfil,
    build: meta.build,
    ...(meta.ronda !== undefined ? { ronda: meta.ronda } : {}),
    escenario: cfg.escenario,
    segundosPedidos: meta.segundosPedidos,
    umbralFotogramaLargoMs: cfg.umbralFotogramaLargoMs,
    ventanaPeorSegundoMs: cfg.ventanaPeorSegundoMs,
    ...(meta.dispositivo !== undefined ? { dispositivo: meta.dispositivo } : {}),
    renderer: meta.renderer,
    ...(meta.pantalla ? { pantalla: meta.pantalla } : {}),
    validez: validez({ perfil: meta.perfil, renderer: meta.renderer.cadena, declaradoPrimario: meta.declaradoPrimario, gpuTimerDisponible: gpuTimer }, cfg.validez),
    definiciones: cfg.definiciones,
    medidas,
    pisoMasCaro: masCaro(medidas),
    memoriaProyeccionMovil: canvasProjections(cfg.proyeccionesCanvas),
    avisos,
  };
}

/** Forma de `metricas.json › rendimiento` (RUBRICA M12–M15): una fila por piso y calidad. */
export function rubricSummary(r: Report): Record<string, unknown> {
  const p = (s: Summary): { p50: number; p95: number } => ({ p50: s.p50, p95: s.p95 });
  return {
    fuente: "rendimiento.json",
    escenario: r.escenario,
    renderer: r.renderer.cadena,
    AC06: r.validez.AC06,
    validezTiempos: r.validez.cpuMs,
    frame: r.medidas.map((m) => ({
      piso: m.piso,
      calidad: m.calidad,
      cpuMs: p(m.cpuMs),
      gpuMs: "p50" in m.gpuMs ? p(m.gpuMs) : null,
      sinVsyncMs: p(m.sinVsyncMs.porFotograma),
    })),
    largos: r.medidas.map((m) => ({ piso: m.piso, calidad: m.calidad, umbralMs: r.umbralFotogramaLargoMs, pctIntervaloRaf: m.intervaloRaf.pctLargos, fpsMedio: m.fpsMedio, peorSegundoFps: m.peorSegundo.fps })),
    draw_calls: r.medidas.map((m) => ({ piso: m.piso, calidad: m.calidad, ...m.llamadasDeDibujo, maxUnidadesDeTextura: m.maxUnidadesDeTextura, porPasada: Object.fromEntries(m.pasadas.map((x) => [x.nombre, x.llamadasDeDibujo])) })),
    texturas: r.medidas[0] ? r.medidas[0].memoria : null,
    pisoMasCaro: r.pisoMasCaro,
  };
}
