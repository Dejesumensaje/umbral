// Sonda de coste de render. SÓLO captura/debug (captureHook.ts y medicion.ts); el juego no la usa.
//
// Mide cosas distintas, y ninguna de ellas es «el p50 de rAF» (que a 60 Hz es el periodo del vsync):
//   - CPU por fotograma: performance.now() alrededor de simulación + render (envío de órdenes GL).
//   - GPU por fotograma: EXT_disjoint_timer_query_webgl2 alrededor de app.render, si existe.
//   - Por pasada: CPU, llamadas de dibujo y GPU de cada renderer.render dentro de app.render.
//     Las consultas de tiempo no se anidan: los fotogramas pares llevan la consulta de fotograma
//     completo y los impares una por pasada.
//   - Bucle sin vsync: N fotogramas seguidos en bucle cerrado con sincronización de GPU.
// La parte pura (resúmenes, validez, informe) está en perfReport.ts.
import { advance } from "../loop.ts";
import type { App } from "../app.ts";
import type { FrameRaw, MemoryInput, PassRaw, PerfRaw } from "./perfReport.ts";

export interface PassHost {
  /** Objeto cuyo método `render` se envuelve mientras dura la medida (el renderer de Pixi). */
  host: { render: (...args: never[]) => unknown };
  /** Nombre de la pasada a partir del primer argumento de `render`. */
  name: (firstArg: unknown) => string;
}

export interface ProbeEnv {
  gl: WebGL2RenderingContext;
  stepS: number;
  maxFrameS: number;
  step: (dt: number) => void;
  render: (alpha: number) => void;
  /** DrawCallCounter.countDuring. */
  countDraws: (fn: () => void) => number;
  setQuality: (q: "alta" | "baja") => void;
  memory: () => MemoryInput;
  rendererString: () => string;
  /** null = sin desglose por pasada. */
  passes: PassHost | null;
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

const nextFrame = (): Promise<number> => new Promise((r) => requestAnimationFrame(r));

/** Nombres de pasada por destino de render. Lo que no se reconoce sale como `otra:<ancho>x<alto>`. */
export function passNamer(targets: readonly (readonly [unknown, string])[]): (firstArg: unknown) => string {
  return (arg) => {
    const target = typeof arg === "object" && arg !== null ? (arg as { target?: unknown }).target : undefined;
    if (target === undefined || target === null) return "presentacion";
    for (const [t, name] of targets) if (t === target) return name;
    const s = target as { width?: unknown; height?: unknown };
    return `otra:${typeof s.width === "number" ? s.width : "?"}x${typeof s.height === "number" ? s.height : "?"}`;
  };
}

export function probeEnvFromApp(app: App, canvas: HTMLCanvasElement, countDraws: (fn: () => void) => number, stepS: number, maxFrameS: number, rendererString: () => string): ProbeEnv {
  // Lectura defensiva: el pipeline puede cambiar de forma; una pasada no reconocida no rompe la medida.
  const p = app.pipeline as unknown as { albedoRT?: unknown; baseRT?: unknown; light?: { rtHigh?: unknown; rtLow?: unknown }; composite?: { sceneRT?: unknown } };
  const targets: [unknown, string][] = [
    [p.albedoRT, "albedo"],
    [p.baseRT, "bases"],
    [p.light?.rtHigh, "luz"],
    [p.light?.rtLow, "luz"],
    [p.composite?.sceneRT, "composicion"],
  ];
  return {
    gl: app.renderer.gl as WebGL2RenderingContext,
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
        // API marcada como obsoleta en Pixi 8.15; la lista trae huecos (null) de texturas ya liberadas.
        const list = (app.renderer.texture as unknown as { managedTextures?: readonly ({ pixelWidth: number; pixelHeight: number } | null)[] }).managedTextures;
        if (list) managed = list.reduce((n, t) => n + (t ? t.pixelWidth * t.pixelHeight * 4 : 0), 0);
      } catch {
        managed = null;
      }
      return { estimacionJuego: app.kit.textureBytes() + app.pipeline.rtBytes(), texturasGestionadasPixi: managed, canvasWidth: canvas.width, canvasHeight: canvas.height };
    },
    rendererString,
    passes: { host: app.renderer as unknown as PassHost["host"], name: passNamer(targets.filter(([t]) => t !== undefined)) },
  };
}

