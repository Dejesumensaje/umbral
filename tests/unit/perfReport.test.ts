import { describe, expect, it } from "vitest";
import escenariosJson from "../../content/capture/escenarios.json";
import medicionJson from "../../content/capture/medicion.json";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import {
  aggregateLevel,
  buildReport,
  canvasBytes,
  canvasProjections,
  fill,
  gpuPasada,
  largosRelativos,
  sueloGpu,
  masCaro,
  meanFps,
  median,
  memoryReport,
  parseGuardado,
  parseMedicionConfig,
  peorCasoErrors,
  reportFromGuardado,
  rubricSummary,
  summarize,
  validez,
  worstSecond,
  type EscenarioPeorCaso,
  type Guardado,
  type Medida,
  type PerfRaw,
  coherenciaPasadas,
  repartoAblacion,
  type PassReport,
} from "../../src/Client/debug/perfReport.ts";
import { passNamer, sceneOf } from "../../src/Client/debug/perfProbe.ts";

const ts = (n: number, dt: number, t0 = 0): number[] => Array.from({ length: n }, (_, i) => t0 + i * dt);
const cfg = parseMedicionConfig(medicionJson);
const U = { umbralFotogramaLargoMs: 18.2, ventanaPeorSegundoMs: 1000, factorIntervaloLargo: 1.5, factorSueloConsulta: 3 };

describe("medicion.json", () => {
  it("es válido y mide los pisos que tienen atmósfera", () => {
    const pisos = readdirSync(resolve(import.meta.dirname, "../../content/atmosphere"))
      .map((f) => /^piso-(\d+)\.json$/.exec(f)?.[1])
      .filter((n): n is string => !!n)
      .map(Number)
      .sort((a, b) => a - b);
    expect(cfg.pisos).toEqual(pisos);
    expect(cfg.calidades).toEqual(["alta", "baja"]);
  });
  it("el escenario existe y es el peor caso (RD-2)", () => {
    const all = escenariosJson.escenarios as Record<string, EscenarioPeorCaso>;
    const patch = all[cfg.escenario];
    expect(patch).toBeDefined();
    const d = escenariosJson.defaults as EscenarioPeorCaso;
    const merged = { ...d, ...patch, lights: { ...d.lights, ...patch?.lights }, settings: { ...d.settings, ...patch?.settings } };
    expect(peorCasoErrors(merged)).toEqual([]);
  });
  it("peorCasoErrors detecta un escenario que no es el peor caso", () => {
    const e = peorCasoErrors({ lampOn: false, halo: true, followPath: false, lights: { "lampara-recepcion": false }, settings: { reduceFlicker: true } });
    expect(e).toHaveLength(4);
    expect(e[0]).toContain("lampara-recepcion");
  });
  it("rechaza una configuración rota con todos los errores", () => {
    expect(() => parseMedicionConfig({ ...medicionJson, pisos: [1, 1], calidades: ["media"], segundos: 0 })).toThrow(/pisos[\s\S]*calidades[\s\S]*segundos/);
    expect(() => parseMedicionConfig(null)).toThrow();
    expect(() => parseMedicionConfig({ ...medicionJson, factorIntervaloLargo: 1, factorSueloConsulta: 0, claveGuardado: "" })).toThrow(/factorIntervaloLargo[\s\S]*factorSueloConsulta[\s\S]*claveGuardado/);
  });
  it("los factores de RD-101 y RD-103 vienen del contenido", () => {
    expect(cfg.factorIntervaloLargo).toBe(1.5);
    expect(cfg.factorSueloConsulta).toBe(3);
  });
  it("ya no avisa de que no hay partículas (RD-105)", () => {
    expect(JSON.stringify(medicionJson.avisos)).not.toMatch(/partículas/);
  });
  it("ningún texto afirma que AC-06 se cumple", () => {
    const all = JSON.stringify(medicionJson).toLowerCase();
    expect(all).not.toMatch(/cumple ac-06|ac-06 (se )?cumpl|válida para ac-06/);
  });
  it("fill sustituye claves y deja las desconocidas", () => {
    expect(fill("{a} de {b} {c}", { a: 1, b: "dos" })).toBe("1 de dos {c}");
  });
});

