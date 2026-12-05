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
