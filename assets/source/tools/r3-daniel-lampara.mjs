// Ronda 3, Daniel con lámpara (MV-101, MV-102, MV-105). Recompone por código celdas de la ronda 2, con ids de paleta, sin generación.
// Entrada: las celdas `daniel_*.png` de la ronda 2 (assets/sprites/daniel/ en el commit de la ronda 2). Salida: sólo las celdas tocadas.
//  MV-101  daniel_caminar_lampara_{n,s}_{0..7}: piernas (filas >= corte) de daniel_caminar_{n,s}_{i}; torso, brazos, cabeza y lámpara se quedan.
//          Corte N 35 (la línea de cintura de la celda de caminar), corte S 33 (debajo de la mano que cuelga de la celda de caminar).
//  MV-105  caminar_lampara_s_{4,5,6}: el cuerpo de arriba es el de la celda k-4 (misma fase de la zancada), así la lente queda siempre en la
//          misma mano; en todas las de lámpara S (y daniel_lampara_s) el W3 de la cara (ojos y nariz) pasa a D3.
//  MV-102  daniel_lampara_e = daniel_reposo_e (cabeza, torso, piernas juntas) + brazo y lámpara de daniel_caminar_lampara_e_2;
//          (la mano que cuelga del reposo en la cadera pasa a D1); daniel_lampara_o = espejo exacto de daniel_lampara_e (columna x -> 31-x).
//  Además: W3 suelto en la cabeza de daniel_caminar_lampara_e_2 -> D3.
// Uso (desde un árbol con node_modules): KIT=<kit> node assets/source/tools/r3-daniel-lampara.mjs --src <carpeta ronda 2> --out <carpeta>
import { Lienzo, leer } from './r2-lib.mjs';
import { mkdirSync } from 'node:fs';
const arg = (k) => process.argv[process.argv.indexOf(k) + 1];
const SRC = arg('--src'), OUT = arg('--out'); mkdirSync(OUT, { recursive: true });
const cargar = (id) => leer(`${SRC}/${id}.png`);
const copia = (l) => { const c = new Lienzo(l.w, l.h); c.d = l.d.slice(); return c; };
const guardar = async (id, l) => { await l.guardar(`${OUT}/${id}.png`); console.log(id.padEnd(28), JSON.stringify(l.cuenta())); };
// Pega las filas >= corte de `abajo` sobre `arriba` (borra antes las filas >= corte de arriba). `conserva(x,y)`: píxeles de `arriba` que sobreviven en esas filas
// cuando `abajo` está transparente en ellos (cola del brazo con la lámpara).
function empalmar(arriba, abajo, corte, conserva = () => false) {
  const r = copia(arriba);
  for (let y = corte; y < r.h; y++) for (let x = 0; x < r.w; x++) { const v = abajo.get(x, y); r.set(x, y, v ?? (conserva(x, y) ? arriba.get(x, y) : null)); }
  return r;
}
const caraAPiel = (l, yMax) => { for (let y = 0; y <= yMax; y++) for (let x = 0; x < l.w; x++) if (l.get(x, y) === 'W3') l.set(x, y, 'D3'); };

// MV-101 N
for (let i = 0; i < 8; i++) await guardar(`daniel_caminar_lampara_n_${i}`, empalmar(await cargar(`daniel_caminar_lampara_n_${i}`), await cargar(`daniel_caminar_n_${i}`), 35));
// MV-101 + MV-105 S
for (let i = 0; i < 8; i++) {
  const arriba = await cargar(`daniel_caminar_lampara_s_${i >= 4 && i <= 6 ? i - 4 : i}`);
  const r = empalmar(arriba, await cargar(`daniel_caminar_s_${i}`), 33, (x, y) => y < 36 && x >= 22);
  caraAPiel(r, 16); await guardar(`daniel_caminar_lampara_s_${i}`, r);
}
{ const r = await cargar('daniel_lampara_s'); caraAPiel(r, 16); await guardar('daniel_lampara_s', r); }
// W3 en la cabeza de la celda E 2
{ const r = await cargar('daniel_caminar_lampara_e_2'); caraAPiel(r, 16); await guardar('daniel_caminar_lampara_e_2', r); }
// MV-102
{
  const base = await cargar('daniel_reposo_e'), lamp = await cargar('daniel_caminar_lampara_e_2');
  const r = copia(base), DX = +(process.env.DX ?? 1), Y0 = +(process.env.Y0 ?? 15), Y1 = +(process.env.Y1 ?? 29), X0 = +(process.env.X0 ?? 15);
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < lamp.w; x++) { const v = lamp.get(x, y), xx = x + DX; if (xx < 0 || xx >= r.w) continue; r.set(xx, y, v === 'W3' && y < 17 ? 'D3' : v); }
  // La mano que cuelga del reposo (D3 en la cadera, filas 29-33) sobra: el brazo cercano ya lleva la lámpara. Pasa al olivo del pantalón.
  for (let y = 29; y <= 33; y++) for (let x = 13; x <= 23; x++) if (r.get(x, y) === 'D3') r.set(x, y, 'D1');
  await guardar('daniel_lampara_e', r);
  const o = new Lienzo(r.w, r.h); for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) o.set(31 - x, y, r.get(x, y));
  await guardar('daniel_lampara_o', o);
}
