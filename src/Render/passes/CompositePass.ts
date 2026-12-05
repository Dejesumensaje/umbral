// Pasada 3: sceneRT = composición (albedo × luz leída en la base de cada objeto alto, con
// legibilidad, bandas, gradación, viñeta y grano) y, encima, la capa emisiva sin iluminar:
// marca del interactuable seleccionado, señal de salida (sustituto del motor) y contorno de
// Daniel cuando un objeto de delante lo tapa.
import { Container, RenderTexture, Sprite, UniformGroup, type Renderer, type Shader, type Texture } from "pixi.js";
import type { Atmosphere, RenderConfig, RenderFrame } from "../config.ts";
import { colorRgb01, pal } from "../palette.ts";
import compositeFrag from "../shaders/composite.frag?raw";
import { RectPool, type DanielDraw, type RoomView } from "../world/RoomView.ts";
import { quadGeometry, quadMesh } from "./quad.ts";

export class CompositePass {
  readonly sceneRT: RenderTexture;
  private readonly root = new Container();
  private readonly cam = new Container();
  private readonly emissive = new RectPool();
  private readonly outline = new Sprite();
  private readonly uniforms: UniformGroup;
  private readonly mesh;
  private view: RoomView | null = null;
  /** Último estado de la capa emisiva (para describe()). */
  outlineVisible = false;

  private readonly renderer: Renderer;
  private readonly cfg: RenderConfig;
  private readonly rtW: number;
  private readonly rtH: number;

  constructor(renderer: Renderer, cfg: RenderConfig, rtW: number, rtH: number, albedo: RenderTexture, base: RenderTexture, light: RenderTexture, lightH: number) {
    this.renderer = renderer;
    this.cfg = cfg;
    this.rtW = rtW;
    this.rtH = rtH;
    this.sceneRT = RenderTexture.create({ width: rtW, height: rtH, resolution: 1, antialias: false, scaleMode: "linear" });
    this.uniforms = new UniformGroup({
      uRtSize: { value: new Float32Array([rtW, rtH]), type: "vec2<f32>" },
      uLightSize: { value: new Float32Array([rtW, lightH]), type: "vec2<f32>" },
      uCamInt: { value: new Float32Array(2), type: "vec2<f32>" },
      uBaseOffset: { value: 0, type: "f32" },
      uProbe: { value: 0, type: "f32" },
      uAmbientMin: { value: 0, type: "f32" },
      uAmbient: { value: new Float32Array(3), type: "vec3<f32>" },
      uAmbientTint: { value: new Float32Array([1, 1, 1]), type: "vec3<f32>" },
      uBeacon0: { value: new Float32Array(4), type: "vec4<f32>" },
      uBeacon1: { value: new Float32Array(4), type: "vec4<f32>" },
      uBeacon2: { value: new Float32Array(4), type: "vec4<f32>" },
      uBeacon3: { value: new Float32Array(4), type: "vec4<f32>" },
      uPlayerBox: { value: new Float32Array(4), type: "vec4<f32>" },
      uPlayerBase: { value: new Float32Array(2), type: "vec2<f32>" },
      uSelfLight: { value: new Float32Array(3), type: "vec3<f32>" },
      uBandCount: { value: 0, type: "f32" },
      uBandGamma: { value: 1, type: "f32" },
      uDither: { value: 1, type: "f32" },
      uLift: { value: new Float32Array(3), type: "vec3<f32>" },
      uGain: { value: new Float32Array([1, 1, 1]), type: "vec3<f32>" },
      uShadowTint: { value: new Float32Array([1, 1, 1]), type: "vec3<f32>" },
      uHighTint: { value: new Float32Array([1, 1, 1]), type: "vec3<f32>" },
      uSaturation: { value: 1, type: "f32" },
      uVignette: { value: new Float32Array(3), type: "vec3<f32>" },
      uGrainAmount: { value: 0, type: "f32" },
      uGrainSeed: { value: 0, type: "f32" },
      uHeadroom: { value: 1, type: "f32" },
      uFlat: { value: 0, type: "f32" },
    });
    this.mesh = quadMesh(
      "umbral-composite",
      compositeFrag,
      { uAlbedo: albedo.source, uLight: light.source, uBase: base.source, compositeUniforms: this.uniforms },
      quadGeometry(0, 0, rtW, rtH),
    );
    this.root.addChild(this.mesh, this.cam);
    this.cam.addChild(this.emissive.container, this.outline);
  }

