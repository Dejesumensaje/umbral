// Esquema PROVISIONAL de sala (R-03). Lo reconciliará Mario con room.schema.json.
// Las coordenadas de luces y entidades van en tiles (pueden ser fraccionarias).
import type { Facing } from "../Presentation/scriptedPath.ts";

export interface TileDef {
  /** ID de tile; el render lo resuelve contra su TileTextureSource. */
  tile: string;
  /** Si bloquea la luz (los muros sí; un mostrador bajo, no). Sólo aplica a celdas sólidas. */
  occludesLight: boolean;
  /**
   * Alto visual de la cara frontal y de la tapa (vista ¾) cuando la celda es sólida y
   * tiene suelo al sur. Si faltan, se usan `wallFaceHeightPx`/`wallCapHeightPx` de
   * `content/balance/display.json`. Un mostrador bajo declara valores menores.
   */
  faceHeightPx?: number;
  capHeightPx?: number;
}

export type LightKind = "point" | "emergency";

export interface LightDef {
  id: string;
  kind: LightKind;
  x: number;
  y: number;
  radiusTiles: number;
  intensity: number;
  /** Color de luz del motor, `#RRGGBB`. */
  color: string;
  /** Semilla del parpadeo (sólo `emergency`). */
  flickerSeed?: number;
}

export type EntityKind = "interactable" | "exit";

export interface EntityDef {
  id: string;
  kind: EntityKind;
  x: number;
  y: number;
  /** Sprite que pinta el render (p. ej. `llave`). */
  sprite?: string;
  /** Sólo `exit`: abierta muestra flecha; cerrada, barras. */
  open?: boolean;
}

export interface RoomData {
  id: string;
  floor: number;
  width: number;
  height: number;
  /** Carácter → definición de tile. */
  legend: Record<string, TileDef>;
  /** `height` filas de `width` caracteres de la leyenda. */
  tiles: string[];
  /** Capa de colisión: `#` sólido, `.` libre. */
  solid: string[];
  lights: LightDef[];
  entities: EntityDef[];
  spawn: { x: number; y: number; facing: Facing };
}

export interface Room {
  data: RoomData;
  width: number;
  height: number;
  /** ID de tile por celda (fila mayor). */
  tileIds: string[];
  solid: Uint8Array;
  /** 1 si la celda es sólida y ocluye luz. */
  opaque: Uint8Array;
}

