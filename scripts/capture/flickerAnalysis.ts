export interface FlickerSample {
  /** Tiempo en segundos. */
  t: number;
  /** Luminancia relativa media del cuadro (0..1). */
  global: number;
  /** Luminancia relativa por bloque (opcional). */
  bloques?: number[];
}

export interface FlickerOpts {
  /** Cambio mínimo de luminancia relativa para contar como transición (WCAG: 0,1). */
  delta?: number;
  /** Un cambio sólo es transición si se completa en este tiempo (s). */
  duracionMaxTransicion?: number;
  /** Ventana deslizante (s). */
  ventana?: number;
  /** Hueco máximo entre transiciones de un mismo episodio (s). */
  huecoEpisodio?: number;
}

export interface SeriesReport {
  transiciones: number[];
  /** Máximo de transiciones claro↔oscuro en una ventana deslizante (definición de M9). */
  destellosPorSegundoMax: number;
  /** Máximo de pares de transiciones opuestas (destellos de WCAG 2.3.1) en una ventana. */
  paresWcagPorSegundoMax: number;
  episodios: { inicio: number; fin: number; duracion: number; transiciones: number }[];
  episodioMaxS: number;
}

export interface FlickerReport extends SeriesReport {
  peorBloque?: { indice: number; destellosPorSegundoMax: number; episodioMaxS: number };
  duracionS: number;
  muestras: number;
}

const DEF = { delta: 0.1, duracionMaxTransicion: 1, ventana: 1, huecoEpisodio: 0.5 };

/** Detecta transiciones (zigzag con umbral `delta` completado en ≤ `duracionMaxTransicion`). */
export function detectTransitions(t: number[], v: number[], o: FlickerOpts = {}): number[] {
  const delta = o.delta ?? DEF.delta;
  const maxDur = o.duracionMaxTransicion ?? DEF.duracionMaxTransicion;
  const out: number[] = [];
  if (v.length === 0) return out;
  // dir: 0 = indefinido, +1 = última transición fue subida (ahora se rastrea el máximo), -1 = bajada.
  let dir = 0;
  let extV = v[0] as number;
  let extT = t[0] as number;
  let lowV = extV;
  let lowT = extT;
  let highV = extV;
  let highT = extT;
  for (let i = 1; i < v.length; i++) {
    const x = v[i] as number;
    const ti = t[i] as number;
    if (dir === 0) {
      if (x <= lowV) ((lowV = x), (lowT = ti));
      if (x >= highV) ((highV = x), (highT = ti));
      if (x - lowV >= delta && lowT <= ti) {
        if (ti - lowT <= maxDur) out.push(ti);
        dir = +1;
        extV = x;
        extT = ti;
      } else if (highV - x >= delta) {
        if (ti - highT <= maxDur) out.push(ti);
        dir = -1;
        extV = x;
        extT = ti;
      }
      continue;
    }
    if (dir === +1) {
      if (x >= extV) ((extV = x), (extT = ti));
      else if (extV - x >= delta) {
        if (ti - extT <= maxDur) out.push(ti);
        dir = -1;
        extV = x;
        extT = ti;
      }
    } else {
      if (x <= extV) ((extV = x), (extT = ti));
      else if (x - extV >= delta) {
        if (ti - extT <= maxDur) out.push(ti);
        dir = +1;
        extV = x;
        extT = ti;
      }
    }
  }
  return out;
}

function maxInWindow(times: number[], ventana: number): number {
  let best = 0;
  let j = 0;
  for (let i = 0; i < times.length; i++) {
    while ((times[i] as number) - (times[j] as number) >= ventana) j++;
    best = Math.max(best, i - j + 1);
  }
  return best;
}

export function analyzeSeries(t: number[], v: number[], o: FlickerOpts = {}): SeriesReport {
  const ventana = o.ventana ?? DEF.ventana;
  const hueco = o.huecoEpisodio ?? DEF.huecoEpisodio;
  const tr = detectTransitions(t, v, o);
  const episodios: SeriesReport["episodios"] = [];
  for (const x of tr) {
    const last = episodios[episodios.length - 1];
    if (last && x - last.fin <= hueco) {
      last.fin = x;
      last.transiciones++;
      last.duracion = last.fin - last.inicio;
    } else episodios.push({ inicio: x, fin: x, duracion: 0, transiciones: 1 });
  }
  const dt = t.length > 1 ? ((t[t.length - 1] as number) - (t[0] as number)) / (t.length - 1) : 0;
  // Un episodio dura desde su primera hasta su última transición, más un fotograma.
  for (const e of episodios) e.duracion = e.fin - e.inicio + dt;
  const trWin = maxInWindow(tr, ventana);
  return {
    transiciones: tr,
    destellosPorSegundoMax: trWin,
    paresWcagPorSegundoMax: Math.floor(trWin / 2),
    episodios,
    episodioMaxS: episodios.reduce((m, e) => Math.max(m, e.duracion), 0),
  };
}

export function analyzeFlicker(samples: FlickerSample[], o: FlickerOpts = {}): FlickerReport {
  const t = samples.map((s) => s.t);
  const g = analyzeSeries(
    t,
    samples.map((s) => s.global),
    o,
  );
  const rep: FlickerReport = { ...g, duracionS: samples.length ? (t[t.length - 1] as number) - (t[0] as number) : 0, muestras: samples.length };
  const nb = samples[0]?.bloques?.length ?? 0;
  if (nb > 0) {
    let worst: FlickerReport["peorBloque"];
    for (let b = 0; b < nb; b++) {
      const r = analyzeSeries(
        t,
        samples.map((s) => s.bloques?.[b] ?? 0),
        o,
      );
      if (!worst || r.destellosPorSegundoMax > worst.destellosPorSegundoMax || (r.destellosPorSegundoMax === worst.destellosPorSegundoMax && r.episodioMaxS > worst.episodioMaxS)) {
        worst = { indice: b, destellosPorSegundoMax: r.destellosPorSegundoMax, episodioMaxS: r.episodioMaxS };
      }
    }
    rep.peorBloque = worst;
  }
  return rep;
}

export interface FlickerVerdict {
  ok: boolean;
  motivos: string[];
}

export function judgeFlicker(r: FlickerReport, o: { maxDestellosS?: number; maxEpisodioS?: number; reducido?: boolean } = {}): FlickerVerdict {
  const maxD = o.maxDestellosS ?? 3;
  const maxE = o.maxEpisodioS ?? 2;
  const motivos: string[] = [];
  const worstD = Math.max(r.destellosPorSegundoMax, r.peorBloque?.destellosPorSegundoMax ?? 0);
  const worstE = Math.max(r.episodioMaxS, r.peorBloque?.episodioMaxS ?? 0);
  if (o.reducido) {
    if (r.transiciones.length > 0 || (r.peorBloque?.destellosPorSegundoMax ?? 0) > 0) motivos.push("con Reducir parpadeo hay transiciones bruscas");
  } else {
    if (worstD > maxD) motivos.push(`${worstD} transiciones/s > ${maxD}`);
    if (worstE > maxE) motivos.push(`episodio de ${worstE.toFixed(2)} s > ${maxE} s`);
  }
  return { ok: motivos.length === 0, motivos };
}
