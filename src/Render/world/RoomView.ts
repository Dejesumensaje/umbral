// Mundo de albedo de una sala con el kit real:
//   - suelo horneado por celdas de 2 × 2 tiles (`suelo_*`) y tapas (`muro_tapa`) con
//     contorno de 1 px donde la tapa toca suelo;
//   - capa ordenada en Y: bloques de muro norte, props con el ancla del atlas,
//     interactuables y Daniel (atlas; marioneta procedural sólo si el atlas falta).
// En paralelo mantiene la capa de BASES: las mismas siluetas teñidas con la Y de su base,
// para que la composición ilumine cada objeto alto con la luz del suelo delante de él.
import { Container, RenderTexture, Sprite, Texture, type Renderer } from "pixi.js";
import { footprintBounds, isWallAt, type Room } from "../../Game/Content/room.ts";
import { danielFrame } from "../../Game/Presentation/danielAnim.ts";
import { pose, walkPhase, type RigPart } from "../../Game/Presentation/rig.ts";
import type { RenderConfig, RenderFrame } from "../config.ts";
import { darkestNeutral, pal } from "../palette.ts";
import type { KitFrame, KitSource } from "./KitSource.ts";

export interface Box {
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

/**
 * Color que codifica dónde lee la luz un objeto alto (capa de bases; el alfa marca «hay objeto»):
 *   G = 8 bits bajos de la Y de la base; R = 4 bits altos de la Y, + bit 7 si la X es por
 *   píxel, + bit 6 si sólo vale la sonda sur; B = X de muestreo módulo 256 (se reconstruye
 *   junto al píxel: los objetos miden < 256 px).
 * `sampleX` null → cada columna del sprite lee su propia X (caras de muro); un número → todo
 * el sprite lee la luz en ese punto y en sondas alrededor de la huella (props: no se
 * sombrean a sí mismos). `southOnly` (Daniel) → sólo el suelo delante de los pies: su
 * propio cono no lo ilumina. `blocks` (bit 5 de R) → el objeto es un obstáculo (muro norte
 * o prop con huella sólida): la composición le dibuja el canto de contacto (DL-101, ES-201).
 */
export function encodeBase(baseY: number, sampleX: number | null, southOnly = false, blocks = false): number {
  const y = Math.max(0, Math.min(4095, Math.round(baseY)));
  const flags = (sampleX === null ? 128 : 0) | (southOnly ? 64 : 0) | (blocks ? BASE_BLOCKS : 0);
  const bx = sampleX === null ? 0 : ((Math.round(sampleX) % 256) + 256) % 256;
  return (((y >> 8) | flags) << 16) | ((y & 255) << 8) | bx;
}

/** Bit 5 de R en la capa de bases: obstáculo (huella sólida). */
export const BASE_BLOCKS = 32;

export interface Placed {
  id: string;
  kind: "muro-norte" | "prop" | "interactuable";
  frame: KitFrame;
  /** Esquina superior izquierda del sprite en px de mundo. */
  x: number;
  y: number;
  z: number;
  /** Y de la base (px de mundo). */
  baseY: number;
  /** X donde se lee la luz (null = la de cada columna). */
  sampleX: number | null;
  /** Obstáculo: tiene huella sólida (muros norte, props con `footprint`). */
  blocks: boolean;
}

export interface DanielDraw {
  frame: KitFrame | null;
  name: string;
  x: number;
  y: number;
  flipX: boolean;
  /** Rectángulo del sprite en px de mundo. */
  box: Box;
  /** Fracción de su silueta tapada por objetos que se dibujan delante. */
  covered: number;
  rigParts: RigPart[] | null;
}

export class RoomView {
  /** Hijo de la cámara del albedo: suelo horneado + capa ordenada. */
  readonly world = new Container();
  /** Hijo de la cámara de la capa de bases. */
  readonly baseWorld = new Container();
  readonly widthPx: number;
  readonly heightPx: number;
  readonly placed: Placed[] = [];
  /** Caras visibles de muro norte (px de mundo), para describe(). */
  readonly wallFaces: Box[] = [];
  readonly exitSign: { x: number; y: number; open: boolean } | null;
  readonly danielFromAtlas: boolean;
  private readonly floorRT: RenderTexture;
  private readonly sorted = new Container();
  private readonly baseSorted = new Container();
  private readonly danielSprite = new Sprite();
  private readonly danielBase = new Sprite();
  private readonly rig = new RectPool();
  private readonly rigBase = new RectPool();
  private readonly alphaCache = new Map<string, Uint8Array>();
  private last: DanielDraw | null = null;
  /** Las celdas nuevas de Daniel se usan sólo si el atlas las trae. */
  private readonly hasDanielFrame = (name: string): boolean => this.kit.atlasFrame(name) !== null;

