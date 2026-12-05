// Pasada 2: lightRT = ambiente (color de limpieza) + luces de sala con oclusión + halo y
// cono del jugador, todo aditivo. El RT se alarga `lightBottomMarginPx` bajo la vista para
// que los objetos altos del borde inferior puedan leer la luz de su base.
// Oclusión: muros y huellas de props con `occludesLight`; el sangrado (luz sobre el remate)
// sólo se aplica a impactos contra muros, así no hay fuga detrás de un prop de 1 tile.
// Calidad BAJA (RD-7): sin polígonos de visibilidad ni oclusión. Cada luz es un sprite
// aditivo con su gradiente horneado una vez (misma fórmula, light.frag) a la escala de
// `lowQualityLightScale`; el cono se hornea mirando al este y se gira en pasos de 90°.
import { Container, RenderTexture, Sprite, type Renderer } from "pixi.js";
import { OCC_WALL, type Room } from "../../Game/Content/room.ts";
import { flickerIntensity } from "../../Game/Systems/flicker.ts";
import { bleedPolygon, segmentsFromGrid, visibilityPolygon, type Segment } from "../../Game/Systems/visibility.ts";
import type { Atmosphere, RenderConfig, RenderFrame } from "../config.ts";
import { colorRgb01 } from "../palette.ts";
import { LightMesh, type LightParams } from "../world/LightMeshes.ts";

const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] } as const;

