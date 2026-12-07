// Lógica pura de lectura (sin Pixi): qué balizas de luz mínima hay en un frame y qué
// rectángulos forman la marca de selección y la señal de salida. La usan la composición,
// el gancho de captura (describe) y los tests de AC-01 / AC-05. Todas las medidas salen de
// content/balance/light.json (legibility) y content/balance/ui.json.
import type { ContactLineLight, LightConfig, UiConfig } from "./config.ts";
import { colorRgb01 } from "./palette.ts";

/** Balizas que admite el shader de composición (uBeacon0…3). */
export const MAX_BEACONS = 4;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BeaconSpec {
  kind: "player" | "interactable" | "exit";
  x: number;
  y: number;
  radiusPx: number;
  /** Luminancia mínima de la luz dentro de la baliza. */
  minLight: number;
  /** Fracción del radio con el mínimo pleno. */
  innerFraction: number;
  /** Caída (1 − t)^falloffExp desde la meseta; undefined = smoothstep. */
  falloffExp?: number;
}

export interface BeaconInput {
  /** Pies de Daniel, px de mundo. */
  player: { x: number; y: number };
  /** Centro del interactuable seleccionado, o null. */
  interactable: { x: number; y: number } | null;
  /** Centro de la señal de salida, o null. */
  exit: { x: number; y: number } | null;
  highContrast: boolean;
}

type Legibility = LightConfig["legibility"];

/** Luz ambiente mínima vigente (GDD §4.4). */
export function ambientFloor(leg: Legibility, highContrast: boolean): number {
  return highContrast ? leg.ambientMinHighContrast : leg.ambientMin;
}

/** Balizas del frame: luz de lectura alrededor de Daniel, interactuable seleccionado y salida. */
export function frameBeacons(input: BeaconInput, leg: Legibility): BeaconSpec[] {
  const out: BeaconSpec[] = [];
  const inner = (b: { innerFraction?: number }): number => b.innerFraction ?? leg.beaconInnerFraction;
  const exp = (b: { falloffExp?: number }): { falloffExp?: number } => (b.falloffExp === undefined ? {} : { falloffExp: b.falloffExp });
  const pb = leg.playerBeacon;
  out.push({ kind: "player", x: input.player.x, y: input.player.y + (pb.offsetYPx ?? 0), radiusPx: pb.radiusPx, minLight: pb.minLight, innerFraction: inner(pb), ...exp(pb) });
  const pc = leg.playerCoreBeacon;
  out.push({ kind: "player", x: input.player.x, y: input.player.y + (pc.offsetYPx ?? 0), radiusPx: pc.radiusPx, minLight: pc.minLight, innerFraction: inner(pc), ...exp(pc) });
  if (input.interactable) {
    const ib = leg.interactableBeacon;
    out.push({ kind: "interactable", x: input.interactable.x, y: input.interactable.y, radiusPx: ib.radiusPx, minLight: input.highContrast ? (ib.minLightHighContrast ?? ib.minLight) : ib.minLight, innerFraction: inner(ib), ...exp(ib) });
  }
  if (input.exit) {
    const eb = leg.exitBeacon;
    out.push({ kind: "exit", x: input.exit.x, y: input.exit.y, radiusPx: eb.radiusPx, minLight: eb.minLight, innerFraction: inner(eb), ...exp(eb) });
  }
  if (out.length > MAX_BEACONS) throw new Error(`Demasiadas balizas (${out.length} > ${MAX_BEACONS}): alguna quedaría sin luz mínima`);
  return out;
}

export interface SelectionMark {
  /** Anillos de 1 px, de dentro afuera. `pulse`: su alfa sigue el pulso. */
  rings: (Rect & { role: "outline" | "selection" })[];
  /** Caja de los corchetes de esquina y longitud de cada brazo. */
  brackets: Rect & { armPx: number };
  /** Caja que envuelve toda la marca. */
  bounds: Rect;
}

/** Marca del interactuable seleccionado alrededor de la caja de su sprite (visual-style §6). */
export function selectionMark(sprite: Rect, ui: UiConfig, highContrast: boolean): SelectionMark {
  const S = ui.selection;
  const pad = S.padPx;
  const x = sprite.x - pad;
  const y = sprite.y - pad;
  const w = sprite.w + 2 * pad;
  const h = sprite.h + 2 * pad;
  const grow = (n: number): Rect => ({ x: x - n, y: y - n, w: w + 2 * n, h: h + 2 * n });
  const rings: SelectionMark["rings"] = [
    { ...grow(0), role: "outline" },
    { ...grow(1), role: "selection" },
  ];
  // Contraste reforzado: triple anillo contorno–selección–contorno.
  if (highContrast) rings.push({ ...grow(2), role: "outline" });
  const gap = S.bracketGapPx + (highContrast ? S.highContrastGapExtraPx : 0);
  const brackets = { ...grow(gap), armPx: S.bracketPx };
  return { rings, brackets, bounds: grow(gap) };
}

export interface ExitSign {
  /** Rectángulo completo (marco incluido). */
  frame: Rect;
  /** Panel interior. */
  panel: Rect;
  pictogram: Rect[];
}

