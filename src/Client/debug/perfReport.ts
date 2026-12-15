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
  /** Un intervalo de rAF ≥ factor × mediana es un fotograma largo (RD-103). */
  factorIntervaloLargo: number;
  /** Una pasada se publica si su GPU p50 supera factor × el suelo de una consulta vacía (RD-101). */
  factorSueloConsulta: number;
  /** Clave de localStorage de medicion.html (RD-110). */
  claveGuardado: string;
  /** Reparto por ablación (RD-201): bloques alternos encendido/apagado y elementos, en orden. */
  ablacion: { fotogramasPorBloque: number; descartarPorBloque: number; alternancias: number; elementos: ElementoAblacion[] };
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
  if (!isPos(o["factorIntervaloLargo"]) || (o["factorIntervaloLargo"] as number) <= 1) e.push("factorIntervaloLargo: número > 1");
  if (!isPos(o["factorSueloConsulta"]) || (o["factorSueloConsulta"] as number) < 1) e.push("factorSueloConsulta: número ≥ 1");
  if (typeof o["claveGuardado"] !== "string" || !o["claveGuardado"]) e.push("claveGuardado: falta");
  const ab = o["ablacion"];
  if (!isObj(ab) || !Number.isInteger(ab["fotogramasPorBloque"]) || !Number.isInteger(ab["descartarPorBloque"]) || !Number.isInteger(ab["alternancias"]) || !((ab["fotogramasPorBloque"] as number) > (ab["descartarPorBloque"] as number)) || !((ab["descartarPorBloque"] as number) >= 0) || !((ab["alternancias"] as number) >= 1) || !Array.isArray(ab["elementos"]) || ab["elementos"].some((x) => !(ELEMENTOS_ABLACION as readonly unknown[]).includes(x)) || new Set(ab["elementos"]).size !== ab["elementos"].length)
    e.push(`ablacion: { fotogramasPorBloque > descartarPorBloque ≥ 0, alternancias ≥ 1 (enteros), elementos: lista sin repetir de ${ELEMENTOS_ABLACION.join(", ")} }`);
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

export interface LargosReport {
  /** Mediana de los intervalos de rAF: el periodo del vsync si la mayoría de fotogramas llega a tiempo. */
  medianaMs: number;
  factor: number;
  /** factor × mediana. */
  umbralMs: number;
  /** Intervalos. */
  n: number;
  /** Intervalos ≥ umbralMs. */
  largos: number;
  /** % de intervalos largos. */
  pct: number;
  /** Σ max(0, round(intervalo / mediana) − 1): periodos de vsync saltados. */
  perdidos: number;
  /** perdidos / (n + perdidos), en %: fotogramas que debieron mostrarse y no se mostraron. */
  pctPerdidos: number;
}

/**
 * Fotogramas largos y perdidos respecto a la mediana de los intervalos de rAF (RD-103). A 60 Hz los
 * intervalos tiemblan entre ~16 y ~19 ms sin que se pierda nada: un umbral fijo de 18,2 ms los cuenta
 * como largos. Un intervalo es largo si salta al menos un periodo de vsync (≥ factor × mediana, con
 * factor 1,5 a medio camino entre uno y dos periodos). Si la mediana no es el periodo del panel (el
 * equipo va siempre a la mitad), los perdidos se cuentan respecto a ese ritmo: el FPS medio lo delata.
 */
export function largosRelativos(intervalsMs: readonly number[], factor: number): LargosReport {
  const n = intervalsMs.length;
  if (n === 0) return { medianaMs: NaN, factor, umbralMs: NaN, n: 0, largos: 0, pct: NaN, perdidos: 0, pctPerdidos: NaN };
  const med = median(intervalsMs);
  const umbralMs = factor * med;
  let largos = 0;
  let perdidos = 0;
  for (const v of intervalsMs) {
    if (v >= umbralMs) largos++;
    if (med > 0) perdidos += Math.max(0, Math.round(v / med) - 1);
  }
  return { medianaMs: med, factor, umbralMs, n, largos, pct: (100 * largos) / n, perdidos, pctPerdidos: (100 * perdidos) / (n + perdidos) };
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
  /** Consultas que sumó cada muestra de gpuMs (una por renderer.render con ese destino). */
  gpuConsultas: number[];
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
  /**
   * Consulta de tiempo vacía (begin/end sin nada en medio), una por fotograma con consultas por
   * pasada: el coste fijo que añade cada consulta (RD-101).
   */
  gpuSueloMs: number[];
  /**
   * Consulta alrededor de una pasada vacía de Pixi (destino de 1 × 1, limpieza, sin dibujos): el coste
   * fijo de partir una pasada, que es lo que cada consulta por pasada obliga a hacer (RD-101).
   */
  gpuPasadaVaciaMs: number[];
  /** Cuadros de partícula dibujados en cada fotograma (Pipeline.lastFrame.particleQuads); vacío si no se pudo leer. */
  particleQuads: number[];
  /** Fotogramas con la niebla dibujada (Pipeline.lastFrame.fog). */
  fogFrames: number;
}

