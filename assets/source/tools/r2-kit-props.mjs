// Ronda 2, R-03: piezas dibujadas por código (ids de paleta, píxel a píxel).
// cajas, fregona (ES-1, ES-5), muro_tapa (ES-8), columna (ES-7), suelo_moqueta, suelo_madera (ES-9), sombra_retroceso (ES-2).
// Uso: KIT=<kit> TMP=<carpeta> node assets/source/tools/r2-kit-props.mjs  -> $TMP/nuevo/*.png (determinista)
import { Lienzo, TMP, azar } from './r2-lib.mjs';
const OUT = `${TMP}/nuevo`;
const res = {};

// ---------- muro_tapa 32×32: 2×2 bloques de 16 px. Sin orientación: el motor pone la línea N0 donde la tapa toca suelo.
{
  const l = new Lienzo(32, 32);
  for (const [bx, by] of [[0, 0], [16, 0], [0, 16], [16, 16]]) {
    l.rect(bx, by, 16, 16, 'C3');
    l.hline(bx, by, 15, 'C4'); l.vline(bx, by, 15, 'C4');          // bisel a la luz
    l.hline(bx + 1, by + 14, 14, 'N6'); l.vline(bx + 14, by + 1, 14, 'N6'); // canto en sombra
    l.hline(bx, by + 15, 16, 'N2'); l.vline(bx + 15, by, 16, 'N2');  // junta
  }
  // Desgaste mínimo (misma rampa): desconchones en bloques alternos.
  for (const [x, y, id] of [[5, 4, 'N6'], [6, 4, 'N6'], [6, 5, 'N6'], [22, 9, 'C4'], [23, 9, 'C4'], [9, 24, 'C4'], [10, 25, 'N6'], [25, 21, 'N6'], [26, 21, 'N6'], [26, 22, 'N6'], [1, 13, 'N6'], [29, 1, 'N6']]) l.set(x, y, id);
  res.muro_tapa = l;
}

// ---------- columna 32×64: tapa (filas 0-25) + cara (26-62) + contacto (63).
{
  const l = new Lienzo(32, 64);
  // Tapa
  l.rect(0, 0, 32, 26, 'C3');
  l.hline(1, 1, 30, 'C4'); l.vline(1, 1, 24, 'C4');
  l.hline(2, 24, 29, 'N6'); l.vline(30, 2, 23, 'N6');
  // junta de bloque en cruz, como el remate (bloques de 16)
  l.vline(15, 2, 22, 'N6'); l.hline(2, 12, 28, 'N6'); l.vline(16, 2, 22, 'C4'); l.hline(2, 13, 28, 'C4');
  l.set(16, 13, 'C3'); l.set(15, 12, 'N6');
  for (const [x, y] of [[6, 6], [7, 6], [23, 18], [24, 18], [24, 19], [9, 20]]) l.set(x, y, 'N6');
  l.marco(0, 0, 32, 26, 'N0');
  // Cara
  l.rect(0, 26, 32, 37, 'C1');
  l.hline(1, 26, 30, 'N4');                 // sombra del vuelo de la tapa
  l.hline(1, 27, 30, 'N5');
  l.rect(1, 28, 2, 35, 'N6');               // arista a la luz
  l.rect(26, 28, 5, 35, 'N5');              // banda en sombra
  l.hline(3, 44, 23, 'N5');                 // junta de encofrado
  l.hline(3, 45, 23, 'N6');
  // desgaste en el zócalo
  l.hline(1, 61, 30, 'N5'); l.hline(1, 62, 30, 'N4');
  for (const [x, y, id] of [[5, 60, 'N5'], [6, 60, 'N5'], [7, 59, 'N5'], [18, 60, 'N5'], [19, 60, 'N5'], [22, 59, 'N4'], [22, 60, 'N4'], [23, 60, 'N4'], [27, 60, 'N4'], [28, 59, 'N4'], [28, 60, 'N4'],
    [9, 33, 'N5'], [10, 33, 'N5'], [10, 34, 'N5'], [19, 51, 'N5'], [20, 51, 'N5'], [20, 52, 'N5'], [21, 52, 'N5'], [13, 38, 'N6'], [14, 38, 'N6']]) l.set(x, y, id);
  l.vline(0, 26, 38, 'N0'); l.vline(31, 26, 38, 'N0'); l.hline(0, 63, 32, 'N0');
  res.columna = l;
}

