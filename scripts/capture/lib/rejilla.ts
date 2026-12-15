// M2 / AC-09 en la captura de la página: bloques k × k uniformes con la mejor de las k²
// fases de rejilla (el rectángulo de presentación puede empezar en cualquier píxel físico).
import type { Img } from "../../assets/lib/types.ts";

export function gridIntegrityBest(img: Img, k: number): { porcentaje: number; fase: [number, number]; bloques: number } {
  if (k < 1 || !Number.isInteger(k)) throw new Error("k debe ser un entero ≥ 1");
  let best = { porcentaje: -1, fase: [0, 0] as [number, number], bloques: 0 };
  for (let py = 0; py < k; py++)
    for (let px = 0; px < k; px++) {
      const bw = Math.floor((img.w - px) / k);
      const bh = Math.floor((img.h - py) / k);
      let uni = 0;
      for (let by = 0; by < bh; by++)
        for (let bx = 0; bx < bw; bx++) {
          const x0 = px + bx * k;
          const y0 = py + by * k;
          const i0 = (y0 * img.w + x0) * 4;
          let ok = true;
          for (let y = 0; y < k && ok; y++)
            for (let x = 0; x < k; x++) {
              const i = ((y0 + y) * img.w + x0 + x) * 4;
              if (img.data[i] !== img.data[i0] || img.data[i + 1] !== img.data[i0 + 1] || img.data[i + 2] !== img.data[i0 + 2]) {
                ok = false;
                break;
              }
            }
          if (ok) uni++;
        }
      const pct = bw * bh ? (100 * uni) / (bw * bh) : 100;
      if (pct > best.porcentaje) best = { porcentaje: pct, fase: [px, py], bloques: bw * bh };
    }
  return best;
}
