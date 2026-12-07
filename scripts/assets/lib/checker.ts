import type { Palette } from "./color.ts";
import { rgbToHex } from "./color.ts";
import { type AtlasJson, validateAtlas } from "./atlas.ts";
import type { Img } from "./types.ts";

export interface ManifestEntry {
  id: string;
  path: string;
  /** Celda declarada: [w,h], "WxH" o {w,h}. */
  size?: [number, number] | string | { w: number; h: number };
  author?: string;
  license?: string;
  source?: string;
  placeholder?: boolean;
  /** Ruta del JSON de atlas (TexturePacker hash) si el PNG es un atlas. */
  atlas?: string;
}

export function parseSize(s: ManifestEntry["size"]): [number, number] | undefined {
  if (s === undefined) return undefined;
  if (Array.isArray(s)) return [s[0], s[1]];
  if (typeof s === "string") {
    const m = /^(\d+)\s*[x×]\s*(\d+)$/i.exec(s.trim());
    return m ? [Number(m[1]), Number(m[2])] : undefined;
  }
  return [s.w, s.h];
}

export function checkManifestEntry(e: ManifestEntry): string[] {
  const errs: string[] = [];
  for (const k of ["id", "path", "author", "license", "source"] as const) {
    if (typeof e[k] !== "string" || (e[k] as string).trim() === "") errs.push(`${e.id ?? "?"}: falta «${k}»`);
  }
  if (typeof e.placeholder !== "boolean") errs.push(`${e.id ?? "?"}: «placeholder» debe ser booleano`);
  if (e.size !== undefined && !parseSize(e.size)) errs.push(`${e.id}: «size» ilegible`);
  return errs;
}

export interface ImageCheck {
  errores: string[];
  opacos: number;
  fueraDePaleta: number;
  alfaInvalido: number;
  colores: string[];
}

/** Verifica alfa en {0,255}, pertenencia a la paleta (100 % de opacos) y tamaño de celda. */
export function checkImage(img: Img, palette: Palette, esperado?: [number, number]): ImageCheck {
  const errores: string[] = [];
  let opacos = 0;
  let fuera = 0;
  let alfaInv = 0;
  const bad = new Set<string>();
  for (let i = 0; i < img.w * img.h; i++) {
    const a = img.data[i * 4 + 3] ?? 0;
    if (a !== 0 && a !== 255) alfaInv++;
    if (a === 255) {
      opacos++;
      const r = img.data[i * 4] ?? 0;
      const g = img.data[i * 4 + 1] ?? 0;
      const b = img.data[i * 4 + 2] ?? 0;
      if (!palette.has(r, g, b)) {
        fuera++;
        if (bad.size < 8) bad.add(rgbToHex(r, g, b));
      }
    }
  }
  if (esperado && (img.w !== esperado[0] || img.h !== esperado[1])) {
    errores.push(`celda ${img.w}x${img.h}, declarada ${esperado[0]}x${esperado[1]}`);
  }
  if (alfaInv) errores.push(`${alfaInv} píxeles con alfa fuera de {0,255}`);
  if (fuera) errores.push(`${fuera} de ${opacos} píxeles opacos fuera de la paleta (p. ej. ${[...bad].join(", ")})`);
  return { errores, opacos, fueraDePaleta: fuera, alfaInvalido: alfaInv, colores: [...bad] };
}

export function checkAtlas(json: AtlasJson, img: Img, celda?: [number, number]): string[] {
  const errs = validateAtlas(json, img.w, img.h, 1);
  if (json.meta?.size && (json.meta.size.w !== img.w || json.meta.size.h !== img.h)) {
    errs.push(`meta.size ${json.meta.size.w}x${json.meta.size.h} no coincide con el PNG ${img.w}x${img.h}`);
  }
  if (celda) {
    for (const [n, f] of Object.entries(json.frames)) {
      if (f.frame.w !== celda[0] || f.frame.h !== celda[1]) errs.push(`frame ${n}: ${f.frame.w}x${f.frame.h}, declarada ${celda[0]}x${celda[1]}`);
    }
  }
  return errs;
}

/** Cruce manifiesto ↔ archivos en ambos sentidos. */
export function crossCheck(manifestPaths: string[], filePaths: string[]): string[] {
  const m = new Set(manifestPaths);
  const f = new Set(filePaths);
  const errs: string[] = [];
  for (const p of m) if (!f.has(p)) errs.push(`en el manifiesto pero sin archivo: ${p}`);
  for (const p of f) if (!m.has(p)) errs.push(`archivo sin entrada en el manifiesto: ${p}`);
  return errs;
}