function smooth(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

interface RoomLight {
  id: string;
  kind: "point" | "emergency";
  mesh: LightMesh;
  /** Gradiente horneado (calidad baja). */
  low: Sprite;
  intensity: number;
  seed: number;
}

/** Giro del gradiente del cono (horneado mirando al este) por orientación, en cuartos de vuelta. */
const QUARTER_TURNS = { E: 0, S: 1, W: 2, N: 3 } as const;

export class LightPass {
  readonly rtHigh: RenderTexture;
  readonly rtLow: RenderTexture;
  private readonly root = new Container();
  private readonly cam = new Container();
  private readonly halo = new LightMesh("halo");
  private readonly cone = new LightMesh("cono");
  private roomLights: RoomLight[] = [];
  private segments: Segment[] = [];
  private room: Room | null = null;
  /** Calidad baja: sprites de gradiente horneado. */
  private readonly lowRoot = new Container();
  private readonly lowCam = new Container();
  private readonly lowHalo = new Sprite();
  private readonly lowCone = new Sprite();
  private readonly baked: RenderTexture[] = [];
  private readonly bakeMesh = new LightMesh("horneado");
  private readonly bakeRoot = new Container();
  /** Fragmentos de luz sombreados en el último frame (estimación por áreas), para medir el ahorro. */
  lastLightFragments = 0;

  private readonly renderer: Renderer;
  private readonly cfg: RenderConfig;

  readonly height: number;

  constructor(renderer: Renderer, cfg: RenderConfig, rtW: number, rtH: number) {
    this.renderer = renderer;
    this.cfg = cfg;
    rtH += cfg.display.lightBottomMarginPx;
    this.height = rtH;
    this.rtHigh = RenderTexture.create({ width: rtW, height: rtH, resolution: 1, antialias: false, scaleMode: "nearest" });
    const s = cfg.light.lowQualityLightScale;
    this.rtLow = RenderTexture.create({ width: Math.ceil(rtW * s), height: Math.ceil(rtH * s), resolution: 1, antialias: false, scaleMode: "linear" });
    this.root.addChild(this.cam);
    this.lowRoot.addChild(this.lowCam);
    this.bakeRoot.addChild(this.bakeMesh.mesh);
    for (const sp of [this.lowHalo, this.lowCone]) {
      sp.anchor.set(0.5);
      sp.blendMode = "add";
    }
    this.bakePlayerLights();
  }

  /**
   * Hornea el gradiente de una luz centrada en un RT cuadrado de lado 2·radio·escala.
   * `params` lleva el centro en (0, 0). Devuelve la textura (lineal: se amplía al dibujar).
   */
  private bake(params: Omit<LightParams, "cx" | "cy">): RenderTexture {
    const s = this.cfg.light.lowQualityLightScale;
    const r = params.radius;
    const side = Math.max(2, Math.ceil(2 * r * s));
    const rt = RenderTexture.create({ width: side, height: side, resolution: 1, antialias: false, scaleMode: "linear" });
    this.bakeMesh.setPolygon(0, 0, [
      { x: -r, y: -r },
      { x: r, y: -r },
      { x: r, y: r },
      { x: -r, y: r },
    ]);
    this.bakeMesh.setParams({ ...params, cx: 0, cy: 0 });
    this.bakeMesh.mesh.scale.set(s);
    this.bakeMesh.mesh.position.set(side / 2, side / 2);
    this.renderer.render({ container: this.bakeRoot, target: rt, clear: true, clearColor: [0, 0, 0, 1] });
    this.baked.push(rt);
    return rt;
  }

  private haloParams(): Omit<LightParams, "cx" | "cy"> {
    const L = this.cfg.light;
    const h = L.halo;
    return { radius: h.radiusTiles * this.cfg.display.tileSize, color: colorRgb01(h.color), outerColor: colorRgb01(h.outerColor), squashY: h.squashY, intensity: h.intensity, falloffExp: h.falloffExp, headroom: L.lightHeadroom };
  }

  private coneParams(dirX: number, dirY: number): Omit<LightParams, "cx" | "cy"> {
    const L = this.cfg.light;
    const c = L.cone;
    const half = (c.halfAngleDeg * Math.PI) / 180;
    const soft = (c.softnessDeg * Math.PI) / 180;
    return {
      radius: c.rangeTiles * this.cfg.display.tileSize,
      color: colorRgb01(c.color),
      outerColor: colorRgb01(c.outerColor),
      intensity: c.intensity,
      falloffExp: c.falloffExp,
      headroom: L.lightHeadroom,
      cone: { dirX, dirY, cosInner: Math.cos(Math.max(0, half - soft)), cosOuter: Math.cos(half + soft), nearFadePx: c.nearFadePx },
    };
  }

  private bakePlayerLights(): void {
    this.lowHalo.texture = this.bake(this.haloParams());
    this.lowCone.texture = this.bake(this.coneParams(1, 0));
    const inv = 1 / this.cfg.light.lowQualityLightScale;
    this.lowHalo.scale.set(inv);
    this.lowCone.scale.set(inv);
  }

  /** Tras recuperar el contexto WebGL: los gradientes horneados se han perdido. */
  rebuildResources(): void {
    for (const rt of this.baked) rt.destroy(true);
    this.baked.length = 0;
    this.bakePlayerLights();
    if (this.room) this.setRoom(this.room);
  }

  setRoom(room: Room): void {
    this.room = room;
    for (const l of this.roomLights) {
      l.mesh.mesh.destroy();
      const i = this.baked.indexOf(l.low.texture as RenderTexture);
      if (i >= 0) this.baked.splice(i, 1);
      l.low.texture.destroy(true);
      l.low.destroy();
    }
    this.cam.removeChildren();
    this.lowCam.removeChildren();
    const T = this.cfg.display.tileSize;
    const L = this.cfg.light;
    this.segments = segmentsFromGrid(room.occluder, room.width, room.height, T, OCC_WALL);
    this.roomLights = room.data.lights.map((def) => {
      const mesh = new LightMesh(def.id);
      const cx = def.x * T;
      const cy = def.y * T;
      const radius = def.radiusTiles * T;
      // Luz estática: el polígono se calcula una vez; el parpadeo sólo cambia la intensidad.
      mesh.setPolygon(cx, cy, this.poly(cx, cy, radius));
      const params = {
        radius,
        color: colorRgb01(def.color),
        outerColor: colorRgb01(def.outerColor ?? def.color),
        squashY: def.squashY ?? L.point.squashY,
        intensity: def.intensity,
        falloffExp: def.falloffExp ?? L.point.falloffExp,
        headroom: L.lightHeadroom,
      };
      mesh.setParams({ ...params, cx, cy });
      this.cam.addChild(mesh.mesh);
      const low = new Sprite(this.bake(params));
      low.anchor.set(0.5);
      low.blendMode = "add";
      low.scale.set(1 / L.lowQualityLightScale);
      low.position.set(cx, cy);
      this.lowCam.addChild(low);
      return { id: def.id, kind: def.kind, mesh, low, intensity: def.intensity, seed: def.flickerSeed ?? 0 };
    });
    this.cam.addChild(this.halo.mesh, this.cone.mesh);
    this.lowCam.addChild(this.lowHalo, this.lowCone);
  }

  private poly(cx: number, cy: number, r: number): ReturnType<typeof bleedPolygon> {
    return bleedPolygon(visibilityPolygon(cx, cy, this.segments, r), cx, cy, this.cfg.light.wallBleedPx, (k) => k === OCC_WALL);
  }

  /** Intensidad actual de una luz de sala (0 si está apagada). */
  intensityOf(id: string, frame: RenderFrame): number {
    const l = this.roomLights.find((r) => r.id === id);
    if (!l || frame.lightsOff[id]) return 0;
    if (l.kind !== "emergency") return l.intensity;
    return l.intensity * flickerIntensity(frame.timeS, l.seed, this.cfg.light.flicker, frame.settings.reduceFlicker, frame.flickerSuppressed);
  }

  private ambientClear(atmos: Atmosphere): [number, number, number, number] {
    // Ambiente = tinte normalizado (el color más intenso a 1) × intensidad.
    const tint = colorRgb01(atmos.ambient.color);
    const k = atmos.ambient.intensity / Math.max(...tint, 1e-6) / this.cfg.light.lightHeadroom;
    return [tint[0] * k, tint[1] * k, tint[2] * k, 1];
  }

  /** Calidad baja: gradientes horneados, sin polígonos ni oclusión, a media resolución. */
  private renderLow(frame: RenderFrame, atmos: Atmosphere, margin: number): RenderTexture {
    const L = this.cfg.light;
    const s = L.lowQualityLightScale;
    this.lowCam.scale.set(s);
    this.lowCam.position.set(-(frame.cam.intX - margin) * s, -(frame.cam.intY - margin) * s);
    let frags = this.rtLow.width * this.rtLow.height;
    const area = (sp: Sprite): number => sp.texture.width * sp.texture.height;
    for (const l of this.roomLights) {
      const k = this.intensityOf(l.id, frame);
      l.low.visible = k > 0;
      // El gradiente lleva la intensidad nominal: el parpadeo sólo lo atenúa.
      const a = l.intensity > 0 ? Math.min(1, k / l.intensity) : 0;
      l.low.tint = (Math.round(a * 255) << 16) | (Math.round(a * 255) << 8) | Math.round(a * 255);
      if (l.low.visible) frags += area(l.low);
    }
    const px = frame.player.x;
    const py = frame.player.y;
    this.lowHalo.visible = frame.halo;
    if (frame.halo) {
      this.lowHalo.position.set(px + L.halo.originOffsetPx[0], py + L.halo.originOffsetPx[1]);
      frags += area(this.lowHalo);
    }
    this.lowCone.visible = frame.lampOn;
    if (frame.lampOn) {
      const [ox, oy] = L.cone.originOffsetPx[frame.player.facing];
      this.lowCone.position.set(px + ox, py + oy);
      this.lowCone.rotation = (QUARTER_TURNS[frame.player.facing] * Math.PI) / 2;
      frags += area(this.lowCone);
    }
    this.lastLightFragments = frags;
    this.renderer.render({ container: this.lowRoot, target: this.rtLow, clear: true, clearColor: this.ambientClear(atmos) });
    return this.rtLow;
  }

  render(frame: RenderFrame, atmos: Atmosphere, margin: number): RenderTexture {
    if (frame.settings.quality === "baja") return this.renderLow(frame, atmos, margin);
    const L = this.cfg.light;
    const T = this.cfg.display.tileSize;
    this.cam.position.set(-(frame.cam.intX - margin), -(frame.cam.intY - margin));

    for (const l of this.roomLights) {
      const k = this.intensityOf(l.id, frame);
      l.mesh.mesh.visible = k > 0;
      const u = l.mesh.uniforms.uniforms as Record<string, unknown>;
      u["uIntensity"] = k;
      l.mesh.uniforms.update();
    }

    const px = frame.player.x;
    const py = frame.player.y;
    if (frame.halo) {
      const hx = px + L.halo.originOffsetPx[0];
      const hy = py + L.halo.originOffsetPx[1];
      const r = L.halo.radiusTiles * T;
      this.halo.setPolygon(hx, hy, this.poly(hx, hy, r));
      this.halo.setParams({ ...this.haloParams(), cx: hx, cy: hy });
    } else this.halo.mesh.visible = false;

    if (frame.lampOn) {
      const [ox, oy] = L.cone.originOffsetPx[frame.player.facing];
      const cx = px + ox;
      const cy = py + oy;
      const [dx, dy] = DIRS[frame.player.facing];
      this.cone.setPolygon(cx, cy, this.poly(cx, cy, L.cone.rangeTiles * T));
      this.cone.setParams({ ...this.coneParams(dx, dy), cx, cy });
    } else this.cone.mesh.visible = false;

    // Cota superior: cada malla cubre como mucho todo el RT (el fragmento corre en todo el polígono).
    const full = this.rtHigh.width * this.rtHigh.height;
    const disc = (r: number): number => Math.min(full, Math.PI * r * r);
    let frags = full;
    for (const l of this.roomLights) if (l.mesh.mesh.visible) frags += disc((l.mesh.uniforms.uniforms as Record<string, number>)["uRadius"] as number);
    if (frame.halo) frags += disc(L.halo.radiusTiles * T);
    if (frame.lampOn) frags += disc(L.cone.rangeTiles * T);
    this.lastLightFragments = frags;

    this.renderer.render({ container: this.root, target: this.rtHigh, clear: true, clearColor: this.ambientClear(atmos) });
    return this.rtHigh;
  }

  /**
   * Luz que aportan el halo y el cono de Daniel en un punto (unidades de luz, sin oclusión):
   * misma fórmula que light.frag. La composición la resta de la silueta de Daniel.
   */
  selfLight(frame: RenderFrame, x: number, y: number): [number, number, number] {
    const L = this.cfg.light;
    const T = this.cfg.display.tileSize;
    const out: [number, number, number] = [0, 0, 0];
    const add = (cx: number, cy: number, radius: number, squash: number, exp: number, inten: number, inner: string, outer: string, cone?: { dir: readonly [number, number]; cosIn: number; cosOut: number; near: number }): void => {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy / squash);
      const r = Math.min(1, Math.max(0, 1 - dist / radius));
      let f = Math.pow(r, exp);
      if (cone) {
        const len = Math.hypot(dx, dy);
        const c = (dx * cone.dir[0] + dy * cone.dir[1]) / Math.max(len, 1e-3);
        f *= smooth(cone.cosOut, cone.cosIn, c) * smooth(0, cone.near, len);
      }
      const a = colorRgb01(inner);
      const b = colorRgb01(outer);
      for (let i = 0; i < 3; i++) out[i] = (out[i] as number) + ((b[i] as number) + ((a[i] as number) - (b[i] as number)) * r) * inten * f;
    };
    const px = frame.player.x;
    const py = frame.player.y;
    if (frame.halo) {
      const h = L.halo;
      add(px + h.originOffsetPx[0], py + h.originOffsetPx[1], h.radiusTiles * T, h.squashY, h.falloffExp, h.intensity, h.color, h.outerColor);
    }
    if (frame.lampOn) {
      const c = L.cone;
      const [ox, oy] = c.originOffsetPx[frame.player.facing];
      const half = (c.halfAngleDeg * Math.PI) / 180;
      const soft = (c.softnessDeg * Math.PI) / 180;
      add(px + ox, py + oy, c.rangeTiles * T, 1, c.falloffExp, c.intensity, c.color, c.outerColor, {
        dir: DIRS[frame.player.facing],
        cosIn: Math.cos(Math.max(0, half - soft)),
        cosOut: Math.cos(half + soft),
        near: Math.max(1e-3, c.nearFadePx),
      });
    }
    return out;
  }

  /** Gradientes horneados de la calidad baja (para la estimación de memoria). */
  get bakedTextures(): readonly RenderTexture[] {
    return this.baked;
  }

  /** Para describe(): segmentos de oclusión de la sala (con su tipo). */
  get wallSegments(): readonly Segment[] {
    return this.segments;
  }
}
