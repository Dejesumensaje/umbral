export interface Size {
  width: number;
  height: number;
}

export interface Fit {
  /** Tamaño CSS del canvas. */
  width: number;
  height: number;
  /** Desplazamiento CSS para centrar dentro del área disponible. */
  offsetX: number;
  offsetY: number;
  scale: number;
}

/** Letterbox: el mayor rectángulo con la relación de `design` dentro de `available`, sin deformar. */
export function fitLetterbox(available: Size, design: Size): Fit {
  const aw = Math.max(0, available.width);
  const ah = Math.max(0, available.height);
  const scale = Math.min(aw / design.width, ah / design.height);
  const width = design.width * scale;
  const height = design.height * scale;
  return { width, height, offsetX: (aw - width) / 2, offsetY: (ah - height) / 2, scale };
}

export function isPortrait(available: Size): boolean {
  return available.height > available.width;
}

export interface PixelFit {
  /** Píxeles físicos por píxel lógico. */
  scale: number;
  integer: boolean;
  /** Rectángulo de destino en px físicos, centrado. */
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Escala de presentación (visual-style §2, render-notas §3): K = min(devW/W, devH/H);
 * se usa ⌊K⌋ si pierde como mucho `maxLoss` (fracción lineal) frente a K; si no, K
 * fraccionario (sharp-bilinear). Por debajo de ×1 se usa K tal cual.
 */
export function fitPixel(dev: Size, design: Size, maxLoss: number): PixelFit {
  const k = Math.max(0, Math.min(dev.width / design.width, dev.height / design.height));
  const fk = Math.floor(k);
  const integer = fk >= 1 && (k - fk) / k <= maxLoss + 1e-12;
  const scale = integer ? fk : k;
  const w = Math.round(design.width * scale);
  const h = Math.round(design.height * scale);
  return { scale, integer, w, h, x: Math.floor((dev.width - w) / 2), y: Math.floor((dev.height - h) / 2) };
}
