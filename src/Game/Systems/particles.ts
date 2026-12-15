// Partículas y estado de atmósfera (R-03, ronda 2). Simulación pura: sin Pixi ni DOM.
//   - Paso fijo (`pasoHz` de content/balance/particulas.json); `advanceParticles` nunca da
//     más de `maxPasosPorAvance` pasos por llamada.
//   - Determinista: cada número aleatorio es hashUnit(semilla, contador); el contador forma
//     parte del estado, así que misma semilla + mismos pasos → mismo estado bit a bit.
//   - Pool de arrays tipados con extracción por intercambio con el último; la capacidad es
//     el presupuesto de `alta` y el límite activo el de la calidad actual: nunca se supera.
//   - Emisores definidos por datos (content/atmosphere/efectos.json). Los colores son IDs;
//     los resuelve el render.
//   - Con reduceFlicker: cada emisor aplica sus sobrescrituras `reducido` a lo que nace, el
//     titileo pasa a su frecuencia reducida con fase continua, y la niebla y el temblor de
//     la luz avanzan a su ritmo reducido (fases acumuladas: el cambio no da saltos).
import type { Quality } from "../Settings.ts";
import { hashUnit } from "./rng.ts";

export type Rango = [number, number];
export type Capa = "iluminada" | "emisiva";
export type Forma = "punto" | "trazo" | "onda" | "mancha";
/** Código de forma que usa el shader (vParam.x). */
export const FORMA_CODIGO: Readonly<Record<Forma, number>> = { punto: 0, trazo: 1, onda: 2, mancha: 3 };