describe("summarize", () => {
  it("percentiles por rango más cercano y % sobre el umbral", () => {
    const v = Array.from({ length: 100 }, (_, i) => i + 1);
    const s = summarize(v, 18.2);
    expect(s.p50).toBe(50);
    expect(s.p95).toBe(95);
    expect(s.p99).toBe(99);
    expect(s.max).toBe(100);
    expect(s.pctLargos).toBe(82);
    expect(summarize(v, 50).pctLargos).toBe(50);
  });
  it("vacío da NaN, no lanza", () => {
    expect(summarize([], 18.2).n).toBe(0);
    expect(summarize([], 18.2).p50).toBeNaN();
  });
  it("mediana", () => {
    expect(median([3, 1, 2])).toBe(2);
  });
});

describe("worstSecond", () => {
  it("60 fps constantes: 60 fotogramas por ventana", () => {
    expect(worstSecond(ts(601, 1000 / 60), 1000).fps).toBeGreaterThanOrEqual(59);
  });
  it("encuentra la ventana con un tirón", () => {
    // 3 s a 60 fps, con 1 s a 30 fps entre t = 1000 y 2000.
    const t = [...ts(60, 1000 / 60, 0), ...ts(30, 1000 / 30, 1000), ...ts(61, 1000 / 60, 2000)];
    const w = worstSecond(t, 1000);
    expect(w.fps).toBeLessThanOrEqual(31);
    expect(w.startMs).toBeGreaterThanOrEqual(900);
    expect(w.startMs).toBeLessThanOrEqual(1100);
  });
  it("la ventana viene de los datos y el resultado va en fotogramas por segundo", () => {
    expect(worstSecond(ts(601, 1000 / 60), 500).fps).toBeGreaterThanOrEqual(58);
  });
  it("menos de una ventana: media global; con <2 marcas, 0", () => {
    expect(worstSecond(ts(11, 50), 1000).fps).toBeCloseTo(20, 5);
    expect(worstSecond([5], 1000).fps).toBe(0);
  });
  it("meanFps", () => {
    expect(meanFps(ts(61, 1000 / 60))).toBeCloseTo(60, 5);
  });
});

// Serie de intervalos de rAF a 60 Hz con el temblor del vsync observado en el M5 (ronda 2: máx. 17,8–19,1 ms,
// FPS medio 60,0, ningún fotograma perdido): la mayoría en 16,7 ms y, por parejas, uno tarde y el siguiente
// pronto (el siguiente vsync llega a su hora). Determinista.
function temblor(n: number): number[] {
  const out: number[] = [];
  const P = 1000 / 60;
  for (let i = 0; out.length < n; i++) {
    const d = [0, 0.3, 1.0, 1.7, 2.4][i % 5] as number;
    if (i % 3 === 0) out.push(P + d, P - d);
    else out.push(P + (i % 2 ? 0.2 : -0.2));
  }
  return out.slice(0, n);
}

