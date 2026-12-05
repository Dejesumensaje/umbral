// Pasada 2: lightRT = ambiente (color de limpieza) + luces de sala con oclusión + halo y
// cono del jugador, todo aditivo. El RT se alarga `lightBottomMarginPx` bajo la vista para
// que los objetos altos del borde inferior puedan leer la luz de su base.
// Oclusión: muros y huellas de props con `occludesLight`; el sangrado (luz sobre el remate)
// sólo se aplica a impactos contra muros, así no hay fuga detrás de un prop de 1 tile.
import { Container, RenderTexture, type Renderer } from "pixi.js";
import { OCC_WALL, type Room } from "../../Game/Content/room.ts";
import { flickerIntensity } from "../../Game/Systems/flicker.ts";
import { bleedPolygon, segmentsFromGrid, visibilityPolygon, type Segment } from "../../Game/Systems/visibility.ts";
import type { Atmosphere, RenderConfig, RenderFrame } from "../config.ts";
import { colorRgb01 } from "../palette.ts";
import { LightMesh } from "../world/LightMeshes.ts";

const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] } as const;

function smooth(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

interface RoomLight {
  id: string;
  kind: "point" | "emergency";
  mesh: LightMesh;
  intensity: number;
  seed: number;
}

export class LightPass {
  readonly rtHigh: RenderTexture;
  readonly rtLow: RenderTexture;
  private readonly root = new Container();
  private readonly cam = new Container();
  private readonly halo = new LightMesh("halo");
  private readonly cone = new LightMesh("cono");
  private roomLights: RoomLight[] = [];
  private segments: Segment[] = [];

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
  }

  setRoom(room: Room): void {
    for (const l of this.roomLights) l.mesh.mesh.destroy();
    this.cam.removeChildren();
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
      mesh.setParams({
        cx,
        cy,
        radius,
        color: colorRgb01(def.color),
        outerColor: colorRgb01(def.outerColor ?? def.color),
        squashY: def.squashY ?? L.point.squashY,
        intensity: def.intensity,
        falloffExp: def.falloffExp ?? L.point.falloffExp,
        headroom: L.lightHeadroom,
      });
      this.cam.addChild(mesh.mesh);
      return { id: def.id, kind: def.kind, mesh, intensity: def.intensity, seed: def.flickerSeed ?? 0 };
    });
    this.cam.addChild(this.halo.mesh, this.cone.mesh);
  }

  private poly(cx: number, cy: number, r: number): ReturnType<typeof bleedPolygon> {
    return bleedPolygon(visibilityPolygon(cx, cy, this.segments, r), cx, cy, this.cfg.light.wallBleedPx, (k) => k === OCC_WALL);
  }

  /** Intensidad actual de una luz de sala (0 si está apagada). */
  intensityOf(id: string, frame: RenderFrame): number {
    const l = this.roomLights.find((r) => r.id === id);
    if (!l || frame.lightsOff[id]) return 0;
    if (l.kind !== "emergency") return l.intensity;
    return l.intensity * flickerIntensity(frame.timeS, l.seed, this.cfg.light.flicker, frame.settings.reduceFlicker);
  }

  render(frame: RenderFrame, atmos: Atmosphere, margin: number): RenderTexture {
    const L = this.cfg.light;
    const T = this.cfg.display.tileSize;
    const low = frame.settings.quality === "baja";
    const scale = low ? L.lowQualityLightScale : 1;
    this.cam.scale.set(scale);
    this.cam.position.set(-(frame.cam.intX - margin) * scale, -(frame.cam.intY - margin) * scale);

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
      this.halo.setParams({
        cx: hx,
        cy: hy,
        radius: r,
        color: colorRgb01(L.halo.color),
        outerColor: colorRgb01(L.halo.outerColor),
        squashY: L.halo.squashY,
        intensity: L.halo.intensity,
        falloffExp: L.halo.falloffExp,
        headroom: L.lightHeadroom,
      });
    } else this.halo.mesh.visible = false;

    if (frame.lampOn) {
      const [ox, oy] = L.cone.originOffsetPx[frame.player.facing];
      const cx = px + ox;
      const cy = py + oy;
      const r = L.cone.rangeTiles * T;
      const [dx, dy] = DIRS[frame.player.facing];
      const half = (L.cone.halfAngleDeg * Math.PI) / 180;
      const soft = (L.cone.softnessDeg * Math.PI) / 180;
      this.cone.setPolygon(cx, cy, this.poly(cx, cy, r));
      this.cone.setParams({
        cx,
        cy,
        radius: r,
        color: colorRgb01(L.cone.color),
        outerColor: colorRgb01(L.cone.outerColor),
        intensity: L.cone.intensity,
        falloffExp: L.cone.falloffExp,
        headroom: L.lightHeadroom,
        cone: { dirX: dx, dirY: dy, cosInner: Math.cos(Math.max(0, half - soft)), cosOuter: Math.cos(half + soft), nearFadePx: L.cone.nearFadePx },
      });
    } else this.cone.mesh.visible = false;

    // Ambiente = tinte normalizado (el color más intenso a 1) × intensidad.
    const tint = colorRgb01(atmos.ambient.color);
    const k = atmos.ambient.intensity / Math.max(...tint, 1e-6) / L.lightHeadroom;
    const [ar, ag, ab] = tint;
    const target = low ? this.rtLow : this.rtHigh;
    this.renderer.render({ container: this.root, target, clear: true, clearColor: [ar * k, ag * k, ab * k, 1] });
    return target;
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

  /** Para describe(): segmentos de oclusión de la sala (con su tipo). */
  get wallSegments(): readonly Segment[] {
    return this.segments;
  }
}
