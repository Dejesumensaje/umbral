import { describe, expect, it } from "vitest";
import { bleedPolygon, pointInPolygon, segmentsFromGrid, visibilityPolygon } from "../../../src/Game/Systems/visibility.ts";

const T = 32;
function grid(rows: string[]): { o: Uint8Array; w: number; h: number } {
  const h = rows.length;
  const w = (rows[0] as string).length;
  const o = new Uint8Array(w * h);
  rows.forEach((r, y) => [...r].forEach((c, x) => (o[y * w + x] = c === "#" ? 1 : 0)));
  return { o, w, h };
}

describe("segmentsFromGrid", () => {
  it("una sala vacía da 4 segmentos fusionados", () => {
    const g = grid(["...", "..."]);
    expect(segmentsFromGrid(g.o, g.w, g.h, T)).toHaveLength(4);
  });
  it("una columna central añade 4 segmentos", () => {
    const g = grid(["...", ".#.", "..."]);
    expect(segmentsFromGrid(g.o, g.w, g.h, T)).toHaveLength(8);
  });
  it("dos sólidos contiguos no dejan borde interior", () => {
    const g = grid(["##.", "..."]);
    const segs = segmentsFromGrid(g.o, g.w, g.h, T);
    expect(segs.some((s) => s.ax === T && s.bx === T && s.ay === 0 && s.by === T)).toBe(false);
  });
});

describe("visibilityPolygon", () => {
  it("en sala abierta ve todo el interior", () => {
    const g = grid([".....", ".....", "....."]);
    const segs = segmentsFromGrid(g.o, g.w, g.h, T);
    const poly = visibilityPolygon(80, 48, segs, 1000);
    for (const [x, y] of [[2, 2], [158, 2], [2, 94], [158, 94], [80, 48]]) expect(pointInPolygon(x as number, y as number, poly)).toBe(true);
    expect(pointInPolygon(170, 48, poly)).toBe(false);
  });

  it("una columna proyecta sombra detrás y no tapa los lados", () => {
    const g = grid([".......", "...#...", "......."]);
    const segs = segmentsFromGrid(g.o, g.w, g.h, T);
    const ox = 16;
    const oy = 48;
    const poly = visibilityPolygon(ox, oy, segs, 1000);
    expect(pointInPolygon(200, 48, poly)).toBe(false); // detrás de la columna
    expect(pointInPolygon(200, 8, poly)).toBe(true); // fila de arriba, a la vista
    expect(pointInPolygon(100, 48, poly)).toBe(false); // dentro de la columna
  });

  it("el radio recorta el polígono", () => {
    const g = grid([".........."]);
    const poly = visibilityPolygon(16, 16, segmentsFromGrid(g.o, g.w, g.h, T), 40);
    expect(pointInPolygon(50, 16, poly)).toBe(true);
    expect(pointInPolygon(60, 16, poly)).toBe(false);
  });

  it("origen exactamente en la esquina de un sólido no rompe el polígono", () => {
    const g = grid(["....", ".#..", "...."]);
    const segs = segmentsFromGrid(g.o, g.w, g.h, T);
    const poly = visibilityPolygon(64, 64, segs, 1000);
    expect(poly.length).toBeGreaterThan(3);
    expect(poly.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true);
    expect(pointInPolygon(100, 80, poly)).toBe(true);
    expect(pointInPolygon(8, 80, poly)).toBe(true);
    expect(pointInPolygon(8, 8, poly)).toBe(false); // la diagonal cruza el sólido
  });

  it("un pasillo en L: el codo oculto queda fuera", () => {
    const g = grid(["....#", "###.#", "###.."]);
    const segs = segmentsFromGrid(g.o, g.w, g.h, T);
    const poly = visibilityPolygon(16, 16, segs, 1000);
    expect(pointInPolygon(144, 80, poly)).toBe(false);
    expect(pointInPolygon(112, 16, poly)).toBe(true);
  });

  it("bleedPolygon aleja los vértices del origen", () => {
    const out = bleedPolygon([{ x: 10, y: 0 }], 0, 0, 5);
    expect(out[0]).toEqual({ x: 15, y: 0 });
  });

  it("los segmentos heredan el tipo de oclusor y el borde exterior cuenta como muro", () => {
    // 1 = muro, 2 = prop.
    const w = 5;
    const h = 3;
    const o = [0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0];
    const segs = segmentsFromGrid(o, w, h, T);
    expect(segs.filter((s) => s.kind === 2)).toHaveLength(4);
    expect(segs.filter((s) => s.kind === 1)).toHaveLength(4);
  });

  it("el sangrado sólo se aplica a impactos contra muros: no hay fuga detrás de un prop de 1 tile", () => {
    // Prop de 1 × 1 en (3, 1); luz a su izquierda; el suelo justo detrás queda a oscuras.
    const o = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const segs = segmentsFromGrid(o, 7, 3, T);
    const ox = 16;
    const oy = 48;
    const poly = visibilityPolygon(ox, oy, segs, 400);
    const wallOnly = bleedPolygon(poly, ox, oy, 16, (k) => k === 1);
    const all = bleedPolygon(poly, ox, oy, 16);
    // La cara oeste del prop está en x = 96: con sangrado general la luz entra 8 px en él;
    // con sangrado sólo en muros, no. Detrás (x = 132) nunca hay luz.
    expect(pointInPolygon(104, 48, wallOnly)).toBe(false);
    expect(pointInPolygon(104, 48, all)).toBe(true);
    expect(pointInPolygon(132, 48, wallOnly)).toBe(false);
    // Los vértices sobre muros sí se desplazan.
    const onWall = poly.findIndex((p) => p.kind === 1);
    expect(onWall).toBeGreaterThanOrEqual(0);
    expect(wallOnly[onWall]).not.toEqual(poly[onWall]);
  });
});
