// Genera los JSON de recortes del kit v1 (piso 1 + Daniel). Uso: node kit-piso1.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const ROOT = (process.env.KIT ?? process.cwd());
const KIT = `${ROOT}/assets/source/kit`;
const TMP = process.env.TMP ?? 'artifacts/kit';
const w = (p, o) => writeFileSync(p, JSON.stringify(o, null, 2) + '\n');
const inset = ([x, y, ww, h], n = 3) => [x + n, y + n, ww - 2 * n, h - 2 * n];

// Paleta sin colores reservados ni de motor: los props y tiles no pueden usar los semánticos.
const pal = JSON.parse(readFileSync(`${ROOT}/assets/palette.json`, 'utf8'));
const reservados = new Set(['W4', 'R2', 'G2', 'S1', 'S2', 'A1']);
w(`${KIT}/paleta-sin-reservados.json`, { ...pal, nota: 'Subconjunto para el pipeline: sin colores reservados (W4, R2, G2, S1, S2, A1). Generado desde assets/palette.json.', colores: pal.colores.filter((c) => !reservados.has(c.id)) });

const T = '../../../artifacts/fal/kit-1/tiles-p1.png';
const tiles = [
  ['suelo_baldosa', [0, 4, 412, 416]], ['suelo_baldosa_grieta', [422, 4, 413, 416]], ['suelo_baldosa_mancha', [846, 4, 413, 416]],
  ['suelo_baldosa_papeles', [1269, 4, 413, 416]], ['suelo_moqueta', [1692, 5, 414, 415]], ['suelo_madera', [2116, 4, 412, 416]],
  ['muro_n_liso', [0, 430, 412, 413]], ['muro_n_desconchado', [422, 430, 414, 414]], ['muro_n_ladrillo', [846, 430, 413, 414]],
  ['muro_n_rejilla', [1269, 430, 413, 414]], ['muro_n_interruptor', [1692, 430, 414, 413]], ['muro_n_emergencia', [2116, 430, 412, 414]],
  ['muro_n_puerta_cerrada', [0, 1276, 412, 416]], ['muro_n_puerta_abierta', [422, 1276, 414, 416]], ['muro_n_ventana', [845, 1276, 414, 416]],
  ['muro_n_escalera', [1269, 1276, 413, 416]], ['suelo_baldosa_felpudo', [2116, 1276, 412, 416]],
];
w(`${KIT}/piso-1-tiles.recortes.json`, { fuente: T, salidas: [
  ...tiles.map(([id, r]) => ({ id, rect: inset(r), celda: [64, 64], fondo: false, limpiar: 0 })),
  { id: 'columna', rect: [1795, 1276, 209, 416], celda: [32, 64], ancla: [16, 62], fondo: 'magenta' },
] });

const P = '../../../artifacts/fal/kit-1/props-p1.png';
const pad = ([x, y, ww, h], n = 6) => [x - n, y - n, ww + 2 * n, h + 2 * n];
const props = [
  ['mostrador', [62, 142, 667, 368], [128, 70]], ['sofa', [797, 191, 587, 312], [96, 52]], ['sillon', [1451, 191, 269, 312], [44, 52]],
  ['mesa_baja', [1798, 306, 366, 192], [60, 32]], ['planta', [2231, 178, 230, 324], [32, 46]], ['archivador', [218, 629, 198, 503], [24, 60]],
  ['silla', [742, 749, 185, 381], [22, 44]], ['lampara_mesa', [1222, 827, 139, 241], [14, 24]], ['reloj', [1682, 806, 204, 208], [18, 18]],
  ['fregona', [2063, 657, 367, 475], [36, 46]], ['buzones', [111, 1271, 418, 299], [64, 46]], ['papelera', [748, 1328, 178, 243], [18, 24]],
  ['cajas', [1172, 1272, 234, 305], [34, 44]], ['escritorio', [1617, 1293, 362, 291], [64, 52]], ['radio', [2192, 1342, 204, 220], [20, 22]],
];
w(`${KIT}/piso-1-props.recortes.json`, { fuente: P, salidas: props.map(([id, r, celda]) => ({ id, rect: pad(r), celda, ancla: [celda[0] >> 1, celda[1] - 2], fondo: 'magenta' })) });

// Daniel: vistas en reposo (figura de 333 px -> 46 px en celda de 32x48).
const D = '../../../artifacts/fal/tanda-2/0-daniel-vistas.png';
const dan = (cx, bottom, hFig) => { const h = Math.round(hFig * 48 / 46), ww = Math.round(h * 32 / 48); return [Math.round(cx - ww / 2), bottom - h + 2, ww, h]; };
w(`${KIT}/daniel-vistas.recortes.json`, { fuente: D, salidas: [
  ['daniel_reposo_s', dan(149, 364, 333)], ['daniel_reposo_n', dan(522, 364, 333)],
  ['daniel_lampara_s', dan(149, 754, 345)], ['daniel_lampara_n', dan(527, 754, 345)], ['daniel_lampara_o', dan(863, 754, 345)], ['daniel_lampara_e', dan(1218, 754, 345)],
].map(([id, rect]) => ({ id, rect, celda: [32, 48], ancla: [16, 46], fondo: { tolerancia: 26 } })) });

// Caminar: fotogramas clave de los clips (un JSON por fotograma; temporales).
mkdirSync(TMP, { recursive: true });
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const walk = (clip, dir, keys) => {
  const m = JSON.parse(readFileSync(`${process.env.VIDEO ?? 'artifacts/video'}/medidas-${clip}.json`, 'utf8'));
  const fr = m.frames.filter((f) => !f.vacio);
  const cx = med(fr.map((f) => f.centroide[0])), bottom = med(fr.map((f) => f.caja[3])), hFig = Math.max(...fr.map((f) => f.altura));
  const h = Math.round(hFig * 48 / 46), ww = Math.round(h * 32 / 48);
  const rect = [Math.max(0, Math.round(cx - ww / 2)), Math.max(0, bottom - h + 4), ww, Math.min(h, 480 - Math.max(0, bottom - h + 4))];
  console.log(clip, 'cx', cx, 'bottom', bottom, 'hFig', hFig, 'rect', rect.join(','));
  keys.forEach((k, i) => w(`${TMP}/${dir}_${i}.json`, { fuente: `../video/frames/${clip}/${FRAME(k)}`, salidas: [{ id: `daniel_caminar_${dir}_${i}`, rect, celda: [32, 48], ancla: [16, 46], fondo: { tolerancia: 30 } }] }));
};
const FRAME = (k) => process.env.FRAME_FMT.replace('%', String(k + Number(process.env.FRAME_BASE)).padStart(Number(process.env.FRAME_PAD), '0'));
walk('daniel-lado', 'e', [2, 7, 11, 16, 21, 25, 30, 35]);
walk('daniel-frente', 's', [60, 63, 66, 69, 72, 75, 78, 81]);
walk('daniel-espalda', 'n', [9, 12, 15, 18, 21, 24, 27, 30]);
