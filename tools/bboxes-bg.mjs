// Cajas de componentes no magenta de una hoja. Uso: node bboxes.mjs <png> [minArea]
import { createRequire } from 'node:module';
const require = createRequire('/Users/dejesumensaje/Developer/umbral-render/package.json');
const sharp = require('sharp');
const [file, minAreaArg] = process.argv.slice(2);
const minArea = Number(minAreaArg ?? 2000);
const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const bg0=[data[0],data[1],data[2]]; const tol=Number(process.argv[4]??30); const isBg = (i) => Math.abs(data[i]-bg0[0])<tol && Math.abs(data[i+1]-bg0[1])<tol && Math.abs(data[i+2]-bg0[2])<tol;
const mask = new Uint8Array(W * H);
for (let p = 0; p < W * H; p++) mask[p] = isBg(p * 4) ? 0 : 1;
const lab = new Int32Array(W * H).fill(0); const boxes = []; const stack = [];
for (let p0 = 0; p0 < W * H; p0++) {
  if (!mask[p0] || lab[p0]) continue;
  const id = boxes.length + 1; let x0 = W, y0 = H, x1 = 0, y1 = 0, n = 0;
  stack.push(p0); lab[p0] = id;
  while (stack.length) {
    const p = stack.pop(); const x = p % W, y = (p / W) | 0; n++;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    if (x > 0 && mask[p - 1] && !lab[p - 1]) { lab[p - 1] = id; stack.push(p - 1); }
    if (x < W - 1 && mask[p + 1] && !lab[p + 1]) { lab[p + 1] = id; stack.push(p + 1); }
    if (y > 0 && mask[p - W] && !lab[p - W]) { lab[p - W] = id; stack.push(p - W); }
    if (y < H - 1 && mask[p + W] && !lab[p + W]) { lab[p + W] = id; stack.push(p + W); }
  }
  boxes.push({ x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, n });
}
const big = boxes.filter((b) => b.n >= minArea).sort((a, b) => (Math.round(a.y / 150) - Math.round(b.y / 150)) || a.x - b.x);
console.log(`${W}x${H} componentes=${big.length}`);
for (const b of big) console.log(`${b.x},${b.y},${b.w},${b.h}  area=${b.n}`);