  private readonly renderer: Renderer;
  readonly room: Room;
  readonly kit: KitSource;
  private readonly cfg: RenderConfig;

  constructor(renderer: Renderer, room: Room, kit: KitSource, cfg: RenderConfig) {
    this.renderer = renderer;
    this.room = room;
    this.kit = kit;
    this.cfg = cfg;
    const T = cfg.display.tileSize;
    this.widthPx = room.width * T;
    this.heightPx = room.height * T;
    this.floorRT = RenderTexture.create({ width: this.widthPx, height: this.heightPx, resolution: 1, antialias: false, scaleMode: "nearest" });
    this.bake();
    this.world.addChild(new Sprite(this.floorRT));
    this.sorted.sortableChildren = true;
    this.baseSorted.sortableChildren = true;
    this.world.addChild(this.sorted);
    this.baseWorld.addChild(this.baseSorted);
    this.buildSorted();
    this.danielFromAtlas = kit.atlasFrame(cfg.daniel.frames.idleLamp.S) !== null && kit.atlasFrame(cfg.daniel.frames.idle.S) !== null;
    const [ax, ay] = cfg.daniel.anchor;
    const [sw, sh] = cfg.daniel.spriteSize;
    for (const s of [this.danielSprite, this.danielBase]) s.anchor.set(ax / sw, ay / sh);
    if (this.danielFromAtlas) {
      this.sorted.addChild(this.danielSprite);
      this.baseSorted.addChild(this.danielBase);
    } else {
      this.sorted.addChild(this.rig.container);
      this.baseSorted.addChild(this.rigBase.container);
    }
    this.exitSign = this.findExitSign();
  }

  /** Hornea suelo y tapas. Repetir si cambia una puerta o se pierde el contexto. */
  bake(): void {
    const T = this.cfg.display.tileSize;
    const r = this.room;
    const root = new Container();
    const g = r.data.floorGrid;
    const B = g.cellTiles * T;
    g.rows.forEach((row, by) =>
      [...row].forEach((ch, bx) => {
        const name = g.legend[ch];
        if (!name) return;
        const s = new Sprite(this.kit.frame(name).texture);
        s.position.set(bx * B, by * B);
        root.addChild(s);
      }),
    );
    const tapa = this.kit.frame("muro_tapa");
    const edges = new RectPool();
    const edge = darkestNeutral();
    for (let y = 0; y < r.height; y++)
      for (let x = 0; x < r.width; x++) {
        if (!isWallAt(r, x, y) || r.northWall[y * r.width + x]) continue;
        const s = new Sprite(tapa.texture);
        s.position.set(x * T, y * T);
        s.width = T;
        s.height = T;
        root.addChild(s);
        // Contorno de 1 px en los lados que dan a suelo (máscara de vecinos).
        if (!isWallAt(r, x, y - 1)) edges.rect(x * T, y * T, T, 1, edge);
        if (!isWallAt(r, x, y + 1)) edges.rect(x * T, (y + 1) * T - 1, T, 1, edge);
        if (!isWallAt(r, x - 1, y)) edges.rect(x * T, y * T, 1, T, edge);
        if (!isWallAt(r, x + 1, y)) edges.rect((x + 1) * T - 1, y * T, 1, T, edge);
      }
    edges.end();
    root.addChild(edges.container);
    this.renderer.render({ container: root, target: this.floorRT, clear: true, clearColor: [0, 0, 0, 1] });
    root.destroy({ children: true });
  }

