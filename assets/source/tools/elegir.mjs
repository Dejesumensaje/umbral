// Elige las 8 claves de un ciclo por posición del pie de apoyo (lineal), no por tiempo.
// node elegir.mjs clip dir  -> imprime y escribe seleccion-<clip>.json
import { cargar, apoyo, retro } from './apoyo.mjs';
import { writeFileSync } from 'node:fs';
const OUT = (process.env.R2 ?? 'artifacts/ronda-2/kit-daniel');
export function elegir(clip, dir, ini = 10, minL = +(process.env.MINL||7)) {
  const fr = cargar(clip), ap = apoyo(fr, dir), rs = retro[dir];
  // segmentos: un pie de apoyo cada uno
  const seg = []; let a = ini;
  for (let t = ini + 1; t <= 107; t++) {
    const fin = t === 107 || (dir === 'e' ? (ap[t].p - ap[t - 1].p) * rs < -25 : ap[t].id !== ap[t - 1].id);
    if (fin) { seg.push([a, t - 1]); a = t; }
  }
  const ventanas = seg.map(([a, b]) => { if (dir === 's') { let pk = a; for (let t = a; t <= b; t++) if (ap[t].p > ap[pk].p) pk = t; a = pk; } return [a, b]; }).filter(([a, b]) => b - a + 1 >= minL);
  // DP de 4 claves crecientes
  const cuatro = ([a, b]) => {
    const ts = []; for (let t = a; t <= b; t++) ts.push(t);
    const L = ts.length, n = L, mx = (L - 1) / 2, my = ts.reduce((s, t) => s + ap[t].p, 0) / n;
    const m = ts.reduce((s, t, i) => s + (i - mx) * (ap[t].p - my), 0) / ts.reduce((s, t, i) => s + (i - mx) ** 2, 0);
    const c = my - m * mx; const obj = [0, 1, 2, 3].map((j) => c + m * (j * L / 4));
    // programación dinámica
    const cost = (j, i) => Math.abs(ap[ts[i]].p - obj[j]) + 0.3 * Math.abs(i - j * L / 4);
    const best = [ts.map((_, i) => ({ c: cost(0, i), prev: -1 }))];
    for (let j = 1; j < 4; j++) best.push(ts.map((_, i) => { let r = { c: Infinity, prev: -1 }; for (let k = 0; k < i; k++) { const v = best[j - 1][k].c + cost(j, i); if (v < r.c) r = { c: v, prev: k }; } return r; }));
    let i = best[3].reduce((bi, x, k, arr) => (x.c < arr[bi].c ? k : bi), 0); const idx = [i];
    for (let j = 3; j > 0; j--) { i = best[j][i].prev; idx.unshift(i); }
    return { claves: idx.map((k) => ts[k]), paso: Math.abs(m) * L / 4, L };
  };
  let mejor = null;
  for (let i = 0; i + 1 < ventanas.length; i++) {
    const [A, B] = [ventanas[i], ventanas[i + 1]];
    if ((dir !== "e" && ap[B[0]].id === ap[A[0]].id) || B[0] - A[1] > (dir === "s" ? 8 : 4)) continue;
    const ca = cuatro(A), cb = cuatro(B), cel = [...ca.claves, ...cb.claves];
    const ps = cel.map((t) => ap[t].p);
    const dif = []; for (let k = 0; k < 7; k++) if (k !== 3) dif.push((ps[k + 1] - ps[k]) * rs); // retroceso positivo
    const med = dif.reduce((s, x) => s + x, 0) / dif.length;
    const dev = Math.sqrt(dif.reduce((s, x) => s + (x - med) ** 2, 0) / dif.length);
    const score = dev + 0.5 * Math.abs(ca.paso - cb.paso) + (med <= 0 ? 99 : 0);
    if (!mejor || score < mejor.score) mejor = { score, ventanas: [A, B], cel, ps, dif, med, dev };
  }
  return { clip, dir, ...mejor };
}
if (process.argv[1].endsWith('/elegir.mjs')) {
  const [clip, dir] = process.argv.slice(2);
  const r = elegir(clip, dir);
  console.log(clip, 'ventanas', JSON.stringify(r.ventanas), 'celdas', r.cel.join(','), 'p', r.ps.map(Math.round).join(','), 'dif', r.dif.map((x) => x.toFixed(1)).join(','), 'dev', r.dev.toFixed(1));
  writeFileSync(`${OUT}/seleccion-${clip}.json`, JSON.stringify(r));
}
