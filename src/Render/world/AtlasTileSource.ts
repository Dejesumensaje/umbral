// Fuente de tiles desde un atlas TexturePacker JSON-hash (`assets/atlas/<nombre>.{json,png}`).
// Convención de nombres de frame (la fija el empaquetador de scripts/assets):
//   <tileId>/suelo-<n>        variantes de suelo, n = 0..k-1
//   <tileId>/tapa-<mask>      parte superior por máscara de lados abiertos; si falta, <tileId>/tapa
//   <tileId>/cara-<faceH>x<capH>  cara + tapa; si falta, <tileId>/cara
//   sprite/<id>               sprites de entidad
// Si un frame no existe se delega en `fallback` (la fuente procedural), para poder
// sustituir el arte pieza a pieza.
import { Assets, Spritesheet, type SpritesheetData, type Texture } from "pixi.js";
import { hash32 } from "../../Game/Systems/rng.ts";
import type { TileTextureSource } from "./TileTextureSource.ts";

export class AtlasTileSource implements TileTextureSource {
  private readonly floorVariants = new Map<string, Texture[]>();

  private readonly sheet: Spritesheet;
  private readonly fallback: TileTextureSource;

  constructor(sheet: Spritesheet, fallback: TileTextureSource) {
    this.sheet = sheet;
    this.fallback = fallback;
    for (const name of Object.keys(sheet.textures)) {
      const m = /^(.+)\/suelo-(\d+)$/.exec(name);
      if (!m) continue;
      const list = this.floorVariants.get(m[1] as string) ?? [];
      list[Number(m[2])] = sheet.textures[name] as Texture;
      this.floorVariants.set(m[1] as string, list);
    }
  }

  private frame(...names: string[]): Texture | undefined {
    for (const n of names) {
      const t = this.sheet.textures[n];
      if (t) return t;
    }
    return undefined;
  }

  floor(tileId: string, cx: number, cy: number): Texture {
    const list = (this.floorVariants.get(tileId) ?? []).filter(Boolean);
    if (!list.length) return this.fallback.floor(tileId, cx, cy);
    return list[hash32(cx * 73856093, cy * 19349663) % list.length] as Texture;
  }

  wallTop(tileId: string, openMask: number): Texture {
    return this.frame(`${tileId}/tapa-${openMask}`, `${tileId}/tapa`) ?? this.fallback.wallTop(tileId, openMask);
  }

  wallFace(tileId: string, faceH: number, capH: number): Texture {
    return this.frame(`${tileId}/cara-${faceH}x${capH}`, `${tileId}/cara`) ?? this.fallback.wallFace(tileId, faceH, capH);
  }

  sprite(id: string): Texture {
    return this.frame(`sprite/${id}`) ?? this.fallback.sprite(id);
  }
}

/**
 * Carga un atlas (camino verificado en las notas: constructor manual + parse()).
 * `pngUrl` llega de un `import x from "...png?url"`; `data` del JSON importado como módulo.
 */
export async function loadAtlasTileSource(pngUrl: string, data: SpritesheetData, fallback: TileTextureSource): Promise<AtlasTileSource> {
  const texture = await Assets.load<Texture>(pngUrl);
  texture.source.scaleMode = "nearest";
  const sheet = new Spritesheet(texture, data);
  await sheet.parse();
  return new AtlasTileSource(sheet, fallback);
}
