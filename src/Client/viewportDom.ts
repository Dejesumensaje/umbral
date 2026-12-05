import { isPortrait, type Size } from "./viewport.ts";

function cssSize(): Size {
  const vv = window.visualViewport;
  return vv ? { width: vv.width, height: vv.height } : { width: window.innerWidth, height: window.innerHeight };
}

/**
 * Mide el canvas en píxeles físicos y avisa en cada cambio. Usa
 * `devicePixelContentBoxSize` cuando existe; si no, round(css × dpr).
 * Devuelve una función para desuscribir.
 */
export function bindViewport(canvas: HTMLCanvasElement, rotateNotice: HTMLElement, onResize: (device: Size) => void): () => void {
  let last = { width: 0, height: 0 };
  const emit = (dev: Size): void => {
    if (dev.width === last.width && dev.height === last.height) return;
    last = dev;
    onResize(dev);
  };
  const fallback = (): void => {
    const portrait = isPortrait(cssSize());
    rotateNotice.hidden = !portrait;
    canvas.style.visibility = portrait ? "hidden" : "visible";
    const r = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    emit({ width: Math.max(1, Math.round(r.width * dpr)), height: Math.max(1, Math.round(r.height * dpr)) });
  };
  const ro = new ResizeObserver((entries) => {
    const e = entries[0];
    const box = e?.devicePixelContentBoxSize?.[0];
    const dpr = window.devicePixelRatio || 1;
    const css = e?.contentRect;
    // Con emulación de DPR (Playwright, DevTools) devicePixelContentBoxSize puede ignorar el
    // factor; si discrepa más de 2 px de round(css × dpr), manda el cálculo con dpr.
    const consistent = !!box && !!css && Math.abs(box.inlineSize - Math.round(css.width * dpr)) <= 2;
    if (box && consistent) {
      const portrait = isPortrait(cssSize());
      rotateNotice.hidden = !portrait;
      canvas.style.visibility = portrait ? "hidden" : "visible";
      emit({ width: box.inlineSize, height: box.blockSize });
    } else fallback();
  });
  try {
    ro.observe(canvas, { box: "device-pixel-content-box" });
  } catch {
    ro.observe(canvas);
  }
  fallback();
  window.addEventListener("orientationchange", fallback);
  window.visualViewport?.addEventListener("resize", fallback);
  return () => {
    ro.disconnect();
    window.removeEventListener("orientationchange", fallback);
    window.visualViewport?.removeEventListener("resize", fallback);
  };
}