export interface Zona {
  /** `vista`: relativa a la esquina de la cámara; `mundo`: px de mundo. */
  espacio: "vista" | "mundo";
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Titileo {
  /** Fracción de alfa que oscila (0 = nada). */
  amplitud: number;
  hz: number;
}

export interface Deriva {
  /** Velocidad lateral máxima añadida (px/s), senoidal. */
  amplitudPxS: number;
  periodoS: Rango;
}

export interface EmisorMutable {
  ritmoPorS: number;
  vidaS: Rango;
  velocidadPxS: { x: Rango; y: Rango };
  deriva: Deriva;
  titileo: Titileo;
  fundidoS: Rango;
}

export interface EmisorDef extends EmisorMutable {
  id: string;
  capa: Capa;
  forma: Forma;
  zona: Zona;
  max: Record<Quality, number>;
  gravedadPxS2: [number, number];
  /** Px enteros: lado (punto), largo (trazo), radio (onda, mancha). */
  tamanoPx: Rango;
  /** Tamaño al morir; si falta, constante. */
  tamanoFinalPx?: Rango;
  /** Escala vertical de onda y mancha (vista ¾). */
  achatado?: number;
  color: string;
  alfa: number;
  /** Sólo capa iluminada: luminancia mínima de la luz para verse y suelo de luz. */
  umbralLuz?: number;
  luzMin?: number;
  reducido?: Partial<EmisorMutable>;
}

export interface NieblaDef {
  color: string;
  /** 0 = nada; 1 = cubre todo lo que el ruido permite. */
  densidad: number;
  alfaMax: number;
  escalaPx: number;
  octavas: number;
  bandas: number;
  tramado: number;
  velocidadPxS: [number, number];
  evolucionHz: number;
  /** 0 = color plano; 1 = multiplicado por la luz. */
  iluminada: number;
  /** [yInicio, yPleno] en fracción de la vista; la densidad sube de 0 a 1 entre ambos. */
  rampaVertical?: [number, number];
  reducido: { evolucionHz: number };
}

export interface TemblorDef {
  /** Fracción de intensidad que puede caer. */
  amplitud: number;
  hz: number;
  reducido: { hz: number };
}

export interface PreajusteDef {
  piso: number;
  id: string;
  precalentarS: number;
  emisores: EmisorDef[];
  niebla: NieblaDef | null;
  temblorLuz: TemblorDef | null;
}

export interface ParticulasConfig {
  pasoHz: number;
  maxPasosPorAvance: number;
  presupuesto: Record<Quality, number>;
  ritmoFactor: Record<Quality, number>;
  limites: {
    /** Tope de variaciones por segundo (VS-11). */
    titileoHzMax: number;
    temblorHzMax: number;
  };
  reducido: {
    titileoHzMax: number;
    /** Pendiente máxima del alfa de una partícula (por s). */
    alfaMaxPorS: number;
    nieblaEvolucionHzMax: number;
    /** Pendiente máxima del temblor de la luz (fracción de intensidad por s). */
    temblorMaxPorS: number;
  };
}

export interface ParticleCtx {
  /** Esquina superior izquierda de la vista en px de mundo. */
  camX: number;
  camY: number;
  reduceFlicker: boolean;
}

export interface ParticleSystem {
  readonly cfg: ParticulasConfig;
  readonly preset: PreajusteDef;
  readonly seed: number;
  readonly dt: number;
  readonly capacity: number;
  quality: Quality;
  limit: number;
  count: number;
  steps: number;
  draws: number;
  nextId: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly vx: Float32Array;
  readonly vy: Float32Array;
  readonly age: Float32Array;
  readonly life: Float32Array;
  readonly size0: Float32Array;
  readonly size1: Float32Array;
  readonly driftW: Float32Array;
  readonly driftPh: Float32Array;
  readonly titPh: Float32Array;
  readonly alpha: Float32Array;
  readonly emitter: Uint8Array;
  readonly id: Uint32Array;
  readonly perEmitter: Uint16Array;
  readonly acc: Float64Array;
  /** Fase acumulada del ruido de niebla (en ciclos) y desplazamiento del viento (px). */
  fogPhase: number;
  fogOffX: number;
  fogOffY: number;
  /** Fase acumulada del temblor de la luz (en ciclos). */
  tremorPhase: number;
}

const TAU = Math.PI * 2;

function rand(s: ParticleSystem): number {
  return hashUnit(s.seed, s.draws++);
}

function inRange(s: ParticleSystem, r: Rango): number {
  return r[0] + (r[1] - r[0]) * rand(s);
}

function intRange(s: ParticleSystem, r: Rango): number {
  const lo = Math.round(Math.min(r[0], r[1]));
  const hi = Math.round(Math.max(r[0], r[1]));
  return lo + Math.min(hi - lo, Math.floor(rand(s) * (hi - lo + 1)));
}

/** Parámetros vigentes de un emisor según reduceFlicker. */
export function emisorVigente(e: EmisorDef, reduce: boolean): EmisorMutable {
  const base: EmisorMutable = { ritmoPorS: e.ritmoPorS, vidaS: e.vidaS, velocidadPxS: e.velocidadPxS, deriva: e.deriva, titileo: e.titileo, fundidoS: e.fundidoS };
  return reduce && e.reducido ? { ...base, ...e.reducido } : base;
}

/** Lanza con un mensaje claro si los datos de un preajuste no se pueden simular. */
export function validarPreajuste(p: PreajusteDef, cfg: ParticulasConfig): void {
  const fail = (m: string): never => {
    throw new Error(`efectos.json, preajuste ${p.id}: ${m}`);
  };
  if (p.emisores.length > 255) fail("más de 255 emisores");
  for (const q of ["alta", "baja"] as const) {
    const sum = p.emisores.reduce((a, e) => a + e.max[q], 0);
    if (sum > cfg.presupuesto[q]) fail(`la suma de máximos (${sum}) supera el presupuesto ${q} (${cfg.presupuesto[q]})`);
  }
  const rango = (r: Rango, n: string, min = 0): void => {
    if (!(Number.isFinite(r[0]) && Number.isFinite(r[1]) && r[0] <= r[1] && r[0] >= min)) fail(`${n} no es un rango válido`);
  };
  for (const e of p.emisores) {
    if (!(e.forma in FORMA_CODIGO)) fail(`forma desconocida en ${e.id}`);
    for (const m of [emisorVigente(e, false), emisorVigente(e, true)]) {
      rango(m.vidaS, `${e.id}.vidaS`);
      if (m.vidaS[0] <= 0) fail(`${e.id}.vidaS debe ser > 0`);
      rango(m.deriva.periodoS, `${e.id}.deriva.periodoS`);
      if (m.deriva.periodoS[0] <= 0) fail(`${e.id}.deriva.periodoS debe ser > 0`);
      rango(m.fundidoS, `${e.id}.fundidoS`);
      rango(m.velocidadPxS.x, `${e.id}.velocidadPxS.x`, -Infinity);
      rango(m.velocidadPxS.y, `${e.id}.velocidadPxS.y`, -Infinity);
      if (m.titileo.hz > cfg.limites.titileoHzMax) fail(`${e.id}: titileo por encima de ${cfg.limites.titileoHzMax} Hz`);
      if (m.ritmoPorS < 0) fail(`${e.id}.ritmoPorS < 0`);
    }
    rango(e.tamanoPx, `${e.id}.tamanoPx`, 1);
    if (e.tamanoFinalPx) rango(e.tamanoFinalPx, `${e.id}.tamanoFinalPx`, 0);
  }
  if (p.temblorLuz && p.temblorLuz.hz > cfg.limites.temblorHzMax) fail(`temblorLuz por encima de ${cfg.limites.temblorHzMax} Hz`);
}

export function createParticles(cfg: ParticulasConfig, preset: PreajusteDef, seed: number, quality: Quality): ParticleSystem {
  validarPreajuste(preset, cfg);
  const cap = Math.max(cfg.presupuesto.alta, cfg.presupuesto.baja);
  const f = () => new Float32Array(cap);
  const s: ParticleSystem = {
    cfg,
    preset,
    seed: seed >>> 0,
    dt: 1 / cfg.pasoHz,
    capacity: cap,
    quality,
    limit: cfg.presupuesto[quality],
    count: 0,
    steps: 0,
    draws: 0,
    nextId: 0,
    x: f(),
    y: f(),
    vx: f(),
    vy: f(),
    age: f(),
    life: f(),
    size0: f(),
    size1: f(),
    driftW: f(),
    driftPh: f(),
    titPh: f(),
    alpha: f(),
    emitter: new Uint8Array(cap),
    id: new Uint32Array(cap),
    perEmitter: new Uint16Array(preset.emisores.length),
    acc: new Float64Array(preset.emisores.length),
    fogPhase: 0,
    fogOffX: 0,
    fogOffY: 0,
    tremorPhase: 0,
  };
  return s;
}

/** Tiempo simulado en segundos. */
export function particleTime(s: ParticleSystem): number {
  return s.steps * s.dt;
}

function removeAt(s: ParticleSystem, i: number): void {
  const e = s.emitter[i] as number;
  s.perEmitter[e] = (s.perEmitter[e] as number) - 1;
  const last = --s.count;
  if (i === last) return;
  for (const arr of [s.x, s.y, s.vx, s.vy, s.age, s.life, s.size0, s.size1, s.driftW, s.driftPh, s.titPh, s.alpha]) arr[i] = arr[last] as number;
  s.emitter[i] = s.emitter[last] as number;
  s.id[i] = s.id[last] as number;
}

/** Cambia la calidad; si el nuevo límite es menor, retira las partículas sobrantes. */
export function setParticleQuality(s: ParticleSystem, q: Quality): void {
  s.quality = q;
  s.limit = s.cfg.presupuesto[q];
  while (s.count > s.limit) removeAt(s, s.count - 1);
}

function spawn(s: ParticleSystem, ei: number, e: EmisorDef, m: EmisorMutable, ctx: ParticleCtx): void {
  const i = s.count++;
  const z = e.zona;
  const ox = z.espacio === "vista" ? ctx.camX : 0;
  const oy = z.espacio === "vista" ? ctx.camY : 0;
  s.x[i] = ox + z.x + z.w * rand(s);
  s.y[i] = oy + z.y + z.h * rand(s);
  s.vx[i] = inRange(s, m.velocidadPxS.x);
  s.vy[i] = inRange(s, m.velocidadPxS.y);
  s.age[i] = 0;
  s.life[i] = inRange(s, m.vidaS);
  const s0 = intRange(s, e.tamanoPx);
  s.size0[i] = s0;
  s.size1[i] = e.tamanoFinalPx ? intRange(s, e.tamanoFinalPx) : s0;
  s.driftW[i] = TAU / inRange(s, m.deriva.periodoS);
  s.driftPh[i] = TAU * rand(s);
  s.titPh[i] = TAU * rand(s);
  s.alpha[i] = 0;
  s.emitter[i] = ei;
  s.id[i] = s.nextId++ >>> 0;
  s.perEmitter[ei] = (s.perEmitter[ei] as number) + 1;
}

function alphaOf(s: ParticleSystem, i: number, e: EmisorDef, m: EmisorMutable): number {
  const age = s.age[i] as number;
  const life = s.life[i] as number;
  const [fi, fo] = m.fundidoS;
  const fade = Math.min(fi > 0 ? Math.min(1, age / fi) : 1, fo > 0 ? Math.min(1, Math.max(0, life - age) / fo) : 1);
  const t = m.titileo;
  const tit = t.amplitud > 0 ? 1 - t.amplitud * (0.5 + 0.5 * Math.sin(s.titPh[i] as number)) : 1;
  return e.alfa * fade * tit;
}

/** Un paso fijo de simulación. */
export function stepParticles(s: ParticleSystem, ctx: ParticleCtx): void {
  const dt = s.dt;
  const p = s.preset;
  const em = p.emisores;
  const vig = em.map((e) => emisorVigente(e, ctx.reduceFlicker));

  // Avance y muerte.
  for (let i = 0; i < s.count; ) {
    const ei = s.emitter[i] as number;
    const e = em[ei] as EmisorDef;
    const m = vig[ei] as EmisorMutable;
    const age = (s.age[i] as number) + dt;
    if (age >= (s.life[i] as number)) {
      removeAt(s, i);
      continue;
    }
    s.age[i] = age;
    const vx = (s.vx[i] as number) + e.gravedadPxS2[0] * dt;
    const vy = (s.vy[i] as number) + e.gravedadPxS2[1] * dt;
    s.vx[i] = vx;
    s.vy[i] = vy;
    const drift = m.deriva.amplitudPxS * Math.sin(age * (s.driftW[i] as number) + (s.driftPh[i] as number));
    s.x[i] = (s.x[i] as number) + (vx + drift) * dt;
    s.y[i] = (s.y[i] as number) + vy * dt;
    s.titPh[i] = ((s.titPh[i] as number) + TAU * m.titileo.hz * dt) % TAU;
    s.alpha[i] = alphaOf(s, i, e, m);
    i++;
  }

  // Nacimientos.
  const factor = s.cfg.ritmoFactor[s.quality];
  for (let ei = 0; ei < em.length; ei++) {
    const e = em[ei] as EmisorDef;
    const m = vig[ei] as EmisorMutable;
    let acc = (s.acc[ei] as number) + m.ritmoPorS * factor * dt;
    const max = e.max[s.quality];
    while (acc >= 1 && s.count < s.limit && (s.perEmitter[ei] as number) < max) {
      spawn(s, ei, e, m, ctx);
      s.alpha[s.count - 1] = alphaOf(s, s.count - 1, e, m);
      acc -= 1;
    }
    // Sin hueco: no se acumulan nacimientos (evita ráfagas al liberarse el pool).
    s.acc[ei] = Math.min(acc, 1);
  }

  // Niebla y temblor: fases acumuladas.
  const n = p.niebla;
  if (n) {
    s.fogPhase += (ctx.reduceFlicker ? n.reducido.evolucionHz : n.evolucionHz) * dt;
    s.fogOffX += n.velocidadPxS[0] * dt;
    s.fogOffY += n.velocidadPxS[1] * dt;
  }
  const tl = p.temblorLuz;
  if (tl) s.tremorPhase += (ctx.reduceFlicker ? tl.reducido.hz : tl.hz) * dt;
  s.steps++;
}

/** Avanza a paso fijo hasta `timeS` (con tope de pasos por llamada). Devuelve los pasos dados. */
export function advanceParticles(s: ParticleSystem, timeS: number, ctx: ParticleCtx, maxSteps = s.cfg.maxPasosPorAvance): number {
  let n = 0;
  while ((s.steps + 1) * s.dt <= timeS + 1e-9 && n < maxSteps) {
    stepParticles(s, ctx);
    n++;
  }
  return n;
}

/** Tamaño entero actual (interpola size0 → size1 con la edad). */
export function particleSize(s: ParticleSystem, i: number): number {
  const k = (s.age[i] as number) / Math.max(1e-6, s.life[i] as number);
  return Math.round((s.size0[i] as number) + ((s.size1[i] as number) - (s.size0[i] as number)) * k);
}

/** Ruido de valor 1D suave en [0, 1] sobre una fase en ciclos (interpolación coseno). */
function valueNoise1(seed: number, phase: number): number {
  const i = Math.floor(phase);
  const f = phase - i;
  const a = hashUnit(seed, i);
  const b = hashUnit(seed, i + 1);
  const k = (1 - Math.cos(Math.PI * f)) / 2;
  return a + (b - a) * k;
}

/** Multiplicador de intensidad de la luz temblorosa (televisor): 1 - amplitud·ruido. */
export function temblorLuz(s: ParticleSystem): number {
  const tl = s.preset.temblorLuz;
  if (!tl) return 1;
  return 1 - tl.amplitud * valueNoise1(s.seed ^ 0x5bd1e995, s.tremorPhase);
}

/** Copia comparable del estado (tests de determinismo). */
export function snapshotParticles(s: ParticleSystem): Record<string, number | number[]> {
  const n = s.count;
  const sl = (a: Float32Array | Uint8Array | Uint32Array) => Array.from(a.subarray(0, n));
  return {
    count: n,
    steps: s.steps,
    draws: s.draws,
    x: sl(s.x),
    y: sl(s.y),
    vx: sl(s.vx),
    vy: sl(s.vy),
    age: sl(s.age),
    alpha: sl(s.alpha),
    emitter: sl(s.emitter),
    id: sl(s.id),
    fogPhase: s.fogPhase,
    tremorPhase: s.tremorPhase,
  };
}
