import type { ViewportInput } from './viewport';

/**
 * Adaptador del navegador para la regla de escala: mide el viewport visible y avisa cuando cambia.
 * Fuentes de cambio (render-notas §3): visualViewport (barras de Safari), resize, orientationchange
 * y cambio de devicePixelRatio (zoom del navegador, otro monitor).
 */

export function measureViewport(): ViewportInput & { offsetLeft: number; offsetTop: number } {
  const vv = window.visualViewport;
  return {
    cssWidth: vv?.width ?? window.innerWidth,
    cssHeight: vv?.height ?? window.innerHeight,
    devicePixelRatio: window.devicePixelRatio || 1,
    offsetLeft: vv?.offsetLeft ?? 0,
    offsetTop: vv?.offsetTop ?? 0,
  };
}

/** Llama a `onChange` (como mucho una vez por frame) cada vez que puede haber cambiado el viewport. */
export function watchViewport(onChange: () => void): void {
  let scheduled = false;
  const schedule = (): void => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      onChange();
    });
  };

  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', schedule);
  window.visualViewport?.addEventListener('resize', schedule);
  window.visualViewport?.addEventListener('scroll', schedule);

  // El DPR no dispara `resize` en todos los navegadores: se vigila con una media query que se
  // vuelve a crear con el valor nuevo cada vez que cambia.
  let dprQuery: MediaQueryList | null = null;
  const watchDpr = (): void => {
    dprQuery?.removeEventListener('change', onDprChange);
    dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    dprQuery.addEventListener('change', onDprChange);
  };
  function onDprChange(): void {
    watchDpr();
    schedule();
  }
  watchDpr();
}

/**
 * Tamaño real del canvas en px físicos según el navegador (ResizeObserver con
 * `device-pixel-content-box`). Sirve para comprobar en el overlay que el navegador no reescala el
 * búfer. Safari no lo soporta: entonces se informa `null`.
 */
export function observeCanvasDeviceSize(
  canvas: HTMLCanvasElement,
  onSize: (size: { width: number; height: number } | null) => void,
): void {
  if (typeof ResizeObserver === 'undefined') {
    onSize(null);
    return;
  }
  const observer = new ResizeObserver((entries) => {
    const box = entries[0]?.devicePixelContentBoxSize?.[0];
    onSize(box ? { width: box.inlineSize, height: box.blockSize } : null);
  });
  try {
    observer.observe(canvas, { box: 'device-pixel-content-box' });
  } catch {
    observer.disconnect();
    onSize(null);
  }
}