/**
 * Señal de salida (sustituto del motor hasta que exista el asset): marco, panel pleno y
 * pictograma por forma (flecha si está abierta, barras si no). `anchor` = centro superior.
 */
export function exitSign(anchor: { x: number; y: number; open: boolean }, ui: UiConfig): ExitSign {
  const S = ui.exitSign;
  const x = anchor.x - Math.floor(S.w / 2);
  const y = anchor.y;
  const f = S.framePx;
  const rects = anchor.open ? S.pictogram.open : S.pictogram.closed;
  return {
    frame: { x, y, w: S.w, h: S.h },
    panel: { x: x + f, y: y + f, w: S.w - 2 * f, h: S.h - 2 * f },
    pictogram: rects.map(([rx, ry, rw, rh]) => ({ x: x + rx, y: y + ry, w: rw, h: rh })),
  };
}

/** Alfa del pulso de selección en el instante t (1 si no hay pulso). */
export function selectionPulse(timeS: number, ui: UiConfig, highContrast: boolean, reduceFlicker: boolean): number {
  if (!highContrast || reduceFlicker) return 1;
  const lo = ui.selectionPulseMinAlpha;
  return lo + (1 - lo) * (0.5 + 0.5 * Math.cos((2 * Math.PI * timeS) / ui.selectionPulsePeriodS));
}

/** sRGB (0..1) → lineal. */
export function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** Luminancia relativa WCAG de un color sRGB (0..1 por canal). */
export function relativeLuminance(rgb: readonly [number, number, number]): number {
  return 0.2126 * srgbToLinear(rgb[0]) + 0.7152 * srgbToLinear(rgb[1]) + 0.0722 * srgbToLinear(rgb[2]);
}

/** Luminancia de un color sRGB (0..1) visto en escala de grises (Y′ Rec. 601, linealizada). */
export function grayLuminance(rgb: readonly [number, number, number]): number {
  return srgbToLinear(0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]);
}

/** Razón de contraste WCAG entre dos luminancias, con brillo de pantalla simulado (L × brillo). */
export function contrastRatio(a: number, b: number, brightness = 1): number {
  const x = a * brightness + 0.05;
  const y = b * brightness + 0.05;
  return Math.max(x, y) / Math.min(x, y);
}

/**
 * Luminancia del canto de contacto frente a un suelo de luminancia `floor` (DL-101; ES-201): la
 * que da `targetRatio` con el brillo simulado, con tope `maxLuminance`. Misma fórmula que
 * composite.frag. El canto se dibuja sobre cualquier suelo; sobre suelo claro separa el contorno.
 */
export function contactLineLuminance(floor: number, l: ContactLineLight): number {
  const b = l.brightness;
  return Math.min(l.maxLuminance, (l.targetRatio * (b * floor + 0.05) - 0.05) / b);
}

/**
 * Luminancia del contorno exterior a ≤ `radiusPx` de Daniel: N0 (`contactLine.color`) sin
 * iluminar, sin grano (el shader lo escribe al final). La viñeta sólo puede bajarla.
 */
export function contourDarkLuminance(contactColor: string): number {
  return relativeLuminance(colorRgb01(contactColor));
}

/**
 * Separación de un obstáculo frente a un suelo de luminancia `floor`, con brillo `brightness`:
 * la mejor de sus dos filas de borde, el canto claro (por dentro) o el contorno N0 (luminancia
 * `dark`). Las dos están siempre, así que vale para cualquier suelo.
 */
export function contactSeparation(floor: number, l: ContactLineLight, dark: number, brightness = 1): number {
  return Math.max(contrastRatio(contactLineLuminance(floor, l), floor, brightness), contrastRatio(floor, dark, brightness));
}

/**
 * Luminancia de suelo por debajo de la cual el canto separa más que el contorno N0 (`dark`) a
 * brillo pleno. En ella las dos filas dan la misma razón: es el peor suelo posible. El shader la
 * usa sólo para decidir las esquinas de escalón de la silueta (canto o contorno).
 */
export function contactCrossoverFloor(l: ContactLineLight, dark: number): number {
  const canto = (f: number): number => contrastRatio(contactLineLuminance(f, l), f);
  const contour = (f: number): number => contrastRatio(f, dark);
  let lo = 0;
  let hi = 1;
  if (contour(lo) >= canto(lo)) return 0;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (canto(m) > contour(m)) lo = m;
    else hi = m;
  }
  return lo;
}

/**
 * Luminancia máxima de un píxel de contorno del arte (los `contourColors` de la paleta). El
 * shader trata como contorno todo albedo con luminancia ≤ este valor (+ tolerancia de cálculo).
 */
export function contourMaxLuminance(contourColors: readonly string[]): number {
  if (contourColors.length === 0) throw new Error("contactLine.light.contourColors está vacío");
  const lum = (id: string): number => relativeLuminance(colorRgb01(id));
  return Math.max(...contourColors.map(lum)) + CONTOUR_EPS;
}

/** Tolerancia de cálculo (float32 frente a double) al comparar luminancias de albedo exactas. */
export const CONTOUR_EPS = 1e-5;
