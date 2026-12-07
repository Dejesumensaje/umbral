// Pasada 3: sceneRT = composición (albedo × luz leída en la base de cada objeto alto, con
// legibilidad, bandas, gradación y grano). `renderOverlay` (tras niebla y partículas) añade
// la viñeta y, encima, la capa emisiva sin iluminar:
// marca del interactuable seleccionado, señal de salida (sustituto del motor) y contorno de
// Daniel cuando un objeto de delante lo tapa.
import { BufferImageSource, Container, RenderTexture, Sprite, Texture, UniformGroup, type Renderer, type Shader } from "pixi.js";
import { isWallAt } from "../../Game/Content/room.ts";
import type { Atmosphere, RenderConfig, RenderFrame } from "../config.ts";
import { exitSign, frameBeacons, ambientFloor, selectionMark, selectionPulse, contourMaxLuminance, contactCrossoverFloor, contourDarkLuminance } from "../legibility.ts";
import { lampLensPixels, lensCandidates } from "../lampLens.ts";
import { colorRgb01, pal } from "../palette.ts";
import compositeFrag from "../shaders/composite.frag?raw";
import vignetteFrag from "../shaders/vignette.frag?raw";
import { RectPool, type DanielDraw, type RoomView } from "../world/RoomView.ts";
import { quadGeometry, quadMesh } from "./quad.ts";

