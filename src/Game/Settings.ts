// Ajustes de presentación (contrato de la spec R-03). Núcleo puro: valores por defecto,
// validación, migración y (de)serialización tolerante. El adaptador de almacenamiento
// vive en src/Client/storage/settingsStore.ts.
export type Quality = "alta" | "baja";

export interface Settings {
  reduceFlicker: boolean;
  highContrastInteractables: boolean;
  quality: Quality;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  reduceFlicker: false,
  highContrastInteractables: false,
  quality: "alta",
};

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Completa y sanea campo a campo: lo inválido o ausente toma el valor por defecto. Siempre devuelve un Settings nuevo. */
export function sanitizeSettings(raw: unknown): Settings {
  const o = isObject(raw) ? raw : {};
  return {
    reduceFlicker: typeof o["reduceFlicker"] === "boolean" ? o["reduceFlicker"] : DEFAULT_SETTINGS.reduceFlicker,
    highContrastInteractables:
      typeof o["highContrastInteractables"] === "boolean" ? o["highContrastInteractables"] : DEFAULT_SETTINGS.highContrastInteractables,
    quality: o["quality"] === "alta" || o["quality"] === "baja" ? o["quality"] : DEFAULT_SETTINGS.quality,
  };
}

/**
 * Migraciones de datos: `MIGRATIONS[n]` convierte el payload de la versión n a la n+1.
 * Vacío mientras la versión vigente sea la primera.
 */
export const MIGRATIONS: Record<number, (data: unknown) => unknown> = {};

/** Serializa con envoltorio `{ version, data }`. */
export function serializeSettings(settings: Settings, version: number): string {
  return JSON.stringify({ version, data: sanitizeSettings(settings) });
}

/**
 * Lee un texto guardado. Nunca lanza: texto nulo, JSON roto, sin versión, o versión
 * posterior a la vigente → valores por defecto. Versión anterior → migra si hay cadena
 * completa; si falta un eslabón, valores por defecto.
 */
export function deserializeSettings(text: string | null | undefined, currentVersion: number): Settings {
  if (typeof text !== "string" || text === "") return { ...DEFAULT_SETTINGS };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
  if (!isObject(parsed)) return { ...DEFAULT_SETTINGS };
  const version = parsed["version"];
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1 || version > currentVersion) return { ...DEFAULT_SETTINGS };
  let data: unknown = parsed["data"];
  try {
    for (let v = version; v < currentVersion; v++) {
      const step = MIGRATIONS[v];
      if (!step) return { ...DEFAULT_SETTINGS };
      data = step(data);
    }
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
  return sanitizeSettings(data);
}
