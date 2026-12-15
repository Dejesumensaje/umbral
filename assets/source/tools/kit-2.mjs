// Kit v2: Vigía, Sombra, Ana e interactuables. Separa cada figura de su hoja (para que el
// recorte ampliado a la proporción de la celda no pille a la vecina), y escribe un JSON de
// recortes por figura más las paletas por familia. Uso: KIT=<kit> SRC=<hojas> TMP=<carpeta> node assets/source/tools/kit-2.mjs
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const require = createRequire(process.cwd() + '/package.json');
const sharp = require('sharp');
const ROOT = (process.env.KIT ?? process.cwd());
const SRC = process.env.SRC ?? 'artifacts/fal/kit-2'; // hojas generadas (rama fuentes/R-03-generacion)
const TMP = process.env.TMP ?? 'artifacts/kit/k2';
mkdirSync(TMP, { recursive: true });
const w = (p, o) => writeFileSync(p, JSON.stringify(o, null, 2) + '\n');

// --- paletas por familia -------------------------------------------------------------
const pal = JSON.parse(readFileSync(`${ROOT}/assets/palette.json`, 'utf8'));
const reservados = new Set(['W4', 'R2', 'G2', 'S1', 'S2', 'A1']);
const usable = pal.colores.filter((c) => c.uso === 'asset');
const sub = (nombre, nota, filtro) => { const p = `${TMP}/paleta-${nombre}.json`; w(p, { ...pal, nota, colores: usable.filter(filtro) }); return p; };
const PAL = {
  base: sub('base', 'Sin colores reservados.', (c) => !reservados.has(c.id)),
  vigia: sub('vigia', 'Sin reservados, más R1 y R2 para la ranura (peligro).', (c) => !reservados.has(c.id) || c.id === 'R2'),
  sombra: sub('sombra', 'Sólo el contorno N0 y los dos violetas de la Sombra (con N1 el cuerpo caía en azul marino).', (c) => ['N0', 'S1', 'S2'].includes(c.id)),
  salida: sub('salida', 'Sin reservados, más G2 para el pictograma de salida.', (c) => !reservados.has(c.id) || c.id === 'G2'),
};

// --- componentes ---------------------------------------------------------------------
async function componentes(file, minArea = 3000, tol = 60) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const bg = [data[0], data[1], data[2]];
  const esFondo = (p) => Math.abs(data[p * 4] - bg[0]) < tol && Math.abs(data[p * 4 + 1] - bg[1]) < tol && Math.abs(data[p * 4 + 2] - bg[2]) < tol;
  const lab = new Int32Array(W * H);
  const comps = [];
  const pila = [];
  for (let s = 0; s < W * H; s++) {
    if (lab[s] || esFondo(s)) continue;
    const id = comps.length + 1; let x0 = W, y0 = H, x1 = 0, y1 = 0, area = 0;
    pila.push(s); lab[s] = id;
    while (pila.length) {
      const p = pila.pop(); const x = p % W, y = (p / W) | 0; area++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const q of [p - 1, p + 1, p - W, p + W]) {
        if (q < 0 || q >= W * H || lab[q]) continue;
        if ((q === p - 1 && x === 0) || (q === p + 1 && x === W - 1)) continue;
        if (esFondo(q)) continue;
        lab[q] = id; pila.push(q);
      }
    }
    comps.push({ id, x0, y0, x1, y1, area });
  }
  const grandes = comps.filter((c) => c.area >= minArea);
  // Los fragmentos pequeños se suman a la figura cuya caja (ampliada) contiene su centro.
  const dueño = new Int32Array(comps.length + 1);
  for (const g of grandes) dueño[g.id] = g.id;
  for (const c of comps) {
    if (c.area >= minArea) continue;
    const cx = (c.x0 + c.x1) / 2, cy = (c.y0 + c.y1) / 2;
    const g = grandes.find((g) => cx >= g.x0 - 24 && cx <= g.x1 + 24 && cy >= g.y0 - 24 && cy <= g.y1 + 24);
    if (g) dueño[c.id] = g.id;
  }
  return { data, W, H, lab, dueño, grandes };
}

