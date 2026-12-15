// Ronda 2: instala las piezas rehechas en KIT, reempaqueta kit-piso-1 y amenazas (anclas tomadas del atlas vigente).
// Uso: KIT=<kit> TMP=<carpeta> node assets/source/tools/r2-instalar.mjs (desde un árbol con node_modules)
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { KIT, TMP } from './r2-lib.mjs';
const DEST = { cajas: 'sprites/props/piso-1', fregona: 'sprites/props/piso-1', muro_tapa: 'tiles/piso-1', columna: 'tiles/piso-1', suelo_moqueta: 'tiles/piso-1', suelo_madera: 'tiles/piso-1', sombra_retroceso: 'sprites/sombra' };
for (const [id, d] of Object.entries(DEST)) copyFileSync(`${TMP}/nuevo/${id}.png`, `${KIT}/assets/${d}/${id}.png`);
const ATLAS = { 'kit-piso-1': ['tiles/piso-1', 'sprites/props/piso-1'], amenazas: ['sprites/vigia', 'sprites/sombra', 'sprites/ana'] };
for (const [nombre, dirs] of Object.entries(ATLAS)) {
  const previo = JSON.parse(readFileSync(`${KIT}/assets/atlas/${nombre}.json`, 'utf8')).frames;
  const pack = `${TMP}/pack/${nombre}`; rmSync(pack, { recursive: true, force: true }); mkdirSync(pack, { recursive: true });
  const ids = [];
  for (const d of dirs) for (const f of readdirSync(`${KIT}/assets/${d}`).filter((f) => f.endsWith('.png'))) { copyFileSync(`${KIT}/assets/${d}/${f}`, `${pack}/${f}`); ids.push(f.replace('.png', '')); }
  const faltan = Object.keys(previo).filter((k) => !ids.includes(k)), sobran = ids.filter((k) => !previo[k]);
  if (faltan.length || sobran.length) throw new Error(`${nombre}: el conjunto de frames cambiaría (faltan ${faltan}, sobran ${sobran})`);
  const anclas = {}; for (const [k, f] of Object.entries(previo)) if (f.anchor) anclas[k] = [Math.round(f.anchor.x * f.sourceSize.w), Math.round(f.anchor.y * f.sourceSize.h)];
  writeFileSync(`${TMP}/pack/${nombre}.anclas.json`, JSON.stringify(anclas, null, 2));
  console.log(execFileSync('node', ['scripts/assets/pack-atlas.ts', pack, nombre, '--out', `${KIT}/assets/atlas`, '--anclas', `${TMP}/pack/${nombre}.anclas.json`], { encoding: 'utf8' }).trim());
}