  private add(p: Placed): void {
    this.placed.push(p);
    const s = new Sprite(p.frame.texture);
    // El atlas trae `defaultAnchor`; aquí se posiciona por la esquina (el ancla ya está en p.x, p.y).
    s.anchor.set(0, 0);
    s.position.set(p.x, p.y);
    s.zIndex = p.z;
    this.sorted.addChild(s);
    const b = new Sprite(this.kit.silhouette(p.frame));
    b.position.set(p.x, p.y);
    b.zIndex = p.z;
    b.tint = encodeBase(p.baseY, p.sampleX, false, p.blocks);
    this.baseSorted.addChild(b);
  }

  private buildSorted(): void {
    const T = this.cfg.display.tileSize;
    const r = this.room;
    for (const b of r.data.northWalls) {
      const f = this.kit.frame(b.frame);
      const bottom = (b.y + 2) * T;
      this.add({ id: `muro:${b.x},${b.y}`, kind: "muro-norte", frame: f, x: b.x * T, y: bottom - f.h, z: bottom, baseY: bottom, sampleX: null, blocks: true });
      this.wallFaces.push({ x: b.x * T, y: bottom - f.h, w: f.w, h: f.h });
    }
    for (const p of r.data.props) {
      const fp = footprintBounds(p.footprint);
      // Pista para el sustituto: huella + medio tile de alto, ancla en la base.
      const hint = fp ? { w: fp[2] * T, h: fp[3] * T + T / 2, anchorX: Math.round((p.x - fp[0]) * T), anchorY: fp[3] * T + T / 2 - 1 } : undefined;
      const f = this.kit.frame(p.sprite, hint);
      const ax = Math.round(p.x * T);
      const ay = Math.round(p.y * T);
      this.add({ id: p.id, kind: "prop", frame: f, x: ax - f.anchorX, y: ay - f.anchorY, z: ay + (p.sortOffsetPx ?? 0), baseY: ay, sampleX: ax, blocks: fp !== null });
    }
    for (const e of r.data.entities) {
      if (e.kind !== "interactable" || !e.sprite) continue;
      const f = this.kit.frame(e.sprite);
      const ax = Math.round(e.x * T);
      const ay = Math.round(e.y * T);
      this.add({ id: e.id, kind: "interactuable", frame: f, x: ax - f.anchorX, y: ay - f.anchorY, z: ay + (e.sortOffsetPx ?? 0), baseY: ay, sampleX: ax, blocks: false });
    }
  }

  private findExitSign(): { x: number; y: number; open: boolean } | null {
    const T = this.cfg.display.tileSize;
    const e = this.room.data.entities.find((x) => x.kind === "exit");
    if (!e) return null;
    const wx = e.x * T;
    const wy = e.y * T;
    const face = this.wallFaces.find((f) => wx >= f.x && wx < f.x + f.w && wy >= f.y && wy < f.y + f.h);
    const top = face ? face.y : Math.floor(e.y) * T;
    return { x: Math.round(wx), y: top + this.cfg.display.wallCapHeightPx + this.cfg.ui.exitSign.offsetYPx, open: e.open ?? false };
  }

  private alphaOf(f: KitFrame): Uint8Array {
    let a = this.alphaCache.get(f.name);
    if (!a) {
      const rgba = this.kit.rgbaOf(f);
      a = new Uint8Array(f.w * f.h);
      for (let i = 0; i < a.length; i++) a[i] = (rgba[i * 4 + 3] ?? 0) >= 128 ? 1 : 0;
      this.alphaCache.set(f.name, a);
    }
    return a;
  }

  /** ¿El píxel de mundo (wx, wy) queda tapado por una silueta que se dibuja delante de `z`? */
  coveredAt(wx: number, wy: number, z: number): boolean {
    for (const p of this.placed) {
      if (p.z <= z) continue;
      const lx = wx - p.x;
      const ly = wy - p.y;
      if (lx < 0 || ly < 0 || lx >= p.frame.w || ly >= p.frame.h) continue;
      if (this.alphaOf(p.frame)[ly * p.frame.w + lx]) return true;
    }
    return false;
  }

