/**
 * Colores de visual-style §5.1 que usa R-01 (patrón de prueba), como 0xRRGGBB.
 *
 * Provisional: cuando exista `assets/palette.json` (William, ronda 1 de R-03), estos valores se leen
 * de allí y este archivo desaparece. El sobrante `N0` de la página está en src/Client/styles.css.
 */
export const PALETTE = {
  N0: 0x0b0d12,
  N2: 0x22252d,
  N5: 0x62605a,
  N8: 0xe6e2d8,
  W3: 0xe0a24a,
} as const;

export type PaletteId = keyof typeof PALETTE;
