// Esquema PROVISIONAL de sala (R-03, ronda 1). Lo reconciliará Mario con room.schema.json.
// Coordenadas de luces, props y entidades en tiles (pueden ser fraccionarias).
import type { Facing } from "../Presentation/scriptedPath.ts";

export interface TileDef {
  /** `muro` (sólo tapa, salvo donde haya un bloque de muro norte) o `suelo`. */
  tile: string;
  /** Si la celda sólida bloquea la luz. */
  occludesLight: boolean;
}

export type LightKind = "point" | "emergency";

export interface LightDef {
  id: string;
  kind: LightKind;
  x: number;
  y: number;
  radiusTiles: number;
  intensity: number;
  /** Color de luz: ID de assets/palette.json o `#RRGGBB`. */
  color: string;
  /** Color hacia el borde del charco (bandas externas). Por defecto = color. */
  outerColor?: string;
  /** Aplastamiento vertical del charco (vista ¾); 1 = círculo. */
  squashY?: number;
  falloffExp?: number;
  /** Semilla del parpadeo (sólo `emergency`). */
  flickerSeed?: number;
}

export type EntityKind = "interactable" | "exit";

export interface EntityDef {
  id: string;
  kind: EntityKind;
  x: number;
  y: number;
  sprite?: string;
  /** Sólo `exit`: abierta muestra flecha; cerrada, barras. */
  open?: boolean;
  /** Desplaza el orden en Y (p. ej. un objeto sobre el mostrador). */
  sortOffsetPx?: number;
}

/** Bloque de muro norte: celda del atlas que cubre `northWallBlockTiles` × 2 filas sólidas. */
export interface NorthWallDef {
  x: number;
  y: number;
  frame: string;
}

export interface PropDef {
  id: string;
  /** Celda del atlas. */
  sprite: string;
  /** Posición del ancla del sprite (tiles). */
  x: number;
  y: number;
  /**
   * Huella sólida en tiles: un rectángulo [x, y, w, h], una lista de rectángulos (formas no
   * rectangulares, p. ej. un mostrador en U cuyo hueco es transitable: DL-102), o null si no
   * bloquea.
   */
  footprint: FootprintRect | FootprintRect[] | null;
  occludesLight: boolean;
  sortOffsetPx?: number;
}

export type FootprintRect = [number, number, number, number];

/** Rectángulos de la huella de un prop (vacío si no bloquea). */
export function footprintRects(fp: PropDef["footprint"]): FootprintRect[] {
  if (!fp) return [];
  return Array.isArray(fp[0]) ? (fp as FootprintRect[]) : [fp as FootprintRect];
}

/** Caja que envuelve la huella (tiles), o null si no bloquea. */
export function footprintBounds(fp: PropDef["footprint"]): FootprintRect | null {
  const rs = footprintRects(fp);
  if (!rs.length) return null;
  const x0 = Math.min(...rs.map((r) => r[0]));
  const y0 = Math.min(...rs.map((r) => r[1]));
  const x1 = Math.max(...rs.map((r) => r[0] + r[2]));
  const y1 = Math.max(...rs.map((r) => r[1] + r[3]));
  return [x0, y0, x1 - x0, y1 - y0];
}

export interface FloorGrid {
  /** Tiles por celda de suelo (las celdas del kit miden 2 × 2 tiles). */
  cellTiles: number;
  legend: Record<string, string>;
  rows: string[];
}

export interface RoomData {
  id: string;
  floor: number;
  width: number;
  height: number;
  legend: Record<string, TileDef>;
  tiles: string[];
  /** Capa de colisión de muros: `#` sólido, `.` libre. Las huellas de props se suman al cargar. */
  solid: string[];
  floorGrid: FloorGrid;
  northWalls: NorthWallDef[];
  props: PropDef[];
  lights: LightDef[];
  entities: EntityDef[];
  spawn: { x: number; y: number; facing: Facing };
}

/** Tipo de oclusor por celda: 0 libre, 1 muro, 2 prop. */
export const OCC_NONE = 0;
export const OCC_WALL = 1;
export const OCC_PROP = 2;

export interface Room {
  data: RoomData;
  width: number;
  height: number;
  tileIds: string[];
  /** 1 si la celda es sólida (muros + huellas de props). */
  solid: Uint8Array;
  /** OCC_* por celda. */
  occluder: Uint8Array;
  /** 1 si la celda pertenece a un bloque de muro norte. */
  northWall: Uint8Array;
}

