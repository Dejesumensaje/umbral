import { describe, expect, it } from "vitest";
import lobby from "../../../content/rooms/muestra-lobby.json";
import { isSolidAt, parseRoom, validateRoom } from "../../../src/Game/Content/room.ts";

describe("sala provisional", () => {
  it("muestra-lobby es válida y tiene lo que pide R-03", () => {
    expect(validateRoom(lobby)).toEqual([]);
    const r = parseRoom(lobby);
    expect(r.data.lights.some((l) => l.kind === "point")).toBe(true);
    expect(r.data.lights.some((l) => l.kind === "emergency")).toBe(true);
    expect(r.data.entities.some((e) => e.kind === "interactable")).toBe(true);
    expect(r.data.entities.some((e) => e.kind === "exit")).toBe(true);
    // Muro norte de dos filas sólidas (cara 48 + tapa 16).
    for (let x = 0; x < r.width; x++) expect(isSolidAt(r, x, 0) && isSolidAt(r, x, 1)).toBe(true);
  });

  it("detecta errores", () => {
    const bad = structuredClone(lobby) as Record<string, unknown>;
    (bad["tiles"] as string[])[3] = "W";
    (bad["lights"] as { x: number }[])[0]!.x = 0.5;
    const e = validateRoom(bad);
    expect(e.some((m) => m.startsWith("tiles[3]"))).toBe(true);
    expect(e.some((m) => m.includes("celda sólida"))).toBe(true);
    expect(() => parseRoom(bad)).toThrow(/Sala no válida/);
  });
});
