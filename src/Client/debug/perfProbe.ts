// Sonda de coste de render. SÓLO captura/debug (captureHook.ts y medicion.ts); el juego no la importa.
//
// Mide tres cosas distintas, y ninguna de ellas es «el p50 de rAF» (que a 60 Hz es el periodo del vsync):
//   - CPU por fotograma: performance.now() alrededor de simulación + render (envío de órdenes GL).
//   - GPU por fotograma: EXT_disjoint_timer_query_webgl2 alrededor de app.render, si existe.
//   - Bucle sin vsync: N fotogramas seguidos en bucle cerrado con sincronización GPU (lectura de 1 px).
// La parte pura (resumen, peor segundo, validez, memoria) no toca el DOM y se prueba en Vitest.
import { percentile } from "./stats.ts";
import type { App } from "../app.ts";

/** Umbral de fotograma largo de AC-06 / M13. */
export const LONG_FRAME_MS = 18.2;

export interface Summary {
  n: number;
  mean: number;
  p50: number;
  p95: number;
  p99: number;
  max: number;
  /** % de muestras por encima de LONG_FRAME_MS. */
  pctSobre18_2ms: number;
}

export function summarize(values: readonly number[]): Summary {
  const n = values.length;
  if (n === 0) return { n: 0, mean: NaN, p50: NaN, p95: NaN, p99: NaN, max: NaN, pctSobre18_2ms: NaN };
  const s = [...values].sort((a, b) => a - b);
  const sum = s.reduce((a, v) => a + v, 0);
  return {
    n,
    mean: sum / n,
    p50: percentile(s, 50),
    p95: percentile(s, 95),
    p99: percentile(s, 99),
    max: s[n - 1] as number,
    pctSobre18_2ms: (100 * s.filter((v) => v > LONG_FRAME_MS).length) / n,
  };
}

export function median(values: readonly number[]): number {
  return percentile([...values].sort((a, b) => a - b), 50);
}

export interface WorstSecond {
  /** Fotogramas completados en la peor ventana de 1 s. */
  fps: number;
  /** Inicio de esa ventana (ms desde el primer fotograma). */
  startMs: number;
}

/**
 * Peor segundo: ventana deslizante de `windowMs` que empieza en cada fotograma y debe caber
 * entera en la grabación. Con menos de una ventana de datos devuelve la media global.
 */
export function worstSecond(timestampsMs: readonly number[], windowMs = 1000): WorstSecond {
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
  return { fps: best, startMs: bestStart };
}

/** FPS medio a partir de marcas de tiempo (n - 1 intervalos). */
export function meanFps(timestampsMs: readonly number[]): number {
  const n = timestampsMs.length;
  if (n < 2) return 0;
  const span = (timestampsMs[n - 1] as number) - (timestampsMs[0] as number);
  return span > 0 ? ((n - 1) * 1000) / span : 0;
}

export interface MemoryInput {
  /** KitSource.textureBytes() + Pipeline.rtBytes() (RGBA8 estimado). */
  estimacionJuego: number;
  /** Suma RGBA8 de renderer.texture.managedTextures (sin mipmaps); null si no se pudo leer. */
  texturasGestionadasPixi: number | null;
  canvasWidth: number;
  canvasHeight: number;
}

export interface MemoryReport {
  texturasYRenderTargets: { bytes: number; mb: number; nota: string };
  texturasGestionadasPixi: { bytes: number | null; mb: number | null; nota: string };
  bufferCanvas: { ancho: number; alto: number; bytesPorBufer: number; mbPorBufer: number; mbDobleBufer: number; mbTripleBufer: number; nota: string };
  /** Texturas + render targets + 1 búfer de canvas, y lo mismo con triple búfer. SEPARADO de las texturas. */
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
  const tex = m.estimacionJuego;
  return {
    texturasYRenderTargets: { bytes: tex, mb: r2(tex / MB), nota: "Estimación RGBA8 del juego (kit + render targets internos). No es lectura de la GPU." },
    texturasGestionadasPixi: {
      bytes: m.texturasGestionadasPixi,
      mb: m.texturasGestionadasPixi === null ? null : r2(m.texturasGestionadasPixi / MB),
      nota: "Texturas que Pixi tiene subidas (ancho × alto × 4, sin mipmaps); incluye los render targets. Si coincide con la fila anterior, la estimación del juego es completa.",
    },
    bufferCanvas: {
      ancho: m.canvasWidth,
      alto: m.canvasHeight,
      bytesPorBufer: buf,
      mbPorBufer: r2(buf / MB),
      mbDobleBufer: r2((2 * buf) / MB),
      mbTripleBufer: r2((3 * buf) / MB),
      nota: "Búfer del canvas a la resolución de presentación (píxeles físicos). Cuántos búferes reserva el compositor no es observable desde JS.",
    },
    totalConUnBufer: { mb: r2((tex + buf) / MB) },
    totalConTripleBufer: { mb: r2((tex + 3 * buf) / MB) },
  };
}

