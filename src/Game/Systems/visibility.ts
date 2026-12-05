// Polígono de visibilidad 2D desde un punto contra segmentos de muro.
// Lo usan las luces (oclusión) y, más adelante, la línea de visión del Vigía.

export interface Point {
  x: number;
  y: number;
  /** Tipo del segmento que cortó el rayo (0 = borde del radio). */
  kind?: number;
}

export interface Segment {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  /** Tipo de oclusor (p. ej. muro o prop). Sin tipo = 1. */
  kind?: number;
}

export interface Rect {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * Segmentos de borde entre celdas opacas y libres de una rejilla (fila mayor).
 * Cada celda vale 0 (libre) o un tipo de oclusor > 0; el segmento hereda el tipo
 * de la celda opaca. Fuera de la rejilla cuenta como `outsideKind`, así que el
 * contorno de la sala también ocluye. Los bordes colineales contiguos del mismo
 * lado y tipo se fusionan.
 */
export function segmentsFromGrid(
  grid: ArrayLike<number | boolean>,
  w: number,
  h: number,
  tile: number,
  outsideKind = 1,
): Segment[] {
  const kindAt = (x: number, y: number): number =>
    x < 0 || y < 0 || x >= w || y >= h ? outsideKind : Number(grid[y * w + x] ?? 0);
  const out: Segment[] = [];
  // Lado codificado: signo = qué celda es opaca; magnitud = tipo.
  const edge = (a: number, b: number): number => (a !== 0 && b === 0 ? a : a === 0 && b !== 0 ? -b : 0);
  // Bordes horizontales: entre (x, y-1) y (x, y), en la línea y.
  for (let y = 0; y <= h; y++) {
    let runStart = -1;
    let run = 0;
    for (let x = 0; x <= w; x++) {
      const e = x < w ? edge(kindAt(x, y - 1), kindAt(x, y)) : 0;
      if (e !== run) {
        if (run !== 0) out.push({ ax: runStart * tile, ay: y * tile, bx: x * tile, by: y * tile, kind: Math.abs(run) });
        runStart = x;
        run = e;
      }
    }
  }
  // Bordes verticales: entre (x-1, y) y (x, y), en la línea x.
  for (let x = 0; x <= w; x++) {
    let runStart = -1;
    let run = 0;
    for (let y = 0; y <= h; y++) {
      const e = y < h ? edge(kindAt(x - 1, y), kindAt(x, y)) : 0;
      if (e !== run) {
        if (run !== 0) out.push({ ax: x * tile, ay: runStart * tile, bx: x * tile, by: y * tile, kind: Math.abs(run) });
        runStart = y;
        run = e;
      }
    }
  }
  return out;
}

/** Recorta un segmento a un rectángulo (Liang–Barsky); null si queda fuera. */
function clipToRect(s: Segment, r: Rect): Segment | null {
  const dx = s.bx - s.ax;
  const dy = s.by - s.ay;
  let t0 = 0;
  let t1 = 1;
  const edges: [number, number][] = [
    [-dx, s.ax - r.minX],
    [dx, r.maxX - s.ax],
    [-dy, s.ay - r.minY],
    [dy, r.maxY - s.ay],
  ];
  for (const [pp, q] of edges) {
    if (pp === 0) {
      if (q < 0) return null;
    } else {
      const t = q / pp;
      if (pp < 0) t0 = Math.max(t0, t);
      else t1 = Math.min(t1, t);
    }
  }
  if (t0 > t1) return null;
  return { ax: s.ax + dx * t0, ay: s.ay + dy * t0, bx: s.ax + dx * t1, by: s.ay + dy * t1, kind: s.kind ?? 1 };
}

/** Distancia paramétrica del rayo (o + t·d) al segmento, o Infinity. */
function raySegment(ox: number, oy: number, dx: number, dy: number, s: Segment): number {
  const ex = s.bx - s.ax;
  const ey = s.by - s.ay;
  const den = dx * ey - dy * ex;
  if (Math.abs(den) < 1e-12) return Infinity;
  const qx = s.ax - ox;
  const qy = s.ay - oy;
  const t = (qx * ey - qy * ex) / den;
  const u = (qx * dy - qy * dx) / den;
  // t ≈ 0: el origen está sobre el segmento (luz en una esquina); ese segmento no lo tapa.
  if (t < 1e-6 || u < -1e-9 || u > 1 + 1e-9) return Infinity;
  return t;
}

const ANGLE_EPS = 1e-4;

/**
 * Polígono de visibilidad (vértices ordenados por ángulo creciente) desde (ox, oy),
 * limitado a un cuadrado de semilado `radius`. `segments` ya debe incluir los muros;
 * el cuadrado se añade aquí.
 */
export function visibilityPolygon(ox: number, oy: number, segments: readonly Segment[], radius: number): Point[] {
  const box: Rect = { minX: ox - radius, minY: oy - radius, maxX: ox + radius, maxY: oy + radius };
  // Recortar al cuadrado hace que los cruces muro–borde sean extremos y generen rayos.
  const segs: Segment[] = [];
  for (const s of segments) {
    const c = clipToRect(s, box);
    if (c) segs.push(c);
  }
  segs.push(
    { ax: box.minX, ay: box.minY, bx: box.maxX, by: box.minY, kind: 0 },
    { ax: box.maxX, ay: box.minY, bx: box.maxX, by: box.maxY, kind: 0 },
    { ax: box.maxX, ay: box.maxY, bx: box.minX, by: box.maxY, kind: 0 },
    { ax: box.minX, ay: box.maxY, bx: box.minX, by: box.minY, kind: 0 },
  );
  const angles: number[] = [];
  for (const s of segs) {
    for (const [px, py] of [
      [s.ax, s.ay],
      [s.bx, s.by],
    ] as const) {
      if (px < box.minX || px > box.maxX || py < box.minY || py > box.maxY) continue;
      const a = Math.atan2(py - oy, px - ox);
      angles.push(a - ANGLE_EPS, a, a + ANGLE_EPS);
    }
  }
  const hits: { a: number; x: number; y: number; kind: number }[] = [];
  for (const a of angles) {
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let best = Infinity;
    let kind = 0;
    for (const s of segs) {
      const t = raySegment(ox, oy, dx, dy, s);
      if (t < best) {
        best = t;
        kind = s.kind ?? 1;
      }
    }
    if (best === Infinity) continue;
    const norm = a < -Math.PI ? a + 2 * Math.PI : a > Math.PI ? a - 2 * Math.PI : a;
    hits.push({ a: norm, x: ox + dx * best, y: oy + dy * best, kind });
  }
  hits.sort((p, q) => p.a - q.a);
  const out: Point[] = [];
  for (const h of hits) {
    const last = out[out.length - 1];
    if (last && Math.abs(last.x - h.x) < 1e-6 && Math.abs(last.y - h.y) < 1e-6) continue;
    out.push({ x: h.x, y: h.y, kind: h.kind });
  }
  return out;
}

/**
 * Desplaza `bleed` px hacia fuera desde el origen los vértices que cortan un oclusor
 * para el que `bleeds(kind)` es cierto (por defecto, todos), para que el remate del
 * muro reciba luz. Los vértices sobre props no se desplazan: así no hay fuga detrás.
 */
export function bleedPolygon(
  poly: readonly Point[],
  ox: number,
  oy: number,
  bleed: number,
  bleeds: (kind: number | undefined) => boolean = () => true,
): Point[] {
  return poly.map((p) => {
    if (!bleeds(p.kind)) return { ...p };
    const dx = p.x - ox;
    const dy = p.y - oy;
    const len = Math.hypot(dx, dy);
    if (len < 1e-9) return { ...p };
    return { x: p.x + (dx / len) * bleed, y: p.y + (dy / len) * bleed, kind: p.kind };
  });
}

/** Punto dentro de polígono (par-impar). */
export function pointInPolygon(px: number, py: number, poly: readonly Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i] as Point;
    const b = poly[j] as Point;
    if (a.y > py !== b.y > py && px < ((b.x - a.x) * (py - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
