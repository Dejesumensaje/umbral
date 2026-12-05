import display from '../../content/balance/display.json';
import uiText from '../../content/text/ui.json';
import { WorldRenderer } from '../Render/WorldRenderer';
import { applyUiText, formatDebugInfo, isDebugEnabled, showDebugOverlay } from './ui';
import { assertValidDisplayConfig, fitViewport, type ViewportFit } from './viewport';
import { measureViewport, observeCanvasDeviceSize, watchViewport } from './viewportDom';
import './styles.css';

/** Arranque web (harness §8, src/Client): une medición del viewport, regla de escala, render y UI. */
async function start(): Promise<void> {
  console.info(`[umbral] build ${__BUILD_SHA__}`);

  assertValidDisplayConfig(display);
  applyUiText(uiText);

  const canvas = document.getElementById('world');
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error('index.html: falta el canvas #world');

  const world = await WorldRenderer.create(canvas, display.minLogicalWidth);
  const debug = isDebugEnabled(window.location.search);

  let lastFit: ViewportFit | null = null;
  let lastViewport = measureViewport();
  let canvasDeviceSize: { width: number; height: number } | null = null;

  const refreshDebug = (): void => {
    if (!debug || !lastFit) return;
    showDebugOverlay(
      formatDebugInfo({
        sha: __BUILD_SHA__,
        viewport: lastViewport,
        fit: lastFit,
        canvasDeviceSize,
        renderer: world.backendName,
        userAgent: navigator.userAgent,
      }),
    );
  };

  const layout = (): void => {
    const viewport = measureViewport();
    const fit = fitViewport(viewport, display);
    const dpr = viewport.devicePixelRatio;

    // El canvas ocupa exactamente el búfer: su tamaño CSS es búfer / DPR y su posición cae en un
    // píxel físico entero, para que el navegador lo componga 1:1 sin reescalarlo.
    // visualViewport.offset* puede ser fraccionario (zoom con pellizco): se lleva a px físicos enteros.
    canvas.style.left = `${(Math.round(viewport.offsetLeft * dpr) + fit.offsetX) / dpr}px`;
    canvas.style.top = `${(Math.round(viewport.offsetTop * dpr) + fit.offsetY) / dpr}px`;
    canvas.style.width = `${fit.bufferWidth / dpr}px`;
    canvas.style.height = `${fit.bufferHeight / dpr}px`;

    world.render(fit);
    lastFit = fit;
    lastViewport = viewport;
    refreshDebug();
  };

  if (debug) {
    observeCanvasDeviceSize(canvas, (size) => {
      canvasDeviceSize = size;
      refreshDebug();
    });
  }

  layout();
  watchViewport(layout);
  // Sin bucle de render en R-01: tras perder y recuperar el contexto WebGL (pestaña en segundo plano
  // en móvil) hay que volver a dibujar.
  canvas.addEventListener('webglcontextrestored', () => requestAnimationFrame(layout));
}

start().catch((error: unknown) => {
  console.error('[umbral] no se pudo arrancar', error);
});