// ---------- suelo_moqueta 64×64: trama K1/N3 de periodo 4, hilos gastados N4 y motas N2.
{
  const l = new Lienzo(64, 64); const r = azar(7);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const u = x & 3, v = y & 3;
    // bucle de pelo: guion horizontal de 2 px y, medio periodo después, guion vertical de 2 px
    const oscuro = (v === 0 && u < 2) || (u === 3 && (v === 2 || v === 3));
    l.set(x, y, oscuro ? 'N3' : 'K1');
  }
  // Desgaste: calvas pequeñas donde la trama se aclara (N4) y motas hundidas (N2). Envuelve en los bordes.
  for (let i = 0; i < 7; i++) {
    const cx = Math.floor(r() * 64), cy = Math.floor(r() * 64), rx = 3 + Math.floor(r() * 4), ry = 2 + Math.floor(r() * 2);
    for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++) {
      if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) > 1) continue;
      const x = (cx + dx + 64) & 63, y = (cy + dy + 64) & 63;
      if (l.get(x, y) === 'N3') l.set(x, y, 'K1'); else if (((x + y) & 3) === 1 && r() < 0.6) l.set(x, y, 'N4');
    }
  }
  for (let i = 0; i < 10; i++) { const x = Math.floor(r() * 64), y = Math.floor(r() * 64); l.set(x, y, 'N2'); }
  res.suelo_moqueta = l;
}

// ---------- suelo_madera 64×64: 5 tablas horizontales anchas (13/12 px); base M2 (alguna M3), veta larga M1/M3/M4, juntas D4, testas N1.
// Tablas anchas y pocas testas: con tablas de 8 px y testa en cada fila se leía como ladrillo.
{
  const l = new Lienzo(64, 64); const r = azar(23);
  const altos = [13, 12, 13, 13, 13];
  const bases = ['M2', 'M3', 'M2', 'M2', 'M3'];
  const testas = [[22], [], [51], [9], []];
  let y0 = 0;
  for (let t = 0; t < 5; t++) {
    const h = altos[t], base = bases[t], luz = base === 'M2' ? 'M3' : 'M4';
    l.rect(0, y0, 64, h - 1, base);
    l.hline(0, y0 + h - 1, 64, 'D4');                      // junta entre tablas
    const veta = (id, n, min, var_) => { for (let i = 0; i < n; i++) { const y = y0 + 1 + Math.floor(r() * (h - 3)), x = Math.floor(r() * 64), len = min + Math.floor(r() * var_); for (let k = 0; k < len; k++) l.set((x + k) & 63, y, id); } };
    veta('M1', 4, 14, 26); veta(luz, 3, 12, 20); if (base === 'M3') veta('M2', 2, 16, 20);
    l.hline(0, y0 + h - 2, 64, 'M1');                      // canto en sombra
    for (const x of testas[t]) { l.vline(x, y0, h - 1, 'N1'); l.vline((x + 63) & 63, y0, h - 1, 'M1'); }
    y0 += h;
  }
  res.suelo_madera = l;
}

// ---------- cajas 34×44 (ancla 17,42): dos cajas de cartón apiladas, ¾ ortogonal.
{
  const l = new Lienzo(34, 44);
  const caja = (x, yTapa, w, hTapa, hCara, etiqueta) => {
    l.rect(x, yTapa, w, hTapa, 'M5');                                   // tapa
    l.hline(x, yTapa + hTapa - 1, w, 'M4');
    const cxm = x + Math.floor(w / 2);
    l.hline(x, yTapa + Math.floor(hTapa / 2) - 1, w, 'W1');             // unión de solapas
    l.rect(cxm - 1, yTapa, 3, hTapa, 'D6');                             // cinta
    const yc = yTapa + hTapa;
    l.rect(x, yc, w, hCara, 'M4');                                      // cara frontal
    l.hline(x, yc, w, 'W1');                                            // sombra bajo el canto de la tapa
    l.rect(cxm - 1, yc, 3, 4, 'D6');                                    // la cinta baja por la cara
    l.vline(x + w - 1, yc + 1, hCara - 1, 'W1'); l.vline(x + w - 2, yc + 1, hCara - 1, 'D6'); // lado en sombra
    l.vline(x, yc + 1, hCara - 1, 'M5');                                // arista a la luz
    l.hline(x, yc + hCara - 1, w, 'D6');
    if (etiqueta) { const [ex, ey] = etiqueta; l.rect(x + ex, yc + ey, 6, 4, 'C3'); l.hline(x + ex + 1, yc + ey + 1, 3, 'D6'); l.hline(x + ex + 1, yc + ey + 2, 4, 'D6'); }
    l.marco(x - 1, yTapa - 1, w + 2, hTapa + hCara + 2, 'N0');
  };
  caja(3, 21, 28, 8, 13, [18, 5]);       // abajo: x 3..30, tapa 21..28, cara 29..41, contorno hasta 42
  caja(6, 3, 21, 7, 16, null);           // arriba: x 6..26, tapa 3..9, cara 10..25, base sobre la tapa de abajo
  // golpe en una esquina de la de arriba y arruga en la de abajo (misma rampa)
  for (const [x, y, id] of [[9, 18, 'D6'], [10, 18, 'D6'], [10, 19, 'D6'], [11, 19, 'D6'], [8, 35, 'D6'], [9, 35, 'D6'], [9, 36, 'D6'], [10, 37, 'D6'], [11, 37, 'D6']]) l.set(x, y, id);
  res.cajas = l;
}

