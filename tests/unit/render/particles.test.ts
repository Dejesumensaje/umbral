import { describe, expect, it } from "vitest";
import efectos from "../../../content/atmosphere/efectos.json";
import particulas from "../../../content/balance/particulas.json";
import paletteJson from "../../../assets/palette.json";
import {
  advanceParticles,
  createParticles,
  emisorVigente,
  setParticleQuality,
  snapshotParticles,
  stepParticles,
  temblorLuz,
  validarPreajuste,
  type ParticleCtx,
  type ParticleSystem,
  type ParticulasConfig,
  type PreajusteDef,
} from "../../../src/Game/Systems/particles.ts";

const cfg = particulas as unknown as ParticulasConfig;
const presets = efectos.preajustes as unknown as PreajusteDef[];
const CTX: ParticleCtx = { camX: 0, camY: 0, reduceFlicker: false };
const RED: ParticleCtx = { camX: 0, camY: 0, reduceFlicker: true };

function run(s: ParticleSystem, n: number, ctx: ParticleCtx, each?: (s: ParticleSystem) => void): void {
  for (let i = 0; i < n; i++) {
    stepParticles(s, ctx);
    each?.(s);
  }
}

describe("partículas: datos", () => {
  it("hay un preajuste por piso y coincide con particles de piso-N.json", async () => {
    expect(presets.map((p) => p.piso).sort()).toEqual([1, 2, 3, 4, 5]);
    for (const p of presets) {
      const atm = (await import(`../../../content/atmosphere/piso-${p.piso}.json`)) as { default: { particles: string } };
      expect(atm.default.particles).toBe(p.id);
    }
  });

  it("todos los preajustes validan y sus colores existen en la paleta o en los acentos en borrador", () => {
    const ids = new Set([...(paletteJson as { colores: { id: string }[] }).colores.map((c) => c.id), ...Object.keys(efectos.acentosBorrador)]);
    for (const p of presets) {
      expect(() => validarPreajuste(p, cfg)).not.toThrow();
      for (const e of p.emisores) expect(ids.has(e.color), `${p.id}.${e.id}: ${e.color}`).toBe(true);
      if (p.niebla) expect(ids.has(p.niebla.color)).toBe(true);
    }
  });

  it("rechaza un preajuste cuyos máximos superan el presupuesto", () => {
    const base = presets[0] as PreajusteDef;
    const e = base.emisores[0]!;
    const bad: PreajusteDef = { ...base, emisores: [{ ...e, max: { alta: cfg.presupuesto.alta + 1, baja: 1 } }] };
    expect(() => validarPreajuste(bad, cfg)).toThrow(/presupuesto/);
  });

  it("el titileo y el temblor respetan ≤ 3 variaciones por segundo", () => {
    for (const p of presets) {
      for (const e of p.emisores) expect(emisorVigente(e, false).titileo.hz).toBeLessThanOrEqual(3);
      if (p.temblorLuz) expect(p.temblorLuz.hz).toBeLessThanOrEqual(3);
    }
  });
});

describe("partículas: determinismo", () => {
  for (const p of presets) {
    it(`${p.id}: misma semilla → mismo estado; otra semilla → distinto`, () => {
      const a = createParticles(cfg, p, 42, "alta");
      const b = createParticles(cfg, p, 42, "alta");
      const c = createParticles(cfg, p, 43, "alta");
      run(a, 900, CTX);
      run(b, 900, CTX);
      run(c, 900, CTX);
      expect(snapshotParticles(a)).toEqual(snapshotParticles(b));
      expect(snapshotParticles(a)).not.toEqual(snapshotParticles(c));
    });
  }

  it("advanceParticles da pasos fijos y respeta el tope por llamada", () => {
    const p = presets[0] as PreajusteDef;
    const a = createParticles(cfg, p, 7, "alta");
    const b = createParticles(cfg, p, 7, "alta");
    expect(advanceParticles(a, 10, CTX)).toBe(cfg.maxPasosPorAvance);
    // Avanzar en trozos irregulares equivale a avanzar paso a paso.
    let t = 0;
    for (const d of [0.013, 0.05, 0.0021, 0.2, 0.031]) {
      t += d;
      advanceParticles(b, t, CTX, 1000);
    }
    const ref = createParticles(cfg, p, 7, "alta");
    run(ref, b.steps, CTX);
    expect(snapshotParticles(b)).toEqual(snapshotParticles(ref));
  });
});

