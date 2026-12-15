import sharp from 'sharp';
const O = process.argv[2], out = process.argv[3], K = 4, CW = 32 * K, CH = 48 * K;
const rows = [
  ...['e', 's', 'n'].map((d) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => `daniel_caminar_${d}_${k}`)),
  ...['e', 's', 'n'].map((d) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => `daniel_caminar_lampara_${d}_${k}`)),
  ['daniel_reposo_e', 'daniel_reposo_s', 'daniel_reposo_n', 'daniel_lampara_e', 'daniel_lampara_o', 'daniel_lampara_s', 'daniel_lampara_n'],
];
const comp = [];
for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) {
  const b = await sharp(`${O}/${rows[r][c]}.png`).resize(CW, CH, { kernel: 'nearest' }).toBuffer();
  comp.push({ input: b, left: c * (CW + 2), top: r * (CH + 2) });
}
const lines = rows.map((_, r) => ({ input: Buffer.from(`<svg width="${8 * (CW + 2)}" height="2"><rect width="100%" height="1" fill="#2a6"/></svg>`), left: 0, top: r * (CH + 2) + 46 * K }));
await sharp({ create: { width: 8 * (CW + 2), height: rows.length * (CH + 2), channels: 3, background: '#6a6a6a' } }).composite([...comp, ...lines]).png().toFile(out);
