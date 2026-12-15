// Señal de pie de apoyo por fotograma (px fuente): {id,p}. Reglas por dirección:
//  e: pie de contacto (borde inferior a <=4 px del suelo) más adelantado; centro del contacto en x; retrocede (p baja).
//  s: pie más bajo de la imagen (el que acaba de pisar, adelante); p = y; retrocede (p baja).
//  n: pie cuya y sube (retrocede hacia la cámara) con histéresis; p = y; retrocede (p sube).
import { readFileSync } from 'node:fs';
const OUT = (process.env.R2 ?? 'artifacts/ronda-2/kit-daniel');
export const retro = { e: -1, s: -1, n: +1 };
export function cargar(clip) { return JSON.parse(readFileSync(`${OUT}/serie-${clip}.json`, 'utf8')); }
export function deriva(fr) { const f = fr.filter((q) => q.i >= 8), n = f.length, mx = f.reduce((s, q) => s + q.i, 0) / n, my = f.reduce((s, q) => s + q.caja[1], 0) / n;
  const m = f.reduce((s, q) => s + (q.i - mx) * (q.caja[1] - my), 0) / f.reduce((s, q) => s + (q.i - mx) ** 2, 0); return Math.abs(m) > 0.1 ? m : 0; }
export function apoyo(fr, dir) {
  const d = deriva(fr);
  const g = (id, t) => (fr[Math.min(106, Math.max(0, t))].feet.find((q) => q.id === id)?.p ?? 0) - d * Math.min(106, Math.max(0, t));
  let prev = null;
  return fr.map((f, t) => {
    if (dir === 'e') { const a = f.feet.slice().sort((x, y) => y.p - x.p)[0]; return { id: 'F', p: a.p }; }
    if (dir === 's') { const a = f.feet.slice().sort((x, y) => y.p - x.p)[0]; return { id: a.id, p: a.p }; }
    const sl = (id) => g(id, t + 3) - g(id, t - 3);
    let id = sl('L') > sl('R') ? 'L' : 'R';
    if (prev && id !== prev && Math.abs(sl('L') - sl('R')) < 6) id = prev;
    prev = id; return { id, p: g(id, t), sl: sl(id) };
  });
}
if (process.argv[1].endsWith('/apoyo.mjs')) {
  const [clip, dir] = process.argv.slice(2); const a = apoyo(cargar(clip), dir);
  console.log(a.map((x, t) => `${t}:${x.id}${Math.round(x.p)}`).join(' '));
}