describe("fotogramas largos y perdidos (RD-103)", () => {
  it("temblor del vsync sin pérdidas: 0 largos y 0 perdidos, aunque el umbral fijo de 18,2 ms marque varios", () => {
    const iv = temblor(3600);
    const r = largosRelativos(iv, 1.5);
    expect(r.medianaMs).toBeCloseTo(1000 / 60, 0);
    expect(r.largos).toBe(0);
    expect(r.pct).toBe(0);
    expect(r.perdidos).toBe(0);
    expect(r.pctPerdidos).toBe(0);
    // El criterio antiguo: el mismo temblor «falla» M13 (≤ 2 %).
    expect(summarize(iv, 18.2).pctLargos).toBeGreaterThan(2);
  });
  it("pérdidas reales: cuenta los intervalos largos y los vsync saltados", () => {
    const P = 1000 / 60;
    const iv = temblor(600);
    iv[100] = 2 * P + 0.4; // un vsync perdido
    iv[200] = 3 * P - 0.6; // dos
    iv[300] = 5 * P; // cuatro
    const r = largosRelativos(iv, 1.5);
    expect(r.largos).toBe(3);
    expect(r.perdidos).toBe(1 + 2 + 4);
    expect(r.pct).toBeCloseTo(0.5, 5);
    expect(r.pctPerdidos).toBeCloseTo((100 * 7) / 607, 5);
  });
  it("el límite es factor × mediana: 1,5 periodos ya es largo, 1,45 no", () => {
    const P = 10;
    const base = Array<number>(99).fill(P);
    expect(largosRelativos([...base, 15], 1.5)).toMatchObject({ largos: 1, perdidos: 1 });
    expect(largosRelativos([...base, 14.5], 1.5)).toMatchObject({ largos: 0, perdidos: 0 });
  });
  it("si va siempre a la mitad del refresco, los perdidos son respecto a ese ritmo", () => {
    const r = largosRelativos(Array<number>(300).fill(1000 / 30), 1.5);
    expect(r.medianaMs).toBeCloseTo(33.33, 1);
    expect(r.perdidos).toBe(0);
  });
  it("intervalos más cortos que la mediana no restan perdidos", () => {
    expect(largosRelativos([10, 10, 10, 2, 2], 1.5).perdidos).toBe(0);
  });
  it("sin intervalos: NaN, no lanza", () => {
    const r = largosRelativos([], 1.5);
    expect(r.n).toBe(0);
    expect(r.pct).toBeNaN();
  });
  it("aggregateLevel lo calcula sobre los intervalos de rAF y deja el umbral fijo aparte", () => {
    let t = 0;
    const tsMs = [0, ...temblor(1200).map((v) => (t += v))];
    const r = aggregateLevel({ ...raw, frame: { ...raw.frame, tsMs } }, U);
    expect(r.largos.perdidos).toBe(0);
    expect(r.largos.pct).toBe(0);
    expect(r.intervaloRaf.pctLargos).toBeGreaterThan(2);
  });
});

describe("GPU por pasada frente al suelo de la consulta (RD-101)", () => {
  // Cifras del M5 en la ronda 2: luz alta 0,221 ms = luz baja 0,217 ms; la pasada vacía ronda 0,2 ms.
  it("por debajo de factor × suelo: bajo el ruido y sin cifra", () => {
    expect(gpuPasada([0.221, 0.21, 0.23], 0.2, 1, 3, 18.2)).toEqual({ gpuMs: null, gpuNetoP50Ms: null, gpuEstado: "bajoElRuido" });
    // Justo en el límite (3 × 0,2 = 0,6) tampoco: tiene que superarlo.
    expect(gpuPasada([0.6], 0.2, 1, 3, 18.2).gpuEstado).toBe("bajoElRuido");
  });
  it("por encima: se publica con el neto", () => {
    const r = gpuPasada([0.9, 1.0, 1.1], 0.2, 1, 3, 18.2);
    expect(r.gpuEstado).toBe("medida");
    expect(r.gpuMs?.p50).toBe(1.0);
    expect(r.gpuNetoP50Ms).toBeCloseTo(0.8, 5);
  });
  it("una pasada con varias consultas paga el suelo varias veces", () => {
    expect(gpuPasada([1.0], 0.2, 2, 3, 18.2).gpuEstado).toBe("bajoElRuido");
    expect(gpuPasada([1.3], 0.2, 2, 3, 18.2).gpuNetoP50Ms).toBeCloseTo(0.9, 5);
  });
  it("sin suelo, suelo 0 o sin muestras: sin dato", () => {
    expect(gpuPasada([1], null, 1, 3, 18.2).gpuEstado).toBe("sinDato");
    expect(gpuPasada([1], 0, 1, 3, 18.2).gpuEstado).toBe("sinDato");
    expect(gpuPasada([], 0.2, 1, 3, 18.2).gpuEstado).toBe("sinDato");
  });
  it("el suelo es el mayor de consulta vacía y pasada vacía", () => {
    const cero = summarize([0, 0, 0], 18.2);
    const pasada = summarize([0.19, 0.2, 0.21], 18.2);
    expect(sueloGpu(cero, pasada)).toEqual({ p50: 0.2, fuente: "pasadaVacia" });
    expect(sueloGpu(summarize([0.3], 18.2), pasada)).toEqual({ p50: 0.3, fuente: "consultaVacia" });
    expect(sueloGpu(cero, null)).toEqual({ p50: 0, fuente: "consultaVacia" });
    expect(sueloGpu(null, null)).toBeNull();
  });
});