/** Elementos que la medida por ablación apaga de uno en uno (RD-201). */
export const ELEMENTOS_ABLACION = ["cono", "halo", "niebla", "particulas", "lineaContacto"] as const;
export type ElementoAblacion = (typeof ELEMENTOS_ABLACION)[number];

/** GPU por fotograma en bloques alternos, por elemento: base[k] (encendido) y off[k] (apagado). */
export interface AblacionRaw {
  fotogramasPorBloque: number;
  descartarPorBloque: number;
  alternancias: number;
  elementos: { elemento: ElementoAblacion; base: number[][]; off: number[][] }[];
}

export interface PerfRaw {
  /** Medida por ablación (RD-201); null si no se pidió o no hay consultas de tiempo. */
  ablacion?: AblacionRaw | null;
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

export type EstadoGpuPasada = "medida" | "bajoElRuido" | "sinDato" | "incoherente";

export interface AblacionElemento {
  elemento: ElementoAblacion;
  /** Mediana de los p50 de los bloques con el elemento encendido y apagado. */
  baseP50Ms: number;
  gpuP50Ms: number;
  /** Mediana de las diferencias por pareja de bloques (encendido − apagado): lo que cuesta el elemento. */
  ahorroP50Ms: number;
  /** Recorrido intercuartílico de esas diferencias: el ruido de la medida. */
  dispersionMs: number;
  /** |ahorro| > dispersión: el coste se distingue del ruido. */
  sobreElRuido: boolean;
  pares: number;
}

export interface AblacionReport {
  fotogramasPorBloque: number;
  alternancias: number;
  elementos: AblacionElemento[];
  /** Suma de los ahorros positivos que están sobre el ruido. */
  sumaAhorrosMs: number;
  /** Mediana de las bases de todos los elementos. */
  baseP50Ms: number;
  /** La suma de ahorros no pasa de la base: si pasa, los elementos no son independientes o hay ruido. */
  coherente: boolean;
}

export interface PassReport {
  nombre: string;
  cpuMs: { mean: number; p95: number };
  /** Sólo si la pasada supera factorSueloConsulta × el suelo de una consulta vacía (RD-101). */
  gpuMs: Summary | null;
  /** gpuMs.p50 − consultas × suelo. Orientativo. */
  gpuNetoP50Ms: number | null;
  /** Consultas por fotograma de esta pasada (mediana): composición junta varias llamadas a render. */
  gpuConsultas: number;
  gpuEstado: EstadoGpuPasada;
  llamadasDeDibujo: { mediana: number; maximo: number };
}

export interface EscenaReport {
  /** Mediana y máximo de cuadros de partícula por fotograma; null si la sonda no pudo leerlos. */
  cuadrosDeParticula: { mediana: number; maximo: number } | null;
  /** Fotogramas con niebla dibujada / fotogramas medidos. */
  fotogramasConNiebla: number;
  niebla: boolean;
}

export interface LevelReport {
  calidad: string;
  segundosMedidos: number;
  fotogramas: number;
  fpsMedio: number;
  peorSegundo: WorstSecond;
  /** pctLargos de este resumen usa el umbral FIJO (umbralFotogramaLargoMs). */
  intervaloRaf: Summary;
  /** Largos y perdidos respecto a la mediana (RD-103): la cifra de M13 en pantallas de refresco fijo. */
  largos: LargosReport;
  cpuMs: Summary;
  gpuMs: GpuSummary;
  gpuSumaPasadasMs: Summary | null;
  /** Consulta de tiempo vacía (RD-101); null sin consultas. */
  gpuSueloConsultaMs: Summary | null;
  /** Consulta alrededor de una pasada vacía de Pixi (RD-101); null sin consultas. */
  gpuPasadaVaciaMs: Summary | null;
  /** Suelo por consulta que se resta a cada pasada: el mayor p50 de los dos anteriores. */
  gpuSueloMs: { p50: number; fuente: "consultaVacia" | "pasadaVacia" } | null;
  gpuTimer: PerfRaw["gpuTimer"];
  relojResolucionMs: number;
  /** tamanoLote: fotogramas del bucle; el lote es la cifra útil (RD-102). */
  sinVsyncMs: { porFotograma: Summary; loteMsPorFotograma: number; tamanoLote: number };
  llamadasDeDibujo: { mediana: number; maximo: number };
  maxUnidadesDeTextura: number;
  pasadas: PassReport[];
  /** Reparto por ablación (RD-201); null si no se midió. */
  ablacion: AblacionReport | null;
  memoria: MemoryReport;
  escena: EscenaReport;
  vecesOculta: number;
}

export interface Umbrales {
  umbralFotogramaLargoMs: number;
  ventanaPeorSegundoMs: number;
  factorIntervaloLargo: number;
  factorSueloConsulta: number;
}

/** El suelo por consulta: el mayor p50 entre la consulta vacía y la pasada vacía. */
export function sueloGpu(consultaVacia: Summary | null, pasadaVacia: Summary | null): LevelReport["gpuSueloMs"] {
  const a = consultaVacia && Number.isFinite(consultaVacia.p50) ? consultaVacia.p50 : null;
  const b = pasadaVacia && Number.isFinite(pasadaVacia.p50) ? pasadaVacia.p50 : null;
  if (a === null && b === null) return null;
  return b !== null && (a === null || b >= a) ? { p50: b, fuente: "pasadaVacia" } : { p50: a as number, fuente: "consultaVacia" };
}

/**
 * Publica la GPU de una pasada sólo si su p50 supera factor × (consultas × suelo) (RD-101). Sin suelo
 * medido no se publica: sin él no se sabe cuánto es la consulta. Un suelo de 0 no es fiable (el driver
 * no cobra la consulta vacía): también es «sin dato».
 */
export function gpuPasada(gpuMs: readonly number[], sueloP50: number | null, consultas: number, factor: number, umbralLargoMs: number): Pick<PassReport, "gpuMs" | "gpuNetoP50Ms" | "gpuEstado"> {
  if (!gpuMs.length || sueloP50 === null || !(sueloP50 > 0)) return { gpuMs: null, gpuNetoP50Ms: null, gpuEstado: "sinDato" };
  const s = summarize(gpuMs, umbralLargoMs);
  const k = Math.max(1, consultas);
  if (!(s.p50 > factor * k * sueloP50)) return { gpuMs: null, gpuNetoP50Ms: null, gpuEstado: "bajoElRuido" };
  return { gpuMs: s, gpuNetoP50Ms: s.p50 - k * sueloP50, gpuEstado: "medida" };
}

/**
 * RD-201: lo publicado por pasada no puede sumar más que el fotograma. Si la suma de los netos de
 * las pasadas «medida» pasa del p50 de GPU del fotograma entero, ninguna se publica: se marcan
 * «incoherente» y sin cifra.
 */
export function coherenciaPasadas(pasadas: PassReport[], fotogramaP50: number | null): PassReport[] {
  if (fotogramaP50 === null || !Number.isFinite(fotogramaP50)) return pasadas;
  const suma = pasadas.reduce((s, p) => s + (p.gpuEstado === "medida" && p.gpuNetoP50Ms !== null ? p.gpuNetoP50Ms : 0), 0);
  if (suma <= fotogramaP50) return pasadas;
  return pasadas.map((p) => (p.gpuEstado === "medida" ? { ...p, gpuMs: null, gpuNetoP50Ms: null, gpuEstado: "incoherente" } : p));
}

const quantil = (v: readonly number[], q: number): number => {
  const a = [...v].sort((x, y) => x - y);
  const pos = (a.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return (a[lo] as number) + ((a[hi] as number) - (a[lo] as number)) * (pos - lo);
};

/** Reparto por ablación: por elemento, diferencia por pareja de bloques encendido/apagado. */
export function repartoAblacion(a: AblacionRaw | null | undefined): AblacionReport | null {
  if (!a || !a.elementos.length) return null;
  const elementos: AblacionElemento[] = [];
  const bases: number[] = [];
  for (const e of a.elementos) {
    const diffs: number[] = [];
    const pb: number[] = [];
    const po: number[] = [];
    for (let k = 0; k < Math.min(e.base.length, e.off.length); k++) {
      const b = e.base[k] as number[];
      const o = e.off[k] as number[];
      if (!b.length || !o.length) continue;
      const mb = median(b);
      const mo = median(o);
      pb.push(mb);
      po.push(mo);
      diffs.push(mb - mo);
    }
    if (!diffs.length) continue;
    const ahorro = median(diffs);
    const disp = quantil(diffs, 0.75) - quantil(diffs, 0.25);
    bases.push(median(pb));
    elementos.push({ elemento: e.elemento, baseP50Ms: median(pb), gpuP50Ms: median(po), ahorroP50Ms: ahorro, dispersionMs: disp, sobreElRuido: Math.abs(ahorro) > disp, pares: diffs.length });
  }
  if (!elementos.length) return null;
  const baseP50Ms = median(bases);
  const sumaAhorrosMs = elementos.reduce((x, e) => x + (e.sobreElRuido ? Math.max(0, e.ahorroP50Ms) : 0), 0);
  return { fotogramasPorBloque: a.fotogramasPorBloque, alternancias: a.alternancias, elementos, sumaAhorrosMs, baseP50Ms, coherente: sumaAhorrosMs <= baseP50Ms };
}

const drawStats = (dc: readonly number[]): { mediana: number; maximo: number } => ({ mediana: dc.length ? median(dc) : NaN, maximo: dc.length ? dc.reduce((a, v) => Math.max(a, v), -Infinity) : NaN });

export function aggregateLevel(raw: PerfRaw, u: Umbrales): LevelReport {
  const n = raw.frame.tsMs.length;
  const sum = (v: readonly number[]): Summary => summarize(v, u.umbralFotogramaLargoMs);
  const intervals: number[] = [];
  for (let i = 1; i < n; i++) intervals.push((raw.frame.tsMs[i] as number) - (raw.frame.tsMs[i - 1] as number));
  const consultaVacia = raw.frame.gpuSueloMs.length ? sum(raw.frame.gpuSueloMs) : null;
  const pasadaVacia = raw.frame.gpuPasadaVaciaMs.length ? sum(raw.frame.gpuPasadaVaciaMs) : null;
  const suelo = sueloGpu(consultaVacia, pasadaVacia);
  const pq = raw.frame.particleQuads;
  return {
    calidad: raw.calidad,
    segundosMedidos: n > 1 ? ((raw.frame.tsMs[n - 1] as number) - (raw.frame.tsMs[0] as number)) / 1000 : 0,
    fotogramas: n,
    fpsMedio: meanFps(raw.frame.tsMs),
    peorSegundo: worstSecond(raw.frame.tsMs, u.ventanaPeorSegundoMs),
    intervaloRaf: sum(intervals),
    largos: largosRelativos(intervals, u.factorIntervaloLargo),
    cpuMs: sum(raw.frame.cpuMs),
    gpuMs: raw.frame.gpuMs.length ? sum(raw.frame.gpuMs) : { disponible: false, motivo: raw.gpuTimer.motivo },
    gpuSumaPasadasMs: raw.frame.gpuSumaPasadasMs.length ? sum(raw.frame.gpuSumaPasadasMs) : null,
    gpuSueloConsultaMs: consultaVacia,
    gpuPasadaVaciaMs: pasadaVacia,
    gpuSueloMs: suelo,
    gpuTimer: raw.gpuTimer,
    relojResolucionMs: raw.relojResolucionMs,
    sinVsyncMs: { porFotograma: sum(raw.sinVsync.porFotogramaMs), loteMsPorFotograma: raw.sinVsync.lotePorFotogramaMs, tamanoLote: raw.sinVsync.n },
    llamadasDeDibujo: drawStats(raw.frame.drawCalls),
    maxUnidadesDeTextura: raw.maxUnidadesDeTextura,
    pasadas: coherenciaPasadas(
      raw.pasadas.map((p) => {
        const c = sum(p.cpuMs);
        const k = p.gpuConsultas.length ? median(p.gpuConsultas) : 1;
        return { nombre: p.nombre, cpuMs: { mean: c.mean, p95: c.p95 }, ...gpuPasada(p.gpuMs, suelo?.p50 ?? null, k, u.factorSueloConsulta, u.umbralFotogramaLargoMs), gpuConsultas: k, llamadasDeDibujo: drawStats(p.drawCalls) };
      }),
      raw.frame.gpuMs.length ? sum(raw.frame.gpuMs).p50 : null,
    ),
    ablacion: repartoAblacion(raw.ablacion),
    memoria: memoryReport(raw.memoria),
    escena: { cuadrosDeParticula: pq.length ? drawStats(pq) : null, fotogramasConNiebla: raw.frame.fogFrames, niebla: raw.frame.fogFrames > 0 },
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
  /** Avisos de medicion.json que sólo conoce quien llama (p. ej. medida incompleta o sin pantalla completa). */
  avisos?: { clave: string; vars?: Record<string, string | number> }[];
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
  factorIntervaloLargo: number;
  factorSueloConsulta: number;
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
  for (const x of meta.avisos ?? []) add(x.clave, x.vars);
  if (software) add("software");
  if (meta.perfil === "dispositivo") add("termico");
  else {
    add("maquinaCompartida");
    add("sinLimiteCpu");
  }
  add("sinHud");
  add("sinVsyncLimite");
  return {
    herramienta: "medicion-rendimiento",
    fecha: meta.fecha,
    perfil: meta.perfil,
    build: meta.build,
    ...(meta.ronda !== undefined ? { ronda: meta.ronda } : {}),
    escenario: cfg.escenario,
    segundosPedidos: meta.segundosPedidos,
    umbralFotogramaLargoMs: cfg.umbralFotogramaLargoMs,
    factorIntervaloLargo: cfg.factorIntervaloLargo,
    factorSueloConsulta: cfg.factorSueloConsulta,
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
      sinVsyncMs: { loteMsPorFotograma: m.sinVsyncMs.loteMsPorFotograma, tamanoLote: m.sinVsyncMs.tamanoLote, porFotogramaP50: m.sinVsyncMs.porFotograma.p50 },
    })),
    largos: r.medidas.map((m) => ({
      piso: m.piso,
      calidad: m.calidad,
      criterio: `intervalo de rAF ≥ ${m.largos.factor} × mediana`,
      medianaMs: m.largos.medianaMs,
      pct: m.largos.pct,
      fotogramasPerdidos: m.largos.perdidos,
      pctPerdidos: m.largos.pctPerdidos,
      pctSobreUmbralFijo: { umbralMs: r.umbralFotogramaLargoMs, pct: m.intervaloRaf.pctLargos },
      fpsMedio: m.fpsMedio,
      peorSegundoFps: m.peorSegundo.fps,
    })),
    draw_calls: r.medidas.map((m) => ({ piso: m.piso, calidad: m.calidad, ...m.llamadasDeDibujo, maxUnidadesDeTextura: m.maxUnidadesDeTextura, porPasada: Object.fromEntries(m.pasadas.map((x) => [x.nombre, x.llamadasDeDibujo])) })),
    texturas: r.medidas[0] ? r.medidas[0].memoria : null,
    escena: r.medidas.map((m) => ({ piso: m.piso, calidad: m.calidad, ...m.escena })),
    pisoMasCaro: r.pisoMasCaro,
  };
}

