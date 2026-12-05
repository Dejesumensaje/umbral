// Mundo de albedo de una sala: suelo y tapas horneados en una RenderTexture, caras de
// muro y entidades ordenadas por la Y de su base (pies), Daniel montado por piezas.
import { Container, RenderTexture, Sprite, Texture, type Renderer } from "pixi.js";
import { isSolidAt, tileAt, type Room } from "../../Game/Content/room.ts";
import { pose, walkPhase, type RigPart } from "../../Game/Presentation/rig.ts";
import type { RenderConfig, RenderFrame } from "../config.ts";
import { pal } from "../palette.ts";
import { OPEN_E, OPEN_N, OPEN_S, OPEN_W, type TileTextureSource } from "./TileTextureSource.ts";

export interface FaceInfo {
  /** Rectángulo visual en px de mundo. */
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Pool de sprites blancos teñidos para pintar piezas rectangulares. */
export class RectPool {
  readonly container = new Container();
  private readonly sprites: Sprite[] = [];
  private used = 0;
  begin(): void {
    this.used = 0;
  }
  rect(x: number, y: number, w: number, h: number, color: number, alpha = 1): void {
    let s = this.sprites[this.used];
    if (!s) {
      s = new Sprite(Texture.WHITE);
      this.sprites.push(s);
      this.container.addChild(s);
    }
    s.visible = true;
    s.position.set(x, y);
    s.width = w;
    s.height = h;
    s.tint = color;
    s.alpha = alpha;
    this.used++;
  }
  end(): void {
    for (let i = this.used; i < this.sprites.length; i++) (this.sprites[i] as Sprite).visible = false;
  }
}

export class RoomView {
  /** Hijo de la cámara: suelo horneado + capa ordenada. */
  readonly world = new Container();
  readonly widthPx: number;
  readonly heightPx: number;
  readonly faces: FaceInfo[] = [];
  private readonly floorRT: RenderTexture;
  private readonly sorted = new Container();
  private readonly daniel = new RectPool();
  private lastParts: RigPart[] = [];

  private readonly renderer: Renderer;
  readonly room: Room;
  private readonly tiles: TileTextureSource;
  private readonly cfg: RenderConfig;

  constructor(renderer: Renderer, room: Room, tiles: TileTextureSource, cfg: RenderConfig) {
    this.renderer = renderer;
    this.room = room;
    this.tiles = tiles;
    this.cfg = cfg;
    const T = cfg.display.tileSize;
    this.widthPx = room.width * T;
    this.heightPx = room.height * T;
    this.floorRT = RenderTexture.create({ width: this.widthPx, height: this.heightPx, resolution: 1, antialias: false, scaleMode: "nearest" });
    this.bake();
    this.world.addChild(new Sprite(this.floorRT));
    this.sorted.sortableChildren = true;
    this.world.addChild(this.sorted);
    this.buildSorted();
    this.sorted.addChild(this.daniel.container);
  }

  /** Hornea suelo y tapas. Repetir si cambia una puerta o se pierde el contexto. */
  bake(): void {
    const T = this.cfg.display.tileSize;
    const r = this.room;
    const root = new Container();
    for (let y = 0; y < r.height; y++) {
      for (let x = 0; x < r.width; x++) {
        const id = tileAt(r, x, y) as string;
        let tex: Texture;
        if (!isSolidAt(r, x, y)) tex = this.tiles.floor(id, x, y);
        else {
          let mask = 0;
          if (!isSolidAt(r, x, y - 1)) mask |= OPEN_N;
          if (!isSolidAt(r, x + 1, y)) mask |= OPEN_E;
          if (!isSolidAt(r, x, y + 1)) mask |= OPEN_S;
          if (!isSolidAt(r, x - 1, y)) mask |= OPEN_W;
          tex = this.tiles.wallTop(id, mask & ~OPEN_S);
        }
        const s = new Sprite(tex);
        s.position.set(x * T, y * T);
        root.addChild(s);
      }
    }
    this.renderer.render({ container: root, target: this.floorRT, clear: true, clearColor: [0, 0, 0, 1] });
    root.destroy({ children: true });
  }

  private buildSorted(): void {
    const T = this.cfg.display.tileSize;
    const r = this.room;
    for (let y = 0; y < r.height; y++) {
      for (let x = 0; x < r.width; x++) {
        if (!isSolidAt(r, x, y) || isSolidAt(r, x, y + 1)) continue;
        const id = tileAt(r, x, y) as string;
        const def = Object.values(r.data.legend).find((d) => d.tile === id);
        const faceH = def?.faceHeightPx ?? this.cfg.display.wallFaceHeightPx;
        const capH = def?.capHeightPx ?? this.cfg.display.wallCapHeightPx;
        const s = new Sprite(this.tiles.wallFace(id, faceH, capH));
        const bottom = (y + 1) * T;
        s.position.set(x * T, bottom - faceH - capH);
        s.zIndex = bottom;
        this.sorted.addChild(s);
        this.faces.push({ x: x * T, y: bottom - faceH - capH, w: T, h: faceH + capH });
      }
    }
    for (const e of r.data.entities) {
      if (e.kind !== "interactable" || !e.sprite) continue;
      const tex = this.tiles.sprite(e.sprite);
      const s = new Sprite(tex);
      s.anchor.set(0.5, 0.5);
      s.position.set(Math.round(e.x * T), Math.round(e.y * T));
      s.zIndex = Math.round(e.y * T) + tex.height / 2;
      this.sorted.addChild(s);
    }
  }

  /** Coloca a Daniel y devuelve sus piezas (para la capa emisiva). */
  update(frame: RenderFrame): RigPart[] {
    const px = Math.round(frame.player.x);
    const py = Math.round(frame.player.y);
    const parts = pose(
      { phase: walkPhase(frame.player.distance, this.cfg.rig), facing: frame.player.facing, moving: frame.player.moving, timeS: frame.timeS, lampOn: frame.lampOn },
      this.cfg.rig,
    );
    const d = this.daniel;
    d.begin();
    const outline = pal("N0");
    for (const q of parts) if (!q.noOutline) d.rect(px + q.x - 1, py + q.y - 1, q.w + 2, q.h + 2, outline);
    for (const q of parts) d.rect(px + q.x, py + q.y, q.w, q.h, pal(q.color));
    d.end();
    d.container.zIndex = py;
    this.lastParts = parts;
    return parts;
  }

  get danielParts(): RigPart[] {
    return this.lastParts;
  }

  destroy(): void {
    this.world.destroy({ children: true });
    this.floorRT.destroy(true);
  }
}
