// Cableado del cliente: datos → núcleo (demo) → render. Sin lógica de juego propia.
import type { WebGLRenderer } from "pixi.js";
import cameraJson from "../../content/balance/camera.json";
import display from "../../content/balance/display.json";
import lightJson from "../../content/balance/light.json";
import rigJson from "../../content/balance/animacion-daniel.json";
import playerJson from "../../content/balance/player.json";
import simulation from "../../content/balance/simulation.json";
import uiJson from "../../content/balance/ui.json";
import scenariosJson from "../../content/capture/escenarios.json";
import piso1 from "../../content/atmosphere/piso-1.json";
import piso2 from "../../content/atmosphere/piso-2.json";
import piso3 from "../../content/atmosphere/piso-3.json";
import piso4 from "../../content/atmosphere/piso-4.json";
import piso5 from "../../content/atmosphere/piso-5.json";
import lobbyJson from "../../content/rooms/muestra-lobby.json";
import { parseRoom, type Room } from "../Game/Content/room.ts";
import { lerpCamera, splitCamera } from "../Game/Presentation/camera.ts";
import { initDemo, stepDemo, type DemoCommand, type DemoContext, type DemoState } from "../Game/Presentation/demo.ts";
import { cyclePxFromCadence } from "../Game/Presentation/danielAnim.ts";
import type { PathSpec } from "../Game/Presentation/scriptedPath.ts";
import { DEFAULT_SETTINGS, type Settings } from "../Game/Settings.ts";
import { NO_FLICKER_VETO, stepFlickerVeto, type FlickerVeto } from "../Game/Systems/flicker.ts";
import { advanceParticles, createParticles, particleTime, setParticleQuality, stepParticles, type ParticleSystem } from "../Game/Systems/particles.ts";
import { PARTICULAS_CFG, preajusteParaEscena, type ModoParticulas } from "../Render/efectos.ts";
import type { Atmosphere, DanielConfig, LightConfig, RenderConfig, RenderFrame, UiConfig } from "../Render/config.ts";
import { Pipeline } from "../Render/Pipeline.ts";
import { loadKit, proceduralKit, type KitSource } from "../Render/world/KitSource.ts";
import { ProceduralKit } from "../Render/world/ProceduralKit.ts";
import kitJson from "../../assets/atlas/kit-piso-1.json";
import kitPng from "../../assets/atlas/kit-piso-1.png?url";
import danielJson from "../../assets/atlas/daniel.json";
import danielPng from "../../assets/atlas/daniel.png?url";
import type { ViewportFit } from "./viewport.ts";
import { worldRects } from "./worldRect.ts";

export const ROOMS: Record<string, unknown> = { "muestra-lobby": lobbyJson };

/** Daniel: velocidad de player.json (tiles/s → px) y avance por ciclo derivado de la cadencia. */
function danielConfig(): DanielConfig {
  const walkSpeedPxPerS = playerJson.speedTilesPerSecond * display.tileSize;
  const base = rigJson as unknown as Omit<DanielConfig, "walkSpeedPxPerS" | "cyclePx">;
  return { ...base, walkSpeedPxPerS, cyclePx: cyclePxFromCadence(walkSpeedPxPerS, base.cadenceStepsPerS) };
}

export const renderConfig: RenderConfig = {
  display,
  light: lightJson as unknown as LightConfig,
  ui: uiJson as unknown as UiConfig,
  daniel: danielConfig(),
  atmospheres: [piso1, piso2, piso3, piso4, piso5] as unknown as Atmosphere[],
};

function proceduralSource(): ProceduralKit {
  return new ProceduralKit({
    tile: display.tileSize,
    floorBlockTiles: display.floorBlockTiles,
    northWallBlockTiles: display.northWallBlockTiles,
    wallCapPx: display.wallCapHeightPx,
    wallFacePx: display.wallFaceHeightPx,
  });
}

/**
 * Kit de arte del piso 1 + Daniel desde el build de Vite. `?kit=procedural` fuerza el
 * sustituto (para comparar); si un atlas falla, lo que falte sale del sustituto.
 */
export async function loadAppKit(renderer: WebGLRenderer, forceProcedural = false): Promise<KitSource> {
  const proc = proceduralSource();
  if (forceProcedural) return proceduralKit(proc, "forzado con ?kit=procedural");
  return loadKit(
    renderer,
    [
      { name: "kit-piso-1", pngUrl: kitPng, data: kitJson },
      { name: "daniel", pngUrl: danielPng, data: danielJson },
    ],
    proc,
  );
}

export const STEP_S = simulation.fixedStepSeconds;

export function demoPath(tile: number): PathSpec {
  const p = scenariosJson.demoPath;
  return {
    waypoints: p.waypoints.map(([x, y]) => ({ x: (x as number) * tile, y: (y as number) * tile })),
    speedPxPerS: renderConfig.daniel.walkSpeedPxPerS,
    pauseS: p.pauseS,
    loop: p.loop,
  };
}

export class App {
  readonly pipeline: Pipeline;
  room!: Room;
  ctx!: DemoContext;
  prev!: DemoState;
  curr!: DemoState;
  settings: Settings = { ...DEFAULT_SETTINGS };
  /** Partículas y niebla del piso en curso (se rehacen al cambiar de piso). */
  particles: ParticleSystem | null = null;
  private particlesFloor = -1;
  /** Emisores de la escena: los de la sala o también las fuentes `mundo` (peor caso, RD-104). */
  particleMode: ModoParticulas = "sala";
  private particlesT = 0;
  /**
   * Gancho del veto al parpadeo (GDD §4.4): quien gestione transiciones de sala (R-06) o
   * inputs críticos lo pone a true mientras duren. Hoy nadie lo activa salvo las pruebas.
   */
  flickerVetoRequested = false;
  /** Estado del veto (lo avanza `step`; `frame()` lo entrega al render). */
  flickerVeto: FlickerVeto = NO_FLICKER_VETO;
  private pending: DemoCommand[] = [];
  selectedInteractable: string | null = null;
  device = { width: display.minLogicalWidth, height: display.logicalHeight };

