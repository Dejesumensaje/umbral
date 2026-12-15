import sistema from "../../content/text/sistema.json";

/** Colores con contraste ≥ 4,5:1 (#f2f0ea sobre #14161c ≈ 15:1). */
export const NOTICE_COLORS = { fg: "#f2f0ea", bg: "#14161c" } as const;

/**
 * Muestra el aviso a pantalla completa sobre `host` (DOM simple, sin canvas) y oculta el canvas.
 * `doc` es inyectable para pruebas.
 */
export function showNoWebglNotice(host: HTMLElement, canvas?: HTMLElement): HTMLElement {
  const doc = host.ownerDocument;
  if (canvas) canvas.style.display = "none";
  const box = doc.createElement("div");
  box.setAttribute("role", "alert");
  box.id = "no-webgl";
  box.style.cssText = `position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.75rem;padding:1.5rem;text-align:center;background:${NOTICE_COLORS.bg};color:${NOTICE_COLORS.fg};font:1.125rem/1.5 system-ui,sans-serif;`;
  const h = doc.createElement("h1");
  h.textContent = sistema.noWebgl.titulo;
  h.style.cssText = "margin:0;font-size:1.5rem;font-weight:600;";
  const p = doc.createElement("p");
  p.textContent = sistema.noWebgl.cuerpo;
  p.style.cssText = "margin:0;max-width:32rem;";
  box.append(h, p);
  host.appendChild(box);
  return box;
}
