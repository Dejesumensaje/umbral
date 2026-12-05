// Contadores de depuración: llamadas de dibujo por frame (envolviendo el contexto GL) y
// tiempos de frame. Sólo se instala con ?debug.

export class DrawCallCounter {
  calls = 0;
  lastFrame = 0;
  constructor(gl: WebGL2RenderingContext) {
    const g = gl as unknown as Record<string, (...a: unknown[]) => unknown>;
    for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
      const orig = g[name];
      if (typeof orig !== "function") continue;
      g[name] = (...args: unknown[]) => {
        this.calls++;
        return orig.apply(gl, args);
      };
    }
  }
  /**
   * DEFINICIÓN ÚNICA de «llamadas de dibujo por fotograma»: las llamadas a drawElements,
   * drawArrays y sus variantes instanciadas que se ejecutan dentro de `fn` (= `app.render`),
   * sin simulación, sin lecturas de píxeles ni extracciones.
   */
  countDuring(fn: () => void): number {
    const before = this.calls;
    fn();
    return this.calls - before;
  }
  endFrame(): void {
    this.lastFrame = this.calls;
    this.calls = 0;
  }
}

export function percentile(sorted: readonly number[], p: number): number {
  if (!sorted.length) return 0;
  const i = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[i] as number;
}

export class FrameStats {
  private frames: number[] = [];
  private cpu: number[] = [];
  push(frameMs: number, cpuMs: number): void {
    this.frames.push(frameMs);
    this.cpu.push(cpuMs);
    if (this.frames.length > 100000) {
      this.frames.shift();
      this.cpu.shift();
    }
  }
  get frameTimes(): readonly number[] {
    return this.frames;
  }
  reset(): void {
    this.frames = [];
    this.cpu = [];
  }
  summary(): { n: number; fps: number; p50: number; p95: number; p99: number; over20: number; cpuP50: number; cpuP95: number } {
    const f = [...this.frames].sort((a, b) => a - b);
    const c = [...this.cpu].sort((a, b) => a - b);
    const mean = f.reduce((s, v) => s + v, 0) / Math.max(1, f.length);
    return {
      n: f.length,
      fps: mean > 0 ? 1000 / mean : 0,
      p50: percentile(f, 50),
      p95: percentile(f, 95),
      p99: percentile(f, 99),
      over20: f.length ? f.filter((v) => v > 20).length / f.length : 0,
      cpuP50: percentile(c, 50),
      cpuP95: percentile(c, 95),
    };
  }
}
