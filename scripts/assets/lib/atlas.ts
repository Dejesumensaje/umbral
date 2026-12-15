import { type Img, newImg, getPx, setPx } from "./types.ts";

export interface AtlasInput {
  name: string;
  img: Img;
  ancla?: readonly [number, number];
}

export interface AtlasOpts {
  maxSize?: number;
  extrude?: number;
  padding?: number;
  /** Nombre del PNG que se escribe en `meta.image`. */
  image?: string;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AtlasFrame {
  frame: Rect;
  rotated: false;
  trimmed: false;
  spriteSourceSize: Rect;
  sourceSize: { w: number; h: number };
  anchor?: { x: number; y: number };
}

export interface AtlasJson {
  frames: Record<string, AtlasFrame>;
  animations: Record<string, string[]>;
  meta: { app: string; version: string; image: string; format: string; size: { w: number; h: number }; scale: string };
}

export interface AtlasResult {
  image: Img;
  json: AtlasJson;
}

interface Placed {
  input: AtlasInput;
  x: number;
  y: number;
}

function shelfPack(items: AtlasInput[], width: number, maxSize: number, slotPad: number, ex: number): { placed: Placed[]; h: number } | null {
  const placed: Placed[] = [];
  let x = 0;
  let y = 0;
  let rowH = 0;
  for (const it of items) {
    const sw = it.img.w + 2 * ex;
    const sh = it.img.h + 2 * ex;
    if (sw > width) return null;
    if (x + sw > width) {
      x = 0;
      y += rowH + slotPad;
      rowH = 0;
    }
    placed.push({ input: it, x: x + ex, y: y + ex });
    x += sw + slotPad;
    rowH = Math.max(rowH, sh);
  }
  const h = y + rowH;
  return h > maxSize ? null : { placed, h };
}

/** Empaquetado determinista por estantes: orden por alto desc., ancho desc., nombre. */
export function packAtlas(inputs: AtlasInput[], opts: AtlasOpts = {}): AtlasResult {
  const maxSize = opts.maxSize ?? 2048;
  const ex = opts.extrude ?? 1;
  const pad = opts.padding ?? 2;
  const names = new Set<string>();
  for (const i of inputs) {
    if (names.has(i.name)) throw new Error(`nombre de frame duplicado: ${i.name}`);
    names.add(i.name);
  }
  const items = [...inputs].sort((a, b) => b.img.h - a.img.h || b.img.w - a.img.w || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  let best: { placed: Placed[]; h: number; w: number } | null = null;
  for (let w = 64; w <= maxSize; w *= 2) {
    const r = shelfPack(items, w, maxSize, pad, ex);
    if (r && (!best || w * r.h < best.w * best.h)) best = { ...r, w };
  }
  if (!best) throw new Error(`los frames no caben en un atlas de ${maxSize}px`);
  // Ajuste al contenido real (ancho máximo usado).
  let usedW = 1;
  for (const p of best.placed) usedW = Math.max(usedW, p.x + p.input.img.w + ex);
  const image = newImg(usedW, best.h);
  const frames: Record<string, AtlasFrame> = {};
  for (const p of best.placed) {
    const { img } = p.input;
    for (let y = -ex; y < img.h + ex; y++) {
      for (let x = -ex; x < img.w + ex; x++) {
        const sx = Math.min(img.w - 1, Math.max(0, x));
        const sy = Math.min(img.h - 1, Math.max(0, y));
        const [r, g, b, a] = getPx(img, sx, sy);
        setPx(image, p.x + x, p.y + y, r, g, b, a);
      }
    }
    const f: AtlasFrame = {
      frame: { x: p.x, y: p.y, w: img.w, h: img.h },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: img.w, h: img.h },
      sourceSize: { w: img.w, h: img.h },
    };
    if (p.input.ancla) f.anchor = { x: p.input.ancla[0] / img.w, y: p.input.ancla[1] / img.h };
    frames[p.input.name] = f;
  }
  const sortedFrames: Record<string, AtlasFrame> = {};
  for (const k of Object.keys(frames).sort()) sortedFrames[k] = frames[k] as AtlasFrame;
  const animations: Record<string, string[]> = {};
  for (const k of Object.keys(sortedFrames)) {
    const m = /^(.*?)[_-](\d+)$/.exec(k);
    if (m) (animations[m[1] as string] ??= []).push(k);
  }
  for (const k of Object.keys(animations)) {
    (animations[k] as string[]).sort((a, b) => Number(/(\d+)$/.exec(a)?.[1]) - Number(/(\d+)$/.exec(b)?.[1]));
  }
  return {
    image,
    json: {
      frames: sortedFrames,
      animations,
      meta: { app: "umbral/scripts/assets/pack-atlas", version: "1", image: opts.image ?? "atlas.png", format: "RGBA8888", size: { w: image.w, h: image.h }, scale: "1" },
    },
  };
}

/** Comprueba límites y solapes (con la extrusión incluida en el cuadro de cada frame). */
export function validateAtlas(json: AtlasJson, imgW: number, imgH: number, extrude = 0): string[] {
  const errs: string[] = [];
  const list = Object.entries(json.frames);
  const boxes = list.map(([n, f]) => ({ n, x: f.frame.x - extrude, y: f.frame.y - extrude, w: f.frame.w + 2 * extrude, h: f.frame.h + 2 * extrude }));
  for (const b of boxes) {
    if (b.x < 0 || b.y < 0 || b.x + b.w > imgW || b.y + b.h > imgH) errs.push(`frame fuera de límites: ${b.n}`);
  }
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i] as (typeof boxes)[number];
      const b = boxes[j] as (typeof boxes)[number];
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) errs.push(`frames solapados: ${a.n} y ${b.n}`);
    }
  }
  return errs;
}
