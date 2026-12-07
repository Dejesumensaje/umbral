// AC-01 / AC-05 (lógica pura): balizas de luz mínima, marca de selección y señal de
// salida. Los píxeles los mide la captura; aquí se fijan las reglas que no dependen del GPU.
import { describe, expect, it } from "vitest";
import display from "../../../content/balance/display.json";
import lightJson from "../../../content/balance/light.json";
import uiJson from "../../../content/balance/ui.json";
import type { LightConfig, UiConfig } from "../../../src/Render/config.ts";
import { colorRgb01 } from "../../../src/Render/palette.ts";
import paletteJson from "../../../assets/palette.json";
import {
  ambientFloor,
  contactCrossoverFloor,
  contactLineLuminance,
  contactSeparation,
  contourDarkLuminance,
  contourMaxLuminance,
  contrastRatio,
  exitSign,
  frameBeacons,
  grayLuminance,
  MAX_BEACONS,
  relativeLuminance,
  selectionMark,
  selectionPulse,
} from "../../../src/Render/legibility.ts";

const leg = (lightJson as unknown as LightConfig).legibility;
const ui = uiJson as unknown as UiConfig;
const TILE = display.tileSize;
const player = { x: 300, y: 200 };

describe("balizas de luz mínima", () => {
  it("la luz ambiente nunca es 0 y sube con contraste reforzado", () => {
    expect(leg.ambientMin).toBeGreaterThan(0);
    expect(ambientFloor(leg, false)).toBe(leg.ambientMin);
    expect(ambientFloor(leg, true)).toBe(leg.ambientMinHighContrast);
    expect(leg.ambientMinHighContrast).toBeGreaterThan(leg.ambientMin);
  });

  it("toda baliza garantiza al menos la luz ambiente mínima (en ambos modos)", () => {
    for (const hc of [false, true]) {
      const bs = frameBeacons({ player, interactable: { x: 10, y: 10 }, exit: { x: 50, y: 5 }, highContrast: hc }, leg);
      expect(bs.map((b) => b.kind).sort()).toEqual(["exit", "interactable", "player", "player"]);
      for (const b of bs) {
        expect(b.minLight, b.kind).toBeGreaterThanOrEqual(ambientFloor(leg, hc));
        expect(b.radiusPx).toBeGreaterThan(0);
        expect(b.innerFraction).toBeGreaterThan(0);
        expect(b.innerFraction).toBeLessThanOrEqual(1);
      }
    }
    expect(leg.playerBeacon.silhouetteMinLight).toBeGreaterThanOrEqual(leg.ambientMinHighContrast);
  });

  it("contraste reforzado sube la luz del interactuable seleccionado", () => {
    const ib = leg.interactableBeacon;
    expect(ib.minLightHighContrast).toBeGreaterThan(ib.minLight);
    const at = (hc: boolean): number => frameBeacons({ player, interactable: { x: 1, y: 1 }, exit: null, highContrast: hc }, leg).find((b) => b.kind === "interactable")?.minLight ?? -1;
    expect(at(true)).toBe(ib.minLightHighContrast);
    expect(at(false)).toBe(ib.minLight);
  });

  it("sin interactuable ni salida sólo queda la luz de lectura de Daniel, centrada en él", () => {
    const bs = frameBeacons({ player, interactable: null, exit: null, highContrast: false }, leg);
    expect(bs.every((b) => b.kind === "player")).toBe(true);
    expect(bs.length).toBe(2);
    for (const b of bs) expect(b.x).toBe(player.x);
  });

  it("ES-101 / DL-105: la luz de lectura es un charco (meseta ≤ 48 px, radio ≤ 100 px), no un disco", () => {
    const b = frameBeacons({ player, interactable: null, exit: null, highContrast: false }, leg)[0];
    if (!b) throw new Error("sin baliza");
    expect(b.radiusPx * b.innerFraction).toBeLessThanOrEqual(48);
    expect(b.radiusPx).toBeLessThanOrEqual(100);
    const core = leg.playerCoreBeacon;
    expect(core.radiusPx).toBeLessThanOrEqual(b.radiusPx);
    // DL-106: la baliza de salida se limita al marco de la señal.
    expect(leg.exitBeacon.radiusPx).toBeLessThanOrEqual(16);
  });

  it("DL-101 / ES-201: canto claro + contorno N0 separan ≥ 3:1 a brillo pleno sobre cualquier suelo", () => {
    const l = leg.contactLine.light!;
    const dark = contourDarkLuminance(leg.contactLine.color);
    for (let f = 0.005; f <= 0.9; f += 0.005) {
      expect(contactSeparation(f, l, dark), `suelo ${f.toFixed(3)}`).toBeGreaterThanOrEqual(3);
    }
    // El peor suelo es el de cruce: ahí canto y contorno dan la misma razón.
    const fx = contactCrossoverFloor(l, dark);
    expect(fx).toBeGreaterThan(0);
    expect(fx).toBeLessThan(1);
    expect(contrastRatio(contactLineLuminance(fx, l), fx)).toBeCloseTo(contrastRatio(fx, dark), 3);
    expect(contactSeparation(fx, l, dark)).toBeGreaterThanOrEqual(3);
    // Con el brillo simulado (50 %), el canto da la razón objetivo mientras no toca su tope.
    const f = 0.02;
    expect(contrastRatio(contactLineLuminance(f, l), f, l.brightness)).toBeCloseTo(Math.min(l.targetRatio, contrastRatio(l.maxLuminance, f, l.brightness)), 6);
  });

  it("ES-201 / DL-201: el canto no se confunde con el anillo de selección (≥ 1,4:1 frente a W4) ni usa N8", () => {
    const l = leg.contactLine.light!;
    const lum = (id: string): number => relativeLuminance(colorRgb01(id));
    // El tope del canto vale en luminancia y en gris (el shader lo aplica a los dos).
    expect(contrastRatio(lum(ui.colors.selection), l.maxLuminance)).toBeGreaterThanOrEqual(1.4);
    expect(contrastRatio(grayLuminance(colorRgb01(ui.colors.selection)), l.maxLuminance)).toBeGreaterThanOrEqual(1.4);
    expect(l.maxLuminance).toBeLessThan(lum("N8"));
  });

  it("ES-201: el umbral de contorno separa N0 / X-negro de todo otro color de asset de la paleta", () => {
    const l = leg.contactLine.light!;
    const max = contourMaxLuminance(l.contourColors);
    const colores = (paletteJson as { colores: { id: string; uso: string }[] }).colores;
    for (const c of colores) {
      const v = relativeLuminance(colorRgb01(c.id));
      if (l.contourColors.includes(c.id)) expect(v, c.id).toBeLessThanOrEqual(max);
      else if (c.uso === "asset") expect(v, c.id).toBeGreaterThan(max);
    }
    // El shader busca el tono del material en un bucle de 8 píxeles como mucho.
    expect(Number.isInteger(l.materialSamplePx)).toBe(true);
    expect(l.materialSamplePx).toBeGreaterThanOrEqual(0);
    expect(l.materialSamplePx).toBeLessThanOrEqual(8);
  });

  it("DL-101: la lectura a ≤ 3 tiles sale del canto de contacto, que cubre los 3 tiles", () => {
    const l = leg.contactLine.light;
    if (!l) throw new Error("sin canto de contacto");
    expect(l.radiusPx).toBeGreaterThanOrEqual(3 * TILE);
    expect(l.targetRatio).toBeGreaterThanOrEqual(3);
    expect(l.brightness).toBeGreaterThan(0);
    expect(l.brightness).toBeLessThanOrEqual(1);
  });

  it("DL-5: la baliza de Daniel sube hacia la cabeza (≥ 8 px) o tiene radio ≥ 40", () => {
    const pb = leg.playerBeacon;
    expect((pb.offsetYPx ?? 0) <= -8 || pb.radiusPx >= 40).toBe(true);
  });

  it("DL-1 / ES-17: la luz de lectura es neutra o fría en todos los pisos (no cuenta como foco cálido)", () => {
    // Criterio de píxel cálido de la rúbrica (diagnóstico de la ronda 1): R − B > 40 sobre 255.
    const CALIDO = 40;
    const pisos = Object.values(import.meta.glob<{ floor: number; legibilityColor?: string }>("../../../content/atmosphere/piso-*.json", { eager: true, import: "default" }));
    expect(pisos.length).toBeGreaterThan(0);
    for (const a of [{ floor: 0, legibilityColor: leg.beaconColor }, ...pisos]) {
      const [r, , b] = colorRgb01(a.legibilityColor ?? leg.beaconColor);
      expect(Math.round(255 * (r - b)), `piso ${a.floor}: ${a.legibilityColor}`).toBeLessThan(CALIDO);
    }
  });

  it("caben en el shader: el frame más cargado no pasa de MAX_BEACONS", () => {
    expect(frameBeacons({ player, interactable: player, exit: player, highContrast: true }, leg).length).toBeLessThanOrEqual(MAX_BEACONS);
  });
});