describe("memoria (RD-10)", () => {
  it("el canvas físico va aparte de las texturas", () => {
    expect(canvasBytes(2532, 1170)).toBe(2532 * 1170 * 4);
    const m = memoryReport({ estimacionJuego: 6_648_516, texturasGestionadasPixi: null, canvasWidth: 2532, canvasHeight: 1170 });
    expect(m.texturasYRenderTargets.bytes).toBe(6_648_516);
    expect(m.texturasGestionadasPixi.bytes).toBeNull();
    expect(m.canvasFisico).toMatchObject({ ancho: 2532, alto: 1170 });
    expect(m.canvasFisico.mbTripleBufer).toBeCloseTo(33.9, 1);
    expect(m.totalConUnBufer.mb).toBeCloseTo(6.34 + 11.3, 1);
    expect(m.totalConTripleBufer.mb).toBeGreaterThan(m.totalConUnBufer.mb);
  });
  it("el total usa la mayor de las dos lecturas de texturas", () => {
    const m = memoryReport({ estimacionJuego: 1024 * 1024, texturasGestionadasPixi: 3 * 1024 * 1024, canvasWidth: 512, canvasHeight: 512 });
    expect(m.totalConUnBufer.mb).toBe(4);
  });
  it("proyecciones de canvas", () => {
    expect(canvasProjections([{ w: 844, h: 390, dpr: 3 }])[0]).toMatchObject({ canvasFisico: "2532x1170", mbPorBufer: 11.3 });
  });
});

describe("validez", () => {
  const base = { renderer: "ANGLE (Apple, ANGLE Metal Renderer: Apple M5)", gpuTimerDisponible: false, declaradoPrimario: false };
  it("escritorio: no vale para AC-06 y sin GPU lo dice", () => {
    const v = validez({ ...base, perfil: "gpu" }, cfg.validez);
    expect(v.decideAC06).toBe(false);
    expect(v.cpuMs).toContain("NO vale para AC-06");
    expect(v.gpuMs).toContain("No disponible");
    expect(v.renderPorSoftware).toBe(false);
  });
  it("ci / SwiftShader: tiempos no válidos aunque se marque Primario", () => {
    const v = validez({ renderer: "SwiftShader", gpuTimerDisponible: true, perfil: "ci", declaradoPrimario: true }, cfg.validez);
    expect(v.renderPorSoftware).toBe(true);
    expect(v.cpuMs).toContain("NO válida");
    expect(v.sinVsyncMs).toContain("NO válida");
    expect(validez({ ...base, renderer: "ANGLE (Google, Vulkan (SwiftShader Device))", perfil: "dispositivo" }, cfg.validez).renderPorSoftware).toBe(true);
  });
  it("dispositivo declarado Primario: la herramienta sigue sin decidir AC-06", () => {
    const v = validez({ ...base, perfil: "dispositivo", declaradoPrimario: true, gpuTimerDisponible: true }, cfg.validez);
    expect(v.decideAC06).toBe(false);
    expect(v.declaradoPrimario).toBe(true);
    expect(v.AC06).toContain("NO decide AC-06");
    expect(v.gpuMs).toBe(v.cpuMs);
  });
});

