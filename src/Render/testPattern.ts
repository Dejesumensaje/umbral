/**
 * Patrón de prueba de 1 px lógico (spec R-01, «Contenido provisional»).
 *
 * Función pura: devuelve los píxeles RGBA del mundo a resolución lógica. Sirve para ver en una captura
 * la escala, si es entera o fraccionaria, y si algo se deforma:
 * - borde de 1 px en todo el mundo y reglas en los bordes superior e izquierdo (marca cada 10, 50 y 100 px);
 * - contorno del área segura de juego (ancho mínimo) cuando el ancho lógico es mayor;
 * - bloques de damero de 1 px, rayas verticales, rayas horizontales y aspa diagonal;
 * - cuadrados de 1, 2, 3, 4 y 8 px.
 *
 * Las medidas de este archivo son geometría del patrón de depuración, no valores de juego ni de escala.
 */

export interface TestPatternColors {
  /** Fondo del mundo. */
  readonly background: number;
  /** Fondo de los bloques de prueba. */
  readonly dark: number;
  /** Píxeles claros de los bloques y borde del mundo. */
  readonly light: number;
  /** Marcas menores de las reglas. */
  readonly tick: number;
  /** Contorno del área segura (ancho lógico mínimo). */
  readonly safeArea: number;
}

export interface TestPatternSize {
  /** Ancho lógico actual. */
  readonly width: number;
  /** Alto lógico. */
  readonly height: number;
  /** Ancho del área segura de juego (minLogicalWidth). */
  readonly safeWidth: number;
}

const BLOCK = 64;
const GAP = 16;
const BLOCK_COUNT = 4;
const SQUARE_SIZES = [1, 2, 3, 4, 8] as const;
const SQUARE_SPACING = 4;
const SQUARE_STRIP_HEIGHT = 16;
const MINOR_TICK_EVERY = 10;
const MID_TICK_EVERY = 50;
const MAJOR_TICK_EVERY = 100;
const MINOR_TICK = 2;
const MID_TICK = 4;
const MAJOR_TICK = 6;

export function testPatternBlocksOrigin(size: TestPatternSize): { x: number; y: number } {
  const rowWidth = BLOCK_COUNT * BLOCK + (BLOCK_COUNT - 1) * GAP;
  const contentHeight = BLOCK + GAP + SQUARE_STRIP_HEIGHT;
  return {
    x: Math.floor((size.width - rowWidth) / 2),
    y: Math.floor((size.height - contentHeight) / 2),
  };
}

export function buildTestPattern(size: TestPatternSize, colors: TestPatternColors): Uint8Array {
  const { width, height, safeWidth } = size;
  const pixels = new Uint8Array(width * height * 4);

  const set = (x: number, y: number, color: number): void => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = (y * width + x) * 4;
    pixels[i] = (color >> 16) & 0xff;
    pixels[i + 1] = (color >> 8) & 0xff;
    pixels[i + 2] = color & 0xff;
    pixels[i + 3] = 0xff;
  };
  const fill = (x0: number, y0: number, w: number, h: number, color: number): void => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, color);
  };

  fill(0, 0, width, height, colors.background);

  // Contorno del área segura: sólo se distingue del borde si el mundo es más ancho que ella.
  if (width > safeWidth) {
    const x0 = Math.floor((width - safeWidth) / 2);
    fill(x0, 0, 1, height, colors.safeArea);
    fill(x0 + safeWidth - 1, 0, 1, height, colors.safeArea);
  }

  // Reglas: desde el píxel 0 en los bordes superior e izquierdo.
  const tickLength = (n: number): { length: number; color: number } =>
    n % MAJOR_TICK_EVERY === 0
      ? { length: MAJOR_TICK, color: colors.light }
      : n % MID_TICK_EVERY === 0
        ? { length: MID_TICK, color: colors.light }
        : { length: MINOR_TICK, color: colors.tick };
  for (let x = MINOR_TICK_EVERY; x < width; x += MINOR_TICK_EVERY) {
    const { length, color } = tickLength(x);
    fill(x, 1, 1, length, color);
  }
  for (let y = MINOR_TICK_EVERY; y < height; y += MINOR_TICK_EVERY) {
    const { length, color } = tickLength(y);
    fill(1, y, length, 1, color);
  }

  // Borde de 1 px del mundo completo.
  fill(0, 0, width, 1, colors.light);
  fill(0, height - 1, width, 1, colors.light);
  fill(0, 0, 1, height, colors.light);
  fill(width - 1, 0, 1, height, colors.light);

  // Bloques de 1 px.
  const origin = testPatternBlocksOrigin(size);
  const blocks: ReadonlyArray<(x: number, y: number) => boolean> = [
    (x, y) => (x + y) % 2 === 0, // damero
    (x) => x % 2 === 0, // rayas verticales
    (_x, y) => y % 2 === 0, // rayas horizontales
    (x, y) => x === y || x === BLOCK - 1 - y, // aspa diagonal
  ];
  blocks.forEach((isLight, b) => {
    const bx = origin.x + b * (BLOCK + GAP);
    for (let y = 0; y < BLOCK; y++) {
      for (let x = 0; x < BLOCK; x++) {
        set(bx + x, origin.y + y, isLight(x, y) ? colors.light : colors.dark);
      }
    }
  });

  // Cuadrados de tamaños crecientes sobre una franja oscura.
  const stripY = origin.y + BLOCK + GAP;
  const stripWidth = SQUARE_SIZES.reduce<number>((sum, s) => sum + s + SQUARE_SPACING, SQUARE_SPACING);
  const stripX = Math.floor((width - stripWidth) / 2);
  fill(stripX, stripY, stripWidth, SQUARE_STRIP_HEIGHT, colors.dark);
  let sx = stripX + SQUARE_SPACING;
  for (const s of SQUARE_SIZES) {
    fill(sx, stripY + Math.floor((SQUARE_STRIP_HEIGHT - s) / 2), s, s, colors.light);
    sx += s + SQUARE_SPACING;
  }

  return pixels;
}
