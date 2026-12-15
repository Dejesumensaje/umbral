// Marioneta de píxel de Daniel: piezas rectangulares en coordenadas relativas al
// ancla de los pies (0, 0), con y hacia abajo. Pura: el render sólo las pinta.
// v1: balanceo vertical y alternancia de piernas; otra ronda afinará con medidas de vídeo.
import type { Facing } from "./scriptedPath.ts";

export interface RigParams {
  strideLengthPx: number;
  bobPx: number;
  legLiftPx: number;
  legSwingPx: number;
  armSwingPx: number;
  idleBreathPeriodS: number;
  idleBreathPx: number;
  parts: {
    head: { w: number; h: number; sideW: number };
    hairRows: number;
    beardRows: number;
    torso: { w: number; h: number; sideW: number };
    arm: { w: number; h: number };
    handRows: number;
    leg: { w: number; h: number; gap: number };
    bootRows: number;
    backpack: { w: number; h: number; sideDepth: number };
    lamp: { w: number; h: number };
  };
}

/** IDs de color de la paleta base (visual-style §5.1). */
export type PaletteId = "N0" | "N1" | "N2" | "N3" | "N6" | "W1" | "W3" | "D1" | "D2" | "D3" | "D4";

export interface RigPart {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: PaletteId;
  /** Las piezas emisivas (lente encendida) se pintan también en la capa sin iluminar. */
  emissive?: boolean;
  /** Las piezas de detalle no proyectan contorno N0. */
  noOutline?: boolean;
}

export interface PoseInput {
  /** Fase del ciclo de paso en [0, 1): un ciclo = dos pasos. */
  phase: number;
  facing: Facing;
  moving: boolean;
  timeS: number;
  lampOn: boolean;
}

export function walkPhase(distancePx: number, p: RigParams): number {
  const c = distancePx / p.strideLengthPx;
  return c - Math.floor(c);
}

function mirror(parts: RigPart[]): RigPart[] {
  return parts.map((q) => ({ ...q, x: -q.x - q.w }));
}

