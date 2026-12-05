export interface ContextLossTarget {
  addEventListener(type: string, listener: (e: { preventDefault(): void }) => void): void;
  removeEventListener(type: string, listener: (e: { preventDefault(): void }) => void): void;
}

export interface ContextLossCallbacks {
  /** Pausar el bucle. */
  onLost(): void;
  /** Reconstruir recursos y reanudar el bucle. */
  onRestored(): void;
}

/**
 * Escucha `webglcontextlost`/`webglcontextrestored` en el canvas. En `lost` llama a
 * `preventDefault()` (sin él el navegador no intentará restaurar) y pausa. Devuelve `dispose`.
 */
export function watchContextLoss(canvas: ContextLossTarget, cb: ContextLossCallbacks): { readonly lost: () => boolean; dispose(): void } {
  let lost = false;
  const onLost = (e: { preventDefault(): void }): void => {
    e.preventDefault();
    if (lost) return;
    lost = true;
    cb.onLost();
  };
  const onRestored = (): void => {
    if (!lost) return;
    lost = false;
    cb.onRestored();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  return {
    lost: () => lost,
    dispose() {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
    },
  };
}
