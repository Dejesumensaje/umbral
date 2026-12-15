import config from "../../../content/balance/settings.json";
import { deserializeSettings, sanitizeSettings, serializeSettings, type Settings } from "../../Game/Settings.ts";

/** Interfaz mínima de almacenamiento (subconjunto de `Storage`). */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** `localStorage` o null si no existe, está bloqueado (acceder lanza) o no funciona (modo privado). */
export function getBrowserStorage(): KeyValueStorage | null {
  try {
    const s = globalThis.localStorage as Storage | undefined;
    return s ?? null;
  } catch {
    return null;
  }
}

export class SettingsStore {
  /** `true` si el último guardado falló (almacenamiento ausente, bloqueado o lleno). */
  lastSaveFailed = false;

  private readonly storage: KeyValueStorage | null;
  private readonly key: string;
  private readonly version: number;

  constructor(storage: KeyValueStorage | null = getBrowserStorage(), key: string = config.storageKey, version: number = config.schemaVersion) {
    this.storage = storage;
    this.key = key;
    this.version = version;
  }

  load(): Settings {
    let text: string | null = null;
    try {
      text = this.storage?.getItem(this.key) ?? null;
    } catch {
      text = null;
    }
    return deserializeSettings(text, this.version);
  }

  /** Devuelve si se pudo persistir. Nunca lanza. */
  save(settings: Settings): boolean {
    try {
      if (!this.storage) throw new Error("sin almacenamiento");
      this.storage.setItem(this.key, serializeSettings(settings, this.version));
      this.lastSaveFailed = false;
      return true;
    } catch {
      this.lastSaveFailed = true;
      return false;
    }
  }
}

/** Parámetros de URL (sólo modo debug): ?calidad=baja&parpadeo=0|1&contraste=0|1 sobre los ajustes base. */
export function applyUrlOverrides(base: Settings, params: URLSearchParams): Settings {
  const bool = (name: string): boolean | undefined => {
    const v = params.get(name);
    return v === "1" ? true : v === "0" ? false : undefined;
  };
  const q = params.get("calidad");
  return sanitizeSettings({
    ...base,
    ...(bool("parpadeo") !== undefined && { reduceFlicker: bool("parpadeo") }),
    ...(bool("contraste") !== undefined && { highContrastInteractables: bool("contraste") }),
    ...((q === "alta" || q === "baja") && { quality: q }),
  });
}