export type Validez = Record<string, string | boolean>;

export interface ValidezInput {
  perfil: "gpu" | "ci" | "dispositivo";
  /** Cadena UNMASKED_RENDERER. */
  renderer: string;
  /** true sólo si la medida se hizo en el dispositivo Primario de dispositivos.md. */
  dispositivoPrimario: boolean;
  gpuTimerDisponible: boolean;
}

const SOFTWARE_RE = /SwiftShader|llvmpipe|Software/i;

/** Para qué AC vale cada cifra. Texto de herramienta de QA. */
export function validez(i: ValidezInput): Validez {
  const software = i.perfil === "ci" || SOFTWARE_RE.test(i.renderer);
  const primario = i.dispositivoPrimario && !software;
  const noValida = "NO válida: render por software (SwiftShader/llvmpipe), es coste de CPU, no de GPU.";
  const soloPortatil = "Válida sólo como margen relativo en este equipo (comparar antes/después). NO vale para AC-06.";
  const enPrimario = "Válida para AC-06 (dispositivo Primario).";
  const tiempo = software ? noValida : primario ? enPrimario : soloPortatil;
  return {
    AC06: primario,
    motivoAC06: primario
      ? "Medido en el dispositivo Primario con hardware real."
      : software
        ? "Ninguna cifra de tiempo vale para AC-06: renderer por software."
        : "Ninguna cifra vale para AC-06: no es el dispositivo Primario (portátil o equipo de escritorio).",
    cpuMs: tiempo,
    gpuMs: i.gpuTimerDisponible ? tiempo : "No disponible: el navegador no expone EXT_disjoint_timer_query_webgl2; no hay cifra.",
    bucleSinVsyncMs: software ? noValida : primario ? enPrimario + " Incluye sincronización por lectura de 1 px." : soloPortatil + " Estima margen, no FPS de pantalla.",
    pctSobre18_2ms: software ? noValida : primario ? enPrimario : "Válida sólo como «este equipo no baja de su refresco». NO vale para AC-06.",
    llamadasDeDibujo: "Válida en cualquier dispositivo (cuenta de llamadas GL dentro de app.render, no depende de la velocidad).",
    memoria: "Estimación del juego y lectura de Pixi: válidas. El búfer del canvas depende de la resolución de presentación del equipo medido; ver proyecciones móviles.",
  };
}

export interface FrameRaw {
  /** Marcas de rAF (ms). */
  tsMs: number[];
  cpuMs: number[];
  /** Llamadas de dibujo por fotograma (definición de DrawCallCounter.countDuring). */
  drawCalls: number[];
  /** Sólo los fotogramas cuya consulta se resolvió sin disjoint. */
  gpuMs: number[];
}

export interface PerfRaw {
  calidad: string;
  segundos: number;
  renderer: string;
  gpuTimer: { disponible: boolean; motivo: string; emitidas: number; resueltas: number; descartadasPorDisjoint: number };
  frame: FrameRaw;
  sinVsync: { n: number; porFotogramaMs: number[]; loteMs: number; lotePorFotogramaMs: number; sincronizacion: string };
  memoria: MemoryInput;
}

export interface LevelReport {
  calidad: string;
  segundosMedidos: number;
  fotogramas: number;
  fpsMedio: number;
  peorSegundo: WorstSecond;
  intervaloRaf: Summary;
  cpu: Summary;
  gpu: Summary | { disponible: false; motivo: string };
  gpuTimer: PerfRaw["gpuTimer"];
  sinVsync: { porFotograma: Summary; loteMsPorFotograma: number; sincronizacion: string };
  llamadasDeDibujo: { mediana: number; maximo: number };
  memoria: MemoryReport;
}

export function aggregateLevel(raw: PerfRaw): LevelReport {
  const n = raw.frame.tsMs.length;
  const intervals: number[] = [];
  for (let i = 1; i < n; i++) intervals.push((raw.frame.tsMs[i] as number) - (raw.frame.tsMs[i - 1] as number));
  const dc = raw.frame.drawCalls;
  return {
    calidad: raw.calidad,
    segundosMedidos: n > 1 ? ((raw.frame.tsMs[n - 1] as number) - (raw.frame.tsMs[0] as number)) / 1000 : 0,
    fotogramas: n,
    fpsMedio: meanFps(raw.frame.tsMs),
    peorSegundo: worstSecond(raw.frame.tsMs),
    intervaloRaf: summarize(intervals),
    cpu: summarize(raw.frame.cpuMs),
    gpu: raw.frame.gpuMs.length ? summarize(raw.frame.gpuMs) : { disponible: false, motivo: raw.gpuTimer.motivo },
    gpuTimer: raw.gpuTimer,
    sinVsync: { porFotograma: summarize(raw.sinVsync.porFotogramaMs), loteMsPorFotograma: raw.sinVsync.lotePorFotogramaMs, sincronizacion: raw.sinVsync.sincronizacion },
    llamadasDeDibujo: { mediana: dc.length ? median(dc) : NaN, maximo: dc.length ? Math.max(...dc) : NaN },
    memoria: memoryReport(raw.memoria),
  };
}