// ---------------------------------------------------------------------------
// Guardado por medida de medicion.html (RD-110). El acceso a localStorage es del adaptador;
// aquí sólo la forma y su validación.
// ---------------------------------------------------------------------------

export interface Guardado {
  version: 1;
  /** ISO del momento en que se pulsó «Iniciar». */
  inicio: string;
  /** Medidas previstas en esa ejecución. */
  total: number;
  terminado: boolean;
  meta: ReportMeta;
  medidas: Medida[];
}

/** Lee lo guardado; null si falta, está roto o es de otra versión. Nunca lanza. */
export function parseGuardado(text: string | null): Guardado | null {
  if (!text) return null;
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObj(v) || v["version"] !== 1 || typeof v["inicio"] !== "string" || !Number.isInteger(v["total"]) || typeof v["terminado"] !== "boolean") return null;
  const meta = v["meta"];
  if (!isObj(meta) || !isObj(meta["renderer"]) || typeof meta["renderer"]["cadena"] !== "string" || typeof meta["perfil"] !== "string") return null;
  const medidas = v["medidas"];
  if (!Array.isArray(medidas) || medidas.some((m) => !isObj(m) || !Number.isInteger(m["piso"]) || typeof m["calidad"] !== "string" || !isObj(m["cpuMs"]) || !isObj(m["gpuMs"]) || !isObj(m["largos"]))) return null;
  return v as unknown as Guardado;
}

/** Informe a partir de lo guardado, con los avisos de recuperada e incompleta. */
export function reportFromGuardado(cfg: MedicionConfig, g: Guardado): Report {
  const avisos: NonNullable<ReportMeta["avisos"]> = [];
  if (!g.terminado) avisos.push({ clave: "incompleta", vars: { k: g.medidas.length, n: g.total } });
  avisos.push({ clave: "recuperada", vars: { fecha: g.inicio } }, ...(g.meta.avisos ?? []));
  return buildReport(cfg, { ...g.meta, avisos }, g.medidas);
}
