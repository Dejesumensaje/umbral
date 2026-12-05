// Selección de celda del atlas de Daniel. Pura: el render sólo busca el nombre.
// La fase sale de la distancia recorrida, no del tiempo: los pies no patinan.
import type { Facing } from "./scriptedPath.ts";

type ByFacing<T> = Record<Facing, T>;

export interface DanielAnimParams {
  cyclePx: number;
  framesPerCycle: number;
  frames: {
    /** Plantilla con `{i}` para el índice de celda. */
    walk: ByFacing<string>;
    walkFlipX: ByFacing<boolean>;
    idle: ByFacing<string>;
    idleFlipX: ByFacing<boolean>;
    idleLamp: ByFacing<string>;
    idleLampFlipX: ByFacing<boolean>;
  };
}

export interface DanielFrame {
  name: string;
  flipX: boolean;
  /** Índice dentro del ciclo de paso; -1 en reposo. */
  index: number;
}

/** Fase del ciclo de dos pasos en [0, 1). */
export function cyclePhase(distancePx: number, cyclePx: number): number {
  const c = distancePx / cyclePx;
  return c - Math.floor(c);
}

export function walkFrameIndex(distancePx: number, p: Pick<DanielAnimParams, "cyclePx" | "framesPerCycle">): number {
  return Math.min(p.framesPerCycle - 1, Math.floor(cyclePhase(distancePx, p.cyclePx) * p.framesPerCycle));
}

export function danielFrame(facing: Facing, moving: boolean, distancePx: number, lampOn: boolean, p: DanielAnimParams): DanielFrame {
  const f = p.frames;
  if (moving) {
    const index = walkFrameIndex(distancePx, p);
    return { name: f.walk[facing].replace("{i}", String(index)), flipX: f.walkFlipX[facing], index };
  }
  if (lampOn) return { name: f.idleLamp[facing], flipX: f.idleLampFlipX[facing], index: -1 };
  return { name: f.idle[facing], flipX: f.idleFlipX[facing], index: -1 };
}

/** Todos los nombres de celda que puede pedir `danielFrame` (para validar el atlas). */
export function danielFrameNames(p: DanielAnimParams): string[] {
  const out = new Set<string>();
  const f = p.frames;
  for (const facing of ["N", "E", "S", "W"] as const) {
    for (let i = 0; i < p.framesPerCycle; i++) out.add(f.walk[facing].replace("{i}", String(i)));
    out.add(f.idle[facing]);
    out.add(f.idleLamp[facing]);
  }
  return [...out];
}
