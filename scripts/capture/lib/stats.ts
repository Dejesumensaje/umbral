/** Percentil por interpolación lineal (p en 0..100). */
export function percentile(values: number[], p: number): number {
  if (values.length === 0) return NaN;
  const s = [...values].sort((a, b) => a - b);
  const pos = (p / 100) * (s.length - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return (s[lo] as number) + ((s[hi] as number) - (s[lo] as number)) * (pos - lo);
}

export interface PerfSummary {
  frames: number;
  p50: number;
  p95: number;
  p99: number;
  mediaMs: number;
  pctSobre20ms: number;
  pctSobre18_2ms: number;
}

export function summarizeFrameTimes(ms: number[]): PerfSummary {
  const n = ms.length;
  const over = (t: number): number => (n === 0 ? 0 : (100 * ms.filter((v) => v > t).length) / n);
  return {
    frames: n,
    p50: percentile(ms, 50),
    p95: percentile(ms, 95),
    p99: percentile(ms, 99),
    mediaMs: n ? ms.reduce((a, b) => a + b, 0) / n : NaN,
    pctSobre20ms: over(20),
    pctSobre18_2ms: over(18.2),
  };
}
