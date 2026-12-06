// Mide el pie de apoyo, la apertura y la cabeza en las celdas finales. node medir-celdas.mjs carpeta [json-salida]
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
import { cargar, apoyo, retro } from './apoyo.mjs';
const dir = process.argv[2];
const SETS = [['daniel-lado-v2', 'e', 'daniel_caminar_e'], ['daniel-frente-v2', 's', 'daniel_caminar_s'], ['daniel-espalda-v2', 'n', 'daniel_caminar_n'], ['daniel-lampara-e', 'e', 'daniel_caminar_lampara_e'], ['daniel-lampara-s', 's', 'daniel_caminar_lampara_s'], ['daniel-lampara-n', 'n', 'daniel_caminar_lampara_n']];
// PIERNAS_DE_CAMINAR=1: las celdas de lámpara N y S llevan, desde la ronda 3, las piernas de las celdas de caminar; el pie de apoyo se toma de los clips de caminar.
if (process.env.PIERNAS_DE_CAMINAR) { SETS[4][0] = 'daniel-frente-v2'; SETS[5][0] = 'daniel-espalda-v2'; }
const R = (process.env.R2 ?? 'artifacts/ronda-2/kit-daniel');
import { readFileSync } from 'node:fs';
const res = {};
for (const [clip, d, id] of SETS) {
  const sel = JSON.parse(readFileSync(`${R}/seleccion-${clip}.json`, 'utf8')); const ap = apoyo(cargar(clip), d); const rs = retro[d];
  const cells = [];
  for (let k = 0; k < 8; k++) {
    const { data, info } = await sharp(`${dir}/${id}_${k}.png`).raw().ensureAlpha().toBuffer({ resolveWithObject: true }); const W = info.width, H = info.height;
    const op = (x, y) => data[(y * W + x) * 4 + 3] > 0;
    let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (op(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const low = Array(W).fill(-1); for (let x = 0; x < W; x++) for (let y = H - 1; y >= 0; y--) if (op(x, y)) { low[x] = y; break; }
    const c = { k, y0, y1: y1 + 1, x0, x1: x1 + 1 };
    if (d === 'e') {
      const cl = []; let cur = null; for (let x = x0; x <= x1; x++) { if (low[x] >= y1) { if (!cur) cur = { a: x, b: x }; cur.b = x; } else if (cur && x - cur.b > 1) { cl.push(cur); cur = null; } } if (cur) cl.push(cur);
      const f = cl.filter((q) => q.b - q.a >= 1); c.contactos = f.map((q) => (q.a + q.b + 1) / 2); c.p = Math.max(...c.contactos);
      let a = W, b = 0; for (let y = y1 - 7; y <= y1; y++) for (let x = 0; x < W; x++) if (op(x, y)) { a = Math.min(a, x); b = Math.max(b, x); } c.apertura = b - a + 1;
    } else {
      const cx = (x0 + x1 + 1) / 2; const lo = (a, b) => { let m = -1; for (let x = a; x < b; x++) m = Math.max(m, low[x] + 1); return m; };
      const L = lo(x0, Math.floor(cx)), Rr = lo(Math.ceil(cx), x1 + 1); c.L = L; c.R = Rr; const pid = ap[sel.cel[k]].id;
      c.p = pid === 'L' ? L : Rr; c.separacion = Math.abs(L - Rr);
    }
    cells.push(c);
  }
  // deslizamiento: pasos dentro de la misma ventana (k 0-3 y 4-7)
  const ret = []; for (let k = 0; k < 7; k++) if (k !== 3) ret.push((cells[k + 1].p - cells[k].p) * rs);
  const medr = ret.reduce((s, x) => s + x, 0) / ret.length, cyc = 8 * medr;
  const sl = ret.map((x) => Math.abs(x - medr));
  const top = cells.map((c) => c.y0);
  res[id] = { retroceso: ret, retrocesoMedio: medr, cyclePxAjustado: cyc, deslizamientoMedio: sl.reduce((s, x) => s + x, 0) / sl.length, deslizamientoMax: Math.max(...sl),
    cabezaRango: Math.max(...top) - Math.min(...top), aperturaMax: d === 'e' ? Math.max(...cells.map((c) => c.apertura)) : undefined, separacionMax: d !== 'e' ? Math.max(...cells.map((c) => c.separacion)) : undefined, cells };
}
for (const [id, r] of Object.entries(res)) console.log(id.padEnd(26), 'ret/celda', r.retrocesoMedio.toFixed(2), 'cyc', r.cyclePxAjustado.toFixed(1), 'slide med', r.deslizamientoMedio.toFixed(2), 'max', r.deslizamientoMax.toFixed(2), 'cabeza', r.cabezaRango, r.aperturaMax !== undefined ? 'apertura ' + r.aperturaMax : 'sep ' + r.separacionMax, 'ret', r.retroceso.map((x) => x.toFixed(1)).join(','));
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(res, null, 1));
