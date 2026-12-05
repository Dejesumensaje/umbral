import type { Texture } from "pixi.js";

/** Bits de `openMask`: lado de la celda sólida que da a una celda libre. */
export const OPEN_N = 1;
export const OPEN_E = 2;
export const OPEN_S = 4;
export const OPEN_W = 8;

/**
 * Origen de las texturas de tiles. Hoy lo cubre una fuente procedural (texturas planas
 * generadas en tiempo de ejecución); mañana un atlas TexturePacker. El pipeline sólo
 * conoce esta interfaz.
 */
export interface TileTextureSource {
  /** Suelo de una celda libre (tile × tile). `cx, cy` permiten variar sin patrón visible. */
  floor(tileId: string, cx: number, cy: number): Texture;
  /** Parte superior de una celda sólida sin cara visible (tile × tile). */
  wallTop(tileId: string, openMask: number): Texture;
  /** Cara frontal + tapa de una celda sólida con suelo al sur: tile × (capH + faceH), ancla abajo. */
  wallFace(tileId: string, faceH: number, capH: number): Texture;
  /** Sprite de entidad (p. ej. `llave`), ancla en el centro de la base. */
  sprite(id: string): Texture;
}
