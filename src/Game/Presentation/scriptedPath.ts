// Recorrido determinista de Daniel para capturas y demostración del render.
// No es movimiento de juego (eso es R-02): no hay colisión ni entrada.

export type Facing = "N" | "E" | "S" | "W";

export interface PathSpec {
  /** Puntos de paso en px de mundo (pies de Daniel). */
  waypoints: readonly { x: number; y: number }[];
  speedPxPerS: number;
  /** Pausa en cada punto de paso. */
  pauseS: number;
  loop: boolean;
}

export interface PathSample {
  x: number;
  y: number;
  facing: Facing;
  moving: boolean;
  /**
   * Distancia andada desde la última parada (px); alimenta la fase del ciclo de paso, que
   * así arranca siempre en la celda 0. En reposo vale 0. Sin pausas (`pauseS` 0) no hay
   * paradas entre tramos y la distancia se acumula.
   */
  distance: number;
}

export function facingFromDelta(dx: number, dy: number, fallback: Facing): Facing {
  if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9) return fallback;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? "E" : "W";
  return dy > 0 ? "S" : "N";
}

/** Posición en el instante t. Si no hay movimiento, Daniel queda en el primer punto mirando al sur. */
export function samplePath(spec: PathSpec, t: number): PathSample {
  const pts = spec.waypoints;
  const first = pts[0];
  if (!first) return { x: 0, y: 0, facing: "S", moving: false, distance: 0 };
  if (pts.length < 2 || spec.speedPxPerS <= 0) return { x: first.x, y: first.y, facing: "S", moving: false, distance: 0 };

  const legs: { ax: number; ay: number; bx: number; by: number; len: number }[] = [];
  const n = spec.loop ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i] as { x: number; y: number };
    const b = pts[(i + 1) % pts.length] as { x: number; y: number };
    legs.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, len: Math.hypot(b.x - a.x, b.y - a.y) });
  }
  const legTimes = legs.map((l) => l.len / spec.speedPxPerS + spec.pauseS);
  const total = legTimes.reduce((s, v) => s + v, 0);
  const totalLen = legs.reduce((s, l) => s + l.len, 0);

  let tt = Math.max(0, t);
  let laps = 0;
  if (spec.loop && total > 0) {
    laps = Math.floor(tt / total);
    tt -= laps * total;
  } else if (tt >= total) {
    const last = legs[legs.length - 1] as (typeof legs)[number];
    return { x: last.bx, y: last.by, facing: facingFromDelta(last.bx - last.ax, last.by - last.ay, "S"), moving: false, distance: 0 };
  }
  const stops = spec.pauseS > 0;
  let dist = stops ? 0 : laps * totalLen;
  for (let i = 0; i < legs.length; i++) {
    const l = legs[i] as (typeof legs)[number];
    const lt = legTimes[i] as number;
    const facing = facingFromDelta(l.bx - l.ax, l.by - l.ay, "S");
    if (tt < lt) {
      const walkT = l.len / spec.speedPxPerS;
      if (tt < walkT) {
        const u = l.len > 0 ? (tt * spec.speedPxPerS) / l.len : 1;
        return { x: l.ax + (l.bx - l.ax) * u, y: l.ay + (l.by - l.ay) * u, facing, moving: true, distance: dist + l.len * u };
      }
      return { x: l.bx, y: l.by, facing, moving: false, distance: 0 };
    }
    tt -= lt;
    if (!stops) dist += l.len;
  }
  const last = legs[legs.length - 1] as (typeof legs)[number];
  return { x: last.bx, y: last.by, facing: "S", moving: false, distance: 0 };
}
