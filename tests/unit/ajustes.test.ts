import { describe, expect, it } from "vitest";
import config from "../../content/balance/settings.json";
import sistema from "../../content/text/sistema.json";
import { watchContextLoss } from "../../src/Client/contextLoss.ts";
import { NOTICE_COLORS } from "../../src/Client/noWebglNotice.ts";
import { applyUrlOverrides, SettingsStore, type KeyValueStorage } from "../../src/Client/storage/settingsStore.ts";
import { detectWebgl, shouldForceNoWebgl } from "../../src/Client/webglSupport.ts";
import { DEFAULT_SETTINGS, deserializeSettings, MIGRATIONS, serializeSettings, type Settings } from "../../src/Game/Settings.ts";

class FakeStorage implements KeyValueStorage {
  data = new Map<string, string>();
  getItem(k: string): string | null {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    this.data.set(k, v);
  }
}
const custom: Settings = { reduceFlicker: true, highContrastInteractables: true, quality: "baja" };

describe("Settings (núcleo)", () => {
  it("ida y vuelta", () => {
    expect(deserializeSettings(serializeSettings(custom, 1), 1)).toEqual(custom);
  });
  it("datos corruptos o vacíos → defecto", () => {
    for (const t of [null, undefined, "", "{no json", "42", "null", "[]", '{"version":1}', '{"version":"1","data":{}}']) {
      expect(deserializeSettings(t, 1)).toEqual(DEFAULT_SETTINGS);
    }
  });
  it("campos inválidos caen a defecto campo a campo", () => {
    const t = JSON.stringify({ version: 1, data: { reduceFlicker: true, highContrastInteractables: "sí", quality: "ultra" } });
    expect(deserializeSettings(t, 1)).toEqual({ ...DEFAULT_SETTINGS, reduceFlicker: true });
  });
  it("versión posterior → defecto; anterior sin migración → defecto", () => {
    expect(deserializeSettings(serializeSettings(custom, 3), 2)).toEqual(DEFAULT_SETTINGS);
    expect(deserializeSettings(serializeSettings(custom, 1), 2)).toEqual(DEFAULT_SETTINGS);
  });
  it("versión anterior con migración la aplica", () => {
    MIGRATIONS[1] = (d) => ({ ...(d as object), quality: "baja" });
    try {
      expect(deserializeSettings(serializeSettings(DEFAULT_SETTINGS, 1), 2).quality).toBe("baja");
    } finally {
      delete MIGRATIONS[1];
    }
  });
  it("una migración que lanza → defecto", () => {
    MIGRATIONS[1] = () => {
      throw new Error("x");
    };
    try {
      expect(deserializeSettings(serializeSettings(custom, 1), 2)).toEqual(DEFAULT_SETTINGS);
    } finally {
      delete MIGRATIONS[1];
    }
  });
});

describe("SettingsStore", () => {
  it("persiste y recarga con la clave de content/balance", () => {
    const fs = new FakeStorage();
    expect(new SettingsStore(fs).save(custom)).toBe(true);
    expect(fs.data.has(config.storageKey)).toBe(true);
    expect(new SettingsStore(fs).load()).toEqual(custom);
  });
  it("lanza al escribir (lleno) → false, sin reventar", () => {
    const s = new SettingsStore({ getItem: () => null, setItem: () => { throw new Error("QuotaExceededError"); } });
    expect(s.save(custom)).toBe(false);
    expect(s.lastSaveFailed).toBe(true);
    expect(s.load()).toEqual(DEFAULT_SETTINGS);
  });
  it("lanza al leer, o no hay almacenamiento → defecto", () => {
    expect(new SettingsStore({ getItem: () => { throw new Error("bloqueado"); }, setItem: () => {} }).load()).toEqual(DEFAULT_SETTINGS);
    const none = new SettingsStore(null);
    expect(none.load()).toEqual(DEFAULT_SETTINGS);
    expect(none.save(custom)).toBe(false);
  });
  it("texto corrupto guardado → defecto", () => {
    const fs = new FakeStorage();
    fs.setItem(config.storageKey, "{{{");
    expect(new SettingsStore(fs).load()).toEqual(DEFAULT_SETTINGS);
  });
  it("parámetros de URL sobrescriben y se sanean", () => {
    const r = applyUrlOverrides(DEFAULT_SETTINGS, new URLSearchParams("calidad=baja&parpadeo=1&contraste=x"));
    expect(r).toEqual({ reduceFlicker: true, highContrastInteractables: false, quality: "baja" });
    expect(applyUrlOverrides(custom, new URLSearchParams(""))).toEqual(custom);
  });
});

describe("WebGL (AC-11)", () => {
  it("detecta soporte, ausencia y excepciones", () => {
    expect(detectWebgl(() => ({ getContext: (t) => (t === "webgl2" ? {} : null) }))).toBe(true);
    expect(detectWebgl(() => ({ getContext: (t) => (t === "webgl" ? {} : null) }))).toBe(true);
    expect(detectWebgl(() => ({ getContext: () => null }))).toBe(false);
    expect(detectWebgl(() => { throw new Error("x"); })).toBe(false);
  });
  it("?sinwebgl=1 sólo cuenta con ?debug", () => {
    expect(shouldForceNoWebgl(new URLSearchParams("debug&sinwebgl=1"))).toBe(true);
    expect(shouldForceNoWebgl(new URLSearchParams("sinwebgl=1"))).toBe(false);
  });
  it("texto breve y contraste ≥ 4,5:1", () => {
    expect(sistema.noWebgl.titulo.length).toBeGreaterThan(0);
    expect(sistema.noWebgl.cuerpo.length).toBeLessThanOrEqual(160);
    const lum = (hex: string): number => {
      const [r, g, b] = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      }) as [number, number, number];
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const [a, b] = [lum(NOTICE_COLORS.fg), lum(NOTICE_COLORS.bg)];
    expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("pérdida de contexto", () => {
  function fakeCanvas() {
    const ls = new Map<string, (e: { preventDefault(): void }) => void>();
    return {
      ls,
      addEventListener: (t: string, f: (e: { preventDefault(): void }) => void) => void ls.set(t, f),
      removeEventListener: (t: string) => void ls.delete(t),
      fire(t: string) {
        let prevented = false;
        ls.get(t)?.({ preventDefault: () => { prevented = true; } });
        return prevented;
      },
    };
  }
  it("perdido → restaurado, en orden y sin duplicar", () => {
    const c = fakeCanvas();
    const log: string[] = [];
    const w = watchContextLoss(c, { onLost: () => log.push("lost"), onRestored: () => log.push("restored") });
    expect(c.fire("webglcontextrestored")).toBe(false); // restaurado sin pérdida previa: se ignora
    expect(c.fire("webglcontextlost")).toBe(true); // preventDefault
    c.fire("webglcontextlost");
    expect(w.lost()).toBe(true);
    c.fire("webglcontextrestored");
    expect(w.lost()).toBe(false);
    expect(log).toEqual(["lost", "restored"]);
    w.dispose();
    expect(c.ls.size).toBe(0);
  });
});
