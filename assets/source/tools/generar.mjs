// Mosaico de fotogramas elegidos + JSON de recortes de Daniel (ronda 2). Uso: KIT=<kit> R2=<carpeta> node assets/source/tools/generar.mjs (desde un árbol con node_modules)
import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'node:fs';
import { mask } from './pies.mjs';
import { cargar, deriva } from './apoyo.mjs';
const R2 = (process.env.R2 ?? 'artifacts/ronda-2/kit-daniel');
const KITSRC = `${process.env.KIT ?? process.cwd()}/assets/source/kit`;
const SETS = [
  { clip: 'daniel-lado-v2', dir: 'e', id: 'daniel_caminar_e', g: 'v2', lamp: false },
  { clip: 'daniel-frente-v2', dir: 's', id: 'daniel_caminar_s', g: 'v2', lamp: false },
  { clip: 'daniel-espalda-v2', dir: 'n', id: 'daniel_caminar_n', g: 'v2', lamp: false },
  { clip: 'daniel-lampara-e', dir: 'e', id: 'daniel_caminar_lampara_e', g: 'lamp', lamp: true },
  { clip: 'daniel-lampara-s', dir: 's', id: 'daniel_caminar_lampara_s', g: 'lamp', lamp: true },
  { clip: 'daniel-lampara-n', dir: 'n', id: 'daniel_caminar_lampara_n', g: 'lamp', lamp: true },
];
const REPOSO = { clip: 'daniel-lado-v2', frame: Number(process.env.REPOSO || 28), id: 'daniel_reposo_e', g: 'v2' };
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const P = 150, TW = 832 + 2 * P, TH = 480 + 2 * P, COLS = 7;
const tareas = [];
for (const S of SETS) {
  const sel = JSON.parse(readFileSync(`${R2}/seleccion-${S.clip}.json`, 'utf8')), fr = cargar(S.clip), d = deriva(fr);
  S.cel = sel.cel; S.d = d; S.sel = sel;
  const ref = sel.cel.map((t) => fr[t].caja[3] - d * t), top = sel.cel.map((t) => fr[t].caja[1] - d * t);
  S.g0 = Math.max(...ref); S.sClip = 47 / Math.max(...top.map((y) => S.g0 - y));
  S.ancho = Math.max(...sel.cel.map((t) => fr[t].caja[2] - fr[t].caja[0]));
  // centro del torso: x medio de la máscara en el 25-50 % de la altura de pie
  const xs = [];
  for (const t of sel.cel) { const { m, W } = await mask(S.clip, t); const [x0, y0, , y1] = fr[t].caja, H = y1 - y0; let sx = 0, n = 0;
    for (let y = Math.round(y0 + 0.25 * H); y < y0 + 0.5 * H; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) { sx += x; n++; } xs.push(sx / n); }
  S.cx = med(xs);
}
const sg = {}; for (const S of SETS) sg[S.g] = Math.min(sg[S.g] ?? 9, S.sClip);
for (const S of SETS) console.log(S.id, 'sClip', S.sClip.toFixed(4), 'ancho', S.ancho, 'cx', S.cx.toFixed(1), 'g0', S.g0, 'deriva', S.d.toFixed(3));
console.log('escala por conjunto', sg);
const salidas = []; const comp = []; let n = 0;
const bgOf = async (clip, t) => { const { data, info } = await sharp(`${R2}/frames/${clip}/f${String(t).padStart(3, '0')}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true }); const W = info.width, H = info.height; const px = (x, y) => [0, 1, 2].map((c) => data[(y * W + x) * 3 + c]); const cs = [px(3, 3), px(W - 4, 3), px(3, H - 4), px(W - 4, H - 4)]; return [0, 1, 2].map((c) => Math.round(cs.reduce((a, p) => a + p[c], 0) / 4)); };
async function tile(clip, t) { const k = n++; const [r, g, b] = await bgOf(clip, t); const col = k % COLS, row = Math.floor(k / COLS);
  const img = await sharp({ create: { width: TW, height: TH, channels: 3, background: { r, g, b } } }).composite([{ input: `${R2}/frames/${clip}/f${String(t).padStart(3, '0')}.png`, left: P, top: P }]).png().toBuffer();
  comp.push({ input: img, left: col * TW, top: row * TH }); return [col * TW + P, row * TH + P]; }
for (const S of SETS) {
  const s = sg[S.g], w = Math.round(32 / s), h = Math.round(48 / s);
  S.rects = [];
  for (let k = 0; k < 8; k++) {
    const t = S.cel[k]; const [ox, oy] = await tile(S.clip, t);
    const x = Math.round(S.cx - w / 2), y = Math.round(S.g0 + S.d * t - 47 / s);
    salidas.push({ id: `${S.id}_${k}`, rect: [ox + x, oy + y, w, h], celda: [32, 48], ancla: [16, 46], fondo: { tolerancia: 30 }, lampara: S.lamp,
      origen: { clip: `${S.clip}.mp4`, fotograma: t, instante_s: +(t / 24).toFixed(4), rectEnFotograma: [x, y, w, h], pieApoyoFuentePx: +S.sel.ps[k].toFixed(1) } });
  }
}
{ // reposo lateral
  const S = SETS[0], s = sg.v2, w = Math.round(32 / s), h = Math.round(48 / s); const fr = cargar(S.clip); const t = REPOSO.frame;
  const [ox, oy] = await tile(S.clip, t); const x = Math.round(S.cx - w / 2), y = Math.round(fr[t].caja[3] - 47 / s);
  salidas.push({ id: REPOSO.id, rect: [ox + x, oy + y, w, h], celda: [32, 48], ancla: [16, 46], fondo: { tolerancia: 30 }, lampara: false, origen: { clip: `${S.clip}.mp4`, fotograma: t, instante_s: +(t / 24).toFixed(4), rectEnFotograma: [x, y, w, h], nota: 'piernas juntas: fotograma de mínimo ancho de pies (27, 28, 94, 95 empatan en 78 px)' } });
}
await sharp({ create: { width: COLS * TW, height: Math.ceil(n / COLS) * TH, channels: 3, background: '#888' } }).composite(comp).png({ compressionLevel: 3 }).toFile(`${R2}/mosaico-daniel.png`);
const FUENTE = '../../../../render/artifacts/ronda-2/kit-daniel/mosaico-daniel.png';
const base = { escala: sg, nota: 'Cada rect apunta a un fotograma de los clips v4 dentro del mosaico (fuera de git; se regenera con assets/source/tools/extraer-frames.swift + generar.mjs). Las 8 claves de cada dirección se eligen por la posición del pie de apoyo (lineal), no por tiempo: assets/source/tools/elegir.mjs. Clave k y k+4 son el mismo instante de la zancada con las piernas cambiadas.' };
for (const [nombre, lamp] of [['daniel-caminar', false], ['daniel-caminar-lampara', true]]) {
  const sal = salidas.filter((q) => q.lampara === lamp).map(({ lampara, ...q }) => q);
  writeFileSync(`${KITSRC}/${nombre}.recortes.json`, JSON.stringify({ fuente: FUENTE, procedencia: { ...base, paleta: lamp ? 'daniel-paleta-lampara.json' : 'daniel-paleta.json' }, salidas: sal }, null, 2) + '\n');
  console.log(nombre, sal.length);
}