  /** Fracción de la silueta de Daniel tapada por siluetas que se dibujan delante. */
  private coverage(f: KitFrame, x0: number, y0: number, flipX: boolean, z: number): number {
    const da = this.alphaOf(f);
    let total = 0;
    let hidden = 0;
    const front = this.placed.filter((p) => p.z > z && p.x < x0 + f.w && p.x + p.frame.w > x0 && p.y < y0 + f.h && p.y + p.frame.h > y0);
    for (let y = 0; y < f.h; y++)
      for (let x = 0; x < f.w; x++) {
        if (!da[y * f.w + (flipX ? f.w - 1 - x : x)]) continue;
        total++;
        const wx = x0 + x;
        const wy = y0 + y;
        for (const p of front) {
          const lx = wx - p.x;
          const ly = wy - p.y;
          if (lx < 0 || ly < 0 || lx >= p.frame.w || ly >= p.frame.h) continue;
          if (this.alphaOf(p.frame)[ly * p.frame.w + lx]) {
            hidden++;
            break;
          }
        }
      }
    return total ? hidden / total : 0;
  }

  /** Coloca a Daniel en la capa ordenada y en la de bases. */
  update(frame: RenderFrame): DanielDraw {
    const px = Math.round(frame.player.x);
    const py = Math.round(frame.player.y);
    const D = this.cfg.daniel;
    const [ax, ay] = D.anchor;
    const [sw, sh] = D.spriteSize;
    const box: Box = { x: px - ax, y: py - ay, w: sw, h: sh };
    if (this.danielFromAtlas) {
      const sel = danielFrame(frame.player.facing, frame.player.moving, frame.player.distance, frame.lampOn, D, this.hasDanielFrame);
      const f = this.kit.atlasFrame(sel.name) ?? this.kit.frame(D.frames.idle.S);
      for (const s of [this.danielSprite, this.danielBase]) {
        s.position.set(px, py);
        s.scale.x = sel.flipX ? -1 : 1;
        s.zIndex = py;
      }
      this.danielSprite.texture = f.texture;
      this.danielBase.texture = this.kit.silhouette(f);
      this.danielBase.tint = encodeBase(py, px, true);
      const covered = this.coverage(f, box.x, box.y, sel.flipX, py);
      this.last = { frame: f, name: f.name, x: px, y: py, flipX: sel.flipX, box, covered, rigParts: null };
      return this.last;
    }
    const rp = D.rigSustituto;
    const parts = pose({ phase: walkPhase(frame.player.distance, rp), facing: frame.player.facing, moving: frame.player.moving, timeS: frame.timeS, lampOn: frame.lampOn }, rp);
    const d = this.rig;
    d.begin();
    const outline = pal("N0");
    for (const q of parts) if (!q.noOutline) d.rect(px + q.x - 1, py + q.y - 1, q.w + 2, q.h + 2, outline);
    for (const q of parts) d.rect(px + q.x, py + q.y, q.w, q.h, pal(q.color));
    d.end();
    d.container.zIndex = py;
    // Capa de bases: las mismas piezas (con su contorno), no la caja: el suelo de alrededor no cuenta como Daniel.
    const code = encodeBase(py, px, true);
    this.rigBase.begin();
    for (const q of parts) this.rigBase.rect(px + q.x - 1, py + q.y - 1, q.w + 2, q.h + 2, code);
    this.rigBase.end();
    this.rigBase.container.zIndex = py;
    this.last = { frame: null, name: "rig-sustituto", x: px, y: py, flipX: false, box, covered: 0, rigParts: parts };
    return this.last;
  }

  get daniel(): DanielDraw | null {
    return this.last;
  }

  destroy(): void {
    this.world.destroy({ children: true });
    this.baseWorld.destroy({ children: true });
    this.floorRT.destroy(true);
  }
}
