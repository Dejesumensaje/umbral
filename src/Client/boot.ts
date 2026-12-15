// Arranque del render con su caída: sin WebGL (o si el renderer no se puede crear) se
// muestra el aviso en DOM simple y no queda un canvas vacío (spec R-03 AC-11).
// Las dependencias se inyectan para poder probarlo sin navegador.
import { showNoWebglNotice } from "./noWebglNotice.ts";

export interface BootDeps<R> {
  /** `?debug&sinwebgl=1`. */
  forceNoWebgl: boolean;
  detectWebgl: () => boolean;
  createRenderer: () => Promise<R>;
  stage: HTMLElement;
  canvas: HTMLElement;
  onError?: (error: unknown) => void;
}

export type BootResult<R> = { kind: "ok"; renderer: R } | { kind: "sin-webgl"; notice: HTMLElement; motivo: "forzado" | "sin-soporte" | "error-al-crear" };

export async function bootRenderer<R>(d: BootDeps<R>): Promise<BootResult<R>> {
  const fail = (motivo: "forzado" | "sin-soporte" | "error-al-crear"): BootResult<R> => ({ kind: "sin-webgl", notice: showNoWebglNotice(d.stage, d.canvas), motivo });
  if (d.forceNoWebgl) return fail("forzado");
  if (!d.detectWebgl()) return fail("sin-soporte");
  try {
    return { kind: "ok", renderer: await d.createRenderer() };
  } catch (error) {
    d.onError?.(error);
    return fail("error-al-crear");
  }
}
