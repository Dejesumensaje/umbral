// Sonda de coste de render. SÓLO captura/debug (captureHook.ts y medicion.ts); el juego no la usa.
//
// Mide cosas distintas, y ninguna de ellas es «el p50 de rAF» (que a 60 Hz es el periodo del vsync):
//   - CPU por fotograma: performance.now() alrededor de simulación + render (envío de órdenes GL).
//   - GPU por fotograma: EXT_disjoint_timer_query_webgl2 alrededor de app.render, si existe.
//   - Por pasada: CPU, llamadas de dibujo y GPU de cada renderer.render dentro de app.render.
//     Las consultas de tiempo no se anidan: los fotogramas pares llevan la consulta de fotograma
//     completo y los impares una por pasada. En los impares, justo después de la primera pasada
//     (a mitad de fotograma, como las demás consultas) y fuera de la cifra de CPU, dos suelos
//     (RD-101): una consulta vacía y una consulta alrededor de una pasada vacía de Pixi (destino de
//     1 × 1 px, con limpieza y sin dibujos), que es el coste fijo de partir el fotograma. Con ANGLE
//     Metal la consulta vacía mide 0: el coste fijo es el de partir.
//   - Qué se dibujó: cuadros de partícula y niebla de Pipeline.lastFrame (RD-105).
//   - Bucle sin vsync: N fotogramas seguidos en bucle cerrado con sincronización de GPU.
//   - Reparto por ablación (RD-201): para cada elemento, bloques cortos alternos con el elemento
//     encendido y apagado y la GPU del fotograma entero. Lo que cuesta un elemento es lo que baja el
//     fotograma sin él. Son diferencias de fotogramas enteros: no hay consulta por pasada que sumar.
// La parte pura (resúmenes, validez, informe) está en perfReport.ts.
import { Container, RenderTexture } from "pixi.js";
import { advance } from "../loop.ts";
import type { App } from "../app.ts";
import type { AblacionRaw, ElementoAblacion, FrameRaw, MemoryInput, PassRaw, PerfRaw } from "./perfReport.ts";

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
  /** Qué dibujó el último render; null si no se puede leer. */
  scene?: () => { particleQuads: number; fog: boolean } | null;
  /** Pasada vacía para el suelo de las consultas por pasada (RD-101). */
  emptyPass?: () => { run: () => void; dispose: () => void };
  /** Apaga (o vuelve a encender) un elemento para la medida por ablación (RD-201). */
  ablate?: (elemento: ElementoAblacion, off: boolean) => void;
}

export interface ProbeOptions {
  calidad: "alta" | "baja";
  segundos: number;
  calentamientoS: number;
  fotogramasSinVsync: number;
  onProgress?: (elapsedS: number, totalS: number) => void;
  /** Avisa al pasar a la ablación (k elemento, de n), que no cuenta en onProgress. */
  onAblacion?: (k: number, n: number) => void;
  /** Reparto por ablación (RD-201): bloques alternos encendido/apagado por elemento. */
  ablacion?: { fotogramasPorBloque: number; descartarPorBloque: number; alternancias: number; elementos: readonly ElementoAblacion[] };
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
    scene: () => sceneOf(app.pipeline),
    ablate: (() => {
      // El cono y el halo son estado de la escena (se restauran al valor que tenían); niebla,
      // partículas y canto de contacto, interruptores de Pipeline.ablacion.
      const saved: Partial<Record<"lampOn" | "halo", boolean>> = {};
      const pa = (app.pipeline as unknown as { ablacion?: Record<string, boolean> }).ablacion;
      return (e: ElementoAblacion, off: boolean): void => {
        if (e === "cono" || e === "halo") {
          const k = e === "cono" ? "lampOn" : "halo";
          const cur = app.curr as unknown as Record<string, boolean>;
          if (off) {
            saved[k] = cur[k];
            app.curr = { ...app.curr, [k]: false };
          } else if (saved[k] !== undefined) app.curr = { ...app.curr, [k]: saved[k] };
        } else if (pa && e in pa) pa[e] = off;
      };
    })(),
    emptyPass: () => {
      const target = RenderTexture.create({ width: 1, height: 1, resolution: 1, antialias: false });
      const container = new Container();
      return {
        run: () => app.renderer.render({ container, target, clear: true, clearColor: [0, 0, 0, 0] }),
        dispose: () => {
          target.destroy(true);
          container.destroy();
        },
      };
    },
  };
}

