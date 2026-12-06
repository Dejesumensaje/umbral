// Copia las celdas de Daniel a KIT, reempaqueta el atlas `daniel` y actualiza SÓLO los ids daniel_* del manifiesto (lee, cambia y escribe en la misma ejecución).
import { copyFileSync, readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const KIT = (process.env.KIT ?? process.cwd()), R2 = (process.env.R2 ?? 'artifacts/ronda-2/kit-daniel'), OUT = `${R2}/out`;
const files = readdirSync(OUT).filter((f) => f.startsWith('daniel_') && f.endsWith('.png'));
for (const f of files) copyFileSync(`${OUT}/${f}`, `${KIT}/assets/sprites/daniel/${f}`);
const all = readdirSync(`${KIT}/assets/sprites/daniel`).filter((f) => f.endsWith('.png')).map((f) => f.replace('.png', '')).sort();
const anclas = Object.fromEntries(all.map((id) => [id, [16, 46]])); writeFileSync(`${R2}/anclas.json`, JSON.stringify(anclas, null, 1));
console.log(execFileSync('node', ['scripts/assets/pack-atlas.ts', `${KIT}/assets/sprites/daniel`, 'daniel', '--out', `${KIT}/assets/atlas`, '--anclas', `${R2}/anclas.json`], { encoding: 'utf8' }).trim());
const srcOf = (id) => /^daniel_caminar_lampara_/.test(id) ? 'assets/source/kit/daniel-caminar-lampara.recortes.json (fotogramas de los clips v4 daniel-lampara-{e,s,n}; instante de cada clave en el JSON)'
  : /^daniel_(caminar_|reposo_e$)/.test(id) ? 'assets/source/kit/daniel-caminar.recortes.json (fotogramas de los clips v4 daniel-{lado,frente,espalda}-v2; instante de cada clave en el JSON)'
  : /^daniel_reposo_/.test(id) ? 'assets/source/kit/daniel-vistas-r2.recortes.json (hoja 01a246fd-8739, reescalada)' : 'assets/source/kit/daniel-vistas-lampara-r2.recortes.json (hoja 01a246fd-8739, reescalada)';
const p = `${KIT}/assets/manifest.json`, txt = readFileSync(p, 'utf8'), m = JSON.parse(txt), ind = txt.match(/^\{\n(\s+)/)?.[1].length ?? 2;
const plantilla = m.assets.find((e) => e.id === 'daniel_caminar_e_0');
let nuevos = 0, cambiados = 0; const ids = new Set(m.assets.map((e) => e.id));
for (const e of m.assets) if (/^daniel_/.test(e.id)) { e.source = srcOf(e.id); cambiados++; }
let ultimo = -1; m.assets.forEach((e, i) => { if (/^daniel_/.test(e.id)) ultimo = i; });
const alta = all.filter((id) => !ids.has(id)).map((id) => ({ id, path: `sprites/daniel/${id}.png`, size: [32, 48], author: plantilla.author, license: plantilla.license, placeholder: true, source: srcOf(id) }));
m.assets.splice(ultimo + 1, 0, ...alta); nuevos = alta.length;
writeFileSync(p, JSON.stringify(m, null, ind) + (txt.endsWith('\n') ? '\n' : ''));
console.log('manifiesto: nuevos', nuevos, 'actualizados', cambiados, alta.map((e) => e.id).join(' '));
