/**
 * Regla de escala del mundo (visual-style §2, spec R-01 «Escala», render-notas §3).
 *
 * Función pura: no toca el DOM. La parte que mide el navegador vive en viewportDom.ts.
 * Todos los valores numéricos de la regla salen de content/balance/display.json.
 */

/** Contrato de content/balance/display.json (esquema: display.schema.json). */
export interface DisplayConfig {
  /** Alto lógico fijo del mundo, en px lógicos. */
  readonly logicalHeight: number;
  /** Ancho lógico mínimo (área segura de juego), en px lógicos. */
  readonly minLogicalWidth: number;
  /** Ancho lógico máximo en pantallas anchas, en px lógicos. */
  readonly maxLogicalWidth: number;
  /** Pérdida lineal máxima (0–1) de la escala entera frente a la máxima para usarla. */
  readonly maxIntegerScaleLoss: number;
}

/** Viewport visible medido por el navegador. */
export interface ViewportInput {
  /** Ancho visible en px CSS (visualViewport o innerWidth). */
  readonly cssWidth: number;
  /** Alto visible en px CSS. */
  readonly cssHeight: number;
  /** window.devicePixelRatio. */
  readonly devicePixelRatio: number;
}

export interface ViewportFit {
  /** Área disponible en px físicos (viewport visible × DPR, redondeado). */
  readonly availableWidth: number;
  readonly availableHeight: number;
  /** Escala máxima K = min(alto / altoLógico, ancho / anchoLógicoMínimo). */
  readonly maxScale: number;
  /** Escala aplicada: ⌊K⌋ si pierde como mucho maxIntegerScaleLoss; si no, K. */
  readonly scale: number;
  /** true si `scale` es entera (nearest); false si es fraccionaria (sharp-bilinear). */
  readonly integer: boolean;
  /** Tamaño del mundo en px lógicos. */
  readonly logicalWidth: number;
  readonly logicalHeight: number;
  /** Tamaño del búfer del mundo escalado, en px físicos. */
  readonly bufferWidth: number;
  readonly bufferHeight: number;
  /** Posición del búfer centrado dentro del área disponible, en px físicos enteros. */
  readonly offsetX: number;
  readonly offsetY: number;
}

/**
 * Tolerancia de coma flotante para ⌊ ⌋ y comparaciones: evita que 1080 / 360 = 2,9999999… dé ×2.
 * No es un valor de juego.
 */
const EPSILON = 1e-9;

export function assertValidDisplayConfig(config: DisplayConfig): void {
  const { logicalHeight, minLogicalWidth, maxLogicalWidth, maxIntegerScaleLoss } = config;
  const positiveInts = { logicalHeight, minLogicalWidth, maxLogicalWidth };
  for (const [key, value] of Object.entries(positiveInts)) {
    if (!Number.isInteger(value) || value < 1) {
      throw new Error(`display.json: ${key} debe ser un entero >= 1 (es ${value})`);
    }
  }
  if (maxLogicalWidth < minLogicalWidth) {
    throw new Error(
      `display.json: maxLogicalWidth (${maxLogicalWidth}) es menor que minLogicalWidth (${minLogicalWidth})`,
    );
  }
  if (!(maxIntegerScaleLoss >= 0 && maxIntegerScaleLoss <= 1)) {
    throw new Error(`display.json: maxIntegerScaleLoss debe estar entre 0 y 1 (es ${maxIntegerScaleLoss})`);
  }
}

/** Aplica la regla a un área ya expresada en px físicos (la tabla de visual-style §2 está en px físicos). */
export function fitPhysical(availableWidth: number, availableHeight: number, config: DisplayConfig): ViewportFit {
  const { logicalHeight, minLogicalWidth, maxLogicalWidth, maxIntegerScaleLoss } = config;
  const maxScale = Math.max(0, Math.min(availableHeight / logicalHeight, availableWidth / minLogicalWidth));

  if (maxScale === 0) {
    // Viewport vacío (pestaña oculta, ventana minimizada): no hay nada que dibujar.
    return {
      availableWidth,
      availableHeight,
      maxScale,
      scale: 0,
      integer: false,
      logicalWidth: minLogicalWidth,
      logicalHeight,
      bufferWidth: 0,
      bufferHeight: 0,
      offsetX: 0,
      offsetY: 0,
    };
  }

  const integerScale = Math.floor(maxScale + EPSILON);
  const integerLoss = (maxScale - integerScale) / maxScale;
  const integer = integerScale >= 1 && integerLoss <= maxIntegerScaleLoss + EPSILON;
  // Por debajo de ×1 (VS-02, sin definir) se usa K fraccionario: la regla no tiene otra salida.
  const scale = integer ? integerScale : maxScale;

  const logicalWidth = Math.min(
    maxLogicalWidth,
    Math.max(minLogicalWidth, Math.floor(availableWidth / scale + EPSILON)),
  );

  const bufferWidth = Math.min(availableWidth, Math.round(logicalWidth * scale));
  const bufferHeight = Math.min(availableHeight, Math.round(logicalHeight * scale));

  return {
    availableWidth,
    availableHeight,
    maxScale,
    scale,
    integer,
    logicalWidth,
    logicalHeight,
    bufferWidth,
    bufferHeight,
    offsetX: Math.floor((availableWidth - bufferWidth) / 2),
    offsetY: Math.floor((availableHeight - bufferHeight) / 2),
  };
}

/** Entrada en px CSS + DPR (lo que da el navegador) → regla de escala. */
export function fitViewport(input: ViewportInput, config: DisplayConfig): ViewportFit {
  const availableWidth = Math.max(0, Math.round(input.cssWidth * input.devicePixelRatio));
  const availableHeight = Math.max(0, Math.round(input.cssHeight * input.devicePixelRatio));
  return fitPhysical(availableWidth, availableHeight, config);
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
