// Selección de celda del atlas de Daniel. Pura: el render sólo busca el nombre.
// La fase sale de la distancia recorrida, no del tiempo: los pies no patinan.
import type { Facing } from "./scriptedPath.ts";

type ByFacing<T> = Record<Facing, T>;

export interface DanielAnimParams {
  /** Avance por ciclo de dos pasos (px) cuando no hay valor propio de la dirección. */
  cyclePx: number;
  /** Avance por ciclo propio de una dirección, por variante; lo ausente usa `cyclePx`. */
  cyclePxBy?: { walk?: Partial<ByFacing<number>>; walkLamp?: Partial<ByFacing<number>> };
  framesPerCycle: number;
  /**
   * Celda con la que arranca cada dirección al echar a andar (MV-103): el ciclo se desplaza
   * esas celdas. Lo ausente empieza en 0 (contacto del pie adelantado).
   */
  startCell?: Partial<ByFacing<number>>;
  frames: {
    /** Plantilla con `{i}` para el índice de celda. */
    walk: ByFacing<string>;
    walkFlipX: ByFacing<boolean>;
    /** Caminar con la lámpara encendida; si falta (o sus celdas no están en el atlas), se usa `walk`. */
    walkLamp?: ByFacing<string>;
    walkLampFlipX?: ByFacing<boolean>;
    idle: ByFacing<string>;
    idleFlipX: ByFacing<boolean>;
    /** Reposo de reserva si la celda de `idle` no está en el atlas. */
    idleFallback?: Partial<ByFacing<string>>;
    idleLamp: ByFacing<string>;
    idleLampFlipX: ByFacing<boolean>;
  };
}

/** ¿Existe la celda en el atlas? Sin predicado se da por hecho que sí. */
export type HasFrame = (name: string) => boolean;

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

/**
 * Avance por ciclo de dos pasos (px) que da una cadencia a una velocidad: cyclePx = 2 · v / cadencia.
 * La cadencia se fija por sensación (decisión de Mario tras la ronda 3); el patinaje del pie se acepta.
 */
export function cyclePxFromCadence(speedPxPerS: number, cadenceStepsPerS: number): number {
  if (!(speedPxPerS > 0) || !(cadenceStepsPerS > 0)) throw new Error(`cadencia o velocidad no positivas: ${speedPxPerS} px/s, ${cadenceStepsPerS} pasos/s`);
  return (2 * speedPxPerS) / cadenceStepsPerS;
}

/** Avance por ciclo vigente para una dirección y variante (con caída al valor general). */
export function cyclePxFor(facing: Facing, lamp: boolean, p: DanielAnimParams): number {
  const by = lamp ? p.cyclePxBy?.walkLamp : p.cyclePxBy?.walk;
  return by?.[facing] ?? p.cyclePx;
}

const walkName = (template: string, i: number): string => template.replace("{i}", String(i));

/** ¿Están en el atlas todas las celdas de caminar con lámpara de esa dirección? */
function hasWalkLamp(facing: Facing, p: DanielAnimParams, has: HasFrame): boolean {
  const t = p.frames.walkLamp?.[facing];
  if (!t) return false;
  for (let i = 0; i < p.framesPerCycle; i++) if (!has(walkName(t, i))) return false;
  return true;
}

/**
 * Celda de Daniel. `distancePx` es lo andado desde la última parada (la fase vuelve a la
 * celda `startCell` de la dirección —0, el contacto del pie adelantado, si no hay— cada vez
 * que arranca). `has` permite caer a las
 * celdas anteriores mientras el atlas no traiga las nuevas.
 */
export function danielFrame(facing: Facing, moving: boolean, distancePx: number, lampOn: boolean, p: DanielAnimParams, has: HasFrame = () => true): DanielFrame {
  const f = p.frames;
  if (moving) {
    const lamp = lampOn && hasWalkLamp(facing, p, has);
    const n = p.framesPerCycle;
    const start = ((Math.round(p.startCell?.[facing] ?? 0) % n) + n) % n;
    const index = (walkFrameIndex(distancePx, { cyclePx: cyclePxFor(facing, lamp, p), framesPerCycle: n }) + start) % n;
    if (lamp) return { name: walkName((f.walkLamp as ByFacing<string>)[facing], index), flipX: f.walkLampFlipX?.[facing] ?? f.walkFlipX[facing], index };
    return { name: walkName(f.walk[facing], index), flipX: f.walkFlipX[facing], index };
  }
  if (lampOn) return { name: f.idleLamp[facing], flipX: f.idleLampFlipX[facing], index: -1 };
  const idle = f.idle[facing];
  const fallback = f.idleFallback?.[facing];
  return { name: fallback && !has(idle) ? fallback : idle, flipX: f.idleFlipX[facing], index: -1 };
}

/**
 * Nombres de celda que puede pedir `danielFrame` (para validar el atlas). `obligatorias`:
 * las que deben existir siempre (con sus reservas en lugar de las que tienen caída);
 * `opcionales`: las que se usan sólo si están (reposo nuevo, caminar con lámpara).
 */
export function danielFrameNames(p: DanielAnimParams): { obligatorias: string[]; opcionales: string[] } {
  const req = new Set<string>();
  const opt = new Set<string>();
  const f = p.frames;
  for (const facing of ["N", "E", "S", "W"] as const) {
    for (let i = 0; i < p.framesPerCycle; i++) {
      req.add(walkName(f.walk[facing], i));
      const wl = f.walkLamp?.[facing];
      if (wl) opt.add(walkName(wl, i));
    }
    const fb = f.idleFallback?.[facing];
    if (fb) {
      req.add(fb);
      opt.add(f.idle[facing]);
    } else req.add(f.idle[facing]);
    req.add(f.idleLamp[facing]);
  }
  return { obligatorias: [...req], opcionales: [...opt].filter((n) => !req.has(n)) };
}
