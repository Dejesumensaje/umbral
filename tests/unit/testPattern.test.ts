import { describe, expect, it } from 'vitest';
import { buildTestPattern, testPatternBlocksOrigin, type TestPatternColors } from '../../src/Render/testPattern';

const COLORS: TestPatternColors = { background: 0x000010, dark: 0x000020, light: 0x0000f0, tick: 0x000030, safeArea: 0x0000a0 };

function pixelAt(pixels: Uint8Array, width: number, x: number, y: number): number {
  const i = (y * width + x) * 4;
  return (pixels[i]! << 16) | (pixels[i + 1]! << 8) | pixels[i + 2]!;
}

describe('patrón de prueba de 1 px lógico', () => {
  it('cubre el mundo entero, opaco, con borde de 1 px', () => {
    const size = { width: 640, height: 360, safeWidth: 640 };
    const px = buildTestPattern(size, COLORS);
    expect(px.length).toBe(640 * 360 * 4);
    for (let i = 3; i < px.length; i += 4) if (px[i] !== 255) throw new Error(`alfa ${px[i]} en ${i}`);
    for (const [x, y] of [[0, 0], [639, 0], [0, 359], [639, 359], [320, 0], [320, 359], [0, 180], [639, 180]] as const) {
      expect(pixelAt(px, 640, x, y)).toBe(COLORS.light);
    }
    expect(pixelAt(px, 640, 20, 305)).toBe(COLORS.background);
  });

  it('marca el área segura sólo si el mundo es más ancho', () => {
    const narrow = buildTestPattern({ width: 640, height: 360, safeWidth: 640 }, COLORS);
    expect([...Array(640).keys()].some((x) => pixelAt(narrow, 640, x, 200) === COLORS.safeArea)).toBe(false);

    const wide = buildTestPattern({ width: 800, height: 360, safeWidth: 640 }, COLORS);
    expect(pixelAt(wide, 800, 80, 200)).toBe(COLORS.safeArea);
    expect(pixelAt(wide, 800, 719, 200)).toBe(COLORS.safeArea);
    expect(pixelAt(wide, 800, 81, 200)).toBe(COLORS.background);
  });

  it('el primer bloque es un damero de 1 px', () => {
    const size = { width: 683, height: 360, safeWidth: 640 };
    const px = buildTestPattern(size, COLORS);
    const { x, y } = testPatternBlocksOrigin(size);
    for (let dy = 0; dy < 4; dy++) {
      for (let dx = 0; dx < 4; dx++) {
        expect(pixelAt(px, 683, x + dx, y + dy)).toBe((dx + dy) % 2 === 0 ? COLORS.light : COLORS.dark);
      }
    }
  });
});