// ---------- fregona 36×46 (ancla 18,44): cubo escurridor gris + fregona apoyada, ¾ ortogonal.
{
  const l = new Lienzo(36, 46);
  // Fregona: mango vertical de madera y mocho en el suelo.
  l.rect(6, 2, 2, 32, 'M4'); l.vline(7, 2, 32, 'W1'); l.hline(6, 2, 2, 'M5');
  l.marco(5, 1, 4, 34, 'N0');
  // casquillo
  l.rect(5, 33, 4, 3, 'N5'); l.hline(5, 33, 4, 'N6'); l.marco(4, 32, 6, 5, 'N0');
  // mocho: mechones de algodón de largo desigual, abiertos sobre el suelo
  const largo = [5, 7, 6, 7, 7, 6, 7, 7, 6, 7, 5];
  largo.forEach((h, i) => { const x = 1 + i; l.vline(x, 37, h, i % 3 === 1 ? 'N6' : i % 3 === 2 ? 'C3' : 'N7'); });
  l.hline(3, 37, 7, 'N6');
  { const add = []; for (let y = 36; y < 46; y++) for (let x = 0; x < 13; x++) if (!l.get(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const v = l.get(x + a, y + b); return v && v !== 'N0' && y + b >= 37; })) add.push([x, y]); for (const [x, y] of add) l.set(x, y, 'N0'); }
  // Cubo: boca rectangular (aro C1/N6, interior N3) y una cara frontal.
  const bx = 15, bw = 19;
  l.rect(bx, 24, bw, 8, 'C1'); l.hline(bx, 24, bw, 'N6'); l.vline(bx, 24, 8, 'N6');
  l.rect(bx + 2, 26, bw - 4, 5, 'N3'); l.hline(bx + 2, 26, bw - 4, 'N2'); l.hline(bx + 4, 29, 5, 'N4'); l.hline(bx + 10, 28, 3, 'N4'); // agua sucia
  l.rect(bx, 32, bw, 10, 'C1'); l.hline(bx, 32, bw, 'N5');
  l.rect(bx + bw - 4, 33, 4, 9, 'N5'); l.vline(bx, 33, 9, 'N6');
  l.hline(bx + 1, 36, bw - 5, 'N6'); l.hline(bx + 1, 37, bw - 5, 'N5');   // nervio
  l.hline(bx, 41, bw, 'N4');
  l.marco(bx - 1, 23, bw + 2, 20, 'N0');
  // ruedas
  for (const x of [bx + 1, bx + bw - 4]) { l.rect(x, 43, 3, 2, 'N2'); l.hline(x, 45, 3, 'N0'); l.vline(x - 1, 43, 2, 'N0'); l.vline(x + 3, 43, 2, 'N0'); }
  // escurridor: caja al fondo a la derecha, con palanca
  l.rect(bx + 10, 18, 8, 6, 'C1'); l.rect(bx + 10, 18, 8, 2, 'N6'); l.rect(bx + 10, 21, 8, 1, 'N5'); l.vline(bx + 17, 20, 4, 'N5');
  l.marco(bx + 9, 17, 10, 7, 'N0');
  l.rect(bx + 15, 9, 2, 8, 'N5'); l.vline(bx + 15, 9, 8, 'N6'); l.marco(bx + 14, 8, 4, 10, 'N0');
  l.rect(bx + 14, 6, 4, 2, 'N4'); l.marco(bx + 13, 5, 6, 4, 'N0');
  res.fregona = l;
}

// ---------- sombra_retroceso 48×32: masa a la derecha y lóbulos redondos que se recogen (2.ª pose de la hoja).
{
  const l = new Lienzo(48, 32);
  // metabolas: [cx, cy, rx, ry]
  const B = [[30, 16, 12, 7.5], [36, 14, 8, 6.5], [22, 18, 9, 6], [14, 20, 6, 4.2], [8, 21, 4.6, 3.6], [17, 13.5, 4.5, 3.4], [11.5, 12.5, 3, 2.5], [24, 23, 6, 3.5], [33, 22, 6, 3.6]];
  const dentro = (x, y) => B.some(([cx, cy, rx, ry]) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 48; x++) if (dentro(x, y)) l.set(x, y, 'S1');
  // sin píxeles sueltos ni puntas: quita todo píxel con un solo vecino relleno
  for (let p = 0; p < 2; p++) for (let y = 0; y < 32; y++) for (let x = 0; x < 48; x++) if (l.get(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => l.get(x + a, y + b)).length <= 1) l.set(x, y, null);
  // borde interior S2
  const borde = []; for (let y = 0; y < 32; y++) for (let x = 0; x < 48; x++) if (l.get(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !l.get(x + a, y + b))) borde.push([x, y]);
  for (const [x, y] of borde) l.set(x, y, 'S2');
  // pliegues interiores cortos (como el resto de poses)
  for (const [x, y, n] of [[26, 12, 5], [18, 17, 3], [31, 20, 4], [12, 20, 2]]) l.hline(x, y, n, 'S2');
  l.contorno('N0');
  res.sombra_retroceso = l;
}

for (const [id, l] of Object.entries(res)) { await l.guardar(`${OUT}/${id}.png`); console.log(id, `${l.w}x${l.h}`, JSON.stringify(l.cuenta())); }
