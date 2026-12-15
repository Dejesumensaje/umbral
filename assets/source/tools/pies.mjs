// node pies.mjs clip -> por fotograma: mascara, caja, clusters de pie en el suelo
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
export const FR = (clip) => `${process.env.R2 ?? 'artifacts/ronda-2/kit-daniel'}/frames/${clip}`;
export async function mask(clip, i) {
  const { data, info } = await sharp(`${FR(clip)}/f${String(i).padStart(3, '0')}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const px = (x, y) => [data[(y * W + x) * 3], data[(y * W + x) * 3 + 1], data[(y * W + x) * 3 + 2]];
  const cs = [px(3, 3), px(W - 4, 3), px(3, H - 4), px(W - 4, H - 4)];
  const bg = [0, 1, 2].map((c) => cs.reduce((a, p) => a + p[c], 0) / 4);
  const m = new Uint8Array(W * H);
  for (let k = 0; k < W * H; k++) { const d = Math.abs(data[k*3]-bg[0]) + Math.abs(data[k*3+1]-bg[1]) + Math.abs(data[k*3+2]-bg[2]); m[k] = d > 60 ? 1 : 0; }
  return { m, W, H, data };
}
if (process.argv[1].endsWith('/pies.mjs')) {
  const clip = process.argv[2]; const out = [];
  for (let i = 0; i < 107; i++) {
    const { m, W, H } = await mask(clip, i);
    let x0 = W, x1 = 0, y0 = H, y1 = 0; const low = new Int32Array(W).fill(-1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; low[x] = y; }
    const cl = []; let cur = null;
    for (let x = x0; x <= x1; x++) { if (low[x] >= y1 - (+process.env.TH||16)) { if (!cur) cur = { a: x, b: x, yb: low[x] }; cur.b = x; cur.yb = Math.max(cur.yb, low[x]); } else if (cur && x - cur.b > 6) { cl.push(cur); cur = null; } }
    if (cur) cl.push(cur);
    out.push({ i, caja: [x0, y0, x1, y1], pies: cl.filter(c=>c.b-c.a>=8) });
  }
  writeFileSync(`${process.env.R2 ?? 'artifacts/ronda-2/kit-daniel'}/pies-${clip}.json`, JSON.stringify(out));
  for (const o of out.slice(0, 40)) console.log(o.i, o.caja.join(','), o.pies.map((c) => `[${c.a}-${c.b} y${c.yb}]`).join(' '));
}
