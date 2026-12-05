// Ajustes de presentación (contrato de la spec R-03). La persistencia en localStorage
// es un adaptador de Client y queda para la ronda 2.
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
