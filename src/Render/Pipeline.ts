// Orquesta las pasadas (render-notas-tecnicas §1):
//   1 albedoRT  ← suelo horneado + caras de muro y entidades ordenadas en Y
//   2 lightRT   ← ambiente + luces con oclusión + halo/cono (aditivo)
//   3 sceneRT   ← composición + capa emisiva sin iluminar
//   5 canvas    ← sharp-bilinear con la fracción de cámara
// La pasada 4 (uiRT) no existe aún: no hay HUD en R-03 v1.
import { Container, RenderTexture, type Renderer } from "pixi.js";
import type { Room } from "../Game/Content/room.ts";
import type { Atmosphere, RenderConfig, RenderFrame } from "./config.ts";
import { pal, intToRgb01 } from "./palette.ts";
import { CompositePass } from "./passes/CompositePass.ts";
import { LightPass } from "./passes/LightPass.ts";
import { PresentPass, type PresentRect } from "./passes/PresentPass.ts";
import { RoomView } from "./world/RoomView.ts";
import type { TileTextureSource } from "./world/TileTextureSource.ts";

export type PixelTarget = "albedo" | "light" | "scene";

export class Pipeline {
  readonly rtW: number;
  readonly rtH: number;
  readonly margin: number;
  readonly albedoRT: RenderTexture;
  private readonly albedoRoot = new Container();
  private readonly albedoCam = new Container();
  readonly light: LightPass;
  readonly composite: CompositePass;
  private readonly present: PresentPass;
  private view: RoomView | null = null;
  private presentRect: PresentRect;
  private lastLightRT: RenderTexture;

  readonly renderer: Renderer;
  private readonly cfg: RenderConfig;
  private readonly tiles: TileTextureSource;

  constructor(renderer: Renderer, cfg: RenderConfig, tiles: TileTextureSource) {
    this.renderer = renderer;
    this.cfg = cfg;
    this.tiles = tiles;
    const d = cfg.display;
    this.margin = d.rtMarginPx;
    this.rtW = d.internalWidth + 2 * this.margin;
    this.rtH = d.internalHeight + 2 * this.margin;
    this.albedoRT = RenderTexture.create({ width: this.rtW, height: this.rtH, resolution: 1, antialias: false, scaleMode: "nearest" });
    this.albedoRoot.addChild(this.albedoCam);
    this.light = new LightPass(renderer, cfg, this.rtW, this.rtH);
    this.lastLightRT = this.light.rtHigh;
    this.composite = new CompositePass(renderer, cfg, this.rtW, this.rtH, this.albedoRT, this.light.rtHigh);
    this.present = new PresentPass(renderer, this.composite.sceneRT, d.internalWidth, d.internalHeight, this.margin);
    this.presentRect = { x: 0, y: 0, w: d.internalWidth, h: d.internalHeight, scale: 1 };
  }

  setRoom(room: Room): void {
    this.view?.destroy();
    this.view = new RoomView(this.renderer, room, this.tiles, this.cfg);
    this.albedoCam.addChild(this.view.world);
    this.light.setRoom(room);
    this.composite.setRoom(room);
  }

  get roomView(): RoomView | null {
    return this.view;
  }

  /** Rectángulo de destino en px físicos del canvas (lo calcula viewport.fitPixel). */
  setPresentRect(r: PresentRect): void {
    this.presentRect = r;
  }

  atmosphere(floor: number): Atmosphere {
    const a = this.cfg.atmospheres.find((x) => x.floor === floor) ?? this.cfg.atmospheres[0];
    if (!a) throw new Error("No hay atmósferas cargadas");
    return a;
  }

  /** Pasadas 1–3 (sin presentar). */
  renderScene(frame: RenderFrame): void {
    const view = this.view;
    if (!view) return;
    const atmos = this.atmosphere(frame.floorGrade);
    const parts = view.update(frame);
    this.albedoCam.position.set(-(frame.cam.intX - this.margin), -(frame.cam.intY - this.margin));
    this.renderer.render({ container: this.albedoRoot, target: this.albedoRT, clear: true, clearColor: [...intToRgb01(pal("N0")), 1] });
    const lightRT = this.light.render(frame, atmos, this.margin);
    if (lightRT !== this.lastLightRT) {
      this.composite.setLightSource(lightRT);
      this.lastLightRT = lightRT;
    }
    this.composite.render(frame, atmos, this.margin, parts);
  }

  /** Frame completo: escena + presentación al canvas. */
  render(frame: RenderFrame): void {
    this.renderScene(frame);
    this.present.render(this.presentRect, frame.cam.fracX, frame.cam.fracY, [...intToRgb01(pal("N0")), 1]);
  }

  pixels(target: PixelTarget): { pixels: Uint8ClampedArray; width: number; height: number } {
    const tex = target === "albedo" ? this.albedoRT : target === "light" ? this.lastLightRT : this.composite.sceneRT;
    const out = this.renderer.extract.pixels(tex);
    return { pixels: out.pixels, width: out.width, height: out.height };
  }
}
