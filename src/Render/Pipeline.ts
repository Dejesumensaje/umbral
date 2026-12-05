// Orquesta las pasadas (render-notas-tecnicas §1):
//   1 albedoRT  ← suelo horneado + muros norte, props, entidades y Daniel ordenados en Y
//   1b baseRT   ← las mismas siluetas teñidas con la Y de su base (luz de objetos altos)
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
import type { KitSource } from "./world/KitSource.ts";

export type PixelTarget = "albedo" | "base" | "light" | "scene";

export class Pipeline {
  readonly rtW: number;
  readonly rtH: number;
  readonly margin: number;
  readonly albedoRT: RenderTexture;
  private readonly albedoRoot = new Container();
  private readonly albedoCam = new Container();
  readonly baseRT: RenderTexture;
  private readonly baseRoot = new Container();
  private readonly baseCam = new Container();
  readonly light: LightPass;
  readonly composite: CompositePass;
  private readonly present: PresentPass;
  private view: RoomView | null = null;
  private presentRect: PresentRect;
  private lastLightRT: RenderTexture;

  readonly renderer: Renderer;
  private readonly cfg: RenderConfig;
  kit: KitSource;

  constructor(renderer: Renderer, cfg: RenderConfig, kit: KitSource) {
    this.renderer = renderer;
    this.cfg = cfg;
    this.kit = kit;
    const d = cfg.display;
    this.margin = d.rtMarginPx;
    this.rtW = d.internalWidth + 2 * this.margin;
    this.rtH = d.internalHeight + 2 * this.margin;
    this.albedoRT = RenderTexture.create({ width: this.rtW, height: this.rtH, resolution: 1, antialias: false, scaleMode: "nearest" });
    this.albedoRoot.addChild(this.albedoCam);
    this.baseRT = RenderTexture.create({ width: this.rtW, height: this.rtH, resolution: 1, antialias: false, scaleMode: "nearest" });
    this.baseRoot.addChild(this.baseCam);
    this.light = new LightPass(renderer, cfg, this.rtW, this.rtH);
    this.lastLightRT = this.light.rtHigh;
    this.composite = new CompositePass(renderer, cfg, this.rtW, this.rtH, this.albedoRT, this.baseRT, this.light.rtHigh, this.light.height);
    this.present = new PresentPass(renderer, this.composite.sceneRT, d.internalWidth, d.internalHeight, this.margin);
    this.presentRect = { x: 0, y: 0, w: d.internalWidth, h: d.internalHeight, scale: 1 };
  }

  setRoom(room: Room): void {
    this.view?.destroy();
    this.view = new RoomView(this.renderer, room, this.kit, this.cfg);
    this.albedoCam.addChild(this.view.world);
    this.baseCam.addChild(this.view.baseWorld);
    this.light.setRoom(room);
    this.composite.setRoom(this.view);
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
    const daniel = view.update(frame);
    const ox = -(frame.cam.intX - this.margin);
    const oy = -(frame.cam.intY - this.margin);
    this.albedoCam.position.set(ox, oy);
    this.baseCam.position.set(ox, oy);
    this.renderer.render({ container: this.albedoRoot, target: this.albedoRT, clear: true, clearColor: [...intToRgb01(pal("N0")), 1] });
    if (!frame.flat) this.renderer.render({ container: this.baseRoot, target: this.baseRT, clear: true, clearColor: [0, 0, 0, 0] });
    const lightRT = this.light.render(frame, atmos, this.margin);
    if (lightRT !== this.lastLightRT) {
      this.composite.setLightSource(lightRT);
      this.lastLightRT = lightRT;
    }
    const self = this.light.selfLight(frame, daniel.x, daniel.y + this.cfg.light.baseSampleOffsetPx);
    this.composite.render(frame, atmos, this.margin, daniel, self);
  }

  /** Frame completo: escena + presentación al canvas. */
  render(frame: RenderFrame): void {
    this.renderScene(frame);
    this.present.render(this.presentRect, frame.cam.fracX, frame.cam.fracY, [...intToRgb01(pal("N0")), 1]);
  }

  /** Bytes de las RenderTextures propias (RGBA8), para la estimación de memoria. */
  rtBytes(): number {
    const rts = [this.albedoRT, this.baseRT, this.light.rtHigh, this.light.rtLow, this.composite.sceneRT];
    const floor = this.view ? this.view.widthPx * this.view.heightPx : 0;
    return (rts.reduce((n, t) => n + t.source.pixelWidth * t.source.pixelHeight, 0) + floor) * 4;
  }

  pixels(target: PixelTarget): { pixels: Uint8ClampedArray; width: number; height: number } {
    const tex = target === "albedo" ? this.albedoRT : target === "base" ? this.baseRT : target === "light" ? this.lastLightRT : this.composite.sceneRT;
    const out = this.renderer.extract.pixels(tex);
    return { pixels: out.pixels, width: out.width, height: out.height };
  }
}