const raw: PerfRaw = {
  calidad: "alta",
  segundos: 2,
  renderer: "x",
  relojResolucionMs: 0.1,
  maxUnidadesDeTextura: 16,
  gpuTimer: { disponible: false, motivo: "no expuesta", emitidas: 0, resueltas: 0, descartadasPorDisjoint: 0 },
  frame: { tsMs: ts(121, 1000 / 60), cpuMs: Array<number>(121).fill(2), drawCalls: [8, 8, 10, 8], gpuMs: [], gpuSumaPasadasMs: [], gpuSueloMs: [], gpuPasadaVaciaMs: [], particleQuads: [170, 180, 175], fogFrames: 0 },
  pasadas: [
    { nombre: "albedo", cpuMs: [1, 1, 3], drawCalls: [2, 2, 3], gpuMs: [], gpuConsultas: [] },
    { nombre: "presentacion", cpuMs: [0.5], drawCalls: [1], gpuMs: [0.2, 0.4, 0.6], gpuConsultas: [1, 1, 1] },
  ],
  sinVsync: { n: 3, porFotogramaMs: [3, 4, 5], loteMs: 9, lotePorFotogramaMs: 3 },
  memoria: { estimacionJuego: 1, texturasGestionadasPixi: 1, canvasWidth: 10, canvasHeight: 10 },
  vecesOculta: 0,
};

describe("aggregateLevel", () => {
  it("agrega CPU, intervalos, dibujos y marca la GPU como no disponible", () => {
    const r = aggregateLevel(raw, U);
    expect(r.fotogramas).toBe(121);
    expect(r.fpsMedio).toBeCloseTo(60, 5);
    expect(r.cpuMs.p50).toBe(2);
    expect(r.intervaloRaf.n).toBe(120);
    expect(r.intervaloRaf.pctLargos).toBe(0);
    expect(r.llamadasDeDibujo).toEqual({ mediana: 8, maximo: 10 });
    expect(r.gpuMs).toEqual({ disponible: false, motivo: "no expuesta" });
    expect(r.gpuSumaPasadasMs).toBeNull();
    expect(r.sinVsyncMs.porFotograma.p50).toBe(4);
    expect(r.sinVsyncMs).toMatchObject({ loteMsPorFotograma: 3, tamanoLote: 3 });
    expect(r.relojResolucionMs).toBe(0.1);
    expect(r.gpuSueloConsultaMs).toBeNull();
  });
  it("guarda qué se dibujó: partículas y niebla (RD-105)", () => {
    expect(aggregateLevel(raw, U).escena).toEqual({ cuadrosDeParticula: { mediana: 175, maximo: 180 }, fotogramasConNiebla: 0, niebla: false });
    const r = aggregateLevel({ ...raw, frame: { ...raw.frame, particleQuads: [], fogFrames: 7 } }, U);
    expect(r.escena).toEqual({ cuadrosDeParticula: null, fotogramasConNiebla: 7, niebla: true });
  });
  it("con GPU resuelta da resumen", () => {
    const r = aggregateLevel({ ...raw, frame: { ...raw.frame, gpuMs: [1, 2, 3], gpuSumaPasadasMs: [2, 2] } }, U);
    expect("p50" in r.gpuMs && r.gpuMs.p50).toBe(2);
    expect(r.gpuSumaPasadasMs?.mean).toBe(2);
  });
  it("desglosa por pasada: CPU, dibujos y GPU sólo si supera el suelo de la consulta", () => {
    const [albedo, present] = aggregateLevel({ ...raw, frame: { ...raw.frame, gpuSueloMs: [0, 0, 0], gpuPasadaVaciaMs: [0.1, 0.1, 0.12] } }, U).pasadas;
    expect(albedo).toMatchObject({ nombre: "albedo", gpuMs: null, gpuEstado: "sinDato", llamadasDeDibujo: { mediana: 2, maximo: 3 } });
    expect(albedo?.cpuMs.mean).toBeCloseTo(5 / 3, 5);
    expect(present?.gpuEstado).toBe("medida");
    expect(present?.gpuMs?.p50).toBe(0.4);
    expect(present?.gpuNetoP50Ms).toBeCloseTo(0.3, 5);
    const ruido = aggregateLevel({ ...raw, frame: { ...raw.frame, gpuSueloMs: [0.2, 0.2] } }, U).pasadas[1];
    expect(aggregateLevel({ ...raw, frame: { ...raw.frame, gpuSueloMs: [0.2, 0.2] } }, U).gpuSueloMs).toEqual({ p50: 0.2, fuente: "consultaVacia" });
    expect(ruido).toMatchObject({ gpuMs: null, gpuEstado: "bajoElRuido" });
  });
  it("sin suelo medido no publica la GPU de ninguna pasada", () => {
    expect(aggregateLevel(raw, U).pasadas[1]?.gpuEstado).toBe("sinDato");
  });
});

