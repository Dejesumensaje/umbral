// Fixture de AC-07 (spec R-01): viola la frontera del núcleo a propósito.
// No está en src/Game, no lo compila ningún tsconfig ni entra en el build: sólo lo lee
// tests/unit/boundaries.test.ts para comprobar que el detector lo nombra.
import { Sprite } from 'pixi.js';
import { fitViewport } from '../../../../../src/Client/viewport';
import { helper } from './permitido';

export function rompeLaFrontera(): number {
  const ancho = window.innerWidth;
  document.title = 'x';
  return ancho + helper() + (Sprite ? 1 : 0) + (fitViewport ? 1 : 0);
}
