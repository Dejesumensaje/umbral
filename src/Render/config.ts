// Tipos de los datos de balance que consume el render (content/balance, content/atmosphere).
import type { FlickerParams } from "../Game/Systems/flicker.ts";
import type { RigParams } from "../Game/Presentation/rig.ts";
import type { DanielAnimParams } from "../Game/Presentation/danielAnim.ts";
import type { CameraSplit } from "../Game/Presentation/camera.ts";
import type { Facing } from "../Game/Presentation/scriptedPath.ts";
import type { Settings } from "../Game/Settings.ts";

export interface DisplayConfig {
  internalWidth: number;
  internalHeight: number;
  tileSize: number;
  integerScaleMaxLoss: number;
  rtMarginPx: number;
  /** Filas extra del lightRT bajo la vista: los sprites altos del borde inferior muestrean la luz de su base. */
  lightBottomMarginPx: number;
  wallFaceHeightPx: number;
  wallCapHeightPx: number;
  /** Lado de una celda de suelo del kit, en tiles. */
  floorBlockTiles: number;
  /** Ancho de un bloque de muro norte del kit, en tiles (alto = 2 filas sólidas). */
  northWallBlockTiles: number;
}

export interface Beacon {
  offsetYPx?: number;
  /** Sólo el del jugador: luz mínima de la silueta de Daniel (el suelo bajo él usa minLight). */
  silhouetteMinLight?: number;
  radiusPx: number;
  minLight: number;
  minLightHighContrast?: number;
}

export interface LightConfig {
  wallBleedPx: number;
  /** Caras y sprites altos toman la luz del suelo a esta distancia delante de su base. */
  baseSampleOffsetPx: number;
  /** El lightRT guarda luz / headroom para poder superar 1 sin saturar el tono. */
  lightHeadroom: number;
  halo: {
    originOffsetPx: [number, number];
    radiusTiles: number;
    intensity: number;
    falloffExp: number;
    color: string;
    outerColor: string;
    squashY: number;
  };
  cone: {
    rangeTiles: number;
    halfAngleDeg: number;
    softnessDeg: number;
    intensity: number;
    falloffExp: number;
    originOffsetPx: Record<Facing, [number, number]>;
    /** El cono se desvanece cerca de su origen para no pintar un triángulo sobre Daniel. */
    nearFadePx: number;
    color: string;
    outerColor: string;
  };
  point: { falloffExp: number; squashY: number };
  legibility: {
    ambientMin: number;
    ambientMinHighContrast: number;
    playerBeacon: Beacon;
    interactableBeacon: Beacon;
    exitBeacon: Beacon;
  };
  bands: { count: number; gamma: number; ditherAmount: number };
  vignette: { innerRadius: number; outerRadius: number; maxDarken: number };
  grain: { amount: number; fps: number };
  lowQualityLightScale: number;
  flicker: FlickerParams;
}

export interface UiConfig {
  selectionPulsePeriodS: number;
  selectionPulseMinAlpha: number;
  colors: {
    selection: string;
    selectionOutline: string;
    exitPictogram: string;
    exitHousing: string;
    markOutline: string;
    occlusionOutline: string;
    lampLens: string;
  };
  selection: { padPx: number; bracketPx: number; bracketGapPx: number };
  exitSign: { w: number; h: number; offsetYPx: number };
  occlusionOutline: { minCoveredFraction: number };
}

export interface DanielConfig extends DanielAnimParams {
  atlas: string;
  spriteSize: [number, number];
  anchor: [number, number];
  walkSpeedPxPerS: number;
  rigSustituto: RigParams;
}

export interface Atmosphere {
  floor: number;
  nombre: string;
  ambient: { color: string; intensity: number };
  grade: {
    lift: [number, number, number];
    gain: [number, number, number];
    shadowTint: [number, number, number];
    highlightTint: [number, number, number];
    saturation: number;
  };
}

export interface RenderConfig {
  display: DisplayConfig;
  light: LightConfig;
  ui: UiConfig;
  daniel: DanielConfig;
  atmospheres: Atmosphere[];
}

/** Lo que el render necesita para dibujar un frame. */
export interface RenderFrame {
  cam: CameraSplit;
  player: { x: number; y: number; facing: Facing; moving: boolean; distance: number };
  lampOn: boolean;
  halo: boolean;
  lightsOff: Readonly<Record<string, boolean>>;
  timeS: number;
  floorGrade: number;
  settings: Settings;
  selectedInteractable: string | null;
  /** Sólo albedo: sin luz, gradación, grano ni emisivos (captura `albedo-plano`). */
  flat: boolean;
}