const FACINGS = new Set(["N", "E", "S", "W"]);
const HEX = /^#[0-9a-fA-F]{6}$/;

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
function isNum(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

/** Devuelve la lista de errores de validación (vacía si la sala es válida). */
export function validateRoom(json: unknown): string[] {
  const e: string[] = [];
  if (!isObj(json)) return ["la sala no es un objeto"];
  const r = json;
  if (typeof r["id"] !== "string" || !r["id"]) e.push("id vacío");
  if (!isNum(r["floor"]) || (r["floor"] as number) < 1 || (r["floor"] as number) > 5) e.push("floor fuera de 1..5");
  const w = r["width"];
  const h = r["height"];
  if (!isNum(w) || w < 1 || !Number.isInteger(w)) e.push("width no es entero positivo");
  if (!isNum(h) || h < 1 || !Number.isInteger(h)) e.push("height no es entero positivo");
  if (e.length) return e;
  const W = w as number;
  const H = h as number;

  const legend = r["legend"];
  if (!isObj(legend)) {
    e.push("legend no es un objeto");
    return e;
  }
  for (const [ch, def] of Object.entries(legend)) {
    if ([...ch].length !== 1) e.push(`legend: clave «${ch}» no es un carácter`);
    if (!isObj(def) || typeof def["tile"] !== "string" || typeof def["occludesLight"] !== "boolean")
      e.push(`legend «${ch}»: requiere tile (texto) y occludesLight (booleano)`);
    else
      for (const k of ["faceHeightPx", "capHeightPx"])
        if (k in def && (!isNum(def[k]) || (def[k] as number) < 0)) e.push(`legend «${ch}»: ${k} no es un número ≥ 0`);
  }
  const grid = (name: "tiles" | "solid", allowed: (c: string) => boolean): string[] | null => {
    const rows = r[name];
    if (!Array.isArray(rows) || rows.length !== H) {
      e.push(`${name}: se esperaban ${H} filas`);
      return null;
    }
    rows.forEach((row, y) => {
      if (typeof row !== "string" || [...row].length !== W) e.push(`${name}[${y}]: se esperaban ${W} caracteres`);
      else [...row].forEach((c, x) => (allowed(c) ? null : e.push(`${name}[${y}][${x}]: «${c}» no válido`)));
    });
    return rows as string[];
  };
  const tiles = grid("tiles", (c) => c in legend);
  const solid = grid("solid", (c) => c === "#" || c === ".");
  const isSolid = (x: number, y: number): boolean =>
    x < 0 || y < 0 || x >= W || y >= H || (solid ? [...(solid[Math.floor(y)] ?? "")][Math.floor(x)] === "#" : false);
  void tiles;

  const lights = r["lights"];
  if (!Array.isArray(lights)) e.push("lights no es una lista");
  else {
    const ids = new Set<string>();
    lights.forEach((l, i) => {
      if (!isObj(l)) return e.push(`lights[${i}] no es un objeto`);
      const id = String(l["id"] ?? "");
      if (!id || ids.has(id)) e.push(`lights[${i}]: id vacío o repetido`);
      ids.add(id);
      if (l["kind"] !== "point" && l["kind"] !== "emergency") e.push(`luz ${id}: kind inválido`);
      for (const k of ["x", "y", "radiusTiles", "intensity"]) if (!isNum(l[k])) e.push(`luz ${id}: ${k} no es número`);
      if (typeof l["color"] !== "string" || !HEX.test(l["color"])) e.push(`luz ${id}: color no es #RRGGBB`);
      if (isNum(l["x"]) && isNum(l["y"])) {
        if (l["x"] < 0 || l["y"] < 0 || l["x"] >= W || l["y"] >= H) e.push(`luz ${id}: fuera de la sala`);
        else if (isSolid(l["x"], l["y"])) e.push(`luz ${id}: dentro de una celda sólida`);
      }
      if (l["kind"] === "emergency" && !isNum(l["flickerSeed"])) e.push(`luz ${id}: emergency requiere flickerSeed`);
      return undefined;
    });
  }

  const entities = r["entities"];
  if (!Array.isArray(entities)) e.push("entities no es una lista");
  else {
    const ids = new Set<string>();
    entities.forEach((en, i) => {
      if (!isObj(en)) return e.push(`entities[${i}] no es un objeto`);
      const id = String(en["id"] ?? "");
      if (!id || ids.has(id)) e.push(`entities[${i}]: id vacío o repetido`);
      ids.add(id);
      if (en["kind"] !== "interactable" && en["kind"] !== "exit") e.push(`entidad ${id}: kind inválido`);
      if (!isNum(en["x"]) || !isNum(en["y"])) e.push(`entidad ${id}: posición no numérica`);
      else if (en["x"] < 0 || en["y"] < 0 || en["x"] >= W || en["y"] >= H) e.push(`entidad ${id}: fuera de la sala`);
      else if (en["kind"] === "interactable" && isSolid(en["x"], en["y"])) e.push(`entidad ${id}: interactuable en celda sólida`);
      else if (en["kind"] === "exit" && !isSolid(en["x"], en["y"])) e.push(`entidad ${id}: la salida debe estar en un muro`);
      return undefined;
    });
  }

  const sp = r["spawn"];
  if (!isObj(sp) || !isNum(sp["x"]) || !isNum(sp["y"]) || !FACINGS.has(String(sp["facing"]))) e.push("spawn inválido");
  else if (isSolid(sp["x"], sp["y"])) e.push("spawn en celda sólida");
  return e;
}

/** Valida y deriva las rejillas. Lanza con todos los errores si la sala no es válida. */
export function parseRoom(json: unknown): Room {
  const errors = validateRoom(json);
  if (errors.length) throw new Error(`Sala no válida:\n- ${errors.join("\n- ")}`);
  const data = json as RoomData;
  const W = data.width;
  const H = data.height;
  const tileIds: string[] = new Array<string>(W * H);
  const solid = new Uint8Array(W * H);
  const opaque = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    const trow = [...(data.tiles[y] as string)];
    const srow = [...(data.solid[y] as string)];
    for (let x = 0; x < W; x++) {
      const def = data.legend[trow[x] as string] as TileDef;
      const i = y * W + x;
      tileIds[i] = def.tile;
      solid[i] = srow[x] === "#" ? 1 : 0;
      opaque[i] = solid[i] && def.occludesLight ? 1 : 0;
    }
  }
  return { data, width: W, height: H, tileIds, solid, opaque };
}

export function isSolidAt(room: Room, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= room.width || y >= room.height) return true;
  return room.solid[y * room.width + x] === 1;
}

export function tileAt(room: Room, x: number, y: number): string | null {
  if (x < 0 || y < 0 || x >= room.width || y >= room.height) return null;
  return room.tileIds[y * room.width + x] ?? null;
}
