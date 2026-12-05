import type { ViewportFit, ViewportInput } from './viewport';

/**
 * Capa de UI nativa (visual-style §4.2, §8): DOM/CSS a resolución del dispositivo, encima del canvas.
 * Los textos del juego llegan de content/text/ui.json; aquí no se escribe ninguno.
 * El overlay de depuración (`?debug`) es una herramienta de desarrollo y QA, no texto del juego.
 */

export interface UiText {
  readonly title: string;
  readonly rotateNotice: string;
}

function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`index.html: falta el elemento #${id}`);
  return element as T;
}

export function applyUiText(text: UiText): void {
  byId('title').textContent = text.title;
  byId('rotate-notice-text').textContent = text.rotateNotice;
}

export function isDebugEnabled(search: string): boolean {
  return new URLSearchParams(search).has('debug');
}

export interface DebugInfo {
  readonly sha: string;
  readonly viewport: ViewportInput;
  readonly fit: ViewportFit;
  /** Tamaño del canvas en px físicos según el navegador; null si no lo expone (Safari). */
  readonly canvasDeviceSize: { width: number; height: number } | null;
  readonly renderer: string;
  readonly userAgent: string;
}

const round = (value: number, decimals: number): string => String(Number(value.toFixed(decimals)));

export function formatDebugInfo(info: DebugInfo): string {
  const { fit, viewport } = info;
  const scale = fit.integer
    ? `×${fit.scale} (entera)`
    : `×${round(fit.scale, 3)} (fraccionaria; sharp-bilinear aproximado)`;
  const canvas = info.canvasDeviceSize
    ? `${info.canvasDeviceSize.width} × ${info.canvasDeviceSize.height}` +
      (info.canvasDeviceSize.width === fit.bufferWidth && info.canvasDeviceSize.height === fit.bufferHeight
        ? ' (1:1 con el búfer)'
        : ' (NO coincide con el búfer: el navegador reescala)')
    : 'n/d en este navegador';
  return [
    `sha       ${info.sha}`,
    `viewport  ${round(viewport.cssWidth, 2)} × ${round(viewport.cssHeight, 2)} px CSS`,
    `dpr       ${viewport.devicePixelRatio}`,
    `área      ${fit.availableWidth} × ${fit.availableHeight} px físicos`,
    `escala    ${scale}`,
    `K         ${round(fit.maxScale, 3)}`,
    `lógico    ${fit.logicalWidth} × ${fit.logicalHeight}`,
    `búfer     ${fit.bufferWidth} × ${fit.bufferHeight} px físicos`,
    `lienzo    ${canvas}`,
    `render    ${info.renderer}`,
    `ua        ${info.userAgent}`,
  ].join('\n');
}

export function showDebugOverlay(text: string): void {
  const overlay = byId('debug');
  overlay.hidden = false;
  overlay.textContent = text;
}