// Escribe una hoja sólo con las figuras indicadas (el resto, magenta) y devuelve su caja conjunta.
async function aislar({ data, W, H, lab, dueño }, ids, salida) {
  const out = Buffer.alloc(W * H * 4);
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let p = 0; p < W * H; p++) {
    const o = dueño[lab[p]];
    if (lab[p] && ids.includes(o)) {
      data.copy(out, p * 4, p * 4, p * 4 + 4);
      const x = p % W, y = (p / W) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    } else { out[p * 4] = 255; out[p * 4 + 1] = 0; out[p * 4 + 2] = 255; out[p * 4 + 3] = 255; }
  }
  await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 3 }).toFile(salida);
  return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

const enOrden = (cs) => { // orden de lectura: filas por banda vertical, luego x
  const s = [...cs].sort((a, b) => a.y0 - b.y0); const filas = [];
  for (const c of s) { const f = filas.find((f) => c.y0 < f.y1 - (f.y1 - f.y0) * 0.5); if (f) { f.cs.push(c); f.y1 = Math.max(f.y1, c.y1); } else filas.push({ y0: c.y0, y1: c.y1, cs: [c] }); }
  return filas.flatMap((f) => f.cs.sort((a, b) => a.x0 - b.x0));
};

const registro = [];
// Escala común: `pxPorPixel` píxeles de la hoja por píxel de juego; el rect toma la proporción de la celda.
function recorte(id, caja, celda, ancla, pxPorPixel, fuente, paleta, extra = {}) {
  const rw = celda[0] * pxPorPixel, rh = celda[1] * pxPorPixel;
  const cx = (caja.x0 + caja.x1) / 2;
  const margenBase = (celda[1] - ancla[1]) * pxPorPixel; // filas libres bajo el ancla
  const rect = [Math.round(cx - rw / 2), Math.round(caja.y1 + margenBase - rh), Math.round(rw), Math.round(rh)];
  w(`${TMP}/${id}.json`, { fuente: `../../fal/kit-2/${fuente}`, salidas: [{ id, rect, celda, ancla, fondo: 'magenta', ...extra }] });
  registro.push({ id, celda, ancla, paleta, hoja: fuente.replace(/-c\d+|-g\d+/, ''), caja: [caja.x0, caja.y0, caja.w, caja.h], escala: Number(pxPorPixel.toFixed(2)) });
}