  setRoom(view: RoomView): void {
    this.view = view;
  }

  setLightSource(light: RenderTexture): void {
    (this.mesh.shader as Shader).resources["uLight"] = light.source;
  }

  render(frame: RenderFrame, atmos: Atmosphere, margin: number, daniel: DanielDraw | null, selfLight: readonly [number, number, number]): RenderTexture {
    const L = this.cfg.light;
    const T = this.cfg.display.tileSize;
    const UI = this.cfg.ui;
    const C = UI.colors;
    const hc = frame.settings.highContrastInteractables;
    const u = this.uniforms.uniforms as Record<string, unknown>;
    const camX = frame.cam.intX - margin;
    const camY = frame.cam.intY - margin;
    (u["uCamInt"] as Float32Array).set([camX, camY]);
    u["uFlat"] = frame.flat ? 1 : 0;
    u["uBaseOffset"] = L.baseSampleOffsetPx;
    // Semilado de una huella de 1 tile: las sondas laterales quedan justo fuera de ella.
    u["uProbe"] = T / 2;
    u["uAmbientMin"] = hc ? L.legibility.ambientMinHighContrast : L.legibility.ambientMin;
    const amb = colorRgb01(atmos.ambient.color);
    const ambMax = Math.max(...amb, 1e-6);
    (u["uAmbientTint"] as Float32Array).set(amb.map((c) => c / ambMax));
    // Mismo ambiente que limpia el lightRT (LightPass), ya en unidades de luz.
    (u["uAmbient"] as Float32Array).set(amb.map((c) => (c / ambMax) * atmos.ambient.intensity));

    const beacons = [0, 1, 2, 3].map((i) => u[`uBeacon${i}`] as Float32Array);
    for (const b of beacons) b.fill(0);
    let bi = 0;
    const put = (x: number, y: number, r: number, m: number): void => {
      const b = beacons[bi];
      if (!b) return;
      b.set([x, y, r, m]);
      bi++;
    };
    const pb = L.legibility.playerBeacon;
    put(frame.player.x, frame.player.y + (pb.offsetYPx ?? 0), pb.radiusPx, pb.minLight);
    if (daniel) {
      (u["uPlayerBox"] as Float32Array).set([daniel.box.x, daniel.box.y, daniel.box.x + daniel.box.w, daniel.box.y + daniel.box.h]);
      (u["uPlayerBase"] as Float32Array).set([daniel.y, pb.silhouetteMinLight ?? pb.minLight]);
      (u["uSelfLight"] as Float32Array).set(selfLight);
    }
    const view = this.view;
    const room = view?.room ?? null;
    const ib = L.legibility.interactableBeacon;
    const eb = L.legibility.exitBeacon;
    const sign = view?.exitSign ?? null;
    if (room) {
      for (const e of room.data.entities)
        if (e.kind === "interactable" && e.id === frame.selectedInteractable)
          put(e.x * T, e.y * T, ib.radiusPx, hc ? (ib.minLightHighContrast ?? ib.minLight) : ib.minLight);
    }
    if (sign) put(sign.x, sign.y + UI.exitSign.h / 2, eb.radiusPx, eb.minLight);

    u["uHeadroom"] = L.lightHeadroom;
    u["uBandCount"] = L.bands.count;
    u["uBandGamma"] = L.bands.gamma;
    u["uDither"] = L.bands.ditherAmount;
    const g = atmos.grade;
    (u["uLift"] as Float32Array).set(g.lift);
    (u["uGain"] as Float32Array).set(g.gain);
    (u["uShadowTint"] as Float32Array).set(g.shadowTint);
    (u["uHighTint"] as Float32Array).set(g.highlightTint);
    u["uSaturation"] = g.saturation;
    (u["uVignette"] as Float32Array).set([L.vignette.innerRadius, L.vignette.outerRadius, L.vignette.maxDarken]);
    u["uGrainAmount"] = L.grain.amount;
    u["uGrainSeed"] = frame.settings.reduceFlicker ? 0 : Math.floor(frame.timeS * L.grain.fps) % 997;
    this.uniforms.update();

    // Capa emisiva (no se dibuja en modo plano).
    this.cam.position.set(-camX, -camY);
    const em = this.emissive;
    em.begin();
    this.outlineVisible = false;
    this.outline.visible = false;
    if (!frame.flat) {
      if (room) {
        for (const e of room.data.entities) {
          if (e.kind !== "interactable" || e.id !== frame.selectedInteractable) continue;
          const placed = view?.placed.find((p) => p.id === e.id);
          if (!placed) continue;
          const pad = UI.selection.padPx;
          const x = placed.x - pad;
          const y = placed.y - pad;
          const w = placed.frame.w + 2 * pad;
          const h = placed.frame.h + 2 * pad;
          const pulse =
            hc && !frame.settings.reduceFlicker
              ? UI.selectionPulseMinAlpha + (1 - UI.selectionPulseMinAlpha) * (0.5 + 0.5 * Math.cos((2 * Math.PI * frame.timeS) / UI.selectionPulsePeriodS))
              : 1;
          this.ring(x, y, w, h, pal(C.selectionOutline), 1);
          this.ring(x - 1, y - 1, w + 2, h + 2, pal(C.selection), pulse);
          if (hc) this.ring(x - 2, y - 2, w + 4, h + 4, pal(C.selectionOutline), 1);
          const gap = UI.selection.bracketGapPx + (hc ? 1 : 0);
          this.brackets(x - gap, y - gap, w + 2 * gap, h + 2 * gap, pal(C.selection), UI.selection.bracketPx);
        }
      }
      if (sign) {
        // SUSTITUTO del motor hasta que exista el asset: carcasa G1 con borde, pictograma G2
        // (flecha arriba si está abierta, barras si no).
        const S = UI.exitSign;
        const sx = sign.x - Math.floor(S.w / 2);
        const sy = sign.y;
        em.rect(sx - 1, sy - 1, S.w + 2, S.h + 2, pal(C.markOutline));
        em.rect(sx, sy, S.w, S.h, pal(C.exitHousing));
        const g2 = pal(C.exitPictogram);
        const cx = sx + Math.floor(S.w / 2);
        if (sign.open) {
          em.rect(cx - 1, sy + 3, 2, S.h - 5, g2);
          em.rect(cx - 3, sy + 4, 6, 1, g2);
          em.rect(cx - 2, sy + 3, 4, 1, g2);
          em.rect(cx - 1, sy + 2, 2, 1, g2);
        } else {
          em.rect(sx + 3, sy + 2, 2, S.h - 4, g2);
          em.rect(sx + S.w - 5, sy + 2, 2, S.h - 4, g2);
          em.rect(sx + 2, sy + Math.floor(S.h / 2), S.w - 4, 1, g2);
        }
      }
      // Contorno de Daniel si más de una fracción de su silueta queda detrás de algo.
      if (daniel?.frame && view && daniel.covered >= UI.occlusionOutline.minCoveredFraction) {
        const tex: Texture = view.kit.outline(daniel.frame);
        const o = this.outline;
        o.texture = tex;
        const [ax, ay] = this.cfg.daniel.anchor;
        // La textura de contorno crece 1 px por lado: el ancla se desplaza 1 px.
        o.anchor.set((ax + 1) / tex.width, (ay + 1) / tex.height);
        o.position.set(daniel.x, daniel.y);
        o.scale.x = daniel.flipX ? -1 : 1;
        o.tint = pal(C.occlusionOutline);
        o.visible = true;
        this.outlineVisible = true;
      }
    }
    em.end();

    this.renderer.render({ container: this.root, target: this.sceneRT, clear: true, clearColor: [0, 0, 0, 1] });
    return this.sceneRT;
  }

  private ring(x: number, y: number, w: number, h: number, color: number, alpha: number): void {
    const em = this.emissive;
    em.rect(x, y, w, 1, color, alpha);
    em.rect(x, y + h - 1, w, 1, color, alpha);
    em.rect(x, y + 1, 1, h - 2, color, alpha);
    em.rect(x + w - 1, y + 1, 1, h - 2, color, alpha);
  }

  private brackets(x: number, y: number, w: number, h: number, color: number, k: number): void {
    const em = this.emissive;
    for (const [bx, by, sx, sy] of [
      [x, y, 1, 1],
      [x + w - 1, y, -1, 1],
      [x, y + h - 1, 1, -1],
      [x + w - 1, y + h - 1, -1, -1],
    ] as const) {
      em.rect(sx > 0 ? bx : bx - k + 1, by, k, 1, color);
      em.rect(bx, sy > 0 ? by : by - k + 1, 1, k, color);
    }
  }

  get size(): { w: number; h: number } {
    return { w: this.rtW, h: this.rtH };
  }
}