const FACINGS = new Set(["N", "E", "S", "W"]);
const COLOR = /^(#[0-9a-fA-F]{6}|[A-Z][A-Za-z0-9-]*)$/;

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
function isNum(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}
function isInt(v: unknown): v is number {
  return isNum(v) && Number.isInteger(v);
}

/** Devuelve la lista de errores de validación (vacía si la sala es válida). */
export function validateRoom(json: unknown, blockTiles = 2): string[] {
  const e: string[] = [];
  if (!isObj(json)) return ["la sala no es un objeto"];
  const r = json;
  if (typeof r["id"] !== "string" || !r["id"]) e.push("id vacío");
  if (!isNum(r["floor"]) || (r["floor"] as number) < 1 || (r["floor"] as number) > 5) e.push("floor fuera de 1..5");
  const w = r["width"];
  const h = r["height"];
  if (!isInt(w) || w < 1) e.push("width no es entero positivo");
  if (!isInt(h) || h < 1) e.push("height no es entero positivo");
  if (e.length) return e;
  const W = w as number;
  const H = h as number;

  const legend = r["legend"];
  if (!isObj(legend)) return [...e, "legend no es un objeto"];
  for (const [ch, def] of Object.entries(legend)) {
    if ([...ch].length !== 1) e.push(`legend: clave «${ch}» no es un carácter`);
    if (!isObj(def) || typeof def["tile"] !== "string" || typeof def["occludesLight"] !== "boolean")
      e.push(`legend «${ch}»: requiere tile (texto) y occludesLight (booleano)`);
  }
  const grid = (name: string, rows: unknown, gw: number, gh: number, allowed: (c: string) => boolean): string[] | null => {
    if (!Array.isArray(rows) || rows.length !== gh) {
      e.push(`${name}: se esperaban ${gh} filas`);
      return null;
    }
    rows.forEach((row, y) => {
      if (typeof row !== "string" || [...row].length !== gw) e.push(`${name}[${y}]: se esperaban ${gw} caracteres`);
      else [...row].forEach((c, x) => (allowed(c) ? null : e.push(`${name}[${y}][${x}]: «${c}» no válido`)));
    });
    return rows as string[];
  };
  grid("tiles", r["tiles"], W, H, (c) => c in legend);
  const solid = grid("solid", r["solid"], W, H, (c) => c === "#" || c === ".");
  const wallSolid = (x: number, y: number): boolean =>
    x < 0 || y < 0 || x >= W || y >= H || (solid ? [...(solid[Math.floor(y)] ?? "")][Math.floor(x)] === "#" : false);

  const fg = r["floorGrid"];
  if (!isObj(fg) || !isInt(fg["cellTiles"]) || (fg["cellTiles"] as number) < 1 || !isObj(fg["legend"])) e.push("floorGrid: requiere cellTiles y legend");
  else {
    const ct = fg["cellTiles"] as number;
    const fl = fg["legend"] as Record<string, unknown>;
    for (const [ch, v] of Object.entries(fl)) if (typeof v !== "string" || !v) e.push(`floorGrid.legend «${ch}» no es un nombre de celda`);
    grid("floorGrid.rows", fg["rows"], Math.ceil(W / ct), Math.ceil(H / ct), (c) => c in fl);
  }

  const nw = r["northWalls"];
  if (!Array.isArray(nw)) e.push("northWalls no es una lista");
  else
    nw.forEach((b, i) => {
      if (!isObj(b) || !isInt(b["x"]) || !isInt(b["y"]) || typeof b["frame"] !== "string") return e.push(`northWalls[${i}]: requiere x, y enteros y frame`);
      for (let dy = 0; dy < 2; dy++)
        for (let dx = 0; dx < blockTiles; dx++)
          if (!wallSolid((b["x"] as number) + dx, (b["y"] as number) + dy)) e.push(`northWalls[${i}]: celda (${(b["x"] as number) + dx}, ${(b["y"] as number) + dy}) no es sólida`);
      return undefined;
    });

  const occupied = new Set<string>();
  const props = r["props"];
  if (!Array.isArray(props)) e.push("props no es una lista");
  else {
    const ids = new Set<string>();
    props.forEach((p, i) => {
      if (!isObj(p)) return e.push(`props[${i}] no es un objeto`);
      const id = String(p["id"] ?? "");
      if (!id || ids.has(id)) e.push(`props[${i}]: id vacío o repetido`);
      ids.add(id);
      if (typeof p["sprite"] !== "string" || !p["sprite"]) e.push(`prop ${id}: sprite vacío`);
      if (!isNum(p["x"]) || !isNum(p["y"])) e.push(`prop ${id}: posición no numérica`);
      if (typeof p["occludesLight"] !== "boolean") e.push(`prop ${id}: occludesLight no es booleano`);
      const fp = p["footprint"];
      if (fp !== null) {
        const isRect = (r: unknown): boolean => Array.isArray(r) && r.length === 4 && r.every(isInt) && (r[2] as number) >= 1 && (r[3] as number) >= 1;
        const rects = Array.isArray(fp) && fp.length > 0 && Array.isArray(fp[0]) ? (fp as unknown[]) : [fp];
        if (!rects.every(isRect)) e.push(`prop ${id}: footprint debe ser [x, y, w, h] enteros, una lista de ellos o null`);
        else
          for (const r of rects) {
            const [fx, fy, fw, fh] = r as number[] as FootprintRect;
            for (let y = fy; y < fy + fh; y++)
              for (let x = fx; x < fx + fw; x++) {
                if (x < 0 || y < 0 || x >= W || y >= H) e.push(`prop ${id}: huella fuera de la sala`);
                else if (wallSolid(x, y)) e.push(`prop ${id}: huella sobre un muro en (${x}, ${y})`);
                else if (occupied.has(`${x},${y}`)) e.push(`prop ${id}: huella solapada en (${x}, ${y})`);
                occupied.add(`${x},${y}`);
              }
          }
      } else if (p["occludesLight"] === true) e.push(`prop ${id}: occludesLight sin huella`);
      return undefined;
    });
  }
  const anySolid = (x: number, y: number): boolean => wallSolid(x, y) || occupied.has(`${Math.floor(x)},${Math.floor(y)}`);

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
      for (const k of ["color", "outerColor"])
        if ((k === "color" || k in l) && (typeof l[k] !== "string" || !COLOR.test(l[k] as string))) e.push(`luz ${id}: ${k} no es ID de paleta ni #RRGGBB`);
      for (const k of ["squashY", "falloffExp"]) if (k in l && (!isNum(l[k]) || (l[k] as number) <= 0)) e.push(`luz ${id}: ${k} debe ser > 0`);
      if (isNum(l["x"]) && isNum(l["y"])) {
        if (l["x"] < 0 || l["y"] < 0 || l["x"] >= W || l["y"] >= H) e.push(`luz ${id}: fuera de la sala`);
        else if (wallSolid(l["x"], l["y"])) e.push(`luz ${id}: dentro de un muro`);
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
      else if (en["kind"] === "interactable" && wallSolid(en["x"], en["y"])) e.push(`entidad ${id}: interactuable dentro de un muro`);
      else if (en["kind"] === "exit" && !wallSolid(en["x"], en["y"])) e.push(`entidad ${id}: la salida debe estar en un muro`);
      return undefined;
    });
  }

  const sp = r["spawn"];
  if (!isObj(sp) || !isNum(sp["x"]) || !isNum(sp["y"]) || !FACINGS.has(String(sp["facing"]))) e.push("spawn inválido");
  else if (anySolid(sp["x"], sp["y"])) e.push("spawn en celda sólida");
  return e;
}

