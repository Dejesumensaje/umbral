// Pasada 2: lightRT = ambiente (color de limpieza) + luces de sala con oclusión + halo y
// cono del jugador, todo aditivo.
import { Container, RenderTexture, type Renderer } from "pixi.js";
import type { Room } from "../../Game/Content/room.ts";
import { flickerIntensity } from "../../Game/Systems/flicker.ts";
import { bleedPolygon, segmentsFromGrid, visibilityPolygon, type Segment } from "../../Game/Systems/visibility.ts";
import type { Atmosphere, RenderConfig, RenderFrame } from "../config.ts";
import { hexToRgb01 } from "../palette.ts";
import { LightMesh } from "../world/LightMeshes.ts";

const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] } as const;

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

  constructor(renderer: Renderer, cfg: RenderConfig, rtW: number, rtH: number) {
    this.renderer = renderer;
    this.cfg = cfg;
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
    this.segments = segmentsFromGrid(room.opaque, room.width, room.height, T);
    this.roomLights = room.data.lights.map((def) => {
      const mesh = new LightMesh(def.id);
      const cx = def.x * T;
      const cy = def.y * T;
      const radius = def.radiusTiles * T;
      // Luz estática: el polígono se calcula una vez; el parpadeo sólo cambia la intensidad.
      mesh.setPolygon(cx, cy, bleedPolygon(visibilityPolygon(cx, cy, this.segments, radius), cx, cy, L.wallBleedPx));
      mesh.setParams({ cx, cy, radius, color: hexToRgb01(def.color), intensity: def.intensity, falloffExp: L.pointFalloffExp, headroom: L.lightHeadroom });
      this.cam.addChild(mesh.mesh);
      return { id: def.id, kind: def.kind, mesh, intensity: def.intensity, seed: def.flickerSeed ?? 0 };
    });
    this.cam.addChild(this.halo.mesh, this.cone.mesh);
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
      this.halo.setPolygon(hx, hy, bleedPolygon(visibilityPolygon(hx, hy, this.segments, r), hx, hy, L.wallBleedPx));
      this.halo.setParams({ cx: hx, cy: hy, radius: r, color: hexToRgb01(L.halo.color), intensity: L.halo.intensity, falloffExp: L.halo.falloffExp, headroom: L.lightHeadroom });
    } else this.halo.mesh.visible = false;

    if (frame.lampOn) {
      const [ox, oy] = L.cone.originOffsetPx[frame.player.facing];
      const cx = px + ox;
      const cy = py + oy;
      const r = L.cone.rangeTiles * T;
      const [dx, dy] = DIRS[frame.player.facing];
      const half = (L.cone.halfAngleDeg * Math.PI) / 180;
      const soft = (L.cone.softnessDeg * Math.PI) / 180;
      this.cone.setPolygon(cx, cy, bleedPolygon(visibilityPolygon(cx, cy, this.segments, r), cx, cy, L.wallBleedPx));
      this.cone.setParams({
        cx,
        cy,
        radius: r,
        color: hexToRgb01(L.cone.color),
        intensity: L.cone.intensity,
        falloffExp: L.cone.falloffExp,
        headroom: L.lightHeadroom,
        cone: { dirX: dx, dirY: dy, cosInner: Math.cos(Math.max(0, half - soft)), cosOuter: Math.cos(half + soft), nearFadePx: L.cone.nearFadePx },
      });
    } else this.cone.mesh.visible = false;

    // Ambiente = tinte normalizado (el color más intenso a 1) × intensidad.
    const tint = hexToRgb01(atmos.ambient.color);
    const k = atmos.ambient.intensity / Math.max(...tint, 1e-6) / L.lightHeadroom;
    const [ar, ag, ab] = tint;
    const target = low ? this.rtLow : this.rtHigh;
    this.renderer.render({ container: this.root, target, clear: true, clearColor: [ar * k, ag * k, ab * k, 1] });
    return target;
  }

  /** Para describe(): segmentos de muro de la sala. */
  get wallSegments(): readonly Segment[] {
    return this.segments;
  }
}
