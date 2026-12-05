// Arreglos del kit v1: remate uniforme en los bloques de muro norte y tapa de muro (vista cenital).
// Uso: node artifacts/tools/kit-remates.mjs
import { createRequire } from 'node:module';
const require = createRequire('/Users/dejesumensaje/Developer/umbral-render/package.json');
const sharp = require('sharp');
const ROOT = '/Users/dejesumensaje/Developer/umbral';
const DIRS = [`${ROOT}/assets/tiles/piso-1`, `${ROOT}/artifacts/kit/pack/piso-1`];
const raw = async (p) => sharp(p).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const REMATE = 8; // filas 0-7 de muro_n_liso: 3 claras, 4 medias, 1 línea oscura
const liso = await raw(`${DIRS[0]}/muro_n_liso.png`);
for (const id of ['muro_n_puerta_cerrada', 'muro_n_puerta_abierta', 'muro_n_ventana', 'muro_n_escalera']) {
  const t = await raw(`${DIRS[0]}/${id}.png`);
  liso.data.copy(t.data, 0, 0, REMATE * 64 * 4);
  for (const d of DIRS) await sharp(t.data, { raw: { width: 64, height: 64, channels: 4 } }).png().toFile(`${d}/${id}.png`);
}
// Tapa: textura de las filas medias del remate (3-6), repetida con desfase para que no haga bandas.
const tapa = Buffer.alloc(32 * 32 * 4);
for (let y = 0; y < 32; y++) {
  const fila = 3 + (y % 4);
  const desfase = (Math.floor(y / 4) * 13) % 64;
  for (let x = 0; x < 32; x++) {
    const sx = (x + desfase) % 64;
    liso.data.copy(tapa, (y * 32 + x) * 4, (fila * 64 + sx) * 4, (fila * 64 + sx) * 4 + 4);
  }
}
for (const d of DIRS) await sharp(tapa, { raw: { width: 32, height: 32, channels: 4 } }).png().toFile(`${d}/muro_tapa.png`);
console.log('ok');
