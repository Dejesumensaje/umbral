// Polígono de visibilidad 2D desde un punto contra segmentos de muro.
// Lo usan las luces (oclusión) y, más adelante, la línea de visión del Vigía.

export interface Point {
  x: number;
  y: number;
}

export interface Segment {
  ax: number;
  ay: number;
  bx: number;
  by: number;
}

export interface Rect {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * Segmentos de borde entre celdas opacas y transparentes de una rejilla (fila mayor).
 * Fuera de la rejilla cuenta como opaco, así que el contorno de la sala también ocluye.
 * Los bordes colineales contiguos se fusionan.
 */
export function segmentsFromGrid(opaque: ArrayLike<number | boolean>, w: number, h: number, tile: number): Segment[] {
  const isOpaque = (x: number, y: number): boolean => x < 0 || y < 0 || x >= w || y >= h || !!opaque[y * w + x];
  const out: Segment[] = [];
  // Bordes horizontales: entre (x, y-1) y (x, y), en la línea y.
  for (let y = 0; y <= h; y++) {
    let runStart = -1;
    let runSide = 0;
    for (let x = 0; x <= w; x++) {
      let side = 0;
      if (x < w) {
        const up = isOpaque(x, y - 1);
        const down = isOpaque(x, y);
        side = up === down ? 0 : up ? 1 : -1;
      }
      if (side !== runSide) {
        if (runSide !== 0) out.push({ ax: runStart * tile, ay: y * tile, bx: x * tile, by: y * tile });
        runStart = x;
        runSide = side;
      }
    }
  }
  // Bordes verticales: entre (x-1, y) y (x, y), en la línea x.
  for (let x = 0; x <= w; x++) {
    let runStart = -1;
    let runSide = 0;
    for (let y = 0; y <= h; y++) {
      let side = 0;
      if (y < h) {
        const left = isOpaque(x - 1, y);
        const right = isOpaque(x, y);
        side = left === right ? 0 : left ? 1 : -1;
      }
      if (side !== runSide) {
        if (runSide !== 0) out.push({ ax: x * tile, ay: runStart * tile, bx: x * tile, by: y * tile });
        runStart = y;
        runSide = side;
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
  return { ax: s.ax + dx * t0, ay: s.ay + dy * t0, bx: s.ax + dx * t1, by: s.ay + dy * t1 };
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
    { ax: box.minX, ay: box.minY, bx: box.maxX, by: box.minY },
    { ax: box.maxX, ay: box.minY, bx: box.maxX, by: box.maxY },
    { ax: box.maxX, ay: box.maxY, bx: box.minX, by: box.maxY },
    { ax: box.minX, ay: box.maxY, bx: box.minX, by: box.minY },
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
  const hits: { a: number; x: number; y: number }[] = [];
  for (const a of angles) {
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let best = Infinity;
    for (const s of segs) {
      const t = raySegment(ox, oy, dx, dy, s);
      if (t < best) best = t;
    }
    if (best === Infinity) continue;
    const norm = a < -Math.PI ? a + 2 * Math.PI : a > Math.PI ? a - 2 * Math.PI : a;
    hits.push({ a: norm, x: ox + dx * best, y: oy + dy * best });
  }
  hits.sort((p, q) => p.a - q.a);
  const out: Point[] = [];
  for (const h of hits) {
    const last = out[out.length - 1];
    if (last && Math.abs(last.x - h.x) < 1e-6 && Math.abs(last.y - h.y) < 1e-6) continue;
    out.push({ x: h.x, y: h.y });
  }
  return out;
}

/** Desplaza cada vértice `bleed` px hacia fuera desde el origen, para que caras y remates de muro reciban luz. */
export function bleedPolygon(poly: readonly Point[], ox: number, oy: number, bleed: number): Point[] {
  return poly.map((p) => {
    const dx = p.x - ox;
    const dy = p.y - oy;
    const len = Math.hypot(dx, dy);
    if (len < 1e-9) return { x: p.x, y: p.y };
    return { x: p.x + (dx / len) * bleed, y: p.y + (dy / len) * bleed };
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
