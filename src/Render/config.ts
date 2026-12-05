// Tipos de los datos de balance que consume el render (content/balance, content/atmosphere).
import type { FlickerParams } from "../Game/Systems/flicker.ts";
import type { RigParams } from "../Game/Presentation/rig.ts";
import type { CameraSplit } from "../Game/Presentation/camera.ts";
import type { Facing } from "../Game/Presentation/scriptedPath.ts";
import type { Settings } from "../Game/Settings.ts";

export interface DisplayConfig {
  internalWidth: number;
  internalHeight: number;
  tileSize: number;
  integerScaleMaxLoss: number;
  rtMarginPx: number;
  wallFaceHeightPx: number;
  wallCapHeightPx: number;
  sideWallCapPx: number;
}

export interface Beacon {
  offsetYPx?: number;
  radiusPx: number;
  minLight: number;
  minLightHighContrast?: number;
}

export interface LightConfig {
  wallBleedPx: number;
  /** El lightRT guarda luz / headroom para poder superar 1 sin saturar el tono. */
  lightHeadroom: number;
  occlusionRadiusTiles: number;
  halo: { originOffsetPx: [number, number]; radiusTiles: number; intensity: number; falloffExp: number; color: string };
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
  };
  pointFalloffExp: number;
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
  rig: RigParams;
  /** Ancla del sprite de Daniel ([x, y] dentro de spriteSize). */
  rigAnchor: [number, number];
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
}