function syncGpu(gl: WebGL2RenderingContext, px: Uint8Array): void {
  gl.finish();
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
}

/** Menor salto observable de performance.now() (el navegador lo redondea si la página no está aislada). */
function clockResolutionMs(): number {
  let best = Infinity;
  let prev = performance.now();
  const end = prev + 5;
  for (let now = performance.now(); now < end; now = performance.now()) {
    if (now > prev) {
      best = Math.min(best, now - prev);
      prev = now;
    }
  }
  return Number.isFinite(best) ? best : NaN;
}

interface Pending {
  q: WebGLQuery;
  /** null = consulta de fotograma completo. */
  pass: string | null;
  frame: number;
}

export async function runPerf(env: ProbeEnv, o: ProbeOptions): Promise<PerfRaw> {
  const { gl } = env;
  env.setQuality(o.calidad);
  const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2") as TimerExt | null;
  const gpuTimer = { disponible: ext !== null, motivo: ext ? "EXT_disjoint_timer_query_webgl2 presente" : "EXT_disjoint_timer_query_webgl2 no expuesta por este navegador/GPU", emitidas: 0, resueltas: 0, descartadasPorDisjoint: 0 };
  const frame: FrameRaw = { tsMs: [], cpuMs: [], drawCalls: [], gpuMs: [], gpuSumaPasadasMs: [] };
  const passes = new Map<string, PassRaw>();
  const passOf = (name: string): PassRaw => {
    let p = passes.get(name);
    if (!p) {
      p = { nombre: name, cpuMs: [], drawCalls: [], gpuMs: [] };
      passes.set(name, p);
    }
    return p;
  };

  // --- consultas de GPU ---
  const pending: Pending[] = [];
  /** Fotogramas con consultas por pasada: suma por pasada y cuántas faltan por resolver. */
  const passFrames = new Map<number, { left: number; bad: boolean; ms: Map<string, number> }>();
  const closePassFrame = (idx: number): void => {
    const f = passFrames.get(idx);
    if (!f || f.left > 0) return;
    passFrames.delete(idx);
    if (f.bad) return;
    let total = 0;
    for (const [name, ms] of f.ms) {
      passOf(name).gpuMs.push(ms);
      total += ms;
    }
    frame.gpuSumaPasadasMs.push(total);
  };
  const settle = (p: Pending, ms: number | null): void => {
    if (ms === null) gpuTimer.descartadasPorDisjoint++;
    else gpuTimer.resueltas++;
    if (p.pass === null) {
      if (ms !== null) frame.gpuMs.push(ms);
    } else {
      const f = passFrames.get(p.frame);
      if (f) {
        f.left--;
        if (ms === null) f.bad = true;
        else f.ms.set(p.pass, (f.ms.get(p.pass) ?? 0) + ms);
        closePassFrame(p.frame);
      }
    }
    gl.deleteQuery(p.q);
  };
  const poll = (): void => {
    if (!ext) return;
    // Un disjoint invalida todas las consultas en curso.
    if (gl.getParameter(ext.GPU_DISJOINT_EXT) as boolean) {
      for (const p of pending.splice(0)) settle(p, null);
      return;
    }
    while (pending.length) {
      const p = pending[0] as Pending;
      if (!gl.getQueryParameter(p.q, gl.QUERY_RESULT_AVAILABLE)) break;
      pending.shift();
      settle(p, (gl.getQueryParameter(p.q, gl.QUERY_RESULT) as number) / 1e6);
    }
  };

  // --- envoltura de renderer.render para el desglose por pasada ---
  let cur: { idx: number; passQueries: boolean; cpu: Map<string, number>; draws: Map<string, number> } | null = null;
  let depth = 0;
  const host = env.passes?.host as { render: (...a: unknown[]) => unknown } | undefined;
  const namer = env.passes?.name;
  const hadOwn = host ? Object.prototype.hasOwnProperty.call(host, "render") : false;
  const orig = host?.render;
  if (host && orig && namer) {
    host.render = function (this: unknown, ...args: unknown[]): unknown {
      const c = cur;
      if (!c || depth > 0) return orig.apply(this, args);
      depth++;
      const name = namer(args[0]);
      let q: WebGLQuery | null = null;
      if (ext && c.passQueries) {
        q = gl.createQuery();
        if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
      }
      let ret: unknown;
      const t0 = performance.now();
      try {
        const calls = env.countDraws(() => {
          ret = orig.apply(this, args);
        });
        c.cpu.set(name, (c.cpu.get(name) ?? 0) + (performance.now() - t0));
        c.draws.set(name, (c.draws.get(name) ?? 0) + calls);
      } finally {
        depth--;
        if (q && ext) {
          gl.endQuery(ext.TIME_ELAPSED_EXT);
          pending.push({ q, pass: name, frame: c.idx });
          gpuTimer.emitidas++;
          const f = passFrames.get(c.idx);
          if (f) f.left++;
        }
      }
      return ret;
    };
  }
  const unwrap = (): void => {
    if (!host || !orig) return;
    if (hadOwn) host.render = orig;
    else delete (host as { render?: unknown }).render;
  };

  let vecesOculta = 0;
  const onVis = (): void => {
    if (document.hidden) vecesOculta++;
  };
  document.addEventListener("visibilitychange", onVis);

  try {
    let acc = 0;
    let last = performance.now();
    let idx = 0;
    const frameOnce = (now: number, record: boolean): void => {
      const t0 = performance.now();
      const r = advance(acc, (now - last) / 1000, env.stepS, env.maxFrameS);
      last = now;
      acc = r.acc;
      for (let i = 0; i < r.steps; i++) env.step(env.stepS);
      const passQueries = !!ext && !!host && record && idx % 2 === 1;
      const frameQuery = !!ext && record && !passQueries;
      let q: WebGLQuery | null = null;
      if (ext && frameQuery) {
        q = gl.createQuery();
        if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
      }
      if (record) {
        cur = { idx, passQueries, cpu: new Map(), draws: new Map() };
        if (passQueries) passFrames.set(idx, { left: 0, bad: false, ms: new Map() });
      }
      const done = cur;
      let calls = 0;
      try {
        calls = env.countDraws(() => env.render(r.alpha));
      } finally {
        cur = null;
        if (q && ext) {
          gl.endQuery(ext.TIME_ELAPSED_EXT);
          pending.push({ q, pass: null, frame: idx });
          gpuTimer.emitidas++;
        }
      }
      const cpu = performance.now() - t0;
      if (record) {
        frame.tsMs.push(now);
        frame.cpuMs.push(cpu);
        frame.drawCalls.push(calls);
        if (done) {
          for (const [name, ms] of done.cpu) passOf(name).cpuMs.push(ms);
          for (const [name, n] of done.draws) passOf(name).drawCalls.push(n);
        }
        idx++;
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
      if (o.onProgress && now - lastProgress >= 1000) {
        lastProgress = now;
        o.onProgress(Math.max(0, (now - start) / 1000), o.segundos);
      }
    }
    // Vaciar consultas pendientes (la GPU responde unos fotogramas después).
    for (let i = 0; i < 30 && pending.length; i++) {
      await nextFrame();
      poll();
    }
    for (const p of pending.splice(0)) gl.deleteQuery(p.q);

    // Sin vsync: bucle cerrado síncrono, sin ceder al navegador y sin la envoltura de pasadas.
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
      relojResolucionMs: clockResolutionMs(),
      maxUnidadesDeTextura: gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) as number,
      gpuTimer,
      frame,
      pasadas: [...passes.values()],
      sinVsync: { n: o.fotogramasSinVsync, porFotogramaMs, loteMs, lotePorFotogramaMs: loteMs / Math.max(1, o.fotogramasSinVsync) },
      memoria: env.memory(),
      vecesOculta,
    };
  } finally {
    unwrap();
    document.removeEventListener("visibilitychange", onVis);
  }
}