describe("informe", () => {
  const level = aggregateLevel(raw, U);
  const withGpu = (piso: number, calidad: string, p50: number): Medida => ({ ...level, piso, calidad, gpuMs: { ...summarize([p50], 18.2) } });
  const meta = { fecha: "2026-12-05T00:00:00.000Z", build: "abc", segundosPedidos: 60, declaradoPrimario: false };

  it("piso más caro por calidad, con GPU", () => {
    const r = masCaro([withGpu(1, "alta", 1), withGpu(2, "alta", 1.5), withGpu(3, "alta", 1.2), withGpu(1, "baja", 0.9), withGpu(2, "baja", 0.6)]);
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({ calidad: "alta", criterio: "gpuMs.p50", piso: 2, valorMs: 1.5 });
    expect(r[0]?.diferenciaRelativa).toBeCloseTo(0.5, 5);
    expect(r[1]).toMatchObject({ calidad: "baja", piso: 1 });
  });
  it("sin GPU en alguna medida usa el bucle sin vsync", () => {
    const a: Medida = { ...level, piso: 1 };
    const b: Medida = { ...withGpu(2, "alta", 9), sinVsyncMs: { porFotograma: summarize([7], 18.2), loteMsPorFotograma: 7, tamanoLote: 1 } };
    expect(masCaro([a, b])[0]).toMatchObject({ criterio: "sinVsyncMs.p50", piso: 2, valorMs: 7 });
  });
  it("buildReport: escritorio por software avisa y no decide AC-06", () => {
    const r = buildReport(cfg, { ...meta, perfil: "ci", ronda: 2, renderer: { cadena: "SwiftShader" } }, [{ ...level, piso: 1 }]);
    expect(r.escenario).toBe("perf-peor-caso");
    expect(r.ronda).toBe(2);
    expect(r.validez.decideAC06).toBe(false);
    expect(r.validez.renderPorSoftware).toBe(true);
    expect(r.avisos.join(" ")).toContain("software");
    expect(r.umbralFotogramaLargoMs).toBe(cfg.umbralFotogramaLargoMs);
    expect(r.factorIntervaloLargo).toBe(1.5);
    const txt = r.avisos.join(" ");
    expect(txt).toContain("HUD");
    expect(txt).not.toMatch(/partículas/);
    expect(txt).toContain("lote");
    expect(r.memoriaProyeccionMovil).toHaveLength(cfg.proyeccionesCanvas.length);
  });
  it("buildReport: avisa si la página estuvo oculta", () => {
    const r = buildReport(cfg, { ...meta, perfil: "dispositivo", renderer: { cadena: "Adreno" }, dispositivo: "x" }, [{ ...level, piso: 1, vecesOculta: 2 }]);
    expect(r.avisos[0]).toContain("2 veces");
    expect(r.dispositivo).toBe("x");
    expect(r.avisos.join(" ")).toContain("térmico");
  });
  it("buildReport: añade los avisos que pide quien llama", () => {
    const r = buildReport(cfg, { ...meta, perfil: "dispositivo", renderer: { cadena: "Adreno" }, avisos: [{ clave: "sinPantallaCompleta" }, { clave: "noExiste" }] }, [{ ...level, piso: 1 }]);
    expect(r.avisos.join(" ")).toContain("pantalla completa");
    expect(r.avisos.join(" ")).not.toContain("noExiste");
  });
  it("rubricSummary da cpuMs y gpuMs por piso y calidad, no el intervalo de rAF", () => {
    const r = buildReport(cfg, { ...meta, perfil: "gpu", renderer: { cadena: "Apple M5" } }, [withGpu(1, "alta", 0.7), { ...level, piso: 2 }]);
    const s = rubricSummary(r) as { frame: { piso: number; cpuMs: { p50: number }; gpuMs: { p50: number } | null }[]; draw_calls: unknown[]; texturas: unknown };
    expect(s.frame[0]).toMatchObject({ piso: 1, calidad: "alta", cpuMs: { p50: 2 }, gpuMs: { p50: 0.7 } });
    expect(s.frame[1]?.gpuMs).toBeNull();
    expect(s.draw_calls[0]).toMatchObject({ mediana: 8, maximo: 10, maxUnidadesDeTextura: 16, porPasada: { albedo: { mediana: 2, maximo: 3 } } });
    expect(s.texturas).toMatchObject({ canvasFisico: { ancho: 10, alto: 10 } });
  });
  it("rubricSummary: M13 es el criterio relativo, con el fijo al lado; sin vsync da el lote", () => {
    const r = buildReport(cfg, { ...meta, perfil: "gpu", renderer: { cadena: "Apple M5" } }, [{ ...level, piso: 1 }]);
    const s = rubricSummary(r) as { largos: Record<string, unknown>[]; frame: { sinVsyncMs: Record<string, unknown> }[]; escena: Record<string, unknown>[] };
    expect(s.largos[0]).toMatchObject({ pct: 0, fotogramasPerdidos: 0, pctSobreUmbralFijo: { umbralMs: 18.2, pct: 0 } });
    expect(s.largos[0]?.["criterio"]).toContain("1.5");
    expect(s.frame[0]?.sinVsyncMs).toMatchObject({ loteMsPorFotograma: 3, tamanoLote: 3 });
    expect(s.escena[0]).toMatchObject({ piso: 1, niebla: false });
  });
});