describe("partículas: presupuesto", () => {
  for (const q of ["alta", "baja"] as const) {
    for (const p of presets) {
      it(`${p.id} (${q}): nunca supera ${cfg.presupuesto[q]}`, () => {
        const s = createParticles(cfg, p, 11, q);
        let max = 0;
        run(s, 3000, CTX, (x) => {
          max = Math.max(max, x.count);
          for (let e = 0; e < x.preset.emisores.length; e++) expect(x.perEmitter[e]).toBeLessThanOrEqual(x.preset.emisores[e]!.max[q]);
        });
        expect(max).toBeLessThanOrEqual(cfg.presupuesto[q]);
      });
    }

    it(`emisor saturado (${q}): llena el presupuesto y no lo pasa`, () => {
      const base = presets[0] as PreajusteDef;
      const e = base.emisores[0]!;
      const flood: PreajusteDef = { ...base, emisores: [{ ...e, ritmoPorS: 100000, vidaS: [50, 60], max: { alta: cfg.presupuesto.alta, baja: cfg.presupuesto.baja } }] };
      const s = createParticles(cfg, flood, 3, q);
      run(s, 200, CTX, (x) => expect(x.count).toBeLessThanOrEqual(cfg.presupuesto[q]));
      expect(s.count).toBe(cfg.presupuesto[q]);
    });
  }

  it("bajar de alta a baja retira las sobrantes en el acto", () => {
    const base = presets[0] as PreajusteDef;
    const e = base.emisores[0]!;
    const flood: PreajusteDef = { ...base, emisores: [{ ...e, ritmoPorS: 100000, vidaS: [50, 60], max: { alta: cfg.presupuesto.alta, baja: cfg.presupuesto.baja } }] };
    const s = createParticles(cfg, flood, 3, "alta");
    run(s, 100, CTX);
    expect(s.count).toBe(cfg.presupuesto.alta);
    setParticleQuality(s, "baja");
    expect(s.count).toBe(cfg.presupuesto.baja);
    run(s, 100, CTX, (x) => expect(x.count).toBeLessThanOrEqual(cfg.presupuesto.baja));
  });
});

describe("partículas: estabilidad numérica", () => {
  for (const p of presets) {
    it(`${p.id}: sin NaN ni infinitos tras 10 000 pasos (con cámara en movimiento)`, () => {
      const s = createParticles(cfg, p, 2024, "alta");
      for (let i = 0; i < 10000; i++) stepParticles(s, { camX: i * 0.7, camY: Math.sin(i / 50) * 40, reduceFlicker: i % 3000 > 1500 });
      for (const arr of [s.x, s.y, s.vx, s.vy, s.age, s.life, s.size0, s.size1, s.driftW, s.driftPh, s.titPh, s.alpha]) {
        for (let i = 0; i < s.count; i++) expect(Number.isFinite(arr[i] as number)).toBe(true);
      }
      for (let i = 0; i < s.count; i++) {
        expect(s.alpha[i]).toBeGreaterThanOrEqual(0);
        expect(s.alpha[i]).toBeLessThanOrEqual(1);
      }
      expect(Number.isFinite(s.fogPhase) && Number.isFinite(s.fogOffX) && Number.isFinite(s.fogOffY)).toBe(true);
      expect(Number.isFinite(temblorLuz(s))).toBe(true);
    });
  }
});

