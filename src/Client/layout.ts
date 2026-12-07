import { fitViewport, type DisplayConfig, type ViewportFit } from "./viewport.ts";
import { measureViewport, watchViewport } from "./viewportDom.ts";

export type MeasuredViewport = ReturnType<typeof measureViewport>;

/**
 * Ajuste del canvas del mundo con la regla de R-01 (spec R-01 «Escala», D-03): mide el viewport
 * visible, aplica `fitViewport`, coloca el canvas y avisa con el resultado; repite cada vez que el
 * viewport puede haber cambiado. Lo comparten el juego (main.ts) y la página de medición.
 */
export function bindWorldCanvas(
  canvas: HTMLCanvasElement,
  config: DisplayConfig,
  onFit: (fit: ViewportFit, viewport: MeasuredViewport) => void,
): void {
  const layout = (): void => {
    const viewport = measureViewport();
    const fit = fitViewport(viewport, config);
    const dpr = viewport.devicePixelRatio;

    // El canvas ocupa exactamente el búfer: su tamaño CSS es búfer / DPR y su posición cae en un
    // píxel físico entero, para que el navegador lo componga 1:1 sin reescalarlo.
    // visualViewport.offset* puede ser fraccionario (zoom con pellizco): se lleva a px físicos enteros.
    canvas.style.left = `${(Math.round(viewport.offsetLeft * dpr) + fit.offsetX) / dpr}px`;
    canvas.style.top = `${(Math.round(viewport.offsetTop * dpr) + fit.offsetY) / dpr}px`;
    canvas.style.width = `${fit.bufferWidth / dpr}px`;
    canvas.style.height = `${fit.bufferHeight / dpr}px`;

    onFit(fit, viewport);
  };

  layout();
  watchViewport(layout);
}