/** Lectura defensiva de Pipeline.lastFrame: si cambia de forma, no hay dato en vez de un error. */
export function sceneOf(pipeline: unknown): { particleQuads: number; fog: boolean } | null {
  const f = (pipeline as { lastFrame?: { particleQuads?: unknown; fog?: unknown } } | null)?.lastFrame;
  if (!f || typeof f.particleQuads !== "number" || typeof f.fog !== "boolean") return null;
  return { particleQuads: f.particleQuads, fog: f.fog };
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
  /** Fotograma completo, una pasada, la consulta vacía o la pasada vacía. */
  kind: "frame" | "pass" | "suelo" | "pasadaVacia";
  pass: string;
  frame: number;
}

export async function runPerf(env: ProbeEnv, o: ProbeOptions): Promise<PerfRaw> {
  const { gl } = env;
  env.setQuality(o.calidad);
  const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2") as TimerExt | null;
  const gpuTimer = { disponible: ext !== null, motivo: ext ? "EXT_disjoint_timer_query_webgl2 presente" : "EXT_disjoint_timer_query_webgl2 no expuesta por este navegador/GPU", emitidas: 0, resueltas: 0, descartadasPorDisjoint: 0 };
  const frame: FrameRaw = { tsMs: [], cpuMs: [], drawCalls: [], gpuMs: [], gpuSumaPasadasMs: [], gpuSueloMs: [], gpuPasadaVaciaMs: [], particleQuads: [], fogFrames: 0 };
  const passes = new Map<string, PassRaw>();
  const passOf = (name: string): PassRaw => {
    let p = passes.get(name);
    if (!p) {
      p = { nombre: name, cpuMs: [], drawCalls: [], gpuMs: [], gpuConsultas: [] };
      passes.set(name, p);
    }
    return p;
  };

  // --- consultas de GPU ---
  const pending: Pending[] = [];
  /** Fotogramas con consultas por pasada: suma por pasada y cuántas faltan por resolver. */
  const passFrames = new Map<number, { left: number; bad: boolean; ms: Map<string, number>; n: Map<string, number> }>();
  const closePassFrame = (idx: number): void => {
    const f = passFrames.get(idx);
    if (!f || f.left > 0) return;
    passFrames.delete(idx);
    if (f.bad) return;
    let total = 0;
    for (const [name, ms] of f.ms) {
      const pr = passOf(name);
      pr.gpuMs.push(ms);
      pr.gpuConsultas.push(f.n.get(name) ?? 1);
      total += ms;
    }
    frame.gpuSumaPasadasMs.push(total);
  };
  const settle = (p: Pending, ms: number | null): void => {
    if (ms === null) gpuTimer.descartadasPorDisjoint++;
    else gpuTimer.resueltas++;
    if (p.kind === "frame") {
      if (ms !== null) frame.gpuMs.push(ms);
    } else if (p.kind === "suelo") {
      if (ms !== null) frame.gpuSueloMs.push(ms);
    } else if (p.kind === "pasadaVacia") {
      if (ms !== null) frame.gpuPasadaVaciaMs.push(ms);
    } else {
      const f = passFrames.get(p.frame);
      if (f) {
        f.left--;
        if (ms === null) f.bad = true;
        else {
          f.ms.set(p.pass, (f.ms.get(p.pass) ?? 0) + ms);
          f.n.set(p.pass, (f.n.get(p.pass) ?? 0) + 1);
        }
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

  const timed = (kind: Pending["kind"], fn: () => void, frameIdx: number): void => {
    if (!ext) return;
    const q0 = gl.createQuery();
    if (!q0) return;
    gl.beginQuery(ext.TIME_ELAPSED_EXT, q0);
    try {
      fn();
    } finally {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      pending.push({ q: q0, kind, pass: "", frame: frameIdx });
      gpuTimer.emitidas++;
    }
  };
  const empty = ext && env.passes ? (env.emptyPass?.() ?? null) : null;

  // --- envoltura de renderer.render para el desglose por pasada ---
  interface Cur {
    idx: number;
    passQueries: boolean;
    cpu: Map<string, number>;
    draws: Map<string, number>;
    /** Suelos ya medidos en este fotograma. */
    suelos: boolean;
    /** CPU gastada en los suelos, que se resta de cpuMs. */
    excluirMs: number;
  }
  let cur: Cur | null = null;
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
          pending.push({ q, kind: "pass", pass: name, frame: c.idx });
          gpuTimer.emitidas++;
          const f = passFrames.get(c.idx);
          if (f) f.left++;
        }
        if (c.passQueries && !c.suelos) {
          // Suelos de RD-101 tras la primera pasada. Con `cur` a null la pasada vacía no se cuenta.
          c.suelos = true;
          const tx = performance.now();
          cur = null;
          try {
            timed("suelo", () => undefined, c.idx);
            if (empty) timed("pasadaVacia", empty.run, c.idx);
          } finally {
            cur = c;
            c.excluirMs += performance.now() - tx;
          }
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
        cur = { idx, passQueries, cpu: new Map(), draws: new Map(), suelos: false, excluirMs: 0 };
        if (passQueries) passFrames.set(idx, { left: 0, bad: false, ms: new Map(), n: new Map() });
      }
      const done = cur;
      let calls = 0;
      try {
        calls = env.countDraws(() => env.render(r.alpha));
      } finally {
        cur = null;
        if (q && ext) {
          gl.endQuery(ext.TIME_ELAPSED_EXT);
          pending.push({ q, kind: "frame", pass: "", frame: idx });
          gpuTimer.emitidas++;
        }
      }
      const cpu = performance.now() - t0 - (done?.excluirMs ?? 0);
      if (record) {
        frame.tsMs.push(now);
        frame.cpuMs.push(cpu);
        frame.drawCalls.push(calls);
        const sc = env.scene?.() ?? null;
        if (sc) {
          frame.particleQuads.push(sc.particleQuads);
          if (sc.fog) frame.fogFrames++;
        }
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

    // Reparto por ablación (RD-201). Para cada elemento, bloques cortos alternos de fotogramas con
    // el elemento encendido (base) y apagado, con la consulta de tiempo del fotograma entero en
    // todos y sin consultas por pasada. Alternar en bloques cortos cancela la deriva del reloj de la
    // GPU, que entre tramos de segundos mueve la base más que lo que cuesta un elemento pequeño.
    let ablacion: AblacionRaw | null = null;
    if (ext && o.ablacion && env.ablate && o.ablacion.elementos.length) {
      const B = o.ablacion.fotogramasPorBloque;
      const D = Math.min(o.ablacion.descartarPorBloque, B - 1);
      const K = o.ablacion.alternancias;
      const own: { q: WebGLQuery; bloque: number[] | null }[] = [];
      const drain = (): void => {
        if (gl.getParameter(ext.GPU_DISJOINT_EXT) as boolean) {
          for (const p of own.splice(0)) gl.deleteQuery(p.q);
          return;
        }
        while (own.length) {
          const p = own[0] as { q: WebGLQuery; bloque: number[] | null };
          if (!gl.getQueryParameter(p.q, gl.QUERY_RESULT_AVAILABLE)) break;
          own.shift();
          p.bloque?.push((gl.getQueryParameter(p.q, gl.QUERY_RESULT) as number) / 1e6);
          gl.deleteQuery(p.q);
        }
      };
      const elementos: AblacionRaw["elementos"] = [];
      last = await nextFrame();
      for (const [ie, e] of o.ablacion.elementos.entries()) {
        o.onAblacion?.(ie + 1, o.ablacion.elementos.length);
        const base: number[][] = [];
        const off: number[][] = [];
        try {
          for (let k = 0; k < 2 * K; k++) {
            const apagado = k % 2 === 1;
            env.ablate(e, apagado);
            const bloque: number[] = [];
            (apagado ? off : base).push(bloque);
            for (let f = 0; f < B; f++) {
              const now = await nextFrame();
              const r = advance(acc, (now - last) / 1000, env.stepS, env.maxFrameS);
              last = now;
              acc = r.acc;
              for (let i = 0; i < r.steps; i++) env.step(env.stepS);
              const q = gl.createQuery();
              if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
              env.render(r.alpha);
              if (q) {
                gl.endQuery(ext.TIME_ELAPSED_EXT);
                // Los primeros fotogramas de cada bloque se descartan (cambio de estado).
                own.push({ q, bloque: f >= D ? bloque : null });
              }
              drain();
            }
          }
        } finally {
          env.ablate(e, false);
        }
        elementos.push({ elemento: e, base, off });
      }
      for (let i = 0; i < 30 && own.length; i++) {
        await nextFrame();
        drain();
      }
      for (const p of own.splice(0)) gl.deleteQuery(p.q);
      ablacion = { fotogramasPorBloque: B, descartarPorBloque: D, alternancias: K, elementos };
    }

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
      ablacion,
    };
  } finally {
    empty?.dispose();
    unwrap();
    document.removeEventListener("visibilitychange", onVis);
  }
}