/** Qué mide cada cifra y qué no. Va dentro del JSON. */
export const DEFINICIONES: Record<string, string> = {
  intervaloRaf: "Tiempo entre fotogramas de requestAnimationFrame. A 60 Hz el p50 es el periodo del vsync (16,7 ms): es el tope, NO el coste. Sólo sirve para contar fotogramas perdidos.",
  cpu: "performance.now() alrededor de (pasos de simulación + app.render) dentro del callback de rAF. Es trabajo de JS y envío de órdenes GL. NO incluye el tiempo de GPU ni la composición del navegador.",
  gpu: "EXT_disjoint_timer_query_webgl2 (TIME_ELAPSED) alrededor de app.render: las 5 pasadas del fotograma. Se descartan las muestras con GPU_DISJOINT. NO incluye la composición del navegador ni la presentación. Si el navegador no lo expone: «no disponible», sin cifra.",
  sinVsync: "N fotogramas seguidos en bucle cerrado (paso de simulación + render), cada uno terminado con una lectura de 1 px que fuerza a la GPU a acabar. Da ms por fotograma sin esperar al refresco: estima el margen. Incluye el coste de la sincronización y NO incluye composición ni presentación en pantalla. loteMsPorFotograma: lo mismo pero con una única sincronización al final de todos.",
  llamadasDeDibujo: "Llamadas a drawElements/drawArrays (y variantes instanciadas) ejecutadas dentro de app.render, un fotograma de la medida en tiempo real. Una sola definición: DrawCallCounter.countDuring. Mediana y máximo sobre toda la medida.",
  memoria: "Texturas y render targets (estimación RGBA8 del juego y lectura de Pixi) por separado del búfer del canvas a la resolución de presentación. Ninguna es lectura de memoria de la GPU.",
  peorSegundo: "Ventana deslizante de 1 s sobre las marcas de rAF con menos fotogramas completados.",
};

// ---------------------------------------------------------------------------
// Parte con navegador: sólo se ejecuta en captura / medicion.html.
// ---------------------------------------------------------------------------

export interface ProbeEnv {
  gl: WebGL2RenderingContext;
  canvas: HTMLCanvasElement;
  stepS: number;
  maxFrameS: number;
  step: (dt: number) => void;
  render: (alpha: number) => void;
  /** Cuenta de DrawCallCounter.countDuring. */
  countDraws: (fn: () => void) => number;
  setQuality: (q: "alta" | "baja") => void;
  memory: () => MemoryInput;
  rendererString: () => string;
}

export interface ProbeOptions {
  calidad: "alta" | "baja";
  segundos: number;
  calentamientoS: number;
  fotogramasSinVsync: number;
  onProgress?: (elapsedS: number, totalS: number) => void;
}

interface TimerExt {
  TIME_ELAPSED_EXT: number;
  GPU_DISJOINT_EXT: number;
}

/** Misma lógica que FixedLoop (src/Client/loop.ts): acumulador y pasos fijos. */
function advanceLocal(acc: number, frameDt: number, stepS: number, maxFrameS: number): { steps: number; acc: number; alpha: number } {
  let a = acc + Math.min(Math.max(0, frameDt), maxFrameS);
  let steps = 0;
  while (a >= stepS) {
    a -= stepS;
    steps++;
  }
  return { steps, acc: a, alpha: a / stepS };
}

const nextFrame = (): Promise<number> => new Promise((r) => requestAnimationFrame(r));

export function probeEnvFromApp(app: App, canvas: HTMLCanvasElement, countDraws: (fn: () => void) => number, stepS: number, maxFrameS: number, rendererString: () => string): ProbeEnv {
  return {
    gl: app.renderer.gl as WebGL2RenderingContext,
    canvas,
    stepS,
    maxFrameS,
    step: (dt) => app.step(dt),
    render: (a) => app.render(a),
    countDraws,
    setQuality: (q) => {
      app.settings = { ...app.settings, quality: q };
    },
    memory: () => {
      let managed: number | null = null;
      try {
        const list = (app.renderer.texture as unknown as { managedTextures?: readonly { pixelWidth: number; pixelHeight: number }[] }).managedTextures;
        if (list) managed = list.reduce((n, t) => n + t.pixelWidth * t.pixelHeight * 4, 0);
      } catch {
        managed = null;
      }
      return { estimacionJuego: app.kit.textureBytes() + app.pipeline.rtBytes(), texturasGestionadasPixi: managed, canvasWidth: canvas.width, canvasHeight: canvas.height };
    },
    rendererString,
  };
}

