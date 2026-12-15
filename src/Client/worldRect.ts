import type { DisplayConfig, ViewportFit } from "./viewport.ts";

/**
 * Dónde presenta el render su imagen dentro del búfer del canvas (spec R-03, integración con R-01).
 *
 * La regla de escala es la de R-01 (`fitViewport`): fija la escala, si es entera, el ancho lógico y el
 * búfer. El render de R-03 dibuja siempre `minLogicalWidth` × `logicalHeight` px lógicos; si el ancho
 * lógico de R-01 es mayor (pantallas anchas, hasta `maxLogicalWidth`), el sobrante a los lados queda
 * en `N0`. Ampliar el render al ancho variable está pendiente (seguimiento en la spec R-03, VS-01).
 *
 * Función pura: no toca el DOM.
 */
export interface WorldRect {
  /** Esquina del rectángulo en px físicos del búfer. */
  readonly x: number;
  readonly y: number;
  /** Tamaño en px físicos. */
  readonly w: number;
  readonly h: number;
  /** Px físicos por px lógico. */
  readonly scale: number;
}

/**
 * Tolerancia de coma flotante para ⌊ ⌋ (la misma idea que en viewport.ts). No es un valor de juego.
 */
const EPSILON = 1e-9;

function centered(fit: ViewportFit, config: DisplayConfig, scale: number): WorldRect {
  const w = Math.min(fit.bufferWidth, Math.round(config.minLogicalWidth * scale));
  const h = Math.min(fit.bufferHeight, Math.round(config.logicalHeight * scale));
  return { x: Math.floor((fit.bufferWidth - w) / 2), y: Math.floor((fit.bufferHeight - h) / 2), w, h, scale };
}

/**
 * Rectángulo de la imagen del render dentro del búfer: `main` con la escala de R-01 y `integer` con la
 * mayor escala entera que quepa (calidad `baja`: sin sharp-bilinear). Por debajo de ×1 los dos son
 * el mismo, a la escala de R-01.
 */
export function worldRects(fit: ViewportFit, config: DisplayConfig): { main: WorldRect; integer: WorldRect } {
  const main = centered(fit, config, fit.scale);
  if (fit.integer || fit.maxScale < 1) return { main, integer: main };
  const integerScale = Math.floor(fit.maxScale + EPSILON);
  return { main, integer: centered(fit, config, integerScale) };
}