describe("guardado de medicion.html (RD-110)", () => {
  const level = aggregateLevel(raw, U);
  const g: Guardado = {
    version: 1,
    inicio: "2026-12-06T10:00:00.000Z",
    total: 10,
    terminado: false,
    meta: { fecha: "2026-12-06T10:03:00.000Z", perfil: "dispositivo", build: "abc", segundosPedidos: 60, renderer: { cadena: "Adreno" }, dispositivo: "móvil", declaradoPrimario: true, avisos: [{ clave: "panel" }] },
    medidas: [{ ...level, piso: 1 }, { ...level, piso: 1, calidad: "baja" }],
  };
  it("ida y vuelta por JSON (NaN pasa a null) y el informe dice que está incompleto y recuperado", () => {
    const back = parseGuardado(JSON.stringify(g));
    expect(back).not.toBeNull();
    expect(back?.medidas).toHaveLength(2);
    const r = reportFromGuardado(cfg, back as Guardado);
    expect(r.medidas).toHaveLength(2);
    expect(r.dispositivo).toBe("móvil");
    expect(r.validez.decideAC06).toBe(false);
    const txt = r.avisos.join(" ");
    expect(txt).toContain("2 de 10");
    expect(txt).toContain("2026-12-06T10:00:00.000Z");
    expect(txt).toContain("progreso");
  });
  it("terminado: no avisa de incompleto", () => {
    const r = reportFromGuardado(cfg, { ...g, terminado: true });
    expect(r.avisos.join(" ")).not.toContain("Incompleta");
  });
  it("lo roto, vacío o de otra versión da null sin lanzar", () => {
    expect(parseGuardado(null)).toBeNull();
    expect(parseGuardado("")).toBeNull();
    expect(parseGuardado("{no es json")).toBeNull();
    expect(parseGuardado(JSON.stringify({ ...g, version: 2 }))).toBeNull();
    expect(parseGuardado(JSON.stringify({ ...g, medidas: [{ piso: "1" }] }))).toBeNull();
    expect(parseGuardado(JSON.stringify({ ...g, meta: { perfil: "dispositivo" } }))).toBeNull();
  });
});

describe("sceneOf", () => {
  it("lee Pipeline.lastFrame y no rompe si cambia de forma", () => {
    expect(sceneOf({ lastFrame: { particleQuads: 12, fog: true, passes: 5 } })).toEqual({ particleQuads: 12, fog: true });
    expect(sceneOf({ lastFrame: { particleQuads: "x", fog: true } })).toBeNull();
    expect(sceneOf({})).toBeNull();
    expect(sceneOf(null)).toBeNull();
  });
});

