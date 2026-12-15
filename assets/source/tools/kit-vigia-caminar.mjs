// Ciclo de caminar lateral del Vigía (8 celdas 32x64, ancla [16,62]) desde el clip vigia-lado.
// Uso: VIDEO=<carpeta> K2=<carpeta> node assets/source/tools/kit-vigia-caminar.mjs  -> $K2/vigia_caminar_e_*.json (+ copias con margen inferior).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(process.cwd() + '/package.json');
const sharp = require('sharp');
const ROOT = (process.env.KIT ?? process.cwd());
const VIDEO = process.env.VIDEO ?? 'artifacts/video'; // medidas-vigia-lado-v2.json y frames/vigia-lado-v2/ (fuera de git)
const K2 = process.env.K2 ?? 'artifacts/kit/k2';
const m = JSON.parse(readFileSync(`${VIDEO}/medidas-vigia-lado-v2.json`, 'utf8'));
const fr = m.frames.filter((f) => !f.vacio);
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];

// Clip v2 (01a2474b-6f22). Contactos (apertura máx.) en 19, 54 y 91: ciclo de dos pasos = 72 fotogramas (el clip repite cada fotograma 2-3 veces).
// Claves cada 9 fotogramas desde 19; mínimos de apertura (paso) en ~37 y ~73.
const KEYS = [19, 28, 37, 46, 55, 64, 73, 82];
const BRILLO = Number(process.env.BRILLO ?? 1); // ajuste de brillo opcional (1 = sin tocar)
const hFig = Math.max(...fr.map((f) => f.altura)); // 462 px de clip -> 62 px de juego
const s = hFig / 62;
const cx = med(fr.map((f) => f.centroide[0]));
const bottom = med(fr.map((f) => f.caja[3]));
const w = Math.round(32 * s), h = Math.round(64 * s);
const rect = [Math.round(cx - w / 2), Math.round(bottom - 62 * s), w, h];
const PAD = Math.max(0, rect[1] + rect[3] - 480) + 2;
console.log({ hFig, s, cx, bottom, rect, PAD });
console.log('apertura en claves', KEYS.map((k) => `${k}:${m.frames[k].apertura}`).join(' '));

const px = await sharp(`${VIDEO}/frames/vigia-lado-v2/f_0000.png`).extract({ left: 5, top: 100, width: 1, height: 1 }).raw().toBuffer();
const BG = { r: px[0], g: px[1], b: px[2] }; // color liso del fondo (esquina), no copia del borde (estiraría los pies)
mkdirSync(`${K2}/vigia-caminar-src`, { recursive: true });
const salidas = [];
for (let i = 0; i < KEYS.length; i++) {
  const n = `f_${String(KEYS[i]).padStart(4, '0')}.png`;
  await sharp(`${VIDEO}/frames/vigia-lado-v2/${n}`).extend({ bottom: PAD, background: BG }).modulate({ brightness: BRILLO }).toFile(`${K2}/vigia-caminar-src/${n}`);
  salidas.push({ id: `vigia_caminar_e_${i}`, rect, celda: [32, 64], ancla: [16, 62], fondo: { tolerancia: 30 }, _fotograma: KEYS[i] });
}
// Un JSON por celda (misma fuente distinta); pixelize admite una fuente por JSON.
KEYS.forEach((k, i) => {
  const { _fotograma, ...o } = salidas[i];
  writeFileSync(`${K2}/vigia_caminar_e_${i}.json`, JSON.stringify({ fuente: `vigia-caminar-src/f_${String(k).padStart(4, '0')}.png`, salidas: [o] }, null, 2) + '\n');
});
writeFileSync(`${K2}/vigia-caminar.meta.json`, JSON.stringify({ keys: KEYS, rect, escala: s, medidasVigia: { periodoPasoFotogramas: m.periodoFotogramas, zancadaRelativaAltura: m.zancadaRelativaAltura, cicloPx: +(2 * m.zancadaRelativaAltura * 62).toFixed(1) } }, null, 2));
