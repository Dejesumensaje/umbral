import { describe, expect, it } from "vitest";
import { Palette } from "../../../scripts/assets/lib/color.ts";
import { chiSquare, computeMetrics, darknessShare, gridIntegrity, histogramDistance, lumaHistogram, meanLuminance, paletteConformity, uniqueColors } from "../../../scripts/assets/lib/metrics.ts";
import { composeSheet } from "../../../scripts/assets/lib/sheet.ts";
import { newImg, setPx, getPx, type Img } from "../../../scripts/assets/lib/types.ts";
import { analyzeFlicker, analyzeSeries, judgeFlicker } from "../../../scripts/capture/flickerAnalysis.ts";
import { contrastOfRect, toRect } from "../../../scripts/capture/legibility.ts";
import { percentile, summarizeFrameTimes } from "../../../scripts/capture/lib/stats.ts";
import { buildFfmpegArgs } from "../../../scripts/video/frames.ts";
import { estimarPeriodo, medirCiclo } from "../../../scripts/video/lib/ciclo.ts";
import { parseArgs } from "../../../scripts/lib/args.ts";
import { solid, upscale, rng } from "./helpers.ts";

describe("métricas de imagen", () => {
  const pal = new Palette([[0, 0, 0], [255, 255, 255]]);
  it("paleta, colores únicos, oscuridad y luminancia", () => {
    const img = solid(10, 10, [0, 0, 0]);
    for (let x = 0; x < 10; x++) setPx(img, x, 0, 255, 255, 255, 255);
    setPx(img, 5, 5, 1, 1, 1, 255);
    expect(paletteConformity(img, pal)).toBeCloseTo(99, 5);
    expect(uniqueColors(img)).toBe(3);
    expect(darknessShare(img)).toBeCloseTo(90, 5); // 90 oscuros (negro y casi negro) de 100; 10 blancos
    expect(meanLuminance(solid(2, 2, [255, 255, 255]))).toBeCloseTo(1, 5);
  });
  it("histograma de luminancia en 16 cubos suma 1", () => {
    const h = lumaHistogram(solid(4, 4, [255, 255, 255]), 16);
    expect(h).toHaveLength(16);
    expect(h[15]).toBe(1);
    expect(h.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
  });
  it("distancia de histograma: 0 contra sí misma y > 0 contra otra", () => {
    const a = solid(8, 8, [20, 30, 40]);
    const b = solid(8, 8, [200, 180, 50]);
    expect(histogramDistance(a, a)).toBe(0);
    expect(histogramDistance(a, b)).toBeGreaterThan(0.5);
    expect(chiSquare([0.5, 0.5], [0.5, 0.5])).toBe(0);
  });
  it("integridad de rejilla: 100 % en ×k exacto, baja con desenfoque o k erróneo", () => {
    const base = newImg(16, 16);
    const r = rng(5);
    for (let i = 0; i < 256; i++) base.data.set([Math.floor(r() * 4) * 60, 10, 10, 255], i * 4);
    const up = upscale(base, 4);
    expect(gridIntegrity(up, 4).porcentaje).toBe(100);
    const blur: Img = { w: up.w, h: up.h, data: new Uint8Array(up.data) };
    for (let y = 0; y < blur.h; y++) for (let x = 1; x < blur.w; x += 4) {
      const p = getPx(up, x - 1, y);
      setPx(blur, x, y, Math.round((p[0] + getPx(up, x, y)[0]) / 2) + 7, p[1], p[2], 255);
    }
    expect(gridIntegrity(blur, 4).porcentaje).toBeLessThan(60);
    expect(gridIntegrity(up, 3).porcentaje).toBeLessThan(100);
  });
  it("computeMetrics agrega todo", () => {
    const m = computeMetrics(solid(8, 8, [0, 0, 0]), { palette: pal, ref: solid(8, 8, [0, 0, 0]), k: 2 });
    expect(m.paleta?.conformidad).toBe(100);
    expect(m.distanciaHistograma).toBe(0);
    expect(m.rejilla?.porcentaje).toBe(100);
    expect(m.histogramaLuminancia[0]).toBe(1);
  });
});

describe("análisis de parpadeo", () => {
  const sample = (f: (t: number) => number, secs: number, hz = 60) => Array.from({ length: secs * hz }, (_, i) => ({ t: i / hz, global: f(i / hz) }));
  it("serie que cumple: 2 destellos/s en ráfagas de 1,5 s", () => {
    const s = sample((t) => (t % 4 < 1.5 ? (Math.floor(t / 0.5) % 2 === 0 ? 0.3 : 0.1) : 0.1), 20);
    const r = analyzeFlicker(s);
    expect(r.destellosPorSegundoMax).toBeLessThanOrEqual(3);
    expect(r.episodioMaxS).toBeLessThanOrEqual(2);
    expect(judgeFlicker(r).ok).toBe(true);
  });
  it("serie que viola: 10 transiciones/s sostenidas 3 s", () => {
    const s = sample((t) => (t > 2 && t < 5 ? (Math.floor(t / 0.1) % 2 === 0 ? 0.8 : 0.1) : 0.1), 8);
    const r = analyzeFlicker(s);
    expect(r.destellosPorSegundoMax).toBeGreaterThan(3);
    expect(r.episodioMaxS).toBeGreaterThan(2);
    const v = judgeFlicker(r);
    expect(v.ok).toBe(false);
    expect(v.motivos).toHaveLength(2);
  });
  it("un cambio lento (fundido de 4 s) no cuenta como transición brusca", () => {
    const s = sample((t) => 0.1 + 0.4 * Math.min(1, t / 4), 6);
    expect(analyzeSeries(s.map((x) => x.t), s.map((x) => x.global), { duracionMaxTransicion: 0.2 }).transiciones).toHaveLength(0);
  });
  it("con Reducir parpadeo exige cero transiciones bruscas", () => {
    const smooth = sample((t) => 0.2 + 0.1 * Math.sin((2 * Math.PI * t) / 4), 20);
    const rs = analyzeFlicker(smooth, { duracionMaxTransicion: 0.2 });
    expect(judgeFlicker(rs, { reducido: true }).ok).toBe(true);
    const hard = sample((t) => (Math.floor(t / 0.5) % 2 === 0 ? 0.4 : 0.1), 5);
    expect(judgeFlicker(analyzeFlicker(hard, { duracionMaxTransicion: 0.2 }), { reducido: true }).ok).toBe(false);
  });
  it("analiza bloques y reporta el peor", () => {
    const n = 60 * 4;
    const s = Array.from({ length: n }, (_, i) => ({ t: i / 60, global: 0.1, bloques: [0.1, Math.floor(i / 6) % 2 === 0 ? 0.6 : 0.1] }));
    const r = analyzeFlicker(s);
    expect(r.destellosPorSegundoMax).toBe(0);
    expect(r.peorBloque?.indice).toBe(1);
    expect(r.peorBloque?.destellosPorSegundoMax).toBeGreaterThan(3);
  });
});

describe("legibilidad, estadísticas y utilidades", () => {
  it("contraste de un rectángulo claro sobre fondo oscuro", () => {
    const img = solid(40, 40, [0, 0, 0]);
    for (let y = 15; y < 25; y++) for (let x = 15; x < 25; x++) setPx(img, x, y, 255, 255, 255, 255);
    const r = contrastOfRect(img, [15, 15, 10, 10], 8);
    expect(r?.ratio).toBeCloseTo(21, 1);
    expect(toRect({ x: 1, y: 2, w: 3, h: 4 })).toEqual([1, 2, 3, 4]);
    expect(toRect([1, 2, 3, 4])).toEqual([1, 2, 3, 4]);
    expect(toRect("x")).toBeNull();
  });
  it("percentiles y resumen de fotogramas", () => {
    expect(percentile([1, 2, 3, 4, 5], 50)).toBe(3);
    const s = summarizeFrameTimes([10, 10, 10, 30]);
    expect(s.pctSobre20ms).toBe(25);
    expect(s.p50).toBe(10);
  });
  it("hoja de contacto con etiquetas", () => {
    const sheet = composeSheet([{ label: "A1", img: solid(8, 8, [255, 0, 0]) }, { label: "B", img: solid(8, 8, [0, 255, 0]) }], { columnas: 2, celda: [16, 16] });
    expect(sheet.w).toBeGreaterThan(32);
    expect(sheet.data.some((v, i) => i % 4 === 0 && v === 230)).toBe(true); // texto dibujado
  });
  it("argumentos", () => {
    const a = parseArgs(["x", "--k", "4", "--prod", "--out=d"], ["prod"]);
    expect(a._).toEqual(["x"]);
    expect(a.flags).toEqual({ k: "4", prod: true, out: "d" });
    expect(buildFfmpegArgs("c.mp4", "o", { fps: 12, crop: "1,2,30,40" }).join(" ")).toContain("fps=12,crop=30:40:1:2");
  });
});

// Figura sintética: torso fijo + dos piernas; el pie izquierdo oscila con periodo conocido.
function figura(w: number, h: number, frame: number, periodo: number, bg: [number, number, number]): Img {
  const img = solid(w, h, bg);
  const fase = Math.cos((2 * Math.PI * frame) / periodo);
  const bob = Math.round(1.5 * Math.cos((4 * Math.PI * frame) / periodo)); // balanceo: 2 por ciclo
  const cx = 40;
  const top = 10 + bob;
  const fill = (x0: number, y0: number, x1: number, y1: number): void => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) setPx(img, x, y, 200, 120, 60, 255);
  };
  fill(cx - 5, top, cx + 5, top + 20); // torso + cabeza
  fill(cx + 3, top + 21, cx + 5, top + 38); // pierna derecha fija
  const footX = Math.round(cx - 4 - 10 * (1 + fase) / 2); // pie izquierdo: entre cx-4 y cx-14
  for (let y = top + 21; y <= top + 38; y++) {
    const t = (y - (top + 21)) / 17;
    const x = Math.round(cx - 5 + (footX - (cx - 5)) * t);
    setPx(img, x, y, 200, 120, 60, 255);
    setPx(img, x + 1, y, 200, 120, 60, 255);
  }
  return img;
}