describe("passNamer", () => {
  it("nombra por destino; sin destino es la presentación; lo desconocido no rompe", () => {
    const a = {};
    const b = {};
    const name = passNamer([[a, "albedo"], [b, "luz"]]);
    expect(name({ target: a })).toBe("albedo");
    expect(name({ target: b })).toBe("luz");
    expect(name({ container: {} })).toBe("presentacion");
    expect(name(undefined)).toBe("presentacion");
    expect(name({ target: { width: 4, height: 2 } })).toBe("otra:4x2");
  });
});

describe("RD-201: lo publicado no suma más que el fotograma", () => {
  const pasada = (nombre: string, neto: number | null, estado: PassReport["gpuEstado"]): PassReport => ({
    nombre,
    cpuMs: { mean: 0.1, p95: 0.2 },
    gpuMs: neto === null ? null : { mean: neto, p50: neto, p95: neto, p99: neto, min: neto, max: neto, n: 3, pctLargos: 0 } as unknown as PassReport["gpuMs"],
    gpuNetoP50Ms: neto,
    gpuConsultas: 1,
    gpuEstado: estado,
    llamadasDeDibujo: { mediana: 1, maximo: 1 },
  });

  it("si la suma de netos publicados pasa del fotograma, ninguna pasada se publica", () => {
    const r = coherenciaPasadas([pasada("composicion", 1.5, "medida"), pasada("presentacion", 0.6, "medida"), pasada("albedo", null, "bajoElRuido")], 1.2);
    expect(r.map((p) => p.gpuEstado)).toEqual(["incoherente", "incoherente", "bajoElRuido"]);
    expect(r.every((p) => p.gpuMs === null && p.gpuNetoP50Ms === null)).toBe(true);
  });

  it("si cabe en el fotograma, se publica tal cual; sin GPU de fotograma, no se toca", () => {
    const ps = [pasada("presentacion", 0.4, "medida"), pasada("luz", 0.3, "medida")];
    expect(coherenciaPasadas(ps, 1.2)).toEqual(ps);
    expect(coherenciaPasadas(ps, null)).toEqual(ps);
  });

  it("ablación: el ahorro es la mediana de las diferencias por pareja de bloques, y la deriva se cancela", () => {
    // La base deriva de 1,0 a 1,6 ms entre parejas; el cono cuesta siempre 0,3 y la niebla nada.
    const deriva = [1.0, 1.2, 1.4, 1.6];
    const bloque = (v: number): number[] => [v, v, v];
    const r = repartoAblacion({
      fotogramasPorBloque: 16,
      descartarPorBloque: 4,
      alternancias: 4,
      elementos: [
        { elemento: "cono", base: deriva.map(bloque), off: deriva.map((d) => bloque(d - 0.3)) },
        { elemento: "niebla", base: deriva.map(bloque), off: deriva.map((d, k) => bloque(d + (k % 2 ? 0.02 : -0.02))) },
      ],
    });
    expect(r).not.toBeNull();
    const [cono, niebla] = r!.elementos;
    expect(cono!.ahorroP50Ms).toBeCloseTo(0.3, 9);
    expect(cono!.dispersionMs).toBeCloseTo(0, 9);
    expect(cono!.sobreElRuido).toBe(true);
    expect(Math.abs(niebla!.ahorroP50Ms)).toBeLessThanOrEqual(0.02 + 1e-9);
    expect(niebla!.sobreElRuido).toBe(false);
    // Sólo suman los ahorros positivos sobre el ruido, y caben en la base.
    expect(r!.sumaAhorrosMs).toBeCloseTo(0.3, 9);
    expect(r!.coherente).toBe(true);
    expect(repartoAblacion(null)).toBeNull();
  });

  it("medicion.json pide la ablación de los cinco elementos", () => {
    expect(medicionJson.ablacion.elementos).toEqual(["cono", "halo", "niebla", "particulas", "lineaContacto"]);
  });
});
