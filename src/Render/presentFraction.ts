// Fracción de cámara en la presentación (ES-103, MV-6). Pura: sin Pixi.
// Con escala entera k, la fracción se redondea a múltiplos de 1/k: el desplazamiento
// subpíxel cae siempre en píxeles físicos enteros y cada píxel de arte sigue ocupando un
// bloque k × k uniforme (AC-09), también con la cámara parada en posición fraccionaria. Se
// presenta con vecino más cercano. Con escala fraccionaria no hay rejilla física que
// respetar: se mantiene la fracción y el muestreo sharp-bilinear.

/** Tolerancia para considerar entera una escala de presentación. */
const INTEGER_EPS = 1e-6;

export interface PresentFraction {
  fracX: number;
  fracY: number;
  /** true → muestreo por vecino más cercano (escala entera). */
  nearest: boolean;
}

export function isIntegerScale(scale: number): boolean {
  return scale >= 1 && Math.abs(scale - Math.round(scale)) < INTEGER_EPS;
}

/** Redondea `frac` (px lógicos) al píxel físico más cercano con `k` píxeles físicos por píxel lógico. */
export function snapFraction(frac: number, k: number): number {
  // + 0 normaliza −0.
  return Math.round(frac * k) / k + 0;
}

export function presentFraction(fracX: number, fracY: number, scale: number): PresentFraction {
  if (!isIntegerScale(scale)) return { fracX, fracY, nearest: false };
  const k = Math.round(scale);
  return { fracX: snapFraction(fracX, k), fracY: snapFraction(fracY, k), nearest: true };
}
