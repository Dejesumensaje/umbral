// Utilidades de la ronda 2 (props/tiles/amenazas): paleta por id, lienzo de ids, E/S PNG.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(process.cwd() + '/package.json');
export const sharp = require('sharp');
export const KIT = (process.env.KIT ?? process.cwd());
export const TMP = (process.env.TMP ?? `${process.env.KIT ?? process.cwd()}/../tmp-kit-props`);
const pal = JSON.parse(readFileSync(`${KIT}/assets/palette.json`, 'utf8')).colores;
export const HEX = Object.fromEntries(pal.map((c) => [c.id, c.hex]));
export const RGB = Object.fromEntries(pal.map((c) => [c.id, [1, 3, 5].map((i) => parseInt(c.hex.slice(i, i + 2), 16))]));
const byRgb = new Map(pal.map((c) => [RGB[c.id].join(','), c.id]));
export class Lienzo {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.d[y * this.w + x]; }
  set(x, y, id) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = id; }
  rect(x, y, w, h, id) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, id); }
  hline(x, y, w, id) { this.rect(x, y, w, 1, id); }
  vline(x, y, h, id) { this.rect(x, y, 1, h, id); }
  marco(x, y, w, h, id) { this.hline(x, y, w, id); this.hline(x, y + h - 1, w, id); this.vline(x, y, h, id); this.vline(x + w - 1, y, h, id); }
  // Contorno exterior de 1 px sobre transparente (4-vecinos) alrededor de todo píxel opaco.
  contorno(id = 'N0') { const add = []; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.get(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => this.get(x + a, y + b))) add.push([x, y]); for (const [x, y] of add) this.set(x, y, id); }
  cuenta() { const c = {}; for (const v of this.d) if (v) c[v] = (c[v] || 0) + 1; return c; }
  async guardar(p) { const b = Buffer.alloc(this.w * this.h * 4); this.d.forEach((id, i) => { if (id) { const [r, g, bl] = RGB[id]; b[i * 4] = r; b[i * 4 + 1] = g; b[i * 4 + 2] = bl; b[i * 4 + 3] = 255; } }); await sharp(b, { raw: { width: this.w, height: this.h, channels: 4 } }).png().toFile(p); }
  texto() { const ids = [...new Set(this.d.filter(Boolean))]; const ch = '#.:-=+*%@ABCDEFGHIJKLMNOPQRSTUVWXYZ'; const m = Object.fromEntries(ids.map((id, i) => [id, ch[i]])); let s = ''; for (let y = 0; y < this.h; y++) { for (let x = 0; x < this.w; x++) s += this.get(x, y) ? m[this.get(x, y)] : ' '; s += '\n'; } return s + JSON.stringify(m); }
}
export async function leer(p) { const { data, info } = await sharp(p).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); const l = new Lienzo(info.width, info.height); for (let i = 0; i < info.width * info.height; i++) if (data[i * 4 + 3] > 127) l.d[i] = byRgb.get(`${data[i * 4]},${data[i * 4 + 1]},${data[i * 4 + 2]}`) ?? '??'; return l; }
// Azar determinista.
export function azar(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
