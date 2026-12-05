// Tipos de los datos de balance que consume el render (content/balance, content/atmosphere).
import type { FlickerParams } from "../Game/Systems/flicker.ts";
import type { RigParams } from "../Game/Presentation/rig.ts";
import type { DanielAnimParams } from "../Game/Presentation/danielAnim.ts";
import type { CameraSplit } from "../Game/Presentation/camera.ts";
import type { Facing } from "../Game/Presentation/scriptedPath.ts";
import type { ParticleSystem } from "../Game/Systems/particles.ts";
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
  /** Sólo el del jugador: luz mínima de la silueta de Daniel (el suelo de alrededor usa minLight). */
  silhouetteMinLight?: number;
  radiusPx: number;
  minLight: number;
  minLightHighContrast?: number;
  /** Fracción del radio con el mínimo pleno; si falta, `legibility.beaconInnerFraction`. */
  innerFraction?: number;
}

export interface LightConfig {
  wallBleedPx: number;
  /** Caras y sprites altos toman la luz del suelo a esta distancia delante de su base. */
  baseSampleOffsetPx: number;
  /** El lightRT guarda luz / headroom para poder superar 1 sin saturar el tono. */
  lightHeadroom: number;
  /** Tope por canal de cualquier superficie iluminada (ID de paleta o #RRGGBB): núcleo de lámpara. */
  highlightCap: string;
  /** Luminancia a partir de la cual la gradación usa el tinte y la saturación de luces altas. */
  gradeHighlightLuma: number;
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
    /** Fracción del radio de una baliza con luz mínima plena; de ahí al borde cae a cero. */
    beaconInnerFraction: number;
    /** Color de la luz que añaden las balizas (se normaliza a luminancia 1). */
    beaconColor: string;
    /** Línea de contacto bajo los objetos altos: color y opacidad (0 = sin línea). */
    contactLine: { color: string; alpha: number };
    playerBeacon: Beacon;
    /** Suelo más claro pegado a Daniel (su silueta se lee contra él). */
    playerCoreBeacon: Beacon;
    interactableBeacon: Beacon;
    exitBeacon: Beacon;
  };
  bands: { count: number; gamma: number; ditherAmount: number };
  vignette: { innerRadius: number; outerRadius: number; maxDarken: number; radiusGain: number };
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
    exitPanel: string;
    exitPictogram: string;
    exitFrame: string;
    occlusionOutline: string;
    lampLens: string;
  };
  selection: { padPx: number; bracketPx: number; bracketGapPx: number; highContrastGapExtraPx: number };
  /** Señal de salida: tamaño total (marco incluido) y pictogramas en rectángulos [x, y, w, h]. */
  exitSign: { w: number; h: number; framePx: number; offsetYPx: number; pictogram: { open: [number, number, number, number][]; closed: [number, number, number, number][] } };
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
  /** Color de la luz de lectura (balizas) en este piso; si falta, `light.json › legibility.beaconColor`. */
  legibilityColor?: string;
  grade: {
    lift: [number, number, number];
    gain: [number, number, number];
    shadowTint: [number, number, number];
    highlightTint: [number, number, number];
    saturation: number;
    /** Saturación de las luces altas; si falta, la misma que `saturation`. */
    highlightSaturation?: number;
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
  /** Veto al parpadeo (transición de sala o input crítico, GDD §4.4): las luces quedan en su base. */
  flickerSuppressed: boolean;
  floorGrade: number;
  settings: Settings;
  selectedInteractable: string | null;
  /** Sólo albedo: sin luz, gradación, grano ni emisivos (captura `albedo-plano`). */
  flat: boolean;
  /** Partículas y niebla del piso (estado del núcleo); null = sin efectos. */
  particles: ParticleSystem | null;
}
