// Ronda 3: instala las celdas de Daniel y la columna rehechas y reempaqueta los atlas `daniel` y `kit-piso-1` (anclas tomadas del atlas vigente).
// Uso (desde un árbol con node_modules y scripts/assets/): KIT=<kit> TMP=<carpeta> node assets/source/tools/r3-instalar.mjs --daniel <carpeta con daniel_*.png> --columna <columna.png>
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { KIT, TMP } from './r2-lib.mjs';
const arg = (k) => process.argv[process.argv.indexOf(k) + 1];
for (const f of readdirSync(arg('--daniel')).filter((f) => /^daniel_.*\.png$/.test(f))) copyFileSync(`${arg('--daniel')}/${f}`, `${KIT}/assets/sprites/daniel/${f}`);
copyFileSync(arg('--columna'), `${KIT}/assets/tiles/piso-1/columna.png`);
const ATLAS = { daniel: ['sprites/daniel'], 'kit-piso-1': ['tiles/piso-1', 'sprites/props/piso-1'] };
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