// --- Vigía: 32×64, figura de 62 px ------------------------------------------------------
{
  const c = await componentes(`${SRC}/vigia.png`);
  const figs = enOrden(c.grandes);
  const nombres = ['vigia_reposo_s', 'vigia_reposo_n', 'vigia_reposo_e', 'vigia_paso_e_0', 'vigia_paso_e_1', 'vigia_alerta_s'];
  const cajas = [];
  for (let i = 0; i < figs.length; i++) cajas.push(await aislar(c, [figs[i].id], `${SRC}/vigia-c${i}.png`));
  const escala = Math.max(...cajas.map((b) => b.h)) / 62;
  cajas.forEach((b, i) => recorte(nombres[i], b, [32, 64], [16, 62], escala, `vigia-c${i}.png`, 'vigia'));
}
// --- Sombra: 48×32, la pose más ancha ocupa 46 px ----------------------------------------
{
  const c = await componentes(`${SRC}/sombra.png`);
  const figs = enOrden(c.grandes);
  const nombres = ['sombra_reposo', 'sombra_reptar_0', 'sombra_reptar_1', 'sombra_reptar_2', null, 'sombra_embestida', 'sombra_retroceso', 'sombra_frente'];
  const cajas = [];
  for (let i = 0; i < figs.length; i++) cajas.push(await aislar(c, [figs[i].id], `${SRC}/sombra-c${i}.png`));
  const usadas = cajas.filter((_, i) => nombres[i]);
  const escala = Math.max(Math.max(...usadas.map((b) => b.w)) / 46, Math.max(...usadas.map((b) => b.h)) / 28);
  cajas.forEach((b, i) => nombres[i] && recorte(nombres[i], b, [48, 32], [24, 30], escala, `sombra-c${i}.png`, 'sombra'));
}
// --- Ana: 32×48, figura de 44 px ---------------------------------------------------------
{
  const c = await componentes(`${SRC}/ana.png`);
  const figs = enOrden(c.grandes);
  const nombres = ['ana_espalda', 'ana_espalda_gira', 'ana_perfil_e', 'ana_frente_cabizbaja'];
  const cajas = [];
  for (let i = 0; i < figs.length; i++) cajas.push(await aislar(c, [figs[i].id], `${SRC}/ana-c${i}.png`));
  const escala = Math.max(...cajas.map((b) => b.h)) / 44;
  cajas.forEach((b, i) => recorte(nombres[i], b, [32, 48], [16, 46], escala, `ana-c${i}.png`, 'base'));
}
// --- Interactuables: cada uno ajustado a su celda (1 px de margen) -------------------------
{
  const c = await componentes(`${SRC}/interactuables.png`, 3000);
  const en = (x, y) => c.grandes.filter((g) => g.x0 <= x && g.x1 >= x && g.y0 <= y && g.y1 >= y).map((g) => g.id);
  const dentro = (x0, y0, x1, y1) => c.grandes.filter((g) => g.x0 >= x0 && g.x1 <= x1 && g.y0 >= y0 && g.y1 <= y1).map((g) => g.id);
  // [id, selector de componentes, celda, paleta]
  const items = [
    ['llave', en(200, 280), [16, 16], 'base'],
    ['linterna', en(630, 290), [16, 16], 'base'],
    ['nota', en(1050, 280), [16, 16], 'base'],
    ['nota_leida', en(1470, 270), [16, 16], 'base'],
    ['tabla', en(2100, 1410), [32, 16], 'base'],
    ['extintor', en(210, 840), [16, 32], 'base'],
    ['extintor_vacio', en(600, 870), [32, 16], 'base'],
    ['tablon', en(1110, 840), [48, 32], 'base'],
    ['luz_emergencia', en(1530, 840), [16, 24], 'base'],
    ['senal_salida', en(1900, 840), [32, 16], 'salida'],
    ['senal_salida_cerrada', en(2320, 840), [32, 16], 'salida'],
    ['marca_tiza', dentro(180, 1240, 660, 1540), [32, 20], 'base'],
    ['punto_seguro', dentro(820, 1220, 1290, 1560), [32, 24], 'base'],
    ['farol', en(1565, 1390), [16, 24], 'base'],
  ];
  let g = 0;
  for (const [id, ids, celda, paleta] of items) {
    if (!ids.length) { console.log('SIN COMPONENTE', id); continue; }
    const f = `interactuables-g${g++}.png`;
    const b = await aislar(c, ids, `${SRC}/${f}`);
    const escala = Math.max(b.w / (celda[0] - 2), b.h / (celda[1] - 2));
    recorte(id, b, celda, [celda[0] >> 1, celda[1] - 1], escala, f, paleta);
  }
}
w(`${ROOT}/assets/source/kit/kit-2.procedencia.json`, {
  nota: 'Procedencia del kit v2 (amenazas, Ana e interactuables). Hojas de luz plana en el almacenamiento del generador: vigia 01a24725-0ed1, sombra 01a24725-0e82, ana 01a24725-0e39, interactuables 01a24725-0e7d. Generado con assets/source/tools/kit-2.mjs; `caja` es [x, y, ancho, alto] de la figura en la hoja de 2528×1696 y `escala` los píxeles de hoja por píxel de juego.',
  paletas: { base: 'sin reservados', vigia: 'sin reservados + R2', sombra: 'N0, S1, S2', salida: 'sin reservados + G2' },
  salidas: registro,
});
console.log(registro.map((r) => `${r.id} ${r.celda.join('x')} esc=${r.escala} pal=${r.paleta}`).join('\n'));
