// Bucle de paso fijo con interpolación. `advance` es pura y se prueba en Vitest.

export interface Advance {
  steps: number;
  acc: number;
  /** Fracción del siguiente paso ya transcurrida, en [0, 1). */
  alpha: number;
}

export function advance(acc: number, frameDt: number, stepS: number, maxFrameS: number): Advance {
  let a = acc + Math.min(Math.max(0, frameDt), maxFrameS);
  let steps = 0;
  while (a >= stepS) {
    a -= stepS;
    steps++;
  }
  return { steps, acc: a, alpha: a / stepS };
}

export class FixedLoop {
  private acc = 0;
  private last = 0;
  private raf = 0;
  running = false;

  private readonly stepS: number;
  private readonly maxFrameS: number;
  private readonly update: (dt: number) => void;
  private readonly render: (alpha: number, frameMs: number) => void;

  constructor(stepS: number, maxFrameS: number, update: (dt: number) => void, render: (alpha: number, frameMs: number) => void) {
    this.stepS = stepS;
    this.maxFrameS = maxFrameS;
    this.update = update;
    this.render = render;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const tick = (now: number): void => {
      if (!this.running) return;
      const frameMs = now - this.last;
      this.last = now;
      const r = advance(this.acc, frameMs / 1000, this.stepS, this.maxFrameS);
      this.acc = r.acc;
      for (let i = 0; i < r.steps; i++) this.update(this.stepS);
      this.render(r.alpha, frameMs);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.acc = 0;
  }
}
