// Orquesta las pasadas (render-notas-tecnicas §1):
//   1 albedoRT  ← suelo horneado + muros norte, props, entidades y Daniel ordenados en Y
//   1b baseRT   ← las mismas siluetas teñidas con la Y de su base (luz de objetos altos)
//   2 lightRT   ← ambiente + luces con oclusión + halo/cono (aditivo)
//   3 sceneRT   ← composición con luz, bandas, gradación y grano
//   3b sceneRT  ← niebla y partículas del preajuste del piso (sin limpiar)
//   3c sceneRT  ← viñeta + capa emisiva sin iluminar (marcas, señal de salida, contorno)
//   5 canvas    ← escala entera: vecino más cercano con la fracción redondeada a px físicos;
//                 escala fraccionaria: sharp-bilinear con la fracción de cámara
// La pasada 4 (uiRT) no existe aún: no hay HUD en R-03 v1.
//
// Calidad `baja` (RD-7): luz como gradientes horneados sin oclusión ni polígonos, a media
// resolución; una sola lectura de luz por objeto alto; sin tramado ni grano; sin niebla
// (las partículas siguen, con su presupuesto reducido); presentación a escala entera con
// vecino más cercano y sin fracción de cámara. Las balizas de lectura, la línea de
// contacto, la silueta mínima de Daniel y la capa emisiva son las mismas que en `alta`.
import { Container, RenderTexture, type Renderer, type WebGLRenderer } from "pixi.js";
import type { Room } from "../Game/Content/room.ts";
import type { Atmosphere, RenderConfig, RenderFrame } from "./config.ts";
import { pal, intToRgb01 } from "./palette.ts";
import { PARTICULAS_CFG } from "./efectos.ts";
import { exitSign } from "./legibility.ts";
import { presentFraction } from "./presentFraction.ts";
import { CompositePass } from "./passes/CompositePass.ts";
import { FogPass } from "./passes/FogPass.ts";
import { ParticlePass, type Claro } from "./passes/ParticlePass.ts";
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
  private readonly fog: FogPass;
  private readonly particles: ParticlePass;
  private view: RoomView | null = null;
  private presentRect: PresentRect;
  /** Rectángulo a escala entera (calidad baja). */
  private presentRectInt: PresentRect;
  /**
   * Medida por ablación (RD-201): apaga un elemento para medir cuánto cuesta el fotograma sin él.
   * Sólo lo toca la sonda de rendimiento (debug/perfProbe.ts); el juego nunca.
   */
  readonly ablacion = { niebla: false, particulas: false, lineaContacto: false };
  /** Recuento del último frame, para medir alta frente a baja. */
  readonly lastFrame = { passes: 0, lightFragments: 0, fog: false, particleQuads: 0, presentPixels: 0 };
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
    this.rtW = d.minLogicalWidth + 2 * this.margin;
    this.rtH = d.logicalHeight + 2 * this.margin;
    this.albedoRT = RenderTexture.create({ width: this.rtW, height: this.rtH, resolution: 1, antialias: false, scaleMode: "nearest" });
    this.albedoRoot.addChild(this.albedoCam);
    this.baseRT = RenderTexture.create({ width: this.rtW, height: this.rtH, resolution: 1, antialias: false, scaleMode: "nearest" });
    this.baseRoot.addChild(this.baseCam);
    this.light = new LightPass(renderer, cfg, this.rtW, this.rtH);
    this.lastLightRT = this.light.rtHigh;
    this.composite = new CompositePass(renderer, cfg, this.rtW, this.rtH, this.albedoRT, this.baseRT, this.light.rtHigh, this.light.height);
    this.present = new PresentPass(renderer, this.composite.sceneRT, d.minLogicalWidth, d.logicalHeight, this.margin);
    this.presentRect = { x: 0, y: 0, w: d.minLogicalWidth, h: d.logicalHeight, scale: 1 };
    this.presentRectInt = this.presentRect;
    const pr = PARTICULAS_CFG.render;
    const cap = Math.max(PARTICULAS_CFG.presupuesto.alta, PARTICULAS_CFG.presupuesto.baja);
    this.fog = new FogPass(renderer, this.rtW, this.rtH, this.light.rtHigh, cfg.light.lightHeadroom, this.light.height);
    this.particles = new ParticlePass(renderer, this.rtW, this.rtH, cap, this.light.rtHigh, { pasosAlfa: pr.pasosAlfa, bandasLuz: pr.bandasLuz, headroom: cfg.light.lightHeadroom }, this.light.height);
  }

  /** Tras recuperar el contexto WebGL: rehace lo que vivía sólo en la GPU (suelo y gradientes horneados). */
  rebuildResources(): void {
    // Pixi 8.23 sólo reinicia las 16 primeras unidades de textura al cambiar de contexto; las
    // demás conservan en su caché la textura de antes y no se vuelven a enlazar (la capa de
    // bases usa más de 16 siluetas por lote y salían rectángulos opacos). Se vacía la caché.
    (this.renderer as WebGLRenderer).texture.resetState();
    this.view?.bake();
    this.light.rebuildResources();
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

  /** Rectángulo de destino en px físicos del canvas (lo calcula Client/worldRect.ts con la regla de R-01). */
  setPresentRect(r: PresentRect, integer: PresentRect = r): void {
    this.presentRect = r;
    this.presentRectInt = integer;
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
      this.fog.setLightSource(lightRT);
      this.particles.setLightSource(lightRT);
      this.lastLightRT = lightRT;
    }
    const self = this.light.selfLight(frame, daniel.x, daniel.y + this.cfg.light.baseSampleOffsetPx);
    this.composite.sinLineaContacto = this.ablacion.lineaContacto;
    this.composite.render(frame, atmos, this.margin, daniel, self);
    const low = frame.settings.quality === "baja";
    const stats = this.lastFrame;
    stats.passes = (frame.flat ? 2 : 3) + 1;
    stats.lightFragments = this.light.lastLightFragments;
    stats.fog = false;
    stats.particleQuads = 0;

    // Niebla y partículas: después de la composición con luz, antes de la viñeta y de las
    // marcas. Claros sin efectos sobre Daniel, el interactuable seleccionado y la salida.
    const sys = frame.particles;
    if (sys && !frame.flat) {
      const pf = { originX: frame.cam.intX - this.margin, originY: frame.cam.intY - this.margin, claros: this.claros(frame, view) };
      if (!low && !this.ablacion.niebla) {
        this.fog.render(this.composite.sceneRT, sys, pf);
        stats.fog = this.fog.drawn;
        if (this.fog.drawn) stats.passes++;
      }
      if (!this.ablacion.particulas) {
        this.particles.render(this.composite.sceneRT, sys, pf);
        const q = this.particles.stats;
        stats.particleQuads = q.iluminada + q.emisiva;
        if (stats.particleQuads > 0) stats.passes++;
      }
    }
    this.composite.renderOverlay();
    stats.passes++;
  }

  private claros(frame: RenderFrame, view: RoomView): Claro[] {
    const r = PARTICULAS_CFG.render;
    const T = this.cfg.display.tileSize;
    const out: Claro[] = [{ x: frame.player.x, y: frame.player.y + r.claroJugador.offsetYPx, rx: r.claroJugador.radioXPx, ry: r.claroJugador.radioYPx }];
    const sel = view.room.data.entities.find((e) => e.kind === "interactable" && e.id === frame.selectedInteractable);
    if (sel) out.push({ x: sel.x * T, y: sel.y * T, rx: r.claroMarca.radioXPx, ry: r.claroMarca.radioYPx });
    if (view.exitSign) {
      const s = exitSign(view.exitSign, this.cfg.ui).frame;
      out.push({ x: s.x + s.w / 2, y: s.y + s.h / 2, rx: r.claroMarca.radioXPx + s.w / 2, ry: r.claroMarca.radioYPx });
    }
    return out;
  }

  /** Frame completo: escena + presentación al canvas. */
  render(frame: RenderFrame): void {
    this.renderScene(frame);
    const low = frame.settings.quality === "baja";
    const rect = low ? this.presentRectInt : this.presentRect;
    // ES-103: con escala entera la fracción de cámara se redondea a píxeles físicos y se
    // presenta por vecino más cercano (nunca se mezclan filas ni columnas de arte).
    const f = low ? { fracX: 0, fracY: 0, nearest: true } : presentFraction(frame.cam.fracX, frame.cam.fracY, rect.scale);
    this.present.render(rect, f.fracX, f.fracY, [...intToRgb01(pal("N0")), 1], f.nearest);
    this.lastFrame.passes++;
    this.lastFrame.presentPixels = rect.w * rect.h;
  }

  /** Bytes de las RenderTextures propias (RGBA8), para la estimación de memoria. */
  rtBytes(): number {
    const rts = [this.albedoRT, this.baseRT, this.light.rtHigh, this.light.rtLow, this.composite.sceneRT, ...this.light.bakedTextures];
    const floor = this.view ? this.view.widthPx * this.view.heightPx : 0;
    return (rts.reduce((n, t) => n + t.source.pixelWidth * t.source.pixelHeight, 0) + floor) * 4;
  }

  pixels(target: PixelTarget): { pixels: Uint8ClampedArray; width: number; height: number } {
    const tex = target === "albedo" ? this.albedoRT : target === "base" ? this.baseRT : target === "light" ? this.lastLightRT : this.composite.sceneRT;
    const out = this.renderer.extract.pixels(tex);
    return { pixels: out.pixels, width: out.width, height: out.height };
  }
}