function syncGpu(gl: WebGL2RenderingContext, px: Uint8Array): void {
  gl.finish();
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
}

export async function runPerf(env: ProbeEnv, o: ProbeOptions): Promise<PerfRaw> {
  const { gl } = env;
  env.setQuality(o.calidad);
  const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2") as TimerExt | null;
  const gpuTimer = { disponible: ext !== null, motivo: ext ? "EXT_disjoint_timer_query_webgl2 presente" : "EXT_disjoint_timer_query_webgl2 no expuesta por este navegador/GPU", emitidas: 0, resueltas: 0, descartadasPorDisjoint: 0 };
  const pending: WebGLQuery[] = [];
  const gpuMs: number[] = [];
  const poll = (): void => {
    if (!ext) return;
    while (pending.length) {
      const q = pending[0] as WebGLQuery;
      if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
      pending.shift();
      const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT) as boolean;
      if (disjoint) gpuTimer.descartadasPorDisjoint++;
      else {
        gpuMs.push((gl.getQueryParameter(q, gl.QUERY_RESULT) as number) / 1e6);
        gpuTimer.resueltas++;
      }
      gl.deleteQuery(q);
    }
  };

  const frame: FrameRaw = { tsMs: [], cpuMs: [], drawCalls: [], gpuMs };
  let acc = 0;
  let last = performance.now();
  const frameOnce = (now: number, record: boolean): void => {
    const t0 = performance.now();
    const r = advanceLocal(acc, (now - last) / 1000, env.stepS, env.maxFrameS);
    last = now;
    acc = r.acc;
    for (let i = 0; i < r.steps; i++) env.step(env.stepS);
    let q: WebGLQuery | null = null;
    if (ext && record) {
      q = gl.createQuery();
      gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    }
    const calls = env.countDraws(() => env.render(r.alpha));
    if (q && ext) {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      pending.push(q);
      gpuTimer.emitidas++;
    }
    const cpu = performance.now() - t0;
    if (record) {
      frame.tsMs.push(now);
      frame.cpuMs.push(cpu);
      frame.drawCalls.push(calls);
    }
    poll();
  };

  // Calentamiento (sin registrar).
  last = await nextFrame();
  const warmEnd = last + o.calentamientoS * 1000;
  while (last < warmEnd) frameOnce(await nextFrame(), false);
  // Medida en tiempo real (= tiempo de simulación).
  const start = performance.now();
  const end = start + o.segundos * 1000;
  let lastProgress = 0;
  for (;;) {
    const now = await nextFrame();
    if (now > end) break;
    frameOnce(now, true);
    if (o.onProgress && now - lastProgress > 250) {
      lastProgress = now;
      o.onProgress(Math.max(0, (now - start) / 1000), o.segundos);
    }
  }
  // Vaciar consultas pendientes (la GPU responde unos fotogramas después).
  for (let i = 0; i < 30 && pending.length; i++) {
    await nextFrame();
    poll();
  }

  // Sin vsync: bucle cerrado síncrono, sin ceder al navegador.
  const px = new Uint8Array(4);
  const porFotogramaMs: number[] = [];
  for (let i = 0; i < 10; i++) {
    env.step(env.stepS);
    env.render(0);
  }
  syncGpu(gl, px);
  for (let i = 0; i < o.fotogramasSinVsync; i++) {
    const t0 = performance.now();
    env.step(env.stepS);
    env.render(0);
    syncGpu(gl, px);
    porFotogramaMs.push(performance.now() - t0);
  }
  const b0 = performance.now();
  for (let i = 0; i < o.fotogramasSinVsync; i++) {
    env.step(env.stepS);
    env.render(0);
  }
  syncGpu(gl, px);
  const loteMs = performance.now() - b0;

  return {
    calidad: o.calidad,
    segundos: o.segundos,
    renderer: env.rendererString(),
    gpuTimer,
    frame,
    sinVsync: {
      n: o.fotogramasSinVsync,
      porFotogramaMs,
      loteMs,
      lotePorFotogramaMs: loteMs / Math.max(1, o.fotogramasSinVsync),
      sincronizacion: "gl.finish() + readPixels de 1 px tras cada fotograma (por fotograma) / una sola vez al final (lote)",
    },
    memoria: env.memory(),
  };
}
