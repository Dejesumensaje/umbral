import { drawText, GLYPH_H, textWidth } from "./font.ts";
import { type Img, getPx, newImg, setPx } from "./types.ts";

export interface SheetItem {
  label: string;
  img: Img;
}

export interface SheetOpts {
  columnas?: number;
  /** Tamaño de celda de miniatura; por defecto el mayor de las imágenes. */
  celda?: [number, number];
  margen?: number;
  fondo?: [number, number, number];
  texto?: [number, number, number];
  escalaTexto?: number;
}

/** Reescala por vecino más cercano al mayor entero que cabe en (w,h). */
export function fitNearest(img: Img, w: number, h: number): Img {
  const k = Math.max(1, Math.floor(Math.min(w / img.w, h / img.h)));
  const out = newImg(img.w * k, img.h * k);
  for (let y = 0; y < out.h; y++) {
    for (let x = 0; x < out.w; x++) {
      const [r, g, b, a] = getPx(img, Math.floor(x / k), Math.floor(y / k));
      setPx(out, x, y, r, g, b, a);
    }
  }
  return out;
}

export function composeSheet(items: SheetItem[], o: SheetOpts = {}): Img {
  const cols = Math.max(1, Math.min(o.columnas ?? 4, items.length || 1));
  const margen = o.margen ?? 4;
  const esc = o.escalaTexto ?? 2;
  const cw = o.celda?.[0] ?? Math.max(1, ...items.map((i) => i.img.w));
  const ch = o.celda?.[1] ?? Math.max(1, ...items.map((i) => i.img.h));
  const labelH = GLYPH_H * esc + 2;
  const rowsN = Math.ceil(items.length / cols);
  const W = cols * (cw + margen) + margen;
  const H = rowsN * (ch + labelH + margen) + margen;
  const bg = o.fondo ?? [24, 24, 28];
  const out = newImg(W, H);
  for (let i = 0; i < W * H; i++) {
    out.data[i * 4] = bg[0];
    out.data[i * 4 + 1] = bg[1];
    out.data[i * 4 + 2] = bg[2];
    out.data[i * 4 + 3] = 255;
  }
  items.forEach((it, n) => {
    const col = n % cols;
    const row = Math.floor(n / cols);
    const ox = margen + col * (cw + margen);
    const oy = margen + row * (ch + labelH + margen);
    const th = fitNearest(it.img, cw, ch);
    const px = ox + Math.floor((cw - th.w) / 2);
    const py = oy + labelH + Math.floor((ch - th.h) / 2);
    for (let y = 0; y < th.h; y++) {
      for (let x = 0; x < th.w; x++) {
        const [r, g, b, a] = getPx(th, x, y);
        if (a === 0) continue;
        setPx(out, px + x, py + y, r, g, b, 255);
      }
    }
    const label = textWidth(it.label, esc) > cw ? it.label.slice(0, Math.max(1, Math.floor((cw + esc) / ((3 + 1) * esc)))) : it.label;
    drawText(out, ox, oy, label, o.texto ?? [230, 226, 216], esc);
  });
  return out;
}
