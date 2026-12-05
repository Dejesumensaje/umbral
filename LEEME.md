# Fuentes de generación de R-03 (rama huérfana, no se fusiona)

Material que hasta ahora sólo existía en `artifacts/` (excluido de git) en el equipo de William. **No son assets del juego** ni se empaquetan: son las hojas de luz plana y los clips de los que salen los assets del kit, y las herramientas locales que los cortan. Esta rama no comparte historia con `main` y no debe fusionarse.

Para usarlo, copia su contenido dentro de `artifacts/` de tu clon (ese directorio está excluido de git):

```sh
git fetch origin fuentes/R-03-generacion
git --work-tree=artifacts checkout origin/fuentes/R-03-generacion -- fal video tools
git reset -q   # deja el índice como estaba; los archivos quedan sólo en artifacts/
```

Después, `video/medidas/*.json` va en `artifacts/video/` (sin la subcarpeta `medidas`), que es donde lo buscan las herramientas.

## Contenido

| Ruta | Qué es | Trabajo del generador |
|---|---|---|
| `fal/kit-1/tiles-p1.png`, `props-p1.png` | Hojas de luz plana del kit del piso 1 (2K, fondo magenta) | `01a24708-fd37`, `01a24708-fcc1` |
| `fal/kit-2/{vigia,sombra,ana,interactuables}.png` | Hojas del kit v2 | `01a24725-0ed1`, `-0e82`, `-0e39`, `-0e7d` |
| `fal/tanda-2/0-daniel-vistas.png` | Hoja de Daniel (referencia fijada en PNG original) | `01a246fd-8739` |
| `video/v1/*.mp4` | Clips V1–V2: Daniel lado, frente y espalda; Vigía (diseño antiguo); Sombra en reposo | ver `docs/qa/rondas/FAL.md` |
| `video/v3/*.mp4` | Vigía con el diseño v2; embestida de la Sombra | `01a2474b-6f22`, `-6f47` |
| `video/v4/*.mp4` | Daniel con zancada larga y caminando con lámpara (6 clips). **Medidos, sin cortar todavía** | `01a2474f-9f6f`, `-9eaf`, `-9eb0`, `-9e80`, `-9f72`, `-9f73` |
| `video/inicio/*.jpg` | Fotogramas iniciales que se enviaron a cada clip | — |
| `video/medidas/*.json` | Salida de `npm run video:medir` por clip (`frames[].caja` = [x0,y0,x1,y1]) | — |
| `tools/*.mjs` | Herramientas locales del orquestador | — |

## Herramientas

Tienen rutas absolutas del equipo de William (`/Users/…/umbral` y `/Users/…/umbral-render`): cámbialas por las tuyas antes de ejecutarlas. Usan `sharp` del `node_modules` del repo.

- `kit-piso1.mjs`: genera los JSON de recortes del kit del piso 1 y de Daniel (función `walk`: un rect único por clip, 8 claves por ciclo). Variables: `FRAME_FMT='f_%.png' FRAME_BASE=0 FRAME_PAD=4`.
- `kit-2.mjs`: separa cada figura de una hoja antes de recortar (si no, el recorte ampliado a la celda pilla a la vecina), paletas por familia, procedencia.
- `kit-vigia-caminar.mjs`: ciclo de caminar del Vigía desde un clip.
- `kit-remates.mjs`: remate uniforme de los muros norte y `muro_tapa`.
- `paleta-albedo.mjs`: k-means en OKLab sobre las hojas de luz plana (de ahí salen los 17 colores de albedo de la paleta v0.4).
- `bboxes.mjs`, `bboxes-bg.mjs`: cajas de componentes sobre fondo magenta o liso.

El ciclo completo de un asset: hoja o clip → recortes JSON → `npm run assets:pixelize` → `npm run assets:pack` → `node scripts/assets/check.ts`. Detalle en `scripts/README.md` de la rama `feat/R-03-camara-luz`.