/** Valida y deriva las rejillas. Lanza con todos los errores si la sala no es válida. */
export function parseRoom(json: unknown, blockTiles = 2): Room {
  const errors = validateRoom(json, blockTiles);
  if (errors.length) throw new Error(`Sala no válida:\n- ${errors.join("\n- ")}`);
  const data = json as RoomData;
  const W = data.width;
  const H = data.height;
  const tileIds: string[] = new Array<string>(W * H);
  const solid = new Uint8Array(W * H);
  const occluder = new Uint8Array(W * H);
  const northWall = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    const trow = [...(data.tiles[y] as string)];
    const srow = [...(data.solid[y] as string)];
    for (let x = 0; x < W; x++) {
      const def = data.legend[trow[x] as string] as TileDef;
      const i = y * W + x;
      tileIds[i] = def.tile;
      solid[i] = srow[x] === "#" ? 1 : 0;
      occluder[i] = solid[i] && def.occludesLight ? OCC_WALL : OCC_NONE;
    }
  }
  for (const p of data.props)
    for (const [fx, fy, fw, fh] of footprintRects(p.footprint))
      for (let y = fy; y < fy + fh; y++)
        for (let x = fx; x < fx + fw; x++) {
          solid[y * W + x] = 1;
          if (p.occludesLight) occluder[y * W + x] = OCC_PROP;
        }
  for (const b of data.northWalls)
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < blockTiles; dx++) northWall[(b.y + dy) * W + b.x + dx] = 1;
  return { data, width: W, height: H, tileIds, solid, occluder, northWall };
}

export function isSolidAt(room: Room, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= room.width || y >= room.height) return true;
  return room.solid[y * room.width + x] === 1;
}

/** Muro (no prop) en la celda; fuera de la sala cuenta como muro. */
export function isWallAt(room: Room, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= room.width || y >= room.height) return true;
  return room.tileIds[y * room.width + x] === "muro";
}

export function tileAt(room: Room, x: number, y: number): string | null {
  if (x < 0 || y < 0 || x >= room.width || y >= room.height) return null;
  return room.tileIds[y * room.width + x] ?? null;
}

/** Celda de suelo del kit que cubre el tile (x, y). */
export function floorCellAt(room: Room, x: number, y: number): string | null {
  const g = room.data.floorGrid;
  const ch = [...(g.rows[Math.floor(y / g.cellTiles)] ?? "")][Math.floor(x / g.cellTiles)];
  return ch === undefined ? null : (g.legend[ch] ?? null);
}
