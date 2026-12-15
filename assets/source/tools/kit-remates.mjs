// Arreglos del kit v1: remate uniforme en los bloques de muro norte y tapa de muro (vista cenital).
// Uso: KIT=<kit> node assets/source/tools/kit-remates.mjs
import { createRequire } from 'node:module';
const require = createRequire(process.cwd() + '/package.json');
const sharp = require('sharp');
const ROOT = (process.env.KIT ?? process.cwd());
const DIRS = [`${ROOT}/assets/tiles/piso-1`];
const raw = async (p) => sharp(p).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const REMATE = 8; // filas 0-7 de muro_n_liso: 3 claras, 4 medias, 1 línea oscura
const liso = await raw(`${DIRS[0]}/muro_n_liso.png`);
for (const id of ['muro_n_puerta_cerrada', 'muro_n_puerta_abierta', 'muro_n_ventana', 'muro_n_escalera']) {
  const t = await raw(`${DIRS[0]}/${id}.png`);
  liso.data.copy(t.data, 0, 0, REMATE * 64 * 4);
  for (const d of DIRS) await sharp(t.data, { raw: { width: 64, height: 64, channels: 4 } }).png().toFile(`${d}/${id}.png`);
}
// (La tapa de muro `muro_tapa` ya no sale de aquí: se dibuja por código en r2-kit-props.mjs.)
console.log('ok');
