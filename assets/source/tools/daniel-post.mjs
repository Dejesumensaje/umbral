// Post-proceso de Daniel: D5 (piel en luz) como máximo 2 px por celda (los 2 más altos); el resto vuelve a D3.
// node daniel-post.mjs carpeta [--stats]
import sharp from 'sharp';
import { readdirSync, readFileSync } from 'node:fs';
const dir = process.argv[2]; const stats = process.argv.includes('--stats');
const pal = JSON.parse(readFileSync(`${process.env.KIT ?? process.cwd()}/assets/palette.json`, 'utf8')).colores;
const hex = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
const id = Object.fromEntries(pal.map((c) => [c.hex.toUpperCase(), c.id]));
const D3 = [0xC0, 0x8A, 0x64];
for (const f of readdirSync(dir).filter((f) => f.startsWith('daniel_') && f.endsWith('.png'))) {
  const { data, info } = await sharp(`${dir}/${f}`).raw().ensureAlpha().toBuffer({ resolveWithObject: true });
  const cnt = {}; const d5 = [];
  for (let k = 0; k < info.width * info.height; k++) { if (data[k*4+3] === 0) continue; const i = id[hex(data[k*4], data[k*4+1], data[k*4+2])] ?? '??' + hex(data[k*4], data[k*4+1], data[k*4+2]); if (i === 'D5') d5.push(k); }
  if (!stats) {
    // N6/W3 sólo en la lámpara: W3 se conserva (la lente es lo único ámbar de la fuente); N6 sólo a <= 3 px de un W3; si no, el color vecino más frecuente.
    const W = info.width, H = info.height, idAt = (k) => id[hex(data[k*4], data[k*4+1], data[k*4+2])];
    const w3 = []; for (let k = 0; k < W * H; k++) if (data[k*4+3] && idAt(k) === 'W3') w3.push(k);
    const cx = w3.length ? w3.reduce((a, k) => a + (k % W), 0) / w3.length : -99, cy = w3.length ? w3.reduce((a, k) => a + Math.floor(k / W), 0) / w3.length : -99;
    for (let k = 0; k < W * H; k++) { if (!data[k*4+3]) continue; const i = idAt(k); if (i !== 'N6' && i !== 'W3') continue;
      if (i === 'W3' || w3.some((q) => Math.max(Math.abs((k % W) - (q % W)), Math.abs(Math.floor(k / W) - Math.floor(q / W))) <= 3)) continue;
      const cn = {}; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = (k % W) + dx, y = Math.floor(k / W) + dy; if (x < 0 || y < 0 || x >= W || y >= H || (!dx && !dy)) continue; const q = y * W + x; if (!data[q*4+3]) continue; const j = idAt(q); if (j === 'N6' || j === 'W3' || j === 'N0') continue; cn[j] = (cn[j] ?? 0) + 1; }
      const best = Object.entries(cn).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'N3'; const c = pal.find((q) => q.id === best).hex; data[k*4] = parseInt(c.slice(1, 3), 16); data[k*4+1] = parseInt(c.slice(3, 5), 16); data[k*4+2] = parseInt(c.slice(5, 7), 16); }
    d5.length = 0; for (let k = 0; k < W * H; k++) if (data[k*4+3] && idAt(k) === 'D5') d5.push(k);
    d5.sort((a, b) => a - b); for (const k of d5.slice(2)) { data[k*4] = D3[0]; data[k*4+1] = D3[1]; data[k*4+2] = D3[2]; }
    await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toFile(`${dir}/${f}.tmp`); (await import('node:fs')).renameSync(`${dir}/${f}.tmp`, `${dir}/${f}`); }
  else { for (let k = 0; k < info.width * info.height; k++) { if (data[k*4+3] === 0) continue; const i = id[hex(data[k*4], data[k*4+1], data[k*4+2])] ?? '??'; cnt[i] = (cnt[i] ?? 0) + 1; } console.log(f.replace('.png','').padEnd(28), Object.keys(cnt).length, Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${k}:${v}`).join(' ')); }
}
