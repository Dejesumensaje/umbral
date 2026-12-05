import { describe, expect, it } from 'vitest';
import display from '../../content/balance/display.json';
import { assertValidDisplayConfig, fitPhysical, fitViewport, type DisplayConfig } from '../../src/Client/viewport';

/**
 * AC-10: cada fila de la tabla de ejemplos de visual-style §2, con los valores de display.json.
 * Columnas de la tabla: área disponible (px físicos) → escala, tipo, ancho lógico, sobrante.
 * El búfer de salida es el de docs/qa/validacion-escala-32px.md §1.
 */
interface Row {
  readonly label: string;
  readonly area: readonly [number, number];
  readonly scale: number;
  readonly integer: boolean;
  readonly logicalWidth: number;
  /** Sobrante total en px físicos [ancho, alto]. */
  readonly leftover: readonly [number, number];
  readonly buffer: readonly [number, number];
}

const TABLE: readonly Row[] = [
  { label: '1280 × 720', area: [1280, 720], scale: 2, integer: true, logicalWidth: 640, leftover: [0, 0], buffer: [1280, 720] },
  { label: '1920 × 1080', area: [1920, 1080], scale: 3, integer: true, logicalWidth: 640, leftover: [0, 0], buffer: [1920, 1080] },
  { label: '2400 × 1080 (Android 20:9, pantalla completa)', area: [2400, 1080], scale: 3, integer: true, logicalWidth: 800, leftover: [0, 0], buffer: [2400, 1080] },
  { label: '2532 × 1170 (iPhone 6,1″, pantalla completa)', area: [2532, 1170], scale: 3, integer: true, logicalWidth: 800, leftover: [132, 90], buffer: [2400, 1080] },
  { label: '2400 × 900 (Android 20:9 con barra de Chrome)', area: [2400, 900], scale: 2.5, integer: false, logicalWidth: 800, leftover: [400, 0], buffer: [2000, 900] },
  { label: '1334 × 750 (iPhone SE, pantalla completa)', area: [1334, 750], scale: 2, integer: true, logicalWidth: 667, leftover: [0, 30], buffer: [1334, 720] },
  { label: '1366 × 768 (portátil, sin barra)', area: [1366, 768], scale: 2, integer: true, logicalWidth: 683, leftover: [0, 48], buffer: [1366, 720] },
  { label: '2732 × 2048 (iPad 12,9″, 4:3)', area: [2732, 2048], scale: 4, integer: true, logicalWidth: 683, leftover: [0, 608], buffer: [2732, 1440] },
];

const config: DisplayConfig = display;

describe('display.json', () => {
  it('tiene los valores de visual-style §2', () => {
    expect(config).toMatchObject({
      logicalHeight: 360,
      minLogicalWidth: 640,
      maxLogicalWidth: 800,
      maxIntegerScaleLoss: 0.08,
    });
    expect(() => assertValidDisplayConfig(config)).not.toThrow();
  });

  it('rechaza un ancho máximo menor que el mínimo', () => {
    expect(() => assertValidDisplayConfig({ ...config, maxLogicalWidth: 600 })).toThrow(/maxLogicalWidth/);
  });
});

describe('fitPhysical: tabla de visual-style §2 (AC-10)', () => {
  it.each(TABLE)('$label', (row) => {
    const fit = fitPhysical(row.area[0], row.area[1], config);
    expect(fit.scale).toBeCloseTo(row.scale, 10);
    expect(fit.integer).toBe(row.integer);
    expect(fit.logicalWidth).toBe(row.logicalWidth);
    expect(fit.logicalHeight).toBe(360);
    expect([fit.bufferWidth, fit.bufferHeight]).toEqual(row.buffer);
    expect([row.area[0] - fit.bufferWidth, row.area[1] - fit.bufferHeight]).toEqual(row.leftover);
    // Sobrante repartido a los dos lados, en px físicos enteros.
    expect(fit.offsetX).toBe(Math.floor(row.leftover[0] / 2));
    expect(fit.offsetY).toBe(Math.floor(row.leftover[1] / 2));
  });

  it('2532 × 1170: K = 3,25 y la escala entera pierde un 7,7 %', () => {
    const fit = fitPhysical(2532, 1170, config);
    expect(fit.maxScale).toBeCloseTo(3.25, 10);
    expect((fit.maxScale - fit.scale) / fit.maxScale).toBeCloseTo(0.0769, 4);
  });

  it('2400 × 900: ×2 perdería un 20 %, así que queda fraccionaria', () => {
    const fit = fitPhysical(2400, 900, config);
    expect(fit.integer).toBe(false);
    expect((fit.maxScale - Math.floor(fit.maxScale)) / fit.maxScale).toBeCloseTo(0.2, 10);
  });
});

describe('fitViewport: px CSS × DPR', () => {
  it('800 × 360 CSS a DPR 3 equivale a 2400 × 1080 físicos', () => {
    const fit = fitViewport({ cssWidth: 800, cssHeight: 360, devicePixelRatio: 3 }, config);
    expect(fit).toEqual(fitPhysical(2400, 1080, config));
  });

  it('844 × 390 CSS a DPR 3 (iPhone 6,1″) equivale a 2532 × 1170 físicos', () => {
    const fit = fitViewport({ cssWidth: 844, cssHeight: 390, devicePixelRatio: 3 }, config);
    expect(fit.availableWidth).toBe(2532);
    expect(fit.availableHeight).toBe(1170);
    expect(fit.scale).toBe(3);
  });

  it('533 × 300 CSS a DPR 3 (caso de visual-style §8.2): K = 2,498, fraccionaria, ancho 640', () => {
    const fit = fitViewport({ cssWidth: 533, cssHeight: 300, devicePixelRatio: 3 }, config);
    expect(fit.maxScale).toBeCloseTo(2.498, 3);
    expect(fit.integer).toBe(false);
    expect(fit.logicalWidth).toBe(640);
  });

  it('DPR fraccionario: 411,43 × 914,29 CSS en horizontal a DPR 2,625 redondea a px físicos', () => {
    const fit = fitViewport({ cssWidth: 914.2857, cssHeight: 411.4286, devicePixelRatio: 2.625 }, config);
    expect(fit.availableWidth).toBe(2400);
    expect(fit.availableHeight).toBe(1080);
    expect(fit.scale).toBe(3);
  });

  it('el búfer nunca supera el área disponible', () => {
    for (let w = 320; w <= 3000; w += 37) {
      for (let h = 200; h <= 1500; h += 41) {
        const fit = fitPhysical(w, h, config);
        expect(fit.bufferWidth).toBeLessThanOrEqual(w);
        expect(fit.bufferHeight).toBeLessThanOrEqual(h);
        expect(fit.logicalWidth).toBeGreaterThanOrEqual(config.minLogicalWidth);
        expect(fit.logicalWidth).toBeLessThanOrEqual(config.maxLogicalWidth);
        if (fit.integer) {
          expect(Number.isInteger(fit.scale)).toBe(true);
          expect(fit.bufferWidth).toBe(fit.logicalWidth * fit.scale);
        }
      }
    }
  });

  it('viewport vacío: escala 0 y búfer vacío, sin dividir por cero', () => {
    const fit = fitViewport({ cssWidth: 0, cssHeight: 0, devicePixelRatio: 2 }, config);
    expect(fit.scale).toBe(0);
    expect(fit.bufferWidth).toBe(0);
    expect(fit.bufferHeight).toBe(0);
  });
});
