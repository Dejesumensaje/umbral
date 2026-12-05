import {
  autoDetectRenderer,
  BufferImageSource,
  Container,
  RendererType,
  RenderTexture,
  Sprite,
  Texture,
  TextureSource,
  type Renderer,
} from 'pixi.js';
import type { ViewportFit } from '../Client/viewport';
import { PALETTE } from './palette';
import { buildTestPattern } from './testPattern';

/**
 * Capa de mundo (visual-style §4.1): se dibuja a resolución lógica en `worldTarget` y se presenta
 * escalada en el canvas, cuyo búfer mide exactamente `bufferWidth × bufferHeight` px físicos.
 *
 * - Escala entera: `worldTarget` se muestrea con nearest a escala entera → cada píxel lógico es un
 *   bloque exacto de N×N px físicos.
 * - Escala fraccionaria: *sharp-bilinear* por pre-escalado. El mundo se amplía con nearest al entero
 *   superior (⌈K⌉) en `prescaleTarget` y se reduce con filtro lineal al búfer. El borde de cada píxel
 *   lógico se mezcla en menos de 1 px físico. Es una aproximación del shader analítico de
 *   render-notas §3 (pendiente de R-03), no ese shader.
 */
export class WorldRenderer {
  private readonly worldRoot = new Container();
  private readonly patternSprite = new Sprite();
  private readonly prescaleRoot = new Container();
  private readonly prescaleSprite = new Sprite();
  private readonly presentRoot = new Container();
  private readonly presentSprite = new Sprite();

  private patternTexture: Texture | null = null;
  private worldTarget: RenderTexture | null = null;
  private prescaleTarget: RenderTexture | null = null;
  private patternKey = '';

  private readonly renderer: Renderer;
  private readonly safeWidth: number;

  private constructor(renderer: Renderer, safeWidth: number) {
    this.renderer = renderer;
    this.safeWidth = safeWidth;
    this.worldRoot.addChild(this.patternSprite);
    this.prescaleRoot.addChild(this.prescaleSprite);
    this.presentRoot.addChild(this.presentSprite);
  }

  static async create(canvas: HTMLCanvasElement, safeWidth: number): Promise<WorldRenderer> {
    // Las texturas del mundo nunca se suavizan (visual-style §1). Debe fijarse antes de crear texturas.
    TextureSource.defaultOptions.scaleMode = 'nearest';
    const renderer = await autoDetectRenderer({
      canvas,
      width: 1,
      height: 1,
      // Unidades del renderer = px físicos: el DPR ya está aplicado en ViewportFit.
      resolution: 1,
      autoDensity: false,
      antialias: false,
      roundPixels: true,
      // ADR-001: WebGL con el respaldo que ofrezca PixiJS (la forma de cadena sólo reordena).
      preference: 'webgl',
      backgroundColor: PALETTE.N0,
    });
    return new WorldRenderer(renderer, safeWidth);
  }

  /** Nombre corto del backend para el overlay de depuración. */
  get backendName(): string {
    switch (this.renderer.type) {
      case RendererType.WEBGL:
        return 'webgl';
      case RendererType.WEBGPU:
        return 'webgpu';
      case RendererType.CANVAS:
        return 'canvas';
      default:
        return this.renderer.name;
    }
  }

  render(fit: ViewportFit): void {
    if (fit.bufferWidth < 1 || fit.bufferHeight < 1) return;

    this.ensurePattern(fit.logicalWidth, fit.logicalHeight);
    const world = this.ensureTarget('world', fit.logicalWidth, fit.logicalHeight, 'nearest');
    this.renderer.render({ container: this.worldRoot, target: world, clear: true, clearColor: PALETTE.N0 });

    this.renderer.resize(fit.bufferWidth, fit.bufferHeight, 1);

    if (fit.integer) {
      this.presentSprite.texture = world;
      this.presentSprite.scale.set(fit.scale);
    } else {
      const factor = Math.max(1, Math.ceil(fit.scale));
      const prescale = this.ensureTarget(
        'prescale',
        fit.logicalWidth * factor,
        fit.logicalHeight * factor,
        'linear',
      );
      this.prescaleSprite.texture = world;
      this.prescaleSprite.scale.set(factor);
      this.renderer.render({ container: this.prescaleRoot, target: prescale, clear: true });
      this.presentSprite.texture = prescale;
      this.presentSprite.scale.set(fit.bufferWidth / prescale.width, fit.bufferHeight / prescale.height);
    }

    this.renderer.render({ container: this.presentRoot, clear: true, clearColor: PALETTE.N0 });
  }

  private ensurePattern(width: number, height: number): void {
    const key = `${width}x${height}`;
    if (key === this.patternKey && this.patternTexture) return;
    if (this.patternTexture) this.release(this.patternTexture);
    const pixels = buildTestPattern(
      { width, height, safeWidth: this.safeWidth },
      {
        background: PALETTE.N2,
        dark: PALETTE.N0,
        light: PALETTE.N8,
        tick: PALETTE.N5,
        safeArea: PALETTE.W3,
      },
    );
    const source = new BufferImageSource({
      resource: pixels,
      width,
      height,
      format: 'rgba8unorm',
      scaleMode: 'nearest',
    });
    this.patternTexture = new Texture({ source });
    this.patternSprite.texture = this.patternTexture;
    this.patternKey = key;
  }

  /** Suelta una textura que va a cambiar de tamaño sin dejar sprites apuntando a ella. */
  private release(texture: Texture): void {
    for (const sprite of [this.patternSprite, this.prescaleSprite, this.presentSprite]) {
      if (sprite.texture === texture) sprite.texture = Texture.EMPTY;
    }
    texture.destroy(true);
  }

  private ensureTarget(
    which: 'world' | 'prescale',
    width: number,
    height: number,
    scaleMode: 'nearest' | 'linear',
  ): RenderTexture {
    const current = which === 'world' ? this.worldTarget : this.prescaleTarget;
    if (current && current.width === width && current.height === height) return current;
    if (current) this.release(current);
    const created = RenderTexture.create({ width, height, resolution: 1, antialias: false, scaleMode });
    if (which === 'world') this.worldTarget = created;
    else this.prescaleTarget = created;
    return created;
  }
}