describe("medición de ciclo", () => {
  const P = 12;
  const frames = Array.from({ length: 48 }, (_, i) => figura(80, 60, i, P, [30, 30, 30]));
  const rep = medirCiclo(frames, 12);
  it("segmenta al sujeto por diferencia con el fondo", () => {
    expect(rep.fotogramasValidos).toBe(48);
    expect(rep.frames[0]?.altura).toBeGreaterThan(35);
    expect(rep.alturaMedia).toBeGreaterThan(35);
  });
  it("estima el periodo del ciclo (12 fotogramas = 1 s a 12 fps)", () => {
    expect(rep.periodoFotogramas).not.toBeNull();
    expect(rep.periodoFotogramas as number).toBeCloseTo(P, 0);
    expect(rep.periodoSegundos as number).toBeCloseTo(1, 1);
  });
  it("amplitud de balanceo, zancada y fase de contacto", () => {
    expect(rep.balanceoVerticalPx).toBeGreaterThan(0.5);
    expect(rep.balanceoVerticalPctAltura).toBeGreaterThan(0);
    expect(rep.periodoBalanceoFotogramas as number).toBeCloseTo(P / 2, 0);
    expect(rep.aperturaMaxPx).toBeGreaterThan(rep.aperturaMinPx);
    expect(rep.zancadaRelativaAltura).toBeGreaterThan(0.2);
    expect(rep.fasesContactoFotogramas.length).toBeGreaterThanOrEqual(3);
    expect(rep.faseContacto).not.toBeNull();
  });
  it("sin movimiento no hay ciclo", () => {
    expect(estimarPeriodo(new Array(30).fill(5))).toBeNull();
    const quieto = Array.from({ length: 20 }, () => figura(80, 60, 0, P, [30, 30, 30]));
    expect(medirCiclo(quieto, 12).periodoFotogramas).toBeNull();
  });
  it("fotograma vacío no rompe", () => {
    const r = medirCiclo([solid(10, 10, [5, 5, 5])], 12);
    expect(r.fotogramasValidos).toBe(0);
  });
});
