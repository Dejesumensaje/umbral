/** Fábrica de canvas inyectable para pruebas. */
export interface ContextProbe {
  getContext(type: string): unknown;
}

/** ¿Hay WebGL2 (el que usa Pixi 8 con WebGL) o, al menos, WebGL1? Nunca lanza. */
export function detectWebgl(createCanvas: () => ContextProbe = () => document.createElement("canvas")): boolean {
  try {
    const c = createCanvas();
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Modo debug con `?sinwebgl=1` fuerza el caso sin WebGL. */
export function shouldForceNoWebgl(params: URLSearchParams): boolean {
  return params.has("debug") && params.get("sinwebgl") === "1";
}
