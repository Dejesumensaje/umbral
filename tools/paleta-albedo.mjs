// Colores dominantes de las hojas de luz plana (k-medias en OKLab) frente a la paleta actual.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire('/Users/dejesumensaje/Developer/umbral-render/package.json');
const sharp = require('sharp');
const ROOT = '/Users/dejesumensaje/Developer/umbral';
const K = Number(process.argv[2] ?? 30), MIN = Number(process.argv[3] ?? 0.04);
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const oklab = (r, g, b) => { r = lin(r); g = lin(g); b = lin(b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
const srcsAll = [['artifacts/fal/kit-1/tiles-p1.png', 'magenta'], ['artifacts/fal/kit-1/props-p1.png', 'magenta'], ['artifacts/fal/tanda-2/0-daniel-vistas.png', 'gris']];
const pts = [];
const srcs = process.env.SRC ? [process.env.SRC.split(';')] : srcsAll;
for (const [f, bg, rect] of srcs) {
  let im = sharp(`${ROOT}/${f}`); if (rect) { const [left, top, width, height] = rect.split(',').map(Number); im = im.extract({ left, top, width, height }); }
  const { data, info } = await im.removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const step = Math.max(1, Math.floor((info.width * info.height) / 40000));
  for (let p = 0; p < info.width * info.height; p += step) { const r = data[p * 3], g = data[p * 3 + 1], b = data[p * 3 + 2];
    if (bg === 'magenta' && r > 80 && b > 80 && r > g * 1.5 && b > g * 1.5) continue;
    if (bg === 'gris' && Math.abs(r - 139) < 14 && Math.abs(g - 139) < 14 && Math.abs(b - 139) < 14) continue;
    pts.push([r, g, b, ...oklab(r, g, b)]); }
}
let cen = Array.from({ length: K }, (_, i) => pts[Math.floor((i + 0.5) * pts.length / K)].slice());
let asg = new Int32Array(pts.length);
for (let it = 0; it < 25; it++) {
  for (let i = 0; i < pts.length; i++) { let best = 0, bd = 1e9; for (let k = 0; k < K; k++) { const d = (pts[i][3] - cen[k][3]) ** 2 + (pts[i][4] - cen[k][4]) ** 2 + (pts[i][5] - cen[k][5]) ** 2; if (d < bd) { bd = d; best = k; } } asg[i] = best; }
  const sum = Array.from({ length: K }, () => [0, 0, 0, 0, 0, 0, 0]);
  for (let i = 0; i < pts.length; i++) { const s = sum[asg[i]]; for (let j = 0; j < 6; j++) s[j] += pts[i][j]; s[6]++; }
  cen = sum.map((s, k) => (s[6] ? s.slice(0, 6).map((v) => v / s[6]).concat(s[6]) : cen[k]));
}
const pal = JSON.parse(readFileSync(`${ROOT}/assets/palette.json`, 'utf8')).colores.filter((c) => (c.uso ?? 'asset') === 'asset');
const palLab = pal.map((c) => { const n = parseInt(c.hex.slice(1), 16); return [c.id, oklab(n >> 16, (n >> 8) & 255, n & 255)]; });
cen.sort((a, b) => a[3] - b[3]);
for (const c of cen) { let near = '', nd = 1e9; for (const [id, l] of palLab) { const d = Math.hypot(c[3] - l[0], c[4] - l[1], c[5] - l[2]); if (d < nd) { nd = d; near = id; } }
  console.log(hex(c[0], c[1], c[2]), `L=${c[3].toFixed(2)}`, `cuota=${(100 * c[6] / pts.length).toFixed(1)}%`, `cercano=${near} d=${nd.toFixed(3)}`, nd > MIN ? 'NUEVO' : ''); }