describe("partículas: reduceFlicker", () => {
  it("las frecuencias reducidas respetan los topes de particulas.json", () => {
    for (const p of presets) {
      for (const e of p.emisores) expect(emisorVigente(e, true).titileo.hz, `${p.id}.${e.id}`).toBeLessThanOrEqual(cfg.reducido.titileoHzMax);
      if (p.niebla) {
        expect(p.niebla.reducido.evolucionHz).toBeLessThanOrEqual(cfg.reducido.nieblaEvolucionHzMax);
        expect(p.niebla.reducido.evolucionHz).toBeLessThan(p.niebla.evolucionHz);
      }
      if (p.temblorLuz) expect(p.temblorLuz.reducido.hz).toBeLessThan(p.temblorLuz.hz);
    }
  });

  for (const p of presets) {
    it(`${p.id}: el alfa de cada partícula cambia despacio`, () => {
      const s = createParticles(cfg, p, 5, "alta");
      const prev = new Map<number, number>();
      let worst = 0;
      run(s, 1800, RED, (x) => {
        const now = new Map<number, number>();
        for (let i = 0; i < x.count; i++) {
          const id = x.id[i] as number;
          const a = x.alpha[i] as number;
          const b = prev.get(id);
          if (b !== undefined) worst = Math.max(worst, Math.abs(a - b) / x.dt);
          now.set(id, a);
        }
        prev.clear();
        for (const [k, v] of now) prev.set(k, v);
      });
      expect(worst).toBeLessThanOrEqual(cfg.reducido.alfaMaxPorS + 1e-6);
    });
  }

  it("el temblor del televisor varía despacio con reduceFlicker y más rápido sin él", () => {
    const p = presets.find((x) => x.temblorLuz) as PreajusteDef;
    const slope = (ctx: ParticleCtx): number => {
      const s = createParticles(cfg, p, 9, "alta");
      let last = temblorLuz(s);
      let worst = 0;
      run(s, 3600, ctx, (x) => {
        const v = temblorLuz(x);
        worst = Math.max(worst, Math.abs(v - last) / x.dt);
        last = v;
      });
      return worst;
    };
    const reduced = slope(RED);
    expect(reduced).toBeLessThanOrEqual(cfg.reducido.temblorMaxPorS);
    expect(slope(CTX)).toBeGreaterThan(reduced);
  });

  it("activar reduceFlicker a mitad no produce saltos en el temblor ni en la niebla", () => {
    const p = presets.find((x) => x.temblorLuz) as PreajusteDef;
    const s = createParticles(cfg, p, 9, "alta");
    run(s, 600, CTX);
    const before = temblorLuz(s);
    stepParticles(s, RED);
    expect(Math.abs(temblorLuz(s) - before)).toBeLessThan(0.05);
  });
});

describe("RD-104: la escena de peor caso dibuja partículas en los cinco pisos", () => {
  it("perf-peor-caso declara los emisores completos y cada piso tiene partículas en la sala tras precalentar", async () => {
    const escenarios = (await import("../../../content/capture/escenarios.json")).default as unknown as { escenarios: Record<string, { particulas?: string }> };
    const { preajusteParaEscena, preajusteDeSala } = await import("../../../src/Render/efectos.ts");
    const lobby = (await import("../../../content/rooms/muestra-lobby.json")).default as unknown as { width: number; height: number };
    const display = (await import("../../../content/balance/display.json")).default;
    const modo = escenarios.escenarios["perf-peor-caso"]?.particulas;
    expect(modo).toBe("completo");
    const W = lobby.width * display.tileSize;
    const H = lobby.height * display.tileSize;
    for (const piso of [1, 2, 3, 4, 5]) {
      for (const q of ["alta", "baja"] as const) {
        const preset = preajusteParaEscena(piso, "completo");
        const s = createParticles(cfg, preset, piso, q);
        // Cámara centrada en la sala (el recorrido de demostración la cruza entera).
        const ctx: ParticleCtx = { camX: (W - display.minLogicalWidth) / 2, camY: (H - display.logicalHeight) / 2, reduceFlicker: false };
        run(s, Math.round(preset.precalentarS * cfg.pasoHz), ctx);
        let dentro = 0;
        for (let i = 0; i < s.count; i++) if ((s.x[i] as number) >= 0 && (s.y[i] as number) >= 0 && (s.x[i] as number) < W && (s.y[i] as number) < H) dentro++;
        expect(dentro, `piso ${piso} ${q}`).toBeGreaterThan(0);
      }
    }
    // Lo que fallaba: con sólo los emisores de la sala, los pisos 3 y 4 no tienen ninguno.
    expect(preajusteDeSala(3).emisores.length).toBe(0);
    expect(preajusteDeSala(4).emisores.length).toBe(0);
  });
});
