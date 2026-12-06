import { describe, expect, it } from "vitest";
import kitAtlas from "../../../assets/atlas/kit-piso-1.json";
import display from "../../../content/balance/display.json";
import lobby from "../../../content/rooms/muestra-lobby.json";
import { floorCellAt, footprintBounds, footprintRects, isSolidAt, isWallAt, OCC_PROP, OCC_WALL, parseRoom, validateRoom } from "../../../src/Game/Content/room.ts";

const B = display.northWallBlockTiles;
const clone = (): Record<string, unknown> => structuredClone(lobby) as Record<string, unknown>;
type P = { id: string; footprint: number[] | null; occludesLight: boolean };

describe("sala de muestra (esquema v2)", () => {
  it("muestra-lobby es válida y tiene lo que pide R-03", () => {
    expect(validateRoom(lobby, B)).toEqual([]);
    const r = parseRoom(lobby, B);
    expect(r.data.lights.some((l) => l.kind === "point")).toBe(true);
    expect(r.data.lights.some((l) => l.kind === "emergency")).toBe(true);
    expect(r.data.entities.some((e) => e.kind === "interactable")).toBe(true);
    expect(r.data.entities.some((e) => e.kind === "exit")).toBe(true);
    // Muro norte de dos filas sólidas.
    for (let x = 0; x < r.width; x++) expect(isSolidAt(r, x, 0) && isSolidAt(r, x, 1)).toBe(true);
  });

  it("las huellas de props se suman a la colisión; sólo las que ocluyen, a la oclusión", () => {
    const r = parseRoom(lobby, B);
    const col = r.data.props.find((p) => p.id === "columna-1");
    const sofa = r.data.props.find((p) => p.id === "sofa");
    expect(col?.footprint && sofa?.footprint).toBeTruthy();
    const [cx, cy] = footprintBounds(col!.footprint)!;
    const [sx, sy] = footprintBounds(sofa!.footprint)!;
    expect(isSolidAt(r, cx, cy)).toBe(true);
    expect(isWallAt(r, cx, cy)).toBe(false);
    expect(r.occluder[cy * r.width + cx]).toBe(OCC_PROP);
    expect(isSolidAt(r, sx, sy)).toBe(true);
    expect(r.occluder[sy * r.width + sx]).toBe(0);
    expect(r.occluder[0]).toBe(OCC_WALL);
  });

  it("DL-102: el hueco de la U del mostrador es transitable; las alas y el frente bloquean", () => {
    const r = parseRoom(lobby, B);
    const m = r.data.props.find((p) => p.id === "mostrador")!;
    expect(footprintRects(m.footprint).length).toBeGreaterThan(1);
    expect(footprintBounds(m.footprint)).toEqual([2, 5, 4, 2]);
    expect(isSolidAt(r, 3, 5)).toBe(false);
    expect(isSolidAt(r, 4, 5)).toBe(false);
    for (const [x, y] of [[2, 5], [5, 5], [2, 6], [3, 6], [4, 6], [5, 6]] as const) expect(isSolidAt(r, x, y), `${x},${y}`).toBe(true);
  });

  it("huella como lista de rectángulos: valida enteros y solapes", () => {
    const j = clone();
    const props = j["props"] as { id: string; footprint: unknown }[];
    props.find((p) => p.id === "mostrador")!.footprint = [[2, 5, 1, 1], [2, 5, 1, 1]];
    expect(validateRoom(j, B).some((e) => e.includes("solapada"))).toBe(true);
    props.find((p) => p.id === "mostrador")!.footprint = [[2, 5, 1.5, 1]];
    expect(validateRoom(j, B).some((e) => e.includes("footprint debe ser"))).toBe(true);
  });

  it("los pasos entre props miden al menos 2 tiles (del spawn a la puerta de la mampara)", () => {
    // BFS con un cuerpo de 2 × 2 tiles.
    const r = parseRoom(lobby, B);
    const free = (x: number, y: number): boolean => !isSolidAt(r, x, y) && !isSolidAt(r, x + 1, y) && !isSolidAt(r, x, y + 1) && !isSolidAt(r, x + 1, y + 1);
    const start = [Math.floor(r.data.spawn.x) - 1, Math.floor(r.data.spawn.y) - 1] as const;
    expect(free(...start)).toBe(true);
    const seen = new Set([start.join(",")]);
    const q: (readonly [number, number])[] = [start];
    while (q.length) {
      const [x, y] = q.shift()!;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const k = `${x + dx},${y + dy}`;
        if (!seen.has(k) && free(x + dx, y + dy)) {
          seen.add(k);
          q.push([x + dx, y + dy]);
        }
      }
    }
    // Llega a los dos lados de la mampara y al pie de la salida.
    expect([...seen].some((k) => Number(k.split(",")[0]) >= 18)).toBe(true);
    const exit = r.data.entities.find((e) => e.kind === "exit")!;
    expect([...seen].some((k) => k === `${Math.floor(exit.x) - 1},2` || k === `${Math.floor(exit.x)},2`)).toBe(true);
  });

  it("todas las celdas del kit que nombra la sala existen en el atlas (salvo huecos declarados)", () => {
    const frames = new Set(Object.keys(kitAtlas.frames));
    const r = parseRoom(lobby, B);
    const names = [
      ...Object.values(r.data.floorGrid.legend),
      ...r.data.northWalls.map((b) => b.frame),
      ...r.data.props.map((p) => p.sprite),
      "muro_tapa",
    ];
    expect(names.filter((n) => !frames.has(n))).toEqual([]);
    // Hueco declarado del kit: la llave no tiene celda.
    expect(r.data.entities.filter((e) => e.sprite && !frames.has(e.sprite)).map((e) => e.sprite)).toEqual(["llave"]);
  });

  it("las celdas de suelo cubren la sala por bloques de 2 × 2", () => {
    const r = parseRoom(lobby, B);
    expect(floorCellAt(r, 0, 0)).toBe(floorCellAt(r, 1, 1));
    for (let y = 0; y < r.height; y++) for (let x = 0; x < r.width; x++) expect(floorCellAt(r, x, y)).not.toBeNull();
  });

  it("detecta errores", () => {
    const bad = clone();
    (bad["tiles"] as string[])[3] = "W";
    (bad["lights"] as { x: number; y: number }[])[0]!.x = 0.5;
    const e = validateRoom(bad, B);
    expect(e.some((m) => m.startsWith("tiles[3]"))).toBe(true);
    expect(e.some((m) => m.includes("dentro de un muro"))).toBe(true);
    expect(() => parseRoom(bad, B)).toThrow(/Sala no válida/);
  });

  it("detecta huellas sobre muros, solapadas, oclusión sin huella y spawn bloqueado", () => {
    const bad = clone();
    const props = bad["props"] as P[];
    props[0]!.footprint = [0, 5, 1, 1];
    props[1]!.footprint = null;
    props[1]!.occludesLight = true;
    const col = props.find((p) => p.id === "columna-2")!;
    col.footprint = [...props.find((p) => p.id === "columna-1")!.footprint!];
    (bad["spawn"] as { x: number; y: number }) = { ...(bad["spawn"] as object), x: 9.5, y: 10.5 } as never;
    const e = validateRoom(bad, B).join("\n");
    expect(e).toMatch(/huella sobre un muro/);
    expect(e).toMatch(/occludesLight sin huella/);
    expect(e).toMatch(/huella solapada/);
    expect(e).toMatch(/spawn en celda sólida/);
  });

  it("detecta floorGrid mal dimensionado y bloques de muro norte sobre suelo", () => {
    const bad = clone();
    (bad["floorGrid"] as { rows: string[] }).rows.pop();
    (bad["northWalls"] as { y: number }[])[0]!.y = 2;
    const e = validateRoom(bad, B).join("\n");
    expect(e).toMatch(/floorGrid.rows: se esperaban/);
    expect(e).toMatch(/northWalls\[0\]: celda/);
  });
});