describe("marca de selección (AC-05)", () => {
  const sprite = { x: 100, y: 80, w: 24, h: 30 };

  it("anillo de selección de 1 px entre contorno, por fuera del sprite, sin taparlo", () => {
    const m = selectionMark(sprite, ui, false);
    expect(m.rings.map((r) => r.role)).toEqual(["outline", "selection"]);
    const pad = ui.selection.padPx;
    expect(m.rings[0]).toMatchObject({ x: sprite.x - pad, y: sprite.y - pad, w: sprite.w + 2 * pad, h: sprite.h + 2 * pad });
    for (const r of m.rings) {
      expect(r.x).toBeLessThanOrEqual(sprite.x - 1);
      expect(r.x + r.w).toBeGreaterThanOrEqual(sprite.x + sprite.w + 1);
    }
    expect(ui.selection.bracketGapPx).toBeGreaterThan(1);
    expect(m.bounds).toEqual({ x: m.brackets.x, y: m.brackets.y, w: m.brackets.w, h: m.brackets.h });
  });

  it("contraste reforzado: triple anillo contorno–selección–contorno y corchetes más separados", () => {
    const a = selectionMark(sprite, ui, false);
    const b = selectionMark(sprite, ui, true);
    expect(b.rings.map((r) => r.role)).toEqual(["outline", "selection", "outline"]);
    expect(b.bounds.w).toBeGreaterThan(a.bounds.w);
    // Los corchetes no pisan el anillo exterior.
    const outer = b.rings[2];
    if (!outer) throw new Error("sin anillo exterior");
    expect(b.brackets.x).toBeLessThan(outer.x);
  });

  it("DL-4: el pulso no baja de su mínimo, tarda ≥ 1,5 s y se apaga con Reducir parpadeo", () => {
    expect(ui.selectionPulsePeriodS).toBeGreaterThanOrEqual(1.5);
    expect(ui.selectionPulseMinAlpha).toBeGreaterThan(0);
    let lo = 1;
    let hi = 0;
    for (let i = 0; i <= 200; i++) {
      const a = selectionPulse((i / 200) * ui.selectionPulsePeriodS, ui, true, false);
      lo = Math.min(lo, a);
      hi = Math.max(hi, a);
      expect(selectionPulse(i / 10, ui, true, true)).toBe(1);
      expect(selectionPulse(i / 10, ui, false, false)).toBe(1);
    }
    expect(hi).toBeCloseTo(1, 6);
    expect(lo).toBeCloseTo(ui.selectionPulseMinAlpha, 6);
  });
});

