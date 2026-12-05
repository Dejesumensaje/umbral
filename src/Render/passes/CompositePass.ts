// Pasada 3: sceneRT = composición (albedo × luz con legibilidad, bandas, gradación,
// viñeta, grano) y, encima, la capa emisiva sin iluminar: anillo del interactuable
// seleccionado (W4), señal de salida (G2) y lente de la lámpara (W3).
import { Container, RenderTexture, UniformGroup, type Renderer, type Shader } from "pixi.js";
import type { Room } from "../../Game/Content/room.ts";
import type { RigPart } from "../../Game/Presentation/rig.ts";
import type { Atmosphere, RenderConfig, RenderFrame } from "../config.ts";
import { hexToRgb01, pal } from "../palette.ts";
import compositeFrag from "../shaders/composite.frag?raw";
import { RectPool } from "../world/RoomView.ts";
import { quadGeometry, quadMesh } from "./quad.ts";

export class CompositePass {
  readonly sceneRT: RenderTexture;
  private readonly root = new Container();
  private readonly cam = new Container();
  private readonly emissive = new RectPool();
  private readonly uniforms: UniformGroup;
  private readonly mesh;
  private room: Room | null = null;

  private readonly renderer: Renderer;
  private readonly cfg: RenderConfig;
  private readonly rtW: number;
  private readonly rtH: number;

  constructor(renderer: Renderer, cfg: RenderConfig, rtW: number, rtH: number, albedo: RenderTexture, light: RenderTexture) {
    this.renderer = renderer;
    this.cfg = cfg;
    this.rtW = rtW;
    this.rtH = rtH;
    this.sceneRT = RenderTexture.create({ width: rtW, height: rtH, resolution: 1, antialias: false, scaleMode: "linear" });
    this.uniforms = new UniformGroup({
      uRtSize: { value: new Float32Array([rtW, rtH]), type: "vec2<f32>" },
      uCamInt: { value: new Float32Array(2), type: "vec2<f32>" },
      uAmbientMin: { value: 0, type: "f32" },
      uAmbientTint: { value: new Float32Array([1, 1, 1]), type: "vec3<f32>" },
      uBeacon0: { value: new Float32Array(4), type: "vec4<f32>" },
      uBeacon1: { value: new Float32Array(4), type: "vec4<f32>" },
      uBeacon2: { value: new Float32Array(4), type: "vec4<f32>" },
      uBeacon3: { value: new Float32Array(4), type: "vec4<f32>" },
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
    });
    this.mesh = quadMesh("umbral-composite", compositeFrag, { uAlbedo: albedo.source, uLight: light.source, compositeUniforms: this.uniforms }, quadGeometry(0, 0, rtW, rtH));
    this.root.addChild(this.mesh, this.cam);
    this.cam.addChild(this.emissive.container);
  }

  setRoom(room: Room): void {
    this.room = room;
  }

  setLightSource(light: RenderTexture): void {
    (this.mesh.shader as Shader).resources["uLight"] = light.source;
  }

  render(frame: RenderFrame, atmos: Atmosphere, margin: number, parts: readonly RigPart[]): RenderTexture {
    const L = this.cfg.light;
    const T = this.cfg.display.tileSize;
    const hc = frame.settings.highContrastInteractables;
    const u = this.uniforms.uniforms as Record<string, unknown>;
    const camX = frame.cam.intX - margin;
    const camY = frame.cam.intY - margin;
    (u["uCamInt"] as Float32Array).set([camX, camY]);
    u["uAmbientMin"] = hc ? L.legibility.ambientMinHighContrast : L.legibility.ambientMin;
    const amb = hexToRgb01(atmos.ambient.color);
    const ambMax = Math.max(...amb, 1e-6);
    (u["uAmbientTint"] as Float32Array).set(amb.map((c) => c / ambMax));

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
    const room = this.room;
    const ib = L.legibility.interactableBeacon;
    const eb = L.legibility.exitBeacon;
    const exitRects: { x: number; y: number; capH: number; open: boolean }[] = [];
    if (room) {
      for (const e of room.data.entities) {
        if (e.kind === "interactable" && e.id === frame.selectedInteractable)
          put(e.x * T, e.y * T, ib.radiusPx, hc ? (ib.minLightHighContrast ?? ib.minLight) : ib.minLight);
        if (e.kind === "exit") {
          const col = Math.floor(e.x);
          const row = Math.floor(e.y);
          const ch = [...(room.data.tiles[row] ?? "")][col] ?? "";
          const def = room.data.legend[ch];
          const faceH = def?.faceHeightPx ?? this.cfg.display.wallFaceHeightPx;
          const capH = def?.capHeightPx ?? this.cfg.display.wallCapHeightPx;
          const top = (row + 1) * T - faceH - capH;
          put(col * T + T / 2, top + (faceH + capH) / 2, eb.radiusPx, eb.minLight);
          exitRects.push({ x: col * T, y: top, capH, open: e.open ?? false });
        }
      }
    }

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

    // Capa emisiva.
    this.cam.position.set(-camX, -camY);
    const em = this.emissive;
    em.begin();
    const px = Math.round(frame.player.x);
    const py = Math.round(frame.player.y);
    for (const q of parts) if (q.emissive) em.rect(px + q.x, py + q.y, q.w, q.h, pal(q.color));

    if (room) {
      for (const e of room.data.entities) {
        if (e.kind !== "interactable" || e.id !== frame.selectedInteractable) continue;
        const cx = Math.round(e.x * T);
        const cy = Math.round(e.y * T);
        const pulse =
          hc && !frame.settings.reduceFlicker
            ? this.cfg.ui.selectionPulseMinAlpha +
              (1 - this.cfg.ui.selectionPulseMinAlpha) * (0.5 + 0.5 * Math.cos((2 * Math.PI * frame.timeS) / this.cfg.ui.selectionPulsePeriodS))
            : 1;
        const x = cx - 10;
        const y = cy - 7;
        const w = 20;
        const h = 14;
        this.ring(x, y, w, h, pal("N0"), 1);
        this.ring(x - 1, y - 1, w + 2, h + 2, pal("W4"), pulse);
        if (hc) this.ring(x - 2, y - 2, w + 4, h + 4, pal("N0"), 1);
        this.brackets(x - (hc ? 5 : 4), y - (hc ? 5 : 4), w + (hc ? 10 : 8), h + (hc ? 10 : 8), pal("W4"));
      }
      for (const r of exitRects) {
        // Señal de salida sobre la tapa: carcasa G1, pictograma G2 (flecha si abierta, barras si no).
        const sx = r.x + T / 2 - 7;
        const sy = r.y + Math.max(0, Math.floor((r.capH - 10) / 2));
        em.rect(sx - 1, sy - 1, 16, 12, pal("N0"));
        em.rect(sx, sy, 14, 10, pal("G1"));
        const g2 = pal("G2");
        if (r.open) {
          em.rect(sx + 6, sy + 2, 2, 7, g2);
          em.rect(sx + 4, sy + 4, 6, 1, g2);
          em.rect(sx + 5, sy + 3, 4, 1, g2);
        } else {
          em.rect(sx + 3, sy + 2, 2, 6, g2);
          em.rect(sx + 9, sy + 2, 2, 6, g2);
          em.rect(sx + 2, sy + 4, 10, 1, g2);
        }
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

  private brackets(x: number, y: number, w: number, h: number, color: number): void {
    const em = this.emissive;
    const k = 3;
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
