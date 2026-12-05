import { describe, expect, it } from "vitest";
import { aggregateLevel, canvasBytes, memoryReport, meanFps, median, summarize, validez, worstSecond, type PerfRaw } from "../../src/Client/debug/perfProbe.ts";

const ts = (n: number, dt: number, t0 = 0): number[] => Array.from({ length: n }, (_, i) => t0 + i * dt);

describe("summarize", () => {
  it("percentiles por rango más cercano y % sobre 18,2 ms", () => {
    const v = Array.from({ length: 100 }, (_, i) => i + 1);
    const s = summarize(v);
    expect(s.p50).toBe(50);
    expect(s.p95).toBe(95);
    expect(s.p99).toBe(99);
    expect(s.max).toBe(100);
    expect(s.pctSobre18_2ms).toBe(82);
  });
  it("vacío da NaN, no lanza", () => {
    expect(summarize([]).n).toBe(0);
    expect(summarize([]).p50).toBeNaN();
  });
  it("mediana", () => {
    expect(median([3, 1, 2])).toBe(2);
  });
});

describe("worstSecond", () => {
  it("60 fps constantes: 60 fotogramas por ventana", () => {
    expect(worstSecond(ts(601, 1000 / 60)).fps).toBeGreaterThanOrEqual(59);
  });
  it("encuentra la ventana con un tirón", () => {
    // 3 s a 60 fps, con 1 s a 30 fps entre t = 1000 y 2000.
    const t = [...ts(60, 1000 / 60, 0), ...ts(30, 1000 / 30, 1000), ...ts(61, 1000 / 60, 2000)];
    const w = worstSecond(t);
    expect(w.fps).toBeLessThanOrEqual(31);
    expect(w.startMs).toBeGreaterThanOrEqual(900);
    expect(w.startMs).toBeLessThanOrEqual(1100);
  });
  it("menos de una ventana: media global; con <2 marcas, 0", () => {
    expect(worstSecond(ts(11, 50)).fps).toBeCloseTo(20, 5);
    expect(worstSecond([5]).fps).toBe(0);
  });
  it("meanFps", () => {
    expect(meanFps(ts(61, 1000 / 60))).toBeCloseTo(60, 5);
  });
});

describe("memoria", () => {
  it("el canvas va aparte de las texturas", () => {
    expect(canvasBytes(2532, 1170)).toBe(2532 * 1170 * 4);
    const m = memoryReport({ estimacionJuego: 6_648_516, texturasGestionadasPixi: null, canvasWidth: 2532, canvasHeight: 1170 });
    expect(m.texturasYRenderTargets.bytes).toBe(6_648_516);
    expect(m.texturasGestionadasPixi.bytes).toBeNull();
    expect(m.bufferCanvas.mbTripleBufer).toBeCloseTo(33.9, 1);
    expect(m.totalConTripleBufer.mb).toBeGreaterThan(m.totalConUnBufer.mb);
  });
});

describe("validez", () => {
  const base = { renderer: "ANGLE (Apple, ANGLE Metal Renderer: Apple M5)", gpuTimerDisponible: false };
  it("portátil: ninguna cifra vale para AC-06", () => {
    const v = validez({ ...base, perfil: "gpu", dispositivoPrimario: false });
    expect(v["AC06"]).toBe(false);
    expect(String(v["cpuMs"])).toContain("NO vale para AC-06");
    expect(String(v["gpuMs"])).toContain("No disponible");
  });
  it("ci / SwiftShader: tiempos no válidos", () => {
    const v = validez({ renderer: "SwiftShader", gpuTimerDisponible: true, perfil: "ci", dispositivoPrimario: true });
    expect(v["AC06"]).toBe(false);
    expect(String(v["cpuMs"])).toContain("NO válida");
    expect(String(v["bucleSinVsyncMs"])).toContain("NO válida");
  });
  it("Primario con hardware: vale para AC-06", () => {
    expect(validez({ ...base, perfil: "dispositivo", dispositivoPrimario: true })["AC06"]).toBe(true);
  });
});

describe("aggregateLevel", () => {
  const raw: PerfRaw = {
    calidad: "alta",
    segundos: 2,
    renderer: "x",
    gpuTimer: { disponible: false, motivo: "no expuesta", emitidas: 0, resueltas: 0, descartadasPorDisjoint: 0 },
    frame: { tsMs: ts(121, 1000 / 60), cpuMs: Array(121).fill(2), drawCalls: [8, 8, 10, 8], gpuMs: [] },
    sinVsync: { n: 3, porFotogramaMs: [3, 4, 5], loteMs: 9, lotePorFotogramaMs: 3, sincronizacion: "s" },
    memoria: { estimacionJuego: 1, texturasGestionadasPixi: 1, canvasWidth: 10, canvasHeight: 10 },
  };
  it("agrega CPU, intervalos, dibujos y marca la GPU como no disponible", () => {
    const r = aggregateLevel(raw);
    expect(r.fotogramas).toBe(121);
    expect(r.fpsMedio).toBeCloseTo(60, 5);
    expect(r.cpu.p50).toBe(2);
    expect(r.intervaloRaf.n).toBe(120);
    expect(r.llamadasDeDibujo).toEqual({ mediana: 8, maximo: 10 });
    expect(r.gpu).toEqual({ disponible: false, motivo: "no expuesta" });
    expect(r.sinVsync.porFotograma.p50).toBe(4);
  });
  it("con GPU resuelta da resumen", () => {
    const r = aggregateLevel({ ...raw, frame: { ...raw.frame, gpuMs: [1, 2, 3] } });
    expect("p50" in r.gpu && r.gpu.p50).toBe(2);
  });
});