describe("señal de salida (AC-01, DL-2; AC-109: antes mal etiquetado AC-06)", () => {
  it("≥ 24 × 16 px con marco de 2 px y panel pleno", () => {
    const s = exitSign({ x: 200, y: 40, open: true }, ui);
    expect(s.frame.w).toBeGreaterThanOrEqual(24);
    expect(s.frame.h).toBeGreaterThanOrEqual(16);
    expect(ui.exitSign.framePx).toBeGreaterThanOrEqual(2);
    expect(s.panel).toEqual({ x: s.frame.x + 2, y: s.frame.y + 2, w: s.frame.w - 4, h: s.frame.h - 4 });
    expect(Number.isInteger(s.frame.x)).toBe(true);
  });

  it("el estado se lee por forma, no por color: pictogramas distintos y dentro del panel", () => {
    const area = (rs: { w: number; h: number }[]): number => rs.reduce((a, r) => a + r.w * r.h, 0);
    for (const open of [true, false]) {
      const s = exitSign({ x: 200, y: 40, open }, ui);
      expect(s.pictogram.length).toBeGreaterThan(0);
      for (const r of s.pictogram) {
        expect(r.x).toBeGreaterThanOrEqual(s.panel.x);
        expect(r.y).toBeGreaterThanOrEqual(s.panel.y);
        expect(r.x + r.w).toBeLessThanOrEqual(s.panel.x + s.panel.w);
        expect(r.y + r.h).toBeLessThanOrEqual(s.panel.y + s.panel.h);
      }
      // Pictograma legible, pero el panel sigue dominando.
      expect(area(s.pictogram)).toBeGreaterThanOrEqual(20);
      expect(area(s.pictogram)).toBeLessThan(0.5 * s.panel.w * s.panel.h);
    }
    expect(ui.exitSign.pictogram.open).not.toEqual(ui.exitSign.pictogram.closed);
    expect(ui.colors.exitPanel).not.toBe(ui.colors.exitPictogram);
  });
});