export class CompositePass {
  readonly sceneRT: RenderTexture;
  private readonly root = new Container();
  /** Segunda parte: viñeta (multiplica) + capa emisiva, tras niebla y partículas. */
  private readonly overlayRoot = new Container();
  private readonly vignetteUniforms: UniformGroup;
  private readonly cam = new Container();
  private readonly emissive = new RectPool();
  private readonly outline = new Sprite();
  private readonly uniforms: UniformGroup;
  private readonly mesh;
  private view: RoomView | null = null;
  private walls: Texture = Texture.WHITE;
  /** Último estado de la capa emisiva (para describe()). */
  outlineVisible = false;
  /** Medida por ablación (RD-201): sin canto de contacto. Lo pone Pipeline; el juego, nunca. */
  sinLineaContacto = false;
  /** Píxeles de la lente dibujados en el último fotograma (para describe()). */
  lensPixels = 0;
  /** Píxeles con el color de la lente por celda de Daniel (coordenadas de celda). */
  private readonly lensCache = new Map<string, [number, number][]>();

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
      uHighSaturation: { value: 1, type: "f32" },
      uShoulder: { value: new Float32Array(2), type: "vec2<f32>" },
      uHighlightCap: { value: new Float32Array([1, 1, 1]), type: "vec3<f32>" },
      uGradeHighLuma: { value: 1, type: "f32" },
      uGrainAmount: { value: 0, type: "f32" },
      uGrainSeed: { value: 0, type: "f32" },
      uHeadroom: { value: 1, type: "f32" },
      uFlat: { value: 0, type: "f32" },
      uSimple: { value: 0, type: "f32" },
      uBeaconInner: { value: new Float32Array(4), type: "vec4<f32>" },
      uBeaconColor: { value: new Float32Array([1, 1, 1]), type: "vec3<f32>" },
      uContact: { value: new Float32Array(4), type: "vec4<f32>" },
      uBeaconExp: { value: new Float32Array(4), type: "vec4<f32>" },
      uLineLight: { value: new Float32Array(4), type: "vec4<f32>" },
      uLineGate: { value: new Float32Array(4), type: "vec4<f32>" },
      uCanto: { value: new Float32Array(4), type: "vec4<f32>" },
      uWallsInfo: { value: new Float32Array([1, 1, cfg.display.tileSize]), type: "vec3<f32>" },
      uVignette: { value: new Float32Array(3), type: "vec3<f32>" },
      uVignetteGain: { value: 1, type: "f32" },
    });
    this.mesh = quadMesh(
      "umbral-composite",
      compositeFrag,
      { uAlbedo: albedo.source, uLight: light.source, uBase: base.source, uWalls: this.walls.source, compositeUniforms: this.uniforms },
      quadGeometry(0, 0, rtW, rtH),
    );
    this.root.addChild(this.mesh);
    this.vignetteUniforms = new UniformGroup({
      uRtSize: { value: new Float32Array([rtW, rtH]), type: "vec2<f32>" },
      uVignette: { value: new Float32Array(3), type: "vec3<f32>" },
      uAspectGain: { value: 1, type: "f32" },
    });
    const vignette = quadMesh("umbral-vignette", vignetteFrag, { vignetteUniforms: this.vignetteUniforms }, quadGeometry(0, 0, rtW, rtH));
    vignette.blendMode = "multiply";
    this.overlayRoot.addChild(vignette, this.cam);
    this.cam.addChild(this.emissive.container, this.outline);
  }

  setRoom(view: RoomView): void {
    this.view = view;
    // Máscara de celdas de muro (1 texel por celda) para el canto de contacto.
    const r = view.room;
    const data = new Uint8Array(r.width * r.height * 4);
    for (let y = 0; y < r.height; y++) for (let x = 0; x < r.width; x++) if (isWallAt(r, x, y)) data.fill(255, (y * r.width + x) * 4, (y * r.width + x) * 4 + 4);
    const old = this.walls;
    this.walls = new Texture({ source: new BufferImageSource({ resource: data, width: r.width, height: r.height, scaleMode: "nearest", label: "muros-sala" }) });
    (this.mesh.shader as Shader).resources["uWalls"] = this.walls.source;
    if (old !== Texture.WHITE) old.destroy(true);
    (this.uniforms.uniforms["uWallsInfo"] as Float32Array).set([r.width, r.height, this.cfg.display.tileSize]);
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
    const low = frame.settings.quality === "baja";
    u["uSimple"] = low ? 1 : 0;
    const leg = L.legibility;
    u["uAmbientMin"] = ambientFloor(leg, hc);
    const amb = colorRgb01(atmos.ambient.color);
    const ambMax = Math.max(...amb, 1e-6);
    (u["uAmbientTint"] as Float32Array).set(amb.map((c) => c / ambMax));
    // Mismo ambiente que limpia el lightRT (LightPass), ya en unidades de luz.
    (u["uAmbient"] as Float32Array).set(amb.map((c) => (c / ambMax) * atmos.ambient.intensity));
    const bcol = colorRgb01(atmos.legibilityColor ?? leg.beaconColor);
    const bl = Math.max(1e-6, 0.2126 * bcol[0] + 0.7152 * bcol[1] + 0.0722 * bcol[2]);
    (u["uBeaconColor"] as Float32Array).set(bcol.map((c) => c / bl));
    const cl = colorRgb01(leg.contactLine.color);
    (u["uContact"] as Float32Array).set([cl[0], cl[1], cl[2], leg.contactLine.alpha]);
    const ll = leg.contactLine.light;
    if (ll && !this.sinLineaContacto) {
      (u["uLineLight"] as Float32Array).set([ll.targetRatio, ll.brightness, ll.maxLuminance, contactCrossoverFloor(ll, contourDarkLuminance(leg.contactLine.color))]);
      (u["uLineGate"] as Float32Array).set([Math.round(frame.player.x), Math.round(frame.player.y), ll.radiusPx, ll.fadePx]);
      (u["uCanto"] as Float32Array).set([contourMaxLuminance(ll.contourColors), ll.materialSamplePx, ll.onlyFacingDaniel ? 1 : 0, ll.materialSaturation]);
    } else (u["uLineLight"] as Float32Array).fill(0);

    const view = this.view;
    const room = view?.room ?? null;
    const anchor = view?.exitSign ?? null;
    const sign = anchor ? exitSign(anchor, UI) : null;
    const selected = room?.data.entities.find((e) => e.kind === "interactable" && e.id === frame.selectedInteractable) ?? null;
    const list = frameBeacons(
      {
        player: frame.player,
        interactable: selected ? { x: selected.x * T, y: selected.y * T } : null,
        exit: sign ? { x: sign.frame.x + sign.frame.w / 2, y: sign.frame.y + sign.frame.h / 2 } : null,
        highContrast: hc,
      },
      leg,
    );
    for (let i = 0; i < 4; i++) {
      const b = list[i];
      const arr = u[`uBeacon${i}`] as Float32Array;
      if (b) arr.set([b.x, b.y, b.radiusPx, b.minLight]);
      else arr.fill(0);
      (u["uBeaconInner"] as Float32Array)[i] = b?.innerFraction ?? 0;
      (u["uBeaconExp"] as Float32Array)[i] = b?.falloffExp ?? 0;
    }
    if (daniel) {
      (u["uPlayerBox"] as Float32Array).set([daniel.box.x, daniel.box.y, daniel.box.x + daniel.box.w, daniel.box.y + daniel.box.h]);
      (u["uPlayerBase"] as Float32Array).set([daniel.y, leg.playerBeacon.silhouetteMinLight ?? leg.playerBeacon.minLight]);
      (u["uSelfLight"] as Float32Array).set(selfLight);
    }

    u["uHeadroom"] = L.lightHeadroom;
    u["uBandCount"] = L.bands.count;
    u["uBandGamma"] = L.bands.gamma;
    // Calidad baja: bandas duras (sin tramado) y sin grano.
    u["uDither"] = low ? 0 : L.bands.ditherAmount;
    const g = atmos.grade;
    (u["uLift"] as Float32Array).set(g.lift);
    (u["uGain"] as Float32Array).set(g.gain);
    (u["uShadowTint"] as Float32Array).set(g.shadowTint);
    (u["uHighTint"] as Float32Array).set(g.highlightTint);
    u["uSaturation"] = g.saturation;
    u["uHighSaturation"] = g.highlightSaturation ?? g.saturation;
    (u["uShoulder"] as Float32Array).set([L.highlightShoulder.knee, L.highlightShoulder.width]);
    (u["uHighlightCap"] as Float32Array).set(colorRgb01(L.highlightCap));
    u["uGradeHighLuma"] = L.gradeHighlightLuma;
    const vu = this.vignetteUniforms.uniforms as Record<string, unknown>;
    (vu["uVignette"] as Float32Array).set([L.vignette.innerRadius, L.vignette.outerRadius, frame.flat ? 0 : L.vignette.maxDarken]);
    vu["uAspectGain"] = L.vignette.radiusGain;
    (u["uVignette"] as Float32Array).set(vu["uVignette"] as Float32Array);
    u["uVignetteGain"] = L.vignette.radiusGain;
    this.vignetteUniforms.update();
    u["uGrainAmount"] = low ? 0 : L.grain.amount;
    u["uGrainSeed"] = frame.settings.reduceFlicker ? 0 : Math.floor(frame.timeS * L.grain.fps) % 997;
    this.uniforms.update();

    // Capa emisiva (no se dibuja en modo plano).
    this.cam.position.set(-camX, -camY);
    const em = this.emissive;
    em.begin();
    this.outlineVisible = false;
    this.lensPixels = 0;
    this.outline.visible = false;
    if (!frame.flat) {
      const placed = selected ? view?.placed.find((p) => p.id === selected.id) : undefined;
      if (placed) {
        const mark = selectionMark({ x: placed.x, y: placed.y, w: placed.frame.w, h: placed.frame.h }, UI, hc);
        // Los anillos van siempre a valor pleno (DL-4); el pulso sólo anima los corchetes.
        for (const r of mark.rings) this.ring(r.x, r.y, r.w, r.h, pal(r.role === "outline" ? C.selectionOutline : C.selection), 1);
        const b = mark.brackets;
        this.brackets(b.x, b.y, b.w, b.h, pal(C.selection), b.armPx, selectionPulse(frame.timeS, UI, hc, frame.settings.reduceFlicker));
      }
      if (sign) {
        // SUSTITUTO del motor hasta que exista el asset: marco, panel pleno y pictograma
        // oscuro (flecha arriba si está abierta, barras si no). Medidas en ui.json.
        em.rect(sign.frame.x, sign.frame.y, sign.frame.w, sign.frame.h, pal(C.exitFrame));
        em.rect(sign.panel.x, sign.panel.y, sign.panel.w, sign.panel.h, pal(C.exitPanel));
        for (const r of sign.pictogram) em.rect(r.x, r.y, r.w, r.h, pal(C.exitPictogram));
      }
      // Lente de la lámpara (ES-203): sus píxeles a valor pleno, salvo los tapados por algo de delante.
      if (frame.lampOn && daniel?.frame && view) {
        const ll = L.lampLens;
        const f = daniel.frame;
        let cand = this.lensCache.get(f.name);
        if (!cand) {
          const rgb = colorRgb01(ll.albedo).map((c) => Math.round(c * 255)) as [number, number, number];
          cand = lensCandidates(view.kit.rgbaOf(f), f.w, f.h, rgb);
          this.lensCache.set(f.name, cand);
        }
        const [ox, oy] = L.cone.originOffsetPx[frame.player.facing];
        const lensColor = pal(ll.color);
        for (const [wx, wy] of lampLensPixels(cand, this.cfg.daniel.anchor, daniel.x, daniel.y, daniel.flipX, [daniel.x + ox, daniel.y + oy], ll.radiusPx)) {
          if (view.coveredAt(wx, wy, daniel.y)) continue;
          em.rect(wx, wy, 1, 1, lensColor);
          this.lensPixels++;
        }
      }
      // Contorno de Daniel si más de una fracción de su silueta queda detrás de algo.
      if (daniel?.frame && view && daniel.covered >= UI.occlusionOutline.minCoveredFraction) {
        // Contorno doble (DL-103): N0 pegado a la silueta y N7 por fuera; uno de los dos da
        // contraste sobre un oclusor claro u oscuro. Los colores van en la textura.
        const tex: Texture = view.kit.outline(daniel.frame, pal(C.occlusionOutlineInner), pal(C.occlusionOutline));
        const o = this.outline;
        o.texture = tex;
        const [ax, ay] = this.cfg.daniel.anchor;
        // La textura de contorno crece 2 px por lado: el ancla se desplaza 2 px.
        o.anchor.set((ax + 2) / tex.width, (ay + 2) / tex.height);
        o.position.set(daniel.x, daniel.y);
        o.scale.x = daniel.flipX ? -1 : 1;
        o.tint = 0xffffff;
        o.visible = true;
        this.outlineVisible = true;
      }
    }
    em.end();

    this.renderer.render({ container: this.root, target: this.sceneRT, clear: true, clearColor: [0, 0, 0, 1] });
    return this.sceneRT;
  }

  /** Viñeta y capa emisiva sobre sceneRT (sin limpiar). Llamar tras `render` y los efectos. */
  renderOverlay(): void {
    this.renderer.render({ container: this.overlayRoot, target: this.sceneRT, clear: false });
  }

  private ring(x: number, y: number, w: number, h: number, color: number, alpha: number): void {
    const em = this.emissive;
    em.rect(x, y, w, 1, color, alpha);
    em.rect(x, y + h - 1, w, 1, color, alpha);
    em.rect(x, y + 1, 1, h - 2, color, alpha);
    em.rect(x + w - 1, y + 1, 1, h - 2, color, alpha);
  }

  private brackets(x: number, y: number, w: number, h: number, color: number, k: number, alpha: number): void {
    const em = this.emissive;
    for (const [bx, by, sx, sy] of [
      [x, y, 1, 1],
      [x + w - 1, y, -1, 1],
      [x, y + h - 1, 1, -1],
      [x + w - 1, y + h - 1, -1, -1],
    ] as const) {
      em.rect(sx > 0 ? bx : bx - k + 1, by, k, 1, color, alpha);
      em.rect(bx, sy > 0 ? by : by - k + 1, 1, k, color, alpha);
    }
  }

  get size(): { w: number; h: number } {
    return { w: this.rtW, h: this.rtH };
  }
}
