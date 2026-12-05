import { fitLetterbox, isPortrait, type Size } from "./viewport.ts";

function availableSize(): Size {
  const vv = window.visualViewport;
  return vv ? { width: vv.width, height: vv.height } : { width: window.innerWidth, height: window.innerHeight };
}

/** Aplica el ajuste al DOM. Devuelve una función para desuscribir. */
export function bindViewport(canvas: HTMLCanvasElement, rotateNotice: HTMLElement, design: Size): () => void {
  const apply = (): void => {
    const avail = availableSize();
    const portrait = isPortrait(avail);
    rotateNotice.hidden = !portrait;
    canvas.style.display = portrait ? "none" : "block";
    if (portrait) return;
    const fit = fitLetterbox(avail, design);
    canvas.style.width = `${Math.floor(fit.width)}px`;
    canvas.style.height = `${Math.floor(fit.height)}px`;
    canvas.style.left = `${Math.floor(fit.offsetX)}px`;
    canvas.style.top = `${Math.floor(fit.offsetY)}px`;
  };
  apply();
  window.addEventListener("resize", apply);
  window.addEventListener("orientationchange", apply);
  window.visualViewport?.addEventListener("resize", apply);
  return () => {
    window.removeEventListener("resize", apply);
    window.removeEventListener("orientationchange", apply);
    window.visualViewport?.removeEventListener("resize", apply);
  };
}