  /** Sólo albedo (captura `albedo-plano`). */
  flat = false;
  readonly renderer: WebGLRenderer;
  readonly kit: KitSource;

  constructor(renderer: WebGLRenderer, kit: KitSource) {
    this.renderer = renderer;
    this.kit = kit;
    this.pipeline = new Pipeline(renderer, renderConfig, kit);
    this.loadRoom("muestra-lobby", true);
  }

  loadRoom(id: string, followPath: boolean): void {
    const json = ROOMS[id];
    if (!json) throw new Error(`Sala desconocida: ${id}`);
    const T = display.tileSize;
    this.room = parseRoom(json, display.northWallBlockTiles);
    this.pipeline.setRoom(this.room);
    this.ctx = {
      path: demoPath(T),
      camera: cameraJson,
      view: { width: display.minLogicalWidth, height: display.logicalHeight },
      room: { width: this.room.width * T, height: this.room.height * T },
      floors: renderConfig.atmospheres.length,
    };
    const sp = this.room.data.spawn;
    this.curr = initDemo({ x: sp.x * T, y: sp.y * T, facing: sp.facing, moving: false, distance: 0 }, this.ctx, followPath);
    this.curr = { ...this.curr, floorGrade: this.room.data.floor };
    this.prev = this.curr;
    this.selectedInteractable = this.room.data.entities.find((e) => e.kind === "interactable")?.id ?? null;
  }

  command(c: DemoCommand): void {
    this.pending.push(c);
  }

  step(dt: number): void {
    this.prev = this.curr;
    this.curr = stepDemo(this.curr, this.pending, dt, this.ctx);
    this.pending = [];
    const seeds = this.room.data.lights.filter((l) => l.kind === "emergency").map((l) => l.flickerSeed ?? 0);
    this.flickerVeto = stepFlickerVeto(this.flickerVeto, this.flickerVetoRequested, this.curr.t, seeds, lightJson.flicker as unknown as LightConfig["flicker"], this.settings.reduceFlicker);
    this.stepParticles(dt);
  }

  /** Semilla fija por piso: misma escena, mismas partículas. */
  resetParticles(prewarm = true): void {
    const floor = this.curr.floorGrade;
    const preset = preajusteParaEscena(floor, this.particleMode);
    const sys = createParticles(PARTICULAS_CFG, preset, floor, this.settings.quality);
    if (prewarm) {
      const ctx = this.particleCtx();
      for (let i = Math.round(preset.precalentarS * PARTICULAS_CFG.pasoHz); i > 0; i--) stepParticles(sys, ctx);
    }
    this.particles = sys;
    this.particlesFloor = floor;
    this.particlesT = particleTime(sys);
  }

  private particleCtx(): { camX: number; camY: number; reduceFlicker: boolean } {
    const cam = splitCamera(this.curr.camera, this.ctx.view);
    return { camX: cam.intX, camY: cam.intY, reduceFlicker: this.settings.reduceFlicker };
  }

  private stepParticles(dt: number): void {
    if (!this.particles || this.particlesFloor !== this.curr.floorGrade) this.resetParticles();
    const sys = this.particles as ParticleSystem;
    if (sys.quality !== this.settings.quality) setParticleQuality(sys, this.settings.quality);
    // Las partículas llevan su propio paso fijo (particulas.json › pasoHz).
    this.particlesT += dt;
    advanceParticles(sys, this.particlesT, this.particleCtx());
  }

  /** Tras `webglcontextrestored`: rehace texturas horneadas y render targets y redibuja. */
  rebuildResources(): void {
    this.pipeline.rebuildResources();
    this.render(1);
  }

  /**
   * Búfer del canvas y rectángulo de presentación según la regla de escala de R-01 (`fitViewport`).
   * Con búfer vacío (pestaña oculta, ventana minimizada) no hay nada que dibujar.
   */
  resize(fit: ViewportFit): void {
    if (fit.bufferWidth < 1 || fit.bufferHeight < 1) return;
    this.device = { width: fit.bufferWidth, height: fit.bufferHeight };
    this.renderer.resize(fit.bufferWidth, fit.bufferHeight);
    // Calidad baja: siempre la mayor escala entera que quepa (sin bilineal); bajo ×1, la normal.
    const { main, integer } = worldRects(fit, display);
    this.pipeline.setPresentRect(main, integer);
  }

  frame(alpha: number): RenderFrame {
    const a = this.prev;
    const b = this.curr;
    const lerp = (x: number, y: number): number => x + (y - x) * alpha;
    const cam = lerpCamera(a.camera, b.camera, alpha);
    return {
      cam: splitCamera(cam, this.ctx.view),
      player: { ...b.player, x: lerp(a.player.x, b.player.x), y: lerp(a.player.y, b.player.y), distance: lerp(a.player.distance, b.player.distance) },
      lampOn: b.lampOn,
      halo: b.halo,
      lightsOff: b.lightsOff,
      timeS: lerp(a.t, b.t),
      flickerVeto: this.flickerVeto,
      floorGrade: b.floorGrade,
      settings: this.settings,
      selectedInteractable: this.selectedInteractable,
      flat: this.flat,
      particles: this.particles,
    };
  }

  render(alpha: number): void {
    this.pipeline.render(this.frame(alpha));
  }
}