/** Piezas de Daniel en orden de dibujo (de atrás hacia delante). */
export function pose(input: PoseInput, p: RigParams): RigPart[] {
  const s = Math.sin(2 * Math.PI * input.phase);
  const P = p.parts;
  const bob = input.moving
    ? -Math.round(p.bobPx * Math.abs(s))
    : -Math.round(p.idleBreathPx * (0.5 - 0.5 * Math.cos((2 * Math.PI * input.timeS) / p.idleBreathPeriodS)));
  const hipY = -P.leg.h;
  const torsoTop = hipY - P.torso.h + bob;
  const headTop = torsoTop - P.head.h;
  const out: RigPart[] = [];

  if (input.facing === "E" || input.facing === "W") {
    const swing = input.moving ? Math.round(p.legSwingPx * s) : 0;
    const armSwing = input.moving ? Math.round(p.armSwingPx * s) : 0;
    const lw = P.leg.w;
    // Pierna de atrás, mochila, torso, pierna de delante, brazo, cabeza (mirando al este).
    out.push({ id: "pierna-atras", x: -Math.ceil(lw / 2) - swing, y: hipY, w: lw, h: P.leg.h - P.bootRows, color: "D1" });
    out.push({ id: "bota-atras", x: -Math.ceil(lw / 2) - swing, y: -P.bootRows, w: lw + 1, h: P.bootRows, color: "N1" });
    const tw = P.torso.sideW;
    const tx = -Math.floor(tw / 2);
    out.push({ id: "mochila", x: tx - P.backpack.sideDepth, y: torsoTop + 1, w: P.backpack.sideDepth + 1, h: P.backpack.h, color: "W1" });
    out.push({ id: "torso", x: tx, y: torsoTop, w: tw, h: P.torso.h, color: "D2" });
    out.push({ id: "torso-sombra", x: tx, y: torsoTop + P.torso.h - 3, w: tw, h: 3, color: "D1", noOutline: true });
    out.push({ id: "pierna-delante", x: -Math.ceil(lw / 2) + swing, y: hipY, w: lw, h: P.leg.h - P.bootRows, color: "D1" });
    out.push({ id: "bota-delante", x: -Math.ceil(lw / 2) + swing, y: -P.bootRows, w: lw + 1, h: P.bootRows, color: "N1" });
    const armX = tx + Math.floor(tw / 2) - 1 + armSwing;
    out.push({ id: "brazo", x: armX, y: torsoTop + 2, w: P.arm.w, h: P.arm.h - P.handRows, color: "D1" });
    out.push({ id: "mano", x: armX, y: torsoTop + 2 + P.arm.h - P.handRows, w: P.arm.w, h: P.handRows, color: "D3" });
    out.push({ id: "lampara", x: armX + 1, y: torsoTop + 2 + P.arm.h, w: P.lamp.w, h: P.lamp.h, color: "N6" });
    out.push({ id: "lente", x: armX + 1 + P.lamp.w - 1, y: torsoTop + 2 + P.arm.h + 1, w: 1, h: P.lamp.h - 2, color: "W3", emissive: input.lampOn, noOutline: true });
    const hw = P.head.sideW;
    const hx = -Math.floor(hw / 2) + 1;
    out.push({ id: "cabeza", x: hx, y: headTop, w: hw, h: P.head.h, color: "D3" });
    out.push({ id: "pelo", x: hx, y: headTop, w: hw, h: P.hairRows, color: "D4", noOutline: true });
    out.push({ id: "nuca", x: hx, y: headTop, w: Math.ceil(hw / 2), h: P.head.h - P.beardRows, color: "D4", noOutline: true });
    out.push({ id: "barba", x: hx + Math.ceil(hw / 2) - 1, y: headTop + P.head.h - P.beardRows, w: Math.floor(hw / 2) + 1, h: P.beardRows, color: "D4", noOutline: true });
    out.push({ id: "ojo", x: hx + hw - 2, y: headTop + P.hairRows + 2, w: 1, h: 1, color: "N0", noOutline: true });
    return input.facing === "E" ? out : mirror(out);
  }

  // Frente (S) o espalda (N).
  const lift = input.moving ? p.legLiftPx : 0;
  const liftL = Math.round(Math.max(0, s) * lift);
  const liftR = Math.round(Math.max(0, -s) * lift);
  const armL = input.moving ? Math.round(p.armSwingPx * s) : 0;
  const lw = P.leg.w;
  const gap = P.leg.gap;
  const lx = -Math.floor(gap / 2) - lw;
  const rx = Math.ceil(gap / 2);
  for (const [id, x, lifted] of [
    ["izq", lx, liftL],
    ["der", rx, liftR],
  ] as const) {
    out.push({ id: `pierna-${id}`, x, y: hipY, w: lw, h: P.leg.h - P.bootRows - lifted, color: "D1" });
    out.push({ id: `bota-${id}`, x, y: -P.bootRows - lifted, w: lw, h: P.bootRows, color: "N1" });
  }
  const tw = P.torso.w;
  const tx = -Math.floor(tw / 2);
  const back = input.facing === "N";
  for (const [id, x, dy] of [
    ["izq", tx - P.arm.w, armL],
    ["der", tx + tw, -armL],
  ] as const) {
    out.push({ id: `brazo-${id}`, x, y: torsoTop + 1 + dy, w: P.arm.w, h: P.arm.h - P.handRows, color: "D1" });
    out.push({ id: `mano-${id}`, x, y: torsoTop + 1 + dy + P.arm.h - P.handRows, w: P.arm.w, h: P.handRows, color: "D3" });
  }
  out.push({ id: "torso", x: tx, y: torsoTop, w: tw, h: P.torso.h, color: "D2" });
  out.push({ id: "torso-sombra", x: tx + tw - 3, y: torsoTop, w: 3, h: P.torso.h, color: "D1", noOutline: true });
  if (back) {
    const bx = -Math.floor(P.backpack.w / 2);
    out.push({ id: "mochila", x: bx, y: torsoTop + 1, w: P.backpack.w, h: P.backpack.h, color: "W1" });
  } else {
    out.push({ id: "correa-izq", x: tx + 2, y: torsoTop, w: 1, h: P.torso.h - 4, color: "W1", noOutline: true });
    out.push({ id: "correa-der", x: tx + tw - 3, y: torsoTop, w: 1, h: P.torso.h - 4, color: "W1", noOutline: true });
  }
  // Lámpara en la mano derecha (de Daniel): a la izquierda de la pantalla si mira al sur.
  const handX = back ? tx + tw : tx - P.arm.w;
  const handY = torsoTop + 1 + (back ? -armL : armL) + P.arm.h;
  out.push({ id: "lampara", x: handX, y: handY, w: P.lamp.w, h: P.lamp.h, color: "N6" });
  if (!back) out.push({ id: "lente", x: handX, y: handY + P.lamp.h - 1, w: P.lamp.w, h: 1, color: "W3", emissive: input.lampOn, noOutline: true });

  const hw = P.head.w;
  const hx = -Math.floor(hw / 2);
  out.push({ id: "cabeza", x: hx, y: headTop, w: hw, h: P.head.h, color: "D3" });
  if (back) {
    out.push({ id: "pelo", x: hx, y: headTop, w: hw, h: P.head.h - 2, color: "D4", noOutline: true });
  } else {
    out.push({ id: "pelo", x: hx, y: headTop, w: hw, h: P.hairRows, color: "D4", noOutline: true });
    out.push({ id: "patilla-izq", x: hx, y: headTop + P.hairRows, w: 1, h: P.head.h - P.hairRows - P.beardRows, color: "D4", noOutline: true });
    out.push({ id: "patilla-der", x: hx + hw - 1, y: headTop + P.hairRows, w: 1, h: P.head.h - P.hairRows - P.beardRows, color: "D4", noOutline: true });
    out.push({ id: "barba", x: hx + 1, y: headTop + P.head.h - P.beardRows, w: hw - 2, h: P.beardRows, color: "D4", noOutline: true });
    out.push({ id: "ojo-izq", x: hx + 2, y: headTop + P.hairRows + 2, w: 1, h: 1, color: "N0", noOutline: true });
    out.push({ id: "ojo-der", x: hx + hw - 3, y: headTop + P.hairRows + 2, w: 1, h: 1, color: "N0", noOutline: true });
  }
  return out;
}

/** Caja que envuelve las piezas (sin contorno). */
export function rigBounds(parts: readonly RigPart[]): { minX: number; minY: number; maxX: number; maxY: number } {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const q of parts) {
    minX = Math.min(minX, q.x);
    minY = Math.min(minY, q.y);
    maxX = Math.max(maxX, q.x + q.w);
    maxY = Math.max(maxY, q.y + q.h);
  }
  return { minX, minY, maxX, maxY };
}
