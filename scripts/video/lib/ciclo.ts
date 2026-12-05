import type { Img } from "../../assets/lib/types.ts";

export interface FrameMedida {
  frame: number;
  vacio: boolean;
  caja: [number, number, number, number];
  centroide: [number, number];
  altura: number;
  area: number;
  /** Anchura de la caja del sujeto en las filas de piernas (40 % inferior de su altura). */
  apertura: number;
  /** Anchura de máscara por fila en la mitad inferior, de arriba abajo (longitud = filas de la mitad inferior). */
  perfilInferior: number[];
}

export interface MedirOpts {
  /** Distancia RGB mínima al fondo para contar como sujeto. */
  tolerancia?: number;
  /** Color de fondo; si falta, el más frecuente del borde del primer fotograma. */
  fondo?: [number, number, number];
  /** Fracción inferior de la altura que se considera «piernas». */
  fraccionPiernas?: number;
}

export function detectBackground(img: Img): [number, number, number] {
  const counts = new Map<number, number>();
  const add = (x: number, y: number): void => {
    const i = (y * img.w + x) * 4;
    const k = ((img.data[i] ?? 0) << 16) | ((img.data[i + 1] ?? 0) << 8) | (img.data[i + 2] ?? 0);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  };
  for (let x = 0; x < img.w; x++) {
    add(x, 0);
    add(x, img.h - 1);
  }
  for (let y = 0; y < img.h; y++) {
    add(0, y);
    add(img.w - 1, y);
  }
  let best = 0;
  let bn = -1;
  for (const [k, n] of counts) if (n > bn) ((best = k), (bn = n));
  return [(best >> 16) & 255, (best >> 8) & 255, best & 255];
}

export function medirFrame(img: Img, idx: number, bg: [number, number, number], o: MedirOpts = {}): FrameMedida {
  const tol = o.tolerancia ?? 40;
  const frac = o.fraccionPiernas ?? 0.4;
  const mask = new Uint8Array(img.w * img.h);
  let x0 = img.w;
  let y0 = img.h;
  let x1 = -1;
  let y1 = -1;
  let sx = 0;
  let sy = 0;
  let area = 0;
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      const i = (y * img.w + x) * 4;
      const dr = (img.data[i] ?? 0) - bg[0];
      const dg = (img.data[i + 1] ?? 0) - bg[1];
      const db = (img.data[i + 2] ?? 0) - bg[2];
      if (Math.sqrt(dr * dr + dg * dg + db * db) <= tol) continue;
      mask[y * img.w + x] = 1;
      area++;
      sx += x;
      sy += y;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (area === 0) return { frame: idx, vacio: true, caja: [0, 0, 0, 0], centroide: [0, 0], altura: 0, area: 0, apertura: 0, perfilInferior: [] };
  const altura = y1 - y0 + 1;
  const mid = y0 + Math.floor(altura / 2);
  const perfil: number[] = [];
  for (let y = mid; y <= y1; y++) {
    let c = 0;
    for (let x = 0; x < img.w; x++) c += mask[y * img.w + x] ?? 0;
    perfil.push(c);
  }
  const legTop = y1 - Math.max(0, Math.floor(altura * frac)) + 1;
  let lx0 = img.w;
  let lx1 = -1;
  for (let y = legTop; y <= y1; y++) {
    for (let x = 0; x < img.w; x++) {
      if (mask[y * img.w + x]) {
        if (x < lx0) lx0 = x;
        if (x > lx1) lx1 = x;
      }
    }
  }
  return {
    frame: idx,
    vacio: false,
    caja: [x0, y0, x1, y1],
    centroide: [sx / area, sy / area],
    altura,
    area,
    apertura: lx1 >= lx0 ? lx1 - lx0 + 1 : 0,
    perfilInferior: perfil,
  };
}

/** Periodo (en fotogramas, fraccionario) por autocorrelación de la serie sin media; null si no hay ciclo claro. */
export function estimarPeriodo(serie: number[], umbral = 0.3): number | null {
  const n = serie.length;
  if (n < 4) return null;
  const mean = serie.reduce((a, b) => a + b, 0) / n;
  const s = serie.map((v) => v - mean);
  const e0 = s.reduce((a, b) => a + b * b, 0);
  if (e0 < 1e-9) return null;
  const maxLag = Math.floor(n / 2);
  const r: number[] = [];
  for (let lag = 0; lag <= maxLag + 1 && lag < n; lag++) {
    let c = 0;
    for (let i = 0; i + lag < n; i++) c += (s[i] as number) * (s[i + lag] as number);
    // Corrige el sesgo por menos muestras a mayor retardo.
    r.push((c / (n - lag)) / (e0 / n));
  }
  let lag = 1;
  while (lag < maxLag && (r[lag] as number) > 0) lag++; // primer cruce por cero
  const peaks: number[] = [];
  let bv = -Infinity;
  for (let l = lag; l <= maxLag; l++) {
    const v = r[l] as number;
    if (v > (r[l - 1] as number) && v >= (r[l + 1] ?? -Infinity)) {
      peaks.push(l);
      bv = Math.max(bv, v);
    }
  }
  if (bv < umbral) return null;
  // Primer pico cercano al máximo: evita elegir un múltiplo del periodo.
  const best = peaks.find((l) => (r[l] as number) >= 0.85 * bv) ?? -1;
  if (best < 0) return null;
  const a = r[best - 1] as number;
  const b = r[best] as number;
  const c = r[best + 1] ?? b;
  const den = a - 2 * b + c;
  const off = den !== 0 ? (0.5 * (a - c)) / den : 0;
  return best + Math.max(-0.5, Math.min(0.5, off));
}

export interface CicloReport {
  fps: number;
  fotogramas: number;
  fotogramasValidos: number;
  alturaMedia: number;
  periodoFotogramas: number | null;
  periodoSegundos: number | null;
  periodoBalanceoFotogramas: number | null;
  balanceoVerticalPx: number;
  balanceoVerticalPctAltura: number;
  aperturaMaxPx: number;
  aperturaMinPx: number;
  zancadaRelativaAltura: number;
  fasesContactoFotogramas: number[];
  faseContacto: number | null;
  frames: FrameMedida[];
}

export function medirCiclo(frames: Img[], fps: number, o: MedirOpts = {}): CicloReport {
  const first = frames[0];
  if (!first) throw new Error("no hay fotogramas");
  const bg = o.fondo ?? detectBackground(first);
  const ms = frames.map((f, i) => medirFrame(f, i, bg, o));
  const ok = ms.filter((m) => !m.vacio);
  const alturaMedia = ok.reduce((a, m) => a + m.altura, 0) / Math.max(1, ok.length);
  const apert = ms.map((m) => m.apertura);
  const cy = ms.map((m) => m.centroide[1]);
  const periodo = estimarPeriodo(apert);
  const periodoBal = estimarPeriodo(cy);
  const cyOk = ok.map((m) => m.centroide[1]);
  const bal = cyOk.length ? Math.max(...cyOk) - Math.min(...cyOk) : 0;
  const apOk = ok.map((m) => m.apertura);
  const apMax = apOk.length ? Math.max(...apOk) : 0;
  const apMin = apOk.length ? Math.min(...apOk) : 0;
  // Contacto: máximos locales de apertura (pies más separados).
  const contactos: number[] = [];
  for (let i = 0; i < apert.length; i++) {
    const v = apert[i] as number;
    const prev = i > 0 ? (apert[i - 1] as number) : -Infinity;
    const next = i < apert.length - 1 ? (apert[i + 1] as number) : -Infinity;
    if (v >= prev && v > next && v >= apMin + 0.7 * (apMax - apMin) && apMax > apMin) contactos.push(i);
  }
  const faseContacto = periodo && contactos.length ? (((contactos[0] as number) % periodo) / periodo) : null;
  return {
    fps,
    fotogramas: frames.length,
    fotogramasValidos: ok.length,
    alturaMedia,
    periodoFotogramas: periodo,
    periodoSegundos: periodo === null ? null : periodo / fps,
    periodoBalanceoFotogramas: periodoBal,
    balanceoVerticalPx: bal,
    balanceoVerticalPctAltura: alturaMedia ? (100 * bal) / alturaMedia : 0,
    aperturaMaxPx: apMax,
    aperturaMinPx: apMin,
    zancadaRelativaAltura: alturaMedia ? apMax / alturaMedia : 0,
    fasesContactoFotogramas: contactos,
    faseContacto,
    frames: ms,
  };
}
